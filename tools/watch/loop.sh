#!/bin/bash
# Snapshots one game on Real every 75 s (EVERY, seconds; 240 before — it skipped scoring runs, power plays, red cards and empty nets) until
# it has been final twice: node snap.js <PAGE> s00, s01, …  (GET only, signed out). Snapshots never overlap: one that takes longer than
# EVERY is followed by the next at once.
# usage: WORK=<folder> GID=<game id> SPORT=<sport> PAGE=<https://www.realapp.com/…> [EVERY=75] tools/watch/loop.sh [first index]
set -u
HERE=$(cd "$(dirname "$0")" && pwd); cd "${WORK:?set WORK}"
EVERY=${EVERY:-75}
i=${1:-0}; fin=0
while [ "$i" -le 400 ]; do
  d=$(printf "s%02d" "$i"); t0=$(date +%s)
  timeout 200 node "$HERE/snap.js" "$PAGE" "$d" > "$d.log" 2>&1
  st=$(GID=$GID SPORT=$SPORT D=$d node -e "const p=require('path'),i=require(p.resolve(process.env.D,'index.json')); const e=i.idx.filter(x=>new RegExp('/games/'+process.env.GID+'/sport/'+process.env.SPORT+'/feed').test(x.u)&&x.f).pop(); if(!e){console.log('nofeed');process.exit()} const g=require(p.resolve(process.env.D,e.f)).game; console.log(g.status, g.period, g.periodName, g.timeRemainingMinutes+':'+g.timeRemainingSeconds, g.awayTeamScore+'-'+g.homeTeamScore)" 2>&1)
  echo "$(date -u +%H:%M:%S) $d $st" >> loop.log
  if echo "$st" | grep -qi "final\|closed\|complete"; then fin=$((fin+1)); fi
  [ $fin -ge 2 ] && break
  i=$((i+1)); rest=$((EVERY - ($(date +%s) - t0))); [ "$rest" -gt 0 ] && sleep "$rest"
done
echo done >> loop.log
