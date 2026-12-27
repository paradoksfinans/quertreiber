// Navigation: Wegenetz aus Straßen, Stadtraster und Hafen, kürzester Weg zum Ziel, dezente Pfeile auf der Fahrbahn
import * as THREE from 'three';
import { CITY, HARBOR, BASE } from './map.js';
import { gu } from './gfx.js';
const STEP = 4, WIN = 40, FAR = 118, LANE = 2.3;   // Abtastung der Route, Länge des Pfeilbands in Schritten, Sichtweite, Versatz auf die rechte Spur
// Deckende Farbe statt Leuchten, damit das Orange auch vor hellem Himmel stimmt. Alpha im Bild bleibt unberührt
const PAINT = { blending: THREE.CustomBlending, blendSrc: THREE.SrcAlphaFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor };
const angle = a => Math.atan2(Math.sin(a), Math.cos(a));
export class Nav {
  constructor(g) {
    this.g = g; this.key = ''; this.path = null; this.i = 0; this.t = 0; this.off = 0; this.back = 0; this.there = null;
    // Ein einziges kleines Band, dessen Punkte beim Fahren nachrücken: ein Zeichenaufruf, kein neuer Speicher
    const G = new THREE.BufferGeometry(), I = []; for (let i = 0; i < WIN - 1; i++) I.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2);
    this.P = new THREE.BufferAttribute(new Float32Array(WIN * 6), 3); this.A = new THREE.BufferAttribute(new Float32Array(WIN * 4), 2); this.P.setUsage(THREE.DynamicDrawUsage); this.A.setUsage(THREE.DynamicDrawUsage);
    G.setAttribute('position', this.P); G.setAttribute('a', this.A); G.setIndex(I);
    this.band = new THREE.Mesh(G, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: 2, ...PAINT, polygonOffset: true, polygonOffsetFactor: -6, polygonOffsetUnits: -10, uniforms: { t: gu.uTime, n: gu.uNight, s0: { value: 0 }, end: { value: 1e6 } }, vertexShader: 'attribute vec2 a; varying vec2 v; void main(){ v=a; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }', fragmentShader: `varying vec2 v; uniform float t,n,s0,end; void main(){ float d=v.y-s0; float k=smoothstep(5.,13.,d)*(1.-smoothstep(60.,${FAR}.,d))*smoothstep(0.,6.,end-v.y); float w=fract(v.y/11.+abs(v.x)*.3-t*.5), e=min(.2,fwidth(v.y/11.)+.015); float ar=smoothstep(.62-e,.62+e,w)*(1.-smoothstep(1.-e,1.,w))*(1.-smoothstep(.88,1.,abs(v.x))); gl_FragColor=vec4(vec3(1.,.2,.025)*mix(1.5,.7,n),ar*k*.62); }` }));
    this.band.frustumCulled = false; this.band.renderOrder = 3; this.band.visible = false; g.gfx.scene.add(this.band);
    // Schwebende Pfeile an der nächsten Abbiegung, über das eigene Auto hinweg zu sehen
    this.sign = new THREE.Mesh(new THREE.PlaneGeometry(6.6, 2.2), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: 2, ...PAINT, uniforms: { t: gu.uTime, n: gu.uNight, k: { value: 0 } }, vertexShader: 'varying vec2 v; void main(){ v=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }', fragmentShader: 'varying vec2 v; uniform float t,n,k; void main(){ float y=abs(v.y-.5)*2., q=v.x*3.+y*.5-.25, w=fract(q), c=floor(q), e=fwidth(q)+.01; float a=smoothstep(.2-e,.2+e,w)*(1.-smoothstep(.62-e,.62+e,w))*step(0.,q)*step(q,3.)*(1.-smoothstep(.92,1.,y)); float p=.72+.28*cos((c/3.-t*.9)*6.283); gl_FragColor=vec4(vec3(1.,.2,.025)*mix(1.9,1.,n),a*k*p*.9); }' })); this.sign.renderOrder = 8; this.sign.visible = false; g.gfx.scene.add(this.sign);
  }
  // ---- Wegenetz, einmal beim ersten Ziel ----
  net() {
    if (this.N) return; const M = this.g.map, N = this.N = [], cell = new Map(), K = (x, z) => (Math.floor(x / 32) + 500) * 1000 + Math.floor(z / 32) + 500;
    const add = (x, z, y, r, o = 0) => { const n = { id: N.length, x, z, y, r, o, e: [] }; N.push(n); const k = K(x, z); (cell.get(k) || cell.set(k, []).get(k)).push(n); return n; };
    const link = (a, b, ab = 1, ba = ab, plus = 0) => { const d = Math.hypot(a.x - b.x, a.z - b.z) + plus; a.e.push(b, d * ab); b.e.push(a, d * ba); };
    const close = (n, max, ok) => { const best = new Map(); for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) for (const m of cell.get(K(n.x + i * 32, n.z + j * 32)) || []) if (m.r !== n.r && Math.abs(m.y - n.y) < 3 && (!ok || ok(m))) { const d = Math.hypot(m.x - n.x, m.z - n.z), b = best.get(m.r); if (d < max && (!b || d < b.d)) best.set(m.r, { m, d }); } return best; };
    const ends = [], roads = [];
    for (const r of M.roads) {
      const L = r.S.length - (r.closed ? 1 : 0), chain = lat => { const C = []; for (let i = 0; i < L; i++) { const s = r.S[i]; C.push(add(s.x - s.tz * lat, s.z + s.tx * lat, s.y, lat < 0 ? r.name + '-' : r.name, lat || r.type === 3 ? 0 : Math.min(LANE, r.hw * .4))); } return C; };
      // Getrennte Fahrbahnen: gegen die Richtung nur auf kurzen Stücken sinnvoll
      if (r.median) { const A = chain(r.hw / 2), B = chain(-r.hw / 2); for (let i = 0; i < L; i++) { if (i) { link(A[i - 1], A[i], 1, 4); link(B[i - 1], B[i], 4, 1); } if (r.S[i].open) link(A[i], B[i], 1, 1, 10); } roads.push(...A, ...B); if (r.closed) { link(A[L - 1], A[0], 1, 4); link(B[L - 1], B[0], 4, 1); } else ends.push(A[0], B[0], A[L - 1], B[L - 1]); }
      else { const C = chain(0); for (let i = 1; i < L; i++) link(C[i - 1], C[i]); if (r.closed) link(C[L - 1], C[0]); else ends.push(C[0], C[L - 1]); roads.push(...C); }
    }
    // Stadtraster in Schritten von 10 m
    const at = new Map(), node = (x, z) => at.get(x * 5000 + z) ?? at.set(x * 5000 + z, add(x, z, BASE, 'Stadt', LANE)).get(x * 5000 + z);
    for (let i = 0; i <= CITY.nx; i++) for (let z = CITY.z0 + 10; z <= CITY.z1; z += 10) link(node(CITY.x0 + i * CITY.p, z - 10), node(CITY.x0 + i * CITY.p, z));
    for (let j = 0; j <= CITY.nz; j++) for (let x = CITY.x0 + 10; x <= CITY.x1; x += 10) link(node(x - 10, CITY.z0 + j * CITY.p), node(x, CITY.z0 + j * CITY.p));
    // Hafen: freie Fläche, um Container und Hallen herum
    const free = (x, z) => !M.boxes.some(b => Math.abs(x - b.x) < b.hx + 3.6 && Math.abs(z - b.z) < b.hz + 3.6), H = new Map(), hk = (x, z) => x * 5000 + z;
    for (let x = HARBOR.x0 + 5; x < HARBOR.x1; x += 10) for (let z = HARBOR.z0 + 5; z < HARBOR.z1; z += 10) { if (!free(x, z)) continue; const n = add(x, z, BASE, 'Hafen'); H.set(hk(x, z), n); for (const [a, b] of [[-10, 0], [0, -10], [-10, -10], [-10, 10]]) { const m = H.get(hk(x + a, z + b)); if (m && free(x + a / 2, z + b / 2)) link(m, n); } }
    // Kreuzungen und Einmündungen
    for (const n of roads) for (const { m } of close(n, 6).values()) link(n, m, 1, 1, 5);
    for (const n of ends) for (const { m } of close(n, 32).values()) link(n, m, 1, 1, 3);
    for (const n of N) if (n.e.length === 0) n.dead = 1;
  }
  nearest(x, z, ok) { let b = null, bd = 1e18; for (const n of this.N) { if (n.dead || ok && !ok(n)) continue; const d = (n.x - x) ** 2 + (n.z - z) ** 2; if (d < bd) { bd = d; b = n; } } return b; }
  // Kürzester Weg vom Auto zum günstigsten der Ziele. turn = was Umdrehen kosten soll, in Metern
  find(T, turn) {
    this.net(); const N = this.N, S = this.g.sim, fx = Math.sin(S.yaw), fz = Math.cos(S.yaw), cost = new Float64Array(N.length).fill(1e18), from = new Int32Array(N.length).fill(-1), goal = new Map();
    for (const t of T) if (t.road) { for (const n of N) if (n.r === t.road || n.r === t.road + '-') goal.set(n.id, null); } else goal.set(this.nearest(t.x, t.z).id, t);
    const a = this.nearest(S.x, S.z); if (!a) return null;
    const Q = [], push = (id, c) => { let i = Q.length; Q.push([id, c]); while (i) { const p = i - 1 >> 1; if (Q[p][1] <= Q[i][1]) break;[Q[p], Q[i]] = [Q[i], Q[p]]; i = p; } }, pop = () => { const r = Q[0], l = Q.pop(); if (Q.length) { Q[0] = l; let i = 0; for (; ;) { let k = i * 2 + 1; if (k >= Q.length) break; if (k + 1 < Q.length && Q[k + 1][1] < Q[k][1]) k++; if (Q[k][1] >= Q[i][1]) break;[Q[k], Q[i]] = [Q[i], Q[k]]; i = k; } } return r; };
    cost[a.id] = 0; push(a.id, 0); let end = -1;
    while (Q.length) { const [id, c] = pop(); if (c > cost[id]) continue; if (goal.has(id)) { end = id; break; } const n = N[id]; for (let i = 0; i < n.e.length; i += 2) { const m = n.e[i]; let d = c + n.e[i + 1]; if (n === a && (m.x - n.x) * fx + (m.z - n.z) * fz < 0) d += turn; if (d < cost[m.id]) { cost[m.id] = d; from[m.id] = id; push(m.id, d); } } }
    if (end < 0) return null; const R = []; for (let i = end; i >= 0; i = from[i]) R.push(N[i]); R.reverse();
    while (R.length > 1 && (R[1].x - R[0].x) * (S.x - R[0].x) + (R[1].z - R[0].z) * (S.z - R[0].z) > 0) R.shift();   // schon vorbei
    const P = R.map((n, i) => [n.x, n.z, n.o, n.r === 'Stadt' || i && R[i - 1].r !== n.r || i < R.length - 1 && R[i + 1].r !== n.r ? 1 : 0]), t = goal.get(end); if (Math.hypot(P[0][0] - S.x, P[0][1] - S.z) > 14) P.unshift([S.x, S.z, 0, 0]); if (t?.area) { while (P.length > 2 && Math.hypot(P[P.length - 1][0] - t.area.x, P[P.length - 1][1] - t.area.z) < t.area.r) P.pop(); } else if (t) { const l = P[P.length - 1]; if (Math.hypot(l[0] - t.x, l[1] - t.z) > 3) P.push([t.x, t.z, 0, 0]); }
    return this.shape(P, t);
  }
  // Gleichmäßig abtasten, Ecken runden, auf die rechte Spur legen
  shape(P, goal) {
    if (P.length < 2) P.push([P[0][0] + .1, P[0][1], 0, 0]); const len = [0]; for (let i = 1; i < P.length; i++) len.push(len[i - 1] + Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]));
    const T = len[len.length - 1], n = Math.max(2, Math.round(T / STEP) + 1), ds = T / (n - 1); let L = [], j = 0;
    for (let i = 0; i < n; i++) { const s = i * ds; while (j < P.length - 2 && len[j + 1] < s) j++; const f = Math.min(1, (s - len[j]) / (len[j + 1] - len[j] || 1)), a = P[j], b = P[j + 1]; L.push([0, 1, 2, 3].map(k => a[k] + (b[k] - a[k]) * f)); }
    for (let k = 0; k < 3; k++) L = L.map((p, i) => i && i < n - 1 ? p.map((v, q) => (L[i - 1][q] + v + L[i + 1][q]) / 3) : p);
    const S = L.map((p, i) => { const a = L[Math.max(0, i - 1)], b = L[Math.min(n - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, tx = (b[0] - a[0]) / l, tz = (b[1] - a[1]) / l, o = p[2] * Math.min(1, (n - 1 - i) / 6); return { x: p[0] - tz * o, z: p[1] + tx * o, tx, tz }; });
    // Abbiegungen: scharfer Knick an einer Kreuzung. Kurven derselben Straße brauchen keinen Hinweis
    const bend = i => { const a = S[Math.max(0, i - 5)], b = S[Math.min(n - 1, i + 5)]; return Math.atan2(a.tx * b.tz - a.tz * b.tx, a.tx * b.tx + a.tz * b.tz); }, B = S.map((_, i) => bend(i)), turns = [];
    for (let i = 3; i < n - 3; i++) { if (Math.abs(B[i]) < .7 || !L.slice(Math.max(0, i - 5), i + 6).some(p => p[3] > .01)) continue; let top = 1; for (let k = -6; k <= 6; k++) if (Math.abs(B[i + k] ?? 0) > Math.abs(B[i]) + (k < 0 ? 0 : 1e-9)) top = 0; if (top && !(turns.length && i - turns[turns.length - 1].i < 7)) turns.push({ i, s: i * ds, right: B[i] > 0 }); }
    return { S, n, ds, len: T, goal, turns };
  }
  // ---- Je Bild, nur in der offenen Welt ----
  hide() { this.band.visible = this.sign.visible = false; this.path = null; this.key = ''; this.there = null; this.turn = 0; }
  route(T, turn = 120) { this.path = this.find(T, turn); this.i = 0; this.off = this.back = 0; this.wait = 2.5; this.w0 = -99; this.line = null; }
  update(dt) {
    const g = this.g, S = g.sim, T = g.miss.goals(); if (g.ev || !T) { if (this.key) this.hide(); return; }
    const key = T.map(t => t.road || `${t.x | 0},${t.z | 0}`).join(); if (key !== this.key) { this.key = key; this.there = null; this.route(T); }
    if (this.there) { if (this.there.road ? S.g.road?.r.name === this.there.road : Math.hypot(this.there.x - S.x, this.there.z - S.z) < this.there.r) { this.band.visible = this.sign.visible = false; return; } this.there = null; this.route(T); }
    const p = this.path; if (!p) { this.band.visible = this.sign.visible = false; return; }
    let b = 1e18, bi = this.i; for (let k = Math.max(0, this.i - 6); k < Math.min(p.n, this.i + 26); k++) { const d = (p.S[k].x - S.x) ** 2 + (p.S[k].z - S.z) ** 2; if (d < b) { b = d; bi = k; } } this.i = bi; const q = p.S[bi], d = Math.sqrt(b); this.s = Math.max(0, Math.min(p.len, bi * p.ds + (S.x - q.x) * q.tx + (S.z - q.z) * q.tz)); this.rest = p.len - this.s;
    if (this.rest < 12 && d < 25) { const l = p.S[p.n - 1]; this.there = { x: l.x, z: l.z, r: T[0].again || 60, road: T[0].road }; this.band.visible = this.sign.visible = false; return; }
    // Falsch abgebogen oder andersherum unterwegs: neu rechnen, höchstens alle paar Sekunden
    this.wait -= dt; this.off = d > 20 ? this.off + dt : 0; this.back = S.speed > 4 && S.vx * q.tx + S.vz * q.tz < -2 ? this.back + dt : 0; this.turn = this.back > .6 || S.speed < 4 && Math.abs(angle(S.yaw - Math.atan2(q.tx, q.tz))) > 2;
    if (d > 90 || this.wait < 0 && (this.off > .5 || this.back > 1.5)) { this.route(T, this.back > 1.5 ? 500 : 120); return; }
    this.band.visible = g.save.opt.nav !== false; this.arrow(p); if (!this.band.visible) return; this.band.material.uniforms.s0.value = this.s; this.band.material.uniforms.end.value = p.len;
    if (Math.abs(bi - this.w0) >= 3) { this.w0 = bi; this.fill(p, bi - 1); }
  }
  arrow(p) {
    const m = this.sign, u = p.turns.find(u => u.s > this.s - 2), d = u ? u.s - this.s : 1e9; m.visible = this.band.visible && !this.turn && d < 135; if (!m.visible) return;
    if (u !== this.u) { this.u = u; const a = p.S[Math.max(0, u.i - 6)], q = p.S[u.i], x = q.x + a.tx * 7, z = q.z + a.tz * 7; m.position.set(x, this.g.map.height(x, z) + 3.6, z); m.rotation.y = Math.atan2(-a.tx, -a.tz); m.scale.x = u.right ? 1 : -1; }
    m.material.uniforms.k.value = Math.min(1, (135 - d) / 30, Math.max(0, d + 2) / 10);
  }
  fill(p, a) {
    const P = this.P.array, A = this.A.array, M = this.g.map; for (let i = 0; i < WIN; i++) { const k = Math.max(0, Math.min(p.n - 1, a + i)), s = p.S[k]; for (const l of [0, 1]) { const w = l ? 1 : -1, x = s.x - s.tz * w * 1.25, z = s.z + s.tx * w * 1.25, j = i * 2 + l; P[j * 3] = x; P[j * 3 + 1] = M.height(x, z) + .07; P[j * 3 + 2] = z; A[j * 2] = w; A[j * 2 + 1] = k * p.ds; } }
    this.P.needsUpdate = this.A.needsUpdate = true;
  }
  // ---- Karten ----
  // Route als Linie in Kartenkoordinaten; K = Kartenausschnitt mit Ecke x0, z0 und k Bildpunkten je Meter
  draw(c, K, w) { const p = this.path; if (!p || this.there) return; if (!this.line || this.lk !== K.k) { const { k, x0, z0 } = K; this.lk = k; this.line = new Path2D(); for (let i = 0; i < p.n; i += i + 2 < p.n ? 2 : 1) this.line[i ? 'lineTo' : 'moveTo']((p.S[i].x - x0) * k, (p.S[i].z - z0) * k); } c.lineCap = c.lineJoin = 'round'; for (const [q, f] of [[w * 1.75, '#161413'], [w, '#ff4a12']]) { c.lineWidth = q; c.strokeStyle = f; c.stroke(this.line); } }
  text() { if (!this.path || this.there) return ''; if (this.turn) return 'wenden'; const r = this.rest ?? this.path.len; return r < 950 ? Math.round(r / 10) * 10 + ' m' : (r / 1000).toFixed(1).replace('.', ',') + ' km'; }
}
