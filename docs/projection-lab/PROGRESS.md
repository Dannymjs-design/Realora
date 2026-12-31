# Projection lab: progress

Branch `claude/projection-lab`. Nothing merges to main until the owner says "merge".

## The bigger lab (from December 31, 2026)

**Starting point:** 1.95.0, joined into this branch. Base numbers: tag F195.

**Built:** a table of moments and a fast judge (`tools/lab/`), agreeing with `sxl_cmp.js` on H18b and H20. The judge and the split were frozen before the first idea (24bebe6). It turned down five planted fakes, named the one that looked ahead, and passed a planted truth.
- The judge was opened once afterwards (2f43dfa): an idea about the number before a game was judged on 0 games. Only that path changed; two planted ideas gave the same verdicts to the digit before and after.
- Search = this season to Dec 23. Confirm = Oct to Dec 2025 (`WORK/w25`), only the lead opens it. Final = held.js. Women's college has no confirm games.

**BALLDONTLIE:** being saved outside the repository since Dec 31, 4 requests a minute a league, until Jan 7. Of a day's injury lists only the first is kept (about 7 pm in New York): someone ruled out later that evening isn't in it.

**Every stat gets a number:** `tests/lab_every_number_unit.js` walks 17 sports and FAILS today: about 9,500 blanks of 77,783. Nearly 7,950 are the first, middle and last minutes of a game; about 1,040 are esports players with little history. Sums that don't add up: 782 parts against the whole, 53 in overtime, 57 others. Repairs wait for the visual fixes (one editor at a time).

**Visual:** 23 findings from using the panel, being fixed one by one. In-play findings come from made-up games; the light theme hasn't been looked at.

**Hunting:** NBA (three lanes), NFL, NHL, soccer, college football, WNBA and MLB. Next: men's and women's college basketball; esports, fights, golf and tennis once their data is complete. A pass on the search is leave to be confirmed, nothing more.

**Lanes finished:** NFL (85 techniques), college football (55), NHL (about 95). Their stacks are with a separate checker; nothing is confirmed.

**Handed over, Dec 31 (the owner's word):** another Claude builds in the script; this lab hunts, confirms and grades. `handoff/HANDOFF.md` is the agreement, `handoff/NEWS.md` the lab's news. The lab no longer edits the script. Visual fixes so far: branch `claude/lab-visual`.

**Merging in sections (the owner, Dec 31: "lets merge in sections not all in one").** Each section is its own version, with the whole suite run on it, and waits for the owner's word before it goes to main:
1. Visual fixes.
2. Repairs: stats forgotten and read as 0, sums that don't add up, chances too sure of themselves.
3. Every stat gets a number.
4. Confirmed winners, a sport at a time.

**Queue for the one who edits the script (after the visual fixes):**
1. A column left out of the kept rows reads as 0: hockey giveaways sink from 0.85 with no games held to 0.27 after 20, and 0.83 to 0.88 come (`HM_DROP`, `HM_DROP_FB`, `SxVrRw`). Football's `yac` and soccer's `disp` are on the same lists: check them too.
2. The blanks and the sums of `lab_every_number_unit.js`.
3. Winners, one at a time, once confirmed.

**Faults of the bench, found and kept in the open:**
- Stats the play-by-play can't count were graded only where the final was 0: no longer judged (369e99b). The 23 passes of those sports came out the same.
- College sides started every game level (27-27, 74-74, 66-66), because the bench never handed the script the two sides' schedules; the panel has them (`sxLdPre`). Being repaired. Until then no idea for college sides counts, and the "28% less" of one of them is mostly this gap.

**For the owner to know:** the BALLDONTLIE check notes named in the request aren't in `docs/`; HISTORY's 1.95.0 block was used.

## The bench
- Baseline: main 1.89.0, commit 11d4122, script md5 `15446311e8a8ab5d3d9f6e7e1f90617b` (0 CR characters, autocrlf false). A frozen copy: `realora-lab-data/frozen/main-1.89.0.user.js`.
- PC: 20 logical cores, 48 GB RAM fitted (16+16+8+8), about 24 GB free at the start. Node 24.19.0.
- Data folder (never in the repo): `C:\Users\danny\realora-lab-data`; logs in `logs`.
- The Dec 28 recording is back; its rules are below.
- puppeteer and playwright both start Chrome on this PC.

## Phase 0
| step | state |
|---|---|
| accounts, commit identity, branch, folders | done |
| unit tests on untouched main | running (`logs/unit-main-1.89.0.txt`) |
| browser tests on untouched main | not started |
| season download to Dec 23 | running (`logs/fetch-days.txt`, `fetch-dry.txt`, `fetch-all.txt`) |
| split, recon, check_leak, check_pline | waits for the download |
| same build twice = same numbers; do-nothing change = 0; worse build caught; planted future caught | not started |

## To resume (Git Bash, in the clone)
```
export WORK=C:/Users/danny/realora-lab-data
RP_JOBS=10 node tests/run_all.js unit > $WORK/logs/unit-main-1.89.0.txt 2>&1
node tools/replay/fetch.js days --to=2026-12-23 && node tools/replay/fetch.js all --to=2026-12-23   # resumes; what is kept is not asked again
node tools/replay/split.js && node tools/replay/recon.js all all --pb --jobs=3
node tools/replay/check_leak.js 40 && node tools/replay/check_pline.js
```

## The Dec 28 recording (back on Dec 29)
In `C:\Users\danny\realora-swarm`. The owner's rule: only to check that the grader says what the live panel showed, and to study jumps. Never tuned on, never uploaded, never deleted; nothing is written into its folder. Its games are in the shut window (from Dec 24), so they are not scored against finals either.

## Questions for the owner
1. **Should a live number be the average or the middle?** The average adds up (points + rebounds = P+R, players = team) and is right about the big nights; the middle has a smaller typical miss for lopsided numbers such as free throws, but doesn't add up. SAFE CHOICE TAKEN: it stays the average, as it is now and as the rule that parts must add up needs; and an idea still has to pass on the average miss as written, so nothing is let through on the squared miss alone.
   - **Now it matters (Dec 30, H10).** In close NBA 4th quarters the panel expects too little of the starters: with 3 to 6 minutes left it gives one on the floor 63% of the time left; they got 93%. Putting that right makes the chances about twice as honest (off by 1.5 points for 3.2) and the big misses about 1% smaller, but the typical miss only 0.8% smaller, and for small counts (assists, steals, blocks) 1 to 5% larger. Is that an upgrade you want? Safe choice until you say: no. (It also has to stop adding jumps first.)

3. **May a small double count come out of basketball totals?** A team's season points already hold its overtimes, and the model adds the chance of overtime again: about 0.65 points a game too many in the NBA. The same model speaks in what Claude is told in readings, so it needs your yes. It would hardly show in the accuracy (under 0.5%). Safe choice taken: left alone.

## Phase 0, as measured (Dec 29)
- **The bench on NBA** (`sxl_check.js nba --games=8 --from=2026-10-30`): the same build twice, 0 of 523,264 numbers differ; the final box filled with nonsense moves 0; a result let into the past, what is to come × 1.15, and a box five minutes old are each caught. Other sports wait on the download.
- **Against the Dec 28 panel** (`sxl_rec.js <recording> nba --file=<1.86.0>`; the recording was made on 1.86.0): 144 looks at 4 games. Where both started from the same number before the game, 93.3% of 2,779 numbers agree to 2 in 100 (the middle one 0.3 in 100 off). Over all 59,724, with only the number before the game put right, 78.8%. The gap between those two is not explained yet: mostly players whose number before the game differs (the panel read the player's own page, the bench the season's rows).
- 294 more looks are left out: the panel's counts equal none of the last six boxes. In the one game looked at closely the panel had stopped following the game (its clock stood still). Whether that explains all 294 is not checked.
- Hockey and football are not compared yet (hockey's season rows aren't read; football's columns were only just named).
- **Unit tests on untouched main**: still running. Failing alone as well so far: v174_sx_so_unit (12c), v1790_replay_unit (Windows won't make folder links), v257_home_reads_unit (4b). Browser tests on main: not started.
- Next: `sxl.js price nba --tag=base --jobs=6`, then `sxl_score.js table|chance|moves|checks base nba`.

## NBA, a first look at the baseline (141 games from Oct 30 on, untouched 1.89.0; to be done again when every game is down)
Average miss of the whole-game number, against the best simple rival on the same moments (90% interval by game):

| | first third | middle third | last third |
|---|---|---|---|
| Points | 4.72 (rival 4.68) | 3.57 (3.61) | 1.77 (1.99) |
| Rebounds | 1.92 (1.93) | 1.43 (1.48) | 0.71 (0.81) |
| Assists | 1.52 (1.54) | 1.12 (1.16) | 0.55 (0.63) |

The rival is "what they have + their season average × the time left" for points, the same with our number before the game for the other two. We are about level early, 3-4% better in the middle for rebounds and assists, and 11-12% better late. (These figures were read before 15 of the games were graded again with their minutes put right.)
- Before the game, points: our number misses by 5.25, the plain season average by 5.16: 1.6% worse [0.4, 2.8] with a pool picked by neither, and 0.36 too high on average. Early-season games only. FIRST THING TO LOOK INTO.
- Team points, totals and margins: level with "score + our number before the game × time left" (within 1% in the first two thirds, about 2% better in the last).
- Said against came, last third: players' 75 comes 71, 86 comes 82; sides' 95 in overtime far too sure (few moments).
- Every consistency rule looked at (never under what they have, sums, halves, both sides = total) held on 9.9 million numbers.
- A fault in the bench, repaired: two players written with another first name in ESPN had no minutes (15 games).
- Unit tests on untouched main, finished: 510 of 513. v174_sx_so_unit passes with the clock on UTC (it fails in New York's time); v1790_replay_unit: Windows refuses folder links; v257_home_reads_unit: fails in both time zones, cause not known.

## The bench had too little history (found Dec 29; the first NBA table above is superseded)
- The live panel holds each player's log of this season AND the last; the bench held this season's alone. In early season the estimate leans on last season's games (about 6 games' worth), so "1.6% worse than the season average before the game" may be the bench's fault. It is NOT to be quoted until it is measured again.
- Repaired in `sxl.js`: last season's rows go in as the player's own log, open days only (held.js: October to December 2025 for the NBA), so still less than the panel has. Names, sides and positions are now those known on the morning of the game (at most 0.15 on one game).
- Running: `est-chain2.sh` (season rows, after the main download), then `grade.sh` (each sport: the bench's proof, every game, the tables; tag `base1`). Both in the data folder; start again after a stop: `bash <data>/est-chain2.sh`, `bash <data>/grade.sh`. Logs: `logs/est.txt`, `logs/chk-<sport>.txt`, `logs/base1-<sport>-*.txt`.
- Also missing from the bench, and repaired: who was ruled out. Basketball's kept boxes name them ("Out · …"; 254 of 329 such players play again in a later box, so the word is that night's), and the panel is told before a game. `--noout` prices without. Hockey's and football's boxes don't say: there the live panel knows more than the bench.
- On 32 games (a hint only), before the game, ours against the season average: points 2.3% better with it, rebounds 4.0%, assists 2.3%. With the injured known, points stand 0.70 too high a player (0.28 without): TO LOOK INTO: do a side's expected minutes add up to more than the clock?

## NBA baseline, 1.89.0, whole-game numbers (439 games to Dec 23; tag base1; the bench repaired and proved again on 6 games). REPLACES the 141-game table
Average miss, ours against the best simple rival on the same moments [90% by game]:

| | first third | middle | last third |
|---|---|---|---|
| Points (425 games) | 4.61, -0.5% [-0.7, -0.3] | 3.49, -2.4% [-3.1, -1.7] | 1.78, -8.6% [-9.8, -7.5] |
| Rebounds | 1.92, -0.8% | 1.45, -3.3% | 0.72, -10.0% |
| Assists | 1.52, -0.7% | 1.12, -2.7% | 0.56, -9.7% |
| Team points (393) | 8.61, -0.5% | 6.83, -0.3% [-1.0, 0.5] | 4.11, -1.5% |
| Total | 13.39, -0.1% | 10.46, -0.5% | 6.48, -1.4% |
| Margin | 10.69, -1.2% | 8.47, -1.2% [-2.5, 0.1] | 4.88, -1.9% |

- RETRACTED: "before the game our points are 1.6% worse than the season's average". It was the bench. Measured with the history in: points 2.0% better [1.1, 2.9], rebounds 2.7, assists 2.6, threes 1.6, shots 1.9 (425 games). Points still stand 0.44 too high.
- Weak: team numbers hardly better than "score + our number before × time left"; players' chances late too sure (75 comes 71, 65 comes 61); players in overtime behind simple pace (18 games: few); points 0.30 and free throws tried 0.22 too low in the last third; a total jumps by about 23 as overtime begins (nothing before it says one is likely).
- All consistency rules looked at held on 34.7 million numbers.

## Football and hockey baselines, 1.89.0 (tag base1; whole-game numbers; average miss, ours against the best simple rival [90%])
| | first third | middle | last third |
|---|---|---|---|
| NFL passing yards (203 games) | 54.5, -7.0% | 39.4, -15.4% | 23.2, -18.9% |
| NFL throws (189) | 6.39, -10.9% | 4.41, -23.2% | 2.60, -22.0% |
| NFL receiving yards (208) | 20.0, -0.4% | 14.8, -2.2% | 7.5, -3.5% |
| NFL rushing yards (208) | 21.1, -3.0% | 15.3, -5.8% | 7.6, -0.4% [-3.0, 2.4] |
| NFL team points (224) | 7.08, -0.3% | 5.68, -1.7% | 3.56, -2.3% |
| NHL shots (261) | 1.06, +0.4% | 0.82, +0.6% | 0.45, +2.1% (squared miss level) |
| NHL hits (261) | 0.98, -0.6% | 0.74, -1.5% | 0.34, -6.8% |
| NHL saves (245) | 5.24, -2.3% [-5.1, 0.4] | 3.76, -6.4% | 1.96, -7.6% |
| NHL total (273) | 1.53, -0.6% | 1.22, -1.4% | 0.74, -10.5% |

- **A simple rival is level or better**: hockey skaters' shots, goals, assists, points and blocks ("has + our number before × time left": 0 to 5% less average miss, the squared miss level), hockey margins late, NFL margins late (simple pace, 2.1% [-0.4, 4.7]).
- **NFL passing yards**: unbiased at the start (-0.5), then 9.7 yards too low [3.2, 16.1] at 12 in 100 of the game and 9.4 at 30. Not explained yet: about 1 throw of it.
- RETRACTED: "sides' chances are far too sure". The bench asked about a spread with its sign turned round. Without margins sides are honest in all three (75 comes 76 to 80). Margins' chances have to be priced again.
- Hockey: 284 of 557 games have no shift data, so 273 are graded. Its bench proof ran on 3 games only, too few for an interval (same twice 0, nonsense 0, all three plants moved the miss the right way): to do again on more.
- Browser tests on untouched main: 73 of 73.
- **NBA minutes** (55 games): what a side's players are expected to play adds up to 9.3 minutes less than the clock has with 8 to 12 left. Starters 1.5 low, on the floor or off it; bench about right. H1 and H2 failed to repair it. Being graded on all games now (tag min1): next idea is the rotation curve itself in a close 4th quarter (RO_G holds blowouts already, and the blowout rule takes them off again).
- Next: `node <data>/minlook.js`; soccer and college football tables; bench proof for hockey on more games; college basketball.

## Dec 29, later: every sport with a play-by-play is graded; college basketball is where we were weakest
**Bench**: the self-check passes for all seven (NBA, NFL, NHL, soccer, college football, men's college; women's college: same twice and blind pass, its three plant checks had too few games for an interval and are to be rerun).

**Baselines, untouched 1.89.0**, average miss in the first / middle / last third, and against the best simple rival:
| | games with a number | first | middle | last |
|---|---|---|---|---|
| Soccer shots | 447 | 1.00 (+0.3%) | 0.78 (−0.7%) | 0.40 (−4.3%) |
| Soccer team goals | 531 | 0.92 (+0.6%) | 0.75 (0.0%) | 0.48 (**8.3% worse**; squared miss 2.0% better) |
| College football passing yards | 215 | 55.2 (−4.3%) | 39.3 (−17.0%) | 19.1 (−29.1%) |
| College football rushing yards | 237 | 25.0 (−2.7%) | 17.5 (−7.1%) | 7.9 (−2.9%, not clear) |
| College football receiving yards | 237 | 21.5 (−0.9%) | 15.0 (−6.3%) | 6.5 (−15.1%) |
| Men's college points | 272 | 4.37 (0.0%) | 3.30 (0.0%) | 1.71 (−0.6%) |
| Women's college points | 188 | 4.12 (0.0%) | 3.00 (−3.5%) | 1.38 (−15.7%) |

Minus is better than the rival. Men's college was no better than "what he has + our pre-game × time left" anywhere.
**Why**: the blowout rule only ran in games of four periods; men's college plays halves. Women's college used the NBA's curve, too steep for college.

**Candidates** (LEDGER: H4 to H7; none is in the script): H4b, men's college on its own curve, passed its mark on 98 unseen games (last third 7.4% less miss). H5 (a repair), H6 (women's college on the same curve) and H7 (college's bench) are being graded.
**Weak spot of H4b**: late chances said 75 came 72, said 86 came 83; the untouched build was right there.
**Still to do before any of them goes in**: a breaker's rerun, last season's shut men's and women's games once for the bundle, the whole test suite, Claude's words unchanged.
**Seen, not yet worked on**: goals late in soccer (above); football's passing yards low early; NBA starters' last minutes about 1.5 low; college football's rushing + receiving when the rebuilt box goes back (7 players).

**H6 failed** (women's college on the college curve: average miss 2.8% worse, squared miss 0.5% better, chances more honest; 99 games). Dropped.
**More on question 1 (average or middle)**: this is the third idea in which the two part (H1's 4th-quarter table, H6, H7's table for regulars): each brings the number nearer the average result, makes the big misses smaller and the typical miss larger. The safe choice stands: judged by the typical miss, dropped where that gets worse.

**NFL passing yards, corrected**: "about 1 throw of it" was wrong. Oldest 149 games (116 with a passer of 120+ expected yards, to Nov 15): throws to come are right at every eighth of the game (21.6 expected, 21.9 came at a quarter). What runs low is the yards a throw: 7.2 said, 7.3 to 7.5 came. The shortfall is 4 to 9 yards and clear of zero only at a quarter of the way (9.0 ± 8.3) and in the last eighth (3.9 ± 3.5): two of eight looks, so it may be mostly chance. No change is proposed from it.
**Bundle 1** (men's college blowout curve, the repair, college's bench) holds as one build; numbers and weak spots in LEDGER. The breaker is at work on it.

**The breaker has reported on bundle 1**: the men's college curve stands, the repair stands (its cause was wrong), the bench rule is dropped, men's and women's. Put right: the main screen's live player rows move too, not Stat Explorer alone; and the newest men's games were not fully unseen. **Open before the shut games**: the cliff at 20 minutes (H8, being graded), and late chances (men's 75 came about 72, untouched 75).

## Dec 30: the final test of the men's college fix: FAILED by its own rule, dropped
297 locked games. Late miss 2.7% smaller (7.4% on this season's games), big misses 0.2% smaller, six of seven marks held; the seventh, the honesty of late chances, came to 1.89 points off for the untouched build's 1.88. The rule said all seven.

**Question 2 for the owner**: leave the men's college fix dropped, or give it one new test on men's games not yet played (a fresh rule, written before the first of them, with a margin for chance in the chances mark)? **Safe choice taken: dropped, nothing of it in the script.** Last season's games are spent for this question and will not be scored for it again.

## Dec 30
- Final test 1 failed by its own rule (LEDGER); the men's college curve is dropped. No accuracy upgrade has passed so far.
- The sums repair (H5) is in the branch with its test; suites in LEDGER.
- Next: main 1.90.0 joined in, suites again, the bench asked whether its numbers are the baseline's; then who finishes close NBA games.

## Dec 30, later
- Joined build (1.90.0 + sums repair): browser 73/73, unit 513/516, the three known ones. Phase 0's last checks done: split, recon, check_leak (0 leaks in 40 games), check_pline (one small column just under its floor).
- Combos before a game graded in five sports: they come in MORE often than said (LEDGER). H11 (hockey points as goals + assists) better, but fails its marks.
- H10 (close NBA finishes) waits on question 1.
- Next: the combos of the main screen and Stat Explorer; parts and periods; the jump ledger; NBA after question 1.

## Dec 30, evening: the first upgrade that passed
- **In the script on the branch (1.90.0 + two changes; the version not raised yet)**: H5's sums repair, and H12/H13/H17: the chance for a side's points or goals, and for the total, in a quarter or half, made from scores instead of a bell curve. The NFL and soccer only; no projection moves. The breaker's verdict: NFL holds, soccer holds with limits (no gain shown for a 2nd half's total).
  - NFL, parts under way, 224 games: log loss −4.4%, chances of 80 and up late in a part off by 7.5 points → 1.1. Soccer, 531 games: −1.7%, 3.1 → 1.0. Before the game: NFL −2.2% sides, −0.5% totals; soccer −1.7%, −0.7%.
  - 79 games priced again with the final script: no projection and no chance differs from what was graded.
  - It reaches the page's chance and arrow, and a saved line's Hold / Watch / Exit. By reading the code, no path to readings, the learner, grading or combos.
- **Dropped**: hockey's parts, soccer's margins, NFL margins and winners of parts (H13); college passing by the quarter (H15).
- **Not measured**: the first and last minutes of a part and overtime (left as they were), college football sides' parts, basketball sides' parts by the same eye.
- **Next**: the whole suite on this script (`logs/unit-h17.txt`, `logs/browser-h17.txt`), then the main screen's own combo (hmCombo), the jump ledger, parts for college basketball.

## The owner's answers (Dec 30)
1. **Keep the average.** Live numbers stay the average. Ideas are still judged as before (the typical miss counts too): the owner was asked about that as well and didn't say, so nothing is loosened, and H10 stays dropped.
2. **Yes to one new test of the men's college blowout curve**, on games not yet played: from Jan 5 to Feb 10 2027 (an older rule may use the days to Jan 4), rule and both scripts frozen on Dec 30. **To do from Feb 11 2027 on**: fetch, price and score them once, as `rules/ncaam_retest_RULE.md` says.
3. **Yes to taking overtime's double count out of basketball totals**, knowing that it changes a number Claude is told in readings (H21).

**Question 4 for the owner (Dec 30)**: in college basketball, may the live numbers go by the exact minutes? Jumps with nothing behind them fall by about three quarters (men 0.64 → 0.18 a number, women 0.45 → 0.10) and the miss over a whole game is 0.06% smaller, but in the middle third it is 0.03 to 0.04% larger. My own rule said "in no third", so it is left out. **Safe choice taken: college stays as it is.** The change is kept in `frozen/h18b.user.js`.

## Dec 30, midday
- **In the script on the branch (main 1.91.0 joined; the version not raised)**: the sums repair (H5); chances for a side's points and totals in quarters and halves, NFL and soccer (H12/H13/H17); the NBA's and WNBA's minutes to the second (H18: 24% fewer jumps with nothing behind them, accuracy the same, 439 NBA games); the NBA's overtime counted once (H21, the owner's word: better before the game, a touch worse late).
- **Dropped today**: hmCombo can't be graded (no old lines); football's early score (H19); college's exact minutes (H18b, calmer, fails by the letter: question 4); college's count tonight (H20, 0.8 to 0.9% where 1% was asked).
- **Open for the owner**: question 4 alone. Questions 1 to 3 are answered.
- **Next**: the suite on this script (logs unit-h22, browser-h22, preview-h22); a breaker on H18 and H21; parts for college basketball; combos too low before the game; downstream; a live night.

## The owner's answers (Dec 30, afternoon)
- **Question 4: yes, exact minutes in college too.** "The middle-of-game loss is too small to matter and it fixes jumps." In the script (H18b). The checker is to try to break it with the two NBA fixes, and to look hard at why the NBA's late totals got slightly worse (H21).
- **How ideas are judged from now on**: live numbers show the average, so the **squared miss is the main test** (at least 1% less, the 90% interval by game clear of zero) and the **average miss a safety check: it may not get clearly worse**. **Not for anything already tested**: what failed or was dropped before this stays so. The NBA starters idea (H10) needs a new rule, written first, and games it hasn't used.

## Question 5 for the owner (Dec 30, evening): exact minutes in the NBA?
With the bench's mistake put right, exact minutes take away 17.0% [15.5, 19.2] of the NBA's jumps with nothing behind them (439 games), not the 24% said before; the rule asked for 20%. Accuracy level. **Safe choice taken**: out for the NBA and the WNBA; college keeps them. Recommended: put them in, there is no harm in it that we found.
- **Answered (Dec 30): yes.** Exact minutes are in for the NBA and the WNBA, with college's. No question is open.

## Dec 30, evening: finish everything, then one merge (the owner)
- Everything that can be finished now goes into one release; the owner says "merge" at the end. The two dated tests (men's college from Feb 11, the NBA's overtime from Mar 1) can't be and follow by themselves.
- Done: main 1.93.0 joined (no projection moved). Running: the whole suite on it.
- Order from here: combos' strong links (H23); the overtime repair built and checked, left off; the starters idea calmed (H10's successor), its rule written; numbers the same on every screen and the consistency checks; a live night watched; version, HISTORY, CLAUDE.md, the whole suite.
