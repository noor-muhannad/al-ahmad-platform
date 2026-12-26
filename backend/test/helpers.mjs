// Runs the real server against a real PostgreSQL and Redis.
// TEST_DATABASE_URL must point to a server where the user may create databases.
import { spawn } from "node:child_process";
import { randomBytes } from "node:crypto";
import net from "node:net";
import pg from "pg";

const adminUrl = process.env.TEST_DATABASE_URL || "postgres://postgres@127.0.0.1:5432/postgres";
const redisUrl = process.env.TEST_REDIS_URL || "redis://127.0.0.1:6379";
const freePort = () => new Promise((resolve) => { const server = net.createServer().listen(0, () => { const { port } = server.address(); server.close(() => resolve(port)); }); });

export async function startServer(extraEnv = {}) {
  const name = `alahmad_test_${randomBytes(5).toString("hex")}`;
  const root = new pg.Client({ connectionString: adminUrl });
  await root.connect();
  await root.query(`CREATE DATABASE ${name}`);
  const url = new URL(adminUrl);
  url.pathname = `/${name}`;
  const port = await freePort();
  const env = {
    PATH: process.env.PATH, PORT: String(port), DATABASE_URL: url.href, REDIS_URL: redisUrl, PUBLIC_URL: "https://hajj.test",
    DATA_KEY: randomBytes(32).toString("base64"), ADMIN_USERNAME: "admin", ADMIN_PASSWORD: "First-start-1", ...extraEnv
  };
  let output = "";
  let child;
  const launch = () => {
    child = spawn(process.execPath, ["dist/main.js"], { env, stdio: ["ignore", "pipe", "pipe"] });
    for (const stream of [child.stdout, child.stderr]) stream.on("data", (chunk) => { output += chunk; });
  };
  launch();
  const base = `http://127.0.0.1:${port}`;
  // Each server gets its own client address, so attempt counters in Redis never mix between tests.
  const address = `10.${randomBytes(3).join(".")}`;
  const call = async (token, method, path, body, headers = {}) => {
    const response = await fetch(base + path, {
      method, body: body === undefined ? undefined : JSON.stringify(body),
      headers: { "X-Forwarded-For": address, ...(body === undefined ? {} : { "Content-Type": "application/json" }), ...(token ? { Authorization: `Bearer ${token}` } : {}), ...headers }
    });
    const raw = await response.text();
    return { status: response.status, raw, headers: response.headers, data: raw.startsWith("{") ? JSON.parse(raw) : null };
  };
  const waitUntilReady = async () => {
    for (let attempt = 0; ; attempt += 1) {
    if (await call("", "GET", "/api/health").then((result) => result.status === 200, () => false)) break;
    if (attempt > 100 || child.exitCode !== null) throw new Error(`Server did not start:\n${output}`);
    await new Promise((resolve) => setTimeout(resolve, 100));
    }
  };
  await waitUntilReady();
  const quit = async () => {
    child.kill("SIGTERM");
    await new Promise((resolve) => (child.exitCode === null ? child.once("exit", resolve) : resolve()));
  };
  const restart = async () => { await quit(); launch(); await waitUntilReady(); await new Promise((resolve) => setTimeout(resolve, 300)); };
  const db = new pg.Pool({ connectionString: url.href, max: 2 });
  db.on("error", () => {}); // The database is dropped while a connection may still be closing.
  const login = (username, password = "Staff-pass-1") => call("", "POST", "/api/auth/login", { username, password });
  const first = (await login("admin", "First-start-1")).data.token;
  const admin = (await call(first, "POST", "/api/auth/change-password", { currentPassword: "First-start-1", newPassword: "Second-pass-2" })).data.token;
  const campaign = async (code) => (await call(admin, "POST", "/api/admin/campaigns", { name: `حملة ${code}`, code })).data.id;
  const add = async (role, campaignId, extra = {}, by = admin) => {
    const result = await call(by, "POST", "/api/admin/accounts", { displayName: extra.username || "حاج", role, campaignId, ...(role === "pilgrim" ? {} : { password: "Staff-pass-1" }), ...extra });
    if (result.status !== 201) throw new Error(`add ${role}: ${result.raw}`);
    return result.data.username;
  };
  const card = async (username, by = admin, body = {}) => (await call(by, "POST", `/api/admin/accounts/${encodeURIComponent(username)}/card`, body)).data;
  const scan = (url_) => call("", "POST", "/api/auth/card", { card: url_.split("#card=")[1] });
  const pilgrim = async (campaignId, extra = {}) => { const username = await add("pilgrim", campaignId, extra); return { username, token: (await scan((await card(username)).cardUrl)).data.token }; };
  const stop = async () => {
    await quit();
    await db.end();
    await root.query(`DROP DATABASE ${name} WITH (FORCE)`);
    await root.end();
  };
  return { base, call, login, first, admin, campaign, add, card, scan, pilgrim, db, stop, restart, output: () => output };
}
