#!/usr/bin/env python3
"""Kopiuje treści z folderu roboczego do repozytorium, ale lekcje tylko zatwierdzone.

Repozytorium jest publiczne, więc niesprawdzona lekcja nie może do niego trafić nawet jako plik źródłowy.

Użycie:
  python3 narzedzia/pobierz.py <folder tresci>                                 # skopiuj to, co wolno
  python3 narzedzia/pobierz.py <folder tresci> --zatwierdz osobowosc-konw/jung # zatwierdź obecną wersję i skopiuj

W publikacja.json każda lekcja ma skrót zatwierdzonej wersji. Gdy plik w folderze roboczym
zmieni się po zatwierdzeniu, na stronie zostaje poprzednia wersja do czasu ponownego zatwierdzenia.
Wartość „od-razu” oznacza lekcję, której poprawki publikujemy bez czekania.
"""
import glob, hashlib, json, os, re, shutil, sys

KAT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..'))
REJESTR = os.path.join(KAT, 'publikacja.json')


def main():
    arg = sys.argv[1:]
    if not arg: sys.exit(__doc__)
    zrodlo = arg[0].rstrip('/')
    zatwierdz = arg[arg.index('--zatwierdz') + 1:] if '--zatwierdz' in arg else []
    rejestr = json.load(open(REJESTR, encoding='utf-8'))
    lekcje = rejestr['lekcje']
    pliki = {}
    for f in sorted(glob.glob(f'{zrodlo}/*/*.html')):
        przedmiot, nazwa = f.split('/')[-2:]
        if not nazwa.startswith('_'): pliki[f'{przedmiot}/{re.sub(r"^[0-9]+-", "", nazwa[:-5])}'] = f
    for k in zatwierdz:
        if k not in pliki: sys.exit(f'Nie ma lekcji {k}. Są: {", ".join(pliki)}')

    for f in glob.glob(f'{zrodlo}/*.json') + glob.glob(f'{zrodlo}/*/plan.json'):
        cel = os.path.join(KAT, 'tresci', os.path.relpath(f, zrodlo))
        os.makedirs(os.path.dirname(cel), exist_ok=True)
        shutil.copyfile(f, cel)

    for k, f in pliki.items():
        skrot = hashlib.sha256(open(f, 'rb').read()).hexdigest()[:16]
        if k in zatwierdz and lekcje.get(k) != 'od-razu': lekcje[k] = skrot
        cel = os.path.join(KAT, 'tresci', os.path.relpath(f, zrodlo))
        if k not in lekcje:
            print(f'czeka na kontrolę:      {k}')
        elif lekcje[k] not in ('od-razu', skrot):
            print(f'zmieniona po kontroli:  {k} (na stronie zostaje poprzednia wersja)')
        elif not os.path.exists(cel) or open(cel, 'rb').read() != open(f, 'rb').read():
            shutil.copyfile(f, cel)
            print(f'skopiowana:             {k}')
        else:
            print(f'bez zmian:              {k}')
    json.dump(rejestr, open(REJESTR, 'w', encoding='utf-8'), ensure_ascii=False, indent=1)


if __name__ == '__main__':
    main()
