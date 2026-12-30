// Eigene, fertig modellierte Autos (aus einer GLB-Datei mit tests/glbauto.mjs oder, mit Bildern, tests/glbtex.mjs erzeugt): laden, auspacken, Anbauteile ergänzen
import * as THREE from 'three';
import { buildBody } from './carbody.js';

export const RIM_ORIG = 14;                            // Felge "Original": die Räder aus dem Modell
// Anbauteile, die auf diese Karosserien passen, und wo sie sitzen
export const OWN = {
  golf7gti: { parts: { kit: [0], spoiler: [0], lip: [0], skirt: [0], diff: [0], hood: [0], exhaust: [0], rfl: [0], vent: [0], fin: [0], bull: [0], tow: [0], flap: [0], pins: [0], mirror: [0], cage: [0] }, anker: { rsp: null, deck: [4.08, .97] } },
  targa4s: { parts: { kit: [0], spoiler: [0], lip: [0], skirt: [0], diff: [0], hood: [0], exhaust: [0], rfl: [0], vent: [0], fin: [0], bull: [0], tow: [0], flap: [0], pins: [0], mirror: [0], cage: [0] }, anker: { rsp: null, deck: [4.34, .97] } },
  g63amg: { parts: { kit: [0], spoiler: [0], lip: [0], skirt: [0], diff: [0], hood: [0], exhaust: [0], rfl: [0], vent: [0], fin: [0], bull: [0], tow: [0], flap: [0], pins: [0], mirror: [0], cage: [0] }, anker: { rsp: null, deck: [4.64, .97] } },
  countach: { parts: { kit: [0], spoiler: [0], lip: [0], skirt: [0], diff: [0], hood: [0], exhaust: [0], rfl: [0], vent: [0], fin: [0], bull: [0], tow: [0], flap: [0], pins: [0], mirror: [0], cage: [0] }, anker: { rsp: null, deck: [4.69, .97] } },
  gallardo: { parts: { kit: [0], spoiler: [0], lip: [0], skirt: [0], diff: [0], hood: [0], exhaust: [0], rfl: [0], vent: [0], fin: [0], bull: [0], tow: [0], flap: [0], pins: [0], mirror: [0], cage: [0] }, anker: { rsp: null, deck: [4.17, .97] } },
  brocken30: { parts: { kit: [0], spoiler: [0], lip: [0], skirt: [0], diff: [0], hood: [0], exhaust: [0], rfl: [0], vent: [0], fin: [0], bull: [0], tow: [0], flap: [0], pins: [0], mirror: [0], cage: [0] }, anker: { rsp: null, deck: [4.17, .97] } },
  hase6: { parts: { kit: [0], spoiler: [0], lip: [0], skirt: [0], diff: [0], hood: [0], exhaust: [0], rfl: [0], vent: [0], fin: [0], bull: [0], tow: [0], flap: [0], pins: [0], mirror: [0], cage: [0] }, anker: { rsp: null, deck: [4.03, .97] } },
  hase4: { parts: { kit: [0], spoiler: [0], lip: [0], skirt: [0], diff: [0], hood: [0], exhaust: [0], rfl: [0], vent: [0], fin: [0], bull: [0], tow: [0], flap: [0], pins: [0], mirror: [0], cage: [0] }, anker: { rsp: null, deck: [4.02, .97] } },
  floh6: { parts: { kit: [0], spoiler: [0], lip: [0], skirt: [0], diff: [0], hood: [0], exhaust: [0], rfl: [0], vent: [0], fin: [0], bull: [0], tow: [0], flap: [0], pins: [0], mirror: [0], cage: [0] }, anker: { rsp: null, deck: [3.83, .95] } },
  falke4: { parts: { kit: [0], spoiler: [0], lip: [0], skirt: [0], diff: [0], hood: [0], exhaust: [0], rfl: [0], vent: [0], fin: [0], bull: [0], tow: [0], flap: [0], pins: [0], mirror: [0], cage: [0] }, anker: { rsp: null, deck: [4.58, 1.02] } },
  orkan63: { parts: { kit: [0], spoiler: [0], lip: [0], skirt: [0], diff: [0], hood: [0], exhaust: [0], rfl: [0], vent: [0], fin: [0], bull: [0], tow: [0], flap: [0], pins: [0], mirror: [0], cage: [0] }, anker: { rsp: null, deck: [4.84, .985] } },
  macanturbo: { parts: { kit: [0], spoiler: [0], lip: [0], skirt: [0], diff: [0], hood: [0], exhaust: [0], rfl: [0], vent: [0], fin: [0], bull: [0], tow: [0], flap: [0], pins: [0], mirror: [0], cage: [0] }, anker: { rsp: null, deck: [4.5, 1.05] } },
  audir8: { parts: { kit: [0], spoiler: [0], lip: [0], skirt: [0], diff: [0], hood: [0], exhaust: [0], rfl: [0], vent: [0], fin: [0], bull: [0], tow: [0], flap: [0], pins: [0], mirror: [0], cage: [0] }, anker: { rsp: null, deck: [4.43000, .95] } },
  amggt: { parts: { kit: [0], spoiler: [0], lip: [0], skirt: [0], diff: [0], hood: [0], exhaust: [0], rfl: [0], vent: [0], fin: [0], bull: [0], tow: [0], flap: [0], pins: [0], mirror: [0], cage: [0] }, anker: { rsp: null, deck: [4.32600, .95] } },
  mclaren570: { parts: { kit: [0], spoiler: [0], lip: [0], skirt: [0], diff: [0], hood: [0], exhaust: [0], rfl: [0], vent: [0], fin: [0], bull: [0], tow: [0], flap: [0], pins: [0], mirror: [0], cage: [0] }, anker: { rsp: null, deck: [4.31000, .95] } },
  horizon34: { parts: { kit: [0], spoiler: [0], lip: [0], skirt: [0], diff: [0], hood: [0], exhaust: [0], rfl: [0], vent: [0], fin: [0], bull: [0], tow: [0], flap: [0], pins: [0], mirror: [0], cage: [0] }, anker: { rsp: null, deck: [4.38000, .95] } },
  ferrari458: { parts: { kit: [0], spoiler: [0], lip: [0], skirt: [0], diff: [0], hood: [0], exhaust: [0], rfl: [0], vent: [0], fin: [0], bull: [0], tow: [0], flap: [0], pins: [0], mirror: [0], cage: [0] }, anker: { rsp: null, deck: [4.30700, .95] } },
  elfer992: { parts: { kit: [0], spoiler: [0], lip: [0], skirt: [0], diff: [0], hood: [0], exhaust: [0], rfl: [0], vent: [0], fin: [0], bull: [0], tow: [0], flap: [0], pins: [0], mirror: [0], cage: [0] }, anker: { rsp: null, deck: [4.1, 1.05] } },
  aventadorsvj: { parts: { kit: [0], spoiler: [0], lip: [0], skirt: [0], diff: [0], hood: [0], exhaust: [0], rfl: [0], vent: [0], fin: [0], bull: [0], tow: [0], flap: [0], pins: [0], mirror: [0], cage: [0] }, anker: { rsp: null, deck: [4.67, .93] } },
  bolide: { parts: { kit: [0], spoiler: [0], lip: [0], skirt: [0], diff: [0], hood: [0], exhaust: [0], rfl: [0], vent: [0], fin: [0], bull: [0], tow: [0], flap: [0], pins: [0], mirror: [0], cage: [0] }, anker: { rsp: null, deck: [4.5, .82] } },
  brockenm5: { parts: { kit: [0], spoiler: [0, 7, 8, 9], lip: [0, 4, 5], skirt: [0, 3, 4], diff: [0, 3], hood: [0, 5, 6, 7], exhaust: [0, 8], rfl: [0, 1, 2, 3] }, anker: { rsp: null, deck: [4.67, 1.12] } },
  brockenx6: { parts: { kit: [0], spoiler: [0, 7, 8, 9], lip: [0, 4, 5], skirt: [0, 3, 4], diff: [0, 3], hood: [0, 5, 6, 7], exhaust: [0, 8], rfl: [0, 1, 2, 3] }, anker: { rsp: null, deck: [4.65, 1.22] } },
  brocken8: { parts: { kit: [0], spoiler: [0, 3, 4, 5, 7, 8, 9], lip: [0, 4, 5], skirt: [0, 3, 4], diff: [0], hood: [0, 5, 6, 7], exhaust: [0, 8], rfl: [0, 1, 2, 3] }, anker: { rsp: null, deck: [4.62, 1.02] } },
};
// Selçuks Fahrzeug-ID bleibt erhalten; beide Fahrzeuge teilen Modell und Texturen.
OWN.tiger = OWN.macanturbo;
// Namensnennung für fremde Modelle (Pflicht laut Lizenz), steht im Spiel unter Optionen
export const MODELLE = [{ auto: 'BMW M8 Competition Coupé', titel: '2020 BMW M8 Coupe', von: 'Outlaw Games™', vu: 'https://sketchfab.com/WarEntertainment', u: 'https://sketchfab.com/3d-models/2020-bmw-m8-coupe-f69bc7c528804552b2ff032d7c1e9fb4', l: 'CC BY-NC 4.0', lu: 'https://creativecommons.org/licenses/by-nc/4.0/deed.de', neu: 'Für das Spiel verändert: verborgene Teile entfernt, Räder geglättet, Materialien, Leuchten, Embleme und Kennzeichen angepasst.' }, { auto: 'BMW X6 M Competition', titel: 'BMW X6M Competition Assetto | www.vecarz.com', von: 'vecarz', vu: 'https://sketchfab.com/heynic', u: 'https://sketchfab.com/3d-models/bmw-x6m-competition-assetto-wwwvecarzcom-3979a908081948e0971f5a5380b60a0f', l: 'CC BY 4.0', lu: 'https://creativecommons.org/licenses/by/4.0/deed.de', neu: 'Für das Spiel verändert: Geometrie vereinfacht, Räder getrennt, Materialien, Leuchten und Kennzeichen angepasst.' }, { auto: 'BMW M5 F90', titel: '2018 BMW M5', von: 'Outlaw Games™', vu: 'https://sketchfab.com/Outlaw_Games', u: 'https://sketchfab.com/3d-models/2018-bmw-m5-30fa0c4408bc43be8c3a67c51fcc6184', l: 'CC BY-NC 4.0', lu: 'https://creativecommons.org/licenses/by-nc/4.0/deed.de', neu: 'Für das Spiel verändert: Geometrie und Texturen gepackt, verborgene Motorteile entfernt, Räder getrennt, Leuchten und Kennzeichen angepasst.' }, { auto: 'Bugatti Bolide', titel: 'Bugatti Bolide 2024 | www.vecarz.com', von: 'vecarz', vu: 'https://sketchfab.com/heynic', u: 'https://sketchfab.com/3d-models/bugatti-bolide-2024-wwwvecarzcom-8a0b3352bacd494d82927aad5ddd05b6', l: 'CC BY 4.0', lu: 'https://creativecommons.org/licenses/by/4.0/deed.de', neu: 'Für das Spiel verändert: Geometrie vereinfacht, Räder getrennt, UV-Texturen und Beleuchtung angepasst.' }, { auto: 'Lamborghini Aventador SVJ', titel: 'Lamborghini Aventador SVJ SDC ( FREE )', von: 'SDC PERFORMANCE™️', vu: 'https://sketchfab.com/Lambo_SC04', u: 'https://sketchfab.com/3d-models/lamborghini-aventador-svj-sdc-free-784e4656aca649cca55d6b18740a19b2', l: 'CC BY 4.0', lu: 'https://creativecommons.org/licenses/by/4.0/deed.de', neu: 'Für das Spiel verändert: Geometrie in zwei Detailstufen vereinfacht, Carbon-Textur komprimiert, Räder und Bremsen getrennt, Materialien und Leuchten angepasst.' }, { auto: 'Porsche 911 GT3 RS (992)', titel: 'Porsche 911 Gt3 Rs', von: 'musiss', vu: 'https://sketchfab.com/musiss', u: 'https://sketchfab.com/3d-models/porsche-911-gt3-rs-73a595bff7d5498fa1891c4a78787d26', l: 'CC BY 4.0', lu: 'https://creativecommons.org/licenses/by/4.0/deed.de', neu: 'Für das Spiel verändert: überlagerte Bauteile entfernt, Geometrie und Texturen optimiert, Räder und Bremsen getrennt, Materialien angepasst.' }, { auto: 'Audi R8 V10 (früheres Modell)', titel: 'Audi R8', von: 'wallon', vu: 'https://sketchfab.com/realwallon', u: 'https://sketchfab.com/3d-models/audi-r8-e17e438f076f4427a58d93aa779edaed', l: 'CC BY 4.0', lu: 'https://creativecommons.org/licenses/by/4.0/deed.de', neu: 'Für das Spiel verändert: Geometrie in zwei Detailstufen optimiert, Räder getrennt, Normale und Materialien geglättet.' }, { auto: 'Mercedes-AMG GT', titel: 'Mercedes-Benz AMG-GT 2015', von: 'Márcio Meireles', vu: 'https://sketchfab.com/marciomeireles', u: 'https://sketchfab.com/3d-models/mercedes-benz-amg-gt-2015-4d9e0a8cf9a844149bf6630da83eb97b', l: 'CC BY 4.0', lu: 'https://creativecommons.org/licenses/by/4.0/deed.de', neu: 'Für das Spiel verändert: Geometrie in zwei Detailstufen optimiert, Räder getrennt, Normale und Materialien geglättet.' }, { auto: 'McLaren 570S Coupé', titel: 'McLaren 570S Coupe', von: 'Márcio Meireles', vu: 'https://sketchfab.com/marciomeireles', u: 'https://sketchfab.com/3d-models/mclaren-570s-coupe-869feee8011d4803894318f6f0ddf2c6', l: 'CC BY 4.0', lu: 'https://creativecommons.org/licenses/by/4.0/deed.de', neu: 'Für das Spiel verändert: Geometrie in zwei Detailstufen optimiert, Räder getrennt, Normale und Materialien geglättet.' }, { auto: 'Nissan Skyline GT-R R34', titel: 'Nissan Skyline GTR R34 1999', von: 'WiloBase2', vu: 'https://sketchfab.com/WiloBase2', u: 'https://sketchfab.com/3d-models/nissan-skyline-gtr-r34-1999-32b861ba75154ae2bf5eff023cff7eba', l: 'CC BY 4.0', lu: 'https://creativecommons.org/licenses/by/4.0/deed.de', neu: 'Für das Spiel verändert: Geometrie in zwei Detailstufen optimiert, Räder getrennt, Normale und Materialien geglättet.' }, { auto: 'Ferrari 458 Spider', titel: 'Ferrari', von: 'vicent091036', vu: 'https://sketchfab.com/vicent091036', u: 'https://sketchfab.com/models/57bf6cc56931426e87494f554df1dab6', l: 'CC BY 4.0', lu: 'https://creativecommons.org/licenses/by/4.0/deed.de', neu: 'Für das Spiel verändert: Geometrie in zwei Detailstufen optimiert, Räder getrennt, Normale und Materialien geglättet.' }, { auto: 'Porsche Macan Turbo', titel: '2017 Porsche Macan GTS', von: 'Ddiaz Design', vu: 'https://sketchfab.com/ddiaz-design', u: 'https://sketchfab.com/3d-models/2017-porsche-macan-gts-b5ad0d9051044a018de918dcf84d2b9b', l: 'CC BY-NC-SA 4.0', lu: 'https://creativecommons.org/licenses/by-nc-sa/4.0/deed.de', neu: 'Für das Spiel verändert: Karosserie, Materialien, Schriftzug, Felgen und Bremsen an Selçuks Macan Turbo angepasst; Bearbeitung unter CC BY-NC-SA 4.0.' }, { auto: 'Mercedes-Benz CLS 63 AMG', titel: 'Mersedes CLS 63 | www.vecarz.com', von: 'Nic', vu: 'https://sketchfab.com/heynic', u: 'https://sketchfab.com/3d-models/mersedes-cls-63-wwwvecarzcom-a5e6b676eb484211bf13d9fa48bb2c51', l: 'CC BY-SA 4.0', lu: 'https://creativecommons.org/licenses/by-sa/4.0/deed.de', neu: 'Für das Spiel verändert: Geometrie, Oberflächennormalen, Materialien, Räder, Bremsen und Leuchten korrigiert, zwei Detailstufen; Modellbearbeitung unter CC BY-SA 4.0.' }, { auto: 'BMW M4 F82', titel: 'BMW M4 f82', von: 'Black Snow', vu: 'https://sketchfab.com/BlackSnow02', u: 'https://sketchfab.com/3d-models/bmw-m4-f82-8e87379f40fd40dcac0a751e22c1a188', l: 'CC BY 4.0', lu: 'https://creativecommons.org/licenses/by/4.0/deed.de', neu: 'Für das Spiel verändert: doppelte Varianten entfernt, Geometrie, Materialien, Normalen, Räder und Bremsen korrigiert, zwei Detailstufen.' }, { auto: 'VW Polo', titel: '2011 Volkswagen Polo GTI', von: 'Ddiaz Design', vu: 'https://sketchfab.com/ddiaz-design', u: 'https://sketchfab.com/3d-models/2011-volkswagen-polo-gti-e7ff3c07be7d41c29e12f090f27bd2f5', l: 'CC BY-NC-SA 4.0', lu: 'https://creativecommons.org/licenses/by-nc-sa/4.0/deed.de', neu: 'Für das Spiel verändert: Geometrie, Materialien, Normalen, Räder und Bremsen korrigiert, zwei Detailstufen; Bearbeitung unter CC BY-NC-SA 4.0.' }, { auto: 'VW Golf 4', titel: 'Volkswagen Golf IV', von: 'Fratzica', vu: 'https://sketchfab.com/vasilebetivu62', u: 'https://sketchfab.com/3d-models/volkswagen-golf-iv-3e40ac80ec044394999715a18e2dbe33', l: 'CC BY 4.0', lu: 'https://creativecommons.org/licenses/by/4.0/deed.de', neu: 'Für das Spiel verändert: Proportionen, Materialien, Scheiben, Geometrie und Räder korrigiert.' }, { auto: 'VW Golf 6', titel: 'Volkswagen Golf 6. (A6)', von: 'GT Cars: Hyperspeed', vu: 'https://sketchfab.com/Car2022', u: 'https://sketchfab.com/3d-models/volkswagen-golf-6-a6-8d8a301cee5143e9a6f25519e32dde21', l: 'CC BY 4.0', lu: 'https://creativecommons.org/licenses/by/4.0/deed.de', neu: 'Für das Spiel verändert: beschädigte Datei aus intakten Teilen repariert, rechte Hintertür gespiegelt, Varianten entfernt, Geometrie, Materialien, Räder und Bremsen korrigiert.' }];
MODELLE.push(...[{"auto":"Audi R8 V10","titel":"Download EVERYBODYS GOLF HOT For PC","von":"JuniorSquid3648","vu":"https://sketchfab.com/JuniorSquid3648","u":"https://sketchfab.com/3d-models/download-everybodys-golf-hot-for-pc-244c95c828c04afe882d2938218a761f","l":"CC-BY-4.0","lu":"http://creativecommons.org/licenses/by/4.0/","neu":"Für das Spiel verändert: Geometrie in zwei Detailstufen optimiert, Räder getrennt, Normale und Materialien geglättet."},{"auto":"BMW M3 E30","titel":"[FREE] BMW M3 E30","von":"Martin Trafas","vu":"https://sketchfab.com/Bexxie","u":"https://sketchfab.com/3d-models/free-bmw-m3-e30-ac3c7013434e403e8faff87948caf422","l":"CC-BY-4.0","lu":"http://creativecommons.org/licenses/by/4.0/","neu":"Für das Spiel verändert: Geometrie in zwei Detailstufen optimiert, Räder getrennt, Normale und Materialien geglättet."},{"auto":"Lamborghini Gallardo LP 560-4","titel":"Lamborghini Gallardo 2010","von":"Artem P","vu":"https://sketchfab.com/temp0.crazy","u":"https://sketchfab.com/3d-models/lamborghini-gallardo-2010-ff0eb2242d0e42eb8b7034b4db639e56","l":"CC-BY-4.0","lu":"http://creativecommons.org/licenses/by/4.0/","neu":"Für das Spiel verändert: Geometrie in zwei Detailstufen optimiert, Räder getrennt, Normale und Materialien geglättet."},{"auto":"Lamborghini Countach LPI 800-4","titel":"2021 Lamborghini Countach LPI 800-4","von":"Lexyc16","vu":"https://sketchfab.com/Lexyc16","u":"https://sketchfab.com/3d-models/2021-lamborghini-countach-lpi-800-4-d76b94884432422b966d1a7f8815afb5","l":"CC-BY-NC-4.0","lu":"http://creativecommons.org/licenses/by-nc/4.0/","neu":"Für das Spiel verändert: Geometrie in zwei Detailstufen optimiert, Räder getrennt, Normale und Materialien geglättet."},{"auto":"Mercedes-AMG G 63","titel":"Mersedes-Benz G63 AMG","von":"Black Snow","vu":"https://sketchfab.com/BlackSnow02","u":"https://sketchfab.com/3d-models/mersedes-benz-g63-amg-e5e2a1d2238048a1a494b3df983c16bb","l":"CC-BY-4.0","lu":"http://creativecommons.org/licenses/by/4.0/","neu":"Für das Spiel verändert: Geometrie in zwei Detailstufen optimiert, Räder getrennt, Normale und Materialien geglättet."},{"auto":"Porsche 911 Targa 4S","titel":"Porsche 911","von":"Outlaw Games™","vu":"https://sketchfab.com/Outlaw_Games","u":"https://sketchfab.com/3d-models/porsche-911-597734ea90bc472fb52d937feed3af14","l":"CC-BY-NC-4.0","lu":"http://creativecommons.org/licenses/by-nc/4.0/","neu":"Für das Spiel verändert: Geometrie in zwei Detailstufen optimiert, Räder getrennt, Normale und Materialien geglättet."},{"auto":"VW Golf VII GTI","titel":"VW Golf GTi MK7 | www.vecarz.com","von":"vecarz","vu":"https://sketchfab.com/heynic","u":"https://sketchfab.com/3d-models/vw-golf-gti-mk7-wwwvecarzcom-60c87f48ba28491c9748a083371fd8ce","l":"CC-BY-NC-4.0","lu":"http://creativecommons.org/licenses/by-nc/4.0/","neu":"Für das Spiel verändert: Geometrie in zwei Detailstufen optimiert, Räder getrennt, Normale und Materialien geglättet."}]);
const files = {}, wait = {}, built = new Map();
const modellId = id => id === 'tiger' ? 'macanturbo' : id;
export const ownReady = id => !!files[modellId(id)];
export function loadOwn(id) {                          // Promise, scheitert nie: ohne Datei bleibt die gebaute Form
  id = modellId(id);
  return wait[id] ??= fetch(new URL(`../own/${id}.bin`, import.meta.url)).then(r => { if (!r.ok) throw Error(r.status); return r.arrayBuffer(); }).then(async b => { const f = unpack(b); f.mat = f.t ? await bilder(f.t, b, f.o) : null; f.xmat = f.xt ? await xBilder(f.xt, b, f.o) : null; files[id] = f; }).catch(e => { console.warn('Eigenes Auto nicht geladen:', id, e.message); delete wait[id]; });
}
function unpack(buf) {
  const n = new DataView(buf).getUint32(0, true), h = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 4, n))), o = 4 + n, G = {};
  const flt = ([at, len], k) => { const s = new Int16Array(buf, o + at, len), f = new Float32Array(len); for (let i = 0; i < len; i++) f[i] = s[i] * k; return new THREE.BufferAttribute(f, 3); };
  for (const g in h.g) { G[g] = {}; for (const k in h.g[g]) { const p = h.g[g][k], e = new THREE.BufferGeometry(); e.setAttribute('position', p.pf ? new THREE.BufferAttribute(new Float32Array(buf, o + p.p[0], p.p[1]), 3) : flt(p.p, h.q / 32767)); e.setAttribute('normal', flt(p.n, 1 / 32767)); if (p.u) e.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(buf, o + p.u[0], p.u[1]), 2)); e.setIndex(new THREE.BufferAttribute(new (p.i[2] === 4 ? Uint32Array : Uint16Array)(buf, o + p.i[0], p.i[1]), 1)); G[g][k] = e; } }
  G.plates = h.info.plates.map(([x, y, z, w, t, back, neig]) => { const g = new THREE.PlaneGeometry(w, t); if (neig) g.rotateX(-neig); if (back) g.rotateY(Math.PI); return g.translate(x, y, z); });
  return { ...h.info, G, t: h.t, xt: h.xt, o };
}
// Eingepackte Bilder auspacken und daraus die Materialien bauen, die sich alle Autos dieser Form teilen
async function bilder(t, buf, o) {
  const T = {}; await Promise.all(Object.keys(t).map(async n => {
    const u = URL.createObjectURL(new Blob([new Uint8Array(buf, o + t[n][0], t[n][1])], { type: 'image/webp' }));
    try { const x = T[n] = await new THREE.TextureLoader().loadAsync(u); x.flipY = false; x.wrapS = x.wrapT = THREE.RepeatWrapping; x.anisotropy = 8; if (!/[mn]$/.test(n) && !/^leder/.test(n)) x.colorSpace = THREE.SRGBColorSpace; } finally { URL.revokeObjectURL(u); }
  }));
  const S = o => new THREE.MeshStandardMaterial({ side: THREE.DoubleSide, ...o }), L = o => S({ roughness: .62, metalness: .05, ...o }), n = k => new THREE.Vector2(k, k);
  const abz = m => S({ map: m, transparent: true, alphaTest: .03, roughness: .2, metalness: .3, emissive: 0xffffff, emissiveMap: m, emissiveIntensity: .05, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 });
  return { T, leuchte: S({ map: T.licht, metalnessMap: T.lichtm, metalness: 1, roughness: .3 }), innen: S({ map: T.innen, normalMap: T.innenn, roughness: .72, metalness: .05 }), rad: S({ map: T.rad, normalMap: T.radn, metalnessMap: T.radm, metalness: 1, roughness: .62 }),
    abz: abz(T.abz), mlogo: abz(T.mlogo), wabe: S({ map: T.wabe, normalMap: T.waben, normalScale: n(1.4), roughness: .5, metalness: .3 }), netz: S({ map: T.netz, roughness: .6, metalness: .6 }),
    leder: L({ color: 0x55565a, normalMap: T.leder }), leder2: L({ color: 0x47484c, normalMap: T.leder2 }) };
}
// Eigene UV-Texturen für die Modelle mit abweichenden Materialatlanten.
async function xBilder(t, buf, o) {
  const T = {};
  await Promise.all(Object.entries(t).map(async ([n, [at, len]]) => {
    const u = URL.createObjectURL(new Blob([new Uint8Array(buf, o + at, len)], { type: 'image/webp' }));
    try { const x = T[n] = await new THREE.TextureLoader().loadAsync(u); x.flipY = false; x.wrapS = x.wrapT = THREE.RepeatWrapping; x.anisotropy = 4; if (!['tyren', 'm5lichtm', 'm5badgen', 'm5carbonn', 'm5grillen', 'm5radn', 'm5discn', 'bolbadgen', 'bolgrille1n', 'bolgrille2n', 'bolinsiden', 'bolradn', 'macantiren', 'macangrillen'].includes(n)) x.colorSpace = THREE.SRGBColorSpace; }
    finally { URL.revokeObjectURL(u); }
  }));
  const S = o => new THREE.MeshStandardMaterial({ side: THREE.DoubleSide, ...o });
  // Farb-Atlanten der weiteren Detailmodelle: bewusst matte Reifen/Grills und getrennte Leuchtflächen.
  if (Object.keys(T).some(k => k.startsWith('detail_'))) {
    const M = {};
    for (const [k, map] of Object.entries(T)) {
      if (!k.startsWith('detail_')) continue;
      const tire = k === 'detail_tire', wheel = k === 'detail_wheel' || k === 'detail_rim' || k === 'detail_hub', badge = k.startsWith('detail_badge'), lamp = k === 'detail_lamp' || k === 'detail_tail';
      M[k] = S({ map, roughness: tire ? .88 : wheel ? .42 : lamp ? .33 : badge ? .42 : .64, metalness: tire ? 0 : wheel ? .46 : lamp ? .22 : badge ? .28 : .12, ...(badge ? { alphaTest: .08, polygonOffset: true, polygonOffsetFactor: -1 } : {}), ...(lamp ? { emissive: 0xffffff, emissiveMap: map, emissiveIntensity: .12 } : {}) });
    }
    return M;
  }
  if (T.polotrim) return { polotrim: S({ map: T.polotrim, roughness: .64, metalness: .12 }), polochrome: S({ map: T.polochrome, roughness: .36, metalness: .65 }), pololamp: S({ map: T.pololamp, roughness: .3, metalness: .48 }), polotire: S({ map: T.polotire, roughness: .9, metalness: 0 }), polorim: S({ map: T.polorim, roughness: .4, metalness: .55 }) };
  if (T.g4bodymap) return { g4detail: S({ map: T.g4bodymap, roughness: .6, metalness: .16 }), g4badge2: S({ map: T.g4badge2, roughness: .46, metalness: .25 }), g4lamp: S({ map: T.g4lamp, roughness: .3, metalness: .43, emissive: 0x888888, emissiveMap: T.g4lamp, emissiveIntensity: .12 }), g4lightdetail: S({ map: T.g4lightdetail, roughness: .32, metalness: .3 }), g4tire: S({ map: T.g4tire, roughness: .9, metalness: 0 }), g4wheel: S({ map: T.g4wheel, roughness: .45, metalness: .45 }), g4rear: S({ map: T.g4rear, roughness: .25, metalness: .18, emissive: 0xff4422, emissiveMap: T.g4rear, emissiveIntensity: .22 }) };
  if (T.m4carbon) return { batchcarbon: S({ map: T.m4carbon, color: 0x5b5c60, roughness: .48, metalness: .24 }), m4badge: S({ map: T.m4badge, roughness: .42, metalness: .35 }), m4bmw: S({ map: T.m4bmw, roughness: .38, metalness: .25 }) };
  if (T.clsdisc) return { clsdisc: S({ map: T.clsdisc, roughness: .42, metalness: .6 }), clsbadge: S({ map: T.clsbadge, roughness: .48, metalness: .2 }) };
  if (T.macanbadge) {
    return { macanbadge: S({ map: T.macanbadge, alphaTest: .08, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3, roughness: .32, metalness: .25 }),
      macanstripe: S({ map: T.macanstripetex, roughness: .55, metalness: .22 }),
      macantire: S({ color: 0x252527, normalMap: T.macantiren, roughness: .91, metalness: 0 }),
      macandisc: S({ map: T.macandisctex, roughness: .42, metalness: .64 }),
      macanlight: S({ map: T.macanlighttex, roughness: .29, metalness: .55 }),
      macanrear: S({ map: T.macanlighttex, color: 0xc02835, roughness: .3, metalness: .3 }),
      macaninside: S({ map: T.macaninsidetex, roughness: .77, metalness: .05 }),
      macangrille: S({ color: 0x151619, normalMap: T.macangrillen, roughness: .75, metalness: .15 }) };
  }
  if (T.batchtiretex) {
    return { batchtiretex: S({ map: T.batchtiretex, roughness: .88, metalness: 0 }),
      ...(T.batchcarbon ? { batchcarbon: S({ map: T.batchcarbon, roughness: .5, metalness: .22 }) } : {}),
      ...(T.batchsecondary ? { batchsecondary: S({ map: T.batchsecondary, roughness: .55, metalness: .18 }) } : {}) };
  }
  if (T.porschecarbon) {
    return { carbon: S({ map: T.porschecarbon, roughness: .48, metalness: .25 }),
      porschebadge: S({ map: T.porschecrest, roughness: .38, metalness: .25, polygonOffset: true, polygonOffsetFactor: -2 }),
      porschegrille: S({ color: 0x131416, roughness: .82, metalness: .08 }),
      xtyre: S({ color: 0x303033, roughness: .87, metalness: 0 }),
      xhub: S({ color: 0x24262a, roughness: .42, metalness: .45 }),
      porschedisc: S({ color: 0x85858a, roughness: .48, metalness: .55 }) };
  }
  if (T.svjcarbon) {
    return { carbon: S({ map: T.svjcarbon, roughness: .49, metalness: .3 }),
      svjgrille: S({ color: 0x171719, roughness: .82, metalness: .08 }),
      svjgold: S({ color: 0xd4a843, roughness: .3, metalness: .75 }),
      svjgreen: S({ color: 0x009b43, roughness: .32 }), svjwhite: S({ color: 0xffffff, roughness: .32 }), svjred: S({ color: 0xe51720, roughness: .32 }),
      svjreverse: S({ color: 0xe6e6e6, roughness: .2, metalness: .25 }),
      xtyre: S({ color: 0x343434, roughness: .86, metalness: 0 }),
      svjdisc: S({ color: 0x777777, roughness: .28, metalness: .75 }) };
  }
  if (T.bollicht) {
    const carbon = (metalness, roughness, color = 0xffffff) => S({ map: T.bolcarbon, metalness, roughness, color });
    const grid = (map, normalMap) => S({ map, normalMap, alphaTest: .1, roughness: .48, metalness: .5 });
    const leuchte = () => S({ map: T.bollicht, emissiveMap: T.bollichtem, emissive: 0xffffff, emissiveIntensity: .12, roughness: .28, metalness: .4 });
    return { abz: S({ map: T.bolbadge, normalMap: T.bolbadgen, transparent: true, alphaTest: .03, depthWrite: false, roughness: .28, metalness: .35, polygonOffset: true, polygonOffsetFactor: -4 }),
      carbon: carbon(.2, .5), bolcarbon2: carbon(.25, .48), bolcarbon3: carbon(.65, .34, 0xdedede),
      bolgrille1: grid(T.bolgrille1, T.bolgrille1n), bolgrille2: grid(T.bolgrille2, T.bolgrille2n),
      bolinside: S({ map: T.bolinside, normalMap: T.bolinsiden, alphaTest: .05, roughness: .72 }),
      bolbelt: S({ color: 0x19b72c, roughness: .85 }), bolhead: leuchte(), boltail: leuchte(),
      xtyre: S({ map: T.bolrad, normalMap: T.bolradn, alphaTest: .08, roughness: .72, metalness: .08 }) };
  }
  if (T.m5licht) {
    const badge = map => S({ map, transparent: true, alphaTest: .05, depthWrite: false, roughness: .32, metalness: .38, polygonOffset: true, polygonOffsetFactor: -4 });
    return { leuchte: S({ map: T.m5licht, metalnessMap: T.m5lichtm, metalness: .85, roughness: .29 }),
      m5tail: S({ map: T.m5licht, color: 0xbc1119, emissive: 0xff1010, emissiveMap: T.m5licht, emissiveIntensity: .2, roughness: .25 }),
      abz: badge(T.m5badge), xhub: badge(T.m5hub),
      dach: S({ map: T.m5carbon, normalMap: T.m5carbonn, roughness: .28, metalness: .38 }),
      grille: S({ color: 0x151619, normalMap: T.m5grillen, roughness: .49, metalness: .35 }),
      m5dash: S({ map: T.m5dash, emissiveMap: T.m5dash, emissive: 0xffffff, emissiveIntensity: .4, roughness: .5 }),
      xtyre: S({ map: T.m5rad, normalMap: T.m5radn, roughness: .87, metalness: .05 }),
      m5disc: S({ map: T.m5disc, normalMap: T.m5discn, roughness: .48, metalness: .55 }),
      m5rim2: S({ color: 0x888a90, roughness: .28, metalness: .8 }) };
  }
  return { xlogo: S({ map: T.logo, roughness: .48, metalness: .25 }), xtyre: S({ map: T.tyre, normalMap: T.tyren, roughness: .88, metalness: 0, alphaTest: .1 }), xhub: S({ map: T.tyre, roughness: .35, metalness: .2, alphaTest: .15 }) };
}
// Wie weit die Radmitte außen steht (dort sitzt der Nabendeckel)
function mitteAussen(R) { let m = 0; for (const g of Object.values(R)) { const p = g.attributes.position; for (let i = 0; i < p.count; i++) if (Math.hypot(p.getY(i), p.getZ(i)) < .034 && p.getX(i) > m) m = p.getX(i); } return m + .0015; }
export function ownBody(spec, v, q) {
  const F = files[modellId(spec.id)], O = OWN[spec.id]; if (!F) return null; const l = q > 1 ? 2 : 1, m = { only: 1 }; for (const k in O.parts) m[k] = O.parts[k].includes(v[k] | 0) ? v[k] | 0 : 0;
  const any = Object.keys(O.parts).some(k => m[k]), key = [spec.id, l, ...Object.keys(O.parts).map(k => m[k])].join(); if (built.has(key)) return built.get(key);
  const wide = [0, 0, 1, 1.17, .85][m.kit], B = { ...F, geos: F.G['body' + l], plates: F.G.plates, add: any ? buildBody({ ...spec, ...O.anker, lip: 0, skirt: 0, diff: 0 }, m, 1).geos : {}, trackF: F.trackF + wide * .055, trackR: F.trackR + wide * .07, rad: [F.G['radF' + l], F.G['radR' + l]], nabe: F.nabe ??= [F.G['radF' + l], F.G['radR' + l]].map(mitteAussen), cal: [F.G.cal2.cal, F.G.calR2.cal], logo: F.G.cal2.mlogo };
  if (built.size > 24) { const [k, b] = built.entries().next().value; for (const g of Object.values(b.add)) g.dispose(); built.delete(k); }
  built.set(key, B); return B;
}
