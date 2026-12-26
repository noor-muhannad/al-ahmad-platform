const TOKEN_TTL_SECONDS = 60 * 60 * 24 * 7;
// A pilgrim must not be signed out in the middle of the trip.
const PILGRIM_TOKEN_TTL_SECONDS = 60 * 60 * 24 * 45;
const ALERT_WINDOW_MS = 10 * 60 * 1000;
const ALERTS_PER_WINDOW = 10;
const PASSWORD_ITERATIONS = 100000;
const LOGIN_LOCK_MS = 10 * 60 * 1000;
const encoder = new TextEncoder();
const decoder = new TextDecoder();
const keyCache = new Map();

const announcements = [
  { id: "A1", ar: "موعد التحرك إلى نقطة التجمع الساعة 4:30 مساءً.", en: "Departure to the gathering point is at 4:30 PM." },
  { id: "A2", ar: "يرجى حمل بطاقة المجموعة دائماً.", en: "Please carry your group card at all times." }
];

const schedules = [
  { time: "04:30", ar: "التحرك إلى نقطة التجمع", en: "Depart to gathering point" },
  { time: "20:45", ar: "تجمع المساء ومراجعة التعليمات", en: "Evening gathering and briefing" }
];

function decodeBase64(value) {
  const binary = atob(value);
  const bytes = new Uint8Array(binary.length);
  for (let index = 0; index < binary.length; index += 1) bytes[index] = binary.charCodeAt(index);
  return bytes;
}

function encodeBase64Url(bytes) {
  let binary = "";
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return btoa(binary).replaceAll("+", "-").replaceAll("/", "_").replace(/=+$/, "");
}

function decodeBase64Url(value) {
  const normalized = value.replaceAll("-", "+").replaceAll("_", "/");
  return decodeBase64(normalized.padEnd(Math.ceil(normalized.length / 4) * 4, "="));
}

function secureEqual(left, right) {
  const a = encoder.encode(String(left));
  const b = encoder.encode(String(right));
  if (a.length !== b.length) return false;
  let difference = 0;
  for (let index = 0; index < a.length; index += 1) difference |= a[index] ^ b[index];
  return difference === 0;
}

async function hmacKey(secret) {
  if (!keyCache.has(secret)) {
    keyCache.set(secret, crypto.subtle.importKey("raw", encoder.encode(secret), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]));
  }
  return keyCache.get(secret);
}

async function sign(value, secret) {
  const signature = await crypto.subtle.sign("HMAC", await hmacKey(secret), encoder.encode(value));
  return encodeBase64Url(new Uint8Array(signature));
}

async function issueToken(user, secret) {
  const payload = encodeBase64Url(encoder.encode(JSON.stringify({
    sub: user.username,
    sv: Number(user.sessionVersion || 0),
    exp: Math.floor(Date.now() / 1000) + (user.role === "pilgrim" ? PILGRIM_TOKEN_TTL_SECONDS : TOKEN_TTL_SECONDS)
  })));
  return `${payload}.${await sign(payload, secret)}`;
}

async function verifyToken(token, secret) {
  const [payload, signature] = String(token || "").split(".");
  if (!payload || !signature || !secureEqual(await sign(payload, secret), signature)) return null;
  try {
    const data = JSON.parse(decoder.decode(decodeBase64Url(payload)));
    return data.sub && data.exp > Math.floor(Date.now() / 1000) ? data : null;
  } catch {
    return null;
  }
}

function normalizeUsername(value) {
  const username = String(value || "").trim().replace(/\s+/g, " ").toLocaleLowerCase("ar");
  return username.length >= 3 && username.length <= 60 && /^[\p{L}\p{N}._ -]+$/u.test(username) ? username : "";
}

function validPassword(value) {
  return typeof value === "string" && value.length >= 4 && value.length <= 128;
}

function validRole(value) {
  return ["pilgrim", "contractor", "maleGuide", "femaleGuide", "admin"].includes(value);
}

function optionalAge(value) {
  if (value === undefined || value === null || value === "") return null;
  const age = Number(value);
  return Number.isInteger(age) && age >= 1 && age <= 120 ? age : undefined;
}

function campaignCode(value) {
  const code = String(value || "").trim().toUpperCase();
  return /^[A-Z0-9-]{3,30}$/.test(code) ? code : "";
}

function optionalText(value, maxLength = 500) {
  return String(value || "").trim().slice(0, maxLength);
}

function optionalCoordinate(value, min, max) {
  if (value === undefined || value === null || value === "") return null;
  const coordinate = Number(value);
  return Number.isFinite(coordinate) && coordinate >= min && coordinate <= max ? coordinate : undefined;
}

function validAlertId(value) {
  const id = String(value || "");
  return /^[A-Za-z0-9-]{1,80}$/.test(id) ? id : `AL-${crypto.randomUUID()}`;
}

// Device clocks can be wrong, so timestamps from the phone are checked before they are stored.
function deviceTime(value) {
  const time = Date.parse(value || "");
  const now = Date.now();
  return Number.isFinite(time) && time > now - 7 * 24 * 60 * 60 * 1000 && time < now + 5 * 60 * 1000
    ? new Date(time).toISOString()
    : null;
}

function alertCoordinates(value) {
  const lat = value?.lat;
  const lng = value?.lng;
  if (!Number.isFinite(lat) || !Number.isFinite(lng) || Math.abs(lat) > 90 || Math.abs(lng) > 180) return null;
  return {
    lat,
    lng,
    accuracy: Number.isFinite(value.accuracy) ? Math.max(0, value.accuracy) : 0,
    capturedAt: deviceTime(value.capturedAt)
  };
}

function concatBytes(...parts) {
  const length = parts.reduce((total, part) => total + part.length, 0);
  const output = new Uint8Array(length);
  let offset = 0;
  for (const part of parts) {
    output.set(part, offset);
    offset += part.length;
  }
  return output;
}

async function hmacSha256(keyBytes, dataBytes) {
  const key = await crypto.subtle.importKey("raw", keyBytes, { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  return new Uint8Array(await crypto.subtle.sign("HMAC", key, dataBytes));
}

async function createVapidToken(endpoint, env) {
  const header = encodeBase64Url(encoder.encode(JSON.stringify({ typ: "JWT", alg: "ES256" })));
  const payload = encodeBase64Url(encoder.encode(JSON.stringify({
    aud: new URL(endpoint).origin,
    exp: Math.floor(Date.now() / 1000) + (12 * 60 * 60),
    sub: env.AL_AHMAD_VAPID_SUBJECT || "mailto:support@alahmad.app"
  })));
  const input = `${header}.${payload}`;
  const privateKey = await crypto.subtle.importKey(
    "jwk",
    JSON.parse(env.AL_AHMAD_VAPID_PRIVATE_JWK),
    { name: "ECDSA", namedCurve: "P-256" },
    false,
    ["sign"]
  );
  const signature = new Uint8Array(await crypto.subtle.sign({ name: "ECDSA", hash: "SHA-256" }, privateKey, encoder.encode(input)));
  return `${input}.${encodeBase64Url(signature)}`;
}

async function encryptPushPayload(subscription, payload) {
  const userPublicBytes = decodeBase64Url(subscription.p256dh);
  const authSecret = decodeBase64Url(subscription.auth);
  const userPublicKey = await crypto.subtle.importKey("raw", userPublicBytes, { name: "ECDH", namedCurve: "P-256" }, false, []);
  const serverKeys = await crypto.subtle.generateKey({ name: "ECDH", namedCurve: "P-256" }, true, ["deriveBits"]);
  const serverPublicBytes = new Uint8Array(await crypto.subtle.exportKey("raw", serverKeys.publicKey));
  const sharedSecret = new Uint8Array(await crypto.subtle.deriveBits({ name: "ECDH", public: userPublicKey }, serverKeys.privateKey, 256));
  const prkKey = await hmacSha256(authSecret, sharedSecret);
  const keyInfo = concatBytes(encoder.encode("WebPush: info"), new Uint8Array([0]), userPublicBytes, serverPublicBytes);
  const ikm = await hmacSha256(prkKey, concatBytes(keyInfo, new Uint8Array([1])));
  const salt = crypto.getRandomValues(new Uint8Array(16));
  const prk = await hmacSha256(salt, ikm);
  const cek = (await hmacSha256(prk, concatBytes(encoder.encode("Content-Encoding: aes128gcm"), new Uint8Array([0, 1])))).slice(0, 16);
  const nonce = (await hmacSha256(prk, concatBytes(encoder.encode("Content-Encoding: nonce"), new Uint8Array([0, 1])))).slice(0, 12);
  const key = await crypto.subtle.importKey("raw", cek, "AES-GCM", false, ["encrypt"]);
  const plaintext = concatBytes(encoder.encode(JSON.stringify(payload)), new Uint8Array([2]));
  const ciphertext = new Uint8Array(await crypto.subtle.encrypt({ name: "AES-GCM", iv: nonce }, key, plaintext));
  const recordSize = new Uint8Array([0, 0, 16, 0]);
  return concatBytes(salt, recordSize, new Uint8Array([serverPublicBytes.length]), serverPublicBytes, ciphertext);
}

async function sendPush(env, subscription, payload) {
  if (!env.AL_AHMAD_VAPID_PUBLIC_KEY || !env.AL_AHMAD_VAPID_PRIVATE_JWK) return;
  const body = await encryptPushPayload(subscription, payload);
  const response = await fetch(subscription.endpoint, {
    method: "POST",
    headers: {
      Authorization: `vapid t=${await createVapidToken(subscription.endpoint, env)}, k=${env.AL_AHMAD_VAPID_PUBLIC_KEY}`,
      "Content-Encoding": "aes128gcm",
      "Content-Type": "application/octet-stream",
      TTL: "86400",
      Urgency: "high"
    },
    body
  });
  if (response.status === 404 || response.status === 410) {
    await env.DB.prepare("DELETE FROM push_subscriptions WHERE endpoint = ?").bind(subscription.endpoint).run();
  }
  if (!response.ok && response.status !== 404 && response.status !== 410) {
    throw new Error(`Push service returned ${response.status}`);
  }
}

async function notifyCampaignStaff(env, campaignId, alert) {
  if (!campaignId) return;
  const result = await env.DB.prepare("SELECT ps.endpoint, ps.p256dh, ps.auth FROM push_subscriptions ps JOIN accounts a ON a.username = ps.username WHERE a.active = 1 AND a.campaign_id = ? AND a.role IN ('contractor', 'maleGuide', 'femaleGuide')")
    .bind(campaignId).all();
  const kind = alert.type === "medical" ? "عارض صحي" : "بلاغ توهان";
  const payload = {
    title: "تنبيه عاجل",
    body: `${kind} للحاج ${alert.person}`,
    tag: `alert-${alert.id}`,
    url: "/?screen=dashboard"
  };
  await Promise.allSettled(result.results.map((subscription) => sendPush(env, subscription, payload)));
}

function randomSalt() {
  const salt = new Uint8Array(16);
  crypto.getRandomValues(salt);
  return encodeBase64Url(salt);
}

async function passwordDigest(password, salt) {
  const key = await crypto.subtle.importKey("raw", encoder.encode(password), "PBKDF2", false, ["deriveBits"]);
  const bits = await crypto.subtle.deriveBits({
    name: "PBKDF2",
    hash: "SHA-256",
    salt: decodeBase64Url(salt),
    iterations: PASSWORD_ITERATIONS
  }, key, 256);
  return encodeBase64Url(new Uint8Array(bits));
}

async function hashPassword(password) {
  const salt = randomSalt();
  return { salt, hash: await passwordDigest(password, salt) };
}

function isStaff(role) {
  return role === "admin" || role === "contractor" || role === "maleGuide" || role === "femaleGuide";
}

function isAdmin(user) {
  return user?.role === "admin";
}

function allowedOrigin(request, env) {
  const origin = request.headers.get("origin") || "";
  if (!origin) return "";
  const configured = (env.AL_AHMAD_ALLOWED_ORIGINS || "capacitor://localhost")
    .split(",")
    .map((value) => value.trim())
    .filter(Boolean);
  const siteOrigin = new URL(request.url).origin;
  return origin === siteOrigin || configured.includes(origin) ? origin : null;
}

function json(request, env, status, payload) {
  const origin = allowedOrigin(request, env);
  const headers = new Headers({
    "content-type": "application/json; charset=utf-8",
    "cache-control": "no-store",
    "access-control-allow-methods": "GET,POST,PUT,DELETE,OPTIONS",
    "access-control-allow-headers": "Content-Type,Authorization",
    "x-content-type-options": "nosniff",
    "vary": "Origin"
  });
  if (origin) headers.set("access-control-allow-origin", origin);
  return new Response(status === 204 ? null : JSON.stringify(payload), { status, headers });
}

async function readBody(request) {
  const text = await request.text();
  if (encoder.encode(text).byteLength > 128 * 1024) throw new Error("Request body is too large.");
  return text ? JSON.parse(text) : {};
}

function mapProfile(row) {
  if (!row) return null;
  return {
    nameAr: row.name_ar,
    nameEn: row.name_en,
    phone: row.contact_phone || "",
    passport: row.passport,
    room: row.room,
    conditions: row.conditions,
    updatedAt: row.updated_at
  };
}

function mapAccount(row) {
  return {
    username: row.username,
    displayName: row.display_name,
    phone: row.phone || "",
    role: row.role,
    campaignId: row.campaign_id || "",
    age: row.age ?? null,
    gender: row.gender || "",
    illness: row.illness || "",
    medications: row.medications || "",
    active: Boolean(row.active),
    mustChangePassword: Boolean(row.must_change_password),
    lastLoginAt: row.last_login_at || "",
    createdAt: row.created_at
  };
}

function mapAlert(row) {
  return {
    id: row.id,
    ownerPhone: row.owner_phone,
    campaignId: row.campaign_id || "",
    type: row.type,
    person: row.person,
    notes: row.notes,
    stage: row.stage,
    resolved: Boolean(row.resolved),
    location: row.location,
    locationCoords: row.latitude === null || row.longitude === null ? null : {
      lat: row.latitude,
      lng: row.longitude,
      accuracy: row.accuracy || 0,
      capturedAt: row.location_captured_at || ""
    },
    pressedAt: row.pressed_at || "",
    createdAt: row.created_at,
    updatedAt: row.updated_at
  };
}

function mapCampaign(row) {
  if (!row) return null;
  return {
    id: row.id,
    name: row.name,
    code: row.code,
    hotel: row.hotel || "",
    gathering: row.gathering || "",
    hotelCoords: row.hotel_latitude === null || row.hotel_longitude === null ? null : {
      lat: row.hotel_latitude,
      lng: row.hotel_longitude
    },
    gatheringCoords: row.gathering_latitude === null || row.gathering_longitude === null ? null : {
      lat: row.gathering_latitude,
      lng: row.gathering_longitude
    },
    active: Boolean(row.active),
    createdAt: row.created_at,
    updatedAt: row.updated_at
  };
}

function campaignGroup(campaign) {
  if (!campaign) return null;
  return {
    id: campaign.id,
    code: campaign.code,
    ar: campaign.name,
    en: campaign.name,
    hotel: {
      ar: campaign.hotel,
      en: campaign.hotel,
      lat: campaign.hotelCoords?.lat ?? null,
      lng: campaign.hotelCoords?.lng ?? null
    },
    gathering: {
      ar: campaign.gathering,
      en: campaign.gathering,
      lat: campaign.gatheringCoords?.lat ?? null,
      lng: campaign.gatheringCoords?.lng ?? null
    }
  };
}

async function ensureBootstrapAdmin(env) {
  const username = normalizeUsername(env.AL_AHMAD_ADMIN_USERNAME);
  const password = env.AL_AHMAD_ADMIN_PASSWORD;
  if (!username || !validPassword(password)) return;
  const existing = await env.DB.prepare("SELECT username FROM accounts WHERE username = ?").bind(username).first();
  if (existing) return;
  const credentials = await hashPassword(password);
  const now = new Date().toISOString();
  const displayName = String(env.AL_AHMAD_ADMIN_DISPLAY_NAME || username).trim().slice(0, 100);
  await env.DB.prepare("INSERT INTO accounts (username, display_name, role, password_salt, password_hash, must_change_password, active, failed_login_attempts, created_at, updated_at) VALUES (?, ?, 'admin', ?, ?, 0, 1, 0, ?, ?)")
    .bind(username, displayName, credentials.salt, credentials.hash, now, now).run();
}

async function authenticate(request, env) {
  const header = request.headers.get("authorization") || "";
  const token = await verifyToken(header.startsWith("Bearer ") ? header.slice(7) : "", env.AL_AHMAD_AUTH_SECRET);
  if (!token) return null;
  const account = await env.DB.prepare("SELECT * FROM accounts WHERE username = ? AND active = 1").bind(token.sub).first();
  // Changing or resetting a password raises session_version, which ends older sessions.
  if (!account || Number(token.sv || 0) !== Number(account.session_version || 0)) return null;
  return { ...mapAccount(account), sub: account.username };
}

async function listAccounts(db) {
  const result = await db.prepare("SELECT * FROM accounts ORDER BY CASE role WHEN 'admin' THEN 0 ELSE 1 END, display_name COLLATE NOCASE").all();
  return result.results.map(mapAccount);
}

async function listCampaigns(db) {
  const result = await db.prepare("SELECT * FROM campaigns ORDER BY active DESC, name COLLATE NOCASE").all();
  return result.results.map(mapCampaign);
}

async function publicState(db, user) {
  const alertQuery = isAdmin(user)
    ? db.prepare("SELECT * FROM alerts ORDER BY created_at DESC")
    : isStaff(user.role)
      ? user.campaignId
        ? db.prepare("SELECT * FROM alerts WHERE campaign_id = ? ORDER BY created_at DESC").bind(user.campaignId)
        : db.prepare("SELECT * FROM alerts WHERE 1 = 0")
      : db.prepare("SELECT * FROM alerts WHERE owner_phone = ? ORDER BY created_at DESC").bind(user.sub);
  const pilgrimsQuery = isAdmin(user)
    ? db.prepare("SELECT a.username, a.display_name, a.phone, a.campaign_id, a.age, a.gender, a.illness, a.medications, p.contact_phone, p.name_ar, p.name_en, p.room FROM accounts a LEFT JOIN profiles p ON p.phone = a.username WHERE a.role = 'pilgrim' AND a.active = 1 ORDER BY a.display_name COLLATE NOCASE").all()
    : isStaff(user.role) && user.campaignId
      ? db.prepare("SELECT a.username, a.display_name, a.phone, a.campaign_id, a.age, a.gender, a.illness, a.medications, p.contact_phone, p.name_ar, p.name_en, p.room FROM accounts a LEFT JOIN profiles p ON p.phone = a.username WHERE a.role = 'pilgrim' AND a.active = 1 AND a.campaign_id = ? ORDER BY a.display_name COLLATE NOCASE").bind(user.campaignId).all()
      : Promise.resolve({ results: [] });
  const campaignQuery = user.campaignId
    ? db.prepare("SELECT * FROM campaigns WHERE id = ?").bind(user.campaignId).first()
    : Promise.resolve(null);
  // Real team numbers for the call and SMS buttons.
  const contactsQuery = user.campaignId
    ? db.prepare("SELECT display_name, role, phone FROM accounts WHERE campaign_id = ? AND active = 1 AND phone <> '' AND username <> ? AND role IN ('maleGuide', 'femaleGuide', 'contractor') ORDER BY CASE role WHEN 'contractor' THEN 1 ELSE 0 END, display_name").bind(user.campaignId, user.sub).all()
    : Promise.resolve({ results: [] });
  const [alertsResult, readsResult, profile, pilgrimsResult, accounts, campaigns, campaignRow, contactsResult] = await Promise.all([
    alertQuery.all(),
    db.prepare("SELECT announcement_id FROM reads WHERE phone = ?").bind(user.sub).all(),
    db.prepare("SELECT * FROM profiles WHERE phone = ?").bind(user.sub).first(),
    pilgrimsQuery,
    isAdmin(user) ? listAccounts(db) : Promise.resolve(undefined),
    isAdmin(user) ? listCampaigns(db) : Promise.resolve(undefined),
    campaignQuery,
    contactsQuery
  ]);
  const pilgrims = pilgrimsResult.results.map((row, index) => ({
    id: `P-${String(index + 1).padStart(4, "0")}`,
    username: row.username,
    ar: row.name_ar || row.display_name || row.username,
    en: row.name_en || row.display_name || row.username,
    room: row.room || "-",
    status: "ok",
    phone: row.phone || row.contact_phone || "",
    campaignId: row.campaign_id || "",
    age: row.age ?? null,
    gender: row.gender || "",
    illness: row.illness || "",
    medications: row.medications || "",
    needs: row.illness || row.medications || "none"
  }));
  const campaign = mapCampaign(campaignRow);
  return {
    group: campaignGroup(campaign),
    campaign,
    campaigns,
    pilgrims: isStaff(user.role) ? pilgrims : undefined,
    contacts: contactsResult.results.map((row) => ({ name: row.display_name, role: row.role, phone: row.phone })),
    accounts,
    currentAccount: {
      username: user.username,
      displayName: user.displayName,
      phone: user.phone,
      role: user.role,
      campaignId: user.campaignId,
      age: user.age,
      gender: user.gender,
      illness: user.illness,
      medications: user.medications,
      mustChangePassword: user.mustChangePassword
    },
    announcements,
    schedules,
    alerts: alertsResult.results.map(mapAlert),
    reads: readsResult.results.map((row) => row.announcement_id),
    profile: mapProfile(profile),
    updatedAt: new Date().toISOString()
  };
}

async function deleteAccountData(db, username) {
  await db.batch([
    db.prepare("DELETE FROM push_subscriptions WHERE username = ?").bind(username),
    db.prepare("DELETE FROM alerts WHERE owner_phone = ?").bind(username),
    db.prepare("DELETE FROM reads WHERE phone = ?").bind(username),
    db.prepare("DELETE FROM profiles WHERE phone = ?").bind(username),
    db.prepare("DELETE FROM users WHERE phone = ?").bind(username),
    db.prepare("DELETE FROM accounts WHERE username = ?").bind(username)
  ]);
}

async function handleApi(request, env, url, ctx) {
  if (!env.DB) return json(request, env, 503, { ok: false, error: "database_unavailable" });
  if (!env.AL_AHMAD_AUTH_SECRET) return json(request, env, 503, { ok: false, error: "server_not_configured" });
  if (request.headers.get("origin") && allowedOrigin(request, env) === null) {
    return json(request, env, 403, { ok: false, error: "origin_forbidden" });
  }
  if (request.method === "OPTIONS") return json(request, env, 204, {});
  await ensureBootstrapAdmin(env);

  if (request.method === "GET" && url.pathname === "/health") {
    return json(request, env, 200, { ok: true, mode: "production", database: "ready", auth: "managed_accounts" });
  }

  if (request.method === "POST" && url.pathname === "/auth/login") {
    const input = await readBody(request);
    const username = normalizeUsername(input.username);
    const account = username ? await env.DB.prepare("SELECT * FROM accounts WHERE username = ?").bind(username).first() : null;
    if (!account || !account.active) return json(request, env, 401, { ok: false, error: "invalid_credentials" });
    if (account.locked_until && account.locked_until > Date.now()) {
      return json(request, env, 429, { ok: false, error: "account_locked", retryAfter: Math.ceil((account.locked_until - Date.now()) / 1000) });
    }
    const valid = validPassword(input.password) && secureEqual(account.password_hash, await passwordDigest(input.password, account.password_salt));
    if (!valid) {
      const failures = Number(account.failed_login_attempts || 0) + 1;
      const lockedUntil = failures >= 5 ? Date.now() + LOGIN_LOCK_MS : null;
      await env.DB.prepare("UPDATE accounts SET failed_login_attempts = ?, locked_until = ?, updated_at = ? WHERE username = ?")
        .bind(lockedUntil ? 0 : failures, lockedUntil, new Date().toISOString(), username).run();
      return json(request, env, 401, { ok: false, error: "invalid_credentials" });
    }
    const lastLoginAt = new Date().toISOString();
    await env.DB.batch([
      env.DB.prepare("UPDATE accounts SET failed_login_attempts = 0, locked_until = NULL, last_login_at = ?, updated_at = ? WHERE username = ?")
        .bind(lastLoginAt, lastLoginAt, username),
      env.DB.prepare("INSERT INTO users (phone, role, last_login_at) VALUES (?, ?, ?) ON CONFLICT(phone) DO UPDATE SET role = excluded.role, last_login_at = excluded.last_login_at")
        .bind(username, account.role, lastLoginAt)
    ]);
    return json(request, env, 200, {
      ok: true,
      token: await issueToken({ username, role: account.role, sessionVersion: account.session_version }, env.AL_AHMAD_AUTH_SECRET),
      username,
      displayName: account.display_name,
      role: account.role,
      mustChangePassword: Boolean(account.must_change_password)
    });
  }

  if (url.pathname === "/auth/request-otp" || url.pathname === "/auth/verify") {
    return json(request, env, 404, { ok: false, error: "not_found" });
  }

  const user = await authenticate(request, env);
  if (!user) return json(request, env, 401, { ok: false, error: "unauthorized" });

  if (request.method === "POST" && url.pathname === "/auth/change-password") {
    const input = await readBody(request);
    const account = await env.DB.prepare("SELECT * FROM accounts WHERE username = ?").bind(user.sub).first();
    const currentValid = validPassword(input.currentPassword) && secureEqual(account.password_hash, await passwordDigest(input.currentPassword, account.password_salt));
    if (!currentValid) return json(request, env, 401, { ok: false, error: "invalid_current_password" });
    if (!validPassword(input.newPassword)) return json(request, env, 400, { ok: false, error: "weak_password" });
    const credentials = await hashPassword(input.newPassword);
    await env.DB.prepare("UPDATE accounts SET password_salt = ?, password_hash = ?, must_change_password = 0, failed_login_attempts = 0, locked_until = NULL, session_version = session_version + 1, updated_at = ? WHERE username = ?")
      .bind(credentials.salt, credentials.hash, new Date().toISOString(), user.sub).run();
    const token = await issueToken({ username: user.sub, role: user.role, sessionVersion: Number(account.session_version || 0) + 1 }, env.AL_AHMAD_AUTH_SECRET);
    return json(request, env, 200, { ok: true, token });
  }

  if (user.mustChangePassword) {
    return json(request, env, 403, { ok: false, error: "password_change_required" });
  }

  if (request.method === "GET" && url.pathname === "/push/public-key") {
    if (!["contractor", "maleGuide", "femaleGuide"].includes(user.role)) {
      return json(request, env, 403, { ok: false, error: "staff_required" });
    }
    if (!env.AL_AHMAD_VAPID_PUBLIC_KEY) return json(request, env, 503, { ok: false, error: "push_not_configured" });
    return json(request, env, 200, { ok: true, publicKey: env.AL_AHMAD_VAPID_PUBLIC_KEY });
  }

  if (request.method === "POST" && url.pathname === "/push/subscription") {
    if (!["contractor", "maleGuide", "femaleGuide"].includes(user.role)) {
      return json(request, env, 403, { ok: false, error: "staff_required" });
    }
    const input = await readBody(request);
    const endpoint = String(input.endpoint || "").slice(0, 2048);
    const p256dh = String(input.keys?.p256dh || "").slice(0, 200);
    const auth = String(input.keys?.auth || "").slice(0, 100);
    let endpointUrl;
    try {
      endpointUrl = new URL(endpoint);
    } catch {
      endpointUrl = null;
    }
    if (!endpointUrl || endpointUrl.protocol !== "https:" || !p256dh || !auth) {
      return json(request, env, 400, { ok: false, error: "invalid_push_subscription" });
    }
    const now = new Date().toISOString();
    await env.DB.prepare("INSERT INTO push_subscriptions (endpoint, username, p256dh, auth, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?) ON CONFLICT(endpoint) DO UPDATE SET username = excluded.username, p256dh = excluded.p256dh, auth = excluded.auth, updated_at = excluded.updated_at")
      .bind(endpoint, user.sub, p256dh, auth, now, now).run();
    return json(request, env, 200, { ok: true });
  }

  if (request.method === "DELETE" && url.pathname === "/push/subscription") {
    const input = await readBody(request);
    const endpoint = String(input.endpoint || "").slice(0, 2048);
    if (endpoint) {
      await env.DB.prepare("DELETE FROM push_subscriptions WHERE endpoint = ? AND username = ?").bind(endpoint, user.sub).run();
    }
    return json(request, env, 200, { ok: true });
  }

  if (url.pathname.startsWith("/admin/") && !isAdmin(user)) {
    return json(request, env, 403, { ok: false, error: "admin_required" });
  }

  if (request.method === "GET" && url.pathname === "/admin/accounts") {
    return json(request, env, 200, { ok: true, accounts: await listAccounts(env.DB) });
  }

  if (request.method === "GET" && url.pathname === "/admin/campaigns") {
    return json(request, env, 200, { ok: true, campaigns: await listCampaigns(env.DB) });
  }

  if (request.method === "POST" && url.pathname === "/admin/campaigns") {
    const input = await readBody(request);
    const name = optionalText(input.name, 120);
    const code = campaignCode(input.code);
    const hotel = optionalText(input.hotel, 200);
    const gathering = optionalText(input.gathering, 200);
    const hotelLatitude = optionalCoordinate(input.hotelLatitude, -90, 90);
    const hotelLongitude = optionalCoordinate(input.hotelLongitude, -180, 180);
    const gatheringLatitude = optionalCoordinate(input.gatheringLatitude, -90, 90);
    const gatheringLongitude = optionalCoordinate(input.gatheringLongitude, -180, 180);
    if (!name) return json(request, env, 400, { ok: false, error: "campaign_name_required" });
    if (!code) return json(request, env, 400, { ok: false, error: "invalid_campaign_code" });
    if ([hotelLatitude, hotelLongitude, gatheringLatitude, gatheringLongitude].includes(undefined)) {
      return json(request, env, 400, { ok: false, error: "invalid_coordinates" });
    }
    const exists = await env.DB.prepare("SELECT id FROM campaigns WHERE code = ?").bind(code).first();
    if (exists) return json(request, env, 409, { ok: false, error: "campaign_code_exists" });
    const id = `CMP-${crypto.randomUUID()}`;
    const now = new Date().toISOString();
    await env.DB.prepare("INSERT INTO campaigns (id, name, code, hotel, gathering, hotel_latitude, hotel_longitude, gathering_latitude, gathering_longitude, active, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 1, ?, ?)")
      .bind(id, name, code, hotel, gathering, hotelLatitude, hotelLongitude, gatheringLatitude, gatheringLongitude, now, now).run();
    return json(request, env, 201, { ok: true, campaigns: await listCampaigns(env.DB) });
  }

  if (request.method === "PUT" && url.pathname.startsWith("/admin/campaigns/")) {
    const id = decodeURIComponent(url.pathname.slice("/admin/campaigns/".length));
    const target = await env.DB.prepare("SELECT * FROM campaigns WHERE id = ?").bind(id).first();
    if (!target) return json(request, env, 404, { ok: false, error: "not_found" });
    const input = await readBody(request);
    const name = input.name === undefined ? target.name : optionalText(input.name, 120);
    const code = input.code === undefined ? target.code : campaignCode(input.code);
    const hotel = input.hotel === undefined ? target.hotel : optionalText(input.hotel, 200);
    const gathering = input.gathering === undefined ? target.gathering : optionalText(input.gathering, 200);
    const hotelLatitude = input.hotelLatitude === undefined ? target.hotel_latitude : optionalCoordinate(input.hotelLatitude, -90, 90);
    const hotelLongitude = input.hotelLongitude === undefined ? target.hotel_longitude : optionalCoordinate(input.hotelLongitude, -180, 180);
    const gatheringLatitude = input.gatheringLatitude === undefined ? target.gathering_latitude : optionalCoordinate(input.gatheringLatitude, -90, 90);
    const gatheringLongitude = input.gatheringLongitude === undefined ? target.gathering_longitude : optionalCoordinate(input.gatheringLongitude, -180, 180);
    const active = input.active === undefined ? Boolean(target.active) : Boolean(input.active);
    if (!name) return json(request, env, 400, { ok: false, error: "campaign_name_required" });
    if (!code) return json(request, env, 400, { ok: false, error: "invalid_campaign_code" });
    if ([hotelLatitude, hotelLongitude, gatheringLatitude, gatheringLongitude].includes(undefined)) {
      return json(request, env, 400, { ok: false, error: "invalid_coordinates" });
    }
    const duplicate = await env.DB.prepare("SELECT id FROM campaigns WHERE code = ? AND id <> ?").bind(code, id).first();
    if (duplicate) return json(request, env, 409, { ok: false, error: "campaign_code_exists" });
    await env.DB.prepare("UPDATE campaigns SET name = ?, code = ?, hotel = ?, gathering = ?, hotel_latitude = ?, hotel_longitude = ?, gathering_latitude = ?, gathering_longitude = ?, active = ?, updated_at = ? WHERE id = ?")
      .bind(name, code, hotel, gathering, hotelLatitude, hotelLongitude, gatheringLatitude, gatheringLongitude, Number(active), new Date().toISOString(), id).run();
    return json(request, env, 200, { ok: true, campaigns: await listCampaigns(env.DB) });
  }

  if (request.method === "DELETE" && url.pathname.startsWith("/admin/campaigns/")) {
    const id = decodeURIComponent(url.pathname.slice("/admin/campaigns/".length));
    const target = await env.DB.prepare("SELECT id FROM campaigns WHERE id = ?").bind(id).first();
    if (!target) return json(request, env, 404, { ok: false, error: "not_found" });
    await env.DB.batch([
      env.DB.prepare("UPDATE accounts SET campaign_id = NULL, updated_at = ? WHERE campaign_id = ?").bind(new Date().toISOString(), id),
      env.DB.prepare("UPDATE alerts SET campaign_id = NULL, updated_at = ? WHERE campaign_id = ?").bind(new Date().toISOString(), id),
      env.DB.prepare("DELETE FROM campaigns WHERE id = ?").bind(id)
    ]);
    return json(request, env, 200, { ok: true, campaigns: await listCampaigns(env.DB), accounts: await listAccounts(env.DB) });
  }

  if (request.method === "POST" && url.pathname === "/admin/accounts") {
    const input = await readBody(request);
    const username = normalizeUsername(input.username);
    const displayName = String(input.displayName || "").trim().slice(0, 100);
    if (!username) return json(request, env, 400, { ok: false, error: "invalid_username" });
    if (!displayName) return json(request, env, 400, { ok: false, error: "display_name_required" });
    if (!validRole(input.role)) return json(request, env, 400, { ok: false, error: "invalid_role" });
    if (!validPassword(input.password)) return json(request, env, 400, { ok: false, error: "weak_password" });
    const age = optionalAge(input.age);
    if (age === undefined) return json(request, env, 400, { ok: false, error: "invalid_age" });
    const campaignId = optionalText(input.campaignId, 80);
    if (campaignId) {
      const campaign = await env.DB.prepare("SELECT id FROM campaigns WHERE id = ?").bind(campaignId).first();
      if (!campaign) return json(request, env, 400, { ok: false, error: "invalid_campaign" });
    }
    const exists = await env.DB.prepare("SELECT username FROM accounts WHERE username = ?").bind(username).first();
    if (exists) return json(request, env, 409, { ok: false, error: "username_exists" });
    const credentials = await hashPassword(input.password);
    const now = new Date().toISOString();
    await env.DB.prepare("INSERT INTO accounts (username, display_name, phone, role, campaign_id, age, gender, illness, medications, password_salt, password_hash, must_change_password, active, failed_login_attempts, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 0, 1, 0, ?, ?)")
      .bind(username, displayName, optionalText(input.phone, 30), input.role, campaignId || null, age, optionalText(input.gender, 30), optionalText(input.illness, 500), optionalText(input.medications, 500), credentials.salt, credentials.hash, now, now).run();
    return json(request, env, 201, { ok: true, accounts: await listAccounts(env.DB) });
  }

  if (request.method === "PUT" && url.pathname.startsWith("/admin/accounts/")) {
    const targetUsername = normalizeUsername(decodeURIComponent(url.pathname.slice("/admin/accounts/".length)));
    const target = targetUsername ? await env.DB.prepare("SELECT * FROM accounts WHERE username = ?").bind(targetUsername).first() : null;
    if (!target) return json(request, env, 404, { ok: false, error: "not_found" });
    const input = await readBody(request);
    const displayName = input.displayName === undefined ? target.display_name : String(input.displayName).trim().slice(0, 100);
    const role = input.role === undefined ? target.role : input.role;
    const active = input.active === undefined ? Boolean(target.active) : Boolean(input.active);
    const age = input.age === undefined ? target.age : optionalAge(input.age);
    const campaignId = input.campaignId === undefined ? (target.campaign_id || "") : optionalText(input.campaignId, 80);
    if (!displayName) return json(request, env, 400, { ok: false, error: "display_name_required" });
    if (!validRole(role)) return json(request, env, 400, { ok: false, error: "invalid_role" });
    if (age === undefined) return json(request, env, 400, { ok: false, error: "invalid_age" });
    if (campaignId) {
      const campaign = await env.DB.prepare("SELECT id FROM campaigns WHERE id = ?").bind(campaignId).first();
      if (!campaign) return json(request, env, 400, { ok: false, error: "invalid_campaign" });
    }
    if (targetUsername === user.sub && (!active || role !== "admin")) {
      return json(request, env, 409, { ok: false, error: "cannot_restrict_current_admin" });
    }
    let salt = target.password_salt;
    let hash = target.password_hash;
    let mustChangePassword = Boolean(target.must_change_password);
    if (input.password) {
      if (!validPassword(input.password)) return json(request, env, 400, { ok: false, error: "weak_password" });
      const credentials = await hashPassword(input.password);
      salt = credentials.salt;
      hash = credentials.hash;
      mustChangePassword = false;
    }
    await env.DB.prepare("UPDATE accounts SET display_name = ?, phone = ?, role = ?, campaign_id = ?, age = ?, gender = ?, illness = ?, medications = ?, active = ?, password_salt = ?, password_hash = ?, must_change_password = ?, failed_login_attempts = 0, locked_until = NULL, session_version = session_version + ?, updated_at = ? WHERE username = ?")
      .bind(
        displayName,
        input.phone === undefined ? target.phone : optionalText(input.phone, 30),
        role,
        campaignId || null,
        age,
        input.gender === undefined ? target.gender : optionalText(input.gender, 30),
        input.illness === undefined ? target.illness : optionalText(input.illness, 500),
        input.medications === undefined ? target.medications : optionalText(input.medications, 500),
        Number(active),
        salt,
        hash,
        Number(mustChangePassword),
        Number(Boolean(input.password)),
        new Date().toISOString(),
        targetUsername
      ).run();
    return json(request, env, 200, { ok: true, accounts: await listAccounts(env.DB) });
  }

  if (request.method === "DELETE" && url.pathname.startsWith("/admin/accounts/")) {
    const targetUsername = normalizeUsername(decodeURIComponent(url.pathname.slice("/admin/accounts/".length)));
    if (!targetUsername) return json(request, env, 404, { ok: false, error: "not_found" });
    if (targetUsername === user.sub) return json(request, env, 409, { ok: false, error: "cannot_delete_current_admin" });
    const target = await env.DB.prepare("SELECT username FROM accounts WHERE username = ?").bind(targetUsername).first();
    if (!target) return json(request, env, 404, { ok: false, error: "not_found" });
    await deleteAccountData(env.DB, targetUsername);
    return json(request, env, 200, { ok: true, accounts: await listAccounts(env.DB) });
  }

  if (request.method === "GET" && url.pathname === "/state") {
    return json(request, env, 200, await publicState(env.DB, user));
  }

  if (request.method === "POST" && url.pathname === "/join-group") {
    return json(request, env, 403, { ok: false, error: "admin_assignment_required" });
  }

  if (request.method === "POST" && url.pathname === "/profiles") {
    const input = await readBody(request);
    const updatedAt = new Date().toISOString();
    await env.DB.prepare("INSERT INTO profiles (phone, contact_phone, name_ar, name_en, passport, room, conditions, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?) ON CONFLICT(phone) DO UPDATE SET contact_phone = excluded.contact_phone, name_ar = excluded.name_ar, name_en = excluded.name_en, passport = excluded.passport, room = excluded.room, conditions = excluded.conditions, updated_at = excluded.updated_at")
      .bind(
        user.sub,
        String(input.phone || "").slice(0, 30),
        String(input.nameAr || "").slice(0, 100),
        String(input.nameEn || "").slice(0, 100),
        String(input.passport || "").slice(0, 40),
        String(input.room || "").slice(0, 30),
        String(input.conditions || "").slice(0, 500),
        updatedAt
      ).run();
    return json(request, env, 200, await publicState(env.DB, user));
  }

  if (request.method === "POST" && url.pathname === "/alerts") {
    if (user.role !== "pilgrim") return json(request, env, 403, { ok: false, error: "pilgrim_required" });
    const input = await readBody(request);
    let id = validAlertId(input.id);
    const existing = await env.DB.prepare("SELECT owner_phone FROM alerts WHERE id = ?").bind(id).first();
    if (existing?.owner_phone === user.sub) return json(request, env, 200, await publicState(env.DB, user));
    // The same id from another pilgrim is a different alert and must never be dropped.
    if (existing) id = `AL-${crypto.randomUUID()}`;
    const recent = await env.DB.prepare("SELECT COUNT(*) AS total FROM alerts WHERE owner_phone = ? AND created_at > ?")
      .bind(user.sub, new Date(Date.now() - ALERT_WINDOW_MS).toISOString()).first();
    if (Number(recent.total) >= ALERTS_PER_WINDOW) return json(request, env, 429, { ok: false, error: "too_many_alerts" });
    const coordinates = alertCoordinates(input.locationCoords);
    const alert = {
      id,
      campaignId: user.campaignId || "",
      type: input.type === "medical" ? "medical" : "lost",
      person: String(user.displayName || user.sub).slice(0, 100)
    };
    await env.DB.prepare("INSERT INTO alerts (id, owner_phone, campaign_id, type, person, notes, stage, resolved, location, latitude, longitude, accuracy, location_captured_at, pressed_at, created_at) VALUES (?, ?, ?, ?, ?, ?, 0, 0, ?, ?, ?, ?, ?, ?, ?)")
      .bind(
        id,
        user.sub,
        user.campaignId || null,
        alert.type,
        alert.person,
        String(input.notes || "").slice(0, 500),
        String(input.location || "").slice(0, 200),
        coordinates?.lat ?? null,
        coordinates?.lng ?? null,
        coordinates?.accuracy ?? null,
        coordinates?.capturedAt ?? null,
        deviceTime(input.createdAt),
        new Date().toISOString()
      ).run();
    const notification = notifyCampaignStaff(env, user.campaignId, alert);
    if (ctx?.waitUntil) ctx.waitUntil(notification);
    else await notification;
    return json(request, env, 201, await publicState(env.DB, user));
  }

  if (request.method === "PUT" && url.pathname.startsWith("/alerts/")) {
    const id = decodeURIComponent(url.pathname.split("/").pop() || "");
    const existing = await env.DB.prepare("SELECT * FROM alerts WHERE id = ?").bind(id).first();
    if (!existing) return json(request, env, 404, { ok: false, error: "not_found" });
    if (!isStaff(user.role) && existing.owner_phone !== user.sub) return json(request, env, 403, { ok: false, error: "forbidden" });
    if (isStaff(user.role) && !isAdmin(user) && (!user.campaignId || existing.campaign_id !== user.campaignId)) {
      return json(request, env, 403, { ok: false, error: "forbidden" });
    }
    const input = await readBody(request);
    if (!isStaff(user.role) && (input.stage !== undefined || input.resolved !== undefined)) {
      return json(request, env, 403, { ok: false, error: "staff_required" });
    }
    // The alert leaves the phone at once; its owner may add a fresh location afterwards.
    if (existing.owner_phone === user.sub && !existing.resolved) {
      const coordinates = alertCoordinates(input.locationCoords);
      if (coordinates) {
        await env.DB.prepare("UPDATE alerts SET location = ?, latitude = ?, longitude = ?, accuracy = ?, location_captured_at = ? WHERE id = ?")
          .bind(`${coordinates.lat.toFixed(5)}, ${coordinates.lng.toFixed(5)}`, coordinates.lat, coordinates.lng, coordinates.accuracy, coordinates.capturedAt, id).run();
      }
    }
    const stage = Math.max(0, Math.min(3, Number.isInteger(input.stage) ? input.stage : existing.stage));
    const resolved = input.resolved === undefined ? existing.resolved : Number(Boolean(input.resolved));
    await env.DB.prepare("UPDATE alerts SET stage = ?, resolved = ?, updated_at = ? WHERE id = ?")
      .bind(stage, resolved, new Date().toISOString(), id).run();
    return json(request, env, 200, await publicState(env.DB, user));
  }

  if (request.method === "POST" && url.pathname === "/reads") {
    const input = await readBody(request);
    const announcementId = String(input.id || "").slice(0, 80);
    if (announcementId) {
      await env.DB.prepare("INSERT OR IGNORE INTO reads (phone, announcement_id, read_at) VALUES (?, ?, ?)")
        .bind(user.sub, announcementId, new Date().toISOString()).run();
    }
    return json(request, env, 200, await publicState(env.DB, user));
  }

  if (request.method === "DELETE" && url.pathname === "/account") {
    if (isAdmin(user)) return json(request, env, 409, { ok: false, error: "admin_cannot_self_delete" });
    await deleteAccountData(env.DB, user.sub);
    return json(request, env, 200, { ok: true });
  }

  return json(request, env, 404, { ok: false, error: "not_found" });
}

function fileResponse(file, pathname) {
  const headers = new Headers({
    "content-type": file.type,
    "x-content-type-options": "nosniff",
    "x-frame-options": "DENY",
    "referrer-policy": "no-referrer",
    // Second line of defence: the browser refuses injected scripts even if one reaches a page.
    "content-security-policy": "default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; connect-src 'self'; object-src 'none'; base-uri 'none'; form-action 'self'; frame-ancestors 'none'",
    "cache-control": pathname === "index.html" || pathname === "src/runtime-config.js"
      ? "no-store"
      : "public, max-age=300"
  });
  return new Response(decodeBase64(file.body), { headers });
}

function isApiPath(pathname) {
  return pathname === "/health" || pathname === "/state" || pathname === "/join-group" ||
    pathname === "/profiles" || pathname === "/alerts" || pathname.startsWith("/alerts/") ||
    pathname === "/reads" || pathname === "/account" || pathname.startsWith("/auth/") || pathname.startsWith("/push/") ||
    pathname.startsWith("/admin/");
}

export default {
  async fetch(request, env, ctx) {
    const url = new URL(request.url);
    if (isApiPath(url.pathname)) {
      try {
        return await handleApi(request, env, url, ctx);
      } catch (error) {
        console.error("Al Ahmad API error", error);
        return json(request, env, 500, { ok: false, error: "server_error" });
      }
    }

    let pathname = decodeURIComponent(url.pathname).replace(/^\/+/, "");
    if (!pathname || pathname.endsWith("/")) pathname += "index.html";
    const file = files[pathname];
    if (file) return fileResponse(file, pathname);
    if (!pathname.includes(".")) return fileResponse(files["index.html"], "index.html");
    return new Response("Not found", { status: 404 });
  }
};
