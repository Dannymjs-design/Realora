#!/bin/bash
# q.sh <name> <command line>: puts a command in my queue and sees that a worker (two at most) is waiting for a place or running
W=/tmp/claude-0/s/146292039528/scratchpad/r13/build/wt34-rest/w; Q=$W/q; n=$(cat $Q/n 2>/dev/null || echo 100); n=$((n+1)); echo $n > $Q/n; echo "$2" > $Q/$n-$1.todo
c=$(ps -eo args | grep "heavy.sh $W/worker.sh" | grep -v grep | wc -l); [ $c -lt ${MAXW:-2} ] && (setsid /tmp/claude-0/s/146292039528/scratchpad/r13/heavy.sh $W/worker.sh > /dev/null 2>&1 &); echo "$n-$1 queued, workers $c"
