// Primero la red (nunca sirve versiones viejas); la copia guardada se usa solo sin conexión.
// Al instalarse baja todo, así la app instalada funciona sin internet desde el principio.
importScripts('archivos.js');
const CACHE = 'wotr2-v1', FUENTES = ['https://fonts.googleapis.com', 'https://fonts.gstatic.com'];
const LETRA = 'https://fonts.googleapis.com/css2?family=Marcellus&family=Marcellus+SC&display=swap'; // la misma de index.html

async function guardarTodo() {
  const c = await caches.open(CACHE), l = [...self.ARCHIVOS];
  const uno = async (u) => { const r = await fetch(u); if (r.ok) await c.put(u, r.clone()); return r; };
  const obrero = async () => { while (l.length) await uno(l.shift()).catch(() => {}); };
  await Promise.all([1, 2, 3, 4, 5, 6].map(obrero));
  try {
    const css = await (await uno(LETRA)).text();
    await Promise.all([...css.matchAll(/url\((https:[^)]+)\)/g)].map((m) => uno(m[1])));
  } catch { /* sin las fuentes también se puede jugar */ }
}
self.addEventListener('install', (e) => { self.skipWaiting(); e.waitUntil(guardarTodo()); });
self.addEventListener('activate', (e) => e.waitUntil(self.clients.claim()));
self.addEventListener('fetch', (e) => {
  const r = e.request, o = new URL(r.url).origin;
  if (r.method !== 'GET' || (o !== location.origin && !FUENTES.includes(o))) return;
  e.respondWith(fetch(r).then((res) => {
    if (res.ok || res.type === 'opaque') { const copia = res.clone(); caches.open(CACHE).then((c) => c.put(r, copia)); }
    return res;
  }).catch(() => caches.match(r, { ignoreSearch: o === location.origin, ignoreVary: true })));
});
