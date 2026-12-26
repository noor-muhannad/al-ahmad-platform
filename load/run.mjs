// The same scenario as k6.js, for a computer without k6:  BASE=http://localhost:8080 node load/run.mjs
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";

const { WebSocket } = createRequire(new URL("../backend/package.json", import.meta.url))("ws");
const BASE = process.env.BASE || "http://localhost:8080";
const people = JSON.parse(readFileSync(new URL("tokens.json", import.meta.url)));
const MINUTE = Number(process.env.MINUTE_MS || 60000);
const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
const times = { state: [], place: [], alert: [], reach: [] };
const problems = {};
const pressed = new Map();
const problem = (name) => { problems[name] = (problems[name] || 0) + 1; };

async function request(kind, token, method, path, body, expected) {
  const start = performance.now();
  try {
    const answer = await fetch(BASE + path, { method, headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" }, body: body && JSON.stringify(body) });
    await answer.arrayBuffer();
    if (answer.status !== expected) problem(`${kind} ${answer.status}`);
  } catch (error) { problem(`${kind} ${error.cause?.code || error.message}`); }
  times[kind].push(performance.now() - start);
}

let connected = 0;
const connect = (token, onAlert) => new Promise((resolve) => {
  const socket = new WebSocket(`${BASE.replace("http", "ws")}/api/live`);
  socket.on("open", () => socket.send(JSON.stringify({ token })));
  socket.on("error", () => { problem("socket"); resolve(); });
  socket.on("message", (raw) => { const event = JSON.parse(raw); if (event.event === "ready") { connected += 1; resolve(); } else if (event.event === "alert") onAlert?.(event.data); });
});

await Promise.all(people.guides.map((token) => connect(token, (alert) => {
  if (!pressed.has(alert.id)) return;
  times.reach.push(performance.now() - pressed.get(alert.id));
  pressed.delete(alert.id);
})));
for (let index = 0; index < people.pilgrims.length; index += 100) await Promise.all(people.pilgrims.slice(index, index + 100).map((token) => connect(token)));
console.log(`Connected: ${connected} of ${people.pilgrims.length + people.guides.length}`);

const run = Date.now().toString(36);
await Promise.all(people.pilgrims.map(async (token, index) => {
  const pause = Math.random() * MINUTE;
  await wait(pause);
  await request("state", token, "GET", "/api/state", undefined, 200);
  await request("place", token, "POST", "/api/place", { locationCoords: { lat: 21.35 + Math.random() / 50, lng: 39.97 + Math.random() / 50, accuracy: 10, capturedAt: new Date().toISOString() } }, 200);
  if (index % 10) return;
  await wait(MINUTE - pause + Math.random() * MINUTE);
  const id = `N-${run}-${index}`;
  pressed.set(id, performance.now());
  await request("alert", token, "POST", "/api/alerts", { id, type: index % 50 ? "lost" : "medical", createdAt: new Date().toISOString() }, 201);
}));
await wait(3000);
const report = (list) => { const sorted = list.sort((a, b) => a - b); const at = (share) => Math.round(sorted[Math.min(sorted.length - 1, Math.floor(sorted.length * share))]); return { count: sorted.length, "p50 ms": at(0.5), "p95 ms": at(0.95), "p99 ms": at(0.99), "max ms": at(1) }; };
console.table({ "open app": report(times.state), "share place": report(times.place), "send alert": report(times.alert), "alert reaches guide": report(times.reach) });
console.log("Never reached a guide:", pressed.size, "| Problems:", problems);
process.exit(pressed.size || Object.keys(problems).length ? 1 : 0);
