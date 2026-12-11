/* Service worker: keeps every file of the app on the device so it opens with no internet.
   The build (scripts/precache.js) fills in VERSION and FILES. */
const VERSION = "dev";
const FILES = [];

const CACHE = `wagon-${VERSION}`;
const at = (path) => new URL(path, self.registration.scope).href;

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches
      .open(CACHE)
      .then((cache) => cache.addAll(["./", ...FILES].map(at)))
      .then(() => self.skipWaiting()),
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((names) => Promise.all(names.filter((n) => n.startsWith("wagon-") && n !== CACHE).map((n) => caches.delete(n))))
      .then(() => self.clients.claim()),
  );
});

/* Stored copy first; the network only for anything that is not stored. */
self.addEventListener("fetch", (event) => {
  const request = event.request;
  if (request.method !== "GET" || new URL(request.url).origin !== self.location.origin) return;
  event.respondWith(
    caches.open(CACHE).then(async (cache) => {
      const stored = await cache.match(request.mode === "navigate" ? at("./") : request, { ignoreSearch: true });
      return stored || fetch(request);
    }),
  );
});
