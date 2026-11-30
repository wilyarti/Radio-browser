// Offline support. Network-first with cache: 'no-store' for this site's own files, so a new deploy
// shows up at once; the cache is only used when offline. Radio streams (cross-origin, audio, Range)
// are never touched. The version comes from the ?v= this script was registered with.
const VERSION = 'radiomap-' + (new URL(self.location.href).searchParams.get('v') || 'dev');
const FILES = ['./', 'index.html', 'radiocore.js', 'app.js', 'search_simd.wasm', 'search_scalar.wasm', 'stations.bin.gz', 'manifest.webmanifest',
  'icons/icon-192.png', 'icons/icon-512.png', 'icons/icon-maskable-512.png', 'icons/apple-touch-icon.png'];
self.addEventListener('install', e => {
  self.skipWaiting();
  e.waitUntil(caches.open(VERSION).then(c => Promise.all(FILES.map(f =>
    fetch(f, { cache: 'no-store' }).then(r => r.ok && c.put(f, r)).catch(() => {})))));
});
self.addEventListener('activate', e => e.waitUntil(caches.keys()
  .then(ks => Promise.all(ks.filter(k => k.startsWith('radiomap-') && k !== VERSION).map(k => caches.delete(k))))
  .then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  const req = e.request, u = new URL(req.url);
  if (u.origin !== self.location.origin || req.method !== 'GET' || req.headers.has('range') || req.destination === 'audio') return;
  e.respondWith(fetch(req, { cache: 'no-store' }).then(r => {
    if (r.ok) { const c = r.clone(); caches.open(VERSION).then(k => k.put(req, c)); }
    return r;
  }).catch(() => caches.match(req, { ignoreSearch: true }).then(r => r || caches.match('index.html'))));
});
