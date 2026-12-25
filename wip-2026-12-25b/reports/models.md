# Models critic (item 1): pre-game models and the blend

Nothing in the repository was changed. Evidence and scripts: `/tmp/claude-0/s/146292039528/scratchpad/r13/models/EVIDENCE.md` (beside it `nba1.py`, `nba2.py`, `nba3.py`, `nfl1.py`, `nhl1.py`, `nhl2.py`).

**What I measured on:** public finals already on disk in `r12/bday` (7,200 NBA games 2019–25, 3,509 NFL games 2012–25; only score, date, starter and box columns read, no line or price column), plus 600 NHL games of this season to Dec 22 from the local reader (36 GETs). The models are emulated as the code computes them, not run through the script. No Real tuning game was priced, and no held-out set was scored.

## 1. His statements

| Statement | Verdict | Proof |
|---|---|---|
| The local models are blind to context | **Right, all four** | `hoopsModel`:4340, `nhlModel`:4607, `gridModel`:4677 and `goalsModel`:4539 read `d.flow.sched` scores only (soccer also xG and the table). No injury, goalie, quarterback, rest or eleven enters. |
| "The 50 % blend drags Claude's context-adjusted projections back" | **Half right** | `askClaude`:16404 blends the **total only**: `m = ch − ca` is kept and the sides are rebuilt as `(T ∓ m)/2`. Claude's margin (winner, spread) passes through whole. |
| "50 %" | **Half right** | 50 % for the NHL and football; 60 % model for basketball and soccer, about 71 % for soccer in play (`modelWeight`:4781). |
| Context "goes only as text to Claude" | **Right** | In basketball and soccer Claude is also told to start from the blind model and move for "a key player out" (`READING_SYSTEM`:12901, the RULE line near 11435). The code then takes back 60 % of that move on the total. |
| NHL: the goalie | **Never properly measured** | 1.70.5 dropped it because finished boxes mark no starter (`docs/HISTORY.md`:2974), not because it showed nothing. For games to come Real does name him (`realGoalies` / `GK_TAG`:60772). |
| NHL: recency, shots on goal, PDO | **Dead** | Graveyard: `r10/GRAVEYARD.md`. `NHL_PRE.lt` 0.5 already makes the total nearly a constant. |
| NBA: back-to-back | **Dropped on too few games** | 1.70.8 found "0.0000 Win Brier" on 279 tuning games (`docs/HISTORY.md`:3070). On 7,200 games it is −2.75 ± 0.53 points of margin. |
| NBA: schedule-adjusted ratings | **Half there** | PACE & EFFICIENCY's MATCHUP line (~12002) already computes them as words for Claude; `hoopsModel` doesn't use them. |
| Football: weather and wind | **Mostly moot** | CLAUDE.md records that Real lists no weather for football. On public games, wind of 15+ mph is 7.5 % of games and −3 points of total, but there is nothing to read. |
| `hmMdl` fallback is "raw unadjusted PPG" | **Right, but so is the full model** | The table feeds the same models (`hmMtX`:50024) and agrees with the free look to 0.02–0.05 points in the NBA. A table has no game order, so recency decay is impossible there. |

## 2. How big it is

Residual = final minus the blind model; ± is 90 %.

| Night | How often | Margin miss | Total miss | Lost in today's blend |
|---|---|---|---|---|
| NBA, 20+ ppg top scorer sits | 18.5 % of team-games, 33 % of games | −3.0 ± 0.5 | about −2.8 against other nights | about 1.7 points of total, 0 of margin |
| NBA, 25+ ppg top scorer sits | 8.9 % of team-games, 17 % of games | −2.5 ± 0.65 | the same | the same |
| NBA, second night against a rested side | 26 % of games | −2.75 ± 0.53 (the other side scores +2.2) | nothing | 0 |
| NFL, usual quarterback not starting | 14.8 % of team-games, 27 % of games | −2.9 ± 0.7 (first game out −3.3) | −2.1 ± 0.75 | about 1 point of total |
| NHL, second night against a rested side | 17 % of games | −0.8 ± 0.4 (78 games only) | not measured | — |

- **The season average does not heal itself.** A scorer out 22+ days is still −4.4 ± 1.1 of margin.
- **In win chance:** 2.75 points of NBA margin is about 8 points at an even game; a star out on a second night is about 15.
- **What a fixed correction is worth.** NBA, fitted to 2023 and checked on 2024–25 (2,151 games): margin MAE 11.53 → 11.35 (−1.6 %); on the 46 % of games affected, 11.39 → 10.99; total unchanged (15.12 → 15.13). NFL, fitted to 2021 and checked on 2022+ (1,087 games): margin 9.98 → 9.95, total 10.51 → 10.41.


Where blindness costs the full 3 points is wherever the model stands alone: the free look, the main screen's `hmMdl`, 🔍's "Panel's model", the "scoring model now" line and `blowChance`'s margin.

## Gaps, ranked by worth over work

1. **The NBA model's margin is half-scaled and, as shown, has no home edge.**
   - Proof: `HOOPS_PRE.nba` is `{ bM: 1, home: 1.5 }` with no `pts`, so the points are `eA`, `eH` (line 4358) and `hmMdPre` shows `P.h − P.a`.
   - Size, measured on 3,224 public games of 2023–25: as shown, MAE 11.30 with a +2.1 bias to the home side; with ×1.5 and +2.0, MAE 10.98 (−2.8 %). The scale was fitted to 2022 (slope 1.57). That is more than all the context corrections together.
   - Claude's NBA anchor is those same points.
   - What is different from 1.70.8's refused bundle: no last-season prior, and 27 times the games.
   - Work: small. Risk: it changes the NBA's SCORING MODEL numbers and the home-edge sentence, which needs his yes and a payload exception; display only (free look, main screen) needs neither.
   - Verdict: **build for display; ask him for the briefing.**

2. **Rest in `hoopsModel` (NBA, WNBA).**
   - Free: the dates are in `d.flow.sched` and in the main screen's lists.
   - Size: −2.75 points on 26 % of games.
   - Work: small. The constant is fitted offline on public finals, as `FOULG` was; Real's 279 tuning games cannot see it (about 600 are needed).
   - Verdict: **build**, margin only.

3. **Record before changing any weight.**
   - Proof: `L.mix` keeps only Σc² and Σm² of the total (line 17940). There is no cross term and no margin.
   - Consequence: `modelWeight`'s MSE ratio assumes independent errors, which is false wherever Claude starts from the model. After 19 NBA games it moved 0.60 → 0.55.
   - Add, record only: Claude's and the model's margin misses, the cross-products, and tonight's context flags.
   - Work: small; nothing sent anywhere.
   - Verdict: **build first**; it is what proves or kills 4–6.

4. **Top scorer out in the model (NBA).**
   - Size: −3 points of margin on a third of games.
   - A reading holds the injury list. The free look and the main screen would need the game's `/players`, a new read a game: not on the main screen.
   - Work: medium.

5. **Quarterback (football).**
   - Size: −2.9 points of margin, but the holdout gain is 0.3 %, and the sample mixes benchings with injuries.
   - Verdict: **measure first** with a cleaner flag (QUARTERBACK STARTS' own `qb`). Low priority.

6. **NHL goalie.**
   - Not measurable on what is on disk. A reasoned size is 0.2–0.3 goals against for a backup, on roughly a third of games (hockey knowledge, not measured).
   - It needs an offline fit on the NHL's public goalie logs, as the 1.70.1 constants were, and Real's "Confirmed goalie" at run time.
   - Verdict: **measure first**.

7. **Soccer elevens.**
   - Nothing on disk carries line-ups.
   - Verdict: **measure first** on Real's recorded boxes (`lineup` is in them).

## The trap, and the design

One ledger, model side only.

- **The model computes** base + Σ of measured, capped deltas (rest, scorer out, backup goalie), kept as numbers on `d.model`.
- **Claude is shown the base, exactly as today**, so the request stays byte for byte. The code blends `w·(M + Δ) + (1 − w)·C`.
- **Why it can't double count:** if Claude ignored the absence the result holds w·Δ; if Claude took all of it, exactly Δ. It is always between the two estimates, never their sum.
- **The variant to avoid:** showing Claude the adjusted model. If Claude adds the absence again, a 60 % blend gives 1.4 Δ.
- The NHL and football are already this shape, because Claude never sees their model.
- **The margin stays Claude's** until 3's record says otherwise.

## 3. My additions

- Gaps 1 and 3 above are mine.
- **Opponent strength plus decay:** on 7,200 NBA games, margin MAE −0.04 and −0.04 (each ± 0.02); the total gets worse with the additive form. Worth doing only together with 1, and never for totals.
- **Baseball has no model at all** (`d.model` is set for eight sports only). The starting pitcher is its whole context. Before April, not now.

## 4. What I'd tell him not to do

- Don't expect item 1 to move picks: at most 1–3 % of the model's own margin error, and nothing through the blend's margin.
- Don't put PDO, shot quality or recency into `nhlModel` again (graveyard).
- Don't build football weather (no data on Real), nor recency on the standings fallback (a table has no order).
- Don't raise or lower the 50 / 60 %: with correlated errors no weight matters.
- Don't tell Claude which absences the model "already holds" without a payload exception and a guard against it adding them twice.

## 5. What I could not find out

- Whether Claude's margin on such nights beats the blind model's: no record exists (gap 3).
- The goalie's and the eleven's size; both are reasoned, not measured.
- Whether Real's tuning games show the NBA scale and home edge the same way as the public finals. A question for the models session: the NBA pre-game margin at `bM` 1.5 with `pts`, home 2.0, alone, on TUNE.
- The NHL second-night figure is 78 games: its sign is clear, its size is not.
- Colleges and the WNBA: not looked at.


(3 lines left out: they speak of his own record.)
