// Secuencia del turno: fases 1 a 4 de Queller, alternancia de acciones y fin de turno.
(function (W) {
  // --- Cartas: robar y descartar ---
  W.mazoParaRobar = (S, m) => (S.mazo[m].length ? m : S.mazo[m === 'P' ? 'E' : 'P'].length ? (m === 'P' ? 'E' : 'P') : null);
  W.robar = function (S, m) { const c = S.mazo[m].pop(); if (c) S.mano.push(c); return c; };
  W.descartarExceso = function (S, cuando) {
    while (S.mano.length > 6) {
      const C = (id) => W.CARTAS[id], b = (v) => (v ? 1 : 0);
      const desc = (id) => b(C(id).descubierta), tile = (id) => b(C(id).loseta), per = (id) => b(C(id).mazo === 'P'), ini = (id) => -C(id).ini;
      let crit;
      if (cuando === 'evento') crit = [(id) => b(W.preferida(S, C(id))), desc, tile, ini];
      else crit = S.estrategia === 'C' && S.mano.filter((id) => !per(id)).length > 1 ? [desc, tile, per, ini] : [desc, tile, (id) => 1 - per(id), ini];
      const [fuera] = [...S.mano].sort((a, z) => { for (const f of crit) { const d = f(a) - f(z); if (d) return d; } return W.clave(S, a) - W.clave(S, z); });
      S.mano = S.mano.filter((id) => id !== fuera); S.descarte.push(fuera);
      W.anotar(S, 'La Sombra descarta una carta por límite de mano.');
    }
  };

  const cambiarEstrategia = (S, e) => { S.estrategia = e; W.anotar(S, `La Sombra cambia a estrategia ${W.nombreEstrategia(S)}.`, true); };
  // De Corrupción a Militar se cambia en la fase 2, con la Corrupción que haya después de declarar.
  const estrategiaCaza = (S) => (S.estrategia === 'C' && S.com.corrupcion < W.pv(S, 'S') ? 'M' : S.estrategia);

  // --- Fases 1 y 2: dados, cartas y estrategia. Después el jugador hace su fase de la Comunidad ---
  W.iniciarTurno = function (S) {
    if (S.ganador || S.fase !== 'inicio') throw new Error('No es momento de empezar un turno');
    S.turno++;
    S.recuperados = S.pl.enCaza; S.pl.enCaza = 0;
    S.anilloUsado = S.pl.anilloUsado = S.mensajeroUsado = false;
    S.movioEnMordor = false; S.dados = []; S.caza = 0; S.accion = null;
    for (const m of ['P', 'E']) W.robar(S, m);
    if (S.estrategia === 'M' && W.pv(S, 'S') < S.com.corrupcion) cambiarEstrategia(S, 'C');
    W.descartarExceso(S, 'turno');
    W.anotar(S, `Turno ${S.turno}.`);
    S.pl.quedan = W.reservaPL(S); S.pl.dados = null; S.pl.voluntad = null; W.cambio(S, 'dadosPL');
    S.fase = 'comunidad';
  };

  // --- Fase 3: dados para la Búsqueda ---
  W.decidirCaza = function (S) {
    const x = W.contexto(S);
    return W.envolver(x, () => {
      const max = Math.max(1, S.com.companeros.length), min = S.recuperados > 0 ? 1 : 0;
      const n = cuantos(x, max);
      return { tipo: 'caza', n: Math.min(max, Math.max(min, n)) };
    });
  };
  function cuantos(x, max) {
    const S = x.S;
    if (W.enMordor(S)) return max;
    if (S.fase === 'comunidad' ? estrategiaCaza(S) === 'M' : S.estrategia === 'M') return S.com.avance > 5 ? 2 : W.enInicio(S) ? 0 : 1;
    if (W.enInicio(S)) return W.clave(S, 'caza') < 0.5 ? 0 : 1;
    if (W.reservaSombra(S) === 7) return 1;
    if (x.A.moviles().some((r) => { const m = x.A.movil(r); return m.dist <= 1 && W.daVictoria(S, m.objetivo); })) return 1;
    if (S.com.avance > 4) return 2;
    return W.rutaPorBaluarte(S) ? 2 : 1;
  }

  // El Ojo Sin Párpado: tantos dados como apartaría en la fase 3, al azar entre los no preferidos.
  W.dadosDeCaza = (x) => cuantos(x, Math.max(1, x.S.com.companeros.length));
  W.pasarAOjos = function (S, n) {
    const pref = S.estrategia === 'C' ? ['C'] : ['A', 'M', 'H'];
    const i = S.dados.map((_, k) => k).filter((k) => !S.dados[k].usado).sort((a, b) => pref.includes(S.dados[a].c) - pref.includes(S.dados[b].c) || W.clave(S, 'o' + a) - W.clave(S, 'o' + b)).slice(0, n);
    S.dados = S.dados.filter((_, k) => !i.includes(k)); S.caza += i.length;
  };

  // --- Fase 4: tirada ---
  W.tirar = function (S, enCaza) {
    if (S.fase !== 'comunidad') throw new Error('No es momento de tirar');
    if (estrategiaCaza(S) !== S.estrategia) cambiarEstrategia(S, 'M');
    S.dados = []; S.caza = enCaza;
    for (let i = W.reservaSombra(S) - enCaza; i > 0; i--) {
      const c = W.CARAS[W.d6(S) - 1];
      if (c === 'O') S.caza++; else S.dados.push({ c, usado: false });
    }
    W.anotar(S, `La Sombra aparta ${enCaza} para la Búsqueda y saca ${S.caza - enCaza} Ojo${S.caza - enCaza === 1 ? '' : 's'}: ${S.caza} en la Casilla.`);
    S.fase = 'accion'; S.turnoDe = 'PL';
  };

  // --- Dados del jugador (opcional). Caras: C, E, M, H, W (Voluntad del Oeste) ---
  W.cargarDadosPL = function (S, caras) {
    const usados = W.reservaPL(S) - S.pl.quedan;
    if (caras.length !== S.pl.quedan) throw new Error(`Tenés ${S.pl.quedan} dados, no ${caras.length}`);
    if (usados) W.anotar(S, 'Dados propios cargados con el turno empezado.');
    S.pl.dados = caras.map((c) => ({ c, usado: false }));
    contarVoluntad(S);
  };
  const contarVoluntad = (S) => { S.pl.voluntad = S.pl.dados ? S.pl.dados.filter((d) => d.c === 'W' && !d.usado).length : null; W.cambio(S, 'dadosPL'); };
  // Al Día Siguiente no Amaneció. Si no cargaste tus dados, cuantos lo decís vos.
  W.perderVoluntad = function (S, cuantos = 1) {
    if (S.pl.dados) { cuantos = 0; for (const d of S.pl.dados) if (d.c === 'W' && !d.usado) { d.usado = true; cuantos++; } }
    S.pl.quedan = Math.max(0, S.pl.quedan - cuantos); contarVoluntad(S); if (!S.pl.dados) S.pl.voluntad = 0;
  };
  W.anilloPL = function (S, i, cara) {
    if (!S.anillos.pl || S.pl.anilloUsado) throw new Error('No podés usar un Anillo Élfico ahora');
    if (cara === 'W') throw new Error('Un Anillo no puede dar una Voluntad del Oeste');
    S.anillos.pl--; S.anillos.s++; S.pl.anilloUsado = true;
    if (S.pl.dados) { S.pl.dados[i].c = cara; contarVoluntad(S); }
    W.anotar(S, 'Usaste un Anillo Élfico: pasa a la Sombra.');
  };

  // --- Acciones del jugador. Cada una gasta un dado y cambia el tablero ---
  const N = (r) => W.region(r).n;
  const VALE = { moverCom: 'CW', ocultar: 'CW', ejercito: 'CHW', atacar: 'CHW', alistar: 'MHW', politica: 'MHW', companeros: 'CW', moverComp: 'CW', carta: 'CEMHW', personaje: 'W', otra: 'CEMHW' };
  W.VALE_PL = VALE;
  W.accionPL = function (S, tipo, op = {}) {
    if (S.fase !== 'accion' || S.turnoDe !== 'PL' || S.batalla || S.accionPL || S.pide) throw new Error('No es tu acción');
    if (tipo === 'pasar') {
      if (S.pl.quedan >= W.sinUsar(S).length) throw new Error('Solo podés pasar si tenés menos dados que la Sombra');
      W.anotar(S, 'Pasaste.'); S.turnoDe = 'S'; return;
    }
    if (!VALE[tipo]) throw new Error('Acción desconocida: ' + tipo);
    if (!S.pl.quedan) throw new Error('No te quedan dados');
    let cara = null;
    if (S.pl.dados) { const D = S.pl.dados[op.dado]; if (!D || D.usado) throw new Error('Elegí un dado sin usar'); cara = D.c; }
    ACC[tipo](S, op, cara); // si no es legal, corta antes de gastar el dado
    if (S.pl.dados) S.pl.dados[op.dado].usado = true;
    S.pl.quedan--; contarVoluntad(S); W.cambio(S, 'tablero');
    if (!S.accionPL && !S.batalla) W.pasarTurno(S, 'PL');
  };
  const moverEj = (S, { de, a, t }, cara) => {
    const no = W.motivoNoMueve(S, 'PL', de, a, t); if (no) throw new Error(no);
    if (cara === 'C' && !W.llevaLider(S, t, 'PL')) throw new Error('Con un dado de Personaje el ejército tiene que llevar un Líder o un Compañero');
    W.mover(S, 'PL', de, a, t); W.anotar(S, `Moviste ${W.decirTropa(t)} de ${N(de)} ${W.aRegion(a)}.`);
  };
  const recluta = (S, { r, n, k }) => {
    const A = W.asentamiento(r);
    if (!A || A.nac !== n || W.controla(S, r) !== 'PL') throw new Error('Se recluta en un Asentamiento propio de esa Nación');
    if (!W.enGuerra(S, n)) throw new Error(`${W.NACIONES[n].n} no está En Guerra`);
    if (S.sitio[r] || W.hayUnidades(S, r, 'S')) throw new Error('Ese Asentamiento está asediado');
    if (S.ref[n][k] < 1) throw new Error('No quedan figuras de ese tipo');
    if (k !== 'lid' && W.unidadesEn(S, r, 'PL') >= 10) throw new Error('Ya hay 10 unidades');
    if (k === 'lid' && !W.hayUnidades(S, r, 'PL')) throw new Error('Un Líder necesita tropas en la región');
    const t = W.tropa(k === 'lid' ? { l: { [n]: 1 } } : { u: { [n]: k === 'eli' ? [0, 1] : [1, 0] } });
    W.reclutar(S, 'PL', r, t); W.anotar(S, `Reclutaste ${W.decirTropa(t)} en ${N(r)}.`);
  };
  W.costoRecluta = (k) => (k === 'eli' ? 2 : 1);
  const ACC = {
    moverCom: (S) => {
      if (!S.com.oculta) throw new Error('La Comunidad está Descubierta: primero hay que ocultarla');
      S.pl.enCaza++; if (W.enMordor(S)) S.movioEnMordor = true; else S.com.avance++;
      S.accionPL = { tipo: 'caza' }; W.anotar(S, 'Moviste la Comunidad.');
    },
    ocultar: (S) => { S.com.oculta = true; S.movioEnMordor = true; W.anotar(S, 'Ocultaste la Comunidad.'); },
    politica: (S, op) => {
      const X = S.nac[op.nacion]; if (S.mesa.includes('E20') && !X.activa) throw new Error('«Amenazas y Promesas» no deja avanzar una Nación pasiva');
      if (!W.avanzarNacion(S, op.nacion)) throw new Error('Esa Nación no puede avanzar'); W.anotar(S, `Avanzaste a ${W.NACIONES[op.nacion].n} en la Política.`);
    },
    ejercito: (S, op, cara) => { moverEj(S, op, cara); if (cara !== 'C') S.accionPL = { tipo: 'ejercito', movidos: [op.a] }; },
    atacar: (S, op, cara) => {
      if (cara === 'C' && !W.llevaLider(S, op.t, 'PL')) throw new Error('Con un dado de Personaje el ejército tiene que llevar un Líder o un Compañero');
      W.iniciarBatalla(S, { atacante: 'PL', ...op, luego: 'PL' });
    },
    alistar: (S, op) => { recluta(S, op); if (op.k !== 'eli') S.accionPL = { tipo: 'alistar', ya: op.r }; },
    companeros: (S, op) => { if (!op.ids.length) throw new Error('Elegí a quién separar'); separar(S, op.ids, op.a); },
    moverComp: (S, op) => { moverComp(S, op); S.accionPL = { tipo: 'moverComp', movidos: [...op.ids] }; },
    personaje: (S, op) => llega(S, op.id, op.r),
    carta: (S) => { S.accionPL = { tipo: 'libre', que: 'carta' }; W.anotar(S, 'Usaste una carta de Evento.'); },
    otra: (S) => { S.accionPL = { tipo: 'libre', que: 'otra' }; W.anotar(S, 'Usaste un dado para una acción especial.'); },
  };
  // Segundo movimiento, segunda figura, otro grupo de Compañeros o efectos sueltos de una carta.
  W.seguirAccionPL = function (S, op) {
    const A = S.accionPL; if (!A) throw new Error('No hay una acción en curso');
    if (A.tipo === 'ejercito') { if (A.movidos.includes(op.de)) throw new Error('Ese ejército ya se movió'); moverEj(S, op); return W.finAccionPL(S); }
    if (A.tipo === 'alistar') { if (op.r === A.ya) throw new Error('Las dos figuras van en Asentamientos distintos'); if (op.k === 'eli') throw new Error('Una Élite usa todo el dado'); recluta(S, op); return W.finAccionPL(S); }
    if (A.tipo === 'moverComp') { if (op.ids.some((p) => A.movidos.includes(p))) throw new Error('Ya se movió'); moverComp(S, op); A.movidos.push(...op.ids); return undefined; }
    if (A.tipo === 'libre' && op.ataca) { S.accionPL = null; W.iniciarBatalla(S, { atacante: 'PL', ...op.ataca, luego: 'PL' }); return undefined; }
    throw new Error('Eso no se puede hacer ahora');
  };
  W.finAccionPL = function (S) { S.accionPL = null; W.cambio(S, 'tablero'); if (!S.ganador) W.pasarTurno(S, 'PL'); };

  // --- Compañeros ---
  // Regiones a las que llega un grupo: hay que frenar en los Baluartes de la Sombra y no se cruzan los propios asediados.
  W.destinosComp = function (S, desde, max) {
    const d = { [desde]: 0 }, c = [desde], sit = (r) => S.sitio[r] && S.sitio[r].b === 'PL';
    if (sit(desde)) return [];
    for (const r of c) { if (d[r] >= max || (r !== desde && W.esBaluarte(r) && S.asent[r].dueno === 'S')) continue; for (const v of W.VECINAS[r]) if (d[v] === undefined && !sit(v)) { d[v] = d[r] + 1; c.push(v); } }
    return c;
  };
  const alTerminar = (S, ids, r) => { const A = W.ASENTAMIENTOS[r]; if (A && A.bando === 'PL' && S.asent[r].dueno === 'PL' && ids.some((p) => [null, A.nac].includes(W.PERSONAJES[p].nac))) W.activarNacion(S, A.nac, true); };
  W.nivelGrupo = (ids) => Math.max(...ids.map((p) => (p === 'gandalfB' && ids.every((q) => ['gandalfB', 'merry', 'pippin'].includes(q)) ? 4 : W.PERSONAJES[p].nivel)));
  function separar(S, ids, a) {
    if (W.enMordor(S)) throw new Error('En Mordor no se separan Compañeros');
    if (ids.some((p) => !S.com.companeros.includes(p))) throw new Error('No está en la Comunidad');
    if (!W.destinosComp(S, S.com.lugar, S.com.avance + W.nivelGrupo(ids)).includes(a)) throw new Error('No llegan hasta ahí');
    for (const p of ids) W.quitarCompanero(S, p);
    W.ponerPersonajes(S, ids, a); W.anotar(S, `Dejan la Comunidad: ${ids.map((p) => W.PERSONAJES[p].n).join(', ')}. Van ${W.aRegion(a)}.`);
  }
  W.separar = separar;
  W.ponerPersonajes = (S, ids, a) => { W.reclutar(S, 'PL', a, W.tropa({ pj: ids })); alTerminar(S, ids, a); };
  function moverComp(S, { de, ids, a }) {
    if (!W.destinosComp(S, de, W.nivelGrupo(ids)).includes(a)) throw new Error('No llegan hasta ahí');
    W.mover(S, 'PL', de, a, W.tropa({ pj: ids })); alTerminar(S, ids, a); W.anotar(S, `${ids.map((p) => W.PERSONAJES[p].n).join(', ')}: ${W.aRegion(a)}.`);
  }
  // Dónde puede entrar cada Personaje con una Voluntad del Oeste (vacío: todavía no puede).
  W.entradas = function (S, id) {
    if (S.pl[id] || (S.pl.caidos || []).includes(id)) return [];
    if (id === 'aragorn') { const r = W.donde(S, 'trancos'); return ['minastirith', 'dolamroth', 'pelargir'].includes(r) && S.asent[r].dueno === 'PL' ? [r] : []; }
    if (S.com.companeros.includes('gandalf') || Object.values(S.serv).every((v) => v === 'fuera')) return [];
    const r = W.donde(S, 'gandalf'); return r ? [r] : ['fangorn', ...Object.keys(W.ASENTAMIENTOS).filter((k) => W.ASENTAMIENTOS[k].nac === 'elfos' && W.esBaluarte(k) && S.asent[k].dueno === 'PL')];
  };
  function llega(S, id, r) {
    if (!W.entradas(S, id).includes(r)) throw new Error('No puede entrar ahí');
    const viejo = id === 'aragorn' ? 'trancos' : 'gandalf', d = W.donde(S, viejo);
    if (d) { W.restar(W.tropaEn(S, d, 'PL'), W.tropa({ pj: [viejo] })); }
    W.ponerPersonajes(S, [id], r); S.pl[id] = true; (S.pl.caidos = S.pl.caidos || []).push(id); if (id === 'gandalfB') S.pl.gandalfBEntro = true;
    W.anotar(S, `${W.PERSONAJES[id].n} llega ${W.aRegion(r)}.`);
  }

  // --- Búsqueda: lo que la app sabe de la tirada ---
  W.datosCaza = function (S) {
    const L = S.com.lugar, t = W.tropaEn(S, L, 'S'), mas = Math.max(0, S.pl.enCaza - 1);
    const rep = [W.esBaluarte(L) && W.controla(S, L) === 'S' && 'un Baluarte de la Sombra', t && W.nU(t) > 0 && 'un ejército de la Sombra', t && (t.naz > 0 || t.pj.includes('brujo')) && 'un Nazgûl'].filter(Boolean);
    return { dados: Math.min(5, S.caza), con: Math.max(2, 6 - mas), mas, rep, crebain: S.mesa.includes('P15') };
  };
  // Regiones donde puede aparecer al ser Descubierta. loseta: todos los caminos tocan un Baluarte de la Sombra.
  W.destinosCom = function (S) {
    const L = S.com.lugar, max = S.com.avance, malo = (r) => W.esBaluarte(r) && S.asent[r].dueno === 'S', d = {};
    if (!malo(L)) { d[L] = 0; const c = [L]; for (const r of c) if (d[r] < max) for (const v of W.VECINAS[r]) if (d[v] === undefined && !malo(v)) { d[v] = d[r] + 1; c.push(v); } }
    return Object.keys(W.VECINAS).filter((r) => W.DIST[L][r] <= max && !(W.ASENTAMIENTOS[r] && W.ASENTAMIENTOS[r].bando === 'PL' && S.asent[r].dueno === 'PL')).map((r) => ({ r, d: W.DIST[L][r], loseta: d[r] === undefined }));
  };
  // Resultado de una Búsqueda o de una carta: { corr, eliminados, separados: [{ ids, a }], desc, lugar, quieta }
  W.resultadoComunidad = function (S, f) {
    for (const p of f.eliminados || []) { W.quitarCompanero(S, p); (S.pl.muertosPj = S.pl.muertosPj || []).push(p); W.anotar(S, `Eliminado: ${W.PERSONAJES[p].n}.`); }
    if (f.desc && !W.enMordor(S)) { if (!W.destinosCom(S).some((q) => q.r === f.lugar)) throw new Error('La Comunidad no puede aparecer ahí'); }
    const avance = S.com.avance;
    if (f.desc) { W.descubrir(S, f.lugar); W.anotar(S, `La Comunidad queda Descubierta${W.enMordor(S) ? '' : ` en ${N(f.lugar)}`}.`); }
    for (const g of f.separados || []) { const a0 = S.com.avance; S.com.avance = Math.max(a0, f.desc ? 0 : avance); separar(S, g.ids, g.a); S.com.avance = a0; }
    if (f.corr) { W.corrupcion(S, f.corr); W.anotar(S, `Corrupción: ${f.corr > 0 ? '+' : ''}${f.corr}.`); }
    if (S.ganador) return;
    if (S.accionPL && S.accionPL.tipo === 'caza') { W.quitarDeMesa(S, 'P15'); if (W.enMordor(S) && !f.quieta) W.pasoMordor(S, 1); if (!S.ganador) W.finAccionPL(S); } else S.pide = null;
  };

  // --- Edición libre del mapa, para cartas propias y correcciones ---
  // k: 'reg' | 'eli' | 'lid' (con n), 'naz', o un Personaje.  d: +1 o -1
  W.editar = function (S, b, r, k, d, n) {
    const t = n ? W.tropa(k === 'lid' ? { l: { [n]: 1 } } : { u: { [n]: k === 'eli' ? [0, 1] : [1, 0] } }) : k === 'naz' ? W.tropa({ naz: 1 }) : W.tropa({ pj: [k] });
    if (d > 0) {
      if (n && S.ref[n][k] < 1) { if (b === 'PL' && S.muertos[n][k] > 0) { S.muertos[n][k]--; S.ref[n][k]++; } else throw new Error('No quedan figuras de ese tipo'); }
      if (k === 'naz' && !S.ref.naz) throw new Error('No quedan Nazgûl');
      if (b === 'S' ? W.hayUnidades(S, r, 'PL') && !W.sitiados(S, r, 'S') && n : W.hayUnidades(S, r, 'S') && !W.sitiados(S, r, 'PL') && n) throw new Error('Hay un ejército enemigo en la región');
      if (n && k !== 'lid' && W.nU(W.tropaEn(S, r, b)) >= (W.sitiados(S, r, b) ? 5 : 10)) throw new Error('No entran más unidades');
      if (k === 'lid' && !W.nU(W.tropaEn(S, r, b))) throw new Error('Un Líder necesita tropas en la región');
      W.reclutar(S, b, r, t);
    } else { if (!W.tropaEn(S, r, b)) throw new Error('No hay nada que sacar'); W.eliminar(S, r, b, t); W.normalizar(S); }
    W.cambio(S, 'tablero');
  };
  // Reclutar por una carta propia: no hace falta que la Nación esté En Guerra y vale en un asedio. Solo figuras de los refuerzos.
  W.puedeCartaEn = (S, r) => (W.sitiados(S, r, 'PL') || !W.hayUnidades(S, r, 'S')) && !(W.asentamiento(r) && W.controla(S, r) === 'S');
  W.reclutarCarta = function (S, { r, n, k }) {
    if (!W.puedeCartaEn(S, r)) throw new Error('Ahí hay un ejército enemigo o el Asentamiento es de la Sombra');
    if (S.ref[n][k] < 1) throw new Error('No quedan refuerzos de ese tipo');
    W.editar(S, 'PL', r, k, 1, n); W.anotar(S, `Tu carta: entra 1 ${{ reg: 'Regular', eli: 'Élite', lid: 'Líder' }[k]} ${W.deNacion[n]} en ${N(r)}.`);
  };
  // Compañeros que el jugador puede poner a mano. Aragorn y Gandalf el Blanco ocupan el lugar de Trancos y Gandalf el Gris.
  W.listaCompaneros = (S) => { const c = S.pl.caidos || []; return Object.keys(W.COMPANEROS).map((p) => (p === 'trancos' && c.includes('aragorn') ? 'aragorn' : p === 'gandalf' && c.includes('gandalfB') ? 'gandalfB' : p)); };
  // Pone a un Compañero en cualquier región, venga de donde venga: hay cartas que los mueven sin mirar el Avance ni el Nivel.
  W.colocarCompanero = function (S, p, r) {
    if (!W.listaCompaneros(S).includes(p)) throw new Error('Ese Compañero ya no está en juego');
    const de = W.donde(S, p), dentro = S.com.companeros.includes(p), n = W.PERSONAJES[p].n;
    if (de === r) throw new Error(`${n} ya está ahí`);
    if (de) W.restar(W.tropaEn(S, de, 'PL'), W.tropa({ pj: [p] }));
    if (dentro) W.quitarCompanero(S, p);
    if (S.pl.muertosPj) S.pl.muertosPj = S.pl.muertosPj.filter((q) => q !== p);
    if (p === 'aragorn' || p === 'gandalfB') S.pl[p] = true;
    W.ponerPersonajes(S, [p], r); W.cambio(S, 'tablero', 'comunidad');
    W.anotar(S, `${n}${dentro ? ' deja la Comunidad y va' : de ? `: de ${N(de)}` : ' entra'} ${dentro || de ? W.aRegion(r) : `en ${N(r)}`}.`);
  };
  W.moverLibre = function (S, b, de, a, t) {
    if (W.nU(t) && !W.puedePasar(S, a, b)) throw new Error('Hay un ejército enemigo en esa región');
    if (W.unidadesEn(S, a, b) + W.nU(t) > 10) throw new Error('No entran más de 10 unidades por región');
    W.mover(S, b, de, a, t); W.anotar(S, `${W.decirTropa(t)}: de ${N(de)} ${W.aRegion(a)}.`); W.cambio(S, 'tablero');
  };
  // En Mordor el Avance es la Marca de Mordor: lo mueve la loseta que se robó.
  W.pasoMordor = function (S, n) { S.com.mordor = Math.min(5, S.com.mordor + n); if (S.com.mordor === 5 && S.com.corrupcion < 12) W.terminar(S, 'PL', 'el Anillo cayó en las Grietas del Destino'); };

  // Juega el otro bando; si no tiene dados, sigue el mismo. Sin dados de nadie, termina el turno.
  W.pasarTurno = function (S, de) {
    const quedan = { S: W.sinUsar(S).length, PL: S.pl.quedan }, otro = de === 'S' ? 'PL' : 'S';
    if (!quedan.S && !quedan.PL) { S.turnoDe = null; S.fase = 'fin'; } else S.turnoDe = quedan[otro] ? otro : de;
  };

  W.finTurno = function (S) {
    if (S.fase !== 'fin' || S.batalla) throw new Error('El turno no terminó');
    if (W.enMordor(S) && !S.movioEnMordor) { W.corrupcion(S, 1); W.anotar(S, 'La Comunidad no avanzó en Mordor: +1 de Corrupción.'); }
    if (W.pv(S, 'S') >= 10) W.terminar(S, 'S', 'conquistó 10 Puntos de Victoria');
    else if (W.pv(S, 'PL') >= 4) W.terminar(S, 'PL', 'conquistaron 4 Puntos de Victoria');
    S.fase = 'inicio';
  };

  // Lo que hay que mostrar ahora.
  W.pendiente = function (S) {
    if (S.ganador) return { tipo: 'ganador' };
    if (S.batalla) return W.decidirBatalla(S);
    if (S.pide) return { tipo: 'pide' };
    if (S.accionPL) return { tipo: 'sigueAccion' };
    if (S.fase === 'inicio') return { tipo: 'inicio' };
    if (S.fase === 'comunidad') return W.decidirCaza(S);
    if (S.fase === 'fin') return { tipo: 'finTurno' };
    return S.turnoDe === 'PL' ? { tipo: 'jugador' } : W.decidir(S);
  };
})(typeof window !== 'undefined' ? (window.WOTR = window.WOTR || {}) : (globalThis.WOTR = globalThis.WOTR || {}));
