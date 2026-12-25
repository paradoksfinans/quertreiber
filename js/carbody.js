// Prozedurale Karosserie: Längs-Stationen x Querschnitt, dazu projizierte Details.
// Achsen im Auto: x = seitlich, y = hoch, z = nach vorn. "s" = Abstand von der vorderen Stoßstange.
import * as THREE from 'three';

export function pchip(p) {               // monotone kubische Kurve durch [x,y]-Punkte
  const n = p.length, d = [], m = [];
  for (let i = 0; i < n - 1; i++) d[i] = (p[i + 1][1] - p[i][1]) / (p[i + 1][0] - p[i][0]);
  m[0] = d[0]; m[n - 1] = d[n - 2];
  for (let i = 1; i < n - 1; i++) m[i] = d[i - 1] * d[i] <= 0 ? 0 : 2 * d[i - 1] * d[i] / (d[i - 1] + d[i]);
  return x => {
    if (x <= p[0][0]) return p[0][1];
    if (x >= p[n - 1][0]) return p[n - 1][1];
    let i = 0; while (x > p[i + 1][0]) i++;
    const h = p[i + 1][0] - p[i][0], t = (x - p[i][0]) / h, t2 = t * t, t3 = t2 * t;
    return (2 * t3 - 3 * t2 + 1) * p[i][1] + (t3 - 2 * t2 + t) * h * m[i] + (3 * t2 - 2 * t3) * p[i + 1][1] + (t3 - t2) * h * m[i + 1];
  };
}
const lerp = (a, b, t) => a + (b - a) * t, clamp = (x, a, b) => Math.min(b, Math.max(a, x));
const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };

// Polylinie mit ausgerundeten Ecken: [[s,y,rundung]...]
function rounded(pts, seg = 7) {
  const out = [[pts[0][0], pts[0][1]]], marks = [0];
  for (let i = 1; i < pts.length - 1; i++) {
    const [a, b, c] = [pts[i - 1], pts[i], pts[i + 1]], r = b[2] ?? .15;
    const la = Math.hypot(a[0] - b[0], a[1] - b[1]), lc = Math.hypot(c[0] - b[0], c[1] - b[1]);
    const ra = Math.min(r, la * .49) / la, rc = Math.min(r, lc * .49) / lc;
    const p = [lerp(b[0], a[0], ra), lerp(b[1], a[1], ra)], q = [lerp(b[0], c[0], rc), lerp(b[1], c[1], rc)];
    for (let k = 0; k <= seg; k++) {
      const t = k / seg, u = 1 - t;
      out.push([u * u * p[0] + 2 * u * t * b[0] + t * t * q[0], u * u * p[1] + 2 * u * t * b[1] + t * t * q[1]]);
      if (k === seg >> 1) marks.push(out.length - 1);
    }
  }
  const e = pts[pts.length - 1]; out.push([e[0], e[1]]); marks.push(out.length - 1);
  return { pts: out, marks };
}

export class Mesher {
  constructor() { this.b = {}; }
  bucket(m) { return this.b[m] ??= { p: [], uv: [], i: [] }; }
  // Gitter aus P[u][v]; "out" gibt die gewünschte Außenrichtung vor
  grid(mat, P, out, mirror = true, uv) {
    const add = sgn => {
      const b = this.bucket(mat), base = b.p.length / 3, nu = P.length, nv = P[0].length;
      let score = 0;
      for (let u = 0; u < nu; u++) for (let v = 0; v < nv; v++) {
        const q = P[u][v]; b.p.push(q[0] * sgn, q[1], q[2]);
        const t = uv ? uv(u / (nu - 1), v / (nv - 1), q) : [q[2], q[1]]; b.uv.push(t[0], t[1]);
      }
      const T = [];
      for (let u = 0; u < nu - 1; u++) for (let v = 0; v < nv - 1; v++) {
        const a = u * nv + v, c = a + nv; T.push([a, c, a + 1], [a + 1, c, c + 1]);
      }
      const g = k => [b.p[(base + k) * 3], b.p[(base + k) * 3 + 1], b.p[(base + k) * 3 + 2]];
      const O = typeof out === 'function' ? out : () => [out[0] * sgn, out[1], out[2]];
      for (const t of T) {
        const [A, B, C] = t.map(g), n = [(B[1] - A[1]) * (C[2] - A[2]) - (B[2] - A[2]) * (C[1] - A[1]), (B[2] - A[2]) * (C[0] - A[0]) - (B[0] - A[0]) * (C[2] - A[2]), (B[0] - A[0]) * (C[1] - A[1]) - (B[1] - A[1]) * (C[0] - A[0])];
        const o = O(A); score += n[0] * o[0] + n[1] * o[1] + n[2] * o[2];
      }
      for (const t of T) score >= 0 ? b.i.push(base + t[0], base + t[1], base + t[2]) : b.i.push(base + t[0], base + t[2], base + t[1]);
    };
    add(1); if (mirror) add(-1);
  }
  geo(mat, g, m4) {                        // fertige three-Geometrie übernehmen
    g = g.index ? g : g.clone(); if (m4) g.applyMatrix4(m4);
    const b = this.bucket(mat), base = b.p.length / 3, p = g.attributes.position, uv = g.attributes.uv;
    for (let i = 0; i < p.count; i++) { b.p.push(p.getX(i), p.getY(i), p.getZ(i)); b.uv.push(uv ? uv.getX(i) : 0, uv ? uv.getY(i) : 0); }
    if (g.index) for (let i = 0; i < g.index.count; i++) b.i.push(base + g.index.getX(i));
    else for (let i = 0; i < p.count; i++) b.i.push(base + i);
  }
  box(mat, x, y, z, w, h, d, rx = 0, ry = 0, rz = 0) {
    this.geo(mat, new THREE.BoxGeometry(w, h, d), new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), new THREE.Vector3(1, 1, 1)));
  }
  box2(mat, x, ...r) { this.box(mat, x, ...r); this.box(mat, -x, r[0], r[1], r[2], r[3], r[4], r[5] || 0, -(r[6] || 0), -(r[7] || 0)); }
  build(crease = 48) { const o = {}; for (const k in this.b) if (this.b[k].i.length) o[k] = weld(this.b[k], crease); return o; }
}
// Normalen über Positionsgleichheit mitteln, Kanten über dem Grenzwinkel bleiben scharf
function weld(b, deg) {
  const cos = Math.cos(deg * Math.PI / 180), nt = b.i.length / 3, pos = new Float32Array(nt * 9), nor = new Float32Array(nt * 9), uv = new Float32Array(nt * 6);
  const fn = new Float32Array(nt * 3), map = new Map(), key = [];
  for (let i = 0; i < b.p.length / 3; i++) { const k = Math.round(b.p[i * 3] * 4000) + ',' + Math.round(b.p[i * 3 + 1] * 4000) + ',' + Math.round(b.p[i * 3 + 2] * 4000); let id = map.get(k); if (id === undefined) { id = map.size; map.set(k, id); } key[i] = id; }
  const inc = Array.from({ length: map.size }, () => []), ar = new Float32Array(nt);
  let w = 0; const keep = [];
  for (let t = 0; t < nt; t++) {
    const [i, j, k] = [b.i[t * 3], b.i[t * 3 + 1], b.i[t * 3 + 2]], P = b.p;
    const ax = P[j * 3] - P[i * 3], ay = P[j * 3 + 1] - P[i * 3 + 1], az = P[j * 3 + 2] - P[i * 3 + 2], bx = P[k * 3] - P[i * 3], by = P[k * 3 + 1] - P[i * 3 + 1], bz = P[k * 3 + 2] - P[i * 3 + 2];
    const nx = ay * bz - az * by, ny = az * bx - ax * bz, nz = ax * by - ay * bx, l = Math.hypot(nx, ny, nz);
    if (l < 1e-9) continue;
    keep.push(t); fn[t * 3] = nx / l; fn[t * 3 + 1] = ny / l; fn[t * 3 + 2] = nz / l; ar[t] = l;
    inc[key[i]].push(t); inc[key[j]].push(t); inc[key[k]].push(t);
  }
  for (const t of keep) for (let c = 0; c < 3; c++) {
    const v = b.i[t * 3 + c]; let x = 0, y = 0, z = 0;
    for (const o of inc[key[v]]) if (fn[o * 3] * fn[t * 3] + fn[o * 3 + 1] * fn[t * 3 + 1] + fn[o * 3 + 2] * fn[t * 3 + 2] > cos) { x += fn[o * 3] * ar[o]; y += fn[o * 3 + 1] * ar[o]; z += fn[o * 3 + 2] * ar[o]; }
    const l = Math.hypot(x, y, z) || 1;
    pos.set([b.p[v * 3], b.p[v * 3 + 1], b.p[v * 3 + 2]], w * 3); nor.set([x / l, y / l, z / l], w * 3); uv.set([b.uv[v * 2], b.uv[v * 2 + 1]], w * 2); w++;
  }
  // wieder indizieren: gleiche Ecke + gleiche Normale teilen
  const m2 = new Map(), idx = new Uint32Array(w), op = [], on = [], ou = [];
  for (let i = 0; i < w; i++) {
    const k = `${(pos[i * 3] * 4000) | 0},${(pos[i * 3 + 1] * 4000) | 0},${(pos[i * 3 + 2] * 4000) | 0},${(nor[i * 3] * 60) | 0},${(nor[i * 3 + 1] * 60) | 0},${(nor[i * 3 + 2] * 60) | 0},${(uv[i * 2] * 500) | 0},${(uv[i * 2 + 1] * 500) | 0}`;
    let id = m2.get(k);
    if (id === undefined) { id = op.length / 3; m2.set(k, id); op.push(pos[i * 3], pos[i * 3 + 1], pos[i * 3 + 2]); on.push(nor[i * 3], nor[i * 3 + 1], nor[i * 3 + 2]); ou.push(uv[i * 2], uv[i * 2 + 1]); }
    idx[i] = id;
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(op, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(on, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(ou, 2));
  g.setIndex(new THREE.BufferAttribute(op.length / 3 < 65536 ? new Uint16Array(idx) : idx, 1));
  return g;
}

// Projektion eines Punkts entlang einer Achse auf die Karosserie
class Projector {
  constructor(m) {
    this.v = {};
    const src = [];
    for (const k of ['paint', 'roof']) if (m.b[k]) src.push(m.b[k]);
    for (const [name, a, b, d, sg] of [['f', 0, 1, 2, 1], ['r', 0, 1, 2, -1], ['s', 2, 1, 0, 1], ['t', 0, 2, 1, 1]]) {
      const g = new Map(), T = [];
      for (const B of src) for (let i = 0; i < B.i.length; i += 3) {
        const p = [0, 1, 2].map(k => { const j = B.i[i + k] * 3; return [B.p[j + a], B.p[j + b], B.p[j + d] * sg]; });
        if (p[0][2] < 0 && p[1][2] < 0 && name !== 't') continue;
        const id = T.push(p) - 1, c = .08, mn = q => Math.floor(Math.min(p[0][q], p[1][q], p[2][q]) / c), mx = q => Math.floor(Math.max(p[0][q], p[1][q], p[2][q]) / c);
        for (let x = mn(0); x <= mx(0); x++) for (let y = mn(1); y <= mx(1); y++) { const k = x * 1000 + y; (g.get(k) || g.set(k, []).get(k)).push(id); }
      }
      this.v[name] = { g, T, sg };
    }
  }
  hit(view, a, b) {
    const V = this.v[view]; let best = -1e9;
    for (const id of V.g.get(Math.floor(a / .08) * 1000 + Math.floor(b / .08)) || []) {
      const [p, q, r] = V.T[id], D = (q[1] - r[1]) * (p[0] - r[0]) + (r[0] - q[0]) * (p[1] - r[1]);
      if (Math.abs(D) < 1e-10) continue;
      const u = ((q[1] - r[1]) * (a - r[0]) + (r[0] - q[0]) * (b - r[1])) / D, v = ((r[1] - p[1]) * (a - r[0]) + (p[0] - r[0]) * (b - r[1])) / D, w = 1 - u - v;
      if (u > -.002 && v > -.002 && w > -.002) best = Math.max(best, u * p[2] + v * q[2] + w * r[2]);
    }
    return best < -1e8 || ((view === 'f' || view === 'r') && best < this.lim) ? null : best;
  }
  point(view, a, b, off) {
    let d = this.hit(view, a, b);
    if (d === null && (view === 'f' || view === 'r')) for (let k = 0; k < 16 && d === null; k++) { a -= Math.sign(a) * .009; d = this.hit(view, a, b); }   // an der Silhouette enden lassen
    if (d === null) return null;
    const e = .012, dx = (this.hit(view, a + e, b) ?? d) - (this.hit(view, a - e, b) ?? d), dy = (this.hit(view, a, b + e) ?? d) - (this.hit(view, a, b - e) ?? d);
    let n = [clamp(-dx / (2 * e), -2.5, 2.5), clamp(-dy / (2 * e), -2.5, 2.5), 1]; const l = Math.hypot(...n); n = n.map(x => x / l * off);
    const A = a + n[0], B = b + n[1], D = d + n[2];
    return view === 'f' ? [A, B, D] : view === 'r' ? [A, B, -D] : view === 's' ? [D, B, A] : [A, D, B];
  }
}
export const rect = (x0, y0, x1, y1, sk = 0) => [[x0, y0], [x1, y0 + sk], [x1, y1 + sk], [x0, y1]];
export const circ = (x, y, r, ry = r, n = 20) => Array.from({ length: n }, (_, i) => [x + Math.cos(i / n * 6.2832) * r, y + Math.sin(i / n * 6.2832) * ry]);

function columns(poly, n) {                 // Polygon in Spalten zerlegen (y-monoton)
  const xs = new Set(), x0 = Math.min(...poly.map(p => p[0])), x1 = Math.max(...poly.map(p => p[0]));
  for (let i = 0; i <= n; i++) xs.add(x0 + (x1 - x0) * i / n);
  for (const p of poly) { xs.add(clamp(p[0] - 1e-4, x0, x1)); xs.add(clamp(p[0] + 1e-4, x0, x1)); }
  return [...xs].sort((a, b) => a - b).map(x => {
    let lo = 1e9, hi = -1e9;
    for (let i = 0; i < poly.length; i++) {
      const a = poly[i], b = poly[(i + 1) % poly.length];
      if ((a[0] <= x && b[0] >= x) || (b[0] <= x && a[0] >= x)) {
        if (Math.abs(a[0] - b[0]) < 1e-6) { lo = Math.min(lo, a[1], b[1]); hi = Math.max(hi, a[1], b[1]); }
        else { const y = lerp(a[1], b[1], (x - a[0]) / (b[0] - a[0])); lo = Math.min(lo, y); hi = Math.max(hi, y); }
      }
    }
    return [x, lo, hi];
  });
}

/** Baut die Karosserie. q: 1 = volle Qualität, 0 = Verkehr. mod: Tuning (kit, height ...) */
export function buildBody(S, mod = {}, q = 1) {
  const M = new Mesher(), L = S.len, W = S.wid / 2, wr = S.wr, sf = S.fo, sr = S.fo + S.wb, yb0 = S.gc ?? .17;
  const top = pchip(S.top), sh = pchip(S.sh), plan = pchip(S.plan || [[0, .9], [.35, .97], [1, 1], [L - 1, 1], [L - .35, .97], [L, .9]]);
  const nose = pchip(S.nose), tail = pchip(S.tail), kit = mod.kit | 0;
  const R = wr + (S.gap ?? .05), fl = (S.fl ?? .02), flR = S.flR ?? fl, wide = kit === 1 ? .05 : 0;
  const n = S.sq ?? 2.6, CR = S.cr ?? .075, cre = S.crease ?? .6, creD = S.creD ?? .012;
  const S0 = Math.max(.25, sf - R - .03), S1 = Math.max(.25, L - sr - R - .03);
  const zOf = s => L / 2 - s;
  // Seitenprofil in absoluter Höhe
  const lat = (s, y) => {
    const ys = sh(s), f = (y - yb0) / (ys - yb0), w = W * plan(s);
    let x = w * (f < .45 ? 1 - (S.tuck ?? .05) * ((.45 - f) / .45) ** 2 : 1 - (S.tum ?? .045) * ((f - .45) / .55) ** 2);
    const cy = lerp(yb0, ys, cre) + (S.creT ?? .04) * (s / L - .5);
    if (creD) { const e = y - cy; x -= creD * (e < 0 ? Math.exp(e / .07) : Math.exp(-e / .015) * .15); }
    if (S.door) { const e = smooth(sf + R, sf + R + .35, s) * smooth(sr - R, sr - R - .35, s); x -= S.door * e * smooth(0, .3, f) * smooth(1, .7, f); }
    for (const [ax, F] of [[sf, fl + wide], [sr, flR + wide * 1.3]]) {
      const d = Math.hypot(s - ax, y - wr) - R; if (y > wr * .4) x += F * Math.exp(-((Math.max(0, d) / (.13 + wide)) ** 2)) * smooth(ys + .06, ys - .12, y);
    }
    return x;
  };
  const off = (s, x, y) => {                // Bug- und Heckform
    const w = W * .95; let o = 0;
    if (s < S0) o = -Math.min(S0 * .8, nose(y) + (S.bowF ?? .12) * Math.min(1.1, Math.abs(x) / w) ** 2.6) * (1 - s / S0) ** 1.25;
    else if (s > L - S1) o = Math.min(S1 * .8, tail(y) + (S.bowR ?? .07) * Math.min(1.1, Math.abs(x) / w) ** 3) * (1 - (L - s) / S1) ** 1.25;
    return o;
  };
  // Stationen: Radläufe mit Kosinus-Abstand, sonst gleichmäßig
  const st = new Set(), step = q ? .06 : .16, na = q ? 18 : 9;
  const span = (a, b) => { const k = Math.max(2, Math.round((b - a) / step)); for (let i = 0; i <= k; i++) st.add(a + (b - a) * i / k); };
  for (const v of q ? [0, .006, .018, .036, .06, .095, .14] : [0, .03, .1]) { st.add(v); st.add(L - v); }
  span(.14, sf - R - .004); span(sf + R + .004, sr - R - .004); span(sr + R + .004, L - .14);
  for (const a of [sf, sr]) for (let i = 0; i <= na; i++) st.add(a - R * Math.cos(Math.PI * i / na));
  const SS = [...st].sort((a, b) => a - b), rows = q ? 11 : 6, crown = q ? 10 : 6;
  const ring = s => {
    const et = clamp(1 - Math.min(s, L - s) / .14, 0, 1), er = 1 - Math.sqrt(1 - et * et);           // Kantenrundung an Bug und Heck
    const ys = sh(s) - er * .02, yt = Math.max(ys + .01, top(s) - er * .035);
    let yb = yb0; for (const a of [sf, sr]) { const d = Math.abs(s - a); if (d <= R) yb = Math.max(yb, wr + Math.sqrt(Math.max(0, R * R - d * d))); }
    yb += Math.max(0, S.rakeF ? S.rakeF * (1 - s / S0) : 0);
    const P = [], x1 = lat(s, ys) * (1 - er * CR);
    P.push([lat(s, yb) - .3, yb + .015]); P.push([lat(s, yb) - .018, yb]);
    for (let i = 0; i < rows; i++) { const y = lerp(yb + .012, ys, i / rows); P.push([lat(s, y) * (1 - er * CR), y]); }
    for (let i = 0; i <= crown; i++) {
      const a = i / crown * Math.PI / 2, x = x1 * Math.cos(a) ** (2 / n); let y = ys + (yt - ys) * Math.sin(a) ** (2 / n);
      const u = x / x1;
      if (S.crF) y += S.crF * Math.exp(-(((u - .8) / .17) ** 2)) * Math.exp(-(((s - sf + (S.crO || 0)) / .5) ** 2));
      if (S.crR) y += S.crR * Math.exp(-(((u - .82) / .16) ** 2)) * Math.exp(-(((s - sr) / .5) ** 2));
      if (S.bulge) y += S.bulge * smooth(.5, .38, u) * smooth(.25, .7, s) * smooth(S.gh[0][0] + .1, S.gh[0][0] - .5, s);
      if (S.bed && s > S.bed[0] && s < S.bed[1] && u < .88) y = Math.min(y, S.bed[2]);
      P.push([x, y]);
    }
    return P.map(([x, y]) => [x, y, zOf(s) + off(s, x, y)]);
  };
  const G = SS.map(ring), outw = A => [A[0], (A[1] - .45) * 1.2, A[2] * .15];
  M.grid('paint', G.map(r => r.slice(1)), outw);
  M.grid('trim', G.map(r => r.slice(0, 2)), [0, -1, 0]);
  for (const [r, s, d] of [[G[0], 0, 1], [G[G.length - 1], L, -1]]) {
    const C = r.slice(1).map(p => Array.from({ length: 9 }, (_, k) => { const x = p[0] * (1 - k / 8); return [x, p[1], zOf(s) + off(s, x, p[1])]; }));
    M.grid('paint', C, [0, 0, d]);
  }
  // Unterboden und Radhäuser
  M.box('trim', 0, yb0 + .05, zOf(L / 2), (W - .3) * 2, .08, L - .5);
  for (const a of [sf, sr]) M.box('trim', 0, wr + .1, zOf(a), (W - .27) * 2, .5, R * 2.1);

  // ---- Kabine ----
  const gh = S.gh, C = rounded(gh, q ? 7 : 3), cp = C.pts, wB = S.ghw?.[0] ?? W * .9, wT = S.ghw?.[1] ?? W * .66, yTop = Math.max(...gh.map(p => p[1])), ghT = S.ghT ?? .04;
  const belt = s => sh(s) + (S.belt ?? 0), mid = (gh[1][0] + gh[gh.length - 2][0]) / 2, half = (gh[gh.length - 1][0] - gh[0][0]) / 2;
  const latG = (s, y) => { const b = belt(s), t = (y - b) / (yTop - b), e = (s - mid) / half; return lerp(wB, wT, t) + .022 * Math.sin(clamp(t, 0, 1) * Math.PI) - ghT * e * e * (e > 0 ? (S.ghR ?? 1.6) : 1); };
  const T = (i, u, o = 0) => {                // Punkt auf der Oberseite: Kurvenindex i (gebrochen), u = -1..1
    i = clamp(i, 0, cp.length - 1.0001); const k = i | 0, f = i - k, s = lerp(cp[k][0], cp[k + 1][0], f), y = lerp(cp[k][1], cp[k + 1][1], f);
    const e = (s - mid) / half, x = latG(s, y) * u, dl = Math.hypot(cp[k + 1][0] - cp[k][0], cp[k + 1][1] - cp[k][1]) || 1;
    const nx = -(cp[k + 1][1] - cp[k][1]) / dl, ny = (cp[k + 1][0] - cp[k][0]) / dl;
    const bow = (S.wbow ?? .16) * u * u * e * Math.abs(e);
    return [x, y - .045 * u ** 4 * (1 - .5 * Math.abs(e)) + ny * o, zOf(s) + bow - nx * o];
  };
  const NU = q ? 10 : 5, roofMat = S.soft ? 'roof' : 'paint';
  const topG = cp.map((_, i) => Array.from({ length: NU + 1 }, (_, k) => T(i, 1 - k / NU)));
  M.grid(roofMat, topG, A => [A[0], 1, 0]);
  const side = topG.map(r => { const e = r[0], s = L / 2 - e[2], b = belt(clamp(s, 0, L)) - .05; return Array.from({ length: 6 }, (_, k) => { const y = lerp(e[1], Math.min(e[1], b), k / 5); return [k ? latG(s, y) : e[0], y, e[2]]; }); });
  M.grid(roofMat, side, [1, 0, 0]);
  // Scheiben
  const m = C.marks, last = m.length - 1, ny = q ? 12 : 4;
  const pane = (i0, i1, a, mat, o, grow) => {
    const P = []; for (let k = 0; k <= 8; k++) { const t = k / 8, ed = a - .05 * Math.abs(t * 2 - 1) ** 8; P.push(Array.from({ length: ny + 1 }, (_, j) => T(lerp(i0 - grow, i1 + grow, t), (1 - j / ny * 2) * (ed + grow * .018), o))); }
    M.grid(mat, P, A => [0, 1, 0], false, (u, v) => [v, u]);
  };
  const idxAt = (a, b, f) => { let len = [0]; for (let i = a; i < b; i++) len.push(len[len.length - 1] + Math.hypot(cp[i + 1][0] - cp[i][0], cp[i + 1][1] - cp[i][1])); const t = f * len[len.length - 1]; let k = 0; while (k < len.length - 2 && len[k + 1] < t) k++; return a + k + (t - len[k]) / (len[k + 1] - len[k] || 1); };
  const wsA = idxAt(0, m[1], .09), wsB = idxAt(0, m[1], .95), ug = S.ug ?? .9;
  pane(wsA, wsB, ug, 'gloss', .003, .12); pane(wsA, wsB, ug - .025, 'glass', .006, 0);
  if (!S.noRear) { const rA = idxAt(m[last - 1], m[last], S.rw?.[0] ?? .12), rB = idxAt(m[last - 1], m[last], S.rw?.[1] ?? .88), ur = S.ur ?? .84; pane(rA, rB, ur, 'gloss', .003, .1); pane(rA, rB, ur - .03, 'glass', .006, 0); }
  if (S.sunroof) pane(idxAt(m[1], m[last - 1], .1), idxAt(m[1], m[last - 1], .9), .8, 'glass', .004, 0);
  const curveY = s => { for (let i = 0; i < cp.length - 1; i++) if (s >= cp[i][0] && s <= cp[i + 1][0]) return lerp(cp[i][1], cp[i + 1][1], (s - cp[i][0]) / (cp[i + 1][0] - cp[i][0] || 1)); return -1; };
  const sideWin = (w, mat, o, g) => {
    const [b0, t0, b1, t1] = w, P = [], N = q ? 26 : 10;
    for (let i = 0; i <= N; i++) {
      const f = i / N, col = [];
      for (let k = 0; k <= 5; k++) {
        const s0 = lerp(b0 - g, b1 + g, f), hiB = curveY(s0) - (S.pil ?? .075) + g, lo = belt(s0) + .02 - g;
        let y = lerp(lo, Math.max(lo, hiB), k / 5), rel = clamp((y - lo) / Math.max(.05, yTop - (S.pil ?? .075) - lo), 0, 1);
        let s = lerp(b0 - g + (t0 - b0) * rel, b1 + g + (t1 - b1) * rel, f);
        y = Math.min(y, curveY(s) - (S.pil ?? .075) + g * 1.0); y = Math.max(y, lo);
        const x = latG(s, y); col.push([x + o, y, zOf(s) + (S.wbow ?? .16) * ((s - mid) / half) * Math.abs((s - mid) / half) * .5]);
      }
      P.push(col);
    }
    M.grid(mat, P, [1, 0, 0]);
  };
  const win = S.win; if (win) { const a = win[0], z = win[win.length - 1]; sideWin([a[0], a[1], z[2], z[3]], S.chromeW ? 'chrome' : 'gloss', .006, S.chromeW ? .017 : .013); if (S.chromeW) sideWin([a[0], a[1], z[2], z[3]], 'gloss', .008, .004); for (const w of win) sideWin(w, 'glass', .011, 0); }

  // ---- Details auf die Außenhaut projizieren ----
  const pr = new Projector(M); pr.lim = L / 2 - .52; let layer = 0;
  const patch = (view, mat, poly, o = {}) => {
    if ((view === 's' || view === 't')) poly = view === 's' ? poly.map(p => [zOf(p[0]), p[1]]) : poly.map(p => [p[0], zOf(p[1])]);
    const mir = view === 's' || Math.min(...poly.map(p => p[0])) > .001, nr = q ? 4 : 1, w = Math.max(...poly.map(p => p[0])) - Math.min(...poly.map(p => p[0]));
    const cols = columns(poly, q ? Math.max(3, Math.round(w / .05)) : 3), P = [], lift = .004 + (layer++ % 6) * .0012 + (o.lift || 0);
    for (const [a, lo, hi] of cols) { if (hi < lo) continue; const c = []; for (let k = 0; k <= nr; k++) { const p = pr.point(view, a, lerp(lo, hi, k / nr), lift); if (!p) break; c.push(p); } if (c.length === nr + 1) P.push(c); }
    if (P.length > 1) M.grid(mat, P, view === 'f' ? [0, 0, 1] : view === 'r' ? [0, 0, -1] : view === 's' ? [1, 0, 0] : [0, 1, 0], mir, (u, v, p) => view === 's' ? [p[2], p[1]] : view === 't' ? [p[0], p[2]] : [p[0], p[1]]);
  };
  const line = (view, pts, w = .007, mat = 'seam') => {
    if (!q) return; const P = [];
    if (view === 's') pts = pts.map(p => [zOf(p[0]), p[1]]); if (view === 't') pts = pts.map(p => [p[0], zOf(p[1])]);
    for (let i = 0; i < pts.length - 1; i++) {
      const [a, b] = [pts[i], pts[i + 1]], l = Math.hypot(b[0] - a[0], b[1] - a[1]), k = Math.ceil(l / .05), nx = -(b[1] - a[1]) / l * w / 2, ny = (b[0] - a[0]) / l * w / 2;
      for (let j = i ? 1 : 0; j <= k; j++) { const x = lerp(a[0], b[0], j / k), y = lerp(a[1], b[1], j / k), p = pr.point(view, x + nx, y + ny, .0025), r = pr.point(view, x - nx, y - ny, .0025); if (p && r) P.push([p, r]); }
    }
    if (P.length > 1) M.grid(mat, P, view === 'f' ? [0, 0, 1] : view === 'r' ? [0, 0, -1] : view === 's' ? [1, 0, 0] : [0, 1, 0], view === 's' || pts.every(p => p[0] > .001));
  };
  for (const [v, mat, poly, o] of S.det || []) patch(v, mat, poly, o);
  // Fugen: Türen, Haube, Heck, Stoßfänger
  for (const d of S.doors || []) { const [a, b] = d, lo = yb0 + .085, up = s => belt(s) - .012; line('s', [[a + .04, up(a)], [a, lerp(lo, up(a), .55)], [a + .02, lo + .03], [a + .07, lo], [b - .1, lo], [b - .02, lo + .06], [b, lerp(lo, up(b), .5)], [b - .01, up(b)]]);
    patch('s', S.handle || 'paint2', rect(b - .2, sh(b) - .115, b - .05, sh(b) - .09), { lift: .012 }); }
  if (!S.mid) { const h = S.hood || [.2, gh[0][0] - .06], hw = W * (S.hoodW ?? .74); line('t', [[hw * .92, h[0]], [hw, h[0] + .35], [hw * .97, h[1]]]); line('t', [[-hw * .92, h[0]], [0, h[0] - .03], [hw * .92, h[0]]]); }
  const tr = S.trunk; if (tr) { const hw = W * .74; line('t', [[hw, tr[0]], [hw * .98, tr[1]]]); line('t', [[-hw, tr[0]], [hw, tr[0]]]); }
  line('s', [[S0 + .02, sh(S0) - .02], [S0 + .025, yb0 + .3]]); line('s', [[L - S1 - .02, sh(L - S1) - .05], [L - S1 - .025, yb0 + .3]]);
  patch('s', 'amber', rect(S0 * .55, .5, S0 * .55 + .07, .525));
  if (q) patch('s', 'seam', circ(sr + .12, sh(sr) - .1, .001));

  // Anbauteile am Rand entlang
  const rim = (front, y, o, inset = 0) => Array.from({ length: 25 }, (_, i) => { const u = 1 - i / 12, x = u * lat(front ? .02 : L - .02, y) * .985, s = front ? 0 : L; return [x * (1 + o * .25), y, zOf(s) + off(s, x, y) + (front ? o : -o) - (front ? inset : -inset)]; });
  const blade = (front, y, o, t, mat) => { const a = rim(front, y, o), b = rim(front, y, -.12); M.grid(mat, [b.map(p => [p[0], y + t, p[2]]), a.map(p => [p[0], y + t, p[2]]), a.map(p => [p[0], y, p[2]]), b], (A) => [0, A[1] > y + t / 2 ? 1 : -1, 0], false); };
  const lip = Math.max(mod.lip | 0, S.lip | 0), sk = Math.max(mod.skirt | 0, S.skirt | 0), df = Math.max(mod.diff | 0, S.diff | 0);
  if (lip) { blade(1, yb0 - .025, .03 + lip * .03, .022, 'carbon'); if (lip > 1) M.box2('carbon', W * .84, yb0 + .11, zOf(.12) - (S.bowF ?? .12) * .8, .012, .12, .2, 0, -.3); if (lip > 2) M.box2('carbon', W * .9, yb0 + .24, zOf(.17) - (S.bowF ?? .12), .16, .012, .16, .2, -.35); }
  if (sk) M.box2('carbon', W * .955 + (kit ? .04 : 0), yb0 + .005, zOf((sf + sr) / 2), .1 + sk * .02, .028, S.wb - R * 2 - .02);
  if (sk > 1) M.box2('carbon', W + .02 + (kit ? .05 : 0), yb0 + .06, zOf(sr - R - .12), .014, .11, .2);
  if (df) { M.box('carbon', 0, yb0 + .03, zOf(L - .14), W * 1.3, .02, .32, .22); for (let i = -2; i <= 2; i++) M.box('carbon', i * W * .24, yb0 + .03, zOf(L - .1), .012, .1 + df * .02, .3); }
  // Verschraubte Verbreiterungen
  if (kit === 2) for (const [a, w] of [[sf, .06], [sr, .08]]) {
    const P = []; for (let i = 0; i <= 22; i++) { const t = -.16 + (Math.PI + .32) * i / 22, c = Math.cos(t), n = Math.sin(t), pf = [[R + .115, 0], [R + .1, .3], [R + .06, .85], [R + .015, 1], [R - .012, .92], [R - .012, -.6]]; P.push(pf.map(([r, k]) => { const s = a - c * r, y = wr + n * r, e = pr.hit('s', zOf(s), Math.min(y, sh(s) - .03)) ?? W; return [Math.max(W * .9, Math.min(e, W * 1.04)) + (k > 0 ? k * w : k < 0 ? -.05 : .002), y, zOf(s)]; })); }
    M.grid('paint', P, [1, .3, 0]);
    if (q) for (let i = 1; i < 8; i++) { const t = Math.PI * i / 8, s = a - Math.cos(t) * (R + .09), y = wr + Math.sin(t) * (R + .09), g = new THREE.CylinderGeometry(.008, .008, .012, 6); const x = (pr.hit('s', zOf(s), Math.min(y, sh(s) - .03)) ?? W) + .035; for (const e of [1, -1]) M.geo('chrome', g, new THREE.Matrix4().makeRotationZ(Math.PI / 2).setPosition(x * e, y, zOf(s))); }
  }
  // Spiegel
  const ms = gh[0][0] + (S.mirS ?? .42), my = belt(ms) + .075, mx = latG(ms, my);
  for (const e of [1, -1]) { const g = new THREE.SphereGeometry(1, q ? 14 : 6, q ? 10 : 4), at = new THREE.Matrix4().compose(new THREE.Vector3((mx + .13) * e, my, zOf(ms)), new THREE.Quaternion(), new THREE.Vector3(.105, .062, .06)); M.geo(S.soft ? 'paint' : 'paint', g, at); M.box('chrome', (mx + .13) * e, my, zOf(ms) - .052, .15, .075, .008); M.box('trim', (mx + .03) * e, my - .035, zOf(ms) + .01, .1, .018, .04); }
  if (q) for (const e of [1, -1]) { const p = T(wsA + .05, .25 * e + .15, .012), r = T(wsA + .9, .62 * e + .1, .012); M.grid('trim', [[p, [p[0], p[1] + .01, p[2] - .016]], [r, [r[0], r[1] + .008, r[2] - .012]]], [0, 1, 0], false); }

  // ---- Heckflügel ----
  const dk = S.deck || [L - .12, top(L - .12)], sp = mod.spoiler ?? S.sp ?? 0, zd = zOf(dk[0]), yd = dk[1], sw = S.spW ?? W * .8;
  const foil = (y, z, w, c, a, mat, curve = 0) => { const P = [], pf = [[-.5, 0], [-.3, .055], [.1, .06], [.5, .005], [.1, -.035], [-.3, -.03], [-.5, 0]]; for (let i = 0; i <= 14; i++) { const u = i / 7 - 1; P.push(pf.map(([p, h]) => [u * w, y + curve * (1 - u * u) + h * c * 1.6 + Math.sin(a) * -p * c, z + -p * c * Math.cos(a)])); } M.grid(mat, P, A => [0, A[1] - y, 0], false); };
  if (sp === 1 || sp === 6) { const h = sp === 6 ? .1 : .05, P = []; for (let i = 0; i <= 16; i++) { const u = i / 8 - 1, x = u * sw * 1.03, dz = -(.05 * Math.abs(u) ** 3) * -1; const base = yd - .012; P.push([[x, base - .01, zd + .2 + dz], [x, base + h * .35 * (1 - u ** 8), zd + .06 + dz], [x, base + h * (1 - .5 * u ** 8), zd - .06 + dz], [x, base - .04, zd - .05 + dz]]); } M.grid('paint', P, [0, 1, -.2], false); }
  if (sp === 2) { foil(yd + .16, zd, sw * 1.04, .2, .12, 'paint', .02); M.box2('paint', sw * .86, yd + .075, zd, .05, .18, .15, -.15); M.box('tail', 0, yd + .165, zd - .1, .3, .012, .012); }
  if (sp === 3) { foil(yd + .27, zd - .02, sw * 1.08, .26, .16, 'carbon'); M.box2('trim', sw * .5, yd + .12, zd + .02, .014, .28, .12, -.12); M.box2('carbon', sw * 1.08, yd + .25, zd - .02, .01, .15, .3); }
  if (sp === 4) { foil(yd + .4, zd - .12, sw * 1.18, .3, .2, 'carbon', .03); foil(yd + .47, zd - .3, sw * 1.18, .12, .5, 'carbon', .03); M.box2('chrome', sw * .45, yd + .19, zd - .03, .012, .42, .1, -.3); M.box2('paint', sw * 1.18, yd + .4, zd - .17, .012, .24, .42); }
  if (sp === 5) { foil(yd + .3, zd + .02, sw * 1.05, .3, .06, 'paint', .0); M.box2('paint', sw * 1.0, yd + .13, zd + .03, .045, .34, .28, -.1); }
  // Dachspoiler (Fließheck/Kombi)
  if (S.rsp) { const a = T(m[last - 1] + .3, 0, 0); foil(a[1] + .005, a[2] - .1, latG(L / 2 - a[2], a[1]) * .92, .22, .02, 'paint', .012); }
  // Lufthutze
  const hd = mod.hood ?? S.hd ?? 0, hs = lerp(S.hood?.[0] ?? .25, gh[0][0], .62), hy = top(hs);
  if (!S.mid && hd) {
    if (hd === 1) for (const x of [.24, .36]) for (let i = 0; i < 3; i++) patch('t', 'seam', rect(x - .05, hs - .15 + i * .12, x + .05, hs - .11 + i * .12));
    if (hd === 2) { const P = []; for (let i = 0; i <= 10; i++) { const u = i / 5 - 1, e = 1 - u ** 6; P.push([[u * .27, top(hs - .25) - .01, zOf(hs - .24)], [u * .25, hy + .085 * e, zOf(hs - .18)], [u * .24, hy + .08 * e, zOf(hs + .1)], [u * .22, top(hs + .4) - .01, zOf(hs + .4)]]); } M.grid('paint', P, [0, 1, 0], false); M.box('seam', 0, top(hs - .2) + .042, zOf(hs - .225), .42, .055, .02); }
    if (hd === 3) { patch('t', 'carbon', [[-W * .7, .32], [W * .7, .32], [W * .7, gh[0][0] - .1], [-W * .7, gh[0][0] - .1]]); for (const e of [-1, 1]) patch('t', 'seam', e > 0 ? [[.12, hs - .1], [.4, hs - .02], [.4, hs + .1], [.12, hs + .02]] : [[-.4, hs - .02], [-.12, hs - .1], [-.12, hs + .02], [-.4, hs + .1]]); }
    if (hd === 4) { M.box('trim', 0, hy + .12, zOf(hs), .3, .22, .42); M.box('chrome', 0, hy + .26, zOf(hs - .02), .42, .1, .34); for (let i = 0; i < 3; i++) M.box('seam', -.12 + i * .12, hy + .27, zOf(hs - .195), .09, .06, .02); }
  }
  // Auspuff
  const ex = mod.exhaust ?? 0, tips = [], ey = S.exY ?? yb0 + .075;
  const pipes = S.ex || [[.5]], z0 = zOf(L) + tail(ey) + (S.bowR ?? .07) * .4;
  const put = (x, r, y = ey) => { for (const e of x === 0 ? [1] : [1, -1]) { const g = new THREE.CylinderGeometry(r, r, .16, 18, 1, true); M.geo('chrome', g, new THREE.Matrix4().makeRotationX(Math.PI / 2).setPosition(x * e, y, z0 + .03)); const c = new THREE.CircleGeometry(r * .96, 16); M.geo('seam', c, new THREE.Matrix4().makeRotationY(Math.PI).setPosition(x * e, y, z0 + .0)); tips.push([x * e, y, z0 - .06]); } };
  if (ex === 0) for (const [x, r = .038, y] of pipes) put(x, r, y); else if (ex === 1) put(W * .6, .055); else if (ex === 2) { put(W * .52, .04); put(W * .66, .04); } else if (ex === 3) { put(.055, .045); } else { put(W * .62, .05, ey + .02); put(W * .62, .05, ey + .14); }
  // Kennzeichen
  const py = S.plate ?? .5, pz = pr.hit('r', 0, py) ?? L / 2;
  M.geo('plate', new THREE.PlaneGeometry(.46, .105), new THREE.Matrix4().makeRotationY(Math.PI).setPosition(0, py, -pz - .012));
  const fy = S.plateF ?? yb0 + .14, fz = pr.hit('f', 0, fy) ?? L / 2; M.geo('plate', new THREE.PlaneGeometry(.46, .105), new THREE.Matrix4().setPosition(0, fy, fz + .03));

  const hlp = S.hl || [.6, .62];
  return {
    geos: M.build(), tips, sf: zOf(sf), sr: zOf(sr), wr, W, L, H: yTop,
    trackF: W * plan(sf) + fl + (kit === 1 ? .05 : kit === 2 ? .058 : 0) - .012, trackR: W * plan(sr) + flR + (kit === 1 ? .065 : kit === 2 ? .078 : 0) - .012,
    head: [hlp[0], hlp[1], zOf(0) + off(0, hlp[0], hlp[1])], tailP: [S.tl?.[0] ?? W * .75, S.tl?.[1] ?? .7, zOf(L) + off(L, W * .75, .7)],
  };
}
