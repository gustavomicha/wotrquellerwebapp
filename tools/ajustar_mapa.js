// Ajusta las posiciones del mapa esquemático para que las celdas que se tocan sean las regiones vecinas.
// node tools/ajustar_mapa.js [semilla] [segundos] → imprime costo y posiciones
const W = require('../tests/cargar.js');
const P0 = `eredluinnorte 10,10 forlindon 5,22 eredluin 16,22 puertos 10,33 harlindon 6,46 colinastorre 20,34 eredluinsur 18,47 comarca 28,38 evendim 27,22 arnor 40,14 quebradasnorte 40,25 gamos 36,32 bosqueviejo 30,46 bree 43,34 colinasviento 50,30 quebradassur 47,42 cardolan 39,50 minhiriath 30,60 tharbad 42,60 landasetten 53,18 angmar 53,8 montegram 63,10 gundabad 72,12 bosquetrolls 60,30 rivendel 67,27 vadosbruinen 66,36 pasoalto 73,32 puertatrasgos 78,26 acebeda 58,45 tbnorte 51,52 tbsur 51,62 moria 66,47 enedwaith 40,70 quebradarohan 53,71 druwaith 44,82 andrast 36,92 orthanc 60,67 vadosisen 60,76 helm 63,83 fangorn 68,66 oestemnet 71,76 edoras 74,85 folde 82,82 estemnet 82,72 parth 78,60 lorien 74,54 vallesombrio 77,47 nidoaguilas 82,18 antiguovado 84,28 carroca 91,20 camposgladios 83,38 rhosgobel 91,32 vsanduin 88,43 vmanduin 87,53 bnseptentrional 98,11 bnoccidental 99,20 brezal 108,10 bosque 108,20 viejocamino 104,29 estrechos 97,38 bnoriental 106,38 dolguldur 98,48 bnmeridional 108,49 erebor 118,11 valle 120,22 colinashierro 131,13 vallecarnen 130,29 rhuneste 148,28 rhunnorte 140,37 rhovseptentrional 116,38 vallecelduin 128,40 dorwseptentrional 132,50 rhovmeridional 119,53 dorwmeridional 132,61 rhunsur 149,62 pardasocc 94,60 pardasori 107,60 nadie 120,66 ceniza 138,72 emynocc 96,70 emynori 107,70 dagorlad 118,77 cienaga 104,77 druadan 90,82 minastirith 93,90 osgiliath 101,89 ithiliennorte 109,83 ithiliensur 110,94 lossarnach 92,98 pelargir 88,106 lamedon 76,99 erech 68,94 dolamroth 66,104 anfalas 54,98 morannon 126,82 minasmorgul 118,91 gorgoroth 129,92 baraddur 139,88 nurn 138,102 harondoroeste 100,108 harondoreste 112,106 umbar 96,118 cercanoharad 112,118 lejanoharad 128,118 khand 144,115`;
const ids = [], p = []; for (const m of P0.matchAll(/(\w+) (\d+),(\d+)/g)) { ids.push(m[1]); p.push([+m[2], +m[3]]); }
const faltan = Object.keys(W.VECINAS).filter((k) => !ids.includes(k)); if (faltan.length || ids.length !== Object.keys(W.VECINAS).length) throw new Error('faltan ' + faltan);
const n = ids.length, orig = p.map((q) => [...q]), adj = ids.map((a) => ids.map((b) => W.VECINAS[a].includes(b)));
let sem = +process.argv[2] || 1; const R = () => { sem = (sem * 1103515245 + 12345) & 0x7fffffff; return sem / 0x7fffffff; };
const RAD = 9.5;
// Largo de frontera entre i y cada otra celda, recortando un octógono por las mediatrices.
function bordes(i) {
  const [x, y] = p[i]; let poly = []; for (let k = 0; k < 12; k++) poly.push([x + RAD * Math.cos(k * Math.PI / 6), y + RAD * Math.sin(k * Math.PI / 6), -1]);
  const cerca = []; for (let j = 0; j < n; j++) if (j !== i) { const d = Math.hypot(p[j][0] - x, p[j][1] - y); if (d < 2 * RAD) cerca.push([d, j]); }
  cerca.sort((a, b) => a[0] - b[0]);
  for (const [, j] of cerca) {
    const [a, b] = p[j], nx = a - x, ny = b - y, c = (a * a + b * b - x * x - y * y) / 2, f = (q) => q[0] * nx + q[1] * ny - c, o = [];
    for (let k = 0; k < poly.length; k++) { const A = poly[k], B = poly[(k + 1) % poly.length], fa = f(A), fb = f(B); if (fa <= 0) o.push(A); if ((fa <= 0) !== (fb <= 0)) { const t = fa / (fa - fb), X = [A[0] + t * (B[0] - A[0]), A[1] + t * (B[1] - A[1])]; o.push(fa <= 0 ? [X[0], X[1], j] : [X[0], X[1], A[2]]); } }
    poly = o; if (!poly.length) break;
  }
  const L = {}; for (let k = 0; k < poly.length; k++) { const A = poly[k], B = poly[(k + 1) % poly.length]; if (A[2] >= 0) L[A[2]] = (L[A[2]] || 0) + Math.hypot(A[0] - B[0], A[1] - B[1]); }
  return L;
}
const costoDe = (i) => { const L = bordes(i); let c = 0; for (let j = 0; j < n; j++) if (j !== i) { const l = L[j] || 0; if (adj[i][j]) c += l >= 2 ? 0 : 6 - 2 * l; else if (l > 0.3) c += 1 + 0.25 * l; const d = Math.hypot(p[i][0] - p[j][0], p[i][1] - p[j][1]); if (d < 8.6) c += (8.6 - d) * 1.6; } const e = Math.hypot(p[i][0] - orig[i][0], p[i][1] - orig[i][1]); return c + 0.012 * e * e; };
const vec = (i, x, y) => { const l = []; for (let j = 0; j < n; j++) if (Math.hypot(p[j][0] - x, p[j][1] - y) < 24 || adj[i][j]) l.push(j); return l; };
const fin = Date.now() + 1000 * (+process.argv[3] || 40), t0 = Date.now(), cs = p.map((_, i) => costoDe(i)); let tot = cs.reduce((a, b) => a + b), mejor = tot, mp = p.map((q) => [...q]);
while (Date.now() < fin) {
  const T = 1.6 * (1 - (Date.now() - t0) / (fin - t0)) ** 2 + 0.01;
  for (let z = 0; z < 50; z++) {
    const i = Math.floor(R() * n), v = [...p[i]], s = 0.4 + 5 * R() ** 2, x = Math.max(4, Math.min(156, v[0] + (R() - 0.5) * 2 * s)), y = Math.max(4, Math.min(122, v[1] + (R() - 0.5) * 2 * s));
    const l = [...new Set([...vec(i, ...v), ...vec(i, x, y)])], a = l.reduce((q, j) => q + cs[j], 0); p[i] = [x, y]; const nue = l.map(costoDe), b = nue.reduce((q, j) => q + j, 0);
    if (b < a || R() < Math.exp((a - b) / T)) { l.forEach((j, k) => { cs[j] = nue[k]; }); tot += b - a; if (tot < mejor - 1e-6) { mejor = tot; mp = p.map((q) => [...q]); } } else p[i] = v;
  }
}
for (let i = 0; i < n; i++) p[i] = mp[i];
const sin = [], neg = []; for (let i = 0; i < n; i++) { const L = bordes(i); for (let j = i + 1; j < n; j++) { const l = L[j] || 0; if (adj[i][j] && l < 1) sin.push(ids[i] + '-' + ids[j]); if (!adj[i][j] && l > 0.3) neg.push(ids[i] + '-' + ids[j]); } }
console.log(JSON.stringify({ costo: +mejor.toFixed(1), sin, neg, pos: Object.fromEntries(ids.map((k, i) => [k, p[i].map((q) => +q.toFixed(1))])) }));
