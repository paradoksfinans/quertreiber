// Eingabe für Story 3: Stick links, Blick rechts, Knöpfe, dazu Tastatur. Liefert nur Werte, bewegt selbst nichts
const cl = (x, a, b) => x < a ? a : x > b ? b : x;
export class Steuerung {
  constructor(flaeche, stick) {
    this.x = this.y = 0; this.blickX = this.blickY = 0; this.K = {}; this.T = {}; this.P = new Map(); this.stick = stick; this.knopf = stick.firstElementChild; const weg = e => { const p = this.P.get(e.pointerId); if (!p) return; this.P.delete(e.pointerId); if (p.links) { this.x = this.y = 0; this.stick.classList.remove('an'); } };
    flaeche.addEventListener('pointerdown', e => { const links = e.clientX < innerWidth * .45 && ![...this.P.values()].some(p => p.links); this.P.set(e.pointerId, { links, x: e.clientX, y: e.clientY, x0: e.clientX, y0: e.clientY }); try { flaeche.setPointerCapture(e.pointerId); } catch { } if (links) { this.stick.style.left = e.clientX + 'px'; this.stick.style.top = e.clientY + 'px'; this.stick.classList.add('an'); this.knopf.style.transform = ''; } });
    flaeche.addEventListener('pointermove', e => { const p = this.P.get(e.pointerId); if (!p) return; if (!p.links) { this.blickX += e.clientX - p.x; this.blickY += e.clientY - p.y; } else { let dx = e.clientX - p.x0, dy = e.clientY - p.y0; const l = Math.hypot(dx, dy), R = 56; if (l > R) { dx *= R / l; dy *= R / l; } this.x = dx / R; this.y = -dy / R; this.knopf.style.transform = `translate(${dx}px,${dy}px)`; } p.x = e.clientX; p.y = e.clientY; });
    for (const n of ['pointerup', 'pointercancel', 'lostpointercapture']) flaeche.addEventListener(n, weg);
    for (const b of document.querySelectorAll('[data-in]')) { const k = b.dataset.in, aus = () => { b.classList.remove('an'); this.T[k] = 0; }; b.addEventListener('pointerdown', e => { e.preventDefault(); b.classList.add('an'); this.T[k] = 1; try { b.setPointerCapture(e.pointerId); } catch { } }); for (const n of ['pointerup', 'pointercancel', 'lostpointercapture']) b.addEventListener(n, aus); }
    addEventListener('keydown', e => { if (e.target.matches?.('textarea,input')) return; if (/^(Arrow|Space)/.test(e.code)) e.preventDefault(); if (!e.repeat && e.code === 'KeyE') this.aktion?.(); this.K[e.code] = 1; }); addEventListener('keyup', e => this.K[e.code] = 0); addEventListener('blur', () => this.los()); addEventListener('contextmenu', e => { if (!e.target.matches?.('textarea')) e.preventDefault(); });
  }
  los() { this.K = {}; this.T = {}; this.P.clear(); this.x = this.y = 0; this.stick.classList.remove('an'); for (const b of document.querySelectorAll('[data-in].an')) b.classList.remove('an'); }
  achsen() { const k = this.K; return { x: cl(this.x + (k.KeyD || k.ArrowRight ? 1 : 0) - (k.KeyA || k.ArrowLeft ? 1 : 0), -1, 1), y: cl(this.y + (k.KeyW || k.ArrowUp ? 1 : 0) - (k.KeyS || k.ArrowDown ? 1 : 0), -1, 1) }; }
  fahren() { const k = this.K, a = this.achsen(), s = -a.x; return { steer: Math.sign(s) * Math.abs(s) ** 1.25, thr: this.T.gas || k.KeyW || k.ArrowUp ? 1 : 0, brk: this.T.brk || k.KeyS || k.ArrowDown ? 1 : 0, hb: !!(this.T.hb || k.Space), nos: false }; }
  blick() { const r = [this.blickX, this.blickY]; this.blickX = this.blickY = 0; return r; }
}
