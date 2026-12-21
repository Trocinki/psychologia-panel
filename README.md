# psychologia-panel

Lekcje z psychologii: wyjaśnienia, schematy i pytania do samosprawdzenia. Opracowanie studenckie, a nie oficjalne materiały uczelni.

Strona: https://trocinki.github.io/psychologia-panel/

## Jak to działa

- Statyczna strona na GitHub Pages, bez kont i bazy danych. Postęp zapisuje się w przeglądarce (localStorage), można go przenieść plikiem albo kodem QR.
- Działa jako aplikacja (PWA): da się ją zainstalować na telefonie i komputerze i używać bez internetu.

## Struktura

| katalog | co jest w środku |
|---|---|
| `tresci/` | lekcje (fragmenty HTML), `przedmioty.json` (przedmioty, semestry, terminy), `strona.json` (nazwa, stopka, zgłaszanie błędów) |
| `zasoby/` | CSS, JS, fonty, ikony – wspólne dla wszystkich stron |
| `narzedzia/build.py` | generator: `tresci/` + `zasoby/` → `docs/` |
| `docs/` | gotowa strona (publikowana przez GitHub Pages, nie edytować ręcznie) |

Format lekcji: [LESSON_FORMAT.md](LESSON_FORMAT.md). Publikacja: [PUBLIKACJA.md](PUBLIKACJA.md).

```
python3 narzedzia/build.py --sprawdz   # sprawdź lekcje
python3 narzedzia/build.py             # zbuduj docs/ (lekcje zatwierdzone w publikacja.json)
cd docs && python3 -m http.server 8080 # podgląd na http://localhost:8080/
```

Błędy w treści najlepiej zgłaszać przyciskiem „Zgłoś błąd” pod sekcją lekcji (otwiera formularz Google z wypełnioną lekcją i sekcją).
