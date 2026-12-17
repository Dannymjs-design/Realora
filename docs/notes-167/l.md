# 1.67.0 (l) — the panel runs better

Group (l) of 1.67.0. The user's words: "Also check if there is any code that can help the panel run better not sure if ultracode would help with that" (Dec 17 2026), and on Dec 13: "im just having issues with lagging when its in use . i dont want to reduce what we have and i dont want to mess anything up". The rule for this group: nothing the panel shows or does changes. Only the work it takes to show it changes.

Branch `feat/167l-perf`, from 1.66.0 (ca2f3c2). The script's `@version` is left alone; the merge sets it.

## (1) HISTORY block

- **1.67.0 (l) — the panel runs better: the same panel for about half the work** (the user, Dec 17 2026: "Also check if there is any code that can help the panel run better not sure if ultracode would help with that"; Dec 13: "im just having issues with lagging when its in use . i dont want to reduce what we have and i dont want to mess anything up").
  - How it was measured: a headless Chrome profiler over the games-list watcher's snapshots (MIL @ HOU in play, 13 props, a 6-reading store), with a learner padded to a full season's size (~50 KB) and 2500 summaries a sport in the cache. Seven moments were profiled: Team picks, Props, Projections, a games list, the picker, coming back to the tab, and an in-game reading landing. The two biggest costs were storage reads. Each read is a copy of the whole value. The learner and its backup were read ~200 times a second on a live game's Team picks. A reading's briefing read and parsed the same 2500 summaries 6 to 17 times. The numbers are under MEASUREMENTS below.
  - **The learner, kept a moment** (`lrnRO`, `LRN_MS`, `lrnMemo`, `lrnVer`):
    - What it changes: the live tracker asks a sport's spreads (`learnedSd` in `trackPick0`'s `wsd` / `sdAt`, `lvlNoBand`'s keys) several times a line, for every line, at every draw and every 600 ms re-pricing. Each ask was a `getLearn`: two whole-record reads (the learner and its backup). Now `learnedSd`'s default record is the one read at most `LRN_MS` (2 s) ago.
    - When it is read again: after any write of this tab to `learn:` / `learnbak:` (`stVer`), after 2 s (another tab's review), and when the clock goes back.
    - What is never kept (review): a record from a failed read (`unread`: the day's backup or nothing). As in 1.66.0, it is for its one ask only, and the next ask reads again (1.28: a failed read never passes for the record). Nor is a record with no graded games kept. It is the prior anyway, and a missing record whose backup couldn't be read this time is put back at the next ask, as before.
    - Read only: `learnedSd` reads `L.score`, nothing else. Everything that changes a record (`updateLearn`, `calibrate`, `learnSave`…) still reads it with `getLearn`.
    - What you see: the same spreads, so the same chances and ranges.
  - **Storage writes counted** (`stVers`, `stFam`, `stBump`, `stVer`): every write of this tab goes through `gsOk`, which counts it by the key's family (up to the first ':') before it writes. A copy kept of something read from storage is used only while its family's count stands.
  - **The league pools, kept a moment** (`poolPairs`, `POOL_MS`, `poolMemo`, `poolVer`, `poolSweep`, `poolGc`):
    - Which pools: `flowPool`, `pbpPool` and `askedReadings`' `pbpAll` read the cache's index, then up to 2500 summaries. Each summary was parsed again for each of a briefing's 6 to 17 sections that ask, and `scoringShape` asks once more.
    - What is kept: the newest `max` keys of a family and their summaries, in the order read. Each caller still filters them and adds its reading's own `extra` as before.
    - When they are read again: after this tab writes to the cache (a put, a flush, its index, a summary read again from Real; the pending puts are part of the key too), and after 8 s for another tab's puts. A pool is kept `POOL_MS` (8 s) from when it was read: a hit doesn't extend it, so another tab's puts are 8 s late at most. `poolGc` sweeps the old ones, so a reading's pools aren't kept after it.
    - What is never kept (review): a pool made from a read Tampermonkey refused, whether the index or one summary. As in 1.66.0, it is for its one ask only, never an empty or a short pool for the next 8 s. A summary the index lists but storage no longer has (another tab's trim) is no refusal: it would be the same at the next read.
    - Why sharing is safe: the summaries never change once saved, and no section writes to them. That was checked caller by caller: `goalsOf`, `flowRow`, `wholeTl`, `qHist`, `halves`, the sections' own loops. The `extra` summaries were always shared the same way.
  - **BLOWOUTS & DROUGHTS' league average, once a step** (`avgAt`): the comparison was the same games' rate over the same minutes, for every game that reached a 25+ margin (and for every side down 30+). It was recomputed for every such game over the whole pool, O(n²) on a league's 2500 games. Margins are reached on the 16-step grid, so the average for a step is now worked out once (`allAt`, `ownAt`). It is the same arithmetic in the same order, so the text is word for word the same.
  - **The live lines' ticker reads a line's numbers once** (`tickLiveNow`'s `kid.d`, `tickSw`):
    - Before: every animation frame read about 14 `data-*` strings from each ticking line's `dataset` and parsed them, and made a new colour-swap closure for each line. That was most of the frame's own time.
    - Now: a line's numbers are parsed once with its two children, on the line's first frame. A line's `data-*` never change once drawn. The one the ticker writes itself, `data-go` (the glide), is still written on the element, and a redraw makes new elements.
    - What you see: the same text and the same colour classes, written in the same order.
  - **A combo's chance now, cut from each leg's ranking** (`sgpOrd`, `sgpCut`, `sgpOrdMade`):
    - Before: every 1.2 s while a combo is on screen, `sgpCountNow` ranked each open leg's 32768 simulated games afresh at its chance now (a copy and a selection, or a count by level). Only the cut point moves with the clock.
    - What is kept: the part that doesn't move, once a leg. That is its draws sorted, or for whole numbers `sgpBits`' own count by level, with each level's tie-breaks sorted when first cut there. It is kept on the simulation (`sim.ord`).
    - How it is cut: `sgpCut` cuts it the way `sgpBits` does. It takes the same threshold, then the draws above it, then the draws on it in draw order. So the draws and the count are the same.
    - What is left to `sgpBits`: a leg whose numbers hold a NaN (`false`), and legs past the two a second that are ranked (`sgpOrdMade`). A sort is a few cuts' work, so the first look after a reading never costs more than before.
  - Rules: nothing new is sent anywhere, read from Real or stored. No cadence changes and no setting is added. Display and prices are the same. No string the tests replace was touched. A memo is only a copy of what storage or the arithmetic already gave, and it is dropped when its source changes.
  - Tests: `tests/v167l_unit.js` (26 checks; with `RP_FILE` set to 1.66.0's copy, 12 fail, at least one in every §). It checks:
    - §1: the learner's spreads are equal to `getLearn`'s at every part of the game. 300 asks make 1 read. A `learnSave` is seen at once, another tab's write within `LRN_MS`, and a clock gone back reads it again.
    - §2: `flowPool` and `pbpPool` are equal to an uncached read, and 15 more asks read nothing. A `cachePut` is seen at once, before and after its flush, and another tab's put after `POOL_MS`. `extra` is still added.
    - §3: BLOWOUTS & DROUGHTS over a 900-game league is word for word 1.66.0's, at ~0.45 of the time.
    - §4: 3 s of frames make every write 1.66.0 makes, in the same order. A line's `data-*` are read only at its first frame (1.66.0: 4560 reads).
    - §5: `sgpCountNow` is equal to the `sgpBits` way at 17 chances for every leg of the five sports' combos (225 legs, continuous and whole). It is also equal for 200 random combos of two and three legs, and bit for bit through `sgpCut`. The ranking is kept, two legs are ranked a second, and a NaN leg is left to `sgpBits`.
  - `tests/v167l.js` runs in Chrome: Team picks in play tick with Real's clock, each line at its own numbers. The learner is read 0.5 times a second (1.66.0: 36.4). With Real's clock stopped, the chances and ranges stand still until another tab's review is written, and move once it is. The requests are GET only, and there are no page errors.
  - `tests/v167l_rev_unit.js` (13 checks), the review's findings. With `RP_FILE` set to the build before the review, §1 and §2 fail (5 checks). It checks:
    - §1: a learner record from a failed read is for its one ask only, and so is a record missing whose backup was refused.
    - §2: a pool from a refused index or summary is for its one ask only. A summary listed but gone still lets the pool be kept.
    - §3: BLOWOUTS & DROUGHTS reads the league's timelines under half as often as 1.66.0 (0.18), for the same text. This is measured, where the check before was a pattern over the source.
    - §4: the ticker against 1.66.0, on lines carrying every `data-*` it reads, with their colour classes and a high / low logged. It also checks that the comparison catches `l: +ds.l`.
    - §5: a pool asked for all through its 8 s is read again at `POOL_MS` from its read.

## (2) CLAUDE.md layout-list text

1.67.0 (l) (the panel runs better — nothing shown changes):
- `stVers` / `stFam` / `stBump` / `stVer`: every write of this tab counted by its key's family in `gsOk`, before the write. A copy kept of something read from storage is used only while its family's count stands.
- `lrnRO` / `LRN_MS` / `lrnMemo` / `lrnVer`: `learnedSd`'s default record, read at most 2 s ago. It is read again after a write of this tab to `learn:` / `learnbak:`, and after 2 s for another tab's. A record from a failed read (`unread`), or one with no graded games, is never kept. It is read only; anything that changes a record still uses `getLearn`.
- `poolPairs` / `POOL_MS` / `poolMemo` / `poolVer` / `poolSweep` / `poolGc`: the league pools' summaries (`flowPool`, `pbpPool`, `pbpAll`) kept 8 s at most. They are read again after this tab's cache put, flush or index write. A pool is kept 8 s from when it was read (a hit doesn't extend it), and `poolGc` sweeps the old ones. A pool from a read Tampermonkey refused (the index, or a summary) is never kept. The summaries are shared and never written.
- `avgAt`: BLOWOUTS & DROUGHTS' "over the same minutes" league average, worked out once a grid step.
- `tickLiveNow`'s `kid.d` / `tickSw`: a ticking line's `data-*` parsed once with its children; `data-go` is still written on the element.
- `sgpOrd` / `sgpCut` / `sgpOrdMade`: a combo leg's draws ranked once (`sim.ord`) and cut at its chance now as `sgpBits` takes them. A NaN leg (`false`) and legs past two new rankings a second fall back to `sgpBits`.

No hard rule changes.

## (3) TEST HOOKS

None added. No string that the tests replace was changed or moved. These are checked, and are still in the script: `}, 36000);`, `Date.now() - lastLiveCheck < 69000`, `attachShadow({ mode: 'closed' })`, `if (now - sgpTickAt < 1200) return;`, `if (now - lbTickAt < 600) return;`, `function tickLive() { return slowTime('tick', tickLiveNow); }`, `let tickRaf = 0, `, `d.cw ? clockWhole(x.left)`, `kid.pj.dataset, t = pjFmt(`, `const c = pausedFor() > 0 || staleFor() > 0 ? null : clockNow();`, `cur.sport === 'soccer' ? socTickRun(cur.game, tickBase.left, shown)` and `const CLOCK_READ_MS = 9000;`.

`tests/v167l_unit.js` §3 and §4 compare against 1.66.0's copy from `git show ca2f3c2:real-predictor.user.js`; the commit is on `main`, and CI checks out with `fetch-depth: 0`. `tests/v167l.js` uses the usual browser-test replacements (`saver: true }`, `}, 36000);`, `attachShadow({ mode: 'closed' })`, `const CLOCK_READ_MS = 9000;`).

## (4) READINGS rows

None. Nothing in the briefing changes; BLOWOUTS & DROUGHTS is word for word the same.

## (5) IDEAS NOT BUILT

Found by the slice readers (`map/PERF.md`) and the profiles, and left alone. Each would change something you can see unless it is done with care, or it sits in code another 1.67.0 group is changing.

- **G7 (games-list watch): the first opening of an 11-game list in a tab freezes the page ~0.9 s.** `multiSim` → `sgpSim` and `multiBuild` run inside one `render()`. It is left to the games-list group (its code is being rebuilt in 1.67.0). Two ways to fix it without changing what is shown: warm the list's simulations in slices once the list is on screen or reading (as `sgpWarmList` does for a reading), or a `multiBuildGen` on `sgpSimGen` / `searchG`. Drawing the rows first and the combos after would show a "working out…" placeholder, which is a visible change.
- `loadPreds` is read for every list row on every draw, in the picker, `bgWatch` (every 3 s), `d2Draw` and `boardGames`: up to 16 × 4 whole-reading copies a draw. A memo would need a write counter on `pred:` keys (`stVer('pred:')` is there now), plus `tagBets` on old readings run once. It is left for the games-list group's rebuild.
- `tickCalm` and `tickLiveNow` run `querySelectorAll` every frame. Caching the node lists needs a draw generation that every partial patch also bumps (`lbTick`'s cards, `rkTick`'s rows, `workPatch`, `patchSettings`…). If one is missed, a line stops ticking. Not safe without that.
- `otMix` reprices a whole-game line up to 8 times late in regulation; it could be memoised on the game state and line kind. The `ky()` / `keyedPlan` `JSON.stringify` on every call could use a WeakMap from the names object. `skim()` could cache its regular expressions. `genRows`' `refOf` is O(n²) and could use a Map. `findBox` / `propValue` could use per-box and per-market maps. Each is a small saving per draw that needs its own equality test.
- `setNow` (the settings, ~3 reads a second), `dropFirst` (`dropmem`), `rtLoad` (`readTimes` every second while a reading is made), `spendKindTxt` and `raChunks` (`GM_listValues` while ⚙ or 🔧 is open) could keep tab-memory copies, written through on change.
- `realClient` / `pageAgent`'s store search reads `Function.prototype.toString` over Real's whole bundle every 18–30 s while the store isn't found. It could back off after 3 misses. That changes a cadence the hard rules list, so it needs the user's word.
- `flMemo` clears itself past 30 entries. A list of 41 games rebuilds every model each draw; an LRU of ~200 would fix it.
- A reading's sections (`moreReadings`, `askedReadings`) run whole inside one `briefGen` step. Making them generators would cut a live reading's remaining long tasks further.

## (6) MEASUREMENTS

Headless Chromium 1243, 4 cores (shared with other agents' runs, so expect ±15% noise). The games-list watcher's store (6 readings + a list), MIL @ HOU in play (`nba:24256`, 13 props), a learner padded to a full season (~50 KB a sport) and 2500 summaries a sport in the cache. CPU profile at 250 µs; Chrome's `Performance.getMetrics`; GM_getValue counted by family; frame cost from the time inside `requestAnimationFrame` callbacks. Each moment was measured over 20 s (coming back to the tab: 8 s; a reading: from the click to 8 s after it lands, ~37 s). The final run is 1.66.0 against this build, one after the other on the same machine.

| moment | script ms/s | task ms/s | storage reads/s (ms/s) | long tasks (total) | ms a frame |
|---|---|---|---|---|---|
| Team picks, in play | 105.8 → 51.3 | 253.5 → 186.8 | 201.2 (54.0) → 9.2 (1.1) | 3 (679 ms) → 3 (207 ms) | 1.615 → 0.775 |
| Props, in play | 42.0 → 33.1 | 163.0 → 148.7 | 75.6 (15.7) → 6.5 (0.5) | 4 (561 ms) → 3 (201 ms) | 0.677 → 0.509 |
| Projections, in play | 35.5 → 21.5 | 95.1 → 70.0 | 42.2 (9.0) → 6.9 (0.8) | 2 (272 ms) → 1 (57 ms) | 0.553 → 0.309 |
| games list open | 5.1 → 5.4 | 13.9 → 15.9 | 28.0 → 25.2 | 0 → 0 | — |
| the picker | 1.5 → 1.5 | 15.6 → 12.9 | 24.8 → 22.7 | 0 → 0 | — |
| coming back to the tab (8 s) | 138.9 → 45.4 | 273.4 → 170.9 | 250.1 (73.0) → 9.6 (0.5) | 3 (597 ms) → 2 (142 ms) | 1.644 → 0.783 |
| an in-game reading landing | 121.5 → 54.2 | 346.5 → 228.7 | 1344.0 (87.1) → 82.5 (1.7) | 18 (4653 ms) → 9 (779 ms) | 0.548 → 0.256 |

Per change, from the profiles (ms of CPU over the measured window, 1.66.0 → 1.67.0 (l)):

- **learner memo**, Team picks over 20 s: `getLearn` 1064.9 → 7.9 ms; learner and backup reads ~3700 → ~18. On its own (an earlier run with only this change): script 88.2 → 56.6 ms/s, long tasks 539 → 248 ms. In Chrome (`tests/v167l.js`) the learner is read 36.4 → 0.5 times a second.
- **league pools** (a reading landing, ~37 s): `flowPool` 572 → 57 ms; summary reads 42,541 → 2541 (one pass); `briefGen` 1630 → 298 ms. In Node over a 900-game league (`tests/v167l_unit.js` §2), 15 more pool asks read 0 summaries, against 4500 before.
- **BLOWOUTS avgAt**: `askedReadings` 1337 → 154 ms in the reading. In Node, BLOWOUTS & DROUGHTS over 900 games took 220 → 92 ms.
- **ticker's data-***: `tickLiveNow`'s own time 265.8 → 153.6 ms over 20 s of Team picks. The headless profiler puts part of what's left on the `requestAnimationFrame` call. Measured inside the callbacks over a reading landing, 1.66.0 with only this change takes 0.443 ms a frame (1.66.0: 0.500–0.536; the learner memo alone: 0.313; every change: 0.255–0.277). In Node, 3 s of frames read `dataset` 4560 times before, and once a line now.
- **combo ranking**: `sgpCountNow` 145.4 → 62.6 ms over 20 s of Team picks, while its legs are still ranked two a second at the start; `sgpTickNow` 303.6 → 185.1 ms.
- Storage reads overall: Team picks 201 → 9 a second; a reading landing 1344 → 83 a second.

Nothing shown changed. With Real's clock frozen, the panel's text after a reading is the same line for line between 1.66.0 and this build, apart from the clock shown and the numbers that move with it. With the clock running, each build is the same run to run. The two builds differ only in which moment the reading was made at (a slower build reads later in the game), and every subset of the changes landed on one of the same two outcomes.

## (7) REVIEW

Five findings, all CONFIRMED. Each fix has a check in `tests/v167l_rev_unit.js`. Run against the build before the review (`RP_FILE=/tmp/pre_l.js`, from `git show claude/funny-ritchie-lbf57v:real-predictor.user.js`), §1 and §2 fail (5 checks).

- **l1 (important): a learner record from a failed read was kept 2 s.** CONFIRMED. When `GM_getValue('learn:{sport}')` throws, `getLearn` gives the day's backup or nothing, marked `unread` and meant for that one ask. `lrnRO` kept it for `LRN_MS` all the same. For 2 s every live line was then priced and ranged on the prior spreads, and `bandHold` kept the narrower range for the rest of the game.
  - Fixed: `lrnRO` keeps no record marked `unread`. It also keeps none with no graded games, which is the prior anyway and costs little to read again. That second rule covers a record that is missing while its backup's read is refused: the next ask puts the backup back, as in 1.66.0.
  - Checks §1 (4): the record refused once gives the prior at that ask, then the record's own spread 16 ms on (18.08, against 12.00 on the build before). A record read after that is kept as before (60 asks, no read). A missing record whose backup is refused once is put back at the next ask. A sport with no learner gives the prior at every ask.
- **l2 (minor): a pool from a failed index read was kept 8 s.** CONFIRMED. When `flowidx2`'s read throws, `cacheIdxRead()` gives null and `cacheIndex()` falls back to []. `poolPairs` kept that empty pool, so every section of a briefing in the next 8 s had no league pool. The same went for a pool missing a summary whose read was refused.
  - Fixed: `poolPairs` reads the index itself (`cacheIdxRead`) and each summary as `cacheGet` does, but tells a refusal apart from a value that is missing or can't be parsed. A pool is kept only when nothing was refused. A summary the index lists but storage no longer has (another tab's trim) is no refusal, so that pool is kept as before.
  - Left: the 1.27 list's read (`cacheOldRead`, inside `cacheIndex`) can't be told from an absent list. Once a flush has run, it holds nothing the index lacks.
  - Checks §2 (5): the index refused once gives 0, then 200 at 50 ms (the build before: 0 for 8 s). One summary refused once gives 199, then 200. A summary listed but gone still lets the pool be kept (15 asks, no read). `pbpPool` gives 0, then 40.
- **l3 (minor): the browser test's cross-tab check passed with nothing written.** CONFIRMED. `before` and `after` were the lines' containers' text 9 s apart with Real's clock running, so the clock alone made them differ. The `learn:` reads went up through `getLearn`'s other callers either way.
  - Fixed in `tests/v167l.js`: Real's clock is stopped first, and the check compares what the spreads move and the clock doesn't, the chance percentages and the "likely" ranges. A new check makes sure they stand still over 7 s with nothing written (33 percentages, the clock at 33:21). After the write they move within 7 s (`LRN_MS` and the next draw: 79% → 91%, 62% → 67%), with the clock where it was.
  - Shown: with `window.__store['learn:nba'] = l;` replaced by `void l;` the check fails, and it fails with `LRN_MS` set to 1e9 too (a build that never reads another tab's record again). Both runs: 7 checks, 1 wrong.
- **l4 (minor): `tests/v167l_unit.js` §4 never compared the colour classes, and §3's only check that failed on 1.66.0 was a pattern.** CONFIRMED. §4's stand-in lines had no `data-o` / `l` / `dr` / `u` / `r` / `hd` / `hs` / `cw`, no `classList` and no `.pjr` beside them. So a build with `l: +ds.l` passed all 26 checks, even though a line with an empty or missing `data-l` takes a colour 1.66.0 never gave it.
  - Fixed: in `tests/v167l_rev_unit.js`, §4 runs the ticker against 1.66.0 on eight lines that carry every `data-*` it reads, with `classList` stand-ins logging add / remove / toggle, titles, and a high / low beside one. The marks sit across the 3 s the clocks run, so the time left's and the projection's colours both change: 254 writes, equal. On a copy with `l: +ds.l`, it gives 251 writes and fails. A second check makes that copy itself and asserts the difference.
  - `hd: +ds.hd` is no regression: the script writes `data-hd="1"` only, and `+'1'` is as true as `'1'`.
  - §3 now measures: the 900-game league's timeline rows are counted as BLOWOUTS & DROUGHTS reads them. The text is word for word 1.66.0's, at 0.18 of its reads (682,389 against 3,857,349). On 1.66.0 the ratio is 1 and the check fails.
- **l5 (minor, docs): "let go 8 s after the last ask".** CONFIRMED. A hit never refreshed a pool's time: `poolSweep` drops it `POOL_MS` from when it was read, and during a long briefing it is read again every 8 s. That is right as it is, because refreshing on a hit would let another tab's puts be missed for longer than 8 s.
  - Fixed: the words are changed in the HISTORY block, the CLAUDE.md layout text above and the code comment at `poolGc`: "kept `POOL_MS` (8 s) from when it was read — a hit doesn't extend it".
  - Check §5 pins that: a pool asked for at 1, 3, 5, 7 and 7.999 s reads nothing, and at 8 s it is read again. It passes on the build before as well, because the code was right and only its description was wrong.

Run: `node --check`, `tests/v167l_unit.js` (26, 0 wrong), `tests/v167l_rev_unit.js` (13, 0 wrong). These unit tests name a changed function, and each ends 0 wrong: `review125`, `state`, `v126_hoops`, `v128_deep`, `v132_sgp_review`, `v150_nhl`, `v159`. `tracker` (which prints its rows and no tally) exits 0. Browser tests: `v167l` (7 checks, 0 wrong), `deep` (17), `v165h` (12) and `projlive` (10), each ending `errors []` and 0 wrong.
