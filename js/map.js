// Karte: Straßennetz, Geländehöhen, Flächen, Kollisionen. Reine Daten, ohne Grafik.
const clamp = (x, a, b) => x < a ? a : x > b ? b : x, lerp = (a, b, t) => a + (b - a) * t;
const ss = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
export function rng(seed) { return () => { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
const hsh = (x, y) => { let n = Math.imul(x, 374761393) + Math.imul(y, 668265263) | 0; n = Math.imul(n ^ n >>> 13, 1274126177); return ((n ^ n >>> 16) >>> 0) / 4294967296; };
export function noise(x, y) { const i = Math.floor(x), j = Math.floor(y), f = x - i, g = y - j, u = f * f * (3 - 2 * f), v = g * g * (3 - 2 * g); return lerp(lerp(hsh(i, j), hsh(i + 1, j), u), lerp(hsh(i, j + 1), hsh(i + 1, j + 1), u), v); }
export const fbm = (x, y, o = 4) => { let a = .5, s = 0, n = 0; for (let i = 0; i < o; i++) { s += a * noise(x, y); n += a; x = x * 2.03 + 17.1; y = y * 2.03 + 9.2; a *= .5; } return s / n; };

// Haltebuchten neben der Straße: [Straße, Anteil der Länge, Seite]. Leitplanke dort offen, Gelände auf Straßenhöhe
export const BAYS = [['Arenaweg', .7, -1], ['Drachenpass', .46, -1], ['Nordwesttal', .45, -1], ['Küstenautobahn', .3, -1], ['Drachenpass', .92, 1], ['Drachenpass', .045, -1], ['Ringallee', .62, -1]];
export const EXT = 1720, CELL = 7, BASE = 4;
export const CITY = { x0: -420, z0: 240, nx: 7, nz: 6, p: 120, hw: 8, x1: 420, z1: 960 };
export const HARBOR = { x0: 640, z0: 640, x1: 1080, z1: 1130 };
export const ARENA = { x0: -1290, z0: 400, x1: -690, z1: 1030 };
const zones = [[-590, 100, 590, 1125], [HARBOR.x0 - 10, HARBOR.z0 - 10, HARBOR.x1 + 10, HARBOR.z1 + 10], [ARENA.x0, ARENA.z0, ARENA.x1, ARENA.z1]];
const rectD = (x, z, r) => Math.hypot(Math.max(r[0] - x, 0, x - r[2]), Math.max(r[1] - z, 0, z - r[3]));
// ---- Südinsel: zweite Karte hinter der Brücke, in denselben Koordinaten weiter südlich ----
// SEA = z, ab dem man auf der Inselkarte ist. ISLE = Höhenraster der Insel, REG = Ausschnitte der beiden Karten (x0, z0, Kantenlänge)
export const SEA = 1400, BRIDGE = 700;
export const ISLE = { x0: -2860, z0: 2560, cell: 10, nx: 611, nz: 381 };
export const REG = [{ n: 'Stadt und Berge', x0: -EXT, z0: -EXT, size: 2 * EXT }, { n: 'Südinsel', x0: -2660, z0: 1150, size: 5700 }];
export const regOf = z => z > SEA ? 1 : 0;
const RING = [[700, 2960], [1100, 2950], [1560, 3000], [2080, 3140], [2520, 3440], [2800, 3860], [2880, 4320], [2760, 4780], [2440, 5160], [1980, 5330], [1500, 5390], [1060, 5600], [640, 5860], [150, 5980], [-360, 5930], [-820, 5720], [-1220, 5430], [-1680, 5250], [-2120, 5000], [-2420, 4600], [-2500, 4140], [-2360, 3700], [-2030, 3370], [-1580, 3200], [-1120, 3170], [-660, 3090], [-200, 2980], [250, 2950]];
const VOLC = [250, 4430], PLAT = [[1870, 4340, 430, 330, 16], [-1500, 4350, 95, 70, 30], [-1530, 4800, 625, 44, 14]];   // ebene Flächen: Mitte, halbe Größe, Höhe
let ringPts, coastG;
// Punkt auf der Mittellinie des Autobahnrings, damit Anschlüsse genau treffen
const onto = (x, z) => { ringPts ??= spline(RING, 1).pts; return ringPts.reduce((a, p) => Math.hypot(p[0] - x, p[1] - z) < Math.hypot(a[0] - x, a[1] - z) ? p : a); };
// Abstand zum Autobahnring, innen positiv. Auf einem 40-m-Raster vorberechnet
function coast(x, z) {
  const C = 40, X0 = -3100, Z0 = 2360, nx = 165, nz = 110; if (!coastG) {
    onto(0, 0); const P = ringPts.filter((_, i) => i % 8 === 0); coastG = new Float32Array(nx * nz);
    for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) { const px = X0 + i * C, pz = Z0 + j * C; let d = 1e18, ins = false; for (let k = 0, q = P.length - 1; k < P.length; q = k++) { const a = P[k], b = P[q], ex = b[0] - a[0], ez = b[1] - a[1], t = clamp(((px - a[0]) * ex + (pz - a[1]) * ez) / (ex * ex + ez * ez || 1), 0, 1), u = px - a[0] - ex * t, v = pz - a[1] - ez * t; d = Math.min(d, u * u + v * v); if ((a[1] > pz) !== (b[1] > pz) && px < ex * (pz - a[1]) / ez + a[0]) ins = !ins; } coastG[j * nx + i] = Math.sqrt(d) * (ins ? 1 : -1); }
  }
  const fx = (x - X0) / C, fz = (z - Z0) / C; if (fx < 0 || fz < 0 || fx >= nx - 1 || fz >= nz - 1) return -999; const i = fx | 0, j = fz | 0, u = fx - i, v = fz - j, k = j * nx + i; return lerp(lerp(coastG[k], coastG[k + 1], u), lerp(coastG[k + nx], coastG[k + nx + 1], u), v);
}
export function island(x, z) {
  const d = coast(x, z); if (d < -170) return -9; const n = fbm(x / 420 + 50, z / 420 + 20), n2 = fbm(x / 110, z / 110, 3), inl = ss(50, 420, d), r = Math.hypot(x - VOLC[0], z - VOLC[1]);
  let h = 2 + 36 * n * n * 1.5 + inl * (n * 46 - 8 + (n2 - .5) * 14) + 128 * ss(1120, 90, r) * (.82 + .36 * n);
  h += inl * 70 * ss(620, 80, Math.hypot(x + 1450, (z - 4950) * 1.3)) + inl * 60 * ss(560, 60, Math.hypot(x - 1500, (z - 3560) * 1.4)) + inl * 80 * ss(600, 60, Math.hypot(x + 1350, (z - 3720) * 1.3));
  for (const [cx, cz, a, b, y] of PLAT) h = lerp(h, y, ss(210, 25, Math.hypot(Math.max(0, Math.abs(x - cx) - a), Math.max(0, Math.abs(z - cz) - b))));
  return lerp(-9, h, ss(-155, -48, d));
}
const CITYR = [CITY.x0 - 8, CITY.z0 - 8, CITY.x1 + 8, CITY.z1 + 8], HARBR = [HARBOR.x0 - 6, HARBOR.z0 - 6, HARBOR.x1 + 6, HARBOR.z1 + 6];
export function natural(x, z) {
  if (z > 1900) return island(x, z);
  let fd = 1e9; for (const r of zones) fd = Math.min(fd, rectD(x, z, r));
  const wild = ss(0, 260, fd), m = ss(120, -1020, z) * ss(1750, 700, Math.abs(x) * .9 + Math.max(0, z)), n = fbm(x / 340 + 5, z / 340 + 9), n2 = fbm(x / 95, z / 95, 3);
  let h = BASE + wild * (m * (165 * (.5 + n * .9)) + (n * 58 - 14) * .75 + (n2 - .5) * 16 * (.3 + m));
  const edge = Math.max(Math.abs(x), -z); h += ss(1420, 1720, edge) * (150 + 160 * n) * ss(1250, 900, z);
  h = Math.max(h, 2.6); if (z > 1125) h = lerp(h, -9, ss(1128, 1270, z)); return h;
}
// name, Breite, Punkte, Optionen
const DEF = () => [
  ['Ringallee', 17, [[-540, 200], [-440, 118], [-200, 105], [60, 104], [300, 105], [470, 118], [560, 210], [572, 420], [572, 700], [565, 960], [500, 1072], [300, 1092], [0, 1096], [-300, 1092], [-500, 1072], [-566, 960], [-572, 700], [-572, 420]], { closed: 1, lamp: 1, type: 1, flat: 1 }],
  ['Westtor', 14, [[-420, 600], [-500, 600], [-566, 600]], { lamp: 1, flat: 1 }], ['Osttor', 14, [[420, 600], [500, 600], [566, 600]], { lamp: 1, flat: 1 }],
  ['Nordtor', 14, [[60, 240], [60, 170], [60, 110]], { lamp: 1, flat: 1 }], ['Strandallee', 14, [[-60, 960], [-60, 1030], [-60, 1090]], { lamp: 1, flat: 1 }],
  ['Drachenpass', 10.5, [[60, 100], [70, 30], [40, -50], [-60, -95], [-190, -110], [-262, -160], [-235, -225], [-120, -240], [20, -238], [130, -262], [168, -322], [110, -378], [-20, -380], [-150, -392], [-232, -440], [-215, -510], [-110, -535], [30, -540], [120, -590], [110, -660], [10, -690], [-110, -700], [-190, -760], [-160, -835], [-50, -870], [50, -925], [40, -1010], [-40, -1060]], { type: 2, rail: 1, touge: 1 }],
  ['Westabfahrt', 11, [[-40, -1060], [-150, -1090], [-290, -1060], [-400, -980], [-470, -870], [-560, -790], [-690, -740], [-790, -640], [-800, -510], [-720, -400], [-640, -290], [-650, -160], [-720, -40], [-700, 80], [-620, 150], [-540, 200]], { type: 2, rail: 1 }],
  ['Kiefernweg', 9.5, [[-40, -1060], [90, -1110], [250, -1090], [380, -1000], [470, -880], [600, -820], [760, -800], [890, -710], [960, -570], [1080, -460], [1190, -330], [1220, -160], [1160, 0], [1060, 90], [1000, 200], [1010, 330], [960, 450], [870, 540], [820, 645]], { type: 2, rail: 1, end: BASE }],
  ['Hafenstraße', 14, [[570, 830], [605, 838], [645, 840]], { lamp: 1, flat: 1 }],
  ['Oststraße', 12, [[560, 210], [680, 160], [800, 120], [930, 110], [1060, 90]], { type: 0, lamp: 1 }],
  ['Arenaweg', 12, [[-572, 760], [-630, 765], [-700, 757], [-748.4, 745.2]], { lamp: 1, flat: 1 }],
  ['Autodrom Kurve 9', 15, [[-760, 640], [-750, 780], [-790, 900], [-900, 950], [-1010, 910], [-1020, 810], [-940, 760], [-900, 690], [-960, 620], [-1080, 640], [-1130, 740], [-1190, 790], [-1240, 700], [-1220, 540], [-1110, 460], [-960, 470], [-840, 490], [-780, 550]], { closed: 1, type: 3, lamp: 1, flat: 1 }],
  ['Nordwesttal', 9.5, [[-790, -640], [-930, -690], [-1080, -650], [-1200, -530], [-1250, -370], [-1200, -210], [-1090, -90], [-1080, 40], [-1160, 160], [-1140, 290], [-1000, 350], [-850, 340], [-720, 330], [-620, 380], [-572, 420]], { type: 2, rail: 1 }],
  // Autobahn auf einem Damm durchs Meer: getrennte Fahrbahnen, min = Mindesthöhe
  ['Küstenautobahn', 26, [[-1157.8, 252.2], [-1196.4, 262.8], [-1262, 352], [-1342, 480], [-1384, 640], [-1390, 806], [-1361, 951], [-1279, 1075], [-1155, 1157], [-1010, 1186], [-600, 1186], [0, 1186], [500, 1186], [960, 1186], [1105, 1157], [1229, 1075], [1311, 951], [1340, 806], [1344, 610], [1324, 410], [1272, 210], [1178.3, 41], [1148.8, 13.9]], { type: 4, rail: 1, lamp: 1, median: 1, min: BASE }],
  ['Auffahrt Strand', 11, [[150, 1096], [235, 1116], [330, 1160], [430, 1182]], { rail: 1, lamp: 1, min: BASE }],
  // ---- Südinsel. arch = Brückenbogen, so viele Meter über dem Wasser. y = Höhe ebener Straßen ----
  ['Inselring', 26, RING, { closed: 1, type: 4, rail: 1, lamp: 1, median: 1, min: 6, isle: 1 }],
  ['Südbrücke', 26, [[BRIDGE, 1186], [BRIDGE, 1500], [BRIDGE, 2000], [BRIDGE, 2500], onto(BRIDGE, 2960)], { type: 4, rail: 1, lamp: 1, median: 1, min: BASE, arch: 32, isle: 1 }],
  ['Feuerberg', 11.5, [onto(-350, 3010), [-335, 3130], [-240, 3240], [-60, 3290], [150, 3310], [330, 3350], [400, 3430], [330, 3510], [150, 3530], [-60, 3550], [-170, 3625], [-110, 3705], [80, 3725], [280, 3735], [370, 3805], [300, 3885], [110, 3895], [-60, 3915], [-130, 3985], [-50, 4065], [120, 4075], [290, 4095], [350, 4175], [270, 4245], [130, 4255], [60, 4330], [130, 4410], [250, 4430]], { type: 2, rail: 1, touge: 1, isle: 1 }],
  ['Schlangental', 14, [[250, 4430], [330, 4510], [430, 4600], [440, 4720], [340, 4810], [180, 4840], [60, 4920], [60, 5050], [180, 5125], [350, 5150], [460, 5240], [430, 5370], [290, 5430], [130, 5470], [50, 5580], [90, 5720], [140, 5850], onto(150, 5990)], { type: 2, rail: 1, isle: 1 }],
  ['Kraterweg', 11, [[250, 4430], [400, 4400], [540, 4320], [680, 4310], [770, 4400], [750, 4520], [830, 4620], [970, 4610], [1040, 4500], [1070, 4370], [1180, 4300], [1290, 4370], [1425, 4400]], { type: 2, rail: 1, isle: 1 }],
  ['Driftpark', 16, [[1500, 4090], [1640, 4025], [1800, 4040], [1900, 4125], [1865, 4230], [1770, 4290], [1790, 4385], [1900, 4415], [2005, 4340], [2100, 4215], [2220, 4190], [2290, 4300], [2245, 4440], [2130, 4520], [2050, 4620], [1910, 4660], [1780, 4600], [1665, 4525], [1550, 4570], [1445, 4515], [1425, 4400], [1500, 4305], [1510, 4210], [1455, 4150]], { closed: 1, type: 3, lamp: 1, flat: 1, y: 16, isle: 1 }],
  ['Parkstraße', 12, [onto(2880, 4320), [2700, 4330], [2500, 4290], [2290, 4300]], { type: 0, lamp: 1, isle: 1 }],
  ['Rauchplatz', 90, [[-1570, 4350], [-1500, 4350], [-1430, 4350]], { type: 3, flat: 1, y: 30, isle: 1, pad: 1 }],
  ['Westweg', 12, [onto(-2500, 4150), [-2330, 4170], [-2130, 4260], [-1930, 4270], [-1740, 4345], [-1570, 4350]], { type: 0, lamp: 1, isle: 1 }],
  ['Moorweg', 11, [[-1430, 4350], [-1290, 4365], [-1150, 4470], [-1000, 4470], [-870, 4360], [-720, 4330], [-580, 4420], [-500, 4560], [-360, 4640], [-220, 4620], [-90, 4700], [-60, 4830], [57, 4925]], { type: 2, rail: 1, isle: 1 }],
  // Dragstrip: 1,2 km schnurgerade und eben, siehe drag.js. type 5 = eigene Bemalung
  ['Dragstrip', 18, [[-2130, 4800], [-1530, 4800], [-930, 4800]], { type: 5, flat: 1, y: 14, lamp: 1, isle: 1, pad: 1 }],
  ['Stripzufahrt', 12, [onto(-2290, 4800), [-2225, 4772], [-2175, 4795], [-2130, 4800]], { type: 0, lamp: 1, isle: 1 }],
];
export function spline(P, closed, step = 4) {        // zentripetale Catmull-Rom, gleichmäßig abgetastet
  const n = P.length, raw = [], at = i => closed ? P[(i + n) % n] : i < 0 ? [2 * P[0][0] - P[1][0], 2 * P[0][1] - P[1][1]] : i >= n ? [2 * P[n - 1][0] - P[n - 2][0], 2 * P[n - 1][1] - P[n - 2][1]] : P[i];
  for (let i = 0; i < (closed ? n : n - 1); i++) {
    const p = [at(i - 1), at(i), at(i + 1), at(i + 2)], t = [0]; for (let k = 1; k < 4; k++) t[k] = t[k - 1] + Math.sqrt(Math.hypot(p[k][0] - p[k - 1][0], p[k][1] - p[k - 1][1]));
    for (let k = 0; k < 40; k++) {
      const u = lerp(t[1], t[2], k / 40), L = (a, b, ta, tb) => [(a[0] * (tb - u) + b[0] * (u - ta)) / (tb - ta), (a[1] * (tb - u) + b[1] * (u - ta)) / (tb - ta)];
      const a = L(p[0], p[1], t[0], t[1]), b = L(p[1], p[2], t[1], t[2]), c = L(p[2], p[3], t[2], t[3]), d = L(a, b, t[0], t[2]), e = L(b, c, t[1], t[3]); raw.push(L(d, e, t[1], t[2]));
    }
  }
  raw.push(closed ? raw[0] : P[n - 1]);
  const len = [0]; for (let i = 1; i < raw.length; i++) len.push(len[i - 1] + Math.hypot(raw[i][0] - raw[i - 1][0], raw[i][1] - raw[i - 1][1]));
  const T = len[len.length - 1], m = Math.round(T / step), out = []; let j = 0;
  for (let i = 0; i <= m; i++) { const s = T * i / m; while (j < len.length - 2 && len[j + 1] < s) j++; const f = (s - len[j]) / (len[j + 1] - len[j] || 1); out.push([lerp(raw[j][0], raw[j + 1][0], f), lerp(raw[j][1], raw[j + 1][1], f)]); }
  return { pts: out, T, ds: T / m };
}
const HC = 28, hk = (x, z) => (Math.floor(x / HC) + 500) * 1000 + Math.floor(z / HC) + 500;
export class GameMap {
  constructor() {
    this.roads = DEF().map(([name, w, P, o], id) => {
      const { pts, T, ds } = spline(P, o.closed), n = pts.length, h = pts.map((p, i) => o.flat ? o.y ?? BASE : Math.max(o.min ?? -99, natural(p[0], p[1])) + (o.arch ? o.arch * ss(40, 760, i * ds) * ss(40, 760, T - i * ds) : 0));
      let H = h; if (!o.flat) for (let pass = 0; pass < 3; pass++) { const r = 30; H = H.map((_, i) => { let s = 0, c = 0; for (let k = -r; k <= r; k++) { const j = i + k; s += o.closed ? H[(j + n - 1) % (n - 1)] : j < 0 ? H[0] : j >= n ? H[n - 1] : H[j]; c++; } return s / c; }); }
      if (!o.flat) for (let k = 0; k < 60; k++) {        // Steigung begrenzen
        const g = .125 * ds, F = H.slice(), B = H.slice(); for (let i = 1; i < n; i++) F[i] = clamp(F[i], F[i - 1] - g, F[i - 1] + g); for (let i = n - 2; i >= 0; i--) B[i] = clamp(B[i], B[i + 1] - g, B[i + 1] + g); H = F.map((f, i) => (f + B[i]) / 2);
      }
      if (o.closed) H[n - 1] = H[0];
      const S = pts.map((p, i) => { const a = pts[o.closed ? (i - 1 + n - 1) % (n - 1) : Math.max(0, i - 1)], b = pts[o.closed ? (i + 1) % (n - 1) : Math.min(n - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return { x: p[0], z: p[1], y: H[i], tx: (b[0] - a[0]) / l, tz: (b[1] - a[1]) / l, s: i * ds, k: 0, bank: 0 }; });
      for (let i = 0; i < n; i++) { const a = S[Math.max(0, i - 2)], b = S[Math.min(n - 1, i + 2)]; S[i].k = (a.tx * b.tz - a.tz * b.tx) / (4 * ds); }
      return { id, name, w, hw: w / 2, S, len: T, ds, ...o, type: o.type || 0 };
    });
    // Enden an Nachbarstraßen angleichen
    for (const r of this.roads) if (!r.closed && !r.flat) for (const [e, dir] of [[0, 1], [r.S.length - 1, -1]]) {
      const p = r.S[e]; let best = null, bd = 30;
      for (const q of this.roads) if (q !== r) for (const s of q.S) { const d = Math.hypot(s.x - p.x, s.z - p.z); if (d < bd) { bd = d; best = s; } }
      if (e && r.end !== undefined) best = { y: r.end };
      if (best) { const dy = (best.end ?? best.y) - p.y; p.end = best.y; const K = Math.min(150, r.S.length - 1); for (let k = 0; k < K; k++) r.S[e + dir * k].y += dy * ss(K, 0, k); if (e && r.end !== undefined) for (let k = 0; k < 30; k++) { const p = r.S[e - k]; p.y = lerp(r.end, p.y, ss(3, 30, k)); } }
    }
    this.hash = new Map();
    for (const r of this.roads) for (let i = 0; i < r.S.length - 1; i++) { const a = r.S[i], b = r.S[i + 1], R = r.hw + 34; const ks = new Set(); for (let x = -R; x <= R + 1; x += HC * .9) for (let z = -R; z <= R + 1; z += HC * .9) ks.add(hk((a.x + b.x) / 2 + x, (a.z + b.z) / 2 + z)); for (const k of ks) (this.hash.get(k) || this.hash.set(k, []).get(k)).push(r.id * 4096 + i); }
    this.obs = new Map(); this.boxes = []; this.circles = []; for (const r of this.roads) r.over = []; this.mouths(); this.junction();
  }
  junction() {                                  // Leitplanken dort öffnen, wo Straßen zusammentreffen
    for (const r of this.roads) for (const s of r.S) { s.open = 0; for (const q of this.roads) if (q !== r) { const n = this.near(s.x, s.z, q.id); if (n && n.d < q.hw + r.hw + 9) s.open = 1; } }
    this.bays = BAYS.map(([n, f, sd]) => { const r = this.road(n), s = f * r.len, p = this.at(r, s, sd * (r.hw + 8)); for (const q of r.S) if (Math.abs(q.s - s) < 13) q.gap = sd; return { r, s, sd, x: p.x, z: p.z }; });
  }
  // Nächste Straße. only = nur diese, all = Feld, das je Straße im Umkreis von 4 m den nächsten Punkt aufnimmt
  near(x, z, only = -1, all = null) {
    const key = hk(x, z), L = this.hash.get(key); if (!L) return null; const D = this.nD ??= new Float64Array(this.roads.length), I = this.nI ??= new Int32Array(this.roads.length); D.fill(1e9); let best = null, bd = 1e9;
    for (const c of L) {
      const rid = c >> 12; if (only >= 0 && rid !== only) continue; const S = this.roads[rid].S, i = c & 4095, a = S[i], b = S[i + 1], dx = b.x - a.x, dz = b.z - a.z, px = x - a.x, pz = z - a.z, t = clamp((px * dx + pz * dz) / (dx * dx + dz * dz), 0, 1), ex = px - dx * t, ez = pz - dz * t, d = ex * ex + ez * ez;
      if (d < D[rid]) { D[rid] = d; I[rid] = i; }
    }
    for (let k = only < 0 ? 0 : only, e = only < 0 ? D.length : only + 1; k < e; k++) {
      if (D[k] === 1e9) continue; const r = this.roads[k], o0 = Math.sqrt(D[k]) - r.hw; if (o0 >= bd && !(all && o0 < 4)) continue;
      const i = I[k], a = r.S[i], b = r.S[i + 1], dx = b.x - a.x, dz = b.z - a.z, t = clamp(((x - a.x) * dx + (z - a.z) * dz) / (dx * dx + dz * dz), 0, 1), lat = (x - a.x) * -a.tz + (z - a.z) * a.tx; let d = o0 + r.hw;
      if (!r.closed && (!i && !t || i === r.S.length - 2 && t === 1)) d = r.hw + Math.hypot(Math.max(0, Math.abs(lat) - r.hw), t ? (x - b.x) * b.tx + (z - b.z) * b.tz : (a.x - x) * a.tx + (a.z - z) * a.tz);   // Straßen enden gerade, nicht als Halbkreis
      const n = { r, i, t, d, a, b, y: a.y + (b.y - a.y) * t, lat, s: a.s + r.ds * t }, o = d - r.hw; if (all && o < 4) all.push(n); if (o < bd) { bd = o; best = n; }
    }
    if (only < 0 && best && bd > 0 && this.mouthHash) for (const m of this.mouthHash.get(key) || []) { const e = this.fillet(m, x, z); if (e && e.e < bd) { bd = e.e; best = { ...e.n, d: e.n.r.hw + e.e, corner: m }; } }
    return best;
  }
  // Einmündungen: r endet auf q.  L = wie weit die Ecken reichen, spitze Auffahrten brauchen mehr. Die Ecken sind ausgerundet, dort liegt ebenfalls Asphalt. e = Abstand zum Rand der Rundung, negativ = darauf
  mouths() {
    this.mouth = []; this.mouthHash = new Map();
    for (const r of this.roads) if (!r.closed && !r.pad) for (const [e, s] of [[0, 0], [r.S.length - 1, r.len]]) for (const q of this.roads) {
      if (q === r) continue; const p = r.S[e], n = this.near(p.x, p.z, q.id); if (!n || n.d > q.hw) continue;
      if (q.over.some(o => o.m.q === r && Math.hypot(o.m.x - p.x, o.m.z - p.z) < 30)) continue;      // Enden treffen aufeinander: die erste Straße gibt die Höhe vor
      const flat = Math.abs(p.tx * n.a.tx + p.tz * n.a.tz) > .85, m = { r, q, s, x: p.x, z: p.z, R: r.median ? 14 : 9, L: flat ? 150 : 75 }; const f = this.at(r, s ? s - 45 : 45), v = this.near(f.x, f.z, q.id); m.side = v ? Math.sign(v.lat) : 0; this.mouth.push(m); r.over.push({ m, D: r.hw + 14 });
      const ks = new Set(), W = m.L + 15; for (let x = -W; x <= W; x += HC * .9) for (let z = -W; z <= W; z += HC * .9) ks.add(hk(p.x + x, p.z + z)); for (const k of ks) (this.mouthHash.get(k) || this.mouthHash.set(k, []).get(k)).push(m);
    }
  }
  fillet(m, x, z) {
    if ((x - m.x) ** 2 + (z - m.z) ** 2 > (m.L + 15) ** 2) return null; const n = this.near(x, z, m.r.id); if (!n || Math.abs(n.s - m.s) > m.L) return null; const b = n.d - m.r.hw, R = m.L > 100 ? m.R * ss(0, 70, Math.abs(n.s - m.s)) : m.R; if (b > R) return null; const q = this.near(x, z, m.q.id); if (!q) return null; const a = q.d - m.q.hw;
    if (a > R || a < 0 || b < 0 || q.lat * m.side < 0) return null; return { n, e: R - Math.hypot(R - a, R - b) };
  }
  // Höhe der Fahrbahn von n.r an einem Punkt: gleitet an Einmündungen in die Fläche der durchgehenden Straße, damit keine Stufe bleibt
  surf(n, x, z) {
    let y = n.y; for (const { m, D } of n.r.over) { if (Math.abs(n.s - m.s) > m.L + 15) continue; const q = this.near(x, z, m.q.id); if (q && q.d - m.q.hw < D) y = lerp(y, this.surf(q, x, z), ss(D, 0, q.d - m.q.hw)); } return y;
  }
  build(prog) {                                 // Höhenraster
    const n = this.n = Math.floor(2 * EXT / CELL) + 1; this.grids = [{ x0: -EXT, z0: -EXT, cell: CELL, nx: n, nz: n }, { ...ISLE }]; for (const g of this.grids) { g.H = new Float32Array(g.nx * g.nz); g.D = new Uint8Array(g.nx * g.nz); this.grid(g); } this.H = this.grids[0].H; this.D = this.grids[0].D;
  }
  // Brücke: dort trägt kein Damm die Fahrbahn, das Gelände bleibt Meeresgrund
  hang(r, s) { return r.arch && s > 85 && s < r.len - 105; }
  grid({ x0, z0, cell, nx, nz, H, D }) {
    for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) {
      const x = x0 + i * cell, z = z0 + j * cell, N = natural(x, z), L = this.hash.get(hk(x, z)); let h = N, road = 255;
      if (L) {
        let W = 0, Y = 0, mn = 1e9, rw = 1e9, my = 0, low = 1e9, dach = 1e9, unter = 1e9;
        for (const c of L) { const r = this.roads[c >> 12], a = r.S[c & 4095]; const b = r.S[(c & 4095) + 1], dx = b.x - a.x, dz = b.z - a.z, t = clamp(((x - a.x) * dx + (z - a.z) * dz) / (dx * dx + dz * dz), 0, 1), e = Math.hypot(x - a.x - dx * t, z - a.z - dz * t), d = Math.max(0, e - r.hw), w = 1 / (d * d * d + 2), y0 = a.y + (b.y - a.y) * t; if (this.hang(r, a.s)) { unter = Math.min(unter, d); if (d < 9) dach = Math.min(dach, y0 - .6); continue; } const y = r.over.length ? this.surf({ r, y: y0, s: a.s + r.ds * t }, x, z) : y0; W += w; Y += w * y; if (r.over.length && d < 6) low = Math.min(low, y); if (d < mn || d === mn && e < rw) { mn = d; rw = e; my = y; } }   // auf der Fahrbahn zählt das nächste Stück, sonst ragt das Gelände an Steigungen durch
        if (mn < 1e8) {
        for (const m of this.mouthHash.get(hk(x, z)) || []) { const e = this.fillet(m, x, z); if (e && e.e < mn) { mn = Math.max(0, e.e); my = this.surf(e.n, x, z); } }
        const f = ss(33, 5, mn), avg = mn < 5 ? my : lerp(my, Y / W, ss(5, 12, mn)); h = lerp(N, avg - .22 - .3 * ss(4, 0, mn), f); for (const b of this.bays) { const e = Math.hypot(x - b.x, z - b.z); if (e < 27 && mn > .5) h = lerp(h, my - .12, ss(26, 14, e)); } h = Math.min(h, low - .1); road = Math.min(255, mn * 6); }
        h = Math.min(h, dach); road = Math.min(road, unter * 6);   // unter der Brücke wächst nichts durch die Fahrbahn
      }
      // Abstand auch zu Stadt und Hafen, sonst zieht die Glättung zwischen den Rasterpunkten das Gras bis auf die Randstraßen
      road = Math.min(road, 6 * rectD(x, z, CITYR), 6 * rectD(x, z, HARBR));
      if (x > CITY.x0 - 8 && x < CITY.x1 + 8 && z > CITY.z0 - 8 && z < CITY.z1 + 8) { h = BASE - .4; road = 0; }
      if (x > HARBOR.x0 - 6 && x < HARBOR.x1 + 6 && z > HARBOR.z0 - 6 && z < HARBOR.z1 + 6) { h = BASE - .4; road = 0; }
      H[j * nx + i] = h; D[j * nx + i] = road;
    }
  }
  terr(x, z) {
    const g = this.grids[z > EXT ? 1 : 0]; if (z > EXT && (z < g.z0 || x < g.x0 || x > g.x0 + (g.nx - 1) * g.cell || z > g.z0 + (g.nz - 1) * g.cell)) return -9;
    const n = g.nx, fx = clamp((x - g.x0) / g.cell, 0, n - 1.001), fz = clamp((z - g.z0) / g.cell, 0, g.nz - 1.001), i = fx | 0, j = fz | 0, u = fx - i, v = fz - j, H = g.H, k = j * n + i; return u + v < 1 ? H[k] + (H[k + 1] - H[k]) * u + (H[k + n] - H[k]) * v : H[k + n + 1] + (H[k + n] - H[k + n + 1]) * (1 - u) + (H[k + 1] - H[k + n + 1]) * (1 - v);
  }
  height(x, z, out) {
    if (x > CITY.x0 - 8 && x < CITY.x1 + 8 && z > CITY.z0 - 8 && z < CITY.z1 + 8) {
      if (out) { out.off = 0; out.road = null; out.city = 1; } const p = CITY.p, ax = Math.abs(((x - CITY.x0) % p + p + p / 2) % p - p / 2), az = Math.abs(((z - CITY.z0) % p + p + p / 2) % p - p / 2);
      const e = Math.min(ax, az) - CITY.hw; return BASE + .14 * ss(-.05, .25, e) * (x > CITY.x0 - 8 && x < CITY.x1 + 8 ? 1 : 0);
    }
    if (x > HARBOR.x0 && x < HARBOR.x1 && z > HARBOR.z0 && z < HARBOR.z1) { if (out) { out.off = 0; out.road = null; out.city = 2; } return BASE; }
    const all = [], q = this.near(x, z, -1, all), t = this.terr(x, z); if (out) { out.city = 0; out.road = q; }
    if (!q || q.d > q.r.hw + 4) { if (out) out.off = 1; return t; }
    if (out) out.off = q.d > q.r.hw + .6 ? 1 : 0;
    // Liegen mehrere Straßen nebeneinander, zählt jede nach ihrer Nähe. So springt die Höhe nirgends von einer zur anderen
    let W = 0, Y = 0, top = 0; const add = (n, o) => { const w = 1 - ss(.8, 4, o); if (w > 0) { W += w; Y += w * this.surf(n, x, z); if (w > top) top = w; } };
    if (all.length === 1 && !q.corner && q.d <= q.r.hw + .8) return this.surf(q, x, z);
    for (const n of all) add(n, n.d - n.r.hw); if (q.corner) add(q, q.d - q.r.hw); return W ? lerp(t, Y / W, top) : t;
  }
  ground(x, z) {
    const o = {}, h = this.height(x, z, o), e = 1.2; o.h = h; o.gx = (this.height(x + e, z) - this.height(x - e, z)) / (2 * e); o.gz = (this.height(x, z + e) - this.height(x, z - e)) / (2 * e);
    o.grip = (o.off ? .62 : 1) * (this.wetGrip ?? 1); return o;
  }
  key(x, z) { return (Math.floor(x / 20) + 500) * 1000 + Math.floor(z / 20) + 500; }
  addBox(x, z, hx, hz, h = 5) { const b = { x, z, hx, hz, h, y: z > 1200 ? Math.max(BASE, this.terr(x, z)) : BASE }; this.boxes.push(b); for (let i = Math.floor((x - hx - 3) / 20); i <= Math.floor((x + hx + 3) / 20); i++) for (let j = Math.floor((z - hz - 3) / 20); j <= Math.floor((z + hz + 3) / 20); j++) { const k = (i + 500) * 1000 + j + 500; (this.obs.get(k) || this.obs.set(k, []).get(k)).push(b); } return b; }
  addCircle(x, z, r, soft) { const c = { x, z, r, soft, y: z > 1200 ? Math.max(BASE, this.terr(x, z)) : BASE }; for (let i = -1; i <= 1; i += 2) for (let j = -1; j <= 1; j += 2) { const k = this.key(x + i * (r + 2.5), z + j * (r + 2.5)); const L = this.obs.get(k) || this.obs.set(k, []).get(k); if (!L.includes(c)) L.push(c); } return c; }   // auf der Insel liegt das Land höher
  // Abstand zur nächsten Wand (für Wandnähe-Bonus) und Kollision eines Fahrzeugs
  collide(car, L, W, cb) {
    const sn = Math.sin(car.yaw), cs = Math.cos(car.yaw), r = W * .92, off = L / 2 - r; let wall = 9, imp = 0;
    for (const o of [off, 0, -off]) {
      const px = sn * o, pz = cs * o, x = car.x + px, z = car.z + pz;
      for (const b of this.obs.get(this.key(x, z)) || []) {
        let nx, nz, d; if (b.soft && b.down) continue;
        if (b.r) { nx = x - b.x; nz = z - b.z; const l = Math.hypot(nx, nz) || 1; nx /= l; nz /= l; d = l - b.r - r * .85; }
        else { const cx = clamp(x, b.x - b.hx, b.x + b.hx), cz = clamp(z, b.z - b.hz, b.z + b.hz); nx = x - cx; nz = z - cz; let l = Math.hypot(nx, nz); if (l < 1e-4) { const a = b.hx - Math.abs(x - b.x), c = b.hz - Math.abs(z - b.z); if (a < c) { nx = Math.sign(x - b.x) || 1; nz = 0; l = -a; } else { nx = 0; nz = Math.sign(z - b.z) || 1; l = -c; } } else { nx /= l; nz /= l; } d = l - r; }
        if (car.y > (b.y ?? BASE) + (b.h ?? 6)) continue;
        if (d < 0) { if (b.soft) { b.down = 1; cb?.(0, x, z, b); car.vx *= .97; car.vz *= .97; } else { const v = car.collide(nx, nz, -d, px - nx * r, pz - nz * r); imp = Math.max(imp, v); if (v > .5) cb?.(v, x - nx * r, z - nz * r); } } else if (!b.soft) wall = Math.min(wall, d);
      }
      const q = this.near(x, z);
      if (q && q.r.rail && !q.a.open && !(q.a.gap && q.a.gap === Math.sign(q.lat)) && Math.abs(car.y - q.y) < 3) { const lim = q.r.hw + 1.15 - r, al = Math.abs(q.lat), over = al - lim; if (over > 0 && over < 2.6) { const g = -Math.sign(q.lat), nx = -q.a.tz * g, nz = q.a.tx * g, v = car.collide(nx, nz, over, px - nx * r, pz - nz * r, .15); imp = Math.max(imp, v); if (v > .5) cb?.(v, x - nx * r, z - nz * r); } wall = Math.min(wall, Math.max(0, -over)); }
      if (q && q.r.median && !q.a.open && Math.abs(car.y - q.y) < 3) { const over = r + .35 - Math.abs(q.lat); if (over > 0) { const g = Math.sign(q.lat) || 1, nx = -q.a.tz * g, nz = q.a.tx * g, v = car.collide(nx, nz, over, px - nx * r, pz - nz * r, .1); imp = Math.max(imp, v); if (v > .5) cb?.(v, x - nx * r, z - nz * r); } }
    }
    // Rand der Stadtkarte. Auf der Brücke geht es weiter, auf der Insel begrenzt das Meer
    const E = 1600, süd = car.z > 1900 || Math.abs(car.x - BRIDGE) < 24 && car.z > 1100; if (!süd && Math.abs(car.x) > E) { car.x = Math.sign(car.x) * E; car.vx *= -.3; } if (car.z < -E) { car.z = -E; car.vz *= -.3; } if (!süd && car.z > 1215) { car.z = 1215; car.vz = -Math.abs(car.vz) * .4; }
    this.wall = wall; return imp;
  }
  // Punkt auf Straße bei Bogenlänge s, seitlicher Versatz lat (links +)
  at(r, s, lat = 0) { const n = r.S.length - 1; if (r.closed) s = (s % r.len + r.len) % r.len; const f = clamp(s / r.ds, 0, n - .001), i = f | 0, t = f - i, a = r.S[i], b = r.S[i + 1]; const tx = lerp(a.tx, b.tx, t), tz = lerp(a.tz, b.tz, t); return { x: lerp(a.x, b.x, t) - tz * lat, z: lerp(a.z, b.z, t) + tx * lat, y: lerp(a.y, b.y, t), tx, tz, yaw: Math.atan2(tx, tz), k: a.k }; }
  // Punkt, der mindestens gap Meter neben jeder Fahrbahn liegt: derselbe, wenn dort frei ist, sonst an den Rand gerückt; null, wenn auch da eine Straße ist
  beside(x, z, gap) { for (let k = 0; k < 2; k++) { const q = this.near(x, z); if (!q || q.d >= q.r.hw + gap - .01) return { x, z }; if (!k) ({ x, z } = this.at(q.r, q.s, (q.lat < 0 ? -1 : 1) * (q.r.hw + gap + .3))); } return null; }
  road(name) { return this.roads.find(r => r.name === name); }
}
