"""Recorta las caras redondas del mapa (img/fichas) a partir de los retratos.  Uso: python tools/fichas.py (necesita Pillow)"""
from pathlib import Path
from PIL import Image, ImageDraw
R = Path(__file__).resolve().parent.parent / 'img'
CARA = {'gandalf': (122, 185, 86), 'trancos': (110, 140, 108), 'boromir': (92, 183, 90), 'legolas': (135, 165, 82), 'gimli': (92, 108, 88), 'merry': (85, 72, 48),
        'pippin': (122, 78, 56), 'aragorn': (110, 185, 88), 'gandalfB': (68, 190, 66), 'saruman': (110, 165, 108), 'brujo': (105, 170, 100), 'boca': (165, 55, 54)}
(R / 'fichas').mkdir(exist_ok=True)
def ficha(k, origen, x, y, r):
    i = Image.open(origen).convert('RGB').crop((x - r, y - r, x + r, y + r)).resize((384, 384), Image.LANCZOS)
    m = Image.new('L', (384, 384)); ImageDraw.Draw(m).ellipse((2, 2, 382, 382), fill=255); i.putalpha(m)
    i.resize((128, 128), Image.LANCZOS).save(R / 'fichas' / f'{k}.webp', quality=86)
for k, v in CARA.items(): ficha(k, R / 'retratos' / f'{k}.webp', *v)
ficha('portadores', R / 'arte' / 'portadores.webp', 200, 690, 190)
