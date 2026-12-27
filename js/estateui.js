// Seiten rund um Garagen: Stellplätze, Ausstellung, Immobilien. Hängt sich an die Oberfläche aus ui.js.
import { byId } from './cars.js';
import { carStats } from './physics.js';
import { HINTS } from './story.js';
import { PLACES, YARD, placeBy, owns, slotsOf, carsAt, capacity, freeAt, freeSlots, nextUp, cheapest, swapIn, move, perMin, income, settle } from './estate.js';
const nf = n => Math.round(n).toLocaleString('de-DE'), eur = n => nf(n) + ' €', css = n => '#' + n.toString(16).padStart(6, '0'), pl = n => n === 1 ? '1 Stellplatz' : nf(n) + ' Stellplätze';
export function estateUI(UI) {
  Object.assign(UI.prototype, {
    // Kurzfassung für das Hauptmenü
    parked() { const s = this.g.save; return `${s.cars.length} ${s.cars.length === 1 ? 'Auto' : 'Autos'}, ${pl(capacity(s))}`; },
    full() { return freeSlots(this.g.save) < 1; },
    p_garage() {
      const g = this.g, s = g.save, yard = carsAt(s, YARD), P = PLACES.filter(p => owns(s, p.id)); if (this.pl !== 'immo' && !(this.pl === YARD ? yard.length : owns(s, this.pl))) this.pl = g.car.at; const t = this.pl, tabs = [...P.map(p => [p.id, p.n, `${carsAt(s, p.id).length}/${slotsOf(s, p.id)}`]), ...(yard.length ? [[YARD, 'Gökhans Hof', yard.length]] : []), ['immo', 'Immobilien', '']];
      return `<div class="panel">${this.hd('Garage')}<div class="tabs">${tabs.map(([k, n, c]) => `<button class="${k === t ? 'on' : ''}" data-a="place:${k}">${n}${c ? ` <small>${c}</small>` : ''}</button>`).join('')}</div><div class="bd">${t === 'immo' ? this.immo() : t === YARD ? this.yard(yard) : this.hall(placeBy[t])}</div></div>`;
    },
    row(c, on, note, a) { return this.carRow({ ...byId[c.id], col: c.vis.color, hp: Math.round(carStats(byId[c.id], c).hp) }, on, note, a); },
    hall(p) {
      const g = this.g, s = g.save, c = g.car, L = carsAt(s, p.id), f = freeAt(s, p.id), here = c.at === p.id, u = nextUp(s, p.id), to = PLACES.filter(q => q.id !== p.id && owns(s, q.id)), m = perMin(s, p.id);
      return `${L.map(x => this.row(x, x === c, x === c ? 'gewählt' : '', 'pick:' + s.cars.indexOf(x))).join('')}${f > 0 ? `<button class="car frei" data-a="go:shop"><i></i><b>${f === 1 ? 'Ein freier Stellplatz' : f + ' freie Stellplätze'}</b><span>+</span><small>Im Autohaus umsehen</small></button>` : ''}
      ${here ? `<div style="height:16px"></div>${this.stats(g.spec, c)}<p class="lead">${nf(c.km)} km gefahren, beste Kette ${nf(c.best)} Punkte.</p><div class="row go"><button class="btn" data-a="go:tune">Tunen</button><button class="btn n" data-a="sell" ${s.cars.length < 2 ? 'disabled' : ''}>${this.sure ? 'Wirklich verkaufen?' : 'Verkaufen für ' + eur(this.worth())}</button></div>${to.length ? `<div class="lab">Umparken</div><div class="opts">${to.map(q => `<button data-a="park:${q.id}" ${freeAt(s, q.id) < 1 ? 'disabled' : ''}>${q.n}<small>${freeAt(s, q.id) < 1 ? 'voll' : freeAt(s, q.id) + ' frei'}</small></button>`).join('')}</div>` : ''}` : L.length ? '<p class="lead">Tippe auf ein Auto, um es auszuwählen und damit zu fahren.</p>' : '<p class="lead">Hier steht noch nichts. Parke ein Auto um oder kauf dir eins dazu.</p>'}
      ${m ? `<p class="lead">Besucher zahlen hier gerade ${eur(m)} Eintritt je Fahrminute.</p>` : ''}${u ? `<div class="row"><button class="btn s" data-a="extend:${p.id}">Ausbauen: +${u.plus} für ${eur(u.price)}</button></div>` : ''}`;
    },
    yard(L) {
      const s = this.g.save, c = this.g.car; this.meint ||= ['gokhan', 'naja', `${L.length === 1 ? 'Eins deiner Autos steht' : L.length + ' deiner Autos stehen'} bei mir im Hof. Kostet nichts, aber glücklich sind sie da nicht.`]; return `<p class="lead">Diese Autos gehören dir, haben aber keinen Stellplatz. Gökhan passt kostenlos auf sie auf. Wird ein Platz frei, rollt das nächste von selbst hinein.</p>${L.map(x => { const i = s.cars.indexOf(x); return `<div class="up"><b>${byId[x.id].n}</b><small>${byId[x.id].y}, ${nf(carStats(byId[x.id], x).hp)} PS</small><button class="btn" data-a="swapin:${i}">Tauschen</button></div>`; }).join('')}<p class="lead">Beim Tauschen kommt dafür dein gewähltes Auto auf den Hof: ${byId[c.id].n}.</p><div class="row"><button class="btn s" data-a="place:immo">Mehr Platz kaufen</button></div>`;
    },
    immo() {
      const s = this.g.save, n = s.cars.length, k = capacity(s), ch = cheapest(s), I = income(s), say = freeSlots(s) > 0 ? (n < 3 ? 'Eine Garage reicht für den Anfang. Aber du wirst Autos gewinnen, und die wollen alle irgendwo schlafen.' : 'Du hast noch Platz. Ein freier Stellplatz ist für mich wie ein leeres Schaufenster, also denk an mich.') : ch ? `Bei dir ist alles voll. Am günstigsten kommst du so weg: ${ch.p.n}${ch.up ? ' ausbauen' : ''}, ${pl(ch.plus)} mehr für ${eur(ch.price)}.` : 'Dir gehört jede Garage der Stadt. Ich hab nichts mehr, was ich dir verkaufen könnte. Schrecklich.';
      this.meint ||= ['selim', freeSlots(s) > 0 ? 'ruhig' : ch ? 'naja' : 'gut', say]; return `<p class="lead" style="margin-top:14px">${n} ${n === 1 ? 'Auto' : 'Autos'}, ${pl(k)}.</p>${I || s.till >= 1 ? `<div class="up"><b>Kasse: ${eur(Math.floor(s.till))}</b><small>${eur(I)} Eintritt je Fahrminute, die Kasse fasst eine halbe Stunde.</small><button class="btn" data-a="till" ${s.till < 1 ? 'disabled' : ''}>Abholen</button></div>` : ''}${PLACES.map(p => { const own = owns(s, p.id), u = nextUp(s, p.id), pr = own ? u?.price : p.price; return `<div class="im ${this.im === p.id ? 'on' : ''}" id="im-${p.id}" style="--c:${css(p.col)}"><b>${p.n}</b><em>${own ? `${carsAt(s, p.id).length} von ${slotsOf(s, p.id)} belegt` : pl(p.slots[0])}</em><small>${p.o}. ${p.d}</small><small>${own ? u ? '' : 'Voll ausgebaut.' : `Ausbaubar auf ${p.slots.at(-1)} Stellplätze.`}</small><div class="row">${own ? u ? `<button class="btn" data-a="extend:${p.id}" ${s.money < pr ? 'disabled' : ''}>+${u.plus} für ${eur(pr)}</button>` : '' : `<button class="btn" data-a="estate:${p.id}" ${s.money < pr ? 'disabled' : ''}>${s.money < pr ? 'Es fehlen ' + eur(pr - s.money) : 'Kaufen für ' + eur(pr)}</button>`}${own ? `<button class="btn n" data-a="place:${p.id}">Autos zeigen</button>` : `<button class="btn n" data-a="look:${p.id}">Innen ansehen</button>`}<button class="btn n" data-a="drive:${p.id}">Hinfahren</button></div></div>`; }).join('')}`;
    },
    x_garage() {                                // rechts steht die Halle mit allen Autos dieser Garage
      const g = this.g, t = this.pl, id = t === 'immo' ? this.im || g.car.at : t === YARD ? g.car.at : t; if (this.prev !== 'garage') Object.assign(g.garage.goal, { yaw: .4, pitch: .16, dist: 7.4 }); g.hall.sync(g.save, id, t === 'immo' ? null : g.car); if (this.imGo) { this.imGo = 0; document.getElementById('im-' + this.im)?.scrollIntoView({ block: 'start' }); }
      const on = document.querySelector('.tabs .on'); if (on) on.parentNode.scrollLeft = on.offsetLeft - on.parentNode.offsetLeft - 22;
    },
    a_place(t) { this.sure = 0; if (t !== this.pl) { this.pl = t; this.im = ''; const o = this.g.garage.goal; o.yaw = .4; o.pitch = .16; o.dist = 7.4; } this.page('garage'); document.querySelector('.bd').scrollTop = 0; },
    a_look(id) { this.im = id; this.page('garage'); },
    a_pick(i) { this.sure = 0; const g = this.g, c = g.save.cars[+i]; if (!c || c.at === YARD) return; g.setCar(+i); this.pl = c.at; g.persist(); this.page('garage'); },
    a_swapin(i) { const g = this.g; swapIn(g.save, +i); g.setCar(g.save.cur); this.pl = g.car.at; g.persist(); this.toast(`${g.spec.n} steht jetzt in deiner Garage`); this.page('garage'); },
    a_park(id) { const g = this.g; if (!move(g.save, g.car, id)) return; g.persist(); this.pl = id; this.toast(`Umgeparkt: ${placeBy[id].n}`); this.page('garage'); },
    a_sell() { if (!this.sure) { this.sure = 1; return this.page('garage'); } this.sure = 0; const g = this.g, s = g.save, at = g.car.at; if (s.cars.length < 2) return; s.money += this.worth(); s.cars.splice(s.cur, 1); s.cur = 0; settle(s).forEach(m => this.rolled(m)); const i = s.cars.findIndex(c => c.at === at); s.cur = i >= 0 ? i : s.cars.findIndex(c => c.at !== YARD); g.snd.cash(); g.setCar(s.cur); g.persist(); this.pl = g.car.at; this.page('garage'); },
    rolled([c, p]) { this.toast(`Platz frei: ${byId[c.id].n} steht jetzt hier: ${p.n}`); },
    a_estate(id) { const g = this.g, p = placeBy[id]; if (owns(g.save, id) || !this.pay(p.price)) return; g.save.est[id] = 0; this.toast(`${p.n} gehört dir: ${pl(p.slots[0])} mehr`); g.snd.win(); g.persist(); this.meint = ['selim', 'gut', `Glückwunsch! ${p.n}, ${p.o}. Der Schlüssel klemmt ein bisschen, das nennt man Charakter.`]; this.pl = 'immo'; this.im = id; this.page('garage'); },
    a_extend(id) { const g = this.g, u = nextUp(g.save, id); if (!u || !this.pay(u.price)) return; g.save.est[id]++; this.toast(`${placeBy[id].n}: ${pl(u.plus)} mehr`); g.persist(); if (this.pl === 'immo') this.im = id; this.page('garage'); },
    a_till() { const s = this.g.save, m = Math.floor(s.till); if (m < 1) return; s.money += m; s.till = 0; this.g.snd.cash(); this.g.persist(); this.toast('+' + eur(m) + ' Eintritt'); this.page('garage'); },
    a_drive(id) { this.a_jump(this.g.marks.findIndex(m => m.kind === 'immo' && m.id === id)); },
    a_places() { this.pl = 'immo'; this.im = ''; const g = this.g; g.garage.spin = false; g.garage.view('all'); this.page('garage'); },
    // Aus der offenen Welt: eigene Garage betreten oder Angebot ansehen
    visit(id) { const g = this.g; if (owns(g.save, id)) this.pl = id; else { this.pl = 'immo'; this.im = id; this.imGo = 1; } g.toMenu('garage'); },
  });
  HINTS.push(
    ['voll', g => freeSlots(g.save) < 1 && g.t > 40, 'selim', 'Deine Garage ist voll. Neue Autos brauchen einen Stellplatz. Im Menü unter Garage findest du Immobilien, oder du fährst an ein Tor mit dem Schild Zu verkaufen.'],
    ['hof', g => carsAt(g.save, YARD).length > 0, 'gokhan', 'Dein neues Auto steht bei mir auf dem Hof, bei dir war ja kein Platz mehr. Keine Sorge, ich passe auf. Tauschen kannst du es in der Garage jederzeit.'],
  );
}
// Einträge für G.marks
export const estateMarks = g => PLACES.map(p => ({ kind: 'immo', id: p.id, x: p.mark[0], z: p.mark[1], n: p.n, ico: 'G', col: '#c8f04a', get sub() { return owns(g.save, p.id) ? `Deine Garage, ${carsAt(g.save, p.id).length} von ${slotsOf(g.save, p.id)} Plätzen belegt` : `Zu verkaufen für ${eur(p.price)}, ${pl(p.slots[0])}`; }, get lab() { return owns(g.save, p.id) ? `${p.n} betreten` : `${p.n} ansehen`; }, go: () => g.ui.visit(p.id) }));
