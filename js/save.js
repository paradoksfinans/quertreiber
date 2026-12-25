import { byId } from './cars.js';
import { stockVis } from './carmodel.js';
import { stockSetup } from './physics.js';
const KEY = 'quertreiber.v1';
export const newCar = (id, o = {}) => ({ id, vis: { ...stockVis(byId[id]), ...o }, upg: {}, setup: stockSetup(), swap: 0, own: [], km: 0, best: 0 });
const fresh = () => ({ money: 6000, rep: 0, cars: [], cur: 0, done: {}, coins: [], zones: {}, traps: {}, stats: { drift: 0, best: 0, km: 0, angle: 0 }, opt: { q: '', vol: .7, mus: .35, help: 1, auto: true, autogas: false, touch: 'stick', tod: 'zyklus', wet: 'wechselhaft', blur: true, mph: false }, tod: 18.2 });
export function load() { let s = fresh(); try { const j = JSON.parse(localStorage.getItem(KEY)); if (j) s = merge(s, j); } catch { } s.cars = s.cars.filter(c => byId[c.id]).map(c => { const f = newCar(c.id); return { ...f, ...c, vis: { ...f.vis, ...c.vis }, setup: { ...f.setup, ...c.setup } }; }); s.cur = Math.min(s.cur, Math.max(0, s.cars.length - 1)); return s; }
function merge(a, j) { for (const k in a) if (j[k] !== undefined) a[k] = a[k] && typeof a[k] === 'object' && !Array.isArray(a[k]) ? { ...a[k], ...j[k] } : j[k]; return a; }
export function store(s) { try { localStorage.setItem(KEY, JSON.stringify(s)); return true; } catch { return false; } }
export const exportCode = s => btoa(unescape(encodeURIComponent(JSON.stringify(s))));
export function importCode(t) { const j = JSON.parse(decodeURIComponent(escape(atob(t.trim())))); if (!Array.isArray(j.cars)) throw 0; localStorage.setItem(KEY, JSON.stringify(j)); }
