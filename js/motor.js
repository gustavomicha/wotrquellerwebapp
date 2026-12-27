// Motor: recorre los diagramas y devuelve la próxima pregunta o la próxima orden.
// decidir(S) no modifica nada: se recalcula entero después de cada respuesta. Por eso alcanza con
// guardar el estado y las respuestas, y deshacer es volver a un estado anterior.
(function (W) {
  class Pregunta { constructor(k) { this.k = k; } }

  // Número estable para desempatar al azar: no cambia mientras no se confirme una acción.
  W.clave = function (S, txt) {
    let h = (S.semilla ^ 0x9e3779b9) | 0;
    for (const c of String(txt)) h = Math.imul(h ^ c.charCodeAt(0), 0x01000193);
    h = Math.imul(h ^ (h >>> 15), 0x85ebca6b);
    return ((h ^ (h >>> 13)) >>> 0) / 4294967296;
  };

  W.hayLider = (S) => S.nazgul > 0 || Object.values(S.serv).includes('juego');

  // Datos de la mesa: los que ya informó el jugador.
  W.sabe = function (S, k) {
    const H = W.HECHOS[k]; if (!H) throw new Error('Hecho desconocido: ' + k);
    const a = H.auto && H.auto(S); if (a !== undefined) return a;
    const caja = H.batalla ? S.batalla.resp : S.hechos; return caja[k] ? caja[k].v : undefined;
  };
  W.responder = function (S, k, v) { (W.HECHOS[k].batalla ? S.batalla.resp : S.hechos)[k] = { v }; };

  W.contexto = function (S) {
    const x = { S, A: W.analizar(S), dado: null, virtual: null, reserva: null, partes: [], camino: [], soloMover: false, otraVuelta: false, excluidos: (S.accion && S.accion.movidos) || [] };
    x.q = (k) => { const v = W.sabe(S, k); if (v === undefined) throw new Pregunta(k); return v; };
    // Jugada concreta de un plan con el dado actual
    x.p = (n) => x.A.memo(`p:${n}:${x.dado === 'C' ? 'C' : ''}:${x.soloMover}:${x.partes}`, () => { const d = W.PLANES[n](x); return d && !(x.soloMover && d.ataca) ? d : null; });
    x.pagar = (t) => {
      if (x.virtual) return x.virtual.ts.includes(t) ? { ...x.virtual, t } : null;
      const busca = (c) => S.dados.findIndex((d, i) => !d.usado && d.c === c && i !== x.reserva);
      for (const c of { C: ['C'], E: ['E'], A: ['A', 'H'], M: ['M', 'H'] }[t]) { const i = busca(c); if (i >= 0) return { i }; }
      if (t === 'A' && S.serv.boca === 'juego' && !S.mensajeroUsado) { const i = busca('M'); if (i >= 0) return { i, mensajero: true }; }
      return null;
    };
    x.tiene = (t) => !!x.pagar(t);
    return x;
  };

  const anilloListo = (S) => S.anillos.s > 0 && !S.anilloUsado;
  // Dado que se sacrifica al usar un Anillo: al azar entre los que no son del tipo preferido.
  function dadoParaAnillo(x) {
    const pref = x.S.estrategia === 'C' ? ['C'] : ['A', 'M', 'H'];
    const libres = x.S.dados.map((_, i) => i).filter((i) => !x.S.dados[i].usado && i !== x.reserva);
    const no = libres.filter((i) => !pref.includes(x.S.dados[i].c)), de = no.length ? no : libres;
    return de.sort((a, b) => W.clave(x.S, 'a' + a) - W.clave(x.S, 'a' + b))[0];
  }

  function probarOrden(x, id, dado) {
    const O = W.ORDENES[id];
    if (!O) throw new Error('Orden desconocida: ' + id);
        let pago = null;
    const antes = x.dado;
    if (O.reservado) { if (x.reserva === null) return null; pago = { i: x.reserva }; }
    else if (!O.sinDado) { if (dado) x.dado = dado; pago = x.pagar(x.dado); if (!pago) { x.dado = antes; return null; } }
    const d = O.puede(x);
    if (!d) { x.dado = antes; return null; }
    return { orden: id, dado: O.sinDado ? null : x.dado, pago, datos: d,
      ataca: !!d.ataca, segundo: !x.soloMover && x.dado === 'A' && !!O.mueve && !d.ataca, desde: x.desde, ...{ texto: O.texto(x, d) } };
  }

  function recorrer(x, ref, dado) {
    const [did, entrada] = ref.split('.'), D = W.DIAGRAMAS[did];
    if (!D) throw new Error('Diagrama desconocido: ' + ref);
    const antes = x.dado;
    if (dado) x.dado = dado;
    if (did === 'ejercito') x.desde = ref;
    let id = entrada || 'ini';
    for (let paso = 0; paso < 200; paso++) {
      const n = D.nodos[id];
      if (!n) throw new Error(`Nodo desconocido: ${did}.${id}`);
      const anota = (v) => x.camino.push({ d: did, n: id, txt: n.txt, v });
      if (n.k === 'fin') { x.dado = antes; return null; }
      if (n.k === 'si') { const v = !!n.c(x); anota(v); id = v ? n.si : n.no; continue; }
      if (n.k === 'parte') { if (n.p === 'nazgul' ? x.S.nazgul > 0 : x.S.serv[n.p] === 'juego') x.partes.push(n.p); id = n.sig; continue; }
      if (n.k === 'reservar') {
        const p = x.pagar('M'); // si el dado sale de un Anillo no hay nada que guardar
        if (p && !p.mensajero && !x.virtual) x.reserva = p.i;
        anota(true); id = n.sig; continue;
      }
      if (n.k === 'orden') { const o = probarOrden(x, n.o, n.dado); if (o) return o; id = n.sig; continue; }
      if (n.k === 'mismoDado') { // el dado de Alistar/Ejército también prueba en Alistar
        const p = x.pagar('A');
        if (!x.virtual && p && x.S.dados[p.i].c === 'H') { const o = conVirtual(x, { ts: ['M'], i: p.i }, () => recorrer(x, n.a, 'M')); if (o) return o; }
        id = n.sig; continue;
      }
      if (n.k === 'ir') {
        if (!n.dado || x.pagar(n.dado)) { x.partes = []; const o = recorrer(x, n.a, n.dado); if (o) return o; }
        id = n.sig; continue;
      }
      if (n.k === 'paso') { const o = pasoFase5(x, n, anota); if (o) return o; id = n.sig; continue; }
      if (n.k === 'otraVuelta') {
        if (!x.otraVuelta && anilloListo(x.S) && W.sinUsar(x.S).length) {
          x.otraVuelta = true; anota(true);
          const o = recorrer(x, did); if (o) return o;
          return null;
        }
        id = n.sig; continue;
      }
      throw new Error('Tipo de nodo desconocido: ' + n.k);
    }
    throw new Error('El diagrama no termina: ' + ref);
  }

  const conVirtual = (x, v, f) => { x.virtual = v; x.partes = []; try { return f(); } finally { x.virtual = null; } };

  function pasoFase5(x, n, anota) {
    const S = x.S, falta = n.usa.filter((t) => !x.pagar(t));
    const negrita = () => x.otraVuelta || (typeof n.negrita === 'function' ? n.negrita(S, x) : !!n.negrita);
    const conDados = falta.length < n.usa.length;
    // Sin dado que sirva ni Anillo para conseguirlo, la condición no cambia nada: no se pregunta.
    const conAnillo = () => anilloListo(S) && dadoParaAnillo(x) !== undefined && falta.length > 0 && negrita();
    if (!conDados && !conAnillo()) return null;
    const v = !!n.c(x);
    anota(v);
    if (!v) return null;
    if (conDados) { x.partes = []; const o = recorrer(x, n.sub); if (o) return o; }
    if (!conAnillo()) return null;
    const i = dadoParaAnillo(x);
    if (i === undefined) return null; // el único dado que quedaba se reservó para un Servidor
    // Regla 46 (3.3): el dado que se crea es el del primer paso posible.
    return conVirtual(x, { ts: falta, i, anillo: true }, () => recorrer(x, n.subAnillo || n.sub));
  }

  const envolver = (x, f) => {
    try { return { ...f(), camino: x.camino }; }
    catch (e) {
      if (!(e instanceof Pregunta)) throw e;
      const H = W.HECHOS[e.k];
      return { tipo: 'pregunta', k: e.k, txt: H.txt, ayuda: H.ayuda, camino: x.camino };
    }
  };
  W.envolver = envolver;

  // Próxima pregunta u orden de la Sombra en la fase 5.
  W.decidir = function (S) {
    const x = W.contexto(S);
    return envolver(x, () => {
      if (S.accion && S.accion.segundo) {
        x.soloMover = true; x.virtual = { ts: ['A'], gratis: true };
        const o = recorrer(x, S.accion.desde || 'ejercito', 'A');
        return o ? { tipo: 'orden', ...o, segundo: false, esSegundo: true } : { tipo: 'nada' };
      }
      if (!W.sinUsar(S).length) return { tipo: 'nada' };
      const o = recorrer(x, S.estrategia === 'C' ? 'fase5C' : 'fase5M');
      return o ? { tipo: 'orden', ...o } : { tipo: 'nada' };
    });
  };

  W.confirmar = function (S, o) {
    const O = W.ORDENES[o.orden], d = o.datos, antes = S.accion;
    if (o.pago && !o.pago.gratis) {
      const X = S.dados[o.pago.i];
      if (!X || X.usado) throw new Error('Ese dado ya está usado');
      X.usado = true;
      if (o.pago.anillo) { S.anillos.s--; S.anilloUsado = true; W.anotar(S, `La Sombra usa un Anillo Élfico: cambia ${W.CARA_N[X.c]} por ${W.CARA_N[o.pago.t]}.`); X.c = o.pago.t; }
      if (o.pago.mensajero) S.mensajeroUsado = true;
    }
    W.anotar(S, `Sombra: ${o.texto.t}. ${(d.efs || []).map(W.decirEfecto).join(' ')}`.trim());
    W.aplicar(S, d.efs || []);
    O.hacer(S, d, o);
    W.azar(S); // renueva los desempates
    S.accion = o.segundo ? { segundo: true, desde: o.desde, movidos: [...((antes && antes.movidos) || []), ...d.efs.map((e) => e.a)] } : null;
    if (d.ataca) { S.accion = null; W.iniciarBatalla(S, { atacante: 'S', ...d.ataca, rondas: d.rondas, noCesa: d.noCesa, luego: 'S' }); }
    if (!S.accion && !S.batalla) W.pasarTurno(S, 'S');
  };
  W.sinSegundo = function (S) { S.accion = null; W.pasarTurno(S, 'S'); };
})(typeof window !== 'undefined' ? (window.WOTR = window.WOTR || {}) : (globalThis.WOTR = globalThis.WOTR || {}));
