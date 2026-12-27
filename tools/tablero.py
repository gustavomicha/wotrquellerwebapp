"""Arma el mapa de la app con la imagen del tablero del mod de Tabletop Simulator.
Uso: python tools/tablero.py <imagen del tablero>
Deja img/tablero.webp (recortada) y js/plano.js (contornos y lugares, con tools/tablero.js)."""
import subprocess
import sys
import tempfile
from pathlib import Path

from PIL import Image

Image.MAX_IMAGE_PIXELS = None
RAIZ = Path(__file__).resolve().parent.parent
X0, Y0, X1, Y1 = 203, 6, 1491, 1023  # el mismo recorte que en tablero.js, con la imagen a 1500 de ancho
im = Image.open(sys.argv[1]).convert('RGB')
u = im.size[0] / 1500
corte = im.crop([round(v * u) for v in (X0, Y0, X1, Y1)])
corte.resize((3864, round(3864 * corte.size[1] / corte.size[0])), Image.LANCZOS).save(RAIZ / 'img/tablero.webp', quality=80, method=6)
K = 3
chica = im.resize((1500 * K, round(im.size[1] / u * K)), Image.LANCZOS)
with tempfile.TemporaryDirectory() as d:
    crudo = Path(d) / 'tablero.rgb'
    crudo.write_bytes(chica.tobytes())
    subprocess.run(['node', str(RAIZ / 'tools/tablero.js'), str(crudo), str(chica.size[0]), str(chica.size[1]), str(K), str(RAIZ / 'js/plano.js')], check=True)
print('tablero.webp:', (RAIZ / 'img/tablero.webp').stat().st_size // 1024, 'KB')
