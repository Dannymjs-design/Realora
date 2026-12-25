# Step 3, second version — player cards and team counts that read the score
Reports: `S/r13/footprint/REPORT.md` gap A and section 1, `S/r13/live/REPORT.md` sections 2–3, `S/r13/evidence-estimate.md`. His yes covers: the explorer's rule for the rest of a game becomes shared
(`sxEnRest` and its tables, about 49238), and the better live numbers go to Claude too, where an in-game reading is told how the earlier picks stand. No word changes.
1. Move `sxEnRest`, `sxEnPl`, `sxEnLt`, `sxEnHk`, `sxEnMix`, `sxEnTry` and their tables to a neutral block both sides call: code unchanged, inputs handed in as arguments where they read the page.
   Proof: the explorer's pages and the main screen's rows byte for byte the same on the saved pages (`S/r12/aud/h.js` runs the page on Real's answers; `tests/v185_sx_est_unit.js`, `v187_est_unit.js`, `v188_live_page_unit.js`).
2. Football players' cards (the NFL and college): the rest of the game by that rule instead of the clock alone (`plOpp` returns nothing for football). Except a runner whose side is ahead late: the rule said 16.4
   more, 12.0 came, the card was nearer: fit nothing new there, keep the card's own. The reading's number for the player stays the base; the rule says how much of it is still to come given score, time, throws, runs.
3. Hockey: a side's shots on goal and saves by the score (`sxEnHk`: −4.8 % and −5.0 % on 130 games).
4. Two numbers said too low: a passer's throws after the half (10 % more came), NBA starters' 4th quarter (22 % more came: `S/r13/evidence-estimate.md` says on what). Find the cause first (which
   constant, fitted on whom), fix the cause, not the number.
5. A runner's own carries so far (his first half says something about his second: −6 % at half a game's weight with a thin prior): one weight, only if it still helps against a real reading's prior. Else drop it and say so.
6. Calm: nothing may jump without a score or a possession. Use the calm measure in your report. The stat page's live number and the card then agree for the same player, stat and moment: a test on 20 states.
Deciding figure: Brier of the lines of football players' counts (throws, completions, catches, carries, touchdowns aside) on the tuning games not used to fit 1.84.7's rule (find which in `tools/replay/est/README.md` and
HISTORY 1.84.7, 1.84.23, 1.84.26); the lead then scores the frozen script once on the 261 held games of autumn 2024 (NFL 148, college 113). Yards are judged on 1.84.7's own unseen games only.
Not yours: sides on the main screen, parts on the Projections tab (first version), `liveBase`'s margin (step 4), the chance function (step 5).
