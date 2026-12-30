# agencja-kosmiczna-claude

Własna agencja kosmiczna: gra 3D w przeglądarce. Prowadzisz firmę, projektujesz rakiety, budujesz stację kosmiczną i bazę na Księżycu, dokujesz, lecisz na Marsa i dalej.

**Zagraj: https://agencja-kosmiczna.netlify.app**

## Co nowego

- **Graj ze znajomymi.** Zakładasz pokój na kod, do 8 firm. Widzisz rakiety i stacje innych na mapie, w locie i przez teleskop, możesz polecieć na ich stację. Działa na stronie, w trybie prawdziwego czasu.
- **Medale.** 12 kamieni milowych w zakładce Odkrycia. W pokoju widać, która firma zdobyła każdy pierwsza.
- **Prawdziwy czas ×1.** Osobna firma, w której zegar idzie jak na biurku. Lot trwa dalej także po zamknięciu gry.
- **Centrum obserwacji.** Taras z teleskopem i lornetą. Oglądasz Księżyc w prawdziwej fazie, szukasz kraterów, planet i własnej stacji.
- **Wnętrze stacji.** Po zadokowaniu wchodzisz do środka i pływasz w nieważkości przez moduły. W kopule oglądasz Ziemię i robisz zdjęcia, a w laboratorium trzy eksperymenty: płomień, kulę wody i kryształ.
- **Baza na Księżycu.** Lądowniki przywożą dom, wieże słoneczne, wytwórnię paliwa i szklarnię. Załoga wchodzi do bazy pieszo, mieszka w niej, jeździ łazikiem i zwozi lód z zacienionych dołków.
- **Oglądaj całą podróż.** Przycisk przed startem i w „Więcej”. Lot nie przeskakuje, tylko płynie z filmową kamerą.

## Uruchomienie

Gra to zwykłe pliki, bez budowania (oprócz wspólnej gry, która potrzebuje serwera Netlify). W tym folderze uruchom:

```
python3 -m http.server 8000
```

i otwórz http://localhost:8000. Potrzebny jest internet: biblioteka Three.js i czcionki wczytują się z sieci.

Zapis na koncie działa tylko w wersji uruchamianej w Claude. Poza nią gra zapisuje się w przeglądarce.

## Pliki

- `index.html`, `css/`: strona i wygląd
- `js/phys.js`, `sim.js`, `world.js`, `station.js`, `base.js`: fizyka, lot, misje, stacja z dokowaniem i baza na Księżycu
- `js/inside.js`, `interior.js`: wnętrze stacji: ruch, eksperymenty i modele
- `js/data.js`, `company.js`: silniki, ładunki, badania, kontrakty, firma
- `js/gfx.js`, `view.js`, `models.js`, `fx.js`, `ground.js`, `terrain.js`, `bake.js`: grafika
- `js/hq.js`, `flight.js`, `map.js`, `eva.js`, `audio.js`, `main.js`: baza, lot, mapa, spacery, dźwięk, start
- `js/skyinfo.js`, `obs.js`: niebo i centrum obserwacji
- `js/medals.js`: medale
- `js/net.js`, `serwer/`, `netlify/functions/`: wspólna gra. Na serwer trafia nazwa firmy, kolor, znak, liczba startów, daty medali i położenie statków, bez imienia założyciela. Wpisy nieużywane przez dwa tygodnie są usuwane.
- `netlify.toml`, `zbuduj.mjs`, `package.json`: publikacja na Netlify
- `tex/`: mapy planet i Księżyca (zdjęcia sond Clementine i LRO, USGS i NASA)

## Testy

Bez przeglądarki, w folderze `testy`:

```
node kontrakty.js -q alt100 leo1 moonwalk
node stacja.js 1
node niebo.js
node pokoje.mjs
node wnetrze-stacji.js
node zaplon-w-kosmosie.js
node ladowanie-w-bazie.js bhab 0 0
node wlasny-lot.js moon orlik 3 orbit
node dokowanie-reczne.js
node kariera.js
```

W przeglądarce (najpierw `npm install`), zrzuty trafiają do `testy/zrzuty`:

```
node play.js ekran-ksiezyc.js
node play.js ekran-zaloga-w-bazie.js
node play.js ekran-podroz.js
node play.js ekran-obserwatorium.js
node play.js ekran-prawdziwy-czas.js
node play.js ekran-prawdziwy-ksiezyc.js
node play.js ekran-multiplayer.js
node play.js ekran-medale.js
node play.js ekran-stery-na-stacji.js 900 600
CZ=3 node play.js ekran-wnetrze-stacji.js
node play.js ekran-dokowanie.js 400 800
```

## Atlas 50 układów planetarnych

50 prawdziwych układów i 145 planet: mapa gwiazd, planety w ruchu, zbliżenia, widok z powierzchni albo znad chmur, lornetka, porównanie rozmiarów i muzyka orbit. Działa w grze (przycisk w zakładce Lot) i jako osobna strona `uklady.html`.

- `js/uklady-dane.js`: gwiazdy, planety i opisy. Podstawa to Open Exoplanet Catalogue (Hanno Rein, licencja MIT), poprawiona według nowszych publikacji.
- `js/uklady-gl.js`: grafika planet, gwiazd, dysków i krajobrazów.
- `js/uklady.js`, `css/uklady.css`: kamera, orbity, panel.
- Testy: `STRONA=uklady.html node play.js uklady-arkusz.js 440 300` przechodzi wszystkie układy, `node play.js ekran-atlas-w-grze.js` sprawdza atlas w grze.

Orbity, masy i promienie pochodzą z pomiarów, a wartości szacowane są oznaczone. Wygląd planet poza Układem Słonecznym to wizja artystyczna.
