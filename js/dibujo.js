// Lo que se dibuja sobre el tablero: fichas, retratos, marcas y flechas.
(function (W) {
  const D = (W.DIB = {}), POS = W.POS;
  const COL = (D.COL = { gondor: '#8fb0cf', rohan: '#a3c388', norte: '#a5cdd6', elfos: '#bcd9ae', enanos: '#c3a27f', sauron: '#c98f82', isengard: '#e3cf83', sureste: '#e2ae72' });
  D.PJ = { gandalf: 'Gandalf', trancos: 'Trancos', boromir: 'Boromir', legolas: 'Legolas', gimli: 'Gimli', merry: 'Meriad.', pippin: 'Peregr.', aragorn: 'Aragorn', gandalfB: 'Gandalf', saruman: 'Saruman', brujo: 'R. Brujo', boca: 'Boca' };
  D.FUERTE = { gondor: '#2f6296', rohan: '#3f7a2c', norte: '#2b7f90', elfos: '#4c8a3b', enanos: '#74502c', sauron: '#8a1c14', isengard: '#a68412', sureste: '#b4631a' };

  // --- Mapa: la imagen del tablero va aparte; acá, los contornos que se tocan y los cambios de dueño ---
  D.fijo = () => `<g id="celdas">${Object.keys(W.CELDAS).map((r) => `<path class="celda" data-r="${r}" d="${W.CELDAS[r]}"/>`).join('')}</g>`;
  const bandera = (r, S) => { // solo si lo tiene quien no lo tenía al empezar
    const A = W.asentamiento(r), q = W.BANDERA[r]; if (!A || !q || W.controla(S, r) === A.bando) return '';
return `<g transform="translate(${q[0]} ${q[1]})"><image href="img/dados/${A.bando === 'PL' ? 'S_O' : 'L_W'}.webp" x="-17" y="-17" width="34" height="34"/><rect x="-17" y="-17" width="34" height="34" rx="5" fill="none" stroke="#fff" stroke-width="3"/></g>`;
  };

  // --- Fichas ---
  const retrato = (k, x, y, c, R = 17) => `<g transform="translate(${x} ${y})"><image href="img/fichas/${k}.webp" x="${-R}" y="${-R}" width="${2 * R}" height="${2 * R}"/><circle r="${R}" fill="none" stroke="${c}" stroke-width="5"/><circle r="${R}" fill="none" stroke="#fff" stroke-width="2"/></g>`;
  function ficha(t, b, x, y, enc, dx = 0) {
    const n = W.nU(t), g = W.regs(t), e = W.elis(t), nac = W.nacionesDe(t), c = b === 'S' ? '#8a1c14' : '#1b4f80', p = [];
    if (n) {
      const w = g && e ? 66 : 42; let q = x - w / 2;
      p.push(`<rect x="${q}" y="${y}" width="${w}" height="26" rx="5" fill="${c}" stroke="${enc ? '#f0c040' : '#fff'}" stroke-width="${enc ? 4 : 2}"/>`);
      const par = (v, m) => { p.push(`<text x="${q + 14}" y="${y + 20}">${v}</text>${m ? `<path d="M${q + 30} ${y + 5}l7 8-7 8-7-8z" fill="#f3d98a"/>` : `<circle cx="${q + 30}" cy="${y + 13}" r="5.5" fill="#fff"/>`}`); q += 30; };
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
    if (!W.enMordor(S)) { const [x, y] = POS[S.com.lugar]; o.push(`<g transform="translate(${x + 30} ${y - 30})"><g class="esc">${retrato('portadores', 0, 0, S.com.oculta ? '#d9a92f' : '#e0341f', 20)}<g transform="translate(16 14)"><circle r="10" fill="#2c2524" stroke="#f3d98a" stroke-width="1.5"/><text y="5.5" text-anchor="middle" font-size="16" font-weight="600" fill="#f3d98a">${S.com.avance}</text></g></g></g>`); }
    for (const [a, b] of flechas) if (a !== b) {
      const A = POS[a], B = POS[b], d = Math.hypot(B[0] - A[0], B[1] - A[1]), u = [(B[0] - A[0]) / d, (B[1] - A[1]) / d], p = [A[0] + u[0] * 26, A[1] + u[1] * 26], q = [B[0] - u[0] * 30, B[1] - u[1] * 30];
      o.push(`<path class="fle ${mias ? 'mia' : ''}" d="M${p}L${q}" opacity=".8"/><path d="M${B[0] - u[0] * 12} ${B[1] - u[1] * 12}L${q[0] - u[1] * 17} ${q[1] + u[0] * 17}L${q[0] + u[1] * 17} ${q[1] - u[0] * 17}z" fill="${mias ? '#1767ac' : '#c4231a'}"/>`);
    }
    return o.join('');
  };
})(window.WOTR = window.WOTR || {});
