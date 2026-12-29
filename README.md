# Road Hopper 3D – Laboratorium 1 / Three.js

Jest to **kompletny, uruchamialny projekt** przeznaczony do analizowania podczas zajęć.
W kodzie **nie ma zadań TODO** ani brakujących funkcji. Podczas laboratorium najpierw uruchom projekt, a następnie wykonuj eksperymenty.

## Uruchomienie

1. Sprawdź w terminalu: `node --version` oraz `npm --version`. Jeśli Node.js nie jest zainstalowany, pobierz wersję LTS z https://nodejs.org/en/download.
2. Otwórz katalog `road-hopper-3d` w Visual Studio Code.
3. W terminalu w tym katalogu wykonaj `npm install`.
4. Uruchom `npm run dev` i otwórz adres podany przez Vite, zwykle `http://localhost:5173/`.

Nie trzeba instalować WebGL ani Three.js. Three.js korzysta z WebGL obsługiwanego przez zgodną przeglądarkę.
Jeżeli PowerShell blokuje `npm.ps1`, uruchom `npm.cmd install` i `npm.cmd run dev` lub skorzystaj z terminala CMD.

## Publikacja na GitHub Pages

Workflow `.github/workflows/deploy.yml` po każdej zmianie na gałęzi `main` buduje grę i publikuje ją pod adresem https://zadlo1.github.io/road-hopper-3d/. Wymaga jednorazowego ustawienia w repozytorium: **Settings → Pages → Source: GitHub Actions**.

## Organizacja

- `src/game/sceneData.js` – podstawowe dane sceny i pozycja startowa gracza.
- `src/game/worldGenerator.js` – generowanie i usuwanie pasów, drzew i ruchu drogowego, także w sekcji startowej.
- `index.html` – HUD z bieżącą liczbą aktywnych pasów i samochodów.
- `src/three/modelLoader.js` – wczytywanie modeli GLB i tworzenie ich instancji.
- `src/three/objects.js` – obiekty Three.js odpowiadające danym gry.
- `src/main.js` – inicjalizacja sceny, kamery, oświetlenia i pętli renderowania.

**Uwaga:** Po każdym eksperymencie zapisz zmiany, obserwuj efekt w przeglądarce, zanotuj wniosek, a następnie przywróć wartość początkową. Dzięki temu następne eksperymenty zaczynają się od tej samej sceny.

## Oddanie

Projekt oddaj jako archiwum ZIP **bez katalogu `node_modules`**, a sprawozdanie jako osobny PDF.

## Modele 3D i atrybucja

Modele samochodów, drzew i postaci gracza pochodzą z serwisu [Poly Pizza](https://poly.pizza) i są udostępnione na licencji [CC BY 3.0](https://creativecommons.org/licenses/by/3.0/).

| Plik | Model | Autor | Licencja |
|---|---|---|---|
| `car1` | [Red Car](https://poly.pizza/m/dVLJ5CjB0h) | [J-Toastie](https://poly.pizza/u/J-Toastie) | [CC BY 3.0](https://creativecommons.org/licenses/by/3.0/) |
| `car2` | [Car](https://poly.pizza/m/75h3mi6uHuC) | [Poly by Google](https://poly.pizza/u/Poly%20by%20Google) | [CC BY 3.0](https://creativecommons.org/licenses/by/3.0/) |
| `car3` | [Police Car](https://poly.pizza/m/BwwnUrWGmV) | [Quaternius](https://poly.pizza/u/Quaternius) | [CC BY 3.0](https://creativecommons.org/licenses/by/3.0/) |
| `tree` | [Tree-2](https://poly.pizza/m/cRipmFHCEVU) | [Marc Solà](https://poly.pizza/u/Marc%20Sol%C3%A0) | [CC BY 3.0](https://creativecommons.org/licenses/by/3.0/) |
| `pinetree` | [Pine Tree](https://poly.pizza/m/2Qo-fmVKuSG) | [Danni Bittman](https://poly.pizza/u/Danni%20Bittman) | [CC BY 3.0](https://creativecommons.org/licenses/by/3.0/) |
| `scooter` | [Scooter](https://poly.pizza/m/5FDNl4MP9H3) | [Julien Savoie](https://poly.pizza/u/Julien%20Savoie) | [CC BY 3.0](https://creativecommons.org/licenses/by/3.0/) |