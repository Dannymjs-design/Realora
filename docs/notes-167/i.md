# 1.67.0 (i) — Tennis

Branch `feat/167i-tennis`, from 1.66.0 (ca2f3c2). Script: one new block after `matchDist` (the tennis set maths), two small edits in
`tennisModel` / `moreReadings` (records kept for the panel), one line in `run()`'s save, one line in `predHtml0`'s tiles and one in its
`liveNow` chain. No new request, no Claude call, no setting, no CSS (the stylesheet is near look_unit's cap: the tile is styled in place).
Tennis is out of season: every fixture is made up in Real's tennis shapes (`/light`'s `additionalInfo.awayScoreInfo` / `homeScoreInfo` —
`setScores`, `gameScore`, `isServing`; `tn2:` summaries as `tennisSummary` writes them).

## 1. HISTORY block (for docs/HISTORY.md)

- **1.67.0 (i) — Tennis in the panel** (the user, Dec 17 2026: "have agents go through each sport and add features that benefit the user — aiming for at least 50 in total"). A tennis match has no clock and the tracker follows none of its lines (one-on-one sports aren't followed live): in play the panel said the sets, the games and the points (`tnLiveTxt`) and nothing of what they mean, and the script's own set maths (SETS & TOTAL GAMES MODEL, `tennisModel`) was the briefing's alone. Seven pieces, all display only — no chance, pick, grade, learner or review reads them; nothing of them goes to Claude, Edge or the problem log; no request (they read Real's `/light` as the live check already has it, and what the reading kept).
  - **The match situation in words** (`tnSitOf` / `tnSitTxt` / `tnBreakNet` / `tnPtOf` / `TN_NW`): a line under LIVE — "J. Away serving · J. Away a break up in set 2 · serving for the match · break point for C. Home"; "Tiebreak in set 1 · 6-4 J. Away · two set points for J. Away · C. Home serving"; a Next Gen deciding point ("deciding point — set point for J. Away"). Breaks are counted from who serves now (`isServing`): the serve alternates each game, so with n games of the set played every earlier game's server is known, and a side's games less the games it served is its net breaks (null with no server, in a tiebreak, or a count the serve can't give). The point score itself stays the LIVE line's (away first); the note names only what the point is (break / set / match point, how many). Test: v167i_unit.js §1.
  - **The game or tiebreak in play's chance** (`tnGameWin` / `tnPStar` / `tbWin`): "J. Away holds from here ~52%" at 30-40, "J. Away wins the tiebreak ~97%" at 6-2 — the reading's own hold rate turned into the point chance that gives it from 0-0 (bisection), then the game played out from Real's point score (deuce p²/(p²+q²), no-ad's deciding point p); a tiebreak from its points by `tbWin`. Test: §2, §6.
  - **The set maths now** (`tnmModel` / `tnmNow` / `tnmNow0` / `tnmRec` / `tnmImplied` / `tnLevel` / `tnmTileHtml` / `tnPc`): a "Match" tile on its own row of the headline — "Set maths: J. Away 83% now · to win the match · this set J. Away 60% · a deciding set 40% · before the match J. Away 62%". From the rates `tennisModel` worked out for the reading (`tnr` on the saved reading: holds and points on serve tonight, `thin` when few service games were read), through `setDist` / `matchOf` from the score now, the game in play split held / broken by its point score; a reading whose set maths had only the set records keeps that set chance (`tnr.ps`) and the match is worked out by sets; a reading that kept neither (made before 1.67) has its own winner chance carried through the score on an even level of points on serve (WTA's lower — Real's "wta_1000" level, the conference or the name), and says so. Test: §3.
  - **The games still to come** (`tnLeast`): "Games: 18 played, at least 1 more · the set maths ~4.5 more (22.5 in all, middle half 19–22) · a tiebreak in this set 34%". The fewest is the set in play won the quicker way by either side plus the fewest sets still needed at love (sets to 6, the Next Gen's to 4) — a set up and 2-5 down in the 2nd is 5 more, not 1. Test: §4.
  - **The run of games** (`tnRunMem` / `tnRunSee` / `tnRunTxt`): "C. Home has won the last 4 games" (or "… seen here" when the run reaches back to the first sighting or a gap), else "J. Away 5-1 in the last 6 games". Tab memory only (4 matches, 60 games each): each sighting of the match's games against the last — one more game is its winner, more than one at once a gap (the tab away), fewer Real's correction (the run starts again). Test: §5.
  - **The load and the meetings before the match** (`tnxMake` / `tnxFresh` / `tnxLoadTxt` / `tnPreHtml`): the Match tile before the start — "Set maths: J. Away 62% · ~25.6 games (middle half 20–31) · a tiebreak 48% · a deciding set 49% · J. Away: 3 matches, 8 sets in 4 days (4 matches, 11 sets in 7), last match 22 h before this one · C. Home: … → fresher: C. Home (5h15 less on court in 4 days) · met on Real: J. Away 2-1 (sets 4-3)". MATCH SET-UP's own numbers kept as `tnx` on the saved reading (numbers only: hours, matches, sets, set minutes; the meetings' wins and sets), the fresher by MATCH SET-UP's own rule (30+ minutes less set time when both are fully timed, else 2+ fewer sets, else 12+ hours more rest). Test: §7.
  - **The match in numbers at the final** (`tnResSum` / `tnResMem` / `tnResHtml` / `tnTileHtml`): "J. Away 6-4 6-7(5) 7-6(3) · 36 games, 2 tiebreaks · held: J. Away 14/16, C. Home 12/15 · breaks 3-2 · aces 12-5 · double faults 2-4 (J. Away first) · the set maths before the match: J. Away 62% ✓, ~25.6 games". The sets the winner's way with a tiebreak loser's points; holds and breaks only where every game's points were read (`tnPWhole`), aces and double faults only where every game was listed (`tnWhole`) — never counts from Real's sample of notable games; from the review's own `tn2:{id}` summary, looked up at most once a minute. Test: §8, §9.

## 2. CLAUDE.md — layout-list text (append after 1.66.0 (d))

1.67.0 (i) (tennis in the panel, display only — no request, no Claude call, nothing to Claude, Edge, the review, the learners or the problem log): `tnSitOf` / `tnSitTxt` / `tnBreakNet` / `tnPtOf` (the match situation under LIVE: who serves, on serve or N breaks up — from who serves now, the serve alternating —, serving for / to stay in the set or the match, break / set / match point, a tiebreak's points; the point score itself stays tnLiveTxt's, away first), `tnGameWin` / `tnPStar` (the game in play's hold from its point score, on the reading's own hold rate; `tbWin` for a tiebreak in play), `tnmModel` / `tnmNow` / `tnmRec` / `tnmImplied` / `tnLevel` / `tnmTileHtml` (the "Match" tile in play: the set maths now from the score — `tnr` on a tennis reading: tennisModel's holds and points on serve, or the set records' `ps`; a reading with neither carries its own winner chance on an even level, WTA's lower), `tnLeast` (the fewest games still to come, beside the set maths' expectation), `tnRunMem` / `tnRunSee` / `tnRunTxt` (the run of games this tab saw — tab memory only), `tnxMake` / `tnxFresh` / `tnPreHtml` (the Match tile before the start: the set maths as kept, MATCH SET-UP's load and meetings kept as `tnx` — numbers only —, the fresher by its own rule), `tnResSum` / `tnResHtml` (the Match tile at the final: the sets with a tiebreak loser's points, holds and breaks only by `tnPWhole`, aces and double faults only by `tnWhole`, from the review's `tn2:`; the set maths' call ✓ / ✗), `tnTileHtml` / `tnHeadHtml` (predHtml0's tile and liveNow's line). No hard-rule change.

## 3. TEST HOOKS

None added. No string a browser test replaces was moved or changed.

## 4. READINGS rows

None: no new briefing section (the readings are unchanged; `tennisModel` and MATCH SET-UP only keep the numbers they already worked out — `d.tnr`, `d.tnx`). If READINGS.md lists what tennis's readings feed, SETS & TOTAL GAMES MODEL and MATCH SET-UP can add "the panel's Match tile (1.67.0 i)".

## 5. IDEAS NOT BUILT

- Tennis same-game combos (set winner + total games) priced by the set maths' own distribution — needs `sgpSim` for a one-on-one sport.
- The Total and Spread tiles in games for tennis (a chance for the games line and the games handicap now, from `matchDist`'s scores) — would move the tiles' maths for one sport; left for its own review.
- An in-play serve card from tonight's feed sample (first serves in, points won on second serve) — Real's main feed lists only notable games, so it would be a sample; said as such it could still help.
- Breaks counted across the whole match from this tab's sightings (the set's net is exact from the serve; earlier sets' are not).
- The situation words in an in-game reading's "made at" line (`tnAtTxt`) — would need the server kept on `live.tn`.
- A desktop alert (⚙ "Desktop alerts") on a set or match point for a ★ line on the match.

## (7) REVIEW

Branch `fix/167i-rev`, from the integration branch (`claude/funny-ritchie-lbf57v`). Every finding was CONFIRMED and every one is fixed; each
has its check in `tests/v167i_rev_unit.js` (24 checks: 16 fail on the integration branch's script — `RP_FILE=<that copy>` —, the 8 marked
"(guard)" or i8 pass on both). Display only, as before: no request, no Claude call, nothing new kept, nothing to Claude, Edge, the review,
the learners or the problem log. Names added: `tnTbTo` / `TN_SLAM`, `tnSetImplied` / `tnSiMemo`, `tnEvenAt` / `tnEvenSolve`, `tnFromAt`,
`TN_PAUSE`; `tbWin` takes a fourth `to` (7 unless told — every older caller unchanged); `tnmModel`'s `o.noRead`; `tnmNow`'s `at` / `tbUnk`;
`tnPreHtml`'s `lab`, `tnmTileHtml`'s `stop`.

- **i1 (important, CONFIRMED) — an in-game reading's own chance counted its score twice.** With no rates kept, `tnmModel`'s 'read' fallback
  solved the point edge from 0-0 and `tnmNow0` then carried it through the score — for an in-game reading (whose chance already holds the
  score it was made at) that is the score twice: made at 1-0 in sets, 0-0 in set 2, saying 80%, the tile read 92% at that same score.
  Fixed: `tnmImplied` takes `from` — the reading's own moment from `live.tn` (`tnFromAt`: its set rows and the set in play's games, no
  server: `tnAtOf` keeps none) — and solves the edge so `matchDist` from there gives the reading's chance; an in-game reading that kept no
  moment carries nothing (null — no number made from 0-0). The tile names the moment: "the reading's 80% for J. Away (made at 1-0 in sets,
  0-0 in set 2) carried through the score". Checks 1–4 (5 a guard: a pre-game reading still 64% from 0-0). Left: the point score at the
  reading's moment isn't used (it needs the server, which `live.tn` doesn't keep — a small bias, one game at most).
- **i2 (important, CONFIRMED) — every tiebreak was first to 7.** At all four Slams 6-6 in the deciding set is a tiebreak to 10 (the men's best
  of five, the women's best of three): the situation line called match points from 6, and the head's chance was a walk to 7 (89% at 6-4
  where a walk to 10 gives 78%). Fixed: `tnTbTo` — 10 in a deciding set at a Slam by Real's level or name (`TN_SLAM`: grand slam, Australian
  Open, Roland Garros / French Open, Wimbledon, US Open) or in a best of five outside the Next Gen (only the Slams play one); 7 in any other
  set or event; null in a deciding set whose event Real names neither way (no level, no name). `tnSitOf` names a set / match point one
  point from that length (none when null), `tnSitTxt` says "tiebreak to 10 in set 5", `tnmNow0` walks the tiebreak in play to it
  (`tbWin`'s `to`) and prices the deciding set's tiebreak at it before it starts (`ptbNow`); with the length not told the head says no
  tiebreak chance and the tile says "the tiebreak taken as first to 7 (Real names no event: a Slam's deciding one is to 10)". Checks 6, 8–11
  (7 and 12 guards: 9-4 is five match points; a Masters' decider and a Slam's 1st-set tiebreak stay to 7). `tennisModel` / SETS & TOTAL
  GAMES MODEL (the briefing's own maths) are left as they were — a review of the reading, not of the panel.
- **i3 (important, CONFIRMED) — the set records' chance ignored the set in play.** With only `tnr.ps` kept, the match went by sets won alone:
  5-0 and 0-5 in the 3rd both read 55% "now". Fixed: `tnSetImplied` puts the set chance on the even level `tnmImplied` uses (`tnEvenAt` /
  `tnEvenSolve`: the point edge whose set from 0-0, who serves first averaged, is won with ps), so `tnmNow0` carries the set in play from its
  games, Real's server and the point score as for kept rates, every later set still at ps; "before the match" is the old `matchOf` by sets.
  The set records give no holds, tiebreak or games, so `hold`, `tbA`, `tbSet` and `mean` stay null for them (the head says none of them).
  The tile: "— from the set records (this set from its games, on an even level)". Check 13 (14 a guard: 1-1, 0-0 in the 3rd still 55%).
- **i4 (minor, CONFIRMED) — "a deciding set 99%" while the deciding set was played.** The 'sets' branch returned no `in3`; it now goes the
  rates' way and returns it. Check 15.
- **i5 (minor, CONFIRMED) — a suspended match drew the call before the match as if now.** Real's "suspended" is ENDED's and never playedOut's,
  so `tnTileHtml` fell through to `tnPreHtml` at 6-3 2-1 with no word of it. Fixed: a match begun (`tnState`: a game or a set played) and not
  in play — with a pause status (`TN_PAUSE`: suspended, a delay, an interruption, rain) draws the set maths now, "now · play suspended"; any
  other stop (cancelled, abandoned…) draws the call before the match labelled "before the match". Checks 16–17 (18 a guard: no label before
  the start). Not confirmed on Real's data that it sends "suspended" for a rain delay — the script's own ENDED / playedOut expect the word.
- **i6 (minor, CONFIRMED) — the tiles before the match and at the final solved a number they threw away.** For a reading with no rates,
  `tnmModel`'s 'read' branch ran `tnmImplied`'s 22-step bisection (22 × `matchDist`, ~40 ms) on the draw path, and both tiles used only
  'rates' or 'sets'. Fixed: `tnmModel(rec, g, { noRead: true })` from `tnPreHtml` and `tnResHtml`; only `tnmNow0` solves. Checks 19–20
  (`tnImMemo` stays empty; 21 a guard: in play the same reading is solved once).
- **i7 (minor, CONFIRMED) — the fresher on rounded hours.** `tnxMake` kept `Math.round(hrs)` and `tnxFresh` applied the 12-hour rule to that,
  where MATCH SET-UP applies it to its own hours: 10.4 and 22.3 (11.9 apart) named "C. Home (12 h more rest)" on the tile, nobody in the
  briefing. Fixed: the hours kept to a hundredth (`Math.round(hrs × 100) / 100`, numbers only as before), the rule on them, rounded only to
  say it ("14 h more rest", "last match 22 h before this one" — as MATCH SET-UP says them). Check 22 (23 a guard). v167i_unit.js's tnxMake
  check now expects 22.4.
- **i8 (minor, CONFIRMED) — a test that didn't test its guard.** v167i_unit.js's "(guard) a summary from a sample says no counts" had no `tn2:`
  summary for its game, so `tnResHtml`'s `tnPWhole` / `tnWhole` guards were never reached (the reviewer took both out: every check passed).
  The script was right. Fixed in the tests: check 24 stores a summary of 4 of 28 games (no `pg`, with S and P counts) and finds no "held",
  "breaks", "aces" or "double faults" — it passes on both scripts and fails with the two guards taken out (shown on a copy: "held: J. Away
  1/2 … aces 2-1"); v167i_unit.js's check is renamed for what it is (no summary kept: no counts).

Run: `node --check real-predictor.user.js`; `tests/v167i_unit.js` (32, 0 wrong), `tests/v167i_rev_unit.js` (24, 0 wrong),
`tests/v126_tennis_unit.js` (47 — `tbWin` / `setDist` / `matchDist`), `tests/v1633_unit.js` (69 — the format, `tnState`),
`tests/tennis_unit.js` (15), `tests/tables_unit.js`, `tests/readings_unit.js`, and the browser test `tests/tennis.js` (14 checks, 0 wrong,
errors []).

CLAUDE.md layout-list text to add to 1.67.0 (i)'s: "(review) `tnTbTo` / `TN_SLAM` (a Slam's deciding-set tiebreak to 10 — `tbWin`'s `to`;
its event not told: no set or match point named), `tnFromAt` (an in-game reading's own moment: its chance carried from there),
`tnSetImplied` (the set records' set chance on an even level, so the set in play moves with its games), `TN_PAUSE` (a suspended match: the
set maths now, "play suspended"), `tnmModel`'s `noRead`."
