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

// Geschlossenes Polygon mit runden Ecken; nach innen versetzen (d > 0) oder aufweiten (d < 0)
export function roundPoly(P, r = .015, seg = 4) {
  if (!r || P.length > 12) return P; const out = [], n = P.length;
  for (let i = 0; i < n; i++) {
    const a = P[(i + n - 1) % n], b = P[i], c = P[(i + 1) % n], la = Math.hypot(a[0] - b[0], a[1] - b[1]) || 1, lc = Math.hypot(c[0] - b[0], c[1] - b[1]) || 1, R = b[2] ?? r;
    const ka = Math.min(R, la * .48) / la, kc = Math.min(R, lc * .48) / lc, p = [lerp(b[0], a[0], ka), lerp(b[1], a[1], ka)], q = [lerp(b[0], c[0], kc), lerp(b[1], c[1], kc)];
    for (let k = 0; k <= seg; k++) { const t = k / seg, u = 1 - t; out.push([u * u * p[0] + 2 * u * t * b[0] + t * t * q[0], u * u * p[1] + 2 * u * t * b[1] + t * t * q[1]]); }
  }
  return out;
}
const area = P => { let s = 0; for (let i = 0; i < P.length; i++) { const a = P[i], b = P[(i + 1) % P.length]; s += a[0] * b[1] - b[0] * a[1]; } return s / 2; };
export function inset(P, d) {
  const n = P.length, sg = area(P) > 0 ? 1 : -1;
  return P.map((b, i) => {
    let a = P[(i + n - 1) % n], c = P[(i + 1) % n], k = 1; while (Math.hypot(a[0] - b[0], a[1] - b[1]) < 1e-6 && k < n) a = P[(i + n - ++k) % n]; k = 1; while (Math.hypot(c[0] - b[0], c[1] - b[1]) < 1e-6 && k < n) c = P[(i + ++k) % n];
    const u = [b[0] - a[0], b[1] - a[1]], v = [c[0] - b[0], c[1] - b[1]], lu = Math.hypot(...u) || 1, lv = Math.hypot(...v) || 1;
    const n1 = [-u[1] / lu * sg, u[0] / lu * sg], n2 = [-v[1] / lv * sg, v[0] / lv * sg], m = [n1[0] + n2[0], n1[1] + n2[1]], q = Math.max(.35, (m[0] * m[0] + m[1] * m[1]) / 2);
    return [b[0] + m[0] / q * d, b[1] + m[1] / q * d];
  });
}
const half = (P, f) => { const o = []; for (let i = 0; i < P.length; i++) { const a = P[i], b = P[(i + 1) % P.length], fa = f(a), fb = f(b); if (fa >= 0) o.push(a); if ((fa > 0 && fb < 0) || (fa < 0 && fb > 0)) { const t = fa / (fa - fb); o.push(mixV(a, b, t)); } } return o; };
const mixV = (a, b, t) => { const o = []; for (let i = 0; i < Math.min(a.length, b.length); i++) o.push(a[i] + (b[i] - a[i]) * t); return o; };

export class Mesher {
  constructor() { this.b = {}; }
  bucket(m) { return this.b[m] ??= { p: [], uv: [], i: [], n: [] }; }
  // Gitter aus P[u][v]; "out" gibt die gewünschte Außenrichtung vor, N optional fertige Normalen
  grid(mat, P, out, mirror = true, uv, N) {
    const add = sgn => {
      const b = this.bucket(mat), base = b.p.length / 3, nu = P.length, nv = P[0].length;
      let score = 0;
      for (let u = 0; u < nu; u++) for (let v = 0; v < nv; v++) {
        const q = P[u][v]; if (N) { const n = N[u][v]; b.n[b.p.length / 3] = [n[0] * sgn, n[1], n[2]]; } b.p.push(q[0] * sgn, q[1], q[2]);
        const t = uv ? uv(u / (nu - 1), v / (nv - 1), q, sgn) : [q[2], q[1]]; b.uv.push(t[0], t[1]);
      }
      const T = [];
      for (let u = 0; u < nu - 1; u++) for (let v = 0; v < nv - 1; v++) { const a = u * nv + v, c = a + nv; T.push([a, c, a + 1], [a + 1, c, c + 1]); }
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
  geo(mat, g, m4, keepN) {                 // fertige three-Geometrie übernehmen
    g = g.clone(); if (m4) g.applyMatrix4(m4);
    const b = this.bucket(mat), base = b.p.length / 3, p = g.attributes.position, uv = g.attributes.uv, nn = g.attributes.normal;
    for (let i = 0; i < p.count; i++) { b.p.push(p.getX(i), p.getY(i), p.getZ(i)); b.uv.push(uv ? uv.getX(i) : 0, uv ? uv.getY(i) : 0); if (keepN) b.n[base + i] = [nn.getX(i), nn.getY(i), nn.getZ(i)]; }
    if (g.index) for (let i = 0; i < g.index.count; i++) b.i.push(base + g.index.getX(i));
    else for (let i = 0; i < p.count; i++) b.i.push(base + i);
  }
  box(mat, x, y, z, w, h, d, rx = 0, ry = 0, rz = 0) {
    this.geo(mat, new THREE.BoxGeometry(w, h, d), new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), new THREE.Vector3(1, 1, 1)));
  }
  box2(mat, x, ...r) { this.box(mat, x, ...r); this.box(mat, -x, r[0], r[1], r[2], r[3], r[4], r[5] || 0, -(r[6] || 0), -(r[7] || 0)); }
  soft(mat, x, y, z, w, h, d, e = .45, rx = 0, ry = 0, rz = 0, seg = 14) {   // abgerundeter Körper (Superellipsoid)
    const g = new THREE.SphereGeometry(1, seg, Math.max(6, seg * .7 | 0)), p = g.attributes.position, k = v => Math.sign(v) * Math.abs(v) ** e;
    for (let i = 0; i < p.count; i++) p.setXYZ(i, k(p.getX(i)), k(p.getY(i)), k(p.getZ(i)));
    this.geo(mat, g, new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), new THREE.Vector3(w / 2, h / 2, d / 2)));
  }
  bake(mat, deg = 40) { const s = smoothed(this.b[mat], deg); this.b[mat] = s; }
  // Öffnung exakt aus der Haut schneiden. axes: 'f','r','s','t' (Ansicht) oder 'uv'
  cut(mats, view, poly, cond) {
    if (area(poly) < 0) poly = [...poly].reverse();
    const tri = THREE.ShapeUtils.triangulateShape(poly.map(p => new THREE.Vector2(p[0], p[1])), []).map(t => { const q = t.map(i => poly[i]); return area(q) < 0 ? q.reverse() : q; }).filter(q => area(q) > 1e-9);
    const x0 = Math.min(...poly.map(p => p[0])), x1 = Math.max(...poly.map(p => p[0])), y0 = Math.min(...poly.map(p => p[1])), y1 = Math.max(...poly.map(p => p[1]));
    const ia = view === 's' ? 2 : 0, ib = view === 't' ? 2 : 1, cv = this.corner;
    for (const m of mats) {
      const b = this.b[m]; if (!b) continue; const I = b.i, out = [], AB = v => view === 'uv' ? [b.uv[v * 2], b.uv[v * 2 + 1]] : view === 'c' ? [cv.a(b.p[v * 3], b.p[v * 3 + 2]), b.p[v * 3 + 1]] : [b.p[v * 3 + ia], b.p[v * 3 + ib]];
      for (let i = 0; i < I.length; i += 3) {
        const V = [I[i], I[i + 1], I[i + 2]], A = V.map(AB);
        if (Math.max(A[0][0], A[1][0], A[2][0]) <= x0 || Math.min(A[0][0], A[1][0], A[2][0]) >= x1 || Math.max(A[0][1], A[1][1], A[2][1]) <= y0 || Math.min(A[0][1], A[1][1], A[2][1]) >= y1 || (cond && !cond((b.p[V[0] * 3] + b.p[V[1] * 3] + b.p[V[2] * 3]) / 3, (b.p[V[0] * 3 + 1] + b.p[V[1] * 3 + 1] + b.p[V[2] * 3 + 1]) / 3, (b.p[V[0] * 3 + 2] + b.p[V[1] * 3 + 2] + b.p[V[2] * 3 + 2]) / 3))) { out.push(V[0], V[1], V[2]); continue; }
        let P = [V.map((v, k) => [A[k][0], A[k][1], b.p[v * 3], b.p[v * 3 + 1], b.p[v * 3 + 2], b.uv[v * 2], b.uv[v * 2 + 1], ...(b.n[v] || [0, 0, 0])])], hit = 0;
        for (const C of tri) {
          const next = [];
          for (const q of P) {
            let rem = q; const pcs = [];
            for (let e = 0; e < 3 && rem.length > 2; e++) { const a = C[e], c = C[(e + 1) % 3], f = p => (c[0] - a[0]) * (p[1] - a[1]) - (c[1] - a[1]) * (p[0] - a[0]); const o = half(rem, p => -f(p)); if (o.length > 2) pcs.push(o); rem = half(rem, f); }
            if (rem.length > 2 && Math.abs(area(rem)) > 1e-10) { hit = 1; next.push(...pcs); } else next.push(q);
          }
          P = next; if (!P.length) break;
        }
        if (!hit) { out.push(V[0], V[1], V[2]); continue; }
        for (const q of P) { { let e = 0; for (let k = 0; k < q.length; k++) { const a = q[k], c = q[(k + 1) % q.length]; e = Math.max(e, Math.hypot(a[0] - c[0], a[1] - c[1])); } if (Math.abs(area(q)) < e * 5e-5) continue; }      // Splitter würden als helle Punkte blitzen
          const base = b.p.length / 3; for (const v of q) { const l = Math.hypot(v[7], v[8], v[9]); if (l > .01) b.n[b.p.length / 3] = [v[7] / l, v[8] / l, v[9] / l]; b.p.push(v[2], v[3], v[4]); b.uv.push(v[5], v[6]); } for (let k = 1; k < q.length - 1; k++) out.push(base, base + k, base + k + 1); }
      }
      b.i = out;
    }
  }
  // Teil der Haut in ein anderes Material umhängen (von der Seite gesehen, konvexe Fläche [z, y]), z. B. unlackierte Stoßgürtel
  faerben(von, nach, poly) {
    if (area(poly) < 0) poly = [...poly].reverse(); const b = this.b[von], c = this.bucket(nach), out = [];
    const ab = (t, q) => { const base = t.p.length / 3; for (const v of q) { const l = Math.hypot(v[7], v[8], v[9]); if (l > .01) t.n[t.p.length / 3] = [v[7] / l, v[8] / l, v[9] / l]; t.p.push(v[2], v[3], v[4]); t.uv.push(v[5], v[6]); } for (let k = 1; k < q.length - 1; k++) (t === b ? out : t.i).push(base, base + k, base + k + 1); };
    for (let i = 0; i < b.i.length; i += 3) {
      const V = [b.i[i], b.i[i + 1], b.i[i + 2]]; let rem = V.map(v => [b.p[v * 3 + 2], b.p[v * 3 + 1], b.p[v * 3], b.p[v * 3 + 1], b.p[v * 3 + 2], b.uv[v * 2], b.uv[v * 2 + 1], ...(b.n[v] || [0, 0, 0])]); const pcs = [];
      for (let e = 0; e < poly.length && rem.length > 2; e++) { const a = poly[e], d = poly[(e + 1) % poly.length], f = p => (d[0] - a[0]) * (p[1] - a[1]) - (d[1] - a[1]) * (p[0] - a[0]), o = half(rem, p => -f(p)); if (o.length > 2) pcs.push(o); rem = half(rem, f); }
      if (rem.length < 3) { out.push(...V); continue; } ab(c, rem); for (const q of pcs) ab(b, q);
    }
    b.i = out;
  }
  build(crease = 40) { const o = {}; for (const k in this.b) if (this.b[k].i.length) o[k] = toGeo(smoothed(this.b[k], crease)); return o; }
}
// Normalen über Positionsgleichheit mitteln; Kanten über dem Grenzwinkel bleiben scharf, vorgegebene Normalen bleiben erhalten
function smoothed(b, deg) {
  const cos = Math.cos(deg * Math.PI / 180), nt = b.i.length / 3, fn = new Float32Array(nt * 3), ar = new Float32Array(nt), map = new Map(), key = new Int32Array(b.p.length / 3), P = b.p;
  for (let i = 0; i < key.length; i++) { const k = Math.round(P[i * 3] * 4000) + ',' + Math.round(P[i * 3 + 1] * 4000) + ',' + Math.round(P[i * 3 + 2] * 4000); let id = map.get(k); if (id === undefined) { id = map.size; map.set(k, id); } key[i] = id; }
  const inc = Array.from({ length: map.size }, () => []), keep = [];
  for (let t = 0; t < nt; t++) {
    const [i, j, k] = [b.i[t * 3], b.i[t * 3 + 1], b.i[t * 3 + 2]];
    const ax = P[j * 3] - P[i * 3], ay = P[j * 3 + 1] - P[i * 3 + 1], az = P[j * 3 + 2] - P[i * 3 + 2], bx = P[k * 3] - P[i * 3], by = P[k * 3 + 1] - P[i * 3 + 1], bz = P[k * 3 + 2] - P[i * 3 + 2];
    const nx = ay * bz - az * by, ny = az * bx - ax * bz, nz = ax * by - ay * bx, l = Math.hypot(nx, ny, nz);
    if (l < 1e-9) continue;
    keep.push(t); fn[t * 3] = nx / l; fn[t * 3 + 1] = ny / l; fn[t * 3 + 2] = nz / l; ar[t] = l; inc[key[i]].push(t); inc[key[j]].push(t); inc[key[k]].push(t);
  }
  const m2 = new Map(), o = { p: [], uv: [], i: [], n: [] };
  for (const t of keep) for (let c = 0; c < 3; c++) {
    const v = b.i[t * 3 + c]; let x = 0, y = 0, z = 0; const g = b.n[v];
    if (g) [x, y, z] = g; else for (const q of inc[key[v]]) if (fn[q * 3] * fn[t * 3] + fn[q * 3 + 1] * fn[t * 3 + 1] + fn[q * 3 + 2] * fn[t * 3 + 2] > cos) { x += fn[q * 3] * ar[q]; y += fn[q * 3 + 1] * ar[q]; z += fn[q * 3 + 2] * ar[q]; }
    const l = Math.hypot(x, y, z) || 1; x /= l; y /= l; z /= l;
    const k = key[v] + ',' + Math.round(x * 60) + ',' + Math.round(y * 60) + ',' + Math.round(z * 60) + ',' + Math.round(b.uv[v * 2] * 500) + ',' + Math.round(b.uv[v * 2 + 1] * 500); let id = m2.get(k);
    if (id === undefined) { id = o.p.length / 3; m2.set(k, id); o.p.push(P[v * 3], P[v * 3 + 1], P[v * 3 + 2]); o.uv.push(b.uv[v * 2], b.uv[v * 2 + 1]); o.n.push([x, y, z]); }
    o.i.push(id);
  }
  return o;
}
function toGeo(b) {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(b.p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(b.n.flat(), 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(b.uv, 2));
  g.setIndex(new THREE.BufferAttribute(b.p.length / 3 < 65536 ? new Uint16Array(b.i) : new Uint32Array(b.i), 1));
  return g;
}

// Projektion eines Punkts entlang einer Achse auf die fertige Außenhaut, liefert auch deren Normale
// Schräger Blick auf die hintere Ecke (Ansicht 'c'), für Leuchten, die vom Heck auf die Seite laufen.
// a ist dort x plus der nach vorn abgewickelte Weg, damit Heck und Seite in einem Umriss liegen.
class Corner {
  constructor(L, deg = 40) { this.h = L / 2; this.t = Math.tan(deg * Math.PI / 180); this.c = Math.cos(deg * Math.PI / 180); this.s = Math.sin(deg * Math.PI / 180); }
  a(x, z) { return Math.abs(x) + (z + this.h) * this.t; }
  d(x, z) { return x * this.s - z * this.c; }
  xz(a, d) { const z = this.c * ((a - this.h * this.t) * this.s - d); return [a - (z + this.h) * this.t, z]; }
}
class Projector {
  constructor(src, corner) {
    this.v = {}; this.corner = corner;
    if (corner) {
      const g = new Map(), T = [];
      for (const B of src) for (let i = 0; i < B.i.length; i += 3) {
        const V = [B.i[i], B.i[i + 1], B.i[i + 2]]; if (V.some(v => B.p[v * 3] < .2 || B.p[v * 3 + 2] > .8 - corner.h) || B.n[V[0]][0] * corner.s - B.n[V[0]][2] * corner.c < -.05) continue;
        const p = V.map(v => [corner.a(B.p[v * 3], B.p[v * 3 + 2]), B.p[v * 3 + 1], corner.d(B.p[v * 3], B.p[v * 3 + 2]), B.n[v]]), id = T.push(p) - 1, F = (f, q) => Math.floor(f(p[0][q], p[1][q], p[2][q]) / .06);
        for (let x = F(Math.min, 0); x <= F(Math.max, 0); x++) for (let y = F(Math.min, 1); y <= F(Math.max, 1); y++) { const k = x * 1000 + y; (g.get(k) || g.set(k, []).get(k)).push(id); }
      }
      this.v.c = { g, T };
    }
    for (const [name, a, b, d, sg] of [['f', 0, 1, 2, 1], ['r', 0, 1, 2, -1], ['s', 2, 1, 0, 1], ['t', 0, 2, 1, 1]]) {
      const g = new Map(), T = [], c = .06;
      for (const B of src) for (let i = 0; i < B.i.length; i += 3) {
        const p = [0, 1, 2].map(k => { const v = B.i[i + k], j = v * 3; return [B.p[j + a], B.p[j + b], B.p[j + d] * sg, B.n[v]]; });
        if (p[0][2] < 0 && p[1][2] < 0 && name !== 't') continue; if (B.n[B.i[i]][d] * sg < -.05) continue;
        const id = T.push(p) - 1, mn = q => Math.floor(Math.min(p[0][q], p[1][q], p[2][q]) / c), mx = q => Math.floor(Math.max(p[0][q], p[1][q], p[2][q]) / c);
        for (let x = mn(0); x <= mx(0); x++) for (let y = mn(1); y <= mx(1); y++) { const k = x * 1000 + y; (g.get(k) || g.set(k, []).get(k)).push(id); }
      }
      this.v[name] = { g, T };
    }
  }
  raw(view, a, b) {
    const V = this.v[view]; let best = null, bd = -1e9;
    for (const id of V.g.get(Math.floor(a / .06) * 1000 + Math.floor(b / .06)) || []) {
      const [p, q, r] = V.T[id], D = (q[1] - r[1]) * (p[0] - r[0]) + (r[0] - q[0]) * (p[1] - r[1]);
      if (Math.abs(D) < 1e-10) continue;
      const u = ((q[1] - r[1]) * (a - r[0]) + (r[0] - q[0]) * (b - r[1])) / D, v = ((r[1] - p[1]) * (a - r[0]) + (p[0] - r[0]) * (b - r[1])) / D, w = 1 - u - v;
      if (u > -.002 && v > -.002 && w > -.002) { const d = u * p[2] + v * q[2] + w * r[2]; if (d > bd) { bd = d; best = [p, q, r, u, v, w]; } }
    }
    if (!best || ((view === 'f' || view === 'r') && bd < this.lim)) return null;
    const [p, q, r, u, v, w] = best, n = [0, 1, 2].map(k => p[3][k] * u + q[3][k] * v + r[3][k] * w), l = Math.hypot(...n) || 1;
    return { d: bd, n: n.map(x => x / l) };
  }
  hit(view, a, b) { return this.raw(view, a, b)?.d ?? null; }
  at(view, a, b, off = 0) {                 // { p, n } mit Abstand off entlang der Normalen
    let h = this.raw(view, a, b); const e = view === 'f' || view === 'r' || view === 'c' ? 40 : 6;
    for (let k = 0; k < e && !h; k++) { if (e === 40) a -= Math.sign(a) * .006; else b -= .006; h = this.raw(view, a, b); }   // an der Silhouette enden lassen
    if (!h) return null;
    if (view === 'c') { const [x, z] = this.corner.xz(a, h.d); return { p: [x + h.n[0] * off, b + h.n[1] * off, z + h.n[2] * off], n: h.n }; }
    const p = view === 'f' ? [a, b, h.d] : view === 'r' ? [a, b, -h.d] : view === 's' ? [h.d, b, a] : [a, h.d, b];
    return { p: [p[0] + h.n[0] * off, p[1] + h.n[1] * off, p[2] + h.n[2] * off], n: h.n };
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

const SEC = [[0, .05], [.18, .014], [.45, 0], [.72, .008], [1, .045]];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], unit = v => { const l = Math.hypot(...v) || 1; return v.map(x => x / l); };

/** Unterkante der Schürzen: vorn etwas, hinten deutlich höher als der Schweller. Alles, was tief an Bug und Heck sitzt, rückt mit. */
function schuerzen(S) {
  const yb = S.gc ?? .17, H = .55, f0 = yb + (S.rkF || 0), r0 = yb + (S.rkR || 0), f1 = Math.max(f0, yb + (S.hubF ?? .035)), r1 = Math.max(r0, yb + (S.hubR ?? .12));
  const F = y => y < H ? H - (H - y) * (H - f1) / (H - f0) : y, R = y => y < H ? H - (H - y) * (H - r1) / (H - r0) : y;
  const a = S.fo - S.wr, b = S.fo + S.wb + (S.wrR ?? S.wr), pt = (P, g) => Array.isArray(P) && Array.isArray(P[0]) ? P.map(p => [p[0], g(p[1]), ...p.slice(2)]) : P;
  const teil = d => {
    let g = d[0] === 'f' ? F : d[0] === 'r' ? R : null; if (d[0] === 's') { const X = d[2].map(p => p[0]); g = Math.max(...X) < a ? F : Math.min(...X) > b ? R : null; }
    if (!g) return d; const o = d[3] && d[3].in ? { ...d[3], in: d[3].in.map(t => Array.isArray(t[1]) ? [t[0], pt(t[1], g), ...t.slice(2)] : typeof t[2] === 'number' && t.length > 3 && t[1] > .15 ? [t[0], t[1], g(t[2]), ...t.slice(3)] : t) } : d[3];
    return [d[0], d[1], pt(d[2], g), o];
  };
  return { ...S, rkF: f1 - yb, rkR: r1 - yb, nose: S.nose.map(p => [F(p[0]), p[1]]), tail: S.tail.map(p => [R(p[0]), p[1]]), det: (S.det || []).map(teil) };
}
/** Baut die Karosserie. q: 2 = Spielerauto, 1 = Gegner, 0 = Verkehr. mod: Tuning (kit, spoiler ...) */
export function buildBody(S, mod = {}, q = 1) {
  S = schuerzen(S);
  const M = new Mesher(), L = S.len, W = S.wid / 2, wrF = S.wr, wrR = S.wrR ?? S.wr, sf = S.fo, sr = S.fo + S.wb, yb0 = S.gc ?? .17;
  const top0 = pchip(S.top), sh0 = pchip(S.sh), lift = s => { let y = 0; for (const [a, w] of [[S.fo, S.wr], [S.fo + S.wb, S.wrR ?? S.wr]]) y = Math.max(y, (w * 2 + (S.gap ?? .035) + .05 - sh0(a)) * Math.exp(-(((s - a) / .62) ** 2))); return Math.max(0, y); }, sh = s => sh0(s) + lift(s), top = s => top0(s) + lift(s), plan = pchip(S.plan || [[0, .93], [.35, .97], [1, 1], [L - 1, 1], [L - .35, .97], [L, .94]]);
  const nose = pchip(S.nose), tail = pchip(S.tail), kit = mod.kit | 0, sec = pchip(S.sec || SEC);
  const gap = S.gap ?? .035, RF = wrF + gap, RR = wrR + gap, fl = S.fl ?? .02, flR = S.flR ?? fl, wide = kit === 1 ? .05 : 0;
  const sq = Array.isArray(S.sq) ? pchip(S.sq) : () => S.sq ?? 2.6, CR = S.cr ?? .05, bowF = S.bowF ?? .25, bowR = S.bowR ?? .18, bp = S.bp ?? 2.6, bpR = S.bpR ?? 2.8;
  const S0 = Math.max(.25, sf - RF - .03), S1 = Math.max(.25, L - sr - RR - .03), zOf = s => L / 2 - s, AX = [[sf, RF, wrF, fl + wide, S.box?.[0]], [sr, RR, wrR, flR + wide * 1.3, S.box?.[1]]];
  const cre = (S.cre || []).map(c => ({ y: pchip(c.p), a: c.p[0][0], b: c.p[c.p.length - 1][0], d: c.d, up: c.up ?? .1, dn: c.dn ?? .1 }));
  const KW = [[0, 0], [.05, .065], [.058, .078], [.068, .09], [.052, .064]][kit];      // wie weit die Räder mit dem Kit nach außen rücken
  const EK = S.ecke ?? .07, ecke = s => { const t = clamp(1 - Math.min(s, L - s) / .17, 0, 1); return EK * (1 - Math.sqrt(1 - t * t)); };      // Ecken der Stoßfänger von oben gesehen rund
  const boden = s => yb0 + (S.rkF || 0) * Math.max(0, 1 - s / sf) ** .55 + (S.rkR || 0) * Math.max(0, 1 - (L - s) / (L - sr)) ** .55;      // Unterkante, steigt ab den Achsen an
  const lat = (s, y) => {
    const ys = sh(s), f = clamp((y - yb0) / (ys - yb0), 0, 1.2); let x = W * plan(s) - sec(f) - ecke(s);
    for (const c of cre) { const k = smooth(c.a - .02, c.a + .55, s) * smooth(c.b + .02, c.b - .4, s); if (k) { const e = y - c.y(s); x += c.d * k * Math.exp(-Math.abs(e) / (e > 0 ? c.up : c.dn)); } }
    if (S.door) { const e = smooth(sf + RF, sf + RF + .4, s) * smooth(sr - RR, sr - RR - .4, s); x -= S.door * e * smooth(0, .3, f) * smooth(1, .7, f); }
    for (const [ax, R, w, F, bw] of AX) {
      if (y < w * .3) continue; const d = Math.max(0, Math.hypot(s - ax, y - w) - R), t = smooth(ys + .05, ys - .1, y) * smooth(w * .3, w * .8, y);
      x += F * t * (bw ? Math.exp(-((d / (bw + .03)) ** 2.8)) : Math.exp(-((d / (.14 + wide)) ** 2)));
    }
    return x;
  };
  const off = (s, x, y) => {                // Bug- und Heckform
    const w = W * .95, u = Math.min(1.08, Math.abs(x) / w);
    if (s < S0) return -Math.min(S0 * .92, nose(y) + bowF * u ** bp) * (1 - s / S0) ** 1.3;
    if (s > L - S1) return Math.min(S1 * .92, tail(y) + bowR * u ** bpR) * (1 - (L - s) / S1) ** 1.3;
    return 0;
  };
  // Stationen: Radläufe mit Kosinus-Abstand, sonst gleichmäßig
  const st = new Set(), step = [.17, .07, .04][q];
  const span = (a, b, m = 1) => { if (b <= a) return; const k = Math.max(2, Math.round((b - a) / step / m)); for (let i = 0; i <= k; i++) st.add(a + (b - a) * i / k); };
  for (const v of q ? [0, .005, .015, .03, .05, .08, .11, .14] : [0, .03, .1]) { st.add(v); st.add(L - v); }
  { const e = .16, a = sf - RF, b = sf + RF + e, c = sr - RR - e, d = Math.min(L - .14, sr + RR + e), k = [1, .8, .66][q]; span(.14, a, k); span(a, b, k); span(b, c); span(c, d, k); span(d, L - .14); }
  const SS = [...st].sort((a, b) => a - b), rows = [6, 13, 24][q], crown = [6, 10, 18][q], er0 = S.er ?? .025;
  const kc = cre[0] ? clamp(Math.round(rows * (cre[0].y(L * .5) - yb0) / (sh(L * .5) - yb0)), 2, rows - 2) : 0;
  const ring = s => {
    const et = clamp(1 - Math.min(s, L - s) / .14, 0, 1), er = 1 - Math.sqrt(1 - et * et);           // Kantenrundung an Bug und Heck
    const ys = sh(s) - er * er0 * .7, yt = Math.max(ys + .008, top(s) - er * er0);
    let yb = boden(s);
    const P = [], x1 = lat(s, ys) * (1 - er * CR), n = sq(s), Y = []; 
    if (cre[0]) { const k = kc, yc = clamp(cre[0].y(s), yb + .04, ys - .04); for (let i = 0; i < rows; i++) Y.push(i < k ? lerp(yb + .01, yc, i / k) : lerp(yc, ys, (i - k) / (rows - k))); } else for (let i = 0; i < rows; i++) Y.push(lerp(yb + .01, ys, i / rows));
    if (cre[0] && q > 1) { const k = kc, yc = Y[k], d = Math.min(.011, (Y[k + 1] - yc) * .4, (yc - Y[k - 1]) * .4); Y.splice(k, 1, yc - d, yc, yc + d); }      // Sicke bekommt eine klare Kante
    P.push([lat(s, yb) - .3, yb + .015]); P.push([lat(s, yb) - .014, yb]);
    for (const y of Y) P.push([lat(s, y) * (1 - er * CR), y]);
    for (let i = 0; i <= crown; i++) {
      const a = i / crown * Math.PI / 2, x = i === crown ? 0 : x1 * Math.cos(a) ** (2 / n); let y = ys + (yt - ys) * Math.sin(a) ** (2 / n); const u = x / x1;
      if (S.crF) y += S.crF * Math.exp(-(((u - .8) / .17) ** 2)) * Math.exp(-(((s - sf + (S.crO || 0)) / .5) ** 2));
      if (S.crR) y += S.crR * Math.exp(-(((u - .82) / .16) ** 2)) * Math.exp(-(((s - sr) / .5) ** 2));
      if (S.bulge) { const [bw, bh, be] = S.bulge; y += bh * smooth(bw + be, bw, u) * smooth(.2, .7, s) * smooth(S.gh[0][0] + .15, S.gh[0][0] - .3, s); }
      if (S.bed && s > S.bed[0] && s < S.bed[1] && u < .88) y = Math.min(y, S.bed[2]);
      P.push([x, y]);
    }
    return P.map(([x, y]) => [x, y, zOf(s) + off(s, x, y)]);
  };
  const G = SS.map(ring), outw = A => [A[0], (A[1] - .45) * 1.2, A[2] * .15];
  M.grid('paint', G.map(r => r.slice(1)), outw);
  M.grid('trim', G.map(r => r.slice(0, 2)), [0, -1, 0]);
  const nc = q ? 12 : 6; for (const [r, s, d] of [[G[0], 0, 1], [G[G.length - 1], L, -1]]) M.grid('paint', r.slice(1).map(p => Array.from({ length: nc + 1 }, (_, k) => { const x = p[0] * (1 - k / nc); return [x, p[1], zOf(s) + off(s, x, p[1])]; })), [0, 0, d]);
  // Unterboden und Radhäuser
  M.box('trim', 0, yb0 + .05, zOf(L / 2), (W - .3) * 2, .08, L - .7);
  if (!q) for (const [a, R, w] of AX) M.box('trim', 0, w + .1, zOf(a), (W - .27) * 2, .5, R * 2.1);

  // ---- Kabine ----
  const gh = S.gh, C = rounded(gh, [3, 7, 10][q]), cp = C.pts, wB = S.ghw[0], wT = S.ghw[1], yTop = Math.max(...cp.map(p => p[1])), ghT = S.ghT ?? .05, rd = S.rd ?? .05;
  const s0 = gh[0][0], s9 = gh[gh.length - 1][0], belt = s => sh(clamp(s, 0, L)) + (S.belt ?? 0), mid = (gh[1][0] + gh[gh.length - 2][0]) / 2, hf = (s9 - s0) / 2;
  const latG = (s, y) => { const b = belt(s), t = (y - b) / (yTop - b), e = clamp((s - mid) / hf, -1.1, 1.1); return lerp(wB, wT, Math.max(-.3, t)) + (S.gb ?? .02) * Math.sin(clamp(t, 0, 1) * Math.PI) - ghT * e * e * (e > 0 ? (S.ghR ?? 1.6) : 1); };
  const TT = (i, u) => {                     // Oberseite: Kurvenindex i (gebrochen), u = -1..1
    i = clamp(i, 0, cp.length - 1.0001); const k = i | 0, f = i - k, s = lerp(cp[k][0], cp[k + 1][0], f), y = lerp(cp[k][1], cp[k + 1][1], f), e = (s - mid) / hf, a = Math.abs(u);
    return [latG(s, y) * Math.sign(u) * (1 - (1 - a) ** 1.0), y - rd * (.35 * a * a + .65 * a ** 6) * (1 - .6 * Math.abs(e)), zOf(s) + (S.wbow ?? .16) * u * u * e * Math.abs(e)];
  };
  const T = (i, u, o = 0) => { const p = TT(i, u); if (!o) return p; const n = Tn(i, u); return [p[0] + n[0] * o, p[1] + n[1] * o, p[2] + n[2] * o]; };
  const Tn = (i, u) => { const a = TT(i - .06, u), b = TT(i + .06, u), c = TT(i, u - .01), d = TT(i, u + .01), n = unit(cross([b[0] - a[0], b[1] - a[1], b[2] - a[2]], [d[0] - c[0], d[1] - c[1], d[2] - c[2]])); return n[1] < 0 ? n.map(x => -x) : n; };
  const NU = [5, 10, 14][q], roofM = S.soft ? 'roof' : 'paint', arc = [0]; for (let i = 1; i < cp.length; i++) arc.push(arc[i - 1] + Math.hypot(cp[i][0] - cp[i - 1][0], cp[i][1] - cp[i - 1][1]));
  const arcOf = i => { i = clamp(i, 0, cp.length - 1); const k = Math.min(i | 0, cp.length - 2); return lerp(arc[k], arc[k + 1], i - k); }, iOf = a => { let k = 0; while (k < arc.length - 2 && arc[k + 1] < a) k++; return k + clamp((a - arc[k]) / (arc[k + 1] - arc[k] || 1), 0, 1); };
  // feinere Unterteilung entlang der Kurve, damit Scheiben sauber sitzen
  const idx = []; for (let i = 0; i < cp.length - 1; i++) { const k = Math.max(1, Math.ceil((arc[i + 1] - arc[i]) / (q ? .12 : 1))); for (let j = 0; j < k; j++) idx.push(i + j / k); } idx.push(cp.length - 1);
  const topG = idx.map(i => Array.from({ length: NU + 1 }, (_, k) => T(i, 1 - k / NU))), uvT = (u, v, p, sg) => [(1 - v) * sg, arcOf(idx[Math.round(u * (idx.length - 1))])];
  M.grid('cabT', topG, A => [A[0], 1, 0], true, uvT);
  const nsd = [5, 8, 12][q], side = topG.map(r => { const e = r[0], s = L / 2 - e[2], b = belt(s) - .06; return Array.from({ length: nsd + 1 }, (_, k) => { const y = lerp(e[1], Math.min(e[1], b), k / nsd); return [k ? latG(s, y) : e[0], y, e[2]]; }); });
  M.grid('cabS', side, [1, 0, 0]);
  // Normalen gemeinsam glätten, dann getrennt weiterverarbeiten
  { const j = M.bucket('J'), T0 = M.b.cabT, S0b = M.b.cabS; const n0 = T0.p.length / 3; j.p = [...T0.p, ...S0b.p]; j.uv = [...T0.uv, ...S0b.uv.map(() => -9)]; j.i = [...T0.i, ...S0b.i.map(x => x + n0)]; M.bake('J', S.cabC ?? 50); const J = M.b.J, sp = f => { const o = { p: J.p, uv: J.uv, n: J.n, i: [] }; for (let i = 0; i < J.i.length; i += 3) if (f(J.uv[J.i[i] * 2] < -8)) o.i.push(J.i[i], J.i[i + 1], J.i[i + 2]); return o; }; M.b.cabT = smoothed(sp(x => !x), 50); M.b.cabS = smoothed(sp(x => x), 50); delete M.b.J; }
  M.bake('paint', S.edge ?? 38);
  const corner = M.corner = (S.det || []).some(d => d[0] === 'c') || S.horn ? new Corner(L) : null, pr0 = new Projector([M.b.paint], corner);
  for (const [a, R, w] of AX) {                // Radläufe exakt rund ausschneiden, innen die Radhausschale
    const n = [10, 22, 34][q], A = [[a + R * .985, yb0 - .3]]; for (let i = 0; i <= n; i++) { const t = Math.PI * i / n; A.push([a + Math.cos(t) * R, w + Math.sin(t) * R]); } A.push([a - R * .985, yb0 - .3]);
    const E = A.slice(1, -1), un = q ? 5 : 1; for (let i = 1; i <= un; i++) { E.unshift([a + R, lerp(w, boden(a + R) + .012, i / un)]); E.push([a - R, lerp(w, boden(a - R) + .012, i / un)]); }
    M.cut(['paint', 'trim'], 's', A.map(p => [zOf(p[0]), p[1]]), x => Math.abs(x) > (q ? W * .5 : W - .31));
    if (q) { M.box2('trim', W - .43, (w + R + yb0) / 2, zOf(a), .02, w + R - yb0, R * 2); M.grid('trim', E.map(([s, y]) => { const x = lat(s, y), z = zOf(s) + off(s, x, y); return [[x - .002, y, z], [x - .02, y - .004, z], [W - .42, y, z]]; }), p => [0, w - p[1], zOf(a) - p[2]]); }
    if (q > 1 && !(kit > 1) && S.lauf !== 0) {      // umgebördelte Blechkante
      const H = S.lauf ?? .007, G = [], N = [], wm = S.laufM || 'fase', b = S.laufB ?? .024;
      const W0 = []; for (let i = 5; i > 0; i--) W0.push([1, 0, lerp(w, boden(a + R) + .014, i / 5)]); for (let i = 0; i <= 40; i++) { const t = Math.PI * i / 40; W0.push([Math.cos(t), Math.sin(t), w]); } for (let i = 1; i < 6; i++) W0.push([-1, 0, lerp(w, boden(a - R) + .014, i / 5)]);
      for (const [c, n, yc] of W0) {
        const g = [], m = [], e = smooth(yb0 - .02, yb0 + .16, yc + n * R);
        for (const [r, o, k, l] of [[R + b, .0006, 0, 1], [R + b * .72, H * .3 * e, .75, 1], [R + b * .45, H * .92 * e, .35, 1], [R + b * .2, H * e, -.15, 1], [R - .001, H * .55 * e, -1.1, .6], [R - .002, -.014, -1, 0]]) {
          const s = a + c * r, y = yc + n * r, x = lat(s, y), z = zOf(s) + off(s, x, y), nn = pr0.raw('s', z, Math.min(y, sh(s) - .02))?.n || [1, 0, 0]; g.push([x + o, y, z]); m.push(unit([nn[0] * l, nn[1] * l + n * k, nn[2] * l - c * k]));
        }
        G.push(g); N.push(m);
      }
      M.grid(wm, G, [1, .2, 0], true, null, N);
    }
  }
  const pr = pr0, prA = new Projector([M.b.paint, M.b.cabT, M.b.cabS]), PC = S.horn && new Projector([M.b.paint, M.b.cabT, M.b.cabS], corner); if (!mod.only) for (const P of S.gurt || []) M.faerben('paint', 'trim', P.map(p => [zOf(p[0]), p[1]])); pr.lim = prA.lim = L / 2 - .62;

  // ---- Flächen und Öffnungen auf der Haut ----
  let layer = 0; const OUT = { f: [0, 0, 1], r: [0, 0, -1], s: [1, 0, 0], t: [0, 1, 0], c: corner && [corner.s, 0, -corner.c] };
  // Ansicht 'c': Punkte bis 1,5 sind x am Heck, größere sind s an der Seite
  const toCorner = ([v, y, ...r]) => { const z = v < 1.5 ? -(pr.hit('r', v, y) ?? corner.h) : zOf(v), x = v < 1.5 ? v : pr.hit('s', z, y) ?? W; return [corner.a(x, z), y, ...r]; };
  const conv = (view, P) => view === 'c' ? P.map(toCorner) : view === 's' ? P.map(p => [zOf(p[0]), p[1], ...p.slice(2)]) : view === 't' ? P.map(p => [p[0], zOf(p[1]), ...p.slice(2)]) : P;
  const mapV = (view, dep = 0) => (a, b, o) => { const r = pr.at(view, a, b, o); if (r && dep) { const d = OUT[view]; r.p = r.p.map((x, k) => x - d[k] * dep); } return r; };
  const fill = (map, mat, poly, out, mir, o = 0, rowsN = q ? 5 : 3, stepA = .035, uv) => {
    if (q === 1 && /^(glassT|clear|lamp|lens)/.test(mat)) { stepA *= 2; rowsN = Math.ceil(rowsN / 2); }
    const w = Math.max(...poly.map(p => p[0])) - Math.min(...poly.map(p => p[0])), cols = columns(poly, q ? Math.max(4, Math.min(40, Math.round(w / stepA))) : Math.max(3, Math.round(w / .14))), P = [], N = [];
    for (const [a, lo, hi] of cols) { if (hi < lo) continue; const c = [], d = []; for (let k = 0; k <= rowsN; k++) { const p = map(a, lerp(lo, hi, k / rowsN), typeof o === 'function' ? o(a, lerp(lo, hi, k / rowsN)) : o); if (!p) break; c.push(p.p); d.push(p.n); } if (c.length === rowsN + 1) { P.push(c); N.push(d); } }
    if (P.length > 1) M.grid(mat, P, out, mir, uv || ((u, v, p) => out[0] && out[2] ? [corner.a(p[0], p[2]), p[1]] : out[0] ? [p[2], p[1]] : out[1] ? [p[0], p[2]] : [p[0], p[1]]), N);
  };
  const ringS = (map, mat, A, B, out, mir, oa = .003, ob = oa) => {      // Rahmen zwischen zwei gleich langen Polygonen
    const P = [], N = []; for (let i = 0; i <= A.length; i++) { const a = map(...A[i % A.length].slice(0, 2), oa), b = map(...B[i % A.length].slice(0, 2), ob); if (!a || !b) continue; P.push([a.p, b.p]); N.push([a.n, b.n]); } if (P.length > 1) M.grid(mat, P, out, mir, null, N);
  };
  const dens = (P, d = .03) => { const o = []; for (let i = 0; i < P.length; i++) { const a = P[i], b = P[(i + 1) % P.length], k = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / d)); for (let j = 0; j < k; j++) o.push([lerp(a[0], b[0], j / k), lerp(a[1], b[1], j / k)]); } return o; };
  const HOLES = [], inP = (P, x, y) => { let c = false; for (let i = 0, j = P.length - 1; i < P.length; j = i++) if ((P[i][1] > y) !== (P[j][1] > y) && x < (P[j][0] - P[i][0]) * (y - P[i][1]) / (P[j][1] - P[i][1]) + P[i][0]) c = !c; return c; };
  const holed = p => HOLES.some(([v, P]) => v === 'c' ? p[2] < -pr.lim && inP(P, corner.a(p[0], p[2]), p[1]) : (v === 'f' ? p[2] > pr.lim : v === 'r' ? p[2] < -pr.lim : v === 's' ? Math.abs(p[0]) > W * .55 : p[1] > .4) && (v === 's' ? inP(P, p[2], p[1]) : v === 't' ? inP(P, p[0], p[2]) || inP(P, -p[0], p[2]) : inP(P, p[0], p[1]) || inP(P, -p[0], p[1])));
  const isMir = (view, P) => view === 's' || view === 'c' || Math.min(...P.map(p => p[0])) > .001;
  // Flächen an Bug und Heck enden spätestens an der Unterkante der Karosserie
  const unten = view => yb0 + ((view === 'r' ? S.rkR : S.rkF) || 0) + .006, heben = (view, P) => view === 'f' || view === 'r' ? P.map(p => p[1] < unten(view) ? [p[0], unten(view), ...p.slice(2)] : p) : P;
  const patch = (view, mat, poly, o = {}) => { poly = roundPoly(conv(view, heben(view, poly)), o.r ?? 0); if (/^(gloss|trim|carbon|satin|chrome|silver|piano)$/.test(mat)) FLAECHE.push([view, mat, poly]); fill(mapV(view), mat, poly, OUT[view], o.one ? false : isMir(view, poly), (q ? .0025 : .01) + (layer++ % 8) * .0007 + (o.lift || 0)); };
  // Fase: schmaler Lackstreifen, dessen Normale sich in den Spalt neigt. Dadurch fängt jede Fuge Licht wie ein echter Blechspalt
  const kipp = (n, a, b, k) => { const d = unit([b[0] - a[0], b[1] - a[1], b[2] - a[2]]); return unit([n[0] + d[0] * k, n[1] + d[1] * k, n[2] + d[2] * k]); };
  const FLAECHE = [], unter = (view, P) => { const c = P.reduce((a, p) => [a[0] + p[0] / P.length, a[1] + p[1] / P.length], [0, 0]); for (let i = FLAECHE.length - 1; i >= 0; i--) if (FLAECHE[i][0] === view && (inP(FLAECHE[i][2], c[0], c[1]) || inP(FLAECHE[i][2], -c[0], c[1]))) return FLAECHE[i][1]; return 'fase'; };
  if (S.gurt) S.gurt.forEach(P => { const y = P.map(p => p[1]), a = Math.min(...y), b = Math.max(...y); FLAECHE.push([P[0][0] > L / 2 ? 'r' : 'f', 'trim', [[-9, a], [9, a], [9, b], [-9, b]]]); });      // Stoßgürtel zählen für Fasen als schwarzer Kunststoff
  const fasRing = (view, P, mir, w = .007, d0 = 0, k = .95) => {
    if (q < 2) return; const m = mapV(view), A = inset(P, -w - d0), B = d0 ? inset(P, -d0) : P, G = [], N = [];
    for (let i = 0; i <= P.length; i++) { const a = m(...A[i % P.length].slice(0, 2), .0012), b = m(...B[i % P.length].slice(0, 2), .0008); if (!a || !b) continue; G.push([a.p, b.p]); N.push([a.n, kipp(b.n, a.p, b.p, k)]); }
    if (G.length > 2) M.grid(unter(view, P), G, OUT[view], mir, null, N);
  };
  const spalt = (R, out, mir, mat = 'seam') => {      // R = Reihen aus vier Punkten quer zur Fuge: Lack, Kante, Kante, Lack
    M.grid(mat, R.map(r => [r[1].p, r[2].p]), out, mir, null, R.map(r => [r[1].n, r[2].n]));
    M.grid('fase', R.map(r => [r[0].p, r[1].p]), out, mir, null, R.map(r => [r[0].n, kipp(r[1].n, r[0].p, r[1].p, .9)])); M.grid('fase', R.map(r => [r[2].p, r[3].p]), out, mir, null, R.map(r => [kipp(r[2].n, r[3].p, r[2].p, .9), r[3].n]));
  };
  // Knick: gepresste Lichtkante im Blech. Die Form bleibt, nur die Normalen kippen zu beiden Seiten weg. k > 0 = obere Seite schaut nach oben
  const knick = (view, pts, { w = .035, k = .3, k2 = k, m = 'fase' } = {}) => {
    if (q < 2) return; pts = conv(view, rounded(pts.map(p => [p[0], p[1], p[2] ?? .12]), 6).pts); const mir = view === 's' || pts.every(p => p[0] > .001); let A = [], B = [], NA = [], NB = []; const lg = pts.length - 1;
    const flush = () => { if (A.length > 1) { M.grid(m, A, OUT[view], mir, null, NA); M.grid(m, B, OUT[view], mir, null, NB); } A = []; B = []; NA = []; NB = []; };
    let ges = 0; const L0 = [0]; for (let i = 0; i < lg; i++) L0.push(ges += Math.hypot(pts[i + 1][0] - pts[i][0], pts[i + 1][1] - pts[i][1]));
    for (let i = 0; i < lg; i++) {
      const [a, c] = [pts[i], pts[i + 1]], l = L0[i + 1] - L0[i] || 1, n = Math.ceil(l / .035); let nx = -(c[1] - a[1]) / l, ny = (c[0] - a[0]) / l; if (ny < 0 || (Math.abs(ny) < 1e-6 && nx < 0)) { nx = -nx; ny = -ny; }
      for (let j = i ? 1 : 0; j <= n; j++) {
        const x = lerp(a[0], c[0], j / n), y = lerp(a[1], c[1], j / n), t = (L0[i] + l * j / n) / ges, e = smooth(0, .16, t) * smooth(1, .84, t), P = [w, w * .45, 0, -w * .45, -w].map(o => pj0(view, x + nx * o, y + ny * o));
        if (!P.every(Boolean) || imRad(view, x, y) || P.some(v => holed(v.p) || v.n[view === 's' ? 0 : view === 't' ? 1 : 2] * (view === 'r' ? -1 : 1) < .35)) { flush(); continue; }
        const N = (v, f) => kipp(v.n, P[4].p, P[0].p, f * e); A.push(P.slice(0, 3).map(v => v.p)); NA.push([P[0].n, N(P[1], k * .4), N(P[2], k)]); B.push(P.slice(2).map(v => v.p)); NB.push([N(P[2], -k2), N(P[3], -k2 * .4), P[4].n]);
      }
    }
    flush();
  };
  const pj0 = (view, x, y) => pr.at(view, x, y, .0006);
  const imRad = (view, z, y) => view === 's' && AX.some(([a, R, wr]) => (y < wr ? Math.abs(L / 2 - z - a) : Math.hypot(L / 2 - z - a, y - wr)) < R + .006);      // im Radausschnitt ist kein Blech
  const line = (view, pts, w = .0065, mat = 'seam', pj = pr) => {
    if (q > 1 && mat === 'seam') {
      pts = conv(view, pts); const mir = view === 's' || pts.every(p => p[0] > .001), h = w * .42, b = h + .0055; let R = []; const flush = () => { if (R.length > 1) spalt(R, OUT[view], mir); R = []; };
      for (let i = 0; i < pts.length - 1; i++) {
        const [a, c] = [pts[i], pts[i + 1]], l = Math.hypot(c[0] - a[0], c[1] - a[1]) || 1, k = Math.ceil(l / .03), nx = -(c[1] - a[1]) / l, ny = (c[0] - a[0]) / l;
        for (let j = i ? 1 : 0; j <= k; j++) { const x = lerp(a[0], c[0], j / k), y = lerp(a[1], c[1], j / k), r = [b, h, -h, -b].map((o, z) => pj.at(view, x + nx * o, y + ny * o, z % 3 ? .0014 : .0009)), p = r[1]; r.every(Boolean) && !imRad(view, x, y) && !(view === 's' && Math.abs(p.n[0]) < .5) && !(view === 't' && (p.n[1] < .5 || p.p[1] < top(L / 2 - p.p[2]) - .16)) && !r.some(v => holed(v.p)) ? R.push(r) : flush(); }
      }
      return flush();
    }
    if (!q) return; const P = [], N = []; pts = conv(view, pts); const flush = () => { if (P.length > 1) M.grid(mat, [...P], OUT[view], view === 's' || pts.every(p => p[0] > .001), null, [...N]); P.length = N.length = 0; };
    for (let i = 0; i < pts.length - 1; i++) {
      const [a, b] = [pts[i], pts[i + 1]], l = Math.hypot(b[0] - a[0], b[1] - a[1]), k = Math.ceil(l / .035), nx = -(b[1] - a[1]) / l * w / 2, ny = (b[0] - a[0]) / l * w / 2;
      for (let j = i ? 1 : 0; j <= k; j++) { const x = lerp(a[0], b[0], j / k), y = lerp(a[1], b[1], j / k), p = pj.at(view, x + nx, y + ny, .0015), r = pj.at(view, x - nx, y - ny, .0015); if (p && r && !imRad(view, x, y) && !(view === 's' && Math.abs(p.n[0]) < .5) && !(view === 't' && (p.n[1] < .5 || p.p[1] < top(L / 2 - p.p[2]) - .16)) && !holed(p.p)) { P.push([p.p, r.p]); N.push([p.n, r.n]); } else if (P.length > 1) { flush(); } else P.length = N.length = 0; }
    }
    flush();
  };
  const SKIN = ['paint', 'gloss', 'trim', 'chrome', 'paint2', 'carbon', 'grille', 'tail', 'seam', 'silver'];
  const hole = (view, P, mir) => {
    HOLES.push([view, P]); const lim = pr.lim, c = view === 'f' ? (x, y, z) => z > lim : view === 'r' || view === 'c' ? (x, y, z) => z < -lim : view === 's' ? x => Math.abs(x) > W * .55 : (x, y) => y > .4, A = [P]; if (mir && view !== 's' && view !== 'c') A.push(P.map(p => [-p[0], p[1]]));
    for (const Q of A) M.cut(SKIN, view, Q, c);
  };
  const walls = (view, P, dep, mat, mir) => { const d = OUT[view], R = []; for (const p of [...P, P[0]]) { const a = pr.at(view, p[0], p[1], 0); if (a) R.push([a.p, a.p.map((x, k) => x - d[k] * dep)]); } if (R.length > 2) { let cx = 0, cy = 0; for (const r of R) { cx += r[0][0] / R.length; cy += r[0][1] / R.length; } M.grid(mat, R, view === 's' ? A => [0, cy - A[1], 0] : A => [cx - A[0], cy - A[1], 0], mir); } };
  const strip = (view, P, y, h, dep, mat, mir, vert) => {   // Leiste quer durch eine Öffnung
    const X = []; for (let i = 0; i < P.length; i++) { const a = P[i], b = P[(i + 1) % P.length], j = vert ? 0 : 1; if ((a[j] - y) * (b[j] - y) <= 0 && a[j] !== b[j]) X.push(lerp(a[1 - j], b[1 - j], (y - a[j]) / (b[j] - a[j]))); } if (X.length < 2) return;
    const x0 = Math.min(...X), x1 = Math.max(...X); fill(mapV(view, dep), mat, vert ? [[y - h / 2, x0], [y + h / 2, x0], [y + h / 2, x1], [y - h / 2, x1]] : [[x0, y - h / 2], [x1, y - h / 2], [x1, y + h / 2], [x0, y + h / 2]], OUT[view], mir, 0, 2);
  };
  const disc = (view, x, y, r, dep, mat, mir, h = 0, sg = 18) => {   // Scheibe oder Linse, Blick nach vorn/hinten
    const a = pr.at(view, x, y), b = pr.at(view, x + r * .8 * Math.sign(x || 1), y); if (!a) return; const d = view === 'f' ? 1 : -1, z = (view === 'f' ? Math.min(a.p[2], b ? b.p[2] : 9) : Math.max(a.p[2], b ? b.p[2] : -9)) - d * dep;
    const g = h ? new THREE.SphereGeometry(r, sg, 6, 0, 6.2832, 0, 1.571).rotateX(d * Math.PI / 2).scale(1, 1, h / r) : new THREE.CircleGeometry(r, sg).rotateY(d > 0 ? 0 : Math.PI);
    for (const e of mir ? [1, -1] : [1]) M.geo(mat, g, new THREE.Matrix4().setPosition(x * e, y, z), true);
  };
  const tube = (view, x, y, r0, r1, dep, len, mat, mir, sg = 22) => {
    const a = pr.at(view, x, y), b = pr.at(view, x + r0 * .8 * Math.sign(x || 1), y); if (!a) return; const d = view === 'f' ? 1 : -1, z = (view === 'f' ? Math.min(a.p[2], b ? b.p[2] : 9) : Math.max(a.p[2], b ? b.p[2] : -9)) - d * dep;
    const g = new THREE.LatheGeometry([[r1, -len], [r1 * .9 + r0 * .1, -len * .5], [r0, 0], [r0 + .003, -.001], [r0 + .004, -len]].map(p => new THREE.Vector2(p[0], p[1])), sg).rotateX(d * Math.PI / 2);
    for (const e of mir ? [1, -1] : [1]) M.geo(mat, g, new THREE.Matrix4().setPosition(x * e, y, z));
  };
  const lamp = (view, poly, o = {}) => {
    let P = roundPoly(conv(view, poly), o.r ?? .014); const mir = isMir(view, P), out = OUT[view];
    if (!q) return patch(view, view === 'r' || view === 'c' ? 'tail' : 'lens', poly);
    P = dens(P); const dep = o.d ?? .055, c = P.reduce((a, p) => [a[0] + p[0] / P.length, a[1] + p[1] / P.length], [0, 0]), rx = Math.max(...P.map(p => Math.abs(p[0] - c[0]))), ry = Math.max(...P.map(p => Math.abs(p[1] - c[1])));
    hole(view, P, mir); const back = { dark: 'lampd', red: 'lampr' }[o.h] || 'lampc'; walls(view, P, dep, back, mir);
    fill(mapV(view, dep), o.h === 'flute' ? 'lens' : back, inset(P, -.004), out, mir, 0, 6, .025);
    for (const e of o.in || []) {
      const [k, a, b, r, z] = e;
      if (k === 'P') { tube(view, a, b, r, r * .72, .012 + (z || 0), .03, 'chrome', mir); disc(view, a, b, r * .74, .03 + (z || 0), 'led', mir, r * .42); }
      else if (k === 'R') { tube(view, a, b, r, r * .25, .01 + (z || 0), .038, 'lampc', mir, 26); disc(view, a, b, r * .3, .04 + (z || 0), 'led', mir, r * .3); }
      else if (k === 'X') { tube(view, a, b, r, r * .8, .006 + (z || 0), .02, 'chrome', mir); disc(view, a, b, r * .86, .012 + (z || 0), 'ledw', mir); }
      else if (k === 'H') { const Q = half(half(inset(P, e[5] ?? .007), p => p[1] - a), p => b - p[1]); fill(mapV(view, z), r, Q, out, mir, 0, 4, .02); }      // Lampenumriss zwischen zwei Höhen
      else if (k === 'O') { const [m] = conv(view, [[a, b]]), C = d => circ(m[0], m[1], d * (view === 'c' ? 1.35 : 1), d, 32); z ? ringS(mapV(view, e[6]), e[5], C(r), C(r - z), out, mir, 0) : fill(mapV(view, e[6]), e[5], C(r), out, mir, 0, 6, .012); }      // Kreis oder Ring
      else { const Q = a ? roundPoly(conv(view, a), .005) : inset(P, .006); fill(mapV(view, (b ?? .012) * (k === 'T' && !(b < .01) ? 1.6 : .7)), { L: 'led', A: 'amber', C: 'chrome', D: 'lampd', T: 'tail', W: 'ledw', B: 'paint2', K: 'lens', G: 'tails', U: 'refl', Y: 'lensw' }[k], Q, out, mir, 0, 3, .02); }
    }
    const bulge = o.bulge || 0; fill(mapV(view), 'clear', inset(P, -.001), out, mir, bulge ? (a, b) => .001 + bulge * Math.sqrt(Math.max(0, 1 - ((a - c[0]) / rx) ** 2 - ((b - c[1]) / ry) ** 2)) : .001, 6, .025);
    if (o.bz) ringS(mapV(view), o.bm || 'chrome', inset(P, -o.bz), P, out, mir, .002, .009);
    else { ringS(mapV(view), 'seam', inset(P, -.0035), P, out, mir, .0015); fasRing(view, P, mir, .006, .0035); }
    if (mod.brow && view === 'f' && ry > .035) { const y1 = Math.max(...P.map(p => p[1])), y0 = Math.min(...P.map(p => p[1])), cx = Math.abs(c[0]), cut = p => p[1] - (y1 - (y1 - y0) * .34 + (cx > .1 ? .35 * clamp(Math.abs(p[0]) - cx, -.12, .12) * (y1 - y0) / .16 : 0)); const Q = half(inset(P, -.004), cut); if (Q.length > 2) fill(mapV(view), 'paint', Q, out, mir, .009, 4, .025); }
  };
  const grille = (view, poly, o = {}) => {
    if (!q) return patch(view, o.m || 'grille', poly);
    const P = dens(roundPoly(conv(view, heben(view, poly)), o.r ?? .012)), mir = isMir(view, P), out = OUT[view], d = o.d ?? .045; hole(view, P, mir); walls(view, P, d, o.wm || 'trim', mir); fill(mapV(view, d), o.m || 'grille', inset(P, -.004), out, mir, 0, 5);
    const ys = P.map(p => p[1]), xs = P.map(p => p[0]), y0 = Math.min(...ys), y1 = Math.max(...ys), x0 = Math.min(...xs), x1 = Math.max(...xs), bd = o.bd ?? .01;
    for (let i = 1; i <= (o.bars || 0); i++) strip(view, P, lerp(y0, y1, i / (o.bars + 1)), o.bh ?? .008, bd, o.bm || 'trim', mir);
    for (let i = 1; i <= (o.vb || 0); i++) strip(view, P, lerp(x0, x1, i / (o.vb + 1)), o.bh ?? .008, bd, o.bm || 'trim', mir, 1);
    if (o.fr) { ringS(mapV(view), o.fm || 'chrome', inset(P, -o.fr), P, out, mir, .002, .008); } else fasRing(view, P, mir, .009);
  };
  // Nebelleuchte: Topf mit Reflektor, Birne und gewölbtem Glas statt weißer Fläche
  const nebel = (view, poly) => {
    const P = conv(view, poly), xs = P.map(p => p[0]), ys = P.map(p => p[1]), rx = (Math.max(...xs) - Math.min(...xs)) / 2, ry = (Math.max(...ys) - Math.min(...ys)) / 2, x = Math.min(...xs) + rx, y = Math.min(...ys) + ry, mir = isMir(view, P);
    if (rx / ry < 1.35 && ry / rx < 1.35) { const r = Math.min(rx, ry); tube(view, x, y, r * 1.22, r * 1.05, -.002, .03, 'trim', mir); tube(view, x, y, r * 1.04, r * .35, .002, .03, 'lampc', mir, 26); disc(view, x, y, r * .34, .026, 'ledw', mir, r * .3); disc(view, x, y, r * 1.02, .004, 'clear', mir, r * .22, 24); }
    else lamp(view, poly, { d: .028, r: .008, in: ry < .02 ? [['W', 0, .012]] : [['X', x, y, Math.min(rx, ry) * .8, .006], ...(rx > ry * 2 ? [['X', x - rx * .5, y, ry * .7, .008], ['X', x + rx * .5, y, ry * .7, .008]] : [])] });
  };
  for (const [v, mat, poly, o] of S.det || []) mat === 'LAMP' ? lamp(v, poly, o) : mat === 'HOLE' ? grille(v, poly, o) : mat === 'LINE' ? line(v, poly, o) : mat === 'KNICK' ? knick(v, poly, o) : mat === 'ledw' && v === 'f' && q ? nebel(v, poly) : patch(v, mat, poly, o);

  // ---- Gepresste Kanten, Schweller und Diffusor, je nach Baujahr ----
  if (q > 1 && !mod.only) {
    const y0 = S.y ?? 2000, neu = y0 >= 1992, K = S.kanten ?? {}, sa = sf + RF, sb = sr - RR, dl = yb0 + (S.dl ?? .1);
    if (K.s !== 0 && neu) { const [a, b, k] = K.s || [dl + .075, dl + .12, .3], frei = (S.det || []).every(d => { if (d[0] !== 's' || d[1] === 'LINE' || d[1] === 'HOLE') return true; const X = d[2].map(p => p[0]), Y = d[2].map(p => p[1]); return Math.max(...X) - Math.min(...X) < .5 || Math.min(...Y) > b + .06 || Math.max(...Y) < a - .06; }); if (K.s || frei) knick('s', [[sa + .09, a], [lerp(sa, sb, .55), lerp(a, b, .45)], [sb - .05, b]], { w: .045, k, k2: k * .7 }); }
    if (K.r !== 0 && neu) { const o = S.bl?.[1] || .5; let y = K.r?.[0] ?? lerp(yb0 + (S.rkR || 0), o, .52); if (!K.r) for (const d of S.det || []) if (d[0] === 'r' && d[1] !== 'LINE' && Math.max(...d[2].map(p => Math.abs(p[0]))) > .35) { const Y = d[2].map(p => p[1]); if (Math.min(...Y) < y + .06 && Math.max(...Y) > y - .05) y = Math.max(...Y) + .055; } if (y < o - .03) knick('r', [[-W * .84, y + .03], [-W * .5, y], [W * .5, y], [W * .84, y + .03]], { w: .035, k: K.r?.[1] ?? .28 }); }
    if (K.f !== 0 && neu) knick('f', [[W * (K.f?.[0] ?? .93), .2], [W * (K.f?.[1] ?? .9), .34], [W * (K.f?.[2] ?? .82), (S.bl?.[0] || .44) - .03]], { w: .03, k: .3 });
    if (S.schw !== 0 && neu && !(kit > 1)) {      // Schweller mit eigener Kante, tritt unten leicht heraus
      const [o, h] = S.schw || [.02, .075], n = 18, P = [], N = [], a = sa + .012, b = sb - .012;
      for (let i = 0; i <= n; i++) { const t = i / n, s = lerp(a, b, t), e = .35 + .65 * smooth(0, .12, t) * smooth(1, .88, t) + .25 * t, x0 = lat(s, yb0 + h), x1 = lat(s, yb0 + .02), z = zOf(s); P.push([[x0 + .001, yb0 + h + .006, z], [x0 + o * .75 * e, yb0 + h - .008, z], [x1 + o * e + .004, yb0 + .02, z], [x1 + o * e - .006, yb0 - .008, z], [x1 - .06, yb0 - .008, z]]); N.push([unit([.35, .94, 0]), unit([.93, .36, 0]), unit([.99, -.1, 0]), unit([.7, -.7, 0]), [0, -1, 0]]); }
      M.grid(S.schwM || 'paint', P, [1, 0, 0], true, null, N); for (const p of [P[0], P[n]]) M.grid(S.schwM || 'paint', [p, p.map(v => [W - .1, v[1], v[2]])], [0, 0, p === P[0] ? 1 : -1]);
    }
    if (S.diffu !== 0 && y0 >= 1998 && !mod.diff) {      // Diffusor mit Finnen; vorhandene dunkle Fläche nutzen, sonst eine anlegen
      const yd = yb0 + (S.rkR || 0); let D = (S.det || []).filter(d => d[0] === 'r' && /^(trim|carbon|gloss|HOLE)$/.test(d[1])).map(d => { const X = d[2].map(p => Math.abs(p[0])), Y = d[2].map(p => p[1]); return [Math.min(...d[2].map(p => p[0])), Math.max(...X), Math.min(...Y), Math.max(...Y)]; }).find(d => d[0] < -.4 && d[2] < yb0 + .2 && d[3] < .5);
      if (!D) { const w = W * (S.diffu?.[0] ?? .62), h = S.diffu?.[1] ?? .1; patch('r', S.diffu?.[2] || 'trim', [[-w * 1.06, yd - .02], [w * 1.06, yd - .02], [w, yd + h * .7], [w * .9, yd + h], [-w * .9, yd + h], [-w, yd + h * .7]], { r: .02 }); D = [-w, w, yd, yd + h]; }
      const ph = D[3] - D[2], fr = [.11, .3].filter(f => !(S.ex || []).some(e => Math.abs(Math.abs(e[0]) - f) < (e[3] ?? e[1] ?? .04) + .02)); for (const x of fr) for (const e of [1, -1]) { const y = D[2] + ph * .42, h = pr.hit('r', x, y); if (h !== null) M.box('satin', x * e, y - .012, -h + .012, .012, ph * .8, .06, -.12); }
    }
  }

  // ---- Scheiben ----
  const mapS = (a, b, o) => { const f = (z, y) => latG(L / 2 - z, y), x = f(a, b), n = unit([1, -(f(a, b + .01) - f(a, b - .01)) / .02, -(f(a + .01, b) - f(a - .01, b)) / .02]); return { p: [x + n[0] * o, b + n[1] * o, a + n[2] * o], n }; };
  const mapT = (a, b, o) => { const i = iOf(b); return { p: T(i, a, o), n: Tn(i, a) }; };      // a = u, b = Bogenlänge
  const gl = q ? 'glassT' : 'glass';
  const winT = (a0, a1, ub, ut, fr, r = .05) => {   // Front- und Heckscheibe in (u, Bogenlänge)
    const k = wT * 1.12, m = P => P.map(p => [p[0] / k, p[1]]), O = dens(roundPoly([[-ub * k, a0], [ub * k, a0], [ut * k, a1], [-ut * k, a1]], r), .05), I = inset(O, fr);
    if (q) M.cut(['cabT'], 'uv', m(inset(O, fr * .5))); const up = [0, 1, 0]; ringS(mapT, 'gloss', m(O), m(I), up, false, .002, .002); fill(mapT, gl, m(inset(I, -.004)), up, false, .0015, 6, .05, (u, v) => [v, u]);
  };
  const mk = C.marks, aW = arc[mk[1]], last = mk.length - 1, aR0 = arc[mk[last - 1]], aR1 = arc[arc.length - 1], ws = S.ws || {}, rw = S.rw || {};
  winT(aW * (ws.a ?? .07), aW * (ws.b ?? .97), ws.u ?? .93, ws.v ?? .91, ws.f ?? .022);
  if (q > 1) {
    const a0 = arc[mk[0]] + .004, a1 = aW * (ws.a ?? .07) + .004, u = (ws.u ?? .93) * .97; if (!S.noCowl && !mod.only) fill(mapT, 'trim', [[-u, a0], [u, a0], [u, a1], [-u, a1]], [0, 1, 0], false, .005, 3, .06);
    const lineT = (pts, w = .006) => { const h = w * .42, b = h + .0055, k = wT, R = []; for (let i = 0; i < pts.length - 1; i++) { const [a, c] = [pts[i], pts[i + 1]], l = Math.hypot((c[0] - a[0]) * k, c[1] - a[1]) || 1, m = Math.ceil(l / .04), nx = -(c[1] - a[1]) / l / k, ny = (c[0] - a[0]) * k / l; for (let j = i ? 1 : 0; j <= m; j++) { const x = lerp(a[0], c[0], j / m), y = lerp(a[1], c[1], j / m); R.push([b, h, -h, -b].map((o, z) => mapT(x + nx * o, y + ny * o, z % 3 ? .0014 : .0009))); } } spalt(R, [0, 1, 0], pts[0][0] === pts[pts.length - 1][0]); };
    if (!S.soft && S.dachF !== 0) lineT([[S.dachF ?? .88, aW + .02], [S.dachF ?? .88, aR0 - .02]], .008);
    if (S.klappe) lineT([[-.8, aR0 + .012], [.8, aR0 + .012]]);
    if ((S.y ?? 2000) >= 1992 && !S.noRear && S.brems !== 0 && !S.rsp?.[4]) fill(mapT, 'tail', [[-.13, lerp(aR0, aR1, rw.a ?? .08) + .035], [.13, lerp(aR0, aR1, rw.a ?? .08) + .035], [.13, lerp(aR0, aR1, rw.a ?? .08) + .05], [-.13, lerp(aR0, aR1, rw.a ?? .08) + .05]], [0, 1, 0], false, .0006, 2, .05);
  }
  if (!S.noRear) winT(lerp(aR0, aR1, rw.a ?? .08), lerp(aR0, aR1, rw.b ?? .9), rw.v ?? .84, rw.u ?? .86, rw.f ?? .025);
  const dlo = S.dlo && (Array.isArray(S.dlo[0][0]) ? S.dlo : [S.dlo]);
  // Höhen <= 0 zählen ab Dachlinie, kleine positive ab Gürtellinie
  const roofY = s => { for (let i = 0; i < cp.length - 1; i++) if (s >= cp[i][0] && s <= cp[i + 1][0]) return lerp(cp[i][1], cp[i + 1][1], (s - cp[i][0]) / (cp[i + 1][0] - cp[i][0] || 1)); return belt(s); };
  const rel = P => P.map(([s, y, r]) => { const v = y <= 0 ? roofY(s) + y : y < .3 ? belt(s) + y : y; return r === undefined ? [s, v] : [s, v, r]; });
  if (dlo) dlo.map(rel).forEach((D, di) => {
    const O = dens(roundPoly(conv('s', D), S.dr ?? .03), .05), fr = S.df ?? .014, I = inset(O, fr), sd = [1, 0, 0], ch = S.chromeW;
    if (ch) ringS(mapS, 'chrome', inset(O, -.012), O, sd, true, .003, .005); ringS(mapS, 'gloss', O, I, sd, true, .002, .003);
    let panes = [I]; const B = (di ? [] : S.bpil) || [];      // [s unten, s oben, Breite, Material]
    for (const [b0, b1, w, mt] of B) {
      const y0 = Math.min(...I.map(p => p[1])), y1 = Math.max(...I.map(p => p[1])), ln = (o, sg) => p => sg * (p[0] - (zOf(lerp(b0, b1, (p[1] - y0) / (y1 - y0))) + o)), nx = [];
      for (const p of panes) { const a = half(p, ln(w / 2, 1)), c = half(p, ln(-w / 2, -1)), m = half(half(p, ln(w / 2, -1)), ln(-w / 2, 1)); if (a.length > 2) nx.push(a); if (c.length > 2) nx.push(c); if (m.length > 2) fill(mapS, mt || 'gloss', m, sd, true, .0035, 6, .03); }
      panes = nx;
    }
    for (const p of panes) { if (q) M.cut(['cabS'], 's', inset(p, .004), (x, y) => y > .4); fill(mapS, gl, p, sd, true, .0015, 6, .06, (u, v) => [u, v]); }
  });
  if (q > 1 && !S.mid && !mod.only) for (const x of [.28, -.28]) { const z = zOf(s0 - .1), y = pr0.hit('t', x, z); if (y) M.soft('trim', x, y + .004, z, .03, .014, .022, .7, 0, 0, 0, 8); }
  if (S.sunroof) { const P = roundPoly([[-.6, lerp(aW, aR0, .2)], [.6, lerp(aW, aR0, .2)], [.6, lerp(aW, aR0, .85)], [-.6, lerp(aW, aR0, .85)]], .06); fill(mapT, 'gloss', P, [0, 1, 0], false, .002, 6); }
  for (const c of S.cabd || []) fill(c[0] === 't' ? mapT : mapS, c[1], roundPoly(c[0] === 't' ? c[2].map(p => [p[0], lerp(0, aR1, p[1])]) : conv('s', rel(c[2])), c[3] ?? .01), c[0] === 't' ? [0, 1, 0] : [1, 0, 0], c[0] === 's', .0045 + (layer++ % 5) * .0006, 6);

  // ---- Innenraum ----
  const seatS = S.seat ?? lerp(gh[1][0], gh[2][0], .5) + .32;
  if (q) {
    const roofAt = s => { for (let i = 1; i < cp.length; i++) if (cp[i][0] >= s) return lerp(cp[i - 1][1], cp[i][1], (s - cp[i - 1][0]) / (cp[i][0] - cp[i - 1][0])); return belt(s); };
    const fp = [], bk = [], sE = Math.min(s9 - .03, L - .32), prC = new Projector([M.b.cabT, M.b.cabS]), FX = [];      // Innenraumöffnung nur dort, wo die Kabine sie wirklich überdeckt
    for (let i = 0; i <= 26; i++) { const s = lerp(s0 + .03, sE, i / 26), z = zOf(s); let x = Math.max(.2, latG(s, belt(s)) - .035); while (x > .02) { const c = prC.hit('t', x, z), b = pr0.hit('t', x, z); if (c !== null && (b === null || c > b + .03)) break; x -= .02; } if (x > .03) { FX.push([s, x]); fp.push([x, z]); bk.unshift([-x, z]); } }
    M.cut(['paint', 'trim'], 't', [...fp, ...bk], (x, y, z) => y > sh(L / 2 - z) - .05 && L / 2 - z > s0 && L / 2 - z < s9);
    const yB = belt(seatS), yF = yb0 + .12, ie = (() => { let e = Math.min(sE - .02, seatS + (S.two2 ? .55 : 1.25)); if (!S.two2) while (e > seatS + .75 && roofAt(e) - rd < yF + .86) e -= .03; return e; })(), rk = Math.min(1, (roofAt(ie) - rd - yF - .05) / .78), da = s0 + (S.dash ?? .38);
    { const a = da - .25, b = Math.min(ie + .25, L - .36); M.box('inner', 0, yF, zOf((a + b) / 2), wB * 2 - .1, .04, b - a); } M.box2('inner', wB - .015, (yF + yB) / 2, zOf((s0 + ie) / 2 + .05), .03, yB - yF - .03, ie - s0 - .1);
    M.soft('inner', 0, belt(da) - .09, zOf(da - .02), wB * 1.96, .24, .5, .4); M.box('inner', 0, belt(da) - .2, zOf(s0 + .15), wB * 1.9, .1, .5); M.box('inner', 0, (yF + yB) / 2 - .02, zOf(ie), wB * 1.9, yB - yF - .04, .04); { const F = FX.filter(f => f[0] > ie - .1); if (F.length > 1) M.grid('inner', F.map(([s, x]) => [[x + .01, belt(s) - .035, zOf(s)], [0, belt(s) - .03, zOf(s)]]), [0, 1, 0]); }
    M.soft('inner', 0, yF + .16, zOf(seatS - .25), .2, .3, 1.0, .35);
    const seat = (x, s, wd = .5) => { const y = yF + .1 + (S.sy || 0), k = clamp((Math.min(roofAt(s + .1), roofAt(s + .34)) - rd - .06 - y) / .87, .55, 1); M.soft('seat', x, y + .1, zOf(s - .2), wd, .19, .52, .5, -.12); M.soft('seat', x, y + .43 * k, zOf(s + .14), wd * .96, .62 * k, .17, .5, -.3); M.soft('seat', x, y + .77 * k, zOf(s + .24), wd * .5, .17, .1, .55, -.2); };
    if (q > 1) for (const x of [.37, -.37]) for (const e of [1, -1]) { M.soft('seat', x + e * .21, yF + .27, zOf(seatS - .16), .09, .13, .46, .6, -.12); M.soft('seat', x + e * .2, yF + .52, zOf(seatS + .11), .1, .44, .16, .6, -.3); }
    if (q > 1) { const z = zOf(da + .17), y = belt(da); M.soft('inner', .37, y + .005, zOf(da + .12), .4, .12, .22, .5); for (const e of [-.075, .075]) M.geo('anzeige', new THREE.CircleGeometry(.05, 18), new THREE.Matrix4().makeRotationY(Math.PI).multiply(new THREE.Matrix4().makeRotationX(.25)).setPosition(.37 + e, y + .012, z - .062)); if ((S.y ?? 0) >= 2008) M.box('schirm', 0, y - .0, z - .03, .26, .13, .012, .15); else M.box('trim', 0, y - .12, z - .03, .2, .1, .012, .15); }
    seat(.37, seatS); seat(-.37, seatS); if (!S.two2) { M.soft('seat', 0, yF + .22, zOf(ie - .33), wB * 1.6, .18, .46, .4, -.1); M.soft('seat', 0, yF + .5 * rk, zOf(ie - .08), wB * 1.6, .5 * rk, .16, .4, -.3); }
    { const t = new THREE.TorusGeometry(.18, .014, 6, 22), m = new THREE.Matrix4().compose(new THREE.Vector3(.37, belt(da) - .03, zOf(da + .3)), new THREE.Quaternion().setFromEuler(new THREE.Euler(.42, 0, 0)), new THREE.Vector3(1, 1, 1)); M.geo('inner', t, m); M.geo('inner', new THREE.BoxGeometry(.34, .035, .02), m); M.geo('inner', new THREE.BoxGeometry(.05, .18, .02).translate(0, -.08, 0), m); }
    const i0 = idx.findIndex(i => i >= mk[1] - 1), i1 = idx.findIndex(i => i >= mk[last - 1]); if (i1 > i0) M.grid('inner', idx.slice(i0, i1 + 1).map(i => [1, .5, 0].map(u => { const p = T(i, u * .97); return [p[0], p[1] - .022, p[2]]; })), [0, -1, 0]);
    M.soft('inner', 0, gh[1][1] - .11, zOf(gh[1][0] + .02), .22, .06, .03, .5);
  }

  // ---- Fugen: Türen, Haube, Heck, Stoßfänger, Tankdeckel ----
  const weich = P => rounded(P, 5).pts;
  for (const d of S.doors || []) { const [a, b, a1, b1] = d, lo = yb0 + (S.dl ?? .1), up = s => belt(s) - .005; line('s', weich([[a + .02, up(a)], [a1 ?? a, lerp(lo, up(a), .5)], [(a1 ?? a) + .015, lo + .04], [(a1 ?? a) + .06, lo], [b - .12, lo], [(b1 ?? b) - .03, lo + .05], [b1 ?? b, lerp(lo, up(b), .45)], [b, up(b)]].map(p => [...p, .07]))); }
  const hd0 = S.handle || {}; if (hd0 !== 'none') for (const d of (S.doors || [])) {
    const [ho, hy] = hd0.p || [.17, .1], s = d[1] - ho, y = belt(s) - hy, r = pr.at('s', zOf(s), y); if (!r || !q) continue;
    if (hd0.t !== 'bar') patch('s', 'seam', rect(s - .075, y - .025, s + .075, y + .022), { r: .02 }); const ry = Math.atan2(r.n[2], r.n[0]);
    for (const e of [1, -1]) M.soft(hd0.m || 'paint2', (r.p[0] + (hd0.t === 'bar' ? .022 : .004)) * e, y + .004, r.p[2], hd0.t === 'bar' ? .018 : .02, .026, .17, .5, 0, -ry * e * .9, 0, 10);
  }
  if (!S.mid || S.hood) { const h = S.hood || [.2, gh[0][0] - .06], hw = W * (S.hoodW ?? .8), h1 = W * (S.hoodN ?? (S.hoodW ?? .8) - .06); line('t', weich([[h1 * .9, h[0] + .02], [h1, h[0] + .07, .04], [hw, h[0] + .45, .3], [hw * (S.hoodB ?? .98), h[1] + .05]])); const f = [-1, -.5, 0, .5, 1].map(u => [u * h1 * .9, h[0] - .03 * (1 - u * u) + .02]); if (!S.gurt?.some(P => P[0][0] < 1)) line('t', f); }
  const tr = S.trunk; if (tr) { const hw = W * (S.trW ?? .72); line('t', [[hw, tr[0]], [hw * .99, tr[1]]]); line('t', [[-hw, tr[0]], [hw, tr[0]]]); if (tr[2]) { line('r', [[hw * .99, top(tr[1]) - .03], [hw * .97, tr[2]], [hw * .9, tr[2]]]); line('r', [[-hw * .9, tr[2]], [hw * .9, tr[2]]]); } }
  const bl = [...(S.bl || [.42, .42])]; for (const e of S.det || []) if (e[1] === 'LINE' && (e[0] === 'f' || e[0] === 'r')) { const y = e[2].map(p => p[1]), k = e[0] === 'f' ? 0 : 1; if (bl[k] && Math.max(...y) - Math.min(...y) < .01 && Math.max(...e[2].map(p => p[0])) > W * .7) bl[k] = y[0]; } if (bl[0]) { const d = Math.sqrt(Math.max(.02, RF * RF - (bl[0] - wrF) ** 2)); line('s', [[.15, bl[0]], [sf - d - .012, bl[0]]]); } if (bl[1]) { const d = Math.sqrt(Math.max(.02, RR * RR - (bl[1] - wrR) ** 2)); line('s', [[sr + d + .012, bl[1]], [L - .15, bl[1]]]); }
  if (S.fuel) line('s', Array.from({ length: 17 }, (_, i) => [S.fuel[0] + Math.cos(i / 8 * Math.PI) ** 1 * .075, S.fuel[1] + Math.sin(i / 8 * Math.PI) * .07]), .005);
  if (S.ind) patch('s', S.ind[3] || 'amber', rect(S.ind[0], S.ind[1], S.ind[0] + (S.ind[2] || .06), S.ind[1] + .024), { r: .008, lift: .004 });

  // ---- Anbauteile am Rand entlang (Tuning) ----
  // mod.only: nur Anbauteile liefern, für fertig modellierte Karosserien (ownbody.js)
  const extra = {}, mark = () => Object.fromEntries(Object.entries(M.b).map(([k, b]) => [k, [b.p.length, b.i.length]])), keep = m0 => { for (const k in M.b) { const b = M.b[k], [p0, i0] = m0[k] || [0, 0]; if (b.i.length === i0) continue; const e = extra[k] ??= { p: [], n: [], uv: [], i: [] }, o = e.p.length / 3 - p0 / 3; for (let i = p0; i < b.p.length; i++) { e.p.push(b.p[i]); if (b.n[i / 3 | 0] !== undefined && i % 3 === 0) e.n[e.p.length / 3 | 0] = b.n[i / 3]; } for (let i = p0 / 3 * 2; i < b.uv.length; i++) e.uv.push(b.uv[i]); for (let i = i0; i < b.i.length; i++) e.i.push(b.i[i] + o); } };
  let mk0 = mark();
  const rim = (front, y, o) => Array.from({ length: 25 }, (_, i) => { const u = 1 - i / 12, x = u * lat(front ? .02 : L - .02, y) * .985, s = front ? 0 : L; return [x * (1 + o * .25), y, zOf(s) + off(s, x, y) + (front ? o : -o)]; });
  const blade = (front, y, o, t, mat) => { const a = rim(front, y, o), b = rim(front, y, -.12); M.grid(mat, [b.map(p => [p[0], y + t, p[2]]), a.map(p => [p[0], y + t, p[2]]), a.map(p => [p[0], y, p[2]]), b], (A) => [0, A[1] > y + t / 2 ? 1 : -1, 0], false); };
  const lip = Math.max(mod.lip | 0, S.lip | 0), sk = Math.max(mod.skirt | 0, S.skirt | 0), df = Math.max(mod.diff | 0, S.diff | 0), lm = mod.lip ? 'carbon' : S.lipM || 'trim';
  if (lip) { blade(1, yb0 + (S.rkF || 0) - .022, .02 + lip * .025, .02, lm); if (lip > 1 && mod.lip) M.box2('carbon', W * .84, yb0 + .11, zOf(.12) - bowF * .7, .012, .12, .2, 0, -.3); if (lip > 2) M.box2('carbon', W * .9, yb0 + .24, zOf(.17) - bowF * .8, .16, .012, .16, .2, -.35); }
  if (q > 1 && !mod.only) {
    if (!lip && S.kante !== 0) blade(1, yb0 + (S.rkF || 0) - .012, .004, .018, 'trim'); if (!df && S.kante !== 0) blade(0, yb0 + (S.rkR || 0) - .012, .002, .018, 'trim');
    if (!S.mid && !S.heckmotor && (S.ex?.[0]?.[2] ?? 0) < yb0 + .15 && (S.ex?.[0]?.[1] ?? 1) > .02) { const ty = yb0 + .055, tz = L - Math.min(.42, S1 * .75), ex0 = (S.ex || [[.5]])[0][0]; M.soft('satin', 0, ty, zOf(tz), W * 1.05, .15, .24, .45, 0, 0, 0, 18); const ty1 = S.exY ?? yb0 + (S.rkR || 0) * .8 + .04, eh = pr.hit('r', Math.max(Math.abs(ex0), .001), ty1), se = Math.min(L - .08, eh === null ? L : L / 2 + eh - .03); if (se > tz + .02) for (const e of ex0 < 0 ? [-1] : [1, -1]) { const g = new THREE.CylinderGeometry(.026, .026, se - tz, 10).rotateX(Math.PI / 2); M.geo('satin', g, new THREE.Matrix4().setPosition(Math.abs(ex0) * e, ty1, zOf((tz + se) / 2))); } }
    for (const e of [1, -1]) M.box('trim', e * W * .6, yb0 + .02, zOf(sr), .06, .06, .5);
  }
  const RM = Math.max(RF, RR); if (sk) M.box2(mod.skirt ? 'carbon' : S.lipM || 'trim', W * .955 + (kit ? .04 : 0), yb0 + .005, zOf((sf + sr) / 2), .1 + sk * .02, .028, S.wb - RM * 2 - .02);
  if (sk > 1) M.box2('carbon', W + .02 + (kit ? .05 : 0), yb0 + .06, zOf(sr - RR - .12), .014, .11, .2);
  if (df) { const yd = boden(L - .2) - .035; M.box('carbon', 0, yd + .02, zOf(L - .16), W * 1.25, .02, .32, .22); for (let i = -2; i <= 2; i++) M.box('carbon', i * W * .22, yd + .02, zOf(L - .14), .012, .09 + df * .02, .28); }
  // Verschraubte Verbreiterungen
  if (kit === 2) for (const [a, w, R, wr] of [[sf, .06, RF, wrF], [sr, .08, RR, wrR]]) {
    const P = []; for (let i = 0; i <= 22; i++) { const t = -.16 + (Math.PI + .32) * i / 22, c = Math.cos(t), n = Math.sin(t), pf = [[R + .115, 0], [R + .1, .3], [R + .06, .85], [R + .015, 1], [R - .012, .92], [R - .012, -.6]]; P.push(pf.map(([r, k]) => { const s = a - c * r, y = wr + n * r, e = pr.hit('s', zOf(s), Math.min(y, sh(s) - .03)) ?? W; return [Math.max(W * .9, Math.min(e, W * 1.04)) + (k > 0 ? k * w : k < 0 ? -.05 : .002), y, zOf(s)]; })); }
    M.grid('paint', P, [1, .3, 0]);
    if (q) for (let i = 1; i < 8; i++) { const t = Math.PI * i / 8, s = a - Math.cos(t) * (R + .09), y = wr + Math.sin(t) * (R + .09), g = new THREE.CylinderGeometry(.008, .008, .012, 6); const x = (pr.hit('s', zOf(s), Math.min(y, sh(s) - .03)) ?? W) + .035; for (const e of [1, -1]) M.geo('chrome', g, new THREE.Matrix4().makeRotationZ(Math.PI / 2).setPosition(x * e, y, zOf(s))); }
  }
  if (kit === 3) for (const [a, w, R, wr] of [[sf, .07, RF, wrF], [sr, .092, RR, wrR]]) {      // kantige Kastenbacken
    const P = [], c = R + .085, hq = [[a - c - .02, yb0 + .02], [a - c, wr + R * .28], [a - c * .62, wr + R + .075], [a + c * .62, wr + R + .075], [a + c, wr + R * .28], [a + c + .02, yb0 + .02]], O = []; for (let i = 0; i < 5; i++) for (let k = i ? 1 : 0; k <= 5; k++) O.push([lerp(hq[i][0], hq[i + 1][0], k / 5), lerp(hq[i][1], hq[i + 1][1], k / 5)]);
    for (const [s, y] of O) { const t = clamp(Math.atan2(y - wr, a - s), -.2, Math.PI + .2), t1 = y < wr && s > a ? Math.PI + .2 : t, si = a - Math.cos(t1) * (R - .008), yi = wr + Math.sin(t1) * (R - .008), e = pr.hit('s', zOf(s), Math.min(y, sh(s) - .03)) ?? W, x = Math.max(W * .9, Math.min(e, W * 1.04)), mx = lerp(s, si, .3), my = lerp(y, yi, .3); P.push([[x - .02, y, zOf(s)], [x + w * .82, lerp(y, yi, .1), zOf(lerp(s, si, .1))], [W * .985 + w, my, zOf(mx)], [W * .985 + w, yi, zOf(si)], [W * .985 + w - .012, yi, zOf(si)], [W - .06, yi, zOf(si)]]); }
    M.grid('paint', P, [1, .3, 0]); for (const p of [P[0], P[P.length - 1]]) M.grid('paint', [p.slice(0, 3), p.slice(0, 3).map(v => [W - .06, v[1], v[2]])], [0, -1, 0]);
  }
  if (kit === 4) for (const [a, w, R, wr] of [[sf, .05, RF, wrF], [sr, .062, RR, wrR]]) {      // schwarze Rallye-Verbreiterung aus Kunststoff
    const P = []; for (let i = 0; i <= 22; i++) { const t = -.18 + (Math.PI + .36) * i / 22, c = Math.cos(t), n = Math.sin(t); P.push([[R + .062, 0], [R + .055, .55], [R + .03, .95], [R + .004, 1], [R - .012, .9], [R - .012, -.6]].map(([r, k]) => { const s = a - c * r, y = wr + n * r, e = pr.hit('s', zOf(s), Math.min(y, sh(s) - .03)) ?? W; return [Math.max(W * .9, Math.min(e, W * 1.04)) + (k > 0 ? k * w : k < 0 ? -.05 : .002), y, zOf(s)]; })); }
    M.grid('trim', P, [1, .3, 0]);
  }
  if (mod.only) keep(mk0);
  // Spiegel
  { const mi = S.mir || {}, ms = s0 + (mi.s ?? .42), my = belt(ms) + (mi.y ?? .07), mx = latG(ms, my), w = mi.w ?? .2, h = mi.h ?? .115, x = mx + (mi.o ?? .035) + w / 2, sg = q ? 14 : 6, m = [mi.m || 'paint', 'carbon', 'chrom2', 'akzent3', 'gloss'][mod.mirror | 0];
    M.soft(m, x, my, zOf(ms), w, h, mi.d ?? .12, mi.e ?? .55, 0, .14, 0, sg); M.soft(m, -x, my, zOf(ms), w, h, mi.d ?? .12, mi.e ?? .55, 0, -.14, 0, sg); if ((mi.e ?? 0) > .8) for (const e of [1, -1]) M.soft(q ? 'lampc' : 'chrome', x * e, my, zOf(ms) - (mi.d ?? .12) * .3, w * .8, h * .8, .06, .92, 0, .14 * e, 0, sg); else if ((mi.e ?? 0) > .8) for (const e of [1, -1]) M.soft(q ? 'lampc' : 'chrome', x * e, my, zOf(ms) - (mi.d ?? .12) * .3, w * .8, h * .8, .06, .92, 0, .14 * e, 0, sg); else if ((mi.e ?? 0) > .8) for (const e of [1, -1]) M.soft(q ? 'lampc' : 'chrome', x * e, my, zOf(ms) - (mi.d ?? .12) * .3, w * .8, h * .8, .06, .92, 0, .14 * e, 0, sg); else if ((mi.e ?? 0) > .8) for (const e of [1, -1]) M.soft(q ? 'lampc' : 'chrome', x * e, my, zOf(ms) - (mi.d ?? .12) * .3, w * .8, h * .8, .06, .92, 0, .14 * e, 0, sg); else if ((mi.e ?? 0) > .8) for (const e of [1, -1]) M.soft(q ? 'lampc' : 'chrome', x * e, my, zOf(ms) - (mi.d ?? .12) * .3, w * .8, h * .8, .06, .92, 0, .14 * e, 0, sg); else if ((mi.e ?? 0) > .8) for (const e of [1, -1]) M.soft(q ? 'lampc' : 'chrome', x * e, my, zOf(ms) - (mi.d ?? .12) * .3, w * .8, h * .8, .06, .92, 0, .14 * e, 0, sg); else if ((mi.e ?? 0) > .8) for (const e of [1, -1]) M.soft(q ? 'lampc' : 'chrome', x * e, my, zOf(ms) - (mi.d ?? .12) * .3, w * .8, h * .8, .06, .92, 0, .14 * e, 0, sg); else if ((mi.e ?? 0) > .8) for (const e of [1, -1]) M.soft(q ? 'lampc' : 'chrome', x * e, my, zOf(ms) - (mi.d ?? .12) * .3, w * .8, h * .8, .06, .92, 0, .14 * e, 0, sg); else M.box2(q ? 'lampc' : 'chrome', x + .002, my, zOf(ms) - (mi.d ?? .12) * .47, w * .78, h * .72, .006, 0, .14); M.box2('trim', mx + .02, my - h * .38, zOf(ms) + .012, .11, .022, .045);
    if (q > 1) { const d = mi.d ?? .12; for (const e of [1, -1]) { M.soft('trim', (mx + .035) * e, my - h * .44, zOf(ms) + .005, .15, .035, .07, .6, 0, 0, -.12 * e, 10); M.soft('trim', x * e, my - h * .36, zOf(ms) - .002, w * .9, h * .42, d * .9, mi.e ?? .55, 0, .14 * e, 0, 14); if ((S.y ?? 0) >= 2003) M.soft('amber', (x + w * .2) * e, my + h * .02, zOf(ms) + d * .4, w * .56, .012, d * .26, .6, 0, .26 * e, 0, 10); } } }
  if (q && !mod.only) for (const [u0, u1] of S.wip === 1 ? [[.08, -.8]] : [[.66, -.02], [.0, -.7]]) {      // Wischer liegen flach am unteren Scheibenrand
    const a0 = aW * .045, a1 = aW * ((ws.a ?? .07) + .06), at = (u, a, o) => mapT(u, a, o).p, rohr = (A, B, r, m) => { const a = new THREE.Vector3(...A), b = new THREE.Vector3(...B), d = b.clone().sub(a); M.geo(m, new THREE.CylinderGeometry(r, r, 1, 5), new THREE.Matrix4().compose(a.clone().add(b).multiplyScalar(.5), new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.clone().normalize()), new THREE.Vector3(1, d.length(), 1))); };
    const um = lerp(u0, u1, .56), am = a1 + aW * .018; rohr(at(u0, a0, .014), at(um, am, .024), .0055, 'trim'); M.soft('trim', ...at(u0, a0, .012), .034, .024, .034, .8, 0, 0, 0, 8);
    for (let i = 0; i < 6; i++) { const f = i / 6, g = (i + 1) / 6, w = x => at(lerp(u0 - .1, u1, x), lerp(a1, a1 + aW * .03, x), .011); rohr(w(f), w(g), .006, 'trim'); }
  }

  mk0 = mark();
  // ---- Heckflügel ----
  const dk = S.deck || [L - .12, top(L - .12)], sp = mod.spoiler ?? S.sp ?? 0, zd = zOf(dk[0]), yd = dk[1], sw = S.spW ?? W * .8;
  const PF = [[-.5, 0], [-.36, .045], [-.05, .06], [.3, .035], [.5, .004], [.2, -.012], [-.2, -.03], [-.42, -.025], [-.5, 0]];
  // Profil entlang einer Linie im Heckbild: pts [[x,y,rundung]] halbseitig, von der Mitte nach außen
  const hoop = (pts, s, c, a, mat, o = {}) => {
    const R = rounded(pts, 6).pts, P = []; for (let i = 0; i < R.length; i++) {
      const p = R[i], n0 = R[Math.max(0, i - 1)], n1 = R[Math.min(R.length - 1, i + 1)], l = Math.hypot(n1[0] - n0[0], n1[1] - n0[1]) || 1, nx = i ? -(n1[1] - n0[1]) / l : 0, ny = i ? (n1[0] - n0[0]) / l : 1, k = p[0] / R[R.length - 1][0], ch = lerp(c, o.c1 ?? c, k ** 2), sx = s + (o.sw || 0) * k * k;
      P.push(PF.map(([u, h]) => { const th = h * ch * (o.t ?? 1.5) + Math.sin(a) * u * ch; return [p[0] + nx * th, p[1] + ny * th, zOf(sx + u * ch * Math.cos(a))]; }));
    }
    M.grid(mat, P, A => { let b = 0, bd = 9; for (let i = 0; i < R.length; i++) { const d = Math.abs(R[i][0] - A[0]) + Math.abs(R[i][1] - A[1]); if (d < bd) { bd = d; b = i; } } return [A[0] - R[b][0], A[1] - R[b][1], 0]; });
    const e = P[P.length - 1]; M.grid(mat, [e, e.map(() => e[0])], [1, 0, 0]);
  };
  const foil = (y, s, w, c, a, mat, cu = 0) => hoop([[0, y + cu, 0], [w * .5, y + cu * .8, .2], [w, y]], s, c, a, mat);
  const wg = S.wing; if (wg && (sp === 2 || sp === S.sp && sp > 1)) {
    for (const h of wg.h || []) hoop(h.p, h.s, h.c, h.a ?? .1, h.m || 'paint', h);
    for (const [x, y0, y1, s, t, c, r = 0, m = 'paint', ds = 0] of wg.post || []) { const g = new THREE.BoxGeometry(t, y1 - y0, c), p = g.attributes.position; for (let i = 0; i < p.count; i++) if (p.getY(i) > 0) p.setZ(i, p.getZ(i) - ds); for (const e of x ? [1, -1] : [1]) M.geo(m, g, new THREE.Matrix4().makeRotationZ(r * e).setPosition(x * e, (y0 + y1) / 2, zOf(s))); }
    for (const [x, y, s, w, h, d, m = 'paint'] of wg.box || []) x ? M.box2(m, x, y, zOf(s), w, h, d) : M.box(m, 0, y, zOf(s), w, h, d);
  } else {
    if (sp === 1 || sp === 6) { const h = sp === 6 ? S.bz ?? .1 : .035, P = [], B = prA; for (let i = 0; i <= 20; i++) { const u = i / 10 - 1, x = u * sw * 1.03, dz = -bowR * .7 * Math.abs(u) ** 2.6, y = s => Math.max(yd - .045, B.hit('t', x, zOf(s)) ?? yd), b0 = dk[0] - .16, b1 = dk[0] + .055, e = 1 - .55 * u ** 6; P.push([[x, y(b0) - .004, zOf(b0) - dz], [x, y(dk[0]) + h * .45 * e, zd - dz], [x, y(dk[0]) + h * e, zOf(b1 - .012) - dz], [x, y(dk[0]) + h * e - .006, zOf(b1) - dz], [x, y(dk[0]) - .05, zOf(b1 - .03) - dz]]); } M.grid('paint', P, [0, 1, -.2], false); }
    if (sp === 2) { foil(yd + .16, dk[0], sw * 1.02, .2, .12, 'paint', .02); M.box2('paint', sw * .84, yd + .075, zd, .035, .18, .13, -.15); }
    if (sp === 3) { foil(yd + .27, dk[0] + .02, sw * 1.08, .26, .16, 'carbon'); M.box2('trim', sw * .5, yd + .12, zd + .02, .014, .28, .12, -.12); M.box2('carbon', sw * 1.08, yd + .25, zd - .02, .01, .15, .3); }
    if (sp === 4) { foil(yd + .4, dk[0] + .12, sw * 1.18, .3, .2, 'carbon', .03); foil(yd + .47, dk[0] + .3, sw * 1.18, .12, .5, 'carbon', .03); M.box2('chrome', sw * .45, yd + .19, zd - .03, .012, .42, .1, -.3); M.box2('paint', sw * 1.18, yd + .4, zd - .17, .012, .24, .42); }
    if (sp === 5) { foil(yd + .3, dk[0] - .02, sw * 1.05, .3, .06, 'paint', 0); M.box2('paint', sw * 1.0, yd + .13, zd + .03, .045, .34, .28, -.1); }
  }
  if (S.rsp) { const a = T(mk[last - 1], 0); hoop([[0, a[1] - .005, 0], [wT * .7, a[1] - .02, .2], [wT * .98, a[1] - rd - .01]], L / 2 - a[2] + (S.rsp[0] ?? .06), S.rsp[1] ?? .24, S.rsp[2] ?? .16, 'paint', { t: S.rsp[3] ?? 1 }); if (S.rsp[4]) M.box('tail', 0, a[1] + .002, a[2] - S.rsp[0] - S.rsp[1] * .5 + .004, .3, .018, .012); }
  // Antenne auf dem Dach ('rod' = Stab, 'fin' = Finne) und Heckwischer
  if (S.ant && q && !mod.only && !mod.ohneAnt) { const [k, s, l, ax = 0] = S.ant, y = prA.hit('t', ax || .001, zOf(s)); if (y !== null) { if (k === 'fin') { const g = new THREE.BoxGeometry(.035, .075, .15, 1, 1, 1), p = g.attributes.position; for (let i = 0; i < p.count; i++) if (p.getY(i) > 0) { p.setX(i, p.getX(i) * .25); p.setZ(i, p.getZ(i) > 0 ? -.03 : -.085); } M.geo('gloss', g, new THREE.Matrix4().setPosition(0, y + .03, zOf(s))); } else { const a = -.5; M.geo('trim', new THREE.CylinderGeometry(.003, .005, l, 6).translate(0, l / 2, 0), new THREE.Matrix4().makeRotationX(a).setPosition(ax, y, zOf(s))); M.geo('trim', new THREE.CylinderGeometry(.007, .02, .06, 8).translate(0, .022, 0), new THREE.Matrix4().makeRotationX(a).setPosition(ax, y, zOf(s))); } } }
  if (S.rwip && q && !mod.only) { const at = (t, u) => { const i = iOf(lerp(aR0, aR1, t)), p = T(i, u, .018); return new THREE.Vector3(...p); }, a = at(.86, 0), b = at(.8, .58), d = b.clone().sub(a), l = d.length(); M.geo('trim', new THREE.CylinderGeometry(.007, .011, l, 6), new THREE.Matrix4().compose(a.clone().add(b).multiplyScalar(.5), new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.clone().normalize()), new THREE.Vector3(1, 1, 1))); M.soft('trim', a.x, a.y, a.z, .06, .05, .05, .7); }
  if (S.reling && q) {      // Dachreling: Rohr mit etwas Abstand, vorn und hinten aufs Dach heruntergezogen
    const [a, b, x, h] = S.reling, P = []; for (let i = 0; i <= 24; i++) { const t = i / 24, s = lerp(a, b, t), X = x - .035 * Math.abs(t * 2 - 1) ** 3, y = prA.hit('t', X, zOf(s)); if (y !== null) P.push(new THREE.Vector3(X, y + (h - .02) * Math.min(1, Math.min(t, 1 - t) * 9) + .006, zOf(s))); }
    if (P.length > 6) { const g = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(P), q > 1 ? 40 : 20, .014, q > 1 ? 8 : 5); for (const e of [1, -1]) M.geo('silver', g, new THREE.Matrix4().makeScale(e, 1, 1)); }
  }
  if (S.horn) {      // Rückleuchte, die von der Karosserie auf die Dachsäule steigt: eigene Haut über beiden, Zeilen [y, x innen am Heck, s außen an der Seite]
    const Z = S.horn.p, [w0, w1, wa, wb] = S.horn.w, nr = [10, 22, 40][q], nc = [3, 7, 12][q], ya = Z[0][0], ye = Z[Z.length - 1][0];
    const at = y => { let i = 0; while (i < Z.length - 2 && Z[i + 1][0] < y) i++; const t = clamp((y - Z[i][0]) / (Z[i + 1][0] - Z[i][0]), 0, 1); return [lerp(Z[i][1], Z[i + 1][1], t), lerp(Z[i][2], Z[i + 1][2], t)]; };
    const A = [], D = []; for (let j = 0; j <= nr; j++) { const y = lerp(ya, ye, j / nr), [x, s] = at(y), a0 = corner.a(x, -(prA.hit('r', x, y) ?? corner.h)), a1 = corner.a(prA.hit('s', zOf(s), y) ?? W, zOf(s)), ar = [], dr = []; let l = null; for (let i = 0; i <= nc; i++) { const a = lerp(a0, a1, i / nc); l = PC.hit('c', a, y) ?? l; ar.push(a); dr.push(l); } for (let i = nc; i >= 0; i--) dr[i] ??= dr[i + 1]; A.push(ar); D.push(dr); }
    const k = Math.round(nr / 6), G = D.map((r, j) => r.map((d, i) => { let v = 0, n = 0; for (let o = -k; o <= k; o++) { const e = D[j + o]?.[i]; if (e != null) { v += e * (k + 1 - Math.abs(o)); n += k + 1 - Math.abs(o); } } return Math.max(d, v / n); }));
    const P = (j, u, o) => { const i = Math.min(nc - 1, u * nc | 0), f = u * nc - i, a = lerp(A[j][i], A[j][i + 1], f), [x, z] = corner.xz(a, lerp(G[j][i], G[j][i + 1], f) + o); return [x, lerp(ya, ye, j / nr), z]; }, out = [corner.s, 0, -corner.c], J = [...Array(nr + 1).keys()], I = [...Array(nc + 1).keys()].map(i => i / nc);
    M.grid('refl', J.map(j => I.map(u => P(j, u, .012))), out, true); const yv = j => lerp(ya, ye, j / nr), JW = J.filter(j => yv(j) >= w0 && yv(j) <= w1);
    M.grid('lensw', JW.map(j => I.map(u => P(j, lerp(wa, wb, u), .016))), out, true, (u, v, p) => [p[0] * 3, p[1] * 3]);
    for (const u of [0, 1]) M.grid('seam', J.map(j => [P(j, u, .012), P(j, u, -.03)]), [out[0] * (u ? 1 : -1), 0, u ? .5 : -.5], true); for (const j of [0, nr]) M.grid('seam', I.map(u => [P(j, u, .012), P(j, u, -.03)]), [0, j ? 1 : -1, 0], true);
    M.grid('tail', J.filter(j => yv(j) < w0 - .012 && yv(j) > ya + .012).map(j => I.map(u => P(j, lerp(.05, .95, u), .0145))), out, true);
  }
  // Lufthutze
  const hd = mod.hood ?? S.hd ?? 0, hs = lerp(S.hood?.[0] ?? .25, s0, .62), hy = top(hs);
  if (!S.mid && hd) {
    if (hd === 1) { if (S.hv && !mod.hoodForce) for (const [v, m, p, o] of S.hv) m === 'HOLE' ? grille(v, p, o) : patch(v, m, p, o); else for (const x of [.24, .36]) for (let i = 0; i < 3; i++) patch('t', 'seam', rect(x - .05, hs - .15 + i * .12, x + .05, hs - .11 + i * .12)); }
    if (hd === 2) { const [w, h, a, b] = S.scoop || [.27, .08, hs - .24, hs + .4], P = []; for (let i = 0; i <= 14; i++) { const u = i / 7 - 1, e = 1 - Math.abs(u) ** 5; P.push([[u * w, top(a) - .02, zOf(a)], [u * w * .97, top(a + .03) + h * e, zOf(a + .03)], [u * w * .95, top(a + .12) + h * 1.05 * e, zOf(a + .12)], [u * w * .9, top((a + b) / 2) + h * .7 * e, zOf((a + b) / 2)], [u * w * .8, top(b) - .008, zOf(b)]]); } M.grid('paint', P, [0, 1, 0], false); M.box('seam', 0, top(a + .02) + h * .45, zOf(a - .002), w * 1.7, h * .62, .015); }
    if (hd === 3) { patch('t', 'carbon', [[-W * .72, .32], [W * .72, .32], [W * .74, s0 - .08], [-W * .74, s0 - .08]]); patch('t', 'seam', [[.12, hs - .1], [.4, hs - .02], [.4, hs + .1], [.12, hs + .02]]); }
    if (hd === 4) { M.box('trim', 0, hy + .12, zOf(hs), .3, .22, .42); M.box('chrome', 0, hy + .26, zOf(hs - .02), .42, .1, .34); for (let i = 0; i < 3; i++) M.box('seam', -.12 + i * .12, hy + .27, zOf(hs - .195), .09, .06, .02); }
  }
  if (q > 1 && !mod.only && !S.mid && S.kanten?.h !== 0 && (S.y ?? 2000) >= 1992 && hd !== 3) { const [a, b, k] = S.kanten?.h || [.3, .5, .16], h0 = S.hood?.[0] ?? .2; knick('t', [[a, h0 + .12], [lerp(a, b, .5), lerp(h0, s0, .55)], [b, s0 - .1]], { w: .05, k }); }
  if (mod.only) { keep(mk0); M.b = extra; return { geos: M.build() }; }
  // Auspuff
  const ex = Math.max(0, mod.exhaust ?? 0), tips = [], ey = S.exY ?? yb0 + (S.rkR || 0) * .8 + .04;
  const put = (x, r, y = ey, rx = r, one) => { const h = pr.hit('r', Math.max(Math.abs(x), .001), y), z0 = h === null ? zOf(L) + tail(y) + bowR * (Math.abs(x) / W) ** bpR : -Math.max(h, ...[r, -r].map(o => pr.hit('r', Math.max(Math.abs(x), .001), y + o) ?? -9)); for (const e of x === 0 || one ? [1] : [1, -1]) { const g = new THREE.LatheGeometry([[r * .86, .16], [r * .86, .004], [r * .93, 0], [r, .006], [r, .18]].map(p => new THREE.Vector2(...p)), q ? 20 : 8).rotateX(Math.PI / 2).scale(rx / r, 1, 1); M.geo(ex ? 'chrome' : S.exM || 'chrome', g, new THREE.Matrix4().setPosition(x * e, y, z0 - .025)); M.geo('seam', new THREE.CircleGeometry(r * .87, 16).scale(rx / r, 1, 1), new THREE.Matrix4().makeRotationY(Math.PI).setPosition(x * e, y, z0 + .03)); tips.push([x * e, y, z0 - .06]); } };
  if (mod.exhaust < 0) tips.push([0, ey, zOf(L)]); else if (ex === 0) for (const [x, r = .038, y, rx, eins] of S.ex || [[.5]]) put(x, r, y ?? ey, rx || r, x < 0 || eins); else if (ex === 1) put(W * .6, .055); else if (ex === 2) { put(W * .52, .04); put(W * .66, .04); } else if (ex === 3) { put(.055, .045); } else { put(W * .62, .05, ey + .02); put(W * .62, .05, ey + .14); }
  // Kennzeichen
  const py = S.plate ?? .5, ph = pr.raw('r', 0, py), pz = ph?.d ?? L / 2, pn = ph ? Math.atan2(ph.n[1], -ph.n[2]) : 0;
  M.geo('plate', new THREE.PlaneGeometry(.46, .105), new THREE.Matrix4().makeRotationY(Math.PI).multiply(new THREE.Matrix4().makeRotationX(-clamp(pn, -.4, .4))).setPosition(0, py, -pz - .014));
  if (q > 1) { const m = new THREE.Matrix4().makeRotationX(clamp(pn, -.4, .4)).setPosition(0, py, -pz - .003); M.geo('trim', new THREE.BoxGeometry(.478, .122, .016), m); for (const e of [1, -1]) M.soft('ledw', e * .13, py + .072, -pz - .006, .05, .01, .016, .5, 0, 0, 0, 8); }
  if (!S.noPF) { const fy = S.plateF ?? yb0 + .14, fz = pr.hit('f', 0, fy) ?? L / 2; M.geo('plate', new THREE.PlaneGeometry(.46, .105), new THREE.Matrix4().setPosition(0, fy, fz + .02)); M.box('trim', 0, fy, fz + .008, .47, .112, .02); }

  // Kabinenteile dem Lack bzw. Verdeck zuschlagen
  for (const k of ['cabT', 'cabS']) { const b = M.b[k], t = M.bucket(S.cabM?.[k] || roofM), n = t.p.length / 3; if (!b) continue; for (const v of b.p) t.p.push(v); for (const v of b.uv) t.uv.push(v); b.n.forEach((v, i) => { t.n[n + i] = v; }); for (const v of b.i) t.i.push(v + n); delete M.b[k]; }
  const hlp = S.hl || [.6, .62];
  return {
    geos: M.build(), tips, sf: zOf(sf), sr: zOf(sr), wr: wrF, wrR, W, L, H: yTop,
    trackF: lat(sf - RF - .01, wrF) + (S.pkF ?? 0) + KW[0] - .004, trackR: lat(sr + RR + .01, wrR) + (S.pkR ?? 0) + KW[1] - .004,
    head: [hlp[0], hlp[1], zOf(0) + off(0, hlp[0], hlp[1])], tailP: [S.tl?.[0] ?? W * .75, S.tl?.[1] ?? .7, zOf(L) + off(L, W * .75, .7)],
  };
}
