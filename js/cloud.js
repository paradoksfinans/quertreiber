// Google-Anmeldung und Online-Spielstand über die REST-Schnittstellen von Firebase.
// Die Anmeldung läuft als Seitenwechsel statt als Popup, weil Popups in der iPhone-App vom Home-Bildschirm unzuverlässig sind.
import { FIREBASE } from './config.js';
const META = 'quertreiber.konto', FLOW = 'quertreiber.anmeldung', SAVE = 'quertreiber.v1', WAIT = 45000;
const ls = { get: k => { try { return JSON.parse(localStorage.getItem(k)); } catch { return null; } }, set: (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch { return false; } }, del: k => { try { localStorage.removeItem(k); } catch { } } };
const hex = b => [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, '0')).join(''), sha = async t => hex(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(t))), rand = () => hex(crypto.getRandomValues(new Uint8Array(24)));
const home = () => location.origin + location.pathname.replace(/index\.html$/, '');
class Fail extends Error { constructor(code, status) { super(code); this.code = code; this.status = status; } }
export async function call(url, opt = {}) {
  let r; try { r = await fetch(url, { cache: 'no-store', ...opt, signal: opt.keepalive ? undefined : AbortSignal.timeout(12000) }); } catch { throw new Fail('OFFLINE', 0); }
  const j = await r.json().catch(() => ({})); if (!r.ok) throw new Fail(j.error?.status && !/^(INVALID_ARGUMENT)$/.test(j.error.status) ? j.error.status : j.error?.message || 'HTTP ' + r.status, r.status); return j;
}
const post = (url, body) => call(url, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) });
export const base = () => `https://firestore.googleapis.com/v1/projects/${FIREBASE.projectId}/databases/(default)/documents`;
const plain = s => { try { const j = JSON.parse(s); return j && Array.isArray(j.cars) ? j : null; } catch { return null; } };
// Prüfsumme über den echten Fortschritt; Position, Uhrzeit und Kilometer zählen nicht als Änderung
const sig = raw => { const j = plain(raw) || {}; return sha(JSON.stringify([j.money, j.rep, (j.cars || []).map(({ km, best, ...c }) => c), j.done, j.coins, j.zones, j.traps, ...(Object.keys(j.quests || {}).length ? [j.quests] : []), ...(j.est ? [j.est] : []), ...(j.rang?.uid || Object.keys(j.rang?.b || {}).length ? [j.rang] : [])])); };

export const cloud = {
  on: !!(FIREBASE.apiKey && FIREBASE.projectId && FIREBASE.clientId), me: ls.get(META), state: '', clash: null, note: '', tok: null, listen: () => { }, weg: async () => { },
  set(state) { this.state = state; this.listen(); },
  keep() { if (this.me) ls.set(META, this.me); },

  // ---- Anmelden ----
  async login() {
    const state = rand(), nonce = rand(); if (!ls.set(FLOW, { state, nonce, t: Date.now() })) throw new Fail('SPEICHER', 0);
    location.assign('https://accounts.google.com/o/oauth2/v2/auth?' + new URLSearchParams({ client_id: FIREBASE.clientId, redirect_uri: home(), response_type: 'id_token', scope: 'openid email profile', state, nonce: await sha(nonce), prompt: 'select_account' }));
  },
  async back() {                              // Rückkehr von Google auswerten
    const q = new URLSearchParams(location.hash.slice(1)), f = ls.get(FLOW); if (!q.has('state') || !(q.has('id_token') || q.has('error'))) return;
    history.replaceState(null, '', home()); ls.del(FLOW);
    if (!f || f.state !== q.get('state') || Date.now() - f.t > 6e5) { this.note = 'Die Anmeldung ist abgelaufen. Versuch es bitte noch einmal.'; return; }
    if (q.has('error')) { this.note = 'Die Anmeldung wurde abgebrochen.'; return; }
    try {
      const r = await post('https://identitytoolkit.googleapis.com/v1/accounts:signInWithIdp?key=' + FIREBASE.apiKey, { postBody: new URLSearchParams({ id_token: q.get('id_token'), providerId: 'google.com', nonce: f.nonce }).toString(), requestUri: home(), returnSecureToken: true, returnIdpCredential: false });
      this.me = { uid: r.localId, name: r.firstName || r.displayName || 'Fahrer', refresh: r.refreshToken, up: null, syn: null }; this.tok = { v: r.idToken, t: Date.now() + (r.expiresIn - 120) * 1000 }; this.keep(); this.note = `Angemeldet als ${this.me.name}`;
    } catch (e) { console.warn('Anmeldung', e.code); this.note = e.status ? 'Google hat die Anmeldung nicht angenommen. Versuch es bitte später noch einmal.' : 'Keine Verbindung. Die Anmeldung hat nicht geklappt.'; }
  },
  async token() {
    if (this.tok && this.tok.t > Date.now()) return this.tok.v;
    try { const r = await call('https://securetoken.googleapis.com/v1/token?key=' + FIREBASE.apiKey, { method: 'POST', headers: { 'content-type': 'application/x-www-form-urlencoded' }, body: new URLSearchParams({ grant_type: 'refresh_token', refresh_token: this.me.refresh }) }); this.me.refresh = r.refresh_token; this.keep(); this.tok = { v: r.id_token, t: Date.now() + (r.expires_in - 120) * 1000 }; return this.tok.v; }
    catch (e) { if (/TOKEN_EXPIRED|INVALID_REFRESH_TOKEN|USER_NOT_FOUND|USER_DISABLED/.test(e.message)) { this.logout(); this.note = 'Bitte melde dich noch einmal mit Google an.'; } throw e; }
  },
  logout() { this.me = null; this.tok = null; this.clash = null; ls.del(META); this.set(''); },

  // ---- Abgleich ----
  doc() { return base() + '/saves/' + this.me.uid; },
  async read() { try { const d = await call(this.doc(), { headers: { authorization: 'Bearer ' + await this.token() } }); return { s: d.fields?.s?.stringValue || '', up: d.updateTime }; } catch (e) { if (e.status === 404 && e.code === 'NOT_FOUND') return null; throw e; } },
  async write(s, up, keepalive) {             // up = Stand, auf dem wir aufbauen; hat sich online etwas geändert, lehnt der Server ab
    const g = await sig(s); this.me.pend = [...(this.me.pend || []), g].slice(-6); this.keep(); const pre = up ? 'currentDocument.updateTime=' + encodeURIComponent(up) : 'currentDocument.exists=false', d = await call(this.doc() + '?' + pre, { method: 'PATCH', keepalive, headers: { 'content-type': 'application/json', authorization: 'Bearer ' + await this.token() }, body: JSON.stringify({ fields: { s: { stringValue: s } } }) });
    this.me.up = d.updateTime; this.me.syn = g; this.me.pend = []; this.keep();
  },
  take(c) {                                   // Online-Stand übernehmen, Grafik- und Bedienoptionen dieses Geräts behalten
    const n = plain(c.s), l = plain(localStorage.getItem(SAVE)); if (!n) throw new Fail('DEFEKT', 0); if (l?.opt) n.opt = { ...n.opt, q: l.opt.q, touch: l.opt.touch, autogas: l.opt.autogas };
    const s = JSON.stringify(n); localStorage.setItem(SAVE, s); return s;
  },
  async start() {                             // vor dem Laden des Spielstands; true, wenn der lokale Stand ersetzt wurde
    if (!this.on) return; await this.back(); if (this.me) await this.sync();
  },
  async sync() {
    if (this.busy || !this.me) return; this.busy = 1; this.state = 'lädt'; const open = this.timer; clearTimeout(open); this.timer = 0;
    try {
      const c = await this.read(), raw = localStorage.getItem(SAVE), l = plain(raw), have = !!l?.cars.length, mine = await sig(raw), dirty = have && mine !== this.me.syn, theirs = c && plain(c.s) ? await sig(c.s) : null;
      if (!theirs) { this.me.up = c?.up || null; if (have) await this.write(raw, this.me.up); }
      else if (theirs === mine) { this.me.up = c.up; this.me.syn = mine; }
      else if (c.up === this.me.up || this.me.pend?.includes(theirs) || theirs === this.me.syn) { this.me.up = c.up; if (dirty) await this.write(raw, c.up); }   // online liegt noch unser eigener letzter Stand
      else if (!dirty && !this.live) { const s = this.take(c); this.me.up = c.up; this.me.syn = await sig(s); }
      else if (have) this.clash = { here: l, there: plain(c.s), c };
      this.keep();
      this.set(this.clash ? 'konflikt' : 'ok');
    } catch (e) { this.fail(e); if (open) this.changed(); } finally { this.busy = 0; }
  },
  fail(e) { console.warn('Spielstand', e.code || e.message); if (this.me) this.set(e.status === 0 ? 'offline' : 'fehler'); },
  changed() { if (this.on && this.me && !this.clash && !this.timer) this.timer = setTimeout(() => { this.timer = 0; this.push(); }, WAIT); },
  async push(leaving) {
    if (!this.on || !this.me || this.clash || this.busy) return; clearTimeout(this.timer); this.timer = 0; this.busy = 1;
    try { const raw = localStorage.getItem(SAVE); if (!plain(raw)?.cars.length || await sig(raw) === this.me.syn) { this.set('ok'); return; } await this.write(raw, this.me.up, leaving && raw.length < 5e4); this.set('ok'); }
    catch (e) { if (['FAILED_PRECONDITION', 'ALREADY_EXISTS', 'NOT_FOUND', 'ABORTED'].includes(e.code)) { this.busy = 0; if (!leaving) await this.sync(); } else { this.fail(e); this.changed(); } } finally { this.busy = 0; }
  },
  async solve(online) {                       // Entscheidung des Spielers; true = Seite neu laden
    const { c } = this.clash; if (online) { const s = this.take(c); this.me.up = c.up; this.me.syn = await sig(s); this.keep(); this.clash = null; return true; }
    try { await this.write(localStorage.getItem(SAVE), c.up); this.clash = null; this.set('ok'); } catch (e) { if (e.code === 'FAILED_PRECONDITION') { this.clash = null; await this.sync(); } else this.fail(e); } return false;
  },
  async erase() { const t = await this.token(); await this.weg(); await call(this.doc(), { method: 'DELETE', headers: { authorization: 'Bearer ' + t } }); await post('https://identitytoolkit.googleapis.com/v1/accounts:delete?key=' + FIREBASE.apiKey, { idToken: t }); this.logout(); },
};
