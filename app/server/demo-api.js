import http from "node:http";
import { createHmac, pbkdf2Sync, randomBytes, randomUUID, timingSafeEqual } from "node:crypto";
import { mkdir, readFile, rename, writeFile } from "node:fs/promises";
import { existsSync } from "node:fs";
import { dirname, join } from "node:path";

const PORT = Number(process.env.PORT || 8787);
const IS_PRODUCTION = process.env.NODE_ENV === "production";
const AUTH_SECRET = process.env.AL_AHMAD_AUTH_SECRET || (IS_PRODUCTION ? "" : randomBytes(32).toString("hex"));
const DATA_FILE = process.env.AL_AHMAD_DATA_FILE || join(new URL("./data/", import.meta.url).pathname, "app-db.json");
const ADMIN_USERNAME = normalizeUsername(process.env.AL_AHMAD_ADMIN_USERNAME || "admin");
// No password lives in the code. Without AL_AHMAD_ADMIN_PASSWORD a random one is printed when the admin is first created.
const ADMIN_PASSWORD = process.env.AL_AHMAD_ADMIN_PASSWORD || randomBytes(9).toString("base64url");
const TOKEN_TTL_SECONDS = 60 * 60 * 24 * 7;
const PILGRIM_TOKEN_TTL_SECONDS = 60 * 60 * 24 * 45;
const ALERT_WINDOW_MS = 10 * 60 * 1000;
const ALERTS_PER_WINDOW = 10;
const LOGIN_LOCK_MS = 10 * 60 * 1000;
const allowedOrigins = (process.env.AL_AHMAD_ALLOWED_ORIGINS || "capacitor://localhost,http://localhost:4173,http://127.0.0.1:4173")
  .split(",")
  .map((value) => value.trim())
  .filter(Boolean);

if (!AUTH_SECRET) throw new Error("AL_AHMAD_AUTH_SECRET is required in production.");

const seed = {
  group: {
    code: "AH-145",
    ar: "حملة الأحمد 145",
    en: "Al Ahmad Group 145",
    hotel: { ar: "فندق الرشيد - بغداد", en: "Al Rasheed Hotel - Baghdad", lat: 33.3047, lng: 44.3891 },
    gathering: { ar: "نقطة التجمع - معرض بغداد الدولي", en: "Gathering point - Baghdad International Fair", lat: 33.3128, lng: 44.3596 }
  },
  announcements: [
    { id: "A1", ar: "موعد التحرك إلى نقطة التجمع الساعة 4:30 مساءً.", en: "Departure to the gathering point is at 4:30 PM." },
    { id: "A2", ar: "يرجى حمل بطاقة المجموعة دائماً.", en: "Please carry your group card at all times." }
  ],
  schedules: [
    { time: "04:30", ar: "التحرك إلى نقطة التجمع", en: "Depart to gathering point" },
    { time: "20:45", ar: "تجمع المساء ومراجعة التعليمات", en: "Evening gathering and briefing" }
  ],
  alerts: [],
  reads: {},
  profiles: {},
  users: {},
  accounts: {},
  campaigns: {},
  updatedAt: new Date().toISOString()
};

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
  return /^[A-Za-z0-9-]{1,80}$/.test(id) ? id : `AL-${randomUUID()}`;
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

function hashPassword(password, salt = randomBytes(16).toString("base64url")) {
  return { salt, hash: pbkdf2Sync(password, Buffer.from(salt, "base64url"), 100000, 32, "sha256").toString("base64url") };
}

function secureEqual(left, right) {
  const a = Buffer.from(String(left));
  const b = Buffer.from(String(right));
  return a.length === b.length && timingSafeEqual(a, b);
}

function sign(value) {
  return createHmac("sha256", AUTH_SECRET).update(value).digest("base64url");
}

function issueToken(account) {
  const ttl = account.role === "pilgrim" ? PILGRIM_TOKEN_TTL_SECONDS : TOKEN_TTL_SECONDS;
  const payload = Buffer.from(JSON.stringify({ sub: account.username, sv: Number(account.sessionVersion || 0), exp: Math.floor(Date.now() / 1000) + ttl })).toString("base64url");
  return `${payload}.${sign(payload)}`;
}

function verifyToken(token) {
  const [payload, signature] = String(token || "").split(".");
  if (!payload || !signature || !secureEqual(sign(payload), signature)) return null;
  try {
    const data = JSON.parse(Buffer.from(payload, "base64url").toString("utf8"));
    return data.sub && data.exp > Math.floor(Date.now() / 1000) ? data : null;
  } catch {
    return null;
  }
}

async function ensureDb() {
  await mkdir(dirname(DATA_FILE), { recursive: true });
  if (!existsSync(DATA_FILE)) await writeDb(structuredClone(seed));
}

async function readDb() {
  await ensureDb();
  const db = { ...structuredClone(seed), ...JSON.parse(await readFile(DATA_FILE, "utf8")) };
  db.accounts ||= {};
  db.campaigns ||= {};
  if (ADMIN_USERNAME && validPassword(ADMIN_PASSWORD) && !db.accounts[ADMIN_USERNAME]) {
    const credentials = hashPassword(ADMIN_PASSWORD);
    const now = new Date().toISOString();
    db.accounts[ADMIN_USERNAME] = {
      username: ADMIN_USERNAME,
      displayName: String(process.env.AL_AHMAD_ADMIN_DISPLAY_NAME || ADMIN_USERNAME).trim().slice(0, 100),
      role: "admin",
      passwordSalt: credentials.salt,
      passwordHash: credentials.hash,
      mustChangePassword: false,
      active: true,
      failedLoginAttempts: 0,
      lockedUntil: null,
      lastLoginAt: "",
      createdAt: now,
      updatedAt: now
    };
    await writeDb(db);
    if (!process.env.AL_AHMAD_ADMIN_PASSWORD) console.log(`Admin created: ${ADMIN_USERNAME} / ${ADMIN_PASSWORD}`);
  }
  return db;
}

async function writeDb(db) {
  db.updatedAt = new Date().toISOString();
  const temporary = `${DATA_FILE}.${process.pid}.tmp`;
  await writeFile(temporary, JSON.stringify(db, null, 2), { mode: 0o600 });
  await rename(temporary, DATA_FILE);
  return db;
}

function corsOrigin(req) {
  const origin = req.headers.origin || "";
  if (!origin) return allowedOrigins[0] || "capacitor://localhost";
  return allowedOrigins.includes(origin) ? origin : "";
}

function send(req, res, status, payload) {
  const origin = corsOrigin(req);
  const headers = {
    "Content-Type": "application/json; charset=utf-8",
    "Cache-Control": "no-store",
    "Access-Control-Allow-Methods": "GET,POST,PUT,DELETE,OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type,Authorization",
    Vary: "Origin"
  };
  if (origin) headers["Access-Control-Allow-Origin"] = origin;
  res.writeHead(status, headers);
  res.end(JSON.stringify(payload));
}

async function readBody(req) {
  const chunks = [];
  let size = 0;
  for await (const chunk of req) {
    size += chunk.length;
    if (size > 128 * 1024) throw new Error("Request body is too large.");
    chunks.push(chunk);
  }
  const text = Buffer.concat(chunks).toString("utf8");
  return text ? JSON.parse(text) : {};
}

function accountView(account) {
  return {
    username: account.username,
    displayName: account.displayName,
    phone: account.phone || "",
    role: account.role,
    campaignId: account.campaignId || "",
    age: account.age ?? null,
    gender: account.gender || "",
    illness: account.illness || "",
    medications: account.medications || "",
    active: Boolean(account.active),
    mustChangePassword: Boolean(account.mustChangePassword),
    lastLoginAt: account.lastLoginAt || "",
    createdAt: account.createdAt
  };
}

function authenticatedUser(req, db) {
  const header = req.headers.authorization || "";
  const token = verifyToken(header.startsWith("Bearer ") ? header.slice(7) : "");
  const account = token ? db.accounts[token.sub] : null;
  return account?.active && Number(token.sv || 0) === Number(account.sessionVersion || 0) ? { ...accountView(account), sub: account.username } : null;
}

function isStaff(role) {
  return ["admin", "contractor", "maleGuide", "femaleGuide"].includes(role);
}

function accountList(db) {
  return Object.values(db.accounts)
    .map(accountView)
    .sort((a, b) => (a.role === "admin" ? -1 : b.role === "admin" ? 1 : a.displayName.localeCompare(b.displayName)));
}

function campaignView(campaign) {
  return campaign ? { ...campaign, active: Boolean(campaign.active) } : null;
}

function campaignList(db) {
  return Object.values(db.campaigns)
    .map(campaignView)
    .sort((a, b) => Number(b.active) - Number(a.active) || a.name.localeCompare(b.name));
}

function campaignGroup(campaign) {
  if (!campaign) return null;
  return {
    id: campaign.id,
    code: campaign.code,
    ar: campaign.name,
    en: campaign.name,
    hotel: { ar: campaign.hotel, en: campaign.hotel, ...(campaign.hotelCoords || {}) },
    gathering: { ar: campaign.gathering, en: campaign.gathering, ...(campaign.gatheringCoords || {}) }
  };
}

function publicState(db, user) {
  const alerts = user.role === "admin"
    ? db.alerts
    : isStaff(user.role)
      ? user.campaignId ? db.alerts.filter((alert) => alert.campaignId === user.campaignId) : []
      : db.alerts.filter((alert) => alert.ownerPhone === user.sub);
  const pilgrims = Object.values(db.accounts)
    .filter((account) => account.active && account.role === "pilgrim" && (user.role === "admin" || account.campaignId === user.campaignId))
    .map((account, index) => {
      const profile = db.profiles[account.username] || {};
      return {
        id: `P-${String(index + 1).padStart(4, "0")}`,
        username: account.username,
        ar: profile.nameAr || account.displayName,
        en: profile.nameEn || account.displayName,
        room: profile.room || "-",
        status: "ok",
        phone: account.phone || profile.phone || "",
        campaignId: account.campaignId || "",
        age: account.age ?? null,
        gender: account.gender || "",
        illness: account.illness || "",
        medications: account.medications || "",
        needs: account.illness || account.medications || "none"
      };
    });
  const campaign = campaignView(db.campaigns[user.campaignId]);
  return {
    group: campaignGroup(campaign),
    campaign,
    campaigns: user.role === "admin" ? campaignList(db) : undefined,
    pilgrims: isStaff(user.role) ? pilgrims : undefined,
    contacts: Object.values(db.accounts)
      .filter((account) => user.campaignId && account.active && account.phone && account.campaignId === user.campaignId && account.username !== user.sub && ["maleGuide", "femaleGuide", "contractor"].includes(account.role))
      .sort((a, b) => Number(a.role === "contractor") - Number(b.role === "contractor"))
      .map((account) => ({ name: account.displayName, role: account.role, phone: account.phone })),
    accounts: user.role === "admin" ? accountList(db) : undefined,
    currentAccount: accountView(db.accounts[user.sub]),
    announcements: db.announcements,
    schedules: db.schedules,
    alerts,
    reads: db.reads[user.sub] || [],
    profile: db.profiles[user.sub] || null,
    updatedAt: db.updatedAt
  };
}

function deleteAccountData(db, username) {
  delete db.accounts[username];
  delete db.users[username];
  delete db.profiles[username];
  delete db.reads[username];
  db.alerts = db.alerts.filter((alert) => alert.ownerPhone !== username);
}

const server = http.createServer(async (req, res) => {
  try {
    if (req.method === "OPTIONS") return send(req, res, corsOrigin(req) ? 204 : 403, {});
    const url = new URL(req.url || "/", `http://${req.headers.host || "localhost"}`);
    const db = await readDb();

    if (req.method === "GET" && url.pathname === "/health") {
      return send(req, res, 200, { ok: true, mode: IS_PRODUCTION ? "production" : "development", auth: "managed_accounts", updatedAt: db.updatedAt });
    }

    if (req.method === "POST" && url.pathname === "/auth/login") {
      const input = await readBody(req);
      const username = normalizeUsername(input.username);
      const account = username ? db.accounts[username] : null;
      if (!account?.active) return send(req, res, 401, { ok: false, error: "invalid_credentials" });
      if (account.lockedUntil && account.lockedUntil > Date.now()) {
        return send(req, res, 429, { ok: false, error: "account_locked", retryAfter: Math.ceil((account.lockedUntil - Date.now()) / 1000) });
      }
      const digest = validPassword(input.password) ? hashPassword(input.password, account.passwordSalt).hash : "";
      if (!secureEqual(account.passwordHash, digest)) {
        account.failedLoginAttempts = Number(account.failedLoginAttempts || 0) + 1;
        if (account.failedLoginAttempts >= 5) {
          account.failedLoginAttempts = 0;
          account.lockedUntil = Date.now() + LOGIN_LOCK_MS;
        }
        await writeDb(db);
        return send(req, res, 401, { ok: false, error: "invalid_credentials" });
      }
      account.failedLoginAttempts = 0;
      account.lockedUntil = null;
      account.lastLoginAt = new Date().toISOString();
      account.updatedAt = account.lastLoginAt;
      db.users[username] = { username, role: account.role, lastLoginAt: account.lastLoginAt };
      await writeDb(db);
      return send(req, res, 200, {
        ok: true,
        token: issueToken(account),
        username,
        displayName: account.displayName,
        role: account.role,
        mustChangePassword: Boolean(account.mustChangePassword)
      });
    }

    if (url.pathname === "/auth/request-otp" || url.pathname === "/auth/verify") {
      return send(req, res, 404, { ok: false, error: "not_found" });
    }

    const user = authenticatedUser(req, db);
    if (!user) return send(req, res, 401, { ok: false, error: "unauthorized" });

    if (req.method === "POST" && url.pathname === "/auth/change-password") {
      const input = await readBody(req);
      const account = db.accounts[user.sub];
      const currentHash = validPassword(input.currentPassword) ? hashPassword(input.currentPassword, account.passwordSalt).hash : "";
      if (!secureEqual(account.passwordHash, currentHash)) return send(req, res, 401, { ok: false, error: "invalid_current_password" });
      if (!validPassword(input.newPassword)) return send(req, res, 400, { ok: false, error: "weak_password" });
      const credentials = hashPassword(input.newPassword);
      account.passwordSalt = credentials.salt;
      account.passwordHash = credentials.hash;
      account.mustChangePassword = false;
      account.sessionVersion = Number(account.sessionVersion || 0) + 1;
      account.updatedAt = new Date().toISOString();
      await writeDb(db);
      return send(req, res, 200, { ok: true, token: issueToken(account) });
    }

    if (user.mustChangePassword) return send(req, res, 403, { ok: false, error: "password_change_required" });

    if (url.pathname.startsWith("/admin/") && user.role !== "admin") return send(req, res, 403, { ok: false, error: "admin_required" });

    if (req.method === "GET" && url.pathname === "/admin/accounts") {
      return send(req, res, 200, { ok: true, accounts: accountList(db) });
    }

    if (req.method === "GET" && url.pathname === "/admin/campaigns") {
      return send(req, res, 200, { ok: true, campaigns: campaignList(db) });
    }

    if (req.method === "POST" && url.pathname === "/admin/campaigns") {
      const input = await readBody(req);
      const name = optionalText(input.name, 120);
      const code = campaignCode(input.code);
      const hotelLatitude = optionalCoordinate(input.hotelLatitude, -90, 90);
      const hotelLongitude = optionalCoordinate(input.hotelLongitude, -180, 180);
      const gatheringLatitude = optionalCoordinate(input.gatheringLatitude, -90, 90);
      const gatheringLongitude = optionalCoordinate(input.gatheringLongitude, -180, 180);
      if (!name) return send(req, res, 400, { ok: false, error: "campaign_name_required" });
      if (!code) return send(req, res, 400, { ok: false, error: "invalid_campaign_code" });
      if ([hotelLatitude, hotelLongitude, gatheringLatitude, gatheringLongitude].includes(undefined)) {
        return send(req, res, 400, { ok: false, error: "invalid_coordinates" });
      }
      if (Object.values(db.campaigns).some((campaign) => campaign.code === code)) {
        return send(req, res, 409, { ok: false, error: "campaign_code_exists" });
      }
      const id = `CMP-${randomBytes(12).toString("hex")}`;
      const now = new Date().toISOString();
      db.campaigns[id] = {
        id,
        name,
        code,
        hotel: optionalText(input.hotel, 200),
        gathering: optionalText(input.gathering, 200),
        hotelCoords: hotelLatitude === null || hotelLongitude === null ? null : { lat: hotelLatitude, lng: hotelLongitude },
        gatheringCoords: gatheringLatitude === null || gatheringLongitude === null ? null : { lat: gatheringLatitude, lng: gatheringLongitude },
        active: true,
        createdAt: now,
        updatedAt: now
      };
      await writeDb(db);
      return send(req, res, 201, { ok: true, campaigns: campaignList(db) });
    }

    if (req.method === "PUT" && url.pathname.startsWith("/admin/campaigns/")) {
      const id = decodeURIComponent(url.pathname.slice("/admin/campaigns/".length));
      const campaign = db.campaigns[id];
      if (!campaign) return send(req, res, 404, { ok: false, error: "not_found" });
      const input = await readBody(req);
      const name = input.name === undefined ? campaign.name : optionalText(input.name, 120);
      const code = input.code === undefined ? campaign.code : campaignCode(input.code);
      const hotelLatitude = input.hotelLatitude === undefined ? campaign.hotelCoords?.lat ?? null : optionalCoordinate(input.hotelLatitude, -90, 90);
      const hotelLongitude = input.hotelLongitude === undefined ? campaign.hotelCoords?.lng ?? null : optionalCoordinate(input.hotelLongitude, -180, 180);
      const gatheringLatitude = input.gatheringLatitude === undefined ? campaign.gatheringCoords?.lat ?? null : optionalCoordinate(input.gatheringLatitude, -90, 90);
      const gatheringLongitude = input.gatheringLongitude === undefined ? campaign.gatheringCoords?.lng ?? null : optionalCoordinate(input.gatheringLongitude, -180, 180);
      if (!name) return send(req, res, 400, { ok: false, error: "campaign_name_required" });
      if (!code) return send(req, res, 400, { ok: false, error: "invalid_campaign_code" });
      if ([hotelLatitude, hotelLongitude, gatheringLatitude, gatheringLongitude].includes(undefined)) {
        return send(req, res, 400, { ok: false, error: "invalid_coordinates" });
      }
      if (Object.values(db.campaigns).some((item) => item.id !== id && item.code === code)) {
        return send(req, res, 409, { ok: false, error: "campaign_code_exists" });
      }
      Object.assign(campaign, {
        name,
        code,
        hotel: input.hotel === undefined ? campaign.hotel : optionalText(input.hotel, 200),
        gathering: input.gathering === undefined ? campaign.gathering : optionalText(input.gathering, 200),
        hotelCoords: hotelLatitude === null || hotelLongitude === null ? null : { lat: hotelLatitude, lng: hotelLongitude },
        gatheringCoords: gatheringLatitude === null || gatheringLongitude === null ? null : { lat: gatheringLatitude, lng: gatheringLongitude },
        active: input.active === undefined ? campaign.active : Boolean(input.active),
        updatedAt: new Date().toISOString()
      });
      await writeDb(db);
      return send(req, res, 200, { ok: true, campaigns: campaignList(db) });
    }

    if (req.method === "DELETE" && url.pathname.startsWith("/admin/campaigns/")) {
      const id = decodeURIComponent(url.pathname.slice("/admin/campaigns/".length));
      if (!db.campaigns[id]) return send(req, res, 404, { ok: false, error: "not_found" });
      delete db.campaigns[id];
      for (const account of Object.values(db.accounts)) if (account.campaignId === id) account.campaignId = "";
      db.alerts.forEach((alert) => { if (alert.campaignId === id) alert.campaignId = ""; });
      await writeDb(db);
      return send(req, res, 200, { ok: true, campaigns: campaignList(db), accounts: accountList(db) });
    }

    if (req.method === "POST" && url.pathname === "/admin/accounts") {
      const input = await readBody(req);
      const username = normalizeUsername(input.username);
      const displayName = String(input.displayName || "").trim().slice(0, 100);
      if (!username) return send(req, res, 400, { ok: false, error: "invalid_username" });
      if (db.accounts[username]) return send(req, res, 409, { ok: false, error: "username_exists" });
      if (!displayName) return send(req, res, 400, { ok: false, error: "display_name_required" });
      if (!validRole(input.role)) return send(req, res, 400, { ok: false, error: "invalid_role" });
      if (!validPassword(input.password)) return send(req, res, 400, { ok: false, error: "weak_password" });
      const age = optionalAge(input.age);
      if (age === undefined) return send(req, res, 400, { ok: false, error: "invalid_age" });
      const campaignId = optionalText(input.campaignId, 80);
      if (campaignId && !db.campaigns[campaignId]) return send(req, res, 400, { ok: false, error: "invalid_campaign" });
      const credentials = hashPassword(input.password);
      const now = new Date().toISOString();
      db.accounts[username] = {
        username,
        displayName,
        phone: optionalText(input.phone, 30),
        role: input.role,
        campaignId,
        age,
        gender: optionalText(input.gender, 30),
        illness: optionalText(input.illness, 500),
        medications: optionalText(input.medications, 500),
        passwordSalt: credentials.salt,
        passwordHash: credentials.hash,
        mustChangePassword: false,
        active: true,
        failedLoginAttempts: 0,
        lockedUntil: null,
        lastLoginAt: "",
        createdAt: now,
        updatedAt: now
      };
      await writeDb(db);
      return send(req, res, 201, { ok: true, accounts: accountList(db) });
    }

    if (req.method === "PUT" && url.pathname.startsWith("/admin/accounts/")) {
      const username = normalizeUsername(decodeURIComponent(url.pathname.slice("/admin/accounts/".length)));
      const account = db.accounts[username];
      if (!account) return send(req, res, 404, { ok: false, error: "not_found" });
      const input = await readBody(req);
      const displayName = input.displayName === undefined ? account.displayName : String(input.displayName).trim().slice(0, 100);
      const role = input.role === undefined ? account.role : input.role;
      const active = input.active === undefined ? account.active : Boolean(input.active);
      const age = input.age === undefined ? account.age ?? null : optionalAge(input.age);
      const campaignId = input.campaignId === undefined ? account.campaignId || "" : optionalText(input.campaignId, 80);
      if (!displayName) return send(req, res, 400, { ok: false, error: "display_name_required" });
      if (!validRole(role)) return send(req, res, 400, { ok: false, error: "invalid_role" });
      if (age === undefined) return send(req, res, 400, { ok: false, error: "invalid_age" });
      if (campaignId && !db.campaigns[campaignId]) return send(req, res, 400, { ok: false, error: "invalid_campaign" });
      if (username === user.sub && (!active || role !== "admin")) return send(req, res, 409, { ok: false, error: "cannot_restrict_current_admin" });
      account.displayName = displayName;
      account.phone = input.phone === undefined ? account.phone || "" : optionalText(input.phone, 30);
      account.role = role;
      account.campaignId = campaignId;
      account.age = age;
      account.gender = input.gender === undefined ? account.gender || "" : optionalText(input.gender, 30);
      account.illness = input.illness === undefined ? account.illness || "" : optionalText(input.illness, 500);
      account.medications = input.medications === undefined ? account.medications || "" : optionalText(input.medications, 500);
      account.active = active;
      account.failedLoginAttempts = 0;
      account.lockedUntil = null;
      if (input.password) {
        if (!validPassword(input.password)) return send(req, res, 400, { ok: false, error: "weak_password" });
        const credentials = hashPassword(input.password);
        account.passwordSalt = credentials.salt;
        account.passwordHash = credentials.hash;
        account.sessionVersion = Number(account.sessionVersion || 0) + 1;
        account.mustChangePassword = false;
      }
      account.updatedAt = new Date().toISOString();
      await writeDb(db);
      return send(req, res, 200, { ok: true, accounts: accountList(db) });
    }

    if (req.method === "DELETE" && url.pathname.startsWith("/admin/accounts/")) {
      const username = normalizeUsername(decodeURIComponent(url.pathname.slice("/admin/accounts/".length)));
      if (!db.accounts[username]) return send(req, res, 404, { ok: false, error: "not_found" });
      if (username === user.sub) return send(req, res, 409, { ok: false, error: "cannot_delete_current_admin" });
      deleteAccountData(db, username);
      await writeDb(db);
      return send(req, res, 200, { ok: true, accounts: accountList(db) });
    }

    if (req.method === "GET" && url.pathname === "/state") return send(req, res, 200, publicState(db, user));

    if (req.method === "POST" && url.pathname === "/join-group") {
      return send(req, res, 403, { ok: false, error: "admin_assignment_required" });
    }

    if (req.method === "POST" && url.pathname === "/profiles") {
      const input = await readBody(req);
      db.profiles[user.sub] = {
        nameAr: String(input.nameAr || "").slice(0, 100),
        nameEn: String(input.nameEn || "").slice(0, 100),
        phone: String(input.phone || "").slice(0, 30),
        passport: String(input.passport || "").slice(0, 40),
        room: String(input.room || "").slice(0, 30),
        conditions: String(input.conditions || "").slice(0, 500),
        updatedAt: new Date().toISOString()
      };
      await writeDb(db);
      return send(req, res, 200, publicState(db, user));
    }

    if (req.method === "POST" && url.pathname === "/alerts") {
      if (user.role !== "pilgrim") return send(req, res, 403, { ok: false, error: "pilgrim_required" });
      const input = await readBody(req);
      let id = validAlertId(input.id);
      const existing = db.alerts.find((alert) => alert.id === id);
      if (existing?.ownerPhone === user.sub) return send(req, res, 200, publicState(db, user));
      if (existing) id = `AL-${randomUUID()}`;
      const windowStart = new Date(Date.now() - ALERT_WINDOW_MS).toISOString();
      if (db.alerts.filter((alert) => alert.ownerPhone === user.sub && alert.createdAt > windowStart).length >= ALERTS_PER_WINDOW) {
        return send(req, res, 429, { ok: false, error: "too_many_alerts" });
      }
      const alert = {
        id,
        ownerPhone: user.sub,
        campaignId: user.campaignId || "",
        type: input.type === "medical" ? "medical" : "lost",
        person: String(user.displayName || user.sub).slice(0, 100),
        notes: String(input.notes || "").slice(0, 500),
        stage: 0,
        resolved: false,
        location: String(input.location || "").slice(0, 200),
        locationCoords: alertCoordinates(input.locationCoords),
        pressedAt: deviceTime(input.createdAt),
        createdAt: new Date().toISOString()
      };
      db.alerts = [alert, ...db.alerts];
      await writeDb(db);
      return send(req, res, 201, publicState(db, user));
    }

    if (req.method === "PUT" && url.pathname.startsWith("/alerts/")) {
      const id = decodeURIComponent(url.pathname.split("/").pop() || "");
      const existing = db.alerts.find((alert) => alert.id === id);
      if (!existing) return send(req, res, 404, { ok: false, error: "not_found" });
      if (!isStaff(user.role) && existing.ownerPhone !== user.sub) return send(req, res, 403, { ok: false, error: "forbidden" });
      if (isStaff(user.role) && user.role !== "admin" && (!user.campaignId || existing.campaignId !== user.campaignId)) {
        return send(req, res, 403, { ok: false, error: "forbidden" });
      }
      const input = await readBody(req);
      if (!isStaff(user.role) && (input.stage !== undefined || input.resolved !== undefined)) return send(req, res, 403, { ok: false, error: "staff_required" });
      const coordinates = alertCoordinates(input.locationCoords);
      if (coordinates && existing.ownerPhone === user.sub && !existing.resolved) {
        existing.locationCoords = coordinates;
        existing.location = `${coordinates.lat.toFixed(5)}, ${coordinates.lng.toFixed(5)}`;
      }
      existing.stage = Math.max(0, Math.min(3, Number.isInteger(input.stage) ? input.stage : existing.stage));
      existing.resolved = Boolean(input.resolved ?? existing.resolved);
      existing.updatedAt = new Date().toISOString();
      await writeDb(db);
      return send(req, res, 200, publicState(db, user));
    }

    if (req.method === "POST" && url.pathname === "/reads") {
      const input = await readBody(req);
      db.reads[user.sub] = Array.from(new Set([...(db.reads[user.sub] || []), String(input.id || "")].filter(Boolean)));
      await writeDb(db);
      return send(req, res, 200, publicState(db, user));
    }

    if (req.method === "DELETE" && url.pathname === "/account") {
      if (user.role === "admin") return send(req, res, 409, { ok: false, error: "admin_cannot_self_delete" });
      deleteAccountData(db, user.sub);
      await writeDb(db);
      return send(req, res, 200, { ok: true });
    }

    return send(req, res, 404, { ok: false, error: "not_found" });
  } catch (error) {
    console.error(error);
    return send(req, res, 500, { ok: false, error: "server_error" });
  }
});

server.listen(PORT, "0.0.0.0", () => console.log(`Al Ahmad API running on http://0.0.0.0:${PORT}`));
