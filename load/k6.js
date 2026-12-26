// k6 run -e BASE=https://... load/k6.js      (after node load/seed.mjs)
// Pilgrims open the app and stay connected, share a place, and 1 in 10 presses the lost button in one busy minute.
import http from "k6/http";
import ws from "k6/ws";
import { check } from "k6";
import { Trend, Rate } from "k6/metrics";

const BASE = __ENV.BASE || "http://localhost:8080";
const people = JSON.parse(open("./tokens.json"));
const PILGRIMS = Math.min(Number(__ENV.PILGRIMS || 5000), people.pilgrims.length);
const reach = new Trend("alert_reaches_guide", true);
const failed = new Rate("alerts_failed");

export const options = {
  scenarios: {
    pilgrims: { executor: "per-vu-iterations", vus: PILGRIMS, iterations: 1, maxDuration: "4m", exec: "pilgrim" },
    guides: { executor: "per-vu-iterations", vus: people.guides.length, iterations: 1, maxDuration: "4m", exec: "guide" }
  },
  thresholds: { alerts_failed: ["rate==0"], http_req_failed: ["rate<0.01"], http_req_duration: ["p(95)<1000"], alert_reaches_guide: ["p(95)<2000"] }
};

const headers = (token) => ({ headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" } });
const live = (token, seconds, onEvent, onReady) => ws.connect(`${BASE.replace("http", "ws")}/api/live`, {}, (socket) => {
  socket.on("open", () => socket.send(JSON.stringify({ token })));
  socket.on("message", (raw) => { const event = JSON.parse(raw); if (event.event === "ready") onReady?.(socket); else onEvent?.(event); });
  socket.setTimeout(() => socket.close(), seconds * 1000);
});

export function pilgrim() {
  const token = people.pilgrims[(__VU - 1) % people.pilgrims.length];
  live(token, 150, null, (socket) => {
    socket.setTimeout(() => {
      check(http.get(`${BASE}/api/state`, headers(token)), { "state opens": (r) => r.status === 200 });
      http.post(`${BASE}/api/place`, JSON.stringify({ locationCoords: { lat: 21.35 + Math.random() / 50, lng: 39.97 + Math.random() / 50, accuracy: 10, capturedAt: new Date().toISOString() } }), headers(token));
    }, Math.random() * 60000);
    if (Math.random() < 0.1) socket.setTimeout(() => {
      const now = new Date().toISOString();
      const answer = http.post(`${BASE}/api/alerts`, JSON.stringify({ id: `K-${__VU}-${Date.now()}`, type: Math.random() < 0.2 ? "medical" : "lost", createdAt: now }), headers(token));
      failed.add(answer.status !== 201);
    }, 60000 + Math.random() * 60000);
  });
}

export function guide() {
  const seen = {};
  live(people.guides[(__VU - 1) % people.guides.length], 170, ({ event, data }) => {
    if (event !== "alert" || seen[data.id]) return;
    seen[data.id] = true;
    reach.add(Date.now() - Date.parse(data.createdAt));
  });
}
