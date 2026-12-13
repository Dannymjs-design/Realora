# Watching a whole game through the panel

The user asked (Dec 11 2026) for agents to watch real games through the panel — "detect all what i see when viewing a whole game" — and to fix
every defect they find in the same version (CLAUDE.md: "Agents watching games fix what they find"). These are the tools the first run used
(Nuggets @ Warriors). Everything is **GET only and signed out**: `snap.js` and `find.js` abort any non-GET request to Real, and `harness.js`
answers every request itself — nothing goes to Anthropic, Kalshi, Edge or an outside clock. Captured responses stay out of the repository
(keep them in a scratch folder).

1. **Find a game**: `node tools/watch/find.js nba` lists the game pages Real's sport page links to (`https://www.realapp.com/<code>`) and the
   API reads behind them; the game id and team ids are in the feed (`/games/{id}/sport/{sport}/feed`).
2. **Snapshot it through the game**: `WORK=<scratch> GID=… SPORT=… PAGE=… tools/watch/loop.sh` saves every GET Real's own page makes, every
   4 minutes, into `s00`, `s01`, … until the game has been final twice. Once, at the start, also save each team's page into `team_<KEY>`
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
   edited while it watches): the game id and team ids from the feed; `loop.sh` in the background (a snapshot every 4 minutes until final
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
design); "The reading doesn't add up" (the stand-in's period_points); goal windows "unseen" (the snapshots move the clock ~4 minutes at a
time); "No polls on this game yet" in play. Learned: `git worktree` folders land in `.claude/worktrees/` (add it to `.git/info/exclude`,
remove them after merging); a `//` comment inside a one-line arrow function comments out the rest of the line (use `/* */`); tests that
pull code by text markers break if a helper moves out of their block; a `BETS_V` bump needs `tests/fold_unit.js` / `live121_unit.js`.

## The games list (🎯) on many games at once
- `collect.js` — one snapshot loop for every game of a run (signed out, GET only, two reads at a time, spaced, back-off on a 429; only changed responses written, gzipped): `snaps/<sport>_<id>/`, `teams/`, `players/`, `daylists/`. Its header says how to run it.
- `gameslist.js` — the harness: one headless browser per list (each its own storage), each holding its games list on screen, served from those snapshots with a stand-in Claude per sport; after each collector round it dumps every view and the 🔧 log to `OUT/list<N>/step<NN>/`. Its header gives the plan file's shape and the run settings. Snapshots are never committed; delete them once the run is merged.
- Control files in `WORK` / `OUT`, read as the run goes: `collect-max` (`1@<ISO>`: one read at a time from then — when another watch reads Real too), `collect-cut` (`{"startFrom": ISO, "at": ISO}`: from `at` on, games starting at or after `startFrom` are no longer read), `stop-gl` (the harness dumps every tab once more and stops), `STATUS-NOTE.txt` (its text is added to every `STATUS.txt` — a restart, a gap in the snapshots). A SIGTERM saves each tab's storage before the harness stops.
