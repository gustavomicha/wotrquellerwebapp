// Jugadas concretas de la Sombra: de dónde, a dónde y con qué. Cada plan devuelve null o
// { efs: [cambios en el mapa], ataca: null | { de, a, t, asedio, salida } }.
// Las prioridades son listas de filtros en el orden de Queller (reglas 37 y 38): menor es mejor.
(function (W) {
  const D = W.DIST, T = W.tropa;
  const P = (W.PLANES = {});
  W.filtrar = function (S, ops, crit) {
    let l = ops;
    for (const f of crit) { if (l.length < 2) break; const v = l.map(f), m = Math.min(...v); l = l.filter((_, i) => v[i] === m); }
    return l.length < 2 ? l[0] || null : l.map((o) => [W.clave(S, JSON.stringify(o)), o]).sort((a, z) => a[0] - z[0])[0][1];
  };
  const si = (v) => (v ? 0 : 1); // cumple primero
  const filtrar = W.filtrar;

  // --- Efectos: se aplican, se cuentan en palabras y se marcan en el mapa ---
  W.aplicar = function (S, efs) {
    for (const e of efs) {
      if (e.m === 'mover') W.mover(S, 'S', e.de, e.a, e.t);
      else if (e.m === 'poner') W.reclutar(S, 'S', e.r, e.t);
      else if (e.m === 'mejorar') W.mejorar(S, 'S', e.r, e.n, e.k);
      else if (e.m === 'quitar') { W.eliminar(S, e.r, e.b, e.t); W.normalizar(S); }
      else if (e.m === 'comunidad') S.com.lugar = e.a;
      else throw new Error('Efecto desconocido: ' + e.m);
    }
  };
  const N = (r) => W.region(r).n, en = (r) => 'en ' + N(r).replace(/^El /, 'el ');
  W.decirEfecto = (e) => ({
    mover: () => `Mové ${W.decirTropa(e.t)} de ${N(e.de)} ${W.aRegion(e.a)}.`,
    poner: () => `Poné ${W.decirTropa(e.t)} ${en(e.r)}.`,
    mejorar: () => `Cambiá ${e.k === 1 ? 'un Regular' : `${e.k} Regulares`} ${W.deNacion[e.n]} por ${e.k === 1 ? 'una Élite' : 'Élites'} ${en(e.r)}.`,
    quitar: () => `Retirá ${W.decirTropa(e.t)} de ${N(e.r)}.`,
    comunidad: () => `Mové la figura de la Comunidad ${W.aRegion(e.a)}. El Avance no cambia.`,
  })[e.m]();
  const mover = (o) => ({ m: 'mover', de: o.de, a: o.a, t: o.t });
  const hecho = (o, extra = {}) => (!o ? null : o.ataca ? { efs: [], ataca: { de: o.de, a: o.a, t: o.t, asedio: !!o.asedio, salida: !!o.salida }, ...extra } : { efs: [mover(o)], ataca: null, ...extra });
  W.jugada = hecho;

  // --- Ayudas ---
  const libres = (x) => x.A.memo('libres', () => W.ejercitos(x.S, 'S').filter((r) => !W.sitiados(x.S, r, 'S'))).filter((r) => !x.excluidos.includes(r));
  const val = (x, t, o = {}) => W.valorTropa(x.S, t, { movil: true, ...o });
  const C = (x) => x.dado === 'C';
  // Avances de todos los ejércitos móviles que pueden usar este dado.
  W.avances = (x, cond = () => true) => {
    const l = []; for (const r of [...libres(x), ...Object.keys(x.S.sitio).filter((k) => x.S.sitio[k].b === 'S' && !x.excluidos.includes(k))]) {
      const m = x.A.movil(r, C(x)); if (m) for (const o of m.op) if (!(x.soloMover && o.ataca)) { const q = { de: r, ...o, objetivo: m.objetivo, dist: m.dist }; if (cond(q)) l.push(q); }
    } return l;
  };
  const nac = (x, k) => (W.ASENTAMIENTOS[k] ? x.S.nac[W.ASENTAMIENTOS[k].nac] : null);
  const enG = (x) => (o) => { const n = nac(x, o.objetivo); return si(n ? n.paso === 0 : true); };
  const activaO = (x) => (o) => { const n = nac(x, o.objetivo); return si(n ? n.activa : true); };
  const gana = (x) => (o) => si(o.a === o.objetivo && W.daVictoria(x.S, o.objetivo));
  // Naciones a las que la jugada haría avanzar o activaría.
  const tocadas = (x, o) => { const s = new Set(o.ataca ? W.nacionesDe(W.tropaEn(x.S, o.a, 'PL')) : []); const R = W.region(o.a); if (!o.ataca && R.nac && W.LIBRES.includes(R.nac) && W.controla(x.S, o.a) === 'PL') s.add(R.nac); return [...s]; };
  const aGuerra = (x) => (o) => (tocadas(x, o).some((n) => x.S.nac[n].paso === 1) ? 1 : 0);
  const activaria = (x) => (o) => { const R = W.region(o.a).nac, l = tocadas(x, o); if (R && W.LIBRES.includes(R)) l.push(R); return l.some((n) => !x.S.nac[n].activa) ? 1 : 0; };
  const mayor = (x) => (o) => -val(x, o.t);

  // --- Amenaza (página de Ejército y columna de amenaza) ---
  P.atacarAmenaza = (x) => {
    const S = x.S;
    for (const am of x.A.amenazas()) {
      if (am.ents || !W.hayUnidades(S, am.causa, 'PL')) continue;
      const v = W.valorDefensa(S, am.causa, 'PL'), ops = [];
      for (const r of libres(x)) if (D[r][am.causa] === 1) { const t = W.enGuerraDe(S, W.enCampo(S, r, 'S')); if (W.nU(t) && x.A.agresivo(t, v)) ops.push({ de: r, a: am.causa, ataca: true, t }); }
      const enc = W.sitiados(S, am.causa, 'S');
      if (enc) { const t = W.enGuerraDe(S, enc); if (W.nU(t) && val(x, t, { salida: true }) >= v) ops.push({ de: am.causa, a: am.causa, ataca: true, salida: true, t }); }
      const o = filtrar(S, ops.filter((q) => !C(x) || W.llevaLider(S, q.t, 'S')), [mayor(x)]);
      if (o) return hecho(o);
    }
    return null;
  };
  P.formarMovil = (x) => {
    const S = x.S;
    for (const am of x.A.amenazas()) {
      if (am.ents) continue;
      const v = W.valorDefensa(S, am.causa, 'PL'), ops = [];
      for (const r of libres(x)) for (const a of W.VECINAS[r]) if (D[a][am.causa] === 1 && a !== am.causa) {
        const t = x.A.tropaPara(r, a, { C: C(x), cumple: (q) => { const j = W.sumar(W.copia(W.enCampo(S, a, 'S') || T()), q); return x.A.agresivo(W.enGuerraDe(S, j), v); } });
        if (t && !(W.enCampo(S, a, 'S') && x.A.agresivo(W.enGuerraDe(S, W.enCampo(S, a, 'S')), v))) ops.push({ de: r, a, t, v: val(x, W.sumar(W.copia(W.enCampo(S, a, 'S') || T()), t)) });
      }
      const o = filtrar(S, ops, [(q) => -q.v]); if (o) return hecho(o);
    }
    return null;
  };
  P.reforzar = (x) => {
    const S = x.S;
    for (const am of x.A.amenazas()) {
      if (S.sitio[am.bal]) continue;
      const g = W.valorDefensa(S, am.bal, 'S'), ops = [];
      for (const r of libres(x)) if (D[r][am.bal] === 1) {
        const t = x.A.tropaPara(r, am.bal, { C: C(x) }); if (!t) continue;
        const v = W.valorTropa(S, W.sumar(W.copia(W.enCampo(S, am.bal, 'S') || T()), t), { defiende: true, lugar: 'baluarte' }); if (v > g) ops.push({ de: r, a: am.bal, t, v });
      }
      const o = filtrar(S, ops, [(q) => -q.v]); if (o) return hecho(o);
    }
    return null;
  };
  P.haciaAmenaza = (x) => { const am = x.A.amenazas(); return am.length ? hecho(filtrar(x.S, W.avances(x, (o) => !o.ataca && am.some((q) => D[o.a][q.causa] < D[o.de][q.causa])), [mayor(x)])) : null; };
  P.haciaExpuesto = (x) => {
    const S = x.S;
    for (const e of x.A.expuestos()) {
      if (x.excluidos.includes(e.de)) continue;
      const ops = W.haciaRegion(e.de, e.objetivo).filter((v) => W.puedePasar(S, v, 'S') && W.nacionEntra(S, e.n, v) && x.A.rutaLibre(v, e.objetivo, e.n)).map((a) => ({ de: e.de, a, t: una(x, e.de, a, e.n) })).filter((o) => o.t);
      const o = filtrar(S, ops, []); if (o) return hecho(o, { objetivo: e.objetivo });
    }
    return null;
  };
  // Una sola unidad (Regular si hay), con un Líder si el dado es de Personaje.
  function una(x, r, a, n) {
    const S = x.S, E = W.enCampo(S, r, 'S'), u = E.u[n]; if (!u || W.unidadesEn(S, a, 'S') > 9) return null;
    const t = T({ u: { [n]: u[0] ? [1, 0] : [0, 1] } });
    if (C(x) && !W.llevaLider(S, t, 'S')) { if (E.naz) t.naz = 1; else if (E.pj.includes('boca')) t.pj = ['boca']; else if (E.pj.includes('brujo')) t.pj = ['brujo']; else return null; }
    return x.A.creaAmenaza(W.probar(S, (p) => W.mover(p, 'S', r, a, t)), r, a) ? null : t;
  }

  // --- Página de Ejército ---
  P.atacarObjetivo = (x) => hecho(filtrar(x.S, W.avances(x, (o) => o.dist === 1 && !x.S.sitio[o.objetivo]), [gana(x), enG(x), aGuerra(x), activaO(x), mayor(x)]));
  P.atacarConLider = (x) => {
    const S = x.S, ops = [];
    for (const r of libres(x)) for (const k of x.A.objetivos()) {
      if (D[r][k] > 1 || (r === k && !W.sitiados(S, k, 'PL')) || (r !== k && !W.hayUnidades(S, k, 'PL'))) continue;
      const t = W.enGuerraDe(S, W.enCampo(S, r, 'S')), n = W.nU(t);
      if (n && W.llevaLider(S, t, 'S') && (t.pj.includes('brujo') || W.liderazgo(S, t) >= Math.min(5, n)) && x.A.agresivo(t, W.valorDefensa(S, k, 'PL'))) ops.push({ de: r, a: k, objetivo: k, ataca: true, asedio: r === k, t });
    }
    return hecho(filtrar(S, ops, [gana(x), enG(x), (o) => x.A.rango(o.objetivo), mayor(x)]));
  };
  const estorba = (x) => (o) => (!o.ataca && x.A.moviles().some((r) => { if (r === o.de) return false; const m = x.A.movil(r); return m.op.every((q) => q.a === o.a) && W.unidadesEn(x.S, r, 'S') + W.nU(o.t) + W.unidadesEn(x.S, o.a, 'S') > 10; }) ? 1 : 0);
  P.avanzarMovil = (x, cond) => hecho(filtrar(x.S, W.avances(x, cond), [gana(x), (o) => si(o.dist <= 1), enG(x), activaria(x), aGuerra(x), (o) => x.A.rango(o.objetivo), mayor(x), estorba(x), (o) => si(o.a === x.S.com.lugar && !W.enMordor(x.S))]));
  // Un ejército ya puesto junto a su objetivo, o frente al que le corta el camino.
  P.atacarYa = (x) => P.avanzarMovil(x, (o) => o.dist <= 1 || o.ataca);

  P.entrarRegionCom = (x) => {
    const S = x.S, L = S.com.lugar;
    if (!S.caza || !W.fueraMordor(S) || W.hayUnidades(S, L, 'S')) return null;
    const ops = W.VECINAS[L].filter((r) => libres(x).includes(r) && x.A.dist(L) <= x.A.dist(r)).map((r) => ({ de: r, a: L, t: x.A.tropaPara(r, L, { C: C(x) }) })).filter((o) => o.t);
    return hecho(filtrar(S, ops, [])); // sin prioridad en el diagrama: al azar
  };
  P.ocupar = (x) => {
    const S = x.S, ops = [];
    for (const k of [...Object.keys(W.ASENTAMIENTOS), ...Object.keys(W.VILLAS)]) {
      const A = W.asentamiento(k); if (A.bando !== 'PL' || !W.enGuerra(S, A.nac) || W.controla(S, k) !== 'PL' || W.nU(W.tropaEn(S, k, 'PL'))) continue;
      for (const r of W.VECINAS[k]) if (libres(x).includes(r)) {
        const lejos = x.A.dist(k) > x.A.dist(r);
        const t = lejos ? W.nacionesDe(W.enCampo(S, r, 'S')).filter((n) => W.nacionEntra(S, n, k)).map((n) => una(x, r, k, n)).find(Boolean) : x.A.tropaPara(r, k, { C: C(x) });
        if (t) ops.push({ de: r, a: k, objetivo: k, t, pv: A.pv || 0, lejos });
      }
    }
    return hecho(filtrar(S, ops, [gana(x), (o) => -o.pv, (o) => (o.lejos ? 1 : 0)]));
  };

  // Uniones: de r a v (vecina, o hasta `max` regiones para las cartas).
  W.uniones = function (x, max = 1) {
    const S = x.S, ops = [], total = x.A.moviles().length;
    for (const r of libres(x)) for (const v of libres2(x)) {
      if (r === v || D[r][v] > max || W.sitiados(S, v, 'S')) continue;
      const er = W.enCampo(S, r, 'S'), ev = W.enCampo(S, v, 'S'), mr = !!x.A.movil(r), mv = !!x.A.movil(v);
      if (mr && mv) continue;
      if (W.unidadesEn(S, r, 'S') + W.unidadesEn(S, v, 'S') > 10 && W.nU(ev) >= 10) continue;
      if (S.sitio[r] && x.A.agresivoContra(r)) continue; // no abandona un asedio que gana
      if (mr && x.A.dist(v) > x.A.dist(r)) continue;
      const t = max === 1 ? x.A.tropaPara(r, v, { C: C(x) }) : lejos(x, r, v, max); if (!t) continue;
      const Q = W.probar(S, (p) => W.mover(p, 'S', r, v, t)), AQ = W.analizar(Q), vj = W.valorEn(Q, v), mas = AQ.moviles().length > total;
      if (!mas && !(vj > W.valorEn(S, r) && vj > W.valorEn(S, v) && !(mv && !AQ.movil(v)) && !(mr && !AQ.movil(v)))) continue;
      ops.push({ de: r, a: v, t, v: vj, baja: x.A.dist(v) < x.A.dist(r), lejos: x.A.dist(r), resto: W.nU(er) - W.nU(t) });
    }
    return filtrar(S, ops, [(o) => si(o.baja), (o) => -o.v, (o) => -o.lejos, (o) => o.resto, (o) => si(W.esBaluarte(o.a))]);
  };
  const libres2 = (x) => W.ejercitos(x.S, 'S').filter((r) => !W.sitiados(x.S, r, 'S'));
  // Tropa que recorre hasta `max` regiones sin pelear.
  function lejos(x, r, v, max) {
    const S = x.S, E = W.copia(W.enCampo(S, r, 'S')); E.pj = E.pj.filter((p) => W.PERSONAJES[p].nivel > 0);
    const ruta = (de, n) => de === v || (n > 0 && W.VECINAS[de].some((k) => D[k][v] < D[de][v] && W.puedePasar(S, k, 'S') && W.nacionesDe(E).every((q) => W.nacionEntra(S, q, k)) && ruta(k, n - 1)));
    if (W.nU(E) + W.unidadesEn(S, v, 'S') > 10 || !ruta(r, max)) return null;
    return x.A.creaAmenaza(W.probar(S, (p) => W.mover(p, 'S', r, v, E)), r, v) ? null : E;
  }
  P.unir = (x) => hecho(W.uniones(x));
  P.moverCualquiera = (x) => {
    const S = x.S, ops = [];
    for (const r of libres(x)) {
      if (S.sitio[r]) continue; // no termina un asedio
      const o = x.A.objetivoDe(r); if (!o) continue;
      const guarda = W.asentamiento(r) && (W.esBaluarte(r) || W.asentamiento(r).bando === 'PL') ? 1 : 0;
      for (const a of W.VECINAS[r]) {
        if (x.A.dist(a) > x.A.dist(r)) continue;
        const t = x.A.tropaPara(r, a, { C: C(x), dejar: guarda }); if (!t) continue;
        const E = W.enCampo(S, a, 'S'), k = x.A.objetivoDe(a);
        ops.push({ de: r, a, t, v: val(x, W.sumar(W.copia(E || T()), t)), pasivo: libres2(x).some((q) => q !== r && D[q][k.objetivo] <= 1 && !x.A.movil(q)), junto: W.VECINAS[a].some((q) => q !== r && W.hayUnidades(S, q, 'S')), baja: x.A.dist(a) < x.A.dist(r) });
      }
    }
    return hecho(filtrar(S, ops, [aGuerra(x), (o) => -o.v, (o) => si(o.pasivo), (o) => si(o.junto), (o) => si(o.baja), mayor(x)]));
  };

  // --- Personajes de la Sombra (pág. 9) ---
  const accesible = (S, r) => !(W.esBaluarte(r) && S.asent[r].dueno === 'PL') || W.hayUnidades(S, r, 'S');
  const conTropas = (S) => [...W.ejercitos(S, 'S'), ...Object.keys(S.sitio).filter((r) => S.sitio[r].b === 'S')].filter((r) => accesible(S, r));
  const faltaLid = (S, r) => { const t = W.tropaEn(S, r, 'S'); return W.liderazgo(S, t, true) < Math.min(5, W.nU(t)); };
  const conElla = (S, r, t) => W.analizar(W.probar(S, (p) => { W.sumar(W.tropaEn(p, r, 'S'), t); }));
  const rivalDe = (A, r) => { const o = A.objetivoDe(r); return o ? W.tropaEn(A.S, o.objetivo, 'PL') : null; };
  const activaDe = (A, r, f) => { const o = A.objetivoDe(r), n = o && A.nacObj(o.objetivo); return !!n && f(A.S.nac[n]); };
  const juntoA = (A, r, sitia) => A.amenazas().some((a) => (!sitia || a.asedia) && D[r][a.causa] <= 1);
  const juntoObj = (A, r) => { const o = A.objetivoDe(r); return !!o && o.dist <= 1; };
  W.lugarBrujo = function (S, rs) {
    const A = W.analizar(S), t = T({ pj: ['brujo'] }), hobbit = (r) => { const e = rivalDe(A, r); return !!e && e.pj.some((p) => p === 'merry' || p === 'pippin'); };
    return filtrar(S, rs, [(r) => si(juntoA(A, r, true)), (r) => si(A.movil(r)), (r) => si(activaDe(A, r, (n) => n.paso === 0)), (r) => si(conElla(S, r, t).movil(r)),
      (r) => { const e = rivalDe(A, r); return e && e.pj.includes('gandalfB') ? 1 : 0; }, (r) => (hobbit(r) ? 1 : 0), (r) => si(juntoA(A, r)), (r) => si(!!S.sitio[r] && S.sitio[r].b === 'PL'), (r) => si(juntoObj(A, r)), (r) => -W.valorEn(S, r)]);
  };
  const sacar = (S, pj) => W.probar(S, (p) => { const r = W.donde(p, pj); W.restar(W.tropaEn(p, r, 'S'), T({ pj: [pj] })); W.normalizar(p); });
  W.brujoMovil = (x) => { const r = W.donde(x.S, 'brujo'); return !!r && !!x.A.movil(r); };
  W.brujoPuede = (x) => { const Q = sacar(x.S, 'brujo'), A = W.analizar(Q); return conTropas(Q).some((r) => A.movil(r) || conElla(Q, r, T({ pj: ['brujo'] })).movil(r)); };
  const moverBrujo = (S) => { const de = W.donde(S, 'brujo'), Q = sacar(S, 'brujo'), a = W.lugarBrujo(Q, conTropas(Q)); return a && a !== de ? [{ m: 'mover', de, a, t: T({ pj: ['brujo'] }) }] : []; };

  W.nazgulEnCom = (S) => { const t = W.enCampo(S, S.com.lugar, 'S'); return !!t && t.naz > 0; };
  W.nazgulPuedeIrACom = (S) => S.nazgul > 0 && !W.enMordor(S) && accesible(S, S.com.lugar) && !W.sitiados(S, S.com.lugar, 'S');
  W.nazgulSueltos = (x) => W.regionesConNazgul(x.S).some((r) => !x.A.movil(r) && r !== x.S.com.lugar);
  W.moverNazgul = function (S) {
    const antes = {}, Q = W.probar(S, () => {}); let mano = 0;
    const A0 = W.analizar(S), am0 = A0.amenazas().length;
    for (const r of W.regionesConNazgul(S)) {
      antes[r] = W.tropaEn(S, r, 'S').naz;
      for (let i = antes[r]; i > 0; i--) { // regla 50: no destapar un Baluarte
        const t = W.tropaEn(Q, r, 'S'); t.naz--;
        if (W.analizar(Q).amenazas().length > am0) { t.naz++; break; }
        mano++;
      }
    }
    if (!mano) return [];
    const t1 = T({ naz: 1 });
    for (; mano > 0; mano--) {
      const L = Q.com.lugar;
      let a;
      if (W.nazgulPuedeIrACom({ ...Q, nazgul: 1 }) && !W.nazgulEnCom(Q)) a = L;
      else {
        const A = W.analizar(Q);
        a = filtrar(S, conTropas(Q), [(r) => si(juntoA(A, r, true)), (r) => si(faltaLid(Q, r)), (r) => si(W.tropaEn(Q, r, 'S').pj.includes('brujo')), (r) => si(!!W.sitiados(Q, r, 'S')), (r) => si(A.movil(r)), (r) => si(juntoA(A, r)),
          (r) => si(activaDe(A, r, (n) => n.activa)), (r) => si(conElla(Q, r, t1).movil(r)), (r) => si(!(Q.sitio[r] && Q.sitio[r].b === 'PL')), (r) => si(juntoObj(A, r)), (r) => -W.valorEn(Q, r)]);
      }
      if (!a) { a = Object.keys(antes)[0]; }
      const c = W.sitiados(Q, a, 'S') || ((Q.mapa[a] = Q.mapa[a] || {}).S = Q.mapa[a].S || W.tropaVacia()); c.naz++;
    }
    const dif = {}; for (const r of new Set([...Object.keys(antes), ...W.regionesConNazgul(Q)])) { const q = W.tropaEn(Q, r, 'S'); dif[r] = (q ? q.naz : 0) - (antes[r] || 0); }
    const efs = [], dan = Object.keys(dif).filter((r) => dif[r] < 0);
    for (const a of Object.keys(dif).filter((r) => dif[r] > 0)) while (dif[a] > 0) { const de = dan.find((r) => dif[r] < 0), k = Math.min(dif[a], -dif[de]); efs.push({ m: 'mover', de, a, t: T({ naz: k }) }); dif[a] -= k; dif[de] += k; }
    return efs;
  };
  const moverBoca = (S) => {
    const de = W.donde(S, 'boca'); if (!de || W.sitiados(S, de, 'S')) return [];
    const Q = sacar(S, 'boca'), A = W.analizar(Q), rs = conTropas(Q).filter((r) => !W.sitiados(Q, r, 'S'));
    const a = filtrar(S, rs, [(r) => si(faltaLid(Q, r)), (r) => si(A.movil(r)), (r) => si(juntoObj(A, r)), (r) => si(D[de][r] <= 3), (r) => D[de][r]]);
    if (!a || a === de) return [];
    let k = de; for (let i = 0; i < 3 && k !== a; i++) k = W.haciaRegion(k, a)[0];
    if (!accesible(S, k) || k === de) return [];
    return [{ m: 'mover', de, a: k, t: T({ pj: ['boca'] }) }];
  };
  P.moverPersonajes = (x) => {
    let Q = x.S; const efs = [];
    for (const p of x.partes) { const e = { brujo: moverBrujo, nazgul: W.moverNazgul, boca: moverBoca }[p](Q); efs.push(...e); if (e.length) Q = W.probar(Q, (q) => W.aplicar(q, e)); }
    return efs.length ? { efs, ataca: null } : null;
  };

  // --- Reclutar (pág. 11) ---
  const puestos = (S, tipo) => [...Object.keys(W.ASENTAMIENTOS), ...Object.keys(W.VILLAS)].filter((r) => {
    const A = W.asentamiento(r); if (A.bando !== 'S' || W.controla(S, r) !== 'S' || S.sitio[r] || W.hayUnidades(S, r, 'PL')) return false;
    if (tipo === 'N') return A.nac === 'sauron' && W.esBaluarte(r) && W.enGuerra(S, 'sauron') && S.ref.naz > 0;
    return W.enGuerra(S, A.nac) && W.unidadesEn(S, r, 'S') < 10 && S.ref[A.nac][tipo === 'E' ? 'eli' : 'reg'] > 0;
  });
  const figura = (r, tipo) => (tipo === 'N' ? T({ naz: 1 }) : T({ u: { [W.asentamiento(r).nac]: tipo === 'E' ? [0, 1] : [1, 0] } }));
  const SIG = { E: 'R', R: 'N', N: 'E' };
  // orden: filtros para elegir la región primaria; solo: regiones admitidas.
  function alistar(x, tipo, orden, sec, solo) {
    const S = x.S; let r = null, t = tipo;
    for (let i = 0; i < 3 && !r; i++) { r = filtrar(S, puestos(S, t).filter((k) => !solo || solo.includes(k)), orden); if (!r) t = SIG[t]; }
    if (!r) return null;
    const voz = W.asentamiento(r).nac === 'isengard' && t !== 'N' && vozDeSaruman(x); if (voz) return voz;
    const efs = [{ m: 'poner', r, t: figura(r, t) }];
    if (t !== 'E') {
      const Q = W.probar(S, (q) => W.aplicar(q, efs));
      for (const s of sec === 'N' ? ['N', 'R'] : ['R', 'N']) { const a = filtrar(S, puestos(Q, s).filter((k) => k !== r), [(k) => D[k][r]]); if (a) { efs.push({ m: 'poner', r: a, t: figura(a, s) }); break; } }
    }
    return { efs, ataca: null };
  }
  function vozDeSaruman(x) {
    const S = x.S; if (S.serv.saruman !== 'juego' || S.asent.orthanc.dueno !== 'S' || S.sitio.orthanc) return null;
    const R = S.ref.isengard, o = W.enCampo(S, 'orthanc', 'S'), g = o && o.u.isengard ? o.u.isengard[0] : 0;
    if (x.A.amenazas().some((a) => a.bal === 'orthanc')) return g && R.eli ? { efs: [{ m: 'mejorar', r: 'orthanc', n: 'isengard', k: Math.min(2, g, R.eli) }], ataca: null, voz: true } : null;
    const l = ['orthanc', 'tbnorte', 'tbsur'].filter((r) => W.controla(S, r) === 'S' && !W.hayUnidades(S, r, 'PL') && W.unidadesEn(S, r, 'S') < 10);
    return R.reg >= 3 && l.length > 1 ? { efs: l.map((r) => ({ m: 'poner', r, t: T({ u: { isengard: [1, 0] } }) })), ataca: null, voz: true } : null;
  }
  const cerca = (l) => (r) => Math.min(...l.map((k) => D[r][k]));
  P.reclutarAmenazado = (x) => { for (const a of x.A.amenazas()) { const d = alistar(x, 'E', [], 'R', [a.bal]); if (d) return d; } return null; };
  P.reclutarExpone = (x) => {
    const S = x.S, ya = new Set(x.A.expuestos().map((e) => e.objetivo)), l = puestos(S, 'R').concat(puestos(S, 'E')).filter((r, i, a) => a.indexOf(r) === i && W.unidadesEn(S, r, 'S') === 0)
      .filter((r) => W.analizar(W.probar(S, (p) => W.aplicar(p, [{ m: 'poner', r, t: figura(r, S.ref[W.asentamiento(r).nac].reg ? 'R' : 'E') }]))).expuestos().some((e) => !ya.has(e.objetivo) && e.de === r));
    return l.length ? alistar(x, 'E', [(r) => x.A.dist(r)], 'R', l) : null;
  };
  P.reclutarCom = (x) => {
    const S = x.S, L = S.com.lugar; if (!W.fueraMordor(S) || [L, ...W.VECINAS[L]].some((r) => W.hayUnidades(S, r, 'S'))) return null;
    const l = W.VECINAS[L].filter((r) => W.asentamiento(r) && W.asentamiento(r).bando === 'S'); return l.length ? alistar(x, 'R', [], 'N', l) : null;
  };
  // Con qué ejército conviene reforzar: asedia, es móvil, pasaría a serlo, tiene a Saruman, vale más.
  W.prioEjercito = (S, t) => { const A = W.analizar(S); return [(r) => si(!!S.sitio[r] && S.sitio[r].b === 'PL'), (r) => si(A.movil(r)), (r) => si(conElla(S, r, t).movil(r)), (r) => si(W.tropaEn(S, r, 'S').pj.includes('saruman')), (r) => -W.valorEn(S, r)]; };
  P.reclutarEjercito = (x) => { const l = libres2(x); return alistar(x, 'E', W.prioEjercito(x.S, T({ u: { sauron: [0, 1] } })), 'R', l); };
  const meta = (x) => { // lo primero que exista de la lista
    const S = x.S, o = x.A.objetivos().filter((k) => W.ASENTAMIENTOS[k]), de = (f) => o.filter((k) => f(S.nac[W.ASENTAMIENTOS[k].nac]));
    return [de((n) => n.paso === 0), de((n) => n.activa && n.paso > 0), x.A.moviles(), de((n) => !n.activa)].find((l) => l.length) || ['minastirith'];
  };
  W.metaReclutar = meta;
  P.reclutarNazgul = (x) => alistar(x, 'N', [cerca(meta(x))], 'N');
  P.reclutarElite = (x) => alistar(x, 'E', [cerca(meta(x))], 'N');

  P.servidor = (x) => {
    const S = x.S, s = ['saruman', 'brujo', 'boca'].find((k) => W.puedeEntrar(S, k)); if (!s) return null;
    let r = 'orthanc';
    if (s === 'brujo') r = W.lugarBrujo(S, conTropas(S).filter((k) => W.nacionesDe(W.tropaEn(S, k, 'S')).includes('sauron')));
    if (s === 'boca') {
      const l = Object.keys(W.ASENTAMIENTOS).filter((k) => W.ASENTAMIENTOS[k].nac === 'sauron' && W.esBaluarte(k) && S.asent[k].dueno === 'S'), e = l.filter((k) => W.nU(W.tropaEn(S, k, 'S')));
      r = e.length ? filtrar(S, e, W.prioEjercito(S, T({ pj: ['boca'] }))) : filtrar(S, l, [cerca(meta(x))]);
    }
    return r ? { s, r, efs: [], ataca: null, marca: [r] } : null;
  };
})(typeof window !== 'undefined' ? (window.WOTR = window.WOTR || {}) : (globalThis.WOTR = globalThis.WOTR || {}));
