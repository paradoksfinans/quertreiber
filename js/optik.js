// Wählbare Materialien für das optische Tuning: Scheiben, Leuchtenglas, Zierteile, Beklebung, Kennzeichen, Reifenflanke
import * as THREE from 'three';

const canvas = (w, h, draw) => { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.anisotropy = 8; t.colorSpace = THREE.SRGBColorSpace; return t; };
const css = n => '#' + (n >>> 0).toString(16).padStart(6, '0'), hell = n => ((n >> 16 & 255) * .3 + (n >> 8 & 255) * .59 + (n & 255) * .11) > 140;
const FONT = '"Saira Extra Condensed","Arial Narrow",Impact,sans-serif', cache = new Map();
// höchstens 24 Texturen behalten, die älteste fliegt raus
function merk(k, f) { if (cache.has(k)) { const m = cache.get(k); cache.delete(k); cache.set(k, m); return m; } if (cache.size > 23) { const [a, m] = cache.entries().next().value; m.map?.dispose(); m.dispose(); cache.delete(a); } const m = f(); cache.set(k, m); return m; }
const folie = (map, o = {}) => new THREE.MeshStandardMaterial({ map, transparent: true, depthWrite: false, roughness: .35, metalness: 0, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4, side: THREE.DoubleSide, ...o });
const passend = (g, t, px, w) => { g.font = `italic 900 ${px}px ${FONT}`; const m = g.measureText(t).width; if (m > w) g.font = `italic 900 ${Math.floor(px * w / m)}px ${FONT}`; };

export function bannerMat(v, ba) {
  const art = v.banner | 0, t = String(v.btxt || '').toUpperCase(), h = Math.max(96, Math.min(320, Math.round(1024 / ba))), c3 = v.color3 ?? 0xe8331c;
  return merk(['b', art, t, h, c3].join(), () => folie(canvas(1024, h, g => {
    if (art < 3) { g.fillStyle = art === 1 ? '#08080a' : css(c3); g.fillRect(0, 0, 1024, h); if (art === 1) { g.fillStyle = css(c3); g.fillRect(0, h * .9, 1024, h * .1); } }
    g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = art === 3 ? css(c3) : art === 1 || !hell(c3) ? '#fff' : '#101012'; passend(g, t, h * .86, 940); g.fillText(t, 512, h * (art === 1 ? .48 : .54));
  })));
}
// Erfundene Teilehersteller, damit nichts nach echter Marke aussieht
const SPONSOR = ['KURVENÖL', 'GÖKHAN GARAGE', 'QUERLUFT', 'REIFENRAUCH 24', 'DÖNER DRIFT TEAM', 'SELIM AUTOMOBILE', 'BOOSTBÄR', 'SPERRE 100 %'];
export function dekoMat(v, da) {
  const art = v.deko | 0, c3 = v.color3 ?? 0xe8331c, base = v.vinyl === 3 || v.vinyl === 10 ? v.color2 : v.color, ink = hell(base ?? 0) ? '#101012' : '#f6f6f2', t = String(v.dtxt || '').toUpperCase(), nr = String(v.nr ?? ''), h = Math.max(256, Math.min(640, Math.round(1024 / da)));
  return merk(['d', art, t, nr, ink, c3, h].join(), () => folie(canvas(1024, h, g => {
    g.textBaseline = 'middle'; const logo = (i, x, y, w, px) => { const s = SPONSOR[i % SPONSOR.length], bg = i % 3 === 0; g.textAlign = 'center'; passend(g, s, px, w - 16); const m = g.measureText(s).width; if (bg) { g.fillStyle = css(c3); g.beginPath(); g.moveTo(x - m / 2 - 16, y + px * .55); g.lineTo(x - m / 2 - 4, y - px * .55); g.lineTo(x + m / 2 + 16, y - px * .55); g.lineTo(x + m / 2 + 4, y + px * .55); g.fill(); } g.fillStyle = bg ? hell(c3) ? '#101012' : '#fff' : ink; g.fillText(s, x, y + px * .04); };
    const reihe = (y, a, n, px) => { for (let i = 0; i < n; i++) logo(a + i, 1024 * (i + .5) / n, y, 1024 / n - 12, px); };
    const nummer = (x, y, r) => { g.fillStyle = '#f6f6f2'; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); g.lineWidth = r * .09; g.strokeStyle = css(c3); g.beginPath(); g.arc(x, y, r * .88, 0, 7); g.stroke(); g.fillStyle = '#101012'; g.textAlign = 'center'; passend(g, nr, r * 1.35, r * 1.5); g.fillText(nr, x - r * .04, y + r * .06); };
    const schrift = (x, y, px, w, s = t) => { g.textAlign = 'center'; passend(g, s, px, w); g.lineJoin = 'round'; g.lineWidth = px * .09; g.strokeStyle = ink; g.strokeText(s, x, y); g.fillStyle = css(c3); g.fillText(s, x, y); };
    if (art === 1) { reihe(h * .62, 0, 3, h * .13); reihe(h * .83, 3, 4, h * .11); }
    if (art === 2) nummer(512, h * .46, h * .43);
    if (art === 3) schrift(512, h * .52, h * .82, 960);
    if (art === 4) { schrift(512, h * .42, h * .62, 940, 'ドリフト'); passend(g, 'DORIFUTO', h * .15, 400); g.fillStyle = ink; g.fillText('D O R I F U T O', 512, h * .87); }
    if (art === 5) { nummer(230, h * .36, h * .33); schrift(660, h * .34, h * .5, 640); reihe(h * .84, 1, 4, h * .115); }
  })));
}
const PLST = [['#f3f3ee', '#111', '#1c4fb5'], ['#0b0b0c', '#f1f1ec', '#0b0b0c'], ['#f2c410', '#111', '#1c4fb5'], ['#17181a', '#e9e9e4', '#8a1010'], ['#173a7a', '#f4e9b8', '#173a7a']], plates = {};
export function plateTex(txt, art = 0) {
  const k = art + txt; if (plates[k]) return plates[k]; const L = Object.keys(plates); if (L.length > 30) { plates[L[0]].dispose(); delete plates[L[0]]; }
  const [bg, fg, eu] = PLST[art] || PLST[0]; return plates[k] = canvas(256, 60, g => { g.fillStyle = bg; g.fillRect(0, 0, 256, 60); if (art === 3) for (let y = 0; y < 15; y++) for (let x = 0; x < 64; x++) { g.fillStyle = ((x + y) >> 1) % 2 ? '#2b2d31' : '#101113'; g.fillRect(x * 4, y * 4, 4, 4); } g.strokeStyle = fg; g.lineWidth = 4; g.strokeRect(3, 3, 250, 54); g.fillStyle = eu; g.fillRect(5, 5, 26, 50); g.fillStyle = fg; g.font = 'bold 42px "Arial Narrow",Arial,sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(txt, 142, 32, 208); });
}
export const schildMat = () => merk('taxi', () => { const map = canvas(256, 84, g => { g.fillStyle = '#ffd21c'; g.fillRect(0, 0, 256, 84); g.fillStyle = '#111'; for (let i = 0; i < 16; i++) { g.fillRect(i * 16, i % 2 ? 0 : 6, 16, 6); g.fillRect(i * 16, i % 2 ? 72 : 78, 16, 6); } g.font = `900 60px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('QUER', 128, 45); }); return new THREE.MeshStandardMaterial({ map, emissiveMap: map, emissive: 0xffffff, emissiveIntensity: .5, roughness: .5 }); });

// ---- Reifenflanke und Bremsscheibe ----
export function flankeMat(v) {
  const art = v.tyr | 0, c = art === 4 ? v.color3 ?? 0xe8331c : 0; return merk(['t', art, c].join(), () => { const map = canvas(1024, 112, g => {
    if (art === 2) { g.fillStyle = '#e9e7e0'; g.fillRect(0, 22, 1024, 62); } else if (art === 3) { g.fillStyle = '#d0121c'; g.fillRect(0, 44, 1024, 15); }
    else { g.fillStyle = art === 4 ? css(c) : '#f1f0ea'; g.textBaseline = 'middle'; g.textAlign = 'center'; g.font = `italic 900 104px ${FONT}`; g.save(); g.translate(512, 60); g.scale(1.45, 1); g.fillText('QUERGUMMI', 0, 0); g.restore(); }
  }); map.wrapS = THREE.RepeatWrapping; map.repeat.x = -2; return folie(map, { roughness: .8 }); });
}
export const discMat = art => merk('s' + art, () => { const map = canvas(1024, 96, g => { g.fillStyle = art === 2 ? '#5b5e62' : '#a9acb1'; g.fillRect(0, 0, 1024, 96); g.fillStyle = art === 2 ? '#141517' : '#2a2c30'; g.strokeStyle = '#2a2c30'; g.lineWidth = 6; for (const y0 of [0, 64]) for (let i = 0; i < 36; i++) { const x = i * 28.444; if (art === 1) { if (i % 2) continue; g.beginPath(); g.moveTo(x, y0 + 4); g.lineTo(x + 22, y0 + 28); g.stroke(); } else for (let k = 0; k < 3; k++) { g.beginPath(); g.ellipse(x + k * 8 + 4, y0 + 7 + k * 9, 4.2, 2.6, 0, 0, 7); g.fill(); } } }); return new THREE.MeshStandardMaterial({ map, roughness: art === 2 ? .5 : .33, metalness: art === 2 ? .35 : .9 }); });

// ---- Einfache Zusatzmaterialien ----
export const fest = {
  weiss: () => merk('weiss', () => new THREE.MeshStandardMaterial({ color: 0xf2f1ea, roughness: .5 })), leder: () => merk('leder', () => new THREE.MeshStandardMaterial({ color: 0x5a3318, roughness: .75, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -3 })),
  blau: () => merk('blau', () => new THREE.MeshStandardMaterial({ color: 0x6277c4, roughness: .24, metalness: 1, emissive: 0x1c1040, emissiveIntensity: .18 })),
};
