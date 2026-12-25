# Step 0, the tools: where it stands (paused Fri Dec 25 2026, 20:40 UTC, on the lead's word)

Branch `wt30-tools`, on 1.84.52 (`bb9b746`). Two commits: `90d2fd9` (the shut games, done) and `af38398` (WIP). Worktree `S/r5/wt30-tools`.
`real-predictor.user.js` is untouched: 0 bytes. No job of mine is running. Not pushed.
S = `/tmp/claude-0/s/146292039528/scratchpad`, O = `S/r13/build/wt30-tools`. The task is `S/r13/build/S0.md`, the rules `S/r13/build/BUILD.md`.

## What stands

| Part of S0 | Files | Checked how |
|---|---|---|
| 1 the shut games | `held.js`, `held.json`, the guards | `v230_held_unit` 27 checks, 0 wrong (27 wrong on the old kit). The older replay tests passed then too: v1705 15, v1790 56, v1790ta 43, v1850 13, v187 22. They have NOT been run since part 2 changed measure, run3, score3 and settled |
| 2 quarters | `run3.js --parts` | Against the data worker's rows, same script (1.84.48), same games: all the same in six sports (below). Soccer and WNBA not run |
| 2 bands, slopes, low lines | `honest.js` | Women's college and soccer: 5,395 figures against his grade files, 0 differ. The other six not compared this way |
| 2 the page | `page.js`, `score3.js --page` | Ran on the NFL whole and on all eight sports before the game. Compared with BASELINE.md BY EYE only |
| 4 the twin | `twin.js` | Ran twice on 1.84.52: 63 moments, 97 questions, no error |

## Written but NEVER RUN (syntax checked only)

- `calm.js` in its last form, and its wiring in `measure.js`, `settled.js`, `score3.js`. The page above ran on an earlier form of it, a minute before.
- `score3.js`'s verdict: the exchange rate (at least 1 % less error, proved, for each 10 % more movement) and the small-count rule (finals averaging under 3: Brier, log-loss and lean decide, not the average miss).
- `power.js` with a result, and with `--against`. Only its plain table and `--gain=2` have been printed.
- `tests/v230_twin_unit.js`. Its table is `twin.js --table`'s own output, but the test has never been started. S3a and S3b wait for it.
- `keep/compare_base.js`, the proof against BASELINE.md.

Not written: `tests/v230_score_unit.js`, a test for `calm.js` and `power.js`, their README rows, the HISTORY block and its "Tests by version" line.

## Numbers so far, and the command for each

Before any of them: `export NODE_PATH=/home/user/Realora/node_modules WORK=S/r13/data/work RECON_CACHE=O/cache`, from the worktree, each through `S/r13/heavy.sh`.

- **Parts, his rows found the same in mine** (`bash keep/all_sport.sh <sport>`; it also writes `O/base/<sport>.json`): NFL 2,110 of 2,110, NBA 1,340, college football 1,700, men's 525, women's 770, NHL 2,312, all the same. The games' states and rows are identical too: 211, 134, 171, 106, 96 and 289 games.
- **A player's points in the 1st quarter, rebuilt from the plays, against Real's own** (`keep/first_truth.js`): NBA 2,377 of 2,379, men's 739 of 740 (the half), women's 625 of 625.
- **The twin on 1.84.52** (`node tools/replay/twin.js`): the main screen's row is 0.5 or more from the card in 42 of 97 questions, the stat page in 40, the tile in 1. The card and the page are on different sides of an even chance in 40.
  - NFL passer, 180 yards, up 21 after three: card 241, page 205 (46 % and 7 %). College passer up 14 at the half: 253 and 204.
  - NBA total at 2:00, 104–110: 226.6 and 223.6 (52 % and 25 %).
  - Card and tile also differ for an NHL centre with no shot after one: 2.9 and 2.1. The card goes by the ice time left (12 minutes at 0.238 a minute), the tile by the clock.
- **The page before the game** (`keep/out/pre_*.txt`) against BASELINE table 1: total, margin, leans, Brier and log-loss agree for all eight sports but in ONE figure. The NFL winner's Brier is 0.2206 here and 0.2216 there. BASELINE's own section 2 (in play, "Before") says 0.2206 for the same games. Cause not looked into; a tied game counted differently is my guess.
- **The NFL page** (`keep/out/page_nfl.txt`; `node tools/replay/score3.js O/base/nfl.json --page --every`): total, margin, winner, props and low lines agree with BASELINE as far as I compared them. The quarters' and halves' own figures agree; the ± and slope ranges there differ in the last digit, because his draws came from Python's generator. `compare_base.js` redraws them with it.
- **The power table** (`node tools/replay/power.js`): all 10 rows equal BASELINE section 7. A right change of 2 % takes 965 bets by MAE, 1,240 by Brier.

## The next three things

1. **Run what was never run, alone, through heavy.sh:** `v230_twin_unit`, `v230_held_unit`, `v1705_replay_unit`, `v1790_replay_unit`, `v1790ta_unit`, `v1850_tape_unit`, `v187_est_unit`. Then `calm.js` and `power.js --against` on a real pair: `O/base/nfl.json` and `S/r13/data/var/run_nfl_1790.json` (60 games). Tell S3a and S3b as soon as the twin test stands.
2. **Finish the proof:** `all_sport.sh soccer` and `wnba`, the page for the seven sports left (`O/q_later/30_page_*.job` hold the lines), then `node keep/compare_base.js`. Settle the NFL figure. BASELINE section 6 (best straightening) has no tool in the kit yet: port it, or say so in the hand-back.
3. **Tests and papers:** `tests/v230_score_unit.js` (honest, page, `--parts`, the small-count rule, the exchange rate) and one for calm and power, each wrong on the old kit (`RP_REPLAY=O/old/tools/replay`; made again from `bb9b746`). README rows, HISTORY block labelled NEXT, BUILD.md's guard tests, commit, hand back.

A made-up pair for the exchange rate: 50 games, final 20 ± 4, σ 6, the projection a sine of 8 minutes round 20. Base height 1, candidate 1.2: 20 % more swing. Moved 3 % nearer it must pass, 1 % nearer it must fail and say it asks for 2 %.

## On a fresh machine

- The baseline's script, 1.84.48: `git show 9fa314c:real-predictor.user.js`, md5 `21aee01310db06201c8434ad9f856c93`.
- `keep/` holds my scripts and the printed tables; the scripts have S written into them. No answer of Real's is in it.
- Not in the branch, and needed: `S/r13/data/work/bf` (the backfill), `S/r13/data/out/*.json`, `S/r13/data/var/`, BASELINE.md. Without them points 1 (the tests alone) and 3 can still be done; the proof can't.
- `O/base/*.json` (up to 77 MB each) are not kept. `all_sport.sh` makes them again, half a minute to 5 minutes a sport.

## What may clash

- S2 edits `asof.js` too: I left its `FOOT` line alone. S1 uses `est/`: I put one guard line each into `est/fetch.js` and `est/pack.js`.
- S3a and S3b both tighten rows of the twin table: sides stand first, players after.
