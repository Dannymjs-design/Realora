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
    - "61 pitches through 4.2 IP · 3rd time through the order (18 batters faced) · his usual exit ~93 (90–98) → about 7 more outs". The outs to come are worked out from tonight's pitches an inning, pulled toward his leash's own (two innings' worth) — the briefing's live STARTER LEASH rule. They are said in outs, at least one short of his exit: a decimal of an inning beside the IP's thirds read wrong (review).
    - "— near it" within 5 pitches; "past his usual exit (~93)" beyond it.
    - Replaced: "Out of the game: 80 pitches, 5.0 IP, 6 K — his numbers are final", on a line the tracker can't price (a line it prices is settled by it — `bbGone`).
    - The reading's starter not in Real's box once his side has pitched: "Not in Real's box tonight — T. Spot has pitched for his side".
  - **A batter's prop card in play** (`bbPaHtml`, `bbPaOf`): "Batting 3rd · 2 trips to the plate so far · 6 batters ahead of him · about 2 more trips (MIL: 14 outs left)".
    - The spot due up comes from the order gone round evenly; it is not said when the trips don't add up.
    - The side's outs left come from the other side's pitchers' innings in Real's box. Its plate appearances an out tonight are pulled toward MLB's ~38 in 27 outs, with 9 outs' worth of weight (`BB_PPO`).
    - A second batter with trips in his spot: "J. Lorimer has also hit in his spot tonight: one of them has left the game". Both are named and no trips are said: Real's box doesn't say who came in after whom.
    - The home side ahead with only the bottom of the 9th to bat: "… · TB bats in the 9th only if MIL draws level", no trips said (review).
    - Not shown before the game, in extra innings, for a pitching market, or once the line is settled.
  - **Bullpens tonight on the Projections tab** (`bbPenHtml`, under "who is on with no projection", not on the half-size view): each side's likely out / limited (with the days), the rested arms (ERA), and the pen's ERA whole and available — "— weaker than usual" when available runs 0.5+ higher. In play it adds "· in relief tonight: G. Mears 14 pitches" from Real's box, the starter told by Real's own mark (`bbStarter`; with none, not said). Nothing after the final (review).
  - **The innings against the pre-game reading on the Total tile in play** (`bbInnHtml`, in `ladTot`'s strip): "By inning: 1st 0 (1.1) · first 5: 3 through the 4th (the reading's 4.6 for the five)"; from the 6th "… · first 5: 5 (the reading's 4.6) · innings 6–7: 3 (the reading's 3.8 for the last four)".
    - It uses the pre-game reading's own rows only: the ones READING_SYSTEM asks a baseball reading for — `period_points` I1 (the 1st), F5 (the first five), L4 (innings 6–9). A reading that gives I2…I9 too has each listed and "— through the 4th: 3 runs, the pre-game reading had 3.8 by then (0.8 behind it)"; F5 and L4 are summed from them when it has none. An inning with no figure of the reading's is never listed. A first look in play is not the yardstick.
    - An inning counts once Real's row has both sides' runs. "End 5th" counts the 5th; "Mid 5th" and "Bot 5th" don't.
    - Nothing is said unless Real's rows hold every run so far: each side's rows (the inning in play's and extra innings' too) add up to the board's — rows older than the score or ahead of it say nothing (review).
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
    - None on a pitcher's own line (a pitching market on his row): the tracker spreads his rest over the game's innings, which his leash won't give him (review).
  - **A starter replaced adds nothing more** (`bbGone`, beside `goneFor` — the one better number). The game's starter (Real's own mark on tonight's row: SP in its detail or position, college's started 1 — `bbStarter`; with no mark nobody, never the first pitcher listed) counts as out of the game once another pitcher of his side has thrown a pitch or got an out. In the tracker (`trackPick0`'s props and its part windows) and the Projections tab's live cells (`projLive`), his rest is then 0, as for a player subbed off in soccer: "out of the game — ends with 6", settled.
    - Before 1.67.0 a pulled starter's strikeouts Over 6.5 with 6 K showed 95% with "expected ~3.0 more" for the rest of the game.
    - Never a reliever (Real's box doesn't say who came in after whom), never a pitcher who followed an opener, never a batting market on a two-way player's pitching row, never another sport.
  - Guards: a reading of another game (or a copy) never takes the game on screen's `bbk` (`bbHere`). Every line is empty after the final, for another sport, or when nothing was kept. Every word goes through `esc()`, inside try/catch.

- Tests by version: `tests/v167h_unit.js` (67 checks; on 1.66.0 — `RP_FILE=<copy>` — 47 wrong, every check not marked "(guard)" or "as before"): `bbk` through `brief` (the leash, MIL's pen, the park, `bbKeepOf`'s weather words, run()'s save); the leash before the game and the tight leash; in play the pitch count, near / past his exit, replaced, someone else started; a batter's trips (the spot due up, a substitution in his spot, settled cards and guards); Bullpens tonight before and in play; the innings ledger (in the 4th, at the end of the 5th; Real's rows ahead of its score, the 1st, an in-game reading — none); the 9th (top, bottom, the 8th, an arm available with his days, `pushTile`; a lead of 5+, the 7th, a tie — none); the weather and the park (`gameTotHtml`; another game's reading — none); the stop point by innings (a total, the run line, a team total, the ★'s `.mbsp.nolog`; the bottom of the 8th and extra innings — none); `bbGone` in the tracker (replaced — settled; a reliever listed with no pitch, a pitcher after an opener, a batting market, another sport — not); the display block makes no request, no storage and no Claude call. `tests/v167h_rev_unit.js` (30 checks; on the build before the review 21 wrong, every check not marked "(guard)"): the review's findings — the innings against I1 / F5 / L4 (the 5th, the 7th, one of the four, extra innings; every inning's row as before; L4 summed; no "through the 1st"); no stop point on a starter's line; the starter by Real's own mark only (`bbGone`, the tracker, "in relief tonight"); the way to his exit in outs; Real's rows older than the score; Bullpens tonight after the final; `slimOld` and `bbk`; the home side ahead in the 9th.

## 2. CLAUDE.md layout text

1.67.0 (h) (MLB and college baseball, made-up games — out of season):

- `BB_SPORTS`; `bbk` on a baseball reading, outside `pred` (`bbKeepOf`; `bbLkOf` / `bbLkKeep` — a likely starter's leash from PITCHING STAFF & PARK's `leashOf`; `bbPenOf` / `bbPenKeep` — a bullpen tonight; the park's runs; Real's weather words). Saved by run() with a baseball reading; display only.
- `bbRec` / `bbHere`: the newest reading of the game on screen that kept them; another game's reading only its own.
- `bbPitHtml`: a pitcher's prop card — his leash before the game; in play his pitches, IP, time through the order and the outs to his usual exit; pulled; someone else started. `bbLkFind` finds his leash by id, else `findBox`'s name rules.
- `bbPaHtml` / `bbPaOf` / `BB_PPO`: a batter's card in play — his spot, his trips, who bats before him, the trips to come from his side's outs left (the home side ahead with only the 9th's bottom to bat: none said — it bats only if the other side draws level).
- Both card lines are drawn in `propRow` and `lbRowHtml`, never on a settled line.
- `bbPenHtml`: Bullpens tonight, on the Projections tab under `notProjHtml`; nothing after the final.
- `bbInnHtml`: the Total tile in play (`ladTot`'s strip) — the innings against the pre-game reading's own I1 / F5 / L4 (and I2…I9 when a reading gives them); nothing while Real's rows don't add up to the board.
- `bbNinthHtml`: the Winner tile (`pushTile`) in the 8th and 9th with a lead of 1–4 — what the side behind needs, the leading side's late arms.
- `bbWxHtml`: the pre-game Total tile (`gameTotHtml`) — Real's weather words and the park's runs.
- The stop point by innings (`SP_CHECK`'s `mlb` / `ncaabb`, `SP_RUNS`; `spLeft`, `spGameAt`, `spGen` and `spTxt`'s baseball branches: the ends of the 6th, 7th and 8th, in runs; none on a pitcher's own line).
- `bbGone` / `bbStarter`, beside `goneFor`: a baseball game's starter (Real's own mark on tonight's row only) replaced — another of his side's pitchers has thrown — adds nothing more. It is read in `trackPick0`'s props and part windows and in `projLive`'s `gone`; never for a reliever, a batting market or another sport.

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

## (7) REVIEW

Nine findings; all CONFIRMED, all fixed. Each fix has a check in `tests/v167h_rev_unit.js` that fails on the build before the review (`RP_FILE=<that copy>`: 21 wrong of 30, every check not marked "(guard)"); h9 is fixed in `tests/v167h_unit.js` itself. The draft HISTORY block and layout text above are brought in line with the fixes.

- **h1 — the innings ledger compared rows a reading doesn't have** (CONFIRMED, important). Fixed, checks h1a–h1h. READING_SYSTEM asks a baseball reading for I1, F5 and L4 only, so from the 2nd on the line read Real's own line score back, and L4 was never compared. `bbInnHtml` now reads I1 against the 1st, F5 against the first five and L4 against innings 6–9:
  - "innings 6–7: 3 (the reading's 3.8 for the last four)", "the 6th: 1 (…)", and in extra innings "innings 6–9: 5 (the reading's 3.8)" — `upTo` now goes to the 9th;
  - I2…I9 when a reading gives them, with F5 and L4 summed from them when it has none;
  - an inning with no figure of the reading's is never listed;
  - no "through the 1st" after the 1st alone (the 1st says it).

  The group's fixture is now the schema's I1 / F5 / L4 (6a–6c2), and its old I1–I9 rows are a case of their own (6c3, 6c4).
- **h2 — the stop point named innings a starter won't pitch** (CONFIRMED, important). Fixed, checks h2a–h2c. `spGen` returns none for a baseball prop whose row is a pitcher's and whose market is a pitching one (`BB_PIT_MK`). The tracker spreads his rest over the game's innings, and a checkpoint's made-up box never has him pulled. Bounding the checkpoints by his leash would still price each one at the whole-game share, so none is the honest answer until his live price knows his leash (IDEAS item 5). The game's total and the run line keep theirs (h2b, guard).
- **h3 — `bbGone` took the first pitcher listed as the starter** (CONFIRMED, important). Fixed, checks h3a–h3g.
  - `bbStarter` reads only Real's own mark on tonight's row: SP in its detail or position, or college's `started` 1. It never uses `gameStarter`'s first-listed fallback or the roster card's SP.
  - `bbGone` calls the starter out of the game once any other pitcher of his side has thrown. With no mark nobody is called out, as before 1.67.
  - The same root sat in `bbPenHtml`'s "in relief tonight": it listed the pulled starter as in relief and left the reliever out. It now uses `bbStarter`, and says nothing with no mark (h3f).
  - `bbGone` no longer reads `gameStarter` / `pitchedOut`. `tests/tracker_unit.js`'s lift is unchanged: `bbStarter` sits beside it, and what is missing there is caught.
- **h4 — "about 0.2 more innings" beside the IP's thirds** (CONFIRMED, minor). Fixed, checks h4a, h4b. The way to his usual exit is said in outs, at least one while he is short of it: "→ about 7 more outs", "→ about 1 more out — near it". The group's 3a / 3b say the same.
- **h5 — Real's rows older than the score were taken as true** (CONFIRMED, minor). Fixed, checks h5a–h5c.
  - Each side's inning rows must add up to the board's, the inning in play's and extra innings' rows included. Otherwise nothing is said until the next read of the box, which comes at once after a score.
  - This replaces the "rows ahead of the score" guard and covers it.
  - It is the first test `rowsBehind` makes. `rowsBehind`'s other tests ask whether part n was over when the box was read, which this line doesn't need.
- **h6 — Bullpens tonight after the final** (CONFIRMED, minor). Fixed, checks h6a–h6c. `bbPenHtml` is empty for a reading whose game is over (`ended` / `graded`), and when the game on screen is that reading's and played out.
- **h7 — `bbk` kept for good** (CONFIRMED, minor). Fixed, check h7a. `slimOld` lets `bbk` go with `gen`, `sgp` and `biWas`. As with `biWas`, a reading that has none of `gen` / `sgp` isn't slimmed at all: that is `slimOld`'s rule, unchanged.
- **h8 — the home side ahead in the 9th given trips to come** (CONFIRMED, minor). Fixed, checks h8a–h8c. When the home side leads and all it has left is the bottom of the 9th (its outs made 24, or the 9th under way), the card says "… · TB bats in the 9th only if MIL draws level" with no trips. Level, or the side behind batting, is as before (h8b, h8c, guards). Earlier innings are left as they were: there the 27 outs are the expectation, and who leads by the 9th isn't known.
- **h9 — checks that didn't test what they said** (CONFIRMED, minor). Fixed in `tests/v167h_unit.js`:
  - 4e, 10a and 11b are marked "(guard)": they pass on 1.66.0.
  - 3d asserts through `propRow`, on his Runs Allowed card, a line the tracker can't price in this box (no runs column on his row), which is where the user sees "Out of the game: …". 3d2 checks his tracked Strikeouts card is settled by the tracker alone ("out of the game — ends with 6 → lost"), with no second line.
  - 11b reads `edgeSummary`, `learnBlock`, `gradeOne`, `gradeOne0` and `withRefs` whole, each found.
  - Now 67 checks; on 1.66.0, 47 wrong, every unmarked check among them. A few guards fail there too (1h, 10d), because the functions they call didn't exist yet.

Run: `node --check`; `tests/v167h_unit.js` 67 / 0 wrong; `tests/v167h_rev_unit.js` 30 / 0 wrong. The unit tests naming a changed function pass: tracker, v126_baseball, hitrate, live121, v128_lines, v134_review, v145, v147, v152, v16312, v1638, v1645_den, v165a, v165c, v165d, v165e, v166a, v166b, v167c, v167c_rev, v167f, v167j. `tests/v158_unit.js` has one wrong, "READINGS.html is what tools/readings_html.js builds from READINGS.md": the branch base already fails that check, and no file it reads was touched here. Browser: `cards.js`, `projlive.js`, `v158.js` each errors [] and 0 wrong.

