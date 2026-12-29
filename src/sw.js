// Saves the whole app to use it offline. The build writes the list and the version.
const CACHE = 'eduloop-__VERSION__';
const FILES = __FILES__;

self.addEventListener('install', (e) => {
  e.waitUntil(
    caches
      .open(CACHE)
      .then((c) => c.addAll(FILES.map((f) => new Request(f, { cache: 'no-cache' }))))
      // The first time it starts right away; after that it waits until the person says so.
      .then(() => (self.registration.active ? undefined : self.skipWaiting())),
  );
});
self.addEventListener('message', (e) => {
  // Pages opened before version 2.2 say it in Spanish.
  if (e.data === 'use' || e.data === 'usar') self.skipWaiting();
});
self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches
      .keys()
      .then((ks) => Promise.all(ks.filter((k) => k.startsWith('eduloop-') && k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  );
});
self.addEventListener('fetch', (e) => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET' || url.origin !== location.origin) return;
  const opens = e.request.mode === 'navigate';
  // A download, like the package for learning platforms, also arrives as a navigation: that one goes to the network.
  if (opens && !/\/(index\.html)?$/.test(url.pathname)) return;
  const wanted = opens ? new Request('./') : e.request;
  e.respondWith(
    caches.open(CACHE).then(async (c) => {
      const saved = await c.match(wanted, { ignoreSearch: true, ignoreVary: true });
      if (saved) return saved;
      const r = await fetch(e.request);
      // The font for dyslexia is saved only if it is used.
      if (r.ok && url.pathname.endsWith('.woff2')) await c.put(e.request, r.clone());
      return r;
    }),
  );
});
