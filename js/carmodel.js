// Materialien, Felgen und fertig zusammengesetzte Autos
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { buildBody, Mesher } from './carbody.js';
import { ownBody, loadOwn, ownReady, ownNutzer, RIM_ORIG } from './ownbody.js';
import { anbau, grund, passform } from './anbau.js';
import { NEU, erlaubt } from './tuning.js';
import { bannerMat, dekoMat, plateTex, schildMat, flankeMat, discMat, fest } from './optik.js';
import { marken, markenMat, nabe } from './marken.js';
export { plateTex };

export const RIMS = ['Fünfstern', 'Kreuzspeiche', 'Sechsspeiche TE', 'Tiefbett', 'Doppelspeiche', 'Achtstern', 'Y-Speiche', 'Lochscheibe', 'Zehnspeiche', 'Turbofan', 'Cup-Fünfstern', 'Stahlfelge', 'Classic-Fünfspeiche', 'Sechsarm', 'Original', 'Sternspeiche', 'Dreifachspeiche', 'Vielspeiche', 'Radkappe', 'Breite Doppelspeiche', 'Doppelsteg', 'Achtloch', 'Dreispeiche', 'Turbinenrad', 'Klinge', 'Gitterrad', 'Zwölfspeiche', 'Schneeflocke', 'Aeroscheibe', 'Siebenstern', 'AMG-Schüssel', 'Bogenspeiche', 'Doppelspeiche schwarz'];
export const FINISH = ['Uni-Glanz', 'Metallic', 'Perleffekt', 'Matt', 'Chrom', 'Candy', 'Seidenmatt', 'Chamäleon', 'Gebürstetes Metall', 'Sichtcarbon', 'Glitzer', 'Patina', 'Perlmutt'];
export const VINYL = ['Keine', 'Rennstreifen', 'Seitenstreifen', 'Zweifarbig', 'Splitter-Camo', 'Pinselstrich', 'Verlauf', 'Halbton', 'Blitz', 'Startnummer', 'Haubenstreifen', 'Flammen', 'Tribal', 'Zielflagge', 'Retro-Schwung', 'Waben', 'Tiger', 'Flecktarn', 'Schuppen', 'Höhenlinien', 'Halb und halb', 'Pixel-Camo', 'Kirschblüten', 'Zacken'];

function tex(w, h, draw, rep) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); t.anisotropy = 8; if (rep) t.wrapS = t.wrapT = THREE.RepeatWrapping; return t;
}
// Reifen: u läuft um das Rad, v über Flanke, Lauffläche, Flanke
let reifT; const reifen = () => reifT ??= [['#1b1b1d', '#0a0a0b', '#161618'], ['#909090', '#000000', '#a8a8a8']].map(([a, b, f], k) => {
  const t = tex(128, 512, (g, w, h) => {
    g.fillStyle = f; g.fillRect(0, 0, w, h); const y0 = h * .333, y1 = h * .667, m = h / 2; g.fillStyle = a; g.fillRect(0, y0 - 30, w, y1 - y0 + 60); g.strokeStyle = g.fillStyle = b;
    for (const y of [m - 46, m - 16, m + 16, m + 46]) g.fillRect(0, y - 3, w, 6);
    g.lineWidth = 5; for (const o of [-64, 0, 64, 128]) for (const e of [-1, 1]) { g.beginPath(); g.moveTo(o, m + e * 20); g.lineTo(o + 34, m + e * 44); g.moveTo(o + 20, m + e * 52); g.lineTo(o + 40, m + e * 116); g.stroke(); }
    g.lineWidth = 2; g.globalAlpha = .6; for (let i = 0; i < 16; i++) for (const e of [-1, 1]) { g.beginPath(); g.moveTo(i * 8, m + e * 200); g.lineTo(i * 8, m + e * 216); g.stroke(); }
  }, 1); t.repeat.set(26, 1); if (!k) t.colorSpace = THREE.SRGBColorSpace; return t; });
// Bremsscheibe: Drehriefen und Lochbild
const scheibe = () => { const t = tex(128, 128, (g, w, h) => { g.fillStyle = '#a4a7ac'; g.fillRect(0, 0, w, h); for (let i = 0; i < 60; i++) { g.fillStyle = `rgba(${i % 2 ? '255,255,255' : '40,42,46'},.10)`; g.fillRect(0, i * h / 60, w, 1); } g.fillStyle = '#17181a'; for (let i = 0; i < 3; i++) { g.beginPath(); g.arc(20 + i * 40, h * (.68 + i * .035), 5, 0, 7); g.ellipse(20 + i * 40, h * (.69 + i * .035), 9, 1.7, 0, 0, 7); g.fill(); } }, 1); t.repeat.set(12, 1); t.colorSpace = THREE.SRGBColorSpace; return t; };
const tacho = () => tex(64, 64, g => { g.fillStyle = '#000'; g.fillRect(0, 0, 64, 64); g.strokeStyle = '#fff'; for (let i = 0; i < 11; i++) { const a = 2.4 + i * .45; g.lineWidth = 3; g.beginPath(); g.moveTo(32 + Math.cos(a) * 22, 32 + Math.sin(a) * 22); g.lineTo(32 + Math.cos(a) * 28, 32 + Math.sin(a) * 28); g.stroke(); } g.strokeStyle = '#f33'; g.beginPath(); g.moveTo(32, 32); g.lineTo(18, 46); g.stroke(); });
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
    svjglass: glowPatch(new THREE.MeshPhysicalMaterial({ color: 0x0a0e12, roughness: .12, metalness: 0, ior: 1.7, clearcoat: 1, clearcoatRoughness: .13, envMapIntensity: 1.1 }), '0.7'),
    x6glassT: seeThrough(glowPatch(new THREE.MeshPhysicalMaterial({ color: 0x05080a, roughness: .12, ior: 1.7, clearcoat: 1, clearcoatRoughness: .13, opacity: .72 }), '0.7')),
    macanrimside: S({ color: 0x34383d, roughness: .44, metalness: .65, side: THREE.DoubleSide }),
    macanchrome: S({ color: 0x9ca0a3, roughness: .35, metalness: .8, side: THREE.DoubleSide }),
    batchgrille: S({ color: 0x18191b, roughness: .82, metalness: .08, side: THREE.DoubleSide }),
    batchcarbonplain: S({ color: 0x202124, roughness: .52, metalness: .18, side: THREE.DoubleSide }),
    batchlamp: S({ color: 0xc4cad0, roughness: .34, metalness: .65, side: THREE.DoubleSide }),
    batchtaildetail: S({ color: 0x480709, roughness: .36, metalness: .1, side: THREE.DoubleSide }),
    batchdisc: S({ color: 0x85858a, roughness: .48, metalness: .55, side: THREE.DoubleSide }),
    batchhub: S({ color: 0x292a2d, roughness: .42, metalness: .45, side: THREE.DoubleSide }),
    batchtire: S({ color: 0x252527, roughness: .89, metalness: 0, side: THREE.DoubleSide }),
    batchgold: S({ color: 0xc5a13c, roughness: .42, metalness: .65, side: THREE.DoubleSide }),
    batchred: S({ color: 0xb21820, roughness: .4, metalness: .24, side: THREE.DoubleSide }),
    batchbadge: S({ color: 0xc6c9cd, roughness: .35, metalness: .5, side: THREE.DoubleSide }),
    x6grille: S({ color: 0x202126, roughness: .68, metalness: .14, side: THREE.DoubleSide }), x6taildetail: S({ color: 0x41080b, roughness: .32, metalness: .12, side: THREE.DoubleSide }), x6lampc: S({ color: 0xc3c8d0, roughness: .33, metalness: .65, side: THREE.DoubleSide }),
    x6ruby: seeThrough(glowPatch(new THREE.MeshPhysicalMaterial({ color: 0x4c0609, roughness: .15, clearcoat: 1, clearcoatRoughness: .12, opacity: .36 }), '0.7')),
    glassT: seeThrough(glowPatch(new THREE.MeshPhysicalMaterial({ color: 0x05080a, roughness: .03, ior: 1.7, clearcoat: 1, clearcoatRoughness: .02, opacity: .62, ...off, polygonOffsetFactor: -2 }), '1.')),
    clear: seeThrough(glowPatch(new THREE.MeshPhysicalMaterial({ color: 0x0b0d10, roughness: .04, ior: 1.5, clearcoat: .6, clearcoatRoughness: .03, opacity: .1, ...off, polygonOffsetFactor: -3 }), '1.')),
    lampc: S({ color: 0xc9ced6, roughness: .22, metalness: .9, side: THREE.DoubleSide }), lampd: S({ color: 0x0d0e10, roughness: .3, metalness: .3, side: THREE.DoubleSide }), lampr: S({ color: 0x520509, roughness: .2, metalness: .1, side: THREE.DoubleSide }), silver: S({ color: 0x9ba0a6, roughness: .35, metalness: .7, ...off }),
    inner: S({ color: 0x131315, roughness: .85 }), anzeige: S({ color: 0x0a0a0c, roughness: .3, emissive: 0xbfd4ff, emissiveMap: tacho(), emissiveIntensity: .8 }), schirm: S({ color: 0x06080b, roughness: .1, emissive: 0x16324a, emissiveIntensity: .7 }), seat: S({ color: 0x1c1c1f, roughness: .8 }),
    chrome: glowPatch(S({ color: 0xdfe3e8, roughness: .1, metalness: 1 }), '1.'), carbon: S({ map: carbon, roughness: .32, metalness: .2 }), grille: S({ map: grille, roughness: .55, metalness: .3, ...off }),
    lens: S({ map: lens, roughness: .12, metalness: .75, ...off }), lensw: S({ map: lens, roughness: .2, metalness: .15, ...off }), lensd: S({ color: 0x15181c, roughness: .08, metalness: .5, ...off }),
    amber: S({ color: 0xc65a08, roughness: .2, emissive: 0x7a2c00, emissiveIntensity: .35, ...off }), roof: S({ color: 0x101012, roughness: .95 }),
    tyre: S({ color: 0xffffff, map: reifen()[0], bumpMap: reifen()[1], bumpScale: 2.2, roughness: .86 }), disc: S({ color: 0xffffff, map: scheibe(), roughness: .32, metalness: .92, side: THREE.DoubleSide }), bett: S({ color: 0x34373c, roughness: .38, metalness: .8, side: THREE.DoubleSide }),
    // zusätzliche Materialien der fertig modellierten Autos
    piano: glowPatch(S({ color: 0x141618, roughness: .2, metalness: .3 }), '1.'), satin: S({ color: 0x1a1c1f, roughness: .42, metalness: .25 }), titan: glowPatch(S({ color: 0x555a60, roughness: .24, metalness: .85 }), '1.'), alu: glowPatch(S({ color: 0xc6cbd0, roughness: .22, metalness: .92 }), '1.'),
    garnet: S({ color: 0x4a0716, roughness: .22, metalness: .3 }), refl: S({ color: 0xb50516, roughness: .2, metalness: .25 }), ruby: seeThrough(glowPatch(new THREE.MeshPhysicalMaterial({ color: 0x5c0208, roughness: .12, clearcoat: 1, clearcoatRoughness: .05, opacity: .34 }), '1.')), cover: seeThrough(glowPatch(new THREE.MeshPhysicalMaterial({ color: 0x1a2028, roughness: .06, clearcoat: .7, clearcoatRoughness: .05, opacity: .16 }), '1.')),
  };
  shared.trim.side = THREE.DoubleSide; shared.carbon.side = THREE.DoubleSide; shared.chrome.side = THREE.DoubleSide;
  return shared;
}
export function paintMat(clean = false, textured = false) {
  const m = new THREE.MeshPhysicalMaterial({ color: 0xffffff, roughness: .4, metalness: .3, clearcoat: 1, clearcoatRoughness: .03, side: THREE.DoubleSide });
  m.userData.key = textured ? 'paint-atlas' : clean ? 'paint-clean' : 'paint';
  const u = m.userData.u = { cA: { value: new THREE.Color() }, cB: { value: new THREE.Color() }, cC: { value: new THREE.Color() }, uRoofM: { value: 1 }, uFin: { value: 1 }, uVin: { value: 0 }, uDirt: { value: 0 }, uRoof: { value: 0 } };
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, u);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vO; varying vec3 vON;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvO=position; vON=normal;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
 uniform vec3 cA,cB,cC; uniform float uFin,uDirt,uRoof,uRoofM; uniform int uVin; varying vec3 vO; varying vec3 vON;
 float h1(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5);} float h3(vec3 p){return fract(sin(dot(p,vec3(127.1,311.7,74.7)))*43758.5);}
 float ns(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h1(i),h1(i+vec2(1,0)),f.x),mix(h1(i+vec2(0,1)),h1(i+vec2(1,1)),f.x),f.y);}
 float aa(float d){float w=max(fwidth(d),1e-4);return clamp(.5-d/w,0.,1.);}
 float seg(vec2 p,vec2 a,vec2 b){vec2 q=p-a,r=b-a;return length(q-r*clamp(dot(q,r)/dot(r,r),0.,1.));}
 float gC=0.;                                       // Anteil der Akzentfarbe, wird von vinyl() mitgesetzt
 float weave(vec3 p,vec3 n,float dd){ n=abs(n); vec2 q=(n.y>max(n.x,n.z)?p.xz:n.x>n.z?p.zy:p.xy)*150.; float c=mod(floor(q.x)+floor(q.y),4.)<2.?1.:0.; float s=mod(floor(q.x)+floor(q.y),4.)<2.?fract(q.x):fract(q.y); return mix(.5,c*.75+.25*s,smoothstep(9.,2.5,dd)); }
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
  float q1=mix(p.y*1.6,abs(p.x)*1.15,up);             // quer zur Fahrtrichtung, auf Seite und Haube brauchbar
  if(uVin==11){ float w=p.z+.10*sin(q1*9.+p.z*5.); float t=abs(sin(q1*8.5+sin(p.z*4.)*.5)); float e=1.95-1.35*pow(t,.55)-.35*ns(vec2(q1*5.,3.)); float d=e-w; gC=aa(d+.0)*(1.-aa(d+.085)); return aa(d+.085);}
  if(uVin==12){ float b=.52+.10*sin(p.z*2.4); float s=fract(p.z*1.7+(p.y-b)*2.2*sign(p.y-b)); float w=.018+.085*s*s; float d=abs(p.y-b-.05*sin(p.z*6.))-w; float d2=abs(abs(p.x)-.36-.08*sin(p.z*4.))-.012-.07*fract(p.z*1.9); return mix(sd*step(abs(vON.z),.72)*aa(d)*step(-1.9,p.z),aa(d2)*step(.7,p.z),up);}
  if(uVin==13){ vec2 g=vec2(p.z,up>.5?p.x:p.y)/.115; float c=mod(floor(g.x)+floor(g.y),2.); float r=h1(floor(g)); return c*step(r*.9,smoothstep(.75,-1.1,p.z));}
  if(uVin==14){ float y=mix(p.y-.40-.13*smoothstep(1.3,-1.6,p.z)-.05*sin(p.z*1.6),abs(p.x)-.12,up); float a=aa(abs(y)-.032),b=aa(abs(y-.085)-.032),c=aa(abs(y-.17)-.032); gC=b; return max(a,c);}
  if(uVin==15){ vec2 q=vec2(p.z,up>.5?p.x:p.y)*9.; const vec2 s=vec2(1.,1.732); vec4 h=floor(vec4(q,q-vec2(.5,.866))/s.xyxy)+.5; vec4 r=vec4(q-h.xy*s,q-(h.zw+.5)*s); vec2 o=dot(r.xy,r.xy)<dot(r.zw,r.zw)?r.xy:r.zw; o=abs(o); float d=max(dot(o,s*.5),o.x); float k=.5*smoothstep(1.5,-1.9,p.z); return aa((d-k*.98)*.11)*step(.02,k);}
  if(uVin==16){ float n=ns(vec2(p.z*2.2,q1*3.))*2.6+ns(vec2(p.z*6.,q1*7.))*.7; float v=sin(p.z*17.+n*3.2+q1*3.); float w=mix(.25,.75,ns(vec2(p.z*1.4+4.,q1*2.))); return aa((w-v)*.06);}
  if(uVin==17){ vec2 q=vec2(p.z+p.x*.4,p.y+p.x*.7); float n=ns(q*4.6)*.7+ns(q*11.)*.3,m=ns(q*4.1+9.)*.7+ns(q*10.+5.)*.3; gC=aa((.60-m)*.1); return aa((.56-n)*.1)*(1.-gC);}
  if(uVin==18){ vec2 q=vec2(p.z,up>.5?p.x:p.y)*vec2(8.,10.); float d=9.; for(int i=0;i<2;i++){ float r=floor(q.y)+float(i); vec2 c=vec2(floor(q.x+.5*mod(r,2.))+.5-.5*mod(r,2.),r); d=abs(length((q-c)*vec2(1.,.72))-.62); if(length((q-c)*vec2(1.,.72))<.7) break; } return aa((d-.05)*.1);}
  if(uVin==19){ float n=ns(vec2(p.z*1.3+p.x*.5,p.y*2.+p.x*1.3))+.25*ns(vec2(p.z*3.,p.y*4.+p.x*2.)); return aa((abs(fract(n*9.)-.5)-.07)*.05);}
  if(uVin==20) return aa(-p.x);
  if(uVin==21){ vec2 q=vec2(p.z+p.x*.3,p.y+p.x*.6); float n=ns(floor(q*22.)/22.*5.)*.75+h1(floor(q*22.))*.25,m=ns(floor(q*22.)/22.*4.3+7.)*.75+h1(floor(q*22.)+3.)*.25; gC=step(.62,m); return step(.52,n)*(1.-gC);}
  if(uVin==22){ vec2 q=vec2(p.z,up>.5?p.x:p.y)*5.2,g=floor(q); float o=0.; for(int i=0;i<4;i++){ vec2 c=g+vec2(i&1,i>>1)-.5+step(.5,fract(q))*1.-.0; vec2 id=c; float r=h1(id); if(r>.25+.5*smoothstep(-2.,1.6,p.z)){ vec2 d=q-id-(vec2(h1(id+3.),h1(id+5.))-.5)*.5-.5; float a=atan(d.y,d.x)+r*6.; float R=.27*(.55+r*.6)*(.62+.38*abs(cos(a*2.5))); float l=length(d); o=max(o,aa((l-R)*.19)); gC=max(gC,aa((l-.07*r)*.19)); } } return o*(1.-gC);}
  if(uVin==23){ float z=abs(fract(p.z*2.6)-.5)*2.; float e=mix(.36+.16*z,.0,up); float y=p.y; gC=sd*aa(abs(y-e-.035)-.018); return sd*aa(y-e);}
  return 0.; }`)
      .replace('#include <color_fragment>', `#include <color_fragment>
 float vm=clamp(vinyl(),0.,1.); gC=clamp(gC,0.,1.); vec3 base=mix(mix(cA,cB,vm),cC,gC); vm=max(vm,gC); float ddv=length(vViewPosition);
 if(uRoof>.5&&vO.y>uRoof&&vm<.5) base=uRoofM<1.5?cB:uRoofM<2.5?vec3(.006+.05*weave(vO,vON,ddv)):vec3(.006);
 float ao=smoothstep(.1,.5,vO.y)*.35+.65; float dd=length(vViewPosition);
 vec3 fc=floor(vO*900.); float fl=h3(fc)*smoothstep(7.,2.,dd);
 diffuseColor.rgb=base*ao${textured ? "*min(vec3(1.),diffuseColor.rgb*3.2)" : ""};`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=roughness; float dirt=uDirt*smoothstep(.75,.2,vO.y)*ns(vO.zy*9.+vO.x*4.); diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.13,.11,.09),dirt*.8);\n if(uFin>10.5&&uFin<11.5){ vec2 rq=vec2(vO.z*1.7+vO.x*.9,vO.y*2.3-vO.x*1.1); float rn=ns(rq*2.2)*.55+ns(rq*7.)*.28+ns(rq*23.)*.17; float ru=smoothstep(.47,.62,rn+.10*smoothstep(.7,.25,vO.y)); vec3 rc=mix(vec3(.20,.062,.02),vec3(.36,.15,.05),ns(rq*31.)); diffuseColor.rgb=mix(diffuseColor.rgb*(.8+.3*rn),rc,ru); roughnessFactor=mix(roughnessFactor,.95,ru); dirt=max(dirt,ru); }')
      .replace('#include <metalnessmap_fragment>', 'float metalnessFactor=metalness*(1.-dirt);')
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
 float nv=clamp(dot(normal,normalize(vViewPosition)),0.,1.);
 if(uFin>.5&&uFin<2.5||uFin>4.5&&uFin<5.5){ normal=normalize(normal+(vec3(h3(fc+1.),h3(fc+2.),h3(fc+3.))-.5)*${clean ? '.025' : '.15'}*smoothstep(5.,1.5,dd)); diffuseColor.rgb*=.93+.25*fl; }
 if(uFin>1.5&&uFin<2.5) diffuseColor.rgb=mix(diffuseColor.rgb,cB*1.1,pow(1.-nv,1.6)*.8*(1.-vm));
 if(uFin>4.5&&uFin<5.5) diffuseColor.rgb*=mix(vec3(.25),vec3(1.5),pow(nv,1.5));
 if(uFin>6.5&&uFin<7.5){ float s=smoothstep(.95,.35,nv); diffuseColor.rgb=mix(diffuseColor.rgb,mix(mix(cB,cC,smoothstep(.45,1.,s)),vec3(.5)+.5*cos(6.283*(s*.8+vec3(.0,.33,.67))),.22),s*(1.-vm)); }
 if(uFin>7.5&&uFin<8.5){ float br=h1(vec2(floor(vO.y*520.+vO.x*260.),floor(vO.z*2.5)))*.6+h1(vec2(floor(vO.y*170.+vO.x*90.),floor(vO.z*1.2)))*.4, k=smoothstep(9.,2.,dd); diffuseColor.rgb*=mix(.9,.62+.6*br,k); normal=normalize(normal+vec3(0.,(br-.5)*.16*k,0.)); }
 if(uFin>8.5&&uFin<9.5) diffuseColor.rgb=mix(vec3(.006)+cA*.02+(vec3(.045)+cA*.08)*weave(vO,vON,dd),base*ao,vm);
 if(uFin>9.5&&uFin<10.5){ vec3 g=floor(vO*230.); float r=h3(g),k=smoothstep(12.,3.,dd); diffuseColor.rgb*=.8+k*(step(.8,r)*1.6+step(.95,r)*3.); normal=normalize(normal+(vec3(h3(g+1.),h3(g+2.),h3(g+3.))-.5)*.75*step(.6,r)*k); }
 if(uFin>11.5) diffuseColor.rgb=mix(diffuseColor.rgb,(vec3(.5)+.5*cos(6.283*(nv*1.1+vO.z*.12+vO.y*.25+vec3(0.,.33,.67))))*(.35+.65*max(base.r,max(base.g,base.b))),.5*(1.-vm*.6));`);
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
  const u = m.userData.u, f = t.finish | 0; u.cA.value.set(t.color); u.cB.value.set(t.color2 ?? 0x111111); u.uFin.value = f; u.uVin.value = t.vinyl | 0; u.uRoof.value = t.roof2 || 0; u.uRoofM.value = t.roofM || 1; u.cC.value.set(t.color3 ?? 0xe8331c); u.uDirt.value = t.dirt || 0;
  m.metalness = [0, .55, .45, .1, 1, .8, .3, .6, 1, .2, .6, .1, .35][f]; m.roughness = [.45, .36, .34, .62, .06, .3, .42, .3, .34, .4, .34, .62, .28][f]; m.clearcoat = f === 3 || f === 6 || f === 8 || f === 11 ? 0 : 1; m.envMapIntensity = f === 4 ? 1.3 : 1;
}

// ---- Räder ----
const rimCache = {}, lerp = (a, b, t) => a + (b - a) * t;
const tief = t => t === 3 ? .02 : t === 1 || t === 25 ? .12 : .2;                      // wie weit die Speichen innen liegen
function rimGeo(type, q, r = .735) {
  const k = type + '_' + q + '_' + r.toFixed(3); if (rimCache[k]) return rimCache[k];
  const M = new Mesher(), seg = q ? 40 : 16, X = new THREE.Matrix4().makeRotationZ(-Math.PI / 2);   // Achse zeigt nach +x (außen)
  const lathe = (mat, pts, sg = seg) => M.geo(mat, new THREE.LatheGeometry(pts.map(p => new THREE.Vector2(p[0], p[1])), sg), X);
  // Radius 1 = Reifenaußen, Breite -0.33..0.33
  lathe('tyre', [[r - .012, -.30], [r + .01, -.335], [lerp(r, 1, .3), -.352], [lerp(r, 1, .62), -.355], [.955, -.338], [.982, -.305], [.995, -.25], [1, -.13], [1, .13], [.995, .25], [.982, .305], [.955, .338], [lerp(r, 1, .62), .355], [lerp(r, 1, .3), .352], [r + .01, .335], [r - .012, .30]]);
  if (q) for (const [y, w] of [[lerp(r, 1, .16), .347], [lerp(r, 1, .7), .357]]) lathe('tyre', [[y - .006, w - .006], [y, w + .004], [y + .006, w - .006]]);      // Zierringe auf der Flanke
  const deep = tief(type);
  const two = type === 15 || type === 16 || type === 20;                          // zweifarbig: poliertes Gesicht, dunkles Bett und dunkle Flanken
  if (two) { lathe('bett', [[r - .02, -.31], [r - .06, -.28], [r - .09, 0], [r - .085, deep], [r - .03, .29]]); lathe('rim', [[r - .05, .27], [r - .045, .3], [r - .01, .335], [r + .02, .345], [r + .024, .32]]); }
  else { lathe('bett', [[r - .02, -.31], [r - .06, -.28], [r - .085, 0], [r - .075, deep - .02], [r - .058, deep + .04]]); lathe('rim', [[r - .062, deep + .02], [r - .05, .262], [r - .036, .285], [r - .03, .315], [r - .012, .336], [r + .008, .338], [r + .014, .325], [r + .012, .3]].reverse()); }
  // Strebe von (Winkel, Radius, Höhe) nach (Winkel, Radius, Höhe)
  const bar = (a0, R0, z0, a1, R1, z1, w0, w1, t = .07, mat = 'rim') => { const A = [Math.sin(a0) * R0, Math.cos(a0) * R0], B = [Math.sin(a1) * R1, Math.cos(a1) * R1], l = Math.hypot(B[0] - A[0], B[1] - A[1]), n = [-(B[1] - A[1]) / l, (B[0] - A[0]) / l], F = [], S = [[], []]; for (let j = 0; j <= 2; j++) { const f = j / 2, x = lerp(A[0], B[0], f), y = lerp(A[1], B[1], f), w = lerp(w0, w1, f) / 2, z = lerp(z0, z1, f), P = (k, zz) => [zz, x + n[0] * w * k, y + n[1] * w * k]; F.push([P(-.8, z), P(.8, z)]); S[0].push([P(-1.25, z - t), P(-.8, z)]); S[1].push([P(.8, z), P(1.25, z - t)]); } M.grid(mat, F, [1, 0, 0], false); if (q) for (const e of [0, 1]) M.grid('titan', S[e], () => [0, n[0] * (e ? 1 : -1), n[1] * (e ? 1 : -1)], false); };
  if (type === 15) { const h = deep + .07, z = .3, k = Math.PI / 10, m = r * .52; for (let i = 0; i < 10; i++) { const a = i * 2 * k, e = i % 2 ? -1 : 1; bar(a, m, h, a + k * .93, r - .015, z, .034, .02); bar(a, m, h, a - k * .93, r - .015, z, .034, .02); bar(a + e * k * .55, .13, h + .01, a, m + .012, h, .062, .046); if (e > 0) bar(a - k, .12, h + .008, a - k * .12, m - .03, h - .002, .05, .036); else bar(a + k, .12, h + .008, a + k * .12, m - .03, h - .002, .05, .036); } }
  if (type === 16) { const h = deep + .075, z = .295; for (let i = 0; i < 5; i++) { const a = i / 5 * 6.28318; for (const u of [-1, 0, 1]) bar(a + u * .42, .15, h, a + u * .24, r - .02, z - (u ? 0 : .02), u ? .085 : .06, u ? .1 : .07, .09); } }
  const face = (mat, pts, sg) => lathe(mat, [...pts].reverse(), sg);   // von außen nach innen, damit die Sichtseite nach außen zeigt
  const spoke = (n, w0, w1, t, cv = .1, o = {}) => { const ns = q ? 8 : 2; for (let i = 0; i < n; i++) for (const tw of o.twin ? [-1, 1] : [0]) { const a = i / n * 6.28318, P = [], h = deep - .01; for (let j = 0; j <= ns; j++) { const f = j / ns, R = .1 + (r - .175) * f, w = (w0 + (w1 - w0) * f) / 2, cx = tw * ((o.twin || 0) * f ** .7) + (o.lean || 0) * f, z = h + .06 + cv * (f * f) - (o.dish || 0) * Math.sin(f * 3.14); const c = (y, zz) => { const A = Math.atan2(y, R), q = Math.hypot(y, R); return [zz, Math.sin(a + A) * q, Math.cos(a + A) * q]; }; { const fl = 1 + .32 * Math.max(0, (f - .8) / .2) ** 2, v = w * fl, e = Math.min(.022, v * .45); P.push([c(cx - v * 1.06, z - t * 1.5), c(cx - v, z - e), c(cx - v + e * .35, z - e * .3), c(cx - v + e, z), c(cx + v - e, z), c(cx + v - e * .35, z - e * .3), c(cx + v, z - e), c(cx + v * 1.06, z - t * 1.5)]); } } M.grid('rim', P, [1, 0, 0], false); } };
  if (type === 0) spoke(5, .2, .17, .1, .06); if (type === 1) { spoke(16, .028, .022, .05, .03, { lean: .13 }); spoke(16, .028, .022, .05, .03, { lean: -.13 }); }
  if (type === 2) spoke(6, .13, .11, .1, .05, { dish: .05 }); if (type === 3) spoke(5, .16, .12, .06, -.02); if (type === 4) spoke(5, .07, .055, .08, .08, { twin: .1 });
  if (type === 5) spoke(8, .1, .085, .08, .05); if (type === 6) { spoke(7, .09, .05, .08, .06, { twin: .09 }); } if (type === 7) { face('rim', [[.1, deep + .08], [.3, deep + .1], [.42, deep + .04], [r - .08, deep + .05]]); for (let i = 0; i < 12; i++) { const a = i / 12 * 6.283; M.geo('seam', new THREE.CircleGeometry(.048, 10), new THREE.Matrix4().makeRotationY(Math.PI / 2).setPosition(deep + .068, Math.sin(a) * .5, Math.cos(a) * .5)); } }
  if (type === 10) spoke(5, .3, .2, .1, .03, { dish: .02 }); if (type === 12) { spoke(5, .1, .17, .09, .02, { dish: .03 }); } if (type === 13) spoke(6, .17, .2, .09, .03);
  if (type === 11) { face('rim', [[.1, deep + .05], [.2, deep + .07], [.34, deep + .02], [r * .72, deep - .01], [r - .07, deep + .06]]); for (let i = 0; i < 10; i++) { const a = i / 10 * 6.283; M.geo('seam', new THREE.CircleGeometry(.036, 10), new THREE.Matrix4().makeRotationY(Math.PI / 2).setPosition(deep + .03, Math.sin(a) * r * .74, Math.cos(a) * r * .74)); } face('chrome', [[0, deep + .16], [.08, deep + .15], [.13, deep + .1], [.14, deep + .05]], 20); }
  if (type === 8) spoke(10, .07, .06, .08, .07); if (type === 9) { face('rim', [[.1, deep + .1], [.45, deep + .085], [r - .06, deep + .06]]); spoke(12, .03, .02, .03, .02, { dish: -.04 }); face('seam', [[.555, deep + .083], [.6, deep + .08]]); }
  if (type > 16) face('rim', [[0, deep + .118], [.07, deep + .115], [.09, deep + .1], [.2, deep + .075], [.23, deep + .02]], 28);
  if (type === 20) { const h = deep + .075, z = .295; for (let i = 0; i < 5; i++) { const a = i / 5 * 6.28318; for (const u of [-1, 1]) bar(a + u * .4, .17, h, a + u * .17, r - .015, z, .075, .062, .08); } }
  if (type === 21) { face('rim', [[.2, deep + .07], [.36, deep + .085], [r - .06, deep + .08], [r - .03, deep + .09], [r + .004, deep + .1]]); for (let i = 0; i < 8; i++) { const a = (i + .5) / 8 * 6.283; M.geo('seam', new THREE.CircleGeometry(.074, 14).scale(.8, 1.2, 1), new THREE.Matrix4().makeRotationX(-a).multiply(new THREE.Matrix4().makeRotationY(Math.PI / 2)).setPosition(deep + .094, Math.cos(a) * r * .74, Math.sin(a) * r * .74)); } }
  if (type === 22) spoke(3, .36, .22, .1, .05); if (type === 23) spoke(14, .1, .075, .08, .05, { lean: .2 }); if (type === 24) spoke(5, .28, .08, .1, .07, { lean: .13, dish: .03 }); if (type === 26) spoke(12, .045, .08, .08, .06); if (type === 29) spoke(7, .17, .1, .1, .06);
  if (type === 25) { spoke(10, .042, .036, .07, .05, { lean: .19 }); spoke(10, .042, .036, .07, .05, { lean: -.19 }); }
  if (type === 27) { const h = deep + .08, z = .295, m = r * .55; for (let i = 0; i < 6; i++) { const a = i / 6 * 6.28318; bar(a, .14, h, a, r - .02, z, .075, .05, .08); for (const e of [-1, 1]) bar(a, m * .82, h, a + e * .33, r - .02, z, .05, .045, .08); } }
  if (type === 28) { face('rim', [[.2, deep + .09], [.3, deep + .1], [r - .1, deep + .095], [r - .03, deep + .085]]); for (let i = 0; i < 5; i++) for (const e of [-1, 0, 1]) { const a = i / 5 * 6.283 + e * .13; M.geo('seam', new THREE.PlaneGeometry(.028, r * .42), new THREE.Matrix4().makeRotationX(-a).multiply(new THREE.Matrix4().makeRotationY(Math.PI / 2)).setPosition(deep + .1 - .003, Math.cos(a) * r * .62, Math.sin(a) * r * .62)); } }
  if (type === 30) {      // dreiteilig: dunkle Schüssel mit fünf Löchern, Schraubenkranz, poliertes Tiefbett
    const m = r * .68, k = deep + .06; face('chrome', [[m, k - .03], [m + .03, k - .01], [r - .05, .26], [r - .03, .31], [r + .004, .325]]); face('rim', [[.2, k + .04], [.34, k + .035], [m - .02, k + .02], [m + .015, k - .012]]);
    if (q) for (let i = 0; i < 6; i++) { const a = (i + .5) / 6 * 6.283, c = Math.cos(a), n = Math.sin(a); M.geo('chrom2', new THREE.TorusGeometry(.078, .007, 5, 20), new THREE.Matrix4().makeRotationY(Math.PI / 2).setPosition(k + .03, c * m * .84, n * m * .84)); M.geo('seam', new THREE.CircleGeometry(.078, 20), new THREE.Matrix4().makeRotationY(Math.PI / 2).setPosition(k + .034, c * m * .84, n * m * .84)); }
    if (q) for (let i = 0; i < 24; i++) { const a = i / 24 * 6.283; M.geo('chrome', new THREE.CylinderGeometry(.009, .009, .03, 6), new THREE.Matrix4().makeRotationZ(Math.PI / 2).setPosition(k + .005, Math.cos(a) * (m + .03), Math.sin(a) * (m + .03))); }
  }
  if (type === 32) { const h = deep + .10; face('piano', [[.1, deep + .05], [.4, deep + .055], [r - .05, deep + .06], [r - .02, deep + .09]]); face('piano', [[r - .066, deep + .03], [r - .054, .27], [r - .04, .293], [r - .032, .32], [r - .012, .341], [r + .012, .343], [r + .018, .328]]); face('piano', [[.13, h + .006], [.2, h - .02]]); for (let i = 0; i < 10; i++) { const p = (i >> 1) / 5 * 6.28318, e = i & 1 ? 1 : -1; bar(p + e * .30, .13, h - .02, p + e * .315, r - .012, h + .012, .036, .042, .03); if (e > 0) bar(p, .15, h - .04, p, r - .03, h - .02, .05, .17, .03, 'piano'); } }
  if (type === 31) { const h = deep + .09; face('satin', [[.1, deep + .06], [.4, deep + .065], [r - .03, deep + .075], [r + .004, deep + .1]]); for (let i = 0; i < 6; i++) { const a = i / 6 * 6.28318; let R0 = .15; for (const e of [-1, 1]) for (let j = 0; j < 7; j++) { const f0 = j / 7, f1 = (j + 1.15) / 7, w = f => a + .5 * f * f + e * (.09 + .17 * f), R = f => lerp(.17, r - .02, f); bar(w(f0), R(f0), h, w(f1), R(f1), h + .012, (.03 + .012 * f0), (.03 + .012 * f1), .012); } } }
  if (type === 17) spoke(20, .05, .042, .09, .05, { dish: .015 });
  if (type === 18) { face('satin', [[.1, deep + .02], [r - .05, deep + .02]]); face('rim', [[.1, deep + .1], [.2, deep + .095], [.24, deep + .05]]); spoke(25, .03, .1, .05, .03); }
  if (type === 19) spoke(5, .115, .095, .1, .05, { twin: .125 });
  face('rim', [[0, deep + .11], [.05, deep + .11], [.06, deep + .1], [.14, deep + .07], [.15, deep - .03]], 20); face('seam', [[0, deep + .113], [.042, deep + .113]], 14);
  if (q) for (let i = 0; i < 5; i++) { const a = (i + .5) / 5 * 6.283; M.geo('chrome', new THREE.CylinderGeometry(.016, .016, .03, 6), new THREE.Matrix4().makeRotationZ(Math.PI / 2).setPosition(deep + .085, Math.sin(a) * .1, Math.cos(a) * .1)); }
  if (q) { const d = deep - .13, u = Math.min(.57, r - .13); lathe('disc', [[.2, d + .018], [u, d + .018], [u + .003, d + .012], [u + .003, d - .03], [u, d - .036], [.2, d - .036]].reverse(), 40); lathe('bett', [[.06, d + .075], [.17, d + .07], [.19, d + .055], [.2, d + .01]].reverse(), 28); lathe('satin', [[u - .06, d - .045], [u + .01, d - .05], [u + .02, d - .16], [.2, d - .16]], 24); }
  return rimCache[k] = M.build(40);
}
// Kleinteile am Rad, ein Satz je Felgenmaß: Reifenflanke, Felgenhorn, Leuchtring, Muttern
const teilG = {}, radTeil = (k, r, d = .2) => teilG[[k, r.toFixed(3), d]] ??= (() => {
  const L = (p, sg = 44) => new THREE.LatheGeometry(p.map(a => new THREE.Vector2(...a)), sg).rotateZ(-Math.PI / 2);
  if (k === 'flanke') return L([[lerp(r, 1, .2), .337], [lerp(r, 1, .45), .3535], [lerp(r, 1, .84), .3345]]);
  if (k === 'horn') return L([[r - .05, .27], [r - .042, .3], [r - .01, .3225], [r + .016, .322], [r + .018, .3]]);
  if (k === 'ring') return new THREE.TorusGeometry(r - .055, .02, 6, 44).rotateY(Math.PI / 2).translate(.285, 0, 0);
  if (k === 'zentral') return mergeGeometries([new THREE.CylinderGeometry(.062, .075, .1, 6), new THREE.CylinderGeometry(.092, .1, .04, 24).translate(0, -.04, 0)]).rotateZ(-Math.PI / 2).translate(d + .16, 0, 0);
  return mergeGeometries(Array.from({ length: 5 }, (_, i) => { const a = (i + .5) / 5 * 6.283; return new THREE.CylinderGeometry(.006, .017, .2, 8).rotateZ(-Math.PI / 2).translate(d + .18, Math.sin(a) * .1, Math.cos(a) * .1); }));
})();
// Bremssattel: Festsattel mit zwei Hälften, Brücke und Schrauben, sitzt über der Scheibe
const calG = {}, caliper = (r, deep) => calG[r.toFixed(3) + deep] ??= (() => {
  const M = new Mesher(), d = deep - .13, u = Math.min(.57, r - .13), seg = (r0, r1, x0, x1, a0, a1, e) => { const P = [], n = 10; for (let i = 0; i <= n; i++) { const f = i / n, a = a0 + (a1 - a0) * f, k = 1 - .35 * Math.abs(2 * f - 1) ** 6, R0 = r0 + (1 - k) * .04, R1 = r1 - (1 - k) * .05, pt = (x, q) => [x, Math.sin(a) * q, Math.cos(a) * q]; P.push([pt(x0, R0), pt(x1 - e, R0), pt(x1, R0 + e), pt(x1, R1 - e), pt(x1 - e, R1), pt(x0, R1), pt(x0, R0)]); } M.grid('c', P, A => [A[0] - (x0 + x1) / 2, (Math.hypot(A[1], A[2]) - (r0 + r1) / 2) * A[1], (Math.hypot(A[1], A[2]) - (r0 + r1) / 2) * A[2]], false); for (const z of [P[0], P[n]]) { const m = [0, 1, 2].map(k => z.reduce((s, v) => s + v[k] / z.length, 0)); M.grid('c', [z, z.map(() => m)], () => z === P[0] ? [0, Math.cos(a0) * -1, Math.sin(a0)] : [0, Math.cos(a1), -Math.sin(a1)], false); } };
  seg(u - .16, u + .035, d + .03, d + .115, -.5, .5, .018); seg(u - .16, u + .035, d - .13, d - .045, -.5, .5, .018); seg(u + .008, u + .045, d - .12, d + .1, -.42, -.12, .006); seg(u + .008, u + .045, d - .12, d + .1, .12, .42, .006);
  for (const a of [-.32, 0, .32]) M.geo('c', new THREE.CylinderGeometry(.03, .034, .02, 12).rotateZ(-Math.PI / 2), new THREE.Matrix4().setPosition(d + .122, Math.sin(a) * (u - .062), Math.cos(a) * (u - .062)));
  return M.build(35).c;
})();

const bodyCache = new Map();
function bodyFor(spec, tune, q) {
  const v = tune.vis || {}, key = q ? [spec.id, v.kit, v.spoiler, v.lip, v.skirt, v.diff, v.hood, v.exhaust, v.mirror, v.brow, v.ohneAnt, q].join() : spec.id + '_lo';
  if (!bodyCache.has(key)) { if (bodyCache.size > 46) { const [k, b] = bodyCache.entries().next().value; bodyCache.delete(k); } bodyCache.set(key, buildBody(spec, q ? v : {}, q)); }
  return bodyCache.get(key);
}
let tailT; const tailTex = () => { if (!tailT) { tailT = tex(64, 64, g => { g.fillStyle = '#7d7d7d'; g.fillRect(0, 0, 64, 64); const r = g.createLinearGradient(0, 0, 0, 64); r.addColorStop(0, '#fff'); r.addColorStop(.5, '#bbb'); r.addColorStop(1, '#777'); g.fillStyle = r; g.fillRect(3, 5, 58, 54); }, 1); tailT.repeat.set(16, 22); tailT.colorSpace = THREE.SRGBColorSpace; } return tailT; };
let shadowT; const blobTex = () => shadowT ??= tex(128, 128, g => { const i = g.createImageData(128, 128); for (let y = 0; y < 128; y++) for (let x = 0; x < 128; x++) { const u = Math.max(0, Math.abs(x - 63.5) / 63.5 - .55) / .45, v = Math.max(0, Math.abs(y - 63.5) / 63.5 - .72) / .28, d = Math.min(1, Math.hypot(u, v)); i.data[(y * 128 + x) * 4 + 3] = 255 * (1 - d) ** 1.6 * .82; } g.putImageData(i, 0, 0); });

export const stockVis = c => ({ color: c.col, color2: c.col2 ?? (c.stripe ? 0xf2f2f2 : 0x111215), finish: c.finish ?? 1, vinyl: c.stripe ? 1 : c.two ? 3 : 0, rim: c.rim, rimCol: c.rimCol ?? 0xb9bdc4, rimSize: 0, caliper: c.cal ?? 0xc01818, kit: 0, spoiler: c.sp ?? 0, lip: 0, skirt: 0, diff: 0, hood: c.hd ?? 0, exhaust: 0, neon: 0, tint: .5, plate: 'DRIFT', headCol: 0xfff1d8, roof2: +c.roof2 || 0, drop: 0, camber: 0, offset: 0, smoke: 0xffffff, ...NEU });

// Zierteile, Scheiben- und Leuchtengläser: je Auswahl ein Material, alle Autos teilen es sich
const wahlM = {}, einmal = (k, f) => wahlM[k] ??= f();
const zierMat = i => einmal('z' + i, () => glowPatch(new THREE.MeshStandardMaterial({ color: [0, 0x08080a, 0xe0a83a, 0xc8714a][i], roughness: i === 1 ? .12 : .16, metalness: i === 1 ? .3 : 1, side: THREE.DoubleSide }), '1.'));
function glasMat(i, clean = false) {
  return einmal('g' + i + (clean ? 'x6' : ''), () => { const [c, o, me = 0, r = .03] = [0, [0x0a0f12, .2], [0x030405, .84], [0x010101, .975], [0x1c4fd0, .8, .85, .05], [0xd89a30, .8, .9, .06], [0x8a35d8, .74, .8, .05]][i]; return seeThrough(glowPatch(new THREE.MeshPhysicalMaterial({ color: c, roughness: clean ? Math.max(r, .12) : r, metalness: me, ior: 1.7, clearcoat: 1, clearcoatRoughness: clean ? .13 : .02, opacity: o, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }), '1.')); });
}
// Leuchtenglas: vorn und hinten getrennt getönt, beide stecken im selben Bauteil
function lampMat(kind, f, r) {
  return einmal(['l', kind, f, r].join(), () => {
    const b = kind === 'cover' ? .16 : .1, F = [[0x0b0d10, b], [0xe8b000, .5], [0x050607, .6], [0x2e6cff, .4]][f], R = [[0x0b0d10, b], [0x060203, .55], [0x020202, .82], [0x7a0010, .5]][r], U = { cF: { value: new THREE.Vector4(...new THREE.Color(F[0]).toArray(), F[1]) }, cR: { value: new THREE.Vector4(...new THREE.Color(R[0]).toArray(), R[1]) } };
    const m = new THREE.MeshPhysicalMaterial({ color: 0xffffff, roughness: .04, ior: 1.5, clearcoat: .6, clearcoatRoughness: .03, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -2 }); m.userData.key = 'lamp';
    m.onBeforeCompile = s => { Object.assign(s.uniforms, U); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying float vLz;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvLz=position.z;'); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform vec4 cF,cR; varying float vLz;').replace('#include <color_fragment>', '#include <color_fragment>\n{vec4 lc=vLz>0.?cF:cR; diffuseColor=vec4(lc.rgb*lc.a,lc.a);}'); };
    const g = seeThrough(glowPatch(m, '1.')), old = g.onBeforeCompile; g.onBeforeCompile = (s, x) => { old(s, x); s.fragmentShader = s.fragmentShader.replace('mix(opacity,1.', 'mix(diffuseColor.a,1.'); }; const k = g.customProgramCacheKey; g.customProgramCacheKey = () => k() + 'fr'; return g;
  });
}

export class CarModel extends THREE.Group {
  constructor(spec, vis = stockVis(spec), q = 1) {
    super(); this.spec = spec; this.q = q; this.body = new THREE.Group(); this.add(this.body); this.wheels = [];
    const s = sharedMats();
    const clean = spec.batch || spec.id === 'aventadorsvj' || spec.id === 'brockenx6' || spec.id === 'elfer992'; this.mPaint = paintMat(clean, spec.id === 'hase4' || spec.id === 'audir8' || spec.id === 'rs6gt'); this.mFase = paintMat(clean); if (clean) this.mPaint.clearcoatRoughness = this.mFase.clearcoatRoughness = .13; Object.assign(this.mFase, { polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 }); this.mRim = glowPatch(new THREE.MeshStandardMaterial({ roughness: .25, metalness: .85 }), '1.'); this.mCal = new THREE.MeshStandardMaterial({ roughness: .4 });
    this.mLed = new THREE.MeshStandardMaterial({ color: 0xe8edf2, roughness: .15, emissive: 0xffffff, emissiveIntensity: .3, polygonOffset: true, polygonOffsetFactor: -3 });
    this.mLedw = new THREE.MeshStandardMaterial({ color: 0xf4f6f8, roughness: .3, emissive: 0xffffff, emissiveIntensity: .1, polygonOffset: true, polygonOffsetFactor: -3 });
    this.mTail = new THREE.MeshStandardMaterial({ color: 0xc0080c, map: tailTex(), emissiveMap: tailTex(), roughness: .14, emissive: 0xff0a0a, emissiveIntensity: .25, polygonOffset: true, polygonOffsetFactor: -2 });
    this.mTails = this.mTail.clone(); this.mTails.map = this.mTails.emissiveMap = null;      // glattes Rot ohne Raster
    this.mPlate = new THREE.MeshStandardMaterial({ roughness: .5 }); this.mGlass = s.glass;
    this.blob = new THREE.Mesh(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: blobTex(), color: 0, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 })); this.blob.renderOrder = 1; this.blob.position.y = .025; this.add(this.blob);
    if (spec.own) {
      this.mTail.map = this.mTail.emissiveMap = null; this.mEdge = new THREE.MeshStandardMaterial({ roughness: .37, metalness: .32 }); this.mStripe = new THREE.MeshStandardMaterial({ roughness: .4, metalness: .3, polygonOffset: true, polygonOffsetFactor: -1 });
      ownNutzer(spec.id, 1);
    }
    this.setVis(vis);
  }
  setVis(vis) {
    // Modell noch nicht da: erst die gebaute Form zeigen, danach tauschen
    if (this.spec.own && !this.laedt && !ownReady(this.spec.id)) { this.laedt = 1; loadOwn(this.spec.id).then(() => { this.laedt = 0; if (!this.gone && ownReady(this.spec.id)) { this.setVis(this.vis); this.pose(this.last); if (this.lit !== undefined) this.lights(this.lit, false); } }); }
    this.vis = vis; if (this.spec.own && ownReady(this.spec.id)) vis = erlaubt(this.spec, vis); const s = sharedMats(), own = this.spec.own ? ownBody(this.spec, vis, this.q) : null, B0 = own || bodyFor(this.spec, { vis: grund(vis) }, this.q), an = this.q ? anbau(this.spec, vis, B0, this.q) : null, B = this.data = an?.tips ? { ...B0, tips: an.tips } : B0;
    this.body.clear(); for (const w of this.wheels) this.remove(w); this.wheels = [];
    for (const m of [this.mPaint, this.mFase]) applyPaint(m, { ...vis, vinyl: own && vis.vinyl === 10 ? 0 : vis.vinyl, roof2: vis.roof2 && !own?.geos.dach ? (own && passform(this.spec.id) ? Math.min(passform(this.spec.id).gh[1][1], passform(this.spec.id).gh[3][1]) - .1 : this.spec.gh[1][1] - .13) : 0, roofM: vis.roof2 }); this.mRim.color.set(vis.rimCol); this.mCal.color.set(vis.caliper); this.mPlate.map = plateTex(vis.plate || 'DRIFT', vis.plst | 0); this.mPlate.needsUpdate = true;
    // Macan: seidenmatter roter Folienlack statt spiegelglatter Lackierung.
    if ((this.spec.id === 'macanturbo' || this.spec.id === 'tiger') && vis.finish === 6) for (const m of [this.mPaint, this.mFase]) { m.metalness = .38; m.roughness = .41; m.clearcoat = .22; m.clearcoatRoughness = .3; }
    // Detailmodelle: etwas breitere Klarlackreflexe auf den stark gerundeten Kanten.
    if (this.spec.id === 'amggt' || this.spec.id === 'orkan63' || this.spec.id === 'falke4' || ['floh6','hase4','hase6','audir8','brocken30','gallardo','countach','g63amg','targa4s','golf7gti'].includes(this.spec.id)) for (const m of [this.mPaint, this.mFase]) m.clearcoatRoughness = vis.finish === 4 ? .13 : .19;
    // E30 und Golf VII: ruhige Lackreflexe trotz feiner Karosseriekanten.
    if ((this.spec.luxury || ['brocken30','golf7gti'].includes(this.spec.id)) && vis.finish !== 4) for (const m of [this.mPaint, this.mFase]) { m.roughness = Math.max(m.roughness, .40); m.clearcoatRoughness = .29; }
    this.mLed.emissive.set(vis.headCol ?? 0xfff1d8);
    const mat = { ...s, paint: this.mPaint, paint2: this.mPaint, fase: this.mFase, led: this.mLed, ledw: this.mLedw, tail: this.mTail, tails: this.mTails, plate: this.mPlate };
    if (this.q) this.extra(vis, mat, an); mat.lack = this.mPaint;
    if (own) { Object.assign(mat, { edge: this.mEdge, stripe: this.mStripe }); this.mEdge.color.set(vis.color).multiplyScalar(.25); this.mStripe.color.set(vis.color2 ?? 0x0c0c0e); if (own.mat) this.bildMat(vis, mat, own.mat); if (own.xmat) {
        Object.assign(mat, own.xmat);
        if (own.xmat.detail_paint && !this.mPaint.map) { this.mPaint.map = own.xmat.detail_paint.map; this.mPaint.needsUpdate = true; }
        if (own.xmat.detail_lamp) mat.detail_lamp = this.mDetailLamp ??= own.xmat.detail_lamp.clone();
        if (own.xmat.detail_tail) mat.detail_tail = this.mDetailTail ??= own.xmat.detail_tail.clone();
        if (this.spec.luxury) for (const [k, x] of Object.entries(own.xmat)) if (/^detail_(lamp|tail)\d+$/.test(k)) mat[k] = (this.mLuxLights ??= {})[k] ??= x.clone();
        if (this.mPaint.map && !vis.vinyl || this.spec.id === 'hase4') { const m = mat.lack = this.mLack ??= paintMat(); applyPaint(m, { ...vis, vinyl: 0, roof2: 0 }); m.map = null; m.clearcoatRoughness = this.mPaint.clearcoatRoughness; m.roughness = this.mPaint.roughness; m.metalness = this.mPaint.metalness; }   // Anbauteile haben keine Bildkoordinaten
        if (this.spec.id === 'hase4' && !this.mPaint.map) { this.mPaint.map = own.xmat.g4detail.map; this.mPaint.needsUpdate = true; }
        if (own.xmat.dach && vis.roof2 !== 2) {
          const m = this.mDach ??= paintMat(); applyPaint(m, { ...vis, vinyl: 0, color: vis.roof2 === 3 ? 0x050506 : vis.roof2 === 1 ? vis.color2 : vis.color }); mat.dach = m;
        }
        if (own.xmat.g4rear) { mat.g4rear = this.mG4Rear ??= own.xmat.g4rear.clone(); mat.g4lamp = this.mG4Lamp ??= own.xmat.g4lamp.clone(); }
        if (own.xmat.m5tail) mat.m5tail = this.m5tail ??= own.xmat.m5tail.clone();
        if (own.xmat.bolhead) {
          mat.bolhead = this.mBolHead ??= own.xmat.bolhead.clone(); mat.bolhead.emissive.set(vis.headCol ?? 0xffffff);
          mat.boltail = this.mBolTail ??= own.xmat.boltail.clone();
        }
      } }
    // Glatte Außenscheiben für SVJ und GT3 RS.
    if (own && (this.spec.id === 'aventadorsvj' || this.spec.id === 'elfer992')) mat.glass = s.svjglass;
    if (own && this.spec.batch) { mat.glass = s.svjglass; mat.ruby = s.x6ruby; mat.lampc = s.x6lampc; }
    if (own && this.spec.id === 'golf7gti') mat.glass = this.mGolf7Glass ??= glowPatch(new THREE.MeshPhysicalMaterial({ color: 0x0a0e12, roughness: .25, metalness: 0, ior: 1.55, clearcoat: .65, clearcoatRoughness: .28, envMapIntensity: .8 }), '0.5');
    if (own && this.spec.id === 'elfer992') { mat.lampc = s.x6lampc; mat.ruby = s.x6ruby; }
    if (own && this.spec.id === 'brockenx6') { mat.glassT = vis.glas ? glasMat(vis.glas, true) : s.x6glassT; mat.lampc = s.x6lampc; mat.ruby = s.x6ruby; }
    const parts = Object.entries(B.geos); if (an) parts.push(...Object.entries(an.geos)); if (own) parts.push(...own.plates.map(g => ['plate', g]));
    for (const [k, g] of parts) { const m = new THREE.Mesh(g, k.startsWith('kappe_') ? mat[['trim', 'carbon', 'chrom2', 'akzent3', 'gloss'][vis.mirror | 0]] || s.trim : mat[k] || s.trim); m.castShadow = k === 'paint' || k === 'lack' || k === 'dach' || k === 'roof' || k === 'carbon' || k === 'batchcarbon' || k === 'batchcarbonplain' || k === 'macanstripe'; const see = k === 'banner' || k === 'deko' || k === 'glassT' || k === 'clear' || k === 'cover' || k === 'ruby' || k === 'abz' || k === 'macanbadge'; m.receiveShadow = this.q > 0 && !see; if (see) m.renderOrder = k === 'glassT' ? 1 : k === 'banner' || k === 'deko' ? 3 : 2; this.body.add(m); }
    if (this.q) { const E = marken(this.spec, B0, this.q); if (E?.flach) { const m = new THREE.Mesh(E.flach, markenMat()); m.renderOrder = 3; m.receiveShadow = true; this.body.add(m); } if (E?.stern) { const m = new THREE.Mesh(E.stern, s.chrome); m.castShadow = true; this.body.add(m); } }
    // Klappscheinwerfer
    if (this.spec.pop) { const [x, z, w] = this.spec.pop, y = this.spec.hl[1]; for (const e of [1, -1]) { const g = new THREE.Group(); const b = new THREE.Mesh(new THREE.BoxGeometry(w * .92, .125, .2), this.mPaint), l = new THREE.Mesh(new THREE.BoxGeometry(w * .82, .1, .01), s.lens), d = new THREE.Mesh(new THREE.BoxGeometry(w * .6, .07, .01), this.mLed); l.position.z = .1; d.position.z = .104; g.add(b, l, d); g.position.set(x * e, y, this.spec.len / 2 - z + .06); g.name = 'pop'; this.body.add(g); } }
    const sp = this.spec, rq = this.q ? 1 : 0, orig = own && vis.rim === RIM_ORIG, rt = vis.rim === RIM_ORIG ? 12 : vis.rim, gr = r => Math.max(.5, Math.min(.85, r + [0, .035, .07, -.045][vis.rimz | 0])), rr = this.q ? [gr(sp.rr ?? .68), gr(sp.rrR ?? sp.rr ?? .68)] : [sp.rr ?? .68, sp.rrR ?? sp.rr ?? .68], RG = orig ? own.rad : [rimGeo(rt, rq, rr[0]), rimGeo(rt, rq, rr[1])], RT = this.q ? this.radTeile(vis, orig, tief(rt)) : [];
    this.blob.scale.set(B.W * 2 + .75, 1, B.L + .55);
    for (let i = 0; i < 4; i++) {
      const f = i < 2, sd = i % 2 ? -1 : 1, W = new THREE.Group(), spin = new THREE.Group(), hub = new THREE.Group();
      const R = RG[f ? 0 : 1], wr = f ? B.wr : B.wrR, wd = ((sp.tw || [.225, .245])[f ? 0 : 1] + .012) + (vis.kit ? .03 : 0), sc = wd / .7, dm = this.q && !orig && vis.disc ? discMat(vis.disc) : 0;
      for (const k in R) { const m = new THREE.Mesh(R[k], k === 'rim' ? this.mRim : own?.mat?.[k] || own?.xmat?.[k] || k === 'disc' && dm || s[k] || s.trim); m.castShadow = k === 'tyre' || k === 'xtyre' || k === 'batchtire' || k === 'batchtiretex' || k === 'macantire' || k === 'polotire' || k === 'g4tire' || k === 'detail_tire' || k === 'detail_wheel'; spin.add(m); }
      for (const [k, m0, d] of RT) { const m = new THREE.Mesh(radTeil(k, orig ? .745 : rr[f ? 0 : 1], d), m0); if (orig) m.scale.set(sc, wr, wr); if (k === 'flanke') m.renderOrder = 1; spin.add(m); }
      if (this.q && (orig || vis.rim === sp.rim) && !(orig && (own.xmat?.xhub || own.xmat?.detail_rim || own.xmat?.detail_hub || own.xmat?.detail_wheel || sp.luxury || sp.id === 'orkan63' || sp.id === 'hase4' || sp.id === 'floh6')) && vis.nuts !== 1) { const g = orig ? nabe(sp.id, own.nabe[f ? 0 : 1], .032) : nabe(sp.id, tief(rt) + (rt > 16 ? .1215 : .1165), rt > 16 ? .09 : rt === 11 ? .1 : .075); if (g) { const c = new THREE.Mesh(g, markenMat()); if (rt === 11) c.position.x = .05; c.renderOrder = 1; spin.add(c); } }
      if (!orig) spin.scale.set(sc, wr, wr); spin.rotation.order = 'YXZ'; if (sd < 0) hub.rotation.y = Math.PI;
      hub.add(spin); if (orig && own.cal[f ? 0 : 1]) { const c = new THREE.Mesh(own.cal[f ? 0 : 1], this.mCal); c.scale.z = sd; hub.add(c); if (f && own.logo) { const l = new THREE.Mesh(own.logo, own.mat.mlogo); l.scale.z = sd; hub.add(l); } } else if (this.q && (!orig || this.spec.id === 'ferrari458')) { const c = new THREE.Mesh(caliper(rr[f ? 0 : 1], tief(rt)), this.mCal); c.scale.set(sc, wr, wr); c.rotation.x = (f ? Math.PI : 0) + (f ? -.25 : .25) * sd; hub.add(c); }
      W.add(hub); W.position.set(sd * ((f ? B.trackF : B.trackR) - wd / 2 + (vis.offset || 0) * .05 - .002), wr, f ? B.sf : B.sr); W.userData = { f, sd, spin, hub, x: W.position.x }; this.wheels.push(W); this.add(W);
    }
    this.traverse(m => { m.rang = -1; }); this.pose({});   // Autos zuerst zeichnen, siehe gfx.js
  }
  // Eigene Materialien dieses Autos, erst angelegt, wenn ein Teil sie braucht
  eig(k, o = {}) { return (this.mX ??= {})[k] ??= new THREE.MeshStandardMaterial({ roughness: .4, metalness: .1, side: THREE.DoubleSide, ...o }); }
  extra(v, mat, an) {
    const s = sharedMats(), c3 = v.color3 ?? 0xe8331c, need = k => an?.geos[k], fb = (k, c, o) => { const m = this.eig(k, o); m.color.set(c); return m; };
    if (need('akzent')) mat.akzent = fb('akzent', c3, { roughness: .3 }); if (need('akzent2')) mat.akzent2 = fb('akzent', c3); if (v.mirror) { mat.akzent3 = fb('zweit', v.color2 ?? 0x111215, { roughness: .25, metalness: .3 }); mat.chrom2 = s.chrome; }
    if (need('kaefig')) mat.kaefig = fb('kaefig', v.cageCol ?? 0xd8dadd, { roughness: .35 }); for (const k in fest) if (need(k)) mat[k] = fest[k](); if (need('schild')) mat.schild = schildMat(); if (need('banner')) mat.banner = bannerMat(v, an.ba); if (need('deko')) mat.deko = dekoMat(v, an.da);
    if (v.chrom) { const m = v.chrom === 4 ? fb('zier', c3, { metalness: .75, roughness: .25 }) : zierMat(v.chrom); mat.chrome = mat.silver = mat.alu = m; }
    if (v.glas) mat.glassT = glasMat(v.glas); if (v.headt || v.tailt) { mat.clear = lampMat('clear', v.headt | 0, v.tailt | 0); mat.cover = lampMat('cover', v.headt | 0, v.tailt | 0); }
    const tc = [0xc0080c, 0x4a0508, 0x160203, 0x86001c][v.tailt | 0]; this.mTail.color.set(tc); this.mTails.color.set(tc); this.tk = v.tailt === 1 ? .7 : v.tailt === 2 ? .5 : 1;
    if (v.seatCol !== undefined && v.seatCol !== 0x1c1c1f || v.amb) { mat.seat = fb('sitz', v.seatCol ?? 0x1c1c1f, { roughness: .75 }); mat.seat.emissive.set(v.amb || 0); mat.seat.emissiveIntensity = .22; if (v.amb) { mat.inner = fb('innen', 0x131315, { roughness: .85, side: THREE.FrontSide }); mat.inner.emissive.set(v.amb); mat.inner.emissiveIntensity = .3; } }
    const [me, ro] = [[.85, .25], [.25, .12], [.15, .75], [1, .04], [1, .34]][v.rimf | 0]; this.mRim.metalness = me; this.mRim.roughness = ro;
  }
  // Autos mit Bildern im Modell (BMW M8): Leuchten, Dach und Leder, die sich je Auto unterscheiden
  bildMat(v, mat, F) {
    Object.assign(mat, F); const N = o => new THREE.MeshStandardMaterial({ side: THREE.DoubleSide, ...o }), L = this.mBild ??= { dach: paintMat(), ledT: N({ map: F.T.licht, emissiveMap: F.T.licht, emissive: 0xffffff, roughness: .2 }), linse: N({ map: F.T.licht, emissiveMap: F.T.licht, emissive: 0xffffff, roughness: .04, metalness: .2 }), blau: N({ color: 0x0b6fc0, emissive: 0x0d8cff, roughness: .25 }), leder: F.leder.clone(), leder2: F.leder2.clone() };
    const c = v.roof2 ? v.color2 ?? 0x111215 : v.color; applyPaint(L.dach, v.roof2 === 2 ? { finish: 9, color: 0x111215 } : v.roof2 === 3 ? { finish: 0, color: 0x050506 } : { ...v, vinyl: 0, color: c });
    if (v.seatCol !== undefined && v.seatCol !== 0x1c1c1f) for (const k of ['leder', 'leder2']) L[k].color.set(v.seatCol); else for (const k of ['leder', 'leder2']) L[k].color.copy(F[k].color);
    for (const k of ['leder', 'leder2']) { L[k].emissive.set(v.amb || 0); L[k].emissiveIntensity = .22; } L.ledT.emissive.set(v.headCol ?? 0xfff1d8); L.linse.emissive.set(v.headCol ?? 0xfff1d8); Object.assign(mat, L);
  }
  radTeile(v, orig, d) {                                  // [Bauteil, Material, Tiefe] für jedes Rad
    const L = [], c3 = v.color3 ?? 0xe8331c, fb = (k, c, o) => { const m = this.eig(k, o); m.color.set(c); return m; }; if (v.tyr) L.push(['flanke', flankeMat(v), 0]);
    if (v.wled) { const m = fb('ring', 0x101012); m.emissive.set(v.wledCol ?? 0x05d9e8); m.emissiveIntensity = this.lit ? 2.2 : 1; L.push(['ring', m, 0]); }
    if (orig) return L; if (v.riml) L.push(['horn', v.riml === 1 ? sharedMats().chrome : fb('horn', v.riml === 2 ? c3 : 0x0b0b0d, { roughness: .25, metalness: .4 }), 0]);
    if (v.nuts) L.push([v.nuts === 1 ? 'zentral' : 'bolzen', fb('mutter', c3, { roughness: .28, metalness: .7 }), d]); return L;
  }
  // Fahrwerk: roll/pitch in rad, steer, spin je Achse, comp = Einfederung je Rad
  pose({ steer = 0, spinF = 0, spinR = 0, roll = 0, pitch = 0, heave = 0, comp } = {}) {
    this.last = arguments[0];
    const v = this.vis, d = -(v.drop || 0) * .07; this.body.position.y = d + heave; this.body.rotation.set(pitch, 0, roll);
    this.wheels.forEach((W, i) => { const u = W.userData; W.rotation.y = u.f ? steer : 0; W.position.y = (u.f ? this.data.wr : this.data.wrR) + (comp ? comp[i] : 0); u.spin.rotation.x = (u.f ? spinF : spinR) * u.sd; u.hub.rotation.z = -(v.camber || 0) * (u.f ? .14 : .09) * u.sd * (u.sd < 0 ? -1 : 1) * (u.sd > 0 ? -1 : -1); });
  }
  lights(on, brake) { this.mLed.emissiveIntensity = on ? 7 : .35; this.mLedw.emissiveIntensity = on ? 3 : .08; this.mTail.emissiveIntensity = this.mTails.emissiveIntensity = (brake ? 6 : on ? 1.6 : .22) * (this.tk || 1) * (this.spec.id === 'brockenx6' ? .7 : 1); this.lit = on; for (const [k, m] of Object.entries(this.mLuxLights || {})) m.emissiveIntensity = k.startsWith('detail_tail') ? brake ? 2.4 : on ? .75 : .12 : on ? 1.6 : .12; if (this.mDetailLamp) this.mDetailLamp.emissiveIntensity = on ? 1.6 : .12; if (this.mDetailTail) this.mDetailTail.emissiveIntensity = brake ? 2.4 : on ? .75 : .12; if (this.mG4Rear) { this.mG4Rear.emissiveIntensity = brake ? 2 : on ? .65 : .16; this.mG4Lamp.emissiveIntensity = on ? 1.8 : .12; } if (this.m5tail) this.m5tail.emissiveIntensity = brake ? 4 : on ? 1.3 : .2; if (this.mBolHead) { this.mBolHead.emissiveIntensity = on ? 6 : .12; this.mBolTail.emissiveIntensity = brake ? 5 : on ? 1.7 : .2; } if (this.mBild) { const L = this.mBild; L.ledT.emissiveIntensity = on ? 8 : 1.1; L.linse.emissiveIntensity = on ? 16 : 0; L.blau.emissiveIntensity = on ? 2.4 : .25; } if (this.mX?.ring) this.mX.ring.emissiveIntensity = on ? 2.2 : 1; for (const c of this.body.children) if (c.name === 'pop') c.visible = on; }
  dispose() { if (this.spec.own && !this.gone) ownNutzer(this.spec.id, -1); this.gone = 1; for (const k in this.mX) this.mX[k].dispose(); for (const k in this.mBild) this.mBild[k].dispose(); this.mEdge?.dispose(); this.mStripe?.dispose(); this.mDach?.dispose(); this.m5tail?.dispose(); this.mG4Rear?.dispose(); this.mDetailLamp?.dispose(); this.mDetailTail?.dispose(); for (const m of Object.values(this.mLuxLights || {})) m.dispose(); this.mG4Lamp?.dispose(); this.mBolHead?.dispose(); this.mBolTail?.dispose(); for (const m of [this.mPaint, this.mFase, this.mRim, this.mCal, this.mLed, this.mLedw, this.mTail, this.mTails, this.mPlate]) m.dispose(); }
}
