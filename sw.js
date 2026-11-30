// Service worker.
//  - Big static assets (wasm, station data, icons) carry a per-file content hash (?v=<hash>): served CACHE-FIRST
//    from 'radiomap-assets', keyed on the full versioned URL, so the 3.5 MB data is downloaded once per change.
//  - Everything else of this site (HTML, JS, manifest, version.json): NETWORK-FIRST with cache: 'no-store';
//    the cache is only a fallback when offline. version.json is never cached.
//  - Radio streams (cross-origin, audio, Range requests) are never touched.
const V = new URL(self.location.href).searchParams.get('v') || 'dev';
const SHELL = 'radiomap-' + V, ASSETS = 'radiomap-assets';
const STATIC_RE = /\.(wasm|gz|png)$/;
self.addEventListener('install', e => {
  self.skipWaiting();
  e.waitUntil(caches.open(SHELL).then(c => fetch('./', { cache: 'no-store' }).then(r => r.ok && c.put('./', r)).catch(() => {})));
});
self.addEventListener('activate', e => e.waitUntil(caches.keys()
  .then(ks => Promise.all(ks.filter(k => k.startsWith('radiomap-') && k !== SHELL && k !== ASSETS).map(k => caches.delete(k))))
  .then(() => self.clients.claim())));
self.addEventListener('message', e => { if (e.data === 'skipWaiting') self.skipWaiting(); });
self.addEventListener('fetch', e => {
  const req = e.request, u = new URL(req.url);
  if (u.origin !== self.location.origin || req.method !== 'GET' || req.headers.has('range') || req.destination === 'audio') return;
  if (u.pathname.endsWith('/version.json')) return;   // always straight to the network
  if (STATIC_RE.test(u.pathname) && u.searchParams.has('v')) {
    e.respondWith(caches.open(ASSETS).then(async c => {
      const hit = await c.match(req); if (hit) return hit;
      const r = await fetch(req, { cache: 'no-store' });
      if (r.ok) {   // keep only the newest version of each file
        const old = (await c.keys()).filter(k => new URL(k.url).pathname === u.pathname);
        await Promise.all(old.map(k => c.delete(k))); await c.put(req, r.clone());
      }
      return r;
    }).catch(() => caches.match(req, { ignoreSearch: true })));
    return;
  }
  e.respondWith(fetch(req, { cache: 'no-store' }).then(r => {
    if (r.ok) { const c = r.clone(); caches.open(SHELL).then(k => k.put(req, c)); }
    return r;
  }).catch(() => caches.match(req, { ignoreSearch: true }).then(r => r || caches.match('./'))));
});
