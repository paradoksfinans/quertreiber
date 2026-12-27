// Offline-Betrieb: erst Netz, sonst Zwischenspeicher. So kommen Updates sofort an.
const CACHE = 'quertreiber-v13';
const FILES = ['./', 'style.css', 'manifest.webmanifest', 'lib/three.module.js', 'lib/addons/utils/BufferGeometryUtils.js', 'icons/icon-180.png', 'icons/icon-192.png', 'own/tiger.bin',
  ...'audio carbody career carmodel cars cloud config effects estate estate3d estateui figur garage gfx main map meet meetstory meinung missions ownbody physics save shapes story traffic ui world'.split(' ').map(n => `js/${n}.js`),
  ...'emre mertkaan metehan tarik samed kerim serdar selcuk gokhan selim'.split(' ').flatMap(n => [`img/${n}.webp`, `img/${n}_g.webp`])];
self.addEventListener('install', e => e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES)).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith('quertreiber-') && k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET' || !/(^|\.)(gstatic\.com|fonts\.googleapis\.com)$/.test(new URL(e.request.url).hostname) && !e.request.url.startsWith(self.registration.scope)) return;   // Anmeldung und Spielstand nie zwischenspeichern
  e.respondWith(fetch(e.request).then(r => {
    if (r.ok) { const copy = r.clone(); e.waitUntil(caches.open(CACHE).then(c => c.put(e.request, copy))); }
    return r;
  }).catch(() => caches.match(e.request, { ignoreSearch: true }).then(r => r || Response.error())));
});
