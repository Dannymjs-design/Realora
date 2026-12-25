#!/bin/bash
O=/tmp/claude-0/s/146292039528/scratchpad/r13/build/wt34-rest; export NODE_PATH=/home/user/Realora/node_modules
for sp in nfl ncaaf; do node $O/w/prep_fb.js $sp; done
