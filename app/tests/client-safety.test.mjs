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

test("a stale saved location is replaced by the current one", async () => {
  const { app, received } = await phone({ geolocation: answer(ARAFAT) });
  app.run(`state.geoLocation = { lat: ${HARAM.lat}, lng: ${HARAM.lng}, accuracy: 5, capturedAt: new Date(Date.now() - 3600000).toISOString() }`);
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
  assert.match(app.html(), /آخر موقع معروف، وليس الحالي/);
});

test("lost and medical alerts pressed offline both arrive, without a false confirmation first", async () => {
  const { app, network, received } = await phone({ geolocation: answer(ARAFAT) });
  network.down = true;
  await app.run('createAlert("lost")');
  await app.run('createAlert("medical")');
  assert.match(app.html(), /لم يصل البلاغ بعد/);
  assert.doesNotMatch(app.html(), /تم استلام البلاغ/);
  network.down = false; // No "online" event: the phone never noticed the outage.
  await app.tick();
  assert.deepEqual((await received()).map((alert) => alert.type).sort(), ["lost", "medical"]);
  assert.match(app.html(), /تم استلام البلاغ/);
});

test("closing and reopening offline keeps the lost button and the unsent alert", async () => {
  const { app, api, storage, network, received } = await phone({ geolocation: answer(ARAFAT) });
  network.down = true;
  await app.run('createAlert("lost")');
  const reopened = await openApp({ api, storage });
  reopened.run('setState({ screen: "home" })');
  assert.match(reopened.html(), /data-type="lost"/);
  assert.match(reopened.html(), /لم يصل البلاغ بعد/);
  network.down = false;
  await reopened.tick();
  assert.equal((await received()).length, 1);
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
    mock.pilgrims = [{ id: evil, username: "p", ar: evil, en: evil, room: evil, illness: evil, medications: evil, gender: evil, phone: evil }];
    mock.announcements = [{ id: evil, ar: evil, en: evil }];
    mock.schedules = [{ time: evil, ar: evil, en: evil }];
    state = { ...state, role: "maleGuide", displayName: evil, alerts: [{ id: evil, ownerPhone: "p", type: "lost", person: evil, location: evil, stage: 0, createdAt: new Date().toISOString() }] };
    renderPilgrims() + renderDashboard() + renderComms() + topbar()`);
  assert.doesNotMatch(html, /<img src=x/);
});

test("the admin's copy of other people's health data is not written to storage", async () => {
  const { app, storage } = await phone();
  app.run('setState({ role: "admin", accounts: [{ username: "p", illness: "SECRET" }] })');
  assert.doesNotMatch(storage.getItem("alAhmad.mvp.state"), /SECRET/);
  assert.equal(storage.getItem("alAhmad.session.token"), null);
});
