#!/bin/bash
# ship.sh title bodyfile : pull request from the branch, squash-merged into main
set -e; cd /home/user/Realora; B=claude/awesome-hamilton-16jper; R=dannymjs-design/realora
git push -q -u origin $B
n=$(gh api repos/$R/pulls -f title="$1" -f head=$B -f base=main -F body=@$2 --jq .number); echo "PR $n"
sleep 4; gh api -X PUT repos/$R/pulls/$n/merge -f merge_method=squash -f commit_title="$1 (#$n)" --jq '.merged, .sha'
git fetch -q origin main; git log --oneline -1 origin/main | cat; git show origin/main:real-predictor.user.js | sed -n 4p
