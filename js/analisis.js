// Lo que en la v1 preguntaba la app: valores, objetivos, amenazas, expuestos y ejércitos móviles.
// W.analizar(S) mira una foto del tablero y recuerda lo que ya calculó. No modifica nada.
(function (W) {
  const D = W.DIST, V = W.VECINAS;
  const guerra = (S, n) => S.nac[n].paso === 0;

  // Tropa que puede atacar: solo unidades de Naciones En Guerra; Líderes y Personajes van siempre.
  W.enGuerraDe = function (S, t) {
    const o = W.copia(t); for (const n in o.u) if (!guerra(S, n)) delete o.u[n];
    for (const n in o.l) if (!guerra(S, n)) delete o.l[n];
    return o;
  };
  W.liderazgo = function (S, t, sinSaruman) {
    let l = W.nLid(t) + t.naz;
    for (const p of t.pj) if (!(sinSaruman && p === 'saruman')) l += W.PERSONAJES[p].lid;
    if (S.serv.saruman === 'juego' && t.u.isengard) l += t.u.isengard[1]; // Servidores de la Mano Blanca
    return l;
  };
  W.valorTropa = (S, t, o = {}) => (t && W.nU(t) ? W.valor({ reg: W.regs(t), eli: W.elis(t), lid: W.liderazgo(S, t, o.movil), capitan: t.pj.reduce((n, p) => n + W.PERSONAJES[p].capitan, 0), ...o }) : 0);
  // Cómo defiende un bando en una región. Un Baluarte propio cuenta aunque no haya asedio.
  W.defensaEn = (S, r, b) => { const C = W.controla(S, r) === b, A = W.ASENTAMIENTOS[r]; return A && C ? (A.tipo === 'baluarte' ? 'baluarte' : 'fortificado') : W.FORTIFICACION[r] ? 'fortificado' : 'abierto'; };
  W.valorDefensa = (S, r, b) => W.valorTropa(S, W.tropaEn(S, r, b), { defiende: true, lugar: W.defensaEn(S, r, b) });

  // Copia barata del estado para probar una jugada.
  W.probar = function (S, f) {
    const P = { ...S, mapa: W.copia(S.mapa), sitio: W.copia(S.sitio), asent: W.copia(S.asent), villas: { ...S.villas }, ref: W.copia(S.ref), muertos: W.copia(S.muertos), nac: W.copia(S.nac), serv: { ...S.serv }, com: { ...S.com }, pl: { ...S.pl }, registro: [], mesa: [...S.mesa], descarte: [], hechos: {} };
    f(P); return P;
  };

  class Analisis {
    constructor(S) { this.S = S; this.m = {}; }
    memo(k, f) { return k in this.m ? this.m[k] : (this.m[k] = f()); }

    // --- Amenazas (glosario «threat», regla 10) ---
    amenazas() {
      return this.memo('am', () => {
        const S = this.S, l = [];
        for (const b in W.ASENTAMIENTOS) {
          const A = W.ASENTAMIENTOS[b]; if (A.bando !== 'S' || A.tipo !== 'baluarte' || S.asent[b].dueno !== 'S') continue;
          const g = W.valorDefensa(S, b, 'S');
          for (const r of W.ejercitos(S, 'PL')) {
            if (D[b][r] > 2 || (W.esBaluarte(r) && S.asent[r].dueno === 'PL')) continue;
            const t = W.copia(W.enCampo(S, r, 'PL')); for (const n in t.u) if (!(guerra(S, n) || (S.nac[n].activa && S.nac[n].paso === 1))) delete t.u[n];
            const v = W.valorTropa(S, t); if (v > g) l.push({ causa: r, bal: b, dif: v - g, v, asedia: r === b });
          }
        }
        const o = W.tropaEn(S, 'orthanc', 'S'), f = W.enCampo(S, 'fangorn', 'PL');
        if (S.asent.orthanc.dueno === 'S' && S.serv.saruman === 'juego' && W.golpes(o) < 4 && S.pl.gandalfB && f && f.pj.length && !l.some((x) => x.bal === 'orthanc' && x.causa === 'fangorn')) l.push({ causa: 'fangorn', bal: 'orthanc', dif: 0, v: 0, ents: true });
        return l.sort((x, y) => y.asedia - x.asedia || y.dif - x.dif || y.v - x.v || W.clave(S, x.causa + x.bal) - W.clave(S, y.causa + y.bal));
      });
    }

    // --- Objetivos ---
    agresivoContra(r) { // ¿el ejército que asedia r le gana a la guarnición?
      const S = this.S, t = W.enCampo(S, r, 'S'); return !!t && this.agresivo(W.enGuerraDe(S, t), W.valorDefensa(S, r, 'PL'));
    }
    agresivo(t, contra) { const S = this.S; return W.nU(t) > 0 && (W.valorTropa(S, t, { movil: true }) >= contra || (W.nU(t) >= 10 && (t.pj.includes('brujo') || W.liderazgo(S, t, true) >= 5))); }
    esObjetivo(k) { const A = W.ASENTAMIENTOS[k], S = this.S; return !!A && S.asent[k].dueno === 'PL' && (A.tipo === 'baluarte' || (A.bando === 'PL' && S.nac[A.nac].activa)); }
    objetivos() { return this.memo('obj', () => { const l = Object.keys(W.ASENTAMIENTOS).filter((k) => this.esObjetivo(k)); for (const a of this.amenazas()) if (!a.ents && !l.includes(a.causa)) l.push(a.causa); return l; }); }
    rango(k) {
      const S = this.S, A = W.ASENTAMIENTOS[k];
      if (A && A.bando === 'S' && S.asent[k].dueno === 'PL') return 1;
      if (!A || !this.esObjetivo(k)) return 2;
      const g = guerra(S, A.nac) ? 0 : S.nac[A.nac].activa ? 1 : 2;
      return A.tipo === 'baluarte' ? 30 + g : 40 + g;
    }
    // Objetivo de un ejército que está en r. Un Baluarte con asedio agresivo solo lo es para quien lo asedia.
    objetivoDe(r) {
      return this.memo('od' + r, () => {
        const S = this.S, fuera = (k) => k !== r && S.sitio[k] && S.sitio[k].b === 'PL' && this.agresivoContra(k);
        let l = this.objetivos().filter((k) => !fuera(k)); if (!l.length) l = this.objetivos();
        if (!l.length) return null;
        const n = Math.min(...l.map((k) => D[r][k])), cerca = l.filter((k) => D[r][k] === n), val = (k) => W.valorDefensa(S, k, 'PL');
        cerca.sort((a, z) => this.rango(a) - this.rango(z) || val(a) - val(z) || W.clave(S, 'o' + a) - W.clave(S, 'o' + z));
        return { objetivo: cerca[0], dist: n, cerca };
      });
    }
    dist(r) { const o = this.objetivoDe(r); return o ? o.dist : 0; }
    nacObj(k) { const A = W.ASENTAMIENTOS[k]; return A ? A.nac : (W.region(k).nac || null); }

    // Menor «mayor enemigo» que hay que vencer yendo de r a t por un camino más corto, sin contar t.
    bloqueo(r, t) {
      return this.memo(`bl${r}>${t}`, () => {
        const S = this.S; if (r === t) return 0;
        return Math.min(...W.haciaRegion(r, t).map((v) => (v === t ? 0 : Math.max(W.hayUnidades(S, v, 'PL') ? W.valorDefensa(S, v, 'PL') : 0, this.bloqueo(v, t)))));
      });
    }
    // ¿Hay un camino más corto sin ejércitos enemigos que las unidades de la Nación n puedan recorrer?
    rutaLibre(r, t, n, mirarTropas = true) {
      const S = this.S; if (r === t) return true;
      return W.haciaRegion(r, t).some((v) => W.nacionEntra(S, n, v) && (!mirarTropas || !W.hayUnidades(S, v, 'PL')) && this.rutaLibre(v, t, n, mirarTropas));
    }
    expuestos() {
      return this.memo('ex', () => {
        const S = this.S, l = [];
        for (const t of this.objetivos()) {
          if (!this.esObjetivo(t) || W.nU(W.tropaEn(S, t, 'PL'))) continue;
          const ej = W.ejercitos(S, 'S').filter((r) => r !== t && !S.sitio[r]).map((r) => ({ r, d: D[r][t], ns: W.nacionesDe(W.enCampo(S, r, 'S')).filter((n) => this.rutaLibre(r, t, n, false)) })).filter((x) => x.ns.length);
          if (!ej.length) continue;
          const d = Math.min(...ej.map((x) => x.d));
          for (const x of ej.filter((y) => y.d === d)) for (const n of x.ns) if (this.rutaLibre(x.r, t, n)) l.push({ objetivo: t, de: x.r, n, d });
        }
        return l.sort((a, z) => a.d - z.d || this.rango(a.objetivo) - this.rango(z.objetivo) || W.clave(S, a.de + a.n) - W.clave(S, z.de + z.n));
      });
    }

    // --- Mover sin crear amenazas (reglas 2, 4 y 6) ---
    creaAmenaza(P, de, a) {
      const antes = new Set(this.amenazas().map((x) => x.bal)), S = this.S;
      if (W.analizar(P).amenazas().some((x) => !antes.has(x.bal) && !(D[a][x.causa] < D[de][x.causa]))) return true;
      const As = W.ASENTAMIENTOS[de]; // regla 2: no regalar la victoria vaciando un Asentamiento
      return !!As && As.bando === 'S' && !W.hayUnidades(P, de, 'S') && W.pv(S, 'PL') + As.pv >= 4 && V[de].some((v) => W.hayUnidades(S, v, 'PL'));
    }
    // La mayor tropa que puede ir de r a su vecina v. cumple(t) es la condición de la jugada.
    // Prueba dejando cada vez más unidades atrás hasta no crear una amenaza.
    tropaPara(r, v, { C = false, cumple = () => true, dejar = 0, solo = null } = {}) {
      const S = this.S, T = W.enCampo(S, r, 'S'); if (!T || !W.nU(T) || S.sitio[r] && S.sitio[r].b === 'S' || !W.puedePasar(S, v, 'S')) return null;
      const base = W.copia(T); base.pj = base.pj.filter((p) => W.PERSONAJES[p].nivel > 0);
      for (const n in base.u) if (!W.nacionEntra(S, n, v) || (solo && n !== solo)) delete base.u[n];
      const cupo = 10 - W.unidadesEn(S, v, 'S');
      const quitar = (t, k) => { t = W.copia(t); for (let i = 0; i < 2 && k > 0; i++) for (const n of W.nacionesDe(t)) while (k > 0 && t.u[n] && t.u[n][i] > 0) { t.u[n][i]--; k--; } return t; };
      const lista = []; const nb = W.nU(base);
      const guardia = S.com.lugar === r && S.caza > 0 && W.fueraMordor(S);
      for (let k = Math.max(0, nb - cupo, dejar - (W.nU(T) - nb)); k < nb; k++) {
        const t = quitar(base, k);
        if (guardia && W.regs(T) && W.regs(T) === W.regs(t)) lista.push(this.conGuardia(t, T), t); else if (guardia) lista.push(this.conGuardia(t, T, true), t); else lista.push(t);
      }
      for (const t of lista) {
        if (!t || !W.nU(t) || (C && !W.llevaLider(S, t, 'S')) || !cumple(t)) continue;
        const P = W.probar(S, (p) => W.mover(p, 'S', r, v, t));
        if (!this.creaAmenaza(P, r, v)) return t;
      }
      return null;
    }
    conGuardia(t, T, soloNaz) { // regla 6: un Nazgûl y un Regular se quedan con la Comunidad
      const g = W.copia(t); let algo = false;
      if (g.naz && g.naz === T.naz) { g.naz--; algo = true; }
      if (!soloNaz) for (const n in g.u) if (g.u[n][0]) { g.u[n][0]--; algo = true; break; }
      return algo ? g : null;
    }

    // --- Ejército móvil (glosario «mobile») ---
    // Devuelve null o { objetivo, dist, op: [{ a, ataca, asedio, salida, t }] } con las formas de avanzar.
    movil(r, C = false) { return this.memo(`mv${r}${C ? 'C' : ''}`, () => this.calcMovil(r, C)); }
    calcMovil(r, C) {
      const S = this.S, enc = W.sitiados(S, r, 'S'), o = this.objetivoDe(r); if (!o) return null;
      const lider = (t) => !C || W.llevaLider(S, t, 'S');
      if (enc) {
        const t = W.enGuerraDe(S, enc), v = W.valorDefensa(S, r, 'PL');
        return W.nU(t) && lider(t) && W.valorTropa(S, t, { movil: true, salida: true }) >= v ? { objetivo: r, dist: 0, op: [{ a: r, ataca: true, salida: true, t }] } : null;
      }
      const T = W.enCampo(S, r, 'S'); if (!T || !W.nU(T)) return null;
      const deNac = this.objetivos().filter((k) => k === o.objetivo || (this.esObjetivo(k) && this.esObjetivo(o.objetivo) && this.nacObj(k) === this.nacObj(o.objetivo)));
      const contra = deNac.map((k) => Math.max(W.valorDefensa(S, k, 'PL'), this.bloqueo(r, k)));
      const vale = (t) => W.nU(t) >= 10 || contra.some((c) => this.agresivo(t, c));
      if (o.dist === 0) {
        const t = W.enGuerraDe(S, T);
        return lider(t) && W.nU(t) && this.agresivo(t, W.valorDefensa(S, r, 'PL')) ? { objetivo: r, dist: 0, op: [{ a: r, ataca: true, asedio: true, t }] } : null;
      }
      const suma = (t) => { // convertiría un asedio pasivo en agresivo
        const k = o.objetivo; if (!(S.sitio[k] && S.sitio[k].b === 'PL')) return false;
        return this.agresivo(W.sumar(W.enGuerraDe(S, W.enCampo(S, k, 'S')), t), W.valorDefensa(S, k, 'PL'));
      };
      const op = [];
      for (const v of W.haciaRegion(r, o.objetivo)) {
        if (W.hayUnidades(S, v, 'PL')) {
          const t = W.enGuerraDe(S, T);
          if (W.nU(t) && lider(t) && vale(t) && this.agresivo(t, W.valorDefensa(S, v, 'PL'))) op.push({ a: v, ataca: true, t });
        } else { const t = this.tropaPara(r, v, { C, cumple: (x) => vale(x) || suma(x) }); if (t) op.push({ a: v, ataca: false, t }); }
      }
      return op.length ? { objetivo: o.objetivo, dist: o.dist, op } : null;
    }
    moviles() { return this.memo('ms', () => [...W.ejercitos(this.S, 'S'), ...Object.keys(this.S.sitio).filter((r) => this.S.sitio[r].b === 'S')].filter((r) => this.movil(r))); }
    // Ejército pasivo junto a un objetivo, o que lo asedia
    junto(r, k) { return D[r][k] <= 1; }
  }
  W.analizar = (S) => new Analisis(S);

  // Mayor valor con menos bajas: valor de una tropa cualquiera de la Sombra donde está.
  W.valorEn = (S, r) => W.valorTropa(S, W.tropaEn(S, r, 'S'), { movil: true });
  W.objetivos = (S) => W.analizar(S).objetivos().filter((k) => W.ASENTAMIENTOS[k]);
  W.sombraEnGuerra = (S) => W.OSCURAS.some((n) => W.enGuerra(S, n));
  W.daVictoria = (S, k) => !!W.ASENTAMIENTOS[k] && W.ASENTAMIENTOS[k].bando === 'PL' && S.asent[k].dueno === 'PL' && W.pv(S, 'S') + W.ASENTAMIENTOS[k].pv >= 10;
})(typeof window !== 'undefined' ? (window.WOTR = window.WOTR || {}) : (globalThis.WOTR = globalThis.WOTR || {}));
