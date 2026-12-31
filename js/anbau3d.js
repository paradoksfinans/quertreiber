// Klassische Tuningteile für die fertigen 3D-Modelle. Jedes Teil folgt der gemessenen Karosserie des jeweiligen Autos:
// Lippe und Diffusor den Stoßstangen, Backen den echten Radausschnitten, Flügel der Heckkante, Endrohre den Serienöffnungen.
import * as THREE from 'three';
const wert = (c, x) => c[0] + c[1] * x * x + c[2] * x ** 4;
function passe(X, Y, G) {                                // gewichtete Ausgleichskurve a + b x² + c x⁴
  const A = [[1e-9, 0, 0, 0], [0, 1e-9, 0, 0], [0, 0, 1e-3, 0]]; X.forEach((x, i) => { const f = [1, x * x, x ** 4]; for (let r = 0; r < 3; r++) { for (let c = 0; c < 3; c++) A[r][c] += G[i] * f[r] * f[c]; A[r][3] += G[i] * f[r] * Y[i]; } });
  for (let k = 0; k < 3; k++) for (let r = 0; r < 3; r++) if (r !== k) { const m = A[r][k] / A[k][k]; for (let c = k; c < 4; c++) A[r][c] -= m * A[k][c]; } return A.map((r, i) => r[3] / r[i]);
}
const clamp = (x, a, b) => Math.max(a, Math.min(b, x)), med3 = a => a.map((x, i) => [a[Math.max(0, i - 1)], x, a[Math.min(a.length - 1, i + 1)]].sort((p, q) => p - q)[1]);
// Glatte Außenlinie über Öffnungen hinweg: obere konvexe Hülle der Punkte [u, d]
export function huelle(P) { const h = []; for (const p of P) { while (h.length > 1) { const [a, b] = h.slice(-2); if ((b[0] - a[0]) * (p[1] - a[1]) - (b[1] - a[1]) * (p[0] - a[0]) >= 0) h.pop(); else break; } h.push(p); } return P.map(([u]) => { let i = 0; while (i < h.length - 2 && h[i + 1][0] < u) i++; const [a, b] = [h[i], h[i + 1]]; return a[1] + (b[1] - a[1]) * (u - a[0]) / (b[0] - a[0] || 1); }); }

export function alt3d(K, S, P, D, v, B) {
  const { M, H, T, F, R, X, auf, foil, rohr, beide, zyl, hutze, V, lerp } = K, n = k => v[k] | 0, W = P.W, gc = P.gc, L = S.len, zOf = s => L / 2 - s, yf = P.yf, yl = P.yl;
  // Umriss einer Stoßstange von oben: halbseitig gemessen, gespiegelt. Liefert [[x, z], ...] von links nach rechts
  const stoss = (vorn, y, w, m = 12) => { const Q = [], g = vorn ? F : R, s = vorn ? 1 : -1, z0 = Math.max(g(.02, y) * s, g(.2, y) * s); for (let i = 0; i <= m; i++) { const x = w * Math.sin(i / m * Math.PI / 2); let d = g(x, y) * s; if (d < L / 2 - .7 || Math.abs(d - (L / 2 - .15)) < 1e-6 && x > w * .5) d = null; Q.push([x, d]); }
    for (let i = 1; i <= m; i++) if (Q[i][1] === null) Q[i][1] = Q[i - 1][1] - (Q[i][0] - Q[i - 1][0]) * 1.2; Q[0][1] = z0; const q = huelle(Q), h = Q.map(([x], i) => [x, q[i] * s]); return [...h.slice(1).reverse().map(([x, z]) => [-x, z]), ...h]; };
  // Blatt entlang einer Stoßstange: steht o vor, ist t dick und reicht tief unter das Auto
  const blatt = (vorn, mat, y, w, o, t, tief, ab = 0) => { const s = vorn ? 1 : -1, Q = stoss(vorn, y + .06, w), A = Q.map(([x, z]) => { const u = Math.abs(x) / w, X0 = x * (1 + o * .3 / w); return [[X0, y + t + ab * u ** 4, z - s * tief], [X0, y + t + ab * u ** 4, z + s * (o * (1 - .35 * u ** 6))], [X0, y + ab * u ** 4, z + s * (o * (1 - .35 * u ** 6) - .006)], [X0, y + ab * u ** 4, z - s * tief]]; });
    for (const [a, b, d] of [[0, 1, [0, 1, 0]], [1, 2, [0, 0, s]], [2, 3, [0, -1, 0]]]) M.grid(mat, A.map(r => [r[a], r[b]]), d, false); for (const e of [0, A.length - 1]) M.grid(mat, [[A[e][0], A[e][1]], [A[e][3], A[e][2]]], [e ? 1 : -1, 0, 0], false); return Q; };

  // ---- Front ----
  const lp = n('lip');
  if (lp >= 1 && lp <= 3) {
    const o = [0, .028, .05, .055][lp]; blatt(1, 'carbon', yf - .016, W * .95, o, .02, .32);
    if (lp === 2) { const Q = stoss(1, yf + .08, W * .95); const z = Q[Q.length - 3][1]; for (const e of [1, -1]) { const x = W * .93; const pts = [[-.2, 0], [.04, 0], [.02, .035], [-.2, .11]].map(([d, h]) => [x * e, yf + h, z + d]); M.grid('carbon', [[pts[0], pts[3]], [pts[1], pts[2]]], [e, 0, 0], false); M.grid('carbon', [[pts[0], pts[3]], [pts[1], pts[2]]].map(r => r.map(p => [p[0] - .01 * e, p[1], p[2]])), [-e, 0, 0], false); } }
    if (lp === 3) canard(yf + .19, .26, .07);
  }
  function canard(y0, l, o) {                            // kleiner Flügel seitlich an der Stoßstange, folgt der Haut
    let z0 = F(W * .82, y0); const r = []; for (let i = 0; i <= 8; i++) { const t = i / 8, z = z0 - l * t, y = y0 + .06 * t * t, x = X(z, y); if (x === null || x < W * .6 || x > W + .03) continue; const e = o * Math.sin(Math.min(1, t * 1.5 + .1) * Math.PI / 2); r.push([[x - .025, y, z], [x + e, y + .008, z - .02], [x + e, y - .002, z - .02], [x - .025, y - .01, z]]); }
    if (r.length > 3) for (const [a, b, d] of [[0, 1, [0, 1, 0]], [1, 2, [1, 0, 0]], [2, 3, [0, -1, 0]]]) M.grid('carbon', r.map(p => [p[a], p[b]]), d);
  }

  // ---- Schweller ----
  const sk = n('skirt'), kit = n('kit'), z1 = P.z1, z2 = P.z2;
  if (sk === 1 || sk === 2) {
    const m = 14, A = []; for (let i = 0; i <= m; i++) { const z = lerp(z1 - .01, z2 + .01, i / m); A.push([z, X(z, gc + .05, W + .03) ?? W - .05]); } const x = huelle(A.map(([z, a]) => [-z, a])), o = sk === 1 ? .03 : .045;
    const G = A.map(([z], i) => { const e = Math.sin(Math.min(1, Math.min(i, m - i) / 2 + .25) * Math.PI / 2), X1 = x[i] + o * e; return [[x[i] - .16, gc + .022, z], [X1, gc + .018, z], [X1, gc - .006, z], [x[i] - .16, gc - .01, z]]; }); for (const [a, b, d] of [[0, 1, [0, 1, 0]], [1, 2, [1, 0, 0]], [2, 3, [0, -1, 0]]]) M.grid('carbon', G.map(r => [r[a], r[b]]), d);
    if (sk === 2) { const z = z2 + .13, X1 = x[m - 1] + o * .8; const q = [[.1, .015], [-.11, .015], [-.11, .12], [-.03, .1]].map(([d, h]) => [X1, gc + h, z + d]); M.grid('carbon', [[q[0], q[0]], [q[3], q[1]], [q[2], q[1]]], [1, 0, 0]); M.grid('carbon', [[q[0], q[0]], [q[3], q[1]], [q[2], q[1]]].map(r => r.map(p => [p[0] - .012, p[1], p[2]])), [-1, 0, 0]); }
  }

  // ---- Diffusor ----
  const df = n('diff');
  if (df === 1 || df === 2) {
    const w = W * (df === 1 ? .56 : .68), y = yl - .012, Q = blatt(0, 'carbon', y, w, .015 + df * .012, .016, .34), N = df === 1 ? 2 : 3, h = .06 + df * .025;
    for (let i = -N; i <= N; i++) { const x = i / (N + .35) * w, q = Q.reduce((a, b) => Math.abs(b[0] - x) < Math.abs(a[0] - x) ? b : a)[1], g = new THREE.BoxGeometry(.012, h, .32), p = g.attributes.position; for (let k = 0; k < p.count; k++) if (p.getY(k) < 0) p.setZ(k, p.getZ(k) + (p.getZ(k) < 0 ? .05 : -.05)); M.geo('carbon', g, new THREE.Matrix4().setPosition(x, y - h / 2 + .012, q + .15)); }
  }

  // ---- Verbreiterungen: folgen dem gemessenen Radausschnitt ----
  if (kit) for (const f of [1, 0]) {
    const zc = f ? B.sf : B.sr, wr = f ? B.wr : B.wrR, w = [0, .03, f ? .058 : .075, f ? .07 : .088, f ? .05 : .062][kit], N = 28, unt = y => clamp(Math.asin(clamp((wr - Math.max(y, .1) - .045) / (wr + .06), 0, .95)), 0, .7), a0 = unt(f ? Math.max(yf, gc) : gc), a1 = unt(f ? gc : Math.max(yl, gc) + .02);
    const hx = (r, t) => X(zc + Math.cos(t) * r, wr + Math.sin(t) * r), da = (r, t) => { const x = hx(r, t); return x !== null && x > W * .78 ? x : null; };
    let ri = []; for (let i = 0; i <= N; i++) { const t = lerp(-a0, Math.PI + a1, i / N); let r = wr * .97; while (r < wr + .3 && !(da(r, t) && da(r + .025, t))) r += .006; ri.push(r > wr + .28 ? null : r); }
    const gut = ri.filter(Boolean).sort((a, b) => a - b); if (gut.length < 8) continue; const m0 = gut[gut.length >> 1]; ri = ri.map(r => r === null || Math.abs(r - m0) > .085 ? m0 : r); for (let k = 0; k < 3; k++) ri = med3(ri).map((r, i, a) => (a[Math.max(0, i - 1)] + 2 * r + a[Math.min(N, i + 1)]) / 4);
    const pr = [null, [[-.012, -.7], [-.008, .75], [.012, 1], [.04, .8], [.075, .35], [.11, -.12]], [[-.012, -.7], [-.012, .92], [.012, 1], [.05, .85], [.085, .4], [.1, -.05]], null, [[-.012, -.7], [-.012, .9], [.004, 1], [.03, .95], [.055, .55], [.062, -.05]]][kit], c = Math.max(...ri) + .075;
    const rows = ri.map((r0, i) => { const t = lerp(-a0, Math.PI + a1, i / N), co = Math.cos(t), si = Math.sin(t); let q = pr; if (kit === 3) { const ro = Math.max(r0 + .045, Math.min(c / Math.max(Math.abs(co), 1e-3), c / Math.max(si, 1e-3), c * 1.27 / (Math.abs(co) + Math.max(si, 0)))) - r0; q = [[-.012, -.7], [-.012, 1], [ro * .45, 1.02], [ro * .86, .96], [ro, .7], [ro + .012, -.08]]; }
      let last = null; const b = q.map(([d]) => da(r0 + Math.max(d, .02), t)); for (let k = 0; k < b.length; k++) b[k] ??= last ?? b.find(x => x !== null) ?? W - .03, last = b[k]; const xm = Math.max(...b.slice(0, 4)); return q.map(([d, k], j) => { const r = r0 + d; return [(k > 0 ? lerp(b[j], xm, Math.min(1, k * 1.2)) : b[j]) + (k > 0 ? k * w * lerp(.3, 1, Math.min(1, Math.min(i, N - i) / 5)) : k * .06), wr + si * r, zc + co * r]; }); });
    // Längs glätten, damit Türfugen und Kanten nicht durchschlagen
    for (let k = 0; k < 2; k++) for (let j = 0; j < 5; j++) { const x = rows.map(r => r[j][0]); rows.forEach((r, i) => { r[j][0] = (x[Math.max(0, i - 1)] + 2 * x[i] + x[Math.min(N, i + 1)]) / 4; }); }
    const mat = kit === 4 ? 'trim' : 'paint'; if (kit === 3) { M.grid(mat, rows.map(r => r.slice(0, 4)), [1, .3, 0]); M.grid(mat, rows.map(r => r.slice(3)), p => [1, (p[1] - wr) * 2, (p[2] - zc) * 2]); } else M.grid(mat, rows, [1, .3, 0]);
    for (const i of [0, N]) { const r = rows[i]; M.grid(mat, [r.slice(1), r.slice(1).map(p => [r[0][0], p[1], p[2]])], [0, -1, 0]); }
    if (kit === 2) for (let i = 3; i < N - 1; i += 3) { const p = rows[i][4], q = rows[i][3], x = lerp(p[0], q[0], .4); zyl('chrome', x + .004, lerp(p[1], q[1], .4), lerp(p[2], q[2], .4), .009, .009, .012, 'x', 6); zyl('chrome', -x - .004, lerp(p[1], q[1], .4), lerp(p[2], q[2], .4), .009, .009, .012, 'x', 6); }
  }

  // ---- Heck ----
  const sp = n('spoiler'), st = P.steil, sw = P.spW, zd = zOf(P.deck[0]);
  // Heckkante je Breite: dort, wo die Fläche abfällt
  const rand = x => { let z = zd + .12, y = T(x, z, null); for (let i = 0; i < 40; i++) { const a = T(x, z - .01, null); if (a === null || y === null || a < y - .012) return [z, y ?? P.deck[1]]; y = a; z -= .01; } return [zd, T(x, zd, P.deck[1])]; };
  if (sp === 1 || sp === 6) {
    const w = sw * (st ? .97 : 1.0), N = 9, h = sp === 6 ? .085 : .032, E = []; for (let i = 0; i <= N; i++) { const x = w * i / N; E.push([x, ...rand(Math.max(x, .05))]); }
    // Kante und Höhe als ruhige Kurve über die ganze Breite (a + b x² + c x⁴), einzelne Fugen und Gitter zählen nicht
    const kurve = k => { let g = E.map(() => 1), c; for (let r = 0; r < 4; r++) { c = passe(E.map(e => e[0] / w), med3(E.map(e => e[k])), g); g = E.map((e, i) => 1 / (.004 + Math.abs(e[k] - wert(c, e[0] / w)))); } return E.map(e => wert(c, e[0] / w)); }, zs = kurve(1), ys = kurve(2), l = sp === 6 ? .17 : .1;
    M.grid('paint', E.map(([x], i) => { const u = i / N, e = 1 - .7 * u ** 6, a = zs[i] + l, k = zs[i] - .008, y = s => T(Math.max(x, .05), s, P.deck[1]), y0 = Math.max(ys[i], Math.min(y(zs[i] + .012), ys[i] + .02)); return [[x, y(a) - .003, a], [x, lerp(y(a), y0, .5) + h * .3 * e, lerp(a, k, .5)], [x, y0 + h * .82 * e, lerp(a, k, .88)], [x, y0 + h * e, k - .02], [x, y0 + h * e - .007, k - .024], [x, y0 - .012, k + .004]]; }), [0, 1, -.15]);
  }
  if (sp >= 2 && sp <= 5) {
    const k = st ? .5 : 1, c = [0, 0, .2, .26, .3, .3][sp], hy = [0, 0, .15, .26, .38, .29][sp] * k, zs = zd - (st ? .03 : 0) + [0, 0, 0, -.02, -.1, .03][sp], w = Math.min(W * .9, sw * [0, 0, 1.03, 1.1, 1.24, 1.08][sp]), xs = sw * [0, 0, .82, .5, .45, .97][sp], yb = Math.max(T(sw * .5, zd, P.deck[1]), T(.05, zd, P.deck[1]) - .03), y = yb + hy, mat = sp === 3 || sp === 4 ? 'carbon' : 'paint';
    foil(mat, y, zs, w, c, [0, 0, .12, .16, .2, .06][sp], [0, 0, .02, .01, .03, 0][sp]);
    // Stützen: von der gemessenen Fläche bis in den Flügel
    const zf = zd + (sp === 5 ? .1 : .07), fuss = (x, dz) => T(x, dz, P.deck[1]) - .012, t = [0, 0, .035, .014, .012, .045][sp], l = [0, 0, .11, .1, .1, .2][sp], sm = ['', '', 'paint', 'trim', 'silver', 'paint'][sp];
    for (const e of [1, -1]) { const g = new THREE.BoxGeometry(t, 1, l), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const o = p.getY(i) > 0, z = o ? zs + p.getZ(i) * .8 : zf + p.getZ(i); p.setY(i, o ? y - .004 : fuss(xs, z)); p.setZ(i, z); } g.computeVertexNormals(); M.geo(sm, g, new THREE.Matrix4().setPosition(xs * e, 0, 0)); }
    if (sp === 3) M.box2('carbon', w, y - .015, zs, .01, .14, .29); if (sp === 4) { foil('carbon', y + .075, zs - .17, w, .11, .5, .03); M.box2('paint', w, y + .01, zs - .05, .012, .22, .42); }
  }

  // ---- Haube ----
  const hd = n('hood'), h0 = P.hood[0], s0 = P.hood[1], hl = s0 - h0, wf = Math.min(1, W / .92);
  if (hd === 1) for (let i = 0; i < 3; i++) { const z = zOf(lerp(h0, s0, .5) + i * .115); auf('t', 'seam', (u, t) => [(lerp(.2, .42, u) + t * .02) * wf, z - t * .045], .004, true, 6, 2); auf('t', 'paint', (u, t) => [(lerp(.2, .42, u) - .006) * wf, z + .022 - t * .026], .013, true, 6, 2); }
  if (hd === 2) hutze('paint', 0, .24 * wf, Math.min(.09, .05 + hl * .035), zOf(lerp(h0, s0, .42)), zOf(lerp(h0, s0, .42) + Math.min(.62, hl * .5)));
  if (hd === 3) { const a = zOf(h0 + hl * .13), b = zOf(s0 - .1), wa = W * .5, wb = W * .74; auf('t', 'carbon', (u, t) => { const k = lerp(wa, wb, Math.min(1, t * 2.2) ** .6); return [lerp(.0, k, u), lerp(a, b, t)]; }, .0035, true, 12, 20); }
  if (hd === 4) { const z = zOf(lerp(h0, s0, .58)), y = T(.12, z); M.soft('trim', 0, y + .03, z, .42, .08, .56, .3); M.box('trim', 0, y + .09, z, .28, .14, .4); for (let i = 0; i < 5; i++) M.box('silver', 0, y + .055 + i * .024, z, .3, .008, .42); M.soft('chrome', 0, y + .2, z + .02, .4, .11, .36, .35); for (let i = 0; i < 3; i++) M.box('seam', -.115 + i * .115, y + .205, z + .185, .085, .055, .03); }

  // ---- Auspuff an den Serienöffnungen ----
  const ex = n('exhaust'); if (!ex || !D.aus) return null; const [ax, ay, ab, ah] = D.aus, tips = [], mitte = ax < .05, seiten = D.eins ? [1] : mitte ? [1] : [1, -1];
  // Blende und Rohre folgen der Schräge der Stoßstange: Tiefe zwischen innerem und äußerem Rand der Öffnung
  const zi = Math.min(...[-.02, .02].map(o => R(Math.max(.03, ax - ab - .03), ay + o))), ze = Math.min(...[-.02, .02].map(o => R(ax + ab + .03, ay + o))), zo = R(Math.max(ax, .03), ay + ah + .035), sch = clamp((ze - zi) / (2 * ab + .06), -.15, 1.1), zm0 = Math.min(Math.max(zi, ze) , zo + .03, (zi + ze) / 2 + .03);
  const za = x => mitte ? Math.min(zi, zo + .02) : zm0 + (Math.abs(x) - ax) * sch;
  const platte = e => { if (D.frei || D.haengt) return; const x = ax * e, b = ab + .02, h = ah + .02, N = 28, A = Array.from({ length: N + 1 }, (_, i) => { const t = i / N * Math.PI * 2, c = Math.cos(t), s = Math.sin(t), k = .5; return [x + b * Math.sign(c) * Math.abs(c) ** k, ay + h * Math.sign(s) * Math.abs(s) ** k]; }), z = X => za(X) - .003;
    M.grid('trim', A.map(([X, y]) => [[X, y, z(X) + .1], [X, y, z(X)]]), p => [p[0] - x, p[1] - ay, 0], false); M.grid('trim', A.map(([X, y]) => [[X, y, z(X)], [lerp(x, X, .5), lerp(ay, y, .5), z(lerp(x, X, .5)) + .012], [x, ay, z(x) + .012]]), [0, 0, -1], false); };
  const topf = (mat, x, y, r, l = .16, z = za(x) - .035) => { const g = new THREE.LatheGeometry([[r * .86, l * .8], [r * .86, .004], [r * .93, 0], [r, .007], [r, l]].map(p => new THREE.Vector2(...p)), 24).rotateX(Math.PI / 2); M.geo(mat, g, new THREE.Matrix4().setPosition(x, y, z)); M.geo('seam', new THREE.CircleGeometry(r * .87, 20).rotateY(Math.PI), new THREE.Matrix4().setPosition(x, y, z + .045)); tips.push([x, y, z - .03]); return z; };
  for (const e of seiten) platte(e); const y0 = Math.max(ay, yl - .02 + .03);
  const beid = f => { if (mitte) { f(ab * .5, 1, 1); f(-ab * .5, 1, -1); } else { f(ax, 1, 1); f(-ax, 1, -1); } };
  if (ex === 1) beid(x => topf('chrome', x, ay, Math.min(.058, mitte ? ab * .45 : .058, ah + .02)));
  if (ex === 2) { const r = Math.min(.045, ab * .5, ah + .012); if (mitte) for (const i of [-1.5, -.5, .5, 1.5]) { const d = Math.min(ab * .5, r * 2.15); topf('chrome', i * d, ay, Math.min(r, d * .47)); } else beid(x => { for (const o of [-1, 1]) topf('chrome', x + o * Math.max(r * 1.08, ab * .42), ay, r); }); }
  if (ex === 3) { const y = mitte ? ay : yl + .045, r = mitte ? Math.min(.058, ah + .01) : .045; if (!mitte) M.soft('trim', 0, y, R(.1, y + .02) + .05, .26, .125, .12, .35); for (const o of [-1, 1]) topf('chrome', o * r * 1.12, y, r, .16, R(.05, y + .02) - .04); }
  if (ex === 4) beid(x => { const r = Math.min(.05, mitte ? ab * .42 : .05); topf('chrome', x, ay, r); const y = ay + r * 2.15; topf('chrome', x, y, r, .16, Math.min(za(x), ...[-.8, 0, .8].map(o => R(x + o * r, y + r * .5))) - .035); });
  if (ex === 6) { const r = Math.min(.05, ab * .5, ah + .016), f = (x) => { const z = topf('titan', x, ay, r); topf('blau', x, ay, r + .0006, .055, z - .0004); tips.pop(); }; if (mitte) { f(r * 1.12); f(-r * 1.12); } else beid(x => { for (const o of [-1, 1]) f(x + o * Math.max(r * 1.1, ab * .4)); }); }
  if (ex === 7) { const x = mitte ? 0 : ax, r = Math.min(.062, ah + .03), z = za(x) - .11, m = new THREE.Matrix4().makeRotationY(mitte ? 0 : -.12).premultiply(new THREE.Matrix4().makeRotationX(.1)).setPosition(x, ay + .008, z), k = r / .062, a = (mat, Q) => M.geo(mat, new THREE.LatheGeometry(Q.map(p => new THREE.Vector2(p[0] * k, p[1])), 24).rotateX(Math.PI / 2), m); a('alu', [[.05, .1], [.05, .004], [.056, 0], [.06, .006], [.062, .05], [.085, .07], [.088, .09], [.088, .32]]); a('blau', [[.0625, .012], [.0632, .04]]); M.geo('seam', new THREE.CircleGeometry(.05 * k, 18).rotateY(Math.PI).translate(0, 0, .06), m); tips.push([x, ay, z - .04]); }
  return tips.length ? tips.slice(0, 2) : null;
}
