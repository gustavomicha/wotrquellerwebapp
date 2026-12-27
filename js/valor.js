// Valor de un ejército según el glosario de Queller.
(function (W) {
  // e: {reg, eli, lid, capitan (Capitanes del Oeste), lugar: 'abierto'|'fortificado'|'baluarte', defiende, salida}
  // lid = puntos de Liderazgo. Con movil:true, quien llama ya debe haber descontado a Saruman.
  W.valor = function (e) {
    const n = Math.max, reg = e.reg || 0, eli = e.eli || 0, cap = e.capitan || 0, unidades = reg + eli;
    if (!unidades) return 0;
    let pg = reg + 2 * eli;
    const resto = Math.min(5, unidades + cap) + Math.min(5, unidades, e.lid || 0) + cap;
    if (e.defiende && e.lugar === 'baluarte') {
      // x1,5 solo sobre los puntos de golpe de las cinco unidades más fuertes; el resto suma sin multiplicar.
      const e5 = Math.min(5, eli), r5 = Math.min(5 - e5, reg), pg5 = 2 * e5 + r5;
      return Math.floor((pg5 + resto) * 1.5) + (pg - pg5);
    }
    let v = pg + resto + (e.defiende && e.lugar === 'fortificado' ? 1 : 0);
    if (e.salida) v = Math.floor(v / 2);
    return n(0, v);
  };
})(typeof window !== 'undefined' ? (window.WOTR = window.WOTR || {}) : (globalThis.WOTR = globalThis.WOTR || {}));
