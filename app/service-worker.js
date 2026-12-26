const CACHE_NAME = "al-ahmad-app-v25";
const ASSETS = [
  "./",
  "./index.html",
  "./manifest.webmanifest",
  "./src/runtime-config.js?v=25",
  "./src/styles.css?v=25",
  "./src/app.js?v=25",
  "./assets/icon.svg",
  "./assets/app-icon.png"
];

self.addEventListener("install", (event) => {
  event.waitUntil(caches.open(CACHE_NAME).then((cache) => cache.addAll(ASSETS)));
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((key) => key !== CACHE_NAME).map((key) => caches.delete(key))))
  );
  self.clients.claim();
});

// On a weak network a request can hang for minutes. After this delay the saved copy opens instead.
const NETWORK_WAIT_MS = 3000;

async function savedCopy(request) {
  return await caches.match(request) || (request.mode === "navigate" ? caches.match("./index.html") : undefined);
}

function networkFirstResponse(request) {
  const fromNetwork = fetch(request).then((response) => {
    if (response.ok) {
      const copy = response.clone();
      caches.open(CACHE_NAME).then((cache) => cache.put(request, copy));
    }
    return response;
  });
  const afterDelay = new Promise((resolve) => setTimeout(resolve, NETWORK_WAIT_MS)).then(() => savedCopy(request));
  return Promise.race([fromNetwork.catch(() => savedCopy(request)), afterDelay])
    .then((response) => response || fromNetwork);
}

self.addEventListener("fetch", (event) => {
  if (event.request.method !== "GET") return;
  const url = new URL(event.request.url);
  const isApiRequest = ["/api", "/b", "/health", "/state", "/join-group", "/profiles", "/alerts", "/reads", "/account", "/push"]
    .some((path) => url.pathname === path || url.pathname.startsWith(`${path}/`)) ||
    url.pathname.startsWith("/auth/") || url.pathname.startsWith("/admin/");
  if (isApiRequest) return;
  // Files with ?v= never change under the same number, so the saved copy is used at once.
  const networkFirst = !url.searchParams.has("v") && (event.request.mode === "navigate" || [".html", ".js", ".css"].some((extension) => url.pathname.endsWith(extension)));
  event.respondWith(
    (networkFirst
      ? networkFirstResponse(event.request)
      : caches.match(event.request).then((cached) => cached || fetch(event.request).then((response) => {
          const copy = response.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(event.request, copy));
          return response;
        })))
  );
});

self.addEventListener("push", (event) => {
  let data = { title: "تنبيه عاجل", body: "يوجد بلاغ جديد يحتاج المتابعة.", url: "/?screen=dashboard" };
  try {
    if (event.data) data = { ...data, ...event.data.json() };
  } catch {
    // Keep the urgent fallback visible when a malformed payload arrives.
  }
  event.waitUntil(self.registration.showNotification(data.title, {
    body: data.body,
    icon: "./assets/app-icon.png",
    badge: "./assets/app-icon.png",
    tag: data.tag || "urgent-alert",
    renotify: true,
    requireInteraction: true,
    silent: false,
    vibrate: [800, 250, 800, 250, 800],
    data: { url: data.url || "/?screen=dashboard" }
  }));
});

self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  const targetUrl = new URL(event.notification.data?.url || "/", self.location.origin).href;
  event.waitUntil(self.clients.matchAll({ type: "window", includeUncontrolled: true }).then(async (clients) => {
    for (const client of clients) {
      if ("navigate" in client) await client.navigate(targetUrl);
      if ("focus" in client) return client.focus();
    }
    return self.clients.openWindow ? self.clients.openWindow(targetUrl) : undefined;
  }));
});
