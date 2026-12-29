// Karriere, Rivalen, Aktivitäten in der offenen Welt
import { spline, BASE, CITY } from './map.js';
// Level 1 bis 7 mit Boss, danach die drei Endbosse (final). who = Figur aus story.js
export const CHAPTERS = [
  { n: 'Parkplatz-Helden', rep: 0, t: 'Du hast ein altes Auto, wenig Geld und zu viel Zeit. Auf den Parkplätzen der Unterstadt fängt jeder klein an, und Emre passt auf, dass es so bleibt.', boss: { who: 'emre', n: 'Emre', car: 'kontor500', sk: -.28, col: 0x0c0c0e, vin: 0, say: ['Der Parkplatz gehört mir. Frag die Pylonen.', 'Zwei Runden um den Block. Verlierst du, parkst du ab morgen woanders.'], win: 'Okay, okay. Der Platz ist deiner. Aber im Autodrom fährt Mert Kaan, und der lacht nicht nur so.' } },
  { n: 'Lizenz zum Querfahren', rep: 1000, t: 'Das Autodrom Kurve 9 öffnet nachts für alle, die eine Startnummer bezahlen können. Hier zählt Linie, Winkel, Stil. Und Mert Kaan hat von allem zu viel.', boss: { who: 'mertkaan', n: 'Mert Kaan', car: 'hase6', sk: -.03, col: 0x68696d, vin: 0, say: ['Ich hab dein Video gesehen. Kurve 4 war mutig. Falsch, aber mutig.', 'Zwei Runden, Tür an Tür. Lächeln nicht vergessen, da hängt eine Kamera.'], win: 'Bruder! Das war sauber. Geh rauf zum Pass, Metehan rechnet da oben schon mit dir. Wörtlich.' } },
  { n: 'Ruf des Drachenpasses', rep: 3000, t: '28 Kehren, eine Leitplanke, kein Netz. Metehan kennt für jede einzelne den Bremspunkt auf den halben Meter.', boss: { who: 'metehan', n: 'Metehan', car: 'floh6', sk: .005, col: 0xa2a7ad, vin: 0, up: 3, say: ['Ich habe 214 deiner Kurven ausgewertet. Du lenkst im Schnitt 0,3 Sekunden zu spät.', 'Ja, ein Kleinwagen. Bergab zählt Gewicht, und ich habe keins. Das Ergebnis steht eigentlich schon fest.'], win: 'Das war in keiner meiner Tabellen. Ich muss neu rechnen. Danke, glaube ich.' } },
  { n: 'Hafen der Haie', rep: 6500, t: 'Zwischen Containern und Kränen geht es um echtes Geld. Tarık hat hier noch nie verloren, immer im schwarzen Grand Scénic vom Vater, und sein Bruder Kerim erzählt es niemandem.', boss: { who: 'tarik', n: 'Tarık', car: 'scenic', sk: .025, col: 0x0b0b0d, col2: 0x0c0c0e, vin: 0, say: ['Das ist der Grand Scénic von meinem Vater. Sieben Sitze, und auf jedem hat schon einer verloren.', 'Eine Runde Ringallee. Dein Auto geht heute Nacht aufs Schiff.'], win: 'Hier, die Schlüssel. Mein Vater hat gesagt: Wer mich schlägt, darf ihn auch fahren. Aber sag keinem, wie knapp es war. War es doch, oder?' } },
  { n: 'Tal der Echos', rep: 10500, t: 'Hinter den Bergen gibt es keine Laternen und keine Zuschauer. Samed fährt hier jede Nacht. Man hört ihn, lange bevor man ihn sieht. Schwer zu glauben, dass Selim sein Bruder ist.', boss: { who: 'samed', n: 'Samed', car: 'twingo', col: 0x2440a8, col2: 0x0c0c0e, vin: 0, up: 4, say: ['Hörst du das? Nichts. Genau deswegen bin ich hier.', 'Fahr mit mir durchs Tal. Wer zuerst nervös wird, verliert.'], win: 'Du bist ruhig geblieben. Das können wenige. Mein Cousin Kerim an der Autobahn wird dir das nicht so leicht machen.' } },
  { n: 'Die lange Gerade', rep: 15000, t: 'Die Küstenautobahn: fünf Kilometer Damm über dem Meer, dichter Verkehr, keine Ausreden. Kerim steht auf der linken Spur und geht nicht rüber.', boss: { who: 'kerim', n: 'Kerim', car: 'ce300', col: 0x22262b, col2: 0x22262b, vin: 0, up: 4, say: ['Ich rede nicht viel.', 'Ich überhole.'], win: 'Hm. Gut. Mein Cousin Serdar weiß schon Bescheid. Der wartet seit Jahren auf so jemanden wie dich.' } },
  { n: 'Querlenker', rep: 20000, t: 'Ein Abend, die ganze Stadt, der beste Fahrer der Liste. Wer Serdar schlägt, hat alle sieben besiegt. So steht es jedenfalls an der Wand.', boss: { who: 'serdar', n: 'Serdar', car: 'hase4', col: 0xb4b8bd, vin: 0, up: 5, say: ['Lach ruhig über den Kompakten. Das haben die anderen sechs auch getan. Mein Name steht ganz oben an der Wand.', 'Zeig mir, dass du nicht nur schnell bist. Schnell sind alle, die hier ankommen.'], win: 'Die Liste ist leer. Du hast alle sieben. Aber eine Frage noch: Hast du meinen Bruder Selçuk eigentlich je ein Rennen fahren sehen?' } },
  { n: 'Der Lehrer', final: 'sel', rep: 0, t: 'Selçuk hat dir alles beigebracht. Fast alles. Den Rest gibt er nur her, wenn du ihn am Drachenpass im Driften schlägst.', boss: { who: 'selcuk', n: 'Selçuk', car: 'tiger', col: 0xb01226, col2: 0x0c0c0e, vin: 10, fin: 3, up: 5, say: ['Jeden Winkel, den du fährst, hast du von mir. Heute will ich sehen, was von dir ist.', 'Es zählen nur Punkte. Bleib dicht an meiner Tür, das gibt Schattenbonus.'], win: 'Weißt du, wie lange ich darauf gewartet habe, dass mich jemand auspunktet? Komm her. Ich bin stolz auf dich.' } },
  { n: 'Der Mechaniker', final: 'gok', rep: 0, t: 'Gökhan hat an jeder Schraube deines Autos gedreht. Er weiß, was es kann. Und er kennt jede Kreuzung der Innenstadt.', boss: { who: 'gokhan', n: 'Gökhan', car: 'orkan63', sk: .09, col: 0xf1f1ee, col2: 0x0c0c0e, vin: 0, up: 5, say: ['Ich hab dein Auto gebaut. Glaubst du, ich hab mir keins gebaut?', 'Drei Runden Innenstadt, mit Verkehr. Nach jeder Runde drehe ich den Ladedruck höher.'], win: 'Hahaha! Mit einem Motor, den ich selbst eingestellt habe! Die nächste Inspektion geht aufs Haus.' } },
  { n: 'Der Verkäufer', final: 'sli', rep: 0, t: 'Selim hat dir Autos verkauft und dabei gelächelt. Das schnellste hat er nie ins Schaufenster gestellt.', boss: { who: 'selim', n: 'Selim', car: 'falke4', col: 0xf3f3f1, col2: 0x0c0c0e, vin: 0, up: 5, say: ['Ich verkaufe schnelle Autos. Das schnellste behalte ich natürlich selbst.', 'Einmal die ganze Küstenautobahn. Der Verkehr ist für uns beide gleich, nur ich kenne ihn beim Vornamen.'], win: 'Respekt. Ich sage das selten, weil es den Preis drückt: Du bist besser als jedes Auto, das ich je verkauft habe.' } },
];
export const COUS = 10;                         // Kapitelnummer von Cousengs Rennen, kommt nach allen zehn Bossen
export const INSEL = 11;                        // Seite der Südinsel in der Karriere, ihre Events gehören zu den Leveln 1 bis 7
export const DRAG = 12;                        // Seite Drag Race, die Events gehören zu den Leveln 1 bis 7
export const SAGA = 20;                        // Seite der zweiten Story (saga.js), ihre Events tragen saga:1 und eine eigene Schwierigkeit
export const LEVELS = 7;                         // normale Level, alles danach sind Endbosse
const DIF = [0, 1, 2, 3, 3.4, 3.8, 4.2, 5, 5, 5, 5];  // Schwierigkeit je Kapitel
export const dif = e => e.dif ?? DIF[e.ch];
export const PAY = [2600, 5200, 9500, 16000, 20000, 26000, 34000, 60000, 60000, 60000, 100000];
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
  E(4, 'f1', 'drift', 'Erstes Echo', { road: 'Nordwesttal', f: [.9, .45], tod: 22, d: 'Aus dem Tal hinauf, im Dunkeln. Die Felswand gibt jeden Fehler zurück.' }),
  E(4, 'f2', 'time', 'Letzte Lieferung', { road: 'Kiefernweg', f: [.04, .96], tod: 3.5, over: .4, d: 'Zweieinhalb Kilometer Wald, eine Kiste auf dem Beifahrersitz.' }),
  E(4, 'f3', 'race', 'Nebelbank', { road: 'Nordwesttal', f: [.05, .93], ai: 4, tod: 5.4, wet: .7, over: .6, d: 'Vier Gegner, ein Tal, sehr wenig Sicht.' }),
  E(4, 'f4', 'drift', 'Westwind', { road: 'Westabfahrt', f: [.04, .7], tod: 20.4, d: 'Lange Bögen bergab. Einmal quer, nie wieder gerade.' }),
  E(4, 'f5', 'free', 'Zwei Laternen', { area: [-120, 900, 46], sec: 70, goal: [9000, 20000, 38000], tod: 2.5, wet: 1, d: 'Der alte Parkplatz, diesmal mit deinem neuen Können.' }),
  E(4, 'fb', 'duel', 'Stille Post', { road: 'Nordwesttal', f: [.04, .92], ai: 1, boss: 1, tod: 1.5 }),
  E(5, 'g1', 'time', 'Berufsverkehr', { road: 'Küstenautobahn', f: [.03, .55], lat: 6.5, traffic: 1, tod: 17.6, d: 'Die halbe Küste gegen die Uhr. Alle anderen wollen auch nach Hause.' }),
  E(5, 'g2', 'race', 'Dammbruch', { road: 'Küstenautobahn', f: [.04, .96], lat: 6.5, ai: 4, tod: 13, d: 'Fünf Autos, fünf Kilometer, Meer auf beiden Seiten.' }),
  E(5, 'g3', 'drift', 'Kranführerblick', { road: 'Ringallee', f: [.02, .5], tod: 0, wet: 1, d: 'Die halbe Ringallee quer, unter den Laternen.' }),
  E(5, 'g4', 'race', 'Zubringer', { city: [[0, 0], [7, 0], [7, 3], [3, 3], [3, 6], [0, 6]], loop: 1, laps: 2, ai: 4, tod: 21, wet: .6, d: 'Zwei große Runden durch die Innenstadt, bevor es auf die Bahn geht.' }),
  E(5, 'g5', 'time', 'Nachtexpress', { road: 'Küstenautobahn', f: [.96, .04], lat: 6.5, traffic: 1, tod: 2, wet: 1, over: .7, d: 'Die ganze Autobahn zurück, bei Regen und mit Lastern auf der rechten Spur.' }),
  E(5, 'gb', 'duel', 'Linke Spur', { road: 'Küstenautobahn', f: [.04, .8], lat: 6.5, ai: 1, boss: 1, traffic: 1, tod: 23 }),
  E(6, 'e1', 'drift', 'Der ganze Drache', { road: 'Drachenpass', f: [.95, .04], tod: 19.2, d: 'Der komplette Pass bergab, in einer Kette, wenn du kannst.' }),
  E(6, 'e2', 'race', 'Königsrunde', { road: 'Autodrom Kurve 9', f: [0, 1], laps: 3, ai: 4, tod: 21, wet: .9, d: 'Drei Runden gegen die vier Schnellsten der Stadt.' }),
  E(6, 'e3', 'free', 'Finale Furioso', { area: [860, 780, 130], sec: 90, goal: [16000, 36000, 70000], tod: 18.8, d: 'Die Tribüne sind Kräne. Sie schauen genau hin.' }),
  E(6, 'e4', 'time', 'Gegen die Sonne', { road: 'Westabfahrt', f: [.96, .03], tod: 5.9, d: 'Bergauf, dem ersten Licht entgegen.' }),
  E(6, 'hb', 'duel', 'Der letzte Name', { road: 'Ringallee', f: [.02, .985], ai: 1, boss: 1, tod: 19.4 }),
  E(7, 'xs', 'battle', 'Meister und Schüler', { road: 'Drachenpass', f: [.95, .04], ai: 1, boss: 1, tod: 18.7 }),
  E(8, 'xg', 'duel', 'Drei Runden Ladedruck', { city: [[0, 1], [3, 1], [3, 3], [6, 3], [6, 5], [2, 5], [2, 4], [0, 4]], loop: 1, laps: 3, ai: 1, boss: 1, traffic: 1, tod: 23.5, wet: 1 }),
  E(9, 'xl', 'duel', 'Probefahrt mit Selim', { road: 'Küstenautobahn', f: [.03, .97], lat: 6.5, ai: 1, boss: 1, traffic: 1, tod: 5.8 }),
  // Südinsel: gehört zum jeweiligen Level, steht in der Karriere aber auf eigener Seite. jagd = Punkte fürs knappe Vorbeifahren
  E(0, 'j1', 'jagd', 'Erste Lücke', { insel: 1, road: 'Inselring', f: [.01, .3], lat: 6.5, traffic: 1, goal: [4000, 9000, 18000], tod: 15, d: 'Vier Kilometer Inselring. Je knapper du vorbeifährst, desto mehr Punkte. Berührung kostet die Serie.' }),
  E(0, 'j2', 'drift', 'Tag der offenen Tür', { insel: 1, road: 'Driftpark', f: [.01, .5], tod: 14, d: 'Die erste Hälfte des Driftparks. Hier fährt niemand außer dir.' }),
  E(1, 'j3', 'free', 'Rauchzeichen', { insel: 1, area: [-1500, 4350, 44], sec: 65, goal: [8000, 18000, 33000], tod: 19, d: 'Eine leere Fläche, sechs Flutlichter, keine Ausreden.' }),
  E(1, 'j4', 'time', 'Feierabendverkehr', { insel: 1, road: 'Inselring', f: [.3, .72], lat: 6.5, traffic: 1, tod: 17.4, d: 'Sechs Kilometer Südküste gegen die Uhr, und alle wollen an den Strand.' }),
  E(2, 'j5', 'drift', 'Feuerberg hinauf', { insel: 1, road: 'Feuerberg', f: [.05, .55], tod: 18.2, d: 'Kehre um Kehre nach oben. Unten glänzt das Meer.' }),
  E(2, 'j6', 'race', 'Ringschluss', { insel: 1, road: 'Inselring', f: [.01, 1.003], lat: 6.5, traffic: 1, ai: 4, tod: 16, d: 'Einmal um die ganze Insel, fünf Autos, dichter Verkehr. Fast vierzehn Kilometer.' }),
  E(3, 'j7', 'jagd', 'Eine Runde Mut', { insel: 1, road: 'Inselring', f: [.01, 1.003], lat: 6.5, traffic: 1, goal: [18000, 45000, 90000], tod: 18.6, d: 'Die ganze Insel in einer Serie, wenn du dich traust.' }),
  E(3, 'j8', 'drift', 'Schlangentanz', { insel: 1, road: 'Schlangental', f: [.05, .9], tod: 7.6, d: 'Weite Bögen vom Gipfel bis fast ans Wasser.' }),
  E(4, 'j9', 'drift', 'Moorlichter', { insel: 1, road: 'Moorweg', f: [.05, .93], tod: 23, wet: .6, d: 'Eine schmale Straße durchs Hochmoor, bei Nacht.' }),
  E(4, 'j10', 'jagd', 'Ohne Ende', { insel: 1, road: 'Inselring', f: [0, 1], laps: 40, lat: 6.5, traffic: 1, endlos: 1, sec: 40, goal: [15000, 40000, 90000], tod: 12, d: 'Die Uhr läuft ab. Jede knappe Lücke bringt Sekunden zurück, jede Berührung kostet welche. Wie weit kommst du?' }),
  E(5, 'j11', 'time', 'Nachtflug', { insel: 1, road: 'Inselring', f: [1, .01], lat: 6.5, traffic: 1, tod: 1.5, wet: 1, over: .6, d: 'Die volle Runde andersherum, im Regen, durch die Laternen.' }),
  E(5, 'j12', 'drift', 'Feuerberg hinab', { insel: 1, road: 'Feuerberg', f: [.95, .06], tod: 19.3, d: 'Vier Kilometer bergab. Wer hier bremst, hat vorher etwas falsch gemacht.' }),
  E(6, 'j13', 'race', 'Langstrecke Südinsel', { insel: 1, road: 'Inselring', f: [0, 1], laps: 2, lat: 6.5, traffic: 1, ai: 4, tod: 18.4, d: 'Zwei Runden, siebenundzwanzig Kilometer. Das längste Rennen im Spiel.' }),
  E(6, 'j14', 'drift', 'Parkmeister', { insel: 1, road: 'Driftpark', f: [.01, .985], tod: 21, wet: .8, d: 'Der ganze Driftpark unter Flutlicht, auf nassem Asphalt.' }),
  // Drag Race (js/drag.js): dist in Metern, vs = Figuren in Reihenfolge (ohne vs drei Fremde), hart = Zuschlag auf das Tempo der Gegner
  E(0, 'q1', 'drag', 'Erste Ampel', { drag: 1, dist: 201, tod: 17, d: 'Die Achtelmeile zum Reinkommen. Drei Gegner, alle genauso nervös wie du.' }),
  E(1, 'q2', 'drag', 'Viertelmeile', { drag: 1, dist: 402, tod: 19.2, d: 'Die klassische Strecke. Hier trennt sich ein guter Start von einem schnellen Auto.' }),
  E(2, 'q3', 'drag', 'Kurzer Prozess', { drag: 1, dist: 201, tod: 21.5, d: 'Sieben Sekunden bis zur Entscheidung. Wer den Start verpatzt, sieht nur noch Rücklichter.' }),
  E(3, 'q4', 'drag', 'Freitag, Mitternacht', { drag: 1, dist: 402, tod: 0, d: 'Volle Tribünen, Flutlicht und drei Leute, die nichts anderes tun.' }),
  E(4, 'q5', 'drag', 'Halbe Meile', { drag: 1, dist: 804, tod: 18.5, d: 'Achthundert Meter Vollgas. Oben raus zählen Leistung, sauberes Schalten und ein voller Lachgastank.' }),
  E(5, 'q6', 'drag', 'Nasser Start', { drag: 1, dist: 402, tod: 22.5, wet: 1, d: 'Es hat geregnet. Weniger Grip für alle, also gewinnt der ruhigere Fuß.' }),
  E(6, 'q7', 'drag', 'König der Geraden', { drag: 1, dist: 804, tod: 20, d: 'Die drei schnellsten Fremden der Insel. Danach kennt hier jeder deinen Namen.' }),
  E(10, 'cr', 'race', 'Cousengs Rennen', { road: 'Autodrom Kurve 9', f: [0, 1], laps: 3, ai: 10, alle: 1, tod: 18.3, d: 'Alle zehn Cousins, drei Runden Autodrom. Du startest ganz hinten.' }),
];
export const TYPES = { drift: 'Driftwertung', free: 'Freestyle', time: 'Zeitfahren', race: 'Rennen', duel: 'Duell', battle: 'Drift-Duell', folge: 'Kolonne', jagd: 'Autobahnjagd', drag: 'Drag Race' };
export class Route {
  constructor(map, e) {
    if (e.type === 'drag') e = { ...e, road: 'Dragstrip', f: [0, 1] }; this.map = map; this.loop = !!e.loop; this.laps = e.laps || 1; let S;
    if (e.city) { const { pts, ds } = spline(cityPts(e.city, e.loop), e.loop); S = pts.map(p => ({ x: p[0], z: p[1], y: BASE, hw: 7.2 })); this.ds = ds; }
    else { const r = map.road(e.road), [a, b] = e.f, dir = b > a ? 1 : -1, len = Math.abs(b - a) * r.len, n = Math.round(len / 4); this.ds = len / n; S = []; for (let i = 0; i <= n; i++) { const q = map.at(r, (a + (b - a) * i / n) * r.len, (e.lat || 0) * dir); S.push({ x: q.x, z: q.z, y: q.y, hw: e.lat ? 5.6 : r.hw }); } if (r.closed && Math.abs(b - a) > .999) this.loop = true; }
    if (this.loop) S.pop(); const n = this.n = S.length; const at = i => this.loop ? S[(i + n) % n] : S[Math.max(0, Math.min(n - 1, i))];
    S.forEach((s, i) => { const a = at(i - 1), b = at(i + 1), l = Math.hypot(b.x - a.x, b.z - a.z) || 1; s.tx = (b.x - a.x) / l; s.tz = (b.z - a.z) / l; }); S.forEach((s, i) => { const a = at(i - 2), b = at(i + 2); s.k = (a.tx * b.tz - a.tz * b.tx) / (4 * this.ds); });
    this.S = S; this.lapLen = n * this.ds; this.len = this.loop ? this.lapLen * this.laps : (n - 1) * this.ds;
  }
  at(i) { return this.loop ? this.S[((i % this.n) + this.n) % this.n] : this.S[Math.max(0, Math.min(this.n - 1, i))]; }
  // Fortschritt t = {i} (fortlaufender Index) nachführen
  track(t, x, z) { let b = 1e9, bi = t.i; for (let k = -6; k <= 14; k++) { const s = this.at(t.i + k); if (!this.loop && (t.i + k < 0 || t.i + k >= this.n)) continue; const d = (s.x - x) ** 2 + (s.z - z) ** 2; if (d < b) { b = d; bi = t.i + k; } } if (b < 60 * 60) t.i = bi; t.d = Math.sqrt(b); t.s = t.i * this.ds; return t; }
  time(v, mu = 9) { let T = 0; const n = this.loop ? this.n * this.laps : this.n, V = []; for (let i = 0; i < n; i++) V.push(Math.min(v, Math.sqrt(mu / Math.max(1e-4, Math.abs(this.at(i).k))))); V[0] = 6; for (let i = 1; i < n; i++) V[i] = Math.min(V[i], Math.sqrt(V[i - 1] ** 2 + 2 * 4.2 * this.ds)); for (let i = n - 2; i >= 0; i--) V[i] = Math.min(V[i], Math.sqrt(V[i + 1] ** 2 + 2 * 7 * this.ds)); for (const q of V) T += this.ds / q; return T; }
}
// Ziele für ein, zwei und drei Sterne
// Selçuk im Endduell: Punkte von bis, bei jedem Start neu gewürfelt
export const SELCUK = [70000, 75000];
export function goalsFor(map, e, r) {
  if (e.goal) return e.goal; if (e.type === 'drag') return [1, 2, 3]; r ??= new Route(map, e); const D = dif(e);
  if (e.id === 'xs') return [SELCUK[1]];
  if (e.type === 'battle') return [Math.round(r.len * 14 / 500) * 500];
  if (e.type === 'drift') return [1.8, 5, 10].map(k => Math.round(r.len * k * (1 + D * .16) / 500) * 500);
  if (e.type === 'flucht' || e.type === 'fang' || e.type === 'team') return [1, 2, 3];
  if (e.type === 'time') { const T = r.time(e.traffic ? 62 : 27 + D * 3.4, 7.6 + D * .7); return [1.35, 1.15, 1].map(k => Math.round(T * k * (e.traffic ? 1.06 : 1) * 10) / 10); }
  return [3, 2, 1];
}
export const ZONES = [['Promenadenbogen', 'Ringallee', .4, .54], ['Nordkurve', 'Ringallee', .06, .155], ['Blütenkehren', 'Drachenpass', .1, .32], ['Drachenrücken', 'Drachenpass', .5, .75], ['Westschwünge', 'Westabfahrt', .3, .6], ['Kiefernslalom', 'Kiefernweg', .3, .52], ['Talachter', 'Nordwesttal', .25, .55], ['Kurve 9', 'Autodrom Kurve 9', .3, .6], ['Feuerkehren', 'Feuerberg', .14, .46], ['Gipfelkehren', 'Feuerberg', .54, .86], ['Schlangenbiss', 'Schlangental', .22, .7], ['Kraterrand', 'Kraterweg', .25, .8], ['Moorbögen', 'Moorweg', .2, .7], ['Parkrunde', 'Driftpark', .15, .55]];
export const TRAPS = [['Hafenblitzer', 'Ringallee', .25, 150], ['Oststraße', 'Oststraße', .5, 160], ['Strandblitzer', 'Ringallee', .66, 175], ['Talsohle', 'Nordwesttal', .66, 150], ['Waldgerade', 'Kiefernweg', .72, 155], ['Westgerade', 'Ringallee', .87, 185], ['Passausfahrt', 'Drachenpass', .015, 120], ['Rutsche', 'Westabfahrt', .42, 165], ['Dammblitzer West', 'Küstenautobahn', .37, 215], ['Dammblitzer Mitte', 'Küstenautobahn', .51, 230], ['Dammblitzer Ost', 'Küstenautobahn', .67, 245], ['Brückenblitzer', 'Südbrücke', .5, 235], ['Ringblitzer Ost', 'Inselring', .2, 255], ['Ringblitzer Süd', 'Inselring', .5, 265], ['Ringblitzer West', 'Inselring', .74, 260]];
