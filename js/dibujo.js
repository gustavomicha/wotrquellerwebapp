// Dibujos propios en SVG: mapa, fichas y caras de los dados.
(function (W) {
  const D = (W.DIB = {}), POS = W.POS;
  const COL = (D.COL = { gondor: '#8fb0cf', rohan: '#a3c388', norte: '#a5cdd6', elfos: '#bcd9ae', enanos: '#c3a27f', sauron: '#c98f82', isengard: '#e3cf83', sureste: '#e2ae72' });
  D.FUERTE = { gondor: '#2f6296', rohan: '#3f7a2c', norte: '#2b7f90', elfos: '#4c8a3b', enanos: '#74502c', sauron: '#8a1c14', isengard: '#a68412', sureste: '#b4631a' };
  D.INI = { gondor: 'G', rohan: 'R', norte: 'N', elfos: 'E', enanos: 'En', sauron: 'S', isengard: 'I', sureste: 'SE' };
  D.PJ = { gandalf: 'Gdf', trancos: 'Tra', boromir: 'Bor', legolas: 'Leg', gimli: 'Gim', merry: 'Mer', pippin: 'Per', aragorn: 'Ara', gandalfB: 'GB', saruman: 'Sar', brujo: 'RB', boca: 'Boca' };

  // --- Caras de los dados ---
  const G = {
    C: '<path d="M12 2l2 3v9h3v2h-3.6v5.5h-2.8V16H7v-2h3V5z"/>',
    A: '<path d="M6 2h1.8v20H6zM8.6 3.5c4-2 6.5 1.5 10.4-.3v9.600c-4 1.8-6.4-1.7-10.4.2z"/>',
    M: '<path d="M4 20c-.5-9 2.5-16 8-16s8.5 7 8 16h-5v-6l1.5-3-4.5 1.500L7.5 11 9 14v6zM11 1.500h2V6h-2z"/>',
    E: '<path d="M12 2l2.2 6.200L20.5 6l-3 5.7 5 4-6.3.8L15.5 23 12 17.6 8.5 23l-.7-6.5-6.3-.8 5-4-3-5.7 6.3 2.200z"/>',
    O: '<path fill-rule="evenodd" d="M1.5 12C5 6 8.5 4 12 4s7 2 10.5 8C19 18 15.5 20 12 20S5 18 1.5 12zM12 6.500c-2.2 1.6-3 3.3-3 5.500s.8 3.9 3 5.500c2.2-1.6 3-3.3 3-5.500s-.8-3.9-3-5.500zM12 8.500c.8 1 1 2.2 1 3.500s-.2 2.5-1 3.500c-.8-1-1-2.2-1-3.500s.2-2.5 1-3.500z"/>',
    W: '<path d="M11 22v-7L5.5 10.500l1.3-1.400L11 12.300V9L8 5.5 9.4 4 12 7l2.6-3L16 5.5 13 9v3.300l4.2-3.2 1.3 1.400L13 15v7zM12 .5l1.2 1.700L12 4l-1.2-1.800zM4 5.500l1.7.6.3 1.8-1.7-.6zM20 5.500l-1.7.6-.3 1.8 1.7-.6z"/>',
  };
  G.H = `<g transform="translate(-1 -1) scale(.6)">${G.A}</g><path d="M21 3L3 21" stroke="currentColor" stroke-width="1.2"/><g transform="translate(10.5 10) scale(.58)">${G.M}</g>`;
  D.cara = (c) => `<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">${G[c]}</svg>`;
  D.emblema = `<svg viewBox="0 0 24 24" fill="#e9c46a" aria-hidden="true"><circle cx="12" cy="12" r="11" fill="none" stroke="#e9c46a" stroke-width="1"/><g transform="translate(2.4 2.4) scale(.8)">${G.O}</g></svg>`;

  // --- Mapa fijo ---
  const partir = (n) => { // nombre en una o dos líneas
    if (n.length < 12 || !n.includes(' ')) return [n];
    const p = n.split(' '); let m = null;
    for (let i = 1; i < p.length; i++) { const a = p.slice(0, i).join(' '), b = p.slice(i).join(' '), l = Math.max(a.length, b.length); if (!m || l < m[0]) m = [l, a, b]; }
    return [m[1], m[2]];
  };
  const simbolo = (r, S) => { // Asentamiento: forma por tipo, color por quién lo controla
    const A = W.asentamiento(r), F = W.FORTIFICACION[r]; if (!A && !F) return '';
    const [x, y] = POS[r], m = S.mapa[r], s = S.sitio[r], t0 = s ? s.t : m && (m.PL || m.S), n = t0 ? (W.regs(t0) && W.elis(t0) ? 33 : W.nU(t0) ? 21 : 0) : 0;
    const c = !A ? '#6d5a37' : W.controla(S, r) === 'S' ? '#8a1c14' : '#1b4f80', X = t0 ? x - (n || 20) - 15 : x, Y = y + 5;
    const t = A && A.tipo;
    const f = t === 'baluarte' ? 'M-11 9V-9h5v4h3.500v-4h5v4H6v-4h5V9z' : t === 'ciudad' ? 'M-10 9V-2L0-10 10-2V9z' : F ? 'M-9 7L0-9 9 7z' : null;
    return f ? `<path d="${f}" transform="translate(${X} ${Y})" fill="${c}" stroke="#fff" stroke-width="1.8"/>` : `<circle cx="${X}" cy="${Y}" r="6" fill="${c}" stroke="#fff" stroke-width="1.8"/>`;
  };
  D.fijo = () => {
    const c = Object.keys(W.CELDAS).map((r) => `<path class="celda" data-r="${r}" d="${W.CELDAS[r]}" fill="${COL[W.region(r).nac] || '#ece0bd'}"/>`).join('');
    const F = W.FRONTERAS, pte = W.PUENTES.map(([a, b]) => `<path class="pte" d="M${POS[a]}L${POS[b]}"/>`).join('');
    return `${pte}<g id="celdas">${c}</g><g class="vivo"><path class="cp" d="${F.paso.join('')}"/><path class="co" d="${F.costa.join('')}"/><path class="cc" d="${F.cierre.join('')}"/>${Object.keys(POS).map((r) => { const l = partir(W.region(r).n), [x, y] = POS[r]; return `<text class="rn">${l.map((t, i) => `<tspan x="${x}" y="${y - 14 - (l.length - 1 - i) * 15}">${t}</tspan>`).join('')}</text>`; }).join('')}</g>`;
  };

  // --- Fichas ---
  function ficha(t, b, x, y, enc) {
    const n = W.nU(t), g = W.regs(t), e = W.elis(t), nac = W.nacionesDe(t), c = b === 'S' ? '#8a1c14' : '#1b4f80', p = [];
    if (n) {
      const w = g && e ? 66 : 42; let q = x - w / 2;
      p.push(`<rect x="${q}" y="${y}" width="${w}" height="26" rx="5" fill="${c}" stroke="${enc ? '#f0c040' : '#fff'}" stroke-width="${enc ? 4 : 2}"/>`);
      const par = (v, m) => { p.push(`<text x="${q + 14}" y="${y + 20}">${v}</text>${m ? `<path d="M${q + 30} ${y + 5}l7 8-7 8-7-8z" fill="#f3d98a"/>` : `<circle cx="${q + 30}" cy="${y + 13}" r="5.5" fill="#fff"/>`}`); q += 30; };
      if (g) par(g, false); if (e) par(e, true);
      nac.forEach((k, i) => p.push(`<rect x="${x - w / 2 + (w / nac.length) * i}" y="${y + 24}" width="${w / nac.length}" height="7" fill="${D.FUERTE[k]}" stroke="#fff" stroke-width="1"/>`));
    }
    const l = [W.nLid(t) ? `${W.nLid(t)}L` : '', t.naz ? `${t.naz}Nz` : '', ...t.pj.map((k) => D.PJ[k])].filter(Boolean);
    const filas = []; for (const s of l) { const u = filas[filas.length - 1]; if (u && (u + ' ' + s).length < 11) filas[filas.length - 1] += ' ' + s; else filas.push(s); }
    let Y = y + (n ? 32 : 4);
    for (const s of filas) { const w = 10 + s.length * 8.5; p.push(`<rect x="${x - w / 2}" y="${Y}" width="${w}" height="18" rx="4" fill="${b === 'S' ? '#3a1512' : '#0c2f50'}"/><text class="li" x="${x}" y="${Y + 14}">${s}</text>`); Y += 19; }
    return [p.join(''), Y - y];
  }
  // Todo lo que cambia: símbolos, fichas, Comunidad, marcas y flechas.
  D.vivo = (S, { aros = [], flechas = [], opciones = [], mias = false } = {}) => {
    const o = [];
    for (const r of opciones) o.push(`<path class="aro op" d="${W.CELDAS[r]}"/>`);
    for (const r of aros) o.push(`<path class="aro ${mias ? '' : 'som'}" d="${W.CELDAS[r]}"/>`);
    for (const r of Object.keys(POS)) o.push(simbolo(r, S));
    o.push('<g class="fic">');
    for (const r of Object.keys(POS)) {
      const m = S.mapa[r] || {}, s = S.sitio[r], l = []; if (s) l.push([s.t, s.b, true]); for (const b of ['PL', 'S']) if (m[b]) l.push([m[b], b, false]);
      const [x, y] = POS[r], conU = l.length > 1; let Y = y - 8;
      if (!conU) for (const [t, b, e] of l) o.push(ficha(t, b, x, Y, e)[0]); else l.forEach(([t, b, e], i) => { const [h, alto] = ficha(t, b, x, Y, e); o.push(h); Y += alto + 2; void i; });
    }
    o.push('</g>');
    if (!W.enMordor(S)) { const [x, y] = POS[S.com.lugar]; o.push(`<g transform="translate(${x + 32} ${y - 34})"><circle r="13" fill="${S.com.oculta ? '#fff7dc' : '#ffd9c9'}" stroke="#c8981f" stroke-width="5"/><text y="6" text-anchor="middle" font-size="17" font-weight="600" fill="#2a211b">${S.com.avance}</text></g>`); }
    for (const [a, b] of flechas) if (a !== b) {
      const A = POS[a], B = POS[b], d = Math.hypot(B[0] - A[0], B[1] - A[1]), u = [(B[0] - A[0]) / d, (B[1] - A[1]) / d], p = [A[0] + u[0] * 26, A[1] + u[1] * 26], q = [B[0] - u[0] * 30, B[1] - u[1] * 30];
      o.push(`<path class="fle ${mias ? 'mia' : ''}" d="M${p}L${q}" opacity=".8"/><path d="M${B[0] - u[0] * 12} ${B[1] - u[1] * 12}L${q[0] - u[1] * 17} ${q[1] + u[0] * 17}L${q[0] + u[1] * 17} ${q[1] - u[0] * 17}z" fill="${mias ? '#1767ac' : '#c4231a'}"/>`);
    }
    return o.join('');
  };
})(window.WOTR = window.WOTR || {});
