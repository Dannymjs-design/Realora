# Step 4 — the rule, written before the deciding run
Candidate: `S/r13/build/wt35-lead/candidate.js`, md5 @@MD5@@ (the worktree's script as committed). Base: `S/r13/build/base18452.js`, md5 22ddfd051899113d4f157065f0dea03a (1.84.52).

## What is frozen
1. The lead: in an NBA game in play, `leadBack` = 0.21 × √(share of regulation left) × lead comes off the live margin, half a side; whole to 4:00 left, gone at 2:00. The total never moves.
   A reading made in play: 0.21 × √L × (the lead now − √k × the lead at its moment), k = its time still to play over its time then: nothing at its own moment.
   Same term in the scoring model's step (`mdlHoops`, `hoopsModel`).
2. The 4th quarter: 24.3 % of regulation instead of 25 (`Q4_SHORT` 0.007), taken from a reading's total as the 4th comes and gone by 4:00 left; half a side, the margin never moves.

## Where the numbers come from (nothing later was looked at to choose them)
- 0.21 and the √: 2023-24 alone, 1,216 public finals, this script's own pre-game margin as of each (`m/fit_2024.txt`). One figure times √ fits as well as a free power.
- "The lead", not "the lead over what was expected by now": on 2023-24 the second is 0.013 of a point better with the pre-game margin as it is, because that season ended 1.4 times as wide as it;
  with the margin's width set free the lead alone fits better (`m/form_2024.txt`). Printed below for information, never to switch.
- √k for a reading made in play: 2023-24 alone (`m/form2_2024.txt`): as good or better than "only the lead gained since".
- 4:00 to 2:00: not fitted. It is where the foul game's own table comes in, which gives a late lead back itself.
- 24.3 %: 2023-24 to Dec 31 2025, 2,944 games (`m/q4.txt`, `m/q4c.txt`). Its lean was printed for all four seasons first (S4.md, 5), so 2026-27 has been seen for that question.
- The WNBA and the colleges: measured, nothing changed (`m/wnba.txt`, `m/wnba2.txt`, `m/college.txt`).

## The games
2,143 public NBA finals (regular season) after the season the numbers were made on: 2024-25 (1,231), 2025-26 to Dec 31 2025 (497), 2026-27 to Dec 19 2026 (415). The 38 of Dec 20–23 apart.
No game of HOLDOUT.json, none from Dec 24 2026: their files are never opened (`m/games.js`). 48 games early in 2026-27 have a side with under three games: its top-up lies in the
shut months, so their pre-game numbers are those P3 wrote down before the months were shut (equal to the script's on every one of the other 3,349 games).
Each game at the start of its 2nd, 3rd and 4th quarter, priced by the two scripts' own `liveBase` and `trackPick` (`m/pubrun.js`) from a reading that says the script's own pre-game points.

## The ONE deciding figure
The live margin's average miss over the three breaks together, candidate less base, paired by game, 90 % range from 4,000 draws of games (`m/pubscore.py`, first line).
It goes in if the whole range is under zero.
Counts against it: any other cell (Brier, log-loss, RMSE, a break, said against came at 80 and up) worse by more than 2 %, or worse with a range clear of zero in two of the three seasons.

The 4th quarter's constant has its own figure, so one can go without the other: the live total's average miss over the three breaks on 2026-27 alone (453 games to Dec 23), under zero with its whole
range; it comes out if the total's miss over the three breaks is worse on the other two seasons together by more than 2 %.

## Printed too
Every season and break apart, RMSE, slope, the lean by who leads and by how much, Brier and log-loss of who wins, said against came in the 60s, 70s, 80s, 90s and at 80 and up for who wins and for a
ladder of spreads and totals, the same with the model's own margin (home edge in it), the form not taken, the 38 newest games, and how much calmer the live margin is on this season's 394 rebuilt games.
Run once. Nothing is fitted after it. The lead's own run on NBA Jan 1 – Apr 12 2026 follows, on this md5.
