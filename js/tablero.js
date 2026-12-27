// El tablero: dónde está cada figura y qué pasa cuando algo se mueve, entra o muere.
//   S.mapa[region]  = { S?: tropa, PL?: tropa }   (fuera de los Baluartes, o sitiadores)
//   S.sitio[region] = { b: bando, t: tropa }      (encerrados en un Baluarte asediado)
//   tropa = { u: { nacion: [regulares, élites] }, l: { nacion: líderes }, naz, pj: [personajes] }
//   S.ref[nacion]   = { reg, eli, lid }, S.ref.naz: figuras disponibles
(function (W) {
  const otro = (W.otroBando = (b) => (b === 'S' ? 'PL' : 'S'));
  const vacia = (W.tropaVacia = () => ({ u: {}, l: {}, naz: 0, pj: [] }));
  W.copia = (x) => JSON.parse(JSON.stringify(x));
  W.nU = (t) => { let n = 0; if (t) for (const k in t.u) n += t.u[k][0] + t.u[k][1]; return n; };
  W.golpes = (t) => { let n = 0; if (t) for (const k in t.u) n += t.u[k][0] + 2 * t.u[k][1]; return n; };
  W.regs = (t) => { let n = 0; for (const k in t.u) n += t.u[k][0]; return n; };
  W.elis = (t) => { let n = 0; for (const k in t.u) n += t.u[k][1]; return n; };
  W.nLid = (t) => { let n = 0; for (const k in t.l) n += t.l[k]; return n; };
  W.esVacia = (t) => !W.nU(t) && !t.naz && !t.pj.length && !W.nLid(t);
  W.nacionesDe = (t) => (t ? Object.keys(t.u).filter((n) => t.u[n][0] + t.u[n][1] > 0) : []);

  W.sumar = function (a, t) {
    for (const n in t.u) { const x = (a.u[n] = a.u[n] || [0, 0]); x[0] += t.u[n][0]; x[1] += t.u[n][1]; }
    for (const n in t.l) a.l[n] = (a.l[n] || 0) + t.l[n];
    a.naz += t.naz || 0; for (const p of t.pj || []) if (!a.pj.includes(p)) a.pj.push(p);
    return a;
  };
  W.restar = function (a, t) {
    for (const n in t.u) {
      const x = a.u[n] || [0, 0];
      if (x[0] < t.u[n][0] || x[1] < t.u[n][1]) throw new Error(`No hay tantas tropas de ${W.NACIONES[n].n}`);
      x[0] -= t.u[n][0]; x[1] -= t.u[n][1]; if (!x[0] && !x[1]) delete a.u[n];
    }
    for (const n in t.l) { if ((a.l[n] || 0) < t.l[n]) throw new Error('No hay tantos Líderes'); a.l[n] -= t.l[n]; if (!a.l[n]) delete a.l[n]; }
    if (a.naz < (t.naz || 0)) throw new Error('No hay tantos Nazgûl');
    a.naz -= t.naz || 0;
    for (const p of t.pj || []) { if (!a.pj.includes(p)) throw new Error(`${W.PERSONAJES[p].n} no está ahí`); a.pj = a.pj.filter((x) => x !== p); }
    return a;
  };
  W.tropa = (o = {}) => ({ ...vacia(), ...o });

  // --- Consultas ---
  W.enCampo = (S, r, b) => (S.mapa[r] && S.mapa[r][b]) || null;
  W.sitiados = (S, r, b) => (S.sitio[r] && S.sitio[r].b === b ? S.sitio[r].t : null);
  // Tropa de un bando en la región, esté afuera o encerrada.
  W.tropaEn = (S, r, b) => W.sitiados(S, r, b) || W.enCampo(S, r, b);
  W.hayUnidades = (S, r, b) => W.nU(W.enCampo(S, r, b)) > 0;
  const crear = (S, r, b) => { const m = (S.mapa[r] = S.mapa[r] || {}); return (m[b] = m[b] || vacia()); };
  const lugarDe = (S, r, b) => W.sitiados(S, r, b) || crear(S, r, b);
  W.ejercitos = (S, b) => Object.keys(S.mapa).filter((r) => W.hayUnidades(S, r, b));

  W.asentamiento = (r) => W.ASENTAMIENTOS[r] || W.VILLAS[r] || null;
  W.controla = function (S, r) {
    if (W.ASENTAMIENTOS[r]) return S.asent[r].dueno;
    const V = W.VILLAS[r]; if (!V) return null;
    return (S.villas || {})[r] ? otro(V.bando) : V.bando;
  };
  W.esBaluarte = (r) => !!W.ASENTAMIENTOS[r] && W.ASENTAMIENTOS[r].tipo === 'baluarte';
  // Libre para mover un ejército: sin unidades enemigas (las encerradas que uno asedia no molestan).
  W.puedePasar = (S, r, b) => !W.hayUnidades(S, r, otro(b)) && !(W.sitiados(S, r, otro(b)) && !W.hayUnidades(S, r, b)) && !W.sitiados(S, r, b);
  // Región libre (reglamento, «regiones libres»): además, sin Asentamiento enemigo, salvo que uno lo asedie.
  W.esLibre = (S, r, b) => !W.hayUnidades(S, r, otro(b)) && (W.controla(S, r) !== otro(b) || !!W.sitiados(S, r, otro(b)));
  W.nacionEntra = (S, n, r) => { const f = W.region(r).nac; return !f || f === n || W.enGuerra(S, n); };
  W.unidadesEn = (S, r, b) => W.nU(W.enCampo(S, r, b));
  W.donde = function (S, pj) {
    for (const r in S.mapa) for (const b of ['S', 'PL']) { const t = S.mapa[r][b]; if (t && t.pj.includes(pj)) return r; }
    for (const r in S.sitio) if (S.sitio[r].t.pj.includes(pj)) return r;
    return null;
  };
  // Los totales salen siempre del mapa.
  W.contarNazgul = (S) => { let n = 0; for (const r in S.mapa) if (S.mapa[r].S) n += S.mapa[r].S.naz; for (const r in S.sitio) n += S.sitio[r].t.naz; return n; };
  W.regionesConNazgul = (S) => [...Object.keys(S.mapa).filter((r) => S.mapa[r].S && S.mapa[r].S.naz), ...Object.keys(S.sitio).filter((r) => S.sitio[r].t.naz)];

  // --- Despliegue ---
  W.desplegar = function (S) {
    S.mapa = {}; S.sitio = {}; S.villas = {}; S.ref = { naz: 0 }; S.muertos = {};
    for (const n in W.DESPLIEGUE) {
      const b = W.NACIONES[n].bando;
      for (const r in W.DESPLIEGUE[n]) {
        const [reg, eli, l] = W.DESPLIEGUE[n][r];
        W.sumar(crear(S, r, b), W.tropa({ u: { [n]: [reg, eli] }, l: b === 'PL' && l ? { [n]: l } : {}, naz: b === 'S' ? l : 0 }));
      }
      const [reg, eli, l] = W.REFUERZOS[n];
      S.ref[n] = { reg, eli, lid: b === 'PL' ? l : 0 }; S.muertos[n] = { reg: 0, eli: 0, lid: 0 }; if (n === 'sauron') S.ref.naz = l;
    }
    S.nazgul = W.contarNazgul(S);
  };

  // --- Cambios ---
  // Las figuras de la Sombra vuelven siempre a los refuerzos; las de los Pueblos Libres, solo si sobran.
  const aRefuerzos = (S, t, vuelve) => {
    for (const n in t.u) if (vuelve || W.NACIONES[n].bando === 'S') { S.ref[n].reg += t.u[n][0]; S.ref[n].eli += t.u[n][1]; }
    else { S.muertos[n].reg += t.u[n][0]; S.muertos[n].eli += t.u[n][1]; }
    for (const n in t.l) (vuelve ? S.ref : S.muertos)[n].lid += t.l[n];
    S.ref.naz += t.naz || 0;
    for (const p of t.pj || []) if (W.SERVIDORES[p]) S.serv[p] = 'eliminado';
    if ((t.pj || []).includes('saruman')) W.quitarDeMesa(S, 'P00', 'P04');
  };
  W.eliminar = function (S, r, b, t, vuelve = false) {
    W.restar(lugarDe(S, r, b), t); aRefuerzos(S, t, vuelve);
    for (const p of t.pj || []) if (p === 'aragorn' || p === 'gandalfB') S.pl[p] = false;
  };

  function alEntrar(S, r, b) {
    const rival = otro(b), N = W.region(r).nac;
    if (b === 'S' && N && W.NACIONES[N].bando === 'PL') W.activarNacion(S, N);
    if (W.controla(S, r) === rival && !W.sitiados(S, r, rival) && !W.hayUnidades(S, r, rival)) W.capturar(S, r, b);
  }

  // Deja el tablero coherente: asedios que terminan, conquistas, Líderes sin ejército y excedentes.
  W.normalizar = function (S) {
    for (const r of Object.keys(S.sitio)) {
      const { b, t } = S.sitio[r], hay = W.hayUnidades(S, r, otro(b));
      if (W.nU(t) && hay) continue;
      delete S.sitio[r]; const c = crear(S, r, b); W.sumar(c, t);
      if (!W.nU(t) && hay) W.capturar(S, r, otro(b));
    }
    for (const r of Object.keys(S.mapa)) {
      for (const b of ['S', 'PL']) {
        const t = S.mapa[r][b]; if (!t) continue;
        if (!W.nU(t) && !(S.batalla && [S.batalla.de, S.batalla.a].includes(r))) { for (const n in t.l) S.muertos[n].lid += t.l[n]; t.l = {}; } // un Líder no puede quedar sin tropas
        let sobra = W.nU(t) - 10;
        for (let i = 0; i < 2 && sobra > 0; i++) for (const n of W.nacionesDe(t)) while (sobra > 0 && t.u[n] && t.u[n][i] > 0) { W.eliminar(S, r, b, W.tropa({ u: { [n]: i ? [0, 1] : [1, 0] } }), true); sobra--; }
        if (W.esVacia(t)) delete S.mapa[r][b];
      }
      if (!S.mapa[r].S && !S.mapa[r].PL) delete S.mapa[r];
    }
    for (const k in S.asent) S.asent[k].asedio = !!S.sitio[k];
    S.nazgul = W.contarNazgul(S);
  };

  W.mover = function (S, b, de, a, t) {
    t = W.copia(t); // por si le pasan la misma tropa que está en el mapa
    W.restar(lugarDe(S, de, b), t); W.sumar(lugarDe(S, a, b), t);
    if (W.nU(t)) alEntrar(S, a, b);
    W.normalizar(S);
  };
  // Pone figuras de los refuerzos (las que haya y entren) y devuelve lo que puso.
  W.reclutar = function (S, b, r, t) {
    const c = lugarDe(S, r, b), R = S.ref, p = vacia(), tope = W.sitiados(S, r, b) ? 5 : 10;
    let lugar = tope - W.nU(c);
    for (const n in t.u) { const e = Math.min(t.u[n][1], R[n].eli, lugar); lugar -= e; const g = Math.min(t.u[n][0], R[n].reg, lugar); lugar -= g; if (e || g) p.u[n] = [g, e]; R[n].eli -= e; R[n].reg -= g; }
    for (const n in t.l) { const l = Math.min(t.l[n], R[n].lid); if (l) p.l[n] = l; R[n].lid -= l; }
    p.naz = Math.min(t.naz || 0, R.naz); R.naz -= p.naz; p.pj = [...(t.pj || [])];
    W.sumar(c, p); if (W.nU(p)) alEntrar(S, r, b); W.normalizar(S);
    return p;
  };
  W.mejorar = function (S, b, r, n, k) {
    const x = lugarDe(S, r, b).u[n]; if (!x) return 0;
    const m = Math.min(k, x[0], S.ref[n].eli); x[0] -= m; x[1] += m; S.ref[n].eli -= m; S.ref[n].reg += m;
    return m;
  };
  W.encerrar = function (S, r, b) {
    const t = W.enCampo(S, r, b), fuera = vacia();
    let sobra = W.nU(t) - 5;
    for (let i = 0; i < 2 && sobra > 0; i++) for (const n of W.nacionesDe(t)) while (sobra > 0 && t.u[n] && t.u[n][i] > 0) { const x = W.tropa({ u: { [n]: i ? [0, 1] : [1, 0] } }); W.eliminar(S, r, b, x, true); W.sumar(fuera, x); sobra--; }
    delete S.mapa[r][b]; S.sitio[r] = { b, t }; S.asent[r].asedio = true;
    return fuera;
  };

  // --- ¿Es legal que esta tropa pase de una región a la vecina? Devuelve el motivo o null ---
  W.motivoNoMueve = function (S, b, de, a, t) {
    const T = W.tropaEn(S, de, b);
    if (!T) return 'No hay tropas ahí';
    if (W.sitiados(S, de, b)) return 'Está asediado: solo puede hacer una Salida';
    if (!W.nU(t)) return 'Un ejército necesita al menos una unidad';
    if (!W.VECINAS[de].includes(a)) return 'Esas regiones no son vecinas';
    if (!W.puedePasar(S, a, b)) return 'Hay un ejército enemigo: hay que atacarlo';
    for (const n of W.nacionesDe(t)) if (!W.nacionEntra(S, n, a)) return `${W.NACIONES[n].n} no está En Guerra: no puede entrar en tierras de otra Nación`;
    if (W.unidadesEn(S, a, b) + W.nU(t) > 10) return 'No entran más de 10 unidades por región';
    if (t.pj.includes('saruman')) return 'Saruman no puede salir de Orthanc';
    if (W.nU(T) === W.nU(t) && W.nLid(T) !== W.nLid(t)) return 'Los Líderes no pueden quedar sin tropas';
    return null;
  };
  const liderea = (S, t, b) => t.naz > 0 || t.pj.some((p) => W.PERSONAJES[p].nivel > 0) || W.nLid(t) > 0 || (b === 'S' && S.serv.saruman === 'juego' && !!t.u.isengard && t.u.isengard[1] > 0);
  W.llevaLider = liderea;

  // --- Texto ---
  const pl = (n, u, v) => `${n} ${n === 1 ? u : v}`;
  const NC = { sureste: 'del Sur y del Este', isengard: 'de Isengard', sauron: 'de Sauron', gondor: 'de Gondor', rohan: 'de Rohan', norte: 'del Norte', elfos: 'de los Elfos', enanos: 'de los Enanos' };
  W.deNacion = NC;
  W.decirTropa = function (t) {
    const l = [];
    for (const n of W.nacionesDe(t)) { const [g, e] = t.u[n], x = []; if (g) x.push(pl(g, 'Regular', 'Regulares')); if (e) x.push(pl(e, 'Élite', 'Élites')); l.push(`${x.join(' y ')} ${NC[n]}`); }
    if (W.nLid(t)) l.push(pl(W.nLid(t), 'Líder', 'Líderes'));
    if (t.naz) l.push(`${t.naz} Nazgûl`);
    for (const p of t.pj) l.push(p === 'brujo' ? 'el Rey Brujo' : W.PERSONAJES[p].n);
    return l.length < 2 ? l.join('') : `${l.slice(0, -1).join(', ')} y ${l[l.length - 1]}`;
  };
  W.aRegion = (r) => { const n = W.region(r).n; return n.startsWith('El ') ? `al ${n.slice(3)}` : `a ${n}`; };
})(typeof window !== 'undefined' ? (window.WOTR = window.WOTR || {}) : (globalThis.WOTR = globalThis.WOTR || {}));
