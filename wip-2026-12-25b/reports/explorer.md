# Explorer critic: item 4 and the snapshot half of item 5

Tree read: `/tmp/claude-0/s/146292039528/scratchpad/r5/wt-phase1/real-predictor.user.js` (1.84.48). Nothing edited.

Three of his four engine asks are already built and measured, and the fourth was measured and refused for basketball. The quarter number cannot be improved by more than about 1% whatever share rule is used. The only real hole is that nothing is kept or graded.

## 1. His statements

| His statement | Verdict | Proof |
|---|---|---|
| Teammate-out isn't fed into `sxVr*` | **Wrong: already there** (1.84.8) | `sxVrVol` :48829–48841: `T.miss(gone, q)` gives the missing usual minutes of his group and of the side, with fitted weights `mq`, `m`; rates take it too (`bm` in `sxVrOf` :48847). `out()` in `sxVrFor` :48904 reads Real's notes (`hmNote`), soccer's elevens and who missed the last game. |
| Quarters rely only on league tables (`SX_ENG` / `SX_NK`) | **Wrong: already there** for basketball | `sxNbU` :49115–49119 takes his own quarters from the plays already fetched, held to the league's `SX_EQ` (:48751) with 70 games' weight (`SX_NK` :49047). `SX_ENG` is only the in-play rotation. Other sports use the league clock; own shares "said nothing" there (comment :49046). |
| No pre-game rout haircut | **Half** | The expected margin is in for hockey, soccer and football (`sxVrMar` :48824, `md` / `be`). Basketball's was measured and left out (comment :48786). In play the rout cut exists (`sxNbW` :49126). It does not come from `hmMdl`. |
| No last-season blend | **Half** | `sxEBase` :48776–48778 blends last season at up to 6 games' weight, scaled to this season's minutes, when he has 10+ games of it. But once the 1.84.8 projection takes over (8+ rows held, :48907 and :48959) it replaces that number and has no last season in it. No team-continuity term anywhere. |
| No pre-game lock-in | **Half** | In play the page shows "was" beside the live number (`v0`; `sxPjA` :53512–53529), but it is worked out again each time, not locked. Our own line is held in tab memory only (`SX_OLN` :49382). After the final nothing says what was projected. |
| No grading or learning loop | **Right** | `sxSaved` (:47105) keeps the page's settings, never a number. All grading is offline (`tools/replay/est`). |

## 2. What I measured (NBA, games before Dec 24)

**Teammate out** (`tools/replay/est/tonight.js` as in the tree; class = 25+ usual minutes missing). Before = the old average-based estimate, after = today's page.

| Older games (to Nov 30) | Games | Miss before → after | Average error before → after |
|---|---|---|---|
| Points, who sits known | 546 | 5.40 → 5.19 (−4.0%) | −2.60 → −0.78 |
| Rebounds, who sits known | 546 | 1.92 → 1.84 (−4.1%) | −0.65 → −0.09 |
| Points + rebounds + assists, who sits known | 546 | 6.83 → 6.45 (−5.6%) | −3.40 → −0.52 |
| Points, only last game's absentees known | 248 | 4.61 → 4.79 (**+4.1%**) | −1.67 → +0.28 |
| Points + rebounds + assists, same | 248 | 5.76 → 6.05 (**+5.0%**) | −2.42 → +0.69 |

On Dec 1–23 (described only) it repeats: points −5.4%, the three together −8.6% with the absentees known; points +1.7%, rebounds +7.8% without. So the hand-on works and removes most of the under-projection, but all of its worth is knowing who sits. The kit feeds it the truth; how good Real's notes are before tip has never been measured.

**1st quarter** (my `q1.py`: 180 players with plays read, mostly starters, each game from at least 8 earlier ones; role priors fitted to Dec 4, the 1,200 games after shown). The whole-game number is the same for every row, so only the share differs.

| 1Q points | Miss | vs page |
|---|---|---|
| League share only | 2.427 | +0.7% |
| **Page today (own share, 70 games' pull)** | 2.411 | – |
| His rival: own share, 10 games' pull | 2.399 | −0.5% |
| Own 1Q average, no pull | 2.405 | −0.3% |
| Starter / bench prior, 30 games' pull | 2.394 | −0.7% |

- 1Q rebounds (674 games, rebuilt roughly from the running line): every variant sits between −0.2% and +1.5% of the page; the raw own average is worst.
- The miss is about half the number itself (2.4 on roughly 4.7 points). A quarter is mostly noise, and no share rule moves it by more than 0.7%.
- Seeing 0.7% for certain would need on the order of 10,000 player-games.

**Rout haircut, basketball** (4,029 older player-games, by a margin expected from both sides' last 15):

| Starters (28+ min) | Games | Minutes projected − played |
|---|---|---|
| Expected margin 12+ | 408 | −0.09 |
| Expected margin under 7 | 563 | −0.36 |

The difference is about a quarter of a minute, or 0.2 points. A lopsided-looking game ended only 2.6 points wider (13.9 against 11.3). There is nothing to cut.

## 3. Gaps, ranked by worth over work

1. **Nothing is kept, so nothing can be graded: build (small).**
   - **What:** at the first pre-game look of a page, a starred page or a shown row, store one row: sport, player, stat, part, game, start, mean, spread, source (ours / model / reading), reason code, line number, version. One row per player, stat and game; the first one stands.
   - **Storage:** about 90 bytes each. He looks at perhaps 50–300 a night; kept until graded and three days more, capped at 2,000, that is under 0.25 MB against a 48 MB cap. Graded rows fold into sums by sport × stat × part × reason, a few KB kept for good.
   - **Display:** one quiet "before the game: 24.6" beside the live number and at the final. The slot (`was`) exists; only its source changes from recomputed to stored.
   - **Grading:** whole-game numbers from the bulk box rows the main screen already reads each evening, with no new read. Quarters only where his plays or the on-screen break boxes are already held; grading them for everyone would need the per-player reads he forbids.
   - **Touches:** a new storage key of its own. `v171_sx_engine_unit` 7b allows exactly two writes in the engine block, so it needs an intended change, flagged. `sxLend` must cover any new memory.
   - **Proof:** a unit test, plus the record's sums matching `tools/replay/est` on the same games.
2. **"Missed the last game, no note" counts as fully out (`out()` :48904): measure first (small).** That branch is the +4–5% worse case above. I tried half weight and "share of the last three missed"; both were worse, because past games count absentees fully and tonight then looks healthier than usual. A fix must weigh both sides alike. Gap 1's record, split by reason code, would show how often this branch fires.
3. **Last season missing from the 1.84.8 projection at 8–19 games: measure first (small).** The README puts last season at 2.3% of the miss after 3–5 games; the projection's own gain in an unchanged role is 0.3–0.5%. Worth roughly 0.5–1.5% in October–November and for players back from long absences, nothing in late December. The kit holds both seasons. Stay at one season back.
4. **Two rules for one quarter: build with item 7 (small, saves code).** The line of our own for a part uses `sxEst0` :48961–48962 (10 games' pull plus the part's own average). The projection uses `sxNbW` (70). They scored 2.400 and 2.411, no real difference. Keep one, so the line and the number can't disagree. The owner's "our line stays the same" applies to the whole game; ask him before touching a part's.

## 4. My additions

- **A scorecard, not an on-device learner.** Seeing a 0.25-point bias in NBA points needs about 2,300 graded numbers per cell; his own looks give perhaps 100 a night, picked by him. Show "ours against what came" by stat and reason; corrections stay offline, refitted on the kit's 123,500 games each release.
- **Record Real's notes as they stood before tip** (already read; status words only). It is the missing input for measuring the hand-on honestly.
- **Starter / bench as the prior for quarter shares:** −0.7% at best. Don't.

## 5. What I'd tell him not to do

- **Quarter shares:** done and at the floor. A lighter pull gains 0.5% and brings back the drift the 70 was chosen to stop (an unbegun 4th quarter moving 4.7 → 5.5).
- **A rout haircut from `hmMdl` for basketball:** refused once, and again here.
- **Feeding shrunk error corrections from his snapshots back into `sxVr*` / `sxNbOf`:** too few games per cell, a self-selected sample, and constants already fitted on 50 times more. It would add noise and a second source of truth.
- **Sharing math with the main models** (item 7): the explorer's isolation tests are worth more than the lines saved. Merge only inside the explorer (gap 4).

## 6. What I could not find out

- How right Real's injury notes are before tip. No archive exists, so the true gain lies between −5% and +4%.
- Rebounds by quarter exactly (plays carry only the running line), and bench players (39–218 games in the sample).
- The page's live number: not re-measured. `sxEnRest` was fitted and scored in 1.84.7 and 1.84.26; I read the code only.
- WNBA, colleges and other sports' parts: not run.
- Whether the projection's mean is biased. The kit scores the middle, not the mean now shown (about −0.9 points on the middle).

Everything is in `/tmp/claude-0/s/146292039528/scratchpad/r13/explorer/`: `q1-nba.txt` and `teammate-out.txt` hold the full outputs; `q1.py`, `tonight2.js` and `tonight3.js` are the scripts.


(0 lines left out: they speak of his own record.)
