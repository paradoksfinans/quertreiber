// Anbauteile, die sich an die fertige Außenhaut anlegen. Funktioniert für gebaute und für eigene (GLB-)Karosserien gleich,
// weil jede Position auf den echten Dreiecken des Autos gemessen wird.
// Achsen wie in carbody.js: x = seitlich, y = hoch, z = nach vorn, s = Abstand von der vorderen Stoßstange.
import * as THREE from 'three';
import { Mesher } from './carbody.js';
import { PASSFORM } from './passform.js';
import { HAND } from './teilhand.js';
import { alt3d } from './anbau3d.js';

// Ab welcher Nummer ein altes Teil hier statt in carbody.js gebaut wird
const ALT = { spoiler: 7, lip: 4, skirt: 3, diff: 3, hood: 5, exhaust: 5 }, NUR = ['rfl', 'vent', 'fin', 'bull', 'tow', 'flap', 'pins', 'cage', 'banner', 'deko'];
const passId = id => id === 'tiger' ? 'macanturbo' : id;
export const passform = id => PASSFORM[passId(id)];
export function grund(v) {                               // Optik ohne die Teile, die hier entstehen
  const o = { ...v }; for (const k in ALT) if ((v[k] | 0) >= ALT[k]) o[k] = k === 'exhaust' ? -1 : 0; o.ohneAnt = v.fin ? 1 : 0; return o;
}
const lerp = (a, b, t) => a + (b - a) * t, V = (x, y, z) => new THREE.Vector3(x, y, z);

// Außenhaut mit schnellem Nachschlagen: äußerster Treffer in einer Ansicht (t = oben, s = Seite, f = vorn, r = hinten)
const AX = { t: [0, 2, 1, 1], s: [2, 1, 0, 1], f: [0, 1, 2, 1], r: [0, 1, 2, -1] }, HAUT = /^(paint|roof|gloss|glass|glassT|trim|grille|chrome|carbon|tail|tails|clear|cover|ruby|piano|satin|edge|titan|alu|stripe|garnet|refl|lens|paint2|silver|dach|leuchte|wabe)$/, C = .08;
const INNEN = /^(inner|seat|innen|leder2?|fuge|abz|xlogo|mlogo|m5dash|bolinside|bolbelt|macaninside|macanstripe|.*badge.*|m4bmw|seam|plate)$/;   // fertige 3D-Modelle: alles andere gehört zur Außenhaut
export class Haut {
  // alles = true für fertige 3D-Modelle: jede Außenfläche zählt, auch wenn ihre Normale nach innen zeigt
  constructor(L, alles) { L = L.filter(([k]) => alles ? !INNEN.test(k) : HAUT.test(k)); this.K = L.map(([k]) => k); this.alles = alles; this.G = L.map(([, g]) => [g.attributes.position.array, g.attributes.normal.array, g.index.array]); this.v = {}; }
  bau(n) {
    const [a, b, d, sg] = AX[n], m = new Map(), T = [], nk = this.alles ? Math.abs : x => x * sg;
    this.G.forEach(([P, N, I], gi) => {
      for (let i = 0; i < I.length; i += 3) {
        const p = I[i] * 3, q = I[i + 1] * 3, r = I[i + 2] * 3; if (nk(N[p + d]) < .04 && nk(N[q + d]) < .04 || n === 's' && P[p] < 0 && P[q] < 0) continue; if (n !== 't' && P[p + d] * sg < 0) continue;
        const id = T.push(gi, p, q, r) - 4, f = (h, o) => Math.floor(h(P[p + o], P[q + o], P[r + o]) / C), x1 = f(Math.max, a), y1 = f(Math.max, b);
        for (let x = f(Math.min, a); x <= x1; x++) for (let y = f(Math.min, b); y <= y1; y++) { const k = x * 1000 + y, l = m.get(k); if (l) l.push(id); else m.set(k, [id]); }
      }
    });
    return this.v[n] = { m, T };
  }
  hit(n, u, w, max = 9) {
    const { m, T } = this.v[n] || this.bau(n), [a, b, d, sg] = AX[n]; let best = null;
    for (const t of m.get(Math.floor(u / C) * 1000 + Math.floor(w / C)) || []) {
      const [P, N] = this.G[T[t]], p = T[t + 1], q = T[t + 2], r = T[t + 3], D = (P[q + b] - P[r + b]) * (P[p + a] - P[r + a]) + (P[r + a] - P[q + a]) * (P[p + b] - P[r + b]); if (Math.abs(D) < 1e-10) continue;
      const i = ((P[q + b] - P[r + b]) * (u - P[r + a]) + (P[r + a] - P[q + a]) * (w - P[r + b])) / D, j = ((P[r + b] - P[p + b]) * (u - P[r + a]) + (P[p + a] - P[r + a]) * (w - P[r + b])) / D, k = 1 - i - j; if (i < -.001 || j < -.001 || k < -.001) continue;
      const h = (i * P[p + d] + j * P[q + d] + k * P[r + d]) * sg; if (h <= max && (!best || h > best.d)) best = { d: h, k: this.K[T[t]], n: [0, 1, 2].map(o => i * N[p + o] + j * N[q + o] + k * N[r + o]) };
    }
    if (best && best.n[d] * sg < 0) best.n = best.n.map(x => -x);
    return best;
  }
}
// Serienflügel ausblenden: zusammenhängende Stücke, die ganz in einem der Kästen [zMax, yMin, xMin, xMax] liegen, entfallen. Was mit der Karosserie verbunden ist, bleibt
export function ohneFluegel(k, P, I, B) {
  for (const [z, y, x0 = 0, x1 = 9] of B) {
    const d = i => P[i * 3 + 2] < z && P[i * 3 + 1] > y && Math.abs(P[i * 3]) >= x0 && Math.abs(P[i * 3]) <= x1, w = new Map(), v = [], f = a => { while (v[a] !== a) a = v[a] = v[v[a]]; return a; }, T = [], fest = [];
    const nr = i => { const s = Math.round(P[i * 3] * 4e3) + ',' + Math.round(P[i * 3 + 1] * 4e3) + ',' + Math.round(P[i * 3 + 2] * 4e3); let n = w.get(s); if (n === undefined) { w.set(s, n = v.length); v.push(n); } return n; };
    for (let i = 0; i < I.length; i += 3) { const t = [I[i], I[i + 1], I[i + 2]].filter(d); if (!t.length) continue; const n = t.map(nr); for (const o of n) v[f(o)] = f(n[0]); if (t.length < 3) fest.push(n[0]); else T.push([i, n[0]]); }
    if (!T.length) continue; const F = new Set(fest.map(f)), weg = new Set(T.filter(([, n]) => !F.has(f(n))).map(([i]) => i)); if (!weg.size) continue; const o = []; for (let i = 0; i < I.length; i += 3) if (!weg.has(i)) o.push(I[i], I[i + 1], I[i + 2]); I = new I.constructor(o);
  }
  return I;
}
// Fertige 3D-Modelle: gewählte Teile verdrängen Serienflügel und Serien-Endrohre, Spiegelkappen bekommen eine eigene Farbe.
// Liefert die Karosserie mit gekürzten Dreieckslisten; die Punkte selbst bleiben gemeinsam
const KAPPE = /^(paint|paint2|trim|carbon|piano|gloss|batchcarbon|batchcarbonplain|detail_trim\d*|polotrim)$/;
export function spiegel(id, m, G) {                      // je Material: Nummern der Dreiecke, die zur Spiegelkappe gehören
  const x0 = m.ghw[0] + .05, y0 = m.belt - .09, L = m.deck && m.gh, z1 = -m.gh[0][0] + .15, z0 = z1 - 1.1, o = {}, le = m.L / 2;
  for (const [k, g] of Object.entries(G)) { if (!KAPPE.test(k)) continue; const P = g.attributes.position.array, I = g.index.array, drin = i => { const x = Math.abs(P[i * 3]), y = P[i * 3 + 1], z = P[i * 3 + 2] - le; return x > x0 && y > y0 && y < y0 + .42 && z > z0 && z < z1; };
    const w = new Map(), nr = i => { const s = Math.round(P[i * 3] * 3e3) + ',' + Math.round(P[i * 3 + 1] * 3e3) + ',' + Math.round(P[i * 3 + 2] * 3e3); let v = w.get(s); if (v === undefined) w.set(s, v = w.size); return v; }, T = []; for (let i = 0; i < I.length; i += 3) if (drin(I[i]) && drin(I[i + 1]) && drin(I[i + 2])) T.push([i, nr(I[i]), nr(I[i + 1]), nr(I[i + 2])]);
    const v = [...Array(w.size).keys()], f = a => { while (v[a] !== a) a = v[a] = v[v[a]]; return a; }; for (const [, a, b, c] of T) { v[f(a)] = f(b); v[f(c)] = f(b); } const M = {};   // zusammenhängende Stücke, die weit genug abstehen
    for (const [i, a] of T) { const e = M[f(a)] ??= [0, 0, 9, []]; for (let j = 0; j < 3; j++) { const q = I[i + j] * 3; e[0] = Math.max(e[0], Math.abs(P[q])); e[1] = Math.max(e[1], P[q + 1]); e[2] = Math.min(e[2], P[q + 1]); } e[3].push(i); }
    const l = Object.values(M).filter(e => e[0] > m.ghw[0] + .13 && e[1] > m.belt + .02).flatMap(e => e[3]); if (l.length) o[k] = l; }
  if (o.paint?.length > 30) return { paint: o.paint, ...(o.paint2 ? { paint2: o.paint2 } : {}) }; return o;
}
export function koerper(id, v, G, L) {
  id = passId(id); const m = PASSFORM[id], h = HAND[id] || {}; if (!m) return G; const fl = v.spoiler && h.fluegel, ex = v.exhaust && h.aus && !h.frei, sp = v.mirror && m.spiegel; if (!fl && !ex && !sp) return G;
  const o = {}, [x, y, b, hh] = h.aus || [], S = sp ? spiegel(id, { ...m, L }, G) : {}, ab = (g, I) => { const n = new THREE.BufferGeometry(); for (const k in g.attributes) n.setAttribute(k, g.attributes[k]); n.setIndex(new THREE.BufferAttribute(I, 1)); n.eigen = 1; return n; };
  for (const [k, g] of Object.entries(G)) { let I = g.index.array; const P = g.attributes.position.array, n0 = I.length;
    if (S[k]) { const s = new Set(S[k]), a = [], r = []; for (let i = 0; i < I.length; i += 3) (s.has(i) ? a : r).push(I[i], I[i + 1], I[i + 2]); o['kappe_' + k] = ab(g, new I.constructor(a)); I = new I.constructor(r); }
    if (fl) I = ohneFluegel(k, P, I, fl);
    if (ex) { const d = i => { const X = P[i * 3]; return (h.eins ? Math.abs(X - x) : Math.abs(Math.abs(X) - x)) < b + .012 && Math.abs(P[i * 3 + 1] - y) < hh + .012 && P[i * 3 + 2] < -L / 2 + .5; }, r = []; for (let i = 0; i < I.length; i += 3) if (!(d(I[i]) && d(I[i + 1]) && d(I[i + 2]))) r.push(I[i], I[i + 1], I[i + 2]); if (r.length < I.length) I = new I.constructor(r); }
    o[k] = I.length === n0 && !S[k] ? g : ab(g, I); }
  return o;
}
const PF = [[-.5, 0], [-.36, .045], [-.05, .06], [.3, .035], [.5, .004], [.2, -.012], [-.2, -.03], [-.42, -.025], [-.5, 0]];

/** Liefert { geos, tips } für die Teile aus vis oder null. B = fertige Karosserie (geos, sf, sr, wr ...), wird zum Zwischenspeichern benutzt. */
export function anbau(S, v, B, q) {
  const P3 = S.own && passform(S.id), AB = P3 ? {} : ALT; if (P3) S = { ...S, wid: P3.W * 2, gc: P3.gc, rkF: P3.yf - P3.gc, rkR: (P3.yl - P3.gc) / .8, gh: P3.gh, ghw: P3.ghw, hood: P3.hood, deck: P3.deck, spW: P3.spW, det: [], fl: .02, hl: [.6, S.hl?.[1] ?? .62], seat: null };
  const n = k => (v[k] | 0) >= (AB[k] || 1) ? v[k] | 0 : 0, key = ['kit', ...Object.keys(ALT), ...NUR].map(n).join(); if (!/[1-9]/.test(P3 ? key : key.slice(key.indexOf(',')))) return null;
  const A = B.anbau ??= new Map(); if (A.has(key)) return A.get(key); const H = B.haut3 ??= new Haut([...Object.entries(B.geos), ...(P3 ? [] : Object.entries(B.add || {}))], !!P3);
  const M = new Mesher(), L = S.len, W = S.wid / 2, gc = S.gc ?? .17, zOf = s => L / 2 - s, gh = S.gh, wT = S.ghw?.[1] ?? .55, wB = S.ghw?.[0] ?? .72, out = {};
  const RF = B.wr + .05, RR = B.wrR + .05, s0 = gh[0][0], zW = zOf(s0), zD = zOf(gh[1][0]), zR = zOf(gh[gh.length - 2][0]), zE = zOf(gh[gh.length - 1][0]);
  // 3D-Modelle haben offene Fugen: dort gilt der mittlere von fünf Messpunkten
  const T3 = (x, z, f) => { const a = [[0, 0], [0, .015], [0, -.015], [.012, .03], [.012, -.03]].map(([p, q]) => H.hit('t', x + (x < 0 ? -p : p) + 1e-4, z + q + 1e-4)?.d).filter(d => d !== undefined).sort((p, q) => p - q); return a.length ? a[a.length >> 1] : f; };
  const T = (x, z, f = .8) => { if (P3) return T3(Math.abs(x) < .045 ? .045 : x, z, f); if (Math.abs(x) < .045) x = .045;   /* neben Antenne und Finne messen */ for (let k = 0; k < 5; k++) { const h = H.hit('t', x * (1 - k * .012) + 1e-4, z + 1e-4); if (h) return h.d; } return f; };
  const F = (x, y) => { let m = -9; for (const o of [0, -.03, .03, .06, -.06]) m = Math.max(m, H.hit('f', x + 1e-4, y + o)?.d ?? -9); return m > 0 ? m : L / 2 - .15; }, R = (x, y) => { let m = -9; for (const o of [0, -.03, .03, .06, -.06]) m = Math.max(m, H.hit('r', x + 1e-4, y + o)?.d ?? -9); return m > 0 ? -m : -L / 2 + .15; };
  const X = (z, y, lim = W + .12) => H.hit('s', z + 1e-4, y, lim)?.d ?? null, seg = q > 1 ? 1 : .6;
  const rohr = (mat, P, r, k = .12, sg = 8) => { const c = new THREE.CatmullRomCurve3(P.map(p => V(...p)), false, 'catmullrom', k); M.geo(mat, new THREE.TubeGeometry(c, Math.max(2, Math.round((P.length - 1) * (P.length > 2 ? 7 : 1) * seg)), r, sg)); };
  const beide = (mat, P, r, k, sg) => { rohr(mat, P, r, k, sg); rohr(mat, P.map(([x, y, z]) => [-x, y, z]), r, k, sg); };
  const zyl = (mat, x, y, z, r0, r1, h, ax = 'y', sg = 16, tilt = 0) => { const m = new THREE.Matrix4(); if (ax === 'z') m.makeRotationX(Math.PI / 2 + tilt); else if (ax === 'x') m.makeRotationZ(-Math.PI / 2); M.geo(mat, new THREE.CylinderGeometry(r0, r1, h, sg), m.setPosition(x, y, z)); };
  // Blech auf der Haut: a,b im Raster, Höhe h über der Fläche
  const auf = (view, mat, P2, h = .004, mir = true, nu = 8, nv = 4, uv) => {      // P2(u, v) -> [a, b]
    const P = [], N = []; for (let i = 0; i <= nu; i++) { const r = [], m = []; for (let j = 0; j <= nv; j++) { const [a, b] = P2(i / nu, j / nv), t = H.hit(view, a + 1e-4, b + 1e-4, view === 's' ? W + .12 : 9); if (!t) { r.push(null); m.push(null); continue; } const l = Math.hypot(...t.n) || 1, k = t.n.map(x => x / l), p = view === 't' ? [a, t.d, b] : view === 's' ? [t.d, b, a] : [a, b, view === 'f' ? t.d : -t.d]; r.push(p.map((x, o) => x + k[o] * h)); m.push(k); } P.push(r); N.push(m); }
    let f = null; for (const [i, r] of P.entries()) for (const [j, p] of r.entries()) if (!p) { const o = r.findIndex(Boolean); if (o < 0) { if (!f) return 0; P[i] = f[0].map(x => [...x]); N[i] = f[1]; break; } const e = r.reduce((b, x, k) => x && (b < 0 || Math.abs(k - j) < Math.abs(b - j)) ? k : b, -1); r[j] = [...r[e]]; N[i][j] = N[i][e]; } else if (r.every(Boolean)) f = [r, N[i]];
    M.grid(mat, P, AX[view][2] === 0 ? [1, 0, 0] : AX[view][2] === 1 ? [0, 1, 0] : [0, 0, view === 'f' ? 1 : -1], mir, uv, N); return 1;
  };
  const foil = (mat, y, z, w, c, a, cu = 0, t = 1.5) => { const nx = 7, P = [], Y = x => y + cu * (1 - (x / w) ** 2); for (let i = 0; i <= nx; i++) { const x = w * i / nx; P.push(PF.map(([u, h]) => [x, Y(x) + h * c * t + Math.sin(a) * u * c, z - u * c * Math.cos(a)])); } M.grid(mat, P, p => [0, p[1] - Y(p[0]) + (p[2] - z) * Math.tan(a), 0]); const e = P[nx]; M.grid(mat, [e, e.map(() => [w, Y(w), z])], [1, 0, 0]); };
  const hutze = (mat, x, w, h, zf, zb) => { for (const e of x ? [1, -1] : [1]) { const P = [], nx = 10; for (let i = 0; i <= nx; i++) { const u = i / nx * 2 - 1, k = 1 - Math.abs(u) ** 5, l = zf - zb, p = (b, dz, hh, o = 0) => { const X0 = (x + u * w * b) * e, z = zf - dz; return [X0, T(X0, z) + hh * k + o, z]; }; P.push([p(1, 0, 0, -.015), p(.97, .015, h), p(.95, l * .25, h * 1.06), p(.9, l * .6, h * .72), p(.8, l, 0, -.006)]); } M.grid(mat, P, [0, 1, .2], false); maul(P); } };
  const maul = P => M.grid('seam', P.slice(1, -1).map(r => [.1, .84].map(t => [lerp(r[0][0], r[1][0], t), lerp(r[0][1], r[1][1], t), lerp(r[0][2], r[1][2], t) + .004])), [0, 0, 1], false);   // dunkle Öffnung einer Hutze

  if (P3) { const t = alt3d({ M, H, T, F, R, X, auf, foil, rohr, beide, zyl, hutze, V, lerp }, S, P3, HAND[passId(S.id)] || {}, v, B); if (t) out.tips = t; }
  // ---- Heck ----
  const dk = S.deck || [L - .12, 0], zd = zOf(dk[0]), sw = S.spW ?? W * .8, yd = T(sw * .5, zd, dk[1] || .9), sp = n('spoiler');
  if (sp === 7) { const y = yd + .33, z = zd - .06; foil('carbon', y, z, sw * 1.14, .3, .16, .015); M.box2('carbon', sw * 1.145, y - .02, z, .012, .2, .36); for (const e of [1, -1]) for (const o of [-.012, .012]) rohr('trim', [[(sw * .46 + o) * e, T(sw * .46, zd + .16) - .01, zd + .16], [(sw * .46 + o) * e, y - .02, zd + .2], [(sw * .46 + o) * e, y + .09, zd + .1], [(sw * .46 + o) * e, y + .02, zd - .03]], .011, .5); }
  if (sp === 8) { foil('paint', yd + .2, zd, sw * 1.05, .22, .1, .01); foil('paint', yd + .38, zd - .07, sw * 1.05, .2, .2, .01); M.box2('carbon', sw * 1.055, yd + .27, zd - .04, .012, .32, .34); M.box2('trim', sw * .55, yd + .09, zd + .01, .014, .22, .13, -.1); }
  if (sp === 9) { const h = .2, z = zd - .03; M.box('alu', 0, yd + h / 2 + .015, z, sw * 2.06, h, .007, -.2); M.box('trim', 0, yd + .015, z + .02, sw * 2.02, .012, .05); for (const x of [.25, .8]) beide('chrome', [[sw * x, yd + h * .82, z - .02], [sw * x, T(sw * x, zd + .2) - .005, zd + .2]], .006, 0, 6); for (let i = -4; i <= 4; i++) zyl('trim', i * sw * .23, yd + .06, z - .001, .009, .009, .02, 'z', 6); }
  const rf = n('rfl'), xr = wT * .88;
  if (rf === 1) { const P = []; for (let i = 0; i <= 14; i++) { const u = i / 7 - 1, x = u * xr, e = 1 - .6 * u ** 8, z = zR + .06 - .035 * u * u, y = T(x, z); P.push([[x, y - .003, z], [x, y + .018 * e, z - .07], [x, y + .036 * e, z - .15], [x, y + .026 * e, z - .152], [x, Math.max(T(x, z - .12), y - .03) - .01, z - .12]]); } M.grid('paint', P, [0, 1, -.1], false); }
  if (rf === 2) { const y = T(0, zR) + .075, z = zR - .06; foil('carbon', y, z, xr, .2, .1, .012); M.box2('carbon', xr + .003, y - .012, z, .009, .075, .21); for (const x of [.3, .8]) M.box2('trim', xr * x, lerp(T(xr * x, zR + .03), y, .5) - .01, zR + .015, .012, y - T(xr * x, zR + .03) + .03, .1); }
  if (rf === 3) { const N = 7, w = i => lerp(wT * .84, wB * .74, i / N), z = i => lerp(zR - .06, zE + .07, i / N); for (let i = 0; i < N; i++) { const P = [], st = Math.hypot(z(1) - z(0), T(0, z(1)) - T(0, z(0))); for (let k = 0; k <= 10; k++) { const u = k / 5 - 1, x = u * w(i), y = T(x, z(i)) + .012, y2 = T(x, z(i) - st * .55) + .05; P.push([[x, y, z(i)], [x, Math.max(y2, y - st * .22), z(i) - st * .8], [x, Math.max(y2, y - st * .22) - .012, z(i) - st * .8]]); } M.grid('satin', P, [0, 1, .1], false); } for (const e of [1, -1]) M.grid('satin', Array.from({ length: N + 1 }, (_, i) => { const x = w(i), y = T(x * e, z(i)); return [[x * e, y + .002, z(i)], [x * e, y + .05, z(i) - .02], [(x + .012) * e, y + .05, z(i) - .02], [(x + .012) * e, y + .002, z(i)]]; }), [e, .3, 0], false); }
  const df = n('diff'), yl = gc + (S.rkR || 0) * .8;
  if (df > 2 || df && !P3) { const zr = R(.2, yl + .12), za = zr + .34, ze = zr - .1, w = W * .7, P = []; for (const [x, y] of [[0, 0], [w * .55, 0], [w, .012]]) P.push([[x, gc - .02 + y, za], [x, lerp(gc, yl, .5) + y, zr + .1], [x, yl + .035 + y, ze]]); M.grid('carbon', P, [0, -1, 0]); M.grid('carbon', P.map(r => r.map(([x, y, z]) => [x, y + .012, z])), [0, 1, 0]); M.box('carbon', 0, yl + .042, ze, w * 2, .02, .012); for (let i = -3; i <= 3; i++) { const g = new THREE.BoxGeometry(.01, .13, .42), p = g.attributes.position; for (let k = 0; k < p.count; k++) if (p.getY(k) < 0 && p.getZ(k) < 0) p.setZ(k, p.getZ(k) + .07); M.geo('carbon', g, new THREE.Matrix4().setPosition(i * w * .32, yl - .02, zr + .1)); } if (!P3 || v.exhaust !== 3) M.box('trim', 0, yl + .075, ze + .035, .1, .06, .06); if (!P3 || v.exhaust !== 3) M.box('tails', 0, yl + .075, ze + .002, .08, .042, .01); }

  // ---- Front ----
  const lp = n('lip'), yf = gc + (S.rkF || 0);
  if (lp === 4) { const w = W * .97, P = []; for (let i = 0; i <= 24; i++) { const u = i / 12 - 1, x = u * w, z = F(Math.min(Math.abs(x), W * .86) * Math.sign(x || 1), yf + .08) + .1 - .06 * u ** 8, y = yf - .02; P.push([[x, y + .014, z - .55], [x, y + .014, z], [x, y, z], [x, y, z - .55]]); } M.grid('carbon', P, [0, 0, 1], false); M.grid('carbon', P.map(r => [r[0], r[1]]), [0, 1, 0], false); M.grid('carbon', P.map(r => [r[2], r[3]]), [0, -1, 0], false); for (const x of [W * .3, W * .62]) beide('chrome', [[x, yf, F(x, yf + .08) + .06], [x, yf + .2, F(x, yf + .2) - .01]], .006, 0, 6); M.box2('carbon', w, yf + .05, F(W * .86, yf + .08) - .1, .01, .12, .26); }
  if (lp === 5) { for (const [y0, l, o] of [[yf + .1, .34, .075], [yf + .25, .3, .062]]) { const z0 = F(W * .8, y0) + .01, P = []; for (let i = 0; i <= 8; i++) { const t = i / 8, z = z0 - l * t, y = y0 + .07 * t * t, x = X(z, y); if (x === null) continue; const e = o * Math.sin(Math.min(1, t * 1.5 + .12) * Math.PI / 2); P.push([[x - .02, y, z], [x + e, y + .008, z - .02], [x + e, y - .002, z - .02], [x - .02, y - .01, z]]); } if (P.length > 2) { M.grid('carbon', P.map(p => p.slice(0, 2)), [0, 1, 0]); M.grid('carbon', P.map(p => p.slice(1, 3)), [1, 0, 0]); M.grid('carbon', P.map(p => p.slice(2)), [0, -1, 0]); } } const P = []; for (let i = 0; i <= 24; i++) { const u = i / 12 - 1, x = u * W * .92, z = F(Math.min(Math.abs(x), W * .84) * Math.sign(x || 1), yf + .05) + .035 - .05 * u ** 8; P.push([[x, yf + .012, z - .15], [x, yf + .012, z], [x, yf - .022, z - .01], [x, yf - .022, z - .15]]); } M.grid('akzent', P, [0, 0, 1], false); }
  const Fb = P3 ? (x, y) => Math.max(F(x, y), F(W * .55, y), F(W * .3, y)) - (Math.abs(x) > W * .4 ? .02 : 0) : F, bu = n('bull'), yh = S.hl?.[1] ?? .62;
  if (bu & 1) { const y0 = yf + .06, y1 = Math.min(yh - .04, y0 + .36), w = W * .5, zm = x => Math.max(Fb(x, y0 + .03), Fb(x, (y0 + y1) / 2), Fb(x, y1)) + .055; beide('trim', [[0, y0, zm(0)], [w * .85, y0, zm(w)], [w, y0 + .06, zm(w)], [w * .94, y1 - .05, zm(w)], [w * .78, y1, zm(w * .8)], [0, y1, zm(0)]], .02, .5, 10); beide('trim', [[w * .4, y0, zm(w * .4)], [w * .4, y1, zm(w * .4)]], .015, 0); beide('trim', [[w * .9, (y0 + y1) / 2, zm(w) - .02], [w * .9, (y0 + y1) / 2, Fb(w * .9, (y0 + y1) / 2) - .06]], .016, 0); }
  if (bu > 1) { const r = Math.min(.09, W * .098), y = yh + (bu === 3 ? .02 : -.01), z = x => Math.max(Fb(x, y), Fb(x, y - r)) + .05; for (const x of [W * .17, W * .43]) for (const e of [1, -1]) { zyl('trim', x * e, y, z(x) - .01, r, r * .72, .07, 'z'); zyl('chrome', x * e, y, z(x) + .027, r * 1.03, r * 1.03, .012, 'z', 20); zyl('ledw', x * e, y, z(x) + .031, r * .9, r * .9, .01, 'z', 20); M.box('trim', x * e, y, z(x) + .037, .008, r * 1.8, .004); } beide('trim', [[0, y - r - .012, z(0) - .02], [W * .55, y - r - .012, z(W * .5) - .02]], .012, 0); beide('trim', [[W * .3, y - r - .012, z(W * .3) - .02], [W * .3, y - r - .03, Fb(W * .3, y - r) - .08]], .012, 0); }
  const tw = n('tow'); if (tw) for (const f of [1, -1]) if (tw & (f > 0 ? 1 : 2)) { const x = f > 0 ? -W * .42 : W * .42, y = f > 0 ? yf + .13 : yl + .15, z = (f > 0 ? F : R)(x, y); zyl('trim', x, y, z, .011, .011, .05, 'z', 8); const P = []; for (let i = 0; i <= 14; i++) { const a = i / 14 * Math.PI * 2; const r = [.034, .042], c = [Math.sin(a), 1 - Math.cos(a)]; P.push([[x - .017, y - c[1] * .012 + c[0] * r[0] * .55, z + f * (.012 + c[1] * .042)], [x + .017, y - c[1] * .012 + c[0] * r[0] * .55, z + f * (.012 + c[1] * .042)]]); } M.grid('akzent2', P, [0, 1, 0], false); }

  // ---- Seite ----
  const sk = n('skirt'), z1 = P3?.z1 ?? B.sf - RF - .03, z2 = P3?.z2 ?? B.sr + RR + .03, wx = [0, .05, .06, .075, .06][v.kit | 0] || 0;
  if (sk === 3) { const xo = W + .05 + wx; M.box2('carbon', xo - .1, gc - .008, (z1 + z2) / 2, .2, .014, z1 - z2); M.box2('carbon', xo - .005, gc + .035, z2 + .12, .01, .1, .24); for (const t of [.2, .5, .8]) { const z = lerp(z1, z2, t); beide('chrome', [[xo - .03, gc, z], [(X(z, gc + .15) ?? W) - .008, gc + .15, z]], .006, 0, 6); } }
  if (sk === 4) { const P = []; for (let i = 0; i <= 12; i++) { const t = i / 12, z = lerp(z1 + .01, z2 - .01, t), x = X(z, gc + .11) ?? W, e = .032 + .02 * t + wx * .5 * Math.abs(2 * t - 1) ** 3; P.push([[x - .004, gc + .115, z], [x + e * .75, gc + .07, z], [x + e, gc + .02, z], [x + e * .85, gc - .045, z], [x - .1, gc - .045, z]]); } M.grid('paint', P, [1, 0, 0]); for (const r of [P[0], P[12]]) M.grid('paint', [r, r.map(p => [r[0][0] - .1, Math.min(p[1], gc + .05), p[2]])], [0, 0, r === P[0] ? 1 : -1]); }
  const fl = n('flap'); if (fl) for (const [z, tr, w] of [[B.sf - RF - .015, B.trackF, .22], [B.sr - RR - .015, B.trackR, .25]]) { const y1 = B.wr * .95, y0 = .07, m = fl === 2 ? 'akzent2' : 'trim'; M.box2(m, tr - w / 2 + .01, (y0 + y1) / 2, z, w, y1 - y0, .009, .1); M.box2('trim', tr - w / 2 + .01, y1, z + .012, w, .025, .02); }
  const vt = n('vent');
  if (vt === 1 || vt === 2) {
    const zd0 = S.doors?.[0] ? zOf(S.doors[0][0]) : z1 - .3, a = B.sf - RF - .055, b = Math.max(zd0 + .035, a - .17), yb = S.wr * 1.5, y0 = yb - .06, y1 = yb + .13, sk2 = -.05, P2 = (u0, u1, v0, v1) => (u, t) => { const w = lerp(v0, v1, t); return [lerp(a, b, lerp(u0, u1, u)) + sk2 * w, lerp(y0, y1, w)]; };
    if (vt === 2) auf('s', 'carbon', P2(-.12, 1.1, -.12, 1.12), .004, true, 6, 6); for (let i = 0; i < 4; i++) auf('s', 'seam', P2(i / 4 + .03, i / 4 + .15, .02, .98), .0065, true, 1, 6); if (vt === 2) for (let i = 0; i < 4; i++) auf('s', 'gloss', P2(i / 4 + .15, i / 4 + .22, 0, 1), .013, true, 1, 6);
  }
  if (vt === 3) for (let i = 0; i < 6; i++) { const z = B.sf + .17 - i * .066, x = W * .8; auf('t', 'seam', (u, t) => [lerp(x - .085, x + .055, u), z - t * .034], .004, true, 5, 1); auf('t', 'paint', (u, t) => [lerp(x - .085, x + .055, u), z + .004 + t * .022], .012, true, 5, 1); }

  // ---- Haube ----
  const hd = n('hood'), hs = lerp(S.hood?.[0] ?? .25, s0, .6), hz = zOf(hs), room = Math.min(1, (s0 - .2) / .9);
  if (hd === 5) for (const e of [1]) { const l = .34 * room; auf('t', 'carbon', (u, t) => [lerp(.13, .43, u) * (W / .9) + .03 * t, hz + l / 2 - t * l], .004, true, 6, 6); for (let i = 0; i < 4; i++) { auf('t', 'seam', (u, t) => [lerp(.155, .405, u) * (W / .9) + .03 * (i + .5) / 4, hz + l * (.45 - i * .235) - t * l * .13], .0065, true, 6, 1); auf('t', 'gloss', (u, t) => [lerp(.155, .405, u) * (W / .9) + .03 * (i + .5) / 4, hz + l * (.45 - i * .235) + .006 + t * l * .06], .014, true, 6, 1); } }
  if (hd === 6) hutze('paint', 0, .4 * W / .9, .085, hz + .26 * room, hz - .3 * room);
  if (hd === 7) hutze('paint', .27 * W / .9, .13, .06, hz + .2 * room, hz - .24 * room);
  const pn = n('pins'), zp = zOf((S.hood?.[0] ?? .25) + .16);
  if (pn === 1) for (const e of [1, -1]) { const x = W * .52 * e, y = T(x, zp); zyl('chrome', x, y + .003, zp, .034, .036, .008, 'y', 18); zyl('trim', x, y + .012, zp, .007, .007, .03, 'y', 8); M.box('akzent2', x + .02 * e, y + .012, zp - .03, .008, .004, .07); }
  if (pn === 2) { const z0 = L / 2 - .1; auf('t', 'leder', (u, t) => [W * .42 + (u - .5) * .042, lerp(z0, zW + .06, t)], .006, true, 1, 14); for (const e of [1, -1]) M.box('chrome', W * .42 * e, T(W * .42 * e, zp) + .009, zp, .058, .008, .045); }

  // ---- Auspuff ----
  const ex = P3 && n('exhaust') !== 5 && n('exhaust') !== 8 ? 0 : n('exhaust'), tips = [], ey = P3 ? HAND[passId(S.id)]?.aus?.[1] ?? P3.yl + .05 : S.exY ?? gc + (S.rkR || 0) * .8 + .05;
  const topf = (mat, x, y, z, r, l, ri = .87) => { const g = new THREE.LatheGeometry([[r * ri, l * .8], [r * ri, .004], [r * .94, 0], [r, .007], [r, l]].map(p => new THREE.Vector2(...p)), 22).rotateX(Math.PI / 2); M.geo(mat, g, new THREE.Matrix4().setPosition(x, y, z)); M.geo('seam', new THREE.CircleGeometry(r * ri, 18).rotateY(Math.PI), new THREE.Matrix4().setPosition(x, y, z + .05)); };
  if (ex === 5) { const x = W + .02 + wx, y = gc + .015, zb = z2 + .1; for (const e of [1, -1]) { rohr('chrome', [[(x - .2) * e, y, z1 - .02], [(x - .06) * e, y, z1 - .1], [(x - .03) * e, y, z1 - .24], [(x - .03) * e, y, zb]], .036, .5, 12); M.box('seam', (x - .03) * e, y, zb - .001, .046, .046, .004); M.soft('titan', (x - .03) * e, y, (z1 + z2) / 2 - .05, .1, .09, (z1 - z2) * .5, .35); tips.push([(x - .03) * e, y, zb - .04]); } }
  if (ex === 6) for (const e of [1, -1]) for (const o of [0, .115]) { const x = (W * .56 + o) * e, z = R(x, ey) - .035; topf('titan', x, ey, z + .055, .052, .16); topf('blau', x, ey, z, .0525, .06); tips.push([x, ey, z - .04]); }
  if (ex === 7) { const x = -W * .55, z = R(x, ey) - .13, m = new THREE.Matrix4().makeRotationY(.12).premultiply(new THREE.Matrix4().makeRotationX(.1)).setPosition(x, ey + .01, z), a = (mat, P) => M.geo(mat, new THREE.LatheGeometry(P.map(p => new THREE.Vector2(...p)), 24).rotateX(Math.PI / 2), m); a('alu', [[.05, .1], [.05, .004], [.056, 0], [.06, .006], [.062, .05], [.085, .07], [.088, .09], [.088, .4]]); a('blau', [[.0625, .012], [.0632, .04]]); M.geo('seam', new THREE.CircleGeometry(.05, 18).rotateY(Math.PI).translate(0, 0, .06), m); tips.push([x, ey, z - .05]); }
  if (ex === 8) for (const e of [1, -1]) for (const [o, h] of [[0, .28], [.075, .14]]) { const xa = P3 ? HAND[passId(S.id)]?.aus?.[0] ?? W * .6 : W * .6, x = (Math.max(xa, W * .45) + o) * e, z = (P3 ? Math.min(...Array.from({ length: 12 }, (_, i) => R(x, ey + i * .06)), ...Array.from({ length: 6 }, (_, i) => R(x * .8, ey + i * .08))) : R(x, ey)) + .02, yt = T(0, zR, 1.3) + h, P = [[x, ey, z + .1], [x, ey, z - .1], [x, ey + .1, z - .17], [x, yt, z - .2 - (yt - ey) * .26]]; rohr('chrome', P, .024, .5, 10); const d = V(0, yt - ey - .1, -.03 - (yt - ey) * .26).normalize(), g = new THREE.CylinderGeometry(.034, .024, .08, 12, 1, true); M.geo('chrome', g, new THREE.Matrix4().compose(V(x, yt, P[3][2]), new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), d), V(1, 1, 1))); if (!o) tips.push([x, yt + .04, P[3][2] - .02]); }
  if (tips.length) out.tips = tips;

  // ---- Dach ----
  const fi = n('fin'), zM = (zD + zR) / 2, dl = zD - zR, wr = wT * .86;
  const traeger = () => { const zs = [zM + Math.min(.38, dl * .36), zM - Math.min(.38, dl * .36)], y = Math.max(...zs.map(z => Math.max(T(0, z), T(wr * .8, z)))) + .045; for (const z of zs) { M.soft('trim', 0, y, z, wr * 2.1, .026, .055, .5, 0, 0, 0, 10); for (const e of [1, -1]) { const t = T(wr * .92 * e, z); M.box('trim', wr * .92 * e, (y + t) / 2, z, .035, y - t + .012, .06); } } return [y + .014, zs[0], zs[1]]; };
  if (fi === 1) { const z = zR + .16, y = T(0, z), P = [], N = 8; for (let i = 0; i <= N; i++) { const t = i / N, h = .085 * Math.sin(Math.min(1, t * 1.02) * Math.PI / 2) * (t > .86 ? 1 - ((t - .86) / .14) ** 2 : 1), w = .022 * Math.sin(Math.PI * Math.min(.97, t * .85 + .1)), zz = z + .1 - t * .2; P.push([[w, T(0, zz) - .004, zz], [w * .8, T(0, zz) + h * .5, zz - .01 * t], [0, T(0, zz) + h, zz - .02 * t]]); } M.grid('paint', P, [1, .2, 0]); }
  if (fi === 2) for (let i = -3; i <= 3; i++) { const x = i * wr * .27, z = zR + .075 - .02 * Math.abs(i) / 3, y = T(x, z), g = new THREE.BoxGeometry(.012, .042, .095), p = g.attributes.position; for (let k = 0; k < p.count; k++) if (p.getY(k) > 0) { p.setX(k, p.getX(k) * .4); if (p.getZ(k) > 0) p.setZ(k, -.02); } M.geo('gloss', g, new THREE.Matrix4().makeRotationY(-i * .05).setPosition(x, y + .016, z)); }
  if (fi === 3) { const w = .19, z0 = zD - .13, l = Math.min(.55, dl * .7), P = []; for (let i = 0; i <= 12; i++) { const u = i / 6 - 1, k = 1 - Math.abs(u) ** 5, p = (b, d, h) => { const x = u * w * b, z = z0 - d; return [x, T(x, z) + h * k - .004, z]; }; P.push([p(1, 0, 0), p(.98, .01, .085), p(.96, l * .3, .092), p(.85, l * .7, .05), p(.6, l, 0)]); } M.grid('paint', P, [0, 1, .2], false); maul(P); }
  if (fi === 4) { const z = zD - .06, y = Math.max(T(0, z), T(wr * .6, z)) + .062; M.box('trim', 0, y, z, wr * 1.9, .062, .06); M.box('ledw', 0, y, z + .032, wr * 1.84, .044, .006); for (let i = -5; i <= 5; i++) M.box('trim', i * wr * .167, y, z + .035, .008, .05, .006); for (const e of [1, -1]) { const t = T(wr * .9 * e, z); M.box('trim', wr * .9 * e, (y + t) / 2 - .01, z, .03, y - t, .045); } }
  if (fi >= 5 && fi <= 8) {
    const [y, za, zb] = traeger(), zm = (za + zb) / 2, l = za - zb;
    if (fi === 6) { for (const x of [-1, 1]) rohr('trim', [[wr * .88 * x, y + .02, za + .06], [wr * .88 * x, y + .02, zb - .06]], .012, 0, 6); rohr('trim', [[-wr * .88, y + .02, za + .06], [wr * .88, y + .02, za + .06]], .012, 0, 6); rohr('trim', [[-wr * .88, y + .02, zb - .06], [wr * .88, y + .02, zb - .06]], .012, 0, 6); const r = Math.min(.3, l * .55 + .06), x = -wr * .88 + r + .01; M.geo('tyre', new THREE.TorusGeometry(r * .8, r * .27, 10, 26).scale(1, 1, 1.1).rotateX(Math.PI / 2), new THREE.Matrix4().setPosition(x, y + r * .29, zm)); zyl('silver', x, y + r * .3, zm, r * .56, r * .56, r * .36, 'y', 22); for (let i = 0; i < 5; i++) zyl('seam', x + Math.cos(i * 1.257) * r * .34, y + r * .482, zm + Math.sin(i * 1.257) * r * .34, r * .09, r * .09, .004, 'y', 10); const kx = wr * .88 - .12; M.soft('akzent', kx, y + .085, zm + .02, .16, .17, .3, .25); M.box('akzent', kx, y + .18, zm + .02, .03, .025, .16); zyl('trim', kx, y + .18, zm + .13, .022, .022, .04, 'y', 10); }
    if (fi === 7) { const lb = Math.min(2.1, dl + 1.15), P = [], N = 20, zc = zm - .1; for (let i = 0; i <= N; i++) { const t = i / N, w = .27 * Math.sin(Math.PI * Math.min(1, t * .93 + .035)) ** .55, z = zc + lb / 2 - t * lb, r = .1 * (1 - t) ** 5 + .03 * t ** 8; P.push([[0, y + .062 + r, z], [w * .7, y + .06 + r, z], [w, y + .035 + r, z], [w * .7, y + .008 + r, z], [0, y + .004 + r, z]]); } M.grid('akzent', P, p => [p[0], p[1] - y - .035, 0]); M.grid('weiss', P.slice(1, N).map(r => [[0, r[0][1] + .0015, r[0][2]], [.022, r[0][1] + .001, r[0][2]]]), [0, 1, 0]); for (const z of [za, zb]) M.box('trim', 0, y + .064, z, .52, .006, .03); M.box('trim', 0, y - .045, zc - lb / 2 + .2, .012, .11, .09); }
    if (fi === 8) { const lb = Math.min(1.75, dl + .85); M.soft('gloss', 0, y + .15, zm - .05, wr * 1.45, .3, lb, .32, .02, 0, 0, 22); M.box('trim', 0, y + .125, zm - .05, wr * 1.4, .014, lb * .9); }
  }
  if (fi === 9) { const z = zM + dl * .12, y = T(0, z); M.box('trim', 0, y + .012, z, .36, .03, .13); M.box('weiss', 0, y + .09, z, .4, .13, .1); for (const f of [1, -1]) M.geo('schild', new THREE.PlaneGeometry(.4, .13).rotateY(f > 0 ? 0 : Math.PI), new THREE.Matrix4().setPosition(0, y + .09, z + .054 * f)); }

  // ---- Innenraum ----
  const cg = n('cage'); if (cg) {
    const ss = (S.seat ?? lerp(gh[1][0], gh[2][0], .5) + .32) + .36, z = Math.max(zOf(ss), zR + .06), fy = gc + .16, yb = gh[0][1], ro = (x, zz) => T(x, zz) - .085, xo = wT * .86, m = 'kaefig', r = .021, bx = wB - .1;
    rohr(m, [[-bx, fy, z], [-bx, yb - .02, z], [-xo, ro(xo, z) - .06, z], [-xo * .84, ro(xo * .84, z), z], [xo * .84, ro(xo * .84, z), z], [xo, ro(xo, z) - .06, z], [bx, yb - .02, z], [bx, fy, z]], r, .35); rohr(m, [[-bx * .96, fy + .1, z], [xo * .8, ro(xo * .8, z) - .02, z]], r * .85, 0); rohr(m, [[-bx, yb - .04, z], [bx, yb - .04, z]], r * .85, 0);
    const z3 = Math.max(zE + .12, z - .95), y3 = Math.min(yb - .02, T(xo * .7, z3) - .12); beide(m, [[xo * .78, ro(xo * .78, z) - .01, z], [xo * .72, lerp(ro(xo * .78, z), y3, .5) - .035, (z + z3) / 2], [xo * .72, y3, z3]], r * .9, .3);
    if (cg === 2) { const zf = zD - .08, zg = zW - .22; beide(m, [[xo * .92, ro(xo * .9, z) - .03, z], [xo * .94, ro(xo * .9, zf) - .02, zf], [lerp(xo, bx, .55), lerp(ro(xo, zf), yb, .55) - .05, (zf + zg) / 2], [bx, yb - .1, zg], [bx, fy, zg - .04]], r, .3); rohr(m, [[-xo * .92, ro(xo * .9, zf) - .02, zf], [xo * .92, ro(xo * .9, zf) - .02, zf]], r * .85, 0); beide(m, [[bx, yb + .02, z], [bx, yb - .16, zg - .02]], r * .85, 0); beide(m, [[bx, fy + .1, z], [bx, yb - .12, zg - .02]], r * .85, 0); rohr(m, [[-xo * .75, ro(xo * .75, z) - .01, z], [xo * .75, ro(xo * .75, zf) - .01, zf]], r * .8, 0); }
  }

  // ---- Beklebung ----
  if (n('banner')) { const za = lerp(zD, zW, .03), zb = lerp(zD, zW, .25), wx0 = wT * .9, w1 = lerp(wT, wB, .25) * .9; auf('t', 'banner', (u, t) => [(u * 2 - 1) * lerp(wx0, w1, t), lerp(za, zb, t)], .006, false, 20, 4, (u, t) => [u, 1 - t]); out.ba = 2 * wx0 / Math.hypot(za - zb, T(0, za) - T(0, zb)); }
  if (n('deko')) { const y0 = gc + .1, y1 = gh[0][1] - .15, a = z1 - .02 - (S.fl ?? .02), b = Math.max(z2 + .03, ...(S.det || []).filter(d => d[0] === 's' && d[1] === 'HOLE').map(d => zOf(Math.min(...d[2].map(p => p[0]))) + .03).filter(z => z < a - .55), P3 && S.mid ? a - 1.35 : -9), P = [], N = []; for (let i = 0; i <= 26; i++) { const r = [], m = []; for (let j = 0; j <= 8; j++) { const z = lerp(b, a, i / 26), y = lerp(y0, y1, j / 8), t = H.hit('s', z + 1e-4, y, W + .05); r.push([(t?.d ?? W) + .0045, y, z]); m.push(t ? t.n : [1, 0, 0]); } P.push(r); N.push(m); } M.grid('deko', P, [1, 0, 0], true, (u, t, p, e) => [e > 0 ? 1 - u : u, t], N); out.da = (a - b) / (y1 - y0); }
  out.geos = M.build(); if (P3 && out.geos.paint) { out.geos.lack = out.geos.paint; delete out.geos.paint; } if (A.size > 10) { const [k, o] = A.entries().next().value; for (const g of Object.values(o.geos)) g.dispose(); A.delete(k); } A.set(key, out); return out;
}
