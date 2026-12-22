"""Tworzy narzedzia/odmiana.json: pary końcówek, którymi różnią się formy tego samego słowa (np. „a|ii”: teoria, teorii).
Wyszukiwarka uznaje dwa słowa za odmianę tego samego, gdy mają wspólny początek i taką parę końcówek.

Uruchamia się rzadko, np. po dodaniu nowego przedmiotu. Potrzebuje słownika: pip install morfeusz2
Zwykłe budowanie strony (build.py) korzysta z gotowego pliku i niczego nie wymaga."""
import collections, html, json, os, re, unicodedata
import morfeusz2

KAT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..'))
ILE = 2400
CZASOWNIK = ('fin', 'inf', 'praet', 'impt', 'imps', 'ger', 'pact', 'ppas')

def norm(s):
    s = unicodedata.normalize('NFD', s.lower().replace('ł', 'l'))
    return ''.join(c for c in s if not unicodedata.combining(c))

slowa = set()
for r, _, fs in os.walk(os.path.join(KAT, 'tresci')):
    for f in fs:
        if not f.endswith('.html'): continue
        t = open(os.path.join(r, f), encoding='utf-8').read()
        t = re.sub(r'<script(?![^>]*id="meta").*?</script>', ' ', t, flags=re.S)
        slowa.update(re.findall(r'[^\W\d_]{3,}', html.unescape(re.sub(r'<[^>]+>', ' ', t)).lower()))

M = morfeusz2.Morfeusz(expand_tags=False)
lematy = set()
for w in slowa:
    for _, _, (forma, lemat, znacznik, *_r) in M.analyse(w):
        klasa = znacznik.split(':')[0]
        if forma.lower() == w and klasa in ('subst', 'adj', 'adv', 'num') + CZASOWNIK:
            lematy.add((lemat, 'czas' if klasa in CZASOWNIK else klasa))

pary = collections.Counter()
for lemat, klasa in sorted(lematy):
    wolno = CZASOWNIK if klasa == 'czas' else ('subst', 'depr') if klasa == 'subst' else (klasa,)
    formy = {norm(x[0]) for x in M.generate(lemat) if x[2].split(':')[0] in wolno and x[0].isalpha() and not x[0].lower().startswith(('nie', 'naj'))}
    waga = 1 if klasa == 'czas' else 12  # czasownik ma dużo więcej form, a szuka się głównie rzeczowników i przymiotników
    formy = sorted(formy)
    for i, a in enumerate(formy):
        for b in formy[i + 1:]:
            n = len(os.path.commonprefix([a, b]))
            if n >= 2: pary[tuple(sorted((a[n:], b[n:])))] += waga

wynik = collections.defaultdict(list)
for (a, b), _ in sorted(pary.items(), key=lambda x: (-x[1], x[0]))[:ILE]: wynik[a].append(b)
with open(os.path.join(KAT, 'narzedzia', 'odmiana.json'), 'w', encoding='utf-8') as f:
    json.dump({k: ' '.join(sorted(v)) for k, v in sorted(wynik.items())}, f, ensure_ascii=False, indent=0)
print(f'{len(slowa)} słów, {len(lematy)} haseł, {len(pary)} par końcówek, zapisano {ILE}')
