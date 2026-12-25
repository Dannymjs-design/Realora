# Item 3, the live tracker — critique (nothing edited; tree 1.84.48)

Evidence and scripts: `/tmp/claude-0/s/146292039528/scratchpad/r13/live/EVIDENCE.md` (code lines), `half.py`, `half2.py`, `half3.py` and their `.txt` outputs in the same folder. Measured on older feeds already on disk (games ≤ Dec 19, overtime out). No request went to Real.

## 1. His statements

| He says | Verdict | Proof |
|---|---|---|
| Keep "Actual + shrunk remaining", never raw pace | Right, already there | `anchRate` :22790; raw pace is gone |
| Live rates frozen on pre-game priors / clock splits | Right | `ANCH.team: {}` :22804; `tot` lists basketball only; `prop` lists basketball minutes only |
| `restLearn` should be wired | Already wired, weight off | :22871, :23070. Its football "drives" are `GRID_DRIVES × clock`, not counted, so it is score-updating under another name |
| NHL: update from live shots on goal | Built in `restLearn` (`hkBoth … 'sog'`), off, and rightly | My measure below: the signal is nil |
| NHL slot shots (`SHOT QUALITY LIVE`) | Right that the tracker ignores it | It goes to Claude in play only |
| Skater TOI into `plOpp` "instead of clock-only" | Half | `OPP_UNIT.nhl = 'toi'` :25752 and the box minutes are read :26022; no weight at :26024, so it falls to the clock. Never judged: finished feeds carry no ice time |
| Football "expanding beyond QB pass/run mix" | Wrong for the tracker | The mix (`sxEnMix`, `sxEnTry`, `sxEnPl`, `sxEnLt` :49205–49216) lives in Stat Explorer only. `plOpp` has no football branch |
| Basketball: `plHoops` × live pace × live usage | Half | Minutes only. The usage pairs (fga / tpa / fta) are built in `oppRate` :26055 with no weight listed |
| Soccer xG | Already there for goals | `gameOpen` :21408. Corners, shots, cards: `teamAnch` :23405 built, no weight |

The whole machine he asks for exists: volume × conversion, negative-binomial spread, one weight table. Only the weights are missing. So the question is whether refusing them was right.

## 2. Was the graveyard's test right?

**The verdicts are mostly right; the rule is not a test.** `score3.js`'s `improve` rule needs "swing not worse". Swing depends only on the weight, not on whether the weight helps. A weight of 0.11 at the half raises swing 11–17 % in all 14 counts I ran, whether the error fell 5 % (soccer shots, at a larger weight) or rose (NFL pass yards). No learning number can pass it. The pending `p2_RULE.md` already judges on Brier and one-way error instead, which is the right change.

**The shrink was not too light.** The honest gain is small almost everywhere. Typical miss of what is still to come from half time, against today's tracker (prior only):

| Count | Best weight at half | Gain | First-half → second-half slope |
|---|---|---|---|
| NHL side shots on goal (292 side-games) | none | 0 % | 0.04 |
| NFL side pass yards (548) | none | 0 % (any weight worse) | −0.06 |
| NFL side pass attempts (554) | none | 0 % | 0.06 |
| NBA side FGA (126) | none | 0 % | 0.02 |
| NBA side threes, rebounds | 0.11 | −0.7 to −0.9 % | 0.11 |
| NBA side 3PA, assists | 0.20 | −2.4 to −2.7 % | 0.21–0.23 |
| NFL side rush yards, carries | 0.20 | −1.2 to −1.4 % | 0.19 |
| **NHL side hits** | 0.33 | **−5.7 %** | 0.35 |
| **Soccer side shots** (152, thin prior) | 0.33 | **−7.0 %** | 0.43 |
| Raw pace | 1.0 | +8 to +42 % worse | |

Players: NFL carries −6.0 % at 0.5 and rush yards −3.0 %. Targets −0.6 %, QB pass yards −0.1 %, receiving yards and NHL skater shots none. NBA FGA −2.2 %, rebounds −2.0 %, points −0.6 %, with minutes not separated, so usage alone is worth less.

So shots, plays a minute, yards a play, targets and usage are noise at half time. That is the opposite of what item 3 assumes. My prior is weaker than a reading's, so these gains are if anything overstated.

**What does predict the rest is the score, not the process stat** (fitted on half the games, scored on the other half):

| Count | Second half by lead at the half | Gain from a lead term |
|---|---|---|
| NFL pass attempts | 19.9 (down 3 scores) → 9.6 (up 3) | **−10 to −15 %** |
| NFL pass yards | 135 (down 2 scores) → 75 (up 3) | −3.5 to −7 % |
| NFL carries | 11.0 → 17.0 | −5.5 % |
| NFL rush yards | | −1 to −3 % |
| NHL shots on goal | 14.7 → 10.5 | −1 to −3 % |
| Soccer shots | | −1 to −2 % |
| NHL blocks, NBA 3PA | | nothing |

## 3. Gaps, ranked by worth over work

1. **The tracker ignores the score for counts and props; Stat Explorer has had it since 1.84.23.**
   - `sxEnPl` / `sxEnLt` / `sxEnHk` were scored out of sample there: NFL side pass yards −8.2 % on 162 games; NHL side shots −4.8 % and saves −5.0 % on 130.
   - `liveBase`, `teamRest` and `plOpp` call none of it, so a card and the explorer page give different numbers for the same prop in the same game.
   - It moves only when the score moves, so it is calm by construction.
   - Work: medium. It touches item 7 and is a flagged shared-math change; it changes tracker prices, so the `v171_sx_guard` byte check needs care.
   - Proof: `run3.js` team and prop rows on the tuning games, Brier and one-way error by lead bucket, about 200 games a league.
   - Verdict: **build**, behind the same frozen-rule holdout.
2. **Replace the stability gate.**
   - Judge calm on what he sees: the Settled figure's flips, a card's chance crossing his bar, and moves with no event between two looks.
   - Add an exchange rate, for example at least 1 % error for each 10 % swing.
   - Work: small, tools only.
   - Verdict: **build first**; every later phase is judged by it.
3. **Two counts and one prop deserve a weight: NHL hits, soccer shots, a runner's carries** (about half a game to one game of prior weight).
   - Hits and soccer shots are already in p2's January holdout: leave them there.
   - Carries: **measure first** on `run3`. The gain is role, not rate.
4. **Coherence on the main panel.**
   - `projLive` :32811 still says "the parts may not add up to it exactly" outside the NHL.
   - The explorer got "one parent, parts add up"; the Projections tab and a part's card beside a whole-game card did not. This is the 167 / 136 / 108 complaint in its other home.
   - Work: medium.
   - Verdict: **build** as a black-box check first, then fix what it finds.
5. **Ice time, corners, cards and basketball minutes can only be judged from recordings.** About 16 NHL and 2 soccer nights exist. Until there are roughly 60 a sport, no weight for them can be proved or refused.
   - Verdict: **keep recording, don't build**.

## 4. My additions

- **A regular's second-half share is under the clock's.** Rebounds 45.6 %, FGA 47.7 %, NFL targets 48.5 %, NHL skater shots 48.0 % of the game came after half time. The clock split says 50 %. Whether the tracker's rest is that much high needs a `run3` one-way error by stat. Measure first.
- **`restLearn`'s football branch should be deleted or rebuilt on counted drives.** As written it can only ever be points-over-clock.
- **Say the trade in the plan.** At proper shrink, a learning weight buys 0–3 % and costs 14–26 % more swing. A score-state term buys 3–15 % and moves only at a score.

## 5. What I'd tell him not to do

- Live weights for NHL shots on goal or slot shots, football plays a minute, yards a play, EPA, pass attempts, or target share. The first half says nothing about the second (slopes −0.06 to +0.06; targets −0.6 %). They would add swing and nothing else.
- Basketball live usage share: 2 % at best with minutes mixed in. `plHoops`'s minutes already carry the part that is real.
- Any weight above about 0.2 at half time on any side count. From 0.33 up, most get worse, and raw pace is 8–42 % worse.

## 6. Could not find out

- Skater TOI, corners, cards, xG for team counts: no data in the finished feeds.
- Which weights 1.79.0 actually tried. HISTORY says only "three improved the error".
- Whether a reading's stronger prior shrinks the hits, soccer-shots and carries gains to nothing. Soccer is 152 side-games with thin team priors.
- Football by quarter rather than half. College football and the colleges' counts were not run.
- A question for the recordings' keeper: on the Dec 19 and earlier recorded nights, how often did a part's card and its whole-game card on the Projections tab disagree by more than rounding?



(0 lines left out: they speak of his own record.)
