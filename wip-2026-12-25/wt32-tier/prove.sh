#!/bin/bash
# the port's proof: (1) same.js, pre.margin / a / h / T at full precision, this script against the frozen candidate; (2) pre.js, the numbers as the panel makes them (points with overtime's part, the price at the start), base, this script, the frozen candidate
S=/tmp/claude-0/s/146292039528/scratchpad; B=$S/r13/build/wt32-tier; T=$S/r5/wt32-tier; export WORK=$S/r13/data/work NODE_PATH=/home/user/Realora/node_modules; cd $B/w
echo "== $(date -u +%FT%TZ)"; md5sum $T/real-predictor.user.js $B/frozen/p1.js $S/r13/build/base18452.js $T/tools/replay/asof.js $S/r13/data/w/list_ncaam.json $S/r13/data/w/list_ncaaw.json
node same.js $B/out/same_port.json $T/real-predictor.user.js $B/frozen/p1.js
for s in ncaam ncaaw; do for a in base new p1; do case $a in base) f=$S/r13/build/base18452.js;; new) f=$T/real-predictor.user.js;; p1) f=$B/frozen/p1.js;; esac; node pre.js $s $B/out/pre_${s}_$a.json --file=$f --list=$S/r13/data/w/list_$s.json; done; done
