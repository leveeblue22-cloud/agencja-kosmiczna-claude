// Medale za kamienie milowe. s.med = {id: chwila zdobycia}; wartość ujemna = zdobyty wcześniej, nie liczy się w wyścigu w pokoju.
(function (G) {
'use strict';
const F = k => s => s.facts[k], L = [
  ['start', 'Pierwszy start', 'Wystrzel rakietę', s => s.stat.n > 0],
  ['orbita', 'Orbita Ziemi', 'Wejdź na orbitę Ziemi', F('earth.o')],
  ['ty', 'Astronauta', 'Poleć osobiście', s => s.crew[0] && s.crew[0].me && s.crew[0].fl > 0],
  ['odzysk', 'Druga szansa', 'Odzyskaj stopień rakiety', s => s.stat.rec > 0],
  ['oko', 'Bystre oko', 'Znajdź 10 miejsc na Księżycu przez lunetę', s => s.obs && s.obs.f.length >= 10],
  ['stacja', 'Dom na orbicie', 'Zbuduj stację kosmiczną', s => !!s.base],
  ['ksiezyc', 'Orbita Księżyca', 'Wejdź na orbitę Księżyca', F('moon.o')],
  ['laduj', 'Pył na nogach', 'Wyląduj na Księżycu', F('moon.l')],
  ['baza', 'Osadnicy', 'Postaw bazę na Księżycu', s => !!s.moon],
  ['mars', 'Czerwona planeta', 'Doleć do Marsa', s => s.facts['mars.f'] || s.facts['mars.o'] || s.facts['mars.l']],
  ['marsl', 'Pierwszy ślad', 'Wyląduj na Marsie', F('mars.l')],
  ['dalej', 'Daleko od domu', 'Doleć do Jowisza albo dalej', s => Object.keys(s.facts).some(k => /^(jupiter|io|europa|ganymede|callisto|saturn|titan|enceladus|uranus|neptune|triton|pluto)\./.test(k))],
  ['atlas', 'Kartograf', 'Odwiedź 25 układów w atlasie', s => (s.uk || []).length >= 25]];
const M = { L }; let T = 0;
const ico = (on, col) => `<svg viewBox="0 0 24 24" width="30" height="30" aria-hidden="true"><path d="M7 2h4l2 7H9zM17 2h-4l-2 7h4z" fill="${on ? col : '#4a4d53'}"/><circle cx="12" cy="15" r="6.5" fill="${on ? '#d9a93a' : 'none'}" stroke="${on ? '#8a6414' : '#6a6e75'}" stroke-width="1.5"/></svg>`;
M.check = s => { const old = s.med, m = s.med = old || {}, now = Date.now(); if (s.real && !s.medR) { s.medR = 1; for (const k in m) m[k] = -Math.abs(m[k]); } const got = L.filter(q => !m[q[0]] && q[3](s)); if (!got.length) return got; for (const q of got) m[q[0]] = old ? now : -now; return got; };
M.tick = dt => { T -= dt; const s = CO.S; if (T > 0 || !s || HQ.mode === 'title') return; T = 2; const first = !s.med, g = M.check(s); if (!g.length) return; if (first) HQ.toast(`Masz już medale: ${g.length} z ${L.length}`, 'Zobaczysz je w zakładce Odkrycia.'); else for (const q of g) HQ.toast('Medal: ' + q[1], 'Zakładka Odkrycia', '#d9a93a'); CO.save(); };
M.n = s => Object.keys(s.med || {}).length;
M.html = s => `<div class="sec"><h2>Medale: ${M.n(s)} z ${L.length}</h2><div class="med">${L.map(q => { const on = (s.med || {})[q[0]]; return `<div class="${on ? '' : 'off'}">${ico(on, s.col)}<p><b>${q[1]}</b><span>${on ? 'Zdobyty' : q[2]}</span></p></div>`; }).join('')}</div></div>`;
// do pokoju: czasy zdobycia w kolejności listy, 0 = brak albo zdobyty przed wejściem w prawdziwy czas
M.list = s => L.map(q => Math.max(0, (s.med || {})[q[0]] || 0));
M.race = (s, ps) => { const all = [{ n: s.name, col: s.col, m: M.list(s) }, ...ps.map(p => ({ n: p.n, col: p.col, m: p.st.med || [] }))]; const r = L.map((q, i) => { const w = all.filter(a => a.m[i] > 0).sort((a, b) => a.m[i] - b.m[i])[0]; return w ? [q, w] : null; }).filter(Boolean); return `<div class="sec"><h2>Kto pierwszy</h2>${r.length ? r.map(([q, w]) => `<p><i class="dot" style="background:${w.col}"></i>${q[1]}: <b>${HQ.esc(w.n)}</b></p>`).join('') : '<p class="mu">Nikt nie zdobył jeszcze medalu w prawdziwym czasie. Wyścig trwa!</p>'}</div>`; };
G.MED = M;
})(window);
