# Realora remaster, fresh pass: the critique and the plan (technical version, draft 2, Dec 25 2026)

Script read: 1.84.48 (`r5/wt-phase1`, nothing edited). The request word for word: `ASK.md`. Evidence: `live/`, `explorer/`, `learner/`, `briefing/`, `models/`, `footprint/`, `data/`, `evidence-estimate.md`; the independent review: `review/` (its report changed draft 1 in fourteen places).
Figures are from finished games before Dec 24 2026 that were free to look at. "Miss" = average miss (MAE). [a, b] = 90 % range, paired by game. No posted number of Real's is used in this plan (his answer on that is awaited); step 1 would store a reading's distance to one, never the number.

## 0. The verdict
1. The percentages he sees are honest on average [from his own record: kept out of the repository]. The weak spots are underneath.
2. Before a college game the margin is far off (miss ~15): the model doesn't know who each side has played.
3. During a game two engines answer the same question; the stat page reads the score, the football and hockey cards don't.
4. Most of his picks before a game are player props, the group whose numbers sort least [from his own record: kept out of the repository]. Nobody can say whether Claude's number or our own is the better one, because nothing is kept.
5. Much of what was added after (four correctors, dozens of briefing lines) adds weight, not accuracy.

## 1. His seven points
| | Verdict | Why |
|---|---|---|
| 1 models blind to who plays, the mix drags Claude back | half right | blind: yes, all four. The mix touches the TOTAL only (`askClaude` 16404); Claude's margin passes whole. A 20-point scorer out: ~1.7 points of a total on a third of NBA games (miss 14.8). Quarterback out: the winner's Brier −.0022 [−.0044, −.0002] on 1,087 NFL games, nothing on the miss. Second nights: −2.75 of margin on 26 % of NBA games. Weather: Real lists none for football. PDO, shot quality: refused twice. SOS for the standings fallback: 0.04 points |
| 2 briefing bloat; spread to the picks step; maths-backed cuts; NB / zero-inflated | half right | the game total is worked out 6+ times in one briefing, two lines contradict. NB: right for counts. Zero-inflated: no extra zeros. The cut back: his record points against it [from his own record: kept out of the repository] |
| 3 live process stats | half right | rates are frozen, yes. Shots on goal, plays a minute, yards a play, targets at the half say nothing about the second half (slopes −0.06 to +0.06; 292 hockey, ~550 NFL side-games). The score does. Three carry over: hockey hits −5.7 %, soccer shots −7.0 % (both in p2's January test), a runner's carries −6.0 % (step 3, `run3` first) |
| 4 stat page | mostly built | teammates out (1.84.8) and own quarter shares are in; quarters at the floor (±0.7 %); basketball's rout cut measured again: 0.2 points; last season only partly in: 0.5–1.5 % at 8–19 games |
| 5 keep, grade, learn | half right | nothing is kept: right. His readings can't fill the grid: a few readings a day against hundreds of cells |
| 6 far from Real's line | right idea, wrong scale | 1.75 SD is 26 points in an NBA total: never fires |
| 7 one source, smaller file | half right | 9.06 MB. Dead code 24 KB (0.3 %), comments 28 %. Pre-game models already shared; the rest-of-game rules not |

## 2. Own finds
- **M1 one question, two answers.** NFL passer, 180 yards after three, up 21: card 241, page 205. NFL players 10.9 → 10.0 (83 games), college 11.8 → 10.7 (65), passing yards 43.4 → 36.3. Caveat: the page's rule was fitted (1.84.7) on roughly these games; its own unseen games gave 43.6 → 36.6. Late totals the other way: the tile's rule is better (men's, 2:00 left, within 10: 7.0 against 8.1).
- **M2 an NBA lead gives some back.** One share a quarter, fitted on 2023-24, scored on 2,143 later games: margin's miss −1.4 / −1.5 / −1.9 %, winner's Brier −1.6 / −1.0 / −0.7 %, all six ranges under zero; holds for home and away leaders and with a better pre-game margin (then the share grows: refit if step 8 lands); mostly when the model's underdog leads after the 1st (+2.8 against +0.8 points). Middle third of the panel's own 134 games: said 90.9, came 84.8 → 89.9 and 87.0 (re-run Dec 25); early third stays 86 said, 75 came.
- **M3 the average miss is the wrong judge for small counts** (soccer's own clock: lean −0.16 → −0.03 goals, lines' Brier −11 %, miss +2.3 %).
- **M4 the calm gate could not be passed** by any learning number: it measured the size of a weight.
- **M5 the reading's low–high** is told as 80 % and holds 90; **M6** raw "you run high by" lines from 3–11 readings go to Claude.
- **M7 small wrong numbers**: a goalie's save % averaged by games (Binnington 77–79, he is at 84.9); passers' attempts after the half +10 %, NBA starters' 4th quarter +22 % over what is said.
- **M8 the NBA's model total leans +2.7 ± 1.5 high** this season (415 games), nearly all of it in the 4th quarter; basketball's pre-game model is no better than plain averages for a total. It is half or more of every NBA total he reads; whether mixing it in helps has never been measured.
- **M9 about 3,400 finished games nobody here has opened** (`data/HOLDOUT.json`: what each may judge).

## 3. The roadmap. Each step its own version, judged alone against the one before it
Every step's report prints all he asked for (Brier, log-loss, MAE, RMSE, bands 60s / 70s / 80+, slope, lines ≤ 1.5 and ≤ 2.5, quarters apart); ONE figure, named here, decides; the other cells have a tolerance (worse only counts when its range is clear of zero in two leagues, or by more than 2 %).

| # | Step | Worth, measured | Work | The figure that decides, and on what | Claude's request |
|---|---|---|---|---|---|
| 1 | The number before the game: kept, shown, graded; silent records | none by itself | small–medium | the record's sums equal the replay's on the same games | untouched |
| 2 | College margins know who each side has played (p1) | men's 14.5 → 11.1, women's 20.4 → 12.7 on 484 games of this season with last season's levels; in conference play (last Jan–Mar) 9.55 → 9.15 and 12.33 → 10.03 | built | margin's miss, finals of Dec 24 – Jan 4 (frozen rule) | its numbers and one sentence |
| 3 | One live number that reads the score | M1; hockey shots and saves ~−5 % (130 games) | medium | Brier of football players' counts, 261 untouched games of autumn 2024 (yards: 1.84.7's own unseen games) | numbers in play |
| 4 | NBA live: a lead gives some back; the 4th quarter's lean | M2 −1.4 to −1.9 % | small | margin's miss on the 2,143 later games, with the script's own pre-game margin; brake: NBA Jan–Apr 2026 | numbers in play |
| 5 | Honest chances where they are off | side counts said 80+: NHL 88 → 83 came, women's 90 → 82, soccer 89 → 82; NBA 1st-quarter points with no range 85 → 69; football's live props 2–4 % of Brier at the half; basketball nothing measurable | medium | said against came at 80+, untouched NHL / soccer / men's / football games; then his own record with the whole chain run | untouched |
| 6 | Player props before the game: Claude's number, ours, or both | unknown, the largest group of his picks | small after 1 | paired miss on his own readings, about two weeks | untouched |
| 7 | What Claude is told | contradictions, a wrong width, raw bias lines | medium | how far a reading moves when a block is gone (stand-ins, free); no claim about outcomes | words, shown first |
| 8 | Before the game: WNBA home court; NBA second nights, a star out; goalie, quarterback, elevens when 1 can judge them | WNBA −1.7 % [−0.31, −0.05]; NBA about −1.5 % on public games | medium | WNBA: its August–September 2025; NBA: public finals, February the brake; p3b as written | numbers |
| 9 | One curve in place of four correctors (approved Dec 25) | same accuracy, less code | small | log-loss on his own graded picks, by itself after 100 games | untouched |
| 10 | A note when far from Real's line | unknown | small | how such picks came in, six weeks of step 1 | untouched |
| all | Size | every version takes out at least the bytes it adds; at the very end the shipped file without notes (9.06 → 6.5 MB) | large | same program by a parser, browser tests on the shipped file | untouched |

Before step 1, tools only: the guard that refuses held games, bands / slopes / low lines / quarters in `score3.js`, the new calm measure, the twin test (both engines on ~60 fixed states).

### Step 1
One row a number looked at before a start (sport, who, stat, part, game, start, mean, spread, whose, why, version), the first stands; ≤ 2,000 rows, < 0.25 MB, a new key. On each reading, silently: Claude's and our own total, margin, win chance; for each projected player number Claude's and ours; who was out / goalie / quarterback / second night as known then; the distance of its total and margin to Real's posted number (a difference only). Shown: "before the game 24.6" beside the live number and at the final; a small record by stat. Nothing of it to Claude, Edge or the problem log. FLAG: our own player estimate is asked from the readings' side: it moves to a neutral block first, explorer byte for byte the same.

### Step 2
`HOOPS_TIER` as frozen (`7fe08dc:pair/p1.patch`). No new read. Live now is his call: the frozen rule doesn't forbid it; it comes out if January fails. What a READING gains is not measured: Claude starts from these numbers. Size of the shyness, recomputed: men's games said 10–20 (95): 14.9 said, 24.9 came ± 3.2; women's said 20+ (116): 35.2 said, 44.9 came.

### Step 3
(a) main screen and a side's page ask the tracker in play (17 of 17 states equal the tile, 780 bytes). (b) `sxEnRest` and its tables move unchanged into a neutral block (FLAG: shared maths across the explorer's border). (c) football players' cards use it, but for a runner whose side is ahead late (16.4 said, 12.0 came). (d) hockey's side shots and saves; passers' attempts after the half; NBA starters' 4th quarter; a runner's own carries so far (one weight, about half a game of prior; only if `run3` shows it against a real reading's prior). (e) parts add up on the Projections tab outside the NHL. Basketball players' rest: no head-to-head exists, so left as it is until 60 recorded nights.

### Step 4
β by time left (.185 / .145 / .111 before the refit), joined smoothly, off in overtime and in the foul game's last two minutes; `MAR_W` widths re-checked round the new centre. The 4th quarter's lean: by season on 3,359 public games first; its fix failed a holdout once (1.70.12), so only if every season shows it.

### Step 5
One function for a count's chance (`propChance`, `countAlt`, `teamStatChance`). Fewer lines reach his bar where they were too sure [from his own record: kept out of the repository]. Soccer's totals are too shy (said 75, came 81): after January's test of soccer's clock, not before. Goalie save % by shots. Risk: corrected twice; caught by his record's bands with the whole chain, before and after.

### Step 6
Only if the record says so; a mix of the two numbers by stat, the weight from his own graded pairs; never an adjustment of Claude's percentage.

### Step 7
Stand-in screen (~160 readings, free). Certain fixes: one baseline, ranges told as what they hold, no line on fewer than 5 games, "you run high" past two standard errors and shrunk. Then the measured spread per stat into the picks step (his point 2).

### Step 8
Deltas on the model's side; they reach a reading's total through the mix and never its margin (Claude's stands), so their full worth is where no reading exists. Whether the margin should be mixed too: step 1's record says.

### Shared maths across the explorer's border (flagged, as he asked)
Two moves, code unchanged: `sxEnRest` and its tables (step 3b), the player estimate `sxEst`'s inputs asked from the readings' side (step 1). They go to a neutral block both sides call; `v171_sx_guard_unit` and `v180_home_guard_unit` stay as they are but for the block's name; nothing of what he opens or taps in the explorer goes to Claude, Edge or the problem log.

## 4. Left out, each his to overrule
1. Cutting Claude's per cent to the panel's own maths (his 2). He said yes to taking it out on Dec 25 (1.84.18). Few picks. Step 1 records both, so it can be settled.
2. The four-way error learner on his readings (his 5): months to years a cell. Corrections come from thousands of finished games at each release.
3. ~~The stat page learning on the device from what he looked at (his 5): same.~~ IN since the evening of Dec 25 (his words; `build/S1L.md`): it learns from every number of ours on an evening, not only the ones he opened.
4. Live shots on goal, slot shots, plays a minute, yards a play, target share (his 3).
5. Zero-inflated models (his 2).
6. A pre-game blowout cut in basketball; more own-quarter share (his 4).
7. The 1.75–2 SD alarm (his 6): step 10 finds its own scale.
8. Football weather, hockey PDO / shot quality, SOS and recency for the standings fallback (his 1).
9. Last season for players with 8–19 games (his 4): 0.5–1.5 %, worth it in autumn; built with step 8, ready for the WNBA in May.

## 5. What can't be known yet
What a reading gains from a better model (step 1); whether injury notes are right before a start; whether a gap to Real's line means anything; a team number's gain under ~3 % on any set we have, under ~10 % on one month: January can stop a bad change, not prove a small good one.

## 6. His decisions
1. Start, in this order? 2. College margins live now (their numbers and one sentence change in what Claude reads), January as the check? 3. The better live numbers of steps 3 and 4 also in what Claude is sent during a game? 4. Leave out the list in 4? 5. The two changes to his test rules (one deciding figure a step; honesty of the chance for small counts)? 6. Real's posted totals and spreads of finished games as a ruler for our tools?
