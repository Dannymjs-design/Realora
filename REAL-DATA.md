# What Real offers — every endpoint and field found (Realora 1.19)

How this list was made:

1. **The script's own reads** (signed in, in your browser): everything `collect()` asks Real for.
2. **A crawl of Real's web app as a signed-out visitor**, all 11 sports (NFL, college football, NBA, WNBA, men's and women's college
   basketball, NHL, MLB, college baseball, soccer, tennis): the home and day slates, game pages (Feed, Game and both team tabs),
   live, finished and upcoming games, player box-score pages, team pages, play pages, tag pages, polls, news and comments — recording
   every request the app made: **about 40 distinct endpoints (58 URL patterns)**, about 300 response samples. Only navigation was clicked (never a poll option,
   vote, comment box, prediction or check-in); every request the app made was a GET.

Signed out, Real answers 401 for ratings, the home menu and prediction embeds and 400 for roster stats; those are covered by the
script's signed-in reads. **Not done from here: watching a signed-in session** — that needs your own Chrome (see CLAUDE.md, Testing).

Rules the script keeps: **GET only**, two requests at a time with gaps, back-off on 429, finished games read once and kept.

## 1. Endpoints the script reads

| Endpoint | What is taken from it | Kept |
|---|---|---|
| `/games/{id}/sport/{s}/light` | the game: score, clock, period, status, season type, **series state, rankings, week, channel, context ("Agg 2-1"; in soccer "+N", the fourth official's added-time board, in a half's last minutes and its added time, cleared at Half / FT — read since 1.70.2), competition code** (new), possession, NFL down / distance, Real's live notices and situational insights, clutch flag, bonus, timeouts | live |
| `/games/{id}/sport/{s}/situational-insight?id&revision` | detail behind up to three live insights (personnel, run / pass by down, success rate) | live |
| `/games/{id}/sport/{s}/stats` | player box scores (every column, `started`, minutes, fouls, **performance tags** (new)); team box scores (every column; soccer also **line-up with formation, bench with sub-on minutes, the map of sub-off / sub-on minutes** (new) — the whole game's, both sides' players, the same map in each team box (1.70.2)); period scores; **game details: stadium, stage, referee / umpires, roof, temperature, wind** (new); **scorers with minutes, red cards, stage name, NHL three stars** (new); in-game injuries, runs, lead changes; previous meetings (tennis: set by set, new) | finished games once; live, the game on screen's box every 12 s while you watch it in play (20 s before 1.66) and at once on a score — at most one read in 6 s a game, a second 4.8 s on where a score is an event (1.66.0) |
| `/games/{id}/sport/{s}/players` | both squads: position, injury status, season averages, Real rankings, **birth date, height, weight, foot / hand details, experience** (new, when present) | per reading; and — the late-news check (1.58) — again at most every 6 minutes (10 before 1.66) in the last 75 minutes before the start of the game on screen (soccer: `/stats` too, for the elevens) |
| `/games/{id}/sport/{s}/posts`, `/polls/{id}` | Real's polls and posts for the game (crowd votes; a spread poll's own `spreadDisplay` — "TEX by 50.5" — in its words in REAL POLLS, a poll posted before the game only, 1.66.0) | per reading; and (1.66.0) `/polls/{id}` again while the Polls tab shows the game on screen — one poll a turn (9 s), each at most every 36 s, until Real's `locksAt` (a pre-game poll never after the start); the options' names and votes only, in tab memory |
| `/comments/type/game/entity/{id}?sport`, `/comments/type/post/entity/{id}?sport` | what people say about this game, the most-discussed posts (now up to 6), and each side's last two games (now 30 comments each, longer) | finished games once; and the game on screen's own chat in play — every 36 s at most while something on screen reads it (1.54 / 1.55; a minute before 1.66), every 12 s while the game is in play with a reading of it, the panel open and the tab in front (1.66.0: the comments this tab hasn't read before read for situations of play that move the live projection — `cs*`; tab memory only, never stored) |
| `/games/{id}/sport/{s}/gamelineup` | Real's confirmed line-up | per reading |
| `/games/{id}/sport/{s}/plays` | the latest plays (live) | live |
| `/games/{id}/sport/{s}/momentum` | minute-by-minute score and momentum of 20 games a side, head-to-heads, tonight | finished games once |
| `/games/{id}/sport/{s}/feed?version=2&view=all&viewFrame=default` | **every play** of each side's last 6 games (10 in baseball) and tonight's. Used before for counts by period, droughts, runs and Real's play ratings. **New: scoring plays with Real's tags and distance; tag counts; football downs, distance, drives, EPA, field position, throw direction, YAC; hockey shot type, distance, x / y, zone faceoffs, penalty kind and minutes; baseball batter side, pitcher hand, every pitch (type, speed, call), hit data (exit velocity, xBA, trajectory), runners; soccer shot xG, distance, passes in the build-up, cards, substitutions, long possessions, VAR; basketball clutch time, assisted baskets, shot distance.** Tennis (new): every point — server, winner, ace, double fault, first-serve fault, break — of each player's last 8 matches and tonight's | finished games once |
| `/games/{id}/sport/{s}/feed?version=2&view=top&viewFrame=default` | Real's top plays per period | finished games once |
| `/games/{id}/sport/{s}/shotchart` (basketball), `/scorebook` (baseball) | every shot by zone; every plate appearance, **batting order** (new use) | finished games once |
| `/games/{id}/sport/{s}/teamselect` | which side Real's fans back | per reading |
| `/tags/{id}/sport/{s}/info` (new) | Real's name for a play tag or badge (corner kick, power play, pick six, double-double…) and how often Real has used it. At most 90 new names a reading, those on scoring plays first | for good |
| `/teams/{id}/sport/{s}` | city and full name | per reading |
| `/teams/{id}/sport/{s}/recentgames`, `/schedule?season` (this and last), `/seasonfeed?season` | results, dates, venue, opponent; **upcoming games and each game's competition; season numbers split by competition** (new use, soccer) | per reading |
| `/teams/{id}/sport/{s}/roster/stats?gameId` | season stat tables for the roster | per reading |
| `/teams/sport/{s}/compare?…`, `/teamstretch/{id}/stats?…` | team strength with league ranks; home / away and last-10 splits | per reading |
| `/teamstandings/sport/{s}` and `…/conference/{c}/division/{d}` | standings, strength of schedule, the league's scoring level (soccer goals model) | per reading |
| `/rankings/sport/{s}/entity/{team or player}/ranking/{primary, secondary, tertiary}` | Real's power ratings: season, 30-day, 7-day | 3 hours |
| `/players/{id}/sport/{s}/seasonfeed` | each key player's game log (every column, started, played, minutes, **game scores, season type, numbers by competition** — new use), season averages with ranks. An answer is his newest 10 rows. Basketball's list holds the nights he sat out too (`didNotPlay: true`, no `statValues`; in college `played: false` with it): 28 % of the NBA's rows, 17 % of the WNBA's, 4 to 5 % in college; none in any other sport (17,500 rows looked at). `?limit=40` is the same answer with more rows: whoever sat out one of his side's last ten games is asked for so, in his one read (1.84.53: "won 5 of last 10" on a card, `ten`) | per reading |
| `/players/{id}/sport/mlb/hitchart?season` | every batted ball: exit velocity, launch angle, xBA | per reading |
| `/playerstretch/{id}/stats?…` | each prop player's split at this venue and against this opponent (this season and last) | per reading |
| `/odds/markets?sport&gameId` | **the lines only (numbers), for the picks step.** Never prices, and never shown to the reading. **1.61: in play, the main line of each total waiting in "Wait for the drop"** — the market's name and each outcome's side and line only (`bookLinesOf`), tab memory only, never sent to Claude | per reading; in play every 108 s at most (3 minutes before 1.66) while a total waits on screen |
| `/games/{s}/day/{day}` | the day's games (to find and grade them; the league pool's seed reads past days) — **1.58.3: the reading's own day, once a reading: each finished game's scores and competition name (`conference`) for TODAY IN THIS COMPETITION** | per reading |

### The stat explorer's reads (1.71.0, 🔍)

Read only on a tap with 🔍 open, the panel open, the tab in front and Real readable (`sxOn`), GET only, through `realGetRaw` (the pool of
2, its 120 ms gaps, the per-kind back-off), behind the game on screen's own reads, one lookup at a time (`sxCtl`), never prefetched and never
on a timer. What it reads is kept in tab memory only (`sxMem`: 400 answers / 16 MB since 1.73.0, least recently used first; 10 minutes, or 6 hours for a
finished game's box, its play summary and an older season); a read that failed is held a minute (`sxErr`) and asked again only at a draw after it or on the page's Try again (a tap — never a timer). Storage holds
the recent lookups (`sxRecent`: 12 at most, ids and names) and, since 1.77.0, the pages kept by the star (`sxSaved`: 60 at most). Nothing of it goes to Claude, the review, the learners, Edge or the problem
log, and it moves no projection.

| Endpoint | What the explorer takes from it | When |
|---|---|---|
| `/players/{id}/sport/{s}` | the player card: name, position, injury status, team (id, key, name), `seasonInfo` (the seasons Real has for him) and `currentSeason` | opening a player |
| `/players/{id}/sport/{s}/seasonfeed?season=&limit=200` | his game log, a row a game: `gameId`, `day` / `dateTime`, `seasonType` (preseason left out), `gameResultLabel`, both scores, his team, home and away, the opponent, `didNotPlay`, minutes, `started`, `statValues` (every column); `statsInfo.season`. `limit=` is honoured (Real's default is 10 rows) | opening a player; last season once on "Last" / "Both" |
| `/teams/{id}/sport/{s}/players?season=` | the roster: ids, names, positions, injury status — for With / Without; (1.84.47) `injuryStatus` of every player of the side as Real has it now (Out, Doubtful, Questionable…; no word: nothing against him), signed out too — who is out tonight on the main screen | opening the teammate filter; the main screen, once a side a night |
| `/teams/{id}/sport/{s}/schedule?season=` | every game of the season: `scoreLabel` (the team's score first), `outcome`, `venueLabel`, `opponent`, the month's section; the summary's records; the next game | opening a team (a finished season kept by fixMem, `fixed: 'sched'`) |
| `/teams/{id}/sport/{s}/seasonfeed?season=` | the team's season numbers with ranks (`statsInfo.stats`, Offense / Defense) for the header and the matchup card — never a price; since 1.77.0 its finished games' own total and spread numbers (below) | opening a team; the opponent's for the matchup card |
| `/teamstretch/{id}/feed?sport=&numGames=1000&currNumGames=0&location=allLocations&season=` (new) | every game of the season with the team's own box (`teamBoxScores[]`, `gameId`, `statValues`) — one read a season for a box stat's For lens. `currNumGames` is required (without it Real answers 400) | a team box stat, For |
| `/games/{id}/sport/{s}/stats` | a past game's period rows, both team boxes and (football, the NHL) its players' lines — the Against and Game lenses, a part of the game, YRFI; the newest 20 games at most | a team stat that needs them (fixMem's `fixed: 'box'`) |
| `/games/{id}/sport/{s}/feed?version=2&view=scoring\|all&viewFrame=default` | a player's numbers by period, rebuilt from the plays (basketball's `metadata[pid].periodPoints` and running line, free-throw trips' `metadata.fts`; the NHL's, soccer's and football's plays counted to their players); `view=scoring` when every number asked is a made count it carries. Parsed in slices, the answer let go, the summary kept | a part pill (1Q, 1H, 2P…), his newest 10 games played (20 at most) |
| `/players/sport/{s}/search?query=…&includeNoOneOption=false`, `/teams/sport/{s}/search?query=…` | Real's own player / team search, one sport a read: `{ players }` / `{ teams }`; with no words, the ones Real's own pickers open on | 2+ letters typed, once the typing stops (350 ms, 700 for two letters): since 1.84.14 every sport, in four rounds — 23 reads for a word nobody here has asked before —, a sport typed beside the name alone first (2). **401 signed out** (Dec 2026): search then turns off for the tab until Try again (`SX_SOFT` — counted toward nothing of the sign-in, nothing logged) and the explorer lists the players and teams this browser has kept (`sxNames`). Whether a signed-in tab answers is not confirmed: the 🔧 report's line "Real's search in the stat explorer" says what it did |
| `/search?query=&sport=` | Real's older search, one sport a read (400 "Sport is required" without it): `{ results: { plays, playerBoxScores, games }, users, entities }`, about 75 KB | 1.84.14: only where the two above are refused, for the sport typed or the 3 likeliest, one after another until one has somebody. Only `entities` is looked at (`{ type: 'player', entity }`, `{ type: 'team', entityInfo }`), never `users` or the posts. Signed out it answers about once a minute, then 400 "We are experiencing high volume." |
| `/teamstandings/sport/{s}` and its `/conference/{c}/division/{d}` | a league's sides, a division or a conference a read | 1.84.14: "mlb teams" typed where the search gives fewer than 8 sides (NBA, WNBA, NFL, NHL, MLB; 3–9 reads, kept 6 hours) |
| `/teams/{id}/sport/ufc/seasonfeed` | a fighter's fights (Real keeps a fighter as a team) | opening a fighter |

Never read by the explorer: `/intellisearch` (Real's AI answers — it records the search on Real's side, answers in its own words and is 401
signed out), `/odds/…`, any moneyline or price field, a spread or a total of a game to come (since 1.77.0 a finished game's own two numbers are read, from a side's season feed alone), `/playerboxscorebreakouts`, `recentgames`, `compare`, `momentum`.

1.73.0 (seen signed out, GET only):
- `/players/{id}/sport/{s}/plays/recent?season=&limit=` (also `beforeDay`): a player's own plays of a season, newest first, 1,000 at most — 29 NBA games about 180 KB. It leaves out runs and catches for a loss and most faceoffs, hits and blocks.
- /players/{id}/sport/{nfl|ncaaf}/plays/recent of a kicker lists every field goal made (type FieldGoal, the kicker named first, with the period; the NFL's with the clock, college's without) and neither the missed ones nor any extra point. A feed's missed one is a FieldGoal with no points and a label that begins "Missed"; an extra point is part of its Touchdown (additionalInfo.extraPointDetail, "Extra point is good"), the kicker named last. (1.86.2)
- (1.106.1, Jan 1 2027) Soccer, timed on matches that were on: a goal is in `/feed`'s plays first (`type` 'Goal', `awayTeamScore` / `homeTeamScore` after it, `metadata[scorer]` { 1 goals, 10 shots, 11 on target }; written again some ten seconds later under another id with the distance), in the day's list and `/light` 17 s later, in the box's periods 24 s, in the scorer's row 36 s. The box is made every 12 s. `view=recent` is 3 KB.
- (1.87.1) Football's running-line codes on a play: 125 solo, 126 assisted (some plays only), 127 tackle for loss (NFL only), 129 sacks, 132 / 133 fumbles forced / recovered, 135 interceptions, 160 extra points, 164 / 165 field goals made / tried, 167 to 170 by distance, 173 punts; `additionalInfo.soloPlayerId`, `tflPlayerId`. A pass defended names the defender third on the incompletion, first on an interception.
- (1.87.1) Basketball: code 7 is fouls; `additionalInfo.isOffensiveBoard` stands on the miss; the NBA's paint is baskets within 19 by 16 feet. Soccer: a shot's `expectedValues` with statType 23 is its xG (the box's within 0.015); goals let in go by the steps of the score, as an own goal says whose only that way; 3 of 34 feeds had a goal taken back and give no number.
- (1.87.1) A final box's period rows settle a side's points, goals or runs by part; the whole feed a player's part and a side's shots by half.
- (1.88.0) A side's schedule gives the day of a finished game, not its hour, in every sport.
- (1.88.0) Football's team box also holds ptyyds, tfl, pd, qbh, ff and top (displayValue "31:24"); 3d% and rz% hold the share, "5/12" stands in displayValue. College plays write 0 for the time left; the clock is display.clock.time.
- (1.88.0) MLB plays carry a running line by player: 106 outs, 95 pitches, 70 strikeouts, 80 hits allowed; also events, runners, numOuts, earnedRuns. College's box sends 0 for tb, xbh, sb and lob whatever was hit; its plays have the kind of hit, never whether a run was earned.
- (1.88.0) Soccer: no fouls, offsides or shots by kind in any box, no saves of a side; the plays have no corners, tackles, touches or passes. Some Champions League and MLS matches stamp 1st-half shots in the 2nd half.
- (1.88.0) Tennis: the `Set` play's `pointHistory` has every point of the set, who served and who won it, even where view=recent lists 3 to 6 of its games. UFC: a `Round` play a round, `additionalInfo.roundStats` (TOTAL, HEAD, BODY, LEGS, KD, TD, SUB ATT, CONTROL), a label left out where neither man has any; its judges' guess and win chance are never read. A golf row of noughts, par too, was never filled in.
- (1.88.0) ESPN's ids of college basketball and college baseball games are Real's own; the pros', football's and soccer's aren't.
- Football's `totalYardsGained` holds a loss twice (−4 for a loss of 2); the play's `distance` is right. College feeds don't double it.
- Soccer's `additionalInfo.eventId` is counted a side: two plays of the two sides can share one.
- A schedule nests play-off games in `{ type: 'series', items }`. `seasonType` is `preseason`, `regularseason`, `postseason`, `offseason` (Summer League — and the Cup final) or `allstar`.
- `/teamstretch/{id}/feed` stops at 100 games. A UFC fight carries each fighter's `homeWins` / `homeLosses` / `homeTies`.
- `/games/{id}/sport/{s}/players` and a player's side's `/schedule` are read by 🔍 too (a tapped name; his next game).

1.74.0 (seen signed out, GET only):
- A schedule item's `qualifierLabel`: basketball and the NFL "OT", "2OT", "3OT"; the NHL "OT", "2OT", "SO"; MLB "F/10" and up for extra innings ("F/6", "F/8": cut short); soccer null — there the side's season feed has `display.primary` "Final/PK" and the penalties in `homeTeamSecondaryScore` / `awayTeamSecondaryScore` (one real cup tie). A player's log never says a game went past regulation. `competitionLabel` names soccer's competition.
- A play's `metadata[playerId]` holds his running totals (football: 60 rushing yards, 61 carries, 90 receiving yards, 91 targets, 92 catches, 31 passing yards, 33 attempts, 34 completions, 30 passing touchdowns; soccer: 10 shots, 11 on target). They can come a play late, and Real can lower one later (a stat taken back).
- NHL shoot-out plays: period 5, types `ShootoutGoal`, `ShootoutShotOnGoal`, `ShootoutMissedShot`, clock ":00", `shootoutIndex`, `awayTeamShootoutResults` / `homeTeamShootoutResults`. A feed can repeat a try: the last try's lists decide. NBA overtime is period 5, clock period "OT", `periodPoints` "5".
- The NFL team box's `yds` is gross (rushing + gross passing); `ruyds` + `pyds` is the official net total. College football's `yds` is net. The same in `/teamstretch/{id}/stats` (its `averageStats` carry neither `ruyds` nor `pyds`; `totalStats` do) and in the season's box list. Since 1.84.0 the panel makes the NFL's net where a box comes in; Real's kept answers stay as Real sent them.
- Tennis: `additionalInfo.bestOf`, a tiebreak's points in `setScores`. Soccer leaves `cc` out when it is 0. A rank of what a side allows: 1 is the fewest. The NBA Cup final is listed under "offseason".
- `/games/{id}/sport/{s}/stats` answered 401 to a plain signed-out GET; `/feed` answered. `/light` of another game, on a tap: ids, keys and names only — never its spread or moneyline.

1.75.0 (seen signed out, GET only), read by 🔍's Stats page:
- A player's season feed: `statsInfo` (totals, averages, ranks, awards), `advancedStatValues`, `fantasyPointsFanduel` — FanDuel's own number in the NBA only: baseball's is Real's default (`fantasyStats.fanduel` is FanDuel's), football's rows never carry FanDuel's. `seasonfeed?season=career` answers `careerStatsInfo.buckets[].seasons[]` in one read (NBA, NHL, NFL, MLB, golf; 500 in soccer and tennis).
- A side's season feed holds `largestLead` (each side's, with its clock) and `leadChanges` of its newest 20 or so games, every sport, college too. `/teamstretch/{id}/feed` has the side's own box a game (`formationUsed`; football's `3d%` / `rz%` with `displayValue` "6/14").
- `opponentRank` is a poll's rank in college, a play-off seed in the NBA.
- A basketball season log can lack rows for some of a side's games: those count in neither his record nor his side's without him.

1.77.0 (saved answers read signed out, GET only; games whose plays add up to the box / games looked at), read by 🔍's Pictures page and its old lines, clash and role marks:
- What each play of `/plays/recent` carries besides the count: basketball `additionalInfo.x`, `.y` in hundredths of the whole court from its top left corner (94 × 50 ft), null on free throws — NBA 48/49, WNBA 35/39, men's 22/23, women's 4/14 (Real's list lacks baskets there).
- NHL `x`, `y` in feet from the centre dot (the net at 89), `distance` to the net shot at — 107/121, a shot sometimes listed twice a second or two apart.
- Soccer `x`, `y` of 100 toward the goal, `shotY` (45.2–54.8 the posts), `shotZ` (38 the bar), `expectedValues` statType 23 the xG, `buildUp` the passes before — 49/53.
- Football `yardsToEndzone`, `down`, `distanceToGo`, `fieldLocation` (passes only); runs and catches for a loss are not listed; a passer's own list has his runs only — receivers 30/30, runners 14/14, college 21/22.
- MLB `hitData` (`x`, `y`: home plate at 125.42, 198.27, 2.5 feet a unit; `exitVelocity`, `angle`, `distance`), `pitches` (the last is the one he hit: feet from the plate's middle, feet up), `strikezone`, `pitchHand` — hits only, 126/126; college baseball the pitch alone, 5/8.
- A side's season feed `largestLead` { awayLead, homeLead, awayDisplay, homeDisplay } in Real's words ("3:55 Q4", ":01 P3", " 87'", "Bot 4", college football "Q2") for its newest twenty or so games.
- Golf's season log `scoreCard.firstNine / secondNine.holes[].score`: strokes against par over the whole week ("E" level).
- A made basket's `points` hold the free throw made with it (`metadata.fts` "1/1"): less it, 2 or 3 on 43,338 of 43,344 saved ones, where the words ("22' fadeaway", "three floater") misname 14.
- In basketball a later play can carry an older score with the basket before it standing (2 of 86 games of four players: the box decides).
- A tennis row's `gameResultLabel` goes by `teamId`, the flag: between two of one country it can be the wrong way round (one of 81 saved matches, the only one of its kind) — the sets decide.
- Real's soccer labels say "corner kick shot" and "set-piece shot"; neither is a free kick.
- `/teams/{id}/sport/{s}/seasonfeed`: `games[]` (the newest 20; `limit=` is not honoured) carry `overUnder` on finals in every team sport checked (whole numbers too: pushes) and `pointSpread`, the HOME side's number, in the NBA, WNBA, NFL and college football, where `spreadTeamId` is always null (136 rows of 136). In men's and women's college basketball `spreadTeamId` names the side that gives the points on every row (88 of 88), and the row's own sign disagrees with it on 1 of 58 men's and 3 of 30 women's: the side named is minus. `pointSpread` is null in the NBA's and WNBA's play-offs, the NFL's preseason and Summer League, and always in soccer, the NHL, MLB and UFC; college baseball not checked.
- `statsInfo.total` is how many sides Real ranks (30, 32, a soccer league's 20; 12 in the WNBA though its ranks run to 14; 100 or 88 for colleges, whose ranks run on: men's basketball seen to 611, women's to 362, college football's FCS sides and a small baseball side none), `statsInfo.games` the games counted, `statsInfo.conference` soccer's league.
- `/teamstretch` in soccer: each game's `lineup` is a map of slot numbers to player ids: who started; the slot numbers follow no order of positions, so no change of position is read from them. Real has no football depth chart, and marks a college start on a few games only.

1.78.0 (saved answers read signed out, GET only), read by 🔍's "When it came in", its periods' box lines, its sums' parts and its pictures:
- Real's running line on a play (`metadata[player id]`), by sport — basketball 1 pts, 2 ast, 3 reb, 4 stl, 5 blk, 6 to, 7 pf, 19 fga, 20 fgm, 21 3pm, 22 3pa; the NHL 1 pts, 2 goals, 3 ast, 11 sog, 24 saves, 60 hits, 61 blocks, 62 / 63 give / takeaways, 66 / 74 faceoffs won / taken; soccer 1 goals, 2 ast, 10 shots, 11 on target, 17 saves; football 30 / 31 / 33 / 34 pass td / yds / att / cmp, 60 / 61 rush yds / carries, 90 / 91 / 92 rec yds / targets / catches; baseball 2 hr, 3 rbi, 5 r, 9 h, 10 / 11 doubles / triples, 14 so, 16 ab, 21 tb, 35 xbh, 70 k, 78 er, 80 hits allowed, 95 pitches, 106 outs. Held against 21 whole feeds and their boxes on Dec 23 2026: the last play's line is the box's number in 95–100 % of players and stats; not for college baseball's outs, earned runs and pitches.
- `stats.differential` / `stats.momentum`'s `scrubFrames` give the score a minute apart in basketball, closer in the NHL and the NFL, with `momentumEvents` naming the scoring side; some college games have none (period rows only).
- `avatar` on every player and side object (a few players without): the picture is https://media.realapp.com/assets/{players|teams}/default/{small|medium}/{avatar}.webp (72 px / 160 px, webp), open to anyone; loads in all eleven sports (UFC names its fighters as sides).
- A skater's line doesn't say a goal's strength; football's team box has no parts of its first downs; WNBA team rebounds hold more than offensive + defensive; college baseball sends `xbh` and `tb` as 0; a receiver's yards after the catch can be more than his yards.
- A season's box list (`/teamstretch/{id}/feed`) splits a basketball side's points and an NHL side's goals, not football's points (its `td` is the defence's: the parts are in each game's own box), a soccer side's goals or a baseball side's runs. A side's numbers in a period can be added up from its players' running lines: they come to Real's box in most games (never football's first downs), so each is used only where it does. A shoot-out's goal is on no play's running line.

1.81.0 (saved answers read signed out, GET only, and the lead's 3 GETs of Dec 23 2026, counts only), read by 🔍's search, schedule and crests:
- A team object carries `avatar` (null where Real has no logo) and `primaryColorReal`, a player `avatar` and `backgroundColor` (often near-black): the crest's and the tile's colour. Day lists carry them for both sides.
- `/teams/{id}/sport/{s}/schedule`: games to come are items with a status that is not final, `dateTime` and `dateLabel`; a postponed or cancelled one is left out.
- Real's page on a computer: the sibling before `#realmain` is the side bar, its items known by `aria-label` ("Home", "Settings"). The account's item at its foot is labelled with the user's name: never read, only its height. A phone's page has no side bar.

### The main screen's reads (1.81.0, 🔍 with nothing typed)

- `/home/{sport}/day/next?cohort=0&day=YYYY-MM-DD` (college 777777777: every game, not the Top 25): the day's games with sides, start, score and clock, and as numbers the total (`overUnder`) and the spread (the home side's); `items` can carry injury notes. One read a sport.
  - It files a tennis match under the date it starts on in Eastern time, after midnight too (10 of 13 recorded matches from 12:05 to 4:50 AM stand in no list of the evening before). The other sports' lists were not seen to do so.
- `/explore/sport/{s}/playerboxscores/top?…` by date window: everyone's box rows of every game in it, whole games, 1,000 rows at most; a cut answer loses the quiet players first, so the window is halved. One day by itself comes as Real's ten best rows, not everybody's, in basketball and football alike. The NFL, signed out: Sunday Dec 20 alone 10 rows; Sunday and Monday together 725, whole; Monday Dec 14 to Saturday Dec 19 226, whole: a football week, Tuesday to Monday, is about 893 rows, under the limit. NBA, WNBA, NHL, soccer, NFL, MLB; not used for college. (1.84.47) It leaves out every row whose rating (`value`) is exactly 0 — played, and did nothing Real rates —, signed out and with every parameter Real's own page knows (`view` top or lowest, `beforeValue`, `position`); the game's own `/stats` and the player's `/seasonfeed` have them. (1.84.55) It honours `limit` up to 3,000 (seven NBA days: 1,156 rows, 4 MB); asked for more right after 1,000 it has once answered 1,000 flat. The script asks for 1,000 (`HM_LIM`).
- `/explore/sport/{s}/news/recent?type=injury&limit=100`: Real's injury notes (`content.injuryStatus`, `injuryBodyPart`), newest first.
- `/odds/markets?gameId=…&sport=…`: 401 signed out. Read for names and line numbers only, before the start.
- A season log can carry a game with `min` 0, `minutes` 0 and `seconds` 1 to 58, `played` true and no `didNotPlay` (basketball: 27 of 13,025 recorded rows; a few seconds at the end of a game, noughts beside it, once in a while a rebound). Soccer's say `min` "-" with `minutes` 1 (27 played ones in 22,487 rows; two with nothing but a duel, or a ball lost). Hockey's rows of October 2022 can carry `toi` "0:00" beside goals and shots (3 of 1,978).

## 2. Endpoints the app uses that the script does not read — and why

| Endpoint | What it holds | Why not |
|---|---|---|
| `/playerboxscores/{id}?version`, `/playerboxscores/{id}/light` | one player's game page: his plays, a hockey shot chart, performance data, breakout periods | one request per player per game (hundreds a reading). The same plays already arrive in the game's All-plays feed, which is read |
| `/comments/type/playerboxscore/entity/{id}`, `/comments/type/play/entity/{id}`, `/comments/type/news/entity/{id}` | comments under a player's game, a single play, a news item | one request each; the game chat, post comments and past-game comments already read carry the availability talk |
| `/news/{id}` | a news item (trade, signing) with its player and team | the app only loads these one by one from links; there is no list to read them from without posting or searching |
| `/plays/{id}?type&version` | one play in full | already in the All-plays feed |
| `/tags/{id}/sport/{s}/items/top`, `/items/recent` | the league's top or latest plays / performances carrying a tag | league-wide lists, not about this game; the tag's name and count (read) are what help |
| `/players/{id}/sport/{s}` | a player card: birth date, height, weight, foot / hand, draft, rankings | the same fields come with the game's player list; one request per player otherwise — read since 1.71.0 by the stat explorer only, on a tap (above) |
| `/home/{s}/next`, `/livefeed/all/feed`, `/homemenu`, `/groupunseeninfo` | the slate's days, the cross-sport live ticker, menus | not about the game being read |
| `/home/{s}/day/next?cohort=0&day=YYYY-MM-DD` | that day's games (`content.games`: id, sport, `awayTeam` / `homeTeam` with key and name, tennis `awayPlayer` / `homePlayer`) | read since 1.23.2 only to tell which game a page is when Real opened it from its cache (no feed) and no saved reading names it: the page title's two teams and date, the likeliest sports first, at most 11 reads, once per address (`gameBySlate`); the games list's picker and, since 1.81.0, the main screen read it too (above) |
| `/games/{id}/sport/{s}/stadiumsvg` | a drawing of the stadium | no numbers in it |
| `/games/playerratingcontest/…`, `/predictions/positionembed/{id}`, `/userpasses/…`, `/polls/{s}/userstreak/{id}`, `/intellisearch/…`, `/team/embedinfo/…`, `/players/embedinfo/…` | contests, your predictions, passes, streaks, search | account and game features — the script never touches predictions, contests or anything that posts |

## Tennis is modelled differently

A tennis match's two "teams" are **flags** (`awayTeam: { key: 'USA', name: 'USA' }`); the players are `awayPlayerId` / `homePlayerId`
(with `awayPlayer` / `homePlayer` objects on slate games and `matchPlayerBoxScores` in the game feed), and a player's `teamId` is his
flag's id. Since 1.19.2 the script re-points every tennis game, box score and game log so each side is its player; Real is still
asked for the flag's team page (there is no other way in), and only that player's matches are kept.

## UFC and golf, from a signed-out crawl (1.26, Dec 2026)

Nothing of either sport had been captured before 1.26; `tools/crawl.js ufc` and `tools/crawl.js golf` (GET only, navigation clicks)
gave these. What they didn't reach is listed at the end.

- **UFC fight rows** (a fighter's `/teams/{id}/sport/ufc/seasonfeed` and the game feed): `awayResult` / `homeResult` — the winner's method
  (`UD`, `SD`, `KO/TKO`, `Sub`; `MD`, `DQ`, `NC`, draws not seen) and `L` for the loser; `context` — a finish
  `"Main · R2, :02\nPunch"`, `"Prelims · R3, :26\nRear Naked Choke"`, a decision `"Main · R3\n30-27, 30-27, 29-28"` (the round the fight
  ended — the last one — and the three judges), and ahead of a fight the card segment, weight class and scheduled rounds
  `"Prelims · MW\n3 Rnd (5-5-5)"` / `"Main · MW\n5 Rnd (5-5-5-5-5)"`. `game.period` stays 1 whatever round a fight ended in.
- **Real's UFC clock counts down**: a Walkout play reads R1 `5:00`, a finished round `:00`, and the fight-ending Round play's clock
  (`:02`) is the context's time — so "R2, :02" ended with 2 seconds left in round 2 (4:58 in), and the script reads a finish as
  5·(round − 1) + 5 − the clock.
- **The game feed's plays** for a finished fight: `Walkout` (corner, weigh-in), one `Round` play per round ending (its `period` the round;
  `additionalInfo.possibleRounds`, `cardSegment`, `weightClass`, `result` — `method`, `endingStrike`, `endingPosition` — the judges'
  averages, and `roundStats`: TOTAL significant strikes landed / attempted (value / detail) split HEAD / BODY / LEGS, `KD`, `CONTROL`
  m:ss, Real's PREDICTION). `hideBoxScore: true` on the fight; its `/stats` was not read by Real's page.
- **A fighter's page** (`/teams/{id}/sport/ufc`): record (`wins`, `losses`), `conference` (weight class), `city` (country) and
  `additionalInfo.details` (DOB, height, stance, weight class). Its season feed's `statsInfo` (season "All-time", `games` = UFC fights
  counted; empty for a debutant) holds Real's career rates in two categories — Striking: `SLpM` (Sig. Str. Landed / Min), `SApM`
  (Absorbed / Min), `Str. Acc`, `Str. Def` (percents), `KD Avg`; Grappling: `TD Avg` (Takedown Avg / 15 Min — read as tries: one
  fighter had 0.26 with `TD Acc` 0%), `TD Acc`, `TD Def`, `Sub Avg` (/ 15 Min), `Fight Time` (Avg. Fight Time, m:ss). The script reads
  both fighters' season feeds since 1.26 (2 GETs a reading) for GAME FLOW's distance line, STRIKES & TAKEDOWNS PER MINUTE and FIGHTERS.
- **Golf** — a golfer is grouped under his flag (`teamId` 312911 = USA), so the key players are taken from the field by ranking. His
  season log (`/players/{id}/sport/golf/seasonfeed`) is one row per event: `position` / `positionDisplay` / `label` ("T10", "1", "CUT",
  "WD"), `rankOrder`, `tournamentName`, `roundScores` ([67, 70, 67, 67]; two for a missed cut), `currentRound`, `thru`, `day`, `gameId`,
  `gameStatus`, `statValues` (`+/-` to par, `thru`, birdies…, strokes gained), and a hole-by-hole `scoreCard`; its `statsInfo` has wins,
  top 10s / 25s, cuts ("11/15"), strokes gained. The golfer's own page (`/players/{id}/sport/golf`) carries the world ranking as
  `position` ("105", `detailDisplay` "105 WGR") and Real's `rankings.primaryRanking`.
- **A golf tournament's page** (1.84.55, O; Dec 25 2026, signed out): `/games/{id}/sport/golf/stats` is some 230 KB: `playerBoxScores` holds the first 20 of the field only (`hasMorePlayerBoxScores`), `leaderboard` all of it
  (`playerId`, `position`, `score`, `thru`, `currentPeriodScore`, `teeTime`), and `cutLine`. `/home/golf/day/next?cohort=0&day=` lists a tournament under its last day alone (12026491 started Dec 10 and is there on Dec 13; the 10th to
  the 12th list none); `/home/golf/next?cohort=0` gives each tournament's start and last day. `/light` is 401 signed out. A golfer's row of his season log is made as the tournament begins (`realCreatedAt` within ten minutes of
  the start in 484 of 635 rows of 35 golfers), and `…/seasonfeed?season=&limit=1` is that one row, some 10 KB. A basketball player's log lists the game that is on, `gameStatus` "inprogress", with what he has so far (seen on MIA @ BOS,
  Dec 25 2026); what a golfer's row holds while a tournament is on is not confirmed: none is played before January.
- **Not reached signed out** (left to 1.27; the leaderboard since: above): a golf tournament's own page — its leaderboard (`/stats`), the field list and past editions
  (`previousYearGame`, `previousMeetings`) — so ROUND CONDITIONS and COURSE HISTORY wait for a signed-in look; a UFC fight's `/stats` box.

## What the final box holds, learned while grading against it (1.20)

- **Period rows** (`gameBoxScore.periods`): "1st"…"4th" (men's college basketball "1st", "2nd"), "H1" / "H2", innings by number followed by
  "H" and "E" rows (hits and errors), overtime as its own row. Rows not played yet carry null scores. The script only grades against
  them when they add up to the final score.
- **Football's team box is in categories**: `td` is *Defensive TDs*, not the team's touchdowns; `sack`, `int`, `tfl`, `pd`, `qbh`, `ff`, `fr`
  are the defence's; `to` is turnovers given away. A team's touchdowns are on its players' lines: runners and receivers have `td`
  (with `rutd` / `retd`), a quarterback `ptd` and `rutd` only.
- **Football's longest ones** (1.84.55, 87 rows of Dec 2026 against the logs): `lng` is the longest of what stands before it in the row. A running back has two, the first after his runs (`ruavg`, `rutd`), the second after his catches (`reavg`, `retd`); a receiver or tight end one, his longest catch, and nothing for a run; a kicker one, after `fg%` and `xp%`; a punter one, his longest punt; a quarterback none, not for a run either.
- **Football's kicker line** (1.79.0, every one on file): `fg%` "2/3" (made / tried), `xp%` "3/3", `lng`, `fgyds`, and by distance `0-19` … `50+`; no `fg`, `xp` or `pts`. The makes of a side's kickers are its field goals:
  420 of 420 NFL sides and 509 of 509 college sides with a kicker's line; 19 more college sides had none at the final. In play the line appears once he has kicked.
- **Baseball's team box** has both `so` (its batters' strikeouts) and `k` (its pitchers'), `h/ab` for hits, plus `hits` / `errors` beside the stat list.
- **Basketball's team rebounds** (1.79.0): the NBA's team box is the sum of its players'; the WNBA's counted team rebounds too (about 8.7 a side) until Aug 9 2026 and has been the players' sum since; the colleges' counts them
  (men's 35.7 a side against 32.0 from the players, women's 36.9 against 32.6). The colleges' finals carry no points in the paint, fast-break, second-chance or off-turnover points on any game read.
- **Hockey**: `pp%` and `ppo` together give power-play goals; `blks` is blocked shots, `sog` shots on goal.
- **`stats.stats.teamBoxScoreDisabled`** (women's college basketball) hides the team box on Real's page; the numbers are there and add up.
- **Soccer**: `metadata.scorers` lists each scorer's minutes ("45'+2") and the sendings-off — the only place a box says who scored first.
- **A player's minutes in a live box** (1.79.0): basketball's `minutes` + `seconds` move with the box's steps — a college box can leave them out, or stand still while the clock runs —; soccer's rows say `minutes: 1` for everyone all match in the
  Bundesliga, the Premier League and LaLiga (8 of 14 games recorded; the EFL's were right, and finished games' are), so who is on, and since when, is read from the line-ups, the bench's `subOnMinute` and `subMinutes`; football's
  say `minutes: 1` always.
- **Tennis feed**: as loaded by Real's own page it lists only a match's notable games (a break, a tiebreak, a long hold), each point by
  point — 3 of 21 games in the samples. Set scores are complete (`additionalInfo.*ScoreInfo.setScores`).

## The momentum feed's frames and axis (1.25 review, from the captured games)

- **Scrub frames** carry x to 3 decimals (`"0.308"`), the axis exactly (`30.769…`): a frame rounded up sits just past the boundary it
  belongs to (minute 20 of 65 → 0.308 against 0.307692). Frames are a minute apart (soccer's start one minute before 0, at −1/N).
- **Overtime is labelled like a period**: hockey's 65-minute game has P1 0, P2 30.77, P3 61.54, **P4 92.31** — P4 is the overtime, not a
  4th period; basketball and football are expected to do the same with Q5. Regulation ends after the sport's own number of periods.
- **Baseball's frames are half-innings**: one per half-inning, the score once it is over, the first one the top of the 1st (the away
  side's runs always land on even frames, the home side's on odd ones). An inning's axis mark sits on its top half's frame, so the score
  after an inning is the frame just before the next inning's mark.
- Soccer's axis is `0'`, `HT` (at its added-time position, e.g. 45.63) and `FT` (100).

## How Real's own page refreshes (1.21)

Checked on live game and play pages as a signed-out visitor (Dec 2026), recording every request the page made (GET only, headers never read):

- Real's app reads with `fetch` (never XMLHttpRequest; signed out, no WebSocket or other push channel — its sockets open only with the account's sign-in, see 1.70.12 (l) below).
- **It keeps the browser's `fetch` from the moment its code loads** (1.23.4, from its bundle: node-fetch's browser shim, `module.exports = self.fetch`), so the script hears Real's requests only when Tampermonkey starts it before Real's code runs. Started later, it hears none of them (no sign-in to borrow, no game feed); it then still sees the answers Real's page reads (`Response.prototype.json`, addresses only) and the browser's resource timing, says so, and reloads the page once by itself — see CLAUDE.md ("a late start"). The bundle also names a socket endpoint, `web.realsports.io`, which the script never reads, and Real's pages run a Cloudflare Turnstile check (`challenges.cloudflare.com`), whose token Real sends only with non-GET requests. Real's reads all go through one function (in one webpack module, `webpackChunkreal`) that builds Real's headers itself — device, version, a request token made fresh from the time, the session token — and since 1.23.6 the panel reads through that function when it heard no sign-in (GET only; see CLAUDE.md, "Real's own reader"). Signed out it answers from mobileweb.realapp.com and web.realapp.com says 401.
- It does **not** react to synthetic `focus`, `visibilitychange`, `online`, `pageshow` or `popstate` events — the "nudge" the script sends when its borrowed sign-in runs out does nothing. It reads again when you move between its pages or tabs, and when its browser tab comes back to the front after a while (then it refetches `/livefeed/all/feed`).
- When its tab goes to the background it sends `PUT web.realapp.com/timesegments` (its own time-on-page record). That request is the app's, not the script's; the script's own requests are counted in the 🔧 report.
- Signed out, a live game page makes no requests after it loads. Signed in, the app has been seen polling `/livefeed/all/feed` — which is what keeps the sign-in the script borrows fresh. When it stops for a few minutes the panel now says its live lines are paused.

### Its live data, from its web bundle (1.70.12 (l), Dec 21 2026)

Read in Real's public web bundle where it was fetched (one GET, by the lead), never kept in the repository; nothing here was watched on a signed-in tab.

- **It polls nothing.** Its data components fetch once as they appear (and again on a pull to refresh or a re-mount). No timer re-reads `/light`, `/stats`, `/feed` or `/livefeed`; `/light` is read for embeds only. Signed out, `/light` answers 401 (every sport, on `mobileweb`).
- **Signed in, live data comes over socket.io** (a v2 client, engine.io v3, websocket transport only) to `web.realsports.io`, one connection a socket kind (`socketType`: "game", "gamestats", "scores", "home", "user", "comments", "LiveFeed", "playerBoxScore", "teamBoxScore", "gamemarkets", "gameodds"…). Each connection's query carries the account's session and request tokens and its auth header — the panel never reads a socket's address. A socket is closed 60 s after the tab is hidden and 20 s after leaving its page.
- **"game"** (the game page): `SocketInitialData` and `GameUpdated` → Real's GameStore (`AddGames`) and the feed's new plays; `GamePartialUpdate` → the game model's own `update`. The GameStore keeps `AddGames` and `GetGame` as own fields of its instance (the panel's prototype-only wrap, `storeHook`, finds nothing on it; its 300 ms look reads the score). The socket's query: `gameId`, `sport`, `view` ("recent" unless another was picked), `viewFrame`, `lastPlayId`. Real's play store (`Key:"playId"`) keeps every play whole, and the page's own list is `GameTabs.props.plays`, newest first. **Heard since 1.96.0**: the plays of `GameUpdated` (`playPick`'s named fields alone).
- **"gamestats"**: mounted only once a stats tab of Real's game page has been opened in that visit (Game / Away / Home / box scores / leaderboard): by `GameTabs` (`showAuxComponent = hasOpenedStatsManagerTab || a stats tab is on screen`), not by the tab itself; `HandleTabWillChange(id)`, which Real calls as a tab is about to open, only notes that. Its `GameStatsManager` draws nothing and emits nothing. It is closed 60 s after the tab is hidden (and opened again by itself on return) and 20 s after another screen covers the game; the "game" socket is exempt from the second. It reads `/games/{id}/sport/{s}/stats` once (a long box in pages: `playerBoxScoresBeforePosition`, `hasMorePlayerBoxScores`), then `SocketInitialData` { stats, gameBoxScore, playerBoxScores } and `GameStatsUpdated` { playerBoxScores — the changed rows, merged by player —, playerBoxScorePriority, gameBoxScore — whole —, stats — partial, merged shallowly } and, for golf, `GameStatsLeaderboardUpdated`. Its messages carry no game id; each box row carries its own `id`, `teamId`, `playerId` and the game's `dateTime`. **Heard since 1.70.12 (l)**: `GameStatsUpdated` (`wsTapInstall`); since 1.96.0 the panel may have Real's page open this socket by itself (`realTabsKit`).
- Its screens are drawn with generated style classes and no test ids: no stable scoreboard markup to read.
- On a phone (`GetIsMobile`) its reads go to `mobileweb.realapp.com`, signed in too.
- The lead's probe (signed out, 3 GETs 2 s apart, a finished NBA game's `/stats`): 200, 68,962 characters, `content-encoding: gzip`, `via: 1.1 varnish`, `x-cache: MISS` each time, no `cache-control`, `age`, `etag` or rate-limit header, about 120 ms an answer. Not known: how often Real refreshes a live game's box (the poll slows only when Real's box is seen behind the score the panel knows — `lpAdapt`), how often `GameStatsUpdated` is sent, whether its rows always come whole, Real's rate limits.
- **Its live data's pace, measured** (fix round 7 of 1.70.12): the lead's probe of one live game (Dec 21 2026, women's college, RAD @ VT in the 1st quarter; signed out, GET only): the game's `/stats` read every 5 s for 100 s and again for 60 s — the players' `onCourtAt` stamps moved in one step of 30.02 s, `seconds` 33 → 42, and between steps the body only flipped between two serialisations of the same data (with and without each row's `fantasyPointsFanduel`, `didNotPlayDisplay` absent / null) about 15 s apart; no cache in front (`x-cache: MISS` on every read, gzip, ~29 KB, 120–350 ms). Its feed (`feed?version=2&view=all`) read every 6 s for 70 s: the clock moved 4:12 → 3:42 → 3:12, and the plays came in batches with it (33 → 35 → 38; the newest 4–10 s old right after a batch, then nothing for 24–30 s). A second game (DETM @ MICH) sat in a stoppage the whole minute: nothing learnt from it. So that game's own data — clock, plays and box — arrived in 30-second batches; whether a bigger college game's comes faster is not known. Measured on one game, not a rule of Real's. The panel's box poll follows Real's own signs since (see CLAUDE.md's "Be gentle with Real").
- **The NBA's pace, measured** (1.79.0: the lead's probe of two live NBA games on Dec 22 2026, 00:25–00:31 UTC; signed out, GET only, `/stats` every 5 s, `/feed` between): the box came in steps of
  10 s, now and then 15 (10, 10, 15, 15, 10, 10, 15 · 10, 10, 10, 10, 15, 10, 10), each stamped on the players on the floor (`onCourtAt`, on a 5-second grid), the score and the players' minutes moving in those steps;
  through a timeout the stamps went on with nothing else changing. The feed's plays came in batches 10–35 s apart, its score up to about 13 s behind the box's. The panel's box reads are not timed to
  these steps (built for 1.79.0 and left out: docs/HISTORY.md, 1.79.0 (L2)); other sports' boxes carry no stamp of a refresh.

## 3. Looked for and not found in Real's data

- **Weather for football and basketball** — not in any game's details seen (baseball lists roof, temperature and wind every game; soccer lists
  stadium, stage and referee). The WEATHER section passes on whatever a game's details hold, so it appears the moment Real lists it.
- **Referee / umpire records** — Real names the officials, with no history for them.
- **Minutes restrictions** — none published; MINUTES WATCH infers them from the logs.
- **Left / right splits, pitch mix, serve and return numbers, fourth-down decisions, clutch stats, shot quality, set-piece goals** —
  not offered as tables; all are now built from the play-by-play.
- **College baseball pitch tracking** — the college feed has no pitcher hand, batter side or pitch data.
- **Travel distance, time zones** — not offered; TRAVEL & SCHEDULE SQUEEZE uses home / away runs and days between games.
- **Soccer's announced added time** (the fourth official's board) — not confirmed in any field seen. In added time Real's clock stands at 45 / 90 and its `timeRemainingSeconds` is the added minute (45:04 — the 4th); 1.63.11 estimates each half's added time from its goals, substitutions, cards, VAR checks and injuries, and measures it against that minute at each half's end (`sa*`).

## 4. Field reference for the play-by-play (All-plays feed)

Every play: `type`, `label`, `detail`, `period`, clock, `points`, `distance`, `teamId`, `primaryPlayerId`, `secondaryPlayerId`, `value`
(Real's rating), `tags` (numeric ids → names via `/tags/{id}/sport/{s}/info`), `homeTeamScore`, `awayTeamScore`, `additionalInfo`:

| Sport | `additionalInfo` fields used |
|---|---|
| Football | `down`, `distanceToGo`, `yardsToEndzone`, `driveSequence`, `possessionTeamId`, `epa`, `yac`, `fieldLocation`, `kneel`, `noPlay` |
| Hockey | `x`, `y`, `zone`, `penaltyMinutes` (shot type is `detail`: wrist, snap, slap, tip-in, backhand…) |
| Baseball (MLB) | `batSide`, `pitchHand`, `isHit`, `hitData` {`exitVelocity`, `xba`, `trajectory`}, `runners` [{`startBase`}], `pitches` [{`type`, `speed`, `call`, `label`}] |
| Soccer | `expectedValues` (stat type 23 = xG of the shot), `numPasses`; cards, substitutions, long possessions and VAR checks are play types |
| Basketball | shot `distance`, `points`, the score at the time (clutch), `secondaryPlayerId` on a made basket (the pass) |
| Tennis | games: `server`, `isBreak`, `isTiebreak`, `points` [{`server`, `winner`, `isAce`, `isDoubleFault`, `firstServeFault`, running score}]; sets: `setNumber`, `setGamesAway`, `setGamesHome`, `isTiebreak`, `durationDisplay` |

**1.70.12 (p) — scoring and stats by period (basketball), as Real carries them.** Game / team: the final box's period rows (`gameBoxScore.periods`:
`sequence`, `label`, both scores — "1st"–"4th" in the NBA, the WNBA and women's college, "1st" / "2nd" (halves) in men's college, then "OT",
"2OT" …; they added up to Real's final on the backfill's games used), the same rows live on `/stats` (a part not begun came back 0-0 in an NBA
recording, null in college), and each feed play's period, clock and both scores. Player: the box is whole-game only; **each feed play's
`metadata[playerId]` carries that player's running line, and `periodPoints` his points by period** (`{"1": 5, "2": 12, "3": 14, "4": 7}`; key
`"1"` his points) — on Real's finished games' `view=all` feeds, read signed out, a player's newest entry matched his final box points for
1,734 of 1,735 NBA players checked (WNBA 1,538 / 1,543, men's college 1,676 / 1,687, women's college 1,608 / 1,631; 80 feeds a league).
Only points are given by period. A live feed carries `periodPoints` and the running line too (confirmed Dec 31 2026, below).
(1.79.0: that running line — points, rebounds, assists, tries and makes, steals, blocks, turnovers; fouls a play late — is what `tools/replay/pline.js` rebuilds a finished game's box from at any moment. Minutes and ice time are in no feed.)
Period **lines**: `/odds/markets` answers 401 signed out, so none was confirmed; the feed's game object holds the whole game's spread and
total only, and its `hasOddsMarkets` was false on every women's college and WNBA finished-game feed checked (40 each). Market names the
owner's reports show for basketball parts ("Winner After 3 Quarters", "to Win Both Halves", "2nd Half Total", "1st Half Spread", "to lead
at half-time") were read from picks' words, never a captured answer; no player period line of Real's has been seen.

## Learned in 1.83.4 (Dec 24 2026, signed out, GET only)

- `/explore/sport/{s}/playerboxscores/top` takes `limit=3000` signed out (3000 is the most): the NBA season to Dec 23 in 4 reads; windows back to May answer (used by `tools/replay/est` only). Finished games on a day list carry `overUnder` / `pointSpread` (NBA and NFL both, the NHL the total only). No past player lines exist on Real.
- `/teamstandings/sport/{s}/conference/{c}/division/{d}?season=&expanded=true`: NBA `Eastern` | `Western` / `all` (32 KB, 15 sides: games, pointsPerGameFor, pointsPerGameAgainst); NHL `Eastern/ATL`, `Eastern/Metro`, `Western/CEN`, `Western/PAC` (17 KB, 8 sides: games, goalsFor, goalsAgainst); NFL `AFC` | `NFC` / `East` | `North` | `South` | `West` (16 KB, 4 sides); soccer `{league}/all` (38 KB for 20 sides, some numbers as strings: goals, goalsConceded, expectedGoals, expectedGoalsConceded). `conference/all` and, for the NHL and the NFL, `division/all` answer an empty list.

- **Soccer's elevens before kick-off** (Dec 24 2026, signed out, GET only): `/games/{id}/sport/{s}/gamelineup` and `/players` answer 401 signed out; the elevens and benches are in the match's `/stats` (`teamBoxScores[].lineup` / `bench`) from about an hour before kick-off.

## Learned in 1.96.0 (Dec 31 2026: live games recorded signed out, and Real's bundle run offline)

Recorded: 2 NBA, 1 NHL and 1 college football game, live, `view=all`. Run: build `fc2d0ca8` of Real's bundle (3.77 MB, one signed-out download, every request answered locally, a stand-in WebSocket, a made-up sign-in; nobody signed in, nothing sent to Real). Signed out, no socket opens at all.

**A live feed's plays.**
- `metadata[playerId]` is that player's running line right after the play (on 141 of 146, 63 of 64, 141 of 142 and 37 of 42 plays), with `periodPoints`. Its codes are the box's own `statValues[].type` (1 pts, 2 ast, 3 reb, 4 stl, 5 blk, 6 to; NHL 11 sog, 60 hits, 61 blks; football 60 ruyds, 61 car, 90 reyds, 92 rec, 31 pyds, 125 solo…). Against lines of the box a minute old or more: 580 cells equal, 10 behind the box, none ahead. Not joined by type: NBA fouls (7 on a play against the box's 25) and made / tried cells (19–22 and 40–42 against 26–28).
- A play also has `points`, `type`, up to five player ids, both scores, the clock, `additionalInfo`, `realCreatedAt`, `updatedAt`, `deletedAt`, `gameId`, `sport`: a push names its game, which a box frame does not.
- Never on a play: minutes, ice time, plus / minus. The NBA lists no rebound or foul play: they stand on the man's next named play.
- Plays change after they are first seen (12 and 13 in the first 12 minutes of the NBA games, 11 in the NHL): take the newest version by id, drop one with `deletedAt` or gone. A count can go down.
- `view=recent` holds the newest 3 (NHL) or 5 (NBA, football) plays of every kind, misses, hits and shots too, then only highlights. Real's page drops pushed plays itself in its "Scoring" view, so its server seems not to choose.

**Paces and leads that night** (looks every ~5 s, this computer's clock; few games, one evening).
- "Real had made the play → Real's box had the count": NBA points median 7.1 and 11.4 s (two games; 9 in 10 under 12.1 and 17.2), NHL shots 22 s, hits and blocks 31 and 32 s, college football carries 13 s. A play's stamp is not when the feed had it: by the recorder Real's plays are in its feed 0.5 to about 6 s after their own stamp, so in basketball the push is worth somewhere between 2 and 7 s over the box. Promise no figure.
- Real's box changed every 10 s (NBA) or 15 s (NHL, football). The provider's stamp on a play to Real making it was 10 s at the median (NBA n 65, football n 13); no push can go under that.
- Real's box had an NBA basket a median 14 to 15 s after the play (124 baskets, two games). Real's own plays came level with the box on points; ESPN's summary plays 23 to 24 s after it; the NHL's own play-by-play a median 13 s before Real's box (20 plays, one game), with Real's player ids.

**Only a signed-in tab can say**: whether `GameUpdated` comes for every play and carries the running lines, how long after Real makes a play it arrives, how often `GameStatsUpdated` is sent and whether its rows are whole, and that it starts after the call.

