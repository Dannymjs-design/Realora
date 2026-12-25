#!/bin/bash
# run.sh <snap> <test…>: those tests on that snapshot, one after another, each in its turn on the machine (heavy.sh). RP_FILE is passed on.
K=/tmp/claude-0/s/146292039528/scratchpad/r13/build/wt31-keep; H=/tmp/claude-0/s/146292039528/scratchpad/r13/heavy.sh; n=$1; shift
export NODE_PATH=/home/user/Realora/node_modules GIT_DIR=/home/user/Realora/.git/worktrees/wt31-keep; mkdir -p $K/out/$n; cd $K/snap/$n || exit 1
for t in "$@"; do $H timeout 900 node tests/$t.js > $K/out/$n/$t${TAG}.txt 2>&1; r=$?; echo "$t${TAG}: exit $r · $(grep -c '^ok' $K/out/$n/$t${TAG}.txt) ok, $(grep -c '^WRONG' $K/out/$n/$t${TAG}.txt) wrong" | tee -a $K/out/$n/all.txt; done
