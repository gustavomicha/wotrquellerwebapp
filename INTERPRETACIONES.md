# Interpretaciones de la v2

Queller es de Quitch. La app sigue la versión 3.2, con las aclaraciones del borrador 3.3 del autor
(<https://github.com/Quitch/wotr-queller-bot>). Todo lo que en la v1 quedó confirmado o corregido con la 3.3 vale igual acá.
Esta lista es solo lo que decidí yo. Si algo no te cierra, decime el número.

## Ejércitos

1. **Qué ejércitos son móviles.** Uso la definición escrita: puede avanzar sin crear una amenaza y le alcanza el valor contra un
   objetivo de la misma Nación que el más cercano. Con eso, al empezar también son móviles Barad-dûr, Minas Morgul, Morannon,
   Cercano Harad y Lejano Harad, porque le ganan a Dol Amroth (9). La hoja de ayuda de Queller solo nombra Dol Guldur y Orthanc.
   **Es el punto que más cambia el juego:** hace a la Sombra más agresiva al principio.
2. **Tropas que cuentan en el valor.** Para mover, todas las que pueden ir. Para atacar, solo las de Naciones En Guerra.
3. **Juntarse contra una amenaza.** La app mira lo que se logra con un solo movimiento, no con dos.
4. **Reforzar un Baluarte amenazado.** Solo con ejércitos vecinos que suban su valor. Un Nazgûl solo no cuenta como refuerzo.
5. **Entrar en la región de la Comunidad.** Si pueden varios ejércitos, se elige al azar: el diagrama no da prioridad.
6. **Ocupar un Asentamiento vacío.** Primero el que da la victoria, después el de más Puntos de Victoria y por último el que no
   aleja al ejército de su objetivo. Si lo aleja, va una sola unidad.
7. **Empates.** Al azar, pero deshacer y volver a jugar da siempre el mismo resultado.

## Batallas

8. **Bajas de la Sombra.** Saca lo que deja al ejército con más valor.
9. **Reducir una Élite para seguir un asedio.** Solo si la estrategia es Militar o la Comunidad está en Mordor.
10. **Carta de Combate al defender.** Con varias de Estrategia que sirven, se elige al azar.

## Cartas de la Sombra donde Queller no dice cómo elegir

11. **Clima Cruel:** lleva a la Comunidad a la región vecina más lejos de Mordor. En empate, a la más cercana a un ejército de la Sombra.
12. **Terribles Encantamientos:** ataca donde tira más dados, después a un objetivo y después al ejército de menor valor.
13. **El Cuervo que Anuncia Tempestades:** retrasa a la Nación más cerca de la Guerra.
14. **La Locura de Denethor:** si hay varios Líderes en Minas Tirith, la app retira uno cualquiera.
15. **Horda del Este:** solo en Rhûn del Este, Rhûn del Sur, Khand o Lejano Harad. Primero donde ya hay tropas y después donde
    quede más cerca de un objetivo.
16. **Los Fosos de Mordor:** primero los Baluartes amenazados y después los que ya tienen tropas.
17. **Grond y Los Combatientes Uruk-hai:** el asalto dura hasta tres rondas.

## Lo que la app no hace sola

18. **Tus cartas.** La app no conoce tu mazo. Cuando juegues una, elegí «Carta de Evento» y hacé los cambios tocando el mapa.
19. **Tus cartas sobre la mesa que bloquean a la Sombra.** La app no sabe que están. Si una orden no se puede cumplir por eso,
    resolvelo en la mesa y modificá el mapa.
20. **Fronteras.** Las 232 que usa la app coinciden con las líneas de la imagen del tablero (se comprueba al generar el mapa).
21. **Puntos de Victoria a mano.** Se cuentan solos por los Asentamientos conquistados. Si los cambiás en el marcador, la app guarda esa
    diferencia aparte y la suma siempre; la Sombra la tiene en cuenta como si fueran puntos reales.
