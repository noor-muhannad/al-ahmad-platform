import assert from "node:assert/strict";
import test from "node:test";
import { startWorker } from "./helpers.mjs";

test("two pilgrims using the same alert id both reach the guide", async () => {
  const server = await startWorker();
  for (const name of ["pil1", "pil2"]) await server.addAccount(name, "pilgrim");
  await server.addAccount("guide", "maleGuide");
  for (const name of ["pil1", "pil2"]) {
    assert.equal((await server.call(await server.login(name), "POST", "/alerts", { id: "AL-1", type: "lost" })).status, 201);
  }
  const { data } = await server.call(await server.login("guide"), "GET", "/state");
  assert.deepEqual(data.alerts.map((alert) => alert.person).sort(), ["pil1", "pil2"]);
});

test("resending the same alert does not duplicate it, and its owner can refresh the location", async () => {
  const server = await startWorker();
  await server.addAccount("pil1", "pilgrim");
  await server.addAccount("pil2", "pilgrim");
  const token = await server.login("pil1");
  const alert = { id: "AL-1", type: "lost", createdAt: new Date().toISOString() };
  await server.call(token, "POST", "/alerts", alert);
  await server.call(token, "POST", "/alerts", alert);
  const locationCoords = { lat: 21.35, lng: 39.98, accuracy: 9, capturedAt: new Date().toISOString() };
  assert.equal((await server.call(await server.login("pil2"), "PUT", "/alerts/AL-1", { locationCoords })).status, 403);
  const { data } = await server.call(token, "PUT", "/alerts/AL-1", { locationCoords });
  assert.equal(data.alerts.length, 1);
  assert.deepEqual(data.alerts[0].locationCoords, locationCoords);
  assert.equal(data.alerts[0].pressedAt, alert.createdAt);
});

test("unsafe alert ids and impossible coordinates are not stored", async () => {
  const server = await startWorker();
  await server.addAccount("pil1", "pilgrim");
  const { data } = await server.call(await server.login("pil1"), "POST", "/alerts", { id: '"><img src=x>', type: "lost", locationCoords: { lat: 500, lng: 1 } });
  assert.match(data.alerts[0].id, /^AL-[0-9a-f-]+$/);
  assert.equal(data.alerts[0].locationCoords, null);
});

test("alert flooding stops after ten in ten minutes", async () => {
  const server = await startWorker();
  await server.addAccount("pil1", "pilgrim");
  const token = await server.login("pil1");
  const statuses = [];
  for (let index = 0; index < 12; index += 1) statuses.push((await server.call(token, "POST", "/alerts", { id: `F-${index}`, type: "lost" })).status);
  assert.deepEqual(statuses, [...Array(10).fill(201), 429, 429]);
});

test("changing or resetting a password ends older sessions", async () => {
  const server = await startWorker();
  await server.addAccount("pil1", "pilgrim");
  const old = await server.login("pil1");
  const changed = await server.call(old, "POST", "/auth/change-password", { currentPassword: "1234", newPassword: "5678" });
  assert.equal((await server.call(old, "GET", "/state")).status, 401);
  assert.equal((await server.call(changed.data.token, "GET", "/state")).status, 200);
  await server.call(server.admin, "PUT", "/admin/accounts/pil1", { password: "9999" });
  assert.equal((await server.call(changed.data.token, "GET", "/state")).status, 401);
});

test("pilgrims receive only their campaign team's numbers, and pages carry a script policy", async () => {
  const server = await startWorker();
  await server.addAccount("pil1", "pilgrim", { phone: "+111" });
  await server.addAccount("boss", "contractor", { phone: "+222" });
  await server.addAccount("guide", "maleGuide", { phone: "+333" });
  await server.addAccount("other", "maleGuide", { phone: "+444", campaignId: "" });
  const { data } = await server.call(await server.login("pil1"), "GET", "/state");
  assert.deepEqual(data.contacts.map((contact) => contact.phone), ["+333", "+222"]);
  assert.match((await server.fetchWorker("/")).headers.get("content-security-policy"), /script-src 'self'/);
});
