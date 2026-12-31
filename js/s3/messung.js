// Messung für Etappe 0: läuft allein ab und schreibt einen Bericht zum Kopieren
import * as stand from './stand.js';
const FLAG = 'quertreiber.s3.messung', warte = ms => new Promise(r => setTimeout(r, ms)), z1 = x => x.toFixed(1).replace('.', ',');
export function werte(L) {                              // L = Bildabstände in ms
  if (L.length < 5) return null; const s = [...L].sort((a, b) => b - a), n = Math.max(1, Math.round(L.length * .01)), sum = L.reduce((a, b) => a + b, 0); return { fps: 1000 * L.length / sum, tief: 1000 * n / s.slice(0, n).reduce((a, b) => a + b, 0), median: s[s.length >> 1], ueber: L.filter(x => x > 34.5).length / L.length * 100, bilder: L.length };
}
export function abbruch() { try { const j = JSON.parse(sessionStorage.getItem(FLAG)); sessionStorage.removeItem(FLAG); return j; } catch { return null; } }
export class Messung {
  constructor(spiel, melde) { this.g = spiel; this.melde = melde; this.bild = null; }
  merke(phase) { this.phase = phase; try { sessionStorage.setItem(FLAG, JSON.stringify({ phase, wechsel: this.wechsel || 0 })); } catch { } }
  speicher() { const i = this.g.gfx.r.info; return { geo: i.memory.geometries, tex: i.memory.textures, prog: i.programs?.length || 0 }; }
  async fahrt(name, sek, start) {
    this.merke(name); start(); await warte(1500); const L = this.bild = [], cpu = this.cpu = [], t0 = performance.now(); let ruf = 0, dr = 0; while (performance.now() - t0 < sek * 1000) { if (this.stopp) throw new Error('abgebrochen'); this.melde(name, (performance.now() - t0) / sek / 1000); await warte(250); const i = this.g.gfx.r.info.render; ruf = Math.max(ruf, i.calls); dr = Math.max(dr, i.triangles); } this.bild = this.cpu = null; return { ...werte(L), cpu: cpu.reduce((a, b) => a + b, 0) / cpu.length, ruf, dr };
  }
  // Schlüssel des Hauptspiels vorher und nachher Zeichen für Zeichen vergleichen
  async pruefeStand() {
    const g = this.g, E = [], ok = (n, v) => E.push([n, !!v]), gleich = (a, b) => JSON.stringify(a) === JSON.stringify(b); g.merke(); const s = structuredClone(g.s); ok('Speichern', stand.sichern(s)); ok('Laden ergibt dasselbe', gleich(stand.laden().s, s)); const c = stand.alsCode(s); ok('Export und Import', gleich(stand.ausCode(c), s));
    for (const [n, x] of [['Falscher Code abgelehnt', 'S3:quatsch'], ['Code des Hauptspiels abgelehnt', btoa('{"cars":[]}')]]) { let e = 0; try { stand.ausCode(x); } catch { e = 1; } ok(n, e); }
    try { stand.sichern(s); localStorage.setItem(stand.KEY, '{kaputt'); ok('Kaputter Stand aus Sicherung geholt', stand.laden().art === 'aus Sicherung' && gleich(stand.laden().s, s)); } finally { stand.sichern(s); } return E;
  }
  async lauf({ sekFuss = 15, sekAuto = 30, anzahl = 10 } = {}) {
    const g = this.g, R = this.R = { }, alt = stand.altRoh(), sicher = structuredClone(g.s); this.stopp = false; this.wechsel = 0; g.gesperrt = 1;
    try {
      R.fuss = await this.fahrt('Zu Fuß', sekFuss, () => g.autopilot('fuss')); R.auto = await this.fahrt('Im Auto', sekAuto, () => g.autopilot('auto')); g.autopilot(null);
      const M = []; for (let i = 0; i < anzahl; i++) { if (this.stopp) throw new Error('abgebrochen'); this.wechsel = i + 1; this.merke('Szenenwechsel'); this.melde(`Szenenwechsel ${i + 1} von ${anzahl}`, i / anzahl); const t = performance.now(); await g.wechsle(g.s.abschnitt === 'dorf' ? 'pass' : 'dorf'); M.push({ ms: performance.now() - t, wo: g.s.abschnitt, ...this.speicher() }); await warte(500); } R.wechsel = M;
      this.merke('Spielstand'); this.melde('Spielstand', .9); R.stand = await this.pruefeStand(); R.altDa = alt !== null; R.altGleich = stand.altRoh() === alt; R.fertig = true;
    } catch (e) { R.fehler = e.message; } finally { this.bild = this.cpu = null; g.autopilot(null); g.s = sicher; g.gesperrt = 0; stand.sichern(sicher); try { sessionStorage.removeItem(FLAG); } catch { } await g.wechsle(sicher.abschnitt, true); } return R;
  }
  bericht(R) {
    const g = this.g, r = g.gfx.r, gl = r.getContext(), d = gl.getExtension('WEBGL_debug_renderer_info'), L = ['Querlenker, Story 3, Etappe 0', new Date().toLocaleString('de-DE'), `Bild ${innerWidth} × ${innerHeight}, gerechnet ${r.domElement.width} × ${r.domElement.height}, Stufe ${g.gfx.q}`, `Grafik ${d ? gl.getParameter(d.UNMASKED_RENDERER_WEBGL) : 'unbekannt'}`, navigator.userAgent]; const f = (n, w) => w?.fps && L.push(`${n}: ${z1(w.fps)} Bilder/s, langsamstes 1 %: ${z1(w.tief)}, über 34 ms: ${z1(w.ueber)} %, Rechenzeit ${z1(w.cpu)} ms, ${w.ruf} Zeichenaufrufe, ${Math.round(w.dr / 1000)} Tsd. Dreiecke`); f('Zu Fuß', R.fuss); f('Im Auto', R.auto); if (this.gebremst(R)) L.push('Hinweis: Der Browser gibt nur 30 Bilder/s frei, vermutlich Stromsparmodus');
    if (R.wechsel?.length) { const W = R.wechsel, von = o => { const X = W.filter(w => w.wo === o); return X.length > 1 ? `${o} Geometrien ${X[0].geo} bis ${X.at(-1).geo}, Texturen ${X[0].tex} bis ${X.at(-1).tex}` : ''; }; L.push(`Szenenwechsel: ${W.length} ohne Neuladen, längster ${Math.round(Math.max(...W.map(w => w.ms)))} ms`, von('dorf'), von('pass')); } if (R.stand) { for (const [n, v] of R.stand) L.push(`${v ? 'ok' : 'FEHLER'}: ${n}`); L.push(R.altDa ? `${R.altGleich ? 'ok' : 'FEHLER'}: Spielstand des Hauptspiels unverändert` : 'Hauptspiel: auf dieser Testseite liegt kein Spielstand'); } if (R.fehler) L.push('Nicht fertig: ' + R.fehler); return L.filter(Boolean).join('\n');
  }
  // Gleichmäßig 33 ms heißt: nicht das Spiel, sondern der Browser begrenzt
  gebremst(R) { return [R.fuss, R.auto].some(w => w?.fps && Math.abs(w.median - 33.3) < 1.2 && w.cpu < 15 && w.ueber < 20); }
  // Leck = nach dem Wechsel zurück in denselben Abschnitt liegt mehr im Speicher als beim zweiten Besuch
  leck(R) { return ['dorf', 'pass'].some(o => { const X = (R.wechsel || []).filter(w => w.wo === o); return X.length > 2 && (X.at(-1).geo > X[1].geo || X.at(-1).tex > X[1].tex); }); }
  bestanden(R) { return !!R.fertig && Math.min(R.fuss.fps, R.auto.fps) >= 30 && R.wechsel.length >= 10 && !this.leck(R) && R.stand.every(x => x[1]) && R.altGleich; }
}
