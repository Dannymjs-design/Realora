# Readings and where each one is used — Real Predictor 1.68.0

One table per sport. Readings (sections of the briefing) down the side; projections across the top.

- **●** the reading feeds that projection (the reading prompt directs it there, and the picks step prices the market from the reading's projected score, score by part, team numbers, yes/no chances and player lines)
- **◉** (live column) it also has its own "tonight so far" line in an in-game reading
- **Script's own maths** — where the script itself computes with it (model, live tracker, safer lines, hit rates, calibration), not just Claude
- **NEW** marks readings added in 1.19; **NEW 1.25** marks those added in 1.25; **NEW 1.26** marks those added in 1.26 (Grok's readings) — a row that names an existing section is what 1.26 added to it; **NEW 1.31** marks those added in 1.31 (the readings the misses asked for in the 🔧 report after 1.29.1 — a row that names an existing section is what 1.31 added to it); **NEW 1.37** marks those added in 1.37 (the asks of the 🔧 report after 1.30 that nothing built yet); **NEW 1.44** marks those added in 1.44 (the asks of the 🔧 report after 1.42 — a row that names an existing section is what 1.44 added to it); **NEW 1.50** marks those added in 1.50 (the asks of the 🔧 report after 1.49 — a row that names an existing section is what 1.50 added to it); **NEW 1.59** marks those added in 1.59 (the asks of the 🔧 report after 1.58.6 — a row that names an existing section is what 1.59 added to it); **NEW 1.67** marks those added in 1.67.0 (the sports' own groups — a row that names an existing section is what 1.67.0 added to it); **NEW 1.68** marks those added in 1.68.0 (basketball's asks of the reviews that nothing built yet)

How a reading reaches each projection: the reading step sees the whole briefing and returns the winner, the projected score, **the score by half / quarter / period**, **each side's team numbers** (corners, cards, shots, threes, sacks…), **its own chance for the yes/no markets**, and every player's full stat line (the Projections tab). The picks step never sees the briefing — only that reading and Real's lines — so those three tables (new in 1.19) are what carry the readings into halves / periods and the other markets. Safer lines are priced from the same projections; in soccer the script prices them itself, one whole goal at a time.

**1.28** adds no section. A deep pre-game reading (90+ minutes before the start, ⚙ "deep") reads more games into the same sections (`DEEP`: more boxes, timelines, play by play, splits, key players, meetings) at 350 ms spacing; the reading's period_points and soccer / hockey yes/no chances are kept in line with the blended score (`blendCarry`) and checked against it (`tableCheck`, a check step in deep readings); every yes/no chance the score can price is priced by the script from the reading's own projected score and shown beside it (`stampReads` — "From its score"); and the panel makes its own lines from the projections (`genLines` — the score lines, team numbers and props, never Claude's picks).

**1.31** builds the readings the reviews of missed picks asked for (the 🔧 report's READINGS THE MISSES ASKED FOR): eight for basketball, three for hockey, four for soccer and a lean-games line in NFL's TARGET & CARRY SHARE — all from the timelines, games read in full and play-by-play summaries already collected (no new request; `askedReadings`, each in its own try). Every ask in that report now maps to a section (`FIX_BUILT`, `FIX_BUILT_V` 3), so the next reviews' "would have warned" counts land on them.

**1.37** builds the rest of the readings the misses asked for (the 🔧 report after 1.30): BLOWOUTS & DROUGHTS for basketball and four for soccer — POSSESSION & PASSES, EARLY GOALS, CORNERS & SHOTS, REFEREE & LATE CARDS — from the timelines, games read in full and play-by-play summaries already collected (no new request; `askedReadings`). The reading is also told that a penalty awarded and not yet taken is a goal about three times in four for the usual taker (PENALTIES & SET-PIECE TAKERS already reads who takes them).

**1.44** builds the asks of the 🔧 report after 1.42 (v1.39.0): seven for basketball — FIRST QUARTERS, HOT & COLD STARTS, LATE LEADS & OVERTIME, ROTATION LATELY, POINT SOURCES & SHOT SHARE, PLAYERS HOME & AWAY, TURNOVER BATTLE & SLOW FOES —, three for hockey — BIG NIGHTS & TOP-LINE POINTS, ONE-GOAL GAMES LATE, PENALTIES & POWER PLAYS — and three for soccer — LATE CHASE & COLLAPSE, CARDS BY SCORE & POSSESSION, SHOTS ON TARGET & SAVES —, and takes FOULS & FREE THROWS, FRONTCOURT, HITS, SHOT VOLUME and soccer's PENALTIES deeper; all from the timelines, games read in full, key players' logs and play-by-play summaries already collected (no new request; `askedReadings`, each in its own try). The basketball play-by-play summary now keeps each player's points and shots by half (`ph`, for summaries saved from 1.44 on — no re-read). Tonight's officials are named where Real's game details list them (the format is confirmed for soccer only). UFC's takedown-tries ask maps to STRIKES & TAKEDOWNS PER MINUTE (no per-fight boxes). Every add ask of that report maps to a section (`FIX_BUILT`, `FIX_BUILT_V` 5); a take-deeper ask under a section's own name (SHOT VOLUME) stays one.

**1.50** builds the asks of the 🔧 report after 1.49 (v1.48.0), the sports behind soccer first: nine for basketball — SECOND QUARTERS & BENCH UNITS, SHORT-HANDED USAGE, HOME & ROAD SCORING, FOUL TROUBLE & MINUTES, FORM BY OPPONENT LEVEL, MINUTES SWINGS, HOT SHOOTING BY SOURCE, HOT HANDS TONIGHT (live), SCORING TREND —, two for hockey — GOALIE BLOW-UPS & PULLS, FAST STARTS & GOALS STILL TO COME — and three for soccer — RED CARDS & TEN MEN, BOOKED STARTERS & EARLY EXITS, END-OF-HALF GOALS —, and takes ROTATION LATELY, FOULS & FREE THROWS, BIG NIGHTS (the total's tail), SHOT VOLUME (against the opponents' usual), CARDS BY SCORE & POSSESSION (the men on the pitch), REFEREE & LATE CARDS, SHOTS ON TARGET & SAVES and TRAILING-SIDE PRESSURE (corners by the score) deeper; all from what is already collected (no new request; `askedReadings` and `stateReadings`, each in its own try). The soccer play-by-play summary now keeps the red cards with their minute and the score then (`rc`), the shots by the men on the pitch (`mx`) and the carded player where the play names him (summaries saved from 1.50 on — no re-read; older ones are estimated from their cards and quarter-hours, and say so). A hockey game two goalies played counts its start for the one the goals against point to — 4+ and more than the other (not after a quick hook), else the fastest with 3+ (or 2+ in under 30 minutes), else the most ice time (a pulled starter is no longer the man who relieved him; who started an injury exit is a guess from the box alone). Real has no double teams: DOUBLE-TEAM PASSING maps to DEFENSE VS POSITION. Every add ask of that report maps to a section (`FIX_BUILT`, `FIX_BUILT_V` 6); a take-deeper ask under a section's own name (SHOT VOLUME, REFEREE & LATE CARDS, TRAILING-SIDE PRESSURE) stays one.

**1.59** builds the asks of the 🔧 report after 1.58.6 (v1.58.4) that nothing read yet: four for basketball — BLOWOUT BENCH, THREES & WHISTLES, OFFENSIVE REBOUND RATE, SHORT-HANDED FATIGUE, STAR USAGE VS DEFENSE —, two for hockey — PERIOD GOAL DISTRIBUTION, SHOTS ALLOWED & SHOOTERS —, three for soccer — PASS SHARE BY ROLE & SHAPE, CORNER SHARE, SHORT REST & ROTATION —, three for football — TURNOVER-DRIVEN SHORT FIELDS, RB SHARE WHEN TRAILING, DEFENDERS & LINEMEN OUT — and two for golf — SCORING SWINGS, FIELD SCORE SPREAD —, and takes BLOWOUTS & DROUGHTS, XG & COMEBACKS and HALF-TIME CHANGES deeper; all from what is already collected (no new request; `askedReadings` and `stateReadings`, each in its own try; golf's in its own try in the briefing). Real's football boxes list no offensive linemen, so OFFENSIVE LINE ATTRITION can only list tonight's linemen out; Real keeps no player's shots by minute for past games, so SHOT SHARE TONIGHT stays live only. Every add ask of that report maps to a section (`FIX_BUILT`, `FIX_BUILT_V` 9); a take-deeper ask under a section's own name stays one.

**1.59.1** takes the 1.59 report's men's college ask further ("how often a guard with 0 points … at this point of the game ends over his line"): HOT & COLD STARTS adds a player's cold 1st half (each side, the league, live at the break and before it), and the same question gets a section of its own where the play by play keeps each player's numbers by part of the game — QUIET STARTS BY PLAYER for football (yards by quarter), soccer (shots by half) and hockey (shots on goal by period; soccer's and hockey's are recorded from 1.59.1 on, so they fill in as games are read). Baseball, tennis, UFC and golf get none: no per-player part-of-game counts in baseball's summaries (and its season is out), and tennis, UFC and golf have no player line that a quiet start would mislead.

**1.67.0** builds three sections and takes one deeper, all from what is already collected (no new request): FACEOFF PACE for the NHL (on the "nothing built" list since 1.25 — `hkFoLines`; `FIX_BUILT_V` 11), and golf's ROUND CONDITIONS and COURSE HISTORY (which 1.26 left for a signed-in look — `golfConditions`, `golfHistory` — from the leaderboard and last year's board the briefing already holds); soccer's XG & COMEBACKS now splits going behind by venue, tonight's first (`cbVen` — the readers' COMEBACKS AWAY FROM HOME, now a `FIX_BUILT` alias of it). The rest of 1.67.0 adds no section: what the sports' groups show on the panel between readings comes from what a reading already gathered or worked out, kept beside the saved reading outside `pred` and never sent — REST & SCHEDULE's rest nights and each side's and key player's usual shooting for the NBA and WNBA (`rn`, `sh`, `sv`), college basketball's résumé and routs (`cb`), QUARTERBACK STARTS' tonight line (`qb`), GAME FLOW's after-two records and the goalies' saves and centres' faceoffs of the games read in full for the NHL (`hk`), PITCHING STAFF & PARK's leashes and bullpens and Real's weather words (`bbk`), SETS & TOTAL GAMES MODEL's rates and MATCH SET-UP's load (`tnr`, `tnx` — the Tennis table says where) and GAME FLOW's distance line for UFC (`uf`).

**1.68.0** builds six sections for basketball from the asks the reviews filed under names nothing read yet, all from what is already collected (no new request; `askedReadings`, each in its own try): PACE BY QUARTER (each side's possessions by quarter — men's college by half — from Real's box shared out by the play by play's shots, turnovers and trips to the line, the last part by the margin going in, the league's shares, tonight's so far), BENCH RUNS (Real's own runs made and allowed from the games read in full, and — where the play by play holds them — whether the bench or the starters were on), CLUTCH FREE THROWS (trips to the line in clutch time and what was made there against the whole game, the late ball-handlers' season percentage), LEAD PROTECTION IN CLUTCH (leads of 1–5 and 6–10 and deficits of 1–5 with ~6' left — 5' in a 40-minute game — and how they ended, the league's leaders by the lead then), TRANSITION DEFENSE (fast-break points and points off turnovers allowed, where Real's box has them — college boxes list them as 0, so the NBA and WNBA tables alone list it) and MINUTES FOR RETURNING STARTERS (a starter's minutes in his first three games back by how long he was out and whether Real named an injury, tonight's returning or just-returned starters). The play-by-play summary keeps three new parts for them from 1.68.0 on — each trip's free throws (`ft`, `fp`) and Real's runs by who was on (`rb`, from the game's box) — so BENCH RUNS' who-was-on and CLUTCH FREE THROWS' percentages fill in as games are summarised (no summary is read again: `PBP_V` unchanged) — never from a feed of Real's notable plays only, under 100 events in regulation, which PACE BY QUARTER leaves out too (`pjDense`). Every add ask under these names maps to a section (`FIX_BUILT`, `FIX_BUILT_V` 12).

**1.69.0 (e)** builds five soccer sections from the v1.68.0 report's asks and takes three deeper, all from what is already collected (no new request; `askedReadings`, each in its own try): STARTER CONFIRMATION, PLAYER COUNTS BY START & ROLE (SHOTS IN DETAIL and POSSESSION & PASSES per player), TACKLE RATE BY GAME STATE, CREATOR SPLIT and LATE SHOT-ON-TARGET SURGE; SUBSTITUTIONS adds the 2nd-half subs and bench scorers, PENALTIES & SET-PIECE TAKERS each side given and giving away a penalty in up to 20 matches, SHORT REST & ROTATION its ATTACK REFRESH. `FIX_BUILT` files the asks under them (`FIX_BUILT_V` stays 12).

**1.60** adds no section. The off-script check reads no briefing: a pre-game reading's own picks are set against four ways the game can go (each side's best quarter of results, the high- and the low-scoring games — the combos' simulation of the reading's numbers), and a sport's record of its reviewed readings switches a correction on and off by itself.

## Soccer

16 new readings, 28 existing, 4 more in 1.25 (from the score at every shot of the play by play already read, the games read in full and minute by minute — a play-by-play summary saved before 1.25 is read once more, then kept), and in 1.26 one new and three deepened (from the same boxes and summaries — no extra request, no re-read). Weather shows when Real lists it for the match (it listed the stadium, stage and referee in every match seen; weather in none). In 1.31, 4 more (the readings the misses asked for — from what was already collected, no extra request).

| Reading | Winner | Spread | Total | Team totals | Halves / periods | Other markets | Player props | Projections tab | Safer lines | Live read & 2nd look | Script's own maths |
|---|:-:|:-:|:-:|:-:|:-:|:-:|:-:|:-:|:-:|:-:|---|
| LIVE NOW (score, clock) and the game header | ● | ● | ● | ● | ● | ● | ● | ● | ● | ◉ | live tracker: every live price starts from the score and the clock |
| LIVE SITUATION (ball, down and distance, Real's insights, clutch, bonus, injuries tonight, runs) | ● |  | ● | ● | ● | ● | ● | ● |  | ◉ | live tracker: a player hurt tonight adds little or nothing more |
| **NEW** SCORING MODEL (the script's own goals model: attack / defence vs the league, home / away, game state, red cards, tonight's xG; 1.28: in-game, the model's own chances from here — each side to win, the draw, over 2.5, both teams to score) | ● | ● | ● | ● | ● | ● |  |  | ● | ◉ | blended into the projected score; live tracker "expected more"; price check; 88% cap; safer lines |
| STANDINGS / RECORDS | ● | ● |  |  |  |  |  |  |  |  |  |
| STANDINGS & STRENGTH OF SCHEDULE | ● | ● | ● |  |  |  |  |  |  | ● |  |
| REST & SCHEDULE | ● | ● | ● |  |  |  | ● | ● |  | ● |  |
| TEAM STRENGTH (season, league ranks) | ● | ● | ● | ● |  | ● |  |  |  | ● |  |
| TEAM SPLITS (home / away, last 10) | ● | ● | ● | ● | ● |  |  |  |  | ● |  |
| {TEAM} SEASON STATS (every column Real shows) | ● | ● | ● | ● |  | ● | ● | ● |  | ● |  |
| TEAM BOX AVERAGES (for and allowed) |  |  | ● | ● |  | ● | ● | ● | ● | ● | what a team-stat pick's own projection supports (corners, cards, shots, sacks…) |
| SCORING BASELINE & DATA COVERAGE | ● | ● | ● | ● |  |  |  |  | ● | ● |  |
| **NEW 1.58.3** TODAY IN THIS COMPETITION (the games of the same competition — soccer: the same competition name; other sports: the league — finished today before this one, each total and the average beside the sport's typical total; a light cross-check on the total only) |  |  | ● | ● |  |  |  |  | ● |  |  |
| DEFENSE VS POSITION |  |  |  |  |  |  | ● | ● | ● | ● |  |
| REAL POWER RATINGS (7-day, 30-day, season) | ● | ● |  |  |  |  | ● | ● |  | ● |  |
| WITH / WITHOUT (games a key player missed) | ● | ● | ● | ● |  |  | ● | ● | ● | ● |  |
| MINUTES / ICE TIME & ROLE TREND |  |  |  |  |  |  | ● | ● | ● | ● |  |
| FINISHING & KEEPING LUCK (goals vs xG) | ● |  | ● | ● |  | ● | ● |  | ● | ● |  |
| GAME FLOW (how recent games unfolded) | ● | ● | ● |  | ● | ● |  |  |  | ● |  |
| HEAD-TO-HEAD (this season and last) | ● | ● | ● |  | ● |  |  |  |  | ● |  |
| HEAD-TO-HEAD LINEUPS (who played when they last met) | ● | ● |  |  |  |  | ● |  |  | ● |  |
| MINUTE BY MINUTE (games in the same spot, scoring by stretch, live pace) | ● | ● | ● | ● | ● |  |  |  | ● | ◉ |  |
| PLAY BY PLAY (every play by period: attempts, droughts, runs, Real's play ratings) |  |  | ● | ● | ● | ● | ● | ● | ● | ◉ |  |
| REAL RATINGS, RANGES & ATTEMPTS (each stat's low / avg / high) |  |  |  |  |  |  | ● | ● | ● | ● | ranges set the spread behind script-made safer lines and the tracker |
| {SIDE} — LAST N GAMES IN FULL (period scores and box scores) | ● | ● | ● | ● | ● | ● | ● | ● | ● | ● |  |
| INJURIES / STATUS | ● | ● | ● | ● |  |  | ● | ● | ● | ◉ |  |
| LINEUP INFO (Real's confirmed line-up) | ● | ● | ● |  |  |  | ● | ● |  | ● |  |
| REAL POLLS (crowd votes) | ● |  |  |  |  |  |  |  |  | ● | the poll answers on the Polls tab |
| WHAT PEOPLE ON REAL ARE SAYING · WHAT PEOPLE SAID IN EACH SIDE'S LAST GAMES · AVAILABILITY CHATTER | ● |  |  |  |  |  | ● | ● |  | ● |  |
| KEY PLAYERS — LAST GAMES (logs, season averages, venue and vs-opponent splits) |  |  |  |  |  |  | ● | ● | ● | ● | hit rates are recounted from these logs — and, new, again at tonight's venue |
| YOUR TRACK RECORD (graded games) | ● | ● | ● | ● | ● | ● | ● | ● | ● | ● | calibration of every confidence, never past what the pick's own projection supports |
| **NEW** WEATHER, VENUE & OFFICIALS (whatever Real lists: roof, temperature, wind, stadium, referee / umpires, the occasion) |  |  | ● | ● | ● | ● | ● | ● | ● | ● |  |
| **NEW** STAKES & SETTING (play-off series state, pre-season, rankings, week; what kind of games the form came from) | ● | ● | ● |  |  |  | ● | ● |  | ● |  |
| **NEW** RESULTS PROFILE (how often games are close, lopsided, high, low; soccer: both teams to score, clean sheets, draws) |  | ● | ● | ● |  | ● |  |  | ● | ● |  |
| **NEW** TRAVEL & SCHEDULE SQUEEZE (road trips, home stands, games packed together, what comes next) | ● | ● | ● |  | ● |  | ● | ● |  | ● |  |
| **NEW** MINUTES WATCH (limits after a return, ceilings, minutes in one-sided games) |  |  |  |  |  |  | ● | ● | ● | ● |  |
| **NEW** PLAYER PROFILES (age, size, stronger foot / hand, experience) | ● |  |  |  |  |  | ● | ● |  | ● |  |
| **NEW** REAL'S PLAY TAGS (how Real labels each side's plays, and how often they score) |  |  | ● | ● |  | ● | ● | ● | ● | ◉ |  |
| **NEW** REAL'S BADGES (Real's labels on recent team and player performances) | ● |  |  |  |  |  | ● | ● |  | ● |  |
| **NEW** HOW THE SCORES CAME (Real's tags on every scoring play: set pieces, penalties, power play, empty net…) |  |  | ● | ● |  | ● | ● |  | ● | ● |  |
| **NEW** LINE-UPS, FORMATION & BENCH (confirmed XI vs the usual one, missing regulars, change of shape, the bench) | ● | ● | ● | ● |  |  | ● | ● | ● | ◉ |  |
| **NEW** SUBSTITUTIONS (when each side changes, who comes off and on; tonight's changes) |  |  |  |  | ● |  | ● | ● | ● | ◉ | live tracker: a player subbed off or sent off adds nothing more |
| **NEW** GOALS: WHEN THEY COME (quarter-hours, halves, first goal, late goals, reaction to going behind) | ● |  | ● |  | ● | ● |  |  | ● | ● |  |
| **NEW** DISCIPLINE (cards for and against, reds, tonight's referee) | ● |  | ● |  |  | ● | ● |  | ● | ● | red cards cut / lift each side's rate in the goals model and the tracker |
| **NEW** COMPETITION (league or cup, stage, two-legged ties; results and season numbers by competition, for the side and each player) | ● | ● | ● | ● |  |  | ● | ● |  | ● |  |
| **NEW** SHOTS IN DETAIL (every shot: xG, big chances, distance, headers, build-up, quarter-hours; cards and changes by minute) |  |  | ● | ● | ● | ● | ● | ● | ● | ◉ | tonight's xG nudges the live rate (never the goals themselves) |
| **NEW 1.25** XG & COMEBACKS (going behind and what followed — scored again, levelled, 2+ after; behind or ahead at 60'; **1.67: at home and away, tonight's venue first**; split by whether the side out-created the leader on xG; a side behind with 2x the leader's xG at 30–75' in the matches on file; live: tonight's xG gap) | ● | ● | ● | ● |  | ● |  |  | ● | ◉ |  |
| **NEW 1.25** TRAILING-SIDE PRESSURE (shots, on target and xG per 15 minutes by the score — behind by 2+, by 1, level, ahead by 1, by 2+ — for and against, the lift when behind, goals per 90 by state; real minutes, added time in the state it was played in; a blocked shot is a shot, not on target; live: tonight's rate in tonight's state, only while the feed's score is the game's) |  |  | ● | ● |  | ● | ● | ● | ● | ◉ |  |
| **NEW 1.25** PENALTIES & SET-PIECE TAKERS (penalties taken, scored and by whom, conceded; set-piece, penalty and header goals by scorer from Real's tags; penalty columns Real lists for the season) |  |  |  | ● |  | ● | ● | ● |  | ● |  |
| **NEW 1.25** KEEPERS VS EXPECTED (each keeper's goals conceded against the xGOT he faced — Real's xGOTA 0 beside a goal or a save is a league without xGOT, left out — saves and save rate, shots on target faced, the last five, his season log; tonight's keeper from the posted XI) | ● |  | ● | ● |  | ● | ● | ● | ● | ● |  |
| **NEW 1.26** SHOTS, XG & XA BY PLAYER (each outfield player's shots, shots on target, non-penalty xG — penalties out by the play by play, 0.76 each — and xA per 90 and his share of the team's in the matches he played; goals, assists, big chances created; minutes a start and what they give at his usual minutes; tonight's XI, bench and injury; all-zero boxes left out; live: his line tonight) |  |  |  | ● |  | ● | ● | ● | ● | ◉ |  |
| **NEW 1.26** SUBSTITUTIONS — minutes a start and off the bench (for tonight's XI or the usual eleven: full 90s, the usual exit and the earliest, an exit before half-time as likely hurt, sendings-off, minutes a start, after a quick turnaround; the regular subs' minutes, shots, xG and goals off the bench) |  |  |  |  | ● |  | ● | ● | ● | ● |  |
| **NEW 1.26** TRAILING-SIDE PRESSURE — corners by score state (each side's corners a shot from the games read in full, 4+ and 30+ shots, turning its shots per 15 by the score into corners for and against — an estimate: Real's feed has no corner plays) |  |  |  | ● |  | ● |  | ● | ● | ● |  |
| **NEW 1.26** PENALTIES & SET-PIECE TAKERS — tonight's penalty chances (the league's base rate from every match on file play by play, 15+; each side's won and conceded pulled toward it by 10 matches; each side's chance of a penalty and of one in the match; the usual taker's goals from the spot, none when the posted XI leaves him out) |  |  |  | ● |  | ● | ● | ● |  | ● |  |
| **NEW 1.31** LEADS & HOW EACH SIDE HOLDS THEM (what each side did after leading by one or by two at half-time, how often a one-goal lead was kept, the shots it allows and takes per 15 minutes ahead against level, its corners by the score, its passes when two goals up) | ● | ● | ● | ● | ● | ● | ● | ● |  | ◉ |  |
| **NEW 1.31** LATE IN A LEVEL MATCH (the last 15 minutes and added time of matches level and 0-0 at 75': shots, shots on target, xG, how often a goal comes — from the 75th minute; extra time left out) | ● |  | ● |  | ● | ● |  | ● |  | ◉ |  |
| **NEW 1.31** HALF-TIME CHANGES (how often each side changes at the break by the score, its forwards taken off when not winning, the starters it has taken off then) |  |  |  |  |  |  | ● | ● |  | ● |  |
| **NEW 1.31** CARDS BY PLAYER (each booked player's cards per 90, who of them starts tonight, the side's late cards) |  |  |  |  |  | ● | ● | ● |  |  |  |
| **NEW 1.37** POSSESSION & PASSES (each side's share of the ball and its passes, its passes by the share it gets, tonight's share from both sides' usual and its passes; each regular passer's passes per 90 by the share and scaled to tonight's; live TONIGHT) |  |  |  |  |  | ● | ● | ● |  | ◉ |  |
| **NEW 1.37** EARLY GOALS (how often each side scores and concedes in the first 15', what it did after conceding first and after conceding early, its shots, xG and goals per 15 minutes behind against level from the play by play; the league's line; TONIGHT behind early) | ● |  | ● | ● | ● | ● |  | ● |  | ◉ |  |
| **NEW 1.37** CORNERS & SHOTS (corners and shots a match, corners a shot and the share of shots off target or blocked — in all, with 60%+ of the ball and with under half — and what it allows; live TONIGHT) |  |  |  |  |  | ● |  | ● |  | ◉ |  |
| **NEW 1.37** REFEREE & LATE CARDS (tonight's referee as Real lists him and his cards a match in the two sides' matches on file against all of them; the cards a side collects from the 75th by the score then, in every match read play by play and in each side's own; TONIGHT behind late) |  |  |  |  |  | ● | ● | ● |  | ◉ |  |
| **NEW 1.44** LATE CHASE & COLLAPSE (a side behind at 70': how often it scored once or twice after it and took a point, with a forward on from the bench by then or not; 3+ goals after 70', comebacks from 3 down; a lead at 75' conceded or dropped, one-goal leads apart; the league's line; live what the side behind has put on target and who on it is booked) | ● |  | ● | ● | ● | ● |  | ● |  | ◉ |  |
| **NEW 1.44** CARDS BY SCORE & POSSESSION (cards per 90 ahead, level and behind from the play by play; cards a match with under 40% of the ball against 50%+; the league's line; live the score it is in now) |  |  |  |  |  | ● | ● | ● |  | ◉ |  |
| **NEW 1.44** SHOTS ON TARGET & SAVES (shots on target for and against, the keeper's saves by how many the other side put on target, tonight's MATCHUP, each shooter's shots on target when his side had 5+ against fewer; live) |  |  |  |  |  | ● | ● | ● |  | ◉ |  |
| **NEW 1.44** PENALTIES & SET-PIECE TAKERS — conceded lately (penalties conceded a match over the last matches, the newest against the ones before) |  |  | ● | ● |  | ● |  | ● |  |  |  |
| **NEW 1.50** RED CARDS & TEN MEN (each side's sendings-off and its opponents' in the last 20 matches read in full, with minutes and results; shots, on target and xG per 15 and goals per 90 at 11 v 11, a man down and a man up; how often a starter booked 3+ times is sent off; the league's red rate, the median minute of the first red, the goals a man down / up beside the goals model's own, the result for the side sent off by the score then; live tonight's red, the men on each side, what has happened since) | ● | ● | ● | ● |  | ● |  | ● |  | ◉ |  |
| **NEW 1.50** BOOKED STARTERS & EARLY EXITS (outfield starters who were carded against those who weren't: off before 60', at the break, sent off; starters booked before the break where the play by play names them; card-prone starters; live the booked starters still on, before 75') |  |  |  |  |  |  | ● | ● |  | ◉ |  |
| **NEW 1.50** END-OF-HALF GOALS (goals from 36' to the break for and against, by the score at 35', how often the half-time result changed after 35', goals after 80'; the league's line; live from 30' of the 1st half; timelines from period scores left out) |  |  | ● | ● | ● | ● |  | ● |  | ◉ |  |
| **NEW 1.50** CARDS BY SCORE & POSSESSION — the men on the pitch (cards per 90 at 11 v 11, a man down and a man up, each side and the league's; every side of both sides' matches by its share of the ball; live a side a man down) |  |  |  |  |  | ● |  | ● |  | ◉ |  |
| **NEW 1.50** REFEREE & LATE CARDS — the sides' totals and the referee's shift (the two sides' card totals; the referee's shift from his 3+ matches, shrunk by the matches — added to DISCIPLINE's total, never a second base; live the cards so far) |  |  |  |  |  | ● |  | ● |  | ◉ |  |
| **NEW 1.50** SHOTS ON TARGET & SAVES — the share on target (shots on target as a share of shots for and allowed over the last 10, blocked and off target from the play by play, against tonight's opponent, a shots × share cross-check — the MATCHUP stays the base) |  |  |  |  |  | ● | ● | ● |  |  |  |
| **NEW 1.50** TRAILING-SIDE PRESSURE — corners by the score (each side's corners a match by the score it spent most of the match in, last 15 and both sides pooled — Real's feed has no corner plays, so by match, not by minute) |  |  |  |  |  | ● |  | ● |  |  |  |
| **NEW 1.59** PASS SHARE BY ROLE & SHAPE (each starter's share of his side's completed passes and passes a 90, overall and by the shape played — a back three, four or five, from Real's formation — and tonight's shape once Real posts it) |  |  |  |  |  | ● | ● | ● |  |  |  |
| **NEW 1.59** CORNER SHARE (corners won and conceded by the side's share of the ball and by the opponent's level — its points a match in its other matches on file —, the match's total P25–P75, tonight's opponent's level) |  |  |  |  |  | ● |  | ● |  |  |  |
| **NEW 1.59** SHORT REST & ROTATION (goals, shots on target, shots and changes to the eleven after 3 days' rest or less against 5+, from the dates of each side's listed matches; tonight's rest) | ● |  | ● | ● |  |  | ● | ● |  |  |  |
| **NEW 1.59** XG & COMEBACKS — 3x+ the leader's xG (a side behind by its xG against the leader's — 3x+, 2x, less —: how often it scored again, 2+ more, ended level or better, won; the pool from every league on file) | ● |  | ● | ● |  | ● |  |  |  | ◉ |  |
| **NEW 1.59** HALF-TIME CHANGES — tonight's eleven (each of tonight's starters: how often he came off at the break in his starts) |  |  |  |  |  |  | ● | ● |  | ◉ |  |
| **NEW 1.59.1** QUIET STARTS BY PLAYER (a regular shooter (0.8+ shots in a 1st half) with no shot before the break: his 2nd half, his game, how often he still reached his usual game, a shot on target after the break; the league's line; live TONIGHT's quiet shooters — from each player's shots by half, recorded in the play-by-play summary from 1.59.1 on) |  |  |  |  |  |  | ● | ● |  | ◉ |  |
| **NEW 1.69** STARTER CONFIRMATION (each regular's part in his side's last 5 matches read in full — started and his minutes, on from the bench and the minute, an unused substitute, not in the squad —, his starts in the last 3 and in all, flagged ROTATED / not in the eleven last time / back in / a substitute, and tonight's eleven and bench once Real posts them) |  |  |  |  |  |  | ● | ● |  |  |  |
| **NEW 1.69** PLAYER COUNTS BY START & ROLE (SHOTS IN DETAIL and POSSESSION & PASSES taken per player: each regular outfield player's shots, shots on target, completed passes, tackles and chances created in a start — the median and P25–P75, 1+ and 2+ — and off the bench, with his minutes; tonight's eleven) |  |  |  |  |  |  | ● | ● |  |  |  |
| **NEW 1.69** TACKLE RATE BY GAME STATE (each side's top tacklers in its last 10 read in full: tackles match by match, 1+ / 2+ / 3+, how often a match with one went on to a second, per 90, by the side's share of the ball and the score at half-time — Real's box has no tackles by half; live TONIGHT) |  |  |  |  |  | ● | ● | ● |  | ◉ |  |
| **NEW 1.69** CREATOR SPLIT (each side's chances created a match and their split between defenders, midfielders and forwards; each regular creator's per 90 and share, as a starter — 1+ / 2+ a start — and off the bench, big chances created and xA; live TONIGHT) |  |  |  |  |  |  | ● | ● |  | ◉ |  |
| **NEW 1.69** LATE SHOT-ON-TARGET SURGE (by the score at 75' — 2+ down to 2+ up — the shots on target and shots a side adds from 75' to the end and the shots on target it faces, against the league's from every match on file; its usual and stand-in keepers, the shots on target each faced and his saves, tonight's keeper; live TONIGHT from 60') |  |  | ● | ● | ● | ● | ● | ● |  | ◉ |  |
| **NEW 1.69** SUBSTITUTIONS — 2nd-half subs and bench scorers (its players on at 46' or later in the last 10: goals, assists, shots on target and chances created between them a match, how often one scored or set one up; each bench player's goals off the bench) |  |  | ● | ● | ● |  | ● | ● |  |  |  |
| **NEW 1.69** PENALTIES & SET-PIECE TAKERS — given and gave away (in how many of up to 20 matches on file play by play each side was given a penalty and gave one away, taken and scored) | ● |  | ● | ● |  | ● | ● | ● |  |  |  |
| **NEW 1.69** SHORT REST & ROTATION — ATTACK REFRESH (goals, shots on target and shots in its matches with 2+ forwards new to the eleven against those with its forwards unchanged; tonight's new forwards once the eleven is posted) |  |  | ● | ● |  | ● | ● | ● |  |  |  |

## NBA

13 new readings, 30 existing, 4 more in 1.25, and in 1.26 five more and seven deepened (all from the timelines, logs and games read in full that were already collected — no extra request). Minutes caps: Real publishes none, so MINUTES WATCH infers them (minutes since a return against the usual load, the most he has played in his last 10). In 1.31, 8 more (the readings the misses asked for — from what was already collected, no extra request).

| Reading | Winner | Spread | Total | Team totals | Halves / periods | Other markets | Player props | Projections tab | Safer lines | Live read & 2nd look | Script's own maths |
|---|:-:|:-:|:-:|:-:|:-:|:-:|:-:|:-:|:-:|:-:|---|
| LIVE NOW (score, clock) and the game header | ● | ● | ● | ● | ● | ● | ● | ● | ● | ◉ | live tracker: every live price starts from the score and the clock |
| LIVE SITUATION (ball, down and distance, Real's insights, clutch, bonus, injuries tonight, runs) | ● |  | ● | ● | ● | ● | ● | ● |  | ◉ | live tracker: a player hurt tonight adds little or nothing more |
| SCORING MODEL (the script's own points model) |  | ● | ● | ● | ● |  |  |  | ● | ◉ | blended into the projected score (weights learned from graded games) |
| STANDINGS / RECORDS | ● | ● |  |  |  |  |  |  |  |  |  |
| STANDINGS & STRENGTH OF SCHEDULE | ● | ● | ● |  |  |  |  |  |  | ● |  |
| REST & SCHEDULE | ● | ● | ● |  |  |  | ● | ● |  | ● |  |
| TEAM STRENGTH (season, league ranks) | ● | ● | ● | ● |  | ● |  |  |  | ● |  |
| TEAM SPLITS (home / away, last 10) | ● | ● | ● | ● | ● |  |  |  |  | ● |  |
| {TEAM} SEASON STATS (every column Real shows) | ● | ● | ● | ● |  | ● | ● | ● |  | ● |  |
| TEAM BOX AVERAGES (for and allowed) |  |  | ● | ● |  | ● | ● | ● | ● | ● | what a team-stat pick's own projection supports (corners, cards, shots, sacks…) |
| SCORING BASELINE & DATA COVERAGE | ● | ● | ● | ● |  |  |  |  | ● | ● |  |
| **NEW 1.58.3** TODAY IN THIS COMPETITION (the games of the same competition — soccer: the same competition name; other sports: the league — finished today before this one, each total and the average beside the sport's typical total; a light cross-check on the total only) |  |  | ● | ● |  |  |  |  | ● |  |  |
| DEFENSE VS POSITION |  |  |  |  |  |  | ● | ● | ● | ● |  |
| REAL POWER RATINGS (7-day, 30-day, season) | ● | ● |  |  |  |  | ● | ● |  | ● |  |
| WITH / WITHOUT (games a key player missed) | ● | ● | ● | ● |  |  | ● | ● | ● | ● |  |
| MINUTES / ICE TIME & ROLE TREND |  |  |  |  |  |  | ● | ● | ● | ● |  |
| PACE & EFFICIENCY (per 100 possessions, four factors) |  | ● | ● | ● |  |  | ● | ● | ● | ● |  |
| SHOT PROFILE (shot charts: zones for and allowed) |  |  | ● | ● |  |  | ● | ● | ● | ◉ |  |
| GAME FLOW (how recent games unfolded) | ● | ● | ● |  | ● | ● |  |  |  | ● |  |
| HEAD-TO-HEAD (this season and last) | ● | ● | ● |  | ● |  |  |  |  | ● |  |
| HEAD-TO-HEAD LINEUPS (who played when they last met) | ● | ● |  |  |  |  | ● |  |  | ● |  |
| MINUTE BY MINUTE (games in the same spot, scoring by stretch, live pace) | ● | ● | ● | ● | ● |  |  |  | ● | ◉ |  |
| PLAY BY PLAY (every play by period: attempts, droughts, runs, Real's play ratings) |  |  | ● | ● | ● | ● | ● | ● | ● | ◉ |  |
| REAL RATINGS, RANGES & ATTEMPTS (each stat's low / avg / high) |  |  |  |  |  |  | ● | ● | ● | ● | ranges set the spread behind script-made safer lines and the tracker |
| {SIDE} — LAST N GAMES IN FULL (period scores and box scores) | ● | ● | ● | ● | ● | ● | ● | ● | ● | ● |  |
| INJURIES / STATUS | ● | ● | ● | ● |  |  | ● | ● | ● | ◉ |  |
| LINEUP INFO (Real's confirmed line-up) | ● | ● | ● |  |  |  | ● | ● |  | ● |  |
| REAL POLLS (crowd votes) | ● |  |  |  |  |  |  |  |  | ● | the poll answers on the Polls tab |
| WHAT PEOPLE ON REAL ARE SAYING · WHAT PEOPLE SAID IN EACH SIDE'S LAST GAMES · AVAILABILITY CHATTER | ● |  |  |  |  |  | ● | ● |  | ● |  |
| KEY PLAYERS — LAST GAMES (logs, season averages, venue and vs-opponent splits) |  |  |  |  |  |  | ● | ● | ● | ● | hit rates are recounted from these logs — and, new, again at tonight's venue |
| YOUR TRACK RECORD (graded games) | ● | ● | ● | ● | ● | ● | ● | ● | ● | ● | calibration of every confidence, never past what the pick's own projection supports |
| **NEW** WEATHER, VENUE & OFFICIALS (whatever Real lists: roof, temperature, wind, stadium, referee / umpires, the occasion) |  |  | ● | ● | ● | ● | ● | ● | ● | ● |  |
| **NEW** STAKES & SETTING (play-off series state, pre-season, rankings, week; what kind of games the form came from) | ● | ● | ● |  |  |  | ● | ● |  | ● |  |
| **NEW** RESULTS PROFILE (how often games are close, lopsided, high, low; soccer: both teams to score, clean sheets, draws) |  | ● | ● | ● |  | ● |  |  | ● | ● |  |
| **NEW** TRAVEL & SCHEDULE SQUEEZE (road trips, home stands, games packed together, what comes next) | ● | ● | ● |  | ● |  | ● | ● |  | ● |  |
| **NEW** MINUTES WATCH (limits after a return, ceilings, minutes in one-sided games) |  |  |  |  |  |  | ● | ● | ● | ● |  |
| **NEW** PLAYER PROFILES (age, size, stronger foot / hand, experience) | ● |  |  |  |  |  | ● | ● |  | ● |  |
| **NEW** REAL'S PLAY TAGS (how Real labels each side's plays, and how often they score) |  |  | ● | ● |  | ● | ● | ● | ● | ◉ |  |
| **NEW** REAL'S BADGES (Real's labels on recent team and player performances) | ● |  |  |  |  |  | ● | ● |  | ● |  |
| **NEW** STARTERS, BENCH & ROTATION (usual five vs tonight's, bench share, depth) | ● | ● | ● |  |  |  | ● | ● | ● | ◉ |  |
| **NEW** THREES, FREE THROWS & WHERE POINTS COME FROM (three-point volume and swing, FT rate, fouls, paint / fast break / second chance) |  | ● | ● | ● |  | ● | ● | ● | ● | ● |  |
| **NEW** CLOSE GAMES (record when tight late, when up or down 10+ after three quarters) | ● | ● | ● |  |  | ● |  |  |  | ● |  |
| **NEW** CLUTCH TIME, ASSISTED BASKETS & SHOT RANGE (last 5 minutes within 5, who takes those shots, rim / mid-range / three) | ● |  | ● |  |  | ● | ● | ● | ● | ◉ |  |
| **NEW** FOUL TROUBLE RIGHT NOW (live) |  |  | ● |  |  |  | ● | ● | ● | ◉ | live tracker: a player who has fouled out adds nothing more |
| **NEW 1.25** HALVES & LEAD SWINGS (1st half against 2nd, leads at the half kept or given back, a big lead after the 3rd quarter, the 2nd half when behind; live: tonight's score at the half against the games that stood the same) | ● | ● | ● | ● | ● |  |  |  |  | ◉ |  |
| **NEW 1.25** MINUTES BY GAME SCRIPT (each key player's minutes in wins and losses by 20+ and in games within 6 at the end and at the half; the starters' and the bench's minutes in close games and blowouts) |  |  |  |  |  |  | ● | ● | ● | ● |  |
| **NEW 1.25** THREE-POINT VARIANCE & FREE THROWS (3P% game by game, how often a side goes cold and its record and scoring then, threes' share of its points; free-throw attempts drawn and conceded game by game, the made a game beside them — 1.27) |  | ● | ● | ● |  | ● |  | ● | ● | ● |  |
| **NEW 1.25** STEALS & ASSISTS SPREAD (each player's share of the team's steals and assists in the games he played of those read in full, who of them is out tonight) |  |  |  |  |  | ● | ● | ● | ● | ● |  |
| **NEW 1.26** SCORING MODEL — one-sided-game chance (one side 15+ ahead after the 3rd quarter: the model's projected margin at that point blended with both sides' timelines; live: from here, before the ¾ mark) |  | ● | ● |  | ● |  | ● | ● |  | ◉ | kept as `d.model.blow` for MINUTES BY GAME SCRIPT's "about N tonight" |
| **NEW 1.26** MINUTES BY GAME SCRIPT — after the 3rd quarter (each key player's and the starters' minutes within 6 and 15+ either way after the 3rd quarter, overtime games left out; "about N tonight" at the one-sided-game chance; college boxes with no starter marked: the top five by minutes) |  |  |  |  |  |  | ● | ● | ● | ● |  |
| **NEW 1.26** MINUTES FROM HERE (live: each key player's minutes so far and what the clock, the margin and his fouls leave him — foul trouble, garbage time, a short night) |  |  |  |  |  |  | ● | ● | ● | ◉ |  |
| **NEW 1.26** FOUL LOAD (fouls per 36, how often a player reaches foul trouble and the minutes it costs him; his norm beside FOUL TROUBLE RIGHT NOW live) |  |  |  |  |  |  | ● | ● | ● | ● |  |
| **NEW 1.26** WITH / WITHOUT — role split (a player out tonight with no game without him on file: his minutes shared by position and room, what it covers of his points, rebounds and assists) |  |  |  | ● |  |  | ● | ● | ● | ● |  |
| **NEW 1.26** REBOUND & ASSIST CHANCES (tonight's rebound chances and made baskets against each side's usual; each player's share of the boards and assists on the floor, from the players' rows) |  |  |  |  |  | ● | ● | ● | ● | ● |  |
| **NEW 1.26** SHOOTING VS VOLUME (each scorer's shots and free throws a minute, his % pulled toward the league's, a volume line at his minutes with the opponent's free-throw factor; hot / cold / more or fewer shots lately) |  |  |  |  |  |  | ● | ● | ● | ● |  |
| **NEW 1.26** THIN-SAMPLE PLAYERS (a player with under 5 games or 80 minutes read in full: his position group's per 36 blended with his own, minutes from the side's starter at his position when he starts tonight) |  |  |  |  |  |  | ● | ● | ● | ● |  |
| **NEW 1.26** THREE-POINT VARIANCE & FREE THROWS — expected threes (tonight's threes for each side: tries from both sides, its % shrunk toward the league's, what the other side allows counted for little; the 10th–90th percentile range) |  |  | ● | ● |  | ● |  | ● | ● | ● |  |
| **NEW 1.26** HALVES & LEAD SWINGS — routs and the league line (in a side's wins and losses by 15+, the share of the final margin there at the half and after the 1st quarter; every NBA game on file: a 10+ lead at the half and a 15+ lead after the 3rd quarter — what came next — and the half-time share of the final margin) | ● | ● |  |  | ● |  |  |  |  | ● |  |
| **NEW 1.26** PACE & EFFICIENCY — MATCHUP (possessions from both sides' pace by venue, each offence against the other's defence, ratings adjusted for the opponents' records when 6+ are known, turnovers, points off them and free throws expected — tried, and made at each side's FT% (1.27: the made ones are team_stats' free throws, as Real's box counts them), halves from the timelines, beside the SCORING MODEL) |  | ● | ● | ● | ● | ● | ● | ● |  | ● |  |
| **NEW 1.26** REST & SCHEDULE — rest nights (on a back-to-back's second night or a 3rd game in 4 nights: each key player's record on such nights this season — played, rested, hurt — his minutes there and a rest risk) |  |  |  |  |  |  | ● | ● |  | ● |  |
| **NEW 1.31** SECOND HALF AFTER THE FIRST (after a slow start of its own or a low-scoring 1st half, what each side's 2nd half did; what a 15+ lead at the half became; the 4th quarter by the score going in; the league's line at 60+ games on file; live TONIGHT at the break) | ● | ● | ● | ● | ● |  |  | ● |  | ◉ |  |
| **NEW 1.31** RUNS & BIG QUARTERS (how often each side wins or loses a quarter by 10+, its biggest unanswered runs and its biggest net swing within 6 minutes, made and allowed, from the play by play; the league's lines; live TONIGHT) | ● | ● |  |  | ● |  |  | ● |  | ◉ |  |
| **NEW 1.31** FRONTCOURT, BOARDS & ROTATION (rebounds for and against and the game's total, each big's minutes and share of the boards, the guards' share, the backup big and how often it changed hands, a big's boards with and without the other, where a missing big's boards went) |  |  |  |  |  | ● | ● | ● |  | ● |  |
| **NEW 1.31** FOULS & FREE THROWS FOR AND AGAINST (fouls committed and drawn, free throws tried for and against, by the margin, what a 10+ free-throw edge did, the game's total fouls, the MATCHUP line; live the pace so far) |  | ● | ● | ● |  | ● | ● | ● |  | ◉ |  |
| **NEW 1.31** WHO SCORES WHEN THE TEAM SHOOTS WELL (each regular's points and share in the side's best-shooting third of its games against the rest) |  |  |  | ● |  |  | ● | ● |  |  |  |
| **NEW 1.31** SCORING FLOOR (each side's 10th / 25th percentile and lowest games, against the stingiest defences it faced and against ranked sides) |  |  | ● | ● |  |  |  | ● | ● |  |  |
| **NEW 1.31** RETURN FROM TIME OFF (minutes in the first, second and third game back after missing 2+, together and for each key player; the minutes teammates give back) |  |  |  |  |  |  | ● | ● |  |  |  |
| **NEW 1.31** SHOT SHARE TONIGHT (live: each player's makes and tries, his share of the shots and his shooting against his usual; cold shooters, and who takes more of the shots) |  |  |  |  |  |  | ● | ● |  | ◉ |  |
| **NEW 1.37** BLOWOUTS & DROUGHTS (the 2nd half after a 20+ margin at the half; how much the scoring slows once a lead passes 25; what a side down 30+ scores from there; how often a side goes dry right after a 10+ run of its own or the other side's; the league's line at 40+ games on file; live TONIGHT) |  | ● | ● | ● | ● |  |  | ● |  | ◉ |  |
| **NEW 1.44** FIRST QUARTERS (how often each side is ahead, level or behind after the 1st quarter and what it went on to do; regulation's total after a fast or slow start against four times the pace — a fast start runs back toward the usual; the league's line at 60+ games on file; live TONIGHT) | ● | ● | ● | ● | ● |  |  | ● |  | ◉ |  |
| **NEW 1.44** HOT & COLD STARTS (how a 1st half far above or below the usual from three and from the field carried into the 2nd half — the share of the gap still there after the break; a player's hot 1st half against his usual 2nd half, from play-by-play summaries saved since 1.44; **1.59.1**: a player's cold 1st half — 2 points or fewer, or under 30% of his usual — against his other games: his 2nd half, his game, how often he still reached his usual game, whether he kept shooting; the league's line; live TONIGHT, and tonight's cold scorers at the break or before it) |  |  | ● | ● | ● |  | ● | ● |  | ◉ |  |
| **NEW 1.44** LATE LEADS & OVERTIME (how often a 5–7-point lead late was gone by the end of regulation, how often a game went to overtime by the margin then, what an overtime adds; the league's line; live: a close game in the last 12 minutes) | ● | ● | ● | ● |  | ● |  | ● |  | ◉ |  |
| **NEW 1.44** ROTATION LATELY (who started each of the last 3 against the games before, new to the five or out of it, minutes moved by 6+, the rotation after a week or more off, days since the last game, tonight's five) |  |  |  |  |  |  | ● | ● |  | ● |  |
| **NEW 1.44** POINT SOURCES & SHOT SHARE (each regular's share of the side's shots, also in its lowest-scoring third; points from free throws and threes, how much two big nights make, the median, how steady his shots are; points and minutes in 15+ wins against close games) |  | ● | ● | ● |  |  | ● | ● |  |  |  |
| **NEW 1.44** PLAYERS HOME & AWAY (each key player's last 20 games at home and away: points, rebounds, assists, threes and minutes, the biggest gaps first) |  |  |  |  |  |  | ● | ● |  |  |  |
| **NEW 1.44** TURNOVER BATTLE & SLOW FOES (turnovers for and against, the battle and what it did then, points off turnovers, the share that were steals, the MATCHUP from tonight's opponent's steals; scoring and game totals against slow opponents; live the turnovers so far) |  | ● | ● | ● |  | ● | ● | ● |  | ◉ |  |
| **NEW 1.44** FOULS & FREE THROWS FOR AND AGAINST — made 15+ and the officials (how often each side made 15+ free throws and what it made in its losses and wins by 10+ against games within 9; tonight's officials where Real names them, and the fouls a game in the two sides' games each worked) |  | ● | ● | ● |  | ● | ● | ● |  |  |  |
| **NEW 1.44** FRONTCOURT, BOARDS & ROTATION — the rebound MATCHUP (each side's rebounds against what the other allows; the minutes beside a big's boards with and without the other) |  |  |  |  |  | ● | ● | ● |  |  |  |
| **NEW 1.50** SECOND QUARTERS & BENCH UNITS (the 2nd quarter won or lost by 8+ against the other parts and the lead at the half after one; bench points for and against, the 2nd quarter by the bench battle, a bench MATCHUP; the league's line; live tonight's 2nd quarter and bench points) |  | ● | ● |  | ● |  | ● | ● |  | ◉ |  |
| **NEW 1.50** SHORT-HANDED USAGE (each regular's points, shots, per-36 rates and minutes in games with 2+ regulars out against games with none; who is listed out tonight) |  |  |  | ● |  |  | ● | ● |  |  |  |
| **NEW 1.50** HOME & ROAD SCORING (the last 20 at home and away — record, scored, allowed, total; a venue MATCHUP; the league's home edge — a nudge on SCORING MODEL's team totals, never their start) | ● | ● | ● | ● |  |  |  | ● |  |  |  |
| **NEW 1.50** FOUL TROUBLE & MINUTES (starters with 4+ fouls — NBA / WNBA 5+ —, their minutes then and who got them against games every regular played; how often each side gave up or drew 20+ free-throw tries — NBA 30+, WNBA 25+) |  |  |  |  |  | ● | ● | ● |  |  |  |
| **NEW 1.50** FORM BY OPPONENT LEVEL (the last 15 against peers, stronger and weaker sides — each opponent by its win share in its other games on file; college sets apart 15+ losses to power-conference sides) | ● | ● |  |  |  |  |  |  |  |  |  |
| **NEW 1.50** MINUTES SWINGS (each regular's minutes spread, how often he fell under 60% of his average — all games and the last 6 — and why: a rout, his fouls or neither; his minutes in 15+ wins and losses against close games) |  |  |  |  |  |  | ● | ● | ● |  |  |
| **NEW 1.50** HOT SHOOTING BY SOURCE (1st halves well above the side's usual, led by threes against led by twos and the line, and what the 2nd half did; the league's line; live tonight's points by source) |  |  | ● | ● | ● |  |  | ● |  | ◉ |  |
| **NEW 1.50** HOT HANDS TONIGHT (live only: players 20%+ ahead of their usual points a minute, whether their shots are rising, and from the log how often each reached tonight's threes or points and how high he finished) |  |  |  |  |  |  | ● | ● |  | ◉ |  |
| **NEW 1.50** SCORING TREND (regulars whose last 2 moved 25%+ and 3+ points from the games before, or whose scoring was already falling, with their shots and minutes beside) |  |  |  |  |  |  | ● | ● |  |  |  |
| **NEW 1.50** ROTATION LATELY — deep-bench spikes (a player usually under 10 minutes who played 18+ in the last 5, and whose minutes fell that game) |  |  |  |  |  |  | ● | ● |  |  |  |
| **NEW 1.50** FOULS & FREE THROWS FOR AND AGAINST — the trend (fouls and the game's total fouls over the last 5 against the 5 before) |  |  |  |  |  | ● |  | ● |  |  |  |
| **NEW 1.59** BLOWOUT BENCH, THREES & WHISTLES (each side's games read in full by the final margin — won by 20+, lost by 20+, within 10: its starters' minutes, how many players got 10+, the bench's points, minutes and threes, the assisted share of its baskets, both sides' fouls; the players whose minutes move most with the margin; live at a 15+ margin, tonight's bench and fouls) | ● | ● |  | ● |  | ● | ● | ● |  | ◉ |  |
| **NEW 1.59** OFFENSIVE REBOUND RATE (the share of its own misses each side takes back and of the other side's misses it gives up, its rebounds P25–P75, a MATCHUP for each side's rebounds; live tonight's) |  |  |  |  |  | ● | ● | ● |  | ◉ |  |
| **NEW 1.59** SHORT-HANDED FATIGUE (each half's score with 2+ of a side's top three scorers out against all three on, 2nd-half quarters lost by 10+, and what it did after trailing by 10+ at the half; who of the three is listed out tonight) | ● | ● | ● | ● | ● |  |  | ● |  |  |  |
| **NEW 1.59** STAR USAGE VS DEFENSE (each side's top scorer against the stingiest third of the defences on file — by what each allows in its other games — against the rest: points, shots, minutes, big nights; tonight's defence's place and its listed-out regulars) | ● |  |  |  |  |  | ● | ● |  |  |  |
| **NEW 1.68** PACE BY QUARTER (each side's possessions by quarter — Real's box's possessions shared out by each part's shots, turnovers and trips to the line, both sides —, the 4th by the margin after three, a MATCHUP, the league's share of regulation's possessions by quarter and the last part's by the margin; live tonight's possessions by quarter so far) |  |  | ● | ● | ● |  |  | ● |  | ◉ |  |
| **NEW 1.68** BENCH RUNS (Real's own runs made and allowed in the games read in full — how often, by the quarter they began in, the biggest —, and where the play by play holds them whether its bench or its starters were on and the bench's share of the runs' points; the league's; live tonight's runs and who was on) |  | ● |  |  | ● |  |  |  |  | ◉ |  |
| **NEW 1.68** CLUTCH FREE THROWS (what each side and its opponents made at the line in clutch time — the last 5 minutes or overtime within 5 — against their whole game, its late ball-handlers' season free-throw percentage from their logs; the league's; live tonight's in clutch time) | ● | ● | ● |  |  |  |  |  |  | ◉ |  |
| **NEW 1.68** LEAD PROTECTION IN CLUTCH (each side's leads of 1–5 and 6–10 and deficits of 1–5 with ~6' left, how often it won — overtime counted — and what the margin did to the end of regulation; the league's leaders' record by the lead then; live tonight's lead against the league's at the same point) | ● | ● |  |  |  |  |  |  |  | ◉ |  |
| **NEW 1.68** TRANSITION DEFENSE (where Real's box has fast-break points and points off turnovers (college boxes list them as 0): what each side allows on the fast break and off its own turnovers, a turnover's cost, its fast-break defence in its high-turnover games, a MATCHUP; live tonight's so far against each defence's usual by now) |  |  | ● | ● |  |  |  |  |  | ◉ |  |
| **NEW 1.68** MINUTES FOR RETURNING STARTERS (from the key players' logs: a starter's minutes in his first three games back after missing 2+, by how long he was out and whether Real named an injury, how often he started on return; each recent return, and tonight's — a starter out lately and not listed out, or a game or two back — by the row for his absence's length only, 3+ returns: RETURN FROM TIME OFF's figure is the one for MIN) |  |  |  |  |  |  | ● | ● |  |  |  |
| **NEW 1.59** BLOWOUTS & DROUGHTS — after first going 20+ up (each side's points a minute from the moment it first led by 20 in regulation, and the other side's, against their usual) |  |  | ● | ● | ● |  |  | ● |  | ◉ |  |

## WNBA

13 new readings, 30 existing, 4 more in 1.25, and in 1.26 five more and seven deepened (all from the timelines, logs and games read in full that were already collected — no extra request). Minutes caps: Real publishes none, so MINUTES WATCH infers them (minutes since a return against the usual load, the most he has played in his last 10). In 1.31, 8 more (the readings the misses asked for — from what was already collected, no extra request).

| Reading | Winner | Spread | Total | Team totals | Halves / periods | Other markets | Player props | Projections tab | Safer lines | Live read & 2nd look | Script's own maths |
|---|:-:|:-:|:-:|:-:|:-:|:-:|:-:|:-:|:-:|:-:|---|
| LIVE NOW (score, clock) and the game header | ● | ● | ● | ● | ● | ● | ● | ● | ● | ◉ | live tracker: every live price starts from the score and the clock |
| LIVE SITUATION (ball, down and distance, Real's insights, clutch, bonus, injuries tonight, runs) | ● |  | ● | ● | ● | ● | ● | ● |  | ◉ | live tracker: a player hurt tonight adds little or nothing more |
| SCORING MODEL (the script's own points model) |  | ● | ● | ● | ● |  |  |  | ● | ◉ | blended into the projected score (weights learned from graded games) |
| STANDINGS / RECORDS | ● | ● |  |  |  |  |  |  |  |  |  |
| STANDINGS & STRENGTH OF SCHEDULE | ● | ● | ● |  |  |  |  |  |  | ● |  |
| REST & SCHEDULE | ● | ● | ● |  |  |  | ● | ● |  | ● |  |
| TEAM STRENGTH (season, league ranks) | ● | ● | ● | ● |  | ● |  |  |  | ● |  |
| TEAM SPLITS (home / away, last 10) | ● | ● | ● | ● | ● |  |  |  |  | ● |  |
| {TEAM} SEASON STATS (every column Real shows) | ● | ● | ● | ● |  | ● | ● | ● |  | ● |  |
| TEAM BOX AVERAGES (for and allowed) |  |  | ● | ● |  | ● | ● | ● | ● | ● | what a team-stat pick's own projection supports (corners, cards, shots, sacks…) |
| SCORING BASELINE & DATA COVERAGE | ● | ● | ● | ● |  |  |  |  | ● | ● |  |
| **NEW 1.58.3** TODAY IN THIS COMPETITION (the games of the same competition — soccer: the same competition name; other sports: the league — finished today before this one, each total and the average beside the sport's typical total; a light cross-check on the total only) |  |  | ● | ● |  |  |  |  | ● |  |  |
| DEFENSE VS POSITION |  |  |  |  |  |  | ● | ● | ● | ● |  |
| REAL POWER RATINGS (7-day, 30-day, season) | ● | ● |  |  |  |  | ● | ● |  | ● |  |
| WITH / WITHOUT (games a key player missed) | ● | ● | ● | ● |  |  | ● | ● | ● | ● |  |
| MINUTES / ICE TIME & ROLE TREND |  |  |  |  |  |  | ● | ● | ● | ● |  |
| PACE & EFFICIENCY (per 100 possessions, four factors) |  | ● | ● | ● |  |  | ● | ● | ● | ● |  |
| SHOT PROFILE (shot charts: zones for and allowed) |  |  | ● | ● |  |  | ● | ● | ● | ◉ |  |
| GAME FLOW (how recent games unfolded) | ● | ● | ● |  | ● | ● |  |  |  | ● |  |
| HEAD-TO-HEAD (this season and last) | ● | ● | ● |  | ● |  |  |  |  | ● |  |
| HEAD-TO-HEAD LINEUPS (who played when they last met) | ● | ● |  |  |  |  | ● |  |  | ● |  |
| MINUTE BY MINUTE (games in the same spot, scoring by stretch, live pace) | ● | ● | ● | ● | ● |  |  |  | ● | ◉ |  |
| PLAY BY PLAY (every play by period: attempts, droughts, runs, Real's play ratings) |  |  | ● | ● | ● | ● | ● | ● | ● | ◉ |  |
| REAL RATINGS, RANGES & ATTEMPTS (each stat's low / avg / high) |  |  |  |  |  |  | ● | ● | ● | ● | ranges set the spread behind script-made safer lines and the tracker |
| {SIDE} — LAST N GAMES IN FULL (period scores and box scores) | ● | ● | ● | ● | ● | ● | ● | ● | ● | ● |  |
| INJURIES / STATUS | ● | ● | ● | ● |  |  | ● | ● | ● | ◉ |  |
| LINEUP INFO (Real's confirmed line-up) | ● | ● | ● |  |  |  | ● | ● |  | ● |  |
| REAL POLLS (crowd votes) | ● |  |  |  |  |  |  |  |  | ● | the poll answers on the Polls tab |
| WHAT PEOPLE ON REAL ARE SAYING · WHAT PEOPLE SAID IN EACH SIDE'S LAST GAMES · AVAILABILITY CHATTER | ● |  |  |  |  |  | ● | ● |  | ● |  |
| KEY PLAYERS — LAST GAMES (logs, season averages, venue and vs-opponent splits) |  |  |  |  |  |  | ● | ● | ● | ● | hit rates are recounted from these logs — and, new, again at tonight's venue |
| YOUR TRACK RECORD (graded games) | ● | ● | ● | ● | ● | ● | ● | ● | ● | ● | calibration of every confidence, never past what the pick's own projection supports |
| **NEW** WEATHER, VENUE & OFFICIALS (whatever Real lists: roof, temperature, wind, stadium, referee / umpires, the occasion) |  |  | ● | ● | ● | ● | ● | ● | ● | ● |  |
| **NEW** STAKES & SETTING (play-off series state, pre-season, rankings, week; what kind of games the form came from) | ● | ● | ● |  |  |  | ● | ● |  | ● |  |
| **NEW** RESULTS PROFILE (how often games are close, lopsided, high, low; soccer: both teams to score, clean sheets, draws) |  | ● | ● | ● |  | ● |  |  | ● | ● |  |
| **NEW** TRAVEL & SCHEDULE SQUEEZE (road trips, home stands, games packed together, what comes next) | ● | ● | ● |  | ● |  | ● | ● |  | ● |  |
| **NEW** MINUTES WATCH (limits after a return, ceilings, minutes in one-sided games) |  |  |  |  |  |  | ● | ● | ● | ● |  |
| **NEW** PLAYER PROFILES (age, size, stronger foot / hand, experience) | ● |  |  |  |  |  | ● | ● |  | ● |  |
| **NEW** REAL'S PLAY TAGS (how Real labels each side's plays, and how often they score) |  |  | ● | ● |  | ● | ● | ● | ● | ◉ |  |
| **NEW** REAL'S BADGES (Real's labels on recent team and player performances) | ● |  |  |  |  |  | ● | ● |  | ● |  |
| **NEW** STARTERS, BENCH & ROTATION (usual five vs tonight's, bench share, depth) | ● | ● | ● |  |  |  | ● | ● | ● | ◉ |  |
| **NEW** THREES, FREE THROWS & WHERE POINTS COME FROM (three-point volume and swing, FT rate, fouls, paint / fast break / second chance) |  | ● | ● | ● |  | ● | ● | ● | ● | ● |  |
| **NEW** CLOSE GAMES (record when tight late, when up or down 10+ after three quarters) | ● | ● | ● |  |  | ● |  |  |  | ● |  |
| **NEW** CLUTCH TIME, ASSISTED BASKETS & SHOT RANGE (last 5 minutes within 5, who takes those shots, rim / mid-range / three) | ● |  | ● |  |  | ● | ● | ● | ● | ◉ |  |
| **NEW** FOUL TROUBLE RIGHT NOW (live) |  |  | ● |  |  |  | ● | ● | ● | ◉ | live tracker: a player who has fouled out adds nothing more |
| **NEW 1.25** HALVES & LEAD SWINGS (1st half against 2nd, leads at the half kept or given back, a big lead after the 3rd quarter, the 2nd half when behind; live: tonight's score at the half against the games that stood the same) | ● | ● | ● | ● | ● |  |  |  |  | ◉ |  |
| **NEW 1.25** MINUTES BY GAME SCRIPT (each key player's minutes in wins and losses by 20+ and in games within 6 at the end and at the half; the starters' and the bench's minutes in close games and blowouts) |  |  |  |  |  |  | ● | ● | ● | ● |  |
| **NEW 1.25** THREE-POINT VARIANCE & FREE THROWS (3P% game by game, how often a side goes cold and its record and scoring then, threes' share of its points; free-throw attempts drawn and conceded game by game, the made a game beside them — 1.27) |  | ● | ● | ● |  | ● |  | ● | ● | ● |  |
| **NEW 1.25** STEALS & ASSISTS SPREAD (each player's share of the team's steals and assists in the games he played of those read in full, who of them is out tonight) |  |  |  |  |  | ● | ● | ● | ● | ● |  |
| **NEW 1.26** SCORING MODEL — one-sided-game chance (one side 15+ ahead after the 3rd quarter: the model's projected margin at that point blended with both sides' timelines; live: from here, before the ¾ mark) |  | ● | ● |  | ● |  | ● | ● |  | ◉ | kept as `d.model.blow` for MINUTES BY GAME SCRIPT's "about N tonight" |
| **NEW 1.26** MINUTES BY GAME SCRIPT — after the 3rd quarter (each key player's and the starters' minutes within 6 and 15+ either way after the 3rd quarter, overtime games left out; "about N tonight" at the one-sided-game chance; college boxes with no starter marked: the top five by minutes) |  |  |  |  |  |  | ● | ● | ● | ● |  |
| **NEW 1.26** MINUTES FROM HERE (live: each key player's minutes so far and what the clock, the margin and his fouls leave him — foul trouble, garbage time, a short night) |  |  |  |  |  |  | ● | ● | ● | ◉ |  |
| **NEW 1.26** FOUL LOAD (fouls per 36, how often a player reaches foul trouble and the minutes it costs him; his norm beside FOUL TROUBLE RIGHT NOW live) |  |  |  |  |  |  | ● | ● | ● | ● |  |
| **NEW 1.26** WITH / WITHOUT — role split (a player out tonight with no game without him on file: his minutes shared by position and room, what it covers of his points, rebounds and assists) |  |  |  | ● |  |  | ● | ● | ● | ● |  |
| **NEW 1.26** REBOUND & ASSIST CHANCES (tonight's rebound chances and made baskets against each side's usual; each player's share of the boards and assists on the floor, from the players' rows) |  |  |  |  |  | ● | ● | ● | ● | ● |  |
| **NEW 1.26** SHOOTING VS VOLUME (each scorer's shots and free throws a minute, his % pulled toward the league's, a volume line at his minutes with the opponent's free-throw factor; hot / cold / more or fewer shots lately) |  |  |  |  |  |  | ● | ● | ● | ● |  |
| **NEW 1.26** THIN-SAMPLE PLAYERS (a player with under 5 games or 80 minutes read in full: his position group's per 36 blended with his own, minutes from the side's starter at his position when he starts tonight) |  |  |  |  |  |  | ● | ● | ● | ● |  |
| **NEW 1.26** THREE-POINT VARIANCE & FREE THROWS — expected threes (tonight's threes for each side: tries from both sides, its % shrunk toward the league's, what the other side allows counted for little; the 10th–90th percentile range) |  |  | ● | ● |  | ● |  | ● | ● | ● |  |
| **NEW 1.26** HALVES & LEAD SWINGS — routs and the league line (in a side's wins and losses by 15+, the share of the final margin there at the half and after the 1st quarter; every WNBA game on file: a 10+ lead at the half and a 15+ lead after the 3rd quarter — what came next — and the half-time share of the final margin) | ● | ● |  |  | ● |  |  |  |  | ● |  |
| **NEW 1.26** PACE & EFFICIENCY — MATCHUP (possessions from both sides' pace by venue, each offence against the other's defence, ratings adjusted for the opponents' records when 6+ are known, turnovers, points off them and free throws expected — tried, and made at each side's FT% (1.27: the made ones are team_stats' free throws, as Real's box counts them), halves from the timelines, beside the SCORING MODEL) |  | ● | ● | ● | ● | ● | ● | ● |  | ● |  |
| **NEW 1.26** REST & SCHEDULE — rest nights (on a back-to-back's second night or a 3rd game in 4 nights: each key player's record on such nights this season — played, rested, hurt — his minutes there and a rest risk) |  |  |  |  |  |  | ● | ● |  | ● |  |
| **NEW 1.31** SECOND HALF AFTER THE FIRST (after a slow start of its own or a low-scoring 1st half, what each side's 2nd half did; what a 15+ lead at the half became; the 4th quarter by the score going in; the league's line at 60+ games on file; live TONIGHT at the break) | ● | ● | ● | ● | ● |  |  | ● |  | ◉ |  |
| **NEW 1.31** RUNS & BIG QUARTERS (how often each side wins or loses a quarter by 10+, its biggest unanswered runs and its biggest net swing within 5 minutes, made and allowed, from the play by play; the league's lines; live TONIGHT) | ● | ● |  |  | ● |  |  | ● |  | ◉ |  |
| **NEW 1.31** FRONTCOURT, BOARDS & ROTATION (rebounds for and against and the game's total, each big's minutes and share of the boards, the guards' share, the backup big and how often it changed hands, a big's boards with and without the other, where a missing big's boards went) |  |  |  |  |  | ● | ● | ● |  | ● |  |
| **NEW 1.31** FOULS & FREE THROWS FOR AND AGAINST (fouls committed and drawn, free throws tried for and against, by the margin, what a 10+ free-throw edge did, the game's total fouls, the MATCHUP line; live the pace so far) |  | ● | ● | ● |  | ● | ● | ● |  | ◉ |  |
| **NEW 1.31** WHO SCORES WHEN THE TEAM SHOOTS WELL (each regular's points and share in the side's best-shooting third of its games against the rest) |  |  |  | ● |  |  | ● | ● |  |  |  |
| **NEW 1.31** SCORING FLOOR (each side's 10th / 25th percentile and lowest games, against the stingiest defences it faced and against ranked sides) |  |  | ● | ● |  |  |  | ● | ● |  |  |
| **NEW 1.31** RETURN FROM TIME OFF (minutes in the first, second and third game back after missing 2+, together and for each key player; the minutes teammates give back) |  |  |  |  |  |  | ● | ● |  |  |  |
| **NEW 1.31** SHOT SHARE TONIGHT (live: each player's makes and tries, his share of the shots and his shooting against his usual; cold shooters, and who takes more of the shots) |  |  |  |  |  |  | ● | ● |  | ◉ |  |
| **NEW 1.37** BLOWOUTS & DROUGHTS (the 2nd half after a 20+ margin at the half; how much the scoring slows once a lead passes 25; what a side down 30+ scores from there; how often a side goes dry right after a 10+ run of its own or the other side's; the league's line at 40+ games on file; live TONIGHT) |  | ● | ● | ● | ● |  |  | ● |  | ◉ |  |
| **NEW 1.44** FIRST QUARTERS (how often each side is ahead, level or behind after the 1st quarter and what it went on to do; regulation's total after a fast or slow start against four times the pace — a fast start runs back toward the usual; the league's line at 60+ games on file; live TONIGHT) | ● | ● | ● | ● | ● |  |  | ● |  | ◉ |  |
| **NEW 1.44** HOT & COLD STARTS (how a 1st half far above or below the usual from three and from the field carried into the 2nd half — the share of the gap still there after the break; a player's hot 1st half against his usual 2nd half, from play-by-play summaries saved since 1.44; **1.59.1**: a player's cold 1st half — 2 points or fewer, or under 30% of his usual — against his other games: his 2nd half, his game, how often he still reached his usual game, whether he kept shooting; the league's line; live TONIGHT, and tonight's cold scorers at the break or before it) |  |  | ● | ● | ● |  | ● | ● |  | ◉ |  |
| **NEW 1.44** LATE LEADS & OVERTIME (how often a 5–7-point lead late was gone by the end of regulation, how often a game went to overtime by the margin then, what an overtime adds; the league's line; live: a close game in the last 12 minutes) | ● | ● | ● | ● |  | ● |  | ● |  | ◉ |  |
| **NEW 1.44** ROTATION LATELY (who started each of the last 3 against the games before, new to the five or out of it, minutes moved by 6+, the rotation after a week or more off, days since the last game, tonight's five) |  |  |  |  |  |  | ● | ● |  | ● |  |
| **NEW 1.44** POINT SOURCES & SHOT SHARE (each regular's share of the side's shots, also in its lowest-scoring third; points from free throws and threes, how much two big nights make, the median, how steady his shots are; points and minutes in 15+ wins against close games) |  | ● | ● | ● |  |  | ● | ● |  |  |  |
| **NEW 1.44** PLAYERS HOME & AWAY (each key player's last 20 games at home and away: points, rebounds, assists, threes and minutes, the biggest gaps first) |  |  |  |  |  |  | ● | ● |  |  |  |
| **NEW 1.44** TURNOVER BATTLE & SLOW FOES (turnovers for and against, the battle and what it did then, points off turnovers, the share that were steals, the MATCHUP from tonight's opponent's steals; scoring and game totals against slow opponents; live the turnovers so far) |  | ● | ● | ● |  | ● | ● | ● |  | ◉ |  |
| **NEW 1.44** FOULS & FREE THROWS FOR AND AGAINST — made 15+ and the officials (how often each side made 15+ free throws and what it made in its losses and wins by 10+ against games within 9; tonight's officials where Real names them, and the fouls a game in the two sides' games each worked) |  | ● | ● | ● |  | ● | ● | ● |  |  |  |
| **NEW 1.44** FRONTCOURT, BOARDS & ROTATION — the rebound MATCHUP (each side's rebounds against what the other allows; the minutes beside a big's boards with and without the other) |  |  |  |  |  | ● | ● | ● |  |  |  |
| **NEW 1.50** SECOND QUARTERS & BENCH UNITS (the 2nd quarter won or lost by 8+ against the other parts and the lead at the half after one; bench points for and against, the 2nd quarter by the bench battle, a bench MATCHUP; the league's line; live tonight's 2nd quarter and bench points) |  | ● | ● |  | ● |  | ● | ● |  | ◉ |  |
| **NEW 1.50** SHORT-HANDED USAGE (each regular's points, shots, per-36 rates and minutes in games with 2+ regulars out against games with none; who is listed out tonight) |  |  |  | ● |  |  | ● | ● |  |  |  |
| **NEW 1.50** HOME & ROAD SCORING (the last 20 at home and away — record, scored, allowed, total; a venue MATCHUP; the league's home edge — a nudge on SCORING MODEL's team totals, never their start) | ● | ● | ● | ● |  |  |  | ● |  |  |  |
| **NEW 1.50** FOUL TROUBLE & MINUTES (starters with 4+ fouls — NBA / WNBA 5+ —, their minutes then and who got them against games every regular played; how often each side gave up or drew 20+ free-throw tries — NBA 30+, WNBA 25+) |  |  |  |  |  | ● | ● | ● |  |  |  |
| **NEW 1.50** FORM BY OPPONENT LEVEL (the last 15 against peers, stronger and weaker sides — each opponent by its win share in its other games on file; college sets apart 15+ losses to power-conference sides) | ● | ● |  |  |  |  |  |  |  |  |  |
| **NEW 1.50** MINUTES SWINGS (each regular's minutes spread, how often he fell under 60% of his average — all games and the last 6 — and why: a rout, his fouls or neither; his minutes in 15+ wins and losses against close games) |  |  |  |  |  |  | ● | ● | ● |  |  |
| **NEW 1.50** HOT SHOOTING BY SOURCE (1st halves well above the side's usual, led by threes against led by twos and the line, and what the 2nd half did; the league's line; live tonight's points by source) |  |  | ● | ● | ● |  |  | ● |  | ◉ |  |
| **NEW 1.50** HOT HANDS TONIGHT (live only: players 20%+ ahead of their usual points a minute, whether their shots are rising, and from the log how often each reached tonight's threes or points and how high he finished) |  |  |  |  |  |  | ● | ● |  | ◉ |  |
| **NEW 1.50** SCORING TREND (regulars whose last 2 moved 25%+ and 3+ points from the games before, or whose scoring was already falling, with their shots and minutes beside) |  |  |  |  |  |  | ● | ● |  |  |  |
| **NEW 1.50** ROTATION LATELY — deep-bench spikes (a player usually under 10 minutes who played 18+ in the last 5, and whose minutes fell that game) |  |  |  |  |  |  | ● | ● |  |  |  |
| **NEW 1.50** FOULS & FREE THROWS FOR AND AGAINST — the trend (fouls and the game's total fouls over the last 5 against the 5 before) |  |  |  |  |  | ● |  | ● |  |  |  |
| **NEW 1.59** BLOWOUT BENCH, THREES & WHISTLES (each side's games read in full by the final margin — won by 20+, lost by 20+, within 10: its starters' minutes, how many players got 10+, the bench's points, minutes and threes, the assisted share of its baskets, both sides' fouls; the players whose minutes move most with the margin; live at a 15+ margin, tonight's bench and fouls) | ● | ● |  | ● |  | ● | ● | ● |  | ◉ |  |
| **NEW 1.59** OFFENSIVE REBOUND RATE (the share of its own misses each side takes back and of the other side's misses it gives up, its rebounds P25–P75, a MATCHUP for each side's rebounds; live tonight's) |  |  |  |  |  | ● | ● | ● |  | ◉ |  |
| **NEW 1.59** SHORT-HANDED FATIGUE (each half's score with 2+ of a side's top three scorers out against all three on, 2nd-half quarters lost by 10+, and what it did after trailing by 10+ at the half; who of the three is listed out tonight) | ● | ● | ● | ● | ● |  |  | ● |  |  |  |
| **NEW 1.59** STAR USAGE VS DEFENSE (each side's top scorer against the stingiest third of the defences on file — by what each allows in its other games — against the rest: points, shots, minutes, big nights; tonight's defence's place and its listed-out regulars) | ● |  |  |  |  |  | ● | ● |  |  |  |
| **NEW 1.68** PACE BY QUARTER (each side's possessions by quarter — Real's box's possessions shared out by each part's shots, turnovers and trips to the line, both sides —, the 4th by the margin after three, a MATCHUP, the league's share of regulation's possessions by quarter and the last part's by the margin; live tonight's possessions by quarter so far) |  |  | ● | ● | ● |  |  | ● |  | ◉ |  |
| **NEW 1.68** BENCH RUNS (Real's own runs made and allowed in the games read in full — how often, by the quarter they began in, the biggest —, and where the play by play holds them whether its bench or its starters were on and the bench's share of the runs' points; the league's; live tonight's runs and who was on) |  | ● |  |  | ● |  |  |  |  | ◉ |  |
| **NEW 1.68** CLUTCH FREE THROWS (what each side and its opponents made at the line in clutch time — the last 5 minutes or overtime within 5 — against their whole game, its late ball-handlers' season free-throw percentage from their logs; the league's; live tonight's in clutch time) | ● | ● | ● |  |  |  |  |  |  | ◉ |  |
| **NEW 1.68** LEAD PROTECTION IN CLUTCH (each side's leads of 1–5 and 6–10 and deficits of 1–5 with ~5' left, how often it won — overtime counted — and what the margin did to the end of regulation; the league's leaders' record by the lead then; live tonight's lead against the league's at the same point) | ● | ● |  |  |  |  |  |  |  | ◉ |  |
| **NEW 1.68** TRANSITION DEFENSE (where Real's box has fast-break points and points off turnovers (college boxes list them as 0): what each side allows on the fast break and off its own turnovers, a turnover's cost, its fast-break defence in its high-turnover games, a MATCHUP; live tonight's so far against each defence's usual by now) |  |  | ● | ● |  |  |  |  |  | ◉ |  |
| **NEW 1.68** MINUTES FOR RETURNING STARTERS (from the key players' logs: a starter's minutes in his first three games back after missing 2+, by how long he was out and whether Real named an injury, how often he started on return; each recent return, and tonight's — a starter out lately and not listed out, or a game or two back — by the row for his absence's length only, 3+ returns: RETURN FROM TIME OFF's figure is the one for MIN) |  |  |  |  |  |  | ● | ● |  |  |  |
| **NEW 1.59** BLOWOUTS & DROUGHTS — after first going 20+ up (each side's points a minute from the moment it first led by 20 in regulation, and the other side's, against their usual) |  |  | ● | ● | ● |  |  | ● |  | ◉ |  |

## Men's college basketball

13 new readings, 30 existing, 4 more in 1.25, and in 1.26 five more and seven deepened (all from the timelines, logs and games read in full that were already collected — no extra request). Minutes caps: Real publishes none, so MINUTES WATCH infers them (minutes since a return against the usual load, the most he has played in his last 10). In 1.31, 8 more (the readings the misses asked for — from what was already collected, no extra request).

| Reading | Winner | Spread | Total | Team totals | Halves / periods | Other markets | Player props | Projections tab | Safer lines | Live read & 2nd look | Script's own maths |
|---|:-:|:-:|:-:|:-:|:-:|:-:|:-:|:-:|:-:|:-:|---|
| LIVE NOW (score, clock) and the game header | ● | ● | ● | ● | ● | ● | ● | ● | ● | ◉ | live tracker: every live price starts from the score and the clock |
| LIVE SITUATION (ball, down and distance, Real's insights, clutch, bonus, injuries tonight, runs) | ● |  | ● | ● | ● | ● | ● | ● |  | ◉ | live tracker: a player hurt tonight adds little or nothing more |
| SCORING MODEL (the script's own points model) |  | ● | ● | ● | ● |  |  |  | ● | ◉ | blended into the projected score (weights learned from graded games) |
| STANDINGS / RECORDS | ● | ● |  |  |  |  |  |  |  |  |  |
| STANDINGS & STRENGTH OF SCHEDULE | ● | ● | ● |  |  |  |  |  |  | ● |  |
| REST & SCHEDULE | ● | ● | ● |  |  |  | ● | ● |  | ● |  |
| TEAM STRENGTH (season, league ranks) | ● | ● | ● | ● |  | ● |  |  |  | ● |  |
| TEAM SPLITS (home / away, last 10) | ● | ● | ● | ● | ● |  |  |  |  | ● |  |
| {TEAM} SEASON STATS (every column Real shows) | ● | ● | ● | ● |  | ● | ● | ● |  | ● |  |
| TEAM BOX AVERAGES (for and allowed) |  |  | ● | ● |  | ● | ● | ● | ● | ● | what a team-stat pick's own projection supports (corners, cards, shots, sacks…) |
| SCORING BASELINE & DATA COVERAGE | ● | ● | ● | ● |  |  |  |  | ● | ● |  |
| **NEW 1.58.3** TODAY IN THIS COMPETITION (the games of the same competition — soccer: the same competition name; other sports: the league — finished today before this one, each total and the average beside the sport's typical total; a light cross-check on the total only) |  |  | ● | ● |  |  |  |  | ● |  |  |
| DEFENSE VS POSITION |  |  |  |  |  |  | ● | ● | ● | ● |  |
| REAL POWER RATINGS (7-day, 30-day, season) | ● | ● |  |  |  |  | ● | ● |  | ● |  |
| WITH / WITHOUT (games a key player missed) | ● | ● | ● | ● |  |  | ● | ● | ● | ● |  |
| MINUTES / ICE TIME & ROLE TREND |  |  |  |  |  |  | ● | ● | ● | ● |  |
| PACE & EFFICIENCY (per 100 possessions, four factors) |  | ● | ● | ● |  |  | ● | ● | ● | ● |  |
| SHOT PROFILE (shot charts: zones for and allowed) |  |  | ● | ● |  |  | ● | ● | ● | ◉ |  |
| GAME FLOW (how recent games unfolded) | ● | ● | ● |  | ● | ● |  |  |  | ● |  |
| HEAD-TO-HEAD (this season and last) | ● | ● | ● |  | ● |  |  |  |  | ● |  |
| HEAD-TO-HEAD LINEUPS (who played when they last met) | ● | ● |  |  |  |  | ● |  |  | ● |  |
| MINUTE BY MINUTE (games in the same spot, scoring by stretch, live pace) | ● | ● | ● | ● | ● |  |  |  | ● | ◉ |  |
| PLAY BY PLAY (every play by period: attempts, droughts, runs, Real's play ratings) |  |  | ● | ● | ● | ● | ● | ● | ● | ◉ |  |
| REAL RATINGS, RANGES & ATTEMPTS (each stat's low / avg / high) |  |  |  |  |  |  | ● | ● | ● | ● | ranges set the spread behind script-made safer lines and the tracker |
| {SIDE} — LAST N GAMES IN FULL (period scores and box scores) | ● | ● | ● | ● | ● | ● | ● | ● | ● | ● |  |
| INJURIES / STATUS | ● | ● | ● | ● |  |  | ● | ● | ● | ◉ |  |
| LINEUP INFO (Real's confirmed line-up) | ● | ● | ● |  |  |  | ● | ● |  | ● |  |
| REAL POLLS (crowd votes) | ● |  |  |  |  |  |  |  |  | ● | the poll answers on the Polls tab |
| WHAT PEOPLE ON REAL ARE SAYING · WHAT PEOPLE SAID IN EACH SIDE'S LAST GAMES · AVAILABILITY CHATTER | ● |  |  |  |  |  | ● | ● |  | ● |  |
| KEY PLAYERS — LAST GAMES (logs, season averages, venue and vs-opponent splits) |  |  |  |  |  |  | ● | ● | ● | ● | hit rates are recounted from these logs — and, new, again at tonight's venue |
| YOUR TRACK RECORD (graded games) | ● | ● | ● | ● | ● | ● | ● | ● | ● | ● | calibration of every confidence, never past what the pick's own projection supports |
| **NEW** WEATHER, VENUE & OFFICIALS (whatever Real lists: roof, temperature, wind, stadium, referee / umpires, the occasion) |  |  | ● | ● | ● | ● | ● | ● | ● | ● |  |
| **NEW** STAKES & SETTING (play-off series state, pre-season, rankings, week; what kind of games the form came from) | ● | ● | ● |  |  |  | ● | ● |  | ● |  |
| **NEW** RESULTS PROFILE (how often games are close, lopsided, high, low; soccer: both teams to score, clean sheets, draws) |  | ● | ● | ● |  | ● |  |  | ● | ● |  |
| **NEW** TRAVEL & SCHEDULE SQUEEZE (road trips, home stands, games packed together, what comes next) | ● | ● | ● |  | ● |  | ● | ● |  | ● |  |
| **NEW** MINUTES WATCH (limits after a return, ceilings, minutes in one-sided games) |  |  |  |  |  |  | ● | ● | ● | ● |  |
| **NEW** PLAYER PROFILES (age, size, stronger foot / hand, experience) | ● |  |  |  |  |  | ● | ● |  | ● |  |
| **NEW** REAL'S PLAY TAGS (how Real labels each side's plays, and how often they score) |  |  | ● | ● |  | ● | ● | ● | ● | ◉ |  |
| **NEW** REAL'S BADGES (Real's labels on recent team and player performances) | ● |  |  |  |  |  | ● | ● |  | ● |  |
| **NEW** STARTERS, BENCH & ROTATION (usual five vs tonight's, bench share, depth) | ● | ● | ● |  |  |  | ● | ● | ● | ◉ |  |
| **NEW** THREES, FREE THROWS & WHERE POINTS COME FROM (three-point volume and swing, FT rate, fouls, paint / fast break / second chance) |  | ● | ● | ● |  | ● | ● | ● | ● | ● |  |
| **NEW** CLOSE GAMES (record when tight late, when up or down 10+ after three quarters) | ● | ● | ● |  |  | ● |  |  |  | ● |  |
| **NEW** CLUTCH TIME, ASSISTED BASKETS & SHOT RANGE (last 5 minutes within 5, who takes those shots, rim / mid-range / three) | ● |  | ● |  |  | ● | ● | ● | ● | ◉ |  |
| **NEW** FOUL TROUBLE RIGHT NOW (live) |  |  | ● |  |  |  | ● | ● | ● | ◉ | live tracker: a player who has fouled out adds nothing more |
| **NEW 1.25** HALVES & LEAD SWINGS (1st half against 2nd, leads at the half kept or given back, a big lead with 10 minutes left, the 2nd half when behind; live: tonight's score at the half against the games that stood the same) | ● | ● | ● | ● | ● |  |  |  |  | ◉ |  |
| **NEW 1.25** MINUTES BY GAME SCRIPT (each key player's minutes in wins and losses by 20+ and in games within 6 at the end and at the half; the starters' and the bench's minutes in close games and blowouts) |  |  |  |  |  |  | ● | ● | ● | ● |  |
| **NEW 1.25** THREE-POINT VARIANCE & FREE THROWS (3P% game by game, how often a side goes cold and its record and scoring then, threes' share of its points; free-throw attempts drawn and conceded game by game, the made a game beside them — 1.27) |  | ● | ● | ● |  | ● |  | ● | ● | ● |  |
| **NEW 1.25** STEALS & ASSISTS SPREAD (each player's share of the team's steals and assists in the games he played of those read in full, who of them is out tonight) |  |  |  |  |  | ● | ● | ● | ● | ● |  |
| **NEW 1.26** SCORING MODEL — one-sided-game chance (one side 15+ ahead with 10 minutes left: the model's projected margin at that point blended with both sides' timelines; live: from here, before the ¾ mark) |  | ● | ● |  | ● |  | ● | ● |  | ◉ | kept as `d.model.blow` for MINUTES BY GAME SCRIPT's "about N tonight" |
| **NEW 1.26** MINUTES BY GAME SCRIPT — with 10 minutes left (each key player's and the starters' minutes within 6 and 15+ either way with 10 minutes left, overtime games left out; "about N tonight" at the one-sided-game chance; college boxes with no starter marked: the top five by minutes) |  |  |  |  |  |  | ● | ● | ● | ● |  |
| **NEW 1.26** MINUTES FROM HERE (live: each key player's minutes so far and what the clock, the margin and his fouls leave him — foul trouble, garbage time, a short night) |  |  |  |  |  |  | ● | ● | ● | ◉ |  |
| **NEW 1.26** FOUL LOAD (fouls per 36, how often a player reaches foul trouble and the minutes it costs him; his norm beside FOUL TROUBLE RIGHT NOW live) |  |  |  |  |  |  | ● | ● | ● | ● |  |
| **NEW 1.26** WITH / WITHOUT — role split (a player out tonight with no game without him on file: his minutes shared by position and room, what it covers of his points, rebounds and assists) |  |  |  | ● |  |  | ● | ● | ● | ● |  |
| **NEW 1.26** REBOUND & ASSIST CHANCES (tonight's rebound chances and made baskets against each side's usual; each player's share of the boards and assists on the floor, from the players' rows) |  |  |  |  |  | ● | ● | ● | ● | ● |  |
| **NEW 1.26** SHOOTING VS VOLUME (each scorer's shots and free throws a minute, his % pulled toward the league's, a volume line at his minutes with the opponent's free-throw factor; hot / cold / more or fewer shots lately) |  |  |  |  |  |  | ● | ● | ● | ● |  |
| **NEW 1.26** THIN-SAMPLE PLAYERS (a player with under 5 games or 80 minutes read in full: his position group's per 36 blended with his own, minutes from the side's starter at his position when he starts tonight) |  |  |  |  |  |  | ● | ● | ● | ● |  |
| **NEW 1.26** THREE-POINT VARIANCE & FREE THROWS — expected threes (tonight's threes for each side: tries from both sides, its % shrunk toward the league's, what the other side allows counted for little; the 10th–90th percentile range) |  |  | ● | ● |  | ● |  | ● | ● | ● |  |
| **NEW 1.26** HALVES & LEAD SWINGS — routs and the league line (in a side's wins and losses by 15+, the share of the final margin there at the half; every NCAAM game on file: a 10+ lead at the half and a 15+ lead with 10 minutes left — what came next — and the half-time share of the final margin) | ● | ● |  |  | ● |  |  |  |  | ● |  |
| **NEW 1.26** PACE & EFFICIENCY — MATCHUP (possessions from both sides' pace by venue, each offence against the other's defence, ratings adjusted for the opponents' records when 6+ are known, turnovers, points off them and free throws expected — tried, and made at each side's FT% (1.27: the made ones are team_stats' free throws, as Real's box counts them), halves from the timelines, beside the SCORING MODEL) |  | ● | ● | ● | ● | ● | ● | ● |  | ● |  |
| **NEW 1.26** SCORING BASELINE & DATA COVERAGE — conference rows (conference against non-conference games from the season feed's team objects, and which kind tonight is) | ● | ● | ● | ● | ● |  |  |  | ● | ● |  |
| **NEW 1.31** SECOND HALF AFTER THE FIRST (after a slow start of its own or a low-scoring 1st half, what each side's 2nd half did; what a 15+ lead at the half became; the last 10 minutes by the score going in; the league's line at 60+ games on file; live TONIGHT at the break) | ● | ● | ● | ● | ● |  |  | ● |  | ◉ |  |
| **NEW 1.31** RUNS & BIG QUARTERS (how often each side wins or loses a 10-minute stretch by 10+, its biggest unanswered runs and its biggest net swing within 5 minutes, made and allowed, from the play by play; the league's lines; live TONIGHT) | ● | ● |  |  | ● |  |  | ● |  | ◉ |  |
| **NEW 1.31** FRONTCOURT, BOARDS & ROTATION (rebounds for and against and the game's total, each big's minutes and share of the boards, the guards' share, the backup big and how often it changed hands, a big's boards with and without the other, where a missing big's boards went) |  |  |  |  |  | ● | ● | ● |  | ● |  |
| **NEW 1.31** FOULS & FREE THROWS FOR AND AGAINST (fouls committed and drawn, free throws tried for and against, by the margin, what a 10+ free-throw edge did, the game's total fouls, the MATCHUP line; live the pace so far) |  | ● | ● | ● |  | ● | ● | ● |  | ◉ |  |
| **NEW 1.31** WHO SCORES WHEN THE TEAM SHOOTS WELL (each regular's points and share in the side's best-shooting third of its games against the rest) |  |  |  | ● |  |  | ● | ● |  |  |  |
| **NEW 1.31** SCORING FLOOR (each side's 10th / 25th percentile and lowest games, against the stingiest defences it faced and against ranked sides) |  |  | ● | ● |  |  |  | ● | ● |  |  |
| **NEW 1.31** RETURN FROM TIME OFF (minutes in the first, second and third game back after missing 2+, together and for each key player; the minutes teammates give back) |  |  |  |  |  |  | ● | ● |  |  |  |
| **NEW 1.31** SHOT SHARE TONIGHT (live: each player's makes and tries, his share of the shots and his shooting against his usual; cold shooters, and who takes more of the shots) |  |  |  |  |  |  | ● | ● |  | ◉ |  |
| **NEW 1.37** BLOWOUTS & DROUGHTS (the 2nd half after a 20+ margin at the half; how much the scoring slows once a lead passes 25; what a side down 30+ scores from there; how often a side goes dry right after a 10+ run of its own or the other side's; the league's line at 40+ games on file; live TONIGHT) |  | ● | ● | ● | ● |  |  | ● |  | ◉ |  |
| **NEW 1.44** FIRST QUARTERS (how often each side is ahead, level or behind after the first 10 minutes and what it went on to do; regulation's total after a fast or slow start against four times the pace — a fast start runs back toward the usual; the league's line at 60+ games on file; live TONIGHT) | ● | ● | ● | ● | ● |  |  | ● |  | ◉ |  |
| **NEW 1.44** HOT & COLD STARTS (how a 1st half far above or below the usual from three and from the field carried into the 2nd half — the share of the gap still there after the break; a player's hot 1st half against his usual 2nd half, from play-by-play summaries saved since 1.44; **1.59.1**: a player's cold 1st half — 2 points or fewer, or under 30% of his usual — against his other games: his 2nd half, his game, how often he still reached his usual game, whether he kept shooting; the league's line; live TONIGHT, and tonight's cold scorers at the break or before it) |  |  | ● | ● | ● |  | ● | ● |  | ◉ |  |
| **NEW 1.44** LATE LEADS & OVERTIME (how often a 5–7-point lead late was gone by the end of regulation, how often a game went to overtime by the margin then, what an overtime adds; the league's line; live: a close game in the last 12 minutes) | ● | ● | ● | ● |  | ● |  | ● |  | ◉ |  |
| **NEW 1.44** ROTATION LATELY (who started each of the last 3 against the games before, new to the five or out of it, minutes moved by 6+, the rotation after a week or more off, days since the last game, tonight's five) |  |  |  |  |  |  | ● | ● |  | ● |  |
| **NEW 1.44** POINT SOURCES & SHOT SHARE (each regular's share of the side's shots, also in its lowest-scoring third; points from free throws and threes, how much two big nights make, the median, how steady his shots are; points and minutes in 15+ wins against close games) |  | ● | ● | ● |  |  | ● | ● |  |  |  |
| **NEW 1.44** PLAYERS HOME & AWAY (each key player's last 20 games at home and away: points, rebounds, assists, threes and minutes, the biggest gaps first) |  |  |  |  |  |  | ● | ● |  |  |  |
| **NEW 1.44** TURNOVER BATTLE & SLOW FOES (turnovers for and against, the battle and what it did then, points off turnovers, the share that were steals, the MATCHUP from tonight's opponent's steals; scoring and game totals against slow opponents; live the turnovers so far) |  | ● | ● | ● |  | ● | ● | ● |  | ◉ |  |
| **NEW 1.44** FOULS & FREE THROWS FOR AND AGAINST — made 15+ and the officials (how often each side made 15+ free throws and what it made in its losses and wins by 10+ against games within 9; tonight's officials where Real names them, and the fouls a game in the two sides' games each worked) |  | ● | ● | ● |  | ● | ● | ● |  |  |  |
| **NEW 1.44** FRONTCOURT, BOARDS & ROTATION — the rebound MATCHUP (each side's rebounds against what the other allows; the minutes beside a big's boards with and without the other) |  |  |  |  |  | ● | ● | ● |  |  |  |
| **NEW 1.50** SECOND QUARTERS & BENCH UNITS (the first 20 minutes' second 10 (minutes 10–20) won or lost by 8+ against the other parts and the lead at the half after one; bench points for and against, the first 20 minutes' second 10 (minutes 10–20) by the bench battle, a bench MATCHUP; the league's line; live tonight's stretch and bench points) |  | ● | ● |  | ● |  | ● | ● |  | ◉ |  |
| **NEW 1.50** SHORT-HANDED USAGE (each regular's points, shots, per-36 rates and minutes in games with 2+ regulars out against games with none; who is listed out tonight) |  |  |  | ● |  |  | ● | ● |  |  |  |
| **NEW 1.50** HOME & ROAD SCORING (the last 20 at home and away — record, scored, allowed, total; a venue MATCHUP; the league's home edge — a nudge on SCORING MODEL's team totals, never their start) | ● | ● | ● | ● |  |  |  | ● |  |  |  |
| **NEW 1.50** FOUL TROUBLE & MINUTES (starters with 4+ fouls — NBA / WNBA 5+ —, their minutes then and who got them against games every regular played; how often each side gave up or drew 20+ free-throw tries — NBA 30+, WNBA 25+) |  |  |  |  |  | ● | ● | ● |  |  |  |
| **NEW 1.50** FORM BY OPPONENT LEVEL (the last 15 against peers, stronger and weaker sides — each opponent by its win share in its other games on file; college sets apart 15+ losses to power-conference sides) | ● | ● |  |  |  |  |  |  |  |  |  |
| **NEW 1.50** MINUTES SWINGS (each regular's minutes spread, how often he fell under 60% of his average — all games and the last 6 — and why: a rout, his fouls or neither; his minutes in 15+ wins and losses against close games) |  |  |  |  |  |  | ● | ● | ● |  |  |
| **NEW 1.50** HOT SHOOTING BY SOURCE (1st halves well above the side's usual, led by threes against led by twos and the line, and what the 2nd half did; the league's line; live tonight's points by source) |  |  | ● | ● | ● |  |  | ● |  | ◉ |  |
| **NEW 1.50** HOT HANDS TONIGHT (live only: players 20%+ ahead of their usual points a minute, whether their shots are rising, and from the log how often each reached tonight's threes or points and how high he finished) |  |  |  |  |  |  | ● | ● |  | ◉ |  |
| **NEW 1.50** SCORING TREND (regulars whose last 2 moved 25%+ and 3+ points from the games before, or whose scoring was already falling, with their shots and minutes beside) |  |  |  |  |  |  | ● | ● |  |  |  |
| **NEW 1.50** ROTATION LATELY — deep-bench spikes (a player usually under 10 minutes who played 18+ in the last 5, and whose minutes fell that game) |  |  |  |  |  |  | ● | ● |  |  |  |
| **NEW 1.50** FOULS & FREE THROWS FOR AND AGAINST — the trend (fouls and the game's total fouls over the last 5 against the 5 before) |  |  |  |  |  | ● |  | ● |  |  |  |
| **NEW 1.59** BLOWOUT BENCH, THREES & WHISTLES (each side's games read in full by the final margin — won by 20+, lost by 20+, within 10: its starters' minutes, how many players got 10+, the bench's points, minutes and threes, the assisted share of its baskets, both sides' fouls; the players whose minutes move most with the margin; live at a 15+ margin, tonight's bench and fouls) | ● | ● |  | ● |  | ● | ● | ● |  | ◉ |  |
| **NEW 1.59** OFFENSIVE REBOUND RATE (the share of its own misses each side takes back and of the other side's misses it gives up, its rebounds P25–P75, a MATCHUP for each side's rebounds; live tonight's) |  |  |  |  |  | ● | ● | ● |  | ◉ |  |
| **NEW 1.59** SHORT-HANDED FATIGUE (each half's score with 2+ of a side's top three scorers out against all three on, 2nd-half quarters lost by 10+, and what it did after trailing by 10+ at the half; who of the three is listed out tonight) | ● | ● | ● | ● | ● |  |  | ● |  |  |  |
| **NEW 1.59** STAR USAGE VS DEFENSE (each side's top scorer against the stingiest third of the defences on file — by what each allows in its other games — against the rest: points, shots, minutes, big nights; tonight's defence's place and its listed-out regulars) | ● |  |  |  |  |  | ● | ● |  |  |  |
| **NEW 1.68** PACE BY QUARTER (each side's possessions by half — Real's box's possessions shared out by each part's shots, turnovers and trips to the line, both sides —, the 2nd half by the margin at the half, a MATCHUP, the league's share of regulation's possessions by half and the last part's by the margin; live tonight's possessions by half so far) |  |  | ● | ● | ● |  |  | ● |  | ◉ |  |
| **NEW 1.68** BENCH RUNS (Real's own runs made and allowed in the games read in full — how often, by the half they began in, the biggest —, and where the play by play holds them whether its bench or its starters were on and the bench's share of the runs' points; the league's; live tonight's runs and who was on) |  | ● |  |  | ● |  |  |  |  | ◉ |  |
| **NEW 1.68** CLUTCH FREE THROWS (what each side and its opponents made at the line in clutch time — the last 5 minutes or overtime within 5 — against their whole game, its late ball-handlers' season free-throw percentage from their logs; the league's; live tonight's in clutch time) | ● | ● | ● |  |  |  |  |  |  | ◉ |  |
| **NEW 1.68** LEAD PROTECTION IN CLUTCH (each side's leads of 1–5 and 6–10 and deficits of 1–5 with ~5' left, how often it won — overtime counted — and what the margin did to the end of regulation; the league's leaders' record by the lead then; live tonight's lead against the league's at the same point) | ● | ● |  |  |  |  |  |  |  | ◉ |  |
| **NEW 1.68** MINUTES FOR RETURNING STARTERS (from the key players' logs: a starter's minutes in his first three games back after missing 2+, by how long he was out and whether Real named an injury, how often he started on return; each recent return, and tonight's — a starter out lately and not listed out, or a game or two back — by the row for his absence's length only, 3+ returns: RETURN FROM TIME OFF's figure is the one for MIN) |  |  |  |  |  |  | ● | ● |  |  |  |
| **NEW 1.59** BLOWOUTS & DROUGHTS — after first going 20+ up (each side's points a minute from the moment it first led by 20 in regulation, and the other side's, against their usual) |  |  | ● | ● | ● |  |  | ● |  | ◉ |  |

## Women's college basketball

13 new readings, 30 existing, 4 more in 1.25, and in 1.26 five more and seven deepened (all from the timelines, logs and games read in full that were already collected — no extra request). Minutes caps: Real publishes none, so MINUTES WATCH infers them (minutes since a return against the usual load, the most he has played in his last 10). In 1.31, 8 more (the readings the misses asked for — from what was already collected, no extra request).

| Reading | Winner | Spread | Total | Team totals | Halves / periods | Other markets | Player props | Projections tab | Safer lines | Live read & 2nd look | Script's own maths |
|---|:-:|:-:|:-:|:-:|:-:|:-:|:-:|:-:|:-:|:-:|---|
| LIVE NOW (score, clock) and the game header | ● | ● | ● | ● | ● | ● | ● | ● | ● | ◉ | live tracker: every live price starts from the score and the clock |
| LIVE SITUATION (ball, down and distance, Real's insights, clutch, bonus, injuries tonight, runs) | ● |  | ● | ● | ● | ● | ● | ● |  | ◉ | live tracker: a player hurt tonight adds little or nothing more |
| SCORING MODEL (the script's own points model) |  | ● | ● | ● | ● |  |  |  | ● | ◉ | blended into the projected score (weights learned from graded games) |
| STANDINGS / RECORDS | ● | ● |  |  |  |  |  |  |  |  |  |
| STANDINGS & STRENGTH OF SCHEDULE | ● | ● | ● |  |  |  |  |  |  | ● |  |
| REST & SCHEDULE | ● | ● | ● |  |  |  | ● | ● |  | ● |  |
| TEAM STRENGTH (season, league ranks) | ● | ● | ● | ● |  | ● |  |  |  | ● |  |
| TEAM SPLITS (home / away, last 10) | ● | ● | ● | ● | ● |  |  |  |  | ● |  |
| {TEAM} SEASON STATS (every column Real shows) | ● | ● | ● | ● |  | ● | ● | ● |  | ● |  |
| TEAM BOX AVERAGES (for and allowed) |  |  | ● | ● |  | ● | ● | ● | ● | ● | what a team-stat pick's own projection supports (corners, cards, shots, sacks…) |
| SCORING BASELINE & DATA COVERAGE | ● | ● | ● | ● |  |  |  |  | ● | ● |  |
| **NEW 1.58.3** TODAY IN THIS COMPETITION (the games of the same competition — soccer: the same competition name; other sports: the league — finished today before this one, each total and the average beside the sport's typical total; a light cross-check on the total only) |  |  | ● | ● |  |  |  |  | ● |  |  |
| DEFENSE VS POSITION |  |  |  |  |  |  | ● | ● | ● | ● |  |
| REAL POWER RATINGS (7-day, 30-day, season) | ● | ● |  |  |  |  | ● | ● |  | ● |  |
| WITH / WITHOUT (games a key player missed) | ● | ● | ● | ● |  |  | ● | ● | ● | ● |  |
| MINUTES / ICE TIME & ROLE TREND |  |  |  |  |  |  | ● | ● | ● | ● |  |
| PACE & EFFICIENCY (per 100 possessions, four factors) |  | ● | ● | ● |  |  | ● | ● | ● | ● |  |
| SHOT PROFILE (shot charts: zones for and allowed) |  |  | ● | ● |  |  | ● | ● | ● | ◉ |  |
| GAME FLOW (how recent games unfolded) | ● | ● | ● |  | ● | ● |  |  |  | ● |  |
| HEAD-TO-HEAD (this season and last) | ● | ● | ● |  | ● |  |  |  |  | ● |  |
| HEAD-TO-HEAD LINEUPS (who played when they last met) | ● | ● |  |  |  |  | ● |  |  | ● |  |
| MINUTE BY MINUTE (games in the same spot, scoring by stretch, live pace) | ● | ● | ● | ● | ● |  |  |  | ● | ◉ |  |
| PLAY BY PLAY (every play by period: attempts, droughts, runs, Real's play ratings) |  |  | ● | ● | ● | ● | ● | ● | ● | ◉ |  |
| REAL RATINGS, RANGES & ATTEMPTS (each stat's low / avg / high) |  |  |  |  |  |  | ● | ● | ● | ● | ranges set the spread behind script-made safer lines and the tracker |
| {SIDE} — LAST N GAMES IN FULL (period scores and box scores) | ● | ● | ● | ● | ● | ● | ● | ● | ● | ● |  |
| INJURIES / STATUS | ● | ● | ● | ● |  |  | ● | ● | ● | ◉ |  |
| LINEUP INFO (Real's confirmed line-up) | ● | ● | ● |  |  |  | ● | ● |  | ● |  |
| REAL POLLS (crowd votes) | ● |  |  |  |  |  |  |  |  | ● | the poll answers on the Polls tab |
| WHAT PEOPLE ON REAL ARE SAYING · WHAT PEOPLE SAID IN EACH SIDE'S LAST GAMES · AVAILABILITY CHATTER | ● |  |  |  |  |  | ● | ● |  | ● |  |
| KEY PLAYERS — LAST GAMES (logs, season averages, venue and vs-opponent splits) |  |  |  |  |  |  | ● | ● | ● | ● | hit rates are recounted from these logs — and, new, again at tonight's venue |
| YOUR TRACK RECORD (graded games) | ● | ● | ● | ● | ● | ● | ● | ● | ● | ● | calibration of every confidence, never past what the pick's own projection supports |
| **NEW** WEATHER, VENUE & OFFICIALS (whatever Real lists: roof, temperature, wind, stadium, referee / umpires, the occasion) |  |  | ● | ● | ● | ● | ● | ● | ● | ● |  |
| **NEW** STAKES & SETTING (play-off series state, pre-season, rankings, week; what kind of games the form came from) | ● | ● | ● |  |  |  | ● | ● |  | ● |  |
| **NEW** RESULTS PROFILE (how often games are close, lopsided, high, low; soccer: both teams to score, clean sheets, draws) |  | ● | ● | ● |  | ● |  |  | ● | ● |  |
| **NEW** TRAVEL & SCHEDULE SQUEEZE (road trips, home stands, games packed together, what comes next) | ● | ● | ● |  | ● |  | ● | ● |  | ● |  |
| **NEW** MINUTES WATCH (limits after a return, ceilings, minutes in one-sided games) |  |  |  |  |  |  | ● | ● | ● | ● |  |
| **NEW** PLAYER PROFILES (age, size, stronger foot / hand, experience) | ● |  |  |  |  |  | ● | ● |  | ● |  |
| **NEW** REAL'S PLAY TAGS (how Real labels each side's plays, and how often they score) |  |  | ● | ● |  | ● | ● | ● | ● | ◉ |  |
| **NEW** REAL'S BADGES (Real's labels on recent team and player performances) | ● |  |  |  |  |  | ● | ● |  | ● |  |
| **NEW** STARTERS, BENCH & ROTATION (usual five vs tonight's, bench share, depth) | ● | ● | ● |  |  |  | ● | ● | ● | ◉ |  |
| **NEW** THREES, FREE THROWS & WHERE POINTS COME FROM (three-point volume and swing, FT rate, fouls, paint / fast break / second chance) |  | ● | ● | ● |  | ● | ● | ● | ● | ● |  |
| **NEW** CLOSE GAMES (record when tight late, when up or down 10+ after three quarters) | ● | ● | ● |  |  | ● |  |  |  | ● |  |
| **NEW** CLUTCH TIME, ASSISTED BASKETS & SHOT RANGE (last 5 minutes within 5, who takes those shots, rim / mid-range / three) | ● |  | ● |  |  | ● | ● | ● | ● | ◉ |  |
| **NEW** FOUL TROUBLE RIGHT NOW (live) |  |  | ● |  |  |  | ● | ● | ● | ◉ | live tracker: a player who has fouled out adds nothing more |
| **NEW 1.25** HALVES & LEAD SWINGS (1st half against 2nd, leads at the half kept or given back, a big lead after the 3rd quarter, the 2nd half when behind; live: tonight's score at the half against the games that stood the same) | ● | ● | ● | ● | ● |  |  |  |  | ◉ |  |
| **NEW 1.25** MINUTES BY GAME SCRIPT (each key player's minutes in wins and losses by 20+ and in games within 6 at the end and at the half; the starters' and the bench's minutes in close games and blowouts) |  |  |  |  |  |  | ● | ● | ● | ● |  |
| **NEW 1.25** THREE-POINT VARIANCE & FREE THROWS (3P% game by game, how often a side goes cold and its record and scoring then, threes' share of its points; free-throw attempts drawn and conceded game by game, the made a game beside them — 1.27) |  | ● | ● | ● |  | ● |  | ● | ● | ● |  |
| **NEW 1.25** STEALS & ASSISTS SPREAD (each player's share of the team's steals and assists in the games he played of those read in full, who of them is out tonight) |  |  |  |  |  | ● | ● | ● | ● | ● |  |
| **NEW 1.26** SCORING MODEL — one-sided-game chance (one side 15+ ahead after the 3rd quarter: the model's projected margin at that point blended with both sides' timelines; also 20+; live: from here, before the ¾ mark) |  | ● | ● |  | ● |  | ● | ● |  | ◉ | kept as `d.model.blow` for MINUTES BY GAME SCRIPT's "about N tonight" |
| **NEW 1.26** MINUTES BY GAME SCRIPT — after the 3rd quarter (each key player's and the starters' minutes within 6 and 15+ either way after the 3rd quarter, overtime games left out; "about N tonight" at the one-sided-game chance; college boxes with no starter marked: the top five by minutes) |  |  |  |  |  |  | ● | ● | ● | ● |  |
| **NEW 1.26** MINUTES FROM HERE (live: each key player's minutes so far and what the clock, the margin and his fouls leave him — foul trouble, garbage time, a short night) |  |  |  |  |  |  | ● | ● | ● | ◉ |  |
| **NEW 1.26** FOUL LOAD (fouls per 36, how often a player reaches foul trouble and the minutes it costs him; his norm beside FOUL TROUBLE RIGHT NOW live) |  |  |  |  |  |  | ● | ● | ● | ● |  |
| **NEW 1.26** WITH / WITHOUT — role split (a player out tonight with no game without him on file: his minutes shared by position and room, what it covers of his points, rebounds and assists) |  |  |  | ● |  |  | ● | ● | ● | ● |  |
| **NEW 1.26** REBOUND & ASSIST CHANCES (tonight's rebound chances and made baskets against each side's usual; each player's share of the boards and assists on the floor, from the players' rows) |  |  |  |  |  | ● | ● | ● | ● | ● |  |
| **NEW 1.26** SHOOTING VS VOLUME (each scorer's shots and free throws a minute, his % pulled toward the league's, a volume line at his minutes with the opponent's free-throw factor; hot / cold / more or fewer shots lately) |  |  |  |  |  |  | ● | ● | ● | ● |  |
| **NEW 1.26** THIN-SAMPLE PLAYERS (a player with under 5 games or 80 minutes read in full: his position group's per 36 blended with his own, minutes from the side's starter at his position when he starts tonight) |  |  |  |  |  |  | ● | ● | ● | ● |  |
| **NEW 1.26** THREE-POINT VARIANCE & FREE THROWS — expected threes (tonight's threes for each side: tries from both sides, its % shrunk toward the league's, what the other side allows counted for little; the 10th–90th percentile range) |  |  | ● | ● |  | ● |  | ● | ● | ● |  |
| **NEW 1.26** HALVES & LEAD SWINGS — routs and the league line (in a side's wins and losses by 15+, the share of the final margin there at the half and after the 1st quarter; every NCAAW game on file: a 10+ lead at the half and a 15+ lead after the 3rd quarter — what came next — and the half-time share of the final margin) | ● | ● |  |  | ● |  |  |  |  | ● |  |
| **NEW 1.26** PACE & EFFICIENCY — MATCHUP (possessions from both sides' pace by venue, each offence against the other's defence, ratings adjusted for the opponents' records when 6+ are known, turnovers, points off them and free throws expected — tried, and made at each side's FT% (1.27: the made ones are team_stats' free throws, as Real's box counts them), halves from the timelines, beside the SCORING MODEL) |  | ● | ● | ● | ● | ● | ● | ● |  | ● |  |
| **NEW 1.26** SCORING BASELINE & DATA COVERAGE — conference rows (conference against non-conference games from the season feed's team objects, and which kind tonight is) | ● | ● | ● | ● | ● |  |  |  | ● | ● |  |
| **NEW 1.31** SECOND HALF AFTER THE FIRST (after a slow start of its own or a low-scoring 1st half, what each side's 2nd half did; what a 15+ lead at the half became; the 4th quarter by the score going in; the league's line at 60+ games on file; live TONIGHT at the break) | ● | ● | ● | ● | ● |  |  | ● |  | ◉ |  |
| **NEW 1.31** RUNS & BIG QUARTERS (how often each side wins or loses a quarter by 10+, its biggest unanswered runs and its biggest net swing within 5 minutes, made and allowed, from the play by play; the league's lines; live TONIGHT) | ● | ● |  |  | ● |  |  | ● |  | ◉ |  |
| **NEW 1.31** FRONTCOURT, BOARDS & ROTATION (rebounds for and against and the game's total, each big's minutes and share of the boards, the guards' share, the backup big and how often it changed hands, a big's boards with and without the other, where a missing big's boards went) |  |  |  |  |  | ● | ● | ● |  | ● |  |
| **NEW 1.31** FOULS & FREE THROWS FOR AND AGAINST (fouls committed and drawn, free throws tried for and against, by the margin, what a 10+ free-throw edge did, the game's total fouls, the MATCHUP line; live the pace so far) |  | ● | ● | ● |  | ● | ● | ● |  | ◉ |  |
| **NEW 1.31** WHO SCORES WHEN THE TEAM SHOOTS WELL (each regular's points and share in the side's best-shooting third of its games against the rest) |  |  |  | ● |  |  | ● | ● |  |  |  |
| **NEW 1.31** SCORING FLOOR (each side's 10th / 25th percentile and lowest games, against the stingiest defences it faced and against ranked sides) |  |  | ● | ● |  |  |  | ● | ● |  |  |
| **NEW 1.31** RETURN FROM TIME OFF (minutes in the first, second and third game back after missing 2+, together and for each key player; the minutes teammates give back) |  |  |  |  |  |  | ● | ● |  |  |  |
| **NEW 1.31** SHOT SHARE TONIGHT (live: each player's makes and tries, his share of the shots and his shooting against his usual; cold shooters, and who takes more of the shots) |  |  |  |  |  |  | ● | ● |  | ◉ |  |
| **NEW 1.37** BLOWOUTS & DROUGHTS (the 2nd half after a 20+ margin at the half; how much the scoring slows once a lead passes 25; what a side down 30+ scores from there; how often a side goes dry right after a 10+ run of its own or the other side's; the league's line at 40+ games on file; live TONIGHT) |  | ● | ● | ● | ● |  |  | ● |  | ◉ |  |
| **NEW 1.44** FIRST QUARTERS (how often each side is ahead, level or behind after the 1st quarter and what it went on to do; regulation's total after a fast or slow start against four times the pace — a fast start runs back toward the usual; the league's line at 60+ games on file; live TONIGHT) | ● | ● | ● | ● | ● |  |  | ● |  | ◉ |  |
| **NEW 1.44** HOT & COLD STARTS (how a 1st half far above or below the usual from three and from the field carried into the 2nd half — the share of the gap still there after the break; a player's hot 1st half against his usual 2nd half, from play-by-play summaries saved since 1.44; **1.59.1**: a player's cold 1st half — 2 points or fewer, or under 30% of his usual — against his other games: his 2nd half, his game, how often he still reached his usual game, whether he kept shooting; the league's line; live TONIGHT, and tonight's cold scorers at the break or before it) |  |  | ● | ● | ● |  | ● | ● |  | ◉ |  |
| **NEW 1.44** LATE LEADS & OVERTIME (how often a 5–7-point lead late was gone by the end of regulation, how often a game went to overtime by the margin then, what an overtime adds; the league's line; live: a close game in the last 12 minutes) | ● | ● | ● | ● |  | ● |  | ● |  | ◉ |  |
| **NEW 1.44** ROTATION LATELY (who started each of the last 3 against the games before, new to the five or out of it, minutes moved by 6+, the rotation after a week or more off, days since the last game, tonight's five) |  |  |  |  |  |  | ● | ● |  | ● |  |
| **NEW 1.44** POINT SOURCES & SHOT SHARE (each regular's share of the side's shots, also in its lowest-scoring third; points from free throws and threes, how much two big nights make, the median, how steady his shots are; points and minutes in 15+ wins against close games) |  | ● | ● | ● |  |  | ● | ● |  |  |  |
| **NEW 1.44** PLAYERS HOME & AWAY (each key player's last 20 games at home and away: points, rebounds, assists, threes and minutes, the biggest gaps first) |  |  |  |  |  |  | ● | ● |  |  |  |
| **NEW 1.44** TURNOVER BATTLE & SLOW FOES (turnovers for and against, the battle and what it did then, points off turnovers, the share that were steals, the MATCHUP from tonight's opponent's steals; scoring and game totals against slow opponents; live the turnovers so far) |  | ● | ● | ● |  | ● | ● | ● |  | ◉ |  |
| **NEW 1.44** FOULS & FREE THROWS FOR AND AGAINST — made 15+ and the officials (how often each side made 15+ free throws and what it made in its losses and wins by 10+ against games within 9; tonight's officials where Real names them, and the fouls a game in the two sides' games each worked) |  | ● | ● | ● |  | ● | ● | ● |  |  |  |
| **NEW 1.44** FRONTCOURT, BOARDS & ROTATION — the rebound MATCHUP (each side's rebounds against what the other allows; the minutes beside a big's boards with and without the other) |  |  |  |  |  | ● | ● | ● |  |  |  |
| **NEW 1.50** SECOND QUARTERS & BENCH UNITS (the 2nd quarter won or lost by 8+ against the other parts and the lead at the half after one; bench points for and against, the 2nd quarter by the bench battle, a bench MATCHUP; the league's line; live tonight's 2nd quarter and bench points) |  | ● | ● |  | ● |  | ● | ● |  | ◉ |  |
| **NEW 1.50** SHORT-HANDED USAGE (each regular's points, shots, per-36 rates and minutes in games with 2+ regulars out against games with none; who is listed out tonight) |  |  |  | ● |  |  | ● | ● |  |  |  |
| **NEW 1.50** HOME & ROAD SCORING (the last 20 at home and away — record, scored, allowed, total; a venue MATCHUP; the league's home edge — a nudge on SCORING MODEL's team totals, never their start) | ● | ● | ● | ● |  |  |  | ● |  |  |  |
| **NEW 1.50** FOUL TROUBLE & MINUTES (starters with 4+ fouls — NBA / WNBA 5+ —, their minutes then and who got them against games every regular played; how often each side gave up or drew 20+ free-throw tries — NBA 30+, WNBA 25+) |  |  |  |  |  | ● | ● | ● |  |  |  |
| **NEW 1.50** FORM BY OPPONENT LEVEL (the last 15 against peers, stronger and weaker sides — each opponent by its win share in its other games on file; college sets apart 15+ losses to power-conference sides) | ● | ● |  |  |  |  |  |  |  |  |  |
| **NEW 1.50** MINUTES SWINGS (each regular's minutes spread, how often he fell under 60% of his average — all games and the last 6 — and why: a rout, his fouls or neither; his minutes in 15+ wins and losses against close games) |  |  |  |  |  |  | ● | ● | ● |  |  |
| **NEW 1.50** HOT SHOOTING BY SOURCE (1st halves well above the side's usual, led by threes against led by twos and the line, and what the 2nd half did; the league's line; live tonight's points by source) |  |  | ● | ● | ● |  |  | ● |  | ◉ |  |
| **NEW 1.50** HOT HANDS TONIGHT (live only: players 20%+ ahead of their usual points a minute, whether their shots are rising, and from the log how often each reached tonight's threes or points and how high he finished) |  |  |  |  |  |  | ● | ● |  | ◉ |  |
| **NEW 1.50** SCORING TREND (regulars whose last 2 moved 25%+ and 3+ points from the games before, or whose scoring was already falling, with their shots and minutes beside) |  |  |  |  |  |  | ● | ● |  |  |  |
| **NEW 1.50** ROTATION LATELY — deep-bench spikes (a player usually under 10 minutes who played 18+ in the last 5, and whose minutes fell that game) |  |  |  |  |  |  | ● | ● |  |  |  |
| **NEW 1.50** FOULS & FREE THROWS FOR AND AGAINST — the trend (fouls and the game's total fouls over the last 5 against the 5 before) |  |  |  |  |  | ● |  | ● |  |  |  |
| **NEW 1.59** BLOWOUT BENCH, THREES & WHISTLES (each side's games read in full by the final margin — won by 20+, lost by 20+, within 10: its starters' minutes, how many players got 10+, the bench's points, minutes and threes, the assisted share of its baskets, both sides' fouls; the players whose minutes move most with the margin; live at a 15+ margin, tonight's bench and fouls) | ● | ● |  | ● |  | ● | ● | ● |  | ◉ |  |
| **NEW 1.59** OFFENSIVE REBOUND RATE (the share of its own misses each side takes back and of the other side's misses it gives up, its rebounds P25–P75, a MATCHUP for each side's rebounds; live tonight's) |  |  |  |  |  | ● | ● | ● |  | ◉ |  |
| **NEW 1.59** SHORT-HANDED FATIGUE (each half's score with 2+ of a side's top three scorers out against all three on, 2nd-half quarters lost by 10+, and what it did after trailing by 10+ at the half; who of the three is listed out tonight) | ● | ● | ● | ● | ● |  |  | ● |  |  |  |
| **NEW 1.59** STAR USAGE VS DEFENSE (each side's top scorer against the stingiest third of the defences on file — by what each allows in its other games — against the rest: points, shots, minutes, big nights; tonight's defence's place and its listed-out regulars) | ● |  |  |  |  |  | ● | ● |  |  |  |
| **NEW 1.68** PACE BY QUARTER (each side's possessions by quarter — Real's box's possessions shared out by each part's shots, turnovers and trips to the line, both sides —, the 4th by the margin after three, a MATCHUP, the league's share of regulation's possessions by quarter and the last part's by the margin; live tonight's possessions by quarter so far) |  |  | ● | ● | ● |  |  | ● |  | ◉ |  |
| **NEW 1.68** BENCH RUNS (Real's own runs made and allowed in the games read in full — how often, by the quarter they began in, the biggest —, and where the play by play holds them whether its bench or its starters were on and the bench's share of the runs' points; the league's; live tonight's runs and who was on) |  | ● |  |  | ● |  |  |  |  | ◉ |  |
| **NEW 1.68** CLUTCH FREE THROWS (what each side and its opponents made at the line in clutch time — the last 5 minutes or overtime within 5 — against their whole game, its late ball-handlers' season free-throw percentage from their logs; the league's; live tonight's in clutch time) | ● | ● | ● |  |  |  |  |  |  | ◉ |  |
| **NEW 1.68** LEAD PROTECTION IN CLUTCH (each side's leads of 1–5 and 6–10 and deficits of 1–5 with ~5' left, how often it won — overtime counted — and what the margin did to the end of regulation; the league's leaders' record by the lead then; live tonight's lead against the league's at the same point) | ● | ● |  |  |  |  |  |  |  | ◉ |  |
| **NEW 1.68** MINUTES FOR RETURNING STARTERS (from the key players' logs: a starter's minutes in his first three games back after missing 2+, by how long he was out and whether Real named an injury, how often he started on return; each recent return, and tonight's — a starter out lately and not listed out, or a game or two back — by the row for his absence's length only, 3+ returns: RETURN FROM TIME OFF's figure is the one for MIN) |  |  |  |  |  |  | ● | ● |  |  |  |
| **NEW 1.59** BLOWOUTS & DROUGHTS — after first going 20+ up (each side's points a minute from the moment it first led by 20 in regulation, and the other side's, against their usual) |  |  | ● | ● | ● |  |  | ● |  | ◉ |  |

## NFL

11 new readings, 29 existing, 3 more in 1.25, and in 1.26 two more and four deepened (from the timelines and games read in full that were already collected — no extra request; RED-ZONE TOUCHES needs each player's touches from the play-by-play, so a play-by-play summary saved before 1.26 is read once more, then kept). Weather and wind: the reading passes them on whenever Real lists them in the game details; in the games visible while building this, Real listed none for football. Fourth-down decisions and snap counts come from the play-by-play and USAGE TREND. In 1.31, TARGET & CARRY SHARE's lean-games line (from the games already read in full).

| Reading | Winner | Spread | Total | Team totals | Halves / periods | Other markets | Player props | Projections tab | Safer lines | Live read & 2nd look | Script's own maths |
|---|:-:|:-:|:-:|:-:|:-:|:-:|:-:|:-:|:-:|:-:|---|
| LIVE NOW (score, clock) and the game header | ● | ● | ● | ● | ● | ● | ● | ● | ● | ◉ | live tracker: every live price starts from the score and the clock |
| LIVE SITUATION (ball, down and distance, Real's insights, clutch, bonus, injuries tonight, runs) | ● |  | ● | ● | ● | ● | ● | ● |  | ◉ | live tracker: a player hurt tonight adds little or nothing more |
| STANDINGS / RECORDS | ● | ● |  |  |  |  |  |  |  |  |  |
| STANDINGS & STRENGTH OF SCHEDULE | ● | ● | ● |  |  |  |  |  |  | ● |  |
| REST & SCHEDULE | ● | ● | ● |  |  |  | ● | ● |  | ● |  |
| TEAM STRENGTH (season, league ranks) | ● | ● | ● | ● |  | ● |  |  |  | ● |  |
| TEAM SPLITS (home / away, last 10) | ● | ● | ● | ● | ● |  |  |  |  | ● |  |
| {TEAM} SEASON STATS (every column Real shows) | ● | ● | ● | ● |  | ● | ● | ● |  | ● |  |
| TEAM BOX AVERAGES (for and allowed) |  |  | ● | ● |  | ● | ● | ● | ● | ● | what a team-stat pick's own projection supports (corners, cards, shots, sacks…) |
| SCORING BASELINE & DATA COVERAGE | ● | ● | ● | ● |  |  |  |  | ● | ● |  |
| **NEW 1.58.3** TODAY IN THIS COMPETITION (the games of the same competition — soccer: the same competition name; other sports: the league — finished today before this one, each total and the average beside the sport's typical total; a light cross-check on the total only) |  |  | ● | ● |  |  |  |  | ● |  |  |
| DEFENSE VS POSITION |  |  |  |  |  |  | ● | ● | ● | ● |  |
| REAL POWER RATINGS (7-day, 30-day, season) | ● | ● |  |  |  |  | ● | ● |  | ● |  |
| WITH / WITHOUT (games a key player missed) | ● | ● | ● | ● |  |  | ● | ● | ● | ● |  |
| MINUTES / ICE TIME & ROLE TREND |  |  |  |  |  |  | ● | ● | ● | ● |  |
| USAGE TREND (snaps, routes, targets, carries, air yards) |  |  |  |  |  |  | ● | ● | ● | ● |  |
| PER-PLAY EFFICIENCY |  |  | ● | ● |  |  | ● | ● | ● | ● |  |
| GAME FLOW (how recent games unfolded) | ● | ● | ● |  | ● | ● |  |  |  | ● |  |
| HEAD-TO-HEAD (this season and last) | ● | ● | ● |  | ● |  |  |  |  | ● |  |
| HEAD-TO-HEAD LINEUPS (who played when they last met) | ● | ● |  |  |  |  | ● |  |  | ● |  |
| MINUTE BY MINUTE (games in the same spot, scoring by stretch, live pace) | ● | ● | ● | ● | ● |  |  |  | ● | ◉ |  |
| PLAY BY PLAY (every play by period: attempts, droughts, runs, Real's play ratings) |  |  | ● | ● | ● | ● | ● | ● | ● | ◉ |  |
| REAL RATINGS, RANGES & ATTEMPTS (each stat's low / avg / high) |  |  |  |  |  |  | ● | ● | ● | ● | ranges set the spread behind script-made safer lines and the tracker |
| {SIDE} — LAST N GAMES IN FULL (period scores and box scores) | ● | ● | ● | ● | ● | ● | ● | ● | ● | ● |  |
| INJURIES / STATUS | ● | ● | ● | ● |  |  | ● | ● | ● | ◉ |  |
| LINEUP INFO (Real's confirmed line-up) | ● | ● | ● |  |  |  | ● | ● |  | ● |  |
| REAL POLLS (crowd votes) | ● |  |  |  |  |  |  |  |  | ● | the poll answers on the Polls tab |
| WHAT PEOPLE ON REAL ARE SAYING · WHAT PEOPLE SAID IN EACH SIDE'S LAST GAMES · AVAILABILITY CHATTER | ● |  |  |  |  |  | ● | ● |  | ● |  |
| KEY PLAYERS — LAST GAMES (logs, season averages, venue and vs-opponent splits) |  |  |  |  |  |  | ● | ● | ● | ● | hit rates are recounted from these logs — and, new, again at tonight's venue |
| YOUR TRACK RECORD (graded games) | ● | ● | ● | ● | ● | ● | ● | ● | ● | ● | calibration of every confidence, never past what the pick's own projection supports |
| **NEW** WEATHER, VENUE & OFFICIALS (whatever Real lists: roof, temperature, wind, stadium, referee / umpires, the occasion) |  |  | ● | ● | ● | ● | ● | ● | ● | ● |  |
| **NEW** STAKES & SETTING (play-off series state, pre-season, rankings, week; what kind of games the form came from) | ● | ● | ● |  |  |  | ● | ● |  | ● |  |
| **NEW** RESULTS PROFILE (how often games are close, lopsided, high, low; soccer: both teams to score, clean sheets, draws) |  | ● | ● | ● |  | ● |  |  | ● | ● |  |
| **NEW** TRAVEL & SCHEDULE SQUEEZE (road trips, home stands, games packed together, what comes next) | ● | ● | ● |  | ● |  | ● | ● |  | ● |  |
| **NEW** PLAYER PROFILES (age, size, stronger foot / hand, experience) | ● |  |  |  |  |  | ● | ● |  | ● |  |
| **NEW** REAL'S PLAY TAGS (how Real labels each side's plays, and how often they score) |  |  | ● | ● |  | ● | ● | ● | ● | ◉ |  |
| **NEW** REAL'S BADGES (Real's labels on recent team and player performances) | ● |  |  |  |  |  | ● | ● |  | ● |  |
| **NEW** HOW THE SCORES CAME (Real's tags on every scoring play: set pieces, penalties, power play, empty net…) |  |  | ● | ● |  | ● | ● |  | ● | ● |  |
| **NEW** SITUATIONAL FOOTBALL (third down, red zone, turnovers, sacks and pressure, penalties, possession) | ● | ● | ● | ● |  | ● | ● | ● | ● | ● |  |
| **NEW** GAME SCRIPT (run / pass split in wins, losses, ahead and behind at the half) |  |  | ● |  | ● |  | ● | ● | ● | ● |  |
| **NEW** DOWN BY DOWN, DRIVES & BIG PLAYS (EPA by down, 3rd down by distance, 4th-down decisions, points per drive, explosive plays, throw direction, YAC, FG range) |  | ● | ● | ● |  | ● | ● | ● | ● | ◉ |  |
| **NEW 1.25** HALVES & LEAD SWINGS (1st half against 2nd, leads of 10+ at the half and 14+ after the 3rd quarter kept or given back, the 2nd half when behind; live: tonight's score at the half against the games that stood the same) | ● | ● | ● | ● | ● |  |  |  |  | ◉ |  |
| **NEW 1.25** TARGET & CARRY SHARE (each receiver's share of the targets and each back's share of the carries over the last five games read in full, catch rate, yards a target / carry, the share in the last two, who of them is out tonight) |  |  |  |  |  |  | ● | ● | ● | ● |  |
| **NEW 1.25** SCORING BURSTS (quarters of 14+ points for and against, two-score swings inside a quarter, scoreless quarters, by quarter) | ● |  | ● | ● | ● |  |  |  | ● | ● |  |
| **NEW 1.26** RED-ZONE TOUCHES (each player's carries and targets inside the 20 and the 10 over the recent games played by play, the touchdowns there, what each defence allows inside its 20; live: tonight's) |  |  | ● | ● |  | ● | ● | ● | ● | ◉ |  |
| **NEW 1.26** QUARTERBACK STARTS (who started each of the last 10 games — the most throws — and how the offence did under each; tonight's starter when the usual one is out or listed, or no backup start at all; live: two quarterbacks throwing tonight) | ● | ● | ● | ● |  |  | ● | ● | ● | ◉ |  |
| **NEW 1.26** SITUATIONAL FOOTBALL — turnover luck and the sack matchup (the margin split into interceptions and fumbles, the share of loose balls recovered and the margin at an even split; sacks per dropback allowed and made with pressure from the quarterbacks' pressured %, tonight's matchup) | ● | ● | ● | ● |  | ● | ● | ● | ● | ● |  |
| **NEW 1.26** TARGET & CARRY SHARE — NFL targets a route and route share and the "without" line (a receiver or back out tonight: the teammates' shares in the games he missed, else an estimate of where his share goes; a back's carries to the other backs) |  |  |  |  |  |  | ● | ● | ● | ● |  |
| **NEW 1.26** PER-PLAY EFFICIENCY — plays tonight (from both sides' tempo against the league's, throws and runs at its pass rate before the game script, yards at its yards a play) |  |  | ● | ● |  | ● | ● | ● | ● | ● |  |
| **NEW 1.26** DEFENSE VS POSITION — the whole line (14 labels a position: an opposing quarterback's rushing touchdowns, sacks and lost fumbles, a back's targets — 9 cut them off) |  |  |  |  |  |  | ● | ● | ● | ● |  |
| **NEW 1.31** TARGET & CARRY SHARE — lean games (the main target's share of the targets, his targets and yards when his side scored 17 or fewer, against its other games — the last 10 read in full) |  |  |  |  |  |  | ● | ● |  |  |  |
| **NEW 1.59** TURNOVER-DRIVEN SHORT FIELDS (where each side's drives start and the other side's, yards from the end zone, points a drive for and against, both in the games it took the ball away 2+ times; a MATCHUP) | ● | ● | ● | ● |  |  |  | ● |  |  |  |
| **NEW 1.59** RB SHARE WHEN TRAILING (the lead two backs' carries and their share of the team's by how the game went — lost by 14+, within 13, won by 14+; their status tonight) |  |  |  |  |  |  | ● | ● |  |  |  |
| **NEW 1.59** DEFENDERS & LINEMEN OUT (points and yards allowed with and without each side's busiest defenders; the offensive linemen and defenders listed out tonight — Real's boxes list no linemen, so only tonight's list) | ● | ● | ● | ● |  |  | ● | ● |  |  |  |
| **NEW 1.59.1** QUIET STARTS BY PLAYER (a quiet 1st half — under 35% of his usual in his main yards, receiving, rushing or passing — against his other games: his 2nd half, his game, how often he still reached his usual game, whether his catches, carries or completions held up; the league's line by kind; live TONIGHT at the break) |  |  |  |  |  |  | ● | ● |  | ◉ |  |
| **NEW 1.69** EXPLOSIVE PLAYS (pass plays of 20+ a dropback and runs of 10+ a run, each side's offence and what its defence allows, from the play by play; the league's; the starter's passing yards in games with 3+ big pass plays against 0–2; the top targets' longest catch a game — 20+ and 30+; a MATCHUP of tonight's big pass plays, both rates pulled toward the league by sample) |  |  | ● | ● |  | ● | ● | ● | ● | ● |  |
| **NEW 1.69** QUARTERBACK RUNS (each side's starter's carries and rushing yards a game, 20+ and 40+ games, rushing touchdowns, his share of the carries, by the score at the half and the result, his carries inside the 20 and the 10; what the other defence lets a starter run for — a designed run and a scramble alike, as Real counts them) |  |  |  |  |  | ● | ● | ● | ● | ● |  |
| **NEW 1.69** PASS RUSH VS PROTECTION (sacks and QB hits made and allowed a game, the result and points in games of 3+ sacks made against 0–1, the starter's passing yards and interceptions when sacked 3+ against 0–1; a MATCHUP, with the offensive linemen listed out tonight) | ● | ● | ● | ● |  | ● | ● | ● |  | ● |  |
| **NEW 1.69** BAD-DEFENSE FLOOR (the league's games on file: each side's points for and against and its rank, what a bottom-fifth offence scored against a bottom-fifth defence — average, median, 17 or fewer, 24+ — and any offence against one; each side's own last 10 against bottom-fifth defences and offences; tonight's case named) | ● | ● | ● | ● |  |  |  |  | ● | ● |  |
| **NEW 1.69** FIRST-HALF SCORING (each side's 1st half for and against over the last 10, its median, held to 7 or fewer, the game's 1st-half total at 13 or fewer and 24+, the 1st quarter and a scoreless one; tonight from both sides; the league's 1st half with both offences in its bottom half) |  |  | ● | ● | ● |  |  |  | ● | ● |  |
| **NEW 1.69** PASS VOLUME WHEN TRAILING (the starter's attempts and passing yards by the score at the half — behind, behind by 10+, ahead or level — and when the other side scored 28+; the other quarterbacks' starts, a quarterback who came on in relief, tonight's starter listed out and who is listed) |  |  |  |  |  |  | ● | ● | ● | ● |  |
| **NEW 1.69** DEFENSIVE DEPLETION (each defence's regular linemen and two busiest corners: the points and yards it allowed with all of them there against 1–2 or 3+ linemen missing, and with a top corner missing; tonight's listed out) | ● | ● | ● | ● |  |  | ● | ● |  |  |  |
| **NEW 1.69** TARGET & CARRY SHARE — by script, quarterback and form (each of the top three targets' and top two backs' share over the last 10 read in full by the score at the half — behind by 4+, within 3, ahead by 4+ —, by who started at quarterback, and in the last 3 against the games before) |  |  |  |  |  |  | ● | ● | ● | ● |  |

## College football

11 new readings, 29 existing, 3 more in 1.25, and in 1.26 two more and four deepened (from the timelines and games read in full that were already collected — no extra request; RED-ZONE TOUCHES and the college targets need each player's touches from the play-by-play, so a play-by-play summary saved before 1.26 is read once more, then kept). Weather and wind: passed on whenever Real lists them; none seen for college football. Snap counts and routes are thinner than in the NFL (Real has fewer advanced columns).

| Reading | Winner | Spread | Total | Team totals | Halves / periods | Other markets | Player props | Projections tab | Safer lines | Live read & 2nd look | Script's own maths |
|---|:-:|:-:|:-:|:-:|:-:|:-:|:-:|:-:|:-:|:-:|---|
| LIVE NOW (score, clock) and the game header | ● | ● | ● | ● | ● | ● | ● | ● | ● | ◉ | live tracker: every live price starts from the score and the clock |
| LIVE SITUATION (ball, down and distance, Real's insights, clutch, bonus, injuries tonight, runs) | ● |  | ● | ● | ● | ● | ● | ● |  | ◉ | live tracker: a player hurt tonight adds little or nothing more |
| STANDINGS / RECORDS | ● | ● |  |  |  |  |  |  |  |  |  |
| STANDINGS & STRENGTH OF SCHEDULE | ● | ● | ● |  |  |  |  |  |  | ● |  |
| REST & SCHEDULE | ● | ● | ● |  |  |  | ● | ● |  | ● |  |
| TEAM STRENGTH (season, league ranks) | ● | ● | ● | ● |  | ● |  |  |  | ● |  |
| TEAM SPLITS (home / away, last 10) | ● | ● | ● | ● | ● |  |  |  |  | ● |  |
| {TEAM} SEASON STATS (every column Real shows) | ● | ● | ● | ● |  | ● | ● | ● |  | ● |  |
| TEAM BOX AVERAGES (for and allowed) |  |  | ● | ● |  | ● | ● | ● | ● | ● | what a team-stat pick's own projection supports (corners, cards, shots, sacks…) |
| SCORING BASELINE & DATA COVERAGE | ● | ● | ● | ● |  |  |  |  | ● | ● |  |
| **NEW 1.58.3** TODAY IN THIS COMPETITION (the games of the same competition — soccer: the same competition name; other sports: the league — finished today before this one, each total and the average beside the sport's typical total; a light cross-check on the total only) |  |  | ● | ● |  |  |  |  | ● |  |  |
| DEFENSE VS POSITION |  |  |  |  |  |  | ● | ● | ● | ● |  |
| REAL POWER RATINGS (7-day, 30-day, season) | ● | ● |  |  |  |  | ● | ● |  | ● |  |
| WITH / WITHOUT (games a key player missed) | ● | ● | ● | ● |  |  | ● | ● | ● | ● |  |
| MINUTES / ICE TIME & ROLE TREND |  |  |  |  |  |  | ● | ● | ● | ● |  |
| USAGE TREND (snaps, routes, targets, carries, air yards) |  |  |  |  |  |  | ● | ● | ● | ● |  |
| PER-PLAY EFFICIENCY |  |  | ● | ● |  |  | ● | ● | ● | ● |  |
| GAME FLOW (how recent games unfolded) | ● | ● | ● |  | ● | ● |  |  |  | ● |  |
| HEAD-TO-HEAD (this season and last) | ● | ● | ● |  | ● |  |  |  |  | ● |  |
| HEAD-TO-HEAD LINEUPS (who played when they last met) | ● | ● |  |  |  |  | ● |  |  | ● |  |
| MINUTE BY MINUTE (games in the same spot, scoring by stretch, live pace) | ● | ● | ● | ● | ● |  |  |  | ● | ◉ |  |
| PLAY BY PLAY (every play by period: attempts, droughts, runs, Real's play ratings) |  |  | ● | ● | ● | ● | ● | ● | ● | ◉ |  |
| REAL RATINGS, RANGES & ATTEMPTS (each stat's low / avg / high) |  |  |  |  |  |  | ● | ● | ● | ● | ranges set the spread behind script-made safer lines and the tracker |
| {SIDE} — LAST N GAMES IN FULL (period scores and box scores) | ● | ● | ● | ● | ● | ● | ● | ● | ● | ● |  |
| INJURIES / STATUS | ● | ● | ● | ● |  |  | ● | ● | ● | ◉ |  |
| LINEUP INFO (Real's confirmed line-up) | ● | ● | ● |  |  |  | ● | ● |  | ● |  |
| REAL POLLS (crowd votes) | ● |  |  |  |  |  |  |  |  | ● | the poll answers on the Polls tab |
| WHAT PEOPLE ON REAL ARE SAYING · WHAT PEOPLE SAID IN EACH SIDE'S LAST GAMES · AVAILABILITY CHATTER | ● |  |  |  |  |  | ● | ● |  | ● |  |
| KEY PLAYERS — LAST GAMES (logs, season averages, venue and vs-opponent splits) |  |  |  |  |  |  | ● | ● | ● | ● | hit rates are recounted from these logs — and, new, again at tonight's venue |
| YOUR TRACK RECORD (graded games) | ● | ● | ● | ● | ● | ● | ● | ● | ● | ● | calibration of every confidence, never past what the pick's own projection supports |
| **NEW** WEATHER, VENUE & OFFICIALS (whatever Real lists: roof, temperature, wind, stadium, referee / umpires, the occasion) |  |  | ● | ● | ● | ● | ● | ● | ● | ● |  |
| **NEW** STAKES & SETTING (play-off series state, pre-season, rankings, week; what kind of games the form came from) | ● | ● | ● |  |  |  | ● | ● |  | ● |  |
| **NEW** RESULTS PROFILE (how often games are close, lopsided, high, low; soccer: both teams to score, clean sheets, draws) |  | ● | ● | ● |  | ● |  |  | ● | ● |  |
| **NEW** TRAVEL & SCHEDULE SQUEEZE (road trips, home stands, games packed together, what comes next) | ● | ● | ● |  | ● |  | ● | ● |  | ● |  |
| **NEW** PLAYER PROFILES (age, size, stronger foot / hand, experience) | ● |  |  |  |  |  | ● | ● |  | ● |  |
| **NEW** REAL'S PLAY TAGS (how Real labels each side's plays, and how often they score) |  |  | ● | ● |  | ● | ● | ● | ● | ◉ |  |
| **NEW** REAL'S BADGES (Real's labels on recent team and player performances) | ● |  |  |  |  |  | ● | ● |  | ● |  |
| **NEW** HOW THE SCORES CAME (Real's tags on every scoring play: set pieces, penalties, power play, empty net…) |  |  | ● | ● |  | ● | ● |  | ● | ● |  |
| **NEW** SITUATIONAL FOOTBALL (third down, red zone, turnovers, sacks and pressure, penalties, possession) | ● | ● | ● | ● |  | ● | ● | ● | ● | ● |  |
| **NEW** GAME SCRIPT (run / pass split in wins, losses, ahead and behind at the half) |  |  | ● |  | ● |  | ● | ● | ● | ● |  |
| **NEW** DOWN BY DOWN, DRIVES & BIG PLAYS (EPA by down, 3rd down by distance, 4th-down decisions, points per drive, explosive plays, throw direction, YAC, FG range) |  | ● | ● | ● |  | ● | ● | ● | ● | ◉ |  |
| **NEW 1.25** HALVES & LEAD SWINGS (1st half against 2nd, leads of 10+ at the half and 14+ after the 3rd quarter kept or given back, the 2nd half when behind; live: tonight's score at the half against the games that stood the same) | ● | ● | ● | ● | ● |  |  |  |  | ◉ |  |
| **NEW 1.25** TARGET & CARRY SHARE (each receiver's share of the targets — Real's college boxes have none, so the share of the catches and each back's share of the carries over the last five games read in full, catch rate, yards a target / carry, the share in the last two, who of them is out tonight) |  |  |  |  |  |  | ● | ● | ● | ● |  |
| **NEW 1.25** SCORING BURSTS (quarters of 14+ points for and against, two-score swings inside a quarter, scoreless quarters, by quarter) | ● |  | ● | ● | ● |  |  |  | ● | ● |  |
| **NEW 1.26** RED-ZONE TOUCHES (each player's carries and targets inside the 20 and the 10 over the recent games played by play, the touchdowns there, what each defence allows inside its 20; live: tonight's) |  |  | ● | ● |  | ● | ● | ● | ● | ◉ |  |
| **NEW 1.26** QUARTERBACK STARTS (who started each of the last 10 games — the most throws — and how the offence did under each; tonight's starter when the usual one is out or listed, or no backup start at all; live: two quarterbacks throwing tonight) | ● | ● | ● | ● |  |  | ● | ● | ● | ◉ |  |
| **NEW 1.26** SITUATIONAL FOOTBALL — turnover luck and the sack matchup (the margin split into interceptions and fumbles, the share of loose balls recovered and the margin at an even split; sacks per dropback allowed and made, tonight's matchup) | ● | ● | ● | ● |  | ● | ● | ● | ● | ● |  |
| **NEW 1.26** TARGET & CARRY SHARE — targets from the play-by-play (Real's college boxes have none) and the "without" line (a receiver or back out tonight: the teammates' shares in the games he missed, else an estimate of where his share goes; a back's carries to the other backs) |  |  |  |  |  |  | ● | ● | ● | ● |  |
| **NEW 1.26** PER-PLAY EFFICIENCY — plays tonight (from both sides' tempo against the league's, throws and runs at its pass rate before the game script, yards at its yards a play); by opponent: yards a play for and against strong, average and smaller programs |  |  | ● | ● |  | ● | ● | ● | ● | ● |  |
| **NEW 1.26** DEFENSE VS POSITION — the whole line (14 labels a position: an opposing quarterback's rushing touchdowns, sacks and lost fumbles, a back's targets — 9 cut them off) |  |  |  |  |  |  | ● | ● | ● | ● |  |
| **NEW 1.59** TURNOVER-DRIVEN SHORT FIELDS (where each side's drives start and the other side's, yards from the end zone, points a drive for and against, both in the games it took the ball away 2+ times; a MATCHUP) | ● | ● | ● | ● |  |  |  | ● |  |  |  |
| **NEW 1.59** RB SHARE WHEN TRAILING (the lead two backs' carries and their share of the team's by how the game went — lost by 14+, within 13, won by 14+; their status tonight) |  |  |  |  |  |  | ● | ● |  |  |  |
| **NEW 1.59** DEFENDERS & LINEMEN OUT (points and yards allowed with and without each side's busiest defenders; the offensive linemen and defenders listed out tonight — Real's boxes list no linemen, so only tonight's list) | ● | ● | ● | ● |  |  | ● | ● |  |  |  |
| **NEW 1.59.1** QUIET STARTS BY PLAYER (a quiet 1st half — under 35% of his usual in his main yards, receiving, rushing or passing — against his other games: his 2nd half, his game, how often he still reached his usual game, whether his catches, carries or completions held up; the league's line by kind; live TONIGHT at the break) |  |  |  |  |  |  | ● | ● |  | ◉ |  |
| **NEW 1.69** EXPLOSIVE PLAYS (pass plays of 20+ a dropback and runs of 10+ a run, each side's offence and what its defence allows, from the play by play; the league's; the starter's passing yards in games with 3+ big pass plays against 0–2; the top targets' longest catch a game — 20+ and 30+; a MATCHUP of tonight's big pass plays, both rates pulled toward the league by sample) |  |  | ● | ● |  | ● | ● | ● | ● | ● |  |
| **NEW 1.69** QUARTERBACK RUNS (each side's starter's carries and rushing yards a game, 20+ and 40+ games, rushing touchdowns, his share of the carries, by the score at the half and the result, his carries inside the 20 and the 10; what the other defence lets a starter run for — a designed run and a scramble alike, as Real counts them) |  |  |  |  |  | ● | ● | ● | ● | ● |  |
| **NEW 1.69** PASS RUSH VS PROTECTION (sacks and QB hits made and allowed a game, the result and points in games of 3+ sacks made against 0–1, the starter's passing yards and interceptions when sacked 3+ against 0–1; a MATCHUP, with the offensive linemen listed out tonight) | ● | ● | ● | ● |  | ● | ● | ● |  | ● |  |
| **NEW 1.69** BAD-DEFENSE FLOOR (the league's games on file: each side's points for and against and its rank, what a bottom-fifth offence scored against a bottom-fifth defence — average, median, 17 or fewer, 24+ — and any offence against one; each side's own last 10 against bottom-fifth defences and offences; tonight's case named) | ● | ● | ● | ● |  |  |  |  | ● | ● |  |
| **NEW 1.69** FIRST-HALF SCORING (each side's 1st half for and against over the last 10, its median, held to 7 or fewer, the game's 1st-half total at 13 or fewer and 24+, the 1st quarter and a scoreless one; tonight from both sides; the league's 1st half with both offences in its bottom half) |  |  | ● | ● | ● |  |  |  | ● | ● |  |
| **NEW 1.69** PASS VOLUME WHEN TRAILING (the starter's attempts and passing yards by the score at the half — behind, behind by 10+, ahead or level — and when the other side scored 28+; the other quarterbacks' starts, a quarterback who came on in relief, tonight's starter listed out and who is listed) |  |  |  |  |  |  | ● | ● | ● | ● |  |
| **NEW 1.69** DEFENSIVE DEPLETION (each defence's regular linemen and two busiest corners: the points and yards it allowed with all of them there against 1–2 or 3+ linemen missing, and with a top corner missing; tonight's listed out) | ● | ● | ● | ● |  |  | ● | ● |  |  |  |
| **NEW 1.69** TARGET & CARRY SHARE — by script, quarterback and form (each of the top three targets' and top two backs' share over the last 10 read in full by the score at the half — behind by 4+, within 3, ahead by 4+ —, by who started at quarterback, and in the last 3 against the games before) |  |  |  |  |  |  | ● | ● | ● | ● |  |

## NHL

13 new readings, 28 existing, 3 more in 1.25 (from the games read in full, minute by minute and play by play — a play-by-play summary saved before 1.25 is read once more, then kept), and in 1.26 three deepened (from the same games, logs and saved summaries — no extra request). The confirmed starting goalie comes from LINEUP INFO when Real posts it; GOALIE REST adds who started when and flags a back-to-back. In 1.31, 3 more (the readings the misses asked for — from what was already collected, no extra request).

| Reading | Winner | Spread | Total | Team totals | Halves / periods | Other markets | Player props | Projections tab | Safer lines | Live read & 2nd look | Script's own maths |
|---|:-:|:-:|:-:|:-:|:-:|:-:|:-:|:-:|:-:|:-:|---|
| LIVE NOW (score, clock) and the game header | ● | ● | ● | ● | ● | ● | ● | ● | ● | ◉ | live tracker: every live price starts from the score and the clock |
| LIVE SITUATION (ball, down and distance, Real's insights, clutch, bonus, injuries tonight, runs) | ● |  | ● | ● | ● | ● | ● | ● |  | ◉ | live tracker: a player hurt tonight adds little or nothing more |
| STANDINGS / RECORDS | ● | ● |  |  |  |  |  |  |  |  |  |
| STANDINGS & STRENGTH OF SCHEDULE | ● | ● | ● |  |  |  |  |  |  | ● |  |
| REST & SCHEDULE | ● | ● | ● |  |  |  | ● | ● |  | ● |  |
| TEAM STRENGTH (season, league ranks) | ● | ● | ● | ● |  | ● |  |  |  | ● |  |
| TEAM SPLITS (home / away, last 10) | ● | ● | ● | ● | ● |  |  |  |  | ● |  |
| {TEAM} SEASON STATS (every column Real shows) | ● | ● | ● | ● |  | ● | ● | ● |  | ● |  |
| TEAM BOX AVERAGES (for and allowed) |  |  | ● | ● |  | ● | ● | ● | ● | ● | what a team-stat pick's own projection supports (corners, cards, shots, sacks…) |
| SCORING BASELINE & DATA COVERAGE | ● | ● | ● | ● |  |  |  |  | ● | ● |  |
| **NEW 1.58.3** TODAY IN THIS COMPETITION (the games of the same competition — soccer: the same competition name; other sports: the league — finished today before this one, each total and the average beside the sport's typical total; a light cross-check on the total only) |  |  | ● | ● |  |  |  |  | ● |  |  |
| DEFENSE VS POSITION |  |  |  |  |  |  | ● | ● | ● | ● |  |
| REAL POWER RATINGS (7-day, 30-day, season) | ● | ● |  |  |  |  | ● | ● |  | ● |  |
| WITH / WITHOUT (games a key player missed) | ● | ● | ● | ● |  |  | ● | ● | ● | ● |  |
| MINUTES / ICE TIME & ROLE TREND |  |  |  |  |  |  | ● | ● | ● | ● |  |
| GOALIES, SPECIAL TEAMS & LUCK (who is in net, PP / PK, PDO) | ● |  | ● | ● |  | ● | ● | ● | ● | ● |  |
| GAME FLOW (how recent games unfolded) | ● | ● | ● |  | ● | ● |  |  |  | ● |  |
| HEAD-TO-HEAD (this season and last) | ● | ● | ● |  | ● |  |  |  |  | ● |  |
| HEAD-TO-HEAD LINEUPS (who played when they last met) | ● | ● |  |  |  |  | ● |  |  | ● |  |
| MINUTE BY MINUTE (games in the same spot, scoring by stretch, live pace) | ● | ● | ● | ● | ● |  |  |  | ● | ◉ |  |
| PLAY BY PLAY (every play by period: attempts, droughts, runs, Real's play ratings) |  |  | ● | ● | ● | ● | ● | ● | ● | ◉ |  |
| REAL RATINGS, RANGES & ATTEMPTS (each stat's low / avg / high) |  |  |  |  |  |  | ● | ● | ● | ● | ranges set the spread behind script-made safer lines and the tracker |
| {SIDE} — LAST N GAMES IN FULL (period scores and box scores) | ● | ● | ● | ● | ● | ● | ● | ● | ● | ● |  |
| INJURIES / STATUS | ● | ● | ● | ● |  |  | ● | ● | ● | ◉ |  |
| **NEW 1.64.5** IN NET TONIGHT (Real's own word on each side's goalie — "Confirmed goalie" / "Expected goalie" on its players list; the late news says when another is named in net) | ● |  | ● | ● |  |  | ● | ● | ● |  | the late-news check: another goalie named in net since the reading is news |
| LINEUP INFO (Real's confirmed line-up) | ● | ● | ● |  |  |  | ● | ● |  | ● |  |
| REAL POLLS (crowd votes) | ● |  |  |  |  |  |  |  |  | ● | the poll answers on the Polls tab |
| WHAT PEOPLE ON REAL ARE SAYING · WHAT PEOPLE SAID IN EACH SIDE'S LAST GAMES · AVAILABILITY CHATTER | ● |  |  |  |  |  | ● | ● |  | ● |  |
| KEY PLAYERS — LAST GAMES (logs, season averages, venue and vs-opponent splits) |  |  |  |  |  |  | ● | ● | ● | ● | hit rates are recounted from these logs — and, new, again at tonight's venue |
| YOUR TRACK RECORD (graded games) | ● | ● | ● | ● | ● | ● | ● | ● | ● | ● | calibration of every confidence, never past what the pick's own projection supports |
| **NEW** WEATHER, VENUE & OFFICIALS (whatever Real lists: roof, temperature, wind, stadium, referee / umpires, the occasion) |  |  | ● | ● | ● | ● | ● | ● | ● | ● |  |
| **NEW** STAKES & SETTING (play-off series state, pre-season, rankings, week; what kind of games the form came from) | ● | ● | ● |  |  |  | ● | ● |  | ● |  |
| **NEW** RESULTS PROFILE (how often games are close, lopsided, high, low; soccer: both teams to score, clean sheets, draws) |  | ● | ● | ● |  | ● |  |  | ● | ● |  |
| **NEW** TRAVEL & SCHEDULE SQUEEZE (road trips, home stands, games packed together, what comes next) | ● | ● | ● |  | ● |  | ● | ● |  | ● |  |
| **NEW** MINUTES WATCH (limits after a return, ceilings, minutes in one-sided games) |  |  |  |  |  |  | ● | ● | ● | ● |  |
| **NEW** PLAYER PROFILES (age, size, stronger foot / hand, experience) | ● |  |  |  |  |  | ● | ● |  | ● |  |
| **NEW** REAL'S PLAY TAGS (how Real labels each side's plays, and how often they score) |  |  | ● | ● |  | ● | ● | ● | ● | ◉ |  |
| **NEW** REAL'S BADGES (Real's labels on recent team and player performances) | ● |  |  |  |  |  | ● | ● |  | ● |  |
| **NEW** HOW THE SCORES CAME (Real's tags on every scoring play: set pieces, penalties, power play, empty net…) |  |  | ● | ● |  | ● | ● |  | ● | ● |  |
| **NEW** SHOTS, FACEOFFS & DISCIPLINE (shot and attempt share, faceoffs, PP chances for and against, finishing) | ● |  | ● | ● |  | ● | ● | ● | ● | ● |  |
| **NEW** SHOT QUALITY, ZONES & PENALTIES (shot types, distance, slot, zone faceoffs, penalties by kind, giveaways by zone) |  |  | ● | ● |  | ● | ● | ● | ● | ◉ |  |
| **NEW** GOALIE REST (who started when, save rates, back-to-back flag) | ● |  | ● | ● |  |  | ● | ● | ● | ● |  |
| **NEW** THREE STARS (who Real named in recent games) | ● |  |  |  |  |  | ● | ● |  | ● |  |
| **NEW 1.25** SHOT VOLUME & SCORE STATE (shots on goal for and against, ranges and the last three, games outshot by 10+ and how they went, blocks for and against; shots on goal per 60 and goals per 60 by the score; live: tonight's rate in tonight's state) |  |  | ● | ● |  | ● | ● | ● | ● | ◉ |  |
| **NEW 1.25** SPECIAL TEAMS MATCHUP (power play and penalty kill over the games read in full, the last 5 against the games before, the season where Real lists it; tonight's power play against the other side's kill: chances, power-play goals, at least one; short-handed goals from Real's tags) | ● |  | ● | ● |  | ● | ● | ● | ● | ● |  |
| **NEW 1.25** LATE GOALS & EMPTY NETS (3rd periods, the last 10 and 5 minutes, goals still to come after two periods, within a goal with 5 left — tied it, added one, let in the tie — overtime; the same over every NHL game on file; empty-net goals from Real's tags; live: goals still to come from this minute, not in overtime) | ● | ● | ● | ● | ● | ● |  |  | ● | ◉ |  |
| **NEW 1.26** SHOT VOLUME & SCORE STATE — saves projection and the league's score effect (tonight's shots on goal for each side from its own rate against the other's allowed, both pulled toward the league's; each likely goalie's saves and goals against at a save rate pulled toward .900 by 1000 shots — .895 for a backup — from his last starts or his season log; every NHL game on file by the score; a state under 40 minutes thin; live: the goalie in net, his saves so far plus the shots still to come at tonight's score state) |  |  | ● | ● |  | ● | ● | ● | ● | ◉ |  |
| **NEW 1.26** ICE TIME & ROLE TREND — shot rate (each skater's shots on goal per 60 over his last 10, pulled toward his season — or his whole log, or his position's usual — × his last-5 ice time × the opponent's shots allowed → a shots-on-goal projection; power-play time, last 3 against before) |  |  |  |  |  |  | ● | ● | ● | ● |  |
| **NEW 1.26** SPECIAL TEAMS MATCHUP — power-play units (each skater's share of his side's power-play time from Real's `pp toi`, the top unit at 55%+, tonight's power-play goals with him on the ice) |  |  |  | ● |  | ● | ● | ● | ● | ● |  |
| **NEW 1.31** SHOT SHARE, SHOT TOTALS & BIG LEADS (how much of the 1st period's shot share carries into the rest of regulation, how a 3-goal lead tilts the 3rd's shots, what a 2-0 lead became — 5+ goals, a 4+ win — and each side's shots for, against and the game's total over its last 10; live TONIGHT) | ● | ● | ● | ● |  | ● | ● | ● |  | ◉ |  |
| **NEW 1.31** HITS, PACE & SCORE STATE (hits for and against and the game's total, leading after two and trailing, each regular hitter's hits a game and per 60 and how often he gets one; live the pace) |  |  |  |  |  | ● | ● | ● |  | ◉ |  |
| **NEW 1.31** PERIOD ENDS (goals in a period's last 6 minutes for and against, leads with 6 minutes left kept to the break) | ● |  | ● |  | ● | ● |  | ● |  | ◉ |  |
| **NEW 1.44** BIG NIGHTS & TOP-LINE POINTS (how often each side scored or allowed 5+ in its last 20, the top three scorers' points a game, their 2+ point nights and share of the side's points, and their points on its big nights; the league's line) |  |  | ● | ● |  |  | ● | ● |  |  |  |
| **NEW 1.44** ONE-GOAL GAMES LATE (a one-goal game with 25 and with 3 minutes left: how often the side behind drew level and won, the side ahead held, the end came 2 apart; the league's line; live a one-goal 3rd period) | ● | ● | ● |  |  | ● |  | ● |  | ◉ |  |
| **NEW 1.44** PENALTIES & POWER PLAYS (penalty minutes taken and drawn, power plays and times short-handed, the game's total penalty minutes game by game, tonight's officials where Real names them, each power-play regular's shots on goal with 4+ power plays against 2 or fewer; live the pace) |  |  |  |  |  | ● | ● | ● |  | ◉ |  |
| **NEW 1.44** HITS, PACE & SCORE STATE — trailing and the game's totals (hits trailing by 2+ after two periods; the game's total hits game by game, how often 40+ and under 30) |  |  |  |  |  | ● | ● | ● |  |  |  |
| **NEW 1.44** SHOT VOLUME & SCORE STATE — the last 10 (shots allowed game by game, how it went when it held the other side under 25 or allowed 35+, and with 55%+ or under 45% of the shots) | ● |  | ● | ● |  | ● | ● | ● |  |  |  |
| **NEW 1.50** GOALIE BLOW-UPS & PULLS (how often each side's starter gave up 4+ or was pulled in its last 10 read in full and how those games went — lost by 2+ —, the shots allowed on those nights, the goals on the starter game by game; each likely goalie's own rate and save rate, his log where it holds more starts; the base rate over every start on file; live the goalies tonight) | ● | ● | ● | ● |  |  | ● | ● | ● | ◉ |  |
| **NEW 1.50** FAST STARTS & GOALS STILL TO COME (the goals by the 30th minute and how many came after to the final — overtime and a shoot-out's goal included —, after 3+ and after 0–2; the league's by the goals then; live, in regulation, the games at tonight's goals by tonight's minute) |  |  | ● | ● | ● |  |  | ● | ● | ◉ |  |
| **NEW 1.50** BIG NIGHTS & TOP-LINE POINTS — the total's tail (the game's total over each side's last 20, both sides together and the league's: average, P25–P75, 6+ / 7+ / 8+ against a plain Poisson total of the same average) |  |  | ● | ● |  |  |  |  | ● |  |  |
| **NEW 1.50** SHOT VOLUME & SCORE STATE — against the opponents' usual and the shooters by volume (what each side held its opponents to against what they usually take and allow; each regular shooter's shots on goal in his side's low- and high-volume games — a check on ICE TIME & ROLE TREND) |  |  |  | ● |  | ● | ● | ● | ● |  |  |
| **NEW 1.59** PERIOD GOAL DISTRIBUTION (each side's goals for and against by period over its last ~20 minute by minute, a scoreless 3rd and a 3rd over 1.5, and how a 3rd that starts level goes — 0, 1, 2+ goals and overtime; the league's line; live in the 3rd) |  |  | ● | ● | ● | ● |  | ● |  | ◉ |  |
| **NEW 1.59** SHOTS ALLOWED & SHOOTERS (shots for and against a game, allowed P25–P75 and under 25, the share of the shots; the league's shots a side; each key shooter's shots on goal scaled by what tonight's defence allows against the league) |  |  |  |  |  | ● | ● | ● |  |  |  |
| **NEW 1.59.1** QUIET STARTS BY PLAYER (a regular shooter (1.5+ shots on goal in the first two periods) with none by then: his 3rd period, his game, how often he still reached his usual game; the league's line; live TONIGHT in the 3rd — from each player's shots on goal by period, recorded in the play-by-play summary from 1.59.1 on) |  |  |  |  |  |  | ● | ● |  | ◉ |  |
| **NEW 1.67** FACEOFF PACE (each side's faceoffs a game and win rate over its last 10 read in full, each regular centre's faceoffs taken and won a game; tonight's expected faceoffs from both sides' games and each centre's share of them, won at his own rate pulled toward 50% against the other side's rate (log5); a centre Real lists out tonight marked and his share spread over those who play; live, tonight's so far from Real's box) |  |  |  |  |  | ● | ● | ● |  | ◉ |  |
| **NEW 1.69** OVERTIME BUMP (each side's one-goal games over its last 20 minute by minute and how many went past regulation, its overtime record, the league's rate; each top skater's ice time, shots on goal, points and assists in the games that went past regulation against those decided in it — a shoot-out's goal in no skater's line) | ● |  | ● |  |  | ● | ● | ● |  | ● |  |
| **NEW 1.69** PP UNIT POINTS (each side's power plays a game over its last games read in full, how often 5+ and 2 or fewer, each power-play regular's points — 1+ and 2+ point nights — on its busy and quiet power-play nights; tonight's expected power plays from each side's own against the other's times short-handed) |  |  |  | ● |  | ● | ● | ● | ● | ● |  |
| **NEW 1.69** PENALTY DISCIPLINE BY PLAYER (how often a skater took 4+ penalty minutes or 10+, how those games went and the power plays they handed over, the most penalised skaters, the other side's power-play conversion — what a minor costs in goals) |  | ● |  | ● |  | ● | ● | ● |  | ● |  |
| **NEW 1.69** LATE GOALS BY TRAILING SIDE (a one-goal game after two periods: how often the side behind gave up another before 57' and from 57', drew level first, the side ahead added one; a side a goal behind at any moment of the 3rd conceding the next goal; the league's line) | ● | ● | ● | ● | ● |  |  | ● | ● | ◉ |  |
| **NEW 1.69** COMEBACK RATE (each side's last 20 minute by minute and the league's: down 2+ and drew level — and went to overtime — or won; up 2+ and let it go level or lost; the league's by whether the deficit came by the end of the 2nd or in the 3rd) | ● | ● |  |  |  | ● |  |  |  | ◉ |  |
| **NEW 1.69** SHOT QUALITY LIVE (in play only: each side's shots on goal tonight by spot — the slot, 20 ft or closer, 40+ ft, the average distance — against its usual on file, and the goals those shots would give at the league's own rates by spot beside the goals scored) | ● | ● | ● | ● |  |  |  |  |  | ◉ |  |
| **NEW 1.69** IN-GAME MINUTES SHORTFALL (in play only, after 15 minutes: a regular skater — 12+ minutes a game in his last 10 — at 70% or less of his usual ice time for the minutes played, his shots so far and Real's in-game injury where it lists him) |  |  |  |  |  |  | ● | ● |  | ◉ |  |
| **NEW 1.69** SHOT VOLUME & SCORE STATE — shot share by player (each regular shooter's share of his side's shots on goal over the games read in full × tonight's projected shots for the side: his expected shots, 2+ and 3+ at that against his own 2+ / 3+ nights, live his shots so far — a check on ICE TIME & ROLE TREND's projection, never one of its own) |  |  |  |  |  |  | ● | ● | ● | ◉ |  |

## MLB

10 new readings, 30 existing, and in 1.26 one new and three deepened (from the boxes, logs and play-by-play summaries already read — no extra request, no re-read). Weather, wind, roof and the umpires come straight from Real's game details (listed in every MLB game seen).

| Reading | Winner | Spread | Total | Team totals | Halves / periods | Other markets | Player props | Projections tab | Safer lines | Live read & 2nd look | Script's own maths |
|---|:-:|:-:|:-:|:-:|:-:|:-:|:-:|:-:|:-:|:-:|---|
| LIVE NOW (score, clock) and the game header | ● | ● | ● | ● | ● | ● | ● | ● | ● | ◉ | live tracker: every live price starts from the score and the clock |
| LIVE SITUATION (ball, down and distance, Real's insights, clutch, bonus, injuries tonight, runs) | ● |  | ● | ● | ● | ● | ● | ● |  | ◉ | live tracker: a player hurt tonight adds little or nothing more |
| STANDINGS / RECORDS | ● | ● |  |  |  |  |  |  |  |  |  |
| STANDINGS & STRENGTH OF SCHEDULE | ● | ● | ● |  |  |  |  |  |  | ● |  |
| REST & SCHEDULE | ● | ● | ● |  |  |  | ● | ● |  | ● |  |
| TEAM STRENGTH (season, league ranks) | ● | ● | ● | ● |  | ● |  |  |  | ● |  |
| TEAM SPLITS (home / away, last 10) | ● | ● | ● | ● | ● |  |  |  |  | ● |  |
| {TEAM} SEASON STATS (every column Real shows) | ● | ● | ● | ● |  | ● | ● | ● |  | ● |  |
| TEAM BOX AVERAGES (for and allowed) |  |  | ● | ● |  | ● | ● | ● | ● | ● | what a team-stat pick's own projection supports (corners, cards, shots, sacks…) |
| SCORING BASELINE & DATA COVERAGE | ● | ● | ● | ● |  |  |  |  | ● | ● |  |
| **NEW 1.58.3** TODAY IN THIS COMPETITION (the games of the same competition — soccer: the same competition name; other sports: the league — finished today before this one, each total and the average beside the sport's typical total; a light cross-check on the total only) |  |  | ● | ● |  |  |  |  | ● |  |  |
| DEFENSE VS POSITION |  |  |  |  |  |  | ● | ● | ● | ● |  |
| REAL POWER RATINGS (7-day, 30-day, season) | ● | ● |  |  |  |  | ● | ● |  | ● |  |
| WITH / WITHOUT (games a key player missed) | ● | ● | ● | ● |  |  | ● | ● | ● | ● |  |
| MINUTES / ICE TIME & ROLE TREND |  |  |  |  |  |  | ● | ● | ● | ● |  |
| PITCHING STAFF & PARK (starters, rotation, bullpen workload, runs at this park) | ● |  | ● | ● | ● |  | ● | ● | ● | ● |  |
| PLATE APPEARANCES (scorebooks: times through the order, batted balls) |  |  | ● | ● | ● |  | ● | ● | ● | ● |  |
| CONTACT QUALITY (every batted ball: exit velocity, launch angle, xBA) |  |  | ● | ● |  |  | ● | ● | ● | ● |  |
| GAME FLOW (how recent games unfolded) | ● | ● | ● |  | ● | ● |  |  |  | ● |  |
| HEAD-TO-HEAD (this season and last) | ● | ● | ● |  | ● |  |  |  |  | ● |  |
| HEAD-TO-HEAD LINEUPS (who played when they last met) | ● | ● |  |  |  |  | ● |  |  | ● |  |
| MINUTE BY MINUTE (games in the same spot, scoring by stretch, live pace) | ● | ● | ● | ● | ● |  |  |  | ● | ◉ |  |
| PLAY BY PLAY (every play by period: attempts, droughts, runs, Real's play ratings) |  |  | ● | ● | ● | ● | ● | ● | ● | ◉ |  |
| REAL RATINGS, RANGES & ATTEMPTS (each stat's low / avg / high) |  |  |  |  |  |  | ● | ● | ● | ● | ranges set the spread behind script-made safer lines and the tracker |
| {SIDE} — LAST N GAMES IN FULL (period scores and box scores) | ● | ● | ● | ● | ● | ● | ● | ● | ● | ● |  |
| INJURIES / STATUS | ● | ● | ● | ● |  |  | ● | ● | ● | ◉ |  |
| LINEUP INFO (Real's confirmed line-up) | ● | ● | ● |  |  |  | ● | ● |  | ● |  |
| REAL POLLS (crowd votes) | ● |  |  |  |  |  |  |  |  | ● | the poll answers on the Polls tab |
| WHAT PEOPLE ON REAL ARE SAYING · WHAT PEOPLE SAID IN EACH SIDE'S LAST GAMES · AVAILABILITY CHATTER | ● |  |  |  |  |  | ● | ● |  | ● |  |
| KEY PLAYERS — LAST GAMES (logs, season averages, venue and vs-opponent splits) |  |  |  |  |  |  | ● | ● | ● | ● | hit rates are recounted from these logs — and, new, again at tonight's venue |
| YOUR TRACK RECORD (graded games) | ● | ● | ● | ● | ● | ● | ● | ● | ● | ● | calibration of every confidence, never past what the pick's own projection supports |
| **NEW** WEATHER, VENUE & OFFICIALS (whatever Real lists: roof, temperature, wind, stadium, referee / umpires, the occasion) |  |  | ● | ● | ● | ● | ● | ● | ● | ● |  |
| **NEW** STAKES & SETTING (play-off series state, pre-season, rankings, week; what kind of games the form came from) | ● | ● | ● |  |  |  | ● | ● |  | ● |  |
| **NEW** RESULTS PROFILE (how often games are close, lopsided, high, low; soccer: both teams to score, clean sheets, draws) |  | ● | ● | ● |  | ● |  |  | ● | ● |  |
| **NEW** TRAVEL & SCHEDULE SQUEEZE (road trips, home stands, games packed together, what comes next) | ● | ● | ● |  | ● |  | ● | ● |  | ● |  |
| **NEW** PLAYER PROFILES (age, size, stronger foot / hand, experience) | ● |  |  |  |  |  | ● | ● |  | ● |  |
| **NEW** REAL'S PLAY TAGS (how Real labels each side's plays, and how often they score) |  |  | ● | ● |  | ● | ● | ● | ● | ◉ |  |
| **NEW** REAL'S BADGES (Real's labels on recent team and player performances) | ● |  |  |  |  |  | ● | ● |  | ● |  |
| **NEW** HOW THE SCORES CAME (Real's tags on every scoring play: set pieces, penalties, power play, empty net…) |  |  | ● | ● |  | ● | ● |  | ● | ● |  |
| **NEW** LEFT / RIGHT SPLITS, PITCH MIX & CONTACT (vs LHP / RHP, by batter side, every pitcher's hand, mix, velocity, whiffs; contact; RISP) | ● |  | ● | ● | ● | ● | ● | ● | ● | ◉ |  |
| **NEW** BATTING ORDER (who usually hits where) |  |  |  | ● |  |  | ● | ● | ● | ● |  |
| **NEW 1.26** PITCHING STAFF & PARK — starter leash (each likely starter — tonight's, next up in the rotation, a key player — over his last 8 starts from his log and the boxes: pitches an inning and a batter, the usual exit and its P25–P75, 6+ inning starts, the most outs → the outs and batters to expect and strikeouts at his own rate; a tight leash after a short start or a long gap; live: the outs still to come) | ● |  | ● | ● | ● |  | ● | ● | ● | ◉ |  |
| **NEW 1.26** PITCHING STAFF & PARK — bullpen availability (replaces "bullpen, last 3 days": likely out or limited from each reliever's pitches on each of the last four days — a doubleheader one day — save / hold / blown-save marks, the rested arms, the pen's ERA weighted by innings, whole against available tonight; live: who is in tonight) | ● |  | ● | ● | ● |  |  |  | ● | ● |  |
| **NEW 1.26** STRIKEOUT MATCHUP (each likely starter's strikeout rate pulled toward the league's .222 by 150 batters, met with the nine he faces — tonight's or last game's — against his hand by log5, weighted by how often each slot comes up for the batters his leash gives him; a whiff check; live: strikeouts so far plus the rest) |  |  |  | ● |  | ● | ● | ● | ● | ◉ |  |
| **NEW 1.26** LEFT / RIGHT SPLITS, PITCH MIX & CONTACT — velocity trend (each pitcher's primary fastball by outing, the newest against the ones before, down 1.5+ flagged; live: tonight against his usual and the fade from his first inning to his latest) |  |  | ● | ● | ● |  | ● | ● | ● | ◉ |  |

## College baseball

9 new readings, 29 existing, and in 1.26 one new and two deepened (no extra request). Real's college-baseball play-by-play carries no pitch tracking or pitcher hand (batter side, outs and pitch calls it does), so the left / right and pitch-mix reading is MLB-only.

| Reading | Winner | Spread | Total | Team totals | Halves / periods | Other markets | Player props | Projections tab | Safer lines | Live read & 2nd look | Script's own maths |
|---|:-:|:-:|:-:|:-:|:-:|:-:|:-:|:-:|:-:|:-:|---|
| LIVE NOW (score, clock) and the game header | ● | ● | ● | ● | ● | ● | ● | ● | ● | ◉ | live tracker: every live price starts from the score and the clock |
| LIVE SITUATION (ball, down and distance, Real's insights, clutch, bonus, injuries tonight, runs) | ● |  | ● | ● | ● | ● | ● | ● |  | ◉ | live tracker: a player hurt tonight adds little or nothing more |
| STANDINGS / RECORDS | ● | ● |  |  |  |  |  |  |  |  |  |
| STANDINGS & STRENGTH OF SCHEDULE | ● | ● | ● |  |  |  |  |  |  | ● |  |
| REST & SCHEDULE | ● | ● | ● |  |  |  | ● | ● |  | ● |  |
| TEAM STRENGTH (season, league ranks) | ● | ● | ● | ● |  | ● |  |  |  | ● |  |
| TEAM SPLITS (home / away, last 10) | ● | ● | ● | ● | ● |  |  |  |  | ● |  |
| {TEAM} SEASON STATS (every column Real shows) | ● | ● | ● | ● |  | ● | ● | ● |  | ● |  |
| TEAM BOX AVERAGES (for and allowed) |  |  | ● | ● |  | ● | ● | ● | ● | ● | what a team-stat pick's own projection supports (corners, cards, shots, sacks…) |
| SCORING BASELINE & DATA COVERAGE | ● | ● | ● | ● |  |  |  |  | ● | ● |  |
| **NEW 1.58.3** TODAY IN THIS COMPETITION (the games of the same competition — soccer: the same competition name; other sports: the league — finished today before this one, each total and the average beside the sport's typical total; a light cross-check on the total only) |  |  | ● | ● |  |  |  |  | ● |  |  |
| DEFENSE VS POSITION |  |  |  |  |  |  | ● | ● | ● | ● |  |
| REAL POWER RATINGS (7-day, 30-day, season) | ● | ● |  |  |  |  | ● | ● |  | ● |  |
| WITH / WITHOUT (games a key player missed) | ● | ● | ● | ● |  |  | ● | ● | ● | ● |  |
| MINUTES / ICE TIME & ROLE TREND |  |  |  |  |  |  | ● | ● | ● | ● |  |
| PITCHING STAFF & PARK (starters, rotation, bullpen workload, runs at this park) | ● |  | ● | ● | ● |  | ● | ● | ● | ● |  |
| PLATE APPEARANCES (scorebooks: times through the order, batted balls) |  |  | ● | ● | ● |  | ● | ● | ● | ● |  |
| GAME FLOW (how recent games unfolded) | ● | ● | ● |  | ● | ● |  |  |  | ● |  |
| HEAD-TO-HEAD (this season and last) | ● | ● | ● |  | ● |  |  |  |  | ● |  |
| HEAD-TO-HEAD LINEUPS (who played when they last met) | ● | ● |  |  |  |  | ● |  |  | ● |  |
| MINUTE BY MINUTE (games in the same spot, scoring by stretch, live pace) | ● | ● | ● | ● | ● |  |  |  | ● | ◉ |  |
| PLAY BY PLAY (every play by period: attempts, droughts, runs, Real's play ratings) |  |  | ● | ● | ● | ● | ● | ● | ● | ◉ |  |
| REAL RATINGS, RANGES & ATTEMPTS (each stat's low / avg / high) |  |  |  |  |  |  | ● | ● | ● | ● | ranges set the spread behind script-made safer lines and the tracker |
| {SIDE} — LAST N GAMES IN FULL (period scores and box scores) | ● | ● | ● | ● | ● | ● | ● | ● | ● | ● |  |
| INJURIES / STATUS | ● | ● | ● | ● |  |  | ● | ● | ● | ◉ |  |
| LINEUP INFO (Real's confirmed line-up) | ● | ● | ● |  |  |  | ● | ● |  | ● |  |
| REAL POLLS (crowd votes) | ● |  |  |  |  |  |  |  |  | ● | the poll answers on the Polls tab |
| WHAT PEOPLE ON REAL ARE SAYING · WHAT PEOPLE SAID IN EACH SIDE'S LAST GAMES · AVAILABILITY CHATTER | ● |  |  |  |  |  | ● | ● |  | ● |  |
| KEY PLAYERS — LAST GAMES (logs, season averages, venue and vs-opponent splits) |  |  |  |  |  |  | ● | ● | ● | ● | hit rates are recounted from these logs — and, new, again at tonight's venue |
| YOUR TRACK RECORD (graded games) | ● | ● | ● | ● | ● | ● | ● | ● | ● | ● | calibration of every confidence, never past what the pick's own projection supports |
| **NEW** WEATHER, VENUE & OFFICIALS (whatever Real lists: roof, temperature, wind, stadium, referee / umpires, the occasion) |  |  | ● | ● | ● | ● | ● | ● | ● | ● |  |
| **NEW** STAKES & SETTING (play-off series state, pre-season, rankings, week; what kind of games the form came from) | ● | ● | ● |  |  |  | ● | ● |  | ● |  |
| **NEW** RESULTS PROFILE (how often games are close, lopsided, high, low; soccer: both teams to score, clean sheets, draws) |  | ● | ● | ● |  | ● |  |  | ● | ● |  |
| **NEW** TRAVEL & SCHEDULE SQUEEZE (road trips, home stands, games packed together, what comes next) | ● | ● | ● |  | ● |  | ● | ● |  | ● |  |
| **NEW** PLAYER PROFILES (age, size, stronger foot / hand, experience) | ● |  |  |  |  |  | ● | ● |  | ● |  |
| **NEW** REAL'S PLAY TAGS (how Real labels each side's plays, and how often they score) |  |  | ● | ● |  | ● | ● | ● | ● | ◉ |  |
| **NEW** REAL'S BADGES (Real's labels on recent team and player performances) | ● |  |  |  |  |  | ● | ● |  | ● |  |
| **NEW** HOW THE SCORES CAME (Real's tags on every scoring play: set pieces, penalties, power play, empty net…) |  |  | ● | ● |  | ● | ● |  | ● | ● |  |
| **NEW** BATTING ORDER (who usually hits where) |  |  |  | ● |  |  | ● | ● | ● | ● |  |
| **NEW 1.26** PITCHING STAFF & PARK — the college starter (Real's college box marks him only `started: 1`: he is named, and left out of the pen), starter leash by weekend and midweek, bullpen availability (as MLB's) | ● |  | ● | ● | ● |  | ● | ● | ● | ◉ |  |
| **NEW 1.26** WEEKEND VS MIDWEEK (each side's last 20 by Real's day — Fri–Sun weekend, a series' Thursday opener or Monday finale too, Tue / Wed midweek, postseason left out: runs for and against; the starters by kind from the boxes — innings, pitches, earned runs, 5+ inning starts, pitchers a game; tonight's kind) | ● | ● | ● | ● | ● |  | ● | ● | ● | ● |  |

## Tennis

5 new readings, 9 existing, and in 1.26 one new and two deepened. Tennis has no team tables on Real; the serve-and-return reading is built from each player's last 8 matches — since 1.26 from every point of Real's set histories (each Set play's point history), read once more for a match saved before (at most 6 a player a reading).

| Reading | Winner | Spread | Total | Team totals | Halves / periods | Other markets | Player props | Projections tab | Safer lines | Live read & 2nd look | Script's own maths |
|---|:-:|:-:|:-:|:-:|:-:|:-:|:-:|:-:|:-:|:-:|---|
| LIVE NOW (score, clock) and the game header | ● | ● | ● | ● | ● | ● | ● | ● | ● | ◉ | live tracker: every live price starts from the score and the clock |
| STANDINGS / RECORDS | ● | ● |  |  |  |  |  |  |  |  |  |
| {SIDE} — LAST N GAMES IN FULL (period scores and box scores) | ● | ● | ● | ● | ● | ● | ● | ● | ● | ● |  |
| INJURIES / STATUS | ● | ● | ● | ● |  |  | ● | ● | ● | ◉ |  |
| LINEUP INFO (Real's confirmed line-up) | ● | ● | ● |  |  |  | ● | ● |  | ● |  |
| REAL POLLS (crowd votes) | ● |  |  |  |  |  |  |  |  | ● | the poll answers on the Polls tab |
| WHAT PEOPLE ON REAL ARE SAYING · WHAT PEOPLE SAID IN EACH SIDE'S LAST GAMES · AVAILABILITY CHATTER | ● |  |  |  |  |  | ● | ● |  | ● |  |
| KEY PLAYERS — LAST GAMES (logs, season averages, venue and vs-opponent splits) |  |  |  |  |  |  | ● | ● | ● | ● | hit rates are recounted from these logs — and, new, again at tonight's venue |
| YOUR TRACK RECORD (graded games) | ● | ● | ● | ● | ● | ● | ● | ● | ● | ● | calibration of every confidence, never past what the pick's own projection supports |
| **NEW** WEATHER, VENUE & OFFICIALS (whatever Real lists: roof, temperature, wind, stadium, referee / umpires, the occasion) |  |  | ● | ● | ● | ● | ● | ● | ● | ● |  |
| **NEW** STAKES & SETTING (play-off series state, pre-season, rankings, week; what kind of games the form came from) | ● | ● | ● |  |  |  | ● | ● |  | ● |  |
| **NEW** PLAYER PROFILES (age, size, stronger foot / hand, experience) | ● |  |  |  |  |  | ● | ● |  | ● |  |
| **NEW** MATCH SET-UP, SETS & TIEBREAKS (surface, best-of, round, seeds; sets, tiebreaks, deciders, form on this surface; meetings set by set) | ● | ● | ● |  | ● | ● | ● | ● | ● | ◉ |  |
| **NEW** SERVE & RETURN (first serve in, points behind each serve, aces, double faults, holds, breaks, break points) | ● | ● | ● |  | ● | ● | ● | ● | ● | ◉ |  |
| **NEW 1.26** SERVE & RETURN — every point (holds, breaks, break points saved and converted, service and return points, tiebreak points from Real's set histories; first serve, aces and double faults still from the notable games, and the partial note names only those; breaks of serve graded every time) | ● | ● | ● |  | ● | ● | ● | ● | ● | ◉ |  |
| **NEW 1.26** MATCH SET-UP, SETS & TIEBREAKS — deepened (a win where the other player retired counts as a win — Real's winner first; games a match with its spread and range and how close the sets were, matches played out only; after winning and after losing the 1st set; each opponent with Real's rank and seed, and the record against Real's top 10 / 11–50 / 51+; each player's load — rest, matches, sets, tiebreaks and set time in the last 4 and 7 days, HEAVY, a match he retired from or a walkover, who is the fresher) | ● | ● | ● |  | ● | ● |  | ● | ● | ● | 1.67.0: the load and the meetings kept as `tnx` (numbers only), the panel's Match tile before the start — who is the fresher by this section's own rule |
| **NEW 1.26** SETS & TOTAL GAMES MODEL (each player's hold, break and point rates from every point, pulled toward both samples' averages, met tonight → an exact set and match recursion, best of 3 or 5: the match, a set, the 1st set, set scores, a deciding set, a tiebreak in a set and in the match, games a set, total games and its middle half; live from the sets, games and server; 40+ service games each, "thin" under 80; without them, the chance of a set from set records alone) | ● | ● | ● |  | ● | ● |  | ● | ● | ◉ | the script's own set and match maths (as the goals model is soccer's); 1.67.0: kept as `tnr`, the panel's Match tile — the set maths now from the score, the game in play's hold, the games still to come |
| **NEW 1.69** BREAK COUNT PACE (each player's breaks of serve a set and break points a return game from his own matches point by point — a set's breaks only from matches with every game read —, his break points faced on serve; tonight by the set maths' holds: each player's breaks, return games and the break points they come from by how many sets the match goes, and the lines over 0.5, 1.5…; live, the breaks still to come from the score) |  |  |  |  |  | ● | ● | ● |  | ◉ | the set maths walked game by game, each game a hold or a break, the match set by set with each set's first server by the rule (`tnBrkSet` / `tnBrkMatch`) |
| **NEW 1.69** SERVE & RETURN — aces and double faults tonight (each player's a service game — from matches Real listed whole, else his notable games' rate a service point × his points a service game from every point, else the notable games alone, said to run high —, met with tonight's service games by how many sets it goes, each count Poisson at its mean) |  |  |  |  |  | ● | ● | ● |  |  | tonight's service games from the same walk (`tnServeCounts`) |

1.67.0 (i) adds no tennis section: the Match tile (in play the situation, the set maths now and the run of games; before the start the load and the meetings; at the final the match in numbers) is the panel's, from what SETS & TOTAL GAMES MODEL and MATCH SET-UP already worked out and Real's `/light`.

## UFC

New in 1.26 (UFC and golf had no table before). The fighters' own pages on Real — their fights and Real's career rates — are read since 1.26 (two GETs a reading), confirmed on a signed-out crawl. A fight's own box (`/stats`) is not used: Real's page hides it, and the crawl never saw one.

| Reading | Winner | Spread | Total | Team totals | Halves / periods | Other markets | Player props | Projections tab | Safer lines | Live read & 2nd look | Script's own maths |
|---|:-:|:-:|:-:|:-:|:-:|:-:|:-:|:-:|:-:|:-:|---|
| LIVE NOW and the game header (card segment, weight class, scheduled rounds) | ● |  | ● |  | ● | ● |  | ● |  | ◉ |  |
| FIGHTERS (record, weight class, country, DOB, height, stance) | ● |  |  |  |  | ● |  | ● |  | ● |  |
| {FIGHTER} — LAST N (each fight's result and how it ended) | ● |  | ● |  | ● | ● | ● | ● |  | ● |  |
| GAME FLOW (which round each fighter's wins and losses came in, by decision or finish) | ● |  | ● |  | ● | ● |  | ● |  | ● |  |
| REAL POLLS · WHAT PEOPLE ON REAL ARE SAYING | ● |  |  |  |  |  |  |  |  | ● |  |
| **NEW 1.26** GAME FLOW — distance line (each fighter's distance share and how his last 10 fights ended — KO/TKO, submission, decision — read from Real's results and contexts on its count-down round clock; finish rates pulled toward 25% by 4 fights → the fight goes the distance, each fighter inside it, a finish a round, the expected fight time from the scheduled rounds on Real's card; live: the round from Real's Round plays) | ● |  | ● |  | ● | ● | ● | ● | ● | ◉ | the script's own distance and fight-time estimate |
| **NEW 1.26** STRIKES & TAKEDOWNS PER MINUTE (each fighter's career rates on Real — significant strikes landed and absorbed a minute, accuracy, defence, knockdowns, takedown tries a 15 with landed and defended shares, submission tries, average fight time; 3+ fights, thin at 2 — met tonight: landing against the other's absorbing × the expected fight time, and over the full distance; takedowns against the other's defence) |  |  |  |  |  | ● | ● | ● | ● | ● | the script's own strike and takedown projection |
| **NEW 1.26** FIGHTERS — layoff (when each last fought and how it ended; a year or more out is a LONG LAYOFF) | ● |  |  |  |  | ● |  | ● |  | ● |  |
| **NEW 1.69** STRIKES & TAKEDOWNS PER MINUTE — by how the fight ends (each fighter's significant strikes and takedowns at a finish in each round — its chance and the mean minute it comes at — and at the distance, in a round begun, and each strikes line as the minutes it needs at his rate against how often the fight lasts that long; at the distance line's finish chance a round) |  | ● | ● |  | ● | ● | ● | ● |  |  | a constant finish hazard a round from the distance line (`ufcStrikesEnd`, `ufSurv`, `ufFinMin`, `ufRoundMins`) |
| **NEW 1.69** GAME FLOW — decisions and cards (each fighter's decisions on file: won and lost by Real's word — UD, SD, MD —, his cards, the clean sweeps; tonight a decision to each — the decision records met — and each winning by the sweep score, 30-27 or 50-45, on all three cards and on at least one) | ● |  |  |  |  | ● |  | ● |  |  | log5 of the decision records, the sweeps on file pulled toward a third (`ufcCards`) |

1.69.0 (g) adds no UFC section either: it takes STRIKES & TAKEDOWNS PER MINUTE and GAME FLOW deeper (the rows above).

1.67.0 (j) adds no UFC section: the fight's lines on Team picks (the distance line above, kept on the reading as `uf`; the fight now from Real's round and clock; how it ended against the reading's lines) are the panel's, drawn from what this table already reads.

## Golf

New in 1.26. The key golfers are now the field's top 20 by ranking plus anyone with a prop (34 at most) — a golfer's "team" on Real is his flag, so the old nine-a-team choice picked by country — and their season logs are kept 12 hours, so only the first reading of a day reads them. ROUND CONDITIONS and COURSE HISTORY, which waited for a signed-in look (a tournament's leaderboard and past editions were not reachable signed out), are read from 1.67.0 (j) off the leaderboard and last year's board the briefing already holds — no request of their own.

| Reading | Winner | Top-N / position | Score to par | Rounds | Other markets | Player props | Projections tab | Live read |
|---|:-:|:-:|:-:|:-:|:-:|:-:|:-:|:-:|
| GAME (tournament, course, purse, defending champion) | ● | ● | ● |  |  |  | ● | ● |
| FIELD (with Real's ranking and status) | ● | ● |  |  |  |  | ● | ● |
| CURRENT LEADERBOARD | ● | ● | ● | ● | ● |  | ● | ◉ |
| LAST YEAR AT THIS EVENT (top 25) | ● | ● | ● |  |  |  | ● | ● |
| KEY PLAYERS — LAST GAMES (each golfer's log, season numbers with rank) | ● | ● | ● | ● | ● | ● | ● | ● |
| **NEW 1.26** RECENT FORM (each contender's last 8 events, newest first: finishes, cuts made, top-10s and a weighted average finish — the newest counting most, a missed cut or withdrawal as 70 — sorted by it; under 3 events thin) | ● | ● | ● |  | ● |  | ● | ● |
| **NEW 1.59** SCORING SWINGS (each contender's rounds in his last events: average round, how far his rounds spread, best and worst, event averages; where Real lists a putting number, its spread and his average finish in better and worse putting weeks) | ● | ● | ● | ● |  |  | ● | ● |
| **NEW 1.59** FIELD SCORE SPREAD (last year at this event: the winner's score to par and the 2nd, 3rd, 5th, 10th and 20th, with the strokes behind) | ● | ● | ● |  |  |  | ● |  |
| **NEW 1.67** ROUND CONDITIONS (the field's scoring by round on Real's leaderboard: each whole round's average against par — the par read from Real's own rounds and scores to par —, its low and high and the share under par; the round being played so far, against the last whole round; the cut — where it fell once Real marks missed cuts, else projected at the 65th score while rounds 1–2 are played, top 65 and ties, said as the PGA Tour's rule; the leader's, 5th, 10th and 20th scores now) | ● | ● | ● | ● | ● |  | ● | ◉ |
| **NEW 1.67** COURSE HISTORY (each contender's row on last year's board at this event — his finish, score to par and rounds there, a missed cut too — and his rounds there against his rounds in his last events; best finish first, 2+ contenders, one edition only: a lean, not a rule) | ● | ● | ● | ● |  |  | ● |  |
| **NEW 1.69** KEY PLAYERS — finishes counted (each key golfer's last events: top 5 / 10 / 20 and inside 10.5 / 20.5 / 30.5 counted, cuts made, the median finish and his made cuts' median, his score to par where he made the cut) |  | ● | ● |  |  | ● | ● |  |
| **NEW 1.69** LAST YEAR AT THIS EVENT — both ways (the score each place took, how many finished at or under each score from the winner's to 20th's, and each key golfer's usual finish where he makes the cut at the score that place took here last year) |  | ● | ● |  |  | ● | ● |  |
