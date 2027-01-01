#!/usr/bin/env node
// tools/preview/build.js — the panel, built as standalone pages and screenshots a design tool can look at (Impeccable, a browser, a person).
//
// The panel is drawn by a userscript inside a closed shadow root on someone else's page, so a design tool pointed at the repository finds no
// page to open. This builds one: it runs the REAL script (real-predictor.user.js, loaded with the browser tests' own speed-up strings —
// harness.js) in headless Chromium against MADE-UP games in Real's shapes (fixtures.js) and the stand-in Claude (tools/watch/standin.js),
// walks the panel through its views, and for each view writes into preview/ (git-ignored):
//   <view>.html            the panel's markup as drawn at that moment, with the script's own CSS (taken from the page), on a neutral backdrop —
//                          no JavaScript, system fonts only ( :host rewritten to .rp-host — a comment in each page says so)
//   <view>@phone.html      the same in the phone layout (390 wide), for the views built on a phone too
//   <view>@desktop.png     1440×900, <view>@phone.png 390×844 — both at 2× — the live page as the browser drew it
//   index.html             a gallery of every view
// Nothing leaves this machine: no request to Real, Anthropic or anyone (harness.js; the build fails if the page tried one).
//
//   audit.json, audit.md   with --audit: each view measured on the live page right after its capture (tools/preview/audit.js)
//
//   node tools/preview/build.js [--only=view,view…] [--out=dir] [--phone | --desktop] [--jobs=4] [--audit] [--first-list] [--long-start] [--list [--json]]
'use strict';
const fs = require('fs'), path = require('path');
const H = require('./harness.js'), FX = require('./fixtures.js'), A = require('./audit.js'), MORE = require('./more.js'), EV = require('./evening.js'), BD = require('./board.js');

const ROOT = path.join(__dirname, '..', '..');
const args = process.argv.slice(2), opt = k => { const a = args.find(x => x === `--${k}` || x.startsWith(`--${k}=`)); return a == null ? null : a.includes('=') ? a.slice(a.indexOf('=') + 1) : true; };
const OUT = path.resolve(opt('out') || path.join(ROOT, 'preview'));
const ONLY = opt('only') ? new Set(String(opt('only')).split(',').map(s => s.trim()).filter(Boolean)) : null;
const JOBS = Math.max(1, +opt('jobs') || 4);
const AUDIT = !!opt('audit');
const TWICE = !!opt('twice'), twice = []; // (1.84.27) --twice: each view drawn again in the very same moment (the clock held still), then once more with the panel's own memories of what it drew emptied: every number the same → twice.md
if (TWICE) process.env.PV_TWICE = '1';
// (1.70.10) The games list's explainer folds for good once seen (exSeen's 'mxintro', 1.70.6's first-sight rule): the list views are built as
// the owner sees them from his second list on — the mark seeded two hours old. --first-list leaves it out: the first list after 1.70.10, the
// explainer open its 3 minutes.
const FIRST_LIST = !!opt('first-list');
const listSeen = st => (FIRST_LIST ? st : { ...st, exSeen: { ...(st.exSeen || {}), mxintro: Date.now() - 2 * 3600e3 } });
const DEVICES = opt('phone') && !opt('desktop') ? ['phone'] : opt('desktop') && !opt('phone') ? ['desktop'] : ['desktop', 'phone'];

const HOUR = 3600e3, MIN = 60e3;
const KEY = 'sk-ant-preview-stand-in-not-a-key'; // (a made-up key: the stand-in Claude answers every call; nothing is sent anywhere)
const SETTINGS = { apiKey: KEY, auto: true, dailyBudget: 30, open: true, deep: false, together: false, learnAuto: false, onStats: false };

/* ---------- the views: name, what state it shows, the scenario that reaches it, whether it is built on a phone too ---------- */
const GAME_SPORTS = [['nba', 'NBA'], ['soccer', 'soccer'], ['nhl', 'NHL'], ['nfl', 'NFL']];
const VIEWS = [];
const V = (name, scen, desc, phone = true) => VIEWS.push({ name, scen, desc, phone, area: A.areaOf(name) });
for (const [sp, nm] of GAME_SPORTS) {
  const main = sp === 'nba' || sp === 'soccer';
  V(`${sp}-pre-team`, sp, `${nm}, before the start, with a reading: Team picks (the Winner / Spread / Total tiles and the picks).`, main);
  V(`${sp}-pre-props`, sp, `${nm}, before the start: Props.`, main);
  V(`${sp}-pre-projections`, sp, `${nm}, before the start: Projections (the reading's tables and every player).`, main);
  if (main) V(`${sp}-pre-polls`, sp, `${nm}, before the start: Polls (Real's poll with the crowd's split).`, false);
  V(`${sp}-live-tiles`, sp, `${nm}, in play: the LIVE line and the Winner / Spread / Total tiles with the path chart.`, true);
  if (main) for (const [k, w] of [['full', 'the open tile tapped: all of it'], ['shut', 'the lit cell tapped again: no tile open'], ['more', 'the tab row\'s "⋯" open: when the reading was made, Hold, Refresh, 📈 🔧 ⚙']]) V(`${sp}-live-${k}`, sp, `${nm}, in play, ${w} (1.83.3).`, true);
  V(`${sp}-live-drop`, sp, `${nm}, in play: "Wait for the drop" (scrolled to it).`, main);
  if (sp !== 'soccer') { V(`${sp}-live-cards`, sp, `${nm}, in play: the switch on "Pre-game", its Top picks (1.84.31: the game's total and spread there are the line the tiles name).`, true); V(`${sp}-live-second`, sp, `${nm}, in play: ⧉ the second panel on the same game, beside the main one (1.84.31) — desktop only.`, false); }
  V(`${sp}-live-board`, sp, `${nm}, in play: the Live board — every reading's picks with their chance now (scrolled to it).`, main);
  V(`${sp}-live-props`, sp, `${nm}, in play: Props — each prop card with its live meter.`, main);
  V(`${sp}-live-projections`, sp, `${nm}, in play: Projections — the live columns ("Now", the parts still to come), running ahead / behind, every player.`, main);
  if (main) V(`${sp}-live-mybets`, sp, `${nm}, in play: "Your bets on this game" after a ★ mark on a pick.`, main);
  V(`${sp}-final-results`, sp, `${nm}, finished: Results.`, main);
}
V('working', 'nba', 'A reading being made: the working line (the step and its clock) with Cancel.', true);
V('folded', 'nba', 'The panel folded to its head.', true);
V('settings', 'nba', '⚙ Settings.', true);
V('record', 'nba', '📈 The record (the learner, spend, storage).', true);
V('problem-log', 'nba', '🔧 The problem log.', true);
V('paused', 'nba', 'Waiting: a reading paused part-way (Resume), before the start.', true);
V('nokey-freelook', 'nokey', 'No API key: the short view with the free look (the model from each side\'s results).', true);
V('nokey-freelook-live', 'nokey', 'No API key, the game in play: the short view with the free look\'s "Model from here".', true);
V('list-picker', 'multi', '🎯 The games list: the picker with three games picked.', true);
V('list-reading', 'multi', '🎯 A list being read: its progress (games in flight) and Stop.', true);
V('list-read', 'multi', '🎯 A list read: its rows, best picks across the games and combos.', true);
V('list-home', 'multi', '🎯 "Your lists": the kept lists.', true);
V('list-queue', 'mlist', '🎯 A 13-game list being read: four in flight ("Reading 4 at once — …"), some read, the rest queued with their words ("next in line", "reads about 5th — starts in …, may start first"), the head\'s 🎯 n/m chip.', true);
V('list-retry', 'mlist', '🎯 A list where Real failed games: one waiting on its back-off (1st failure, no button), one on its 3rd failure (Try again), one due now, one failed for good (Try again), beside read games.', true);
V('list-board', 'mlist', '🎯 The 13-game list in play as the night board: one line a game, its legs as dots.', true);
V('list-live', 'mlist', '🎯 The 13-game list in play, full view: rows LIVE with their score and "on track for", legs with their chance now, the "So far" tally, legs in danger, combos from here.', true);
V('second-panel', 'mlist', '⧉ The second panel (another game, beside the main one) over the list in play — desktop only (the phone layout hides it).', false);
V('list-home-many', 'mhome', '🎯 "Your lists" with eight kept lists: one being read (in another tab), pinned ones, Today, Upcoming, Earlier by day with their results, the rest waiting on a spent budget.', true);
V('list-picker-freelook', 'mpick', '🎯 The picker: picked games with the free look\'s line, and a draft offered ("Your picks from before").', true);
// (1.70.12 (p)) basketball's Periods box on Team picks, by the game clock: a four-quarter league (the NBA) and men's college (halves only)
V('nba-periods-pre', 'periods', 'NBA, before the tip: the Periods box on Team picks — 1Q, 1H, 2H (lit), 4Q, each with its projected score and lines at your bar.', true);
V('nba-periods-open', 'periods', 'NBA, before the tip: the Periods box with the 2nd half\'s row tapped open — its lines as their cards (☆, the Why, the safer line).', true);
V('nba-periods-q1', 'periods', 'NBA, the 1st quarter under way: the Periods box — the 1st quarter and the 1st half gone (begun), the 2nd half and the 4th left.', true);
V('nba-periods-half', 'periods', 'NBA at halftime: the Periods box — the 2nd half lit, the 4th quarter.', true);
V('nba-periods-q3', 'periods', 'NBA after three: the Periods box — the 4th quarter lit.', true);
V('ncaam-periods-pre', 'periods', 'Men\'s college, before the tip: the Periods box — the 1st half and the 2nd half (lit), no quarter.', true);
V('ncaam-periods-h1', 'periods', 'Men\'s college, the 1st half under way: the Periods box — the 2nd half alone.', true);
V('ncaam-periods-half', 'periods', 'Men\'s college at halftime: the Periods box — the 2nd half lit.', true);
// (1.70.12 (s)) the live projection's stability layer — the badge's reads every 1.5 s here instead of 30 s (SLD_READ)
V('nba-live-settled', 'stab', 'NBA, in play: the Total and Spread heads holding their Settled figure with the raw number beside it ("raw …"), and the Total tile\'s HOLDING badge against the reading\'s own line.', true);
// (1.71.0) the stat explorer (🔍): three deep games (fixtures.js's deep: true — each side's whole season, game by game)
V('sx-search', 'sx', '🔍 The stat explorer: the search page with nothing typed — this game\'s players and teams, and the recent lookups.', true);
V('sx-player', 'sx', '🔍 A player opened from his prop card (NBA): the card\'s line, hit rates L5…SZN, his games as bars against the line, the filters, splits and his log.', true);
V('sx-insight', 'sx', '🔍 (1.84.5) Insights: the same page a few seconds on, Haiku\'s sentence in the card under the projection strip (the stand-in\'s words).', true);
V('sx-insight-stat', 'sx', '🔍 (1.84.5) Another stat tapped: its own line of the same answer, nothing asked again.', true);
V('sx-insight-live', 'sx', '🔍 (1.84.5) Insights in play: "On path to …" and what there is by Real\'s clock, the panel\'s own; Haiku\'s sentence after it, with the time it was written.', true);
V('sx-insight-side', 'sx', '🔍 (1.84.5) A side\'s page: the same card.', true);
V('sx-ask-row', 'sxask', '🔍 (1.84.15) A question typed in the search bar: one row to send it, the names found in it still under it.', true);
V('sx-ask-answer', 'sxask', '🔍 (1.84.15) The page it opened, the answer where the insight stands, the places it rests on as links (the stand-in\'s words).', true);
V('sx-ask-why', 'sxask', '🔍 (1.84.15) "Why did … miss": the game itself opened on the chart, answered by Sonnet.', true);
V('sx-ask-compare', 'sxask', '🔍 (1.84.15) Two people compared: the first one\'s page, the other a tap away.', true);
V('sx-ask-next', 'sxask', '🔍 (1.84.15) "Ask more" tapped, nothing typed yet.', true);
V('sx-ask-more', 'sxask', '🔍 (1.84.15) The next question about the same page, typed after "Ask more".', true);
V('sx-ask-side', 'sxask', '🔍 (1.84.15) A question about a team.', true);
V('sx-ask-nokey', 'sxask', '🔍 (1.84.15) A question with no key: what it needs, and the names as ever.', true);
V('sx-player-bar', 'sx', '🔍 The same with a bar tapped: that game\'s detail strip (date, opponent, score, minutes, his line).', true);
V('sx-player-1q', 'sx', '🔍 The same player\'s 1st quarter, from Real\'s play-by-play of his last 10 games; the longer windows greyed, each with how many games it still needs (1.73.0).', true);
V('sx-player-1q-szn', 'sx', '🔍 (1.73.0) The same after a tap on the greyed season tile: every game\'s 1st quarter read.', true);
V('sx-player-opp', 'sx', '🔍 (1.73.0) An opponent picked from the filters\' own list: his games against that side only (1.77.0: this season\'s and last\'s), the line where it was.', true);
V('sx-player-wo', 'sx', '🔍 (1.74.0) His games without a teammate, picked from the list the filter opens: how many each way, the line where it was.', true);
V('sx-stretch-pick', 'sx', '🔍 (the stretch line) A stretch picked before the game: under the caption his average in it, his tries and the count of games.', true);
V('sx-player-1q-late', 'sx', '🔍 (1.72.0) His 1st quarter by the clock: its last 6 minutes only.', true);
V('sx-player-1q-3m', 'sx', '🔍 (1.74.0) His 1st quarter with 3 minutes at each end, the middle 6 between: each stretch\'s average and its share of the quarter; the first 3 minutes on.', true);
V('sx-player-last5', 'sx', '🔍 (1.74.0) The last 5 minutes of the game, picked from the Period list.', true);
V('sx-player-ot', 'sx', '🔍 (1.74.0) Overtime, picked from the Period list: only the games that went to it.', true);
V('sx-team-first5', 'sx', '🔍 (1.74.0) An NBA side\'s games by the clock: both sides\' total points in the first 5 minutes.', true);
V('sx-team-so', 'sx', '🔍 (1.74.0) An NHL side\'s shoot-outs, by the tap under its goals chart: its record, goals and tries both ways, round by round, who takes them, the goalie — plain numbers, no line.', true);
V('sx-team-marks', 'sx', '🔍 (1.74.0) An NBA side\'s margins over its last 15: OT under the games that went to it, one of them tapped — how it ended and the tap to its overtime.', true);
V('sx-team-goals-nhl', 'sx', '🔍 (1.74.0) An NHL side\'s goals: OT and SO under the opponents of the games that went past regulation, and the line that jumps to them.', true);
V('sx-team-win-nhl', 'sx', '🔍 (1.74.0) An NHL side\'s wins, its record past regulation under the chart.', true);
V('sx-player-so', 'sx', '🔍 (1.74.0) A skater\'s shoot-outs, opened by his name in his side\'s table.', true);
V('sx-team-1q-early', 'sx', '🔍 (1.72.0) A team\'s 1st quarter by the clock: its first 6 minutes only, from Real\'s score minute by minute.', true);
V('sx-player-live', 'sx', '🔍 (1.72.0) A player while his game is on: the reading\'s projection and where the panel has him on track for now.', true);
V('sx-player-foul', 'sx', '🔍 (1.73.0) The same game later: he has fouled out — what he ended with, and what that makes of the line.', true);
V('miss-report', 'sx', '🔍 (feedback batch, Dec 27 2026) "Report this number" under the chart, tapped at the final whistle: copied, and kept under 🔧.', true);
V('miss-list', 'sx', '🔧 (feedback batch, Dec 27 2026) "Numbers to review": the cases kept, Copy all and Clear.', true);
V('miss-card', 'sx', 'NBA, finished: Props, a card far off its projection, in numbers, with "Report this number" (feedback batch, Dec 27 2026).', true);
V('miss-card-live', 'sx', 'NBA, in play: a card running far off its projection (feedback batch, Dec 27 2026).', true);
V('sx-player-final', 'sx', '🔍 (1.73.0) The final whistle: his number, the line won or lost, his bar solid.', true);
V('sx-cbb-1h-live', 'sx', '🔍 (1.73.0; the owner\'s own case) Men\'s college basketball, a side\'s page, the game\'s total points in the 1st half while that half is on.', true);
V('sx-team-players', 'sx', '🔍 (1.73.0) A team\'s players, opened under its head.', true);
V('sx-search-proj', 'sx', '🔍 (1.72.0) A player opened from the search before his game: the reading\'s projection of the stat on screen — no card, so no chance.', true);
V('sx-nhl-3p-late', 'sx', '🔍 (1.72.0) An NHL side\'s 3rd period by the clock: its last 10 minutes.', true);
V('sx-soccer-2h-late', 'sx', '🔍 (1.72.0) A soccer side\'s 2nd half by the clock: its last 15 minutes and added time.', true);
V('sx-team-against', 'sx', '🔍 A team (NBA) by what it allows ("Allowed" in its head\'s switch): what its opponents scored, game by game.', true);
V('sx-team-margin', 'sx', '🔍 A team\'s margin against a spread, its hit rates.', true);
V('sx-team-for', 'sx', '🔍 An NHL side\'s own numbers (the For lens).', true);
V('sx-soccer-team', 'sx', '🔍 A soccer side through the Game lens: both teams to score, game by game.', true);
V('sx-team-win', 'sx', '🔍 The Game lens: a side\'s wins (NBA), Yes / No, game by game.', true); // (1.71.3)
// (1.71.3) the other sports, in a session of their own: a football game read (its receiver and kicker), and three who play alone from the recent lookups
V('sx-both', 'sxb', '🔍 (1.84.35) A player with 14 games this season: the page counts last season\'s too by itself, and says how many of each beside "Season"; three meetings last season, one of them he was out for: the two he played count.', true);
V('sx-both-early', 'sxb', '🔍 (1.84.35) The same page while last season\'s list is still on its way: this season\'s bars, every tile in its place.', true);
V('sx-both-h2h', 'sxb', '🔍 (1.84.35) The H2H tile tapped: the meetings played.', true);
V('sx-closest', 'sxcz', '🔍 (feedback batch) (Dec 28 2026) H2H tapped for a player who never met tonight\'s side: the games against the teams that play almost the same way, and the numbers that say so.', true);
V('sx-closest-tile', 'sxcz', '🔍 (Dec 28 2026) …before the tap: the H2H tile holds them itself.', true);
V('sx-closest-few', 'sxcz', '🔍 (Dec 28 2026) Two or three real meetings: H2H and, beside it, the similar teams\' own tile, open.', true);
V('sx-closest-few-h2h', 'sxcz', '🔍 (Dec 28 2026) …and the real H2H open, theirs beside it.', true);
V('sx-closest-down', 'sxcz', '🔍 (feedback batch) …further down the page: when it came in, game by game, the supporting numbers.', true);
V('sx-closest-side', 'sxcz', '🔍 (feedback batch) …and for a side.', true);
V('sx-both-few', 'sxb', '🔍 (1.84.35) Four games into a season: L5 and L10 filled from last season.', true);
V('sx-old-in', 'sxold', '🔍 (1.84.46) H2H tapped: a player who is what he was two seasons back — the meetings of three seasons.');
V('sx-old-out', 'sxold', '🔍 (1.84.46) The same tile of a player who had a third of the points then: that season isn\'t counted, and "What these mean" says why.');
V('sx-old-season', 'sxold', '🔍 (1.84.46) Fourteen games this season and a last season of a third of the points: the page stays on this season.', true);
V('sx-nfl-wr', 'sxs', '🔍 A receiver opened from his receiving-yards card (NFL): his own position\'s stats, the touchdown among the first.', true);
V('sx-nfl-4q-late', 'sxs', '🔍 (1.72.0) An NFL side\'s 4th quarter by the clock: its last 7:30, and the games without Real\'s score at that moment.', true);
V('sx-nfl-k', 'sxs', '🔍 A kicker (NFL): field goals, extra points, kicking points, his longest.', true);
V('sx-golf', 'sxs', '🔍 A golfer\'s finishing places against a line, two missed cuts among them (worse than any place), the tournaments\' short names.', true);
V('sx-ufc', 'sxs', '🔍 A fighter\'s rounds by the fight\'s clock, his whole career, dates with the year.', true);
V('sx-tennis', 'sxs', '🔍 A tennis player\'s total games a match.', true);
// (1.75.0) the Stats page beside the chart: a session of its own, one player or side after another from the recent lookups
V('sx-stats-player', 'sxp', '🔍 (1.75.0) The Stats page of an NBA player: his season\'s numbers with their place in the league, the last 5 and 10, the last meetings.', true);
V('sx-stats-player-open', 'sxp', '🔍 (1.75.0) The same further down: what a tap brings (his share of his side\'s, how he scores) shown, a game opened under its row.', true);
V('sx-stats-player-vs', 'sxp', '🔍 (1.75.0) The same with a filter on: his games against one side only, out of how many.', true);
V('sx-stats-team', 'sxp', '🔍 (1.75.0) The Stats page of an NBA side: its record, home and away, what it scores and lets in.', true);
V('sx-stats-nhl-team', 'sxp', '🔍 (1.75.0) An NHL side\'s, its overtimes and shoot-outs among the first numbers.', true);
V('sx-stats-goalie', 'sxp', '🔍 (1.75.0) A goalie\'s.', true);
V('sx-stats-qb', 'sxp', '🔍 (1.75.0) A quarterback\'s.', true);
V('sx-stats-nfl-team', 'sxp', '🔍 (1.75.0) An NFL side\'s.', true);
V('sx-stats-soccer', 'sxp', '🔍 (1.75.0) A forward\'s (soccer).', true);
V('sx-stats-soccer-team', 'sxp', '🔍 (1.75.0) A soccer side\'s.', true);
V('sx-stats-mlb', 'sxp', '🔍 (1.75.0) A batter\'s (MLB).', true);
V('sx-stats-mlb-team', 'sxp', '🔍 (1.75.0) An MLB side\'s.', true);
V('sx-stats-pitcher', 'sxp', '🔍 (1.75.0) A pitcher\'s (MLB).', true);
V('sx-stats-college', 'sxp', '🔍 (1.75.0) A men\'s college player\'s.', true);
V('sx-stats-wnba', 'sxp', '🔍 (1.75.0) A WNBA player\'s.', true);
V('sx-stats-mls-team', 'sxp', '🔍 (1.75.0) An MLS side\'s: the league and a cup.', true);
V('sx-stats-tennis', 'sxp', '🔍 (1.75.0) A tennis player\'s.', true);
V('sx-stats-golf', 'sxp', '🔍 (1.75.0) A golfer\'s, his last tournaments under the numbers.', true);
V('sx-stats-ufc', 'sxp', '🔍 (1.75.0) A fighter\'s, his whole career.', true);
// (1.77.0) the stat explorer's Pictures page: every sport's, from made-up plays with a place of their own (fixtures.js, deepWhere)
V('sx-pics-player', 'sxq', '🔍 (1.77.0) The Pictures page of an NBA player, the third beside the chart and the stats: when he scores, a bar a quarter with its count.', true);
V('sx-pics-player-both', 'sxq', '🔍 (1.77.0) The same over both seasons: marks enough for a bar every four minutes.', true);
V('sx-pics-player-tap', 'sxq', '🔍 (1.77.0) The same further down: his fingerprint, a row a game, the third row tapped — what that game was, in its place, and its line.', true);
V('sx-pics-player-map', 'sxq', '🔍 (1.77.0) The same at its end: where his baskets come from, the threes alone by a chip.', true);
V('sx-pics-team', 'sxq', '🔍 (1.77.0) An NBA side\'s: its newest games as candles, a lost lead tapped.', true);
V('sx-pics-team-few', 'sxq', '🔍 (1.77.0) The same against one opponent: the whole run stays, those games lit.', true);
V('sx-pics-hover', 'sxq', '🔍 (1.78.0) A candle under the mouse: the card\'s own line says that game.', false);
V('sx-pics-rival', 'sxq', '🔍 (1.77.0) The same side\'s Rivalry book with its next opponent, a season more by a tap.', true);
V('sx-pics-college', 'sxq', '🔍 (1.77.0) A men\'s college player\'s, two halves.', true);
V('sx-pics-wnba', 'sxq', '🔍 (1.77.0) A WNBA player\'s.', true);
V('sx-pics-nhl', 'sxq', '🔍 (1.77.0) A skater\'s: the rink, turned so he always shoots at the net on top.', true);
V('sx-pics-nhl-team', 'sxq', '🔍 (1.77.0) An NHL side\'s candles, in goals.', true);
V('sx-pics-wr', 'sxq', '🔍 (1.77.0) A receiver\'s (NFL): every catch as an arrow on the field.', true);
V('sx-pics-rb', 'sxq', '🔍 (1.77.0) A runner\'s (NFL).', true);
V('sx-pics-qb', 'sxq', '🔍 (1.77.0) A quarterback\'s (NFL): his passing a row a game, then his own runs — Real lists a pass under the man who caught it.', true);
V('sx-pics-nfl-team', 'sxq', '🔍 (1.77.0) An NFL side\'s candles.', true);
V('sx-pics-soccer', 'sxq', '🔍 (1.77.0) A forward\'s (soccer): the goal mouth, a shot tapped, and the pitch under it.', true);
V('sx-pics-soccer-team', 'sxq', '🔍 (1.77.0) A soccer side\'s candles.', true);
V('sx-pics-mlb', 'sxq', '🔍 (1.77.0) A batter\'s (MLB): where his hits land.', true);
V('sx-pics-mlb-team', 'sxq', '🔍 (1.77.0) An MLB side\'s candles, in runs.', true);
V('sx-pics-pitcher', 'sxq', '🔍 (1.77.0) A pitcher\'s (MLB): a row a start, the bar ending where he left.', true);
V('sx-pics-goalie', 'sxq', '🔍 (1.77.0) A goalie\'s (NHL): a row a night, the goals at the end of the shots.', true);
V('sx-pics-keeper', 'sxq', '🔍 (1.77.0) A keeper\'s (soccer), the same.', true);
V('sx-pics-tennis', 'sxq', '🔍 (1.77.0) A tennis player\'s set ladder.', true);
V('sx-pics-tennis-serve', 'sxq', '🔍 (1.77.0) The same further down: his serve, a row a match.', true);
V('sx-pics-golf', 'sxq', '🔍 (1.77.0) A golfer\'s scorecard quilt.', true);
V('sx-pics-golf-rounds', 'sxq', '🔍 (1.77.0) The same further down: his rounds, R1 to R4.', true);
V('sx-pics-ufc', 'sxq', '🔍 (1.77.0) A fighter\'s fight clock.', true);
// (1.98.0) the race: a page of its own beside Chart · Stats · Pictures. Until its engine is there, on tools/preview/race.js' stand-in: made-up games in the contract's shapes
V('race-live', 'lap', '🔍 (1.98.0) The race of an NBA player\'s points, his game on: tonight in blue against his last games, his line, the way to it, the projection\'s finish; the answer in counts, "From here", "Games like tonight", "What\'s left".', true);
V('race-live-down', 'lap', '🔍 (1.98.0) The same further down: the cards under the picture.', true);
V('race-drag', 'lap', '🔍 (1.98.0) The same dragged back into the 2nd quarter: the moment\'s words, where he stood, every count as of then, and the way back to now.', true);
V('race-game', 'lap', '🔍 (1.98.0) The same with a past game\'s line tapped: that game named under the picture.', true);
V('race-under', 'lap', '🔍 (1.98.0) The same as an Under: counted the other way round and said as an Under.', true);
V('race-mins', 'lap', '🔍 (1.98.0) The same by his minutes on the floor.', true);
V('race-flag', 'lap', '🔍 (1.98.0) His assists: the projection and his own games on different sides of the line, said in amber.', true);
V('race-done', 'lap', '🔍 (1.98.0) His rebounds after the game: how it went against the others.', true);
V('race-no', 'lap', '🔍 (1.98.0) A number that can\'t be raced: the engine\'s sentence.', true);
V('race-team', 'lap', '🔍 (1.98.0) An NBA side\'s total.', true);
V('race-pre', 'lap', '🔍 (1.98.0) Before the game (a WNBA player): her usual path and what the line needs by half-time.', true);
V('race-few', 'lap', '🔍 (1.98.0) Three games (a men\'s college player): the lines drawn, no count said.', true);
V('race-nhl', 'lap', '🔍 (1.98.0) A skater\'s shots on goal, three periods.', true);
V('race-nfl', 'lap', '🔍 (1.98.0) A receiver\'s yards.', true);
V('race-mlb', 'lap', '🔍 (1.98.0) A baseball side\'s runs, inning by inning: steps in place of a clock.', true);
V('race-golf', 'lap', '🔍 (1.98.0) A golfer\'s score to par, hole by hole: it runs downward, less is ahead.', true);
V('race-tennis', 'lap', '🔍 (1.98.0) A tennis player\'s games, set by set.', true);
V('race-wait', 'lap', '🔍 (1.98.0) While the games are read: the frame stands.', true);
V('race-bad', 'lap', '🔍 (1.98.0) No answer, with Try again.', true);
V('race-real-live', 'lapr', '🔍 (1.98.0) The race on its own engine: an NBA player whose game is on, from the made-up season\'s own plays.', true);
V('race-real-down', 'lapr', '🔍 (1.98.0) The race on its own engine: the same further down.', true);
V('race-real-mins', 'lapr', '🔍 (1.98.0) The race on its own engine: the same by his minutes on the floor.', true);
V('race-real-reb', 'lapr', '🔍 (1.98.0) The race on its own engine: his rebounds.', true);
V('race-real-no', 'lapr', '🔍 (1.98.0) The race on its own engine: a number that can\'t be raced.', true);
V('race-real-team', 'lapr', '🔍 (1.98.0) The race on its own engine: the side\'s own points, its game on.', true);
V('race-real-nhl', 'lapr', '🔍 (1.98.0) The race on its own engine: a skater\'s shots on goal, his game on.', true);
V('race-real-nfl', 'lapr', '🔍 (1.98.0) The race on its own engine: a receiver\'s yards, his game on.', true);
V('race-real-soccer', 'lapr', '🔍 (1.98.0) The race on its own engine: a forward\'s shots, his match on.', true);
V('race-real-soccer-team', 'lapr', '🔍 (1.98.0) The race on its own engine: a soccer side\'s goals, its match on.', true);
V('race-real-few', 'lapr', '🔍 (1.98.0) The race on its own engine: a men\'s college player.', true);
V('race-real-mlb', 'lapr', '🔍 (1.98.0) The race on its own engine: a batter, inning by inning.', true);
V('race-real-pitcher', 'lapr', '🔍 (1.98.0) The race on its own engine: a pitcher, inning by inning.', true);
V('race-real-tennis', 'lapr', '🔍 (1.98.0) The race on its own engine: a tennis player, set by set.', true);
V('race-real-golf', 'lapr', '🔍 (1.98.0) The race on its own engine: a golfer, hole by hole.', true);
V('race-real-ufc', 'lapr', '🔍 (1.98.0) The race on its own engine: a fighter, round by round.', true);
// (1.77.0) a side's old lines, the star, what changed for a player, the clash: a session of its own
V('sx-lines-nba', 'sxm', '🔍 (1.77.0) An NBA side\'s totals, each game against its own line, one tapped: why it went over or under.', true);
V('sx-lines-nfl', 'sxm', '🔍 (1.77.0) An NFL side\'s margins, each game against its own spread, one tapped.', true);
V('sx-lines-nhl', 'sxm', '🔍 (1.77.0) An NHL side\'s totals, each game against its own line, one tapped: the goalie in it.', true);
V('sx-lines-soccer', 'sxm', '🔍 (1.77.0) A soccer side\'s totals, each match against its own line, one tapped.', true);
V('sx-lines-mlb', 'sxm', '🔍 (1.77.0) An MLB side\'s totals, each game against its own line.', true);
V('sx-when', 'sxa', '🔍 (1.78.0) "When it came in": each of an NBA player\'s last 20 games at the moment he passed the line, game by game, and the lines around it.', true);
V('sx-when-under', 'sxa', '🔍 (1.78.0) The same line\'s Under: when it was lost, and how close the ones that held were.', true);
V('sx-when-side', 'sxa', '🔍 (1.78.0) The same for a side: its margin against a spread, the moment it was past it for good.', true);
V('sx-when-nhl', 'sxa', '🔍 (1.78.0) The same for a skater\'s shots.', true);
V('sx-when-nfl', 'sxa', '🔍 (1.78.0) The same for a receiver\'s yards.', true);
V('sx-when-soccer', 'sxa', '🔍 (1.78.0) The same for a forward\'s shots.', true);
V('sx-when-mlb', 'sxa', '🔍 (1.78.0) The same for a batter, by innings.', true);
V('sx-when-tennis', 'sxa', '🔍 (1.78.0) The same for a tennis player\'s total games, by sets.', true);
V('sx-part-nba', 'sxa', '🔍 (1.78.0) An NBA player\'s 1st quarter in front of his whole game, a game tapped: its numbers in the quarter, the whole game\'s under them, the supporting stats of the quarter.', true);
V('sx-part-ot', 'sxa', '🔍 (1.78.0) Overtime over every game: the ones without one striped and in no count.', true);
V('sx-part-side', 'sxa', '🔍 (1.78.0) A side\'s 1st-quarter margin, the whole game\'s a diamond.', true);
V('sx-part-nhl', 'sxa', '🔍 (1.78.0) A skater\'s 1st period in front of his whole game.', true);
V('sx-part-nfl', 'sxa', '🔍 (1.78.0) A receiver\'s 1st half in front of his whole game.', true);
V('sx-part-soccer', 'sxa', '🔍 (1.78.0) A forward\'s 1st half in front of his whole match.', true);
V('sx-split-nba', 'sxsum', '🔍 (1.78.0) A game total as the sum it is: this side\'s points at the foot of each bar, the other\'s on top; a game tapped.', true);
V('sx-split-nhl', 'sxsum', '🔍 (1.78.0) The same for hockey goals, 20 games.', true);
V('sx-split-soccer', 'sxsum', '🔍 (1.78.0) The same for soccer goals.', true);
V('sx-split-part', 'sxsum', '🔍 (1.78.0) A 1st quarter\'s total split the same, the whole game behind.', true);
V('sx-split-reb', 'sxsum', '🔍 (1.78.0) A side\'s rebounds, defensive and offensive, over its tries, made and missed.', true);
V('sx-split-yds', 'sxsum', '🔍 (1.78.0) A side\'s yards: passing and rushing.', true);
V('sx-split-pts', 'sxsum', '🔍 (1.78.0) A scorer\'s points: twos, threes, free throws.', true);
V('sx-split-tb', 'sxsum', '🔍 (1.78.0) A batter\'s total bases by the hit they came off.', true);
V('sx-split-shots', 'sxsum', '🔍 (feedback batch, Dec 27 2026) A soccer side\'s shots in the 1st half, from the plays, each match held to its box.', true);
V('sx-split-sog1', 'sxsum', '🔍 (feedback batch) A hockey side\'s shots on goal in the 1st period.', true);
V('sx-split-first', 'sxsum', '🔍 (feedback batch) A soccer side, who scored first: yes or no a match.', true);
V('sx-split-tb5', 'sxsum', '🔍 (feedback batch) A batter\'s total bases in the first five innings.', true);
V('sx-split-tennis', 'sxsum', '🔍 (1.78.0) A match\'s total games: his and the other player\'s.', true);
V('sx-when-h2h', 'sxa', '🔍 (1.78.0) The same against one opponent: this season\'s games and last\'s, each named by its day.', true);
V('sx-part-h2h', 'sxa', '🔍 (1.78.0) A 1st quarter against one opponent, the whole games of two seasons behind it, one of last season\'s tapped.', true);
V('sx-hover', 'sxa', '🔍 (1.78.0) A bar under the mouse: the line over the chart says that game.', false);
V('sx-sup-pts', 'sxsup', '🔍 (feedback batch, Dec 27 2026) A forward\'s supporting stats beside his points: field goals, twos, threes and free throws, made and missed, with their share.', true);
V('sx-sup-reb-1q', 'sxsup', '🔍 (feedback batch, Dec 27 2026) Rebounds in the 1st quarter: that quarter\'s points, tries and blocks, minutes said to be known for the whole game only.', true);
V('sx-sup-pts-1q', 'sxsup', '🔍 (feedback batch, Dec 27 2026) Points in the 1st quarter, made and missed in it.', true);
V('sx-sup-reb-fga', 'sxsup', '🔍 (feedback batch, Dec 27 2026) The same quarter\'s field goals tried, their bars in made and missed.', true);
V('sx-sup-ast', 'sxsup', '🔍 (feedback batch, Dec 27 2026) Assists: whom they went to, one of them listed out.', true);
V('sx-sup-side', 'sxsup', '🔍 (feedback batch, Dec 27 2026) A side\'s points: its own makes and misses.', true);
V('sx-sup-nhl', 'sxsup', '🔍 (feedback batch, Dec 27 2026) A skater\'s shots on goal: scored and stopped.', true);
V('sx-sup-nfl', 'sxsup', '🔍 (feedback batch, Dec 27 2026) A passer: completed and not, and who the completions went to.', true);
V('sx-sup-soccer', 'sxsup', '🔍 (feedback batch, Dec 27 2026) A forward\'s shots in the 1st half: on target and off, his minutes of that half.', true);
V('sx-now-home', 'hm', '🔍 (1.84.6) A player opened from the main screen while their game is on: the bar of tonight so far, the game not open on Real.', true);
V('sx-now-stretch', 'sxnow', '🔍 (the stretch line) A player while his game is on: under the strip his own average in the stretch being played, under the chart\'s caption that and the next one, read by itself.', true);
V('sx-now-1q', 'sxnow', '🔍 (1.84.6) The same with the 1st quarter picked, in the 3rd: tonight\'s own 1st quarter at the right end.', true);
V('sx-now-4q', 'sxnow', '🔍 (1.84.6) …and the 4th, not begun: a dotted empty place with "to come" in it.', true);
V('sx-now-left', 'sxnow', '🔍 (feedback batch, Dec 27 2026) …and the 2nd half, on now: how much of it is left, under the period row.', true);
V('sx-now-first15', 'sxnow', '🔍 (feedback batch, Dec 27 2026) A match in the 36th minute, 1-0 by a goal in the 23rd: the total goals of the 1st half\'s first 15 minutes, none.', true);
V('sx-now-corners', 'sxnow', '🔍 (feedback batch, Dec 27 2026) …and the side\'s corners, on track now.', true);
V('sx-now-h2h', 'sxnow', '🔍 (1.84.6) …and only the games against tonight\'s opponent: tonight\'s bar beside them.', true);
V('sx-now-total', 'sxnow', '🔍 (1.84.6) A side\'s game total while it plays, the game not open on Real.', true);
V('sx-now-saved', 'sxnow', '🔍 (Dec 27 2026) The page of a saved line while their game is on: Hold, Watch or Exit at the foot of its number, with the reason.', true);
V('sx-now-saved-side', 'sxnow', '🔍 (Dec 27 2026) …and a side\'s, its spread saved.', true);
V('sx-proj-pra', 'sxproj', '🔍 (1.84.17) Points, rebounds and assists while their game is on: one bar, solid for what is there now, outlined for what is still to come, both in their parts.', true);
V('sx-proj-pts', 'sxproj', '🔍 (1.84.17) Points in the whole game while it is on.', true);
V('sx-proj-over', 'sxproj', '🔍 (1.84.17) …with a line they have passed already.', true);
V('sx-proj-szn', 'sxproj', '🔍 (1.84.17) …over the whole season, its narrow bars.', true);
V('sx-proj-h2h', 'sxproj', '🔍 (1.84.17) …against tonight\'s opponent alone: a few wide bars.', true);
V('sx-proj-mar', 'sxproj', '🔍 (1.84.17) A side\'s margin: solid to where it stands, a short line at where it is heading.', true);
V('sx-proj-pra20', 'sxproj', '🔍 (1.84.17) The same over twenty games.', true);
V('sx-proj-tap', 'sxproj', '🔍 (1.84.17) …with tonight\'s bar tapped: both numbers with their parts.', true);
V('sx-proj-1q', 'sxproj', '🔍 (1.84.11) Points in the 1st quarter while it is played.', true);
V('sx-proj-4q', 'sxproj', '🔍 (1.84.17) …and in the 4th, still to come: outlined alone.', true);
V('sx-proj-total', 'sxproj', '🔍 (1.84.11) A side\'s game total: both sides so far, and where it is on track to end.', true);
V('sx-proj-pre', 'sxproj', '🔍 (1.84.17) Before the start: outlined alone, in its parts.', true);
V('sx-proj-pass', 'sxproj', '🔍 (1.84.11) A passer\'s yards in the 1st quarter while it is played.', true);
V('sx-proj-passfull', 'sxproj', '🔍 (1.84.17) …and in the whole game.', true);
V('sx-in-h2h', 'sxin', '🔍 (1.89.0) A line passed already tonight, against tonight\'s opponent: tonight counts in H2H too, and stands on the clock.', true);
V('sx-in-open', 'sxin', '🔍 (1.89.0) …a line not passed yet: tonight is in no tile, and a dashed line says where it is projected to pass it.', true);
V('sx-in-under', 'sxin', '🔍 (1.89.0) …the Under of a line passed already: lost, and when.', true);
V('sx-in-1q', 'sxin', '🔍 (1.89.0) …a quarter that is over: it counts like any other game.', true);
V('sx-in-szn', 'sxin', '🔍 (1.89.0) …and the season\'s narrow bars.', true);
V('sx-in-mar', 'sxin', '🔍 (1.89.0) A side\'s spread while it plays: counted as it stands.', true);
V('sx-in-win', 'sxin', '🔍 (1.89.0) …and its Win.', true);
V('sx-in-total', 'sxin', '🔍 (1.89.0) …and its own points, past a low line.', true);
V('sx-in-reb', 'sxin', '🔍 (1.89.0) …and its rebounds, with the supporting stats of its boxes.', true);
V('sx-in-shots', 'sxin', '🔍 (1.89.0) A hockey player\'s shots while the game is on.', true);
V('sx-in-goalie', 'sxin', '🔍 (1.89.0) …a goalie\'s saves: the save percentage in its colour.', true);
V('sx-in-goals', 'sxin', '🔍 (1.89.0) …and a hockey side\'s goals.', true);
V('sx-in-pass', 'sxin', '🔍 (1.89.0) A passer\'s yards while it is played: completions in their colour.', true);
V('sx-in-catch', 'sxin', '🔍 (1.89.0) …and a receiver\'s catches.', true);
V('sx-in-soccer', 'sxin', '🔍 (1.89.0) A soccer player\'s shots while the match is on.', true);
V('sx-in-goal', 'sxin', '🔍 (1.89.0) …and a side\'s goals.', true);
V('sx-in-pre', 'sxin', '🔍 (1.89.0) Before the start: where the number is projected to pass its line.', true);
V('sx-in-side', 'sxin', '🔍 (1.89.0) A side\'s margin opened first thing: its supporting stats are there.', true);
V('sx-in-rows', 'sxin', '🔍 (1.89.0) Game by game and the lines around it open, tonight passed 12.5: its row on top, its own moment.', true);
V('sx-in-rows-open', 'sxin', '🔍 (1.89.0) …and 30.5 not passed yet: tonight\'s row ends at now, a dash where it is projected.', true);
V('sx-saved', 'sxm', '🔍 (1.77.0) The first page with pages saved by the star: tonight\'s first.', true);
V('sx-saved-page', 'sxm', '🔍 (1.77.0) A saved page opened again: the star says Saved.', true);
V('sx-saved-pics', 'sxm', '🔍 (1.77.0) A saved Pictures page opened again, its chip with it: the head of that page, star and all.', true);
V('sx-role-nba', 'sxm', '🔍 (1.77.0) An NBA player who became a starter: the mark under that game\'s bar, tapped.', true);
V('sx-role-nhl', 'sxm', '🔍 (1.77.0) A skater put on the power play: the line under his chart.', true);
V('sx-role-soccer', 'sxm', '🔍 (1.77.0) A midfielder who came into the eleven.', true);
V('sx-role-mlb', 'sxm', '🔍 (1.77.0) A batter moved up the order, his season on the chart.', true);
V('sx-role-nfl', 'sxm', '🔍 (1.77.0) A tight end back after three games missed.', true);
V('sx-role-tennis', 'sxm', '🔍 (1.77.0) A tennis player\'s changes of surface.', true);
V('sx-when-change', 'scg', '(1.91.0) 🔍 "When it came in" with two games a scorer changed, in yellow: one taken back in play (Real\'s own plays), one after the final.', true);
V('sx-when-change-under', 'scg', '(1.91.0) 🔍 The same for the Under: the two it won.', true);
V('sx-when-change-bar', 'scg', '(1.91.0) 🔍 One of them tapped, and the short answer under the headline.', true);
V('sx-clash-nba', 'sxm', '🔍 (1.77.0) The clash on an NBA side\'s page: where the next game\'s two sides meet at the ends of Real\'s season ranks.', true);
V('sx-clash-nhl', 'sxm', '🔍 (1.77.0) The same for an NHL side: a power play and a penalty kill.', true);
V('sx-clash-nfl', 'sxm', '🔍 (1.77.0) The same for an NFL side.', true);
V('sx-clash-soccer', 'sxm', '🔍 (1.77.0) The same for a soccer side.', true);
V('sx-clash-college', 'sxm', '🔍 (1.77.0) The same for a men\'s college side: Real ranks over three hundred.', true);
V('sx-clash-stats', 'sxm', '🔍 (1.77.0) The clash on a side\'s Stats page.', true);
// (1.81.0) the folded panel's button: in a stand-in for Real's side bar on a computer (harness.js, S.rail), round on a phone
V('find-empty', 'fnd', '(1.81.0) 🔍 with nothing typed: examples from this tab\'s names, tonight\'s games, the saved faces, the last looked at.', true);
V('find-typing', 'fnd', '(1.81.0) A name, a stat and an opponent typed: the chips, the first name as a card with its last ten, the other rows.', true);
V('find-team', 'fnd', '(1.81.0) A side, a side of the line and the line: the game\'s total.', true);
V('find-part', 'fnd', '(1.81.0) A typing slip, a line, a half and a venue at once; a word nothing fits underlined.', true);
V('find-none', 'fnd', '(1.84.14) Nobody by that name in any sport: "Not found".', true);
V('find-near', 'fnd', '(1.84.14) The same with a name close to it here: the closest names under it.', true);
V('find-real', 'fnd', '(1.84.14) A last name several sports have, typed with nothing tapped: one list, each with its sport.', true);
V('find-league', 'fnd', '(1.84.14) A sport and "players" typed: its sides, each a tap from its players, and its players.', true);
V('find-game', 'fnd', '(1.81.0) Two sides and a line: tonight\'s total, their meetings under it.', true);
V('find-left', 'fnd', '(1.81.0) Words that can\'t be had: each named with why.', true);
V('find-wide', 'fnd', '(1.81.0) The same search on a panel 780 px wide: the chart of the row under the pointer at the right.', false);
V('sx-game-players', 'sx', '🔍 (1.90.0) Who plays, from the two sides\' added up: everybody of the game, A to Z.', true);
V('who-cards', 'who', '1.96.0: whether each player is playing, on the prop cards: on the floor, on the bench, and one the chat says has left, not confirmed.', true);
V('who-table', 'who', '1.96.0: …the Projections tab\'s players, one of them borne out as gone.', true);
V('who-page', 'who', '1.96.0: …the head of a player\'s page, in place of "live now".', true);
V('who-sheet', 'who', '1.96.0: …and the sheet of who plays.', true);
V('who-soccer', 'who', '1.96.0: a soccer match\'s prop cards: on the pitch, subbed off, on the bench.', true);
V('sx-players-live', 'sx', '🔍 (1.90.0) Who plays, from a player\'s page while the game is on: their own side, by Real\'s rating so far.', true);
V('sched-played', 'sch', '(1.81.0) The schedule over a player\'s page: every game played against the line in hand, what rest and home did to it, tonight\'s game on top.', true);
V('sched-coming', 'sch', '(1.81.0) A side\'s schedule, what is to come: each opponent with what the earlier meetings came to.', true);
V('sched-err', 'sch', '(1.81.0) The schedule where Real didn\'t give the side\'s list: Played.', true);
V('sched-err-coming', 'sch', '(1.81.0) The same on Coming: no number on the tab, the one game known.', true);
V('sched-years', 'sch', '(1.81.0) A list over two years, last season\'s games under this one\'s: each month with its year.', true);
V('sched-head', 'sch', '(1.81.0) A side\'s head with the calendar and the star beside the name and the switch under them, three wide keys.', true);
V('sched-wide', 'sch', '(1.81.0) The schedule on a panel 780 px wide: the button with its word, the sheet at the right.', false);
// 1.84.55: the time of the season in words: made-up games dated at such a time (fixtures.js's tg)
V('season-player', 'tgs', '1.84.55 🔍 An NBA starter before the last game of a season: the chip, and what to look for, with his own last season\'s end beside it.', true);
V('season-lit', 'tgs', '1.84.55 🔍 The chip tapped: the games of that time lit, last season\'s put beside this one\'s.', true);
V('season-side', 'tgs', '1.84.55 🔍 An NFL side in week 17.', true);
V('season-qb', 'tgs', '1.84.55 🔍 Its quarterback.', true);
V('season-game', 'tgs', '1.84.55 The same game\'s own page, no reading of it yet.', true);
V('season-read', 'tgs', '1.84.55 The same game\'s page with its reading.', true);
V('season-home', 'tgs', '1.84.55 The main screen on such a day: a line under the sports, the times they are in.', true);
V('season-foot', 'tgs', '1.84.55 …its foot: the sports without games now, and when each is back.', true);
V('season-one', 'tgs', '1.84.55 …one game of it picked.', true);
V('icon-idle', 'icn', '(1.81.0) The panel folded, nothing to say: on a computer one more item in Real\'s side bar, on a phone a round button.', true);
V('icon-reading', 'icn', '(1.81.0) The same while a reading is made: a ring filled by its step.', true);
V('icon-ready', 'icn', '(1.81.0) A reading is in: a blue dot until the panel is opened.', true);
V('icon-open', 'icn', '(1.81.0) The panel open: the button in Real\'s main colour.', false);
V('icon-live', 'icn', '(1.81.0) The game in play: a green dot; under the mouse the score and the top line, on a phone the top line\'s chance now.', true);
V('icon-alert', 'icn', '(1.81.0) An alert while folded: an amber dot and its words under the mouse, on a phone a count.', true);
V('icon-light', 'icn', '(1.81.0) The same in Real\'s light theme: every colour read from Real\'s page.', false);
V('icon-noroom', 'icn', '(1.81.0) A window too low for one more item: the folded head on the page, as before.', false);
// (1.81.0) the main screen (Tonight), on the made-up evening (evening.js): opened by the folded button on a page of Real's with no game
V('home-tonight', 'hm', '(1.81.0) The main screen an hour before the first game: the day, the sports, the next games, what is different tonight, his saved lines, the lines.', true);
V('home-lines', 'hm', '(1.81.0) The same, further down: the lines game by game, those on a long run folded to a count.', true);
V('home-quick', 'hm', '(1.84.2; a short strict list since 1.84.28) Quick starts: the three who pass every gate, each with why.', true);
V('home-quick-none', 'hm', '(1.84.28) A night on which nobody passes: one quiet line.', true);
V('home-quick-gone', 'hm', '(1.84.28) The same night a quarter of an hour on: one of the three was listed questionable, and is off the list.', true);
V('home-quick-live', 'hm', '(1.84.2) The same in play: what each has, whether the usual start was reached and what that was worth on finished games.', true);
V('home-quick-wide', 'hm', '(1.84.2) The same at 780 px.', false);
V('home-combo', 'hm', '(1.81.0) The same, further down: today\'s combo by plain counting, who is out, the teams.', true);
V('home-live', 'hm', '(1.81.0) Games on: the scores, his saved lines in play with what each has and needs, the lines in play.', true);
V('home-live-lines', 'hm', '(1.96.0) Games on, further down: beside each game\'s clock how old its players\' numbers are.', true);
V('home-filter', 'hm', '(1.81.0) The filter open: who, the order, the stat; it shuts at a pick (1.93.0).', true);
V('home-game', 'hm', '(1.81.0) One game picked: its two sides and all their lines.', true);
V('home-pair', 'hm', '(feedback batch, Dec 27 2026) The picked game\'s header tapped: its first side\'s page, the meetings with the other one picked.', true);
V('home-why', 'hm', '(1.84.8) A game with a starter doubtful: under a name, why the projection stands well off the average, where it does.', true);
V('home-why-rows', 'hm', '(1.84.8) The same, further down.', true);
V('sx-why', 'hm', '(1.84.8) One of those lines opened: the projection\'s strip with its reason.', true);
V('home-tomorrow', 'hm', '(1.83.4) Tomorrow, opened by its chip: its games, its lines, what is known of who is out.');
V('home-ours', 'hm', '(1.83.4) The day after tomorrow: Real has no numbers yet, so every line is the panel\'s own, said so.');
V('home-soon', 'hm', '(1.83.4) Nine minutes before the first game: its tile counts by the second; the strip moved on to tomorrow\'s games.');
V('home-quiet', 'hm', '(1.81.0) A day with no game: his saved lines\' next games, last night, when the next games are.', true);
V('home-search', 'hm', '(1.83.6) The field tapped: the search\'s first page — theirs, Popular, Controversial, Big nights.', true);
V('search-roles', 'hm', '(1.83.6) …further down: a bigger role lately, out and back, Real\'s ladders, the teams of today.', true);
V('search-list', 'hm', '(1.83.6) …one section\'s whole list.', true);
V('search-nhl', 'hm', '(1.83.6) …one sport alone.', true);
V('search-narrow', 'hm', '(1.83.6) …on a computer in the narrow panel.', false);
V('home-behind', 'hm', '(1.81.0) A line on a long run opened: the chart\'s page says it is one, and what was behind it.', true);
V('more-home', 'hm', '(1.85.0; 1.87.0) Soccer Real doesn\'t have, among the games of the night (wide on a desktop).');
V('more-pick', 'hm', '(1.87.0) One of them picked: its two sides and all their lines, as any game.');
V('more-match', 'hm', '(1.85.0) A match on now: the head, the three cells, the open tile, what happened and the stats.');
V('more-form', 'hm', '(1.85.0) The same match, its Form tab.');
V('more-side', 'hm', '(1.85.0) One of its sides, opened from the match: the Stats page\'s own chart, on its corners, with the match that is on.');
V('more-side-stats', 'hm', '(1.85.0) The same side\'s Stats page.');
V('more-player', 'hm', '(1.85.0) A player of the line-ups: his chart, on his shots.');
V('more-before', 'hm', '(1.85.0) A match two hours before kick-off.');
V('more-final', 'hm', '(1.85.0) A match that is over, in a league with no table and no stats.');
V('home-wide', 'hm', '(1.81.0) The main screen at 780 px, in two columns.', false);
V('home-began', 'hm', '(1.81.0) Two games began while it stood open: nothing moved; a line in the head, "2 games on · show", is his to tap.', true);
V('home-told', 'hm', '(1.81.0) What was told while the panel was folded, a line each at its top: a reading that is in, an alert; × puts one away.', true);
V('home-stat', 'hm', '(1.90.0) Under Next up a stat\'s quick view: rebounds tapped, who is up for the most of them tonight.', true);
V('home-stat-team', 'hm', '(1.90.0) The same for the sides\' own points.', true);
V('home-stat-game', 'hm', '(1.90.0) One game picked, the stat names over its lines: assists.', true);
V('home-stat-live', 'hm', '(1.90.0) The quick view with games on: points, what each has and where each is heading.', true);
V('team-combo', 'hm', '(1.90.0) A side\'s page opened from its game, scrolled to its projected combo.', true);
V('team-combo-live', 'hm', '(1.90.0; 1.94.1) The same with the game on: the set of now, by where each number is heading, and under it the one from before the start as a record.', true);
V('home-combo-live', 'hm', '(1.94.1) Today\'s combo once its first game has begun: a record, each leg with where it is heading, in yellow the wrong way.', true);
V('home-next-all', 'hm', '(1.90.0) Next up opened in its place by its +N.', true);
V('home-results', 'hm', '(1.81.0) The night over: the final tiles, his saved lines with what each came to and the side it fell.', true);
V('home-results-combo', 'hm', '(1.81.0) The same, further down: the combo\'s legs with their numbers.', true);
V('home-last', 'hm', '(1.81.0) The next morning: Last night, each saved line and each leg of the combo with its number and side.', true);
// (1.83.6) the kept pages: the box that asks which side, and the Saved list
V('save-ask', 'svb', '(1.83.6) A player\'s page, "Save" tapped: the box asks Over or Under at the line on the page.', true);
V('save-kept', 'svb', '(1.83.6) A side picked: the mark filled with the side under it, and "Saved ✓ · Saved list ›" for a moment.', true);
V('save-again', 'svb', '(1.83.6) The mark tapped again with another line on the page: the side kept, the other one, "Move it to", Remove.', true);
V('save-spread', 'svb', '(1.83.6) The box on a side\'s spread: the two sides, each with its own number.', true);
V('save-three', 'svb', '(1.83.6) The box on a soccer win: three ways.', true);
V('saved', 'svl', '(1.83.6) The Saved list with games on: on now, tonight, came out tonight, later, one with no game listed.', true);
V('saved-race', 'svl', '(1.98.0) The Saved list with five lines on a game that is on: each with its small race and its words, beside Hold / Watch / Exit.', true);
V('saved-edit', 'svl', '(1.83.6) The same with "Edit" tapped: a cross a row.', true);
V('saved-none', 'svl', '(1.83.6) The Saved list with nothing kept.', true);
V('saved-history', 'svl', '(Dec 27 2026) The Saved list with its History open: won, lost, push, did not play, and the count on top.', true);
V('edge-settings', 'edg', '(1.81.0) ⚙: the ★ lines sent to the owner\'s own server for alerts on their phone — the switch, what is sent, where it stands.', true);
// 1.97.0: the lines of his apps, through his Edge (the server and the apps stood in for: board.js; every price made up)
V('lines-page', 'lin', '(1.97.0) A player\'s page with the strip under the projection: one row an app, the other lines of theirs in a row that scrolls, and how one of them moved.', true);
V('lines-page-alt', 'lin', '(1.97.0) The same with one of those other lines tapped: the page and its chart on it.', true);
V('lines-page-1q', 'lin', '(1.97.0) His 1st quarter.', true);
V('lines-page-none', 'lin', '(1.97.0) A number no app has a line of.', true);
V('lines-side', 'lin', '(1.97.0) A side\'s total.', true);
V('lines-page-one', 'lin', '(1.97.0) Kalshi alone (the other two have no key at the server), a line of its own that costs over 96 cents among them.', true);
V('lines-cards-pre', 'lin', '(1.97.0) The prop cards before the start, each with what an app has at its foot.', true);
V('lines-tiles', 'lin', '(1.97.0) In play: the Spread tile and the cards with an app\'s line.', true);
V('lines-cards', 'lin', '(1.97.0) In play: the prop cards.', true);
V('lines-race', 'lin', '(1.98.0) The race in play: the strip stands under the number as on the chart, and nowhere else on the page.', true);
V('lines-page-live', 'lin', '(1.97.0) A player\'s page in play, Bovada\'s line taken off for now and Chalkboard not read for a while.', true);
V('lines-settings', 'lin', '(1.97.0) ⚙: the switch, which apps, and how they stand.', true);
V('lines-home', 'lin', '(1.97.0) The main screen\'s rows with a line of an app under each.', true);
V('lines-home-live', 'lin', '(1.97.0) The same in play.', true);
V('lines-saved', 'lin', '(1.97.0) The Saved list with where the apps stand now.', true);
V('edge-stars', 'edg', '(1.81.0) "Your bets on this game" with a line that server can\'t count, and how many are on the phone.', true);

if (opt('list') && opt('json')) { require('fs').writeFileSync(1, JSON.stringify(VIEWS) + '\n'); process.exit(0); } // (1.91.0: written whole before the end: past 64 KB a pipe had only the first part of it)
if (opt('list')) { for (const v of VIEWS) console.log(`${v.name.padEnd(22)} ${v.phone ? 'desktop + phone' : 'desktop        '}  ${v.desc}`); process.exit(0); }
if (ONLY) { const bad = [...ONLY].filter(n => !VIEWS.some(v => v.name === n)); if (bad.length) { console.error(`unknown view(s): ${bad.join(', ')} — node tools/preview/build.js --list`); process.exit(2); } }
const wanted = (name, device) => { const v = VIEWS.find(x => x.name === name); return !!v && (!ONLY || ONLY.has(name)) && (device === 'desktop' || v.phone); };
const scenWanted = (scen, device) => VIEWS.some(v => v.scen === scen && wanted(v.name, device));

/* ---------- capturing a view ---------- */
const manifest = [], audits = [];
const fileName = (name, device, ext) => (ext === 'png' ? `${name}@${device}.png` : device === 'phone' ? `${name}@phone.html` : `${name}.html`);
/** The panel's markup and its stylesheet, as drawn right now (the shadow root opened by harness.js). */
const serialize = page => page.evaluate(() => {
  const host = document.getElementById('real-predictor'), r = host && host.shadowRoot; if (!r) return null;
  const css = [...r.querySelectorAll('style')].map(s => s.textContent).join('\n');
  // (a field's typed value and a box's ticks live in properties, not attributes: written onto the copy so the snapshot shows them)
  const clone = [...r.childNodes].filter(n => n.nodeName !== 'STYLE').map(n => n.cloneNode(true)), live = [...r.childNodes].filter(n => n.nodeName !== 'STYLE');
  clone.forEach((c, i) => { const a = c.querySelectorAll ? [...c.querySelectorAll('input, select, textarea')] : [], b = live[i].querySelectorAll ? [...live[i].querySelectorAll('input, select, textarea')] : [];
    a.forEach((el, j) => { const s = b[j]; if (!s) return; if (s.type === 'checkbox' || s.type === 'radio') { if (s.checked) el.setAttribute('checked', ''); else el.removeAttribute('checked'); }
      else if (s.tagName === 'SELECT') [...el.options].forEach((o, k) => { if (s.options[k] && s.options[k].selected) o.setAttribute('selected', ''); else o.removeAttribute('selected'); });
      else if (s.tagName === 'TEXTAREA') el.textContent = s.value; else if (s.type !== 'password') el.setAttribute('value', s.value); }); });
  const html = clone.map(n => n.outerHTML || '').join('');
  const wrap = r.querySelector('.wrap');
  // (the second panel, ⧉, is its own host with the same stylesheet: written beside the first when it is open)
  const h2 = document.getElementById('real-predictor-2'), r2 = h2 && h2.shadowRoot, html2 = r2 ? [...r2.childNodes].filter(n => n.nodeName !== 'STYLE').map(n => n.outerHTML || '').join('') : '';
  // (1.81.0: the panel's button in the side bar — its own host too: the bar as drawn, the button's own markup and stylesheet in its place)
  const hb = document.getElementById('real-predictor-button'), rb = hb && hb.shadowRoot, bar = document.getElementById('bd-rail'); let rail = '', railCss = '';
  if (bar) { const c = bar.cloneNode(true), k = c.querySelector('#real-predictor-button'); if (k && rb) { k.innerHTML = [...rb.childNodes].filter(n => n.nodeName !== 'STYLE').map(n => n.outerHTML || '').join(''); railCss = [...rb.querySelectorAll('style')].map(s => s.textContent).join('\n'); } rail = `<style>html,body{background:${getComputedStyle(document.body).backgroundColor}!important}#bd-rail{position:absolute!important;left:${bar.getBoundingClientRect().left}px;top:0;height:${bar.getBoundingClientRect().height}px}</style>${c.outerHTML}`; }
  return { css, html, html2, rail, railCss, wrapClass: wrap ? wrap.className : '', text: (wrap ? wrap.innerText : '').replace(/\s+/g, ' ').trim() };
});
function standalone(view, device, ser, fx) {
  const css = ser.css.replace(/:host\b/g, '.rp-host'), pic = h => h.replace(new RegExp(FX.FACE_RE.source, 'g'), u => `data:image/svg+xml,${encodeURIComponent(FX.faceOf(u))}`); // (1.78.0: a snapshot asks nobody for a picture)
  return `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>Realora preview — ${H.esc(view.name)}${device === 'phone' ? ' (phone)' : ''}</title>
<!--
  Realora — panel preview: "${H.esc(view.name)}" (${device}). ${H.esc(view.desc)}
  A SNAPSHOT, built by tools/preview/build.js: the panel's own markup serialized from its shadow root at that moment, with the script's
  CSS constant exactly as the page had it. Made-up games and a stand-in Claude; no JavaScript here — clocks don't tick, nothing reacts to a
  hover or a tap, and a list scrolled in the live page shows from its top here.
  Outside a shadow root ":host" matches nothing, so it was rewritten mechanically to ".rp-host" — the wrapper below that stands for the
  panel's host element. Nothing else in the stylesheet was changed. The backdrop (#bd-…) is a neutral stand-in for Real's page.
  DO NOT EDIT THIS FILE: the source of truth is real-predictor.user.js (its CSS constant and …Html functions). Change the script, then run
  node tools/preview/build.js again.
-->
<style>${H.BACKDROP_CSS}</style>
<style>/* real-predictor.user.js — the CSS constant (:host → .rp-host) */
${css}</style>${ser.railCss ? `\n<style>/* the button's own stylesheet (:host → its element) */\n#real-predictor-button{${ser.railCss.replace(/:host\b/g, '&')}}</style>` : ''}
</head><body>${ser.rail || ''}
${H.backdropHtml(H.esc(fx ? fx.a.key : 'AWAY'), H.esc(fx ? fx.h.key : 'HOME'))}
<div class="rp-host" id="real-predictor">${pic(ser.html)}</div>${ser.html2 ? `\n<div class="rp-host" id="real-predictor-2">${pic(ser.html2)}</div>` : ''}
</body></html>
`;
}
/** Scrolls the panel's list so the first element whose own text matches `re` is at its top (the screenshot then shows it). */
const scrollTo = (page, re) => H.inRoot(page, (r, src) => { const rx = new RegExp(src); const els = [...r.querySelectorAll('.body *')].filter(e => e.children.length < 6 && rx.test(e.textContent || ''));
  const e = els.sort((a, b) => (a.textContent || '').length - (b.textContent || '').length)[0]; if (!e) return false; e.scrollIntoView({ block: 'start' }); return true; }, re.source);
const settle = async (page, ms = 900) => { await H.sleep(ms); await page.evaluate(() => new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)))); };

async function capture(S, name, o = {}) {
  const device = S.device; if (!wanted(name, device)) return;
  const view = VIEWS.find(v => v.name === name), page = S.page;
  await settle(page, o.wait || 900);
  if (o.scroll) { const ok = await scrollTo(page, o.scroll); if (!ok) console.log(`   (${name}: "${o.scroll.source}" not found to scroll to)`); await settle(page, 300); }
  const ser = await serialize(page);
  if (!ser) { console.log(`   ✗ ${name} (${device}): the panel was not on the page`); manifest.push({ name, device, missing: true }); return; }
  const png = fileName(name, device, 'png'), html = fileName(name, device, 'html');
  await page.screenshot({ path: path.join(OUT, png) });
  { const h = standalone(view, device, ser, S.screen); fs.writeFileSync(path.join(OUT, html), S.evening ? S.evening.pics(h, p => `data:image/svg+xml,${encodeURIComponent(p)}`) : h); }
  if (AUDIT) { // (the live page as drawn, right after its capture — measured, nothing changed)
    try { audits.push({ view: name, device, area: view.area, m: await page.evaluate(A.measure, { hostId: o.auditHost || 'real-predictor' }) }); }
    catch (e) { audits.push({ view: name, device, area: view.area, m: { missing: true, error: String(e.message).slice(0, 200) } }); }
  }
  if (TWICE) { let m = null; try { m = await page.evaluate(() => (window.__rpTwice ? window.__rpTwice() : { err: 'no hook' })); } catch (e) { m = { err: String(e.message).slice(0, 300) }; } twice.push({ view: name, device, m }); const L = m.err ? [m.err] : [...m.again.map(x => `drawn again: ${x}`), ...m.fresh.map(x => `with nothing remembered: ${x}`)]; if (L.length) console.log(`   (${name}, ${device}) ${L.slice(0, 12).join('\n      ')}`); }
  manifest.push({ name, device, png, html, wrapClass: ser.wrapClass, textLen: ser.text.length, desc: view.desc });
  console.log(`   ✓ ${name} (${device}) — ${ser.text.length} characters of text`);
}

/* ---------- the scenarios ---------- */
const tab = (S, k) => H.click(S.page, `[data-tab="${k}"]`);
const BUSY = /\b(Reading|Asking|Picking|Checking|Gathering|Working)\b|update:|\.\.\.|…$/;
/** Waits until no reading is being made: no working line, the head not saying a step, and no Claude call for 3 s (90 s at most). */
const waitIdle = async (S, ms = 90000) => {
  let n = -1, since = Date.now();
  await H.until(async () => {
    if (S.claude.length !== n) { n = S.claude.length; since = Date.now(); }
    const busy = await H.inRoot(S.page, (r, src) => !!r.querySelector('.working') || new RegExp(src).test((r.querySelector('.head b')?.innerText || '').trim()), BUSY.source);
    if (busy) since = Date.now();
    return Date.now() - since > 3000;
  }, ms, 400);
};
/** On a phone a page with nothing to show keeps the panel folded to a button (phoneHome): a tap on its head opens it. */
const unfold = S => H.inRoot(S.page, r => { const w = r.querySelector('.wrap'); if (w && w.classList.contains('shut')) { r.querySelector('.head').click(); return true; } return false; });
// (1.70.10, the last look) --long-start: the games start the day after tomorrow at 11:51 PM — the head's longest start chip ("Tue 11:51 PM"),
// which the default start three hours on rarely is; the game views before the start then show it (the head must stay one line on a desktop)
const LONG_START = !!opt('long-start');
const nyAt = (days, h, m) => { const at = Date.now() + days * 864e5, p = new Intl.DateTimeFormat('en-US', { timeZone: 'America/New_York', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).formatToParts(new Date(at)), g = t => +p.find(x => x.type === t).value;
  const off = Date.UTC(g('year'), g('month') - 1, g('day'), g('hour'), g('minute')) - Math.floor(at / MIN) * MIN; return Date.UTC(g('year'), g('month') - 1, g('day'), h, m) - off; }; // (the page's clock is New York's — harness.js)
const T0 = LONG_START ? nyAt(2, 23, 51) : Math.round((Date.now() + 3 * HOUR) / MIN) * MIN;

/** (1.70.12 (s)) The stability layer as the script reaches it: the made-up game in play, its pre-game reading's own lines; a badge read every
 *  1.5 s here (SLD_READ) so the reads behind HOLDING are there at the capture. */
async function stabScenario(B, device) {
  const [a, h] = FX.TEAMS.nba, g = FX.makeGame({ sport: 'nba', id: 880101, away: a, home: h, T0 });
  const S = await H.session(B, { device, games: [g], store: { settings: SETTINGS, exSeen: { agree: Date.now() - 2 * 3600e3 } }, speed: [['const SLD_READ = 30000', 'const SLD_READ = 1500']] });
  try {
    S.latency = 300; await S.open(g, 0);
    await H.until(async () => !!S.store['pred:nba:880101'], 90000); await waitIdle(S); await H.sleep(1500);
    g.phase = 'live'; S.stall = true; // (a reading asked in play waits: the badge follows the pre-game reading's own lines)
    await S.open(g, T0 - Date.now() + 70 * MIN);
    await H.until(async () => /LIVE/.test(await H.text(S.page)), 30000); await H.sleep(4000);
    await tab(S, 'team'); await H.until(() => H.has(S.page, '.sldb[data-sldb$="|T"]:not(:empty)'), 30000);
    await capture(S, 'nba-live-settled', { wait: 800 });
  } finally { await S.close(); }
}
/** (1.81.0) The folded panel's button, state by state. The script's own alerts need a line lost or late news: one is handed to the button here by the one name let out (__icHear). */
async function icnScenario(B, device) {
  const [a, h] = FX.TEAMS.nba, g = FX.makeGame({ sport: 'nba', id: 880110, away: a, home: h, T0 }), desk = device === 'desktop';
  const S = await H.session(B, { device, games: [g], store: { settings: SETTINGS, exSeen: { agree: Date.now() - 2 * 3600e3 } }, speed: [['  function icSaid(title, text) {', '  window.__icHear = (...x) => icHear(...x);\n  function icSaid(title, text) {']] });
  const fold = async want => { const is = () => H.inRoot(S.page, r => getComputedStyle(r.querySelector('.body')).display !== 'none' && !r.querySelector('.wrap').classList.contains('icf')); if ((await is()) === want) return; await H.inRoot(S.page, r => { (r.querySelector('.nvrow:not(.off) .nvf') || r.querySelector('.head b') || r.querySelector('.head')).click(); return true; }); await H.sleep(500); }; // (want: open)
  const over = on => (desk ? S.page.mouse.move(...(on ? [168, 478] : [900, 500])) : Promise.resolve()), box = () => S.page.evaluate(() => { const e = document.getElementById('real-predictor-button'); const b = e && e.getBoundingClientRect(); return b ? [b.x, b.y, b.width, b.height] : null; });
  try {
    if (desk) S.rail = 'dark';
    S.stall = true; await S.open(g, 0); await H.until(() => H.inRoot(S.page, r => /Claude/.test((r.querySelector('.working') || {}).textContent || '')), 30000); await fold(false); if (desk) console.log(`   (the button's box: ${JSON.stringify(await box())})`);
    await H.sleep(1500); await capture(S, 'icon-reading'); S.latency = 300; await S.release(); await H.until(async () => !!S.store['pred:nba:880110'], 90000); await H.sleep(2500); await capture(S, 'icon-ready');
    await fold(true); await capture(S, 'icon-open'); await fold(false); await H.sleep(1200); await capture(S, 'icon-idle');
    if (desk && wanted('icon-noroom', device)) { const size = height => (S.page.setViewportSize || S.page.setViewport).call(S.page, { width: 1440, height }); /* (Playwright's name, or Puppeteer's) */ await size(520); await H.sleep(1500); await capture(S, 'icon-noroom'); await size(900); }
    g.phase = 'live'; S.stall = true;
    for (const [rail, live, alert] of desk ? [['dark', 'icon-live', 'icon-alert'], ['light', 'icon-light', '']] : [['', 'icon-live', 'icon-alert']]) {
      if (!wanted(live, device) && !(alert && wanted(alert, device))) continue; if (desk) S.rail = rail;
      await S.open(g, T0 - Date.now() + 70 * MIN); await H.until(async () => /\d/.test(await H.text(S.page)), 30000); await H.sleep(4000); await fold(false); await H.sleep(3500);
      const b = desk ? await box() : null; if (b) await S.page.mouse.move(b[0] + 20, b[1] + 22); await capture(S, live, { wait: 600 });
      if (alert) { await S.page.evaluate(() => { window.__icHear('wx|a', 'a line you watch fell under your bar', 'Isaac Jansen Total Points Over 24.5 — 57% now (your bar 60%)'); window.__icHear('ln|b', 'late news', 'LKP @ RIV: Dario Venn is now Out'); }); await capture(S, alert, { wait: 1200 }); }
      await over(false);
    }
  } finally { S.stall = false; await S.close(); }
}
/** (1.81.0) The search: an NBA game with a reading, six more tonight, a player and a side looked at, one of them saved. */
async function fndScenario(B, device) {
  const T = FX.TEAMS, M = FX.MORE.nba, nba = FX.makeGame({ sport: 'nba', id: 880421, away: T.nba[0], home: T.nba[1], T0, deep: true }), more = [0, 2, 4, 6, 8, 10].map((k, i) => FX.makeGame({ sport: 'nba', id: 880430 + i, away: M[k], home: M[k + 1], T0: T0 + (i + 1) * 30 * MIN })), nhl = FX.makeGame({ sport: 'nhl', id: 880422, away: T.nhl[0], home: T.nhl[1], T0, deep: true });
  const S = await H.session(B, { device, games: [nba, ...more, nhl], store: { settings: SETTINGS, exSeen: { agree: Date.now() - 2 * 3600e3 } } });
  const sxText = () => H.inRoot(S.page, r => (r.querySelector('[data-view="sx"]') || {}).innerText || ''), steady = async (ms = 45000) => { let last = null, since = Date.now(); await H.until(async () => { const t = await sxText(); if (t !== last) { last = t; since = Date.now(); } return !!t && Date.now() - since > 2500; }, ms, 400); };
  const type = async s => { await H.inRoot(S.page, (r, s) => { const e = r.querySelector('[data-sx]'); e.focus(); e.value = s; e.dispatchEvent(new Event('input', { bubbles: true, composed: true })); return true; }, s); await H.sleep(600); }, go = async sel => { if (!(await H.click(S.page, sel))) console.log(`   (the search: ${sel} not found)`); await H.sleep(400); await steady(); };
  try {
    S.latency = 200; await S.open(nba, 0); await H.until(async () => !!S.store['pred:nba:880421'], 90000); await waitIdle(S); await H.sleep(1200);
    const P = nba.players.filter(p => p.teamId === T.nba[1].id), last = p => p.lastName.toLowerCase(), a = P[1], b = P[0];
    await toSearch(S); await steady();
    for (const [s, star] of [[`${last(a)} 3s`, 1], [`${last(b)} pts`, 1], [`${last(P[2])} reb`, 1], ['lakeport under 224.5', 1], [`${last(P[3])} ast`, 0]]) { await type(s); await go('[data-act="sxPick"][data-i="0"]'); if (star) { await go('[data-act="sxSvT"]'); await go('[data-act="sxSvP"]'); } await go('[data-act="sxClose"]'); await go('[data-act="sxFx"]'); }
    await H.inRoot(S.page, r => { const e = r.querySelector('[data-sx]'); e.blur(); return true; }); await capture(S, 'find-empty', { wait: 800 });
    for (const [n, s] of [['find-typing', `${last(a)} 3s vs riv`], ['find-team', 'lakeport under 224.5'], ['find-part', `${last(b).slice(0, -2)}${last(b).slice(-1)} o24.5 1h home qqq`], ['find-game', 'riv vs lkp u220.5'], ['find-left', `${last(b)} double double 24.5 vs lkp`], ['find-none', 'qellimar'], ['find-near', `${b.firstName.toLowerCase()} ${last(b).slice(0, -2)}yn`], ['find-real', 'barlow'], ['find-league', 'nba players']]) { if (!wanted(n, device)) continue; await type(s); await H.until(async () => { const t = await sxText(); return t && !/Searching Real/.test(t); }, 30000, 200); await capture(S, n, { wait: 500 }); }
    if (device === 'desktop' && wanted('find-wide', device)) { await H.inRoot(S.page, r => { r.querySelector('.wrap').style.width = '780px'; r.querySelector('.card').style.width = '780px'; return true; }); await type(`${last(a)}`); await H.sleep(500); await type(`${last(a)} 3s`); await capture(S, 'find-wide', { wait: 600 }); }
  } finally { await S.close(); }
}
/** (1.81.0) The main screen: a made-up evening answers for the whole of Real (evening.js), the page is one of Real's with no game on it, and the panel is opened by its folded button — in the side bar on a computer, round on a phone. */
async function hmScenario(B, device) {
  const desk = device === 'desktop', NOW = '2026-12-23T23:02:00Z', LIVE = '2026-12-24T00:52:00Z', fx = FX.makeGame({ sport: 'nba', id: 880401, away: FX.TEAMS.nba[0], home: FX.TEAMS.nba[1], T0: Date.parse(NOW) + HOUR });
  const at = async (now, o, views) => {
    if (!views.some(([n]) => wanted(n, device))) return; const W = EV.evening({ ...o, now }), S = await H.session(B, { device, games: [fx], store: { settings: { ...SETTINGS, auto: false }, sxSaved: EV.saved(W, { quiet: !!o.none }), ...EV.kept(o, ['2026-12-22T22:30:00Z', ...(Date.parse(now) >= Date.parse(LIVE) ? ['2026-12-23T22:50:00Z'] : [])]), ...(o.store || {}) }, ...(o.speed ? { speed: o.speed } : {}) }); S.evening = W; S.home = true; if (desk) S.rail = 'dark';
    const q = sel => H.has(S.page, sel), tap = async sel => { if (!(await H.click(S.page, sel))) console.log(`   (the main screen: ${sel} not found)`); await H.sleep(700); };
    try {
      await S.open(fx, Date.parse(now) - Date.now()); if (o.soc) { const Y = MORE.world(Date.parse(now)); await S.page.exposeFunction('__espn', u => Y.get(u) || ''); await S.page.evaluate(() => { const g = window.GM_xmlhttpRequest; window.GM_xmlhttpRequest = x => (/site\.api\.espn/.test(x.url) ? (window.__espn(x.url).then(t => (t ? x.onload({ status: 200, responseText: t, responseHeaders: '', finalUrl: x.url }) : x.onerror({}))), { abort() {} }) : g(x)); }); } /* (1.85.0: the made-up day of soccer behind ESPN's address) */ const btn = () => S.page.evaluate(() => { const b = document.getElementById('real-predictor-button'); const e = b && b.shadowRoot && b.shadowRoot.querySelector('.b'); if (e) e.click(); return !!e; });
      S.unfold = () => H.until(() => (desk ? btn() : H.inRoot(S.page, r => { const h = r.querySelector('.wrap.shut .head'); if (h) h.click(); return !!h; })), 20000); if (!(await S.unfold())) console.log('   (the main screen: no button to open it by)');
      if (!(await H.until(() => H.inRoot(S.page, r => !!r.querySelector('[data-view="hm"]') && !r.querySelector('.hmp') && !r.querySelector('.hmr.sk')), 40000))) console.log('   (the main screen: not whole in 40 s)'); await H.sleep(1500);
      for (const [n, f, scroll] of views) { if (f) await f(tap, S, q, W); await capture(S, n, { wait: 700, ...(scroll ? { scroll } : {}) }); }
    } finally { await S.close(); }
  };
  await at(NOW, {}, [['home-tonight'], ['home-lines', null, /^Lines tonight/], ['home-combo', null, /^Today's combo/]]);
  await at(LIVE, {}, [['home-live'], ['sx-now-home', async (tap, S, q) => { await tap('[data-act="hmRow"][data-r$="|ast"]'); await H.until(() => q('[data-sxp="ch"] .bw, [data-sxp="ch"] .slt'), 30000); await H.sleep(2500); }]]);
  await at(LIVE, {}, [['home-live-lines', async (tap, S) => { await H.until(() => H.inRoot(S.page, r => [...r.querySelectorAll('.hmgh .ag')].filter(e => e.textContent).length > 1), 40000); await H.sleep(4000); await H.inRoot(S.page, r => { const e = r.querySelector('.hmgh .ag'); if (e) e.scrollIntoView({ block: 'center' }); return true; }); }]]);
  const quick = async (tap, S, q) => { await H.until(() => q('.hmec'), 60000); if (await q('[data-act="hmErA"]')) await tap('[data-act="hmErA"]'); };
  const later = async (tap, S, q, W) => { await quick(tap, S, q); for (const t of ['2026-12-24T00:41:00Z', '2026-12-24T01:03:00Z', '2026-12-24T01:08:00Z'].map(x => Date.parse(x))) { W.when(t); await S.open(fx, t - Date.now()); await H.sleep(1500); await S.unfold(); await H.until(() => q('.hmec s.n'), 40000); await H.sleep(2500); } await quick(tap, S, q); }; // (in play: seen four minutes in, just before the end of the first quarter and just after it)
  const nobody = (tap, S) => H.until(() => H.inRoot(S.page, r => /Nobody clears it/.test(r.querySelector('[data-view="hm"]').textContent)), 60000), gone = async (tap, S, q, W) => { await quick(tap, S, q); W.sp.nba.c.notes.push({ pid: 1000402, st: 'Questionable', body: 'Ankle' }); await S.open(fx, Date.parse(NOW) + 16 * 6e4 - Date.now()); await H.sleep(1500); await S.unfold(); await H.until(() => H.inRoot(S.page, r => r.querySelectorAll('.hmec').length === 2), 40000); };
  await at(NOW, { quick: 1 }, [['home-quick', quick, /^Quick starts/], ['home-quick-gone', gone, /^Quick starts/]]); await at(NOW, {}, [['home-quick-none', nobody, /^Quick starts/]]); await at(NOW, { quick: 1 }, [['home-quick-live', later, /^Quick starts/]]); if (desk) await at(NOW, { quick: 1, store: { 'hm:o': { wide: true } } }, [['home-quick-wide', quick, /^Quick starts/]]);
  await at(NOW, {}, [['home-stat', tap => tap('[data-act="hmQs"][data-v="nba|p|reb"]')], ['home-stat-team', async tap => { await tap('[data-act="hmQs"][data-v="nba|p|reb"]'); await tap('[data-act="hmSp"][data-v="nba"]'); await tap('[data-act="hmQs"][data-v="nba|t|pts"]'); }], ['home-stat-game', async tap => { await tap('.hmt'); await tap('[data-act="hmSt"][data-v="p|ast"]'); }]]);
  await at(NOW, { speed: [['const N0 = 12, all = hmV.nx', 'const N0 = 5, all = hmV.nx']] /* (a night of eleven games is all on the strip) */ }, [['home-next-all', tap => tap('[data-act="hmNxT"]')]]);
  const combo = async (tap, S) => { await tap('.hmt'); await H.sleep(500); await tap('.hmtm[data-act="hmTm"][data-v="h"]'); await H.until(() => H.inRoot(S.page, r => !!r.querySelector('.tcc .sqr')), 60000); await H.inRoot(S.page, r => { r.querySelector('.tcc').scrollIntoView({ block: 'end' }); return true; }); await H.sleep(500); };
  await at(NOW, {}, [['team-combo', combo]]); await at(NOW, {}, [['team-combo-live', async (tap, S, q, W) => { await combo(tap, S); W.when(Date.parse(LIVE)); await S.open(fx, Date.parse(LIVE) - Date.now()); await H.sleep(1500); await S.unfold(); await H.sleep(2500); await combo(tap, S); await H.sleep(9000); await H.inRoot(S.page, r => { r.querySelector('.tcc').scrollIntoView({ block: 'end' }); return true; }); await H.sleep(500); }]]); /* (1.94.1: seen before the start, then in play: the record stands under the set of now) */ await at(LIVE, {}, [['home-combo-live', () => H.sleep(3000), /^Today's combo/]]);
  await at(LIVE, {}, [['home-stat-live', tap => tap('[data-act="hmQs"][data-v="nba|p|pts"]')]]);
  await at(NOW, {}, [['home-filter', tap => tap('.hmfb'), /^Lines tonight/], ['home-game', async tap => { await tap('.hmfb'); await tap('.hmt'); }], ['home-pair', async (tap, S, q) => { await tap('.hmgh.pk'); await H.until(() => q('[data-sxp="ch"] svg'), 30000); await H.sleep(2500); }]]);
  /* (1.84.8) */ await at(NOW, {}, [['home-why', async (tap, S, q, W) => { const g = W.sp.nba.G.filter(x => x.day === W.T)[4]; await H.inRoot(S.page, (r, id) => { const b = r.querySelector(`.hmt[data-v="${id}"], .hmt[data-g="${id}"]`); if (b) b.click(); return !!b; }, String(g.id)); await H.sleep(900); }], ['home-why-rows', null, /Quentin Darcroft/], ['sx-why', async (tap, S, q) => { await H.inRoot(S.page, r => { const R = [...r.querySelectorAll('.hmr')], e = R.find(x => / out\b/.test(x.innerText)) || R.find(x => / (?:lately|allow (?:more|less))\b/.test(x.innerText)); if (e) e.click(); return !!e; }); await H.until(() => q('[data-sxp="ch"] .bw, [data-sxp="ch"] svg'), 30000); await H.sleep(2500); }]]);
  const field = async (tap, S) => { await H.inRoot(S.page, r => { r.querySelector('[data-sx]').focus(); return true; }); await H.sleep(900); }, fst = [['home-search', field], ['search-roles', null, /^Bigger role lately/], ['search-list', tap => tap('[data-act="sxFpL"][data-v="pop"]')], ['search-nhl', async tap => { await tap('[data-act="sxFpL"][data-v=""]'); await tap('[data-act="sxFpS"][data-v="nhl"]'); }]];
  await at(NOW, { search: 1, ...(desk ? { store: { 'hm:o': { wide: true } } } : {}) }, fst); // (1.83.6: the search's first page)
  if (desk) await at(NOW, { search: 1 }, [['search-narrow', field]]);
  await at(NOW, {}, [['home-behind', async (tap, S, q) => { await tap('.hmr.ln'); /* (a player with two lines on a long run, after the others of the game) */ await H.until(() => q('.hmbh'), 20000); await H.sleep(800); }, /^Behind the run/]]);
  await at(NOW, {}, [['home-tomorrow', async (tap, S, q) => { await H.until(() => H.inRoot(S.page, r => /\d/.test((r.querySelector('.hmc.dy [data-v="1"]') || {}).innerText || '')), 40000); await tap('[data-act="hmDay"][data-v="1"]'); await H.until(() => H.inRoot(S.page, r => !r.querySelector('.hmp') && !r.querySelector('.hmr.sk')), 40000); await H.sleep(900); }]]);
  await at(NOW, {}, [['home-ours', async (tap, S, q) => { await H.until(() => H.inRoot(S.page, r => /\d/.test((r.querySelector('.hmc.dy [data-v="2"]') || {}).innerText || '')), 40000); await tap('[data-act="hmDay"][data-v="2"]'); await H.until(() => H.inRoot(S.page, r => !r.querySelector('.hmp,.hmpg') && !r.querySelector('.hmr.sk')), 40000); await H.sleep(900); }, /^Lines /]]);
  await at('2026-12-23T23:50:40Z', {}, [['home-soon', async (tap, S) => { await H.until(() => H.inRoot(S.page, r => !!r.querySelector('.hmdv')), 40000); await H.inRoot(S.page, r => { const e = r.querySelector('.hmdv'), g = e && e.closest('.hmg'); if (g) g.scrollLeft = e.offsetLeft - g.clientWidth * 0.72; return true; }); await H.sleep(500); }]]);
  await at('2026-12-23T18:05:00Z', { none: 1 }, [['home-quiet']]);
  if (desk) await at(NOW, { store: { 'hm:o': { wide: true } } }, [['home-wide']]);
  await at('2026-12-23T23:59:45Z', { speed: [['HM_LIST_GO = 30e3', 'HM_LIST_GO = 8e3']] }, [['home-began', async (tap, S, q, W) => { W.when(Date.parse('2026-12-24T00:04:00Z')); if (!(await H.until(() => q('.hmon'), 60000))) console.log('   (the main screen: no word of the games that began)'); await H.sleep(800); }]]);
  await at(NOW, { speed: [['  function icSaid(title, text) {', '  window.__icHear = (...x) => icHear(...x);\n  function icSaid(title, text) {']] }, [['home-told', async (tap, S) => { const flip = () => (desk ? S.page.evaluate(() => { document.getElementById('real-predictor-button').shadowRoot.querySelector('.b').click(); }) : H.inRoot(S.page, r => { const h = r.querySelector('.wrap.shut .head') || r.querySelector('.head [data-act="toggle"]') || r.querySelector('.head'); h.click(); return true; })); await flip(); await H.sleep(500); await S.page.evaluate(() => { for (const x of [['wx|nba:880401|w1|dn|1', 'a line you watch fell under your bar', 'Isaac Jansen Total Points Over 24.5 — 57% now (your bar 60%) · RIV @ LKP'], ['ln|nba:880401|x', 'late news', 'RIV @ LKP: Mateo Barlow is now out'], ['rd|nba:880401|1', 'a reading is ready', 'RIV @ LKP: LKP 61% · 4 picks at your bar']]) window.__icHear(...x); }); await H.sleep(300); await flip(); await H.sleep(900); }]]);
  const all = (S, k) => H.until(() => H.inRoot(S.page, (r, k) => { const L = [...r.querySelectorAll(`[data-hmp="${k}"] ${k === 'cb' ? '.l small' : '.hmr'}`)]; return L.length > 0 && L.every(x => /it$|play$/.test(x.innerText.trim())); }, k), 90000);
  const soc = (tap, S, q) => H.until(() => q('[data-hmp="nx"] .hmt[data-g^="70000"]'), 30000), pick = async (tap, S, q, id) => { await soc(tap, S, q); if (await q('.hmch[data-v=""][data-act="hmSp"]:not(.on)')) await tap('.hmch[data-v=""][data-act="hmSp"]'); const t = `.hmt[data-g="${7e12 + +id}"]`; if (!(await q(`${t}.on`))) await tap(t); await H.until(async () => (await q('[data-hmp="ln"] .hmr .l')) && !(await q('[data-hmp="ln"] .hmr.sk')), 40000); await H.sleep(900); }, match = async (tap, S, q, id) => { await pick(tap, S, q, id); await tap('.hmrd [data-act="mmGo"]'); await H.until(() => q('.mmx .lkbd'), 20000); await H.sleep(900); };
  await at(LIVE, { soc: 1, ...(desk ? { store: { 'hm:o': { wide: true } } } : {}) }, [['more-home', async (tap, S, q) => { await soc(tap, S, q); await tap('.hmch[data-v=""][data-act="hmSp"]'); }]]);
  await at(LIVE, { soc: 1 }, [['more-pick', async (tap, S, q) => pick(tap, S, q, '601')], ['more-match', async (tap, S, q) => { await match(tap, S, q, '601'); }], ['more-form', tap => tap('[data-act="mmTb"][data-v="f"]')], ['more-side', async (tap, S, q) => { await tap('.mmwy button:last-child'); await tap('[data-act="sxStat"][data-v="cor"]'); await H.sleep(4500); }], ['more-side-stats', async tap => { await tap('[data-act="sxPgV"][data-v="s"]'); await H.sleep(800); }], ['more-player', async tap => { await tap('[data-act="sxClose"]'); await tap('[data-act="mmTb"][data-v="x"]'); await tap('.mmxi>div:last-child .sxpr:nth-child(10)'); await H.sleep(3000); }], ['more-before', async (tap, S, q) => { await tap('[data-act="sxClose"]'); await tap('.mmbk'); await match(tap, S, q, '604'); }], ['more-final', async (tap, S, q) => { await tap('.mmbk'); await match(tap, S, q, '611'); }]]); // (1.85.0: soccer Real doesn't have)
  await at('2026-12-24T04:40:00Z', {}, [['home-results', (tap, S) => all(S, 'sv')], ['home-results-combo', (tap, S) => all(S, 'cb'), /^Today's combo/]]);
  await at('2026-12-24T15:05:00Z', {}, [['home-last', null, /^Last night/]]);
}
/** (1.83.6) The box a page is kept with, on a made-up game with whole seasons behind it. */
async function svbScenario(B, device) {
  const T = FX.TEAMS, mk = (sport, id) => FX.makeGame({ sport, id, away: T[sport][0], home: T[sport][1], T0, deep: true }), G = { nba: mk('nba', 880481), soccer: mk('soccer', 880482) }, at = Date.now() - 3600e3, p = G.nba.players.filter(x => x.teamId === T.nba[1].id)[0], who = { p: { k: 'p', sp: 'nba', id: String(p.id), n: `${p.firstName} ${p.lastName}`, key: T.nba[1].key, tid: String(T.nba[1].id), at }, t: { k: 't', sp: 'nba', id: String(T.nba[1].id), n: T.nba[1].name, key: T.nba[1].key, tid: String(T.nba[1].id), at }, s: { k: 't', sp: 'soccer', id: String(T.soccer[0].id), n: T.soccer[0].name, key: T.soccer[0].key, tid: String(T.soccer[0].id), at } };
  const S = await H.session(B, { device, games: Object.values(G), speed: [['to: Date.now() + 1600 }', 'to: Date.now() + 160000 }']] /* (the word after a save stands long enough for the picture) */, store: { settings: { ...SETTINGS, auto: false }, sxRecent: Object.values(who), exSeen: { agree: at, sx: at } } });
  const sxText = () => H.inRoot(S.page, r => (r.querySelector('[data-view="sx"]') || {}).innerText || ''), steady = async (ms = 45000) => { let last = null, since = Date.now(); await H.until(async () => { const t = await sxText(); if (t !== last) { last = t; since = Date.now(); } return !!t && Date.now() - since > 1500; }, ms, 300); };
  const go = async sel => { if (!(await H.click(S.page, sel))) console.log(`   (the box: ${sel} not found)`); await H.sleep(250); await steady(); }, open = async w => { await toSearch(S); await steady(); if (!(await pickName(S, new RegExp(w.n)))) console.log(`   (the box: no recent lookup ${w.n})`); await H.sleep(300); await steady(); };
  try {
    await S.open(G.nba, 0); await H.until(() => H.has(S.page, '[data-act="sxOpen"]'), 30000); await H.sleep(1200); await unfold(S);
    if (['save-ask', 'save-kept', 'save-again'].some(n => wanted(n, device))) { await open(who.p); await go('[data-act="sxStat"][data-v="pa"]'); await go('[data-act="sxSvT"]'); await capture(S, 'save-ask', { wait: 500 }); await go('[data-act="sxSvP"][data-v="o"]'); await capture(S, 'save-kept', { wait: 300 }); await go('[data-act="sxLine"][data-v="1"]'); await go('[data-act="sxSvT"]'); await capture(S, 'save-again', { wait: 500 }); await go('[data-act="sxSvX"]'); }
    if (wanted('save-spread', device)) { await open(who.t); await go('[data-act="sxStat"][data-v="mar"]'); await go('[data-act="sxSvT"]'); await capture(S, 'save-spread', { wait: 500 }); await go('[data-act="sxSvX"]'); }
    if (wanted('save-three', device)) { await open(who.s); await go('[data-act="sxStat"][data-v="win"]'); await go('[data-act="sxSvT"]'); await capture(S, 'save-three', { wait: 500 }); }
  } finally { await S.close(); }
}
/** Kept lines of the days before `now`, their games over (feedback batch, Dec 27 2026: History), made from one of the evening's. */
const past = (e, now) => [[31, 1], [12, 0], [25, 'p'], [null, 'x'], [38, 1], [27, 1], [9, 0], [33, 1]].map(([v, r], i) => { const t = now - (i + 1.2) * 2 * 864e5, ln = r === 'p' ? 25 : 20.5 + i; return { ...e, at: t - HOUR, fs: t - HOUR, sd: v != null && v < ln ? (r === 1 ? 'u' : 'o') : 'o', kd: 'n', ln, sw: `Over ${ln}`, rw: `${v != null && v < ln && r === 1 ? 'Under' : 'Over'} ${ln} PTS`, our: undefined, q: { ...e.q, stat: 'pts', line: ln, part: 'full', side: v != null && v < ln && r === 1 ? 'u' : 'o' }, gm: { id: `99${i}`, t, me: 0, K: [e.key || 'AAA', 'BAN'], N: ['Aport', 'Bay'], I: [String(e.tid), '7001'], sc: [101 + i, 97], xt: null, f: t + 2.5 * HOUR, r, ...(v == null ? { dn: 1 } : { v }) } }; });
/** (1.83.6) The Saved list, on the made-up evening (evening.js) with one game over early, two on and one to come. */
async function svlScenario(B, device) {
  const desk = device === 'desktop', NOW = '2026-12-24T00:52:00Z', fx = FX.makeGame({ sport: 'nba', id: 880401, away: FX.TEAMS.nba[0], home: FX.TEAMS.nba[1], T0: Date.parse(NOW) + HOUR });
  const at = async (kept, views, more = null) => {
    if (!views.some(([n]) => wanted(n, device))) return; const W = EV.evening({ now: NOW }); { const g = W.gOf('nba', 0); g.t -= 3 * HOUR; W.when(Date.parse(NOW)); } const S = await H.session(B, { device, games: [fx], store: { settings: { ...SETTINGS, auto: false }, sxSaved: [...EV.lines(W).slice(0, kept ? 60 : 1), ...(more ? more(EV.lines(W)) : []), ...(kept ? past(EV.lines(W)[0], Date.parse(NOW)) : [])], ...EV.kept({}, ['2026-12-22T22:30:00Z', '2026-12-23T22:50:00Z']) } }); S.evening = W; S.home = true; if (desk) S.rail = 'dark';
    try {
      await S.open(fx, Date.parse(NOW) - Date.now()); await H.until(() => (desk ? S.page.evaluate(() => { const b = document.getElementById('real-predictor-button'), e = b && b.shadowRoot && b.shadowRoot.querySelector('.b'); if (e) e.click(); return !!e; }) : H.inRoot(S.page, r => { const h = r.querySelector('.wrap.shut .head'); if (h) h.click(); return !!h; })), 20000);
      if (!(await H.until(() => H.inRoot(S.page, r => !!r.querySelector('[data-view="hm"]') && !r.querySelector('.hmp') && !r.querySelector('.hmr.sk')), 40000))) console.log('   (the Saved list: the main screen is not whole in 40 s)'); await H.sleep(1000);
      if (kept) { if (!(await H.click(S.page, '[data-act="hmSv"]'))) console.log('   (the Saved list: no way in on the main screen)'); } else { await H.inRoot(S.page, r => { r.querySelector('[data-sx]').focus(); return true; }); await H.sleep(700); if (!(await H.click(S.page, '[data-act="sxSvL"]'))) console.log('   (the Saved list: no way in on the search)'); await H.sleep(500); await H.click(S.page, '[data-act="sxSvE"]'); await H.sleep(400); await H.click(S.page, '[data-act="sxSvD"]'); } // (nothing kept: the only one taken off)
      await H.sleep(6000); for (const [n, f] of views) { if (f) { await H.click(S.page, f); await H.sleep(500); } if (n === 'saved-history') await H.inRoot(S.page, r => { const h = r.querySelector('[data-sv="hi"]'); if (h) h.scrollIntoView({ block: 'start' }); return !!h; }); await capture(S, n, { wait: 700 }); }
    } finally { await S.close(); }
  };
  await at(true, [['saved'], ['saved-history', '[data-act="sxSvH"]'], ['saved-edit', '[data-act="sxSvE"]']]); await at(false, [['saved-none']]);
  { const LB = { pts: 'PTS', ast: 'AST' }, mk = (e, n, stat, ln, sd) => ({ ...e, at: e.at + 11 + n, sd, ln, tw: LB[stat], sw: `${sd === 'o' ? 'Over' : 'Under'} ${ln}`, rw: `${sd === 'o' ? 'Over' : 'Under'} ${ln} ${LB[stat]}`, q: { ...e.q, stat, line: ln, side: sd } }); await at(true, [['saved-race']], L => [mk(L[0], 0, 'pts', 14.5, 'o'), mk(L[1], 1, 'pts', 18.5, 'u'), mk(L[0], 2, 'ast', 3.5, 'o')]); } // (1.98.0: five lines on one game that is on)
}
/** (1.81.0) The ★ lines told on the phone: the owner's own server stood in for (harness.js, S.edgeCant: which lines it says it can't count) and never asked for real. */
async function edgScenario(B, device) {
  const g = FX.makeGame({ sport: 'nba', id: 880461, away: FX.TEAMS.nba[0], home: FX.TEAMS.nba[1], T0 }), S = await H.session(B, { device, games: [g], store: { settings: SETTINGS, exSeen: { agree: Date.now() - 2 * 3600e3 }, edge: { key: `rk_${'made_up_'.repeat(4)}` } } }); S.edgeCant = l => l.part !== 'game';
  try {
    S.latency = 300; await S.open(g, 0); await H.until(async () => !!S.store['pred:nba:880461'], 90000); await waitIdle(S); await H.sleep(1500);
    const star = re => H.inRoot(S.page, (r, re) => { const b = [...r.querySelectorAll('[data-act="mbTog"]:not(.on)')].find(x => { const c = x.closest('.row'); return !!c && new RegExp(re).test(c.textContent); }); if (b) b.click(); return !!b; }, re);
    await tab(S, 'props'); await H.sleep(500); for (const re of ['Assists', 'Points']) { if (!(await star(re))) console.log(`   (the ★ lines: no ${re} card)`); await H.sleep(500); }
    await tab(S, 'team'); await H.sleep(500); if (!(await star('Quarter|Half|half'))) console.log('   (the ★ lines: no line of a part of the game)'); await H.sleep(500);
    await H.until(async () => !!(S.edgeSent && S.edgeSent.games.length && S.edgeSent.games[0].lines.length > 2), 12000); await H.sleep(1200); await tab(S, 'team'); await capture(S, 'edge-stars', { scroll: /Your bets on this game/ });
    if (wanted('edge-settings', device)) { await H.click(S.page, '[data-act="settings"]'); await H.sleep(500); S.edgeApp = 'edge'; await H.click(S.page, '[data-act="edgeTest"]'); await H.sleep(700); /* (1.93.0: the test went out with Edge's picture) */ await capture(S, 'edge-settings', { scroll: /Send my ★ lines and the lines I save/ }); }
  } finally { await S.close(); }
}
/** (1.97.0) The lines of his apps: a made-up game with whole seasons behind it, before the start and in play, and the made-up evening; the server's answers are board.js's. */
async function linScenario(B, device) {
  const T = FX.TEAMS, g = FX.makeGame({ sport: 'nba', id: 880471, away: T.nba[0], home: T.nba[1], T0, deep: true }), KEY = { key: `rk_${'made_up_'.repeat(4)}` }, W = n => wanted(n, device), G1 = ['lines-page', 'lines-page-alt', 'lines-page-1q', 'lines-page-none', 'lines-side', 'lines-page-one', 'lines-cards-pre', 'lines-tiles', 'lines-cards', 'lines-page-live', 'lines-race', 'lines-settings'];
  if (G1.some(W)) {
    const S = await H.session(B, { device, games: [g], store: { settings: SETTINGS, edge: KEY, exSeen: { agree: Date.now() - 2 * HOUR, sx: Date.now() - 2 * HOUR } } }), sxText = () => H.inRoot(S.page, r => (r.querySelector('[data-view="sx"]') || {}).innerText || ''), steady = async (ms = 45000) => { let last = null, since = Date.now(); await H.until(async () => { const t = (await sxText()).replace(/\d+ (?:s|min)\b/g, ''); if (t !== last) { last = t; since = Date.now(); } return !!t && Date.now() - since > 2500; }, ms, 400); };
    let z = {}; const now = () => ({ [g.id]: z }), P = g.players.filter(p => p.teamId === g.h.id)[1], nm = p => `${p.firstName} ${p.lastName}`; const lines = o => { S.board = BD.board(BD.ofFixture([g], now), o); }, go = async sel => { await H.until(() => H.has(S.page, sel), 10000); if (!(await H.click(S.page, sel))) console.log(`   (the apps' lines: ${sel} not found)`); await H.sleep(300); await steady(); };
    const card = async re => { await tab(S, 'props'); await H.until(() => H.has(S.page, '.sxn'), 20000); if (!(await H.clickText(S.page, '.sxn', re))) await H.click(S.page, '.sxn'); await H.sleep(300); await steady(); };
    lines({ move: { n: nm(P), stat: 'pts', from: 27.5 } });
    try {
      S.latency = 300; await S.open(g, 0); await H.until(async () => !!S.store[`pred:nba:${g.id}`], 90000); await waitIdle(S); await H.sleep(1500); await unfold(S);
      if (W('lines-settings')) { await H.click(S.page, '[data-act="settings"]'); await H.sleep(900); await capture(S, 'lines-settings', { scroll: /Show my apps' lines/ }); await H.clickText(S.page, 'button', /^(Done|Back|Close)\b/); await H.sleep(400); }
      if (W('lines-cards-pre')) { await tab(S, 'props'); await H.sleep(2500); await capture(S, 'lines-cards-pre', { scroll: /^▼\s*Points|^Points$/ }); }
      if (['lines-page', 'lines-page-alt', 'lines-page-1q', 'lines-page-none', 'lines-side', 'lines-page-one'].some(W)) {
        await card(new RegExp(nm(P))); await go('[data-act="sxStat"][data-v="pts"]'); await capture(S, 'lines-page', { wait: 1500 });
        if (W('lines-page-alt')) { await go('.bkl .bkb~.bkb~.bkb'); await capture(S, 'lines-page-alt', { wait: 800 }); }
        if (W('lines-page-1q')) { await H.inRoot(S.page, r => { const e = r.querySelector('select[data-sxf="part"]'); e.value = 'q1'; e.dispatchEvent(new Event('change', { bubbles: true, composed: true })); return true; }); await H.sleep(300); await steady(60000); await capture(S, 'lines-page-1q', { wait: 1200 }); await H.inRoot(S.page, r => { const e = r.querySelector('select[data-sxf="part"]'); e.value = 'full'; e.dispatchEvent(new Event('change', { bubbles: true, composed: true })); return true; }); await steady(); }
        if (W('lines-page-none')) { await go('[data-act="sxStat"][data-v="to"]'); await capture(S, 'lines-page-none', { wait: 800 }); await go('[data-act="sxStat"][data-v="pts"]'); }
        if (W('lines-page-one')) { lines({ apps: 'k', dear: true }); await H.sleep(62000); await go('[data-act="sxStat"][data-v="reb"]'); await go('[data-act="sxStat"][data-v="pts"]'); await capture(S, 'lines-page-one', { wait: 500 }); lines({}); }
        if (W('lines-side')) { await H.click(S.page, '[data-act="sxClose"]'); await H.sleep(500); await toSearch(S); await steady(); await pickName(S, new RegExp(g.h.name)); await H.sleep(300); await steady(); await go('[data-act="sxStat"][data-v="tot"]').catch(() => {}); await capture(S, 'lines-side', { wait: 1500 }); }
      }
      if (['lines-tiles', 'lines-cards', 'lines-page-live', 'lines-race'].some(W)) {
        g.phase = 'live'; g.nowPlays = 1; const b = FX.statsOf(g), val = (r, l) => { const v = (r.statValues || []).find(x => x.label === l); return v ? +String(v.value).split('/')[0] || 0 : 0; }; z = { gone: 0.6, score: [(b.gameBoxScore || {}).awayTeamScore || 81, (b.gameBoxScore || {}).homeTeamScore || 77], has: Object.fromEntries((b.playerBoxScores || []).map(r => { const p = g.players.find(x => x.id === r.playerId) || {}, [a, c, d] = ['pts', 'reb', 'ast'].map(l => val(r, l)); return [nm(p), { pts: a, reb: c, ast: d, pra: a + c + d, pr: a + c, pa: a + d }]; })) };
        lines({ age: { c: 400 }, off: [nm(P), 'pts'] }); await S.open(g, T0 - Date.now() + 70 * MIN); await H.until(async () => /LIVE/.test(await H.text(S.page)), 30000); await H.sleep(4000); await waitIdle(S, 90000); await H.sleep(2500); await unfold(S);
        await tab(S, 'team'); await capture(S, 'lines-tiles', { wait: 2500 }); await tab(S, 'props'); await capture(S, 'lines-cards', { wait: 1500, scroll: /^▼\s*Rebounds|^Rebounds$/ }); if (W('lines-page-live') || W('lines-race')) { await card(new RegExp(nm(P))); await go('[data-act="sxStat"][data-v="pts"]'); await capture(S, 'lines-page-live', { wait: 1500 }); if (W('lines-race')) { await go('[data-act="sxPgV"][data-v="r"]'); await capture(S, 'lines-race', { wait: 1500 }); } }
      }
    } finally { await S.close(); }
  }
  const desk = device === 'desktop', NOW = '2026-12-23T23:02:00Z', LIVE = '2026-12-24T00:52:00Z', fx = FX.makeGame({ sport: 'nba', id: 880401, away: T.nba[0], home: T.nba[1], T0: Date.parse(NOW) + HOUR });
  const at = async (now, views) => {
    if (!views.some(([n]) => W(n))) return; const E = EV.evening({ now }); if (views[0][0] === 'lines-saved') { E.gOf('nba', 0).t -= 3 * HOUR; E.when(Date.parse(now)); } const S = await H.session(B, { device, games: [fx], store: { settings: { ...SETTINGS, auto: false }, edge: KEY, sxSaved: views[0][0] === 'lines-saved' ? EV.lines(E) : EV.saved(E, {}), ...EV.kept({}, ['2026-12-22T22:30:00Z', ...(now === LIVE ? ['2026-12-23T22:50:00Z'] : [])]) } }); S.evening = E; S.home = true; if (desk) S.rail = 'dark'; S.board = BD.board(BD.ofEvening(E), {});
    try {
      await S.open(fx, Date.parse(now) - Date.now()); await H.until(() => (desk ? S.page.evaluate(() => { const b = document.getElementById('real-predictor-button'), e = b && b.shadowRoot && b.shadowRoot.querySelector('.b'); if (e) e.click(); return !!e; }) : H.inRoot(S.page, r => { const h = r.querySelector('.wrap.shut .head'); if (h) h.click(); return !!h; })), 20000);
      if (!(await H.until(() => H.inRoot(S.page, r => !!r.querySelector('[data-view="hm"]') && !r.querySelector('.hmp') && !r.querySelector('.hmr.sk')), 40000))) console.log('   (the apps\' lines: the main screen is not whole in 40 s)'); await H.sleep(2500); for (const [n, f, scroll] of views) { if (f) await f(S); await capture(S, n, { wait: 900, ...(scroll ? { scroll } : {}) }); }
    } finally { await S.close(); }
  };
  await at(NOW, [['lines-home', null, /^Lines tonight/]]); await at(LIVE, [['lines-home-live']]); await at(LIVE, [['lines-saved', async S => { await H.click(S.page, '[data-act="hmSv"]'); await H.sleep(6000); }]]);
}
/** (1.81.0) The schedule: a guard of tonight's NBA game with the search's words, his side's total, an NHL side with the widest letters for keys. */
async function schScenario(B, device) {
  const T = FX.TEAMS, W = t => ({ ...t, key: 'WMH' }), V2 = t => ({ ...t, key: 'CBW' }), nba = FX.makeGame({ sport: 'nba', id: 880441, away: T.nba[0], home: T.nba[1], T0, deep: true }), nhl = FX.makeGame({ sport: 'nhl', id: 880442, away: V2(T.nhl[0]), home: W(T.nhl[1]), T0, deep: true });
  const S = await H.session(B, { device, games: [nba, nhl], store: { settings: SETTINGS, exSeen: { agree: Date.now() - 2 * 3600e3 } } });
  const sxText = () => H.inRoot(S.page, r => (r.querySelector('.card') || {}).innerText || ''), steady = async (ms = 45000) => { let last = null, since = Date.now(); await H.until(async () => { const t = await sxText(); if (t !== last) { last = t; since = Date.now(); } return !!t && Date.now() - since > 2500; }, ms, 400); };
  const go = async sel => { if (!(await H.click(S.page, sel))) console.log(`   (the schedule: ${sel} not found)`); await H.sleep(400); await steady(); };
  const find = async s => { await toSearch(S); await steady(); await H.inRoot(S.page, (r, s) => { const e = r.querySelector('[data-sx]'); e.focus(); e.value = s; e.dispatchEvent(new Event('input', { bubbles: true, composed: true })); return true; }, s); await H.sleep(700); await go('[data-act="sxPick"][data-i="0"]'); };
  try {
    S.latency = 200; await S.open(nba, 0); await H.until(async () => !!S.store['pred:nba:880441'], 90000); await waitIdle(S); await H.sleep(1200); const p = nba.players.find(x => x.teamId === T.nba[1].id);
    if (['sched-played', 'sched-wide'].some(v => wanted(v, device))) { await find(`${p.lastName.toLowerCase()} pts`); await go('[data-act="sxCal"]'); await capture(S, 'sched-played', { wait: 800 }); }
    if (device === 'desktop' && wanted('sched-wide', device)) { await go('[data-act="sxCalX"].sdq'); await H.inRoot(S.page, r => { r.querySelector('.wrap').style.width = '780px'; r.querySelector('.card').style.width = '780px'; return true; }); await go('[data-act="sxCal"]'); await capture(S, 'sched-wide', { wait: 800 }); await H.inRoot(S.page, r => { r.querySelector('.wrap').style.width = ''; r.querySelector('.card').style.width = ''; return true; }); }
    if (wanted('sched-coming', device)) { if (await H.has(S.page, '[data-act="sxCalX"].sdq')) await go('[data-act="sxCalX"].sdq'); await find('lakeport under 224.5'); await go('[data-act="sxCal"]'); await go('[data-act="sxCalP"][data-v="c"]'); await capture(S, 'sched-coming', { wait: 800 }); }
    if (wanted('sched-years', device)) { if (await H.has(S.page, '[data-act="sxCalX"].sdq')) await go('[data-act="sxCalX"].sdq'); await find('lakeport pts'); await go('[data-act="sxCal"]'); await H.inRoot(S.page, r => { const y = r.querySelector('.sdy'); y.scrollTop = y.scrollHeight * 0.48; return true; }); await capture(S, 'sched-years', { wait: 800 }); }
    if (['sched-err', 'sched-err-coming'].some(v => wanted(v, device))) { S.fail = /^\/teams\/\d+\/sport\/nba\/schedule/; await S.open(nba, 0); await waitIdle(S); await H.sleep(1200); await find(`${p.lastName.toLowerCase()} pts`); await go('[data-act="sxCal"]'); await capture(S, 'sched-err', { wait: 800 }); await go('[data-act="sxCalP"][data-v="c"]'); await capture(S, 'sched-err-coming', { wait: 800 }); S.fail = null; }
    if (wanted('sched-head', device)) { if (await H.has(S.page, '[data-act="sxCalX"].sdq')) await go('[data-act="sxCalX"].sdq'); await S.open(nhl, 0); await H.until(async () => !!S.store['pred:nhl:880442'], 90000); await waitIdle(S); await H.sleep(1200); await find('glaciers'); await capture(S, 'sched-head', { wait: 800 }); }
  } finally { await S.close(); }
}
/** (1.96.0) Who is playing: an NBA game with five a side on the floor, one hurt, one the chat has seen leave; a soccer match with its line-ups. */
async function whoScenario(B, device) {
  const go = async (sport, id, dress, views) => {
    const [a, h] = FX.TEAMS[sport], g = FX.makeGame({ sport, id, away: a, home: h, T0, deep: sport === 'nba' }), S = await H.session(B, { device, games: [g], store: { settings: SETTINGS, exSeen: { agree: Date.now() - 2 * 3600e3 } } });
    try { S.latency = 300; await S.open(g, 0); await H.until(async () => !!S.store[`pred:${sport}:${id}`], 90000); await waitIdle(S); await H.sleep(1200); const skew = T0 - Date.now() + 70 * MIN; dress(g, () => Date.now() + skew); g.phase = 'live'; await S.open(g, skew); await H.until(async () => /LIVE/.test(await H.text(S.page)), 30000); await H.sleep(4000); await waitIdle(S, 90000); await H.sleep(14000); await views(S, g); } finally { await S.close(); }
  };
  if (['who-cards', 'who-table', 'who-page', 'who-sheet'].some(v => wanted(v, device))) await go('nba', 880481, (g, now) => {
    const side = t => g.players.filter(p => p.teamId === t), off = new Set([side(g.a.id)[1], side(g.h.id)[0]].map(p => p.id)), left = side(g.h.id)[0], nm = `${left.firstName} ${left.lastName}`, t1 = now();
    g.who = out => { const at = new Date(now() - 4000).toISOString(), was = new Date(now() - 6 * MIN).toISOString(); for (const r of out.playerBoxScores) { r.sport = 'nba'; r.gameStatus = 'inprogress'; r.dateTime = new Date(T0).toISOString(); const i = side(r.teamId).findIndex(p => p.id === r.playerId); r.started = i < 5 ? 1 : 0; r.onCourtAt = !off.has(r.playerId) && (i < 5 || i === 5) ? at : i < 7 ? was : null; } return out; };
    g.chat = () => [[nm + ' heading to the locker room', 'u1', 40], [nm + ' limped off, back to the locker room', 'u2', 22], ['down the tunnel, ' + nm + ' is hurt', 'u3', 15]].map(([t, u, s], i) => ({ id: `w${i}`, plainText: t, createdAt: new Date(Math.max(t1, now() - 60000) - s * 1000).toISOString(), user: { id: u } }));
  }, async (S, g) => {
    const left = g.players.filter(p => p.teamId === g.h.id)[0]; await tab(S, 'props'); await H.sleep(600); await H.inRoot(S.page, (r, n) => { const e = [...r.querySelectorAll('.row.pk')].find(x => x.textContent.includes(n)); if (e) e.scrollIntoView({ block: 'start' }); const b = r.querySelector('.body'); if (b) b.scrollTop -= 70; return !!e; }, left.lastName); await capture(S, 'who-cards', { wait: 1200 });
    if (wanted('who-table', device)) { await tab(S, 'players'); await capture(S, 'who-table', { wait: 1200, scroll: /^Players/ }); }
    if (['who-page', 'who-sheet'].some(v => wanted(v, device))) { await tab(S, 'props'); await H.sleep(500); await H.click(S.page, '.row.pk .sxn'); await H.sleep(9000); await capture(S, 'who-page', { wait: 1200 }); if (wanted('who-sheet', device)) { await H.click(S.page, '[data-act="sxPl"]'); await H.sleep(2500); await capture(S, 'who-sheet', { wait: 1000 }); } }
  });
  if (wanted('who-soccer', device)) await go('soccer', 880482, g => {
    const side = t => g.players.filter(p => p.teamId === t); g.who = out => { for (const [k, t] of [[0, g.a], [1, g.h]]) { const P = side(t.id), xi = P.slice(0, 11), bn = P.slice(11), more = Array.from({ length: Math.max(0, 11 - xi.length) }, (_, i) => ({ id: 990000 + k * 100 + i, firstName: 'Noel', lastName: `Reserve${i}` })), b = out.gameBoxScore.teamBoxScores[k], F = xi.filter(p => p.position === 'F'); b.lineup = Object.fromEntries([...xi, ...more].map((p, i) => [i + 1, { id: p.id, firstName: p.firstName, lastName: p.lastName, position: p.position }])); b.bench = (bn.length ? bn : [{ id: 990050 + k, firstName: 'Tom', lastName: 'Bankes' }]).map(p => ({ id: p.id, firstName: p.firstName, lastName: p.lastName })); b.subMinutes = {}; if (F[0] && !k) b.subMinutes[F[0].id] = { subOffMinute: "58'" }; } for (const t of out.gameBoxScore.teamBoxScores) t.subMinutes = Object.assign({}, ...out.gameBoxScore.teamBoxScores.map(x => x.subMinutes)); return out; };
  }, async S => { await tab(S, 'props'); await capture(S, 'who-soccer', { wait: 1200 }); });
}
async function gameScenario(B, device, sport, id) {
  const [a, h] = FX.TEAMS[sport];
  const g = FX.makeGame({ sport, id, away: a, home: h, T0 });
  const S = await H.session(B, { device, games: [g], store: FIRST_LIST ? { settings: SETTINGS } : { settings: SETTINGS, exSeen: { agree: Date.now() - 2 * 3600e3 } } }); // (1.70.10: the disagreement banner's explanation folded once seen, as the owner sees it after its first 3 minutes; --first-list shows it open)
  try {
    // ---- before the start: a reading made by itself (auto), the stand-in answering slowly enough to see it working
    S.latency = sport === 'nba' ? 6000 : 300;
    await S.open(g, 0);
    if (sport === 'nba') {
      await H.until(() => H.has(S.page, '.working'), 30000); await capture(S, 'working', { wait: 1500 });
      if (wanted('paused', device) && await H.click(S.page, '[data-act="pauseRead"]')) { await capture(S, 'paused', { wait: 500 }); await H.click(S.page, '[data-act="resumeRead"]'); }
    }
    S.latency = 300;
    const ok = await H.until(async () => !!S.store[`pred:${sport}:${id}`], 90000);
    if (!ok) console.log(`   (${sport}: no pre-game reading was saved — ${S.claude.join(', ')})`);
    await waitIdle(S); await H.sleep(1500);
    await tab(S, 'team'); await capture(S, `${sport}-pre-team`);
    await tab(S, 'props'); await capture(S, `${sport}-pre-props`);
    await tab(S, 'players'); await capture(S, `${sport}-pre-projections`);
    await tab(S, 'polls'); await capture(S, `${sport}-pre-polls`);
    await tab(S, 'team');
    if (sport === 'nba') {
      if (wanted('settings', device)) { await H.click(S.page, '[data-act="settings"]'); await capture(S, 'settings'); await H.clickText(S.page, 'button', /^(Done|Back|Close)\b/); await H.sleep(400); }
      if (wanted('record', device)) { await H.click(S.page, '[data-act="record"]'); await capture(S, 'record', { wait: 2500 }); await H.clickText(S.page, 'button', /^(Done|Back|Close)\b/); await H.sleep(400); }
      if (wanted('problem-log', device)) { await H.click(S.page, '[data-act="diag"]'); await capture(S, 'problem-log', { wait: 1500 }); await H.clickText(S.page, 'button', /^(Done|Back|Close)\b/); await H.sleep(400); }
      if (wanted('folded', device)) { await H.inRoot(S.page, r => { const b = r.querySelector('.nvrow:not(.off) .nvf') || r.querySelector('.head b') || r.querySelector('.head'); b.click(); return true; }); await capture(S, 'folded'); await H.inRoot(S.page, r => { (r.querySelector('.nvrow:not(.off) .nvf') || r.querySelector('.head b') || r.querySelector('.head')).click(); return true; }); }
    }
    // ---- in play (the page's clock 70 minutes past the start)
    g.phase = 'live';
    await S.open(g, T0 - Date.now() + 70 * MIN);
    await H.until(async () => /LIVE/.test(await H.text(S.page)), 30000);
    await H.sleep(4000); await waitIdle(S, 90000); await H.sleep(2500);
    await tab(S, 'team'); await capture(S, `${sport}-live-tiles`, { wait: 1500 });
    if (wanted(`${sport}-live-drop`, device)) { await H.inRoot(S.page, r => { const e = r.querySelector('.watch.scalp .lkwf') || r.querySelector('.watch.scalp'); if (e) e.scrollIntoView({ block: 'center' }); return !!e; }); await capture(S, `${sport}-live-drop`); } // (1.84.1: the list itself, its line to wait for in the middle — the strip on top says the same words)
    await capture(S, `${sport}-live-board`, { scroll: /^✓ \d+ won/ }); // (1.83.3: the list's explainer is behind its "?" — its count is where it begins)
    if (wanted(`${sport}-live-cards`, device)) { if (!(await H.click(S.page, '[data-lm="pre"]'))) console.log(`   (${sport}, in play: no "Pre-game" to tap)`); await H.sleep(900); await H.inRoot(S.page, r => { const e = [...r.querySelectorAll('.best > .h')].find(x => /^Top picks/.test(x.textContent)); if (e) e.scrollIntoView({ block: 'start' }); return !!e; }); await capture(S, `${sport}-live-cards`, { wait: 900 }); await H.click(S.page, '[data-lm="live"]'); await H.sleep(700); }
    if (device === 'desktop' && wanted(`${sport}-live-second`, device)) { if (!(await H.click(S.page, '[data-act="dup"]'))) console.log(`   (${sport}, in play: no ⧉ to tap)`); await H.sleep(3500); await capture(S, `${sport}-live-second`, { wait: 900, auditHost: 'real-predictor-2' }); await S.page.evaluate(() => { const h = document.getElementById('real-predictor-2'); const b = h && h.shadowRoot && h.shadowRoot.querySelector('[data-d2="close"]'); if (b) b.click(); }); await H.sleep(500); }
    await tab(S, 'props'); await capture(S, `${sport}-live-props`);
    if (wanted(`${sport}-live-projections`, device)) { await tab(S, 'players'); await capture(S, `${sport}-live-projections`, { wait: 1500 }); }
    if (wanted(`${sport}-live-mybets`, device)) {
      await tab(S, 'team'); await H.sleep(500);
      await H.click(S.page, '[data-act="mbTog"]'); await H.sleep(800);
      await capture(S, `${sport}-live-mybets`, { scroll: /Your bets on this game/ });
    }
    if (['full', 'shut', 'more'].some(k => wanted(`${sport}-live-${k}`, device))) { // (1.83.3: the open tile whole, then shut, then the row behind "⋯" — last, a tile stays shut for its game)
      await tab(S, 'team'); if (await H.has(S.page, '[data-act="mbTog"].on')) await H.click(S.page, '[data-act="mbTog"].on'); await H.sleep(500);
      const go = async sel => { if (!(await H.click(S.page, sel))) console.log(`   (in play: ${sel} not found)`); await H.sleep(700); };
      await H.inRoot(S.page, r => { r.querySelector('.body').scrollTop = 0; return true; }); await go('.lksm > .lkms'); await capture(S, `${sport}-live-full`, { wait: 700 }); await go('.lkbd > .on'); await capture(S, `${sport}-live-shut`, { wait: 700 });
      await go('.tabs > .lkmb'); await capture(S, `${sport}-live-more`, { wait: 700 }); await go('.tabs > .lkmb');
    }
    // ---- finished (3 hours past the start): the review (the saver's batch) answered by the stand-in
    g.phase = 'final';
    await S.open(g, T0 - Date.now() + 3 * HOUR + 20 * MIN);
    await H.until(async () => /FINAL|Results/.test(await H.text(S.page)), 30000);
    await H.until(() => H.has(S.page, '[data-tab="results"]'), 40000);
    await H.sleep(3000);
    await tab(S, 'results'); await capture(S, `${sport}-final-results`, { wait: 1500 });
  } finally { await S.close(); }
  return S;
}

/** (1.70.12 (p)) The Periods box: a reading before the tip, then the game at each moment the box changes (its clock and score set). */
async function periodsScenario(B, device, sport, id) {
  const [a, h] = FX.TEAMS[sport], g = FX.makeGame({ sport, id, away: a, home: h, T0 });
  const S = await H.session(B, { device, games: [g], store: { settings: SETTINGS, exSeen: { agree: Date.now() - 2 * 3600e3 } } });
  const toBox = () => H.inRoot(S.page, r => { const e = r.querySelector('.best.prd'); if (!e) return false; e.scrollIntoView({ block: 'center' }); return true; }); // (the box in the middle of the list — clear of the sticky tabs)
  try {
    S.latency = 300; await S.open(g, 0);
    await H.until(async () => !!S.store[`pred:${sport}:${id}`], 90000); await waitIdle(S); await H.sleep(1500);
    await tab(S, 'team'); await H.sleep(500); await toBox(); await capture(S, `${sport}-periods-pre`);
    if (sport === 'nba' && wanted('nba-periods-open', device)) { // (stage 2c: the 2nd half's row tapped open — its lines as cards; folded again after, so the later views are as before)
      const tap = () => H.inRoot(S.page, r => { const b = r.querySelector('.prd button[data-act="prdRow"]'); if (b) b.click(); return !!b; });
      await tap(); await H.sleep(900); await toBox(); await capture(S, 'nba-periods-open'); await tap(); await H.sleep(600);
    }
    const at = (live, mins, name) => async () => { g.phase = 'live'; g.live = live; await S.open(g, T0 - Date.now() + mins * MIN); await H.until(async () => /LIVE/.test(await H.text(S.page)), 30000); await H.sleep(3000); await waitIdle(S, 90000); await H.sleep(1500); await tab(S, 'team'); await H.sleep(1200); if (!(await toBox())) console.log(`   (${name}: no Periods box to scroll to)`); await capture(S, name); };
    const steps = sport === 'nba' ? [[{ period: 1, min: 7, sec: 0, a: 12, h: 14 }, 8, 'nba-periods-q1'], [{ period: 2, min: 0, sec: 0, a: 56, h: 60 }, 40, 'nba-periods-half'], [{ period: 3, min: 0, sec: 0, a: 84, h: 90 }, 75, 'nba-periods-q3']]
      : [[{ period: 1, min: 12, sec: 0, a: 15, h: 13 }, 12, 'ncaam-periods-h1'], [{ period: 1, min: 0, sec: 0, a: 33, h: 36 }, 45, 'ncaam-periods-half']];
    for (const [live, mins, name] of steps) if (wanted(name, device)) await at(live, mins, name)();
  } finally { await S.close(); }
  return S;
}
async function nokeyScenario(B, device) {
  const [a, h] = FX.TEAMS.nba.slice(2, 4), g = FX.makeGame({ sport: 'nba', id: 880050, away: a, home: h, T0 });
  const S = await H.session(B, { device, games: [g], store: { settings: { ...SETTINGS, apiKey: '' } } });
  try {
    await S.open(g, 0); await H.until(async () => /model|Before|free look|key/i.test(await H.text(S.page)), 30000); await H.sleep(6000); await capture(S, 'nokey-freelook', { wait: 2000 });
    if (wanted('nokey-freelook-live', device)) { // (the same game in play — the page's clock 70 minutes past the start: the free look's "Model from here")
      g.phase = 'live'; await S.open(g, T0 - Date.now() + 70 * MIN);
      await H.until(async () => /Model from here/.test(await H.text(S.page)), 60000); await H.sleep(3000);
      await capture(S, 'nokey-freelook-live', { wait: 2000 });
    }
  } finally { await S.close(); }
  return S;
}
/** (1.74.0) 🔍's search page, from wherever the panel is: 🔍 comes back to the page last left in the tab, ‹ from it is the search. */
const toSearch = async S => { for (let i = 0; i < 8 && !(await H.has(S.page, '[data-view="sx"] [data-act="sxPick"]')); i++) { if (await H.has(S.page, '[data-view="hm"]')) { await H.inRoot(S.page, r => { const f = r.querySelector('[data-sx]'); f.blur(); f.focus(); }); await H.sleep(700); continue; } /* (1.81.0: 🔍 opens on the main screen — a tap in the field, the search's own first page) */ await H.click(S.page, (await H.has(S.page, '[data-view="sx"]')) ? '[data-act="sxClose"]' : '[data-act="sxOpen"]'); await H.sleep(700); } };
/** (1.81.0) Somebody opened from the search's first page: among those looked at last (their "N more" too), else by the name typed — under the main screen's field that page lists tonight's games, the saved and the last alone. */
const pickName = async (S, re) => {
  const hit = (sel, re) => H.inRoot(S.page, (r, [sel, re]) => { const x = new RegExp(re), b = [...r.querySelectorAll(sel)].find(b => !b.classList.contains('sxgt') && x.test((b.innerText || b.textContent || '').replace(/\s+/g, ' '))); if (b) b.click(); return !!b; }, [sel, re.source]);
  if (await hit('[data-act="sxPick"]', re)) return true;
  await H.inRoot(S.page, (r, w) => { const e = r.querySelector('[data-sx]'); e.focus(); e.value = w; e.dispatchEvent(new Event('input', { bubbles: true, composed: true })); }, re.source.replace(/\\/g, ''));
  await H.sleep(700); return H.until(() => hit('[data-act="sxPick"]', re), 6000, 300);
};
/** (1.71.0) The stat explorer (🔍). Three deep games (fixtures.js's deep: true: each side's whole season — game logs, schedules, team boxes
 *  by game, each past game's box and basketball's play feed), every read answered there:
 *  - the NBA game read before its start, a player opened from his prop card (the card's line), a bar tapped, his 1st quarter;
 *  - ‹ back to the panel, 🔍 again: the search page (this game's players and teams, the recent lookup);
 *  - a team: the Against lens, the Game lens's margin; (1.72.0) its 1st quarter's first 6 minutes, his 1st quarter's last 6; the player again with the game on;
 *  - an NHL side's own numbers; a soccer side's both teams to score. */
async function sxScenario(B, device) {
  const T = FX.TEAMS, mk = (sport, id, a, h) => FX.makeGame({ sport, id, away: a, home: h, T0, deep: true });
  const nba = mk('nba', 880401, T.nba[0], T.nba[1]), nhl = mk('nhl', 880402, T.nhl[0], T.nhl[1]), soc = mk('soccer', 880403, T.soccer[0], T.soccer[1]), cbb = mk('ncaam', 880405, T.ncaam[0], T.ncaam[1]);
  const S = await H.session(B, { device, games: [nba, nhl, soc, cbb], store: FIRST_LIST ? { settings: SETTINGS } : { settings: SETTINGS, exSeen: { agree: Date.now() - 2 * 3600e3 } } });
  const sxText = () => H.inRoot(S.page, r => (r.querySelector('[data-view="sx"]') || {}).innerText || '');
  /** the explorer's page as it settles: its text unchanged for 2.5 s (45 s at most) */
  const steady = async (ms = 45000) => { let last = null, since = Date.now(); await H.until(async () => { const t = await sxText(); if (t !== last) { last = t; since = Date.now(); } return !!t && Date.now() - since > 2500; }, ms, 400); };
  const sxGo = async sel => { await H.until(() => H.has(S.page, sel), 10000); /* (1.84.10: a side's stats come with its games: a page still landing has none yet) */ const ok = await H.click(S.page, sel); if (!ok) console.log(`   (the stat explorer: ${sel} not found)`); await H.sleep(300); await steady(); return ok; };
  const team = async (re) => { const ok = await pickName(S, re); if (!ok) console.log(`   (the stat explorer: no team ${re.source} to pick)`); await H.sleep(300); await steady(); };
  const opened = async (g) => { await S.open(g, 0); await H.until(async () => !!S.store[`pred:${g.sport}:${g.id}`], 90000); await waitIdle(S); await H.sleep(1200); await unfold(S); };
  /** a period picked, the 1st quarter where none is named (1.71.3: in the filters' own list; 1.71.2 kept its periods behind "Full ▾") */
  const quarter = async (k = 'q1') => {
    const per = await H.inRoot(S.page, (r, k) => { const e = r.querySelector('select[data-sxf="part"]'); if (!e) return false; e.value = k; e.dispatchEvent(new Event('change', { bubbles: true, composed: true })); return true; }, k);
    if (!per) { await sxGo('[data-act="sxPart"][data-v="open"]'); await sxGo(`[data-act="sxPart"][data-v="${k}"]`); }
    await H.sleep(300); await steady(60000);
  };
  /** (1.74.0) the minutes of the first and the last stretch */
  const minutes = async n => { await H.inRoot(S.page, (r, n) => { const e = r.querySelector('select[data-sxf="mn"]'); if (e) { e.value = String(n); e.dispatchEvent(new Event('change', { bubbles: true, composed: true })); } }, n); await H.sleep(300); await steady(); };
  try {
    S.latency = 300;
    // ---- the NBA game: a player from his prop card
    await opened(nba);
    await tab(S, 'props'); await H.until(() => H.has(S.page, '.sxn'), 20000);
    if (!(await H.click(S.page, '.sxn'))) console.log('   (the stat explorer: no prop card name to tap)');
    await H.sleep(300); await steady();
    await capture(S, 'sx-player', { wait: 1200 });
    const haiku = async name => { if (!wanted(name, device)) return; if (!(await H.until(async () => /· Haiku/.test(await sxText()), 20000, 300))) console.log(`   (${name}: the stand-in's sentence never came)`); await capture(S, name, { wait: 700 }); }; // (1.84.5)
    await haiku('sx-insight'); if (wanted('sx-insight-stat', device)) { await sxGo('[data-act="sxStat"][data-v="reb"]'); await haiku('sx-insight-stat'); await sxGo('[data-act="sxStat"][data-v="pts"]'); }
    if (wanted('sx-player-bar', device)) {
      await H.inRoot(S.page, r => { const L = [...r.querySelectorAll('rect[data-act="sxBar"]')]; const b = L[L.length - 2] || L[0]; if (b) b.dispatchEvent(new MouseEvent('click', { bubbles: true, composed: true })); return !!b; });
      await H.sleep(500); await steady(); await capture(S, 'sx-player-bar', { wait: 800 });
      await H.click(S.page, '[data-act="sxBar"][data-g=""]'); await H.sleep(300);
    }
    await quarter();
    await capture(S, 'sx-player-1q', { wait: 1200 });
    if (wanted('sx-player-1q-late', device) || wanted('sx-stretch-pick', device)) { await sxGo('[data-act="sxCw"][data-v="l"]'); if (wanted('sx-player-1q-late', device)) await capture(S, 'sx-player-1q-late', { wait: 1000 }); if (wanted('sx-stretch-pick', device)) { await sxGo('[data-act="sxStat"][data-v="pts"]'); await H.until(() => H.has(S.page, '[data-sxp="cp"] .sxstl'), 20000).catch(() => {}); await capture(S, 'sx-stretch-pick', { wait: 2500 }); } await sxGo('[data-act="sxCw"][data-v="full"]'); } // (1.72.0: the period by the clock)
    if (wanted('sx-player-1q-3m', device)) { await minutes(3); await sxGo('[data-act="sxCw"][data-v="f"]'); await capture(S, 'sx-player-1q-3m', { wait: 1000 }); await sxGo('[data-act="sxCw"][data-v="full"]'); await minutes(6); } // (1.74.0)
    if (wanted('sx-player-1q-szn', device)) { await sxGo('[data-act="sxWin"][data-v="szn"]'); await capture(S, 'sx-player-1q-szn', { wait: 1000 }); await sxGo('[data-act="sxWin"][data-v="l10"]'); } // (1.73.0)
    if (wanted('sx-player-last5', device)) { await quarter('g:l'); await capture(S, 'sx-player-last5', { wait: 1000 }); await quarter(); } // (1.74.0)
    if (wanted('sx-player-ot', device)) { await quarter('ot'); await capture(S, 'sx-player-ot', { wait: 1000 }); await quarter(); } // (1.74.0)
    if (wanted('sx-player-opp', device)) { // (1.73.0: the fourth in the list — All, the next game's side, then every side by name)
      await quarter('full'); await H.inRoot(S.page, r => { const e = r.querySelector('select[data-sxf="opp"]'); if (!e) return; e.value = (e.options[3] || e.options[1]).value; e.dispatchEvent(new Event('change', { bubbles: true, composed: true })); }); await H.sleep(300); await steady(); await capture(S, 'sx-player-opp', { wait: 1000 });
    }
    if (wanted('sx-player-wo', device)) { // (1.74.0: every game again, then the first teammate in the list)
      await quarter('full'); await H.inRoot(S.page, r => { const e = r.querySelector('select[data-sxf="opp"]'); if (e && e.value !== 'all') { e.value = 'all'; e.dispatchEvent(new Event('change', { bubbles: true, composed: true })); } }); await H.sleep(300); await steady();
      await sxGo('[data-act="sxWo"][data-v="open"]'); await sxGo('.sxtm [data-act="sxWo"]'); await capture(S, 'sx-player-wo', { wait: 1000 }); await sxGo('.sxaf [data-act="sxWo"]');
    }
    await quarter('full'); // (1.74.0: the last period is kept from page to page — the next views are of whole games, whichever were built before them)
    // ---- back to the panel, then 🔍: the search page
    await H.click(S.page, '[data-act="sxClose"]'); await H.sleep(600);
    await toSearch(S); await steady();
    await capture(S, 'sx-search', { wait: 1000 });
    if (wanted('sx-search-proj', device)) { // (1.72.0: his page with no card behind it)
      const P = nba.players.find(p => p.teamId === T.nba[1].id) || nba.players[0]; await team(new RegExp(`${P.firstName} ${P.lastName}`)); await capture(S, 'sx-search-proj', { wait: 1000 });
      await toSearch(S); await steady();
    }
    // ---- a team: Against, then the Game lens's margin
    await team(new RegExp(T.nba[1].name));
    if (wanted('sx-team-players', device)) { if (await H.has(S.page, '[data-act="sxPl"]')) { await sxGo('[data-act="sxPl"]'); await capture(S, 'sx-team-players', { wait: 1000 }); await sxGo('.sdq[data-act="sxCalX"]'); } } // (1.73.0; 1.90.0: in the sheet)
    if (wanted('sx-game-players', device)) { await sxGo('[data-act="sxScope"][data-v="both"]'); await sxGo('[data-act="sxPl"]'); await capture(S, 'sx-game-players', { wait: 1000 }); await sxGo('.sdq[data-act="sxCalX"]'); } // (1.90.0)
    await sxGo('[data-act="sxScope"][data-v="allow"]'); await capture(S, 'sx-team-against', { wait: 1000 });
    await sxGo('[data-act="sxScope"][data-v="own"]'); await sxGo('[data-act="sxStat"][data-v="mar"]'); await capture(S, 'sx-team-margin', { wait: 1000 });
    if (wanted('sx-team-marks', device)) { await sxGo('[data-act="sxWin"][data-v="l15"]'); await H.inRoot(S.page, r => { const e = [...r.querySelectorAll('.sxlog tr')].find(x => x.querySelector('.sxmk')); const b = e && e.querySelector('button'); if (b) b.click(); }); await H.sleep(300); await steady(); await capture(S, 'sx-team-marks', { wait: 1000 }); await sxGo('[data-act="sxWin"][data-v="l10"]'); } // (1.74.0)
    if (wanted('sx-team-win', device)) { await sxGo('[data-act="sxStat"][data-v="win"]'); await capture(S, 'sx-team-win', { wait: 1000 }); } // (1.71.3)
    if (wanted('sx-team-first5', device)) { await sxGo('[data-act="sxScope"][data-v="both"]'); await quarter('g:f'); await capture(S, 'sx-team-first5', { wait: 1000 }); await quarter('full'); } // (1.74.0)
    if (wanted('sx-team-1q-early', device)) { // (1.72.0)
      await sxGo('[data-act="sxScope"][data-v="own"]'); await sxGo('[data-act="sxStat"][data-v="pts"]'); await quarter();
      await sxGo('[data-act="sxCw"][data-v="f"]'); await capture(S, 'sx-team-1q-early', { wait: 1000 });
    }
    const MISS = ['miss-report', 'miss-list', 'miss-card', 'miss-card-live'];
    if (['sx-player-live', 'sx-players-live', 'sx-player-foul', 'sx-player-final', 'sx-insight-live', ...MISS].some(v => wanted(v, device))) { // (1.72.0: the same game in play, read before its start — the page's clock 70 minutes past it)
      nba.phase = 'live'; await S.open(nba, T0 - Date.now() + 70 * MIN); await H.sleep(4000); await waitIdle(S); await unfold(S);
      await tab(S, 'props'); await H.until(() => H.has(S.page, '.sxn'), 30000); await H.click(S.page, '.sxn'); await H.sleep(300); await steady(); if (wanted('sx-player-live', device)) await capture(S, 'sx-player-live', { wait: 1200 }); await haiku('sx-insight-live');
      if (wanted('sx-players-live', device)) { for (const [i, p] of nba.players.entries()) p._val = 3.4 - 0.3 * i; await sxGo('[data-act="sxPl"]'); await sxGo('[data-act="sxCalS"][data-v="r"]'); await capture(S, 'sx-players-live', { wait: 1000 }); await sxGo('.sdq[data-act="sxCalX"]'); } // (1.90.0)
      if (wanted('sx-player-foul', device)) { // (1.73.0: six fouls on him, late in the 4th)
        const n1 = await H.inRoot(S.page, r => (r.querySelector('.sxn1 b') || {}).innerText || ''), P = nba.players.find(p => n1.includes(p.firstName) && n1.includes(p.lastName)), l0 = nba.live; if (P) P._pf = 6; nba.live = { period: 4, min: 3, sec: 30, a: 88, h: 93 };
        await H.until(async () => /Fouled out/.test(await sxText()), 40000); await capture(S, 'sx-player-foul', { wait: 800 }); if (P) delete P._pf; nba.live = l0;
      }
      const toMiss = async (name, sel, o = {}) => { const ok = await H.until(() => H.has(S.page, sel), 60000); if (!ok) return console.log(`   (${name}: no ${sel} on the page)`); await H.inRoot(S.page, (r, s) => { r.querySelector(s).scrollIntoView({ block: 'center' }); return true; }, sel); await capture(S, name, { wait: 700, ...o }); };
      if (MISS.some(v => wanted(v, device))) for (const p of nba.players) p._cold = 0.15;
      if (wanted('miss-card-live', device)) { nba.live = { period: 3, min: 2, sec: 30, a: 78, h: 83 }; await H.click(S.page, '[data-act="sxClose"]'); await H.sleep(500); await tab(S, 'props'); await toMiss('miss-card-live', '.rpnc'); await H.click(S.page, '.sxn'); await H.sleep(500); await steady(); }
      if (['miss-report', 'miss-list', 'miss-card'].some(v => wanted(v, device))) {
        nba.phase = 'final'; await H.until(async () => /Final:/.test(await sxText()), 90000); await H.sleep(1500); await H.click(S.page, '[data-act="rpnPage"]'); if (wanted('miss-report', device)) await toMiss('miss-report', '.rpnb');
        await H.click(S.page, '[data-act="sxClose"]'); await H.sleep(500); await tab(S, 'props'); if (wanted('miss-card', device)) await toMiss('miss-card', '.rpnc'); await H.click(S.page, '[data-act="diag"]'); await H.sleep(500); if (wanted('miss-list', device)) await toMiss('miss-list', '.rpnd');
      }
      if (wanted('sx-player-final', device)) { nba.phase = 'final'; await H.until(async () => /Final:/.test(await sxText()) && !/being read/.test(await sxText()), 90000); await capture(S, 'sx-player-final', { wait: 1500 }); } // (1.73.0)
      nba.phase = 'pre';
    }
    if (wanted('sx-cbb-1h-live', device)) { // ---- (1.73.0; the owner, Dec 23 2026: "a cbb game on a total points 1h and it doesnt show the now bar")
      cbb.phase = 'live'; cbb.live = { period: 1, min: 8, sec: 12, a: 24, h: 29 }; await S.open(cbb, T0 - Date.now() + 25 * MIN); await H.sleep(4000); await waitIdle(S); await unfold(S);
      await toSearch(S); await steady(); await team(new RegExp(T.ncaam[1].name)); await sxGo('[data-act="sxScope"][data-v="both"]'); await sxGo('[data-act="sxStat"][data-v="tot"]'); await quarter('h1'); await capture(S, 'sx-cbb-1h-live', { wait: 1000 }); cbb.phase = 'pre';
    }
    // ---- an NHL side's own numbers
    if (['sx-team-for', 'sx-insight-side', 'sx-nhl-3p-late', 'sx-team-goals-nhl', 'sx-team-so', 'sx-team-win-nhl', 'sx-player-so'].some(v => wanted(v, device))) { await opened(nhl); await toSearch(S); await steady(); await team(new RegExp(T.nhl[0].name)); await capture(S, 'sx-team-for', { wait: 1000 }); await haiku('sx-insight-side');
      if (wanted('sx-nhl-3p-late', device)) { await quarter('p3'); await sxGo('[data-act="sxCw"][data-v="l"]'); await capture(S, 'sx-nhl-3p-late', { wait: 1000 }); await quarter('full'); }
      if (wanted('sx-team-win-nhl', device)) { await sxGo('[data-act="sxScope"][data-v="own"]'); await sxGo('[data-act="sxStat"][data-v="win"]'); await capture(S, 'sx-team-win-nhl', { wait: 1000 }); await sxGo('[data-act="sxScope"][data-v="own"]'); }
      if (['sx-team-goals-nhl', 'sx-team-so', 'sx-player-so'].some(v => wanted(v, device))) { await sxGo('[data-act="sxStat"][data-v="g"]'); await capture(S, 'sx-team-goals-nhl', { wait: 1000 }); await sxGo('.sxjp [data-act="sxSo"][data-v=""]'); await capture(S, 'sx-team-so', { wait: 1500 }); if (wanted('sx-player-so', device)) { await sxGo('[data-act="sxLk"][data-so="g"]'); await capture(S, 'sx-player-so', { wait: 1500 }); } } } // (1.74.0)
    // ---- a soccer side: both teams to score
    if (wanted('sx-soccer-team', device) || wanted('sx-soccer-2h-late', device)) { await opened(soc); await toSearch(S); await steady(); await team(new RegExp(T.soccer[1].name)); await sxGo('[data-act="sxScope"][data-v="both"]'); await sxGo('[data-act="sxStat"][data-v="btts"]'); await capture(S, 'sx-soccer-team', { wait: 1000 });
      if (wanted('sx-soccer-2h-late', device)) { await sxGo('[data-act="sxScope"][data-v="own"]'); await quarter('h2'); await sxGo('[data-act="sxCw"][data-v="l"]'); await capture(S, 'sx-soccer-2h-late', { wait: 1000 }); } } // (1.72.0)
  } finally { await S.close(); }
  return S;
}

/** (feedback batch, Dec 27 2026) Nobody met yet: an NBA game whose two sides never met. */
async function sxczScenario(B, device, few) {
  const T = FX.TEAMS.nba, at = Date.now() - 3600e3, g = FX.makeGame({ sport: 'nba', id: few ? 880501 : 880471, away: T[0], home: T[1], T0, deep: true, unmet: !few }), p = g.players.find(x => x.teamId === g.a.id), who = [{ k: 'p', sp: 'nba', id: String(p.id), n: `${p.firstName} ${p.lastName}`, key: g.a.key, tid: String(g.a.id), at }, { k: 't', sp: 'nba', id: String(g.a.id), n: g.a.name, key: g.a.key, tid: String(g.a.id), at }];
  const S = await H.session(B, { device, games: [g], store: { settings: { ...SETTINGS, auto: false }, sxRecent: who, exSeen: { agree: at, sx: at } } });
  const sxText = () => H.inRoot(S.page, r => (r.querySelector('[data-view="sx"]') || {}).innerText || ''), steady = async (ms = 45000) => { let last = null, since = Date.now(); await H.until(async () => { const t = await sxText(); if (t !== last) { last = t; since = Date.now(); } return !!t && Date.now() - since > 2500; }, ms, 400); }, w = n => wanted(n, device);
  const open = async x => { await toSearch(S); await steady(); if (!(await H.clickText(S.page, '[data-act="sxPick"]', new RegExp(x.n)))) console.log(`   (closest: no recent lookup ${x.n})`); await H.sleep(300); await steady(); }, h2h = () => H.click(S.page, '[data-act="sxWin"][data-v="h2h"]');
  try {
    S.latency = 200; await S.open(g, 0); await H.until(() => H.has(S.page, '[data-act="sxOpen"]'), 30000); await H.sleep(1200); await unfold(S);
    if (few && ['', '-h2h'].some(x => w(`sx-closest-few${x}`))) { await open(who[0]); await H.until(async () => /≈ LKP/.test(await sxText()), 30000); await steady(); await h2h(); await steady(); if (w('sx-closest-few-h2h')) await capture(S, 'sx-closest-few-h2h', { wait: 900 }); await H.click(S.page, '[data-act="sxWin"][data-v="like"]'); await steady(); if (w('sx-closest-few')) await capture(S, 'sx-closest-few', { wait: 900 }); }
    if (!few && ['', '-wait', '-down', '-tile'].some(x => w(`sx-closest${x}`))) {
      if (w('sx-closest-tile')) { await open(who[0]); await H.until(async () => /≈ LKP/.test(await sxText()), 30000); await steady(); await capture(S, 'sx-closest-tile', { wait: 900 }); await H.click(S.page, '[data-act="sxClose"]'); await H.sleep(400); } await open(who[0]); S.slow = x => (w('sx-closest-wait') && /^\/teams\/\d+\/sport\/nba\/seasonfeed/.test(x) ? 1500 : 0); await h2h(); if (w('sx-closest-wait')) { await H.sleep(2200); await capture(S, 'sx-closest-wait', { wait: 0 }); } S.slow = null; await H.until(async () => /almost the same way|close enough to stand in/.test(await sxText()), 30000); await steady();
      if (w('sx-closest')) await capture(S, 'sx-closest', { wait: 900 }); if (w('sx-closest-down')) { for (const k of ['g', 'l']) if (!(await H.has(S.page, `[data-act="sxWhF"][data-v="${k}"][aria-expanded="true"]`))) await H.click(S.page, `[data-act="sxWhF"][data-v="${k}"]`); await H.sleep(300); await capture(S, 'sx-closest-down', { wait: 900, scroll: /^When it came in|^How .* came in/ }); }
    }
    if (!few && w('sx-closest-side')) { await open(who[1]); await h2h(); await H.until(async () => /almost the same way|close enough to stand in/.test(await sxText()), 30000); await steady(); await capture(S, 'sx-closest-side', { wait: 900 }); }
  } finally { await S.close(); }
  return S;
}
/** (1.84.35) Players early in a season, from the recent lookups: a season of 14 games and one of 4 (fixtures.js' short), three meetings with tonight's side last season, out of the oldest. Nothing read by Claude. */
async function sxbScenario(B, device) {
  const T = FX.TEAMS.nba, at = Date.now() - 3600e3, mk = (id, short) => { const g = FX.makeGame({ sport: 'nba', id, away: T[short > 9 ? 0 : 2], home: T[short > 9 ? 1 : 3], T0, deep: true, short }); g.sat = g.players.filter(p => p.teamId === g.a.id)[1].id; return g; }, G = [mk(880461, 14), mk(880462, 4)];
  const who = g => { const p = g.players.find(x => x.id === g.sat); return { k: 'p', sp: 'nba', id: String(p.id), n: `${p.firstName} ${p.lastName}`, key: g.a.key, tid: String(g.a.id), at }; }, S = await H.session(B, { device, games: G, store: { settings: { ...SETTINGS, auto: false }, sxRecent: G.map(who), exSeen: { agree: Date.now() - 2 * 3600e3 } } });
  const sxText = () => H.inRoot(S.page, r => (r.querySelector('[data-view="sx"]') || {}).innerText || ''), steady = async (ms = 45000) => { let last = null, since = Date.now(); await H.until(async () => { const t = await sxText(); if (t !== last) { last = t; since = Date.now(); } return !!t && Date.now() - since > 2500; }, ms, 400); };
  const open = async g => { await toSearch(S); await steady(); const n = who(g).n; if (!(await pickName(S, new RegExp(n)))) console.log(`   (both seasons: no recent lookup ${n})`); };
  try {
    S.latency = 300; await S.open(G[0], 0); await H.until(() => H.has(S.page, '[data-act="sxOpen"]'), 30000); await H.sleep(1200); await unfold(S);
    if (['sx-both', 'sx-both-early', 'sx-both-h2h'].some(n => wanted(n, device))) {
      S.slow = p => (/^\/players\/\d+\/sport\/nba\/seasonfeed\?season=2025/.test(p) ? 9000 : 0); await open(G[0]); if (wanted('sx-both-early', device)) { await H.sleep(4500); await capture(S, 'sx-both-early', { wait: 0 }); } S.slow = null; await H.until(async () => / last\b/.test(await sxText()) && !/… last/.test(await sxText()), 20000); await steady();
      await capture(S, 'sx-both', { wait: 900 }); if (wanted('sx-both-h2h', device)) { await H.click(S.page, '[data-act="sxWin"][data-v="h2h"]'); await H.sleep(300); await steady(); await capture(S, 'sx-both-h2h', { wait: 900 }); }
    }
    if (wanted('sx-both-few', device)) { await open(G[1]); await H.sleep(300); await steady(); await capture(S, 'sx-both-few', { wait: 900 }); }
  } finally { await S.close(); }
  return S;
}
/** (1.84.46) An older season counted, and one left out: three players from the recent lookups, their season before last (fixtures.js' old) as this one, or a third of it (rise). Nothing read by Claude. */
async function sxoldScenario(B, device) {
  const T = FX.TEAMS.nba, at = Date.now() - 3600e3, mk = (id, o, i, up) => { const g = FX.makeGame({ sport: 'nba', id, away: T[o.x], home: T[o.x + 1], T0, deep: true, old: true, short: o.short }), p = g.players.filter(x => x.teamId === g.a.id)[i]; g.who = p; if (up) { g.rise = p.id; g.riseY = up; } return g; }, G = [mk(880471, { x: 0, short: 21 }, 2), mk(880472, { x: 2, short: 21 }, 1, 2024), mk(880473, { x: 4, short: 14 }, 1, 2025)];
  const who = g => ({ k: 'p', sp: 'nba', id: String(g.who.id), n: `${g.who.firstName} ${g.who.lastName}`, key: g.a.key, tid: String(g.a.id), at }), S = await H.session(B, { device, games: G, store: { settings: { ...SETTINGS, auto: false }, sxRecent: G.map(who), exSeen: { agree: Date.now() - 2 * 3600e3 } } });
  const sxText = () => H.inRoot(S.page, r => (r.querySelector('[data-view="sx"]') || {}).innerText || ''), steady = async (ms = 45000) => { let last = null, since = Date.now(); await H.until(async () => { const t = await sxText(); if (t !== last) { last = t; since = Date.now(); } return !!t && Date.now() - since > 2500; }, ms, 400); };
  try {
    S.latency = 300; await S.open(G[0], 0); await H.until(() => H.has(S.page, '[data-act="sxOpen"]'), 30000); await H.sleep(1200); await unfold(S);
    for (const [v, g] of [['sx-old-in', G[0]], ['sx-old-out', G[1]], ['sx-old-season', G[2]]]) { if (!wanted(v, device)) continue; await toSearch(S); await steady(); if (!(await pickName(S, new RegExp(who(g).n)))) console.log(`   (older seasons: no recent lookup ${who(g).n})`); await H.sleep(300); await steady(); if (v !== 'sx-old-season') { await H.click(S.page, '[data-act="sxWin"][data-v="h2h"]'); await H.sleep(300); await steady(); } await capture(S, v, { wait: 900 }); }
  } finally { await S.close(); }
  return S;
}
/** (1.71.3) The stat explorer in the other sports: a made-up NFL game read, its receiver opened from his receiving-yards card, its kicker and three
 *  who play alone (a golfer, a fighter, a tennis player — fixtures.js's SOLO) from the recent lookups, which this session starts with. The bar
 *  is 55% here: the stand-in says a receiver's yards at about 58%. */
async function sxsScenario(B, device) {
  const T = FX.TEAMS.nfl, nfl = FX.makeGame({ sport: 'nfl', id: 880404, away: T[0], home: T[1], T0, deep: true }), at = Date.now() - 3600e3, K = nfl.players.find(p => p.teamId === T[1].id && p.position === 'K');
  const sxRecent = [{ k: 'p', sp: 'nfl', id: String(K.id), n: `${K.firstName} ${K.lastName}`, key: T[1].key, tid: String(T[1].id), at }, { k: 'p', sp: 'golf', id: String(FX.SOLO.golf.id), n: FX.SOLO.golf.n, at }, { k: 't', sp: 'ufc', id: String(FX.SOLO.ufc.id), n: FX.SOLO.ufc.n, key: FX.SOLO.ufc.key, at }, { k: 'p', sp: 'tennis', id: String(FX.SOLO.tennis.id), n: FX.SOLO.tennis.n, at }];
  const S = await H.session(B, { device, games: [nfl], store: { settings: { ...SETTINGS, minConf: 55 }, sxRecent, ...(FIRST_LIST ? {} : { exSeen: { agree: Date.now() - 2 * 3600e3 } }) } });
  const sxText = () => H.inRoot(S.page, r => (r.querySelector('[data-view="sx"]') || {}).innerText || '');
  const steady = async (ms = 45000) => { let last = null, since = Date.now(); await H.until(async () => { const t = await sxText(); if (t !== last) { last = t; since = Date.now(); } return !!t && Date.now() - since > 2500; }, ms, 400); };
  const sxGo = async sel => { await H.until(() => H.has(S.page, sel), 10000); /* (1.84.10: a side's stats come with its games: a page still landing has none yet) */ const ok = await H.click(S.page, sel); if (!ok) console.log(`   (the stat explorer: ${sel} not found)`); await H.sleep(300); await steady(); return ok; };
  const recent = async n => { await toSearch(S); await steady(); const ok = await pickName(S, new RegExp(n)); if (!ok) console.log(`   (the stat explorer: no recent lookup ${n})`); await H.sleep(300); await steady(); };
  try {
    S.latency = 300;
    await S.open(nfl, 0); await H.until(async () => !!S.store['pred:nfl:880404'], 90000); await waitIdle(S); await H.sleep(1200); await unfold(S);
    await tab(S, 'props'); await H.until(() => H.has(S.page, '.sxn'), 20000);
    const ok = await H.inRoot(S.page, r => { const L = [...r.querySelectorAll('.sxn')], b = L.find(x => { let e = x; for (let i = 0; e && i < 5; i++, e = e.parentElement) if (/Receiving Yards/.test(e.innerText || '')) return (e.innerText || '').length < 900; return false; }); if (b) b.click(); return !!b; });
    if (!ok) console.log('   (the stat explorer: no receiving-yards card to tap)');
    await H.sleep(300); await steady(); await capture(S, 'sx-nfl-wr', { wait: 1200 });
    if (wanted('sx-nfl-k', device)) { await recent(`${K.firstName} ${K.lastName}`); await capture(S, 'sx-nfl-k', { wait: 1000 }); }
    if (wanted('sx-nfl-4q-late', device)) { // (1.72.0: a side, from the search page's own list of the game on screen)
      await toSearch(S); await steady(); if (!(await pickName(S, new RegExp(T[1].name)))) console.log(`   (the stat explorer: no team ${T[1].name} to pick)`); await H.sleep(300); await steady();
      await sxGo('[data-act="sxScope"][data-v="own"]'); await sxGo('[data-act="sxStat"]'); /* (its points: the page opens on the first card tonight's reading has of the side) */
      await H.inRoot(S.page, r => { const e = r.querySelector('select[data-sxf="part"]'); if (e) { e.value = 'q4'; e.dispatchEvent(new Event('change', { bubbles: true, composed: true })); } return !!e; }); await H.sleep(300); await steady(60000);
      await sxGo('[data-act="sxCw"][data-v="l"]'); await capture(S, 'sx-nfl-4q-late', { wait: 1000 });
    }
    if (wanted('sx-golf', device)) { await recent(FX.SOLO.golf.n); await sxGo('[data-act="sxStat"][data-v="fin"]'); await sxGo('[data-act="sxSide"][data-v="u"]'); await capture(S, 'sx-golf', { wait: 1000 }); }
    if (wanted('sx-ufc', device)) { await recent(FX.SOLO.ufc.n); await sxGo('[data-act="sxScope"][data-v="both"]'); await sxGo('[data-act="sxStat"][data-v="rds"]'); await capture(S, 'sx-ufc', { wait: 1000 }); }
    if (wanted('sx-tennis', device)) { await recent(FX.SOLO.tennis.n); await sxGo('[data-act="sxScope"][data-v="both"]'); await sxGo('[data-act="sxStat"][data-v="tg"]'); await capture(S, 'sx-tennis', { wait: 1000 }); }
  } finally { await S.close(); }
  return S;
}

/** (1.75.0) The stat explorer's Stats page: four deep games open to the search page's recent lookups (nothing read by Claude), each player or side picked from them, Stats tapped once — the
 *  next ones open on it by themselves. */
const SX_ST = n => (n === 'sx-stats-player' ? [n, 'sx-stats-player-open', 'sx-stats-player-vs'] : [n]);
async function sxpScenario(B, device, part) { // (part: the panel keeps twelve lookups, so the views come in two sessions)
  const T = FX.TEAMS, mk = (sport, id) => FX.makeGame({ sport, id, away: T[sport][0], home: T[sport][1], T0, deep: true }), G = { nba: mk('nba', 880401), nhl: mk('nhl', 880402), soccer: mk('soccer', 880403), nfl: mk('nfl', 880404), ncaam: mk('ncaam', 880405), wnba: mk('wnba', 880406), mls: FX.makeGame({ sport: 'soccer', id: 880407, away: FX.MLS[1], home: FX.MLS[0], T0, deep: true, mls: true }) }, at = Date.now() - 3600e3;
  const P = (g, pos, i = 0) => { const p = g.players.filter(x => x.teamId === g.h.id && x.position === pos)[i]; return { k: 'p', sp: g.sport, id: String(p.id), n: `${p.firstName} ${p.lastName}`, key: g.h.key, tid: String(g.h.id), at }; }, side = g => ({ k: 't', sp: g.sport, id: String(g.h.id), n: g.h.name, key: g.h.key, tid: String(g.h.id), at }), X = FX.SOLO, solo = (sp, k) => ({ k, sp, id: String(X[sp].id), n: X[sp].n, ...(k === 't' || X[sp].tid ? { key: X[sp].key } : {}), ...(X[sp].tid ? { tid: String(X[sp].tid) } : {}), at });
  const L = [['sx-stats-player', P(G.nba, 'F')], ['sx-stats-team', side(G.nba)], ['sx-stats-nhl-team', side(G.nhl)], ['sx-stats-goalie', P(G.nhl, 'G')], ['sx-stats-qb', P(G.nfl, 'QB')], ['sx-stats-nfl-team', side(G.nfl)], ['sx-stats-soccer', P(G.soccer, 'F')], ['sx-stats-soccer-team', side(G.soccer)], ['sx-stats-mlb', solo('mlb', 'p')], ['sx-stats-mlb-team', { ...solo('mlbT', 't'), sp: 'mlb' }], ['sx-stats-pitcher', { ...solo('mlbP', 'p'), sp: 'mlb' }], ['sx-stats-college', P(G.ncaam, 'F')], ['sx-stats-wnba', P(G.wnba, 'F')], ['sx-stats-mls-team', side(G.mls)], ['sx-stats-tennis', solo('tennis', 'p')], ['sx-stats-golf', solo('golf', 'p')], ['sx-stats-ufc', solo('ufc', 't')]];
  if (part == null) { let S = null; for (let k = 0; k < L.length; k += 12) if (L.slice(k, k + 12).some(([n]) => SX_ST(n).some(v => wanted(v, device)))) S = await sxpScenario(B, device, k); return S; }
  L.splice(0, part); L.splice(12);
  const S = await H.session(B, { device, games: Object.values(G), store: { settings: { ...SETTINGS, auto: false }, sxRecent: L.map(x => x[1]), exSeen: { agree: Date.now() - 2 * 3600e3 } } });
  const sxText = () => H.inRoot(S.page, r => (r.querySelector('[data-view="sx"]') || {}).innerText || '');
  const steady = async (ms = 45000) => { let last = null, since = Date.now(); await H.until(async () => { const t = await sxText(); if (t !== last) { last = t; since = Date.now(); } return !!t && Date.now() - since > 1500; }, ms, 300); };
  const go = async sel => { const ok = await H.click(S.page, sel); if (!ok) console.log(`   (the Stats page: ${sel} not found)`); await H.sleep(250); await steady(); return ok; };
  const top = async sel => { await H.inRoot(S.page, (r, sel) => { const b = r.querySelector('.body'), e = sel && r.querySelector(sel); b.scrollTop = e ? e.getBoundingClientRect().top - b.getBoundingClientRect().top + b.scrollTop - 8 : 0; }, sel || ''); await H.sleep(300); };
  try {
    await S.open(G.nba, 0); await H.until(() => H.has(S.page, '[data-act="sxOpen"]'), 30000); await H.sleep(1200); await unfold(S);
    for (const [name, x] of L) {
      const own = SX_ST(name); if (!own.some(n => wanted(n, device))) continue;
      await toSearch(S); await steady(); const ok = await pickName(S, new RegExp(x.n)); if (!ok) console.log(`   (the Stats page: no recent lookup ${x.n})`); await H.sleep(300); await steady();
      if (!(await H.has(S.page, '[data-act="sxPgV"][data-v="s"].on'))) await go('[data-act="sxPgV"][data-v="s"]'); await top(); await capture(S, name, { wait: 900 });
      if (name !== 'sx-stats-player') continue;
      if (wanted('sx-stats-player-open', device)) { await go('[data-act="sxPgAsk"][data-v="share"]'); await go('[data-act="sxPgAsk"][data-v="how"]'); await go('[data-sc="hi"] .sxpr.g'); await top('[data-sc="hi"]'); await capture(S, 'sx-stats-player-open', { wait: 900 }); }
      if (wanted('sx-stats-player-vs', device)) { await H.inRoot(S.page, r => { const e = r.querySelector('select[data-sxf="opp"]'); if (e && e.options.length > 1) { e.value = e.options[1].value; e.dispatchEvent(new Event('change', { bubbles: true, composed: true })); } }); await H.sleep(300); await steady(); await top(); await capture(S, 'sx-stats-player-vs', { wait: 900 }); }
    }
  } finally { await S.close(); }
  return S;
}

/** (1.91.0) Counts a scorer changed, in "When it came in". */
async function scgScenario(B, device) {
  const T = FX.TEAMS, g = FX.makeGame({ sport: 'nba', id: 880431, away: T.nba[0], home: T.nba[1], T0, deep: true }), p = g.players.filter(x => x.teamId === g.a.id && x.position === 'F')[0], d = FX.deepDips(g, p), who = { k: 'p', sp: 'nba', id: String(p.id), n: `${p.firstName} ${p.lastName}`, key: g.a.key, tid: String(g.a.id), at: Date.now() - 3600e3, l: { stat: 'reb', line: d.line, side: 'o' } };
  const S = await H.session(B, { device, games: [g], store: { settings: { ...SETTINGS, auto: false }, 'hm:sc': d.store, sxRecent: [who], exSeen: { agree: Date.now() - 2 * 3600e3, sx: Date.now() - 2 * 3600e3 } } }), w = n => wanted(n, device);
  const sxText = () => H.inRoot(S.page, r => (r.querySelector('[data-view="sx"]') || {}).innerText || ''), steady = async (ms = 45000) => { let last = null, since = Date.now(); await H.until(async () => { const t = await sxText(); if (t !== last) { last = t; since = Date.now(); } return !!t && Date.now() - since > 1500; }, ms, 300); }, go = async sel => { if (!(await H.click(S.page, sel))) console.log(`   (the changed counts: ${sel} not found)`); await H.sleep(250); await steady(); };
  const top = async sel => { await H.inRoot(S.page, (r, sel) => { const b = r.querySelector('.body'), e = sel && r.querySelector(sel); b.scrollTop = e ? e.getBoundingClientRect().top - b.getBoundingClientRect().top + b.scrollTop - 60 : 0; }, sel || ''); await H.sleep(300); };
  try {
    await S.open(g, 0); await H.until(() => H.has(S.page, '[data-act="sxOpen"]'), 30000); await H.sleep(1200); await unfold(S); await toSearch(S); await steady(); if (!(await H.clickText(S.page, '[data-act="sxPick"]', new RegExp(who.n)))) console.log('   (the changed counts: nobody to open)'); await H.sleep(300); await steady();
    await go('[data-act="sxStat"][data-v="reb"]'); await H.inRoot(S.page, (r, v) => { const e = r.querySelector('.sxln input'); if (!e) return false; e.focus(); e.value = String(v); e.dispatchEvent(new Event('input', { bubbles: true, composed: true })); e.dispatchEvent(new Event('change', { bubbles: true, composed: true })); e.blur(); return true; }, d.line); await H.sleep(600); await steady();
    await H.until(() => H.inRoot(S.page, r => { const h = r.querySelector('.sxwh h3'); return !!h && !/reading/i.test(h.textContent); }), 40000); await steady(); if (await H.inRoot(S.page, r => { const e = r.querySelector('[data-act="sxWhF"][data-v="g"]'); return !!e && e.getAttribute('aria-expanded') !== 'true'; })) await go('[data-act="sxWhF"][data-v="g"]');
    if (w('sx-when-change')) { await top('.sxwh'); await capture(S, 'sx-when-change', { wait: 700 }); } if (w('sx-when-change-under')) { await go('[data-act="sxSide"][data-v="u"]'); await top('.sxwh'); await capture(S, 'sx-when-change-under', { wait: 700 }); await go('[data-act="sxSide"][data-v="o"]'); }
    if (w('sx-when-change-bar')) { await H.inRoot(S.page, (r, id) => { const b = [...r.querySelectorAll('[data-sxp="ch"] rect.hit')].find(x => x.dataset.g === String(id)); if (b) b.dispatchEvent(new MouseEvent('click', { bubbles: true, composed: true })); return !!b; }, d.gids[0]); await H.sleep(300); await steady(); await top('.sxan'); await capture(S, 'sx-when-change-bar', { wait: 700 }); }
  } finally { await S.close(); }
}
/** (1.78.0) The owner's five: when a line came in, a part in front of the whole game, the bars under a mouse, the pictures. */
async function sxaScenario(B, device) {
  const T = FX.TEAMS, mk = (sport, id) => FX.makeGame({ sport, id, away: T[sport][0], home: T[sport][1], T0, deep: true }), G = { nba: mk('nba', 880421), nhl: mk('nhl', 880422), soccer: mk('soccer', 880423), nfl: mk('nfl', 880424) }, at = Date.now() - 3600e3, X = FX.SOLO;
  const P = (g, pos, i = 0) => { const p = g.players.filter(x => x.teamId === g.a.id && x.position === pos)[i]; return { k: 'p', sp: g.sport, id: String(p.id), n: `${p.firstName} ${p.lastName}`, key: g.a.key, tid: String(g.a.id), at }; }, own = sp => ({ k: 'p', sp, id: String(X[sp].id), n: X[sp].n, ...(X[sp].tid ? { key: X[sp].key, tid: String(X[sp].tid) } : {}), at }), who = { nba: P(G.nba, 'F'), side: { k: 't', sp: 'nba', id: String(G.nba.a.id), n: G.nba.a.name, key: G.nba.a.key, tid: String(G.nba.a.id), at }, nhl: P(G.nhl, 'C'), nfl: P(G.nfl, 'WR'), soccer: P(G.soccer, 'F'), mlb: own('mlb'), tennis: own('tennis') };
  const S = await H.session(B, { device, games: Object.values(G), store: { settings: { ...SETTINGS, auto: false }, sxRecent: Object.values(who), exSeen: { agree: Date.now() - 2 * 3600e3, sx: Date.now() - 2 * 3600e3 } } });
  const sxText = () => H.inRoot(S.page, r => (r.querySelector('[data-view="sx"]') || {}).innerText || ''), steady = async (ms = 45000) => { let last = null, since = Date.now(); await H.until(async () => { const t = await sxText(); if (t !== last) { last = t; since = Date.now(); } return !!t && Date.now() - since > 1500; }, ms, 300); };
  const go = async sel => { const ok = await H.click(S.page, sel); if (!ok) console.log(`   (the five: ${sel} not found)`); await H.sleep(250); await steady(); return ok; }, open = async w => { await toSearch(S); await steady(); if (!(await H.clickText(S.page, `[data-act="sxPick"]`, w.k === 't' ? new RegExp(`^\\W*${w.key}\\b|${w.n}`) /* (1.83.6's search page names a side by its key) */ : new RegExp(w.n)))) console.log(`   (the five: no recent lookup ${w.n})`); await H.sleep(300); await steady(); };
  const top = async sel => { await H.inRoot(S.page, (r, sel) => { const b = r.querySelector('.body'), e = sel && r.querySelector(sel); b.scrollTop = e ? e.getBoundingClientRect().top - b.getBoundingClientRect().top + b.scrollTop - 60 : 0; }, sel || ''); await H.sleep(300); };
  const part = async k => { await H.inRoot(S.page, (r, k) => { const e = r.querySelector('select[data-sxf="part"]'); if (e) { e.value = k; e.dispatchEvent(new Event('change', { bubbles: true, composed: true })); } }, k); await H.sleep(300); await steady(); };
  const read = async () => { await H.until(() => H.inRoot(S.page, r => { const h = r.querySelector('.sxwh h3'); return !!h && !/reading/i.test(h.textContent); }), 40000); await steady(); }; // (1.84.2: the card reads by itself — no tap)
  const cards = async () => { for (const k of ['g', 'l']) if (await H.inRoot(S.page, (r, k) => { const e = r.querySelector(`[data-act="sxWhF"][data-v="${k}"]`); return !!e && e.getAttribute('aria-expanded') !== 'true'; }, k)) await go(`[data-act="sxWhF"][data-v="${k}"]`); };
  try {
    await S.open(G.nba, 0); await H.until(() => H.has(S.page, '[data-act="sxOpen"]'), 30000); await H.sleep(1200); await unfold(S);
    const w = n => wanted(n, device);
    if (['sx-when', 'sx-when-under', 'sx-part-nba', 'sx-part-ot', 'sx-when-h2h', 'sx-part-h2h', 'sx-hover'].some(w)) {
      await open(who.nba); await go('[data-act="sxWin"][data-v="l20"]'); await read(); await cards();
      if (w('sx-hover')) { const at = await H.inRoot(S.page, r => { const L = [...r.querySelectorAll('[data-sxp="ch"] rect.hit')], b = L[L.length - 6].getBoundingClientRect(); return [b.x + b.width / 2, b.y + b.height / 2]; }); await S.page.mouse.move(at[0], at[1]); await capture(S, 'sx-hover', { wait: 700 }); await S.page.mouse.move(5, 5); }
      if (w('sx-when')) { await top('.sxwh'); await capture(S, 'sx-when', { wait: 700 }); } if (w('sx-when-under')) { await go('[data-act="sxSide"][data-v="u"]'); await top('.sxwh'); await capture(S, 'sx-when-under', { wait: 700 }); await go('[data-act="sxSide"][data-v="o"]'); } await top();
      if (w('sx-part-nba')) { await part('q1'); await H.inRoot(S.page, r => { const L = [...r.querySelectorAll('[data-sxp="ch"] rect.hit')], b = L[L.length - 2]; if (b) b.dispatchEvent(new MouseEvent('click', { bubbles: true, composed: true })); }); await H.sleep(300); await steady(); await top('[data-sxp="ch"]'); await capture(S, 'sx-part-nba', { wait: 700 }); await top(); }
      if (w('sx-part-ot')) { await part("ot"); await capture(S, 'sx-part-ot', { wait: 700 }); }
      if (w('sx-when-h2h') || w('sx-part-h2h')) { await part('full'); const opp = async i => { await H.inRoot(S.page, (r, i) => { const e = r.querySelector('select[data-sxf="opp"]'); if (!e) return; e.value = e.options[i].value; e.dispatchEvent(new Event('change', { bubbles: true, composed: true })); }, i); await H.sleep(300); await steady(); }; await opp(1); await opp(await H.inRoot(S.page, r => { const e = r.querySelector('select[data-sxf="opp"]'), n = o => +(/(\d+)\D*$/.exec(o.text) || [])[1] || 0, L = [...e.options]; return L.indexOf(L.slice(1).sort((a, b) => n(b) - n(a))[0]); })) /* (the one met most over the two seasons) */; await read(); await cards(); await top('.sxwh'); if (w('sx-when-h2h')) await capture(S, 'sx-when-h2h', { wait: 700 }); await top(); if (w('sx-part-h2h')) { await part('q1'); await H.inRoot(S.page, r => { const b = r.querySelector('[data-sxp="ch"] rect.hit'); if (b) b.dispatchEvent(new MouseEvent('click', { bubbles: true, composed: true })); }); await H.sleep(300); await steady(); await capture(S, 'sx-part-h2h', { wait: 700 }); } }
    }
    if (['sx-when-side', 'sx-part-side'].some(w)) { await open(who.side); await go('[data-act="sxStat"][data-v="mar"]'); if (w('sx-when-side')) { await read(); await cards(); await top('.sxwh'); await capture(S, 'sx-when-side', { wait: 700 }); await top(); } if (w('sx-part-side')) { await part('q1'); await capture(S, 'sx-part-side', { wait: 700 }); } }
    for (const [k, st, pt] of [['nhl', 'sog', 'p1'], ['nfl', '', 'h1'], ['soccer', '', 'h1'], ['mlb', '', ''], ['tennis', '', '']]) {
      if (!w(`sx-when-${k}`) && !(pt && w(`sx-part-${k}`))) continue; await open(who[k]); if (st) await go(`[data-act="sxStat"][data-v="${st}"]`); if (k !== 'nfl' && k !== 'tennis') await go('[data-act="sxWin"][data-v="l20"]');
      if (w(`sx-when-${k}`)) { await read(); await cards(); await top('.sxwh'); await capture(S, `sx-when-${k}`, { wait: 700 }); await top(); } if (pt && w(`sx-part-${k}`)) { await part(pt); await capture(S, `sx-part-${k}`, { wait: 700 }); }
    }
  } finally { await S.close(); }
  return S;
}

/** (feedback batch, Dec 27 2026) The supporting stats: made and missed, a quarter's own numbers before and after his tap, whom the assists went to. The games' feeds are as full as Real's (`whole`). */
async function sxsupScenario(B, device) {
  const T = FX.TEAMS, G = Object.fromEntries([['nba', 880421], ['nhl', 880422], ['soccer', 880423], ['nfl', 880424]].map(([sport, id]) => [sport, FX.makeGame({ sport, id, away: T[sport][0], home: T[sport][1], T0, deep: true, whole: true })])), at = Date.now() - 3600e3;
  const P = (sp, pos) => { const g = G[sp], p = g.players.filter(x => x.teamId === g.a.id && x.position === pos)[0]; return { k: 'p', sp, id: String(p.id), n: `${p.firstName} ${p.lastName}`, key: g.a.key, tid: String(g.a.id), at }; }, who = { nba: P('nba', 'F'), side: { k: 't', sp: 'nba', id: String(G.nba.a.id), n: G.nba.a.name, key: G.nba.a.key, tid: String(G.nba.a.id), at }, nhl: P('nhl', 'C'), nfl: P('nfl', 'QB'), soccer: P('soccer', 'F') };
  const S = await H.session(B, { device, games: Object.values(G), store: { settings: { ...SETTINGS, auto: false }, sxRecent: Object.values(who), exSeen: { agree: at, sx: at } } });
  const sxText = () => H.inRoot(S.page, r => (r.querySelector('[data-view="sx"]') || {}).innerText || ''), steady = async (ms = 45000) => { let last = null, since = Date.now(); await H.until(async () => { const t = await sxText(); if (t !== last) { last = t; since = Date.now(); } return !!t && Date.now() - since > 1500; }, ms, 300); };
  const go = async sel => { const ok = await H.click(S.page, sel); if (!ok) console.log(`   (supporting stats: ${sel} not found)`); await H.sleep(250); await steady(); return ok; }, open = async w => { await toSearch(S); await steady(); if (!(await H.clickText(S.page, '[data-act="sxPick"]', w.k === 't' ? new RegExp(`^\\W*${w.key}\\b|${w.n}`) : new RegExp(w.n)))) console.log(`   (supporting stats: no recent lookup ${w.n})`); await H.sleep(300); await steady(); };
  const part = async k => { await H.inRoot(S.page, (r, k) => { const e = r.querySelector('select[data-sxf="part"]'); if (e) { e.value = k; e.dispatchEvent(new Event('change', { bubbles: true, composed: true })); } }, k); await H.sleep(300); await steady(); }, tap = () => go('[data-act="sxSdp"]');
  const shot = async n => { await H.inRoot(S.page, r => { const b = r.querySelector('.body'), e = [...r.querySelectorAll('h3')].find(x => /^Supporting stats/.test(x.textContent)); if (e) b.scrollTop = e.getBoundingClientRect().top - b.getBoundingClientRect().top + b.scrollTop - 60; }); await H.sleep(300); await capture(S, n, { wait: 700 }); await H.inRoot(S.page, r => { r.querySelector('.body').scrollTop = 0; }); };
  try {
    await S.open(G.nba, 0); await H.until(() => H.has(S.page, '[data-act="sxOpen"]'), 30000); await H.sleep(1200); await unfold(S);
    for (const [n, k, st, pt, t, su] of [['sx-sup-pts', 'nba', 'pts', ''], ['sx-sup-reb-1q', 'nba', 'reb', 'q1'], ['sx-sup-pts-1q', 'nba', 'pts', 'q1', 1], ['sx-sup-reb-fga', 'nba', 'reb', 'q1', 0, 'fga'], ['sx-sup-ast', 'nba', 'ast', '', 1], ['sx-sup-side', 'side', 'pts', ''], ['sx-sup-nhl', 'nhl', 'sog', ''], ['sx-sup-nfl', 'nfl', 'pyds', '', 1], ['sx-sup-soccer', 'soccer', 'sh', 'h1', 1]]) {
      if (!wanted(n, device)) continue; await open(who[k]); await go(`[data-act="sxStat"][data-v="${st}"]`); await part(pt || 'full'); if (t && (await H.has(S.page, '[data-act="sxSdp"]'))) await tap(); if (su) await go(`[data-act="sxSup"][data-v="${su}"]`); await shot(n);
    }
  } finally { await S.close(); }
  return S;
}

/** (1.78.0) The stat explorer's sums in their parts: each opened from the recent lookups, its stat picked, a bar tapped. Nothing read by Claude. */
async function sxsumScenario(B, device) {
  const T = FX.TEAMS, mk = (sport, id) => FX.makeGame({ sport, id, away: T[sport][0], home: T[sport][1], T0, deep: true }), G = { nba: mk('nba', 880421), nhl: mk('nhl', 880422), soccer: mk('soccer', 880423), nfl: mk('nfl', 880424) }, at = Date.now() - 3600e3, X = FX.SOLO;
  const side = g => ({ k: 't', sp: g.sport, id: String(g.a.id), n: g.a.name, key: g.a.key, tid: String(g.a.id), at }), own = sp => ({ k: 'p', sp, id: String(X[sp].id), n: X[sp].n, ...(X[sp].tid ? { key: X[sp].key, tid: String(X[sp].tid) } : {}), at }), p = G.nba.players.filter(x => x.teamId === G.nba.a.id && x.position === 'F')[0];
  const who = { nba: side(G.nba), nhl: side(G.nhl), soccer: side(G.soccer), nfl: side(G.nfl), pts: { k: 'p', sp: 'nba', id: String(p.id), n: `${p.firstName} ${p.lastName}`, key: G.nba.a.key, tid: String(G.nba.a.id), at }, mlb: own('mlb'), tennis: own('tennis') };
  const S = await H.session(B, { device, games: Object.values(G), store: { settings: { ...SETTINGS, auto: false }, sxRecent: Object.values(who), exSeen: { agree: Date.now() - 2 * 3600e3, sx: Date.now() - 2 * 3600e3 } } });
  const sxText = () => H.inRoot(S.page, r => (r.querySelector('[data-view="sx"]') || {}).innerText || ''), steady = async (ms = 45000) => { let last = null, since = Date.now(); await H.until(async () => { const t = await sxText(); if (t !== last) { last = t; since = Date.now(); } return !!t && Date.now() - since > 1500; }, ms, 300); };
  const go = async sel => { const ok = await H.click(S.page, sel); if (!ok) console.log(`   (the sums: ${sel} not found)`); await H.sleep(250); await steady(); return ok; }, bar = async n => { await H.inRoot(S.page, (r, n) => { const L = [...r.querySelectorAll('[data-sxp="ch"] rect.hit')], b = L[L.length - n]; if (b) b.dispatchEvent(new MouseEvent('click', { bubbles: true, composed: true })); }, n); await H.sleep(300); await steady(); };
  const top = async sel => { await H.inRoot(S.page, (r, sel) => { const b = r.querySelector('.body'), e = sel && r.querySelector(sel); b.scrollTop = e ? e.getBoundingClientRect().top - b.getBoundingClientRect().top + b.scrollTop - 60 : 0; }, sel || ''); await H.sleep(300); };
  try {
    await S.open(G.nba, 0); await H.until(() => H.has(S.page, '[data-act="sxOpen"]'), 30000); await H.sleep(1200); await unfold(S);
    for (const [v, k, lens, st, win, pt] of [['nba', 'nba', 'game', 'tot', 'l10'], ['part', 'nba', 'game', 'tot', 'l10', 'q1'], ['reb', 'nba', 'for', 'reb', 'l10'], ['nhl', 'nhl', 'game', 'tot', 'l20'], ['soccer', 'soccer', 'game', 'tot', 'l20'], ['yds', 'nfl', 'for', 'yds', 'l10'], ['pts', 'pts', '', 'pts', 'l20'], ['tb', 'mlb', '', 'tb', 'l20'], ['tb5', 'mlb', '', 'tb', 'l20', 'f5'], ['shots', 'soccer', 'for', 'sh', 'l10', 'h1'], ['sog1', 'nhl', 'for', 'sog', 'l10', 'p1'], ['first', 'soccer', 'for', 'fst', 'l10'], ['tennis', 'tennis', 'game', 'tg', '']]) {
      if (!wanted(`sx-split-${v}`, device)) continue; await toSearch(S); await steady(); if (!(await pickName(S, new RegExp(who[k].n)))) console.log(`   (the sums: no recent lookup ${who[k].n})`); await H.sleep(300); await steady();
      if (lens) await go(`[data-act="sxScope"][data-v="${lens === 'against' ? 'allow' : lens === 'game' && !/^(?:win|mar|wrg|gto|gso|cs)$/.test(st) ? 'both' : 'own'}"]`); if (!(await H.has(S.page, `[data-act="sxStat"][data-v="${st}"]`))) await go('[data-act="sxStat"][data-v="more"]'); await go(`[data-act="sxStat"][data-v="${st}"]`); if (win) await go(`[data-act="sxWin"][data-v="${win}"]`);
      if (pt) { await H.inRoot(S.page, (r, k) => { const e = r.querySelector('select[data-sxf="part"]'); if (e) { e.value = k; e.dispatchEvent(new Event('change', { bubbles: true, composed: true })); } }, pt); await H.sleep(300); await steady(); }
      await bar(3); await top('[data-sxp="kp"]'); await capture(S, `sx-split-${v}`, { wait: 700 }); await top();
    }
  } finally { await S.close(); }
  return S;
}

/** (1.77.0) …and its Pictures page, the same way: Pictures tapped once, then each player or side from the recent lookups opens on it. */
const SX_PC = n => (n === 'sx-pics-player' ? [n, 'sx-pics-player-tap', 'sx-pics-player-map', 'sx-pics-player-both'] : n === 'sx-pics-team' ? [n, 'sx-pics-hover', 'sx-pics-rival', 'sx-pics-team-few'] : n === 'sx-pics-golf' ? [n, 'sx-pics-golf-rounds'] : n === 'sx-pics-tennis' ? [n, 'sx-pics-tennis-serve'] : [n]);
async function sxqScenario(B, device, part) {
  const T = FX.TEAMS, mk = (sport, id) => FX.makeGame({ sport, id, away: T[sport][0], home: T[sport][1], T0, deep: true }), G = { nba: mk('nba', 880401), nhl: mk('nhl', 880402), soccer: mk('soccer', 880403), nfl: mk('nfl', 880404), ncaam: mk('ncaam', 880405), wnba: mk('wnba', 880406) }, at = Date.now() - 3600e3;
  const P = (g, pos) => { const p = g.players.find(x => x.teamId === g.h.id && x.position === pos); return { k: 'p', sp: g.sport, id: String(p.id), n: `${p.firstName} ${p.lastName}`, key: g.h.key, tid: String(g.h.id), at }; }, side = g => ({ k: 't', sp: g.sport, id: String(g.h.id), n: g.h.name, key: g.h.key, tid: String(g.h.id), at }), X = FX.SOLO, solo = (k, n, sp = n) => ({ k, sp, id: String(X[n].id), n: X[n].n, ...(k === 't' || X[n].tid ? { key: X[n].key } : {}), ...(X[n].tid ? { tid: String(X[n].tid) } : {}), at });
  const L = [['sx-pics-player', P(G.nba, 'F')], ['sx-pics-team', side(G.nba)], ['sx-pics-college', P(G.ncaam, 'F')], ['sx-pics-wnba', P(G.wnba, 'F')], ['sx-pics-nhl', P(G.nhl, 'C')], ['sx-pics-nhl-team', side(G.nhl)], ['sx-pics-wr', P(G.nfl, 'WR')], ['sx-pics-rb', P(G.nfl, 'RB')], ['sx-pics-qb', P(G.nfl, 'QB')], ['sx-pics-nfl-team', side(G.nfl)], ['sx-pics-soccer', P(G.soccer, 'F')], ['sx-pics-soccer-team', side(G.soccer)], ['sx-pics-mlb', solo('p', 'mlb')], ['sx-pics-mlb-team', solo('t', 'mlbT', 'mlb')], ['sx-pics-pitcher', solo('p', 'mlbP', 'mlb')], ['sx-pics-goalie', P(G.nhl, 'G')], ['sx-pics-keeper', P(G.soccer, 'G')], ['sx-pics-tennis', solo('p', 'tennis')], ['sx-pics-golf', solo('p', 'golf')], ['sx-pics-ufc', solo('t', 'ufc')]];
  if (part == null) { let S = null; for (let k = 0; k < L.length; k += 12) if (L.slice(k, k + 12).some(([n]) => SX_PC(n).some(v => wanted(v, device)))) S = await sxqScenario(B, device, k); return S; }
  L.splice(0, part); L.splice(12);
  const S = await H.session(B, { device, games: Object.values(G), store: { settings: { ...SETTINGS, auto: false }, sxRecent: L.map(x => x[1]), exSeen: { agree: Date.now() - 2 * 3600e3 } } });
  const sxText = () => H.inRoot(S.page, r => (r.querySelector('[data-view="sx"]') || {}).innerText || '');
  const steady = async (ms = 45000) => { let last = null, since = Date.now(); await H.until(async () => { const t = await sxText(); if (t !== last) { last = t; since = Date.now(); } return !!t && Date.now() - since > 1500; }, ms, 300); };
  const go = async sel => { const ok = await H.click(S.page, sel); if (!ok) console.log(`   (the Pictures page: ${sel} not found)`); await H.sleep(250); await steady(); return ok; };
  const top = async sel => { await H.inRoot(S.page, (r, sel) => { const b = r.querySelector('.body'), e = sel && r.querySelector(sel); b.scrollTop = e ? e.getBoundingClientRect().top - b.getBoundingClientRect().top + b.scrollTop - 8 : 0; }, sel || ''); await H.sleep(300); };
  // (a tap on a mark: where it is drawn, by the card and its share of the picture across and down — as a finger's)
  const mark = async (card, x, y) => { const p = await H.inRoot(S.page, (r, [card, x, y]) => { const e = r.querySelector(`[data-sc="${card}"] .sxpc`); if (!e) return null; const b = e.getBoundingClientRect(); return e.dispatchEvent(new MouseEvent('click', { bubbles: true, composed: true, clientX: b.left + b.width * x, clientY: b.top + b.height * y })), true; }, [card, x, y]); if (!p) console.log(`   (the Pictures page: no card ${card})`); await H.sleep(250); await steady(); };
  // (a filter's native list: its nth choice, or the one named)
  const list = async (k, v) => { const ok = await H.inRoot(S.page, (r, [k, v]) => { const e = r.querySelector(`select[data-sxf="${k}"]`), o = e && (typeof v === 'number' ? e.options[v] : [...e.options].find(x => x.value === v)); if (!o) return false; e.value = o.value; e.dispatchEvent(new Event('change', { bubbles: true, composed: true })); return true; }, [k, v]); if (!ok) console.log(`   (the Pictures page: no ${k} ${v})`); await H.sleep(250); await steady(); };
  try {
    await S.open(G.nba, 0); await H.until(() => H.has(S.page, '[data-act="sxOpen"]'), 30000); await H.sleep(1200); await unfold(S);
    for (const [name, x] of L) {
      if (!SX_PC(name).some(n => wanted(n, device))) continue;
      await toSearch(S); await steady(); const ok = await pickName(S, new RegExp(x.n)); if (!ok) console.log(`   (the Pictures page: no recent lookup ${x.n})`); await H.sleep(300); await steady();
      if (!(await H.has(S.page, '[data-act="sxPgV"][data-v="p"].on'))) await go('[data-act="sxPgV"][data-v="p"]'); /* (1.81.0: from the search a page opens as its own words say, not as the last one was) */ await top();
      if (name === 'sx-pics-team') await mark('cndl', 0.55, 0.5); if (name === 'sx-pics-soccer') await mark('goal', 0.5, 0.6);
      await capture(S, name, { wait: 900 });
      if (wanted('sx-pics-player-tap', device) && name === 'sx-pics-player') { await mark('fp', 0.4, 0.13); await top('[data-sc="fp"]'); await capture(S, 'sx-pics-player-tap', { wait: 900 }); }
      if (wanted('sx-pics-player-map', device) && name === 'sx-pics-player') { await go('[data-sc="map"] [data-act="sxPcC"]:nth-of-type(2)'); await top('[data-sc="map"]'); await capture(S, 'sx-pics-player-map', { wait: 900 }); }
      if (wanted('sx-pics-hover', device) && name === 'sx-pics-team') { await top('[data-sc="cndl"]'); const at = await H.inRoot(S.page, r => { const b = r.querySelector('[data-sc="cndl"] .sxpc').getBoundingClientRect(); return [b.x + b.width * 0.8, b.y + b.height * 0.4]; }); await S.page.mouse.move(at[0] - 3, at[1]); await S.page.mouse.move(at[0], at[1]); await capture(S, 'sx-pics-hover', { wait: 700 }); await S.page.mouse.move(5, 5); await top(); }
      if (wanted('sx-pics-rival', device) && name === 'sx-pics-team') { await go('[data-sc="rival"] [data-act="sxPgAsk"]'); await top('[data-sc="rival"]'); await capture(S, 'sx-pics-rival', { wait: 900 }); }
      if (wanted('sx-pics-player-both', device) && name === 'sx-pics-player') { await list('sea', 'both'); await top(); await capture(S, 'sx-pics-player-both', { wait: 900 }); await list('sea', 'cur'); }
      if (wanted('sx-pics-team-few', device) && name === 'sx-pics-team') { await list('opp', 3); await top(); await capture(S, 'sx-pics-team-few', { wait: 900 }); await list('opp', 'all'); }
      for (const [v, n, c] of [['sx-pics-golf-rounds', 'sx-pics-golf', 'rnds'], ['sx-pics-tennis-serve', 'sx-pics-tennis', 'night']]) if (wanted(v, device) && name === n) { await top(`[data-sc="${c}"]`); await capture(S, v, { wait: 900 }); }
    }
  } finally { await S.close(); }
  return S;
}

/** (1.84.15) Questions in the search bar, the stand-in answering: typed, sent by Enter, on the page each opens. */
/** (1.98.0) The race's answer block: a line that wraps into one lonely word is said (8 px of slack). */
const lapLonely = async (S, name) => { const L = await H.inRoot(S.page, r => [...r.querySelectorAll('.lapa > *, .lapf > span')].map(e => { const g = document.createRange(); g.selectNodeContents(e); const R = [...g.getClientRects()].filter(x => x.width > 1), rows = []; for (const x of R) { const y = Math.round(x.top / 4); const o = rows.find(z => z.y === y); if (o) { o.l = Math.min(o.l, x.left); o.r = Math.max(o.r, x.right); } else rows.push({ y, l: x.left, r: x.right }); } const last = rows[rows.length - 1]; return rows.length > 1 && last.r - last.l < 0.16 * e.clientWidth ? `${rows.length} lines, the last ${Math.round(last.r - last.l)} px: "${e.textContent.slice(-40)}"` : ''; }).filter(Boolean)); if (L && L.length) console.log(`   (${name}: a lonely word — ${L.join(' | ')})`); };
/** (1.98.0) The race's page. Its engine is put in by tools/preview/race.js (a stand-in until the real one is joined): which made-up race a page gets goes by its sport and its stat. */
async function lapScenario(B, device, part) {
  const RC = require('./race.js'), T = FX.TEAMS, mk = (sport, id) => FX.makeGame({ sport, id, away: T[sport][0], home: T[sport][1], T0, deep: true }), G = { nba: mk('nba', 880901), nhl: mk('nhl', 880902), soccer: mk('soccer', 880903), nfl: mk('nfl', 880904), ncaam: mk('ncaam', 880905), wnba: mk('wnba', 880906) }, at = Date.now() - 3600e3;
  const P = (g, pos) => { const p = g.players.find(x => x.teamId === g.h.id && x.position === pos); return { k: 'p', sp: g.sport, id: String(p.id), n: `${p.firstName} ${p.lastName}`, key: g.h.key, tid: String(g.h.id), at }; }, side = g => ({ k: 't', sp: g.sport, id: String(g.h.id), n: g.h.name, key: g.h.key, tid: String(g.h.id), at }), X = FX.SOLO, solo = (k, n, sp = n) => ({ k, sp, id: String(X[n].id), n: X[n].n, ...(k === 't' || X[n].tid ? { key: X[n].key } : {}), ...(X[n].tid ? { tid: String(X[n].tid) } : {}), at });
  const L = [['race-live', P(G.nba, 'F')], ['race-team', side(G.nba)], ['race-pre', P(G.wnba, 'F')], ['race-few', P(G.ncaam, 'F')], ['race-nhl', P(G.nhl, 'C')], ['race-nfl', P(G.nfl, 'WR')], ['race-mlb', solo('t', 'mlbT', 'mlb')], ['race-golf', solo('p', 'golf')], ['race-tennis', solo('p', 'tennis')], ['race-wait', side(G.soccer)], ['race-bad', solo('t', 'ufc')]], MORE = ['race-live-down', 'race-drag', 'race-game', 'race-under', 'race-mins', 'race-flag', 'race-done', 'race-no'], of = n => (n === 'race-live' ? [n, ...MORE] : [n]);
  if (!L.some(([n]) => of(n).some(v => wanted(v, device)))) return null;
  const S = await H.session(B, { device, games: Object.values(G), store: { settings: { ...SETTINGS, auto: false }, sxRecent: L.map(x => x[1]), exSeen: { agree: Date.now() - 2 * 3600e3 } }, speed: [RC.pair(H.loadScript().script)] }), capture0 = capture; const cap = async (S0, n, o) => { if (wanted(n, device)) await lapLonely(S0, n); return capture0(S0, n, o); };
  const sxText = () => H.inRoot(S.page, r => (r.querySelector('[data-view="sx"]') || {}).innerText || '');
  const steady = async (ms = 45000) => { let last = null, since = Date.now(); await H.until(async () => { const t = await sxText(); if (t !== last) { last = t; since = Date.now(); } return !!t && Date.now() - since > 1500; }, ms, 300); };
  const go = async sel => { const ok = await H.click(S.page, sel); if (!ok) console.log(`   (the race: ${sel} not found)`); await H.sleep(250); await steady(); return ok; };
  const top = async sel => { await H.inRoot(S.page, (r, sel) => { const b = r.querySelector('.body'), e = sel && r.querySelector(sel); b.scrollTop = e ? e.getBoundingClientRect().top - b.getBoundingClientRect().top + b.scrollTop - 8 : 0; }, sel || ''); await H.sleep(300); };
  // (a finger or a mouse on the picture: from a share of it across and down to another, as real pointer events)
  const box = () => H.inRoot(S.page, r => { const e = r.querySelector('.lapp svg'); if (!e) return null; const b = e.getBoundingClientRect(); return [b.x, b.y, b.width, b.height]; });
  const drag = async (x0, x1, y = 0.5) => { const b = await box(); if (!b) { console.log('   (the race: no picture to drag)'); return; } const p = f => [b[0] + b[2] * f, b[1] + b[3] * y], cdp = device === 'phone' ? await (typeof S.page.context === 'function' && S.page.context().newCDPSession ? S.page.context().newCDPSession(S.page) : S.page.target().createCDPSession()) : null, tch = (type, q) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: q ? [{ x: Math.round(q[0]), y: Math.round(q[1]) }] : [] }), M = cdp ? { touchStart: (x, y) => tch('touchStart', [x, y]), touchMove: (x, y) => tch('touchMove', [x, y]), touchEnd: () => tch('touchEnd') } : null; /* (a phone: a real finger, so the page's own scroll has its say) */ if (M) await M.touchStart(...p(x0)); else { await S.page.mouse.move(...p(x0)); await S.page.mouse.down(); } for (let i = 1; i <= 8; i++) { if (M) await M.touchMove(...p(x0 + (x1 - x0) * i / 8)); else await S.page.mouse.move(...p(x0 + (x1 - x0) * i / 8)); await H.sleep(30); } const mid = await H.inRoot(S.page, r => [!!r.querySelector('.lapp.dr'), (r.querySelector('.lapa') || {}).innerText || '', r.querySelector('.body').scrollTop]); if (M) await M.touchEnd(); else await S.page.mouse.up(); await H.sleep(300); await steady(); const end = await H.inRoot(S.page, r => [(r.querySelector('.lapa') || {}).innerText || '', r.querySelector('.body').scrollTop]); console.log(`   (the race, dragged by a ${M ? 'finger' : 'mouse'}: while held ${mid[0] ? 'the handle follows' : 'NOTHING FOLLOWS'}, "${mid[1].split('\n')[0]}"; let go "${end[0].split('\n')[0]}"; the page's scroll ${mid[2] === end[1] ? 'stood still' : 'MOVED'})`); };
  const tap = async (x, y) => { const b = await box(); if (!b) return; await S.page.mouse.click(b[0] + b[2] * x, b[1] + b[3] * y); await H.sleep(300); await steady(); };
  try {
    await S.open(G.nba, 0); await H.until(() => H.has(S.page, '[data-act="sxOpen"]'), 30000); await H.sleep(1200); await unfold(S);
    for (const [name, x] of L) {
      if (!of(name).some(n => wanted(n, device))) continue;
      await toSearch(S); await steady(); const ok = await pickName(S, new RegExp(x.n)); if (!ok) console.log(`   (the race: no recent lookup ${x.n})`); await H.sleep(300); await steady();
      if (!(await H.has(S.page, '[data-act="sxPgV"][data-v="r"].on'))) await go('[data-act="sxPgV"][data-v="r"]'); await top();
      await cap(S, name, { wait: 900 });
      if (name !== 'race-live') continue;
      { const at = () => H.inRoot(S.page, r => { const c = r.querySelector('.lpnd'), g = r.querySelector('.lpn'); return c ? [c.getAttribute('cx'), c.getAttribute('cy'), g && g.getAnimations ? g.getAnimations().length : -1, r.querySelector('.body').scrollTop, (r.querySelector('[data-lk="pic"]') || {}).offsetTop] : null; }), a = await at(); await S.page.evaluate(() => window.__lapTick && window.__lapTick()); let b = a, an = 0; for (let i = 0; i < 40; i++) { await H.sleep(25); const c = await at(); if (c) { an = Math.max(an, c[2]); b = c; } if (c && (c[0] !== a[0] || c[1] !== a[1]) && an > 0) break; } console.log(`   (the race, a live update: the blue end went from ${a && a.slice(0, 2)} to ${b && b.slice(0, 2)}, ${an > 0 ? 'eased (an animation on it)' : 'NOT EASED'}; the page ${a && b && a[3] === b[3] && a[4] === b[4] ? 'stood still' : 'MOVED'})`); }
      if (wanted('race-live-down', device)) { await top('[data-lk="fh"]'); await cap(S, 'race-live-down', { wait: 600 }); await top(); }
      if (wanted('race-drag', device)) { await top('[data-sxp="lp"]'); await drag(0.58, 0.36); await cap(S, 'race-drag', { wait: 600 }); await go('[data-act="sxLapNow"]'); }
      if (wanted('race-game', device)) { await top('[data-sxp="lp"]'); await tap(0.8, 0.3); await cap(S, 'race-game', { wait: 600 }); await go('.lapcx'); await top(); }
      if (wanted('race-under', device)) { await go('[data-act="sxSide"][data-v="u"]'); await top(); await cap(S, 'race-under', { wait: 600 }); await go('[data-act="sxSide"][data-v="o"]'); }
      if (wanted('race-mins', device)) { await go('[data-act="sxLapAx"][data-v="m"]'); await top(); await cap(S, 'race-mins', { wait: 600 }); await go('[data-act="sxLapAx"][data-v=""]'); }
      for (const [v, st] of [['race-flag', 'ast'], ['race-done', 'reb'], ['race-no', 'min']]) if (wanted(v, device)) { if (await go(`[data-act="sxStat"][data-v="${st}"]`)) { if (v === 'race-flag') for (let i = 0; i < 3; i++) await go('[aria-label="Raise the line"]'); /* (a line his games fall short of, under the projection's finish) */ await top(); await cap(S, v, { wait: 600 }); } }
    }
  } finally { await S.close(); }
  return S;
}
/** (1.98.0) The race on its own engine, made-up games in Real's shapes: the NBA, NHL, NFL and soccer games are on (the NBA's with its plays, as sxnowScenario has it), the others are before their game. It says what the strip and the mark at the picture's edge each say (one number), and a lonely word in the answer. */
const LAPR = [['race-real-live', 'p', 'pts'], ['race-real-down', 'p', 'pts'], ['race-real-mins', 'p', 'pts'], ['race-real-reb', 'p', 'reb'], ['race-real-no', 'p', 'min'], ['race-real-team', 't', null], ['race-real-nhl', 'c', 'sog'], ['race-real-nfl', 'w', 'reyds'], ['race-real-soccer', 'f', 'sh'], ['race-real-soccer-team', 's', null], ['race-real-few', 'u', 'pts'], ['race-real-mlb', 'b', null], ['race-real-pitcher', 'k', null], ['race-real-tennis', 'n', null], ['race-real-golf', 'g', null], ['race-real-ufc', 'x', null]];
async function laprScenario(B, device) {
  const T = FX.TEAMS, live = (sport, id, m, o = {}) => { const g = FX.makeGame({ sport, id, away: T[sport][0], home: T[sport][1], T0: Math.round(Date.now() / MIN) * MIN - m * MIN, deep: true, ...o }); g.phase = 'live'; return g; }, nba = live('nba', 880931, 85), nhl = live('nhl', 880932, 70), nfl = live('nfl', 880933, 100), soc = live('soccer', 880934, 36, { live: { period: 1, min: 36, sec: 0, a: 1, h: 0 } }), col = FX.makeGame({ sport: 'ncaam', id: 880935, away: T.ncaam[0], home: T.ncaam[1], T0, deep: true }), at = Date.now() - 3600e3; nba.nowPlays = 1;
  const P = (g, pos) => { const p = g.players.find(x => x.teamId === g.h.id && x.position === pos); return { k: 'p', sp: g.sport, id: String(p.id), n: `${p.firstName} ${p.lastName}`, key: g.h.key, tid: String(g.h.id), at }; }, side = g => ({ k: 't', sp: g.sport, id: String(g.h.id), n: g.h.name, key: g.h.key, tid: String(g.h.id), at }), X = FX.SOLO, solo = (k, n, sp = n) => ({ k, sp, id: String(X[n].id), n: X[n].n, ...(k === 't' || X[n].tid ? { key: X[n].key } : {}), ...(X[n].tid ? { tid: String(X[n].tid) } : {}), at });
  const who = { p: P(nba, 'G'), t: side(nba), c: P(nhl, 'C'), w: P(nfl, 'WR'), f: P(soc, 'F'), s: side(soc), u: P(col, 'F'), b: solo('p', 'mlb'), k: solo('p', 'mlbP', 'mlb'), n: solo('p', 'tennis'), g: solo('p', 'golf'), x: solo('t', 'ufc') }, w = n => wanted(n, device); if (!LAPR.some(v => w(v[0]))) return null;
  const S = await H.session(B, { device, games: [nba, nhl, nfl, soc, col], store: { settings: { ...SETTINGS, auto: false }, sxRecent: Object.values(who).slice(0, 12), exSeen: { agree: at, sx: at } } });
  const sxText = () => H.inRoot(S.page, r => ((r.querySelector('[data-sxp="lp"]') || r.querySelector('[data-view="sx"]') || {}).innerText || '').replace(/\d+ s ago/g, '')), steady = async (ms = 40000) => { let last = null, since = Date.now(); await H.until(async () => { const t = await sxText(); if (t !== last) { last = t; since = Date.now(); } return !!t && Date.now() - since > 2500 && !/Working it out|are being read|Reading (?:his|her|its)/.test(t); }, ms, 300).catch(() => {}); };
  const go = async sel => { const ok = await H.click(S.page, sel); if (!ok) console.log(`   (the race, real: ${sel} not found)`); await H.sleep(250); await steady(); return ok; }, open = async x => { await toSearch(S); await steady(8000); if (!(await pickName(S, new RegExp(x.k === 't' && x.key && !FX.SOLO[x.sp] ? `^\\W*${x.key}\\b|${x.n}` : x.n)))) console.log(`   (the race, real: nobody found for ${x.n})`); await H.sleep(300); await steady(8000); if (!(await H.has(S.page, '[data-act="sxPgV"][data-v="r"].on'))) await go('[data-act="sxPgV"][data-v="r"]'); };
  const top = async sel => { await H.inRoot(S.page, (r, sel) => { const b = r.querySelector('.body'), e = sel && r.querySelector(sel); b.scrollTop = e ? e.getBoundingClientRect().top - b.getBoundingClientRect().top + b.scrollTop - 8 : 0; }, sel || ''); await H.sleep(300); };
  const one = async n => { const x = await H.inRoot(S.page, r => [((r.querySelector('[data-sxp="pj"]') || {}).innerText || '').replace(/\s+/g, ' ').slice(0, 80), [...r.querySelectorAll('.lapp text.t.bb:not(.lpnt):not(.m)')].map(e => e.textContent).join(' '), ((r.querySelector('.sxwn') || {}).innerText || '').replace(/\s+/g, ' '), ((r.querySelector('.lapa') || {}).innerText || '').replace(/\s+/g, ' ').slice(0, 170)]); console.log(`   (${n}: the strip "${x[0]}" · the mark "${x[1]}" · the head "${x[2]}" · "${x[3]}")`); await lapLonely(S, n); };
  try {
    await S.open(nhl, 0); await H.until(() => H.has(S.page, '[data-act="sxOpen"]'), 30000); await H.sleep(1200); await unfold(S); let on = '';
    for (const [name, k, st] of LAPR) {
      if (!w(name)) continue; if (on !== k) { await open(who[k]); on = k; } if (st) await go(`[data-act="sxStat"][data-v="${st}"]`); await top();
      if (name === 'race-real-down') await top('[data-lk="fh"]'); if (name === 'race-real-mins' && !(await go('[data-act="sxLapAx"][data-v="m"]'))) continue;
      await one(name); await capture(S, name, { wait: name === 'race-real-live' ? 1500 : 800 }); if (name === 'race-real-mins') await go('[data-act="sxLapAx"][data-v=""]');
    }
  } finally { await S.close(); }
  return S;
}
async function sxaskScenario(B, device) {
  const T = FX.TEAMS.nba, nba = FX.makeGame({ sport: 'nba', id: 880401, away: T[0], home: T[1], T0, deep: true }), P = nba.players.find(p => p.teamId === T[0].id) || nba.players[0], P2 = nba.players.find(p => p.teamId === T[1].id) || nba.players[1], ln = p => p.lastName.toLowerCase();
  const run = async (key, views) => {
    if (!views.some(([n]) => wanted(n, device))) return; const S = await H.session(B, { device, games: [nba], store: { settings: { ...SETTINGS, auto: false, ...(key ? {} : { apiKey: '' }) } } }), tx = () => H.inRoot(S.page, r => (r.querySelector('[data-view="sx"]') || {}).innerText || ''), type = (w, go) => H.inRoot(S.page, (r, [w, go]) => { const e = r.querySelector('[data-sx]'); e.focus(); e.value = w; e.dispatchEvent(new Event('input', { bubbles: true, composed: true })); if (go) setTimeout(() => e.form.requestSubmit(), 500); return true; }, [w, go]);
    const back = async () => { for (let i = 0; i < 6 && !(await H.has(S.page, '[data-view="hm"], [data-view="sx"].sxsr')); i++) { await H.click(S.page, (await H.has(S.page, '[data-view="sx"]')) ? '[data-act="sxClose"]' : '[data-act="sxOpen"]'); await H.sleep(700); } };
    try {
      S.latency = 300; await S.open(nba, 0); await H.sleep(2500); if (!key) { await H.click(S.page, '[data-act="closeSettings"]'); await H.sleep(700); } await toSearch(S); await H.sleep(1500);
      for (const [n, w, go] of views) {
        if (!wanted(n, device) && n !== 'sx-ask-answer') continue; if (n === 'sx-ask-next' || (n === 'sx-ask-more' && !wanted('sx-ask-next', device))) { await H.click(S.page, '[data-act="sxqMore"]'); await H.sleep(700); } else if (n === 'sx-ask-more') { /* the same field */ } else await back(); await type(w, go); await H.sleep(1500);
        if (go) { if (!(await H.until(() => H.has(S.page, '.sxqa .ql'), 40000, 300))) console.log(`   (${n}: no answer) ${(await tx()).slice(0, 200)}`); await H.sleep(2500); } await capture(S, n, { wait: 900 });
      }
    } finally { await S.close(); }
  };
  await run(1, [['sx-ask-row', `how does ${ln(P)} do on back to backs?`], ['sx-ask-answer', `does ${ln(P)} score more at home?`, 1], ['sx-ask-next', ''], ['sx-ask-more', 'and in the 4th quarter?'], ['sx-ask-why', `why did ${ln(P)} miss his line last game`, 1], ['sx-ask-compare', `compare ${ln(P)} and ${ln(P2)} assists last 10`, 1], ['sx-ask-side', `how many rebounds do the ${T[1].name.toLowerCase()} allow at home`, 1]]);
  await run(0, [['sx-ask-nokey', `how does ${ln(P)} do on back to backs?`]]);
}
/** (1.84.6) The game that is on, another open on Real: an NBA game in the 3rd quarter, a hockey game before its start on screen. */
async function sxnowScenario(B, device) {
  const T = FX.TEAMS, nba = FX.makeGame({ sport: 'nba', id: 880431, away: T.nba[0], home: T.nba[1], T0: Math.round(Date.now() / MIN) * MIN - 85 * MIN, deep: true }), nhl = FX.makeGame({ sport: 'nhl', id: 880432, away: T.nhl[0], home: T.nhl[1], T0, deep: true }), at = Date.now() - 3600e3; nba.phase = 'live'; nba.nowPlays = 1; const soc = FX.makeGame({ sport: 'soccer', id: 880437, away: T.soccer[0], home: T.soccer[1], T0: Math.round(Date.now() / MIN) * MIN - 36 * MIN, deep: true, live: { period: 1, min: 36, sec: 0, a: 1, h: 0 } }); soc.phase = 'live';
  const p = nba.players.find(x => x.teamId === nba.h.id && x.position === 'G'), who = { s: { k: 't', sp: 'soccer', id: String(soc.a.id), n: soc.a.name, key: soc.a.key, tid: String(soc.a.id), at }, p: { k: 'p', sp: 'nba', id: String(p.id), n: `${p.firstName} ${p.lastName}`, key: nba.h.key, tid: String(nba.h.id), at }, t: { k: 't', sp: 'nba', id: String(nba.h.id), n: nba.h.name, key: nba.h.key, tid: String(nba.h.id), at } };
  const S = await H.session(B, { device, games: [nba, nhl, soc], store: { settings: { ...SETTINGS, auto: false }, sxRecent: Object.values(who), exSeen: { agree: at, sx: at } } });
  const sxText = () => H.inRoot(S.page, r => (r.querySelector('[data-view="sx"]') || {}).innerText || ''), steady = async (ms = 45000) => { let last = null, since = Date.now(); await H.until(async () => { const t = await sxText(); if (t !== last) { last = t; since = Date.now(); } return !!t && Date.now() - since > 1500; }, ms, 300); };
  const go = async sel => { if (!(await H.click(S.page, sel))) console.log(`   (their game on: ${sel} not found)`); await H.sleep(250); await steady(); }, open = async w => { await toSearch(S); await steady(); if (!(await H.clickText(S.page, '[data-act="sxPick"]', w.k === 't' ? new RegExp(`^\\W*${w.key}\\b|${w.n}`) : new RegExp(w.n)))) console.log(`   (their game on: no recent lookup ${w.n})`); await H.sleep(300); await steady(); };
  const list = async (k, v) => { if (!(await H.inRoot(S.page, (r, [k, v]) => { const e = r.querySelector(`select[data-sxf="${k}"]`); if (!e || ![...e.options].some(o => o.value === v)) return false; e.value = v; e.dispatchEvent(new Event('change', { bubbles: true, composed: true })); return true; }, [k, v]))) console.log(`   (their game on: no ${k} ${v})`); await H.sleep(300); await steady(); }, w = n => wanted(n, device);
  try {
    await S.open(nhl, 0); await H.until(() => H.has(S.page, '[data-act="sxOpen"]'), 30000); await H.sleep(1200); await unfold(S);
    await open(who.p); if (w('sx-now-stretch')) { await go('[data-act="sxStat"][data-v="pts"]'); await H.until(() => H.has(S.page, '[data-sxp="sl"] .sxstl b'), 25000).catch(() => {}); await capture(S, 'sx-now-stretch', { wait: 2500 }); } if (w('sx-now-1q')) { await list('part', 'q1'); await capture(S, 'sx-now-1q', { wait: 1500 }); } if (w('sx-now-4q')) { await list('part', 'q4'); await capture(S, 'sx-now-4q', { wait: 900 }); } if (w('sx-now-left')) { await list('part', 'h2'); await capture(S, 'sx-now-left', { wait: 900 }); } await list('part', 'full');
    if (w('sx-now-h2h')) { await list('opp', 'h2h'); await capture(S, 'sx-now-h2h', { wait: 900 }); await list('opp', 'all'); }
    if (w('sx-now-first15') || w('sx-now-corners')) { await open(who.s); if (w('sx-now-corners')) { await go('[data-act="sxStat"][data-v="cor"]'); await capture(S, 'sx-now-corners', { wait: 900 }); } if (w('sx-now-first15')) { await go('[data-act="sxScope"][data-v="both"]'); await go('[data-act="sxStat"][data-v="tot"]'); await list('part', 'h1'); await go('[data-act="sxCw"][data-v="f"]'); await capture(S, 'sx-now-first15', { wait: 900 }); } }
    if (w('sx-now-total')) { await open(who.t); await go('[data-act="sxScope"][data-v="both"]'); await go('[data-act="sxStat"][data-v="tot"]'); await capture(S, 'sx-now-total', { wait: 900 }); }
    const keep = async (v, n) => { await go('[data-act="sxSvT"]'); await go(`[data-act="sxSvP"][data-v="${v}"]`); await capture(S, n, { wait: 2600 }); }; if (w('sx-now-saved')) { await open(who.p); await keep('o', 'sx-now-saved'); } if (w('sx-now-saved-side')) { await open(who.t); /* (1.85.1: his side's own part first: it opens on the total, which has no spread) */ await go('[data-act="sxScope"][data-v="own"]'); await go('[data-act="sxStat"][data-v="mar"]'); await keep(who.t.id, 'sx-now-saved-side'); }
  } finally { await S.close(); }
  return S;
}
/** (1.84.11) Tonight's two bars at the right end: an NBA player and side whose game is in the 3rd, a passer's in the 1st quarter, and a player whose game hasn't begun. */
async function sxprojScenario(B, device) {
  const T = FX.TEAMS, nba = FX.makeGame({ sport: 'nba', id: 880431, away: T.nba[0], home: T.nba[1], T0: Math.round(Date.now() / MIN) * MIN - 85 * MIN, deep: true }), nfl = FX.makeGame({ sport: 'nfl', id: 880434, away: T.nfl[0], home: T.nfl[1], T0: Math.round(Date.now() / MIN) * MIN - 25 * MIN, deep: true, live: { period: 1, min: 6, sec: 20, a: 7, h: 3 } }), nba2 = FX.makeGame({ sport: 'nba', id: 880435, away: T.nba[2], home: T.nba[3], T0: Math.round(Date.now() / MIN) * MIN - 15 * MIN, deep: true, live: { period: 1, min: 4, sec: 40, a: 17, h: 21 } }), nhl = FX.makeGame({ sport: 'nhl', id: 880432, away: T.nhl[0], home: T.nhl[1], T0, deep: true }), at = Date.now() - 3600e3; nba.phase = 'live'; nba.nowPlays = 1; nfl.phase = nba2.phase = 'live';
  const pl = (g, pos, i = 0) => { const p = g.players.filter(x => x.teamId === g.h.id && x.position === pos)[i]; return { k: 'p', sp: g.sport, id: String(p.id), n: `${p.firstName} ${p.lastName}`, key: g.h.key, tid: String(g.h.id), at }; }, side = g => ({ k: 't', sp: g.sport, id: String(g.h.id), n: g.h.name, key: g.h.key, tid: String(g.h.id), at }), who = { p: pl(nba, 'G'), t: side(nba), q: pl(nfl, 'QB'), h: pl(nhl, 'C'), e: pl(nba2, 'G') };
  const at0 = { wait: 900, ...(device === 'phone' ? {} : { scroll: /^(?:Last \d+|\d+ games)$/ }) }; // (the chart in view on a desktop too)
  const S = await H.session(B, { device, games: [nba, nfl, nba2, nhl], store: { settings: { ...SETTINGS, auto: false }, sxRecent: Object.values(who), exSeen: { agree: at, sx: at } } });
  const sxText = () => H.inRoot(S.page, r => (r.querySelector('[data-view="sx"]') || {}).innerText || ''), steady = async (ms = 45000) => { let last = null, since = Date.now(); await H.until(async () => { const t = await sxText(); if (t !== last) { last = t; since = Date.now(); } return !!t && Date.now() - since > 1500; }, ms, 300); };
  const go = async sel => { if (!(await H.click(S.page, sel))) console.log(`   (tonight's two: ${sel} not found)`); await H.sleep(250); await steady(); }, open = async w => { await toSearch(S); await steady(); if (!(await H.clickText(S.page, '[data-act="sxPick"]', w.k === 't' ? new RegExp(`^\\W*${w.key}\\b|${w.n}`) : new RegExp(w.n)))) console.log(`   (tonight's two: no recent lookup ${w.n})`); await H.sleep(300); await steady(); };
  const list = async (k, v) => { if (!(await H.inRoot(S.page, (r, [k, v]) => { const e = r.querySelector(`select[data-sxf="${k}"]`); if (!e || ![...e.options].some(o => o.value === v)) return false; e.value = v; e.dispatchEvent(new Event('change', { bubbles: true, composed: true })); return true; }, [k, v]))) console.log(`   (tonight's two: no ${k} ${v})`); await H.sleep(300); await steady(); }, w = n => wanted(n, device);
  const tap = async () => { await H.inRoot(S.page, r => { const e = r.querySelector('[data-sxp="ch"] .hit[data-g="~"]'); if (e) e.dispatchEvent(new MouseEvent('click', { bubbles: true, composed: true })); }); await H.sleep(300); await steady(); };
  try {
    await S.open(nhl, 0); await H.until(() => H.has(S.page, '[data-act="sxOpen"]'), 30000); await H.sleep(1200); await unfold(S);
    if (['pra', 'pra20', 'tap', '4q', 'pts', 'over', 'szn', 'h2h'].some(x => w(`sx-proj-${x}`))) { await open(who.p); await go('[data-act="sxStat"][data-v="pra"]'); if (w('sx-proj-pra')) await capture(S, 'sx-proj-pra', at0); if (w('sx-proj-tap')) { await tap(); await capture(S, 'sx-proj-tap', at0); await go('[data-act="sxBar"][data-g=""]'); } if (w('sx-proj-pra20')) { await go('[data-act="sxWin"][data-v="l20"]'); await capture(S, 'sx-proj-pra20', at0); await go('[data-act="sxWin"][data-v="l10"]'); } if (w('sx-proj-szn')) { await go('[data-act="sxWin"][data-v="szn"]'); await capture(S, 'sx-proj-szn', at0); await go('[data-act="sxWin"][data-v="l10"]'); } if (w('sx-proj-h2h')) { await go('[data-act="sxWin"][data-v="h2h"]'); await capture(S, 'sx-proj-h2h', at0); await go('[data-act="sxWin"][data-v="l10"]'); }
      await go('[data-act="sxStat"][data-v="pts"]'); if (w('sx-proj-pts')) await capture(S, 'sx-proj-pts', at0); if (w('sx-proj-over')) { await H.inRoot(S.page, r => { const e = r.querySelector('[data-sxl]'); if (!e) return; e.focus(); e.value = '9.5'; e.dispatchEvent(new Event('input', { bubbles: true, composed: true })); }); await H.sleep(900); await H.inRoot(S.page, r => { const e = r.querySelector('[data-sxl]'); if (e) e.blur(); }); await steady(); await capture(S, 'sx-proj-over', at0); } if (w('sx-proj-4q')) { await list('part', 'q4'); await capture(S, 'sx-proj-4q', at0); } await list('part', 'full'); }
    if (w('sx-proj-1q')) { await open(who.e); await go('[data-act="sxStat"][data-v="pts"]'); await list('part', 'q1'); await capture(S, 'sx-proj-1q', at0); await list('part', 'full'); }
    if (w('sx-proj-pass') || w('sx-proj-passfull')) { await open(who.q); if (w('sx-proj-pass')) { await list('part', 'q1'); await capture(S, 'sx-proj-pass', at0); await list('part', 'full'); } if (w('sx-proj-passfull')) { await go('[data-act="sxStat"][data-v="pyds"]'); await capture(S, 'sx-proj-passfull', at0); } }
    if (w('sx-proj-pre')) { await open(who.h); await go('[data-act="sxStat"][data-v="pts"]'); await capture(S, 'sx-proj-pre', at0); }
    if (w('sx-proj-total')) { await S.open(nba, 0); await H.sleep(2500); await unfold(S); await open(who.t); await go('[data-act="sxScope"][data-v="both"]'); await go('[data-act="sxStat"][data-v="tot"]'); await capture(S, 'sx-proj-total', at0); }
    if (w('sx-proj-mar')) { if (!w('sx-proj-total')) { await S.open(nba, 0); await H.sleep(2500); await unfold(S); } await open(who.t); await go('[data-act="sxScope"][data-v="own"]'); await go('[data-act="sxStat"][data-v="mar"]'); await capture(S, 'sx-proj-mar', at0); }
  } finally { await S.close(); }
  return S;
}
/** (1.89.0) Tonight in the tiles and on the clock of "When it came in": four games that are on, a fifth before its start open on Real. */
async function sxinScenario(B, device) {
  const T = FX.TEAMS, t0 = m => Math.round(Date.now() / MIN) * MIN - m * MIN, at = Date.now() - 3600e3, mk = (sport, id, m, i = 0) => { const g = FX.makeGame({ sport, id, away: T[sport][i], home: T[sport][i + 1], T0: m ? t0(m) : T0, deep: true, whole: true }); if (m) { g.phase = 'live'; g.nowPlays = 1; g.axis = 1; } return g; };
  const G = { nba: mk('nba', 880441, 85), nhl: mk('nhl', 880442, 60), nfl: mk('nfl', 880443, 100), soccer: mk('soccer', 880444, 80), pre: mk('nba', 880445, 0, 2) };
  const P = (g, pos, i = 0) => { const p = g.players.filter(x => x.teamId === g.h.id && x.position === pos)[i]; return { k: 'p', sp: g.sport, id: String(p.id), n: `${p.firstName} ${p.lastName}`, key: g.h.key, tid: String(g.h.id), at }; }, side = g => ({ k: 't', sp: g.sport, id: String(g.h.id), n: g.h.name, key: g.h.key, tid: String(g.h.id), at });
  const who = { p: P(G.nba, 'G'), t: side(G.nba), nc: P(G.nhl, 'C'), ng: P(G.nhl, 'G'), nt: side(G.nhl), qb: P(G.nfl, 'QB'), wr: P(G.nfl, 'WR'), sf: P(G.soccer, 'F'), st: side(G.soccer), pp: P(G.pre, 'F'), pt: side(G.pre) };
  const L = [['sx-in-open', 'p', 'pts'], ['sx-in-h2h', 'p', 'pts', { line: 9.5, win: 'h2h' }], ['sx-in-under', 'p', 'pts', { line: 9.5, side: 'u' }], ['sx-in-1q', 'p', 'pts', { part: 'q1' }], ['sx-in-szn', 'p', 'pts', { line: 12.5, win: 'szn' }], ['sx-in-mar', 't', 'mar', { scope: 'own' }], ['sx-in-win', 't', 'win', { scope: 'own' }], ['sx-in-total', 't', 'pts', { scope: 'own', line: 60.5 }], ['sx-in-reb', 't', 'reb', { scope: 'own' }], ['sx-in-shots', 'nc', 'sog'], ['sx-in-goalie', 'ng', 'sv'], ['sx-in-goals', 'nt', 'g', { scope: 'own' }], ['sx-in-pass', 'qb', 'pyds'], ['sx-in-catch', 'wr', 'rec'], ['sx-in-soccer', 'sf', 'sh'], ['sx-in-goal', 'st', 'g', { scope: 'own' }], ['sx-in-pre', 'pp', 'pts'], ['sx-in-side', 'pt', 'mar', { scope: 'own' }], ['sx-in-rows', 'p', 'pts', { line: 12.5, win: 'l10', fold: 1 }], ['sx-in-rows-open', 'p', 'pts', { line: 24.5, win: 'l10', fold: 1 }]].filter(x => wanted(x[0], device));
  const S = await H.session(B, { device, games: Object.values(G), store: { settings: { ...SETTINGS, auto: false }, sxRecent: [...new Set(L.map(x => x[1]))].map(k => who[k]), exSeen: { agree: at, sx: at } } });
  const sxText = () => H.inRoot(S.page, r => (r.querySelector('[data-view="sx"]') || {}).innerText || ''), steady = async (ms = 45000) => { let last = null, since = Date.now(); await H.until(async () => { const t = await sxText(); if (t !== last) { last = t; since = Date.now(); } return !!t && Date.now() - since > 1500; }, ms, 300); };
  const go = async sel => { if (!(await H.click(S.page, sel))) console.log(`   (tonight counted: ${sel} not found)`); await H.sleep(250); await steady(); }, open = async w => { await toSearch(S); await steady(); if (!(await H.clickText(S.page, '[data-act="sxPick"]', w.k === 't' ? new RegExp(`^\\W*${w.key}\\b|${w.n}`) : new RegExp(w.n)))) console.log(`   (tonight counted: no recent lookup ${w.n})`); await H.sleep(300); await steady(); };
  const list = async (k, v) => { if (!(await H.inRoot(S.page, (r, [k, v]) => { const e = r.querySelector(`select[data-sxf="${k}"]`); if (!e || ![...e.options].some(o => o.value === v)) return false; e.value = v; e.dispatchEvent(new Event('change', { bubbles: true, composed: true })); return true; }, [k, v]))) console.log(`   (tonight counted: no ${k} ${v})`); await H.sleep(300); await steady(); };
  const line = async v => { await H.inRoot(S.page, (r, v) => { const e = r.querySelector('[data-sxl]'); if (!e) return; e.focus(); e.value = String(v); e.dispatchEvent(new Event('input', { bubbles: true, composed: true })); }, v); await H.sleep(900); await H.inRoot(S.page, r => { const e = r.querySelector('[data-sxl]'); if (e) e.blur(); }); await steady(); };
  try {
    await S.open(G.pre, 0); await H.until(() => H.has(S.page, '[data-act="sxOpen"]'), 30000); await H.sleep(1200); await unfold(S);
    for (const [n, w, st, o = {}] of L) { await open(who[w]); if (o.scope) await go(`[data-act="sxScope"][data-v="${o.scope}"]`); await go(`[data-act="sxStat"][data-v="${st}"]`); if (o.part) await list('part', o.part); if (o.line != null) await line(o.line); if (o.side) await go(`[data-act="sxSide"][data-v="${o.side}"]`); if (o.win) await go(`[data-act="sxWin"][data-v="${o.win}"]`); if (o.fold) for (const f of ['[data-act="sxWhF"][data-v="g"]', '[data-act="sxWhF"][data-v="l"]', '[data-act="exFold"][data-k="sx"]']) if (await H.inRoot(S.page, (r, f) => { const e = r.querySelector(f); return !!e && e.getAttribute('aria-expanded') !== 'true'; }, f)) await go(f); await H.sleep(1600); await steady(); await capture(S, n, { wait: 900 }); }
  } finally { await S.close(); }
  return S;
}
/** (1.77.0) The stat explorer's four: six sides and six players in the recent lookups, the sides' games made with `clash: true` (fixtures.js), a page or two of each. Nothing read by Claude. */
async function sxmScenario(B, device) {
  const T = FX.TEAMS, mk = (sport, id) => FX.makeGame({ sport, id, away: T[sport][0], home: T[sport][1], T0, deep: true, clash: true }), G = { nba: mk('nba', 880411), nhl: mk('nhl', 880412), soccer: mk('soccer', 880413), nfl: mk('nfl', 880414), ncaam: mk('ncaam', 880415) }, at = Date.now() - 3600e3, X = FX.SOLO;
  const P = (g, pos, i = 0) => { const p = g.players.filter(x => x.teamId === g.a.id && x.position === pos)[i]; return { k: 'p', sp: g.sport, id: String(p.id), n: `${p.firstName} ${p.lastName}`, key: g.a.key, tid: String(g.a.id), at }; }, side = g => ({ k: 't', sp: g.sport, id: String(g.a.id), n: g.a.name, key: g.a.key, tid: String(g.a.id), at }), own = (sp, k) => ({ k, sp: sp.slice(0, 3) === 'mlb' ? 'mlb' : sp, id: String(X[sp].id), n: X[sp].n, ...(X[sp].tid ? { key: X[sp].key, tid: String(X[sp].tid) } : {}), at });
  const who = { nba: side(G.nba), nfl: side(G.nfl), nhl: side(G.nhl), soccer: side(G.soccer), mlb: own('mlbT', 't'), college: side(G.ncaam), pnba: P(G.nba, 'G', 2), pnhl: P(G.nhl, 'C', 1), psoccer: P(G.soccer, 'M', 3), pmlb: own('mlb', 'p'), pnfl: P(G.nfl, 'TE'), ptennis: own('tennis', 'p') };
  const S = await H.session(B, { device, games: Object.values(G), store: { settings: { ...SETTINGS, auto: false }, sxRecent: Object.values(who), exSeen: { agree: Date.now() - 2 * 3600e3 } } });
  const sxText = () => H.inRoot(S.page, r => (r.querySelector('[data-view="sx"]') || {}).innerText || ''), steady = async (ms = 45000) => { let last = null, since = Date.now(); await H.until(async () => { const t = await sxText(); if (t !== last) { last = t; since = Date.now(); } return !!t && Date.now() - since > 1500; }, ms, 300); };
  const go = async sel => { const ok = await H.click(S.page, sel); if (!ok) console.log(`   (the four: ${sel} not found)`); await H.sleep(250); await steady(); return ok; }, open = async (k, w) => { await toSearch(S); await steady(); if (!(await H.clickText(S.page, `[data-act="sxPick"][data-id="${w.id}"],[data-act="sxPick"]`, new RegExp(w.n)))) console.log(`   (the four: no recent lookup ${k})`); await H.sleep(300); await steady(); };
  const top = async sel => { await H.inRoot(S.page, (r, sel) => { const b = r.querySelector('.body'), e = sel && r.querySelector(sel); b.scrollTop = e ? e.getBoundingClientRect().top - b.getBoundingClientRect().top + b.scrollTop - 60 : 0; }, sel || ''); await H.sleep(300); };
  /** taps the newest bars one after another until a tapped game says why */
  const why = async () => { const L = await H.inRoot(S.page, r => [...r.querySelectorAll('[data-sxp="ch"] [data-act="sxBar"][data-g]')].map(e => e.dataset.g).filter((x, i, a) => x && a.indexOf(x) === i)); for (const g of L.slice().reverse().slice(0, 9)) { await H.inRoot(S.page, (r, g) => { const e = r.querySelector(`[data-sxp="ch"] [data-act="sxBar"][data-g="${g}"]`); if (e) e.dispatchEvent(new MouseEvent('click', { bubbles: true, composed: true })); }, g); await H.sleep(200); await steady(); if (await H.inRoot(S.page, r => /Why/.test((r.querySelector('.sxlhy') || {}).innerText || ''))) return; } };
  try {
    await S.open(G.nba, 0); await H.until(() => H.has(S.page, '[data-act="sxOpen"]'), 30000); await H.sleep(1200); await unfold(S);
    for (const [k, st] of [['nba', 'tot'], ['nfl', 'mar'], ['nhl', 'tot'], ['soccer', 'tot'], ['mlb', 'tot'], ['college', '']]) {
      const a = `sx-lines-${k}`, c = `sx-clash-${k}`, stats = k === 'nhl' && wanted('sx-clash-stats', device), sv = ['nba', 'nfl'].includes(k) && ['sx-saved', 'sx-saved-page', 'sx-saved-pics'].some(n => wanted(n, device)); if (![a, c].some(n => VIEWS.some(v => v.name === n) && wanted(n, device)) && !stats && !sv) continue;
      await open(k, who[k]); if (VIEWS.some(v => v.name === c) && wanted(c, device)) { await top('[data-sc="cl"]'); await capture(S, c, { wait: 700 }); await top(); }
      if (st && (wanted(a, device) || sv)) { await go(`[data-act="sxScope"][data-v="${st === 'tot' ? 'both' : 'own'}"]`); await go(`[data-act="sxStat"][data-v="${st}"]`); await go('[data-act="sxLh"]'); if (sv) { await go('[data-act="sxSvT"]'); await go('[data-act="sxSvP"]'); } if (wanted(a, device)) { if (k !== 'mlb') await why(); await top(k === 'mlb' ? '' : '[data-sxp="ch"]'); await capture(S, a, { wait: 700 }); } }
      if (stats) { await top(); await go('[data-act="sxPgV"][data-v="s"]'); await top('[data-sc="cl"]'); await capture(S, 'sx-clash-stats', { wait: 700 }); await top(); await go('[data-act="sxPgV"][data-v="c"]'); }
    }
    for (const k of ['nba', 'nhl', 'soccer', 'mlb', 'nfl', 'tennis']) {
      const a = `sx-role-${k}`, sv = ['nba', 'mlb', 'nfl'].includes(k) && ['sx-saved', 'sx-saved-page', 'sx-saved-pics'].some(n => wanted(n, device)); if (!wanted(a, device) && !sv) continue; await open(k, who[`p${k}`]); if (sv) { await go('[data-act="sxSvT"]'); await go('[data-act="sxSvP"]'); } if (sv && k === 'nba') { await go('[data-act="sxPgV"][data-v="p"]'); await go('[data-sc="fp"] [data-act="sxPcC"]:nth-of-type(2)'); await go('[data-act="sxSvT"]'); await go('[data-act="sxSvP"]'); await go('[data-act="sxPgV"][data-v="c"]'); } if (!wanted(a, device)) continue;
      if (k !== 'nba' && k !== 'soccer') await go('[data-act="sxWin"][data-v="szn"]'); if (k === 'nba') await go('.sxrmn'); await top('[data-sxp="ch"]'); await capture(S, a, { wait: 700 });
    }
    if (['sx-saved', 'sx-saved-page', 'sx-saved-pics'].some(n => wanted(n, device))) { await toSearch(S); await steady(); await capture(S, 'sx-saved', { wait: 700 }); await go('[data-act="sxSvGo"][data-i="0"]'); await top(); await capture(S, 'sx-saved-page', { wait: 700 }); if (wanted('sx-saved-pics', device)) { await toSearch(S); await steady(); if (!(await H.clickText(S.page, '[data-act="sxSvGo"]', /Pictures/))) console.log('   (the four: no saved Pictures page)'); await H.sleep(300); await steady(); await top(); await capture(S, 'sx-saved-pics', { wait: 900 }); } }
  } finally { await S.close(); }
  return S;
}

/** 1.84.55: the time of the season in words, on made-up games dated at such a time: the last day of an NBA season, week 17 of the NFL, a Sunday between Christmas and New Year. */
async function tgsScenario(B, device) {
  const T = FX.TEAMS, D = s => Date.parse(s), mk = (sport, id, T0, tg) => FX.makeGame({ sport, id, away: T[sport][0], home: T[sport][1], T0, deep: true, tg }), at = Date.now() - 3600e3, W = n => ({ awayWins: n >> 1, awayLosses: n - (n >> 1), homeWins: (n >> 1) + 3, homeLosses: n - (n >> 1) - 3, seasonType: 'regularseason' });
  const nba = mk('nba', 880501, D('2027-04-11T23:00:00Z'), { g: W(81), back: 51, last: 40 }), nfl = mk('nfl', 880502, D('2027-01-03T18:00:00Z'), { g: { ...W(15), week: 17 }, back: 57, last: 17 });
  const P = (g, pos, i = 0) => { const p = g.players.filter(x => x.teamId === g.a.id && x.position === pos)[i]; return { k: 'p', sp: g.sport, id: String(p.id), n: `${p.firstName} ${p.lastName}`, key: g.a.key, tid: String(g.a.id), at }; }, side = g => ({ k: 't', sp: g.sport, id: String(g.a.id), n: g.a.name, key: g.a.key, tid: String(g.a.id), at }), who = { p: P(nba, 'G'), t: side(nfl), q: P(nfl, 'QB') }, w = n => wanted(n, device);
  const S = await H.session(B, { device, games: [nba, nfl], store: { settings: { ...SETTINGS, auto: false }, sxRecent: Object.values(who), exSeen: { agree: Date.now() - 2 * 3600e3 } } });
  const sxText = () => H.inRoot(S.page, r => (r.querySelector('[data-view="sx"]') || {}).innerText || ''), steady = async (ms = 45000) => { let last = null, since = Date.now(); await H.until(async () => { const t = await sxText(); if (t !== last) { last = t; since = Date.now(); } return !!t && Date.now() - since > 1500; }, ms, 300); };
  const go = async sel => { const ok = await H.click(S.page, sel); if (!ok) console.log(`   (the season: ${sel} not found)`); await H.sleep(250); await steady(); return ok; }, open = async (k, x) => { await toSearch(S); await steady(); if (!(await H.clickText(S.page, `[data-act="sxPick"][data-id="${x.id}"],[data-act="sxPick"]`, new RegExp(x.n)))) console.log(`   (the season: no recent lookup ${k})`); await H.sleep(300); await steady(); };
  try {
    if (w('season-player') || w('season-lit')) { await S.open(nba, nba.T0 - 4 * HOUR - Date.now()); await H.until(() => H.has(S.page, '[data-act="sxOpen"]'), 30000); await H.sleep(1200); await unfold(S); await open('p', who.p); await capture(S, 'season-player', { wait: 700 }); await go('[data-act="sxTg"]'); await capture(S, 'season-lit', { wait: 700 }); }
    if (['season-side', 'season-qb', 'season-game', 'season-read'].some(w)) {
      await S.open(nfl, nfl.T0 - 4 * HOUR - Date.now()); await H.until(() => H.has(S.page, '[data-act="sxOpen"]'), 30000); await H.sleep(1200); await unfold(S); await capture(S, 'season-game', { wait: 700 });
      if (w('season-side')) { await open('t', who.t); await capture(S, 'season-side', { wait: 700 }); } if (w('season-qb')) { await open('q', who.q); await capture(S, 'season-qb', { wait: 700 }); }
      if (w('season-read')) { S.store.settings = { ...S.store.settings, auto: true }; await S.open(nfl, nfl.T0 - 4 * HOUR - Date.now()); await H.until(async () => !!S.store[`pred:nfl:${nfl.id}`], 90000); await waitIdle(S); await H.sleep(1200); await unfold(S); await capture(S, 'season-read', { wait: 900 }); }
    }
  } finally { await S.close(); }
  if (!['season-home', 'season-foot', 'season-one'].some(w)) return S;
  const now = '2026-12-27T16:20:00Z', E = EV.evening({ T: '2026-12-27', now, sports: { nfl: { games: 6, start: -6, per: 6, days: 40, sides: 32 }, ncaaf: { games: 2, start: -4, per: 3, days: 40, sides: 24 } } }), A0 = E.answer;
  E.answer = p => { const r = A0(p); if (/\/home\/(?:nfl|ncaaf)\//.test(p) && r.body && r.body.content) for (const g of r.body.content.games) { if (/nfl/.test(p)) { g.week = 16; g.seasonType = 'regularseason'; } else g.seasonType = 'postseason'; } return r; };
  const fx = FX.makeGame({ sport: 'nba', id: 880503, away: T.nba[0], home: T.nba[1], T0: D(now) + HOUR }), Q = await H.session(B, { device, games: [fx], store: { settings: { ...SETTINGS, auto: false } } }); Q.evening = E; Q.home = true; if (device === 'desktop') Q.rail = 'dark';
  try {
    await Q.open(fx, D(now) - Date.now()); Q.unfold = () => H.until(() => (device === 'desktop' ? Q.page.evaluate(() => { const b = document.getElementById('real-predictor-button'), e = b && b.shadowRoot && b.shadowRoot.querySelector('.b'); if (e) e.click(); return !!e; }) : H.inRoot(Q.page, r => { const h = r.querySelector('.wrap.shut .head'); if (h) h.click(); return !!h; })), 20000); await Q.unfold();
    if (!(await H.until(() => H.inRoot(Q.page, r => !!r.querySelector('[data-view="hm"]') && !r.querySelector('.hmp') && !r.querySelector('.hmr.sk')), 60000))) console.log('   (the season: the main screen not whole in 60 s)'); await H.sleep(1500); await capture(Q, 'season-home', { wait: 700 }); await capture(Q, 'season-foot', { wait: 500, scroll: /^Off now/ });
    if (w('season-one')) { await H.click(Q.page, '[data-act="hmSp"][data-v="nfl"]'); await H.sleep(900); await H.click(Q.page, '.hmt'); await H.sleep(900); await capture(Q, 'season-one', { wait: 700 }); }
  } finally { await Q.close(); }
  return S;
}

async function multiScenario(B, device) {
  const T = FX.TEAMS.nba, games = [FX.makeGame({ sport: 'nba', id: 880101, away: T[0], home: T[1], T0 }), FX.makeGame({ sport: 'nba', id: 880102, away: T[2], home: T[3], T0: T0 + 30 * MIN, seed: 7 }),
    FX.makeGame({ sport: 'nba', id: 880103, away: T[4], home: T[5], T0: T0 + 60 * MIN, seed: 11 })];
  const S = await H.session(B, { device, games, store: listSeen({ settings: { ...SETTINGS, auto: false } }) });
  try {
    await S.open(games[0], 0);
    await H.until(() => H.has(S.page, '[data-act="pickHead"]'), 30000); await H.sleep(1500); await unfold(S); await H.sleep(500);
    await H.click(S.page, '[data-act="pickHead"]');
    await H.until(() => H.has(S.page, '[data-act="pickTog"][data-k="nba:880102"]'), 30000);
    for (const id of [880101, 880102, 880103]) { await H.click(S.page, `[data-act="pickTog"][data-k="nba:${id}"]`); await H.sleep(250); }
    await capture(S, 'list-picker');
    S.latency = 5000;
    await H.click(S.page, '[data-act="pickRead"]');
    await H.until(() => H.has(S.page, '.working'), 15000); await H.sleep(5000);
    await capture(S, 'list-reading', { wait: 200 });
    S.latency = 300;
    await H.until(async () => games.every(g => !!S.store[`pred:nba:${g.id}`]), 150000);
    await H.until(async () => !(await H.has(S.page, '.working')), 60000); await H.sleep(2500);
    await capture(S, 'list-read', { wait: 1500 });
    if (wanted('list-home', device)) {
      await H.click(S.page, '[data-act="multiClose"]'); await H.sleep(800);
      await unfold(S); await H.click(S.page, '[data-act="pickHead"]'); await H.sleep(1500);
      if (!/Your lists/.test(await H.text(S.page))) await H.click(S.page, '[data-act="multiHome"]');
      await capture(S, 'list-home', { wait: 1500 });
    }
  } finally { await S.close(); }
  return S;
}

/* ---------- the games list's own states (1.70.8's design phase: the queue, Real's retries, a list in play, many lists kept, the free look) ---------- */
const KEYS = gs => gs.map(g => `${g.sport}:${g.id}`);
const savedN = (S, gs) => gs.filter(g => !!S.store[`pred:${g.sport}:${g.id}`]).length;
/** Opens a kept list by its id from wherever the panel is: Lists (or the list's "‹ Your lists"), then its card. */
async function openList(S, id) {
  if (!(await H.click(S.page, '[data-act="multiHome"]'))) { await unfold(S); await H.click(S.page, '[data-act="pickHead"]'); await H.sleep(1200); if (!/Your lists/.test(await H.text(S.page))) await H.click(S.page, '[data-act="multiHome"]'); }
  await H.until(() => H.has(S.page, `[data-act="multiOpen"][data-id="${id}"]`), 15000);
  await H.click(S.page, `[data-act="multiOpen"][data-id="${id}"]`); await H.sleep(1500);
}
/** In the page's own storage (the script reads it there): f(store-like helpers) — Tampermonkey's values as the script keeps them. */
const inStore = (S, f, arg) => S.page.evaluate(([src, a]) => new Function('a', `return (${src})(a)`)(a), [f.toString(), arg]);

/**
 * A 13-game list read four at a time (list-queue), a list where Real failed games beside it (list-retry), then the 13 in play (list-board,
 * list-live) and, on a desktop, the second panel (second-panel).
 *  - The queue: the list's first games read by the stand-in, then its calls held (S.stall) so four stay in flight — multiPar's four — and
 *    the rest wait their turn. The queue's words time a turn by the list's own readings (mxPerRead: the median of their `ms` on bgRead);
 *    the stand-in reads a game in seconds, so those `ms` are set to 25 minutes — a slow reading, as a deep one with its three calls is
 *    — and the last games, starting close together, are then the ones whose turn may come after their start ("may start first").
 *  - Real's retries: a second list (made in storage as 🎯 keeps one) with three of the read games and four Real failed, each marked as
 *    bgReadOne marks a failure on Real (bgRead: st 'failed', why 'real', rf, n failures, at) — n 1 a minute ago (waiting, no button), n 3 a
 *    minute ago (waiting, Try again), n 2 four minutes ago (due now — it stays waiting because the four in flight hold every slot) and n 12
 *    (failed for good, Try again), as tests/v1708_multi_unit.js marks them.
 *  - In play: the calls let go, every game read, the page's clock 70 minutes past the first start. The games you left are kept up to date
 *    one a turn (bglTick); this scenario alone replaces BGL_TICK = 18000 and bglTick's 18000 + 7 interval with 3000, so the list's rows are
 *    read in a minute rather than four.
 */
async function mlistScenario(B, device) {
  const T = FX.MORE.nba, now0 = Date.now(), at = m => Math.round((now0 + m * MIN) / MIN) * MIN;
  const LIVE = [{ period: 3, min: 4, sec: 10, a: 58, h: 89 }, { period: 4, min: 2, sec: 40, a: 101, h: 99 }, { period: 2, min: 6, sec: 0, a: 44, h: 47 }, { period: 3, min: 9, sec: 30, a: 70, h: 66 }, { period: 4, min: 7, sec: 5, a: 88, h: 92 }, { period: 3, min: 1, sec: 50, a: 84, h: 71 }];
  const G = [30, 31, 32, 33, 34, 35, 36, 37, 40, 41, 42, 43, 44].map((m, i) => FX.makeGame({ sport: 'nba', id: 880201 + i, away: T[2 * i], home: T[2 * i + 1], T0: at(m), seed: 13 + i, live: LIVE[i % LIVE.length] }));
  const R = [0, 1, 2, 3].map(i => FX.makeGame({ sport: 'nba', id: 880301 + i, away: T[26 + 2 * i], home: T[27 + 2 * i], T0: at(180 + 10 * i), seed: 41 + i }));
  const S = await H.session(B, { device, games: [...G, ...R], store: listSeen({ settings: { ...SETTINGS, auto: false, dailyBudget: 500 } }),
    speed: [['BGL_TICK = 18000', 'BGL_TICK = 3000'], ['setInterval(() => { bglTick(); }, 18000 + 7);', 'setInterval(() => { bglTick(); }, 3000 + 7);']] });
  try {
    await S.open(G[0], 0);
    await H.until(() => H.has(S.page, '[data-act="pickHead"]'), 30000); await H.sleep(1500); await unfold(S); await H.sleep(500);
    await H.click(S.page, '[data-act="pickHead"]');
    await H.until(() => H.has(S.page, `[data-act="pickTog"][data-k="nba:${G[12].id}"]`), 30000);
    for (const g of G) { await H.click(S.page, `[data-act="pickTog"][data-k="nba:${g.id}"]`); await H.sleep(150); }
    S.latency = 300;
    await H.click(S.page, '[data-act="pickRead"]');
    if (!(await H.until(async () => savedN(S, G) >= 3, 240000))) console.log(`   (list-queue: only ${savedN(S, G)} games read before the hold)`);
    S.stall = true;
    if (!(await H.until(async () => /Reading 4 at once/.test(await H.text(S.page)), 120000))) console.log('   (list-queue: never four in flight)');
    const listA = ((S.store.multi && S.store.multi.sets) || []).find(x => x.games && x.games.length === G.length);
    await inStore(S, keys => { const m = GM_getValue('bgRead', {}) || {}; for (const k of keys) if (m[k] && m[k].st === 'saved') m[k].ms = 25 * 60000; GM_setValue('bgRead', m); }, KEYS(G));
    if (listA) await openList(S, listA.id);
    await H.until(async () => /may start first/.test(await H.text(S.page)), 20000);
    await capture(S, 'list-queue', { wait: 1500 });
    // ---- Real's retries: a second list, beside the first (its four in flight hold every slot)
    const readG = G.filter(g => !!S.store[`pred:nba:${g.id}`]).slice(0, 3);
    await inStore(S, a => {
      const now = Date.now(), v = GM_getValue('multi', null) || { v: 1, sets: [] };
      v.sets.push({ id: 'pvretry', made: now, games: a.games });
      GM_setValue('multi', v);
      const m = GM_getValue('bgRead', {}) || {}, mk = (n, ago) => ({ st: 'failed', why: 'real', rf: 1, n, at: now - ago, by: 'pv-other-tab', src: 'pick' });
      m[a.r[0]] = mk(1, 60000); m[a.r[1]] = mk(3, 60000); m[a.r[2]] = mk(2, 4 * 60000); m[a.r[3]] = mk(12, 60000);
      GM_setValue('bgRead', m);
    }, { games: [...readG, ...R].map(g => ({ sport: g.sport, id: g.id, label: g.label, start: g.T0 })), r: KEYS(R) });
    await openList(S, 'pvretry');
    await capture(S, 'list-retry', { wait: 1500 });
    // ---- every game read, then in play
    await S.release(); S.latency = 300;
    if (!(await H.until(async () => savedN(S, G) === G.length, 360000, 1000))) console.log(`   (the 13-game list: ${savedN(S, G)} read before play)`);
    await H.sleep(3000);
    for (const g of G) g.phase = 'live';
    await S.open(G[0], G[0].T0 - Date.now() + 70 * MIN);
    await H.until(async () => /LIVE/.test(await H.text(S.page)), 30000); await H.sleep(3000); await unfold(S);
    if (listA) await openList(S, listA.id);
    // (the list's rows read one game a turn — bglTick, sped up here: until at most one row still says "its score not read yet", 150 s at most)
    if (!(await H.until(async () => ((await H.text(S.page)).match(/its score not read yet/g) || []).length <= 1, 150000, 2000))) console.log('   (list-board: some rows never read in play)');
    await H.sleep(3000);
    await capture(S, 'list-board', { wait: 1500 });
    if (await H.click(S.page, '[data-act="multiBoard"][data-k="0"]')) { await H.sleep(1500); await capture(S, 'list-live', { wait: 1500 }); }
    else console.log('   (list-live: no "Full view" to tap)');
    if (wanted('second-panel', device)) { // (1.83.8: ⧉ stands in the game's own row — opened there, then back on the list)
      await H.click(S.page, '[data-nv="game"]'); await H.sleep(1500); if (!(await H.click(S.page, '[data-act="dup"]'))) console.log('   (second-panel: no ⧉ to tap)'); await H.sleep(2500); if (listA) await openList(S, listA.id); await H.sleep(2500);
      await capture(S, 'second-panel', { wait: 1500, auditHost: 'real-predictor-2' }); }
  } finally { await S.close(); }
  return S;
}

/**
 * "Your lists" with eight kept lists, all made in storage as 🎯 keeps them (multi: { v, sets }) — no reading of their own:
 *  one being read in another tab (bgLease naming its first game, as a tab that leads the reading writes it), two pinned, today's,
 *  upcoming ones, and three of past days with the summary a finished list keeps (s.sum: its tally, at the kind and bar it was counted at).
 *  ⚙'s daily budget is 0 here, so the reader's gate is shut ('budget'): the lists still to read say why, as multiHomeHtml words it.
 */
async function mhomeScenario(B, device) {
  const T = FX.MORE.nba, now0 = Date.now(), D = 864e5, mk = (i, t, id) => FX.makeGame({ sport: 'nba', id, away: T[(2 * i) % 34], home: T[(2 * i + 1) % 34], T0: Math.round(t / MIN) * MIN, seed: 60 + i });
  const day0 = new Date(new Date(now0).toLocaleString('en-US', { timeZone: 'America/New_York' })); // (Eastern wall clock, for "today")
  const left = (24 - day0.getHours()) * 60 - day0.getMinutes(); // (minutes to midnight Eastern)
  const soon = m => now0 + Math.min(m, Math.max(15, left - 20)) * MIN; // (today's games stay today, however late the build runs)
  const games = { now: [0, 1, 2, 3].map(i => mk(i, soon(90 + 15 * i), 880401 + i)), pin1: [4, 5, 6].map(i => mk(i, soon(150 + 10 * i), 880411 + i)),
    today: [7, 8].map(i => mk(i, now0 - 50 * MIN + 10 * i * MIN, 880421 + i)), next: [9, 10, 11].map(i => mk(i, now0 + D + 60 * i * MIN, 880431 + i)),
    pin2: [12, 13, 14, 15].map(i => mk(i, now0 + 2 * D + 30 * i * MIN, 880441 + i)) };
  const past = (n, k, i0) => Array.from({ length: n }, (_, i) => ({ sport: 'nba', id: 880500 + i0 + i, label: `${T[(2 * (i0 + i)) % 34].key} @ ${T[(2 * (i0 + i) + 1) % 34].key}`, start: Math.round((now0 - k * D + i * 30 * MIN) / MIN) * MIN }));
  const L = (id, gs, extra = {}) => ({ id, made: Math.min(...gs.map(g => g.start)) - 2 * 3600e3, games: gs, ...extra });
  const asL = gs => gs.map(g => ({ sport: g.sport, id: g.id, label: g.label, start: g.T0 }));
  const sum = (n, l, c) => ({ at: now0 - D, k: 'team', T: 60, r: n, n, t: { l, c, n: l.reduce((a, b) => a + b, 0), nc: c.reduce((a, b) => a + b, 0) }, m: [], g: 'preview', x: [] });
  const sets = [L('pvnow', asL(games.now)), L('pvpin1', asL(games.pin1), { pin: now0 - 3 * D }), L('pvtoday', asL(games.today)), L('pvnext', asL(games.next), { name: 'Tomorrow night' }),
    L('pvpin2', asL(games.pin2), { pin: now0 - D, name: 'Weekend slate' }), L('pvold1', past(3, 3, 0), { sum: sum(3, [5, 2, 0, 0, 0, 0], [1, 1, 0, 0]) }),
    L('pvold2', past(4, 3, 10), { sum: sum(4, [6, 3, 1, 0, 0, 0], [2, 1, 0, 0]) }), L('pvold3', past(2, 6, 20), { pin: now0 - 6 * D, sum: sum(2, [3, 1, 0, 1, 0, 0], [0, 1, 0, 0]) })];
  const all = Object.values(games).flat(), lead = `nba:${games.now[0].id}`;
  const S = await H.session(B, { device, games: all, store: listSeen({ settings: { ...SETTINGS, auto: false, dailyBudget: 0 }, multi: { v: 1, sets },
    bgLease: { by: 'pv-other-tab', at: now0, key: lead, step: "Gathering Real's data", c: 1, keys: { [lead]: "Gathering Real's data" }, list: 'multi:pvnow' } }) });
  try {
    await S.open(games.now[0], 0);
    await H.until(() => H.has(S.page, '[data-act="pickHead"]'), 30000); await H.sleep(1500); await unfold(S); await H.sleep(500);
    await H.click(S.page, '[data-act="pickHead"]'); await H.sleep(1500);
    if (!/Your lists/.test(await H.text(S.page))) await H.click(S.page, '[data-act="multiHome"]');
    await H.sleep(3000);
    await capture(S, 'list-home-many', { wait: 1500 });
  } finally { await S.close(); }
  return S;
}

/**
 * The picker with the free look: three games picked (the game on screen and two more); the free look reads a picked game that has no
 * reading (flListNext: view.pick's games, one a turn), so their lines come in on their own. A draft is in storage as the picker keeps one
 * (multiDraft: { at, sel }) — two other games picked before and not read —, offered on top ("Your picks from before").
 */
async function mpickScenario(B, device) {
  const T = FX.TEAMS.nba, M = FX.MORE.nba, now0 = Date.now();
  const games = [FX.makeGame({ sport: 'nba', id: 880601, away: T[0], home: T[1], T0 }), FX.makeGame({ sport: 'nba', id: 880602, away: T[2], home: T[3], T0: T0 + 30 * MIN, seed: 7 }),
    FX.makeGame({ sport: 'nba', id: 880603, away: T[4], home: T[5], T0: T0 + 60 * MIN, seed: 11 })];
  const draft = [FX.makeGame({ sport: 'nba', id: 880611, away: M[0], home: M[1], T0: T0 + 90 * MIN, seed: 21 }), FX.makeGame({ sport: 'nba', id: 880612, away: M[2], home: M[3], T0: T0 + 120 * MIN, seed: 22 })];
  const S = await H.session(B, { device, games: [...games, ...draft], store: listSeen({ settings: { ...SETTINGS, auto: false },
    multiDraft: { at: now0 - 40 * MIN, sel: draft.map(g => ({ key: `nba:${g.id}`, sport: 'nba', id: g.id, label: g.label, start: g.T0 })) } }) });
  try {
    await S.open(games[0], 0);
    await H.until(() => H.has(S.page, '[data-act="pickHead"]'), 30000); await H.sleep(1500); await unfold(S); await H.sleep(500);
    await H.click(S.page, '[data-act="pickHead"]');
    await H.until(() => H.has(S.page, '[data-act="pickTog"][data-k="nba:880603"]'), 30000);
    for (const g of games) { await H.click(S.page, `[data-act="pickTog"][data-k="nba:${g.id}"]`); await H.sleep(250); }
    if (!(await H.until(async () => ((await H.text(S.page)).match(/free look|model:|Model/gi) || []).length >= 2, 90000, 1500))) console.log('   (list-picker-freelook: the free look lines did not come)');
    await H.sleep(2000);
    await capture(S, 'list-picker-freelook', { wait: 1500 });
  } finally { await S.close(); }
  return S;
}

/* ---------- the gallery ---------- */
function gallery() {
  const rows = VIEWS.filter(v => manifest.some(m => m.name === v.name && !m.missing)).map(v => {
    const d = manifest.find(m => m.name === v.name && m.device === 'desktop' && !m.missing), p = manifest.find(m => m.name === v.name && m.device === 'phone' && !m.missing);
    const thumb = d ? d.png : p.png;
    return `<article><a href="${thumb}"><img src="${thumb}" alt="${H.esc(v.name)}" loading="lazy"></a><h2>${H.esc(v.name)}</h2><p>${H.esc(v.desc)}</p>
<p class="ln">${d ? `<a href="${d.html}">page</a> · <a href="${d.png}">desktop png</a>` : ''}${d && p ? ' · ' : ''}${p ? `<a href="${p.html}">phone page</a> · <a href="${p.png}">phone png</a>` : ''}</p></article>`;
  });
  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>Realora — panel preview</title>
<style>body{margin:0;background:#0b0c0f;color:#dfe3ea;font:14px/1.45 system-ui,-apple-system,"Segoe UI",Roboto,sans-serif}header{padding:24px 28px 8px}h1{margin:0 0 4px;font-size:20px}header p{margin:0;color:#9ba2ae;max-width:72ch}
main{display:grid;grid-template-columns:repeat(auto-fill,minmax(300px,1fr));gap:18px;padding:18px 28px 40px}article{background:#13151b;border:1px solid #232733;border-radius:12px;padding:10px}
article img{width:100%;height:190px;object-fit:cover;object-position:right top;border-radius:8px;background:#000;display:block}h2{font-size:14px;margin:10px 0 2px}article p{margin:0;color:#9ba2ae;font-size:12.5px}.ln{margin-top:6px!important}a{color:#7fb2ff}</style></head><body>
<header><h1>Realora — panel preview</h1><p>Built ${new Date().toISOString().slice(0, 16).replace('T', ' ')} UTC by <code>node tools/preview/build.js</code> from real-predictor.user.js, on made-up games with a stand-in Claude. Each view: a standalone page (the panel's markup and its own CSS, no JavaScript) and screenshots. Don't edit these files — change the script and build again.</p></header>
<main>${rows.join('\n')}</main></body></html>`;
}

(async () => {
  const t0 = Date.now();
  let B;
  try { B = await H.launch(); } catch (e) { console.error(`preview: ${e.message}`); process.exit(3); }
  fs.mkdirSync(OUT, { recursive: true });
  for (const f of fs.readdirSync(OUT)) if (/\.(html|png|json)$/.test(f)) fs.unlinkSync(path.join(OUT, f)); // (always fresh)
  const sessions = [], jobs = [];
  for (const device of DEVICES) {
    for (const [i, [sp]] of GAME_SPORTS.entries()) if (scenWanted(sp, device) || (sp === 'nba' && ['working', 'paused', 'folded', 'settings', 'record', 'problem-log'].some(n => wanted(n, device)))) jobs.push([`${sp} (${device})`, () => gameScenario(B, device, sp, 880001 + i)]);
    if (scenWanted('who', device)) jobs.push([`who is playing (${device})`, () => whoScenario(B, device)]); // (1.96.0)
    if (scenWanted('periods', device)) { jobs.push([`periods, NBA (${device})`, () => periodsScenario(B, device, 'nba', 880201)]); jobs.push([`periods, men's college (${device})`, () => periodsScenario(B, device, 'ncaam', 880202)]); } // (1.70.12 (p))
    if (scenWanted('nokey', device)) jobs.push([`no key (${device})`, () => nokeyScenario(B, device)]);
    if (scenWanted('stab', device)) jobs.push([`the stability layer (${device})`, () => stabScenario(B, device)]);
    if (scenWanted('multi', device)) jobs.push([`games list (${device})`, () => multiScenario(B, device)]);
    if (scenWanted('mlist', device)) jobs.push([`a 13-game list (${device})`, () => mlistScenario(B, device)]);
    if (scenWanted('mhome', device)) jobs.push([`many lists kept (${device})`, () => mhomeScenario(B, device)]);
    if (scenWanted('hm', device)) jobs.push([`the main screen (${device})`, () => hmScenario(B, device)]); // (1.81.0)
    if (scenWanted('lin', device)) jobs.push([`the apps' lines (${device})`, () => linScenario(B, device)]); // (1.97.0)
    if (scenWanted('edg', device)) jobs.push([`the ★ lines for the phone (${device})`, () => edgScenario(B, device)]); // (1.81.0)
    if (scenWanted('svb', device)) jobs.push([`the box a page is kept with (${device})`, () => svbScenario(B, device)]); // (1.83.6)
    if (scenWanted('svl', device)) jobs.push([`the Saved list (${device})`, () => svlScenario(B, device)]); // (1.83.6)
    if (scenWanted('fnd', device)) jobs.push([`the search (${device})`, () => fndScenario(B, device)]); // (1.81.0)
    if (scenWanted('sch', device)) jobs.push([`the schedule (${device})`, () => schScenario(B, device)]); // (1.81.0)
    if (scenWanted('icn', device)) jobs.push([`the folded panel's button (${device})`, () => icnScenario(B, device)]); // (1.81.0)
    if (scenWanted('mpick', device)) jobs.push([`the picker's free look (${device})`, () => mpickScenario(B, device)]);
    if (scenWanted('sx', device)) jobs.push([`the stat explorer (${device})`, () => sxScenario(B, device)]);
    if (scenWanted('sxold', device)) jobs.push([`the stat explorer, older seasons (${device})`, () => sxoldScenario(B, device)]); // (1.84.46)
    if (scenWanted('sxcz', device)) jobs.push([`the stat explorer, nobody met yet (${device})`, () => sxczScenario(B, device, false)], [`the stat explorer, a short H2H (${device})`, () => sxczScenario(B, device, true)]); // (feedback batch, Dec 27 2026)
    if (scenWanted('sxb', device)) jobs.push([`the stat explorer, both seasons by itself (${device})`, () => sxbScenario(B, device)]); // (1.84.35)
    if (scenWanted('sxs', device)) jobs.push([`the stat explorer, other sports (${device})`, () => sxsScenario(B, device)]); // (1.71.3)
    if (scenWanted('sxp', device)) jobs.push([`the stat explorer's Stats page (${device})`, () => sxpScenario(B, device)]); // (1.75.0)
    if (scenWanted('sxq', device)) jobs.push([`the stat explorer's Pictures page (${device})`, () => sxqScenario(B, device)]); // (1.77.0)
    if (scenWanted('lap', device)) jobs.push([`the race (${device})`, () => lapScenario(B, device)]); // (1.98.0)
    if (scenWanted('lapr', device)) jobs.push([`the race on its own engine (${device})`, () => laprScenario(B, device)]); // (1.98.0)
    if (scenWanted('sxsum', device)) jobs.push([`the stat explorer's sums in their parts (${device})`, () => sxsumScenario(B, device)]); // (1.78.0)
    if (scenWanted('sxsup', device)) jobs.push([`the stat explorer's supporting stats (${device})`, () => sxsupScenario(B, device)]);
    if (scenWanted('scg', device)) jobs.push([`the counts a scorer changed (${device})`, () => scgScenario(B, device)]); // (1.91.0)
    if (scenWanted('sxa', device)) jobs.push([`the stat explorer's moments, whole games, mouse and pictures (${device})`, () => sxaScenario(B, device)]); // (1.78.0)
    if (scenWanted('sxin', device)) jobs.push([`the stat explorer, tonight counted (${device})`, () => sxinScenario(B, device)]); // (1.89.0)
    if (scenWanted('sxproj', device)) jobs.push([`the stat explorer, tonight's one bar (${device})`, () => sxprojScenario(B, device)]); // (1.84.11)
    if (scenWanted('sxask', device)) jobs.push([`questions in the search bar (${device})`, () => sxaskScenario(B, device)]); // (1.84.15)
    if (scenWanted('sxnow', device)) jobs.push([`the stat explorer, their game on (${device})`, () => sxnowScenario(B, device)]); // (1.84.6)
    if (scenWanted('tgs', device)) jobs.push([`the time of the season (${device})`, () => tgsScenario(B, device)]); // (1.84.55)
    if (scenWanted('sxm', device)) jobs.push([`the stat explorer's old lines, star, changes and clash (${device})`, () => sxmScenario(B, device)]); // (1.77.0)
  }
  try { // (each scenario its own browser context, store and stand-in: JOBS of them side by side)
    let next = 0;
    await Promise.all(Array.from({ length: Math.min(JOBS, jobs.length) }, async () => {
      while (next < jobs.length) { const [label, run] = jobs[next++]; const t1 = Date.now(); console.log(`▶ ${label}`);
        try { await run(); console.log(`■ ${label} — ${Math.round((Date.now() - t1) / 1000)} s`); } catch (e) { console.log(`✗ ${label}: ${e.message}`); } }
    }));
  } finally { await B.browser.close().catch(() => {}); }
  sessions.push(...H.ALL);
  const blocked = sessions.flatMap(s => s.blocked), nonGet = sessions.flatMap(s => s.realNonGet), errs = sessions.flatMap(s => s.errs);
  const off = {}; for (const s of sessions) for (const [k, v] of Object.entries(s.offHosts)) off[k] = (off[k] || 0) + v;
  const report = { built: new Date().toISOString(), seconds: Math.round((Date.now() - t0) / 1000), views: manifest, network: { realGets: sessions.reduce((n, s) => n + s.realGets, 0), blocked, realNonGet: nonGet, stoppedInPage: off }, pageErrors: errs,
    notCovered: VIEWS.flatMap(v => (DEVICES.filter(d => wanted(v.name, d)).filter(d => !manifest.some(m => m.name === v.name && m.device === d && !m.missing)).map(d => `${v.name} (${d})`))) };
  report.version = H.loadScript().version;
  fs.writeFileSync(path.join(OUT, 'preview.json'), JSON.stringify(report, null, 1));
  if (TWICE) { const bad = twice.filter(x => x.m.err || x.m.again.length || x.m.fresh.length); fs.writeFileSync(path.join(OUT, 'twice.md'), [`${twice.length} views, each drawn again in the same moment and once with nothing remembered: ${bad.length} with a number that moved`, ...bad.map(x => `\n## ${x.view} (${x.device})\n${x.m.err ? x.m.err : [...x.m.again.map(l => `- drawn again: ${l}`), ...x.m.fresh.map(l => `- with nothing remembered: ${l}`)].join('\n')}`)].join('\n')); console.log(`drawn twice: ${twice.length} views, ${bad.length} with a number that moved (twice.md)`); }
  if (AUDIT) {
    const order = new Map(VIEWS.map((v, i) => [v.name, i]));
    const { json, md } = A.report(audits.sort((a, b) => order.get(a.view) - order.get(b.view) || a.device.localeCompare(b.device)), { mode: 'live pages', version: report.version, what: `Measured on the live page as the harness drew each view, right after its capture (a list scrolled to its part as in the screenshot), from version ${report.version}.` });
    fs.writeFileSync(path.join(OUT, 'audit.json'), JSON.stringify(json, null, 1) + '\n'); fs.writeFileSync(path.join(OUT, 'audit.md'), md);
    console.log(`audit: ${audits.length} views measured → ${path.join(OUT, 'audit.md')}`);
  }
  fs.writeFileSync(path.join(OUT, 'index.html'), gallery());
  console.log(`\n${manifest.filter(m => !m.missing).length} views written to ${OUT}/ in ${report.seconds} s — open ${path.join(OUT, 'index.html')}`);
  console.log(`network: ${report.network.realGets} GETs answered by the made-up games · requests leaving the page: ${blocked.length} · not-GET to Real: ${nonGet.length} · stopped in the page (Tampermonkey's request: ${Object.entries(off).map(([k, v]) => `${k} ${v}`).join(', ') || 'none'})`);
  if (report.notCovered.length) console.log(`not built: ${report.notCovered.join(', ')}`);
  if (errs.length) console.log(`page errors: ${errs.slice(0, 5).join(' || ')}`);
  if (blocked.length || nonGet.length) { console.error(`FAILED: the page tried to reach ${blocked.length ? blocked.slice(0, 5).join(', ') : ''} ${nonGet.join(', ')} — stopped, but the preview must make no such request`); process.exit(1); }
})();
