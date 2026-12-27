# agencja-kosmiczna-claude

Własna agencja kosmiczna: gra 3D w przeglądarce. Prowadzisz firmę, projektujesz rakiety, budujesz stację kosmiczną i bazę na Księżycu, dokujesz, lecisz na Marsa i dalej.

## Co nowego

- **Wnętrze stacji.** Po zadokowaniu wchodzisz do środka i pływasz w nieważkości przez moduły. W kopule oglądasz Ziemię i robisz zdjęcia, a w laboratorium trzy eksperymenty: płomień, kulę wody i kryształ.
- **Baza na Księżycu.** Lądowniki przywożą dom, wieże słoneczne, wytwórnię paliwa i szklarnię. Załoga wchodzi do bazy pieszo, mieszka w niej, jeździ łazikiem i zwozi lód z zacienionych dołków.
- **Oglądaj całą podróż.** Przycisk przed startem i w „Więcej”. Lot nie przeskakuje, tylko płynie z filmową kamerą.

## Uruchomienie

Gra to zwykłe pliki, bez budowania. W tym folderze uruchom:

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
- `tex/`: mapy planet

## Testy

Bez przeglądarki, w folderze `testy`:

```
node kontrakty.js -q alt100 leo1 moonwalk
node stacja.js 1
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
node play.js ekran-stery-na-stacji.js 900 600
CZ=3 node play.js ekran-wnetrze-stacji.js
node play.js ekran-dokowanie.js 400 800
```
