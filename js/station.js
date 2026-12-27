// Stacja kosmiczna: położenie, porty, plan spotkania na orbicie, dokowanie. Bez grafiki, działa też w Node.
(function (G) {
'use strict';
const P = G.PH || require('./phys.js'), D = G.DATA || require('./data.js'), S = G.SIM || require('./sim.js');
const { V, B, clamp, DEG } = P;
// układ stacji: y wzdłuż modułu głównego. Porty 0 i 5 dla statków, 1-4 dla modułów.
const PORTS = [[[0, 5, 0], [0, 1, 0]], [[2.75, 3, 0], [1, 0, 0]], [[0, 3, 2.75], [0, 0, 1]], [[-2.75, 3, 0], [-1, 0, 0]], [[0, 3, -2.75], [0, 0, -1]], [[0, -5, 0], [0, -1, 0]]];
const HOLD = 40, RCS = .3;

class Station {
  // o = {r, v, t, f, s, mods:[{id, p}]}; busy = porty zajęte przez statki
  constructor(o, busy) { Object.assign(this, o); this.busy = busy || []; this.z = V.cross(this.s, this.f); this.W = V.norm(V.cross(o.r, o.v)); this.b = B.earth; }
  at(t) { return P.kepler(this.b.mu, this.r, this.v, t - this.t); }
  dir(q) { return V.add(V.add(V.mul(this.s, q[0]), V.mul(this.f, q[1])), V.mul(this.z, q[2])); }
  loc(d) { return [V.dot(d, this.s), V.dot(d, this.f), V.dot(d, this.z)]; }
  port(i) { return { p: this.dir(PORTS[i][0]), a: this.dir(PORTS[i][1]) }; }
  used(i) { return this.busy.includes(i) || this.mods.some(m => m.p && m.p === i); }
  freePort(kind) { return (kind === 'mod' ? [1, 2, 3, 4] : [0, 5]).find(i => !this.used(i)); }
  // bryły do wykrywania zderzeń: [środek, oś, pół długości, promień]
  solids() { const L = [[[0, 0, 0], [0, 1, 0], 4.5, 2.05]]; for (const m of this.mods) if (m.p) { const q = PORTS[m.p], l = D.PAY[m.id].len, h = l / 2; L.push([q[0].map((x, k) => x + q[1][k] * h), q[1], h - .1, 2]); } for (const i of this.busy) { const q = PORTS[i]; L.push([q[0].map((x, k) => x + q[1][k] * 4.4), q[1], 2.8, 1.95]); } return L; }
}
// położenie statku względem portu: d = odległość wzdłuż osi, lat = odchylenie w bok, vc = prędkość zbliżania
function rel(sta, v, i) { const s = sta.at(v.t), q = sta.port(i), n = V.sub(V.sub(V.mad(v.r, v.f, v.len()), s.r), q.p), vv = V.sub(v.v, s.v), d = V.dot(n, q.a), lat = V.mad(n, q.a, -d); return { s, q, n, vv, d, lat, l: V.len(lat), vc: -V.dot(vv, q.a), ang: V.ang(v.f, V.mul(q.a, -1)), rng: V.len(n) }; }
function pose(sta, v) { const s = sta.at(v.t), q = sta.port(v.dk.p); v.f = V.mul(q.a, -1); v.s = Math.abs(V.dot(q.a, sta.f)) > .5 ? sta.s.slice() : sta.f.slice(); v.r = V.mad(V.add(s.r, q.p), v.f, -v.len()); v.v = s.v; v.om = [0, 0, 0]; v.h = v.hg = v.alt(); v.gl = 0; v.q = 0; v.p = v.rho = v.heat = 0; v.sp = V.len(v.v); }

// --- spotkanie na orbicie ---
// pierwszy impuls: orbita transferowa kończąca się 250 m od stacji
function rdv(st, sta, real) {
  const b = st.b, el = P.elems(b.mu, st.r, st.v); if (el.e > .3) return null; const T = el.T, s0 = sta.at(st.t), Ts = P.elems(b.mu, s0.r, s0.v).T, Tm = (T + Ts) / 2, off = V.mul(sta.f, 250); let best = null;
  const go = (dt, tof) => { const s = P.kepler(b.mu, st.r, st.v, dt), g = sta.at(st.t + dt + tof), L = P.lambert(b.mu, s.r, V.add(g.r, off), tof, el.W); if (!L) return null; const d1 = V.sub(L.v1, s.v), d2 = V.sub(g.v, L.v2); const e = P.elems(b.mu, s.r, L.v1); if (e.rp < b.R + 140e3 || e.e > .4) return null; return { dt, tof, d1, d2, c: V.len(d1) + V.len(d2) + dt / T * (real ? 14 : 1.5) }; };
  const turn = Math.abs(T - Ts) > 12 ? Math.min(40, Math.ceil(1.1 * Ts / Math.abs(T - Ts)) + 1) : 3;
  for (let i = 0; i <= turn * 40; i++) { const dt = 90 + i * T / 40, s = P.kepler(b.mu, st.r, st.v, dt); for (const f of [.3, .4, .45, .55, .62, .8]) { const tof = Tm * f, g = sta.at(st.t + dt + tof); let a = Math.atan2(V.dot(V.cross(s.r, g.r), el.W), V.dot(s.r, g.r)); if (a < 0) a += P.TAU; if (Math.abs(a / P.TAU - f) > .07) continue; const q = go(dt, tof); if (q && (!best || q.c < best.c)) best = q; } }
  if (!best) return null; let a = T / 40, c = Tm * .04; for (let n = 0; n < 40; n++) { let im = 0; for (const [x, y] of [[a, 0], [-a, 0], [0, c], [0, -c]]) { if (best.dt + x < 60) continue; if (Math.abs((best.tof + y) / Tm - .5) < .03) continue; const q = go(best.dt + x, best.tof + y); if (q && q.c < best.c) { best = q; im = 1; } } if (!im) { a /= 2; c /= 2; } }
  return { t: st.t + best.dt, dv: best.d1, name: 'Dolot do stacji', arr: st.t + best.dt + best.tof, tot: V.len(best.d1) + V.len(best.d2) };
}
const aim = (sta, t) => { const g = sta.at(t); return { r: V.mad(g.r, sta.f, 250), v: g.v }; };
function correct(st, sta, arr) { const dt = 45, tof = arr - st.t - dt; if (tof < 100) return null; const s = P.kepler(st.b.mu, st.r, st.v, dt), L = P.lambert(st.b.mu, s.r, aim(sta, arr).r, tof, V.norm(V.cross(st.r, st.v))); return L && { t: st.t + dt, dv: V.sub(L.v1, s.v), name: 'Poprawka kursu' }; }
function brake(st, sta, arr) { const s = P.kepler(st.b.mu, st.r, st.v, arr - st.t); return { t: arr, dv: V.sub(aim(sta, arr).v, s.v), name: 'Hamowanie przy stacji' }; }
// chwila startu: kosmodrom przechodzi pod płaszczyzną orbity stacji, lot na północny wschód
function window(site, t0, W) { const f = t => V.dot(P.fromFix(P.frame(B.earth, t), P.llDir(site.lat, site.lon)), W); let a = f(t0); for (let i = 1; i < 1600; i++) { const t = t0 + i * 60, c = f(t); if (a * c <= 0) { const r = P.fromFix(P.frame(B.earth, t), P.llDir(site.lat, site.lon)), h = V.cross(W, r); if (V.dot(h, B.earth.pole) > 0) { let lo = t - 60, hi = t; for (let k = 0; k < 30; k++) { const m = (lo + hi) / 2; if (f(lo) * f(m) <= 0) hi = m; else lo = m; } return hi; } } a = c; } return t0 + 600; }

// --- autopilot dokowania ---
const push = (v, dv, k, mx) => { let a = V.mul(dv, k); const l = V.len(a); if (l > mx) a = V.mul(a, mx / l); v.trn = l > .004 ? a : null; };
S.AP.dock = function (v, dt) {
  const a = v.ap, sta = S.sta; if (!sta) { v.ap = null; return; } const q = rel(sta, v, a.p), ax = q.q.a; v.thr = 0; S.turnTo(v, V.mul(ax, -1), dt); a.ph = a.ph || 0;
  if (a.ph === 0) { const ld = q.l > 1 ? V.mul(q.lat, 1 / q.l) : v.s; let tg = V.mul(ax, HOLD); if (q.d < 28) tg = q.l < 32 ? V.add(V.mul(ax, Math.max(q.d, -60)), V.mul(ld, 48)) : V.add(V.mul(ax, HOLD + 6), V.mul(ld, 44)); const e = V.sub(tg, q.n), d = V.len(e), sp = Math.min(clamp(d * .03 + .4, .3, 14), Math.sqrt(2 * RCS * .45 * d)); push(v, V.sub(V.mul(e, sp / (d || 1)), q.vv), 1.4, RCS); if (d < 1.2 && q.d > 30 && V.len(q.vv) < .2 && q.ang < 1.5 * DEG) a.ph = 1; }
  else { const sp = clamp(q.d * .04, .14, .9), c = V.mul(q.lat, -.3), l = V.len(c); let vt = V.mul(ax, q.l > .25 + q.d * .06 ? 0 : -sp); vt = V.add(vt, l > .3 ? V.mul(c, .3 / l) : c); push(v, V.sub(vt, q.vv), 1.6, RCS); if (q.l > 6 || q.d < -.6) a.ph = 0; }
};
S.AP.undock = function (v, dt) { const a = v.ap, sta = S.sta; if (!sta) { v.ap = null; return; } const q = rel(sta, v, a.p), ax = q.q.a; v.thr = 0; S.turnTo(v, V.mul(ax, -1), dt); if (q.d > 75) { v.ap = null; v.sas = 'hold'; v.away = 1; v.emit('away'); return; } push(v, V.sub(V.add(V.mul(ax, clamp(.25 + q.d * .06, .25, 2)), V.mul(q.lat, -.1)), q.vv), 1.4, RCS); };
// styk z portem albo zderzenie. Zwraca 'dock', 'hit', 'crash' lub ''
function touch(sta, v, vmax) {
  const s = sta.at(v.t), dc = V.dist(v.r, s.r); if (dc > 60) return ''; const vk = v.pay && v.pay.kind === 'mod' ? 'mod' : 'ship', cand = vk === 'mod' ? [1, 2, 3, 4] : [0, 5]; if (v.st.length === 1 && !v.away && (vk === 'mod' || v.pay && v.pay.port)) for (const i of cand) { if (sta.used(i)) continue; const q = rel(sta, v, i); if (q.d < .1 && q.d > -.5 && q.l < .4 && q.ang < 7 * DEG && q.vc > .01 && q.vc < vmax) return { k: 'dock', p: i, vc: q.vc }; }
  const L = v.len(), R = v.st[0].d / 2, vv = V.sub(v.v, s.v); for (const [c, a, h, r] of sta.solids()) for (let i = 0; i <= 8; i++) { const x = i / 8, rs = i === 8 ? .4 : v.kind === 'capsule' || x > .85 ? R * (1 - .6 * x) : R, w = sta.loc(V.sub(V.mad(v.r, v.f, Math.min(L - rs, x * L)), s.r)), d = V.sub(w, c), y = V.dot(d, a), rv = V.mad(d, a, -y), rr = V.len(rv), dy = Math.abs(y) - h, dr = rr - r, sd = Math.hypot(Math.max(dy, 0), Math.max(dr, 0)) + Math.min(Math.max(dy, dr), 0); if (sd < rs - .02) { let n = dr > dy ? V.mul(rv, 1 / (rr || 1)) : V.mul(a, Math.sign(y) || 1); n = sta.dir(n); const vn = V.dot(vv, n); if (vn < -2) return { k: 'crash', vn: -vn }; if (vn < 0) v.v = V.mad(v.v, n, -vn * 1.35); v.r = V.mad(v.r, n, Math.min(.05, rs - sd)); return vn < -.05 ? { k: 'hit', vn: -vn } : ''; } }
  return '';
}
const API = { Station, PORTS, rel, pose, rdv, correct, brake, window, touch };
G.STA = API; if (typeof module !== 'undefined') module.exports = API;
})(typeof window !== 'undefined' ? window : globalThis);
