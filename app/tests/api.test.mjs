import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { mkdtemp, rm } from "node:fs/promises";
import net from "node:net";
import os from "node:os";
import path from "node:path";
import test from "node:test";

async function freePort() {
  return new Promise((resolve, reject) => {
    const server = net.createServer();
    server.once("error", reject);
    server.listen(0, "127.0.0.1", () => {
      const { port } = server.address();
      server.close(() => resolve(port));
    });
  });
}

async function waitForApi(baseUrl) {
  for (let attempt = 0; attempt < 40; attempt += 1) {
    try {
      const response = await fetch(`${baseUrl}/health`);
      if (response.ok) return;
    } catch {
      // The child process may still be starting.
    }
    await new Promise((resolve) => setTimeout(resolve, 50));
  }
  throw new Error("API did not start in time.");
}

test("admin manages campaigns while pilgrim alerts stay within the assigned campaign", async () => {
  const temporary = await mkdtemp(path.join(os.tmpdir(), "al-ahmad-api-"));
  const port = await freePort();
  const baseUrl = `http://127.0.0.1:${port}`;
  const child = spawn(process.execPath, ["server/demo-api.js"], {
    cwd: process.cwd(),
    env: {
      ...process.env,
      PORT: String(port),
      AL_AHMAD_DATA_FILE: path.join(temporary, "test-db.json"),
      AL_AHMAD_AUTH_SECRET: "test-secret-that-is-not-used-in-production",
      AL_AHMAD_ADMIN_USERNAME: "مدير الاختبار",
      AL_AHMAD_ADMIN_DISPLAY_NAME: "مدير الاختبار",
      AL_AHMAD_ADMIN_PASSWORD: "Local-test-only-4829"
    },
    stdio: ["ignore", "pipe", "pipe"]
  });

  const request = (url, options = {}) => fetch(`${baseUrl}${url}`, {
    ...options,
    headers: { Origin: "http://localhost:4173", "Content-Type": "application/json", ...(options.headers || {}) }
  });

  try {
    await waitForApi(baseUrl);
    assert.equal((await request("/state")).status, 401);
    assert.equal((await request("/auth/request-otp", { method: "POST", body: "{}" })).status, 404);

    const adminLogin = await request("/auth/login", {
      method: "POST",
      body: JSON.stringify({ username: "مدير الاختبار", password: "Local-test-only-4829", role: "pilgrim" })
    });
    assert.equal(adminLogin.status, 200);
    const admin = await adminLogin.json();
    assert.equal(admin.role, "admin");
    assert.equal(admin.username, "مدير الاختبار");
    assert.equal(admin.mustChangePassword, false);

    const adminRequest = (url, options = {}) => request(url, {
      ...options,
      headers: { Authorization: `Bearer ${admin.token}`, ...(options.headers || {}) }
    });
    assert.equal((await adminRequest("/admin/accounts")).status, 200);

    const firstCampaignResponse = await adminRequest("/admin/campaigns", {
      method: "POST",
      body: JSON.stringify({ name: "حملة بغداد", code: "BGD-1", hotel: "فندق بغداد", gathering: "بوابة المطار" })
    });
    assert.equal(firstCampaignResponse.status, 201);
    const firstCampaign = (await firstCampaignResponse.json()).campaigns[0];

    const secondCampaignResponse = await adminRequest("/admin/campaigns", {
      method: "POST",
      body: JSON.stringify({ name: "حملة البصرة", code: "BSR-2", hotel: "فندق البصرة", gathering: "المحطة" })
    });
    assert.equal(secondCampaignResponse.status, 201);
    const secondCampaign = (await secondCampaignResponse.json()).campaigns.find((item) => item.code === "BSR-2");

    const createPilgrim = await adminRequest("/admin/accounts", {
      method: "POST",
      body: JSON.stringify({
        username: "علي حسن",
        displayName: "علي حسن",
        phone: "+9647700000000",
        password: "1234",
        role: "pilgrim",
        campaignId: firstCampaign.id,
        age: 67,
        gender: "male",
        illness: "السكري",
        medications: "إنسولين"
      })
    });
    assert.equal(createPilgrim.status, 201);
    const createdPilgrim = (await createPilgrim.json()).accounts.find((item) => item.username === "علي حسن");
    assert.equal(createdPilgrim.campaignId, firstCampaign.id);
    assert.equal(createdPilgrim.age, 67);
    assert.equal(createdPilgrim.phone, "+9647700000000");

    const createSecondPilgrim = await adminRequest("/admin/accounts", {
      method: "POST",
      body: JSON.stringify({
        username: "حسن كريم",
        displayName: "حسن كريم",
        phone: "+9647800000000",
        password: "4321",
        role: "pilgrim",
        campaignId: firstCampaign.id
      })
    });
    assert.equal(createSecondPilgrim.status, 201);

    for (const account of [
      { username: "متعهد بغداد", campaignId: firstCampaign.id },
      { username: "متعهد البصرة", campaignId: secondCampaign.id }
    ]) {
      const response = await adminRequest("/admin/accounts", {
        method: "POST",
        body: JSON.stringify({ ...account, displayName: account.username, password: "5678", role: "contractor" })
      });
      assert.equal(response.status, 201);
    }

    const pilgrimLogin = await request("/auth/login", {
      method: "POST",
      body: JSON.stringify({ username: "علي حسن", password: "1234", role: "admin" })
    });
    assert.equal(pilgrimLogin.status, 200);
    const pilgrim = await pilgrimLogin.json();
    assert.equal(pilgrim.role, "pilgrim");

    const pilgrimRequest = (url, options = {}) => request(url, {
      ...options,
      headers: { Authorization: `Bearer ${pilgrim.token}`, ...(options.headers || {}) }
    });
    assert.equal((await pilgrimRequest("/admin/accounts")).status, 403);
    assert.equal((await pilgrimRequest("/join-group", { method: "POST", body: JSON.stringify({ code: "BSR-2" }) })).status, 403);
    const pilgrimState = await (await pilgrimRequest("/state")).json();
    assert.equal(pilgrimState.campaign.id, firstCampaign.id);
    assert.equal(pilgrimState.currentAccount.illness, "السكري");

    const alertResponse = await pilgrimRequest("/alerts", {
      method: "POST",
      body: JSON.stringify({ id: "AL-TEST", type: "medical", person: "علي حسن", locationCoords: { lat: 33.3, lng: 44.4, accuracy: 12 } })
    });
    assert.equal(alertResponse.status, 201);
    const firstAlert = (await alertResponse.json()).alerts[0];
    assert.equal(firstAlert.campaignId, firstCampaign.id);
    assert.equal(firstAlert.person, "علي حسن");

    const secondPilgrimLogin = await request("/auth/login", {
      method: "POST",
      body: JSON.stringify({ username: "حسن كريم", password: "4321" })
    });
    assert.equal(secondPilgrimLogin.status, 200);
    const secondPilgrim = await secondPilgrimLogin.json();
    const secondPilgrimRequest = (url, options = {}) => request(url, {
      ...options,
      headers: { Authorization: `Bearer ${secondPilgrim.token}`, ...(options.headers || {}) }
    });
    const secondAlertResponse = await secondPilgrimRequest("/alerts", {
      method: "POST",
      body: JSON.stringify({ id: "AL-SECOND", type: "lost", person: "علي حسن" })
    });
    assert.equal(secondAlertResponse.status, 201);
    const secondAlert = (await secondAlertResponse.json()).alerts[0];
    assert.equal(secondAlert.person, "حسن كريم");
    assert.equal(secondAlert.ownerPhone, "حسن كريم");

    const forbiddenUpdate = await pilgrimRequest("/alerts/AL-TEST", {
      method: "PUT",
      body: JSON.stringify({ stage: 2 })
    });
    assert.equal(forbiddenUpdate.status, 403);

    const loginContractor = async (username) => {
      const response = await request("/auth/login", {
        method: "POST",
        body: JSON.stringify({ username, password: "5678" })
      });
      assert.equal(response.status, 200);
      const payload = await response.json();
      return (url, options = {}) => request(url, {
        ...options,
        headers: { Authorization: `Bearer ${payload.token}`, ...(options.headers || {}) }
      });
    };

    const baghdadContractor = await loginContractor("متعهد بغداد");
    const baghdadState = await (await baghdadContractor("/state")).json();
    assert.equal(baghdadState.alerts.length, 2);
    assert.deepEqual(new Set(baghdadState.alerts.map((alert) => alert.person)), new Set(["علي حسن", "حسن كريم"]));
    assert.equal(baghdadState.pilgrims[0].medications, "إنسولين");
    assert.equal(baghdadState.pilgrims[0].phone, "+9647700000000");
    assert.deepEqual(baghdadState.alerts.find((alert) => alert.id === "AL-TEST").locationCoords, { lat: 33.3, lng: 44.4, accuracy: 12, capturedAt: null });

    const basraContractor = await loginContractor("متعهد البصرة");
    const basraState = await (await basraContractor("/state")).json();
    assert.equal(basraState.alerts.length, 0);
    assert.equal(basraState.pilgrims.length, 0);
    assert.equal((await basraContractor("/alerts/AL-TEST", {
      method: "PUT",
      body: JSON.stringify({ stage: 2 })
    })).status, 403);

    const allowedUpdate = await baghdadContractor("/alerts/AL-TEST", {
      method: "PUT",
      body: JSON.stringify({ stage: 2 })
    });
    assert.equal(allowedUpdate.status, 200);
    assert.equal((await allowedUpdate.json()).alerts.find((alert) => alert.id === "AL-TEST").stage, 2);

    const suspend = await adminRequest(`/admin/accounts/${encodeURIComponent("علي حسن")}`, {
      method: "PUT",
      body: JSON.stringify({ displayName: "علي حسن", role: "pilgrim", campaignId: firstCampaign.id, active: false })
    });
    assert.equal(suspend.status, 200);
    assert.equal((await pilgrimRequest("/state")).status, 401);

    const deleteCampaign = await adminRequest(`/admin/campaigns/${encodeURIComponent(secondCampaign.id)}`, { method: "DELETE" });
    assert.equal(deleteCampaign.status, 200);
    assert.equal((await deleteCampaign.json()).accounts.find((item) => item.username === "متعهد البصرة").campaignId, "");
  } finally {
    child.kill("SIGTERM");
    await rm(temporary, { recursive: true, force: true });
  }
});
