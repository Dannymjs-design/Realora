# wt34-rest — step 3, second version: where it stands (stopped Dec 25 2026, 3:38 PM Eastern)

S = /tmp/claude-0/s/146292039528/scratchpad, O = S/r13/build/wt34-rest. The task is S/r13/build/S3b.md, the rules S/r13/build/BUILD.md.
In one line: football players' cards and hockey's shots and saves follow the score during a game, by the rule the stat page has used since 1.84.7; two numbers said too low get their cause fixed.

**The branch is only on this machine** (never pushed). `keep/wt34-rest.bundle` holds its two commits on bb9b746 (1.84.52; on GitHub in the branch claude/trusting-planck-srvx91):
`git fetch origin claude/trusting-planck-srvx91 && git fetch keep/wt34-rest.bundle wt34-rest:wt34-rest`

## 1. What stands and is tested
**babee97 — the rule moved to a neutral block (`ro*`), nothing changed.** 16 unit tests right on it: v171_sx_engine 102, v171_sx_guard 154, v172_sx_silent 8, v180_home_guard 11, v185_sx_est 47, v187_est 22, v187_live_proj 37, v188_live_page 15, v188_live_parts 11, v188_live_who 13, v1849_mins 4, v212_first_seconds 17, v213_try_mix 15, v215_hockey_score 7, v216_minutes 13, look 30.
Byte for byte the same as 1.84.52: 12,792 lines of stat pages and rows of made-up games in play, eight leagues (`w/walks.sh`), 379 pages of 28 real players and a side on Real's saved answers (`w/reals.sh`).
NOT run on it: the five payload tests.

## 2. What is half done
**9d01632 — WIP. Only its syntax was checked. No unit test, no measuring run, no payload test.** What it holds:
- `roWho` / `roStay` / `roHurt`: who throws for a side, taken out of `sxEnSee` so that the card can ask too. `sxEnSee` now goes through it: that the explorer still says the same is NOT proved.
- `gridBx` (tonight's throws, runs, targets, who throws) and `gridPl` (what is still to come over the clock's share → [since the reading's moment, since kick-off]); `hkPl` (a side's shots on goal, a goalie's saves); `scorePl` picks between them. All just before `trackPick0`.
- Where they are used: `trackPick0`'s props and team counts (such a line is marked `en: true`), `projLive`'s team rows and players' cells, `nvOf0` ("Needs vs. Normal"), `sxLend`'s list, `MEMS` in tools/preview/harness.js.
- Four long comments cut to what still holds (−8,453 bytes). The measured facts taken out of them are in `keep/w/notes_old.txt` and must go into the docs/HISTORY.md block: plOpp's comment now sends the reader there ("docs/HISTORY.md, NEXT").
- `tests/v234_rest_unit.js` (20 states page = card, hockey, calm, guards): written, NEVER RUN. Its limits (215 yards and the like) are my reckoning. If one is wrong, work the number out by hand; don't loosen it.
- Bytes: +1,436 over 1.84.52 so far (`node S/r13/size.js real-predictor.user.js S/r13/build/base18452.js`). It must end at 0 or under. Comments that can still shrink: RO_G's, oppPhase's, sxEnSee's, 1.84.20's, sxEstNow's (grep tests/ first).

**Not in the branch: the NBA / WNBA starters' 4th quarter.** `keep/w/p7_nb.py <script>` puts it in (+667 bytes). It was applied to a copy only (syntax right), never measured.

## 3. Numbers so far
Football, on the games the rule was FITTED on (so they prove nothing yet; stand-in = a player's own averages before the game, not a reading). Change of the average miss, clock → rule, 90 % range. Command: `node w/cells.js` after `w/prep.sh`; whole table: `keep/w/cells-fit.txt`.
| | NFL, 76 games | college, 21 games with a clock |
|---|---|---|
| throws | −21.5 % (−26.1..−16.6) | −7.0 % (−14.7..+1.9) |
| completions | −19.5 % (−24.1..−14.7) | −12.0 % (−20.4..−2.7) |
| passing yards | −16.5 % (−20.9..−12.0) | −7.0 % (−15.9..+4.1) |
| carries | −8.1 % (−10.6..−5.3) | −5.0 % (−8.4..−0.6) |
| rushing yards | −4.5 % (−6.4..−2.6) | −6.5 % (−9.6..−3.2) |
| catches | −3.2 % (−4.4..−2.0) | not in the output (it stops after rushing yards) |
| receiving yards | −2.1 % (−3.1..−1.3) | not in the output (it stops after rushing yards) |

Where the rule was WORSE than the clock there (NFL, 4th quarter): a runner nine or more ahead, rushing yards +11.2 % (+3.4..+19.0) and carries +6.7 % (−0.8..+15.1): he keeps the clock's number, as S3b says. A receiver nine or more behind, receiving yards +11.3 % (+6.7..+17.4) and catches +5.0 % (+0.5..+11.0): not dealt with, not in S3b.

NBA / WNBA starters, minutes in the 4th by the lead after three quarters, older games only: `python3 w/nb/lead.py old` (NBA 278 games, WNBA 192) and `python3 w/nb/quarters.py` (75 / 38); outputs in `keep/w/nb/`. The deciding Brier, hockey, calm and the payloads: nothing measured.

## 4. The two causes found
**NBA 4th quarter: a rout's rest is taken off twice.**
- `RO_R` says how much less a starter plays than in a CLOSE game (0 at a lead under 13), but the usual minutes it is taken off are averages over all games, routs included. Counted: a starter in a close game plays 1.2 to 1.4 minutes MORE than his usual (0–3 points: +1.23 ± .35); `RO_R` less its own mean says +1.15. In a rout of 28+: −4.60 counted, −5.05 as it is, −3.90 less the mean.
- `SX_EQ.nba` [.266 .247 .262 .220] is the starters' own share of points by quarter, so it holds their rest already; the rotation's minutes are then laid over it again. A side's own: [.247 .253 .257 .243].
- p7_nb.py: the cut is measured against the average game (`roRd`), and the rotation is laid over the SIDE's quarters. College stays as it is.

**A passer's throws after the half: a likely cause, not proved.** `roTry`'s constants were fitted with one clock (`RO_S`) and are handed another (`RO_Q`) since 1.84.20. In the NFL the ratio is 1.08 at the half and 1.11 to 1.23 in the 4th, about the lean of last season. In college it explains only a small part. S/r13/evidence-estimate.md section 3 found the fitted clock wrong the other way this season, so don't just swap it back: refit on the fitted games.

## 5. Which games
`keep/w/games.json` (ids and dates only): `old` = fitted on, `new` = 1.84.7's own unseen, `bf` = on this machine.
- Choose and fit ONLY on `old` (`arm.sh … fit`): NFL 76, college 56 of them on disk.
- Deciding figure: `bf` minus `old` (`arm.sh … dec`): NFL 135, college 153 (135 with usable plays). `w/prep.sh` rebuilt their plays into fb-nfl.json / fb-ncaaf.json, but no number of them was ever worked out or read. Look once, after RULE.md.
- Yards are judged on `kept` only (NFL 24, college 27).
- None of them is in HOLDOUT.json (checked by its own keys). S/r13/data/HOLDOUT.json has to survive: without it nobody knows which games are shut.

## 6. Decisions taken, and why
- The reading's own number stays the base; at a reading's own moment the factor is exactly 1.
- `o.noEn` leaves the rule out and the line is marked `en`, so no paid reading starts because of it. `noNote` does NOT leave it out: his yes covers better numbers in what Claude is told of the held lines.
- A runner nine or more ahead: from the half to three quarters it fades from the rule to the clock.
- Hockey: the whole game and "the rest of the game" only. Blocks fit the same rule (−5.5 % in 1.84.23) but S3b doesn't name them: left out, to be offered.
- The explorer's own rows don't have the runner exception, so card and page part there. The test leaves those states out; the lead should decide.

## 7. The next three things
1. **Run the tests on 9d01632**: v234_rest_unit on it and on 1.84.52 (`RP_FILE`), the 11 in `keep/w/q/106b-tests1.todo`, then the guards. Prove roWho: a copy with `gridPl` returning [1, 1] at once must give `walks.sh` and `reals.sh` SAME. Then commit football and hockey apart.
2. **Measure on the fitted games**: the held queue in `keep/w/q`, in its order: `106-few` first (about a minute), then 107, 108, 105, 105b, 105c, 105d, 110. They name `O/c1.js`, an OLDER copy without the last fix of roWho: put the branch's script there first. `score_p.js` has never been run: check it by hand on `few`. From this choose: the passer's clock, part props (1st half, 4th quarter still go by the clock), whether p7_nb.py goes in.
3. **Freeze, write RULE.md (md5, games, one figure, tolerance), then the deciding run once**: `arm.sh nfl dec` and `arm.sh ncaaf dec` for 1.84.52 and the candidate, then `node score_p.js <base.json> <cand.json> --fam=patt,cmp,rec,car --cells`.

After that: a runner's own carries (S3b point 5: `RO_V.car.k = 0.55` is that weight; a larger one stays only if it helps); calm (`S/r5/wt30-tools/tools/replay/calm.js <base> <cand> --every`); a prop with no projection could take the table's number (`own(k)` in gridPl) instead of the clock; the size; the HISTORY block and its test line; the five payload tests; the hand-back.

## 8. On a fresh machine
- `keep/` has my scripts, laid out as they lie in O. Paths are absolute: `sed -i "s#/tmp/claude-0/s/146292039528/scratchpad#<new S>#g"` over it; the worktree is expected at S/r5/wt34-rest.
- Not in keep, and needed: S/r13/data/work/bf (Real's finished games; tools/replay/fetch.js reads them again, signed out, GET only), S/r13/data/HOLDOUT.json, S/r13/build/base18452.js (`git show bb9b746:real-predictor.user.js`), S/r9/live and S/r9/acc/min (earlier tables, for games.py and nb/ev.js), S/r12/aud (saved pages, for real.js), S/r13/heavy.sh.
- Order: `w/prep.sh` (makes fb-nfl.json, fb-ncaaf.json, the rebuilt games) → `python3 w/nb/box.py` → the measuring scripts. `run3p.js` is tools/replay/run3.js with throws, completions and carries priced too (`w/mk_run3p.py` makes it again).
- Every run goes through heavy.sh; `w/q.sh <name> "<command>"` queues one, two workers at most.
