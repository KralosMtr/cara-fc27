// Lo pesado (motor facial) se guarda tras la primera visita; lo demás, siempre lo último si hay red.
const CAJA = 'cara-fc27-1';
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', e => e.waitUntil(caches.keys()
  .then(k => Promise.all(k.filter(x => x.startsWith('cara-fc27') && x !== CAJA).map(x => caches.delete(x)))).then(() => clients.claim())));
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith((async () => {
    const caja = await caches.open(CAJA), guardado = await caja.match(e.request);
    if (guardado && e.request.url.includes('/vendor/')) return guardado;
    try { const r = await fetch(e.request); if (r.ok) caja.put(e.request, r.clone()); return r; }
    catch (x) { if (guardado) return guardado; throw x; }
  })());
});
