#!/bin/bash
# mine.sh <command…>: one of MY two places, then one of the machine's four (heavy.sh)
L=/tmp/claude-0/s/146292039528/scratchpad/r13/build/wt34-rest/w
while :; do for i in 1 2; do exec 8>"$L/.mine$i"; if flock -n 8; then /tmp/claude-0/s/146292039528/scratchpad/r13/heavy.sh "$@"; exit $?; fi; done; sleep 2; done
