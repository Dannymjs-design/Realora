# The remaster's steps: rules for everyone who builds one (Dec 25 2026)

The owner said "Yes" to the plan and its six decisions (`r10/APPROVED.md`, last entry; `r13/PLAN.md` is the plan he approved, `r13/ASK.md` his own words). `S` below is
`/tmp/claude-0/s/146292039528/scratchpad`. You build ONE step, in your own worktree, on your own branch. You are an agent of this session: do the work yourself, start no agents.

## Before you write
Read your step in `S/r13/PLAN.md` (sections 0–3) and the report(s) named in your task. The repository's CLAUDE.md rules hold. Read the block of docs/HISTORY.md about any
feature you change (`grep -n`), never the whole file. The script has very long lines: read with `sed -n` and `cut -c`, change with small exact replacements (Python `assert s.count(old)==1`).

## What may change, and what not
- Only what your step names. No other projection, line, price, learner, grade, prompt or word to Claude. A NUMBER Claude is already sent may get better only where your step says so.
- Real: GET only, through the panel's own readers; no new read, no read more often. No odds, price, moneyline or implied chance anywhere. Real's posted numbers of finished games may
  be used by offline tools as a ruler, never in the script, never to choose a constant.
- The Stat Explorer looks and answers the same to the last digit (unless your step's text names the one line it adds). Nothing he opens or taps there reaches Claude, Edge or the problem log.
- The look stays: no new setting, button, colour or section but the one your step names. No keyboard shortcut. `@name`, `@namespace`, storage keys and DOM ids are never renamed.
- Size: your version takes out at least as many bytes as it adds (`node S/r13/size.js <script> <base>`). Take them from the blocks you touch: a comment that only tells what an old
  version did (docs/HISTORY.md has it) can go to one line. Keep the reason for a rule, keep every comment line a test reads (grep tests/ for it first), keep code others call.

## Measuring
- Games you may use: finished games that started before 2026-12-24 00:00 Eastern and are NOT in `S/r13/data/HOLDOUT.json`. Games from Dec 24 on: never opened, by nobody.
- The games in HOLDOUT.json are shut. You never open, price or print one. The lead scores a frozen candidate on them, once.
- Fit on the older games, choose nothing on the newer ones. Never refit after a look at the newer ones.
- Write `RULE.md` in your folder BEFORE the deciding run: the candidate script's md5, the games, the ONE deciding figure, the tolerance (another cell counts against the step only when its
  range is clear of zero in two leagues, or it is worse by more than 2 %). Small counts (under about 3): Brier, log-loss and lean decide, not the average miss.
- Print all he asked for all the same: Brier, log-loss, MAE, RMSE, said against came in the 60s / 70s / 80+, slope, lines of 1.5 and 2.5 and under, quarters apart. Paired by game,
  90 % range from a bootstrap over games. Say what got worse.
- The kit: `tools/replay` (its README), with `WORK=S/r13/data/work` (its `bf` is the backfill: READ ONLY; write results to your own folder by `--out`). `S/r13/data/w` holds the data
  worker's scripts (`run*.js`, `parts.js`, `grade.js`, `pgrade.py`, `leadrun.js`…): copy one, don't edit it there.
- If the honest answer is "no gain", say so and take that part out. A dropped part is a good result; a flattered number is not.

## The machine
Four cores, a dozen agents. EVERY test, replay, preview or measuring run goes through `S/r13/heavy.sh <command…>` (it waits for one of four places, one a core), and you never start more than two at a time. A run
that timed out or died while the machine was full is run again alone before you believe it. Try your measuring script on a few
games first (about a minute). Don't run the whole suite: the lead does, once a version. Run the unit tests your change touches, plus `v171_sx_guard_unit`, `v180_home_guard_unit`,
`look_unit`, and the payload tests (`v1708_payload_unit`, `v1709_payload_unit`, `v17011_payload_unit`, `v17012_payload_unit`, `v17012p_payload_unit`).
`export NODE_PATH=/home/user/Realora/node_modules`. Stop only processes you started.

## Tests and papers
- A new test file for your step: each check wrong on the base (`RP_FILE=<base script>`) and right on yours, plus guards (what must not move). A pin you move gets a comment that says why.
- Write the label NEXT where a version number belongs; don't touch `@version` or CLAUDE.md. Put a block in docs/HISTORY.md (what was wrong, what it does now, the numbers with their games,
  what is left) and its "Tests by version" line. Text for CLAUDE.md goes in your hand-back, short.
- Every number in a comment or a paper comes from a run whose output lies in your folder. Quote the owner only word for word from ASK.md or HISTORY.
- Commit on your branch with the trailers
  `Co-Authored-By: Claude Opus 5.6 <noreply@anthropic.com>` and `Claude-Session: https://claude.ai/code/session_01MsNhb7L3rfydTdRh9A6xej`. Don't push, open no pull request.

## Hand-back (under 45 lines, plain words)
1. What he will see change, with one example before and after. 2. The deciding figure, its range, its games. 3. What got worse or stayed unproved. 4. Bytes before and after.
5. Tests run and their results. 6. Known wrong or left. 7. Commit, functions touched, what may clash with the other steps. 8. The CLAUDE.md lines.
