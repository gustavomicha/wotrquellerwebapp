"""Sirve la app en la red local: python tools/servir.py [puerto]
Acepta muchos pedidos juntos (el de Python solo encola 5 y la tablet pide unos 20 archivos a la vez)
y le pide al navegador que revise siempre si hay una versión nueva."""
import sys
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path

RAIZ = Path(__file__).resolve().parent.parent
PUERTO = int(sys.argv[1]) if len(sys.argv) > 1 else 8001


class Servidor(ThreadingHTTPServer):
    request_queue_size = 128
    daemon_threads = True


class Pedido(SimpleHTTPRequestHandler):
    protocol_version = 'HTTP/1.1'
    timeout = 20

    def end_headers(self):
        self.send_header('Cache-Control', 'no-cache')
        super().end_headers()

    def translate_path(self, path):  # nada que empiece con punto (.git)
        partes = path.split('?')[0].split('/')
        return super().translate_path('/no-existe' if any(p.startswith(('.', '%2e', '%2E')) for p in partes) else path)

    def log_message(self, *a):
        pass


print(f'Sirviendo {RAIZ} en el puerto {PUERTO}', flush=True)
Servidor(('0.0.0.0', PUERTO), partial(Pedido, directory=str(RAIZ))).serve_forever()
