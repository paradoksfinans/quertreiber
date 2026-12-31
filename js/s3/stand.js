// Spielstand von Story 3. Eigener Schlüssel; der alte Stand (quertreiber.v1) wird nur gelesen, nie geschrieben.
// save.js wird hier absichtlich nicht eingebunden, damit nichts versehentlich zurückgeschrieben werden kann.
export const KEY = 'quertreiber.s3', ALT = 'quertreiber.v1', KENNUNG = 'S3:', FORM = 1;
const SICHER = KEY + '.sicherung';
export const neu = () => ({ form: FORM, name: 'pilot', abschnitt: 'dorf', modus: 'fuss', ort: {}, auto: {}, haus: {}, zeit: 0 });
const gut = j => !!j && typeof j === 'object' && !Array.isArray(j) && Number.isInteger(j.form) && j.form >= 1 && j.form <= FORM;
// Umbau älterer Formen: heben[n] macht aus Form n die Form n + 1. Unbekannte Felder bleiben erhalten
const heben = {};
function auf(j) { while (j.form < FORM) { j = heben[j.form](j); j.form++; } return { ...neu(), ...j }; }
const lies = k => { try { return JSON.parse(localStorage.getItem(k)); } catch { return null; } };
export function laden() {
  const roh = (() => { try { return localStorage.getItem(KEY); } catch { return null; } })(), j = lies(KEY); if (gut(j)) return { s: auf(j), art: 'geladen' };
  const b = lies(SICHER); if (gut(b)) return { s: auf(b), art: 'aus Sicherung' }; return { s: neu(), art: roh ? 'unlesbar, neu begonnen' : 'neu' };
}
// Erst den letzten guten Stand zur Seite legen, dann schreiben
export function sichern(s) { try { const alt = localStorage.getItem(KEY); if (alt && gut(lies(KEY))) localStorage.setItem(SICHER, alt); localStorage.setItem(KEY, JSON.stringify(s)); return true; } catch { return false; } }
export const alsCode = s => KENNUNG + btoa(String.fromCharCode(...new TextEncoder().encode(JSON.stringify(s))));
export function ausCode(t) { t = t.trim(); if (!t.startsWith(KENNUNG)) throw new Error('Das ist kein Code aus Story 3.'); let j; try { j = JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(t.slice(KENNUNG.length)), c => c.charCodeAt(0)))); } catch { throw new Error('Der Code ist beschädigt.'); } if (!gut(j)) throw new Error('Der Code passt nicht zu dieser Fassung.'); return auf(j); }
export const altRoh = () => { try { return localStorage.getItem(ALT); } catch { return null; } };
export const story2Fertig = () => lies(ALT)?.quests?.s_10_5?.ok === 1;
