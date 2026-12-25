Files are in `/tmp/claude-0/s/146292039528/scratchpad/r13/data/`: `HOLDOUT.json` (shut games by id, sport, date, and what each may judge), `BASELINE.md` (scoreboard, power, costs), `EVIDENCE.md`, `POSTED.md` (kept apart). Script 1.84.48, tuning games only. In-play numbers use a stand-in reading, never Claude's. No shut or reserved game was scored; no code changed.

## 1. His rules

| He says | Verdict | Proof |
|---|---|---|
| Fit on the older slice, score once on the untouched newest | Right, but that slice is used up | `split.js`'s newest 30 % was scored for 1.70.5, .8, .12, then looked at for 1.84.19–.37 (HISTORY 3062); Dec 20–23 went to 1.79.0 |
| Brier, log-loss, MAE, RMSE | Already there | `score3.js` |
| Bands, slope | Half | `tape.js`: totals and margins only |
| Lines ≤ 1.5 / 2.5, 1st quarter | Missing | not in `run3.js` / `score3.js`; my own scripts priced them |
| Drop what doesn't measurably improve | Right aim, harmful as written | gaps 2 and 3 |

## 2. Gaps, ranked

**1. The clean ground left is last season's second half and football's autumn of 2024.** Shut from today:

| Shut | Games | First look, full proof | Weak ("ours": our constants come from them) or no verdict ("looked") |
|---|---|---|---|
| NBA Jan 1–Apr 12 2026 | 734 | 1st-quarter points, period totals, props in play; props before the game from Feb 11 (428) | before the game: looked (p3b); in play: ours |
| NHL Jan 1–Apr 16 | 681 | props | every team number: ours |
| Men's Jan–Apr | 521 on the day lists | props, live totals, halves' totals | before the game: looked (p1) |
| Soccer Jan–Jul | 1,104 | strengths before the match, props | in play: ours |
| NFL Nov 2024–Jan 5 2025 | 148 | props, 1st-quarter players | team numbers: ours |
| College football Oct 26–Dec 7 2024 | 113 | props, periods | before the game: ours |
| WNBA Aug 1–Sep 11 2025 | 113 | props, period totals | before the game: looked |
| Women's college | 0 | – | Real serves no older season |

- Correction: the NHL's is not untouched. `NHL_PRE` was fitted on all 1,312 games of 2025-26 (line 4602).
- Each kind is spent after one scoring per sport.
- Only new games can judge women's college, minutes, ice time and Claude's part. Dec 24–Jan 31 and the NBA's February are already booked (`tools/replay/pending/`). A phase must write its own rule before Jan 5, or use February outside the NBA.

**2. Most true gains are too small to prove (derived, checked on real changes).** With N games, a team number's gain can't be shown 8 times in 10 if it is under 19/N of its MAE, 12/N of its RMSE or 25/N of its Brier. A game is one bet, however often it is looked at. Props are many.

| Smallest provable gain: tuning in play → shut → January | Total or margin, MAE | All props, MAE | Lines ≤ 1.5, Brier |
|---|---|---|---|
| NBA | 14 → 2.6 → 9.6 % | 0.45 → 0.14 → 0.30 % | 0.34 → 0.10 → 0.22 % |
| NHL | 6.7 → 2.8 → 9.2 % | 0.22 → 0.09 → 0.30 % | 0.27 → 0.11 → 0.37 % |
| Men's | 18 → 3.7 → 12 % | 1.05 → 0.18 → 0.58 % | 1.04 → 0.18 → 0.57 % |
| Women's | 25 → – → 13 % | 1.14 → – → 0.56 % | 1.34 → – → 0.65 % |
| Soccer | 10 → 1.7 → 8.0 % | 2.1 → 0.25 → 1.1 % | 1.9 → 0.22 → 1.0 % |
| NFL | 9.1 → 13 % → – | 0.61 → 0.73 % → – | 1.2 → 1.4 % → – |
| College football | 11 → 17 % → – | 1.1 → 1.4 % → – | 2.6 → 3.1 % → – |

- 1st-quarter player points: 1 % needs 1,900 player-games at best.
- A band 3 points too sure needs 880 independent bets.
- Slope: ±0.13 for a total on 134 games, ±0.02 for props.
- Each phase must name its expected gain and its games before it is built. January can stop a bad change, not prove a good one.

**3. MAE punishes right answers on small counts (measured).** I compared soccer's own clock with 1.79.0 on the last third of 188 matches. The lean went −0.16 → −0.03, RMSE −1.9 %, the lines' Brier −11 %, yet MAE **+2.3 %**. His kill rule read on MAE would have thrown it out. Under about 3, Brier, RMSE and the lean must decide.

**4. Where today's script is weak (measured)**
- College margins miss by 15.2 (men) and 15.5 (women). p1, already built, takes men's to 11.4.
- Side counts said at 80+ before the game: NHL 88 → 83 came, women's 90 → 82, soccer 89 → 82.
- Props at lines ≤ 2.5, 80+: NBA 87 → 84, slope 0.87.
- The most items 2 and 5 could win there is a level and a slope for every stat, scored on games not fitted on:
  - before the game, 0–0.2 % off props' Brier in basketball, 0.6–1.4 % in hockey and football;
  - half way, at most 0.7 % in basketball, 2–4 % in football.

**5. Cost.**
- All eight sports, 1,256 games: 26 minutes a build on one core. Two builds take 52, about 18 on three cores. Scoring adds 5; pre-game alone takes seconds.
- The one scoring on the shut games: about 46 minutes on three cores, after about 12,000 reads (two hours), once.

**6. What the harness can't judge**

| Blind to | Smallest fix |
|---|---|
| Claude's part | save Claude's and the model's total, margin and win chance on each reading |
| Live minutes, ice time | recorded nights, about 60 games a league (`collect.js` exists) |
| Who was out, as known | keep `/players` 60–90 minutes before each start |
| Football's late side yards | recordings; a rebuilt game matches the box in 4 % of sides |
| Baseball, tennis, golf, UFC | none; claim nothing |

## 3. My additions

1. **An NBA side ahead gives some back, and the live margin ignores it. Build: small, one term in `liveBase`.**
   - The leader stands 1.3–2.7 points too far ahead after each of the first three quarters, in four seasons, at small leads too. (1.70.5 tried routs only.)
   - A share of the lead, fitted on 2023-24 and scored on 2,143 later games: margin −1.4 to −1.9 %, winner's Brier −0.7 to −1.6 %, all six intervals clear of zero. On the panel's own live numbers (134 games), margin −2.4 to −3.1 %.
   - A basket would move the margin 11–18 % less.
   - Risk: `MAR_W`'s widths were measured round the old centre. Not the colleges before p1's verdict.
2. **A guard before any phase (small):** `run3.js`, `asof.js` and `fetch.js` refuse a game in `HOLDOUT.json` unless a frozen rule is named.
3. **Bands, slopes, low lines and periods into `score3.js`** (about 200 lines, written).
4. **Public period scores as the large test:** 3,359 NBA tuning games on disk can prove 0.6 % for anything told by score and quarter.
5. **The WNBA has no home court in its points:** adding it takes 2.1 % off the margin's miss (350 games). Before May.

## 4. What I'd tell him not to do

- Don't drop a phase because some other cell turned red: of 100 cells, about five do by luck. Use one deciding figure and a set tolerance, written before the run.
- Don't fund a phase for calibration or low-count spreads in basketball. Hockey's low lines and football's live props are where it pays (gap 4).
- Don't stretch the NBA's pre-game margin now: ×1.5 with home 2.0 is 2.8 % worse on this season's 415 games. p3b answers in February.

## 5. What I could not find out

- Claude's part in any of this, or whether a halftime reading already allows for the lead given back.
- Whether the men's 941 other games, found only on sides' own lists, have plays.
- Missing cells: 1st-quarter props by band and Brier (only the explorer worker's miss, 2.41).

## Posted numbers: made before your message, none since; drop this and `POSTED.md` if he says no

- Before the game our totals are within 5 % of theirs, clearly behind only in the WNBA and men's college. Our margins are behind: colleges by 5 points, the NBA, WNBA, NFL and college football by 0.5 to 1.2.
- Item 6's 1.75–2.0 SD would have fired in no game outside college basketball margins.
- Where our model says 65 or more at their line, 54 came in totals, 51 in margins.


(0 lines left out: they speak of his own record.)
