#!/bin/bash
# tests.sh <out dir> [names…] : the unit tests this step touches, one after the other, each through heavy.sh (one place a core), each with its last line
S=${SCR:-/tmp/claude-0/s/146292039528/scratchpad}; W=${WT:-$S/r5/wt33-one}; O=$1; shift; mkdir -p $O; export NODE_PATH=/home/user/Realora/node_modules
L="$@"; [ -z "$L" ] && L="v180_home_guard v187_live_proj v171_sx_engine v172_sx_silent v172_sx_engine v173_sx_model v18450_twice v185_home_proj v188_live_sum v188_live_parts v1840a v1840b v141 v170n v129_track v169h1 v170a v170d look wiring"
for t in $L; do s=$(date +%s); $S/r13/heavy.sh timeout 1500 node $W/tests/${t}_unit.js > $O/$t.txt 2>&1; r=$?; echo "$t rc=$r $(( $(date +%s)-s ))s :: $(tail -1 $O/$t.txt | cut -c1-160)"; done
