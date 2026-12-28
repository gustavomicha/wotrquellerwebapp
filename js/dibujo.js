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
  // Lugar para la figura de la Comunidad: adentro de la región, sin tapar el Asentamiento ni las tropas.
  const puntos = {}, dentro = (r, x, y) => {
    const T = (puntos[r] = puntos[r] || W.CELDAS[r].split('M').slice(1).map((t) => t.match(/-?[\d.]+/g).map(Number))); let si = false;
    for (const p of T) for (let i = 0, j = p.length - 2; i < p.length; j = i, i += 2) if ((p[i + 1] > y) !== (p[j + 1] > y) && x < ((p[j] - p[i]) * (y - p[i + 1])) / (p[j + 1] - p[i + 1]) + p[i]) si = !si;
    return si;
  };
  D.sitioCom = (r, S) => {
    const [px, py] = POS[r], q = W.BANDERA[r], l = [S.sitio[r] && S.sitio[r].t, S.mapa[r] && S.mapa[r].PL, S.mapa[r] && S.mapa[r].S].filter((t) => t && !W.esVacia(t));
    const medio = Math.max(0, ...l.map((t) => Math.max(W.regs(t) && W.elis(t) ? 38 : 22, 20 * Math.min(3, t.pj.length) + 6))) + 29, alto = l.reduce((s, t) => s + (W.nU(t) ? 34 : 4) + (W.nLid(t) || t.naz ? 20 : 0) + 48 * Math.ceil(t.pj.length / 3), 0);
    let mejor = null;
    for (let dx = -114; dx <= 114; dx += 6) for (let dy = -114; dy <= 114; dy += 6) {
      const x = px + dx, y = py + dy; let n = Math.hypot(dx, dy) * 0.25;
      for (let a = 0; a < 12; a++) if (!dentro(r, x + 21 * Math.cos(a * 0.5236), y + 21 * Math.sin(a * 0.5236))) n += 30;
      if (l.length && Math.abs(dx) < medio && dy > -30 && dy < alto + 14) n += 110;
      if (q && Math.abs(x - q[0]) < 44 && Math.abs(y - q[1]) < 42) n += 14;
      if (q && Math.abs(x - q[0]) < 58 && y > q[1] + 20 && y < q[1] + 64) n += 10; // el nombre impreso
      if (!mejor || n < mejor[2]) mejor = [x, y, n];
    }
    return mejor;
  };

  // --- Mapa: la imagen del tablero va aparte; acá, los contornos que se tocan y los cambios de dueño ---
  D.fijo = () => `<g id="celdas">${Object.keys(W.CELDAS).map((r) => `<path class="celda" data-r="${r}" d="${W.CELDAS[r]}"/>`).join('')}</g><g>${Object.keys(D.PISTAS).map((k) => { const [x, y, w, h] = D.PISTAS[k]; return `<rect class="pista" data-r="@${k}" x="${x}" y="${y}" width="${w}" height="${h}" rx="5"/>`; }).join('')}</g>`;
  const bandera = (r, S) => { // solo si lo tiene quien no lo tenía al empezar
    const A = W.asentamiento(r), q = W.BANDERA[r]; if (!A || !q || W.controla(S, r) === A.bando) return '';
return `<g transform="translate(${q[0]} ${q[1]})"><image href="img/dados/${A.bando === 'PL' ? 'S_O' : 'L_W'}.webp" x="-17" y="-17" width="34" height="34"/><rect x="-17" y="-17" width="34" height="34" rx="5" fill="none" stroke="#fff" stroke-width="3"/></g>`;
  };

  // --- Fichas ---
  const retrato = (k, x, y, c, R = 17) => `<g transform="translate(${x} ${y})"><image href="img/fichas/${k}.webp" x="${-R}" y="${-R}" width="${2 * R}" height="${2 * R}"/><circle r="${R}" fill="none" stroke="${c}" stroke-width="5"/><circle r="${R}" fill="none" stroke="#fff" stroke-width="2"/></g>`;
  function ficha(t, b, x, y, enc, dx = 0) {
    const n = W.nU(t), g = W.regs(t), e = W.elis(t), nac = W.nacionesDe(t), c = b === 'S' ? '#8a1c14' : '#1b4f80', p = [];
    if (n) {
      const w = g && e ? 76 : 44; let q = x - w / 2 + 1;
      p.push(`<rect x="${x - w / 2}" y="${y}" width="${w}" height="26" rx="5" fill="${c}" stroke="${enc ? '#f0c040' : '#fff'}" stroke-width="${enc ? 4 : 2}"/>`);
      const par = (v, m) => { p.push(`<text x="${q + 14}" y="${y + 20}">${v}</text>${m ? `<path d="M${q + 30} ${y + 5}l7 8-7 8-7-8z" fill="#f3d98a"/>` : `<circle cx="${q + 30}" cy="${y + 13}" r="5.5" fill="#fff"/>`}`); q += 34; };
      if (g) par(g, false); if (e) par(e, true);
      nac.forEach((k, i) => p.push(`<rect x="${x - w / 2 + (w / nac.length) * i}" y="${y + 24}" width="${w / nac.length}" height="7" fill="${D.FUERTE[k]}" stroke="#fff" stroke-width="1"/>`));
    }
    const l = [W.nLid(t) ? `${W.nLid(t)}L` : '', t.naz ? `${t.naz}Nz` : ''].filter(Boolean);
    const filas = []; for (const s of l) { const u = filas[filas.length - 1]; if (u && (u + ' ' + s).length < 11) filas[filas.length - 1] += ' ' + s; else filas.push(s); }
    let Y = y + (n ? 32 : 4);
    for (const s of filas) { const w = 10 + s.length * 8.5; p.push(`<rect x="${x - w / 2}" y="${Y}" width="${w}" height="18" rx="4" fill="${b === 'S' ? '#3a1512' : '#0c2f50'}"/><text class="li" x="${x}" y="${Y + 14}">${s}</text>`); Y += 19; }
    for (let i = 0; i < t.pj.length; i += 3) { // retratos, de a tres por fila
      const f = t.pj.slice(i, i + 3); f.forEach((k, m) => { const X = x + dx + (m - (f.length - 1) / 2) * 52, w = 8 + D.PJ[k].length * 7.5;
        p.push(retrato(k, X, Y + 19, b === 'S' ? '#c4231a' : '#1767ac') + `<rect x="${X - w / 2}" y="${Y + 30}" width="${w}" height="15" rx="4" fill="${b === 'S' ? '#3a1512' : '#0c2f50'}"/><text class="li" style="font-size:13px" x="${X}" y="${Y + 42}">${D.PJ[k]}</text>`); }); Y += 48;
    }
    return [p.join(''), Y - y];
  }
  // Todo lo que cambia: dueños, fichas, Comunidad, marcas y flechas.
  D.vivo = (S, { aros = [], flechas = [], opciones = [], mias = false } = {}) => {
    const o = [];
    for (const r of opciones) o.push(`<path class="aro op" d="${W.CELDAS[r]}"/>`);
    for (const r of aros) o.push(`<path class="aro ${mias ? '' : 'som'}" d="${W.CELDAS[r]}"/>`);
    for (const r of Object.keys(POS)) o.push(bandera(r, S));
    o.push('<g class="fic">');
    for (const r of Object.keys(POS)) {
      const m = S.mapa[r] || {}, s = S.sitio[r], l = []; if (s) l.push([s.t, s.b, true]); for (const b of ['PL', 'S']) if (m[b]) l.push([m[b], b, false]);
      if (!l.length) continue; const [x, y] = POS[r]; let Y = -8;
      o.push(`<g transform="translate(${x} ${y})"><g class="esc">`);
      for (const [t, b, e] of l) { const [h, alto] = ficha(t, b, 0, Y, e, r === 'orthanc' ? -26 : 0); o.push(h); Y += alto + 2; }
      o.push('</g></g>');
    }
    o.push('</g>');
    o.push(marcadores(S));
    if (!W.enMordor(S)) { const [x, y] = D.sitioCom(S.com.lugar, S); o.push(`<g transform="translate(${x} ${y})"><g class="esc">${retrato('portadores', 0, 0, S.com.oculta ? '#d9a92f' : '#e0341f', 20)}<g transform="translate(16 14)"><circle r="10" fill="#2c2524" stroke="#f3d98a" stroke-width="1.5"/><text y="5.5" text-anchor="middle" font-size="16" font-weight="600" fill="#f3d98a">${S.com.avance}</text></g></g></g>`); }
    for (const [a, b] of flechas) if (a !== b) {
      const A = POS[a], B = POS[b], d = Math.hypot(B[0] - A[0], B[1] - A[1]), u = [(B[0] - A[0]) / d, (B[1] - A[1]) / d], p = [A[0] + u[0] * 26, A[1] + u[1] * 26], q = [B[0] - u[0] * 30, B[1] - u[1] * 30];
      o.push(`<path class="fle ${mias ? 'mia' : ''}" d="M${p}L${q}" opacity=".8"/><path d="M${B[0] - u[0] * 12} ${B[1] - u[1] * 12}L${q[0] - u[1] * 17} ${q[1] + u[0] * 17}L${q[0] + u[1] * 17} ${q[1] - u[0] * 17}z" fill="${mias ? '#1767ac' : '#c4231a'}"/>`);
    }
    return o.join('');
  };
})(window.WOTR = window.WOTR || {});
