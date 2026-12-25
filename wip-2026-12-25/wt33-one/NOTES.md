# Step 3, first version (branch wt33-one): where it stands — paused Dec 25 2026, 3:45 PM Eastern

The task is `keep/S3a.md`. "A side's live number is the same on every screen, and the parts of a game add up." Deciding figure: agreement, not accuracy.
Nothing is finished: four WIP commits on `wt33-one` (over `bb9b746`, 1.84.52), every one parses (`node --check`), NO unit test has been run on any of them. Do not merge.

| commit | what | proof so far |
|---|---|---|
| 79abce8 part 1 | the main screen's side numbers in play ask the tracker: `SX_TRKR` / `sxTrkRec` / `sxTrk` / `sxTrkOn` / `sxTrkOf` before `sxProjOf`; `hmMdl`, `hmMdlNow`, `hmRd`, `hmLiveLand`, `hmPj` | compared with the tile (below); no unit test |
| 2afa0b7 part 2 | a side's stat page: its line's chance, a win, overtime / shoot-out / both to score / clean sheet from the tracker: `sxNsTwo` (`pr`), `sxEstSd` (`ch`), `sxEnLn`, `sxPjA`; `sxENx`'s live number and `askT` taken out (dead) | none |
| b4024ce part 3 | an NHL side's own total level in the 3rd (`trackPick0`'s `flr`, never under `noNote`), a list row level in the 9th (`multiOnTrack` with `xiGame`), who wins a part still to come (`sxPjA`'s `on2`) | none |
| 8ceebfc part 4 | the parts on the Projections tab shared out from the Final: `partRows` (`told`, `moved`), `rowBase`, `projLive` (`left`, `nw`), `gameProjHtml`'s title | none |

## 1. What stands
- Part 1 against the Total and Spread tiles, 72 made-up states of all team sports: the row and the side's page, with the game on screen and with another one on screen, are the tile's number in every state where the tile has one
  (total 0 of 72 apart, margin 0 of 72, each side's own score on the page 0 of 72 from the Projections tab's; in 5 the tile has none: the NHL level at "End 3rd" and in overtime — it says "sudden death" —, three clocks at a bare 0:00 not called yet).
  Command: `node states.js --file=<commit 1's script> --v` → `keep/out/part1_states.txt`. In all: 5,249 pairs, 363 differ, 90 said by one screen alone.
- 1.84.52 before it, with an older form of the same script: 68 states, 1,998 pairs, 457 differ (another game on screen: total 50 of 68, margin 25 of 68) → `keep/out/base_states_old_harness.txt`. The new form has NOT been run on 1.84.52.
- What the 363 are: overtime's chance on the page 48 of 64 on each screen (NHL level 5:00 left 75 % by the tracker, 47 % on the page), a shoot-out 9 of 11, a win in regulation 9 of 11, both to score and a clean sheet 3 of 8 each, the page's arrows
  against the card's chance 30 + 24 + 21 of 900 a screen, a win's arrow 9 and 5 of 138 (part 2 is written for these); the row's arrow on a total 6 of 301 a screen (two the NHL's sudden death, four at a line that looks to be the number itself to the rounding: states.js leaves such a line out now); an NHL side's own total 2.2 / 2.5 at 2-2 with 5:00 left and the list's row 8.5 / 6.5 level in the 9th (part 3 is written for these); the winner's card 37 of 69 is the
  script's own fault (its card had no price from the reading's moment: put right since in states.js, not run again).
- Baseline of 19 unit tests on 1.84.52: all right (`keep/out/base_tests.txt`). Its last line, `wiring`, may have run on a half-changed script: not a baseline.
- Size (`node S/r13/size.js <script> <base>`; plain bytes over 1.84.52): part 1 +4,179, part 2 −742, part 3 −202, part 4 −1,873: **+1,362 in all, still to be taken back** (comments that only tell old versions, in `projLive`'s head and `hmPj`).

## 2. Half done
- Parts 2 to 4 have never been run. `strips.js` (every sentence of a side's page, two builds side by side), `parts.js` (recorded games: parts against the Final, a part's card against its row, 🔍's part against the row) and `tuning.js` (row against tile on the
  tuning games) are written and have never been run either; parts.js and tuning.js need the recorded games (`WORK/bf`, see 5).
- Not written: `RULE.md`, the new test (`tests/v233_one_number_unit.js`: name free), the docs/HISTORY.md block (label NEXT) and its "Tests by version" line, the CLAUDE.md lines, the cost of a draw with 16 games in play.
- Pins that must move, each with a comment saying why: `v180_home_guard_unit` 1a (`sxENx:hmMdlNow` leaves the list), `v128_live_unit` (lines 71, 72, 243: "Q4 28" as read becomes its share of the Final's rest; "the parts may not add up to it exactly"), `v141_unit`
  (the same title), perhaps `v187_live_proj_unit` 5f / 5f2. (Found by reading, not by running.)

## 3. Open choices, with what I would do
- "A run in the 1st inning": the tracker reads the 1st as half over whichever half is on (24.6 % at the first pitch with 8.8 runs projected: `node dbg4.js`). Part 2 now takes that number: give the page its own formula back for `yrfi` and write the reason down.
- A part's own card in soccer, the NHL and baseball goes by its own made-up score (`rowRec`; `rowBase` is null there), the tab by the Final: parts.js will say how far apart they are. Near nothing: leave it, said. Else let soccer and baseball through `partRows` too.
- The Periods box on Team picks (`prdBoxHtml`) says the reading's own score of a period in play too; the tab says it from here. Take `projLive(r).part(…)` there, or list it as "as read".
- Left on purpose, to be written down with its reason: the tile's Settled figure (a display hold, the raw number beside it), the winner's chance carried from the reading's own, ball / chat / kneel / outs known only for the game on screen, a side's box not read yet,
  a bare 0:00, the NHL's sudden death, a list row with overtime next (its documented silence).

## 4. The next three things
1. `git show bb9b746:real-predictor.user.js > base.js`; run `states.js --v` on base.js and on the branch, `strips.js --json` on both and compare; run the unit tests in `tests.sh`; move the pins; fix what they show. Then the cost of a draw (16 games in play, both builds).
2. `parts.js --n=3` on both builds, then `--n=14`: widest gap of the parts from the Final, cards, 🔍; settle the choices in 3. Prove nothing Claude is told moved: `v1708_payload_unit`, `v1709_payload_unit`, `v17011_payload_unit`, `v17012_payload_unit`, `v17012p_payload_unit`
   (the old rule is kept for him by `partRows`' `told`, handed down from `rowBase`'s `bO.noNote`).
3. Freeze (md5), write RULE.md, run `states.js` and `tuning.js` once for the deciding figures; write the test, HISTORY and the CLAUDE.md lines; take back at least 1,362 bytes; `v171_sx_guard_unit`, `v180_home_guard_unit`, `look_unit`; hand back as BUILD.md says.

## 5. On a fresh machine
- `SCR=<scratchpad> WT=<the worktree>` point the scripts in `keep/` at their places; `NODE_PATH` to the repository's node_modules. `states.js`, `strips.js`, `dbg3.js` and `dbg4.js` need only the branch. `lib.js`, `parts.js` and `tuning.js` need the recorded games in `$SCR/r13/data/work/bf` and
  `$SCR/r13/data/HOLDOUT.json` (never in the repository; `tools/replay/fetch.js` makes the first again). `lib.js` leaves out every game on HOLDOUT's list, every game in its windows, and all from Dec 24 2026 on: keep it so.
- `patch/p1.py`, `p2.py`, `p4.py`, `p3.py`, `p3b.py`, in that order, on 1.84.52's script give the branch's (each replacement asserted once): only for when the base has moved.
- Rules of the road: every run through `S/r13/heavy.sh`, two at a time at most; nothing of Real's answers in the repository; the players' cards, `sxEnRest`, football's rest and hockey's shots are another builder's (wt34-rest), `liveBase`'s margin wt35-lead's.

## 6. Learnt on the way
- `sxTk` is taken (hence `sxTrk…`). `sxLend` lends every memory the tracker writes; `bglLend` with no readings (`{}`) keeps the trends quiet; what is only the screen's game (ball, chat, kneel) stays out of a lent one by `csNow`.
- On screen the row takes the unrounded number (`N.tk`), else it is rounded twice (221.9 on the tile, 222.0 on the row).
- "Leans the other side" is said only from 55 in 100 of the OTHER side: a level end, a draw, is neither's (soccer 1-1: 34 / 30 / 36).
- The engine block may name no storage write, request or Claude call, and no projection function may name an `sx…` name (`v171_sx_engine_unit` 7a / 7b); the main screen's block may not name the tracker (`v180_home_guard_unit` 1b): so the helper sits beside `sxProjOf`.
