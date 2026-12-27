// Jugador al azar que solo hace cosas legales, y comprobaciones del tablero después de cada paso.
const W = require('./cargar.js');
let sem = 1;
const R = () => { sem = (sem * 1103515245 + 12345) & 0x7fffffff; return sem / 0x7fffffff; };
const uno = (l) => l[Math.floor(R() * l.length)], ent = (n) => Math.floor(R() * (n + 1));
const T = W.tropa;

const TOTAL = {};
{ const S = W.nuevaPartida({ semilla: 1 }); for (const n in W.NACIONES) TOTAL[n] = cuenta(S, n); TOTAL.naz = S.ref.naz + W.contarNazgul(S); }
function tropas(S) { const l = []; for (const r in S.mapa) for (const b of ['S', 'PL']) if (S.mapa[r][b]) l.push([r, b, S.mapa[r][b], false]); for (const r in S.sitio) l.push([r, S.sitio[r].b, S.sitio[r].t, true]); return l; }
function cuenta(S, n) { const t = [S.ref[n].reg + S.muertos[n].reg, S.ref[n].eli + S.muertos[n].eli, S.ref[n].lid + S.muertos[n].lid]; for (const [, , q] of tropas(S)) { if (q.u[n]) { t[0] += q.u[n][0]; t[1] += q.u[n][1]; } t[2] += q.l[n] || 0; } return t.join(); }
function revisar(S, donde) {
  const mal = (m) => { throw new Error(`${donde}: ${m}`); };
  for (const n in W.NACIONES) { if (cuenta(S, n) !== TOTAL[n]) mal(`figuras de ${n}: ${cuenta(S, n)} en vez de ${TOTAL[n]}`); for (const k of ['reg', 'eli', 'lid']) if (S.ref[n][k] < 0 || S.muertos[n][k] < 0) mal(`negativo ${n} ${k}`); }
  if (S.ref.naz + W.contarNazgul(S) !== TOTAL.naz || S.ref.naz < 0) mal('Nazgûl');
  const pj = {};
  for (const [r, b, t, enc] of tropas(S)) {
    if (W.nU(t) > (enc ? 5 : 10) && !S.batalla) mal(`${W.nU(t)} unidades en ${r}`);
    for (const n in t.u) { if (W.NACIONES[n].bando !== b) mal('bando'); if (t.u[n][0] < 0 || t.u[n][1] < 0) mal('unidades negativas'); }
    if (!S.batalla && W.nLid(t) && !W.nU(t)) mal(`Líder solo en ${r}`);
    for (const p of t.pj) { if (pj[p]) mal(`${p} repetido`); pj[p] = r; if (W.PERSONAJES[p].bando !== b) mal('personaje del otro bando'); }
    if (enc && !W.hayUnidades(S, r, W.otroBando(b)) && !S.batalla) mal(`asedio sin sitiador en ${r}`);
    if (enc && W.controla(S, r) !== b) mal(`encerrado sin control ${r}`);
  }
  for (const r in S.mapa) if (W.hayUnidades(S, r, 'S') && W.hayUnidades(S, r, 'PL')) mal(`dos ejércitos en ${r}`);
  for (const s in S.serv) if ((S.serv[s] === 'juego') !== !!pj[s]) mal(`${s}: ${S.serv[s]} y está en ${pj[s]}`);
  if (pj.saruman && pj.saruman !== 'orthanc') mal('Saruman fuera de Orthanc');
  for (const p of S.com.companeros) if (pj[p]) mal(`${p} en la Comunidad y en el mapa`);
  if (S.nazgul !== W.contarNazgul(S)) mal('total de Nazgûl');
}
// La orden de la Sombra tiene que ser legal antes de aplicarse.
function revisarOrden(S, p) {
  const mal = (m) => { throw new Error(`Orden ilegal «${p.texto.t}»: ${m}`); }, d = p.datos, O = W.ORDENES[p.orden];
  W.probar(S, (Q) => {
    for (const e of d.efs || []) {
      if (e.m === 'mover') {
        const t = W.tropaEn(Q, e.de, 'S'); if (!t) mal('no hay tropa en ' + e.de);
        if (W.nU(e.t) && !O.esCarta) { const no = W.motivoNoMueve(Q, 'S', e.de, e.a, e.t); if (no) mal(`${e.de}→${e.a}: ${no}`); if (p.dado === 'C' && !W.llevaLider(Q, e.t, 'S')) mal('dado de Personaje sin Líder'); }
        if (W.nU(e.t) && W.hayUnidades(Q, e.a, 'PL')) mal('entra donde hay un ejército enemigo');
        if (!W.nU(e.t)) { if (e.t.naz || e.t.pj.includes('brujo')) { if (W.controla(Q, e.a) === 'PL' && W.esBaluarte(e.a) && !W.sitiados(Q, e.a, 'PL')) mal('Nazgûl en un Baluarte de los Pueblos Libres'); } if (e.t.pj.includes('boca') && W.DIST[e.de][e.a] > 3) mal('Boca de Sauron va a más de 3'); if (e.t.pj.includes('saruman')) mal('Saruman se mueve'); }
      }
      if (e.m === 'poner' && !O.esCarta) for (const n of W.nacionesDe(e.t)) { const A = W.asentamiento(e.r); if (!W.enGuerra(Q, n) || !A || A.nac !== n || W.controla(Q, e.r) !== 'S' || Q.sitio[e.r]) mal(`recluta en ${e.r}`); }
      W.aplicar(Q, [e]);
    }
    if (d.ataca) { const a = d.ataca; for (const n of W.nacionesDe(a.t)) if (!W.enGuerra(Q, n)) mal('ataca sin estar En Guerra'); if (!a.asedio && !a.salida && p.orden !== 'cartaPreferida' && !O.esCarta && !W.VECINAS[a.de].includes(a.a)) mal('ataca a una región no vecina'); if (p.dado === 'C' && !O.esCarta && !W.llevaLider(Q, a.t, 'S')) mal('ataca con Personaje sin Líder'); }
  });
}
const parte = (S, t, todo) => { t = W.copia(t); if (!todo && R() < 0.4) { for (const n in t.u) { t.u[n] = [ent(t.u[n][0]), ent(t.u[n][1])]; if (!t.u[n][0] && !t.u[n][1]) delete t.u[n]; } if (!W.nU(t)) return null; } return t; };

function comunidad(S) { // fase de la Comunidad
  const C = S.com; if (W.enMordor(S)) return;
  if (['morannon', 'minasmorgul'].includes(C.lugar) && !C.avance) { W.entrarEnMordor(S); return; }
  if (!C.oculta) return;
  const llega = Object.keys(W.VECINAS).filter((r) => W.DIST[C.lugar][r] <= C.avance);
  if (C.avance && ['morannon', 'minasmorgul'].some((r) => llega.includes(r))) { W.declarar(S, ['morannon', 'minasmorgul'].find((r) => llega.includes(r))); W.entrarEnMordor(S); return; }
  if (C.avance && R() < 0.3) W.declarar(S, llega.sort((a, b) => Math.min(...['morannon', 'minasmorgul'].map((m) => W.DIST[a][m])) - Math.min(...['morannon', 'minasmorgul'].map((m) => W.DIST[b][m])))[ent(Math.min(2, llega.length - 1))]);
}
function resultado(S, desc) {
  const f = { corr: R() < 0.5 ? ent(2) : 0, eliminados: [], separados: [], desc: false }, C = S.com;
  if (f.corr && C.companeros.length && R() < 0.4) { f.eliminados = [uno(C.companeros)]; f.corr = 0; }
  if (desc || (C.oculta && R() < 0.25)) { f.desc = true; if (!W.enMordor(S)) f.lugar = uno(W.destinosCom(S).map((q) => q.r)); if (!W.enMordor(S) && !f.lugar) f.desc = false; }
  W.resultadoComunidad(S, f);
}
function intentar(S, op) { // todas las acciones posibles, al azar, hasta que una sea legal
  const cara = S.pl.dados, i = cara ? uno(cara.map((d, k) => k).filter((k) => !cara[k].usado)) : null, puede = (t) => !cara || W.VALE_PL[t].includes(cara[i].c);
  const ej = W.ejercitos(S, 'PL'), tipos = ['moverCom', 'moverCom', 'moverCom', 'ocultar', 'ejercito', 'ejercito', 'atacar', 'atacar', 'alistar', 'alistar', 'politica', 'politica', 'politica', 'companeros', 'moverComp', 'personaje', 'carta', 'otra'].filter(puede);
  for (let k = 0; k < 40; k++) {
    const t = uno(tipos), o = { dado: i };
    if (t === 'ocultar' && S.com.oculta) continue; if (t === 'moverCom' && !S.com.oculta) continue;
    if (t === 'politica') o.nacion = uno(W.LIBRES);
    if (t === 'ejercito' || t === 'atacar') {
      if (!ej.length) continue; o.de = uno(ej); if (W.sitiados(S, o.de, 'PL')) continue; o.a = uno(W.VECINAS[o.de]); o.t = parte(S, W.enCampo(S, o.de, 'PL'), t === 'ejercito' && R() < 0.5); if (!o.t) continue;
      if (t === 'atacar') { o.t = W.enGuerraDe(S, o.t); if (!W.nU(o.t)) continue; if (W.sitiados(S, o.de, 'S')) { o.a = o.de; o.asedio = true; } else if (!W.hayUnidades(S, o.a, 'S')) { const s = Object.keys(S.sitio).filter((r) => S.sitio[r].b === 'PL'); if (!s.length) continue; o.de = o.a = uno(s); o.t = W.enGuerraDe(S, S.sitio[o.de].t); o.salida = true; if (!W.nU(o.t)) continue; } }
      if (!W.nU(o.t)) continue;
    }
    if (t === 'alistar') { o.r = uno([...Object.keys(W.ASENTAMIENTOS), ...Object.keys(W.VILLAS)]); o.n = W.asentamiento(o.r).nac; if (W.NACIONES[o.n].bando === 'S') continue; o.k = uno(['reg', 'eli', 'lid']); }
    if (t === 'companeros') { if (!S.com.companeros.length || W.enMordor(S)) continue; o.ids = [uno(S.com.companeros)]; o.a = uno(W.destinosComp(S, S.com.lugar, S.com.avance + W.nivelGrupo(o.ids))); if (!o.a) continue; }
    if (t === 'moverComp') { const l = Object.keys(S.mapa).filter((r) => S.mapa[r].PL && S.mapa[r].PL.pj.length); if (!l.length) continue; o.de = uno(l); o.ids = [uno(S.mapa[o.de].PL.pj)]; o.a = uno(W.destinosComp(S, o.de, W.nivelGrupo(o.ids))); if (!o.a) continue; }
    if (t === 'personaje') { o.id = uno(['aragorn', 'gandalfB']); o.r = uno(W.entradas(S, o.id)); if (!o.r) continue; }
    const antes = JSON.stringify(S);
    try { W.accionPL(S, t, o); return t; } catch (e) { if (JSON.stringify(S) !== antes) throw new Error(`«${t}» falló dejando cambios: ${e.message}\n${e.stack}`); }
  }
  W.accionPL(S, 'otra', { dado: i }); return 'otra';
}
function seguir(S) {
  const A = S.accionPL;
  if (A.tipo === 'caza') return resultado(S);
  if (A.tipo === 'ejercito' && R() < 0.6) for (let k = 0; k < 10; k++) { const de = uno(W.ejercitos(S, 'PL')); if (!de) break; try { W.seguirAccionPL(S, { de, a: uno(W.VECINAS[de]), t: W.copia(W.enCampo(S, de, 'PL')) }); return; } catch { /* no era legal */ } }
  if (A.tipo === 'libre' && R() < 0.3) { const n = uno(W.LIBRES), l = W.ejercitos(S, 'PL'); try { if (l.length) W.editar(S, 'PL', uno(l), 'reg', 1, n); } catch { /* sin figuras */ } }
  W.finAccionPL(S);
}
function pide(S) {
  const P = S.pide;
  if (P.tipo === 'comunidad') return P.caza && !S.caza ? W.resultadoComunidad(S, {}) : resultado(S, P.desc);
  for (const q of P.una ? [uno(P.donde)] : P.donde) { const t = W.tropaEn(S, q.r, 'PL'); if (!t || !W.nU(t)) continue; const ops = W.opcionesBajas(S, t, P.una ? 1 : ent(q.max), q.solo); if (ops.length) W.bajasEn(S, q.r, uno(ops)); }
  S.pide = null;
}
const BAT = {};
function batalla(S, p) {
  BAT[p.accion] = (BAT[p.accion] || 0) + 1;
  if (p.accion === 'tirar') { const g = (q) => { let h = 0, f = 0; for (let i = 0; i < q.dados; i++) (W.d6({ semilla: sem = (sem + 7919) & 0x7fffffff }) >= q.con ? h++ : f++); for (let i = 0; i < Math.min(f, q.rep); i++) if (1 + ent(5) >= q.conRep) h++; return h; }; for (const q of [p.nums.s, p.nums.l]) if (q.dados < 1 || q.dados > 5 || q.rep < 0 || q.rep > 5 || q.con < 2 || q.con > 6) throw new Error('números de tirada: ' + JSON.stringify(p.nums)); return W.batallaTirada(S, p, { impS: g(p.nums.s), impL: g(p.nums.l) }); }
  if (p.accion === 'bajas') { if (!p.ops.length) throw new Error('sin opciones de bajas'); return W.batallaBajas(S, uno(p.ops)); }
  const r = { carta: R() < 0.4, sigue: p.puede && R() < 0.5, t: p.t && R() < 0.8 ? p.t : null };
  if (p.respuestas) { r.respuesta = uno(p.respuestas); if (r.respuesta === 'retirada') r.region = uno(p.retiradas); }
  return W.confirmarBatalla(S, p, r);
}
// Tablero de mitad de partida: Naciones En Guerra, tropas repartidas, Servidores, Anillos y pocos refuerzos.
function mezclar(S) {
  for (const n in W.NACIONES) if (R() < 0.8) { S.nac[n].activa = true; S.nac[n].paso = R() < 0.8 ? 0 : 1; }
  for (let i = 0; i < 60; i++) { const b = R() < 0.6 ? 'PL' : 'S', l = W.ejercitos(S, b).filter((r) => !W.sitiados(S, r, b)); if (!l.length) continue; const de = uno(l), a = uno(W.VECINAS[de]), t = parte(S, W.enCampo(S, de, b), R() < 0.5); if (t && !W.motivoNoMueve(S, b, de, a, t)) W.mover(S, b, de, a, t); }
  for (let i = 0; i < 25; i++) { const n = uno(W.LIBRES), l = W.ejercitos(S, 'PL'); if (l.length) W.reclutar(S, 'PL', uno(l), T({ u: { [n]: [ent(2), ent(1)] } })); }
  for (const s of ['saruman', 'brujo', 'boca']) if (R() < 0.6 && (s !== 'saruman' || W.controla(S, 'orthanc') === 'S')) W.entraServidor(S, s, s === 'saruman' ? 'orthanc' : uno(W.ejercitos(S, 'S')));
  if (R() < 0.5) for (const n of W.OSCURAS) { const k = uno(['reg', 'eli']); S.muertos[n][k] += S.ref[n][k]; S.ref[n][k] = 0; if (R() < 0.5) { S.muertos[n].reg += S.ref[n].reg; S.ref[n].reg = 0; } }
  S.anillos = { pl: ent(2), s: ent(2) };
  for (const p of [...S.com.companeros]) if (R() < 0.4) { W.quitarCompanero(S, p); W.ponerPersonajes(S, [p], uno(R() < 0.4 ? ['minastirith', 'dolamroth', 'pelargir'] : Object.keys(W.VECINAS).filter((r) => W.puedePasar(S, r, 'PL')))); }
  S.com.lugar = uno(Object.keys(W.VECINAS)); S.com.avance = ent(6); S.com.corrupcion = ent(6); if (R() < 0.2) { S.com.lugar = 'morannon'; W.entrarEnMordor(S); }
  W.normalizar(S);
}
// Juega una partida. dados: cargar también los dados propios.
exports.partida = function (semilla, { dados = false, turnos = 30, cuenta = {}, mezcla = false } = {}) {
  sem = semilla * 7919 + 13; const S = W.nuevaPartida({ semilla }); let pasos = 0; const c = cuenta; if (mezcla) { mezclar(S); revisar(S, 'mezcla'); }
  const suma = (k, n = 1) => (c[k] = (c[k] || 0) + n); let p;
  try {
    while (!S.ganador && S.turno <= turnos) {
      if (++pasos > 3000) throw new Error('no termina');
      p = W.pendiente(S); suma('t:' + p.tipo);
      if (p.tipo === 'inicio') { W.iniciarTurno(S); comunidad(S); } else if (p.tipo === 'caza') { W.tirar(S, p.n); if (dados && R() < 0.8) W.cargarDadosPL(S, Array.from({ length: S.pl.quedan }, () => uno('CCEMHW'.split('')))); } else if (p.tipo === 'pregunta') { suma('preg:' + p.k); W.responder(S, p.k, R() < 0.3); } else if (p.tipo === 'orden') {
        suma('o:' + p.orden); if (p.datos.carta) suma('c:' + p.datos.carta); if (!p.texto.t || p.texto.p.some((q) => /undefined|NaN|\[object/.test(q)) || /undefined/.test(p.texto.t)) throw new Error('texto roto: ' + JSON.stringify(p.texto));
        revisarOrden(S, p); W.confirmar(S, p);
      } else if (p.tipo === 'batalla') { if (p.texto.p.some((q) => /undefined|NaN/.test(q))) throw new Error('texto roto: ' + JSON.stringify(p.texto)); batalla(S, p); } else if (p.tipo === 'pide') pide(S); else if (p.tipo === 'sigueAccion') seguir(S); else if (p.tipo === 'finTurno') W.finTurno(S); else if (p.tipo === 'nada') W.sinSegundo(S); else if (p.tipo === 'jugador') { if (S.anillos.pl && !S.pl.anilloUsado && S.pl.quedan && R() < 0.1) W.anilloPL(S, S.pl.dados ? S.pl.dados.findIndex((d) => !d.usado) : 0, uno(['C', 'E', 'M', 'H'])); if (S.pl.quedan < W.sinUsar(S).length && R() < 0.3) W.accionPL(S, 'pasar'); else suma('pl:' + intentar(S)); } else throw new Error('pendiente desconocido: ' + p.tipo);
      revisar(S, `${p.tipo} ${p.orden || p.accion || ''}`);
    }
  } catch (e) { e.message = `Partida ${semilla}, turno ${S.turno}: ${e.message}`; e.S = S; e.p = p; throw e; }
  return { S, c, pasos };
};
exports.BAT = BAT; exports.W = W;
