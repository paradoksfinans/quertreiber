// Online-Rangliste: Bestwerte aller Strecken, Driftzonen und Blitzer in Firestore (bretter/{tafel}/fahrer/{uid}).
// Öffentlich sind nur Anzeigename, Wert, Auto und Zeitpunkt. Niemand steht drin, der nicht vorher zugestimmt und seinen Namen gesehen hat.
// Solange die Regeln aus firestore.rules in der Firebase-Konsole nicht veröffentlicht sind, antwortet der Server mit 403 und die Rangliste bleibt unsichtbar.
import { cloud, call, base } from './cloud.js';
import { byId } from './cars.js';
import { EVENTS, TYPES, ZONES, TRAPS, LEVELS, Route } from './career.js';
import { DISTS, dn } from './drag.js';
const KEY = 'quertreiber.rang', ZEIGEN = 25, WEIT = 100, ALT = 30000;   // Zeilen je Tafel, so weit wird der eigene Platz genau gezählt, Millisekunden bis zum Neuladen
const nf = n => Math.round(n).toLocaleString('de-DE'), esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const ART = { drift: 'p', free: 'p', jagd: 'p', battle: 'p', time: 'z', race: 'z', duel: 'z' };
export const tafelVon = e => e.meet || e.saga ? null : e.type === 'drag' ? `d${e.dist || 402}-z` : ART[e.type] && EVENTS.some(x => x.id === e.id) ? `${e.id}-${ART[e.type]}` : null;
const EV = EVENTS.filter(e => e.type !== 'drag').map(e => ({ id: tafelVon(e), n: e.n, sub: TYPES[e.type], e }));
export const GRUPPEN = [
  ['Rennen', EV.filter(t => ['race', 'duel'].includes(t.e.type))], ['Zeitfahren', EV.filter(t => t.e.type === 'time')], ['Drift', EV.filter(t => ['drift', 'free', 'battle'].includes(t.e.type))], ['Autobahnjagd', EV.filter(t => t.e.type === 'jagd')],
  ['Drag Race', DISTS.map(d => ({ id: `d${d}-z`, n: dn(d), sub: d + ' Meter' }))], ['Driftzonen', ZONES.map(([n, r], i) => ({ id: `z${i}-p`, n, sub: r }))], ['Blitzer', TRAPS.map(([n, r], i) => ({ id: `t${i}-v`, n, sub: r }))],
];
export const TAFELN = GRUPPEN.flatMap(g => g[1]);
const zeit = id => id.endsWith('-z'), besser = (id, a, b) => zeit(id) ? a < b : a > b;
export const wert = (id, w) => zeit(id) ? `${Math.floor(w / 60000)}:${(w % 60000 / 1000).toFixed(3).padStart(6, '0').replace('.', ',')}` : id.endsWith('-v') ? nf(w) + ' km/h' : nf(w);
export const sauber = s => String(s).replace(/[@<>\p{C}]/gu, '').replace(/\s+/g, ' ').trim().slice(0, 20).trim();
const teile = (L, n) => Array.from({ length: Math.ceil(L.length / n) }, (_, i) => L.slice(i * n, i * n + n));
const lies = d => ({ uid: d.name.split('/').pop(), n: d.fields.n?.stringValue || '', w: +(d.fields.w?.integerValue || 0), a: d.fields.a?.stringValue || '' });

export const rang = {
  da: false, g: null, merk: {}, busy: 0,
  init(g) { this.g = g; try { this.lok = JSON.parse(localStorage.getItem(KEY)) || {}; } catch { this.lok = {}; } this.da = cloud.on && !!this.lok.da; if (cloud.on) this.probe(); },
  sichern() { try { localStorage.setItem(KEY, JSON.stringify(this.lok)); } catch { } },
  get r() { return this.g.save.rang; },
  get dabei() { return !!cloud.me && this.r.uid === cloud.me.uid && !!this.r.n; },
  // ---- Server ----
  pfad(id) { return base().replace(/^https:\/\/[^/]+\/v1\//, '') + `/bretter/${id}/fahrer/${cloud.me.uid}`; },
  async post(wo, body, ich) { return call(base() + wo, { method: 'POST', headers: { 'content-type': 'application/json', ...(ich ? { authorization: 'Bearer ' + await cloud.token() } : {}) }, body: JSON.stringify(body) }); },
  async probe() {
    try { await this.post('/bretter/b2-z:runQuery', { structuredQuery: { from: [{ collectionId: 'fahrer' }], limit: 1 } }); this.setDa(true); this.bald(); } catch (e) { if (e.status === 403) this.setDa(false); }
  },
  setDa(v) { if (this.da === v) return; this.da = v; this.lok.da = v ? 1 : 0; this.sichern(); if (this.g.ui.cur === 'home') this.g.ui.page('home'); },
  async tafel(id, neu) {                      // beste Einträge und der eigene Platz
    const m = this.merk[id]; if (m && !neu && Date.now() - m.t < ALT) return m;
    const L = (await this.post(`/bretter/${id}:runQuery`, { structuredQuery: { from: [{ collectionId: 'fahrer' }], orderBy: [{ field: { fieldPath: 'w' }, direction: zeit(id) ? 'ASCENDING' : 'DESCENDING' }], limit: ZEIGEN } })).filter(x => x.document).map(x => lies(x.document));
    L.forEach((x, i) => x.p = i && L[i - 1].w === x.w ? L[i - 1].p : i + 1);   // gleicher Wert, gleicher Platz
    let ich = null; if (this.dabei) { ich = L.find(x => x.uid === cloud.me.uid) || null; if (!ich && L.length === ZEIGEN) { ich = (await this.eigene([id])).get(id) || null; if (ich) ich.p = await this.platz(id, ich.w); } }
    return this.merk[id] = { t: Date.now(), L, ich };
  },
  async platz(id, w) { const r = await this.post(`/bretter/${id}:runAggregationQuery`, { structuredAggregationQuery: { structuredQuery: { from: [{ collectionId: 'fahrer' }], where: { fieldFilter: { field: { fieldPath: 'w' }, op: zeit(id) ? 'LESS_THAN' : 'GREATER_THAN', value: { integerValue: String(w) } } }, limit: WEIT }, aggregations: [{ alias: 'c', count: {} }] } }), c = +r[0].result.aggregateFields.c.integerValue; return c >= WEIT ? 0 : c + 1; },   // 0 = weiter hinten als gezählt
  async eigene(ids) { const M = new Map(); for (const T of teile(ids, 50)) for (const x of await this.post(':batchGet', { documents: T.map(id => this.pfad(id)) }, 1)) if (x.found) M.set(x.found.name.split('/').at(-3), lies(x.found)); return M; },
  // ---- Eigene Bestwerte ----
  merke(id, w, auto) { w = Math.round(w); const b = this.r.b[id]; if (!id || !(w > 0) || b && !besser(id, w, b[0])) return; this.r.b[id] = [w, auto]; this.bald(); },
  event(ev) { const e = ev.e, id = tafelVon(e); if (!id || e.type === 'drag') return; this.merke(id, zeit(id) ? ev.time * 1000 : ev.score, this.g.car.id); },
  alles() {                                   // gemerkte Werte plus Bestwerte aus Spielständen, die älter als die Rangliste sind
    const s = this.g.save, M = { ...s.rang.b }, add = (id, w, a = '') => { w = Math.round(w); if (w > 0 && (!M[id] || besser(id, w, M[id][0]))) M[id] = [w, a]; };
    for (const { id, e } of EV) { const v = s.done[e.id]?.v; if (v && !['race', 'duel'].includes(e.type)) add(id, zeit(id) ? v * 1000 : v); }
    ZONES.forEach((_, i) => add(`z${i}-p`, s.zones['z' + i]?.b || 0)); TRAPS.forEach((_, i) => add(`t${i}-v`, s.traps['t' + i] || 0)); for (const d of DISTS) add(`d${d}-z`, (s.drag[d]?.et || 0) * 1000, s.drag[d]?.car); return M;
  },
  bald(ms = 1500) { clearTimeout(this.timer); if (this.da && this.dabei) this.timer = setTimeout(() => this.senden().catch(e => console.warn('Rangliste', e.code || e.message)), ms); },
  senden() { return this.lauf ??= this.schick().finally(() => { this.lauf = null; }); },
  async schick() {
    if (!this.da || !this.dabei) return; const uid = cloud.me.uid, n = this.r.n, k = this.lok; if (k.uid !== uid) { k.uid = uid; k.s = {}; k.n = null; } k.s ??= {};
    const A = this.alles(), um = k.n !== n, ids = TAFELN.map(t => t.id).filter(id => um || A[id] && k.s[id] !== A[id][0]); if (!ids.length) return;
    const on = await this.eigene(ids), W = []; for (const id of ids) { const o = on.get(id), l = A[id]; if (!o && !l) continue; const neu = !o || l && besser(id, l[0], o.w); if (neu || o.n !== n) W.push({ id, w: neu ? l[0] : o.w, a: neu ? l[1] : o.a }); else if (l) k.s[id] = l[0]; }
    const ab = L => this.post(':commit', { writes: L.map(x => ({ update: { name: this.pfad(x.id), fields: { n: { stringValue: n }, w: { integerValue: String(x.w) }, a: { stringValue: x.a || '' } } }, updateTransforms: [{ fieldPath: 't', setToServerValue: 'REQUEST_TIME' }] })) }, 1);
    for (const T of teile(W, 10)) {
      if (!this.dabei || cloud.me.uid !== uid || this.r.n !== n) return;   // zwischendurch abgemeldet, ausgetragen oder umbenannt
      try { await ab(T); } catch (e) { if (e.status !== 403) throw e; for (const x of T) try { await ab([x]); } catch (f) { if (f.status !== 403) throw f; console.warn('Rangliste lehnt ab', x.id, x.w); } }   // ein unmöglicher Wert darf die anderen nicht aufhalten
      for (const x of T) { if (A[x.id]) k.s[x.id] = A[x.id][0]; delete this.merk[x.id]; }
    }
    k.n = n; this.sichern();
  },
  async rein(name) { this.r.uid = cloud.me.uid; this.r.n = name; this.r.nein = ''; this.merk = {}; this.g.persist(); clearTimeout(this.timer); await this.lauf?.catch(() => { }); await this.senden(); },
  async loeschen() { clearTimeout(this.timer); await this.lauf?.catch(() => { }); for (const T of teile(TAFELN, 10)) await this.post(':commit', { writes: T.map(t => ({ delete: this.pfad(t.id) })) }, 1); this.lok = { da: this.lok.da }; this.sichern(); this.merk = {}; },
  async raus() { const { uid, n } = this.r; this.r.uid = this.r.n = ''; try { await this.loeschen(); this.r.nein = uid; this.g.persist(); } catch (e) { this.r.uid = uid; this.r.n = n; throw e; } },
};
// Beim Löschen des Online-Kontos verschwinden auch die Einträge. Ohne veröffentlichte Regeln gibt es keine
cloud.weg = async () => { try { await rang.loeschen(); } catch (e) { if (e.status !== 403 || rang.da) throw e; } if (rang.g) Object.assign(rang.r, { uid: '', n: '' }); };

export function rangUI(UI) {
  const $ = s => document.querySelector(s), pl = p => p ? 'Platz ' + p : `Platz über ${WEIT}`;
  Object.assign(UI.prototype, {
    rangKnopf(id, t = 'Rangliste') { return rang.da && id ? `<button class="btn n" data-a="rl:${id}">${t}</button>` : ''; },
    rangOffen(t) { const g = this.g, e = t.e; return !e || e.ch < LEVELS || g.unlocked(e) || !!g.save.done[e.id]; },   // Endbosse und Cousengs Rennen nicht vorher verraten
    a_rl(id) { this.rvon = this.cur === 'rangname' ? this.rvon : this.cur; if (id && TAFELN.some(t => t.id === id)) this.rt = id; this.page('rang'); }, a_rt(id) { this.rt = id; this.page('rang'); const b = $('.rgt'); if (b) b.scrollTop = 0; }, a_rg(i) { this.a_rt(GRUPPEN[i][1].find(t => this.rangOffen(t)).id); },
    rangZu() { const v = this.rvon; this.page(['result', 'brief'].includes(v) ? v : this.g.mode === 'pause' ? 'pause' : 'home'); },
    p_rang() {
      if (!TAFELN.some(t => t.id === this.rt && this.rangOffen(t))) this.rt = GRUPPEN[1][1][0].id; const G = GRUPPEN.find(g => g[1].some(t => t.id === this.rt)), t = G[1].find(t => t.id === this.rt), A = rang.alles(), e = t.e, r = e && !e.area && !e.endlos ? new Route(this.g.map, e) : null;
      const kopf = !cloud.me ? `<p class="lead">Melde dich an, dann stehen auch deine Bestwerte hier.</p><div class="row">${this.gbtn('Mit Google anmelden')}</div>` : rang.dabei ? `<p class="lead">Du stehst hier als <b>${esc(rang.r.n)}</b>. <button class="lk2" data-a="rname">Name ändern</button></p>` : '<p class="lead">Du bist noch nicht dabei.</p><div class="row"><button class="btn" data-a="rname">In die Rangliste eintragen</button></div>';
      return `<div class="panel w">${this.hd('Rangliste')}<div class="tabs">${GRUPPEN.map((g, i) => g[1].some(x => this.rangOffen(x)) ? `<button class="${g === G ? 'on' : ''}" data-a="rg:${i}">${g[0]}</button>` : '').join('')}</div><div class="chs"><div class="chl">${G[1].filter(x => this.rangOffen(x)).map(x => `<button class="${x === t ? 'on' : ''}" data-a="rt:${x.id}"><span><b>${x.n}</b><small>${A[x.id] ? 'Du: ' + wert(x.id, A[x.id][0]) : x.sub}</small></span></button>`).join('')}</div><div class="bd rgt"><div class="rkopf"><h3>${t.n}</h3><p class="lead">${t.sub}${r ? `, ${(r.len / 1000).toFixed(1).replace('.', ',')} km` : ''}</p></div>${rang.dabei ? '' : kopf}<div id="rl" aria-live="polite"><p class="lead">Wird geladen</p></div>${rang.dabei ? kopf : ''}${e && this.rvon !== 'result' ? `<div class="row"><button class="btn s" data-a="ev:${e.id}" ${this.g.unlocked(e) ? '' : 'disabled'}>${this.g.unlocked(e) ? 'Hier fahren' : e.boss ? 'Duell noch gesperrt' : `Frei ab Level ${e.ch + 1}`}</button></div>` : ''}</div></div></div>`;
    },
    async x_rang() {
      const c = $('.chl'), o = c?.querySelector('.on'); if (o) { c.scrollLeft = o.offsetLeft - c.offsetLeft - 16; c.scrollTop = o.offsetTop - c.offsetTop - 60; }
      const id = this.rt, zeig = h => { if (this.cur === 'rang' && this.rt === id && $('#rl')) $('#rl').innerHTML = h; };
      try { if (rang.da && rang.dabei) await rang.senden().catch(() => { }); const { L, ich } = await rang.tafel(id), z = x => `<li class="${cloud.me && x.uid === cloud.me.uid ? 'du' : ''} ${x.p && x.p < 4 ? 'p' + x.p : ''}"><i>${x.p || '>' + WEIT}</i><span><b>${esc(x.n)}</b><small>${byId[x.a]?.n || ''}</small></span><em>${wert(id, x.w)}</em></li>`; zeig(L.length ? `<ol class="rl">${L.map(z).join('')}${ich && !L.includes(ich) ? '<li class="mehr">···</li>' + z(ich) : ''}</ol>` : '<p class="lead">Hier steht noch niemand. Der erste Eintrag wartet auf dich.</p>'); }
      catch (e) { console.warn('Rangliste', e.code || e.message); zeig(`<p class="lead">${e.status === 0 ? 'Keine Verbindung. Die Rangliste braucht Internet.' : e.status === 429 ? 'Heute ist sehr viel los. Versuch es später noch einmal.' : 'Die Rangliste lässt sich gerade nicht laden.'}</p><div class="row"><button class="btn s" data-a="rt:${id}">Noch einmal versuchen</button></div>`); }
    },
    // Zustimmung und Name, vor dem ersten Eintrag und zum Ändern
    a_rname() { if (this.cur !== 'rang') this.rvon = this.cur; this.rzur = this.cur; this.sureR = 0; this.page('rangname'); },
    p_rangname() {
      const d = rang.dabei; return `<div class="card"><h2>${d ? 'Dein Name in der Rangliste' : 'In die Rangliste'}</h2><p class="lead">Alle Spieler sehen diesen Namen, deine Bestwerte und das Auto dazu. Deine E-Mail-Adresse sieht niemand.</p>${d ? '' : '<p class="lead">Deine bisherigen Bestwerte werden mit eingetragen, neue kommen danach automatisch dazu.</p>'}<div class="lab"><label for="rn">Öffentlicher Name</label><em>2 bis 20 Zeichen</em></div><input type="text" id="rn" maxlength="20" autocomplete="off" value="${esc(d ? rang.r.n : sauber(cloud.me?.name || this.g.save.name || ''))}"><div class="row"><button class="btn" data-a="rja">${d ? 'Speichern' : 'Eintragen'}</button><button class="btn n" data-a="rab">Abbrechen</button>${d ? `<button class="btn n" data-a="rraus">${this.sureR ? 'Wirklich austragen?' : 'Aus der Rangliste entfernen'}</button>` : ''}</div></div>`;
    },
    a_rab() { const z = this.rzur; if (!rang.dabei && cloud.me && z === 'result') { rang.r.nein = cloud.me.uid; this.g.persist(); } this.page(z === 'rang' || z === 'result' || z === 'settings' ? z : 'home'); },
    async a_rja() {
      if ($('#rn').value.includes('@')) { this.toast('Bitte keine E-Mail-Adresse, den Namen sehen alle'); $('#rn').focus(); return; } const n = sauber($('#rn').value); if (n.length < 2) { this.toast('Der Name braucht mindestens zwei Zeichen'); $('#rn').focus(); return; } if (!cloud.me || this.rlauf) return; this.rlauf = 1; const b = $('[data-a=rja]'); b.disabled = true; b.textContent = 'Wird eingetragen';
      try { await rang.rein(n); this.toast(`Du stehst jetzt als ${n} in der Rangliste`); } catch (e) { console.warn('Rangliste', e.code || e.message); this.toast('Gerade keine Verbindung. Dein Eintrag wird nachgereicht.'); } this.rlauf = 0; if (this.cur === 'rangname') this.a_rab();
    },
    async a_rraus() { if (!this.sureR) { this.sureR = 1; this.page('rangname'); return; } if (this.rlauf) return; this.rlauf = 1; try { await rang.raus(); this.toast('Deine Einträge sind gelöscht'); } catch { this.toast('Das Löschen hat nicht geklappt. Versuch es bitte noch einmal.'); } this.rlauf = this.sureR = 0; if (this.cur === 'rangname') this.a_rab(); },
    rangKonto() { return !rang.da || !cloud.me ? '' : `<p style="margin:12px 0 10px">${rang.dabei ? `In der Rangliste stehst du als <b>${esc(rang.r.n)}</b>.` : 'In der Rangliste stehst du noch nicht.'}</p><button class="btn n" data-a="rname">${rang.dabei ? 'Name ändern oder austragen' : 'In die Rangliste eintragen'}</button>`; },
    // Ergebnisseite: Platz nachreichen, sobald der Server geantwortet hat
    async x_result() {
      const ev = this.res[0], id = tafelVon(ev.e), e = $('#rz'); if (!e || !rang.da || !id) return; if (!rang.dabei) { if (!cloud.me || rang.r.nein !== cloud.me.uid) e.innerHTML = cloud.me ? '<button class="lk2" data-a="rname">Mit deinen Bestwerten in die Online-Rangliste</button>' : '<button class="lk2" data-a="login">Mit Google anmelden und in die Online-Rangliste kommen</button>'; return; }
      try { await rang.senden(); const { ich } = await rang.tafel(id); if (ich && this.cur === 'result' && this.res[0] === ev && $('#rz')) $('#rz').innerHTML = `Online-Rangliste: <b>${pl(ich.p)}</b> mit ${wert(id, ich.w)}`; } catch (x) { console.warn('Rangliste', x.code || x.message); }
    },
  });
}
