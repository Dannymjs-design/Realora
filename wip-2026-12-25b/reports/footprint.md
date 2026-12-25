**Item 7 and the architecture**, measured on 1.84.48. Evidence and scripts: `/tmp/claude-0/s/146292039528/scratchpad/r13/footprint/evidence.txt`.

**In short:** in play, two engines answer the same questions, and each has the better half. Unify by keeping the better one of each pair. It won't save bytes: the weight is comments and spaces.

## 1. The owner's statements

- **"~8.1 MB as sent, `STORE_CODE` 11":** out of date. It is 9.06 MB and 12 (line 43416): code 43 %, comments 28 %, text 15 %, spaces 14 %. It was 5.3 MB on Dec 18. The explorer's releases (1.71–1.79) added 1.4 MB, the main screen's 0.4. Largest blocks: explorer 1.84 MB, panel cards and tabs 1.33, briefing 0.93, tracker 0.71. The pre-game models are 0.07.
- **"Hard 64 MiB":** right, but it costs no saved data today: data is capped at 48 MB, with 10 MB spare. Two limits are nearer. `tests/v1704_unit.js` 1a fails above 10.0 MB, about two days away at last week's pace. And a full store now makes 57 MB in all, while about 61 MB failed to start on Dec 19, never explained (`docs/HISTORY.md`, 1.70.4).
- **"Overlapping maths, conflicting numbers":** half. The four models they name are already shared (`flModel` 51133), as are sides' quarter shares (`PRD` 25489), possessions, and normal and Poisson chances. The overlap is in the rest-of-game rules, and there it is worse than they say.
- **"Prune dead code to shrink":** wrong as a means. 30 uncalled names (`leftGame` 64715, `bgLeave` 59043, `popcount32` 13274 checked by hand), copies and unread locals come to 24 KB, 0.3 %. The maths to merge weighs about 100 KB.

**Same input, two answers** (made-up states through the script's own functions). Card = tracker: cards, tiles, 🎯, ★, combos. Row = main screen, for a game not open.

| State | Card | Row |
|---|---|---|
| NFL passer, 180 yards after three, up 21 | 241, Over 239.5 52 % | 205, 8 % |
| Same, down 21 | 241, 52 % | 253, 58 % |
| NBA starter, 8 points, 3 fouls, 18th minute | 23.9, Over 23.5 53 % | 20.8, 30 % |
| NHL goalie, 14 saves after one | 31.7 | 34.9 |
| NBA 104–110, 2:00 left, total | 226.6 | 223.6 |
| NHL 2–2, 5:00 left, overtime | 75 % | 47 % (side's page) |
| Minutes, 4 fouls in the 3rd | 34.2 | 28.5 (Claude is told 30.0) |

Ten basketball players followed for 405 minutes: opposite sides of even in 123 of them.

**Which is nearer?** Average miss on real finished games, all before Dec 14, nothing fitted (raw finals from `r13/data/work/bf`, read only):

| | Games | Card | Row |
|---|---|---|---|
| NFL players, all stats | 83 | 10.9 | **10.0** |
| College football players | 65 | 11.8 | **10.7** |
| NFL passing yards | 83 | 43.4 | **36.3** |
| Men's college total, 2:00 left, within 10 | 24 | **7.0** | 8.1 |
| NBA, same | 52 | **6.0** | 6.4 |
| NFL total, 2:00 left | 147 | **3.2** | 3.5 |

## 2. Gaps, ranked

**A. Football player cards ignore the score.** `plOpp` (25992) returns nothing for football; the main screen's `sxEnTry` (49214) follows score, throws and runs.
- Worth, measured: for an NFL passer ahead by 9+ from three quarters on, the card says 49 more yards, 23 come, and the row says 22. Brier over all stats falls from .168 to .156 (NFL) and .169 to .155 (college); both ranges exclude zero.
- Caveat: 1.84.7 fitted that rule on part of these games, but its own unseen games showed the same 16 % gain on passing.
- Don't copy its NFL rushing rule for a side ahead late: 16.4 said, 12.0 came, worse than the card.
- Medium. It changes numbers sent to Claude in play, so it needs the owner's yes. Prove it with `tools/replay/run3.js`, then once on about 60 unseen games a league. **Build.**

**B. Main-screen sides miss the late game.** `hmMdlNow` (50042) uses score and clock alone.
- I tried the fix on a copy: asking the tracker gives the tile's number in 17 of 17 states, for 780 bytes and about 1 ms a call. Four guard files pass.
- The helper must sit beside `sxProjOf` (46451), because `v180_home_guard_unit` forbids the tracker's name in the main screen's block. Small, display only. **Build first.**

**C. Same projection, another chance.** NFL 20–20, 2:00 left, both say 43.8, yet Over 44.5 is 55 % on the tile and 39 % on the side's page (`sxEstSd` 50088). Medium. Compare Brier and log-loss on the tuning games. **Measure first.**

**D. Three minutes rules** (`minutesFromHere` 5482, `plHoops` 25903, `sxEnFl` 49230), with three foul tables and four blowout tables. They sit 2.8 minutes apart in the median state, 5.8 at most. Medium; changes a line Claude reads. Needs recorded minutes. **Measure first.**

**E. "Won N of last 10" counts nights sat out** (`ownHitRates` 13947). 10 of 30 NBA players show fewer than ten, such as 3 of 6 where the explorer says 5 of 10. Small: the same request with a longer list, the briefing's own rows left alone. **Build.**

## 3. Would a build step pay? Yes

| Shipped file | MB as sent |
|---|---|
| Today | 9.06 |
| Comments out, every line kept | 6.50 |
| Spaces out too | 5.31 |

Take the 6.50: error lines still match the readable file, and it parses to the same program. The data cap could then rise to about 52 MB. Keep `real-predictor.user.js` as the source, ship a `dist/` copy, and point the header's two addresses at it (name and namespace unchanged).

What breaks: two tests pin those addresses (`tables_unit`, `v180_name_unit`). The rest keep reading the source; 75 of 538 test files look for its comments. The first release still installs the big file, the next one the small.

**Order and budget** (savings after move 1 are my estimates)

| Move | Proof | Shipped KB |
|---|---|---|
| 0. A test that runs both engines on fixed states | fails if they drift | 0 |
| 1. Build step | same program | −2,560 |
| 2. Gap B | row equals tile | −3 |
| 3. Move `sxEnRest` (49238) unchanged to a neutral block, then gap A | explorer identical, then replay | +6 |
| 4. One minutes rule | gap D | −8 |
| 5. One chance rule | gap C | −3 |
| 6. Delete losers, copies, dead names | full suite | −20 |

Pre-game requests stay byte for byte throughout (`v1708_payload_unit`, `v171_sx_guard_unit`); in-play ones too, except their numbers. Other phases: at most +25 KB each, with a 6.65 MB ceiling. Without a build step, each phase removes as many comment bytes as it adds.

**My additions**
1. Move 0, before any model work.
2. Freeze `STORE_CODE`. It went from 8 to 12 in six days, so its test never said no.
3. Split `CLAUDE.md`: 578 KB, one line of it 247 KB, loaded whole by every agent session. Keep the rules there and search the layout.
4. New maths takes its inputs as arguments. Today 819 functions read `cur`, and `sxLend` (46413) copies about 60 memories to ask the tracker one question.

## 4. What I'd tell them not to do

- Rewrite into one engine at once, or shorten names (0.6 MB more, unreadable error reports).
- Give basketball cards the main screen's rule on faith. I found no head-to-head.

## 5. What I could not find out

- The owner's store size today, and why 61 MB failed.
- Whether Tampermonkey follows the new address (not tried).
- Which basketball player rule is nearer: finished feeds carry no minutes.


(0 lines left out: they speak of his own record.)
