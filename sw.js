const CACHE = "anin-offline-v3";
const OFFLINE = "/offline.html";
self.addEventListener("install", event => {
  event.waitUntil(caches.open(CACHE).then(cache => cache.add(new Request(OFFLINE, { cache: "reload" }))).then(() => self.skipWaiting()));
});
self.addEventListener("activate", event => {
  event.waitUntil((async () => {
    for (const key of await caches.keys()) if (key.startsWith("anin-offline-") && key !== CACHE) await caches.delete(key);
    await self.clients.claim();
  })());
});
// Network-only portfolio: do not trap visitors on an old cached deployment.
self.addEventListener("fetch", event => {
  if (event.request.mode !== "navigate" || event.request.method !== "GET" || new URL(event.request.url).origin !== self.location.origin) return;
  event.respondWith(fetch(event.request).catch(async () => (await caches.open(CACHE)).match(OFFLINE).then(response => response || new Response("Please reconnect and try again.", { status: 503 }))));
});
