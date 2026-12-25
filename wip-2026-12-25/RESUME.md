# Taking the work up again (Mon Dec 28 2026, 02:01 UTC)

## Where each step stands (each: branch, commit, note)
| Step | Branch in S/r5 | Commit | Note | Stands |
|---|---|---|---|---|
| 0 tools | wt30-tools | 90d2fd9 done, af38398 WIP | r13/build/wt30-tools/NOTES.md | shut-games guard done; twin.js runs; calm, power, twin test written, never run; old replay tests to rerun |
| 1 number before the game | wt31-keep | 8604fd9 WIP | wt31-keep/NOTES.md | part (a) shared estimate done, 5 tests right, +2,035 bytes to come back; (b) (c) planned, (d) designed |
| 2 college margins | main (1.84.55, live) | - | wt32-tier/NOTES.md | live; left: MAR_W is a little timid with better margins (who refits: step 4's builder, one place only), the women's give-back (breaks.js never run), margin shares by period, one-sided-game chance. e988e6d is a test never run |
| 3a one number everywhere | wt33-one | 8ceebfc WIP | wt33-one/NOTES.md | main screen and side's page ask the tracker: 0 of 72 states apart; parts 2 to 4 parse, never run; no unit test run; +1,362 bytes |
| 3b cards read the score | wt34-rest | babee97 done, 9d01632 WIP | wt34-rest/NOTES.md | the shared rule moved, nothing changed; football cards and hockey shots written, not tested; p7_nb.py not in |
| 4 NBA lead gives back | wt35-lead | 602ad9d WIP | wt35-lead/NOTES.md | built (0.21 x sqrt(share left); 4th quarter 24.3 %); RULE.md but the md5; the ONE deciding run on 2,143 later games NOT made |
| 5 honest chances | wt36-chance | 8095aae (empty) | wt36-chance/NOTES.md | spreads measured on the older 70 %; nothing in the script; no RULE.md; deciding run NOT made. HIS.md stays out of the repository |

## What went out on Friday Dec 25, and what was found on the way
- 1.84.54 (stat pages' facts), 1.84.55 (college margins, the season's words, the main screen's counts, golf's bar; pull request 185, 21:29 UTC), 1.84.56 (faceoffs nobody won, one count of games). The whole suite was run on 1.84.55: 449 unit files, 71 browser files, 637 picture checks. Everything it found was a test that had stayed behind (list in docs/HISTORY.md, Tests by version, 1.84.55).
- Recording stopped by the other session at 21:28:17 UTC, before BUF @ DEN; nothing recorded since.
- Known in what is live: women's college, the live margin in a game's last third is a little further off than before (5.19 for 4.92 on 77 tuning games); before the game and the winner's chance are better in every third. January's games decide.
- Small, not built, for the fixer on Sunday:
  1. an earlier reading's card on the game's page says "5.2" where the rows say "5" (whole points and half goals, his decision 8, not taken by `.earlier`: `lkRd`);
  2. our own line on the main screen can differ between two loads of the page (Tory Horton 13.5 or 16.5, Tyler Badie's row there or not), by which answer lands first;
  3. a strip that says "from 13 games" over a chart of 23 (true, but a second count: "from his newest 13 games" says it).

- Also waiting for step 1: soccer's and hockey's longer last ten on the main screen (finding 24): built whole and tested, taken out before 1.84.55 because it moves both sports' numbers. It is what `git diff wt15-pageM-48 wt15-pageM-yes` says about it (457f41d, in the branch's history); soccer 1-2 games a side -> 5-7, hockey 9-11 -> 13-15, one read more.

Order for the night: merge main into each branch; 0 (twin test, calm) first, then 3b babee97 + 3a, 4, 5, 1; one deciding run each, by me, on the frozen script; the whole suite per version (suiteP.js: about 45 min with 5 jobs); own version each. Then step 7's words to him before anything changes.

## Still his to decide
- Step 7's words to Claude (also Haiku's "allow 26: 9th most" for a season's count, and "between 0 and 0").
- Two-way baseball players and college batters in our estimate, line and hit rates: patches in r12/pageO/held (a_props, b_rows); no test run. Off season.
- Lines past the first six on the main screen say "line to come" until scrolled to: sooner means more reads of Real.
- Golf cards below the first 20 of the board (projection side).

## Waiting for games
Jan 5: p1, 1.79.0's confirmation, p2 (tools/replay/pending). Mid-January: step 6. 100 graded games: step 9. February: p3b, step 8's NBA part, step 10. WNBA part before May. The very end: the smaller shipped file.

## Machine
heavy.sh (one of four places, in turn; PRIO=1 goes past), suiteP.js <tree> <out> <jobs>, ft2.sh; go.sh ships from wt-rel181.
