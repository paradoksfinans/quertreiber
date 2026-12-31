// Misst jedes 3D-Auto aus, damit alle Tuningteile genau an dessen Karosserie sitzen. Schreibt js/passform.js neu.
// Nach jeder Änderung an own/*.bin oder an FLUEGEL/HAND ausführen: node werkzeug/passform.mjs
import fs from 'fs'; import { register } from 'node:module';
const R = new URL('../', import.meta.url), T3 = new URL('lib/three.module.js', R).href;
register('data:text/javascript,' + encodeURIComponent(`export async function resolve(s, c, n) { return s === 'three' ? { url: '${T3}', shortCircuit: true } : n(s, c); }`));
const { Haut, ohneFluegel, spiegel } = await import(new URL('js/anbau.js', R)), { SHAPES } = await import(new URL('js/shapes.js', R)), { OWN } = await import(new URL('js/ownbody.js', R)), { HAND } = await import(new URL('js/teilhand.js', R));

export function lade(id) {                             // .bin auspacken, nur Karosserie in Stufe 2
  const L = [id + '.bin', id + '.part2.bin'].map(f => new URL('own/' + f, R)).filter(f => fs.existsSync(f)).map(f => fs.readFileSync(f)); let b = Buffer.concat(L); b = b.buffer.slice(b.byteOffset, b.byteOffset + b.length);
  const n = new DataView(b).getUint32(0, true), h = JSON.parse(new TextDecoder().decode(new Uint8Array(b, 4, n))), o = 4 + n, G = {}, i16 = ([a, l], k) => Float32Array.from(new Int16Array(b.slice(o + a, o + a + l * 2)), x => x * k);
  for (const [k, p] of Object.entries(h.g.body2)) G[k] = { attributes: { position: { array: p.pf ? new Float32Array(b.slice(o + p.p[0], o + p.p[0] + p.p[1] * 4)) : i16(p.p, h.q / 32767) }, normal: { array: i16(p.n, 1 / 32767) } }, index: { array: new (p.i[2] === 4 ? Uint32Array : Uint16Array)(b.slice(o + p.i[0], o + p.i[0] + p.i[1] * p.i[2])) } };
  return { ...h.info, G };
}
const med = a => { a = a.filter(x => x !== null && isFinite(x)).sort((x, y) => x - y); return a.length ? a[a.length >> 1] : null; }, r3 = x => Math.round(x * 1000) / 1000;
export function miss(id) {
  const F = lade(id), S = SHAPES[id], L = S.len, G = Object.entries(F.G).map(([k, g]) => [k, HAND[id]?.fluegel ? { ...g, index: { array: ohneFluegel(k, g.attributes.position.array, g.index.array, HAND[id].fluegel) } } : g]), H = new Haut(G, true), zOf = s => L / 2 - s;
  // Breite ohne Spiegel
  const xs = []; for (let z = F.sr - .1; z < F.sf + .1; z += .05) for (let y = .4; y < .72; y += .04) { const h = H.hit('s', z + 1e-4, y + 1e-4); if (h) xs.push(h.d); } xs.sort((a, b) => a - b); const W = xs[Math.floor(xs.length * .97)];
  // Höhenverlauf neben der Mitte (Antenne, Finne und Embleme stören dort nicht)
  const st = .02, N = Math.round(L / st), Y = [], K = []; for (let i = 0; i <= N; i++) { const h = [.281, .331, .221].map(x => H.hit('t', x + 1e-4, zOf(i * st) + 1e-4)).filter(Boolean); Y.push(h.length ? med(h.map(t => t.d)) : null); K.push(h[0]?.k); }
  for (let i = 1; i <= N; i++) if (Y[i] === null || Y[i] < .32) Y[i] = Y[i - 1]; const y = s => { const i = Math.max(0, Math.min(N, s / st)); return Y[Math.round(i)] ?? 0; };
  let iP = 0; for (let i = 0; i <= N; i++) if (Y[i] > Y[iP] + .001) iP = i; const top = Y[iP]; let a = iP, b = iP; const HM = HAND[id]?.mass || {}; while (Y[a - 1] > top - .012) a--; while (Y[b + 1] > top - .012) b++; const mid = (a + b) / 2 * st, sl = s => (y(s + .05) - y(s - .05)) / .1;
  let sD = mid; while (sD > .4 && sl(sD) < .24) sD -= st; let s0 = sD; while (s0 > .3 && (sl(s0) > .2 || sl(s0 - .06) > .26)) s0 -= st; sD += .02;
  let sR = mid; while (sR < L - .1 && sl(sR) > -.24) sR += st; let sE = sR; while (sE < L - .06 && (sl(sE) < -.2 || sl(sE + .06) < -.24)) sE += st;
  if (HM.s0) { s0 = HM.s0; sD = HM.sD || sD; } if (sR - mid > 2.4) sR = mid + 1.2;
  // Heckkante: letzte Stelle, an der die Klappe noch flach ist
  let sK = L - .02; while (sK > sE && (y(sK) < y(sE) - .16 || y(sK - .06) - y(sK) > .05)) sK -= st; let sk = sR; while (sk < L - .06 && y(sk) - y(sk + .04) < .045) sk += st; let steil = HM.steil ?? (sK - sE < .1 && sk - sR < .3 ? 1 : 0);
  const gr = y(s0); let glas = 0; for (let s = sR - .1; s < L; s += st) if (/^(glassT?|cover)$/.test(K[Math.round(s / st)] || '') && y(s) > .75) glas = s; if (glas > sR + .15) sE = Math.min(glas + .02, L - .06); else if (steil) while (sE > sR + .1 && y(sE) < gr) sE -= st;
  let h0 = s0 - .1; if (HM.h0) h0 = HM.h0; else while (h0 > .1 && sl(h0) < .45 && y(h0) > y(s0) - .4) h0 -= st;
  const D = { gh: [[s0, y(s0)], [sD, y(sD)], [mid, top], [sR, y(sR)], [sE, y(sE)]] }; const g = D.gh, gR = g[3][0], gD = g[1][0];
  const breit = (s, tol) => { const m = y(s); let x = .3; while (x < W && (H.hit('t', x + 1e-4, zOf(s) + 1e-4)?.d ?? 0) > m - tol) x += .01; return x - .01; };
  const wT = HM.wT ?? Math.min(breit(gD + .06, .075), breit((gD + gR) / 2, .075), breit(Math.max(gD + .1, gR - .06), .075)), wB = med([.3, .5, .7].map(t => H.hit('s', zOf(g[0][0] + (gR - g[0][0]) * t), g[0][1] + .05, W + .02)?.d ?? null)) ?? W * .85;
  const X = (z, yy) => H.hit('s', z + 1e-4, yy + 1e-4, W + .1)?.d ?? 0, unten = (f, tief) => { for (let yy = .05; yy < .5; yy += .005) if (f(yy) && f(yy + .03)) return yy; return tief; };
  const zm = (F.sf + F.sr) / 2, gc = med([-.4, -.25, -.1, .05, .2, .35].map(o => unten(yy => X(zm + o, yy) > W - .16, null))) ?? S.gc;
  const seite = v => { const z0 = v ? F.sf : F.sr, d = v ? -1 : 1, wr = v ? F.wr : F.wrR; for (let r = wr * .7; r < wr + .3; r += .005) { const n = [.6, .75, .9].filter(k => X(z0 + d * r, wr * k) > W - .17).length; if (n > 1 && [.6, .75, .9].filter(k => X(z0 + d * (r + .04), wr * k) > W - .17).length > 1) return z0 + d * r; } return z0 + d * (wr + .05); };
  const kante = v => { const m = Math.max(...[.3, .4, .5].flatMap(yy => [.02, .3].map(x => H.hit(v, x + 1e-4, yy)?.d ?? 0))); return med([.02, .15, .3, .45, .55].map(x => { const n = Math.max(...[.25, .3, .4, .5].map(yy => H.hit(v, x + 1e-4, yy)?.d ?? 0)); return unten(yy => (H.hit(v, x + 1e-4, yy + 1e-4)?.d ?? 0) > n - .16, null); })) ?? gc; };
  const yf = kante('f'), yl = kante('r'), dk = [HM.deck?.[0] ?? (steil ? sk - .02 : sK - .02), 0];
  dk[1] = y(dk[0] - .03);
  const m = { L, W, gc, yf, yl, gh: g, ghw: [Math.min(wB, W - .02), wT], hood: [h0, s0], deck: dk, steil: steil ? 1 : 0, spW: HM.spW ?? Math.min(steil ? wT + .02 : breit(dk[0] - .06, .07), W * .84), z1: seite(1), z2: seite(0) };
  m.z1 = Math.min(m.z1, F.sf - F.wr - .03); m.z2 = Math.min(Math.max(m.z2, F.sr + F.wrR + .03), F.sr + F.wrR + .17); m.glasH = glas > sR + .15 ? 1 : 0; m.belt = y(s0);
  const sp = spiegel(id, m, Object.fromEntries(G)); m.spiegel = Object.values(sp).reduce((a, x) => a + x.length, 0) > 30 ? 1 : 0; return Object.fromEntries(Object.entries(m).map(([k, v]) => [k, JSON.parse(JSON.stringify(v), (_, x) => typeof x === 'number' ? r3(x) : x)]));
}
if (process.argv[1]?.endsWith('passform.mjs')) {
  const ids = Object.keys(OWN).filter(k => k !== 'tiger'), o = Object.fromEntries(ids.map(id => [id, miss(id)]));
  fs.writeFileSync(new URL('js/passform.js', R), '// Erzeugt von werkzeug/passform.mjs, nicht von Hand ändern (Korrekturen gehören in js/teilhand.js)\nexport const PASSFORM = {\n' + Object.entries(o).map(([k, v]) => ` ${k}: ${JSON.stringify(v)}`).join(',\n') + '\n};\n'); console.log(ids.length + ' Autos vermessen');
}
