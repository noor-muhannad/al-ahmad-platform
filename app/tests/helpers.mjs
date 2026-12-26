import { readFile, readdir } from "node:fs/promises";
import { DatabaseSync } from "node:sqlite";
import vm from "node:vm";

const root = new URL("../", import.meta.url);

// Runs the production worker against an in-memory SQLite database built from the real migrations.
export async function startWorker() {
  const db = new DatabaseSync(":memory:");
  const files = (await readdir(new URL("drizzle/", root))).filter((name) => name.endsWith(".sql")).sort();
  for (const name of files) {
    const sql = await readFile(new URL(`drizzle/${name}`, root), "utf8");
    for (const part of sql.split("--> statement-breakpoint")) if (part.trim()) db.exec(part);
  }
  const statement = (sql, args = []) => ({
    bind: (...values) => statement(sql, values),
    first: async () => db.prepare(sql).get(...args) ?? null,
    all: async () => ({ results: db.prepare(sql).all(...args) }),
    run: async () => db.prepare(sql).run(...args)
  });
  const DB = {
    prepare: (sql) => statement(sql),
    batch: async (list) => { for (const item of list) await item.run(); }
  };
  const source = `const files = {"index.html":{type:"text/html",body:""}};\n${await readFile(new URL("server/sites-worker.js", root), "utf8")}`;
  const worker = (await import(`data:text/javascript;base64,${Buffer.from(source).toString("base64")}`)).default;
  const env = { DB, AL_AHMAD_AUTH_SECRET: "test-only", AL_AHMAD_ADMIN_USERNAME: "admin", AL_AHMAD_ADMIN_PASSWORD: "Test-only-1" };
  const fetchWorker = (path, options) => worker.fetch(new Request(`https://app.test${path}`, options), env, { waitUntil() {} });
  const call = async (token, method, path, body) => {
    const response = await fetchWorker(path, {
      method,
      headers: { "Content-Type": "application/json", ...(token ? { Authorization: `Bearer ${token}` } : {}) },
      body: body === undefined ? undefined : JSON.stringify(body)
    });
    return { status: response.status, data: await response.json() };
  };
  const login = async (username, password = "1234") => (await call("", "POST", "/auth/login", { username, password })).data.token;
  const admin = await login("admin", "Test-only-1");
  const campaign = (await call(admin, "POST", "/admin/campaigns", { name: "حملة", code: "C-1" })).data.campaigns[0].id;
  const addAccount = (username, role, extra = {}) =>
    call(admin, "POST", "/admin/accounts", { username, displayName: username, password: "1234", role, campaignId: campaign, ...extra });
  return { fetchWorker, call, login, admin, addAccount };
}

export function memoryStorage() {
  const data = new Map();
  return {
    getItem: (key) => (data.has(key) ? data.get(key) : null),
    setItem: (key, value) => data.set(key, String(value)),
    removeItem: (key) => data.delete(key)
  };
}

// Opens src/app.js as one phone. Passing the same storage again means "closed and reopened".
export async function openApp({ api, storage = memoryStorage(), geolocation = () => {} }) {
  const root_ = { innerHTML: "" };
  const intervals = [];
  const element = { addEventListener() {}, activeElement: null, documentElement: {}, querySelector: () => null, querySelectorAll: () => [], getElementById: (id) => (id === "app" ? root_ : null) };
  const window_ = {
    location: { protocol: "https:", origin: "https://app.test", hostname: "app.test", port: "", search: "" },
    addEventListener() {},
    setTimeout: () => 0,
    clearInterval() {},
    setInterval: (callback) => intervals.push(callback)
  };
  const context = vm.createContext({
    window: window_, document: element, navigator: { onLine: true, geolocation: { getCurrentPosition: geolocation } },
    localStorage: storage, sessionStorage: memoryStorage(), crypto, URLSearchParams, URL, AbortSignal, console, confirm: () => true,
    fetch: api
  });
  vm.runInContext(await readFile(new URL("src/app.js", root), "utf8"), context);
  await new Promise((resolve) => setTimeout(resolve, 20)); // Let the first sync finish.
  return {
    html: () => root_.innerHTML,
    run: (code) => vm.runInContext(code, context),
    tick: async () => { for (const callback of intervals) await callback(); await new Promise((resolve) => setTimeout(resolve, 20)); }
  };
}
