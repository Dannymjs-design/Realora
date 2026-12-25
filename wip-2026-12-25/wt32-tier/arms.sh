#!/bin/bash
# point 4: the tuning games minute by minute, today's script (base) and the port, each arm with its OWN pre-game numbers (the idea is in them), as p1_RULE.md runs its window
S=/tmp/claude-0/s/146292039528/scratchpad; B=$S/r13/build/wt32-tier; export WORK=$S/r13/data/work NODE_PATH=/home/user/Realora/node_modules
for s in ncaam ncaaw; do for a in base port; do f=$B/out/port.js; [ $a = base ] && f=$S/r13/build/base18452.js; node $B/w/chunk.js $s $B/out/run3_${s}_$a.json 60 --file=$f --series=30 --tape --noprops --noteam --step=30; done; done
