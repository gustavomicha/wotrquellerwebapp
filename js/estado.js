// Estado de la partida: marcadores, dados y todo lo que cambia fuera de las decisiones del bot.
// El estado es JSON puro: se guarda, se exporta y se deshace copiándolo.
(function (W) {
  const otro = (b) => (b === 'S' ? 'PL' : 'S');

  // --- Azar reproducible: la semilla viaja en el estado, así deshacer no cambia las tiradas ---
  W.azar = function (S) {
    S.semilla = (S.semilla + 0x6d2b79f5) | 0;
    let t = S.semilla;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  W.d6 = (S) => 1 + Math.floor(W.azar(S) * 6);
  W.mezclar = function (S, a) {
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(W.azar(S) * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  };

  W.nuevaPartida = function (op = {}) {
    const S = {
      v: 2, semilla: op.semilla ?? Math.floor(Math.random() * 2 ** 31), turno: 0, fase: 'inicio',
      estrategia: null, // 'C' Corrupción | 'M' Militar
      com: { lugar: 'rivendel', avance: 0, corrupcion: 0, oculta: true, mordor: null, companeros: Object.keys(W.COMPANEROS) },
      asent: {}, nac: {},
      serv: { saruman: 'fuera', brujo: 'fuera', boca: 'fuera' }, // fuera | juego | eliminado
      nazgul: 4,
      pl: { aragorn: false, gandalfB: false, gandalfBEntro: false, quedan: 0, dados: null, voluntad: null, enCaza: 0, anilloUsado: false },
      anillos: { pl: 3, s: 0 },
      dados: [], caza: 0, anilloUsado: false, mensajeroUsado: false, turnoDe: null, recuperados: 0,
      mazo: { P: [], E: [] }, mano: [], mesa: [], descarte: [],
      hechos: {}, accion: null, batalla: null, registro: [], ganador: null,
    };
    for (const k in W.ASENTAMIENTOS) S.asent[k] = { dueno: W.ASENTAMIENTOS[k].bando, asedio: false };
    for (const k in W.NACIONES) S.nac[k] = { paso: W.NACIONES[k].paso, activa: W.NACIONES[k].activa };
    for (const id in W.CARTAS || {}) S.mazo[W.CARTAS[id].mazo].push(id);
    W.mezclar(S, S.mazo.P); W.mezclar(S, S.mazo.E);
    S.estrategia = W.d6(S) <= 3 ? 'C' : 'M';
    W.desplegar(S);
    W.anotar(S, `Estrategia inicial: ${W.nombreEstrategia(S)}.`, true);
    return S;
  };
  W.nombreEstrategia = (S) => (S.estrategia === 'C' ? 'Corrupción' : 'Militar');
  W.anotar = (S, txt, secreto) => S.registro.push({ t: S.turno, txt, ...(secreto ? { secreto: true } : {}) });

  // --- Consultas ---
  // Puntos de Victoria: los Asentamientos conquistados, más lo que se haya sumado o restado a mano.
  W.conquistas = (S, bando) => Object.keys(S.asent).filter((k) => W.ASENTAMIENTOS[k].bando !== bando && S.asent[k].dueno === bando && W.ASENTAMIENTOS[k].pv);
  W.pv = (S, bando) => Math.max(0, W.conquistas(S, bando).reduce((s, k) => s + W.ASENTAMIENTOS[k].pv, 0) + ((S.ajustePV && S.ajustePV[bando]) || 0));
  // El Guía es siempre un Compañero del Nivel más alto que haya en la Comunidad; si empatan, elige el jugador. Sin nadie, Gollum.
  W.puedenGuiar = (S) => { const l = S.com.companeros, m = Math.max(...l.map((p) => W.PERSONAJES[p].nivel)); return l.filter((p) => W.PERSONAJES[p].nivel === m); };
  W.guia = (S) => { const l = W.puedenGuiar(S); return !l.length ? 'gollum' : l.includes(S.com.guia) ? S.com.guia : l[0]; };
  W.enGuerra = (S, n) => S.nac[n].paso === 0;
  W.enMordor = (S) => S.com.mordor !== null;
  W.enInicio = (S) => S.com.lugar === 'rivendel' && S.com.avance === 0 && !W.enMordor(S);
  // ¿La Comunidad está en la región de un Asentamiento de los Pueblos Libres sin conquistar?
  W.enAsentPL = (S) => {
    if (W.enMordor(S)) return false;
    const A = W.asentamiento(S.com.lugar);
    return !!A && A.bando === 'PL' && W.controla(S, S.com.lugar) === 'PL';
  };
  W.reservaSombra = (S) => 7 + Object.values(S.serv).filter((x) => x === 'juego').length;
  W.reservaPL = (S) => 4 + (S.pl.aragorn ? 1 : 0) + (S.pl.gandalfB ? 1 : 0);
  W.sinUsar = (S) => S.dados.filter((d) => !d.usado);

  // Lo único que se recuerda es lo que el jugador informa de la mesa (ver hechos.js).
  W.cambio = function (S, ...que) { for (const k in S.hechos) { const d = W.HECHOS[k]; if (!d || d.dep.some((x) => que.includes(x))) delete S.hechos[k]; } };

  // --- Cambios que carga el jugador o que confirma una orden ---
    W.avanzarNacion = function (S, n, pasos = 1) {
    const N = S.nac[n], min = N.activa ? 0 : 1;
    const nuevo = Math.max(Math.min(min, N.paso), N.paso - pasos);
    if (nuevo !== N.paso) { N.paso = nuevo; return true; }
    return false;
  };
  // directo: por un ataque, la Comunidad declarada o un Compañero. Con «Lengua de Serpiente» en la mesa, Rohan solo se activa así.
  W.activarNacion = function (S, n, directo) {
    if (S.nac[n].activa || (n === 'rohan' && !directo && S.mesa.includes('P00'))) return false;
    S.nac[n].activa = true; if (n === 'rohan') W.quitarDeMesa(S, 'P00'); return true;
  };
  W.retrasarNacion = function (S, n) { const N = S.nac[n]; if (N.paso < 3) { N.paso++; } };
  W.quitarDeMesa = function (S, ...ids) {
    for (const id of ids) if (S.mesa.includes(id)) { S.mesa = S.mesa.filter((c) => c !== id); S.descarte.push(id); W.anotar(S, `Se descarta «${W.CARTAS[id].n}» de la mesa.`); }
  };
  W.nacionAtacada = function (S, n) { W.activarNacion(S, n, true); if (W.avanzarNacion(S, n) && W.NACIONES[n].bando === 'PL') W.quitarDeMesa(S, 'E20'); };
  W.capturar = function (S, id, bando) {
    const D = W.asentamiento(id);
    if (W.controla(S, id) === bando) return;
    if (S.asent[id]) { S.asent[id].dueno = bando; S.asent[id].asedio = false; } else (S.villas = S.villas || {})[id] = D.bando !== bando;
    if (D.bando === otro(bando)) { // lo pierde su dueño original
      if (D.bando === 'PL') W.activarNacion(S, D.nac);
      W.avanzarNacion(S, D.nac);
    }
    W.anotar(S, `${D.n}: ahora lo controla ${bando === 'S' ? 'la Sombra' : 'los Pueblos Libres'}.`.replace('controla los', 'controlan los'));
  };
  W.corrupcion = function (S, n) {
    S.com.corrupcion = Math.max(0, S.com.corrupcion + n);
    if (S.com.corrupcion >= 12) W.terminar(S, 'S', 'los Portadores del Anillo llegaron a 12 de Corrupción');
  };
  W.descubrir = function (S, lugar) { S.com.oculta = false; if (!W.enMordor(S)) W.ubicar(S, lugar); };
  W.declarar = function (S, lugar) {
    if (!S.com.oculta) throw new Error('Una Comunidad Descubierta no se puede declarar');
    W.ubicar(S, lugar);
    const D = W.ASENTAMIENTOS[lugar];
    if (D && D.bando === 'PL' && S.asent[lugar].dueno === 'PL') {
      W.quitarDeMesa(S, 'P15', 'P18');
      W.activarNacion(S, D.nac, true); W.corrupcion(S, -1); }
  };
  W.ubicar = function (S, lugar) { S.com.lugar = lugar; S.com.avance = 0; W.cambio(S, 'comunidad'); };
  W.entrarEnMordor = function (S) {
    if (!['morannon', 'minasmorgul'].includes(S.com.lugar)) throw new Error('Para entrar en Mordor hay que estar en Morannon o Minas Morgul');
    S.com.mordor = 0; S.com.avance = 0; S.movioEnMordor = false; W.cambio(S, 'comunidad');
  };
  W.quitarCompanero = function (S, id) { S.com.companeros = S.com.companeros.filter((x) => x !== id); };
  W.terminar = function (S, bando, motivo) {
    if (S.ganador) return;
    S.ganador = { bando, motivo }; W.anotar(S, `Gana ${bando === 'S' ? 'la Sombra' : 'los Pueblos Libres'}: ${motivo}.`);
  };

  // --- Condiciones para traer Servidores (carta de Personaje de cada uno) ---
  W.puedeEntrar = function (S, id) {
    if (S.serv[id] !== 'fuera') return false;
    const libres = Object.keys(W.NACIONES).filter((n) => W.NACIONES[n].bando === 'PL');
    if (id === 'saruman') return W.enGuerra(S, 'isengard') && S.asent.orthanc.dueno === 'S';
    if (id === 'brujo') return W.enGuerra(S, 'sauron') && libres.some((n) => W.enGuerra(S, n));
    if (id === 'boca') return W.enMordor(S) || libres.every((n) => W.enGuerra(S, n));
  };
  W.entraServidor = function (S, id, region) {
    S.serv[id] = 'juego'; W.reclutar(S, 'S', region, W.tropa({ pj: [id] }));
    if (id === 'brujo') for (const n of W.LIBRES) W.activarNacion(S, n);
  };
  W.eliminarServidor = function (S, id) { const r = W.donde(S, id); if (r) { W.eliminar(S, r, 'S', W.tropa({ pj: [id] })); W.normalizar(S); W.anotar(S, `Eliminado: ${W.SERVIDORES[id]}.`); } };
})(typeof window !== 'undefined' ? (window.WOTR = window.WOTR || {}) : (globalThis.WOTR = globalThis.WOTR || {}));
