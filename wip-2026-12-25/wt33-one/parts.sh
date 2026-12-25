#!/bin/bash
# parts.sh <out> <n> <sports|all> <script…> : parts.js on each script in one place of heavy.sh
S=${SCR:-/tmp/claude-0/s/146292039528/scratchpad}; W=${W:-$S/r13/build/wt33-one}; O=$1; N=$2; P=$3; shift 3; export NODE_PATH=/home/user/Realora/node_modules; mkdir -p $O
for f in "$@"; do b=$(basename $(dirname $f))_$(basename $f .js); a=""; [ "$P" = all ] || a="--sp=$P"; t0=$(date +%s); node $W/parts.js --file=$f --n=$N $a --json=$O/$b.json > $O/$b.txt 2>&1; echo "$b rc=$? $(( $(date +%s) - t0 ))s" >> $O/ALL.txt; done; echo "done $(date +%T)" >> $O/ALL.txt
