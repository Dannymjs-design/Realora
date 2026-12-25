#!/bin/bash
# heavy.sh <command…> : one of four places for a long run (tests, replay, browser, preview), in turn. Runs it at a low priority.
# Whoever is next holds the turnstile until a place is free; the others wait at the turnstile in the order they came.
# PRIO=1 (the lead's release tests alone) goes past the turnstile.
L=/tmp/claude-0/s/146292039528/scratchpad/r13/build
W=0.1
if [ -z "$PRIO" ]; then
  W=0.5
  exec 8>"$L/.turnstile"
  flock 8
fi
while :; do
  for i in 1 2 3 4; do
    exec 9>"$L/.slot$i"
    if flock -n 9; then
      if [ -z "$PRIO" ]; then flock -u 8; exec 8>&-; fi
      nice -n 5 "$@"
      exit $?
    fi
  done
  sleep $W
done
