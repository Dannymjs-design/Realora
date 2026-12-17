# 1.67.0 (l) — the panel runs better

Group (l) of 1.67.0. The user's words: "Also check if there is any code that can help the panel run better not sure if ultracode would help with that" (Dec 17 2026), and on Dec 13: "im just having issues with lagging when its in use . i dont want to reduce what we have and i dont want to mess anything up". The rule for this group: nothing the panel shows or does changes. Only the work it takes to show it changes.

Branch `feat/167l-perf`, from 1.66.0 (ca2f3c2). The script's `@version` is left alone; the merge sets it.

## (1) HISTORY block

- **1.67.0 (l) — the panel runs better: the same panel for about half the work** (the user, Dec 17 2026: "Also check if there is any code that can help the panel run better not sure if ultracode would help with that"; Dec 13: "im just having issues with lagging when its in use . i dont want to reduce what we have and i dont want to mess anything up").
  - How it was measured: a headless Chrome profiler over the games-list watcher's snapshots (MIL @ HOU in play, 13 props, a 6-reading store), with a learner padded to a full season's size (~50 KB) and 2500 summaries a sport in the cache. Seven moments were profiled: Team picks, Props, Projections, a games list, the picker, coming back to the tab, and an in-game reading landing. The two biggest costs were storage reads. Each read is a copy of the whole value. The learner and its backup were read ~200 times a second on a live game's Team picks. A reading's briefing read and parsed the same 2500 summaries 6 to 17 times. The numbers are under MEASUREMENTS below.
  - **The learner, kept a moment** (`lrnRO`, `LRN_MS`, `lrnMemo`, `lrnVer`):
    - What it changes: the live tracker asks a sport's spreads (`learnedSd` in `trackPick0`'s `wsd` / `sdAt`, `lvlNoBand`'s keys) several times a line, for every line, at every draw and every 600 ms re-pricing. Each ask was a `getLearn`: two whole-record reads (the learner and its backup). Now `learnedSd`'s default record is the one read at most `LRN_MS` (2 s) ago.
    - When it is read again: after any write of this tab to `learn:` / `learnbak:` (`stVer`), after 2 s (another tab's review), and when the clock goes back.
    - Read only: `learnedSd` reads `L.score`, nothing else. Everything that changes a record (`updateLearn`, `calibrate`, `learnSave`…) still reads it with `getLearn`.
    - What you see: the same spreads, so the same chances and ranges.
  - **Storage writes counted** (`stVers`, `stFam`, `stBump`, `stVer`): every write of this tab goes through `gsOk`, which counts it by the key's family (up to the first ':') before it writes. A copy kept of something read from storage is used only while its family's count stands.
  - **The league pools, kept a moment** (`poolPairs`, `POOL_MS`, `poolMemo`, `poolVer`, `poolSweep`, `poolGc`):
    - Which pools: `flowPool`, `pbpPool` and `askedReadings`' `pbpAll` read the cache's index, then up to 2500 summaries. Each summary was parsed again for each of a briefing's 6 to 17 sections that ask, and `scoringShape` asks once more.
    - What is kept: the newest `max` keys of a family and their summaries, in the order read. Each caller still filters them and adds its reading's own `extra` as before.
    - When they are read again: after this tab writes to the cache (a put, a flush, its index, a summary read again from Real; the pending puts are part of the key too), and after 8 s for another tab's puts. They are let go 8 s after the last ask (`poolGc`).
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
  - `tests/v167l.js` runs in Chrome: Team picks in play tick with Real's clock, each line at its own numbers. The learner is read 0.5 times a second (1.66.0: 36.4). Another tab's review is picked up, the requests are GET only, and there are no page errors.

## (2) CLAUDE.md layout-list text

1.67.0 (l) (the panel runs better — nothing shown changes):
- `stVers` / `stFam` / `stBump` / `stVer`: every write of this tab counted by its key's family in `gsOk`, before the write. A copy kept of something read from storage is used only while its family's count stands.
- `lrnRO` / `LRN_MS` / `lrnMemo` / `lrnVer`: `learnedSd`'s default record, read at most 2 s ago. It is read again after a write of this tab to `learn:` / `learnbak:`, and after 2 s for another tab's. It is read only; anything that changes a record still uses `getLearn`.
- `poolPairs` / `POOL_MS` / `poolMemo` / `poolVer` / `poolSweep` / `poolGc`: the league pools' summaries (`flowPool`, `pbpPool`, `pbpAll`) kept 8 s at most. They are read again after this tab's cache put, flush or index write, and let go 8 s after the last ask. The summaries are shared and never written.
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
