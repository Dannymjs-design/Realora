#!/bin/bash
# arm.sh <nfl|ncaaf> <fit|kept|dec|few> <script> <out name> [<base out name>] — one arm of run3p on the games of a set (games.json: fit = 1.84.7's fitted games, kept = its own unseen ones, dec = every one it was not fitted on)
S=/tmp/claude-0/s/146292039528/scratchpad; O=$S/r13/build/wt34-rest; export WORK=$O/work BF=$S/r13/data/work/bf RECON_CACHE=$O/rc NODE_PATH=/home/user/Realora/node_modules TZ=UTC
ids=$(python3 - "$1" "$2" <<'P'
import json,sys
d=json.load(open('/tmp/claude-0/s/146292039528/scratchpad/r13/build/wt34-rest/w/games.json'))[sys.argv[1]]; held=set(json.load(open('/tmp/claude-0/s/146292039528/scratchpad/r13/data/HOLDOUT.json'))['sports'][sys.argv[1]]['games']); bf=[str(x) for x in d['bf']]; old=set(map(str,d['old'])); new=set(map(str,d['new']))
L={'fit':[x for x in bf if x in old],'few':[x for x in bf if x in old][::9],'kept':[x for x in bf if x in new],'dec':[x for x in bf if x not in old],'dec3':[x for x in bf if x not in old][::3],'fit2':[x for x in bf if x in old][::2],'few3':[x for x in bf if x in old][::12]}[sys.argv[2]]
assert not held&set(L); print(','.join(L))
P
)
x=(); [ -n "$5" ] && x=(--priorFrom=$O/out/$5.json --lines=$O/out/$5.json)
a=$(date +%s); node --max-old-space-size=3500 $O/run3p.js --sport=$1 --set=all --only=$ids $([ $1 = nhl ] || echo --noteam) --nototals --pstep=${PSTEP:-300} --jobs=1 --file=$3 --out=$O/out/$4.json "${x[@]}" > $O/out/$4.log 2>&1; echo "$4 rc $? $(( $(date +%s)-a ))s $(tail -1 $O/out/$4.log | cut -c1-200)"
