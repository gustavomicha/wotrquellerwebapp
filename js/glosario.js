// Diccionario de reglas: cada término se explica al tocarlo en una pregunta u orden.
// re: cómo aparece escrito en los textos. d: párrafos (texto o función del estado).
(function (W) {
  const lista = (l) => l.join(', ').replace(/, ([^,]*)$/, ' y $1');
  // Objetivos de hoy, separados como los piensa Queller.
  W.objetivosTexto = (S) => {
    const o = W.objetivos(S), n = (k) => W.ASENTAMIENTOS[k].n;
    const bal = o.filter((k) => W.ASENTAMIENTOS[k].tipo === 'baluarte').map(n), ciu = o.filter((k) => W.ASENTAMIENTOS[k].tipo !== 'baluarte').map(n);
    return [bal.length ? `Baluartes: ${lista(bal)}.` : '', ciu.length ? `Ciudades: ${lista(ciu)}.` : ''].filter(Boolean).join(' ') || 'Ninguno.';
  };
  const G = (W.GLOSARIO = {
    objetivo: { t: 'Objetivo', re: 'objetivos?', d: [
      'Lo que cada ejército de la Sombra quiere conquistar. Es el más cercano, contando regiones, entre todos los Baluartes en manos de los Pueblos Libres (aunque su Nación esté pasiva) y sus Ciudades, solo si la Nación está activa. También cuenta un Baluarte de la Sombra que hayas conquistado.',
      (S) => `Los de hoy. ${W.objetivosTexto(S)}`,
      'Tocá un ejército de la Sombra en el mapa para ver el suyo. Si dos están a la misma distancia, mirá «Desempate entre objetivos».'] },
    desempate: { t: 'Desempate entre objetivos', re: 'Desempate entre objetivos', d: ['Cuando un ejército tiene dos objetivos a la misma distancia, elige en este orden:'], ol: [
      'Un Baluarte de la Sombra que hayas conquistado', 'Un ejército tuyo que crea una amenaza', 'Un Baluarte sin asediar: primero de una Nación En Guerra, después activa, después pasiva', 'Una Ciudad: primero de una Nación En Guerra, después activa', 'La guarnición de menor valor'] },
    cercano: { t: 'Distancia y camino más corto', re: 'más cercano|camino más corto|alejarse|alejar(?:te|lo)?|aleja', d: [
      'Contá regiones por el camino más corto. Las líneas negras gruesas no se pueden cruzar; los ríos, sí. Se cuenta aunque el ejército todavía no pueda entrar en otra Nación.',
      'Un ejército no se aleja si, después de moverse, su objetivo más cercano queda a la misma distancia o a menos. Puede pasar a ser otro objetivo.'] },
    movil: { t: 'Ejército móvil', re: 'ejércitos? móvil(?:es)?|no móvil|móvil(?:es)?', d: [
      'Un ejército de la Sombra es móvil si puede avanzar hacia su objetivo más cercano sin crear una amenaza y, además, cumple una de estas:'], ol: [
      'Su valor es igual o mayor que el del objetivo y el de todo lo que haya en el camino', 'Al sumarse a un asedio, hace que alcance para vencer', 'Llegó a las 10 unidades'],
      d2: ['La app hace esta cuenta sola con lo que hay en el mapa.'] },
    valor: { t: 'Valor de un ejército', re: 'mayor valor|menor valor|valor', d: ['Se suma:'], ol: [
      'Puntos de golpe: 1 por cada Regular y 2 por cada Élite', 'Dados de combate: 1 por unidad, hasta 5', 'Liderazgo, hasta 5 o la cantidad de unidades, lo que sea menor', '1 más si defiende una Ciudad o una Fortificación'],
      d2: ['Si defiende un Baluarte, se multiplica por 1,5 y se redondea hacia abajo (de los puntos de golpe, solo los de las cinco unidades más fuertes). En una salida, vale la mitad. Tocá una región del mapa para ver el valor de su ejército.'] },
    amenaza: { t: 'Amenaza', re: 'amenazas?', d: ['Un ejército tuyo que está fuera de tus Baluartes, a 2 regiones o menos de un Baluarte de la Sombra, y que vale más que su guarnición. Su Nación tiene que estar En Guerra, o activa y a un paso de estarlo. También es una amenaza un Baluarte de la Sombra que estés asediando con más fuerza.', 'La Sombra nunca hace un movimiento que cree una amenaza, salvo que la acerque a ella.'] },
    expuesto: { t: 'Objetivo expuesto', re: 'objetivos? expuestos?|expuestos?', d: ['Un objetivo de la Sombra sin tropas que lo defiendan, al que un ejército suyo puede llegar sin que nadie le corte el camino, antes de que lo alcance uno tuyo.'] },
    guerra: { t: 'Nación En Guerra', re: '(?:Naci(?:ón|ones) )?En Guerra', d: [
      'Una Nación está En Guerra cuando llega a la última casilla del Marcador Político.',
      'Mientras no lo esté, sus tropas pueden moverse y salir de sus fronteras, pero no pueden entrar en regiones de otra Nación (aunque sea aliada), ni atacar, ni reclutarse con un dado de Alistar. Sí pueden defenderse.',
      'Los Nazgûl y los Servidores no tienen esos límites.'] },
    activa: { t: 'Nación activa o pasiva', re: 'Naci(?:ón|ones) (?:activas?|pasivas?)', d: ['Las Naciones de la Sombra y los Elfos empiezan activos; el resto de los Pueblos Libres, pasivos. Una Nación pasiva puede avanzar en el Marcador Político, pero no llegar a En Guerra.', 'Se activa si un ejército enemigo entra en una de sus regiones o ataca a sus tropas, si declarás la Comunidad en una de sus Ciudades o Baluartes, o si termina ahí un Compañero que pueda activarla. En la app, la Nación pasiva aparece en gris y en cursiva.'] },
    unir: { t: 'Unir dos ejércitos', re: '(?:al )?unirse(?: a uno| a otro)?|Uní dos ejércitos', d: [
      'Mover un ejército a una región vecina donde ya hay otro de la Sombra. A Queller le sirve si al menos uno de los dos no era móvil y el resultado es un ejército móvil más, o uno de mayor valor que cualquiera de los dos.',
      'El máximo es de 10 unidades por región.'] },
    ejercito: { t: 'Dado de Ejército: dos movimientos', re: 'segundo movimiento', d: [
      'Un dado de Ejército permite mover hasta dos ejércitos distintos una región cada uno, o atacar una vez. Por eso Queller vuelve a mirar el mapa después del primer movimiento, aunque todos los dados aparezcan usados.',
      'El segundo ejército tiene que ser otro: el que ya movió se queda donde está.'] },
    asedio: { t: 'Asedio y guarnición', re: 'asedi(?:ando|an|a|o|ados?)|guarnición', d: [
      'La guarnición es el ejército que está dentro de un Baluarte o en su región. Queda asediada cuando se encierra en el Baluarte y el enemigo ocupa la región.',
      'Un ejército que asedia cuenta como adyacente a la guarnición y también a las regiones vecinas.'] },
    liderazgo: { t: 'Liderazgo', re: 'Liderazgo', d: ['Permite repetir dados fallados en combate. Cada Nazgûl suma 1 y el Rey Brujo, 2. No se puede aprovechar más que la cantidad de unidades, ni más de 5.', 'Con un dado de Personaje, la Sombra solo puede mover o atacar con un ejército que lleve un Nazgûl, un Servidor o, si Saruman está en juego, una Élite de Isengard.'] },
    busqueda: { t: 'Repeticiones en la Búsqueda', re: 'repetición en la Búsqueda|región de la Comunidad', d: ['Cuando movés la Comunidad, la Sombra repite un dado fallado por cada cosa que haya en su región: un Baluarte de la Sombra, un ejército de la Sombra y uno o más Nazgûl. Por eso Queller intenta llevar ahí un ejército y un Nazgûl.', 'La región es la de la figura en el tablero, aunque el Avance indique que ya caminó más.'] },
    estrategia: { t: 'Estrategia de la Sombra', d: ['Queller juega cada turno con una de dos. Con la de Corrupción prefiere las cartas de Personaje y perseguir a la Comunidad. Con la Militar prefiere las de Ejército y Alistar, y conquistar.', 'La app la elige y la cambia sola.'] },
    empates: { t: 'Varias opciones iguales', d: ['Si después de mirar la lista de prioridades quedan opciones empatadas, la app elige una al azar.'] },
  });
  const conRe = Object.keys(G).filter((k) => G[k].re);
  const ORDEN = ['desempate', 'expuesto', 'movil', 'ejercito', 'busqueda', 'activa', 'guerra', 'unir', 'cercano', 'objetivo', 'valor', 'amenaza', 'asedio', 'liderazgo'];
  if (conRe.length !== ORDEN.length) throw new Error('Glosario: falta un término en ORDEN');
  const RE = new RegExp(`(?<!\\p{L})(?:${ORDEN.map((k) => `(?<${k}>${G[k].re})`).join('|')})(?!\\p{L})`, 'gu');
  // Marca la primera aparición de cada término. hace(clave, texto) devuelve el reemplazo; vistos: los ya marcados.
  W.marcarTerminos = (txt, hace, vistos = new Set()) => txt.replace(RE, (m, ...a) => {
    const g = a[a.length - 1], k = ORDEN.find((x) => g[x] !== undefined);
    if (vistos.has(k)) return m;
    vistos.add(k); return hace(k, m);
  });
})(typeof window !== 'undefined' ? (window.WOTR = window.WOTR || {}) : (globalThis.WOTR = globalThis.WOTR || {}));
