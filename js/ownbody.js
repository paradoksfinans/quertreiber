// Eigene, fertig modellierte Autos (aus einer GLB-Datei mit tests/glbauto.mjs erzeugt): laden, auspacken, Anbauteile ergänzen
import * as THREE from 'three';
import { buildBody } from './carbody.js';

export const RIM_ORIG = 14;                            // Felge "Original": die Räder aus dem Modell
// Anbauteile, die auf diese Karosserien passen, und wo sie sitzen
export const OWN = {
  tiger: { parts: { kit: [0, 2, 3, 4], spoiler: [0, 3, 4, 5, 6, 7, 8, 9], lip: [0, 1, 2, 3, 4, 5], skirt: [0, 1, 2, 3, 4], diff: [0, 3], hood: [0, 2, 4, 5, 6, 7], exhaust: [0, 8], rfl: [0, 3] }, anker: { rsp: null, deck: [4.5, 1.155], top: [[0, .74], [.1, .85], [.5, .96], [1.15, 1.055], [3.6, 1.18], [4.4, 1.165], [4.55, 1.145], [4.699, 1.07]] } },
};
const files = {}, wait = {}, built = new Map();
export const ownReady = id => !!files[id];
export function loadOwn(id) {                          // Promise, scheitert nie: ohne Datei bleibt die gebaute Form
  return wait[id] ??= fetch(new URL(`../own/${id}.bin`, import.meta.url)).then(r => { if (!r.ok) throw Error(r.status); return r.arrayBuffer(); }).then(b => { files[id] = unpack(b); }).catch(e => { console.warn('Eigenes Auto nicht geladen:', id, e.message); delete wait[id]; });
}
function unpack(buf) {
  const n = new DataView(buf).getUint32(0, true), h = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 4, n))), o = 4 + n, G = {};
  const flt = ([at, len], k) => { const s = new Int16Array(buf, o + at, len), f = new Float32Array(len); for (let i = 0; i < len; i++) f[i] = s[i] * k; return new THREE.BufferAttribute(f, 3); };
  for (const g in h.g) { G[g] = {}; for (const k in h.g[g]) { const p = h.g[g][k], e = new THREE.BufferGeometry(); e.setAttribute('position', flt(p.p, h.q / 32767)); e.setAttribute('normal', flt(p.n, 1 / 32767)); e.setIndex(new THREE.BufferAttribute(new (p.i[2] === 4 ? Uint32Array : Uint16Array)(buf, o + p.i[0], p.i[1]), 1)); G[g][k] = e; } }
  G.plates = h.info.plates.map(([x, y, z, w, t, back]) => { const g = new THREE.PlaneGeometry(w, t); if (back) g.rotateY(Math.PI); return g.translate(x, y, z); });
  return { ...h.info, G };
}
// Wie weit die Radmitte außen steht (dort sitzt der Nabendeckel)
function mitteAussen(R) { let m = 0; for (const g of Object.values(R)) { const p = g.attributes.position; for (let i = 0; i < p.count; i++) if (Math.hypot(p.getY(i), p.getZ(i)) < .034 && p.getX(i) > m) m = p.getX(i); } return m + .0015; }
export function ownBody(spec, v, q) {
  const F = files[spec.id], O = OWN[spec.id]; if (!F) return null; const l = q > 1 ? 2 : 1, m = { only: 1 }; for (const k in O.parts) m[k] = O.parts[k].includes(v[k] | 0) ? v[k] | 0 : 0;
  const any = Object.keys(O.parts).some(k => m[k]), key = [spec.id, l, ...Object.keys(O.parts).map(k => m[k])].join(); if (built.has(key)) return built.get(key);
  const wide = [0, 0, 1, 1.17, .85][m.kit], B = { ...F, geos: F.G['body' + l], plates: F.G.plates, add: any ? buildBody({ ...spec, ...O.anker, lip: 0, skirt: 0, diff: 0 }, m, 1).geos : {}, trackF: F.trackF + wide * .055, trackR: F.trackR + wide * .07, rad: [F.G['radF' + l], F.G['radR' + l]], nabe: F.nabe ??= [F.G['radF' + l], F.G['radR' + l]].map(mitteAussen), cal: [F.G.cal2.cal, F.G.calR2.cal] };
  if (built.size > 24) { const [k, b] = built.entries().next().value; for (const g of Object.values(b.add)) g.dispose(); built.delete(k); }
  built.set(key, B); return B;
}
