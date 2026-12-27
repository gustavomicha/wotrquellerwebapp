const p = require('path'), fs = require('fs');
for (const f of ['datos', 'cartas', 'estado', 'valor', 'mapa', 'tablero', 'analisis', 'hechos', 'planes', 'ordenes', 'diagramas', 'motor', 'turno', 'batalla', 'glosario']) { const r = p.join(__dirname, '..', 'js', f + '.js'); if (fs.existsSync(r)) require(r); }
module.exports = globalThis.WOTR;
