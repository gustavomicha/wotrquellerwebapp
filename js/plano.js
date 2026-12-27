// El dibujo del mapa: un esquema propio, no una copia del tablero. Cada región es una celda alrededor de su punto.
// Las posiciones salen de tools/ajustar_mapa.js, que hace coincidir las celdas que se tocan con las regiones vecinas.
(function (W) {
  const POS = (W.POS = {});
  for (const m of 'eredluinnorte 187,108 forlindon 40,237 eredluin 201,198 puertos 109,288 harlindon 56,460 colinastorre 196,285 eredluinsur 215,448 comarca 274,321 evendim 287,220 arnor 398,127 quebradasnorte 428,226 gamos 375,346 bosqueviejo 293,405 bree 457,317 colinasviento 517,254 quebradassur 510,392 cardolan 361,457 minhiriath 299,599 tharbad 387,539 landasetten 517,164 angmar 523,76 montegram 611,60 gundabad 731,55 bosquetrolls 603,261 rivendel 685,233 vadosbruinen 668,317 pasoalto 752,333 puertatrasgos 770,249 acebeda 630,397 tbnorte 534,475 tbsur 463,580 moria 698,450 enedwaith 388,692 quebradarohan 484,663 druwaith 416,809 andrast 362,914 orthanc 571,659 vadosisen 579,746 helm 603,830 fangorn 754,699 oestemnet 728,786 edoras 779,857 folde 854,813 estemnet 839,719 parth 780,616 lorien 724,548 vallesombrio 782,484 nidoaguilas 818,69 antiguovado 857,238 carroca 912,169 camposgladios 837,381 rhosgobel 916,321 vsanduin 899,443 vmanduin 884,538 bnseptentrional 1007,59 bnoccidental 995,144 brezal 1137,101 bosque 1078,167 viejocamino 1039,282 estrechos 988,369 bnoriental 1075,393 dolguldur 983,479 bnmeridional 1078,492 erebor 1222,118 valle 1200,212 colinashierro 1327,154 vallecarnen 1303,291 rhuneste 1458,277 rhunnorte 1400,382 rhovseptentrional 1161,384 vallecelduin 1284,402 dorwseptentrional 1314,499 rhovmeridional 1183,535 dorwmeridional 1324,599 rhunsur 1485,620 pardasocc 936,610 pardasori 1071,587 nadie 1201,659 ceniza 1370,674 emynocc 966,707 emynori 1094,699 dagorlad 1206,755 cienaga 1036,768 druadan 940,805 minastirith 925,892 osgiliath 1004,928 ithiliennorte 1114,840 ithiliensur 1086,974 lossarnach 876,963 pelargir 897,1055 lamedon 715,1065 erech 650,1008 dolamroth 633,1092 anfalas 522,1001 morannon 1333,858 minasmorgul 1158,928 gorgoroth 1327,946 baraddur 1507,929 nurn 1322,1031 harondoroeste 996,1103 harondoreste 1094,1080 umbar 982,1205 cercanoharad 1115,1186 lejanoharad 1274,1209 khand 1442,1176'.matchAll(/(\w+) (\d+),(\d+)/g)) POS[m[1]] = [+m[2], +m[3]];
  const ids = Object.keys(POS), RAD = 98;
  // Recorta un círculo por las mediatrices con las celdas cercanas. Cada lado recuerda con quién limita.
  function celda(i) {
    const [x, y] = POS[i]; let poly = [];
    for (let k = 0; k < 20; k++) poly.push([x + RAD * Math.cos((k * Math.PI) / 10), y + RAD * Math.sin((k * Math.PI) / 10), null]);
    const cerca = ids.filter((j) => j !== i).map((j) => [Math.hypot(POS[j][0] - x, POS[j][1] - y), j]).filter((q) => q[0] < 2 * RAD).sort((a, b) => a[0] - b[0]);
    for (const [, j] of cerca) {
      const [a, b] = POS[j], nx = a - x, ny = b - y, c = (a * a + b * b - x * x - y * y) / 2, f = (q) => q[0] * nx + q[1] * ny - c, o = [];
      for (let k = 0; k < poly.length; k++) {
        const A = poly[k], B = poly[(k + 1) % poly.length], fa = f(A), fb = f(B);
        if (fa <= 0) o.push(A);
        if ((fa <= 0) !== (fb <= 0)) { const t = fa / (fa - fb); o.push([A[0] + t * (B[0] - A[0]), A[1] + t * (B[1] - A[1]), fa <= 0 ? j : A[2]]); }
      }
      poly = o;
    }
    return poly;
  }
  const CEL = (W.CELDAS = {}), n1 = (v) => v.toFixed(1);
  W.FRONTERAS = { paso: [], cierre: [], costa: [] }; // tramos dibujados: se cruza, no se cruza, borde del mapa
  const toca = new Set();
  for (const i of ids) {
    const p = celda(i); CEL[i] = 'M' + p.map((q) => n1(q[0]) + ' ' + n1(q[1])).join('L') + 'Z';
    p.forEach((A, k) => {
      const B = p[(k + 1) % p.length], j = A[2], s = `M${n1(A[0])} ${n1(A[1])}L${n1(B[0])} ${n1(B[1])}`, l = Math.hypot(A[0] - B[0], A[1] - B[1]);
      if (!j) W.FRONTERAS.costa.push(s);
      else if (i < j) { if (W.VECINAS[i].includes(j)) { W.FRONTERAS.paso.push(s); if (l > 8) toca.add(i + j); } else W.FRONTERAS.cierre.push(s); }
      else if (W.VECINAS[i].includes(j) && l > 8) toca.add(j + i);
    });
  }
  // Vecinas que en el dibujo no se tocan: se unen con una línea de puntos.
  W.PUENTES = []; for (const i of ids) for (const j of W.VECINAS[i]) if (i < j && !toca.has(i + j)) W.PUENTES.push([i, j]);
})(typeof window !== 'undefined' ? (window.WOTR = window.WOTR || {}) : (globalThis.WOTR = globalThis.WOTR || {}));
