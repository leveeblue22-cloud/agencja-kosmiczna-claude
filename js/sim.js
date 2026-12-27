// Symulacja statków: ciąg, opór, grzanie, człony, autopilot, awarie. Bez grafiki, działa też w Node.
(function (G) {
'use strict';
const P = G.PH || require('./phys.js'), D = G.DATA || require('./data.js');
const { V, B, clamp, G0, DEG } = P;
const SIM = { terrain: null, rnd: Math.random };
const ter = (b, r, t) => SIM.terrain && b.solid && b.id !== 'earth' && !(b.id === 'venus' && 0) ? SIM.terrain(b, P.toFix(P.frame(b, t), V.norm(r))) : 0;
const FUEL = D.PROP;

// --- budowa statku z projektu ---
function stageOf(s, d, o) {
  const E = D.ENG[s.e], f = FUEL[E.fuel], pm = s.p * 1000, vol = pm / f.rho, A = Math.PI * d * d / 4;
  const eb = E.vac ? Math.max(1.2, E.d * 1.25) : Math.max(.7, E.d * 1.35), len = vol / (A * .92) + eb + d * .28;
  const legs = s.re ? 1 : 0; return { e: s.e, name: E.n, n: s.n, fuel: E.fuel, pm, prop: pm, dry: pm * f.fr + s.n * E.m + (legs ? pm * .006 + 80 : 0) + (o || 0), d, len, eb, F0: E.F0 * s.n, F1: E.F1 * s.n, I0: E.I0, I1: E.I1, min: E.min / s.n, rem: E.re, land: legs, dead: 0 };
}
function payStage(id, d) { const p = D.PAY[id]; return { pay: id, name: p.n, n: p.eng || (p.prop ? 1 : 0), fuel: p.fuel, pm: p.prop || 0, prop: p.prop || 0, dry: p.m, d: p.d, len: p.len, eb: 0, F0: p.F0 || (p.F || 0) * .72, F1: p.F || 0, I0: p.I0 || (p.I || 1) * .72, I1: p.I || 1, min: p.min || .08, rem: 99, land: 0, dead: 0 }; }
function fairOf(id, d) { const p = D.PAY[id]; if (!p.fair) return null; const fd = Math.max(d * 1.0, p.d + .7), len = p.len * 1.18 + fd * 1.15; return { d: fd, len, m: (4 + fd) * Math.PI * fd * len }; }
function build(ds) {
  const d = ds.d, st = ds.st.map(s => stageOf(s, d)), p = D.PAY[ds.pay]; st.push(payStage(ds.pay, d));
  let bo = null; if (ds.bo && ds.bo.n) { if (ds.bo.k === 'core') { const c = stageOf(ds.st[0], d); bo = Object.assign(c, { k: 'core', cnt: ds.bo.n }); } else { const s = D.SRB[ds.bo.k]; bo = { k: ds.bo.k, cnt: ds.bo.n, name: s.n, n: 1, fuel: 'solid', pm: s.prop, prop: s.prop, dry: s.dry, d: s.d, len: s.len, F0: s.F0, F1: s.F1, I0: s.I0, I1: s.I1, min: 1, rem: 1 }; } }
  if (bo && bo.k === 'core') st[0].hot = 1; const fa = fairOf(ds.pay, d), les = p.les ? 1400 + p.m * .06 : 0;
  return { st, bo, fa, les };
}
const mdot = s => s.F1 / (s.I1 * G0);
function totals(k) { // masa startowa, delta-v członów, TWR, wysokość
  const { st, bo, fa, les } = k; let top = (fa ? fa.m : 0) + les; const m = st.map(s => s.dry + s.prop); const res = []; let up = 0; for (let i = st.length - 1; i >= 0; i--) { const s = st[i]; const m0 = m[i] + up + (i === 0 ? top : i === 1 ? top * .3 : 0); let e = { m0 }; if (i === 0 && bo) { const mb = bo.cnt * (bo.dry + bo.prop), F = bo.cnt * bo.F0 + s.F0, md = bo.cnt * mdot(bo) + mdot(s) * (bo.k === 'core' ? .65 : 1), tb = bo.prop / mdot(bo), M = m0 + mb, ve = (bo.cnt * bo.F1 * .97 + s.F1 * .97 * (bo.k === 'core' ? .65 : 1)) / md, m1 = M - md * tb, l = m1 - bo.cnt * bo.dry, left = Math.max(0, s.prop - mdot(s) * (bo.k === 'core' ? .65 : 1) * tb); e.dv = ve * Math.log(M / m1) + s.I1 * .985 * G0 * Math.log(l / (l - left)); e.twr = F / (M * G0); e.m0 = M; } else { const I = i === 0 ? s.I1 * .975 : s.I1; e.dv = s.prop ? I * G0 * Math.log(m0 / (m0 - s.prop)) : 0; e.twr = (i === 0 ? s.F0 || s.F1 : s.F1) / (m0 * G0); } e.tb = s.prop ? s.prop / mdot(s) : 0; res[i] = e; up += m[i]; }
  return { st: res, m0: res[0].m0, dv: res.reduce((a, b) => a + b.dv, 0), twr: res[0].twr, h: st.reduce((a, s, i) => a + (i === st.length - 1 && fa ? fa.len : s.len), 0) + (k.les ? 6 : 0) };
}
function cost(ds) { const k = build(ds), p = D.PAY[ds.pay]; const sc = (s, x) => (D.ENG[x.e].c * x.n + (s.dry - D.ENG[x.e].m * x.n) * .00022 * (s.fuel === 'hyd' ? 1.7 : 1) + s.pm * FUEL[s.fuel].c * 1e-6); const st = k.st.slice(0, -1).map((s, i) => sc(s, ds.st[i])); const bo = !k.bo ? 0 : k.bo.k === 'core' ? st[0] * k.bo.cnt : D.SRB[k.bo.k].c * k.bo.cnt; const pay = p.c + (k.fa ? .15 + k.fa.m * .0009 : 0) + (p.prop || 0) * FUEL[p.fuel || 'kero'].c * 1e-6; return { st, bo, pay, tot: st.reduce((a, b) => a + b, 0) + bo + pay }; }

class Ves {
  constructor(o) { Object.assign(this, { name: '', kind: 'rocket', bid: 'earth', r: [0, 0, 0], v: [0, 0, 0], t: 0, f: [0, 1, 0], s: [1, 0, 0], om: [0, 0, 0], st: [], bo: null, fa: null, les: 0, thr: 0, thrE: 0, on: 0, ap: null, sas: 'hold', inp: [0, 0, 0], landed: null, chute: 0, chA: 0, T: 0, met: 0, q: 0, qMax: 0, gl: 0, heat: 0, Tsk: 290, crew: [], ev: [], dead: 0, node: null, rel: 1, cd: 0, hold: 0, clamp: 0, sm: 0, mach: 0, peakG: 0, legs: 0 }, o); }
  get b() { return B[this.bid]; }
  get cur() { return this.st[0]; }
  get pay() { const s = this.st[this.st.length - 1]; return s && s.pay ? D.PAY[s.pay] : null; }
  mass() { let m = (this.fa ? this.fa.m : 0) + this.les; for (const s of this.st) m += s.dry + s.prop; if (this.bo) m += this.bo.cnt * (this.bo.dry + this.bo.prop); return m; }
  alt() { return V.len(this.r) - this.b.R; }
  agl() { return V.len(this.r) - this.b.R - ter(this.b, this.r, this.t); }
  vsurf() { return V.sub(this.v, P.surfVel(this.b, this.r)); }
  emit(k, x) { this.ev.push(Object.assign({ k, t: this.t, met: this.met }, x)); }
  dvLeft(all) { let m = this.mass(), dv = 0; for (let i = 0; i < this.st.length; i++) { const s = this.st[i]; if (s.prop > 0) dv += s.I1 * G0 * Math.log(m / (m - s.prop)); m -= s.dry + s.prop; if (!all && i === 0 && 0) break; } return dv; }
  len() { let l = 0; const n = this.st.length; for (let i = 0; i < n; i++) l += i === n - 1 && this.fa ? this.fa.len : this.st[i].len; return l; }
  thrustMax() { const s = this.cur; return s ? s.F1 * (1 - s.dead) : 0; }
}
const kin = s => s; // miejsce na rozszerzenia

// --- siły ---
function area(v) { const s = v.cur, d = Math.max(v.fa ? v.fa.d : 0, ...v.st.map(x => x.d)); let A = Math.PI * d * d / 4; if (v.bo) A += v.bo.cnt * Math.PI * v.bo.d ** 2 / 4; return A; }
function dragCdA(v, M, aoa) {
  if (v.kind === 'capsule') return 1.35 * Math.PI * v.st[0].d ** 2 / 4 + v.chA;
  if (v.kind === 'lander') return (v.shieldOn ? 1.5 * Math.PI * 3.6 * 3.6 / 4 : 1.1 * Math.PI * 9 / 4) + v.chA;
  if (v.kind === 'ship') { const x = Math.abs(Math.sin(aoa)); return (.4 + .3 * (M > .8 && M < 1.6)) * 63 * (1 - x) + 1.25 * 9 * 48 * x * x * x; }
  const c = M < .8 ? .27 : M < 1.15 ? .27 + (M - .8) * .8 : M < 2.5 ? .55 - (M - 1.15) * .14 : .36; const A = area(v);
  if (v.kind === 'booster') return A * (1.05 + .35 * (M > .8)) ; return A * (c + 5 * (1 - Math.abs(Math.cos(aoa))));
}
function sectionThrust(s, p) { const k = p / 101325; return Math.max(0, s.F1 - (s.F1 - s.F0) * k); }
function step(v, dt) {
  const b = v.b; v.t += dt; if (v.dead) return; if (v.T >= 0 && !v.clamp || v.met) v.met += dt;
  if (v.landed && v.landed !== 'pad' && v.thrE <= 0 && v.thr <= 0) { settle(v); return; }
  const R = V.len(v.r), up = V.mul(v.r, 1 / R), h = R - b.R, at = P.atmo(b, h), vs = V.sub(v.v, P.surfVel(b, v.r)), sp = V.len(vs), M = sp / at.c;
  v.q = .5 * at.rho * sp * sp; v.mach = M; v.p = at.p; v.rho = at.rho; v.sp = sp; v.h = h;
  // ciąg
  let F = 0; const s = v.cur, m = v.mass();
  const want = v.on && s && s.prop > 0 && s.F1 > 0 ? clamp(v.thr, v.thr > 0 ? s.min : 0, 1) : 0; const rr = dt * (s && s.pay ? 3 : 1.6); v.thrE += clamp(want - v.thrE, -rr * 2.5, rr);
  if (v.thrE > 0 && s.prop > 0) { const u = v.thrE * (1 - s.dead); F += u * sectionThrust(s, at.p); const dm = u * mdot(s) * dt; s.prop = Math.max(0, s.prop - dm); if (s.prop <= 0) { v.thrE = 0; v.emit('empty'); } }
  if (v.bo && v.bo.lit) { const bo = v.bo, u = bo.k === 'core' ? (v.on ? 1 : 0) : bo.prop > bo.pm * .06 ? 1 : .45; if (bo.prop > 0) { F += u * bo.cnt * sectionThrust(bo, at.p); bo.prop = Math.max(0, bo.prop - u * mdot(bo) * dt); } }
  v.F = F;
  // LES
  let aLes = 0; if (v.lesT > 0) { v.lesT -= dt; aLes = 75; if (v.lesT <= 0) v.emit('leschute'); }
  const ca = clamp(V.dot(v.f, vs) / (sp || 1), -1, 1), aoa = Math.acos(ca); v.aoa = aoa;
  // opór
  let aD = [0, 0, 0]; if (at.rho > 0 && sp > .1) { const CA = dragCdA(v, M, aoa), Dg = v.q * CA / m; const lim = sp / dt * .5, dg = Math.min(Dg, lim); aD = V.mul(vs, -dg / sp);
    let LD = v.kind === 'capsule' && v.chA < 1 ? .27 : v.kind === 'ship' && aoa > .5 ? .32 : v.kind === 'lander' && v.shieldOn && v.chA < 1 ? .2 : 0; if (LD) { const vd = V.dot(vs, up), ve = Math.sqrt(2 * b.mu / R), dir = V.norm(V.mad(up, vs, -vd / (sp * sp))); const sg = sp > .68 * ve && vd > -60 ? -1 : 1; aD = V.mad(aD, dir, sg * LD * dg); } }
  let aT = V.mul(v.f, F / m + aLes); if (v.trn) { aT = V.add(aT, v.trn); s.prop = Math.max(0, s.prop - m * V.len(v.trn) * dt / 2800); } const a0 = V.add(aT, aD); v.gl = V.len(a0) / G0; v.acc = a0;
  // grzanie (Sutton-Graves)
  const rn = v.kind === 'ship' ? 4.5 : v.kind === 'capsule' ? 4.8 : v.kind === 'lander' ? 1.6 : 1.2; v.heat = 1.7415e-4 * Math.sqrt(at.rho / rn) * sp ** 3; const Teq = Math.pow(v.heat / (5.67e-8 * .85) + 290 ** 4 * .7, .25); v.Tsk += (Teq - v.Tsk) * Math.min(1, dt * .35);
  if (v.landed === 'pad') { // na wyrzutni
    const g = b.mu / (R * R); if (v.clamp || F / m <= g * 1.001) { hold(v); v.gl = 1; return; } v.landed = null; v.emit('liftoff'); }
  else if (v.landed) { const g = b.mu / (R * R); if (F / m <= g * 1.01) { settle(v); v.gl = g / G0; return; } v.landed = null; v.legsUp = 1; v.emit('liftoff'); }
  // całkowanie (punkt środkowy)
  const ag = r => { const q = V.len(r); return V.mul(r, -b.mu / (q * q * q)); };
  const v1 = V.mad(v.v, V.add(a0, ag(v.r)), dt / 2), rm = V.mad(v.r, v.v, dt / 2), a1 = V.add(a0, ag(rm)); v.r = V.mad(v.r, v1, dt); v.v = V.mad(v.v, a1, dt);
  if (v.gl > v.peakG) v.peakG = v.gl;
  // zdarzenia aerodynamiczne
  if (v.q > v.qMax) { v.qMax = v.q; v.qT = v.met; } else if (!v.mq && v.met > 20 && v.kind === 'rocket' && v.q < v.qMax * .97 && v.qMax > 5000) { v.mq = 1; v.emit('maxq', { q: v.qMax }); }
  if (v.kind === 'rocket' && !v.safe && v.q * Math.sin(aoa) > (v.chA ? 1e9 : 14000) && h < 60e3) kill(v, 'Rozpad aerodynamiczny: zbyt duży kąt natarcia przy dużej prędkości');
  if (v.kind !== 'booster' && v.kind !== 'debris' && !(v.pay && v.pay.shield && v.shieldOn !== 0 && v.kind !== 'rocket') && v.heat > 1.8e5 && v.met > 60) { v.burn = (v.burn || 0) + dt; if (v.burn > 6) kill(v, 'Spłonął w atmosferze: brak osłony cieplnej'); }
  if (v.crew.length && v.gl > 14) { v.gT = (v.gT || 0) + dt; if (v.gT > 4) { kill(v, 'Przeciążenie zabiło załogę'); } }
  if (b.id !== 'earth' && b.atm && !b.solid && h < 0) kill(v, 'Zgnieciony przez ciśnienie atmosfery ' + b.gen);
  // grunt
  const hg = V.len(v.r) - b.R - (h < 30000 ? ter(b, v.r, v.t) : -1e5); v.hg = h < 30000 ? hg : h;
  if (hg <= 0 && v.met > 2 && !(F / m > b.mu / (R * R) && V.dot(vs, up) > -.3)) touch(v, hg);
}
function hold(v) { const f = P.frame(v.b, v.t), r = P.fromFix(f, v.fix); v.r = V.mul(r, v.b.R + (v.padH || 0)); v.v = P.surfVel(v.b, v.r); v.f = V.norm(v.r); v.s = P.fromFix(f, v.sfix); v.q = 0; v.hg = 0; }
function settle(v) { const f = P.frame(v.b, v.t); v.r = V.mul(P.fromFix(f, v.landed.d), v.landed.R); v.v = P.surfVel(v.b, v.r); v.f = P.fromFix(f, v.landed.f); v.s = P.fromFix(f, v.landed.s); v.sp = 0; v.hg = 0; v.q = 0; v.heat = 0; v.h = v.landed.R - v.b.R; v.gl = v.b.g / G0; v.Tsk += (290 - v.Tsk) * .01; }
function touch(v, hg) {
  const b = v.b, u = V.norm(v.r), vs = v.vsurf(), vd = -V.dot(vs, u), vh = V.len(V.mad(vs, u, vd)), tilt = Math.acos(clamp(V.dot(v.f, u), -1, 1)); const cap = v.kind === 'capsule' || v.kind === 'instr'; const okv = cap || v.rho > 20 ? 13 : v.legs ? 7 : 3, okh = cap ? 14 : v.kind === 'ship' ? 6 : 5;
  v.r = V.mad(v.r, u, -hg);
  if (v.kind === 'debris') { v.dead = 1; v.why = 'spadł'; return; }
  if (vd > okv || vh > okh || (!cap && tilt > 25 * DEG)) { kill(v, `Uderzenie w powierzchnię z prędkością ${Math.round(Math.hypot(vd, vh))} m/s`); return; }
  const f = P.frame(b, v.t), up = cap && b.id === 'earth' ? u : u, s = V.norm(V.mad(v.s, up, -V.dot(v.s, up))); v.landed = { d: P.toFix(f, u), R: V.len(v.r), f: P.toFix(f, up), s: P.toFix(f, s), vd, vh }; v.thr = 0; v.thrE = 0; v.on = 0; v.ap = null; v.om = [0, 0, 0]; v.chA = 0; v.chute = v.chute ? 9 : 0; settle(v); v.emit('landed', { vd, vh });
}
function kill(v, why) { if (v.dead) return; v.dead = 1; v.why = why; v.thrE = 0; v.emit('crash', { why }); }

// --- sterowanie położeniem ---
function turn(v, dir, dt, k) {
  const L = v.len(), wm = v.kind === 'rocket' ? clamp(9 / Math.sqrt(L), .8, 6) * DEG * (v.p > 2000 ? .8 : 1.6) : (v.kind === 'ship' ? 16 : 14) * DEG, al = wm * 1.2; let ang = V.ang(v.f, dir), ax = V.cross(v.f, dir); if (V.len(ax) < 1e-7) ax = ang > 1 ? v.s : [0, 0, 0]; else ax = V.norm(ax); const w = Math.min(wm * (k || 1), Math.sqrt(1.2 * al * ang), ang * 2.5); aim(v, V.mul(ax, w), al * 1.5, dt); return ang; }
function aim(v, wt, al, dt) { const d = V.sub(wt, v.om), l = V.len(d), mx = al * dt; v.om = l > mx ? V.mad(v.om, d, mx / l) : wt; const w = V.len(v.om); if (w > 1e-9) { const a = V.mul(v.om, 1 / w); v.f = V.norm(V.rot(v.f, a, w * dt)); v.s = V.rot(v.s, a, w * dt); v.s = V.norm(V.mad(v.s, v.f, -V.dot(v.s, v.f))); } }
function manual(v, dt) { const wm = (v.kind === 'rocket' && v.p > 2000 ? 3.5 : 12) * DEG, z = V.cross(v.f, v.s), i = v.inp; let w = V.add(V.add(V.mul(v.s, i[0] * wm), V.mul(z, i[1] * wm)), V.mul(v.f, i[2] * wm * 1.5)); aim(v, w, wm * 1.6, dt); }
const sasDir = v => { const u = V.norm(v.r), low = v.b.atm && v.h < v.b.atm.top * .6 || v.hg < 20000, vv = low ? v.vsurf() : v.v, n = V.norm(V.cross(v.r, v.v)); switch (v.sas) { case 'pro': return V.norm(vv); case 'retro': return V.norm(V.mul(vv, -1)); case 'norm': return n; case 'anti': return V.mul(n, -1); case 'rin': return V.norm(V.cross(v.v, n)).map(x => -x); case 'rout': return V.norm(V.cross(v.v, n)); case 'up': return u; case 'port': return v.sasV || null; case 'node': return v.node ? V.norm(v.node.dv) : null; } return null; };

// --- człony ---
let W = null; // bieżący świat (lista innych obiektów)
function drop(v) { // odrzuć najniższy człon
  if (v.st.length < 2) return false; const s = v.st.shift(), k = new Ves({ name: s.name, kind: s.land ? 'booster' : 'debris', bid: v.bid, r: v.r.slice(), v: V.mad(v.v, v.f, -2.2), t: v.t, f: v.f.slice(), s: v.s.slice(), om: v.om.slice(), st: [s], met: v.met, legs: s.land, T: 1, safe: 1, stageNo: v.stNo || 0 }); if (s.land) k.ap = { mode: 'boost', ph: 0 };
  v.r = V.mad(v.r, v.f, s.len); v.v = V.mad(v.v, v.f, .8); v.thrE = 0; v.on = 0; v.stNo = (v.stNo || 0) + 1; v.sepT = v.t; v.emit('sep', { s: s.name, land: s.land }); if (v.other) v.other(k); kindOf(v); return k;
}
function dropBo(v) { const b = v.bo; if (!b) return; v.bo = null; const x = V.cross(v.f, v.s); for (let i = 0; i < b.cnt; i++) { const a = i / b.cnt * P.TAU, o = V.add(V.mul(v.s, Math.cos(a)), V.mul(x, Math.sin(a))); const st = Object.assign({}, b, { rem: 6 }); const k = new Ves({ name: b.name, kind: b.land ? 'booster' : 'debris', bid: v.bid, r: V.mad(v.r, o, (v.cur.d + b.d) / 2 + .3), v: V.add(V.mad(v.v, o, 4 + i), V.mul(v.f, -1.5)), t: v.t, f: v.f.slice(), s: v.s.slice(), om: V.mul(V.cross(v.f, o), b.land ? 0 : -.05), st: [st], met: v.met, legs: b.land, T: 1, safe: 1, side: i + 1 }); if (b.land) k.ap = { mode: 'boost', ph: 0 }; if (v.other) v.other(k); } v.emit('bosep', { land: b.land }); }
function kindOf(v) { if (v.st.length > 1) { v.kind = 'rocket'; return; } const p = v.pay; if (!p) return; v.kind = v.fa ? 'rocket' : { capsule: 'capsule', selena: v.sm ? 'capsule' : 'lander2', ship: 'ship', lander: 'lander', instr: 'capsule', probe: 'probe', sat: 'sat', scope: 'sat', mod: p.core ? 'sat' : 'mod' }[p.kind]; v.legs = p.legs && !(p.kind === 'selena' && v.sm) ? 1 : 0; if (p.kind === 'lander' && v.shieldOn === undefined) v.shieldOn = 1; v.safe = v.kind !== 'rocket'; }
function jettison(v) { if (v.fa) { const f = v.fa; v.fa = null; v.emit('fairing', { f }); } if (v.les) { v.les = 0; v.emit('les'); } kindOf(v); }
function ignite(v) { const s = v.cur; if (!s || s.prop <= 0 || !s.F1) return false; if (v.on) return true; if (s.rem <= 0) { v.emit('noign'); return false; } s.rem--; v.on = 1; if (v.bo && !v.bo.lit) v.bo.lit = 1; const E = s.e && D.ENG[s.e], rel = 1 - (1 - (E ? E.rel : .998)) * (v.risk === undefined ? 1 : v.risk); for (let i = 0; i < s.n && !v.safeSim; i++) if (SIM.rnd() > rel) { s.dead = Math.min(1, s.dead + 1 / s.n); v.emit('engout', { n: Math.round(s.dead * s.n), of: s.n }); } if (s.dead >= 1 && v.landed !== 'pad' && !(v.ap && /ascent|hop/.test(v.ap.mode))) { s.dead = 0; v.emit('relit'); } v.emit('ign', { s: s.name, n: s.n }); return true; }
function cut(v) { if (v.on) { v.on = 0; v.thr = 0; v.emit('cut'); } }
function abort(v) { if (!v.les && !(v.pay && v.pay.les)) return false; const s = v.st.pop(), old = new Ves({ name: 'Rakieta', kind: 'debris', bid: v.bid, r: v.r.slice(), v: v.v.slice(), t: v.t, f: v.f.slice(), s: v.s.slice(), st: v.st, bo: v.bo, T: 1, met: v.met, boom: 1 }); const L = v.len() ; v.r = V.mad(v.r, v.f, L); v.st = [s]; v.bo = null; v.fa = null; v.sm = 0; v.landed = null; v.clamp = 0; v.lesT = v.les ? 3.2 : 0; v.les = 0; v.on = 0; v.thrE = 0; v.aborted = 1; v.T = 1; dropSM(v); v.ap = { mode: 'reentry' }; v.emit('abort'); if (v.other) v.other(old); return true; }
function dropSM(v) { const p = v.pay, s = v.cur; if (!p || !p.sm && p.kind !== 'capsule' && p.kind !== 'selena' || v.sm) return; v.sm = 1; s.dry -= p.sm || 2000; s.prop = 0; s.F1 = 0; v.on = 0; v.thrE = 0; v.kind = 'capsule'; v.legs = 0; v.emit('smsep'); }

// --- autopiloty ---
const horizOf = (v, N) => V.norm(V.cross(N, V.norm(v.r)));
function reserveFor(s) { const dv = s.k === 'core' || !s.hot ? 2050 : 2500; return s.dry * (Math.exp(dv / ((s.I0 + s.I1) / 2 * G0)) - 1); }
const AP = {
  // start i wejście na orbitę: ap={N, rT (promień perygeum), aT (półoś), ge (końcowe pochylenie 1. członu)}
  ascent(v, dt) {
    const a = v.ap, b = v.b, u = V.norm(v.r), h = v.h || v.alt(), s = v.cur; if (v.T < 0) return; const hz = horizOf(v, a.N), vr = V.dot(v.v, u), vh = V.dot(v.v, hz), vn = V.dot(v.v, a.N), R = V.len(v.r), vs = v.vsurf(), sp = V.len(vs), m = v.mass();
    if (v.fa || v.les) { const lim = b.id === 'earth' ? 108e3 : 1e3; if (h > lim && v.heat < 1500) jettison(v); }
    if (v.bo && v.bo.lit) { const lim = v.bo.land ? reserveFor(v.bo) : 0; if (v.bo.prop <= lim) dropBo(v); }
    // koniec członu
    const last = v.st.length === 1; if (s.land && v.bo == null && !a.meco && s.prop <= reserveFor(s) && v.on) { cut(v); a.meco = v.t; v.emit('meco'); }
    if (s.prop <= 0 && !a.meco) { v.on = 0; v.thr = 0; a.meco = v.t; v.emit('meco'); }
    if (a.meco) { if (v.t - a.meco > 1.6 && !last) { drop(v); a.meco = 0; a.ign = v.t + (v.crew.length ? 3 : 2.4); a.first = 0; a.T = 0; a.up = 1; } else if (last) { v.ap = null; v.emit('apfail'); return; } }
    if (!v.on && !a.meco && v.t >= (a.ign || 0)) { if (!ignite(v)) { if (s.prop > 0 || last) { v.ap = null; v.emit('apfail'); return; } } v.thr = 1; }
    // docelowa prędkość
    const rT = a.rT, vT = Math.sqrt(b.mu * (2 / rT - 1 / a.aT)); let dir;
    if (!a.up && b.id === 'earth') { const h0 = 350, H = 78e3, x = clamp((h - h0) / (H - h0), 0, 1), g = (90 - (90 - a.ge) * Math.pow(x, .55)) * DEG; dir = V.add(V.mul(hz, Math.cos(g)), V.mul(u, Math.sin(g))); if (h > 5000) dir = V.norm(V.mad(dir, a.N, clamp(-vn / 1500, -.08, .08)));
      if (sp > 60 && v.q > 1500) { const vd = V.norm(vs), mx = (v.q > 15e3 ? 2.5 : v.q > 4000 ? 5 : 10) * DEG, an = V.ang(vd, dir); if (an > mx) dir = V.norm(V.rot(vd, V.norm(V.cross(vd, dir)), mx)); }
      const g0 = b.mu / R / R; let th = 1; if (v.q > 26e3) th = clamp(1 - (v.q - 26e3) / 14e3, .62, 1); const lim = (v.crew.length ? 3.6 : 4.8) * G0, am = v.F / Math.max(m, 1) / Math.max(v.thrE, .05); if (am > lim) th = Math.min(th, lim / am); if (v.bo && v.bo.k === 'core' && v.met > 18) th = Math.min(th, .55); v.thr = Math.max(th, s.min); }
    else {
      const F = s.F1 * (1 - s.dead), aLim = b.id === 'earth' ? 1e9 : Math.max(2.5 * b.g, 1.2, s.min * F / m), am = Math.min(F / m, aLim), dvh = vT - vh; const alt0 = h - (v.hg || 0);
      if (b.id !== 'earth' && (v.hg < 120 || (a.v0 = a.v0 || 0, sp < 25 && v.hg < 600))) { dir = u; v.thr = 1; }
      else {
        // czas do odcięcia z równania rakietowego przez kolejne człony
        const sinp = a.sp || .2, need = Math.max(5, dvh) / Math.max(.55, Math.sqrt(1 - sinp * sinp)); let T = 0, q = need, mm = m; for (let i = 0; i < v.st.length && q > 0; i++) { const z = v.st[i]; if (!z.F1 || !z.prop) { mm -= z.dry + z.prop; continue; } const ve = z.I1 * G0, dv = ve * Math.log(mm / (mm - z.prop)), md = mdot(z) * (1 - z.dead || 1), use = Math.min(q, dv); T += (mm - mm * Math.exp(-use / ve)) / md; q -= dv; mm -= z.prop + z.dry; if (q > 0) T += 4; } if (q > 0) T += q / Math.max(am, 1); if (b.id !== 'earth') T = Math.max(T, need / am); T = Math.max(T, 1);
        const y = R - rT; if (T > 8 || a.BB === undefined) { a.BB = (12 * y + 6 * vr * T) / (T * T * T); a.AA = -vr / T - a.BB * T / 2; } const ge = b.mu / (R * R) - vh * vh / R; let sn = (a.AA + ge) / am; const mxp = a.lim || (b.id === 'earth' ? .72 : .93); sn = clamp(sn, -.45, mxp); a.sp = sn; a.Tgo = T; const lat = clamp(-vn / Math.max(T, 8) * 1.6 / am, -.35, .35), c = Math.sqrt(Math.max(.05, 1 - sn * sn - lat * lat)); dir = V.norm(V.add(V.add(V.mul(hz, c), V.mul(u, sn)), V.mul(a.N, lat)));
        const lim = b.id === 'earth' ? (v.crew.length ? 3.6 : 4.8) * G0 : aLim; v.thr = F / m > lim ? clamp(lim / (F / m), s.min, 1) : 1; if (dvh < am * v.thr * 1.5) v.thr = Math.max(s.min, .35);
        const E = V.dot(v.v, v.v) / 2 - b.mu / R, Et = -b.mu / (2 * a.aT); if (E >= Et - (v.F / m) * V.len(v.v) * dt * .5) { cut(v); v.ap = null; v.thrE = 0; v.inOrbit = 1; v.emit('seco'); v.sas = 'pro'; return; }
        if (vr < -200 && h < 90e3 && b.id === 'earth') { v.ap = null; v.emit('apfail'); return; } }
    }
    turn(v, dir, dt);
  },
  // wykonanie manewru
  node(v, dt) {
    const n = v.node; if (!n) { v.ap = null; return; } const s = v.cur, dv = V.len(n.dv), dir = V.mul(n.dv, 1 / (dv || 1)); const am = s.F1 * (1 - s.dead) / v.mass();
    if (!s.F1 || s.prop <= 0) { if (v.st.length > 1) { if (v.on || !v.ap.w) { v.on = 0; v.ap.w = v.t + 3; if (v.fa || v.les) jettison(v); drop(v); } if (v.t < v.ap.w) return; v.ap.w = 0; } else { v.emit('nodeend', { left: dv, dry: 1 }); v.node = null; v.ap = null; v.thr = 0; v.on = 0; return; } return; }
    if (dv < 2.5 && v.t >= n.t - .5 && !v.on && !(v.ap.fired)) { v.v = V.add(v.v, n.dv); s.prop = Math.max(0, s.prop - v.mass() * dv / 2200); v.emit('nodeend', { left: 0, rcs: 1 }); v.node = null; v.ap = null; v.sas = 'pro'; return; }
    const tb = burnTime(v, dv), t0 = n.t - tb / 2; v.ap.t0 = t0; v.ap.tb = tb; const ang = turn(v, dir, dt);
    if (v.t >= t0 && (dv >= 2.5 || v.ap.fired)) { if (!v.on) { if (ang > 6 * DEG && !v.ap.fired) return; if (!ignite(v)) { if (v.st.length > 1 && s.rem <= 0) { drop(v); return; } v.ap = null; return; } v.ap.fired = 1; } v.thr = dv < am * 1.2 ? Math.max(s.min, .15) : 1; }
    if (v.on && v.thrE > 0) { const d = v.F / v.mass() * dt; const nd = V.mad(n.dv, v.f, -d); if (V.dot(nd, n.dv) <= 0 || V.len(nd) < .05 || (V.len(nd) > dv && dv < 2)) { cut(v); v.thrE = 0; v.emit('nodeend', { left: V.len(nd) }); v.node = null; v.ap = null; v.sas = 'pro'; return; } n.dv = nd; }
  },
  // pierwszy człon wraca
  boost(v, dt) {
    const a = v.ap, s = v.cur, b = v.b, u = V.norm(v.r), vs = v.vsurf(), sp = V.len(vs), vd = V.dot(vs, u), h = v.h || v.alt(), ret = V.mul(vs, -1 / (sp || 1)), hg = v.hg || h; let dir = ret;
    if (a.ph === 0) { a.w = a.w || v.t + 4; if (v.t < a.w) return; if (h < 63e3 && vd < 0) a.ph = 1; if (h > 70e3) dir = V.norm(V.add(ret, V.mul(u, .35))); }
    const lr = s.dry * .25; const n3 = s.n >= 20 ? .4 : Math.min(1, 3 / s.n), n1 = Math.ceil(s.n * .1) / s.n;
    if (a.ph === 1) { if (sp > 950 && s.prop > lr && h > 18e3) { if (!v.on) { ignite(v); v.emit('entry'); } v.thr = n3; } else { if (v.on) cut(v); a.ph = 2; } }
    if (a.ph === 2) { landTrig(v, a, n1); }
    if (a.ph === 3) { landCtl(v, a, dt, n3); return; }
    turn(v, dir, dt, 1.5);
  },
  // lądowanie na silnikach (Księżyc, Mars, statek)
  land(v, dt) {
    if (v.ap.tg) { AP.landAt(v, dt); return; }
    const a = v.ap, b = v.b, vs = v.vsurf(), sp = V.len(vs), u = V.norm(v.r), ret = V.mul(vs, -1 / (sp || 1)), p = v.pay, vd = V.dot(vs, u); a.ph = a.ph || 2; let dir = ret;
    if (v.st.length > 1 && v.hg < 60e3 && v.cur.prop <= 0) drop(v);
    if (a.ph === 2) {
      if (b.atm && v.kind === 'ship' && v.rho > 1e-6 && v.sp > 60) { const e = V.norm(V.mad(u, vs, -vd / (sp * sp))); dir = V.norm(V.add(V.mul(e, .94), V.mul(ret, -.34))); }
      if (v.kind === 'lander' && b.atm) { if (!v.chute && v.mach < 1.9 && v.hg < b.atm.H * 1.1 && v.rho > .001) { v.chute = 1; v.chA = b.id === 'mars' ? 190 : 25; v.emit('chute'); } if (v.chute === 1 && v.shieldOn && v.mach < 1) { v.shieldOn = 0; v.cur.dry -= 180; v.emit('shield'); } if (v.chute === 1 && v.hg < (b.id === 'mars' ? 1700 : 900)) { v.chute = 2; v.chA = 0; v.shieldOn = 0; v.emit('chutecut'); } if (v.chute < 2) { turn(v, dir, dt, 1.5); return; } }
      landTrig(v, a, 1);
      if (a.ph === 2) { turn(v, dir, dt, 1.5); return; }
    }
    landCtl(v, a, dt, 1);
  },
  reentry(v, dt) {
    const b = v.b, vs = v.vsurf(), sp = V.len(vs), u = V.norm(v.r); let dir = V.mul(vs, -1 / (sp || 1)); if (!v.sm && v.pay && (v.h < b.atm.top + 20e3 || v.aborted)) dropSM(v);
    if (v.lesT > 0) { turn(v, V.norm(V.mad(u, v.s, .15)), dt); return; } if (v.aborted && v.met - (v.abM = v.abM || v.met) < 8) dir = v.f;
    if (!v.chute && v.mach < .85 && v.hg < 8500 && V.dot(vs, u) < -5) { v.chute = 1; v.chA = v.mass() * .008; v.emit('drogue'); } if (v.chute === 1 && v.hg < 2600) { v.chute = 2; v.emit('chute'); } if (v.chute === 2) { v.chA = Math.min(v.mass() * .34, v.chA + v.mass() * .34 * dt / 6); } if (v.chute) dir = u;
    turn(v, dir, dt, 1.2);
  }
};
function burnTime(v, dv) { let m = v.mass(), T = 0; for (const s of v.st) { if (!s.F1) { m -= s.dry + s.prop; continue; } const ve = s.I1 * G0, c = ve * Math.log(m / (m - s.prop)), u = Math.min(c, dv); T += (m - m * Math.exp(-u / ve)) / (mdot(s) * (1 - s.dead || 1)); dv -= u; if (dv <= 0) break; m -= s.dry + s.prop; } return T; }
// przewidywane hamowanie do zera: zwraca wysokość, na której prędkość ~0
function stopH(v, u, wantX) {
  const b = v.b, s = v.cur, up = V.norm(v.r), vs = v.vsurf(); let vv = V.dot(vs, up), hv = V.mad(vs, up, -vv), vh = V.len(hv), R = V.len(v.r), m = v.mass(), x = 0, pr = s.prop, t = 0; const md = mdot(s) * u * (1 - s.dead); const lim = b.R - 12000; let n = 0; const CdA = dragCdA(v.kind === 'ship' ? Object.assign(Object.create(v), { kind: 'booster' }) : v, .5, 0);
  while (n++ < 500) { const sp = Math.hypot(vv, vh); if (sp < 3 || vv > 0 && sp < 60 || R < lim) break; const at = P.atmo(b, R - b.R); const F = pr > 0 || wantX ? u * (1 - s.dead) * sectionThrust(s, at.p) : 0; const a = F / m + .5 * at.rho * sp * sp * CdA / m, g = b.mu / (R * R) - vh * vh / R; const dt = clamp(sp / Math.max(a, .5) * .03, .04, 4); vv += (-a * vv / sp - g) * dt; vh += -a * vh / sp * dt; R += vv * dt; x += vh * dt * b.R / R; m -= md * dt; pr -= md * dt; t += dt; }
  if (vh > 60 && n > 499) return -1e5; let tr = 0; if (SIM.terrain && b.solid && b.id !== 'earth') { let d = up; if (x > 10) d = V.rot(up, V.norm(V.cross(v.r, v.v)), x / b.R); const w = P.frame(b, v.t + t); tr = SIM.terrain(b, P.toFix(w, d)); } v._stopX = x; return R - b.R - tr;
}
function landTrig(v, a, mx) { if (V.dot(v.vsurf(), v.r) > 0) return; a.nx = a.nx || 0; if (v.t < a.nx) return; a.nx = v.t + .2; const u = mx * (v.kind === 'booster' ? .72 : v.kind === 'ship' ? .3 : .84); if (v.kind === 'booster' && v.h > 12e3) return; if (v.kind === 'ship' && v.b.atm && (v.h > 20e3 || v.sp > 1200)) return; const H = stopH(v, u, 1); const mg = v.kind === 'ship' && v.b.atm ? 130 + v.sp * 3.2 : v.kind === 'booster' ? 15 : 60 + v.sp * .25; if (H < mg) { if (ignite(v)) { a.ph = 3; a.u = u; v.emit('landburn'); } } }
function landCtl(v, a, dt, mx) {
  const s = v.cur, b = v.b, u = V.norm(v.r), vs = v.vsurf(), sp = V.len(vs), vd = V.dot(vs, u), hv = V.mad(vs, u, -vd), vh = V.len(hv), m = v.mass(), R = V.len(v.r), g = b.mu / (R * R), hg = Math.max(v.hg, 0), F = sectionThrust(s, v.p || 0) * (1 - s.dead); let dir = V.mul(vs, -1 / (sp || 1));
  if (s.prop <= 0) { v.thr = 0; v.on = 0; turn(v, u, dt); return; } if (!v.on) ignite(v);
  if (sp > 28 && !(hg < 120 && vh < 12)) { if (v.t > (a.n2 || 0)) { a.n2 = v.t + .25; let lo = Math.max(s.min, .02), hi = mx; const tg = v.kind === 'booster' ? 8 : 80; for (let i = 0; i < 9; i++) { const c = (lo + hi) / 2; if (stopH(v, c) < tg) lo = c; else hi = c; } a.u = hi; if (v.kind !== 'booster' && hi < s.min * 1.05 && stopH(v, s.min) > tg + 250 + sp * 2) { v.thr = 0; v.on = 0; v.thrE = 0; a.ph = 2; a.nx = v.t + 2; return; } } v.thr = a.u; const vg = v.kind === 'booster' || b.atm ? .0 : 0; dir = V.norm(V.mad(dir, u, vg)); turn(v, dir, dt, 1.6); return; }
  // końcówka: pionowe zejście i wygaszenie prędkości poziomej
  a.fin = 1; const am = F / m, minA = am * s.min, tw = v.kind === 'booster' && minA > g * .98; let vt = -clamp(tw ? Math.sqrt(2 * Math.max(.1, hg) * (minA * 1.12 - g)) : Math.min(.22 * hg, Math.sqrt(2 * Math.max(.15, am * .82 - g) * hg)) + .7, tw ? .5 : .9, 24); if (!tw && vh > 1.6 && hg < 12 + vh * 6) vt = hg < 12 ? .6 : -.3; const ax = V.mul(hv, -.7), al = Math.min(V.len(ax), g * .45 + 1); const av = clamp((vt - vd) * 1.5 + g, .15 * g, am); const c = V.add(V.mul(u, Math.max(av, g * .5)), V.len(ax) > 0 ? V.mul(V.norm(ax), hg < 1.2 ? 0 : Math.min(al, Math.max(av, g * .5) * (hg < 8 ? .18 : .5))) : [0, 0, 0]); turn(v, V.norm(c), dt, 1.2); v.thr = clamp(av / am / Math.max(.6, V.dot(v.f, u)), s.min, mx); if (vd > 1) v.thr = s.min; if (v.kind !== 'booster' && am * s.min > g * .9) { const lo = vt - .35 - g * .4, hiV = vt + .35; a.pu = vd < lo ? 1 : vd > hiV ? 0 : a.pu; if (!a.pu) v.thr = 0; }
}
function control(v, dt) { if (v.trn) v.trn = null; if (v.dead) return; if (v.trI && (v.trI[0] || v.trI[1] || v.trI[2])) { const i = v.trI, k = v.trI[3] || .16; v.trn = V.mul(V.add(V.add(V.mul(V.cross(v.f, v.s), i[0]), V.mul(v.s, i[1])), V.mul(v.f, i[2])), k); } if (v.hold > 0) { v.hold -= dt; } if (v.ap && AP[v.ap.mode]) { AP[v.ap.mode](v, dt); return; } if (v.kind === 'debris') { aim(v, v.om, 0, dt); return; } if (v.landed) return; const i = v.inp; if (i[0] || i[1] || i[2]) { manual(v, dt); if (v.sas !== 'hold') v.sas = 'hold'; return; } const d = sasDir(v); if (d) turn(v, d, dt); else aim(v, [0, 0, 0], .2, dt); }

// --- start z wyrzutni ---
function onPad(ds, t, o) { const k = build(ds), f = P.frame(B.earth, t), st = P.site, d = P.llDir(st.lat, st.lon), east = V.norm([-Math.sin(st.lon), 0, Math.cos(st.lon)]); const v = new Ves(Object.assign({ name: ds.n, st: k.st, bo: k.bo, fa: k.fa, les: k.les, t, T: -10, landed: 'pad', clamp: 1, fix: d, sfix: east, design: ds }, o)); hold(v); kindOf(v); v.sas = 'up'; return v; }
function target(v, h, inc, N, apH) { // cel wejścia na orbitę
  const b = v.b, rp = b.R + h, ra = b.R + (apH || h); if (!N) { const f = P.frame(b, v.t), u = V.norm(v.r), e = V.norm(V.cross(b.pole, u)), n = V.cross(u, e), lat = Math.asin(V.dot(u, b.pole)); const vt = Math.sqrt(b.mu / rp), az = P.azFor(Math.max(inc === undefined ? Math.abs(lat) : inc, Math.abs(lat) + 1e-4), lat); const hz = V.add(V.mul(e, Math.sin(az)), V.mul(n, Math.cos(az))); N = V.norm(V.cross(u, hz)); } return { mode: 'ascent', N, rT: rp, aT: (rp + ra) / 2, ge: 24 }; }
// próba na sucho: czy projekt doleci i ile paliwa zostanie. Dobiera program pochylenia.
function dry(ds, tg, t) {
  let best = null; const run = (ge, rec) => { const v = onPad(ds, t || 0, { safeSim: 1 }); v.crew = D.PAY[ds.pay].crew ? [1] : []; v.ap = target(v, tg.h, tg.i === undefined ? undefined : tg.i, tg.N, tg.ap); v.ap.ge = ge; v.T = 0; v.clamp = 0; v.thr = 1; ignite(v); v.met = .01; const pr = []; let mq = 0; const dt = .1, ev = []; let n = 0; while (v.ap && !v.dead && v.met < 1500 && n++ < 20000) { const d = v.met < 170 ? dt : .25; control(v, d); step(v, d); if (n > 60 && v.landed === 'pad') return { ok: 0, why: 'Za mały ciąg: rakieta nie oderwie się od wyrzutni', dv: -9e9, ge }; if (rec && n % 20 === 0) pr.push([v.met, v.h, v.sp, v.q, v.gl]); for (const e of v.ev) ev.push(e); v.ev.length = 0; }
    const ok = v.inOrbit && !v.dead, el = P.elems(v.b.mu, v.r, v.v); return { ok: ok && el.rp > v.b.R + Math.min(120e3, tg.h * .6), dv: ok ? v.dvLeft(1) : V.len(v.v) - 9e4, ge, ev, pr, v, el, why: v.why || (ok ? '' : 'Zabrakło paliwa przed osiągnięciem orbity'), q: v.qMax, g: v.peakG, met: v.met }; };
  for (const ge of [8, 16, 24, 32, 40, 50]) { const q = run(ge); if (!best || q.dv > best.dv) best = q; if (q.why && q.dv < -8e9) return q; } let w = 4; for (let i = 0; i < 2; i++) { for (const g of [best.ge - w, best.ge + w]) { const q = run(g); if (q.dv > best.dv) best = q; } w /= 2; } return run(best.ge, 1);
}
Object.assign(SIM, { turnTo: turn, build, totals, cost, Ves, step, control, onPad, target, dry, drop, dropBo, jettison, ignite, cut, abort, dropSM, kindOf, kill, burnTime, stopH, reserveFor, settle, hold, ter, mdot, sectionThrust, AP });
G.SIM = SIM; if (typeof module !== 'undefined') module.exports = SIM;
})(typeof window !== 'undefined' ? window : globalThis);
