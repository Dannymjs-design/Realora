# Projection lab: progress

Branch `claude/projection-lab`. Nothing merges to main until the owner says "merge".

## The bench
- Baseline: main 1.89.0, commit 11d4122, script md5 `15446311e8a8ab5d3d9f6e7e1f90617b` (0 CR characters, autocrlf false). A frozen copy: `realora-lab-data/frozen/main-1.89.0.user.js`.
- PC: 20 logical cores, 48 GB RAM fitted (16+16+8+8), about 24 GB free at the start. Node 24.19.0.
- Data folder (never in the repo): `C:\Users\danny\realora-lab-data`; logs in `logs`.
- The Dec 28 recording: `C:\Users\danny\realora-swarm` is there but empty. Until there is another recording, the replay can't be held against what a live panel showed.
- puppeteer and playwright both start Chrome on this PC.

## Phase 0
| step | state |
|---|---|
| accounts, commit identity, branch, folders | done |
| unit tests on untouched main | running (`logs/unit-main-1.89.0.txt`) |
| browser tests on untouched main | not started |
| season download to Dec 23 | running (`logs/fetch-days.txt`, `fetch-dry.txt`, `fetch-all.txt`) |
| split, recon, check_leak, check_pline | waits for the download |
| same build twice = same numbers; do-nothing change = 0; worse build caught; planted future caught | not started |

## To resume (Git Bash, in the clone)
```
export WORK=C:/Users/danny/realora-lab-data
RP_JOBS=10 node tests/run_all.js unit > $WORK/logs/unit-main-1.89.0.txt 2>&1
node tools/replay/fetch.js days --to=2026-12-23 && node tools/replay/fetch.js all --to=2026-12-23   # resumes; what is kept is not asked again
node tools/replay/split.js && node tools/replay/recon.js all all --pb --jobs=3
node tools/replay/check_leak.js 40 && node tools/replay/check_pline.js
```
