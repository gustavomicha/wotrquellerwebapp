// Fronteras del tablero (las negras gruesas no se cruzan y no figuran) y objetivo desde cada región.
(function (W) {
  // Cada frontera está una sola vez: región: vecinas que todavía no aparecieron.
  const F = {
    eredluinnorte: 'eredluin evendim', eredluin: 'evendim colinastorre puertos', forlindon: 'puertos', puertos: 'colinastorre harlindon', harlindon: 'eredluinsur',
    colinastorre: 'evendim comarca eredluinsur', evendim: 'comarca arnor quebradasnorte gamos', arnor: 'angmar landasetten quebradasnorte', angmar: 'montegram landasetten',
    montegram: 'gundabad landasetten', gundabad: 'nidoaguilas', landasetten: 'bosquetrolls colinasviento quebradasnorte', quebradasnorte: 'colinasviento bree gamos',
    bree: 'gamos colinasviento quebradassur', gamos: 'comarca quebradassur bosqueviejo cardolan', colinasviento: 'bosquetrolls quebradassur',
    quebradassur: 'bosquetrolls acebeda cardolan tbnorte', bosquetrolls: 'rivendel vadosbruinen acebeda', rivendel: 'vadosbruinen', vadosbruinen: 'acebeda pasoalto',
    pasoalto: 'puertatrasgos', puertatrasgos: 'antiguovado', acebeda: 'moria tbnorte', moria: 'tbnorte vallesombrio', nidoaguilas: 'carroca antiguovado',
    antiguovado: 'carroca rhosgobel camposgladios', camposgladios: 'vallesombrio rhosgobel vsanduin', vallesombrio: 'lorien vsanduin vmanduin parth', lorien: 'parth',
    parth: 'vmanduin pardasocc estemnet fangorn', fangorn: 'estemnet oestemnet vadosisen', carroca: 'rhosgobel bnseptentrional bnoccidental viejocamino',
    rhosgobel: 'vsanduin viejocamino estrechos', vsanduin: 'vmanduin estrechos dolguldur', vmanduin: 'pardasocc dolguldur', dolguldur: 'pardasocc pardasori bnmeridional bnoriental estrechos',
    bnmeridional: 'bnoriental rhovseptentrional rhovmeridional pardasori', bnoriental: 'estrechos viejocamino rhovseptentrional', estrechos: 'viejocamino',
    viejocamino: 'bosque bnoccidental rhovseptentrional valle', bnoccidental: 'bnseptentrional bosque', bnseptentrional: 'brezal bosque', brezal: 'bosque erebor valle', bosque: 'valle',
    erebor: 'valle colinashierro', colinashierro: 'valle vallecarnen rhuneste', valle: 'vallecarnen rhovseptentrional', vallecarnen: 'rhuneste rhunnorte vallecelduin rhovseptentrional',
    vallecelduin: 'rhovseptentrional rhovmeridional dorwseptentrional rhunnorte', rhovseptentrional: 'rhovmeridional', rhovmeridional: 'dorwseptentrional dorwmeridional nadie pardasori',
    dorwseptentrional: 'dorwmeridional rhunnorte', dorwmeridional: 'nadie rhunsur ceniza', nadie: 'pardasori emynori dagorlad ceniza', pardasori: 'pardasocc emynori emynocc',
    pardasocc: 'emynocc estemnet', emynocc: 'emynori estemnet cienaga druadan', emynori: 'dagorlad cienaga ithiliennorte', cienaga: 'ithiliennorte druadan osgiliath',
    ithiliennorte: 'dagorlad osgiliath ithiliensur minasmorgul', dagorlad: 'ceniza morannon', ceniza: 'rhunsur', rhunsur: 'rhuneste', rhunnorte: 'rhuneste',
    morannon: 'gorgoroth', gorgoroth: 'baraddur minasmorgul nurn', minasmorgul: 'ithiliensur', osgiliath: 'druadan minastirith lossarnach pelargir ithiliensur harondoroeste',
    druadan: 'folde estemnet minastirith', minastirith: 'lossarnach', lossarnach: 'pelargir', pelargir: 'lamedon harondoroeste', lamedon: 'dolamroth erech', dolamroth: 'erech anfalas',
    erech: 'anfalas', anfalas: 'andrast', andrast: 'druwaith', druwaith: 'enedwaith quebradarohan vadosisen', enedwaith: 'minhiriath tharbad tbsur quebradarohan',
    quebradarohan: 'tbsur orthanc vadosisen', orthanc: 'vadosisen', tbsur: 'tbnorte tharbad', tbnorte: 'tharbad cardolan', tharbad: 'cardolan minhiriath',
    cardolan: 'bosqueviejo minhiriath eredluinsur', minhiriath: 'eredluinsur', eredluinsur: 'comarca bosqueviejo', bosqueviejo: 'comarca',
    vadosisen: 'oestemnet helm', helm: 'oestemnet', oestemnet: 'estemnet edoras folde', edoras: 'folde', folde: 'estemnet',
    umbar: 'cercanoharad harondoroeste', cercanoharad: 'harondoroeste harondoreste lejanoharad khand', lejanoharad: 'khand', harondoreste: 'harondoroeste ithiliensur', harondoroeste: 'ithiliensur',
  };
  const V = (W.VECINAS = {});
  for (const k of [...Object.keys(W.ASENTAMIENTOS), ...Object.keys(W.VILLAS), ...Object.keys(W.REGIONES)]) V[k] = [];
  for (const [a, l] of Object.entries(F)) for (const z of l.split(' ')) { if (!V[a] || !V[z] || V[a].includes(z)) throw new Error(`Mapa: ${a}-${z}`); V[a].push(z); V[z].push(a); }

  // Distancias entre todas las regiones, sin mirar tropas (las fronteras negras no se cruzan).
  const D = (W.DIST = {});
  for (const de in V) { const d = (D[de] = { [de]: 0 }), c = [de]; for (const k of c) for (const v of V[k]) if (d[v] === undefined) { d[v] = d[k] + 1; c.push(v); } }
  W.haciaRegion = (r, t) => V[r].filter((v) => D[v][t] === D[r][t] - 1);
  // ¿Algún camino más corto de la Comunidad a Mordor pasa por un Baluarte de la Sombra que está a 2 de Avance o menos, o que ya pasó?
  const FIN = ['morannon', 'minasmorgul'];
  W.metasMordor = (L) => { const n = Math.min(...FIN.map((k) => D[L][k])); return FIN.filter((k) => D[L][k] === n); };
  W.rutaPorBaluarte = function (S) {
    const L = S.com.lugar; if (W.enMordor(S)) return false;
    const metas = W.metasMordor(L), n = D[L][metas[0]];
    return Object.keys(W.ASENTAMIENTOS).some((b) => W.esBaluarte(b) && S.asent[b].dueno === 'S' && D[L][b] <= S.com.avance + 2 && metas.some((m) => D[L][b] + D[b][m] === n));
  };
  // Con su Avance, ¿la Comunidad sigue fuera de Mordor? Se cuenta desde la figura por el camino más corto.
  W.fueraMordor = (S) => !W.enMordor(S) && S.com.avance <= D[S.com.lugar][W.metasMordor(S.com.lugar)[0]];
})(typeof window !== 'undefined' ? (window.WOTR = window.WOTR || {}) : (globalThis.WOTR = globalThis.WOTR || {}));
