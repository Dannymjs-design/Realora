#!/bin/bash
# 1.70.13 — the holdout, once. Every file's md5 is logged BEFORE a game is priced. Nothing here asks Real for anything: the fresh folder is
# fetched, split (--all-hold), rebuilt (recon --pb) and checked (check_leak, check_pline) beforehand, as tools/replay/README.md says.
#   REPO=<the merged tree> CAND=<the frozen copy> NAME=<its short name> [NIGHTS="dir1 dir2 dir3"] [JOBS=3] bash holdout.sh
#   DRY=1: prints what it would run; opens nothing and writes nothing.
#   RULE: the written rule that opens these games (held.js: they are shut to every run without one); PREREG.md beside this file, known by its md5.
#   A result is never written over: a NAME already run here is refused, whatever is said; another copy in the same folder is asked for with
#   AGAIN="<the defect fixed, or the part taken out>", logged. Both results then stand side by side, each with its own GATE_<name>.md.
#   exit: gate.js's — 0 no part fails · 1 a part fails · 2 can't be judged (or this script refused to run) · 3 no part fails, but one that must
#   show a fall was not judged: it doesn't ship on this run, it waits for the confirmation.
set -euo pipefail
: "${WORK:?set WORK}" "${REPO:?the tree the tools are read from}" "${CAND:?the frozen candidate}" "${NAME:?its short name (letters and digits)}"
unset RECON_CACHE BF || true
R=$REPO/tools/replay; BASE=${BASE:-$WORK/v17012_f9.js}; SIG=${SIG:-$WORK/v11/tb/sigma.json}; F=${FRESH:-$WORK/v11/fresh/bf}; B=${OUT:-$WORK/v11/hold13}; J=${JOBS:-3}
NIGHTS=${NIGHTS:-"$WORK/v11/live/snaps $WORK/v11/live22/snaps $WORK/v11/live23/snaps"}; HERE=$(cd "$(dirname "$0")" && pwd)
RULE=${RULE:-$HERE/PREREG.md}; LOG=$B/RUNS.log; [ -z "${DRY:-}" ] || LOG=/dev/null; stop() { echo "holdout: $*" >&2; exit 2; }
go() { echo "+ $*" | tee -a "$LOG"; [ -n "${DRY:-}" ] || "$@"; }
[[ "$NAME" =~ ^[A-Za-z0-9]+$ && "$NAME" != base ]] || stop "NAME is letters and digits, and not \"base\": $NAME"
[[ -z "${AGAIN+x}" || "$AGAIN" =~ [^[:space:]] ]] || stop 'AGAIN is empty: it says why another copy is run'
# one run a copy, and one copy unless a reason is given: nothing already here is written over
others=""; for f in "$B"/A_*_*.json "$B"/B_*.json "$B"/S_*_*.* "$B"/GATE_*.*; do [ -e "$f" ] || continue; n=$(basename "$f"); n=${n%.*}; n=${n##*_}
  [ "$n" != "$NAME" ] || stop "$NAME has been run in $B ($(basename "$f")): its result stays. Another copy takes another NAME, and AGAIN=\"<why>\""
  [ "$n" = base ] || case " $others " in *" $n "*) ;; *) others="$others $n";; esac; done
[ -z "$others" ] || [ -n "${AGAIN:-}" ] || stop "$B already holds the result of:$others. A second copy is run once more only with a reason: AGAIN=\"<the defect fixed, or the part taken out>\""
[ -n "${DRY:-}" ] || mkdir -p "$B"
{ echo "== $(date -u +%FT%TZ) $NAME${AGAIN:+ — AGAIN (after$others): $AGAIN}"; md5sum "$BASE" "$CAND" "$SIG" "$HERE/PREREG.md" "$0" "$R"/*.js "$REPO/tests/_script.js"; git -C "$REPO" rev-parse HEAD; } | tee -a "$LOG"
[ "$(md5sum < "$BASE" | cut -c1-8)" = 8ab1f208 ] || { echo "holdout: the base is not 1.70.12's file" >&2; exit 2; }
[ "$(md5sum < "$SIG" | cut -c1-8)" = 0e6a6ee6 ] || { echo "holdout: sigma.json is not the one frozen" >&2; exit 2; }
# tier A — every final of the days, rebuilt from its plays
for s in nba ncaam ncaaw nhl nfl ncaaf soccer; do
  if [ -z "${DRY:-}" ] && ! node -e 'const f=process.argv[1];process.exit(require("fs").existsSync(f)&&JSON.parse(require("fs").readFileSync(f)).hold.length?0:1)' "$F/split/$s.json"; then echo "- $s: no game in the days" | tee -a "$LOG"; continue; fi
  [ -e "$B/A_${s}_base.json" ] || go node "$R/run3.js" --bf="$F" --sport=$s --set=hold --series --sigma="$SIG" --jobs=$J --rule="$RULE" --file="$BASE" --out="$B/A_${s}_base.json"
  go node "$R/run3.js" --bf="$F" --sport=$s --set=hold --series --sigma="$SIG" --jobs=$J --rule="$RULE" --file="$CAND" --priorFrom="$B/A_${s}_base.json" --lines="$B/A_${s}_base.json" --out="$B/A_${s}_$NAME.json"
done
# tier B — the recorded nights as one folder of links (a game recorded on two nights: the first night's kept, said)
if [ -z "${DRY:-}" ]; then mkdir -p "$B/nights"; for n in $NIGHTS; do [ -d "$n" ] || { echo "- no night at $n" | tee -a "$LOG"; continue; }; for g in "$n"/*/; do g=${g%/}; l="$B/nights/$(basename "$g")"; if [ -L "$l" ]; then [ "$(readlink "$l")" = "$g" ] || echo "- twice: $g left out, $(readlink "$l") kept" | tee -a "$LOG"; else ln -s "$g" "$l"; fi; done; done; fi
[ -e "$B/B_base.json" ] || go node "$R/run3.js" --rec="$B/nights" --bf="$F" --sigma="$SIG" --jobs=$J --rule="$RULE" --file="$BASE" --out="$B/B_base.json"
go node "$R/run3.js" --rec="$B/nights" --bf="$F" --sigma="$SIG" --jobs=$J --rule="$RULE" --file="$CAND" --priorFrom="$B/B_base.json" --lines="$B/B_base.json" --out="$B/B_$NAME.json"
# the verdict first, then every table (shown, never judged)
v=0; if [ -n "${DRY:-}" ]; then echo "+ node $R/gate.js $B --cand=$NAME --json=$B/GATE_$NAME.json > $B/GATE_$NAME.md"; else node "$R/gate.js" "$B" --cand="$NAME" --json="$B/GATE_$NAME.json" > "$B/GATE_$NAME.md" || v=$?; fi
[ -z "${DRY:-}" ] || { echo "+ then score3.js on each pair, into $B/S_*_$NAME.md"; echo "== dry: nothing was run"; exit 0; }
for s in nba ncaam ncaaw nhl nfl ncaaf soccer; do [ -e "$B/A_${s}_$NAME.json" ] || continue; node "$R/score3.js" "$B/A_${s}_base.json" "$B/A_${s}_$NAME.json" --file="$BASE" --json="$B/S_A_${s}_$NAME.json" > "$B/S_A_${s}_$NAME.md" || echo "- score3 $s: exit $?" | tee -a "$LOG"; done
[ ! -e "$B/B_$NAME.json" ] || node "$R/score3.js" "$B/B_base.json" "$B/B_$NAME.json" --pool --rule=stint --file="$BASE" --json="$B/S_B_$NAME.json" > "$B/S_B_$NAME.md" || echo "- score3 recorded: exit $?" | tee -a "$LOG"
echo "== gate exit $v (0 no part fails · 1 a part fails · 2 can't be judged · 3 no part fails, but one that must show a fall was not judged: it waits)" | tee -a "$LOG"; exit $v
