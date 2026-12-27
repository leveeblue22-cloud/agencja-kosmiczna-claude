// Rzeźba terenu: ta sama funkcja liczy wysokość dla fizyki i dla siatki 3D.
(function (G) {
'use strict';
const P = G.PH || require('./phys.js'), S = G.SIM || require('./sim.js');
function hsh(x, y, z, s) { let h = Math.imul(x, 374761393) ^ Math.imul(y, 668265263) ^ Math.imul(z, 2147483647) ^ Math.imul(s, 1274126177); h = Math.imul(h ^ (h >>> 13), 1274126177); h ^= h >>> 16; h = Math.imul(h, 2246822519); return (h ^ (h >>> 13)) >>> 0; }
const U = 1 / 4294967296;
function vn(x, y, z, s) { const i = Math.floor(x), j = Math.floor(y), k = Math.floor(z), f = x - i, g = y - j, h = z - k, u = f * f * f * (f * (f * 6 - 15) + 10), v = g * g * g * (g * (g * 6 - 15) + 10), w = h * h * h * (h * (h * 6 - 15) + 10);
  const a = hsh(i, j, k, s), b = hsh(i + 1, j, k, s), c = hsh(i, j + 1, k, s), d = hsh(i + 1, j + 1, k, s), e = hsh(i, j, k + 1, s), m = hsh(i + 1, j, k + 1, s), n = hsh(i, j + 1, k + 1, s), o = hsh(i + 1, j + 1, k + 1, s);
  const p = a + (b - a) * u, q = c + (d - c) * u, r = e + (m - e) * u, t = n + (o - n) * u, y1 = p + (q - p) * v, y2 = r + (t - r) * v; return (y1 + (y2 - y1) * w) * U * 2 - 1; }
function fbm(x, y, z, n, s) { let a = .5, r = 0; for (let i = 0; i < n; i++) { r += a * vn(x, y, z, s + i); const t = x; x = y * 2.03 + 17.3; y = z * 2.03 + 5.1; z = t * 2.03 + 9.7; a *= .5; } return r; }
function crat(x, y, z, dens, s) { const i0 = Math.floor(x - .5), j0 = Math.floor(y - .5), k0 = Math.floor(z - .5); let r = 0; for (let n = 0; n < 8; n++) { const i = i0 + (n & 1), j = j0 + ((n >> 1) & 1), k = k0 + (n >> 2), a = hsh(i, j, k, s) * U; if (a > dens) continue; const b = hsh(i, j, k, s + 7) * U, R = .13 + .36 * b * b, cx = i + .5 + (hsh(i, j, k, s + 1) * U - .5) * .4, cy = j + .5 + (hsh(i, j, k, s + 2) * U - .5) * .4, cz = k + .5 + (hsh(i, j, k, s + 3) * U - .5) * .4, d = Math.sqrt((x - cx) ** 2 + (y - cy) ** 2 + (z - cz) ** 2) / R; if (d > 2.2) continue; const fr = .45 + .55 * (a / dens); r += R * fr * (d < 1 ? (Math.max(d * d - 1, -.8)) * .2 + .055 : .055 * Math.exp(-(d - 1) * 4.2)); } return r; }
// amp: [falistość 60 km, 6 km, drobne], cr: siła kraterów, dun: wydmy
const T = {
  moon: { a: [420, 60, 2.2], cr: 1, s: 11 }, mercury: { a: [500, 70, 2.5], cr: 1, s: 23 }, mars: { a: [380, 45, 1.6], cr: .55, s: 37, dun: 1 }, venus: { a: [300, 60, 1.2], cr: .1, s: 41 }, io: { a: [300, 40, 1.5], cr: 0, s: 51 },
  europa: { a: [40, 22, 1.4], cr: .06, s: 61, rid: 1 }, ganymede: { a: [160, 50, 2], cr: .5, s: 71, rid: .5 }, callisto: { a: [180, 60, 2.4], cr: 1, s: 81 }, titan: { a: [120, 30, .8], cr: .05, s: 91, dun: 1.6 }, enceladus: { a: [90, 40, 2], cr: .25, s: 101, rid: .6 }, triton: { a: [120, 40, 1.6], cr: .1, s: 111, rid: .5 }
};
// osie lokalne (wschód, południe) w układzie ciała; układ ciała jest lewoskrętny, stąd kolejność iloczynów
const { V } = P; function axes(d) { let E = V.cross(d, [0, 1, 0]); E = V.len(E) < .01 ? [1, 0, 0] : V.norm(E); return { E, S: V.cross(d, E) }; }
// plac pod bazę na Księżycu: wyrównany grunt i zacienione dołki z lodem [x, z, promień]
const sd = P.llDir(-76.25 * P.DEG, -1 * P.DEG), SITE = Object.assign({ d: sd, pits: [[-190, -330, 24], [330, -300, 20], [-420, 180, 28], [90, 520, 22]] }, axes(sd)), MR = P.B.moon.R; let H0 = null;
const near = (d, l) => V.dot(d, sd) > 1 - l * l / (2 * MR * MR);
function height(b, d, lod) {
  if (b.id !== 'moon' || !near(d, 1400)) return height0(b, d, lod); if (H0 === null) H0 = height0(b, sd, 60);
  const q = V.mul(V.sub(d, sd), MR), x = V.dot(q, SITE.E), z = V.dot(q, SITE.S), r = Math.hypot(x, z), sm = (a, c, v) => { v = Math.min(1, Math.max(0, (v - a) / (c - a))); return v * v * (3 - 2 * v); }, k = sm(230, 900, r); let h = height0(b, d, lod); h = H0 + (h - H0) * (.02 + .98 * k);
  for (const p of SITE.pits) { const u = Math.hypot(x - p[0], z - p[1]) / p[2]; if (u < 2.2) h += p[2] * (u < 1 ? .3 * (u * u - 1) + .05 : .05 * Math.exp(-(u - 1) * 4)); } return h;
}
function height0(b, d, lod) { // d: kierunek jednostkowy w układzie ciała; lod: rozmiar szczegółu w metrach
  const c = T[b.id]; if (!c) return 0; const R = b.R, x = d[0] * R, y = d[1] * R, z = d[2] * R, s = c.s; lod = lod || .5;
  let h = c.a[0] * fbm(x / 6e4, y / 6e4, z / 6e4, lod > 4000 ? 3 : 5, s); if (lod < 3000) h += c.a[1] * fbm(x / 3500, y / 3500, z / 3500, lod > 200 ? 3 : 5, s + 9); if (lod < 40) h += c.a[2] * fbm(x / 45, y / 45, z / 45, lod < 2 ? 5 : 3, s + 19);
  if (c.cr) { let q = 0; for (const f of [26000, 7000, 1900, 420, 90, 21]) { if (f < lod * 4) break; q += crat(x / f, y / f, z / f, f > 5000 ? .5 : f > 300 ? .42 : .5, s + 31 + (f | 0) % 97) * f; } h += q * c.cr; }
  if (c.dun && lod < 60) { const w = Math.max(0, fbm(x / 9000, y / 9000, z / 9000, 2, s + 77) + .1) * 2; if (w > 0) { const q = Math.sin((x + z * .4) / 38 + 3 * vn(x / 300, y / 300, z / 300, s + 5)); h += w * c.dun * 2.2 * (1 - Math.abs(q)); } }
  if (c.rid && lod < 1500) { const q = 1 - Math.abs(vn(x / 5200, y / 5200, z / 5200, s + 55)) * 7; if (q > 0) h += c.rid * 90 * q * q; const e = 1 - Math.abs(vn(x / 900, y / 900, z / 900, s + 56)) * 6; if (e > 0) h += c.rid * 9 * e * e; }
  return h;
}
S.terrain = height;
const API = { height, vn, fbm, hsh, T, axes, SITE, near };
G.TER = API; if (typeof module !== 'undefined') module.exports = API;
})(typeof window !== 'undefined' ? window : globalThis);
