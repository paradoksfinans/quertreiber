// Immobilien: Garagen, Stellplätze, Zuordnung der Autos. Reine Daten und Regeln, ohne Grafik.
// Stand: save.est = { id: Ausbaustufe }, car.at = id der Garage oder YARD, save.till = Eintrittsgelder in der Kasse
import { byId } from './cars.js';
export const YARD = 'platz';                       // Abstellplatz bei Gökhan: für gewonnene Autos ohne Stellplatz
// slots je Ausbaustufe, up = Preise der Erweiterungen, fee = Eintritt je Minute als Anteil am Wert der ausgestellten Autos
// site: Gebäude (Mitte, Drehung: Tor zeigt nach +z, Breite, Tiefe, Höhe, Tore), mark: Säule auf der Straße, lot: Haus, das dafür entfällt
export const PLACES = [
  { id: 'hof', n: 'Hinterhofgarage', o: 'Unterstadt', price: 0, slots: [2, 3, 4], up: [9000, 18000], fee: 0, look: 'ziegel', col: 0xff4a12, d: 'Klein, trocken, gehört dir. Hier hat alles angefangen, und die Tür klemmt nur bei Regen.', site: { x: -86, z: 508, ry: Math.PI / 2, w: 17, d: 13, h: 4.6, n: 3 }, mark: [-64, 508], lot: [-88, 508] },
  { id: 'eck', n: 'Eckgarage am Park', o: 'Weststadt', price: 28000, slots: [3, 4, 5], up: [13000, 22000], fee: 0, look: 'putz', col: 0x2db7ff, d: 'Drei Tore, ein Kompressor und ein Nachbar, der schlecht hört. Besser wird es in der Innenstadt nicht.', site: { x: -334, z: 444, ry: Math.PI / 2, w: 24, d: 15, h: 5, n: 4 }, mark: [-304, 444], lot: [-336, 444] },
  { id: 'box', n: 'Rennbox Kurve 9', o: 'Am Autodrom', price: 62000, slots: [4, 6, 8], up: [26000, 38000], fee: .0002, look: 'metall', col: 0xffc227, d: 'Eine echte Box direkt an der Rennstrecke. An Renntagen zahlen Besucher ein paar Euro, um deine Autos zu sehen.', site: { x: -650, z: 743, ry: 0, w: 27, d: 13, h: 5.4, n: 5 }, mark: [-650, 762] },
  { id: 'halle', n: 'Lagerhalle Nordkai', o: 'Hafen', price: 125000, slots: [8, 11, 14], up: [55000, 80000], fee: 0, look: 'metall', col: 0x39ff88, d: 'Früher Bananen, bald Autos. Die Halle hat mehr Platz, als du heute glaubst zu brauchen.', site: { x: 810, z: 666, ry: 0, w: 58, d: 26, h: 9.5, n: 8 }, mark: [810, 694], lot: [810, 666] },
  { id: 'glas', n: 'Glashaus', o: 'Innenstadt', price: 260000, slots: [6, 9, 12], up: [90000, 130000], fee: .0006, look: 'glas', col: 0xff2a6d, d: 'Ausstellungshalle mit Glasfront, mitten in der Stadt. Die Leute zahlen Eintritt, und je teurer deine Autos sind, desto mehr kommt in die Kasse.', site: { x: 27, z: 636, ry: Math.PI / 2, w: 38, d: 20, h: 7.5, n: 6 }, mark: [56, 636], lot: [24, 636] },
];
export const placeBy = Object.fromEntries(PLACES.map(p => [p.id, p]));
export const owns = (s, id) => s.est[id] !== undefined;
export const slotsOf = (s, id) => owns(s, id) ? placeBy[id].slots[s.est[id]] : 0;
export const carsAt = (s, id) => s.cars.filter(c => c.at === id);
export const capacity = s => PLACES.reduce((a, p) => a + slotsOf(s, p.id), 0);
export const freeAt = (s, id) => slotsOf(s, id) - carsAt(s, id).length;
export const freeSlots = s => PLACES.reduce((a, p) => a + Math.max(0, freeAt(s, p.id)), 0);
export const nextUp = (s, id) => owns(s, id) && s.est[id] < placeBy[id].up.length ? { price: placeBy[id].up[s.est[id]], plus: placeBy[id].slots[s.est[id] + 1] - placeBy[id].slots[s.est[id]] } : null;
// Lohnt sich für den Kauf als Nächstes: der billigste Weg zu mehr Platz
export function cheapest(s) { const L = []; for (const p of PLACES) { const u = nextUp(s, p.id); if (u) L.push({ p, price: u.price, plus: u.plus, up: 1 }); else if (!owns(s, p.id)) L.push({ p, price: p.price, plus: p.slots[0] }); } return L.sort((a, b) => a.price - b.price)[0] || null; }
// Jedem Auto einen Platz geben. Autos ohne freien Stellplatz warten auf dem Abstellplatz und rücken nach; keines geht verloren.
export function settle(s) {
  for (const id in s.est) if (!placeBy[id]) delete s.est[id]; s.est.hof ??= 0; const cur = s.cars[s.cur], n = {}, moved = [], order = cur ? [cur, ...s.cars.filter(c => c !== cur)] : s.cars, wait = [];
  for (const c of order) if (owns(s, c.at) && (n[c.at] || 0) < slotsOf(s, c.at)) n[c.at] = (n[c.at] || 0) + 1; else wait.push(c);
  for (const c of wait) { const p = PLACES.find(p => (n[p.id] || 0) < slotsOf(s, p.id)); if (p) { if (c.at === YARD) moved.push([c, p]); c.at = p.id; n[p.id] = (n[p.id] || 0) + 1; } else c.at = YARD; }
  if (cur?.at === YARD) { const k = s.cars.find(c => c.at !== YARD); if (k) { cur.at = k.at; k.at = YARD; } }
  return moved;
}
// Spielstände von vor den Immobilien: so viel Platz schenken, dass jedes vorhandene Auto untergebracht ist
export function house(s) { while (capacity(s) < s.cars.length) { const k = cheapest(s); if (!k) break; s.est[k.p.id] = k.up ? s.est[k.p.id] + 1 : 0; } settle(s); }
export function swapIn(s, i) { const c = s.cars[i], k = s.cars[s.cur]; if (!c || c.at !== YARD || !k) return; c.at = k.at; k.at = YARD; s.cur = i; }
export function move(s, c, id) { if (!owns(s, id) || c.at === id || freeAt(s, id) < 1) return false; c.at = id; return true; }
export const where = c => c.at === YARD ? 'wartet bei Gökhan auf dem Hof, bis ein Stellplatz frei ist.' : `steht jetzt hier: ${placeBy[c.at].n}.`;
// Eintritt: Rennbox und Glashaus verdienen, solange gefahren wird. Die Kasse fasst eine halbe Stunde.
export const perMin = (s, id) => owns(s, id) ? carsAt(s, id).reduce((a, c) => a + byId[c.id].price, 0) * placeBy[id].fee : 0;
export const income = s => PLACES.reduce((a, p) => a + perMin(s, p.id), 0);
export function earn(s, dt) { const m = income(s); if (m && s.till < m * 30) s.till = Math.min(m * 30, s.till + m * dt / 60); }
