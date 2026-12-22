// Prima la rete, poi la copia salvata: in linea si vede sempre la versione aggiornata,
// senza rete si apre l'ultima vista. Tocca solo i file dell'app: archivio e mappa non passano di qui.
const COPIA = 'family-hotel-1';
const BASE = ['./', 'index.html', 'app.css', 'app.js', 'data.json', 'manifest.webmanifest', 'icon-192.png',
  'font/barlow-latin-400-normal.woff2', 'font/barlow-latin-500-normal.woff2', 'font/barlow-latin-600-normal.woff2',
  'font/barlow-condensed-latin-600-normal.woff2'];
self.addEventListener('install', e => e.waitUntil(caches.open(COPIA).then(c => c.addAll(BASE)).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys()
  .then(k => Promise.all(k.filter(n => n.startsWith('family-hotel-') && n !== COPIA).map(n => caches.delete(n))))
  .then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith(fetch(e.request, { cache: 'no-cache' }).then(r => {
    if (r.ok) { const c = r.clone(); e.waitUntil(caches.open(COPIA).then(x => x.put(e.request, c))); }
    return r;
  }).catch(async () => (await caches.match(e.request, { ignoreSearch: true })) || Response.error()));
});
