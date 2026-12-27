// Baza na Księżycu: miejsce, plan zabudowy, dolot nad bazę, lądowanie w punkcie. Bez grafiki, działa też w Node.
(function (G) {
'use strict';
const P = G.PH || require('./phys.js'), D = G.DATA || require('./data.js'), S = G.SIM || require('./sim.js'), TER = G.TER || require('./terrain.js');
const { V, B, clamp, DEG, DAY } = P, b = B.moon, MB = {};
// układ bazy: x na wschód, z na południe (w metrach), środek w module mieszkalnym
const D0 = MB.d = TER.SITE.d, E0 = TER.SITE.E, S0 = TER.SITE.S;
MB.dirAt = (x, z) => V.norm(V.add(D0, V.add(V.mul(E0, x / b.R), V.mul(S0, z / b.R))));
MB.hAt = (x, z) => TER.height(b, MB.dirAt(x, z), .5);
MB.dir = t => P.fromFix(P.frame(b, t), D0);
// miejsca modułów: [x, z], bryły do omijania: [x1, z1, x2, z2, promień]
MB.POS = { bhab: [0, 0], bgrn: [0, -15], bpow: [-46, 20], bice: [34, -34] };
MB.PADS = [[150, 30], [128, 112], [40, 160]];
MB.LOCK = [9.8, 0]; // właz bazy
MB.CAR = [15, 8]; // miejsce łazika
MB.ICE = TER.SITE.pits;
MB.solids = m => { const o = []; if (m.includes('bhab')) o.push([-5, 0, 5.4, 0, 2.9]); if (m.includes('bgrn')) o.push([-6, -15, 6, -15, 3.1], [0, -12, 0, -3, 1.5]); if (m.includes('bpow')) o.push([-46, 20, -46, 20, 1.6], [-46, 33, -46, 33, 1.6], [-37, 27, -37, 27, 2]); if (m.includes('bice')) o.push([30, -34, 38, -34, 2.6], [34, -42, 34, -42, 2.8], [42, -42, 42, -42, 2.8]); return o; };
MB.freePad = busy => { const i = [0, 1, 2].find(i => !(busy || []).includes(i)); return i === undefined ? 0 : i; };
MB.padOf = (d, R) => { let k = -1, q = 45; MB.PADS.forEach((p, i) => { const l = V.dist(MB.dirAt(p[0], p[1]), d) * b.R; if (l < q) { q = l; k = i; } }); return k; };
// odległość statku od bazy po powierzchni
MB.dist = v => v.bid !== 'moon' ? Infinity : b.R * V.ang(v.r, MB.dir(v.t));
// wysokość Słońca nad horyzontem bazy [rad]
MB.sun = t => { const s = V.norm(V.mul(P.bodyAbs(b, t).r, -1)); return Math.asin(clamp(V.dot(s, MB.dir(t)), -1, 1)); };
// płaszczyzna orbity: o ile stopni mija bazę
MB.off = (W, t) => Math.asin(clamp(V.dot(W, MB.dir(t)), -1, 1)) / DEG;
// start z Ziemi tak, żeby przy lądowaniu w bazie był dzień
MB.window = t => { let x = null; for (let i = 0; i < 32; i++) { const q = P.launchWindow(P.site, t + 600 + i * DAY, P.bodyRel(b, t + (3.6 + i) * DAY).r), a = MB.sun(q.t + 4 * DAY), c = MB.sun(q.t + 6 * DAY); if (!x) x = q; if (a > 5 * DEG && c > 5 * DEG) return q; } return x; };
// korekta w drodze: tor ma przejść nad bazą
MB.steer = (st, rpH, tArr) => {
  const e = st.b, el = P.elems(e.mu, st.r, st.v), rp = b.R + rpH; let dt = 900; while (V.len(P.kepler(e.mu, st.r, st.v, dt).r) < 1.3e8 && dt < tArr - st.t - 30 * 3600) dt += 1800;
  const s = P.kepler(e.mu, st.r, st.v, dt), t0 = st.t + dt; let best = null;
  const go = (tof, off) => { const c = P.bodyRel(b, t0 + tof), L = P.lambert(e.mu, s.r, off ? V.add(c.r, off) : c.r, tof, el.W); return L && { tof, dv: V.sub(L.v1, s.v), vi: V.sub(L.v2, c.v) }; };
  const base = tArr + 9 * 3600 - t0; for (let f = -.12; f <= .12; f += .01) { const q = go(base * (1 + f)); if (q && (!best || V.len(q.dv) < V.len(best.dv))) best = q; } if (!best) return null;
  // niewiadome: odległość mijania (m) i obrót toru wokół kierunku dolotu (fi)
  let out = null; for (const side of [1, -1]) { let m = 1, fi = 0, f0 = 0, a0 = null; for (let n = 0; n < 16; n++) { const S1 = V.norm(best.vi), vi = V.len(best.vi), N = V.rot(V.mul(V.norm(V.cross(S1, MB.dir(t0 + best.tof + 12 * 3600))), side), S1, fi), d = V.cross(S1, N), bp = rp * Math.sqrt(1 + 2 * b.mu / (rp * vi * vi)); const q = go(best.tof, V.mul(d, bp * m)); if (!q) break;
      const nd = { t: t0, dv: q.dv, name: 'Skręt w stronę bazy', target: 'moon' }, a = P.arrival(st, nd, b, 2); if (!a.p) { m *= .8; continue; } const er = Math.abs(a.p.el.rp / rp - 1), an = MB.off(a.p.el.W, a.p.t0 + 12 * 3600), c = er * 8 + Math.abs(an) / 3 + V.len(q.dv) / 400; if (!out || c < out.c) out = { nd, c, er, an: Math.abs(an), rp: a.p.el.rp }; if (er < .02 && Math.abs(an) < .4) break; m *= clamp(Math.sqrt(rp / Math.max(a.p.el.rp, rp * .05)), .6, 1.6);
      const k = a0 !== null && Math.abs(fi - f0) > 1e-4 ? (an - a0) / (fi - f0) : 0; f0 = fi; a0 = an; fi += k ? clamp(-an / k, -.4, .4) : an * DEG * .8; } }
  if (!out) return null; out.nd.off = out.an; return out.nd;
};
// wyrównanie płaszczyzny orbity do bazy
MB.align = st => { const el = P.elems(b.mu, st.r, st.v), d = MB.dir(st.t + el.T * .9), N = V.norm(V.mad(el.W, d, -V.dot(el.W, d))); const n = P.plan.inc(st, N); n.name = 'Ustawienie toru nad bazą'; return n; };
// --- lądowanie w punkcie ---
const GATE = { h: 2300, x: 5200, vx: 115, vz: 48 }, PE = 14e3;
const brakeT = (v, dv) => S.burnTime(v, dv) / .84;
const range = (v, sp) => GATE.x + (sp * .53 + GATE.vx * .47) * brakeT(v, sp * 1.05);
// zejście z orbity: perycentrum tam, gdzie zacznie się hamowanie
MB.descend = (v, tg) => {
  const st = { b, r: v.r, v: v.v, t: v.t }, el = P.elems(b.mu, v.r, v.v), sp = Math.sqrt(b.mu / (b.R + PE)) * 1.02, arc = Math.PI + range(v, sp) / b.R + .02; let bst = null;
  const f = dt => { const s = P.kepler(b.mu, v.r, v.v, dt), d = P.fromFix(P.frame(b, v.t + dt + el.T * .55), tg.d), a = V.dot(V.cross(s.r, d), el.W), c = V.dot(s.r, d); let x = Math.atan2(a, c) - arc; while (x < -Math.PI) x += 2 * Math.PI; while (x > Math.PI) x -= 2 * Math.PI; return x; };
  let p = f(150); for (let i = 1; i <= 80; i++) { const a = 150 + (i - 1) * el.T / 78, c = 150 + i * el.T / 78, q = f(c); if (p >= 0 && q < 0 && p - q < 1) { let lo = a, hi = c; for (let k = 0; k < 40; k++) { const m = (lo + hi) / 2; if (f(m) > 0) lo = m; else hi = m; } bst = lo; break; } p = q; }
  if (bst === null) return null; const n = P.plan.deorbit(st, PE, bst); n.name = 'Zejście w stronę bazy'; return n;
};
MB.target = (x, z) => ({ d: MB.dirAt(x, z), R: b.R + MB.hAt(x, z) });
S.AP.landAt = function (v, dt) {
  const a = v.ap, tg = a.tg, f = P.frame(b, v.t), u = V.norm(v.r), tr = V.mul(P.fromFix(f, tg.d), tg.R), tv = P.surfVel(b, tr), vs = V.sub(v.v, tv), sp = V.len(vs), am = v.thrustMax() / v.mass(), up = V.norm(tr); a.ph = a.ph || 2;
  if (v.st.length > 1) { S.jettison(v); while (v.st.length > 1) S.drop(v); }
  if (v.cur.prop <= 0) { v.on = 0; v.thr = 0; S.turnTo(v, u, dt); return; }
  if (a.ph === 2) { S.turnTo(v, V.mul(vs, -1 / (sp || 1)), dt, 1.5); const x = b.R * V.ang(v.r, tr); if (V.dot(V.sub(tr, v.r), vs) < 0) { if (x < 3e4 && v.h < 4e4 && sp < 120) a.ph = 5; return; } if (x > range(v, sp) || v.h > 4e4) return; if (!S.ignite(v)) return; a.ph = 3; a.tf = v.t + brakeT(v, sp * 1.05); v.emit('landburn'); }
  if (!v.on) S.ignite(v);
  if (a.ph === 3 || a.ph === 4) {
    const bk = V.sub(v.r, tr); let h = V.mad(bk, up, -V.dot(bk, up)); h = V.len(h) > 1 ? V.norm(h) : v.s; if (a.ph === 3) a.hz = h; const G1 = a.ph === 3 ? GATE : { h: 42, x: 0, vx: 0, vz: 2.5 };
    const gp = V.mad(V.mad(tr, up, G1.h), h, G1.x), gv = V.mad(V.mad(tv, up, -G1.vz), h, -G1.vx), g0 = V.mul(v.r, -b.mu / V.len(v.r) ** 3), g1 = V.mul(gp, -b.mu / V.len(gp) ** 3), g = V.mul(V.add(g0, g1), .5);
    let T = Math.max(a.tf - v.t, .5); const cmd = T => { const ze = V.sub(V.sub(V.mad(gp, tv, T), V.mad(v.r, v.v, T)), V.mul(g, T * T / 2)), zv = V.sub(gv, V.mad(v.v, g, T)); return V.sub(V.mul(ze, 6 / (T * T)), V.mul(zv, 2 / T)); };
    let c = T > 2.5 ? cmd(T) : a.c || V.mul(u, b.g); if (T > 8 && V.len(c) > am * .98) { a.tf += dt * 1.5; } else if (T > 60 && a.ph === 3 && V.len(c) < am * .6) a.tf -= dt * .5; a.c = c;
    S.turnTo(v, V.norm(c), dt, 1.6); const k = Math.max(0, V.dot(v.f, V.norm(c))); v.thr = clamp(V.len(c) / am * (k > .8 ? 1 : .3), v.cur.min, 1);
    if (T <= .6) { if (a.ph === 3) { a.ph = 4; a.tf = v.t + 88; } else a.ph = 5; }
    return;
  }
  // ostatnie metry: nad płytę i pionowo w dół
  const hg = Math.max(v.hg, 0), e0 = V.sub(tr, v.r), e = V.mad(e0, u, -V.dot(e0, u)), L = V.len(e), vd = V.dot(vs, u), vh = V.mad(vs, u, -vd), gg = b.mu / V.dot(v.r, v.r); a.fin = 1;
  const want = L > .05 ? V.mul(e, Math.min(L * .2, Math.min(18, 2.2 + hg * .12)) / L) : [0, 0, 0]; let al = V.mul(V.sub(want, vh), .75); const lm = hg < 1.2 ? 0 : hg < 6 ? .35 : .9, ll = V.len(al); if (ll > lm) al = V.mul(al, lm / ll);
  let vt = -clamp(.2 * hg + .65, .85, 14); if (hg < 16 + L * .25 && L > 2.5) vt = clamp((16 + L * .25 - hg) * .3, 0, 2); const av = clamp((vt - vd) * 1.4 + gg, .2 * gg, am), c = V.add(V.mul(u, av), al); S.turnTo(v, V.norm(c), dt, 1.4); v.thr = clamp(V.len(c) / am, v.cur.min, 1); if (v.cur.min * am > gg * .9) v.thr = vd < vt - .5 ? Math.max(v.thr, v.cur.min) : vd > vt + .4 ? 0 : v.thr;
};
// start z powierzchni w płaszczyźnie, z której da się wrócić na Ziemię
MB.upN = v => { const d = V.norm(V.mul(P.bodyRel(b, v.t + .1 * DAY).v, -1)); return V.norm(V.cross(V.norm(v.r), d)); };
G.MB = MB; if (typeof module !== 'undefined') module.exports = MB;
})(typeof window !== 'undefined' ? window : globalThis);
