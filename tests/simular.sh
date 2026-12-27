#!/bin/sh
# Simulaciones en paralelo: 4 grupos normales y 2 con tableros mezclados. sh tests/simular.sh [partidas por grupo] [semilla]
cd "$(dirname "$0")/.." || exit 1
N=${1:-40}; D=${2:-1}; O=$(mktemp -d)
for i in 1 2; do node tests/simulacion.js $N $((D+i*1000)) > $O/n$i & done
for i in 3 4 5; do node tests/simulacion.js $N $((D+i*1000)) mezcla > $O/m$i & done
wait; cat $O/n1 $O/m3; for f in n2 m4 m5; do echo "== $f"; grep -A5 -E "FALLA|fallas,|^nunca|^cartas nunca" $O/$f | cut -c1-900; done; rm -r $O
