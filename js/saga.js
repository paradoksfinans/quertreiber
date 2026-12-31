// Zweite Story "Zehn Steine": Ablauf, Gegner, neue Eventarten und Seite in der Karriere. Alle Texte stehen in sagatext.js
// Eventarten: flucht (Verfolger abhängen), fang (an jemandem dranbleiben, bis er aufgibt), team (gemeinsam gegen eine andere Mannschaft)
import { SCENES, QUESTS, WHO, BRUDER } from './story.js';
import { SAGA, Route, TYPES } from './career.js';
import { PEOPLE } from './meetstory.js';
import { bossOf } from './cousengs.js';
import { KAPITEL, TITEL, FREMDE } from './sagatext.js';
import { newCar } from './save.js';
import { settle, where } from './estate.js';
const nf = n => Math.round(n).toLocaleString('de-DE'), clamp = (x, a, b) => x < a ? a : x > b ? b : x;
Object.assign(WHO, FREMDE);
export const MIS = [];                        // alle Missionen der Reihe nach
KAPITEL.forEach((K, k) => K.m.forEach((m, i) => {
  const id = `s_${k + 1}_${i + 1}`; Object.assign(m, { id, k, i, nr: MIS.length }); MIS.push(m); SCENES[id + 'i'] = m.in; SCENES[id + 'o'] = m.out;
  for (const s of m.steps) if (s.e) Object.assign(s.e, { id, ch: SAGA, saga: 1, dif: s.e.dif ?? 3.6 + k * .14, n: s.e.n || m.n }, s.e.geg && !s.e.alle ? { ai: s.e.geg.length } : {});
  QUESTS.push({ id, saga: 1, ch: SAGA, by: m.by, n: m.n, t: m.t, done: '', steps: m.steps });
}));
const AUTO = {                                // Autos der Fremden
  wache: { car: 'brocken82', col: 0x15171b, vin: 0, sk: -.08, up: 4 }, bus: { who: 'wache', car: 'kobold', col: 0x15171b, vin: 0, sk: -.05, up: 3 },
  schatten: { car: 'wankel7', col: 0x08080a, vin: 0, fin: 3, sk: -.03, up: 5 }, noa: { car: 'wankel7', col: 0x08080a, vin: 0, fin: 3, sk: 0, up: 5 }, grade: { car: 'tauro', col: 0xe6e8ea, col2: 0x0c0c0e, vin: 0, fin: 2, sk: -.02, up: 5 },
};
const PAAR = { 0: ['kerim', 'tarik'], 1: ['selcuk', 'serdar'], 2: ['selim', 'samed'] };   // Antwort auf „Wer fährt neben dir?“
export class Saga {
  constructor(g) {
    this.g = g; const m = g.pil(0xc9b6ff); m.renderOrder = 6; m.visible = false; g.gfx.scene.add(m); const self = this;
    this.mark = { kind: 'saga', x: 0, z: 0, m, col: '#c9b6ff', open: () => !!self.ort, get n() { return g.miss.q?.n || ''; }, get lab() { return `${this.n} starten`; }, get sub() { return 'Zweite Story'; }, go: () => g.ui.brief(g.miss.step.e) }; g.marks.push(this.mark);
  }
  // ---- Stand ----
  get frei() { const g = this.g; return g.alle() && (g.save.scenes.includes('cou') || !!g.save.done.cr); }
  get cur() { return this.frei ? MIS.find(m => !this.g.miss.done(m.id)) : null; }   // die aktuelle Mission
  darf(q) { return this.cur?.id === q.id; }
  get wartet() { const q = this.g.miss.q; if (!q?.saga) return ''; const m = MIS.find(m => m.id === q.id); return m.bei && !this.g.save.scenes.includes(q.id + 'i') ? m.bei : ''; }   // Figur, zu der man erst fahren muss
  geh(w) { return this._g?.who === w ? this._g : this._g = { k: 'geh', who: w, t: `Fahr zu ${WHO[w].n}` }; }
  wahl(k) { const t = this.g.save.scenes.find(s => s.startsWith(`w_${k}_`)); return t ? +t.split('_')[2] : 0; }
  // Szene, die jetzt dran ist: erst das Ende der letzten Mission, dann der Anfang der nächsten
  scene() {
    if (!this.frei) return null; const g = this.g, S = g.save.scenes, m = this.cur, v = m ? MIS[m.nr - 1] : MIS.at(-1); if (v && !S.includes(v.id + 'o')) return v.id + 'o';
    return m && !m.bei && !S.includes(m.id + 'i') && (!g.miss.q || g.miss.q.saga) ? m.id + 'i' : null;
  }
  // Nach einer Szene geht es so weiter; false = normaler Ablauf
  nach(id, from) {
    const g = this.g, u = g.ui; if (!id.startsWith('s_')) return false; g.persist(); u.cur = '';
    if (id.endsWith('i')) { g.miss.track(id.slice(0, -1)); const e = g.miss.step?.e; if (e) u.brief(e); else if (from) u.a_world(); else g.resume(); return true; }
    const nx = this.scene(); if (nx) { if (from) u.cur = from; u.scene(nx); } else if (!this.cur) { this.seite(); } else if (from) u.page(from); else g.resume(); return true;
  }
  seite() { const g = this.g; g.ui.ch = SAGA; g.ui.seenCh = 1; if (g.mode === 'menu') g.ui.page('career'); else g.toMenu('career'); }
  besuch(w) { if (this.wartet !== w) return false; this.g.ui.scene(this.g.miss.q.id + 'i'); return true; }
  // Startpunkt des Events in der offenen Welt
  get ort() {
    const g = this.g, st = g.miss.step; if (st?.k !== 'ev' || !g.miss.q.saga) return null; if (st.ort) return st.ort; const e = st.e; let x, z; if (e.area) [x, z] = e.area; else if (e.type === 'drag') return null; else { const s = new Route(g.map, e).S[0]; x = s.x; z = s.z; } return st.ort = { x, z };
  }
  update() { const o = this.ort, k = this.mark; if (o && (k.x !== o.x || k.z !== o.z)) { k.x = o.x; k.z = o.z; k.m.position.set(o.x, this.g.map.height(o.x, o.z), o.z); } }
  won(q) {
    const g = this.g, s = g.save, m = MIS.find(m => m.id === q.id), K = KAPITEL[m.k], letzte = m.i === K.m.length - 1, ende = m.nr === MIS.length - 1, geld = 22000 + m.k * 4000 + (letzte ? 40000 + m.k * 8000 : 0) + (ende ? 300000 : 0), ruf = 260 + m.k * 40 + (letzte ? 500 : 0); s.money += geld; s.rep += ruf; let extra = '';
    if (ende && !s.cars.some(c => c.spiel)) { const c = newCar('flip180', { color: 0xd01418, color2: 0xf4f4f0, plate: 'FENSTER' }); c.spiel = 1; Object.assign(c.upg, { eng: 3, tur: 3, gea: 3, dif: 3, tyr: 3, sus: 3, ang: 3, brk: 3, wgt: 2, nos: 3 }); s.cars.push(c); settle(s); extra = ` · Das rote Auto ${where(c)}`; }
    s.track = MIS[m.nr + 1]?.id || ''; g.snd.win(); g.miss.build(); g.persist(); g.calm = 0; g.ui.toast(`${letzte ? `Kapitel ${m.k + 1} geschafft` : 'Mission geschafft'}: ${letzte ? K.n : q.n} · +${nf(geld)} €, +${nf(ruf)} Ruf${extra}`);
  }
  // ---- Events ----
  gegner(w) { return AUTO[w] ? { who: w, n: WHO[AUTO[w].who || w].n, ...AUTO[w] } : bossOf(w); }
  feld(e) { if (!e.geg || e.alle) return null; const L = e.geg.map(w => w === 'wahl1' ? PAAR[this.wahl('paar')][0] : w === 'wahl2' ? PAAR[this.wahl('paar')][1] : w); return L.map(w => ({ w, ...this.gegner(w) })); }
  allein(e) { if (!e.geg || e.geg.length !== 1 || e.type === 'drag') return null; return this.gegner(e.geg[0]); }
  freund(a) { return this.g.ev.e.team.some(t => t === a.w || /^wahl/.test(t) && PAAR[this.wahl('paar')].includes(a.w)); }
  // Punkte im Teamrennen nach der aktuellen Reihenfolge
  punkte() {
    const g = this.g, ev = g.ev, L = [{ du: 1, s: ev.t.s }, ...g.ai.map(a => ({ a, s: a.fin ? 1e6 - a.fin : a.t.s }))].sort((a, b) => b.s - a.s), P = [10, 7, 5, 3, 2, 1, 0]; let wir = 0, die = 0; L.forEach((x, i) => { if (x.du || this.freund(x.a)) wir += P[i]; else die += P[i]; }); return [wir, die];
  }
  schritt(ev, dt) {
    const g = this.g, e = ev.e, S = g.sim, T = e.type, p = e.type === 'free' ? ev.time / e.sec : ev.prog || 0; ev.fk ??= 0; const F = e.funk?.[ev.fk]; if (F && p >= F[0]) { ev.fk++; g.ui.call(F[1], F[2]); }
    if (T === 'folge' && e.min && ev.gap < e.min) { ev.nahz = (ev.nahz || 0) + dt; if (ev.nahz > 1.5) { ev.nahz = -4; g.ui.flash('Zu nah, du fällst auf!', 2); } }
    if (T === 'flucht') {
      const d = ev.gap = Math.min(...g.ai.map(a => Math.hypot(a.sim.x - S.x, a.sim.z - S.z))); ev.griff = Math.max(0, (ev.griff || 0) + (d < 9 ? dt / (ev.e.traffic ? 6 : 4.5) : -dt * .14)); ev.top = Math.max(ev.top || 0, ev.griff);
      if (ev.griff >= 1) { ev.done = .01; ev.final = 2; ev.ruf = 'ERWISCHT'; } else if (ev.t.s >= ev.route.len - 3) { ev.done = .01; ev.final = 1; ev.ruf = 'ENTKOMMEN'; }
    }
    if (T === 'fang') {
      const a = g.ai[0], d = ev.gap = Math.hypot(a.sim.x - S.x, a.sim.z - S.z); ev.griff = clamp((ev.griff || 0) + (d < 20 ? dt / e.sec : d > 45 ? -dt * .03 : 0), 0, 1); ev.score = Math.round(ev.griff * 100);
      if (ev.griff >= 1) { ev.done = .01; ev.final = 1; ev.wann = ev.prog; ev.ruf = 'GESTELLT'; } else if (a.fin || a.t.s >= ev.route.len - 6) { ev.done = .01; ev.final = 2; ev.ruf = 'ENTWISCHT'; }
    }
  }
  // Spannungsbogen der Finalrennen: erst liegen die Gegner vorn, zum Ziel hin kommt man heran. Rückgabe = Zuschlag auf Können und Kraft des Gegners
  bogen(ev, a, gap) { const p = ev.prog || 0; return ev.cou ? clamp((gap + 70 - 130 * p - a.nr * 5) / 300, -.17, .1) : clamp((gap + 35 - 95 * p) / 260, -.15, .08); }
  sterne(ev) {
    const T = ev.e.type; if (ev.final !== 1 && T !== 'team') return 0; if (T === 'flucht') return ev.top < .3 ? 3 : ev.top < .65 ? 2 : 1; if (T === 'fang') return ev.wann < .55 ? 3 : ev.wann < .8 ? 2 : 1;
    const [w, d] = ev.punkte = this.punkte(); return w <= d ? 0 : ev.final === 1 ? 3 : ev.final < 4 ? 2 : 1;
  }
  // Anzeige oben beim Fahren: [groß, klein, Sterne, Balken]
  anzeige(ev) {
    const T = ev.e.type, k = Math.round((ev.griff || 0) * 100); if (T === 'flucht') return [`${Math.min(999, Math.round(ev.gap || 0))} m`, k ? `Sie haben dich gleich: ${k} %` : 'Bring sie auf Abstand', (ev.top || 0) < .3 ? 3 : ev.top < .65 ? 2 : 1, ev.prog || 0];
    if (T === 'fang') return [k + ' %', `Abstand ${Math.round(ev.gap || 0)} m, bleib unter 20 m`, k > 66 ? 3 : k > 33 ? 2 : k > 5 ? 1 : 0, ev.griff || 0];
    const [w, d] = this.punkte(); return [`${w} : ${d}`, `Platz ${ev.pos} von ${this.g.ai.length + 1}, euer Team zählt zusammen`, w > d ? ev.pos === 1 ? 3 : ev.pos < 4 ? 2 : 1 : 0, ev.prog || 0];
  }
  gross(ev) { const T = ev.e.type; return T === 'flucht' ? ev.final === 1 ? 'Entkommen' : 'Erwischt' : T === 'fang' ? ev.final === 1 ? 'Gestellt' : 'Entwischt' : `${ev.punkte[0]} : ${ev.punkte[1]}`; }
  regel(e) { return { flucht: 'Fahr bis zum Ziel. Wer dir zu lange an der Stoßstange klebt, hat dich.', fang: `Bleib insgesamt ${e.sec} Sekunden näher als 20 Meter dran, bevor die Strecke zu Ende ist.`, team: `Alle Plätze geben Punkte. Mit dir ${e.team ? `fahren ${this.namen(e.team)}` : ''}.` }[e.type] || ''; }
  namen(L) { return L.map(w => w === 'wahl1' ? PAAR[this.wahl('paar')][0] : w === 'wahl2' ? PAAR[this.wahl('paar')][1] : w).map(w => WHO[w].n).join(' und '); }
  stand() { return this.cur ? `Zweite Story, ${this.cur.nr} von ${MIS.length}` : 'Alles durchgespielt'; }
  tag() { const m = this.cur; return m ? `Kapitel ${m.k + 1}: ${KAPITEL[m.k].tag}` : 'Durchgespielt'; }
  aim() { const m = this.cur; if (!this.frei) return ''; return m ? `Zweite Story, ${KAPITEL[m.k].n}. ${this.g.miss.q?.id === m.id && this.wartet ? `${WHO[m.bei].n} wartet auf dich.` : m.t}` : ''; }
}
Object.assign(TYPES, { flucht: 'Flucht', fang: 'Verfolgung', team: 'Teamrennen' });
export const NEU = ['flucht', 'fang', 'team'];
// ---- Seite in der Karriere ----
export function sagaUI(UI, { face, esc }) {
  Object.assign(UI.prototype, {
    sagaKnopf(k) { const g = this.g, n = MIS.filter(m => g.miss.done(m.id)).length; return `<button class="${k === SAGA ? 'on' : ''}" data-a="chap:${SAGA}"><i class="fc">II</i><span><b>${g.saga.frei ? 'Zweite Story' : '???'}</b><small>${g.saga.frei ? n === MIS.length ? 'Durchgespielt' : `${n} von ${MIS.length} Missionen` : 'Nach allen zehn Bossen'}</small></span></button>`; },
    sagaSeite(liste) {
      const g = this.g, s = g.save, fr = g.saga.frei, m = g.saga.cur, ges = id => s.scenes.includes(id), kopf = `<div class="panel w">${this.hd('Karriere')}<div class="chs">${liste}<div class="bd">`, fuss = '</div></div></div>';
      if (!fr) return `${kopf}<div class="lv"><div><h3>Die zweite Story</h3><p class="lead">Wenn alle zehn Bosse geschlagen sind, fängt etwas Größeres an. Dann steht ihr alle auf derselben Seite.</p><p class="lead" style="color:var(--y)">${g.alle() ? 'Es geht gleich los. Fahr eine Runde durch die Stadt.' : 'Gesperrt. Besiege zuerst alle sieben Bosse und die drei Endbosse.'}</p></div></div>${fuss}`;
      const K = m ? KAPITEL[m.k] : KAPITEL.at(-1), w = m && m.bei && !ges(m.id + 'i') ? m.bei : '', st = m && s.quests[m.id];
      const jetzt = m ? `<div class="evs"><button class="bs" style="--c:#c9b6ff" data-a="saga"><b>${m.n}</b><small>${w ? `${WHO[w].n} wartet auf dich: ${PEOPLE[w].ort}, ${PEOPLE[w].wo}.` : m.t}</small><span>${w ? 'Hinfahren' : m.steps[st?.s || 0]?.e ? TYPES[m.steps[st?.s || 0].e.type] : 'Offene Welt'}<em>${s.track === m.id ? 'aktiv' : 'Los'}</em></span></button></div>` : '';
      const kap = KAPITEL.map((C, k) => { if (m && k > m.k) return `<div class="skp zu"><i>${k + 1}</i><b>Noch verschlossen</b></div>`; const L = C.m.filter(x => !m || x.nr <= m.nr && (ges(x.id + 'i') || g.miss.done(x.id))); return `<details class="skp" ${m && k === m.k ? 'open' : ''}><summary><i>${k + 1}</i><b>${C.n}<small>${C.tag}</small></b><em>${C.m.filter(x => g.miss.done(x.id)).length} von ${C.m.length}</em></summary><p>${C.t}</p>${L.map(x => { const e = x.steps.find(s => s.e)?.e; return `<div><span>${g.miss.done(x.id) ? '✓' : '·'} ${x.n}</span>${ges(x.id + 'i') ? `<button data-a="see:${x.id}i">▶ Anfang</button>` : ''}${ges(x.id + 'o') ? `<button data-a="see:${x.id}o">▶ Ende</button>` : ''}${e && g.miss.done(x.id) ? `<button data-a="sagaev:${x.id}">Noch mal fahren</button>` : ''}</div>`; }).join('')}</details>`; }).join('');
      return `${kopf}<div class="lv">${m && !WHO[K.wer].art ? `<img src="img/${K.wer}.webp" alt="${WHO[K.wer].n}">` : ''}<div><p class="lead" style="color:#c9b6ff;margin:0"><b>${TITEL}</b></p><h3>${m ? K.n : 'Durchgespielt'}</h3><p class="lead">${m ? K.t : 'Die Steine liegen an ihren Plätzen, und die Straßen sind krumm geblieben. Alle Szenen und Rennen kannst du hier noch einmal erleben.'}</p>${m ? `<p class="lead" style="color:var(--y)">${K.tag}</p>` : ''}</div></div>${jetzt}<div class="skl">${kap}</div>${fuss}`;
    },
    a_saga() {                                 // weitermachen, wo die Story gerade steht
      const g = this.g, m = g.saga.cur; if (!m) return; const k = g.saga.scene(); if (k) return this.scene(k); if (g.miss.q?.id !== m.id) g.miss.track(m.id); if (g.saga.wartet) return this.a_goto(g.saga.wartet); if (!g.save.scenes.includes(m.id + 'i')) return this.scene(m.id + 'i'); const e = g.miss.step?.e; if (e) this.brief(e); else if (g.mode === 'menu') this.a_world(); else g.resume();
    },
    a_sagaev(id) { this.brief(MIS.find(m => m.id === id).steps.find(s => s.e).e); },
    a_opt(i) {                                 // Antwort in einem Gespräch wählen; merkt sich der Spielstand
      const n = this.sn, z = n.L[n.i], o = z[4].o[+i]; if (this.cur !== 'scene') return; const S = this.g.save.scenes; if (!n.again && !S.some(s => s.startsWith(`w_${z[4].k}_`))) S.push(`w_${z[4].k}_${i}`); n.L = [...n.L.slice(0, n.i + 1), ['du', o[0]], ...o[1], ...n.L.slice(n.i + 1)]; n.i++; this.pose(); this.page('scene');
    },
  });
}
// Fremde ohne Foto bekommen eine gezeichnete Gestalt im Gegenlicht
export function gestalt(w, cls = '') {
  const c = WHO[w].c, A = WHO[w].art, bike = A === 'helm' || A === 'noa', id = w, D = { helm: ['#17171d', '#0d0d11', '#14141a'], noa: ['#1b1a22', '#101015', '#17161d'], anzug: ['#2b2f3a', '#1c1f28', '#242833'], kappe: ['#20242b', '#14171c', '#1b1f25'] }[A], [hell, dunkel, hose] = D;
  const helm = `<path d="M146 92c0-54 26-84 64-84s64 30 64 84c0 26-4 48-14 62-8 12-26 18-50 18s-42-6-50-18c-10-14-14-36-14-62z" fill="#101014"/><path d="M146 92c0-54 26-84 64-84 10 0 19 2 27 6-40 4-62 34-62 82 0 32 4 56 14 72-13-3-23-8-29-14-10-14-14-36-14-62z" fill="#25242e"/><path d="M156 82c8-20 100-20 108 0 5 26-2 46-12 50-20 7-64 7-84 0-10-4-17-24-12-50z" fill="url(#v${id})"/><path d="M168 84c14-8 40-11 62-9l-20 50c-14 0-26-1-34-4-7-4-11-20-8-37z" fill="#fff" opacity=".16"/><path d="M184 146h52l-6 12h-40z" fill="#000"/><path d="M150 66c4-32 24-52 60-54" fill="none" stroke="${c}" stroke-width="4"/>`;
  const haut = (a, b) => `<path d="M188 140h44v52h-44z" fill="${b}"/><path d="M164 86c0-46 92-46 92 0 0 26-4 44-14 58-9 13-20 20-32 20s-23-7-32-20c-10-14-14-32-14-58z" fill="${a}"/><path d="M210 40c30 0 46 16 46 46 0 26-4 44-14 58-9 13-20 20-32 20 14-10 24-30 26-60 2-28-6-50-26-64z" fill="${b}" opacity=".7"/>`;
  const auge = (y, f) => `<path d="M178 ${y}q11-8 22 0-11 7-22 0zM220 ${y}q11-8 22 0-11 7-22 0z" fill="#f3ece4"/><circle cx="190" cy="${y}" r="4" fill="${f}"/><circle cx="231" cy="${y}" r="4" fill="${f}"/>`;
  const kopf = { helm, noa: `<path d="M185 139h50v54h-50z" fill="#a97553"/><path d="M166 85q-15-9-14 10 1 17 17 17M254 85q15-9 14 10-1 17-17 17" fill="#b88765"/><path d="M162 78q0-42 48-42t48 42l-4 44q-3 15-15 25l-16 13h-26l-16-13q-12-10-15-25z" fill="#d2a07c"/><path d="M224 38q34 3 34 40l-4 44q-3 15-15 25l-16 13h-10q23-21 25-43l4-45z" fill="#a97553" opacity=".65"/><path d="M169 119q7 22 17 28l12 13h25l16-13q12-10 15-25l-13 13-13 7-6-12h-24l-6 12z" fill="#614335" opacity=".35"/>${auge(94, '#3a2417')}<path d="M176 83q13-5 25-1M219 82q13-4 25 1" fill="none" stroke="#38251d" stroke-width="5" stroke-linecap="round"/><path d="M211 96l-5 22q5 4 10 1M196 135q14 4 29-1" fill="none" stroke="#7d4a35" stroke-width="3.5" stroke-linecap="round"/><path d="M161 92l-4-25q-3-31 22-44 20-10 42-7 32 5 41 29l-3 47-8-26-10-18q-26 13-65 15l-7 29z" fill="#30221b"/><path d="M166 54q15-30 52-28M174 51q18-17 44-16" fill="none" stroke="#624637" stroke-width="3" stroke-linecap="round"/><path d="M158 60q3-25 23-37" fill="none" stroke="${c}" stroke-width="3" opacity=".6"/>`,
    anzug: `${haut('#c59d86', '#8f6b58')}<path d="M170 80h34v20c-4 8-28 8-32 0zM216 80h34l-2 20c-4 8-28 8-32 0z" fill="#dfe9f2" opacity=".85"/><path d="M170 80h34v20c-4 8-28 8-32 0zM216 80h34l-2 20c-4 8-28 8-32 0zM204 86h12" fill="none" stroke="#1a1a1e" stroke-width="4"/><path d="M174 70h26M220 70h26" stroke="#9a9ea4" stroke-width="5" stroke-linecap="round"/><path d="M210 98l-5 24q5 4 11 1" fill="none" stroke="#6e4c3d" stroke-width="3.5"/><path d="M194 140h32" stroke="#5e382e" stroke-width="4" stroke-linecap="round"/><path d="M160 90c-6-50 18-72 50-72s56 22 50 72l-8-30c-22-8-66-10-84 0z" fill="#d8dbdf"/><path d="M176 44c14-14 46-18 68-4" fill="none" stroke="#a5a9af" stroke-width="4"/>`,
    kappe: `${haut('#a9826a', '#7b5a47')}<path d="M168 84h84v14c-4 14-34 14-38 2h-8c-4 12-34 12-38-2z" fill="#08080a"/><path d="M176 88h20M220 88h20" stroke="${c}" stroke-width="3" opacity=".5"/><path d="M210 102l-4 18q4 4 9 1" fill="none" stroke="#5d3f31" stroke-width="3.5"/><path d="M194 140q16-6 32 0" fill="none" stroke="#4b2c22" stroke-width="4" stroke-linecap="round"/><path d="M158 74c0-42 22-60 52-60s52 18 52 60l34 10c-34-8-104-10-138-10z" fill="#101318"/><path d="M158 74h106l32 10c-34-6-104-8-138-4z" fill="${c}" opacity=".45"/><path d="M196 32h28v18h-28z" fill="${c}"/>` }[A];
  const arm = `<path d="M112 196c-26 10-38 34-42 74l-16 150c-3 30-2 60 4 92l8 34h34l4-36c-2-26 0-54 8-86l26-122z" fill="${dunkel}"/><path d="M308 196c26 10 38 34 42 74l16 150c3 30 2 60-4 92l-8 34h-34l-4-36c2-26 0-54-8-86l-26-122z" fill="url(#r${id})"/><path d="M64 540h38c4 20 2 44-8 58-8 10-22 8-28-4-6-14-6-36-2-54zM356 540h-38c-4 20-2 44 8 58 8 10 22 8 28-4 6-14 6-36 2-54z" fill="${bike ? '#0a0a0d' : A === 'anzug' ? '#b58c76' : '#0c0d10'}"/>`;
  const bein = `<path d="M126 520h84l-4 60-12 200-6 156h-54l-10-170z" fill="${hose}"/><path d="M294 520h-84l4 60 12 200 6 156h54l10-170z" fill="url(#h${id})"/><path d="M160 560c-2 90 0 200 6 340M262 570c4 90 2 200-6 330" stroke="#000" stroke-opacity=".35" stroke-width="5" fill="none"/><path d="${bike ? 'M126 800h66l-2 150c0 20-10 26-34 26h-44c-8-10 0-22 14-32zM294 800h-66l2 150c0 20 10 26 34 26h44c8-10 0-22-14-32z' : 'M132 930h56c4 16 4 32 0 44h-86c-4-16 14-28 30-44zM288 930h-56c-4 16-4 32 0 44h86c4-16-14-28-30-44z'}" fill="#08080a"/>`;
  const rumpf = `<path d="M178 170h64l60 22c18 8 24 22 22 46l-20 170 4 150c-60 16-136 16-196 0l4-150-20-170c-2-24 4-38 22-46z" fill="${hell}"/><path d="M242 170l60 22c18 8 24 22 22 46l-20 170 4 150c-20 6-42 9-64 11 14-130 16-270-2-399z" fill="url(#r${id})"/>`;
  const detail = { helm: `<path d="M210 178v388" stroke="#000" stroke-width="5"/><path d="M104 226l58 40 48 8 48-8 58-40-3 30-50 38-53 9-53-9-50-38z" fill="${c}"/><path d="M84 262l-20 170M336 262l20 170M134 600l12 170M286 600l-12 170" stroke="${c}" stroke-width="7"/><path d="M176 168h68l-8 22h-52z" fill="#08080a"/>`,
    noa: `<path d="M186 180h48l14 380h-76z" fill="#d9d4cc"/><path d="M210 182c10 90 14 250 16 378h22l-14-380z" fill="#b5afa6"/><path d="M178 170l-10 20 18 372h-14l-24-360zM242 170l10 20-18 372h14l24-360z" fill="#0c0c10"/><path d="M84 262l-20 170M336 262l20 170M134 600l12 170M286 600l-12 170" stroke="${c}" stroke-width="7"/>`,
    anzug: `<path d="M186 170h48l-14 190h-20z" fill="#f2f3f5"/><path d="M203 186h14l8 120-15 26-15-26z" fill="#7b8794"/><path d="M200 178h20l-5 14h-10zM180 166l-22 24 44 180zM240 166l22 24-44 180z" fill="${dunkel}"/><path d="M180 166l-34 30 22 24-10 14 46 136M240 166l34 30-22 24 10 14-46 136" fill="none" stroke="#454b58" stroke-width="4"/><path d="M212 370l4 194" stroke="#000" stroke-opacity=".6" stroke-width="4"/><circle cx="222" cy="400" r="5" fill="#8a919c"/><circle cx="222" cy="450" r="5" fill="#8a919c"/><path d="M262 262h30l-3 8h-27z" fill="#eef0f2"/>`,
    kappe: `<path d="M180 168l30 26 30-26 8 16-38 34-38-34z" fill="${dunkel}"/><path d="M210 216v340" stroke="#000" stroke-width="4"/><path d="M106 296h208l-3 30H109zM112 440h196v26H112z" fill="${c}" opacity=".9"/><path d="M250 236h42v26h-42z" fill="${c}"/><path d="M112 520h196v26H112z" fill="#060608"/><path d="M278 500h26v62h-26z" fill="#0a0a0c"/><path d="M284 470h5v32h-5z" fill="#0a0a0c"/>` }[A];
  const g = (n, a) => `<linearGradient id="${n}${id}" x2="1"><stop stop-color="${a}"/><stop offset=".62" stop-color="${dunkel}"/><stop offset=".93" stop-color="${a}"/><stop offset="1" stop-color="${c}"/></linearGradient>`;
  return `<svg class="fig gst ${cls}" viewBox="${A === 'noa' ? '30 0 430 984' : '30 0 360 984'}" role="img" aria-label="${WHO[w].n}"><defs><linearGradient id="v${id}" x2="1" y2="1"><stop stop-color="${c}"/><stop offset=".45" stop-color="#16151d"/><stop offset="1" stop-color="${c}" stop-opacity=".5"/></linearGradient>${g('r', hell)}${g('h', hose)}</defs><g stroke="none">${bein}${arm}${rumpf}${detail}${kopf}${A === 'noa' ? `<g transform="translate(232 400) scale(.78)">${helm}</g>` : ''}</g></svg>`;
}
export const kopf = w => `<span class="fc gk" style="--c:${WHO[w].c}">${gestalt(w)}</span>`;
