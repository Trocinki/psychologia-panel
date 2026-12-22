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

KAT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..'))
TRESCI = os.path.join(KAT, 'tresci')
ZASOBY = os.path.join(KAT, 'zasoby')
WYJ = os.path.join(KAT, 'docs')
E = lambda s: html.escape(str(s), quote=True)

ZRODLA_TYPY = {'wyklad': 'wykład', 'zajecia': 'zajęcia', 'podrecznik': 'podręcznik', 'lektura': 'lektura', 'spoza': 'spoza zajęć'}
WIDMA = {'w-przygotowaniu': 'w przygotowaniu', 'brak-materialow': 'brakuje materiałów'}
RAMKI = {'przyklad', 'poludzku', 'pamietaj', 'kolokwium', 'pulapka', 'polacz', 'margines'}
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
        if tag == 'aside' and 'ramka' in klasy and a.get('data-typ') not in RAMKI:
            self.problemy.append(f'ramka z nieznanym data-typ={a.get("data-typ")!r}')
        if a.get('data-zakres') and a['data-zakres'] != 'podstawa':
            self.problemy.append(f'nieznane data-zakres={a["data-zakres"]!r} (dozwolone: podstawa)')
        if a.get('data-zrodlo') and a['data-zrodlo'] not in ZRODLA_TYPY:
            self.problemy.append(f'nieznane data-zrodlo={a["data-zrodlo"]!r}')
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
        if not self.w_skrypcie:
            self.slowa += len(re.findall(r'\w+', d))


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
    problemy += an.problemy
    if not an.sekcje: problemy.append('brak sekcji <section id data-tytul>')
    elif not an.sekcje[-1]['sciaga']: problemy.append('ostatnia sekcja powinna być ściągą: <section id="sciaga" class="sciaga">')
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
            pytania.append({'id': q['id'], 'pyt': pyt, 'odp': odp_w.strip(), 'podstawa': q['podstawa'], 'tylko_w_lekcji': q['tylko_w_lekcji']})
    czas = meta.get('czas') or max(5, int(round((an.slowa / 130 + 1.0 * len(pytania)) / 5.0) * 5))
    return {
        'pid': pid, 'slug': slug, 'kolejnosc': kolejnosc, 'meta': meta, 'tresc': tresc,
        # „sekcje” to tylko prawdziwe sekcje (postęp, numeracja); „spis” zawiera też widma
        'sekcje': [x for x in an.sekcje if x['widmo'] is None], 'spis': an.sekcje, 'pytania': pytania, 'uzycia': an.uzycia, 'czas': czas, 'plik': sciezka,
    }, problemy


def przetworz_tresc(lek, widma=()):
    """Dodaje nagłówki sekcji (z data-tytul) i numerację.
    widma = adresy lekcji z planu, których jeszcze nie ma: linki do nich prowadzą na stronę przedmiotu, gdzie widać widmo."""
    n = len(lek['sekcje'])
    licznik = [0]
    def zamien(m):
        atr = m.group(1)
        idm = re.search(r'\bid="([^"]+)"', atr)
        sek = next((s for s in lek['spis'] if idm and s['id'] == idm.group(1)), None)
        if not sek: return m.group(0)
        if sek['widmo'] is not None:
            return f'<section{atr}>\n<div class="sek-glowa"><h2><span class="nr">{WIDMA.get(sek["widmo"], "")}</span>{E(sek["tytul"])}</h2></div>'
        licznik[0] += 1
        nr = 'Na koniec' if sek['sciaga'] else f'Sekcja {licznik[0]} z {n}'
        plak = '<span class="plakietka-zakres">podstawa, poza wymaganiami</span>' if sek.get('podstawa') else ''
        return f'<section{atr}>\n<div class="sek-glowa"><h2><span class="nr">{nr}</span>{E(sek["tytul"])}{plak}</h2></div>'
    # tylko sekcje najwyższego poziomu mają id z listy, więc wystarczy zwykłe podstawienie
    t = re.sub(r'<section(\s[^>]*)?>', lambda m: zamien(m) if m.group(1) else m.group(0), lek['tresc'])
    # plakietka na mniejszych blokach z data-zakres="podstawa"
    t = re.sub(r'(<(p|li|aside|figure)\b[^>]*\bdata-zakres="podstawa"[^>]*>)', r'\1<span class="plakietka-zakres">podstawa, poza wymaganiami</span> ', t)
    if widma: t = re.sub(r'href="(' + '|'.join(map(re.escape, widma)) + r')\.html(#[^"]*)?"', 'href="index.html" title="Ta lekcja jeszcze powstaje"', t)
    return t

# ---------------------------------------------------------------- szablon strony
NAV = [('start', 'index.html', 'Przedmioty', '<path d="M4 5h4v14H4zM10 5h4v14h-4zM16.2 6.2l3.4-.9 3.2 13.2-3.4.9z"/>'),
       ('jak', 'jak-sie-uczyc.html', 'Jak się uczyć', '<path d="M9 18h6M10 21h4M12 3a6 6 0 0 0-3.6 10.8c.7.5 1.1 1.3 1.1 2.1v.1h5v-.1c0-.8.4-1.6 1.1-2.1A6 6 0 0 0 12 3z"/>'),
       ('ustawienia', 'ustawienia.html', 'Ustawienia', '<path d="M4 7h10M18 7h2M4 17h4M12 17h8"/><circle cx="16" cy="7" r="2"/><circle cx="10" cy="17" r="2"/>')]

GLOWA_SKRYPT = """(function(){var h=document.documentElement,s={};try{s=JSON.parse(localStorage.getItem('pp-ustawienia'))||{}}catch(e){}
h.setAttribute('data-motyw',s.motyw||'morela');h.setAttribute('data-rozmiar',s.rozmiar||'m');
var t=s.tryb||'auto';if(t==='ciemny'||(t==='auto'&&window.matchMedia&&matchMedia('(prefers-color-scheme: dark)').matches))h.setAttribute('data-ciemny','');
h.className+=' js';
window.addEventListener('beforeinstallprompt',function(e){e.preventDefault();window.__ppInstalacja=e});
%s})();"""
PRZEKIERUJ = """try{if(!localStorage.getItem('pp-wprowadzenie')&&location.hash.indexOf('#przenies=')!==0&&!/bot|crawl|spider|lighthouse/i.test(navigator.userAgent)){location.replace('%sjak-sie-uczyc.html?dalej='+encodeURIComponent(location.pathname+location.search+location.hash))}}catch(e){}
"""


class Budowa:
    def __init__(self, wszystko=False):
        """wszystko=True bierze też lekcje, których nie ma w publikacja.json (sprawdzanie, podgląd)."""
        zatw = {} if wszystko else json.load(open(os.path.join(KAT, 'publikacja.json'), encoding='utf-8'))['lekcje']
        self.wstrzymane = []
        self.S = json.load(open(os.path.join(TRESCI, 'strona.json'), encoding='utf-8'))
        self.P = json.load(open(os.path.join(TRESCI, 'przedmioty.json'), encoding='utf-8'))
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
                    if lek: p['lekcje'].append(lek)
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
        czysc = lambda x: re.sub(r'<span class="pojecie"[^>]*>(.*?)</span>', r'\1', x, flags=re.S)
        return [{'klucz': f'{p["id"]}/{l["slug"]}#{q["id"]}', 'id': q['id'], 'lekcja': l['slug'], 'krotki': l['meta'].get('krotki', ''),
                 'url': f'p/{p["id"]}/{l["slug"]}.html', 'pyt': czysc(q['pyt']), 'odp': czysc(q['odp']), 'podstawa': q.get('podstawa', False)}
                for p in przedmioty for l in p['lekcje'] for q in l['pytania'] if not q['tylko_w_lekcji']]

    def strona(self, sciezka, tytul, tresc, typ, nav=None, opis='', dane=None, skrypty=(), body_atr='', przed_main=''):
        glebokosc = sciezka.count('/')
        root = '../' * glebokosc
        nazwa = self.S['nazwa']
        pelny = f'{tytul} · {nazwa}' if tytul != nazwa else nazwa
        przekieruj = PRZEKIERUJ % root if typ in ('przedmiot', 'lekcja', 'pojecia', 'sprawdz') else ''
        nav_html = ''.join(f'<a href="{root}{u}"{" aria-current=\"page\"" if k == nav else ""}><svg class="ik" viewBox="0 0 24 24" aria-hidden="true">{ik}</svg>{t}</a>' for k, u, t, ik in NAV)
        dane_html = ''.join(f'<script type="application/json" id="{k}">{json.dumps(v, ensure_ascii=False).replace("</", "<\\/")}</script>\n' for k, v in (dane or {}).items())
        stopka_linki = [f'<a href="{root}nowosci.html">Co nowego</a>', f'<a href="{root}oznaczone.html">Moje oznaczone</a>']
        if len(self.P['semestry']) > 1: stopka_linki.append(f'<a href="{root}archiwum.html">Poprzednie semestry</a>')
        kod = f'''<!DOCTYPE html>
<html lang="pl" data-root="{root}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<title>{E(pelny)}</title>
<meta name="description" content="{E(opis or self.S['opis'])}">
<meta name="theme-color" content="#fbf6ef">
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
<body data-strona="{typ}"{body_atr}>
<a class="przeskocz" href="#tresc">Przejdź do treści</a>
<header class="gora"><a class="logo" href="{root}index.html">{self.S["logo_html"]}</a><button type="button" class="instaluj-gora ukryte" data-instaluj-otworz><svg class="ik" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 4v11M7 10l5 5 5-5M5 20h14"/></svg><span>Zainstaluj aplikację</span></button><nav class="nav" aria-label="Główna nawigacja">{nav_html}</nav></header>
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
        zasady = [
            ('Najpierw spróbuj, potem sprawdź', 'Pytania w lekcjach mają zasłonięte odpowiedzi. Wysiłek przypominania, nawet nieudany, utrwala wiedzę mocniej niż ponowne czytanie tego samego tekstu. Dlatego „Pomiń” pyta, czy na pewno.'),
            ('Patrz na schemat razem z tekstem', 'Rysunek i słowa to dwie drogi do tej samej informacji. Schematy w lekcjach niosą treść, nie są ozdobą: wiele z nich można klikać.'),
            ('Wracaj po przerwie', 'Krótka powtórka następnego dnia, a potem po kilku dniach, daje więcej niż jedno długie czytanie wieczorem przed kolokwium. „Powtórka na dziś” pilnuje tego za Ciebie, a do szybkiego przypomnienia jest ściąga na końcu każdej lekcji.'),
            ('Tłumacz własnymi słowami', 'Jeśli czegoś nie da się wyjaśnić bez zaglądania do tekstu, to jeszcze nie jest opanowane. Dlatego część pytań prosi o wyjaśnienie, a nie o definicję.'),
        ]
        jak = [
            ('Przerobione sekcje', 'Sekcja zalicza się sama, gdy spędzisz na niej trochę czasu i dojdziesz do końca. Szybkie przewinięcie nie wystarczy. Kółkiem w spisie treści możesz ją zaznaczyć albo odznaczyć ręcznie. Postęp widać w spisie treści i na liście przedmiotów.'),
            ('Oznacz', 'Przycisk przy tytule sekcji. Oznaczone sekcje zbierają się w „Moje oznaczone”, na przykład trudne fragmenty do powtórki.'),
            ('Podkreślone pojęcia', 'Najedź albo stuknij, żeby zobaczyć definicję. Wszystkie pojęcia przedmiotu są na osobnej stronie z wyszukiwarką.'),
            ('Tabele z zasłoniętymi polami', 'Najpierw odpowiedz w myślach, potem kliknij pole. „Odsłoń wszystko” pokazuje całą tabelę.'),
            ('Powtórka na dziś', 'Najwyżej 10 pytań dziennie z lekcji, które już znasz. Strona sama wybiera, co i kiedy wraca. Przerwa niczego nie psuje, bo porcja zawsze jest tak samo mała.'),
            ('Sprawdź się', 'Wszystkie pytania z przedmiotu naraz, kiedy masz ochotę. Nieobowiązkowe.'),
            ('Tryb skupienia', 'Chowa menu i spis treści, zostaje sam tekst. Wyjście klawiszem Esc albo przyciskiem w rogu.'),
            ('Wygaszone pozycje', 'To zagadnienia z wymagań, których jeszcze tu nie ma: lekcja powstaje albo brakuje do niej materiałów. Nie liczą się do postępu, ale trzeba ich poszukać gdzie indziej.'),
            ('Etykiety źródeł', '„z wykładu”, „z zajęć”, „z podręcznika”, „spoza zajęć” mówią, skąd jest dany fragment. Treści spoza zajęć pomagają zrozumieć, ale nie muszą być na kolokwium.'),
        ]
        wzor = next((p for p in self.przedmioty if p['id'] == 'wzor' and p['lekcje']), None)
        tresc = f'''<div class="strona waska">
<div class="info ukryte" id="pierwszy-raz" style="margin:0 0 18px"><p>Ta strona pokazuje się raz, przy pierwszym wejściu do przedmiotu. Później znajdziesz ją w menu pod „Jak się uczyć”.</p></div>
<div class="naglowek-strony"><h1>Jak uczyć się z tych lekcji</h1><p class="mute">Lekcje są zbudowane wokół kilku sprawdzonych zasad uczenia się. Warto je znać, bo wtedy wiadomo, po co są pytania, schematy i ściągi.</p></div>
<ul class="zasady">{"".join(f'<li class="karta"><h2>{E(a)}</h2><p>{E(b)}</p></li>' for a, b in zasady)}</ul>
<h2 class="sh">Co jest w lekcjach</h2>
<div class="karta"><dl class="slownik" style="gap:0">{"".join(f'<div style="box-shadow:none;padding:8px 0;border-radius:0"><dt>{E(a)}</dt><dd>{E(b)}</dd></div>' for a, b in jak)}</dl></div>
{f'<p style="margin-top:18px">Jak to wygląda w praktyce, pokazuje <a href="p/wzor/{wzor["lekcje"][0]["slug"]}.html">przykładowa lekcja</a> o tych zasadach.</p>' if wzor else ''}
<div class="wazne" style="margin-top:30px"><h2>Twój postęp jest tylko w tej przeglądarce</h2>
<p>Strona nie ma kont ani logowania i nic nie wysyła na serwer. Przerobione sekcje, oznaczenia i oceny pytań zapisują się wyłącznie w przeglądarce, w której się uczysz.</p>
<ul><li>Na telefonie i na komputerze postęp jest osobny, dopóki go nie przeniesiesz.</li><li>Wyczyszczenie danych przeglądarki albo tryb prywatny (incognito) kasuje postęp.</li></ul>
<a class="btn drugi" href="ustawienia.html#przenies-postep">Przenieś postęp na inne urządzenie</a></div>
<div class="wiersz" style="margin-top:22px"><a class="btn" id="zaczynam" href="index.html">Rozumiem, zaczynam</a></div>
</div>'''
        self.strona('jak-sie-uczyc.html', 'Jak się uczyć', tresc, 'jak', 'jak')

    def strona_ustawien(self):
        MOT = [('morela', 'Morela', 'Ciepły, domyślny', "'Figtree'", ['#fbf6ef', '#f0a17c', '#e8875e']),
               ('sliwka', 'Śliwka', 'Miękki, pudrowy', "'Lexend'", ['#fffaf6', '#fbebe3', '#8e4a6b']),
               ('kakao', 'Kakao', 'Stonowany, kawowy', "'Manrope'", ['#f4eee6', '#3d2b22', '#dc9c3f']),
               ('szalwia', 'Szałwia', 'Spokojna zieleń', "'Manrope'", ['#f5f4ee', '#97b088', '#56704f']),
               ('zatoka', 'Zatoka', 'Piasek i morze', "'Lexend'", ['#f7f2ea', '#2f6d77', '#e3a77d']),
               ('swiateczny', 'Świąteczny', 'Na grudzień', "'Figtree'", ['#1f5a3c', '#b3262e', '#d4a64a'])]
        mot = ''.join(f'<button type="button" class="motyw" data-motyw-wybor="{k}" aria-pressed="false"><em>{"".join(f"<i style=\"background:{c}\"></i>" for c in kol)}</em><b style="font-family:{f},sans-serif">{n}</b><span>{o}</span></button>' for k, n, o, f, kol in MOT)
        tresc = f'''<div class="strona waska">
<div class="karta ukryte" id="import-qr" style="margin-bottom:20px"></div>
<div class="naglowek-strony"><h1>Ustawienia</h1><p class="mute">Zapisują się na tym urządzeniu, bez zakładania konta.</p></div>
<h2 class="sh">Motyw</h2><div class="motywy">{mot}</div>
<h2 class="sh">Tryb</h2><div class="seg" role="group" aria-label="Tryb"><button type="button" data-tryb="jasny">Jasny</button><button type="button" data-tryb="ciemny">Ciemny</button><button type="button" data-tryb="auto">Jak w systemie</button></div>
<h2 class="sh">Wielkość tekstu</h2><div class="seg" role="group" aria-label="Wielkość tekstu"><button type="button" data-rozmiar-wybor="s">Mniejszy</button><button type="button" data-rozmiar-wybor="m">Normalny</button><button type="button" data-rozmiar-wybor="l">Większy</button></div>
<p style="margin-top:14px;max-width:60ch">Tak wygląda zwykły tekst lekcji w wybranym rozmiarze. Freud opisywał osobowość jako układ trzech struktur: id, ego i superego.</p>
<h2 class="sh">Terminy</h2>
<label class="przelacznik"><input type="checkbox" id="odliczanie"><span>Pokazuj odliczanie dni do kolokwiów i egzaminów<br><span class="maly">Domyślnie wyłączone. Daty są zawsze widoczne, a licznik dni dla części osób bywa stresujący.</span></span></label>
<h2 class="sh" id="aplikacja">Aplikacja na telefon i komputer</h2>
<div class="karta"><div data-instalacja></div></div>
<h2 class="sh" id="przenies-postep">Przenieś postęp na inne urządzenie</h2>
<div class="wazne" style="margin-bottom:14px"><p><b>Postęp i ustawienia są zapisane tylko w tej przeglądarce.</b> Na telefonie i na komputerze są osobno, a wyczyszczenie danych przeglądarki je kasuje. Żeby mieć je na drugim urządzeniu albo zrobić kopię, użyj jednego z dwóch sposobów poniżej. Nic nie trafia na żaden serwer.</p><p class="ukryte" data-tylko-ios>Safari na iPhonie i iPadzie potrafi usunąć zapisany postęp, jeśli przez tydzień nie otwierasz strony. Aplikacji dodanej do ekranu początkowego to nie dotyczy, ale ma ona osobny postęp, więc najlepiej uczyć się od razu w niej albo przenieść postęp plikiem.</p></div>
<div class="przenies">
<div class="karta"><h3>Kodem QR</h3><p class="maly" style="margin:0">Najprościej, z komputera na telefon</p>
<ol><li>Na komputerze kliknij „Pokaż kod”.</li><li>Na telefonie otwórz aparat i skieruj go na kod.</li><li>Stuknij link, który pojawi się na ekranie telefonu.</li><li>Strona zapyta, czy wczytać postęp. Potwierdź.</li></ol>
<div id="qr-box" class="ukryte"></div>
<button type="button" class="btn" id="pokaz-qr">Pokaż kod</button></div>
<div class="karta"><h3>Plikiem</h3><p class="maly" style="margin:0">Działa między dowolnymi urządzeniami</p>
<ol><li>Kliknij „Eksportuj postęp”. Pobierze się mały plik <b>psychologia-panel-postep.json</b>.</li><li>Przenieś go na drugie urządzenie, na przykład wyślij sobie mailem albo wrzuć na Dysk Google.</li><li>Na drugim urządzeniu wejdź w Ustawienia i kliknij „Importuj z pliku”.</li><li>Wybierz ten plik i potwierdź.</li></ol>
<div class="wiersz"><button type="button" class="btn" id="eksport">Eksportuj postęp</button><button type="button" class="btn drugi" id="import">Importuj z pliku</button></div>
<input type="file" id="import-plik" accept=".json,application/json" hidden>
<div id="plik-info"></div></div>
</div>
<p class="maly" style="margin-top:14px">Przy przenoszeniu postęp z obu urządzeń się łączy: nic nie znika.</p>
<h2 class="sh">Wyczyść postęp</h2>
<p class="mute" style="max-width:62ch">Usuwa przerobione sekcje, oznaczenia, oceny pytań i wpisane odpowiedzi z tej przeglądarki.</p>
<button type="button" class="btn drugi" id="wyczysc">Wyczyść postęp…</button>
</div>'''
        self.strona('ustawienia.html', 'Ustawienia', tresc, 'ustawienia', 'ustawienia', skrypty=['qrcode.js'],
                    dane={'indeks': self.indeks(), 'pytania-id': self.pytania_id(wszystkie=True)})

    def strona_przedmiotu(self, p):
        archiwum = p.get('semestr') != self.aktualny
        lek = []
        for i, x in enumerate(p['plan']):
            l = x['lekcja']
            if l is None:
                opis = f'<span class="opis">{E(x["opis"])}</span>' if x['opis'] else ''
                lek.append(f'''<li><div class="poz widmo"><b><span class="nr">Lekcja {i + 1}</span>{E(x["tytul"])}</b><span class="widmo-stan">{WIDMA.get(x["stan"], "")}</span>{opis}</div></li>''')
                continue
            m = l['meta']
            lek.append(f'''<li><a class="poz" href="{l["slug"]}.html" data-lekcja="{l["slug"]}"><b><span class="nr">Lekcja {i + 1} · ok. {l["czas"]} min</span>{E(m["tytul"])}</b><span class="dalej" aria-hidden="true">›</span><span class="opis">{E(m.get("opis", ""))}<br><span class="maly">Zaktualizowano {data_pl(m["zaktualizowano"])}<span data-proc></span></span></span><span class="pasek"><i></i></span></a></li>''')
        brakuje = len(p['plan']) - len(p['lekcje'])
        npyt = len(self.pytania_dane([p]))
        term = self.terminy_html([p], z_nazwa=False)
        tresc = f'''<div class="strona">
<a class="wstecz" href="../../index.html">‹ Przedmioty</a>
{f'<div class="archiwum-info">Archiwum: {E(self.semestry[p["semestr"]]["nazwa"])}. Materiały mogą być nieaktualne.</div>' if archiwum else ''}
<div class="naglowek-strony"><h1>{E(p["nazwa"])}</h1>{f'<p class="mute">{E(p["opis"])}</p>' if p.get("opis") else ''}</div>
<div class="start"><div>
{f'<p class="mute plan-info">{f"Gotowe: {self.ile_lekcji(p)}. Wygaszone pozycje to reszta zakresu, której jeszcze tu nie ma." if p["lekcje"] else "Lekcje jeszcze powstają. Poniżej jest cały zakres."}</p>' if brakuje else ''}
<ul class="lekcje">{"".join(lek) or '<li><div class="poz nieaktywny"><b>Lekcje w przygotowaniu</b></div></li>'}</ul>
</div><div class="boczne">
{f'<div class="karta" data-karta-terminow><h2>Terminy</h2>{term}</div>' if term else ''}
{f'<div class="karta"><h2>Pojęcia</h2><p>Wszystkie definicje z lekcji tego przedmiotu, z wyszukiwarką.</p><a class="btn drugi" href="pojecia.html">Pojęcia ({len(p["pojecia"])})</a></div>' if p['pojecia'] else ''}
{f'<div class="karta"><h2>Sprawdź się</h2><p>Wszystkie pytania naraz, w losowej kolejności. Nieobowiązkowe.</p><a class="btn drugi" href="sprawdz.html">Pytania ({npyt})</a></div>' if npyt else ''}
</div></div></div>'''
        self.strona(f'p/{p["id"]}/index.html', p['nazwa'], tresc, 'przedmiot', 'start', opis=p.get('opis', ''), dane={'indeks': self.indeks()}, body_atr=f' data-przedmiot="{p["id"]}"')

    def strona_pojec(self, p):
        poj = sorted(p['pojecia'].items(), key=lambda kv: kv[1]['termin'].lower())
        pozycje = ''.join(f'<div id="p-{E(k)}"><dt>{E(v["termin"])}</dt><dd>{E(v["definicja"])}</dd><dd class="skad">Lekcja: <a href="{v["lekcja"]}.html">{E(v["krotki"])}</a></dd></div>' for k, v in poj)
        tresc = f'''<div class="strona waska">
<a class="wstecz" href="index.html">‹ {E(p["nazwa"])}</a>
<div class="naglowek-strony"><h1>Pojęcia</h1><p class="mute">{E(p["nazwa"])} · {len(poj)} {pl_liczba(len(poj), "pojęcie", "pojęcia", "pojęć")}</p></div>
<input class="szukaj" id="szukaj" type="search" placeholder="Szukaj pojęcia" aria-label="Szukaj pojęcia"><span class="maly" id="szukaj-wynik" style="margin-left:10px"></span>
<dl class="slownik">{pozycje or '<p class="mute">Pojęcia pojawią się razem z lekcjami.</p>'}</dl>
</div>'''
        self.strona(f'p/{p["id"]}/pojecia.html', f'Pojęcia: {p["nazwa"]}', tresc, 'pojecia', 'start')

    def strona_sprawdz(self, p):
        dane = {'pytania': self.pytania_dane([p]), 'lekcje': [{'slug': l['slug'], 'krotki': l['meta'].get('krotki', '')} for l in p['lekcje'] if any(not q['tylko_w_lekcji'] for q in l['pytania'])], 'przedmiotUrl': f'p/{p["id"]}/index.html'}
        tresc = f'''<div class="strona waska">
<a class="wstecz" href="index.html">‹ {E(p["nazwa"])}</a>
<div class="naglowek-strony"><h1>Sprawdź się</h1><p class="mute">Same pytania z lekcji, w losowej kolejności. Odpowiedz w myślach albo na piśmie, potem sprawdź i oceń, jak poszło. Oceny zapisują się tak samo jak w lekcjach.</p></div>
<div class="karta" id="quiz-ustawienia"></div>
<div id="quiz"></div>
</div>'''
        self.strona(f'p/{p["id"]}/sprawdz.html', f'Sprawdź się: {p["nazwa"]}', tresc, 'sprawdz', 'start', dane={'pytania-dane': dane, 'terminy-dane': self.terminy_dane()})

    def strona_powtorki(self):
        aktywne = self.terminy_dane()
        tresc = '''<div class="strona waska">
<a class="wstecz" href="index.html">‹ Przedmioty</a>
<div class="naglowek-strony"><h1>Powtórka na dziś</h1><p class="mute" id="powtorka-opis">Wracają tu pytania, na które była już odpowiedź w lekcji: trudne szybciej, dobrze znane rzadziej, a przed kolokwium częściej. Pytania z różnych lekcji są wymieszane.</p></div>
<div id="powtorka"></div>
<section class="karta ukryte" id="powtorka-tematy"><h2>Najsłabsze tematy</h2><p class="maly">Według ostatniej oceny każdego pytania. Kliknij, żeby wrócić do lekcji.</p><ul></ul></section>
<p class="maly" style="margin-top:22px">Najwyżej 10 pytań dziennie. Po przerwie nic się nie nawarstwia: następnego dnia też czeka najwyżej jedna porcja. Po ostatnim terminie przedmiotu jego pytania przestają wracać.</p>
</div>'''
        self.strona('powtorka.html', 'Powtórka na dziś', tresc, 'powtorka', 'start',
                    dane={'pytania-dane': self.pytania_dane([p for p in self.przedmioty if p['id'] in aktywne]), 'terminy-dane': aktywne})

    def strona_lekcji(self, p, l):
        m = l['meta']
        n = len(l['sekcje'])
        spis = ''.join(f'<li class="widmo"><a href="#{E(s["id"])}"><span>{E(s["tytul"])}<small>{WIDMA.get(s["widmo"], "")}</small></span></a></li>' if s['widmo'] is not None else f'<li data-sek="{E(s["id"])}"{" class=\"podstawa\"" if s.get("podstawa") else ""}><button type="button" class="st" aria-pressed="false" title="Zaznacz albo odznacz jako przerobioną"><span class="sr">Przerobiona: {E(s["tytul"])}</span></button><a href="#{E(s["id"])}"><span>{E(s["tytul"])}{"<small>podstawa, poza wymaganiami</small>" if s.get("podstawa") else ""}</span></a></li>' for s in l['spis'])
        zr = ''.join(f'<li>{E(z.get("opis", ""))} <span class="maly">({ZRODLA_TYPY.get(z.get("typ"), z.get("typ"))})</span></li>' for z in m.get('zrodla', []))
        zm = ''.join(f'<li><span class="mute">{data_krotka(z["data"])}.{z["data"][:4]}</span><span>{E(z["opis"])}</span></li>' for z in m.get('zmiany', []))
        npyt = len(l['pytania'])
        tresc = f'''<div class="postep-lekcji" aria-hidden="true"><i></i></div>
<div class="lek">
<nav class="spis" aria-label="Spis treści lekcji"><p class="maly">{E(m.get("krotki", ""))} · <span data-spis-nr>1/{n}</span></p><ol>{spis}</ol></nav>
<article class="tresc">
<header>
<a class="wstecz" href="index.html">‹ {E(p["nazwa"])}</a>
{f'<p class="nadtytul">{E(m["nadtytul"])}</p>' if m.get('nadtytul') else ''}
<h1>{E(m["tytul"])}</h1>
<div class="metryka"><span>ok. {l["czas"]} min</span><span>{n} {pl_liczba(n, "sekcja", "sekcje", "sekcji")}</span>{f'<span>{npyt} {pl_liczba(npyt, "pytanie", "pytania", "pytań")}</span>' if npyt else ''}<span>zaktualizowano {data_pl(m["zaktualizowano"])}</span><span data-postep-tekst></span></div>
<div class="narzedzia"><button type="button" class="chip" id="skupienie">{'<svg class="ik" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/></svg>'}Tryb skupienia</button><a class="chip" href="pojecia.html">Pojęcia przedmiotu</a></div>
<div class="spis-mobil"><button type="button" class="chip" id="spis-mobil"><svg class="ik" viewBox="0 0 24 24" aria-hidden="true"><path d="M9 6h11M9 12h11M9 18h11M4 6h.01M4 12h.01M4 18h.01"/></svg>Spis treści · <span data-spis-licznik>0/{n}</span></button></div>
</header>
<div class="wznow ukryte" id="wznow"></div>
{przetworz_tresc(l, [x["slug"] for x in p["plan"] if x["lekcja"] is None])}
<div class="koniec">
<div class="karta ukryte" id="do-powtorki"><h2>Te pytania sprawiły trudność</h2><p class="mute" data-wraca>Wrócą same w <a href="../../powtorka.html">Powtórce na dziś</a>, nie trzeba o nich pamiętać.</p><ul></ul></div>
{f'<div class="karta"><h2>Sprawdź się</h2><p>Wszystkie pytania z tej lekcji w losowej kolejności, bez tekstu dookoła. Dla chętnych.</p><a class="btn drugi" href="sprawdz.html?lekcja={l["slug"]}">Tryb pytań</a></div>' if npyt else ''}
<div class="karta"><h2>Źródła</h2><ul>{zr}</ul><p class="maly" style="margin-top:10px">Opracowanie studenckie, pisane własnymi słowami na podstawie powyższych źródeł. Fragmenty spoza zajęć są oznaczone.</p></div>
<div class="karta"><h2>Historia zmian</h2><ul class="zmiany">{zm}</ul></div>
</div>
</article>
</div>
<button type="button" class="wyjdz-skupienie" id="wyjdz-skupienie" title="Wyjdź z trybu skupienia (Esc)"><svg class="ik" viewBox="0 0 24 24" aria-hidden="true"><path d="M9 4v5H4M15 4v5h5M9 20v-5H4M15 20v-5h5"/></svg>Wyjdź z trybu skupienia</button>
<svg width="0" height="0" style="position:absolute" aria-hidden="true"><defs><marker id="grot" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0 0L10 5L0 10z" style="fill:var(--tekst)"/></marker></defs></svg>'''
        dane = {'terminy-dane': self.terminy_dane(), 'lekcja-dane': {'klucz': f'{p["id"]}/{l["slug"]}', 'tytul': m['tytul'], 'przedmiot': p['nazwa'], 'krotki': m.get('krotki', ''),
                                'pojecia': {k: {'termin': v['termin'], 'definicja': v['definicja']} for k, v in p['pojecia'].items() if k in l['uzycia']},
                                'pojeciaUrl': f'p/{p["id"]}/pojecia.html', 'zglaszanie': self.S.get('zglaszanie', {})}}
        self.strona(f'p/{p["id"]}/{l["slug"]}.html', m['tytul'], tresc, 'lekcja', 'start', opis=m.get('opis', ''), dane=dane)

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
        tresc = f'''<div class="strona waska"><div class="naglowek-strony"><h1>Co nowego</h1><p class="mute">Nowe lekcje i poprawki, od najnowszych.</p></div>
<div class="karta">{f'<ul class="nowosci zmiany">{lista}</ul>' if z else '<p class="mute">Na razie nic. Pierwsze lekcje są w przygotowaniu.</p>'}</div></div>'''
        self.strona('nowosci.html', 'Co nowego', tresc, 'nowosci', None)

    def strona_oznaczone(self):
        tresc = '''<div class="strona waska"><div class="naglowek-strony"><h1>Moje oznaczone</h1><p class="mute">Sekcje oznaczone przyciskiem „Oznacz” we wszystkich lekcjach.</p></div><div id="oznaczone"></div></div>'''
        self.strona('oznaczone.html', 'Moje oznaczone', tresc, 'oznaczone', None, dane={'indeks': self.indeks()})

    def strona_archiwum(self):
        bloki = []
        for s in self.P['semestry']:
            if s.get('aktualny'): continue
            ps = [p for p in self.przedmioty if p.get('semestr') == s['id'] and not p.get('ukryty')]
            bloki.append(f'<div class="grupa"><h2>{E(s["nazwa"])}</h2><ul class="lista">' + ''.join(f'<li><a class="poz" href="p/{p["id"]}/index.html"><b>{E(p["nazwa"])}</b><span class="dalej">›</span><span class="opis">{len(p["lekcje"])} {pl_liczba(len(p["lekcje"]), "lekcja", "lekcje", "lekcji")}</span></a></li>' for p in ps) + '</ul></div>')
        tresc = f'''<div class="strona waska"><div class="naglowek-strony"><h1>Poprzednie semestry</h1><p class="mute">Lekcje z zakończonych semestrów. Nie ma ich na stronie głównej, ale postęp i oznaczenia zostają.</p></div>
{"".join(bloki) or '<div class="karta"><p class="mute">Na razie jest tylko bieżący semestr.</p></div>'}</div>'''
        self.strona('archiwum.html', 'Poprzednie semestry', tresc, 'archiwum', None)

    def strona_404(self):
        tresc = '<div class="strona waska"><div class="naglowek-strony"><h1>Nie ma takiej strony</h1><p class="mute">Możliwe, że lekcja zmieniła adres albo jeszcze jej nie ma.</p></div><a class="btn" href="/psychologia-panel/index.html">Przejdź do przedmiotów</a></div>'
        self.strona('404.html', 'Nie ma takiej strony', tresc, 'brak', None)
        sc = os.path.join(WYJ, '404.html')
        t = open(sc, encoding='utf-8').read().replace('<head>\n', '<head>\n<base href="/psychologia-panel/">\n', 1)
        open(sc, 'w', encoding='utf-8').write(t)

    # ------------------------------------------------------------ pliki techniczne
    def manifest(self):
        m = {'name': self.S['nazwa'], 'short_name': self.S['nazwa_krotka'], 'description': self.S['opis'], 'lang': 'pl',
             'start_url': './index.html', 'scope': './', 'display': 'standalone', 'background_color': '#fbf6ef', 'theme_color': '#fbf6ef',
             'icons': [{'src': 'zasoby/ikony/ikona-192.png', 'sizes': '192x192', 'type': 'image/png'},
                       {'src': 'zasoby/ikony/ikona-512.png', 'sizes': '512x512', 'type': 'image/png'},
                       {'src': 'zasoby/ikony/ikona-maskable-512.png', 'sizes': '512x512', 'type': 'image/png', 'purpose': 'maskable'}]}
        self.zapisz('manifest.webmanifest', json.dumps(m, ensure_ascii=False, indent=1))

    def sw(self):
        lista = sorted(set(self.pliki) - {'404.html'})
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
  e.respondWith((async () => {
    const c = await caches.open(WERSJA);
    const z = await c.match(r, { ignoreSearch: true });
    if (z) return z;
    try {
      return await fetch(r);
    } catch (err) {
      if (r.mode === 'navigate') return (await c.match('./index.html')) || Response.error();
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

    def buduj(self):
        self.dzis = datetime.date.today().isoformat()
        h = hashlib.sha256()
        for r, _, fs in sorted(os.walk(ZASOBY)):
            for f in sorted(fs):
                with open(os.path.join(r, f), 'rb') as fh: h.update(fh.read())
        self.wersja = h.hexdigest()[:8]
        if os.path.isdir(WYJ): shutil.rmtree(WYJ)
        os.makedirs(WYJ)
        self.kopiuj_zasoby()
        self.strona_glowna(); self.strona_jak(); self.strona_ustawien()
        self.strona_nowosci(); self.strona_oznaczone(); self.strona_powtorki(); self.strona_archiwum(); self.strona_404()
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
        sys.exit(1 if b.problemy else 0)
    w = b.buduj()
    print(f'Zbudowano docs/ ({len(b.pliki)} plików, wersja {w}).')


if __name__ == '__main__':
    main()
