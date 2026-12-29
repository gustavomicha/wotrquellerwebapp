// Lo que se dibuja sobre el tablero: fichas, retratos, marcas y flechas.
(function (W) {
  const D = (W.DIB = {}), POS = W.POS;
  const COL = (D.COL = { gondor: '#8fb0cf', rohan: '#a3c388', norte: '#a5cdd6', elfos: '#bcd9ae', enanos: '#c3a27f', sauron: '#c98f82', isengard: '#e3cf83', sureste: '#e2ae72' });
  D.PJ = { gandalf: 'Gandalf', trancos: 'Trancos', boromir: 'Boromir', legolas: 'Legolas', gimli: 'Gimli', merry: 'Meriad.', pippin: 'Peregr.', aragorn: 'Aragorn', gandalfB: 'Gandalf', saruman: 'Saruman', brujo: 'R. Brujo', boca: 'Boca' };
  D.FUERTE = { gondor: '#2f6296', rohan: '#3f7a2c', norte: '#2b7f90', elfos: '#4c8a3b', enanos: '#74502c', sauron: '#8a1c14', isengard: '#a68412', sureste: '#b4631a' };

  // --- Marcadores impresos en el tablero: dónde está cada pista y cada casilla ---
  D.PISTAS = { com: [779, 20, 704, 72], pv: [30, 1331, 568, 72], anL: [54, 21, 259, 72], anS: [1207, 1336, 262, 72], pol: [1684, 483, 92, 460], guia: [1619, 20, 164, 270], grupo: [1507, 20, 92, 270], mordor: [1386, 936, 164, 112] };
  const MORDOR = [[1412, 972], [1438, 1010], [1481, 1025], [1526, 1015], [1521, 968], [1476, 968]], CAJA_POL = [[1730, 899], [1730, 797], [1730, 697], [1730, 598]];
  const marca = (k, x, y, t = 34) => `<image href="img/marcas/${k}.webp" x="${x - t / 2}" y="${y - t / 2}" width="${t}" height="${t}"/>`;
  function marcadores(S) {
    const o = [], C = S.com, M = W.enMordor(S), par = (a, b, y, pos) => { // dos fichas en la misma pista: si coinciden, se corren un poco
      const [xa, xb] = [pos(a.v), pos(b.v)], d = xa === xb ? 9 : 0; o.push(marca(b.k, xb + d, y + d), marca(a.k, xa - d, y - d)); };
    const com = (v) => 917 + 44.8 * Math.min(12, v), pv = (v) => (v ? 167 + 44.1 * (Math.min(10, v) - 1) : 62);
    if (M) o.push(marca('corrupcion', com(C.corrupcion), 56)); else par({ v: C.avance, k: C.oculta ? 'avance' : 'avance_desc' }, { v: C.corrupcion, k: 'corrupcion' }, 56, com);
    par({ v: W.pv(S, 'S'), k: 'pv_s' }, { v: W.pv(S, 'PL'), k: 'pv_l' }, 1367, pv);
    for (let i = 0; i < 3; i++) { // sin ficha, se tapa el dibujo impreso para que se note que falta
      const a = 191 + 45 * i, b = 1347 + 44.7 * i;
      o.push(i < S.anillos.pl ? marca('anillo' + i, a, 57) : `<circle cx="${a}" cy="57" r="13" fill="#8dbcc3" stroke="#4f8790" stroke-width="1.5"/>`);
      o.push(i < S.anillos.s ? marca('anillo_s', b, 1372) : `<path d="M${b} 1353l14 19-14 19-14-19z" fill="#b4562b" stroke="#7a2f14" stroke-width="1.5"/>`);
    }
    for (const p of [0, 1, 2, 3]) {
      const l = [...W.LIBRES, ...W.OSCURAS].filter((n) => S.nac[n].paso === p), c = l.length > 6 ? 3 : 2, t = c === 3 ? 26 : l.length > 4 ? 27 : 33, f = Math.ceil(l.length / c);
      l.forEach((n, i) => { const y = Math.floor(i / c), en = y === f - 1 ? l.length - c * y : c; o.push(marca(`${n}_${S.nac[n].activa ? 'a' : 'p'}`, CAJA_POL[p][0] + (i % c - (en - 1) / 2) * (t + 3), CAJA_POL[p][1] + (y - (f - 1) / 2) * (t + 3), t)); });
    }
    const g = W.guia(S); o.push(`<image href="img/personajes/${g}_a.webp" x="1635" y="34" width="132" height="240"/>`);
    C.companeros.forEach((p, i) => o.push(retrato(p, 1553 + (i % 2 ? 17 : -17), 118 + 37 * Math.floor(i / 2), p === g ? '#d9a92f' : '#1767ac', 16)));
    if (M) { const [x, y] = MORDOR[C.mordor]; o.push(retrato('portadores', x, y, C.oculta ? '#d9a92f' : '#e0341f', 19)); }
    return o.join('');
  }
  // --- Dónde va cada ficha: adentro de su región, sin pisar otras y tapando lo menos posible el Asentamiento y su nombre ---
  const G = 3, V = 156, grilla = {}; // cuánta superficie de la región hay en cada rectángulo cerca de POS (tabla de sumas)
  const ANCLA = { osgiliath: [1166, 1050] };
  const ancla = (r) => ANCLA[r] || [POS[r][0], POS[r][1] + 8];
  function suma(r) {
    if (grilla[r]) return grilla[r];
    const T = W.CELDAS[r].split('M').slice(1).map((t) => t.match(/-?[\d.]+/g).map(Number)), [cx, cy] = ancla(r), x0 = cx - V, y0 = cy - V, n = Math.ceil((2 * V) / G), A = new Int32Array((n + 1) * (n + 1));
    for (let j = 0; j < n; j++) {
      const y = y0 + (j + 0.5) * G, c = []; // cruces del contorno con esta fila
      for (const p of T) for (let i = 0, k = p.length - 2; i < p.length; k = i, i += 2) if ((p[i + 1] > y) !== (p[k + 1] > y)) c.push(((p[k] - p[i]) * (y - p[i + 1])) / (p[k + 1] - p[i + 1]) + p[i]);
      c.sort((a, b) => a - b); let fila = 0;
      for (let i = 0; i < n; i++) { const x = x0 + (i + 0.5) * G; let m = 0; while (m < c.length && c[m] < x) m++; if (m % 2 && !Object.values(D.PISTAS).some(([a, b, w, h]) => x > a && x < a + w && y > b && y < b + h)) fila++; A[(j + 1) * (n + 1) + i + 1] = A[j * (n + 1) + i + 1] + fila; }
    }
    return (grilla[r] = { A, n, x0, y0 });
  }
  const afuera = (g, x0, y0, x1, y1) => { // superficie del rectángulo que cae afuera de la región
    const q = (v, o) => Math.max(0, Math.min(g.n, Math.round((v - o) / G))), a = q(x0, g.x0), b = q(x1, g.x0), c = q(y0, g.y0), d = q(y1, g.y0), n = g.n + 1;
    return Math.max(0, (x1 - x0) * (y1 - y0) - (g.A[d * n + b] - g.A[c * n + b] - g.A[d * n + a] + g.A[c * n + a]) * G * G);
  };
  const cruce = (a, b) => Math.max(0, Math.min(a[2], b[2]) - Math.max(a[0], b[0])) * Math.max(0, Math.min(a[3], b[3]) - Math.max(a[1], b[1]));
  // piezas: por cada una, sus formas posibles [{ rects, w, h }]. Devuelve centro y forma de cada una.
  function acomodar(r, piezas) {
    const g = suma(r), [cx, cy] = ancla(r), q = W.BANDERA[r], fijas = q ? [[[q[0] - 27, q[1] - 27, q[0] + 27, q[1] + 27], 0.3], [[q[0] - 50, q[1] + 27, q[0] + 50, q[1] + 52], 0.14]] : [], puestas = [], sale = [];
    let total = 0;
    for (const formas of piezas) {
      let mejor = null;
      formas.forEach((f, v) => {
        for (let dx = -126; dx <= 126; dx += 6) for (let dy = -126; dy <= 126; dy += 6) {
          const x = cx + dx, y = cy + dy; let n = Math.hypot(dx, dy) * 2 + v * 15 + (f.pena || 0);
          for (const [a, b, c, d] of f.rects) {
            const R = [x + a, y + b, x + c, y + d]; n += afuera(g, ...R) * 1.6 + afuera(g, x + a * 1.35, y + b * 1.35, x + c * 1.35, y + d * 1.35) * 0.35;
            for (const [F, peso] of fijas) n += cruce(R, F) * peso;
            for (const P of puestas) n += cruce(R, P) * 4;
            if (mejor && n >= mejor.n) break;
          }
          if (!mejor || n < mejor.n) mejor = { n, x, y, v };
        }
      });
      sale.push(mejor); total += mejor.n; for (const [a, b, c, d] of formas[mejor.v].rects) puestas.push([mejor.x + a - 2, mejor.y + b - 2, mejor.x + c + 2, mejor.y + d + 2]);
    }
    return { sale, total };
  }
  const memo = new Map();
  const COM = [{ rects: [[-21, -21, 27, 25]], w: 48, h: 46 }];
  // Todo lo que hay en una región: [{ x, y, h }] para los ejércitos y, si está, el lugar de la Comunidad.
  D.lugares = (r, S) => {
    const m = S.mapa[r] || {}, s = S.sitio[r], l = [], com = !W.enMordor(S) && S.com.lugar === r;
    if (s) l.push([s.t, s.b, true]); for (const b of ['PL', 'S']) if (m[b] && !W.esVacia(m[b])) l.push([m[b], b, false]);
    if (!l.length && !com) return { l: [] };
    const k = r + JSON.stringify(l) + com; if (memo.has(k)) return memo.get(k);
    const F = l.map(([t, b, e]) => formas(t, b, e)), pz = com ? [...F, COM] : F, uno = acomodar(r, pz); let o = uno.sale;
    if (pz.length > 1) { const dos = acomodar(r, [...pz].reverse()); if (dos.total < uno.total) o = dos.sale.reverse(); }
    const res = { l: F.map((f, i) => ({ x: o[i].x, y: o[i].y, h: f[o[i].v].h_, rects: f[o[i].v].rects })), com: com ? [o[F.length].x, o[F.length].y] : null };
    if (memo.size > 600) memo.clear(); memo.set(k, res); return res;
  };

  // --- Mapa: la imagen del tablero va aparte; acá, los contornos que se tocan y los cambios de dueño ---
  D.fijo = () => `<g id="celdas">${Object.keys(W.CELDAS).map((r) => `<path class="celda" data-r="${r}" d="${W.CELDAS[r]}"/>`).join('')}</g><g>${Object.keys(D.PISTAS).map((k) => { const [x, y, w, h] = D.PISTAS[k]; return `<rect class="pista" data-r="@${k}" x="${x}" y="${y}" width="${w}" height="${h}" rx="5"/>`; }).join('')}</g>`;
  const bandera = (r, S) => { // solo si lo tiene quien no lo tenía al empezar
    const A = W.asentamiento(r), q = W.BANDERA[r]; if (!A || !q || W.controla(S, r) === A.bando) return '';
return `<g transform="translate(${q[0]} ${q[1]})"><image href="img/marcas/${A.bando === 'PL' ? 'control_s' : 'control_l'}.webp" x="-29" y="-29" width="58" height="58"/></g>`;
  };

  // --- Fichas ---
  const retrato = (k, x, y, c, R = 17) => `<g transform="translate(${x} ${y})"><image href="img/fichas/${k}.webp" x="${-R}" y="${-R}" width="${2 * R}" height="${2 * R}"/><circle r="${R}" fill="none" stroke="${c}" stroke-width="5"/><circle r="${R}" fill="none" stroke="#fff" stroke-width="2"/></g>`;
  // Una ficha puede armarse de varias formas: Líderes abajo o al costado, y personajes abajo o al costado, de a 1, 2 o 3 por fila.
  function formas(t, b, enc) {
    const l = [W.nLid(t) ? `${W.nLid(t)}L` : '', t.naz ? `${t.naz}Nz` : ''].filter(Boolean), n = W.nU(t), o = [];
    for (const lidLado of l.length && n ? [false, true] : [false]) for (const pjLado of t.pj.length && (n || l.length) ? [false, true] : [false]) for (const fila of [3, 2, 1]) if (fila <= Math.max(1, t.pj.length)) o.push(armar(t, b, enc, l, lidLado, pjLado, fila));
    if (t.pj.length) for (const pjLado of n || l.length ? [false, true] : [false]) for (const lidLado of l.length && n ? [false, true] : [false]) o.push(armar(t, b, enc, l, lidLado, pjLado, 3, true)); // apretada: caras encimadas y sin nombre
    return o;
  }
  function armar(t, b, enc, lid, lidLado, pjLado, fila, junta) {
    const n = W.nU(t), g = W.regs(t), e = W.elis(t), nac = W.nacionesDe(t), som = b === 'S', osc = som ? '#3a1512' : '#0c2f50', p = [], rects = []; let ancho = 0, Y = 0;
    if (n) {
      const w = (ancho = g && e ? 76 : 44); let q = 1;
      p.push(`<rect x="0" y="0" width="${w}" height="26" rx="5" fill="${som ? '#8a1c14' : '#1b4f80'}" stroke="${enc ? '#f0c040' : '#fff'}" stroke-width="${enc ? 4 : 2}"/>`);
      const par = (v, m) => { p.push(`<text x="${q + 14}" y="20">${v}</text>${m ? `<path d="M${q + 30} 5l7 8-7 8-7-8z" fill="#f3d98a"/>` : `<circle cx="${q + 30}" cy="13" r="5.5" fill="#fff"/>`}`); q += 34; };
      if (g) par(g, false); if (e) par(e, true);
      nac.forEach((k, i) => p.push(`<rect x="${(w / nac.length) * i}" y="24" width="${w / nac.length}" height="7" fill="${D.FUERTE[k]}" stroke="#fff" stroke-width="1"/>`));
      rects.push([-1, -1, w + 1, 32]); Y = 33;
    }
    // Líderes y Nazgûl
    const an = lid.map((s) => 10 + s.length * 8.5), tot = an.reduce((s, x) => s + x + 2, -2);
    if (lid.length) {
      const medio = ancho / 2; let x = lidLado ? ancho + 3 : (ancho ? medio : tot / 2) - tot / 2, y = lidLado ? 4 : Y;
      lid.forEach((s, i) => { p.push(`<rect x="${x}" y="${y}" width="${an[i]}" height="18" rx="4" fill="${osc}"/><text class="li" x="${x + an[i] / 2}" y="${y + 14}">${s}</text>`); rects.push([x, y, x + an[i], y + 18]); if (lidLado && lid.length > 1) y += 19; else x += an[i] + 2; });
      Y = Math.max(Y, lidLado ? y + 18 : y + 20);
    }
    // Personajes, con su cara y su nombre
    if (t.pj.length) {
      const der = Math.max(ancho, ...rects.map((q) => q[2])), nom = t.pj.map((k) => 8 + D.PJ[k].length * 7), paso = junta ? 24 : Math.max(44, ...nom) + 2, alto = junta ? 38 : 46, f = Math.min(fila, t.pj.length), filas = Math.ceil(t.pj.length / f);
      let x0 = pjLado ? der + 3 : (ancho ? ancho / 2 : rects.length ? (rects[0][0] + der) / 2 : 0) - (f * paso) / 2, y0 = pjLado ? Math.min(0, (Y - alto * filas) / 2) : Y + 2;
      t.pj.forEach((k, i) => { const j = Math.floor(i / f), en = j === filas - 1 ? t.pj.length - f * j : f, X = x0 + (f * paso) / 2 + (i % f - (en - 1) / 2) * paso, y = y0 + alto * j, w = nom[i];
        if (junta) { p.push(retrato(k, X, y + 18, som ? '#c4231a' : '#1767ac')); rects.push([X - 19, y - 1, X + 19, y + 37]); return; }
        p.push(retrato(k, X, y + 18, som ? '#c4231a' : '#1767ac') + `<rect x="${X - w / 2}" y="${y + 29}" width="${w}" height="15" rx="4" fill="${osc}"/><text class="li" style="font-size:13px" x="${X}" y="${y + 41}">${D.PJ[k]}</text>`); rects.push([X - 20, y - 2, X + 20, y + 30], [X - w / 2, y + 29, X + w / 2, y + 44]); });
    }
    // El origen pasa al centro, así al agrandarse de lejos crece parejo.
    const x0 = Math.min(...rects.map((q) => q[0])), y0 = Math.min(...rects.map((q) => q[1])), w = Math.max(...rects.map((q) => q[2])) - x0, h = Math.max(...rects.map((q) => q[3])) - y0, cx = x0 + w / 2, cy = y0 + h / 2;
    return { pena: junta ? 600 : 0, h_: `<g transform="translate(${-cx} ${-cy})">${p.join('')}</g>`, rects: rects.map((q) => [q[0] - cx, q[1] - cy, q[2] - cx, q[3] - cy]) };
  }
  // Todo lo que cambia: dueños, fichas, Comunidad, marcas y flechas.
  D.vivo = (S, { aros = [], flechas = [], opciones = [], mias = false } = {}) => {
    const o = [];
    for (const r of opciones) o.push(`<path class="aro op" d="${W.CELDAS[r]}"/>`);
    for (const r of aros) o.push(`<path class="aro ${mias ? '' : 'som'}" d="${W.CELDAS[r]}"/>`);
    for (const r of Object.keys(POS)) o.push(bandera(r, S));
    o.push('<g class="fic">');
    const centro = {};
    for (const r of Object.keys(POS)) {
      const L = D.lugares(r, S).l; if (L.length) centro[r] = [L[L.length - 1].x, L[L.length - 1].y];
      for (const q of L) o.push(`<g transform="translate(${q.x} ${q.y})"><g class="esc">${q.h}</g></g>`);
    }
    o.push('</g>');
    o.push(marcadores(S));
    if (!W.enMordor(S)) { const [x, y] = D.lugares(S.com.lugar, S).com; o.push(`<g transform="translate(${x} ${y})"><g class="esc">${retrato('portadores', 0, 0, S.com.oculta ? '#d9a92f' : '#e0341f', 20)}<g transform="translate(16 14)"><circle r="10" fill="#2c2524" stroke="#f3d98a" stroke-width="1.5"/><text y="5.5" text-anchor="middle" font-size="16" font-weight="600" fill="#f3d98a">${S.com.avance}</text></g></g></g>`); }
    for (const [a, b] of flechas) if (a !== b) {
      const A = centro[a] || POS[a], B = centro[b] || POS[b], d = Math.hypot(B[0] - A[0], B[1] - A[1]), u = [(B[0] - A[0]) / d, (B[1] - A[1]) / d], p = [A[0] + u[0] * 26, A[1] + u[1] * 26], q = [B[0] - u[0] * 30, B[1] - u[1] * 30];
      o.push(`<path class="fle ${mias ? 'mia' : ''}" d="M${p}L${q}" opacity=".8"/><path d="M${B[0] - u[0] * 12} ${B[1] - u[1] * 12}L${q[0] - u[1] * 17} ${q[1] + u[0] * 17}L${q[0] + u[1] * 17} ${q[1] - u[0] * 17}z" fill="${mias ? '#1767ac' : '#c4231a'}"/>`);
    }
    return o.join('');
  };
})(window.WOTR = window.WOTR || {});
