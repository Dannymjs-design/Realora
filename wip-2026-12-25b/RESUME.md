# Taking the work up again (Mon Dec 28 2026, 02:01 UTC)

Everything unfinished is in the history of claude/trusting-planck-srvx91 (pushed): the branches' commits as parents, the notes and scripts of each step in commit b80a292, folder wip-2026-12-25.

## New from him, the evening of Dec 25 (his words in build/S1.md and r10/APPROVED.md)
- He tried the stat page on an NBA game: "did alright overall" (three first-quarter and STL + BLK numbers near what came), "Not sure what it showed for the team projections".
- He wants (1) the numbers from before the game kept on screen, so he can track how right the panel is: that is step 1, NOW FIRST on Sunday, sides and quarters as much as players; (2) a learning system for the stat page itself: new task build/S1L.md, right after step 1.
- He had the seven-point request from Gemini and is fine with what makes sense being built and the rest left out.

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
- 1.84.54 (stat pages' facts), 1.84.55 (college margins, the season's words, the main screen's counts, golf's bar; pull request 185, 21:29 UTC), 1.84.56 (faceoffs nobody won, one count of games). The whole suite was run on 1.84.55: 449 unit files, 71 browser files, 637 picture checks. Everything it found was a test that had stayed behind (list in docs/HISTORY.md, Tests by version, 1.84.55). On 1.84.56 the whole suite too: 521 of 521 files right, 637 picture checks (v18442_press 3a wrong beside other runs, right alone: FIXLIST).
- Recording stopped by the other session at 21:28:17 UTC, before BUF @ DEN; nothing recorded since. The other session holds its own Saturday 8 AM and Sunday 7 AM recordings back unless he tells it otherwise (it asked him).
- Known in what is live: women's college, the live margin in a game's last third is a little further off than before (5.19 for 4.92 on 77 tuning games); before the game and the winner's chance are better in every third. January's games decide.
- Small, not built, for the fixer on Sunday:
  1. an earlier reading's card on the game's page says "5.2" where the rows say "5" (whole points and half goals, his decision 8, not taken by `.earlier`: `lkRd`);
  2. our own line on the main screen can differ between two loads of the page (Tory Horton 13.5 or 16.5, Tyler Badie's row there or not), by which answer lands first;
  3. a strip that says "from 13 games" over a chart of 23 (true, but a second count: "from his newest 13 games" says it).

- Also waiting for step 1: soccer's and hockey's longer last ten on the main screen (finding 24): built whole and tested, taken out before 1.84.55 because it moves both sports' numbers. It is what `git diff wt15-pageM-48 wt15-pageM-yes` says about it (457f41d, in the branch's history); soccer 1-2 games a side -> 5-7, hockey 9-11 -> 13-15, one read more.

Order for the night: merge main into each branch; step 1 first, beside 0 (twin test, calm), and out as soon as it is right (it changes no projection, and its record begins that night); then 1L (S1L.md), 3b babee97 + 3a, 4, 5; one deciding run each, by me, on the frozen script; the whole suite per version (suiteP.js: about 45 min with 5 jobs); own version each. Then step 7's words to him before anything changes.

## What the other session answered (Dec 25, 21:29 UTC; read 21:50)
- p1 as frozen: nothing found since Dec 24, 10:05 UTC speaks against it.
- Games from Dec 24 on: none opened there for scoring or tuning. HOU @ PHI (Dec 24) and SAS @ NYK, GB @ CHI, MIA @ BOS (to 46-89) were recorded only; the last three were also put through 1.84.43 to compare shown numbers with Real's (about 17,400 in players' rows and 1,960 of scores, parts and threes: 0 wrong; marks at the final 168 of 168 and 60 of 60). Six more were gathered before they began for the count of the briefing.
- Last season's finished games (from Jan 1 2026) were never scored there with our script, but for the WNBA's 2026 season (May 8 to Oct 17, 233 games). Constants WERE measured on last season's public ESPN / NHL files (basketball's widths and level ends, the NHL's states, football's ball and scoring clock, soccer's clock, the combos' links, the season table): as a holdout they are unscored, not unseen by those constants.
- On its branch, not on main: tools/watch/numbers.js (every live number against Real's own row) and games.js finding its way back in the new layout (3926fcf, docs and tools only): worth joining with step 0's tools.
- It asks whether the five reports on 1.84.38 are still wanted (no: the live version has moved on; its recount of the live version, in-game readings and college football's TEAM STRENGTH first, is the useful one). Not answered yet, so as not to wake it: say so on Sunday.
- It records nothing on Saturday and Sunday without a yes from him in its own chat.

## Still his to decide
- Step 7's words to Claude (also Haiku's "allow 26: 9th most" for a season's count, and "between 0 and 0").
- Two-way baseball players and college batters in our estimate, line and hit rates: patches in r12/pageO/held (a_props, b_rows); no test run. Off season.
- Lines past the first six on the main screen say "line to come" until scrolled to: sooner means more reads of Real.
- Golf cards below the first 20 of the board (projection side).

## Waiting for games
Jan 5: p1, 1.79.0's confirmation, p2 (tools/replay/pending). Mid-January: step 6. 100 graded games: step 9. February: p3b, step 8's NBA part, step 10. WNBA part before May. The very end: the smaller shipped file.

## Machine
heavy.sh (one of four places, in turn; PRIO=1 goes past), suiteP.js <tree> <out> <jobs>, ft2.sh; go.sh ships from wt-rel181.
