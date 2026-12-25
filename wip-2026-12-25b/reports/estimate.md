# Evidence: three gaps in the page's own estimate

For the plan, not a release. No code was changed after the stop. Every number below is from the **older** games. Nothing here comes from the newest 30 %.

**How to read it**
- The estimate meant is 🔍's and the panel's own (`sxEst…`), not a reading's. Measured on 1.84.46. Every function and table named below is the same, letter for letter, in 1.84.48 (`r5/wt-phase1`; the line numbers are its).
- "Said" is what the page takes today, "came" what the finished games gave. "Fix" is the build I tried. Ranges are 90 %, drawn by game.
- **The fixes were fitted on these same games.** So this proves the gaps and shows which way a fix works. It doesn't prove a gain: expect less on new games.
- "Games to see it" = to see that gain 8 times in 10. Because of the point above, plan for about twice as many.

| | gap | worth | my view |
|---|---|---|---|
| 1 | a basketball side's margin in a quarter or half swings more than the page says | a quarter line 5 off the projection is said at 78 in 100, comes 73 | **build**: small, and the figures are in the script already |
| 2 | starters get too little of the 4th quarter (NBA, WNBA) | a starter's over in the 4th is said at 32 in 100, comes 41 | **build**, but measure the lead's part on more games first |
| 3 | a passer throws more after the half than said (NFL, college) | the over on attempts is said at 37 in 100, comes 48 | **measure first**: small, and hard to prove this season |

---

## 1. A side's margin in a quarter or a half

**Cause.** `sxNsB4` (49178) and `sxEstSd` (50088) cut the whole game's spread by the clock: `SX_ESD × √(share of the time)`. Quarters pull against each other (who is ahead eases off), so each one swings more than its share. The tracker has had the measured figures since 1.70.12 (`PRD`, `prdRatio`) and `marCome`. The explorer never took them, so the tracker and the explorer give two chances for the same line.

**Games.** Before the start: NBA 266 (Oct 26 – Dec 3 2026), WNBA 199 (Jun 2 – Aug 16), men's college 162 (Nov 14 – Dec 6), women's 60 (Nov 15 – Dec 6). In play: 56, 38, 35 and 18 of them, 23 looks a game (men's 11). The projected score is a stand-in made from results before each game, not the page's own.

"Held" is how often the middle half held (50 is right). CRPS scores the whole spread (lower is better). In play, said and came are averages over many times left, so go by "held" there.

| margin of | spread said → fix, came | held | CRPS | games to see it |
|---|---|---|---|---|
| NBA quarter, before | 6.5 → 8.7, came **8.5** | 40 → 51 | −1.4 % (−1.9 to −0.9) | 91 |
| NBA quarter, in play | 3.8 → 5.1, came **5.7** | 38 → 48 | −2.0 % (−2.6 to −1.3) | 20 |
| NBA half, before | 9.2 → 11.4, came **11.0** | 46 → 52 | −0.7 % (−1.3 to −0.1) | 527 |
| WNBA quarter, before | 6.3 → 7.3, came **7.2** | 42 → 48 | −0.7 % (−1.0 to −0.3) | 118 |
| WNBA quarter, in play | 3.7 → 4.3, came **4.8** | 38 → 46 | −1.0 % (−1.4 to −0.6) | 18 |
| men's half, before | 8.1 → 11.3, came **10.5** | 41 → 52 | −1.4 % (−2.3 to −0.2) | 243 |
| men's half, in play | 4.6 → 6.0, came **7.1** | 31 → 40 | −2.6 % (−3.6 to −1.5) | 16 |
| men's whole game, in play | 6.9 → 8.5, came **10.8** | 28 → 32 | −3.3 % (−4.2 to −2.0) | 16 |
| women's college quarter, before | 6.3 → 7.7, came **7.3** | 42 → 50 | −0.5 % (−1.1 to 0.4) | 485 |

- By quarter, before the start: NBA said 6.5 each, came 9.0 / 8.4 / 8.6 / 7.9; WNBA said 6.3, came 6.9 / 7.5 / 7.1 / 7.2.
- The NBA's quarter **total** is the other way round, too wide: said 10.5, came 8.5 (held 58 → 48, CRPS −1.1 %).
- Chance of a line 5 off the projection, NBA quarter, before: said 77.9, came 72.7, fix 71.7 (Brier .2012 → .1983). In play: said 90.2, came 85.4, fix 85.3 (.1179 → .1151).
- **Only the spread moves.** The number, its average miss (NBA quarter 6.74) and its lean stay as they are.

**Tried**

| what | what it gave |
|---|---|
| the tracker's figures everywhere (`PRD`, `marCome`, `TOT_W`) | better for margins; worse for the NBA whole-game total in play (CRPS 7.943 → 7.974), women's college halves (5.437 → 5.458) and totals (4.002 → 4.014), and its whole margin in play (4.965 → 5.034) |
| so: those left as they were | the table above |
| cutting the projected margin by `PRD.c` instead of the points' share | average miss the same in the NBA, the WNBA and men's (within 0.1); better in women's college (2nd quarter 6.50 → 6.25, 4th 5.71 → 5.49, 2nd half 6.75 → 6.22), on 60 games |
| the WNBA's quarter totals by `PRD` | a hair better (4.574 → 4.569): open |

**Limits**
- `PRD` was measured on 279 NBA games of Oct 20 – Nov 29, so mostly on these very games.
- Women's college: who wins in play gets slightly worse (Brier .0534 → .0540). HISTORY 1.70.12 (p) met the same: a wider spread says less for college favourites, because the projected margin itself is too small. There the mean has to be put right first.
- Men's whole game is still too narrow after the fix (held 32).

**In the plan.** Belongs to item 7 (one source for shared maths). Small: one function that both sides ask. Proof: CRPS of the margin and Brier of a line 5 off, on about 200 NBA and 500 men's games before the start, or 50 of each in play. The WNBA can't be proved before its next season.

---

## 2. Starters in the 4th quarter (NBA, WNBA)

**Cause, two halves**
- `sxEnFl` takes a one-sided score off the *whole* 4th at one rate, and gives nothing back in a close game.
- `sxNbW` (49121) lays those minutes over the player's own share of the 4th, which already has the starters' rest in it. The bench minutes come off twice.

**Games.** NBA 75 (Nov 13 – Dec 13 2026), WNBA 38 (Jun 20 – Aug 23), none with overtime, looks every sixteenth of the game, from the 4th's start on. What was still to come:

| | more came than said | fix | over: said → fix, came | Brier | average miss |
|---|---|---|---|---|---|
| NBA starters, points | **+22 %** (15 to 28) | +1 % | 32 → 38, came 41 | −4.6 % (−5.8 to −3.2) | +1.5 % |
| … rebounds | **+23 %** (16 to 31) | 0 % | 33 → 39, came 43 | −4.5 % | +1.1 % |
| … points + rebounds + assists | **+19 %** (14 to 24) | 0 % | 36 → 43, came 46 | −5.8 % | +0.2 % |
| … assists | +3 % (−5 to 12) | −4 % | 26 → 28, came 30 | −0.8 % | +1.4 % |
| … threes | −1 % (−12 to 11) | **−12 %** | 18 → 20, came 20 | −0.2 % | **+4.3 %** |
| NBA bench, the three together | −4 % (−11 to 4) | −3 % | 33 → 32, came 30 | −2.1 % | −1.6 % |
| WNBA starters, points | **+24 %** (15 to 34) | +7 % | 33 → 38, came 42 | −3.8 % (−5.1 to −2.2) | +1.2 % |
| … points + rebounds + assists | **+20 %** (12 to 27) | +6 % | 36 → 41, came 45 | −3.3 % | +0.3 % |
| … assists | +14 % (2 to 23) | +14 % | 27 → 27, came 32 | 0.0 % | 0.0 % |
| WNBA bench, the three together | −12 % (−23 to −2) | −6 % | 32 → 30, came 29 | −2.6 % | −3.9 % |

Minutes still to come, NBA (star: plays 65 % or more of a game):

| | star: said, came, fix | other starter | bench |
|---|---|---|---|
| 4th begins, all | 7.06, **7.78**, 7.67 | 5.53, **6.43**, 6.12 | 5.64, **4.96**, 5.27 |
| … within 3 (14 games) | 7.85, **8.68**, 8.65 | 6.10, **7.30**, 6.81 | 5.64, **4.82**, 5.22 |
| … 16–20 apart (8 games) | 5.84, **7.90**, 6.88 | 4.54, **6.61**, 5.32 | 5.69, **4.52**, 5.25 |
| … 21+ apart (8 games) | 3.49, **3.78**, 4.17 | 3.65, **4.34**, 4.17 | 6.02, **5.95**, 5.81 |
| 6:00 left, all | 3.60, **4.18**, 3.99 | 2.95, **3.26**, 3.34 | 2.63, **2.22**, 2.37 |
| … 21+ apart (10 games) | 1.52, **1.43**, 1.09 | 1.96, **1.62**, 1.78 | 2.92, **2.88**, 2.91 |

So today's cut for a one-sided game comes too early and is a little too small late. But that rests on 8 to 13 NBA games a row. The lines over all games rest on 75.

**Tried, NBA starters' points (more came than said, today +22 %)**

| step | it leaves | note |
|---|---|---|
| a table by the lead, by usual minutes | — | stars' minutes 7.06 → 7.90, other starters' 6.05, bench hardly moves (5.55) |
| … and by who starts | +10 % | everyone's average miss −1.3 % |
| … laid over the side's quarters, not the player's own share | +1 % | spoils assists (starters' miss +6 %) |
| … with the side's own quarters for assists, rebounds and threes | +1 % | the table above |

**Limits**
- The lean goes, but the **average miss hardly moves** (root mean square −2.3 % for NBA points). The gain is in the chance. Judge it by Brier and lean, not by average miss.
- The NBA's threes got worse: leave them out. The WNBA's assists weren't helped.
- Earlier in the game nothing changes (average miss within ±0.3 % for points and rebounds).

**In the plan.** Touches item 4, second and third bullets. The player's own quarter shares are used already (`SX_NK`), and joined to the rotation they count the bench rest twice. The rout cut must not go into a pre-game haircut as it stands. Medium. First step: read the plays of the other NBA finals before Dec 14 (so far 77 older ones), for the rows by lead. Proof: 30 to 40 NBA games, Brier and lean of starters' points, rebounds and the three together. The WNBA waits for its season here too.

---

## 3. A passer's attempts after the half

**Cause.** Not settled. The formula for what is left (`sxEnTry`) was fitted with one clock (`SX_ENS`) and is handed another (`SX_ENQ`), which has more of the NFL's throws done by three quarters (72 against 69 in 100). That is part of it at most: see the third try.

**Games.** Last season's NFL 135 (Oct 12 2025 – Jan 5 2026), this season's 70 (Oct 16 – Nov 29), college 34 (Oct 17 – Nov 21).

More came than said, by how much of the game is gone:

| | 1/8 | 1/4 | 3/8 | half | 5/8 | 3/4 | 7/8 |
|---|---|---|---|---|---|---|---|
| NFL last season | 0 | +1 | +2 | 0 | **+7** | **+10** | **+19 %** |
| NFL this season | +4 | +1 | +3 | +3 | **+6** | **+8** | **+9 %** |
| college | +5 | +5 | +8 | **+15** | **+11** | **+17** | **+17 %** |

On the page itself, after the half:

| | more came than said | fix | over: said → fix, came | Brier | average miss |
|---|---|---|---|---|---|
| NFL attempts (72 games) | +10 % (2 to 17) | +3 % | 37 → 41, came 48 | −2.9 % (−4.8 to −0.9) | −0.4 % (−2.9 to 1.7) |
| NFL completions | +8 % (−1 to 16) | +1 % | 38 → 42, came 46 | −2.2 % | +0.1 % |
| college attempts (22 games) | +25 % (9 to 45) | +15 % | 35 → 39, came 47 | −4.8 % (−7.9 to −0.9) | −2.1 % |
| college passing yards | +35 % (17 to 56) | +23 % | 31 → 35, came 48 | −7.9 % | −4.1 % |

**Tried**

| what | what it gave |
|---|---|
| a straight ramp from the half to the end | the lean goes, but this season's 4th overshoots (8 % too few → 3 % too many) |
| a small flat part (NFL 1.5 %, college 4.5 %) and 7.4 % more, coming in over the first half of the 3rd and out over the last 7:30 | the fix above. The 7.4 % is 4.1 to 10.8 in the NFL; in college −2.4 to 17.1, so college alone proves nothing |
| the formula's own fitted clock instead of the page's | the 4th comes right last season, wrong by about as much the other way this one; average miss worse (4.75 → 4.78, 4.49 → 4.52) |
| the same for targets | NFL: a flat 2 %, nothing by the clock, nothing to build. College: 7 % after the half (1 to 12), on 34 games: open |
| the NFL's passing yards with it | lean 7 → 4 %, average miss a hair worse (28.02 → 28.08): open |

**Limits.** The average miss doesn't improve. After the fix the over is still said too rarely (41, came 48), so part of the gap looks like the shape of the spread, not its middle. I didn't look into that.

**In the plan.** Belongs with item 3 (football's rest of the game), not on its own. Proof: 85 NFL games at the very least for the chance, about 570 for the root mean square. By the calendar about 60 NFL games are left from Dec 24 on, so this season can't settle it. September and early October of last season are games I haven't opened; whether Real still gives their plays I haven't checked.

---

## Seen on the way, not built
- Points a minute late in the 4th: NBA stars score at 1.07 times their usual rate from 6:00 left and 1.12 from 3:00, about 1.4 in a game 4–10 apart. Other starters 0.9 and 0.8. WNBA stars 1.14 and 1.38.
- A runner's carries come 5 % (NFL) and 12 % (college) over what is said, most of it before the 4th.
- Totals that run to the end hold overtime. In the WNBA and men's college they came 1.3 to 1.6 times as wide as said, but the range is 0.9 to 2.1: a handful of overtime games, nothing to conclude.

## What is not clean
Before the stop I had already looked at the newest 30 % for all three, as the earlier task asked: at 17:41 UTC a first look at 4th-quarter minutes by the lead, at 17:54 the frozen build, at 17:55 and 18:19 the margin part again after edits. One broken run also read the newest football file.
- Those games can't serve as an untouched set for these three.
- What I then left out was decided there (the WNBA's quarter totals; the NFL's passing yards, touchdowns and interceptions). Treat it as open.
- A clean proof needs games from Dec 24 on, under a rule of their own written before the first look, and not mixed with the five rules already in `tools/replay/pending/`.

## Where it is
- The build I tried: `/tmp/claude-0/s/146292039528/scratchpad/r5/wt15-margin`, on 82c6278. Uncommitted, not joined, not pushed; copy `/tmp/claude-0/s/146292039528/scratchpad/r9/three/w3.js`. Its HISTORY block quotes the newest games: don't carry those figures into the plan. The area's own tests were run on it, 0 wrong but one that is wrong on 82c6278 too; the whole suite was not run, and comparing every page with 1.84.46's was stopped half way.
- To run the tables again, in `/tmp/claude-0/s/146292039528/scratchpad/r9/three` `node pw1.js` (margins, totals), `node pw.js players` (leans), `node pw3.js sides` and `node pw3.js players` (chances, Brier) can only read the older games. `mins2.js`, `cmp3.js`, `sd7.js`, `sd8.js` and `late.js` read them with `old`; `new` is the newest 30 %: don't use it.
- Size: the three together add 6 KB to the script, about half of it notes.
