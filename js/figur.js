// Lebendige Figuren: ein Standbild je Person wird im Shader verformt (Kopfhaltung, Schultern, Atmen). Das Gesicht selbst bleibt unverändert, Mimik wollte Selcuk nicht.
// Einbau: fig(wer, stimmung) liefert ein <canvas>, blase(wer, stimmung, text) Figur mit Sprechblase. Der Rest läuft von allein.
// Stimmungen: ruhig, gut, wow, naja, schlecht
const D = {   // Breite, Höhe, Augen, Brauen, Mundwinkel (je links x,y, rechts x,y), Kinn; alles in Bildpixeln von img/<wer>.webp
  selcuk: [374,1072,133.8,86.8,172.2,83.2,133.0,78.0,169.8,75.2,141.8,126.4,171.0,124.8,158],
  gokhan: [383,1082,177.8,82.0,220.2,77.6,177.0,74.8,219.0,68.8,185.0,123.2,211.0,120.0,158],
  selim: [415,1062,170.2,74.8,211.0,73.2,169.0,64.0,211.0,61.2,175.8,115.2,206.2,112.8,145],
  emre: [324,953,118.0,74.4,154.4,69.6,116.8,66.0,152.0,61.2,124.0,110.0,152.8,108.8,138],
  mertkaan: [349,946,148.8,84.8,184.0,76.8,146.0,76.8,182.8,68.0,160.0,118.0,190.0,108.8,141],
  metehan: [322,998,132.8,84.4,174.0,78.8,138.0,73.2,172.0,68.0,146.0,120.0,175.2,117.6,156],
  tarik: [342,986,159.0,78.0,196.2,74.4,157.0,70.4,196.2,64.0,167.0,114.0,197.0,111.2,146],
  samed: [361,995,149.0,71.2,190.2,66.4,147.0,62.0,189.0,57.2,155.8,106.0,186.2,103.2,140],
  kerim: [309,961,139.8,72.0,175.8,70.0,139.0,64.0,175.0,60.8,147.0,112.0,173.0,110.4,141],
  serdar: [365,1030,120.0,78.0,157.2,76.0,118.8,70.0,157.2,66.8,128.0,117.2,154.0,116.4,152],
};
const PX = 64, PT = 72, PB = 8;               // Rand um das Bild, damit Bewegungen nicht abgeschnitten werden
// turn (Kopf drehen), nod (nicken), head (Neigung), lean (Körper), slump (Schultern)
const K = ['turn', 'nod', 'head', 'lean', 'slump'], M = {
  ruhig: {}, gut: { head: -.03, lean: .01 }, wow: { nod: -.5, lean: -.03, slump: -.7 }, naja: { head: .09, turn: .35, lean: .012 }, schlecht: { nod: .55, head: .04, lean: -.02, slump: 1 },
};
const VS = `#version 300 es
in vec2 a;out vec2 v;void main(){v=a*.5+.5;gl_Position=vec4(a,0,1);}`, FS = `#version 300 es
precision highp float;in vec2 v;out vec4 o;uniform sampler2D t;uniform vec2 S;uniform vec4 E,Q;uniform float chin,hop,br;uniform float k[5];
#define turn k[0]
#define nod k[1]
#define headA k[2]
#define lean k[3]
#define slump k[4]
vec2 rot(vec2 p,float a){float c=cos(a),s=sin(a);return vec2(c*p.x-s*p.y,s*p.x+c*p.y);}
void main(){
  vec2 p=vec2(v.x*(S.x+${PX * 2}.)-${PX}.,(1.-v.y)*(S.y+${PT + PB}.)-${PT}.);vec2 q0=p;
  vec2 f=vec2(S.x*.5,S.y);p.y+=hop;p.x-=lean*(f.y-p.y)*(f.y-p.y)/f.y;
  float cx=(E.x+E.z+Q.x+Q.z)*.25,sy=chin+34.;
  // Atmen und Schultern
  p.y+=br*smoothstep(S.y*.55,sy,p.y);
  float sh=smoothstep(12.,46.,abs(p.x-cx))*smoothstep(chin-2.,chin+24.,p.y)*(1.-smoothstep(chin+40.,S.y*.42,p.y));p.y-=slump*9.*sh;
  // Kopf bewegt sich als starres Stück, nur der Hals darunter gibt nach: Das Gesicht wird nie verzerrt
  float hw=1.-smoothstep(chin,chin+36.,p.y);vec2 n=vec2(cx,chin+8.);p=n+rot(p-n,-headA*hw);p.y-=(nod*5.+max(slump,0.)*4.)*hw;p.x-=turn*5.*hw;
  vec4 col=texture(t,p/S);
  if(p.x<0.||p.y<0.||p.x>S.x||p.y>S.y)col=vec4(0.);
  vec2 sd=(q0-vec2(S.x*.5,S.y-16.))/vec2(S.x*.52,24.);float sa=.5*pow(max(0.,1.-dot(sd,sd)),1.2);o=col+vec4(0.,0.,0.,sa)*(1.-col.a);
}`;
let gl, U, off, lost = 0; const T = {}, st = {}, still = matchMedia('(prefers-reduced-motion:reduce)');
function init() {
  off = document.createElement('canvas'); gl = off.getContext('webgl2', { premultipliedAlpha: true, preserveDrawingBuffer: true }); if (!gl) { gl = null; lost = 1; return; }
  off.addEventListener('webglcontextlost', e => { e.preventDefault(); lost = 1; }); off.addEventListener('webglcontextrestored', () => { lost = 0; for (const k in T) T[k].tx = 0; prog(); }); prog();
}
function prog() {
  const s = (t, c) => { const x = gl.createShader(t); gl.shaderSource(x, c); gl.compileShader(x); if (!gl.getShaderParameter(x, gl.COMPILE_STATUS) && !gl.isContextLost()) console.warn(gl.getShaderInfoLog(x)); return x; }, P = gl.createProgram(); gl.attachShader(P, s(gl.VERTEX_SHADER, VS)); gl.attachShader(P, s(gl.FRAGMENT_SHADER, FS)); gl.linkProgram(P); if (!gl.getProgramParameter(P, gl.LINK_STATUS)) { lost = 1; return; } gl.useProgram(P);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW); const a = gl.getAttribLocation(P, 'a'); gl.enableVertexAttribArray(a); gl.vertexAttribPointer(a, 2, gl.FLOAT, false, 0, 0); U = {}; for (const n of ['S', 'E', 'Q', 'chin', 'hop', 'br', 'k']) U[n] = gl.getUniformLocation(P, n);
}
const pic = w => { let t = T[w]; if (!t) { t = T[w] = { im: new Image() }; t.im.src = `img/${w}.webp`; } return t.im.complete && t.im.naturalWidth ? t : null; };
function tex(t) { gl.activeTexture(gl.TEXTURE0); if (t.tx) return gl.bindTexture(gl.TEXTURE_2D, t.tx); t.tx = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t.tx); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, t.im); gl.generateMipmap(gl.TEXTURE_2D); for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v); }
// Comic-Zeichen neben dem Kopf
function mark(c, m, a, u, x, y) {
  if (a <= 0 || a > 3.2) return; const pop = Math.min(1, a * 7), s = u * (pop < 1 ? pop * 1.15 : 1 + .06 * Math.sin(a * 9)); c.save(); c.globalAlpha = a > 2.7 ? (3.2 - a) * 2 : 1; c.translate(x, y); c.scale(s, s); c.lineJoin = c.lineCap = 'round'; const ink = '#0d0c0c';
  const line = (P, col, w) => { for (const [cc, ww] of [[ink, w + 7], [col, w]]) { c.strokeStyle = cc; c.lineWidth = ww; for (const l of P) { c.beginPath(); c.moveTo(l[0], l[1]); c.lineTo(l[2], l[3]); c.stroke(); } } };
  if (m === 'gut') line([[-26, -6, -42, -22], [-6, -22, -10, -44], [14, -22, 26, -42]], '#57e08a', 7);
  if (m === 'wow') line([[-14, -46, -12, -14], [-10, 4, -10, 5], [14, -46, 12, -14], [10, 4, 10, 5]], '#ffc227', 10);
  if (m === 'naja') { c.font = '900 64px "Saira Extra Condensed",Impact,sans-serif'; c.textAlign = 'center'; c.lineWidth = 9; c.strokeStyle = ink; c.strokeText('?', 0, 6); c.fillStyle = '#4bb9ff'; c.fillText('?', 0, 6); }
  if (m === 'schlecht') { c.translate(0, Math.min(26, a * 11)); c.beginPath(); c.moveTo(0, -30); c.bezierCurveTo(5, -12, 15, -4, 15, 8); c.arc(0, 8, 15, 0, Math.PI); c.bezierCurveTo(-15, -4, -5, -12, 0, -30); c.closePath(); c.lineWidth = 7; c.strokeStyle = ink; c.stroke(); c.fillStyle = '#7dd8ff'; c.fill(); }
  c.restore();
}
function draw(cv, now) {
  const w = cv.dataset.fig, d = D[w], t = d && pic(w); if (!t) return; const H = cv.clientHeight, dp = Math.min(devicePixelRatio || 1, 2), h = Math.min(1160, Math.round(H * dp)), W = Math.round(h * (d[0] + PX * 2) / (d[1] + PT + PB)); if (!h) return; if (cv.width !== W || cv.height !== h) { cv.width = W; cv.height = h; }
  const c = cv.getContext('2d'), u = h / (d[1] + PT + PB); c.clearRect(0, 0, W, h); const key = cv.dataset.key || w, s = st[key] ??= { k: K.map(() => 0), t: now, id: '', a: 9, ta: 0 }, dt = Math.min(.1, now - s.t), quiet = still.matches; s.t = now;
  if (gl === undefined) init(); if (lost) return c.drawImage(t.im, PX * u, PT * u, d[0] * u, d[1] * u);
  const mood = cv.dataset.mood in M ? cv.dataset.mood : 'ruhig', say = cv.dataset.say | 0; if (s.id !== cv.dataset.id) { s.id = cv.dataset.id; s.a = 0; s.ta = Math.min(7, say * .05); s.m = mood; } s.a += dt; const a = s.a, m = M[mood], q = 1 - Math.exp(-dt * 11); K.forEach((n, i) => s.k[i] += ((m[n] || 0) - s.k[i]) * q); const k = s.k.slice(), add = (n, v) => k[K.indexOf(n)] += v; let hop = 0;
  if (!quiet) { const e = Math.exp(-a * 1.7); add('head', Math.sin(now * .9) * .012); add('turn', Math.sin(now * .53) * .1); add('lean', Math.sin(now * .61) * .003);
    if (mood === 'schlecht') add('turn', Math.sin(a * 8.5) * 1.25 * Math.exp(-a * 1.1)); if (mood === 'gut') { add('nod', Math.sin(a * 10) * .9 * e); hop = 14 * Math.max(0, Math.sin(a * 9)) * Math.exp(-a * 3); } if (mood === 'wow') { hop = 34 * Math.max(0, Math.sin(a * 8)) * Math.exp(-a * 2.4); add('lean', -.03 * e); } if (mood === 'naja') add('slump', -1.3 * Math.max(0, Math.sin(Math.min(a * 3.2, Math.PI))));
    if (a < s.ta) add('nod', Math.sin(a * 5.1) * .22); }
  if (off.width < W || off.height < h) { off.width = Math.max(off.width, W); off.height = Math.max(off.height, h); } gl.viewport(0, 0, W, h); gl.disable(gl.BLEND); tex(t); gl.uniform2f(U.S, d[0], d[1]); gl.uniform4f(U.E, ...d.slice(2, 6)); gl.uniform4f(U.Q, ...d.slice(10, 14)); gl.uniform1f(U.chin, d[14]); gl.uniform1f(U.hop, hop); gl.uniform1f(U.br, quiet ? 0 : 1.6 * Math.sin(now * 1.7)); gl.uniform1fv(U.k, k); gl.drawArrays(gl.TRIANGLES, 0, 3);
  c.drawImage(off, 0, off.height - h, W, h, 0, 0, W, h); if (cv.classList.contains('om')) return; const hx = (d[2] + d[4]) / 2; mark(c, mood, a, u * Math.min(1.7, Math.max(1, 560 / H)), (mood === 'schlecht' ? hx + 74 : mood === 'gut' ? hx - 62 : hx + 84) * u + PX * u, (mood === 'schlecht' ? 40 : 28) * u + PT * u);
}
let run = 0, last = 0; export function figuren() { if (run) return; run = 1; const f = n => { const L = document.querySelectorAll('canvas[data-fig]'); if (!L.length) { run = 0; return; } const due = n - last > 24; if (due) last = n; for (const c of L) if (due || !c.neu) { c.neu = 1; draw(c, n / 1000); }   /* etwa 30 Bilder je Sekunde reichen, neue Figuren sofort */ requestAnimationFrame(f); }; requestAnimationFrame(f); }
export const vorladen = (...L) => L.forEach(pic);
let uid = 0; const esc = s => String(s).replace(/[&"<>]/g, c => ({ '&': '&amp;', '"': '&quot;', '<': '&lt;', '>': '&gt;' })[c]);
// id: gleiche id = gleiche Aussage, die Reaktion läuft dann beim Neuzeichnen nicht noch einmal ab
export function fig(w, mood = 'ruhig', { n = 0, id = ++uid, cls = '', name = w, key = '' } = {}) { const d = D[w]; if (!d) return ''; figuren(); return `<canvas class="fg ${cls}" data-fig="${w}" data-mood="${mood}" data-say="${n}" data-id="${esc(id)}" ${key ? `data-key="${key}"` : ''} style="aspect-ratio:${d[0] + PX * 2}/${d[1] + PT + PB}" role="img" aria-label="${esc(name)}"></canvas>`; }
// Linker und rechter Rand des Körpers auf dem Bildschirm, ohne den durchsichtigen Rand
export function umriss(e) { const r = e.getBoundingClientRect(), d = D[e.dataset.fig], u = d ? PX * r.height / (d[1] + PT + PB) : 0; return [r.left + u, r.right - u]; }
// Figur mit Sprechblase. html = fertiges HTML (Text vorher maskieren), b = Knöpfe darunter
export function blase(w, W, mood, html, { b = '', cls = '', id = w + mood + html } = {}) { const n = html.replace(/<[^>]*>/g, '').length; return `<div class="ps ${cls} m-${mood}" style="--c:${W.c}"><div class="sb"><b>${W.n}</b><p>${html}</p>${b}</div>${fig(w, mood, { n, id, name: W.n })}</div>`; }
