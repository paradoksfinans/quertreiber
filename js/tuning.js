// Katalog der optischen Tuningteile: Name, Auswahl, Preise, Blickrichtung in der Werkstatt.
// Gebaut wird in carbody.js (alte Teile), anbau.js (neue Teile) und carmodel.js (Lack, Glas, Räder).
// Schlüssel dürfen nicht auf eine Ziffer enden (Ausnahme roof2): im Spielstand steht Schlüssel + Nummer.
import { OWN } from './ownbody.js';
import { passform } from './anbau.js';
import { HAND } from './teilhand.js';

export const PARTS = {
  // Karosserie
  kit: ['Karosserie-Kit', ['Serie', 'Street-Verbreiterung', 'Verschraubte Backen', 'Kastenbacken', 'Rallye, schwarz'], [0, 6500, 14000, 11500, 8200], 'all'],
  lip: ['Frontlippe', ['Ohne', 'Dezent', 'Mit Finnen', 'Canards', 'Rennsplitter mit Streben', 'Doppelte Canards'], [0, 700, 1500, 2900, 3900, 3300], 'front'],
  skirt: ['Schweller', ['Ohne', 'Carbon', 'Mit Winglets', 'Rennbretter mit Streben', 'Tief, in Wagenfarbe'], [0, 900, 1700, 2600, 1900], 'side'],
  diff: ['Diffusor', ['Ohne', 'Klein', 'Groß', 'Rennsport mit Regenlicht'], [0, 900, 2100, 3800], 'low'],
  spoiler: ['Heckflügel', ['Ohne', 'Abrisskante', 'Serienflügel', 'Carbonflügel', 'Zeitfahrflügel', 'Hoher Bügel', 'Entenbürzel', 'Schwanenhals', 'Doppeldecker', 'Blechbrett'], [0, 600, 900, 2200, 5200, 1600, 800, 4600, 3700, 450], 'wing'],
  rfl: ['Dachkante hinten', ['Serie', 'Dachlippe', 'Carbonflügel', 'Scheibenlamellen'], [0, 700, 1900, 1300], 'back'],
  hood: ['Motorhaube', ['Serie', 'Lüftungsschlitze', 'Lufthutze', 'Carbon', 'Offener Lader', 'Wärmeauslässe', 'Breite Rennhutze', 'Doppelhutze'], [0, 800, 1200, 2600, 4800, 1900, 2300, 1600], 'hood'],
  vent: ['Kotflügel', ['Serie', 'Schlitze', 'Carbonauslass', 'Lamellen oben'], [0, 700, 1600, 1400], 'fender'],
  exhaust: ['Auspuff', ['Serie', 'Zwei Kanonenrohre', 'Vier Endrohre', 'Mitte, dreist', 'Hochgezogen', 'Seitenrohre', 'Titan, blau angelassen', 'Schräge Kanone', 'Bambusrohre bis übers Dach'], [0, 900, 1800, 1400, 2600, 2900, 4200, 1500, 3500], 'low'],
  brow: ['Scheinwerferblende', ['Ohne', 'Böser Blick'], [0, 400], 'front'],
  // Anbau
  fin: ['Dachaufbau', ['Ohne', 'Haifischflosse', 'Wirbelfinnen', 'Dachhutze', 'LED-Balken', 'Dachträger', 'Ersatzrad und Kanister', 'Surfbrett', 'Dachbox', 'Schild „QUER“'], [0, 350, 600, 1400, 1700, 800, 1900, 1500, 1200, 500], 'roof'],
  bull: ['Frontbügel', ['Ohne', 'Rohrbügel', 'Rallye-Scheinwerfer', 'Bügel und Scheinwerfer'], [0, 1100, 1600, 2500], 'front'],
  tow: ['Abschleppschlaufe', ['Ohne', 'Vorn', 'Hinten', 'Vorn und hinten'], [0, 150, 150, 280], 'front'],
  flap: ['Schmutzfänger', ['Ohne', 'Schwarz', 'Akzentfarbe'], [0, 250, 350], 'side'],
  pins: ['Haubenhalter', ['Ohne', 'Schnellverschlüsse', 'Lederriemen'], [0, 200, 450], 'hood'],
  mirror: ['Spiegelkappen', ['Serie', 'Carbon', 'Chrom', 'Zweitfarbe', 'Schwarz'], [0, 600, 450, 250, 250], 'fender'],
  chrom: ['Zierteile und Endrohre', ['Serie', 'Schwarz glänzend', 'Gold', 'Kupfer', 'Akzentfarbe'], [0, 600, 1500, 1200, 700], 'front'],
  cage: ['Überrollkäfig', ['Ohne', 'Halber Käfig', 'Voller Käfig'], [0, 1800, 3600], 'cabin'],
  plst: ['Kennzeichenart', ['Weiß', 'Schwarz', 'Gelb', 'Carbon', 'Retro blau'], [0, 90, 90, 160, 120], 'back'],
  // Räder
  rimz: ['Felgengröße', ['Serie', 'Ein Zoll größer', 'Zwei Zoll größer', 'Ein Zoll kleiner'], [0, 900, 1800, 500], 'wheel'],
  rimf: ['Felgenlack', ['Seidenglanz', 'Hochglanz', 'Matt', 'Chrom', 'Eloxiert'], [0, 400, 400, 1900, 1100], 'wheel'],
  riml: ['Felgenhorn', ['Wie Felge', 'Poliert', 'Akzentfarbe', 'Schwarz'], [0, 700, 500, 400], 'wheel'],
  nuts: ['Radmuttern', ['Serie', 'Zentralverschluss', 'Lange Bolzen'], [0, 900, 350], 'wheel'],
  tyr: ['Reifenflanke', ['Schwarz', 'Weiße Schrift', 'Weißwand', 'Rote Linie', 'Akzentschrift'], [0, 300, 450, 250, 350], 'wheel'],
  disc: ['Bremsscheiben', ['Serie', 'Geschlitzt', 'Keramik gelocht'], [0, 800, 4500], 'wheel'],
  // Lack und Folie
  roof2: ['Dach', ['Wagenfarbe', 'Zweitfarbe', 'Carbon', 'Schwarz glänzend'], [0, 0, 1900, 700], 'roof'],
  banner: ['Scheibenkeil', ['Ohne', 'Schwarz mit Schrift', 'Akzentfarbe mit Schrift', 'Nur Schrift'], [0, 200, 200, 150], 'front'],
  deko: ['Türbeklebung', ['Ohne', 'Sponsorenpaket', 'Startnummer', 'Großer Schriftzug', 'Japan-Schriftzug', 'Rennstall komplett'], [0, 500, 300, 400, 400, 900], 'side'],
  // Licht und Scheiben
  glas: ['Scheibentönung', ['Serie', 'Fast klar', 'Dunkel', 'Tiefschwarz', 'Blau verspiegelt', 'Gold verspiegelt', 'Violett schimmernd'], [0, 150, 400, 600, 1300, 1600, 1500], 'cabin'],
  headt: ['Scheinwerferglas', ['Klar', 'Gelb', 'Rauchgrau', 'Blau'], [0, 250, 350, 300], 'front'],
  tailt: ['Rückleuchten', ['Serie', 'Abgedunkelt', 'Schwarz', 'Kirschrot'], [0, 350, 500, 300], 'back'],
  neonm: ['Unterbodenlicht: Effekt', ['Dauerlicht', 'Atmen', 'Regenbogen', 'Zweifarbig'], [0, 400, 900, 600], 'side'],
  wled: ['Felgenlicht', ['Ohne', 'Leuchtring'], [0, 1400], 'wheel'],
  smokem: ['Rauch: Effekt', ['Einfarbig', 'Zweifarbig', 'Regenbogen'], [0, 500, 1200], 'back'],
  flame: ['Auspuffflamme', ['Serie', 'Blau', 'Grün', 'Violett'], [0, 600, 600, 600], 'low'],
};
export const FINP = [0, 0, 1800, 1500, 6000, 3200, 1400, 5200, 4800, 7500, 3600, 900, 5600];
export const TABS = {
  Karosserie: ['kit', 'lip', 'skirt', 'diff', 'spoiler', 'rfl', 'hood', 'vent', 'exhaust', 'brow'],
  Anbau: ['fin', 'bull', 'tow', 'flap', 'pins', 'mirror', 'chrom', 'cage'],
};
// Welche Auswahl an welchem Auto Sinn ergibt
export function passt(sp, k, i) {
  if (!i) return true;
  if (sp.own) {                                          // fertige 3D-Modelle: gemessen in passform.js, Sonderfälle in teilhand.js
    const o = OWN[sp.id].parts?.[k], P = passform(sp.id), D = HAND[sp.id === 'tiger' ? 'macanturbo' : sp.id] || {}; if (o) return o.includes(i);
    if (['kit', 'lip', 'skirt', 'diff', 'spoiler', 'rfl', 'hood', 'vent', 'exhaust', 'fin', 'bull', 'tow', 'flap', 'pins', 'mirror', 'cage'].includes(k) && !P || k === 'brow') return false;
    const x = D.nicht?.[k]; if (x && (x === 1 || x.includes(i))) return false;
    if (D.offen && (k === 'rfl' || k === 'fin' || k === 'cage')) return false;
    if (k === 'mirror') return !!P.spiegel; if (k === 'rfl' && i === 3) return !!P.glasH && !sp.mid; if (k === 'exhaust' && !D.aus) return false;
    if (k === 'vent' && i === 3) return P.gh[0][0] - sp.fo > .15;
  }
  if (k === 'brow') return !sp.pop && (sp.det || []).some(d => d[0] === 'f' && d[1] === 'LAMP');
  if (k === 'hood' && i < 5) return !sp.mid;
  if (k === 'rfl' && i === 3) return !sp.noRear && !sp.soft;
  if (k === 'vent' && i === 3) return sp.gh[0][0] - sp.fo > .15;          // Platz zwischen Rad und Frontscheibe
  return true;
}
// 3D-Autos in alten Spielständen: gesperrte Teile nicht bauen, der Spielstand selbst bleibt unverändert
export function erlaubt(sp, v) {
  let o = v; for (const k of ['kit', 'lip', 'skirt', 'diff', 'spoiler', 'rfl', 'hood', 'vent', 'exhaust', 'fin', 'bull', 'tow', 'flap', 'pins', 'mirror', 'cage', 'banner']) if (v[k] && !passt(sp, k, v[k])) { if (o === v) o = { ...v }; o[k] = 0; }
  return o;
}
export const wahl = (sp, k) => PARTS[k][1].map((_, i) => i).filter(i => passt(sp, k, i));
// Grundwerte der neuen Teile, für alte und neue Spielstände gleich
export const NEU = { ...Object.fromEntries(['rfl', 'vent', 'brow', 'fin', 'bull', 'tow', 'flap', 'pins', 'mirror', 'chrom', 'cage', 'plst', 'rimz', 'rimf', 'riml', 'nuts', 'tyr', 'disc', 'banner', 'deko', 'glas', 'headt', 'tailt', 'neonm', 'wled', 'smokem', 'flame'].map(k => [k, 0])), color3: 0xe8331c, cageCol: 0xd8dadd, seatCol: 0x1c1c1f, amb: 0, wledCol: 0x05d9e8, btxt: 'QUERLENKER', dtxt: 'DRIFT', nr: '07' };

// Bewegtes Licht: Farbe des Unterbodenlichts und des Rauchs zu einem Zeitpunkt
const hsv = h => { const f = n => { const k = (n + h * 6) % 6; return Math.round(255 * (1 - Math.max(0, Math.min(k, 4 - k, 1)))); }; return f(5) << 16 | f(3) << 8 | f(1); };
export const regenbogen = t => hsv(((t % 1) + 1) % 1);
export function neonLook(v, t) {                         // [Farbe, Stärke]
  if (!v.neon) return [0, 0]; const m = v.neonm | 0;
  if (m === 1) return [v.neon, .35 + .65 * (.5 + .5 * Math.sin(t * 2.2))]; if (m === 2) return [regenbogen(t * .12), 1];
  if (m === 3) { const k = .5 + .5 * Math.sin(t * 1.4), a = v.neon, b = v.color3 ?? 0xe8331c, l = s => Math.round(((a >> s) & 255) * (1 - k) + ((b >> s) & 255) * k) << s; return [l(16) | l(8) | l(0), 1]; }
  return [v.neon, 1];
}
