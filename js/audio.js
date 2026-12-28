// Klang: Motor aus Aufnahmen (motoren.js, snd/), dazu Reifen, Turbo, Wind und Musik aus dem Browser.
// Bis die Aufnahme geladen ist oder wenn sie fehlt, springt eine künstliche Zündfolge ein.
import { MOTOR, EFFEKT } from './motoren.js';
import { Musik } from './musik.js';
const PAT = { 4: { n: 4, a: [1, .82, .95, .88] }, 5: { n: 5, a: [1, .7, .95, .75, .9] }, 6: { n: 6, a: [1, .93, .97, .94, .98, .92] }, 8: { n: 8, a: [1, .45, .95, .7, .4, 1, .55, .85], j: [0, .02, -.02, .03, 0, -.03, .02, 0] }, 12: { n: 12, a: Array(12).fill(.95) }, r: { n: 6, a: [1, .98, 1, .98, 1, .98], buzz: 1 }, b: { n: 4, a: [1, .5, .92, .42], j: [0, .06, 0, .06] } };
const SENDER = ['Nachtlinie FM', 'Kuhglocke 140', 'Regenradio'];
const TIEFER = .1;   // ganz oben klingt der Motor 10 % tiefer als die echte Drehzahl, angenehmer auf kleinen Lautsprechern
const PEGEL = 1.35;   // Lautstärke der Motoren gegenüber Reifen, Wind und Musik
export class Sound {
  constructor() { this.vol = .7; this.mus = .35; this.station = 0; this.mu = new Musik(this); }
  start() { this.anlassen(); if (this.c) this.mu.tippen(); }
  anlassen() {
    if (this.c) { this.c.resume(); return; } const C = window.AudioContext || window.webkitAudioContext; if (!C) return; const c = this.c = new C(); this.out = c.createDynamicsCompressor(); this.out.threshold.value = -14; this.out.connect(c.destination); this.fx = c.createGain(); this.fx.gain.value = this.vol; this.fx.connect(this.out); this.mg = c.createGain(); this.mg.gain.value = this.mus; this.mg.connect(this.out);
    const N = this.noise = c.createBuffer(1, c.sampleRate * 2, c.sampleRate), d = N.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    this.car = c.createGain(); this.car.gain.value = 0; this.car.connect(this.fx);
    const loop = (type, f, q) => { const s = c.createBufferSource(); s.buffer = N; s.loop = true; const b = c.createBiquadFilter(); b.type = type; b.frequency.value = f; b.Q.value = q; const g = c.createGain(); g.gain.value = 0; s.connect(b); b.connect(g); g.connect(this.car); s.start(); return { b, g }; };
    this.sk = loop('bandpass', 950, 5); this.sk2 = loop('bandpass', 1900, 7); this.wind = loop('lowpass', 500, .5); this.road = loop('lowpass', 180, .7); this.rain = loop('highpass', 2500, .3); this.tur = c.createOscillator(); this.tur.type = 'sine'; this.tg = c.createGain(); this.tg.gain.value = 0; this.tur.connect(this.tg); this.tg.connect(this.car); this.tur.start(); this.zisch = loop('bandpass', 4000, 9); if (this.want) this.engine(this.want); this.datei('effekte').then(b => this.fxb = b).catch(() => { }); this.next = c.currentTime + .1; this.step = 0;
  }
  // Datei einmal laden und entpacken. Die letzten vier Motoren bleiben im Speicher
  async datei(n) {
    const M = this.bufs ??= new Map(); if (M.has(n)) { const p = M.get(n); M.delete(n); M.set(n, p); return p; }
    const p = fetch(`snd/${n}.mp3`).then(r => { if (!r.ok) throw new Error(r.status); return r.arrayBuffer(); }).then(b => new Promise((ok, no) => this.c.decodeAudioData(b, ok, no)));
    M.set(n, p); p.catch(() => M.delete(n)); for (const k of M.keys()) { if (M.size < 6) break; if (k !== 'effekte') M.delete(k); } return p;
  }
  engine(id, probe) {
    if (!probe) this.eigen = id; this.want = id; if (!this.c || this.et === id) return; this.et = id; const m = this.mo = MOTOR[id] || MOTOR.hase; this.kunst(m);
    this.datei(m.f).then(B => { if (this.et === id) this.echt(m, B); }).catch(() => { if (this.et === id) this.et = null; });   // beim nächsten Aufruf neu versuchen
  }
  weg() { const c = this.c, t = c.currentTime; for (const l of this.loops || []) { l.g.gain.cancelScheduledValues(t); l.g.gain.setTargetAtTime(0, t, .04); l.s.stop(t + .3); } this.loops = []; }
  kette() { if (this.lp) return; const c = this.c, f = this.lp = c.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 900; f.Q.value = .5; const g = this.eg = c.createGain(); g.gain.value = .2; f.connect(g); g.connect(this.car); }
  schleife(B, rpm, von, len) { const c = this.c, s = c.createBufferSource(), g = c.createGain(); s.buffer = B; s.loop = true; if (len) { s.loopStart = von; s.loopEnd = von + len; } g.gain.value = 0; s.connect(g); g.connect(this.lp); s.start(0, von || 0); return { s, g, rpm }; }
  // Echte Aufnahme: mehrere Schleifen bei gemessener Drehzahl, dazwischen wird übergeblendet
  echt(m, B) { this.weg(); this.kette(); this.loops = m.l.map(([rpm, von, len]) => this.schleife(B, rpm, von, len)); this.roh = false; }
  kunst(m) {
    const c = this.c, sr = c.sampleRate, type = m.typ, p = PAT[type] || PAT[4], base = 20, cyc = 8, len = Math.round(sr / base * cyc), B = c.createBuffer(1, len, sr), d = B.getChannelData(0), per = len / cyc;   // 20 Arbeitstakte/s = 2400 U/min
    for (let k = 0; k < cyc; k++) for (let i = 0; i < p.n; i++) { const t0 = (k + (i + (p.j?.[i] || 0)) / p.n) * per, a = p.a[i] * (.92 + Math.random() * .16), f1 = p.buzz ? 320 : 130 + 12 * p.n, f2 = p.buzz ? 900 : 420, n = Math.min(len, sr * .045); for (let j = 0; j < n; j++) { const t = j / sr, e = Math.exp(-t * (p.buzz ? 150 : 95)), x = (t0 + j + len) % len | 0; d[x] += a * e * (Math.sin(6.283 * f1 * t) + .45 * Math.sin(6.283 * f2 * t + 1) * Math.exp(-t * 90) + (Math.random() - .5) * .35 * Math.exp(-t * 130)); } }
    let q = 0; for (let i = 0; i < len; i++) q += d[i] * d[i]; q = .1 / Math.sqrt(q / len); for (let i = 0; i < len; i++) d[i] = Math.tanh(d[i] * q * 1.4);
    this.weg(); this.kette(); this.loops = [this.schleife(B, 2400)]; this.roh = true;
  }
  // rpm im Spiel ist ein Anteil (0 bis 1,04) der Höchstdrehzahl; daraus wird hier die echte Drehzahl des Motors
  motor(o, S, t) {
    const m = this.mo, L = this.loops; if (!m || !L?.length) return; const last = o.cut ? 0 : o.thr; this.la = (this.la || 0) + (last - (this.la || 0)) * .25;
    const leer = Math.max(0, 1 - (o.rpm * m.max - m.leer) / 900), zit = Math.sin(t * 7.3) * .5 + Math.sin(t * 17.1 + 1) * .3 + Math.sin(t * 31.7) * .2, R = Math.max(m.leer, o.rpm * m.max * (1 - TIEFER * Math.min(1, o.rpm))) * (1 + zit * (.003 + .012 * leer)), x = Math.log(R);
    let i = 0; while (i < L.length - 1 && R > L[i + 1].rpm) i++;
    L.forEach((l, k) => {
      let g = 0; if (L.length === 1 || (k === 0 && R <= l.rpm) || (k === L.length - 1 && R >= l.rpm)) g = 1; else if (k === i || k === i + 1) { const a = Math.log(L[i].rpm), b = Math.log(L[i + 1].rpm), u = Math.min(1, Math.max(0, ((x - a) / (b - a) - .2) / .6)); g = k === i ? Math.cos(u * 1.5708) : Math.sin(u * 1.5708); }
      S(l.g.gain, g, .03); S(l.s.playbackRate, Math.min(4, Math.max(.25, R / l.rpm)), .022);
    });
    const A = this.la; S(this.lp.frequency, Math.min(this.c.sampleRate * .45, (this.roh ? 500 : 1500) + o.rpm * (this.roh ? 1800 : 4500) + A * (this.roh ? 1500 : 11000)), .04); S(this.eg.gain, (m.laut || 1) * PEGEL * (.42 + A * .42 + o.rpm * .22), .035);
  }
  // Kurzer Probelauf im Menü: Leerlauf, zwei Gasstöße, einmal ausdrehen
  probe(id) { this.start(); this.engine(id, true); this.pr = this.c ? { t: this.c.currentTime + .15, r: .13 } : null; }
  update(o) {
    if (!this.c) return; const t = this.c.currentTime; if (this.want && this.want !== this.et && t > (this.nv || 0)) { this.nv = t + 8; this.engine(this.want, true); } if (!o.on && this.pr) o = this.probelauf(t); else { this.pr = null; if (this.eigen && this.want !== this.eigen && (o.on || !this.car.gain.value || this.car.gain.value < .01)) this.engine(this.eigen); } const S = (p, v, k = .05) => p.setTargetAtTime(v, t, k); S(this.fx.gain, this.vol); S(this.mg.gain, this.mus); S(this.car.gain, o.on ? 1 : 0, .1); if (o.on) {
      this.motor(o, S, t); const sk = Math.min(1, Math.max(0, o.slip - 2) / 9) * (o.wet ? .35 : 1); S(this.sk.g.gain, sk * .34); S(this.sk2.g.gain, sk * sk * .16); S(this.sk.b.frequency, 720 + o.slip * 26 + Math.sin(t * 31) * 40); S(this.sk2.b.frequency, 1500 + o.slip * 40); S(this.wind.g.gain, Math.min(.22, (o.v / 80) ** 2 * .3) + (o.draft || 0) * .1); S(this.wind.b.frequency, 500 + (o.draft || 0) * 900, .15); S(this.road.g.gain, o.off ? Math.min(.6, o.v * .03) : Math.min(.12, o.v * .003)); S(this.rain.g.gain, (o.rain || 0) * .06, .4);
      this.sp = (this.sp || 0) + ((o.thr > .5 ? o.rpm : 0) - (this.sp || 0)) * .06; S(this.tur.frequency, 1800 + this.sp * 5200); const tu = o.turbo || this.mo?.turbo; S(this.tg.gain, tu ? this.sp * .0025 : 0); S(this.zisch.b.frequency, 1900 + this.sp * 3200); S(this.zisch.g.gain, tu ? this.sp * this.sp * .1 : 0); if (tu && this.lt > .6 && o.thr < .2 && this.sp > .35) this.blow(); this.lt = o.thr;
    } if (this.mus <= .01) this.mu.halt(); else if (this.mu.da) this.mu.takt(); else this.music();
  }
  probelauf(t) {
    const P = this.pr, a = t - P.t, thr = a > 1.1 && a < 1.45 || a > 2.1 && a < 2.5 || a > 3.4 && a < 5 ? 1 : 0; if (this.roh && a < 3 && !P.w) P.t = t; if (!this.roh) P.w = 1; if (a > 6.6) { this.pr = null; return { on: false }; }
    const dt = Math.min(.05, t - (P.v ?? t)); P.v = t; P.r = Math.min(1, Math.max(.13, P.r + (thr ? (a > 3 ? .75 : 1.5) : -.7 * P.r - .1) * dt)); return { on: true, rpm: P.r, thr, slip: 0, v: 0, turbo: 0 };
  }
  // Aufgenommene Einzelgeräusche: Fehlzündung, Ablassventil
  stueck(art, v) { const L = EFFEKT[art]; if (!this.fxb || !L) return false; const c = this.c, [von, len] = L[Math.random() * L.length | 0], s = c.createBufferSource(), g = c.createGain(); s.buffer = this.fxb; s.playbackRate.value = .92 + Math.random() * .16; g.gain.value = v; s.connect(g); g.connect(this.fx); s.start(0, von, len); return true; }
  burst(type, f, q, v, len, f2) { if (!this.c) return; const c = this.c, t = c.currentTime, s = c.createBufferSource(); s.buffer = this.noise; const b = c.createBiquadFilter(); b.type = type; b.frequency.setValueAtTime(f, t); if (f2) b.frequency.exponentialRampToValueAtTime(f2, t + len); b.Q.value = q; const g = c.createGain(); g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.001, t + len); s.connect(b); b.connect(g); g.connect(this.fx); s.start(t, Math.random()); s.stop(t + len); }
  blow() { this.sp = 0; if (!this.stueck('ventil', .3)) this.burst('bandpass', 3800, 1.5, .22, .35, 1400); } crash(v) { this.burst('lowpass', 900 + v * 80, 1, Math.min(.9, .15 + v * .06), .4, 120); this.burst('bandpass', 2600, 3, Math.min(.4, v * .03), .25); } pop() { if (this.c && !this.stueck('knall', .5)) this.burst('lowpass', 1400, 2, .4, .09, 200); }
  tone(f, len = .12, v = .12, type = 'triangle', to) { if (!this.c) return; const c = this.c, t = c.currentTime, o = c.createOscillator(), g = c.createGain(); o.type = type; o.frequency.setValueAtTime(f, t); if (to) o.frequency.exponentialRampToValueAtTime(to, t + len); g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.001, t + len); o.connect(g); g.connect(this.fx); o.start(t); o.stop(t + len); }
  // Drag Race: Donnerschlag beim Start, Herzschlag an der Ampel, Jubel der Tribünen
  boom() { this.tone(170, .5, .5, 'sine', 42); this.burst('lowpass', 900, .8, .5, .5, 70); } herz() { this.tone(112, .11, .4, 'sine', 58); setTimeout(() => this.tone(98, .13, .28, 'sine', 50), 140); } jubel(len = 2, v = .2) { this.burst('bandpass', 1050, .7, v, len, 760); this.burst('bandpass', 2300, 1.4, v * .4, len * .7, 1500); }
  click() { this.tone(520, .05, .06, 'square'); } cash() { this.tone(880, .1, .1); setTimeout(() => this.tone(1320, .18, .1), 80); } win() { [523, 659, 784, 1047].forEach((f, i) => setTimeout(() => this.tone(f, .35, .12), i * 110)); } count(go) { this.tone(go ? 1040 : 520, go ? .5 : .18, .16, 'square'); }
  // Nächster oder voriger Titel, ohne eigene Titel der nächste Sender. Gibt den Namen zurück
  wechsel(r = 1) { if (this.mu.da && this.mu.el) { this.mu.weiter(r); return this.mu.titel.n; } this.station = (this.station + r + 3) % 3; this.step = 0; return SENDER[this.station]; }
  get laeuft() { return this.mu.da && this.mu.titel ? this.mu.titel.n : this.mu.da ? '' : SENDER[this.station]; }
  music() {
    const c = this.c, ST = [{ n: 'Nachtlinie FM', bpm: 104, bass: [45, 45, 45, 45, 41, 41, 41, 41, 48, 48, 48, 48, 43, 43, 43, 43], ch: [[57, 60, 64], [53, 57, 60], [55, 60, 64], [55, 59, 62]], st: 0 }, { n: 'Kuhglocke 140', bpm: 140, bass: [38, 0, 38, 41, 38, 0, 36, 0, 38, 0, 38, 43, 41, 0, 36, 0], ch: [[50, 53, 57], [50, 53, 57], [48, 53, 57], [46, 50, 53]], st: 1 }, { n: 'Regenradio', bpm: 82, bass: [41, 0, 0, 41, 0, 0, 45, 0, 38, 0, 0, 38, 0, 0, 43, 0], ch: [[60, 64, 67, 71], [57, 60, 64, 69], [62, 65, 69, 72], [55, 59, 62, 65]], st: 2 }], s = ST[this.station % 3]; this.stName = s.n;
    const hz = m => 440 * 2 ** ((m - 69) / 12), sp = 60 / s.bpm / 4, note = (t, f, len, v, type, cut) => { const o = c.createOscillator(), g = c.createGain(), l = c.createBiquadFilter(); o.type = type; o.frequency.value = f; o.detune.value = Math.random() * 10 - 5; l.type = 'lowpass'; l.frequency.setValueAtTime(cut, t); l.frequency.exponentialRampToValueAtTime(cut * .35, t + len); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + .012); g.gain.exponentialRampToValueAtTime(.001, t + len); o.connect(l); l.connect(g); g.connect(this.mg); o.start(t); o.stop(t + len + .02); }, hit = (t, type, f, v, len) => { const n = c.createBufferSource(); n.buffer = this.noise; const b = c.createBiquadFilter(); b.type = type; b.frequency.value = f; const g = c.createGain(); g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.001, t + len); n.connect(b); b.connect(g); g.connect(this.mg); n.start(t, Math.random()); n.stop(t + len); }, kick = t => { const o = c.createOscillator(), g = c.createGain(); o.frequency.setValueAtTime(150, t); o.frequency.exponentialRampToValueAtTime(42, t + .13); g.gain.setValueAtTime(.8, t); g.gain.exponentialRampToValueAtTime(.001, t + .28); o.connect(g); g.connect(this.mg); o.start(t); o.stop(t + .3); };
    if (this.next < c.currentTime - .5) this.next = c.currentTime + .05;
    while (this.next < c.currentTime + .22) { const t = this.next + (s.st === 2 && this.step % 2 ? sp * .18 : 0), i = this.step % 16, bar = (this.step >> 4) % 4, big = (this.step >> 6) % 4, C = s.ch[bar]; if (s.st === 0) { if (i % 4 === 0) kick(t); if (i % 8 === 4) hit(t, 'highpass', 1500, .3, .18); if (i % 2) hit(t, 'highpass', 7000, .09, .05); const b = [45, 41, 48, 43][bar]; note(t, hz(b - (i % 4 === 2 ? 0 : 12)), sp * .9, .3, 'sawtooth', 700); if (i === 0) for (const n of C) { note(t, hz(n), sp * 15, .06, 'sawtooth', 1500); note(t, hz(n) * 1.005, sp * 15, .05, 'sawtooth', 1200); } if (big > 0 && [0, 3, 6, 8, 11, 14].includes(i)) note(t, hz(C[(i * 7 + bar) % 3] + 12 + (i % 4 ? 0 : 12)), sp * 2, .08, 'square', 2600); } else if (s.st === 1) { if ([0, 3, 7, 10].includes(i)) kick(t); if (i === 4 || i === 12) hit(t, 'bandpass', 1800, .5, .16); hit(t, 'highpass', 8000, i % 4 === 2 ? .14 : .06, .04); const b = s.bass[i]; if (b) note(t, hz(b - 12), sp * 1.8, .4, 'sawtooth', 420); if (big !== 0) { const L = [62, 0, 65, 0, 62, 60, 0, 57, 62, 0, 65, 67, 0, 65, 62, 0], n = L[(i + bar * 5) % 16]; if (n) { note(t, hz(n + 12), .11, .13, 'square', 3200); note(t, hz(n + 12) * 1.48, .09, .07, 'square', 4000); } } } else { if (i === 0 || i === 10) kick(t); if (i === 4 || i === 12) hit(t, 'bandpass', 1300, .28, .14); if (i % 2 === 0) hit(t, 'highpass', 6000, .05, .05); const b = [48, 45, 50, 43][bar]; if (i === 0 || i === 6 || i === 11) note(t, hz(b - 12), sp * 4, .34, 'triangle', 500); if (i === 0 || i === 7) for (const n of C) note(t, hz(n), sp * 7, .07, 'triangle', 1300); if (big % 2 && i % 4 === 2) note(t, hz(C[(i + bar) % 4] + 12), sp * 3, .06, 'sine', 3000); } this.step++; this.next += sp; }
  }
}
