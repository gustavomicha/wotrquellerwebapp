// Saca del tablero el contorno real de cada región. Lo llama tools/tablero.py.
// Uso: node tools/tablero.js <pixeles.rgb> <ancho> <alto> <px por unidad> <salida js/plano.js>
// Unidades: la imagen completa mide 1500 de ancho. Cada región se inunda desde sus semillas hasta las líneas blancas o negras.
const fs = require('fs'), path = require('path');
const [, , crudo, An, Al, Esc, salida] = process.argv, w = +An, h = +Al, K = +Esc, P = fs.readFileSync(crudo);
require('../tests/cargar.js'); const W = globalThis.WOTR;
const X0 = 203, Y0 = 6, X1 = 1491, Y1 = 1023, F = 1.4; // recorte y escala del mapa de la app

const SEM = `forlindon 265,180 230,240;eredluinnorte 375,90;eredluin 385,190 330,190;puertos 330,222 330,300 370,240 310,290;harlindon 260,315 240,350 290,390
colinastorre 410,230 400,290;eredluinsur 440,320 370,420 380,360;comarca 460,212 460,280;evendim 440,120 430,190 470,162;arnor 460,60 530,95;quebradasnorte 540,155 600,130
gamos 530,190 540,230;bree 570,205 590,170;bosqueviejo 550,290;colinasviento 640,165 640,200;quebradassur 620,240 630,300;cardolan 560,340 500,330;minhiriath 460,430 390,470 450,530
tharbad 600,440 560,460;landasetten 590,105 660,125;angmar 540,60 580,60;montegram 650,60 650,25;gundabad 760,90 700,90 730,30;bosquetrolls 690,150 690,230;rivendel 770,125 740,190
vadosbruinen 730,215 730,270;pasoalto 770,220 785,195;puertatrasgos 830,180 820,215;antiguovado 860,162 875,200 850,232;nidoaguilas 830,115 860,145;carroca 893,112 905,205;rhosgobel 920,225 930,260
camposgladios 855,250 850,285;vallesombrio 860,310 870,340;acebeda 700,320 670,345;moria 790,262 760,330 810,310;tbnorte 680,378 740,375 740,410;tbsur 660,452 700,450;enedwaith 540,570 520,500
quebradarohan 620,540 620,580;orthanc 755,530 670,575 740,560;druwaith 560,625 540,665;andrast 520,720 420,850;vadosisen 645,606 790,565 660,628;helm 780,615 718,650;fangorn 770,430 800,520
oestemnet 860,560 820,625;edoras 845,655 888,630;folde 915,650 900,590;estemnet 900,500 900,560;parth 820,425 900,455;lorien 850,340 790,380;vsanduin 930,290 930,330;vmanduin 910,400 900,360
bnseptentrional 960,90 920,85 960,145;bnoccidental 935,160 960,195;brezal 1030,85 1040,155;bosque 1000,160 1050,200;viejocamino 960,212 1010,240;estrechos 980,270 980,315;bnoriental 1040,270 1050,315
dolguldur 975,345 960,415 1005,350;bnmeridional 1040,350 1030,400;erebor 1080,75 1075,150;valle 1125,190 1090,228;colinashierro 1160,90 1250,130;vallecarnen 1160,215 1185,260;rhunnorte 1290,270 1270,320
rhuneste 1400,280 1240,200 1348,195 1330,340;vallecelduin 1150,280 1200,310;rhovseptentrional 1090,265 1100,310;rhovmeridional 1110,395 1120,350;dorwseptentrional 1190,375 1200,335
dorwmeridional 1190,420 1230,470;nadie 1130,440 1170,490;pardasocc 960,435 990,480;pardasori 1050,465 1070,425;emynocc 990,520 970,560;emynori 1080,490 1050,540
dagorlad 1160,535 1165,585;ceniza 1220,520 1230,575;cienaga 1010,600 1040,620;ithiliennorte 1090,590 1100,670;ithiliensur 1090,740 1090,820;osgiliath 1010,645 1045,745 995,820
druadan 950,610 960,670;minastirith 1000,675 985,765;lossarnach 930,745 938,772;pelargir 890,840 950,850;lamedon 860,700 870,790;erech 760,700 720,700;anfalas 620,740 580,810
dolamroth 810,750 800,850;harondoroeste 920,920 1000,930;harondoreste 1080,870 1060,930;umbar 950,990 900,985;cercanoharad 1110,930 1020,1000 1060,955;lejanoharad 1170,925 1150,1016 1230,945
khand 1230,868 1180,890;nurn 1230,835 1150,820;gorgoroth 1190,770 1400,700 1350,680 1250,680 1310,780 1400,790;minasmorgul 1180,720 1150,750;morannon 1210,605 1130,640 1160,665;baraddur 1245,640 1310,640
rhunsur 1400,500 1340,560
vadosbruinen 752,230;tbnorte 765,380;rhovmeridional 1140,380;nadie 1112,430;emynori 1112,526;cercanoharad 1126,920;fangorn 800,525;emynocc 990,508;ceniza 1230,508
orthanc 735,506;eredluinsur 360,405 385,360;puertos 376,235;eredluinnorte 362,90;edoras 860,665;helm 730,665;erech 735,730;lossarnach 960,800;ithiliennorte 1112,640;ithiliensur 1112,790
tbsur 650,470 722,470 600,500;harlindon 330,390;minhiriath 480,400 430,470;colinashierro 1190,165;arnor 440,20;rhunsur 1300,480 1390,560;umbar 820,1015;evendim 470,205
khand 1371,870 1486,870;lejanoharad 1371,960 1486,960;rhuneste 1486,250;rhunsur 1486,500;gorgoroth 1486,700;colinashierro 1486,100
- 775,790 210,100 230,330 100,600 300,900 500,900 760,820 820,955 860,860 270,253 850,890 1290,420 650,900 240,420 360,460 560,800 800,1010`;
// Ilustraciones de Asentamientos y fuertes: pertenecen enteras a su región aunque tapen una línea.
const DIB = 'angmar 536,24,570,45;gundabad 709,42,742,76;rivendel 740,140,775,172;moria 772,281,804,314;comarca 450,226,483,244;puertos 331,244,363,275;lorien 817,355,849,386;dolguldur 961,364,993,396;bosque 1002,172,1035,205;erebor 1094,87,1126,119;valle 1093,198,1126,218;orthanc 678,527,711,559;helm 735,617,767,648;edoras 849,629,882,648;minastirith 974,695,1007,727;dolamroth 793,776,826,807;pelargir 906,822,939,842;morannon 1150,617,1182,648;baraddur 1268,612,1300,644;minasmorgul 1138,702,1170,733;umbar 842,973,873,1004;lejanoharad 1189,922,1224,942;vadosisen 670,601,703,622;osgiliath 994,787,1026,807';
// Rombos sueltos de los Pueblos (centro).
const ROM = 'eredluin 357,173;bree 576,170;carroca 907,150;colinashierro 1200,101;rhunnorte 1272,280;rhunsur 1312,498;tbnorte 690,399;tbsur 677,464;oestemnet 843,572;folde 911,606;lamedon 872,729;lossarnach 949,759;nurn 1201,828;cercanoharad 1038,995';
const CAJAS = '0,0,205,1034;238,18,430,77;757,16,1268,75;1277,18,1345,217;1355,18,1480,217;1407,346,1481,685;1264,836,1367,1017;1376,836,1481,1017;1063,956,1257,1017;1491,0,1500,1034;0,1023,1500,1034;0,0,1500,6';

const ids = Object.keys(W.VECINAS), num = {}; ids.forEach((r, i) => (num[r] = i + 1)); const MAR = 255;
const L = new Uint8Array(w * h), costo = new Uint8Array(w * h), blanco = new Uint8Array(w * h), negro = new Uint8Array(w * h);
// Una línea se nota porque es mucho más clara (o más negra) que lo que la rodea. Mar y ríos: azules.
const azul = new Uint8Array(w * h), claro = new Uint8Array(w * h), SUM = new Float64Array((w + 1) * (h + 1));
for (let y = 0; y < h; y++) { let f = 0; for (let x = 0; x < w; x++) { const i = y * w + x, r = P[i * 3], g = P[i * 3 + 1], b = P[i * 3 + 2], m = Math.min(r, g, b), M = Math.max(r, g, b);
  claro[i] = m; f += m; SUM[(y + 1) * (w + 1) + x + 1] = SUM[y * (w + 1) + x + 1] + f; blanco[i] = m > 150 && M - m < 60 ? 1 : 0; negro[i] = M < 48 ? 1 : 0; azul[i] = b > r + 28 && b > g - 12 ? 1 : 0; } }
const cr = new Uint8Array(w * h), rv = Math.round(4 * K);
for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
  const i = y * w + x, a = Math.max(0, x - rv), b = Math.min(w, x + rv + 1), c = Math.max(0, y - rv), d = Math.min(h, y + rv + 1), med = (SUM[d * (w + 1) + b] - SUM[c * (w + 1) + b] - SUM[d * (w + 1) + a] + SUM[c * (w + 1) + a]) / ((b - a) * (d - c));
  const M = Math.max(P[i * 3], P[i * 3 + 1], P[i * 3 + 2]), gris = M - claro[i] < 75 ? 1 : 0.5, li = Math.max(0, claro[i] - Math.max(med, 55) - 22) * gris, os = Math.max(0, 66 - M);
  cr[i] = Math.min(13, Math.round(Math.max(li / 7, os / 3.5)));
}
for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { let m = 0; for (let b = Math.max(0, y - 1); b <= Math.min(h - 1, y + 1); b++) for (let a = Math.max(0, x - 1); a <= Math.min(w - 1, x + 1); a++) if (cr[b * w + a] > m) m = cr[b * w + a]; costo[y * w + x] = m + 1; }
const caja = (a, b, c, d, f) => { for (let y = Math.max(0, Math.round(b * K)); y < Math.min(h, d * K); y++) for (let x = Math.max(0, Math.round(a * K)); x < Math.min(w, c * K); x++) f(y * w + x); };
const cola = Array.from({ length: 16 }, () => []);
const pon = (i, n) => { if (!L[i]) { L[i] = n; cola[1].push(i); } };
for (const c of CAJAS.split(';')) caja(...c.split(',').map(Number), (i) => (L[i] = MAR)); // no se expanden
for (const c of DIB.split(';')) { const [r, q] = c.split(' '); if (!num[r]) throw new Error(r); caja(...q.split(',').map(Number), (i) => pon(i, num[r])); }
const vistas = new Set();
for (const l of SEM.split(/[;\n]/)) { const [r, ...q] = l.trim().split(' '); if (r !== '-' && !num[r]) throw new Error('Región desconocida: ' + r); vistas.add(r); for (const c of q) { const [x, y] = c.split(',').map(Number); caja(x - 2, y - 2, x + 2, y + 2, (i) => pon(i, r === '-' ? MAR : num[r])); } }
for (const r of ids) if (!vistas.has(r)) throw new Error('Sin semilla: ' + r);
// Inundación por niveles: primero todo el terreno liso, y al final las líneas.
for (let n = 1; n < 16; n++) for (let q = 0; q < cola[n].length; q++) {
  const i = cola[n][q], x = i % w;
  for (const j of [x ? i - 1 : -1, x < w - 1 ? i + 1 : -1, i - w, i + w]) if (j >= 0 && j < w * h && !L[j] && (L[i] !== MAR || azul[j] || costo[j] > 2 || (x > 1200 * K && i / w > 362 * K && i / w < 480 * K))) { L[j] = L[i]; cola[Math.max(n, costo[j])].push(j); }
}

// Contacto entre regiones y cuánto de la línea es negra (infranqueable).
const toca = {}, R = Math.round(2.6 * K);
for (let y = R; y < h - R; y++) for (let x = R; x < w - R; x++) {
  const i = y * w + x, a = L[i]; if (!a || a === MAR) continue;
  for (const j of [i + R, i + R * w]) { const b = L[j]; if (!b || b === MAR || b === a) continue;
    const k = a < b ? a * 256 + b : b * 256 + a, t = (toca[k] = toca[k] || [0, 0]), paso = j === i + R ? 1 : w; let n = 0; for (let s = i - paso; s <= j + paso; s += paso) n += negro[s]; t[0]++; if (n >= 0.9 * K) t[1]++; }
}
const nom = (n) => ids[n - 1], real = new Set(), inf = { faltan: [], sobran: [], dudas: [] };
for (const a of ids) for (const b of W.VECINAS[a]) if (a < b) real.add(a + '-' + b);
const med = {}; for (const k in toca) { const q = [nom(k >> 8), nom(k & 255)].sort().join('-'), [n, z] = toca[k]; med[q] = { largo: n / R / K, libre: (n - z) / R / K }; }
for (const q of real) if (!med[q] || med[q].largo < 1) inf.faltan.push(q); else if (med[q].libre < 3) inf.dudas.push(`${q} (libre ${med[q].libre.toFixed(1)} de ${med[q].largo.toFixed(1)})`);
for (const q in med) if (!real.has(q) && med[q].libre > 2) inf.sobran.push(`${q} (libre ${med[q].libre.toFixed(1)} de ${med[q].largo.toFixed(1)})`);
console.log('vecinas en la lista:', real.size, '| se tocan en la imagen:', Object.keys(med).length);
console.log('en la lista pero no se tocan:', inf.faltan.join(', ') || 'ninguna'); console.log('en la lista con línea casi toda negra:', inf.dudas.join(', ') || 'ninguna'); console.log('se tocan con paso y no están en la lista:', inf.sobran.join(', ') || 'ninguna');

// Contornos: se sigue el borde de cada mancha y se simplifica.
const co = (x, y) => [((x / K - X0) * F), ((y / K - Y0) * F)];
function contornos(n) {
  const en = (x, y) => x >= 0 && y >= 0 && x < w && y < h && L[y * w + x] === n, usado = new Set(), l = [];
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (en(x, y) && !en(x, y - 1) && !usado.has(y * w + x)) {
    const p = []; let cx = x, cy = y, d = 0; const ini = [x, y];
    do { // la mancha queda a la derecha; vértices en las esquinas de los píxeles
      p.push([cx, cy]); if (d === 0) usado.add(cy * w + cx);
      const [dx, dy] = [[1, 0], [0, 1], [-1, 0], [0, -1]][d]; cx += dx; cy += dy;
      const der = [[0, 0], [-1, 0], [-1, -1], [0, -1]][d], izq = [[0, -1], [0, 0], [-1, 0], [-1, -1]][d];
      const a = en(cx + izq[0], cy + izq[1]), b = en(cx + der[0], cy + der[1]);
      if (a) d = (d + 3) % 4; else if (!b) d = (d + 1) % 4;
    } while (cx !== ini[0] || cy !== ini[1] || d !== 0);
    l.push(p);
  }
  const area = (p) => Math.abs(p.reduce((s, q, i) => { const z = p[(i + 1) % p.length]; return s + q[0] * z[1] - z[0] * q[1]; }, 0)) / 2 / K / K;
  return l.map((p) => [area(p), p]).filter(([a]) => a > 60).sort((a, b) => b[0] - a[0]).map(([, p]) => p);
}
function simple(p, tol) { // Douglas-Peucker
  const q = new Uint8Array(p.length), pila = [[0, p.length - 1]]; q[0] = q[p.length - 1] = 1;
  while (pila.length) { const [a, b] = pila.pop(); let m = 0, k = -1; const [x1, y1] = p[a], [x2, y2] = p[b], d = Math.hypot(x2 - x1, y2 - y1);
    for (let i = a + 1; i < b; i++) { const e = d < 1e-6 ? Math.hypot(p[i][0] - x1, p[i][1] - y1) : Math.abs((x2 - x1) * (y1 - p[i][1]) - (x1 - p[i][0]) * (y2 - y1)) / d; if (e > m) { m = e; k = i; } }
    if (m > tol) { q[k] = 1; pila.push([a, k], [k, b]); } }
  return p.filter((_, i) => q[i]);
}
const CEL = {}, tam = {}; for (const r of ids) { const c = contornos(num[r]); if (!c.length) throw new Error('Sin contorno: ' + r); CEL[r] = c.map((p) => 'M' + simple(p, 0.8 * K).map((q) => co(...q).map((v) => Math.round(v)).join(' ')).join('L') + 'z').join(''); tam[r] = c.length; }
console.log('en varias partes:', ids.filter((r) => tam[r] > 1).map((r) => r + ' ' + tam[r]).join(', ') || 'ninguna');

// Lugar de las figuras: un hueco de la región que tape lo menos posible el nombre, el dibujo y la línea.
const sucio = new Uint8Array(w * h); // 1 nombre, 2 dibujo
for (const c of DIB.split(';')) { const [a, b, d, e] = c.split(' ')[1].split(',').map(Number); caja(a - 10, b - 10, d + 10, e + 2, (i) => (sucio[i] = 2)); }
for (const c of ROM.split(';')) { const [x, y] = c.split(' ')[1].split(',').map(Number); caja(x - 10, y - 10, x + 10, y + 10, (i) => (sucio[i] = 2)); }
const lejos = Math.round(4 * K);
for (let y = lejos; y < h - lejos; y++) for (let x = lejos; x < w - lejos; x++) { const i = y * w + x; if (blanco[i] && !sucio[i] && [i - lejos, i + lejos, i - lejos * w, i + lejos * w, i - lejos - lejos * w, i + lejos + lejos * w].every((j) => L[j] === L[i])) for (let b = -3; b <= 3; b++) for (let a = -3; a <= 3; a++) sucio[i + a * 2 + b * 2 * w] = sucio[i + a * 2 + b * 2 * w] || 1; }
const POS = {}, dibujos = {}; for (const c of (DIB + ';' + ROM).split(';')) { const [r, q] = c.split(' '), v = q.split(',').map(Number); if (r !== 'vadosisen' && r !== 'osgiliath') dibujos[r] = v.length === 4 ? [(v[0] + v[2]) / 2, (v[1] + v[3]) / 2] : v; }
for (const r of ids) {
  const n = num[r]; let x0 = w, x1 = 0, y0 = h, y1 = 0, sx = 0, sy = 0, c = 0;
  for (let i = 0; i < w * h; i++) if (L[i] === n) { const x = i % w, y = (i / w) | 0; if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; sx += x; sy += y; c++; }
  sx /= c; sy /= c; const mx = dibujos[r] ? dibujos[r][0] * K : sx, my = dibujos[r] ? (dibujos[r][1] + 18) * K : sy; let mejor = null; const s = Math.round(2 * K);
  for (let y = y0; y <= y1; y += s) for (let x = x0; x <= x1; x += s) { if (L[y * w + x] !== n) continue; let p = 0;
    for (let v = -9; v <= 25; v += 3) for (let u = -24; u <= 24; u += 3) { const a = x + Math.round(u * K), b = y + Math.round(v * K), z = b * w + a, peso = v > 11 ? 0.45 : 1; if (a < 0 || b < 0 || a >= w || b >= h || L[z] !== n) p += 4 * peso; else if (sucio[z] === 1) p += 1.8 * peso; else if (sucio[z] === 2) p += 0.9 * peso; }
    p += Math.hypot(x - mx, y - my) / K * 0.12; if (!mejor || p < mejor[0]) mejor = [p, x, y]; }
  POS[r] = co(mejor[1], mejor[2]).map(Math.round);
}
POS.gorgoroth = [1612, 1006]; // a la derecha de la Marca de Mordor, para no taparla
const BAN = {}; for (const r in dibujos) BAN[r] = co(dibujos[r][0] * K, dibujos[r][1] * K).map(Math.round);
const t = (o) => '{\n' + Object.keys(o).map((k) => `    ${k}: ${JSON.stringify(o[k])},`).join('\n') + '\n  }';
fs.writeFileSync(salida, `// Generado por tools/tablero.py a partir de la imagen del tablero. No editar a mano.
(function (W) {
  W.TABLERO = { img: 'img/tablero.webp', an: ${Math.round((X1 - X0) * F)}, al: ${Math.round((Y1 - Y0) * F)} };
  // Dónde van las figuras de cada región.
  W.POS = ${t(POS)};
  // Centro del dibujo de cada Asentamiento, para marcar quién lo controla.
  W.BANDERA = ${t(BAN)};
  // Contorno de cada región.
  W.CELDAS = ${t(CEL)};
})(typeof window !== 'undefined' ? (window.WOTR = window.WOTR || {}) : (globalThis.WOTR = globalThis.WOTR || {}));
`);
