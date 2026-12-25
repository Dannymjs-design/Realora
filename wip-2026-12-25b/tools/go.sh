#!/bin/bash
# go.sh <version> <title> <body.md>  — pushes wt-rel, opens the PR, squash-merges it, merges main back. Only after the first test.
set -e
S=/tmp/claude-0/s/146292039528/scratchpad; cd ${W:-$S/r5/wt-rel181}; V=$1; T=$2; B=$3
[ -z "$(git status --porcelain)" ] || { echo dirty; exit 1; }
git fetch -q origin main; git merge-base --is-ancestor origin/main HEAD || { echo "main moved: merge it first"; exit 1; }
O=$(gh api 'repos/Dannymjs-design/Realora/pulls?state=open' --jq '[.[]|select(.head.ref|startswith("claude/awesome"))|.number]|join(" ")'); [ -z "$O" ] || { echo "the other session has PR $O open: wait"; exit 1; }
grep -q "@version      $V$" real-predictor.user.js; node --check real-predictor.user.js; git push -q origin HEAD:claude/trusting-planck-srvx91
python3 - "$V" "$T" "$B" <<'P' > $S/r7/ship/pr.json
import sys,json
b=open(sys.argv[3],encoding='utf-8').read().rstrip()+"\n\n🤖 Generated with [Claude Code](https://claude.com/claude-code)\n\nhttps://claude.ai/code/session_01MsNhb7L3rfydTdRh9A6xej\n"
print(json.dumps({'title':f'{sys.argv[1]}: {sys.argv[2]}','head':'claude/trusting-planck-srvx91','base':'main','body':b}))
P
N=$(gh api repos/Dannymjs-design/Realora/pulls --input $S/r7/ship/pr.json --jq .number); H=$(git rev-parse HEAD); sleep 3
gh api -X PUT repos/Dannymjs-design/Realora/pulls/$N/merge -f merge_method=squash -f sha=$H -f commit_title="$V: $T (#$N)" -f commit_message="Co-Authored-By: Claude Opus 5.6 <noreply@anthropic.com>
Claude-Session: https://claude.ai/code/session_01MsNhb7L3rfydTdRh9A6xej" --jq '[.merged,.sha]|@tsv'
git fetch -q origin main; git diff --quiet origin/main HEAD && echo "main = ours"; git merge -q --no-edit origin/main; git push -q origin HEAD:claude/trusting-planck-srvx91
for c in 7815165 7fe08dc d5b5e4a; do git merge-base --is-ancestor $c HEAD || echo "LOST $c"; done
sleep 12; echo "PR $N live: $(curl -s https://raw.githubusercontent.com/Dannymjs-design/Realora/main/real-predictor.user.js | grep -m1 @version)"
