# The panel preview — the panel as pages a design tool can open

The panel is drawn by a userscript inside a closed shadow root on someone else's page (realapp.com), so a design tool pointed at the
repository — Impeccable, a browser, a person — finds no page of its own to look at. This builds them: the **real script** run in headless
Chromium against **made-up games** and a **stand-in Claude**, walked through its views, each written out as a standalone page and screenshots.

```
node tools/preview/build.js            # every view, desktop and phone, into preview/ (git-ignored) — about 5 minutes
open preview/index.html                # the gallery
```

Options: `--only=nba-live-tiles,settings` (some views), `--desktop` / `--phone` (one device), `--out=<dir>`, `--jobs=4` (scenarios side
by side), `--audit` (the measuring audit, below), `--first-list` (the list views at the first list's first sight, below), `--long-start` (the games start the day after tomorrow at 11:51 PM — the head's longest start, "Tue 11:51 PM"), `--list` (the views; `--list --json` for a tool). Every view takes about 15 minutes (the
13-game list's scenario is the long one: about 5–7 minutes a device). It needs Playwright with its Chromium (a cloud container has both: `chromium.launch()`
needs nothing), else puppeteer (`npm i --no-save puppeteer`, as the CI's browser tests do; `PUPPETEER_EXECUTABLE_PATH` for a Chrome you have).
Without either it stops with a message (exit 3). It never installs a browser.

## What it writes (`preview/`, always fresh)

- `<view>.html` — a **standalone page**: the panel's own markup serialized from its shadow root at that moment, with the script's `CSS`
  constant taken from the page (never re-typed), on a neutral dark backdrop in the shape of a game page, the panel where it sits on desktop.
  No JavaScript, system fonts only. Outside a shadow root `:host` matches nothing, so it is rewritten mechanically to `.rp-host` — the
  wrapper standing for the panel's host element (`all: initial`, as `:host` has it); nothing else in the stylesheet changes. Each page says
  so in a comment at its top.
- `<view>@phone.html` — the same in the phone layout (the script's own `.wrap.ph`, full screen), for the views built on a phone too.
- `<view>@desktop.png` (1440×900) and `<view>@phone.png` (390×844, touch), both at 2× — the live page as the browser drew it. `PV_W=430 PV_H=932` before the command builds the phone views at another size (1.78.0).
- `index.html` — the gallery; `preview.json` — what was built, the version, the network record and any page error.
- with `--audit`: `audit.json` and `audit.md` — every view measured (below).
- with `--twice` (1.84.27): `twice.md`. Each view is drawn again in the very same moment (the page's clock held still), then once more with
  what the panel remembers of its own drawings and prices emptied, as a fresh tab has it. Every text with a figure in it that came out
  otherwise is listed with its row. Drawn again nothing may move; with nothing remembered only what is a memory on purpose may (the likely
  range that only shrinks, the badge HOLDING, a named line held).

**Limits**: a snapshot. Clocks don't tick, nothing answers a hover or a tap, the results notice and the background reader's tray (their
own shadow roots) are in the screenshots but not in the pages, and a list scrolled in the live page (`…-live-drop`, `…-live-board`,
`…-live-mybets`) shows scrolled in its screenshot but from its top in its page. The numbers are the stand-in's, not a real reading's.

## The views

`node tools/preview/build.js --list` prints them. Game views for **NBA, soccer, NHL and NFL** (NBA and soccer on the phone too):

| view | the state |
|---|---|
| `<sport>-pre-team` / `-pre-props` / `-pre-projections` / `-pre-polls` (NBA, soccer) | before the start, with a reading: Team picks (tiles, picks), Props, Projections, Polls |
| `<sport>-live-tiles` | in play: the LIVE line and the Winner / Spread / Total tiles with the path chart |
| `<sport>-live-drop` / `-live-board` / `-live-props` | in play: "Wait for the drop", the Live board, the prop cards with their live meters |
| `<sport>-live-full`, `-live-shut`, `-live-more` (NBA, soccer; 1.83.3) | in play: the open tile tapped (all of it), the lit cell tapped again (no tile open), the tab row's "⋯" open (when the reading was made, Hold, Refresh, 📈 🔧 ⚙) |
| `<sport>-live-cards` (NBA, NFL, NHL; 1.84.31) | in play, the switch on "Pre-game": its Top picks, the game's total and spread as the tiles name them |
| `<sport>-live-second` (NBA, NFL, NHL, desktop; 1.84.31) | in play: ⧉ the second panel on the same game beside the main one |
| `<sport>-live-mybets` (NBA, soccer) | in play: "Your bets on this game" after a ★ mark |
| `<sport>-live-projections` (NBA, soccer on the phone too; NHL, NFL desktop) | in play: Projections — the live columns ("Now", the parts to come), running ahead / behind, every player |
| `<sport>-final-results` | finished: Results |
| `working`, `paused` | a reading being made (its step, clock and Cancel), and paused part-way (Resume) |
| `folded` | the panel folded to its head (a phone: to its round button) |
| `icon-idle`, `icon-reading`, `icon-ready`, `icon-open`, `icon-live`, `icon-alert`, `icon-light`, `icon-noroom` (1.81.0) | the folded panel's button, state by state: in a stand-in for Real's side bar on a computer (`harness.js`, `S.rail` — its ids, words and measures, shapes of our own), round on a phone; `icon-noroom`: a window too low for one more item, the folded head as before |
| `settings`, `record`, `problem-log` | ⚙, 📈, 🔧 |
| `nokey-freelook`, `nokey-freelook-live` | no API key: the short view with the free look — before the start, and in play ("Model from here") |
| `list-picker`, `list-reading`, `list-read`, `list-home` | 🎯 the games list: the picker, a list being read, a list read (rows, best picks, combos), "Your lists" |
| `list-queue` | a 13-game list being read: four in flight ("Reading 4 at once — …"), some read, the rest queued ("next in line", "reads about 5th — starts in …, may start first"), the head's 🎯 n/m |
| `list-retry` | a list where Real failed games: waiting on its back-off (1st failure), its 3rd failure (Try again), due now, failed for good (Try again), beside read games |
| `list-board`, `list-live` | the 13-game list in play: the night board (one line a game, legs as dots), and the full view (LIVE rows, "on track for", legs' chance now, "So far", combos from here) |
| `second-panel` (desktop) | ⧉ the second panel beside the main one, over the list in play (the phone layout hides it) |
| `list-home-many` | "Your lists" with eight kept: one being read in another tab, pinned, Today, Upcoming, Earlier by day with results, the rest waiting on a spent budget |
| `list-picker-freelook` | the picker: picked games with the free look's line, and a draft offered ("Your picks from before") |
| `nba-periods-pre` / `-open` / `-q1` / `-half` / `-q3`, `ncaam-periods-pre` / `-h1` / `-half` | (1.70.12 (p)) basketball's Periods box on Team picks by the game clock — before the tip (`-open`: the 2nd half's row tapped open, its lines as their cards), the 1st quarter (men's college: the 1st half) under way, halftime, after three; a four-quarter league and men's college (halves only) |
| `nba-live-settled` (1.70.12 (s)) | in play: the Total and Spread heads' Settled figure with "raw …" beside it and their HOLDING badges against the reading's own lines (VOLATILE, a ★ row's badge and the drop row's badge are checked in `tests/v17012s_unit.js`: the made-up game doesn't reach them) |
| `sx-search` | 🔍 the stat explorer's search, empty: tonight's games, the saved pages, the recent lookups, then the game on screen's players and teams |
| `sched-played`, `sched-coming`, `sched-years`, `sched-err`, `sched-err-coming`, `sched-head`, `sched-wide` (desktop) (1.81.0) | the schedule over a page: a player's games played against the line in hand, a side's games to come; a side's head with the calendar and the star beside the name and the switch under them; last season's games under this one's; what stands when Real doesn't give the side's list; and the word and the drawer of a wide panel |
| `home-tonight`, `home-lines`, `home-combo`, `home-live`, `home-live-lines` (1.96.0: how old each game's numbers are, beside its clock), `home-filter`, `home-game`, `home-pair`, `home-quiet`, `home-search`, `home-behind`, `home-wide` (desktop), `home-began`, `home-told`, `home-results`, `home-results-combo`, `home-last` (1.81.0) (desktop) (1.84.2) | the main screen, opened by the folded button on a page of Real's with no game: an hour before the first game (its top, its lines, its combo with who is out and the teams), with games on, the filter open, the lines on a long run with what stands behind each, one game, its header tapped (the first side's page, the other picked), a day with none, the field tapped (its own row below), a long run's own chart page, the two columns of a wide panel, two games that began while it stood open, what was told while the panel was folded, the night's results, and last night's the next morning. The lines as a table: by start time, by L10 dragged sideways, every column at 780 px, with games on. A made-up evening answers for the whole of Real (`evening.js`) |
| `more-home`, `more-pick`, `more-match`, `more-form`, `more-side`, `more-side-stats`, `more-player`, `more-before`, `more-final` (1.85.0) | soccer Real doesn't have, from the made-up day in `more.js` (ESPN's shapes, nothing captured): the strip on the main screen (wide on a desktop), the list behind it, a match on now with its Form tab, one of its sides' chart (corners) and Stats page, a player's chart, one before kick-off, one that is over |
| `season-player`, `season-lit`, `season-side`, `season-qb`, `season-game`, `season-read`, `season-home`, `season-foot`, `season-one` (NEXT) | the time of the season: an NBA player whose side has one game left, his page with the chip and what to look for (his own last games of last season counted), the same games lit in the chart; an NFL side and its quarterback in week 17; that NFL game's page before and after its reading; the main screen with the NFL's and college football's words under the sports, its foot with the sports that are off and when they are back, and a game picked there. The made-up games carry Real's kind of season, week and records (`fixtures.js`' `tg`) |
| `home-why`, `home-why-rows`, `sx-why` (1.84.8) | A game with a starter doubtful: a few words under a name say why the projection stands well off that player's average ("Osmore out", "fewer minutes lately", "ORE allow more"); further down; and one of those lines opened, the same words in the page's strip. |
| `home-quick`, `home-quick-gone`, `home-quick-none`, `home-quick-live`, `home-quick-wide` (desktop) (1.84.2; 1.84.28) | quick starts, the short strict list: three who pass every gate, each with why; the same night once one of them is listed questionable; a night with nobody; in play, seen four minutes in and again after, with what each has and what that was worth on finished games; in the wide panel |
| `edge-stars`, `edge-settings` (1.81.0) | the ★ lines told on the phone: "Your bets on this game" with one line the owner's server can't count, and ⚙'s switch with where it stands (the server stood in for here: `harness.js`, `S.edgeCant`) |
| `lines-page`, `lines-page-alt`, `lines-page-1q`, `lines-page-none`, `lines-page-one`, `lines-page-live`, `lines-race` (1.98.0), `lines-side`, `lines-cards-pre`, `lines-cards`, `lines-tiles`, `lines-home`, `lines-home-live`, `lines-saved`, `lines-settings` (1.97.0) | the lines of the owner's apps, through his server: the strip under a player's and a side's projection (three apps, one app, another of their lines tapped, a quarter, none; in play with one app's line taken off and one not read for a while), the tag on the game's cards and tiles, under the main screen's rows and in the Saved list, and ⚙'s switch |
| `find-empty`, `find-typing`, `find-team`, `find-part`, `find-none`, `find-real`, `find-near`, `find-league`, `find-game`, `find-left`, `find-wide` (desktop) (1.81.0) | the search as it is typed: empty; a player, a stat and an opponent; a side with a line of his own; half a name; nobody by that name; what Real's list gave; names close to it; a league typed alone; two sides and a line; words that can't be had; and the two columns of a wide panel |
| `sx-player`, `sx-player-bar`, `sx-player-1q` | a player opened from his prop card (Pts + Ast Under, the reading's line and projection preloaded): the line bar, the hit-rate strip, the bar chart, filters, splits, matchup and log; a bar tapped; the 1Q pill — each quarter rebuilt from the made-up plays |
| `sx-team-for`, `sx-team-against`, `sx-team-margin` | a team, by the switch in its head (1.78.0; For, Against and Game before): an NHL side's own numbers, what an NBA side allows, its margin |
| `sx-soccer-team` | a soccer team, both teams to score (Game) |
| `sx-player-1q-late`, `sx-team-1q-early` (1.72.0) | a period split by the clock: the player's last 6 minutes of the 1st quarter (the made-up plays carry Real's clock), a team's first 6 (the made-up `/stats` carry a score frame a minute) |
| `sx-player-1q-3m`, `sx-player-last5`, `sx-player-ot`, `sx-team-first5` (1.74.0) | the Period filter's own minutes and overtime: the player's 1st quarter with 3 minutes at each end (its middle 6 between, each stretch's average and share in the row), his last 5 minutes of the game, his overtime (three of a side's 22 games went to it); a side's games by the clock, both sides' total in the first 5 |
| `sx-player-wo` (1.74.0) | his games without a teammate, picked from the list the filter opens |
| `sx-team-marks` (1.74.0) | an NBA side's margins over its last 15 games, OT under those that went to it, one tapped: how it ended, and the tap to overtime |
| `sx-team-goals-nhl`, `sx-team-so`, `sx-player-so`, `sx-team-win-nhl` (1.74.0) | an NHL side's goals with OT and SO marked under the opponents (four of its 22 made-up games went to a shoot-out, three more to overtime) and the line under the chart that jumps to them; its shoot-outs by that tap: the record, goals and tries both ways, round by round, who takes them, its goalie, with no line; a skater's, opened by his name in that table; the side's wins with its record past regulation under the chart |
| `sx-nhl-3p-late`, `sx-soccer-2h-late`, `sx-nfl-4q-late` (1.72.0) | a side's period by the clock in the other sports: an NHL 3rd period's last 10 minutes, a soccer 2nd half's last 15 and added time (from the scorers' minutes), an NFL 4th quarter's last 7:30 with the games Real gives no score at that moment for |
| `sx-search-proj` (1.72.0) | a player opened from the search before his game: the reading's projection of the stat on screen, with no card and so no chance |
| `sx-insight`, `sx-insight-stat`, `sx-insight-live`, `sx-insight-side` (1.84.5) | the insight card under the projection strip once the stand-in's Haiku has answered: the page a prop card opens, another stat tapped, the game on, a side's page (before it, the panel's own sentence: `sx-player`) |
| `sx-player-live` (1.72.0) | the player opened while his game is on: the reading's projection beside where the panel has him on track for |
| `sx-player-1q-szn`, `sx-player-opp` (1.73.0) | his 1st quarter after a tap on the greyed season tile (every game read; `sx-player-1q` has the tiles greyed, each with how many games it needs); an opponent picked from the filters' own list (1.77.0: this season's games against that side and last's) |
| `sx-player-foul`, `sx-player-final` (1.73.0) | the player's page with him fouled out, and at the final: his number, the line won or lost |
| `miss-report`, `miss-list`, `miss-card`, `miss-card-live` | a number far off reported: under the chart, under 🔧, on a card at the final and in play |
| `sx-cbb-1h-live` (1.73.0) | men's college basketball, a side's page: the game's total points in the 1st half while that half is on (the owner's own case) |
| `sx-team-players` (1.73.0) | a team's players, opened under its head |
| `sx-team-win` (1.71.3) | an NBA team's wins, Yes / No, game by game |
| `sx-nfl-wr`, `sx-nfl-k` (1.71.3) | a receiver opened from his receiving-yards card, with a receiver's own stats (yards, catches, any touchdown, longest catch); a kicker (field goals, extra points, kicking points, his longest) |
| `sx-golf`, `sx-ufc`, `sx-tennis` (1.71.3) | a golfer's finishing places against a line, two missed cuts among them; a fighter's rounds by the fight's clock over his whole career; a tennis player's total games a match |
| `sx-stats-player`, `sx-stats-player-open`, `sx-stats-player-vs` (1.75.0) | the Stats page beside the chart, an NBA player's: his season's numbers with their place in the league, his last 5 and 10, the last meetings with the side he plays next; further down with two of its buttons tapped (his share of his side's, how he scores) and a game opened under its row; his games against one side only |
| `sx-stats-team`, `sx-stats-nhl-team`, `sx-stats-nfl-team`, `sx-stats-soccer-team`, `sx-stats-mls-team`, `sx-stats-mlb-team` (1.75.0) | a side's Stats page in five sports (soccer's twice: MLS plays a cup beside its league): its record, home and away, what it scores and lets in, the NHL's shoot-outs and overtimes among the first |
| `sx-stats-goalie`, `sx-stats-qb`, `sx-stats-soccer`, `sx-stats-mlb`, `sx-stats-pitcher`, `sx-stats-college`, `sx-stats-wnba`, `sx-stats-tennis`, `sx-stats-golf`, `sx-stats-ufc` (1.75.0) | the Stats page of a goalie, a quarterback, a forward (soccer), a batter, a pitcher, a men's college player, a WNBA player, a tennis player, a golfer (his last tournaments) and a fighter (his whole career) |
| `sx-ask-row`, `sx-ask-answer`, `sx-ask-why`, `sx-ask-compare`, `sx-ask-next`, `sx-ask-more`, `sx-ask-side`, `sx-ask-nokey` (1.84.15) | a question in the search bar (a stand-in answers): the row that sends it, over the names found in it; the page it opened, with the answer and its links; why a game went as it did; two people compared; "Ask more" with nothing typed, then with the next question; a question about a side; no key |
| `sx-pics-player`, `sx-pics-player-both`, `sx-pics-player-tap`, `sx-pics-player-map` (1.77.0) | the Pictures page, the third beside the chart and the stats, an NBA player's: when he scores (a bar a quarter; over both seasons a bar every four minutes); his fingerprint with a game's row tapped (what he did, that game's line); where his baskets come from, the threes alone by a chip |
| `sx-pics-team`, `sx-pics-team-few`, `sx-pics-rival`, `sx-pics-nhl-team`, `sx-pics-nfl-team`, `sx-pics-soccer-team`, `sx-pics-mlb-team` (1.77.0) | a side's: its newest games as candles (how far ahead, how far behind, how it ended), against one opponent the whole run with those games lit; when the biggest lead came; its Rivalry book with the next opponent, a season more by a tap |
| `sx-pics-college`, `sx-pics-wnba`, `sx-pics-nhl`, `sx-pics-wr`, `sx-pics-rb`, `sx-pics-qb`, `sx-pics-soccer`, `sx-pics-mlb`, `sx-pics-pitcher`, `sx-pics-goalie`, `sx-pics-keeper`, `sx-pics-tennis`, `sx-pics-tennis-serve`, `sx-pics-golf`, `sx-pics-golf-rounds`, `sx-pics-ufc` (1.77.0) | every other sport's pictures: a rink, the field's arrows, the goal mouth and the pitch, where hits land and the pitch he hit, a set ladder and his serve, a scorecard quilt and his rounds, a fight clock; a pitcher's starts, a goalie's nights, a keeper's matches and a quarterback's games as a row each |
| `sx-lines-nba`, `sx-lines-nfl`, `sx-lines-nhl`, `sx-lines-soccer`, `sx-lines-mlb` (1.77.0) | a side's page with "Each game's own line" on: every past game against the total (the NFL's: the spread) Real had for that game, the white tick across its bar; but for the MLB's, one game tapped that says why it went over or under |
| `sx-saved`, `sx-saved-page`, `sx-saved-pics` (1.77.0) | 🔍's first page with six pages kept by the star, tonight's first; one of them opened again, its star "Saved"; the Pictures page among them, its chip with it |
| `home-search`, `search-roles`, `search-list`, `search-nhl`, `search-narrow` (desktop) (1.83.6) | the search's first page, the field tapped on the main screen: the kept ones and the last opened as faces, Popular, Controversial and Big nights; further down, a bigger role lately, out and back, Real's ladders and the teams of today; one section's whole list; one sport alone; and the computer's narrow panel (its wide one is `home-search`). The made-up rows carry comment counts, ratings and best numbers as Real's do (`tests/_hm_world.js`, `talk` and `feed`) |
| `save-ask`, `save-again`, `save-spread`, `save-three`, `save-kept` (1.83.6) | the box the bookmark opens on a player's or a side's page: Over or Under at the line on the page; the same page kept already, its side outlined and the line moved since; a spread by its two sides; who wins in soccer, three ways; and the head once a side is picked, with "Saved ✓ · Saved list ›" under it |
| `saved`, `saved-edit`, `saved-none` (1.83.6) | the Saved list: on now, tonight, came out tonight, later and wanting a game, each row with its side and what it has; a row opened (its page, its side, remove); the list with nothing in it |
| `saved-history` (Dec 27 2026) | the same list with its History open: won, lost, push, did not play, and the count on top |
| `sx-role-nba`, `sx-role-nhl`, `sx-role-soccer`, `sx-role-mlb`, `sx-role-nfl`, `sx-role-tennis` (1.77.0) | what changed for a player, marked under his bars: became a starter (tapped), put on the power play, came into the eleven, moved up the order, back after three games missed, another surface |
| `sx-clash-nba`, `sx-clash-nhl`, `sx-clash-nfl`, `sx-clash-soccer`, `sx-clash-college`, `sx-clash-stats` (1.77.0) | the clash card on a side's page (and an NHL side's Stats page): where the next game's two sides meet at the ends of Real's season ranks |
| `sx-when`, `sx-when-under`, `sx-when-side`, `sx-when-nhl`, `sx-when-nfl`, `sx-when-soccer`, `sx-when-mlb`, `sx-when-tennis` (1.78.0) | "When it came in" under the bars, read by its tap: an NBA player's last 20 at the moment each passed the line, game by game, and the lines around it; the line's Under (when it was lost); a side's margin against a spread; a skater's shots, a receiver's yards, a forward's shots, a batter by innings, a tennis match by sets |
| `sx-part-nba`, `sx-part-ot`, `sx-part-side`, `sx-part-nhl`, `sx-part-nfl`, `sx-part-soccer` (1.78.0) | a part in front of its whole game: an NBA 1st quarter with a game tapped and the quarter's own supporting numbers; overtime over every game; a side's 1st-quarter margin; a skater's 1st period, a receiver's and a forward's 1st half |
| `sx-sup-pts`, `sx-sup-reb-1q`, `sx-sup-reb-fga`, `sx-sup-pts-1q`, `sx-sup-ast`, `sx-sup-side`, `sx-sup-nhl`, `sx-sup-nfl`, `sx-sup-soccer` (feedback batch, Dec 27 2026) | the supporting stats: made and missed with their share, a quarter's own numbers before and after his tap, whom the assists or completions went to (the games' feeds as full as Real's: `whole`) |
| `sx-split-nba`, `sx-split-nhl`, `sx-split-soccer`, `sx-split-part`, `sx-split-reb`, `sx-split-yds`, `sx-split-pts`, `sx-split-tb`, `sx-split-tennis` (1.78.0) | a sum drawn in its parts: a game's total by side in three sports, a 1st quarter's; a side's rebounds and yards, a scorer's points (twos, threes, free throws), a batter's total bases, a match's games |
| `sx-old-in`, `sx-old-out`, `sx-old-season` (1.84.46; the last phone alone) | H2H tapped over three seasons; the same where the season before last is another level and is left out; a page that stays on this season because last season is |
| `sx-both`, `sx-both-early`, `sx-both-h2h`, `sx-both-few` (1.84.35, phone alone) | a player 14 games into a season (`-few`: 4): both seasons by itself; while last season's list is on its way; the H2H tile tapped |
| `sx-closest-tile`, `sx-closest`, `sx-closest-down`, `sx-closest-side` (1.84.75) | nobody met yet: the H2H tile holding the similar teams before any tap, then tapped, further down, and for a side |
| `sx-closest-few`, `sx-closest-few-h2h` (1.84.75) | two real meetings: the similar teams' own tile beside H2H, open, and the real H2H open |
| `sx-hover` (1.78.0, desktop alone) | a bar under the mouse: the line over the chart says that game |
| `home-next-all`, `home-stat`, `home-stat-team`, `home-stat-game`, `home-stat-live` (1.90.0) | the main screen: Next up opened in its place; a stat name tapped under it, a player's and a side's, inside a picked game, and with games on |
| `team-combo`, `team-combo-live`, `home-combo-live` (1.94.1), `sx-game-players`, `sx-players-live` (1.90.0) | a side's page at its projected combo, before the game and in it; everybody of both sides from the total, and with Real's rating of the game so far |
| `who-cards`, `who-table`, `who-page`, `who-sheet`, `who-soccer` (1.96.0) | whether each player is playing: an NBA game with five a side on the floor and one the chat has seen leave (the prop cards, the Projections, a player's page, the sheet of who plays), a soccer match with its line-ups |
| `sx-now-saved`, `sx-now-saved-side` (Dec 27 2026) | the page of a saved line while the game is on: Hold, Watch or Exit at the foot of its number, a player's and a side's |
| `sx-in-open`, `sx-in-h2h`, `sx-in-under`, `sx-in-1q`, `sx-in-szn`, `sx-in-mar`, `sx-in-win`, `sx-in-total`, `sx-in-reb`, `sx-in-shots`, `sx-in-goalie`, `sx-in-goals`, `sx-in-pass`, `sx-in-catch`, `sx-in-soccer`, `sx-in-goal`, `sx-in-pre`, `sx-in-side`, `sx-in-rows`, `sx-in-rows-open` (1.89.0) | tonight in the tiles and on the clock of "When it came in": a line not passed, passed, an Under lost, a quarter over, a spread and a win as they stand, in four sports, before a game; game by game and the lines around it, open; the shares made in their colours; a side's supporting stats at first sight |
| `sx-now-home`, `sx-now-1q`, `sx-now-4q`, `sx-now-left`, `sx-now-first15`, `sx-now-corners`, `sx-now-h2h`, `sx-now-total` (1.84.6) | their game on while another is open on Real: opened from the main screen, the 1st quarter in the 3rd, a quarter not begun, how much of a half is left, a match's first 15 minutes with no goal in them, a side's corners, one opponent, a side's total |
| `sx-now-stretch`, `sx-stretch-pick` (the stretch line) | a player's own pattern by the stretch: while his game is on, one line under the strip (the stretch being played) and both under the chart's caption, read by itself; with a stretch picked before the game, that stretch with his tries and the count of games. Points: the made-up plays, like Real's, carry no rebound of their own |
| `sx-when-h2h`, `sx-part-h2h` (1.78.0) | the same two against one opponent: this season's games and last's, each by its day; a 1st quarter in front of its whole games with one of last season's tapped |
| `sx-when-change`, `sx-when-change-under`, `sx-when-change-bar` (1.91.0) | "When it came in" with two games whose count a scorer changed, in yellow: one taken back in play (as Real's own plays keep it), one after the final (as this browser saw it); the Under, which won them; one of the two tapped |
| `race-live`, `race-live-down`, `race-drag`, `race-game`, `race-under`, `race-mins`, `race-flag`, `race-done`, `race-no`, `race-team`, `race-pre`, `race-few`, `race-nhl`, `race-nfl`, `race-mlb`, `race-golf`, `race-tennis`, `race-wait`, `race-bad` (1.98.0) | the race's page (`lapScenario`) on a STAND-IN engine: `tools/preview/race.js` puts `race.standin.js` (made-up games in the contract's shapes, one race a sport and stat) in the place of the three engine blocks, so every state of the page can be drawn; the drag is a real finger on the phone (CDP touch events) and a real mouse on the desktop, and says what it saw |
| `race-real-live`, `race-real-down`, `race-real-mins`, `race-real-team`, `race-real-pre` (1.98.0) | the same page on the race's own engine (`laprScenario`): the made-up NBA game is on, the curves come from the season's own plays; it prints the strip's number and the mark at the picture's edge, which are one |
| `sx-pics-hover` (1.78.0, desktop alone) | a candle under the mouse: the line under the card's name says that game |

How the games list's own states are reached — each one the script can really be in, none drawn by hand:
- `list-queue`: the stand-in reads the list's first games, then its calls are held (`S.stall`, let go by `S.release`) so four stay in flight
  (the list's own four at a time) and the rest wait. The queue's words time a turn by the list's own readings (`mxPerRead`: the median `ms`
  on `bgRead`); the stand-in reads a game in seconds, so those `ms` are set to 25 minutes in storage — a slow reading — and the last games,
  starting close together, are the ones whose turn may come after their start.
- `list-retry`: a second list made in storage as 🎯 keeps one, with read games and four Real failed, each marked as `bgReadOne` marks a
  failure on Real (`bgRead`: `st: 'failed'`, `why: 'real'`, `rf`, `n`, `at` — as `tests/v1708_multi_unit.js` does). The one due now stays
  waiting because the four in flight hold every slot.
- `list-board` / `list-live` / `second-panel`: every game read, then the page's clock 70 minutes past the first start. This scenario alone
  also replaces `BGL_TICK = 18000` and `setInterval(() => { bglTick(); }, 18000 + 7);` with 3000 (the games you left read one a turn), so a
  13-game list's rows are read in play in under a minute.
- `list-home-many`: eight lists in storage (`multi`), one named in another tab's fresh lease (`bgLease`, as a tab leading the reading writes
  it), three of past days with the summary a finished list keeps (`s.sum`); ⚙'s daily budget 0, so the reader's gate is shut ('budget').
- every list scenario (1.70.10): the games list's explainer folds for good once seen (`exSeen`'s `mxintro`, 1.70.6's first-sight rule), so
  the list views are built as the owner sees them from his second list on — the mark seeded two hours old; `--first-list` builds them
  without it (the first list after 1.70.10: "How this list reads" open its first 3 minutes). The game scenarios likewise seed the disagreement banner's fold (`exSeen`'s `agree`, folded once seen); `--first-list` leaves it out too.
- `nba-live-settled` (1.70.12 (s), the `stab` scenario): the game in play with a reading asked in play held (`S.stall`), so the badge
  follows the pre-game reading's own lines; the scenario replaces `const SLD_READ = 30000` (the badge's read, 1.5 s here).
- `list-picker-freelook`: three games picked with automatic readings off; the free look reads a picked game with no reading by itself
  (`flListNext`); a draft in storage (`multiDraft`) is offered on top.
- the `sx-*` views (1.71.0): four made-up games marked `deep` in `fixtures.js` (NBA 880401, NHL 880402, soccer 880403, men's college 880405) whose sides have a
  whole made-up season — 22 games, 2 of them against each other, each with its box, period rows, a play feed whose players' parts add up to
  their box lines, the players' season logs (only when asked with `limit=`, as the explorer asks), schedules, season feeds with ranks and
  rosters. The scenario reads the NBA game, opens Props, taps the first player's name (the deep link), waits for the explorer's text to
  stand 2.5 s, taps a bar, then picks the 1st quarter; ‹ closes it, 🔍 opens the search; a team is opened from the search and its lens and stat pills
  tapped as you would.
- `sx-nfl-*`, `sx-golf`, `sx-ufc`, `sx-tennis` (1.71.3) come from a session of their own (`sxsScenario`): one deep NFL game (880404: 14 games a side, a
  week apart, each score made of its touchdowns, extra points and field goals), read with the bar at 55% (the stand-in says a receiver's yards at
  about 58%). The receiver opens from his card; the kicker and the three who play alone (`SOLO` in `fixtures.js`: a season, or a fighter's
  career, in Real's shapes, all made up) are picked from the recent lookups, which the session starts with (`sxRecent`).
- `sx-stats-*` (1.75.0) come from a session of their own too (`sxpScenario`): every one of them is in the recent lookups it starts with (`sxRecent`), is
  opened from there and turned to Stats by its own switch, which then stays for the next one. The batter is `SOLO.mlb`; the NBA players' season averages, places
  in the league and one award are `deepRanks`' (made up). `-open` taps two of the page's buttons (one made-up read each) and the day of his most points.
- `sx-pics-*` (1.77.0) come the same way (`sxqScenario`), Pictures tapped once: the made-up plays carry a place of their own (`deepWhere`: the end he attacks turning with the periods, as on Real), a side's
  season page its games' biggest leads (`deepLead`), a golfer his card of holes (`golfCard`), the batter his hits (`mlbHits`).

- `sx-lines-*`, `sx-saved*`, `sx-role-*`, `sx-clash-*` (1.77.0) come from a session of their own (`sxmScenario`): five deep games made with `clash: true` (880411–880415: the rows of their sides'
- `save-*` (1.83.6, `svbScenario`) are the deep games' own pages with the box opened by a tap; `saved*` (`svlScenario`) is the made-up evening of `evening.js` (its `lines(W)`: twelve lines kept before the games, their boxes on, final and to come).
- `lines-*` (1.97.0, `linScenario`): the server's answers to `POST /api/realora/board` are `board.js`'s (`S.board`, routed in `harness.js`; a session that sets none has a server without it: 404). It makes the lines up from what each made-up player usually does, in the contract's shape (`tests/_board.json`); no line, price or name of any app is in it.
  season ranks that meet are `CLASH`'s in `fixtures.js`), six sides and six players in the recent lookups. The deep games' newest 20 carry a total and, in basketball and football, a spread (`lineOf`), and a few
  players a change in their season (`ROLE_N` / `roleNew`, the batter's place in the order, the tight end's missed games, the tennis player's surfaces); none of their numbers is another for it.
- `sx-when*`, `sx-part-*`, `sx-hover` (`sxaScenario`) and `sx-split-*` (`sxsumScenario`, 1.78.0) come from sessions of their own. The players' and sides' pictures are
  `fixtures.js`' (`faces`: made-up codes on every answer, one player in eight without; `FACE`: a grey face or a shield): the page's requests for Real's image host are
  answered from there, so no picture of Real's is ever fetched or kept

**Not covered yet**: tennis, golf, UFC (but for the explorer's), baseball and the other leagues' own views (the stand-in Claude has no reading for golf or UFC, and
baseball's watch was never built); the waiting-for-sign-in state (with no sign-in the panel doesn't draw yet); the
desktop alerts (the browser's own notice); Combos and Why tabs as views of their own (they are in the tabs row of every game view).

## The measuring audit (`audit.js`)

`node tools/preview/build.js --audit` measures each view on the **live page** right after its capture (desktop 1440×900, phone 390×844 with
touch) and writes `audit.json` and `audit.md` beside the previews; `node tools/preview/audit.js [--dir=preview] [--only=…]` measures the
standalone pages already built (deterministic: the same pages give the same file; a list scrolled in the live page is measured from its top)
into `audit-pages.json` / `audit-pages.md`, in a few seconds. It measures; it changes nothing; the pages it opens ask for nothing.

Per view and device, each item with its selector path from the panel's `.wrap`, its text (60 characters) and its numbers:
**overflow** (a scroll container wider inside than its box; a box past the panel's edge; a box an ancestor's `overflow: hidden` clips — the
tabs and the find chips listed apart as scrolling by design, with whether they fade at the edge), **clipped** text (an ellipsis or nowrap box
narrower than its text), **cramped** (a pill, chip, badge or boxed button whose text comes within 4 px of its edge or under 18 px tall; one
word or number alone on a block's last line; a number and its unit on two lines), **small type** (under 11 px — an SVG label at its drawn
size; on the phone a number under 12 px), **small taps** (a `data-act`, button, link, tab, select or checkbox under 44 × 44, its ::before /
::after counted; two closer than 8 px), **contrast** (under 4.5:1, or 3:1 at 18 px+ / bold 14 px+, against the first opaque ground behind
it — a gradient's ground is the average of its stops, marked `img`), the **primary numbers** (the live total, the margin, the winner's and
the over / under chances, the free look's line, the game's state, a list's progress, rows and legs: y on screen and unscrolled, size, weight,
the median and largest text around it, below the first screen on the phone, smaller than around) and the **DOM weight** (elements, depth,
the 10 heaviest subtrees, repeated items with elements per item, inline styles). `audit.md` sums them by area (main panel, tiles, live
projections, games list — `areaOf`) and device, lists the worst five of each, and every view.

## How it works

- `fixtures.js` — the made-up games, in Real's shapes (REAL-DATA.md): fictional teams and invented players, scores and box lines, past
  finals and schedules, one poll a game, the day's list. **Nothing captured from Real is kept** (CLAUDE.md: captured answers stay out of the
  repository), no personal data, no key, nothing of Kalshi's.
  A basketball side's minutes add up to the clock, five a side, to the second (1.79.0): the script sets a box aside whose minutes don't, and
  its prop cards then go by the game clock ("in 17m") where a real game's go by the player's own ("in ~11m").
- `harness.js` — the page: the script loaded as the browser tests load it; Real answered from the fixtures (GET only — anything else is
  answered 405 and listed); Tampermonkey's `GM_*` stood in for, its storage kept in Node so a page for the next phase of the game starts
  where the last one left off; Claude answered by `tools/watch/standin.js` (the watch harness's stand-in, `boxAware`: an in-play reading's players from what each has in the box), the cost saver's review batches
  included. **Nothing leaves the machine**: every other request of the page is stopped and listed, and the build fails if there was one;
  Tampermonkey's own requests to anything but Claude (the outside clocks) fail inside the page and are only counted.
- `build.js` — the scenarios (a game before the start, in play — the page's clock moved, never the game's start — and finished; no key;
  the games list), the captures and the gallery.

The script is never edited. These strings of it are replaced at load — the browser tests already replace the same ones (CLAUDE.md
"Testing"), so keep them as they are:

- `attachShadow({ mode: 'closed' })` → open (the panel can be read and serialized);
- `}, 36000);`, `Date.now() - lastLiveCheck < 69000`, `Date.now() - lastAutoRun < 180000` — the live check every 2.5 s;
- `const CLOCK_READ_MS = 9000;` — the clock read every 2 s.

It also relies on the panel's own hooks a person uses: `data-tab="team|props|players|polls|results"`, `data-act="settings|record|diag|
pickHead|pickTog|pickRead|multiClose|multiHome|mbTog|pauseRead|resumeRead"`, `.head`, `.working`, `.wrap` / `.wrap.ph` / `.wrap.shut`.
A view that stops being reached says so in the build's output and `preview.json` (`notCovered`); `tests/preview_check.js` fails on it.

## The design workflow

1. `node tools/preview/build.js`, open `preview/index.html`.
2. Critique / audit / polish a `preview/<view>.html` (Impeccable: `.claude/skills/impeccable/scripts/impeccable shot preview/<view>.html`
   for its look, `… detect preview/<view>.html` for its detector).
3. **Change only the script**: the source of truth for any design change is `real-predictor.user.js` — its `CSS` constant and its `…Html`
   functions. Never edit `preview/*.html` (they are rebuilt from the script every time).
4. Build again and look.

The project's rules bind every design change (PRODUCT.md; CLAUDE.md "Hard rules"): **no keyboard shortcuts**; **automatic over buttons** —
a control only where a choice is really the user's; **the phone too** — every view must work in the phone layout; `.nolog` elements stay
as they are (they keep ★ marks, Real's line in play and the chat out of the problem and watch logs); no odds or prices on screen. Many
tests read pieces of the markup as written (CLAUDE.md "Testing" lists them) — run `node tests/run_all.js` after a change.

`node tests/preview_check.js` (a browser test, about 15 minutes: it runs the whole build with `--audit`) checks every listed view is built,
each page holds the panel and its text with no script, the phone pages carry the phone layout, no request left the page, every view was
measured in the audit's shape, and `audit.js` on two standalone pages gives the same file twice.
