# Queller · Tablero

App para jugar a La Guerra del Anillo (2.ª edición, juego básico) contra el bot Queller. Conoce el tablero: decide todo lo de la
Sombra y vos solo cargás lo que pasa en la mesa. Es otra app que la v1 (`C:\dev\WotRapp`): no comparten partidas ni archivos.

- **Publicación:** <https://gustavomicha.github.io/wotrquellerwebapp/>, desde la rama `main` del repo `wotrquellerwebapp`.
- **Abrir en la red de casa:** `python tools/servir.py 8001`. En la PC, <http://localhost:8001>; en la tablet, la IP de la PC y `:8001`.
- **Reglas:** `node --test tests/reglas.test.js`
- **Partidas simuladas:** `sh tests/simular.sh 40` (5 grupos a la vez).
- **Si agregás o sacás archivos:** `python tools/archivos.py`, para que funcione sin conexión.
- **Criterios míos:** [INTERPRETACIONES.md](INTERPRETACIONES.md). **Plan:** [PLAN.md](PLAN.md).

El mapa es la imagen del tablero del mod de Tabletop Simulator que eligió el usuario (`img/tablero.webp`), con el contorno real de cada
región (`js/plano.js`). Se regenera con `python tools/tablero.py <imagen>`, que también compara las fronteras con `js/mapa.js`.
El resto del arte es el de la v1 (portada, texturas, dados, cartas, retratos, escudos). `tools/fichas.py` recorta las caras del mapa
y `tools/marcadores.py` saca del mod las fichas de los marcadores (Avance, Corrupción, Puntos de Victoria, Anillos, Naciones).
Las imágenes tienen derechos de autor de sus dueños.

| Archivo | Qué tiene |
|---|---|
| `js/datos.js`, `js/mapa.js`, `js/plano.js` | Naciones y Asentamientos, fronteras, dibujo del mapa |
| `js/tablero.js`, `js/analisis.js`, `js/valor.js` | Figuras en el mapa, valores, objetivos y amenazas |
| `js/planes.js`, `js/ordenes.js`, `js/diagramas.js`, `js/motor.js` | Jugadas concretas y diagramas de Queller |
| `js/cartas.js`, `js/batalla.js`, `js/turno.js` | Las 48 cartas de la Sombra, batallas y fases del turno |
| `js/dibujo.js`, `js/app.js` | Pantallas |
| `js/ayuda.js`, `js/glosario.js` | Sección «Reglas» y palabras que se explican al tocarlas |
