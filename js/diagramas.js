// Los diagramas de Queller 3.2 (págs. 6 y 8 a 12) como datos, con las aclaraciones del borrador 3.3 de Quitch.
// Nodos:
//   si    : pregunta amarilla/azul → si / no
//   paso  : pregunta de la fase 5 con su rama (sub). Al volver sin actuar sigue en sig.
//           negrita = se puede gastar un Anillo; usa = dados con los que la rama sirve de algo
//   ir    : caja gris, salta a otro diagrama con un dado; sigue en sig si no hizo nada
//   orden : elipse roja, termina la acción si el dado está
//   parte : suma una parte a una orden compuesta (mover Personajes)
//   fin   : vuelve al diagrama anterior sin actuar
(function (W) {
  const vic = (S, k) => W.daVictoria(S, k);
  const cartasC = (S) => S.mano.some((id) => W.CARTAS[id].simbolo === 'C');
  const servidorListo = (S) => ['saruman', 'brujo', 'boca'].some((s) => W.puedeEntrar(S, s));
  const comVisible = (S) => W.enMordor(S) || !S.com.oculta;
  const amenaza = (x) => x.A.amenazas().length > 0, expuesto = (x) => x.A.expuestos().length > 0;
  const nacDe = (S, k) => (W.ASENTAMIENTOS[k] ? S.nac[W.ASENTAMIENTOS[k].nac] : null);
  const enG = (S, k) => { const n = nacDe(S, k); return !!n && n.paso === 0; };
  // Ejércitos móviles a un paso de su objetivo (o asediándolo) que cumplan algo; con `traba`, también junto a quien les corta el camino.
  const movilQue = (x, f, traba) => x.A.moviles().some((r) => { const m = x.A.movil(r); return (m.dist <= 1 || (traba && m.op.some((o) => o.ataca))) && f(m.objetivo); });
  const conLider = (x) => W.avances({ ...x, dado: 'C' }, (o) => o.dist <= 1 || o.ataca).length > 0;
  const brujoSuelto = (x) => x.S.serv.brujo === 'juego' && !W.brujoMovil(x);

  // --- Ramas compartidas de la fase 5 ---
  const D = (W.DIAGRAMAS = {});
  D.amenaza = { pag: '6 y 8', nodos: {
    ini:  { k: 'si', txt: '¿Hay amenaza?', c: (x) => amenaza(x), si: 'a1', no: 'g' },
    a1:   { k: 'si', txt: 'Ejército móvil adyacente a la amenaza', c: (x) => !!x.p('atacarAmenaza'), si: 'a1c', no: 'b' },
    a1c:  { k: 'orden', o: 'atacarAmenaza', dado: 'C', sig: 'a1a' },
    a1a:  { k: 'orden', o: 'atacarAmenaza', dado: 'A', sig: 'b' },
    b:    { k: 'si', txt: 'Un movimiento puede formar un ejército móvil adyacente a la amenaza', c: (x) => !!x.p('formarMovil'), si: 'mvF', no: 'c' },
    mvF:  { k: 'orden', o: 'formarMovil', dado: 'C', sig: 'mvA' },
    c:    { k: 'si', txt: 'Un movimiento puede reforzar el Baluarte amenazado', c: (x) => !!x.p('reforzar'), si: 'mvR', no: 'd' },
    mvR:  { k: 'orden', o: 'reforzar', dado: 'C', sig: 'mvA' },
    d:    { k: 'si', txt: 'El camino de un ejército móvil lo acerca a la amenaza', c: (x) => !!x.p('haciaAmenaza'), si: 'mvC', no: 'e' },
    mvC:  { k: 'orden', o: 'haciaAmenaza', dado: 'C', sig: 'mvA' },
    mvA:  { k: 'ir', a: 'ejercito', dado: 'A', sig: 'e' },
    e:    { k: 'si', txt: 'Se puede reclutar en el Baluarte amenazado', c: (x) => !!x.p('reclutarAmenazado'), si: 'e1', no: 'f' },
    e1:   { k: 'ir', a: 'alistar', dado: 'M', sig: 'f' },
    f:    { k: 'si', txt: 'La amenaza asedia un Baluarte que aprovecha más Liderazgo', c: (x) => x.A.amenazas().some((a) => a.asedia && W.liderazgo(x.S, W.tropaEn(x.S, a.bal, 'S')) < Math.min(5, W.nU(W.tropaEn(x.S, a.bal, 'S')))), si: 'f1', no: 'g' },
    f1:   { k: 'ir', a: 'personaje.p3', dado: 'C', sig: 'g' },
    g:    { k: 'si', txt: 'Algún ejército puede ir hacia un objetivo expuesto', c: (x) => !!x.p('haciaExpuesto'), si: 'g1', no: 'fin' },
    g1:   { k: 'ir', a: 'ejercito', dado: 'A', sig: 'g2' },
    g2:   { k: 'orden', o: 'haciaExpuesto', dado: 'C', sig: 'fin' }, // regla 11 (3.3)
    fin:  { k: 'fin' },
  } };
  const una = (a, dado) => ({ nodos: { ini: { k: 'ir', a, dado, sig: 'fin' }, fin: { k: 'fin' } } });
  const dos = (a, da, b, db) => ({ nodos: { ini: { k: 'ir', a, dado: da, sig: 'z' }, z: { k: 'ir', a: b, dado: db, sig: 'fin' }, fin: { k: 'fin' } } });
  D.rPersonaje2 = una('personaje.p2', 'C');
  D.rAlistar2 = una('alistar.m2', 'M');
  D.rAlistar3 = una('alistar.m3', 'M');
  D.rEvento2 = dos('evento.e2', 'C', 'evento.e2', 'E');
  D.rEvento = dos('evento', 'C', 'evento', 'E');
  D.rPersEj4 = dos('personaje', 'C', 'ejercito.e4', 'A');
  D.rPersEj2 = dos('personaje', 'C', 'ejercito.e2', 'A');
  D.rEj4 = dos('ejercito.e4', 'C', 'ejercito.e4', 'A');
  // Con un Anillo: Personaje si ese ejército lleva un Nazgûl o Servidor; si no, Ejército (regla 46, 3.3).
  D.rAtaqueAnillo = { nodos: {
    ini: { k: 'si', txt: 'El ejército móvil adyacente lleva un Nazgûl o un Servidor', c: (x) => conLider(x), si: 'c', no: 'a' },
    c: { k: 'orden', o: 'atacarYa', dado: 'C', sig: 'a' },
    a: { k: 'orden', o: 'atacarYa', dado: 'A', sig: 'fin' }, fin: { k: 'fin' } } };
  D.rDescubierta = { nodos: {
    ini: { k: 'orden', o: 'cartaDescubierta', dado: 'C', sig: 'z' },
    z:   { k: 'orden', o: 'cartaDescubierta', dado: 'E', sig: 'fin' }, fin: { k: 'fin' } } };

  const pAmenaza = (sig) => ({ k: 'paso', txt: 'La Sombra está bajo amenaza o hay un objetivo expuesto', negrita: true, usa: ['C', 'A', 'M'], c: (x) => amenaza(x) || expuesto(x), sub: 'amenaza', sig });
  const pBrujo = (sig) => ({ k: 'paso', txt: 'El Rey Brujo está en juego y no en un ejército móvil', negrita: (S, x) => brujoSuelto(x) && W.brujoPuede(x), usa: ['C'], c: (x) => brujoSuelto(x), sub: 'rPersonaje2', sig });
  const pServidor = (sig) => ({ k: 'paso', txt: 'Puede entrar un Servidor, o los Hombres del Sur y del Este no están En Guerra', negrita: (S) => servidorListo(S), usa: ['M'], c: (x) => servidorListo(x.S) || !W.enGuerra(x.S, 'sureste'), sub: 'rAlistar2', sig });
  const cierre = {
    reserva:  { k: 'orden', o: 'servidorReservado', sig: 'descarte' },
    descarte: { k: 'orden', o: 'descartarDado', sig: 'libera' },
    libera:   { k: 'orden', o: 'descartarReservado', sig: 'fin' }, // si el jugador dice que el Servidor no puede entrar
    fin:      { k: 'fin' },
  };

  D.fase5C = { pag: 6, nodos: {
    ini: pAmenaza('c2'),
    c2:  { k: 'paso', txt: 'Tiene cartas de Personaje y la Comunidad está en Mordor o Descubierta', negrita: true, usa: ['C', 'E'], c: (x) => cartasC(x.S) && comVisible(x.S), sub: 'rEvento2', sig: 'c3' },
    c3:  { k: 'paso', txt: 'Los Nazgûl pueden ir a la región de la Comunidad y no hay ninguno', usa: ['C'], c: (x) => W.nazgulPuedeIrACom(x.S) && !W.nazgulEnCom(x.S), sub: 'rPersonaje2', sig: 'c4' },
    c4:  pBrujo('c5'),
    c5:  pServidor('c6'),
    c6:  { k: 'paso', txt: 'Ejército móvil adyacente a un objetivo, y la Comunidad está en Mordor, o el objetivo da la victoria, o está En Guerra y sin asediar',
           negrita: (S, x) => W.enMordor(S) || movilQue(x, (k) => vic(S, k)), usa: ['C', 'A'],
           c: (x) => movilQue(x, (k) => W.enMordor(x.S) || vic(x.S, k) || (enG(x.S, k) && !x.S.sitio[k])), sub: 'rPersEj4', subAnillo: 'rAtaqueAnillo', sig: 'c7' },
    c7:  { k: 'orden', o: 'pasar', sig: 'c8' },
    c8:  { k: 'paso', txt: 'Tiene cartas de Personaje que se pueden jugar', usa: ['C', 'E'], c: (x) => !!W.elegirCarta(x, { filtro: (c) => c.simbolo === 'C', dados: ['C', 'E'] }), sub: 'rEvento', sig: 'c9' },
    c9:  { k: 'paso', txt: 'Ejército móvil adyacente a un objetivo sin asediar', usa: ['C', 'A'], c: (x) => movilQue(x, (k) => !x.S.sitio[k]), sub: 'rPersEj2', sig: 'c11' },
    c11: { k: 'ir', a: 'evento', dado: 'E', sig: 'c12' },
    c12: { k: 'ir', a: 'ejercito.e3', dado: 'A', sig: 'c13' },
    c13: { k: 'ir', a: 'personaje', dado: 'C', sig: 'c14' },
    c14: { k: 'ir', a: 'alistar', dado: 'M', sig: 'c15' },
    c15: { k: 'otraVuelta', txt: 'Repite la fase 5 usando un Anillo donde se pueda', sig: 'reserva' },
    ...cierre,
  } };

  D.fase5M = { pag: 8, nodos: {
    ini: pAmenaza('m2'),
    m2:  pBrujo('m3'),
    m3:  pServidor('m4'),
    m4:  { k: 'paso', txt: 'Tiene una carta de "Comunidad Descubierta" y la Comunidad está en Mordor o Descubierta', negrita: true, usa: ['C', 'E'],
           c: (x) => comVisible(x.S) && x.S.mano.some((id) => W.CARTAS[id].simbolo === 'C' && W.CARTAS[id].descubierta), sub: 'rDescubierta', sig: 'm5' },
    m5:  { k: 'paso', txt: 'Ejército móvil junto a un objetivo o a quien le corta el camino, y el objetivo da la victoria, o está En Guerra, o la Comunidad está en Mordor',
           negrita: true, usa: ['C', 'A'], sub: 'rEj4', subAnillo: 'rAtaqueAnillo', sig: 'm6',
           c: (x) => { return movilQue(x, (k) => vic(x.S, k) || enG(x.S, k) || W.enMordor(x.S), true); } },
    m6:  { k: 'ir', a: 'rAlistarCarta', sig: 'm7' },
    m7:  { k: 'orden', o: 'pasar', sig: 'm8' },
    m8:  { k: 'ir', a: 'evento', dado: 'E', sig: 'm9' },
    m9:  { k: 'paso', txt: 'Ejército móvil adyacente a un objetivo', usa: ['C', 'A'], c: (x) => movilQue(x, () => true), sub: 'rEj4', sig: 'm10' },
    m10: { k: 'ir', a: 'ejercito.e3', dado: 'A', sig: 'm11' },
    m11: { k: 'ir', a: 'personaje', dado: 'C', sig: 'm12' },
    m12: { k: 'ir', a: 'alistar', dado: 'M', sig: 'm13' },
    m13: { k: 'otraVuelta', txt: 'Repite la fase 5 usando un Anillo donde se pueda', sig: 'reserva' },
    ...cierre,
  } };
  D.rAlistarCarta = { nodos: {
    ini: { k: 'orden', o: 'cartaAlistar', dado: 'M', sig: 'fin' }, fin: { k: 'fin' } } };

  // --- Personaje (pág. 9) ---
  D.personaje = { pag: 9, nodos: {
    ini:  { k: 'si', txt: 'Ejército agresivo junto a un objetivo, con el Rey Brujo o el máximo Liderazgo', c: (x) => !!x.p('atacarConLider'), si: 'at', no: 'p1b' },
    at:   { k: 'orden', o: 'atacarConLider', sig: 'p1b' },
    p1b:  { k: 'si', txt: 'Ejército móvil con Liderazgo que puede ir hacia su objetivo', c: (x) => !!x.p('avanzarMovil'), si: 'p1c', no: 'p2' },
    p1c:  { k: 'orden', o: 'avanzarMovil', sig: 'p2' },
    p2:   { k: 'si', txt: 'Hay Nazgûl o Rey Brujo en juego', c: (x) => x.S.nazgul > 0 || x.S.serv.brujo === 'juego', si: 'bru', no: 'ev' },
    bru:  { k: 'si', txt: 'El Rey Brujo no está en un ejército móvil y puede unirse a uno o crearlo', c: (x) => brujoSuelto(x) && W.brujoPuede(x), si: 'p3', no: 'nz' },
    p3:   { k: 'parte', p: 'brujo', sig: 'nzP' },
    nz:   { k: 'si', txt: 'Hay Nazgûl que pueden ir con la Comunidad, o a un ejército móvil', c: (x) => (W.nazgulPuedeIrACom(x.S) && !W.nazgulEnCom(x.S)) || W.nazgulSueltos(x), si: 'nzP', no: 'bo' },
    nzP:  { k: 'parte', p: 'nazgul', sig: 'bo' },
    bo:   { k: 'si', txt: 'Boca de Sauron no está en un ejército móvil', c: (x) => x.S.serv.boca === 'juego' && !x.A.movil(W.donde(x.S, 'boca')), si: 'boP', no: 'usado' },
    boP:  { k: 'parte', p: 'boca', sig: 'usado' },
    usado:{ k: 'orden', o: 'moverPersonajes', sig: 'ev' },
    ev:   { k: 'ir', a: 'evento', dado: 'C', sig: 'fin' },
    fin:  { k: 'fin' },
  } };

  // --- Ejército (pág. 10) ---
  D.ejercito = { pag: 10, nodos: {
    ini:  { k: 'si', txt: '¿Hay amenaza?', c: (x) => amenaza(x), si: 'a1', no: 'ex' },
    a1:   { k: 'si', txt: 'Ejército móvil adyacente a la amenaza', c: (x) => !!x.p('atacarAmenaza'), si: 'a1o', no: 'a2' },
    a1o:  { k: 'orden', o: 'atacarAmenaza', sig: 'a2' },
    a2:   { k: 'si', txt: 'Se puede formar un ejército móvil adyacente a la amenaza', c: (x) => !!x.p('formarMovil'), si: 'a2o', no: 'a3' },
    a2o:  { k: 'orden', o: 'formarMovil', sig: 'a3' },
    a3:   { k: 'si', txt: 'Un ejército puede reforzar el Baluarte amenazado', c: (x) => !!x.p('reforzar'), si: 'a3o', no: 'a4' },
    a3o:  { k: 'orden', o: 'reforzar', sig: 'a4' },
    a4:   { k: 'si', txt: 'El camino de un ejército móvil lo acerca a la amenaza', c: (x) => !!x.p('haciaAmenaza'), si: 'a4o', no: 'ex' },
    a4o:  { k: 'orden', o: 'haciaAmenaza', sig: 'ex' },
    ex:   { k: 'si', txt: 'Hay un objetivo expuesto', c: (x) => expuesto(x), si: 'exo', no: 'e2' },
    exo:  { k: 'orden', o: 'haciaExpuesto', sig: 'e2' },
    e2:   { k: 'si', txt: 'Ejército móvil adyacente a un objetivo sin asediar', c: (x) => !!x.p('atacarObjetivo'), si: 'e2o', no: 'e3' },
    e2o:  { k: 'orden', o: 'atacarObjetivo', sig: 'e3' },
    e3:   { k: 'si', txt: 'Hay dados en la Búsqueda, la Comunidad sigue fuera de Mordor y un ejército puede entrar en su región sin alejarse', c: (x) => !!x.p('entrarRegionCom'), si: 'e3o', no: 'ec' },
    e3o:  { k: 'orden', o: 'entrarRegionCom', sig: 'ec' },
    ec:   { k: 'si', txt: 'Un ejército puede entrar en un Asentamiento vacío de una Nación En Guerra', c: (x) => !!x.p('ocupar'), si: 'ecT', no: 'fu' },
    ecT:  { k: 'orden', o: 'ocupar', sig: 'fu' },
    fu:   { k: 'si', txt: 'Unir dos ejércitos da otro ejército móvil o uno de mayor valor', c: (x) => !!x.p('unir'), si: 'fuo', no: 'e4' },
    fuo:  { k: 'orden', o: 'unir', sig: 'e4' },
    e4:   { k: 'si', txt: 'Un ejército móvil puede mover o atacar hacia su objetivo más cercano', c: (x) => !!x.p('avanzarMovil'), si: 'e4o', no: 'mu' },
    e4o:  { k: 'orden', o: 'avanzarMovil', sig: 'mu' },
    mu:   { k: 'mismoDado', a: 'alistar.m3', sig: 'hay' },
    hay:  { k: 'orden', o: 'moverCualquiera', sig: 'fin' },
    fin:  { k: 'fin' },
  } };

  // --- Alistar (pág. 11) ---
  const sinGuerra = (S) => ['isengard', 'sauron', 'sureste'].find((n) => !W.enGuerra(S, n));
  W.sinGuerra = sinGuerra;
  D.alistar = { pag: 11, nodos: {
    ini:  { k: 'si', txt: 'Un Baluarte está amenazado y se puede reclutar en él', c: (x) => !!x.p('reclutarAmenazado'), si: 'm1o', no: 'm2' },
    m1o:  { k: 'orden', o: 'reclutarAmenazado', sig: 'm2' },
    m2:   { k: 'si', txt: 'Puede entrar un Servidor', c: (x) => servidorListo(x.S), si: 'm2v', no: 'pol' },
    m2v:  { k: 'si', txt: 'Tenés una Voluntad del Oeste, Gandalf el Blanco no entró y todavía no entró ningún Servidor',
            c: (x) => !x.S.pl.gandalfBEntro && Object.values(x.S.serv).every((v) => v === 'fuera') && x.q('voluntad'), si: 'res', no: 'm2o' },
    res:  { k: 'reservar', txt: 'Guarda un dado de Alistar para el final', sig: 'fin' },
    m2o:  { k: 'orden', o: 'servidor', sig: 'pol' },
    pol:  { k: 'si', txt: 'Alguna Nación de la Sombra no está En Guerra', c: (x) => !!sinGuerra(x.S), si: 'polo', no: 'm3' },
    polo: { k: 'orden', o: 'politica', sig: 'm3' },
    m3:   { k: 'orden', o: 'cartaAlistar', sig: 'r1' },
    r1:   { k: 'si', txt: 'Reclutando se puede dejar expuesto un objetivo', c: (x) => !!x.p('reclutarExpone'), si: 'r1o', no: 'r2' },
    r1o:  { k: 'orden', o: 'reclutarExpone', sig: 'r2' },
    r2:   { k: 'si', txt: 'La Comunidad está junto a un Asentamiento de la Sombra, fuera de Mordor y sin ejércitos cerca', c: (x) => !!x.p('reclutarCom'), si: 'r2o', no: 'r3' },
    r2o:  { k: 'orden', o: 'reclutarCom', sig: 'r3' },
    r3:   { k: 'si', txt: 'Se puede reclutar donde ya hay un ejército de la Sombra', c: (x) => !!x.p('reclutarEjercito'), si: 'r3o', no: 'r4' },
    r3o:  { k: 'orden', o: 'reclutarEjercito', sig: 'r4' },
    r4:   { k: 'si', txt: 'Hay menos de seis Nazgûl en juego', c: (x) => x.S.nazgul < 6, si: 'r4n', no: 'r4e' },
    r4n:  { k: 'orden', o: 'reclutarNazgul', sig: 'fin' },
    r4e:  { k: 'orden', o: 'reclutarElite', sig: 'fin' },
    fin:  { k: 'fin' },
  } };

  // --- Evento (pág. 12) ---
  D.evento = { pag: 12, nodos: {
    ini:  { k: 'orden', o: 'cartaPreferida', sig: 'pal' },
    pal:  { k: 'si', txt: 'Está usando un dado de Evento', c: (x) => x.dado === 'E', si: 'm4', no: 'pc' },
    pc:   { k: 'orden', o: 'cartaPersonaje', sig: 'fin' },
    m4:   { k: 'si', txt: 'Tiene menos de 4 cartas de Evento', c: (x) => x.S.mano.length < 4, si: 'rob', no: 'otra' },
    rob:  { k: 'orden', o: 'robarPreferida', sig: 'otra' },
    otra: { k: 'orden', o: 'cartaCualquiera', sig: 'rob2' },
    rob2: { k: 'orden', o: 'robarPreferida', sig: 'fin' },
    e2:   { k: 'orden', o: 'cartaDescubierta', sig: 'e2b' },
    e2b:  { k: 'orden', o: 'cartaCorrupcion', sig: 'e2c' },
    e2c:  { k: 'si', txt: 'Tiene menos de 4 cartas de Evento', c: (x) => x.S.mano.length < 4 && x.dado === 'E', si: 'e2r', no: 'fin' },
    e2r:  { k: 'orden', o: 'robarPersonaje', sig: 'fin' },
    fin:  { k: 'fin' },
  } };
})(typeof window !== 'undefined' ? (window.WOTR = window.WOTR || {}) : (globalThis.WOTR = globalThis.WOTR || {}));
