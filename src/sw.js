// Guarda la aplicación completa para usarla sin conexión. La lista y la versión las pone la compilación.
const CAJA = 'eduloop-__VERSION__';
const ARCHIVOS = __ARCHIVOS__;

self.addEventListener('install', (e) => {
  e.waitUntil(
    caches
      .open(CAJA)
      .then((c) => c.addAll(ARCHIVOS.map((a) => new Request(a, { cache: 'no-cache' }))))
      // La primera vez se activa enseguida; las siguientes esperan a que la persona diga.
      .then(() => (self.registration.active ? undefined : self.skipWaiting())),
  );
});
self.addEventListener('message', (e) => {
  if (e.data === 'usar') self.skipWaiting();
});
self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches
      .keys()
      .then((ks) => Promise.all(ks.filter((k) => k.startsWith('eduloop-') && k !== CAJA).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  );
});
self.addEventListener('fetch', (e) => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET' || url.origin !== location.origin) return;
  const abre = e.request.mode === 'navigate';
  // Una descarga, como el paquete para aulas virtuales, también llega como navegación: esa va a la red.
  if (abre && !/\/(index\.html)?$/.test(url.pathname)) return;
  const pedido = abre ? new Request('./') : e.request;
  e.respondWith(
    caches.open(CAJA).then(async (c) => {
      const ya = await c.match(pedido, { ignoreSearch: true, ignoreVary: true });
      if (ya) return ya;
      const r = await fetch(e.request);
      // La letra para dislexia se guarda solo si se usa.
      if (r.ok && url.pathname.endsWith('.woff2')) await c.put(e.request, r.clone());
      return r;
    }),
  );
});
