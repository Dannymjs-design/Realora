# 1.70.13 — what the holdout decides, written before any of its games was scored

To be frozen by its md5 (`holdout.sh` logs it) before the first run. After that nothing here moves: not a size, not a cell, not a game.

**What was asked** (the owner): "Ship only changes that clearly reduce boomerang/whipsaw **and** improve (or tie within noise without regressing) out-of-sample accuracy on the fresh holdout."

**The games.** Tuning: every game that started before Dec 20 2026, 00:00 Eastern, the recording of Dec 19 included. Holdout, tier A: every final Real lists that started Dec 20–23 (Eastern), fetched after the last of them into its own folder and rebuilt from its plays. Tier B: the games the recorder followed on those nights, joined into one folder; the only ones with the players' minutes. A game in both tiers is scored in each, apart. Confirmation: Dec 24 – Jan 4, the same text, the same commands.

**The arms.** 1.70.12 and one frozen copy, both md5s logged first. Both price the same moments from the same priors, lines and spreads; σ (each number's own spread) was measured on tuning games. The copy is run once. A defect found afterwards is one re-run, logged with its reason, and both results are reported.

**What the numbers are.** A stand-in reading (earlier results and boxes only) is carried through the game by each build. The levels are not the panel's; the difference between the builds is what is judged.

**How a cell is judged.** The game is the unit. A game's MAE or Brier is the mean of its Early, Mid and Late thirds, each counting alike. Leagues judged together are pooled, each number in its own league's σ. Δ = new − 1.70.12 on the same games and moments; intervals from 2,000 draws over games, seed 20261219.
- *Falls*: the 90 % interval lies wholly below zero.
- *Regresses*: fewer than 2 draws in 100 say it isn't worse, **and** it is worse by at least 2 % of 1.70.12's MAE, or 5 % of its Brier.
- *Rises* (boomerang, swing, turns): the same, from 5 %.
- *Late*: over 1.70.12's moves that hold, the new number gets there later, and the whole interval is past 15 seconds of game clock.
- *Range*: the final margin falls in the 80 % range in 72–88 % of the looks at the half and after three quarters, taken together.

| part | must fall | must not regress | also | a FAIL takes out |
|---|---|---|---|---|
| the scoring model in play (NBA, men's, women's; tier A) | boomerang or swing of its total or its margin; none rises | MAE of both | neither late | the possession step |
| college's learning step (men's, women's; tier A) | boomerang or swing of the margin; neither rises | MAE of the total and the margin | neither late | the refit |
| the margin's spread (NBA, men's, women's; tier A) | — | the win's Brier | range | the factor |
| basketball's player props (all leagues, tier B) | a bench stint's move, boomerang or swing; none rises | MAE, Brier | turns don't rise | the players' minutes, for basketball |
| the same props on rebuilt games (tier A) | — | MAE, Brier | — | the same |
| player props elsewhere (NHL, NFL, college football, soccer; tier A) | — | MAE, Brier | — | the piece of the sport that pulls it down, named |
| team stats, every sport (tier A) | — | MAE, Brier | — | the same |
| totals and margins elsewhere, in the sports whose numbers moved (tier A) | — | MAE, Brier | — | the same |

**Size.** Under 40 paired games a cell is shown and decides nothing. A part with no judged cell, or whose "must fall" or range has none, is NOT JUDGED: it neither passes nor fails here, and waits for the confirmation.

**Not the same test.** Over 0.5 % of a cell's moments priced by one build only is a FAIL. Another line or prior, two copies of the script in one arm, a missing result or a sport with nothing priced: it can't be judged until that is put right.

**Printed whatever the verdict.** First, every sport × number × phase that is worse by its 90 % interval; it blocks nothing by itself. Then the parts, their cells, and the scoreboard: sport × game total, margin, team stats, player props × Early, Mid, Late, 1.70.12 → new, boomerang and swing beside the accuracy.

**Shown, never judged.** Single markets; the displayed number's flips and its run lag; rows whose prior stands on under five boxes; team rebounds in college, soccer's props, foul trouble and a soccer side's shots on target and corners on rebuilt games; the WNBA, baseball, tennis, UFC and golf (no fresh games).

**What this can and can't tell** (`gate_sim.js`, on tuning games drawn at the window's size — 34 NBA, 25 men's, 20 women's, 30 NHL, 16 NFL, 2 college football, 25 soccer; 56 recorded basketball games):
| a build that is… | no part fails | model in play | college's step | spread | basketball props | other props · team stats · other scores |
|---|---|---|---|---|---|---|
| no worse | 90 % | 97 % pass | 94 % | 97 % | 100 % | 100 % (other scores: not judged) |
| as built, on tuning games | 96 % | 100 % | 98 % | 98 % | 100 % | 100 % (the same) |
| 2 % worse MAE in that part | — | caught 60 % | 39 % | — | 52 % | 49 · 66 · 82 % |
| 4 % worse | — | 100 % | 87 % | — | 100 % | 100 % |
| 6 % worse | — | 100 % | 100 % | — | 100 % | 100 % |
| 1.70.12 held back to 0.5 of each step | — | caught 24 % | 13 % | — | 82 % | none |
| 1.70.12 held back to 0.3 | — | 100 % | 100 % | — | 97 % | 0 · 100 · 33 % |

Four limits. A 4 % regression in one number alone is caught less often than in the whole part: 52 % for the scoring model's total, 32 % for college's margin; **for those two the holdout is too small to rule 4 % out, and the confirmation is there for that.** Basketball's props are simulated from the seven games of one night, and the "worse" builds are worse by about the same share in every game: its figures are the hopeful end (a real worse variant, +2.4 % on that night, was caught 32 % of the time). A number held back by 10–16 seconds, under one possession, passes. Football has about 18 games, so its totals and margins are shown and decide nothing here.

**The commands.** `holdout.sh`, beside this file: `REPO=<the merged tree> CAND=<the frozen copy> NAME=<its name> bash holdout.sh`. It logs the md5s, runs both arms on both tiers, then the gate (exit 0 no part fails, 1 a part fails, 2 can't be judged), then every table.

**The lead's additions, before the freeze (Dec 22 2026, 10:16 UTC; no holdout game scored by anyone).**
1. *A part NOT JUDGED here.* One that must show a fall (the model in play, college's step, the spread, basketball's props) does not ship: it waits for the confirmation. One that corrects a wrong formula (football's 0.0 % and field goals, the 4th quarter without overtime, substitutes, pitchers, double-doubles, a jump at a period's turn) ships on its unit tests, said to the owner as not judged.
2. *Leaning worse.* Every judged cell whose 90 % interval lies wholly above zero, or whose estimate is 2 % or more worse without being a regression, is named to the owner before the release, first in the report, with its size — a pass by this text is not a claim that nothing got worse.
3. *What a FAIL does.* The part comes out, the rest is run once more as a new frozen copy (AGAIN, the reason logged), and both results are reported. A part that failed is not adjusted and tried again on these games.
4. *The confirmation* (Dec 24 – Jan 4) can still take a part out after the release, by the same text.
