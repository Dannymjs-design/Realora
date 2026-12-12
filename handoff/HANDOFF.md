# Hand-off — the weekend game watch (Sat Dec 12 2026, ~1:30 PM ET)

The session that ran this weekend's watch is out of usage until Monday 5 AM, so a new session takes over everything here.
This folder is on the branch of draft PR #72 only. Before merging #72:
- move `handoff/harnesses/` to `tools/watch/stand-ins/` (they are worth keeping: each is `tools/watch/harness.js` with its stand-in
  Claude adapted to a sport), with a line for each in `tools/watch/README.md`;
- delete the rest of `handoff/`.

Read `CLAUDE.md` first: its hard rules bind everything here. Then read the 1.63.3 and 1.63.4 blocks of `docs/HISTORY.md` and
`tools/watch/README.md`.

## What the user asked for, in their words

- **Fri Dec 11:** "can we make this a regular thing? Friday (today) lets get 1 game each for that day and keep doing it til Sunday
  night til issues start to slowly lessen."
- **Dec 11, standing rules, now in CLAUDE.md:**
  - "Dont use github cl for most stuff i prefer local when available." The merge waits on the LOCAL suite.
  - "make sure while agents are checking games etc it also fixxes any info made in the report." Every defect found is fixed in the
    same version, with a check that fails before the fix — none only listed.
  - "lets make that automatic no more say main" (Dec 2): once the full local suite passes and a review has nothing open, squash-merge
    yourself.
- **Sat Dec 12, on the Total tile** ("on track for 0.334 · high 2.2 · low 0.3 · avg 1.4"): "i dont think this is reliable on helping
  me with lines, i could've picked a over 0.5 early on and now its slowly going down, is there a better way to output this?"
  He chose the open lines with their chance now. That tile is built: commit daf3ec5, see `reports/tile_request.md`.
- **Sat Dec 12:** asked whether agents had looked at the multiple-games feature (the 🎯 games list). They had not on real games, only a
  mocked end-to-end test when it was built (1.63.2). He chose "Yes, add it tonight", which is in the 6:35 PM run below.
- **Sat Dec 12:** this hand-off: "this new session needs everything you have to continue the rest so what ever is missing or not known
  make sure the prompt has all the info it needs to continue and have the same output".

## State

- **main = 1.63.4** (PR #71, merged). It fixed 44 issues from Friday night's four US games (NHL Rangers @ Red Wings, NBA Spurs @
  Celtics, NCAAW Michigan @ Maryland, NCAAM Tennessee @ Purdue), plus three review rounds. Their reports are in
  `reports/fri_night_us_games.md`, for reference; all are fixed.
- **PR #72** (draft), branch `claude/watch-sat-am-1797086252`, will become **1.63.5**. It holds:
  1. **daf3ec5 — the new Total / Spread tile** (done; tests/v1635_tile_unit.js 36 checks, 31 fail on 1.63.4; unit 144/144; the tile,
     phone and other browser tests pass). What changed:
     - in play the tiles list the open lines with their chance now (the tracker's own numbers, `liveOf` via `newerBet`, so each matches
       its Live card), mark the first line past the 85% totals bar (spread: the user's bar), and show a ★ line "you took X at N% → M%
       now";
     - "on track for" and high/low/avg are off the tiles; on the cards and the Projections tab they are to one decimal;
     - ★ marks now save `cn` (the chance when taken) and `gm` (the moment);
     - new names: `ladTot`, `ladSpread`, `ladRow`, `ladMine`, `ladSt`…
     - many old tests changed from 3 decimals to 1 (listed in the commit).
  2. **NOT committed yet — the 12 fixes for Saturday morning's soccer watch** (Leeds 0-0 Liverpool, report in
     `reports/sat_am_soccer_leeds_liverpool.md`). An agent wrote fixes and checks for ALL 12 (tests/v1635_unit.js) and was stopped
     while running the test suite, so they are untested. They are in `wip-1635-soccer-fixes.patch`. It touches
     real-predictor.user.js, tests/combos.js, tests/fold_unit.js, tests/live121_unit.js and tests/v1583_unit.js, and adds
     tests/v1635_unit.js. In it, `BETS_V` goes to 5, so fold_unit and live121 expect 5.

## What to do, in order

### A. Finish 1.63.5 (PR #72)

Do this before the 2:40 PM ET scheduled run if you can. That run's session finishes any open weekend PR first, but it leaves #72
alone if the branch had a push in the last 2 hours.

1. Check out the branch, then:
   ```bash
   git show HEAD:real-predictor.user.js > /tmp/pre-1635.user.js
   cp /tmp/pre-1635.user.js handoff/pre-1635.user.js
   git apply handoff/wip-1635-soccer-fixes.patch
   ```
   The repro scripts in `handoff/repro/` read `handoff/pre-1635.user.js`. Never commit that copy.
2. Check the patch, defect by defect, against the report:
   - `node --check real-predictor.user.js`;
   - `node tests/v1635_unit.js` must pass;
   - `V1635_FILE=/tmp/pre-1635.user.js node tests/v1635_unit.js` must show each new check failing, except the ones labelled guards.
   Then run `node tests/run_all.js unit` (all must pass) and the browser tests near the change: combos, goal, live135, final, v161,
   v1585, the tile ones, chase.
   - Run browser tests as `PUPPETEER_EXECUTABLE_PATH=/opt/pw-browsers/chromium-1243/chrome-linux64/chrome node tests/<name>.js`.
   - Never edit the script while a suite is running: the tests read the file as they go.
   - Fix what fails. For any defect the patch doesn't fully cover, finish it, with a check that fails before the fix.
3. Version and docs:
   - `@version` 1.63.5 (line 4).
   - `docs/HISTORY.md`: a block before the 1.63.4 block, in the same style. Cover:
     - the tile, with the user's words;
     - the 12 soccer fixes;
     - the review rounds;
     - "Against the last run": Fri afternoon 19 (soccer 3, tennis 16), Fri night 44 (four US games), Sat morning 12 (one soccer game).
   - A "Tests by version" line before 1.63.4's.
   - CLAUDE.md: "(1.63.5 at hand-off)", plus a 1.63.5 sentence at the end of the layout paragraph (after the 1.63.4 one) naming the
     new functions.
   - READINGS.md line 1, then `node tools/readings_html.js`.
4. Review:
   - Start a review agent on `git diff origin/main` (correctness, the CLAUDE.md rules, merge seams).
   - Fix every finding, each with a check that fails before the fix.
   - Run a second, narrow review of those fixes and fix those too. Last time it took three rounds before nothing was open.
5. Move `handoff/harnesses/` → `tools/watch/stand-ins/`, add the README lines, and delete the rest of `handoff/`.
6. Run the full LOCAL suite: `PUPPETEER_EXECUTABLE_PATH=/opt/pw-browsers/chromium-1243/chrome-linux64/chrome node tests/run_all.js`.
   - It takes about 40 minutes; run it in the background and read its last lines. It must be 100%.
   - If GitHub's browser CI fails where local passes, reproduce it with the runner's font: a fontconfig that maps system-ui /
     sans-serif to DejaVu Sans, used through `FONTCONFIG_FILE`. Fix what's real. 1.63.3 and 1.63.4 each had one games-list layout
     race found this way.
7. Merge:
   ```bash
   gh api -X POST repos/dannymjs-design/realora/pulls/72/ccr/ready_for_review
   gh api -X PUT repos/dannymjs-design/realora/pulls/72/merge -f merge_method=squash -f sha=<head sha>
   ```
   Check that origin/main's `@version` is 1.63.5. Then tell the user in plain words what was watched, found and fixed, and that
   Tampermonkey picks up 1.63.5.

### B. The scheduled runs (already set: each starts its own fresh session; don't recreate them)

| When | Run | id |
|---|---|---|
| Sat 2:40 PM ET (19:40Z) | college football / NFL, if a game starts then (none started before 1 PM ET) | trig_018RBiZ9K5xXmLEDuTXqPwop |
| Sat 6:35 PM ET | NBA, NHL, men's and women's college (+ UFC), plus an agent on the 🎯 games list with real games | trig_01DR6NEUevHJjygaTKaUXCig |
| Sun 8:35 AM ET | soccer, a league other than the Premier League if one is on | trig_01URymJ4jNDbh7NKPGswsPvE |
| Sun 12:40 PM ET | NFL | trig_01Mv6RzuQJWnpFSXeDbgcn6D |
| Sun 6:35 PM ET | last run + the weekend summary + ask whether to continue next weekend | trig_01SYkFusnqJ6EWHWaeu7AAzK |

Each one:
- reads this file if it still exists;
- finishes any open weekend PR, unless another session pushed to it within 2 hours;
- watches its games, fixes everything in a new version, reviews, runs the full local suite, merges;
- reports to the user.

## How a run is done (so the output matches the earlier ones)

1. **Find the games.** Run `node tools/watch/find.js <sport>` FROM A SCRATCH FOLDER: it writes `find-<sport>.json` into the current
   folder. Its kick-off times are the container's clock, UTC. It prints each game page `https://www.realapp.com/<code>`.
2. **One agent per game**, in the background:
   - it gets its own work folder and copies `real-predictor.user.js` there first (you will be editing the repo while it watches);
   - it gets the game id and team ids from the feed;
   - it runs `tools/watch/loop.sh` in the background (a snapshot every 4 minutes until final twice) and saves both team pages and the
     past games (fetchpast.js);
   - it runs the harness for its sport with `SCRIPT=<its copy>`. The ones in `handoff/harnesses/` are already adapted: soccer, nhl,
     nba (+ `nba_after_final.js` for the reviews), ncaaw, ncaam (+ `ncaam_model.js`), tennis; for football, adapt one (60 minutes,
     quarters, halves, overtime, touchdowns, yes/no and race markets, winner-and-total combos, QB/RB/WR props);
   - it makes a pre-game reading, lets the automatic ones happen, touches `read2` once or twice in play for in-game readings, and lets
     the review run after the final;
   - at EVERY snapshot it reads every view (Team picks, Props, Projections, Live board, Wait for the drop, the tiles, combos, Results,
     📈, 🔧 via `node tools/watch/diagtxt.js`);
   - it reports each defect with what the user sees (quoting the panel), its cause (function, line) and its fix, reproduced in plain
     Node where possible; it sorts each 🔧 entry into a real defect or a harness artefact, and lists what was right;
   - it stops every process it started.

   The briefs that worked are in the agent prompts quoted in PR #71 and #72 and in the reports.
3. **Fix all of them in a new version.**
   - With many defects, split them between two agents in separate worktrees (`isolation: "worktree"`) by area: (a)
     tracking/settling/market reading, (b) display/saved state/combos/briefing. Each writes its own test file (vNNNa / vNNNb) and
     checks it fails on the old build. Then merge both branches.
   - With a few defects, use one agent.
   - Old tests change only when their old expectation was the defect, and the agent says so.
4. **Version, docs, review rounds, full local suite, PR, merge, report** (as in A).

   The report to the user is plain words:
   - what was watched;
   - the counts against the earlier runs;
   - the worst defects in user terms;
   - what held up;
   - the version Tampermonkey picks up.

## Things learned the hard way this weekend

- `git worktree` folders land in `.claude/worktrees/`: add that to `.git/info/exclude`, and remove the worktrees and their branches
  after merging them.
- A `// comment` added inside a one-line arrow function comments out the rest of the line. Use `/* */` there.
- Tests that pull code by text markers (e.g. tracker_unit) break if a helper moves outside their block: keep new helpers next to the
  code they serve.
- `BETS_V` bumps need fold_unit / live121 updated (they assert the number).
- The harness's stand-in review returns no picks, so "The review left out picks the box settles" in 🔧 is a harness artefact.
  Outside clocks are off by design. "The reading doesn't add up" comes from the stand-in's period_points. All are harness, not defects.
- Counts so far: Fri afternoon 19, Fri night 44, Sat morning 12. Most of the night's were market kinds the earlier runs hadn't met;
  basketball and hockey carry far more market kinds than soccer.
