# 1.67.0 (j) — UFC and golf

## 1. HISTORY

- **1.67.0 (j) — UFC and golf on the panel** (Dec 17 2026; the user: "have agents go through each sport and add features that benefit the user"). Neither sport was on Real during the watch, so every fixture is made up in Real's shapes (REAL-DATA.md, "UFC and golf"). Everything here is display only, from data the panel already reads. There is no new request to Real, no Claude call, no setting and no CSS. Nothing new goes to Claude except golf's two briefing sections. Nothing new goes to the review, the learners, the calibration, Edge or the problem log. Test: `tests/v167j_unit.js` (42 checks; all 42 fail on 1.66.0).
  - **The fight's lines on Team picks** (`ufKeep`, `ufRec`, `ufStripHtml`, `ufOver`, `ufPct`, `ufShort`).
    - At the save, a UFC reading keeps `uf` outside `pred`. It holds the script's own distance line (1.26's `ufcDistance`, which now also returns each fighter's share inside the distance, `inA` / `inB`, a round's finish chance `h` and the round shares `S`), the scheduled rounds and whether Real's card named them (`rf`), and each fighter's finishes by round.
    - Team picks opens with a box, "Fight lines · 3 rounds — the script's own, from each fighter's last fights (no price)". It shows the chance the fight goes the distance, each fighter's chance inside it, a finish in any one round, over 1.5 / 2.5 (/ 3.5 / 4.5) rounds — `ufOver` = (1 − h)^L at the same finish chance a round — and the expected fight time.
    - When Real's card doesn't name the rounds, it says "3 rounds assumed".
    - A reading saved before 1.67 has no `uf`: it shows the fight's state only.
  - **The reading's reads beside the script's** (`ufReads`). The reading's own `market_reads` and team picks on the same questions are shown next to the script's number: the distance (a No as its other side), a fighter inside the distance, over / under N rounds, a round-1 finish. For example: "The reading: goes the distance 62% (the script 47% — 15 points higher)". The gap is said only at 15+ points. These are shown only; nothing is corrected by them.
  - **Each fighter's finishes by round** (`ufByTxt`, kept as `uf.f`). For example: "Bryczek won 2 inside the distance (KO/TKO R1, R3) · 3 decisions — lost 1 inside the distance (submission R2) · 2 decisions (last 8)". It comes from Real's results and contexts as 1.26's `ufcFight` reads them.
  - **The fight now** (`ufNow`, `ufClock`).
    - In play the box says "Round 2 of 3 · 2:41 left in it — at the script's finish rate a round: a finish before this round ends ~13%, the fight goes the distance from here ~68%". It uses q = 1 − h spread over the round's minutes left.
    - Between rounds it says "Between rounds 1 and 2 — … the fight goes the distance from here ~61%" (q^(rounds left)).
    - The round is read from Real's `periodName` / `context` ("R2") first, then `period`, and the clock from Real's count-down clock. Where Real names no round, nothing is said; a round is never guessed.
    - The pre-fight line stays below it as "Before it began: …".
  - **How it ended, against the reading's lines** (`ufEnd`, `ufEndTxt`, `ufJudge`, `ufCardHtml`).
    - At the final the box opens with "How it ended — Daniyalbekov won by KO/TKO (Punch) — round 2, 4:58 in", or "Bryczek won by UD — the cards 30-27, 30-27, 29-28 (the full 15 minutes)". It comes from Real's `awayResult` / `homeResult` and `context`, Real's round clock counting down.
    - Each team card gets ✓ / ✗ and "Real's result: … — this line won / lost / is a push". This covers who wins in any wording (a last name, "X to win" Yes / No), over / under N rounds by the fight's minutes (exactly 5 × L is a push), the distance, inside the distance (with a side), a decision, a method (KO/TKO, submission, decision, with or without a side and a round) and "ends in round N".
    - A fighter's own count (strikes, takedowns, "Over 45.5") is left alone and never graded as his win.
    - A no contest settles nothing. A finish with no time from Real gives no "at".
    - This is said as Real's result only. The review still grades the reading for the record.
  - **Golf: where he stands on his cards** (`gfRowsOf`, `gfStand`, `gfFind`, `gfWho`, `gfCardHtml`, `gfLive`, `gfPar`, `gfThru`, `gfAt`, `gfOrd`). In play and at the final, a golf prop or team card reads Real's leaderboard (`cur.liveBox`, the live check's `/stats`) and opens with "Real's leaderboard: T8 at −9, thru 12 of round 2 — 42 holes left". Depending on the line, it adds:
    - a top-N: "10th place is −8 now: inside it by 1 / 2 behind it / level with it (a tie at the line)";
    - a score to par: "Under −11.5 needs −12 or better: 3 more under par to find / right on it / 2 to spare";
    - a winner: "the leader is −14: 5 back / leads by 2 / tied for the lead";
    - a round's score: "his round 2: 68 (−3) · the field's round 2 so far: …";
    - birdies: "6 birdies so far", where Real's row has them.
    - The golfer is found by `findBox`. Nothing is shown before the start or with no leaderboard.
  - **The cut line** (`gfCut`).
    - While rounds 1–2 are played with 70+ golfers on the board, the projected cut is the 65th score: "projected cut +1 (top 65 and ties — the PGA Tour's rule; Real names no event's): inside by 2 / 1 outside / right on it".
    - Once Real marks 5+ missed cuts, it is where the cut fell (the worst score that made it) and "missed the cut" on his card.
    - Nothing is said in round 3+ with none marked, or with a short field.
  - **The leaderboard's shape on Team picks** (`gfHeadHtml`, `gfRounds`, `gfRoundTxt`, `gfParOf`, `gfRoundOf`, `gfIn`, `gfLeft`). The box "Real's leaderboard · read 2 min ago" shows:
    - "Round 2 — S. Scheffler leads at −12 · 5th −10 · 10th −8 · 20th −6";
    - the cut line with how many are inside it;
    - the field's scoring by round: the average round against par, the low and high, and the share under par.
    - Par is read from Real's own numbers: the mode of (the rounds' strokes − the score to par) ÷ rounds, only 68–73 and only with 3+ votes and 60%+ agreeing. Otherwise par is not said.
  - **ROUND CONDITIONS** (`golfConditions`, a new briefing section — one of the two 1.26 left for a signed-in look). It gives:
    - each whole round's average against par, its low and high and the share under par;
    - the round being played so far, against the last whole round, with the warning that those who have finished may have had the better half of the day;
    - the cut, as above;
    - the leader's, 5th, 10th and 20th scores now.
    - READING_SYSTEM's golf bullet says it is for a round's score lines and how far a score to par still moves.
  - **COURSE HISTORY** (`golfHistory`, a new briefing section). It covers each key golfer on last year's board at this event (`stats.previousYearGame`, already read as `d.deep[py.id]`). It gives his finish, score to par and rounds, or a missed cut, and his rounds there against his rounds in his last events. For example: "Xander Schauffele: 1 here last year (−22; 65, 67, 66, 68) — 66.50 a round here against 70.25 in his last events (3.75 better)". The best finish comes first, 2+ golfers are needed, and a note warns it is one edition only. READING_SYSTEM: "a lean for top-N and finishing positions, never the base".

## 2. CLAUDE

For CLAUDE.md's layout list:

1.67.0 (j) (UFC and golf):

- `uf*` — the fight's lines on Team picks.
  - `ufKeep`: `uf` on a UFC reading at the save, outside `pred`. It holds `ufcDistance`'s line (`pD`, `inA` / `inB`, a round's finish `h`, the expected time `T`, the rounds `R`, `rf` when Real's card names them) and each fighter's finishes by round (`f`).
  - `ufRec`, `ufStripHtml`, `ufOver` (over L rounds = (1 − h)^L).
  - `ufReads`: the reading's `market_reads` and team picks beside the script's.
  - `ufByTxt`.
  - `ufNow` / `ufClock`: the round and its clock from Real's `periodName` / `context` / `period`, never guessed; a finish before the round ends, the distance from here.
  - `ufEnd` / `ufEndTxt`: Real's result and context.
  - `ufJudge` / `ufCardHtml`: ✓ / ✗ on a team card at the final. These are who wins, the rounds by the fight's minutes, the distance, inside the distance, the method and the round. A fighter's own count is never his win, and a no contest settles nothing.
  - Display only.
- `gf*` — golf from Real's leaderboard (`cur.liveBox`).
  - `gfRowsOf`, `gfStand` / `gfCardHtml`: a prop or team card's "Real's leaderboard: T8 at −9, thru 12 of round 2 — 42 holes left" plus the line's own words (a top-N place's score, a score to par's need, the leader, his round against the field's, birdies).
  - `gfCut`: the cut where it fell once Real marks 5+, else projected at the 65th score in rounds 1–2 with 70+ on the board, top 65 and ties said as the PGA Tour's rule.
  - `gfParOf`: par from Real's own rounds and scores to par, 68–73, 3+ votes and 60%.
  - `gfRounds` / `gfRoundTxt`.
  - `gfHeadHtml`: Team picks' "Real's leaderboard · read N min ago" box.
  - Display only.
- `golfConditions` / `golfHistory`: the briefing's ROUND CONDITIONS and COURSE HISTORY, from the leaderboard and last year's board already read.
- `ufcDistance` now also returns `inA` / `inB` / `h` / `S`.

No hard-rule change: no new request, no Claude call, no setting, nothing to Edge, the review, the learners or the problem log.

## 3. TEST HOOKS

None added. No new exact string for a browser test to replace. Two existing pins were updated:

- `tests/v132_sgp_rules_unit.js`: a `v167j` exception for READING_SYSTEM's golf bullet.
- `tests/wiring_unit.js`: ROUND CONDITIONS and COURSE HISTORY added to the sections that must be in READING_SYSTEM and built.

`propRow` keeps v152's pinned `${trackHtml(t, true, null, st)}${missHtml(t, true, cur.data, st)}`, and the golf line follows it.

## 4. READINGS

READINGS.md:

- Golf: the intro's "ROUND CONDITIONS and COURSE HISTORY wait for 1.27" now says they are read from 1.67.0 (j).
- Golf: two rows added:
  - **NEW 1.67.0 (j)** ROUND CONDITIONS (Winner, Top-N, Score to par, Rounds, Other markets, Projections tab, Live read ◉);
  - **NEW 1.67.0 (j)** COURSE HISTORY (Winner, Top-N, Score to par, Rounds, Projections tab).
- UFC: a note under the table. There is no new section; the fight's lines on Team picks are the panel's, from what the table already reads.
- READINGS.html is to be rebuilt by the integrator (`tools/readings_html.js`; `tests/v158_unit.js` checks it).

FIX_BUILT has no rows for the two sections. Filing the 1.26 asks for ROUND CONDITIONS / COURSE HISTORY under built sections needs a `FIX_BUILT_V` bump, which is left to the integrator so the groups' bumps don't collide.

## 5. IDEAS NOT BUILT

1. **Tennis and UFC combos.** They are still left out of the Combos tab (`SGP` skips INDIVIDUAL). A fight's winner joined to the distance / method could be priced from `uf` (inA / inB / pD) the way the reading's numbers price a team game's.
2. **Live strikes in a UFC fight.** Real's Round plays may carry `roundStats` (significant strikes, takedowns, control time). The fight's own `/stats` box is signed-in only and never seen on a crawl. With a signed-in look, a fighter's strike props could be followed live as basketball's points are.
3. **A golf round's projected score against the field's.** Put the reading's own round-score projection beside `gfRounds`' field average for the round, as "the reading has him at 68.5 · the field 70.1 so far".
4. **Tee-time waves.** ROUND CONDITIONS already warns that "those who finished may have had the better half of the day". With Real's tee times (if a signed-in board carries them), the morning and afternoon waves' scoring could be split.
5. **Course history over more editions.** Only last year's board is read (`previousYearGame`). Real's `previousMeetings`-style lists for golf (if any) would give 3–5 editions and a sturdier lean.

## (7) REVIEW

Branch `fix/167j-rev`, from the integration branch (`claude/funny-ritchie-lbf57v`). All twelve findings were CONFIRMED, and all twelve are fixed. Each has its checks in `tests/v167j_rev_unit.js`: 33 checks, of which 26 fail on the integration branch's script (`RP_FILE=<that copy>`) and the 7 marked "(guard)" pass on both. Everything stays display only, as before. There is no request, no Claude call and nothing new kept. Nothing new goes to Claude, Edge, the review, the learners or the problem log, except that ROUND CONDITIONS now names the right round and the right cut.

Names added:
- `ufTeamSide`;
- `gfMemo` / `gfMemoOf` / `gfPars`, `gfWinner`, `gfMissTxt`;
- `gfCut0` / `gfParOf0` / `gfRounds0` / `gfWho0` (the bodies; the old names now read the memo first);
- `gfStand`'s fifth argument `fin`;
- `ufNow`'s `done`.

One check in `tests/v167j_unit.js` was changed. In golf (7), the made golfers now wait for round 3 (`thru: '-'`): the fixture kept their 36-hole scores while putting them in round 3, which is the incoherence j11 names.

- **j1 (important, CONFIRMED). The round read as 2 in rounds 3 and 4.** `gfRoundOf` took the most common `currentRound` over every row, missed cuts included. Real leaves those at round 2, and in a full field they outnumber the golfers who made it.
  - Fixed: it reads only the golfers still in it (`gfIn`), and takes the latest round that a quarter or more of them have reached. With no such row it falls back to the most common round over every row, then to the game's period.
  - The head, "the field's round 3 so far" and ROUND CONDITIONS' "— round 3" now follow.
  - Checks 18–20, with 21 as a guard: a round 2 under way with nobody out is still round 2.
- **j2 (important, CONFIRMED). "The cut fell at" was read off the scores now.** `gfCut` took the worst current score among those who made it, and by round 3 that had moved on.
  - Fixed: each made golfer's 36-hole score is his score now only while it still is that (round 2 done, or round 3 not begun). Otherwise it is his first two rounds against par (`gfParOf`).
  - If any made golfer's 36-hole score can't be read, no line is said. The card says "the cut is made: the best score that missed it was +2", the head says "71 made the cut — …" and ROUND CONDITIONS says the same in brackets.
  - Checks 22–24, with 25 as a guard: just after round 2, the line is the scores as they stand.
- **j3 (important, CONFIRMED). An untimed finish made both sides of the line inside its round a push.** `ufcFight` puts a finish with no time at its round's middle.
  - Fixed: `ufJudge` leaves a rounds line that falls inside the finish's own round unmarked when Real gives no time. That covers Over / Under 2.5 on a round-3 finish and 1.5 on a round-2 finish.
  - Lines the round does settle are still graded, and a timed finish exactly on the line is still a push.
  - Checks 1–2, with 3–4 as guards.
- **j4 (important, CONFIRMED). A round was guessed from Real's period.** REAL-DATA.md says `game.period` stays 1 whatever the round.
  - Fixed: `ufNow` also reads "3rd Round". It reads Real's period only when it is past 1. With no round named and the period at 1, it says nothing.
  - The live check reads no plays for a fight, so the Round-plays count `ufcDistance` uses isn't on the panel. It is left out.
  - Checks 5–6, with 7–8 as guards: a period of 2, "Round 2" and "R2" are still read.
- **j5 (minor, CONFIRMED). "Between rounds 3 and 4" in a 3-round fight.** Fixed: the last round's 0:00, or its "End of Round 3", is `done`: "Round 3 of 3 is over — the judges' cards to come". No round after it is named and no chance is given. Checks 9–10, with 11 as a guard: between rounds 1 and 2, round 2 is next.
- **j6 (minor, CONFIRMED). A safer line written "Under -10.5" lost its need.** Fixed: `gfStand`'s line regex takes `/i`. Checks 26–27: `gfStand`, and a promoted prop card through `gfCardHtml`.
- **j7 (minor, CONFIRMED). "A stoppage in round 1" was any finish in the fight, and `team` was never read.**
  - Fixed: `ufReads` tests round 1 before inside-the-distance. "A stoppage in round 1" is the round-1 finish, measured against the script's finish a round. A fighter's own round-1 finish has no script number, so it is left out.
  - A read or pick whose words name no fighter now takes its side from its own `team` (`ufTeamSide`). That is the briefing's key against the game on screen's keys, or his name; 'game' and '' give none. This applies in `ufReads` and in `ufJudge`.
  - The same ordering was wrong in `ufJudge`: a "stoppage in round 1" pick was ✓ on a round-2 finish. It now goes by the round first (`byMR`).
  - Checks 13–17.
- **j8 (minor, CONFIRMED). A playoff final said "2 tied" and "tied for the lead".**
  - Fixed: at a final, the winner is the golfer Real places "1" outright (`gfWinner`), if he holds the low score. The head says "T. Alder won at −14 in a playoff".
  - A winner card says "won", "lost in a playoff" or "finished T5, 9 behind the winner" (`gfStand`'s `fin`, passed by `gfCardHtml`).
  - With no outright "1", the score rule stands as before.
  - Checks 28–30.
- **j9 (minor, CONFIRMED). The round's clock looked as if it ran.**
  - UFC has no period clock on the panel (`PERIOD_MIN` has no `ufc`, so `clockNow` gives a fight no clock and `tickLiveNow` has nothing of it to run). Making the strip tick would mean adding one, which is not local to this group.
  - Fixed: the clock and its two chances are said as at Real's read, with the read's time: "(at Real's read, 3:41:20 PM — it moves with each read, not with the clock)".
  - Check 12. Left for later: a running round clock for UFC, which needs `PERIOD_MIN` and `clockNow` to learn the sport.
- **j10 (minor, CONFIRMED). COURSE HISTORY's "his last events" were Real's first ten.** Fixed: newest first, with did-not-play rows left out, as `golfForm` and `golfSwings` do. Check 31: 25 events listed oldest first and a did-not-play row; 68.00 is said, not 72.00.
- **j11 (minor, CONFIRMED). The fixtures couldn't show j1, j2 or j4.** Fixed by the review's own fixtures:
  - a 156-golfer field in round 3 with 85 missed cuts at round 2;
  - the golfer at the 36-hole line shooting 77 in round 3;
  - a fight at Real's period 1 with "3rd Round" or nothing named.
  - These are checks 5–6 and 18–24. They sit in the review's file, and the group's golf (7) was made coherent (above).
- **j12 (minor, CONFIRMED). Every golf card rebuilt the whole board on every draw.** Fixed with `gfMemo`, a WeakMap on the box and on its rows:
  - the rows, once a box;
  - the round, once a box and period;
  - the places sorted, the par, the field's rounds, the cut by round, the outright winner, and each name or card's words looked up, once each for the same rows.
  - `gfStand`'s winner line no longer filters the board.
  - Timed in Node, with 30 prop cards and the head on a 156-golfer board: 11.2 ms a draw before, 0.4 ms after (the box read once).
  - Checks 32–33.

Run: `node --check`; `tests/v167j_unit.js` (42 checks, 0 wrong); `tests/v167j_rev_unit.js` (33, 0 wrong); `wiring_unit`, `v126_ufcgolf_unit`, `v132_sgp_rules_unit` and `tables_unit` (all 0 wrong). Browser: `tests/tennis.js` (the one-on-one Team picks drawing — 14 checks, 0 wrong, errors []) and `tests/goal.js` (25, 0 wrong, errors [], GET only).
