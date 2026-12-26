import assert from "node:assert/strict";
import { after, before, test } from "node:test";
import { WebSocket } from "ws";
import { startServer } from "./helpers.mjs";

let s, one, two;
const people = {};
before(async () => {
  s = await startServer({ ESCALATE_SECONDS: "2" });
  [one, two] = [await s.campaign("ONE-1"), await s.campaign("TWO-2")];
  for (const [name, role, campaign] of [["boss", "contractor", one], ["hassan", "maleGuide", one], ["zainab", "femaleGuide", one], ["outsider", "maleGuide", two]]) {
    await s.add(role, campaign, { username: name });
    people[name] = (await s.login(name)).data.token;
  }
});
after(() => s.stop());

function connect(token, base = s.base) {
  const socket = new WebSocket(`${base.replace("http", "ws")}/api/live`);
  const events = [];
  let closed = 0;
  socket.on("open", () => socket.send(JSON.stringify({ token })));
  socket.on("message", (raw) => events.push(JSON.parse(raw)));
  socket.on("close", (code) => { closed = code; });
  const until = async (check, seconds = 9) => {
    for (const end = Date.now() + seconds * 1000; Date.now() < end; await new Promise((resolve) => setTimeout(resolve, 20))) {
      const found = events.find(check);
      if (found) return found;
    }
    throw new Error(`Not received. Got: ${JSON.stringify(events)}`);
  };
  return { events, until, ready: () => until((event) => event.event === "ready"), close: () => socket.close(), code: () => closed };
}

test("the guide hears the alert, and the pilgrim hears who is coming", async () => {
  const pilgrim = await s.pilgrim(one, { displayName: "كاظم" });
  const [phone, guide, stranger, fake] = [connect(pilgrim.token), connect(people.hassan), connect(people.outsider), connect("wrong")];
  await Promise.all([phone.ready(), guide.ready(), stranger.ready()]);
  const start = Date.now();
  await s.call(pilgrim.token, "POST", "/api/alerts", { id: "L-1", type: "lost" });
  await guide.until((event) => event.data?.id === "L-1");
  assert.ok(Date.now() - start < 1000);
  assert.equal((await s.call(people.outsider, "POST", "/api/alerts/L-1/accept", {})).status, 404);
  assert.equal((await s.call(pilgrim.token, "POST", "/api/alerts/L-1/accept", {})).status, 403);
  assert.equal((await s.call(people.hassan, "POST", "/api/alerts/L-1/accept", {})).status, 200);
  assert.equal((await phone.until((event) => event.data?.responder)).data.responder.name, "hassan");
  const second = await s.call(people.boss, "POST", "/api/alerts/L-1/accept", {});
  assert.deepEqual([second.status, second.data.error, second.data.alert.responder.name], [409, "already_accepted", "hassan"]);
  await s.call(people.boss, "POST", "/api/alerts/L-1/accept", { takeOver: true });
  await phone.until((event) => event.data?.responder?.name === "boss");
  assert.equal(stranger.events.length, 1);
  assert.equal(fake.code(), 4401);
  for (const socket of [phone, guide, stranger]) socket.close();
});

test("two guides accepting at the same moment: exactly one wins", async () => {
  const pilgrim = await s.pilgrim(one);
  await s.call(pilgrim.token, "POST", "/api/alerts", { id: "L-2", type: "lost" });
  const results = await Promise.all(["hassan", "zainab", "boss"].map((name) => s.call(people[name], "POST", "/api/alerts/L-2/accept", {})));
  assert.deepEqual(results.map((result) => result.status).sort(), [200, 409, 409]);
});

test("an unanswered alert is raised to the team and the admin once; an answered one is not", async () => {
  const [quiet, answered] = [await s.pilgrim(one, { gender: "female" }), await s.pilgrim(one)];
  const admin = connect(s.admin);
  await admin.ready();
  await s.call(quiet.token, "POST", "/api/alerts", { id: "L-3", type: "lost" });
  await s.call(answered.token, "POST", "/api/alerts", { id: "L-4", type: "lost" });
  await s.call(people.hassan, "POST", "/api/alerts/L-4/accept", {});
  assert.equal((await admin.until((event) => event.data?.id === "L-3")).data.audience, "women");
  const raised = await admin.until((event) => event.data?.id === "L-3" && event.data.escalatedAt);
  assert.equal(raised.data.audience, "team");
  await new Promise((resolve) => setTimeout(resolve, 6000));
  assert.equal(admin.events.filter((event) => event.data?.id === "L-3" && event.data.escalatedAt).length, 1);
  assert.ok(!admin.events.some((event) => event.data?.id === "L-4" && event.data.escalatedAt));
  admin.close();
});

test("a woman's medical alert goes to everyone at once, and an alert with no team goes to the admin at once", async () => {
  const woman = await s.pilgrim(one, { gender: "female" });
  assert.equal((await s.call(woman.token, "POST", "/api/alerts", { id: "L-5", type: "medical" })).data.alerts[0].audience, "team");
  const alone = await s.pilgrim(await s.campaign("EMPTY-3"));
  assert.ok((await s.call(alone.token, "POST", "/api/alerts", { id: "L-6", type: "lost" })).data.alerts[0].escalatedAt);
});

test("a guide reports for a pilgrim and the last known place is used", async () => {
  const pilgrim = await s.pilgrim(one, { displayName: "أم علي" });
  const capturedAt = new Date(Date.now() - 1800_000).toISOString();
  const place = { lat: 21.41, lng: 39.89, accuracy: 20, capturedAt };
  assert.equal((await s.call(pilgrim.token, "POST", "/api/place", { locationCoords: place })).status, 200);
  await s.call(pilgrim.token, "POST", "/api/place", { locationCoords: { ...place, lat: 1, capturedAt: new Date(Date.now() - 7200_000).toISOString() } });
  assert.equal((await s.call(people.outsider, "POST", "/api/alerts/report", { pilgrim: pilgrim.username, type: "lost" })).status, 404);
  assert.equal((await s.call(pilgrim.token, "POST", "/api/alerts/report", { pilgrim: pilgrim.username, type: "lost" })).status, 403);
  const { alerts, pilgrims } = (await s.call(people.hassan, "POST", "/api/alerts/report", { pilgrim: pilgrim.username, type: "lost", notes: "قرب الجمرات" })).data;
  const alert = alerts.find((item) => item.ownerPhone === pilgrim.username);
  assert.deepEqual([alert.person, alert.reportedBy, alert.locationCoords.lat, alert.locationCoords.capturedAt], ["أم علي", "hassan", 21.41, capturedAt]);
  assert.equal(pilgrims.find((item) => item.username === pilgrim.username).lastPlace.lat, 21.41);
  await s.call(pilgrim.token, "DELETE", "/api/place");
  assert.equal((await s.db.query("SELECT count(*)::int AS n FROM last_places")).rows[0].n, 0);
});

test("an organizer assigns a guide; the pilgrim hears nothing until that guide accepts", async () => {
  const pilgrim = await s.pilgrim(one);
  const phone = connect(pilgrim.token);
  await phone.ready();
  await s.call(pilgrim.token, "POST", "/api/alerts", { id: "A-1", type: "medical" });
  assert.equal((await s.call(people.hassan, "POST", "/api/alerts/A-1/assign", { username: "zainab" })).status, 403);
  assert.equal((await s.call(people.boss, "POST", "/api/alerts/A-1/assign", { username: "outsider" })).data.error, "not_in_team");
  const assigned = (await s.call(people.boss, "POST", "/api/alerts/A-1/assign", { username: "zainab" })).data.alert;
  assert.deepEqual([assigned.assigned.name, assigned.responder, assigned.stage], ["zainab", null, 0]);
  await s.call(people.zainab, "POST", "/api/alerts/A-1/accept", {});
  assert.equal((await phone.until((event) => event.data?.responder)).data.responder.name, "zainab");
  // Someone else is asked to replace her: no "take over" needed, because the organizer asked.
  await s.call(people.boss, "POST", "/api/alerts/A-1/assign", { username: "hassan" });
  assert.equal((await s.call(people.hassan, "POST", "/api/alerts/A-1/accept", {})).status, 200);
  assert.equal((await s.call(people.boss, "POST", "/api/alerts/A-1/assign", { username: "hassan" })).data.error, "already_accepted");
  phone.close();
});

test("a silent assigned guide does not hold the alert: it goes back to everyone", async () => {
  const pilgrim = await s.pilgrim(one);
  const boss = connect(people.boss);
  await boss.ready();
  await s.call(pilgrim.token, "POST", "/api/alerts", { id: "A-2", type: "lost" });
  await s.call(people.boss, "POST", "/api/alerts/A-2/assign", { username: "hassan" });
  const raised = await boss.until((event) => event.data?.id === "A-2" && event.data.escalatedAt);
  assert.equal(raised.data.assigned, null);
  boss.close();
});

test("a new place reaches the pilgrim's own team only", async () => {
  const pilgrim = await s.pilgrim(one);
  const [guide, stranger] = [connect(people.hassan), connect(people.outsider)];
  await Promise.all([guide.ready(), stranger.ready()]);
  await s.call(pilgrim.token, "POST", "/api/place", { locationCoords: { lat: 21.4, lng: 39.9, accuracy: 5, capturedAt: new Date().toISOString() } });
  assert.equal((await guide.until((event) => event.event === "place")).data.username, pilgrim.username);
  assert.ok(!stranger.events.some((event) => event.event === "place"));
  guide.close();
  stranger.close();
});

test("without Redis, live alerts still reach phones on the same server", async () => {
  const broken = await startServer({ REDIS_URL: "redis://127.0.0.1:1" });
  try {
    const campaign = await broken.campaign("RED-1");
    await broken.add("maleGuide", campaign, { username: "guide" });
    const guide = connect((await broken.login("guide")).data.token, broken.base);
    await guide.ready();
    const pilgrim = await broken.pilgrim(campaign);
    await broken.call(pilgrim.token, "POST", "/api/alerts", { id: "R-2", type: "medical" });
    await guide.until((event) => event.data?.id === "R-2");
    guide.close();
  } finally {
    await broken.stop();
  }
});
