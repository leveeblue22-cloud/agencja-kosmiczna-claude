# agencja-kosmiczna-claude

Własna agencja kosmiczna: gra 3D w przeglądarce. Prowadzisz firmę, projektujesz rakiety, budujesz stację, dokujesz i lecisz na Księżyc, Marsa i dalej.

## Uruchomienie

Gra to zwykłe pliki, bez budowania. W tym folderze uruchom:

```
python3 -m http.server 8000
```

i otwórz http://localhost:8000. Potrzebny jest internet: biblioteka Three.js i czcionki wczytują się z sieci.

Zapis na koncie działa tylko w wersji uruchamianej w Claude. Poza nią gra zapisuje się w przeglądarce.

## Pliki

- `index.html`, `css/`: strona i wygląd
- `js/phys.js`, `sim.js`, `world.js`, `station.js`: fizyka, lot, misje, stacja i dokowanie
- `js/data.js`, `company.js`: silniki, ładunki, badania, kontrakty, firma
- `js/gfx.js`, `view.js`, `models.js`, `fx.js`, `ground.js`, `terrain.js`, `bake.js`: grafika
- `js/hq.js`, `flight.js`, `map.js`, `eva.js`, `audio.js`, `main.js`: baza, lot, mapa, spacery, dźwięk, start
- `tex/`: mapy planet

## Testy

Bez przeglądarki, w folderze `testy`:

```
node kontrakty.js -q alt100 leo1 moonwalk
node stacja.js 1
node wlasny-lot.js moon orlik 3 orbit
node dokowanie-reczne.js
node kariera.js
```

W przeglądarce (najpierw `npm install`), zrzuty trafiają do `testy/zrzuty`:

```
node play.js ekran-ksiezyc.js
node play.js ekran-dokowanie.js 400 800
```
