"""Rehace archivos.js: la lista de lo que sw.js guarda al instalar, para jugar sin conexión.
Correr después de agregar o sacar archivos: python tools/archivos.py"""
import json, re
from pathlib import Path
R = Path(__file__).resolve().parent.parent
sobra = re.compile(r'^img/dados/[sl]\d\d\.webp$')
l = ['./', 'manifest.webmanifest'] + sorted(p for d in ('css', 'js', 'img') for f in (R / d).rglob('*') if f.is_file() for p in [f.relative_to(R).as_posix()] if not sobra.match(p))
(R / 'archivos.js').write_text('// Generado por tools/archivos.py\nself.ARCHIVOS = ' + json.dumps(l, indent=0) + ';\n', encoding='utf-8')
print(len(l), 'archivos')
