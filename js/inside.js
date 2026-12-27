// Wnętrze stacji: układ pomieszczeń, ruch w nieważkości, eksperymenty i modele. Układ i eksperymenty działają też w Node.
(function (G) {
'use strict';
const P = G.PH || require('./phys.js'), D = G.DATA || require('./data.js'), ST = G.STA || require('./station.js');
const { V, clamp, DEG } = P, IN = {}, HW = 1.05, RAD = .3, HOLE = .64;
const neg = a => a.map(x => x ? -x : 0), dot = V.dot, add = V.add, mul = V.mul, mad = V.mad;

// --- układ pomieszczeń w osiach stacji ---
// kopuła: kierunek zależy od portu, do którego przyłączył się moduł
const cupDir = p => p === 2 ? [0, 1, 0] : p === 4 ? [0, -1, 0] : [0, 0, 1];
IN.plan = function (sta) {
  const hab = sta.mods.find(m => m.id === 'mhab' && m.p), c = hab ? cupDir(hab.p) : [0, 0, 1], up0 = c[2] ? neg(c) : [0, 0, 1], rooms = [], free = [];
  const box = (a, b, r, k) => free.push({ lo: a.map((x, i) => Math.min(x, b[i]) - r[i] + RAD), hi: a.map((x, i) => Math.max(x, b[i]) + r[i] - RAD), k });
  const side = (u, w) => u.map(x => x ? RAD : w);
  rooms.push({ k: 'core', u: [0, 1, 0], up: up0, a0: -4.1, a1: 4.1, n: 'Moduł główny' }); box([0, -4.1, 0], [0, 4.1, 0], [HW, 0, HW], 0);
  for (const m of sta.mods) { if (!m.p) continue; const u = ST.PORTS[m.p][1], L = D.PAY[m.id].len, at = d => [u[0] * d, 3, u[2] * d], up = m.id === 'mhab' && (m.p === 2 || m.p === 4) ? neg(cupDir(m.p)) : u[0] ? up0 : [0, 1, 0]; const r = { k: m.id === 'mhab' ? 'hab' : 'lab', p: m.p, u, up: u[0] && !up0[2] ? [0, 0, 1] : up, a0: 3.65, a1: 2.75 + L - .55, n: m.id === 'mhab' ? 'Kopuła' : 'Laboratorium', o: [0, 3, 0] };
    const i = rooms.push(r) - 1; box(at(r.a0), at(r.a1), side(u, HW), i); box(at(.4), at(r.a0 + .7), side(u, HOLE), i); if (r.k === 'hab') { const cd = cupDir(m.p); r.c = cd; r.cz = 2.75 + L - 3; const q = at(r.cz); box(mad(q, cd, .3), mad(q, cd, 2.25), side(cd, .78), i); } }
  for (const p of [0, 5]) { const s = p ? -1 : 1; if (sta.busy.includes(p) || sta.own === p) box([0, 3.6 * s, 0], [0, 4.95 * s, 0], [HOLE, RAD, HOLE], 0); }
  for (const r of rooms) { r.o = r.o || [0, 0, 0]; r.s = V.cross(r.up, r.u); }
  return { rooms, free, c, sta };
};
// punkt pomieszczenia -> stacja: x w bok, y w górę, z wzdłuż
const toSta = (r, x, y, z) => add(r.o, add(add(mul(r.s, x), mul(r.up, y)), mul(r.u, z)));
IN.toSta = toSta;
const inBox = (b, p) => p[0] >= b.lo[0] && p[0] <= b.hi[0] && p[1] >= b.lo[1] && p[1] <= b.hi[1] && p[2] >= b.lo[2] && p[2] <= b.hi[2];
IN.inside = (pl, p) => pl.free.some(b => inBox(b, p));
IN.room = (pl, p) => { const b = pl.free.find(q => inBox(q, p)); return pl.rooms[b ? b.k : 0]; };
// ruch z poślizgiem po ścianach; przy przejściu ciało samo trafia w otwór
IN.move = function (pl, p, v, dt, soft) {
  p = p.slice(); v = v.slice(); let hit = 0;
  for (let i = 0; i < 3; i++) { const q = p.slice(); q[i] += v[i] * dt; if (IN.inside(pl, q)) { p = q; continue; } hit = Math.max(hit, Math.abs(v[i])); const sp = v[i]; v[i] *= soft ? -.12 : -.7; if (!soft || Math.abs(sp) < .08) continue; for (const b of pl.free) { if (q[i] < b.lo[i] || q[i] > b.hi[i]) continue; const e = q.map((x, k) => k === i ? 0 : clamp(x, b.lo[k], b.hi[k]) - x), l = V.len(e); if (l > .001 && l < .55) { v = mad(v, e, Math.min(1.1, .5 + l) / l); v[i] = sp * .92; break; } } }
  return { p, v, hit };
};

// --- eksperymenty ---
IN.EXP = [
  { id: 'flame', n: 'Płomień w nieważkości', h: 'Trzymaj „Tlen”, żeby podać go więcej. Wskaźnik ma zostać w zielonym polu.', b: [['up', 'Tlen']], f: 'Bez ciążenia gorące powietrze nie ucieka w górę, więc płomień jest niebieską kulą.' },
  { id: 'water', n: 'Kula wody', h: 'Dolewaj powoli. Gdy kula za mocno się trzęsie, część wody odpadnie.', b: [['up', 'Dolej wody']], f: 'Woda sama robi się kulą, bo jej powierzchnia ściąga się jak cienka gumka.' },
  { id: 'cryst', n: 'Hodowla kryształu', h: 'Kryształ rośnie, gdy temperatura powoli spada. Idź za zielonym polem.', b: [['dn', 'Chłodniej'], ['up', 'Cieplej']], f: 'W nieważkości kryształy rosną równiej. Pomaga to badać białka i szukać leków.' }];
IN.exNew = id => ({ id, val: id === 'water' ? .1 : id === 'cryst' ? .8 : .5, vel: 0, prog: 0, wob: 0, t: 0, lo: .42, hi: .68, msg: '', done: 0, was: 0 });
IN.exStep = function (x, dt, k) {
  if (x.done) return x; x.t += dt; const up = k.up ? 1 : 0, dn = k.dn ? 1 : 0; x.msg = '';
  if (x.id === 'flame') { x.vel += ((up ? .42 : -.34) + .1 * Math.sin(x.t * 1.7) - x.vel) * Math.min(1, dt * 4); x.val = clamp(x.val + x.vel * dt, 0, 1); const ok = x.val > x.lo && x.val < x.hi; x.prog = clamp(x.prog + (ok ? dt / 8 : -dt / 16), 0, 1); if (x.val <= .02) { x.val = .5; x.vel = 0; x.prog *= .5; x.t = 0; x.msg = 'Płomień zgasł. Zapalam jeszcze raz.'; } if (x.prog >= 1) x.done = 1; }
  if (x.id === 'water') { x.lo = .92; x.hi = 1; if (up && !x.was) { x.val = Math.min(1, x.val + .075); x.wob += .34; } x.wob *= Math.exp(-dt * .62); if (x.wob > 1) { x.val = Math.max(.1, x.val - .2); x.wob = .55; x.msg = 'Za szybko. Część wody odpłynęła.'; } x.prog = clamp((x.val - .1) / .82, 0, 1); if (x.val >= .92 && x.wob < .22) x.done = 1; }
  if (x.id === 'cryst') { x.vel += ((up - dn) * .3 + .05 * Math.sin(x.t * 1.1) - x.vel) * Math.min(1, dt * 3); x.val = clamp(x.val + x.vel * dt, 0, 1); const c = .8 - .55 * x.prog; x.lo = c - .11; x.hi = c + .11; const ok = x.val > x.lo && x.val < x.hi; x.prog = clamp(x.prog + (ok ? dt / 11 : -dt / 40), 0, 1); if (x.prog >= 1) x.done = 1; }
  x.was = up; return x;
};
// co widać pod stacją: [nazwa, szerokość od, do, długość od, do]
const REG = [['Polska', 49, 55, 14, 24], ['Morze Śródziemne', 31, 42, 0, 35], ['Skandynawia', 55, 71, 5, 30], ['Europa', 37, 60, -10, 40], ['Sahara', 15, 34, -15, 33], ['Półwysep Arabski', 13, 32, 34, 58], ['Madagaskar', -26, -12, 43, 51], ['Afryka', -35, 15, 9, 45], ['Afryka Zachodnia', 4, 15, -17, 10], ['Himalaje', 27, 36, 72, 98], ['Indie', 7, 27, 69, 89], ['Japonia', 30, 46, 129, 146], ['Chiny', 21, 45, 86, 122], ['Syberia', 50, 73, 40, 170], ['Azja Środkowa', 36, 50, 45, 86], ['Indonezja', -10, 8, 95, 141], ['Azja Południowo-Wschodnia', 8, 22, 92, 110], ['Australia', -39, -11, 113, 154], ['Nowa Zelandia', -47, -34, 166, 179], ['Kanada', 50, 72, -140, -56], ['Stany Zjednoczone', 30, 50, -125, -75], ['Karaiby', 10, 27, -86, -60], ['Meksyk', 15, 30, -115, -92], ['Amazonia', -14, 4, -74, -50], ['Andy', -40, 2, -80, -66], ['Brazylia', -33, -3, -58, -35], ['Patagonia', -55, -33, -74, -57]];
IN.below = (la, lo) => { for (const q of REG) if (la >= q[1] && la <= q[2] && lo >= q[3] && lo <= q[4]) return q[0]; return la < -58 ? 'Antarktyda' : la > 72 ? 'Arktyka' : lo > 20 && lo < 115 && la < 28 ? 'Ocean Indyjski' : lo > -70 && lo <= 20 ? 'Atlantyk' : 'Pacyfik'; };
IN.ll = (v) => { const q = P.latlon(P.B.earth, v.r, v.t); return [q.lat / DEG, q.lon / DEG]; };

// --- gracz w środku ---
let w = null, pl = null; const E = () => w && w.eva && w.eva.kind === 'in' ? w.eva : null; IN.eva = E;
// stacja ustawia się kopułą w stronę Ziemi
IN.face = function () { const s = w.sta, r = V.norm(s.at(w.v.t).r), N = s.W, c = pl.c; if (c[2]) { s.f = N.slice(); s.z = neg(r); s.s = V.cross(s.f, s.z); } else { s.f = mul(r, -c[1]); s.s = N.slice(); s.z = V.cross(s.s, s.f); } };
IN.start = function (world) {
  w = world; w.sta.own = w.v.dk.p; pl = IN.plan(w.sta); IN.pl = pl; const s = w.v.dk.p ? -1 : 1, r0 = pl.rooms[0];
  w.eva = { kind: 'in', p: [0, 4.2 * s, 0], v: [0, -.35 * s, 0], fw: [0, -s, 0], up: r0.up.slice(), t: 0, ex: null, fl: [], hit: 0 }; const rr = [[.4, 1.2, .3], [-.45, -.6, -.2], [.2, -2.6, .5], [-.3, 2.4, -.5], [.5, 3.2, .1]]; w.eva.fl = rr.map((p, i) => ({ p, v: [.03 * Math.sin(i * 2), .05 * Math.cos(i * 3), .03 * Math.sin(i * 5)], a: [i, i * 2, 0], w: [.2 + i * .05, .3, .1], k: i })); IN.face(); w.flags.ins = 1; if (!w.flags.exd) w.flags.exd = {}; if (!w.flags.pho) w.flags.pho = []; w.say(`${w.v.crew[0]} wpływa na stację`, 'walk'); IN.ppl = people();
};
// reszta załogi przy pracy
function people() { const n = w.v.crew.slice(1).concat(...(w.parked || []).map(k => k.crew || [])).slice(0, 3), L = []; const C = pl.rooms[0], lab = pl.rooms.find(r => r.k === 'lab'), hab = pl.rooms.find(r => r.k === 'hab'); const S = [[C, -.38, -.1, -1.55, -1], lab ? [lab, -.38, 0, lab.a1 - 1.9, -1] : [C, .38, .1, -3.1, 1], hab ? [hab, .38, 0, hab.a0 + 1.1, 1] : [C, -.38, .1, .7, -1]]; n.forEach((nm, i) => { const [r, x, y, z, d] = S[i]; L.push({ n: nm, r, p: toSta(r, x, y, z), d: mul(r.s, d), up: r.up, i }); }); return L; }
const TALK = ['Pierwszej nocy nie wiadomo, gdzie jest góra. Potem przestaje to mieć znaczenie.', 'Codziennie ćwiczymy dwie godziny, żeby mięśnie nie osłabły.', 'Wschód Słońca mamy tu co półtorej godziny.', 'Nie zostawiaj łyżki luzem. Znajdziesz ją potem w filtrze powietrza.', 'Woda do picia to w dużej części oczyszczona para z naszych oddechów.', 'Z kopuły widać burze. Pioruny skaczą z chmury na chmurę.'];
const exAt = i => { const r = pl.rooms.find(q => q.k === 'lab'); return r && { r, z: r.a0 + 1.05 + i * 1.55 }; }; IN.exAt = exAt;
const dist = (a, b) => V.len(V.sub(a, b));
IN.goals = () => { const e = E(); if (!e || e.ex) return []; const o = [['Statek', [0, 4.7 * (w.v.dk.p ? -1 : 1), 0]]]; for (const r of pl.rooms.slice(1)) { const here = IN.room(pl, e.p) === r; if (!here) o.push([r.n, toSta(r, 0, 0, 1.6)]); } for (const q of IN.ppl) { const l = dist(e.p, q.p); if (l < 3.2 && l > .5) o.push([q.n, mad(q.p, q.up, .74), 1]); } return o; };
IN.acts = function () {
  const e = E(), o = []; if (!e) return o; const F = w.flags; if (e.ex) { if (e.ex.done) o.push({ id: 'exok', n: 'Zapisz wynik', main: 1, fn: () => { F.exd[e.ex.id] = 1; if (w.onins) w.onins('ex', IN.EXP.find(q => q.id === e.ex.id)); e.ex = null; } }); o.push({ id: 'exno', n: e.ex.done ? 'Zamknij' : 'Przerwij eksperyment', fn: () => { e.ex = null; } }); if (e.ex.done) o.pop(); return o; }
  const r = IN.room(pl, e.p); if (r.k === 'lab') { let b = null, bl = 1.35; IN.EXP.forEach((q, i) => { const a = exAt(i), l = dist(e.p, toSta(r, .5, 0, a.z)); if (l < bl) { bl = l; b = [q, i]; } }); if (b) o.push({ id: 'exp', n: b[0].n, tx: F.exd[b[0].id] ? 'Zrobione. Nowy wynik po kolejnym miesiącu pobytu' : 'Eksperyment', main: !F.exd[b[0].id], fn: () => { e.ex = IN.exNew(b[0].id); e.ex.i = b[1]; e.v = [0, 0, 0]; if (w.onins) w.onins('start'); } }); }
  if (r.k === 'hab' && r.c && dot(V.sub(e.p, r.o), r.c) > 1.25) { const q = IN.ll(w.v), n = IN.below(q[0], q[1]), had = F.pho.includes(n); o.push({ id: 'photo', n: 'Zrób zdjęcie', tx: `Pod Tobą: ${n}`, main: !had, fn: () => { e.shot = 1; if (w.onins) w.onins('photo', { n, had, k: F.pho.length }); if (!had) F.pho.push(n); } }); }
  const s = IN.ppl.find(q => dist(e.p, q.p) < 1.5); if (s) o.push({ id: 'talk', n: 'Porozmawiaj', tx: s.n, fn: () => { e.tk = ((e.tk === undefined ? s.i * 2 : e.tk) + 1) % TALK.length; if (w.onins) w.onins('talk', { n: s.n, tx: TALK[e.tk] }); } });
  if (r.k === 'hab' && !(r.c && dot(V.sub(e.p, r.o), r.c) > 1.25) || r.k === 'core' && pl.rooms.every(q => q.k !== 'hab')) w.real || o.push({ id: 'sleep', n: 'Prześpij się 8 godzin', fn: () => { w.skipTo(w.v.t + 8 * 3600); IN.face(); e.v = [0, 0, 0]; if (w.onins) w.onins('sleep'); } });
  const nr = Math.abs(e.p[1]) > 3.3 && e.p[1] * (w.v.dk.p ? -1 : 1) > 0 && Math.hypot(e.p[0], e.p[2]) < .8; o.push({ id: 'in', n: 'Wróć do statku', main: 0, fn: () => EV.stop(), near: nr }); return o;
};
IN.look = (dx, dy) => { const e = E(); if (!e || e.ex) return; let r = V.cross(e.fw, e.up); e.fw = V.rot(e.fw, e.up, -dx * .0034); r = V.norm(V.cross(e.fw, e.up)); e.fw = V.norm(V.rot(e.fw, r, -dy * .0034)); e.up = V.norm(V.cross(r, e.fw)); };
IN.update = function (dt, k, jx, jy) {
  const e = E(); if (!e) return; e.t += dt; IN.face(); const r = V.norm(V.cross(e.fw, e.up));
  if (e.ex) { const x = e.ex, m = IN.exStep(x, dt, k); if (m.msg && w.onins) w.onins('msg', m.msg); if (x.done && !x.told) { x.told = 1; if (EV.onmode) EV.onmode(); } e.v = mul(e.v, Math.exp(-dt * 3)); }
  else {
    if (k.lx) IN.look(k.lx * dt * 420, 0);
    const ix = clamp((k.d ? 1 : 0) - (k.a ? 1 : 0) + jx, -1, 1), iy = clamp((k.w ? 1 : 0) - (k.s ? 1 : 0) + jy, -1, 1), iu = (k.up ? 1 : 0) - (k.dn ? 1 : 0), a = add(add(mul(e.fw, iy), mul(r, ix)), mul(e.up, iu)), on = V.len(a) > .05, mx = k.run ? 2.2 : 1.25; if (on) e.v = mad(e.v, a, dt * (k.run ? 3 : 1.9)); e.v = mul(e.v, Math.exp(-dt * (k.brake ? 4 : on ? .5 : 1.1))); const l = V.len(e.v); if (l > mx) e.v = mul(e.v, mx / l);
    const q = IN.move(pl, e.p, e.v, dt, 1); if (q.hit > .45 && e.t - e.hit > .4) { e.hit = e.t; if (EV.onstep) EV.onstep(); } e.p = q.p; e.v = q.v;
    // głowa powoli ustawia się zgodnie z „górą” pomieszczenia
    const u = IN.room(pl, e.p).up, h = V.sub(u, mul(e.fw, dot(u, e.fw))), hl = V.len(h); if (hl > .35) { const t = V.norm(h), s = clamp(dot(V.cross(e.up, t), e.fw), -1, 1), c = dot(e.up, t), an = Math.atan2(s, c); e.up = V.rot(e.up, e.fw, an * Math.min(1, dt * 1.1 * hl)); } e.fw = V.norm(e.fw); e.up = V.norm(V.sub(e.up, mul(e.fw, dot(e.up, e.fw))));
  }
  // ludzi się nie przenika
  for (const q of IN.ppl) { const d = V.sub(e.p, q.p), l = V.len(d); if (l < .55 && l > .01) { const m = IN.move(pl, e.p, mul(d, (.55 - l) * 5 / l), dt); e.p = m.p; } }
  // drobiazgi w powietrzu
  for (const f of e.fl) { const q = IN.move(pl, f.p, f.v, Math.min(dt, .05)); f.p = q.p; f.v = mul(q.v, V.len(q.v) > .3 ? Math.exp(-dt) : 1); f.a = f.a.map((x, i) => x + f.w[i] * dt); const d = V.sub(f.p, e.p), l = V.len(d); if (l < .5 && l > .01) { const n = mul(d, 1 / l), c = dot(V.sub(e.v, f.v), n); if (c > 0) { f.v = mad(f.v, n, c * 1.1 + .05); f.w = [n[1] * 2, n[2] * 2, n[0] * 2]; } } }
};
IN.stop = () => { if (w && w.sta) w.sta.own = undefined; w = null; };
G.IN = IN; if (typeof module !== 'undefined') module.exports = IN;
})(typeof window !== 'undefined' ? window : globalThis);
