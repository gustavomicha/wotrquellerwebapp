"""Saca las fichas de los marcadores (img/marcas) y las cartas de Personaje (img/personajes).
Uso: python tools/marcadores.py <carpeta Mods/Images del Tabletop Simulator> <img/personajes de la v1> <reglamento EN en PDF>   (necesita Pillow y PyMuPDF)"""
import sys
from pathlib import Path
from PIL import Image, ImageDraw, ImageEnhance
M, P = Path(sys.argv[1]), Path(sys.argv[2]); R = Path(__file__).resolve().parent.parent / 'img'
ARR, ABA = (119, 27, 290, 199), (119, 223, 290, 394)  # las dos caras, en una hoja de 400 x 400
FICHAS = [('corrupcion', 'aekscorruptiontoken', ARR), ('avance', 'progresscounter', ARR), ('avance_desc', 'progresscounter', ABA), ('pv_l', 'aeksfreevp', ARR), ('pv_s', 'aeksshadowvp', ARR),
          ('anillo0', 'aekselvenring2', ARR), ('anillo1', 'aekselvenringjpg', ARR), ('anillo2', 'aekselvenring3', ARR), ('anillo_s', 'aekselvenringjpg', ABA)]
# _a: cara activa (celeste, o roja en la Sombra); _p: cara pasiva (gris). En el Norte y los Elfos vienen al revés.
FICHAS += [(f'{n}_{"pa"[(c == ARR) != (n in ("norte", "elfos"))]}', a, c) for n, a in (('enanos', 'aeksdwarves'), ('norte', 'aeksthenorth'), ('elfos', 'aekselvesjpg'), ('rohan', 'aeksrohan'), ('gondor', 'aeksgondor'), ('sureste', 'southronsandeaster'), ('isengard', 'aeksisengard'), ('sauron', 'aekssauron')) for c in (ARR, ABA) if n not in ('sauron', 'isengard', 'sureste') or c == ARR]
# El mod trae los escudos girados, y Rohan y el Norte distinto en cada cara. Los dejo todos como en el tablero, con lo de arriba en la esquina superior izquierda.
GIRO = {'sureste_a': 90, 'enanos_a': 180, 'enanos_p': 180, 'norte_a': 90, 'norte_p': 270, 'rohan_a': 180}
(R / 'marcas').mkdir(exist_ok=True); (R / 'personajes').mkdir(exist_ok=True)
for n, a, c in FICHAS:
    f = [x for x in M.iterdir() if a in x.name.lower()]; assert len(f) == 1, (a, f)
    i = Image.open(f[0]).convert('RGB'); s = i.width / 400
    i = i.crop([round(v * s) for v in c]).rotate(GIRO.get(n, 0)).resize((288, 288), Image.LANCZOS); m = Image.new('L', i.size); ImageDraw.Draw(m).rounded_rectangle((1, 1, 286, 286), 26, fill=255); i.putalpha(m)
    i.resize((96, 96), Image.LANCZOS).save(R / 'marcas' / f'{n}.webp', quality=88)
for j, k in enumerate('gimli trancos pippin legolas boromir merry aragorn gandalfB saruman brujo boca portadores gollum gandalf'.split()):
    for c in 'at': (R / 'personajes' / f'{k}_{c}.webp').write_bytes((P / f'{c}{j:02}.webp').read_bytes())
# La cara de Frodo es muy oscura para verse chica en el mapa: la aclaro.
i = Image.open(R / 'arte' / 'portadores.webp').convert('RGB').crop((20, 500, 390, 870)).resize((384, 384), Image.LANCZOS)
i = ImageEnhance.Contrast(ImageEnhance.Brightness(i).enhance(1.75)).enhance(1.12); m = Image.new('L', i.size); ImageDraw.Draw(m).ellipse((2, 2, 382, 382), fill=255); i.putalpha(m)
i.resize((128, 128), Image.LANCZOS).save(R / 'fichas' / 'portadores.webp', quality=88)
# Marcadores de control de Asentamiento: el mod no los trae, salen de la lista de componentes del reglamento (pág. 6).
import pymupdf
p = pymupdf.open(sys.argv[3])[5]
for n, r in (('control_l', (69, 707, 115, 753)), ('control_s', (151, 707, 197, 753))):
    x = p.get_pixmap(dpi=600, clip=pymupdf.Rect(*r)); i = Image.frombytes('RGB', (x.width, x.height), x.samples)
    t = i.width; q = Image.new('L', (t, t)); l = t * 0.655; ImageDraw.Draw(q).rounded_rectangle(((t - l) / 2, (t - l) / 2, (t + l) / 2, (t + l) / 2), t * 0.055, fill=255)
    i.putalpha(q.rotate(45, Image.BICUBIC)); i.resize((144, 144), Image.LANCZOS).save(R / 'marcas' / f'{n}.webp', quality=90)
# El escudo de los Elfos de la v1 salía de Rivendel, justo sobre el pliegue del tablero: uso el de Puertos Grises.
t = Image.open(R / 'tablero.webp').convert('RGB'); x, y, h = 393, 720, 21
t.crop((x - h, y - h, x + h, y + h)).resize((128, 128), Image.LANCZOS).save(R / 'naciones' / 'elfos.webp', quality=92)
