// Zu Fuß: Bewegung relativ zur Kamera, Kollision mit Häusern, Bäumen und dem Auto
const TAU = Math.PI * 2, wrap = a => ((a + Math.PI) % TAU + TAU) % TAU - Math.PI, RAD = .32;
export class Laeufer {
  constructor(figur) { this.f = figur; this.x = this.y = this.z = this.yaw = this.v = 0; }
  setze(x, z, yaw, welt) { this.x = x; this.z = z; this.yaw = yaw; this.v = 0; this.y = welt.tritt(x, z); this.zeichne(); }
  // ax, ay = Stick (rechts +, vorn +), blick = Kamerarichtung, auto = { x, z, yaw, L, W }
  schritt(dt, ax, ay, blick, welt, auto) {
    const T = this.f.def.tempo, l = Math.min(1, Math.hypot(ax, ay)), ziel = l < .12 ? 0 : l < .62 ? T.walk : T.jog; this.v += (ziel - this.v) * Math.min(1, dt * (ziel > this.v ? 7 : 11)); if (this.v < .02) this.v = 0;
    if (ziel) { const s = Math.sin(blick), c = Math.cos(blick), dx = s * ay - c * ax, dz = c * ay + s * ax; this.yaw += wrap(Math.atan2(dx, dz) - this.yaw) * Math.min(1, dt * 11); }
    const n = Math.max(1, Math.ceil(this.v * dt / .12)), vx = this.x, vz = this.z; for (let i = 0; i < n; i++) { this.x += Math.sin(this.yaw) * this.v * dt / n; this.z += Math.cos(this.yaw) * this.v * dt / n; this.frei(welt, auto); }
    // Wer gegen eine Wand läuft, soll nicht auf der Stelle rennen
    const echt = Math.hypot(this.x - vx, this.z - vz) / Math.max(dt, 1e-4); this.echt = (this.echt ?? echt) + (echt - (this.echt ?? echt)) * Math.min(1, dt * 12); const h = welt.tritt(this.x, this.z); this.y += (h - this.y) * Math.min(1, dt * 16); if (Math.abs(this.y - h) > .5) this.y = h; this.f.takt(dt, Math.min(this.v, this.echt)); this.zeichne();
  }
  frei(welt, a) {
    for (let k = 0; k < 2; k++) for (const [nx, nz, p] of welt.stoss(this.x, this.z, RAD, this.y)) { this.x += nx * p; this.z += nz * p; }
    if (a) { const s = Math.sin(a.yaw), c = Math.cos(a.yaw), dx = this.x - a.x, dz = this.z - a.z; let u = dx * c - dz * s, v = dx * s + dz * c; const hu = a.W + RAD, hv = a.L + RAD; if (Math.abs(u) < hu && Math.abs(v) < hv) { if (hu - Math.abs(u) < hv - Math.abs(v)) u = Math.sign(u || 1) * hu; else v = Math.sign(v || 1) * hv; this.x = a.x + u * c + v * s; this.z = a.z - u * s + v * c; } }
    const r = Math.hypot(this.x, this.z), R = welt.R * 1.25; if (r > R) { this.x *= R / r; this.z *= R / r; }
  }
  zeichne() { const o = this.f.root; o.position.set(this.x, this.y, this.z); o.rotation.y = this.yaw; }
}
// Ist hier Platz für eine Figur?
export const platz = (welt, x, z) => { for (const _ of welt.stoss(x, z, RAD + .05, welt.sicht(x, z))) return false; return true; };
