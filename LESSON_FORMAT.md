# Format lekcji – psychologia-panel

Wersja 1.2 (2026-12-26: skąd dokładnie pochodzi fragment, p. 4.16; pytania zamknięte, p. 4.15; zasady jasnych pytań, p. 4.4). Ten plik opisuje, jak napisać lekcję, żeby strona ją poprawnie wyświetliła.
Wątek budujący stronę (szkielet, motywy, PWA) i wątki piszące treści pracują równolegle: **treści piszesz tylko według tego pliku, bez własnego CSS i bez własnego szablonu strony.**

## 1. Gdzie zapisać

```
/mnt/project-files/psychologia-panel/tresci/<przedmiot>/<NN>-<slug>.html
```

- `<przedmiot>` – jeden z identyfikatorów:
  `osobowosc-konw`, `pri-konw`, `pri-w`, `diagnoza`, `seksuologia`, `pomiar`.
- `<NN>` – dwucyfrowy numer kolejności (`01`, `02`…). `<slug>` – małe litery, bez polskich znaków, myślniki.
  Przykład: `tresci/osobowosc-konw/01-freud.html` → adres na stronie `p/osobowosc-konw/freud.html`.
- Plik to **fragment HTML**, nie cały dokument: bez `<html>`, `<head>`, `<body>`, `<style>`, bez linków do fontów i bez zewnętrznych skryptów.
- Kodowanie UTF-8. Wcięcia dowolne.
- Pliki zaczynające się od `_` (np. `_szkic.html`) są pomijane przy budowaniu.

Generator w Pythonie jest w porządku (tak jak w `lekcje/src-konw/`), ale efektem ma być ten jeden plik `.html` w `tresci/`.

## 2. Szkielet pliku

```html
<script type="application/json" id="meta">
{
  "tytul": "Zygmunt Freud i psychoanaliza",
  "krotki": "Freud",
  "nadtytul": "Teorie psychodynamiczne",
  "opis": "Struktura osobowości, poziomy świadomości, mechanizmy obronne, fazy rozwoju i metody badań.",
  "zaktualizowano": "2026-12-21",
  "zmiany": [
    {"data": "2026-12-21", "opis": "Pierwsza wersja."}
  ],
  "zrodla": [
    {"typ": "zajecia", "opis": "Prezentacja z konwersatorium (grupa 3), 2026"},
    {"typ": "podrecznik", "opis": "Hall, Lindzey, Campbell: Teorie osobowości, rozdz. 2"}
  ],
  "pojecia": {
    "id":  {"termin": "Id (ono)", "definicja": "Najstarsza, w całości nieświadoma struktura osobowości; zbiornik popędów, działa według zasady przyjemności."},
    "ego": {"termin": "Ego (ja)", "definicja": "Struktura, która godzi żądania id, superego i rzeczywistości; działa według zasady rzeczywistości."}
  }
}
</script>

<section id="skad-psychoanaliza" data-tytul="Skąd się wzięła psychoanaliza">
  <p>…</p>
</section>

<section id="trzy-struktury" data-tytul="Id, ego i superego">
  <p>…</p>
</section>

<!-- … kolejne sekcje … -->

<section id="sciaga" class="sciaga" data-tytul="Ściąga">
  …
</section>
```

### Pola `meta`

| pole | wymagane | opis |
|---|---|---|
| `tytul` | tak | Pełny tytuł lekcji (nagłówek strony). |
| `krotki` | tak | Krótka nazwa do list i spisu treści, 1–3 słowa. |
| `nadtytul` | nie | Mała linijka nad tytułem (np. nurt, blok tematyczny). |
| `opis` | tak | 1–2 zdania na liście lekcji przedmiotu. |
| `zaktualizowano` | tak | Data `RRRR-MM-DD` ostatniej zmiany treści. |
| `zmiany` | tak | Lista zmian, najnowsza na górze. Pokazywana na końcu lekcji i w „Co nowego”. Przy każdej poprawce dopisz wpis i zmień `zaktualizowano`. |
| `zrodla` | tak | Skąd pochodzi treść. `typ`: `wyklad`, `zajecia`, `podrecznik`, `lektura`, `spoza`. Bez nazwisk prowadzących i studentów. Źródło, do którego odsyłają etykiety, ma jeszcze `id` i dane dzieła (p. 4.16). |
| `pojecia` | tak | Słowniczek lekcji. Klucz = identyfikator (małe litery, bez polskich znaków, myślniki). Z tego budują się dymki w tekście i strona „Pojęcia” przedmiotu. Jedno pojęcie definiuj w jednej lekcji przedmiotu; inne lekcje mogą go używać. |
| `czas` | nie | Szacowany czas w minutach. Domyślnie liczony z liczby słów i pytań. |

Rysunek lekcji (na okładce, kaflu i przy pojęciach) nie jest częścią pliku. Dodaje go wątek strony w `SYMBOLE_LEKCJI` w `narzedzia/build.py`. Przy nowej lekcji spoza planu wystarczy podać slug i jeden pomysł na prosty znak z teorii.

## 3. Sekcje

- Każda sekcja: `<section id="…" data-tytul="…">`. **Jedna sekcja = jedna myśl.** Typowo 5–9 sekcji na lekcję.
- `id` – unikalny w lekcji, małe litery, bez polskich znaków. **Nie zmieniaj `id` po publikacji** – na nich trzymany jest postęp, zakładki i miejsce, w którym ktoś skończył.
- Nagłówka `<h2>` nie pisz – strona robi go z `data-tytul`. Wewnątrz sekcji możesz używać `<h3>`.
- Strona sama dodaje: spis treści z postępem, przycisk „Oznacz”, „Zgłoś błąd” i licznik sekcji. Sekcja zalicza się sama, gdy była na ekranie przez ok. ćwierć czasu potrzebnego na jej przeczytanie i ktoś doszedł do jej końca. Można ją też zaznaczyć i odznaczyć ręcznie.
- Ostatnia sekcja to zawsze **ściąga**: `id="sciaga" class="sciaga"`. Krótko, w punktach albo tabelą: tylko to, co trzeba umieć na kolokwium. Bez drukowania – to sekcja do powtórki na ekranie. Ściąga jest dodatkiem: nie ma numeru, nie liczy się do postępu, a lekcja jest ukończona po ostatniej sekcji przed nią. Dlatego nic, co trzeba przerobić, nie może stać tylko w ściądze. Sekcja, która jest samym ćwiczeniem z przyciskami (`km-przyciski`, bez pytań), zalicza się po pokazaniu wyniku.
- Po ściądze strona sama dopisuje „Sprawdź się” (zbiera wszystkie pytania z lekcji) oraz źródła i historię zmian z `meta`. Nie pisz ich ręcznie.

## 4. Elementy treści

Zwykły HTML: `<p>`, `<ul>`, `<ol>`, `<strong>`, `<em>`, `<h3>`, `<table>`, `<blockquote>`. Akapity krótkie (2–5 zdań). Nie skracaj kosztem treści; unikaj tylko ściany tekstu.

### 4.1 Pojęcie z dymkiem

```html
<span class="pojecie" data-p="superego">superego</span>
```
`data-p` musi istnieć w `meta.pojecia` tej lub innej lekcji tego samego przedmiotu (budowanie sprawdza to i zgłasza błąd). Oznacz pojęcie przy pierwszym użyciu w sekcji, nie przy każdym.

### 4.2 Etykieta źródła

Domyślnie treść jest „z zajęć tego przedmiotu”. Gdy fragment pochodzi skądinąd, dodaj atrybut `data-zrodlo` do bloku (`<p>`, `<aside>`, `<figure>`, `<li>`, `<section>`):

```html
<p data-zrodlo="spoza">Współczesne badania nad wyparciem…</p>
```
Wartości: `wyklad` („z wykładu”), `zajecia` („z zajęć”), `podrecznik` („z podręcznika”), `lektura` („z lektury”), `spoza` („spoza zajęć”). Wiedza spoza materiałów **zawsze** z `spoza`. Liczby przykładowe/ilustracyjne opisz w tekście jako przykładowe.

Przy `podrecznik`, `lektura` i `spoza` dodaj też `data-skad`: wtedy po kliknięciu etykiety widać dokładne źródło (p. 4.16).

### 4.3 Ramki

```html
<aside class="ramka" data-typ="przyklad">
  <p>…</p>
</aside>
```
`data-typ`: `przyklad` (Przykład), `poludzku` (Po ludzku – to samo prostymi słowami), `pamietaj` (Do zapamiętania), `kolokwium` (Na kolokwium – czego wymaga prowadząca/prowadzący, format pytań), `pulapka` (Uwaga, pułapka – typowy błąd na kolokwium), `polacz` (Połącz z… – odwołanie do innej teorii/lekcji), `margines` (Na marginesie – ciekawostka, nieobowiązkowe). Etykietę dodaje strona. Opcjonalnie własny tytuł: `<h3>` na początku ramki.

Zasada dydaktyczna: **najpierw przykład z życia, potem pojęcie.**

### 4.4 Pytanie do przypomnienia (retrieval)

```html
<div class="pytanie" id="q-ego-nieswiadome">
  <p>Dlaczego część ego musi działać nieświadomie?</p>
  <div class="odpowiedz">
    <p>Bo mechanizmy obronne działają tylko wtedy, gdy ich nie zauważamy…</p>
  </div>
</div>
```
- `id` zaczyna się od `q-`, unikalne w lekcji, **niezmienne** (zapisana ocena „Wiem/Prawie/Nie wiem”).
- Strona dodaje: pole na odpowiedź, „Sprawdź”, „Pomiń” z pytaniem „czy na pewno?” i samoocenę.
- 1–2 pytania na sekcję, na końcu sekcji. Pytaj o zrozumienie („dlaczego”, „czym się różni”, „co by przewidział X”), nie tylko o definicję. Odpowiedź pełna, ale zwięzła.
- Opcjonalnie `data-typ="definicja|wyjasnij|porownaj|zastosuj"` (na razie tylko informacyjnie).

**Pytanie musi być jednoznaczne.** Osoba, która zna materiał, ma od razu wiedzieć, o co chodzi i jak długa ma być odpowiedź. Dotyczy to pytań otwartych i zamkniętych:

- Jedno pytanie pyta o jedną rzecz. Gdy potrzebne są dwie, napisz to wprost: „Wymień… i przy każdym podaj…”.
- Napisz, o czyją teorię chodzi i jakim pojęciem się posłużyć („Jak Freud nazywa…?”, „Wyjaśnij to za pomocą pojęcia fiksacji”).
- Podaj, ile elementów ma mieć odpowiedź, jeśli liczba jest ustalona („Wymień trzy…”).
- Pytaj wprost: bez metafor, zagadek, podchwytliwych skrótów i „co tu nie gra?”.
- Sprawdzian: przeczytaj samo pytanie, bez lekcji. Czy da się na nie poprawnie odpowiedzieć czymś zupełnie innym niż wzorcowa odpowiedź? Jeśli tak, doprecyzuj pytanie.
- Odpowiedź wzorcowa odpowiada dokładnie na to, o co pada pytanie, i zaczyna się od sedna.

Gdy poprawiasz samo sformułowanie, `id` zostaje. Nie usuwaj i nie przenoś istniejących `id`: na nich zapisane są oceny.

### 4.5 Tabela porównawcza z zasłoniętymi polami

```html
<table class="porownanie" data-tytul="Trzy struktury osobowości">
  <thead><tr><th></th><th>Id</th><th>Ego</th><th>Superego</th></tr></thead>
  <tbody>
    <tr><th>Zasada</th><td class="ukryj">przyjemności</td><td class="ukryj">rzeczywistości</td><td class="ukryj">moralności / ideału</td></tr>
  </tbody>
</table>
```
Komórki `class="ukryj"` są zasłonięte, odsłania się je kliknięciem; strona dodaje „Odsłoń wszystko”. Nagłówki wierszy jako `<th>`. Tabela bez `ukryj` to zwykła tabela.

### 4.6 Schemat (rysunek SVG)

```html
<figure class="schemat">
  <svg viewBox="0 0 600 300" role="img" aria-label="Opis schematu dla czytnika ekranu">
    <rect class="s-pole" …/> <path class="s-linia" …/> <text class="s-tekst" …>ego</text>
  </svg>
  <figcaption>Podpis: co pokazuje schemat i jak go czytać.</figcaption>
</figure>
```
- Rysunek ma **nieść treść** (relacje, kolejność, porównanie), a nie ozdabiać.
- **Kolory tylko przez klasy** (wtedy działają motywy i tryb ciemny):
  `s-tlo` (tło karty), `s-pole` (miękkie wypełnienie), `s-pole2` (mocniejsze wypełnienie), `s-akcent` (kolor akcentu), `s-linia` (linie/kontury), `s-linia-cienka`, `s-przerywana`, `s-tekst` (tekst), `s-tekst-mute` (szary tekst), `s-tekst-akcent`, `s-woda` (niebieskawe tło, np. „pod powierzchnią”).
  Dla tekstu: `font-size` w atrybucie jest OK; krój ustawia strona.
- Bez gradientów, cieni, emoji, clipartu i „świecących” efektów. Płaskie, spokojne kształty, zaokrąglone rogi `rx="10"`.
- Szerokość: rysunek skaluje się do kolumny (~700 px na komputerze, ~330 px na telefonie). **Tekst w SVG: `font-size` co najmniej 14 przy viewBox szerokości do 640** (proporcjonalnie więcej przy szerszym viewBox), inaczej na telefonie jest nieczytelny. Lepiej mniej słów na rysunku i opis w `figcaption`.
- Strzałki: klasa `s-strzalka` na `<path>`/`<line>` – grot (`marker id="grot"`) dodaje strona. Nie definiuj własnego `id="grot"`.

### 4.7 Klikany schemat (eksplorator)

Schemat, w którym kliknięcie elementu pokazuje jego opis obok:

```html
<div class="eksplorator">
  <figure class="schemat">
    <svg viewBox="0 0 520 370" role="img" aria-label="…">
      <path class="s-pole" data-pokaz="id" d="…"/>
      <path class="s-pole2" data-pokaz="ego" d="…"/>
    </svg>
  </figure>
  <div class="eksp-info" data-klucz="start"><p>Kliknij część schematu.</p></div>
  <div class="eksp-info" data-klucz="id" data-etykieta="id"><h3>Id (ono)</h3><p>…</p></div>
  <div class="eksp-info" data-klucz="ego" data-etykieta="ego"><h3>Ego (ja)</h3><p>…</p></div>
</div>
```
Strona robi z tego: klikane obszary, przyciski-etykiety pod rysunkiem (z `data-etykieta`, kolejność jak w pliku) i panel opisu. Działa też klawiaturą.

### 4.8 Oś czasu

```html
<ol class="os-czasu">
  <li><b>1895</b> Studia nad histerią (z Breuerem).</li>
  <li><b>1900</b> Objaśnianie marzeń sennych.</li>
</ol>
```

### 4.9 Linki wewnątrz lekcji

`<a href="#id-sekcji">nazwa sekcji</a>` – zwykłe kotwice działają (np. w ramce „Na kolokwium” jako mapa zagadnień). Link do innej lekcji tego przedmiotu: `<a href="slug-innej-lekcji.html#id-sekcji">`.

### 4.10 Cytat

`<blockquote><p>…</p><cite>Autor, rok</cite></blockquote>` – tylko krótkie cytaty, zawsze z autorem.

### 4.11 Własna interakcja (suwaki, gry, symulacje)

Gdy żaden element powyżej nie wystarcza, możesz dopisać **na końcu pliku** jeden `<script>` z własną logiką:

```html
<div class="interakcja" id="i-zasada-przyjemnosci">
  <!-- własny HTML: <input type="range">, <button class="btn">, <button class="btn drugi"> -->
</div>
<script>
(() => {
  const el = document.getElementById('i-zasada-przyjemnosci');
  // tylko wewnątrz el; bez fetch, bez localStorage, bez zewnętrznych bibliotek
})();
</script>
```
Zasady: IIFE, tylko elementy wewnątrz swojego kontenera, kolory przez zmienne CSS (`var(--akcent)`, `var(--wyroznienie)`, `var(--tekst)`, `var(--mute)`, `var(--pole)`, `var(--karta)`), przyciski klasami `btn` / `btn drugi` / `chip`, animacje wyłączone przy `prefers-reduced-motion`. Musi działać myszą, dotykiem i klawiaturą, na ekranie 360 px.

### 4.12 Podstawa spoza wymagań (`data-zakres="podstawa"`)

Gdy coś nie jest na liście zagadnień prowadzącej, ale bez tego nie da się zrozumieć tematu, oznacz to atrybutem `data-zakres="podstawa"`. Wolno go dać na `<section>`, `<p>`, `<li>`, `<aside>` i `<figure>`. Innych wartości nie ma.

```html
<section id="popedy" data-tytul="Energia i popędy" data-zakres="podstawa"> … </section>
<p data-zakres="podstawa">…</p>
```

Strona sama dodaje plakietkę „podstawa, poza wymaganiami”: pod tytułem sekcji (plus beżowy pasek z lewej) albo na początku akapitu. W spisie treści sekcja dostaje dopisek, a w „Sprawdź się” pytania z takich sekcji mają plakietkę i da się je wyłączyć filtrem „Tylko wymagania z listy zagadnień”. Nie dopisuj więc „(podstawa)” w `data-tytul` ani w tekście, bo wyjdzie podwójnie.

### 4.13 Widma: czego jeszcze nie ma na stronie

Widmo to wygaszona pozycja, która mówi „to jest w wymaganiach, ale jeszcze tego nie opracowano”. Nie liczy się do postępu, nie ma przycisków i nie trafia do „Sprawdź się”. Są dwa rodzaje.

**a) Brakująca lekcja: plik `tresci/<przedmiot>/plan.json`.** To lista wszystkich lekcji z zakresu, w kolejności z zagadnień:

```json
{"lekcje": [
  {"slug": "freud", "tytul": "Zygmunt Freud"},
  {"slug": "jung", "tytul": "Carl Gustav Jung", "stan": "w-przygotowaniu"},
  {"slug": "xyz", "tytul": "Przykładowy temat", "stan": "brak-materialow", "opis": "Brakuje notatek z zajęć."}
]}
```

- `slug` musi być taki sam, jak w nazwie pliku lekcji (`02-jung.html` → `jung`). Gdy plik lekcji się pojawi, widmo samo znika. Niczego nie trzeba usuwać z planu.
- `stan`: `w-przygotowaniu` (domyślnie; materiały są, lekcja powstaje) albo `brak-materialow` (na razie nie da się jej napisać).
- `opis` jest opcjonalny: jedno krótkie zdanie, które zrozumie osoba spoza projektu. Bez nazwisk i nazw plików.

**b) Brakujące zagadnienie wewnątrz lekcji: sekcja z `data-widmo`.** Gdy cała lekcja jest gotowa, ale jeden punkt z listy wymagań nie ma wystarczających źródeł:

```html
<section id="test-cytryny" data-tytul="Test cytryny" data-widmo="brak-materialow">
  <p>To zagadnienie jest na liście wymagań, ale w materiałach z zajęć jest tylko wzmianka. Sekcja powstanie, gdy pojawi się pewne źródło.</p>
</section>
```

- `data-widmo` przyjmuje te same dwie wartości, co `stan`.
- W środku tylko 1–2 akapity `<p>`: czego brakuje. Bez pytań, tabel, schematów i pojęć (walidator to odrzuci).
- Sekcja stoi tam, gdzie docelowo ma być. Nie dostaje numeru i nie zmienia numeracji pozostałych. Ściąga nie może być widmem.
- Gdy materiał się znajdzie, usuń `data-widmo` i napisz treść. `id` zostaw bez zmian.
- Jeśli część zagadnienia da się pewnie opisać, napisz zwykłą sekcję z tym, co jest, a o reszcie dodaj jedno zdanie. Widmo jest dla punktów, o których nie da się napisać nic pewnego.

### 4.14 Pytania a „Powtórka na dziś”

Ocenione pytania z lekcji wracają potem na stronie „Powtórka na dziś”, a wszystkie są też w „Sprawdź się”. W obu miejscach pytanie jest **samo, bez tekstu lekcji i wymieszane z pytaniami z innych lekcji**. Dlatego:

- Pytanie ma być zrozumiałe bez kontekstu. Napisz, o czyją teorię chodzi („U Junga: czym różni się…?”), i unikaj zwrotów typu „w przykładzie powyżej”, „zanim przeczytasz dalej”, „te trzy”.
- Jeśli pytanie ma sens tylko w lekcji (na przykład rozgrzewka przed tekstem albo pytanie do rysunku obok), dodaj `data-powtorka="nie"`: `<div class="pytanie" id="q-…" data-powtorka="nie">`. Zostanie w lekcji, ale nie trafi do powtórek ani do „Sprawdź się”.

### 4.15 Pytania zamknięte (`zamkniete`)

Na końcu sekcji, po pytaniu otwartym, może stać blok pytań zamkniętych. Na stronie jest to zwinięty pasek „Pytania zamknięte” z liczbą pytań, więc sekcja się nie wydłuża. Po rozwinięciu pytania pokazują się po jednym. Po wyborze odpowiedzi od razu widać, czy jest dobra, i dlaczego.

```html
<div class="zamkniete">
  <div class="zamk" id="z-zasada-ego">
    <p>Według jakiej zasady działa ego w teorii Freuda?</p>
    <ul>
      <li data-dlaczego="Według zasady przyjemności działa id, które szuka natychmiastowej ulgi.">według zasady przyjemności</li>
      <li class="dobra">według zasady rzeczywistości</li>
      <li data-dlaczego="Dążeniem do ideału i oceną moralną zajmuje się superego.">według zasady moralności</li>
    </ul>
    <div class="wyjasnienie"><p>Ego odracza zaspokojenie popędu, aż znajdzie się właściwy obiekt.</p></div>
  </div>
  <div class="zamk" id="z-…"> … </div>
</div>
```

Budowa (walidator to sprawdza):

- Jeden blok `zamkniete` na sekcję, bezpośrednio w `<section>`, jako jej ostatni element. W bloku 2–5 pytań. Nie w ściądze i nie w widmie. Sekcja, w której nie ma o co sensownie zapytać, może nie mieć bloku.
- `id` pytania zaczyna się od `z-`, jest unikalne w lekcji i **niezmienne po publikacji**.
- Treść pytania: jeden albo dwa `<p>`, ostatni kończy się znakiem zapytania. Opis sytuacji z życia daj w pierwszym `<p>`, pytanie w drugim.
- Odpowiedzi: `<ul>` z 3 albo 4 `<li>`. Dokładnie jedna ma `class="dobra"`.
- Każda zła odpowiedź ma `data-dlaczego`: jedno zdanie, czemu jest zła, najlepiej z tym, czego naprawdę dotyczy. To zwykły tekst bez znaczników. Cudzysłów wewnątrz: „ ”.
- `wyjasnienie`: 1–2 zdania, czemu dobra odpowiedź jest dobra. Widać je po każdym wyborze, więc nie zaczynaj od „Dobrze!” ani „Niestety”.
- W środku tylko `<p>`, `<ul>`, `<li>`, `<strong>`, `<em>`, `<sub>`, `<sup>`. Bez dymków `pojecie`, bo zdradzają odpowiedź, i bez `data-zrodlo`.
- Strona miesza kolejność odpowiedzi przy każdym podejściu. Nie pisz więc „wszystkie powyższe”, „żadna z powyższych”, „A i B” ani liter przed odpowiedziami. Gdy kolejność coś znaczy (np. liczby, wiek), dodaj na `<ul>` atrybut `data-kolejnosc="stala"`.

Jak pisać:

- **Dokładnie jedna odpowiedź jest poprawna**, także dla kogoś, kto wie więcej, niż jest w lekcji. Złe odpowiedzi mają być na pewno fałszywe w świetle źródeł, a nie „trochę mniej trafne”.
- Pytaj o to, czego uczy ta sekcja i co jest w wymaganiach. Bez dopytywania o drobiazgi, których w lekcji nie ma.
- Złe odpowiedzi mają być prawdopodobne: prawdziwe pojęcia z tej samej teorii albo z teorii, z którą łatwo ją pomylić. Bez żartów i odpowiedzi oczywiście absurdalnych.
- Odpowiedzi podobnej długości i budowy. Dobra nie może wyróżniać się tym, że jest najdłuższa albo najostrożniejsza.
- Pytaj twierdząco. „Które NIE…” tylko wtedy, gdy nie da się inaczej, z `<strong>nie</strong>`.
- Co najmniej jedno pytanie w bloku niech sprawdza zastosowanie (krótki przykład z życia: „Który mechanizm to pokazuje?”), a nie samo rozpoznanie nazwy.
- Nie powtarzaj pytania otwartego z tej sekcji i nie zdradzaj jego odpowiedzi.
- Zasady jasnych pytań z p. 4.4 obowiązują też tutaj.

Pytania zamknięte **nie trafiają** do „Powtórki na dziś” ani do „Sprawdź się” i nie liczą się do postępu lekcji: rozpoznanie odpowiedzi na liście jest łatwiejsze niż przypomnienie jej sobie, więc zawyżałoby ocenę. Wyszukiwarka też ich nie pokazuje.

### 4.16 Skąd dokładnie pochodzi fragment (`data-skad`)

Etykieta „z podręcznika”, „z lektury” albo „spoza zajęć” z atrybutem `data-skad` staje się przyciskiem. Po kliknięciu pokazuje dzieło, rozdział i stronę. **Etykieta bez `data-skad` wygląda jak dotąd i nie jest klikalna**, więc źródła można uzupełniać stopniowo.

**1. Dzieło opisz raz, w `meta.zrodla`.** Do zwykłego wpisu (`typ`, `opis`) dodaj:

```json
{"typ": "podrecznik", "opis": "Hall, C. S., Lindzey, G., Campbell, J. B. (2006). Teorie osobowości. PWN, rozdz. 2",
 "id": "hall", "autorzy": "Calvin S. Hall, Gardner Lindzey, John B. Campbell", "tytul": "Teorie osobowości", "rok": 2006, "wydawca": "PWN",
 "pdf": "plik z Teamsa"},
{"typ": "spoza", "opis": "Bandura, A., Mischel, W. (1965). Modification of self-imposed delay of reward…",
 "id": "bandura-mischel-1965", "autorzy": "Albert Bandura, Walter Mischel", "tytul": "Modification of self-imposed delay of reward through exposure to live and symbolic models", "rok": 1965, "wydawca": "Journal of Personality and Social Psychology, 2(5)", "url": "https://doi.org/…"}
```

| pole | wymagane | opis |
|---|---|---|
| `id` | tak | Małe litery bez polskich znaków, cyfry, myślniki. Niepowtarzalne w lekcji. |
| `autorzy`, `tytul`, `rok` | tak | Tak, jak mają się pokazać w okienku. `rok` to rok **tego wydania**, z którego są numery stron (liczba). |
| `wydawca` | nie | Wydawnictwo albo czasopismo z tomem i numerem. |
| `pdf` | gdy podajesz strony PDF | Który to plik, krótko, np. `plik z Teamsa`. Tylko plik, do którego mają dostęp wszyscy z roku. |
| `url` | nie | Tylko pewny, sprawdzony adres `https://`, najlepiej DOI. Bez linków do nielegalnych kopii. Nie masz pewności, to pomiń. |

**2. Przy fragmencie wskaż miejsce:**

```html
<p data-zrodlo="podrecznik" data-skad="hall: rozdz. 2, s. 61–62, pdf 63–64">…</p>
<p data-zrodlo="podrecznik" data-skad="hall: rozdz. 2">…</p>
<p data-zrodlo="spoza" data-skad="bandura-mischel-1965">…</p>
<aside class="ramka" data-typ="pulapka" data-zrodlo="spoza" data-skad="pervin: s. 178; bandura-1993: s. 118">…</aside>
```

- Składnia: `id` albo `id: rozdz. X, s. Y, pdf Z`. Każda z trzech części jest opcjonalna, ale kolejność stała. Kilka źródeł rozdziel średnikiem.
- `s.` to strona **drukowana** (numer na kartce), `pdf` to numer, który pokazuje czytnik PDF. Zakres zapisuj z półpauzą: `61–62`.
- **Numer strony tylko wtedy, gdy fragment naprawdę tam jest** i udało się to sprawdzić w pliku. Bez pewności podaj sam rozdział. Bez rozdziału podaj samo dzieło.
- Źródło ma potwierdzać dokładnie to zdanie, przy którym stoi. Gdy nie wiadomo, skąd pochodzi fragment, zostaw samą etykietę i zgłoś to przy kontroli.
- Przy etykiecie `podrecznik` co najmniej jedno źródło musi mieć `typ: podrecznik`, przy `lektura` typ `lektura`. Przy `spoza` typ jest dowolny.
- `data-skad` stoi zawsze razem z `data-zrodlo`. Nie ma go przy `wyklad` i `zajecia` ani w pytaniach zamkniętych.
- W pytaniach otwartych wolno go użyć, ale okienko działa tylko w lekcji. W „Powtórce na dziś” i „Sprawdź się” widać zwykłą etykietę.

`build.py --sprawdz` pilnuje składni, istnienia `id` i kompletności danych. Zgodność strony z treścią sprawdza kontrola ze źródłami.

### 4.17 Film (`<figure class="film">`)

W lekcji wystarczy jeden pusty znacznik. Tytuł, opis, okładkę i odtwarzacz dokłada generator:

```html
<p>Film pokazuje cały eksperyment po kolei.</p>
<figure class="film" data-film="szczur"></figure>
```

- Filmy są opisane w `tresci/filmy.json`: tytuł, opis, sekunda okładki i sceny. Każda scena ma nazwę, czas końca w sekundach i `tekst`, czyli to, co film w niej mówi. Teksty są w lekcji pod filmem („Treść filmu w tekście”), więc podlegają kontroli tak samo jak lekcja.
- Film leci ciągiem i ma zwykły suwak. Kreski na suwaku to początki scen, a nazwa sceny pokazuje się przy przewijaniu.
- Lekcja ma być zrozumiała także bez włączania filmu.
- Pliki `filmy/<nazwa>.mp4` i `.jpg` wstawia wątek strony. Dopóki ich nie ma, film się nie pokazuje, a generator pisze ostrzeżenie.

## 5. Zasady pisania (obowiązkowe)

1. **Po polsku, neutralnie płciowo.** Bez form „zrobiłeś/zrobiłaś”, „jesteś gotowy”. Pisz bezosobowo albo w 2. os. bez rodzaju: „możesz”, „zauważ”, „warto”, „łatwo pomylić”.
2. **Nic nie może wyglądać na wygenerowane przez AI.** Bez emoji, bez nagłówków-haseł z dwukropkiem w stylu „Kluczowe wnioski:”, bez „Podsumowując”, „Warto zauważyć, że”, „Zanurzmy się”, „fascynujący”, „kluczowy” co drugie zdanie, bez potrójnych wyliczanek dla rytmu, bez myślników-półpauz co zdanie. Ton: spokojny wykładowca, który dobrze tłumaczy.
3. **Dokładność ponad wszystko.** Daty, nazwiska, terminy sprawdzone w źródłach. Gdy źródła się różnią albo coś jest niepewne, napisz to wprost. Wiedza spoza zajęć oznaczona `data-zrodlo="spoza"`.
4. **Własnymi słowami.** Nie przepisuj slajdów ani podręcznika – strona jest publiczna. Krótkie cytaty z autorem są OK.
5. **Bez danych osobowych**: żadnych nazwisk prowadzących, studentów, numerów grup w treści.
6. Przykład przed definicją; jedna myśl na sekcję; schemat obok tekstu, nie zamiast.

## 6. Sprawdzenie przed oddaniem

Walidator (z katalogu repozytorium albo z kopii w `/mnt/project-files/psychologia-panel/`):

```
python3 narzedzia/build.py --sprawdz
```
Zgłasza: brak pól w `meta`, zdublowane `id`, `data-p` bez definicji, zakazane tagi (`<style>`, `<link>`, zewnętrzne `src`, atrybuty `on…`), brak ściągi. Bez `--sprawdz` buduje całą stronę do `docs/`; podgląd: `cd docs && python3 -m http.server 8080` i http://localhost:8080/ .

Na stronę trafiają tylko lekcje, które przeszły kontrolę ze źródłami. Do tego czasu lekcja jest widmem „w przygotowaniu”. Podgląd ze wszystkimi lekcjami: `build.py --wszystko` (na własnej kopii). Jak opublikować lekcję: patrz `PUBLIKACJA.md`.

Przykładowa, kompletna lekcja (wzór wszystkich elementów): `tresci/wzor/01-jak-dziala-pamiec-w-nauce.html`. Na stronie: `p/wzor/jak-dziala-pamiec-w-nauce.html` (link z „Jak się uczyć”).
