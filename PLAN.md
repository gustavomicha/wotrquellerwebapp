# Guerra del Anillo v2: Queller con tablero

Pedido del usuario (2026-12-27): «hacer una v2 donde se trackee el estado del mapa así hace menos preguntas […] Podría ser
otra app directamente. Lo que vos elijas. Pero la idea es que el usuario no tenga que tomar decisiones casi.»

## Decisiones
- App aparte en `C:\dev\WotRapp2`. La v1 (`C:\dev\WotRapp`, publicada) no se toca.
- Se parte de una copia del motor, cartas, imágenes y estética de la v1.
- OJO: en GitHub Pages las dos comparten origen. Usar otra clave de `localStorage` (`CLAVE`) y otro nombre de caché en
  `sw.js` (`wotr-v1` → `wotr2-…`), y no borrar cachés ajenas. Otro nombre e ícono en el manifiesto.
- Probar primero en local y publicar cambios solo cuando el usuario lo pida.
- Siguen vigentes: solo juego básico, castellano de Devir, tablet Android, un toque = zoom en cartas, la app solo tira los
  Dados de Acción de la Sombra (Búsqueda, losetas y combate en la mesa), commits sin coautoría de Claude.

## Principio
La app conoce el tablero y decide todo lo de la Sombra. Al usuario no se le pregunta nada que se pueda calcular: solo informa
lo que pasó en la mesa (sus movimientos, resultados de dados, losetas, sus cartas).
Meta medible: 0 preguntas de juicio de Queller por partida simulada (hoy ~3 por acción). Se admiten solo datos de la mesa.

## Estado nuevo
- `S.mapa[region]` = unidades por Nación `{reg, eli}`, Líderes PL por Nación, Nazgûl, Servidores, Compañeros; y sitiados aparte.
- Refuerzos disponibles y eliminados por Nación (las bajas de la Sombra vuelven a refuerzos; las de los PL no). Verificar.
- Despliegue inicial: reglamento ES págs. 16-17 (índice PDF 16). Gorgoroth 3R, Nurn 2R, Tierras Brunas N y S 1R cada una.
- Límite 10 unidades por región, 5 en un asedio; Nazgûl 8, Rey Brujo, Saruman (no sale de Orthanc), Boca.

## Trabajo
1. **Tablero** (`js/tablero.js`): estado, despliegue, mover, reclutar, bajas, asedio, captura, comprobación de legalidad
   (frontera de otra Nación si no está En Guerra, negras infranqueables, límite de apilamiento).
2. **Análisis** (`js/analisis.js`): valor, amenaza, expuesto, móvil, agresivo, fusiones, rutas. Reemplaza cada pregunta de
   `HECHOS` por una función `auto`. Móvil según 3.2/3.3: alcanza con poder contra un objetivo de la MISMA NACIÓN que el más
   cercano (en la v1 el texto está incompleto).
3. **Órdenes concretas**: cada orden elige origen, destino y figuras con las prioridades del PDF y, si empatan, al azar.
   «Mové 6 Regulares y 2 Élites de Cercano Harad a Harondor del Oeste» y botón «Hecho», que actualiza el mapa solo.
   Mantener reglas generales 4 (no crear amenaza), 6 (dejar Nazgûl y Regular con la Comunidad) y 9 (los dos movimientos juntos).
4. **Cartas de la Sombra**: las 48 con efecto sobre el tablero, calculando si se pueden jugar.
5. **Batallas**: el usuario pone impactos; la app elige carta, bajas de la Sombra, seguir, retirarse, asedio y avance.
6. **Pantalla del mapa**: tablero tocable (imagen del mod, 105 regiones). Mover = origen, figuras, destino. También reclutar,
   bajas, separar Compañeros y edición libre para efectos de cartas propias. Mostrar la orden de la Sombra marcada en el mapa.
7. **Pruebas**: hoja de ayuda de Queller (valores y objetivos iniciales), ejemplos del reglamento, partidas simuladas con
   tablero real e invariantes (nadie supera límites, no se pierden figuras, todo movimiento es legal), capturas a 800×1200.

## Preguntas de la v1 que tienen que desaparecer
amenaza, expuesto, movilAmenaza, formarMovilAmenaza, reforzarAmenazado, caminoAmenaza, reclutaAmenazado, liderazgoAsediado,
haciaExpuesto, movilObj, movilBloqueo, movilObjLider, agresivoLider, movilLiderAvanza, movilAvanza, asentVacio, asentAleja,
fusion, fusionLejos, nazgulCom, brujoMovil, brujoPuede, nazgulSueltos, bocaMovil, entraRegionCom, comJuntoSombra, reclutaExpone,
reclutaEjercito, brujoAsedia, isengardAsedia, nazgulJuntoPL, desembarco, comEnNacion y las `b…` de batalla.
Quedan como datos de la mesa: bSigue (¿seguís atacando?), bCartaPL (¿jugaste carta?), voluntad si no cargó sus dados.

## Errores de la v1 para no copiar
- `moverCom`: las repeticiones de Búsqueda cuentan la región donde está la FIGURA, no «donde termina».
- Comunidad descubierta: no puede terminar en Ciudad o Baluarte de los PL; cruzar un Baluarte de la Sombra roba otra loseta
  (reglamento ES pág. 39). Con el mapa, ofrecer solo las regiones válidas.
- Dados: imágenes ya corregidas (derechas; Ejército = estandarte, Alistar = yelmo).

## En la v1, sin publicar
Cambios locales sin commit: regiones que puede moverse un Compañero al separarse (`W.NIVEL`, `W.alcanceSeparar`). Copiarlos a la v2.

## Estado (2026-12-27)
Etapas 1 a 7 hechas y sin publicar: el 2026-12-28 el usuario frenó la publicación por el arte (repo `wotrquellerwebapp` privado, sin página). El mapa usa la imagen del tablero del mod
(pedido del usuario; antes era un esquema propio y no le gustó). El arte es el mismo de la v1, incluidos los escaneos de las cartas.
