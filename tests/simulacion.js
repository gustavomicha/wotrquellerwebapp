// node tests/simulacion.js [partidas] [primera semilla] [mezcla]
const { partida, BAT, W } = require('./jugador.js');
const N = +process.argv[2] || 100, D = +process.argv[3] || 1, c = {}, gana = {}; let mal = 0, turnos = 0; const t0 = Date.now(), err = {};
for (let i = D; i < D + N; i++) {
  try { const { S } = partida(i, { dados: i % 2 === 0, cuenta: c, mezcla: !!process.argv[4] }); const g = S.ganador ? `${S.ganador.bando}: ${S.ganador.motivo}` : 'sin final'; gana[g] = (gana[g] || 0) + 1; turnos += S.turno; } catch (e) { mal++; const k = e.message.replace(/^Partida \d+, turno \d+: /, '').slice(0, 170); if (!err[k]) { err[k] = 1; console.log('FALLA', e.message.slice(0, 700)); if (Object.keys(err).length < 4) console.log(e.stack.split('\n').filter((l) => /at /.test(l)).slice(0, 5).join('\n')); } else err[k]++; }
}
const de = (p) => Object.keys(c).filter((k) => k.startsWith(p)).sort((a, b) => c[b] - c[a]).map((k) => `${k.slice(p.length)} ${c[k]}`).join(', ');
console.log(`${N} partidas, ${mal} fallas, ${(turnos / N).toFixed(1)} turnos, ${((Date.now() - t0) / N).toFixed(0)} ms por partida`);
console.log('ganan', gana); console.log('pasos:', de('t:')); console.log('preguntas:', de('preg:') || 'ninguna'); console.log('órdenes:', de('o:')); console.log('nunca:', Object.keys(W.ORDENES).filter((o) => !c['o:' + o]).join(', ') || '-'); console.log('cartas nunca jugadas:', Object.keys(W.CARTAS).filter((k) => !c['c:' + k]).map((k) => k + ' ' + W.CARTAS[k].n).join(', ') || '-'); console.log('batalla:', BAT); console.log('jugador:', de('pl:'));
if (mal) { console.log(err); process.exitCode = 1; }
