# RECON — games rebuilt from Real's own feeds (tools/replay/recon.js)

`const { statesOf } = require('tools/replay/recon.js'); const R = statesOf(sport, id, { step: 60 })` (cached as
`WORK/bf/states/<sport>/<id>.json.gz`, keyed by `RECON_V` and the step; `{ force: true }` rebuilds, `{ noCache: true }` doesn't write).
CLI: `WORK=… node tools/replay/recon.js <sport|all> [id|all] [--step=60] [--force] [--scaled]`; `WORK=… node tools/replay/recon.js fit` prints the factors (TUNE only) — prints the per-sport parse table and the end-of-game box check.
`require('./recon').fromFiles(sport, id, feedObj, statsObj)` rebuilds from answers you hold (used by `check_recon.js`).

Only Real's own answers already on disk are read (`WORK/bf/games/<sport>/<id>.feed.json.gz` — the game's whole feed — and
`<id>.stats.json.gz` — its final `/stats`). No request to anyone (no ESPN / NHL API was needed). Odds fields of the game object
(`overUnder`, `pointSpread`, moneylines…) are never copied: the state's `g` takes only `STATIC_G` (id, sport, season, seasonType,
dateTime, day, team ids / keys, conference, isMatchSport, onFieldAmount, channel, week) plus the live fields below.

## What a game gives
`R.ok` false → `R.reason` (and `R.detail`): the game is excluded and counted — never a crash (the CLI catches anything thrown as
`CRASH …`; none has happened). `R.ok` true →
- `R.states[]` — one state at each period's start, at every `step` seconds of game clock inside each period (soccer: to the half's
  last play, added time included), and right after every score change (the grid moment at the same clock comes first). Each state:
  - `e` game seconds elapsed (soccer: minute × 60, a half's added minute "45+3" = (45+3) × 60; the 2nd half starts at 45 × 60),
    `f` share of REGULATION played (0…1; overtime = 1; soccer the 90 minutes), `kind` 'start' | 'grid' | 'score', `sc` [away, home];
  - `at` real time (ms): from the plays' `realCreatedAt` when they span the game plausibly (`atSrc: 'plays'`), else a stand-in
    (`atSrc: 'scaled'`: game clock × 2.2 + 3 min a period break, soccer 1:1 + 15 min half-time). Monotone.
  - `g` — Real's live game object as the panel reads it: `status 'inprogress'`, `isClosed false`, `period`, `periodName` in Real's
    words ('1st'…'4th', 'OT', '2OT'; men's college '1st' / '2nd'; NHL '1st'…'3rd', 'OT'; soccer 'H1' / 'H2'),
    `timeRemainingMinutes` / `timeRemainingSeconds` (counting DOWN; soccer counting UP — minutes the minute, in added time minutes
    45 / 90 and seconds the added minute, as Real sends it and `socMinute` reads it), `clockDecimal: null`, `awayTeamScore` /
    `homeTeamScore`, `context: null`; football `possessionTeamId` + `additionalInfo { down, distanceToGo, yardsToEndzone, yardline,
    yardlineTerritory, possessionTeamId }` (the last snap seen in this period, at most 10 game minutes old; else null);
    soccer `scorers { goals: { home, away: [{ playerId, name, minutes: ["23'"] }] }, redCards: { home, away }, shootoutDisplay: null }`.
  - `tb` — two team box rows in Real's shape `{ teamId, sport, statValues: [{ type, label, displayLabel, value, displayValue,
    headToHeadValue, … }] }` (soccer rows also carry `subMinutes { playerId: { subOffMinute | subOnMinute } }` from the plays).
  - `per` — period rows in `gameBoxScore.periods`' shape `{ sequence, label, awayTeamScore, homeTeamScore }`, labels from Real's final,
    rows not started yet `null` (as Real sends them live).
  - `x` — extras (not Real's fields, for the runner and for models): NHL `sk` [away, home] skaters on, `pp` { side 'a'|'h', n '54'|'53'|'43',
    secs left } or null, `pens` penalties running; soccer `reds` [a, h], `redMin` [['a', "61'"]…]; football `ball` { poss 'a'|'h',
    down, togo, yte, drive, since (game seconds since that snap) }; basketball `poss` [a, h] possessions estimate
    (FGA-ish: made FG + turnovers + 0.44 × FTA… running), `run` { side, pts [a, h] } the current scoring run.
- `R.final` { a, h, reg { a, h } (regulation: soccer's 90 minutes, NHL's before a shoot-out), so 'shootout' | null }, `R.static`
  (the game's static fields), `R.ver` { plays, stale, offPath, dup, orderBy 'clock'|'sequence', strict }, `R.labels`
  (see STRICT below), `R.clock` (college football's clock source), `R.xgParts` (soccer: per side [Real's per-shot sum, proxy sum]).

## How the plays are put in order and verified
1. Duplicates (one event listed twice: the same `nhlEventId` / `nbaGameEventId` / `dedupeKey` / `eventId` and type) — the newest copy kept.
2. Order: by period, then game clock, then Real's `sequence`; or by `sequence` first (a play's clock written behind an earlier one's is
   lifted to it) — whichever leaves fewer scoring plays behind the score. Soccer always by clock (its `sequence` isn't the game's order).
3. The score path: each play carries the score after it, but Real writes some scores at another moment (a block or a miss stamped with
   a later score, a two-point try or a free-throw trip written with the score before it, a VAR-overturned goal). The path is the longest
   run of plays whose scores never go down (both sides at once) — over the scoring plays first, else over every play with a score; a play
   off the path is stale and carries the path's score. **Fail** if more than max(3, 5 %) of the scoring plays are off the path
   ("order: scores off a rising path"), if the path doesn't end on Real's final ("Real: plays end X, final Y (feed truncated)" — an
   NHL tie one short of a ±1 final is the shoot-out), or if Real's period rows don't match the plays' periods ("periods: …").
4. Scores never go down along the states (by construction of 3); the last state's score is the final (regulation for soccer / an NHL
   shoot-out); each period's rebuilt points equal Real's period rows. A failing game is excluded with its reason.

## STRICT (the default since RECON v11) — nothing in a live state comes from the game's own final box
A count comes only from the plays at or before the moment. Where Real's box counts a label its own way, ONE global factor per sport and
label multiplies the running count (rounded) — fitted once on TUNE games only (`WORK=… node tools/replay/recon.js fit`: the median over TUNE sides of
final box ÷ plays at the end), written into recon.js as `FACT_FITTED` with its n. Never a per-game factor. A field the plays cannot give
is ABSENT from `tb` (not pro-rated, not the final). `R.mode` 'strict', `R.absent` (the labels left out), `R.fact` (the factors used),
`R.labels` { label: [[rebuilt at the end after the factor, Real's final] away, home] }, `R.labels_raw` (before the factor). A strict cache
is rebuilt when RECON_V or its factors change (`R.fk`).

The old behaviour (per-game factors so a label ends on Real's final, proxies = final × share played) is kept for diagnostics only:
`statesOf(sport, id, { scaled: true })` / `WORK=… node tools/replay/recon.js … --scaled` / `WORK=… node tools/replay/run2.js … --scaled` (cached apart, `.scaled.json.gz`;
`{ raw: true }` = the plays' counts with no factor at all).

The factors (TUNE, n = team sides; 1 = Real's box and the plays agree on the median side):

| sport | label → factor (n) |
|---|---|
| nba | to 0.933 (558) · stl 1 · blk 1 · oreb 1.091 (558) |
| ncaam | to 1 · stl 1 · blk 1 · oreb 1.364 (369) |
| ncaaw | to 1 · stl 1 · blk 1 · oreb 1.333 (385) |
| nhl | sog 1 · hits 1 · blks 0.929 (734) · tka 1 · gva 1 · pim 1 |
| nfl | yds 1.068 · ruyds 1.043 · pyds 1.005 · pty 1.333 · ptyyds 1.429 · sack 1 · int 1 · to 1 (148–294) |
| ncaaf | yds 1 · ruyds 0.93 · pyds 1.039 · pty 1.333 · ptyyds 1.437 · sack 1 · int 1 · to 1 (157–360) |
| soccer | chance 1 · ast 1 · sot **1** (fitted 0.727 on the final box, n 803 — overridden: Real's LIVE box counts shots on target as the plays do, 95 of 102 snapshot moments of TUNE's two recorded games exact with 1, 2 of 102 with 0.727; the final box is post-processed. A live state mirrors the live box) |

Soccer xG: Real's own per-shot xG (`additionalInfo.expectedValues` / `expectedStats` 'xG') summed as it comes; a shot with none by the
distance proxy × `XG_PROXY_K` = 0.01 (least squares on 346 TUNE sides with such shots — i.e. Real's final xG is, in effect, its per-shot
sum; the proxy adds almost nothing). Honesty (strict end-of-game sum vs Real's final xG, TUNE, 816 sides): median |diff| 0.05, mean 0.13
— by league: MLS 0.02 (n 156), EFL 0.12 (134), Liga MX 0.11 (88), EPL 0.02 (70), LaLiga 0.00 (66), Serie A 0.03 (64), Ligue 1 0.08 (58),
UCL 0.02 (56), Bundesliga 0.02 (52), UEL 0.09 (50), UNL 0.04 (22). Against Real's live box (self-check 2, TUNE's two games): 80 / 102 exact.

What the baseline script's live pricing reads from the team box: soccer `xG` and `red` only (liveBase; mdlSoccer's display) — both
plays-built in strict mode. No ABSENT field is read by the baseline's pricing (the others are display: pushSee's shots, the tiles' rows).

## Field by field (strict)
"exact": counted from the plays, equal to Real's final box at the end in nearly every game. "factor": the plays' count × the global
factor above. "ABSENT": not in `tb` (the plays don't carry it). "not rebuildable": absent from the state.

| sport | field | how |
|---|---|---|
| all | score, period, periodName, clock | exact (plays' scores along the path; the clock of the moment) |
| all | period rows | exact (each period's points from the path; future rows null) |
| basketball | fg, 3fg, fts (made/attempted) | exact-ish: from FieldGoalMade/Missed (three by label "three"/"bomb"/distance ≥ 22 ft; "two", "layup", "dunk"… not), FreeThrows "m/a", an and-1's extra point as a made FT of 1. End vs final: nba fg 92 %, 3fg 96 %, fts 98 % exact; the rest within a shot or two |
| basketball | to, stl, blk | factor |
| basketball | oreb | factor, from plays whose `additionalInfo.isOffensiveBoard` is true (the play's teamId) — REQUEST basketball 1 |
| basketball | reb, dreb, ast, pot, pip, fbp, scp, pf | ABSENT (no rebound / assist / foul plays in Real's feed) |
| basketball | possessionTeamId, bonus, timeouts, largestLead, leadChanges, isClutchTime | not rebuilt (null) — `x.poss` / `x.run` instead |
| NHL | sog, hits, blks, tka, gva, pim | factor (fights carry no penaltyMinutes) |
| NHL | fo% | from the plays: faceoffs won by the play's teamId / all (median |end − final| 0.3 points, mean 0.55, p90 1.4 — kept) |
| NHL | ppo, pp% | rebuilt from the penalty box model below (86 % / 92 % of rows exact) |
| NHL | manpower / power play (`x.sk`, `x.pp`) | rebuilt: each Penalty play's minutes (`additionalInfo.penaltyMinutes`; 2 a minor, 4 a double minor (a power-play goal ends its first half), 5 a major or a major + game misconduct (never ended by a goal); a plain misconduct / game misconduct takes no skater off), offsetting penalties of one length at the same second cancel, a power-play goal ends the side's minor that ends first, two of a side serve at once (5-on-3) and a third waits for the first to end; ppo counted when an advantage starts. Real's live notice ("5 on 4, 1:42 remaining", `context` "NYR PP") is NOT a feed field: the runner feeds the panel this rebuilt manpower through the panel's own `nhlSee` (see README) |
| NHL | empty net | NOT rebuildable — a goalie pull is no play in Real's feed. Never fed |
| NHL | shoot-out | plays of period 5 / Shootout* types are left out of the states; the final's +1 is `final.so` |
| soccer | goal, scorers, red cards (+ minute), yellow, ast | exact (goals by the side the SCORE moved — an own goal is the other side's; a VAR-overturned goal is off the path and not counted; cards by tag 9220 red / 9230 yellow) |
| soccer | xG | Real's per-shot xG as it comes (+ 0.01 × proxy), see above |
| soccer | sot, chance (shots) | from Goal / ShotOnGoal / ShotOffTarget plays, factor 1 |
| soccer | subMinutes | `{ pb: true }`: from the Substitution plays — the one on the pitch then goes off, whichever the play names first — at the play's own clock in the box's words ("46'", "90+1'"). The version-11 states read the play's first player as the one going off, and Real names the one coming ON first in ~91 % of TUNE's plays (3,471 of 3,806 against the final boxes), with a `detail` that can say "End of H2": there on and off are mostly the wrong way round — not to be read for who is on (left as they were: every result priced on them stands) |
| soccer | pos, pass, tkl, cor, xA | ABSENT |
| soccer | lineup / bench / formation, added-time board `context` "+N" | not rebuilt |
| football | possession, down, distance, yard line, drive (`g.additionalInfo`, `x.ball`) | exact from the last snap's `additionalInfo` (≤ 10 game minutes back; null after a kickoff / score / punt until the next snap) — the runner prices each moment as the game on screen (csNow) |
| football | yds, ruyds, pyds, pty, ptyyds, sack, int, to | factor |
| football | ruavg, pavg | from the rebuilt yards / attempts |
| football | top, fd, 3d%, rz%, td (defensive), tfl, pd, qbh, ff, fr | ABSENT |
| football | sfty | exact |
| college football | the clock | Real's college feeds leave timeRemainingMinutes/Seconds 0; the clock is read from `display.clock.time` ("m:ss"); a feed with no clock on most plays (128 of 262) is placed by Real's own timestamps (`realCreatedAt`) between the period's first and last play; a few clockless plays among clocked ones are interpolated (`R.clock`: 'real' / 'timestamps' / 'some interpolated') |
| college football | overtime | untimed: an OT period's plays all sit at its start |

## The end-of-game check and today's parse table
`WORK=… node tools/replay/recon.js all` (the downloads were still arriving — "missing: no feed file" = not downloaded yet, re-run for the final table;
these counts are of the run named in README.md):

see README.md § "Parse table".

## Self-check 2 (rebuilt vs what Real showed live)
`WORK=… node tools/replay/check_recon.js` — see README.md.

## Players' lines — `{ pb: true }` (RECON v12, `pline.js`, 1.70.13)
`statesOf(sport, id, { step: 60, pb: true })` (CLI `--pb`, `--jobs=N`) → the strict states above, unchanged, each also with `pb`: player rows in
the shape of Real's `/stats` → `playerBoxScores` as far as the script reads them ({ playerId, teamId, position, started, statValues [{ type,
label, value }], player { id, teamId, firstName, lastName, displayName, jersey } }, `src: 'plays'`). `R.pbEnd` the lines after the last play (for the
check only). Cached under `states12`, keyed by every constant of the rebuild (`R.pbk`); the version-11 cache is neither read nor written.

**Where a number comes from.** Each play's `metadata[playerId]` is that player's running line then, in Real's stat-type ids. A snapshot can be
partial (a Block carries `reb` only), so the newest value of EACH KEY up to the moment is his line — never the newest snapshot whole. Ids kept
(measured against Real's final boxes, 30 finals a sport; an id not measured, or under ~90 %, is left out — never guessed):

| family | running line | from the plays themselves | ABSENT |
|---|---|---|---|
| basketball (NBA, WNBA, both colleges) | pts, ast, reb, stl, blk, to, pf, fg, 3fg | fts: made = pts − 2·FGM − 3PM, tried = the trips' "m/a" and an and-1's own | min, +/-, oreb, dreb, onCourtAt |
| NHL | pts, goal, ast, pim, sog, hits, blks, gva, tka, fo (won), sv/s | fo (taken): the Faceoff plays' two players; a goal counted on the goalie until his next save brings it to his line | toi, pp toi, sh toi, +/- |
| football | c/att, pyds, ptd, int, car, ruyds, sack, fl · yds, td, rec, reyds, tgt (NFL) · solo, sack, int, ff, fr · fg%, punt | rutd, retd: the Touchdown plays; a college quarterback's ruyds less the yards of his sacks (Real's college box counts them) | snaps, lng, averages, tackle assists, tfl, qbh, pd, xp |
| soccer | goal, ast, chance, sot, save | yellow, red; min from the eleven and the Substitution plays | xG, pass, tkl, cc, touch, duel, ga |

The final box gives **identity only**: ids, side, position, names, jersey, and what is known at the start — the NBA's / WNBA's `started`, soccer's
line-up (or, with none in the box, the players not on its bench list). Never a number, a minute, `didNotPlay` or an injury word. A player is in the
rows from his first appearance; a flagged starter from the start.
**No minutes in basketball and the NHL**: a finished feed has no substitution or shift — only a recording has them (`rec.js`).
**Soccer's minutes** are what the line-ups and `subMinutes` say. Real's own live rows give minutes in some competitions only (the EFL's); in the
Bundesliga, the Premier League and LaLiga every live row says `minutes: 1` with no `min` until after the final.
`R.squad` (soccer): each side's line-up and bench as known at kick-off (no `subOnMinute`), for a runner that wants the script's `squadOf` to
read them — in no team row by itself.

**Against Real's final box at the end** (`check_pline.js end --set=all --n=9999`: every rebuilt game — 398 NBA, 233 WNBA, 264 / 273 college, 523 NHL, 209 NFL,
260 college football, 579 soccer; share of player lines exact):

| | |
|---|---|
| NBA | pts 99.8 · reb 99.5 · ast 99.9 · stl 99.8 · blk 99.6 · to 99.7 · fg 99.9 / 98.0 · 3fg 100 / 99.7 · fts 100 / 99.7 · **pf 96.3** |
| WNBA | pts 99.9 · reb 99.8 · ast 99.9 · fg 100 / 97.9 · fts 99.9 / 99.0 · **pf 95.7** |
| men's / women's college | pts 99.2 / 99.1 · reb 98.8 / 99.2 · ast 99.1 / 98.6 · to 98.1 / 98.2 · 3fg 99.8 / 99.9 · fts tried 99.4 / 98.8 · **pf 94.3 / 92.1** |
| NHL | every column 99.2 or more (pim 99.2); a goalie's saves 100, shots 97.5 |
| NFL | yards 98.7–99.5 (passing 95.5) · rec 99.0 · tgt 98.5 · car 98.0 · touchdowns 100 · c/att 93.3 / 88.8 (99.0 / 98.5 of Real's LIVE box: the final is corrected later) · solo 93.7 |
| college football | reyds 99.1 · ruyds 97.4 · pyds 96.6 · rec 99.0 · c/att 95.1 / 89.1 · solo 92.3 |
| soccer | goal 99.5 · ast 99.8 · chance 99.1 · sot 98.7 · cards 99.8+ · min 93.1 (within 1: 99.3) · save 89.0 |

**Against Real's LIVE box, round by round** (`check_pline.js live`: the Dec 19 recording, 31 games, 2,200 rounds — the final feed cut to the plays the
round's live feed held): basketball 97–99.9 % (fga 95.7–99.8), NHL skaters 97.9–99.9 (faceoffs 94.6), a goalie's saves 83.5 / shots 75.3 (99.2 / 98.4
within 1: Real's box lags its feed by up to 30 s), NFL 96.4–100, college football 91–100, soccer 98.3–99.7 (saves 87.2).
**Fouls run late**: a foul has no play of its own and reaches the line only on the player's next play — 93–95 % exact live, every miss below. Foul
trouble rebuilt here is late; a cut that reads it is tested on the recordings.

**Team columns by sum** (basketball; `src: 'sum'` on the value, `R.bySum`): reb, ast and pf = the side's players' lines added. The NBA against its final
team box: ast 99.4, reb 94.5 (99.7 within 1), pf 65.2 (93.1 within 1 — late fouls). College ast 91.5 / 87.9; pf 57.6 / 45.1.
College **rebounds** hold team rebounds no player has (3.9 a side in men's, 4.5 in women's). The plays leave their trace: the misses so far (both
sides' field goals and free throws) less every rebound the players' lines have = the rebounds nobody has; half of it × `REB_TEAM` (men's 0.584,
women's 0.656 — `recon.js fitpb`: least squares on 370 / 386 TUNE sides) goes to each side. |error| a side at the end 3.88 → 1.52 and 4.45 → 1.64
(on the side's own misses alone 1.74 / 1.86); live, within 1 in 77 % (men's) and 50 % (women's, two games) of rounds. The NBA needs none, and the WNBA gets
none: Real's WNBA team box counted team rebounds (8.7 a side) until Aug 9 2026 and is its players' sum since.
The other strict columns stay as version 11 has them (its team `fts` tries leave out missed and-1s, which the players' lines count).

The WNBA is rebuilt too since 1.70.13 (four quarters of 10:00; its factors fitted on its whole 2026 season, which is tuning data).

## The as-of priors (`asofp.js`, 1.70.13)
`priorFor(sport, game, { bf, boxes })`: what each player and side did a game before this one, from the final boxes of the sides' earlier games this season
(`asof.js`'s leak rule), the league's numbers from games that began 6 h or more before. `per` keys: Real's label, the tries of a made / tried column
under the script's own `label#2`; ice time in minutes; no percentage, average, rating or +/-. Fitted on every game of the first backfill (all tuning data),
each game priced from the ones before it:
- **the shrink** (`K` games at his own minutes × his position's rate a minute): 2 in basketball, 3 in the NHL, 2 in soccer, 1 in football — about the least mean
  absolute error over the counts a prop is made on: a player of under 5 boxes 4–6 % better than his plain mean in basketball, the NHL and soccer, 2 % in
  college football (the NFL's 2 % worse in MAE, 5–7 % better in RMSE), one of 10+ within 1 % of it. A side's toward the league's (`KT`, 2–8 games):
  3–9 % better.
- **the spread**: his own variance pulled 4 games toward the league's for his number (φ·mean + ψ·mean²), widened by (1 + 1 / (n + k)). Checked on the rows a prop
  would be written for: mean z² 0.98–1.12 from 5 boxes on in every sport but college football (1.17–1.20), 83–91 % of games inside the 10th–90th (a
  whole-number count's band holds a little over 80); under 5 boxes 0.9–1.2, the NFL 1.4–1.8 (roles still settling — `thin`).
It knows no injury, role or matchup of tonight: the same object in both arms, for a paired comparison of the live maths — never the panel's own level.
