# Publikacja – instrukcja dla kolejnych wątków

Repozytorium: `Trocinki/psychologia-panel` (publiczne), GitHub Pages z gałęzi `main`, katalog `/docs`.
Kopia robocza współdzielona przez wątki projektu: `/mnt/project-files/psychologia-panel/` (bez `.git`).

## Dodanie albo poprawienie lekcji

1. Zapisz lekcję w `/mnt/project-files/psychologia-panel/tresci/<przedmiot>/<NN>-<slug>.html` zgodnie z `LESSON_FORMAT.md`.
   Przy poprawce: dopisz wpis w `meta.zmiany` i zmień `meta.zaktualizowano`. Nie zmieniaj `id` sekcji ani pytań.
2. Sklonuj repo (jeśli nie ma go w sesji): `git clone https://github.com/Trocinki/psychologia-panel`.
3. Pobierz treści z folderu projektu:
   `python3 narzedzia/pobierz.py /mnt/project-files/psychologia-panel/tresci`
   Skrypt kopiuje tylko lekcje zatwierdzone w `publikacja.json`. Nie kopiuj ręcznie: repozytorium jest publiczne, więc niesprawdzona lekcja byłaby widoczna w plikach źródłowych.
   Gdy lekcja przejdzie kontrolę ze źródłami: `… pobierz.py <folder tresci> --zatwierdz osobowosc-konw/jung`. Zatwierdzana jest konkretna wersja pliku. Po późniejszej zmianie trzeba zatwierdzić ją ponownie, a na stronie zostaje do tego czasu poprzednia.
   Lekcja bez zatwierdzenia jest na stronie widmem „w przygotowaniu” (z `plan.json`).
4. `python3 narzedzia/build.py` – musi pokazać „Bez problemów”. Podgląd: `cd docs && python3 -m http.server 8080`.
5. `git add -A && git commit -m "Lekcja: …" && git push` na `main`. Strona odświeża się w 1–2 minuty.
   Osoby z otwartą stroną zobaczą komunikat „Jest nowsza wersja strony – Odśwież”.
6. Skopiuj repo z powrotem do folderu projektu (bez `.git`):
   `cd <repo> && tar cf - --exclude=.git --exclude=tresci . | (cd /mnt/project-files/psychologia-panel/ && tar xf - --no-same-owner)` (tresci nie nadpisujemy – tam piszą wątki z treściami)

## Nowy przedmiot albo nowy semestr

- Przedmiot: dopisz go w `tresci/przedmioty.json` (id = nazwa katalogu w `tresci/`). Pola `kolor` (morela, szalwia, piasek, niebo, roza, lawenda) i `ikona` (osobowosc, krzywa, krzywa-srednia, lupa, serce, puls) ustawiają kafelek na stronie głównej. Terminy: `"terminy": [{"co": "Kolokwium", "data": "RRRR-MM-DD"}]`; minione same znikają.
- Terminy kolokwiów/egzaminów: pole `terminy` przedmiotu, daty `RRRR-MM-DD`.
- Nowy semestr: dodaj wpis w `semestry` z `"aktualny": true` i zdejmij `aktualny` ze starego. Przedmioty starego semestru znikną ze strony głównej i będą w „Poprzednie semestry”; adresy lekcji i postęp zostają.

## Uwaga na konfigurację

`tresci/strona.json` i `tresci/przedmioty.json` też żyją w folderze projektu. Zmieniasz je – zapisz zmianę i w repo, i w `/mnt/project-files/psychologia-panel/tresci/`, bo krok 3 nadpisuje repo zawartością folderu projektu.

Zgłaszanie błędów: formularz Google (`strona.json` → `zglaszanie`: `formularz`, `pole_lekcja`, `pole_sekcja`).

## Czego nie robić

- Nie edytuj `docs/` ręcznie – zawsze przez `build.py`.
- Nie zmieniaj nazw plików lekcji (adres = slug) ani `id` sekcji/pytań po publikacji – na nich jest zapisany postęp ludzi.
- Strona jest publiczna: bez nazwisk prowadzących i studentów, bez przepisanych slajdów.

## Wyszukiwarka

`build.py` sam tworzy `docs/zasoby/szukaj.json` z opublikowanych lekcji, więc po dodaniu lekcji nic nie trzeba robić.
Odmianę słów opisuje `narzedzia/odmiana.json` (pary końcówek). Można ją odświeżyć po dodaniu nowego przedmiotu: `pip install morfeusz2`, potem `python3 narzedzia/odmiana_reguly.py`.
Inne nazwy tego samego i słowa bliskoznaczne są na początku `zasoby/szukaj.js` (`NAZWY`, `BLISKIE`).
Treść zakrytych pól i odpowiedzi trafia do danych tylko jako luźne słowa. Wyniki jej nie pokazują.

## Motywy

Jest sześć: Morela, Piwonia, Śliwka, Lawenda, Zatoka i Świąteczny, każdy w wersji jasnej i ciemnej. Mają być delikatne i pudrowe (wyrazistszy może być tylko Świąteczny), ale wyraźnie różne: przed publikacją porównaj je obok siebie (`testy/motywy.js` w folderze projektu). Motyw zmienia tło, karty, górny i dolny pasek oraz przyciski. **Kolory przedmiotów są stałe we wszystkich motywach**, bo po nich rozpoznaje się przedmiot.

Kolory motywów liczy `narzedzia/palety.py`: zmień w nim liczby, uruchom go (wpisze palety do `zasoby/app.css` i sprawdzi kontrast), a potem `build.py`. Wycofane motywy (Kakao, Szałwia) przechodzą same na Morelę i Zatokę; listy `KODY_MOTYWOW` w `app.js` nie skracać, bo jej kolejność jest w kodach QR.

## Podgląd linku w komunikatorach

Tytuł, opis i obrazek linku (og:) buduje `podglad_linku()` w build.py. Teksty strony głównej są w `tresci/strona.json` (`podglad_*`, `opis`). Mają pasować też do materiałów na egzaminy, więc bez „lekcje na kolokwia”. Obrazek: źródło `narzedzia/podglad-linku.html`, zrzut 1200×630 zapisany jako `zasoby/podglad-linku.png`. Messenger pamięta stary podgląd; odświeża go „Scrape Again” na https://developers.facebook.com/tools/debug/.

## Filmy w lekcjach
- Opis i czasy scen: `tresci/filmy.json`. Pliki: `filmy/<nazwa>.mp4` i `filmy/<nazwa>.jpg` (okładka). Format lekcji: LESSON_FORMAT.md 4.17.
- Film powstaje w Motion. Plik MP4 z dźwiękiem daje tylko przycisk Export na stronie filmu, klika go właściciel.
- Przed dodaniem zmniejsz plik: `bash narzedzia/film_wstaw.sh <plik z Exportu> <nazwa>`. Robi też okładkę. Każda wersja zostaje na zawsze w historii repozytorium, więc dodawaj tylko ostateczną.
- Po podmianie filmu sprawdź czasy scen w `filmy.json` i odtwarzacz: `testy/odtw.js`.
- Filmy nie wchodzą do pamięci offline strony. Każdy zapisuje je sam przyciskiem pod filmem (pamięć `filmy-panel`).
- Jednorazowe powiadomienie na panelu: `NOWOSCI` w `build.py`, funkcja `nowosci()` w `app.js`, klucz `pp-nowosci-filmy`. Nowe powiadomienie = nowy klucz. Test: `testy/nowosci.js`.
