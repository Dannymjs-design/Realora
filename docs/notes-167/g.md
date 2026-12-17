# 1.67.0 (g) — Soccer: notes for the merge

Branch `feat/167g-soccer`, from 1.66.0 (`ca2f3c2`). Seven soccer features; display and the tracker only — no request of their own,
no Claude call, no setting, no stylesheet rule. Test: `tests/v167g_unit.js` (22 checks; 18 fail on 1.66.0, the 4 marked "(guard)" or
guarding behaviour pass on both).

## (1) docs/HISTORY.md block

- **1.67.0 (g) — Soccer: the halves, the three outcomes, the added time, the booked, the elevens and the comebacks by venue** (the
  workflow's soccer group: the docs' unbuilt items — "Goals in both halves - Yes" with the answer last, `scoreAt(0.5)` in the 1st half's
  stoppage time, COMEBACKS AWAY FROM HOME — and the watching agents' soccer ideas; every competition, 90 minutes, halves, added time.
  Display and the tracker only: no request, no Claude call, no setting, nothing new to Claude but one line in XG & COMEBACKS)
  - **A goal in each half, the answer last** (`bhLast`): "Goals in Both Halves - Yes", "Both Halves - No", "Goal in both halves (Yes)"
    — the answer after a dash, colon, comma, space or in brackets — are read as "Yes Goals in Both Halves" by 1.62.2's both-halves
    block in `trackPick0` (soccer only), so they are followed and settled as the plain Yes / No is. 1.66 left them unread.
  - **The 1st half's score, never from before the half was over** (`hscEarly`, `hscScorers`): checked first — in the 1st half's added
    time (47', 1-0) "1st Half Total Goals Over 0.5" is no longer settled lost (1.62.2 / 1.63.1 fixed it). What was still wrong: the
    halftime look goes at 45' (pastHalfway), not at Real's break, and saved the score at that moment as `halfScore`; once the 2nd half
    was on with Real's period rows not read (or behind the score), a goal in the 1st half's added time counted in the 2nd — "1st Half
    Over 0.5" lost, its Under and "2nd Half Over 0.5" won, "a goal in both halves" lost, at 0-1. Now a soccer reading made in period 1
    before Real's break (its `live.pnum` 1, its period not a break by `socBreak`'s names) holds no half score (`halfOf`), and
    readingSteps saves none for it; in the 2nd half, where Real's rows can't say, `scoreAt(0.5)` reads Real's scorers' minutes
    (`liveFr`'s `gm`, "45'+2" = 45.02 < 46) when each side's list holds exactly its goals now, before any reading's saved score. With
    neither, the half lines are left to the review (not followed) instead of settled wrong. A look read at Real's break keeps its score.
  - **The three outcomes in 90 minutes on the Winner tile** (`wn3Html`, `wn3Tile`; `wn3o` in predHtml0): in play, under the Winner tile,
    "90 min now: FUL 15% · draw 79% · TOT 6%" — winLive's own three (each side's 90-minute Moneyline from the tracker, the draw the
    rest), anchored as the tile's number is; whole points adding to 100, the likeliest at the tile's own rounding, a share under a point
    "<1%"; in the 2nd half "· halves 1-0 · 0-1 so far" (the 1st half from `scoreAt(0.5)`: rows, scorers' minutes, a reading's half — never
    a guess). Only where the tile's number is those three's own (the likeliest outcome or a coin flip): a Live card the tile shows in
    their place (double chance, draw no bet, a handicap — `WL0.k`) has its own anchored chance and gets no row beside it. Periods 1–2
    only (none in extra time or a shoot-out).
  - **Why the added time is what it is** (`saWhyTxt`, in `ladLeft`): beside 1.63.11's "about 4' added" on the Total / Spread tiles'
    head, "(this half: 2 goals, 5 sub stops, 1 card, 1 VAR check)" — `saCounts`' own counts for the half, each kind only when it has one;
    nothing when `socAddTxt` says nothing. `socAddTxt` itself is unchanged (v16311's "about N' added" checks hold).
  - **A booked player's badge on his soccer prop cards** (`bkdOf`, through `propMinsOf`'s badge): "booked 34'", "booked 45'+2" while he
    is on the pitch on a yellow — Real's box's yellow / red columns; the minute from the feed's card play that names him (`cardsHeard`
    now keeps the play's `primaryPlayerId` and whether it is a red / second yellow: `pid`, `y` on `feedCards`' entries), else "booked".
    None once he is off or sent off (`goneFor`, `ruledOut`), on a card market, with no yellow, or before the game. Never in the price.
  - **The elevens' good news** (`xokNews`, `xokHtml`, in `lnNote`): when a late-news check (`lnTick`, the games list's `mlTick` and its
    ask again of Real's box) finds an eleven posted since the reading, how many of the players the reading counted on to start for that
    side (lnDiff's rule: a prop line of his, or 45+ projected minutes; a name Real doesn't know counts in neither) are in it — kept with
    the news as counts only (`news.xi`: { side: [in, of] }) — said under the late news, or alone when there is nothing bad: "Elevens posted
    (checked 6:58 PM): LEE — all 9 of the reading's projected starters are in · LIV — 10 of the reading's 11 projected starters are in."
    Before the game only.
  - **COMEBACKS AWAY FROM HOME** (XG & COMEBACKS' "by venue" line, `cbVen` in `stateReadings`; a `FIX_BUILT` alias row): each side's
    minute-by-minute line is followed by "by venue (away tonight): away (5): went behind in 3 — scored again in 2 of 3 (67%), levelled in
    2, took a point or more in 2 · at home (5): …" — tonight's venue first, each venue with 2+ matches, from the same rows (nothing more
    read). The heading says "at home and away". The reviews' ask COMEBACKS AWAY FROM HOME (and AWAY COMEBACKS, COMEBACKS BY VENUE, HOME
    AND AWAY COMEBACKS) is now XG & COMEBACKS (`fixCover`; moved on every load by `fixBuilt`, no `FIX_BUILT_V` bump needed);
    `tests/fixbuilt_unit.js` moved it from its "nothing built covers it" list (that expectation was the gap). `READING_SYSTEM` unchanged
    (its byte-compare in v132_sgp_rules_unit holds): the section's own heading says what the line is for.
  - Checked and not changed: Real's half-time break by name — `socBreak` (`BREAK_NAME` / `BREAK_NOT`) already reads Real's
    "Halftime" / "HT" / "Half Time" and never a drinks break; whether Real names its break with another word on some competitions is
    still unconfirmed on a live match (none in play while this was built).
  - Tests: `tests/v167g_unit.js` (new); `tests/fixbuilt_unit.js` (COMEBACKS AWAY FROM HOME moved from NOT to ASKED).

## (2) CLAUDE.md layout text

1.67.0 (g) (soccer): `bhLast` (a goal in each half asked with its answer last — "Goals in Both Halves - Yes" — read as the answer first by
trackPick0's both-halves block), `hscEarly` / `hscScorers` (a soccer reading made in the 1st half before Real's break holds no half
score — `halfOf`, readingSteps' halfScore —; in the 2nd half `scoreAt(0.5)` reads Real's scorers' minutes — `liveFr`'s `gm`, "45'+2" a
1st-half goal — where Real's rows can't say, before a reading's saved one), `wn3Html` / `wn3Tile` / `wn3o` (the Winner tile in play:
"90 min now: FUL 15% · draw 79% · TOT 6% · halves 1-0 · 0-1 so far" — winLive's own anchored three, whole points to 100, "<1%"; none
beside a Live card's own chance — `WL0.k` — or past the 2nd half), `saWhyTxt` (the tiles' head: "about 4' added (this half: 2 goals, 5
sub stops)" — saCounts' kinds; `ladLeft`), `bkdOf` (a soccer prop card's "booked 34'" badge through propMinsOf — Real's box's yellow,
the minute from the feed's card play: `cardsHeard` keeps `pid` / `y` on feedCards' entries), `xokNews` / `xokHtml` (the late news's
"Elevens posted … LEE — all 9 of the reading's projected starters are in": `news.xi` counts only, lnTick / mlTick, said by lnNote before
the game), `cbVen` (XG & COMEBACKS' "by venue (away tonight): away (5): … · at home (5): …"; the FIX_BUILT alias COMEBACKS AWAY FROM
HOME). Display and the tracker only: no request, no Claude call, nothing to Claude but XG & COMEBACKS' venue line, nothing to the
review, the learners or Edge.

Hard rules: no change.

## (3) TEST HOOKS

None added. No test-replaced string was touched.

## (4) READINGS.md rows

Soccer table, XG & COMEBACKS (line 79) — replace the row's description with:

`| **NEW 1.25** XG & COMEBACKS (going behind and what followed — scored again, levelled, 2+ after; behind or ahead at 60'; **1.67: at home and away, tonight's venue first**; split by whether the side out-created the leader on xG; a side behind with 2x the leader's xG at 30–75' in the matches on file; live: tonight's xG gap) | ● | ● | ● | ● |  | ● |  |  | ● | ◉ |  |`

(the feeds columns unchanged — the venue line reads the same minute-by-minute rows). `READINGS.md` itself was left untouched in this
branch to keep the merge simple.

## (5) IDEAS NOT BUILT

1. xG flow by quarter-hour on the Total tile in play ("the last 15 min: FUL 0.6 xG – TOT 0.1"), from Real's feed's shot xG
   (pbpNowOf) — the same shape as 1.65.0 (d)'s "who's pushing now", for soccer.
2. Corners / shots-on-target pace against the reading's `team_stats` on their cards ("on pace for 11 corners — the reading said 9.8"),
   from the live team box.
3. Card windows by side ("TOT: 3 of the 4 cards") on the cards' own lines — `feedCards` now keeps the carded player, so a side is one
   lookup away.
4. The referee's card rate (DISCIPLINE's "tonight's referee") said on a Cards line before the game.
5. A man-down panel: after a red, the goals model's rate for each side before and after (soccerRest already cuts it) said on the
   Winner tile.
6. A penalty-taker flag on a scorer prop when PENALTIES & SET-PIECE TAKERS names him the side's taker.
7. A knockout / aggregate badge for two-legged ties (COMPETITION's stage words) on the Winner tile: "2nd leg — 1-0 on aggregate".
8. The league's added-time record on 📈 (`socadd` per competition: "Premier League: halves ran 1.3x what was said").
9. Pre-game goal timing by quarter-hour on the Projections tab from the reading's `gt` (planShares) — "a goal before 30': 54%".
10. Real's half-time break name: confirm on a live match whether any competition names it differently from "Halftime" / "HT".

## (7) REVIEW

Two findings, both CONFIRMED, both fixed. Each fix has its checks in `tests/v167g_rev_unit.js` (6 checks). Run against the integration
branch's copies before the fixes (its script and its `tests/v167g_unit.js`), 3 are wrong: every check not marked "(guard)".

- **g1 — a substitute with a prop line counted as a projected starter** (CONFIRMED). The rule was "a prop line of his, or 45+ projected
  minutes". So a substitute the reading gave 22 minutes and an anytime-scorer pick counted as a starter. On Real's bench he added to the
  count but never to who is in. The line then said "LEE — 11 of the reading's 13 projected starters are in", and lnDiff named him "not
  in the starting eleven".
  - Fixed with `lnStarter` (and `lnMinOf`), which lnDiff's bench items and `xokNews` both ask. His projected minutes decide where the
    projection gives them (45+). A prop line counts only where it gives none. The two lines now agree.
  - Fixed in `xokNews`: at most 11 counted a side, one player once. Those not in the eleven come first, so everyone lnDiff names "not in
    the starting eleven" is a miss in the count too. Then by projected minutes.
  - Checks: "g1a" (two 22-minute substitutes with props on the bench: [11,11], "all 11", no bench item — 1.67's build said [11,13]),
    "g1b" (12 at 85 minutes, one on the bench: [10,11] and his bench item — [11,12] before); guards for a projection with no minutes (a
    prop line still makes him a starter) and a 45+ starter on the bench (named and counted as before).
  - The bench items themselves came from lnDiff's older rule, which also counts toward lnHard and the automatic re-read. With minutes
    first, a substitute's prop line no longer sets one off.
- **g2 — check 3b never compared the tile with its row** (CONFIRMED). Its regex was anchored at the start, but the tile's text begins
  "Winner A draw 79% now …". So it never matched, and `!m` passed the check.
  - Fixed in `tests/v167g_unit.js`: `/(?:^|Winner )(?:A draw|FUL|TOT) (\d+)% now/`, and a match is required. No script change: the tile
    and its row agree today (79% and 79%).
  - Shown on a copy of the script with the likeliest outcome rounded one point down (the row "draw 78%" under "A draw 79% now"): the old
    3b passed it, the fixed 3b fails it.
  - Checks: "g2b" (3b's own regex, read from the test file, finds the tile's number in the tile's own words and never passes on no
    match); a guard that the tile and its row agree.
