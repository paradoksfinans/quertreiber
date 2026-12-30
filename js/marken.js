// Embleme und Schriftzüge der Hersteller. Jedes Teil legt sich an die fertige Karosserie an (Messung wie in anbau.js),
// die Bilder kommen aus img/marken.webp (erzeugt von tests/marken/atlas.py).
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { Mesher } from './carbody.js';
import { Haut } from './anbau.js';
import { ATLAS } from './markenatlas.js';

// [Bild, Ansicht, x, y, Breite, Zusatz]. Ansicht: f vorn, r hinten, s Seite (x = Abstand von der vorderen Stoßstange), t Haube (y = Abstand, Zusatz = Länge).
// x ist aus Sicht des Fahrers positiv nach links; hinten steht der Modellname deshalb links bei positivem x.
// Zusatz: 1 = steht flach im Grill statt sich der Fläche anzuschmiegen
const M = {
  kaido86: ['toyota', ['t_toyota', 'f', 0, .54, .15, 1], ['t_toyotab', 'r', .56, .83, .17], ['t_trueno', 'r', -.5, .83, .26], ['t_twincam', 's', 2.45, .44, .5]],
  sylph13: ['nissan', ['nissan', 'f', 0, .56, .085, 1], ['t_silvia', 'r', 0, .74, .28], ['t_nissan', 'r', .52, .64, .15]],
  sylph14: ['nissan', ['nissan', 'f', 0, .66, .08], ['nissan', 'r', 0, .75, .095], ['t_silvia', 'r', -.42, .63, .2]],
  sylph15: ['nissan', ['nissan', 'f', 0, .56, .09], ['nissan', 'r', 0, .85, .085], ['t_silvia', 'r', 0, .74, .26]],
  flip180: ['nissan', ['nissan', 'f', 0, .60, .08], ['t_180', 'r', 0, .715, .19], ['t_nissan', 'r', .5, .845, .14]],
  wankel7: ['mazda', ['mazda', 'f', 0, .53, .1], ['t_rx7', 'r', 0, .645, .18], ['t_mazda', 'r', .5, .755, .13]],
  aquila80: ['toyota', ['toyota', 'f', 0, .57, .115], ['toyota', 'r', 0, .78, .11], ['t_supra', 'r', -.5, .855, .18], ['t_toyota', 'r', .5, .855, .14]],
  aquila90: ['toyota', ['toyota', 'f', 0, .63, .12], ['toyota', 'r', 0, .87, .11], ['t_supra', 'r', 0, .76, .2], ['t_gr', 'r', -.42, .58, .07]],
  horizon34: ['nissan', ['gtr', 'f', 0, .62, .085, 1], ['nissan', 'r', 0, .82, .1], ['gtr', 'r', -.27, .72, .085]],
  titan35: ['nissan', ['gtr', 'f', 0, .565, .095, 1], ['nissan', 'r', 0, .87, .1], ['gtr', 'r', -.31, .75, .085]],
  zenith33: ['nissan', ['nissan', 'f', 0, .66, .11], ['nissan', 'r', 0, .85, .1], ['t_350z', 'r', .4, .8, .15]],
  raijin9: ['mitsu', ['mitsu', 'f', 0, .67, .085, 1], ['mitsu', 'r', 0, .955, .08], ['t_mitsubishi', 'r', .48, .945, .2], ['t_evo', 'r', -.46, .945, .24]],
  boreal: ['subaru', ['subaru', 'f', 0, .66, .13, 1], ['subaru', 'r', 0, .935, .11], ['t_impreza', 'r', .38, .72, .18], ['t_sti', 'r', -.38, .72, .2]],
  kumo: ['honda', ['honda', 'f', 0, .57, .075], ['honda', 'r', 0, .715, .08, 1], ['t_honda', 'r', .6, .632, .13], ['t_nsx', 'r', -.6, .632, .1]],
  mikan: ['mazda', ['mazda', 'f', 0, .58, .1], ['mazda', 'r', 0, .765, .085], ['t_mx5', 'r', .325, .62, .13], ['t_mazda', 'r', -.325, .62, .13]],
  brocken30: ['bmw', ['bmw', 'f', 0, .81, .08], ['m3', 'f', -.24, .7, .1, 1], ['bmw', 'r', 0, .885, .078], ['m3', 'r', -.55, .885, .13]],
  brocken46: ['bmw', ['bmw', 'f', 0, .775, .082], ['bmw', 'r', 0, .905, .08], ['m3', 'r', -.52, .9, .13]],
  brocken82: ['bmw', ['bmw', 'f', 0, .8, .085], ['bmw', 'r', 0, .92, .082], ['m4', 'r', -.52, .95, .13], ['m4', 'f', -.17, .69, .09, 1]],
  brockenm5: ['bmw'],
  brockenx6: ['bmw'],
  brocken8: ['bmw'],                                   // Embleme stecken im Modell, hier nur für die Nabendeckel
  falke4: ['bmw', ['bmw', 'f', 0, .8, .082], ['m4', 'f', -.28, .69, .09, 1], ['bmw', 'r', 0, .9, .082], ['m4', 'r', -.52, .92, .13]],
  hase4: ['vw', ['vw', 'f', 0, .685, .13, 1], ['vw', 'r', 0, .91, .11], ['t_golf', 'r', .39, .8, .12]],
  floh6: ['vw', ['vw', 'f', 0, .665, .12, 1], ['vw', 'r', 0, .9, .11], ['t_polo', 'r', .39, .78, .11]],
  kanzler600: ['stern', ['*', 0], ['stern', 'r', 0, 1.02, .075], ['t_s600', 'r', .45, 1.012, .16]],
  kontor500: ['stern', ['*', 0], ['stern', 'r', 0, .925, .09], ['t_e500', 'r', .5, .92, .17]],
  kontor200: ['stern', ['*', 0], ['stern', 'r', 0, .885, .08], ['t_e200', 'r', .5, .86, .15]],
  twingo: ['renault', ['renault', 'f', 0, .69, .062], ['renault', 'r', 0, .885, .072], ['t_twingo', 'r', -.41, .80, .15], ['d_charme', 't', .47, .34, .24, .30], ['d_genie', 's', 3.04, .80, .20]],
  scenic: ['renault', ['renault', 'f', 0, .775, .1], ['renault', 'r', 0, .915, .095], ['t_scenic', 'r', 0, .79, .26], ['t_bose', 's', 1.26, .845, .075]],
  ce300: ['stern', ['*', 0], ['stern', 'r', 0, .845, .08], ['t_300ce', 'r', .5, .845, .15], ['amg', 'r', -.5, .845, .13], ['amg', 'f', -.30, .20, .09]],
  sternau190: ['stern', ['*', 0], ['stern', 'r', 0, .92, .08], ['t_e190', 'r', .5, .92, .15], ['t_e16', 'r', -.5, .92, .15]],
  sternau63: ['stern', ['stern', 'f', 0, .625, .18, 1], ['amg', 'f', -.29, .665, .1, 1], ['stern', 'r', 0, .83, .085], ['t_c63', 'r', .5, .85, .15], ['amg', 'r', -.5, .85, .14]],
  orkan63: ['stern', ['stern', 'f', 0, .625, .19, 1], ['stern', 'r', 0, .92, .09], ['t_cls', 'r', .5, .92, .18], ['amg', 'r', -.5, .92, .14]],
  hase6: ['vw', ['vw', 'f', 0, .665, .13, 1], ['vw', 'r', 0, .89, .12], ['t_golf', 'r', .45, .763, .12]],
  hase7: ['vw', ['vw', 'f', 0, .66, .13, 1], ['vw', 'r', 0, .885, .12], ['t_golf', 'r', .47, .765, .12], ['t_rline', 'f', -.27, .672, .08, 1]],
  hase: ['vw', ['vw', 'f', 0, .665, .13, 1], ['t_gti', 'f', -.27, .665, .085, 1], ['vw', 'r', 0, .89, .12], ['t_gti', 'r', .47, .76, .09]],
  audir8: ['audi'],
  amggt: ['stern'],
  mclaren570: ['mclaren'],
  elfer992: ['porsche'],
  elfer: ['porsche', ['porsche', 'f', 0, .63, .06], ['t_porscheb', 'r', 0, .715, .42], ['t_gt3rs', 'r', 0, .78, .19], ['t_gt3rsd', 's', 2.3, .34, .8]],
  elferk: ['porsche', ['porsche', 'f', 0, .715, .06], ['t_porscheb', 'r', 0, .603, .44, 1], ['t_carrs', 'r', 0, .74, .24]],
  tiger: ['porsche', ['porsche', 'f', 0, .845, .065], ['t_porsche', 'r', 0, .925, .5], ['t_macan', 'r', 0, .825, .32]],
  quadra: ['audi', ['audi', 'f', 0, .64, .25, 1], ['audi', 'r', 0, .885, .15], ['t_audi', 'r', .53, .88, .13], ['t_quattro', 'r', -.53, .88, .16]],
  elk: ['volvo', ['volvo', 'f', 0, .69, .11, 1], ['t_volvo', 'r', .52, .925, .22], ['t_240', 'r', -.55, .92, .1]],
  bronco69: ['pony', ['pony', 'f', 0, .69, .2, 1], ['pony', 'r', 0, .74, .1, 1], ['t_mustang', 'r', -.45, .915, .2], ['t_boss', 's', 1.42, .72, .2]],
  bronco15: ['pony', ['pony', 'f', 0, .61, .25, 1], ['t_gt', 'r', 0, .795, .1, 1], ['t_50', 's', 1.5, .66, .12]],
  marauder: ['dodge', ['t_srt', 'f', -.3, .69, .13, 1], ['dodge', 'r', 0, .83, .27, 1], ['t_srt', 'r', -.55, .985, .12], ['t_hellcat', 's', 1.55, .76, .2]],
  stinger: ['vette', ['vette', 'f', 0, .56, .12], ['vette', 'r', 0, .84, .12], ['t_corvette', 'r', 0, .72, .34]],
  rosso40: ['ferrari', ['ferrari', 'f', 0, .52, .045], ['t_ferrari', 'r', 0, .865, .2], ['t_f40', 'r', -.6, .865, .12]],
  tauro: ['lambo', ['lambo', 'f', 0, .52, .06], ['t_lambo', 'r', 0, .85, .3]],
  velox: ['mclaren', ['mclaren', 'f', 0, .53, .15], ['mclaren', 'r', 0, .65, .24, 1], ['t_720', 'r', -.42, .8, .14]],
  packesel: ['toyota', ['t_toyota', 'f', 0, .735, .3, 1], ['t_hiluxb', 'r', 0, .83, .62], ['t_hilux', 'r', -.44, .625, .15]],
  kobold: ['vw', ['vw', 'f', 0, .71, .17, 1], ['vw', 'r', 0, .97, .14, 1], ['t_multivan', 'r', .45, .85, .2], ['t_vr6', 'r', -.45, .85, .1]],
};
export const MARKEN = M;

let mat; export const markenMat = () => mat ??= (() => {
  const t = new THREE.TextureLoader().load(new URL('../img/marken.webp', import.meta.url).href); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  return new THREE.MeshStandardMaterial({ map: t, emissiveMap: t, emissive: 0xffffff, emissiveIntensity: .16, transparent: true, alphaTest: .02, depthWrite: false, roughness: .22, metalness: .35, polygonOffset: true, polygonOffsetFactor: -5, polygonOffsetUnits: -5 });
})();
const uv = (n, u, v) => { const [x, y, w, h] = ATLAS.t[n]; return [(x + u * w) / ATLAS.w, 1 - (y + (1 - v) * h) / ATLAS.h]; }, seite = n => ATLAS.t[n][3] / ATLAS.t[n][2];

/** Alle Embleme eines Autos als ein Netz (null = keine) und dazu der stehende Stern. B = fertige Karosserie, dient als Zwischenspeicher */
export function marken(S, B, q = 1) {
  if (B.marken !== undefined) return B.marken; const L = M[S.id]; if (!L) return B.marken = null;
  B.haut ??= new Haut([...Object.entries(B.geos), ...Object.entries(B.add || {})]);
  const H = B.haut, G = new Mesher(), hoch = S.len / 2;
  for (const [n, view, x, y, w0, flach] of L.slice(1)) {
    if (n === '*') { G.geo('stern', stern(), new THREE.Matrix4().setPosition(...sternOrt(H, hoch, S.stern))); continue; }
    const w = w0 * (view === 'r' && Math.abs(x) > .2 ? 1.2 : 1), h = w * seite(n), sg = view === 'r' ? -1 : 1, nu = flach ? 1 : q > 1 ? 12 : 6, nv = flach ? 1 : n[0] === 'd' && n[1] === '_' ? 14 : 3;
    if (view === 's') {
      for (const e of [1, -1]) { const P = [], N = []; for (let i = 0; i <= nu; i++) { const r = [], m = []; for (let j = 0; j <= nv; j++) { const z = hoch - x + (i / nu - .5) * w, Y = y + (j / nv - .5) * h, t = H.hit('s', z + 1e-4, Y, S.wid / 2 + .15); r.push([((t?.d ?? S.wid / 2) + .003) * e, Y, z]); m.push(t ? [t.n[0] * e, t.n[1], t.n[2]] : [e, 0, 0]); } P.push(r); N.push(m); } G.grid('m', P, [e, 0, 0], false, (u, v) => uv(n, e > 0 ? 1 - u : u, v), N); }
      continue;
    }
    if (view === 't') { const P = [], N = []; for (let i = 0; i <= 10; i++) { const r = [], m = []; for (let j = 0; j <= 12; j++) { const X = x + (i / 10 - .5) * w0, z = hoch - y - (j / 12 - .5) * flach, t = H.hit('t', X + 1e-4, z + 1e-4), l = t ? Math.hypot(...t.n) || 1 : 1; r.push([X, (t?.d ?? 0) + .004, z]); m.push(t ? t.n.map(v => v / l) : [0, 1, 0]); } P.push(r); N.push(m); } G.grid('m', P, [0, 1, 0], false, (u, v) => uv(n, u, v), N); continue; }
    const at = (a, b) => H.hit(view, a + 1e-4, b + 1e-4), c = at(x, y) || at(x, y + .02) || at(x, y - .02); if (!c) { console.warn('Emblem ohne Fläche:', S.id, n); continue; }
    if (flach) {
      let d = -9, u0 = 0, o0 = 0; for (let i = 0; i <= 6; i++) for (let j = 0; j <= 4; j++) { const t = at(x + (i / 6 - .5) * w, y + (j / 4 - .5) * h); if (t && t.d > d) d = t.d; } for (const s of [-.5, .5]) { const t = at(x, y + s * h); if (t) s < 0 ? u0 = t.d : o0 = t.d; }
      const k = u0 && o0 ? Math.max(-.25, Math.min(.25, (u0 - o0) / h)) : 0, P = [0, 1].map(i => [0, 1].map(j => [x + (i - .5) * w * sg, y + (j - .5) * h, (d + .008 - Math.abs(k) * h / 2 - k * (j - .5) * h) * sg]));
      G.grid('m', P, [0, 0, sg], false, (u, v) => uv(n, u, v), P.map(r => r.map(() => [0, 0, sg]))); continue;
    }
    const kx = Math.max(.6, Math.abs(c.n[2]) / Math.hypot(c.n[0], c.n[2])), ky = Math.max(.3, Math.abs(c.n[2]) / Math.hypot(c.n[1], c.n[2])), P = [], N = [];   // auf schrägen Flächen nicht in die Länge ziehen
    for (let i = 0; i <= nu; i++) { const r = [], m = []; for (let j = 0; j <= nv; j++) { const a = x + (i / nu - .5) * w * kx * sg, b = y + (j / nv - .5) * h * ky, t = at(a, b) || c, l = Math.hypot(...t.n) || 1, nn = t.n.map(v => v / l); r.push([a + nn[0] * .0035, b + nn[1] * .0035, t.d * sg + nn[2] * .0035]); m.push(nn); } P.push(r); N.push(m); }
    G.grid('m', P, [0, 0, sg], false, (u, v) => uv(n, u, v), N);
  }
  const g = G.build(); return B.marken = { flach: g.m || null, stern: g.stern || null };
}
// Stehender Mercedes-Stern vorn auf der Haube
let sternG; const stern = () => sternG ??= (() => {
  const R = .036, T = [new THREE.TorusGeometry(R, .0032, 8, 32), new THREE.CylinderGeometry(.006, .011, .016, 12).translate(0, -R - .006, 0)];
  for (let i = 0; i < 3; i++) T.push(new THREE.ConeGeometry(.0085, R, 4).translate(0, R / 2, 0).scale(1, 1, .6).rotateZ(i * 2.0944));
  return mergeGeometries(T.map(g => g.index ? g.toNonIndexed() : g)); })();
function sternOrt(H, hoch, s0) { if (s0) { const t = H.hit('t', .046, hoch - s0 + 1e-4); if (t) return [0, t.d + .046, hoch - s0]; } for (let s = .04; s < .7; s += .02) { const t = H.hit('t', .046, hoch - s + 1e-4); if (t && t.d > .75 && t.n[1] / (Math.hypot(...t.n) || 1) > .93) return [0, t.d + .048, hoch - s - .03]; } return [0, .95, hoch - .3]; }

// Nabendeckel, passend zur Radeinheit (Reifen außen = 1)
const capG = {}; export function nabe(id, x, r) {
  const L = M[id]; if (!L) return null; const n = 'c_' + L[0], k = [n, x, r].join();
  return capG[k] ??= (() => { const g = new THREE.CircleGeometry(r, 24), U = g.attributes.uv; for (let i = 0; i < U.count; i++) U.setXY(i, ...uv(n, U.getX(i), U.getY(i))); return g.rotateY(Math.PI / 2).translate(x, 0, 0); })();
}
