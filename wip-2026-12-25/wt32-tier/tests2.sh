#!/bin/bash
# the tests this step touches, one after another; output in the folder
cd /tmp/claude-0/s/146292039528/scratchpad/r5/wt32-tier; export NODE_PATH=/home/user/Realora/node_modules; O=/tmp/claude-0/s/146292039528/scratchpad/r13/build/wt32-tier/tests/again; mkdir -p $O
for t in "$@"; do s=$(date +%s); timeout 900 node tests/$t.js > $O/$t.txt 2>&1; r=$?; echo "$t exit $r $(( $(date +%s) - s ))s $(grep -c '^WRONG\|^ *WRONG' $O/$t.txt) wrong · $(tail -1 $O/$t.txt | cut -c1-160)"; done
