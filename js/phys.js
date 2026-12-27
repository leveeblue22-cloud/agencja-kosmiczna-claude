// Fizyka: ciała niebieskie, orbity Keplera, atmosfery, przewidywanie toru, planowanie manewrów.
// Układ współrzędnych: bezwładny, ekliptyczny, oś Y = północ ekliptyki. Metry, sekundy, kilogramy. t = sekundy od J2000.
(function (G) {
'use strict';
const DEG = Math.PI / 180, DAY = 86400, AU = 1.495978707e11, G0 = 9.80665, TAU = Math.PI * 2;
// --- wektory ---
const V = {
  add: (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]],
  sub: (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]],
  mul: (a, s) => [a[0] * s, a[1] * s, a[2] * s],
  mad: (a, b, s) => [a[0] + b[0] * s, a[1] + b[1] * s, a[2] + b[2] * s],
  dot: (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2],
  cross: (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]],
  len: a => Math.hypot(a[0], a[1], a[2]),
  norm: a => { const l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; },
  dist: (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]),
  // obrót v wokół osi k (jednostkowej) o kąt a
  rot: (v, k, a) => { const c = Math.cos(a), s = Math.sin(a), d = V.dot(k, v) * (1 - c), x = V.cross(k, v); return [v[0] * c + x[0] * s + k[0] * d, v[1] * c + x[1] * s + k[1] * d, v[2] * c + x[2] * s + k[2] * d]; },
  ang: (a, b) => Math.acos(Math.max(-1, Math.min(1, V.dot(a, b) / (V.len(a) * V.len(b)))))
};
const clamp = (x, a, b) => x < a ? a : x > b ? b : x;
// standardowy układ ekliptyczny (z = północ) -> nasz (y = północ)
const std = (x, y, z) => [x, z, -y];

// --- ciała ---
// R promień, mu, a/e/i/Om/w/M0 (elementy), day okres obrotu [doby], tilt/az nachylenie osi, atm: {p0,rho0,H,top,T}
const B = {};
function body(id, o) {
  o.id = id; o.mu = o.mu; B[id] = o; o.kids = [];
  if (o.par) { const p = B[o.par]; o.parent = p; p.kids.push(o); o.soi = o.a * Math.pow(o.mu / p.mu, 0.4); if (!o.n) o.n = Math.sqrt((p.mu + o.mu) / (o.a ** 3)); else p.mu && 0; }
  else o.soi = Infinity;
  const t = (o.tilt || 0) * DEG, az = (o.az === undefined ? 90 : o.az) * DEG;
  o.pole = V.norm(std(Math.sin(t) * Math.cos(az), Math.sin(t) * Math.sin(az), Math.cos(t)));
  o.ax = o.id === 'earth' ? std(1, 0, 0) : V.norm(V.cross(Math.abs(o.pole[0]) > .9 ? [0, 0, 1] : [1, 0, 0], o.pole));
  if (o.id !== 'earth') o.ax = V.norm(V.cross(o.pole, V.cross(V.len(V.cross([1, 0, 0], o.pole)) > .1 ? [1, 0, 0] : [0, 0, 1], o.pole)));
  o.ay = V.cross(o.pole, o.ax);
  o.w = o.lock ? o.n : (o.day ? TAU / (o.day * DAY) : 0);
  o.g = o.mu / (o.R * o.R);
  return o;
}
const PL = (id, n, R, mu, a, e, i, L, pe, no, day, tilt, x) => body(id, Object.assign({ n1: n, name: n, R: R * 1e3, mu, par: 'sun', a: a * AU, e, i: i * DEG, Om: no * DEG, wp: (pe - no) * DEG, M0: (L - pe) * DEG, day, tilt }, x));
body('sun', { name: 'Słońce', gen: 'Słońca', R: 6.957e8, mu: 1.32712440018e20, day: 25.4, tilt: 7.25 });
PL('mercury', 'Merkury', 2439.7, 2.2032e13, .387098, .20563, 7.005, 252.25, 77.456, 48.331, 58.646, .03, { gen: 'Merkurego', solid: 1 });
PL('venus', 'Wenus', 6051.8, 3.24859e14, .723332, .00677, 3.395, 181.98, 131.6, 76.68, -243.02, 2.64, { gen: 'Wenus', solid: 1, atm: { p0: 9.2e6, rho0: 65, H: 15900, top: 220e3, T: 735 } });
PL('earth', 'Ziemia', 6371, 3.986004418e14, 1.000001, .01671, 0, 100.46, 102.94, 0, .99726968, 23.4393, { gen: 'Ziemi', solid: 1, W0: 280.46 * DEG, atm: { p0: 101325, rho0: 1.225, H: 8500, top: 140e3, T: 288 } });
PL('mars', 'Mars', 3389.5, 4.282837e13, 1.523679, .0934, 1.85, -4.553, -23.944, 49.558, 1.025957, 25.19, { gen: 'Marsa', az: 353, solid: 1, atm: { p0: 610, rho0: .020, H: 11100, top: 110e3, T: 210 } });
PL('jupiter', 'Jowisz', 69911, 1.26686534e17, 5.2044, .0489, 1.303, 34.396, 14.728, 100.474, .41354, 3.13, { gen: 'Jowisza', atm: { p0: 1e5, rho0: .16, H: 27000, top: 500e3, T: 165 } });
PL('saturn', 'Saturn', 58232, 3.7931187e16, 9.5826, .0565, 2.485, 49.954, 92.599, 113.662, .44401, 26.73, { gen: 'Saturna', az: 80, atm: { p0: 1e5, rho0: .19, H: 59500, top: 1000e3, T: 134 }, ring: [74500e3, 140220e3] });
PL('uranus', 'Uran', 25362, 5.793939e15, 19.2184, .0464, .773, 313.238, 170.954, 74.017, -.71833, 97.77, { gen: 'Urana', atm: { p0: 1e5, rho0: .42, H: 27700, top: 500e3, T: 76 } });
PL('neptune', 'Neptun', 24622, 6.836529e15, 30.11, .0095, 1.77, -55.12, 44.965, 131.784, .67125, 28.32, { gen: 'Neptuna', atm: { p0: 1e5, rho0: .45, H: 20000, top: 400e3, T: 72 } });
// Księżyc: elementy średnie policzone dla początku 2027 r.
(function () {
  const d = 9862, L = 218.316 + 13.176396 * d, Om = 125.045 - .0529538 * d, pe = 83.353 + .1114035 * d, n = 13.176396 * DEG / DAY;
  body('moon', { name: 'Księżyc', gen: 'Księżyca', R: 1737.4e3, mu: 4.9048695e12, par: 'earth', a: 384400e3, e: .0549, i: 5.145 * DEG, Om: Om * DEG, wp: (pe - Om) * DEG, M0: (L - pe) * DEG - n * d * DAY, n, lock: 1, tilt: 1.5, solid: 1 });
})();
const MOON = (id, name, gen, par, R, mu, a, L, x) => { const p = B[par]; body(id, Object.assign({ name, gen, R: R * 1e3, mu, par, a: a * 1e3, e: 0, eq: 1, i: 0, Om: 0, wp: 0, M0: L * DEG, lock: 1, solid: 1 }, x)); B[id].pole = p.pole; B[id].ax = p.ax; B[id].ay = p.ay; };
MOON('io', 'Io', 'Io', 'jupiter', 1821.6, 5.959916e12, 421700, 20);
MOON('europa', 'Europa', 'Europy', 'jupiter', 1560.8, 3.202739e12, 671034, 140);
MOON('ganymede', 'Ganimedes', 'Ganimedesa', 'jupiter', 2634.1, 9.887834e12, 1070412, 250);
MOON('callisto', 'Kallisto', 'Kallisto', 'jupiter', 2410.3, 7.179289e12, 1882709, 310);
MOON('titan', 'Tytan', 'Tytana', 'saturn', 2574.7, 8.978138e12, 1221870, 60, { atm: { p0: 146700, rho0: 5.4, H: 21000, top: 500e3, T: 94 } });
MOON('enceladus', 'Enceladus', 'Enceladusa', 'saturn', 252.1, 7.211e9, 237948, 200);
MOON('triton', 'Tryton', 'Trytona', 'neptune', 1353.4, 1.42760e12, 354759, 90);

// --- Kepler ---
function kepE(M, e) { M = ((M + Math.PI) % TAU + TAU) % TAU - Math.PI; let E = e > .8 ? Math.PI * Math.sign(M || 1) : M; for (let k = 0; k < 30; k++) { const d = (E - e * Math.sin(E) - M) / (1 - e * Math.cos(E)); E -= d; if (Math.abs(d) < 1e-13) break; } return E; }
// stan ciała względem rodzica
function bodyRel(b, t) {
  if (!b.parent) return { r: [0, 0, 0], v: [0, 0, 0] };
  if (b._t === t) return b._s;
  const M = b.M0 + b.n * t, E = kepE(M, b.e), c = Math.cos(E), s = Math.sin(E), q = Math.sqrt(1 - b.e * b.e);
  const x = b.a * (c - b.e), y = b.a * q * s, k = b.n * b.a / (1 - b.e * c), vx = -k * s, vy = k * q * c;
  let P, Q;
  if (b.eq) { P = b.ax; Q = b.ay; }
  else { if (!b._P) { const cO = Math.cos(b.Om), sO = Math.sin(b.Om), cw = Math.cos(b.wp), sw = Math.sin(b.wp), ci = Math.cos(b.i), si = Math.sin(b.i);
    b._P = std(cO * cw - sO * sw * ci, sO * cw + cO * sw * ci, sw * si); b._Q = std(-cO * sw - sO * cw * ci, -sO * sw + cO * cw * ci, cw * si); } P = b._P; Q = b._Q; }
  const o = { r: [P[0] * x + Q[0] * y, P[1] * x + Q[1] * y, P[2] * x + Q[2] * y], v: [P[0] * vx + Q[0] * vy, P[1] * vx + Q[1] * vy, P[2] * vx + Q[2] * vy] };
  b._t = t; b._s = o; return o;
}
function bodyAbs(b, t) { let r = [0, 0, 0], v = [0, 0, 0]; while (b.parent) { const s = bodyRel(b, t); r = V.add(r, s.r); v = V.add(v, s.v); b = b.parent; } return { r, v }; }
// oś południka zerowego i układ związany z ciałem
function frame(b, t) {
  let A;
  if (b.lock) { const s = bodyRel(b, t).r, d = V.norm(V.mul(s, -1)); A = V.norm(V.mad(d, b.pole, -V.dot(d, b.pole))); }
  else { const w = (b.W0 || 0) + b.w * t, c = Math.cos(w % TAU), s = Math.sin(w % TAU); A = V.add(V.mul(b.ax, c), V.mul(b.ay, s)); }
  return { A, P: b.pole, B: V.cross(b.pole, A) };
}
const toFix = (f, d) => [V.dot(d, f.A), V.dot(d, f.P), V.dot(d, f.B)];           // (południk 0, biegun, wschód 90)
const fromFix = (f, d) => [f.A[0] * d[0] + f.P[0] * d[1] + f.B[0] * d[2], f.A[1] * d[0] + f.P[1] * d[1] + f.B[1] * d[2], f.A[2] * d[0] + f.P[2] * d[1] + f.B[2] * d[2]];
const llDir = (lat, lon) => [Math.cos(lat) * Math.cos(lon), Math.sin(lat), Math.cos(lat) * Math.sin(lon)];
function latlon(b, r, t) { const d = toFix(frame(b, t), V.norm(r)); return { lat: Math.asin(clamp(d[1], -1, 1)), lon: Math.atan2(d[2], d[0]) }; }
const surfVel = (b, r) => V.mul(V.cross(b.pole, r), b.w);

// --- atmosfera ---
const USL = [[0, 288.15, -.0065, 101325], [11000, 216.65, 0, 22632.1], [20000, 216.65, .001, 5474.89], [32000, 228.65, .0028, 868.019], [47000, 270.65, 0, 110.906], [51000, 270.65, -.0028, 66.9389], [71000, 214.65, -.002, 3.95642]];
function atmo(b, h) {
  const a = b.atm; if (!a || h > a.top) return { p: 0, rho: 0, c: 300, T: 3 };
  if (b.id === 'earth') {
    h = Math.max(h, -500); if (h < 86000) { let k = 6; while (k && h < USL[k][0]) k--; const [h0, T0, L, p0] = USL[k], T = T0 + L * (h - h0), p = L ? p0 * Math.pow(T / T0, -G0 / (287.053 * L)) : p0 * Math.exp(-G0 * (h - h0) / (287.053 * T0)); return { p, rho: p / (287.053 * T), c: Math.sqrt(1.4 * 287.053 * T), T }; }
    const p = .3734 * Math.exp(-(h - 86000) / 6200), T = 187 + Math.max(0, h - 91000) * .006; return { p, rho: p / (287.053 * T), c: Math.sqrt(1.4 * 287.053 * T), T };
  }
  const k = Math.exp(-h / a.H); return { p: a.p0 * k, rho: a.rho0 * k, c: Math.sqrt(1.35 * 190 * a.T), T: a.T };
}

// --- orbita z wektora stanu ---
function elems(mu, r, v) {
  const R = V.len(r), v2 = V.dot(v, v), h = V.cross(r, v), H = V.len(h), rv = V.dot(r, v);
  const ev = V.mul(V.sub(V.mul(r, v2 - mu / R), V.mul(v, rv)), 1 / mu), e = V.len(ev), en = v2 / 2 - mu / R, a = -mu / (2 * en), p = H * H / mu;
  const W = V.mul(h, 1 / (H || 1)), P = e > 1e-8 ? V.mul(ev, 1 / e) : V.norm(r), Q = V.cross(W, P);
  let nu = Math.atan2(V.dot(r, Q), V.dot(r, P));
  const o = { mu, a, e, p, H, W, P, Q, nu, rp: p / (1 + e), ra: e < 1 ? a * (1 + e) : Infinity, en };
  if (e < 1) { o.n = Math.sqrt(mu / (a * a * a)); o.T = TAU / o.n; const E = 2 * Math.atan2(Math.sqrt(1 - e) * Math.sin(nu / 2), Math.sqrt(1 + e) * Math.cos(nu / 2)); o.M = E - e * Math.sin(E); }
  else { o.n = Math.sqrt(mu / (-a * a * a)); o.T = Infinity; const F = 2 * Math.atanh(clamp(Math.sqrt((e - 1) / (e + 1)) * Math.tan(nu / 2), -.9999999999, .9999999999)); o.M = e * Math.sinh(F) - F; }
  o.tp = -o.M / o.n; if (e < 1) { o.tpNext = (TAU - ((o.M % TAU) + TAU) % TAU) / o.n; o.taNext = (((Math.PI - o.M) % TAU) + TAU) % TAU / o.n; } else { o.tpNext = o.tp; o.taNext = Infinity; }
  return o;
}
function atNu(o, nu) { const r = o.p / (1 + o.e * Math.cos(nu)), c = Math.cos(nu), s = Math.sin(nu), k = Math.sqrt(o.mu / o.p); return { r: V.add(V.mul(o.P, r * c), V.mul(o.Q, r * s)), v: V.add(V.mul(o.P, -k * s), V.mul(o.Q, k * (o.e + c))) }; }
function tOfNu(o, nu) { // czas od teraz do anomalii nu (dla elipsy: następne przejście)
  if (o.e < 1) { const E = 2 * Math.atan2(Math.sqrt(1 - o.e) * Math.sin(nu / 2), Math.sqrt(1 + o.e) * Math.cos(nu / 2)), M = E - o.e * Math.sin(E); return ((((M - o.M) % TAU) + TAU) % TAU) / o.n; }
  const F = 2 * Math.atanh(clamp(Math.sqrt((o.e - 1) / (o.e + 1)) * Math.tan(nu / 2), -.9999999999, .9999999999)); return (o.e * Math.sinh(F) - F - o.M) / o.n;
}
// propagacja dwóch ciał, zmienne uniwersalne
function stumpff(z) { if (z > 1e-6) { const s = Math.sqrt(z); return [(1 - Math.cos(s)) / z, (s - Math.sin(s)) / (s * z)]; } if (z < -1e-6) { const s = Math.sqrt(-z); return [(Math.cosh(s) - 1) / -z, (Math.sinh(s) - s) / (-z * s)]; } return [.5 - z / 24, 1 / 6 - z / 120]; }
function kepler(mu, r0, v0, dt) {
  if (!dt) return { r: r0.slice(), v: v0.slice() };
  const R0 = V.len(r0), vr = V.dot(r0, v0) / R0, al = 2 / R0 - V.dot(v0, v0) / mu, sm = Math.sqrt(mu);
  if (al > 0) { const T = TAU / (sm * al ** 1.5); if (Math.abs(dt) > T) dt = dt % T; }
  let x;
  if (al > 1e-20) x = sm * dt * al; else { const a = 1 / al, s = Math.sign(dt); x = s * Math.sqrt(-a) * Math.log(Math.max(1e-9, (-2 * mu * al * dt) / (V.dot(r0, v0) + s * Math.sqrt(-mu * a) * (1 - R0 * al)))); if (!isFinite(x)) x = sm * Math.abs(al) * dt; }
  let C, S, it = 0, ok = false;
  const f = x => { const z = al * x * x;[C, S] = stumpff(z); return R0 * vr / sm * x * x * C + (1 - al * R0) * x * x * x * S + R0 * x - sm * dt; };
  for (; it < 60; it++) { const F = f(x), z = al * x * x, d = R0 * vr / sm * x * (1 - z * S) + (1 - al * R0) * x * x * C + R0, q = F / d; x -= q; if (Math.abs(q) < 1e-9 * Math.max(1, Math.abs(x))) { ok = true; break; } }
  if (!ok || !isFinite(x)) { let lo = 0, hi = Math.sign(dt) * 1; while (f(hi) * Math.sign(dt) < 0 && Math.abs(hi) < 1e12) hi *= 2; for (let k = 0; k < 200; k++) { x = (lo + hi) / 2; if (f(x) * Math.sign(dt) < 0) lo = x; else hi = x; } }
  f(x); const ff = 1 - x * x / R0 * C, g = dt - x * x * x * S / sm, r = V.add(V.mul(r0, ff), V.mul(v0, g)), R = V.len(r), fd = sm / (R * R0) * (al * x * x * x * S - x), gd = 1 - x * x / R * C;
  return { r, v: V.add(V.mul(r0, fd), V.mul(v0, gd)) };
}
// Lambert (Izzo w wersji uniwersalnej bisekcji) – jeden łuk, prograde względem osi up
function lambert(mu, r1, r2, tof, up, retro) {
  const R1 = V.len(r1), R2 = V.len(r2), c = V.cross(r1, r2); let d = Math.acos(clamp(V.dot(r1, r2) / (R1 * R2), -1, 1)); if ((V.dot(c, up) < 0) !== !!retro) d = TAU - d;
  const A = Math.sin(d) * Math.sqrt(R1 * R2 / (1 - Math.cos(d))); if (Math.abs(A) < 1e-3) return null;
  const sm = Math.sqrt(mu); let lo = -4 * Math.PI * Math.PI * 4, hi = 4 * Math.PI * Math.PI * .9999, C, S, y, z = 0;
  const T = z => { [C, S] = stumpff(z); y = R1 + R2 + A * (z * S - 1) / Math.sqrt(C); if (y < 0) return -1; const x = Math.sqrt(y / C); return (x * x * x * S + A * Math.sqrt(y)) / sm; };
  for (let k = 0; k < 90; k++) { z = (lo + hi) / 2; const t = T(z); if (t < tof) lo = z; else hi = z; }
  if (Math.abs(T(z) / tof - 1) > 1e-3) return null;
  const f = 1 - y / R1, g = A * Math.sqrt(y / mu), gd = 1 - y / R2;
  return { v1: V.mul(V.sub(r2, V.mul(r1, f)), 1 / g), v2: V.mul(V.sub(V.mul(r2, gd), r1), 1 / g) };
}

// --- przewidywanie toru (stożkowe sklejane) ---
// zwraca listę łuków {b, r, v, t0, t1, el, end:'soi'|'exit'|'impact'|'atm'|'loop', next}
function predict(b, r, v, t, opt) {
  opt = opt || {}; const out = [], max = opt.max || 4; let guard = 0;
  while (out.length < max && guard++ < 10) {
    const el = elems(b.mu, r, v), P = { b, r, v, t0: t, el, end: 'loop' }; let horizon = el.e < 1 ? el.T : Infinity;
    const lim = b.R + (b.atm ? b.atm.top : 0), R0 = V.len(r); let tEnd = Infinity;
    if (el.rp < b.R + (b.atm ? 0 : 0) || (b.atm && el.rp < lim)) { // przecięcie z atmosferą / gruntem
      const hit = el.rp < b.R && !b.atm ? b.R : lim, inside = R0 <= hit;
      if (!inside && el.ra > hit) { const c = clamp((el.p / hit - 1) / el.e, -1, 1), tt = tOfNu(el, -Math.acos(c)); if (tt >= 0 && tt < tEnd) { tEnd = tt; P.end = b.atm ? 'atm' : 'impact'; } }
      else if (inside && el.rp < b.R) { const c = clamp((el.p / b.R - 1) / el.e, -1, 1), tt = tOfNu(el, -Math.acos(c)); tEnd = Math.max(0, tt); P.end = 'impact'; }
    }
    if (b.parent && el.ra > b.soi) { const c = clamp((el.p / b.soi - 1) / el.e, -1, 1), tt = tOfNu(el, Math.acos(c)); if (tt >= 0 && tt < tEnd) { tEnd = tt; P.end = 'exit'; } }
    let H = Math.min(tEnd, horizon, opt.span || Infinity); if (!isFinite(H)) H = 40 * 365 * DAY; if (opt.target && el.e < 1 && !isFinite(tEnd)) H = Math.max(H, Math.min(opt.rev ? el.T * opt.rev : H, 1e10));
    // spotkania z księżycami / planetami
    let best = null; if (!opt.noEnc) for (const k of b.kids) {
      if (el.rp > k.a * (1 + k.e) + k.soi || el.ra < k.a * (1 - k.e) - k.soi) continue;
      const N = opt.N || 240, D = tt => { const s = kepler(b.mu, r, v, tt); return V.dist(s.r, bodyRel(k, t + tt).r); };
      // próbkowanie po anomalii, by zagęścić przy perycentrum
      let pt = 0, pd = D(0), ppt = 0, ppd = Infinity; const inside0 = pd < k.soi && opt.from === k;
      for (let q = 1; q <= N; q++) { const tt = H * q / N, d = D(tt);
        if (pd <= d && pd <= ppd || (d < k.soi)) { let lo = ppt, hi = tt; if (pd < k.soi * 12 || d < k.soi) { for (let z = 0; z < 60; z++) { const a = lo + (hi - lo) * .382, c = lo + (hi - lo) * .618; if (D(a) < D(c)) hi = c; else lo = a; } const tm = (lo + hi) / 2, dm = D(tm);
            if (dm < k.soi) { let a = Math.max(0, Math.min(ppt, tm)), z = tm; if (D(a) < k.soi) { if (opt.from === k && a < 3600) { ppd = pd; ppt = pt; pd = d; pt = tt; continue; } a = 0; } if (D(a) >= k.soi) { for (let y = 0; y < 60; y++) { const m = (a + z) / 2; if (D(m) < k.soi) z = m; else a = m; } } else z = a; if (z > 1 && (!best || z < best.t)) { best = { t: z, k }; break; } }
            else if (!P.near || dm < P.near.d) P.near = { d: dm, t: t + tm, b: k }; } }
        ppd = pd; ppt = pt; pd = d; pt = tt; }
    }
    if (best && best.t < H) { tEnd = best.t; P.end = 'soi'; P.next = best.k; }
    P.t1 = t + (isFinite(tEnd) ? Math.min(tEnd, H) : H); if (P.end !== 'loop' && tEnd > H) P.end = 'loop';
    out.push(P); if (P.end !== 'soi' && P.end !== 'exit') break;
    const s = kepler(b.mu, r, v, P.t1 - t); t = P.t1; opt.from = null;
    if (P.end === 'soi') { const k = bodyRel(P.next, t); r = V.sub(s.r, k.r); v = V.sub(s.v, k.v); b = P.next; }
    else { const k = bodyRel(b, t); opt.from = b; r = V.add(s.r, k.r); v = V.add(s.v, k.v); b = b.parent; }
    opt.span = opt.span2 || undefined;
  }
  return out;
}

// --- planowanie manewrów. st = {b,r,v,t}; wynik {t, dv:[x,y,z], name, info} ---
const vcirc = (b, r) => Math.sqrt(b.mu / r);
function nodeAt(st, dt, vnew, name, x) { const s = kepler(st.b.mu, st.r, st.v, dt); return Object.assign({ t: st.t + dt, dv: V.sub(typeof vnew === 'function' ? vnew(s) : vnew, s.v), name }, x); }
const horiz = s => { const u = V.norm(s.r); return V.norm(V.mad(s.v, u, -V.dot(s.v, u))); };
const plan = {
  circ(st, at) { const o = elems(st.b.mu, st.r, st.v), dt = at === 'ap' ? o.taNext : at === 'pe' ? Math.max(o.tpNext, 0) : 0; return nodeAt(st, dt, s => V.mul(horiz(s), vcirc(st.b, V.len(s.r))), 'Ukołowienie orbity'); },
  // zmiana wysokości przeciwległego punktu
  setApsis(st, at, h, name) { const o = elems(st.b.mu, st.r, st.v), dt = at === 'ap' ? o.taNext : Math.max(o.tpNext, 0), R2 = st.b.R + h; return nodeAt(st, dt, s => { const R = V.len(s.r), a = (R + R2) / 2; return V.mul(horiz(s), Math.sqrt(st.b.mu * (2 / R - 1 / a))); }, name || 'Zmiana orbity'); },
  // pełny Hohmann do orbity kołowej: pierwszy impuls
  capture(st, apH) { const o = elems(st.b.mu, st.r, st.v), dt = Math.max(o.tpNext, 0); return nodeAt(st, dt, s => { const R = V.len(s.r), ra = apH ? st.b.R + apH : R, a = (R + ra) / 2; return V.mul(horiz(s), Math.sqrt(st.b.mu * (2 / R - 1 / a))); }, 'Wejście na orbitę ' + st.b.gen); },
  deorbit(st, peH, dt) { return nodeAt(st, dt || 120, s => { const R = V.len(s.r), R2 = st.b.R + peH, a = (R + R2) / 2; const h = horiz(s), vt = Math.sqrt(st.b.mu * (2 / R - 1 / a)); return V.mul(h, vt); }, 'Zejście z orbity'); },
  inc(st, tgt) { // zmiana płaszczyzny do normalnej tgt w najbliższym węźle
    const o = elems(st.b.mu, st.r, st.v), nd = V.norm(V.cross(o.W, tgt)); let bst = null; for (const s of [1, -1]) { const d = V.mul(nd, s), nu = Math.atan2(V.dot(d, o.Q), V.dot(d, o.P)), dt = tOfNu(o, nu); if (dt > 60 && (!bst || dt < bst)) bst = dt; }
    const ang = V.ang(o.W, tgt); return nodeAt(st, bst, s => { const u = V.norm(s.r), h = V.norm(V.cross(tgt, u)), vr = V.dot(s.v, u), vh = Math.sqrt(Math.max(0, V.dot(s.v, s.v) - vr * vr)); return V.add(V.mul(h, vh), V.mul(u, vr)); }, 'Zmiana płaszczyzny');
  }
};
// punkt celowania obok ciała: przesunięcie b-plane, by perycentrum = rp
function aimOffset(k, vinf, rp, up, side) { const v = V.len(vinf), b = rp * Math.sqrt(1 + 2 * k.mu / (rp * v * v)), S = V.mul(vinf, 1 / v); let d = V.cross(S, up); if (V.len(d) < .05) d = V.cross(S, [1, 0, 0]); return V.mul(V.norm(d), b * (side || 1)); }
// przewiduje perycentrum przy ciele k po wykonaniu manewru
function arrival(st, node, k, max) { const s = kepler(st.b.mu, st.r, st.v, node.t - st.t), ps = predict(st.b, s.r, V.add(s.v, node.dv), node.t, { max: max || 3 }); for (const p of ps) if (p.b === k) return { p, ps }; let near = null; for (const p of ps) if (p.near && p.near.b === k && (!near || p.near.d < near.d)) near = p.near; return { near, ps }; }

// Transfer do księżyca (cel jest dzieckiem ciała, wokół którego krążymy)
plan.toMoon = function (st, k, rpH, o) {
  o = o || {}; const b = st.b, el = elems(b.mu, st.r, st.v), rp = k.R + rpH, R0 = Math.max(el.rp, el.a > 0 ? el.a : el.rp), aH = (R0 + k.a) / 2, tH = Math.PI * Math.sqrt(aH ** 3 / b.mu); let best = null;
  const span = o.span || Math.min(el.T, 3 * DAY), t0 = o.t0 || 300, solve = (dt, tof, off) => { const s = kepler(b.mu, st.r, st.v, dt), tg = bodyRel(k, st.t + dt + tof), L = lambert(b.mu, s.r, off ? V.add(tg.r, off) : tg.r, tof, el.W); if (!L) return null; return { dt, tof, s, tg, L, dv: V.sub(L.v1, s.v), vi: V.sub(L.v2, tg.v) }; };
  const cost = q => q ? V.len(q.dv) + .35 * V.len(q.vi) : 1e9;
  let tofs = []; for (let f = .62; f <= 1.25; f += .07) tofs.push(tH * f);
  for (let i = 0; i <= 120; i++) for (const tof of tofs) { const q = solve(t0 + span * i / 120, tof); if (q && (!best || cost(q) < cost(best))) best = q; }
  if (!best) return null;
  let sd = span / 120, sf = tH * .07; for (let n = 0; n < 40; n++) { let im = false; for (const [a, c] of [[sd, 0], [-sd, 0], [0, sf], [0, -sf]]) { if (best.dt + a < 60) continue; const q = solve(best.dt + a, best.tof + c); if (q && cost(q) < cost(best)) { best = q; im = true; } } if (!im) { sd /= 2; sf /= 2; } }
  // celowanie w perycentrum: iteracja przesunięcia
  let res = null, bst = null; for (const side of o.side ? [o.side] : [1, -1]) { let k1 = 1; for (let n = 0; n < 14; n++) { const off = V.mul(aimOffset(k, best.vi, rp, el.W, side), k1), q = solve(best.dt, best.tof, off); if (!q) break; const nd = { t: st.t + q.dt, dv: q.dv }, a = arrival(st, nd, k); if (!a.p) { k1 *= .8; continue; } const e = (a.p.el.rp - rp) / rp; const c = { node: nd, rp: a.p.el.rp, q, a, err: Math.abs(e) }; if (!bst || c.err < bst.err - .02) bst = c; if (Math.abs(e) < .01) break; k1 *= clamp(Math.sqrt(rp / Math.max(a.p.el.rp, rp * .05)), .6, 1.6); } if (bst && bst.err < .05) break; }
  if (!bst) return null; res = bst.node; res.name = 'Odlot w stronę ' + k.gen; res.target = k.id; res.arr = bst.a.p.t0; res.rp = bst.rp; res.vinf = V.len(bst.a.p.v); return res;
};
// Powrót z księżyca do rodzica z perycentrum peH
plan.fromMoon = function (st, peH) {
  const k = st.b, p = k.parent, el = elems(k.mu, st.r, st.v), Rt = p.R + peH; let best = null; const T = Math.min(el.T, DAY);
  const test = (dt, vi) => { const s = kepler(k.mu, st.r, st.v, dt), h = V.norm(s.v), v1 = Math.sqrt(vi * vi + 2 * k.mu / V.len(s.r)), dv = V.sub(V.mul(h, v1), s.v), ps = predict(k, s.r, V.add(s.v, dv), st.t + dt, { max: 2, noEnc: 1 }); if (!ps[1]) return null; return { dt, vi, dv, rp: ps[1].el.rp, in: V.dot(ps[1].r, ps[1].v) < 0 || ps[1].el.e < 1, s }; };
  const vm = V.len(bodyRel(k, st.t).v), aT = (k.a + Rt) / 2, vA = Math.sqrt(p.mu * (2 / k.a - 1 / aT)), v0 = Math.abs(vm - vA);
  for (let i = 0; i <= 90; i++) for (const f of [.98, 1.03, 1.1, 1.2, 1.35, 1.6]) { const q = test(120 + T * i / 90, v0 * f); if (!q) continue; q.c = Math.abs(q.rp - Rt) / p.R + V.len(q.dv) / 4000; if (!best || q.c < best.c) best = q; }
  if (!best) return null; let a = T / 90, c = v0 * .06; for (let n = 0; n < 120 && (a > .01); n++) { let im = 0; for (const [x, y] of [[a, 0], [-a, 0], [0, c], [0, -c], [a, c], [-a, -c]]) { if (best.dt + x < 30) continue; const q = test(best.dt + x, best.vi + y); if (!q) continue; q.c = Math.abs(q.rp - Rt) / p.R * 6 + V.len(q.dv) / 4000; if (n === 0 && !best.r2) { best.c = Math.abs(best.rp - Rt) / p.R * 6 + V.len(best.dv) / 4000; best.r2 = 1; } if (q.c < best.c) { best = q; best.r2 = 1; im = 1; } } if (!im) { a *= .6; c *= .6; } }
  return { t: st.t + best.dt, dv: best.dv, name: 'Powrót w stronę ' + p.gen, target: p.id, rp: best.rp };
};
// Okno międzyplanetarne: najlepszy odlot od t0 w ciągu span
function porkchop(from, to, t0, span, fly) {
  const S = B.sun, aH = (from.a + to.a) / 2, tH = Math.PI * Math.sqrt(aH ** 3 / S.mu); const syn = TAU / Math.abs(from.n - to.n); span = span || Math.min(syn * 1.08, 3 * 365 * DAY); let best = null;
  const f = (td, tof) => { const a = bodyRel(from, td), c = bodyRel(to, td + tof), L = lambert(S.mu, a.r, c.r, tof, [0, 1, 0]); if (!L) return null; const v1 = V.sub(L.v1, a.v), v2 = V.sub(L.v2, c.v), w1 = V.len(v1), w2 = V.len(v2), rp = from.R + 200e3, d1 = Math.sqrt(w1 * w1 + 2 * from.mu / rp) - Math.sqrt(from.mu / rp); return { td, tof, vinf: v1, vin2: v2, dv: d1, c: d1 + (fly ? .1 : .32) * w2 + tof / tH * 120 }; };
  const nT = 90, nF = 22; for (let i = 0; i <= nT; i++) for (let j = 0; j <= nF; j++) { const q = f(t0 + span * i / nT, tH * (.45 + 1.0 * j / nF)); if (q && (!best || q.c < best.c)) best = q; }
  let a = span / nT, c = tH / nF; for (let n = 0; n < 60; n++) { let im = 0; for (const [x, y] of [[a, 0], [-a, 0], [0, c], [0, -c]]) { if (best.td + x < t0) continue; const q = f(best.td + x, best.tof + y); if (q && q.c < best.c) { best = q; im = 1; } } if (!im) { a /= 2; c /= 2; } }
  return best;
}
// odlot międzyplanetarny z orbity parkingowej
plan.toPlanet = function (st, to, rpH, win) {
  const b = st.b, el = elems(b.mu, st.r, st.v); if (el.e > .9) return null; win = win || porkchop(b, to, st.t + 1200, 6 * DAY); const S = B.sun, vi = V.len(win.vinf), D = V.norm(win.vinf);
  // składowa v_inf w płaszczyźnie orbity; miejsce zapłonu: kąt asymptoty
  const rb = el.a, e = 1 + rb * vi * vi / b.mu, nuI = Math.acos(-1 / e), Dp = V.norm(V.mad(D, el.W, -V.dot(D, el.W))); const pd = V.rot(Dp, el.W, -nuI), nu = Math.atan2(V.dot(pd, el.Q), V.dot(pd, el.P)); let dt = tOfNu(el, nu); const want = win.td - st.t; if (want > el.T) dt += Math.floor((want - dt) / el.T) * el.T; while (dt < 180) dt += el.T;
  // strzelanie: szukamy v∞ dającego trafienie. Nieznane: wektor dv (3), cel: pozycja w B-plane po czasie tof
  const s = kepler(b.mu, st.r, st.v, dt), T0 = st.t + dt, Ta = win.td + win.tof; const h = V.norm(s.v), v1 = Math.sqrt(vi * vi + 2 * b.mu / V.len(s.r)); let dv = V.mad(V.sub(V.mul(h, v1), s.v), el.W, V.dot(D, el.W) * vi * .9);
  const end = (dv, tgt) => { const ps = predict(b, s.r, V.add(s.v, dv), T0, { max: 1, noEnc: 1 }), P = ps[0]; if (P.end !== 'exit') return null; const q = kepler(b.mu, P.r, P.v, P.t1 - P.t0), k = bodyRel(b, P.t1), r = V.add(q.r, k.r), v = V.add(q.v, k.v), z = kepler(S.mu, r, v, Ta - P.t1); return { r: V.sub(z.r, tgt), v: z.v }; };
  const tp = bodyRel(to, Ta); let off = V.mul(aimOffset(to, win.vin2, to.R + rpH, [0, 1, 0], 1), 1), tgt = V.add(tp.r, off), cur = end(dv, tgt); if (!cur) return null;
  for (let n = 0; n < 40; n++) { const E = cur.r, err = V.len(E); if (err < 2e4) break; const J = []; for (let i = 0; i < 3; i++) { const d = dv.slice(); d[i] += .02; const q = end(d, tgt); if (!q) return null; J.push(V.mul(V.sub(q.r, E), 50)); }
    const det = V.dot(J[0], V.cross(J[1], J[2])); if (!det) break; const N = V.mul(E, -1), step = [V.dot(N, V.cross(J[1], J[2])) / det, V.dot(J[0], V.cross(N, J[2])) / det, V.dot(J[0], V.cross(J[1], N)) / det]; let l = Math.min(1, 400 / (V.len(step) || 1)), ok = false; for (let k = 0; k < 12; k++) { const d = V.mad(dv, step, l), q = end(d, tgt); if (q && V.len(q.r) < err) { dv = d; cur = q; ok = true; break; } l *= .5; } if (!ok) break; }
  return { t: T0, dv, name: 'Odlot w stronę ' + to.gen, target: to.id, arr: Ta, miss: V.len(cur.r) };
};
// Korekta kursu: jesteśmy na torze (wokół Słońca lub planety) z celem k = dziecko obecnego ciała
plan.correct = function (st, k, rpH, tArr) {
  const b = st.b, el = elems(b.mu, st.r, st.v), rp = k.R + rpH, dt = 600; const s = kepler(b.mu, st.r, st.v, dt), t0 = st.t + dt; let best = null; const base = tArr - t0;
  const go = (tof, off) => { const c = bodyRel(k, t0 + tof), L = lambert(b.mu, s.r, off ? V.add(c.r, off) : c.r, tof, el.W); return L && { tof, dv: V.sub(L.v1, s.v), vi: V.sub(L.v2, c.v) }; };
  for (let f = -.12; f <= .12; f += .004) { const q = go(base * (1 + f)); if (q && (!best || V.len(q.dv) < V.len(best.dv))) best = q; } if (!best) return null; let w = base * .004; for (let n = 0; n < 40; n++) { let im = 0; for (const x of [w, -w]) { const q = go(best.tof + x); if (q && V.len(q.dv) < V.len(best.dv)) { best = q; im = 1; } } if (!im) w /= 2; }
  let bst = null; for (const side of [1, -1]) { let m = 1; for (let n = 0; n < 12; n++) { const q = go(best.tof, V.mul(aimOffset(k, best.vi, rp, el.W, side), m)); if (!q) break; const nd = { t: t0, dv: q.dv, name: 'Korekta kursu', target: k.id }, a = arrival(st, nd, k, 2); if (!a.p) { m *= .8; continue; } const e = Math.abs(a.p.el.rp / rp - 1); if (!bst || e < bst.e - .01 || (e < .05 && V.len(q.dv) < V.len(bst.nd.dv))) bst = { nd, e, rp: a.p.el.rp, arr: a.p.t0 }; if (e < .01) break; m *= clamp(Math.sqrt(rp / Math.max(a.p.el.rp, rp * .05)), .6, 1.6); } }
  if (!bst) return null; bst.nd.rp = bst.rp; bst.nd.arr = bst.arr; return bst.nd;
};
// korekta wysokości perycentrum wewnątrz SOI (nadlot)
plan.trimPe = function (st, h) { const o = elems(st.b.mu, st.r, st.v), rp = st.b.R + h, dt = 300, s = kepler(st.b.mu, st.r, st.v, dt), u = V.norm(s.r), lat = V.norm(V.mad(s.v, u, -V.dot(s.v, u))); let lo = -V.dot(s.v, lat), hi = 4000; const f = x => elems(st.b.mu, s.r, V.mad(s.v, lat, x)).rp - rp; for (let i = 0; i < 70; i++) { const m = (lo + hi) / 2; if (f(m) > 0) hi = m; else lo = m; } return { t: st.t + dt, dv: V.mul(lat, (lo + hi) / 2), name: 'Korekta perycentrum' }; };

// Okno startowe: chwila (w ciągu 24 h) i azymut, by płaszczyzna orbity zawierała kierunek d
function launchWindow(site, t0, d, tw) {
  const E = B.earth, D = V.norm(d); let best = null; for (let i = 0; i < 1440; i++) { const t = t0 + i * 60, f = frame(E, t), r = fromFix(f, llDir(site.lat, site.lon)), n = V.norm(V.cross(r, D)); const N = V.dot(n, E.pole) < 0 ? V.mul(n, -1) : n; const inc = Math.acos(clamp(V.dot(N, E.pole), -1, 1)), h = V.cross(N, r), e = V.cross(E.pole, r), east = V.norm(e), north = V.cross(r, east), az = Math.atan2(V.dot(h, east), V.dot(h, north)); if (inc > 1.75) continue; const c = inc + i * (tw || 2e-5) + (az > 2.45 || az < .5 ? 2 : 0); if (!best || c < best.c) best = { t, az, inc, c, N }; }
  return best;
}
const site = { lat: 28.56 * DEG, lon: -80.58 * DEG, name: 'Cypel Atlantycki' };
// azymut startu dla inklinacji (z poprawką na obrót Ziemi pomijaną w autopilocie, który i tak domyka płaszczyznę)
const azFor = (inc, lat, desc) => { const x = clamp(Math.cos(inc) / Math.cos(lat), -1, 1), a = Math.asin(x); return desc ? Math.PI - a : a; };

const J2000 = Date.UTC(2000, 0, 1, 12);
const API = { V, DEG, DAY, AU, G0, TAU, clamp, B, bodyRel, bodyAbs, frame, toFix, fromFix, llDir, latlon, surfVel, atmo, elems, atNu, tOfNu, kepler, lambert, predict, plan, porkchop, launchWindow, arrival, site, azFor, toDate: t => new Date(J2000 + t * 1000), fromDate: d => (d - J2000) / 1000 };
G.PH = API; if (typeof module !== 'undefined') module.exports = API;
})(typeof window !== 'undefined' ? window : globalThis);
