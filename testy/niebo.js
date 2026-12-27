// sprawdza niebo obserwatorium: fazy Księżyca z kalendarza, wysokości, strony na tarczy
const P = require('../js/phys.js'), SI = require('../js/skyinfo.js'); let bad = 0; const ok = (n, c, x) => { console.log(c ? 'ok  ' : 'BŁĄD', n, x === undefined ? '' : x); if (!c) bad++; };
const T = (...a) => P.fromDate(Date.UTC(...a));
for (const [n, t, k] of [['pełnia 3.03.2026', T(2026, 2, 3, 11, 38), 1], ['nów 12.08.2026', T(2026, 7, 12, 17, 37), 0], ['pełnia 24.12.2026', T(2026, 11, 24, 1, 28), 1], ['nów 7.01.2027', T(2027, 0, 7, 20, 24), 0]]) { const q = SI.phase('moon', t).k; ok(n, Math.abs(q - k) < .04, q.toFixed(3)); }
ok('przybywa po nowiu', SI.phase('moon', T(2027, 0, 12)).up === 1); ok('ubywa po pełni', SI.phase('moon', T(2026, 11, 29)).up === 0);
for (const s of SI.SITES) { const h = []; for (let i = 0; i < 24; i++) h.push(SI.alt('sun', s, T(2027, 2, 20, i))); const n = h.indexOf(Math.max(...h)), w = (12 - s.lon / 15 + 24) % 24; ok('południe: ' + s.id, Math.min(Math.abs(n - w), 24 - Math.abs(n - w)) < 1.3 && Math.abs(Math.max(...h) - (90 - Math.abs(s.lat))) < 3, n + ' UTC, ' + Math.max(...h).toFixed(0) + '°'); const t = SI.nextGood(s, T(2027, 2, 1)); ok('dobra noc: ' + s.id, SI.good(s, t)); }
{ const t = T(2027, 0, 15), e = SI.spot({ la: 0, lo: 0 }, t), c = P.bodyRel(P.B.moon, t).r; ok('środek tarczy patrzy na Ziemię', P.V.ang(e.d, P.V.mul(c, -1)) < .13); // wschód Księżyca (Morze Przesileń) leży po stronie nieba zachodniej
  const A = SI.axes(SI.SITES[1], t), v = P.V.sub(SI.spot({ la: 0, lo: 80 }, t).r, c), west = P.V.cross(P.V.norm(c), P.B.earth.pole); ok('Morze Przesileń po zachodniej stronie nieba', P.V.dot(v, west) > 0); }
ok('nazwy na widocznej stronie', SI.MOON.every(f => Math.abs(f.lo) < 80 && Math.abs(f.la) < 65), SI.MOON.length); for (let i = 0, t = T(2026, 11, 27); i < 6; i++) console.log('teraz najlepiej:', SI.best(t + i * 14400).n, SI.alt('moon', SI.best(t + i * 14400), t + i * 14400).toFixed(0) + '°');
process.exit(bad ? 1 : 0);
