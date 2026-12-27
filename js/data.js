// Dane gry: silniki, ładunki, technologie, kontrakty, odkrycia. Kwoty w mln $.
(function (G) {
'use strict';
// F0/F1 ciąg na poziomie morza / w próżni [N], I0/I1 impuls właściwy [s], m masa [kg], rel niezawodność startowa, min = najniższy ciąg, re = liczba zapłonów
const PROP = { kero: { n: 'nafta + tlen', rho: 1030, fr: .048, c: 1.0 }, meth: { n: 'metan + tlen', rho: 830, fr: .05, c: .9 }, hyd: { n: 'wodór + tlen', rho: 361, fr: .095, c: 4 }, stor: { n: 'hydrazyna + NTO', rho: 1180, fr: .075, c: 60 }, nuc: { n: 'wodór', rho: 71, fr: .16, c: 5 } };
const ENG = {
  iskra: { n: 'Iskra', fuel: 'kero', F0: 25e3, F1: 27.5e3, I0: 303, I1: 317, m: 35, d: .32, c: .13, rel: .985, min: .5, re: 1, tx: 'Mały silnik drukowany w 3D. Dobry na pierwsze loty.' },
  iskraV: { n: 'Iskra próżniowa', fuel: 'kero', F0: 0, F1: 27e3, I0: 100, I1: 343, m: 40, d: 1.0, c: .18, rel: .985, min: .5, re: 6, vac: 1, tx: 'Iskra z długą dyszą do pracy w próżni.' },
  zefir: { n: 'Zefir', fuel: 'kero', F0: 845e3, F1: 981e3, I0: 282, I1: 311, m: 470, d: .92, c: .9, rel: .985, min: .4, re: 6, tech: 'zefir', tx: 'Koń roboczy. Ciąg regulowany do 40%, więc może lądować.' },
  zefirV: { n: 'Zefir próżniowy', fuel: 'kero', F0: 0, F1: 981e3, I0: 100, I1: 348, m: 550, d: 3.0, c: 1.3, rel: .985, min: .4, re: 6, vac: 1, tech: 'zefir', tx: 'Wielka dysza rozprężna. Silnik górnych stopni.' },
  kelwin: { n: 'Kelwin', fuel: 'hyd', F0: 0, F1: 110e3, I0: 100, I1: 462, m: 300, d: 2.1, c: 7, rel: .99, min: .3, re: 10, vac: 1, tech: 'wodor', tx: 'Wodorowy, słaby, ale najoszczędniejszy. Idealny poza Ziemią.' },
  goliat: { n: 'Goliat', fuel: 'hyd', F0: 1860e3, F1: 2279e3, I0: 366, I1: 452, m: 3200, d: 2.4, c: 22, rel: .992, min: .6, re: 1, tech: 'goliat', tx: 'Potężny silnik wodorowy pierwszego stopnia. Drogi.' },
  orkan: { n: 'Orkan', fuel: 'meth', F0: 2260e3, F1: 2420e3, I0: 327, I1: 350, m: 1630, d: 1.3, c: 1.2, rel: .98, min: .4, re: 20, tech: 'metan', tx: 'Metanowy, z pełnym spalaniem. Podstawa rakiet wielokrotnych.' },
  orkanV: { n: 'Orkan próżniowy', fuel: 'meth', F0: 0, F1: 2530e3, I0: 100, I1: 380, m: 1750, d: 2.3, c: 1.6, rel: .98, min: .4, re: 20, vac: 1, tech: 'metan', tx: 'Orkan z dużą dyszą. Najlepszy na Marsa i z powrotem.' },
  pika: { n: 'Pika', fuel: 'stor', F0: 0, F1: 46e3, I0: 100, I1: 321, m: 110, d: 1.2, c: 1.5, rel: .998, min: .2, re: 50, vac: 1, tech: 'pika', tx: 'Prosty i niezawodny. Paliwo nie paruje przez lata.' },
  atom: { n: 'Atom', fuel: 'nuc', F0: 0, F1: 334e3, I0: 100, I1: 900, m: 5000, d: 2.6, c: 60, rel: .985, min: .3, re: 30, vac: 1, tech: 'atom', tx: 'Reaktor grzeje wodór. Dwa razy oszczędniejszy od chemii.' }
};
const SRB = { grom: { n: 'Grom', F0: 1500e3, F1: 1660e3, I0: 250, I1: 279, prop: 44200, dry: 5100, d: 1.6, len: 20, c: 4.5, rel: .995, tech: 'boost' }, tytan: { n: 'Grom XL', F0: 11800e3, F1: 13000e3, I0: 242, I1: 268, prop: 500e3, dry: 90e3, d: 3.7, len: 45, c: 40, rel: .995, tech: 'goliat' } };
// ładunki. m = masa bez paliwa; prop/fuel/F/I = własny napęd; kind steruje modelem i możliwościami
const PAY = {
  sonda0: { n: 'Kapsuła pomiarowa', kind: 'instr', m: 120, d: .9, len: 1.4, c: .4, fair: 1, tx: 'Termometry, barometry i kamera. Leci w górę i spada na spadochronie.', chute: 1, shield: .6 },
  cube: { n: 'Pakiet nanosatelitów', kind: 'sat', m: 150, d: 1.0, len: 1.3, c: .5, fair: 1, tx: 'Dwadzieścia satelitów wielkości pudełka po butach.' },
  comsat: { n: 'Satelita łączności', kind: 'sat', m: 800, d: 2.2, len: 2.6, c: 6, fair: 1, tx: 'Internet z niskiej orbity.' },
  obs: { n: 'Satelita obserwacyjny', kind: 'sat', m: 1300, d: 2.2, len: 3.6, c: 12, fair: 1, tx: 'Zdjęcia Ziemi: pożary, powodzie, uprawy.', sci: 1 },
  geo: { n: 'Satelita telekomunikacyjny', kind: 'sat', m: 4200, d: 3.4, len: 5, c: 30, fair: 1, tx: 'Ciężki. Potrzebuje orbity transferowej do 35 786 km.' },
  scope: { n: 'Teleskop kosmiczny', kind: 'scope', m: 6200, d: 3.8, len: 9, c: 90, fair: 1, tech: 'optyka', tx: 'Szuka planet przy innych gwiazdach. Co miesiąc nowe odkrycia.' },
  probe: { n: 'Sonda Zwiadowca', kind: 'probe', m: 520, prop: 620, fuel: 'stor', F: 2600, I: 318, d: 2.2, len: 2.8, c: 22, fair: 1, sci: 1, tech: 'sondy', tx: 'Kamery, magnetometr, radar. Własny silnik do hamowania przy planecie.' },
  lander: { n: 'Lądownik z łazikiem', kind: 'lander', m: 900, prop: 1750, fuel: 'stor', F: 20000, I: 318, d: 3.0, len: 3.4, c: 48, fair: 1, sci: 1, legs: 1, shield: 1, chute: 1, tech: 'ladownik', tx: 'Siada na silnikach i wypuszcza łazik. Ma osłonę cieplną.' },
  orlik: { n: 'Kapsuła Orlik', kind: 'capsule', m: 7400, sm: 1700, prop: 2400, fuel: 'stor', F: 26000, I: 315, d: 3.9, len: 7.2, c: 32, crew: 4, port: 1, shield: 1, chute: 1, les: 1, sci: 1, tech: 'kapsula', reuse: .6, tx: 'Czterech astronautów. Osłona cieplna, spadochrony i rakieta ratunkowa.' },
  mcore: { n: 'Moduł główny stacji', kind: 'mod', core: 1, m: 9200, prop: 900, fuel: 'stor', F: 9000, I: 310, d: 4.1, len: 9, c: 48, fair: 1, tech: 'stacja', tx: 'Serce stacji: zasilanie, łazienka, sterowanie i sześć portów.' },
  mlab: { n: 'Moduł laboratorium', kind: 'mod', m: 7800, prop: 1100, fuel: 'stor', F: 12000, I: 310, d: 4, len: 7, c: 38, fair: 1, tech: 'stacja', tx: 'Sam dolatuje do stacji i dokuje. Co miesiąc daje dane.' },
  mhab: { n: 'Moduł z kopułą widokową', kind: 'mod', m: 7200, prop: 1100, fuel: 'stor', F: 12000, I: 310, d: 4, len: 6.4, c: 42, fair: 1, tech: 'stacja', tx: 'Kabiny dla gości i siedem okien na Ziemię. Co miesiąc zarabia.' },
  bhab: { n: 'Dom księżycowy', kind: 'cargo', m: 12000, prop: 21000, fuel: 'stor', F: 112000, I: 324, d: 5, len: 8.6, c: 85, fair: 1, legs: 1, tech: 'baza', tx: 'Mieszkanie dla czterech osób, śluza i łazik dla załogi. Od niego zaczyna się baza.' },
  bpow: { n: 'Wieże słoneczne', kind: 'cargo', m: 11000, prop: 21000, fuel: 'stor', F: 112000, I: 324, d: 5, len: 8.6, c: 60, fair: 1, legs: 1, tech: 'baza', tx: 'Wysokie panele łapią niskie Słońce, a akumulatory wystarczają na dwutygodniową noc.' },
  bice: { n: 'Wytwórnia paliwa', kind: 'cargo', m: 12000, prop: 21000, fuel: 'stor', F: 112000, I: 324, d: 5, len: 8.6, c: 90, fair: 1, legs: 1, tech: 'baza', tx: 'Topi lód i rozdziela wodę na wodór i tlen. Co miesiąc sprzedaje paliwo.' },
  bgrn: { n: 'Szklarnia', kind: 'cargo', m: 11500, prop: 21000, fuel: 'stor', F: 112000, I: 324, d: 5, len: 8.6, c: 70, fair: 1, legs: 1, tech: 'baza', tx: 'Świeże warzywa i tlen. Co miesiąc daje dane.' },
  selena: { n: 'Lądownik Selena', kind: 'selena', m: 5600, sm: 0, prop: 27500, fuel: 'stor', F: 112000, I: 324, d: 4.4, len: 9.5, c: 95, crew: 2, shield: 1, chute: 1, legs: 1, les: 1, sci: 1, tech: 'selena', tx: 'Dwie osoby lądują na Księżycu i wracają prosto na Ziemię.' },
  perun: { n: 'Statek Perun', kind: 'ship', m: 74000, prop: 760000, fuel: 'meth', F: 9.6e6, I: 374, F0: 6.4e6, I0: 330, eng: 6, d: 9, len: 50, c: 85, crew: 8, shield: 1, legs: 1, sci: 1, tech: 'perun', reuse: .92, min: .06, tx: 'Górny stopień i statek w jednym. Tankuje na orbicie, ląduje na Marsie i wraca.' }
};
const TECH = [
  { id: 'zefir', n: 'Silnik Zefir', c: 14, s: 12, d: 60, x: 0, y: 0, tx: 'Trzydzieści razy mocniejszy niż Iskra. Otwiera duże satelity.' },
  { id: 'pika', n: 'Silnik Pika', c: 6, s: 8, d: 30, x: 1, y: 2, req: ['zefir'], tx: 'Paliwo, które czeka w zbiorniku latami.' },
  { id: 'boost', n: 'Rakiety boczne', c: 12, s: 18, d: 45, x: 1, y: 1, req: ['zefir'], tx: 'Silniki na paliwo stałe i boczne rdzenie. Znacznie większy udźwig.' },
  { id: 'reuse', n: 'Lądowanie pierwszego stopnia', c: 35, s: 30, d: 90, x: 1, y: 0, req: ['zefir'], tx: 'Nogi, lotki kratowe i barka na oceanie. Odzyskujesz większość ceny stopnia.' },
  { id: 'optyka', n: 'Teleskop kosmiczny', c: 30, s: 40, d: 90, x: 2, y: 3, req: ['pika'], tx: 'Zwierciadło 2,4 m ponad atmosferą.' },
  { id: 'sondy', n: 'Sondy międzyplanetarne', c: 20, s: 18, d: 60, x: 2, y: 2, req: ['pika'], tx: 'Łączność na setki milionów kilometrów.' },
  { id: 'kapsula', n: 'Kapsuła załogowa', c: 60, s: 40, d: 120, x: 2, y: 0, req: ['reuse'], tx: 'Możesz polecieć sam. Podtrzymywanie życia i system ratunkowy.' },
  { id: 'stacja', n: 'Stacja i dokowanie', c: 45, s: 45, d: 90, x: 3, y: 0, req: ['kapsula'], tx: 'Porty, radar zbliżeniowy i własna stacja na orbicie.' },
  { id: 'wodor', n: 'Silnik Kelwin', c: 45, s: 55, d: 90, x: 2, y: 1, req: ['boost'], tx: 'Ciekły wodór w temperaturze −253 °C.' },
  { id: 'ladownik', n: 'Lądownik i łazik', c: 40, s: 65, d: 90, x: 3, y: 2, req: ['sondy'], tx: 'Radar wysokości i miękkie lądowanie.' },
  { id: 'eva', n: 'Skafander kosmiczny', c: 25, s: 60, d: 60, x: 3, y: 0, req: ['kapsula'], tx: 'Spacer w próżni i chodzenie po innych światach.' },
  { id: 'goliat', n: 'Rakieta superciężka', c: 120, s: 90, d: 150, x: 3, y: 1, req: ['wodor'], tx: 'Silnik Goliat i pięćsettonowe rakiety boczne.' },
  { id: 'selena', n: 'Lądownik Selena', c: 140, s: 130, d: 180, x: 4, y: 0, req: ['eva', 'ladownik'], tx: 'Załogowe lądowanie na Księżycu.' },
  { id: 'baza', n: 'Baza księżycowa', c: 160, s: 140, d: 150, x: 5, y: 0, req: ['selena'], tx: 'Moduły mieszkalne, ciągnik do ich ustawiania i lądowanie na wskazanej płycie.' },
  { id: 'metan', n: 'Silnik Orkan', c: 150, s: 150, d: 180, x: 4, y: 1, req: ['goliat', 'reuse'], tx: 'Metan da się wytworzyć na Marsie.' },
  { id: 'atom', n: 'Napęd jądrowy', c: 260, s: 260, d: 240, x: 5, y: 2, req: ['metan', 'ladownik'], tx: 'Do planet zewnętrznych w rozsądnym czasie.' },
  { id: 'perun', n: 'Statek Perun', c: 350, s: 240, d: 270, x: 5, y: 1, req: ['metan', 'kapsula'], tx: 'W pełni wielokrotny statek z tankowaniem na orbicie.' }
];
// wzory rakiet. eng, n = liczba, d = średnica, p = paliwo [t]
const PRESET = [
  { id: 'p1', n: 'Iskierka', d: 1.2, st: [{ e: 'iskra', n: 9, p: 11 }, { e: 'iskraV', n: 1, p: 2.3 }], pay: 'cube' },
  { id: 'p2', n: 'Zefir 9', d: 3.7, need: 'zefir', st: [{ e: 'zefir', n: 9, p: 410 }, { e: 'zefirV', n: 1, p: 107 }], pay: 'comsat' },
  { id: 'p3', n: 'Zefir Ciężki', d: 3.7, need: 'boost', st: [{ e: 'zefir', n: 9, p: 410 }, { e: 'zefirV', n: 1, p: 107 }], bo: { k: 'core', n: 2 }, pay: 'geo' },
  { id: 'p4', n: 'Odkrywca', d: 4.4, need: 'wodor', st: [{ e: 'zefir', n: 9, p: 440 }, { e: 'zefirV', n: 1, p: 105 }, { e: 'kelwin', n: 1, p: 18 }], bo: { k: 'core', n: 2 }, pay: 'lander' },
  { id: 'p5', n: 'Goliat', d: 8.4, need: 'goliat', st: [{ e: 'goliat', n: 4, p: 980 }, { e: 'kelwin', n: 6, p: 155 }], bo: { k: 'tytan', n: 2 }, pay: 'selena' },
  { id: 'p6', n: 'Orkan i Perun', d: 9, need: 'perun', st: [{ e: 'orkan', n: 33, p: 3300, re: 1 }], pay: 'perun' }
];
// misje. goal: warunek; adv zaliczka, pay zapłata, rep prestiż, sci dane
const J = (id, n, tx, pay, adv, money, rep, sci, goal, x) => Object.assign({ id, n, tx, load: pay, adv, money, rep, sci, goal }, x);
const JOBS = [
  J('alt100', 'Ponad linię Kármána', 'Uniwersytet chce pomiarów z wysokości ponad 100 km. Kapsuła musi wrócić cała.', 'sonda0', 5, 7, 5, 14, { k: 'alt', h: 100e3, ret: 1 }),
  J('leo1', 'Pierwszy satelita', 'Wynieś pakiet nanosatelitów na niską orbitę.', 'cube', 4, 14, 10, 12, { k: 'orbit', b: 'earth', pe: 180e3, ap: 900e3 }, { req: ['alt100'] }),
  J('sso', 'Pogoda z orbity', 'Nanosatelity mają przelatywać nad biegunami.', 'cube', 5, 15, 8, 12, { k: 'orbit', b: 'earth', pe: 350e3, ap: 900e3, i0: 80, i1: 105 }, { req: ['leo1'], tgt: { h: 450, i: 97 } }),
  J('com', 'Internet dla każdego', 'Cztery satelity łączności w jednym locie. Płacą od sztuki.', 'comsat', 14, 34, 8, 10, { k: 'orbit', b: 'earth', pe: 300e3, ap: 1400e3 }, { req: ['leo1'], tech: 'zefir', rep2: 1, tgt: { h: 500, i: 53 } }),
  J('obs', 'Oko nad Ziemią', 'Rząd potrzebuje zdjęć pożarów i powodzi.', 'obs', 20, 42, 10, 25, { k: 'orbit', b: 'earth', pe: 400e3, ap: 900e3, i0: 80, i1: 105 }, { req: ['leo1'], tech: 'zefir', tgt: { h: 600, i: 98 } }),
  J('gto', 'Telewizja na kontynent', 'Ciężki satelita na orbitę transferową: apogeum powyżej 35 000 km.', 'geo', 45, 60, 12, 12, { k: 'orbit', b: 'earth', pe: 170e3, ap: 60000e3, ap0: 35000e3 }, { req: ['com'], tech: 'zefir', rep2: 1, tgt: { h: 200, i: 28.6 } }),
  J('crew1', 'Pierwszy lot załogowy', 'Wynieś astronautę na orbitę i sprowadź go bezpiecznie.', 'orlik', 80, 120, 40, 50, { k: 'crewret', b: 'earth', orb: 1 }, { req: ['com'], tech: 'kapsula', tgt: { h: 300, i: 40 } }),
  J('tour', 'Turyści na orbicie', 'Troje turystów chce okrążyć Ziemię i wrócić.', 'orlik', 60, 110, 10, 5, { k: 'crewret', b: 'earth', orb: 1 }, { req: ['crew1'], rep2: 1, tgt: { h: 400, i: 51.6 } }),
  J('stcore', 'Początek stacji', 'Wynieś moduł główny na orbitę 400 km. To będzie Twoja własna stacja.', 'mcore', 90, 70, 25, 30, { k: 'orbit', b: 'earth', pe: 370e3, ap: 460e3, i0: 50, i1: 53 }, { req: ['crew1'], tech: 'stacja', place: 'station', tgt: { h: 400, i: 51.6 } }),
  J('stcrew', 'Pierwsi na stacji', 'Doleć do stacji, zadokuj i wróć z załogą na Ziemię.', 'orlik', 60, 110, 35, 50, { k: 'crewret', b: 'earth', dock: 1 }, { req: ['stcore'], place: 'station' }),
  J('stlab', 'Laboratorium', 'Dołącz do stacji moduł badawczy.', 'mlab', 70, 70, 15, 40, { k: 'dock', b: 'earth', dock: 1 }, { req: ['stcrew'], place: 'station' }),
  J('sthab', 'Okna na Ziemię', 'Dołącz moduł z kopułą. Goście zaczną płacić za pobyt.', 'mhab', 70, 70, 15, 20, { k: 'dock', b: 'earth', dock: 1 }, { req: ['stcrew'], place: 'station' }),
  J('strot', 'Zmiana załogi', 'Zawieź ludzi na stację i sprowadź poprzednią zmianę.', 'orlik', 50, 95, 8, 20, { k: 'crewret', b: 'earth', dock: 1 }, { req: ['stcrew'], rep2: 1, place: 'station' }),
  J('mflyby', 'Zdjęcia drugiej strony', 'Przeleć sondą blisko Księżyca, najwyżej 5000 km nad powierzchnią.', 'probe', 50, 60, 20, 45, { k: 'near', b: 'moon', h: 5000e3 }, { req: ['leo1'], tech: 'sondy', dest: 'moon' }),
  J('morbit', 'Mapa Księżyca', 'Umieść sondę na orbicie Księżyca.', 'probe', 50, 75, 20, 60, { k: 'orbit', b: 'moon', pe: 20e3, ap: 2000e3 }, { req: ['mflyby'], dest: 'moon' }),
  J('mland', 'Łazik na Księżycu', 'Wyląduj miękko i wypuść łazik.', 'lander', 80, 130, 30, 90, { k: 'land', b: 'moon' }, { req: ['morbit'], tech: 'ladownik', dest: 'moon' }),
  J('scope', 'Oczy na wszechświat', 'Postaw teleskop na orbicie powyżej 500 km. Zacznie szukać nowych planet.', 'scope', 110, 70, 30, 60, { k: 'orbit', b: 'earth', pe: 480e3, ap: 1200e3 }, { req: ['com'], tech: 'optyka', tgt: { h: 560, i: 28.6 } }),
  J('vflyby', 'Pod chmurami Wenus', 'Dotrzyj sondą do Wenus.', 'probe', 70, 90, 25, 90, { k: 'near', b: 'venus', h: 30000e3 }, { req: ['mflyby'], dest: 'venus' }),
  J('marsorb', 'Orbita Marsa', 'Wprowadź sondę na orbitę Czerwonej Planety.', 'probe', 90, 140, 35, 130, { k: 'orbit', b: 'mars', pe: 80e3, ap: 60000e3 }, { req: ['morbit'], dest: 'mars' }),
  J('marsland', 'Łazik na Marsie', 'Przetrwaj wejście w atmosferę i wyląduj.', 'lander', 130, 220, 45, 180, { k: 'land', b: 'mars' }, { req: ['mland', 'marsorb'], dest: 'mars' }),
  J('jup', 'Wielka Czerwona Plama', 'Przeleć obok Jowisza bliżej niż 2 mln km.', 'probe', 110, 200, 40, 220, { k: 'near', b: 'jupiter', h: 2e9 }, { req: ['marsorb'], dest: 'jupiter' }),
  J('moonwalk', 'Człowiek na Księżycu', 'Wyląduj z załogą, wyjdź na powierzchnię i wróć na Ziemię.', 'selena', 320, 500, 100, 300, { k: 'crewret', b: 'moon', land: 1 }, { req: ['crew1', 'mland'], tech: 'selena', dest: 'moon' }),
  J('bcore', 'Dom na Księżycu', 'Postaw pierwszy moduł bazy przy biegunie południowym. Autopilot wyląduje w wyznaczonym miejscu.', 'bhab', 250, 330, 60, 120, { k: 'base', b: 'moon' }, { req: ['moonwalk'], place: 'base', dest: 'moon' }),
  J('bpower', 'Prąd na długą noc', 'Dostarcz wieże słoneczne. Bez nich załoga może zostać tylko 10 dni.', 'bpow', 230, 270, 25, 50, { k: 'base', b: 'moon' }, { req: ['bcore'], place: 'base', dest: 'moon' }),
  J('bcrew', 'Pierwsi mieszkańcy', 'Wyląduj przy bazie, przejdź do niej pieszo, wejdź do środka i wróć z załogą na Ziemię.', 'selena', 290, 430, 90, 220, { k: 'crewret', b: 'moon', land: 1, base: 1 }, { req: ['bcore'], place: 'base', dest: 'moon' }),
  J('bwater', 'Lód z wiecznego cienia', 'Pojedź łazikiem do zacienionego dołka, nabierz lodu, oddaj go w bazie i wróć na Ziemię.', 'selena', 290, 450, 60, 260, { k: 'crewret', b: 'moon', land: 1, base: 1, ice: 1 }, { req: ['bcrew'], place: 'base', dest: 'moon' }),
  J('bfuel', 'Paliwo z Księżyca', 'Dołącz wytwórnię, która zamienia lód w wodór i tlen.', 'bice', 250, 330, 40, 80, { k: 'base', b: 'moon' }, { req: ['bwater'], place: 'base', dest: 'moon' }),
  J('bgarden', 'Ogród na Księżycu', 'Dołącz szklarnię. Załoga będzie miała świeże jedzenie.', 'bgrn', 230, 290, 30, 90, { k: 'base', b: 'moon' }, { req: ['bcrew'], place: 'base', dest: 'moon' }),
  J('brot', 'Zmiana w bazie', 'Zawieź do bazy nową załogę i wróć z nią na Ziemię.', 'selena', 260, 400, 15, 60, { k: 'crewret', b: 'moon', land: 1, base: 1 }, { req: ['bcrew'], rep2: 1, place: 'base', dest: 'moon' }),
  J('sat', 'Władca pierścieni', 'Doleć do Saturna.', 'probe', 150, 260, 50, 300, { k: 'near', b: 'saturn', h: 3e9 }, { req: ['jup'], dest: 'saturn' }),
  J('titan', 'Lądowanie na Tytanie', 'Opuść lądownik przez pomarańczowe chmury.', 'lander', 220, 380, 60, 400, { k: 'land', b: 'titan' }, { req: ['sat'], dest: 'saturn' }),
  J('marswalk', 'Człowiek na Marsie', 'Postaw stopę na Marsie i wróć do domu.', 'perun', 700, 1500, 300, 800, { k: 'crewret', b: 'mars', land: 1 }, { req: ['moonwalk', 'marsland'], tech: 'perun', dest: 'mars' })
];
// Odkrycia: dane naukowe za sytuacje. f przelot, o orbita, l lądowanie, s próbka/spacer
const FACT = {
  earth: { c: '#7fb2ff', o: ['Ziemia z orbity', 'Atmosfera jest cienka jak skórka jabłka: 99% powietrza mieści się poniżej 30 km.', 8], s: ['Spacer w otwartej przestrzeni', 'W cieniu Ziemi skafander chłodzi się do −150 °C, a w słońcu nagrzewa do 120 °C.', 25] },
  moon: { c: '#c9c5bd', f: ['Druga strona Księżyca', 'Prawie nie ma tam ciemnych mórz. Skorupa jest po tamtej stronie grubsza.', 20], o: ['Lód w wiecznym cieniu', 'Dna kraterów przy biegunach nie widziały Słońca od miliardów lat. Leży w nich lód.', 30], l: ['Regolit', 'Pył księżycowy jest ostry jak szkło, bo nie wygładza go wiatr ani woda.', 45], s: ['Skała starsza niż oceany', 'Jasne skały wyżyn mają ponad 4,4 mld lat. To resztki pierwszej skorupy Księżyca.', 80] },
  mercury: { c: '#a9a29a', f: ['Kurcząca się planeta', 'Merkury stygnie i się kurczy. Powierzchnia pęka w klify wysokie na 3 km.', 90], o: ['Lód obok Słońca', 'W zacienionych kraterach przy biegunach jest lód, choć obok panuje 430 °C.', 120], l: ['Powierzchnia Merkurego', 'Doba słoneczna trwa tu 176 dni ziemskich, dłużej niż rok.', 200], s: ['Próbka Merkurego', 'Skały są pełne siarki, której nikt się tu nie spodziewał.', 260] },
  venus: { c: '#e4c27a', f: ['Planeta w odwrotnym ruchu', 'Wenus obraca się w przeciwną stronę niż Ziemia. Słońce wschodzi na zachodzie.', 40], o: ['Radar przez chmury', 'Pod chmurami z kwasu siarkowego jest ponad 1600 dużych wulkanów.', 70], l: ['Dno pieca', 'Ciśnienie 92 razy większe niż na Ziemi i 465 °C. Sondy wytrzymują około dwóch godzin.', 160], s: ['Próbka z Wenus', 'Bazalt podobny do dna ziemskich oceanów.', 220] },
  mars: { c: '#d9754a', f: ['Rdzawa planeta', 'Kolor Marsa to rdza: tlenki żelaza w pyle.', 60], o: ['Dawne rzeki', 'Z orbity widać wyschnięte doliny i delty. Trzy miliardy lat temu płynęła tu woda.', 100], l: ['Niebieski zachód słońca', 'Drobny pył przepuszcza błękit wokół Słońca. Zachód na Marsie jest niebieski.', 160], s: ['Osady z dna jeziora', 'Warstwy mułowca z cząsteczkami organicznymi. To nie dowód życia, ale dobre miejsce, by szukać.', 300] },
  jupiter: { c: '#d8ae84', f: ['Burza większa od Ziemi', 'Wielka Czerwona Plama wieje z prędkością ponad 430 km/h i trwa od setek lat.', 150], o: ['Serce Jowisza', 'Jądro jest rozmyte, jakby planeta połknęła kiedyś inną planetę.', 220] },
  io: { c: '#e2cf73', f: ['Najbardziej wulkaniczny świat', 'Na Io działa ponad 400 wulkanów. Rozgrzewa je grawitacja Jowisza.', 120], o: ['Pióropusze siarki', 'Erupcje wyrzucają siarkę na 400 km w górę.', 160], l: ['Siarkowe równiny', 'Śnieg dwutlenku siarki obok jezior lawy.', 260], s: ['Próbka z Io', 'Gorące lawy, jakie na Ziemi płynęły miliardy lat temu.', 320] },
  europa: { c: '#e5dccd', f: ['Popękany lód', 'Lodowa skorupa Europy pęka w rytm pływów.', 130], o: ['Ukryty ocean', 'Magnetometr zdradza słony ocean. Ma więcej wody niż wszystkie oceany Ziemi.', 200], l: ['Na lodzie Europy', 'Pod nogami lód, a kilkanaście kilometrów niżej ocean.', 320], s: ['Lód z oceanu', 'Sól i związki węgla wyniesione z głębin.', 420] },
  ganymede: { c: '#b3a694', f: ['Największy księżyc', 'Ganimedes jest większy od Merkurego.', 110], o: ['Własne pole magnetyczne', 'Jedyny księżyc z zorzą polarną własnej roboty.', 170], l: ['Lądowanie na Ganimedesie', 'Bruzdy lodu ciągną się setkami kilometrów.', 280], s: ['Próbka z Ganimedesa', 'Lód zmieszany z gliną.', 340] },
  callisto: { c: '#8f8272', f: ['Najstarsza powierzchnia', 'Kallisto jest cała pokryta kraterami i od 4 mld lat prawie się nie zmieniła.', 100], o: ['Cichy świat', 'Promieniowanie jest tu niskie. Dobre miejsce na bazę.', 150], l: ['Lądowanie na Kallisto', 'Kolce lodu obsypane ciemnym pyłem.', 260], s: ['Próbka z Kallisto', 'Pył z początków Układu Słonecznego.', 320] },
  saturn: { c: '#e6cf9d', f: ['Pierścienie z lodu', 'Pierścienie mają 280 tys. km średnicy, a zwykle tylko około 10 m grubości.', 180], o: ['Sześciokąt', 'Na biegunie Saturna wiruje burza w kształcie sześciokąta.', 260] },
  titan: { c: '#d99b46', f: ['Pomarańczowa mgła', 'Tytan ma atmosferę gęstszą niż Ziemia.', 160], o: ['Morza metanu', 'Radar pokazuje jeziora i rzeki. Płynie w nich ciekły metan.', 240], l: ['Na brzegu', 'W tej grawitacji i gęstym powietrzu człowiek ze skrzydłami mógłby latać.', 380], s: ['Próbka z Tytana', 'Wydmy z ziaren podobnych do plastiku.', 480] },
  enceladus: { c: '#eef4f6', f: ['Gejzery', 'Z pęknięć na biegunie tryskają gejzery z podlodowego oceanu.', 170], o: ['Smak oceanu', 'W gejzerach jest sól, wodór i fosfor: składniki potrzebne do życia.', 280], l: ['Lądowanie na Enceladusie', 'Grawitacja jest tak mała, że skok trwa pół minuty.', 400], s: ['Świeży śnieg', 'Zamarznięty ocean, który sam przyleciał na powierzchnię.', 520] },
  uranus: { c: '#a9dde0', f: ['Przewrócona planeta', 'Uran leży na boku. Lato na biegunie trwa 42 lata.', 220], o: ['Diamentowy deszcz', 'W głębi Urana mogą padać diamenty.', 320] },
  neptune: { c: '#5b86e0', f: ['Najszybsze wiatry', 'Wiatry na Neptunie wieją ponad 2000 km/h.', 260], o: ['Świat z obliczeń', 'Neptuna znaleziono najpierw na papierze, dopiero potem w teleskopie.', 380] },
  triton: { c: '#d8c8bf', f: ['Księżyc pod prąd', 'Tryton krąży przeciwnie do obrotu Neptuna. To schwytany karzeł z Pasa Kuipera.', 240], o: ['Azotowe gejzery', 'Przy −235 °C tryskają tu gejzery azotu.', 340], l: ['Lądowanie na Trytonie', 'Różowy lód azotu.', 480], s: ['Próbka z Trytona', 'Lód starszy niż planety.', 600] },
  sun: { c: '#ffd9a0', f: ['Przestrzeń międzyplanetarna', 'Wiatr słoneczny mija sondę z prędkością 400 km/s.', 25] }
};
const NAMES = ['Ada Nowicka', 'Igor Wrona', 'Maja Kos', 'Leon Zawada', 'Nina Sowa', 'Oskar Bielik', 'Lena Czapla', 'Tymon Jastrząb', 'Hania Wilga', 'Kuba Żuraw'];
const API = { PROP, ENG, SRB, PAY, TECH, PRESET, JOBS, FACT, NAMES };
G.DATA = API; if (typeof module !== 'undefined') module.exports = API;
})(typeof window !== 'undefined' ? window : globalThis);
