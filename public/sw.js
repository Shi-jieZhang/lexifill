// The build prepends both the file list and its release hash.
const cachePrefix = `tolef:${self.registration.scope}:`;
const cacheName = `${cachePrefix}${precache.version}`;
const appUrl = file => new URL(file, self.registration.scope).href;
const shell = appUrl("index.html");
const assets = new Set(precache.files.map(appUrl));

self.addEventListener("install", event => {
  event.waitUntil((async () => {
    const cache = await caches.open(cacheName);
    await cache.addAll([...assets].map(url => new Request(url, { cache: "reload" })));
  })());
});

self.addEventListener("activate", event => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys.filter(key => key.startsWith(cachePrefix) && key !== cacheName)
      .map(key => caches.delete(key)));
    await self.clients.claim();
  })());
});

self.addEventListener("fetch", event => {
  if (event.request.method !== "GET") return;
  const url = new URL(event.request.url);
  if (event.request.mode === "navigate") {
    url.search = "";
    url.hash = "";
  }
  const asset = url.href === self.registration.scope ? shell : url.href;
  if (!assets.has(asset)) return;

  event.respondWith((async () => {
    const cache = await caches.open(cacheName);
    const cached = await cache.match(asset);
    return cached ?? fetch(event.request);
  })());
});
