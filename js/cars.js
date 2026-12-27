// Fahrzeugkatalog. Alle Marken und Namen sind erfunden; hier stehen Technik, Preis und Farbe.
// Die Formen (Maße nach Datenblättern der realen Vorbilder) stehen in shapes.js.
import { SHAPES } from './shapes.js';

// drive: RWD/AWD/FWD, hp, kg, cls: Klasse, price, k: Kategorie, rim: Serienfelge, snd: Zylinder/Charakter
export const CARS = [
 { id: 'kaido86', n: 'Hikari Trueline 86', k: 'JDM', y: 1985, hp: 128, kg: 940, drive: 'RWD', price: 9000, col: 0xf2f2ee, col2: 0x141414, rim: 5, rimCol: 0x2c2d30, snd: 4, two: 1, d: 'Leichtes Bergpass-Coupé mit Klappscheinwerfer-Charme.' },
 { id: 'sylph13', n: 'Kazeno Sylph S3', k: 'JDM', y: 1989, hp: 175, kg: 1120, drive: 'RWD', price: 12500, col: 0x3a6fb5, rim: 0, snd: 4, d: 'Das Drift-Coupé schlechthin: leicht, ausgewogen, endlos tunbar.' },
 { id: 'sylph14', n: 'Kazeno Sylph S4', k: 'JDM', y: 1996, hp: 200, kg: 1220, drive: 'RWD', price: 16500, col: 0x1b1d22, rim: 0, snd: 4, d: 'Breiter, mit bösem Blick. Stabil bei großen Winkeln.' },
 { id: 'sylph15', n: 'Kazeno Sylph S5', k: 'JDM', y: 2000, hp: 250, kg: 1240, drive: 'RWD', price: 24000, col: 0x2456c9, rim: 0, snd: 4, d: 'Die letzte ihrer Art. Scharfe Lenkung, sechs Gänge.' },
 { id: 'flip180', n: 'Kazeno Flip 18', k: 'JDM', y: 1994, hp: 205, kg: 1170, drive: 'RWD', price: 14800, col: 0xb3122a, rim: 5, snd: 4, d: 'Fließheck mit Klappscheinwerfern, Liebling jeder Drift-Crew.' },
 { id: 'wankel7', n: 'Rotora Spirit 7', k: 'JDM', y: 1995, hp: 280, kg: 1260, drive: 'RWD', price: 38000, col: 0xf0b400, rim: 0, snd: 'r', d: 'Kreiskolben, 9.000 Touren und eine Karosserie wie aus Wasser.' },
 { id: 'aquila80', n: 'Tensho Aquila RZ', k: 'JDM', y: 1994, hp: 330, kg: 1510, drive: 'RWD', price: 52000, col: 0xf06a10, rim: 12, snd: 6, d: 'Reihensechser-Legende. Mit Umbau vierstellige PS-Zahlen.' },
 { id: 'aquila90', n: 'Tensho Aquila GX', k: 'JDM', y: 2020, hp: 387, kg: 1495, drive: 'RWD', price: 68000, col: 0xd9d9dc, rim: 8, snd: 6, d: 'Kurzer Radstand, breite Backen, sofortiger Schub.' },
 { id: 'horizon34', n: 'Kazeno Horizon R4', k: 'JDM', y: 1999, hp: 330, kg: 1560, drive: 'AWD', price: 78000, col: 0x1746b0, rim: 13, snd: 6, d: 'Kantiger Allrad-Mythos mit Biturbo-Sechser.' },
 { id: 'titan35', n: 'Kazeno Titan R', k: 'JDM', y: 2017, hp: 570, kg: 1750, drive: 'AWD', price: 115000, col: 0x8f979f, rim: 6, snd: 6, d: 'Technikmonster. Launch wie ein Katapult.' },
 { id: 'zenith33', n: 'Kazeno Zenith 35', k: 'JDM', y: 2004, hp: 287, kg: 1450, drive: 'RWD', price: 27000, col: 0xc8571b, rim: 12, snd: 6, d: 'Bulliger Zweisitzer mit V6. Gutmütig und günstig.' },
 { id: 'raijin9', n: 'Shinobi Raijin IX', k: 'JDM', y: 2006, hp: 290, kg: 1410, drive: 'AWD', price: 36000, col: 0xd8dadd, rim: 8, snd: 4, d: 'Rallye-Limousine mit Riesenflügel und Allradgrip.' },
 { id: 'boreal', n: 'Pleia Boreal STX', k: 'JDM', y: 2005, hp: 300, kg: 1470, drive: 'AWD', price: 34000, col: 0x0d3fae, rim: 8, rimCol: 0xc9a13a, snd: 'b', d: 'Boxer-Blubbern, goldene Felgen, Schlamm im Blut.' },
 { id: 'kumo', n: 'Hoshi Kumo X', k: 'JDM', y: 1997, hp: 280, kg: 1320, drive: 'RWD', price: 88000, col: 0xc01616, rim: 12, snd: 6, mid: 1, d: 'Mittelmotor-Skalpell. Präzise bis zum Abflug.' },
 { id: 'mikan', n: 'Rotora Mikan RS', k: 'JDM', y: 1998, hp: 145, kg: 1010, drive: 'RWD', price: 8500, col: 0x0f7a4b, rim: 5, snd: 4, soft: 1, d: 'Winziger Roadster mit perfekter Balance. Ideal zum Lernen.' },
 { id: 'brocken30', n: 'Falkenau T3 Sport', k: 'Euro', y: 1988, hp: 215, kg: 1200, drive: 'RWD', price: 32000, col: 0xb01020, rim: 1, snd: 4, d: 'Kantiger Tourenwagen-Held mit ausgestellten Kotflügeln.' },
 { id: 'brocken46', n: 'Falkenau T3 CS', k: 'Euro', y: 2003, hp: 343, kg: 1495, drive: 'RWD', price: 42000, col: 0x9fb4c4, rim: 4, snd: 6, d: 'Hochdrehender Sechszylinder, perfektes Heckantriebs-Lehrbuch.' },
 { id: 'brocken82', n: 'Falkenau T4 CX', k: 'Euro', y: 2022, hp: 510, kg: 1725, drive: 'RWD', price: 92000, col: 0x5d7a1f, rim: 4, snd: 6, d: 'Moderner Hammer mit Biturbo und mutiger Niere.' },
 { id: 'falke4', n: 'Falkenau T4 Coupé', k: 'Euro', y: 2016, hp: 450, kg: 1570, drive: 'RWD', price: 96000, col: 0xf3f3f1, col2: 0x0c0c0e, rim: 15, rimCol: 0xd2d6da, cal: 0xc99a1c, snd: 6, only: 'xl', d: 'Selims weißes Coupé mit Carbondach. Stand nie zum Verkauf, und das sagt er auch jedem.' },
 { id: 'hase4', n: 'Wolfram Hase IV', k: 'Euro', y: 2003, hp: 480, kg: 1290, drive: 'AWD', price: 72000, col: 0xb4b8bd, rim: 19, rimCol: 0xc3c7cc, cal: 0x2a2c30, snd: 5, only: 'hb', d: 'Serdars silberner Kompakter. Von außen Serie bis zur Stoßleiste, unter der Haube das Gegenteil davon.' },
 { id: 'floh6', n: 'Wolfram Floh 6', k: 'Euro', y: 2015, hp: 250, kg: 1090, drive: 'FWD', price: 21000, col: 0x3d4249, rim: 18, rimCol: 0xc6cacf, cal: 0x2a2c30, snd: 4, only: 'cb', d: 'Metehans grauer Dreitürer mit Radkappen. Die Radkappen sind Absicht: Er hat ihren Luftwiderstand ausgerechnet.' },
 { id: 'kanzler600', n: 'Sternau Kanzler 600', k: 'Euro', y: 2010, hp: 517, kg: 2135, drive: 'RWD', price: 88000, col: 0x46301f, rim: 17, rimCol: 0xc0c4c9, cal: 0x55585c, snd: 12, only: 'db', d: 'Tarıks braune Langlimousine. Zwölf Zylinder, zwei Tonnen und hinten mehr Beinfreiheit als in mancher Wohnung.' },
 { id: 'sternau190', n: 'Sternau 190 Evo', k: 'Euro', y: 1990, hp: 235, kg: 1340, drive: 'RWD', price: 45000, col: 0x15161c, rim: 13, snd: 4, d: 'Limousine mit Rennsport-Flügel. Pures 90er-Kino.' },
 { id: 'sternau63', n: 'Sternau C-Donner', k: 'Euro', y: 2016, hp: 503, kg: 1730, drive: 'RWD', price: 84000, col: 0x2b2e33, rim: 8, snd: 8, d: 'V8-Biturbo in Maßanzug. Raucht Reifen im dritten Gang.' },
 { id: 'orkan63', n: 'Sternau Orkan 63', k: 'Euro', y: 2011, hp: 525, kg: 1870, drive: 'RWD', price: 105000, col: 0xf1f1ee, col2: 0x0c0c0e, rim: 16, rimCol: 0xaeb3b9, cal: 0x2a2c30, snd: 8, only: 'xg', d: 'Gökhans weißes Coupé mit vier Türen. Der V8 klingt nach Feierabend, der Rest nach Ärger.' },
 { id: 'elfer', n: 'Zuffen Neuner RS', k: 'Euro', y: 2019, hp: 520, kg: 1430, drive: 'RWD', price: 135000, col: 0x1fa04a, rim: 6, snd: 'b', mid: 1, d: 'Heckmotor-Ikone. Schwer zu bändigen, traumhaft im Drift.' },
 { id: 'elferk', n: 'Zuffen Klassik 64', k: 'Euro', y: 1992, hp: 260, kg: 1230, drive: 'RWD', price: 74000, col: 0xe8dcc0, rim: 10, snd: 'b', mid: 1, d: 'Luftgekühlter Klassiker mit Entenbürzel.' },
 { id: 'tiger', n: 'Zuffen Tiger Turbo', k: 'Euro', y: 2015, hp: 400, kg: 1925, drive: 'AWD', price: 98000, col: 0xb01226, col2: 0x0c0c0e, rim: 14, rimCol: 0x777b80, snd: 6, only: 'xs', own: 1, d: 'Das rote Sport-SUV von Selçuk. Zwei Tonnen, vierhundert PS und trotzdem ständig quer.' },
 { id: 'quadra', n: 'Ringstadt Quadra S', k: 'Euro', y: 1985, hp: 306, kg: 1290, drive: 'AWD', price: 66000, col: 0xe9e9e6, rim: 8, snd: 5, d: 'Kurze Rallye-Ikone mit Fünfzylinder-Fauchen.' },
 { id: 'hase', n: 'Wolfram Hase GT', k: 'Euro', y: 2012, hp: 210, kg: 1320, drive: 'FWD', price: 11000, col: 0xd61f26, rim: 12, snd: 4, d: 'Der Alltags-Kompakte. Mit Handbremse überraschend quer.' },
 { id: 'elk', n: 'Norrland Elk 240', k: 'Euro', y: 1986, hp: 140, kg: 1280, drive: 'RWD', price: 7000, col: 0x7a1f1f, rim: 11, snd: 4, d: 'Schwedischer Ziegelstein. Unzerstörbar und erstaunlich quer.' },
 { id: 'bronco69', n: 'Detwyler Stallion 69', k: 'Muscle', y: 1969, hp: 375, kg: 1560, drive: 'RWD', price: 58000, col: 0x20242c, rim: 12, snd: 8, stripe: 1, d: 'V8-Fastback mit offenem Schlund. Viel Drehmoment, wenig Bremse.' },
 { id: 'bronco15', n: 'Detwyler Stallion GT', k: 'Muscle', y: 2018, hp: 466, kg: 1720, drive: 'RWD', price: 48000, col: 0xd9480f, rim: 8, snd: 8, stripe: 1, d: 'Modernes Muscle-Car. Der schnellste Weg zu viel Qualm.' },
 { id: 'marauder', n: 'Detwyler Marauder', k: 'Muscle', y: 2019, hp: 717, kg: 1990, drive: 'RWD', price: 89000, col: 0x5b1a8c, rim: 0, snd: 8, d: 'Kompressor-V8 mit 717 PS. Geradeaus fahren gilt als Option.' },
 { id: 'stinger', n: 'Courser Stinger C7', k: 'Muscle', y: 2016, hp: 460, kg: 1495, drive: 'RWD', price: 64000, col: 0xf2c200, rim: 4, snd: 8, d: 'Flach, breit, V8 vorn. Fast ein Supersportwagen.' },
 { id: 'rosso40', n: 'Corsara Quaranta', k: 'Exot', y: 1989, hp: 478, kg: 1240, drive: 'RWD', price: 290000, col: 0xc40c0c, rim: 10, snd: 8, mid: 1, d: 'Roher Biturbo-Keil ohne Fahrhilfen.' },
 { id: 'tauro', n: 'Bravano Tormenta', k: 'Exot', y: 2018, hp: 740, kg: 1575, drive: 'AWD', price: 380000, col: 0xe07b00, rim: 6, snd: 12, mid: 1, d: 'V12-Raumschiff aus lauter Kanten.' },
 { id: 'velox', n: 'Ashcombe Velox 7', k: 'Exot', y: 2019, hp: 710, kg: 1420, drive: 'RWD', price: 310000, col: 0xff6a00, rim: 4, snd: 8, mid: 1, d: 'Britischer Leichtbau, Carbonzelle, Hecktriebler.' },
 { id: 'packesel', n: 'Tensho Packesel', k: 'Sonder', y: 1990, hp: 160, kg: 1180, drive: 'RWD', price: 10500, col: 0xd9d4c5, rim: 11, snd: 4, d: 'Kleiner Pritschenwagen mit Drift-Umbau. Leeres Heck, volle Show.' },
 { id: 'kobold', n: 'Wolfram Kobold Bus', k: 'Sonder', y: 1998, hp: 204, kg: 1620, drive: 'RWD', price: 19000, col: 0x4aa3b8, rim: 11, snd: 6, two: 1, d: 'Transporter mit Hecktriebler-Umbau. Niemand rechnet damit.' },
];
for (const c of CARS) Object.assign(c, SHAPES[c.id]);
export const byId = Object.fromEntries(CARS.map(c => [c.id, c]));
