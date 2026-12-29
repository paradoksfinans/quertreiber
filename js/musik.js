// Eigene Musiktitel (titel.js, mus/). Jeder Titel wird erst geladen, wenn er dran ist, und nicht entpackt im Speicher gehalten:
// ein Lied belegt entpackt rund 80 MB, das macht ein iPhone nicht mit. Der Klang läuft durch das Mischpult von audio.js,
// weil iOS die Lautstärke eines <audio>-Elements nicht ändern lässt.
import { TITEL as QUELLTITEL } from './titel.js';
// Angezeigter Titel unabhängig vom erzeugten Musikkatalog; die Audiodatei bleibt gleich.
const TITEL = QUELLTITEL.map(t => t.f === 'am-siki-tartar-4f03e2a4.mp3' ? { ...t, n: 'I’m sick of da life ;)' } : t);
const PEGEL = 1, VORLAUF = 40;   // Lautstärke der Titel; Sekunden vor Schluss, ab denen der nächste Titel geladen wird
const STILL = 'data:audio/wav;base64,UklGRiYAAABXQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YQIAAACAgA==';
export class Musik {
  constructor(snd) { this.s = snd; this.reihe = []; this.i = 0; this.fehl = 0; this.lauf = 0; this.vor = new Map(); document.addEventListener('visibilitychange', () => { if (document.hidden) this.halt(); }); }
  get toent() { return !!(this.an && this.geladen && this.el && !this.el.paused); }
  get titel() { return TITEL[this.reihe[this.i]]; }
  // Bei jeder Berührung: iOS gibt ein Element nur frei, wenn es dabei einmal gespielt hat. Darum gibt es nur dieses eine
  tippen() {
    if (!TITEL.length || this.s.mus <= .01) return;
    if (!this.el) {
      const c = this.s.c, e = this.el = new Audio(); e.preload = 'auto'; this.g = c.createGain(); this.g.gain.value = 0; c.createMediaElementSource(e).connect(this.g); this.g.connect(this.s.mg);
      e.addEventListener('ended', () => { if (this.geladen) this.weiter(1); }); e.addEventListener('error', () => { if (this.geladen) this.kaputt(); });
      this.reihe = this.mischen(); this.aufraeumen();
    }
    if (!this.geladen) { if (!this.frei) { this.frei = true; this.el.src = STILL; this.el.play().catch(() => { this.frei = false; }); } } else if (this.el.paused && this.an) this.spielen();
  }
  mischen(letzter) { const R = TITEL.map((_, i) => i); for (let i = R.length - 1; i > 0; i--) { const k = Math.random() * (i + 1) | 0;[R[i], R[k]] = [R[k], R[i]]; } if (R.length > 1 && R[0] === letzter) R.push(R.shift()); return R; }
  holen(t) { let p = this.vor.get(t); if (!p) { p = fetch(`mus/${t.f}`).then(r => { if (!r.ok) throw new Error(r.status); return r.blob(); }); this.vor.set(t, p); p.catch(() => this.vor.delete(t)); } return p; }
  // Kleine Titelanzeige (#np) und Optionen (#lied) nachführen; fragt nur viermal je Sekunde
  anzeige() { const t = performance.now(); if (t < (this.az || 0)) return; this.az = t + 250; const n = this.toent ? this.titel.n : '', e = this.np ??= document.querySelector('#np'); if (n !== this.nn) { this.nn = n; if (n) e.lastChild.textContent = n; e.classList.toggle('on', !!n); const l = document.querySelector('#lied'); if (l && n) l.textContent = n; } }
  // Jedes Bild: Musik ist an
  takt() {
    if (!this.el || document.hidden) return; this.an = true; const e = this.el;
    if (!this.geladen) { if (!this.laedt && performance.now() > (this.warte || 0)) this.laden(); return; }
    if (e.paused && !e.ended && !this.sperre) this.spielen();
    if (e.duration - e.currentTime < VORLAUF && this.i + 1 < this.reihe.length) { const n = TITEL[this.reihe[this.i + 1]]; if (!this.vor.has(n) && performance.now() > (this.warte || 0)) { this.warte = performance.now() + 15000; this.holen(n).catch(() => { }); } }
  }
  halt() { this.an = false; if (this.el && this.geladen && !this.el.paused) this.el.pause(); }
  async laden() {
    const n = ++this.lauf, t = this.titel; this.laedt = true;
    try {
      const b = await this.holen(t); if (n !== this.lauf) return; this.vor.delete(t); const alt = this.url; this.el.src = this.url = URL.createObjectURL(b); if (alt) URL.revokeObjectURL(alt);
      this.laedt = false; this.geladen = true; this.sperre = false; if (this.an && !document.hidden) this.spielen();
    } catch { if (n === this.lauf) this.kaputt(); }
  }
  spielen() {
    if (this.start) return; const c = this.s.c, n = this.lauf; this.start = true; this.g.gain.cancelScheduledValues(c.currentTime); this.g.gain.setTargetAtTime(PEGEL, c.currentTime, .15);
    this.el.play().then(() => { this.start = false; if (n !== this.lauf) return; this.fehl = 0; this.sperre = false; if (!this.an) this.el.pause(); }, e => { this.start = false; if (e.name === 'NotAllowedError') this.sperre = true; });   // gesperrt: der nächste Tipp versucht es wieder
  }
  // Titel fehlt oder ist kaputt: nächster. Klappt keiner, etwa ohne Netz, bleibt es still und jede halbe Minute kommt ein neuer Versuch
  kaputt() { this.fehl++; this.weiter(1); this.warte = performance.now() + (this.fehl < TITEL.length ? 1500 : 30000); }
  weiter(r = 1) {
    if (!this.el) return; this.lauf++; this.laedt = this.geladen = this.sperre = false; this.warte = 0; this.el.pause(); this.g.gain.cancelScheduledValues(this.s.c.currentTime); this.g.gain.setTargetAtTime(0, this.s.c.currentTime, .02);
    this.i += r; if (this.i < 0) this.i = this.reihe.length - 1; if (this.i >= this.reihe.length) { this.reihe = this.mischen(this.reihe[this.reihe.length - 1]); this.i = 0; }
  }
  // Titel, die es nicht mehr gibt, aus dem Offline-Speicher werfen (sw.js legt sie dort ab)
  async aufraeumen() { try { const c = await caches.open('querlenker-musik'); for (const q of await c.keys()) if (!TITEL.some(t => q.url.endsWith('/mus/' + t.f))) c.delete(q); } catch { } }
}
