// Fahrphysik: Zweispurmodell mit kombiniertem Reifenschlupf hinten, dazu dosierbare Drift-Hilfen
const clamp = (x, a, b) => x < a ? a : x > b ? b : x, G = 9.81;
export const UPG = [
  // key, Name, Beschreibung, Grundpreis, Stufen
  ['eng', 'Motor', 'Schmiedekolben, Nockenwellen, Hubraum', 2200, 5], ['tur', 'Turbo', 'Mehr Spitzenleistung, mehr Druck', 2800, 5],
  ['gea', 'Getriebe', 'Kürzere Schaltzeiten, engere Stufen', 1500, 4], ['dif', 'Sperrdifferenzial', 'Hält beide Hinterräder am Rutschen', 1400, 3],
  ['tyr', 'Reifen', 'Mehr Grip an der Vorderachse', 1200, 4], ['sus', 'Fahrwerk', 'Weniger Wanken, direkteres Einlenken', 1500, 4],
  ['ang', 'Lenkwinkel-Kit', 'Mehr Einschlag, größere Driftwinkel', 1800, 4], ['brk', 'Bremsen', 'Kürzerer Bremsweg, bissige Handbremse', 1000, 3],
  ['wgt', 'Leichtbau', 'Weniger Masse, agileres Auto', 2400, 4], ['nos', 'Lachgas', 'Kurzer Schub auf Knopfdruck, lädt beim Driften', 2600, 4],
];
export const upgCost = (car, k, lvl) => { const u = UPG.find(x => x[0] === k); return Math.round(u[3] * (1 + lvl * .85) * (1 + car.price / 90000) / 50) * 50; };
// Lachgas: volle Flasche reicht sec + perLvl je Stufe (Sekunden). Leer = gesperrt, bis min wieder drin und der Knopf losgelassen ist
export const NOS = { sec: 2.6, perLvl: .5, min: .25, wait: 1.2, idle: .015 };
// Abheben: Bordsteine, Straßenränder und Böschungen dürfen das Auto nicht hochschleudern. max 4,5 m/s sind höchstens rund 80 cm Flughöhe
export const JUMP = { tau: .1, max: 4.5 };
export const SWAPS = [
  { id: 0, n: 'Serienmotor', hp: 0, price: 0 }, { id: 1, n: 'R6 Biturbo „Kettensäge“', hp: 420, mot: 'aquila80', kg: 40, price: 26000 },
  { id: 2, n: 'V8 Sauger „Donnerkeil“', hp: 480, mot: 'bronco15', kg: 30, price: 32000 }, { id: 3, n: 'Dreischeiben-Wankel „Kreisel“', hp: 540, mot: 'wankel7', kg: -20, price: 45000 }, { id: 4, n: 'V12 „Oper“', hp: 680, mot: 'tauro', kg: 70, price: 85000 },
];
export const stockSetup = () => ({ lock: .5, bal: .5, bias: .6, gear: .5, stiff: .5, pwr: .5, rearGrip: .5 });

export function carStats(spec, tune = {}) {
  const u = tune.upg || {}, s = { ...stockSetup(), ...(tune.setup || {}) }, sw = SWAPS[tune.swap | 0], l = k => u[k] || 0;
  const base = sw.hp && sw.hp > spec.hp ? sw.hp : spec.hp;
  const hp = base * (1 + l('eng') * .07 + l('tur') * .1) + (l('eng') + l('tur')) * 6, kg = (spec.kg + (sw.kg || 0)) * (1 - l('wgt') * .035);
  const awd = tune.drive ? tune.drive === 'AWD' : spec.drive === 'AWD', fwd = (tune.drive || spec.drive) === 'FWD';
  const vmax = clamp(38 + Math.cbrt(hp) * 5.2, 40, 98) * (1.12 - s.gear * .24);
  return {
    hp, kg, awd, fwd, vmax, shift: .3 - l('gea') * .05, P: hp * 735 * .9,
    muF: 1.12 + l('tyr') * .045 + (s.bal - .5) * -.12, muR: (.98 + l('tyr') * .022 + (s.rearGrip - .5) * .24) * (spec.mid ? 1.05 : 1),
    lock: (.62 + l('ang') * .07) * (.8 + s.lock * .4), brake: 1 + l('brk') * .1, bias: s.bias, dif: .55 + l('dif') * .15, stiff: (.8 + l('sus') * .15) * (.7 + s.stiff * .6), agi: 1 + l('sus') * .04,
    nos: l('nos'), split: awd ? .2 + (1 - s.pwr) * .35 : fwd ? 1 : 0, wb: spec.wb, a: spec.wb * (spec.mid ? .56 : .49), mot: sw.mot ?? spec.mot ?? spec.id,
    pi: Math.round(100 + hp / kg * 900 + l('tyr') * 14 + l('sus') * 8 + l('brk') * 5 + l('gea') * 6 + (awd ? 25 : 0)),
  };
}
const tyre = s => Math.sin(1.42 * Math.atan(9 * s));

export class CarSim {
  constructor(spec, tune) { this.x = this.z = this.y = 0; this.yaw = 0; this.vx = this.vz = this.vy = 0; this.r = 0; this.ws = 0; this.steer = 0; this.gear = 1; this.rpm = .15; this.shiftT = 0; this.nosAmt = 1; this.roll = this.pitch = this.rv = this.pv = 0; this.tN = [0, 1, 0]; this.spinF = this.spinR = 0; this.beta = 0; this.speed = 0; this.slipR = 0; this.slipF = 0; this.air = false; this.hit = 0; this.thr = 0; this.help = 1; this.auto = true; this.heave = 0; this.set(spec, tune); }
  set(spec, tune) { this.spec = spec; this.st = carStats(spec, tune); }
  place(x, z, yaw, ground) { this.x = x; this.z = z; this.yaw = yaw; this.vx = this.vz = this.vy = this.r = this.ws = 0; this.gear = 1; this.y = ground ? ground(x, z).h : 0; this.beta = this.speed = 0; this.roll = this.pitch = this.rv = this.pv = this.heave = this.hv = 0; }
  gearTop(g) { const v1 = 15; return v1 * Math.pow(this.st.vmax / v1, (g - 1) / 5); }
  // inp: steer -1..1 (links +), thr 0..1, brk 0..1, hb bool, nos bool
  step(dt, inp, ground) {
    if (!(dt > 0)) return;   // ohne Zeit wird die Steigung 0/0, heave zu NaN und die Karosserie unsichtbar
    const n = Math.max(1, Math.ceil(dt / (1 / 220))), h = dt / n; for (let i = 0; i < n; i++) this.sub(h, inp, ground, i === 0);
  }
  sub(h, inp, ground, first) {
    const S = this.st, m = S.kg, sn = Math.sin(this.yaw), cs = Math.cos(this.yaw);
    if (first || !this.g) this.g = ground(this.x, this.z);
    const g = this.g; let u = this.vx * sn + this.vz * cs, v = this.vx * cs - this.vz * sn;
    const sp = Math.hypot(u, v); this.speed = sp; this.u = u; this.beta = sp > 1.5 ? Math.atan2(v, Math.abs(u)) : 0;
    const a = S.a, b = S.wb - a, I = m * a * b * 1.12, mu = (g.grip ?? 1);
    // Gangwahl
    let thr = inp.thr, brk = inp.brk, rev = false;
    if (brk > .1 && u < 1.2 && !thr) { rev = true; } if (thr > .1 && u < -1) { brk = 1; }
    if (this.shiftT > 0) this.shiftT -= h;
    const gt = this.gearTop(this.gear), w = Math.abs(this.ws);
    this.rpm += (clamp(w / gt, .13, 1.04) - this.rpm) * Math.min(1, h * 26);
    if (this.auto && this.shiftT <= 0 && !rev) { const real = Math.max(Math.abs(u), sp * .85); if (w > gt * .97 && (real > gt * .74 || this.gear > 4) && this.gear < 6) { this.gear++; this.shiftT = S.shift; this.shifted = 1; } else if (this.gear > 1 && real < this.gearTop(this.gear - 1) * .66) { this.gear--; this.shiftT = S.shift * .5; } }
    const cut = this.shiftT > 0 ? .1 : 1, r01 = clamp(w / gt, 0, 1.05), pc = r01 > 1.01 ? 0 : (.62 + 1.05 * r01 - .67 * r01 * r01 * r01);
    const S_split = S.fwd ? 1 : S.split * (1 - .75 * (this.dr || 0));
    let nos = 0; if (this.nosLock && !inp.nos && this.nosAmt >= NOS.min) this.nosLock = false;
    if (inp.nos && S.nos && !this.nosLock && this.nosAmt > 0 && thr > .1) { nos = .16 + S.nos * .07; this.nosAmt = Math.max(0, this.nosAmt - h / (NOS.sec + S.nos * NOS.perLvl)); this.nosWait = NOS.wait; if (!this.nosAmt) this.nosLock = true; } this.nosOn = nos > 0;
    const Fmax = m * G * (.85 + S.hp / 1100); let Fe = rev ? -brk * m * 3.2 : thr * cut * Math.min(S.P * pc * (1 + nos) / Math.max(w, 5), Fmax);
    if (this.help && !rev && !inp.hb && Math.abs(inp.steer) < .35 && (this.dr || 0) < .3 && this.kappa > .13) Fe *= Math.max(.12, 1 - (this.kappa - .13) * 7);   // Anfahrhilfe
    if (rev && u < -9) Fe = 0; if (rev) brk = 0; this.rev = rev; this.thr = thr;
    // Radlasten
    const tr = clamp((this.ax || 0) * .5 / S.wb / G, -.18, .18), Nf = m * G * (b / S.wb - tr), Nr = m * G * (a / S.wb + tr);
    // Lenkung mit Gegenlenkhilfe
    const k = [.45, .8, 1.0][this.help], sl = Math.min(1, sp / 7), fast = 1 / (1 + Math.max(0, sp - 8) * (.045 - .012 * this.help * .3));
    const inD = Math.abs(this.beta) > .1 ? 1 : 0; this.dr = (this.dr || 0) + (inD - (this.dr || 0)) * Math.min(1, h * 6);
    const maxS = S.lock * (fast * (1 - this.dr) + .72 * this.dr); let tgt = inp.steer * maxS + this.beta * k * sl * (u > 0 ? 1 : 0);
    tgt = clamp(tgt, -S.lock, S.lock); this.steer += clamp(tgt - this.steer, -h * 6.5, h * 6.5);
    const d = this.steer, au = Math.max(Math.abs(u), 2.2), sg = u >= -.5 ? 1 : -1;
    // Vorderachse
    const vf = v + a * this.r, af = Math.atan2(vf, au) - d * sg; let Df = S.muF * mu * Nf * S.agi, Fxf = -brk * S.brake * m * G * .95 * S.bias * Math.tanh(u) + Fe * S_split; Fxf = clamp(Fxf, -Df * .95, Df * .8);
    const Ff = -tyre(af) * Math.sqrt(Math.max(.09, 1 - (Fxf / Df) ** 2)) * Df;
    // Hinterachse, kombinierter Schlupf
    const vr = v - b * this.r, ar = vr / au, Dr = S.muR * mu * Nr, FeR = Fe * (1 - S_split) - brk * S.brake * m * G * .95 * (1 - S.bias) * Math.tanh(this.ws);
    if (inp.hb) this.ws *= Math.exp(-h * 22); let Fr, Fxr;
    { const ka = (this.ws - u) / Math.max(Math.abs(u), 3.5), sig = Math.hypot(ka * .8, ar) + 1e-6, F = Dr * tyre(sig) / sig; Fxr = F * ka * .8; Fr = -F * ar; this.ws += (FeR - Fxr) / (95 + m * .04) * h; this.kappa = ka; }
    if (this.ws > gt * 1.03) this.ws += (gt * 1.03 - this.ws) * Math.min(1, h * 14); if (S.fwd && !inp.hb) this.ws += (u - this.ws) * Math.min(1, h * 30);
    // Drift trägt: etwas Zusatzschub in Fahrtrichtung, damit der Winkel nicht sofort Tempo frisst
    const ab = Math.abs(this.beta), dk = clamp((ab - .14) / .3, 0, 1) * thr * (.55 + .2 * this.help) * (S.dif + .3), keep = u > 3 ? dk * Dr * .42 : 0;
    const drag = (.38 + (g.off ? 2.2 : 0)) * sp + (g.off ? 190 : 0) + 12 * Math.min(sp, 1) * 14 / Math.max(sp, 1);
    let fu = Fxf * Math.cos(d) - Ff * Math.sin(d) + Fxr, fv = Fxf * Math.sin(d) + Ff * Math.cos(d) + Fr, tq = a * (Fxf * Math.sin(d) + Ff * Math.cos(d)) - b * Fr;
    // Stabilisierung
    const over = ab - (.72 + .1 * S.dif + (S.lock - .62) * .5); tq -= this.r * I * (.55 + .5 * this.help * .6) * (sp > 3 ? 1 : 3); if (this.help && u > 0 && over > 0 && sp > 5) tq += Math.sign(this.beta) * over * I * (9 + 7 * this.help); // dreht zurück in Fahrtrichtung
    if (inp.hb && sp > 6 && ab < .55) tq += inp.steer * I * 2.1;
    if (thr > .6 && this.dr > .5 && ab < .6 && !S.fwd) tq += inp.steer * I * .9 * S.agi;
    const wx = fu * sn + fv * cs, wz = fu * cs - fv * sn, ks = sp > .2 ? keep / sp : 0;
    if (!this.air) {
      this.vx += (wx + this.vx * ks - this.vx * drag) / m * h; this.vz += (wz + this.vz * ks - this.vz * drag) / m * h; this.r += tq / I * h;
      this.vx -= (g.gx || 0) * G * h * .8; this.vz -= (g.gz || 0) * G * h * .8;
      if (sp < .6 && !thr && !rev) { this.vx *= .96; this.vz *= .96; this.r *= .9; }
    }
    this.r = clamp(this.r, -3.6, 3.6); this.yaw += this.r * h; this.x += this.vx * h; this.z += this.vz * h;
    // Höhe
    const gn = ground(this.x, this.z); this.g = gn; const gv = (gn.h - g.h) / h;
    // Räder und Federn schlucken kurze Stufen: Der Aufbau übernimmt nur, was über JUMP.tau Sekunden anhält, und höchstens JUMP.max nach oben
    const follow = () => { const up = this.vy + (clamp(gv, -14, 14) - this.vy) * Math.min(1, h / JUMP.tau); this.heave = clamp(this.heave - clamp((gv - up) * h, -.04, .04) * .5, -.09, .06); this.vy = Math.min(up, JUMP.max); };
    if (this.air || this.y > gn.h + .03 || this.vy > gv + 3.5) { this.vy -= G * h * 1.25; this.y += this.vy * h; this.air = this.y > gn.h + .02; if (!this.air) { this.land = Math.max(this.land || 0, gv - this.vy); this.hv = clamp((this.vy - gv) * .3, -1.6, 0); this.y = gn.h; follow(); } }
    else { this.y = gn.h; follow(); }
    // Anzeige: Wanken, Nicken
    this.ax = (this.ax || 0) + (fu / m - (this.ax || 0)) * Math.min(1, h * 9); this.ay = (this.ay || 0) + (fv / m - (this.ay || 0)) * Math.min(1, h * 9);
    const st = 90 * S.stiff; this.rv += ((this.ay * .0062 / S.stiff - this.roll) * st - this.rv * 11) * h; this.roll += this.rv * h; this.pv += ((-this.ax * .0045 / S.stiff - this.pitch) * st - this.pv * 11) * h; this.pitch += this.pv * h;
    this.hv = (this.hv || 0) + (-this.heave * 160 - (this.hv || 0) * 13) * h; this.heave = clamp(this.heave + this.hv * h, -.09, .06);
    this.spinR += this.ws / (this.spec.wrR ?? this.spec.wr) * h; this.spinF += u / this.spec.wr * h;
    this.slipR = this.air ? 0 : Math.hypot(this.ws - u, vr) * (sp > 2 || w > 3 ? 1 : 0); this.slipF = this.air ? 0 : Math.abs(af) > .16 ? Math.abs(vf) : 0;
    if (this.nosWait > 0) this.nosWait -= h; else this.nosAmt = Math.min(1, this.nosAmt + h * (S.nos && ab > .25 && sp > 8 ? .05 + S.nos * .012 : NOS.idle));
  }
  // Stoß entlang der Normalen (nx,nz), Eindringtiefe pen, Hebel (px,pz) relativ zum Schwerpunkt
  collide(nx, nz, pen, px, pz, rest = .25, ovx = 0, ovz = 0, share = 1) {
    this.x += nx * pen * share; this.z += nz * pen * share;
    const rvx = this.vx + this.r * pz - ovx, rvz = this.vz - this.r * px - ovz, vn = rvx * nx + rvz * nz; if (vn >= 0) return 0;
    const I = this.st.kg * 1.9, L = pz * nx - px * nz, j = -(1 + rest) * vn / (1 / this.st.kg + L * L / I) * share;
    const tx = rvx - vn * nx, tz = rvz - vn * nz, tl = Math.hypot(tx, tz) || 1, jt = -Math.min(.16 * j, tl * this.st.kg * .3);
    const jx = nx * j + tx / tl * jt, jz = nz * j + tz / tl * jt;
    this.vx += jx / this.st.kg; this.vz += jz / this.st.kg; this.r = clamp(this.r + (pz * jx - px * jz) / I * .6, -2.6, 2.6); return -vn;
  }
}
