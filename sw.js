const cachePrefix = "kami-display-";
const cacheName = cachePrefix + "v20";
const home = new URL("index.html", self.registration.scope);
const root = new URL(self.registration.scope);
const files = [
  "index.html",
  "style.css?v=20",
  "display.js",
  "pond.js?v=9",
  "board.js?v=19",
  "manifest.webmanifest",
  "favicon.svg",
  "qr.svg",
  "icon-192.png",
  "icon-512.png",
].map((file) => new URL(file, root).href);

self.addEventListener("install", (event) => {
  event.waitUntil((async () => {
    const cache = await caches.open(cacheName);
    await cache.addAll(files);
    await self.skipWaiting();
  })());
});

self.addEventListener("activate", (event) => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    const obsolete = keys.filter((key) => key.startsWith(cachePrefix) && key !== cacheName);
    await Promise.all(obsolete.map((key) => caches.delete(key)));
    await self.clients.claim();
  })());
});

self.addEventListener("fetch", (event) => {
  if (event.request.method !== "GET") return;

  const url = new URL(event.request.url);
  if (url.origin !== root.origin) return;

  if (event.request.mode === "navigate" && [root.pathname, home.pathname].includes(url.pathname)) {
    event.respondWith(fetch(event.request).catch(async () => {
      const cache = await caches.open(cacheName);
      return cache.match(home.href);
    }));
    return;
  }

  if (files.includes(url.href)) {
    event.respondWith((async () => {
      const cache = await caches.open(cacheName);
      return (await cache.match(event.request)) || fetch(event.request);
    })());
  }
});
