// Lädt Figuren und Häuser als GLB. Knoten- und Clipnamen sind die vereinbarte Schnittstelle zu den Modellen
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
export const CLIPS = ['idle', 'walk', 'jog', 'enter', 'exit', 'interact'], ZUSTAND = ['besetzt', 'frei', 'belebt'];
const lader = new GLTFLoader(), netze = o => { const L = []; o.traverse(m => m.isMesh && L.push(m)); return L; };
export const dreiecke = o => netze(o).reduce((a, m) => a + (m.geometry.index || m.geometry.attributes.position).count / 3, 0);
export function frei(o) { const G = new Set(), M = new Set(), S = new Set(); o.traverse(m => { if (m.geometry) G.add(m.geometry); if (m.skeleton) S.add(m.skeleton); for (const k of [m.material].flat()) if (k) M.add(k); }); for (const g of G) g.dispose(); for (const s of S) s.dispose(); for (const m of M) { for (const k in m) if (m[k]?.isTexture) { m[k].source?.data?.close?.(); m[k].dispose(); } m.dispose(); } }

export class Figur {
  static async lade(def) {
    const g = await lader.loadAsync(def.datei), f = new Figur(); f.root = g.scene; f.def = def; const fehlt = CLIPS.filter(n => !g.animations.some(a => a.name === n)); f.fehlt = fehlt;
    f.lods = [0, 1, 2].map(i => g.scene.getObjectByName('lod' + i)).filter(Boolean); if (!f.lods.length) f.lods = [g.scene.children[0]]; f.knochen = new Set(netze(g.scene).flatMap(m => m.skeleton?.bones || [])).size;
    for (const m of netze(g.scene)) { m.castShadow = true; m.frustumCulled = false; m.rang = -1; } f.info = f.lods.map(l => Math.round(dreiecke(l)));
    f.mix = new THREE.AnimationMixer(g.scene); f.akt = Object.fromEntries(g.animations.map(a => [a.name, f.mix.clipAction(a)])); f.dauer = Object.fromEntries(g.animations.map(a => [a.name, a.duration])); f.gew = { idle: 1, walk: 0, jog: 0 }; f.einmal = null;
    for (const n of ['idle', 'walk', 'jog']) if (f.akt[n]) { f.akt[n].play(); f.akt[n].setEffectiveWeight(f.gew[n]); } f.stufe(0); return f;
  }
  stufe(d) { const L = this.def.lod, i = Math.min(this.lods.length - 1, d > L[1] ? 2 : d > L[0] ? 1 : 0); if (i !== this.st) { this.st = i; this.lods.forEach((l, k) => l.visible = k === i); } }
  // Einmalige Bewegung, danach geht es mit Stehen und Laufen weiter
  spiele(n) { const a = this.akt[n]; if (!a) return 0; this.einmal?.a.stop(); a.reset().setLoop(THREE.LoopOnce, 1); a.clampWhenFinished = true; a.setEffectiveWeight(1).play(); this.einmal = { a, t: 0, d: this.dauer[n], g: 1 }; return this.dauer[n]; }
  takt(dt, v = 0) {
    const T = this.def.tempo, e = this.einmal; let j = Math.max(0, Math.min(1, (v - T.walk * 1.15) / (T.jog * .8 - T.walk * 1.15))), g = Math.min(1, v / (T.walk * .6)); const ziel = { idle: 1 - g, walk: g * (1 - j), jog: g * j };
    if (e) { e.t += dt; if (e.t >= e.d) { e.g = Math.max(0, e.g - dt * 6); e.a.setEffectiveWeight(e.g); if (!e.g) { e.a.stop(); this.einmal = null; } } }
    const rest = this.einmal ? 1 - this.einmal.g : 1; for (const n in ziel) { this.gew[n] += (ziel[n] - this.gew[n]) * Math.min(1, dt * 9); this.akt[n]?.setEffectiveWeight(this.gew[n] * rest); }
    // Schritt an das Tempo anpassen, damit die Füße nicht rutschen. Beide Gangarten laufen im selben Takt
    const s = v / ((T.walk * this.gew.walk + T.jog * this.gew.jog) / Math.max(.01, this.gew.walk + this.gew.jog) || 1); if (this.akt.walk) { this.akt.walk.timeScale = Math.max(.5, s); if (this.akt.jog) this.akt.jog.timeScale = Math.max(.5, s); } this.mix.update(dt);
  }
  weg() { this.mix.stopAllAction(); this.mix.uncacheRoot(this.root); this.root.removeFromParent(); frei(this.root); }
}

// Häuser: ein geladenes Modell, beliebig viele Aufstellungen. Zusammengefasst je Netz als InstancedMesh, damit viele Häuser kaum Zeichenaufrufe kosten
export async function ladeHaus(def) {
  const [g, form] = await Promise.all([lader.loadAsync(def.datei), fetch(def.form).then(r => { if (!r.ok) throw new Error(def.form + ' ' + r.status); return r.json(); })]); g.scene.updateMatrixWorld(true);
  const teile = {}; for (const n of ['basis', ...ZUSTAND]) { const k = g.scene.getObjectByName(n); teile[n] = k ? netze(k) : []; } return { scene: g.scene, form, teile, info: Object.fromEntries(Object.entries(teile).map(([n, L]) => [n, Math.round(L.reduce((a, m) => a + dreiecke(m), 0))])), weg() { frei(g.scene); } };
}
