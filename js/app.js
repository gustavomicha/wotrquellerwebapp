// Pantallas. Todo se dibuja a partir de S (la partida) y U (lo que está abierto o a medio elegir).
(function (W) {
  const $ = (id) => document.getElementById(id), CLAVE = 'wotr2-queller-1', DIB = W.DIB, T = W.tropa;
  let S = null, hist = [], U = {}, instala = null;
  const limpio = () => ({ modal: null, m: null, f: {}, sel: null, ver: null, porque: false, foco: null });
  const e = (t) => String(t ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const instalada = () => matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
  const N = (r) => W.region(r).n, NN = (n) => W.NACIONES[n].n, PJ = (p) => W.PERSONAJES[p].n;
  const CARA_PL = { C: 'Personaje', E: 'Evento', M: 'Alistar', H: 'Alistar/Ejército', W: 'Voluntad del Oeste' };
  const pl = (n, a, b) => `${n} ${n === 1 ? a : b}`;

  // --- Guardado, deshacer y pasos automáticos ---
  const guardar = () => { for (let n = 40; ; n >>= 1) { try { localStorage.setItem(CLAVE, JSON.stringify({ S, hist: n ? hist.slice(-n) : [] })); return; } catch (x) { if (!n) return; } } };
  const leer = () => { try { const g = JSON.parse(localStorage.getItem(CLAVE)); if (g && g.S && g.S.v === 2) return g; } catch (x) { /* sin partida */ } return null; };
  function automatico() { for (let i = 0; i < 20 && !S.ganador; i++) { if (W.pendiente(S).tipo !== 'nada') return; W.sinSegundo(S); } }
  function hacer(f, sigue) { // sigue: conserva lo que está abierto
    const antes = JSON.stringify(S);
    try { f(); automatico(); } catch (x) { S = JSON.parse(antes); avisar(x.message); console.warn(x.message); dibujar(); return false; }
    hist.push(antes); if (hist.length > 60) hist.shift();
    if (!sigue) U = limpio();
    guardar(); dibujar(); return true;
  }
  let tAviso; const avisar = (t) => { const a = $('aviso'); a.textContent = t; a.hidden = false; clearTimeout(tAviso); tAviso = setTimeout(() => { a.hidden = true; }, 4200); };

  // --- Piezas de HTML ---
  const b = (a, txt, { v = '', c = '', s = '', off = false } = {}) => `<button class="b ${c}" data-a="${a}" data-v="${e(v)}" ${off ? 'disabled' : ''}>${txt}${s ? `<small>${s}</small>` : ''}</button>`;
  const cuenta = (a, v, n, min, max) => `<span class="cuenta"><button data-a="${a}" data-v="${v}|-1" ${n <= min ? 'disabled' : ''} aria-label="menos">−</button><b>${n}</b><button data-a="${a}" data-v="${v}|1" ${n >= max ? 'disabled' : ''} aria-label="más">+</button></span>`;
  const campo = (t, x) => `<div class="campo"><span>${t}</span>${x}</div>`;
  const panel = (c, cap, t, cuerpo, pie = '') => ({ c, h: `<div class="cap">${cap}</div><h2>${t}</h2>${cuerpo}<div class="pie">${pie}</div>` });
  const P = (l) => l.filter(Boolean).map((t) => `<p class="paso">${terminos(e(t))}</p>`).join('');
  const terminos = (h) => W.marcarTerminos(h, (k, m) => `<button class="term" data-a="regla" data-v="${k}">${m}</button>`);
  const dado = (c, o = {}) => `<${o.a ? 'button' : 'span'} class="dado ${o.pl ? 'pl' : ''} ${o.u ? 'u' : ''} ${o.sel ? 'sel' : ''} ${o.gr ? 'gr' : ''}" ${o.a ? `data-a="${o.a}" data-v="${o.v}"` : ''} title="${o.pl ? CARA_PL[c] : W.CARA_N[c]}"><img src="img/dados/${o.pl ? 'L' : 'S'}_${c}.webp" decoding="sync" alt="${o.pl ? CARA_PL[c] : W.CARA_N[c]}"></${o.a ? 'button' : 'span'}>`;
  const cara = (p, c = '') => `<img class="cara ${c}" src="img/retratos/${p}.webp" alt="${PJ(p)}" title="${PJ(p)}">`;
  const ficha = (a, p, on, s) => `<button class="ficha ${on ? 'on' : ''}" data-a="${a}" data-v="${p}"><img src="img/retratos/${p}.webp" alt=""><span>${PJ(p)}</span>${s ? `<small>${s}</small>` : ''}</button>`;
  const escudo = (n, t) => `<span class="esc1"><img src="img/naciones/${n}.webp" alt=""><span>${t}</span></span>`;
  const ilus = (k) => `<div class="ilus" style="background-image:url(img/arte/${k}.webp)"></div>`;
  const volver = () => b('volver', 'Volver', { c: 'ch' });

  // --- Elegir tropas: U.sel = { max, t } ---
  const elegirTropa = (max, t) => { U.sel = { max: W.copia(max), t: W.copia(t || max) }; };
  const selHtml = () => {
    const { max, t } = U.sel, l = [];
    for (const n of Object.keys(max.u)) [['Regulares', 0], ['Élites', 1]].forEach(([q, i]) => { if (max.u[n][i]) l.push(campo(`${q} ${W.deNacion[n]}`, cuenta('sel', `u.${n}.${i}`, (t.u[n] || [0, 0])[i], 0, max.u[n][i]))); });
    for (const n of Object.keys(max.l)) l.push(campo(`Líderes ${W.deNacion[n]}`, cuenta('sel', `l.${n}`, t.l[n] || 0, 0, max.l[n])));
    if (max.naz) l.push(campo('Nazgûl', cuenta('sel', 'naz', t.naz, 0, max.naz)));
    if (max.pj.length) l.push(`<div class="fichas">${max.pj.map((p) => ficha('selPj', p, t.pj.includes(p))).join('')}</div>`);
    return l.join('');
  };
  const cambiarSel = (v, d) => { const [k, n, i] = v.split('.'), { t, max } = U.sel; if (k === 'naz') t.naz += d; else if (k === 'l') t.l[n] = (t.l[n] || 0) + d; else { t.u[n] = t.u[n] || [0, 0]; t.u[n][i] += d; } void max; };
  const sel = () => { const t = W.copia(U.sel.t); for (const n in t.u) if (!t.u[n][0] && !t.u[n][1]) delete t.u[n]; for (const n in t.l) if (!t.l[n]) delete t.l[n]; return t; };

  // --- Modos: esperan un toque en el mapa. m = { cap, t, p, regs(), tap(r), extra(), pie() } ---
  const modo = (m) => { U.m = m; U.ver = null; dibujar(); };
  const PREF = { moverCom: 'CW', ocultar: 'CW', ejercito: 'HCW', atacar: 'HCW', alistar: 'MHW', politica: 'MHW', companeros: 'CW', moverComp: 'CW', carta: 'ECMHW', personaje: 'W', otra: 'ECMHW' };
  function dadoPara(tipo) { // el que está marcado, o el más barato que sirva
    const d = S.pl.dados; if (!d) return S.pl.quedan > 0 ? null : -1;
    if (U.dado !== undefined && d[U.dado] && !d[U.dado].usado && W.VALE_PL[tipo].includes(d[U.dado].c)) return U.dado;
    for (const c of PREF[tipo]) { const i = d.findIndex((q) => !q.usado && q.c === c); if (i >= 0) return i; }
    return -1;
  }
  const accion = (tipo, op = {}) => { const i = dadoPara(tipo); if (i === -1) return avisar('No tenés un dado que sirva para eso.'); return hacer(() => W.accionPL(S, tipo, { ...op, dado: i })); };
  const conLider = (tipo) => { const i = dadoPara(tipo); return S.pl.dados && i >= 0 && S.pl.dados[i].c === 'C'; };

  // Mover un ejército propio. hecho({de,a,t})
  function modoMover(hecho, { libre = false, no = [], cap = 'Tu acción', pie } = {}) {
    const de = () => modo({ cap, t: 'Mover un ejército', p: libre ? 'Tocá en el mapa el ejército o los Compañeros que querés mover.' : 'Tocá en el mapa el ejército que querés mover.', regs: () => (libre ? Object.keys(S.mapa).filter((r) => { const t = W.enCampo(S, r, 'PL'); return t && !W.esVacia(t); }) : W.ejercitos(S, 'PL')).filter((r) => !no.includes(r)), tap: a_, pie });
    const a_ = (r) => {
      elegirTropa(W.enCampo(S, r, 'PL'));
      modo({ cap, t: `Desde ${N(r)}`, p: 'Ajustá qué se mueve y tocá la región de destino.', extra: selHtml, aro: r, pie: () => b('atrasModo', 'Otro ejército', { c: 'ch' }), atras: de,
        regs: () => { const t = sel(); return (libre ? Object.keys(W.VECINAS) : W.VECINAS[r]).filter((a) => a !== r && (libre ? W.puedePasar(S, a, 'PL') : !W.motivoNoMueve(S, 'PL', r, a, t))); }, tap: (a) => hecho({ de: r, a, t: sel() }),
        no: (a) => (a === r ? null : W.motivoNoMueve(S, 'PL', r, a, sel())) });
    };
    de();
  }
  const blancos = (r) => { // qué puede atacar el ejército que está en r
    const enc = W.sitiados(S, r, 'PL'); if (enc) return [r];
    return [...W.VECINAS[r].filter((a) => W.hayUnidades(S, a, 'S')), ...(W.sitiados(S, r, 'S') ? [r] : [])];
  };
  function modoAtacar(hecho, { cap = 'Tu acción', pie } = {}) {
    const de = () => modo({ cap, t: 'Atacar', p: 'Tocá el ejército que ataca. Si está asediado, hace una Salida.', regs: () => [...W.ejercitos(S, 'PL'), ...Object.keys(S.sitio).filter((r) => S.sitio[r].b === 'PL')].filter((r) => W.nU(W.enGuerraDe(S, W.tropaEn(S, r, 'PL'))) && blancos(r).length), tap: a_, no: () => 'Ese ejército no puede atacar: no está En Guerra o no tiene enemigos al lado.', pie });
    const a_ = (r) => {
      const enc = W.sitiados(S, r, 'PL'); elegirTropa(W.enGuerraDe(S, W.tropaEn(S, r, 'PL')));
      modo({ cap, t: enc ? `Salida desde ${N(r)}` : `Atacar desde ${N(r)}`, p: enc ? 'Ajustá qué sale y tocá de nuevo la región.' : 'Ajustá qué ataca y tocá la región del enemigo.', extra: selHtml, aro: r, regs: () => blancos(r), pie: () => b('atrasModo', 'Otro ejército', { c: 'ch' }), atras: de,
        tap: (a) => hecho({ de: r, a, t: sel(), salida: !!enc, asedio: !enc && a === r }) });
    };
    de();
  }
  function modoAlistar(hecho, { no = [], sinElite = false, cap = 'Tu acción', pie } = {}) {
    const de = () => modo({ cap, t: 'Reclutar', p: 'Tocá el Asentamiento donde entran las figuras.', pie, tap: a_, no: () => 'Se recluta en Asentamientos tuyos, sin asediar, de Naciones En Guerra.',
      regs: () => [...Object.keys(W.ASENTAMIENTOS), ...Object.keys(W.VILLAS)].filter((r) => { const A = W.asentamiento(r); return A.bando === 'PL' && W.enGuerra(S, A.nac) && W.controla(S, r) === 'PL' && !S.sitio[r] && !W.hayUnidades(S, r, 'S') && !no.includes(r); }) });
    const a_ = (r) => { const n = W.asentamiento(r).nac, R = S.ref[n], uno = (k, t, off) => b('hechoModo', t, { v: k, s: `quedan ${R[k]}`, off: off || !R[k] });
      modo({ cap, t: `Reclutar en ${N(r)}`, p: `¿Qué entra? Con un dado: una Élite, o dos figuras entre Regulares y Líderes en dos Asentamientos distintos.`, aro: r, regs: () => [], pie: () => b('atrasModo', 'Otro lugar', { c: 'ch' }), atras: de,
        extra: () => `<div class="acc">${uno('reg', 'Un Regular')}${uno('eli', 'Una Élite', sinElite)}${uno('lid', 'Un Líder', !W.hayUnidades(S, r, 'PL'))}</div>`, hecho: (k) => hecho({ r, n, k }) }); };
    de();
  }
  function modoReclutarCarta() { // de a una figura, donde diga la carta
    const cap = 'Tu carta', de = () => modo({ cap, t: 'Reclutar por la carta', p: 'Tocá la región que dice la carta.', regs: () => Object.keys(W.VECINAS).filter((r) => W.puedeCartaEn(S, r)), tap: a_, no: () => 'Ahí no podés reclutar: hay un ejército enemigo o el Asentamiento es de la Sombra.' });
    const a_ = (r) => { const nac = W.region(r).nac, ns = [...new Set([nac, ...Object.keys((W.tropaEn(S, r, 'PL') || T()).u), ...W.LIBRES])].filter((n) => W.LIBRES.includes(n)); let todas = !W.LIBRES.includes(nac);
      modo({ cap, t: `Reclutar en ${N(r)}`, p: 'Tocá cada figura que entra. Aunque la Nación no esté En Guerra, por una carta se puede.', fin: true, aro: r, regs: () => [], no: () => 'Para cambiar de lugar, tocá «Otra región».', atras: de,
        pie: () => b('volver', 'Listo', { c: 'a gr' }) + b('atrasModo', 'Otra región', { c: 'ch' }),
        extra: () => { const t = W.tropaEn(S, r, 'PL'); return `<p class="gris">Ahora hay: ${t && !W.esVacia(t) ? e(W.decirTropa(t)) : 'nadie'}.</p>${(todas ? ns : ns.slice(0, 1)).map((n) => `<h3>${escudo(n, NN(n))}</h3><div class="acc tres">${[['reg', 'Regular'], ['eli', 'Élite'], ['lid', 'Líder']].map(([k, x]) => b('hechoModo', `+1 ${x}`, { v: `${n}|${k}`, s: `quedan ${S.ref[n][k]}`, off: !S.ref[n][k] || (k === 'lid' && !W.nU(t)) })).join('')}</div>`).join('')}${todas ? '' : b('hechoModo', 'Otras Naciones', { v: 'todas', c: 'ch' })}`; },
        hecho: (v) => { if (v === 'todas') { todas = true; return dibujar(); } const [n, k] = v.split('|'); return hacer(() => W.reclutarCarta(S, { r, n, k }), true); } }); };
    de();
  }
  function modoSeparar(hecho, { cap = 'Tu acción', pie } = {}) {
    U.ids = [];
    modo({ cap, t: 'Separar Compañeros', p: 'Elegí quiénes se van juntos y tocá a dónde.', pie,
      extra: () => `<div class="fichas">${S.com.companeros.map((p) => ficha('id', p, U.ids.includes(p), `Nivel ${W.PERSONAJES[p].nivel}`)).join('')}</div>${U.ids.length ? `<p class="paso">Se mueven hasta <b>${pl(S.com.avance + W.nivelGrupo(U.ids), 'región', 'regiones')}</b> desde ${e(N(S.com.lugar))}: Avance ${S.com.avance} + Nivel ${W.nivelGrupo(U.ids)}.</p>` : ''}`,
      regs: () => (U.ids.length ? W.destinosComp(S, S.com.lugar, S.com.avance + W.nivelGrupo(U.ids)) : []), tap: (a) => hecho({ ids: [...U.ids], a }), no: () => (U.ids.length ? 'No llegan hasta ahí.' : 'Primero elegí a quién separar.') });
  }
  function modoComp(hecho, { no = [], pie } = {}) {
    const con = () => Object.keys(S.mapa).filter((r) => S.mapa[r].PL && S.mapa[r].PL.pj.some((p) => !no.includes(p)));
    const de = () => modo({ cap: 'Tu acción', t: 'Mover Compañeros', p: 'Tocá la región donde están.', regs: con, tap: a_, pie });
    const a_ = (r) => { const l = S.mapa[r].PL.pj.filter((p) => !no.includes(p)); U.ids = [...l];
      modo({ cap: 'Tu acción', t: `Desde ${N(r)}`, p: 'Elegí quiénes van juntos y tocá a dónde.', aro: r, pie: () => b('atrasModo', 'Otra región', { c: 'ch' }), atras: de,
        extra: () => `<div class="fichas">${l.map((p) => ficha('id', p, U.ids.includes(p), `Nivel ${W.PERSONAJES[p].nivel}`)).join('')}</div>${U.ids.length ? `<p class="paso">Hasta <b>${pl(W.nivelGrupo(U.ids), 'región', 'regiones')}</b>.</p>` : ''}`,
        regs: () => (U.ids.length ? W.destinosComp(S, r, W.nivelGrupo(U.ids)).filter((q) => q !== r) : []), tap: (a) => hecho({ de: r, ids: [...U.ids], a }) }); };
    de();
  }

  // --- Pantallas según lo pendiente ---
  const PAN = {
    inicio: () => panel('lib', `Turno ${S.turno + 1}`, 'Empieza el turno', P(['Recuperá tus dados y robá una carta de Personaje y una de Estrategia. Si te pasás de 6, descartá.', 'La Sombra roba las suyas sola.']) + ilus(W.enMordor(S) ? 'portadores' : 'rivendel'), b('empezar', 'Listo', { c: 'p gr' })),
    caza: () => {
      const C = S.com, M = W.enMordor(S), puerta = ['morannon', 'minasmorgul'].includes(C.lugar);
      return panel('lib', `Turno ${S.turno} · Fase de la Comunidad`, M ? 'La Comunidad está en Mordor' : C.oculta ? '¿Declarás la Comunidad?' : 'La Comunidad está Descubierta',
        P([M ? `Está en el paso ${C.mordor} de 5 de la Marca de Mordor.` : `Está en ${N(C.lugar)}, con ${C.avance} de Avance.`, !M && C.oculta ? (C.avance ? 'Si la declarás, movés la figura hasta esa cantidad de regiones. En una Ciudad o Baluarte tuyo curás 1 de Corrupción y activás esa Nación.' : 'Todavía no avanzó.') : '', 'La Sombra aparta dados para la Búsqueda y tira.'])
        + `<div class="caras">${Object.keys(W.COMPANEROS).map((p) => cara(p, C.companeros.includes(p) ? '' : 'no')).join('')}</div><p class="paso">Guía: <b>${NOM_G(W.guia(S))}</b>. ${W.puedenGuiar(S).length > 1 ? b('verGuia', 'Cambiar', { c: 'ch' }) : ''}</p><div class="acc">${!M && C.oculta ? b('declarar', 'Declarar la Comunidad') : ''}${!M && puerta ? b('mordor', 'Entrar en Mordor', { off: C.avance > 0 }) : ''}</div>`, b('tirar', 'Tirar dados de la Sombra', { c: 'p gr' }));
    },
    jugador: () => {
      const d = S.pl.dados, sinCargar = !d && S.pl.salteo !== S.turno, vale = (t) => dadoPara(t) !== -1, C = S.com;
      if (sinCargar) { const l = U.carga || (U.carga = []); return panel('lib', `Turno ${S.turno} · Tu acción`, '¿Qué sacaste en tus dados?', `<p class="paso">Tocá una cara por cada dado: ${l.length} de ${S.pl.quedan}.</p><div class="lista">${'CEMHW'.split('').map((c) => `<button class="b" data-a="cargar" data-v="${c}" style="display:grid;justify-items:center;gap:.3rem;font-size:.95rem">${dado(c, { pl: true })}${CARA_PL[c]}</button>`).join('')}</div><div class="lista">${l.map((c, i) => dado(c, { pl: true, gr: true, a: 'descargar', v: i })).join('')}</div><p class="gris">Si los cargás, la app los va descontando y te ofrece solo lo que permiten.</p>`, b('saltear', 'Jugar sin cargarlos', { c: 'gr' })); }
      const conPj = Object.keys(S.mapa).some((r) => S.mapa[r].PL && S.mapa[r].PL.pj.length), M = W.enMordor(S);
      const ops = [C.oculta ? ['moverCom', M ? 'Avanzar en Mordor' : 'Mover la Comunidad'] : ['ocultar', 'Ocultar la Comunidad'], ['ejercito', 'Mover ejércitos'], ['atacar', 'Atacar'], ['alistar', 'Reclutar'], ['politica', 'Avanzar en la Política'], ['carta', 'Carta de Evento'], !M && C.companeros.length && ['companeros', 'Separar Compañeros'], conPj && ['moverComp', 'Mover Compañeros'],
        ...['aragorn', 'gandalfB'].filter((p) => W.entradas(S, p).length).map((p) => ['pj:' + p, `Entra ${PJ(p)}`]), ['otra', 'Otro uso de un dado']].filter(Boolean);
      return panel('lib', `Turno ${S.turno} · Tu acción`, `Te ${S.pl.quedan === 1 ? 'queda' : 'quedan'} ${pl(S.pl.quedan, 'dado', 'dados')}`,
        `${d ? `<div class="lista">${d.map((q, i) => dado(q.c, { pl: true, gr: true, u: q.usado, sel: U.dado === i, a: q.usado ? '' : 'dado', v: i })).join('')}</div>` : ''}<div class="acc">${ops.map(([k, t]) => b('ac', t, { v: k, off: !vale(k.startsWith('pj:') ? 'personaje' : k) })).join('')}</div>`,
        `${S.pl.quedan < W.sinUsar(S).length ? b('pasar', 'Pasar', { c: 'ch', s: 'tenés menos dados que la Sombra' }) : ''}${S.anillos.pl && !S.pl.anilloUsado ? b('anillo', 'Usar un Anillo Élfico', { c: 'ch' }) : ''}`);
    },
    orden: (p) => panel('som', `Turno ${S.turno} · ${p.dado ? `Dado de ${W.CARA_N[p.dado]}` : 'La Sombra'}${p.esSegundo ? ' · segundo movimiento' : ''}`, e(p.texto.t), `<div>${numeroCarta(p.texto.carta)}${P(p.texto.p)}</div>` + anilloSombra(p) + porque(p), b('hecho', 'Hecho', { c: 'p gr' })),
    pregunta: (p) => panel('som', `Turno ${S.turno} · La Sombra necesita saber`, e(p.txt), '<p class="gris">Es lo único que la app no puede ver, porque no cargaste tus dados.</p>', b('resp', 'Sí', { v: 1, c: 'a gr' }) + b('resp', 'No', { v: 0, c: 'gr' })),
    finTurno: () => panel('lib', `Turno ${S.turno}`, 'Fin del turno', P([`La Sombra tiene ${W.pv(S, 'S')} Puntos de Victoria y vos, ${W.pv(S, 'PL')}.`, W.enMordor(S) && !S.movioEnMordor ? 'La Comunidad no avanzó en Mordor: sumás 1 de Corrupción.' : '']) + ilus('torre'), b('finTurno', 'Seguir', { c: 'p gr' })),
    ganador: () => panel(S.ganador.bando === 'S' ? 'som' : 'lib', 'Fin de la partida', S.ganador.bando === 'S' ? 'Ganó la Sombra' : 'Ganaron los Pueblos Libres', P([S.ganador.motivo[0].toUpperCase() + S.ganador.motivo.slice(1) + '.']), b('inicio', 'Volver al inicio', { c: 'gr' })),
    sigueAccion: () => {
      const A = S.accionPL; if (A.tipo === 'caza') return comunidad();
      if (A.tipo === 'ejercito') return panel('lib', 'Tu acción', 'Podés mover otro ejército', P(['Con el mismo dado, y tiene que ser uno distinto.']), b('sig', 'Mover otro', { v: 'ejercito', c: 'a gr' }) + b('finAcc', 'Listo', { c: 'gr' }));
      if (A.tipo === 'alistar') return panel('lib', 'Tu acción', 'Podés reclutar otra figura', P(['Un Regular o un Líder, en otro Asentamiento.']), b('sig', 'Reclutar otra', { v: 'alistar', c: 'a gr' }) + b('finAcc', 'Listo', { c: 'gr' }));
      if (A.tipo === 'moverComp') return panel('lib', 'Tu acción', 'Podés mover a otros Compañeros', P(['Con el mismo dado podés mover a todos los que están en el mapa.']), b('sig', 'Mover a otros', { v: 'moverComp', c: 'a gr' }) + b('finAcc', 'Listo', { c: 'gr' }));
      return panel('lib', 'Tu acción', A.que === 'carta' ? 'Resolvé tu carta' : 'Resolvé tu acción', P(['Hacé en la mesa lo que dice y pasá acá lo que cambió en el tablero.']) + `<div class="acc">${b('lib', 'Reclutar', { v: 'reclutar' })}${b('lib', 'Mover', { v: 'mover', s: 'tropas o Compañeros' })}${b('lib', 'Atacar', { v: 'atacar' })}${b('lib', 'Separar Compañeros', { v: 'separar', off: W.enMordor(S) || !S.com.companeros.length })}${b('abrir', 'Marcadores y Política', { v: 'marcadores', s: 'Corrupción, Avance, Naciones' })}${b('lib', 'Modificar una región', { v: 'region', s: 'sacar o poner figuras' })}</div>`, b('finAcc', 'Listo', { c: 'a gr' }));
    },
    pide: () => (S.pide.tipo === 'comunidad' ? comunidad() : bajasCarta()),
    batalla: (p) => batalla(p),
  };
  const anilloSombra = (p) => (p.pago && p.pago.anillo ? '<p class="gris">Usa un Anillo Élfico para cambiar la cara del dado: retirá uno de los suyos.</p>' : p.pago && p.pago.mensajero ? '<p class="gris">Boca de Sauron convierte un dado de Alistar en uno de Ejército.</p>' : '');
  const numeroCarta = (id) => (id ? `<div class="conCarta"><button data-a="lupa" data-v="img/cartas/${id}.webp" aria-label="Ampliar ${e(W.CARTAS[id].n)}"><img class="carta" src="img/cartas/${id}.webp" alt="${e(W.CARTAS[id].n)}"></button></div>` : '');
  const porque = (p) => { const c = (p.camino || []).filter((q) => q.txt && typeof q.v === 'boolean'); return !c.length ? '' : b('porque', U.porque ? 'Ocultar el porqué' : '¿Por qué?', { c: 'ch' }) + (U.porque ? `<ul class="porque">${c.slice(-14).map((q) => `<li>${q.v ? '✓' : '✗'} ${terminos(e(q.txt))}</li>`).join('')}</ul>` : ''); };

  // Búsqueda y cartas que afectan a la Comunidad
  function comunidad() {
    const caza = S.accionPL && S.accionPL.tipo === 'caza', Q = S.pide || {}, M = W.enMordor(S), D = W.datosCaza(S), tira = (caza && !M) || Q.caza, f = U.f;
    f.corr = f.corr || 0; f.elim = f.elim || []; if (f.desc === undefined) f.desc = !!Q.desc && S.com.oculta;
    const puede = f.desc && !M ? W.destinosCom(S) : [], extra = f.lugar && puede.some((q) => q.r === f.lugar && q.loseta);
    U.comRegs = puede.map((q) => q.r);
    const con = `${D.con < 6 ? ' o más' : ''}${D.mas ? `, porque suma ${D.mas} por tus dados en la Casilla` : ''}`;
    const info = tira ? (S.caza ? `<div class="tirada" style="grid-template-columns:1fr"><div>La Sombra tira <b>${D.dados}</b> ${D.dados === 1 ? 'dado' : 'dados'}: acierta con <b>${D.con}</b>${con}.<br>${D.rep.length ? `Repite hasta <b>${D.rep.length}</b> fallados, porque en ${e(N(S.com.lugar))} hay ${e(D.rep.join(', ').replace(/, ([^,]*)$/, ' y $1'))}.` : 'No repite ninguno.'}${D.crebain ? '<br>Bandadas de Crebain: sumá 1 más a cada dado y a cada repetición.' : ''}</div></div>` : P(['No hay dados en la Casilla de Búsqueda: no se tira.'])) : caza ? P(['En Mordor no se tira: robá una loseta directamente. Un Ojo vale tantos puntos como dados haya en la Casilla de Búsqueda: ' + S.caza + '.']) : '';
    return panel(caza ? 'lib' : 'som', caza ? 'Búsqueda del Anillo' : `Resultado de «${e(W.CARTAS[Q.carta].n)}»`, caza ? (M ? 'Robá una loseta' : 'La Sombra busca a la Comunidad') : 'Contale a la app qué pasó',
      `${info}${tira ? P(['Si acierta alguno, robá una loseta. Un Ojo vale tantos puntos como aciertos.']) : ''}
      ${campo('Corrupción que sumás', cuenta('corr', '', f.corr, -3, 12))}
      ${S.com.companeros.length ? `<h3>Compañeros eliminados</h3><div class="fichas">${S.com.companeros.map((p) => ficha('elim', p, f.elim.includes(p))).join('')}</div>` : ''}
      ${S.com.oculta ? campo('¿Queda Descubierta?', b('desc', f.desc ? 'Sí' : 'No', { c: 'ch ' + (f.desc ? 'on' : '') })) : ''}
      ${f.desc && !M ? `<p class="paso" style="margin-top:.4rem">${f.lugar ? `Aparece en <b>${e(N(f.lugar))}</b>.` : 'Tocá en el mapa dónde aparece.'}</p>${extra ? '<p class="paso s">Ese camino toca un Baluarte de la Sombra: robá otra loseta (ahí un Ojo vale 0) y sumá acá su daño.</p>' : ''}` : ''}
      ${M && caza ? campo('¿La loseta tiene Parada?', b('quieta', f.quieta ? 'Sí, no avanza' : 'No', { c: 'ch ' + (f.quieta ? 'on' : '') })) : ''}
      ${!M && S.com.companeros.length ? `<p class="gris">Si alguien se separa por la carta o por la habilidad del Guía: ${b('separarF', 'Separar', { c: 'ch' })}</p>` : ''}${f.desc && !M && S.mesa.includes('P03') ? P(['Si el camino toca Moria, descartá «El Balrog de Moria» y robá una loseta más.']) : ''}${f.elim.length && S.mesa.includes('P18') ? P(['«Agotados por el Dolor y el Esfuerzo»: descartá también una carta de Personaje tuya, primero de la mesa.']) : ''}`,
      b('comListo', f.corr || f.elim.length || f.desc ? 'Aplicar' : caza && !M ? 'No pasó nada' : 'Listo, sin cambios', { c: 'p gr', off: f.desc && !M && !f.lugar }));
  }
  // Bajas por cartas
  function bajasCarta() {
    const Q = S.pide, l = Q.donde.filter((q) => { const t = W.tropaEn(S, q.r, 'PL'); return t && W.nU(t); }), cap = `Resultado de «${e(W.CARTAS[Q.carta].n)}»`;
    if (Q.una) {
      const q = l.find((z) => z.r === U.f.r); U.comRegs = l.map((z) => z.r);
      if (!q) return panel('som', cap, `Eliminá una figura ${W.deNacion[Q.solo]}`, P(['Tocá en el mapa la región donde la sacás.']), b('pideFin', 'No hay ninguna', { c: 'ch' }));
      const t = W.tropaEn(S, q.r, 'PL'), [g, el] = t.u[Q.solo] || [0, 0]; return panel('som', cap, `En ${e(N(q.r))}`, `<div class="col1">${g ? b('una', 'Un Regular', { v: 'reg' }) : ''}${el ? b('una', 'Una Élite', { v: 'eli' }) : ''}${t.l[Q.solo] ? b('una', 'Un Líder', { v: 'lid' }) : ''}</div>`, b('unaR', 'Otra región', { c: 'ch' }));
    }
    const i = U.f.i || 0, q = l[i]; if (!q) return panel('som', cap, 'Listo', P(['Ya están aplicados los impactos.']), b('pideFin', 'Seguir', { c: 'p gr' }));
    const n = U.f.n, t = W.tropaEn(S, q.r, 'PL');
    return panel('som', cap, e(N(q.r)), `<h3>Impactos que recibís</h3><div class="nums">${Array.from({ length: q.max + 1 }, (_, k) => b('impC', k, { v: k, c: n === k ? 'on' : '' })).join('')}</div>${n ? `<h3>¿Qué bajas elegís?</h3><div class="col1">${W.opcionesBajas(S, t, n, q.solo).map((o, k) => b('bajaC', e(W.decirBajas(o)), { v: k })).join('')}</div>` : ''}`, n === 0 ? b('bajaC', 'Sin bajas', { v: -1, c: 'p gr' }) : '');
  }
  function batalla(p) {
    const B = S.batalla, som = B.atacante === 'S', cap = `Batalla en ${e(N(B.a))} · ronda ${B.ronda}`, t = e(p.texto.t), x = `<div>${numeroCarta(p.carta)}${P(p.texto.p)}</div>` + porque(p), f = U.f;
    const { s, l } = W.bandosBatalla(S), fuerzas = `<p class="gris">${som ? 'Ataca' : 'Defiende'} la Sombra con ${e(W.decirTropa(s) || 'nadie')}. Vos: ${e(W.decirTropa(l) || 'nadie')}.</p>`;
    const pie = {
      elegi: () => b('bat', 'Con carta', { v: 'carta', c: 'a gr' }) + b('bat', 'Sin carta', { v: 'nada', c: 'gr' }),
      respuesta: () => b('bat', 'Pelear en campo abierto', { v: 'pelea', c: 'a gr' }) + b('bat', 'Encerrarse', { v: 'encierro', c: 'gr' }),
      encerrarse: () => b('bat', 'Hecho', { c: 'p gr' }), retirada: () => b('bat', 'Hecho', { c: 'p gr' }), avanza: () => b('bat', 'Hecho', { c: 'p gr' }), fin: () => b('bat', 'Seguir', { c: 'p gr' }),
      seguis: () => (p.puede ? b('bat', 'Seguir atacando', { v: 'sigo', c: 'a gr' }) : '') + b('bat', 'Detener el ataque', { v: 'paro', c: 'gr' }),
      sigue: () => (U.f.ret ? b('noRet', 'Volver', { c: 'gr' }) : p.respuestas.map((r) => b(r === 'retirada' ? 'ret' : 'bat', { pelea: 'Seguir peleando', retirada: 'Retirarse', encierro: 'Encerrarse' }[r], { v: r, c: r === 'pelea' ? 'a gr' : 'gr' })).join('')),
      avancePL: () => b('bat', 'Avanzar', { v: 'avanzo', c: 'a gr' }) + b('bat', 'Quedarse', { v: 'quedo', c: 'gr' }), bajas: () => '',
      tirar: () => b('impactos', 'Aplicar', { c: 'p gr', off: f.s === undefined || f.l === undefined }),
    }[p.accion]();
    let medio = '';
    if (p.accion === 'tirar') {
      const lado = (n, q) => `<div><strong>${n}</strong><br><b>${q.dados}</b> ${q.dados === 1 ? 'dado' : 'dados'}, acierta con <b>${q.con}</b>${q.con < 6 ? '+' : ''}<br>${q.rep ? `Repite hasta <b>${q.rep}</b> fallados, con <b>${q.conRep}</b>${q.conRep < 6 ? '+' : ''}` : 'No repite'}</div>`, nums = (k, m) => `<div class="nums">${Array.from({ length: Math.min(m, 12) + 1 }, (_, i) => b('imp', i && i === m ? `${i}+` : i, { v: k + '|' + i, c: f[k] === i ? 'on' : '' })).join('')}</div>`;
      medio = `<div class="tirada">${lado('La Sombra', p.nums.s)}${lado('Vos', p.nums.l)}</div><h3>Impactos de la Sombra contra vos</h3>${nums('s', p.max.s)}<h3>Tus impactos contra la Sombra</h3>${nums('l', p.max.l)}${B.resp.bCartaPL && B.resp.bCartaPL.v ? '<p class="gris">Si tu carta cambia los dados o los impactos, cargá el resultado final.</p>' : ''}`;
    }
    if (p.accion === 'bajas') medio = `<div class="col1">${p.ops.map((o, i) => b('baja', e(W.decirBajas(o)), { v: i })).join('')}</div>`;
    if (p.accion === 'avancePL') { if (!U.sel) elegirTropa(p.t); medio = selHtml(); }
    if (p.accion === 'sigue' && U.f.ret) { U.comRegs = p.retiradas; medio = '<p class="paso">Tocá en el mapa a dónde se retira tu ejército.</p>'; }
    return panel(['elegi', 'respuesta', 'bajas', 'seguis', 'avancePL'].includes(p.accion) ? 'lib' : 'som', cap, t, fuerzas + x + medio, pie);
  }

  // --- Ficha de una región: qué hay, cuánto vale, a dónde va. También sirve para modificarlo ---
  function verRegion(r) {
    const A = W.asentamiento(r), R = W.region(r), an = W.analizar(S), h = [];
    h.push(`${A && A.tipo !== 'villa' && LUGARES.has(r) ? `<div class="sitio"><img src="img/lugares/${r}.webp" alt="">` : '<div>'}<p class="gris">${[R.nac ? `Tierras ${W.deNacion[R.nac]}` : 'Tierra de nadie', A ? { baluarte: 'Baluarte', ciudad: 'Ciudad' }[A.tipo] || 'Villa' : W.FORTIFICACION[r] ? 'Fortificación' : '', A && A.pv ? pl(A.pv, 'Punto de Victoria', 'Puntos de Victoria') : '', A ? (W.controla(S, r) === 'S' ? 'de la Sombra' : 'tuyo') : ''].filter(Boolean).join(' · ')}</p></div>`);
    for (const bd of ['PL', 'S']) {
      const enc = W.sitiados(S, r, bd), t = W.tropaEn(S, r, bd); if (!t || W.esVacia(t)) continue;
      h.push(`<h3 class="${bd === 'S' ? 's' : 'l'}">${bd === 'S' ? 'La Sombra' : 'Los Pueblos Libres'}${enc ? ' · asediados' : ''}</h3><p class="paso">${e(W.decirTropa(t))}.</p>${t.pj.length ? `<div class="caras">${t.pj.map((p) => cara(p)).join('')}</div>` : ''}`);
      if (W.nU(t)) h.push(`<p>Vale <b>${W.valorTropa(S, t)}</b>${W.defensaEn(S, r, bd) !== 'abierto' ? `; defendiendo, <b>${W.valorDefensa(S, r, bd)}</b>` : ''}.</p>`);
      if (bd === 'S' && W.nU(t)) { const o = an.objetivoDe(r); if (o) h.push(`<p>${terminos('Objetivo')}: <b>${e(N(o.objetivo))}</b>, a ${pl(o.dist, 'región', 'regiones')}. ${an.movil(r) ? 'Es un ejército móvil.' : 'No es móvil.'}</p>`); }
    }
    if (r === S.com.lugar && !W.enMordor(S)) h.push(`<p>La Comunidad está acá, con ${S.com.avance} de Avance.</p>`);
    if (U.edita) {
      const fila = (t, bd, k, n, v) => campo(t, cuenta('ed', `${bd}|${k}|${n || ''}`, v, 0, 99));
      for (const bd of ['PL', 'S']) { const t = W.tropaEn(S, r, bd) || T(), ns = bd === 'S' ? W.OSCURAS : W.LIBRES;
        h.push(`<h3 class="${bd === 'S' ? 's' : 'l'}">${bd === 'S' ? 'La Sombra' : 'Los Pueblos Libres'}</h3>`, ...ns.flatMap((n) => { const q = t.u[n] || [0, 0]; const ver = U.edTodo || q[0] || q[1] || (A && A.nac === n) || (R.nac === n); return ver ? [fila(`Regulares ${W.deNacion[n]}`, bd, 'reg', n, q[0]), fila(`Élites ${W.deNacion[n]}`, bd, 'eli', n, q[1]), ...(bd === 'PL' ? [fila(`Líderes ${W.deNacion[n]}`, bd, 'lid', n, t.l[n] || 0)] : [])] : []; }), bd === 'S' ? fila('Nazgûl', bd, 'naz', '', t.naz) : ''); 
        if (t.pj.length) h.push(`<div class="lista">${t.pj.map((p) => b('edPj', `Sacar a ${PJ(p)}`, { v: `${bd}|${p}`, c: 'ch' })).join('')}</div>`); }
      const cs = W.listaCompaneros(S).filter((p) => W.donde(S, p) !== r), dn = (p) => (S.com.companeros.includes(p) ? 'en la Comunidad' : W.donde(S, p) ? `en ${e(N(W.donde(S, p)))}` : 'fuera del juego');
      if (U.edComp) h.push(`<h3 class="l" id="edComp">Compañeros</h3><p class="gris">${cs.length ? `Tocá a quién poner en ${e(R.n)}.` : 'Ya están todos acá.'}</p><div class="fichas">${cs.map((p) => ficha('ponComp', p, false, dn(p))).join('')}</div>`);
      h.push(`<div class="lista">${U.edTodo ? '' : b('edTodo', 'Otras Naciones', { c: 'ch' })}${U.edComp ? '' : b('edComp', 'Compañeros', { c: 'ch' })}${A ? b('control', `Pasar el control a ${W.controla(S, r) === 'S' ? 'los Pueblos Libres' : 'la Sombra'}`, { c: 'ch' }) : ''}</div>`);
    }
    return panel('', 'Región', e(R.n), h.join(''), (U.edita ? b('noEdita', 'Listo', { c: 'a gr' }) : b('edita', 'Modificar', { c: 'ch' })) + b('cerrarVer', 'Volver', { c: 'gr' }));
  }

  // --- Marcadores: se usan en la ventana y al tocarlos en el tablero ---
  const NOM_G = (p) => (p === 'gollum' ? 'Gollum' : PJ(p));
  const cartaPJ = (p) => `<div class="conCarta"><button data-a="lupa" data-v="img/personajes/${p}_t.webp" aria-label="Ver la carta de ${NOM_G(p)}"><img class="carta" src="img/personajes/${p}_t.webp" alt="${NOM_G(p)}"></button></div>`;
  const elegirGuia = () => { const l = W.puedenGuiar(S), g = W.guia(S); return l.length > 1 ? `<div class="fichas">${l.map((p) => ficha('guia', p, p === g, `Nivel ${W.PERSONAJES[p].nivel}`)).join('')}</div>` : ''; };
  const BL = {
    com: () => { const C = S.com, M = W.enMordor(S); return `${campo('Corrupción', cuenta('mk', 'corrupcion', C.corrupcion, 0, 12))}${M ? campo('Marca de Mordor', cuenta('mk', 'mordor', C.mordor, 0, 5)) : campo('Avance', cuenta('mk', 'avance', C.avance, 0, 12))}${campo('Está', b('oculta', C.oculta ? 'Oculta' : 'Descubierta', { c: 'ch' }))}${M ? '' : campo(`Figura en ${e(N(C.lugar))}`, b('lugarCom', 'Cambiar', { c: 'ch' }))}`; },
    grupo: () => `<div class="caras">${Object.keys(W.COMPANEROS).map((p) => `<button data-a="mkComp" data-v="${p}" ${W.donde(S, p) ? 'disabled' : ''} aria-label="${PJ(p)}" aria-pressed="${S.com.companeros.includes(p)}">${cara(p, S.com.companeros.includes(p) ? '' : 'no')}</button>`).join('')}</div>`,
    an: () => campo('Tuyos', cuenta('mk', 'anPl', S.anillos.pl, 0, 3)) + campo('De la Sombra', cuenta('mk', 'anS', S.anillos.s, 0, 3)),
    pv: () => campo('La Sombra', cuenta('mk', 'pvS', W.pv(S, 'S'), 0, 20)) + campo('Pueblos Libres', cuenta('mk', 'pvPL', W.pv(S, 'PL'), 0, 20)),
    pol: () => [...W.LIBRES, ...W.OSCURAS].map((n) => `<div class="campo"><span class="esc1"><img src="img/naciones/${n}.webp" alt=""><span>${NN(n)}<br><button class="term" data-a="activa" data-v="${n}">${S.nac[n].activa ? 'Activa' : 'Pasiva'}</button></span></span><span class="cuenta"><button data-a="paso" data-v="${n}|1" ${S.nac[n].paso >= 3 ? 'disabled' : ''} aria-label="retroceder">−</button><b style="min-width:6.2rem;font-size:1.05rem">${S.nac[n].paso ? `a ${pl(S.nac[n].paso, 'paso', 'pasos')}` : 'En Guerra'}</b><button data-a="paso" data-v="${n}|-1" ${S.nac[n].paso <= 0 ? 'disabled' : ''} aria-label="avanzar">+</button></span></div>`).join(''),
  };
  const pvDe = (bd) => { const l = W.conquistas(S, bd), a = (S.ajustePV && S.ajustePV[bd]) || 0; return `<p>${bd === 'S' ? 'La Sombra' : 'Vos'}: ${l.length ? l.map((k) => `${e(N(k))} (${W.ASENTAMIENTOS[k].pv})`).join(', ') : 'nada conquistado'}${a ? `, y ${a > 0 ? '+' : '−'}${Math.abs(a)} a mano` : ''}.</p>`; };
  const PISTA = {
    com: () => ['Marcador de la Comunidad', BL.com()], mordor: () => ['La Marca de Mordor', W.enMordor(S) ? BL.com() : '<p class="paso">La Comunidad todavía no entró en Mordor.</p>'],
    pv: () => ['Puntos de Victoria', `${BL.pv()}<h3>De dónde salen</h3>${pvDe('S')}${pvDe('PL')}<p class="gris">La app los suma sola al conquistar. Si el control de un Asentamiento está mal, conviene tocar esa región y «Modificar».</p>`],
    anL: () => ['Anillos Élficos', BL.an()], anS: () => ['Anillos Élficos', BL.an()], pol: () => ['Marcador Político', BL.pol()],
    guia: () => { const g = W.guia(S), l = W.puedenGuiar(S); return [`Guía: ${NOM_G(g)}`, `<div>${cartaPJ(g)}<p>${g === 'gollum' ? 'No quedan Compañeros en la Comunidad: guía Gollum.' : `Guía siempre el Compañero de mayor Nivel. ${l.length > 1 ? 'Hay empate, así que elegís vos. Se cambia en la fase de la Comunidad:' : 'Ahora es el único de ese Nivel.'}`}</p></div>${elegirGuia()}`]; },
    mesa: () => ['Cartas de la Sombra en mesa', S.mesa.length ? S.mesa.map((c) => { const C = W.CARTAS[c]; return `<div class="cartaMesa"><button data-a="lupa" data-v="img/cartas/${c}.webp" aria-label="Agrandar ${e(C.n)}"><img class="carta" src="img/cartas/${c}.webp" alt=""></button><div><h3>${e(C.n)}</h3>${C.texto.map((t) => `<p>${e(t)}</p>`).join('')}${b('sacarMesa', 'Descartar', { v: c, c: 'ch' })}</div></div>`; }).join('') + '<p class="gris">La app descarta sola las que caducan. Usá «Descartar» cuando la saques vos o si la carta pide descartarla y sigue acá.</p>' : '<p class="paso">Ninguna por ahora. Acá van a aparecer las que la Sombra juegue y queden en juego.</p>'],
    grupo: () => ['Compañeros en la Comunidad', `<p class="gris">Tocá una cara solo si hay que sacarla o devolverla a mano. Para separarlos, usá tu acción.</p>${BL.grupo()}`],
  };
  const verPista = (k) => { const [t, h] = PISTA[k](); return panel('lib', 'En el tablero', e(t), h, b('cerrarVer', 'Listo', { c: 'a gr' })); };

  // --- Ventanas ---
  const vent = (t, h) => `<div class="vent"><header><span>${t}</span><button class="bt" data-a="cerrar">Cerrar</button></header><div class="cuerpo">${h}</div></div>`;
  const regla = (k) => { const g = W.GLOSARIO[k], v = (q) => { const t = typeof q === 'function' ? q(S) : q; return t ? `<p>${W.marcarTerminos(e(t), (x, m) => `<button class="term" data-a="regla" data-v="${x}">${m}</button>`, new Set([k]))}</p>` : ''; }; return `<div class="regla">${(g.d || []).map(v).join('')}${g.ol ? `<ol>${g.ol.map((q) => `<li>${e(q)}</li>`).join('')}</ol>` : ''}${(g.d2 || []).map(v).join('')}</div>`; };
  const LUGARES = new Set('angmar baraddur bosque comarca dolamroth dolguldur edoras erebor gundabad helm lejanoharad lorien minasmorgul minastirith morannon moria orthanc pelargir puertos rivendel umbar valle'.split(' '));
  const MOD = {
    lupa: () => `<button data-a="cerrar" aria-label="Cerrar"><img class="zoom" src="${U.modal[1]}" alt=""></button>`,
    menu: () => vent('Menú', `<div class="col1">${b('abrir', 'Registro de la partida', { v: 'registro' })}${b('abrir', 'Marcadores y Política', { v: 'marcadores' })}${b('abrir', 'Reglas y cómo se usa', { v: 'reglas' })}${b('exportar', 'Guardar una copia de la partida')}${b('importar', 'Cargar una copia')}${b('pantalla', 'Pantalla completa')}${instalada() ? '' : b('instalar', 'Instalar como app')}${U.f.seguro ? b('nueva', 'Sí, abandonar esta partida', { c: 'p' }) : b('seguro', 'Nueva partida')}</div>`),
    registro: () => { let t = null; return vent('Registro', `<ul class="reg">${S.registro.filter((r) => !r.secreto || S.ganador).slice(-250).reverse().map((r) => { const c = r.t !== t ? `<li class="t">Turno ${r.t}</li>` : ''; t = r.t; return `${c}<li>${e(r.txt)}</li>`; }).join('')}</ul>`); },
    reglas: () => vent('Reglas y cómo se usa', `<div class="regla ayuda">${W.AYUDA.map(([t, h], i) => `<details${i ? '' : ' open'}><summary>${t}</summary>${h}</details>`).join('')}</div>`),
    regla: () => vent(e(W.GLOSARIO[U.modal[1]].t), regla(U.modal[1])),
    sacaComp: () => { const p = U.modal[1]; return vent('Colocar un Compañero', `<div class="regla"><p>${PJ(p)} todavía está en la Comunidad. ¿Colocarlo fuera, en ${e(N(U.ver))}?</p></div><div class="col1">${b('ponCompSi', `Colocar en ${e(N(U.ver))}`, { v: p, c: 'a gr' })}${b('cerrar', 'Dejar en la Comunidad')}</div>`); },
    instalar: () => vent('Instalar como app', `<div class="regla">${/iPhone|iPad/.test(navigator.userAgent) ? '<p>1. Abrí esta página en Safari.</p><p>2. Tocá Compartir.</p><p>3. Elegí «Agregar a inicio».</p>' : '<p>1. Abrí esta página en Chrome.</p><p>2. Tocá el menú ⋮.</p><p>3. Elegí «Instalar app» o «Agregar a la pantalla principal».</p>'}</div>`),
    marcadores: () => vent('Marcadores', `<p class="gris">La app los lleva sola. Tocá acá solo para modificar algo, por ejemplo por una carta tuya. También podés tocarlos en el tablero.</p><div class="dos"><div><h3>Comunidad</h3>${BL.com()}<h3>En la Comunidad</h3>${BL.grupo()}${W.puedenGuiar(S).length > 1 ? `<h3>Guía</h3>${elegirGuia()}` : campo('Guía', NOM_G(W.guia(S)))}
        <h3>Puntos de Victoria</h3>${BL.pv()}<h3>Anillos Élficos</h3>${BL.an()}<h3>Dados</h3>${campo('Te quedan', cuenta('mk', 'quedan', S.pl.quedan, 0, 6))}${campo('En la Casilla de Búsqueda', cuenta('mk', 'caza', S.caza, 0, 12))}</div>
        <div><h3>Política</h3>${BL.pol()}<h3>Cartas de la Sombra</h3><p>${pl(S.mano.length, 'carta', 'cartas')} en la mano.</p>${S.mesa.length ? `<p>Sobre la mesa:</p>${S.mesa.map((c) => campo(`<button class="term" data-a="lupa" data-v="img/cartas/${c}.webp">${e(W.CARTAS[c].n)}</button>`, b('sacarMesa', 'Descartar', { v: c, c: 'ch' }))).join('')}` : ''}</div></div>`),
    politica: () => vent('Avanzar en la Política', `<div class="col1">${W.LIBRES.map((n) => { const X = S.nac[n], off = X.paso <= (X.activa ? 0 : 1) || (S.mesa.includes('E20') && !X.activa); return b('pol', escudo(n, `${NN(n)}<small>${X.paso ? `a ${pl(X.paso, 'paso', 'pasos')} de En Guerra, ${X.activa ? 'activa' : 'pasiva'}` : 'En Guerra'}</small>`), { v: n, off }); }).join('')}</div>`),
    anillo: () => vent('Usar un Anillo Élfico', S.pl.dados ? `<p>${U.f.i === undefined ? 'Tocá el dado que cambiás.' : '¿A qué cara?'} El Anillo pasa a la Sombra.</p><div class="lista">${U.f.i === undefined ? S.pl.dados.map((d, i) => (d.usado ? '' : dado(d.c, { pl: true, gr: true, a: 'anD', v: i }))).join('') : 'CEMH'.split('').map((c) => dado(c, { pl: true, gr: true, a: 'anC', v: c })).join('')}</div>` : `<p>Cambiá la cara de un dado tuyo en la mesa. El Anillo pasa a la Sombra.</p>${b('anC', 'Hecho', { v: 'C', c: 'a' })}`),
  };

  // --- Dibujar ---
  const AN = W.TABLERO.an, AL = W.TABLERO.al, VB = [0, 0, AN, AL]; let vista = null, focoAnt = '';
  function marcas(p) { // qué se resalta en el mapa
    if (U.m) { const r = U.m.regs(); return { opciones: r, aros: U.m.aro ? [U.m.aro] : [], mias: true }; }
    if (U.ver) return U.ver[0] === '@' ? {} : { aros: [U.ver], mias: true };
    if (p.tipo === 'orden') { const f = [], a = []; for (const q of p.datos.efs || []) { if (q.m === 'mover') f.push([q.de, q.a]); else a.push(q.r || q.a); } const t = p.datos.ataca; if (t) { f.push([t.de, t.a]); a.push(t.a); } return { flechas: f, aros: a }; }
    if (p.tipo === 'batalla') return { aros: [S.batalla.a], flechas: p.marca ? [p.marca] : p.accion === 'avanza' ? [[S.batalla.de, S.batalla.a]] : [], opciones: U.f.ret ? p.retiradas : [] };
    if (U.comRegs && U.comRegs.length && (p.tipo === 'pide' || p.tipo === 'sigueAccion')) return { opciones: U.comRegs, aros: U.f.lugar ? [U.f.lugar] : [], mias: true };
    return {};
  }
  function dibujar() {
    const app = $('app');
    if (!S) { portada(); return modal(); }
    if (S.ganador && !U.verFin) { U.p = W.pendiente(S); final(); return modal(); }
    if (!$('mapa')) { app.innerHTML = `<main class="mesa"><header class="banda" id="banda"></header><div class="tira" id="tira"></div><div class="plano" id="plano"><img class="tab" id="tab" src="${W.TABLERO.img}" alt="" draggable="false" style="width:${AN}px;height:${AL}px"><svg class="mapa" id="mapa" role="img" aria-label="Mapa">${DIB.fijo()}<g id="vivo" class="vivo"></g></svg><div class="lupas"><button data-a="zoom" data-v="1.4" aria-label="Acercar">+</button><button data-a="zoom" data-v=".714" aria-label="Alejar">−</button><button data-a="todo" aria-label="Ver todo">⤢</button></div></div><section class="panel" id="panel"></section></main>`; gestos(); vista = null; focoAnt = ''; }
    const p = W.pendiente(S); U.comRegs = null; U.p = p;
    const mod = U.m, pan = U.ver ? (U.ver[0] === '@' ? verPista(U.ver.slice(1)) : verRegion(U.ver)) : mod ? panel('lib', mod.cap, e(mod.t), `<p class="paso">${e(mod.p)}</p>${mod.extra ? mod.extra() : ''}`, `${mod.pie ? mod.pie() : ''}${mod.fin ? '' : b('volver', 'Cancelar', { c: 'ch' })}`) : PAN[p.tipo](p);
    $('banda').innerHTML = `<h1>Turno ${S.turno || 1} · Estrategia ${W.nombreEstrategia(S) === 'Militar' ? 'Militar' : 'de Corrupción'}</h1><button class="bt enMesa" data-a="verMesa" aria-label="Cartas de la Sombra sobre la mesa: ${S.mesa.length}">${S.mesa.length ? S.mesa.map((c) => `<img src="img/cartas/${c}.webp" alt="" decoding="sync">`).join('') : '<b>0</b>'}<small>${S.mesa.length === 1 ? 'Carta' : 'Cartas'}<br>en mesa</small></button><button class="bt" data-a="deshacer" ${hist.length ? '' : 'disabled'}>Deshacer</button><button class="bt" data-a="abrir" data-v="registro">Registro</button><button class="bt rayas" data-a="abrir" data-v="menu" aria-label="Menú" title="Menú"><i></i><i></i><i></i></button>`;
    const C = S.com, nac = (n) => `<span class="${S.nac[n].paso === 0 ? 'gue' : S.nac[n].activa ? '' : 'pas'}" title="${NN(n)}"><img src="img/naciones/${n}.webp" decoding="sync" alt="${NN(n)}"><i>${S.nac[n].paso || '⚔'}</i></span>`;
    $('tira').innerHTML = `<div class="chip"><b class="s">${W.pv(S, 'S')}/10</b><small>Sombra</small><b class="l">${W.pv(S, 'PL')}/4</b><small>Pueblos<br>Libres</small></div>
      <button class="chip" data-a="abrir" data-v="marcadores"><b>${C.corrupcion}</b><small>de 12<br>Corrupción</small></button>
      <button class="chip" data-a="irCom"><b>${W.enMordor(S) ? C.mordor : C.avance}</b><small>${W.enMordor(S) ? 'de 5<br>en Mordor' : `Avance<br>${e(N(C.lugar))}${C.oculta ? '' : ' · Descubierta'}`}</small></button>
      <button class="chip nacs" data-a="abrir" data-v="marcadores">${[...W.LIBRES, ...W.OSCURAS].map(nac).join('')}</button>
      <div class="chip"><small>Anillos</small><b class="l">${S.anillos.pl}</b><b class="s">${S.anillos.s}</b></div>
      <div class="chip dd${S.dados.length > 7 ? ' muchos' : ''}">${S.dados.length ? S.dados.map((d) => dado(d.c, { u: d.usado })).join('') : '<small>La Sombra<br>no tiró</small>'}<i class="barra" aria-hidden="true">/</i>${dado('O')}<b class="s" title="Dados en la Casilla de Búsqueda">${S.caza}</b></div>`;
    const el = $('panel'), mismo = el.dataset.k === claveP(p), y = el.scrollTop; el.className = 'panel ' + pan.c; el.innerHTML = pan.h; el.dataset.k = claveP(p); el.scrollTop = mismo ? y : 0;
    const M = marcas(p); $('vivo').innerHTML = DIB.vivo(S, M);
    const op = new Set(M.opciones || []); $('mapa').classList.toggle('no', !!(U.m && op.size)); document.querySelectorAll('.pista').forEach((c) => c.classList.toggle('sel', c.dataset.r === U.ver)); document.querySelectorAll('.celda').forEach((c) => c.classList.toggle('opc', op.has(c.dataset.r)));
    const foco = [...(M.aros || []), ...(M.flechas || []).flat()], cl = claveP(p) + foco.join();
    if (!vista) verTodo(); if (cl !== focoAnt && foco.length && !U.m && !U.ver) enfocar(foco); focoAnt = cl;
    modal();
  }
  const claveP = (p) => `${S.registro.length}${p.tipo}${p.accion || p.orden || ''}${U.ver || ''}${U.m ? U.m.t : ''}${U.f.i || ''}`;
  const modal = () => { const m = $('modal'); m.hidden = !U.modal; const c = m.querySelector('.cuerpo'), y = c ? c.scrollTop : 0, k = U.modal && U.modal.join(); m.innerHTML = U.modal ? MOD[U.modal[0]]() : ''; const d = m.querySelector('.cuerpo'); if (d && m.dataset.k === k) d.scrollTop = y; m.dataset.k = k || ''; };
  function portada() {
    const g = leer();
    $('app').innerHTML = `<main class="portada"><div class="arte" style="background-image:url(img/arte/portada.webp)"></div><div class="txt"><h1>La Guerra del Anillo</h1><p class="sub">Modo solitario contra el bot Queller</p><p class="girar">Girá la tablet: se juega mejor en horizontal.</p><div class="lista">${g ? b('continuar', `Seguir en el turno ${g.S.turno || 1}`, { c: 'p' }) : ''}${g && !U.f.seguro ? b('seguro', 'Nueva partida') : b('nueva', g ? 'Sí, empezar de cero' : 'Nueva partida', { c: g ? '' : 'p', s: g ? 'se pierde la partida guardada' : '' })}${b('abrir', 'Reglas', { v: 'reglas' })}${b('importar', 'Cargar una copia')}${instalada() ? '' : b('instalar', 'Instalar como app')}</div></div></main>`;
  }
  function final() {
    const s = S.ganador.bando === 'S';
    $('app').innerHTML = `<main class="portada"><div class="arte" style="background-image:url(img/arte/${s ? 'rey_brujo' : 'gandalf'}.webp)"></div><div class="txt"><h1>${s ? 'La Sombra cubre la Tierra Media' : 'Los Pueblos Libres triunfan'}</h1><p style="font-size:1.35rem">En el turno ${S.turno}, ${e(S.ganador.motivo)}.</p><div class="lista">${b('nueva', 'Nueva partida', { c: 'p' })}${b('verFin', 'Ver el tablero')}${b('abrir', 'Registro', { v: 'registro' })}${b('deshacer', 'Deshacer')}</div></div></main>`;
  }

  // Solo en tablets: en un celular la app se usa mejor en vertical.
  const vertical = matchMedia('(orientation: portrait) and (min-width: 600px)'), avisarGiro = () => { if (vertical.matches && $('mapa')) avisar('Se juega mejor en horizontal: girá la tablet.'); };
  vertical.addEventListener('change', avisarGiro);

  // --- Mover y ampliar el mapa ---
  const caja = () => { const r = $('plano').getBoundingClientRect(); return [r.width || 1, r.height || 1, r]; };
  function poner() {
    const [w, h] = caja(), k0 = Math.min(w / AN, h / AL); vista.k = Math.max(k0, Math.min(3, vista.k));
    const vw = w / vista.k, vh = h / vista.k, li = (c, v, a, z) => (v >= z - a ? (a + z) / 2 : Math.max(a + v / 2, Math.min(z - v / 2, c)));
    vista.x = li(vista.x, vw, VB[0], VB[2]); vista.y = li(vista.y, vh, VB[1], VB[3]);
    $('mapa').setAttribute('viewBox', `${vista.x - vw / 2} ${vista.y - vh / 2} ${vw} ${vh}`);
    $('tab').style.transform = `translate(${w / 2 - vista.x * vista.k}px, ${h / 2 - vista.y * vista.k}px) scale(${vista.k})`;
    $('mapa').style.setProperty('--e', Math.max(1, Math.min(1.35, 0.72 / vista.k)).toFixed(2)); // de lejos, fichas más grandes
  }
  const verTodo = () => { vista = { x: AN / 2, y: AL / 2, k: 0 }; poner(); };
  function enfocar(rs) {
    const p = rs.map((r) => W.POS[r]), x0 = Math.min(...p.map((q) => q[0])), x1 = Math.max(...p.map((q) => q[0])), y0 = Math.min(...p.map((q) => q[1])), y1 = Math.max(...p.map((q) => q[1])), [w, h] = caja();
    vista = { x: (x0 + x1) / 2, y: (y0 + y1) / 2, k: Math.min(1.25, w / (x1 - x0 + 420), h / (y1 - y0 + 360)) }; poner();
  }
  function gestos() {
    const el = $('mapa'), pt = new Map(); let movio = false, dist = 0;
    el.addEventListener('pointerdown', (ev) => { pt.set(ev.pointerId, [ev.clientX, ev.clientY]); try { el.setPointerCapture(ev.pointerId); } catch (x) { /* puntero sintético */ } if (pt.size === 1) movio = false; else dist = 0; ev.pointerType === 'mouse' && ev.preventDefault(); });
    el.addEventListener('pointermove', (ev) => {
      const a = pt.get(ev.pointerId); if (!a) return; const n = [ev.clientX, ev.clientY];
      if (pt.size === 1) { if (!movio && Math.hypot(n[0] - a[0], n[1] - a[1]) < 9) return; movio = true; vista.x -= (n[0] - a[0]) / vista.k; vista.y -= (n[1] - a[1]) / vista.k; pt.set(ev.pointerId, n); poner(); return; }
      movio = true; pt.set(ev.pointerId, n); const [p, q] = [...pt.values()], d = Math.hypot(p[0] - q[0], p[1] - q[1]); if (dist) lupa(d / dist, (p[0] + q[0]) / 2, (p[1] + q[1]) / 2); dist = d;
    });
    const fin = (ev) => { if (!pt.delete(ev.pointerId)) return; dist = 0; if (ev.type === 'pointerup' && !movio && !pt.size) { const c = document.elementFromPoint(ev.clientX, ev.clientY), r = c && c.closest && c.closest('[data-r]'); if (r) tocar(r.dataset.r); } };
    el.addEventListener('pointerup', fin); el.addEventListener('pointercancel', fin);
    el.addEventListener('wheel', (ev) => { ev.preventDefault(); lupa(ev.deltaY < 0 ? 1.15 : 0.87, ev.clientX, ev.clientY); }, { passive: false });
  }
  function lupa(f, cx, cy) { const [w, h, r] = caja(), dx = (cx === undefined ? 0 : cx - r.left - w / 2), dy = (cy === undefined ? 0 : cy - r.top - h / 2), k = vista.k; vista.k = Math.max(Math.min(w / AN, h / AL), Math.min(3, k * f)); vista.x += dx / k - dx / vista.k; vista.y += dy / k - dy / vista.k; poner(); }
  function tocar(r) {
    if (r[0] === '@') { if (U.m) return avisar('Primero completá o cancelá lo que está en curso.'); if (!U.antes) U.antes = { ...vista }; U.ver = r; U.edita = false; const [x, y, an, al] = DIB.PISTAS[r.slice(1)], [w, h] = caja(); vista = { x: x + an / 2, y: y + al / 2, k: Math.min(1.5, w / (an + 60), h / (al + 60)) }; poner(); return dibujar(); }
    if (U.m) { if (U.m.regs().includes(r)) return U.m.tap(r); const no = U.m.no && U.m.no(r); return avisar(no ? (no.endsWith('.') ? no : no + '.') : `${N(r)} no se puede elegir ahora.`); }
    if (!U.ver && U.comRegs && U.comRegs.includes(r)) { if (U.p.tipo === 'batalla') return hacer(() => W.confirmarBatalla(S, U.p, { respuesta: 'retirada', region: r })); if (U.p.tipo === 'pide' && S.pide.tipo === 'bajas') U.f.r = r; else U.f.lugar = r; return dibujar(); }
    U.ver = r; U.edita = false; U.edTodo = U.edComp = false; return dibujar();
  }
  W.app = { get S() { return S; }, set S(v) { S = v; hist = []; U = limpio(); dibujar(); }, get U() { return U; }, tocar };

  // --- Acciones ---
  const alternar = (l, x) => (l.includes(x) ? l.filter((q) => q !== x) : [...l, x]);
  const ajustar = (bd, d) => { S.ajustePV = S.ajustePV || { S: 0, PL: 0 }; S.ajustePV[bd] += d; W.anotar(S, `Modificaste los Puntos de Victoria ${bd === 'S' ? 'de la Sombra' : 'de los Pueblos Libres'}: ${W.pv(S, bd)}.`); W.cambio(S, 'tablero'); };
  const pasoMk = { pvS: (d) => ajustar('S', d), pvPL: (d) => ajustar('PL', d), corrupcion: (d) => W.corrupcion(S, d), avance: (d) => { S.com.avance += d; }, mordor: (d) => W.pasoMordor(S, d), anPl: (d) => { S.anillos.pl += d; }, anS: (d) => { S.anillos.s += d; }, quedan: (d) => { S.pl.quedan += d; S.pl.dados = null; S.pl.voluntad = null; S.pl.salteo = S.turno; W.cambio(S, 'dadosPL'); }, caza: (d) => { S.caza += d; } };
  const A = {
    nueva: () => { S = W.nuevaPartida(); hist = []; U = limpio(); guardar(); dibujar(); avisarGiro(); }, continuar: () => { const g = leer(); if (g) { S = g.S; hist = g.hist || []; } U = limpio(); dibujar(); avisarGiro(); }, inicio: () => { S = null; U = limpio(); dibujar(); },
    seguro: () => { U.f.seguro = true; dibujar(); }, deshacer: () => { if (!hist.length) return; S = JSON.parse(hist.pop()); U = limpio(); guardar(); dibujar(); },
    abrir: (v) => { U.modal = [v]; if (v !== 'menu' || !U.m) U.f.seguro = false; dibujar(); }, cerrar: () => { U.modal = U.modal && U.modal[0] === 'lupa' && U.modal[2] ? [U.modal[2]] : null; dibujar(); }, lupa: (v) => { U.modal = ['lupa', v, U.modal && U.modal[0]]; dibujar(); }, verFin: () => { U.verFin = true; dibujar(); }, regla: (v) => { U.modal = ['regla', v]; dibujar(); },
    volver: () => { const c = U.f; U = limpio(); U.f = c; dibujar(); }, atrasModo: () => U.m.atras(), hechoModo: (v) => U.m.hecho(v),
    zoom: (v) => lupa(+v), todo: () => verTodo(), irCom: () => { if (W.enMordor(S)) { tocar('@mordor'); } else { enfocar([S.com.lugar]); U.ver = S.com.lugar; U.edita = false; dibujar(); } },
    verGuia: () => tocar('@guia'), verMesa: () => { if (U.m) return avisar('Primero completá o cancelá lo que está en curso.'); U.modal = null; U.ver = '@mesa'; U.edita = false; dibujar(); }, cerrarVer: () => { if (U.antes) { vista = U.antes; U.antes = null; poner(); } U.ver = null; dibujar(); }, edita: () => { U.edita = true; dibujar(); }, noEdita: () => { U.edita = false; dibujar(); }, edTodo: () => { U.edTodo = true; dibujar(); }, edComp: () => { U.edComp = true; dibujar(); const x = $('edComp'); if (x) x.scrollIntoView({ block: 'start' }); },
    ponComp: (p) => { if (S.com.companeros.includes(p)) { U.modal = ['sacaComp', p]; return dibujar(); } A.ponCompSi(p); },
    ponCompSi: (p) => { const r = U.ver, x = W.LIBRES.filter((n) => !S.nac[n].activa); U.modal = null; if (hacer(() => W.colocarCompanero(S, p, r), true)) { const y = x.filter((n) => S.nac[n].activa); if (y.length) avisar(`${PJ(p)} activa la Nación: ${y.map(NN).join(', ')}.`); } },
    ed: (v) => { const [bd, k, n, d] = v.split('|'); hacer(() => W.editar(S, bd, U.ver, k, +d, n || undefined), true); }, edPj: (v) => { const [bd, p] = v.split('|'); hacer(() => W.editar(S, bd, U.ver, p, -1), true); },
    control: () => hacer(() => { const r = U.ver, a = W.otroBando(W.controla(S, r)); if (W.sitiados(S, r, W.otroBando(a)) || W.hayUnidades(S, r, W.otroBando(a))) throw new Error('Primero sacá las tropas de quien lo controla'); W.capturar(S, r, a); }, true),
    porque: () => { U.porque = !U.porque; dibujar(); },
    empezar: () => hacer(() => W.iniciarTurno(S)), tirar: () => hacer(() => W.tirar(S, W.pendiente(S).n)), mordor: () => hacer(() => W.entrarEnMordor(S)), finTurno: () => hacer(() => W.finTurno(S)),
    declarar: () => modo({ cap: 'Fase de la Comunidad', t: 'Declarar la Comunidad', p: `Tocá a dónde va la figura: hasta ${pl(S.com.avance, 'región', 'regiones')}.${S.mesa.includes('P03') ? ' Si el camino toca Moria, descartá «El Balrog de Moria» y robá una loseta de Búsqueda.' : ''}`, regs: () => Object.keys(W.VECINAS).filter((r) => W.DIST[S.com.lugar][r] <= S.com.avance), tap: (r) => hacer(() => { W.declarar(S, r); W.anotar(S, `Declaraste la Comunidad en ${N(r)}.`); }), no: () => 'No llega hasta ahí.' }),
    cargar: (c) => { U.carga.push(c); if (U.carga.length < S.pl.quedan) return dibujar(); const l = U.carga; hacer(() => W.cargarDadosPL(S, l)); }, descargar: (i) => { U.carga.splice(+i, 1); dibujar(); }, saltear: () => hacer(() => { S.pl.salteo = S.turno; }),
    dado: (i) => { U.dado = U.dado === +i ? undefined : +i; dibujar(); },
    ac: (k) => {
      if (k.startsWith('pj:')) { const id = k.slice(3), l = W.entradas(S, id); return l.length === 1 ? accion('personaje', { id, r: l[0] }) : modo({ cap: 'Tu acción', t: `Entra ${PJ(id)}`, p: 'Tocá dónde ponerlo.', regs: () => l, tap: (r) => accion('personaje', { id, r }) }); }
      if (k === 'ejercito') return modoMover((o) => { if (conLider('ejercito') && !W.llevaLider(S, o.t, 'PL')) { const i = S.pl.dados.findIndex((d) => !d.usado && 'HW'.includes(d.c)); if (i >= 0 && U.dado === undefined) U.dado = i; } accion('ejercito', o); });
      if (k === 'atacar') return modoAtacar((o) => accion('atacar', o));
      if (k === 'alistar') return modoAlistar((o) => accion('alistar', o));
      if (k === 'companeros') return modoSeparar((o) => accion('companeros', o));
      if (k === 'moverComp') return modoComp((o) => accion('moverComp', o));
      if (k === 'politica') return A.abrir('politica');
      return accion(k);
    },
    pol: (n) => accion('politica', { nacion: n }), pasar: () => hacer(() => W.accionPL(S, 'pasar')), anillo: () => { U.f = {}; A.abrir('anillo'); }, anD: (i) => { U.f.i = +i; dibujar(); }, anC: (c) => { const i = U.f.i || 0; hacer(() => W.anilloPL(S, i, c)); },
    sig: (k) => { const M = S.accionPL.movidos, f = (o) => hacer(() => W.seguirAccionPL(S, o)); if (k === 'ejercito') modoMover(f, { no: M }); if (k === 'alistar') modoAlistar(f, { no: [S.accionPL.ya], sinElite: true }); if (k === 'moverComp') modoComp(f, { no: M }); },
    finAcc: () => hacer(() => W.finAccionPL(S)),
    lib: (k) => { const cap = 'Tu carta'; if (k === 'reclutar') modoReclutarCarta(); if (k === 'region') modo({ cap, t: 'Modificar una región', p: 'Tocá la región donde cambió algo.', regs: () => Object.keys(W.VECINAS), tap: (r) => { U.m = null; U.ver = r; U.edita = true; U.edTodo = U.edComp = false; dibujar(); } }); if (k === 'mover') modoMover((o) => hacer(() => W.moverLibre(S, 'PL', o.de, o.a, o.t)), { libre: true, cap }); if (k === 'atacar') modoAtacar((o) => hacer(() => W.seguirAccionPL(S, { ataca: o })), { cap }); if (k === 'separar') modoSeparar((o) => hacer(() => W.separar(S, o.ids, o.a)), { cap }); },
    sel: (v) => { const [k, d] = v.split('|'); cambiarSel(k, +d); dibujar(); }, selPj: (p) => { U.sel.t.pj = alternar(U.sel.t.pj, p); dibujar(); }, id: (p) => { U.ids = alternar(U.ids, p); dibujar(); },
    hecho: () => { const p = U.p; hacer(() => W.confirmar(S, p)); }, resp: (v) => { const p = U.p; hacer(() => W.responder(S, p.k, v === '1')); },
    corr: (v) => { U.f.corr += +v.split('|')[1]; dibujar(); }, elim: (p) => { U.f.elim = alternar(U.f.elim, p); dibujar(); }, desc: () => { U.f.desc = !U.f.desc; U.f.lugar = null; dibujar(); }, quieta: () => { U.f.quieta = !U.f.quieta; dibujar(); },
    separarF: () => { const f = U.f; modoSeparar((o) => { if (hacer(() => W.separar(S, o.ids, o.a), true)) { U.m = null; U.f = { ...f, elim: f.elim.filter((p) => !o.ids.includes(p)) }; dibujar(); } }, { cap: 'Búsqueda' }); },
    comListo: () => { const f = U.f; hacer(() => W.resultadoComunidad(S, { corr: f.corr, eliminados: f.elim, desc: f.desc, lugar: f.lugar, quieta: f.quieta })); },
    impC: (n) => { U.f.n = +n; dibujar(); }, pideFin: () => hacer(() => { S.pide = null; }), unaR: () => { U.f.r = null; dibujar(); },
    bajaC: (k) => { const l = S.pide.donde.filter((q) => { const t = W.tropaEn(S, q.r, 'PL'); return t && W.nU(t); }), q = l[U.f.i || 0], o = +k < 0 ? null : W.opcionesBajas(S, W.tropaEn(S, q.r, 'PL'), U.f.n, q.solo)[+k]; hacer(() => { if (o) W.bajasEn(S, q.r, o); S.pide.donde = S.pide.donde.filter((z) => z.r !== q.r); if (!S.pide.donde.length) S.pide = null; }); },
    una: (k) => { const r = U.f.r, n = S.pide.solo; hacer(() => { W.editar(S, 'PL', r, k, -1, n); W.anotar(S, `Eliminaste una figura ${W.deNacion[n]} en ${N(r)}.`); S.pide = null; }); },
    imp: (v) => { const [k, n] = v.split('|'); U.f[k] = +n; dibujar(); }, impactos: () => { const p = U.p, f = U.f; hacer(() => W.batallaTirada(S, p, { impS: f.s, impL: f.l })); }, baja: (i) => { const o = U.p.ops[+i]; hacer(() => W.batallaBajas(S, o)); },
    ret: () => { U.f.ret = true; dibujar(); enfocar([S.batalla.a, ...U.p.retiradas]); }, noRet: () => { U.f.ret = false; dibujar(); },
    bat: (v) => { const p = U.p, t = v === 'avanzo' ? sel() : null; if (t && !W.nU(t)) return avisar('Para avanzar tiene que ir al menos una unidad.'); return hacer(() => W.confirmarBatalla(S, p, { carta: v === 'carta', respuesta: v, sigue: v === 'sigo', t })); },
    mk: (v) => { const [k, d] = v.split('|'); hacer(() => { pasoMk[k](+d); W.cambio(S, 'comunidad'); }, true); }, oculta: () => hacer(() => { S.com.oculta = !S.com.oculta; }, true), mkComp: (p) => hacer(() => { S.com.companeros = Object.keys(W.COMPANEROS).filter((q) => (q === p ? !S.com.companeros.includes(p) : S.com.companeros.includes(q))); }, true),
    guia: (p) => hacer(() => { S.com.guia = p; W.anotar(S, `El Guía es ${PJ(p)}.`); }, true),
    lugarCom: () => { U.modal = null; U.ver = null; modo({ cap: 'Modificar', t: '¿Dónde está la Comunidad?', p: 'Tocá su región.', regs: () => Object.keys(W.VECINAS), tap: (r) => hacer(() => { S.com.lugar = r; W.cambio(S, 'comunidad'); }) }); },
    paso: (v) => { const [n, d] = v.split('|'); hacer(() => { S.nac[n].paso += +d; W.cambio(S, 'tablero'); }, true); }, activa: (n) => hacer(() => { S.nac[n].activa = !S.nac[n].activa; }, true), sacarMesa: (c) => hacer(() => W.quitarDeMesa(S, c), true),
    exportar: () => { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([JSON.stringify(S)], { type: 'application/json' })); a.download = `queller-tablero-turno-${S.turno}.json`; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000); },
    importar: () => { const i = document.createElement('input'); i.type = 'file'; i.accept = '.json,application/json'; i.onchange = async () => { try { const n = JSON.parse(await i.files[0].text()); if (n.v !== 2 || !n.mapa) throw new Error(); W.pendiente(n); if (S) hist.push(JSON.stringify(S)); S = n; U = limpio(); guardar(); dibujar(); } catch (x) { avisar('Ese archivo no es una partida de esta app.'); } }; i.click(); },
    pantalla: () => { const d = document; Promise.resolve(d.fullscreenElement ? d.exitFullscreen() : d.documentElement.requestFullscreen()).catch(() => avisar('Este navegador no lo permite.')); U.modal = null; dibujar(); },
    instalar: () => { if (!instala) return A.abrir('instalar'); const i = instala; instala = null; Promise.resolve(i.prompt()).catch(() => A.abrir('instalar')); },
  };
  document.addEventListener('click', (ev) => { if (ev.target.id === 'modal') return A.cerrar(); const q = ev.target.closest('[data-a]'); if (q && !q.disabled) A[q.dataset.a](q.dataset.v); });
  window.addEventListener('resize', () => { if (S && vista) poner(); });
  window.addEventListener('beforeinstallprompt', (ev) => { ev.preventDefault(); instala = ev; });
  window.addEventListener('appinstalled', () => { instala = null; avisar('Listo: la app quedó instalada.'); });
  if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost')) navigator.serviceWorker.register('sw.js').catch(() => {});
  // Imágenes chicas listas en memoria, para que no aparezcan en blanco al redibujar.
  W.listas = [...[...'CEHMW'].map((c) => `dados/L_${c}`), ...[...'ACEHMO'].map((c) => `dados/S_${c}`), ...Object.keys(W.NACIONES).map((n) => 'naciones/' + n), ...['portadores', ...Object.keys(W.PERSONAJES)].flatMap((p) => ['retratos/' + p, 'fichas/' + p]), ...['avance', 'avance_desc', 'corrupcion', 'pv_l', 'pv_s', 'control_l', 'control_s', 'anillo0', 'anillo1', 'anillo2', 'anillo_s', ...W.LIBRES.flatMap((n) => [n + '_a', n + '_p']), ...W.OSCURAS.map((n) => n + '_a')].map((k) => 'marcas/' + k), ...['gollum', ...Object.keys(W.COMPANEROS)].map((p) => `personajes/${p}_a`), 'arte/rivendel', 'arte/torre'].map((u) => { const i = new Image(); i.src = `img/${u}.webp`; return i; });
  U = limpio(); dibujar();
})(window.WOTR);
