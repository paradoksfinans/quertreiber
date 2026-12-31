// Offline-Betrieb: erst Netz, sonst Zwischenspeicher. So kommen Updates sofort an.
const CACHE = 'quertreiber-v89';
const FILES = ['./', 'style.css', 'manifest.webmanifest', 'lib/three.module.js', 'lib/addons/utils/BufferGeometryUtils.js', 'img/start.webp', 'icons/icon-180.png', 'icons/icon-192.png', 'own/macanturbo.bin', 'own/orkan63.bin', 'own/falke4.bin', 'own/floh6.bin', 'own/hase4.bin', 'own/hase6.bin', 'own/brocken8.bin', 'own/brockenx6.bin', 'own/brockenm5.bin', 'own/bolide.bin', 'own/aventadorsvj.bin', 'own/elfer992.bin', 'own/ferrari458.bin', 'own/horizon34.bin', 'own/mclaren570.bin', 'own/amggt.bin', 'own/audir8.bin', 'own/brocken30.bin', 'own/gallardo.bin', 'own/countach.bin', 'own/g63amg.bin', 'own/targa4s.bin', 'own/golf7gti.bin', 'own/gle63.bin', 'own/sclass221.bin', 'own/amggtr.bin', 'own/s65w222.bin', 'own/cayenneturbo.bin', 'own/claev.bin', 'own/maybachgls.bin', 'own/rs3sedan.bin', 'own/rs7sport.bin', 'own/rs6gt.bin', 'own/brocken46.bin', 'own/sternau190.bin', 'own/s600w220.bin', 'own/sciroccor.bin', 'own/urusse.bin', 'own/aquila80.bin', 'own/aquila90.bin', 'own/stinger.bin', 'own/stinger.part2.bin', 'img/marken.webp', 'snd/effekte.mp3',
  ...'anbau audio carbody career carmodel cars cloud config cousengs drag effects estate estate3d estateui figur garage gfx insel kurven main map marken markenatlas meet meetstory meinung missions musik motoren nav optik ownbody physics rang saga sagatext save shapes story traffic titel tuning ui world'.split(' ').map(n => `js/${n}.js`),
  ...'emre mertkaan metehan tarik samed kerim serdar selcuk gokhan selim'.split(' ').flatMap(n => [`img/${n}.webp`, `img/${n}_g.webp`])];
self.addEventListener('install', e => e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES.map(f => new Request(f, { cache: 'reload' })))).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith('quertreiber-') && k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET' || !/(^|\.)(gstatic\.com|fonts\.googleapis\.com)$/.test(new URL(e.request.url).hostname) && !e.request.url.startsWith(self.registration.scope)) return;   // Anmeldung und Spielstand nie zwischenspeichern
  // GitHub erlaubt dem Browser, Dateien 10 Minuten lang ungefragt weiterzuverwenden. no-cache fragt jedes Mal nach, sonst mischen sich alte und neue Dateien
  // Musik: jeder Titel wird nur einmal geladen und übersteht neue Fassungen. Neue Titel haben neue Dateinamen
  if (new URL(e.request.url).pathname.includes('/mus/')) { e.respondWith(caches.open('querlenker-musik').then(async c => { const da = await c.match(e.request.url); if (da) return da; const r = await fetch(e.request); if (r.status === 200) { const k = r.clone(); e.waitUntil(c.put(e.request.url, k).catch(() => { })); } return r; })); return; }
  const u = e.request.url, holen = !u.startsWith(self.registration.scope) ? fetch(e.request) : e.request.mode === 'navigate' ? fetch(u, { cache: 'no-cache' }) : fetch(e.request, { cache: 'no-cache' });
  e.respondWith(holen.then(r => {
    if (r.ok) { const copy = r.clone(); e.waitUntil(caches.open(CACHE).then(c => c.put(e.request, copy))); }
    return r;
  }).catch(() => caches.match(e.request, { ignoreSearch: true }).then(r => r || Response.error())));
});
