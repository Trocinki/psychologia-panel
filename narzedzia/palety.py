#!/usr/bin/env python3
"""Palety motywów. Liczy kolory z odcieni (OKLCH), sprawdza kontrast i wpisuje je do zasoby/app.css
między znaczniki PALETY. Uruchom po zmianie liczb poniżej, potem build.py.

Motyw zmienia tło, karty, górny i dolny pasek oraz przyciski. Kolory przedmiotów (.kol-*) są stałe we wszystkich
motywach, bo po nich rozpoznaje się przedmiot; skrypt tylko sprawdza, czy są czytelne na każdym tle.
"""
import math, re, sys
from pathlib import Path

CSS = Path(__file__).resolve().parent.parent / 'zasoby' / 'app.css'


def _rgb(L, C, h):
    a, b = C * math.cos(math.radians(h)), C * math.sin(math.radians(h))
    l, m, s = (L + .3963377774 * a + .2158037573 * b) ** 3, (L - .1055613458 * a - .0638541728 * b) ** 3, (L - .0894841775 * a - 1.291485548 * b) ** 3
    return (4.0767416621 * l - 3.3077115913 * m + .2309699292 * s, -1.2684380046 * l + 2.6097574011 * m - .3413193965 * s, -.0041960863 * l - .7034186147 * m + 1.707614701 * s)


def ok(L, C, h):
    """OKLCH → #rrggbb; za mocne nasycenie jest zmniejszane, aż kolor zmieści się w sRGB."""
    while C > 0 and not all(-.0005 <= x <= 1.0005 for x in _rgb(L, C, h)): C -= .002
    return '#' + ''.join('%02x' % round(255 * (12.92 * x if x <= .0031308 else 1.055 * x ** (1 / 2.4) - .055)) for x in (min(1, max(0, v)) for v in _rgb(L, max(C, 0), h)))


def jasnosc(k):
    v = [int(k[i:i + 2], 16) / 255 for i in (1, 3, 5)]
    v = [x / 12.92 if x <= .04045 else ((x + .055) / 1.055) ** 2.4 for x in v]
    return .2126 * v[0] + .7152 * v[1] + .0722 * v[2]


def kontrast(a, b):
    x, y = sorted((jasnosc(a), jasnosc(b)), reverse=True)
    return (x + .05) / (y + .05)


# Każdy motyw: odcień i nasycenie tła (h, c), odcień trybu ciemnego (hd, cd), pasek górny i dolny jasny i ciemny (L, C, h),
# przycisk główny jasny i ciemny (L, C, h), wyróżnienie (odcień).
MOTYWY = {
    'morela': dict(h=75, c=.016, hd=55, cd=.017, pasek=(.90, .046, 60), pasekD=(.40, .045, 52), akcent=(.80, .090, 52), akcentD=(.82, .080, 55), wyr=48),
    'piwonia': dict(h=15, c=.014, hd=12, cd=.026, pasek=(.875, .050, 5), pasekD=(.45, .062, 10), akcent=(.56, .100, 8), akcentD=(.83, .075, 5), wyr=8),
    'sliwka': dict(h=328, c=.018, hd=322, cd=.036, pasek=(.47, .070, 338), pasekD=(.37, .070, 325), akcent=(.47, .080, 338), akcentD=(.80, .080, 330), wyr=345),
    'lawenda': dict(h=295, c=.017, hd=282, cd=.032, pasek=(.855, .050, 295), pasekD=(.44, .065, 285), akcent=(.52, .085, 292), akcentD=(.83, .070, 295), wyr=292),
    'zatoka': dict(h=215, c=.015, hd=225, cd=.030, pasek=(.835, .040, 215), pasekD=(.40, .046, 222), akcent=(.48, .060, 220), akcentD=(.84, .055, 212), wyr=215),
    'swiateczny': dict(h=80, c=.012, hd=158, cd=.030, pasek=(.425, .075, 156), pasekD=(.355, .058, 156), akcent=(.50, .165, 24), akcentD=(.79, .105, 20), wyr=82),
}


def mieszaj(a, b, ile):
    """To samo, co color-mix(in srgb, a ile, b), ale policzone z góry: starsze przeglądarki nie znają color-mix."""
    return '#' + ''.join(f'{round(int(a[i:i + 2], 16) * ile + int(b[i:i + 2], 16) * (1 - ile)):02x}' for i in (1, 3, 5))


KS = (.45, .30)  # udział ki w średnim tonie schematów: jasny, ciemny
KS_MOTYW = (.45, .24)  # to samo na stronach bez przedmiotu
MARK = (.38, .28)  # udział wyróżnienia w tle znalezionych słów
MORZE = '#6aa3bd'  # to samo, co --morze w app.css


def paleta(m, ciemny):
    P = _paleta(m, ciemny)
    P['ks'] = mieszaj(P['ki'], P['k2'], KS_MOTYW[ciemny])
    P['woda'] = mieszaj(MORZE, P['tlo'], .22)
    P['linia'] = 'rgb(' + ' '.join(str(int(P['tekst'][i:i + 2], 16)) for i in (1, 3, 5)) + '/.13)'
    return P


def _paleta(m, ciemny):
    M = MOTYWY[m]; h, c, d, cd = M['h'], M['c'], M['hd'], M['cd']
    if ciemny:
        a = M['akcentD']
        P = {'tlo': ok(.235, cd, d), 'karta': ok(.30, cd * 1.25, d), 'pole': ok(.35, cd * 1.3, d), 'tekst': ok(.945, .012, d), 'mute': ok(.805, .03, d),
             'akcent': ok(*a), 'na-akcencie': ok(.2, .03, a[2]), 'wyroznienie': ok(.80, .10, M['wyr']), 'nki': ok(.235, cd, d), 'ki': ok(*a),
             'k1': ok(.355, cd * 1.3, d), 'k2': ok(.395, cd * 1.45, d)}
        b = M['pasekD']; P['naglowek-tlo'] = P['dol-tlo'] = ok(*b); P['naglowek-tekst'] = P['dol-tekst'] = P['tekst']; P['dol-mute'] = ok(.86, .03, b[2]); P['dol-wybrane'] = ok(min(b[0] + .1, .515), b[1], b[2])
        return P
    a, b = M['akcent'], M['pasek']
    P = {'tlo': ok(.952, c, h), 'karta': ok(.992, .005, h), 'pole': ok(.915, c * 1.25, h), 'tekst': ok(.265, .03, h), 'mute': ok(.455, .03, h),
         'akcent': ok(*a), 'na-akcencie': '#ffffff' if a[0] < .6 else ok(.25, .03, h), 'wyroznienie': ok(.72, .12, M['wyr']), 'nki': '#ffffff',
         'ki': ok(.455, max(a[1], .07), a[2]), 'k1': ok(.915, c * 1.5, b[2]), 'k2': ok(.87, .02 + c * 1.5, b[2])}
    ciemny_pasek = b[0] < .6
    P['naglowek-tlo'] = P['dol-tlo'] = ok(*b)
    P['naglowek-tekst'] = P['dol-tekst'] = '#ffffff' if ciemny_pasek else P['tekst']
    P['dol-mute'] = ok(.90, .03, b[2]) if ciemny_pasek else ok(.40, .035, b[2])
    P['dol-wybrane'] = ok(b[0] + .09, b[1], b[2]) if ciemny_pasek else P['karta']
    return P


def przedmioty(css, ciemny):
    """Stałe kolory przedmiotów z arkusza: {nazwa: (k1, k2, ki)}."""
    wz = (r'^html\[data-ciemny\] ' if ciemny else '^') + r'\.kol-(\w+)\{--k1:(#\w+);--k2:(#\w+);--ki:(#\w+)\}'
    return {x[0]: x[1:] for x in re.findall(wz, css, flags=re.M)}


def sprawdz(m, ciemny, P, przedm):
    zle = []
    def t(n, a, b, ile):
        if kontrast(a, b) < ile: zle.append(f'{m}{" ciemny" if ciemny else ""}: {n} {kontrast(a, b):.2f} < {ile}')
    for t1 in ('tlo', 'karta', 'pole', 'k1', 'k2'):
        t('tekst/' + t1, P['tekst'], P[t1], 7); t('mute/' + t1, P['mute'], P[t1], 4.6); t('ki/' + t1, P['ki'], P[t1], 4.5)
    t('przycisk', P['na-akcencie'], P['akcent'], 4.6); t('nki/ki', P['nki'], P['ki'], 4.6)
    t('górny pasek', P['naglowek-tekst'], P['naglowek-tlo'], 5); t('dolny pasek', P['dol-mute'], P['dol-tlo'], 4.6); t('zakładka', P['dol-tekst'], P['dol-wybrane'], 4.6)
    t('tekst/ks', P['tekst'], P['ks'], 4.5); t('tekst/woda', P['tekst'], P['woda'], 4.5)
    for n1 in ('tlo', 'karta'): t('tekst/znalezione słowo na ' + n1, P['tekst'], mieszaj(P['wyroznienie'], P[n1], MARK[ciemny]), 4.5)
    for n, (k1, k2, ki) in przedm.items():
        t(f'{n} tekst/ks', P['tekst'], mieszaj(ki, k2, KS[ciemny]), 4.5)
        if ciemny: t(f'{n} k1/karta', k1, P['karta'], 1.15); t(f'{n} k2/karta', k2, P['karta'], 1.3)  # pola schematów mają być widoczne na karcie
        for t1, b in (('k1', k1), ('k2', k2)): t(f'{n} tekst/{t1}', P['tekst'], b, 7); t(f'{n} mute/{t1}', P['mute'], b, 4.5)
        for t1 in ('tlo', 'karta', 'pole'): t(f'{n} ki/{t1}', ki, P[t1], 4.5 if t1 != 'pole' else 4)
        t(f'{n} nki/ki', P['nki'], ki, 4.5)
    return zle


def main():
    s, w, zle = CSS.read_text(encoding='utf-8'), [], []
    for ciemny in (0, 1):
        for m in MOTYWY:
            P = paleta(m, ciemny); zle += sprawdz(m, ciemny, P, przedmioty(s, ciemny))
            w.append(f'html[data-motyw={m}]{"[data-ciemny]" if ciemny else ""}{{{";".join(f"--{k}:{v}" for k, v in P.items())}}}')
    for ciemny in (0, 1):
        for n, (_, k2, ki) in przedmioty(s, ciemny).items(): w.append(f'{"html[data-ciemny] " if ciemny else ""}.kol-{n}{{--ks:{mieszaj(ki, k2, KS[ciemny])}}}')
    # próbki motywów do wyboru w okienku, na stronie głównej i w Ustawieniach: j- jasny, c- ciemny
    for m in MOTYWY:
        w.append(f'.probka-{m}{{' + ';'.join(f'--{"jc"[c]}-{n}:{paleta(m, c)[k]}' for c in (0, 1) for n, k in (('tlo', 'tlo'), ('pasek', 'naglowek-tlo'), ('karta', 'karta'), ('prz', 'akcent'))) + '}')
    if zle: print('Za słaby kontrast:', *zle, sep='\n  ')
    s, n = re.subn(r'(/\* PALETY:[^\n]*\n).*?(/\* KONIEC PALET \*/)', lambda x: x[1] + '\n'.join(w) + '\n' + x[2], s, flags=re.S)
    assert n == 1, 'brak znaczników PALETY w app.css'
    CSS.write_text(s, encoding='utf-8'); print(f'Motywy: {len(MOTYWY)}.')
    return 1 if zle else 0


if __name__ == '__main__': sys.exit(main())
