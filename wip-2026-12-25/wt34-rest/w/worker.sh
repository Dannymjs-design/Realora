#!/bin/bash
# worker.sh: holds one of the machine's places while there is work of mine in w/q (one command a file, oldest first), then lets it go
Q=/tmp/claude-0/s/146292039528/scratchpad/r13/build/wt34-rest/w/q; export NODE_PATH=/home/user/Realora/node_modules
while :; do f=$(ls $Q/*.todo 2>/dev/null | head -1); [ -z "$f" ] && { sleep 1; f=$(ls $Q/*.todo 2>/dev/null | head -1); [ -z "$f" ] && exit 0; }
 b=${f%.todo}; mv $f $b.run 2>/dev/null || continue; a=$(date +%s); bash $b.run > $b.log 2>&1; r=$?; echo "$(basename $b) rc $r $(( $(date +%s)-a ))s" >> $Q/done.txt; mv $b.run $b.done; done
