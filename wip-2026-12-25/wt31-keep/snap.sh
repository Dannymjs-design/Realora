#!/bin/bash
# snap.sh <name>: the worktree as it stands, copied to snap/<name>, so tests go on running on it while the worktree is changed.
K=/tmp/claude-0/s/146292039528/scratchpad/r13/build/wt31-keep; W=/tmp/claude-0/s/146292039528/scratchpad/r5/wt31-keep
mkdir -p $K/snap/$1 && cd $W && tar cf - --exclude=.git --exclude=preview . | tar xf - -C $K/snap/$1 && echo "snap $1: $(md5sum < $K/snap/$1/real-predictor.user.js)"
