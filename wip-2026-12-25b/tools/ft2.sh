#!/bin/bash
# ft2.sh <worktree> <outdir> <tests…> : the first tests of a version, two at a time, each through the queue
cd $1; O=$2; shift 2; mkdir -p $O; rm -f $O/*
export NODE_PATH=/home/user/Realora/node_modules PUPPETEER_EXECUTABLE_PATH=/opt/pw-browsers/chromium-1243/chrome-linux64/chrome O
printf '%s\n' "$@" | xargs -P 2 -I{} bash -c 'PRIO=1 /tmp/claude-0/s/146292039528/scratchpad/r13/heavy.sh timeout 1500 node tests/{}.js > $O/{}.out 2>&1; echo "{} exit $?" >> $O/done'
