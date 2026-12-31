# Blank projections, walked by tests/lab_every_number_unit.js (script 1.95.0, on 42d8054)

Made-up games only. Full list of every kind: blanks.json (per sport: blanks, wrong); printed run: run.txt.
Counts are one per number per moment walked. Run: 950 s at 2 processes (the "under a minute" target is NOT met).

| sport | walked | real | last resort | blank | allowed |
|---|---|---|---|---|---|
| nba | 11104 | 6189 | 3741 | 1170 | 4 |
| wnba | 10840 | 6186 | 3550 | 1089 | 15 |
| ncaam | 6240 | 3703 | 1688 | 840 | 9 |
| ncaaw | 9520 | 6073 | 2667 | 774 | 6 |
| nfl | 8858 | 3622 | 3881 | 1355 | 0 |
| ncaaf | 7942 | 3371 | 3411 | 1160 | 0 |
| nhl | 4484 | 2488 | 1342 | 654 | 0 |
| mlb | 6530 | 3678 | 2809 | 43 | 0 |
| ncaabb | 5230 | 2967 | 2202 | 61 | 0 |
| soccer | 3801 | 1694 | 1044 | 1063 | 0 |
| tennis | 464 | 217 | 178 | 69 | 0 |
| ufc | 375 | 25 | 348 | 2 | 0 |
| golf | 185 | 51 | 97 | 37 | 0 |
| cs2 | 668 | 304 | 5 | 359 | 0 |
| lol | 472 | 220 | 4 | 248 | 0 |
| dota2 | 472 | 220 | 4 | 248 | 0 |
| val | 598 | 262 | 4 | 332 | 0 |
| all | 77783 | 41270 | 26975 | 9504 | 34 |

## Blanks by cause (lines of real-predictor.user.js)

1. First / middle / last minutes of the whole game (part `g`): about 7,950 (NBA, WNBA, both college basketball, NFL, NCAAF, NHL, soccer).
   The last resort refuses the part: `sxLd`, line 51224 (`part === 'so' || part === 'g'` returns null). So whatever stops the estimate is final:
   - "No game here has it for the first 5m of the game" (none, 2880)
   - "0 games: too few to say" (few, 2395)
   - "The first 5m of the game is over", no number (past, 1483; `sxPjA`, lines 56508-56509)
   - "Neither the reading nor the panel's model goes this fine", a side's score (score, 720; `sxEst0`, line 50632)
   - "Tonight's number so far isn't known" / "Waiting for tonight's number" (292; `sxPjA`, lines 56498-56500)
   - "N games by the clock: too few to say" (mn, 84; `sxEst0`)
   - "Largest leads aren't projected" (74; `sxEst0`, line 50632)
2. Esports with 0-5 earlier matches, "0 matches: too few to say" (1043): `esBase`, line 61471 (`R.length < ES_FEW`), and `esEst`, line 61483 (a side with under 8). No last resort exists for esports.
3. Esports "who wins map N" for a side, "Predict the match to get one" (144): `esEst`, line 61487.
4. A part that is over shows no number (139; mlb 38, ncaabb 27, tennis 12, basketball and football a few): `sxPjA`, lines 56508-56509. NOT CONFIRMED against real answers: the made-up live feeds may lack what the page reads.
5. Thin history, "Real lists nothing of this" (119; tennis 54, golf 36, ncaabb 24): `sxLdSolo`, line 51251 (no rows, returns null); for ncaabb and soccer `sxLd`, lines 51225-51246 (no usual to hold to).
6. NHL shoot-out goals before and during a game, "Too few games go to a shoot-out to project it" (80): `sxLd`, line 51224, and `sxEst0`, line 50632.
7. "Tonight's number so far isn't known" / "Waiting for tonight's number" on an ordinary part (44): `sxPjA`, lines 56498-56500. Same caveat as 4.
8. Small ones: ncaabb extra innings with no games (2), golf finish with no events (1, `sxLdSolo` line 51253), ncaabb nothing-of-this in play (3), one that never stops "working it out" (ncaabb).

## Numbers that don't add up (the test also fails on these; a failing sum was re-read off the page first)

- Parts against the whole (h1+h2, q1..q4, p1..p3, f5+l4, q1+q2 = h1, map 1 + map 2 = maps 1-2, maps 1-2 + map 3 = maps 1-3): 782.
  Examples: basketball minutes 31.99 by halves against 31.69 whole; NHL side penalty minutes 6.00 against 7.12 in play; MLB side strikeouts f5+l4 8.99 against 12.80 in play; NFL/NCAAF yards after catch (last resort) 10.47 against 15.00; CS2 kills 52.90 against 49.50 (each esports part is its own average: `esBase`, line 61471). MLB's include games with extra innings in play, where f5+l4 rightly leaves them out: check before fixing.
- Overtime: a sum is not its parts (53; nba, ncaabb, mlb, nhl): `sxLdOt`, line 51216, gives points and pts+reb+ast (and hits against hits+runs+RBI) different overtime shares.
- A sum not its parts at another part (57; nba, ncaaw, ncaabb, ncaam, nfl).
- Engine says a number, page says none (216): counted as blank above.
- None found: a number that isn't finite, one under what the player already has, a last resort not marked or not said to be expected.

## Not walked
- Not every selection at every moment: all before the game and at mid-game, else one player and one side in turn (`FULL=1`).
- First/middle/last minutes of a quarter, half or period; filters; posted lines; readings held.
- In play: golf, UFC; overtime in soccer and NCAAF; a tennis set break. Esports in play is one match live (no map states).
- Positions with no made-up player (e.g. LB, CB, P, TE where absent) are another player's games under that position; baseball batting positions other than RF and C.
- Thin history is cut from Real-shaped answers for this season with none of last; bulk rows are not loaded.
