// Verkehr: einfache Fahrzeuge auf festen Spuren, zwei Draw-Calls pro Auto
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { CARS, byId } from './cars.js';
import { CarModel, stockVis } from './carmodel.js';
import { CITY, BASE } from './map.js';
import { patch } from './world.js';
const KIND = ['hase', 'elk', 'packesel', 'kobold', 'brocken30', 'sternau190', 'mikan', 'boreal'], COL = [0xd8d8d6, 0x17181b, 0x6d737a, 0x7d1c1c, 0x1d3557, 0xb9b3a2, 0x2f4a3a, 0xc9a227, 0x3c3f44];
const VC = { trim: [.01, 0], gloss: [.006, 0], glass: [.012, 0], chrome: [.5, 0], lens: [.6, 0], lensd: [.03, 0], grille: [.01, 0], seam: [.004, 0], carbon: [.02, 0], tyre: [.008, 0], rim: [.4, 0], roof: [.01, 0], disc: [.2, 0] };
const cache = {};
export function fernGeo(id) {
  return cache[id] ??= (() => {
    const m = new CarModel(byId[id], stockVis(byId[id]), 0), P = [], R = []; m.updateMatrixWorld(true);
    m.traverse(o => { if (!o.isMesh || o === m.blob) return; const g = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone(); g.applyMatrix4(o.matrixWorld); for (const k of Object.keys(g.attributes)) if (!['position', 'normal'].includes(k)) g.deleteAttribute(k); if (o.material === m.mPaint) { P.push(g); return; } const key = Object.keys(VC).find(k => m.constructor && o.material === shared(m, k)), n = g.attributes.position.count, c = new Float32Array(n * 4); let v = VC[key] ? [VC[key][0], VC[key][0], VC[key][0] * 1.05, 0] : [.1, .1, .1, 0]; if (o.material === m.mTail) v = [.5, .01, .01, 1]; if (o.material === m.mLed) v = [.9, .88, .8, 2]; if (o.material === m.mPlate) v = [.7, .7, .7, 0]; if (key === 'amber') v = [.6, .2, .02, 0]; for (let i = 0; i < n; i++) c.set(v, i * 4); g.setAttribute('aC', new THREE.BufferAttribute(c, 4)); R.push(g); });
    return { p: mergeGeometries(P), r: mergeGeometries(R) };
  })();
}
import { sharedMats } from './carmodel.js';
const shared = (m, k) => sharedMats()[k];
export class Traffic {
  constructor(scene, map, n) { this.map = map; this.scene = scene; this.cars = []; this.base = n; this.rest = patch(new THREE.MeshStandardMaterial({ roughness: .3, metalness: .2 }), { vs: 'attribute vec4 aC; varying vec4 vC;', vb: 'vC=aC;', fs: 'varying vec4 vC;', col: 'diffuseColor.rgb=vC.rgb; if(vC.a>1.5) emi=vC.rgb*(.1+uNight*5.); else if(vC.a>.5) emi=vC.rgb*(.05+uNight*2.4);' }, 'traf'); this.set(n); }
  set(n) { this.base = n; this.menge(n); while (this.cars.length > n) this.scene.remove(this.cars.pop().o); }
  // Auf der Insel ist mehr los. Überzählige Wagen verschwinden erst, wenn sie weit weg sind
  menge(n, pl) { if (pl) for (let i = this.cars.length - 1; i >= 0 && this.cars.length > n; i--) { const c = this.cars[i]; if (c.off || Math.hypot(c.x - pl.x, c.z - pl.z) > 330) { this.scene.remove(c.o); this.cars.splice(i, 1); } } while (this.cars.length < n) { const i = this.cars.length, id = KIND[i % KIND.length], G = fernGeo(id), o = new THREE.Group(), pm = new THREE.MeshStandardMaterial({ color: COL[(i * 5 + (Math.random() * 3 | 0)) % COL.length], roughness: .28, metalness: .35, side: 2 }), a = new THREE.Mesh(G.p, pm), b = new THREE.Mesh(G.r, this.rest); a.castShadow = true; o.add(a, b); this.scene.add(o); this.cars.push({ o, spec: byId[id], x: 1e5, z: 0, y: 0, yaw: 0, v: 0, L: byId[id].len, W: byId[id].wid / 2, k: 0, vx: 0, vz: 0, r: 0, off: 1 }); } }
  // Insel: Verkehr nur auf Autobahn, Brücke und Zubringern, die Driftstrecken bleiben frei. Gesucht wird gleich in Sichtweite des Spielers
  spawnIsle(c, pl, first) {
    const M = this.map, hot = this.only?.n ? this.only : null, L = hot ? [M.road(hot.n)] : M.roads.filter(r => r.isle && (r.type === 4 || r.type === 0)), fx = Math.sin(pl.yaw), fz = Math.cos(pl.yaw), quick = pl.speed > 25;
    for (let t = 0; t < 14; t++) {
      const r = L[Math.random() * L.length | 0], hw = r.type === 4; let s0 = 0, b = 1e18; for (let i = 0; i < r.S.length; i += 20) { const s = r.S[i], d = (s.x - pl.x) ** 2 + (s.z - pl.z) ** 2; if (d < b) { b = d; s0 = s.s; } } if (b > 490000) continue;
      const q = M.at(r, s0), along = Math.sign(q.tx * fx + q.tz * fz) || 1, own = Math.random() < (hw ? .78 : .5), d = own ? along : -along, min = first ? 60 : 190, off = min + Math.random() * ((hw ? 600 : 380) - min); let s = s0 + along * (own && (quick || hot) || Math.random() < .6 ? off : -off); if (r.closed) s = (s % r.len + r.len) % r.len; else if (s < 5 || s > r.len - 5) continue;
      c.P = { r, d, len: r.len, lat: r.hw * (hw ? [.2, .5, .8][Math.random() * 3 | 0] : .5) }; c.s = d > 0 ? s : r.len - s; this.pos(c); const D = Math.hypot(c.x - pl.x, c.z - pl.z); if (D < (first ? 45 : 165) || D > 640 || this.cars.some(o => o !== c && !o.off && Math.hypot(o.x - c.x, o.z - c.z) < 13)) continue;
      c.vt = hw ? [30, 26, 21][Math.round((c.P.lat / r.hw - .2) / .3)] + Math.random() * 2 - 1 : 14; c.v = c.vt; c.k = 0; c.off = 0; c.pa = undefined; c.o.visible = true; return;
    } c.off = 1; c.o.visible = false; c.x = 1e5;
  }
  spawn(c, px, pz, first, pyaw = 0) {
    for (let t = 0; t < 12; t++) {
      const only = this.only, hot = only?.n ? only : null, city = only?.city || !hot && Math.random() < .55; let P; if (city) { const ax = Math.random() < .5, n = ax ? CITY.nx : CITY.nz, i = Math.random() * (n + 1) | 0, d = Math.random() < .5 ? 1 : -1; P = { ax, i, d, len: (ax ? CITY.nz : CITY.nx) * 120, lat: 3.9 * 1.0 * (Math.random() < .5 ? .5 : 1.45) }; } else { const L = hot ? [this.map.road(hot.n)] : this.map.roads.filter(r => !r.isle && r.type !== 3 && r.len > 400), r = L[Math.random() * L.length | 0], d = Math.random() < (hot ? hot.d > 0 ? .75 : .25 : .5) ? 1 : -1; P = { r, d, len: r.len, lat: r.type === 4 ? r.hw * [.2, .5, .8][Math.random() * 3 | 0] : r.hw * (r.type === 1 ? (Math.random() < .5 ? .26 : .74) : .5) }; }
      c.P = P; c.s = Math.random() * P.len; this.pos(c); const D = Math.hypot(c.x - px, c.z - pz); if (D > (first ? 60 : 170) && D < (P.r?.type === 4 ? 520 : 360) && (!hot || P.d !== hot.d || Math.sin(pyaw) * (c.x - px) + Math.cos(pyaw) * (c.z - pz) > 0)) { c.vt = P.r ? (P.r.type === 4 ? [36, 31, 25][Math.round((P.lat / P.r.hw - .2) / .3)] : P.r.type === 1 ? 19 : 13) : 11 + Math.random() * 3; c.v = c.vt; c.k = 0; c.off = 0; c.pa = undefined; c.o.visible = true; return; }
    } c.off = 1; c.o.visible = false; c.x = 1e5;
  }
  pos(c) { const P = c.P, s = P.d > 0 ? c.s : P.len - c.s; if (P.r) { const q = this.map.at(P.r, s, P.d * P.lat); c.x = q.x; c.z = q.z; c.y = q.y + .03; c.yaw = q.yaw + (P.d < 0 ? Math.PI : 0); } else { const L = P.lat * P.d; if (P.ax) { c.x = CITY.x0 + P.i * 120 - L; c.z = CITY.z0 + s; c.yaw = P.d > 0 ? 0 : Math.PI; } else { c.x = CITY.x0 + s; c.z = CITY.z0 + P.i * 120 + L; c.yaw = P.d > 0 ? Math.PI / 2 : -Math.PI / 2; } c.y = BASE; } }
  update(dt, pl, on) {
    const isle = pl.z > 1200, n = isle ? Math.round(this.base * 1.75) : this.base; if (on && this.cars.length !== n) this.menge(n, pl);
    for (const c of this.cars) {
      if (!on) { c.o.visible = false; c.x = 1e5; c.off = 1; continue; } const D = Math.hypot(c.x - pl.x, c.z - pl.z); if (isle && !c.off && c.P?.r?.type === 4 && D > 110 && pl.speed > c.v + 8 && (c.x - pl.x) * pl.vx + (c.z - pl.z) * pl.vz < 0) c.off = 2;   // Überholte Wagen kommen vorn wieder dazu
      if (c.off || D > (isle ? 700 : c.P?.r?.type === 4 ? 560 : 400)) { if (Math.random() < .08 || c.off === 1 && this.cold) isle ? this.spawnIsle(c, pl, this.cold) : this.spawn(c, pl.x, pl.z, this.cold, pl.yaw); if (c.off) continue; }
      if (!(c.k > 0)) c.kt = 0; else if ((c.kt = (c.kt || 0) + dt) > 4 && pl.speed < 5 && D < 14) { c.off = 1; c.o.visible = false; c.x = 1e5; continue; }   // Unfallwagen, die den Spieler einklemmen, verschwinden
      if (c.k > 0) { c.k -= dt; const f = Math.exp(-dt * 1.3); c.vx *= f; c.vz *= f; c.r *= f; c.x += c.vx * dt; c.z += c.vz * dt; c.yaw += c.r * dt; c.y = this.map.height(c.x, c.z); if (c.k <= 0) { if (D > 70) c.off = 1; else c.k = 1; } }
      else { let vt = c.vt; const f = [Math.sin(c.yaw), Math.cos(c.yaw)], ck = (x, z) => { const dx = x - c.x, dz = z - c.z, a = dx * f[0] + dz * f[1], l = Math.abs(dx * f[1] - dz * f[0]); if (a > 0 && a < 7 + c.v * 1.1 && l < 2.1) vt = Math.min(vt, Math.max(0, (a - 6.5) * .9)); }; ck(pl.x, pl.z); for (const o of this.cars) if (o !== c && !o.off) ck(o.x, o.z); c.v += Math.max(-9 * dt, Math.min(3 * dt, vt - c.v)); c.s += c.v * dt; if (c.s > c.P.len) { if (c.P.r?.closed) c.s -= c.P.len; else { c.off = 1; c.o.visible = false; continue; } } this.pos(c); c.vx = f[0] * c.v; c.vz = f[1] * c.v; }
      c.o.position.set(c.x, c.y, c.z); c.o.rotation.y = c.yaw;
    } this.cold = 0;
  }
}
