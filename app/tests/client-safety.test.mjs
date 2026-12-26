import assert from "node:assert/strict";
import test from "node:test";
import { memoryStorage, openApp, startWorker } from "./helpers.mjs";

const HARAM = { lat: 21.4225, lng: 39.8262 };
const ARAFAT = { lat: 21.3549, lng: 39.9841 };
const answer = (point) => (done) => done({ coords: { latitude: point.lat, longitude: point.lng, accuracy: 5 }, timestamp: Date.now() });

async function phone(options = {}) {
  const server = await startWorker();
  await server.addAccount("pil1", "pilgrim");
  await server.addAccount("guide", "maleGuide", { phone: "+9647700000000" });
  const network = { down: false };
  const api = async (url, init) => {
    if (network.down) throw new TypeError("network");
    return server.fetchWorker(new URL(url).pathname, init);
  };
  const storage = memoryStorage();
  const app = await openApp({ api, storage, ...options });
  const token = await server.login("pil1");
  await app.run(`setState({ auth: true, authToken: ${JSON.stringify(token)}, username: "pil1", displayName: "pil1" }); syncFromServer(true)`);
  const guide = await server.login("guide");
  const received = async () => (await server.call(guide, "GET", "/state")).data.alerts;
  return { server, app, api, storage, network, received };
}

test("a saved location is replaced by the current one", async () => {
  const { app, received } = await phone({ geolocation: answer(ARAFAT) });
  app.run(`state.geoLocation = { lat: ${HARAM.lat}, lng: ${HARAM.lng}, accuracy: 5, capturedAt: new Date(Date.now() - 5000).toISOString() }`);
  await app.run('createAlert("lost")');
  const [alert] = await received();
  assert.equal(alert.locationCoords.lat, ARAFAT.lat);
});

test("the alert leaves without waiting for GPS, and an old position is labelled as old", async () => {
  const { app, received } = await phone({ geolocation: () => {} });
  app.run(`state.geoLocation = { lat: ${HARAM.lat}, lng: ${HARAM.lng}, accuracy: 5, capturedAt: new Date(Date.now() - 3600000).toISOString() }`);
  app.run('void createAlert("lost")');
  await new Promise((resolve) => setTimeout(resolve, 200));
  assert.equal((await received()).length, 1);
  // What the guide sees for the same alert.
  assert.match(app.run("alertCard(state.alerts[0])"), /آخر موقع معروف، وليس الحالي/);
});

test("lost and medical alerts pressed offline both arrive, without a false confirmation first", async () => {
  const { app, network, received } = await phone({ geolocation: answer(ARAFAT) });
  network.down = true;
  await app.run('createAlert("lost")');
  await app.run('createAlert("medical")');
  assert.match(app.html(), /لم يصل البلاغ بعد/);
  assert.doesNotMatch(app.html(), /وصل بلاغك/);
  network.down = false; // No "online" event: the phone never noticed the outage.
  await app.tick();
  assert.deepEqual((await received()).map((alert) => alert.type).sort(), ["lost", "medical"]);
  assert.match(app.html(), /وصل بلاغك/);
});

test("closing and reopening offline keeps the lost button and the unsent alert", async () => {
  const { app, api, storage, network, received } = await phone({ geolocation: answer(ARAFAT) });
  network.down = true;
  assert.match((await openApp({ api, storage })).html(), /data-type="lost"/);
  await app.run('createAlert("lost")');
  const reopened = await openApp({ api, storage });
  assert.match(reopened.html(), /لم يصل البلاغ بعد/);
  network.down = false;
  await reopened.tick();
  assert.equal((await received()).length, 1);
});

test("a delete without a body does not announce JSON, because the server refuses that", async () => {
  const sent = [];
  const app = await openApp({ api: async (url, options) => { sent.push(options); return { ok: true, status: 200, json: async () => ({ ok: true }) }; } });
  await app.run('apiRequest("/account", { method: "DELETE" })');
  await app.run('apiRequest("/alerts", { method: "POST", body: "{}" })');
  assert.equal(sent.at(-2).headers["Content-Type"], undefined);
  assert.equal(sent.at(-1).headers["Content-Type"], "application/json");
});

test("pressing twice sends one alert", async () => {
  const { app, received } = await phone({ geolocation: answer(ARAFAT) });
  await Promise.all([app.run('createAlert("lost")'), app.run('createAlert("lost")')]);
  assert.equal((await received()).length, 1);
});

test("an SMS carries the name, the location and the registered guide number", async () => {
  const { app } = await phone({ geolocation: answer(ARAFAT) });
  await app.run('createAlert("lost")');
  assert.equal(app.run("guidePhone()"), "+9647700000000");
  assert.match(app.run("smsBody()"), /أنا تائه.*pil1.*q=21\.35490,39\.98410/);
});

test("names, rooms and ids are shown as text, never as page code", async () => {
  const { app } = await phone();
  const html = app.run(`
    const evil = '"><img src=x onerror=alert(1)>';
    mock.pilgrims = [{ id: evil, username: "p", ar: evil, en: evil, room: evil, illness: evil, medications: evil, gender: evil, phone: evil, lastPlace: { lat: 21.4, lng: 39.9, capturedAt: new Date().toISOString() } }];
    state.groupMark = 'p:p'; state.team = [{ username: evil, name: evil, role: 'maleGuide', campaignId: '' }];
    mock.announcements = [{ id: evil, ar: evil, en: evil }];
    mock.schedules = [{ time: evil, ar: evil, en: evil }];
    state = { ...state, features: { live: true, cards: true }, role: "maleGuide", displayName: evil, alerts: [{ id: evil, ownerPhone: "p", type: "lost", person: evil, notes: evil, reportedBy: evil, responder: { name: evil, role: evil }, location: evil, stage: 0, createdAt: new Date().toISOString() }] };
    renderPilgrims() + renderDashboard() + alertCard(state.alerts[0]) + renderComms() + topbar() + progressView(state.alerts[0])`);
  assert.doesNotMatch(html, /<img src=x/);
});

test("the account form accepts any name, refuses a blank one, and says why", async () => {
  const { app } = await phone();
  const check = (displayName, username) => app.run(`accountNameError(${JSON.stringify(displayName)}, ${JSON.stringify(username)})`);
  for (const name of ["علي حسن", "noor@example.com", "حاج 🕋 <1>", "a", "x".repeat(100)]) assert.equal(check(name, name), "");
  assert.equal(check("x", ""), "", "a pilgrim's username may stay empty");
  assert.equal(check("x", "   "), "username_required");
  assert.equal(check("   ", "x"), "display_name_required");
  assert.equal(check("x", "x".repeat(101)), "username_too_long");
  assert.match(app.run('accountError({ error: "username_exists" })'), /اسم المستخدم مستخدم من قبل/);
  assert.equal(app.run('accountPath("..")'), "/admin/accounts/%20..");
  assert.equal(app.run('accountPath("a/b@c")'), "/admin/accounts/a%2Fb%40c");
});

test("an account name is shown as text in the accounts list", async () => {
  const { app } = await phone();
  const html = app.run(`state = { ...state, role: "admin", accounts: [{ username: '"><img src=x onerror=alert(1)>', displayName: '"><img src=x onerror=alert(1)>', role: "pilgrim", active: true }] }; renderAccounts()`);
  assert.match(html, /&lt;img src=x/);
  assert.doesNotMatch(html, /<img src=x/);
});

test("the admin's copy of other people's health data is not written to storage", async () => {
  const { app, storage } = await phone();
  app.run('setState({ role: "admin", accounts: [{ username: "p", illness: "SECRET" }] })');
  assert.doesNotMatch(storage.getItem("alAhmad.mvp.state"), /SECRET/);
  assert.equal(storage.getItem("alAhmad.session.token"), null);
});

test("the pilgrim reads who is coming only after someone accepts", async () => {
  const { app } = await phone({ geolocation: answer(ARAFAT) });
  await app.run('createAlert("lost")');
  assert.doesNotMatch(app.html(), /في الطريق إليك/);
  app.run('receiveAlert({ ...state.alerts[0], stage: 1, responder: { name: "حسن", role: "maleGuide" } })');
  assert.match(app.html(), /المرشد حسن في الطريق إليك/);
});

test("the alarm respects who is asked first", async () => {
  const { app } = await phone();
  const rings = (role, alert) => app.run(`state.role = ${JSON.stringify(role)}; ringsForMe(${JSON.stringify({ stage: 0, resolved: false, ...alert })})`);
  assert.equal(rings("maleGuide", { audience: "women" }), false);
  assert.equal(rings("femaleGuide", { audience: "women" }), true);
  assert.equal(rings("maleGuide", { audience: "team" }), true);
  assert.equal(rings("admin", { audience: "team" }), false);
  assert.equal(rings("admin", { audience: "team", escalatedAt: "2026-01-01" }), true);
  assert.equal(rings("maleGuide", { audience: "team", responder: { name: "x" } }), false);
  assert.equal(rings("maleGuide", { audience: "women", assigned: { username: "pil1" } }), true);
  assert.equal(rings("femaleGuide", { audience: "team", assigned: { username: "other" } }), false);
});

test("the board puts unanswered medical alerts first, then the longest wait", async () => {
  const { app } = await phone();
  const order = app.run(`[
    { id: "answered", type: "medical", stage: 1, createdAt: "2026-01-01T00:00:00Z" },
    { id: "lost-new", type: "lost", stage: 0, createdAt: "2026-01-01T00:09:00Z" },
    { id: "lost-old", type: "lost", stage: 0, createdAt: "2026-01-01T00:01:00Z" },
    { id: "medical", type: "medical", stage: 0, createdAt: "2026-01-01T00:10:00Z" }
  ].sort(byUrgency).map((alert) => alert.id).join()`);
  assert.equal(order, "medical,lost-old,lost-new,answered");
});

test("places are read from numbers or a full map address, and nonsense is refused", async () => {
  const { app } = await phone();
  const read = (value) => JSON.parse(app.run(`JSON.stringify(parsePlace(${JSON.stringify(value)}))`));
  assert.deepEqual(read("21.4225, 39.8262"), { lat: 21.4225, lng: 39.8262 });
  assert.deepEqual(read("https://www.google.com/maps/place/x/@21.40,39.80,17z/data=!3d21.4225!4d39.8262"), { lat: 21.4225, lng: 39.8262 });
  assert.equal(read("فندق مكة"), null);
});

test("the nearest medical point and the direction are correct", async () => {
  const { app } = await phone();
  app.run(`state.geoLocation = { lat: ${ARAFAT.lat}, lng: ${ARAFAT.lng}, capturedAt: new Date().toISOString() };
    state.medical = { version: 1, source: "x", points: [{ name: "far", lat: 21.42, lng: 39.87 }, { name: "near", lat: 21.356, lng: 39.985 }] }`);
  assert.equal(app.run("nearestMedical().name"), "near");
  assert.equal(app.run(`compassName(heading(${JSON.stringify(ARAFAT)}, ${JSON.stringify(HARAM)}))`), "الشمال الغربي");
  app.run("state.medical = { version: 0, source: '', points: [] }");
  assert.equal(app.run("nearestMedicalPanel()"), "");
});

test("the group map bundles pilgrims standing together but never hides an alert", async () => {
  const { app } = await phone();
  const result = JSON.parse(app.run(`
    state.features = { live: true }; state.role = "contractor";
    const now = new Date().toISOString();
    mock.pilgrims = Array.from({ length: 30 }, (_, index) => ({ username: "u" + index, ar: "حاج", en: "p", lastPlace: { lat: 21.4 + index / 1e6, lng: 39.9, capturedAt: now } }));
    state.alerts = [{ id: "X", ownerPhone: "u0", type: "medical", person: "حاج", stage: 0, resolved: false, locationCoords: { lat: 21.4, lng: 39.9, capturedAt: now }, createdAt: now }];
    const marks = clusterMarks(groupMarks(), 50);
    JSON.stringify({ alerts: marks.filter((mark) => mark.alert).length, bundled: marks.reduce((sum, mark) => sum + (mark.count || 0), 0) })`));
  assert.deepEqual(result, { alerts: 1, bundled: 29 });
});

test("a medical alert offers the ambulance; a lost alert does not", async () => {
  const { app } = await phone({ geolocation: answer(ARAFAT) });
  await app.run('createAlert("lost")');
  assert.doesNotMatch(app.html(), /call-ambulance/);
  await app.run('createAlert("medical")');
  assert.match(app.html(), /الإسعاف 997/);
});
