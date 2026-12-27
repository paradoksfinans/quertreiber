// Cousengs Rennen: elf Autos auf der Rennstrecke. Startfeld, Platzsuche im Pulk, Namensschilder, Funk und sparsame Darstellung
import * as THREE from 'three';
import { CHAPTERS } from './career.js';
import { WHO } from './story.js';
import { CarModel, stockVis } from './carmodel.js';
import { byId } from './cars.js';
import { loadOwn } from './ownbody.js';
import { fernGeo } from './traffic.js';
// Startplätze von vorn nach hinten, der Spieler steht dahinter: [Figur, Können, Kraft]
export const FELD = [['selcuk', .005, 1.03], ['gokhan', -.003, 1.03], ['selim', -.010, 1.04], ['serdar', -.020, 1], ['kerim', -.035, .99], ['samed', -.045, .98], ['tarik', -.060, .97], ['metehan', -.075, .95], ['mertkaan', -.090, .94], ['emre', -.105, .93]];
export const bossOf = w => CHAPTERS.find(c => c.boss.who === w).boss;
const NAH = { low: 2, med: 4, high: 6, ultra: 10 };   // so viele Autos sind voll ausgearbeitet, der Rest besteht aus zwei Zeichenaufrufen
const VORBEI = {
  emre: 'Hey, hinten anstellen! Ach nein, da stehe ja ich.', mertkaan: 'Überholt, und die Kamera lief! Nächste Runde bitte noch mal, da war mein Daumen drauf!', metehan: 'Zehn Cousins, elf Autos, ein Rechenfehler: du.', tarik: 'Fahr nur vorbei! Kerim ist da vorne, und mein Bruder geht nicht rüber!',
  samed: 'Schön ruhig überholt. Grüß meinen Bruder, ich komme nach.', kerim: 'Hm. Gut. Hat Tarık was gesagt? … Dachte ich mir.', serdar: 'Sauber. Und jetzt hol dir meinen Bruder, der hat heute viel zu gute Laune.', selim: 'Das Überholen war gratis. Familienpreis. Gilt nur heute!', gokhan: 'An meinem Motor liegt es nicht! Es liegt an deinem. Den hab ich auch gemacht!', selcuk: 'Genau so hab ich es dir beigebracht. Gerade bereue ich es ein bisschen.',
};
const schilder = {};
function schild(w) {
  return schilder[w] ??= (() => {
    const c = document.createElement('canvas'); c.width = 256; c.height = 72; const g = c.getContext('2d'), t = new THREE.CanvasTexture(c), W = WHO[w]; t.colorSpace = THREE.SRGBColorSpace;
    const mal = im => { g.clearRect(0, 0, 256, 72); g.fillStyle = '#0d0c0cd0'; g.beginPath(); g.roundRect(30, 10, 222, 52, 8); g.fill(); g.fillStyle = W.c; g.fillRect(76, 55, 170, 5); g.beginPath(); g.arc(36, 36, 35, 0, 7); g.fill(); if (im) { g.save(); g.beginPath(); g.arc(36, 36, 31, 0, 7); g.clip(); g.fillStyle = '#2a2726'; g.fillRect(0, 0, 72, 72); g.drawImage(im, 5, 5, 62, 62); g.restore(); } g.fillStyle = '#f4efe8'; g.textBaseline = 'middle'; g.font = 'italic 900 40px "Saira Extra Condensed","Arial Narrow",Impact,sans-serif'; g.fillText(W.n, 80, 34, 165); t.needsUpdate = true; };
    mal(); const im = new Image(); im.onload = () => mal(im); im.src = `img/${w}_g.webp`; return t;
  })();
}
export class Cousengs {
  constructor(g) { this.g = g; this.t = 0; this.pause = 9; this.nr = 0; this.vorn = new Set(); }
  // Autos nacheinander bauen, damit das Handy dabei nicht hängt
  async laden() {
    await Promise.race([loadOwn('tiger'), new Promise(r => setTimeout(r, 6000))]); this.autos = [];
    for (const [w] of FELD) {
      const b = bossOf(w), s = byId[b.car], vis = { ...stockVis(s), ...this.g.bossVis(b), plate: b.n.toLocaleUpperCase('tr') }, model = new CarModel(s, vis, 1), G = fernGeo(s.id);
      const lack = new THREE.MeshStandardMaterial({ color: vis.color, roughness: .28, metalness: .35, side: 2 }), fern = new THREE.Group(); fern.add(new THREE.Mesh(G.p, lack), new THREE.Mesh(G.r, this.g.traffic.rest)); fern.children[0].castShadow = true;
      const tag = new THREE.Sprite(new THREE.SpriteMaterial({ map: schild(w), alphaTest: .5, fog: false, color: new THREE.Color(1.7, 1.7, 1.7) }));   /* mit Tiefe, sonst legt sich der Dunst der Ferne darüber */ this.autos.push({ w, b, s, model, fern, tag, lack }); await new Promise(r => setTimeout(r));
    }
  }
  weg() { for (const a of this.autos) { this.g.gfx.scene.remove(a.fern, a.tag); a.lack.dispose(); a.tag.material.dispose(); } }
  start() {                                    // Werte je Fahrer, sobald alle auf ihren Plätzen stehen
    const g = this.g; g.ai.forEach((a, i) => { const q = this.autos[i]; a.w = q.w; a.wag = q; g.gfx.scene.add(q.fern, q.tag); a.heim = [-1.6, 1.6, -4.4, 4.4][i % 4]; }); this.nah(1);
  }
  // Seitlicher Versatz je Auto, einmal pro Schritt
  lage() { const r = this.g.ev.route, f = (o, t) => { const p = r.at(t.i); o.q = (o.x - p.x) * -p.tz + (o.z - p.z) * p.tx; }; for (const a of this.g.ai) f(a.sim, a.t); f(this.g.sim, this.g.ev.t); }
  // Freie Linie im Pulk; gibt zurück, wie stark gebremst werden muss
  spur(a, dt) {
    const g = this.g, s = a.sim, L = g.ev.route.lapLen, N = []; for (const o of [...g.ai, null]) { if (o === a) continue; const S = o ? o.sim : g.sim, T = o ? o.t : g.ev.t; let d = (T.s - a.t.s) % L; if (d > L / 2) d -= L; if (d < -L / 2) d += L; if (d > -5 && d < 14 + s.speed * .7) N.push([d, S.q || 0, s.speed - S.speed]); }
    let b = 1e9, bl = a.lat; for (const l of [-4.4, -1.6, 1.6, 4.4]) { let c = Math.abs(l - a.lat) * .5 + Math.abs(l - a.heim) * .12 + (Math.abs(l) > 4 ? .5 : 0); for (const [d, q, v] of N) if (Math.abs(q - l) < 2.5) c += 60 / (Math.max(0, d) + 5) * (v > -1 ? 1 : .35); if (c < b) { b = c; bl = l; } } a.lat += Math.max(-dt * 4, Math.min(dt * 4, bl - a.lat));
    let br = 0; for (const [d, q, v] of N) if (d > 0 && Math.abs(q - s.q) < 1.9 && d < 5.5 + Math.max(0, v) * .8) br = Math.max(br, Math.min(.8, .15 + Math.max(0, v) * .08)); return br;
  }
  // Nur die nächsten Autos voll zeichnen, die anderen vereinfacht
  nah(neu) {
    const g = this.g, c = g.gfx.cam, f = new THREE.Vector3(); c.getWorldDirection(f); const n = NAH[g.gfx.q] ?? 4, L = g.ai.map(a => { const dx = a.sim.x - c.position.x, dz = a.sim.z - c.position.z, d = Math.hypot(dx, dz); return [d + (dx * f.x + dz * f.z < -4 ? 40 : 0) - (!neu && a.model.visible ? 4 : 0), a, d]; }).sort((x, y) => x[0] - y[0]);
    L.forEach(([, a, d], i) => { a.d = d; const v = i < n && d < 90; a.model.visible = v; a.wag.fern.visible = !v; });
  }
  schritt(dt) {
    const g = this.g, ev = g.ev; this.t += dt; if ((this.u = (this.u || 0) - dt) < 0) { this.u = .25; this.nah(); } const c = g.gfx.cam.position;
    for (const a of g.ai) { const m = a.model, q = a.wag, d = Math.hypot(m.position.x - c.x, m.position.z - c.z), k = Math.min(7, Math.max(1.5, d * .085)) * Math.max(0, Math.min(1, (d - 3) / 2, (190 - d) / 40)); if (!m.visible) { q.fern.position.copy(m.position); q.fern.quaternion.copy(m.quaternion); } q.tag.position.set(m.position.x, m.position.y + 1.75 + k * .16, m.position.z); q.tag.scale.set(k, k * .281, 1); q.tag.visible = k > .05 && !ev.tafel; }
    if (ev.cd > 0) return; for (const a of g.ai) if (a.t.s >= ev.route.len - 3 && !a.nr) a.nr = ++this.nr;
    if (ev.done) return; this.pause -= dt; const r = 1 + Math.floor(ev.t.s / ev.route.lapLen), U = g.ui;
    if (!this.los) { this.los = 1; U.call('gokhan', 'Alle Motoren laufen, und an jedem hab ich mal geschraubt! Viel Spaß, Familie!'); }
    if (r >= ev.route.laps && !this.letzte) { this.letzte = 1; this.pause = 9; U.call('selcuk', 'Letzte Runde! Ab jetzt ist hier keiner mehr mit keinem verwandt!'); }
    for (const a of g.ai) if (!this.vorn.has(a.w) && ev.t.s > a.t.s + 4 && ev.time > 5) { this.vorn.add(a.w); if (this.pause < 0 && !U.calling) { this.pause = 11; U.call(a.w, VORBEI[a.w]); } }
  }
  // Reihenfolge im Ziel: wer schon da ist, dann der Rest nach Strecke
  tafel(platz) { const L = [...this.g.ai].sort((a, b) => (a.nr || 99) - (b.nr || 99) || b.t.s - a.t.s).map(a => a.w); L.splice(platz - 1, 0, 'du'); return L; }
}
