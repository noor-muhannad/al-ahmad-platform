import assert from "node:assert/strict";
import { after, before, test } from "node:test";
import { startServer } from "./helpers.mjs";

let s, one, two, boss, guide;
before(async () => {
  s = await startServer();
  [one, two] = [await s.campaign("ONE-1"), await s.campaign("TWO-2")];
  await s.add("contractor", one, { username: "boss one", phone: "+9647001" });
  await s.add("maleGuide", one, { username: "guide one", phone: "+9647002" });
  await s.add("femaleGuide", one, { username: "guide she", phone: "+9647003" });
  boss = (await s.login("boss one")).data.token;
  guide = (await s.login("guide one")).data.token;
});
after(() => s.stop());

test("every route is closed without a session, except the public ones", async () => {
  for (const [method, path] of [["GET", "/api/state"], ["POST", "/api/alerts"], ["PUT", "/api/alerts/x"], ["GET", "/api/admin/accounts"], ["POST", "/api/admin/accounts"], ["GET", "/api/admin/audit"], ["GET", "/api/push/public-key"], ["DELETE", "/api/account"], ["POST", "/api/profiles"]]) {
    assert.equal((await s.call("", method, path, method === "GET" ? undefined : {})).status, 401, `${method} ${path}`);
  }
  assert.equal((await s.call("made-up-token", "GET", "/api/state")).status, 401);
});

test("the first admin password must be changed, and the old session ends", async () => {
  assert.equal((await s.call(s.first, "GET", "/api/state")).status, 401);
  assert.equal((await s.login("admin", "First-start-1")).status, 401);
});

test("short and common passwords are refused", async () => {
  for (const password of ["1234", "1234567", "12345678"]) {
    assert.equal((await s.call(s.admin, "POST", "/api/admin/accounts", { username: "weak one", displayName: "x", role: "maleGuide", password })).data.error, "weak_password");
  }
});

test("the trial copy may allow four characters, with a limit on guesses for the whole account", async () => {
  const trial = await startServer({ MIN_PASSWORD_LENGTH: "4", ADMIN_USERNAME: `trial${Date.now()}`, ADMIN_PASSWORD: "7395" });
  try {
    const from = (n) => ({ "X-Forwarded-For": `203.0.${Math.floor(Math.random() * 250)}.${n}` });
    const user = (await trial.db.query("SELECT username FROM accounts")).rows[0].username;
    const signIn = (password, n) => trial.call("", "POST", "/api/auth/login", { username: user, password }, from(n));
    const { data } = await signIn("7395", 1);
    const change = (newPassword) => trial.call(data.token, "POST", "/api/auth/change-password", { currentPassword: "7395", newPassword });
    assert.deepEqual((await change("123")).data, { ok: false, error: "weak_password", min: 4 });
    assert.equal((await change("1234")).data.error, "weak_password");
    assert.equal((await change("8264")).status, 200);
    for (let n = 2; n < 32; n += 1) assert.equal((await signIn("0001", n)).status, 401);
    assert.equal((await signIn("0002", 40)).status, 429);
  } finally { await trial.stop(); }
});

test("any text is a valid name, and it can sign in, be edited and be deleted", async () => {
  for (const username of ["علي حسن (أبو محمد)", "noor@example.com", "حاج 🕋 #1", "a", "..", "a/b?c=%2F&d", "'; DROP TABLE accounts; --", "<img src=x onerror=alert(1)>", "ع".repeat(100)]) {
    const made = await s.call(s.admin, "POST", "/api/admin/accounts", { username: `  ${username} `, displayName: username, role: "maleGuide", campaignId: one, password: "Staff-pass-1" });
    assert.equal(made.status, 201, `${username}: ${made.raw}`);
    assert.equal(made.data.accounts.find((account) => account.username === made.data.username)?.displayName, username);
    assert.equal((await s.login(username.toUpperCase())).status, 200, username);
    const path = `/api/admin/accounts/${/^\.+$/.test(username) ? "%20" : ""}${encodeURIComponent(made.data.username)}`;
    assert.equal((await s.call(s.admin, "PUT", path, { displayName: `${username.slice(0, 90)} @2` })).status, 200, username);
    assert.equal((await s.call(s.admin, "DELETE", path)).status, 200, username);
  }
});

test("blank, too long and repeated names are refused with their own reason", async () => {
  const add = async (username, displayName = "x", role = "maleGuide") =>
    (await s.call(s.admin, "POST", "/api/admin/accounts", { username, displayName, role, campaignId: one, password: "Staff-pass-1" })).data.error;
  for (const blank of ["   ", "\u200b", "\u0000", "\u200d"]) {
    assert.equal(await add(blank), "username_required");
    assert.equal(await add(blank, "x", "pilgrim"), "username_required");
    assert.equal(await add("someone", blank), "display_name_required");
  }
  assert.equal(await add(""), "username_required");
  assert.equal(await add("x".repeat(101)), "username_too_long");
  assert.equal(await add("someone", "x".repeat(101)), "display_name_too_long");
  assert.equal(await add("Repeat@Example.com"), undefined);
  assert.equal(await add("  repeat@example.COM "), "username_exists");
  assert.equal(await add("\u200fحاج مكرر"), undefined);
  assert.equal(await add("حاج مكرر"), "username_exists");
});

test("a card signs the pilgrim in, a new card stops the old one, and a lost card closes the session", async () => {
  const username = await s.add("pilgrim", one);
  const first = await s.card(username);
  const session = (await s.scan(first.cardUrl)).data;
  assert.equal(session.role, "pilgrim");
  const second = await s.card(username);
  assert.equal((await s.scan(first.cardUrl)).status, 401);
  assert.equal((await s.call(session.token, "GET", "/api/state")).status, 200);
  await s.card(username, boss, { lost: true });
  assert.equal((await s.scan(second.cardUrl)).status, 401);
  assert.equal((await s.call(session.token, "GET", "/api/state")).status, 401);
  assert.equal((await s.login(username, "")).status, 401);
  const stored = JSON.stringify((await s.db.query("SELECT * FROM login_cards")).rows);
  assert.ok(!stored.includes(first.cardUrl.split("=")[1]));
});

test("wrong passwords block the guesser, not the owner", async () => {
  await s.add("maleGuide", one, { username: "victim" });
  const attacker = { "X-Forwarded-For": `198.51.${Math.floor(Math.random() * 250)}.${Math.floor(Math.random() * 250)}` };
  const tries = await Promise.all(Array.from({ length: 20 }, () => s.call("", "POST", "/api/auth/login", { username: "victim", password: "wrong" }, attacker)));
  assert.equal(tries.filter((result) => result.status === 401).length, 8);
  assert.equal((await s.login("victim")).status, 200);
});

test("an organizer manages only pilgrims and guides of the same campaign", async () => {
  const mine = await s.add("pilgrim", "", {}, boss);
  assert.equal((await s.db.query("SELECT campaign_id FROM accounts WHERE username=$1", [mine])).rows[0].campaign_id, one);
  const outsider = await s.add("pilgrim", two);
  const sneaky = await s.add("pilgrim", two, {}, boss);
  assert.equal((await s.db.query("SELECT campaign_id FROM accounts WHERE username=$1", [sneaky])).rows[0].campaign_id, one);
  for (const role of ["admin", "contractor"]) {
    assert.equal((await s.call(boss, "POST", "/api/admin/accounts", { username: "new boss", displayName: "x", role, password: "Staff-pass-1" })).status, 403);
    assert.equal((await s.call(boss, "PUT", `/api/admin/accounts/${mine}`, { role })).status, 403);
  }
  for (const target of [outsider, "admin", "boss one"]) {
    const path = `/api/admin/accounts/${encodeURIComponent(target)}`;
    assert.equal((await s.call(boss, "PUT", path, { displayName: "x" })).status, 404, target);
    assert.equal((await s.call(boss, "DELETE", path)).status, 404, target);
    assert.equal((await s.call(boss, "POST", `${path}/card`, {})).status, 404, target);
  }
  const list = (await s.call(boss, "GET", "/api/admin/accounts")).data;
  assert.ok(list.accounts.every((account) => account.campaignId === one && !["admin", "contractor"].includes(account.role)));
  assert.equal((await s.call(boss, "GET", "/api/admin/campaigns")).status, 403);
  assert.equal((await s.call(boss, "GET", "/api/admin/audit")).status, 403);
  assert.equal((await s.call(guide, "GET", "/api/admin/accounts")).status, 403);
});

test("alerts reach the right campaign only", async () => {
  const pilgrim = await s.pilgrim(one, { illness: "السكري" });
  const other = await s.pilgrim(two);
  assert.equal((await s.call(guide, "POST", "/api/alerts", { type: "lost" })).status, 403);
  const pressed = new Date().toISOString();
  await s.call(pilgrim.token, "POST", "/api/alerts", { id: "AL-same", type: "medical", createdAt: pressed });
  await s.call(pilgrim.token, "POST", "/api/alerts", { id: "AL-same", type: "medical", createdAt: pressed });
  await s.call(other.token, "POST", "/api/alerts", { id: "AL-same", type: "lost" });
  const seen = (await s.call(guide, "GET", "/api/state")).data;
  assert.equal(seen.alerts.filter((alert) => alert.ownerPhone === pilgrim.username).length, 1);
  assert.ok(!seen.alerts.some((alert) => alert.ownerPhone === other.username));
  assert.equal((await s.call(other.token, "GET", "/api/state")).data.alerts.length, 1);
  assert.equal(seen.pilgrims.find((item) => item.username === pilgrim.username).illness, "السكري");
  const mine = (await s.call(pilgrim.token, "GET", "/api/state")).data;
  assert.equal(mine.pilgrims, undefined);
  assert.equal(mine.alerts[0].pressedAt, pressed);
  const locationCoords = { lat: 21.35, lng: 39.98, accuracy: 7, capturedAt: pressed };
  assert.equal((await s.call(other.token, "PUT", "/api/alerts/AL-same", { locationCoords })).status, 404);
  assert.equal((await s.call(pilgrim.token, "PUT", "/api/alerts/AL-same", { stage: 3 })).status, 403);
  assert.deepEqual((await s.call(pilgrim.token, "PUT", "/api/alerts/AL-same", { locationCoords })).data.alerts[0].locationCoords, locationCoords);
  assert.equal((await s.call(guide, "PUT", "/api/alerts/AL-same", { stage: 1 })).status, 200);
});

test("one pilgrim cannot flood the team", async () => {
  const { token } = await s.pilgrim(one);
  const statuses = [];
  for (let index = 0; index < 12; index += 1) statuses.push((await s.call(token, "POST", "/api/alerts", { id: `F-${token.slice(0, 5).replace(/[^A-Za-z0-9]/g, "0")}-${index}`, type: "lost" })).status);
  assert.deepEqual(statuses.slice(9), [201, 429, 429]);
});

test("a burst of 300 alerts from 100 pilgrims is stored completely", async () => {
  const pilgrims = await Promise.all(Array.from({ length: 100 }, () => s.pilgrim(two)));
  const results = await Promise.all(pilgrims.flatMap(({ token }, person) => [0, 1, 2].map((index) => s.call(token, "POST", "/api/alerts", { id: `B-${person}-${index}`, type: "lost" }))));
  assert.ok(results.every((result) => result.status === 201));
  assert.equal((await s.db.query("SELECT count(*)::int AS n FROM alerts WHERE id LIKE 'B-%'")).rows[0].n, 300);
});

test("health data and passports are sealed in the database", async () => {
  const pilgrim = await s.pilgrim(one, { illness: "ربو", medications: "بخاخ" });
  await s.call(pilgrim.token, "POST", "/api/profiles", { passport: "A1234567", conditions: "حساسية" });
  const dump = JSON.stringify([(await s.db.query("SELECT * FROM accounts")).rows, (await s.db.query("SELECT * FROM profiles")).rows]);
  for (const secret of ["ربو", "بخاخ", "A1234567", "حساسية"]) assert.ok(!dump.includes(secret));
  const { profile, currentAccount } = (await s.call(pilgrim.token, "GET", "/api/state")).data;
  assert.deepEqual([profile.passport, profile.conditions, currentAccount.illness], ["A1234567", "حساسية", "ربو"]);
});

test("the wristband page offers a call and reveals nothing about the pilgrim", async () => {
  const username = await s.add("pilgrim", one, { displayName: "فاطمة السرية", gender: "female", illness: "القلب", phone: "+9647999" });
  const { wristbandUrl } = await s.card(username);
  const path = new URL(wristbandUrl).pathname;
  const { raw, status } = await s.call("", "GET", path);
  assert.equal(status, 200);
  assert.ok(raw.indexOf("+9647003") > 0 && raw.indexOf("+9647003") < raw.indexOf("+9647002")); // the female guide first
  for (const secret of ["فاطمة", "القلب", "+9647999", username]) assert.ok(!raw.includes(secret), secret);
  assert.equal(new URL((await s.card(username)).wristbandUrl).pathname, path); // a reprinted card keeps the wristband working
  assert.match((await s.call("", "GET", "/b/unknown")).raw, /غير صالح/);
});

test("suspending an account ends its session at once, and staff views are recorded", async () => {
  const pilgrim = await s.pilgrim(one);
  assert.equal((await s.call(pilgrim.token, "GET", "/api/state")).status, 200);
  await s.call(boss, "PUT", `/api/admin/accounts/${pilgrim.username}`, { active: false });
  assert.equal((await s.call(pilgrim.token, "GET", "/api/state")).status, 401);
  await s.call(boss, "GET", "/api/state");
  const { entries } = (await s.call(s.admin, "GET", "/api/admin/audit")).data;
  assert.ok(entries.some((entry) => entry.action === "update_account" && entry.actor === "boss one" && entry.target === pilgrim.username));
  assert.ok(entries.some((entry) => entry.action === "view_pilgrims" && entry.actor === "boss one"));
});

test("only the admin replaces the medical list, and wrong places are refused", async () => {
  const good = { source: "وزارة الصحة", points: [{ name: "مستشفى تجريبي", lat: 21.41, lng: 39.89 }] };
  assert.equal((await s.call(boss, "PUT", "/api/admin/medical-points", good)).status, 403);
  assert.equal((await s.call(s.admin, "PUT", "/api/admin/medical-points", { ...good, points: [{ name: "x", lat: 39.89, lng: 21.41 }] })).status, 400);
  const before = (await s.call(guide, "GET", "/api/state")).data.medicalVersion;
  await s.call(s.admin, "PUT", "/api/admin/medical-points", good);
  assert.equal((await s.call(guide, "GET", "/api/state")).data.medicalVersion, before + 1);
  assert.deepEqual((await s.call(guide, "GET", "/api/places/medical")).data.points, good.points);
  assert.equal((await s.call("", "GET", "/api/places/medical")).status, 401);
});

test("the admin sees the campaigns after signing in again; others see only their own", async () => {
  assert.deepEqual((await s.call(s.admin, "GET", "/api/state")).data.campaigns.map((campaign) => campaign.id).sort(), [one, two].sort());
  assert.equal((await s.call(boss, "GET", "/api/state")).data.campaigns, undefined);
});

test("places older than thirty days are erased; the alert and newer places stay", async () => {
  const [old, fresh] = [await s.pilgrim(one), await s.pilgrim(one)];
  const locationCoords = { lat: 21.35, lng: 39.98, accuracy: 7, capturedAt: new Date().toISOString() };
  for (const [person, id] of [[old, "R-old"], [fresh, "R-new"]]) {
    await s.call(person.token, "POST", "/api/alerts", { id, type: "lost", locationCoords });
    await s.call(person.token, "POST", "/api/place", { locationCoords });
  }
  await s.db.query("UPDATE alerts SET created_at = now() - interval '31 days' WHERE id = 'R-old'");
  await s.db.query("UPDATE last_places SET captured_at = now() - interval '31 days' WHERE account_id = (SELECT account_id FROM alerts WHERE id = 'R-old')");
  await s.restart();
  const rows = (await s.db.query("SELECT id, lat, location, person FROM alerts WHERE id LIKE 'R-%' ORDER BY id")).rows;
  assert.deepEqual(rows.map((row) => row.lat), [21.35, null]);
  assert.equal(rows[1].location, "");
  assert.ok(rows[1].person);
  assert.equal((await s.db.query("SELECT count(*)::int AS n FROM last_places p JOIN alerts a USING (account_id) WHERE a.id LIKE 'R-%'")).rows[0].n, 1);
});

test("push subscriptions accept only real browser push services", async () => {
  const keys = { p256dh: "a", auth: "b" };
  for (const endpoint of ["https://127.0.0.1/x", "http://fcm.googleapis.com/x", "https://fcm.googleapis.com.evil.test/x", "https://evil.test/?fcm.googleapis.com"]) {
    assert.equal((await s.call(guide, "POST", "/api/push/subscription", { endpoint, keys })).status, 400, endpoint);
  }
  assert.equal((await s.call(guide, "POST", "/api/push/subscription", { endpoint: "https://fcm.googleapis.com/fcm/send/abc", keys })).status, 200);
});

test("account lists are paged and searchable", async () => {
  const page = (await s.call(s.admin, "GET", "/api/admin/accounts")).data;
  assert.equal(page.accounts.length, 50);
  assert.ok(page.total > 100);
  assert.deepEqual((await s.call(s.admin, "GET", "/api/admin/accounts?q=boss")).data.accounts.map((account) => account.username), ["boss one"]);
});

test("alerts still work when Redis is down", async () => {
  const broken = await startServer({ REDIS_URL: "redis://127.0.0.1:1" });
  try {
    const campaign = await broken.campaign("RED-1");
    const { token } = await broken.pilgrim(campaign);
    assert.equal((await broken.call(token, "POST", "/api/alerts", { id: "R-1", type: "medical" })).status, 201);
  } finally {
    await broken.stop();
  }
});
