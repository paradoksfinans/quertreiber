import { byId } from './cars.js';
import { stockVis } from './carmodel.js';
import { stockSetup } from './physics.js';
import { house, settle } from './estate.js';
const KEY = 'quertreiber.v1';
const FORM = 2;   // Version der Fahrzeugformen
// Serienflügel und Serienfelge vor dem Karosserie-Update; wer Serie fährt, bekommt die neue Serie
const OLD = { kaido86: [1, 1], sylph13: [2, 3], sylph14: [5, 4], sylph15: [2, 2], flip180: [3, 5], wankel7: [2, 2], aquila80: [5, 6], aquila90: [1, 8], horizon34: [5, 2], titan35: [5, 9], zenith33: [0, 3], raijin9: [5, 7], boreal: [5, 1], kumo: [2, 0], mikan: [0, 5], brocken30: [5, 1], brocken46: [1, 2], brocken82: [1, 8], sternau190: [4, 7], sternau63: [1, 0], elfer: [4, 6], elferk: [6, 3], quadra: [5, 9], hase: [0, 5], elk: [0, 7], bronco69: [1, 0], bronco15: [1, 8], marauder: [1, 0], stinger: [1, 8], rosso40: [5, 0], tauro: [3, 9], velox: [2, 6], packesel: [0, 7], kobold: [0, 3] };
const renew = c => { const v = { ...c.vis }, o = OLD[c.id], n = stockVis(byId[c.id]); if (c.id === 'kanzler600' && v.color === 0x46301f) v.color = n.color;   // Tarıks Wagen war kurz braun
  if (byId[c.id].own && !v.o) { if (v.rim === 12 && !c.own?.includes('rim12')) { v.rim = n.rim; if (v.rimCol === 0x2c2d30) v.rimCol = n.rimCol; } v.o = 1; } if (v.m === FORM || !o) return v; if (v.spoiler === o[0]) v.spoiler = n.spoiler; if (v.rim === o[1]) { v.rim = n.rim; if (c.id === 'kaido86' && v.rimCol === 0xb9bdc4) v.rimCol = n.rimCol; } v.m = FORM; return v; };
export const newCar = (id, o = {}) => ({ id, vis: { ...stockVis(byId[id]), m: FORM, ...o }, upg: {}, setup: stockSetup(), swap: 0, own: [], km: 0, best: 0 });
const fresh = () => ({ name: '', scenes: [], tips: [], gift: 0, quests: {}, track: '', seen: 0, money: 6000, rep: 0, cars: [], cur: 0, est: { hof: 0 }, till: 0, done: {}, coins: [], zones: {}, traps: {}, stats: { drift: 0, best: 0, km: 0, angle: 0 }, opt: { q: '', vol: .7, mus: .35, help: 1, auto: true, autogas: false, touch: 'stick', tod: 'zyklus', wet: 'wechselhaft', blur: true, mph: false, nav: true }, tod: 18.2 });
export function load() { let s = fresh(), old = 0; try { const j = JSON.parse(localStorage.getItem(KEY)); if (j) { s = merge(s, j); old = !j.est; } } catch { } s.cars = s.cars.filter(c => byId[c.id]).map(c => { const f = newCar(c.id); return { ...f, ...c, vis: { ...f.vis, ...renew(c) }, setup: { ...f.setup, ...c.setup } }; }); if (s.gift < 3) { for (const [e, id] of [...(s.gift ? [] : [['xg', 'orkan63'], ['xl', 'falke4']]), ...(s.gift > 1 ? [] : [['cb', 'floh6'], ['db', 'kanzler600'], ['hb', 'hase4']]), ['bb', 'hase6'], ['fb', 'hase7'], ['gb', 'kontor200']]) if (s.done[e] && !s.cars.some(c => c.id === id)) s.cars.push(newCar(id)); s.gift = 3; } s.cur = Math.min(s.cur, Math.max(0, s.cars.length - 1)); if (old) house(s); else settle(s); return s; }
function merge(a, j) { for (const k in a) if (j[k] !== undefined) a[k] = a[k] && typeof a[k] === 'object' && !Array.isArray(a[k]) ? { ...a[k], ...j[k] } : j[k]; return a; }
export function store(s) { try { localStorage.setItem(KEY, JSON.stringify(s)); return true; } catch { return false; } }
export const exportCode = s => btoa(unescape(encodeURIComponent(JSON.stringify(s))));
export function importCode(t) { const j = JSON.parse(decodeURIComponent(escape(atob(t.trim())))); if (!Array.isArray(j.cars)) throw 0; localStorage.setItem(KEY, JSON.stringify(j)); }
