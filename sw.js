// Offline-Betrieb: erst Netz, sonst Zwischenspeicher. So kommen Updates sofort an.
const CACHE = 'quertreiber-v93';
const FILES = ['./', 'style.css', 'manifest.webmanifest', 'lib/three.module.js', 'lib/addons/utils/BufferGeometryUtils.js', 'img/start.webp', 'icons/icon-180.png', 'icons/icon-192.png', 'img/marken.webp', 'snd/effekte.mp3',
  ...'anbau anbau3d audio autostand carbody career carmodel cars cloud config cousengs drag effects estate estate3d estateui figur garage gfx insel kurven main map marken markenatlas meet meetstory meinung missions musik motoren nav optik ownbody passform physics rang saga sagatext save shapes story teilhand traffic titel tuning ui world'.split(' ').map(n => `js/${n}.js`),
  ...'emre mertkaan metehan tarik samed kerim serdar selcuk gokhan selim'.split(' ').flatMap(n => [`img/${n}.webp`, `img/${n}_g.webp`])];
self.addEventListener('install', e => e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES.map(f => new Request(f, { cache: 'reload' })))).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith('quertreiber-') && k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET' || !/(^|\.)(gstatic\.com|fonts\.googleapis\.com)$/.test(new URL(e.request.url).hostname) && !e.request.url.startsWith(self.registration.scope)) return;   // Anmeldung und Spielstand nie zwischenspeichern
  // GitHub erlaubt dem Browser, Dateien 10 Minuten lang ungefragt weiterzuverwenden. no-cache fragt jedes Mal nach, sonst mischen sich alte und neue Dateien
  // Musik: jeder Titel wird nur einmal geladen und übersteht neue Fassungen. Neue Titel haben neue Dateinamen
  if (new URL(e.request.url).pathname.includes('/mus/')) { e.respondWith(caches.open('querlenker-musik').then(async c => { const da = await c.match(e.request.url); if (da) return da; const r = await fetch(e.request); if (r.status === 200) { const k = r.clone(); e.waitUntil(c.put(e.request.url, k).catch(() => { })); } return r; })); return; }
  // Autos (own/x.bin?v=Stand): nur laden, wenn das Spiel sie braucht, danach bleiben sie über neue Fassungen hinweg auf dem Gerät
  const ziel = new URL(e.request.url); if (ziel.pathname.includes('/own/') && ziel.searchParams.has('v')) {
    e.respondWith(caches.open('querlenker-autos').then(async c => {
      const da = await c.match(e.request.url); if (da) return da;
      try { const r = await fetch(e.request); if (r.status === 200) { const k = r.clone(); e.waitUntil((async () => { for (const q of await c.keys()) if (new URL(q.url).pathname === ziel.pathname) await c.delete(q); await c.put(e.request.url, k); })().catch(() => { })); } return r; }
      catch (x) { const alt = await c.match(e.request.url, { ignoreSearch: true }); if (alt) return alt; throw x; }
    })); return;
  }
  const u = e.request.url, holen = !u.startsWith(self.registration.scope) ? fetch(e.request) : e.request.mode === 'navigate' ? fetch(u, { cache: 'no-cache' }) : fetch(e.request, { cache: 'no-cache' });
  e.respondWith(holen.then(r => {
    if (r.ok) { const copy = r.clone(); e.waitUntil(caches.open(CACHE).then(c => c.put(e.request, copy))); }
    return r;
  }).catch(() => caches.match(e.request, { ignoreSearch: true }).then(r => r || Response.error())));
});
