#!/bin/bash
# one place of heavy.sh, my jobs one after another: q/*.job in name order → q/<name>.out; it leaves the place when there is nothing to do for two minutes
O=/tmp/claude-0/s/146292039528/scratchpad/r13/build/wt30-tools; export NODE_PATH=/home/user/Realora/node_modules S=/tmp/claude-0/s/146292039528/scratchpad O WORK=/tmp/claude-0/s/146292039528/scratchpad/r13/data/work RECON_CACHE=$O/cache T=/tmp/claude-0/s/146292039528/scratchpad/r5/wt30-tools; idle=0
while [ $idle -lt 40 ]; do j=$(ls $O/q/*.job 2>/dev/null | head -1); if [ -z "$j" ]; then idle=$((idle+1)); sleep 3; continue; fi; idle=0; b=${j%.job}; mv $j $b.run; { echo "start $(date +%T)"; bash $b.run; echo "exit $? $(date +%T)"; } > $b.out 2>&1; mv $b.run $b.done; done
