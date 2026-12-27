// Órdenes de la Sombra (las elipses rojas de los diagramas). Cada una toma su jugada de planes.js.
//   puede(x) : null o { efs, ataca, … }   texto(x, d) : { t: título, p: [pasos] }   hacer(S, d) : lo que no es mapa
//   mueve    : con dado de Ejército permite un segundo movimiento
(function (W) {
  const O = (W.ORDENES = {}), T = W.tropa;
  const N = (k) => W.region(k).n, a_ = (k) => W.aRegion(k);
  const pasos = (d) => (d.efs || []).map(W.decirEfecto);
  const ataque = (S, q) => {
    const resto = W.nU(W.tropaEn(S, q.de, 'S')) - W.nU(q.t), p = [q.salida ? `Salida desde ${N(q.de)} contra el ejército que lo asedia, con ${W.decirTropa(q.t)}.` : q.asedio ? `Asaltá ${N(q.a)} con ${W.decirTropa(q.t)}.` : `Desde ${N(q.de)}, atacá con ${W.decirTropa(q.t)}.`];
    if (resto > 0) p.push('El resto queda de retaguardia: su Nación no está En Guerra.');
    return p;
  };
  W.textoAtaque = ataque;
  const def = (id, plan, titulo, o = {}) => (O[id] = {
    puede: (x) => x.p(plan), hacer: () => {},
    texto: (x, d) => (d.ataca ? { t: d.ataca.asedio ? `La Sombra asalta ${N(d.ataca.a)}` : d.ataca.salida ? `Salida en ${N(d.ataca.a)}` : `La Sombra ataca ${N(d.ataca.a)}`, p: [...pasos(d), ...ataque(x.S, d.ataca)] } : { t: titulo(x, d), p: pasos(d) }), ...o });
  const va = (v) => (x, d) => `${v} ${a_(d.efs[0].a)}`;
  const mv = { mueve: true };
  def('atacarAmenaza', 'atacarAmenaza', () => '');
  def('formarMovil', 'formarMovil', va('La Sombra se junta para responder a la amenaza y va'), mv);
  def('reforzar', 'reforzar', va('Refuerzos'), mv);
  def('haciaAmenaza', 'haciaAmenaza', va('La Sombra avanza'), mv);
  def('haciaExpuesto', 'haciaExpuesto', (x, d) => (d.efs[0].a === d.objetivo ? `La Sombra ocupa ${N(d.objetivo)}` : `La Sombra avanza hacia ${N(d.objetivo)}`), mv);
  def('atacarObjetivo', 'atacarObjetivo', va('La Sombra avanza'), mv);
  def('atacarConLider', 'atacarConLider', () => '');
  def('avanzarMovil', 'avanzarMovil', va('La Sombra avanza'), mv);
  def('atacarYa', 'atacarYa', va('La Sombra avanza'), mv);
  def('entrarRegionCom', 'entrarRegionCom', () => 'La Sombra se acerca a la Comunidad', mv);
  def('ocupar', 'ocupar', (x, d) => `La Sombra ocupa ${N(d.efs[0].a)}`, mv);
  def('unir', 'unir', (x, d) => `Se juntan ejércitos en ${N(d.efs[0].a)}`, mv);
  def('moverCualquiera', 'moverCualquiera', va('La Sombra mueve un ejército'), mv);
  def('moverPersonajes', 'moverPersonajes', () => 'Se mueven los Personajes de la Sombra');
  const donde = (d) => [...new Set(d.efs.map((e) => N(e.r)))].join(' y ');
  const rec = (id) => def(id, id, (x, d) => (d.voz ? 'La Voz de Saruman' : `La Sombra recluta en ${donde(d)}`));
  ['reclutarAmenazado', 'reclutarExpone', 'reclutarCom', 'reclutarEjercito', 'reclutarNazgul', 'reclutarElite'].forEach(rec);

  const servidor = {
    puede: (x) => x.p('servidor'),
    texto: (x, d) => ({ saruman: { t: 'Entra Saruman', p: ['Poné la figura en Orthanc.'] }, brujo: { t: 'Entra el Rey Brujo', p: [`Ponelo en ${N(d.r)}, con el ejército de la Sombra.`, 'Todas tus Naciones pasan a activas: da vuelta las fichas que sigan pasivas.'] }, boca: { t: 'Entra Boca de Sauron', p: [`Ponelo en ${N(d.r)}.`] } })[d.s],
    hacer: (S, d) => W.entraServidor(S, d.s, d.r),
  };
  O.servidor = servidor; O.servidorReservado = { ...servidor, reservado: true };
  O.politica = {
    puede: (x) => { const n = W.sinGuerra(x.S); return n ? { n, efs: [] } : null; },
    texto: (x, d) => ({ t: `${W.NACIONES[d.n].n} avanza en la Política`, p: [`Bajá su ficha un paso${x.S.nac[d.n].paso === 1 ? ': queda En Guerra' : ''}.`] }),
    hacer: (S, d) => W.avanzarNacion(S, d.n),
  };

  // ---- Cartas ----
  W.dadoSirve = (c, dado) => dado === 'E' || c.simbolo === dado;
  W.preferida = (S, c) => (S.estrategia === 'C' ? c.simbolo === 'C' : c.simbolo !== 'C');
  // Datos de una carta si se puede jugar ahora, o null.
  W.jugable = (x, id) => x.A.memo(`carta${id}${x.dado}${x.reserva}`, () => { const c = W.CARTAS[id]; if (!c.cond) return { efs: [] }; const d = c.cond(x); return d ? { efs: [], ...(typeof d === 'object' ? d : {}) } : null; });
  // Primera carta jugable en orden de Iniciativa.
  W.elegirCarta = function (x, { filtro, dados }) {
    const S = x.S, ids = S.mano.filter((id) => filtro(W.CARTAS[id]) && dados.some((d) => x.tiene(d) && W.dadoSirve(W.CARTAS[id], d)));
    ids.sort((a, b) => W.CARTAS[a].ini - W.CARTAS[b].ini || W.clave(S, a) - W.clave(S, b));
    return ids.find((id) => W.jugable(x, id)) || null;
  };
  const carta = (id, filtro) => (O[id] = {
    esCarta: true,
    puede: (x) => { const c = W.elegirCarta(x, { filtro: (k) => filtro(k, x.S), dados: [x.dado] }); return c ? { ...W.jugable(x, c), carta: c } : null; },
    texto: (x, d) => {
      const c = W.CARTAS[d.carta], Q = d.efs.length ? W.probar(x.S, (q) => W.aplicar(q, d.efs)) : x.S;
      return { t: `Juega «${c.n}»`, p: [...(typeof c.texto === 'function' ? c.texto(x.S, d) : c.texto || []), ...pasos(d), ...(d.ataca ? ataque(Q, d.ataca) : [])], carta: d.carta };
    },
    hacer: (S, d, o) => {
      const c = W.CARTAS[d.carta];
      S.mano = S.mano.filter((k) => k !== d.carta); (c.enMesa ? S.mesa : S.descarte).push(d.carta);
      if (c.hacer) c.hacer(S, d);
      if (d.pide) S.pide = { ...d.pide, carta: d.carta };
      if (o.dado === 'E' && S.mesa.includes('P04') && d.carta !== 'P04') { const m = W.mazoParaRobar(S, S.estrategia === 'C' ? 'P' : 'E'); if (m) { W.robar(S, m); W.descartarExceso(S, 'evento'); W.anotar(S, 'La Palantír de Orthanc: la Sombra roba una carta.'); } }
    },
  });
  carta('cartaPreferida', (c, S) => W.preferida(S, c));
  carta('cartaCualquiera', () => true);
  carta('cartaAlistar', (c) => c.simbolo === 'M');
  carta('cartaPersonaje', (c) => c.simbolo === 'C');
  carta('cartaDescubierta', (c) => !!c.descubierta);
  carta('cartaCorrupcion', (c) => !!c.caza);

  const robo = (id, mazo) => (O[id] = {
    puede: (x) => { const m = W.mazoParaRobar(x.S, mazo(x.S)); return m ? { mazo: m, efs: [] } : null; },
    texto: (x, d) => ({ t: `La Sombra roba una carta de ${d.mazo === 'P' ? 'Personaje' : 'Estrategia'}`, p: ['No hay nada que hacer en la mesa.'] }),
    hacer: (S, d) => { W.robar(S, d.mazo); W.descartarExceso(S, 'evento'); },
  });
  robo('robarPreferida', (S) => (S.estrategia === 'C' ? 'P' : 'E'));
  robo('robarPersonaje', () => 'P');

  // ---- Otras ----
  O.pasar = { sinDado: true, puede: (x) => (W.sinUsar(x.S).length < x.S.pl.quedan ? { efs: [] } : null), texto: () => ({ t: 'La Sombra pasa', p: ['Tiene menos dados que vos. Te toca de nuevo.'] }), hacer: () => {} };
  const usar = (S, d) => { S.dados[d.descarta].usado = true; };
  O.descartarReservado = { sinDado: true, puede: (x) => (x.reserva === null ? null : { descarta: x.reserva, efs: [] }), texto: () => ({ t: 'Descarta el dado que guardaba para un Servidor', p: [] }), hacer: usar };
  O.descartarDado = {
    sinDado: true,
    puede: (x) => {
      const pref = x.S.estrategia === 'C' ? ['C'] : ['A', 'M', 'H'], libres = x.S.dados.map((d, i) => i).filter((i) => !x.S.dados[i].usado && i !== x.reserva);
      const no = libres.filter((i) => !pref.includes(x.S.dados[i].c)), de = no.length ? no : libres;
      return de.length ? { descarta: de.sort((a, b) => W.clave(x.S, 'd' + a) - W.clave(x.S, 'd' + b))[0], efs: [] } : null;
    },
    texto: (x, d) => ({ t: `Descarta un dado de ${W.CARA_N[x.S.dados[d.descarta].c]}`, p: ['No tiene ninguna acción útil con él.'] }), hacer: usar,
  };
})(typeof window !== 'undefined' ? (window.WOTR = window.WOTR || {}) : (globalThis.WOTR = globalThis.WOTR || {}));
