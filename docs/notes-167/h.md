# 1.67.0 (h) — MLB and college baseball

Baseball was out of season when this was built, so nothing was watched live. Every number was checked against made-up games in Real's shapes: v126's MLB rows, Real's period rows, and its `Top / Bot / Mid / End` inning names. All of it is display only, except one better number (the starter replaced, feature 10). There is no new request to Real, no Claude call, no setting and no CSS: the lines reuse the existing classes `trk` / `dim` / `lw` / `ts` / `gtot`, and `bbl` / `bbpen` / `bbinn` / `bb9` / `bbwx` are hooks only. Nothing new goes to Claude (the briefing is unchanged), Edge, the review, the learners or the problem log.

## 1. HISTORY block

- **1.67.0 (h) — MLB and college baseball** (Dec 2026; built out of season, for when baseball is back; made-up games in Real's shapes):
  - **A baseball reading keeps what its briefing worked out** (`bbk` on the saved reading, outside `pred` — `bbKeepOf`, `bbLkOf` / `bbLkKeep`, `bbPenOf` / `bbPenKeep`). PITCHING STAFF & PARK already works these out for the briefing, and they are now kept small (under 2 KB) with the reading so the panel can show them between readings:
    - each likely starter's leash (`leashOf`: usual exit, P25–P75, 6+ IP share, expected outs, pitches an inning, a tight leash and its cap);
    - each bullpen tonight (likely out / limited with their days, the rested top three, its leverage arms — save / hold / blown-save marks — and how each stands, the pen's ERA whole and available);
    - the home side's runs a game at home and on the road;
    - Real's weather words for the game (`WEATHER_RE` over `metadata.details` — never the umpire or the stadium).

    No chance reads it.
  - **A pitcher's prop card, before the first pitch** (`bbPitHtml`): "His leash (last 8 starts): out at ~93 pitches (90–98) · 6+ IP in 5 of 8 · about 18.2 outs", plus "· leash tight (a 62-pitch last start): about 72 pitches" when the briefing found one. It is drawn on the Pre-game card (`propRow`) and the Live board's (`lbRowHtml`), never once the line is settled.
  - **A pitcher's prop card, in play** (`bbPitHtml`, from Real's box the panel reads anyway):
    - "61 pitches through 4.2 IP · 3rd time through the order (18 batters faced) · his usual exit ~93 (90–98) → about 2.3 more innings". The innings to come are worked out from tonight's pitches an inning, pulled toward his leash's own (two innings' worth) — the briefing's live STARTER LEASH rule.
    - "— near it" within 5 pitches; "past his usual exit (~93)" beyond it.
    - Replaced: "Out of the game: 80 pitches, 5.0 IP, 6 K — his numbers are final".
    - The reading's starter not in Real's box once his side has pitched: "Not in Real's box tonight — T. Spot has pitched for his side".
  - **A batter's prop card in play** (`bbPaHtml`, `bbPaOf`): "Batting 3rd · 2 trips to the plate so far · 6 batters ahead of him · about 2 more trips (MIL: 14 outs left)".
    - The spot due up comes from the order gone round evenly; it is not said when the trips don't add up.
    - The side's outs left come from the other side's pitchers' innings in Real's box. Its plate appearances an out tonight are pulled toward MLB's ~38 in 27 outs, with 9 outs' worth of weight (`BB_PPO`).
    - A second batter with trips in his spot: "J. Lorimer has also hit in his spot tonight: one of them has left the game". Both are named and no trips are said: Real's box doesn't say who came in after whom.
    - Not shown before the game, in extra innings, for a pitching market, or once the line is settled.
  - **Bullpens tonight on the Projections tab** (`bbPenHtml`, under "who is on with no projection", not on the half-size view): each side's likely out / limited (with the days), the rested arms (ERA), and the pen's ERA whole and available — "— weaker than usual" when available runs 0.5+ higher. In play it adds "· in relief tonight: G. Mears 14 pitches" from Real's box.
  - **The innings against the pre-game reading on the Total tile in play** (`bbInnHtml`, in `ladTot`'s strip): "By inning: 1st 0 (1.1) · 2nd 2 (0.9) · 3rd 0 (0.9) · 4th 1 (0.9) — through the 4th: 3 runs, the pre-game reading had 3.8 by then (0.8 behind it) · first 5: 3 through the 4th (the reading's 4.6 for the five)".
    - It uses the pre-game reading's own inning rows only (`period_points` I1…I9 and F5; F5 summed from I1–I5 when it has none). A first look in play is not the yardstick.
    - An inning counts once Real's row has both sides' runs. "End 5th" counts the 5th; "Mid 5th" and "Bot 5th" don't.
    - Nothing is said when Real's rows add up past its score.
  - **The 9th with a lead on the Winner tile** (`bbNinthHtml`, in `pushTile`), a lead of 1–4:
    - The top of the 9th with the away side behind: "MIL's last outs, the top of the 9th: needs 2 to tie, 3 to lead".
    - The home side behind: "TB bats last, the bottom of the 9th: needs 1 to tie, 2 to win".
    - The leading side's late-inning arms as the reading read them, each against tonight's box: "P. Fairbanks has pitched tonight (12 pitches), K. Kelly limited (24 yesterday)". An arm neither out nor limited who threw lately is "available (12 yesterday)"; "rested" is said only when he has no days.
    - In the 8th only the arms: "TB up 2 in the 8th — its late-inning arms: …".
  - **Weather and the park before the first pitch** (`bbWxHtml`, under the Total tile's "projected"): "Weather (Real): Dome 72F · 0 mph, None · TB home games 7.0 runs a game, its road games 9.0".
  - **The stop point under a ★ baseball line, by innings** (1.65.0 (c)'s `sp*`, `SP_RUNS`):
    - The checkpoints are the ends of the 6th, 7th and 8th innings (`SP_CHECK` `mlb` / `ncaabb`: 3, 2 and 1 innings of regulation left).
    - `spLeft`: the innings left, from `fracLeftRaw` × 9; none past regulation.
    - `spGameAt`: the game at E innings played, priced at exactly that share (`fracKnown`, no half-inning).
    - `spGen`: the time in innings, the margin's search over 5 runs.
    - `spTxt`: "after the 6th and 7th".
    - Examples: "Stop point (by this reading's numbers): under an even chance if the game has 9+ runs after the 6th · 10+ after the 7th. Under your 60% sooner: 8+ after the 6th."; "… if MIL leads by 2+ after the 6th, 7th and 8th." It is still drawn inside the ★ elements only (`.mbsp.nolog`).
  - **A starter replaced adds nothing more** (`bbGone`, beside `goneFor` — the one better number). The game's starter (Real's SP mark; college: started 1) counts as out of the game once another pitcher of his side has thrown a pitch or got an out. In the tracker (`trackPick0`'s props and its part windows) and the Projections tab's live cells (`projLive`), his rest is then 0, as for a player subbed off in soccer: "out of the game — ends with 6", settled.
    - Before 1.67.0 a pulled starter's strikeouts Over 6.5 with 6 K showed 95% with "expected ~3.0 more" for the rest of the game.
    - Never a reliever (Real's box doesn't say who came in after whom), never a pitcher who followed an opener, never a batting market on a two-way player's pitching row, never another sport.
  - Guards: a reading of another game (or a copy) never takes the game on screen's `bbk` (`bbHere`). Every line is empty after the final, for another sport, or when nothing was kept. Every word goes through `esc()`, inside try/catch.

- Tests by version: `tests/v167h_unit.js` (63 checks; on 1.66.0 — `RP_FILE=<copy>` — 43 wrong, every check not marked "(guard)" or "as before"): `bbk` through `brief` (the leash, MIL's pen, the park, `bbKeepOf`'s weather words, run()'s save); the leash before the game and the tight leash; in play the pitch count, near / past his exit, replaced, someone else started; a batter's trips (the spot due up, a substitution in his spot, settled cards and guards); Bullpens tonight before and in play; the innings ledger (in the 4th, at the end of the 5th; Real's rows ahead of its score, the 1st, an in-game reading — none); the 9th (top, bottom, the 8th, an arm available with his days, `pushTile`; a lead of 5+, the 7th, a tie — none); the weather and the park (`gameTotHtml`; another game's reading — none); the stop point by innings (a total, the run line, a team total, the ★'s `.mbsp.nolog`; the bottom of the 8th and extra innings — none); `bbGone` in the tracker (replaced — settled; a reliever listed with no pitch, a pitcher after an opener, a batting market, another sport — not); the display block makes no request, no storage and no Claude call.

## 2. CLAUDE.md layout text

1.67.0 (h) (MLB and college baseball, made-up games — out of season):

- `BB_SPORTS`; `bbk` on a baseball reading, outside `pred` (`bbKeepOf`; `bbLkOf` / `bbLkKeep` — a likely starter's leash from PITCHING STAFF & PARK's `leashOf`; `bbPenOf` / `bbPenKeep` — a bullpen tonight; the park's runs; Real's weather words). Saved by run() with a baseball reading; display only.
- `bbRec` / `bbHere`: the newest reading of the game on screen that kept them; another game's reading only its own.
- `bbPitHtml`: a pitcher's prop card — his leash before the game; in play his pitches, IP, time through the order and the innings to his usual exit; pulled; someone else started. `bbLkFind` finds his leash by id, else `findBox`'s name rules.
- `bbPaHtml` / `bbPaOf` / `BB_PPO`: a batter's card in play — his spot, his trips, who bats before him, the trips to come from his side's outs left.
- Both card lines are drawn in `propRow` and `lbRowHtml`, never on a settled line.
- `bbPenHtml`: Bullpens tonight, on the Projections tab under `notProjHtml`.
- `bbInnHtml`: the Total tile in play (`ladTot`'s strip) — the innings against the pre-game reading's own I1…I9 / F5.
- `bbNinthHtml`: the Winner tile (`pushTile`) in the 8th and 9th with a lead of 1–4 — what the side behind needs, the leading side's late arms.
- `bbWxHtml`: the pre-game Total tile (`gameTotHtml`) — Real's weather words and the park's runs.
- The stop point by innings (`SP_CHECK`'s `mlb` / `ncaabb`, `SP_RUNS`; `spLeft`, `spGameAt`, `spGen` and `spTxt`'s baseball branches: the ends of the 6th, 7th and 8th, in runs).
- `bbGone`, beside `goneFor`: a baseball game's starter replaced — another of his side's pitchers has thrown — adds nothing more. It is read in `trackPick0`'s props and part windows and in `projLive`'s `gone`; never for a reliever, a batting market or another sport.

Hard rules: no change. No request, no storage of its own beyond the saved reading's `bbk`, no Claude call, no price, nothing to Edge, the review, the learners or the problem log; ★ stop points stay inside `.nolog`.

## 3. TEST HOOKS

None added: no string a browser test replaces was added or changed.
- `bbGone` sits beside `goneFor` on purpose. `tests/tracker_unit.js` lifts the block from `const normName = x =>` to "The picks a saved prediction shows" out of the script by its text, and `trackPick0` calls `bbGone` there. Its own reads (`BB_SPORTS`, `gameStarter`, `pitchedOut`) are not in that lift, so it returns null there inside its try/catch.
- `tests/v152_unit.js` checks that `${trackHtml(t, true, null, st)}${missHtml(t, true, cur.data, st)}` stay side by side in `propRow`. The baseball lines go after `missHtml`.

## 4. READINGS rows

None: no briefing section was added or changed. `bbk` keeps what PITCHING STAFF & PARK and WEATHER, VENUE & OFFICIALS already say.

## 5. IDEAS NOT BUILT

1. **Real's half-inning in the time left.** In regulation `fracLeft` takes half of the inning in play as played, unless ESPN's outs are known. "Top 5th" and "Bot 5th" leave each side a different share of the game, and "Mid" / "End" mean a half is over. Each side's rest by its own outs left (the home side doesn't bat in the bottom of the 9th when ahead) would move every baseball live price. That is a pricing change across `fracLeft`, `liveBase` and `xiLeft`, so it needs its own review.
2. **A run this half-inning, or this inning** (a window the tracker could price from the half-inning's outs, once 1 is in).
3. **His fastball fading tonight on the pitcher's card.** LEFT / RIGHT SPLITS already reads tonight's per-inning speed (`iv`) for the briefing. The card could say "fastball 95.1 → 93.2 since the 1st — tiring" between readings, if `iv` were kept or the plays re-read.
4. **A pitcher's outs and strikeouts as ladders on the Live board** (Over 4.5 / 5.5 / 6.5 K at their chance now, as the Total tile's lines), priced by the tracker with his leash's innings to come in place of the game's time left.
5. **The leash in the pitcher's live price itself.** The tracker spreads his strikeouts over the game's time left, not over the innings his usual exit leaves him: in the 5th at 61 pitches it expects ~3.9 more K over 4.5 innings, where his leash gives ~2.3 innings. Bounding his rest by `bbk.lk`'s exit would make that number better. It is a pricing change, so left for a review.
6. **Base-out run expectancy on the Total tile.** It would need the bases and outs now. Real's own data has neither in a form seen, and ESPN's scoreboard may move only the clock and the half-inning / outs (the hard rule).
