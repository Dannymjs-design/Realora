# Watching a whole game through the panel

> 1.99.0: the panel is Stats alone. The harnesses that open a game's own tabs and lists (`games.js`, `gameslist.js`, `harness.js`, `stand-ins/*`) belong to the script of before (`git show 92b1042:real-predictor.user.js`); `swarm.js` walks the pages of Stats.

**Every live game at once, in pictures, on as much memory as the computer has: `swarm.js`, its steps in `SWARM.md` (Dec 28 2026).**

The user asked (Dec 11 2026) for agents to watch real games through the panel — "detect all what i see when viewing a whole game" — and to fix
every defect they find in the same version (CLAUDE.md: "Agents watching games fix what they find"). These are the tools the first run used
(Nuggets @ Warriors). Everything is **GET only and signed out**: `snap.js` and `find.js` abort any non-GET request to Real, and `harness.js`
answers every request itself — nothing goes to Anthropic, Kalshi, Edge or an outside clock. Captured responses stay out of the repository
(keep them in a scratch folder).

1. **Find a game**: `node tools/watch/find.js nba` lists the game pages Real's sport page links to (`https://www.realapp.com/<code>`) and the
   API reads behind them; the game id and team ids are in the feed (`/games/{id}/sport/{sport}/feed`).
2. **Snapshot it through the game**: `WORK=<scratch> GID=… SPORT=… PAGE=… tools/watch/loop.sh` saves every GET Real's own page makes, every
   75 s (`EVERY`, seconds), into `s00`, `s01`, … until the game has been final twice. Once, at the start, also save each team's page into `team_<KEY>`
   (`node tools/watch/snap.js <team page> team_<KEY>`) and, for the briefing's past games, `past/<id>_stats.json`, `<id>_feed.json`,
   `pl_<player id>.json`.
3. **Replay it into the panel**: `WORK=<scratch> GID=… SPORT=… A=<away id> H=<home id> KA=<away key> KH=<home key> PAGE=… PRE="away,home"
   node tools/watch/harness.js` runs the real script in headless Chrome on one page for the whole game, serves each new snapshot as "Real",
   answers Claude with a stand-in, and after each snapshot writes the panel's every view (`panel2.txt`), the saved readings (`preds2.json`),
   the problem log (`diag2.json`) and a screenshot into the snapshot's folder. Touch `<WORK>/read2` to make it press Refresh (a new reading)
   at the next snapshot; `<WORK>/stop2` ends it. The stand-in Claude is written for basketball (48 minutes, NBA-shaped markets): adapt its
   minutes, scoring rate and markets for another sport, and give it the yes / no, part-of-game and combination markets Real offers.
4. **Read it like the user**: every view at every step — Team picks, Props, Live board, Wait for the drop, the tiles, 📈, 🔧 — for numbers
   that contradict each other or the game, lines settled wrong or never settled, stale prices, words that don't fit. `node
   tools/watch/diagtxt.js <store.json>` prints the 🔧 report as the panel would copy it; sort each entry into a real defect or the harness.
5. **Fix what it finds**: reproduce each defect in plain Node first (`tests/_script.js`'s `load`), fix it, and add a check to the version's
   `tests/vNNN_unit.js` that fails on the build before — none only listed.
6. **Suggest features** (the user, Dec 16 2026: "can we add like feedback for more features? not just fixing issues"): end the report
   with up to 5 FEATURE IDEAS, best first — what you would have wanted on screen while following the game, what of Real's data or the reading
   it would use, and why it helps the picks. They are listed for the user to choose from; none is built unasked, and none may break a hard rule
   in CLAUDE.md.

## The panel in Real's own code, offline (`real_offline.js`)

What the panel leans on in Real's page (its store, its socket's two events, its game page) can change with any new build of Real's. This runs Real's real bundle and the panel together with
no network at all: every request is answered from the preview's made-up games, the WebSocket is a stand-in, the sign-in is three made-up words. Run it when a 🔧 report says "Real's live box …
not started: not found", or pushed 0 messages through a live game, and before any change to `wsTapInstall`, `realTabsKit` or `realGameStore`.

```bash
WORK=<a folder outside the repository> node tools/watch/real_offline.js --fetch   # two public files, signed out; never kept in the repository
WORK=<the same folder> node tools/watch/real_offline.js                           # about a minute; "names: …" first says what a new build renamed
```

## Every live number against Real's own (`numbers.js`)

`games.js` replays a recording into the panel and writes down each view; `numbers.js` then takes every number a player's row, the score, the parts and the
threes show and says whether it is Real's at that moment, Real's a capture or two before, or neither (a score between two captures is neither, and right).
Dec 25 2026, version 1.84.43: about 7,500 numbers of an NBA and an NFL game, none wrong.

```bash
WORK=<the recording> OUT=<games.js's folder> node tools/watch/numbers.js nba_23889 nfl_19680
```

## Stand-ins by sport (`stand-ins/`)

Each is `harness.js` with its stand-in Claude adapted to one sport, as the weekend watch of Dec 11–12 2026 used them. Run them like
`harness.js` (the same environment variables), with `SCRIPT=<your own copy of real-predictor.user.js>` so editing the repository while a game
is watched changes nothing under it (without it they read the repository's script; `nba.js` reads `rp.user.js` in `WORK`).
- `soccer.js` — 90 minutes and halves; results, double chance, draw no bet, handicap, totals of goals / corners / cards / shots on
  target, yes / no markets, players' shots and scorers (Leeds v Liverpool).
- `nhl.js` — three periods and overtime; moneyline, puck line, the 3-way result, totals of goals / shots / hits, both teams to score, a goal in
  the first 10 minutes, saves.
- `nba.js` — 48 minutes, quarters and halves; spreads, totals, races, both teams 100+, winner and total, threes, rebounds, double-doubles;
  `nba_after_final.js` is the same with the loop replaced by five dumps five minutes apart after the final, to see the reviews land.
- `ncaaw.js` — women's college: four 10-minute quarters.
- `ncaam.js` — men's college: two 20-minute halves; `ncaam_model.js` is its stand-in's game model on its own, to adapt for another sport.
- `tennis.js` — a tennis match (sets and games).
- `fetchpast.js` — `node fetchpast.js <out dir> <game ids,…> [player ids,…]`: the past games' stats and feeds and the players' season feeds
  for the briefing, read in a signed-out page with the app's own headers (GET only).
For a sport with none yet (football), adapt the nearest: its minutes, its parts, its scoring rate and the markets Real offers for it.

## How a weekend-watch run is done (Dec 2026)

1. **Find the games**: `node tools/watch/find.js <sport>` from a scratch folder (it writes `find-<sport>.json` there; kick-off times are the
   container's clock, UTC).
2. **One agent per game**, in the background, each in its own work folder with its own copy of `real-predictor.user.js` (the repository is
   edited while it watches): the game id and team ids from the feed; `loop.sh` in the background (a snapshot every 75 s until final
   twice); both team pages and the past games (`stand-ins/fetchpast.js`); its sport's stand-in with `SCRIPT=<its copy>`. A pre-game reading,
   the automatic ones, `read2` touched once or twice in play, the reviews after the final. At every snapshot it reads every view (Team picks,
   Props, Projections, Live board, Wait for the drop, the tiles, combos, Results, 📈, 🔧 via `diagtxt.js`) and reports each defect with what
   the user sees (quoting the panel), its cause (function, line) and its fix, reproduced in plain Node where it can; it sorts each 🔧 entry
   into a real defect or a harness artefact, lists what was right, and stops every process it started.
3. **Fix all of them in a new version**: with many, two agents in separate worktrees by area — (a) tracking / settling / market reading,
   (b) display / saved state / combos / briefing — each with its own `tests/vNNNa_unit.js` / `vNNNb_unit.js` checked to fail on the old
   build. An old test changes only when its old expectation was the defect, and says so.
4. **Version, docs, review rounds, the full local suite, the pull request, the merge** (CLAUDE.md), then a plain-words report: what was
   watched, the count against the earlier runs, the worst defects in the user's terms, what held up, the version Tampermonkey picks up.

Harness artefacts, not defects: "The review left out picks the box settles" (the stand-in review returns no picks); outside clocks off (by
design); "The reading doesn't add up" (the stand-in's period_points); goal windows "unseen" (the snapshots move the clock ~75 s at a
time); "No polls on this game yet" in play. Learned: `git worktree` folders land in `.claude/worktrees/` (add it to `.git/info/exclude`,
remove them after merging); a `//` comment inside a one-line arrow function comments out the rest of the line (use `/* */`); tests that
pull code by text markers break if a helper moves out of their block; a `BETS_V` bump needs `tests/fold_unit.js` / `live121_unit.js`.

## The games list (🎯) on many games at once
- `collect.js` — one snapshot loop for every game of a run (signed out, GET only, two reads at a time, spaced, back-off on a 429; only changed responses written, gzipped): `snaps/<sport>_<id>/`, `teams/`, `players/`, `daylists/`. Its header says how to run it.
- `gameslist.js` — the harness: one headless browser per list (each its own storage), each holding its games list on screen, served from those snapshots with a stand-in Claude per sport; after each collector round it dumps every view and the 🔧 log to `OUT/list<N>/step<NN>/`. Its header gives the plan file's shape and the run settings. Snapshots are never committed; delete them once the run is merged.
- `games.js` — the same snapshots, one game a page, deep: see "Every game of two days" below.
- Shared by the two harnesses: `serve.js` (Real answered from the snapshots), `standin.js` (the stand-in Claude, every sport the panel reads — football too) and `page.js` (the page's stand-in Tampermonkey, the request rules, the 🔧 report worked out from a store, memory).
- Control files in `WORK` / `OUT`, read as the run goes: `collect-max` (`1@<ISO>`: one read at a time from then — when another watch reads Real too), `collect-cut` (`{"startFrom": ISO, "at": ISO}`: from `at` on, games starting at or after `startFrom` are no longer read), `stop-collect` (the collector stops before its next round), `stop-gl` (the harness dumps every tab once more and stops), `stop-games` (games.js the same), `STATUS-NOTE.txt` (its text is added to every `STATUS.txt` — a restart, a gap in the snapshots). A SIGTERM saves each tab's storage before the harness stops; the collector's, its state as of its last whole round.

- `stress.js` (1.70.5) — the games list under load: one list of N games read by the real script in headless Chrome, every read answered
  locally (nothing leaves the machine — `page.js`'s rules): today's games from the collector's snapshots (`serve.js`), past games from a
  backfill of Real's own answers (`backfill.js`), Claude by the stand-in at a latency and with faults you set. Modes: `MODE=par` (PAR=4 —
  the script as it is — or PAR=1, one game at a time, a copy with MULTI_PAR 1), `MODE=errors` (CLAUDE_FAULTS, REAL_FAIL, REAL_BUCKET),
  `MODE=backout` (Done out mid-read, another game opened, a reload: the list resumes) and `MODE=replay` (the page's clock run SPEED times
  over CLOCK_FROM while the list's games go from pre-game to final, the list's text and long tasks sampled). Env: `WORK` (required, a
  folder outside the repository: its `snaps/`, `teams/`, `daylists/`, `bf/`; the run writes to `WORK/stress/run-<time>` — never into the
  repository, an OUT inside it is refused), `BF`, `OUT`, `SCRIPT` (default the repository's script), `GAMES`, `REPLAY`, `CLAUDE_MS`,
  `REAL_MS`, `SEED`, `KIND`, `TIMEOUT_MIN`, `MOMENTUM`, `SETTINGS`, `PUPPETEER_EXECUTABLE_PATH`; the header lists each. Writes
  `result.json` (wall clock, each game's time, Claude's calls, Real's reads in flight and their gaps, the play-by-play pipeline — past-game
  reads asked / answered, the summaries kept, each briefing's PLAY BY PLAY and GAME FLOW present —, page errors, the 🔧 kinds, non-GET
  requests). Offline.
- `backfill.js` (1.70.5) — "Real" for past and replayed games, from the backfill (`tools/replay/fetch.js`'s `WORK/bf`: day lists, whole
  feeds, final boxes, schedules), used by `serve.js` when given `bf`: a past game's feed / stats / plays / light / momentum (built from the
  feed's plays) / players, a side's schedule cut at the game's start, and a backfilled final replayed live on the run's clock (the plays up
  to the moment, the period rows from them; the live team box from `tools/replay/recon.js`'s rebuild, else none). Every doctoring is listed
  on the tab. Offline: it reads files only.

## Every game of two days (Fri Dec 18 – Sat Dec 19 2026)

The user (Dec 17 2026): "watch all the games tomorrow and the next day" — every game on Real's Eastern day lists of both days, through
the panel. One collector reads Real for the whole plan; `gameslist.js` holds the plan's games lists, and `games.js` follows games one at a
time a page. Nothing of it touches the script; the snapshots stay in a scratch folder.

1. **The day lists** (a few GETs a sport and day): `WORK=<scratch> node tools/watch/collect.js probe` — prints both days' games (today and
   tomorrow, Eastern; `DAYS=2026-12-18,2026-12-19` to name them) and keeps Real's lists in `WORK/daylists/`.
2. **The plan**: `WORK=<scratch> node tools/watch/plan.js` → `WORK/plan.json`: every game of the sports the stand-in answers (NBA, men's
   and women's college basketball, the NHL, soccer, tennis, the NFL, college football — `SPORTS` to choose), postponed and cancelled ones
   left out, cut into lists of at most 8 (`MAX`) by day, sport and start (`WINDOW` 3 h), kinds `both`, `team`, `props` in turn (`KINDS`).
   `PROBE=<probe output>` reads the printed list instead. Each game carries `{ id, sport, start, label, a, h, day, season }`.
3. **How hard it reads Real**: `WORK=<scratch> node tools/watch/collect.js reads` asks nothing and prints the GETs each round would make
   (the first round, the busiest, by hour). For the 95 games of Dec 18–19: 252 GETs in the first round, then 30–93 a 4-minute round —
   the busiest Saturday 16:00Z (14 games in play), the most in play Saturday 02:00Z (22, 54 GETs) — 17,855 in all over 44 hours,
   two at a time, 200 ms apart, plus one page of Real's loaded a round for its signed-out headers. What Real refuses signed out (`/light`,
   `/players`, `/plays`, a team's `/recentgames` and `/roster/stats`, `/games/{sport}/day/{day}`) is asked three times and then not
   again (`WORK/collect-refused.json`, kept across a restart).
4. **The collector**, in the background for the whole run: `WORK=<scratch> nohup node tools/watch/collect.js run > <scratch>/collect.out &`.
   Rounds every 75 s (`EVERY`; 4 minutes before, which skipped scoring runs, power plays, red cards and empty nets — a 12-game round of
   games in play is ~60 GETs, about 15 s at two at a time; a round that runs over starts the next at once, never two at once), a game
   neither in play nor within 100 minutes of its start every 4 minutes as before (`SLOW`), the borrowed headers every 4 minutes
   (`HDR_EVERY`), the day lists every 30 minutes, a game's feed every round from 100 minutes before its start (every
   4th of its reads before, every 8th more than 6 hours off — `FAR`), its box from then, its teams' pages once 8 hours before (`TEAM_LEAD`), done when
   final twice. A restart on the same `WORK` carries on from the next round; `WORK/stop-collect` stops it.
5. **The lists**: `WORK=<scratch> OUT=<scratch>/gl-out OPEN_BEFORE=2 SCRIPT=<your copy of the script> nohup node tools/watch/gameslist.js &`
   — each list's browser opens 2 hours before its first game, its games picked on their own day's chip (a Saturday list built on Friday
   night picks tomorrow), and closes itself once every game is final and `FINAL_EXTRA` (30 minutes) past (`OUT/list<N>/CLOSED`).
6. **The games one at a time a page**: `WORK=<scratch> OUT=<scratch>/games-out MAXG=8 SCRIPT=<your copy> nohup node tools/watch/games.js &`
   — each game in its own browser context (its own storage), opened 75 minutes before its start (`PRE_LEAD`) so the panel makes its own
   pre-game reading, Refresh pressed once past halfway (the 2nd intermission in hockey) and once late (`REFRESH=half,late`), closed 30
   minutes after the final (`POST`) once the reviews are in. At most `MAXG` at once: when more are due, one of each sport not yet running
   first, then the earliest; a game that waits opens late, in play (said in `STATUS.txt`), and one over before a place is free is
   "missed". `GAMES=nba:24261,nfl:… ` (or a file, one `sport:id` a line) follows only those; a restart on the same `OUT` carries on.
   After each collector round every game in play or final is dumped to `OUT/<sport>_<id>/step<NN>/` — `panel.txt` (the panel as
   shown, then each reading's head — the LIVE line, the tiles — and every tab with its folds open, Props and Combos in both line modes,
   on the newest reading the Projections tab again with every player's row opened — his props or the lines a market would list, his
   live line from Real's box, his line by quarter —, 📈 and 🔧), `diag.txt` (the 🔧 report as copied), `store.json`, `shot.png`;
   `OUT/STATUS.txt` once a minute; each step's log line says how long its dump took. The stand-in's readings project every player
   likely to play, as `READING_SYSTEM` asks (basketball ten a side with minutes shared out of the game's, hockey every skater with a
   season line and a goalie, soccer eleven and three off the bench, football a quarterback, three runners and six receivers a side;
   in play, everyone in Real's box when the feed has no players) — the props stay its 6 to 8 prop players. `PROJ_ALL=0` projects the
   prop players only, `PLAYERS=0` leaves the rows shut; `gameslist.js` projects the prop players only unless `PROJ_ALL=1`.
7. **Read them as the user would** (steps 4–6 of the weekend watch above): every view at every step, every 🔧 entry sorted into a
   defect or the harness, each defect fixed with a check that fails before; up to 5 feature ideas.

Settings in both harnesses are the script's `DEFAULTS` with a stand-in API key (Kalshi's clock off, no Edge key); `BUDGET=<dollars>`
and `SETTINGS='{"together":false,"learnAuto":false}'` change them (those two stop the panel reading other games in the background,
which most of a page's CPU goes to before its game starts). A replay of old snapshots: `CLOCK_FROM=<ISO>` runs the page clock from then.

**Memory and CPU** (measured Dec 18 2026 on the 4-core, 15 GB container, the script at 1.69.0; PSS — shared pages split between their
users, so it adds up; RSS added up runs about twice as high):
- `games.js`: 1 game and the harness 0.43 GB, 4 games 0.94 GB (RSS added up 2 GB) — each further game about 0.15–0.2 GB, growing a
  little over its life as its storage fills: `MAXG=8` about 1.5–2 GB. Its Chrome used about a quarter of a core for 4 games over their
  lives, more while a reading is made.
- `gameslist.js`: one list of 5 games and the harness 0.4 GB (RSS added up 1.5 GB). Dec 18–19's 17 lists with `OPEN_BEFORE=2` are at
  most 6 open at once (Friday 23:00Z): about 2.5 GB.
- `collect.js`: 0.5 GB (the page of Real it loads for the headers), little CPU between rounds; the snapshots about 2 MB a game over its
  whole life (gzipped, only changed answers kept) — 11 games of Dec 16–17 took 20 MB.
- Saturday's busiest stretch has 26 games due at once (with games.js's 75 minutes before and 30 after): keep `MAXG` at 8 and let the rest
  open as places free — or run two games.js on two `OUT`s with `GAMES` split by sport, if the memory is there.

## A signed-in helper browser (1.64.2): Real's answers, replayed here

Real's check refuses this container's browser, so signed-in pages can't be watched from here. A browser that signs in to Real normally,
such as a helper bot on the user's own computer, can keep what Real answers the panel. Claude Code then replays that file here, with agents
answering in Claude's place. The helper spends no credit (it has no key); the replay spends none either (no key; the agents answer).

**On the helper browser** (once):
1. Install Tampermonkey and the script from `main`. Leave ⚙'s API key **empty**: with no key the panel never asks Claude.
2. In ⚙, tick **Keep Real's answers**. Leave Kalshi's clock, Edge and desktop alerts off.
3. Sign in to Real the normal way, on the helper itself. Real's sign-in never leaves that browser, and the file never holds it.

**For each game**: open the game's page on Real and keep the panel open with the tab in front.
- The panel gathers the game as a reading would, once at first sight (any time before the start), again at its first look in play and
  again past halfway.
- In play it reads the game's light, box and plays every 72 s; in the last 90 minutes before the start, its players list every
  6 minutes (every 2 minutes and 10 minutes before 1.66).
- Once the game is final it reads the light and box once more.
- Every read is a GET through the panel's usual pool. Several games can be open in turn, in one tab or several.

**Then**: ⚙ (or 🔧) → **Save Real's answers** downloads `realora-answers-<date>.jsonl`. Upload it to Claude Code.
- The file never holds Real's chat, an account page, a price, a viewer's name or marks, a key or anything of the sign-in.
- It holds the game data the panel read, with Real's lines as names and numbers only.
- It keeps the last 3 days, up to 48 MB.

**Replaying it here**:
- `node tools/watch/answers.js <file>` lists the games in the file (`GAME=sport:id  AWAY @ HOME …`).
- `GAME=<sport:id> OUT=<scratch dir> node tools/watch/answers.js <file>` replays one game. It runs the real script in headless Chrome.
  Every read of Real is answered from the file with the copy kept latest at or before the replay's clock, and the game's own state is
  never served from the future. The page's clock is the file's.
- Every Claude call is written to `OUT/req_NN_<step>/` (`system.txt`, `user_N.txt`, `schema.json`, `meta.json`). The replay's clock waits
  until an agent writes `answer.json`, the JSON object Claude would return for that step.
- Each step's views go to `OUT/sNN/` (`panel2.txt`, `preds2.json`, `diag2.json`, `shot2.png`), as with `harness.js`.
- Options: `STEP` (seconds of the file per step, 240), `WAIT` (real seconds per step, 75), `FROM` / `TO`, `SCRIPT` (your own copy of the
  script), `SETTINGS` (JSON merged into the panel's settings), `CLAUDE=none` (no key, "Keep Real's answers" on: the panel as the
  helper saw it).
- Every read the panel makes is listed in `OUT/requests.log` (the replay's clock, the step, the path), to check how often it reads. The
  clock jumps a step at a time, so timers that are apart in real use fall due together at a step's start (a `/light` pair, say).
- The panel says the version of the script it runs (its `@version`).
- A read the file has no copy of is answered 404 and counted in `OUT/unknown.json`.
- Nothing leaves this machine. Real, Anthropic, Kalshi, Edge and the outside clocks are never asked, and a non-GET request is stopped and
  listed.

## Two sources, one evening (1.95.0)
- `replay_both.js`: a recorded evening of Real's answers and of BALLDONTLIE's looks, played into the real script at their real times, with either of them cut at will (`--cut-real`, `--cut-bd`, `--tap`): what stands on the main screen at every look, counts at the end. The recordings are kept outside the repository.
- `replay_plays.js`: a finished game's play-by-play, minute by minute.

`pvback.js` (1.108.2) plays a recorded game back, opened at many minutes, and counts the numbers shown ahead of Real's box that the box never came to. No network.
