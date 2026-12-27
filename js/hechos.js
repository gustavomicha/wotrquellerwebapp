// Lo único que la app le pregunta al jugador: cosas de la mesa que no puede calcular.
(function (W) {
  const H = (W.HECHOS = {});
  const def = (id, txt, o = {}) => (H[id] = { txt, dep: [], tipo: 'sn', ...o });
  // Solo si no cargó sus dados.
  def('voluntad', '¿Te queda algún dado de Voluntad del Oeste?', { dep: ['dadosPL'], auto: (S) => (S.pl.quedan === 0 ? false : S.pl.voluntad === null ? undefined : S.pl.voluntad > 0) });
})(typeof window !== 'undefined' ? (window.WOTR = window.WOTR || {}) : (globalThis.WOTR = globalThis.WOTR || {}));
