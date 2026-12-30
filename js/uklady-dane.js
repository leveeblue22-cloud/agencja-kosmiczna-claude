/*
Dane podstawowe: Open Exoplanet Catalogue, https://github.com/OpenExoplanetCatalogue/open_exoplanet_catalogue
Copyright (C) 2012 Hanno Rein

Permission is hereby granted, free of charge, to any person obtaining a copy of this software and associated documentation files (the "Software"), to deal in the Software without restriction, including without limitation the rights to use, copy, modify, merge, publish, distribute, sublicense, and/or sell copies of the Software, and to permit persons to whom the Software is furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY, FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM, OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE SOFTWARE.
*/
// 50 prawdziwych układów planetarnych. Podstawa: Open Exoplanet Catalogue (Hanno Rein, licencja MIT, arXiv:1211.7121),
// uzupełniona i poprawiona według nowszych publikacji (do 2026 r.).
// Układ: id, nazwa, inna nazwa, gwiazdozbiór, odległość w latach świetlnych, rektascensja [h], deklinacja [°],
//   gwiazdy [nazwa, masa, promień, temperatura K, typ] (Słońce = 1), planety, hasło, opis, dodatki.
// Planeta: nazwa, promień, masa (Ziemia = 1; ujemna = najmniejsza możliwa; null = nieznana), rok w dniach, odległość w j.a.,
//   spłaszczenie orbity, rok odkrycia, metoda, opis, dodatki.
// Metody: v kołysanie gwiazdy, t tranzyt, o zdjęcie, m mikrosoczewkowanie, p pulsy pulsara, d zaburzenia innych planet.
(function (G) {
'use strict';
const n = null, L = [], S = (id, nz, alt, con, d, ra, dec, st, pl, h, tx, o) => L.push(Object.assign({ id, n: nz, alt, con, d, ra, dec, st: st.map(s => ({ n: s[0], m: s[1], r: s[2], T: s[3], sp: s[4] })), pl: pl.map(p => ({ l: p[0], R: p[1], M: p[2] === n ? n : Math.abs(p[2]), min: p[2] < 0, P: p[3], a: p[4], e: p[5], y: p[6], how: p[7], tx: p[8] || '', o: p[9] || {} })), h, tx }, o || {}));

S('slonce', 'Układ Słoneczny', '', '', 0, 0, 0, [['Słońce', 1, 1, 5772, 'żółty karzeł']], [
  ['Merkury', .383, .0553, 87.969, .387098, .20564, 0, '', 'Najmniejsza planeta. Doba słoneczna trwa tu dwa lata merkuriańskie.', { tex: 'mercury_2k', C: 167, el: [7.005, 252.2503, 77.4578, 48.3308], tilt: 0 }],
  ['Wenus', .949, .815, 224.701, .723336, .00678, 0, '', 'Najgorętsza planeta Układu Słonecznego. Gęste chmury nie wypuszczają ciepła.', { tex: 'venus_2k', C: 464, el: [3.3947, 181.9791, 131.6025, 76.6798], tilt: 177, k: 'wenus' }],
  ['Ziemia', 1, 1, 365.256, 1.000003, .01671, 0, '', 'Jedyne miejsce, o którym wiemy, że żyje.', { tex: 'earth_4k', C: 15, el: [0, 100.4646, 102.9377, 0], tilt: 23.4, k: 'ziemia' }],
  ['Mars', .532, .107, 686.98, 1.52371, .09339, 0, '', 'Rdzawa pustynia z największym wulkanem w Układzie Słonecznym.', { tex: 'mars_4k', C: -65, el: [1.8497, -4.5534, -23.9436, 49.5595], tilt: 25.2, k: 'pustynia' }],
  ['Jowisz', 11.21, 317.8, 4332.59, 5.202887, .04839, 0, '', 'Dwa i pół raza cięższy niż wszystkie pozostałe planety razem.', { tex: 'jupiter_4k', C: -110, el: [1.3044, 34.3964, 14.7285, 100.4739], tilt: 3.1 }],
  ['Saturn', 9.45, 95.2, 10759.22, 9.536676, .05386, 0, '', 'Pierścienie są z lodu, mają ponad 270 tysięcy kilometrów średnicy i zwykle kilkanaście metrów grubości.', { tex: 'saturn_2k', C: -140, el: [2.486, 49.9542, 92.5989, 113.6624], tilt: 26.7, ring: [1.24, 2.27] }],
  ['Uran', 4.01, 14.5, 30688.5, 19.189165, .04726, 1781, '', 'Toczy się po orbicie na boku: jego oś jest prawie w płaszczyźnie orbity.', { tex: 'uranus_2k', C: -195, el: [.7726, 313.2381, 170.9543, 74.0169], tilt: 97.8 }],
  ['Neptun', 3.88, 17.1, 60182, 30.069923, .00859, 1846, '', 'Najdalsza planeta. Wieją tam najszybsze wiatry w Układzie Słonecznym.', { tex: 'neptune_2k', C: -200, el: [1.77, -55.12, 44.9648, 131.7842], tilt: 28.3 }]],
  'Nasz dom: osiem planet i jedyne znane życie', 'Punkt odniesienia dla wszystkich pozostałych. Cztery małe, skaliste planety krążą blisko Słońca, a cztery olbrzymy daleko. Położenia planet są prawdziwe, policzone na dzisiejszą datę.', { belt: [[2.1, 3.3, .35], [38, 48, .3]] });

S('proxima', 'Proxima Centauri', 'Alfa Centauri C', 'Centaur', 4.25, 14.4953, -62.6795, [['Proxima Centauri', .122, .154, 2992, 'czerwony karzeł']], [
  ['d', n, -.26, 5.1234, .02881, .04, 2022, 'v', 'Jedna z najlżejszych planet, jakie wykryto po kołysaniu gwiazdy.'],
  ['b', n, -1.06, 11.1868, .04848, .02, 2016, 'v', 'Najbliższa planeta poza Układem Słonecznym. Krąży w strefie życia, ale gwiazda bombarduje ją rozbłyskami.', { k: 'oko' }]],
  'Najbliższa gwiazda po Słońcu', 'Czerwony karzeł, którego nie widać gołym okiem, choć jest najbliżej. Planeta b krąży w strefie życia. Na jej niebie, oprócz własnego słońca, świecą dwie bardzo jasne gwiazdy: Alfa Centauri A i B.', { comp: [['Alfa Centauri A', 1.22, 5790, 13000, 1.1, .2], ['Alfa Centauri B', .86, 5260, 13000, 1.1015, .2005]] });

S('barnard', 'Gwiazda Barnarda', 'GJ 699', 'Wężownik', 5.96, 17.9636, 4.6934, [['Gwiazda Barnarda', .162, .185, 3195, 'czerwony karzeł']], [
  ['d', n, -.26, 2.3402, .0188, .04, 2025, 'v'],
  ['b', n, -.3, 3.1542, .0229, .03, 2024, 'v', 'Trzy razy lżejsza od Ziemi. Rok trwa tu trzy dni.'],
  ['c', n, -.34, 4.1244, .0274, .08, 2025, 'v'],
  ['e', n, -.19, 6.7392, .0381, .04, 2025, 'v', 'Najlżejsza z czwórki: ma około jednej piątej masy Ziemi.']],
  'Cztery planety lżejsze od Ziemi', 'Najbliższa nam samotna gwiazda i rekordzistka prędkości: w 180 lat przesuwa się po naszym niebie o szerokość tarczy Księżyca. Cztery małe planety okrążają ją w mniej niż tydzień. Pierwszą potwierdzono w 2024 roku, trzy następne w 2025.');

S('epsilon-eridani', 'Epsilon Eridani', 'Ran', 'Erydan', 10.5, 3.5488, -9.4583, [['Ran', .82, .738, 5080, 'pomarańczowy karzeł']], [
  ['b', n, 242, 2691, 3.53, .07, 2000, 'v', 'Oficjalnie AEgir, od władcy mórz z nordyckich mitów. Zimny olbrzym podobny do Jowisza.', { nm: 'AEgir' }]],
  'Młody sąsiad z pierścieniem lodu', 'Gwiazda trochę mniejsza od Słońca i kilka razy młodsza. Daleko za planetą leży pierścień lodowych okruchów. W 1960 roku to właśnie stąd próbowano pierwszy raz usłyszeć sygnały obcych cywilizacji.', { belt: [[62, 74, .8]], tag: ['mlode'] });

S('ross-128', 'Ross 128', '', 'Panna', 11, 11.7957, .8046, [['Ross 128', .168, .197, 3192, 'czerwony karzeł']], [
  ['b', n, -1.4, 9.8658, .0496, .12, 2017, 'v', 'Dostaje od gwiazdy tylko o 38% więcej światła niż Ziemia od Słońca.', { k: 'oko2' }]],
  'Spokojna gwiazda, ciepła planeta', 'Wiele czerwonych karłów ciągle wybucha, ten jest wyjątkowo spokojny. Planeta b ma masę zbliżoną do Ziemi. Za około 79 tysięcy lat Ross 128 będzie najbliższą nam gwiazdą.');

S('epsilon-indi', 'Epsilon Indi', '', 'Indianin', 11.9, 22.056, -56.786, [['Epsilon Indi A', .76, .711, 4649, 'pomarańczowy karzeł']], [
  ['Ab', n, 2066, 40300, 21, .25, 2018, 'v', 'Sześć i pół raza cięższa od Jowisza, a prawie tej samej wielkości. Ma około 2 °C.', { C: 2, k: 'gaz2' }]],
  'Zimny olbrzym na zdjęciu z teleskopu Webba', 'W 2024 roku teleskop Webba zrobił zdjęcie tej planety. To jedna z najzimniejszych, jakie udało się sfotografować poza Układem Słonecznym. Jej orbita jest wciąż słabo poznana. Daleko od gwiazdy krążą jeszcze dwa brązowe karły.', { tag: ['zdjecie'] });

S('teegarden', 'Gwiazda Teegardena', '', 'Baran', 12.5, 2.8836, 16.8813, [['Gwiazda Teegardena', .097, .12, 3034, 'czerwony karzeł']], [
  ['b', n, -1.16, 4.9063, .0259, .03, 2019, 'v', 'Rok trwa niecałe pięć dni, a ciepła jest prawie tyle co na Ziemi.', { k: 'ziemia2' }],
  ['c', n, -1.05, 11.416, .0455, .04, 2019, 'v', 'Masa jak u Ziemi, ale znacznie chłodniej.', { k: 'oko' }],
  ['d', n, -.82, 26.13, .0791, .07, 2024, 'v']],
  'Trzy planety przy maleńkiej gwieździe', 'Gwiazda jest tylko trochę szersza od Jowisza i świeci tak słabo, że odkryto ją dopiero w 2003 roku. Trzy planety mają masy zbliżone do Ziemi, a dwie z nich krążą w okolicy strefy życia.');

S('gj-1061', 'GJ 1061', '', 'Zegar', 12, 3.5999, -44.5127, [['GJ 1061', .125, .152, 2977, 'czerwony karzeł']], [
  ['b', n, -1.37, 3.204, .021, .1, 2020, 'v'],
  ['c', n, -1.74, 6.6891, .035, .1, 2020, 'v'],
  ['d', n, -1.64, 13.031, .054, .15, 2020, 'v', 'Leży w strefie życia. Rok trwa niecałe dwa tygodnie.', { k: 'ziemia2' }]],
  'Trzy super-Ziemie niedaleko nas', 'Jedna z dwudziestu najbliższych gwiazd. Wszystkie trzy planety są trochę cięższe od Ziemi, a najdalsza dostaje tyle ciepła, że mogłaby mieć wodę w płynie.');

S('solaris', 'Solaris', 'BD+14 4559', 'Pegaz', 161, 21.2267, 14.6894, [['Solaris', .86, .86, 5008, 'pomarańczowy karzeł']], [
  ['b', n, -483, 268.94, .777, .29, 2009, 'v', 'Pirx: gazowy olbrzym, półtora raza cięższy od Jowisza. Nazwany na cześć pilota Pirxa.', { nm: 'Pirx' }]],
  'Planeta Pirx krąży wokół gwiazdy Solaris', 'Odkrył ją w 2009 roku zespół Andrzeja Niedzielskiego z Torunia. Nazwy z książek Stanisława Lema wybrali Polacy w głosowaniu w 2019 roku. Orbita jest wydłużona, więc raz jest tam cieplej, raz chłodniej.', { tag: ['pl'] });

S('gliese-876', 'Gliese 876', '', 'Wodnik', 15.2, 22.888, -14.2637, [['Gliese 876', .346, .372, 3200, 'czerwony karzeł']], [
  ['d', n, 6.9, 1.9378, .021, .04, 2005, 'v'],
  ['c', n, 235, 30.13, .131, .256, 2001, 'v'],
  ['b', n, 723, 61.1, .21, .03, 1998, 'v', 'Dwa razy cięższa od Jowisza. Pierwsza planeta znaleziona przy czerwonym karle.'],
  ['e', n, 15.4, 124.5, .3355, .04, 2010, 'v']],
  'Trzy planety w rytmie 1:2:4', 'Pierwszy czerwony karzeł, przy którym znaleziono planetę. Trzy zewnętrzne krążą w jednym rytmie: gdy najdalsza zrobi jedno okrążenie, następne robią dwa i cztery. Tak samo tańczą trzy księżyce Jowisza.');

S('82-eridani', '82 G. Eridani', 'HD 20794', 'Erydan', 19.7, 3.3321, -43.0698, [['82 G. Eridani', .79, .93, 5368, 'żółty karzeł']], [
  ['b', n, -2.15, 18.314, .1257, .06, 2011, 'v'],
  ['c', n, -2.98, 89.68, .3625, .08, 2011, 'v'],
  ['d', n, -5.82, 647.6, 1.354, .45, 2025, 'v', 'Raz jest bliżej gwiazdy niż Wenus koło Słońca, raz dalej niż Mars. Lato i zima zależą tu od odległości.', { k: 'lod2' }]],
  'Planeta, która wpada w strefę życia i z niej wypada', 'Gwiazda podobna do Słońca, tylko 20 lat świetlnych stąd. Planeta d jest sześć razy cięższa od Ziemi i ma bardzo wydłużoną orbitę: przy gwieździe robi się ciepło, potem wszystko zamarza.');

S('gliese-581', 'Gliese 581', '', 'Waga', 20.5, 15.3241, -7.7223, [['Gliese 581', .3, .305, 3490, 'czerwony karzeł']], [
  ['e', n, 2.5, 3.153, .028, .03, 2009, 'v'],
  ['b', n, 20.5, 5.3687, .0399, .02, 2005, 'v'],
  ['c', n, 6.8, 12.92, .0718, .03, 2007, 'v', 'W 2008 roku wysłano do niej wiadomość radiową. Doleci w 2029.']],
  'Układ, z którego zniknęły planety', 'W 2010 roku ogłoszono tu planetę g, rzekomo idealną do życia. Potem okazało się, że to złudzenie wywołane przez aktywność gwiazdy, i zostały trzy pewne planety. W ich stronę leci już radiowa wiadomość z Ziemi.');

S('gliese-667', 'Gliese 667 C', '', 'Skorpion', 23.6, 17.3163, -34.9978, [['Gliese 667 C', .327, .337, 3443, 'czerwony karzeł']], [
  ['b', n, -5.4, 7.2, .0505, .15, 2009, 'v'],
  ['c', n, -3.8, 28.14, .1251, .03, 2011, 'v', 'Leży w strefie życia. Na jej niebie są trzy słońca.', { k: 'ziemia2' }]],
  'Trzy słońca na niebie', 'Planety krążą wokół najmniejszej z trzech gwiazd. Dwie pozostałe świecą na ich niebie jak bardzo jasne, pomarańczowe punkty, które widać także w dzień.', { comp: [['Gliese 667 A', .76, 4700, 230, .7, .25], ['Gliese 667 B', .7, 4300, 232, .75, .27]] });

S('trappist-1', 'TRAPPIST-1', '', 'Wodnik', 40.7, 23.1082, -5.0413, [['TRAPPIST-1', .0898, .1192, 2566, 'czerwony karzeł']], [
  ['b', 1.116, 1.374, 1.510826, .01154, .006, 2016, 't', 'Teleskop Webba zmierzył jej ciepło: wygląda na nagą, ciemną skałę bez gęstej atmosfery.'],
  ['c', 1.097, 1.308, 2.421937, .0158, .007, 2016, 't', 'Dostaje tyle ciepła co Wenus, ale nie ma grubej atmosfery jak ona.'],
  ['d', .788, .388, 4.049219, .02227, .008, 2016, 't', 'Trochę większa od Marsa.', { k: 'pustynia' }],
  ['e', .92, .692, 6.101013, .02925, .005, 2017, 't', 'Najbardziej podobna do Ziemi z całej siódemki. Teleskop Webba sprawdza, czy ma atmosferę.', { k: 'ziemia2' }],
  ['f', 1.045, 1.039, 9.20754, .03849, .01, 2017, 't', 'Prawie dokładnie wielkości Ziemi, ale chłodniejsza od Marsa.', { k: 'oko' }],
  ['g', 1.129, 1.321, 12.352446, .04683, .002, 2017, 't', 'Największa z siódemki. Może być pokryta lodem.', { k: 'lod' }],
  ['h', .755, .326, 18.772866, .06189, .006, 2017, 't', 'Najdalsza i najzimniejsza.', { k: 'lod' }]],
  'Siedem planet wielkości Ziemi', 'Najsłynniejszy układ poza naszym. Wszystkie siedem planet zmieściłoby się wewnątrz orbity Merkurego. Stojąc na jednej, widać sąsiednie jako tarcze większe niż nasz Księżyc.', { ii: 89.7 });

S('lhs-1140', 'LHS 1140', '', 'Wieloryb', 48.8, .7499, -15.2713, [['LHS 1140', .184, .216, 3096, 'czerwony karzeł']], [
  ['c', 1.272, 1.91, 3.77794, .027, .02, 2018, 't'],
  ['b', 1.73, 5.6, 24.73723, .0946, .02, 2017, 't', 'Ma za mało masy na samą skałę. Może mieć nawet kilkanaście procent wody.', { k: 'oko' }]],
  'Może ocean w kształcie oka', 'Planeta b może być cała w lodzie z jednym ciepłym oceanem dokładnie pod gwiazdą. Z kosmosu wyglądałaby jak wielkie oko. To jeden z najlepszych celów w poszukiwaniu wody.', { ii: 89.9 });

S('toi-700', 'TOI-700', '', 'Złota Ryba', 101.5, 6.4731, -65.5786, [['TOI-700', .415, .42, 3459, 'czerwony karzeł']], [
  ['b', .914, n, 9.97722, .0677, .04, 2020, 't'],
  ['c', 2.6, n, 16.0511, .0929, .04, 2020, 't'],
  ['e', .953, n, 27.8098, .134, .06, 2023, 't', 'O 5% mniejsza od Ziemi, na ciepłym brzegu strefy życia.', { k: 'pustynia' }],
  ['d', 1.073, n, 37.424, .1633, .04, 2020, 't', 'Prawie wielkości Ziemi i w strefie życia. Dostaje 86% światła, które my mamy od Słońca.', { k: 'ziemia2' }]],
  'Dwie planety wielkości Ziemi w strefie życia', 'Planety d i e są prawie takie jak Ziemia i krążą tam, gdzie mogłaby płynąć woda. Znalazł je teleskop TESS. Gwiazda jest spokojna, co dobrze wróży ich atmosferom.', { ii: 89.7 });

S('k2-18', 'K2-18', '', 'Lew', 124, 11.504, 7.5884, [['K2-18', .45, .43, 3457, 'czerwony karzeł']], [
  ['c', n, -5.6, 8.962, .067, .1, 2017, 'v'],
  ['b', 2.61, 8.63, 32.94, .15, .09, 2015, 't', 'Ma metan w atmosferze. Może to być ocean pod wodorem, a może mały Neptun.', { k: 'hycean' }]],
  'Spór o ślady życia', 'W 2025 roku część badaczy ogłosiła, że teleskop Webba widzi tu ślady związku, który na Ziemi wytwarza morski plankton. Inne zespoły sprawdziły te same dane i uznały, że dowód jest za słaby. Spór trwa.', { ii: 89.6 });

S('kepler-186', 'Kepler-186', '', 'Łabędź', 579, 19.9102, 43.955, [['Kepler-186', .544, .523, 3755, 'czerwony karzeł']], [
  ['b', 1.07, n, 3.88679, .0378, .02, 2014, 't'], ['c', 1.25, n, 7.2673, .0574, .02, 2014, 't'], ['d', 1.4, n, 13.343, .0861, .02, 2014, 't'], ['e', 1.27, n, 22.4077, .1216, .02, 2014, 't'],
  ['f', 1.17, n, 129.9441, .432, .04, 2014, 't', 'Południe wygląda tu jak na Ziemi godzina przed zachodem słońca.', { k: 'ziemia2' }]],
  'Pierwsza planeta wielkości Ziemi w strefie życia', 'Planetę f odkryto w 2014 roku i była pierwsza w swoim rodzaju. Jej słońce jest czerwone i słabe. Cztery pozostałe planety krążą dużo bliżej i są za gorące na wodę.', { ii: 89.9 });

S('kepler-62', 'Kepler-62', '', 'Lutnia', 981, 18.8808, 45.3498, [['Kepler-62', .69, .64, 4925, 'pomarańczowy karzeł']], [
  ['b', 1.31, n, 5.714932, .0553, .03, 2013, 't'], ['c', .54, n, 12.4417, .0929, .03, 2013, 't', 'Tylko odrobinę większa od Marsa.'], ['d', 1.95, n, 18.16406, .12, .03, 2013, 't'],
  ['e', 1.61, n, 122.3874, .427, .03, 2013, 't', 'Ciepła i być może cała pokryta oceanem.', { k: 'ocean' }],
  ['f', 1.41, n, 267.291, .718, .03, 2013, 't', 'Chłodniejsza sąsiadka planety e. Bez gęstej atmosfery byłaby zamarznięta.', { k: 'lod2' }]],
  'Dwa światy w strefie życia naraz', 'Planety e i f są niewiele większe od Ziemi. Według modeli obie mogą być oceanami bez żadnego lądu. Trzy wewnętrzne planety są za gorące.', { ii: 89.8 });

S('kepler-22', 'Kepler-22', '', 'Łabędź', 644, 19.2812, 47.8845, [['Kepler-22', .857, .869, 5596, 'żółty karzeł']], [
  ['b', 2.1, n, 289.86, .812, .03, 2011, 't', 'Dwa razy szersza od Ziemi. Rok trwa 290 dni.', { k: 'ocean' }]],
  'Pierwsze znalezisko Keplera w strefie życia', 'Gwiazda podobna do Słońca i rok niewiele krótszy od naszego. Nie wiadomo, czy planeta to skała, ocean czy gaz, bo jej masy nie udało się dokładnie zmierzyć.', { ii: 89.8 });

S('kepler-452', 'Kepler-452', '', 'Łabędź', 1800, 19.7336, 44.2776, [['Kepler-452', 1.04, 1.11, 5757, 'żółty karzeł']], [
  ['b', 1.63, n, 384.84, 1.046, .03, 2015, 't', 'Rok trwa 385 dni, a światła jest tylko o 10% więcej niż u nas.', { k: 'ziemia' }]],
  'Starsza kuzynka Ziemi', 'Gwiazda prawie taka jak Słońce, tylko starsza o półtora miliarda lat. Planeta jest o ponad połowę szersza od Ziemi, więc może mieć inną budowę. Część astronomów uważa, że to odkrycie trzeba jeszcze potwierdzić.', { ii: 89.8 });

S('kepler-90', 'Kepler-90', '', 'Smok', 2790, 18.9622, 49.3051, [['Kepler-90', 1.2, 1.2, 6080, 'żółty karzeł']], [
  ['b', 1.31, n, 7.008151, .074, .02, 2013, 't'], ['c', 1.18, n, 8.719375, .089, .02, 2013, 't'], ['i', 1.32, n, 14.44912, .126, .02, 2017, 't', 'Wskazała ją sztuczna inteligencja, która przejrzała dane z Keplera.'],
  ['d', 2.88, n, 59.73667, .32, .02, 2013, 't'], ['e', 2.67, n, 91.93913, .42, .02, 2013, 't'], ['f', 2.89, n, 124.9144, .48, .02, 2013, 't'],
  ['g', 8.13, 15, 210.60697, .71, .05, 2013, 't', 'Prawie wielkości Saturna, a bardzo lekka.'], ['h', 11.32, 203, 331.60059, 1.01, .01, 2013, 't', 'Wielkości Jowisza, w takiej odległości jak Ziemia od Słońca.']],
  'Osiem planet, tyle co u nas', 'Jedyny znany układ z tyloma planetami co nasz. Małe krążą blisko gwiazdy, duże dalej, zupełnie jak u nas. Tyle że wszystkie mieszczą się w odległości Ziemi od Słońca.', { ii: 89.7 });

S('kepler-11', 'Kepler-11', '', 'Łabędź', 2110, 19.8077, 41.9091, [['Kepler-11', .961, 1.065, 5663, 'żółty karzeł']], [
  ['b', 1.8, 1.9, 10.3039, .091, .045, 2011, 't'], ['c', 2.87, 2.9, 13.0241, .107, .026, 2011, 't'], ['d', 3.12, 7.3, 22.6845, .155, .004, 2011, 't'], ['e', 4.19, 8, 31.9996, .195, .012, 2011, 't'], ['f', 2.49, 2, 46.6888, .25, .013, 2011, 't'], ['g', 3.33, n, 118.3807, .466, .02, 2011, 't']],
  'Sześć lekkich planet w ciasnym układzie', 'Pięć z nich krąży bliżej niż Merkury koło Słońca. Są lekkie jak na swój rozmiar, więc wokół skały mają grubą warstwę gazu.', { ii: 89.6 });

S('hd-10180', 'HD 10180', '', 'Wąż Wodny', 127, 1.6315, -60.5115, [['HD 10180', 1.06, 1.11, 5911, 'żółty karzeł']], [
  ['c', n, -13.1, 5.7596, .0641, .07, 2010, 'v'], ['d', n, -11.9, 16.357, .1286, .13, 2010, 'v'], ['e', n, -25.4, 49.748, .2699, .05, 2010, 'v'], ['f', n, -23.6, 122.744, .4929, .12, 2010, 'v'], ['g', n, -23.3, 604.67, 1.427, .26, 2010, 'v', 'Krąży w strefie życia, ale to planeta gazowa. Życie mogłoby być najwyżej na jej księżycach.'], ['h', n, -65.7, 2205, 3.381, .1, 2010, 'v']],
  'Sześć planet przy gwieździe jak Słońce', 'Same średnie i duże planety, żadnej takiej jak Ziemia. Pięć z nich ma masę podobną do Neptuna i krąży bliżej niż Mars koło Słońca.');

S('55-cancri', '55 Cancri', 'Kopernik', 'Rak', 41, 8.8766, 28.3308, [['Kopernik', .905, .943, 5172, 'pomarańczowy karzeł']], [
  ['e', 1.875, 7.99, .7365474, .01544, .05, 2004, 't', 'Janssen: rok trwa 18 godzin, a dzienna strona to ocean lawy. Teleskop Webba znalazł ślady atmosfery.', { nm: 'Janssen', k: 'lawa' }],
  ['b', n, -255, 14.6516, .1134, .01, 1996, 'v', '', { nm: 'Galileusz' }], ['c', n, -51, 44.3989, .2373, .03, 2002, 'v', '', { nm: 'Brahe' }], ['f', n, -47.8, 259.88, .7708, .08, 2007, 'v', '', { nm: 'Harriot' }], ['d', n, -991, 5574.2, 5.957, .13, 2002, 'v', 'Olbrzym kilka razy cięższy od Jowisza, w podobnej odległości.', { nm: 'Lipperhey' }]],
  'Kopernik i jego pięć planet', 'Gwiazda nosi oficjalnie nazwę Kopernik, a planety imiona dawnych astronomów i twórców teleskopów. Najbliższa jest rozpalona do ponad 2000 °C.', { comp: [['55 Cancri B', .27, 3200, 1065, 2.1, .3]] });

S('hd-110067', 'HD 110067', '', 'Warkocz Bereniki', 105, 12.656, 20.0272, [['HD 110067', .798, .788, 5266, 'pomarańczowy karzeł']], [
  ['b', 2.2, 5.69, 9.113678, .0793, .01, 2023, 't'], ['c', 2.388, n, 13.673694, .1039, .01, 2023, 't'], ['d', 2.852, 8.52, 20.519617, .1362, .01, 2023, 't'], ['e', 1.94, n, 30.793091, .1785, .01, 2023, 't'], ['f', 2.601, 5.04, 41.05854, .2163, .01, 2023, 't'], ['g', 2.607, n, 54.76992, .2621, .01, 2023, 't']],
  'Równy rytm od miliardów lat', 'Sześć planet krąży w idealnym rytmie, którego nic nie zaburzyło od narodzin układu. Na trzy okrążenia planety b przypadają dwa planety c i tak dalej. Włącz muzykę orbit i posłuchaj.', { ii: 89.2, tag: ['rytm'] });

S('toi-178', 'TOI-178', '', 'Rzeźbiarz', 205, .4867, -30.4541, [['TOI-178', .65, .651, 4316, 'pomarańczowy karzeł']], [
  ['b', 1.152, 1.5, 1.914558, .02607, .01, 2021, 't'], ['c', 1.669, 4.77, 3.23845, .037, .01, 2021, 't'], ['d', 2.572, 3.01, 6.5577, .0592, .01, 2021, 't'], ['e', 2.207, 3.86, 9.961881, .0783, .01, 2021, 't'], ['f', 2.287, 7.72, 15.231915, .1039, .01, 2021, 't'], ['g', 2.87, 3.94, 20.7095, .1275, .01, 2021, 't']],
  'Rytm 18:9:6:4:3', 'Pięć z sześciu planet krąży w jednym rytmie: gdy c zrobi 18 okrążeń, kolejne robią 9, 6, 4 i 3. Dziwne jest to, że gęste i puszyste planety stoją tu na przemian, jakby ktoś je potasował.', { ii: 88.7, tag: ['rytm'] });

S('kepler-444', 'Kepler-444', '', 'Lutnia', 119, 19.3168, 41.6346, [['Kepler-444 A', .758, .752, 5046, 'pomarańczowy karzeł']], [
  ['b', .403, n, 3.6001053, .04178, .02, 2015, 't'], ['c', .497, n, 4.5458841, .04881, .02, 2015, 't'], ['d', .53, n, 6.189392, .06, .02, 2015, 't'], ['e', .546, n, 7.743493, .0696, .02, 2015, 't'], ['f', .741, n, 9.740486, .0811, .02, 2015, 't', 'Największa z piątki, a i tak o jedną czwartą mniejsza od Ziemi.']],
  'Planety sprzed 11 miliardów lat', 'Powstały, gdy wszechświat miał niecałe trzy miliardy lat. Wszystkie są mniejsze od Ziemi. Skaliste światy istniały więc na długo przed nami. Dalej krąży para małych, czerwonych gwiazd.', { ii: 88.4, comp: [['Kepler-444 B', .3, 3464, 60, 2.4, .1], ['Kepler-444 C', .27, 3400, 60.3, 2.405, .1]] });

S('51-pegasi', '51 Pegasi', 'Helvetios', 'Pegaz', 50.6, 22.9578, 20.7688, [['Helvetios', 1.09, 1.2, 5780, 'żółty karzeł']], [
  ['b', n, -147, 4.230785, .0527, .01, 1995, 'v', 'Dimidium, po łacinie „połowa”, bo ma około połowy masy Jowisza.', { nm: 'Dimidium' }]],
  'Planeta, od której wszystko się zaczęło', 'Pierwsza planeta odkryta przy gwieździe takiej jak Słońce, w 1995 roku. Michel Mayor i Didier Queloz dostali za nią Nagrodę Nobla. Nikt nie spodziewał się olbrzyma, który okrąża gwiazdę w cztery dni.');

S('hd-189733', 'HD 189733', '', 'Lisek', 64.5, 20.0122, 22.711, [['HD 189733 A', .82, .78, 4975, 'pomarańczowy karzeł']], [
  ['b', 12.76, 359, 2.218576, .0314, .004, 2005, 't', 'Kolor zmierzył teleskop Hubble’a: głęboki błękit.', { k: 'blekit' }]],
  'Błękitna planeta z deszczem szkła', 'Z daleka ma kolor głębokiego błękitu, ale to nie ocean, tylko drobinki szkła w chmurach. Wiatr wieje tam około 8700 km/h, więc szkło może padać bokiem.', { ii: 85.7, comp: [['HD 189733 B', .22, 3200, 216, 1.5, .2]] });

S('hd-209458', 'HD 209458', '', 'Pegaz', 157, 22.053, 18.8843, [['HD 209458', 1.15, 1.18, 6071, 'żółty karzeł']], [
  ['b', 15.2, 220, 3.524749, .0474, .001, 1999, 't', 'Nieoficjalnie Ozyrys. Co sekundę traci tysiące ton gazu.', { tail: 1 }]],
  'Planeta, która paruje', 'Pierwsza planeta złapana na przejściu przed gwiazdą i pierwsza, u której wykryto atmosferę. Gwiazda zdmuchuje z niej gaz, który ciągnie się za nią jak ogon komety.', { ii: 86.7 });

S('wasp-12', 'WASP-12', '', 'Woźnica', 1390, 6.5092, 29.6723, [['WASP-12', 1.43, 1.66, 6360, 'żółto-biały karzeł']], [
  ['b', 21.7, 467, 1.0914203, .0234, .001, 2008, 't', 'Rok trwa 26 godzin i powoli się skraca.', { tail: -1, squash: 1.25 }]],
  'Planeta zjadana przez gwiazdę', 'Krąży tak blisko, że grawitacja rozciągnęła ją w jajo i odrywa od niej gaz. Spada po spirali na gwiazdę. Za około trzy miliony lat już jej nie będzie.', { ii: 83.4 });

S('wasp-76', 'WASP-76', '', 'Ryby', 636, 1.7755, 2.7006, [['WASP-76', 1.46, 1.76, 6329, 'żółto-biały karzeł']], [
  ['b', 20.8, 284, 1.809882, .033, .001, 2013, 't', 'Prawie dwa razy szersza od Jowisza, choć trochę lżejsza.']],
  'Deszcz z płynnego żelaza', 'Po dziennej stronie jest ponad 2000 °C i żelazo zamienia się w parę. Wiatr niesie je na chłodniejszą, nocną stronę, gdzie może skraplać się i padać jak deszcz.', { ii: 89.6 });

S('kelt-9', 'KELT-9', '', 'Łabędź', 667, 20.5239, 39.9388, [['KELT-9', 2.32, 2.42, 9600, 'biało-niebieska gwiazda']], [
  ['b', 21.7, 915, 1.4811235, .0337, .001, 2017, 't', 'Najgorętsza znana planeta. Krąży nad biegunami swojej gwiazdy.', { C: 4300, tail: 1 }]],
  'Planeta gorętsza od wielu gwiazd', 'Dzienna strona ma około 4300 °C, więcej niż powierzchnia czerwonych karłów. Cząsteczki rozpadają się tam na atomy, a gaz ucieka w kosmos.', { ii: 87.2 });

S('corot-7', 'CoRoT-7', '', 'Jednorożec', 521, 6.7303, -1.063, [['CoRoT-7', .87, .83, 5275, 'żółty karzeł']], [
  ['b', 1.6, 6, .85359163, .01702, .01, 2009, 't', 'Z jednej strony ocean lawy, z drugiej mróz. Gwiazda jest na niebie prawie 50 razy szersza niż nasze Słońce.', { k: 'lawa' }], ['c', n, 13.3, 3.6964, .0456, .02, 2009, 'v'], ['d', n, 17.1, 8.966, .082, .03, 2022, 'v']],
  'Pierwsza planeta, o której wiemy, że jest ze skały', 'Rok na planecie b trwa 20 godzin. Zawsze ta sama strona patrzy na gwiazdę, więc skała nigdy tam nie stygnie. Po stronie nocnej lawa zamarza na kamień.', { ii: 80.1 });

S('tres-2', 'TrES-2', 'Kepler-1', 'Smok', 702, 19.1206, 49.3164, [['TrES-2 A', .98, 1, 5850, 'żółty karzeł']], [
  ['b', 13.3, 381, 2.470613, .03556, .001, 2006, 't', 'Odbija mniej niż 1% światła, czyli mniej niż czarna farba.', { k: 'czern' }]],
  'Najczarniejsza znana planeta', 'Jest ciemniejsza niż węgiel. Nie wiadomo dokładnie, co ją tak przyciemnia. Gdyby stanąć obok, widać by tylko słabą, czerwoną poświatę od jej własnego żaru.', { ii: 83.9 });

S('kepler-16', 'Kepler-16', '', 'Łabędź', 245, 19.2717, 51.7576, [['Kepler-16 A', .69, .649, 4450, 'pomarańczowy karzeł'], ['Kepler-16 B', .203, .226, 3311, 'czerwony karzeł']], [
  ['b', 8.449, 105.8, 228.776, .7048, .007, 2011, 't', 'Zimny olbrzym podobny do Saturna. Rzuca dwa cienie i ma dwa zachody słońca.']],
  'Dwa zachody słońca', 'Pierwsza potwierdzona planeta krążąca wokół dwóch gwiazd naraz. Większe słońce jest pomarańczowe, mniejsze czerwone, a odległość między nimi na niebie ciągle się zmienia.', { ii: 90, bin: { a: .22431, P: 41.079, e: .15944 } });

S('kepler-47', 'Kepler-47', '', 'Łabędź', 3360, 19.6864, 46.9204, [['Kepler-47 A', .957, .936, 5636, 'żółty karzeł'], ['Kepler-47 B', .342, .338, 3357, 'czerwony karzeł']], [
  ['b', 3.05, n, 49.46, .2877, .02, 2012, 't'], ['d', 7.04, 19, 187.35, .6992, .024, 2019, 't', 'Największa z trójki. Znaleziono ją siedem lat po sąsiadkach.'], ['c', 4.65, 3.2, 303.2, .964, .04, 2012, 't', 'Krąży w strefie życia, ale jest gazowa.']],
  'Trzy planety wokół dwóch słońc', 'Jedyna znana para gwiazd, wokół której krążą aż trzy planety. Gwiazdy okrążają się co 7,5 dnia i regularnie się zasłaniają.', { ii: 89.7, bin: { a: .0836, P: 7.44838, e: .029 } });

S('pulsar-lich', 'PSR B1257+12', 'Lich', 'Panna', 2300, 13.001, 12.6824, [['Lich', 1.4, .000015, 28000, 'pulsar']], [
  ['b', n, .02, 25.262, .19, .001, 1994, 'p', 'Draugr: dwa razy cięższa od Księżyca. Najlżejsza znana planeta poza Układem Słonecznym.', { nm: 'Draugr', k: 'pulsar' }], ['c', n, 4.3, 66.5419, .36, .0186, 1992, 'p', 'Poltergeist: jedna z dwóch pierwszych odkrytych planet pozasłonecznych.', { nm: 'Poltergeist', k: 'pulsar' }], ['d', n, 3.9, 98.2114, .46, .0252, 1992, 'p', 'Phobetor, od bóstwa koszmarów.', { nm: 'Phobetor', k: 'pulsar' }]],
  'Pierwsze planety poza Układem Słonecznym', 'Odkryli je w 1992 roku Polak Aleksander Wolszczan i Dale Frail. Krążą wokół pulsara: resztki po wybuchu gwiazdy, wielkości miasta, która obraca się 161 razy na sekundę. Snopy promieniowania omiatają te światy jak latarnia morska.', { tag: ['pl', 'martwe'], psr: 1, ii: 50 });

S('wd-1856', 'WD 1856+534', '', 'Smok', 80.7, 18.9609, 53.5093, [['WD 1856+534', .56, .0131, 4710, 'biały karzeł']], [
  ['b', 10.4, 1650, 1.40794, .0204, .001, 2020, 't', 'Siedem razy szersza od swojej gwiazdy. Ma około −87 °C.', { C: -87 }]],
  'Planeta, która przeżyła śmierć gwiazdy', 'Ze zwykłej gwiazdy został biały karzeł, niewiele większy od Ziemi. Planeta jest od niego dużo większa i przy każdym okrążeniu zasłania ponad połowę jego światła.', { tag: ['martwe'], ii: 88.8 });

S('pds-70', 'PDS 70', '', 'Centaur', 367, 14.1362, -41.398, [['PDS 70', .8, 1.26, 3972, 'bardzo młoda gwiazda']], [
  ['b', 26, 950, 43800, 20.8, .17, 2018, 'o', 'Wciąż rośnie: opada na nią świecący gaz.', { C: 930, k: 'mlody' }], ['c', 22, 640, 82900, 34.3, .04, 2019, 'o', 'Ma własny dysk pyłu, z którego mogą powstać księżyce.', { C: 730, k: 'mlody' }]],
  'Planety w trakcie narodzin', 'Gwiazda ma zaledwie pięć milionów lat i wciąż otacza ją dysk gazu i pyłu. Szeroką przerwę w dysku wymiotły dwa rosnące olbrzymy. Oba udało się sfotografować.', { tag: ['mlode', 'zdjecie'], disk: [[.4, 14, .55], [50, 118, 1]], ii: 50 });

S('beta-pictoris', 'Beta Pictoris', '', 'Malarz', 64, 5.7881, -51.0665, [['Beta Pictoris', 1.75, 1.53, 8050, 'biała gwiazda']], [
  ['c', n, 2850, 1218, 2.68, .27, 2019, 'v'], ['b', 16.4, 3500, 8620, 9.95, .1, 2008, 'o', 'Obraca się w osiem godzin. To pierwsza planeta pozasłoneczna, której zmierzono długość doby.', { C: 1450, k: 'mlody' }]],
  'Olbrzymy w dysku pyłu', 'Młody układ, ma około 20 milionów lat. Ogromny dysk widać z Ziemi dokładnie z boku. W stronę gwiazdy spadają tu całe roje komet.', { tag: ['mlode', 'zdjecie'], disk: [[28, 200, .8]], ii: 89 });

S('hr-8799', 'HR 8799', '', 'Pegaz', 133, 23.1246, 21.1343, [['HR 8799', 1.47, 1.47, 7390, 'biała gwiazda']], [
  ['e', 13, 2350, 20816, 16.3, .05, 2010, 'o', '', { C: 880, k: 'mlody' }], ['d', 13, 2900, 41628, 26.7, .05, 2008, 'o', '', { C: 900, k: 'mlody' }], ['c', 13, 2500, 83255, 41.4, .05, 2008, 'o', '', { C: 850, k: 'mlody' }], ['b', 13, 1870, 166510, 70, .05, 2008, 'o', 'Najdalsza z czwórki. Rok trwa tu ponad 450 lat.', { C: 750, k: 'mlody' }]],
  'Cztery planety na jednym zdjęciu', 'Pierwszy układ kilku planet, który sfotografowano. Na kolejnych zdjęciach widać, jak przesuwają się po orbitach. Każda jest kilka razy cięższa od Jowisza i wciąż żarzy się po narodzinach.', { tag: ['mlode', 'zdjecie'], belt: [[6, 13, .4], [100, 280, .5]], ii: 28 });

S('hd-80606', 'HD 80606', '', 'Wielka Niedźwiedzica', 217, 9.377, 50.6037, [['HD 80606', 1.02, 1.04, 5565, 'żółty karzeł']], [
  ['b', 11.6, 1309, 111.4367, .46, .93226, 2001, 'v', 'W najbliższym punkcie jest 29 razy bliżej gwiazdy niż w najdalszym.']],
  'Najbardziej szalona orbita', 'Planeta większość roku spędza daleko, a potem nurkuje tuż nad gwiazdę. W sześć godzin nagrzewa się z około 500 do ponad 1200 °C i wybuchają na niej gigantyczne burze.', { ii: 89.3, comp: [['HD 80607', 1.05, 5550, 1200, .4, .3]] });

S('kepler-51', 'Kepler-51', '', 'Łabędź', 2615, 19.7653, 49.9377, [['Kepler-51', 1, .88, 5670, 'młoda żółta gwiazda']], [
  ['b', 7, 3.7, 45.154, .2514, .02, 2012, 't', '', { k: 'wata' }], ['c', 9, 4.4, 85.312, .384, .02, 2012, 't', '', { k: 'wata' }], ['d', 9.6, 5.7, 130.194, .509, .02, 2014, 't', 'Większa od Saturna, a cięższa od Ziemi tylko około sześciu razy.', { k: 'wata' }]],
  'Planety lekkie jak wata cukrowa', 'Są prawie tak wielkie jak Saturn, a ważą tylko kilka Ziem. Mają gęstość podobną do waty cukrowej. Układ jest młody i z czasem planety prawdopodobnie się skurczą. W 2024 roku znaleziono ślad czwartej.', { ii: 89.7, tag: ['mlode'] });

S('kepler-36', 'Kepler-36', '', 'Łabędź', 1730, 19.4167, 49.2319, [['Kepler-36', 1.05, 1.63, 5945, 'żółty podolbrzym']], [
  ['b', 1.49, 4.1, 13.83989, .1153, .01, 2012, 't', 'Skalista i gęsta. Raz na 97 dni jej niebo zasłania sąsiadka.', { k: 'lawa2' }], ['c', 3.68, 7.6, 16.23855, .1283, .01, 2012, 't', 'Gazowa i lekka, choć krąży tuż obok skalistej sąsiadki.']],
  'Sąsiadki, które prawie się ocierają', 'Co 97 dni planety mijają się w odległości niecałych dwóch milionów kilometrów. Ze skalistej b widać wtedy gazową c, ponad dwa razy szerszą niż Księżyc w pełni.', { ii: 90 });

S('gj-1214', 'GJ 1214', 'Orkaria', 'Wężownik', 47.8, 17.2553, 4.9639, [['Orkaria', .178, .2145, 3100, 'czerwony karzeł']], [
  ['b', 2.742, 8.17, 1.580404, .0149, .01, 2009, 't', 'Enaiposha: większa od Ziemi, mniejsza od Neptuna. Takich planet w Układzie Słonecznym nie ma.', { nm: 'Enaiposha', k: 'mgla' }]],
  'Planeta schowana we mgle', 'Gruba mgła zasłania wszystko, co leży niżej. Możliwe, że planeta ma bardzo dużo wody, w postaci pary i gęstego płynu. Nazwy gwiazdy i planety pochodzą z języka Masajów.', { ii: 88.7 });

S('au-mic', 'AU Microscopii', '', 'Mikroskop', 31.7, 20.7526, -31.3409, [['AU Microscopii', .5, .8, 3665, 'młody czerwony karzeł']], [
  ['b', 4.07, 10.2, 8.463, .0645, .02, 2020, 't', 'Traci gaz porcjami: raz mocno, raz prawie wcale.', { tail: .6 }], ['d', n, 1.05, 12.736, .085, .01, 2023, 'd', 'Nikt jej nie widział. Zdradziły ją drobne spóźnienia sąsiednich planet.'], ['c', 3.24, 14.2, 18.859, .11, .02, 2020, 't']],
  'Młoda gwiazda z temperamentem', 'Ma tylko 22 miliony lat i ciągle wybucha. Daleko od planet leży dysk pyłu, w którym widać fale pędzące na zewnątrz. Takie były początki większości układów.', { tag: ['mlode'], disk: [[35, 160, .55]], ii: 89.5 });

S('upsilon-andromedae', 'Ypsilon Andromedae', 'Titawin', 'Andromeda', 44, 1.6133, 41.4055, [['Titawin', 1.29, 1.55, 6213, 'żółto-biały karzeł']], [
  ['b', n, -219, 4.61711, .0595, .02, 1996, 'v', 'Rozpalony olbrzym z dniem i nocą, które nigdy się nie zmieniają.', { nm: 'Saffar' }], ['c', n, -629, 241.26, .83, .25, 1999, 'v', '', { nm: 'Samh', inc: 0 }], ['d', n, -1310, 1277, 2.52, .3, 1999, 'v', '', { nm: 'Majriti', inc: 30 }]],
  'Orbity, które krzyżują się pod kątem', 'Pierwszy układ kilku planet odkryty przy zwykłej gwieździe, w 1999 roku. Orbity dwóch olbrzymów są nachylone do siebie o 30 stopni, jakby coś kiedyś nimi szarpnęło. Planety noszą imiona astronomów z dawnej Andaluzji.', { comp: [['Ypsilon Andromedae B', .2, 3200, 750, 1.9, .3]] });

S('ogle-390', 'OGLE-2005-BLG-390L', '', 'Skorpion', 21500, 17.9054, -30.3773, [['OGLE-2005-BLG-390L', .22, .24, 3300, 'czerwony karzeł']], [
  ['b', n, 5.5, 3500, 2.6, .02, 2006, 'm', 'Lodowa super-Ziemia, na której jest około −220 °C.', { C: -220, k: 'lod' }]],
  'Najdalsza w atlasie', 'Leży niedaleko środka Galaktyki. Znaleziono ją dzięki polskiemu programowi OGLE: grawitacja planety na chwilę wzmocniła światło gwiazdy w tle. Odległość jest znana tylko w przybliżeniu.', { tag: ['pl'] });

G.UKD = { S: L };
if (typeof module !== 'undefined') module.exports = G.UKD;
})(typeof window !== 'undefined' ? window : globalThis);
