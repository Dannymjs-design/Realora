#!/bin/bash
# Keeps the unfinished steps in the branch's history: their commits as parents (tree unchanged), then the notes and scripts added and taken out again.
set -e
S=/tmp/claude-0/s/146292039528/scratchpad; cd $S/r5/wt-rel181; [ -z "$(git status --porcelain)" ] || { echo dirty; exit 1; }
T0=$(git rev-parse HEAD^{tree})
TR="Co-Authored-By: Claude Opus 5.6 <noreply@anthropic.com>
Claude-Session: https://claude.ai/code/session_01MsNhb7L3rfydTdRh9A6xej"
for b in wt30-tools wt31-keep wt32-tier wt33-one wt34-rest wt35-lead wt36-chance; do
  c=$(git -C $S/r5/$b rev-parse HEAD); [ -z "$(git -C $S/r5/$b status --porcelain)" ] || echo "note: $b has uncommitted files"
  git merge -q -s ours --no-edit -m "Keep $b as it stood on Dec 25 2026 (unfinished, nothing of it is in the tree)" -m "$TR" $c
done
git merge-base --is-ancestor 457f41d HEAD || { echo "457f41d is not in the history"; exit 1; }
[ "$(git rev-parse HEAD^{tree})" = "$T0" ] || { echo "tree moved"; exit 1; }
D=wip-2026-12-25; mkdir $D; python3 $S/r13/resume_public.py $S/r13/RESUME.md $D/RESUME.md; mkdir $D/tasks; cp $S/r13/build/BUILD.md $S/r13/build/S0.md $S/r13/build/S1.md $S/r13/build/S2.md $S/r13/build/S3a.md $S/r13/build/S3b.md $S/r13/build/S4.md $D/tasks/; cp $S/r13/data/BASELINE.md $D/tasks/
for b in wt30-tools wt31-keep wt32-tier wt33-one wt34-rest wt35-lead wt36-chance; do
  mkdir $D/$b; cp $S/r13/build/$b/NOTES.md $D/$b/
  (cd $S/r13/build/$b/keep && find . -type f \( -name '*.js' -o -name '*.py' -o -name '*.sh' -o -name 'RULE.md' -o -name 'DESIGN.md' -o -name 'summary.txt' -o -name 'tests_to_run.txt' \) ! -name 'his_*' ! -path './out/*' ! -path '*/queue/*' -size -80k | while read f; do mkdir -p "$S/r5/wt-rel181/$D/$b/$(dirname "$f")"; cp "$f" "$S/r5/wt-rel181/$D/$b/$f"; done)
done
mkdir $D/held; cp $S/r12/pageO/held/a_props.patch $S/r12/pageO/held/b_rows.patch $D/held/
du -sh $D; find $D -type f | wc -l; grep -rlE "/9j/|playerBoxScores\":\[" $D | head
