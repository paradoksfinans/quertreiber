// Treffpunkte in der offenen Welt: Figur, Auto, Schild, Gespräche und Extra-Missionen
import * as THREE from 'three';
import { PEOPLE, WHOS, qid } from './meetstory.js';
import { WHO, SCENES, QUESTS } from './story.js';
import { CHAPTERS, EVENTS, PAY, LEVELS } from './career.js';
import { CarModel, stockVis } from './carmodel.js';
import { byId } from './cars.js';
import { gu } from './gfx.js';
const nf = n => Math.round(n).toLocaleString('de-DE'), box = new THREE.BoxGeometry(1, 1, 1), FONT = '"Saira Extra Condensed","Arial Narrow",Impact,sans-serif', TALL = { gokhan: 2.12, selim: 2.05, selcuk: 2.03 };
const tex = (w, h, f) => { const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; };
export class Meet {
  constructor(g) {
    this.g = g; this.t = 0; this.inv = 25; this.L = WHOS.map(w => this.place(w)); this.by = Object.fromEntries(this.L.map(p => [p.w, p]));
    for (const p of this.L) g.marks.push(p.mark);
  }
  at(w) { return this.by[w]; }
  // ---- Stand ----
  boss(w) { return EVENTS.find(e => e.boss && e.ch === PEOPLE[w].ch); }
  beaten(w) { return !!this.g.save.done[this.boss(w).id]; }
  neu(w) { return PEOPLE[w].f.filter(m => !this.g.miss.done(m.id)).length; }   // offene Missionen von früher
  count(w) { return PEOPLE[w].m.filter(m => this.g.miss.done(m.id)).length; }
  open(q) { return this.beaten(q.who) && (q.f || !q.i || this.g.miss.done(qid(q.who, q.i - 1))); }
  // Szene nach einer geschafften Mission, die noch nicht lief
  scene() { const s = this.g.save; for (const w of WHOS) for (const m of [...PEOPLE[w].m, ...PEOPLE[w].f]) if (this.g.miss.done(m.id) && !s.scenes.includes(m.id + 'o')) return m.id + 'o'; return null; }
  // ---- Bauen ----
  place(w) {
    const g = this.g, P = PEOPLE[w], M = g.map, G = new THREE.Group(), C = new THREE.Color(WHO[w].c); let x, z, yaw, px, pz;
    // Figur bei (x, z) mit Blick nach yaw; davor hält man an
    if (P.bay) { const [n, f, sd] = P.bay, r = M.road(n), q = M.at(r, f * r.len, sd * (r.hw + 10.5)); x = q.x; z = q.z; yaw = Math.atan2(q.tz * sd, -q.tx * sd); } else ({ x, z, yaw } = P.pos);
    const loc = (a, b) => [x + Math.cos(yaw) * a + Math.sin(yaw) * b, z - Math.sin(yaw) * a + Math.cos(yaw) * b], y = M.height(x, z); [px, pz] = loc(2.3, P.bay ? 4.6 : 5);
    if (w === 'gokhan') [px, pz] = loc(1.6, 6.6);
    if (P.bay) this.apron(P.bay);
    const pr = new THREE.Group(); for (const [a, h, b, sx, sy, sz, c, e] of P.props) { const m = new THREE.Mesh(box, new THREE.MeshStandardMaterial({ color: c, emissive: c, emissiveIntensity: e, roughness: .6 })), [wx, wz] = loc(a, b); m.position.set(wx, M.height(wx, wz) + h, wz); m.rotation.y = yaw; m.scale.set(sx, sy, sz); m.castShadow = true; pr.add(m); } G.add(pr);
    // Figur als aufgestelltes Bild, dreht sich zur Kamera
    const h = TALL[w] || 1.97, mat = new THREE.MeshStandardMaterial({ alphaTest: .45, alphaToCoverage: true, side: 2, roughness: .9, emissive: 0xffffff, emissiveIntensity: .1 }), fig = new THREE.Mesh(new THREE.PlaneGeometry(1, 1).translate(0, .5, 0), mat); fig.position.set(x, y, z); fig.scale.set(.8, h, 1); fig.visible = false; fig.castShadow = true; G.add(fig);
    const blob = new THREE.Mesh(new THREE.CircleGeometry(.52, 24).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0, transparent: true, opacity: .4, depthWrite: false })); blob.position.set(x, y + .05, z); blob.renderOrder = 2; G.add(blob);
    // Ring am Boden, dort hält man an
    const rg = new THREE.RingGeometry(2.15, 2.42, 56).rotateX(-Math.PI / 2), rp = rg.attributes.position; for (let i = 0; i < rp.count; i++) rp.setXYZ(i, px + rp.getX(i), M.height(px + rp.getX(i), pz + rp.getZ(i)) + .13, pz + rp.getZ(i)); rg.computeBoundingSphere(); const ring = new THREE.Mesh(rg, new THREE.MeshBasicMaterial({ color: C.clone().multiplyScalar(1.6), transparent: true, opacity: .85, depthWrite: false, side: 2, polygonOffset: true, polygonOffsetFactor: -6, polygonOffsetUnits: -10 })); ring.renderOrder = 6; G.add(ring);
    // Namensschild über dem Kopf, von weitem zu sehen
    const tag = new THREE.Sprite(new THREE.SpriteMaterial({ transparent: true, depthWrite: false })); tag.position.set(x, y + h + 1.15, z); tag.renderOrder = 8; G.add(tag);
    if (P.wand) this.wall(G, loc, yaw, y);
    g.gfx.scene.add(G); M.addCircle(x, z, .35); const p = { w, P, G, fig, tag, ring, loc, x: px, z: pz, fx: x, fz: z, y, h, yaw, sig: '' };
    const self = this; p.mark = { kind: 'person', w, x: px, z: pz, m: ring, n: P.ort, lab: `Mit ${WHO[w].n} reden`, face: w, col: WHO[w].c, get sub() { return self.sub(w); }, go: () => this.visit(w) }; return p;
  }
  apron([n, f, sd]) {                            // Schotterfläche der Haltebucht, folgt dem Gelände
    const M = this.g.map, r = M.road(n), P = [], I = [], U = [], nx = 26, nz = 13; for (let i = 0; i <= nx; i++) for (let k = 0; k <= nz; k++) { const a = i / nx * 2 - 1, wd = 15.5 * Math.sqrt(1 - a ** 6 * .97), q = M.at(r, f * r.len + a * 13.5, sd * (r.hw + .2 + k / nz * wd)); P.push(q.x, M.height(q.x, q.z) + .07, q.z); U.push(q.x / 4, q.z / 4); if (i < nx && k < nz) { const b = i * (nz + 1) + k; I.push(b, b + 1, b + nz + 1, b + 1, b + nz + 2, b + nz + 1); } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setIndex(I); g.computeVertexNormals(); { const N = g.attributes.normal; if (N.getY(20) < 0) { for (let i = 0; i < I.length; i += 3) [I[i + 1], I[i + 2]] = [I[i + 2], I[i + 1]]; g.setIndex(I); g.computeVertexNormals(); } }
    this.gm ??= (() => { const t = tex(256, 256, c => { c.fillStyle = '#5d5850'; c.fillRect(0, 0, 256, 256); for (let i = 0; i < 5200; i++) { const v = 70 + Math.random() * 48 | 0; c.fillStyle = `rgb(${v + 6},${v + 1},${v - 8})`; c.fillRect(Math.random() * 256, Math.random() * 256, 1 + Math.random() * 2, 1 + Math.random() * 2); } }); t.wrapS = t.wrapT = THREE.RepeatWrapping; return new THREE.MeshStandardMaterial({ map: t, roughness: .95, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4 }); })();
    const m = new THREE.Mesh(g, this.gm); m.receiveShadow = true; this.g.gfx.scene.add(m);
  }
  // Die Wand am Gipfel: Namen der sieben, darüber die drei, ganz oben der Name des Spielers
  wall(G, loc, yaw, y) {
    const L = 9.4, H = 4.3, [x, z] = loc(.6, -3.2), con = new THREE.MeshStandardMaterial({ color: 0x8b867e, roughness: .9 }), m = new THREE.Mesh(box, con); m.scale.set(L, H + .6, .36); m.position.set(x, y + H / 2 - .2, z); m.rotation.y = yaw; m.castShadow = m.receiveShadow = true; G.add(m);
    this.wm = new THREE.MeshStandardMaterial({ roughness: .85, emissive: 0xffffff, emissiveIntensity: .12 }); const f = new THREE.Mesh(new THREE.PlaneGeometry(L - .1, H - .1), this.wm), [a, b] = loc(.6, -3); f.position.set(a, y + H / 2 + .06, b); f.rotation.y = yaw; f.receiveShadow = true; G.add(f); for (let k = -4; k <= 4; k++) { const [cx, cz] = loc(.6 + k * 1.05, -3.2); this.g.map.addCircle(cx, cz, .5); }
  }
  paintWall() {
    const g = this.g, s = g.save, fin = g.finals(), end = s.done.xs && s.done.xg && s.done.xl, neu = g.miss.done('p_serdar_3'), key = [fin, !!end, neu, s.name, ...WHOS.map(w => this.beaten(w))].join(); if (key === this.wk) return; this.wk = key;
    const t = tex(1024, 468, (c, W, H) => {
      c.fillStyle = neu ? '#ded8cb' : '#a49d92'; c.fillRect(0, 0, W, H); for (let i = 0; i < 1500; i++) { c.fillStyle = `rgba(${Math.random() < .5 ? '40,36,30' : '255,250,240'},${neu ? .05 : .12})`; c.fillRect(Math.random() * W, Math.random() * H, 2 + Math.random() * 26, 1 + Math.random() * 5); } if (!neu) { c.strokeStyle = '#3c372f88'; c.lineWidth = 2; for (let i = 0; i < 7; i++) { let x = Math.random() * W, y = Math.random() * H; c.beginPath(); c.moveTo(x, y); for (let k = 0; k < 7; k++) c.lineTo(x += (Math.random() - .5) * 60, y += Math.random() * 34); c.stroke(); } }
      c.textAlign = 'center'; c.textBaseline = 'middle'; const w = (n, x, y, z, col, r = 0) => { c.save(); c.translate(x, y); c.rotate(r); c.font = `italic 900 ${z}px ${FONT}`; c.fillStyle = col; c.globalAlpha = neu ? 1 : .78; c.fillText(n, 0, 0, 420); c.restore(); }, up = n => n.toLocaleUpperCase('tr');
      if (end) w(up(s.name || 'Querlenker'), 512, 62, 92, '#d8330c', -.02);
      ['selcuk', 'gokhan', 'selim'].forEach((q, i) => { const x = 190 + i * 322, y = 164; if (fin) w(up(WHO[q].n), x, y, 68, neu ? WHO[q].c === '#57e08a' ? '#1d8a47' : WHO[q].c === '#4bb9ff' ? '#1668a8' : '#c93206' : '#2a2520', .02 - i * .02); else { c.fillStyle = '#6d675e'; c.save(); c.translate(x, y); c.rotate(.02 - i * .02); for (let k = 0; k < 6; k++) c.fillRect(-140 + Math.random() * 14, -36 + k * 12, 270 + Math.random() * 16, 13); c.restore(); } });
      const O = [['serdar', 512, 252], ['kerim', 230, 322], ['samed', 512, 322], ['tarik', 794, 322], ['metehan', 230, 398], ['mertkaan', 512, 398], ['emre', 794, 398]]; for (const [q, x, y] of O) { w(up(WHO[q].n), x, y, q === 'serdar' ? 66 : 54, '#241f1a', (x - 512) * .00006); if (this.beaten(q)) { c.strokeStyle = '#d8330c'; c.lineWidth = 7; c.beginPath(); c.moveTo(x - 118, y + 8); c.quadraticCurveTo(x, y - 10, x + 122, y + 4); c.stroke(); } }
      if (neu) { c.font = `600 25px ${FONT}`; c.fillStyle = '#4a4238'; c.textAlign = 'right'; c.fillText(`Mit Farbe und Geduld: ${s.name || 'Querlenker'}`, W - 22, H - 18); }
    }); this.wm.map?.dispose(); this.wm.map = this.wm.emissiveMap = t; this.wm.needsUpdate = true;
  }
  // Bild und Auto erst laden, wenn man in die Nähe kommt
  near(p, on) {
    if (on && !p.on) { p.on = 1; if (!p.fig.material.map && !p.ld) { p.ld = 1; new THREE.TextureLoader().load(`img/${p.w}.webp`, t => { t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; const m = p.fig.material; m.map = m.emissiveMap = t; m.needsUpdate = true; p.fig.scale.x = p.fw = p.h * t.image.width / t.image.height; p.fig.visible = true; }, undefined, () => { p.ld = 0; p.on = 0; }); }
      const b = CHAPTERS[p.P.ch].boss, s = byId[b.car]; p.car = new CarModel(s, { ...stockVis(s), ...this.g.bossVis(b), plate: b.n.toLocaleUpperCase('tr') }, 1); const [cx, cz] = p.w === 'gokhan' ? [-49.6, 621] : p.loc(6.6, p.P.bay ? .4 : .2); p.car.position.set(cx, 0, cz); const g = this.g.map.ground(cx, cz), n = new THREE.Vector3(-g.gx, 1, -g.gz).normalize(), a = p.w === 'gokhan' ? 0 : p.yaw - .5, f = new THREE.Vector3(Math.sin(a), 0, Math.cos(a)); f.addScaledVector(n, -f.dot(n)).normalize(); p.car.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(new THREE.Vector3().crossVectors(n, f), n, f)); p.car.position.y = g.h + .09; p.car.pose({ steer: .3 }); p.G.add(p.car);
      if (!p.solid) { p.solid = 1; const L = s.len / 2 - .9; for (const k of [-1, 0, 1]) this.g.map.addCircle(cx + f.x * L * k, cz + f.z * L * k, .85); }
    } else if (!on && p.on) { p.on = 0; if (p.car) { p.G.remove(p.car); p.car.dispose(); p.car = null; } }
  }
  label(p) {
    const b = this.beaten(p.w), n = this.count(p.w), neu = b && n < 3, sig = [b, n].join(); if (p.sig === sig) return; p.sig = sig; const W = WHO[p.w];
    const im = new Image(); im.onload = () => { const t = tex(512, 160, c => { c.fillStyle = '#0d0c0ce0'; c.beginPath(); c.roundRect(60, 18, 440, 124, 14); c.fill(); c.fillStyle = W.c; c.fillRect(150, 128, 340, 7); c.save(); c.beginPath(); c.arc(80, 80, 70, 0, 7); c.fillStyle = '#2a2726'; c.fill(); c.clip(); c.drawImage(im, 10, 10, 140, 140); c.restore(); c.strokeStyle = W.c; c.lineWidth = 8; c.beginPath(); c.arc(80, 80, 72, 0, 7); c.stroke(); c.textBaseline = 'middle'; c.fillStyle = '#f4efe8'; c.font = `italic 900 62px ${FONT}`; c.fillText(W.n, 170, 58, 250); c.fillStyle = neu ? '#ffc227' : '#c9c1b8'; c.font = `600 30px ${FONT}`; c.fillText(!b ? 'Noch ungeschlagen' : neu ? `Mission ${n + 1} von 3` : 'Geschichte erzählt', 170, 103, 310); if (neu) { c.fillStyle = '#ffc227'; c.font = `900 84px ${FONT}`; c.fillText('!', 455, 66); } }); p.tag.material.map?.dispose(); p.tag.material.map = t; p.tag.material.needsUpdate = true; }; im.src = `img/${p.w}_g.webp`;
  }
  // ---- Je Bild ----
  update(dt) {
    const g = this.g, S = g.sim, c = g.gfx.cam.position, n = gu.uNight.value; this.t += dt; this.slow = (this.slow || 0) - dt; const chk = this.slow <= 0; if (chk) this.slow = .5;
    for (const p of this.L) {
      const d = Math.hypot(p.fx - S.x, p.fz - S.z); if (chk) { this.near(p, d < (p.on ? 330 : 260)); if (d < 900) this.label(p); if (p.P.wand && d < 400) this.paintWall(); } p.G.visible = d < 1100 && !g.ev?.e.alle; if (!p.G.visible) continue;
      const cd = Math.hypot(p.fx - c.x, p.fz - c.z), k = Math.min(9, Math.max(1.9, cd * .034)); p.tag.visible = !g.ev && !!p.tag.material.map; p.tag.scale.set(k, k * .3125, 1); p.tag.position.y = p.y + p.h + .25 + k * .17; p.tag.material.opacity = cd > 420 ? Math.max(0, 1 - (cd - 420) / 160) : 1;
      p.ring.visible = !g.ev; p.ring.material.opacity = .6 + .3 * Math.sin(this.t * 3); if (!p.fig.visible) continue;
      let a = Math.atan2(c.x - p.fx, c.z - p.fz) - p.yaw; a = Math.atan2(Math.sin(a), Math.cos(a)); p.fig.rotation.y = p.yaw + a; p.fig.scale.y = p.h * (1 + Math.sin(this.t * 1.7 + p.fx) * .004); p.fig.scale.x = p.fw * (1 - Math.sin(this.t * 1.7 + p.fx) * .003); p.fig.material.emissiveIntensity = .08 + n * .3; p.fig.material.color.setScalar(1 - n * .8); if (p.P.wand && this.wm) { this.wm.color.setScalar(1 - n * .9); this.wm.emissiveIntensity = .1 + n * .16; }   // nachts gegen das Scheinwerferlicht abdunkeln
      const me = g.ev?.e.boss && CHAPTERS[g.ev.e.ch].boss.who === p.w; if (p.car) { p.car.visible = !me; p.car.lights(g.lightsOn, false); }
    }
    if (g.ev) return; if ((this.inv -= dt) < 0 && !g.ui.calling && !g.miss.run && g.sim.speed > 5) { this.inv = 75; const w = WHOS.find(w => this.beaten(w) && !this.count(w) && !g.save.scenes.includes(`p_${w}_a`) && !g.save.tips.includes('ruf_' + w)); if (w) { g.save.tips.push('ruf_' + w); g.ui.call(w, PEOPLE[w].ruf); } }
  }
  // ---- Gespräch ----
  visit(w) { if (this.g.saga.besuch(w)) return; const s = this.g.save, b = this.beaten(w), id = `p_${w}_${b ? 'a' : 'v'}`; this.w = w; const go = () => this.g.ui.page('person'); if (s.scenes.includes(id)) { if (this.g.mode === 'drive') { this.g.mode = 'pause'; document.body.dataset.mode = 'pause'; } go(); } else this.g.ui.scene(id, 0, go); }
  sub(w) { const n = this.count(w); return !this.beaten(w) ? `${WHO[w].n}, noch ungeschlagen` : n < 3 ? `${WHO[w].n}: Mission ${n + 1} von 3` : `${WHO[w].n}: ${this.neu(w) ? 'Neues von früher' : 'Geschichte erzählt'}`; }
  start(id) {                                    // Mission annehmen: erst die Szene, dann los
    const g = this.g, u = g.ui, w = this.w, m = QUESTS.find(q => q.id === id && q.who === w); if (!m || !this.open(m) || g.miss.done(id)) return; g.miss.track(id); const e = g.miss.step?.e, go = () => e ? u.brief(e) : g.resume();
    if (g.save.scenes.includes(id + 'i')) go(); else u.scene(id + 'i', 0, go);
  }
  result(st) { if (st && this.g.miss.q?.id === this.g.ev.e.id) this.g.miss.advance(); }
  won(q) {
    const g = this.g, s = g.save, w = q.who, end = !q.f && q.i === 2, f = (q.f ? .9 : [.55, .75, 1.4][q.i]) * (q.ch < LEVELS ? 1 : .7), m = Math.round(PAY[q.ch] * f / 100) * 100, r = (q.f ? 140 : [90, 120, 220][q.i]) * (Math.min(q.ch, 6) + 1) / 2 | 0; s.money += m; s.rep += r; s.track = ''; g.snd.win(); g.miss.build(); g.persist(); g.calm = 0;
    g.ui.toast(end ? `${WHO[w].n}s Geschichte geschafft · +${nf(m)} €, +${r} Ruf · Andenken: ${PEOPLE[w].andenken}` : `Mission geschafft: ${q.n} · +${nf(m)} €, +${r} Ruf`);
  }
  // Zur Figur reisen
  goTo(w) { const p = this.at(w), g = this.g, q = g.map.near(p.x, p.z); if (q && q.d < 26) { const back = g.map.at(q.r, q.s - 34, -Math.min(3.5, q.r.hw * .4)); if (Math.hypot(back.x - p.x, back.z - p.z) > 14) return g.toWorld(back.x, back.z, back.yaw); } const a = p.yaw + Math.PI, d = 11; if (w === 'gokhan') return g.toWorld(-62, 640, Math.PI); g.toWorld(p.x - Math.sin(a) * d, p.z - Math.cos(a) * d, a); }
}
export { PEOPLE, WHOS };
