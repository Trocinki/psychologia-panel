#!/usr/bin/env python3
"""Buduje stronę psychologia-panel z katalogu tresci/ do katalogu docs/ (GitHub Pages).

Użycie:
  python3 narzedzia/build.py             # zbuduj docs/ (tylko lekcje zatwierdzone w publikacja.json)
  python3 narzedzia/build.py --sprawdz   # tylko sprawdź wszystkie lekcje, nic nie zapisuj
  python3 narzedzia/build.py --wszystko  # podgląd: zbuduj docs/ także z niezatwierdzonymi lekcjami

Tylko biblioteka standardowa Pythona.
"""
import hashlib, html, json, os, re, shutil, sys, datetime
from html.parser import HTMLParser
from palety import paleta

KAT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..'))
TRESCI = os.path.join(KAT, 'tresci')
ZASOBY = os.path.join(KAT, 'zasoby')
WYJ = os.path.join(KAT, 'docs')
E = lambda s: html.escape(str(s), quote=True)

ZRODLA_TYPY = {'wyklad': 'wykład', 'zajecia': 'zajęcia', 'podrecznik': 'podręcznik', 'lektura': 'lektura', 'spoza': 'spoza zajęć'}
WIDMA = {'w-przygotowaniu': 'w przygotowaniu', 'brak-materialow': 'brakuje materiałów'}
MIESIACE = ['stycznia', 'lutego', 'marca', 'kwietnia', 'maja', 'czerwca', 'lipca', 'sierpnia', 'września', 'października', 'listopada', 'grudnia']

# ikonki przedmiotów (viewBox 0 0 64 48, kreska w kolorze przedmiotu)
IKONY_PRZEDMIOTOW = {
    'osobowosc': '<circle cx="24" cy="24" r="16"/><circle cx="40" cy="24" r="16"/>',
    'krzywa': '<path d="M4 42 C18 42 22 6 32 6 S46 42 60 42"/>',
    'krzywa-srednia': '<path d="M4 42 C18 42 22 6 32 6 S46 42 60 42"/><path d="M32 6 V42" stroke-dasharray="3 4"/>',
    'lupa': '<circle cx="26" cy="22" r="13"/><path d="M36 32 L48 44"/><path d="M20 22 h12 M26 16 v12"/>',
    'serce': '<path d="M32 42 C14 30 8 22 8 15 C8 9 13 5 19 5 C25 5 29 9 32 14 C35 9 39 5 45 5 C51 5 56 9 56 15 C56 22 50 30 32 42 Z"/>',
    'puls': '<path d="M2 26 H18 L24 12 L32 40 L38 20 L42 26 H62"/>',
    'kropka': '<circle cx="32" cy="24" r="12"/>',
}

# symbole lekcji (viewBox 0 0 64 48): każdy pokazuje główny schemat lekcji. Bez symbolu lekcja dostaje ikonkę przedmiotu.
SYMBOLE_LEKCJI = {
    'osobowosc-konw/freud': '<path d="M2 18h9M53 18h9"/><path d="M16 18h32M22 18l8-14 7 4 7 10M16 18l-4 10 9 10 12 7 11-6 8-12-4-9"/><path d="M30 4l3 14-5 12 5 15"/>',
    'osobowosc-konw/jung': '<circle cx="32" cy="24" r="20"/><circle cx="32" cy="24" r="12"/><circle cx="32" cy="24" r="4"/>',
    'osobowosc-konw/erikson': '<path d="M4 44v-6h7v-5h7v-5h7v-5h7v-5h7v-5h7v-5h7V8h7"/>',
    'osobowosc-konw/cattell': '<path d="M6 44V30M14 44V18M22 44V26M30 44V8M38 44V22M46 44V34M54 44V14"/>',
    'osobowosc-konw/murray': '<rect x="8" y="5" width="48" height="38" rx="3"/><circle cx="26" cy="19" r="4"/><circle cx="41" cy="22" r="4"/><path d="M18 36c1-7 4-10 8-10s6 3 7 8M33 37c1-6 4-9 8-9s6 3 7 8"/>',
    'osobowosc-konw/eysenck': '<circle cx="32" cy="24" r="18"/><path d="M32 2v44M10 24h44"/>',
    'osobowosc-konw/dollard-miller': '<circle cx="10" cy="24" r="6"/><circle cx="32" cy="24" r="6"/><circle cx="54" cy="24" r="6"/><path d="M17 24h8M39 24h8"/>',
    'osobowosc-konw/bandura': '<path d="M32 10L13 38h38z"/><circle cx="32" cy="9" r="5"/><circle cx="12" cy="39" r="5"/><circle cx="52" cy="39" r="5"/>',
    'osobowosc-konw/skinner': '<path d="M6 42h52M6 42l10-8h6l6-8h7l6-8h6l9-10"/><path d="M19 34l3 4M31 26l3 4M44 18l3 4"/>',
    # słaba i silna reakcja na to samo
    'pri-konw/temperament-u-dzieci': '<path d="M4 12q4.700-5 9.300 0t9.300 0 9.300 0 9.300 0 9.300 0 9.300 0"/><path d="M4 33C8 14 12 14 16 33S24 52 28 33 36 14 40 33 48 52 52 33 58 17 60 24"/>',
    # regulacja stymulacji: wskaźnik ze skalą
    'pri-konw/temperament-u-doroslych': '<path d="M8 40a24 24 0 0 1 48 0"/><path d="M32 40L43 24M14 25l4 3M32 16v5M50 25l-4 3"/><circle cx="32" cy="40" r="3"/>',
    # rozkład wyników z zaznaczonym środkiem
    'pri-konw/inteligencja': '<path d="M4 40C18 40 22 8 32 8S46 40 60 40"/><path d="M4 44h56M32 14v26M22 32v8M42 32v8"/>',
    'pri-konw/inteligencja-emocjonalna-i-spoleczna': '<path d="M10 6h24a6 6 0 0 1 6 6v8a6 6 0 0 1-6 6H20l-8 7v-7h-2a6 6 0 0 1-6-6v-8a6 6 0 0 1 6-6z"/><path d="M46 16h8a6 6 0 0 1 6 6v8a6 6 0 0 1-6 6h-2v7l-8-7H34a6 6 0 0 1-5-3"/>',
    # pięć i sześć czynników
    'pri-konw/osobowosc': '<path d="M32 2l19.100 11v22L32 46 12.900 35V13z"/><path d="M32 13l10.500 7.600-4 12.300h-13l-4-12.300z"/>',
    # wymagania i zasoby na wadze
    'pri-konw/stres': '<path d="M32 8v34M22 42h20M12 18l40-8"/><path d="M4 32a8 6 0 0 0 16 0zM12 18L5 32M12 18l7 14M44 24a8 6 0 0 0 16 0zM52 10l-7 14M52 10l7 14"/>',
    'wzor/jak-dziala-pamiec-w-nauce': '<path d="M6 4v38h54"/><path d="M8 8c4 14 7 18 12 21V8c6 12 11 15 18 17V8c7 6 13 8 22 9"/>',
}

def ik(d, klasa='ik'): return f'<svg class="{klasa}" viewBox="0 0 24 24" aria-hidden="true">{d}</svg>'
IK = {
    'paleta': '<path d="M12 3.500a8.500 8.500 0 1 0 0 17c1.300 0 1.900-.8 1.900-1.700 0-1.200-.9-1.500-.9-2.500 0-.9.700-1.500 1.700-1.500h1.900a3.900 3.900 0 0 0 3.900-3.900C20.500 6.600 16.700 3.500 12 3.500z"/><path d="M7.700 12h.01M9.300 8.200h.01M13.300 7.200h.01M16.700 9.600h.01" stroke-width="2.600"/>',
    'krzyzyk': '<path d="M7 7l10 10M17 7L7 17"/>',
    'powtorka': '<path d="M19 12a7 7 0 1 1-2.200-5.100M19 4v4h-4"/>',
    'pytanie': '<path d="M8.500 9a3.500 3.500 0 1 1 5 3.200c-1 .5-1.500 1.100-1.500 2.300M12 18h.01"/>',
    'ksiazka': '<path d="M5 4h11a3 3 0 0 1 3 3v13H8a3 3 0 0 1-3-3zM5 17a3 3 0 0 1 3-3h11"/>',
    'kalendarz': '<path d="M4 7h16v13H4zM4 11h16M8 4v5M16 4v5"/>',
    'flaga': '<path d="M7 4h10v16l-5-4-5 4z"/>',
    'skupienie': '<path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/>',
    'spis': '<path d="M9 6h11M9 12h11M9 18h11M4 6h.01M4 12h.01M4 18h.01"/>',
    'ok': '<path d="M5 12.500l4.500 4.500L19 7.500"/>',
    'lupa': '<circle cx="11" cy="11" r="6"/><path d="M16 16l4 4"/>',
    'telefon': '<path d="M7 3h10v18H7zM11 18h2"/>',
    'plik': '<path d="M6 3h8l4 4v14H6zM14 3v4h4"/>',
    'tabela': '<path d="M4 5h16v14H4zM4 10h16M10 5v14"/>',
    'widmo': '<path d="M5 5h14v14H5z" stroke-dasharray="3 3.200"/>',
    'etykieta': '<path d="M4 4h8l8 8-8 8-8-8zM8 8h.01"/>',
    'zamkniete': '<circle cx="6" cy="7" r="2.200"/><path d="M12 7h8M12 17h8M3.500 17l2 2 3.500-4"/>',
    'osoba': '<circle cx="12" cy="8" r="3.500"/><path d="M5 20c.6-4 3.400-6 7-6s6.400 2 7 6"/>',
    'dymek': '<path d="M5 5h14v10h-8l-4 4v-4H5z"/>',
    'zarowka': '<path d="M9 18h6M10 21h4M12 3a6 6 0 0 0-3.600 10.800c.7.5 1.100 1.300 1.100 2.100v.1h5v-.1c0-.8.4-1.600 1.100-2.100A6 6 0 0 0 12 3z"/>',
    'lista': '<path d="M6 3h12v18H6zM9 8h6M9 12h6M9 16h3"/>',
    'uwaga': '<path d="M12 4l9 16H3zM12 10v4M12 17h.01"/>',
    'ogniwo': '<path d="M10 14a4 4 0 0 0 5.700 0l3-3a4 4 0 0 0-5.700-5.700l-1 1M14 10a4 4 0 0 0-5.700 0l-3 3a4 4 0 0 0 5.700 5.700l1-1"/>',
    'olowek': '<path d="M5 19l1-4L16 5l3 3L9 18zM14 7l3 3"/>',
}
RAMKI_ETYKIETY = {'przyklad': ('Przykład', 'osoba'), 'poludzku': ('Po ludzku', 'dymek'), 'pamietaj': ('Do zapamiętania', 'zarowka'), 'kolokwium': ('Na kolokwium', 'lista'),
                  'pulapka': ('Uwaga, pułapka', 'uwaga'), 'polacz': ('Połącz z…', 'ogniwo'), 'margines': ('Na marginesie', 'olowek')}

def etykiety_ramek(t):
    """Wstawia na początku każdej ramki jej typ z ikonką."""
    def zamien(m):
        nazwa, ikona = RAMKI_ETYKIETY[m.group(2)]
        return f'{m.group(1)}<p class="etk">{ik(IK[ikona])}{nazwa}</p>'
    return re.sub(r'(<aside\b(?=[^>]*\bclass="[^"]*\bramka\b)[^>]*\bdata-typ="(' + '|'.join(RAMKI_ETYKIETY) + r')"[^>]*>)', zamien, t)

def data_pl(s, rok=True):
    d = datetime.date.fromisoformat(s)
    return f"{d.day} {MIESIACE[d.month - 1]}" + (f" {d.year}" if rok else '')

def data_krotka(s):
    d = datetime.date.fromisoformat(s)
    return f"{d.day:02d}.{d.month:02d}"

def pl_liczba(n, f1, f2, f5):
    if n == 1: return f1
    if 2 <= n % 10 <= 4 and not 12 <= n % 100 <= 14: return f2
    return f5

MOT = [('morela', 'Morela', 'Ciepły, domyślny'), ('piwonia', 'Piwonia', 'Pudrowy róż'), ('sliwka', 'Śliwka', 'Głębszy fiolet'),
       ('lawenda', 'Lawenda', 'Jasny fiolet'), ('zatoka', 'Zatoka', 'Szary błękit'), ('swiateczny', 'Świąteczny', 'Na grudzień')]

def kolka_motywow(podpisy):
    """Kółka w prawdziwych kolorach motywów (klasy .probka-… liczy palety.py)."""
    return ''.join(f'<button type="button" data-motyw-wybor="{k}" aria-pressed="false"{"" if podpisy else f" aria-label=\"{n}\" title=\"{n}\""}><i class="kolko probka-{k}" aria-hidden="true"></i>{f"<span>{n}</span>" if podpisy else ""}</button>' for k, n, _ in MOT)

# ---------------------------------------------------------------- dokładne źródła (LESSON_FORMAT.md, p. 4.16)
NUMERY = r'\d+(?:–\d+)?'
SKAD = re.compile(rf'^([a-z0-9]+(?:-[a-z0-9]+)*)(?::\s*(?=\S)(?:(rozdz\. [^,;]+?)(?:,\s*(?=\S)|$))?(?:s\. ({NUMERY})(?:,\s*(?=\S)|$))?(?:pdf ({NUMERY}))?)?$')

def dziela_z_meta(meta):
    """Dzieła z meta.zrodla, do których mogą odsyłać etykiety, oraz problemy z ich opisem."""
    dziela, problemy = {}, []
    for z in meta.get('zrodla', []):
        if 'id' not in z:
            if any(k in z for k in ('autorzy', 'pdf', 'url')): problemy.append(f'meta.zrodla: wpis „{z.get("opis", "")[:40]}” ma dane dzieła, ale nie ma „id”')
            continue
        i = z['id']
        if not re.fullmatch(r'[a-z0-9]+(-[a-z0-9]+)*', str(i)): problemy.append(f'meta.zrodla: id {i!r} – tylko małe litery bez polskich znaków, cyfry i myślniki')
        if i in dziela: problemy.append(f'meta.zrodla: powtórzone id „{i}”')
        for pole in ('autorzy', 'tytul', 'rok'):
            if not z.get(pole): problemy.append(f'meta.zrodla „{i}”: brak pola „{pole}”')
        if z.get('rok') and not (isinstance(z['rok'], int) and 1800 < z['rok'] < 2100): problemy.append(f'meta.zrodla „{i}”: rok ma być liczbą, np. 2006')
        if 'url' in z and not re.fullmatch(r'https://[^\s"<>]+', str(z['url'])): problemy.append(f'meta.zrodla „{i}”: url ma być pełnym adresem https://')
        dziela[i] = z
    return dziela, problemy

def rozbierz_skad(wartosc, rodzaj, dziela):
    """„hall: rozdz. 2, s. 61–62, pdf 63” → lista źródeł do okienka i lista problemów."""
    wynik, problemy = {}, []
    for czesc in (c.strip() for c in wartosc.split(';')):
        m = SKAD.match(czesc)
        if not m:
            problemy.append(f'data-skad „{czesc}”: ma być „id” albo „id: rozdz. X, s. Y, pdf Z” (zakres z półpauzą, np. 61–62)'); continue
        i, rozdz, s, pdf = m.groups()
        d = dziela.get(i)
        if not d: problemy.append(f'data-skad: nie ma dzieła „{i}” w meta.zrodla'); continue
        for n in (s, pdf):
            if n and '–' in n and int(n.split('–')[0]) >= int(n.split('–')[1]): problemy.append(f'data-skad „{czesc}”: zakres stron {n} jest odwrócony')
        if pdf and not d.get('pdf'): problemy.append(f'data-skad „{czesc}”: podana strona PDF, a dzieło „{i}” nie ma pola „pdf”')
        w = wynik.get(i)
        if not w:  # to samo dzieło z kilkoma miejscami pokazuje się raz
            w = wynik[i] = {'t': d.get('tytul', ''), 'a': ', '.join(str(x) for x in (d.get('autorzy'), d.get('wydawca'), d.get('rok')) if x), 'm': []}
            if d.get('url'): w['u'] = d['url']
        m = {}
        if rozdz or s: m['g'] = ', '.join(x for x in (rozdz, s and f's. {s}') if x)
        if pdf: m['p'] = f'{d.get("pdf", "")}: s. {pdf}'
        if m and m not in w['m']: w['m'].append(m)
    if rodzaj in ('podrecznik', 'lektura') and wynik and not any(dziela[i].get('typ') == rodzaj for i in wynik):
        problemy.append(f'data-skad „{wartosc}”: przy etykiecie „{rodzaj}” co najmniej jedno źródło ma mieć ten typ')
    return list(wynik.values()), problemy

# ---------------------------------------------------------------- analiza lekcji
class Analiza(HTMLParser):
    """Zbiera sekcje, pytania (z pozycjami w tekście), użycia pojęć i problemy."""
    VOID = {'br', 'img', 'hr', 'input', 'meta', 'link', 'source', 'wbr', 'col', 'area', 'path', 'rect', 'circle', 'line', 'ellipse', 'polygon', 'polyline', 'use', 'stop'}

    def __init__(self, tekst):
        super().__init__(convert_charrefs=True)
        self.tekst = tekst
        self.linie = [0]
        for m in re.finditer('\n', tekst): self.linie.append(m.end())
        self.stos = []
        self.sekcje, self.pytania, self.uzycia, self.problemy, self.idy = [], [], [], [], []
        self.filmy = []
        self.skad = []  # (data-skad, data-zrodlo)
        self.slowa = 0
        self.w_skrypcie = False
        self.widmo = None  # id sekcji-widma, w której jest parser

    def poz(self):
        l, c = self.getpos()
        return self.linie[l - 1] + c

    def handle_starttag(self, tag, attrs):
        a = dict(attrs)
        start = self.poz()
        klasy = (a.get('class') or '').split()
        if tag in ('style', 'link', 'iframe', 'object', 'embed', 'base', 'meta', 'html', 'head', 'body'):
            self.problemy.append(f'niedozwolony znacznik <{tag}>')
        if tag == 'script':
            self.w_skrypcie = True
            if a.get('src'): self.problemy.append('<script src> – zewnętrzne skrypty są niedozwolone')
        if tag in ('img', 'source', 'video', 'audio') and re.match(r'(https?:)?//', a.get('src') or ''):
            self.problemy.append(f'<{tag}> z zewnętrznym adresem – pliki muszą być lokalne')
        if a.get('id'): self.idy.append(a['id'])
        if tag == 'section' and a.get('id') and not any(s[0] == 'section' for s in self.stos):
            self.sekcje.append({'id': a['id'], 'tytul': a.get('data-tytul') or '', 'sciaga': 'sciaga' in klasy, 'podstawa': a.get('data-zakres') == 'podstawa', 'widmo': a.get('data-widmo')})
            if not a.get('data-tytul'): self.problemy.append(f'sekcja #{a["id"]} bez data-tytul')
            if 'data-widmo' in a:
                self.widmo = a['id']
                if a['data-widmo'] not in WIDMA: self.problemy.append(f'sekcja #{a["id"]}: nieznane data-widmo={a["data-widmo"]!r} (dozwolone: {", ".join(WIDMA)})')
                if 'sciaga' in klasy: self.problemy.append(f'sekcja #{a["id"]}: ściąga nie może być widmem')
        elif self.widmo and tag not in ('p', 'b', 'strong', 'em', 'i', 'a', 'br'):
            self.problemy.append(f'widmo #{self.widmo}: w środku mogą być tylko akapity <p>, jest <{tag}>')
        elif 'data-widmo' in a:
            self.problemy.append(f'data-widmo tylko na <section> najwyższego poziomu, jest na <{tag}>')
        if 'pytanie' in klasy and tag == 'div':
            if a.get('data-powtorka') not in (None, 'nie'): self.problemy.append(f'pytanie {a.get("id")}: data-powtorka może mieć tylko wartość „nie”')
            self.pytania.append({'id': a.get('id') or '', 'tylko_w_lekcji': a.get('data-powtorka') == 'nie', 'start': start, 'odp': None, 'koniec': None, 'glebokosc': len(self.stos),
                                 'podstawa': a.get('data-zakres') == 'podstawa' or any(x[3] for x in self.stos)})
            if not (a.get('id') or '').startswith('q-'): self.problemy.append(f'pytanie bez id zaczynającego się od „q-” ({a.get("id")!r})')
        if 'odpowiedz' in klasy and self.pytania and self.pytania[-1]['koniec'] is None:
            self.pytania[-1]['odp'] = [start, None, len(self.stos)]
        if 'pojecie' in klasy:
            if not a.get('data-p'): self.problemy.append('span.pojecie bez data-p')
            else: self.uzycia.append(a['data-p'])
        if 'film' in klasy:
            if tag != 'figure' or not a.get('data-film'): self.problemy.append('film wstawia się jako <figure class="film" data-film="id z filmy.json"></figure>')
            else: self.filmy.append(a['data-film'])
        if tag == 'aside' and 'ramka' in klasy and a.get('data-typ') not in RAMKI_ETYKIETY:
            self.problemy.append(f'ramka z nieznanym data-typ={a.get("data-typ")!r}')
        if a.get('data-zakres') and a['data-zakres'] != 'podstawa':
            self.problemy.append(f'nieznane data-zakres={a["data-zakres"]!r} (dozwolone: podstawa)')
        if a.get('data-zrodlo') and a['data-zrodlo'] not in ZRODLA_TYPY:
            self.problemy.append(f'nieznane data-zrodlo={a["data-zrodlo"]!r}')
        if 'data-skad' in a:
            if a.get('data-zrodlo') not in ('podrecznik', 'lektura', 'spoza'): self.problemy.append(f'data-skad „{a["data-skad"]}”: tylko razem z data-zrodlo podrecznik, lektura albo spoza')
            elif 'zamk' in klasy or any('zamkniete' in x[1] for x in self.stos): self.problemy.append('bez data-skad w pytaniach zamkniętych')
            else: self.skad.append((a['data-skad'] or '', a['data-zrodlo']))
        for k, v in a.items():
            if k.startswith('on'): self.problemy.append(f'atrybut {k} – zdarzenia tylko w <script> na końcu pliku')
        if tag not in self.VOID and not self.get_starttag_text().rstrip().endswith('/>'):
            self.stos.append((tag, klasy, start, a.get('data-zakres') == 'podstawa'))

    def handle_endtag(self, tag):
        if tag == 'script': self.w_skrypcie = False
        if tag in self.VOID: return
        while self.stos:
            t, kl, st, _ = self.stos.pop()
            if t == tag: break
        else:
            return
        if tag == 'section' and not any(x[0] == 'section' for x in self.stos): self.widmo = None
        koniec = self.poz() + len(f'</{tag}>')
        if self.pytania:
            q = self.pytania[-1]
            if q['odp'] and q['odp'][1] is None and len(self.stos) == q['odp'][2]:
                q['odp'][1] = koniec
            elif q['koniec'] is None and len(self.stos) == q['glebokosc'] and 'pytanie' in kl:
                q['koniec'] = koniec

    def handle_data(self, d):
        if not self.w_skrypcie and not any('zamkniete' in x[1] for x in self.stos):
            self.slowa += len(re.findall(r'\w+', d))


class Zamkniete(HTMLParser):
    """Bloki pytań zamkniętych (LESSON_FORMAT.md, p. 4.15): dane pytań, położenie bloków w tekście, problemy i uwagi dla autora."""
    DOZWOLONE = {'p', 'ul', 'li', 'strong', 'em', 'sub', 'sup'}
    ZALEZNE = re.compile(r'(wszystkie|żadn[ae]|obie|obydwie)\b.*\b(powyższ|wymienion|odpowied)|^(żadn[ae] z|wszystkie z)\b|^[a-d]\)|^[a-d] i [a-d]$', re.I)

    def __init__(self, tekst):
        super().__init__(convert_charrefs=True)
        self.tekst, self.linie = tekst, [0]
        for m in re.finditer('\n', tekst): self.linie.append(m.end())
        self.stos, self.bloki, self.problemy, self.uwagi = [], [], [], []
        self.sekcja, self.wskrypcie = None, False  # sekcja = [id, czy może mieć blok, ile bloków, czy po bloku coś jeszcze jest]
        self.blok = self.pyt = self.odp = None
        self.feed(tekst); self.close()
        if self.blok: self.problemy.append(f'pytania zamknięte w sekcji #{self.sekcja and self.sekcja[0]}: niedomknięty znacznik')

    def poz(self):
        l, c = self.getpos()
        return self.linie[l - 1] + c

    def gdzie(self): return f'pytanie zamknięte {self.pyt["id"]}' if self.pyt else f'pytania zamknięte w sekcji #{self.sekcja[0] if self.sekcja else "?"}'
    def blad(self, t): self.problemy.append(f'{self.gdzie()}: {t}')

    def handle_starttag(self, tag, attrs):
        a = dict(attrs); klasy = (a.get('class') or '').split(); start = self.poz()
        if tag == 'script': self.wskrypcie = True
        if tag in Analiza.VOID or self.get_starttag_text().rstrip().endswith('/>'):
            if self.blok: self.blad(f'niedozwolony znacznik <{tag}>')
            return
        if tag == 'section' and not any(t == 'section' for t, _ in self.stos):
            self.sekcja = [a.get('id'), 'sciaga' not in klasy and 'data-widmo' not in a, 0]
        elif self.sekcja and self.sekcja[2] and not self.blok and 'zamkniete' not in klasy:
            self.blad('blok ma być ostatnim elementem sekcji'); self.sekcja[2] = 0
        rola = ''
        if 'zamkniete' in klasy:
            rola = 'blok'
            if self.blok: self.blad('blok w bloku')
            elif not self.sekcja or not self.stos or self.stos[-1][0] != 'section': self.blad('blok ma stać bezpośrednio w <section>')
            elif not self.sekcja[1]: self.blad('ściąga i widmo nie mogą mieć pytań zamkniętych')
            elif self.sekcja[2]: self.blad('w sekcji może być tylko jeden blok')
            if self.sekcja: self.sekcja[2] += 1
            self.blok = {'start': start, 'sekcja': self.sekcja[0] if self.sekcja else '', 'pytania': []}
        elif 'zamk' in klasy:
            rola = 'pyt'
            if not self.blok: self.blad(f'<div class="zamk"> ({a.get("id")}) poza blokiem <div class="zamkniete">')
            self.pyt = {'id': a.get('id') or '', 'tresc': '', 'odp': [], 'wyj': '', 'stala': False}
            if not self.pyt['id'].startswith('z-'): self.blad('id ma zaczynać się od „z-”')
        elif self.blok and not self.pyt: self.blad(f'poza pytaniami jest <{tag}>')
        elif self.pyt:
            if 'wyjasnienie' in klasy: rola = 'wyj'
            elif tag not in self.DOZWOLONE: self.blad(f'niedozwolony znacznik <{tag}>')
            elif tag == 'ul':
                rola = 'lista'; self.pyt['stala'] = a.get('data-kolejnosc') == 'stala'
                if a.get('data-kolejnosc') not in (None, 'stala'): self.blad('data-kolejnosc może mieć tylko wartość „stala”')
            elif tag == 'li' and self.stos[-1][1] == 'lista':
                rola = 'odp'; self.odp = {'tresc': '', 'dobra': 'dobra' in klasy, 'czemu': (a.get('data-dlaczego') or '').strip()}
            else: self.dopisz(f'<{tag}>')
            if 'data-zrodlo' in a: self.blad('bez data-zrodlo w pytaniach zamkniętych')
        self.stos.append((tag, rola))

    def dopisz(self, t):
        if not self.pyt: return
        if self.odp is not None: self.odp['tresc'] += t
        elif any(r == 'wyj' for _, r in self.stos): self.pyt['wyj'] += t
        elif not any(r == 'lista' for _, r in self.stos): self.pyt['tresc'] += t

    def handle_data(self, d):
        if self.wskrypcie: return
        if self.pyt: self.dopisz(E(d))
        elif d.strip() and self.blok: self.blad(f'tekst poza pytaniami: {d.strip()[:40]!r}')
        elif d.strip() and self.sekcja and self.sekcja[2] and self.stos and self.stos[-1][0] == 'section': self.blad('blok ma być ostatnim elementem sekcji'); self.sekcja[2] = 0

    def handle_endtag(self, tag):
        if tag == 'script': self.wskrypcie = False
        if tag in Analiza.VOID or not any(t == tag for t, _ in self.stos): return
        while True:
            t, rola = self.stos.pop()
            if rola == 'odp': self.odp['tresc'] = self.odp['tresc'].strip(); self.pyt['odp'].append(self.odp); self.odp = None
            elif rola == 'pyt': self.koniec_pytania()
            elif rola == 'blok':
                self.blok['koniec'] = self.poz() + len(f'</{tag}>')
                if not 2 <= len(self.blok['pytania']) <= 5: self.blad(f'pytań jest {len(self.blok["pytania"])}, a ma być od 2 do 5')
                self.bloki.append(self.blok); self.blok = None
            elif not rola and self.pyt and t in self.DOZWOLONE: self.dopisz(f'</{t}>')
            if t == tag: break
        if tag == 'section' and not any(t == 'section' for t, _ in self.stos): self.sekcja = None

    def koniec_pytania(self):
        q = self.pyt; czysty = lambda t: re.sub(r'\s+', ' ', html.unescape(re.sub(r'<[^>]+>', ' ', t))).strip()
        q['tresc'], q['wyj'] = q['tresc'].strip(), q['wyj'].strip()
        if not czysty(q['tresc']).endswith('?'): self.blad('treść ma kończyć się znakiem zapytania')
        if not 3 <= len(q['odp']) <= 4: self.blad(f'odpowiedzi jest {len(q["odp"])}, a mają być 3 albo 4')
        if sum(o['dobra'] for o in q['odp']) != 1: self.blad('dokładnie jedna odpowiedź ma mieć class="dobra"')
        if not czysty(q['wyj']): self.blad('brak <div class="wyjasnienie"> z tekstem')
        teksty = [czysty(o['tresc']) for o in q['odp']]
        if len({t.lower() for t in teksty}) < len(teksty) or not all(teksty): self.blad('puste albo powtórzone odpowiedzi')
        for o, t in zip(q['odp'], teksty):
            if not o['dobra'] and not o['czemu']: self.blad(f'zła odpowiedź „{t}” bez data-dlaczego')
            if o['dobra'] and o['czemu']: self.blad('dobra odpowiedź ma wyjaśnienie w <div class="wyjasnienie">, a nie w data-dlaczego')
            if self.ZALEZNE.search(t): self.blad(f'odpowiedź „{t}” zależy od kolejności, a strona ją miesza')
        dobre, zle = [len(t) for o, t in zip(q['odp'], teksty) if o['dobra']], [len(t) for o, t in zip(q['odp'], teksty) if not o['dobra']]
        if dobre and zle and dobre[0] > 30 and dobre[0] > 1.4 * max(zle): self.uwagi.append(f'{self.gdzie()}: dobra odpowiedź jest wyraźnie najdłuższa, więc łatwo ją zgadnąć')
        if self.blok: self.blok['pytania'].append(q)
        self.pyt = None


def zamkniete_html(tresc, bloki):
    """Zamienia bloki pytań zamkniętych na zwinięte paski. Resztę (jedno pytanie naraz, wynik) robi app.js; bez skryptu widać listę z odpowiedziami."""
    for b in reversed(bloki):
        n = len(b['pytania'])
        pyt = ''.join(f'''<div class="zamk" id="{E(q["id"])}"{' data-stala' if q["stala"] else ""}><div class="pyt">{q["tresc"]}</div><ul>{"".join(f'<li{" data-dobra" if o["dobra"] else f' data-czemu="{E(o["czemu"])}"'}>{o["tresc"]}</li>' for o in q["odp"])}</ul><div class="wyjasnienie">{q["wyj"]}</div></div>''' for q in b['pytania'])
        tresc = (tresc[:b['start']] + f'''<details class="zamkniete"><summary>{ik(IK["zamkniete"])}<span class="zamk-t"><b>Pytania zamknięte</b><span class="maly" data-stan>{n} {pl_liczba(n, "pytanie", "pytania", "pytań")} z wyjaśnieniami</span></span></summary><div class="zamk-w">{pyt}</div></details>'''
                 + tresc[b['koniec']:])
    return tresc


def wczytaj_lekcje(sciezka, pid):
    tekst = open(sciezka, encoding='utf-8').read()
    m = re.search(r'<script\s+type="application/json"\s+id="meta"\s*>(.*?)</script>', tekst, re.S)
    problemy = []
    if not m:
        return None, ['brak bloku <script type="application/json" id="meta">']
    try:
        meta = json.loads(m.group(1))
    except json.JSONDecodeError as e:
        return None, [f'meta to niepoprawny JSON: {e}']
    tresc = (tekst[:m.start()] + tekst[m.end():]).strip()
    for pole in ('tytul', 'krotki', 'opis', 'zaktualizowano', 'zmiany', 'zrodla', 'pojecia'):
        if pole not in meta: problemy.append(f'meta: brak pola „{pole}”')
    try: datetime.date.fromisoformat(meta.get('zaktualizowano', ''))
    except ValueError: problemy.append('meta.zaktualizowano musi mieć postać RRRR-MM-DD')
    for z in meta.get('zrodla', []):
        if z.get('typ') not in ZRODLA_TYPY: problemy.append(f'meta.zrodla: nieznany typ {z.get("typ")!r}')
    an = Analiza(tresc)
    an.feed(tresc); an.close()
    zam = Zamkniete(tresc)
    problemy += an.problemy + zam.problemy
    dziela, pr = dziela_z_meta(meta)
    problemy += pr
    skad = {}
    for wartosc, rodzaj in an.skad:
        w, pr = rozbierz_skad(wartosc, rodzaj, dziela)
        problemy += [x for x in pr if x not in problemy]
        if w: skad[wartosc] = w
    if not an.sekcje: problemy.append('brak sekcji <section id data-tytul>')
    elif an.sekcje[-1]['id'] != 'sciaga' or not an.sekcje[-1]['sciaga']: problemy.append('ostatnia sekcja powinna być ściągą: <section id="sciaga" class="sciaga">')
    dup = {i for i in an.idy if an.idy.count(i) > 1}
    if dup: problemy.append('zdublowane id: ' + ', '.join(sorted(dup)))
    for q in an.pytania:
        if not q['odp'] or q['odp'][1] is None or q['koniec'] is None:
            problemy.append(f'pytanie {q["id"]}: brak <div class="odpowiedz"> albo niedomknięty znacznik')
    plik = os.path.basename(sciezka)
    slug = re.sub(r'^\d+-', '', plik[:-5])
    kolejnosc = int(re.match(r'^(\d+)', plik).group(1)) if re.match(r'^\d+', plik) else 999
    pytania = []
    for q in an.pytania:
        if q['odp'] and q['odp'][1] and q['koniec']:
            caly = tresc[q['start']:q['koniec']]
            otw = re.match(r'<div[^>]*>', caly).group(0)
            wnetrze = caly[len(otw):-len('</div>')]
            o0, o1 = q['odp'][0] - q['start'] - len(otw), q['odp'][1] - q['start'] - len(otw)
            odp = wnetrze[o0:o1]
            odp_w = re.sub(r'^<div[^>]*>', '', odp)[:-len('</div>')]
            pyt = (wnetrze[:o0] + wnetrze[o1:]).strip()
            # poza lekcją (powtórki, „Sprawdź się”) nie ma okienek ze źródłem
            pyt, odp_w = (re.sub(r'\s+data-skad="[^"]*"', '', x) for x in (pyt, odp_w))
            pytania.append({'id': q['id'], 'pyt': pyt, 'odp': odp_w.strip(), 'podstawa': q['podstawa'], 'tylko_w_lekcji': q['tylko_w_lekcji']})
    czas = meta.get('czas') or max(5, int(round((an.slowa / 130 + 1.0 * len(pytania)) / 5.0) * 5))
    return {
        'pid': pid, 'slug': slug, 'kolejnosc': kolejnosc, 'meta': meta, 'tresc': tresc,
        # „sekcje” to tylko prawdziwe sekcje (postęp, numeracja); „spis” zawiera też widma
        # „liczone” = sekcje do przerobienia; ściąga jest dodatkiem i nie wchodzi do postępu
        'sekcje': [x for x in an.sekcje if x['widmo'] is None], 'liczone': [x for x in an.sekcje if x['widmo'] is None and not x['sciaga']], 'spis': an.sekcje, 'pytania': pytania, 'uzycia': an.uzycia, 'filmy': an.filmy, 'czas': czas, 'plik': sciezka,
        'zamkniete': [b for b in zam.bloki if b.get('koniec')], 'uwagi': zam.uwagi, 'skad': skad,
    }, problemy


class Wyciag(HTMLParser):
    """Tekst lekcji do wyszukiwarki, podzielony na bloki. Treść zakrytych pól i odpowiedzi idzie osobno (same słowa, bez zdań),
    żeby dało się po niej znaleźć sekcję, ale wyniki nigdy jej nie pokazały. Ćwiczenia i rysunki są pomijane."""
    BLOKI = {'p', 'li', 'td', 'th', 'h3', 'h4', 'div', 'aside', 'figcaption', 'caption', 'table', 'tr', 'ul', 'ol', 'section', 'dt', 'dd', 'blockquote'}

    def __init__(self, tresc):
        super().__init__(convert_charrefs=True)
        self.sekcje, self.stos, self.tekst = {}, [], ''
        self.sek = None
        self.feed(tresc); self.close(); self.zamknij()

    def tryb(self): return next((x[1] for x in reversed(self.stos) if x[1]), '')

    def zamknij(self):
        """Kończy bieżący blok. Rodzaje: '' zwykły, n nagłówek, q pytanie, k ramka z wymaganiami."""
        t, self.tekst = re.sub(r'\s+', ' ', self.tekst).strip(), ''
        if not t or not self.sek: return
        tr = self.tryb()
        if tr == 'pomin': return
        if tr == 'zakryte': self.sekcje[self.sek]['zakryte'].update(re.findall(r'\w+', t.lower()))
        else: self.sekcje[self.sek]['bloki'].append((tr, t))

    def handle_starttag(self, tag, attrs):
        if tag in Analiza.VOID:
            if tag == 'br': self.tekst += ' '
            return
        a, klasy = dict(attrs), (dict(attrs).get('class') or '').split()
        if tag in self.BLOKI: self.zamknij()
        if tag == 'section' and a.get('id') and not any(x[0] == 'section' for x in self.stos):
            self.sek = a['id'] if 'data-widmo' not in a else None
            if self.sek: self.sekcje[self.sek] = {'bloki': [], 'zakryte': set(), 'pojecia': set()}
        if self.sek and 'pojecie' in klasy and a.get('data-p') and self.tryb() in ('', 'n'): self.sekcje[self.sek]['pojecia'].add(a['data-p'])
        tryb = ('pomin' if tag in ('script', 'style', 'svg', 'button', 'select', 'textarea') or 'interakcja' in klasy or 'zamkniete' in klasy else
                'zakryte' if 'ukryj' in klasy or 'odpowiedz' in klasy else
                'q' if 'pytanie' in klasy else 'k' if a.get('data-typ') == 'kolokwium' else 'n' if tag in ('h3', 'h4', 'caption') else '')
        if self.tryb() in ('pomin', 'zakryte'): tryb = ''  # w środku zakrytego wszystko jest zakryte
        if tryb and tag not in self.BLOKI: self.zapas = self.tekst; self.tekst = ''
        self.stos.append((tag, tryb, tag not in self.BLOKI and bool(tryb)))
        if tag == 'table' and a.get('data-tytul') and self.sek: self.sekcje[self.sek]['bloki'].append(('n', a['data-tytul']))
        if 'eksp-info' in klasy and a.get('data-etykieta'): self.tekst = a['data-etykieta'] + ': '

    def handle_endtag(self, tag):
        if tag in Analiza.VOID or not any(x[0] == tag for x in self.stos): return
        while self.stos:
            t, _, wtret = self.stos[-1]
            if t in self.BLOKI: self.zamknij()
            elif wtret: self.tekst = self.zapas + ' '
            self.stos.pop()
            if t == tag: break
        if tag == 'section' and not any(x[0] == 'section' for x in self.stos): self.sek = None

    def handle_data(self, d): self.tekst += d


NOWOSCI = f'''<aside class="nowosci" id="nowosci" aria-labelledby="nowosci-t" hidden>
<button type="button" class="zamknij" aria-label="Zamknij">{ik('<path d="M6 6l12 12M18 6L6 18"/>')}</button>
<h2 id="nowosci-t">Tu nie tylko się czyta</h2>
<ul>
<li>{ik('<rect x="3" y="5" width="18" height="14" rx="3"/><path d="M10 9l5 3-5 3z"/>')}<span><b>Filmy</b> <em>Nowość</em> tłumaczą trudniejsze rzeczy krok po kroku</span></li>
<li>{ik('<path d="M9 11V5a2 2 0 0 1 4 0v6l4.5 1a2 2 0 0 1 1.5 2.3L18 20h-7l-4-5.5a1.5 1.5 0 0 1 2-2z"/>')}<span><b>Schematy i ćwiczenia</b> do klikania</span></li>
<li>{ik('<circle cx="12" cy="12" r="9"/><path d="M9.5 9.5a2.5 2.5 0 1 1 3.5 2.3c-.7.3-1 .8-1 1.5M12 16.5v.1"/>')}<span><b>Pytania</b> pokażą, co już umiesz</span></li>
<li>{ik('<path d="M5 12a7 7 0 0 1 12-5l2 2M19 4v5h-5M19 12a7 7 0 0 1-12 5l-2-2M5 20v-5h5"/>')}<span><b>Powtórki</b> przypomną Ci trudne pytania, zanim wylecą z głowy</span></li>
</ul>
<button type="button" class="btn">Rozumiem</button>
</aside>
'''


def film_html(k, f):
    """Okładka filmu, przycisk i treść w tekście. Odtwarzanie: film.js. Bez skryptu zostaje obrazek i tekst."""
    t = round(f['sceny'][-1]['koniec'])
    czas = ' '.join(x for x in [f'{t // 60} min' if t >= 60 else '', f'{t % 60} s' if t % 60 else ''] if x)
    n = len(f['sceny'])
    sceny = json.dumps([[s['nazwa'], s['koniec']] for s in f['sceny']], ensure_ascii=False, separators=(',', ':'))
    tekst = ''.join(f'<li><b>{E(s["nazwa"])}</b>{E(s["tekst"])}</li>' for s in f['sceny'] if s.get('tekst'))
    return f'''<figure class="film" data-film="{E(k)}" data-tytul="{E(f["tytul"])}" data-plik="../../filmy/{k}.mp4?v={f["skrot"]}" data-mb="{f["mb"]}" data-sceny="{E(sceny)}">
<button type="button" class="film-start" aria-label="Obejrzyj film: {E(f["tytul"])}"><img src="../../filmy/{k}.jpg" alt="" width="1280" height="720" loading="lazy"><span class="film-graj">{ik('<path d="M8 5l11 7-11 7z"/>')}</span></button>
<figcaption><b>{E(f["tytul"])}</b><p>{E(f["opis"])}</p><p class="film-dane">{czas}, {n} {pl_liczba(n, "scena", "sceny", "scen")}, z dźwiękiem. Po każdej scenie film czeka, aż klikniesz „Dalej”.</p></figcaption>
<p class="film-zapis"><span class="film-zapisany" hidden>Zapisany, działa bez internetu.</span><button type="button" class="film-zapisz" hidden></button></p>
<details><summary>Treść filmu w tekście</summary><ol>{tekst}</ol></details>
</figure>'''


def przetworz_tresc(lek, widma=(), filmy=None):
    """Dodaje nagłówki sekcji (z data-tytul) i numerację.
    widma = adresy lekcji z planu, których jeszcze nie ma: linki do nich prowadzą na stronę przedmiotu, gdzie widać widmo."""
    n = len(lek['liczone'])
    licznik = [0]
    def zamien(m):
        atr = m.group(1)
        idm = re.search(r'\bid="([^"]+)"', atr)
        sek = next((s for s in lek['spis'] if idm and s['id'] == idm.group(1)), None)
        if not sek: return m.group(0)
        if sek['widmo'] is not None:
            return f'<section{atr}>\n<div class="sek-glowa"><h2><span class="nr">{WIDMA.get(sek["widmo"], "")}</span>{E(sek["tytul"])}</h2></div>'
        licznik[0] += not sek['sciaga']
        nr = 'Dodatek' if sek['sciaga'] else f'Sekcja {licznik[0]} z {n}'
        plak = '<span class="plakietka-zakres">podstawa, poza wymaganiami</span>' if sek.get('podstawa') else ''
        return f'<section{atr}>\n<div class="sek-glowa"><h2><span class="nr">{nr}</span>{E(sek["tytul"])}{plak}</h2></div>'
    # tylko sekcje najwyższego poziomu mają id z listy, więc wystarczy zwykłe podstawienie
    t = re.sub(r'<section(\s[^>]*)?>', lambda m: zamien(m) if m.group(1) else m.group(0), etykiety_ramek(zamkniete_html(lek['tresc'], lek['zamkniete'])))
    # plakietka na mniejszych blokach z data-zakres="podstawa"
    t = re.sub(r'(<(p|li|aside|figure)\b[^>]*\bdata-zakres="podstawa"[^>]*>)', r'\1<span class="plakietka-zakres">podstawa, poza wymaganiami</span> ', t)
    # filmy: znacznik z lekcji zamienia się w okładkę; dopóki nie ma pliku, nie pokazuje się nic
    t = re.sub(r'<figure class="film" data-film="([^"]+)">\s*</figure>', lambda m: film_html(m.group(1), filmy[m.group(1)]) if (filmy or {}).get(m.group(1), {}).get('skrot') else '', t)
    # źródło pod etykietą: w tekście zostaje numer, dane idą do lekcja-dane
    nry = {w: i for i, w in enumerate(lek['skad'])}
    t = re.sub(r'\s+data-skad="([^"]*)"', lambda m: f' data-skad="{nry[html.unescape(m.group(1))]}"' if html.unescape(m.group(1)) in nry else '', t)
    if widma: t = re.sub(r'href="(' + '|'.join(map(re.escape, widma)) + r')\.html(#[^"]*)?"', 'href="index.html" title="Ta lekcja jeszcze powstaje"', t)
    return t

# ---------------------------------------------------------------- szablon strony
NAV = [('start', 'index.html', 'Przedmioty', '<path d="M4 5h4v14H4zM10 5h4v14h-4zM16.2 6.2l3.4-.9 3.2 13.2-3.4.9z"/>'),
       ('jak', 'jak-sie-uczyc.html', 'Jak się uczyć', '<path d="M9 18h6M10 21h4M12 3a6 6 0 0 0-3.6 10.8c.7.5 1.1 1.3 1.1 2.1v.1h5v-.1c0-.8.4-1.6 1.1-2.1A6 6 0 0 0 12 3z"/>'),
       ('ustawienia', 'ustawienia.html', 'Ustawienia', '<path d="M4 7h10M18 7h2M4 17h4M12 17h8"/><circle cx="16" cy="7" r="2"/><circle cx="10" cy="17" r="2"/>')]

GLOWA_SKRYPT = """(function(){var h=document.documentElement,s={};try{s=JSON.parse(localStorage.getItem('pp-ustawienia'))||{}}catch(e){}
var m=s.motyw||'morela';h.setAttribute('data-motyw',{kakao:'morela',szalwia:'zatoka'}[m]||m);h.setAttribute('data-rozmiar',s.rozmiar||'m');
var t=s.tryb||'auto';if(t==='ciemny'||(t==='auto'&&window.matchMedia&&matchMedia('(prefers-color-scheme: dark)').matches))h.setAttribute('data-ciemny','');
h.className+=' js';
window.addEventListener('beforeinstallprompt',function(e){e.preventDefault();window.__ppInstalacja=e});
%s})();"""
PRZEKIERUJ = """try{localStorage.setItem('pp-test','1');localStorage.removeItem('pp-test');if(!localStorage.getItem('pp-wprowadzenie')&&location.hash.indexOf('#przenies=')!==0&&!/bot|crawl|spider|lighthouse/i.test(navigator.userAgent)){location.replace('%sjak-sie-uczyc.html?dalej='+encodeURIComponent(location.pathname+location.search+location.hash))}}catch(e){}
"""


class Budowa:
    def __init__(self, wszystko=False):
        """wszystko=True bierze też lekcje, których nie ma w publikacja.json (sprawdzanie, podgląd)."""
        zatw = {} if wszystko else json.load(open(os.path.join(KAT, 'publikacja.json'), encoding='utf-8'))['lekcje']
        self.wstrzymane = []
        self.S = json.load(open(os.path.join(TRESCI, 'strona.json'), encoding='utf-8'))
        self.P = json.load(open(os.path.join(TRESCI, 'przedmioty.json'), encoding='utf-8'))
        plik_filmow = os.path.join(TRESCI, 'filmy.json')
        self.filmy = json.load(open(plik_filmow, encoding='utf-8')) if os.path.exists(plik_filmow) else {}
        for k, f in self.filmy.items():
            mp4 = os.path.join(KAT, 'filmy', k + '.mp4')
            if os.path.exists(mp4) and os.path.exists(mp4[:-4] + '.jpg'):
                with open(mp4, 'rb') as fh: f['skrot'] = hashlib.sha256(fh.read()).hexdigest()[:8]
                f['mb'] = max(1, round(os.path.getsize(mp4) / 1e6))
        self.semestry = {s['id']: s for s in self.P['semestry']}
        self.aktualny = next(s['id'] for s in self.P['semestry'] if s.get('aktualny'))
        self.problemy = {}
        self.pliki = []
        self.przedmioty = []
        for p in self.P['przedmioty']:
            p = dict(p)
            p['lekcje'] = []
            kat = os.path.join(TRESCI, p['id'])
            if os.path.isdir(kat):
                for f in sorted(os.listdir(kat)):
                    if not f.endswith('.html') or f.startswith('_'): continue
                    klucz = f'{p["id"]}/{re.sub(r"^[0-9]+-", "", f[:-5])}'
                    if not wszystko and klucz not in zatw:
                        self.wstrzymane.append(klucz)
                        continue
                    lek, pr = wczytaj_lekcje(os.path.join(kat, f), p['id'])
                    if pr: self.problemy[f'{p["id"]}/{f}'] = pr
                    if lek:
                        p['lekcje'].append(lek)
                        nie = [x for x in lek['filmy'] if x not in self.filmy]
                        if nie: self.problemy.setdefault(f'{p["id"]}/{f}', []).append('nie ma w filmy.json: ' + ', '.join(nie))
                        for x in lek['filmy']:
                            if x in self.filmy and 'skrot' not in self.filmy[x]: print(f'uwaga: {p["id"]}/{f}: film „{x}” jeszcze nie ma pliku filmy/{x}.mp4 i .jpg, na stronie go nie widać')
            p['lekcje'].sort(key=lambda l: (l['kolejnosc'], l['slug']))
            slugi = [l['slug'] for l in p['lekcje']]
            for s in {x for x in slugi if slugi.count(x) > 1}:
                self.problemy.setdefault(p['id'], []).append(f'dwie lekcje z tym samym adresem „{s}”')
            p['plan'] = self.wczytaj_plan(p, kat)
            # słowniczek przedmiotu
            p['pojecia'] = {}
            for l in p['lekcje']:
                for k, v in (l['meta'].get('pojecia') or {}).items():
                    if k in p['pojecia']:
                        self.problemy.setdefault(f'{p["id"]}/{os.path.basename(l["plik"])}', []).append(f'pojęcie „{k}” zdefiniowane już w lekcji {p["pojecia"][k]["lekcja"]}')
                        continue
                    if not v.get('termin') or not v.get('definicja'):
                        self.problemy.setdefault(f'{p["id"]}/{os.path.basename(l["plik"])}', []).append(f'pojęcie „{k}” bez pola termin/definicja')
                    p['pojecia'][k] = dict(v, lekcja=l['slug'], krotki=l['meta'].get('krotki', ''))
            for l in p['lekcje']:
                brak = sorted({u for u in l['uzycia'] if u not in p['pojecia']})
                if brak: self.problemy.setdefault(f'{p["id"]}/{os.path.basename(l["plik"])}', []).append('pojęcia bez definicji w przedmiocie: ' + ', '.join(brak))
            self.przedmioty.append(p)
        nieznane = [d for d in os.listdir(TRESCI) if os.path.isdir(os.path.join(TRESCI, d)) and not d.startswith('_') and d not in {p['id'] for p in self.przedmioty}]
        for d in nieznane: self.problemy.setdefault(d, []).append('katalog nie odpowiada żadnemu przedmiotowi w przedmioty.json')

    def wczytaj_plan(self, p, kat):
        """Lista lekcji w kolejności z plan.json: {'slug', 'tytul', 'lekcja' albo None, 'stan', 'opis'}."""
        gotowe = {l['slug']: l for l in p['lekcje']}
        sciezka = os.path.join(kat, 'plan.json')
        plan, klucz = [], f'{p["id"]}/plan.json'
        if os.path.exists(sciezka):
            try:
                for x in json.load(open(sciezka, encoding='utf-8'))['lekcje']:
                    stan = x.get('stan', 'w-przygotowaniu')
                    if stan not in WIDMA: self.problemy.setdefault(klucz, []).append(f'{x["slug"]}: nieznany stan {stan!r} (dozwolone: {", ".join(WIDMA)})')
                    plan.append({'slug': x['slug'], 'tytul': x['tytul'], 'lekcja': gotowe.pop(x['slug'], None), 'stan': stan, 'opis': x.get('opis', '')})
            except (json.JSONDecodeError, KeyError, TypeError) as e:
                self.problemy.setdefault(klucz, []).append(f'niepoprawny plik: {e!r}')
            for s in gotowe: self.problemy.setdefault(klucz, []).append(f'lekcji „{s}” nie ma w planie')
        return plan + [{'slug': s, 'tytul': l['meta']['tytul'], 'lekcja': l, 'stan': '', 'opis': ''} for s, l in gotowe.items()]

    @staticmethod
    def ile_lekcji(p):
        """„9 lekcji” albo „1 z 9 lekcji”, gdy części jeszcze brakuje."""
        n, w = len(p['lekcje']), len(p['plan'])
        return f'{n} z {w} lekcji' if n < w else f'{n} {pl_liczba(n, "lekcja", "lekcje", "lekcji")}'

    # ------------------------------------------------------------ wspólne
    def indeks(self):
        return {'przedmioty': [{'id': p['id'], 'nazwa': p['nazwa'], 'komplet': len(p['lekcje']) == len(p['plan']), 'lekcje': [
            {'slug': l['slug'], 'krotki': l['meta'].get('krotki', ''), 'url': f'p/{p["id"]}/{l["slug"]}.html',
             'sekcje': [[s['id'], s['tytul']] for s in l['sekcje']]} for l in p['lekcje']]} for p in self.przedmioty]}

    def terminy_dane(self):
        """Przedmioty, z których pytania wracają w powtórkach: bieżący semestr, bez ukrytych."""
        return {p['id']: [t['data'] for t in p.get('terminy', [])] for p in self.przedmioty if p.get('semestr') == self.aktualny and not p.get('ukryty')}

    def pytania_id(self, wszystkie=False):
        return {f'{p["id"]}/{l["slug"]}': [q['id'] for q in l['pytania'] if wszystkie or not q['tylko_w_lekcji']] for p in self.przedmioty for l in p['lekcje']}

    def pytania_dane(self, przedmioty):
        czysc = lambda x: etykiety_ramek(re.sub(r'<span class="pojecie"[^>]*>(.*?)</span>', r'\1', x, flags=re.S))
        return [{'klucz': f'{p["id"]}/{l["slug"]}#{q["id"]}', 'id': q['id'], 'lekcja': l['slug'], 'krotki': l['meta'].get('krotki', ''),
                 'url': f'p/{p["id"]}/{l["slug"]}.html', 'pyt': czysc(q['pyt']), 'odp': czysc(q['odp']), 'podstawa': q.get('podstawa', False)}
                for p in przedmioty for l in p['lekcje'] for q in l['pytania'] if not q['tylko_w_lekcji']]

    def podglad_linku(self, sciezka, tytul, opis):
        """Tytuł, opis i obrazek linku wysłanego w Messengerze i innych komunikatorach. Adresy muszą być pełne.
        Obrazek: zasoby/podglad-linku.png, źródło w narzedzia/podglad-linku.html."""
        adres = self.S['adres']
        with open(os.path.join(ZASOBY, 'podglad-linku.png'), 'rb') as fh: v = hashlib.sha256(fh.read()).hexdigest()[:8]
        if sciezka == 'index.html': sciezka, tytul = '', self.S['podglad_tytul']
        elif sciezka.endswith('/index.html'): sciezka = sciezka[:-len('index.html')]
        dane = [('og:type', 'website'), ('og:locale', 'pl_PL'), ('og:site_name', self.S['podglad_nazwa']), ('og:title', tytul), ('og:description', opis), ('og:url', adres + sciezka),
                ('og:image', f'{adres}zasoby/podglad-linku.png?v={v}'), ('og:image:type', 'image/png'), ('og:image:width', '1200'), ('og:image:height', '630'), ('og:image:alt', self.S['podglad_alt'])]
        return '\n'.join([f'<meta property="{k}" content="{E(w)}">' for k, w in dane] + ['<meta name="twitter:card" content="summary_large_image">'])

    @staticmethod
    def opis_przedmiotu(p):
        if not p['lekcje']: return 'Lekcje z tego przedmiotu są w przygotowaniu.'
        return f'Lekcje: {", ".join(l["meta"].get("krotki") or l["meta"]["tytul"] for l in p["lekcje"])}. Wyjaśnienia, schematy i pytania z odpowiedziami.'

    def strona(self, sciezka, tytul, tresc, typ, nav=None, opis='', dane=None, skrypty=(), body_atr='', przed_main='', kolor=''):
        glebokosc = sciezka.count('/')
        root = '../' * glebokosc
        nazwa = self.S['nazwa']
        pelny = f'{tytul} · {nazwa}' if tytul != nazwa else nazwa
        opis = opis or self.S['opis']
        przekieruj = PRZEKIERUJ % root if typ in ('przedmiot', 'lekcja', 'pojecia', 'sprawdz') else ''
        nav_html = ''.join(f'<a href="{root}{u}"{" aria-current=\"page\"" if k == nav else ""}><svg class="ik" viewBox="0 0 24 24" aria-hidden="true">{rys}</svg>{t}</a>' for k, u, t, rys in NAV)
        dane_html = ''.join(f'<script type="application/json" id="{k}">{json.dumps(v, ensure_ascii=False).replace("</", "<\\/")}</script>\n' for k, v in (dane or {}).items())
        stopka_linki = [f'<a href="{root}nowosci.html">Co nowego</a>', f'<a href="{root}oznaczone.html">Moje oznaczone</a>']
        if len(self.P['semestry']) > 1: stopka_linki.append(f'<a href="{root}archiwum.html">Poprzednie semestry</a>')
        kod = f'''<!DOCTYPE html>
<html lang="pl" data-root="{root}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<title>{E(pelny)}</title>
<meta name="description" content="{E(opis)}">
{self.podglad_linku(sciezka, tytul, opis)}
<meta name="theme-color" content="{paleta('morela', 0)['tlo']}">
<link rel="manifest" href="{root}manifest.webmanifest">
<link rel="icon" href="{root}zasoby/ikony/favicon-64.png" type="image/png">
<link rel="apple-touch-icon" href="{root}zasoby/ikony/apple-touch-icon.png">
<meta name="apple-mobile-web-app-capable" content="yes">
<meta name="mobile-web-app-capable" content="yes">
<meta name="apple-mobile-web-app-title" content="{E(self.S['nazwa_krotka'])}">
<link rel="preload" href="{root}zasoby/fonty/atkinson-normal-latin.woff2" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="{root}zasoby/fonty.css?v={self.wersja}">
<link rel="stylesheet" href="{root}zasoby/app.css?v={self.wersja}">
<script>{GLOWA_SKRYPT % przekieruj}</script>
</head>
<body data-strona="{typ}"{f' class="kol-{E(kolor)}"' if kolor else ''}{body_atr}>
<a class="przeskocz" href="#tresc">Przejdź do treści</a>
<header class="gora"><a class="logo" href="{root}index.html">{self.S["logo_html"]}</a><button type="button" class="instaluj-gora ukryte" data-instaluj-otworz><svg class="ik" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 4v11M7 10l5 5 5-5M5 20h14"/></svg><span>Zainstaluj aplikację</span></button><nav class="nav" aria-label="Główna nawigacja">{nav_html}</nav><a class="lupa-gora" href="{root}szukaj.html" aria-label="Szukaj w lekcjach" title="Szukaj w lekcjach"{' aria-current="page"' if typ == 'szukaj' else ''}>{ik(IK["lupa"])}</a><button type="button" class="paleta-gora" aria-expanded="false" aria-controls="paleta-okno" aria-label="Motyw i tryb ciemny" title="Motyw i tryb ciemny">{ik(IK["paleta"])}</button>
<div class="paleta-okno" id="paleta-okno" role="group" aria-label="Motyw i tryb ciemny" hidden><b>Motyw</b><div class="kolka">{kolka_motywow(True)}</div>
<div class="seg" role="group" aria-label="Tryb"><button type="button" data-tryb="jasny">Jasny</button><button type="button" data-tryb="ciemny">Ciemny</button><button type="button" data-tryb="auto">Jak w systemie</button></div>
<a href="{root}ustawienia.html">Wielkość tekstu i inne ustawienia</a></div></header>
{przed_main}<main id="tresc">
{tresc}
</main>
<footer class="stopka"><p>{E(self.S["stopka"])}</p><p>{" · ".join(stopka_linki)} · Wersja z {data_pl(self.dzis)}</p></footer>
<nav class="zakladki" aria-label="Nawigacja">{nav_html}</nav>
{dane_html}{"".join(f'<script src="{root}zasoby/{s}?v={self.wersja}" defer></script>' for s in skrypty)}<script src="{root}zasoby/app.js?v={self.wersja}" defer></script>
</body>
</html>
'''
        self.zapisz(sciezka, kod)

    def zapisz(self, sciezka, tekst):
        pelna = os.path.join(WYJ, sciezka)
        os.makedirs(os.path.dirname(pelna), exist_ok=True)
        with open(pelna, 'w', encoding='utf-8') as f: f.write(tekst)
        self.pliki.append(sciezka)

    def terminy_html(self, przedmioty, z_nazwa=True):
        poz = []
        for p in przedmioty:
            for t in p.get('terminy', []):
                poz.append((t['data'], p, t))
        poz.sort(key=lambda x: x[0])
        if not poz: return ''
        return '<ul class="terminy">' + ''.join(
            f'<li data-termin="{t["data"]}"><span>{E(p.get("krotka", p["nazwa"])) + ", " if z_nazwa else ""}{E(t["co"].lower() if z_nazwa else t["co"])}</span><span class="mute">{data_krotka(t["data"])}</span><span class="za ukryte"></span></li>'
            for d, p, t in poz) + '</ul>'

    # ------------------------------------------------------------ strony
    def ikona_przedmiotu(self, p, klasa='ik-p'):
        d = IKONY_PRZEDMIOTOW.get(p.get('ikona', ''), IKONY_PRZEDMIOTOW['kropka'])
        return f'<svg class="{klasa}" viewBox="0 0 64 48" aria-hidden="true">{d}</svg>'

    def symbol(self, p, slug=''):
        """Symbol lekcji albo (bez slug) ikonka przedmiotu."""
        d = SYMBOLE_LEKCJI.get(f'{p["id"]}/{slug}') or IKONY_PRZEDMIOTOW.get(p.get('ikona', ''), IKONY_PRZEDMIOTOW['kropka'])
        return f'<svg class="sym" viewBox="0 0 64 48" aria-hidden="true">{d}</svg>'

    def wyglad(self, przedmioty):
        """Kolory przedmiotów i symbole lekcji dla stron, które składa skrypt."""
        return {'kolory': {p['id']: p.get('kolor', 'piasek') for p in przedmioty if p['lekcje']},
                'symbole': {f'{p["id"]}/{l["slug"]}': self.symbol(p, l['slug']) for p in przedmioty for l in p['lekcje']}}

    @staticmethod
    def okladka(tytul, lead='', cofnij=None, symbol='', nad='', pod='', dol='', klasa='mala'):
        """Góra podstrony w kolorze przedmiotu; klasa „neutralna” dla stron bez przedmiotu. cofnij = (adres, nazwa, krótka nazwa)."""
        wst = f'<a class="wstecz" href="{cofnij[0]}">‹ <span class="pelna">{E(cofnij[1])}</span><span class="krotka">{E(cofnij[-1])}</span></a>' if cofnij else ''
        return f'''<header class="okl {klasa}">{wst}
<div class="okl-t"><div>{f'<p class="okl-nr">{nad}</p>' if nad else ''}<h1>{E(tytul)}</h1>{f'<p class="lead">{lead}</p>' if lead else ''}{pod}</div>{symbol}</div>
{f'<div class="okl-d">{dol}</div>' if dol else ''}</header>'''

    @staticmethod
    def cofnij_do(p): return ('index.html', p['nazwa'], p.get('krotka', p['nazwa']))

    def nastepny_termin(self, p):
        return next((t for t in sorted(p.get('terminy', []), key=lambda t: t['data']) if t['data'] >= self.dzis), None)

    def zmiany_grupami(self, ile=3):
        grupy = {}
        for z in self.wszystkie_zmiany():
            g = grupy.setdefault(z['url'], {'url': z['url'], 'krotki': z['krotki'] or z['tytul'], 'przedmiot': z['przedmiot'], 'n': 0, 'data': z['data']})
            g['n'] += 1
            if z['data'] > g['data']: g['data'] = z['data']
        return sorted(grupy.values(), key=lambda g: g['data'], reverse=True)[:ile]

    def strona_glowna(self):
        sem = self.semestry[self.aktualny]
        widoczne = [p for p in self.przedmioty if p.get('semestr') == self.aktualny and not p.get('ukryty')]
        z_lekcjami = [p for p in widoczne if p['lekcje']]
        # wyróżniony: przedmiot z lekcjami i najbliższym terminem, inaczej pierwszy z lekcjami
        wyr = None
        if z_lekcjami:
            wyr = min(z_lekcjami, key=lambda p: (self.nastepny_termin(p) or {'data': '9999'})['data'])
        duzy = ''
        if wyr:
            t = self.nastepny_termin(wyr)
            pierwsza = wyr['lekcje'][0]
            duzy = f'''<section class="kafel duzy kol-{E(wyr.get("kolor", "piasek"))}" data-przedmiot="{wyr["id"]}" data-wyrozniony>
<div class="kafel-gora">{self.ikona_przedmiotu(wyr, "ik-p duza")}{f'<span class="kafel-chip" data-do="{t["data"]}">{E(t_lower(t["co"]))} {data_pl(t["data"], False)}</span>' if t else ''}</div>
<p class="etykieta"{f' data-do="{t["data"]}" data-potem="Ostatnio dodane"' if t else ''}>{'Najbliżej terminu' if t else 'Ostatnio dodane'}</p>
<h2><a href="p/{wyr["id"]}/index.html">{E(wyr["nazwa"])}</a></h2>
<p class="opis">{self.ile_lekcji(wyr)}<span data-proc></span></p>
<span class="pasek"><i></i></span>
<div class="wiersz">
<a class="btn ciemny" data-czytaj href="p/{wyr["id"]}/{pierwsza["slug"]}.html">Zacznij: {E(pierwsza["meta"].get("krotki") or pierwsza["meta"]["tytul"])}</a>
<a class="btn jasny" href="p/{wyr["id"]}/index.html">Lekcje</a>
</div></section>'''
        male = []
        for p in widoczne:
            if p is wyr: continue
            t = self.nastepny_termin(p)
            kol = E(p.get('kolor', 'piasek'))
            if p['lekcje']:
                opis = self.ile_lekcji(p) + (f'<span data-do="{t["data"]}"> · {data_pl(t["data"], False)}</span>' if t else '')
                male.append(f'<li><a class="kafel kol-{kol}" href="p/{p["id"]}/index.html" data-przedmiot="{p["id"]}">{self.ikona_przedmiotu(p)}<span class="kafel-tekst"><b><span class="pelna">{E(p["nazwa"])}</span><span class="krotka">{E(p.get("krotka", p["nazwa"]))}</span></b><span class="opis">{opis}<span data-proc></span></span></span><span class="pasek"><i></i></span></a></li>')
            else:
                # bez lekcji: klikalny tylko wtedy, gdy na stronie przedmiotu widać plan
                zn, atr = ('a', f' href="p/{p["id"]}/index.html"') if p['plan'] else ('div', '')
                opis = (f'<span data-do="{t["data"]}">{t_lower(t["co"])} {data_pl(t["data"], False)} · </span>' if t else '') + 'w przygotowaniu'
                krotki = (f'<span data-do="{t["data"]}">{data_pl(t["data"], False)} · </span>' if t else '') + 'wkrótce'
                male.append(f'<li><{zn}{atr} class="kafel kol-{kol} nieaktywny">{self.ikona_przedmiotu(p)}<span class="kafel-tekst"><b><span class="pelna">{E(p["nazwa"])}</span><span class="krotka">{E(p.get("krotka", p["nazwa"]))}</span></b><span class="opis">{opis}</span><span class="opis-krotki">{krotki}</span></span></{zn}></li>')
        # terminy: każdy z datą, rodzajem i przedmiotem
        poz = sorted(((t['data'], p, t) for p in widoczne for t in p.get('terminy', []) if t['data'] >= self.dzis), key=lambda x: x[0])
        def termin(d, p, t):
            dd = datetime.date.fromisoformat(d)
            mies = ['sty', 'lut', 'mar', 'kwi', 'maj', 'cze', 'lip', 'sie', 'wrz', 'paź', 'lis', 'gru'][dd.month - 1]
            return (f'<li data-termin="{d}" class="kol-{E(p.get("kolor", "piasek"))}"><span class="dzien"><b>{dd.day}</b>{mies}</span>'
                    f'<span class="co"><b>{E(t["co"])}</b><span>{E(p["nazwa"])}</span><span class="za ukryte"></span></span></li>')
        terminy = (f'<section class="terminy-panel" aria-labelledby="h-terminy"><h2 id="h-terminy">Terminy</h2><ul class="terminy-lista">{"".join(termin(*x) for x in poz)}</ul></section>') if poz else ''
        grupy = self.zmiany_grupami()
        nowosci = ''.join(f'<li><a href="{g["url"]}">{E(g["krotki"])}</a><span class="mute">{g["n"]} {pl_liczba(g["n"], "zmiana", "zmiany", "zmian")} · {data_pl(g["data"], False)}</span></li>' for g in grupy)
        tresc = f'''<div class="strona panel">
<div class="naglowek-strony"><h1>Przedmioty</h1><p class="mute">{E(sem["nazwa"])}</p></div>
<div class="skroty"><a class="wroc ukryte" id="powtorka-skrot" href="powtorka.html"></a><a class="wroc ukryte" id="kontynuuj" href="#"></a></div>
<div class="kafle">{duzy}<ul class="kafle-male">{"".join(male)}</ul></div>
{NOWOSCI if any(l.get("filmy") for p in self.przedmioty for l in p["lekcje"]) else ""}<div class="karta motyw-pasek ukryte" id="motyw-pasek"><p>Wybierz swój motyw</p><div class="kolka">{kolka_motywow(False)}</div><button type="button" class="zamknij" aria-label="Zamknij">{ik(IK["krzyzyk"])}</button></div>
{terminy}
<div class="dodatki">
<div class="karta ukryte" data-karta-instalacji><h2>Aplikacja na telefon</h2><div data-instalacja></div><div class="wiersz"><button type="button" class="btn drugi maly-btn" data-nie-teraz>Nie teraz</button></div></div>
<a class="dodatek" href="powtorka.html"><b>Powtórka na dziś</b><span id="powtorka-stan" class="mute"></span></a>
<a class="dodatek" href="oznaczone.html"><b>Moje oznaczone</b><span id="oznaczone-licznik" class="mute">nic jeszcze</span></a>
<div class="dodatek"><b><a href="nowosci.html">Co nowego</a></b>{f'<ul class="nowosci-krotko">{nowosci}</ul>' if grupy else '<span class="mute">pierwsze lekcje w przygotowaniu</span>'}</div>
</div>
<p class="maly postep-info">Postęp zapisuje się tylko w tej przeglądarce. <a href="ustawienia.html#przenies-postep">Przenieś go na inne urządzenie albo zrób kopię</a></p>
{'<p class="maly" style="margin-top:16px"><a href="archiwum.html">Poprzednie semestry</a></p>' if len(self.P['semestry']) > 1 else ''}
</div>'''
        self.strona('index.html', self.S['nazwa'], tresc, 'start', 'start', dane={'indeks': self.indeks(), 'pytania-id': self.pytania_id(), 'terminy-dane': self.terminy_dane()})

    def strona_jak(self):
        rys = lambda d: f'<svg viewBox="0 0 200 110" class="rys-zasady" aria-hidden="true">{d}</svg>'
        Z1 = rys('<rect x="22" y="16" width="156" height="34" rx="9" class="a"/><path d="M36 33h88" class="l"/><rect x="22" y="60" width="156" height="34" rx="9" class="b"/><path d="M36 77h20M66 77h34M110 77h18" class="p"/>')
        Z2 = rys('<rect x="16" y="18" width="78" height="74" rx="9" class="a"/><path d="M30 74l16-32 12 8 18 24z" class="l"/><path d="M24 58h62" class="p"/><path d="M112 30h70M112 46h58M112 62h70M112 78h44" class="l"/>')
        Z3 = rys('<path d="M18 92h166M18 92V14" class="l"/><path d="M20 20C30 52 42 62 58 68V22C74 44 90 52 112 56V22C132 34 156 38 182 40" class="g"/><circle cx="58" cy="22" r="5" class="k"/><circle cx="112" cy="22" r="5" class="k"/>')
        Z4 = rys('<path d="M20 20h104a9 9 0 0 1 9 9v30a9 9 0 0 1-9 9H60L44 84V68H20a9 9 0 0 1-9-9V29a9 9 0 0 1 9-9z" class="a"/><path d="M28 38h84M28 51h56" class="l"/><circle cx="164" cy="62" r="11" class="l"/><path d="M144 98c2-13 9-19 20-19s18 6 20 19" class="l"/>')
        zasady = [
            (Z1, 'Najpierw spróbuj, potem sprawdź', 'Pytania w lekcjach mają zasłonięte odpowiedzi. Wysiłek przypominania, nawet nieudany, utrwala wiedzę mocniej niż ponowne czytanie tego samego tekstu. Dlatego „Pomiń” pyta, czy na pewno.'),
            (Z2, 'Patrz na schemat razem z tekstem', 'Rysunek i słowa to dwie drogi do tej samej informacji. Schematy w lekcjach niosą treść, nie są ozdobą: wiele z nich można klikać.'),
            (Z3, 'Wracaj po przerwie', 'Krótka powtórka następnego dnia, a potem po kilku dniach, daje więcej niż jedno długie czytanie wieczorem przed kolokwium. „Powtórka na dziś” pilnuje tego za Ciebie, a do szybkiego przypomnienia jest ściąga na końcu każdej lekcji.'),
            (Z4, 'Tłumacz własnymi słowami', 'Jeśli czegoś nie da się wyjaśnić bez zaglądania do tekstu, to jeszcze nie jest opanowane. Dlatego część pytań prosi o wyjaśnienie, a nie o definicję.'),
        ]
        jak = [
            ('ok', 'Przerobione sekcje', 'Sekcja zalicza się sama, gdy spędzisz na niej trochę czasu i dojdziesz do końca. Szybkie przewinięcie nie wystarczy, a samo ćwiczenie zalicza się po jego zrobieniu. Kółkiem z numerem w spisie treści możesz ją zaznaczyć albo odznaczyć ręcznie. Postęp widać w spisie treści i na liście przedmiotów. Ściąga na końcu lekcji jest dodatkiem i nie liczy się do postępu.'),
            ('flaga', 'Oznacz', 'Okrągły przycisk z zakładką przy tytule sekcji. Oznaczone sekcje zbierają się w „Moje oznaczone”, na przykład trudne fragmenty do powtórki.'),
            ('ksiazka', 'Podkreślone pojęcia', 'Najedź albo stuknij, żeby zobaczyć definicję. Wszystkie pojęcia przedmiotu są na osobnej stronie z wyszukiwarką.'),
            *([('zamkniete', 'Pytania zamknięte', 'Zwinięty pasek na końcu niektórych sekcji. Po wyborze odpowiedzi od razu widać, czy jest dobra i dlaczego. To szybki sprawdzian: nie liczy się do postępu ani nie wraca w powtórkach.')] if any(l['zamkniete'] for p in self.przedmioty for l in p['lekcje']) else []),
            ('tabela', 'Tabele z zasłoniętymi polami', 'Najpierw odpowiedz w myślach, potem kliknij pole. „Odsłoń wszystko” pokazuje całą tabelę.'),
            ('powtorka', 'Powtórka na dziś', 'Najwyżej 10 pytań dziennie z lekcji, które już znasz. Trudne wracają jeszcze w tej samej sesji, a potem następnego dnia. Przerwa niczego nie psuje, bo porcja zawsze jest tak samo mała.'),
            ('pytanie', 'Sprawdź się', 'Wszystkie pytania z przedmiotu naraz, kiedy masz ochotę. Nieobowiązkowe.'),
            ('skupienie', 'Tryb skupienia', 'Chowa menu i spis treści, zostaje sam tekst. Wyjście klawiszem Esc albo przyciskiem w rogu.'),
            ('widmo', 'Wygaszone pozycje', 'To zagadnienia z wymagań, których jeszcze tu nie ma: lekcja powstaje albo brakuje do niej materiałów. Nie liczą się do postępu, ale trzeba ich poszukać gdzie indziej.'),
            ('etykieta', 'Etykiety źródeł', '„z wykładu”, „z zajęć”, „z podręcznika”, „spoza zajęć” mówią, skąd jest dany fragment. Treści spoza zajęć pomagają zrozumieć, ale nie muszą być na kolokwium. Etykieta ze strzałką pokazuje po kliknięciu dokładne źródło, np. rozdział i stronę.'),
        ]
        wzor = next((p for p in self.przedmioty if p['id'] == 'wzor' and p['lekcje']), None)
        tresc = f'''<div class="strona">
<div class="do-celu ukryte" id="do-celu"><span></span><a class="btn" href="index.html">Przejdź dalej</a></div>
<div class="wazne ukryte" id="pierwszy-raz"><h2>Zanim zaczniesz: krótki poradnik</h2><p>Pokazuje się tylko ten jeden raz. Przeczytanie zajmie około CZAS min, ale możesz od razu przejść <span data-gdzie>dalej</span>. Później znajdziesz go w menu pod „Jak się uczyć”.</p></div>
{self.okladka('Jak uczyć się z tych lekcji', 'Cztery zasady, na których zbudowane są lekcje. Warto je znać, bo wtedy wiadomo, po co są pytania, schematy i ściągi.', klasa='mala neutralna')}
<ol class="zasady">{"".join(f'<li class="karta">{z}<div><h2>{E(a)}</h2><p>{E(b)}</p></div></li>' for z, a, b in zasady)}</ol>
<h2 class="sh">Co jest w lekcjach</h2>
<dl class="karta co-jest">{"".join(f'<div>{ik(IK[i])}<dt>{E(a)}</dt><dd>{E(b)}</dd></div>' for i, a, b in jak)}</dl>
<div class="wazne" style="margin-top:30px"><h2>Twój postęp jest tylko w tej przeglądarce</h2>
<p>Strona nie ma kont ani logowania i nic nie wysyła na serwer. Przerobione sekcje, oznaczenia i oceny pytań zapisują się wyłącznie w przeglądarce, w której się uczysz.</p>
<ul><li>Każde urządzenie i każda przeglądarka ma osobny postęp, dopóki go nie przeniesiesz.</li><li>Wyczyszczenie danych przeglądarki albo tryb prywatny (incognito) kasuje postęp.</li></ul>
<a class="btn drugi" href="ustawienia.html#przenies-postep">Przenieś postęp na inne urządzenie</a></div>
<div class="wiersz" id="koniec-poradnika" style="margin-top:22px"><a class="btn" id="zaczynam" href="index.html">Rozumiem, zaczynam</a>{f'<a class="btn drugi" href="p/wzor/{wzor["lekcje"][0]["slug"]}.html">Zobacz przykładową lekcję</a>' if wzor else ''}</div>
</div>'''
        slow = len(re.sub(r'<[^>]+>', ' ', tresc).split())
        self.strona('jak-sie-uczyc.html', 'Jak się uczyć', tresc.replace('CZAS', str(max(2, round(slow / 180)))), 'jak', 'jak', dane={'indeks': self.indeks()})

    def strona_ustawien(self):
        mot = ''.join(f'<button type="button" class="motyw" data-motyw-wybor="{k}" aria-pressed="false"><span class="mini probka-{k}" aria-hidden="true"><i></i><i class="kol-morela"></i><i class="kol-szalwia"></i><i></i><i></i></span><b>{n}</b><span class="maly">{o}</span></button>' for k, n, o in MOT)
        tresc = f'''<div class="strona">
<div class="karta ukryte" id="import-qr"></div>
{self.okladka('Ustawienia', 'Zapisują się na tym urządzeniu, bez zakładania konta.', klasa='mala neutralna')}
<div class="ust">
<nav class="ust-menu" aria-label="Działy ustawień"><a href="#wyglad">Wygląd</a><a href="#terminy">Terminy</a><a href="#aplikacja">Aplikacja</a><a href="#przenies-postep">Twój postęp</a></nav>
<div class="ust-t">
<section class="karta" id="wyglad"><h2>Motyw</h2><div class="motywy">{mot}</div></section>
<section class="karta"><h2>Czytanie</h2>
<div class="ust-w"><span>Tryb</span><div class="seg" role="group" aria-label="Tryb"><button type="button" data-tryb="jasny">Jasny</button><button type="button" data-tryb="ciemny">Ciemny</button><button type="button" data-tryb="auto">Jak w systemie</button></div></div>
<div class="ust-w"><span>Wielkość tekstu</span><div class="seg" role="group" aria-label="Wielkość tekstu"><button type="button" data-rozmiar-wybor="s">Mniejszy</button><button type="button" data-rozmiar-wybor="m">Normalny</button><button type="button" data-rozmiar-wybor="l">Większy</button></div></div>
<p class="probka">Tak wygląda zwykły tekst lekcji w wybranym rozmiarze. Freud opisywał osobowość jako układ trzech struktur: id, ego i superego.</p></section>
<section class="karta" id="terminy"><h2>Terminy</h2>
<label class="przelacznik"><input type="checkbox" id="odliczanie"><span>Pokazuj odliczanie dni do kolokwiów i egzaminów<br><span class="maly">Domyślnie wyłączone. Daty są zawsze widoczne, a licznik dni dla części osób bywa stresujący.</span></span></label></section>
<section class="karta" id="aplikacja"><h2>Aplikacja na telefon i komputer</h2><div data-instalacja></div></section>
<section class="karta" id="przenies-postep"><h2>Twój postęp</h2>
<p><b>Postęp i ustawienia są zapisane tylko w tej przeglądarce.</b> Inne urządzenie, a także inna przeglądarka na tym samym urządzeniu, ma osobny postęp. Wyczyszczenie danych przeglądarki go kasuje. Żeby mieć go w drugim miejscu albo zrobić kopię, wybierz jeden z dwóch sposobów. Nic nie trafia na żaden serwer.</p>
<p class="ukryte" data-tylko-ios>Safari na iPhonie i iPadzie potrafi usunąć zapisany postęp, jeśli przez tydzień nie otwierasz strony. Aplikacji dodanej do ekranu początkowego to nie dotyczy, ale ma ona osobny postęp, więc najlepiej uczyć się od razu w niej albo przenieść postęp plikiem.</p>
<div class="przenies">
<details><summary>{ik(IK['telefon'])}<span><b>Kodem QR</b>najprościej, z ekranu na ekran</span></summary><div>
<ol><li>Tu, gdzie masz postęp, kliknij „Pokaż kod”.</li><li>Na drugim urządzeniu otwórz tę stronę <b>dokładnie tam, gdzie chcesz się uczyć</b>: w aplikacji albo w wybranej przeglądarce.</li><li>Wejdź tam w Ustawienia, w ten sam dział, i kliknij „Zeskanuj kod”.</li><li>Skieruj aparat na kod i potwierdź.</li></ol>
<p class="qr-uwaga"><b>Nie skanuj zwykłym aparatem.</b> Kod może się wtedy otworzyć w innej przeglądarce niż ta, w której się uczysz, a każda ma osobny postęp.</p>
<div id="qr-box" class="ukryte"></div>
<div class="wiersz"><button type="button" class="btn" id="pokaz-qr">Pokaż kod</button><button type="button" class="btn drugi ukryte" id="skanuj-qr">Zeskanuj kod</button></div></div></details>
<details><summary>{ik(IK['plik'])}<span><b>Plikiem</b>między dowolnymi urządzeniami</span></summary><div>
<ol><li>Kliknij „Eksportuj postęp”. Pobierze się mały plik <b>psychologia-panel-postep.json</b>.</li><li>Przenieś go na drugie urządzenie, na przykład wyślij sobie mailem albo wrzuć na Dysk Google.</li><li>Na drugim urządzeniu wejdź w Ustawienia i kliknij „Importuj z pliku”.</li><li>Wybierz ten plik i potwierdź.</li></ol>
<div class="wiersz"><button type="button" class="btn" id="eksport">Eksportuj postęp</button><button type="button" class="btn drugi" id="import">Importuj z pliku</button></div>
<input type="file" id="import-plik" accept=".json,application/json" hidden>
<div id="plik-info"></div></div></details>
</div>
<p class="maly">Przy przenoszeniu postęp z obu urządzeń się łączy: nic nie znika.</p>
<div class="ust-w ust-czysc"><span>Wyczyść postęp<br><span class="maly">Usuwa przerobione sekcje, oznaczenia, oceny pytań i wpisane odpowiedzi z tej przeglądarki.</span></span><button type="button" class="btn drugi maly-btn" id="wyczysc">Wyczyść…</button></div>
</section>
</div></div></div>'''
        self.strona('ustawienia.html', 'Ustawienia', tresc, 'ustawienia', 'ustawienia', skrypty=['qrcode.js'],
                    dane={'indeks': self.indeks(), 'pytania-id': self.pytania_id(wszystkie=True)})

    def strona_przedmiotu(self, p):
        archiwum = p.get('semestr') != self.aktualny
        lek = []
        for i, x in enumerate(p['plan']):
            l, sym = x['lekcja'], self.symbol(p, x['slug'])
            if l is None:
                opis = f'<span>{E(x["opis"])}</span>' if x['opis'] else ''
                lek.append(f'''<li><div class="kf widmo">{sym}<div><b>{E(x["tytul"])}</b><span>{WIDMA.get(x["stan"], "")}</span>{opis}</div></div></li>''')
                continue
            lek.append(f'''<li><a class="kf" href="{l["slug"]}.html" data-lekcja="{l["slug"]}">{sym}<div><span>Lekcja {i + 1} · ok. {l["czas"]} min</span><b>{E(x["tytul"])}</b><span data-stan>{len(l["liczone"])} {pl_liczba(len(l["liczone"]), "sekcja", "sekcje", "sekcji")}</span></div><span class="odc" aria-hidden="true">{"<i></i>" * len(l["liczone"])}</span></a></li>''')
        npyt = len(self.pytania_dane([p]))
        npoj = len(p['pojecia'])
        term = ''.join(f'<span class="term" data-termin="{t["data"]}">{ik(IK["kalendarz"])}<span><b>{E(t["co"])}</b> {data_pl(t["data"], False)}<span class="za ukryte"></span></span></span>' for t in sorted(p.get('terminy', []), key=lambda t: t['data']))
        czytaj = f'<a class="btn ciemny" data-czytaj href="{p["lekcje"][0]["slug"]}.html">Zacznij: {E(p["lekcje"][0]["meta"].get("krotki") or p["lekcje"][0]["meta"]["tytul"])}</a>' if p['lekcje'] else ''
        n, w = len(p['lekcje']), len(p['plan'])
        ile = '' if not w else f'{n} {pl_liczba(n, "gotowa", "gotowe", "gotowych")} z {w}' if 0 < n < w else 'jeszcze powstają' if not n else str(n)
        narz = ''.join([
            f'<a class="nz" href="../../powtorka.html" id="nz-powtorka">{ik(IK["powtorka"])}<div><b>Powtórka na dziś</b><span data-ile>pytania, które warto odświeżyć</span></div></a>' if npyt and not archiwum else '',
            f'<a class="nz" href="sprawdz.html">{ik(IK["pytanie"])}<div><b>Sprawdź się</b><span>{npyt} {pl_liczba(npyt, "pytanie", "pytania", "pytań")} z lekcji</span></div></a>' if npyt else '',
            f'<a class="nz" href="pojecia.html">{ik(IK["ksiazka"])}<div><b>Pojęcia</b><span>{npoj} {pl_liczba(npoj, "definicja", "definicje", "definicji")}</span></div></a>' if npoj else ''])
        tresc = f'''<div class="strona">
{self.okladka(p["nazwa"], E(p.get("opis", "")), ('../../index.html', 'Przedmioty'), self.symbol(p), dol=term + czytaj, klasa='przedmiotu')}
{f'<div class="info">Archiwum: {E(self.semestry[p["semestr"]]["nazwa"])}. Materiały mogą być nieaktualne.</div>' if archiwum else ''}
{f'<div class="narzedzia-p">{narz}</div>' if narz else ''}
<h2 class="sh">Lekcje <small>{ile}</small></h2>
<ul class="kafle-lekcji">{"".join(lek) or '<li><div class="kf widmo"><div><b>Lekcje w przygotowaniu</b></div></div></li>'}</ul>
</div>'''
        self.strona(f'p/{p["id"]}/index.html', p['nazwa'], tresc, 'przedmiot', 'start', opis=self.opis_przedmiotu(p), kolor=p.get('kolor', 'piasek'),
                    dane={'indeks': self.indeks(), 'pytania-id': self.pytania_id(), 'terminy-dane': self.terminy_dane()}, body_atr=f' data-przedmiot="{p["id"]}"')

    def strona_pojec(self, p):
        ALF = 'aąbcćdeęfghijklłmnńoóprsśtuvwxyzźż'
        alfabet = lambda t: [ALF.find(z) + 1 if z in ALF else 0 for z in t.lower()]
        grupy = {}
        litera = lambda t: next((z for z in t.upper() if z.isalpha()), '#')
        for k, v in sorted(p['pojecia'].items(), key=lambda kv: (alfabet(litera(kv[1]['termin'])), alfabet(kv[1]['termin']))):
            z = litera(v['termin'])
            grupy.setdefault(z, []).append((k, v))
        lp = lambda i, z: f'lit-{i}'
        npoj = len(p['pojecia'])
        abc = ''.join(f'<a href="#{lp(i, z)}">{z}</a>' for i, z in enumerate(grupy))
        bloki = ''.join(f'<section class="lit" id="{lp(i, z)}"><h2>{z}</h2><dl>' + ''.join(
            f'<div id="p-{E(k)}"><dt>{E(v["termin"])}</dt><dd>{E(v["definicja"])}<a class="z-lekcji" href="{v["lekcja"]}.html">{self.symbol(p, v["lekcja"])}{E(v["krotki"])}</a></dd></div>' for k, v in poz) + '</dl></section>' for i, (z, poz) in enumerate(grupy.items()))
        lead = f'<span class="pelna">{E(p["nazwa"])}, </span>{npoj} {pl_liczba(npoj, "definicja", "definicje", "definicji")}'
        tresc = f'''<div class="strona">
{self.okladka('Pojęcia', lead, self.cofnij_do(p), self.symbol(p))}
''' + (f'''<div class="szuk">{ik(IK['lupa'])}<input id="szukaj" type="search" placeholder="Szukaj pojęcia" aria-label="Szukaj pojęcia"><span class="maly" id="szukaj-wynik" role="status"></span></div>
<nav class="abc" aria-label="Litery">{abc}</nav>
<div id="slownik">{bloki}</div>''' if npoj else '<div class="karta"><p class="mute">Pojęcia pojawią się razem z lekcjami.</p></div>') + '</div>'
        self.strona(f'p/{p["id"]}/pojecia.html', f'Pojęcia: {p["nazwa"]}', tresc, 'pojecia', 'start', opis='Definicje pojęć ze wszystkich lekcji przedmiotu, z wyszukiwarką.', kolor=p.get('kolor', 'piasek'))

    def strona_sprawdz(self, p):
        dane = {'pytania': self.pytania_dane([p]), 'lekcje': [{'slug': l['slug'], 'krotki': l['meta'].get('krotki', '')} for l in p['lekcje'] if any(not q['tylko_w_lekcji'] for q in l['pytania'])], 'przedmiotUrl': f'p/{p["id"]}/index.html'}
        tresc = f'''<div class="strona">
{self.okladka('Sprawdź się', 'Same pytania, bez tekstu lekcji. Nieobowiązkowe.', self.cofnij_do(p), self.symbol(p))}
<div class="pol">
<section class="karta panel-d">{ik(IK['powtorka'], 'ik d')}<h2>Powtórka na dziś</h2><p>Pytania, które warto dziś odświeżyć, z różnych przedmiotów. Trudne wracają szybciej, dobrze znane rzadziej.</p><p class="licz" id="ile-powtorka"></p><a class="btn" href="../../powtorka.html">Przejdź do powtórki</a></section>
<section class="karta panel-d">{ik(IK['pytanie'], 'ik d')}<h2>Własny zestaw</h2><p>Pytania z tego przedmiotu w losowej kolejności. Trudne wracają jeszcze w tej samej sesji. Zapisuje się pierwsza ocena danego dnia.</p><div id="quiz-ustawienia"></div></section>
</div>
<div id="quiz"></div>
</div>'''
        self.strona(f'p/{p["id"]}/sprawdz.html', f'Sprawdź się: {p["nazwa"]}', tresc, 'sprawdz', 'start', opis='Pytania otwarte ze wszystkich lekcji przedmiotu, z odpowiedziami do odsłonięcia.', kolor=p.get('kolor', 'piasek'),
                    dane={'pytania-dane': dane, 'pytania-id': self.pytania_id(), 'terminy-dane': self.terminy_dane(), 'wyglad': self.wyglad([p])})

    def strona_powtorki(self):
        aktywne = self.terminy_dane()
        tresc = f'''<div class="strona">
{self.okladka('Powtórka na dziś', 'Wracają tu pytania, na które była już odpowiedź w lekcji: trudne szybciej, dobrze znane rzadziej, a przed kolokwium częściej. Pytania z różnych lekcji są wymieszane.', ('index.html', 'Przedmioty'))}
<div class="pol">
<div id="powtorka"></div>
<section class="karta ukryte" id="powtorka-tematy"><h2>Najsłabsze tematy</h2><p class="maly">Według ostatniej oceny każdego pytania. Kliknij, żeby wrócić do lekcji.</p><ul></ul></section>
</div>
<p class="maly powtorka-uwagi">Najwyżej 10 pytań dziennie. „Nie wiem” wraca po kilku innych pytaniach, a „Prawie” na końcu sesji. O tym, za ile dni pytanie wróci, decyduje pierwsza odpowiedź danego dnia. Po przerwie nic się nie nawarstwia: następnego dnia też czeka najwyżej jedna porcja. Po ostatnim terminie przedmiotu jego pytania przestają wracać.</p>
</div>'''
        akt = [p for p in self.przedmioty if p['id'] in aktywne]
        self.strona('powtorka.html', 'Powtórka na dziś', tresc, 'powtorka', 'start',
                    dane={'pytania-dane': self.pytania_dane(akt), 'terminy-dane': aktywne, 'wyglad': self.wyglad(akt)})

    def strona_lekcji(self, p, l):
        m = l['meta']
        n = len(l['liczone'])
        def poz_spisu(s, nr):
            if s['widmo'] is not None:
                return f'<li class="widmo"><a href="#{E(s["id"])}"><span>{E(s["tytul"])}<small>{WIDMA.get(s["widmo"], "")}</small></span></a></li>'
            if s['sciaga']:
                return f'<li class="spis-sciaga" data-sek="{E(s["id"])}"><a href="#{E(s["id"])}"><span>{E(s["tytul"])}<small>dodatek, nie liczy się do postępu</small></span></a></li>'
            podst = s.get('podstawa')
            return (f'<li data-sek="{E(s["id"])}"><button type="button" class="st" aria-pressed="false" title="Zaznacz albo odznacz jako przerobioną"><span class="lp" aria-hidden="true">{nr}</span>{ik(IK["ok"])}<span class="sr">Przerobiona: {E(s["tytul"])}</span></button>'
                    f'<a href="#{E(s["id"])}"><span>{E(s["tytul"])}{"<small>podstawa, poza wymaganiami</small>" if podst else ""}</span></a></li>')
        numery = {s['id']: i + 1 for i, s in enumerate(l['liczone'])}
        spis = ''.join(poz_spisu(s, numery.get(s['id'])) for s in l['spis'])
        zr = ''.join(f'<li>{E(z.get("opis", ""))} <span class="maly">({ZRODLA_TYPY.get(z.get("typ"), z.get("typ"))})</span></li>' for z in m.get('zrodla', []))
        zm = ''.join(f'<li><span class="mute">{data_krotka(z["data"])}.{z["data"][:4]}</span><span>{E(z["opis"])}</span></li>' for z in m.get('zmiany', []))
        npyt = len(l['pytania']); nzam = sum(len(b['pytania']) for b in l['zamkniete'])
        nr = next((i + 1 for i, x in enumerate(p['plan']) if x['slug'] == l['slug']), None)
        nad = ' · '.join(x for x in [f'Lekcja {nr} z {len(p["plan"])}' if nr and len(p['plan']) > 1 else '', E(m.get('nadtytul', ''))] if x)
        meta = (f'<div class="metryka"><span>ok. {l["czas"]} min</span>{f"<span>{npyt} {pl_liczba(npyt, 'pytanie', 'pytania', 'pytań')}{pl_liczba(npyt, ' otwarte', ' otwarte', ' otwartych') if nzam else ''}</span>" if npyt else ""}{f"<span>{nzam} {pl_liczba(nzam, 'zamknięte', 'zamknięte', 'zamkniętych')}</span>" if nzam else ""}<span>zaktualizowano {data_pl(m["zaktualizowano"], False)}</span></div>')
        odc = ''.join(f'<i data-sek="{E(s["id"])}"></i>' for s in l['liczone'])
        dol = f'<div class="okl-p"><span class="odc" aria-hidden="true">{odc}</span><span data-postep-tekst>{n} {pl_liczba(n, "sekcja", "sekcje", "sekcji")}</span></div><a class="btn ciemny ukryte" id="czytaj-dalej" href="#"></a>'
        narz = lambda kl, spisb: f'''<div class="{kl}">{f'<button type="button" class="chip" id="spis-mobil">{ik(IK["spis"])}Spis treści</button>' if spisb else ''}<button type="button" class="chip" data-skupienie>{ik(IK["skupienie"])}Skupienie</button>{f'<a class="chip" href="pojecia.html">{ik(IK["ksiazka"])}Pojęcia</a>' if p["pojecia"] else ''}</div>'''
        tresc = f'''<div class="postep-lekcji" aria-hidden="true"><i></i></div>
<div class="strona lekcja">
{self.okladka(m["tytul"], cofnij=self.cofnij_do(p), symbol=self.symbol(p, l["slug"]), nad=nad, pod=meta, dol=dol, klasa="lekcji")}
{narz("narzedzia", True)}
<div class="lek">
<nav class="spis" aria-label="Spis treści lekcji"><p class="maly" data-spis-licznik>0 z {n} sekcji</p><ol>{spis}</ol>{narz("spis-narzedzia", False)}</nav>
<article class="tresc">
{przetworz_tresc(l, [x["slug"] for x in p["plan"] if x["lekcja"] is None], self.filmy)}
<div class="koniec">
<div class="karta barwna ukryte" id="do-powtorki"><h2>Te pytania sprawiły trudność</h2><p class="mute" data-wraca>Wrócą same w <a href="../../powtorka.html">Powtórce na dziś</a>, nie trzeba o nich pamiętać.</p><ul></ul></div>
{f'<div class="karta"><h2>Sprawdź się</h2><p>Wszystkie pytania z tej lekcji w losowej kolejności, bez tekstu dookoła. Dla chętnych.</p><a class="btn drugi" href="sprawdz.html?lekcja={l["slug"]}">Tryb pytań</a></div>' if npyt else ''}
<div class="karta"><h2>Źródła</h2><ul>{zr}</ul><p class="maly" style="margin-top:10px">Opracowanie studenckie, pisane własnymi słowami na podstawie powyższych źródeł. Fragmenty spoza zajęć są oznaczone.</p></div>
<div class="karta"><h2>Historia zmian</h2><ul class="zmiany">{zm}</ul></div>
</div>
</article>
</div>
</div>
<button type="button" class="wyjdz-skupienie" id="wyjdz-skupienie" title="Wyjdź z trybu skupienia (Esc)"><svg class="ik" viewBox="0 0 24 24" aria-hidden="true"><path d="M9 4v5H4M15 4v5h5M9 20v-5H4M15 20v-5h5"/></svg>Wyjdź z trybu skupienia</button>
<svg width="0" height="0" style="position:absolute" aria-hidden="true"><defs><marker id="grot" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0 0L10 5L0 10z" style="fill:var(--tekst)"/></marker></defs></svg>'''
        dane = {'terminy-dane': self.terminy_dane(), 'lekcja-dane': {'klucz': f'{p["id"]}/{l["slug"]}', 'tytul': m['tytul'], 'przedmiot': p['nazwa'], 'krotki': m.get('krotki', ''),
                                'pojecia': {k: {'termin': v['termin'], 'definicja': v['definicja']} for k, v in p['pojecia'].items() if k in l['uzycia']},
                                **({'skad': list(l['skad'].values())} if l['skad'] else {}),
                                'pojeciaUrl': f'p/{p["id"]}/pojecia.html', 'zglaszanie': self.S.get('zglaszanie', {}),
                                # do animacji po ukończeniu lekcji i przedmiotu
                                'komplet': len(p['lekcje']) == len(p['plan']),
                                'calosc': [{'slug': x['slug'], 'krotki': x['meta'].get('krotki', ''), 'sekcje': [s['id'] for s in x['liczone']], 'symbol': self.symbol(p, x['slug'])} for x in p['lekcje']]}}
        self.strona(f'p/{p["id"]}/{l["slug"]}.html', m['tytul'], tresc, 'lekcja', 'start', opis=m.get('opis', ''), dane=dane, kolor=p.get('kolor', 'piasek'),
                    skrypty=['film.js'] if any(self.filmy.get(x, {}).get('skrot') for x in l['filmy']) else [])

    def wszystkie_zmiany(self):
        z = []
        for p in self.przedmioty:
            if p.get('ukryty'): continue
            for l in p['lekcje']:
                for ch in l['meta'].get('zmiany', []):
                    z.append({'data': ch['data'], 'opis': ch['opis'], 'krotki': l['meta'].get('krotki', ''), 'tytul': l['meta']['tytul'], 'przedmiot': p['nazwa'], 'url': f'p/{p["id"]}/{l["slug"]}.html'})
        z.sort(key=lambda x: x['data'], reverse=True)
        return z

    def strona_nowosci(self):
        z = self.wszystkie_zmiany()
        lista = ''.join(f'<li><span class="mute">{data_pl(x["data"])}</span><span><a href="{x["url"]}">{E(x["tytul"])}</a> <span class="maly">({E(x["przedmiot"])})</span><br>{E(x["opis"])}</span></li>' for x in z)
        tresc = f'''<div class="strona">{self.okladka('Co nowego', 'Nowe lekcje i poprawki, od najnowszych.', ('index.html', 'Przedmioty'), klasa='mala neutralna')}
<div class="karta">{f'<ul class="nowosci zmiany">{lista}</ul>' if z else '<p class="mute">Na razie nic. Pierwsze lekcje są w przygotowaniu.</p>'}</div></div>'''
        self.strona('nowosci.html', 'Co nowego', tresc, 'nowosci', None)

    def dane_szukania(self):
        """zasoby/szukaj.json: tylko opublikowane lekcje, bez przedmiotów ukrytych. Wczytuje go dopiero strona „Szukaj”."""
        lekcje, sekcje, pojecia = [], [], []
        for p in self.przedmioty:
            if p.get('ukryty'): continue
            gdzie = {}  # (lekcja, id sekcji) -> numer w „sekcje”
            wyc = {}
            for l in p['lekcje']:
                wyc[l['slug']] = w = Wyciag(l['tresc'])
                lekcje.append({'u': f'p/{p["id"]}/{l["slug"]}.html', 't': l['meta']['tytul'], 'n': l['meta'].get('krotki', ''), 'p': p.get('krotka', p['nazwa']), 'pn': p['nazwa'],
                               'k': p.get('kolor', 'piasek'), 's': self.symbol(p, l['slug'])})
                for i, s in enumerate(l['sekcje']):
                    x = w.sekcje[s['id']]
                    gdzie[l['slug'], s['id']] = len(sekcje)
                    sekcje.append({'l': len(lekcje) - 1, 'id': s['id'], 't': s['tytul'], 'nr': 0 if s['sciaga'] else i + 1,
                                   'b': [t if not r else [r, t] for r, t in x['bloki']], 'z': ' '.join(sorted(x['zakryte']))})
            nr_lekcji = {x['u']: i for i, x in enumerate(lekcje)}
            for k, v in p['pojecia'].items():
                l = next(l for l in p['lekcje'] if l['slug'] == v['lekcja'])
                # sekcja, w której pojęcie jest użyte najczęściej, z pierwszeństwem dla tej z pojęciem w tytule
                rdzen = lambda t: {x[:5] for x in re.findall(r'\w{4,}', t.lower())}
                kand = [s for s in l['sekcje'] if k in wyc[l['slug']].sekcje[s['id']]['pojecia'] and not s['sciaga']]
                w_tytule = [s for s in l['sekcje'] if rdzen(v['termin']) and rdzen(v['termin']) <= rdzen(s['tytul'])]
                def ile(s):
                    t = ' '.join(t for r, t in wyc[l['slug']].sekcje[s['id']]['bloki'] if r in ('', 'n')).lower()
                    x = [min(t.count(r), 6) for r in rdzen(v['termin'])] or [0]
                    return min(x) + (2 if s in kand else 0)
                cel = max(w_tytule or [s for s in l['sekcje'] if not s['sciaga']], key=ile)
                if not ile(cel): cel = None
                pojecia.append({'t': v['termin'], 'd': v['definicja'], 'l': nr_lekcji[f'p/{p["id"]}/{l["slug"]}.html'], 's': gdzie[l['slug'], cel['id']] if cel else -1,
                                'u': f'p/{p["id"]}/pojecia.html#p-{k}'})
        odmiana = json.load(open(os.path.join(KAT, 'narzedzia', 'odmiana.json'), encoding='utf-8'))
        return {'lekcje': lekcje, 'sekcje': sekcje, 'pojecia': pojecia, 'odmiana': odmiana}

    def strona_szukaj(self):
        dane = json.dumps(self.dane_szukania(), ensure_ascii=False, separators=(',', ':'))
        self.zapisz('zasoby/szukaj.json', dane)
        skrot = hashlib.sha256(dane.encode()).hexdigest()[:8]
        tresc = f'''<div class="strona szukanie">
<h1>Szukaj w lekcjach</h1>
<div class="szuk">{ik(IK["lupa"])}<input id="szukaj" type="search" data-dane="zasoby/szukaj.json?v={skrot}" placeholder="Pojęcie, nazwisko, temat" aria-label="Szukaj w lekcjach" autocomplete="off" autocapitalize="none" spellcheck="false" enterkeyhint="search"></div>
<p class="maly" id="szukaj-stan" role="status"></p>
<div id="szukaj-wyniki"></div>
</div>'''
        self.strona('szukaj.html', 'Szukaj w lekcjach', tresc, 'szukaj', None, skrypty=('szukaj.js',))

    def strona_oznaczone(self):
        tresc = f'''<div class="strona">{self.okladka('Moje oznaczone', 'Sekcje oznaczone zakładką we wszystkich lekcjach.', ('index.html', 'Przedmioty'), klasa='mala neutralna')}<div id="oznaczone"></div></div>'''
        self.strona('oznaczone.html', 'Moje oznaczone', tresc, 'oznaczone', None, dane={'indeks': self.indeks(), 'wyglad': self.wyglad(self.przedmioty)})

    def strona_archiwum(self):
        bloki = []
        for s in self.P['semestry']:
            if s.get('aktualny'): continue
            ps = [p for p in self.przedmioty if p.get('semestr') == s['id'] and not p.get('ukryty')]
            bloki.append(f'<div class="grupa"><h2>{E(s["nazwa"])}</h2><ul class="lista">' + ''.join(f'<li><a class="poz" href="p/{p["id"]}/index.html"><b>{E(p["nazwa"])}</b><span class="dalej">›</span><span class="opis">{len(p["lekcje"])} {pl_liczba(len(p["lekcje"]), "lekcja", "lekcje", "lekcji")}</span></a></li>' for p in ps) + '</ul></div>')
        tresc = f'''<div class="strona">{self.okladka('Poprzednie semestry', 'Lekcje z zakończonych semestrów. Nie ma ich na stronie głównej, ale postęp i oznaczenia zostają.', ('index.html', 'Przedmioty'), klasa='mala neutralna')}
{"".join(bloki) or '<div class="karta"><p class="mute">Na razie jest tylko bieżący semestr.</p></div>'}</div>'''
        self.strona('archiwum.html', 'Poprzednie semestry', tresc, 'archiwum', None)

    def strona_404(self):
        tresc = f'''<div class="strona">{self.okladka('Nie ma takiej strony', 'Możliwe, że lekcja zmieniła adres albo jeszcze jej nie ma.', klasa='mala neutralna')}<div class="wiersz"><a class="btn" href="/psychologia-panel/index.html">Przejdź do przedmiotów</a></div></div>'''
        self.strona('404.html', 'Nie ma takiej strony', tresc, 'brak', None)
        sc = os.path.join(WYJ, '404.html')
        t = open(sc, encoding='utf-8').read().replace('<head>\n', '<head>\n<base href="/psychologia-panel/">\n', 1)
        open(sc, 'w', encoding='utf-8').write(t)

    # ------------------------------------------------------------ pliki techniczne
    def manifest(self):
        m = {'name': self.S['nazwa'], 'short_name': self.S['nazwa_krotka'], 'description': self.S['opis'], 'lang': 'pl',
             'start_url': './index.html', 'scope': './', 'display': 'standalone', 'background_color': paleta('morela', 0)['tlo'], 'theme_color': paleta('morela', 0)['tlo'],
             'icons': [{'src': 'zasoby/ikony/ikona-192.png', 'sizes': '192x192', 'type': 'image/png'},
                       {'src': 'zasoby/ikony/ikona-512.png', 'sizes': '512x512', 'type': 'image/png'},
                       {'src': 'zasoby/ikony/ikona-maskable-512.png', 'sizes': '512x512', 'type': 'image/png', 'purpose': 'maskable'}]}
        self.zapisz('manifest.webmanifest', json.dumps(m, ensure_ascii=False, indent=1))

    def sw(self):
        lista = sorted(set(self.pliki) - {'404.html', 'zasoby/podglad-linku.png'})  # obrazek linku jest tylko dla komunikatorów
        mapa = {}
        for f in lista:
            with open(os.path.join(WYJ, f), 'rb') as fh: mapa['./' + f] = hashlib.sha256(fh.read()).hexdigest()[:10]
        mapa['./'] = mapa['./index.html']
        wersja = hashlib.sha256(json.dumps(mapa, sort_keys=True).encode()).hexdigest()[:12]
        kod = '''// Service worker – praca bez internetu. Generowany przez narzedzia/build.py, nie edytować ręcznie.
const WERSJA = 'pp-%s';
const PLIKI = %s;
// Przy aktualizacji pobierane są tylko pliki, których skrót się zmienił. Reszta jest kopiowana z poprzedniej wersji.
self.addEventListener('install', e => {
  e.waitUntil((async () => {
    const nowy = await caches.open(WERSJA);
    const stare = [];
    for (const n of await caches.keys()) {
      if (!n.startsWith('pp-') || n === WERSJA) continue;
      const c = await caches.open(n), m = await c.match('./__skroty');
      if (m) stare.push([c, await m.json()]);
    }
    await Promise.all(Object.entries(PLIKI).map(async ([p, skrot]) => {
      for (const [c, m] of stare) {
        const z = m[p] === skrot && await c.match(p);
        if (z) return nowy.put(p, z);
      }
      const odp = await fetch(new Request(p, { cache: 'reload' }));
      if (!odp.ok) throw new Error(p + ' ' + odp.status);
      return nowy.put(p, odp);
    }));
    await nowy.put('./__skroty', new Response(JSON.stringify(PLIKI)));
  })());
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(k => Promise.all(k.filter(n => n.startsWith('pp-') && n !== WERSJA).map(n => caches.delete(n)))).then(() => self.clients.claim()));
});
self.addEventListener('message', e => { if (e.data === 'skipWaiting') self.skipWaiting(); });
self.addEventListener('fetch', e => {
  const r = e.request;
  if (r.method !== 'GET' || new URL(r.url).origin !== location.origin) return;
  if (r.url.split('?')[0].endsWith('.mp4')) return; // filmy: prosto z sieci, bez zapisywania (film.js zapisuje je na życzenie)
  e.respondWith((async () => {
    const c = await caches.open(WERSJA);
    const z = await c.match(r, { ignoreSearch: true });
    if (z) return z;
    try {
      return await fetch(r);
    } catch (err) {
      if (r.mode !== 'navigate') return Response.error();
      /* bez internetu adres skrócony (…/pri-konw/, …/stres) prowadzi do właściwego pliku, a nieznany na stronę główną;
         przekierowanie, bo pliki strony mają adresy względne */
      const baza = self.registration.scope, u = new URL(r.url), a = u.origin + u.pathname;
      for (const x of a.endsWith('/') ? [a + 'index.html'] : [a + '.html', a + '/index.html']) if (await c.match(x)) return Response.redirect(x + u.search);
      return a !== baza + 'index.html' && await c.match(baza + 'index.html') ? Response.redirect(baza + 'index.html') : Response.error();
      return Response.error();
    }
  })());
});
''' % (wersja, json.dumps(mapa, ensure_ascii=False))
        self.zapisz('sw.js', kod)
        self.pliki.remove('sw.js')
        return wersja

    def kopiuj_zasoby(self):
        cel = os.path.join(WYJ, 'zasoby')
        shutil.copytree(ZASOBY, cel)
        for r, _, fs in os.walk(cel):
            for f in fs:
                self.pliki.append(os.path.relpath(os.path.join(r, f), WYJ).replace(os.sep, '/'))

    def kopiuj_filmy(self):
        """Pliki wideo nie trafiają do pamięci offline strony (są duże): zapisuje je dopiero przycisk pod filmem. Okładki trafiają."""
        uzyte = {x for p in self.przedmioty for l in p['lekcje'] for x in l['filmy'] if self.filmy.get(x, {}).get('skrot')}
        for k in sorted(uzyte):
            os.makedirs(os.path.join(WYJ, 'filmy'), exist_ok=True)
            for r in ('mp4', 'jpg'): shutil.copyfile(os.path.join(KAT, 'filmy', f'{k}.{r}'), os.path.join(WYJ, 'filmy', f'{k}.{r}'))
            self.pliki.append(f'filmy/{k}.jpg')

    def buduj(self):
        self.dzis = datetime.date.today().isoformat()
        h = hashlib.sha256()
        for r, _, fs in sorted(os.walk(ZASOBY)):
            for f in sorted(fs):
                with open(os.path.join(r, f), 'rb') as fh: h.update(fh.read())
        self.wersja = h.hexdigest()[:8]
        if os.path.isdir(WYJ): shutil.rmtree(WYJ)
        os.makedirs(WYJ)
        self.kopiuj_zasoby(); self.kopiuj_filmy()
        self.strona_glowna(); self.strona_jak(); self.strona_ustawien()
        self.strona_szukaj(); self.strona_nowosci(); self.strona_oznaczone(); self.strona_powtorki(); self.strona_archiwum(); self.strona_404()
        for p in self.przedmioty:
            self.strona_przedmiotu(p); self.strona_pojec(p); self.strona_sprawdz(p)
            for l in p['lekcje']: self.strona_lekcji(p, l)
        self.manifest()
        open(os.path.join(WYJ, '.nojekyll'), 'w').close()
        return self.sw()


def t_lower(s):
    return s[:1].lower() + s[1:]


def main():
    sprawdz = '--sprawdz' in sys.argv
    b = Budowa(wszystko=sprawdz or '--wszystko' in sys.argv)
    nlek = sum(len(p['lekcje']) for p in b.przedmioty)
    if b.problemy:
        print('PROBLEMY:')
        for k, v in b.problemy.items():
            for x in v: print(f'  {k}: {x}')
    else:
        print(f'Lekcje: {nlek}. Bez problemów.')
    if b.wstrzymane: print('Czekają na zatwierdzenie (na stronie jako widma):', ', '.join(b.wstrzymane))
    if sprawdz:
        for p in b.przedmioty:
            for l in p['lekcje']:
                for x in l['uwagi']: print(f'uwaga (nie blokuje): {p["id"]}/{l["slug"]}: {x}')
        sys.exit(1 if b.problemy else 0)
    w = b.buduj()
    print(f'Zbudowano docs/ ({len(b.pliki)} plików, wersja {w}).')


if __name__ == '__main__':
    main()
