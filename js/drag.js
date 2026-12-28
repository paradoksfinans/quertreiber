// Drag Race: zwei Autos, eine gerade Strecke, ein Ampelbaum. Reifen warmfahren, Drehzahl in den grünen Bereich balancieren, bei Grün fährt das Auto von selbst los, dann im grünen Bereich schalten.
// Ein Event besteht aus einem oder mehreren Läufen hintereinander, wer verliert, ist raus.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { rng } from './map.js';
import { CARS, byId } from './cars.js';
import { CarModel, stockVis } from './carmodel.js';
import { CarSim, carStats } from './physics.js';
import { loadOwn } from './ownbody.js';
import { CHAPTERS, EVENTS, Route, DRAG, PAY, dif } from './career.js';
import { WHO } from './story.js';
import { fig } from './figur.js';
import { GLOWB } from './world.js';
const $ = s => document.querySelector(s), clamp = (x, a, b) => x < a ? a : x > b ? b : x, wrap = a => { while (a > Math.PI) a -= 6.28319; while (a < -Math.PI) a += 6.28319; return a; };
export const DISTS = [201, 402, 804];
export const dn = d => ({ 201: 'Achtelmeile', 402: 'Viertelmeile', 804: 'Halbe Meile' })[d] || d + ' Meter';
export const START = 40;                        // Startlinie, Meter ab Straßenanfang
const BOX = 25, LANE = 3, PIN = START + 7;    // Platz zum Warmfahren, Spurmitte, Ampelbaum
// auf, ab = wie schnell die Drehzahl an der Ampel steigt und fällt, wander = wie weit der grüne Bereich je Level wandert, reakt = so viele Sekunden kommt der Gegner höchstens später los
// schub = Mehrleistung, schubSek = Dauer bei voller Ladung, lad = Ladung am Start, min = ab hier zündbar, band = wie stark der Gegner in Sichtweite gehalten wird
// Stellschrauben. grip = Haftung der Bahn, heat = Sekunden bis zum warmen Reifen, dreh = grüner Bereich beim Start (Mitte je Antrieb, halbe Breite)
export const D = { grip: 1.28, heat: 1.7, dreh: { AWD: .74, RWD: .62, FWD: .56 }, breit: .046, takt: .5, rest: .072, jeLevel: .003, jeLauf: .019, reakt: .06, auf: 3, ab: 2.7, wander: .012, schub: .28, schubSek: 2.2, lad: .15, min: .3, band: .12 };
// Neun Stufen beim Schalten, von links nach rechts im Balken. Alle Werte sind Anteile der Höchstdrehzahl, je Gang eine Zeile:
// Mitte, dann halbe Breite von perfekt, super, sehr gut und gut. Weiter links ist zu früh, weiter rechts zu spät
export const STUFEN = ['Zu früh', 'Gut', 'Sehr gut', 'Super', 'Perfekt', 'Super', 'Sehr gut', 'Gut', 'Zu spät'], TON = ['#ff2d1c', '#ff8a1e', '#ffdb2e', '#3ff07a', '#067a34'];
const GANG = [[.87, .008, .028, .052, .085], [.89, .0065, .022, .044, .075], [.9, .0055, .019, .038, .068], [.905, .0045, .016, .034, .062], [.91, .004, .014, .03, .058]], VOLL = 1.03, LINKS = .06, RECHTS = .4;
const stufe = (v, [m, ...h]) => { const d = v - m, n = h.findIndex(x => Math.abs(d) <= x), k = n < 0 ? 4 : n; return d < 0 ? 4 - k : 4 + k; };
// Zuschlag je Figur beim freien Rennen: kleiner = schneller
const FIG = { gokhan: -.012, selcuk: -.004, selim: -.006, serdar: 0, kerim: .008, samed: .018, tarik: .022, metehan: .03, mertkaan: .042, emre: .055 };
const SAGT = {
  emre: ['Viertel Meile, eine Ampel, keine Kurve. Da kannst nicht mal du dich verfahren.', 'Die Ampel war kaputt! Bei mir war länger Gelb!', 'Zack! Wer parkt jetzt um, hä?'],
  mertkaan: ['Kamera läuft! Bitte einmal freundlich qualmen.', 'Okay, das schneide ich so, dass es knapp aussieht.', 'Danke fürs Mitmachen! Du bist in der Zeitlupe richtig gut zu sehen.'],
  metehan: ['Deine Drehzahl schwankt an der Ampel um neun Prozent. Meine nicht.', 'Interessant. Ich muss den Luftdruck neu berechnen.', 'Zwei Hundertstel über der Prognose. Ich bin fast unzufrieden.'],
  tarik: ['Sieben Sitze gegen dich. Halt dich fest, der Fahrtwind kommt von mir.', 'Ich hatte die dritte Sitzreihe noch drin. Das zählt nicht.', 'Und das im Familienvan von meinem Vater!'],
  samed: ['Hör nicht auf den Motor. Hör auf die Ampel.', 'Ruhig geblieben. Schön.', 'Du warst laut im Kopf. Das hört man.'],
  kerim: ['Geradeaus. Kann ich.', 'Hm. Sauber geschaltet.', 'Hm.'],
  serdar: ['Volles Drehmoment ab der ersten Umdrehung. Mal sehen, was du daraus machst.', 'Der Start war besser als meiner. Das passiert mir selten.', 'Am Start verloren, nicht oben raus. Üb die Drehzahl.'],
  selcuk: ['Hier hilft dir kein Winkel. Nur ein ruhiger Fuß und ein sauberer Gang.', 'Genau so. Und das ganz ohne quer.', 'Du hast auf die Ampel geschaut statt auf die Drehzahl. Noch mal.'],
  gokhan: ['Ich hab die Übersetzung heute Morgen geändert. Rate mal, für welche Strecke.', 'Was hast du in den Tank getan? Zeig mir sofort deinen Tank!', 'Hahaha! Hörst du das? Das ist gute Arbeit!'],
  selim: ['Der Wagen macht das von allein. Steht so im Prospekt.', 'Falls du verkaufen willst: Der Preis ist gerade gestiegen.', 'Siehst du, und genau dieses Modell hätte ich nicht im Angebot.'],
};
const NAMEN = ['Lenny', 'Jordan', 'Kim', 'Aras', 'Toni', 'Robin', 'Yuna', 'Sascha', 'Milo', 'Devrim', 'Alexis', 'Nika'], FARB = [0xd8d8d6, 0x8f1d1d, 0x1d4e89, 0x2f7d4f, 0xe09f1f, 0x5b3b8c, 0x222428];
const sek = (t, n = 3) => t === undefined ? '–' : t.toFixed(n).replace('.', ',');
export const laeufe = e => e.vs?.length || 3;

// Reine Fahrzeit auf ebener Bahn ab dem Losfahren, zum Abstimmen der Gegner
function fahrzeit(st, spec, dist, grip, kick, shift, plus = () => 1) {
  const s = new CarSim(spec, {}), g = { h: 0, gx: 0, gz: 0, grip }, i = { steer: 0, thr: 1, brk: 0, hb: false, nos: false }; s.st = { ...st, shift }; lang(s); s.help = 2; s.place(0, 0, 0); s.vz = s.ws = kick; let t = 0; const P = s.st.P;
  while (s.z < dist && t < 60) { s.st.P = P * plus(t, s.z); s.step(1 / 60, i, () => g); t += 1 / 60; } return t - (s.z - dist) / Math.max(5, s.speed);
}
// Längere Gänge als auf der Straße, sonst müsste man bei starken Autos alle halbe Sekunde schalten
const gang1 = 22, lang = s => { s.gearTop = g => gang1 * Math.pow(s.st.vmax / gang1, (g - 1) / 5); return s; };
const KICK = { perfekt: 1.9, gut: 1.1, schlecht: .4 };

// ---- Glut: Blitzlichter, Flammensäulen, Funkenregen und Konfetti. Ein einziger Zeichenaufruf ----
class Glut {
  constructor(g, n = 620) {
    this.g = g; this.n = n; this.i = 0; this.p = Array.from({ length: n }, () => ({ l: 0 })); const q = this.q = new THREE.BufferGeometry(), A = (k, m) => q.setAttribute(k, new THREE.BufferAttribute(new Float32Array(n * m), m).setUsage(THREE.DynamicDrawUsage)); A('position', 3); A('col', 3); A('gr', 1); this.u = { H: { value: 700 } };
    this.m = new THREE.Points(q, new THREE.ShaderMaterial({ uniforms: this.u, transparent: true, depthWrite: false, ...GLOWB, vertexShader: 'attribute vec3 col; attribute float gr; uniform float H; varying vec3 c; void main(){ c=col; vec4 p=modelViewMatrix*vec4(position,1.); gl_Position=projectionMatrix*p; gl_PointSize=min(gr*H*projectionMatrix[1][1]*.5/max(.1,-p.z),H*.35); }', fragmentShader: 'varying vec3 c; void main(){ float r=length(gl_PointCoord-.5)*2., a=smoothstep(1.,0.,r); gl_FragColor=vec4(c*a*a,0.); }' })); this.m.frustumCulled = false; this.m.renderOrder = 9; g.gfx.scene.add(this.m);
  }
  add(x, y, z, vx, vy, vz, l, s, col, gv = 0, art = 0) { Object.assign(this.p[this.i = (this.i + 1) % this.n], { x, y, z, vx, vy, vz, l, L: l, s, col, gv, art }); }
  update(dt) {
    const { position: P, col: C, gr: G } = this.q.attributes; let k = 0; this.u.H.value = this.g.gfx.rt?.height || innerHeight;
    for (const p of this.p) { if (p.l <= 0) continue; p.l -= dt; p.vy -= p.gv * dt; if (p.art === 2) { const d = Math.exp(-dt * 1.6); p.vx *= d; p.vz *= d; p.vy = Math.max(p.vy, -1.6); } p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; const h = Math.max(0, p.l / p.L), f = p.art === 2 ? Math.min(1, h * 4) * (.25 + Math.abs(Math.sin(p.l * 9 + p.x * 7))) : h; P.setXYZ(k, p.x, p.y, p.z); C.setXYZ(k, p.col[0] * f, p.col[1] * f, p.col[2] * f); G.setX(k, p.art === 1 ? p.s * (1.9 - h) : p.s); k++; }
    this.q.setDrawRange(0, k); this.m.visible = k > 0; P.needsUpdate = C.needsUpdate = G.needsUpdate = true;
  }
  weg() { this.m.removeFromParent(); this.q.dispose(); this.m.material.dispose(); }
}
const BUNT = [[3, .5, .25], [3, 2.1, .3], [.4, 2.6, .8], [.4, 1.2, 3.2], [2.6, .5, 2.4], [2.4, 2.4, 2.4]], Z = () => Math.random() - .5;

export class Drag {
  static async start(g, e) {
    g.endEvent(); g.ui.callEnd(); g.ui.fade(1); await new Promise(r => setTimeout(r, 260)); g.ui.close();
    const r = new Route(g.map, e), ev = g.ev = { e, route: r, goal: [1, 2, 3], score: 0, time: 0, cd: 0, cn: 9, t: { i: 0, s: 0, d: 0 }, pos: 1, left: 0 }, d = ev.drag = new Drag(g, ev);
    const k = d.punkt(BOX, -LANE); g.toWorld(k.x, k.z, k.yaw); g.traffic.only = null; g.traffic.update(0, g.sim, false); g.traffic.cold = 1; g.miss.beacon.visible = g.miss.root.visible = false; g.nav.hide(); g.snapEnv = 1; g.cam.ox = 0; g.ui.evStart(ev); d.hud(1); await d.lauf(0); g.ui.fade(0);
  }
  constructor(g, ev) {
    this.g = g; this.ev = ev; this.r = g.map.road('Dragstrip'); this.dist = ev.e.dist || 402; this.siege = 0; this.phase = 'laden'; this.t = 0; this.tempo = 1; this.n = laeufe(ev.e); this.o = g.map.at(this.r, 0); this.glut = new Glut(g);
    this.feuer = g.fire.map(f => { const m = new THREE.Mesh(f.geometry, f.material.clone()); m.visible = false; m.renderOrder = 9; g.gfx.scene.add(m); return m; });   // Auspuffflammen des Gegners
  }
  punkt(s, lat) { return this.g.map.at(this.r, s, lat); }
  strecke(S) { return (S.x - this.o.x) * this.o.tx + (S.z - this.o.z) * this.o.tz; }
  weit(S) { return this.strecke(S) - START + 2.2; }
  // ---- Gegner und Aufstellung ----
  async lauf(nr) {
    const g = this.g, e = this.ev.e; this.nr = nr; for (const a of g.ai) { g.gfx.scene.remove(a.model); a.model.dispose(); } g.ai = [];
    const w = e.vs?.[nr], b = w && CHAPTERS.find(c => c.boss.who === w).boss, R = Math.random, my = carStats(g.spec, g.car), lvl = dif(e) ?? 4; if (b?.car === 'tiger') await Promise.race([loadOwn('tiger'), new Promise(r => setTimeout(r, 6000))]); if (g.ev !== this.ev) return;
    const pool = CARS.filter(c => !c.only && c.id !== g.car.id && Math.abs(c.hp / c.kg - my.hp / my.kg) < .12), spec = b ? byId[b.car] : (pool.length ? pool : CARS.filter(c => !c.only))[R() * (pool.length || 30) | 0], up = b ? Math.min(3, b.up || Math.floor(lvl)) : 0, tune = { upg: b ? Object.fromEntries('eng tur gea dif tyr sus wgt'.split(' ').map(k => [k, up])) : {} };
    const vis = { ...stockVis(spec), ...(b ? { plate: b.n.toLocaleUpperCase('tr'), ...g.bossVis(b) } : { color: FARB[R() * 7 | 0], plate: 'RIVALE', kit: R() < .4 ? 1 : 0, lip: 2 }) }, sim = new CarSim(spec, tune), model = new CarModel(spec, vis, 1); sim.help = 2; g.gfx.scene.add(model);
    this.w = w; this.name = b ? b.n : NAMEN[R() * NAMEN.length | 0]; this.a = { sim, model, n: this.name, w, t: { i: 0, s: 0 }, in: { steer: 0, thr: 0, brk: 0 }, lat: 0 }; g.ai.push(this.a);
    // Kraft des Gegners so wählen, dass seine Fahrzeit zum eigenen Auto passt. Wer deutlich stärker getunt ist, gewinnt trotzdem leichter
    const haft = D.grip * (1 - (e.wet || 0) * .1), ideal = fahrzeit(my, g.spec, this.dist, haft * 1.04, KICK.perfekt, .05, (t, x) => 1.025 + (t > 3 && t < 3 + D.schubSek ? D.schub : 0)), mehr = e.frei ? (w ? FIG[w] : .03) + .03 : D.rest - lvl * D.jeLevel - nr * D.jeLauf + Math.max(0, .015 - lvl * .008) + (w ? FIG[w] * .3 : 0), ziel = ideal * (1 + mehr - (e.hart || 0)), st0 = { ...sim.st }, mit = x => ({ ...st0, P: st0.P * x, muF: st0.muF * Math.sqrt(x), muR: st0.muR * Math.sqrt(x), vmax: st0.vmax * x ** .25 });
    this.erAb = .5 + R() * .16; this.erP = 0; this.erNos = 0; this.patzer = R() < .34 - lvl * .04 ? 2 + (R() * 3 | 0) : 0; const ab = this.erAb * this.dist, plus = (t, x) => x > ab && x < ab + this.dist * .16 ? 1.2 : 1;
    let lo = Math.log(.55), hi = Math.log(1.75); for (let i = 0; i < 11; i++) { const m = (lo + hi) / 2; if (fahrzeit(mit(Math.exp(m)), spec, this.dist, haft, KICK.gut, st0.shift, plus) > ziel) lo = m; else hi = m; } sim.st = mit(Math.exp((lo + hi) / 2)); sim.st.P0 = sim.st.P; lang(sim); this.plan = { ideal, ziel };
    this.rt = R() * D.reakt; this.lvl = lvl; this.rv = 0; this.wz = R() * 6; this.bahn = nr % 2 ? 1 : -1; this.du = {}; this.er = {}; this.heat = 0; this.rev = .13; this.start = null; this.an = [0, 0, 0, 0, 0, 0]; this.faehrt = 0;
    this.boost = 0; this.kette = 0; this.zahl = [0, 0, 0, 0, 0]; this.alt = null; this.ruck = 0; this.lad = D.lad + my.nos * .1; this.schub = 0; this.fk = 1 + D.schub + my.nos * .03; this.lupe = 0; this.tempo = 1; this.jets = null; this.puls = 0; this.oben = 0; this.hb0 = this.nos0 = true; this.taste = {}; this.k = null; this.reihe = '';
    g.sim.set(g.spec, g.car); lang(g.sim); g.nosFill(); this.pin(g.sim, BOX, this.bahn * LANE); this.pin(sim, BOX, -this.bahn * LANE); g.sim.gear = sim.gear = 1; g.resetDrift(); g.cam.yaw = this.o.yaw; g.cam.C = 0; this.licht(); this.vs(b, spec, my); this.modus('intro'); g.snd.boom();
  }
  modus(p) { this.phase = p; this.t = 0; }
  pin(S, s, lat) { const p = this.punkt(s, lat); S.x = p.x; S.z = p.z; S.yaw = p.yaw; S.vx = S.vz = S.r = 0; S.u = S.speed = 0; S.steer = 0; S.air = false; S.vy = 0; S.y = this.g.map.ground(p.x, p.z).h; }
  // ---- Eingabe: aus Gas, Schaltknopf und Schub wird das, was die Fahrphysik braucht ----
  knopf(k) { if (this.g.mode === 'drive') this.taste[k] = 1; }       // Fingertipps sofort merken, auch wenn sie kürzer als ein Bild sind
  eingabe(dt, inp) {
    const g = this.g, S = g.sim, q = this.taste, k = q.hb || inp.hb && !this.hb0, n = q.nos || inp.nos && !this.nos0; this.taste = {}; this.hb0 = inp.hb; this.nos0 = inp.nos; S.auto = false; S.help = this.start === 'durch' && this.seit < 1 ? 0 : 2; this.gas = g.touch && !g.pilot ? g.tin.thr || 0 : inp.thr;
    if (this.phase === 'intro' && (k || n || q.thr) && this.t > .4) { this.modus('warm'); this.gas = 0; } else { if (k) this.tipp(); if (n) this.zuenden(); }
    const steer = this.lenk(S, this.bahn * LANE); if (this.phase === 'lauf' && this.start && !this.du.fin) return { steer, thr: this.gas * (this.start === 'ab' && this.seit < .8 ? .4 : 1), brk: inp.brk, hb: false, nos: false }; if (this.start) return { steer, thr: 0, brk: this.seit > .3 || this.du.fin ? .6 : 0, hb: false, nos: false };
    return NULL;
  }
  lenk(S, lat) { const p = this.punkt(this.strecke(S) + 14 + S.speed * .6, lat), e = wrap(Math.atan2(p.x - S.x, p.z - S.z) - S.yaw); return clamp(e * 2.6 - S.r * .12, -1, 1); }
  boden(x, z) { const o = this.g.map.ground(x, z); o.grip *= D.grip * (.95 + .09 * clamp(this.heat / .7, 0, 1) - clamp((this.heat - 1.1) * .4, 0, .1)) * (this.start === 'durch' && this.seit < 1 ? .74 : this.start === 'perfekt' && this.seit < 2 ? 1.04 : 1); return o; }
  // Der Schaltknopf: Warmfahren beenden, schalten
  tipp() {
    const S = this.g.sim; if (this.phase === 'warm') { if (this.t > .6) this.modus('rollen'); return; }
    if (this.phase !== 'lauf' || !this.start || this.du.fin) return; if (S.gear >= 6 || S.shiftT > 0) return;
    this.gang(stufe(S.rpm, this.grenzen()));
  }
  // n = Stufe 0 bis 8, siehe STUFEN
  gang(n) {
    const g = this.g, S = g.sim, k = Math.abs(n - 4), T = S.st.shift; this.alt = { G: this.grenzen(), v: S.rpm, t: .34, c: TON[4 - k] }; this.zahl[k]++; S.gear++; S.shifted = 1; S.shiftT = n === 0 ? T * 1.7 : n === 8 ? T * 1.3 : [.04, .07, T * .6, T][k];
    this.ruck = 1; this.ruckT = 0; g.cam.shake = Math.max(g.cam.shake, k ? .3 : .42); g.snd.burst('lowpass', 420, 1, .42, .1, 110); g.snd.tone(95, .12, .3, 'sine', 48); try { navigator.vibrate?.(k ? 25 : 45); } catch { } const u = this.el.un; u.classList.remove('ruck'); void u.offsetWidth; u.classList.add('ruck');
    if (k < 2) { this.treffer(k ? .12 : .3); this.boost = k ? .4 : .9; g.ft = k ? .14 : .26; g.fb = 0; } else { if (k > 2) this.kette = 0; if (k < 4) this.laden(k === 2 ? .08 : .04); } if (!k) { this.blink('gold'); g.snd.tone(1760, .3, .08, 'sine'); }
    g.ui.flash(STUFEN[n] + (k < 2 && this.kette > 1 ? ` ×${this.kette}` : ''), 0); this.farbe(TON[k ? 4 - k : 3]);
  }
  farbe(c) { const f = $('#flash'); f.style.color = c; f.onanimationend = () => { f.style.color = ''; }; }
  // Super oder perfekt in Folge: jede Aktion hebt die Kette, lädt den Schub und klingt einen Ton höher
  treffer(l) { const g = this.g; this.kette++; this.laden(l + this.kette * .04); this.blink('gut'); const f = 660 * 2 ** (Math.min(7, this.kette) / 6); g.snd.tone(f, .1, .09, 'sine'); setTimeout(() => g.snd.tone(f * 1.5, .16, .08, 'sine'), 60); }
  laden(l) { const v = this.lad; this.lad = Math.min(1, this.lad + l); if (v < 1 && this.lad >= 1) this.g.snd.tone(1320, .25, .06, 'triangle', 1760); }
  zuenden() {
    const g = this.g; if (this.phase !== 'lauf' || !this.start || this.du.fin || this.schub > 0) return; if (this.lad < D.min) { g.snd.tone(180, .1, .06, 'square'); return; }
    this.schub = this.lad * D.schubSek; this.lad = 0; g.cam.shake = .4; g.snd.burst('highpass', 1800, .7, .32, 1.1, 5200); g.snd.tone(90, .8, .3, 'sawtooth', 240); this.blink('blau'); g.ui.flash('Schub!', 1);
  }
  blink(k) { const e = this.el?.r; if (!e) return; e.className = 'rand'; void e.offsetWidth; e.className = 'rand ' + k; }
  // Aktuelle Zone im Balken: Mitte und vier halbe Breiten, beim Warmfahren, an der Ampel und je Gang
  grenzen() { const P = this.phase; if (P === 'warm' || P === 'rollen') return [.69, .035, .08, .12, .155]; if (this.start) return GANG[this.g.sim.gear - 1] || null; const [a, b] = this.fenster(), h = (b - a) / 2; return [(a + b) / 2, h * .26, h, h + .045, h + .1]; }
  fenster() { const S = this.g.sim, w = Math.sin(this.wz + (this.phase === 'baum' ? this.t : 0) * 1.5) * Math.min(.06, this.lvl * D.wander), m = D.dreh[S.st.awd ? 'AWD' : S.st.fwd ? 'FWD' : 'RWD'] + w, b = D.breit + Math.max(0, .02 - this.lvl * .01) + (this.g.car.upg.dif || 0) * .004; return [m - b, m + b]; }
  los() {
    const g = this.g, S = g.sim, r = this.rev, n = stufe(r, this.grenzen()), l = Math.abs(n - 4), q = this.start = l < 2 ? 'perfekt' : l < 4 ? 'gut' : n ? 'durch' : 'ab', k = KICK[q] ?? KICK.schlecht; this.seit = 0; this.du.rt = 0; this.wie = l < 4 ? STUFEN[n].toLowerCase() : n ? 'zu viel' : 'zu wenig'; S.vx = this.o.tx * k; S.vz = this.o.tz * k; S.ws = q === 'durch' ? 11 : k; S.gear = 1; S.shiftT = 0;
    if (q === 'perfekt') { this.treffer(l ? .2 : .34); } else if (q === 'gut') this.laden(l === 2 ? .14 : .08); g.cam.shake = q === 'ab' ? .1 : .55; if (q !== 'ab') { g.snd.boom(); this.qualm(S, 1); g.ft = .3; g.fb = 0; }
    g.ui.flash(l === 4 ? n ? 'Räder drehen durch' : 'Zu wenig Drehzahl' : ['Perfekter Start', 'Super Start', 'Sehr guter Start', 'Guter Start'][l], 0); this.farbe(TON[l ? 4 - l : 3]);
  }
  qualm(S, k) { const g = this.g, W = new THREE.Color(.95, .95, .97); for (let i = 0; i < 26 * k; i++) { const l = Z() * 2, x = S.x - this.o.tx * 1.4 - this.o.tz * l, z = S.z - this.o.tz * 1.4 + this.o.tx * l; g.smoke.emit(x, S.y + .2, z, -this.o.tx * (1 + Math.random() * 4) + Z() * 4, .4 + Math.random(), -this.o.tz * (1 + Math.random() * 4) + Z() * 4, .7, 1.2 + Math.random() * 1.3, .2, W); } g.sparks.burst(S.x - this.o.tx * 1.5, S.y + .15, S.z - this.o.tz * 1.5, -this.o.tx * 9, -this.o.tz * 9, 14); }
  // ---- Gegner ----
  gegner(a, dt) {
    const s = a.sim, i = a.in, fahr = this.faehrt; i.nos = false; i.hb = false; i.steer = fahr ? this.lenk(s, -this.bahn * LANE) : 0; if (this.phase !== 'warm') i.thr = fahr && !this.er.fin ? 1 : 0; i.brk = this.er.fin ? .6 : 0;
    if (fahr && !this.er.fin) {
      // Beide bleiben in Sichtweite: Der Rückstand wird kleiner gemacht, aber nie umgedreht. Auf dem letzten Stück zählt nur noch, was gefahren wurde
      const gap = this.strecke(this.g.sim) - this.strecke(s), w = this.weit(s) / this.dist, nah = !this.start ? 0 : clamp(gap / 14, -1, 1) * D.band * clamp((.9 - w) * 6, 0, 1);
      if (!this.erNos && w > this.erAb) { this.erNos = 1; this.erP = this.dist * .16; if (!this.du.fin) { this.g.ui.flash(`${this.name} zündet Lachgas!`, 2); this.g.snd.burst('highpass', 1500, .7, .16, .8, 4200); } } const an = this.erNos && w < this.erAb + .16; this.erP = an; s.st.P = s.st.P0 * (1 + nah) * (an ? 1.2 : 1);
      if (s.shifted) { s.shifted = 0; this.erF = .16; if (s.gear === this.patzer && w < .7) { this.patzer = 0; s.shiftT += .32; this.g.ui.flash(`${this.name} verschaltet sich!`, 1); } }
    }
    s.step(dt, i, (x, z) => { const o = this.g.map.ground(x, z); o.grip *= D.grip; return o; });
  }
  // ---- Ablauf ----
  schritt(dt) {
    const g = this.g, ev = this.ev, S = g.sim, A = this.a, s = A?.sim, P = this.phase; if (P === 'laden' || !s) return; this.t += dt; const lat = this.bahn * LANE; this.show(dt);
    if (P === 'intro') { this.dreh(S, BOX, lat, 0); this.dreh(s, BOX, -lat, 0); this.rev = .13 + .3 * Math.max(0, Math.sin(this.t * 7)) * (this.t > .5 && this.t < 1.9); if (this.t > 2.9) this.modus('warm'); }
    else if (P === 'warm') {
      const an = this.gas > .5; this.heat = clamp(this.heat + (an ? dt / D.heat : -dt * .04), 0, 1.4); this.rev += clamp((an ? .85 : .13) - this.rev, -dt * 1.5, dt * 2.6); this.dreh(S, BOX, lat, an ? 21 : 0); const er = this.t > .2 && this.t < 1.9; this.dreh(s, BOX, -lat, er ? 20 : 0); A.in.thr = er ? 1 : 0; if (an) g.cam.shake = Math.max(g.cam.shake, .1);
      if (this.heat >= .7 && !an || this.heat >= 1.25 || this.t > 9) this.modus('rollen');
    } else if (P === 'rollen') {
      const T = 1.25, k = clamp(this.t / T, 0, 1), q = BOX + (START - 2.2 - BOX) * k * k * (3 - 2 * k), v = 6 * k * (1 - k) * (START - 2.2 - BOX) / T; for (const [o, l] of [[S, lat], [s, -lat]]) { this.pin(o, q, l); o.ws = v; o.slipR = 0; o.speed = v; } this.rev = Math.max(.13, this.rev - dt); if (this.t > T + .1) { this.modus('baum'); this.w0 = 1.1 + Math.random() * 1.1; this.gruen = this.w0 + D.takt * 3; this.puls = 0; g.snd.tone(660, .08, .08, 'sine'); }
    } else if (P === 'baum') {
      this.halten(S, lat, s, dt); if ((this.puls -= dt) <= 0) { this.puls = clamp(.8 - this.t * .12, .42, .8); g.snd.herz(); }
      const n = Math.floor((this.t - this.w0) / D.takt); if (n !== this.nn && n >= 0 && n < 3) { g.snd.count(false); g.cam.shake = .07; } this.nn = n; if (this.t >= this.gruen) { this.modus('lauf'); this.zeit = 0; this.los(); g.snd.count(true); this.blink('gut'); this.jets = { t: .9, s: [START + 4, START + 14] }; g.snd.jubel(1.6, .16); }
    } else if (P === 'lauf') {
      this.zeit += dt; this.seit = (this.seit || 0) + dt; ev.time = Math.max(0, this.zeit); if (!this.faehrt) { this.pin(s, START - 2.2, -lat); s.ws = 0; if (this.zeit >= this.rt) { this.faehrt = 1; this.er.rt = this.rt; s.vx = this.o.tx * KICK.gut; s.vz = this.o.tz * KICK.gut; s.ws = KICK.gut; s.gear = 1; this.qualm(s, .7); } }
      if (this.start && !this.du.fin) { if (S.rpm > 1) { this.oben += dt; if (Math.random() < dt * 14) { g.ft = .08; g.fb = 0; g.snd.pop(); } } else this.oben = 0; if (this.oben > .9 && S.gear < 6) { this.oben = 0; this.gang(8); } }
      this.messen(this.du, S, dt); this.messen(this.er, s, dt); ev.gapS = this.strecke(S) - this.strecke(s); this.zielbild(S, s);
      if (this.du.fin && !this.du.ton) { this.du.ton = 1; const vorn = !(this.er.fin < this.du.fin); g.ui.flash(''); this.jets = { t: vorn ? 1.6 : .7, s: [START + this.dist + 2, START + this.dist + 12, START + this.dist + 22] }; g.snd.jubel(vorn ? 3.2 : 1.8, vorn ? .34 : .16); if (vorn) { g.snd.win(); this.konfetti = 2.6; } else g.snd.tone(300, .5, .12, 'triangle', 150); g.ui.count(vorn ? 'SIEG!' : 'ZIEL'); this.blink(vorn ? 'gold' : 'rot'); }
      if (this.du.fin && (this.er.fin || this.zeit > this.du.fin + 3.5) || this.er.fin && this.zeit > this.er.fin + 9) { this.modus('ziel'); this.sieg = !!this.du.fin && !(this.er.fin < this.du.fin); const df = Math.abs(this.du.fin - this.er.fin); if (df < .12) g.ui.flash(`Fotofinish: ${sek(df)} Sekunden`, this.sieg ? 1 : 2); }
    } else if (P === 'ziel') { this.tempo = Math.min(1, this.tempo + dt * 3); this.lupe = 0; if (this.t > 2.1) this.ende(); } else if (P === 'warte') { if (this.t > .1) this.karte(); }
    this.boost = Math.max(0, this.boost - dt); this.schub = this.du.fin ? 0 : Math.max(0, this.schub - dt); S.st.P0 ??= S.st.P; S.st.P = S.st.P0 * (1 + (this.boost > 0 ? .07 + Math.min(5, this.kette) * .008 : 0)) * (this.schub > 0 ? this.fk : 1); S.nosOn = this.schub > 0; if (S.nosOn) g.cam.shake = Math.max(g.cam.shake, .13);
    ev.t.i = clamp(Math.round(this.strecke(S) / ev.route.ds), 0, ev.route.n - 1); ev.prog = clamp(this.weit(S) / this.dist, 0, 1); ev.pos = ev.gapS < 0 ? 2 : 1; this.licht(); this.hud(0, dt);
  }
  // Zeitlupe, sobald die Autos dicht beieinander auf die Ziellinie zufahren
  zielbild(S, s) {
    const a = this.weit(S), b = this.weit(s), v = Math.max(S.speed, s.speed, 5), rest = (this.dist - Math.max(a, b)) / v; if (!this.start || this.du.fin && this.er.fin) return; if (!this.lupe && rest < .32 && rest > -.05 && Math.abs(a - b) < v * .3) { this.lupe = 1; this.schnitt = 1; this.g.ui.flash(''); this.g.snd.tone(420, 1.4, .16, 'sine', 60); this.g.snd.burst('lowpass', 1800, .6, .3, 1.5, 120); }
    if (!this.schnitt && (this.dist - a) / Math.max(5, S.speed) < .3) this.schnitt = 1; this.tempo = this.lupe ? .2 : 1;
  }
  dreh(S, s, lat, ws) { this.pin(S, s, lat); S.ws = ws; S.slipR = ws * .62; if (S === this.g.sim) { S.rpm = this.rev; S.thr = this.gas; } }
  halten(S, lat, s, dt) {                       // an der Startlinie: Kupplung getreten, der Motor dreht frei
    // Der Motor hat Schwung: Er dreht nach, wenn man loslässt, und fällt weiter, wenn man zu spät wieder Gas gibt
    this.rv += (this.gas > .3 ? D.auf : -D.ab) * dt; this.rv = clamp(this.rv, -.75, .95); this.rev += this.rv * dt; if (this.rev < .13) this.rv = Math.max(0, this.rv); if (this.rev > .985) { this.rev = .93; this.rv = -.25; this.g.ft = .1; this.g.fb = 0; this.g.snd.pop(); } this.rev = clamp(this.rev, .13, 1); this.pin(S, START - 2.2, lat); S.ws = S.slipR = 0; S.rpm = this.rev; S.thr = this.gas; S.gear = 1; if (this.rev > .5) this.g.cam.shake = Math.max(this.g.cam.shake, this.rev * .05); if (s) { this.pin(s, START - 2.2, -lat); s.ws = s.slipR = 0; }
  }
  messen(m, S, dt) { if (m.rt === undefined || m.fin) return; const w = this.weit(S), v = S.speed, t = this.zeit - m.rt, zu = x => t - Math.max(0, (w - x) / Math.max(4, v)); if (m.t18 === undefined && w >= 18.3) m.t18 = zu(18.3); if (m.t100 === undefined && v >= 27.78) m.t100 = t; if (this.dist > 201 && m.t201 === undefined && w >= 201) m.t201 = zu(201); if (w >= this.dist) { m.et = zu(this.dist); m.fin = m.et + m.rt; m.v = Math.round(v * 3.6); } }
  // ---- Schau: Blitzlichter auf den Tribünen, Flammensäulen, Konfetti, Auspuffflammen des Gegners ----
  show(dt) {
    const G = this.glut, P = this.phase, y = this.r.y, rand = this.r.hw + 2.2, R = Math.random, rate = this.du.fin ? 60 : P === 'lauf' ? this.t < 2 ? 50 : 26 : P === 'baum' ? 34 : 12;
    if (R() < rate * dt) { const ziel = this.du.fin, k = R() < .5 ? 1 : -1, q = R() * 7 | 0, p = ziel ? this.punkt(START + this.dist + 5 + Z() * 40, k * (rand + 1 + R() * 3)) : this.punkt(34 + R() * 180, k * (rand + 6 + q * 1.5)); G.add(p.x, y + (ziel ? 1.5 + R() : 2.1 + q * .75), p.z, 0, 0, 0, .13, 1.5 + R() * 1.3, [7, 7.4, 9]); }
    if (this.jets) { this.jets.t -= dt; for (const s of this.jets.s) for (const k of [-1, 1]) for (let i = 0; i < 2; i++) if (R() < dt * 45) { const p = this.punkt(s, k * (rand - 1)), h = R(); G.add(p.x + Z() * .3, y + .4, p.z + Z() * .3, Z() * 1.4, 8 + R() * 6, Z() * 1.4, .35 + R() * .3, .9 + R() * .7, h < .3 ? [1.9, 1, .3] : [1.5, .42, .04], -3, 1); if (R() < .5) G.add(p.x, y + 1, p.z, Z() * 7, 7 + R() * 7, Z() * 7, .8 + R() * .6, .16, [6, 3.4, .8], 11); } if (this.jets.t <= 0) this.jets = null; }
    if (this.konfetti > 0) { this.konfetti -= dt; for (let i = 0; i < 3; i++) if (R() < dt * 70) { const S = this.g.sim, p = this.punkt(this.strecke(S) + 1 + R() * 9, this.bahn * LANE + Z() * 9); G.add(p.x, y + 3 + R() * 1.5, p.z, S.vx * .8 + Z() * 4, 2 + R() * 3, S.vz * .8 + Z() * 4, 2.6 + R() * 1.4, .2 + R() * .12, BUNT[R() * 6 | 0], 7, 2); } }
    G.update(dt); this.erF = Math.max(0, (this.erF || 0) - dt); const m = this.a.model, T = m.data.tips; this.feuer.forEach((f, i) => { const t = T[Math.min(i, T.length - 1)], blau = this.erP && this.faehrt && !this.er.fin; f.visible = !!t && (blau || this.erF > 0); if (!f.visible) return; f.position.set(...t).applyMatrix4(m.matrixWorld); f.quaternion.copy(m.quaternion); f.scale.setScalar(blau ? 1.2 + R() * .5 : .6 + R() * .5); f.scale.z *= blau ? 1.6 : 1; f.material.uniforms.k.value = 1; f.material.uniforms.b.value = blau ? 1 : 0; });
  }
  // ---- Kamera: eigene Einstellungen je Abschnitt. Beide Autos bleiben im Bild ----
  kamera(c, dt) {
    const g = this.g, S = g.sim, C = g.cam, P = this.phase, por = innerWidth < innerHeight, y = this.r.y, b = this.bahn, V = (s, l, h) => { const p = this.punkt(s, l); return new THREE.Vector3(p.x, y + h, p.z); }; if (g.mode === 'photo' || P === 'laden') return false; C.shake *= Math.exp(-dt * 6); C.yaw = this.o.yaw; C.y = S.y; C.dd = undefined; let p, l, f; this.still = 1;
    if (P === 'intro') { const k = clamp(this.t / 2.9, 0, 1), q = k * k * (3 - 2 * k); p = V(BOX + (por ? 13 : 7.4) - q * 1.2, b * (por ? 2.4 - q * 4.8 : 4.6 - q * 9.2), .75 + q * .5); l = V(BOX + .4, 0, por ? .55 : .75); f = por ? 74 : 50; }
    else if (P === 'warm') { const k = Math.min(1, this.t / 3); p = V(BOX - 4.6 - k * .6, b * (LANE + 2.5 - k * .7), .62 + k * .2); l = V(BOX + 2.4, b * (LANE - 1.6), .75); f = por ? 72 : 52; }
    else if (this.du.fin && this.er.fin && this.lupe !== 1) { const s = this.strecke(S), k = Math.min(1, this.t / 2); p = V(s + (por ? 9 : 7) + k * 1.5, b * (LANE - 4.4 + k * 1.6), .8 + k * .5); l = V(s - 1, b * (LANE - (por ? -.1 : .9)), .75); f = por ? 66 : 48; }
    else if (this.schnitt) { const z = START - 2.2 + this.dist, a = this.strecke(S), e = this.strecke(this.a.sim), m = clamp(this.du.fin && !this.lupe ? a : (a + e) / 2, z - 60, z + 90); p = V(z + 8, -b * (this.r.hw - 1.1), 1.05); l = V(m, b * (this.lupe ? 0 : LANE), .7); f = (por ? 82 : 52) - (this.lupe ? 0 : clamp((m - z - 8) * .3, 0, 22)); }
    else {
      if (C.mode === 2) { this.still = 0; return false; } this.still = 0; const v = S.speed, los = this.phase === 'lauf' && this.start, z = this.schub > 0, K = this.k ??= { d: por ? 10 : 5.5, h: 1.2, f: por ? 66 : 48 }, q = 1 - Math.exp(-dt * 5), zu = (n, x) => K[n] += (x - K[n]) * q;
      zu('d', P === 'baum' || !los && P === 'lauf' ? (por ? 10.6 : 6.2) - Math.min(1, this.t * .22) : (por ? 9.6 : 6.6) + v * .014 + (z ? 1.3 : 0)); zu('h', los ? 1.5 + v * .004 : 1.15); zu('f', (por ? 74 : 54) + (los ? Math.min(22, v * .34) + (z ? 11 : 0) : -Math.min(6, this.t * 2)));
      const s = this.strecke(S), i = por ? 2.3 : 1.5; p = V(s - K.d, b * (LANE - i), K.h); l = V(s + 9, b * (LANE - i - (por ? .3 : .5)), .85); f = K.f;
    }
    if (this.ruck > .01) { this.ruckT += dt; this.ruck *= Math.exp(-dt * 8); }
    const h = C.shake + (this.still ? 0 : Math.max(0, S.speed - 38) * .0007); p.x += Z() * h * .4; p.y += Z() * h * .4; p.z += Z() * h * .4; C.fov = f; c.position.copy(p); c.up.set(0, 1, 0); c.lookAt(l); if (h > .02) c.rotateZ(Z() * h * .03); if (this.ruck > .01) { const r = this.ruck, t = this.ruckT; c.rotateX(Math.sin(t * 62) * r * .016 - r * .008); c.rotateZ(Math.sin(t * 47) * r * .014); } c.fov = f; c.updateProjectionMatrix(); c.updateMatrixWorld(); return true;
  }
  ende() {
    const g = this.g, du = this.du; this.faehrt = 0; this.tempo = 1; if (this.sieg) this.siege++; const rec = g.save.drag[this.dist], neu = du.et && (!rec || du.et < rec.et); if (neu) g.save.drag[this.dist] = { et: Math.round(du.et * 1000) / 1000, v: du.v, car: g.spec.id }; if (du.et) g.rang.merke(`d${this.dist}-z`, du.et * 1000, g.spec.id); this.neu = neu && !!rec; this.zettel = this.tafel(); this.ev.wins = this.siege; this.ev.last = this.sieg;
    if (this.sieg && this.nr < this.n - 1) { this.modus('warte'); this.karte(); return; } this.modus('fertig'); this.ev.slip = this.zettel; this.ev.final = this.siege === this.n ? 1 : 2; this.ev.score = this.siege; g.finish();
  }
  karte() { const g = this.g; this.t = 0; g.mode = 'pause'; document.body.dataset.mode = 'pause'; g.ui.page('slip'); }
  async weiter() { const g = this.g; g.ui.callEnd(); g.ui.fade(1); await new Promise(r => setTimeout(r, 260)); if (g.ev !== this.ev) return; this.phase = 'laden'; this.schnitt = 0; await this.lauf(this.nr + 1); g.mode = 'drive'; document.body.dataset.mode = 'drive'; g.ui.close(); g.keys = {}; g.last = performance.now(); g.ui.fade(0); }
  tafel() {
    const a = this.du, b = this.er, z = (n, x, y, k) => `<tr><th>${n}</th><td class="${k && x !== undefined && (y === undefined || x < y) ? 'b' : ''}">${k === 2 ? x ?? '–' : sek(x)}</td><td>${k === 2 ? y ?? '–' : sek(y)}</td></tr>`, diff = a.fin && b.fin ? Math.abs(a.fin - b.fin) : 0;
    return `<p class="lead"><b>${this.sieg ? diff ? `Du warst ${sek(diff)} Sekunden vor ${this.name}.` : `${this.name} war noch unterwegs.` : diff ? `${this.name} war ${sek(diff)} Sekunden vor dir.` : `${this.name} war deutlich schneller.`}</b>${this.neu ? ' Neue Bestzeit!' : ''}${this.zahl.some(Boolean) ? ` Geschaltet: ${['perfekt', 'super', 'sehr gut', 'gut', 'daneben'].map((x, i) => this.zahl[i] ? `${this.zahl[i]}× ${x}` : '').filter(Boolean).join(', ')}.` : ''}</p><table class="slip"><tr><th></th><th>Du</th><th>${this.name}</th></tr><tr><th>Drehzahl am Start</th><td class="${this.start === 'perfekt' ? 'b' : ''}">${this.wie || '–'}</td><td>gut</td></tr>${z('18 Meter', a.t18, b.t18, 1)}${z('0 auf 100', a.t100, b.t100, 1)}${this.dist > 201 ? z('201 Meter', a.t201, b.t201, 1) : ''}${z(this.dist + ' Meter', a.et, b.et, 1)}${`<tr><th>Tempo im Ziel</th><td>${a.v ? a.v + ' km/h' : '–'}</td><td>${b.v ? b.v + ' km/h' : '–'}</td></tr>`}</table>${this.w ? `<p class="say">${WHO[this.w].n}: „${SAGT[this.w][this.sieg ? 1 : 2]}“</p>` : ''}`;
  }
  // ---- Ampelbaum in der Welt: je Spur Vorstart, drei Gelb, Grün, Rot ----
  licht() {
    const P = this.phase, n = P === 'baum' ? Math.floor((this.t - this.w0) / D.takt) : -1, st = P === 'baum' || P === 'lauf', gr = P === 'lauf' && this.zeit >= 0 && this.t < 9, L = [st ? 1 : P === 'rollen' && this.t > .9 ? 1 : 0, n >= 0 ? 1 : 0, n >= 1 ? 1 : 0, n >= 2 ? 1 : 0, gr ? 1 : 0, 0], key = L.join('') + this.bahn; if (key === this.lk) return; this.lk = key; this.an = L.slice();
    BAUM?.(this.bahn > 0 ? this.an : L, this.bahn > 0 ? L : this.an);
  }
  // ---- Anzeige ----
  // Vorstellung vor jedem Lauf: Gegner oben, du unten, dazwischen die beiden Autos
  vs(b, spec, my) {
    const g = this.g, w = this.w, e = this.el.v, st = this.a.sim.st, W = w ? WHO[w] : null, rec = g.save.drag[this.dist]; e.style.setProperty('--c', W?.c || '#9aa0a6'); e.className = 'vs'; void e.offsetWidth; e.className = 'vs an';
    e.innerHTML = `<div class="er">${w ? fig(w, 'ruhig', { cls: 'om', name: W.n }) : '<i>?</i>'}<p><b>${this.name}</b><small>${spec.n}, ${Math.round(st.hp)} PS</small>${w && SAGT[w] ? `<q>${SAGT[w][0]}</q>` : ''}</p></div><em>VS</em><div class="du"><p><b>Du</b><small>${g.spec.n}, ${Math.round(my.hp)} PS</small><small>${dn(this.dist)}${rec ? `, Bestzeit ${sek(rec.et)} s` : ''}</small></p></div>`;
    this.el.g.forEach((x, i) => { x.innerHTML = i ? w && W.r ? `<img src="img/${w}_g.webp" alt="">` : this.name[0] : 'DU'; x.style.borderColor = i ? W?.c || '#9aa0a6' : ''; });
  }
  // Schwarzer Balken mit Farbverlauf: Rot, Orange, Gelb, Grün, Dunkelgrün und wieder zurück. Dunkelgrün hat harte Kanten, damit man perfekt genau sieht
  balken(G, v) {
    const E = this.el, pz = x => (x / VOLL * 100).toFixed(2) + '%'; E.zo.style.opacity = G ? 1 : 0; E.na.style.left = pz(clamp(v, 0, VOLL - .004)); const A = this.alt; E.tr.style.opacity = A ? 1 : 0; if (A) { E.tr.style.left = pz(A.v); E.tr.style.background = A.c; } if (!G) return;
    const [m, a, b, c, d] = G, w = LINKS + 2 * d + RECHTS; E.zo.style.left = pz(m - d - LINKS); const k = G.slice(1).map(x => x.toFixed(4)).join(); if (k === this.reihe) return; this.reihe = k; E.zo.style.width = pz(w);
    const st = (x, i) => `${TON[i]} ${((x + d + LINKS) / w * 100).toFixed(2)}%`, L = [[d + .012, 0], [(c + d) / 2, 1], [(b + c) / 2, 2], [(a + b) / 2, 3], [a, 3], [a, 4]]; E.zo.style.background = `linear-gradient(90deg,#ff2d1c00 0%,${[...L.map(([x, i]) => st(-x, i)), ...L.reverse().map(([x, i]) => st(x, i))].join()})`;
  }
  hud(neu, dt = 1 / 60) {
    let e = $('#drag'); if (!e) { e = document.createElement('div'); e.id = 'drag'; e.innerHTML = `<div class="rand"></div><div class="ob"><div class="weg"><i></i><i></i></div><span></span></div><div class="amp"><i></i><i></i><i></i><i></i><i></i><i></i></div><div class="un"><b></b><div class="rev"><u></u><i></i><s></s></div><div class="za"><em></em><strong></strong><small></small></div></div><div class="vs"></div>`; $('#hud').append(e); }
    if (neu) { document.body.classList.add('drag'); const q = s => e.querySelector(s); this.el = { e, r: q('.rand'), l: [...e.querySelectorAll('.amp i')], amp: q('.amp'), zo: q('.rev u'), tr: q('.rev i'), na: q('.rev s'), b: q('.un>b'), un: q('.un'), g: [...e.querySelectorAll('.weg i')], ab: q('.ob span'), ob: q('.ob'), v: q('.vs'), ga: q('.za em'), km: q('.za strong'), eh: q('.za small'), hb: $('#dhb'), hbs: $('#dhb small'), no: $('#dnos'), nos: $('#dnos small') }; return; }
    const E = this.el, g = this.g, S = g.sim, P = this.phase, T = g.touch, F = !!this.start, laeuft = P === 'lauf' && F && !this.du.fin, zeig = (x, v) => { if (x.zv !== v) { x.zv = v; x.classList.toggle('an', v); } }, txt = (x, v) => { if (x.tv !== v) { x.tv = v; x.textContent = v; } };
    this.an.forEach((v, i) => { if (E.l[i].v !== v) { E.l[i].v = v; E.l[i].className = v ? 'on' : ''; } }); zeig(E.amp, P === 'baum' || P === 'lauf' && this.seit < .3); zeig(E.ob, P === 'lauf' && F && this.seit > .4 || P === 'ziel'); zeig(E.un, P === 'warm' || P === 'rollen' || P === 'baum' || P === 'lauf' && !this.du.fin && !this.lupe); if (P !== 'intro' && E.v.className !== 'vs') { E.v.className = 'vs'; E.v.innerHTML = ''; }
    const G = this.alt?.G || this.grenzen(), v = P === 'warm' ? this.heat / 1.3 : F ? S.rpm : this.rev, n = G ? stufe(v, G) : 0, ok = !this.alt && !!G && Math.abs(n - 4) < 3; if (this.alt && (this.alt.t -= dt) <= 0) this.alt = null; this.balken(G, v);
    const jetzt = ok && laeuft && S.gear < 6; zeig(E.r, false); E.hb.classList.toggle('jetzt', jetzt); E.e.classList.toggle('jetzt', jetzt); E.e.classList.toggle('turbo', this.schub > 0); if (this.kl !== P + !!this.du.fin) { this.kl = P + !!this.du.fin; document.body.classList.toggle('vorspann', P === 'intro'); document.body.classList.toggle('imziel', !!this.du.fin || P === 'ziel'); } if (jetzt && !this.jz) g.snd.tone(1560, .04, .035, 'square'); this.jz = jetzt;
    txt(E.ga, F ? S.gear : P === 'warm' ? '' : 'N'); txt(E.km, P === 'warm' ? '' : Math.round(S.speed * (g.save.opt.mph ? 2.237 : 3.6))); txt(E.eh, P === 'warm' ? 'Reifen' : g.save.opt.mph ? 'mph' : 'km/h');
    const voll = this.lad >= D.min, gas = T ? 'Gas' : 'W', t = P === 'intro' ? '' : P === 'warm' ? this.heat < .7 ? `${gas} halten, Reifen aufwärmen` : 'Warm! Loslassen' : P === 'rollen' ? 'Vor zur Startlinie' : P === 'baum' ? ok ? 'Im Grünen halten!' : n < 4 ? `Mehr ${T ? 'Gas' : 'Gas: W'}` : 'Zu viel Gas' : laeuft ? this.gas < .3 && this.seit > .4 ? `${gas} halten!` : this.schub > 0 ? 'Schub!' : jetzt ? 'Schalten!' : voll && S.speed > 16 ? T ? 'Schub bereit' : 'Schub bereit: Umschalt' : S.gear > 5 ? 'Letzter Gang' : '' : ''; txt(E.b, t);
    if (T) { const q = this.schub > 0 ? this.schub / D.schubSek : this.lad; txt(E.hbs, laeuft ? S.gear < 6 ? `Gang ${S.gear + 1}` : 'höchster Gang' : ''); txt(E.nos, !laeuft ? '' : this.kette > 1 ? `Kette ×${this.kette}` : voll ? 'bereit' : 'lädt'); const k = Math.round(q * 50) * 2; if (k !== this.qk) { this.qk = k; E.no.style.setProperty('--f', k + '%'); } E.no.classList.toggle('jetzt', F && laeuft && voll && this.schub <= 0); }
    else if (F) txt(E.eh, `${g.save.opt.mph ? 'mph' : 'km/h'}  ·  Schub ${Math.round(this.lad * 100)} %`);
    const w = o => clamp(this.weit(o) / this.dist, 0, 1) * 100 + '%'; E.g[0].style.left = w(S); E.g[1].style.left = w(this.a.sim); if (F && this.ev.gapS !== undefined && !(this.du.fin && this.er.fin)) { const q = this.ev.gapS, z = q / Math.max(8, q > 0 ? this.a.sim.speed : S.speed); if ((this.tk = (this.tk || 0) + 1) % 5 === 0) { txt(E.ab, `${z < 0 ? '−' : '+'}${Math.abs(z).toFixed(2).replace('.', ',')}`); E.ab.className = z < 0 ? 'zu' : 'vor'; } } else if (this.du.fin && this.er.fin) { const z = this.er.fin - this.du.fin; txt(E.ab, `${z < 0 ? '−' : '+'}${sek(Math.abs(z))}`); E.ab.className = z < 0 ? 'zu' : 'vor'; } else txt(E.ab, '');
  }
  weg() { const g = this.g; delete g.sim.gearTop; document.body.classList.remove('drag', 'vorspann', 'imziel'); this.glut.weg(); for (const f of this.feuer) { f.removeFromParent(); f.material.dispose(); } if (this.el) { this.el.v.className = 'vs'; this.el.v.innerHTML = ''; this.el.e.classList.remove('jetzt', 'turbo'); this.el.hb.classList.remove('jetzt'); this.el.no.classList.remove('jetzt'); } g.sim.nosOn = false; g.cam.shake = 0; g.cam.C = 0; BAUM?.([0, 0, 0, 0, 0, 0], [0, 0, 0, 0, 0, 0]); g.sim.set(g.spec, g.car); }
}
const NULL = { steer: 0, thr: 0, brk: 0, hb: false, nos: false };

// ---- Seite in der Karriere und Karten ----
const nf = n => Math.round(n).toLocaleString('de-DE');
export function dragSeite(U, liste) {
  const g = U.g, s = g.save, L = EVENTS.filter(e => e.drag), d = U.dd ??= 402, wer = Object.keys(WHO).filter(w => FIG[w] !== undefined && CHAPTERS.some(c => c.boss.who === w) && g.meet.beaten(w));
  return `<div class="panel w">${U.hd('Karriere')}<div class="chs">${liste}<div class="bd"><div class="lv"><div><h3>Drag Race</h3><p class="lead">Zwei Autos, eine Gerade, eine Ampel. Reifen aufwärmen, die Drehzahl im grünen Bereich halten, denn bei Grün fährt das Auto von selbst los, und jeden Gang im richtigen Moment schalten. Perfekte Gänge laden den Schub, und wann du ihn zündest, entscheidest du. Das Auto hält die Spur von allein.</p><p class="lead">${DISTS.map(x => `<span style="white-space:nowrap">${dn(x)}: <b>${s.drag[x] ? sek(s.drag[x].et) + ' s' : 'noch keine Zeit'}</b></span>`).join(' &ensp; ')}</p><button class="btn s" style="margin-top:12px" data-a="strip">Zum Dragstrip reisen</button></div></div><div class="lab">Ausscheidungen<em>Drei Läufe, wer verliert, ist raus</em></div><div class="evs">${L.map(e => U.evKnopf(e)).join('')}</div><div class="lab">Freies Rennen<em>Ein Lauf, so oft du willst</em></div><div class="opts dd">${DISTS.map(x => `<button class="${x === d ? 'on' : ''}" data-a="dd:${x}">${dn(x)}<small>${x} Meter</small></button>`).join('')}</div><div class="dq"><button data-a="dq:"><i class="fc">?</i><b>Irgendwer</b><small>Ein Fremder mit ähnlichem Auto</small></button>${wer.map(w => `<button data-a="dq:${w}"><img class="fc" src="img/${w}_g.webp" alt="" style="--c:${WHO[w].c}"><b>${WHO[w].n}</b><small>${byId[CHAPTERS.find(c => c.boss.who === w).boss.car].n}</small></button>`).join('')}</div>${wer.length < 10 ? '<p class="lead">Wen du in der Karriere besiegt hast, der tritt auch hier gegen dich an.</p>' : ''}</div></div></div>`;
}
export const freiesRennen = (g, w, dist) => ({ ch: Math.min(6, g.chapter()), id: 'dragfrei', type: 'drag', n: 'Freies Drag Race', drag: 1, frei: 1, dist, vs: [w || undefined], tod: g.save.tod, d: '' });
export const preis = (g, st) => st ? Math.round(PAY[Math.min(6, g.chapter())] * .26 / 50) * 50 : 0;
export function slipKarte(U) { const d = U.g.ev.drag; return `<div class="card" style="--c:#ffe14a"><h2>Lauf ${d.nr + 1} gewonnen</h2>${d.zettel}<div class="row"><button class="btn" data-a="dweiter">Nächster Gegner</button><button class="btn n" data-a="quit">Aufhören</button></div></div>`; }
export const steuerung = T => T ? 'Links ist das Gas, von der Ampel bis ins Ziel. Bei Grün fährt das Auto von selbst los, dann muss die Drehzahl im grünen Bereich liegen. Rechts schaltest du, darüber oder daneben liegt der Schub.' : 'W ist das Gas. Bei Grün fährt das Auto von selbst los, dann muss die Drehzahl im grünen Bereich liegen. Leertaste schaltet, Umschalt zündet den Schub.';

// ---- Dragstrip in der Welt ----
let BAUM = null;
const V3 = THREE.Vector3, TM = (x, y, z, ry = 0, sx = 1, sy = sx, sz = sx) => new THREE.Matrix4().compose(new V3(x, y, z), new THREE.Quaternion().setFromAxisAngle(new V3(0, 1, 0), ry), new V3(sx, sy, sz)), std = o => new THREE.MeshStandardMaterial({ roughness: .7, ...o });
export function strip(W, M, banner) {
  const r = M.road('Dragstrip'), y = r.y, box = () => new THREE.BoxGeometry(1, 1, 1), at = (s, l) => M.at(r, s, l), B = [], st = [], cr = [], R = rng(52), col = a => new THREE.Color(a), rand = r.hw + 2.2;
  // Betonwände auf beiden Seiten, die Zufahrt bleibt frei
  for (let s = 34; s < r.len - 4; s += 4) for (const k of [-1, 1]) { const p = at(s, k * rand); B.push([TM(p.x, y + .5, p.z, p.yaw, .45, 1.05, 3.92), col((s - 34) / 4 % 6 < 1 ? 0xd8331c : 0xb9b9b4)]); }
  for (const k of [-1, 1]) { const p = at((30 + r.len) / 2, k * rand); M.addBox(p.x, p.z, (r.len - 32) / 2, .25, 1.4); } { const p = at(r.len + 1, 0); for (let i = -2; i <= 2; i++) B.push([TM(p.x, y + .5, p.z + i * 4.2, 0, 1.4, 1.05, 4), col(i % 2 ? 0xd8331c : 0xe8e8e4)]); M.addBox(p.x, p.z, .7, rand, 1.4); }
  W.grouped(box(), std({ color: 0xffffff, roughness: .85 }), B, 1500);
  // Tribünen mit Publikum entlang der ersten 200 Meter
  for (const [s, k, w] of [[76, 1, 84], [172, 1, 84], [76, -1, 84], [172, -1, 84]]) {
    const o = at(s, k * (rand + 6)), n = k; for (let i = 0; i < 7; i++) st.push([TM(o.x, y + .5 + i * .75, o.z + n * i * 1.5, 0, w, 1.5, 1.5), col(i % 2 ? 0x3b3f46 : 0xb5281a)]); st.push([TM(o.x, y + 11.5, o.z + n * 6.4, 0, w, .4, 14), col(0xeeeeee)]); for (let i = -2; i <= 2; i++) st.push([TM(o.x + i * w * .22, y + 5.4, o.z + n * 12, 0, .8, 12.4, .8), col(0x777777)]);
    for (let i = 0; i < 300; i++) { const q = R() * 7 | 0; cr.push([TM(o.x + (R() - .5) * w * .96, y + 1.65 + q * .75, o.z + n * q * 1.5, R(), .42, .8, .35), new THREE.Color().setHSL(R(), .6, .25 + R() * .4)]); } M.addBox(o.x, o.z + n * 5.6, w / 2, 7.2, 40);
  }
  W.grouped(box(), std({ color: 0xffffff }), st, 1600); W.grouped(box(), std({ color: 0xffffff }), cr, 650, false);
  for (let s = 24; s < 480; s += 76) for (const k of [-1, 1]) { const p = at(s, k * (rand + 2.4)); W.lamps.push([p.x, y, p.z, 0, 2]); M.addCircle(p.x, p.z, .35); }
  for (const d of DISTS) { const p = at(START + d, 0); banner(W, M, r, { ...p, y }, `ZIEL · ${dn(d).toLocaleUpperCase('de')} · ${d} M`, '#e8331c'); }
  // Ampelbaum zwischen den Spuren
  const p = at(PIN, 0), T = [[TM(p.x, y + 1.35, p.z, p.yaw, .16, 2.7, .16), col(0x222222)], [TM(p.x, y + .12, p.z, p.yaw, .9, .24, .9), col(0xe8b400)]], H = [2.75, 2.42, 2.12, 1.82, 1.5, 1.2], L = []; for (const k of [-1, 1]) { T.push([TM(p.x, y + 1.95, p.z + k * .34, p.yaw, .46, 2.02, .16), col(0x141416)]); H.forEach(h => L.push([k, h])); }
  W.grouped(box(), std({ color: 0xffffff, roughness: .5 }), T, 500); M.addCircle(p.x, p.z, .45);
  const g = new THREE.CylinderGeometry(1, 1, .12, 20).rotateX(Math.PI / 2), m = new THREE.InstancedMesh(g, new THREE.MeshBasicMaterial({ color: 0xffffff }), 12), dunkel = [0x2a2418, 0x33240a, 0x33240a, 0x33240a, 0x0a2a12, 0x330a08], hell = [[3, 2.8, 2.2], [5, 2.6, .2], [5, 2.6, .2], [5, 2.6, .2], [.3, 5, .9], [6, .3, .2]], c = new THREE.Color();
  L.forEach(([k, h], i) => m.setMatrixAt(i, TM(p.x - p.tx * .1, y + h, p.z + k * .34, p.yaw, .14))); m.computeBoundingSphere(); W.add(m, 600);
  BAUM = (li, re) => { L.forEach(([k], i) => { const j = i % 6; (k > 0 ? li : re)[j] ? c.setRGB(...hell[j]) : c.setHex(dunkel[j]); m.setColorAt(i, c); }); m.instanceColor.needsUpdate = true; }; BAUM([0, 0, 0, 0, 0, 0], [0, 0, 0, 0, 0, 0]);
}
// Säule vor dem Strip in der offenen Welt
export const dragMark = g => { const p = g.map.at(g.map.road('Dragstrip'), 12); return { x: p.x, z: p.z, n: 'Dragstrip', ico: 'D', col: '#ffe14a', lab: 'Drag Race fahren', sub: 'Viertelmeile, Achtelmeile und halbe Meile', go: () => { g.toMenu('home'); g.ui.a_dragm(); } }; };
