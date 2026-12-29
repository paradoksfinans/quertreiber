// Renderer, Himmel, Tageszeit und Nachbearbeitung (Spiegelungen, Nebel, Bloom, Bewegungsunschärfe)
import * as THREE from 'three';
export const QUALITY = {
  low: { n: 'Niedrig', pr: .8, msaa: 0, ssr: 0, shadow: 1024, dist: 620, grass: 0, cloud: 0, traffic: 6 },
  med: { n: 'Mittel', pr: 1.15, msaa: 2, ssr: 18, shadow: 1024, dist: 850, grass: 3500, cloud: 1, traffic: 9 },
  high: { n: 'Hoch', pr: 1.5, msaa: 4, ssr: 28, shadow: 2048, dist: 1200, grass: 9000, cloud: 1, traffic: 14 },
  ultra: { n: 'Ultra', pr: 2, msaa: 4, ssr: 48, shadow: 4096, dist: 1900, grass: 18000, cloud: 1, traffic: 18 },
};
const C = h => new THREE.Color(h);
// Stunde, Sonne, Stärke, Zenit, Horizont, Umgebung, Nacht, Belichtung, Nebeldichte
const KEY = [
  [0, 0x9db4ff, .5, 0x030714, 0x101a30, .32, 1, 1.12, 1], [4.8, 0x9db4ff, .45, 0x050a1c, 0x1b2440, .34, 1, 1.1, 1.3], [6, 0xff9a5c, 1.1, 0x23386b, 0xe08a62, .6, .45, 1, 1.9],
  [7.5, 0xffd2a0, 2.9, 0x2f6cc0, 0xd9d3c4, .9, 0, .9, 1.3], [12, 0xfff3e0, 4.0, 0x1d5cbd, 0xb5d0e8, 1, 0, .82, .7], [16.5, 0xffe0b0, 3.4, 0x2560b4, 0xd8d3c0, .95, 0, .88, .9],
  [18.6, 0xff9448, 2.8, 0x2d3f86, 0xff9a58, .8, .12, .98, 1.5], [19.7, 0xff5a3a, .9, 0x1a2356, 0xe0603f, .55, .6, 1.08, 1.6], [20.8, 0x9db4ff, .4, 0x080f2a, 0x37305a, .38, .95, 1.12, 1.3], [24, 0x9db4ff, .5, 0x030714, 0x101a30, .32, 1, 1.12, 1],
];
export function dayState(t, o = {}) {
  t = ((t % 24) + 24) % 24; let i = 0; while (KEY[i + 1][0] < t) i++; const a = KEY[i], b = KEY[i + 1], f = (t - a[0]) / (b[0] - a[0]), m = k => a[k] + (b[k] - a[k]) * f, c = k => C(a[k]).lerp(C(b[k]), f);
  o.sun = c(1); o.sunI = m(2); o.zen = c(3); o.hor = c(4); o.amb = m(5); o.night = m(6); o.exp = m(7) * (1.85 + .4 * o.night); o.fog = m(8);
  const day = t > 5.4 && t < 20.1, p = day ? (t - 5.4) / 14.7 : ((t + 24 - 20.1) % 24) / 9.3, an = p * Math.PI, el = day ? Math.max(.03, Math.sin(an) * .95) : .35 + Math.sin(an) * .4;
  o.dir = new THREE.Vector3(Math.cos(an) * .9, el, day ? .35 + .25 * Math.cos(an) : -.5).normalize(); o.day = day; return o;
}
// Weniger Rechenarbeit je Bildpunkt (Handys werden sonst heiß): Lampen, die einen Punkt nicht erreichen, werden übersprungen.
// Das Bild bleibt gleich, tagsüber entfallen so alle Laternen und Scheinwerfer.
const SC = THREE.ShaderChunk; SC.lights_fragment_begin = SC.lights_fragment_begin.replaceAll('RE_Direct( directLight,', 'if ( directLight.visible ) RE_Direct( directLight,');
// Handys: weicher Schatten aus 9 statt 16 Abtastungen
const PCF9 = `vec2 ts = 1. / shadowMapSize, f = fract( shadowCoord.xy * shadowMapSize + .5 ), uv = shadowCoord.xy - ( f - .5 ) * ts - ts * .5; float z = shadowCoord.z; vec3 wx = vec3( 1. - f.x, 1., f.x ), wy = vec3( 1. - f.y, 1., f.y );
 #define T9(a,b) texture2DCompare( shadowMap, uv + vec2( a, b ) * ts, z )
 shadow = ( dot( wx, vec3( T9(-1.,-1.), T9(0.,-1.), T9(1.,-1.) ) ) * wy.x + dot( wx, vec3( T9(-1.,0.), T9(0.,0.), T9(1.,0.) ) ) + dot( wx, vec3( T9(-1.,1.), T9(0.,1.), T9(1.,1.) ) ) * wy.z ) * .25;
 `;
export function leichterSchatten() { const s = SC.shadowmap_pars_fragment, a = s.indexOf('#if defined( SHADOWMAP_TYPE_PCF )'), b = s.indexOf('#elif defined( SHADOWMAP_TYPE_PCF_SOFT )', a); if (a > 0 && b > a) SC.shadowmap_pars_fragment = s.slice(0, a) + '#if defined( SHADOWMAP_TYPE_PCF )\n' + PCF9 + s.slice(b); }
export const gu = { uTime: { value: 0 }, uNight: { value: 0 }, uWet: { value: 0 }, uRain: { value: 0 }, uNoise: { value: null }, uSunDir: { value: new THREE.Vector3(0, 1, 0) } };
export function noiseTex() {
  const n = 256, d = new Uint8Array(n * n * 4), L = [8, 16, 32, 64].map(p => { const g = new Float32Array(p * p * 4); for (let i = 0; i < g.length; i++) g[i] = Math.random(); return [p, g]; });
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) for (let c = 0; c < 4; c++) { let s = 0, a = .5; for (const [p, g] of L) { const fx = x / n * p, fy = y / n * p, i = fx | 0, j = fy | 0, u = fx - i, v = fy - j, U = u * u * (3 - 2 * u), V = v * v * (3 - 2 * v), G = (a, b) => g[((b % p) * p + a % p) * 4 + c]; s += a * ((G(i, j) * (1 - U) + G(i + 1, j) * U) * (1 - V) + (G(i, j + 1) * (1 - U) + G(i + 1, j + 1) * U) * V); a *= .55; } d[(y * n + x) * 4 + c] = Math.min(255, s / 1.02 * 255); }
  const t = new THREE.DataTexture(d, n, n); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.generateMipmaps = true; t.anisotropy = 4; t.needsUpdate = true; return t;
}
const SKY = `
uniform vec3 zen,hor,sunC,sunD; uniform float night,uTime,cloud,over; uniform sampler2D uNoise; varying vec3 vD;
float h(vec3 p){p=fract(p*.3183+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
void main(){ vec3 d=normalize(vD); float y=max(d.y,0.); float mu=max(dot(d,sunD),0.);
 vec3 c=mix(hor,zen,pow(y,.42)); c=mix(c,hor*1.05,exp(-y*9.)*.6);
 float g=pow(mu,8.)*.35+pow(mu,64.)*.5; c+=sunC*g*(1.-night*.75)*(1.-over);
 float disc=night>.6?smoothstep(.9994,.9997,mu)*3.5:smoothstep(.9992,.9997,mu)*45.; 
 if(night>.6&&disc>0.){ vec2 q=(d-sunD).xy*300.; disc*=.6+.4*texture2D(uNoise,q*.02).r; }
 float cl=0.; vec3 cc=vec3(0.);
 if(cloud>.5&&d.y>.015){ vec2 p=d.xz/(d.y+.12)*.09+uTime*.0004; float n=texture2D(uNoise,p).r*.62+texture2D(uNoise,p*2.7+.3).g*.27+texture2D(uNoise,p*7.1+uTime*.0006).b*.13;
  float cov=mix(.56,.34,over); cl=smoothstep(cov,cov+.2,n)*smoothstep(.015,.16,d.y); float n2=texture2D(uNoise,p+sunD.xz*.012).r*.62+texture2D(uNoise,(p+sunD.xz*.012)*2.7+.3).g*.27; float lit=clamp((n-n2)*3.+.62,.2,1.3);
  cc=mix(hor*.75+zen*.35,sunC*(1.-night*.94)*.85+hor*.35,lit*.75)+sunC*pow(mu,10.)*1.1*(1.-cl*.5)*(1.-night); cc=mix(cc,vec3(dot(cc,vec3(.33)))*.55,over*.8); }
 vec3 sq=d*230.,sp=floor(sq); float s=h(sp); c+=vec3(.8,.9,1.)*1.6*smoothstep(.45,.0,length(fract(sq)-.5))*step(.9955,s)*fract(s*7919.)*night*night*smoothstep(.02,.3,y)*(.6+.4*sin(uTime*2.+s*900.))*(1.-over);
 c+=sunC*disc*(1.-over); c=mix(c,cc,cl*.93); c+=vec3(.55,.24,.16)*night*exp(-y*7.)*.13*smoothstep(-.2,.9,d.z+.35);
 if(d.y<0.) c=mix(c,hor*.5,smoothstep(0.,-.1,d.y)); gl_FragColor=vec4(c,1.); }`;
const FS = 'varying vec2 vUv; void main(){ vUv=uv; gl_Position=vec4(position.xy,1.,1.); }';
export class Gfx {
  constructor(canvas, q, handy) {
    if (handy) leichterSchatten();
    const r = this.r = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: handy ? 'default' : 'high-performance', stencil: false }); r.toneMapping = THREE.NoToneMapping; r.shadowMap.enabled = true; r.shadowMap.type = handy ? THREE.PCFShadowMap : THREE.PCFSoftShadowMap; r.info.autoReset = false;
    // Nahes zuerst: Autos, dann Straßen und Häuser, dann Gelände, zuletzt der Himmel. Was verdeckt ist, wird so gar nicht erst berechnet
    r.setOpaqueSort((a, b) => a.groupOrder - b.groupOrder || (a.object.rang | 0) - (b.object.rang | 0) || a.renderOrder - b.renderOrder || a.material.id - b.material.id || a.z - b.z || a.id - b.id);
    this.scene = new THREE.Scene(); this.cam = new THREE.PerspectiveCamera(62, 1, .3, 6000); gu.uNoise.value = noiseTex(); this.skyU = { zen: { value: C(0) }, hor: { value: C(0) }, sunC: { value: C(0) }, sunD: { value: new THREE.Vector3(0, 1, 0) }, night: { value: 0 }, uTime: gu.uTime, cloud: { value: 1 }, over: { value: 0 }, uNoise: gu.uNoise };
    const skyM = new THREE.ShaderMaterial({ uniforms: this.skyU, side: THREE.BackSide, depthWrite: false, vertexShader: 'varying vec3 vD; void main(){ vD=position; vec4 p=projectionMatrix*vec4(mat3(viewMatrix)*position,1.); gl_Position=p.xyww; }', fragmentShader: SKY });
    this.sky = new THREE.Mesh(new THREE.SphereGeometry(1, 32, 20), skyM); this.sky.frustumCulled = false; this.sky.rang = 3; this.scene.add(this.sky);
    this.sun = new THREE.DirectionalLight(0xffffff, 3); this.sun.castShadow = true; this.sun.shadow.bias = -.0004; this.sun.shadow.normalBias = .05; this.scene.add(this.sun, this.sun.target);
    this.hemi = new THREE.HemisphereLight(0xffffff, 0x444444, .3); this.scene.add(this.hemi);
    this.pm = new THREE.PMREMGenerator(r); this.envS = new THREE.Scene(); this.envSky = new THREE.Mesh(new THREE.SphereGeometry(50, 32, 20), new THREE.ShaderMaterial({ uniforms: this.skyU, side: THREE.BackSide, vertexShader: 'varying vec3 vD; void main(){ vD=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }', fragmentShader: SKY }));
    this.envG = new THREE.Mesh(new THREE.CircleGeometry(45, 24).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0x222222 })); this.envG.position.y = -1; this.envS.add(this.envSky, this.envG);
    this.envN = new THREE.Group(); const cols = [0xff2d78, 0x2da8ff, 0xffb347, 0xffffff, 0x7a4dff, 0xffa040]; for (let i = 0; i < 46; i++) { const a = i / 46 * 6.283, h = 2 + (i * 7919 % 11), m = new THREE.Mesh(new THREE.PlaneGeometry(1.2 + i % 3, i % 4 ? 1.1 : h), new THREE.MeshBasicMaterial({ color: C(cols[i % 6]).multiplyScalar(i % 5 ? 1.3 : 3), side: 2 })); m.position.set(Math.cos(a) * 26, 1 + (i * 37 % 9), Math.sin(a) * 26); m.lookAt(0, m.position.y, 0); this.envN.add(m); } this.envS.add(this.envN);
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute([0, 0, 2, 0, 0, 2], 2)); this.tri = new THREE.Mesh(g); this.tri.frustumCulled = false; this.fc = new THREE.Camera(); this.fs = new THREE.Scene(); this.fs.add(this.tri);
    this.mats(); this.day = {}; this.speed = 0; this.flash = 0; this.dyn = 1; this.setQuality(q);
  }
  mats() {
    const M = (u, f, o = {}) => new THREE.ShaderMaterial({ uniforms: u, vertexShader: FS, fragmentShader: 'varying vec2 vUv;\n' + f, depthTest: false, depthWrite: false, ...o }), v = x => ({ value: x });
    this.mCompose = M({ tC: v(null), tD: v(null), uNoise: gu.uNoise, uTime: gu.uTime, uRain: gu.uRain, P: v(new THREE.Matrix4()), iP: v(new THREE.Matrix4()), cW: v(new THREE.Matrix4()), fogC: v(C(0)), fogS: v(C(0)), sunD: v(new THREE.Vector3()), dens: v(.0007), camP: v(new THREE.Vector3()) }, `
 uniform sampler2D tC,tD,uNoise; uniform mat4 P,iP,cW; uniform vec3 fogC,fogS,sunD,camP; uniform float dens,uTime,uRain;
 vec3 vp(vec2 uv,float d){ vec4 q=iP*vec4(vec3(uv,d)*2.-1.,1.); return q.xyz/q.w; }
 void main(){ vec4 c=texture2D(tC,vUv); float d=texture2D(tD,vUv).r; vec3 col=c.rgb; vec3 V=vp(vUv,d);
 #if SSR>0
  float mask=1.-clamp(c.a,0.,1.);
  if(d<1.&&mask>.02){ vec3 W=(cW*vec4(V,1.)).xyz; vec3 n=normalize(cross(dFdx(V),dFdy(V))); vec3 up=normalize((vec4(0.,1.,0.,0.)*cW).xyz); n=dot(n,up)>.6?normalize(mix(n,up,.5)):up;
   vec2 r=texture2D(uNoise,W.xz*.9).rg-.5; vec2 r2=texture2D(uNoise,W.xz*4.3+uTime*.35*uRain).ba-.5; n=normalize(n+(vec4(r.x+r2.x*(.4+uRain),0.,r.y+r2.y*(.4+uRain),0.)*cW).xyz*.055*(1.6-mask));
   vec3 I=normalize(V), R=reflect(I,n); float F=.06+.94*pow(1.-max(dot(-I,n),0.),4.); float j=fract(52.98*fract(dot(gl_FragCoord.xy,vec2(.0671,.00584)))); float t=.25+j*.5; vec3 hit=vec3(0.); float ok=0.; float st=.35;
   for(int i=0;i<SSR;i++){ vec3 q=V+R*t; vec4 s=P*vec4(q,1.); s.xyz/=s.w; vec2 u=s.xy*.5+.5; if(u.x<0.||u.x>1.||u.y>1.||u.y<0.||q.z>-.2) break; float z=vp(u,texture2D(tD,u).r).z; float df=z-q.z; if(df>0.&&df<st*2.2+.5){ hit=min(texture2D(tC,u).rgb,vec3(9.)); vec2 e=smoothstep(vec2(0.),vec2(.12),u)*smoothstep(vec2(0.),vec2(.1),1.-u); ok=e.x*e.y; break; } st*=STG; t+=st; }
   col=mix(col,hit,ok*F*mask)+hit*ok*mask*.06; }
 #endif
  if(d<1.){ vec3 W=(cW*vec4(V,1.)).xyz; float L=length(V); vec3 D=(W-camP)/L; float k=.012; float fo=dens*exp(-max(camP.y-4.,0.)*k)*L*(abs(L*D.y*k)<.01?1.-L*D.y*k*.5:(1.-exp(-L*D.y*k))/(L*D.y*k)); float a=1.-exp(-max(fo,0.)); a=min(a,.985); col=mix(col,mix(fogC,fogS,pow(max(dot(D,sunD),0.),6.)*.65),a); }
  gl_FragColor=vec4(max(col,0.),1.); }`);
    this.mCompose.defines = { SSR: 28, STG: 1.13 };
    this.mPre = M({ t: v(null), px: v(new THREE.Vector2()) }, `uniform sampler2D t; uniform vec2 px; void main(){ vec3 c=vec3(0.); for(int i=0;i<4;i++){ vec2 o=vec2(i%2==0?-1.:1.,i<2?-1.:1.)*px; vec3 s=min(texture2D(t,vUv+o).rgb,vec3(24.)); c+=s/(1.+max(s.r,max(s.g,s.b))*.12); } c*=.25; float b=max(c.r,max(c.g,c.b)); float k=clamp(b-.75,0.,1.); gl_FragColor=vec4(c*max(k*k*.5,b-1.25)/max(b,1e-4)+c*.012,1.); }`);
    this.mDown = M({ t: v(null), px: v(new THREE.Vector2()) }, `uniform sampler2D t; uniform vec2 px; void main(){ vec3 c=texture2D(t,vUv).rgb*4.; c+=texture2D(t,vUv+px*1.5).rgb+texture2D(t,vUv-px*1.5).rgb+texture2D(t,vUv+vec2(px.x,-px.y)*1.5).rgb+texture2D(t,vUv-vec2(px.x,-px.y)*1.5).rgb; gl_FragColor=vec4(c/8.,1.); }`);
    this.mUp = M({ t: v(null), px: v(new THREE.Vector2()), k: v(1) }, `uniform sampler2D t; uniform vec2 px; uniform float k; void main(){ vec3 c=vec3(0.); c+=texture2D(t,vUv+vec2(-2.,0.)*px).rgb+texture2D(t,vUv+vec2(2.,0.)*px).rgb+texture2D(t,vUv+vec2(0.,2.)*px).rgb+texture2D(t,vUv+vec2(0.,-2.)*px).rgb; c+=2.*(texture2D(t,vUv+vec2(-1.,1.)*px).rgb+texture2D(t,vUv+vec2(1.,1.)*px).rgb+texture2D(t,vUv+vec2(-1.,-1.)*px).rgb+texture2D(t,vUv+vec2(1.,-1.)*px).rgb); gl_FragColor=vec4(c/12.*k,1.); }`, { blending: THREE.AdditiveBlending, transparent: true });
    this.mFinal = M({ t: v(null), b: v(null), exp: v(1), blur: v(0), time: gu.uTime, bl: v(.5), sunP: v(new THREE.Vector3()), sunC: v(C(0)), nos: v(0), warm: v(0), photo: v(0) }, `
 uniform sampler2D t,b; uniform float exp1,blur,time,bl,nos,warm,photo; uniform float exp; uniform vec3 sunP,sunC;
 vec3 aces(vec3 x){ x*=.72; mat3 A=mat3(.59719,.076,.0284,.35458,.90834,.13383,.04823,.01566,.83777),B=mat3(1.60475,-.10208,-.00327,-.53108,1.10813,-.07276,-.07367,-.00605,1.07602); x=A*x; x=(x*(x+.0245786)-.000090537)/(x*(.983729*x+.432951)+.238081); return clamp(B*x,0.,1.); }
 void main(){ vec2 c=vUv-vec2(.5,.46); float r=dot(c,c); vec3 col; float m=blur*smoothstep(.02,.42,r);
  if(m>.002){ col=vec3(0.); float j=fract(sin(dot(gl_FragCoord.xy,vec2(12.98,78.2)))*43758.5); for(int i=0;i<7;i++){ float f=(float(i)+j)/7.*m*.085; col+=texture2D(t,vUv-c*f).rgb; } col/=7.; } else col=texture2D(t,vUv).rgb;
  float ca=(.0012+nos*.004)*r*3.; col.r=mix(col.r,texture2D(t,vUv+c*ca).r,.7); col.b=mix(col.b,texture2D(t,vUv-c*ca).b,.7);
  col+=texture2D(b,vUv).rgb*bl;
  if(sunP.z>0.){ vec2 q=sunP.xy; vec3 s=vec3(0.); for(int i=0;i<8;i++) s+=texture2D(b,mix(vUv,q,float(i)/9.)).rgb; col+=s/8.*sunC*.28*sunP.z*smoothstep(1.1,.0,distance(vUv,q)); }
  col=aces(col*exp); col=pow(col,vec3(1./2.2)); float l=dot(col,vec3(.299,.587,.114)); col=mix(vec3(l),col,1.17); col=mix(col,col*col*(3.-2.*col),.22); col+=vec3(.018,.0,-.014)*(1.-l)*warm;
  col*=1.-r*.46; col+=(fract(sin(dot(gl_FragCoord.xy+time,vec2(12.98,78.2)))*43758.5)-.5)*.018; gl_FragColor=vec4(col,1.); }`.replace('uniform float exp1,', 'uniform float ').replace(/\buniform float exp;/, 'uniform float ex;').replace('col*exp)', 'col*ex)'));
    this.mFinal.uniforms.ex = this.mFinal.uniforms.exp; delete this.mFinal.uniforms.exp;
  }
  setQuality(q) {
    this.q = q; this.Q = QUALITY[q]; this.sun.shadow.mapSize.set(this.Q.shadow, this.Q.shadow); this.sun.shadow.map?.dispose(); this.sun.shadow.map = null;
    const R = this.Q.shadow > 2000 ? 85 : 62, c = this.sun.shadow.camera; c.left = c.bottom = -R; c.right = c.top = R; c.near = 1; c.far = 700; c.updateProjectionMatrix(); this.shR = R;
    this.mCompose.defines = { SSR: this.Q.ssr, STG: this.Q.ssr > 40 ? '1.07' : this.Q.ssr > 20 ? '1.14' : '1.24' }; this.mCompose.needsUpdate = true; this.skyU.cloud.value = 1; this.dyn = 1; this.resize();
  }
  resize() {
    const w = innerWidth, h = innerHeight, pr = Math.min(devicePixelRatio || 1, 3), s = Math.min(this.Q.pr, pr) * this.dyn; this.r.setPixelRatio(1); const W = Math.max(2, Math.round(w * s)), H = Math.max(2, Math.round(h * s)); this.r.setSize(W, H, false); this.cam.aspect = w / h; this.cam.updateProjectionMatrix();
    for (const t of this.rts || []) t.dispose(); const o = { type: THREE.HalfFloatType, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, generateMipmaps: false };
    this.rt = new THREE.WebGLRenderTarget(W, H, { ...o, samples: this.Q.msaa }); this.rt.depthTexture = new THREE.DepthTexture(W, H, THREE.UnsignedIntType); this.rt2 = new THREE.WebGLRenderTarget(W, H, { ...o, depthBuffer: false }); this.bl = []; let a = W, b = H; for (let i = 0; i < 6; i++) { a = Math.max(2, a >> 1); b = Math.max(2, b >> 1); this.bl.push(new THREE.WebGLRenderTarget(a, b, { ...o, depthBuffer: false })); } this.rts = [this.rt, this.rt2, ...this.bl];
  }
  setTime(t, over = 0, force) {
    const d = dayState(t, this.day), u = this.skyU; if (over) { d.sunI *= 1 - over * .8; const g = C(0x8d98a5).multiplyScalar(d.night > .5 ? .06 : .75); d.hor.lerp(g, over * .75); d.zen.lerp(g, over * .6); d.fog *= 1 + over * 1.6; d.amb *= 1 + over * .2; }
    u.zen.value.copy(d.zen); u.hor.value.copy(d.hor); u.sunC.value.copy(d.sun).multiplyScalar(d.night > .6 ? .5 : 1); u.sunD.value.copy(d.dir); u.night.value = d.night; u.over.value = over; gu.uNight.value = d.night; gu.uSunDir.value.copy(d.dir);
    this.sun.color.copy(d.sun); this.sun.intensity = d.sunI; this.hemi.color.copy(d.zen).lerp(C(0xffffff), .25); this.hemi.groundColor.copy(d.hor).multiplyScalar(.45); this.hemi.intensity = .55 + d.night * .55; this.scene.environmentIntensity = d.amb * (1 - d.night * .15);
    if (force || this.envT === undefined || Math.abs(this.envT - t) > .3 || this.envO !== over) { this.envT = t; this.envO = over; this.envN.visible = d.night > .3; this.envG.material.color.copy(d.hor).multiplyScalar(.28); const old = this.envRT; this.envRT = this.pm.fromScene(this.envS, .015, .1, 100); this.scene.environment = this.envRT.texture; old?.dispose(); }
  }
  pass(m, to) { this.tri.material = m; this.r.setRenderTarget(to); this.r.render(this.fs, this.fc); }
  render(focus, dt, scene = this.scene, cam = this.cam) {
    const r = this.r, d = this.day; r.info.reset(); gu.uTime.value += dt;
    if (focus) { const S = this.shR * 2 / this.Q.shadow, f = this.sf ??= new THREE.Vector3(); f.copy(focus); f.x = Math.round(f.x / S / 4) * S * 4; f.z = Math.round(f.z / S / 4) * S * 4; this.sun.target.position.copy(f); this.sun.position.copy(f).addScaledVector(d.dir, 320); }
    r.autoClear = true; r.setRenderTarget(this.rt); r.render(scene, cam);
    const u = this.mCompose.uniforms; u.tC.value = this.rt.texture; u.tD.value = this.rt.depthTexture; u.P.value.copy(cam.projectionMatrix); u.iP.value.copy(cam.projectionMatrixInverse); u.cW.value.copy(cam.matrixWorld); u.fogC.value.copy(d.hor).multiplyScalar(.92); u.fogS.value.copy(d.hor).lerp(d.sun, .5).multiplyScalar(1 + (1 - d.night) * .5); u.sunD.value.copy(d.dir); u.dens.value = scene === this.scene ? .00052 * d.fog : 0; u.camP.value.setFromMatrixPosition(cam.matrixWorld); r.autoClear = false; r.shadowMap.autoUpdate = false; this.pass(this.mCompose, this.rt2);
    const b = this.bl; this.mPre.uniforms.t.value = this.rt2.texture; this.mPre.uniforms.px.value.set(1 / this.rt.width, 1 / this.rt.height); this.pass(this.mPre, b[0]); for (let i = 1; i < 6; i++) { this.mDown.uniforms.t.value = b[i - 1].texture; this.mDown.uniforms.px.value.set(1 / b[i - 1].width, 1 / b[i - 1].height); this.pass(this.mDown, b[i]); } for (let i = 5; i > 0; i--) { this.mUp.uniforms.t.value = b[i].texture; this.mUp.uniforms.px.value.set(1 / b[i].width, 1 / b[i].height); this.pass(this.mUp, b[i - 1]); }
    const F = this.mFinal.uniforms; F.t.value = this.rt2.texture; F.b.value = b[0].texture; F.ex.value = scene === this.scene ? d.exp ?? 1 : 1.5; F.bl.value = .16 + .1 * (d.night || 0); F.blur.value += (this.speed - F.blur.value) * .1; F.warm.value = 1 - (d.night || 0);
    const p = this.sp ??= new THREE.Vector3(); p.copy(cam.position).addScaledVector(d.dir || p, 1000).project(cam); const vis = p.z < 1 && Math.abs(p.x) < 1.3 && Math.abs(p.y) < 1.3 && d.day && scene === this.scene; F.sunP.value.set(p.x * .5 + .5, p.y * .5 + .5, vis ? 1 : 0); F.sunC.value.copy(d.sun || C(0)); this.pass(this.mFinal, null); r.shadowMap.autoUpdate = true;
  }
}
