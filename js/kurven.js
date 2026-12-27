// Kurvenansage im Rennen: nächste Kurve mit Richtung, Schärfe und Entfernung, rot, sobald man bremsen muss
const G = 9.81;
// Kurven einer Strecke, einmal berechnet: s = wo sie sich zuzieht, w = Winkel (rechts positiv), v = Tempo, das der engste Teil verträgt
export function bends(r) {
  if (r.bends) return r.bends; const n = r.n, at = i => r.at(i).k, K = Array.from({ length: n }, (_, i) => { let s = 0; for (let k = -2; k <= 2; k++) s += at(i + k); return s / 5; }), L = [];
  let o = 0; if (r.loop) while (o < n - 1 && Math.abs(K[o]) > .0028) o++;   // Rundkurs: außerhalb einer Kurve anfangen
  for (let j = 0; j < n;) {
    const k0 = K[(o + j) % n], sg = Math.sign(k0); if (Math.abs(k0) < .0028) { j++; continue; }
    const a = j; let w = 0, m = 0; while (j < n && Math.sign(K[(o + j) % n]) === sg && Math.abs(K[(o + j) % n]) >= .0028) { const k = K[(o + j) % n]; w += k * r.ds; m = Math.max(m, Math.abs(k)); j++; }
    if (Math.abs(w) < .38) continue; let e = a; while (Math.abs(K[(o + e) % n]) < m * .55) e++;
    L.push({ s: ((o + e) % n) * r.ds, w, v: Math.sqrt(G * .95 / m) });
  }
  return r.bends = L.sort((a, b) => a.s - b.s);
}
// Was gerade anzusagen ist: { w, d, zu = zu schnell, rot = jetzt bremsen } oder null
export function ansage(ev, v, grip = 1) {
  const r = ev?.route; if (!r || ev.done || ev.cd > 0) return null; const s = ev.t.s, lap = r.loop ? Math.floor(s / r.lapLen) : 0; let b = null, d = 0;
  for (let q = lap; q < lap + 2 && !b; q++) { if (q > lap && !r.loop) break; for (const x of bends(r)) { const p = x.s + q * r.lapLen; if (p <= s || p > r.len) continue; b = x; d = p - s; break; } }
  if (!b) return null; const vk = b.v * Math.sqrt(grip); if (d > Math.max(110, v * 5) || vk > 38 && v < vk * .9) return null;
  return { b, w: b.w, d, zu: v > vk, rot: v > vk * 1.08 && d < (v * v - vk * vk) / 13 + v * .9 };
}
// Pfeil, der so weit abknickt wie die Kurve
export function pfeil(w) {
  const a = Math.min(2.75, Math.abs(w)), s = Math.sign(w), R = a > 2 ? 8 : 10, P = [[0, 20], [0, 6]]; for (let i = 1; i <= 8; i++) { const t = a * i / 8; P.push([R * (1 - Math.cos(t)), 6 - R * Math.sin(t)]); }
  const [x, y] = P[P.length - 1], dx = Math.sin(a), dy = -Math.cos(a), e = [x + dx * 9, y + dy * 9]; P.push(e); const h = t => [e[0] - dx * 8 + dy * t, e[1] - dy * 8 - dx * t], X = [...P, h(7), h(-7)].map(p => p[0]), Y = [...P, h(7), h(-7)].map(p => p[1]), cx = (Math.min(...X) + Math.max(...X)) / 2, cy = (Math.min(...Y) + Math.max(...Y)) / 2, f = p => `${((p[0] - cx) * s + 24).toFixed(1)} ${(p[1] - cy + 24).toFixed(1)}`;
  return `M${P.map(f).join('L')}M${f(h(7))}L${f(e)}L${f(h(-7))}`;
}
