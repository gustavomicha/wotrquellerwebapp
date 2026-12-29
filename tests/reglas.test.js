const test = require('node:test'), eq = require('node:assert').strictEqual, ok = require('node:assert').ok, tira = require('node:assert').throws;
const W = require('./cargar.js'), T = W.tropa;
const nueva = (f) => { const S = W.nuevaPartida({ semilla: 7 }); S.turno = 2; S.fase = 'accion'; S.turnoDe = 'S'; S.pl.quedan = 3; S.pl.voluntad = 0; S.caza = 1; S.mano = []; S.estrategia = 'M'; if (f) f(S); W.normalizar(S); return S; };
const guerra = (S, ...l) => { for (const n of l.length ? l : Object.keys(W.NACIONES)) S.nac[n] = { paso: 0, activa: true }; };
const vaciar = (S, ...rs) => { for (const r of rs) delete S.mapa[r]; };
const poner = (S, r, b, t) => { S.mapa[r] = { ...(S.mapa[r] || {}), [b]: T(t) }; };
const ctx = (S, dado = 'A') => ({ ...W.contexto(S), dado });
const dados = (S, s) => { S.dados = s.split('').map((c) => ({ c, usado: false })); };

test('fronteras: simétricas y las del mapa dibujado', () => { for (const a in W.VECINAS) for (const b of W.VECINAS[a]) ok(W.VECINAS[b].includes(a), `${a}-${b}`); eq(Object.keys(W.VECINAS).length, 105); });
test('guarniciones iniciales de la hoja de ayuda', () => { const S = W.nuevaPartida({ semilla: 1 }); for (const [r, v] of Object.entries({ rivendel: 10, lorien: 13, bosque: 9, puertos: 9, erebor: 13, helm: 3, minastirith: 15, dolamroth: 9 })) eq(W.valorDefensa(S, r, 'PL'), v, r); eq(W.valorEn(S, 'dolguldur'), 13); eq(W.valorEn(S, 'orthanc'), 11); });
test('al empezar no hay amenazas ni objetivos expuestos', () => { const A = W.analizar(W.nuevaPartida({ semilla: 1 })); eq(A.amenazas().length, 0); eq(A.expuestos().length, 0); });
test('objetivos iniciales', () => { const A = W.analizar(W.nuevaPartida({ semilla: 1 })); for (const [r, k] of Object.entries({ baraddur: 'minastirith', orthanc: 'helm', tbnorte: 'rivendel', moria: 'lorien', dolguldur: 'bosque', rhunsur: 'erebor' })) eq(A.objetivoDe(r).objetivo, k, r); });
test('Dol Guldur es móvil y Moria no', () => { const A = W.analizar(nueva((S) => guerra(S))); ok(A.movil('dolguldur')); ok(!A.movil('moria')); });
test('la app ve sola una amenaza y la ataca', () => { const S = nueva((q) => { guerra(q); poner(q, 'acebeda', 'PL', { u: { elfos: [0, 3] } }); }); const am = W.analizar(S).amenazas(); eq(am[0].causa, 'acebeda'); eq(am[0].bal, 'moria'); dados(S, 'A'); const p = W.pendiente(S); ok(['atacarAmenaza', 'formarMovil', 'reforzar', 'haciaAmenaza'].includes(p.orden), p.orden); });
test('un objetivo vacío queda expuesto y la Sombra va', () => { const S = nueva((q) => { guerra(q); vaciar(q, 'helm', 'vadosisen'); }); ok(W.analizar(S).expuestos().some((e) => e.objetivo === 'helm')); dados(S, 'A'); const p = W.pendiente(S); eq(p.orden, 'haciaExpuesto'); W.confirmar(S, p); });
test('sin estar En Guerra no entra en otra Nación ni ataca', () => { const S = nueva(); ok(/En Guerra/.test(W.motivoNoMueve(S, 'S', 'orthanc', 'quebradarohan', T({ u: { sauron: [1, 0] } })) || W.motivoNoMueve(S, 'PL', 'valle', 'bosque', T({ u: { norte: [1, 0] } })))); tira(() => W.iniciarBatalla(S, { atacante: 'PL', de: 'valle', a: 'dolguldur', t: T({ u: { norte: [1, 0] } }) }), /En Guerra/); });
test('entrar en un Asentamiento vacío lo conquista y mueve la Política', () => { const S = nueva((q) => { guerra(q, 'isengard'); vaciar(q, 'vadosisen', 'helm'); }); W.mover(S, 'S', 'orthanc', 'vadosisen', T({ u: { isengard: [2, 0] } })); eq(S.nac.rohan.activa, true); W.mover(S, 'S', 'vadosisen', 'helm', T({ u: { isengard: [2, 0] } })); eq(W.pv(S, 'S'), 2); });
test('Lengua de Serpiente: cruzar la frontera no activa Rohan, atacarlo sí', () => { const S = nueva((q) => { guerra(q, 'isengard'); q.mesa = ['P00']; vaciar(q, 'vadosisen'); }); W.mover(S, 'S', 'orthanc', 'vadosisen', T({ u: { isengard: [2, 0] } })); eq(S.nac.rohan.activa, false); W.nacionAtacada(S, 'rohan'); eq(S.nac.rohan.activa, true); ok(!S.mesa.includes('P00')); });
test('Nazgûl: con dados en la Búsqueda uno va con la Comunidad', () => { const S = nueva((q) => { q.com.lugar = 'acebeda'; q.com.avance = 2; }); const e = W.moverNazgul(S); ok(e.some((f) => f.a === 'acebeda')); });
test('el Rey Brujo entra en Dol Guldur si ahí conviene', () => { const S = nueva((q) => { guerra(q, 'sauron', 'elfos'); }); eq(W.lugarBrujo(S, W.ejercitos(S, 'S').filter((r) => W.enCampo(S, r, 'S').u.sauron)), 'dolguldur'); });

// --- Batallas ---
const batalla = (o, f) => { const S = nueva((q) => { guerra(q); if (f) f(q); }); W.iniciarBatalla(S, o(S)); return S; };
const paso = (S, r) => { const p = W.pendiente(S); if (p.accion === 'tirar') W.batallaTirada(S, p, r); else if (p.accion === 'bajas') W.batallaBajas(S, p.ops[r || 0]); else W.confirmarBatalla(S, p, r || {}); return p; };
const todo = (S, r) => W.copia(W.enCampo(S, r, 'S'));
test('atacar un Baluarte: podés encerrarte, entran 5 y empieza el asedio', () => {
  const S = batalla((q) => ({ atacante: 'S', de: 'dolguldur', a: 'viejocamino', t: todo(q, 'dolguldur') }), (q) => { poner(q, 'viejocamino', 'PL', { u: { elfos: [1, 0] } }); }); eq(W.pendiente(S).accion, 'elegi');
  const Z = batalla((q) => ({ atacante: 'S', de: 'parth', a: 'lorien', t: todo(q, 'parth'), luego: 'S' }), (q) => { poner(q, 'parth', 'S', { u: { sauron: [9, 1] } }); poner(q, 'lorien', 'PL', { u: { elfos: [4, 3] } }); vaciar(q, 'dolguldur', 'moria'); q.ref.elfos.reg -= 0; });
  const antes = Z.ref.elfos.reg; eq(paso(Z, { respuesta: 'encierro' }).accion, 'respuesta'); eq(W.nU(W.sitiados(Z, 'lorien', 'PL')), 5); eq(Z.ref.elfos.reg, antes + 2); eq(paso(Z).accion, 'avanza'); ok(!Z.batalla); ok(W.hayUnidades(Z, 'lorien', 'S')); eq(Z.sitio.lorien.b, 'PL');
});
test('números de la tirada: 6 en asedio y en la primera ronda contra una Ciudad', () => {
  const S = batalla((q) => ({ atacante: 'S', de: 'moria', a: 'pelargir', t: todo(q, 'moria') })); paso(S, {}); let p = W.pendiente(S); eq(p.nums.s.con, 6); eq(p.nums.l.con, 5);
  const Q = batalla((q) => ({ atacante: 'S', de: 'helm', a: 'helm', asedio: true, t: todo(q, 'helm') }), (q) => { q.sitio.helm = { b: 'PL', t: q.mapa.helm.PL }; q.mapa.helm = { S: T({ u: { isengard: [4, 2] }, naz: 2 }) }; }); paso(Q, {}); p = W.pendiente(Q); eq(p.nums.s.con, 6); eq(p.nums.s.dados, 5); eq(p.nums.s.rep, 2);
});
test('bajas de la Sombra: conserva el mayor valor', () => { const S = nueva(); const q = W.mejorBaja(S, T({ u: { sauron: [6, 1] } }), 1); eq(q.t.u.sauron[0], 5); eq(q.t.u.sauron[1], 1); });
test('opciones de bajas: una Élite se reduce solo si hay Regulares', () => { const S = nueva(); eq(W.opcionesBajas(S, T({ u: { elfos: [0, 2] } }), 1).length, 1); S.ref.elfos.reg = 0; S.muertos.elfos.reg = 0; eq(W.nU(W.opcionesBajas(S, T({ u: { elfos: [0, 2] } }), 1)[0].t), 1); });
test('si muere todo el ejército caen también Líderes y Nazgûl', () => { const S = batalla((q) => ({ atacante: 'S', de: 'dagorlad', a: 'osgiliath', t: todo(q, 'dagorlad') }), (q) => { poner(q, 'dagorlad', 'S', { u: { sauron: [1, 0] }, naz: 1 }); q.ref.naz--; }); const n = S.ref.naz; paso(S, {}); paso(S, { impS: 0, impL: 3 }); eq(S.ref.naz, n + 1); });
test('la Sombra se encierra si vale menos y tiene menos de 8', () => { const S = batalla((q) => ({ atacante: 'PL', de: 'acebeda', a: 'moria', t: q.mapa.acebeda.PL, luego: 'PL' }), (q) => poner(q, 'acebeda', 'PL', { u: { elfos: [0, 5] } })); eq(paso(S).accion, 'encerrarse'); eq(paso(S, { t: S.mapa.acebeda.PL }).accion, 'avancePL'); eq(S.sitio.moria.b, 'S'); });
test('atacar activa y avanza a la Nación atacada', () => { const S = nueva((q) => { guerra(q, 'sauron'); }); const p = S.nac.gondor.paso; W.iniciarBatalla(S, { atacante: 'S', de: 'minasmorgul', a: 'osgiliath', t: todo(S, 'minasmorgul') }); eq(S.nac.gondor.activa, true); eq(S.nac.gondor.paso, p - 1); });

// --- Comunidad ---
test('Descubierta: no aparece en un Baluarte tuyo y avisa si toca Moria', () => { const S = nueva((q) => { q.com.lugar = 'acebeda'; q.com.avance = 3; }); const d = W.destinosCom(S); ok(!d.some((q) => q.r === 'lorien' || q.r === 'rivendel')); ok(d.find((q) => q.r === 'vallesombrio').loseta); ok(!d.find((q) => q.r === 'pasoalto').loseta); });
test('las repeticiones de la Búsqueda miran la región de la figura', () => { const S = nueva((q) => { q.com.lugar = 'moria'; q.pl.enCaza = 2; q.mapa.moria.S.naz = 1; q.ref.naz--; }); const D = W.datosCaza(S); eq(D.rep.length, 3); eq(D.con, 5); });
test('separar Compañeros: Avance más el Nivel más alto', () => { const S = nueva((q) => { q.com.lugar = 'acebeda'; q.com.avance = 1; }); ok(W.destinosComp(S, 'acebeda', 1 + W.nivelGrupo(['trancos', 'merry'])).includes('edoras') === (W.DIST.acebeda.edoras <= 4)); eq(W.nivelGrupo(['trancos', 'merry']), 3); tira(() => W.separar(S, ['merry'], 'minastirith')); });
test('Compañero en una Ciudad o Baluarte activa a su Nación', () => { const S = nueva((q) => { q.com.avance = 5; q.com.lugar = 'osgiliath'; }); W.separar(S, ['legolas'], 'minastirith'); eq(S.nac.gondor.activa, false); W.separar(S, ['boromir'], 'minastirith'); eq(S.nac.gondor.activa, true); });
test('Aragorn reemplaza a Trancos y suma un dado', () => { const S = nueva((q) => { q.com.avance = 5; q.com.lugar = 'osgiliath'; }); W.separar(S, ['trancos'], 'minastirith'); S.turnoDe = 'PL'; const n = W.reservaPL(S); W.accionPL(S, 'personaje', { id: 'aragorn', r: 'minastirith' }); eq(W.donde(S, 'aragorn'), 'minastirith'); eq(W.donde(S, 'trancos'), null); eq(W.reservaPL(S), n + 1); });

// --- Tus acciones ---
test('una acción ilegal no gasta el dado', () => { const S = nueva((q) => { q.turnoDe = 'PL'; }); const n = S.pl.quedan; tira(() => W.accionPL(S, 'alistar', { r: 'minastirith', n: 'gondor', k: 'reg' }), /En Guerra/); eq(S.pl.quedan, n); });
test('dos movimientos con un dado, de ejércitos distintos', () => { const S = nueva((q) => { q.turnoDe = 'PL'; guerra(q); }); W.accionPL(S, 'ejercito', { de: 'valle', a: 'erebor', t: W.copia(S.mapa.valle.PL) }); tira(() => W.seguirAccionPL(S, { de: 'erebor', a: 'valle', t: T({ u: { enanos: [1, 0] } }) }), /ya se movió/); W.seguirAccionPL(S, { de: 'bree', a: 'gamos', t: W.copia(S.mapa.bree.PL) }); eq(S.accionPL, null); });

// --- Cartas que dependen de situaciones poco comunes ---
const carta = (S, id, dado = 'E') => W.jugable(ctx(S, dado), id);
test('Los Combatientes Uruk-hai: asalto de tres rondas', () => { const S = nueva((q) => { guerra(q); q.serv.saruman = 'juego'; q.mapa.orthanc.S.pj = ['saruman']; q.sitio.helm = { b: 'PL', t: q.mapa.helm.PL }; q.mapa.helm = { S: T({ u: { isengard: [4, 2] } }) }; }); const d = carta(S, 'E04'); ok(d.ataca.asedio); eq(d.rondas, 3); });
test('Grond necesita al Rey Brujo en el asedio', () => { const S = nueva((q) => { guerra(q); q.sitio.helm = { b: 'PL', t: q.mapa.helm.PL }; q.mapa.helm = { S: T({ u: { isengard: [4, 2] } }) }; q.serv.brujo = 'juego'; q.mapa.dolguldur.S.pj = ['brujo']; }); eq(carta(S, 'P01'), null); S.mapa.dolguldur.S.pj = []; S.mapa.helm.S.pj = ['brujo']; ok(carta(S, 'P01').ataca); });
test('El Rey es Descubierto: refuerza Minas Morgul', () => { const S = nueva((q) => { q.pl.aragorn = true; q.mapa.minastirith.PL.pj = ['aragorn']; }); const d = carta(S, 'E21'); ok(d.efs.every((e) => e.r === 'minasmorgul')); W.aplicar(S, d.efs); eq(W.nU(S.mapa.minasmorgul.S), 10); });
test('Corsarios de Umbar desembarcan en la costa de Gondor', () => { const S = nueva((q) => { guerra(q); poner(q, 'umbar', 'S', { u: { sureste: [6, 2] } }); }); const d = carta(S, 'E01'); ok(['anfalas', 'dolamroth', 'lamedon', 'pelargir'].includes((d.ataca || d.efs[0]).a)); });
test('todas las cartas tienen texto o efecto y datos de combate', () => { eq(Object.keys(W.CARTAS).length, 48); for (const id in W.CARTAS) { const c = W.CARTAS[id]; ok(c.n && c.num && c.combate.n && (c.texto || c.cond), id); } });
test('ninguna pregunta sobre el tablero: solo la Voluntad del Oeste', () => { eq(Object.keys(W.HECHOS).join(), 'voluntad'); const f = require('fs').readFileSync(__dirname + '/../js/diagramas.js', 'utf8'); eq([...new Set([...f.matchAll(/x\.q\('(\w+)'/g)].map((m) => m[1]))].join(), 'voluntad'); });
test('todas las órdenes de los diagramas existen', () => { for (const d in W.DIAGRAMAS) for (const n of Object.values(W.DIAGRAMAS[d].nodos)) if (n.k === 'orden') ok(W.ORDENES[n.o], n.o); });

// --- Órdenes que casi no aparecen en las simulaciones ---
// Deja a la Sombra sin nada en sus Asentamientos: un solo ejército en campo abierto.
const pelada = (f) => nueva((S) => { guerra(S); for (const r in S.mapa) { delete S.mapa[r].S; if (!W.esBaluarte(r)) delete S.mapa[r]; } S.serv = { saruman: 'muerto', brujo: 'muerto', boca: 'muerto' }; S.pl.quedan = 1; poner(S, 'dagorlad', 'S', { u: { sauron: [2, 0] } }); f(S); });
const orden = (S, o) => { const p = W.pendiente(S); eq(p.orden, o); ok(p.texto.t && !/undefined|NaN|null/.test(JSON.stringify(p.texto)), JSON.stringify(p.texto)); W.confirmar(S, p); };
test('sin ejércitos en los Asentamientos recluta un Nazgûl y, con seis, una Élite', () => {
  const A = pelada((S) => { S.nazgul = 0; S.ref.naz = 8; dados(S, 'M'); }); A.caza = 0; orden(A, 'reclutarNazgul'); eq(A.ref.naz, 6); eq(Object.keys(A.mapa).filter((r) => A.mapa[r].S && A.mapa[r].S.naz === 1).length, 2);
  const B = pelada((S) => { S.mapa.dagorlad.S.naz = 6; S.ref.naz = 2; dados(S, 'M'); }); eq(B.nazgul, 6); const e = B.ref.sauron.eli + B.ref.sureste.eli + B.ref.isengard.eli; B.caza = 0; orden(B, 'reclutarElite'); eq(B.ref.sauron.eli + B.ref.sureste.eli + B.ref.isengard.eli, e - 1);
});
test('con una Voluntad del Oeste guarda el dado de Alistar y al final entra el Servidor', () => {
  const S = nueva((q) => { guerra(q); q.pl.voluntad = 1; dados(q, 'M'); q.pl.quedan = 1; }); const p = W.pendiente(S); eq(p.orden, 'servidorReservado'); W.confirmar(S, p); ok(Object.values(S.serv).includes('juego'));
});
test('un dado de Personaje juega una carta de Personaje aunque la estrategia sea Militar', () => { const S = nueva((q) => { dados(q, 'C'); }); for (const id of Object.keys(W.CARTAS)) if (id[0] === 'P') { S.mano = [id]; const d = W.ORDENES.cartaPersonaje.puede(ctx(S, 'C')); if (d) { ok(W.ORDENES.cartaPersonaje.texto(ctx(S, 'C'), d).t); return; } } ok(false, 'ninguna carta de Personaje jugable'); });
test('descartar un dado sin uso: conserva los que prefiere su estrategia', () => { const S = nueva((q) => { dados(q, 'CA'); q.estrategia = 'M'; }); const x = ctx(S), d = W.ORDENES.descartarDado.puede(x); eq(S.dados[d.descarta].c, 'C'); ok(W.ORDENES.descartarDado.texto(x, d).t); W.ORDENES.descartarDado.hacer(S, d); eq(S.dados[0].usado, true); x.reserva = 1; const r = W.ORDENES.descartarReservado.puede(x); W.ORDENES.descartarReservado.hacer(S, r); eq(S.dados[1].usado, true); });
test('mover no modifica la tropa que recibe', () => { const S = nueva((q) => guerra(q)); const t = S.mapa.bree.PL; W.mover(S, 'PL', 'bree', 'gamos', t); ok(W.hayUnidades(S, 'gamos', 'PL')); ok(!W.hayUnidades(S, 'bree', 'PL')); });
test('una carta propia recluta aunque la Nación no esté En Guerra, solo de los refuerzos', () => {
  const S = nueva(), q = S.ref.rohan.reg, a = W.tropaEn(S, 'edoras', 'PL').u.rohan[0]; W.reclutarCarta(S, { r: 'edoras', n: 'rohan', k: 'reg' });
  eq(S.ref.rohan.reg, q - 1); eq(W.tropaEn(S, 'edoras', 'PL').u.rohan[0], a + 1);
  S.ref.rohan.eli = 0; S.muertos.rohan.eli = 2; tira(() => W.reclutarCarta(S, { r: 'edoras', n: 'rohan', k: 'eli' }), /refuerzos/); eq(S.muertos.rohan.eli, 2);
  tira(() => W.reclutarCarta(S, { r: 'orthanc', n: 'rohan', k: 'reg' }), /Sombra/);
});
test('el Guía es siempre del Nivel más alto; si empatan se elige, y sin nadie guía Gollum', () => {
  const S = nueva(); eq(W.guia(S), 'gandalf'); S.com.guia = 'trancos'; eq(W.guia(S), 'trancos'); S.com.guia = 'merry'; eq(W.guia(S), 'gandalf');
  S.com.companeros = ['boromir', 'gimli', 'merry']; eq(W.puedenGuiar(S).join(), 'boromir,gimli'); S.com.companeros = ['pippin']; eq(W.guia(S), 'pippin'); S.com.companeros = []; eq(W.guia(S), 'gollum');
});
test('los Puntos de Victoria se pueden ajustar a mano sin perder la cuenta', () => {
  const S = nueva(); W.capturar(S, 'edoras', 'S'); eq(W.pv(S, 'S'), 1); S.ajustePV = { S: 2, PL: 0 }; eq(W.pv(S, 'S'), 3); W.capturar(S, 'lorien', 'S'); eq(W.pv(S, 'S'), 5); eq(W.pv(S, 'PL'), 0);
});
test('un Compañero se puede colocar en cualquier región, desde la Comunidad, el mapa o afuera', () => {
  const S = nueva(); W.colocarCompanero(S, 'gimli', 'erebor'); ok(!S.com.companeros.includes('gimli')); eq(W.donde(S, 'gimli'), 'erebor'); ok(S.nac.enanos.activa);
  W.colocarCompanero(S, 'gimli', 'edoras'); eq(W.donde(S, 'gimli'), 'edoras'); ok(!W.tropaEn(S, 'erebor', 'PL').pj.includes('gimli')); ok(!S.nac.rohan.activa); tira(() => W.colocarCompanero(S, 'gimli', 'edoras'), /ya está/);
  W.editar(S, 'PL', 'edoras', 'gimli', -1); eq(W.donde(S, 'gimli'), null); W.colocarCompanero(S, 'gimli', 'lorien'); eq(W.donde(S, 'gimli'), 'lorien');
  S.pl.caidos = ['aragorn']; W.quitarCompanero(S, 'trancos'); ok(W.listaCompaneros(S).includes('aragorn')); tira(() => W.colocarCompanero(S, 'trancos', 'lorien'), /en juego/); W.colocarCompanero(S, 'aragorn', 'minastirith'); ok(S.pl.aragorn); W.editar(S, 'PL', 'minastirith', 'aragorn', -1); ok(!S.pl.aragorn);
  ok(!/undefined|null/.test(JSON.stringify(S.registro)));
});
