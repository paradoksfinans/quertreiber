// Karriere, Rivalen, Aktivitäten in der offenen Welt
import { spline, BASE, CITY } from './map.js';
export const CHAPTERS = [
  { n: 'Parkplatz-Helden', rep: 0, t: 'Du hast ein altes Auto, wenig Geld und zu viel Zeit. Auf den Parkplätzen der Unterstadt fragt niemand nach dem Führerscheinpunktestand.', boss: { n: 'Mika „Kreide“ Lorenz', car: 'hase', col: 0xe8e337, say: ['Du parkst hier? Das ist mein Platz. Seit drei Jahren.', 'Eine Runde um den Block. Verlierst du, wischst du meine Felgen.'], win: 'Okay. Der Platz gehört dir. Aber das Autodrom… da fahren andere Kaliber.' } },
  { n: 'Lizenz zum Querfahren', rep: 1000, t: 'Das Autodrom Kurve 9 öffnet nachts für alle, die eine Startnummer bezahlen können. Hier zählt Linie, Winkel, Stil.', boss: { n: 'Ayla Demir', car: 'aquila80', col: 0x8a1cff, say: ['Ich habe dein Video gesehen. Netter Anfängerfehler in Kurve 4.', 'Zwei Runden. Ich zeig dir, wie man die Tür zumacht.'], win: 'Sauber. Ehrlich. Geh rauf zum Pass, die Kirschblüten sind gerade am Schönsten.' } },
  { n: 'Ruf des Drachenpasses', rep: 3000, t: '28 Kehren, eine Leitplanke, kein Netz. Am Drachenpass wird nicht geredet, da wird bergab gefahren.', boss: { n: 'Der alte Tofu-Fahrer', car: 'kaido86', col: 0xf4f4f0, vin: 3, up: 4, say: ['Meine Lieferung ist um vier. Es ist zehn vor.', 'Fahr mir nicht im Weg.'], win: '…Du hast den Becher nicht verschüttet. Respekt.' } },
  { n: 'Hafen der Haie', rep: 6500, t: 'Zwischen Containern und Kränen geht es um echtes Geld. Die Crew „Salzwasser“ hat hier noch nie verloren.', boss: { n: 'Viktor Brandt', car: 'marauder', col: 0x101014, say: ['Siebenhundert PS. Und du kommst mit dem da?', 'Dein Auto geht heute Nacht aufs Schiff.'], win: 'Nimm mein Geld. Aber sag keinem, wie knapp es war. War es doch, oder?' } },
  { n: 'Quertreiber', rep: 11500, t: 'Ein Abend, die ganze Stadt, die beste Fahrerin des Landes. Wer hier gewinnt, bekommt seinen Namen an die Wand am Gipfel.', boss: { n: 'Noor „Null-Grad“ Haddad', car: 'velox', col: 0x05d9e8, up: 5, say: ['Alle fahren schnell. Ganz wenige fahren schön.', 'Zeig mir, dass du zu den wenigen gehörst.'], win: 'Die Stadt gehört dir, Quertreiber. Pass gut auf sie auf.' } },
];
// Stadtkurse: Rasterkreuzungen [i,j]
const G = (i, j) => [CITY.x0 + i * 120, CITY.z0 + j * 120];
export function cityPts(L, closed) { const P = [], n = L.length; for (let k = 0; k < n; k++) { const a = G(...L[k]), p = k || closed ? G(...L[(k + n - 1) % n]) : null, q = k < n - 1 || closed ? G(...L[(k + 1) % n]) : null, off = (a, b, d) => { const l = Math.hypot(b[0] - a[0], b[1] - a[1]); return [a[0] + (b[0] - a[0]) / l * d, a[1] + (b[1] - a[1]) / l * d]; }; if (p) { P.push(off(a, p, 45), off(a, p, 13)); } else P.push(a); if (q) P.push(off(a, q, 13), off(a, q, 45)); } return P.filter((p, i) => !i || Math.hypot(p[0] - P[i - 1][0], p[1] - P[i - 1][1]) > 4); }
const E = (ch, id, type, n, o) => ({ ch, id, type, n, ...o });
// type: drift (Punkte auf Strecke), free (Punkte im Areal), time, race, duel
export const EVENTS = [
  E(0, 'a1', 'free', 'Donut-Schule', { area: [240, 540, 46], sec: 50, goal: [1500, 4000, 8000], tod: 21, d: 'Freies Driften auf dem Parkplatz. Handbremse ziehen, Gas stehen lassen.' }),
  E(0, 'a2', 'drift', 'Allee im Abendrot', { road: 'Ringallee', f: [.52, .74], tod: 18.3, d: 'Lange Bögen an der Promenade. Ideal für die ersten Übergänge.' }),
  E(0, 'a3', 'time', 'Pizza, noch warm', { city: [[1, 1], [1, 3], [3, 3], [3, 1], [5, 1], [5, 4]], tod: 22, wet: .8, d: 'Einmal quer durch die Stadt, bevor der Käse hart wird.' }),
  E(0, 'a4', 'race', 'Blockrunde', { city: [[2, 2], [4, 2], [4, 4], [2, 4]], loop: 1, laps: 2, ai: 3, tod: 23, wet: 1, d: 'Zwei Runden um vier Häuserblocks auf nasser Straße.' }),
  E(0, 'a5', 'free', 'Parkdeck Nord', { area: [-120, 900, 46], sec: 60, goal: [4000, 9000, 16000], tod: 0.5, wet: .9, d: 'Mehr Zeit, mehr Publikum, mehr Regenpfützen.' }),
  E(0, 'ab', 'duel', 'Der Platzhirsch', { city: [[1, 0], [5, 0], [5, 3], [1, 3]], loop: 1, laps: 2, ai: 1, boss: 1, tod: 22.5, wet: .6 }),
  E(1, 'b1', 'drift', 'Startnummer 9', { road: 'Autodrom Kurve 9', f: [0, .98], tod: 16.5, d: 'Eine volle Runde auf dem Autodrom. Jede Kurve zählt.' }),
  E(1, 'b2', 'time', 'Rundenrekord', { road: 'Autodrom Kurve 9', f: [0, .985], tod: 11, d: 'Hier hilft Grip. Oder Mut.' }),
  E(1, 'b3', 'race', 'Nachtsprint Kurve 9', { road: 'Autodrom Kurve 9', f: [0, 1], laps: 2, ai: 4, tod: 21.5, d: 'Fünf Autos, zwei Runden, Flutlicht.' }),
  E(1, 'b4', 'free', 'Containertanz', { area: [860, 780, 120], sec: 70, goal: [9000, 20000, 36000], tod: 19.3, d: 'Freies Driften im Hafen. Vorsicht, die Boxen geben nicht nach.' }),
  E(1, 'b5', 'drift', 'Rückwärtsgang im Kopf', { road: 'Autodrom Kurve 9', f: [.98, .1], tod: 20, wet: 1, d: 'Das Autodrom in Gegenrichtung und bei Nässe.' }),
  E(1, 'bb', 'duel', 'Tür an Tür', { road: 'Autodrom Kurve 9', f: [0, 1], laps: 2, ai: 1, boss: 1, tod: 23 }),
  E(2, 'c1', 'drift', 'Kirschblütenlauf', { road: 'Drachenpass', f: [.03, .36], tod: 17.8, d: 'Bergauf durch die ersten Kehren, während die Sonne sinkt.' }),
  E(2, 'c2', 'time', 'Gipfelexpress', { road: 'Drachenpass', f: [.02, .96], tod: 6.3, d: 'Vom Nordtor bis zum Torii. Sonnenaufgang inklusive.' }),
  E(2, 'c3', 'race', 'Westabfahrt', { road: 'Westabfahrt', f: [.03, .95], ai: 3, tod: 8, d: 'Schnelle Bögen talwärts. Bremsen ist freiwillig, aber ratsam.' }),
  E(2, 'c4', 'drift', 'Kiefernwald bei Nacht', { road: 'Kiefernweg', f: [.05, .5], tod: 1, d: 'Keine Laternen. Nur du, deine Scheinwerfer und Bäume.' }),
  E(2, 'c5', 'drift', 'Kehrenkönig', { road: 'Drachenpass', f: [.95, .5], tod: 14, d: 'Die obere Hälfte bergab. Hier trennt sich die Spreu.' }),
  E(2, 'cb', 'duel', 'Vier Uhr morgens', { road: 'Drachenpass', f: [.95, .04], ai: 1, boss: 1, tod: 4.9 }),
  E(3, 'd1', 'free', 'Kranballett', { area: [860, 780, 130], sec: 80, goal: [15000, 30000, 55000], tod: 22, wet: 1, d: 'Hafen, Regen, Flutlicht. Kette halten.' }),
  E(3, 'd2', 'race', 'Große Ringjagd', { road: 'Ringallee', f: [0, 1], laps: 1, ai: 4, tod: 23.5, wet: .5, d: 'Vier Kilometer Vollgas um die Stadt.' }),
  E(3, 'd3', 'time', 'Schmuggelroute', { road: 'Kiefernweg', f: [.97, .03], tod: 2, over: .8, wet: 1, d: 'Vom Hafen in die Berge, bei Regen.' }),
  E(3, 'd4', 'drift', 'Tal der Echos', { road: 'Nordwesttal', f: [.04, .9], tod: 18.9, d: 'Zwei Kilometer flüssige Kurven am Stück.' }),
  E(3, 'd5', 'race', 'Containerblock', { city: [[4, 1], [6, 1], [6, 5], [3, 5], [3, 3], [4, 3]], loop: 1, laps: 2, ai: 4, tod: 0, wet: 1, over: .7, d: 'Straßenrennen im Gewitterregen.' }),
  E(3, 'db', 'duel', 'Alles auf Schwarz', { road: 'Ringallee', f: [.3, 1.28], ai: 1, boss: 1, tod: 0.5, wet: .8 }),
  E(4, 'e1', 'drift', 'Der ganze Drache', { road: 'Drachenpass', f: [.95, .04], tod: 19.2, d: 'Der komplette Pass bergab, in einer Kette, wenn du kannst.' }),
  E(4, 'e2', 'race', 'Königsrunde', { road: 'Autodrom Kurve 9', f: [0, 1], laps: 3, ai: 4, tod: 21, wet: .9, d: 'Drei Runden gegen die besten vier.' }),
  E(4, 'e3', 'free', 'Finale Furioso', { area: [860, 780, 130], sec: 90, goal: [16000, 36000, 70000], tod: 18.8, d: 'Die Tribüne sind Kräne. Sie schauen genau hin.' }),
  E(4, 'e4', 'time', 'Gegen die Sonne', { road: 'Westabfahrt', f: [.96, .03], tod: 5.9, d: 'Bergauf, dem ersten Licht entgegen.' }),
  E(4, 'eb', 'duel', 'Null Grad', { road: 'Nordwesttal', f: [.04, .92], ai: 1, boss: 1, tod: 19.4 }),
];
export const TYPES = { drift: 'Driftwertung', free: 'Freestyle', time: 'Zeitfahren', race: 'Rennen', duel: 'Duell' };
export class Route {
  constructor(map, e) {
    this.map = map; this.loop = !!e.loop; this.laps = e.laps || 1; let S;
    if (e.city) { const { pts, ds } = spline(cityPts(e.city, e.loop), e.loop); S = pts.map(p => ({ x: p[0], z: p[1], y: BASE, hw: 7.2 })); this.ds = ds; }
    else { const r = map.road(e.road), [a, b] = e.f, dir = b > a ? 1 : -1, len = Math.abs(b - a) * r.len, n = Math.round(len / 4); this.ds = len / n; S = []; for (let i = 0; i <= n; i++) { const q = map.at(r, (a + (b - a) * i / n) * r.len); S.push({ x: q.x, z: q.z, y: q.y, hw: r.hw }); } if (r.closed && Math.abs(b - a) > .999) this.loop = true; }
    if (this.loop) S.pop(); const n = this.n = S.length; const at = i => this.loop ? S[(i + n) % n] : S[Math.max(0, Math.min(n - 1, i))];
    S.forEach((s, i) => { const a = at(i - 1), b = at(i + 1), l = Math.hypot(b.x - a.x, b.z - a.z) || 1; s.tx = (b.x - a.x) / l; s.tz = (b.z - a.z) / l; }); S.forEach((s, i) => { const a = at(i - 2), b = at(i + 2); s.k = (a.tx * b.tz - a.tz * b.tx) / (4 * this.ds); });
    this.S = S; this.lapLen = n * this.ds; this.len = this.loop ? this.lapLen * this.laps : (n - 1) * this.ds;
  }
  at(i) { return this.loop ? this.S[((i % this.n) + this.n) % this.n] : this.S[Math.max(0, Math.min(this.n - 1, i))]; }
  // Fortschritt t = {i} (fortlaufender Index) nachführen
  track(t, x, z) { let b = 1e9, bi = t.i; for (let k = -6; k <= 14; k++) { const s = this.at(t.i + k); if (!this.loop && (t.i + k < 0 || t.i + k >= this.n)) continue; const d = (s.x - x) ** 2 + (s.z - z) ** 2; if (d < b) { b = d; bi = t.i + k; } } if (b < 60 * 60) t.i = bi; t.d = Math.sqrt(b); t.s = t.i * this.ds; return t; }
  time(v, mu = 9) { let T = 0; const n = this.loop ? this.n * this.laps : this.n, V = []; for (let i = 0; i < n; i++) V.push(Math.min(v, Math.sqrt(mu / Math.max(1e-4, Math.abs(this.at(i).k))))); V[0] = 6; for (let i = 1; i < n; i++) V[i] = Math.min(V[i], Math.sqrt(V[i - 1] ** 2 + 2 * 4.2 * this.ds)); for (let i = n - 2; i >= 0; i--) V[i] = Math.min(V[i], Math.sqrt(V[i + 1] ** 2 + 2 * 7 * this.ds)); for (const q of V) T += this.ds / q; return T; }
}
export const ZONES = [['Promenadenbogen', 'Ringallee', .4, .54], ['Nordkurve', 'Ringallee', .06, .16], ['Blütenkehren', 'Drachenpass', .1, .32], ['Drachenrücken', 'Drachenpass', .5, .75], ['Westschwünge', 'Westabfahrt', .3, .6], ['Kiefernslalom', 'Kiefernweg', .3, .52], ['Talachter', 'Nordwesttal', .25, .55], ['Kurve 9', 'Autodrom Kurve 9', .3, .6]];
export const TRAPS = [['Hafenblitzer', 'Ringallee', .25, 150], ['Oststraße', 'Oststraße', .5, 160], ['Strandblitzer', 'Ringallee', .66, 175], ['Talsohle', 'Nordwesttal', .68, 150], ['Waldgerade', 'Kiefernweg', .72, 155], ['Westgerade', 'Ringallee', .87, 185], ['Passausfahrt', 'Drachenpass', .015, 120], ['Rutsche', 'Westabfahrt', .42, 165]];
