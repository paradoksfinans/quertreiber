// Zweite Story "Zehn Steine": Ablauf, Gegner, neue Eventarten und Seite in der Karriere. Alle Texte stehen in sagatext.js
// Eventarten: flucht (Verfolger abhängen), fang (an jemandem dranbleiben, bis er aufgibt), team (gemeinsam gegen eine andere Mannschaft)
import { SCENES, QUESTS, WHO, BRUDER } from './story.js';
import { SAGA, Route, TYPES } from './career.js';
import { PEOPLE } from './meetstory.js';
import { bossOf } from './cousengs.js';
import { KAPITEL, TITEL, FREMDE } from './sagatext.js';
import { newCar } from './save.js';
import { where } from './estate.js';
const nf = n => Math.round(n).toLocaleString('de-DE'), clamp = (x, a, b) => x < a ? a : x > b ? b : x;
Object.assign(WHO, FREMDE);
export const MIS = [];                        // alle Missionen der Reihe nach
KAPITEL.forEach((K, k) => K.m.forEach((m, i) => {
  const id = `s_${k + 1}_${i + 1}`; Object.assign(m, { id, k, i, nr: MIS.length }); MIS.push(m); SCENES[id + 'i'] = m.in; SCENES[id + 'o'] = m.out;
  for (const s of m.steps) if (s.e) Object.assign(s.e, { id, ch: SAGA, saga: 1, dif: s.e.dif ?? 3.6 + k * .14, n: s.e.n || m.n }, s.e.geg && !s.e.alle ? { ai: s.e.geg.length } : {});
  QUESTS.push({ id, saga: 1, ch: SAGA, by: m.by, n: m.n, t: m.t, done: '', steps: m.steps });
}));
const AUTO = {                                // Autos der Fremden
  wache: { car: 'brocken82', col: 0x15171b, vin: 0, sk: -.05, up: 4 }, bus: { who: 'wache', car: 'kobold', col: 0x15171b, vin: 0, sk: -.05, up: 3 },
  schatten: { car: 'wankel7', col: 0x08080a, vin: 0, fin: 3, sk: -.015, up: 5 }, noa: { car: 'wankel7', col: 0x08080a, vin: 0, fin: 3, sk: 0, up: 5 }, grade: { car: 'tauro', col: 0xe6e8ea, col2: 0x0c0c0e, vin: 0, fin: 2, sk: .01, up: 5 },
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
    if (ende && !s.cars.some(c => c.spiel)) { const c = newCar('flip180', { color: 0xd01418, color2: 0xf4f4f0, plate: 'FENSTER' }); c.spiel = 1; Object.assign(c.upg, { eng: 3, tur: 3, gea: 3, dif: 3, tyr: 3, sus: 3, ang: 3, brk: 3, wgt: 2, nos: 3 }); s.cars.push(c); extra = ` · Das rote Auto ${where(c)}`; }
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
      const d = ev.gap = Math.min(...g.ai.map(a => Math.hypot(a.sim.x - S.x, a.sim.z - S.z))); ev.griff = Math.max(0, (ev.griff || 0) + (d < 9 ? dt / 4.5 : -dt * .14)); ev.top = Math.max(ev.top || 0, ev.griff);
      if (ev.griff >= 1) { ev.done = .01; ev.final = 2; ev.ruf = 'ERWISCHT'; } else if (ev.t.s >= ev.route.len - 3) { ev.done = .01; ev.final = 1; ev.ruf = 'ENTKOMMEN'; }
    }
    if (T === 'fang') {
      const a = g.ai[0], d = ev.gap = Math.hypot(a.sim.x - S.x, a.sim.z - S.z); ev.griff = clamp((ev.griff || 0) + (d < 16 ? dt / e.sec : d > 45 ? -dt * .03 : 0), 0, 1); ev.score = Math.round(ev.griff * 100);
      if (ev.griff >= 1) { ev.done = .01; ev.final = 1; ev.wann = ev.prog; ev.ruf = 'GESTELLT'; } else if (a.fin || a.t.s >= ev.route.len - 6) { ev.done = .01; ev.final = 2; ev.ruf = 'ENTWISCHT'; }
    }
  }
  sterne(ev) {
    const T = ev.e.type; if (ev.final !== 1 && T !== 'team') return 0; if (T === 'flucht') return ev.top < .3 ? 3 : ev.top < .65 ? 2 : 1; if (T === 'fang') return ev.wann < .55 ? 3 : ev.wann < .8 ? 2 : 1;
    const [w, d] = ev.punkte = this.punkte(); return w <= d ? 0 : ev.final === 1 ? 3 : ev.final < 4 ? 2 : 1;
  }
  // Anzeige oben beim Fahren: [groß, klein, Sterne, Balken]
  anzeige(ev) {
    const T = ev.e.type, k = Math.round((ev.griff || 0) * 100); if (T === 'flucht') return [`${Math.min(999, Math.round(ev.gap || 0))} m`, k ? `Sie haben dich gleich: ${k} %` : 'Bring sie auf Abstand', (ev.top || 0) < .3 ? 3 : ev.top < .65 ? 2 : 1, ev.prog || 0];
    if (T === 'fang') return [k + ' %', `Abstand ${Math.round(ev.gap || 0)} m, bleib unter 16 m`, k > 66 ? 3 : k > 33 ? 2 : k > 5 ? 1 : 0, ev.griff || 0];
    const [w, d] = this.punkte(); return [`${w} : ${d}`, `Platz ${ev.pos} von ${this.g.ai.length + 1}, euer Team zählt zusammen`, w > d ? ev.pos === 1 ? 3 : ev.pos < 4 ? 2 : 1 : 0, ev.prog || 0];
  }
  gross(ev) { const T = ev.e.type; return T === 'flucht' ? ev.final === 1 ? 'Entkommen' : 'Erwischt' : T === 'fang' ? ev.final === 1 ? 'Gestellt' : 'Entwischt' : `${ev.punkte[0]} : ${ev.punkte[1]}`; }
  regel(e) { return { flucht: 'Fahr bis zum Ziel. Wer dir zu lange an der Stoßstange klebt, hat dich.', fang: `Bleib insgesamt ${e.sec} Sekunden näher als 16 Meter dran, bevor die Strecke zu Ende ist.`, team: `Alle Plätze geben Punkte. Mit dir ${e.team ? `fahren ${this.namen(e.team)}` : ''}.` }[e.type] || ''; }
  namen(L) { return L.map(w => w === 'wahl1' ? PAAR[this.wahl('paar')][0] : w === 'wahl2' ? PAAR[this.wahl('paar')][1] : w).map(w => WHO[w].n).join(' und '); }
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
  const c = WHO[w].c, A = WHO[w].art, helm = `<path d="M108 92c0-52 32-78 62-78s62 26 62 78c0 40-14 74-62 74s-62-34-62-74z" fill="#121215" stroke="${c}" stroke-width="3"/><path d="M118 84c10-16 94-16 104 0 4 26-6 42-52 42s-56-16-52-42z" fill="url(#v${w})"/>`;
  const kopf = { helm, noa: `<path d="M112 100c-6-60 22-86 58-86s66 26 58 88c10 40 6 62-8 74H120c-14-14-18-36-8-76z" fill="#1c1210"/><path d="M130 88c0-34 80-34 80 0 0 46-14 74-40 74s-40-28-40-74z" fill="#c99573"/><path d="M128 92c14-30 60-36 84-6-6-40-24-52-44-52s-42 18-40 58z" fill="#1c1210"/>`, anzug: `<path d="M126 84c0-44 20-62 44-62s44 18 44 62c0 46-18 78-44 78s-44-32-44-78z" fill="#26262b"/><path d="M124 78c0-44 20-60 46-60s46 16 46 58l-8-22c-24 6-52 6-74 0z" fill="#d9dadd"/>`, kappe: `<path d="M126 90c0-34 88-34 88 0 0 44-18 72-44 72s-44-28-44-72z" fill="#26262b"/><path d="M118 78c0-42 24-56 52-56s52 14 52 56l28 10c-30-8-104-8-132-10z" fill="#0b0b0d" stroke="${c}" stroke-width="2"/>` }[A];
  const extra = A === 'anzug' ? `<path d="M150 178l20 26 20-26 14 8-28 130h-12l-28-130z" fill="#eceef0"/><path d="M164 204h12v112h-12z" fill="${c}"/>` : A === 'noa' ? `<g transform="translate(130 330) scale(.72)">${helm}</g>` : `<path d="M100 214h140v10H100z" fill="${c}"/>`;
  return `<svg class="fig gst ${cls}" viewBox="0 0 340 1000" role="img" aria-label="${WHO[w].n}"><defs><linearGradient id="v${w}" x2="1" y2="1"><stop stop-color="${c}"/><stop offset=".5" stop-color="#1a1a20"/><stop offset="1" stop-color="${c}" stop-opacity=".4"/></linearGradient><linearGradient id="k${w}" x2="1"><stop stop-color="#0b0b0e"/><stop offset=".75" stop-color="#1a1a20"/><stop offset="1" stop-color="${c}" stop-opacity=".55"/></linearGradient></defs><path d="M148 150h44v30l66 24c26 12 32 40 34 76l14 240c2 24-34 28-38 4l-22-190-4 150 8 220 4 260c0 24-60 24-62 0l-18-300h-8l-18 300c-2 24-62 24-62 0l4-260 8-220-4-150-22 190c-4 24-40 20-38-4l14-240c2-36 8-64 34-76l66-24z" fill="url(#k${w})" stroke="${c}" stroke-opacity=".5" stroke-width="2"/>${extra}${kopf}</svg>`;
}
export const kopf = w => `<span class="fc gk" style="--c:${WHO[w].c}">${gestalt(w)}</span>`;
