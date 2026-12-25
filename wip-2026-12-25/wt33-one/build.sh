#!/bin/bash
# build.sh : the worktree's script from HEAD's by the four patches, in the order they are committed; each stage kept as s1.js … s4.js
S=${SCR:-/tmp/claude-0/s/146292039528/scratchpad}; W=${W:-$S/r13/build/wt33-one}; R=${WT:-$S/r5/wt33-one}/real-predictor.user.js; cp $S/r13/build/base18452.js $R; i=1
for p in p1 p2 p4 p3 ${EXTRA}; do python3 $W/patch/$p.py || exit 1; node --check $R || exit 1; cp $R $W/s$i.js; echo "s$i ($p) $(( $(stat -c %s $R) - $(stat -c %s $S/r13/build/base18452.js) )) bytes over the base"; i=$((i+1)); done
