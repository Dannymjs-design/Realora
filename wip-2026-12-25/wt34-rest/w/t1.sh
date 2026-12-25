#!/bin/bash
# t1.sh <tests…>: unit tests on this worktree's script (inside a worker), each: rc, seconds, last line, wrong checks
S=/tmp/claude-0/s/146292039528/scratchpad; cd $S/r5/wt34-rest; export NODE_PATH=/home/user/Realora/node_modules; O=$S/r13/build/wt34-rest/w/log; mkdir -p $O
for t in "$@"; do [ -f tests/$t.js ] || { echo "no $t"; continue; }; a=$(date +%s); timeout 1500 node tests/$t.js > $O/$t.log 2>&1; r=$?; echo "$t rc $r $(( $(date +%s)-a ))s $(tail -1 $O/$t.log | cut -c1-160)"; grep -nE "^\s*(WRONG|✗|FAIL|not ok)|: WRONG|wrong —" $O/$t.log | head -8 | cut -c1-400; done
