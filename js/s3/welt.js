// Ein Abschnitt der Story-3-Welt: Gelände, Straße, Bäume, Häuser, Kollision. weg() gibt alles wieder frei
import * as THREE from 'three';
import { fbm, noise, rng } from '../map.js';
import { patch } from '../world.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { Strecke } from './strecke.js';
import { ZUSTAND } from './modelle.js';
const cl = (x, a, b) => x < a ? a : x > b ? b : x, le = (a, b, t) => a + (b - a) * t, ss = (a, b, x) => { const t = cl((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); }, ZELLE = 12;
export class Abschnitt {
  constructor(gfx, def, haus) {
    this.def = def; this.R = def.groesse / 2; this.root = new THREE.Group(); this.scene = gfx.scene; this.hin = new Map(); this.eigen = []; const s = def.saat;
    this.roh = (x, z) => { const r = Math.hypot(x, z) / this.R; return 20 + (fbm(x / 170 + s, z / 170 + s * 2) - .5) * def.huegel + (fbm(x / 34 + s, z / 34, 3) - .5) * def.huegel * .12 + ss(.72, 1.25, r) * def.huegel * (.9 + 1.5 * noise(x / 90 + 7, z / 90 + s)); };
    this.str = new Strecke(def.strasse, this.roh); this.plaetze = def.haeuser.map(([id, x, z, grad, zu]) => ({ id, x, z, r: grad * Math.PI / 180, start: zu, y: 0 })); for (const h of this.plaetze) { const q = this.str.nah(h.x, h.z); h.y = q ? le(this.roh(h.x, h.z), q.y, ss(40, 10, q.d)) : this.roh(h.x, h.z); }
    this.gelaende(); this.strasse(); this.haeuser(haus); this.pflanzen(); this.tor(); this.scene.add(this.root);
  }
  // Höhe des Bodens: natürlich, zur Straße und zu den Hausplätzen hin eingeebnet
  hoehe(x, z, q = this.str.nah(x, z)) {
    let h = this.roh(x, z); for (const p of this.plaetze) { const d = Math.hypot(x - p.x, z - p.z); if (d < 23) h = le(h, p.y, ss(23, 12, d)); } if (q) h = le(h, q.y, ss(20, this.str.hb + 1.2, q.d)); return h;
  }
  // Höhe dessen, was man sieht: Dreiecke des Geländenetzes, darüber das Straßenband. So schweben oder versinken Füße und Räder nicht
  sicht(x, z, q = this.str.nah(x, z)) {
    const N = this.gitter, m = N.m, u = cl((x + N.G) / N.st, 0, m - 1.001), v = cl((z + N.G) / N.st, 0, m - 1.001), i = u | 0, j = v | 0, a = u - i, b = v - j, H = N.H, k = j * m + i; const h = a + b < 1 ? H[k] + (H[k + 1] - H[k]) * a + (H[k + m] - H[k]) * b : H[k + m + 1] + (H[k + m] - H[k + m + 1]) * (1 - a) + (H[k + 1] - H[k + m + 1]) * (1 - b);
    const w = this.str.hb + .25; return q && q.d < w + 2.35 ? Math.max(h, q.y + .015 - (q.d > w ? (q.d - w) * .219 : 0)) : h;
  }
  // Wie sicht, dazu niedrige Stufen (bis 35 cm), auf die man hinaufgehen kann
  tritt(x, z) { let h = this.sicht(x, z); for (const o of this.hin.get(Math.floor(x / ZELLE) + ':' + Math.floor(z / ZELLE)) || []) { if (o.rad || o.h >= .35) continue; const dx = x - o.x, dz = z - o.z; if (Math.abs(dx * o.c - dz * o.s) < o.hx && Math.abs(dx * o.s + dz * o.c) < o.hz) h = Math.max(h, o.y + o.h); } return h; }
  boden(x, z) { const q = this.str.nah(x, z), h = this.sicht(x, z, q), e = .8, off = !q || q.d > this.str.hb + .4 ? 1 : 0; return { h, gx: (this.sicht(x + e, z) - this.sicht(x - e, z)) / (2 * e), gz: (this.sicht(x, z + e) - this.sicht(x, z - e)) / (2 * e), off, grip: off ? .66 : 1, road: q }; }
  netz(g, m, o = {}) { const n = new THREE.Mesh(g, m); n.receiveShadow = true; Object.assign(n, o); n.matrixAutoUpdate = false; n.updateMatrix(); this.eigen.push(g, m); this.root.add(n); return n; }
  gelaende() {
    const D = this.def, G = this.R * 1.5, T = 6, n = 28, c1 = new THREE.Color('#' + D.boden[0][0]), c2 = new THREE.Color('#' + D.boden[1][0]), f = new THREE.Color('#' + D.fels), c = new THREE.Color();
    const m = patch(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .96 }), { col: 'float n1=nz(vWp.xz*.6).r,n2=nz(vWp.xz*.047).g,n3=nz(vWp.xz*2.7).b; diffuseColor.rgb*=.62+.36*n1+.3*n2+.22*n3;' }, 's3boden'), w = 2 * G / T, st = w / n, m1 = T * n + 1; this.gitter = { G, st, m: m1, H: new Float32Array(m1 * m1) };
    for (let a = 0; a < T; a++) for (let b = 0; b < T; b++) {                                   // Kacheln, damit Unsichtbares wegfällt
      const x0 = -G + a * w, z0 = -G + b * w, P = [], C = [], N = [], I = []; for (let j = 0; j <= n; j++) for (let i = 0; i <= n; i++) {
        const x = x0 + i * st, z = z0 + j * st, q = this.str.nah(x, z), h = this.hoehe(x, z, q) - (q ? .55 * ss(this.str.hb + 4.2, this.str.hb + .8, q.d) : 0), e = 1.5, gx = (this.hoehe(x + e, z) - this.hoehe(x - e, z)) / 3, gz = (this.hoehe(x, z + e) - this.hoehe(x, z - e)) / 3, l = Math.hypot(gx, 1, gz); this.gitter.H[(b * n + j) * m1 + a * n + i] = h; P.push(x, h, z); N.push(-gx / l, 1 / l, -gz / l);
        c.copy(c1).lerp(c2, ss(.3, .7, fbm(x / 26 + 3, z / 26, 3))).lerp(f, ss(.42, .8, Math.hypot(gx, gz))); C.push(c.r, c.g, c.b); if (i < n && j < n) { const k = j * (n + 1) + i; I.push(k, k + n + 1, k + 1, k + 1, k + n + 1, k + n + 2); } }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.setIndex(I); this.netz(g, m, { rang: 2 });
    }
  }
  strasse() {
    const S = this.str, Q = [-S.hb - 2.6, -S.hb - .25, -S.hb, 0, S.hb, S.hb + .25, S.hb + 2.6], P = [], U = [], I = [], k = Q.length; S.P.forEach((p, i) => { Q.forEach((q, j) => { P.push(p.x - p.tz * q, p.y + (j && j < k - 1 ? .015 : -.5), p.z + p.tx * q); U.push(q, p.s); }); if (i) for (let j = 0; j < k - 1; j++) { const a = (i - 1) * k + j, b = i * k + j; I.push(a, a + 1, b, a + 1, b + 1, b); } });
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setIndex(I); g.computeVertexNormals(); if (g.attributes.normal.getY(3) < 0) { g.setIndex(I.map((_, i) => I[i - i % 3 + [0, 2, 1][i % 3]])); g.computeVertexNormals(); }
    this.netz(g, patch(new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: .9 }), { vs: 'varying vec2 vS;', vb: 'vS=uv;', fs: 'varying vec2 vS;', col: `float a=nz(vWp.xz*.7).r,b=nz(vWp.xz*.05).g,d=nz(vWp.xz*3.1).b; float rand=abs(vS.x)-${S.hb.toFixed(2)}; vec3 asp=vec3(.085,.083,.08)*(.72+.35*a+.3*b+.2*d); vec3 kies=vec3(.3,.26,.2)*(.55+.5*d+.3*a); diffuseColor.rgb=mix(asp,kies,smoothstep(-.12,.2,rand+.35*(a-.5))); float li=aaS(abs(abs(vS.x)-${(S.hb - .35).toFixed(2)})-.06)*.55; li=max(li,aaS(abs(vS.x)-.06)*step(fract(vS.y/9.),.45)*.6); diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.55,.53,.48),li*(.5+.5*a)); rgh=.95-.12*b;` }, 's3strasse' + S.hb), { rang: 1 });
  }
  wand(o) { const r = Math.hypot(o.hx ?? o.rad, o.hz ?? 0) + 3; for (let i = Math.floor((o.x - r) / ZELLE); i <= Math.floor((o.x + r) / ZELLE); i++) for (let j = Math.floor((o.z - r) / ZELLE); j <= Math.floor((o.z + r) / ZELLE); j++) { const k = i + ':' + j; (this.hin.get(k) || this.hin.set(k, []).get(k)).push(o); } }
  // Kreis (x, z, r) gegen alles Feste: liefert [Normale x, Normale z, Eindringtiefe]
  *stoss(x, z, r, y) {
    for (const o of this.hin.get(Math.floor(x / ZELLE) + ':' + Math.floor(z / ZELLE)) || []) {
      if (o.h < .35 || y > o.y + o.h) continue; const dx = x - o.x, dz = z - o.z; if (o.rad) { const l = Math.hypot(dx, dz) || 1e-4, p = o.rad + r - l; if (p > 0) yield [dx / l, dz / l, p]; continue; }
      const u = dx * o.c - dz * o.s, v = dx * o.s + dz * o.c, cu = cl(u, -o.hx, o.hx), cv = cl(v, -o.hz, o.hz); let nu = u - cu, nv = v - cv, l = Math.hypot(nu, nv), p; if (l > 1e-5) { p = r - l; nu /= l; nv /= l; } else { const a = o.hx - Math.abs(u), b = o.hz - Math.abs(v); a < b ? (nu = Math.sign(u) || 1, nv = 0, p = a + r) : (nu = 0, nv = Math.sign(v) || 1, p = b + r); } if (p > 0) yield [nu * o.c + nv * o.s, -nu * o.s + nv * o.c, p];
    }
  }
  haeuser(H) {
    this.haus = H; const L = this.plaetze, M = new THREE.Matrix4(), q = new THREE.Quaternion(), hoch = new THREE.Vector3(0, 1, 0), eins = new THREE.Vector3(1, 1, 1); L.forEach(h => { h.m = new THREE.Matrix4().compose(new THREE.Vector3(h.x, h.y, h.z), q.setFromAxisAngle(hoch, h.r), eins); const c = Math.cos(h.r), s = Math.sin(h.r); for (const [x, z, b, t, hh, d] of H.form.kasten) { const r = h.r + (d || 0); this.wand({ x: h.x + c * x + s * z, z: h.z - s * x + c * z, hx: b / 2, hz: t / 2, c: Math.cos(r), s: Math.sin(r), h: hh, y: h.y }); } const [tx, tz] = H.form.tuer; h.tuer = { x: h.x + c * tx + s * tz, z: h.z - s * tx + c * tz, yaw: h.r + Math.PI }; });
    this.inst = []; for (const n in H.teile) for (const m of H.teile[n]) { const k = new THREE.InstancedMesh(m.geometry, m.material, L.length); k.castShadow = k.receiveShadow = true; k.frustumCulled = false; k.rang = 0; L.forEach((h, i) => k.setMatrixAt(i, M.multiplyMatrices(h.m, m.matrixWorld))); this.root.add(k); this.inst.push({ n, k, welt: m.matrixWorld }); }
  }
  // Zustand der Häuser anzeigen; stand = { Hausname: Zustand } aus dem Spielstand
  zeige(stand) { const M = new THREE.Matrix4(), null0 = new THREE.Matrix4().makeScale(0, 0, 0); for (const { n, k, welt } of this.inst) { this.plaetze.forEach((h, i) => k.setMatrixAt(i, n === 'basis' || (stand[h.id] || h.start) === n ? M.multiplyMatrices(h.m, welt) : null0)); k.instanceMatrix.needsUpdate = true; } }
  zustand(h, stand) { return stand[h.id] || h.start; }
  weiter(z) { return ZUSTAND[(ZUSTAND.indexOf(z) + 1) % 3]; }
  pflanzen() {
    const D = this.def, z = rng(D.saat), farb = (g, f) => { const c = new THREE.Color(f), n = g.attributes.position.count, A = new Float32Array(n * 3), P = g.attributes.position; for (let i = 0; i < n; i++) { const k = .78 + .3 * noise(P.getX(i) * 3 + 9, P.getY(i) * 3) + .06 * P.getY(i) / 5; A[i * 3] = c.r * k; A[i * 3 + 1] = c.g * k; A[i * 3 + 2] = c.b * k; } g.setAttribute('color', new THREE.BufferAttribute(A, 3)); g.deleteAttribute('uv'); return g.index ? g.toNonIndexed() : g; };
    const stamm = (h, r) => farb(new THREE.CylinderGeometry(r * .6, r, h, 6).translate(0, h / 2, 0), 0x4d3a2a), G = D.baum === 'kiefer' ? [stamm(2, .2), ...[[1.5, 2.1, 2.6], [2.9, 1.65, 2.4], [4.2, 1.15, 2.2], [5.4, .65, 1.6]].map(([y, r, h], i) => farb(new THREE.ConeGeometry(r, h, 8).rotateY(i).translate(0, y + h / 2 - .4, 0), 0x2c4426))] : [stamm(2.4, .22), ...[[0, 3.6, 0, 1.6], [.9, 3.1, .4, 1.1], [-.8, 3.2, .5, 1.15], [.1, 3, -.9, 1.1]].map(([x, y, zz, r]) => { const g = new THREE.IcosahedronGeometry(r, 1), P = g.attributes.position; for (let i = 0; i < P.count; i++) { const k = .86 + .3 * noise(P.getX(i) * 2.1 + x * 5 + 20, P.getY(i) * 2.1 + P.getZ(i) * 2.7 + 20); P.setXYZ(i, P.getX(i) * k + x, P.getY(i) * k * .88 + y, P.getZ(i) * k + zz); } g.computeVertexNormals(); return farb(g, 0x66753a); })];
    const g = mergeGeometries(G); G.forEach(x => x.dispose()); const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .95 }), O = []; for (let t = 0; O.length < D.baeume && t < 9000; t++) { const x = (z() * 2 - 1) * this.R * 1.3, y = (z() * 2 - 1) * this.R * 1.3, q = this.str.nah(x, y); if (q && q.d < this.str.hb + 5 || this.plaetze.some(p => Math.hypot(p.x - x, p.z - y) < 14) || fbm(x / 60 + 40, y / 60) < .46 || [D.start, D.auto, D.tor].some(p => Math.hypot(p[0] - x, p[1] - y) < 9)) continue; O.push([x, y, .75 + z() * .7, z() * 6.3]); }
    const K = new Map(); for (const o of O) { const k = Math.floor(o[0] / 130) + ':' + Math.floor(o[1] / 130); (K.get(k) || K.set(k, []).get(k)).push(o); } const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), V = new THREE.Vector3(0, 1, 0); for (const L of K.values()) { const im = new THREE.InstancedMesh(g, m, L.length); L.forEach(([x, y, s, r], i) => { im.setMatrixAt(i, M.compose(new THREE.Vector3(x, this.sicht(x, y) - .1, y), Q.setFromAxisAngle(V, r), new THREE.Vector3(s, s, s))); this.wand({ x, z: y, rad: .28 * s, h: 5, y: this.sicht(x, y) }); }); im.castShadow = im.receiveShadow = true; im.computeBoundingSphere(); im.rang = 1; this.root.add(im); this.inst2 = [...this.inst2 || [], im]; } this.eigen.push(g, m);
  }
  tor() { const [x, z] = this.def.tor, q = this.str.nah(x, z), p = this.str.bei(q.s); this.torP = p; const m = new THREE.MeshBasicMaterial({ color: new THREE.Color(2.4, .75, .2), transparent: true, opacity: .3, side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending }), g = new THREE.CylinderGeometry(2.6, 2.6, 5, 24, 1, true); this.torM = this.netz(g, m, { receiveShadow: false }); this.torM.position.set(p.x, p.y + 2.5, p.z); this.torM.updateMatrix(); }
  weg() { this.root.removeFromParent(); for (const { k } of this.inst) k.dispose(); for (const k of this.inst2 || []) k.dispose(); for (const e of new Set(this.eigen)) e.dispose(); this.hin.clear(); this.root.clear(); }
}
