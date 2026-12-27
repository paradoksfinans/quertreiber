// Materialien, Felgen und fertig zusammengesetzte Autos
import * as THREE from 'three';
import { buildBody, Mesher } from './carbody.js';
import { ownBody, loadOwn, ownReady, RIM_ORIG } from './ownbody.js';

export const RIMS = ['Fünfstern', 'Kreuzspeiche', 'Sechsspeiche TE', 'Tiefbett', 'Doppelspeiche', 'Achtstern', 'Y-Speiche', 'Lochscheibe', 'Zehnspeiche', 'Turbofan', 'Cup-Fünfstern', 'Stahlfelge', 'Classic-Fünfspeiche', 'Sechsarm', 'Original', 'Sternspeiche', 'Dreifachspeiche', 'Vielspeiche', 'Radkappe', 'Breite Doppelspeiche', 'Doppelsteg', 'Achtloch'];
export const FINISH = ['Uni-Glanz', 'Metallic', 'Perleffekt', 'Matt', 'Chrom', 'Candy'];
export const VINYL = ['Keine', 'Rennstreifen', 'Seitenstreifen', 'Zweifarbig', 'Splitter-Camo', 'Pinselstrich', 'Verlauf', 'Halbton', 'Blitz', 'Startnummer', 'Haubenstreifen'];

function tex(w, h, draw, rep) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); t.anisotropy = 8; if (rep) t.wrapS = t.wrapT = THREE.RepeatWrapping; return t;
}
let shared;
// Reflexe von Straßenlaternen und Neon auf Lack, ohne echte Lichtquellen
export const carU = { uNight: { value: 0 }, uCity: { value: 0 }, uTime: { value: 0 } };
const GLOW = `
 uniform float uNight,uCity; varying vec3 vW;
 vec3 lampRefl(vec3 P, vec3 Rw, float sharp){
   if(uNight<.02) return vec3(0.);
   vec3 c=vec3(0.);
   if(Rw.y>.03){ vec2 q=P.xz+Rw.xz*(7.5/Rw.y); vec2 g=vec2(24.,30.); vec2 d=(fract(q/g)-.5)*g; float k=exp(-dot(d,d)*mix(.05,.9,sharp)); c+=vec3(1.,.72,.42)*k*5.*smoothstep(.03,.25,Rw.y); }
   float a=atan(Rw.x,Rw.z), y=Rw.y; float id=floor(a*7.+P.x*.02+P.z*.017); float h=fract(sin(id*91.7)*4375.5);
   vec3 n=h<.33?vec3(1.,.12,.45):h<.66?vec3(.1,.6,1.):vec3(1.,.5,.15);
   float b=smoothstep(.5,.2,abs(fract(a*7.+P.x*.02+P.z*.017)-.5))*smoothstep(.02,.08,y)*smoothstep(.42*h+.12,.1,y);
   c+=n*b*uCity*1.3*step(.35,fract(h*7.3));
   return c*uNight;
 }`;
function glowPatch(m, sharp) {
  const old = m.onBeforeCompile;
  m.onBeforeCompile = (s, r) => {
    old?.call(m, s, r); Object.assign(s.uniforms, carU);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vW;').replace('#include <project_vertex>', '#include <project_vertex>\nvW=(modelMatrix*vec4(transformed,1.)).xyz;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\n' + GLOW).replace('#include <opaque_fragment>', `{vec3 Vw=normalize(vW-cameraPosition); vec3 Nw=inverseTransformDirection(normal,viewMatrix); vec3 Rw=reflect(Vw,Nw); float fr=.045+.955*pow(1.-max(dot(-Vw,Nw),0.),5.); outgoingLight+=lampRefl(vW,Rw,${sharp})*max(fr,${m.metalness > .8 ? '.6' : '.05'});}\n#include <opaque_fragment>`);
  };
  m.customProgramCacheKey = () => 'glow' + sharp + (m.userData.key || '') + (m.metalness > .8);
  return m;
}
export function sharedMats() {
  if (shared) return shared;
  const S = (o) => new THREE.MeshStandardMaterial(o), off = { polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -2 };
  const grille = tex(64, 64, (g) => { g.fillStyle = '#2c2d30'; g.fillRect(0, 0, 64, 64); g.fillStyle = '#030303'; for (const [x, y] of [[16, 16], [48, 48], [16, 80], [48, -16], [80, 16], [-16, 48]]) { g.beginPath(); for (let i = 0; i < 6; i++) { const a = i * Math.PI / 3 + .52; g.lineTo(x + Math.cos(a) * 17, y + Math.sin(a) * 17); } g.fill(); } }, 1); grille.repeat.set(28, 28); grille.colorSpace = THREE.SRGBColorSpace;
  const carbon = tex(32, 32, g => { for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) { g.fillStyle = ((x + y) >> 1) % 2 ? '#26272a' : '#0d0e10'; g.fillRect(x * 4, y * 4, 4, 4); } }, 1); carbon.repeat.set(24, 24); carbon.colorSpace = THREE.SRGBColorSpace;
  const lens = tex(64, 64, g => { g.fillStyle = '#d8dce2'; g.fillRect(0, 0, 64, 64); for (let i = 0; i < 64; i += 8) { g.fillStyle = '#9aa1ab'; g.fillRect(i, 0, 2, 64); g.fillStyle = '#fff'; g.fillRect(i + 3, 0, 2, 64); } }, 1); lens.repeat.set(10, 10); lens.colorSpace = THREE.SRGBColorSpace;
  shared = {
    trim: S({ color: 0x0b0b0d, roughness: .78 }), seam: S({ color: 0x030303, roughness: .9, ...off }),
    gloss: glowPatch(S({ color: 0x060607, roughness: .12, ...off }), '1.'), glass: glowPatch(new THREE.MeshPhysicalMaterial({ color: 0x0a0e12, roughness: .03, metalness: .0, ior: 1.7, clearcoat: 1, clearcoatRoughness: .02, envMapIntensity: 1.25, ...off, polygonOffsetFactor: -2 }), '1.'),
    glassT: seeThrough(glowPatch(new THREE.MeshPhysicalMaterial({ color: 0x05080a, roughness: .03, ior: 1.7, clearcoat: 1, clearcoatRoughness: .02, opacity: .62, ...off, polygonOffsetFactor: -2 }), '1.')),
    clear: seeThrough(glowPatch(new THREE.MeshPhysicalMaterial({ color: 0x0b0d10, roughness: .04, ior: 1.5, clearcoat: .6, clearcoatRoughness: .03, opacity: .1, ...off, polygonOffsetFactor: -3 }), '1.')),
    lampc: S({ color: 0xc9ced6, roughness: .22, metalness: .9, side: THREE.DoubleSide }), lampd: S({ color: 0x0d0e10, roughness: .3, metalness: .3, side: THREE.DoubleSide }), lampr: S({ color: 0x520509, roughness: .2, metalness: .1, side: THREE.DoubleSide }), silver: S({ color: 0x9ba0a6, roughness: .35, metalness: .7, ...off }),
    inner: S({ color: 0x131315, roughness: .85 }), seat: S({ color: 0x1c1c1f, roughness: .8 }),
    chrome: glowPatch(S({ color: 0xdfe3e8, roughness: .1, metalness: 1 }), '1.'), carbon: S({ map: carbon, roughness: .32, metalness: .2 }), grille: S({ map: grille, roughness: .55, metalness: .3, ...off }),
    lens: S({ map: lens, roughness: .12, metalness: .75, ...off }), lensw: S({ map: lens, roughness: .2, metalness: .15, ...off }), lensd: S({ color: 0x15181c, roughness: .08, metalness: .5, ...off }),
    amber: S({ color: 0xc65a08, roughness: .2, emissive: 0x7a2c00, emissiveIntensity: .35, ...off }), roof: S({ color: 0x101012, roughness: .95 }),
    tyre: S({ color: 0x0e0e0f, roughness: .88 }), disc: S({ color: 0x8d9096, roughness: .35, metalness: .9 }),
    // zusätzliche Materialien der fertig modellierten Autos
    piano: glowPatch(S({ color: 0x141618, roughness: .2, metalness: .3 }), '1.'), satin: S({ color: 0x1a1c1f, roughness: .42, metalness: .25 }), titan: glowPatch(S({ color: 0x555a60, roughness: .24, metalness: .85 }), '1.'), alu: glowPatch(S({ color: 0xc6cbd0, roughness: .22, metalness: .92 }), '1.'),
    garnet: S({ color: 0x4a0716, roughness: .22, metalness: .3 }), refl: S({ color: 0xb50516, roughness: .2, metalness: .25 }), ruby: seeThrough(glowPatch(new THREE.MeshPhysicalMaterial({ color: 0x5c0208, roughness: .12, clearcoat: 1, clearcoatRoughness: .05, opacity: .34 }), '1.')), cover: seeThrough(glowPatch(new THREE.MeshPhysicalMaterial({ color: 0x1a2028, roughness: .06, clearcoat: .7, clearcoatRoughness: .05, opacity: .16 }), '1.')),
  };
  shared.trim.side = THREE.DoubleSide; shared.carbon.side = THREE.DoubleSide; shared.chrome.side = THREE.DoubleSide;
  return shared;
}
export function paintMat() {
  const m = new THREE.MeshPhysicalMaterial({ color: 0xffffff, roughness: .4, metalness: .3, clearcoat: 1, clearcoatRoughness: .03, side: THREE.DoubleSide });
  m.userData.key = 'paint';
  const u = m.userData.u = { cA: { value: new THREE.Color() }, cB: { value: new THREE.Color() }, uFin: { value: 1 }, uVin: { value: 0 }, uDirt: { value: 0 }, uRoof: { value: 0 } };
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, u);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vO; varying vec3 vON;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvO=position; vON=normal;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
 uniform vec3 cA,cB; uniform float uFin,uDirt,uRoof; uniform int uVin; varying vec3 vO; varying vec3 vON;
 float h1(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5);} float h3(vec3 p){return fract(sin(dot(p,vec3(127.1,311.7,74.7)))*43758.5);}
 float ns(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h1(i),h1(i+vec2(1,0)),f.x),mix(h1(i+vec2(0,1)),h1(i+vec2(1,1)),f.x),f.y);}
 float aa(float d){float w=max(fwidth(d),1e-4);return clamp(.5-d/w,0.,1.);}
 float seg(vec2 p,vec2 a,vec2 b){vec2 q=p-a,r=b-a;return length(q-r*clamp(dot(q,r)/dot(r,r),0.,1.));}
 float vinyl(){ vec3 p=vO; float up=step(.55,abs(normalize(vON).y)); float sd=1.-up;
  if(uVin==1) return aa(abs(abs(p.x)-.2)-.13);
  if(uVin==2) return sd*max(aa(abs(p.y-.42-p.z*.02)-.035),aa(abs(p.y-.34-p.z*.02)-.012));
  if(uVin==3) return aa(p.y-(.56+.05*p.z*.2));
  if(uVin==4){ vec2 q=vec2(p.z+p.x*.35,p.y+p.x*.6)*2.2; vec2 g=floor(q),f=fract(q); float t=h1(g); float d=t<.5?f.x-f.y:f.x+f.y-1.; return aa(d)*step(.3,h1(g+3.))+aa(-d)*step(.62,h1(g+7.));}
  if(uVin==5){ float n=ns(vec2(p.z*1.2,p.y*26.+p.x*18.))*.7+ns(vec2(p.z*7.,p.y*60.))*.2; float e=smoothstep(1.3,-1.5,p.z)*1.25-.15; return aa(n-e)*step(p.y,1.05);}
  if(uVin==6) return smoothstep(1.4,-1.8,p.z+ (p.y-.5)*.6);
  if(uVin==7){ vec2 q=mat2(.8,.6,-.6,.8)*vec2(p.z+p.x*.3,p.y+p.x*.5)*15.; vec2 f=fract(q)-.5; float r=.72*smoothstep(1.3,-2.,p.z); return aa((length(f)-r)*.07);}
  if(uVin==8){ vec2 q=vec2(p.z,p.y); float d=min(min(seg(q,vec2(1.5,.62),vec2(.35,.36)),seg(q,vec2(.35,.36),vec2(.15,.66))),seg(q,vec2(.15,.66),vec2(-1.6,.4))); return sd*aa(d-.055*(1.-.35*abs(p.z)*.6));}
  if(uVin==9){ vec2 q=vec2(p.z+.1,p.y-.55); float c=aa(length(q)-.24); float n=max(aa(max(abs(q.x-.075)-.03,abs(q.y)-.13)),max(aa(max(abs(q.x+.07)-.08,abs(q.y)-.13))-aa(max(abs(q.x+.07)-.035,abs(q.y)-.085)),0.)); return sd*max(c-n,0.)+aa(abs(p.x)-.12)*up;}
  if(uVin==10) return aa(abs(p.x)-.17)*step(1.12,p.z)*step(.7,p.y);
  return 0.; }`)
      .replace('#include <color_fragment>', `#include <color_fragment>
 float vm=clamp(vinyl(),0.,1.); vec3 base=mix(cA,cB,vm); if(uRoof>.5&&vO.y>uRoof&&vm<.5) base=cB;
 float ao=smoothstep(.1,.5,vO.y)*.35+.65; float dd=length(vViewPosition);
 vec3 fc=floor(vO*900.); float fl=h3(fc)*smoothstep(7.,2.,dd);
 diffuseColor.rgb=base*ao;`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=roughness; float dirt=uDirt*smoothstep(.75,.2,vO.y)*ns(vO.zy*9.+vO.x*4.); diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.13,.11,.09),dirt*.8);')
      .replace('#include <metalnessmap_fragment>', 'float metalnessFactor=metalness*(1.-dirt);')
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
 float nv=clamp(dot(normal,normalize(vViewPosition)),0.,1.);
 if(uFin>.5&&uFin<2.5||uFin>4.5){ normal=normalize(normal+(vec3(h3(fc+1.),h3(fc+2.),h3(fc+3.))-.5)*.22*smoothstep(7.,2.,dd)); diffuseColor.rgb*=.86+.4*fl; }
 if(uFin>1.5&&uFin<2.5) diffuseColor.rgb=mix(diffuseColor.rgb,cB*1.1,pow(1.-nv,1.6)*.8*(1.-vm));
 if(uFin>4.5) diffuseColor.rgb*=mix(vec3(.25),vec3(1.5),pow(nv,1.5));`);
  };
  return glowPatch(m, '1.');
}
// Glas: Spiegelung bleibt voll sichtbar, nur der Durchblick ist getönt
function seeThrough(m) {
  const old = m.onBeforeCompile; m.transparent = true; m.depthWrite = false; m.blending = THREE.CustomBlending; m.blendSrc = THREE.OneFactor; m.blendDst = THREE.OneMinusSrcAlphaFactor; m.blendSrcAlpha = THREE.ZeroFactor; m.blendDstAlpha = THREE.OneFactor;
  m.onBeforeCompile = (s, r) => { old.call(m, s, r); s.fragmentShader = s.fragmentShader.replace('#include <opaque_fragment>', 'float fO=mix(opacity,1.,pow(1.-abs(dot(normal,normalize(vViewPosition))),4.)*.8); gl_FragColor=vec4(outgoingLight,fO);'); };
  const k = m.customProgramCacheKey; m.customProgramCacheKey = () => k() + 'see'; return m;
}
export function applyPaint(m, t) {
  const u = m.userData.u, f = t.finish | 0; u.cA.value.set(t.color); u.cB.value.set(t.color2 ?? 0x111111); u.uFin.value = f; u.uVin.value = t.vinyl | 0; u.uRoof.value = t.roof2 || 0; u.uDirt.value = t.dirt || 0;
  m.metalness = [0, .55, .45, .1, 1, .8][f]; m.roughness = [.45, .36, .34, .62, .06, .3][f]; m.clearcoat = f === 3 ? 0 : 1; m.envMapIntensity = f === 4 ? 1.3 : 1;
}

// ---- Räder ----
const rimCache = {}, lerp = (a, b, t) => a + (b - a) * t;
function rimGeo(type, q, r = .735) {
  const k = type + '_' + q + '_' + r.toFixed(3); if (rimCache[k]) return rimCache[k];
  const M = new Mesher(), seg = q ? 40 : 16, X = new THREE.Matrix4().makeRotationZ(-Math.PI / 2);   // Achse zeigt nach +x (außen)
  const lathe = (mat, pts, sg = seg) => M.geo(mat, new THREE.LatheGeometry(pts.map(p => new THREE.Vector2(p[0], p[1])), sg), X);
  // Radius 1 = Reifenaußen, Breite -0.33..0.33
  lathe('tyre', [[r - .01, -.31], [lerp(r, 1, .45), -.35], [.955, -.33], [.99, -.27], [1, -.15], [1, 0], [1, .15], [.99, .27], [.955, .33], [lerp(r, 1, .45), .35], [r - .01, .31]]);
  if (q) for (const x of [-.14, 0, .14]) lathe('seam', [[1.0015, x - .012], [1.0015, x + .012]]);
  const deep = type === 3 ? .02 : type === 1 ? .12 : .2;
  const two = type === 15 || type === 16 || type === 20;                          // zweifarbig: poliertes Gesicht, dunkles Bett und dunkle Flanken
  if (two) { lathe('satin', [[r - .02, -.31], [r - .06, -.28], [r - .09, 0], [r - .085, deep], [r - .03, .29]]); lathe('rim', [[r - .05, .27], [r - .045, .3], [r - .01, .335], [r + .02, .345], [r + .024, .32]]); }
  else lathe('rim', [[r - .02, -.31], [r - .06, -.28], [r - .09, 0], [r - .085, deep], [r - .04, .29], [r + .012, .315], [r + .012, .3], [r - .025, .27]]);
  // Strebe von (Winkel, Radius, Höhe) nach (Winkel, Radius, Höhe)
  const bar = (a0, R0, z0, a1, R1, z1, w0, w1, t = .07) => { const A = [Math.sin(a0) * R0, Math.cos(a0) * R0], B = [Math.sin(a1) * R1, Math.cos(a1) * R1], l = Math.hypot(B[0] - A[0], B[1] - A[1]), n = [-(B[1] - A[1]) / l, (B[0] - A[0]) / l], F = [], S = [[], []]; for (let j = 0; j <= 2; j++) { const f = j / 2, x = lerp(A[0], B[0], f), y = lerp(A[1], B[1], f), w = lerp(w0, w1, f) / 2, z = lerp(z0, z1, f), P = (k, zz) => [zz, x + n[0] * w * k, y + n[1] * w * k]; F.push([P(-.8, z), P(.8, z)]); S[0].push([P(-1.25, z - t), P(-.8, z)]); S[1].push([P(.8, z), P(1.25, z - t)]); } M.grid('rim', F, [1, 0, 0], false); if (q) for (const e of [0, 1]) M.grid('titan', S[e], () => [0, n[0] * (e ? 1 : -1), n[1] * (e ? 1 : -1)], false); };
  if (type === 15) { const h = deep + .07, z = .3, k = Math.PI / 10, m = r * .52; for (let i = 0; i < 10; i++) { const a = i * 2 * k, e = i % 2 ? -1 : 1; bar(a, m, h, a + k * .93, r - .015, z, .034, .02); bar(a, m, h, a - k * .93, r - .015, z, .034, .02); bar(a + e * k * .55, .13, h + .01, a, m + .012, h, .062, .046); if (e > 0) bar(a - k, .12, h + .008, a - k * .12, m - .03, h - .002, .05, .036); else bar(a + k, .12, h + .008, a + k * .12, m - .03, h - .002, .05, .036); } }
  if (type === 16) { const h = deep + .075, z = .295; for (let i = 0; i < 5; i++) { const a = i / 5 * 6.28318; for (const u of [-1, 0, 1]) bar(a + u * .42, .15, h, a + u * .24, r - .02, z - (u ? 0 : .02), u ? .085 : .06, u ? .1 : .07, .09); } }
  const face = (mat, pts, sg) => lathe(mat, [...pts].reverse(), sg);   // von außen nach innen, damit die Sichtseite nach außen zeigt
  const spoke = (n, w0, w1, t, cv = .1, o = {}) => { const ns = q ? 6 : 2; for (let i = 0; i < n; i++) for (const tw of o.twin ? [-1, 1] : [0]) { const a = i / n * 6.28318, P = [], h = deep - .01; for (let j = 0; j <= ns; j++) { const f = j / ns, R = .1 + (r - .175) * f, w = (w0 + (w1 - w0) * f) / 2, cx = tw * ((o.twin || 0) * f ** .7) + (o.lean || 0) * f, z = h + .06 + cv * (f * f) - (o.dish || 0) * Math.sin(f * 3.14); const c = (y, zz) => { const A = Math.atan2(y, R), q = Math.hypot(y, R); return [zz, Math.sin(a + A) * q, Math.cos(a + A) * q]; }; P.push([c(cx - w, z - t), c(cx - w * .8, z), c(cx + w * .8, z), c(cx + w, z - t)]); } M.grid('rim', P, [1, 0, 0], false); } };
  if (type === 0) spoke(5, .2, .17, .1, .06); if (type === 1) { spoke(16, .028, .022, .05, .03, { lean: .13 }); spoke(16, .028, .022, .05, .03, { lean: -.13 }); }
  if (type === 2) spoke(6, .13, .11, .1, .05, { dish: .05 }); if (type === 3) spoke(5, .16, .12, .06, -.02); if (type === 4) spoke(5, .07, .055, .08, .08, { twin: .1 });
  if (type === 5) spoke(8, .1, .085, .08, .05); if (type === 6) { spoke(7, .09, .05, .08, .06, { twin: .09 }); } if (type === 7) { face('rim', [[.1, deep + .08], [.3, deep + .1], [.42, deep + .04], [r - .08, deep + .05]]); for (let i = 0; i < 12; i++) { const a = i / 12 * 6.283; M.geo('seam', new THREE.CircleGeometry(.048, 10), new THREE.Matrix4().makeRotationY(Math.PI / 2).setPosition(deep + .068, Math.sin(a) * .5, Math.cos(a) * .5)); } }
  if (type === 10) spoke(5, .3, .2, .1, .03, { dish: .02 }); if (type === 12) { spoke(5, .1, .17, .09, .02, { dish: .03 }); } if (type === 13) spoke(6, .17, .2, .09, .03);
  if (type === 11) { face('rim', [[.1, deep + .05], [.2, deep + .07], [.34, deep + .02], [r * .72, deep - .01], [r - .07, deep + .06]]); for (let i = 0; i < 10; i++) { const a = i / 10 * 6.283; M.geo('seam', new THREE.CircleGeometry(.036, 10), new THREE.Matrix4().makeRotationY(Math.PI / 2).setPosition(deep + .03, Math.sin(a) * r * .74, Math.cos(a) * r * .74)); } face('chrome', [[0, deep + .16], [.08, deep + .15], [.13, deep + .1], [.14, deep + .05]], 20); }
  if (type === 8) spoke(10, .07, .06, .08, .07); if (type === 9) { face('rim', [[.1, deep + .1], [.45, deep + .085], [r - .06, deep + .06]]); spoke(12, .03, .02, .03, .02, { dish: -.04 }); face('seam', [[.555, deep + .083], [.6, deep + .08]]); }
  if (type > 16) face('rim', [[0, deep + .118], [.07, deep + .115], [.09, deep + .1], [.2, deep + .075], [.23, deep + .02]], 28);
  if (type === 20) { const h = deep + .075, z = .295; for (let i = 0; i < 5; i++) { const a = i / 5 * 6.28318; for (const u of [-1, 1]) bar(a + u * .4, .17, h, a + u * .17, r - .015, z, .075, .062, .08); } }
  if (type === 21) { face('rim', [[.2, deep + .07], [.36, deep + .085], [r - .06, deep + .08], [r - .03, deep + .09], [r + .004, deep + .1]]); for (let i = 0; i < 8; i++) { const a = (i + .5) / 8 * 6.283; M.geo('seam', new THREE.CircleGeometry(.074, 14).scale(.8, 1.2, 1), new THREE.Matrix4().makeRotationX(-a).multiply(new THREE.Matrix4().makeRotationY(Math.PI / 2)).setPosition(deep + .094, Math.cos(a) * r * .74, Math.sin(a) * r * .74)); } }
  if (type === 17) spoke(20, .05, .042, .09, .05, { dish: .015 });
  if (type === 18) { face('satin', [[.1, deep + .02], [r - .05, deep + .02]]); face('rim', [[.1, deep + .1], [.2, deep + .095], [.24, deep + .05]]); spoke(25, .03, .1, .05, .03); }
  if (type === 19) spoke(5, .115, .095, .1, .05, { twin: .125 });
  face('rim', [[0, deep + .11], [.05, deep + .11], [.06, deep + .1], [.14, deep + .07], [.15, deep - .03]], 20); face('seam', [[0, deep + .113], [.042, deep + .113]], 14);
  if (q) for (let i = 0; i < 5; i++) { const a = (i + .5) / 5 * 6.283; M.geo('chrome', new THREE.CylinderGeometry(.016, .016, .03, 6), new THREE.Matrix4().makeRotationZ(Math.PI / 2).setPosition(deep + .085, Math.sin(a) * .1, Math.cos(a) * .1)); }
  if (q) lathe('disc', [[.12, -.02], [.52, -.02], [.52, .02], [.12, .02]], 28);
  return rimCache[k] = M.build(40);
}
let calG; const caliper = () => calG ??= (() => { const g = new THREE.TorusGeometry(.47, .085, 8, 10, 1.1); g.scale(1, 1, 1.1); g.rotateZ(-.55); g.rotateY(Math.PI / 2); return g; })();

const bodyCache = new Map();
function bodyFor(spec, tune, q) {
  const v = tune.vis || {}, key = q ? [spec.id, v.kit, v.spoiler, v.lip, v.skirt, v.diff, v.hood, v.exhaust, q].join() : spec.id + '_lo';
  if (!bodyCache.has(key)) { if (bodyCache.size > 46) { const [k, b] = bodyCache.entries().next().value; bodyCache.delete(k); } bodyCache.set(key, buildBody(spec, q ? v : {}, q)); }
  return bodyCache.get(key);
}
const plates = {};
export function plateTex(txt) {
  return plates[txt] ??= (() => { const t = tex(256, 60, (g) => { g.fillStyle = '#f3f3ee'; g.fillRect(0, 0, 256, 60); g.strokeStyle = '#111'; g.lineWidth = 4; g.strokeRect(3, 3, 250, 54); g.fillStyle = '#1c4fb5'; g.fillRect(5, 5, 26, 50); g.fillStyle = '#111'; g.font = 'bold 42px "Arial Narrow",Arial,sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(txt, 142, 32, 208); }); t.colorSpace = THREE.SRGBColorSpace; return t; })();
}
let tailT; const tailTex = () => { if (!tailT) { tailT = tex(64, 64, g => { g.fillStyle = '#7d7d7d'; g.fillRect(0, 0, 64, 64); const r = g.createLinearGradient(0, 0, 0, 64); r.addColorStop(0, '#fff'); r.addColorStop(.5, '#bbb'); r.addColorStop(1, '#777'); g.fillStyle = r; g.fillRect(3, 5, 58, 54); }, 1); tailT.repeat.set(16, 22); tailT.colorSpace = THREE.SRGBColorSpace; } return tailT; };
let shadowT; const blobTex = () => shadowT ??= tex(128, 128, g => { const i = g.createImageData(128, 128); for (let y = 0; y < 128; y++) for (let x = 0; x < 128; x++) { const u = Math.max(0, Math.abs(x - 63.5) / 63.5 - .55) / .45, v = Math.max(0, Math.abs(y - 63.5) / 63.5 - .72) / .28, d = Math.min(1, Math.hypot(u, v)); i.data[(y * 128 + x) * 4 + 3] = 255 * (1 - d) ** 1.6 * .82; } g.putImageData(i, 0, 0); });

export const stockVis = c => ({ color: c.col, color2: c.col2 ?? (c.stripe ? 0xf2f2f2 : 0x111215), finish: 1, vinyl: c.stripe ? 1 : c.two ? 3 : 0, rim: c.rim, rimCol: c.rimCol ?? 0xb9bdc4, rimSize: 0, caliper: c.cal ?? 0xc01818, kit: 0, spoiler: c.sp ?? 0, lip: 0, skirt: 0, diff: 0, hood: c.hd ?? 0, exhaust: 0, neon: 0, tint: .5, plate: 'DRIFT', headCol: 0xfff1d8, roof2: c.roof2 ? 1 : 0, drop: 0, camber: 0, offset: 0, smoke: 0xffffff });

export class CarModel extends THREE.Group {
  constructor(spec, vis = stockVis(spec), q = 1) {
    super(); this.spec = spec; this.q = q; this.body = new THREE.Group(); this.add(this.body); this.wheels = [];
    const s = sharedMats();
    this.mPaint = paintMat(); this.mRim = glowPatch(new THREE.MeshStandardMaterial({ roughness: .25, metalness: .85 }), '1.'); this.mCal = new THREE.MeshStandardMaterial({ roughness: .4 });
    this.mLed = new THREE.MeshStandardMaterial({ color: 0xe8edf2, roughness: .15, emissive: 0xffffff, emissiveIntensity: .3, polygonOffset: true, polygonOffsetFactor: -3 });
    this.mLedw = new THREE.MeshStandardMaterial({ color: 0xf4f6f8, roughness: .3, emissive: 0xffffff, emissiveIntensity: .1, polygonOffset: true, polygonOffsetFactor: -3 });
    this.mTail = new THREE.MeshStandardMaterial({ color: 0xc0080c, map: tailTex(), emissiveMap: tailTex(), roughness: .14, emissive: 0xff0a0a, emissiveIntensity: .25, polygonOffset: true, polygonOffsetFactor: -2 });
    this.mTails = this.mTail.clone(); this.mTails.map = this.mTails.emissiveMap = null;      // glattes Rot ohne Raster
    this.mPlate = new THREE.MeshStandardMaterial({ roughness: .5 }); this.mGlass = s.glass;
    this.blob = new THREE.Mesh(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: blobTex(), color: 0, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 })); this.blob.renderOrder = 1; this.blob.position.y = .025; this.add(this.blob);
    if (spec.own) {
      this.mTail.map = this.mTail.emissiveMap = null; this.mEdge = new THREE.MeshStandardMaterial({ roughness: .37, metalness: .32 }); this.mStripe = new THREE.MeshStandardMaterial({ roughness: .4, metalness: .3, polygonOffset: true, polygonOffsetFactor: -1 });
      if (!ownReady(spec.id)) loadOwn(spec.id).then(() => { if (!this.gone && ownReady(spec.id)) { this.setVis(this.vis); this.pose(this.last); } });
    }
    this.setVis(vis);
  }
  setVis(vis) {
    this.vis = vis; const s = sharedMats(), own = this.spec.own ? ownBody(this.spec, vis, this.q) : null, B = this.data = own || bodyFor(this.spec, { vis }, this.q);
    this.body.clear(); for (const w of this.wheels) this.remove(w); this.wheels = [];
    applyPaint(this.mPaint, { ...vis, vinyl: own && vis.vinyl === 10 ? 0 : vis.vinyl, roof2: vis.roof2 ? this.spec.gh[1][1] - .13 : 0 }); this.mRim.color.set(vis.rimCol); this.mCal.color.set(vis.caliper); this.mPlate.map = plateTex(vis.plate || 'DRIFT'); this.mPlate.needsUpdate = true;
    this.mLed.emissive.set(vis.headCol ?? 0xfff1d8);
    const mat = { ...s, paint: this.mPaint, paint2: this.mPaint, led: this.mLed, ledw: this.mLedw, tail: this.mTail, tails: this.mTails, plate: this.mPlate };
    if (vis.hood === 3) mat.carbon = s.carbon;
    if (own) { Object.assign(mat, { edge: this.mEdge, stripe: this.mStripe }); this.mEdge.color.set(vis.color).multiplyScalar(.25); this.mStripe.color.set(vis.color2 ?? 0x0c0c0e); }
    const parts = Object.entries(B.geos); if (own) parts.push(...Object.entries(own.add), ...own.plates.map(g => ['plate', g]));
    for (const [k, g] of parts) { const m = new THREE.Mesh(g, mat[k] || s.trim); m.castShadow = k === 'paint' || k === 'roof' || k === 'carbon'; const see = k === 'glassT' || k === 'clear' || k === 'cover' || k === 'ruby'; m.receiveShadow = this.q > 0 && !see; if (see) m.renderOrder = k === 'glassT' ? 1 : 2; this.body.add(m); }
    // Klappscheinwerfer
    if (this.spec.pop) { const [x, z, w] = this.spec.pop, y = this.spec.hl[1]; for (const e of [1, -1]) { const g = new THREE.Group(); const b = new THREE.Mesh(new THREE.BoxGeometry(w * .92, .125, .2), this.mPaint), l = new THREE.Mesh(new THREE.BoxGeometry(w * .82, .1, .01), s.lens), d = new THREE.Mesh(new THREE.BoxGeometry(w * .6, .07, .01), this.mLed); l.position.z = .1; d.position.z = .104; g.add(b, l, d); g.position.set(x * e, y, this.spec.len / 2 - z + .06); g.name = 'pop'; this.body.add(g); } }
    const sp = this.spec, rq = this.q ? 1 : 0, orig = own && vis.rim === RIM_ORIG, rt = vis.rim === RIM_ORIG ? 12 : vis.rim, RG = orig ? own.rad : [rimGeo(rt, rq, sp.rr ?? .68), rimGeo(rt, rq, sp.rrR ?? sp.rr ?? .68)];
    this.blob.scale.set(B.W * 2 + .75, 1, B.L + .55);
    for (let i = 0; i < 4; i++) {
      const f = i < 2, sd = i % 2 ? -1 : 1, W = new THREE.Group(), spin = new THREE.Group(), hub = new THREE.Group();
      const R = RG[f ? 0 : 1], wr = f ? B.wr : B.wrR, wd = ((sp.tw || [.225, .245])[f ? 0 : 1] + .012) + (vis.kit ? .03 : 0), sc = wd / .7;
      for (const k in R) { const m = new THREE.Mesh(R[k], k === 'rim' ? this.mRim : s[k] || s.trim); m.castShadow = k === 'tyre'; spin.add(m); }
      if (!orig) spin.scale.set(sc, wr, wr); spin.rotation.order = 'YXZ'; if (sd < 0) hub.rotation.y = Math.PI;
      hub.add(spin); if (orig) { const c = new THREE.Mesh(own.cal[f ? 0 : 1], this.mCal); c.scale.z = sd; hub.add(c); } else if (this.q) { const c = new THREE.Mesh(caliper(), this.mCal); c.scale.setScalar(wr * (sp.rr ?? .68) / .735); c.scale.x = wr * .7; c.position.x = 0; if (f) c.rotation.x = Math.PI; hub.add(c); }
      W.add(hub); W.position.set(sd * ((f ? B.trackF : B.trackR) - wd / 2 + (vis.offset || 0) * .05 - .002), wr, f ? B.sf : B.sr); W.userData = { f, sd, spin, hub, x: W.position.x }; this.wheels.push(W); this.add(W);
    }
    this.pose({});
  }
  // Fahrwerk: roll/pitch in rad, steer, spin je Achse, comp = Einfederung je Rad
  pose({ steer = 0, spinF = 0, spinR = 0, roll = 0, pitch = 0, heave = 0, comp } = {}) {
    this.last = arguments[0];
    const v = this.vis, d = -(v.drop || 0) * .07; this.body.position.y = d + heave; this.body.rotation.set(pitch, 0, roll);
    this.wheels.forEach((W, i) => { const u = W.userData; W.rotation.y = u.f ? steer : 0; W.position.y = (u.f ? this.data.wr : this.data.wrR) + (comp ? comp[i] : 0); u.spin.rotation.x = (u.f ? spinF : spinR) * u.sd; u.hub.rotation.z = -(v.camber || 0) * (u.f ? .14 : .09) * u.sd * (u.sd < 0 ? -1 : 1) * (u.sd > 0 ? -1 : -1); });
  }
  lights(on, brake) { this.mLed.emissiveIntensity = on ? 7 : .35; this.mLedw.emissiveIntensity = on ? 3 : .08; this.mTail.emissiveIntensity = this.mTails.emissiveIntensity = brake ? 6 : on ? 1.6 : .22; for (const c of this.body.children) if (c.name === 'pop') c.visible = on; }
  dispose() { this.gone = 1; this.mEdge?.dispose(); this.mStripe?.dispose(); for (const m of [this.mPaint, this.mRim, this.mCal, this.mLed, this.mLedw, this.mTail, this.mTails, this.mPlate]) m.dispose(); }
}
