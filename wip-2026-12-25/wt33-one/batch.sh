#!/bin/bash
# batch.sh <dir> [states] [strips] [strips0] [tests without _unit…] : one place of heavy.sh for several short runs, one after another, on <dir>/script.js
S=${SCR:-/tmp/claude-0/s/146292039528/scratchpad}; W=${W:-$S/r13/build/wt33-one}; D=$W/$1; shift; export NODE_PATH=/home/user/Realora/node_modules
for t in "$@"; do t0=$(date +%s); case $t in
  states) node $W/states.js --file=$D/script.js --v --json=$D/states.json > $D/states.txt 2>&1; r=$?; l=$(tail -1 $D/states.txt);;
  strips) node $W/strips.js --file=$D/script.js --json=$D/strips.json > $D/strips.txt 2>&1; r=$?; l=$(tail -1 $D/strips.txt);;
  strips0) node $W/strips.js --file=$S/r13/build/base18452.js --json=$W/base/strips.json > $W/base/strips.txt 2>&1; r=$?; l=$(tail -1 $W/base/strips.txt);;
  states0) node $W/states.js --file=$S/r13/build/base18452.js --v --json=$W/base/states2.json > $W/base/states2.txt 2>&1; r=$?; l=$(tail -1 $W/base/states2.txt);;
  *) RP_FILE=$D/script.js timeout 1500 node ${WT:-$S/r5/wt33-one}/tests/${t}_unit.js > $D/$t.txt 2>&1; r=$?; l=$(grep -E "checks|passed|wrong" $D/$t.txt | tail -1);; esac
  echo "$t rc=$r $(( $(date +%s) - t0 ))s :: $l" >> $D/ALL.txt; done; echo "done $(date +%T)" >> $D/ALL.txt
