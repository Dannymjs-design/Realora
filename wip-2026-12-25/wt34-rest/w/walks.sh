#!/bin/bash
cd "$(dirname "$0")"; export NODE_PATH=/home/user/Realora/node_modules
for sp in nhl nfl ncaaf nba wnba ncaam ncaaw soccer; do RP_FILE=/tmp/claude-0/s/146292039528/scratchpad/r13/build/base18452.js SP=$sp node walk.js walk-base-$sp.txt; RP_FILE=$PWD/moved.js SP=$sp node walk.js walk-moved-$sp.txt; cmp walk-base-$sp.txt walk-moved-$sp.txt && echo "$sp SAME $(wc -l < walk-base-$sp.txt) lines"; done
