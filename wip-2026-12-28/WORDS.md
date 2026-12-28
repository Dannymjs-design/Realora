# Step 7: what Claude is told. Draft words for the owner's yes (1.84.63, nothing changed)

Checked on requests built by the script as it stands: `cap.js` runs the real script in the preview browser on made-up NBA, NFL, NHL, soccer and men's college games with a stand-in Claude and keeps each request (`cap/<sport>-1` the reading, `-2` the picks). `learn.js` prints the track record block of a made-up 7-game record. Quotes marked (built) come from these; the rest are the script's templates.
Not shown by anything here: that readings get more accurate. These are facts and contradictions put right. Tokens at the panel's own 2.4 characters each; the made-up briefings are about a third the size of real ones.

## Ship (1 to 6)

### 1. "You run high by": only when it is more than luck
Where: `learnBlock`, `tableLines`, `projLines` (their `text`, not 📈's `short`). Goes to the reading, the picks step and the second opinion.
Now (built, 4 readings graded): "Pre-game score projections (n=4): total off by +9.3 on average (+ = too high), typical total miss ±17.3; home margin off by -5.1 …" · "Q1 total +3.4, home margin -2.1 (typical total miss 7.0, n=4)" · "threes +1.6 (miss by 3.2, n=8)" · "overtime 6% → 20% (n=5)" · "rated 65-69% → hit 100% (n=1)". The prompts then say "fix the projection biases it lists" and "shade the picks priced from that table the same way".
Proposed: a line only from 20 graded games on and past two standard errors, saying the part to correct (miss × games / (games + 20)):
 "Your totals before the game have run 6.2 too high over 46 games, more than chance gives: take about 4 off."
 "Your REB have run 0.6 too low over 24 games: add about 0.3."
 With nothing to list: "None of your numbers has run high or low by more than chance would give. Correct nothing for it."
 Calibration bands the panel doesn't correct yet: not listed.
Stays: the record, what the panel corrects by itself, the ranges line (from 100 ranges), misses, playbook.
Why: an NBA total misses by about ±19. After 8 games an average miss of 5 or more turns up 45 times in 100 with nothing wrong (3 games 65, 11 games 38, 30 games 15). Claude is told to correct it, twice.
Saves: about 350 tokens a step for the small record printed here, more for a longer one (estimate, his record isn't here).
Risk: a real lean is told later. Low.
Builder: gates today are 3 games (score, parts), 4 (team numbers), 5 (yes / no), 30 rows (players: two or three games' worth), 1 pick (bands). Rows of one game move together, so count games, not rows. `totA`, `marA`, `abs`, `tot`, `mar` give the spread (×1.25 where it is an average miss).

### 2. One place to start the score
Where: heading in `briefGen`; two bullets of `READING_SYSTEM`.
Now (built, soccer): "RULE: start projected_points here." under SCORING MODEL, then "# SCORING BASELINE & DATA COVERAGE (start projected_points here, then adjust)". Basketball has the same heading beside "RULE: use this for projected_points". The system prompt says for soccer both "projected_points starts there, pre-game and in-game" and "in every other sport start projected_points from its baseline".
Proposed:
 a) with a SCORING MODEL in the briefing: "# SCORING BASELINE & DATA COVERAGE (a cross-check: projected_points start from SCORING MODEL)". Without one: as now.
 b) "in basketball it's a cross-check on the SCORING MODEL (…); in every other sport start" → "in basketball and soccer it's a cross-check on the SCORING MODEL (…); in every other sport, or with no SCORING MODEL in the briefing, start"
 c) MINUTE BY MINUTE: "For the total in basketball, the SCORING MODEL comes first" → "For the total in basketball and soccer, the SCORING MODEL comes first"
Why: two sections each say "start here" with different scores. NFL and NHL are right as they are (their models are not told).
Saves: nothing. Risk: low; soccer leans a little more on the model.

### 3. Old averages and widths beside the new ones
Where: `TYPICAL` and `SPREAD` in `briefGen`, SCORING BASELINE.
Now (built, men's college): "a typical NCAAM game totals about 145, and totals land within about ±18 of expectation in two of three games", further down than "typical miss ±17.0".
Proposed: typical total WNBA 165 → 174, men's college 145 → 150 (the panel's own `TYPICAL_TOTAL` since the remaster); the width the same as SCORING MODEL's: NBA 18 → 18.9, WNBA 16 → 17.9, men's 18 → 17.0, women's 18 → 16.3 (`totSpreadK`, blending his record as that line does).
Why: missed by 1.84.39's "Fix them". One game is told two widths.
Moves: the baseline score too, since the typical total is one part of it: by about 0.1 a side with 15 games each, about 0.3 (men's) to 0.6 (WNBA) with 3.
Saves: nothing. Risk: very low.

### 4. Three sentences that say it wrong
 a) MINUTES BY GAME SCRIPT (`moreReadings`). Now (built): "30.3 in games decided by 20+ (4 games) — -1.4 fewer each in a blowout", and on the other side "the bench plays -6.5 more minutes". Proposed: "1.4 more each in a blowout", "the bench plays 6.5 fewer minutes".
 b) `sxInRow` (the stat page's insight, Haiku). Now: "GET allow 26: 9th most on Real". Proposed, for a season's count: "GET have allowed 26 this season: 9th most on Real" (`F.opp.tot`, already used by the panel's own sentence since 1.84.52; "have 26 this season" where `allow` is off).
 c) `sxInRow`. Now: "between 0 and 0 in 8 of the last 10". Proposed when both ends are equal: "0 in 8 of the last 10".
Why: a minus sign with "fewer" reads backwards; 26 looks like a game's number; "between 0 and 0" is no range.
Saves: nothing. Risk: none seen.

### 5. The model's praise of itself
Where: end of basketball's RULE line in `briefGen`; the SCORING MODEL (basketball) bullet of `READING_SYSTEM`.
Now: "(Backtested on ~120 recent NBA and college games from Real: before tip it missed by 11–18 points on average, as good as the best pre-game numbers; at halftime it missed by 8–13 where "on pace for" missed by 12–18.)" and "backtested on Real's games (before tip it's as accurate as the best pre-game numbers; in-game it beats "on pace for" by a wide margin)".
Proposed: the first taken out; the second "checked on Real's games (before the tip its total is about as good as the season's plain averages; in-game it beats "on pace for" by a wide margin)".
Why: the plan's later check (M8, 415 NBA games) found its pre-game total no better than plain averages and about 2.7 high. The sentence dates from before 1.17.2.
Saves: about 90 tokens a basketball reading. Risk: low to medium: Claude may move further from the model, which is still the start and still half or more of the final total. M8 was read in the plan, not run again here.

### 6. "Better on neutral terms"
Where: Common measure line, SCORING BASELINE, `briefGen`.
Now (built, NBA): "… RIV -0.5 a game (15g), LKP +9.5 (15g) → LKP about 10.0 better on neutral terms", while the model has LKP +2.3 (+3.8 with home court). Men's college (built): "HLT about 0.3 better" where the model has MRV +3.1. Printed from 2 games a side.
Proposed: the ending from "→" taken out, and the line only from 5 games a side.
Why: a plain subtraction of two averages, told as a verdict, against the model's.
Saves: about 17 tokens. Risk: low; the two averages stay.

## Leave for now (7, 8)

### 7. The low–high ranges
Where: `PICKS_SYSTEM`. Now: "its range (low–high ≈ 10th–90th percentile)".
Would be: "its range (low–high: the final number has landed inside about N times in 10)".
Why: the plan found they hold more often than that says (from his own record, so no figures here; ask him).
Why wait: it would push the picks step's percentages for props up, and those are honest on average today; the reading is also told to tighten its ranges, so that may already have moved. Measure on his next pack.
Saves: nothing. Risk: medium.

### 8. The same total worked out again
Now (built, NBA): 234.0 (SCORING MODEL), 232.7 (baseline), 238.0 (PACE & EFFICIENCY), 232.5 (HOME & ROAD), beside each side's own averages. Men's college: 152.7 against 166.5, "say in key_factors which you trust and why".
Would be: taken out: PACE's "→ RIV 109.6 – LKP 128.4, total 238.0 (SCORING MODEL 234.0)" and its "differ by" sentence, HOME & ROAD's "· the game ≈ 232.5". Its possessions, turnovers and free throws stay (team numbers stand on them). READING_SYSTEM's "is a second estimate of the total and team totals beside the SCORING MODEL" would go too.
Why wait: true clutter, but the model alone is no better than the others and runs high, so taking them out leans on the weaker leg. The free stand-in test first.
Saves: about 75 tokens. Risk: medium.

## For the builder
- Each approved change goes into `tests/_v1790.js`'s put-back door (`V18435`), the system prompt's like `_v1840.js`; pins that move: `v126_unit` (heading), `tables_unit` 199, `grade.js` 91, `readings_unit` 249 is a positive case and stands, `v186_insight_unit`.
- Checked and not a finding: "DEFENSE VS POSITION … last 1 games" is the made-up games' boxes. "Allow 26" and "between 0 and 0" are only in the stat page's call, never in a reading.
- Not drafted: a floor of 5 games for every line. "Read in full" alone stands in over 200 places; that is a version of its own.
