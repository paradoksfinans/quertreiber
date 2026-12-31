// Straße eines Abschnitts in eigenen Koordinaten mit eigenem Suchraster, ohne die Grenzen aus map.js
import { spline } from '../map.js';
const RASTER = 16;
export class Strecke {
  constructor({ punkte, breite, zu }, hoehe) {
    const { pts, T, ds } = spline(punkte, zu, 3), n = pts.length; this.hb = breite / 2; this.len = T; this.ds = ds; this.zu = !!zu;
    let H = pts.map(p => hoehe(p[0], p[1])); const m = zu ? n - 1 : n, um = i => zu ? (i % m + m) % m : Math.min(n - 1, Math.max(0, i));
    for (let k = 0; k < 3; k++) H = H.map((_, i) => { let s = 0; for (let j = -9; j <= 9; j++) s += H[um(i + j)]; return s / 19; }); if (zu) H[n - 1] = H[0];
    this.P = pts.map((p, i) => { const a = pts[um(i - 1)], b = pts[um(i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return { x: p[0], z: p[1], y: H[i], tx: (b[0] - a[0]) / l, tz: (b[1] - a[1]) / l, s: i * ds }; });
    this.raster = new Map(); const w = this.hb + 34;
    for (let i = 0; i < n - 1; i++) { const a = this.P[i]; for (let x = Math.floor((a.x - w) / RASTER); x <= Math.floor((a.x + w) / RASTER); x++) for (let z = Math.floor((a.z - w) / RASTER); z <= Math.floor((a.z + w) / RASTER); z++) { const k = x + ':' + z; (this.raster.get(k) || this.raster.set(k, []).get(k)).push(i); } }
  }
  // Nächster Punkt der Mittellinie: d = Abstand, y = Höhe dort; null = keine Straße in der Nähe
  nah(x, z) {
    const L = this.raster.get(Math.floor(x / RASTER) + ':' + Math.floor(z / RASTER)); if (!L) return null; let b = null, bd = 1e18;
    for (const i of L) { const p = this.P[i], q = this.P[i + 1], dx = q.x - p.x, dz = q.z - p.z, t = Math.max(0, Math.min(1, ((x - p.x) * dx + (z - p.z) * dz) / (dx * dx + dz * dz))), ex = x - p.x - dx * t, ez = z - p.z - dz * t, d = ex * ex + ez * ez; if (d < bd) { bd = d; b = { i, t, p, q }; } }
    return { d: Math.sqrt(bd), y: b.p.y + (b.q.y - b.p.y) * b.t, s: b.p.s + b.t * this.ds, i: b.i, tx: b.p.tx, tz: b.p.tz };
  }
  bei(s) { const n = this.P.length - 1; if (this.zu) s = (s % this.len + this.len) % this.len; const f = Math.max(0, Math.min(n - .001, s / this.ds)), i = f | 0, t = f - i, a = this.P[i], b = this.P[i + 1]; return { x: a.x + (b.x - a.x) * t, z: a.z + (b.z - a.z) * t, y: a.y + (b.y - a.y) * t, tx: a.tx, tz: a.tz, yaw: Math.atan2(a.tx, a.tz) }; }
}
