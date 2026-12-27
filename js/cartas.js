// Las 48 cartas de Evento de la Sombra con su efecto en el tablero.
//   simbolo: C Personaje, A Ejército, M Alistar   ini: Iniciativa de Combate   descubierta: exige «Comunidad descubierta»
//   loseta: agrega o hace robar una loseta de Búsqueda     caza: lo anterior, o puede sumar Corrupción
//   cond(x): null si no se puede jugar o no sirve; si no, la jugada { efs, ataca, pide, … }
//   pide: lo que hay que resolver en la mesa después: 'comunidad' (loseta o daño) o 'bajas' (tus tropas)
//   texto: instrucciones propias, no el texto impreso. Lo que cambia en el mapa se escribe solo.
(function (W) {
  const T = (o) => W.tropa(o), D = () => W.DIST, si = (v) => (v ? 0 : 1);
  const J = (S, s) => S.serv[s] === 'juego', G = (S, n) => W.enGuerra(S, n);
  const todas = (S) => W.OSCURAS.every((n) => G(S, n));
  const avanzo = (x) => !W.enMordor(x.S) && x.S.com.avance >= 1;
  const lejosDeAsent = (x) => W.enMordor(x.S) || !W.enAsentPL(x.S);
  const enMapa = (x) => !W.enMordor(x.S);
  const COM = { tipo: 'comunidad' };
  const LOS = 'Robá una loseta de Búsqueda. Si muestra un Ojo o es una Especial de la Comunidad, descartala sin efecto. Si no, resolvela como una Búsqueda con éxito.';
  const loseta = (n) => ({ loseta: true, caza: true, texto: [`Separá la loseta especial «${n}»: entra en la Reserva de Búsqueda cuando la Comunidad esté en Mordor. Si ya está, agregala ahora.`] });
  const robarLoseta = (...mas) => ({ loseta: true, caza: true, cond: (x) => lejosDeAsent(x) && { pide: COM }, texto: [LOS, ...mas] });

  // --- Tropas ---
  const u = (n, reg, eli = 0) => T({ u: { [n]: [reg, eli] } });
  const cupo = (S, r) => (W.sitiados(S, r, 'S') ? 5 : 10) - W.nU(W.tropaEn(S, r, 'S'));
  // Recluta «unidades» (Élites si hay, si no Regulares) o Regulares, hasta lo que entre. Va sobre una copia para no pasarse.
  function poner(x, lista) {
    const efs = []; let Q = W.probar(x.S, () => {});
    for (const [r, n, k, tipo] of lista) {
      if (W.hayUnidades(Q, r, 'PL') && !W.sitiados(Q, r, 'S')) continue;
      const R = Q.ref[n], lugar = Math.min(k, cupo(Q, r)), e = tipo === 'unidad' ? Math.min(lugar, R.eli) : 0, g = Math.min(lugar - e, R.reg);
      const e2 = tipo === 'elite' ? Math.min(lugar, R.eli) : e, g2 = tipo === 'elite' ? 0 : g;
      if (g2 + e2 <= 0) continue;
      const f = { m: 'poner', r, t: u(n, g2, e2) }; efs.push(f); W.aplicar(Q, [f]);
    }
    return efs;
  }
  const naz = (x, r, k) => { const n = Math.min(k, x.S.ref.naz); return n ? [{ m: 'poner', r, t: T({ naz: n }) }] : []; };
  const efs = (l) => (l.length ? { efs: l } : null);
  const conEjercito = (S) => [...W.ejercitos(S, 'S'), ...Object.keys(S.sitio).filter((r) => S.sitio[r].b === 'S')];
  const donde = (x, t, f = () => true) => W.filtrar(x.S, conEjercito(x.S).filter(f), W.prioEjercito(x.S, t));
  const cerca = (x) => (r) => x.A.dist(r);
  const suyos = (S, nac, f = () => true) => [...Object.keys(W.ASENTAMIENTOS), ...Object.keys(W.VILLAS)].filter((r) => W.asentamiento(r).nac === nac && W.controla(S, r) === 'S' && (!W.hayUnidades(S, r, 'PL') || W.sitiados(S, r, 'S')) && f(r));
  // Elige los k mejores, de a uno.
  const mejores = (x, l, crit, k) => { const o = []; let q = [...l]; while (q.length && o.length < k) { const r = W.filtrar(x.S, q, crit); o.push(r); q = q.filter((z) => z !== r); } return o; };
  const unidadCon = (x, n) => { const S = x.S, tipo = S.ref[n].eli ? [0, 1] : S.ref[n].reg ? [1, 0] : null; if (!tipo) return null; const r = donde(x, T({ u: { [n]: tipo } }), (k) => cupo(S, k) > 0); return r ? { efs: [{ m: 'poner', r, t: T({ u: { [n]: tipo } }) }] } : null; };

  // --- Movimientos ---
  // Una región junto a la Comunidad con un Nazgûl, después de moverlos.
  const cazar = (x) => { if (!avanzo(x) || !(x.S.nazgul > 0)) return null; const e = W.moverNazgul(x.S); return W.nazgulEnCom(W.probar(x.S, (q) => W.aplicar(q, e))) ? { efs: e } : null; };
  const contexto = (S, x) => ({ ...x, S, A: W.analizar(S), dado: 'A', excluidos: [], soloMover: false });
  // Mueve o ataca con el ejército que está en r (o con cualquiera de `rs`), si es móvil.
  function avance(S, x, rs, ataca = true) {
    const y = contexto(S, x); if (!ataca) y.soloMover = true;
    return W.PLANES.avanzarMovil(y, (o) => rs.includes(o.de));
  }
  const conNaz = (S) => W.ejercitos(S, 'S').filter((r) => { const t = W.enCampo(S, r, 'S'); return !W.sitiados(S, r, 'S') && (t.naz || t.pj.includes('brujo')); });
  function varios(S, x, k, buscar) { // encadena movimientos de ejércitos distintos
    const l = [], ya = []; let Q = S;
    for (let i = 0; i < k; i++) { const e = buscar(Q, ya); if (!e) break; l.push(...e); for (const f of e) ya.push(f.a); Q = W.probar(Q, (q) => W.aplicar(q, e)); }
    return l;
  }
  const unirse = (x, k, max) => varios(x.S, x, k, (Q, ya) => { const y = contexto(Q, x); y.excluidos = ya; const o = W.uniones(y, max); return o ? [{ m: 'mover', de: o.de, a: o.a, t: o.t }] : null; });

  const sitia = (x, f) => {
    const S = x.S, ops = Object.keys(S.sitio).filter((k) => S.sitio[k].b === 'PL' && f(W.enCampo(S, k, 'S'))).map((k) => ({ k, t: W.enGuerraDe(S, W.enCampo(S, k, 'S')) })).filter((o) => f(o.t) && x.A.agresivo(o.t, W.valorDefensa(S, o.k, 'PL')));
    const o = W.filtrar(S, ops, [(q) => si(W.daVictoria(S, q.k)), (q) => x.A.rango(q.k), (q) => -W.valorTropa(S, q.t)]);
    return o ? { ataca: { de: o.k, a: o.k, t: o.t, asedio: true }, rondas: 3 } : null;
  };
  const SIN = 'En la primera ronda no podés usar carta de Combate, salvo que haya un Compañero en la batalla.';

  function desembarco(x) {
    const S = x.S, E = W.enCampo(S, 'umbar', 'S'); if (!E || !W.nU(E) || W.sitiados(S, 'umbar', 'S')) return null;
    const t = W.enGuerraDe(S, E), ops = [];
    for (const a of ['anfalas', 'dolamroth', 'lamedon', 'pelargir']) {
      if (S.sitio[a]) continue;
      const v = W.valorDefensa(S, a, 'PL'), pelea = W.hayUnidades(S, a, 'PL');
      if (pelea ? !x.A.agresivo(t, v) : W.controla(S, a) !== 'PL' || W.unidadesEn(S, a, 'S') + W.nU(t) > 10) continue;
      if (x.A.creaAmenaza(W.probar(S, (p) => { if (pelea) W.restar(W.enCampo(p, 'umbar', 'S'), t); else W.mover(p, 'S', 'umbar', a, t); W.normalizar(p); }), 'umbar', a)) continue;
      ops.push({ a, pelea, ventaja: v, pv: (W.asentamiento(a) || {}).pv || 0 });
    }
    const o = W.filtrar(S, ops, [(q) => si(W.daVictoria(S, q.a)), (q) => -q.pv, (q) => si(!q.pelea), (q) => q.ventaja]);
    return !o ? null : o.pelea ? { ataca: { de: 'umbar', a: o.a, t }, noCesa: true } : { efs: [{ m: 'mover', de: 'umbar', a: o.a, t }] };
  }
  function dunlendinos(x) {
    const S = x.S, R = Math.min(2, S.ref.isengard.reg); if (!R) return null;
    const l = [...new Set(['tbnorte', 'tbsur'].flatMap((r) => W.VECINAS[r]))].filter((r) => W.esLibre(S, r, 'S') && !W.sitiados(S, r, 'S') && cupo(S, r) >= R);
    const a = W.filtrar(S, l, [(r) => si(x.A.expuestos().some((e) => D()[r][e.objetivo] < D()[e.de][e.objetivo])), cerca(x), (r) => -W.unidadesEn(S, r, 'S')]); if (!a) return null;
    const out = [{ m: 'poner', r: a, t: u('isengard', R) }]; let k = Math.min(4, cupo(S, a) - R);
    for (const de of ['tbnorte', 'tbsur']) {
      const c = W.enCampo(S, de, 'S'), q = c && c.u.isengard; if (!q || de === a || !W.VECINAS[de].includes(a) || k <= 0) continue;
      const e = Math.min(k, q[1]), g = Math.min(k - e, q[0]); k -= e + g; if (e + g) out.push({ m: 'mover', de, a, t: u('isengard', g, e) });
    }
    return { efs: out };
  }
  const enNacion = (S) => { // Naciones con la Comunidad o un Compañero, que no estén En Guerra
    const rs = [...(W.enMordor(S) ? [] : [S.com.lugar]), ...Object.keys(S.mapa).filter((r) => S.mapa[r].PL && S.mapa[r].PL.pj.length), ...Object.keys(S.sitio).filter((r) => S.sitio[r].b === 'PL' && S.sitio[r].t.pj.length)];
    return W.LIBRES.filter((n) => !G(S, n) && rs.some((r) => W.region(r).nac === n));
  };
  const regionesDe = (S, n) => [...Object.keys(S.mapa), ...Object.keys(S.sitio)].filter((r, i, a) => a.indexOf(r) === i && W.nacionesDe(W.tropaEn(S, r, 'PL')).includes(n));

  // --- Efectos de Combate, compartidos por varias cartas ---
  // aj: ajustes que la app suma sola a los números de la tirada. c/r: suma a Combate y a Repetición de la Sombra; pc/pr: a los tuyos;
  // lid: Liderazgo al que renuncia; menos: dados de Combate que perdés; sinLider: no repetís.
  const B = (x) => W.bandosBatalla(x.S);
  const nz = (x) => { const t = B(x).s; return t.naz + (t.pj.includes('brujo') ? 2 : 0); };
  const lid = (n) => (x) => nz(x) >= n;
  const K = {
    hedor:    { n: 'Hedor Repelente', cond: (x) => nz(x) >= 1 && nz(x) >= W.liderazgo(x.S, B(x).l) && W.liderazgo(x.S, B(x).l) > 0, aj: { sinLider: true }, texto: 'No repetís tirada por Líder: el Liderazgo de los Nazgûl iguala o supera al tuyo.' },
    miedo:    { n: 'Miedo y Desesperación', cond: lid(1), aj: (x) => { const m = Math.min(nz(x), W.dadosDe(B(x).l) - 1); return { lid: m, menos: m }; }, texto: 'La Sombra renuncia a Liderazgo de los Nazgûl: tirás un dado de Combate menos por cada punto, mínimo uno.' },
    palabras: { n: 'Palabras de Poder', cond: (x) => nz(x) >= 1 && B(x).l.pj.length > 0, aj: { callado: true }, texto: 'Se anulan el Liderazgo y las habilidades de un Compañero tuyo esta ronda: el de mayor Liderazgo.' },
    durin:    { n: 'El Daño de Durin', cond: (x) => D()[x.S.batalla.a].moria <= 2, texto: 'Antes de la tirada, la Sombra ataca con tres dados extra: impacta con 4+ y las bajas se retiran ya. Cargá esos impactos en «antes de la tirada».', previa: true },
    crueles:  { n: 'Crueles como la Muerte', cond: lid(2), aj: { lid: 2, c: 1 }, texto: 'La Sombra renuncia a 2 de Liderazgo de Nazgûl y suma 1 a todos los dados de Combate.' },
    terribles:{ n: 'Son Terribles', cond: lid(1), aj: { lid: 1, r: 1 }, texto: 'La Sombra renuncia a 1 de Liderazgo de Nazgûl y suma 1 a los dados de la Repetición por Líder.' },
    halito:   { n: 'Hálito Negro', cond: (x) => nz(x) >= 1 && W.liderazgo(x.S, B(x).l) > 0, texto: 'Si la Repetición por Líder de la Sombra impacta, elimina además a un Líder tuyo; o a un Compañero, si los impactos igualan su Nivel (se elige el Compañero si alcanza).' },
    senor:    { n: 'Uno para el Señor Oscuro', cond: (x) => !W.enMordor(x.S) && x.S.com.lugar === x.S.batalla.a, aj: { c: 1, r: 1 }, texto: 'La Sombra suma 1 a los dados de Combate y de Repetición por Líder.' },
    brujeria: { n: 'Brujería de Orthanc', cond: (x) => W.esBaluarte(x.S.batalla.a) && !!B(x).s.u.isengard, aj: { c: 1 }, texto: 'La Sombra suma 1 a los dados de Combate.' },
    matar:    { n: 'Venimos a Matar', cond: (x) => W.elis(B(x).s) > 0, texto: 'Después de las bajas, la Sombra ataca de nuevo solo con sus Élites (hasta cinco dados): impacta con 5+. Sumá esos impactos a los de la Sombra.' },
    enconada: { n: 'Lucha Enconada', aj: { c: 2, r: 2, pc: 2, pr: 2 }, texto: 'Los dos ejércitos suman 2 a todos los dados de Combate y de Repetición.' },
    hueste:   { n: 'Gran Hueste', cond: (x) => W.nU(B(x).s) >= 2 * W.nU(B(x).l), texto: 'Después de las bajas, si la Sombra tiene al menos el doble de unidades que vos, causa un impacto automático. Sumalo a los de la Sombra.' },
    asalto:   { n: 'Asalto Implacable', cond: (x) => W.sacrificio(x, 2) > 0, aj: (x) => { const n = W.sacrificio(x, 2); return { c: n, paga: n }; }, texto: 'Antes de tirar, la Sombra recibe impactos para sumar 1 a sus dados de Combate por cada uno. La app ya los descontó.' },
    embestida:{ n: 'Embestida', cond: (x) => W.sacrificio(x, 4) > 0, aj: (x) => ({ embiste: W.sacrificio(x, 4) }), texto: (x) => `Después de las bajas, la Sombra recibe ${W.sacrificio(x, 4)} impacto(s) y tira esa cantidad de dados: impacta con 4+. Sumá esos impactos a los de la Sombra; los que recibe ya los descuenta la app.` },
    desesp:   { n: 'Batalla Desesperada', aj: { c: 1, r: 1, pc: 1, pr: 1 }, texto: 'Los dos ejércitos suman 1 a todos los dados de Combate y de Repetición.' },
    mumakil:  { n: 'Mûmakil', cond: (x) => !!(B(x).s.u.sureste && B(x).s.u.sureste[1]), aj: { c: 1 }, texto: 'La Sombra suma 1 a los dados de Combate. Si termina la ronda con más impactos que vos, causa uno más: sumalo.' },
    nube:     { n: 'Nube de Murciélagos', cancela: true, texto: 'Anula tu carta de Combate. Si no jugaste ninguna, la Sombra suma 1 a los dados de la Repetición por Líder.' },
  };

  const C = {
    P00: { num: 22, n: 'Lengua de Serpiente', ini: 3, c: 'hedor', enMesa: true, cond: (x) => J(x.S, 'saruman') && !x.S.nac.rohan.activa,
      texto: ['Queda sobre la mesa. Rohan solo se activa por la habilidad de un Compañero, si declarás la Comunidad en Edoras o el Abismo de Helm, o si los atacan.', 'Se descarta cuando Rohan se active o Saruman sea eliminado (lo hace la app).'] },
    P01: { num: 20, n: 'Grond, Martillo Infernal', ini: 3, c: 'miedo', cond: (x) => J(x.S, 'brujo') && sitia(x, (t) => t.pj.includes('brujo')), texto: ['El asalto dura tres rondas.', SIN] },
    P02: { num: 23, n: 'Los Espectros del Anillo Están Fuera', ini: 1, c: 'palabras',
      cond: (x) => {
        if (!(x.S.nazgul > 0 || J(x.S, 'brujo'))) return null;
        const e = x.S.nazgul ? W.moverNazgul(x.S) : [], Q = W.probar(x.S, (q) => W.aplicar(q, e)), p = avance(Q, x, conNaz(Q));
        if (p && p.ataca) return { efs: e, ataca: p.ataca };
        const m = varios(Q, x, 2, (R, ya) => { const o = avance(R, x, conNaz(R).filter((r) => !ya.includes(r)), false); return o && o.efs; });
        return e.length || m.length ? { efs: [...e, ...m] } : null;
      }, texto: ['Se mueven los Nazgûl y después sus ejércitos.'] },
    P03: { num: 17, n: 'El Balrog de Moria', ini: 2, c: 'durin', enMesa: true, loseta: true, caza: true, cond: enMapa,
      texto: ['Queda sobre la mesa. Si la Comunidad, declarada o Descubierta, entra en Moria, sale o la cruza, se descarta y robás una loseta de Búsqueda extra. La Sombra también puede usarla en combate.'] },
    P04: { num: 21, n: 'La Palantír de Orthanc', ini: 3, c: 'crueles', enMesa: true, cond: (x) => J(x.S, 'saruman'),
      texto: ['Queda sobre la mesa. Cada vez que la Sombra juegue una carta con un dado de Evento, roba otra (lo hace la app).', 'Podés descartarla con una Voluntad del Oeste, o con un dado cualquiera y un Anillo Élfico.'] },
    P05: { num: 13, n: 'La Atracción del Anillo', ini: 4, c: 'terribles', descubierta: true, caza: true, cond: (x) => !x.S.com.oculta && { pide: COM },
      texto: ['Sacá al azar una ficha de Compañero de la Comunidad. Elegí: sumás Corrupción igual a su Nivel, o lo eliminás.', 'Si Gollum es el Guía, sumá 1 de Corrupción en vez de eso.'] },
    P06: { num: 10, n: 'Clima Cruel', ini: 3, c: 'crueles',
      cond: (x) => { if (!avanzo(x)) return null; const S = x.S, m = (r) => Math.min(D()[r].morannon, D()[r].minasmorgul), e = W.ejercitos(S, 'S'); return { efs: [{ m: 'comunidad', a: W.filtrar(S, W.VECINAS[S.com.lugar], [(r) => -m(r), (r) => Math.min(...e.map((k) => D()[r][k]))]) }] }; }, texto: [] },
    P07: { num: 12, n: 'Herida de Morgul', ini: 6, c: 'halito', descubierta: true, caza: true, cond: (x) => !x.S.com.oculta,
      texto: ['Suma 2 de Corrupción si tenías 3 o menos; si no, 1. La app lo suma sola.'], hacer: (S) => W.corrupcion(S, S.com.corrupcion <= 3 ? 2 : 1) },
    P08: { num: 9, n: 'La Búsqueda de los Nazgûl', ini: 3, c: 'hedor', cond: (x) => { const d = x.S.com.oculta && cazar(x); return d && { ...d, pide: { tipo: 'comunidad', desc: true } }; },
      texto: ['Con un Nazgûl en su región, la Comunidad queda Descubierta: mové su figura según el Avance.'] },
    P09: { num: 11, n: '¡El Ataque de los Nazgûl!', ini: 6, c: 'halito', cond: (x) => { const d = cazar(x); return d && { ...d, pide: { tipo: 'comunidad', caza: true } }; },
      texto: ['Con un Nazgûl en su región, hacé una tirada de Búsqueda como si hubieras movido la Comunidad.', 'Si no hay dados en la Casilla de Búsqueda, descartá en cambio una carta de Personaje tuya de la mesa, si tenés.'] },
    P10: { num: 14, n: 'La Disolución de la Comunidad', ini: 3, c: 'miedo', descubierta: true, loseta: true, caza: true, cond: (x) => !x.S.com.oculta && { pide: COM },
      texto: ['Robá una loseta de Búsqueda. Si muestra un Ojo o es una Especial de la Comunidad, descartala sin efecto.', 'Si no, separá tantos Compañeros como su número. Ignorá los íconos de Descubrir y Parada.', 'Si Gollum es el Guía, sumá 1 de Corrupción en vez de eso.'] },
    P11: { num: 5, n: 'Patrulla de Orcos', ini: 3, c: 'crueles', ...robarLoseta() },
    P12: { num: 3, n: 'Y Seguían Trotando y Trotando', ini: 3, c: 'senor', ...loseta('Y Seguían Trotando y Trotando') },
    P13: { num: 8, n: 'Los Cirios de los Cadáveres', ini: 3, c: 'miedo', caza: true, cond: (x) => lejosDeAsent(x) && { pide: COM }, texto: ['Tirá tres dados y sumá 1 de Corrupción por cada 4 o más.', 'Si Gollum es el Guía, solo por cada 6.'] },
    P14: { num: 24, n: 'El Capitán Negro Dirige', ini: 3, c: 'hedor',
      cond: (x) => {
        if (!J(x.S, 'brujo')) return null;
        const r = W.donde(x.S, 'brujo'), e = x.S.nazgul < 6 && x.S.ref.naz ? naz(x, r, 2) : W.moverNazgul(x.S), Q = W.probar(x.S, (q) => W.aplicar(q, e)), p = avance(Q, x, [r]);
        return e.length || p ? { efs: [...e, ...(p ? p.efs : [])], ataca: p ? p.ataca : null } : null;
      }, texto: [] },
    P15: { num: 16, n: 'Bandadas de Crebain', ini: 4, c: 'terribles', enMesa: true, cond: enMapa,
      texto: ['Queda sobre la mesa. En la próxima tirada de Búsqueda se descarta para sumar 1 a todos los dados, repeticiones incluidas.', 'También se descarta si declarás la Comunidad en una Ciudad o Baluarte tuyo.'] },
    P16: { num: 6, n: 'El Daño de Isildur', ini: 3, c: 'crueles', ...robarLoseta('El Daño de Búsqueda no se puede reducir de ninguna manera antes de usar el Anillo.') },
    P17: { num: 19, n: 'Terribles Encantamientos', ini: 3, c: 'brujeria',
      cond: (x) => {
        const S = x.S, ops = [];
        for (const r of [...W.ejercitos(S, 'S'), ...Object.keys(S.sitio).filter((k) => S.sitio[k].b === 'S')]) {
          const t = W.tropaEn(S, r, 'S'), n = Math.min(5, t.naz + (t.pj.includes('brujo') ? 1 : 0)); if (!n) continue;
          for (const a of W.sitiados(S, r, 'S') ? [r] : [...W.VECINAS[r], r]) { const e = a === r && S.sitio[a] ? (W.sitiados(S, a, 'PL') || W.enCampo(S, a, 'PL')) : W.enCampo(S, a, 'PL'); if (e && W.nU(e)) ops.push({ r, a, n, obj: x.A.objetivos().includes(a) }); }
        }
        const o = W.filtrar(S, ops, [(q) => -q.n, (q) => si(q.obj), (q) => W.valorDefensa(S, q.a, 'PL')]);
        return o && { o, pide: { tipo: 'bajas', donde: [{ r: o.a, max: o.n }] } };
      }, texto: (S, d) => [`Los Nazgûl de ${W.region(d.o.r).n} atacan a tu ejército de ${W.region(d.o.a).n}: tirá ${d.o.n} ${d.o.n === 1 ? 'dado' : 'dados'}. Cada 5 o más es un impacto.`] },
    P18: { num: 15, n: 'Agotados por el Dolor y el Esfuerzo', ini: 1, c: 'palabras', enMesa: true, cond: (x) => x.S.com.companeros.length > 0,
      texto: ['Queda sobre la mesa. Si un Compañero de la Comunidad es baja, descartás además una carta de Personaje tuya: primero una de la mesa; si no, una al azar de la mano.', 'Se descarta si declarás la Comunidad en una Ciudad o Baluarte tuyo.'] },
    P19: { num: 1, n: 'El Antro de Ella-Laraña', ini: 3, c: 'senor', ...loseta('El Antro de Ella-Laraña') },
    P20: { num: 7, n: 'La Cosa Inmunda de las Profundidades', ini: 4, c: 'terribles', ...robarLoseta('Si hay daño, tenés que reducirlo eliminando un Compañero al azar (si queda alguno) antes de usar el Anillo.') },
    P21: { num: 18, n: 'El Ojo Sin Párpado', ini: 1, c: 'palabras',
      cond: (x) => { const libres = W.sinUsar(x.S).length - 1; if (libres < 1 || !x.S.pl.quedan) return null; const n = Math.min(3, libres, W.dadosDeCaza(x)); return n > 0 ? { ojos: n } : null; },
      texto: (S, d) => [`La Sombra pasa ${d.ojos} dado${d.ojos > 1 ? 's' : ''} sin usar a la Casilla de Búsqueda. La app ya lo cuenta.`], hacer: (S, d) => W.pasarAOjos(S, d.ojos) },
    P22: { num: 2, n: '¡El Anillo es Mío!', ini: 3, c: 'senor', ...loseta('¡El Anillo es Mío!') },
    P23: { num: 4, n: '¡Dáselo a Nosotros!', ini: 3, c: 'senor', ...loseta('¡Dáselo a Nosotros!') },

    E00: { num: 13, n: 'Semi-orcos y Hombres-bestiales', s: 'A', ini: 7, c: 'matar', cond: (x) => G(x.S, 'isengard') && unidadCon(x, 'isengard') },
    E01: { num: 10, n: 'Corsarios de Umbar', s: 'A', ini: 3, c: 'enconada', cond: (x) => G(x.S, 'sureste') && x.S.asent.umbar.dueno === 'S' && desembarco(x), texto: ['El ejército de Umbar desembarca. Si hay pelea, la Sombra no puede cesar el ataque.'] },
    E02: { num: 17, n: 'Muchos Reyes al Servicio de Mordor', s: 'M', ini: 7, c: 'hueste',
      cond: (x) => efs(poner(x, mejores(x, suyos(x.S, 'sureste', (r) => cupo(x.S, r) > 0), [(r) => si(W.nU(W.tropaEn(x.S, r, 'S'))), cerca(x)], 3).map((r) => [r, 'sureste', 2]))) },
    E03: { num: 11, n: 'La Furia de los Dunlendinos', s: 'M', ini: 3, c: 'asalto', cond: (x) => G(x.S, 'isengard') && dunlendinos(x) },
    E04: { num: 2, n: 'Los Combatientes Uruk-hai', s: 'A', ini: 7, c: 'embestida', cond: (x) => J(x.S, 'saruman') && sitia(x, (t) => !!t.u.isengard), texto: ['El asalto dura tres rondas.', SIN] },
    E05: { num: 1, n: 'Retorno a Valinor', s: 'A', ini: 3, c: 'enconada',
      cond: (x) => {
        const S = x.S, e = Object.keys(S.asent).filter((k) => W.ASENTAMIENTOS[k].nac === 'elfos'); if (!e.some((k) => S.asent[k].dueno === 'S')) return null;
        const l = e.filter((k) => S.asent[k].dueno === 'PL' && !S.sitio[k]).map((r) => { const q = (W.enCampo(S, r, 'PL') || { u: {} }).u.elfos || [0, 0]; return { r, max: Math.min(5, q[0] + q[1]), solo: 'elfos' }; }).filter((q) => q.max);
        return l.length ? { pide: { tipo: 'bajas', donde: l } } : null;
      }, texto: (S, d) => ['Tirá estos dados; cada 6 es un impacto contra ese ejército:', d.pide.donde.map((q) => `${W.region(q.r).n}: ${q.max}`).join(' · ')] },
    E06: { num: 22, n: 'El Despertar de los Monstruos', s: 'M', ini: 3, c: 'desesp', cond: (x) => efs(poner(x, [['angmar', 'sauron', 1], ['landasetten', 'sauron', 1], ['colinasviento', 'sauron', 1], ['bosquetrolls', 'sauron', 1, 'elite']].filter(([r]) => W.esLibre(x.S, r, 'S')))) },
    E07: { num: 6, n: 'El Cuervo que Anuncia Tempestades', s: 'M', ini: 7, c: 'hueste',
      cond: (x) => { const S = x.S, l = enNacion(S); if (!l.length) return null; const n = W.filtrar(S, l, [(q) => S.nac[q].paso]), rs = regionesDe(S, n); return { nacion: n, pide: rs.length ? { tipo: 'bajas', una: true, solo: n, donde: rs.map((r) => ({ r, max: 1, solo: n })) } : null }; },
      texto: (S, d) => [`Subí un paso a ${W.NACIONES[d.nacion].n} en la Política.`, 'Después eliminá un Líder o una unidad de esa Nación, a tu elección.'], hacer: (S, d) => W.retrasarNacion(S, d.nacion) },
    E08: { num: 3, n: 'La Locura de Denethor', s: 'A', ini: 3, c: 'brujeria', enMesa: true,
      cond: (x) => { const t = W.sitiados(x.S, 'minastirith', 'PL'); if (!t) return null; const n = Object.keys(t.l).find((k) => t.l[k] > 0); return { efs: n ? [{ m: 'quitar', r: 'minastirith', b: 'PL', t: T({ l: { [n]: 1 } }) }] : [] }; },
      texto: ['Queda sobre la mesa: no podés usar cartas de Combate en batallas de Minas Tirith. Podés descartarla con una Voluntad del Oeste, o con cualquier dado si Gandalf o Aragorn están ahí.'] },
    E09: { num: 24, n: 'Los Fosos de Mordor', s: 'M', ini: 3, c: 'desesp',
      cond: (x) => { const am = x.A.amenazas().map((a) => a.bal); return G(x.S, 'sauron') && efs(poner(x, mejores(x, suyos(x.S, 'sauron', (r) => W.esBaluarte(r) && cupo(x.S, r) > 0), [(r) => si(am.includes(r)), (r) => si(W.nU(W.tropaEn(x.S, r, 'S'))), cerca(x)], 3).map((r) => [r, 'sauron', 2]))); } },
    E10: { num: 8, n: 'La Sombra se Alarga', s: 'A', ini: 4, c: 'mumakil', cond: (x) => efs(unirse(x, 2, 2)), texto: ['Cada ejército puede recorrer hasta dos regiones.'] },
    E11: { num: 4, n: 'Al Día Siguiente no Amaneció', s: 'A', ini: 3, c: 'asalto', cond: (x) => todas(x.S) && x.q('voluntad') && { voluntad: true }, texto: ['Descartá todos tus dados sin usar con Voluntad del Oeste.'], hacer: (S) => W.perderVoluntad(S) },
    E12: { num: 12, n: 'El Retorno del Rey Brujo', s: 'M', ini: 0, c: 'nube',
      cond: (x) => { const S = x.S; if (!J(S, 'brujo') || S.asent.angmar.dueno !== 'S' || W.hayUnidades(S, 'angmar', 'PL')) return null; const r = W.donde(S, 'brujo'), a = poner(x, [['angmar', 'sauron', 2], ['angmar', 'sauron', 1, 'elite']]); return a.length ? { efs: [...(r === 'angmar' ? [] : [{ m: 'mover', de: r, a: 'angmar', t: T({ pj: ['brujo'] }) }]), ...a] } : null; } },
    E13: { num: 7, n: 'Las Sombras se Reúnen', s: 'A', ini: 4, c: 'mumakil', cond: (x) => efs(unirse(x, 1, 3)), texto: ['El ejército puede recorrer hasta tres regiones.'] },
    E14: { num: 20, n: 'Los Orcos se Multiplican de Nuevo', s: 'M', ini: 7, c: 'embestida', cond: (x) => efs(poner(x, ['dolguldur', 'gundabad'].filter((k) => x.S.asent[k].dueno === 'S').map((r) => [r, 'sauron', 3]))) },
    E15: { num: 9, n: 'La Sombra se Mueve', s: 'A', ini: 0, c: 'nube',
      cond: (x) => todas(x.S) && efs(varios(x.S, x, 4, (Q, ya) => { const p = avance(Q, x, W.ejercitos(Q, 'S').filter((r) => !ya.includes(r)), false); if (p) return p.efs; const y = contexto(Q, x); y.excluidos = ya; const o = W.uniones(y); return o ? [{ m: 'mover', de: o.de, a: o.a, t: o.t }] : null; })) },
    E16: { num: 14, n: 'Olog-hai', s: 'A', ini: 7, c: 'matar', cond: (x) => G(x.S, 'sauron') && unidadCon(x, 'sauron') },
    E17: { num: 16, n: 'Un Nuevo Poder está Apareciendo', s: 'M', ini: 7, c: 'hueste', cond: (x) => J(x.S, 'saruman') && efs(poner(x, [['orthanc', 'isengard', 2, 'unidad'], ['tbnorte', 'isengard', 2], ['tbsur', 'isengard', 2]].filter(([r]) => W.controla(x.S, r) === 'S'))) },
    E18: { num: 19, n: 'Sombras en las Montañas Nubladas', s: 'M', ini: 7, c: 'embestida',
      cond: (x) => { const S = x.S, l = ['moria', 'montegram'].filter((r) => (r === 'moria' ? S.asent.moria.dueno === 'S' : W.esLibre(S, r, 'S'))).map((r) => ({ r, e: [...poner(x, [[r, 'sauron', 2, 'unidad']]), ...naz(x, r, 1)] })).filter((o) => o.e.length); const o = W.filtrar(S, l, [(q) => { const Q = W.probar(S, (p) => W.aplicar(p, q.e)); return si(W.analizar(Q).movil(q.r)); }, (q) => -W.valorEn(W.probar(S, (p) => W.aplicar(p, q.e)), q.r)]); return o && { efs: o.e }; } },
    E19: { num: 15, n: 'Trolls de las Colinas', s: 'A', ini: 7, c: 'matar',
      cond: (x) => {
        if (!G(x.S, 'sauron')) return null; const S = x.S, con = (r) => { const q = W.tropaEn(S, r, 'S').u.sauron; return q ? q[0] : 0; }; let k = Math.min(2, S.ref.sauron.eli); const e = [];
        for (const r of mejores(x, conEjercito(S).filter((q) => con(q) > 0), [(q) => si(con(q) >= 2), ...W.prioEjercito(S, T({ u: { sauron: [0, 1] } }))], 2)) { const n = Math.min(k, con(r)); if (n) e.push({ m: 'mejorar', r, n: 'sauron', k: n }); k -= n; }
        return efs(e);
      } },
    E20: { num: 5, n: 'Amenazas y Promesas', s: 'M', ini: 3, c: 'brujeria', enMesa: true, cond: (x) => W.LIBRES.some((n) => !x.S.nac[n].activa && x.S.nac[n].paso > 1),
      texto: ['Queda sobre la mesa. No podés avanzar una Nación pasiva con un dado de Alistar.', 'Se descarta cuando una Nación tuya avance por un ataque o por la habilidad de un Compañero.'] },
    E21: { num: 18, n: 'El Rey es Descubierto', s: 'M', ini: 3, c: 'asalto', cond: (x) => x.S.pl.aragorn && x.S.asent.minasmorgul.dueno === 'S' && efs([...poner(x, [['minasmorgul', 'sauron', 5]]), ...naz(x, 'minasmorgul', 1)]) },
    E22: { num: 21, n: 'Horda del Este', s: 'M', ini: 3, c: 'enconada',
      cond: (x) => { const r = G(x.S, 'sureste') && W.filtrar(x.S, ['rhuneste', 'rhunsur', 'khand', 'lejanoharad'].filter((k) => W.esLibre(x.S, k, 'S') && cupo(x.S, k) > 0), [(k) => si(W.unidadesEn(x.S, k, 'S')), cerca(x)]); return r ? efs(poner(x, [[r, 'sureste', 5]])) : null; } },
    E23: { num: 23, n: 'Una Guerra Largamente Premeditada', s: 'M', ini: 3, c: 'desesp', cond: (x) => todas(x.S) && efs(poner(x, [['gorgoroth', 'sureste', 5], ['nurn', 'sauron', 5]].filter(([r]) => W.esLibre(x.S, r, 'S')))) },
  };
  W.CARTAS = {};
  for (const id in C) { const { c, s, ...o } = C[id]; W.CARTAS[id] = { ...o, mazo: id[0], simbolo: s || 'C', combate: { ...K[c], durin: c === 'durin' } }; }
})(typeof window !== 'undefined' ? (window.WOTR = window.WOTR || {}) : (globalThis.WOTR = globalThis.WOTR || {}));
