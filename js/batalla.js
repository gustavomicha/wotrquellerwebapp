// Batallas (pág. 14 de Queller). El jugador tira los dados e informa impactos; la app decide y aplica todo lo de la Sombra.
// S.batalla: { atacante, de, a, tipo: 'campo'|'asedio'|'salida', ret: retaguardia, ronda, etapa, resp, rondas, noCesa, luego }
// etapas: respuesta (¿peleás o te encerrás?) → inicio (carta y tirada) → bajas (elegís las tuyas) → despues → avancePL / avanceS
(function (W) {
  const otro = W.otroBando, N = (r) => W.region(r).n, D = W.DIST;
  const ranura = (S, B, b) => { const at = b === B.atacante, enc = at ? B.tipo === 'salida' : B.tipo === 'asedio'; return (enc ? W.sitiados(S, B.a, b) : W.enCampo(S, at ? B.de : B.a, b)) || W.tropaVacia(); };
  const combate = (S, b) => { const B = S.batalla, t = W.copia(ranura(S, B, b)); return b === B.atacante ? W.restar(t, B.ret) : t; };
  W.bandosBatalla = (S) => ({ s: combate(S, 'S'), l: combate(S, 'PL') });
  W.dadosDe = (t) => Math.min(5, W.nU(t) ? W.nU(t) + t.pj.reduce((n, p) => n + W.PERSONAJES[p].capitan, 0) : 0);
  // Valor con el que cada uno pelea en esta batalla.
  const valores = (S) => {
    const B = S.batalla, { s, l } = W.bandosBatalla(S), o = (b) => (B.atacante === b ? { salida: B.tipo === 'salida' } : { defiende: true, lugar: B.tipo === 'salida' ? 'abierto' : W.defensaEn(S, B.a, b) });
    return { s: W.valorTropa(S, s, { movil: true, ...o('S') }), l: W.valorTropa(S, l, o('PL')) };
  };
  // Regla 13: impactos que la Sombra puede aceptar sin quedar por debajo del enemigo.
  W.sacrificio = function (x, max) {
    const S = x.S, B = S.batalla, v = valores(S).l, t = W.bandosBatalla(S).s; let n = 0;
    while (n < max && n + 1 < W.golpes(t)) { const q = W.mejorBaja(S, t, n + 1); if (!q || W.valorTropa(S, q.t, { movil: true, defiende: B.atacante !== 'S', lugar: W.defensaEn(S, B.a, 'S') }) < v) break; n++; }
    return n;
  };

  // --- Bajas ---
  // Todas las formas de repartir n impactos: sacar un Regular (1), bajar una Élite a Regular (1) o sacar una Élite (2).
  W.opcionesBajas = function (S, t, n, solo) {
    if (n <= 0) return [{ t: W.copia(t), el: {}, red: {} }];
    let act = [{ t: W.copia(t), el: {}, red: {}, q: n }]; const fin = {}, vistos = new Set();
    while (act.length) {
      const sig = [];
      for (const o of act) {
        const cl = JSON.stringify([o.t.u, o.red, o.q]); if (vistos.has(cl)) continue; vistos.add(cl);
        const ns = W.nacionesDe(o.t).filter((k) => !solo || k === solo);
        if (!o.q || !ns.length) { const k = JSON.stringify([ns.map((z) => [z, o.t.u[z]]), o.red]); fin[k] = fin[k] || o; continue; }
        let hizo = false;
        for (const k of ns) {
          const [g, e] = o.t.u[k], con = (f, c) => { const p = { t: W.copia(o.t), el: W.copia(o.el), red: { ...o.red }, q: o.q - c }; p.el[k] = p.el[k] || [0, 0]; f(p); if (!p.t.u[k][0] && !p.t.u[k][1]) delete p.t.u[k]; sig.push(p); hizo = true; };
          const M = (S.muertos && S.muertos[k]) || { reg: 0 }, hay = S.ref[k].reg + (W.NACIONES[k].bando === 'PL' ? M.reg : 0) + (o.el[k] ? o.el[k][0] : 0) - (o.red[k] || 0);
          if (g) con((p) => { p.t.u[k][0]--; p.el[k][0]++; }, 1);
          if (e && hay > 0) con((p) => { p.t.u[k][1]--; p.t.u[k][0]++; p.red[k] = (p.red[k] || 0) + 1; }, 1);
          if (e && o.q >= 2) con((p) => { p.t.u[k][1]--; p.el[k][1]++; }, 2);
        }
        if (!hizo) { // queda 1 impacto y solo Élites que no se pueden reducir: se elimina una
          const k = ns[0], p = { t: W.copia(o.t), el: W.copia(o.el), red: { ...o.red }, q: 0 }; p.el[k] = p.el[k] || [0, 0]; p.t.u[k][1]--; p.el[k][1]++; if (!p.t.u[k][0] && !p.t.u[k][1]) delete p.t.u[k]; sig.push(p);
        }
      }
      act = sig;
    }
    return Object.values(fin).map(limpiar);
  };
  // Un Regular que salió de reducir una Élite y después cae es, en los hechos, una Élite eliminada.
  function limpiar(o) {
    for (const k in o.red) { const m = Math.min(o.red[k], (o.el[k] || [0])[0]); if (m && !W.nU({ u: { [k]: [o.t.u[k] ? o.t.u[k][0] : 0, 0] } })) { o.red[k] -= m; o.el[k][0] -= m; o.el[k][1] += m; } if (!o.red[k]) delete o.red[k]; }
    return o;
  }
  // La de la Sombra: mayor valor, con menos unidades, conservando Naciones.
  W.mejorBaja = (S, t, n) => W.filtrar(S, W.opcionesBajas(S, t, n), [(o) => -W.valorTropa(S, o.t), (o) => W.nU(o.t), (o) => -W.nacionesDe(o.t).length]);
  W.decirBajas = function (o) {
    const p = [], q = W.tropa({ u: Object.fromEntries(Object.entries(o.el).filter(([, v]) => v[0] + v[1] > 0)) });
    if (W.nU(q)) p.push(`Retirá ${W.decirTropa(q)}`);
    for (const k in o.red) p.push(`cambiá ${o.red[k] === 1 ? 'una Élite' : `${o.red[k]} Élites`} ${W.deNacion[k]} por ${o.red[k] === 1 ? 'un Regular' : 'Regulares'}`);
    const s = p.join(' y '); return s ? s[0].toUpperCase() + s.slice(1) : 'Sin bajas';
  };
  // Aplica un reparto a la tropa que está en la ranura c.
  function aplicar(S, b, c, o) {
    const pl = b === 'PL';
    for (const k in o.el) {
      const [g, e] = o.el[k], x = c.u[k]; x[0] -= g; x[1] -= e;
      if (pl) { S.muertos[k].reg += g; S.muertos[k].eli += e; } else { S.ref[k].reg += g; S.ref[k].eli += e; }
    }
    for (const k in o.red) {
      const m = o.red[k], x = c.u[k]; x[1] -= m; x[0] += m;
      if (pl) { const d = Math.min(m, S.muertos[k].reg); S.muertos[k].reg -= d; S.ref[k].reg -= m - d; S.muertos[k].eli += m; } else { S.ref[k].reg -= m; S.ref[k].eli += m; }
    }
    for (const k in c.u) if (!c.u[k][0] && !c.u[k][1]) delete c.u[k];
  }
  // Impactos fuera de una batalla (cartas)
  W.bajasEn = function (S, r, o) { const c = W.tropaEn(S, r, 'PL'); aplicar(S, 'PL', c, o); W.normalizar(S); W.anotar(S, `${N(r)}: ${W.decirBajas(o)}.`); };

  // --- Empezar ---
  W.iniciarBatalla = function (S, { atacante, de, a, t, asedio, salida, rondas = 1, noCesa = false, luego = null }) {
    if (S.batalla) throw new Error('Ya hay una batalla en curso');
    const B = (S.batalla = { atacante, de, a, tipo: asedio ? 'asedio' : salida ? 'salida' : 'campo', ret: W.tropaVacia(), ronda: 1, etapa: 'inicio', resp: {}, rondas, noCesa, luego });
    const c = ranura(S, B, atacante), d = otro(atacante);
    if (!W.nU(t)) throw new Error('El ataque necesita al menos una unidad');
    for (const n of W.nacionesDe(t)) if (!W.enGuerra(S, n)) throw new Error(`${W.NACIONES[n].n} no está En Guerra: no puede atacar`);
    B.ret = W.restar(W.copia(c), t);
    const def = ranura(S, B, d); if (!W.nU(def)) throw new Error('No hay tropas enemigas para atacar');
    for (const n of W.nacionesDe(def)) W.nacionAtacada(S, n);
    if (d === 'PL' && puedeEncerrarse(S, B, 'PL')) B.etapa = 'respuesta';
    W.anotar(S, `Batalla en ${N(a)}: ${W.decirTropa(t)} contra ${W.decirTropa(def)}.`);
  };
  const puedeEncerrarse = (S, B, b) => B.tipo === 'campo' && W.esBaluarte(B.a) && W.controla(S, B.a) === b && !S.sitio[B.a];
  W.regionesRetirada = (S, b, r) => (W.controla(S, r) === b && W.sitiados(S, r, b) ? [] : W.VECINAS[r].filter((v) => W.esLibre(S, v, b) && !W.sitiados(S, v, b) && W.unidadesEn(S, v, b) + W.unidadesEn(S, r, b) <= 10 && v !== (S.batalla && S.batalla.tipo === 'campo' ? S.batalla.de : null)));

  // --- Qué toca ---
  W.decidirBatalla = function (S) {
    const x = W.contexto(S), B = S.batalla;
    const r = { respuesta: () => ({ accion: 'respuesta', respuestas: ['pelea', 'encierro'], texto: { t: `La Sombra ataca ${N(B.a)}`, p: ['¿Peleás en campo abierto o te encerrás en el Baluarte? Encerrado entran hasta 5 unidades y la Sombra solo acierta con 6.'] } }),
      inicio: () => inicio(x, B), bajas: () => bajas(x, B), despues: () => despues(x, B), avancePL: () => avancePL(x, B), avanceS: () => avanceS(x, B) }[B.etapa]();
    return { tipo: 'batalla', ...r, camino: x.camino };
  };

  function elegirCombate(x, crit, filtro = () => true, defensa = false) {
    const S = x.S, C = (id) => W.CARTAS[id];
    // Defendiendo, la Iniciativa solo ordena las de Personaje; con las de Estrategia se sortea (código de la 3.3).
    const suerte = (id) => (defensa && C(id).mazo === 'P' ? W.clave(S, 'defensa') : W.clave(S, id));
    // El Balrog de Moria también se puede usar en combate desde la mesa.
    const ids = [...S.mano, ...S.mesa.filter((id) => C(id).combate.durin)].filter((id) => filtro(C(id))).sort((a, b) => {
      for (const f of crit) { const d = f(C(a)) - f(C(b)); if (d) return d; }
      return suerte(a) - suerte(b) || C(a).ini - C(b).ini || W.clave(S, a) - W.clave(S, b);
    });
    return ids.find((id) => { const k = C(id).combate; return !k.cond || k.cond(x); }) || null;
  }
  const uno = (v) => (v ? 1 : 0);

  function inicio(x, B) {
    const S = x.S, anota = (txt, v) => x.camino.push({ d: 'batalla', txt, v }), { s, l } = W.bandosBatalla(S);
    const denethor = B.a === 'minastirith' && S.mesa.includes('E08');
    if (B.atacante === 'PL') {
      if (puedeEncerrarse(S, B, 'S')) {
        const v = W.valorTropa(S, s, { movil: true }) <= W.valorTropa(S, l) && W.nU(s) < 8; anota('Vale lo mismo o menos que tu ejército y tiene menos de 8 unidades', v);
        if (v) return { accion: 'encerrarse', texto: { t: 'La Sombra se encierra en el Baluarte', p: [W.nU(s) > 5 ? `Entran 5 unidades: retirá ${W.decirTropa(sobrantes(s))}.` : 'Pasá su ejército a la casilla del Baluarte.'] } };
      } else if (B.tipo !== 'asedio' && B.ronda > 1 && W.controla(S, B.a) !== 'S' || (B.tipo !== 'asedio' && B.ronda > 1 && !W.esBaluarte(B.a))) {
        anota('Defiende fuera de un Baluarte después de la primera ronda', true);
        const r = regionRetirada(x, B); if (r) return { accion: 'retirada', r, texto: { t: `La Sombra se retira ${W.aRegion(r)}`, p: [`Mové ${W.decirTropa(sinSaruman(s))} ${W.aRegion(r)}.`] }, marca: [B.a, r] };
      }
    }
    if (!denethor && B.resp.bCartaPL === undefined) return { accion: 'elegi', texto: { t: 'Tu carta de Combate', p: ['Elegila y ponela boca abajo, o decidí no jugar ninguna. Después ves qué hace la Sombra.', ...(B.rondas > 1 && B.ronda === 1 && !l.pj.length ? ['En esta ronda no podés jugar carta: no tenés un Compañero en la batalla.'] : [])] } };
    const mia = !denethor && B.resp.bCartaPL.v;
    if (B.atacante === 'PL') return tirar(x, elegirCombate(x, [(c) => (mia && c.mazo === 'E' && c.combate.cancela ? 0 : 1), (c) => uno(c.descubierta), (c) => uno(c.caza)], () => true, true));
    const base = [(c) => uno(c.descubierta), (c) => uno(c.caza), (c) => c.ini];
    if (B.tipo === 'salida') { anota('Es una Salida', true); return tirar(x, elegirCombate(x, base, (c) => c.mazo === 'P')); }
    if (B.ronda === 1 && s.pj.includes('brujo')) { anota('Está el Rey Brujo y es la primera ronda', true); return tirar(x, elegirCombate(x, [(c) => uno(c.mazo !== 'E'), (c) => uno(!c.combate.durin), ...base])); }
    if (B.tipo === 'asedio' || S.mano.length > 4) { anota('Asedia un Baluarte, o le sobran cartas', true); return tirar(x, elegirCombate(x, [(c) => uno(!c.combate.durin), (c) => uno(c.mazo !== 'E'), ...base])); }
    anota('No hay motivo para gastar una carta', true);
    return tirar(x, null);
  }

  function tirar(x, carta) {
    const S = x.S, B = S.batalla, k = carta && W.CARTAS[carta].combate, { s, l } = W.bandosBatalla(S), p = [];
    const aj = (k && (typeof k.aj === 'function' ? k.aj(x) : k.aj)) || {};
    let s2 = s, previo = null;
    if (aj.paga) { previo = W.mejorBaja(S, s, aj.paga); s2 = previo.t; }
    if (B.a === 'minastirith' && S.mesa.includes('E08')) p.push('No podés usar carta de Combate: está en juego «La Locura de Denethor».');
    p.push(...(carta ? [`La Sombra juega «${k.n}» (de la carta «${W.CARTAS[carta].n}»).`, typeof k.texto === 'function' ? k.texto(x) : k.texto] : ['La Sombra no juega carta de Combate.']));
    if (previo) p.push(`Antes de tirar: ${W.decirBajas(previo)}.`);
    // El atacante necesita 6 en un asedio, y en la primera ronda contra una Ciudad o Fortificación.
    const dif = (b) => (b === B.atacante && (B.tipo === 'asedio' || (B.tipo === 'campo' && B.ronda === 1 && W.defensaEn(S, B.a, otro(b)) === 'fortificado')) ? 6 : 5);
    const con = (base, m) => Math.max(2, Math.min(6, base - (m || 0)));
    const lidS = Math.max(0, W.liderazgo(S, s2) - (aj.lid || 0));
    let lidL = aj.sinLider ? 0 : W.liderazgo(S, l); if (aj.callado && l.pj.length) lidL -= Math.max(...l.pj.map((q) => W.PERSONAJES[q].lid));
    const rS = aj.r || (k && k.cancela && !(B.resp.bCartaPL && B.resp.bCartaPL.v) ? 1 : 0);
    const nums = { s: { dados: W.dadosDe(s2), con: con(dif('S'), aj.c), rep: Math.min(5, lidS), conRep: con(dif('S'), rS) }, l: { dados: Math.max(1, W.dadosDe(l) - (aj.menos || 0)), con: con(dif('PL'), aj.pc), rep: Math.min(5, Math.max(0, lidL)), conRep: con(dif('PL'), aj.pr) } };
    return { accion: 'tirar', carta, nums, previo, embiste: aj.embiste || 0, max: { s: W.golpes(l), l: W.golpes(s2) }, texto: { t: `Ronda ${B.ronda}`, p, carta } };
  }

  // impS: impactos de la Sombra contra vos; impL: los tuyos contra la Sombra.
  W.batallaTirada = function (S, o, { impS, impL }) {
    const B = S.batalla; if (B.etapa !== 'inicio' || o.accion !== 'tirar') throw new Error('No es momento de tirar');
    if (o.carta) {
      S.mano = S.mano.filter((c) => c !== o.carta); S.mesa = S.mesa.filter((c) => c !== o.carta); S.descarte.push(o.carta);
      W.anotar(S, `La Sombra jugó «${W.CARTAS[o.carta].combate.n}» en combate.`);
      if (B.ronda === 1 && W.bandosBatalla(S).s.pj.includes('brujo')) { const m = W.mazoParaRobar(S, W.CARTAS[o.carta].mazo); if (m) { W.robar(S, m); W.descartarExceso(S, 'evento'); } }
    }
    B.dice = []; const c = ranura(S, B, 'S');
    if (o.previo) aplicar(S, 'S', c, o.previo);
    const t = W.bandosBatalla(S).s, n = Math.min(impL + (o.embiste || 0), W.golpes(t));
    if (n > 0) { const q = W.mejorBaja(S, t, n); aplicar(S, 'S', c, q); B.dice.push(`Bajas de la Sombra: ${W.decirBajas(q)}.`); }
    if (!W.nU(W.bandosBatalla(S).s)) caen(S, B, 'S');
    W.anotar(S, `Ronda ${B.ronda}: ${impS} ${impS === 1 ? 'impacto' : 'impactos'} de la Sombra, ${impL} ${impL === 1 ? 'tuyo' : 'tuyos'}. ${B.dice.join(' ')}`.trim());
    S.nazgul = W.contarNazgul(S);
    B.imp = impS; const l = W.bandosBatalla(S).l;
    if (impS >= W.golpes(l)) { eliminarTodo(S, B, 'PL'); B.etapa = 'despues'; } else B.etapa = impS > 0 ? 'bajas' : 'despues';
    W.azar(S);
  };
  // Si muere toda la tropa que pelea, caen también sus Líderes y Personajes.
  function caen(S, B, b) {
    const c = ranura(S, B, b), t = combate(S, b);
    if (W.esVacia(t)) return;
    W.restar(c, W.tropa({ l: t.l, naz: t.naz, pj: t.pj }));
    for (const n in t.l) S.muertos[n].lid += t.l[n];
    S.ref.naz += t.naz;
    for (const p of t.pj) { if (W.SERVIDORES[p]) { S.serv[p] = 'eliminado'; if (p === 'saruman') W.quitarDeMesa(S, 'P00', 'P04'); } if (p === 'aragorn' || p === 'gandalfB') S.pl[p] = false; W.anotar(S, `Cae ${W.PERSONAJES[p].n}.`); }
    S.batalla.dice = [...(B.dice || []), `Caen también: ${W.decirTropa(W.tropa({ l: t.l, naz: t.naz, pj: t.pj }))}.`];
  }
  function eliminarTodo(S, B, b) { const t = combate(S, b); aplicar(S, b, ranura(S, B, b), { el: W.copia(t.u), red: {} }); caen(S, B, b); }

  function bajas(x, B) {
    const l = W.bandosBatalla(x.S).l, ops = W.opcionesBajas(x.S, l, B.imp).sort((a, b) => W.valorTropa(x.S, b.t) - W.valorTropa(x.S, a.t) || W.nU(a.t) - W.nU(b.t));
    return { accion: 'bajas', ops, texto: { t: `Recibís ${B.imp} ${B.imp === 1 ? 'impacto' : 'impactos'}`, p: [...(B.dice || []), '¿Qué bajas elegís?'] } };
  }
  W.batallaBajas = function (S, op) { const B = S.batalla; if (B.etapa !== 'bajas') throw new Error('No hay bajas que elegir'); aplicar(S, 'PL', ranura(S, B, 'PL'), op); W.anotar(S, `Tus bajas: ${W.decirBajas(op)}.`); B.etapa = 'despues'; };

  function despues(x, B) {
    const S = x.S, { s, l } = W.bandosBatalla(S), nS = W.nU(s), nL = W.nU(l), previo = B.dice || [], fin = (t, p = []) => ({ accion: 'fin', texto: { t, p: [...previo, ...p] } });
    const anota = (txt, v) => x.camino.push({ d: 'batalla', txt, v });
    if (!nS && !nL) return fin('Los dos ejércitos fueron eliminados');
    if (!nS) return B.atacante === 'PL' && B.tipo === 'campo' ? avancePL(x, B) : fin(B.atacante === 'PL' ? (B.tipo === 'asedio' ? `Conquistaste ${N(B.a)}` : 'Rompiste el asedio') : 'El ejército de la Sombra fue eliminado');
    if (!nL) {
      if (B.atacante === 'PL') return fin('Tu ejército fue eliminado');
      if (B.tipo === 'asedio') return fin(`La Sombra conquista ${N(B.a)}`, ['Marcá su control.']);
      if (B.tipo === 'salida') return fin('La Salida rompió el asedio', ['El ejército vuelve a ocupar su región.']);
      return avanceS(x, B);
    }
    if (B.atacante === 'PL') return { accion: 'seguis', puede: B.tipo !== 'asedio' || W.elis(l) > 0, texto: { t: '¿Seguís atacando?', p: [...previo, ...(B.tipo === 'asedio' ? [W.elis(l) ? 'Para otra ronda contra un Baluarte tenés que cambiar una Élite por un Regular.' : 'No te quedan Élites para prolongar el asalto.'] : [])] } };
    const enc = puedeEncerrarse(S, B, 'PL'), ret = B.tipo !== 'asedio' ? W.regionesRetirada(S, 'PL', B.a) : [];
    const seguir = (t, o = {}) => ({ accion: 'sigue', retiradas: ret, ...o, texto: { t: 'La Sombra sigue atacando', p: [...previo, t] }, respuestas: B.tipo === 'asedio' ? ['pelea'] : ['pelea', ...(ret.length ? ['retirada'] : []), ...(enc ? ['encierro'] : [])] });
    const v = valores(S), M = W.enMordor(S), agr = v.s >= v.l; anota(`Si la batalla sigue, vale ${v.s} contra ${v.l}`, agr);
    if (B.ronda < B.rondas) return seguir('El asalto dura tres rondas: no hace falta reducir una Élite.');
    if (B.noCesa && B.tipo === 'campo') return seguir('No puede cesar este ataque.');
    if (B.tipo === 'asedio' && S.estrategia !== 'M' && !M) return fin('La Sombra cesa el ataque', ['El asedio continúa.']);
    if (!agr && !M) return fin('La Sombra cesa el ataque', B.tipo === 'asedio' ? ['El asedio continúa.'] : []);
    if (B.tipo === 'asedio') {
      const n = W.nacionesDe(s).filter((k) => s.u[k][1] && S.ref[k].reg > 0).sort((a, b) => s.u[b][1] - s.u[a][1])[0];
      if (!n) return fin('La Sombra cesa el ataque', ['No tiene Élites para prolongarlo. El asedio continúa.']);
      return seguir(`Cambiá una Élite ${W.deNacion[n]} por un Regular: la Sombra pelea otra ronda.`, { reduce: n });
    }
    return seguir('¿Qué hace tu ejército?');
  }

  const sinSaruman = (t) => { t = W.copia(t); t.pj = t.pj.filter((p) => p !== 'saruman'); return t; };
  const sobrantes = (t) => { const f = W.tropaVacia(); let k = W.nU(t) - 5; for (let i = 0; i < 2 && k > 0; i++) for (const n of W.nacionesDe(t)) { const m = Math.min(k, t.u[n][i]); if (m > 0) { W.sumar(f, W.tropa({ u: { [n]: i ? [0, m] : [m, 0] } })); k -= m; } } return f; };

  function regionRetirada(x, B) {
    const S = x.S, t = sinSaruman(W.bandosBatalla(S).s), o = x.A.dist(B.a), ex = x.A.expuestos();
    const sim = (r) => x.A.memo('ret' + r, () => { const Q = W.probar(S, (q) => { W.mover(q, 'S', B.a, r, t); q.batalla = null; }), A = W.analizar(Q); return { Q, A }; });
    const agresivos = (A) => W.ejercitos(A.S, 'S').filter((r) => { const q = A.objetivoDe(r); return q && A.agresivo(W.enCampo(A.S, r, 'S'), W.valorDefensa(A.S, q.objetivo, 'PL')); }).length;
    return W.filtrar(S, W.regionesRetirada(S, 'S', B.a), [(r) => uno(x.A.creaAmenaza(sim(r).Q, B.a, r)), (r) => uno(!(x.A.dist(r) < o || ex.some((e) => D[r][e.objetivo] < D[B.a][e.objetivo]))), (r) => -sim(r).A.moviles().length, (r) => -agresivos(sim(r).A),
      (r) => uno(!W.asentamiento(r)), (r) => -W.valorEn(sim(r).Q, r), (r) => -Math.max(0, ...W.VECINAS[r].map((v) => W.valorEn(S, v)))]);
  }

  // Lo más valioso que puede entrar sin crear una amenaza.
  function tropaAvance(x, B) {
    const S = x.S, t0 = sinSaruman(W.bandosBatalla(S).s), cupo = 10 - W.unidadesEn(S, B.a, 'S');
    for (let k = Math.max(0, W.nU(t0) - cupo); k < W.nU(t0); k++) {
      const t = W.copia(t0); let q = k; for (let i = 0; i < 2 && q > 0; i++) for (const n of W.nacionesDe(t)) while (q > 0 && t.u[n] && t.u[n][i] > 0) { t.u[n][i]--; q--; }
      if (!x.A.creaAmenaza(W.probar(S, (p) => W.mover(p, 'S', B.de, B.a, t)), B.de, B.a)) return t;
    }
    return null;
  }
  function avanceS(x, B) {
    const S = x.S, d = B.dice || [], t = tropaAvance(x, B), causa = x.A.amenazas().some((a) => a.causa === B.a), gana = W.daVictoria(S, B.a);
    const quiere = B.encerrado || gana || causa || B.amenaza || x.A.dist(B.a) < x.A.dist(B.de) || (x.A.esObjetivo(B.a) && !B.encerrado);
    x.camino.push({ d: 'batalla', txt: 'Avanzar gana la partida, la acerca a su objetivo, elimina una amenaza o te encerraste', v: !!quiere });
    if (!t || !quiere) return { accion: 'fin', texto: { t: 'La Sombra no avanza', p: d } };
    return { accion: 'avanza', t, marca: [B.de, B.a], texto: { t: B.encerrado ? `La Sombra asedia ${N(B.a)}` : `La Sombra avanza ${W.aRegion(B.a)}`, p: [...d, `Mové ${W.decirTropa(t)} ${W.aRegion(B.a)}.`, ...(B.encerrado ? [`Adentro: ${W.decirTropa(W.sitiados(S, B.a, 'PL'))}.`] : W.controla(S, B.a) === 'PL' ? ['Marcá su control.'] : [])] } };
  }
  function avancePL(x, B) {
    return { accion: 'avancePL', t: W.bandosBatalla(x.S).l, texto: { t: B.encerrado ? 'La Sombra se encerró' : 'Ganaste la batalla', p: [...(B.dice || []), `¿Avanzás ${W.aRegion(B.a)}?${B.encerrado ? ' Si no, el asedio no empieza.' : ''}`] } };
  }

  // --- Confirmar ---  r: { respuesta, region, t }
  W.confirmarBatalla = function (S, o, r = {}) {
    const B = S.batalla;
    const cierra = () => { S.batalla = null; W.normalizar(S); W.cambio(S, 'tablero'); if (B.luego) W.pasarTurno(S, B.luego); };
    const otra = () => { B.ronda++; B.etapa = 'inicio'; B.resp = {}; B.dice = []; };
    if (o.accion !== 'elegi') W.anotar(S, o.texto.t + '.');
    switch (o.accion) {
      case 'elegi': B.resp.bCartaPL = { v: !!r.carta }; return;
      case 'respuesta': if (r.respuesta === 'encierro') return encierroPL(S, B); B.etapa = 'inicio'; return;
      case 'encerrarse': W.encerrar(S, B.a, 'S'); B.encerrado = true; B.dice = []; B.etapa = 'avancePL'; return;
      case 'retirada': W.mover(S, 'S', B.a, o.r, sinSaruman(combate(S, 'S'))); if (B.tipo === 'salida') return cierra(); B.dice = []; B.etapa = 'avancePL'; return;
      case 'seguis':
        if (!r.sigue) { return cierra(); }
        if (B.tipo === 'asedio') { const l = combate(S, 'PL'), n = r.reduce || W.nacionesDe(l).find((k) => l.u[k][1]); aplicar(S, 'PL', ranura(S, B, 'PL'), { el: {}, red: { [n]: 1 } }); }
        return otra();
      case 'sigue':
        if (!o.respuestas.includes(r.respuesta)) throw new Error('Respuesta inválida: ' + r.respuesta);
        if (o.reduce) aplicar(S, 'S', ranura(S, B, 'S'), { el: {}, red: { [o.reduce]: 1 } });
        if (r.respuesta === 'pelea') return otra();
        if (r.respuesta === 'encierro') return encierroPL(S, B);
        if (!o.retiradas.includes(r.region)) throw new Error('Ahí no te podés retirar');
        W.mover(S, 'PL', B.a, r.region, W.copia(W.enCampo(S, B.a, 'PL'))); W.anotar(S, `Te retirás ${W.aRegion(r.region)}.`);
        if (B.tipo === 'salida') return cierra(); B.dice = []; B.etapa = 'avanceS'; return;
      case 'avanza': W.mover(S, 'S', B.de, B.a, o.t); return cierra();
      case 'avancePL': if (r.t && W.nU(r.t)) { if (W.nU(W.restar(combate(S, 'PL'), r.t)) + W.nU(r.t) && W.nU(r.t) <= 10) W.mover(S, 'PL', B.de, B.a, r.t); } return cierra();
      case 'fin': return cierra();
      default: throw new Error('Acción de batalla desconocida: ' + o.accion);
    }
  };
  function encierroPL(S, B) { const f = W.encerrar(S, B.a, 'PL'); W.anotar(S, `Te encerrás en ${N(B.a)}.`); B.dice = W.nU(f) ? [`Entran hasta 5 unidades: retirá ${W.decirTropa(f)} (vuelven a tus refuerzos).`] : []; B.encerrado = true; B.etapa = 'avanceS'; }
})(typeof window !== 'undefined' ? (window.WOTR = window.WOTR || {}) : (globalThis.WOTR = globalThis.WOTR || {}));
