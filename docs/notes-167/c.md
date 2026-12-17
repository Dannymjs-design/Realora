# 1.67.0 (c) — NBA and WNBA, and live basketball for every league

Branch `feat/167c-nba`, built on 1.66.0 (`ca2f3c2`). Seven features. Each is display only: no chance reads any of them, no request of its own, nothing new sent to Claude, the review, the learners, Edge or the problem log. No new ⚙ setting and no new CSS (the classes are the panel's own: `.lw`, `.over` / `.under`, `.dim`, `.small`, `badge2 newsb` / `hard`, and the LIVE line's inline style as `nhlLiveHtml` has it). `@version` is not touched.

## 1. HISTORY block

- **1.67.0 (c) — NBA and WNBA, and live basketball for every league** (Dec 17 2026). The user: "have agents go through each sport and add features that benefit the user … You can watch live games that are currently ongoing or about to start to better understand the playthrough". Tonight's NBA games were read in Real's own answers (SAC @ OKC, MIA @ BKN, LAL @ MIN). Real's game carries `homeInBonus` / `awayInBonus`, both timeout counts and `display.isClutchTime` with every read. Its box has every player's fouls and shots, and its period rows every quarter. The panel showed none of it beside the lines they move: the briefing sent the bonus and the timeouts to Claude (LIVE SITUATION), and REST & SCHEDULE's rest risk was only Claude's to read. The WNBA is out of season: its checks use made-up fixtures (four 10-minute quarters, 6 fouls to foul out). Every check in `tests/v167c_unit.js` not marked "(guard)" fails on 1.66.0.
  - **The LIVE line's late game** (`lgs*`: `lgsOf`, `lgsHtml`, `lgsSee`, `lgsMem`, `LGS_LATE` / `LGS_NEAR`). It names who is in the bonus while the period is under way: "HOM in the bonus", from Real's `awayInBonus` / `homeInBonus`. In clutch time it also gives each side's timeouts left: "clutch time · SAC 2 timeouts left · OKC 1 timeout left, in the bonus". Clutch time is Real's `display.isClutchTime`, else the last 5 minutes of the 4th or an overtime within 5 (then said as "(the last 5 minutes, within 5)").
    - A flag read in an earlier period says nothing once a new period is under way, because the bonus starts again each period. `lgsSee` keeps the period of the live check's `/light`, and a flag a store push moved is of now.
    - At a break, at the end and in other sports it says nothing.
    - `STOP_FIELDS` (and the page agent's own list) now carries `awayInBonus` / `homeInBonus`, so a push that moves only them reaches the panel and redraws it (`storeGame`: `lgsBon` before and after). As with every `STOP_FIELDS` field, `clockSig` never counts it as a clock sighting.
  - **Foul trouble on the Spread tile** (`ftrHtml`). It covers each side's starters and big-minute players: 15+ minutes tonight, or 20+ usual by the reading's `bk`. Who is in trouble follows MINUTES FROM HERE's own foul rules (`foulTroubleTxt`, the prop cards' badge), plus one from out (`FOUL_LIMIT` − 1) and fouled out. It says whether each is on the floor or the bench (`floorNow`), at most 3 a side: "Foul trouble — HOM: L. Moss 5 fouls, one from out, on the bench · K. Starr 3 fouls in the 1st half, on the floor". It shows only with a fresh box (`BOX_OLD`), the game on screen's own.
    - The fouls, minutes and starters are read from the box itself. Only the floor or bench words need `floorNow`, so a box whose on-court stamps are out of step keeps the line without them. At a break it says neither, as `floorRest` does.
    - A player Real's injury list has, and not back, is left out: he sits hurt, not for fouls.
  - **The overtime chance now on the Spread tile** (`otcOf`, `otcHtml`, `OTC_LATE` / `OTC_MIN`). This is the chance regulation ends level, as the tracker's `otMix` takes it: the margin's rest from `liveBase`, its spread from `learnedSd` at the time left. Example: "overtime chance now: 16% (about 1 in 6)". It appears only in the last eighth of regulation and at 3% or more. It never appears in overtime, with an overtime already next, or once settled.
  - **The quarters against the reading on the Total tile** (`bqHtml`, `bqProj`). Each part's points come from Real's period rows; the part under way is the score less the parts before it. Each is set beside the `period_points` of the newest reading made before that part began, so a halftime reading answers for Q3 and Q4 only. A reading made in a break after Real moved its period on ("2 · Half · 20:00") counts as made before that part. Example: "By quarter (the reading's in brackets): Q1 55 (57.2) · Q2 41 (57.0) ▼ · Q3 31 so far (61.0) · Q4 (59.0)".
    - Men's college is said by half (H1 / H2).
    - At a break ("Half", "End 1st", the end of regulation) the part just over is done: marked, never "so far". Where Real has already moved its period on with the next part's whole clock, that part is not under way yet.
    - A finished part 8%+ off its row is marked ▲ / ▼ and coloured (`over` / `under`).
    - Nothing shows with no reading's rows. The rows stop at the first part Real's rows don't hold.
  - **Shooting against its usual on the Total tile** (`shlHtml`, `SHL_ON`; the reading's `sh` from `shKeep`). Tonight's FG / 3P / FT come from Real's team box, set beside each side's last 10 games read in full (`d.deep`, at least 3). It says only what is far off on enough tries: FG 20+ tries, 3P 8+, FT 8+, and 2 standard errors off its usual at tonight's tries (`SHL_Z`), at least 6, 8 and 15 points. Example: "Shooting against its usual: AWY 3P 2/20 (10%) usual 37% ▼". Hot or cold shooting comes back toward its usual, so a total riding hot threes can cool.
  - **A prop card's shots** (`shvHtml`, `SHV_MIN` / `SHV_LO` / `SHV_HI`; the reading's `sv` from `svKeep`). It shows on points, threes and field-goal cards in play. His FGA / 3PA / FTA tonight from Real's box are set against his usual a minute in his last 10 games, at least 3 games and 30 minutes. Example: "shots tonight: FGA 7 (usual ~9.4 by 18 min) ▼ · 3PA 2 (~3.1) · FTA 4 (~2.5)".
    - A threes card shows 3PA alone; a field-goals card shows FGA alone.
    - ▼ means 30% under his usual by now, ▲ 30% over, once 3+ were expected, and only where a player shooting his exact usual would be that low or high 10% of the time or less (the Poisson tail at the expected count, `SHV_P`).
    - Nothing shows under 6 minutes played, with an old box, at the final, or on another market.
  - **The rest badge** (`rstTagHtml`, `RST_RISK`; the reading's `rn` from `rstKeep` — `restNights` now fills a `keep` with what its lines say). NBA / WNBA only. A side on the 2nd night of a back-to-back, or its 3rd game in 4 nights, gets its key players' badges on their prop cards: "back-to-back · rest risk high" (amber when high), "3 in 4 nights · rest risk medium", or plain "back-to-back".
    - The title gives his record on such nights this season, as the briefing had it: "on 0 rest this season he played 1 of 3, sat 2 with no injury listed · 33.0 min on 0 rest vs 33.2 on 1+ → rest risk high … check Real's status before the game". It uses her words in the WNBA.
    - It shows before the game, and in play until Real's box has him on, on the reading's own cards and on the Live board's. It never shows at the final or on a graded reading.
    - It is the reading's own words only, never that he sits. The briefing's line is byte for byte as before.
  - **What a reading keeps** (at the save, beside `bk`): `sh` (team id → [FG made, tried, 3P made, tried, FT made, tried, games]), `sv` (player id → [FGA, 3PA, FTA a minute, games]) and `rn` (t: team id → 'b2b' / '3in4'; p: player id → [name, risk H / M / L / P / T, team id, played, of, sat with no injury, sat hurt, minutes on 0 rest, on 1+]). These are numbers and names only, and only for basketball (`rn`: NBA / WNBA). Readings saved before 1.67.0 have none, so their tiles and cards show none of `shl`, `shv` or `rst`.
  - Tests: `tests/v167c_unit.js` (48 checks; on 1.66.0, 46 wrong — every check but the two marked "(guard)"); and `tests/v167c_rev_unit.js` (34 checks, the review's findings; on the build before them, 21 wrong — every check not marked "(guard)").

## 2. CLAUDE layout text (and hard-rule wording)

To add to the layout list, after 1.66.0 (d):

1.67.0 (c) (NBA and WNBA, and live basketball for every league):
- `lgs*`, the LIVE line's late game: `lgsOf` / `lgsHtml` / `lgsSee` / `lgsMem` / `LGS_LATE` / `LGS_NEAR`.
  - Who is in the bonus, from Real's `awayInBonus` / `homeInBonus`. It shows only while the period is under way and the flag is of it: `lgsSee` keeps the live check's `/light` period, and a flag a push moved is of now.
  - `STOP_FIELDS` and the page agent's list carry both flags, and `storeGame` redraws on a push that moves only them.
  - In clutch time (Real's `display.isClutchTime`, else the last 5 minutes within 5) it adds each side's timeouts left.
- `ftrHtml`, the Spread tile's foul trouble. It covers starters and big-minute players by MINUTES FROM HERE's own rules (`foulTroubleTxt`), plus one from out and fouled out, on the floor or the bench by `floorNow`.
- `otcOf` / `otcHtml` / `OTC_LATE` / `OTC_MIN`, the Spread tile's overtime chance now. It is otMix's level chance from `liveBase` and `learnedSd`, shown in the last eighth of regulation at 3%+.
- `bqHtml` / `bqProj`, the Total tile's quarters (halves in men's college) against the newest reading made before each began. Each part comes from Real's period rows; the part under way is the score less those before it.
- `shlHtml` / `SHL_ON` / `SHL_Z` / `shKeep` / `SH_GAMES`, the Total tile's shooting against its usual. It is tonight's team box against `sh` on the reading (each side's last games read in full), said only when far off on enough tries: `SHL_Z` standard errors at the usual rate.
- `shvHtml` / `SHV_MIN` / `SHV_LO` / `SHV_HI` / `svKeep` / `SV_GAMES`, a points, threes or field-goal prop card's shots tonight. They are set against `sv` on the reading (his usual a minute), at his minutes played.
- `rstTagHtml` / `RST_RISK` / `rstKeep`, the rest badge on a player's prop cards (NBA / WNBA).
  - It shows REST & SCHEDULE's rest nights as the reading wrote them: `restNights`' `keep` → `d.rnKeep` → `rn` on the reading.
  - It shows before the game, and in play until Real's box has him on: on a reading's own cards and on the Live board's (`lbRowHtml`).

All of it is display only: no chance reads it, there is no request of its own, it is tab memory only (`lgsMem`), and nothing goes to Claude, the review, the learners or Edge.

Hard rules: no wording change. Nothing new is read from Real. Real's moneylines on the same `/light` game are never read. `sh` / `sv` / `rn` are numbers and names kept on the saved reading, like `bk` and `mk`.

## 3. TEST HOOKS

None added. No new exact string for the browser tests to replace. These are kept exactly as they were: the live check's `}, 36000);` and every other replaced string. The LIVE line still ends `${nhlLiveHtml((cur.preds && latestRec(cur.preds)) || r)}</div>`` (`tests/v165e_unit.js` reads it): `lgsHtml` is drawn just before it.

## 4. READINGS rows

None. No briefing section is added or changed. REST & SCHEDULE's rest nights write the same lines; only a `keep` beside them is filled.

## 5. IDEAS NOT BUILT

1. **PACE BY QUARTER** (NBA / WNBA briefing section): each side's possessions by quarter in its last games, from the deep boxes' period rows. It is on fixbuilt's NOT list for the NBA. It needs `READING_SYSTEM` text, a v132 prompt exception, a READINGS row and a `FIX_BUILT_V` bump, so it was left for a group that owns the prompts.
2. **A drought strip** ("BKN no field goal for 3:40"): it needs Real's `/plays` read in play, which the panel does not read live. That would be a new request, so it was left out.
3. **A personal run in progress**: Real's `stats.stats.awayPlayerRun` / `homePlayerRun` hold the game's biggest personal run so far, not one in progress. Saying it as "on a run" would be wrong, so it was left out.
4. **Bench points and points in the paint against the usual**: Real's team box carries `pip` / `scp` / `fbp`. It needs a keep like `sh` from the deep boxes, and the Total tile is getting full.
5. **CLUTCH FREE THROWS / LEAD PROTECTION IN CLUTCH** (NOT-list asks): the rows exist in CLUTCH TIME and LATE LEADS & OVERTIME. A late-game strip naming the leader's free-throw shooters on the floor (from `sv`'s FTA and the box's FT%) would build on `lgs` and `floorNow`.
6. **The WNBA in the games list's likely-void legs** (`MV_SPORTS`): this is group (a) / (b)'s engine, so it was left to them.
7. **Who absorbs the minutes** (a starter in foul trouble or likely done): name the bench player whose minutes rise, from ROTATION LATELY and `floorNow`, on his prop card.
8. **A halftime bounce note**: a side's 3rd quarters against its 1st halves from the deep boxes' period rows, said on the Total tile at the half.

## Risks

- `lgs` trusts Real's bonus flags only within the period they were read in. A store push that carries a stale flag at a period change would show it until the next `/light` (at most 36 s). The flag is display only.
- `otc` uses the learner's margin spread (`learnedSd`). With little record it is `MARGIN_SD`'s prior, the same spread the tracker's own overtime price (`otMix`) uses.
- `rst` names a risk Claude was given. It never says he sits, and its title points to Real's status.
- `tests/v166d_unit.js` is timing-sensitive on a loaded machine (its comments are dated from one `NOW` at the file's start, and basketball's situations last 30 s). It failed once under parallel load here and passed alone on both 1.66.0 and this build. It is not touched by this group.

## (7) REVIEW

Nine findings, all CONFIRMED, all fixed. Each fix has its checks in `tests/v167c_rev_unit.js` (34 checks). On the integration branch's script before the fix, 21 are wrong: every check not marked "(guard)".

- **c1 — "far off" was a fixed number of points, whatever the tries** (CONFIRMED). A side shooting its exact usual crossed the line most of the game, and so did a card's ▼ / ▲.
  - Fixed in `shlHtml`: a stat is said only when it is `SHL_Z` (2) standard errors off its usual at tonight's tries, as well as the old points and the old fewest tries.
  - Fixed in `shvHtml`: ▼ / ▲ also need the Poisson tail at the expected count to be `SHV_P` (10%) or less: P(X ≤ have) for ▼, P(X ≥ have) for ▲.
  - Checks: "c1. a side shooting its exact usual at 20 FG / 8 3P tries" (no line), "c1. a card's shots: FGA 2 at 3.0 expected is no ▼", "c1. …FGA 12 at 9.0 expected is no ▲"; guards for a 2-standard-error miss, 7 threes, FGA 0 at 3.0 and FGA 16 at 9.0.
  - `tests/v167c_unit.js` check 5's fixture moved from 3P 3/14 to 3P 2/20: 3/14 against 37% is inside two standard errors and no longer said.
- **c2 — a "3-Point …" card was read as a points card** (CONFIRMED). The "Point" of "3-Point" / "Three Point" matched the points words.
  - Fixed in `shvHtml`: the points words are looked for with the threes words taken out.
  - Checks: "c2." for "3-Point Field Goals Made", "Three Point Field Goals" and "3 Point FG Made" (3PA alone); a guard for "Made Threes", "Points" and "Field Goals Made".
- **c3 — at a break the part just over was still "so far"** (CONFIRMED). It got no ▲ / ▼ all through halftime and each quarter break.
  - Fixed in `bqHtml`: at a break ("Half", "End …", regulation's end — `endState` 'regulation' / 'level') the part is done. It comes from Real's row, else from the score less the parts before it.
  - Where Real has moved its period on in the break with the next part's whole clock ("2 · Half · 20:00"), that part is not under way: no "H2 0 so far".
  - Checks: "c3." NBA halftime, "End 1st" with Real's row not filled yet, men's college at "1 · Half" and at "2 · Half · 20:00".
- **c4 — a halftime look made after Real moved its period on was skipped for H2** (CONFIRMED).
  - Fixed in `bqProj` (`bqBefore`): a reading made in part k's own period number counts as before part k when its time left was the whole of parts k… (`fracRaw`), or its clock the part's whole clock. A look at "2 · Half · 0:00" in the NBA is still after Q2.
  - Checks: "c4. a halftime look made at "2 · Half · 20:00" answers for the 2nd half"; a guard for the NBA's halftime look.
- **c5 — foul trouble said "on the floor / on the bench" at a break, and listed a hurt player** (CONFIRMED).
  - Fixed in `ftrHtml`: at a break (`periodLeft` not above 0, as `floorRest`) there are no floor or bench words. A player Real's injury list has, and not back, is left out (`propMinsOf`'s test).
  - A player Real's box has ruled out was never listed: his row carries no fouls. `ruledOut` is checked all the same.
  - Checks: "c5." at the half, at "End 1st", and a starter the injury list has out; guards for one hurt and back, and one ruled out.
- **c6 — the line vanished when Real's on-court stamps were out of step** (CONFIRMED).
  - Fixed in `ftrHtml`: each side's rows come from the box itself: this game's team ids, a fresh box (`BOX_OLD`) and in play, as `floorRead` takes it. The starters come from `isStarter`, else `startersOf`. Only the floor words wait for `floorNow`.
  - Checks: "c6. Real's stamps out of step (floorOf null): the foul trouble stays, without the floor words"; guards for an old box and a final box.
- **c7 — the LIVE line's bonus and clutch time could be stale** (CONFIRMED).
  - (a) Fixed: every /light read that sets the game marks its period (`lgsSee`): run()'s first and second reads, the read's own game, and the 9-second clock read, beside the live check. The clock read keeps the display's own period and score (`noDisp`): `pickGame` carries no display.
  - (b) Fixed in `lgsOf`: Real's `display.isClutchTime` counts only while the game's period and score are still those of the read it came with (`lgsMem`'s `lp` / `ls`). Otherwise the rule alone decides.
  - Checks: "c7. a push to up 7 after it", "…a push to within 2: the rule says it", and the source check for the 5 calls; guards for the read's own score and a read marked on coming back.
- **c8 — a key player's usual shots could hold tonight's game** (CONFIRMED).
  - Fixed in `svKeep`: tonight's row and any game not final are left out, as the game logs' other readers do.
  - Checks: "c8." an in-progress row of tonight's first, and another game not final.
- **c9 — the rest badge was missing from the Live board** (CONFIRMED). In play the Props tab shows the board by default.
  - Fixed in `lbRowHtml`: a prop card draws `rstTagHtml` beside `qsTagHtml`, as `propRow` does. Sections 1 and 2 above say so.
  - Checks: "c9. the Live board's card for him in play, before Real's box has him on"; a guard that it goes once Real's box has him playing.

Sections 1 and 2 above are updated to say what the fixes changed: the shooting rule, the shots marks, the break, and the rest badge on the Live board.

Run here: `node --check real-predictor.user.js`; `tests/v167c_unit.js` (48, 0 wrong) and `tests/v167c_rev_unit.js` (34, 0 wrong). Also the unit tests that name a changed function: `v134_review_unit`, `v1638_unit`, `v1645_den_unit`, `v165a_unit` and `v167h_unit` (`lbRowHtml`). Also those that run run() and the clock read: `v128_live_unit`, `v128_cancel_unit`, `v129_half_unit`, `live121_unit`, `v126_hoops_unit`, `v165d_unit`, `v166c_rev_unit` and `v167e_unit`. All 0 wrong. Browser: `clock.js`, `live135.js`, `half3.js` and `ot141.js`, each "errors []" and "0 wrong". `clock.js` was one check wrong once, run beside three other browsers (its clock ran 3 s against 2), and 0 wrong alone.
