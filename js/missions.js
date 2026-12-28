// Aufträge in der offenen Welt: suchen, Zonen, Blitzer, Ketten, Lieferungen, Rätsel. Stand liegt in save.quests
import * as THREE from 'three';
import { QUESTS, HINTS, RADIO } from './story.js';
import { EVENTS, CHAPTERS, LEVELS, PAY, dif, TRAPS } from './career.js';
const nf = n => Math.round(n).toLocaleString('de-DE'), box = new THREE.BoxGeometry(1, 1, 1);
const mat = (c, e = c, k = .5) => new THREE.MeshStandardMaterial({ color: c, emissive: e, emissiveIntensity: k, roughness: .5, side: 2 });
// Fundstücke aus einfachen Teilen: [x, y, z, Breite, Höhe, Tiefe, Farbe, Leuchten]
const SHAPE = {
  kiste: [[0, .4, 0, .95, .8, .95, 0xb0793f, .15], [0, .4, 0, 1, .12, 1, 0x5a3a1c, .1], [0, .81, 0, .2, .03, .97, 0xffc227, .8]],
  lampe: [[0, .12, 0, .5, .24, .5, 0x2a2d31, .1], [0, .5, 0, .34, .5, .34, 0xffb038, 3], [0, .82, 0, .5, .12, .5, 0x2a2d31, .1]],
  seite: [[0, .75, 0, .62, .86, .02, 0xf6ecd2, .75], [-.02, .95, .015, .42, .03, .01, 0x3a2f28, 0], [-.05, .84, .015, .36, .03, .01, 0x3a2f28, 0], [0, .73, .015, .46, .03, .01, 0x3a2f28, 0], [.05, .5, .015, .3, .03, .01, 0xc0301c, .5]],
  kegel: [[0, .03, 0, .6, .06, .6, 0xff5a12, .4], [0, .3, 0, .36, .5, .36, 0xff5a12, .6], [0, .42, 0, .38, .14, .38, 0xffffff, .5], [0, .68, 0, .22, .3, .22, 0xff5a12, .6]],
  mikro: [[0, .45, 0, .06, .9, .06, 0x3a3f45, .1], [0, 1, 0, .2, .34, .2, 0x6b7178, .2], [0, .78, 0, .24, .06, .24, 0x7dffb0, 2]],
  karte: [[0, .75, 0, .74, .5, .02, 0xf6ecd2, .75], [-.17, .75, .015, .34, .42, .01, 0x4bb9ff, .7], [.22, .84, .015, .2, .03, .01, 0x3a2f28, 0], [.22, .75, .015, .2, .03, .01, 0x3a2f28, 0], [.22, .66, .015, .2, .03, .01, 0x3a2f28, 0]],
  farbe: [[0, .3, 0, .5, .6, .5, 0xd9dde2, .2], [0, .61, 0, .44, .03, .44, 0xff4a12, 1.2], [0, .3, 0, .52, .24, .52, 0xffc227, .5]],
  spielzeug: [[0, .3, 0, .62, .24, 1.1, 0xe02020, .5], [0, .52, -.06, .5, .24, .56, 0xf4efe8, .4], [-.32, .18, .34, .1, .26, .26, 0x15161a, 0], [.32, .18, .34, .1, .26, .26, 0x15161a, 0], [-.32, .18, -.34, .1, .26, .26, 0x15161a, 0], [.32, .18, -.34, .1, .26, .26, 0x15161a, 0]],
  flasche: [[0, .2, 0, .9, .4, .64, 0x1f6f4a, .3], ...[-.27, 0, .27].flatMap(x => [-.15, .15].flatMap(z => [[x, .6, z, .19, .5, .19, 0xbfe4f2, .5], [x, .9, z, .08, .1, .08, 0x2a6fd0, .8]]))],
  teil: [[0, .45, 0, .8, .5, .5, 0x9ba0a6, .15], [-.22, .8, 0, .2, .26, .36, 0xdfe3e8, .2], [.02, .8, 0, .2, .26, .36, 0xdfe3e8, .2], [.26, .8, 0, .2, .26, .36, 0xdfe3e8, .2], [0, .45, .27, .6, .1, .04, 0xff4a12, 1.6]],
};
export class Missions {
  constructor(g) {
    this.g = g; this.items = []; this.t = 0; this.beep = 0; this.chat = 150; const S = g.gfx.scene;
    for (const q of QUESTS) for (const s of q.steps) if (s.k === 'deliver') { const f = p => { if (Array.isArray(p)) return p; const a = this.pos(p); return [a.x, a.z]; }; s.from = f(s.from); s.to = s.to.map(f); }
    this.beacon = g.pil(0xffc227); this.beacon.visible = false; this.beacon.renderOrder = 6; S.add(this.beacon); this.root = new THREE.Group(); S.add(this.root);
  }
  // ---- Stand ----
  st(id) { return this.g.save.quests[id] ??= { s: 0, got: [], ok: 0 }; }
  done(id) { return !!this.g.save.quests[id]?.ok; }
  open(q) { if (q.saga) return this.g.saga.darf(q); if (q.who) return this.g.meet.open(q); return q.ch < LEVELS ? q.ch <= this.g.chapter() : this.g.finals(); }
  get q() { const q = QUESTS.find(x => x.id === this.g.save.track); return q && this.open(q) && !this.done(q.id) ? q : null; }
  get step() { const q = this.q, w = q?.saga && this.g.saga.wartet; if (w) return this.g.saga.geh(w); return q && q.steps[this.st(q.id).s]; }
  pos(p) { if (p.road) { const r = this.g.map.road(p.road), k = this.g.map.at(r, p.f * r.len, p.lat); return { x: k.x, z: k.z, yaw: k.yaw, r: p.r }; } return { yaw: 0, ...p }; }
  track(id) {                                   // Auftrag verfolgen; die Szene dazu holt sich G.next()
    const g = this.g; g.save.track = id; this.build(); g.persist();
  }
  build() {
    this.run = null; this.wait = 0; this.near = 1e9; this.root.clear(); this.items = []; const st = this.step; this.beacon.visible = false; if (!st) return; const got = this.st(this.q.id).got;
    if (st.k === 'find') st.pts.forEach((p, i) => { if (got.includes(i)) return; const a = this.pos(p), o = new THREE.Group(); for (const [x, y, z, w, h, d, c, e] of SHAPE[st.icon]) { const m = new THREE.Mesh(box, mat(c, c, e)); m.position.set(x, y, z); m.scale.set(w, h, d); m.castShadow = true; o.add(m); } o.position.set(a.x, this.g.map.height(a.x, a.z) + .15, a.z); o.rotation.y = a.yaw; o.scale.setScalar(1.35); this.root.add(o); this.items.push({ i, x: a.x, z: a.z, o }); });
  }
  aim(x, z) { const b = this.beacon; b.visible = true; b.position.set(x, this.g.map.height(x, z), z); }
  // ---- Ablauf je Bild, nur in der offenen Welt ----
  update(dt) {
    const g = this.g, S = g.sim, q = this.q, st = this.step; this.t += dt; this.chatter(dt); if (!q) { this.beacon.visible = false; return; } const s = this.st(q.id);
    if (st.k === 'find') {
      let n = null, b = 1e9; for (const it of this.items) { it.o.rotation.y += dt * 1.2; const d = Math.hypot(it.x - S.x, it.z - S.z); if (d < b) { b = d; n = it; } } this.near = b;
      if (n && (this.beep -= dt) < 0) { this.beep = Math.min(3.2, .12 + b / 170); this.blink = .09; if (b < 700) g.snd.tone(b < 60 ? 1250 : 880, .05, .045, 'sine'); } this.blink = Math.max(0, (this.blink || 0) - dt);
      if (n && b < 4.2) { s.got.push(n.i); this.root.remove(n.o); this.items = this.items.filter(x => x !== n); g.snd.win(); g.ui.call(q.by, st.say[s.got.length - 1]); g.persist(); if (!this.items.length) this.advance(); }
    } else if (st.k === 'riddle') { const p = this.pos(st.pts[s.got.length]); this.near = Math.hypot(p.x - S.x, p.z - S.z); this.rt = (this.rt || 0) + dt; if (this.near < p.r) { g.ui.call(q.by, st.say[s.got.length], 9); s.got.push(1); this.rt = 0; g.snd.win(); g.persist(); if (s.got.length === st.pts.length) this.advance(); } }
    else if (st.k === 'deliver') this.deliver(dt, q, st);
    else if (st.k === 'geh') { const p = g.meet.at(st.who); this.near = Math.hypot(p.x - S.x, p.z - S.z); if (this.near > 45) this.aim(p.x, p.z); else this.beacon.visible = false; }
    else if (st.k === 'stop') this.halt(dt, q, st, s); else if (st.k === 'hold') this.hold(dt, q, st);
  }
  deliver(dt, q, st) {
    const g = this.g, S = g.sim, R = this.run, d = p => Math.hypot(p[0] - S.x, p[1] - S.z);
    if (!R) { this.aim(...st.from); if (d(st.from) < 9 && !this.wait) { this.run = { i: 0, t: st.sec, hits: 0 }; g.snd.count(1); g.ui.call(q.by, `Los! ${st.sec} Sekunden, ${st.hits > 1 ? `höchstens ${st.hits - 1} Rempler` : 'kein einziger Rempler'}. Nächster Punkt: ${st.n[0]}.`); } else if (d(st.from) > 26) this.wait = 0; return; }
    R.t -= dt; this.aim(...st.to[R.i]); if (d(st.to[R.i]) < 11) { R.i++; g.snd.cash(); if (R.i === st.to.length) { this.run = null; this.advance(); return; } g.ui.toast(`Weiter: ${st.n[R.i]}`); }
    if (R.t <= 0 || R.hits >= st.hits) { this.run = null; this.wait = 1; g.snd.tone(180, .5, .14, 'square'); g.ui.call(q.by, R.t <= 0 && st.late || R.t > 0 && st.broke || (R.t <= 0 ? 'Zu spät, die Zeit ist um. Zurück zum Start, das kriegst du hin. Bremsen vor der Kreuzung, nicht in der Kreuzung!' : 'Kaputt. Hörst du, wie es klirrt? Zurück zum Start, ich hab noch eins. Weniger Kontakt, bitte.')); }
  }
  // Nacheinander anhalten, wahlweise direkt aus dem Drift heraus (quer)
  halt(dt, q, st, s) {
    const g = this.g, S = g.sim, i = s.got.length, p = this.pos(st.pts[i]), d = Math.hypot(p.x - S.x, p.z - S.z); this.near = d; this.aim(p.x, p.z); if (Math.abs(S.beta) > .3 && S.speed > 6) this.qt = this.t;
    if (d > 7.5 || S.speed > 1.2) { this.still = 0; if (d > 14) this.told = 0; return; } if ((this.still = (this.still || 0) + dt) < .35) return;
    if (st.quer && this.t - (this.qt ?? -9) > 3.5) { if (!this.told) { this.told = 1; g.ui.toast('Schräg reinrutschen! Fahr noch mal an'); } return; }
    this.still = 0; this.qt = -9; if (st.blitz) g.ui.shutter(); g.ui.call(q.by, st.say[i]); s.got.push(i); g.snd.win(); g.persist(); if (s.got.length === st.pts.length) { this.beacon.visible = false; this.advance(); }
  }
  hold(dt, q, st) {
    const S = this.g.sim, on = S.g?.road?.r.name === st.road && S.g.road.d < S.g.road.r.hw + 1; this.beacon.visible = false; const h = this.ho || 0; this.ho = on && S.speed * 3.6 >= st.kmh ? h + dt : Math.max(0, h - dt * 3); if (this.ho >= st.sec) { this.ho = 0; this.advance(); }
  }
  hit(v) { if (this.run && v > 2 && this.t - (this.lh || 0) > 1) { this.lh = this.t; this.run.hits++; const n = this.step.hits - this.run.hits; if (n > 0) this.g.ui.toast(n === 1 ? 'Vorsicht, noch ein Rempler und es ist kaputt' : `Rempler! Noch ${n} erlaubt`); } }
  bank(v) { const st = this.step; if (st?.k === 'chain' && v >= st.pts) this.advance(); }
  zone(id, stars) { this.tick('zone', id, stars > this.step?.star, this.step?.ok || 'Unterschrift gesetzt'); }
  trap(id, v, goal) { this.tick('trap', id, v >= goal, this.step?.ok || 'Foto im Kasten'); }
  tick(k, id, ok, t) { const st = this.step, q = this.q; if (st?.k !== k || !st.ids.includes(id) || !ok) return; const got = this.st(q.id).got; if (got.includes(id)) return; got.push(id); this.g.snd.win(); if (got.length < st.ids.length) this.g.ui.call(q.by, `${t}! Noch ${st.ids.length - got.length}.`); this.g.persist(); if (got.length === st.ids.length) this.advance(); }
  advance() {
    const g = this.g, q = this.q, s = this.st(q.id); s.s++; s.got = []; this.run = null; this.rt = 0;
    if (s.s < q.steps.length) { this.build(); g.persist(); return; }
    s.ok = 1; if (q.saga) { this.beacon.visible = false; g.saga.won(q); return; } if (q.who) { this.beacon.visible = false; g.meet.won(q); return; } const m = Math.round(PAY[q.ch] * (q.ch < LEVELS ? 1.1 : .5) / 100) * 100, r = q.ch < LEVELS ? (q.ch + 1) * 170 : 500; g.save.money += m; g.save.rep += r; g.save.track = ''; g.snd.win(); this.build(); this.beacon.visible = false; g.persist();
    g.ui.toast(`Auftrag geschafft: ${q.n} · +${nf(m)} €, +${r} Ruf`); if (!q.end) g.ui.call(q.by, q.done);
  }
  // ---- Anzeige ----
  hud() {
    const q = this.q, st = this.step; if (!q || this.g.ev) return null; const s = this.st(q.id), g = this.g; let a = st.t, b = '', hot = 0;
    if (st.k === 'find') { b = this.near > 9e8 ? `${s.got.length} von ${st.pts.length}` : `${s.got.length} von ${st.pts.length} · ${this.near < 60 ? 'ganz nah' : this.near < 200 ? 'heiß' : this.near < 500 ? 'warm' : 'kalt'}, ${this.near < 60 ? '' : nf(Math.round(this.near / 20) * 20) + ' m'}`.replace(/, $/, ''); hot = this.blink > 0; }
    if (st.k === 'riddle') { a = `Rätsel ${s.got.length + 1} von 3`; b = st.q[s.got.length] + (this.rt > 150 ? ` (Selçuk flüstert: ${nf(Math.round(this.near / 50) * 50)} m entfernt)` : ''); }
    if (st.k === 'stop') b = `${s.got.length + 1} von ${st.pts.length}: ${st.n[s.got.length]}${this.near < 1e8 ? `, ${nf(this.near)} m` : ''}`;
    if (st.k === 'hold') b = this.ho > .2 ? `Halten! Noch ${Math.max(0, st.sec - this.ho).toFixed(1).replace('.', ',')} s über ${st.kmh} km/h` : `${st.sec} Sekunden über ${st.kmh} km/h auf der ${st.road}`;
    if (st.k === 'geh') { const p = g.meet.at(st.who).P; b = `${p.ort}, ${p.wo}`; }
    if (st.k === 'ev' && q.saga) b = 'Start an der hellen Säule oder über die Karriere'; else if (st.k === 'ev') b = `Start bei der Figur: ${g.meet.at(q.who).P.ort}`;
    if (st.k === 'chain') b = `Beste Kette bisher: ${nf(g.car.best)}`;
    if (st.k === 'zone') b = st.ids.filter(i => !s.got.includes(i)).map(i => { const z = g.zones.find(z => z.id === i); return `${z.n}: ${nf(z.goal[st.star])}`; }).join(', ');
    if (st.k === 'trap') b = st.ids.filter(i => !s.got.includes(i)).map(i => { const z = g.traps.find(z => z.id === i); return `${z.n}: ${z.goal} km/h`; }).join(', ');
    if (st.k === 'deliver') { const R = this.run; b = R ? `${Math.max(0, R.t).toFixed(1).replace('.', ',')} s · ${st.n[R.i]} · Rempler ${R.hits} von ${st.hits}` : `Start an der gelben Säule, ${nf(Math.hypot(st.from[0] - g.sim.x, st.from[1] - g.sim.z))} m`; }
    return { by: q.by, a, b, hot };
  }
  mapPoints() {                                 // Ziele, die auf der Karte stehen dürfen
    const st = this.step, g = this.g; if (!st) return []; const got = this.st(this.q.id).got;
    if (st.k === 'zone') return st.ids.filter(i => !got.includes(i)).map(i => { const z = g.zones.find(z => z.id === i), p = g.map.at(z.r, z.a - 20); return { x: p.x, z: p.z, n: z.n, s: z.r, at: z.a - 60 }; });
    if (st.k === 'trap') return st.ids.filter(i => !got.includes(i)).map(i => { const z = g.traps.find(z => z.id === i); return { x: z.x, z: z.z, n: z.n, s: z.r, at: Math.max(40, z.s - 900) }; });
    if (st.k === 'geh') { const p = g.meet.at(st.who); return [{ x: p.x, z: p.z, n: p.P.ort }]; }
    if (st.k === 'ev' && this.q.saga) { const o = g.saga.ort; return o ? [{ ...o, n: this.q.n }] : []; }
    if (st.k === 'ev') { const p = g.meet.at(this.q.who); return [{ x: p.x, z: p.z, n: p.P.ort }]; }
    if (st.k === 'stop') { const i = this.st(this.q.id).got.length, p = this.pos(st.pts[i]); return [{ x: p.x, z: p.z, n: st.n[i] }]; }
    if (st.k === 'hold') { const r = g.map.road(st.road), p = g.map.at(r, r.len * .12); return [{ x: p.x, z: p.z, n: st.road, s: r, at: r.len * .12 }]; }
    if (st.k === 'deliver') return [{ x: st.from[0], z: st.from[1], n: 'Start der Lieferung' }]; return [];
  }
  // Fahrziele für die Navigation (eines davon reicht). Rätsel verraten nichts, beim Suchen übernimmt in der Nähe die Peilung
  goals() {
    const g = this.g, st = this.step, S = g.sim; if (this.run) { const p = st.to[this.run.i]; return [{ x: p[0], z: p[1] }]; }
    if (!st) { const a = this.aimAt(); return a && [{ x: a[0], z: a[1] }]; }
    if (st.k === 'find') { const f = this.area(); return f && Math.hypot(f.x - S.x, f.z - S.z) > f.r ? [{ x: this.seek.x, z: this.seek.z, area: f }] : null; }
    if (st.k === 'hold') return [{ road: st.road }];
    if (st.k === 'zone' || st.k === 'trap') { const got = this.st(this.q.id).got, L = st.ids.filter(i => !got.includes(i)); if (st.k === 'trap') return L.map(i => { const t = g.traps.find(t => t.id === i), p = g.map.at(t.r, t.s); return { x: p.x, z: p.z, again: 220 }; }); return g.zone && L.includes(g.zone.z.id) ? null : L.flatMap(i => { const z = g.zones.find(z => z.id === i); return [z.a, z.b].map(s => { const p = g.map.at(z.r, s); return { x: p.x, z: p.z, again: 90 }; }); }); }
    const P = this.mapPoints(); return P.length ? P.map(p => ({ x: p.x, z: p.z })) : null;
  }
  // Suchgebiet um das nächste Fundstück, absichtlich nicht genau in der Mitte. Bleibt, bis das Teil gefunden ist
  area() {
    if (this.step?.k !== 'find' || !this.items.length) return null; const S = this.g.sim, d = i => Math.hypot(i.x - S.x, i.z - S.z); if (!this.items.includes(this.seek)) this.seek = this.items.reduce((a, b) => d(b) < d(a) ? b : a);
    const i = this.seek, a = i.i * 2.4 + 1; return { x: i.x + Math.sin(a) * 60, z: i.z + Math.cos(a) * 60, r: 150 };
  }
  // Wohin die Minikarte zeigt: laufende Lieferung, Zone, Blitzer oder der wartende Boss
  aimAt() { const g = this.g, st = this.step, P = this.mapPoints(); if (this.run) return this.step.to[this.run.i]; if (P.length) { const S = g.sim, d = p => Math.hypot(p.x - S.x, p.z - S.z), b = P.reduce((a, p) => d(p) < d(a) ? p : a); return [b.x, b.z]; } if (st) return null; const m = g.marks.find(m => m.kind === 'event' && m.e.boss && g.unlocked(m.e) && !g.save.done[m.e.id]); return m && [m.x, m.z]; }
  // ---- Funksprüche und Hinweise ----
  chatter(dt) {
    const g = this.g, s = g.save; if (g.ui.calling || this.run) return; if ((this.ht = (this.ht || 0) + dt) > .6) { this.ht = 0; if (this.t > (this.hn || 0)) for (const [k, f, w, a, b] of HINTS) if (!s.tips.includes(k) && f(g)) { s.tips.push(k); this.hn = this.t + 14; g.ui.call(w, g.touch && b || a); return; } }
    if ((this.chat -= dt) < 0) { this.chat = 200 + Math.random() * 120; const c = g.chapter(), L = RADIO.filter(r => r[0] <= c && r[0] >= c - 2 && !s.tips.includes(r[2].slice(0, 12))); if (L.length && !(c === 6 && g.finals())) { const r = L[Math.random() * L.length | 0]; s.tips.push(r[2].slice(0, 12)); g.ui.call(r[1], r[2]); } }
  }
}
