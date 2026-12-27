// Immobilien zum Anfassen: Garagengebäude in der offenen Welt und die Ausstellungshalle im Menü
import * as THREE from 'three';
import { byId } from './cars.js';
import { CarModel } from './carmodel.js';
import { patch } from './world.js';
import { gu } from './gfx.js';
import { PLACES, placeBy, owns, carsAt, slotsOf } from './estate.js';
const box = new THREE.BoxGeometry(1, 1, 1), std = o => new THREE.MeshStandardMaterial(o), clamp = (x, a, b) => Math.min(b, Math.max(a, x)), eur = n => n.toLocaleString('de-DE') + ' €';
const TM = (x, y, z, w, h, d) => new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion(), new THREE.Vector3(w, h, d));
const many = (mat, L, shadow) => { const m = new THREE.InstancedMesh(box, mat, L.length); L.forEach((q, i) => m.setMatrixAt(i, q)); m.castShadow = !!shadow; m.receiveShadow = true; m.computeBoundingSphere(); return m; };
const LOOK = {
  ziegel: { wall: 0x6b3a2a, dark: 0x2a2320, pat: 'vec2 b=vec2((abs(vNq.x)>.5?vWp.z:vWp.x)/.5,vWp.y/.16); b.x+=.5*mod(floor(b.y),2.); vec2 f=abs(fract(b)-.5); float j=max(smoothstep(.44,.48,f.x),smoothstep(.38,.46,f.y)); if(abs(vNq.y)<.5) diffuseColor.rgb=mix(diffuseColor.rgb*(.6+.7*h21(floor(b))),vec3(.16,.15,.14),j);' },
  putz: { wall: 0x8c9298, dark: 0x23272c, pat: 'diffuseColor.rgb*=.78+.4*nz(vWp.xy*.09+vWp.zz*.07).r;' },
  metall: { wall: 0x59626b, dark: 0x1c1f23, pat: 'float a=(abs(vNq.x)>.5?vWp.z:vWp.x)/.42; if(abs(vNq.y)<.5) diffuseColor.rgb*=.66+.4*smoothstep(.1,.3,abs(fract(a)-.5))+.12*nz(vWp.xy*.05+vWp.zz*.05).r;' },
  glas: { wall: 0xc9c6c0, dark: 0x141416, pat: 'vec2 b=abs(fract(vec2(abs(vNq.x)>.5?vWp.z:vWp.x,vWp.y)/vec2(3.,1.5))-.5); diffuseColor.rgb*=1.-.4*smoothstep(.492,.497,max(b.x,b.y));' },
};
const wallMat = (k, r = .85) => patch(std({ color: LOOK[k].wall, roughness: r }), { vs: 'varying vec3 vNq;', vb: 'vNq=normal;', fs: 'varying vec3 vNq;', col: LOOK[k].pat }, 'est' + k);
function panel(w, h, draw) { const c = document.createElement('canvas'); c.width = 1024; c.height = Math.round(1024 * h / w); const g = c.getContext('2d'); draw(g, c.width, c.height); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t; }
const css = n => '#' + n.toString(16).padStart(6, '0'), FONT = '"Saira Extra Condensed","Arial Narrow",Impact,sans-serif';

// ---- Gebäude in der Stadt ----
export class Estates {
  constructor(g) {
    this.g = g; this.L = []; this.t = 0; const S = g.gfx.scene; this.lamp = std({ color: 0xfff4e2, emissive: 0xffe2b8, emissiveIntensity: 1 }); this.floor = std({ color: 0x8b867e, roughness: .55, emissive: 0xffd9a8, emissiveIntensity: .1 }); this.inner = std({ color: 0xb9b2a8, roughness: .9, emissive: 0xffd2a0, emissiveIntensity: .15 }); this.pad = std({ color: 0x4b4946, roughness: .92 }); this.glass = std({ color: 0x9fb4c4, roughness: .06, metalness: .2, transparent: true, opacity: .16, depthWrite: false });
    for (const p of PLACES) {
      const s = p.site, G = new THREE.Group(), K = LOOK[p.look], y0 = Math.max(...[[0, 0], [-1, -1], [1, -1], [-1, 1], [1, 1]].map(([a, b]) => { const q = this.at(s, a * s.w / 2, b * s.d / 2); return g.map.height(q.x, q.z); })) + .06; G.position.set(s.x, y0, s.z); G.rotation.y = s.ry; S.add(G);
      const wall = wallMat(p.look), trim = std({ color: K.dark, roughness: .6, metalness: .3 }), acc = std({ color: p.col, emissive: p.col, emissiveIntensity: .5, roughness: .5 }), door = patch(std({ color: 0x777d83, roughness: .5, metalness: .4 }), { col: 'diffuseColor.rgb*=.7+.4*smoothstep(.03,.09,abs(fract(vWp.y/.42)-.5));' }, 'esttor');
      const w = s.w, d = s.d, h = s.h, f = d / 2, dh = Math.min(h - 1.35, 5), pit = .4, bw = (w - pit) / s.n, W = [], T = [], D = [], GL = [], I = [], LP = [];
      W.push(TM(0, h / 2, -f + .2, w, h, .4), TM(-w / 2 + .2, h / 2, 0, .4, h, d), TM(w / 2 - .2, h / 2, 0, .4, h, d), TM(0, (h + dh) / 2, f - .2, w, h - dh, .4)); T.push(TM(0, h + .1, 0, w + .7, .3, d + .7));
      for (let i = 0; i <= s.n; i++) T.push(TM(-w / 2 + pit / 2 + i * bw, dh / 2, f - .1, pit, dh, .5)); for (let i = 0; i < s.n; i++) { const x = -w / 2 + pit / 2 + (i + .5) * bw; D.push(TM(x, dh / 2, f - .22, bw - pit, dh, .1)); GL.push(TM(x, dh / 2, f - .22, bw - pit, dh, .04)); LP.push(TM(x, dh + .1, f - 3.6, bw * .55, .08, .3)); }
      I.push(TM(0, h / 2, -f + .44, w - .8, h, .06), TM(-w / 2 + .44, h / 2, 0, .06, h, d - .8), TM(w / 2 - .44, h / 2, 0, .06, h, d - .8), TM(0, dh + .25, 0, w - .8, .08, d - .8));
      const o = { p, G, y: y0, own: null, cars: [], w, dh, bw, shut: many(door, D), open: many(this.glass, GL), acc: many(acc, [TM(0, dh + .12, f + .06, w, .14, .12)]) }; o.open.castShadow = false; o.open.renderOrder = 2;
      const pd = p.id === 'halle' ? 9 : 5; G.add(many(wall, W, 1), many(trim, T, 1), many(this.inner, I), many(this.floor, [TM(0, -.02, 0, w - .6, .1, d - .6)]), many(this.pad, [TM(0, -.55, pd / 2, w + 1.5, 1.08, d + pd)]), many(this.lamp, LP), o.shut, o.open, o.acc);
      const sh = Math.min(1.5, (h - dh) * .78), sw = Math.min(w * .8, sh * 7); o.sm = new THREE.MeshStandardMaterial({ roughness: .5, emissive: 0xffffff }); o.sr = [sw, sh]; const sg = new THREE.Mesh(new THREE.PlaneGeometry(sw, sh), o.sm); sg.position.set(0, (h + dh) / 2 + .06, f + .05); G.add(sg);
      G.updateMatrixWorld(true); G.traverse(m => m.matrixAutoUpdate = false); const c = Math.abs(Math.cos(s.ry)) > .5; g.map.addBox(s.x, s.z, (c ? w : d) / 2, (c ? d : w) / 2, h); this.L.push(o);
      for (const m of G.children) g.world.cull.push({ m, c: new THREE.Vector3(s.x, 0, s.z), r: w / 2, d: 750 });
    }
    this.sync();
  }
  at(s, x, z) { return { x: s.x + Math.cos(s.ry) * x + Math.sin(s.ry) * z, z: s.z - Math.sin(s.ry) * x + Math.cos(s.ry) * z }; }
  // Schild und Tore nach Besitz
  sync() {
    for (const o of this.L) { const own = owns(this.g.save, o.p.id); if (own === o.own) continue; o.own = own; o.shut.visible = !own; o.open.visible = own; o.shut.scale.setScalar(own ? 1e-4 : 1); o.open.scale.setScalar(own ? 1 : 1e-4); o.shut.updateMatrix(); o.open.updateMatrix(); o.shut.updateMatrixWorld(true); o.open.updateMatrixWorld(true); o.sm.map?.dispose(); const c = css(o.p.col);
      const t = panel(...o.sr, (g, W, H) => { g.fillStyle = own ? '#0d0c0c' : '#f4efe8'; g.fillRect(0, 0, W, H); g.fillStyle = c; g.fillRect(0, H - H * .07, W, H * .07); g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = own ? '#f4efe8' : '#0d0c0c'; g.font = `italic 900 ${H * .74}px ${FONT}`; g.fillText((own ? o.p.n : 'Zu verkaufen · ' + eur(o.p.price)).toUpperCase(), W / 2, H * .5, W * .94); }); o.sm.map = o.sm.emissiveMap = t; o.sm.needsUpdate = true; }
  }
  update(dt) {                                  // läuft nur in der offenen Welt: Licht, Autos hinter den Toren
    const n = gu.uNight.value; this.lamp.emissiveIntensity = 1 + n * 3; this.floor.emissiveIntensity = .08 + n * .14; this.inner.emissiveIntensity = .12 + n * .26; for (const o of this.L) o.sm.emissiveIntensity = .25 + n * .55; if ((this.t -= dt) > 0) return; this.t = .25; this.sync(); const S = this.g.sim;
    for (const o of this.L) { const d = Math.hypot(o.p.site.x - S.x, o.p.site.z - S.z), key = c => c.id + JSON.stringify(c.vis); if (d > 150 && o.cars.length) this.empty(o); if (d > 105 || !o.own) continue; const L = carsAt(this.g.save, o.p.id).slice(0, o.p.site.n), k = L.map(key).join(); if (o.k !== k) { this.empty(o); o.k = k; o.todo = L.slice(); } const c = o.todo?.shift(); if (c) { const m = new CarModel(byId[c.id], c.vis, 0), i = o.cars.length; m.position.set(-o.w / 2 + .2 + (i + .5) * o.bw, .05, o.p.site.d / 2 - .9 - byId[c.id].len / 2); m.lights(false, false); o.G.add(m); o.cars.push(m); return; } }
  }
  empty(o) { for (const m of o.cars) { o.G.remove(m); m.dispose(); } o.cars = []; o.k = null; o.todo = null; }
}

// ---- Ausstellung: alle Autos einer Garage nebeneinander, Stellplätze am Boden markiert ----
export class Hall {
  constructor(gfx, studio) { this.g = gfx; this.st = studio; this.cam = new THREE.PerspectiveCamera(38, 1, .1, 200); this.f = new THREE.Vector3(); this.cars = new Map(); this.wide = 1; this.k = 1; }
  build(p) {
    if (this.p === p) return; this.p = p; const old = this.s, s = this.s = new THREE.Scene(), K = LOOK[p.look]; old?.traverse(m => { if (m.isMesh && !m.parent?.isCar) { m.geometry !== box && m.geometry.dispose?.(); } }); old?.userData.free?.forEach(x => x.dispose()); for (const m of this.cars.values()) m.dispose(); this.cars.clear(); s.background = new THREE.Color(0x050506); s.environment = this.st.s.environment; s.environmentIntensity = 1;
    const max = p.slots.at(-1), two = this.two = max > 6, row = two ? Math.ceil(max / 2) : max, W = this.W = Math.max(17, row * 3.7 + 4), z0 = -9.4, z1 = two ? 9.4 : 8.6, H = this.H = p.look === 'metall' || p.look === 'glas' ? 6.6 : 5.4; this.z1 = z1; this.row = row; const wall = wallMat(p.look), dark = std({ color: K.dark, roughness: .7 }), acc = std({ color: p.col, emissive: p.col, emissiveIntensity: 1.6 }), led = new THREE.MeshBasicMaterial({ color: new THREE.Color(4.6, 4.6, 4.8) });
    const fl = new THREE.Mesh(new THREE.PlaneGeometry(W, z1 - z0).rotateX(-Math.PI / 2), patch(std({ color: p.look === 'glas' ? 0xd8d4cc : 0x6d6a66 }), { col: 'float n=nz(vWp.xz*.23).r*.6+nz(vWp.xz*1.7).g*.4; vec2 q=abs(fract(vWp.xz/3.)-.5); float j=smoothstep(.494,.498,max(q.x,q.y)); diffuseColor.rgb*=(.16+.16*n)*(1.-.5*j); rgh=.2+.3*n; msk=.55-.3*n;', mask: 'msk' }, 'esthalle')); fl.position.z = (z0 + z1) / 2; fl.receiveShadow = true; s.add(fl);
    const zc = (z0 + z1) / 2, D = z1 - z0, B = [TM(0, H / 2, z0, W, H, .3), TM(-W / 2, H / 2, zc, .3, H, D), TM(W / 2, H / 2, zc, .3, H, D), TM(0, H / 2, z1 + .2, W, H, .3)], T = [TM(0, H + .1, zc, W, .2, D), TM(0, .3, z0 + .2, W, .6, .12), TM(0, .3, z1, W, .6, .12)], E = [], A = [TM(0, .66, z0 + .2, W, .06, .14)]; for (let x = -W / 2 + 3; x < W / 2; x += 6) T.push(TM(x, H - .25, zc, .22, .45, D)); for (const z of two ? [-6, 0, 6] : [-6, -.5]) for (let x = -W / 2 + 6; x < W / 2 - 2; x += 6) E.push(TM(x, H - .52, z, 4.2, .05, .16));
    s.add(many(wall, B), many(dark, T), many(led, E), many(acc, A)); const ln = this.lines = new THREE.Group(); s.add(ln); this.white = new THREE.MeshBasicMaterial({ color: 0x9a958c }); this.lock = new THREE.MeshBasicMaterial({ color: 0x3a3735 });
    const nt = panel(10, 1.5, (g, w, h) => { g.fillStyle = '#000'; g.fillRect(0, 0, w, h); g.font = `italic 900 ${h * .82}px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.shadowColor = css(p.col); g.shadowBlur = 20; g.strokeStyle = css(p.col); g.lineWidth = 6; g.strokeText(p.n.toUpperCase(), w / 2, h * .54, w * .94); g.shadowBlur = 0; g.lineWidth = 2; g.strokeStyle = '#fff4e8'; g.strokeText(p.n.toUpperCase(), w / 2, h * .54, w * .94); }), nm = new THREE.MeshBasicMaterial({ map: nt, transparent: true, blending: THREE.AdditiveBlending, color: new THREE.Color(2.6, 2.6, 2.6), depthWrite: false }), sg = new THREE.Mesh(new THREE.PlaneGeometry(10, 1.5), nm); sg.position.set(0, H - 1.75, z0 + .2); s.add(sg);
    s.add(new THREE.HemisphereLight(0xdfe6f0, 0x5a504a, 1.7)); const k = this.key = new THREE.SpotLight(0xffffff, 210, 34, 1, .7, 1.7); k.castShadow = true; k.shadow.mapSize.set(1024, 1024); k.shadow.bias = -.0006; k.shadow.normalBias = .03; s.add(k, k.target); s.userData.free = [nt, nm, wall, dark, acc, led, fl.material, this.white, this.lock, k.shadow]; this.lk = '';
  }
  pos(i) { const b = this.two && i >= this.row, j = b ? i - this.row : i, x = (j - (this.row - 1) / 2) * 3.7; return { x, z: b ? 6.1 : this.two ? -6.1 : -5.2, yaw: b ? Math.PI : 0 }; }
  // Autos und Markierungen an den Spielstand angleichen; gebaut wird höchstens ein Auto je Bild
  sync(save, id, cur) {
    const p = placeBy[id], same = this.p === p; this.build(p); this.save = save; this.L = carsAt(save, id); const i = this.L.indexOf(cur); this.wide = i < 0; const t = i < 0 ? { x: 0, z: this.two ? 0 : -4 } : this.pos(i); this.to = new THREE.Vector3(t.x, .62, t.z); this.back = i >= 0 && this.two && i >= this.row; if (!same) { this.f.copy(this.to); this.k = this.wide; }
    const n = slotsOf(save, id), lk = id + n; if (lk !== this.lk) { this.lk = lk; for (const m of [...this.lines.children]) { this.lines.remove(m); m.dispose(); } const A = [], Z = []; p.slots.at(-1) && Array.from({ length: p.slots.at(-1) }, (_, k) => { const q = this.pos(k), T = k < n ? A : Z; for (const e of [-1, 1]) T.push(TM(q.x + e * 1.72, .012, q.z, .07, .008, 5.4)); T.push(TM(q.x, .012, q.z - (q.yaw ? -2.7 : 2.7), 3.5, .008, .07)); }); this.lines.add(many(this.white, A)); if (Z.length) this.lines.add(many(this.lock, Z)); }
    const key = c => c.id + JSON.stringify(c.vis), ks = this.L.map(key); for (const [c, m] of this.cars) if (!this.L.includes(c) || m.key !== key(c)) { this.s.remove(m); m.dispose(); this.cars.delete(c); } this.place();
  }
  place() { this.L.forEach((c, i) => { const m = this.cars.get(c); if (!m) return; const q = this.pos(i); m.position.set(q.x, 0, q.z); m.rotation.y = q.yaw; m.pose({ steer: .3 }); }); }
  render(dt, shift, weit = 1) {
    if (!this.s) return; const c0 = this.L.find(c => !this.cars.has(c)); if (c0) { const m = new CarModel(byId[c0.id], c0.vis, 1); m.key = c0.id + JSON.stringify(c0.vis); m.lights(true, false); this.s.add(m); this.cars.set(c0, m); this.place(); }
    const o = this.st.goal, e = 1 - Math.exp(-dt * 5); if (!this.wide) o.yaw = clamp(o.yaw, -.85, .85); else o.yaw = clamp(o.yaw, -.6, .6); this.f.lerp(this.to, e); this.k += ((this.wide ? 1 : 0) - this.k) * e; this.yaw = (this.yaw ?? o.yaw) + (o.yaw - (this.yaw ?? o.yaw)) * e; this.pitch = (this.pitch ?? o.pitch) + (o.pitch - (this.pitch ?? o.pitch)) * e; this.dist = (this.dist ?? o.dist) + (o.dist - (this.dist ?? o.dist)) * e; this.b = (this.b ?? 0) + ((this.back ? 1 : 0) - (this.b ?? 0)) * e;
    const as = innerWidth / innerHeight, c = this.cam, d = this.dist * weit * (as < 1 ? 1.5 : as < 1.4 ? 1.1 : 1), a = this.yaw + Math.PI * this.b, x = this.f.x + Math.sin(a) * Math.cos(this.pitch) * d, y = Math.max(.3, .62 + Math.sin(this.pitch) * d), z = this.f.z + Math.cos(a) * Math.cos(this.pitch) * d, k = this.k, X = this.W / 2 - .5, wx = Math.sin(this.yaw) * this.W * .55, lerp = (p, q) => p + (q - p) * k;
    const lo = this.two ? -3 : -8.5, hi = this.two ? 3 : this.z1 - .4; c.position.set(clamp(lerp(x, wx), -X, X), clamp(lerp(y, this.H - 1.3), .3, this.H - .8), clamp(lerp(clamp(z, lo, hi), this.z1 - .5), -8.8, this.z1 - .4)); c.lookAt(lerp(this.f.x, 0), lerp(.62, .9), lerp(this.f.z, this.two ? -2.5 : -5)); c.aspect = as; c.fov = lerp(as < 1 ? 50 : 34, as < 1 ? 74 : 52); c.updateProjectionMatrix(); c.projectionMatrix.elements[8] = shift[0]; c.projectionMatrix.elements[9] = shift[1]; c.projectionMatrixInverse.copy(c.projectionMatrix).invert(); c.updateMatrixWorld();
    this.key.position.set(this.f.x + 1.5, this.H - .7, this.f.z + (this.b > .5 ? -3.5 : 3.5)); this.key.target.position.copy(this.f); this.g.speed = 0; this.g.render(null, dt, this.s, c);
  }
  clear() { if (!this.s) return; for (const m of this.cars.values()) { this.s.remove(m); m.dispose(); } this.cars.clear(); }   // beim Losfahren Speicher freigeben
}
