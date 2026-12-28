// Südinsel zum Ansehen: Hängebrücke, Schilderbrücken, Driftpark, Rauchplatz, Windräder, Leuchtturm, Häuser an der Küste
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { rng, fbm } from './map.js';
import { strip } from './drag.js';
const V3 = THREE.Vector3, M4 = THREE.Matrix4, BOX = () => new THREE.BoxGeometry(1, 1, 1);
const std = o => new THREE.MeshStandardMaterial({ roughness: .7, ...o });
const TM = (x, y, z, ry = 0, sx = 1, sy = sx, sz = sx) => new M4().compose(new V3(x, y, z), new THREE.Quaternion().setFromAxisAngle(new V3(0, 1, 0), ry), new V3(sx, sy, sz));
// Balken von a nach b, w breit und h hoch
const BAR = (a, b, w, h = w) => { const d = b.clone().sub(a), l = d.length(); return new M4().compose(a.clone().add(b).multiplyScalar(.5), new THREE.Quaternion().setFromRotationMatrix(new M4().lookAt(b, a, new V3(0, 1, 0))), new V3(w, h, l)); };
// Was auf den Schildern steht, je Straße, die in die Autobahn mündet
const ZIEL = { Südbrücke: 'Stadt', Feuerberg: 'Feuerberg', Schlangental: 'Schlangental', Parkstraße: 'Driftpark', Westweg: 'Rauchplatz', Stripzufahrt: 'Dragstrip' };

export function insel(W) {
  const M = W.map; bruecke(W, M); schilder(W, M); park(W, M); platz(W, M); strip(W, M, banner); kueste(W, M);
}
function bruecke(W, M) {
  const r = M.road('Südbrücke'), P = [], C = [], at = (s, lat, dy) => { const p = M.at(r, s, lat); return new V3(p.x, p.y + dy, p.z); }, X = r.hw + 3.4, T = [r.len * .3, r.len * .7], H = 58, a0 = 95, a1 = r.len - 110;
  for (let s = 85; s < r.len - 105; s += 8) P.push([BAR(at(s, 0, -1.55), at(Math.min(r.len, s + 8.2), 0, -1.55), 2 * r.hw + 4.6, 1.9)]);
  for (const s of T) for (const sd of [-1, 1]) { const p = at(s, sd * X, 0); P.push([TM(p.x, (p.y + H - 12) / 2, p.z, 0, 3, p.y + H + 12, 4.4)]); W.red.push([p.x, p.y + H + 1.5, p.z]); }
  for (const s of T) { const p = at(s, 0, 0); for (const y of [-4, 24, 53]) P.push([TM(p.x, p.y + y, p.z, 0, 2 * X, y > 0 ? 3 : 2.6, 2.8)]); }
  for (let s = 150; s < r.len - 130; s += 118) if (T.every(t => Math.abs(t - s) > 60)) for (const sd of [-1, 1]) { const p = at(s, sd * 8, 0); P.push([TM(p.x, (p.y - 14) / 2, p.z, 0, 2.6, p.y + 9, 2.6)]); }
  // Tragseile: zwischen den Pfeilern durchhängend, nach außen zu den Widerlagern gespannt
  const y = s => { const [t, u] = T; if (s < t) { const q = (s - a0) / (t - a0); return 1.2 + (H - 1.2) * q * q; } if (s > u) { const q = (a1 - s) / (a1 - u); return 1.2 + (H - 1.2) * q * q; } const q = (s - (t + u) / 2) / ((u - t) / 2); return 5 + (H - 5) * q * q; };
  for (const sd of [-1, 1]) for (let s = a0; s < a1 - 1; s += 12) { const e = Math.min(a1, s + 12); C.push([BAR(at(s, sd * X, y(s)), at(e, sd * X, y(e)), .5)]); if (y(s) > 3) { const p = at(s, sd * X, 0); C.push([TM(p.x, p.y + y(s) / 2 - .6, p.z, 0, .13, y(s) + .8, .13)]); } }
  const rot = std({ color: 0xa83a22, roughness: .55, metalness: .25 }); W.grouped(BOX(), rot, P, 5200, true, 600); W.grouped(BOX(), rot, C, 2600, false, 400);
}
function schilder(W, M) {
  const L = []; for (const m of M.mouth) if (m.q.type === 4 && ZIEL[m.r.name] && m.q.isle) { const n = M.near(m.x, m.z, m.q.id); for (const d of [1, -1]) L.push({ r: m.q, s: n.s - d * 480, d, t: ZIEL[m.r.name], m: '500 m' }); }
  { const r = M.road('Küstenautobahn'), n = M.near(700, 1186, r.id); for (const d of [1, -1]) L.push({ r, s: n.s - d * 330, d, t: 'Südinsel', m: '350 m' }); }
  const N = L.length, c = document.createElement('canvas'); c.width = 512; c.height = 2048; const g = c.getContext('2d'), hh = 2048 / N;
  L.forEach((l, i) => { const y = i * hh; g.fillStyle = '#f2f4f6'; g.fillRect(0, y, 512, hh); g.fillStyle = '#0b4ea2'; g.fillRect(5, y + 5, 502, hh - 10); g.fillStyle = '#fff'; g.textBaseline = 'middle'; g.font = `700 ${hh * .42}px Saira,Arial,sans-serif`; g.textAlign = 'left'; g.fillText(l.t, 26, y + hh * .34, 380); g.font = `600 ${hh * .3}px Saira,Arial,sans-serif`; g.fillText(l.m, 26, y + hh * .73); g.lineWidth = 11; g.strokeStyle = '#fff'; const S = seite(l, M), x = 440; g.beginPath(); g.moveTo(x - S * 22, y + hh * .8); g.lineTo(x + S * 18, y + hh * .28); g.moveTo(x - S * 8, y + hh * .24); g.lineTo(x + S * 20, y + hh * .25); g.lineTo(x + S * 22, y + hh * .55); g.stroke(); });
  const tx = new THREE.CanvasTexture(c); tx.colorSpace = THREE.SRGBColorSpace; tx.anisotropy = 8; const mat = new THREE.MeshStandardMaterial({ map: tx, emissiveMap: tx, emissive: 0xffffff, emissiveIntensity: .35, roughness: .5 }), P = [];
  L.forEach((l, i) => {
    const mid = M.at(l.r, l.s, l.d * l.r.hw / 2), out = M.at(l.r, l.s, l.d * (l.r.hw + 2.3)), inn = M.at(l.r, l.s, 0), top = mid.y + 7.4, yaw = mid.yaw + (l.d > 0 ? Math.PI : 0), a = new V3(inn.x, top, inn.z), b = new V3(out.x, top, out.z);
    P.push([TM(out.x, out.y + 3.4, out.z, yaw, .4, 8.4, .4)], [TM(inn.x, inn.y + 4.2, inn.z, yaw, .32, 6.8, .32)], [BAR(a, b, .35)], [BAR(a.clone().setY(top + 1.6), b.clone().setY(top + 1.6), .25)]);
    const p = new THREE.PlaneGeometry(8.6, 8.6 * hh / 512), u = p.attributes.uv; for (let k = 0; k < 4; k++) u.setY(k, 1 - (i + 1 - u.getY(k)) / N); const o = new THREE.Mesh(p, mat); o.position.set(mid.x + Math.sin(yaw) * .3, top + .8, mid.z + Math.cos(yaw) * .3); o.rotation.y = yaw; W.add(o, 1100);
  });
  W.grouped(BOX(), std({ color: 0x8b9096, metalness: .6, roughness: .45 }), P, 900, false);
}
// Liegt die Abfahrt aus Sicht des Fahrers rechts (1) oder links (-1)?
function seite(l, M) { const m = M.mouth.find(m => m.q === l.r && (ZIEL[m.r.name] === l.t || l.t === 'Südinsel' && m.r.name === 'Südbrücke')); return m ? Math.sign(m.side * l.d) || 1 : 1; }
function park(W, M) {
  const r = M.road('Driftpark'), y0 = r.y, L = [], R = rng(18); for (const s of r.S) { if (s.open) continue; for (const sd of [-1, 1]) { const lx = sd * (r.hw + 5.5), x = s.x - s.tz * lx, z = s.z + s.tx * lx, q = M.near(x, z); if (q && q.d < q.r.hw + 4.5) continue; L.push([TM(x, y0 + .45, z, Math.atan2(s.tx, s.tz), .5, .95, 4.1), new THREE.Color(L.length % 4 < 2 ? 0x1b6fb8 : 0xe6e6e6)]); M.addCircle(x, z, 1.5); } }
  W.grouped(BOX(), std({ color: 0xffffff }), L, 1200);
  // Tribünen mit Publikum in der Mitte des Parks
  const st = [], cr = []; for (const [x, z, w, ry] of [[1620, 4180, 90, Math.PI], [1990, 4520, 80, 0]]) { const q = M.near(x, z); if (q && q.d < q.r.hw + 24) continue; const c = Math.cos(ry), s = Math.sin(ry); for (let k = 0; k < 7; k++) st.push([TM(x - s * k * 1.5, y0 + .5 + k * .75, z + c * k * 1.5, ry, w, 1.5, 1.5), new THREE.Color(k % 2 ? 0x37506b : 0x1b6fb8)]); st.push([TM(x - s * 7, y0 + 11, z + c * 7, ry, w, .5, 14), new THREE.Color(0xf0f0f0)]); for (let k = -2; k <= 2; k++) st.push([TM(x + c * k * w * .22 - s * 12, y0 + 5, z + c * 12, ry, .8, 12, .8), new THREE.Color(0x777777)]); for (let i = 0; i < 330; i++) { const k = R() * 7 | 0, l = (R() - .5) * w * .96; cr.push([TM(x + c * l - s * k * 1.5, y0 + 1.6 + k * .75, z + c * k * 1.5, R(), .42, .8, .35), new THREE.Color().setHSL(R(), .6, .25 + R() * .4)]); } M.addBox(x, z + c * 6, w / 2, 8, 40); }
  W.grouped(BOX(), std({ color: 0xffffff }), st, 1600); W.grouped(BOX(), std({ color: 0xffffff }), cr, 700, false);
  banner(W, M, r, r.S[2], 'DRIFTPARK SÜDINSEL', '#1b6fb8');
}
function banner(W, M, r, s, t, col) {
  const c = document.createElement('canvas'); c.width = 1024; c.height = 128; const g = c.getContext('2d'); g.fillStyle = '#0c0d12'; g.fillRect(0, 0, 1024, 128); g.fillStyle = col; g.fillRect(0, 0, 1024, 12); g.fillRect(0, 116, 1024, 12); g.font = 'italic 900 80px "Arial Black",Impact,sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#fff'; g.fillText(t, 512, 68, 960);
  const tx = new THREE.CanvasTexture(c); tx.colorSpace = THREE.SRGBColorSpace; const m = new THREE.MeshStandardMaterial({ map: tx, emissiveMap: tx, emissive: 0xffffff, emissiveIntensity: .8 }), ry = Math.atan2(-s.tx, -s.tz), w = Math.min(r.w, 26) + 6;
  for (const k of [0, Math.PI]) { const b = new THREE.Mesh(new THREE.PlaneGeometry(w, 2.8), m); b.position.set(s.x + Math.sin(ry + k) * .05, s.y + 7.4, s.z + Math.cos(ry + k) * .05); b.rotation.y = ry + k; W.add(b, 900); }
  for (const e of [-1, 1]) { const x = s.x - s.tz * e * (w / 2 - .4), z = s.z + s.tx * e * (w / 2 - .4), q = new THREE.Mesh(BOX(), std({ color: 0x333333 })); q.scale.set(.6, 9, .6); q.position.set(x, s.y + 4.5, z); W.add(q, 900); M.addCircle(x, z, .5); }
}
function platz(W, M) {                        // Flutlicht und Reifenstapel rund um die große Fläche
  const r = M.road('Rauchplatz'), c = r.S[r.S.length >> 1], T = [], col = [0x15161a, 0xd8d8d8]; for (const i of [-1, 0, 1]) for (const j of [-1, 1]) { const x = c.x + i * 62, z = c.z + j * (r.hw + 5); W.lamps.push([x, r.y, z, 0, 2]); M.addCircle(x, z, .35); }
  for (let x = -66; x <= 66; x += 3.1) for (const j of [-1, 1]) { const px = c.x + x, pz = c.z + j * (r.hw + 2.4); for (let k = 0; k < 3; k++) T.push([TM(px, r.y + .16 + k * .3, pz, x, 1), new THREE.Color(col[(k + (x + 66) / 3.1 | 0) % 7 ? 0 : 1])]); M.addCircle(px, pz, .75); }
  W.grouped(mergeGeometries([new THREE.TorusGeometry(.5, .2, 7, 14).rotateX(Math.PI / 2)]), std({ color: 0xffffff, roughness: .9 }), T, 500);
}
function kueste(W, M) {
  const R = rng(27), ring = M.road('Inselring'), sea = M.near(700, 2900, ring.id).lat > 0 ? 1 : -1, B = [], free = (x, z, d) => { const q = M.near(x, z); return !q || q.d > q.r.hw + d; };
  // Kleine Orte auf der Landseite der Autobahn
  for (const [f, n] of [[.05, 9], [.2, 8], [.36, 10], [.55, 8], [.7, 9], [.86, 8]]) for (let i = 0; i < n; i++) { const w = 14 + R() * 12, d = 13 + R() * 8, h = R() < .2 ? 26 + R() * 22 : 8 + R() * 10, p = M.at(ring, f * ring.len + (i - n / 2) * 33, -sea * (ring.hw + 32 + (i % 3) * 30 + R() * 8)); if (!free(p.x, p.z, 17)) continue; const y = Math.min(...[-1, 1].flatMap(a => [-1, 1].map(b => M.terr(p.x + a * w / 2, p.z + b * d / 2)))); B.push({ x: p.x, z: p.z, w, d, h: h + 2, y: y - .4, st: [0, 2, 3][R() * 3 | 0], s: R() * 100 }); M.addBox(p.x, p.z, w / 2, d / 2, h); }
  const G = {}; for (const b of B) (G[Math.floor(b.x / 400) + ',' + Math.floor(b.z / 400)] ??= []).push(b); for (const k in G) W.bldAdd(G[k]);
  // Leuchtturm am Brückenkopf
  { const p = M.at(ring, M.near(860, 2950, ring.id).s, sea * (ring.hw + 24)), y = M.terr(p.x, p.z), q = []; for (let i = 0; i < 6; i++) q.push([TM(p.x, y + 3 + i * 5.4, p.z, 0, 1 - i * .07, 5.4, 1 - i * .07), new THREE.Color(i % 2 ? 0xc62f22 : 0xf2f0ea)]); W.grouped(new THREE.CylinderGeometry(3.4, 3.6, 1, 18), std({ color: 0xffffff }), q, 3200); W.grouped(new THREE.CylinderGeometry(2.4, 2.4, 1, 14), std({ color: 0xfff2cc, emissive: 0xffe2a0, emissiveIntensity: 2.5 }), [[TM(p.x, y + 34, p.z, 0, 1, 3, 1)]], 5000, false); W.lamps.push([p.x, y + 19, p.z, 0, 2]); M.addCircle(p.x, p.z, 3.6); }
  // Windräder auf den Hügeln, die Flügel drehen sich
  const T = [], hub = []; for (const [x, z] of [[-1700, 3560], [-1450, 3480], [-1160, 3560], [-1650, 5010], [-1380, 4900], [-1120, 5080], [1240, 3420], [1500, 3480], [1760, 3400]]) { if (!free(x, z, 40)) continue; const y = M.terr(x, z), h = 62; T.push([TM(x, y + h / 2 - 1, z, 0, 1, h + 2, 1)]); hub.push([x, y + h, z - 2.6, R() * 6]); M.addCircle(x, z, 2.2); W.red.push([x, y + h + 2, z]); }
  const weiss = std({ color: 0xeef0f2, roughness: .45 }); W.grouped(new THREE.CylinderGeometry(1.1, 2, 1, 12), weiss, T, 5200, true, 900);
  const blade = mergeGeometries([0, 1, 2].map(i => new THREE.BoxGeometry(1.5, 27, .3).translate(.3, 14.5, 0).rotateZ(i * 2.0944))), rot = new THREE.InstancedMesh(blade, weiss, hub.length), m = new M4(), q = new THREE.Quaternion(), ax = new V3(0, 0, 1), one = new V3(1, 1, 1), pos = new V3(); rot.frustumCulled = false; W.g.scene.add(rot);
  W.anim.push(t => { rot.visible = W.g.cam.position.z > 500; if (rot.visible) { hub.forEach((h, i) => rot.setMatrixAt(i, m.compose(pos.set(h[0], h[1], h[2]), q.setFromAxisAngle(ax, t * .8 + h[3]), one))); rot.instanceMatrix.needsUpdate = true; } });
}
// Bäume und Palmen der Insel. put kommt aus nature()
export function gruen(W, put) {
  const R = rng(41), M = W.map, frei = (x, z, d) => { const q = M.near(x, z); return !q || q.d > q.r.hw + d; }, haus = (x, z) => (M.obs.get(M.key(x, z)) || []).some(b => b.r ? Math.hypot(b.x - x, b.z - z) < b.r + 3 : Math.abs(b.x - x) < b.hx + 3 && Math.abs(b.z - z) < b.hz + 3); let n = 0;
  const steil = (x, z, y) => Math.abs(M.terr(x + 5, z) - y) + Math.abs(M.terr(x, z + 5) - y) > 7.5;
  for (const r of M.roads) if (r.isle && !r.arch && !r.pad) for (let s = 0; s < r.len; s += r.type === 4 ? 7 : 5) for (const sd of [-1, 1]) {
    if (R() < .32) continue; const o = r.hw + (r.type === 3 ? 13 : r.type === 4 ? 9 : 5) + R() ** 1.6 * 62, p = M.at(r, s, sd * o), y = M.terr(p.x, p.z); if (y < 3.6 || fbm(p.x / 150 + 8, p.z / 150, 3) < .43 && R() < .8 || !frei(p.x, p.z, 4.6) || steil(p.x, p.z, y) || haus(p.x, p.z)) continue;
    const pk = r.type === 4 && R() < .4 || y < 9; put(pk ? 'palm' : y > 95 ? 'cedar' : R() < .12 ? 'sakura' : R() < .3 ? 'cedar' : 'green', p.x, p.z, pk ? .95 + R() * .4 : .85 + R() * .7, o < r.hw + 34); n++;
  }
  for (let i = 0; i < 12000; i++) { const x = -2500 + R() * 5400, z = 3000 + R() * 2950, y = M.terr(x, z); if (y < 5 || fbm(x / 210 + 4, z / 210, 3) < .49 || !frei(x, z, 20) || steil(x, z, y) || haus(x, z)) continue; put(y > 95 ? 'cedar' : R() < .3 ? 'cedar' : 'green', x, z, .95 + R() * .8, 0); n++; }
  return n;
}
