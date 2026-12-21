"""Generuje ikony aplikacji (PNG) do zasoby/ikony/. Uruchamiane raz; wymaga Pillow."""
from PIL import Image, ImageDraw, ImageFont
import os
OUT = os.path.join(os.path.dirname(__file__), '..', 'zasoby', 'ikony')
FONT = '/usr/share/fonts/truetype/dejavu/DejaVuSerif-Bold.ttf'
TLO, ZNAK, KREM = (240, 161, 124), (43, 37, 32), (251, 246, 239)

def rysuj(rozm, maskable=False, zaokr=True):
    s = rozm * 4
    im = Image.new('RGBA', (s, s), (0, 0, 0, 0))
    d = ImageDraw.Draw(im)
    if maskable:
        d.rectangle([0, 0, s, s], fill=TLO)
        skala = 0.46
    else:
        d.rounded_rectangle([0, 0, s - 1, s - 1], radius=int(s * 0.22) if zaokr else 0, fill=TLO)
        skala = 0.62
    f = ImageFont.truetype(FONT, int(s * skala))
    bb = d.textbbox((0, 0), 'ψ', font=f)
    w, h = bb[2] - bb[0], bb[3] - bb[1]
    d.text(((s - w) / 2 - bb[0], (s - h) / 2 - bb[1] - s * 0.01), 'ψ', font=f, fill=ZNAK)
    return im.resize((rozm, rozm), Image.LANCZOS)

rysuj(192).save(os.path.join(OUT, 'ikona-192.png'))
rysuj(512).save(os.path.join(OUT, 'ikona-512.png'))
rysuj(512, maskable=True).save(os.path.join(OUT, 'ikona-maskable-512.png'))
a = rysuj(180, zaokr=False); bg = Image.new('RGB', a.size, TLO); bg.paste(a, mask=a); bg.save(os.path.join(OUT, 'apple-touch-icon.png'))
rysuj(64).save(os.path.join(OUT, 'favicon-64.png'))
print('ok')
