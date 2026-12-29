const CACHE = "anin-offline-29aa76cab7ff32e8";
const OFFLINE = "/offline.html";
self.addEventListener("install", (event) => {
  event.waitUntil(
    caches
      .open(CACHE)
      .then((cache) => cache.add(new Request(OFFLINE, { cache: "reload" })))
      .then(() => self.skipWaiting()),
  );
});
self.addEventListener("activate", (event) => {
  event.waitUntil(
    (async () => {
      for (const key of await caches.keys())
        if (key.startsWith("anin-offline-") && key !== CACHE) await caches.delete(key);
      await self.clients.claim();
    })(),
  );
});
async function offlinePage() {
  const cached = await caches
    .open(CACHE)
    .then((cache) => cache.match(OFFLINE))
    .catch(() => null);
  return cached || new Response("Please reconnect and try again.", { status: 503 });
}

// Only respond on portfolio routes. Other GitHub Pages projects share this origin.
function isPortfolioPath(pathname) {
  if (["/", "/index.html", "/offline.html", "/404.html"].includes(pathname)) return true;
  return /^\/(?:about|cv|404|_not-found|projects(?:\/[\w-]+)?)(?:\/(?:index\.html)?)?$/.test(pathname);
}

function protectDocument(response) {
  if (
    !response.body ||
    response.redirected ||
    !/^text\/html(?:;|$)/i.test(response.headers.get("Content-Type") ?? "")
  ) {
    return response;
  }
  const headers = new Headers(response.headers);
  headers.append("Content-Security-Policy", "frame-ancestors 'none'; object-src 'none'; base-uri 'none'");
  headers.set("X-Frame-Options", "DENY");
  headers.set("Cross-Origin-Opener-Policy", "same-origin");
  headers.set("X-Content-Type-Options", "nosniff");
  headers.set("Referrer-Policy", "no-referrer");
  headers.set("Permissions-Policy", "camera=(), microphone=(), geolocation=(), payment=(), usb=()");
  return new Response(response.body, { status: response.status, statusText: response.statusText, headers });
}

// Caching navigation responses could leave visitors on an old release.
self.addEventListener("fetch", (event) => {
  const url = new URL(event.request.url);
  if (
    event.request.mode !== "navigate" ||
    event.request.method !== "GET" ||
    url.origin !== self.location.origin ||
    !isPortfolioPath(url.pathname)
  )
    return;
  event.respondWith(fetch(event.request).catch(offlinePage).then(protectDocument));
});
