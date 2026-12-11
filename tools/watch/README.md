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
