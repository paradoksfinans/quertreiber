// Drag Race: zwei Autos, eine gerade Strecke, ein Ampelbaum. Reifen warmfahren, Drehzahl halten, bei Grün los, im grünen Bereich schalten.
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
const $ = s => document.querySelector(s), clamp = (x, a, b) => x < a ? a : x > b ? b : x, wrap = a => { while (a > Math.PI) a -= 6.28319; while (a < -Math.PI) a += 6.28319; return a; };
export const DISTS = [201, 402, 804];
export const dn = d => ({ 201: 'Achtelmeile', 402: 'Viertelmeile', 804: 'Halbe Meile' })[d] || d + ' Meter';
export const START = 40;                        // Startlinie, Meter ab Straßenanfang
const BOX = 25, LANE = 3, PIN = START + 7;    // Platz zum Warmfahren, Spurmitte, Ampelbaum
// Stellschrauben. grip = Haftung der Bahn, heat = Sekunden bis zum warmen Reifen, dreh = grüner Bereich beim Start (Mitte je Antrieb, halbe Breite)
export const D = { grip: 1.28, heat: 2.4, dreh: { AWD: .74, RWD: .62, FWD: .56 }, breit: .075, takt: .5, schalt: [.74, .8, .85, .86, .87], oben: .99, rest: .1, jeLevel: .013, jeLauf: .03, reakt: .3 };
// Zuschlag je Figur beim freien Rennen: kleiner = schneller
const FIG = { gokhan: -.012, selcuk: -.004, selim: -.006, serdar: 0, kerim: .008, samed: .018, tarik: .022, metehan: .03, mertkaan: .042, emre: .055 };
const SAGT = {
  emre: ['Viertel Meile, eine Ampel, keine Kurve. Da kannst nicht mal du dich verfahren.', 'Die Ampel war kaputt! Bei mir war länger Gelb!', 'Zack! Wer parkt jetzt um, hä?'],
  mertkaan: ['Kamera läuft! Bitte einmal freundlich qualmen.', 'Okay, das schneide ich so, dass es knapp aussieht.', 'Danke fürs Mitmachen! Du bist in der Zeitlupe richtig gut zu sehen.'],
  metehan: ['Deine Reaktionszeit liegt im Schnitt bei 0,31 Sekunden. Meine nicht.', 'Interessant. Ich muss den Luftdruck neu berechnen.', 'Zwei Hundertstel über der Prognose. Ich bin fast unzufrieden.'],
  tarik: ['Zwei Tonnen Leder gegen dich. Halt dich fest, der Fahrtwind kommt von mir.', 'Ich hatte die Sitzmassage noch an. Das zählt nicht.', 'Und dabei war mir nicht mal kalt.'],
  samed: ['Hör nicht auf den Motor. Hör auf die Ampel.', 'Ruhig geblieben. Schön.', 'Du warst laut im Kopf. Das hört man.'],
  kerim: ['Geradeaus. Kann ich.', 'Hm. Sauber geschaltet.', 'Hm.'],
  serdar: ['Volles Drehmoment ab der ersten Umdrehung. Mal sehen, was du daraus machst.', 'Der Start war besser als meiner. Das passiert mir selten.', 'Am Start verloren, nicht oben raus. Üb die Drehzahl.'],
  selcuk: ['Hier hilft dir kein Winkel. Nur ein ruhiger Fuß und ein sauberer Gang.', 'Genau so. Und das ganz ohne quer.', 'Du hast zu früh geschaut und zu spät reagiert. Noch mal.'],
  gokhan: ['Ich hab die Übersetzung heute Morgen geändert. Rate mal, für welche Strecke.', 'Was hast du in den Tank getan? Zeig mir sofort deinen Tank!', 'Hahaha! Hörst du das? Das ist gute Arbeit!'],
  selim: ['Der Wagen macht das von allein. Steht so im Prospekt.', 'Falls du verkaufen willst: Der Preis ist gerade gestiegen.', 'Siehst du, und genau dieses Modell hätte ich nicht im Angebot.'],
};
const NAMEN = ['Lenny', 'Jordan', 'Kim', 'Aras', 'Toni', 'Robin', 'Yuna', 'Sascha', 'Milo', 'Devrim', 'Alexis', 'Nika'], FARB = [0xd8d8d6, 0x8f1d1d, 0x1d4e89, 0x2f7d4f, 0xe09f1f, 0x5b3b8c, 0x222428];
const sek = (t, n = 3) => t === undefined ? '–' : t.toFixed(n).replace('.', ',');
export const laeufe = e => e.vs?.length || 3;

// Reine Fahrzeit auf ebener Bahn ab dem Losfahren, zum Abstimmen der Gegner
function fahrzeit(st, spec, dist, grip, kick, shift) {
  const s = new CarSim(spec, {}), g = { h: 0, gx: 0, gz: 0, grip }, i = { steer: 0, thr: 1, brk: 0, hb: false, nos: false }; s.st = { ...st, shift }; lang(s); s.help = 2; s.place(0, 0, 0); s.vz = s.ws = kick; let t = 0;
  while (s.z < dist && t < 60) { s.step(1 / 60, i, () => g); t += 1 / 60; } return t - (s.z - dist) / Math.max(5, s.speed);
}
// Längere Gänge als auf der Straße, sonst müsste man bei starken Autos alle halbe Sekunde schalten
const gang1 = 22, lang = s => { s.gearTop = g => gang1 * Math.pow(s.st.vmax / gang1, (g - 1) / 5); return s; };
const KICK = { perfekt: 1.9, gut: 1.1, schlecht: .4 };

export class Drag {
  static async start(g, e) {
    g.endEvent(); g.ui.callEnd(); g.ui.fade(1); await new Promise(r => setTimeout(r, 260)); g.ui.close();
    const r = new Route(g.map, e), ev = g.ev = { e, route: r, goal: [1, 2, 3], score: 0, time: 0, cd: 0, cn: 9, t: { i: 0, s: 0, d: 0 }, pos: 1, left: 0 }, d = ev.drag = new Drag(g, ev);
    const k = d.punkt(BOX, -LANE); g.toWorld(k.x, k.z, k.yaw); g.traffic.only = null; g.traffic.update(0, g.sim, false); g.traffic.cold = 1; g.miss.beacon.visible = g.miss.root.visible = false; g.nav.hide(); g.snapEnv = 1; g.cam.ox = 0; g.ui.evStart(ev); d.hud(1); await d.lauf(0); g.ui.fade(0);
  }
  constructor(g, ev) { this.g = g; this.ev = ev; this.r = g.map.road('Dragstrip'); this.dist = ev.e.dist || 402; this.siege = 0; this.phase = 'laden'; this.t = 0; this.n = laeufe(ev.e); const p = g.map.at(this.r, 0); this.o = p; }
  punkt(s, lat) { return this.g.map.at(this.r, s, lat); }
  strecke(S) { return (S.x - this.o.x) * this.o.tx + (S.z - this.o.z) * this.o.tz; }
  // ---- Gegner und Aufstellung ----
  async lauf(nr) {
    const g = this.g, e = this.ev.e; this.nr = nr; for (const a of g.ai) { g.gfx.scene.remove(a.model); a.model.dispose(); } g.ai = [];
    const w = e.vs?.[nr], b = w && CHAPTERS.find(c => c.boss.who === w).boss, R = Math.random, my = carStats(g.spec, g.car), lvl = dif(e) ?? 4; if (b?.car === 'tiger') await Promise.race([loadOwn('tiger'), new Promise(r => setTimeout(r, 6000))]); if (g.ev !== this.ev) return;
    const pool = CARS.filter(c => !c.only && c.id !== g.car.id && Math.abs(c.hp / c.kg - my.hp / my.kg) < .12), spec = b ? byId[b.car] : (pool.length ? pool : CARS.filter(c => !c.only))[R() * (pool.length || 30) | 0], up = b ? Math.min(3, b.up || Math.floor(lvl)) : 0, tune = { upg: b ? Object.fromEntries('eng tur gea dif tyr sus wgt'.split(' ').map(k => [k, up])) : {} };
    const vis = { ...stockVis(spec), ...(b ? { plate: b.n.toLocaleUpperCase('tr'), ...g.bossVis(b) } : { color: FARB[R() * 7 | 0], plate: 'RIVALE', kit: R() < .4 ? 1 : 0, lip: 2 }) }, sim = new CarSim(spec, tune), model = new CarModel(spec, vis, 1); sim.help = 2; g.gfx.scene.add(model);
    this.w = w; this.name = b ? b.n : NAMEN[R() * NAMEN.length | 0]; this.a = { sim, model, n: this.name, w, t: { i: 0, s: 0 }, in: { steer: 0, thr: 0, brk: 0 }, lat: 0 }; g.ai.push(this.a);
    // Kraft des Gegners so wählen, dass seine Fahrzeit zum eigenen Auto passt. Wer deutlich stärker getunt ist, gewinnt trotzdem leichter
    const haft = D.grip * (1 - (e.wet || 0) * .1), ideal = fahrzeit(my, g.spec, this.dist, haft * 1.04, KICK.perfekt, .05), mehr = e.frei ? (w ? FIG[w] : .03) + .012 : D.rest - lvl * D.jeLevel - nr * D.jeLauf + Math.max(0, .07 - lvl * .03) + (w ? FIG[w] * .3 : 0), ziel = ideal * (1 + mehr - (e.hart || 0)), st0 = { ...sim.st }, mit = x => ({ ...st0, P: st0.P * x, muF: st0.muF * Math.sqrt(x), muR: st0.muR * Math.sqrt(x), vmax: st0.vmax * x ** .25 });
    let lo = Math.log(.55), hi = Math.log(1.75); for (let i = 0; i < 11; i++) { const m = (lo + hi) / 2; if (fahrzeit(mit(Math.exp(m)), spec, this.dist, haft, KICK.gut, st0.shift) > ziel) lo = m; else hi = m; } sim.st = mit(Math.exp((lo + hi) / 2)); lang(sim); this.plan = { ideal, ziel };
    this.rt = clamp(D.reakt - lvl * .02 + (R() - .5) * .1, .12, .45); this.bahn = nr % 2 ? 1 : -1; this.du = {}; this.er = {}; this.heat = 0; this.rev = .13; this.foul = 0; this.boost = 0; this.start = null; this.modus('warm'); this.an = [0, 0, 0, 0, 0, 0];
    g.sim.set(g.spec, g.car); lang(g.sim); g.nosFill(); this.pin(g.sim, BOX, this.bahn * LANE); this.pin(sim, BOX, -this.bahn * LANE); g.sim.gear = sim.gear = 1; g.resetDrift(); g.cam.yaw = this.o.yaw; g.cam.C = 0; if (w && SAGT[w]) g.ui.call(w, SAGT[w][0]); this.licht();
  }
  modus(p) { this.phase = p; this.t = 0; }
  pin(S, s, lat) { const p = this.punkt(s, lat); S.x = p.x; S.z = p.z; S.yaw = p.yaw; S.vx = S.vz = S.r = 0; S.u = S.speed = 0; S.steer = 0; S.air = false; S.vy = 0; S.y = this.g.map.ground(p.x, p.z).h; }
  // ---- Eingabe: aus Gas und Schaltknopf wird das, was die Fahrphysik braucht ----
  eingabe(dt, inp) {
    const g = this.g, S = g.sim, k = inp.hb && !this.hb0; this.hb0 = inp.hb; S.auto = false; S.help = this.start === 'durch' && this.seit < 1 ? 0 : 2; this.gas = g.touch && g.save.opt.autogas && this.phase !== 'lauf' ? g.tin.thr : inp.thr; if (k) this.tipp();
    const steer = this.lenk(S, this.bahn * LANE); if (this.phase === 'lauf' && this.start && !this.du.fin) return { steer, thr: inp.thr * (this.start === 'ab' && this.seit < .8 ? .4 : 1), brk: inp.brk, hb: false, nos: inp.nos }; if (this.start) return { steer, thr: 0, brk: this.t > .3 || this.du.fin ? .6 : 0, hb: false, nos: false };
    return NULL;
  }
  lenk(S, lat) { const p = this.punkt(this.strecke(S) + 14 + S.speed * .6, lat), e = wrap(Math.atan2(p.x - S.x, p.z - S.z) - S.yaw); return clamp(e * 2.6 - S.r * .12, -1, 1); }
  boden(x, z) { const o = this.g.map.ground(x, z); o.grip *= D.grip * (.95 + .09 * clamp(this.heat / .7, 0, 1) - clamp((this.heat - 1.1) * .4, 0, .1)) * (this.start === 'durch' && this.seit < 1 ? .74 : this.start === 'perfekt' && this.seit < 2 ? 1.04 : 1); return o; }
  // Der eine Knopf: Warmfahren beenden, einkuppeln, schalten
  tipp() {
    const S = this.g.sim, U = this.g.ui; if (this.phase === 'warm') { if (this.t > .6) this.modus('rollen'); return; }
    if (this.phase === 'baum' && this.t > this.w0) { this.foul = 1; this.du.rt = this.t - this.gruen; this.g.snd.tone(150, .6, .2, 'sawtooth'); U.flash('Rot! Zu früh losgefahren', 2); this.modus('lauf'); this.zeit = this.du.rt; this.licht(); return; }
    if (this.phase !== 'lauf' || this.foul || this.du.fin) return;
    if (!this.start) return this.los(); if (S.gear >= 6 || S.shiftT > 0) return;
    const r = S.rpm, lo = D.schalt[S.gear - 1], q = r > D.oben ? 'spät' : r >= lo ? 'perfekt' : r >= lo - .13 ? 'gut' : 'früh'; this.gang(q);
  }
  gang(q) { const S = this.g.sim, U = this.g.ui; S.gear++; S.shifted = 1; S.shiftT = { perfekt: .05, gut: S.st.shift, früh: S.st.shift * 1.7, spät: S.st.shift * 1.3 }[q]; if (q === 'perfekt') { this.boost = .7; this.sauber = (this.sauber || 0) + 1; this.g.snd.tone(988, .08, .06, 'sine'); } U.flash({ perfekt: 'Perfekt geschaltet', gut: 'Etwas früh', früh: 'Viel zu früh', spät: 'Zu spät geschaltet' }[q], q === 'perfekt' ? 1 : q === 'gut' ? 0 : 2); }
  fenster() { const S = this.g.sim, m = D.dreh[S.st.awd ? 'AWD' : S.st.fwd ? 'FWD' : 'RWD'], b = D.breit + (this.g.car.upg.dif || 0) * .008; return [m - b, m + b]; }
  los() {
    const S = this.g.sim, [a, b] = this.fenster(), r = this.rev, q = this.start = r >= a && r <= b ? 'perfekt' : r < a - .12 ? 'ab' : r > b + .12 ? 'durch' : 'gut', k = KICK[q] ?? KICK.schlecht; this.seit = 0; this.du.rt = this.zeit; S.vx = this.o.tx * k; S.vz = this.o.tz * k; S.ws = q === 'durch' ? 11 : k; S.gear = 1; S.shiftT = 0;
    this.g.ui.flash({ perfekt: 'Perfekter Start', gut: 'Guter Start', ab: 'Zu wenig Drehzahl', durch: 'Räder drehen durch' }[q] + ` · ${sek(this.zeit)} s`, q === 'perfekt' ? 1 : q === 'gut' ? 0 : 2);
  }
  // ---- Gegner ----
  gegner(a, dt) {
    const s = a.sim, i = a.in, fahr = this.faehrt; i.nos = false; i.hb = false; i.steer = fahr ? this.lenk(s, -this.bahn * LANE) : 0; i.thr = fahr && !this.er.fin ? 1 : 0; i.brk = this.er.fin ? .6 : 0; const gr = (x, z) => { const o = this.g.map.ground(x, z); o.grip *= D.grip; return o; }; s.step(dt, i, gr);
  }
  // ---- Ablauf ----
  schritt(dt) {
    const g = this.g, ev = this.ev, S = g.sim, A = this.a, s = A?.sim, P = this.phase; if (P === 'laden' || !s) return; this.t += dt; const lat = this.bahn * LANE;
    if (P === 'warm') {
      const an = this.gas > .5; this.heat = clamp(this.heat + (an ? dt / D.heat : -dt * .04), 0, 1.4); this.rev += clamp((an ? .85 : .13) - this.rev, -dt * 1.5, dt * 2); this.dreh(S, BOX, lat, an ? 19 : 0); const er = this.t > .4 && this.t < 2.9; this.dreh(s, BOX, -lat, er ? 18 : 0); A.in.thr = er ? 1 : 0; g.cam.ox = .7 * -this.bahn; g.cam.oy = .02; g.cam.idle = 0;
      if (this.heat >= .7 && !an || this.heat >= 1.3 || this.t > 9) this.modus('rollen');
    } else if (P === 'rollen') {
      const k = clamp(this.t / 1.7, 0, 1), q = BOX + (START - 2.2 - BOX) * k * k * (3 - 2 * k), v = 6 * k * (1 - k) * (START - 2.2 - BOX) / 1.7; for (const [o, l] of [[S, lat], [s, -lat]]) { this.pin(o, q, l); o.ws = v; o.slipR = 0; o.speed = v; } this.rev = Math.max(.13, this.rev - dt); if (this.t > 1.9) { this.modus('baum'); this.w0 = 1 + Math.random() * .9; this.gruen = this.w0 + D.takt * 3; g.snd.tone(660, .08, .08, 'sine'); }
    } else if (P === 'baum') {
      this.halten(S, lat, s, dt); const n = Math.floor((this.t - this.w0) / D.takt); if (n !== this.nn && n >= 0 && n < 3) g.snd.count(false); this.nn = n; if (this.t >= this.gruen) { this.modus('lauf'); this.zeit = 0; g.snd.count(true); }
    } else if (P === 'lauf') {
      this.zeit += dt; this.seit = (this.seit || 0) + dt; ev.time = Math.max(0, this.zeit); if (!this.start) this.halten(S, lat, null, dt); if (!this.faehrt) { this.pin(s, START - 2.2, -lat); s.ws = 0; if (this.zeit >= this.rt) { this.faehrt = 1; this.er.rt = this.rt; s.vx = this.o.tx * KICK.gut; s.vz = this.o.tz * KICK.gut; s.ws = KICK.gut; s.gear = 1; } }
      if (this.start && !this.du.fin) { S.st.P0 ??= S.st.P; this.boost = Math.max(0, this.boost - dt); if (S.rpm > 1) this.oben = (this.oben || 0) + dt; else this.oben = 0; if (this.oben > .9 && S.gear < 6) { this.oben = 0; this.gang('spät'); } }
      this.messen(this.du, S, dt); this.messen(this.er, s, dt); ev.gapS = this.strecke(S) - this.strecke(s);
      if (this.du.fin && !this.du.ton) { this.du.ton = 1; g.snd.tone(880, .5, .14, 'square'); g.ui.count('ZIEL'); }
      if (this.du.fin && (this.er.fin || this.zeit > this.du.fin + 3.5) || this.foul && this.t > 2.3 || this.er.fin && this.zeit > this.er.fin + 9) { this.modus('ziel'); this.sieg = !this.foul && !!this.du.fin && !(this.er.fin < this.du.fin); }
    } else if (P === 'ziel') { if (this.foul) this.halten(S, lat, null, dt); if (this.t > 1.5) this.ende(); } else if (P === 'warte') { if (this.t > .1) this.karte(); }
    ev.t.i = clamp(Math.round(this.strecke(S) / ev.route.ds), 0, ev.route.n - 1); ev.prog = clamp((this.strecke(S) - START + 2.2) / this.dist, 0, 1); ev.pos = ev.gapS < 0 ? 2 : 1; S.st.P0 ??= S.st.P; if (this.boost > 0) S.st.P = S.st.P0 * 1.09; this.licht(); this.hud();
  }
  dreh(S, s, lat, ws) { this.pin(S, s, lat); S.ws = ws; S.slipR = ws * .62; if (S === this.g.sim) { S.rpm = this.rev; S.thr = this.gas; } }
  halten(S, lat, s, dt) {                       // an der Startlinie: Kupplung getreten, der Motor dreht frei
    const an = this.gas > .3; this.rev += an ? dt * .8 * this.gas : -dt * .55; if (this.rev > .985) this.rev = .9; this.rev = clamp(this.rev, .13, 1); this.pin(S, START - 2.2, lat); S.ws = S.slipR = 0; S.rpm = this.rev; S.thr = this.gas; S.gear = 1; if (s) { this.pin(s, START - 2.2, -lat); s.ws = s.slipR = 0; }
  }
  messen(m, S, dt) { if (m.rt === undefined || m.fin || this.foul && m === this.du) return; const w = this.strecke(S) - START + 2.2, v = S.speed, t = this.zeit - m.rt, zu = x => t - Math.max(0, (w - x) / Math.max(4, v)); if (m.t18 === undefined && w >= 18.3) m.t18 = zu(18.3); if (m.t100 === undefined && v >= 27.78) m.t100 = t; if (this.dist > 201 && m.t201 === undefined && w >= 201) m.t201 = zu(201); if (w >= this.dist) { m.et = zu(this.dist); m.fin = m.et + m.rt; m.v = Math.round(v * 3.6); } }
  ende() {
    const g = this.g, du = this.du; this.faehrt = 0; if (this.sieg) this.siege++; const rec = g.save.drag[this.dist], neu = du.et && !this.foul && (!rec || du.et < rec.et); if (neu) g.save.drag[this.dist] = { et: Math.round(du.et * 1000) / 1000, v: du.v, car: g.spec.id }; this.neu = neu && !!rec; this.zettel = this.tafel(); this.ev.wins = this.siege; this.ev.last = this.sieg;
    if (this.sieg && this.nr < this.n - 1) { this.modus('warte'); this.karte(); return; } this.modus('fertig'); this.ev.slip = this.zettel; this.ev.final = this.siege === this.n ? 1 : 2; this.ev.score = this.siege; g.finish();
  }
  karte() { const g = this.g; this.t = 0; g.mode = 'pause'; document.body.dataset.mode = 'pause'; g.ui.page('slip'); }
  async weiter() { const g = this.g; g.ui.callEnd(); g.ui.fade(1); await new Promise(r => setTimeout(r, 260)); if (g.ev !== this.ev) return; this.phase = 'laden'; await this.lauf(this.nr + 1); g.mode = 'drive'; document.body.dataset.mode = 'drive'; g.ui.close(); g.keys = {}; g.last = performance.now(); g.ui.fade(0); }
  tafel() {
    const a = this.du, b = this.er, z = (n, x, y, k) => `<tr><th>${n}</th><td class="${k && x !== undefined && (y === undefined || x < y) ? 'b' : ''}">${k === 2 ? x ?? '–' : sek(x)}</td><td>${k === 2 ? y ?? '–' : sek(y)}</td></tr>`, diff = a.fin && b.fin ? Math.abs(a.fin - b.fin) : 0;
    return `<p class="lead"><b>${this.foul ? 'Frühstart: Du bist vor Grün losgefahren.' : this.sieg ? diff ? `Du warst ${sek(diff)} Sekunden vor ${this.name}.` : `${this.name} war noch unterwegs.` : diff ? `${this.name} war ${sek(diff)} Sekunden vor dir.` : `${this.name} war deutlich schneller.`}</b>${this.neu ? ' Neue Bestzeit!' : ''}</p><table class="slip"><tr><th></th><th>Du</th><th>${this.name}</th></tr>${z('Reaktion', a.rt, b.rt, 1)}${z('18 Meter', a.t18, b.t18, 1)}${z('0 auf 100', a.t100, b.t100, 1)}${this.dist > 201 ? z('201 Meter', a.t201, b.t201, 1) : ''}${z(this.dist + ' Meter', a.et, b.et, 1)}${`<tr><th>Tempo im Ziel</th><td>${a.v ? a.v + ' km/h' : '–'}</td><td>${b.v ? b.v + ' km/h' : '–'}</td></tr>`}</table>${this.w ? `<p class="say">${WHO[this.w].n}: „${SAGT[this.w][this.sieg ? 1 : 2]}“</p>` : ''}`;
  }
  // ---- Ampelbaum in der Welt: je Spur Vorstart, drei Gelb, Grün, Rot ----
  licht() {
    const P = this.phase, n = P === 'baum' ? Math.floor((this.t - this.w0) / D.takt) : -1, st = P === 'baum' || P === 'lauf', gr = P === 'lauf' && this.zeit >= 0 && this.t < 9, L = [st ? 1 : P === 'rollen' && this.t > 1.2 ? 1 : 0, n >= 0 ? 1 : 0, n >= 1 ? 1 : 0, n >= 2 ? 1 : 0, gr ? 1 : 0, 0], key = L.join('') + this.foul + this.bahn; if (key === this.lk) return; this.lk = key; this.an = L.slice(); if (this.foul) { this.an[4] = 0; this.an[5] = 1; }
    BAUM?.(this.bahn > 0 ? this.an : L, this.bahn > 0 ? L : this.an);
  }
  // ---- Anzeige ----
  hud(neu) {
    let e = $('#drag'); if (!e) { e = document.createElement('div'); e.id = 'drag'; e.innerHTML = '<div class="amp"><i></i><i></i><i></i><i></i><i></i><i></i></div><div class="rev"><u></u><s></s></div><b></b><div class="weg"><i></i><i></i></div>'; $('#hud').append(e); }
    if (neu) { document.body.classList.add('drag'); const b = $('[data-in=hb]'); this.hbT ??= b.innerHTML; b.innerHTML = 'Schalten'; this.el = { l: [...e.querySelectorAll('.amp i')], u: e.querySelector('.rev u'), s: e.querySelector('.rev s'), b: e.querySelector('b'), w: e.querySelectorAll('.weg i'), k: b }; return; }
    const E = this.el, S = this.g.sim, P = this.phase, T = this.g.touch, F = !!this.start; this.an.forEach((v, i) => { if (E.l[i].v !== v) { E.l[i].v = v; E.l[i].className = v ? 'on' : ''; } });
    const [a, b] = P === 'warm' ? [.7 / 1.3, 1.1 / 1.3] : F ? [D.schalt[S.gear - 1] ?? 2, D.oben] : this.fenster(), v = P === 'warm' ? this.heat / 1.3 : F ? S.rpm : this.rev, ok = v >= a && v <= b; E.u.style.left = a * 100 + '%'; E.u.style.width = Math.max(0, b - a) * 100 + '%'; E.u.style.opacity = a > 1 ? 0 : 1; E.s.style.width = clamp(v, 0, 1) * 100 + '%'; E.s.className = ok ? 'ok' : v > b ? 'zu' : ''; E.k.classList.toggle('jetzt', ok && P === 'lauf' && !this.du.fin && !this.foul);
    const kn = T ? '„Schalten“' : 'Leertaste', gas = T ? 'Gas' : 'W', t = P === 'warm' ? this.heat < .7 ? `Reifen aufwärmen: ${gas} halten` : 'Warm! Gas loslassen' : P === 'rollen' ? 'Vorrollen zur Startlinie' : P === 'baum' ? `Drehzahl halten, bei Grün ${kn}` : P === 'lauf' && this.foul ? 'Frühstart' : P === 'lauf' && !F ? `Los! ${kn}` : P === 'lauf' && !this.du.fin ? S.gear > 5 ? 'Letzter Gang, stehen lassen' : ok ? 'Jetzt schalten' : 'Im grünen Bereich schalten' : ''; if (E.t !== t) { E.t = t; E.b.textContent = t; }
    const w = o => clamp((this.strecke(o) - START + 2.2) / this.dist, 0, 1) * 100 + '%'; E.w[0].style.left = w(S); E.w[1].style.left = w(this.a.sim);
  }
  weg() { delete this.g.sim.gearTop; document.body.classList.remove('drag'); const b = $('[data-in=hb]'); if (this.hbT) b.innerHTML = this.hbT; b.classList.remove('jetzt'); BAUM?.([0, 0, 0, 0, 0, 0], [0, 0, 0, 0, 0, 0]); this.g.sim.set(this.g.spec, this.g.car); }
}
const NULL = { steer: 0, thr: 0, brk: 0, hb: false, nos: false };

// ---- Seite in der Karriere und Karten ----
const nf = n => Math.round(n).toLocaleString('de-DE');
export function dragSeite(U, liste) {
  const g = U.g, s = g.save, L = EVENTS.filter(e => e.drag), d = U.dd ??= 402, wer = Object.keys(WHO).filter(w => FIG[w] !== undefined && CHAPTERS.some(c => c.boss.who === w) && g.meet.beaten(w));
  return `<div class="panel w">${U.hd('Karriere')}<div class="chs">${liste}<div class="bd"><div class="lv"><div><h3>Drag Race</h3><p class="lead">Zwei Autos, eine Gerade, eine Ampel. Reifen aufwärmen, die Drehzahl im grünen Bereich halten, bei Grün losfahren und jeden Gang im richtigen Moment schalten. Das Auto hält die Spur von allein.</p><p class="lead">${DISTS.map(x => `<span style="white-space:nowrap">${dn(x)}: <b>${s.drag[x] ? sek(s.drag[x].et) + ' s' : 'noch keine Zeit'}</b></span>`).join(' &ensp; ')}</p><button class="btn s" style="margin-top:12px" data-a="strip">Zum Dragstrip reisen</button></div></div><div class="lab">Ausscheidungen<em>Drei Läufe, wer verliert, ist raus</em></div><div class="evs">${L.map(e => U.evKnopf(e)).join('')}</div><div class="lab">Freies Rennen<em>Ein Lauf, so oft du willst</em></div><div class="opts dd">${DISTS.map(x => `<button class="${x === d ? 'on' : ''}" data-a="dd:${x}">${dn(x)}<small>${x} Meter</small></button>`).join('')}</div><div class="dq"><button data-a="dq:"><i class="fc">?</i><b>Irgendwer</b><small>Ein Fremder mit ähnlichem Auto</small></button>${wer.map(w => `<button data-a="dq:${w}"><img class="fc" src="img/${w}_g.webp" alt="" style="--c:${WHO[w].c}"><b>${WHO[w].n}</b><small>${byId[CHAPTERS.find(c => c.boss.who === w).boss.car].n}</small></button>`).join('')}</div>${wer.length < 10 ? '<p class="lead">Wen du in der Karriere besiegt hast, der tritt auch hier gegen dich an.</p>' : ''}</div></div></div>`;
}
export const freiesRennen = (g, w, dist) => ({ ch: Math.min(6, g.chapter()), id: 'dragfrei', type: 'drag', n: 'Freies Drag Race', drag: 1, frei: 1, dist, vs: [w || undefined], tod: g.save.tod, d: '' });
export const preis = (g, st) => st ? Math.round(PAY[Math.min(6, g.chapter())] * .26 / 50) * 50 : 0;
export function slipKarte(U) { const d = U.g.ev.drag; return `<div class="card" style="--c:#ffe14a"><h2>Lauf ${d.nr + 1} gewonnen</h2>${d.zettel}<div class="row"><button class="btn" data-a="dweiter">Nächster Gegner</button><button class="btn n" data-a="quit">Aufhören</button></div></div>`; }
export const steuerung = T => T ? 'Gas hält die Drehzahl, „Schalten“ kuppelt bei Grün ein und legt danach jeden Gang ein.' : 'W hält die Drehzahl, die Leertaste kuppelt bei Grün ein und legt danach jeden Gang ein. Umschalt zündet das Lachgas.';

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
