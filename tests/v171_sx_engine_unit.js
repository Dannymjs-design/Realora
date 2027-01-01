// 1.71.0 (E) — the stat explorer's engine (the 🔍 page's data). The user, Dec 21 2026: a PickFinder-style look at any player's or team's
// past games — the whole game and its parts (1Q / 1H / 1P …), hit rates against a line, the games behind them — every sport, visual and
// research only: nothing here touches a projection, a reading, the prompts, the learners, the grading or the tracker. Checked here on
// made-up answers in Real's shapes (nothing captured from Real):
//  1. the registry: every sport's pills read a number from a made-up row (players by propValue, teams by teamStatAlts + teamCount), and
//     a deep link's words land on the same pill and part (sxStatOf: 1Q / 1H / 1P, PRA ≡ Pts + Reb + Ast, a total → the Game lens);
//  2. the hit rates (sxCalc): over / under / push, a spread, a yes / no, the windows, H2H and the season, the streak a push ends, no line;
//     the lines to snap to (sxSnaps);
//  3. the period parser on made-up feeds: basketball by periodPoints and Real's running line (a basket Real took back, an and-1, a play
//     sent twice, a rebound across a quarter's end, what can't be told marked ≈); the NHL's goals / assists / shots / saves; soccer's
//     halves; football's yards (a play called back left out);
//  4. the reads (a stand-in Real): opening a player is 2 GETs, a second open none; the part's feed read once, `view=scoring` where it
//     carries the number; a team's For / Against / Game / margin and 1Q from its schedule, its season box and the games' boxes; H2H,
//     venue, season and With / Without filters; nothing read while the tab is hidden or after sxAbort; a search Real refuses (401) turns
//     search off with no sign-in alarm; GET only;
//  5. empty data says so, and nothing drawn holds "undefined", "NaN", "[object Object]" or "null%";
//  6. the recent lookups (storage: ids and names only, 12 at most), the quick list and a panel row → Real's ids (sxResolve);
//  7. decoupling: no projection, reading, prompt, learner, grading or tracker function names the explorer, and the engine writes nothing
//     but `sxRecent`.
// RP_FILE=<another copy of the script> runs it against that copy (a copy without the engine reports, it doesn't crash).
const { load, check, done } = require('./_script');
const fs = require('fs'), path = require('path');
const FILE = process.env.RP_FILE || path.join(__dirname, '..', 'real-predictor.user.js');
const SRC = fs.readFileSync(FILE, 'utf8');
const RJ = (status, body = {}) => ({ status, ok: status >= 200 && status < 300, headers: { get: k => (k === 'content-type' ? 'application/json' : null) }, json: async () => JSON.parse(JSON.stringify(body)) });
Object.defineProperty(globalThis, 'performance', { configurable: true, writable: true, value: { now: () => 0, timeOrigin: Date.now(), getEntriesByType: t => (t === 'navigation' ? [{ type: 'navigation' }] : []) } });
const wait = ms => new Promise(r => setTimeout(r, ms));
const ST = (f, ms, ...a) => { const t = setTimeout(f, ms, ...a); if (+ms >= 3000 && t && t.unref) t.unref(); return t; }; // (the script's own long timers — the storage measure at 50 s… — never hold the test open)
const BAD = /undefined|NaN|\[object Object\]|null%/;
const NAMES = ['sxStats', 'sxStatOf', 'sxStatBy', 'sxValP', 'sxValPart', 'sxTeamBoxVal', 'sxCalc', 'sxSnaps', 'sxFeedParse', 'sxPlaysOf', 'sxCells', 'SX_PARTS', 'sxPartIn',
  'sxEnt', 'sxSeries', 'sxSearch', 'sxQuick', 'sxRecent', 'sxRecentAdd', 'sxTeammates', 'sxMatch', 'sxResolve', 'sxAbort', 'sxKick', '~sxVer', '~sxSearchOff', 'sxMem',
  'view', 'cur', 'wrappedFetch', 'canRead', 'diag', 'teamStatAlts', 'TD_ALTS', 'PPG_ALTS'];
const has = SRC.includes('function sxSeries0(');
const sv = o => Object.entries(o).map(([label, value]) => [label, value]);
const SV = o => Object.entries(o).map(([label, value]) => ({ label, value }));

/* ---- made-up feeds in Real's shapes */
/** A basketball game's whole play feed (view=all, 100+ plays): player 101 (away, team 1) scores 5 / 3 / 0 / 3 by quarter — a jumper and a
 *  three in the 1st, an and-1 layup in the 2nd (Real's play: 3 points, "1/1" free throw, no FreeThrows play), a three in the 4th; a
 *  basket of 202's in the 2nd Real takes back (the next play's score lower); rebounds 1 / 1 / 1 (his running line jumps 1 → 3 across the
 *  half — the two plays naming him place them); 103's assist on the first basket only on his running line, his line says 2 (≈). */
function hoopsFeed() {
  const plays = []; let seq = 0, a = 0, h = 0, id = 5000;
  const push = (per, type, o = {}) => plays.push({ id: ++id, sequence: ++seq, period: per, type, awayTeamScore: a, homeTeamScore: h, ...o });
  const fill = (per, n) => { for (let i = 0; i < n; i++) push(per, 'Substitution', { teamId: 2 }); };
  a += 2; push(1, 'FieldGoalMade', { teamId: 1, primaryPlayerId: 101, secondaryPlayerId: 103, label: "15' jumper", distance: 15, metadata: { 101: { 1: 2, 19: 1, 20: 1, periodPoints: { 1: 2 } }, 103: { 2: 1 } }, additionalInfo: { nbaGameEventId: 1 } });
  a += 3; push(1, 'FieldGoalMade', { teamId: 1, primaryPlayerId: 101, label: "26' three", distance: 26, metadata: { 101: { 1: 5, 19: 2, 20: 2, 21: 1, 22: 1, periodPoints: { 1: 5 } } }, additionalInfo: { nbaGameEventId: 2 } });
  push(1, 'FieldGoalMissed', { teamId: 2, primaryPlayerId: 202, secondaryPlayerId: 101, label: 'layup', metadata: { 101: { 3: 1 } }, additionalInfo: { nbaGameEventId: 3 } });
  fill(1, 25);
  a += 3; push(2, 'FieldGoalMade', { teamId: 1, primaryPlayerId: 101, label: 'driving layup', distance: 2, points: 3, metadata: { fts: '1/1', 101: { 1: 8, 19: 3, 20: 3, periodPoints: { 1: 5, 2: 3 } } }, additionalInfo: { nbaGameEventId: 4 } });
  h += 2; push(2, 'FieldGoalMade', { teamId: 2, primaryPlayerId: 202, label: 'layup', distance: 1, metadata: { 202: { 1: 2, periodPoints: { 2: 2 } } }, additionalInfo: { nbaGameEventId: 5 } });
  h -= 2; push(2, 'FieldGoalMissed', { teamId: 1, primaryPlayerId: 101, secondaryPlayerId: 202, label: "12' jumper", distance: 12, metadata: { 101: { 19: 4 }, 202: { periodPoints: { 2: 0 } } }, additionalInfo: { nbaGameEventId: 6 } });
  push(2, 'FieldGoalMissed', { teamId: 2, primaryPlayerId: 202, secondaryPlayerId: 101, label: 'jumper', additionalInfo: { nbaGameEventId: 7 } });
  fill(2, 25);
  push(3, 'FieldGoalMissed', { teamId: 2, primaryPlayerId: 202, secondaryPlayerId: 101, label: 'jumper', metadata: { 101: { 3: 3 } }, additionalInfo: { nbaGameEventId: 8 } });
  fill(3, 25);
  a += 3; push(4, 'FieldGoalMade', { teamId: 1, primaryPlayerId: 101, label: "25' three pointer", distance: 25, metadata: { 101: { 1: 11, 19: 5, 20: 4, 21: 2, 22: 2, periodPoints: { 1: 5, 2: 3, 3: 0, 4: 3 } } }, additionalInfo: { nbaGameEventId: 9 } });
  fill(4, 25);
  plays.push({ ...JSON.parse(JSON.stringify(plays[1])), id: 99999 }); // (the three sent again: one play)
  plays.push({ id: 99998, sequence: 9999, period: 4, type: 'FieldGoalMade', teamId: 1, primaryPlayerId: 101, label: 'dunk', awayTeamScore: 30, homeTeamScore: 0, deletedAt: '2027-01-05T03:00:00Z' }); // (deleted: none)
  return { plays };
}
/** The NHL: 301 scores in the 1st (assisted by 302, 303; on goalie 401) and assists 302's goal in the 3rd; shots 2 / 1 / 0; a hit in the 2nd. */
function nhlFeed() {
  let id = 0; const P = (period, type, o) => ({ id: ++id, sequence: id, period, type, ...o });
  return { plays: [P(1, 'Goal', { teamId: 1, primaryPlayerId: 301, secondaryPlayerId: 302, tertiaryPlayerId: 303, quaternaryPlayerId: 401 }), P(1, 'ShotOnGoal', { teamId: 1, primaryPlayerId: 301, secondaryPlayerId: 401 }),
    P(1, 'Faceoff', { teamId: 1, primaryPlayerId: 302, secondaryPlayerId: 402 }), P(2, 'ShotOnGoal', { teamId: 1, primaryPlayerId: 301, secondaryPlayerId: 401 }), P(2, 'Hit', { teamId: 1, primaryPlayerId: 301 }),
    P(2, 'BlockedShot', { teamId: 1, primaryPlayerId: 303 }), P(3, 'Goal', { teamId: 1, primaryPlayerId: 302, secondaryPlayerId: 301, quaternaryPlayerId: 401 })] };
}
/** Soccer: 501 scores and has a shot saved in the 1st half; a shot off target, a blocked shot and a yellow in the 2nd; an own goal of 601's. */
function socFeed() {
  let id = 0; const P = (period, type, o) => ({ id: ++id, sequence: id, period, type, ...o });
  return { plays: [P(1, 'Goal', { teamId: 1, primaryPlayerId: 501, secondaryPlayerId: 502, label: "23' Goal" }), P(1, 'ShotOnGoal', { teamId: 1, primaryPlayerId: 501, secondaryPlayerId: 601, label: 'Shot saved' }),
    P(2, 'ShotOffTarget', { teamId: 1, primaryPlayerId: 501, label: 'Shot wide' }), P(2, 'ShotOnGoal', { teamId: 1, primaryPlayerId: 501, label: 'Blocked shot' }),
    P(2, 'Card', { teamId: 1, primaryPlayerId: 501, label: 'Yellow card', tags: [] }), P(2, 'Goal', { teamId: 2, primaryPlayerId: 601, label: 'Own Goal' })] };
}
/** Football: 701 catches 12 yards in the 1st and 20 in the 3rd (a target missed in the 3rd); 702 runs 5 in the 1st and a 3-yard touchdown in
 *  the 2nd; a 30-yard catch in the 4th Real calls back (noPlay). */
function nflFeed() {
  let id = 0; const P = (period, type, o) => ({ id: ++id, sequence: id, period, teamId: 1, type, ...o });
  const ai = y => ({ possessionTeamId: 1, totalYardsGained: y });
  return { plays: [P(1, 'PassCompleted', { primaryPlayerId: 701, secondaryPlayerId: 700, additionalInfo: ai(12) }), P(1, 'Rush', { primaryPlayerId: 702, additionalInfo: ai(5) }),
    P(2, 'Touchdown', { subType: 'Rush', primaryPlayerId: 702, additionalInfo: ai(3) }), P(3, 'PassCompleted', { primaryPlayerId: 701, secondaryPlayerId: 700, additionalInfo: ai(20) }),
    P(3, 'PassIncomplete', { primaryPlayerId: 701, secondaryPlayerId: 700, additionalInfo: ai(0) }), P(4, 'PassCompleted', { primaryPlayerId: 701, secondaryPlayerId: 700, additionalInfo: { ...ai(30), noPlay: true } })] };
}

/* ---- a made-up Real for the reads */
const T = (y, m, d) => new Date(y, m - 1, d, 19).toISOString();
const logRow = (gid, day, o) => ({ gameId: gid, playerId: 101, teamId: 1, awayTeamId: o.home ? o.opp : 1, homeTeamId: o.home ? 1 : o.opp, opponentTeamId: o.opp, awayTeam: o.home ? { key: o.ok, name: o.on } : { key: 'AAA', name: 'Aces' }, homeTeam: o.home ? { key: 'AAA', name: 'Aces' } : { key: o.ok, name: o.on },
  awayTeamScore: o.home ? o.them : o.us, homeTeamScore: o.home ? o.us : o.them, gameResultLabel: o.us > o.them ? 'W' : 'L', season: o.sea || 2027, seasonType: 'Regular Season', day, dateTime: `${day}T23:00:00Z`, statValues: SV(o.sv), ...(o.dnp ? { didNotPlay: true } : {}) });
const LOG27 = { statsInfo: { season: 2027 }, playerBoxScores: [
  logRow(9001, '2027-01-05', { home: false, opp: 2, ok: 'BBB', on: 'Bees', us: 11, them: 0, sv: { min: '30:00', pts: 11, reb: 3, ast: 0, fg: '4/5', '3fg': '2/2', fts: '1/1', stl: 0, blk: 0, to: 1 } }),
  logRow(9002, '2027-01-03', { home: true, opp: 3, ok: 'CCC', on: 'Cats', us: 104, them: 98, sv: { min: '34:00', pts: 24, reb: 8, ast: 5, fg: '9/18', '3fg': '2/6', fts: '4/4', stl: 1, blk: 1, to: 2 } }),
  logRow(9003, '2027-01-01', { home: true, opp: 2, ok: 'BBB', on: 'Bees', us: 120, them: 118, sv: { min: '36:00', pts: 30, reb: 10, ast: 7, fg: '11/20', '3fg': '4/8', fts: '4/5', stl: 2, blk: 0, to: 3 } }),
  logRow(9009, '2026-12-30', { home: true, opp: 4, ok: 'DDD', on: 'Dogs', us: 99, them: 90, dnp: true, sv: {} })] };
const LOG26 = { statsInfo: { season: 2026 }, playerBoxScores: [logRow(8001, '2026-03-01', { home: false, opp: 2, ok: 'BBB', on: 'Bees', us: 90, them: 100, sea: 2026, sv: { min: '20:00', pts: 9, reb: 4, ast: 1, fg: '3/9', '3fg': '1/4', fts: '2/2' } })] };
const LOG_MATE = { statsInfo: { season: 2027 }, playerBoxScores: [9001, 9003].map(g => ({ gameId: g, playerId: 103, teamId: 1, homeTeamId: 1, awayTeamId: 2, statValues: SV({ pts: 4 }), day: '2027-01-01', season: 2027 })) };
const CARD = { player: { id: 101, firstName: 'Avery', lastName: 'Stone', position: 'G', teamId: 1, injuryStatus: '' }, team: { id: 1, key: 'AAA', name: 'Aces' }, seasonInfo: [{ id: 2027 }, { id: 2026 }], currentSeason: 2027 };
const SCHED = { schedule: { season: 2027, summary: { stats: [{ id: 'overall', value: '2-1' }, { id: 'home', value: '2-0' }, { id: 'away', value: '0-1' }] }, sections: [{ id: '2027-01-x', title: 'January', items: [
  { type: 'game', gameId: 9103, dateLabel: 'Jan 1', venueLabel: 'vs', opponent: { id: 2, key: 'BBB', name: 'Bees' }, status: 'final', outcome: 'W', scoreLabel: '120-118' },
  { type: 'game', gameId: 9102, dateLabel: 'Jan 3', venueLabel: '@', opponent: { id: 3, key: 'CCC', name: 'Cats' }, status: 'final', outcome: 'L', scoreLabel: '98-104' },
  { type: 'game', gameId: 9101, dateLabel: 'Jan 5', venueLabel: 'vs', opponent: { id: 2, key: 'BBB', name: 'Bees' }, status: 'final', outcome: 'W', scoreLabel: '110-100' },
  { type: 'game', gameId: 9104, dateLabel: 'Jan 9', venueLabel: 'vs', opponent: { id: 4, key: 'DDD', name: 'Dogs' }, status: 'scheduled', dateTime: T(2027, 1, 9) }] }] } };
const per = (A, H) => A.map((x, i) => ({ label: ['1st', '2nd', '3rd', '4th'][i], sequence: i + 1, awayTeamScore: x, homeTeamScore: H[i] }));
const box = (away, home, A, H, rA, rH) => ({ gameBoxScore: { periods: per(A, H), teamBoxScores: [{ teamId: away, statValues: SV({ reb: rA, ast: 20 }) }, { teamId: home, statValues: SV({ reb: rH, ast: 22 }) }] }, playerBoxScores: [{ playerId: 1, teamId: away, statValues: SV({ pts: 2 }) }, { playerId: 2, teamId: home, statValues: SV({ pts: 2 }) }] });
const BOXES = { 9101: box(2, 1, [25, 25, 25, 25], [30, 25, 30, 25], 40, 45), 9102: box(1, 3, [20, 30, 24, 24], [26, 26, 26, 26], 38, 50), 9103: box(2, 1, [30, 30, 29, 29], [28, 28, 32, 32], 44, 41) };
const STRETCH = { teamBoxScores: [{ gameId: 9101, seasonType: 'Regular Season', statValues: SV({ reb: 45 }) }, { gameId: 9102, seasonType: 'Regular Season', statValues: SV({ reb: 38 }) }, { gameId: 9103, seasonType: 'Regular Season', statValues: SV({ reb: 41 }) }] };
const TFEED = tid => ({ statsInfo: { season: 2027, stats: { Offense: [{ label: 'pts', displayLabel: 'Points', value: tid === 2 ? '112.0' : '108.5', rank: tid === 2 ? 3 : 9 }], Defense: [{ label: 'opp', displayLabel: 'Points allowed', value: '105.1', rank: 12 }] } }, games: [{ homeTeamId: tid, homeTeam: { key: tid === 2 ? 'BBB' : 'AAA', name: tid === 2 ? 'Bees' : 'Aces' }, awayTeamId: 9 }] });
const ROSTER = { players: [{ id: 101, firstName: 'Avery', lastName: 'Stone', position: 'G' }, { id: 103, firstName: 'Casey', lastName: 'Reed', position: 'F' }, { id: 104, firstName: 'Drew', lastName: 'Lane', position: 'C', injuryStatus: 'Out' }] };

(async () => {
  if (!has) { check('the stat explorer\'s engine is in this copy of the script (sxSeries0)', false, 'none'); done(); return; }
  const calls = [];
  let feedFail = false, searchStatus = 401;
  const answerX = { f: null };
  const answer0 = p => {
    if (p === '/players/101/sport/nba') return RJ(200, CARD);
    if (p === '/players/101/sport/nba/seasonfeed?season=2027&limit=200') return RJ(200, LOG27);
    if (p === '/players/101/sport/nba/seasonfeed?season=2026&limit=200') return RJ(200, LOG26);
    if (p === '/players/103/sport/nba/seasonfeed?season=2027&limit=200') return RJ(200, LOG_MATE);
    if (p === '/players/150/sport/nba') return RJ(200, { ...CARD, player: { ...CARD.player, id: 150, firstName: 'Quiet', lastName: 'Bench' } });
    if (p === '/players/150/sport/nba/seasonfeed?season=2027&limit=200') return RJ(200, { statsInfo: { season: 2027 }, playerBoxScores: [] });
    if (p === '/players/150/sport/nba/seasonfeed?season=2026&limit=200') return RJ(200, { statsInfo: { season: 2026 }, playerBoxScores: [] });
    if (/^\/games\/9001\/sport\/nba\/feed\?version=2&view=(all|scoring)&viewFrame=default$/.test(p)) return feedFail ? RJ(500, {}) : RJ(200, hoopsFeed());
    if (/^\/games\/900[23]\/sport\/nba\/feed/.test(p)) return RJ(200, { plays: [{ id: 1, sequence: 1, period: 1, type: 'FieldGoalMade', teamId: 1, primaryPlayerId: 999, awayTeamScore: 2, homeTeamScore: 0 }] }); // (a feed that names him nowhere)
    if (p === '/teams/1/sport/nba/schedule?season=2027') return RJ(200, SCHED);
    if (/^\/teams\/(1|2)\/sport\/nba\/seasonfeed\?season=2027$/.test(p)) return RJ(200, TFEED(+p.split('/')[2]));
    if (p.startsWith('/teamstretch/1/feed?sport=nba&')) return RJ(200, STRETCH);
    if (p === '/teams/1/sport/nba/players?season=2027') return RJ(200, ROSTER);
    if (p === '/games/9500/sport/nba/players') return RJ(200, { players: [] }); // (1.73.0, #17: the game's own list — nobody on it, so nobody more is known here)
    const bm = /^\/games\/(\d+)\/sport\/nba\/stats$/.exec(p); if (bm && BOXES[bm[1]]) return RJ(200, BOXES[bm[1]]);
    if (/\/search\?query=/.test(p)) return searchStatus === 200 ? RJ(200, { players: [{ id: 777, firstName: 'Tara', lastName: 'Quinn', position: 'F', team: 'BBB', teamId: 2 }] }) : RJ(searchStatus, { message: 'Invalid request.' });
    return RJ(404, {});
  };
  const answer = p => (answerX.f ? answerX.f(p) : answer0(p));
  const ls = {}; // (the page's visibilitychange listeners)
  const doc = { hidden: false, readyState: 'interactive', addEventListener(k, f) { (ls[k] ||= []).push(f); } };
  const store = {};
  const vis = () => { for (const f of ls.visibilitychange || []) if (/\bsx[A-Z]/.test(String(f))) f({ isTrusted: true }); }; // (the explorer's own listeners only)
  const S = load(NAMES, store, { file: process.env.RP_FILE || undefined,
    win: { Response: class { json() { return Promise.resolve({}); } }, location: { reload() {} }, addEventListener() {} },
    fetch: async (url, o) => { url = String(url); if (/livefeed/.test(url)) return RJ(200, {}); const p = url.replace('https://web.realapp.com', ''); calls.push({ p, m: (o && o.method) || 'GET' }); await wait(5); return answer(p); },
    doc, setTimeout: ST });
  await S.wrappedFetch('https://web.realapp.com/livefeed/all/feed', { headers: { 'real-request-token': 'tok' } });
  const n = re => calls.filter(c => re.test(c.p)).length;
  const settle = async (f, ms = 3000) => { const t0 = Date.now(); let r = f(); while (Date.now() - t0 < ms) { await wait(40); r = f(); if (r && r.st !== 'load' && !(r.games || []).length === false && !(r.note || '').includes('so far') && !(r.note || '').includes('Reading')) break; } return f(); };

  /* ======== 1. the registry */
  {
    // (1.74.0, #58–#64: the ones it added are in the rows and boxes below: a match's chances created and xG, a tournament's rounds, a side's paint points, first downs, shots, home runs …)
    // (1.71.3, F1 / F4 / F6: the pills it added — a runner's two longest gains, a kicker's, a defender's and a punter's own, offensive and defensive
    //  rebounds, fouls, plus / minus and the rest, extra-base hits — each need a line of their own kind here)
    const ROWS = {
      nba: [sv({ min: '36:00', pts: 30, reb: 9, ast: 7, stl: 2, blk: 1, fg: '11/22', '3fg': '4/9', fts: '4/5', to: 3, oreb: 2, dreb: 7, pf: 3, '+/-': 6 /* (1.88.0) */ })],
      ncaam: [sv({ min: 30, pts: 20, reb: 9, ast: 7, stl: 2, blk: 1, fg: '7/14', '3fg': '2/5', fts: '4/5', to: 3, oreb: 2, dreb: 7, pf: 3, '+/-': 6 /* (1.88.0) */ })],
      nhl: [sv({ pts: 2, goal: 1, ast: 1, '+/-': -2, pim: 2, sog: 4, hits: 3, blks: 2, gva: 1, tka: 1, fo: '9/15', toi: '19:40' }), sv({ 'sv/s': '27/29', 'pp/s': '4/5', 'sh/s': '1/1' /* (1.88.0) */, toi: '60:00' })],
      nfl: [sv({ 'c/att': '22/33', pyds: 250, ptd: 2, int: 1, car: 4, ruyds: 15, rutd: 0, sack: 2 }), sv({ car: 18, ruyds: 90, rutd: 1, rec: 4, reyds: 30, yac: 21, retd: 0, tgt: 5 }),
        [['car', 18], ['ruyds', 90], ['rutd', 1], ['lng', 22], ['rec', 4], ['reyds', 30], ['retd', 0], ['lng', 14], ['tgt', 5]], sv({ 'fg%': '2/3', 'xp%': '4/4', lng: 47 }), sv({ solo: 5, ast: 3, tfl: 1, int: 1, sack: 1, qbh: 2, pd: 1, ff: 0 }), sv({ punt: 5, puyds: 220, lng: 55 /* (1.88.0, with the sacks and the yards after the catch) */ })],
      soccer: [sv({ min: 90, goal: 1, ast: 0, pass: '30/38', chance: 4, sot: 2, tkl: 2, yellow: 1, red: 0, touch: 41, cc: 2, xG: '0.42', disp: 1 }), sv({ save: 4, ga: 1 })],
      mlb: [sv({ 'h/ab': '2/4', rbi: 1, r: 1, so: 1, bb: 1, hr: 1, xbh: 1, lob: 2 /* (1.88.0) */, tb: 5, sb: 0 }), sv({ ip: '6.1', h: 5, r: 2, er: 2, k: 7, bb: 1, hr: 1, 'p-st': '98-64' })],
      tennis: [sv({ aces: 6, df: 2, SVGW: 9, bp: '3/7', SVPW: '40/61', ret: '22/60', pts: 62, tb: 1 })], golf: [sv({ '+/-': '-5', bird: 6, bog: 1, eag: 1, par: 40, dbl: 1 })], // (1.88.0: the columns of the new pills)
    };
    const G = svv => ({ sv: svv, wl: 'W', sets: [[6, 4], [3, 6], [6, 2]], fin: 'T7', rs: [70, 68, 71, 69], rds: 3 });
    for (const [sp, rows] of Object.entries(ROWS)) {
      const L = S.sxStats(sp, 'p'), missing = L.filter(s => !s.s3 /* (1.88.0: nor a count Real's box has nowhere: v262_soc_pieces_unit) */ && !/^(?:fsc|lsc|ftb|fhr|lcmp)$/.test(s.key) /* (1.96.0: the last one, a side's first, a game's first homer and a longest completion too: v301_stats_names_unit) */ /* (feedback batch, Dec 27 2026: who had the game's first goal, touchdown or basket is in its plays alone: v247_periods_first_unit) */ && !/^(?:nhl:(?:ppp|shg|shp)|mlb:(?:pa|hbp|bf))$/.test(`${sp}:${s.key}`) /* (1.88.0: no box has these, the plays do: v261_ice_ball_pieces_unit) */ && !rows.some(r => S.sxValP(s, sp, G(r)) != null)).map(s => s.key);
      const back = L.filter(s => { const m = S.sxStatOf(sp, 'p', s.mk); return !m || m.stat !== s.key || m.part !== 'full'; }).map(s => s.key);
      check(`1a ${sp}: every player pill reads a number from a made-up line, and its own words land back on it (${L.length} pills)`, L.length >= 4 && !missing.length && !back.length, { missing, back });
    }
    const v = (sp, key, r) => S.sxValP(S.sxStatBy(sp, 'p', null, key), sp, G(sv(r)));
    check('1b combos: PRA = 30 + 9 + 7, P+R, R+A, S+B; threes made / tried from "4/9"; FGA from "11/22"; minutes from "36:00"',
      v('nba', 'pra', { pts: 30, reb: 9, ast: 7 }) === 46 && v('nba', 'pr', { pts: 30, reb: 9, ast: 7 }) === 39 && v('nba', 'ra', { pts: 30, reb: 9, ast: 7 }) === 16 && v('nba', 'sb', { stl: 2, blk: 1 }) === 3
      && v('nba', '3pm', { '3fg': '4/9' }) === 4 && v('nba', '3pa', { '3fg': '4/9' }) === 9 && v('nba', 'fga', { fg: '11/22' }) === 22 && v('nba', 'min', { min: '36:00' }) === 36);
    check('1c a yes / no pill: a double-double 1 or 0; an anytime TD from a runner\'s or a receiver\'s touchdowns; a tennis match\'s games, sets, the 1st set; golf\'s finish "T7" → 7',
      v('nba', 'dd', { pts: 30, reb: 10, ast: 3 }) === 1 && v('nba', 'dd', { pts: 30, reb: 9, ast: 3 }) === 0 && v('nfl', 'atd', { rutd: 1 }) === 1
      && S.sxValP(S.sxStatBy('tennis', 'p', null, 'gw'), 'tennis', G([])) === 15 && S.sxValPart(S.sxStatBy('tennis', 'p', null, 'tg'), 'tennis', G([]), null, '1', 's1').v === 10
      && S.sxValP(S.sxStatBy('tennis', 'p', null, 'sw'), 'tennis', G([])) === 2 && S.sxValP(S.sxStatBy('golf', 'p', null, 'fin'), 'golf', G([])) === 7);
    // a goalie / pitcher sees his own numbers; a skater / batter never sees them
    check('1d positions: a goalie\'s pills are saves and goals against (a skater has none of them); a pitcher\'s start with strikeouts; a QB\'s with passing',
      S.sxStats('nhl', 'p', null, 'G').every(s => s.pos === 'G') && !S.sxStats('nhl', 'p', null, 'C').some(s => s.pos === 'G') && S.sxStats('mlb', 'p', null, 'SP')[0].key === 'k'
      && !S.sxStats('mlb', 'p', null, 'SS').some(s => s.pos === 'P') && S.sxStats('nfl', 'p', null, 'QB')[0].key === 'pyds' && S.sxStats('nfl', 'p', null, 'WR')[0].pos === 'WR');
    // teams: the box numbers
    const TB = {
      nba: { tb: [{ teamId: 1, sv: sv({ reb: 45, ast: 25, '3fg': '12/30', fg: '40/85', fts: '15/20', stl: 8, blk: 5, to: 12, pip: 44, fbp: 12, scp: 14, pot: 18, oreb: 11, dreb: 34, pf: 19 }) }, { teamId: 2, sv: sv({ reb: 40, ast: 22, '3fg': '10/28', fg: '38/80', fts: '14/18', stl: 6, blk: 4, to: 14, pip: 38, fbp: 9, scp: 10, pot: 13, oreb: 8, dreb: 32, pf: 21 }) }], x: { b: { 1: 40, 2: 31 } } /* (1.88.0: the bench's points, as the box is read) */ },
      nfl: { tb: [{ teamId: 1, sv: sv({ yds: 380, ruyds: 120, pyds: 260, td: 0, sack: 3, to: 1, fd: 22, pty: 6, int: 1, ptyyds: 48, tfl: 5, pd: 4, qbh: 6, ff: 1, top: 31.5 }), dn: ['5/12', '2/3'] /* (1.88.0: third downs and the trips inside the 20, as the box shows them) */ }, { teamId: 2, sv: sv({ yds: 300, ruyds: 90, pyds: 210, td: 1, sack: 2, to: 2, fd: 17, pty: 5, int: 0, ptyyds: 35, tfl: 3, pd: 2, qbh: 4, ff: 0, top: 28.5 }), dn: ['4/13', '1/2'] }],
        pb: [{ teamId: 1, playerId: 10, position: 'RB', sv: sv({ car: 10, ruyds: 120, rutd: 2 }) }, { teamId: 1, playerId: 11, position: 'WR', sv: sv({ rec: 5, reyds: 70, retd: 1 }) }, { teamId: 2, playerId: 20, position: 'RB', sv: sv({ car: 8, ruyds: 90, rutd: 1 }) }, { teamId: 1, playerId: 12, position: 'QB', sv: sv({ 'c/att': '5/20', pyds: 70, ptd: 1 }) }, { teamId: 2, playerId: 22, position: 'QB', sv: sv({ 'c/att': '4/15', pyds: 50, ptd: 0 }) } /* (1.96.0: what is caught is what is completed, and the runners' yards are the side's) */, { teamId: 2, playerId: 21, position: 'WR', sv: sv({ rec: 4, reyds: 50, retd: 0 }) }, ...[1, 2].map(t => ({ teamId: t, playerId: t * 10 + 9, position: 'K', sv: sv({ 'fg%': '2/3', 'xp%': '1/1', lng: 41 }) })) /* (1.96.0: a side's receptions and field goals are its men's) */] },
      nhl: { tb: [{ teamId: 1, sv: sv({ sog: 31, hits: 22, blks: 14, 'pp%': '50', ppo: 4, pim: 8, tka: 5, gva: 9 }) }, { teamId: 2, sv: sv({ sog: 27, hits: 18, blks: 11, 'pp%': '0', ppo: 3, pim: 10, tka: 3, gva: 4 }) }],
        pb: [1, 2].flatMap(t => [{ teamId: t, playerId: t * 10, position: 'C', sv: sv({ fo: '9/15' }) }, { teamId: t, playerId: t * 10 + 1, position: 'G', sv: sv({ 'sv/s': '24/26' }) }]) /* (1.88.0) */ },
      soccer: { tb: [{ teamId: 1, sv: sv({ chance: 15, sot: 6, cor: 7, yellow: 2, red: 0, tkl: 15 }) }, { teamId: 2, sv: sv({ chance: 9, sot: 3, cor: 4, yellow: 1, red: 1, tkl: 18 }) }], pb: [{ teamId: 1, playerId: 10, position: 'G', sv: sv({ save: 2 }) }, { teamId: 2, playerId: 20, position: 'G', sv: sv({ save: 4 }) }] /* (1.88.0: a side's saves are its keepers') */ },
      mlb: { tb: [{ teamId: 1, sv: sv({ 'h/ab': '9/34', k: 11, so: 7, hr: 2, bb: 4, sb: 1, lob: 6 }) }, { teamId: 2, sv: sv({ 'h/ab': '6/31', k: 7, so: 11, hr: 0, bb: 2, sb: 0, lob: 5 }) }],
        pb: [[1, '9/34', 13], [2, '6/31', 10]].map(([t, h, tb]) => ({ teamId: t, playerId: t * 10, position: 'CF', sv: sv({ 'h/ab': h, rbi: 3, xbh: 2, hr: 1, tb }) })), per: [{ label: 'H', awayTeamScore: 9, homeTeamScore: 6 }, { label: 'E', awayTeamScore: 1, homeTeamScore: 0 }] /* (1.88.0) */ },
    };
    for (const [sp, b] of Object.entries(TB)) {
      const bx = { ...b, pb: b.pb || [], real: true }, out = [];
      for (const lens of ['for', 'against', 'game']) for (const s of S.sxStats(sp, 't', lens)) if (s.src === 'box') { const x = S.sxTeamBoxVal(s, sp, bx, 1, 2, lens, s.key === 'hre' ? { home: false, us: 5, them: 3 } : undefined /* (1.88.0: its runs are the game's own score) */); if (x == null) out.push(`${lens}:${s.key}`); }
      check(`1e ${sp}: every team box pill reads a number from a made-up box, For, Against and Game`, !out.length, out);
    }
    const tv = (sp, key, lens) => S.sxTeamBoxVal(S.sxStatBy(sp, 't', lens, key), sp, { ...TB[sp], pb: TB[sp].pb || [], real: true }, 1, 2, lens);
    check('1f teams: rebounds For 45 / Against 40 / Game 85; football touchdowns from the players\' lines (3, the defence\'s none); the NHL\'s power-play goals 50% × 4 = 2; soccer\'s cards yellow + red',
      tv('nba', 'reb', 'for') === 45 && tv('nba', 'reb', 'against') === 40 && tv('nba', 'treb', 'game') === 85 && tv('nfl', 'td', 'for') === 3 && tv('nhl', 'ppg', 'for') === 2
      && tv('soccer', 'crd', 'for') === 2 && tv('soccer', 'tcrd', 'game') === 4, { reb: tv('nba', 'reb', 'for'), td: tv('nfl', 'td', 'for'), ppg: tv('nhl', 'ppg', 'for'), crd: tv('soccer', 'tcrd', 'game') });
    const INN = 'i1,f3,f5,f7,l4,i2,i3,i4,i5,i6,i7,i8,i9,ot';
    check('1g each sport\'s parts: NBA / football quarters and halves, men\'s college halves, the NHL\'s periods, those with overtime, soccer\'s halves, baseball\'s 1st inning, F5, the last four, every inning and the extra ones (1.88.0), tennis\'s 1st set; a baseball player the same of what the plays time',
      S.SX_PARTS.nba.map(x => x.key).join() === 'full,q1,h1,q2,q3,q4,h2,ot,g' && S.SX_PARTS.ncaam.map(x => x.key).join() === 'full,h1,h2,ot,g' && S.SX_PARTS.nhl.map(x => x.label).join() === 'Full,1P,2P,3P,OT,the game' /* (1.74.0: a shoot-out is no period — the owner: "having its own period isnt needed" — but a view of its own: v174_sx_so_unit) */
      && S.SX_PARTS.soccer.map(x => x.key).join() === 'full,h1,h2,g' /* (1.74.0: overtime where the sport has it, and 'g' — the game by the clock, a part only with a stretch on —: never a list's own option) */ && S.SX_PARTS.mlb.map(x => x.key).join() === `full,${INN}` && S.SX_PARTS.tennis[1].key === 's1'
      && S.sxStats('mlb', 'p').every(s => s.key === 'fhr' /* (1.96.0: the game's first homer: once a game) */ || s.parts.join() === INN) /* (feedback batch, Dec 27 2026: their innings, from the same plays "When it came in" goes by; none before) */ && S.sxStats('mlb', 't', 'game').find(s => s.key === 'tot').parts.join() === INN);
    const so = (sp, k, mk) => JSON.stringify(S.sxStatOf(sp, k, mk));
    check('1h a deep link\'s words: "1st Quarter Points" → points 1Q, "Points 1H" → 1H, "1st Period Shots on Goal" → SOG 1P, "PRA" and "Pts + Reb + Ast" alike, "2nd Half Rebounds"',
      so('nba', 'p', '1st Quarter Points') === '{"stat":"pts","part":"q1"}' && so('nba', 'p', 'Points 1H') === '{"stat":"pts","part":"h1"}' && so('nhl', 'p', '1st Period Shots on Goal') === '{"stat":"sog","part":"p1"}'
      && so('nba', 'p', 'PRA') === so('nba', 'p', 'Points + Rebounds + Assists') && S.sxStatOf('nba', 'p', 'PRA').stat === 'pra' && so('nba', 'p', '2nd Half Rebounds') === '{"stat":"reb","part":"h2"}',
      [so('nba', 'p', '1st Quarter Points'), so('nba', 'p', 'Points 1H'), so('nhl', 'p', '1st Period Shots on Goal'), so('nba', 'p', 'PRA'), so('nba', 'p', '2nd Half Rebounds')]);
    check('1i a team\'s words: "Total Points" and "1st Half Total Points" → the Game lens; "Point Spread" → the margin; "Total Corners" → both sides\' corners; "Rebounds" → For; "Total Yards" → a side\'s own; "Both Teams To Score"',
      so('nba', 't', 'Total Points') === '{"stat":"tot","part":"full","lens":"game"}' && so('nba', 't', '1st Half Total Points') === '{"stat":"tot","part":"h1","lens":"game"}'
      && S.sxStatOf('nba', 't', 'Point Spread').stat === 'mar' && so('soccer', 't', 'Total Corners') === '{"stat":"tcor","part":"full","lens":"game"}' && so('nba', 't', 'Rebounds') === '{"stat":"reb","part":"full"}'
      && S.sxStatOf('nfl', 't', 'Total Yards')?.stat === 'yds' && S.sxStatOf('soccer', 't', 'Both Teams To Score')?.stat === 'btts',
      [so('nba', 't', 'Total Points'), so('nba', 't', '1st Half Total Points'), so('soccer', 't', 'Total Corners'), so('nfl', 't', 'Total Yards')]);
    check('1j words no pill reads: the rest of the game, a part a stat isn\'t counted by (a first basket\'s 1Q), nonsense → none',
      S.sxStatOf('nba', 'p', 'Points Rest of Game') === null && S.sxStatOf('nba', 't', 'Race to 20 Points')?.stat === 'r20' /* (1.96.0: none before) */ && S.sxStatOf('nba', 'p', 'Points (excluding OT)') === null /* (1.74.0: "Overtime Points" is one now) */
      && S.sxStatOf('nba', 'p', '1st Quarter Minutes')?.part === 'q1' /* (1.88.0: minutes have parts now) */ && S.sxStatOf('nba', 'p', '1st Quarter First Basket') === null && S.sxStatOf('nba', 'p', 'Banana Splits') === null && S.sxPartIn('Points') === '' && S.sxPartIn('First 5 Innings Runs') === 'f5');
  }

  /* ======== 2. the hit rates */
  {
    const g = (v, o = {}) => ({ v, sea: 2027, home: true, oppTid: '2', ...o });
    const G = [g(10), g(12, { home: false, oppTid: '3' }), g(8), g(10, { oppTid: '3' }), g(null), g(15, { sea: 2026 })];
    let c = S.sxCalc(G, 9.5, 'o', 'n', '2');
    check('2a over 9.5: last 5 → 4 hits, 1 miss of 5 (1.74.0, #86: a game with no number takes no place — the one before it counts instead; it was 3 of 4); H2H vs 2 → 2 hits of 3; the season (2027) leaves 2026 out; average, median, low / high',
      JSON.stringify(c.w.l5) === '{"h":4,"p":0,"m":1,"n":5,"avg":11}' /* (each window with its own average — 10, 12, 8, 10, 15) */ && c.w.h2h.n === 3 && c.w.h2h.h === 2 && c.w.szn.n === 4 && c.w.l10.n === 5 && c.avg === 11 && c.med === 10 && c.lo === 8 && c.hi === 15 && c.diff === 1.5, c);
    check('2b the streak: 10, 12 over 9.5 then 8 → 2 straight over; home / away split; the last 5 / 10 average', c.strk && c.strk.n === 2 && c.strk.side === 'o' && c.away.n === 1 && c.away.avg === 12 && c.home.n === 4 && c.l5a === 11 /* (#86) */, { strk: c.strk, home: c.home, away: c.away, l5a: c.l5a });
    c = S.sxCalc(G, 10, 'o', 'n', null);
    check('2c a line it can land on (10): a push is neither a hit nor a miss, and a push first ends the streak before it starts; no opponent: no H2H', c.w.l5.p === 2 && c.w.l5.h === 2 /* (#86) */ && c.w.l5.m === 1 && c.strk === null && c.w.h2h.n === 0, c.w);
    c = S.sxCalc(G, 9.5, 'u', 'n', null);
    check('2d under 9.5: the hits are the misses of the over; the streak runs the other way', c.w.l5.h === 1 && c.w.l5.m === 4 /* (#86) */ && c.strk.side === 'o', { l5: c.w.l5, strk: c.strk });
    const M = [g(5), g(-3), g(0), g(-5)];
    c = S.sxCalc(M, 2.5, 'o', 'spread', null);
    check('2e a spread (+2.5): margin + line above 0 covers — 5 ✓, −3 ✗, 0 ✓, −5 ✗; at −5: 5 → push', c.w.l5.h === 2 && c.w.l5.m === 2 && S.sxCalc(M, -5, 'o', 'spread').w.l5.p === 1 && c.diff === 1.7, { w: c.w.l5, diff: c.diff });
    c = S.sxCalc([g(1), g(0), g(1)], 0.5, 'o', 'bin', null);
    check('2f a yes / no (0.5): 2 of 3', c.w.l5.h === 2 && c.w.l5.m === 1);
    c = S.sxCalc(G, null, 'o', 'n', '2');
    check('2g no line: the counts only (n), no streak, no difference', c.w.l5.n === 5 /* (#86) */ && c.w.l5.h === 0 && c.strk === null && c.diff === null && c.avg === 11);
    check('2h nothing to count: no number anywhere, nothing NaN', !BAD.test(JSON.stringify(S.sxCalc([g(null)], 3.5, 'o', 'n', null))) && S.sxCalc([], 3.5).avg === null);
    const sel = { k: 'p', sp: 'nba', id: '101', n: 'Avery Stone' };
    const sn = S.sxSnaps(sel, { stat: 'pts', part: 'full', from: { mk: 'Points', line: 26.5, proj: 27.3 } }, [g(30), g(24), g(11)]);
    // (1.71.2, F13: the averages say so and say their own number — "Avg last 3 21.7", a tap sets 21.5 —, the last 10's the mean the owner asked
    //  for, not a median under a bare "L10"; F17: the card's own line is "Card"; the season's left out where its games are the same ones)
    check('2i the lines to snap to: the card\'s own (26.5) and the projection (27.3 → 27.5) for the same stat; the average of the last 3 (21.7 → 21.5), and no season\'s chip for the same three games',
      JSON.stringify(sn.map(x => ({ ...x, ...(x.x != null ? { x: Math.round(x.x * 10) / 10 } : {}) }))) === JSON.stringify([{ k: 'posted', label: 'Card', v: 26.5 }, { k: 'proj', label: 'Proj', v: 27.5, x: 27.3 }, { k: 'l10', label: 'Avg last 3', v: 21.5, x: 21.7 }]), sn);
    check('2j …not the deep link\'s own for another stat or part (rebounds; points 1Q); a margin snaps to the line that pushes at it (a median of +2 → −2); a yes / no has none',
      !S.sxSnaps(sel, { stat: 'reb', part: 'full', from: { mk: 'Points', line: 26.5 } }, [g(9)]).some(x => x.k === 'posted') && !S.sxSnaps(sel, { stat: 'pts', part: 'q1', from: { mk: 'Points', line: 26.5 } }, [g(9)]).some(x => x.k === 'posted')
      && S.sxSnaps({ k: 't', sp: 'nba', id: '1' }, { stat: 'mar', lens: 'game' }, [g(6), g(-2)])[0].v === -2 && !S.sxSnaps(sel, { stat: 'dd' }, [g(1)]).length);
  }

  /* ======== 3. the period parser */
  {
    const PL = S.sxPlaysOf(hoopsFeed(), 'nba');
    check('3a the plays as Real means them: the deleted dunk gone, the three sent twice kept once, 202\'s basket Real took back (a later score lower) left out',
      !PL.some(p => p.label === 'dunk') && PL.filter(p => p.additionalInfo?.nbaGameEventId === 2).length === 1 && !PL.some(p => p.additionalInfo?.nbaGameEventId === 5) && PL.length >= 100, PL.length);
    const sum = await S.sxFeedParse(hoopsFeed(), 'nba', 'all');
    const m101 = { min: '30:00', pts: 11, reb: 3, ast: 0, fg: '4/5', '3fg': '2/2', fts: '1/1', stl: 0, blk: 0, to: 1 }, g101 = { sv: sv(m101) };
    const cells = S.sxCells(sum, '101', m101, 'nba');
    const q = k => cells.per[k];
    check('3b points by quarter from Real\'s periodPoints: 5 / 3 / 0 / 3 (11, his line)', q(1).pts === 5 && q(2).pts === 3 && q(3).pts === 0 && q(4).pts === 3, cells.per);
    check('3c the and-1: a made layup (not a three) and its free throw 1/1 in the 2nd; threes 1 in the 1st and 1 in the 4th; field goals 2/2, 1/2, 0/0, 1/1 (the tries from his running line)',
      q(2).fts === '1/1' && q(2)['3fg'] === '0/0' && q(1)['3fg'] === '1/1' && q(4)['3fg'] === '1/1' && q(1).fg === '2/2' && q(2).fg === '1/2' && q(3).fg === '0/0' && q(4).fg === '1/1', [q(1), q(2), q(4)]);
    check('3d rebounds 1 / 1 / 1 / 0: the line\'s jump from 1 to 3 across the half placed by the two plays naming him (exact — not ≈)',
      q(1).reb === 1 && q(2).reb === 1 && q(3).reb === 1 && q(4).reb === 0 && !Object.values(cells.ax).some(a => a.includes('reb')) && !Object.keys(cells.bad).filter(k => k !== 'to').length, { per: cells.per, ax: cells.ax, bad: cells.bad }); // (its review, F5: his TO, which no play places, is "didn't add up" — 8b)
    const s = k => S.sxStatBy('nba', 'p', null, k), vp = (k, part, g = g101, pid = '101') => S.sxValPart(s(k), 'nba', g, sum, pid, part);
    check('3e the parts as the pills ask: points 1Q 5, 1H 8, 2H 3; PRA 1Q 6; rebounds 1H 2; threes 4Q 1; FGA 2Q 2 — all exact',
      vp('pts', 'q1').v === 5 && vp('pts', 'h1').v === 8 && vp('pts', 'h2').v === 3 && vp('pra', 'q1').v === 6 && vp('reb', 'h1').v === 2 && vp('3pm', 'q4').v === 1 && vp('fga', 'q2').v === 2
      && ['pts', 'pra', 'reb', '3pm', 'fga'].every(k => !vp(k, 'q1').ax), ['q1', 'h1', 'h2'].map(p => vp('pts', p)));
    const g103 = { sv: sv({ pts: 0, ast: 2, reb: 0 }) }, a103 = S.sxValPart(s('ast'), 'nba', g103, sum, '103', 'q1');
    check('3f what can\'t be told: 103\'s second assist isn\'t on any play — his 1Q assists are drawn 2 and marked ≈', a103.v === 2 && a103.ax === true && a103.far === false, a103);
    const far = S.sxValPart(s('pts'), 'nba', { sv: sv({ pts: 25, reb: 3 }) }, sum, '101', 'q1');
    check('3g a feed whose plays miss his line by more than a slip (11 of 25): no number for that game, marked "didn\'t add up"', far.v === null && far.far === true, far);
    const notHim = S.sxValPart(s('pts'), 'nba', { sv: sv({ pts: 0 }) }, sum, '555', 'q1');
    check('3h a player the feed never names who scored nothing: 0 in the 1Q, exact', notHim.v === 0 && notHim.ax === false, notHim);
    check('3i a basketball "all" feed of Real\'s notable plays only (under 100): none — never read as a whole game', (x => x === null || (x.none === 1 && !x.P))(await S.sxFeedParse({ plays: hoopsFeed().plays.slice(0, 40) }, 'nba', 'all'))); // (1.73.0, #65: Real answered and has none — `{ none: 1 }`, kept; null before, which was "Real didn't answer")
    // the NHL
    const nh = await S.sxFeedParse(nhlFeed(), 'nhl', 'all'), sh = k => S.sxStatBy('nhl', 'p', null, k);
    const g301 = { sv: sv({ goal: 1, ast: 1, pts: 2, sog: 3, hits: 1, toi: '18:00' }) }, nv = (k, part, g = g301, pid = '301') => S.sxValPart(sh(k), 'nhl', g, nh, pid, part);
    check('3j the NHL: 301\'s goals 1 / 0 / 0, assists 0 / 0 / 1, points 1 / 0 / 1, shots 2 / 1 / 0, hits in the 2nd — every period exact',
      nv('g', 'p1').v === 1 && nv('g', 'p3').v === 0 && nv('a', 'p3').v === 1 && nv('pts', 'p1').v === 1 && nv('pts', 'p3').v === 1 && nv('sog', 'p1').v === 2 && nv('sog', 'p2').v === 1 && nv('hits', 'p2').v === 1 && !nv('sog', 'p1').ax,
      ['p1', 'p2', 'p3'].map(p => [nv('g', p).v, nv('a', p).v, nv('sog', p).v]));
    const g401 = { sv: sv({ 'sv/s': '2/4', toi: '60:00' }) };
    check('3k a goalie: saves 1 / 1 / 0, goals against 1 / 0 / 1 (shots on him less his saves)', nv('sv', 'p1', g401, '401').v === 1 && nv('sv', 'p2', g401, '401').v === 1 && nv('ga', 'p1', g401, '401').v === 1 && nv('ga', 'p3', g401, '401').v === 1,
      ['p1', 'p2', 'p3'].map(p => [nv('sv', p, g401, '401').v, nv('ga', p, g401, '401').v]));
    // soccer
    const sc = await S.sxFeedParse(socFeed(), 'soccer', 'all'), ss = k => S.sxStatBy('soccer', 'p', null, k);
    const g501 = { sv: sv({ min: 90, goal: 1, ast: 0, chance: 4, sot: 2, yellow: 1, red: 0 }) }, cv = (k, part) => S.sxValPart(ss(k), 'soccer', g501, sc, '501', part);
    check('3l soccer\'s halves: shots 2 / 2 (a blocked shot is a shot, not on target), on target 2 / 0, goals 1 / 0, cards 0 / 1; an own goal is no one\'s goal',
      cv('sh', 'h1').v === 2 && cv('sh', 'h2').v === 2 && cv('sot', 'h1').v === 2 && cv('sot', 'h2').v === 0 && cv('g', 'h1').v === 1 && cv('g', 'h2').v === 0 && cv('crd', 'h2').v === 1 && cv('crd', 'h1').v === 0
      && S.sxValPart(ss('g'), 'soccer', { sv: sv({ goal: 0 }) }, sc, '601', 'h2').v === 0, ['h1', 'h2'].map(p => [cv('sh', p).v, cv('sot', p).v, cv('g', p).v, cv('crd', p).v]));
    // football
    const nf = await S.sxFeedParse(nflFeed(), 'nfl', 'all'), sf = k => S.sxStatBy('nfl', 'p', null, k);
    const g701 = { sv: sv({ rec: 2, reyds: 32, tgt: 3, retd: 0 }) }, g702 = { sv: sv({ car: 2, ruyds: 8, rutd: 1 }) }, g700 = { sv: sv({ 'c/att': '2/3', pyds: 32, ptd: 0, int: 0 }) };
    const fv = (k, part, g, pid) => S.sxValPart(sf(k), 'nfl', g, nf, pid, part);
    check('3m football: receiving yards 12 in the 1st, 20 in the 3rd (1H 12, 2H 20 — the 30-yard catch Real called back left out); rushing 5 / 3; the touchdown run in the 2nd; passing yards 1H 12',
      fv('reyds', 'q1', g701, '701').v === 12 && fv('reyds', 'q3', g701, '701').v === 20 && fv('reyds', 'h1', g701, '701').v === 12 && fv('reyds', 'h2', g701, '701').v === 20 && fv('rec', 'h2', g701, '701').v === 1
      && fv('ruyds', 'q1', g702, '702').v === 5 && fv('ruyds', 'q2', g702, '702').v === 3 && fv('atd', 'q2', g702, '702').v === 1 && fv('atd', 'q1', g702, '702').v === 0 && fv('pyds', 'h1', g700, '700').v === 12,
      [fv('reyds', 'q1', g701, '701'), fv('reyds', 'q3', g701, '701'), fv('ruyds', 'q2', g702, '702'), fv('pyds', 'h1', g700, '700')]);
  }

  /* ======== 4. the reads */
  S.cur.game = { id: 9500, season: 2027, status: 'scheduled', awayTeamId: 2, homeTeamId: 1, awayTeam: { key: 'BBB', name: 'Bees' }, homeTeam: { key: 'AAA', name: 'Aces', overallRank: 4 }, dateTime: T(2027, 1, 9) };
  S.cur.sport = 'nba'; S.cur.gameId = 9500;
  S.view.open = true; S.view.sx = { mode: 'p' };
  const sel = { k: 'p', sp: 'nba', id: '101', n: 'Avery Stone' };
  {
    calls.length = 0;
    let e = S.sxEnt(sel);
    check('4a opening a player: his card and this season\'s log asked at once (the game on screen\'s season), the page waits', e.st === 'load' && !BAD.test(JSON.stringify(e)));
    await wait(500); e = S.sxEnt(sel);
    check('4b …2 GETs in all: /players/101/sport/nba and its seasonfeed?season=2027&limit=200; the card: name, team, position, the next game (the game on screen)',
      calls.length === 2 && n(/^\/players\/101\/sport\/nba$/) === 1 && n(/seasonfeed\?season=2027&limit=200$/) === 1 && e.st === 'ok' && e.card.n === 'Avery Stone' && e.card.key === 'AAA' && e.card.pos === 'G' && e.cur === 2027 && e.last === 2026 && /AAA vs BBB/.test(e.card.next.txt), { calls: calls.map(c => c.p), card: e.card });
    let r = S.sxSeries(sel, { stat: 'pts', part: 'full' });
    check('4c the whole game\'s points, newest first, from the log alone (no read): 11, 24, 30 — the game he didn\'t play left out; "@" / "vs", the score, W / L, minutes, the tries beside',
      calls.length === 2 && r.st === 'ok' && r.games.map(g => g.v).join() === '11,24,30' && r.games[0].at === '@' && r.games[0].opp === 'BBB' && r.games[0].sc === '11-0' && r.games[0].wl === 'W' && r.games[1].at === 'vs' && r.games[0].min === '30m'
      && r.games[0].vol[0][0] === 'FGA' && r.games[0].vol[0][1] === 5 && !BAD.test(JSON.stringify(r)), r.games.map(g => [g.v, g.at, g.opp, g.sc, g.wl, g.min]));
    const c = S.sxCalc(r.games, 20.5, 'o', 'n', '2');
    check('4d …and its hit rates over 20.5: 2 of 3, H2H vs BBB 1 of 2', c.w.l5.h === 2 && c.w.l5.n === 3 && c.w.h2h.n === 2 && c.w.h2h.h === 1, c.w);
    S.sxEnt({ k: 'p', sp: 'nba', id: '150', n: 'Quiet Bench' }); await wait(400);
    const nb = calls.length; S.sxEnt(sel); r = S.sxSeries(sel, { stat: 'reb', part: 'full' }); await wait(200);
    check('4e a second open of the same player (after another lookup): no read at all', calls.length === nb && S.sxEnt(sel).st === 'ok', calls.slice(nb).map(x => x.p));
    // filters
    r = S.sxSeries(sel, { stat: 'pts', part: 'full', venue: 'home' });
    const h2 = S.sxSeries(sel, { stat: 'pts', part: 'full', opp: 'h2h' });
    check('4f Home: his two home games (24, 30); H2H against the next opponent (the game on screen\'s BBB): 11, 30', r.games.map(g => g.v).join() === '24,30' && h2.games.map(g => g.v).join() === '11,30', [r.games.map(g => g.v), h2.games.map(g => g.v)]);
    let b = S.sxSeries(sel, { stat: 'pts', part: 'full', sea: 'both' });
    check('4g Season "both": last season\'s log is read only now (one GET) — this season\'s games at once, the page says it is reading last season', b.st === 'load' && /Reading last season…/.test(b.note) && b.games.length === 3 && !BAD.test(b.note), b.note);
    await wait(400); b = S.sxSeries(sel, { stat: 'pts', part: 'full', sea: 'both' });
    check('4h …then 4 games, this season\'s and last (9) (1.71.2: the page\'s own words say which season — the answer line, the filter, the caption — so the note says it no more)', b.st === 'ok' && b.games.map(g => g.v).join() === '11,24,30,9' && !b.note && n(/season=2026&limit=200$/) === 1, { v: b.games.map(g => g.v), note: b.note });
    let w = S.sxSeries(sel, { stat: 'pts', part: 'full', wo: { id: '103', n: 'Casey Reed', on: 'with' } });
    check('4i With a teammate: his log read only once chosen (the page waits)', w.st === 'load' && /Casey Reed/.test(w.note), w.note);
    await wait(400); w = S.sxSeries(sel, { stat: 'pts', part: 'full', wo: { id: '103', n: 'Casey Reed', on: 'with' } });
    const wo = S.sxSeries(sel, { stat: 'pts', part: 'full', wo: { id: '103', n: 'Casey Reed', on: 'without' } });
    check('4j …With: the games both played (11, 30); Without: the rest (24)', w.games.map(g => g.v).join() === '11,30' && wo.games.map(g => g.v).join() === '24' && /With Casey Reed: 2 games/.test(w.note), [w.games.map(g => g.v), wo.games.map(g => g.v), w.note]);
    // a part
    const before = calls.length;
    let p1 = S.sxSeries(sel, { stat: 'pts', part: 'q1' });
    check('4k points 1Q: each of his last 10 games\' play feeds asked (3 here), the scoring-only view — it carries every point', p1.st === 'ok' && p1.want === 3 && /^1Q from Real's play-by-play \(0 of 3 games read so far\)/.test(p1.note) /* (1.73.0's review, moved: the source with no count of its own — "of the last 3 games" stood under a chart of others) */, p1.note);
    await wait(300); S.sxSeries(sel, { stat: 'pts', part: 'q1' }); await wait(900); S.sxSeries(sel, { stat: 'pts', part: 'q1' }); await wait(900); p1 = S.sxSeries(sel, { stat: 'pts', part: 'q1' }); /* (1.88.0: a game whose feed doesn't say it is looked for in the other play-by-play once; nobody answers here) */ // (the page draws again as an answer lands: 1.73.0's own-plays read refused, the feeds are asked at that draw)
    // (1.73.0, #2: his season's own plays are asked first, one read — 404 in this stand-in Real, so the page goes on by each game's feed as before)
    const OWN = /\/plays\/recent\?/, feeds = calls.slice(before).map(c => c.p).filter(p => !OWN.test(p));
    check('4l …3 reads, all view=scoring; the 1Q points: 5 in game 9001; the two whose feeds don\'t name him are no number ("didn\'t add up")',
      feeds.length === 3 && feeds.every(p => /view=scoring/.test(p)) && p1.games[0].v === 5 && p1.games[1].v === null && p1.games[2].v === null && p1.have === 3 && /2 didn't add up/.test(p1.note), { feeds, v: p1.games.map(g => g.v), note: p1.note });
    const before2 = calls.length, nOwn = calls.filter(c => OWN.test(c.p)).length; check('4l2 …his own plays asked once, one read, before them (1.73.0, #2)', !SRC.includes('/plays/recent?season=') || nOwn === 1, nOwn);
    let rb = S.sxSeries(sel, { stat: 'reb', part: 'h1' }); await wait(900); rb = S.sxSeries(sel, { stat: 'reb', part: 'h1' });
    check('4m rebounds 1H: the whole feed (view=all) — the scoring view has none — read once a game: 2 in 9001', calls.slice(before2).every(c => /view=all/.test(c.p)) && calls.length - before2 === 3 && rb.games[0].v === 2, { reads: calls.slice(before2).map(c => c.p), v: rb.games.map(g => g.v) });
    const before3 = calls.length; p1 = S.sxSeries(sel, { stat: 'pts', part: 'h1' }); await wait(300);
    check('4n points 1H after that: the whole feed kept is used — no read; 8 in 9001', calls.length === before3 && p1.games[0].v === 8, calls.slice(before3).map(c => c.p));
    // a team
    const tsel = { k: 't', sp: 'nba', id: '1', n: 'Aces', key: 'AAA' };
    const bt = calls.length;
    let te = S.sxEnt(tsel); await wait(500); te = S.sxEnt(tsel);
    check('4o opening a team: its season feed and its schedule (2 GETs); its record 2-1, its rank (the game on screen\'s), its next game from the schedule',
      calls.length - bt === 2 && te.st === 'ok' && te.card.rec === '2-1' && te.card.rank === 4 && /AAA vs DDD/.test(te.card.next.txt) && te.card.next.opp === 'DDD' /* (1.71.2's review: the page names him where no game of the sample is against him) */, { reads: calls.slice(bt).map(c => c.p), card: te.card });
    const T1 = (stat, lens, part = 'full', x = {}) => S.sxSeries(tsel, { stat, lens, part, ...x }), vs = r2 => r2.games.map(g => g.v).join();
    check('4p For / Against / Game from the schedule\'s scores (no read): points 110, 98, 120; allowed 100, 104, 118; totals 210, 202, 238; margins 10, −6, 2',
      vs(T1('pts', 'for')) === '110,98,120' && vs(T1('pts', 'against')) === '100,104,118' && vs(T1('tot', 'game')) === '210,202,238' && vs(T1('mar', 'game')) === '10,-6,2' && calls.length - bt === 2,
      [vs(T1('pts', 'for')), vs(T1('pts', 'against')), vs(T1('tot', 'game')), vs(T1('mar', 'game'))]);
    const bt2 = calls.length;
    let rf = T1('reb', 'for'); await wait(400); rf = T1('reb', 'for');
    check('4q rebounds For: the season\'s team box game by game — one read for the season: 45, 38, 41', vs(rf) === '45,38,41' && calls.length - bt2 === 1 && /^\/teamstretch\/1\//.test(calls[bt2].p), { v: vs(rf), reads: calls.slice(bt2).map(c => c.p) });
    const bt3 = calls.length;
    let ra = T1('reb', 'against'); await wait(900); ra = T1('reb', 'against');
    check('4r rebounds Against: each game\'s box (3 reads, the newest 20 at most): 40, 50, 44; every one read, nothing to say (1.71.2, F43: the note counts them only while some are missing)', vs(ra) === '40,50,44' && calls.length - bt3 === 3 && ra.have === 3 && ra.want === 3 && !ra.note, { v: vs(ra), note: ra.note });
    const bt4 = calls.length;
    const q1f = T1('pts', 'for', 'q1'), q1a = T1('pts', 'against', 'q1'), h1t = T1('tot', 'game', 'h1'), q1m = T1('mar', 'game', 'q1'), trb = T1('treb', 'game');
    check('4s the 1Q from the boxes already read (no read): For 30, 20, 28; Against 25, 26, 30; the 1H total 105, 102, 116; the 1Q margin 5, −6, −2; both sides\' rebounds 85, 88, 85',
      vs(q1f) === '30,20,28' && vs(q1a) === '25,26,30' && vs(h1t) === '105,102,116' && vs(q1m) === '5,-6,-2' && vs(trb) === '85,88,85' && calls.length === bt4, [vs(q1f), vs(q1a), vs(h1t), vs(q1m), vs(trb)]);
    const hc = S.sxCalc(T1('pts', 'for').games, 105.5, 'o', 'n', '2');
    check('4t a team\'s H2H vs BBB (2 games, both over 105.5) and its venue split', hc.w.h2h.n === 2 && hc.w.h2h.h === 2 && hc.home.n === 2 && hc.away.n === 1, hc.w.h2h);
    const bt5 = calls.length;
    let mt = S.sxMatch(sel, '2'); await wait(400); mt = S.sxMatch(sel, '2');
    check('4u the matchup card: the opponent\'s season feed (one read) beside the side\'s own already held — ranks, the defence marked', mt.st === 'ok' && mt.src === 'feed' && mt.rows.some(x => x.label === 'Points' && x.them === '112.0' && x.themRank === 3 && x.us === '108.5') && mt.rows.some(x => /^Def · /.test(x.label)) && calls.length - bt5 === 1, { mt, reads: calls.slice(bt5).map(c => c.p) });
    let tm = S.sxTeammates(sel); await wait(400); tm = S.sxTeammates(sel);
    check('4v With / Without\'s teammates: his team\'s roster (read when the filter opens), himself left out, a player out marked', tm.st === 'ok' && tm.list.length === 2 && tm.list.find(x => x.id === '104').out === true && !tm.list.some(x => x.id === '101'), tm);
    // nothing while hidden, nothing after sxAbort
    const bh = calls.length; doc.hidden = true; vis();
    let eh = S.sxEnt({ k: 'p', sp: 'nba', id: '160', n: 'Hidden Tab' }); await wait(300); eh = S.sxEnt({ k: 'p', sp: 'nba', id: '160', n: 'Hidden Tab' });
    check('4w the tab hidden: nothing read, the page says it is paused', calls.length === bh && eh.st === 'load' && eh.why === 'Paused while this tab is in the background', { reads: calls.slice(bh).map(c => c.p), why: eh.why });
    doc.hidden = false;
    S.sxEnt({ k: 'p', sp: 'nba', id: '170', n: 'Gone Away' }); S.sxAbort(); await wait(400);
    check('4x a lookup dropped at once (🔍 closed: sxAbort): its reads never go', !calls.slice(bh).some(c => /\/players\/170\//.test(c.p)), calls.slice(bh).map(c => c.p));
    S.sxEnt({ k: 'p', sp: 'nba', id: '170', n: 'Gone Away' }); doc.hidden = true; vis(); doc.hidden = false; await wait(400);
    check('4y …and the tab going to the background drops them too', !calls.slice(bh).some(c => /\/players\/170\//.test(c.p)), calls.slice(bh).map(c => c.p));
    S.view.sx = null; S.sxEnt({ k: 'p', sp: 'nba', id: '180', n: 'Closed' }); await wait(300); S.view.sx = { mode: 'p' };
    check('4z 🔍 not showing: nothing read', !calls.some(c => /\/players\/180\//.test(c.p)));
    // a feed Real fails
    feedFail = true;
    const sel2 = { k: 'p', sp: 'nba', id: '101', n: 'Avery Stone' };
    S.sxEnt(sel2);
    // (its kept feeds hold — a new stat that needs nothing new reads nothing, as 4n)
    feedFail = false;
    // search: Real refuses it
    const ds = JSON.stringify(Object.keys((S.diag && S.diag.items) || {})), bs = calls.length;
    let sr = S.sxSearch('av', 'nba', 'p');
    check('4aa a search: the players the panel already knows answer at once (Avery Stone, from his card)', sr.items.some(x => x.id === '101' && x.n === 'Avery Stone'), sr.items);
    await wait(400); sr = S.sxSearch('av', 'nba', 'p');
    check('4ab Real refuses the search (401): search on Real off for the tab, said once — the known players still listed', S.sxSearchOff === true && /isn't available on this tab/.test(sr.note) && sr.items.some(x => x.id === '101') && calls.slice(bs).map(c => c.p).filter(p => !/\/games\/9500\/sport\/nba\/players$/.test(p) /* (1.73.0, #17: with nobody of the game held, its own player list is read too, once) */).map(p => p.replace(/^.*?(\/(?:players|teams)\/)/, '$1')).join() === '/players/sport/nba/search?query=av&includeNoOneOption=false' /* (1.84.14: the teams' read, still waiting its turn as the refusal lands, is dropped; the path as Real's own pickers ask it) */, { off: S.sxSearchOff, note: sr.note, reads: calls.slice(bs).map(c => c.p) });
    check('4ac …never taken for the sign-in expiring: no note in the problem log, Real still readable', JSON.stringify(Object.keys((S.diag && S.diag.items) || {})) === ds && S.canRead() === true, { diag: Object.keys((S.diag && S.diag.items) || {}) });
    S.sxSearch('ave', 'nba', 'p'); S.sxSearch('stone', 'nba', 'p'); await wait(300);
    const b4 = calls.length; S.sxEnt({ k: 'p', sp: 'nba', id: '150', n: 'Quiet Bench' }); S.sxTeammates(sel); await wait(200);
    check('4ad …and no search read after (more typing): the first one in all (1.84.14: two before); the other reads go on', calls.slice(bs).filter(c => /\/sport\/\w+\/search/.test(c.p)).length === 1 && calls.slice(bs).filter(c => /\/search\?/.test(c.p)).length <= 2 /* (…and its older search, which stands in: one a text, until it is refused too) */, calls.slice(bs).filter(c => /search/.test(c.p)).map(c => c.p));
    check('4ae one letter: "Type 2 letters or more"', /2 letters/.test(S.sxSearch('a', 'nba', 'p').note));
    check('4af only ever GET', calls.every(c => c.m === 'GET'), [...new Set(calls.map(c => c.m))]);
  }
  { // a search Real answers (a fresh load: sxSearchOff is the tab's)
    const calls2 = [];
    const S2 = load(['sxSearch', 'view', 'cur', 'wrappedFetch', '~sxSearchOff'], {}, { file: process.env.RP_FILE || undefined,
      win: { Response: class { json() { return Promise.resolve({}); } }, location: { reload() {} }, addEventListener() {} },
      fetch: async url => { url = String(url); if (/livefeed/.test(url)) return RJ(200, {}); const p = url.replace('https://web.realapp.com', ''); calls2.push(p); await wait(5); return RJ(200, /\/teams\//.test(p) ? { teams: [{ id: 55, key: 'TAR', name: 'Tarantulas' }] } : { players: [{ id: 777, firstName: 'Tara', lastName: 'Quinn', position: 'F', team: 'BBB', teamId: 2 }] }); },
      doc: { hidden: false, readyState: 'interactive', addEventListener() {} }, setTimeout: ST });
    await S2.wrappedFetch('https://web.realapp.com/livefeed/all/feed', { headers: { 'real-request-token': 'tok' } });
    S2.view.open = true; S2.view.sx = { mode: 'p' };
    let r = S2.sxSearch('ta', 'nba', 'p'); await wait(300); r = S2.sxSearch('ta', 'nba', 'p');
    check('4ag a search Real answers: its players listed (name, position · team), then its teams (1.71.2, F20)', r.remote && !r.err && r.items.some(x => x.id === '777' && x.n === 'Tara Quinn' && x.sub === 'F · BBB') && r.items.findIndex(x => x.id === '55' && x.k === 't') > r.items.findIndex(x => x.id === '777') && calls2.length === 2, r);
    r = S2.sxSearch('tar', 'nba', 'p'); await wait(200); r = S2.sxSearch('tara q', 'nba', 'p');
    check('4ah typing on: the kept shorter answer (under 20 names) filtered — no new read', calls2.length === 2 && r.items.some(x => x.id === '777'), calls2);
  }

  /* ======== 5. empty data, and nothing odd drawn */
  {
    const q = { k: 'p', sp: 'nba', id: '150', n: 'Quiet Bench' };
    const e0 = S.sxSeries(q, { stat: 'pts' }), eX = S.sxSeries(q, { stat: 'pts', seaX: true }); await wait(300); const e = S.sxSeries(q, { stat: 'pts' });
    check('5a a season with no games: said, with the way out (1.74.0, #84: last season\'s is looked at by itself, and with none there either both are said to be empty; "this season" picked by hand stays it)', /Reading last season/.test(e0.note) && e.st === 'ok' && !e.games.length && e.note === 'No games played this season or last' && e.seaNone === 'both' && eX.note === 'No games played this season', { e0: e0.note, eX: eX.note, e });
    const t = S.sxSeries({ k: 't', sp: 'tennis', id: '9' }, { stat: 'gw' });
    check('5b a tennis or golf "team": none — "look up a player"', /Tennis has no team numbers — look up a player/.test(t.note), t.note);
    const m = S.sxSeries(sel, { stat: 'fsc', part: 'q1' });
    check('5c a part a stat isn\'t counted by (the first basket\'s 1Q): the whole game, said', m.part === 'full' && /1Q isn't counted for first basket of the game — the whole game is shown/.test(m.note), m.note);
    const nothing = S.sxEnt(null), ns = S.sxSeries(null, {});
    check('5d nothing to look up: said, never a crash', nothing.st === 'err' && ns.st === 'err' && ns.note === 'Nothing to look up');
    const all = [S.sxEnt(sel), S.sxSeries(sel, { stat: 'pts', part: 'q1' }), S.sxSeries(sel, { stat: 'reb', part: 'q4' }), S.sxSeries(sel, { stat: 'dd' }), S.sxSeries({ k: 't', sp: 'nba', id: '1' }, { stat: 'reb', lens: 'against', part: 'full' }),
      S.sxSeries({ k: 't', sp: 'nba', id: '1' }, { stat: 'mar', lens: 'game', part: 'q2' }), S.sxSnaps(sel, { stat: 'pts' }, S.sxSeries(sel, { stat: 'pts' }).games), S.sxQuick(), S.sxSearch('zz', 'all', 't'), S.sxMatch(sel, '2'), S.sxTeammates(sel)];
    const txt = JSON.stringify(all);
    check('5e nothing drawn holds "undefined", "NaN", "[object Object]" or "null%"', !BAD.test(txt), (txt.match(BAD) || [])[0]);
  }

  /* ======== 6. the recent lookups, the quick list, a panel row → Real's ids */
  {
    for (let i = 0; i < 15; i++) S.sxRecentAdd({ k: 'p', sp: 'nba', id: String(200 + i), n: `Player ${i}`, key: 'AAA', tid: '1', pos: 'G', extra: { line: 25.5 } });
    S.sxRecentAdd({ k: 'p', sp: 'nba', id: '203', n: 'Player 3', key: 'AAA' });
    const R = S.sxRecent(), raw = store.sxRecent;
    check('6a the recent lookups: 12 at most, the newest first, one entry a player (a repeat moves up), ids and names only — nothing else stored',
      R.length === 12 && R[0].id === '203' && R.filter(x => x.id === '203').length === 1 && raw.every(x => Object.keys(x).every(k => ['k', 'sp', 'id', 'n', 'at', 'key', 'tid'].includes(k))) && Object.keys(store).filter(k => /^sx/i.test(k)).join() === 'sxRecent', raw.slice(0, 2));
    S.cur.liveBox = [{ playerId: 101, teamId: 1, position: 'G', player: { id: 101, firstName: 'Avery', lastName: 'Stone', position: 'G' }, statValues: [] }, { playerId: 102, teamId: 1, player: { id: 102, firstName: 'Jordan', lastName: 'Hale' }, statValues: [] },
      { playerId: 202, teamId: 2, player: { id: 202, firstName: 'Jamie', lastName: 'Hale' }, statValues: [] }, { playerId: 203, teamId: 2, player: { id: 203, firstName: 'Kim', lastName: 'Fox' }, statValues: [], didNotPlay: true, didNotPlayDisplay: 'Inactive' }];
    const Q = S.sxQuick();
    check('6b the quick list (no read): the game on screen\'s two sides and its players from the box (an inactive player left out), the recent lookups',
      Q.game.teams.map(t => t.key).join() === 'BBB,AAA' && Q.game.players.map(p => p.id).join() === '101,102,202' && Q.game.players[0].sub === 'G · AAA' && Q.recent.length === 12, Q.game);
    const rs = (t, k) => JSON.stringify(S.sxResolve(t, null, k));
    check('6c a panel row → Real\'s ids: "Avery Stone", "A. Stone" (one A. Stone) → 101 of AAA; "J. Hale" (two J. Hales) → none; "Jamie Hale" → 202; the team "AAA" / "Bees" → its side',
      S.sxResolve({ player: 'Avery Stone' }, null, 'p')?.id === '101' && S.sxResolve('A. Stone', null, 'p')?.key === 'AAA' && S.sxResolve('J. Hale', null, 'p') === null && S.sxResolve('Jamie Hale', null, 'p')?.id === '202'
      && S.sxResolve({ team: 'AAA' }, null, 't')?.id === '1' && S.sxResolve('Bees', null, 't')?.id === '2' && S.sxResolve({ team: 'game' }, null, 't') === null, [rs('A. Stone', 'p'), rs('J. Hale', 'p'), rs('Bees', 't')]);
    check('6d a row of another game\'s reading (its sides not the game on screen\'s): none', S.sxResolve('Avery Stone', { sport: 'nba', names: { a: 'Zebras', h: 'Yaks' } }, 'p') === null);
  }

  /* ======== 7. decoupling */
  {
    const body = name => { const i = SRC.search(new RegExp(`\\n  (?:async )?function\\*? ?${name}\\(`)); if (i < 0) return null; const j = SRC.indexOf('\n  }\n', i); return SRC.slice(i, j); };
    const P = ['collect', 'brief', 'briefGen', 'askClaude', 'calibrate', 'psApply', 'fillAlts', 'soccerAlts', 'priceCheck', 'flipCheck', 'gradeOne', 'gradeOne0', 'updateLearn', 'pbpSummary', 'genLines', 'genLinesGen', 'trackPick', 'trackPick0', 'liveBase', 'learnBlock'];
    const found = P.map(nm => [nm, body(nm)]).filter(([, b]) => b), named = found.filter(([, b]) => /\bsx[A-Z]\w*|\bSX_[A-Z]/.test(b)).map(([nm]) => nm);
    check(`7a no projection, reading, prompt, learner, grading or tracker function names the explorer (${found.length} read)`, found.length >= 14 && !named.length, named);
    const a = SRC.indexOf('/* 1.71.0 — the stat explorer: engine'), z = SRC.indexOf('/* ---- 1.71.0 — the stat explorer: engine (end) */');
    const eng = a > 0 && z > a ? SRC.slice(a, z).replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/[^\n]*/g, '') : '';
    const bad = ['memoPut(', 'cachePut(', 'fixSet(', 'GM_setValue(', 'GM_xmlhttpRequest(', 'askClaude(', 'claudeJson(', 'edgeSend(', 'note(', 'noteOnce(', 'fetch(', '/intellisearch', 'pbp2:', 'flow2:', 'gfeed:', "'ra:", 'keydown', 'keyup', 'keypress', 'accesskey', 'moneyline', 'Moneyline', 'oneyLine', 'odds', 'Odds', 'juice', 'payout'].filter(w => eng.includes(w));
    // (1.77.0, moved: a side's past games bring the total and the spread they had, the NUMBERS alone — the owner, Dec 23 2026, asked "Can the explorer show Real's old total and spread numbers for teams, never prices?": "Sure". Those two fields, in the one
    //  place that reads them — and the side the spread is given of, spreadTeamId, an id: its review —, and no other field with a price's or a line's name)
    const lineWords = [...eng.matchAll(/\bg\.(overUnder|pointSpread)\b/g)].length, lineAll = [...eng.matchAll(/overUnder|pointSpread|[Ss]pread(?:Line|Price|Odds)|[Tt]otal(?:Line|Price|Odds)/g)].length, inSee = (/const sxLhSg = [\s\S]*?function sxLhSee\([\s\S]*?\n  }\n/.exec(eng) || [''])[0], seeN = [...inSee.matchAll(/overUnder|pointSpread/g)].length;
    const writes = [...eng.matchAll(/\bgs\(\s*'([^']+)'/g)].map(m => m[1]);
    check('7b the engine writes nothing but sxRecent, the star\'s own list (1.77.0: sxSaved) and his own words for people (1.81.0: sxOwnWords), reads Real only through realGetRaw (noKeep), never AI search, a price word (the past games\' two line numbers apart) or a key handler', eng.length > 20000 && !bad.length && lineAll === lineWords && lineAll === seeN && [...eng.matchAll(/spreadTeamId/g)].length === [...inSee.matchAll(/spreadTeamId/g)].length && writes.join() === 'sxRecent,sxRecent,sxOln' /* (1.84.63: tonight's lines of ours, as first said) */ && [...eng.matchAll(/\bgs\(/g)].length === 4 && [...eng.matchAll(/\bgs\(SX_OWN_KEY, /g)].length === 1 && /SX_OWN_KEY = 'sxOwnWords'/.test(eng) && [...eng.matchAll(/\bgsOk\(/g)].length === 4 && [...eng.matchAll(/\bgsOk\(SX_SV_KEY, /g)].length === 3 /* (feedback batch, Dec 27 2026: a write storage refuses is known, so it is never said to be saved, and put back where its copy was refused; the copies are the block outside's to write) */ && /const SX_SV_KEY = 'sxSaved'/.test(eng) && /realGetRaw\(path, \{ signal: sig, noKeep: true/.test(eng), { bad, writes, lineAll, lineWords, seeN });
    check('7c the search refusal\'s own rule sits beside each 401 rule of the reads (realGetRaw0 and realGetApp) and matches only the two search paths and a player\'s own plays (1.73.0, #2)',
      (SRC.match(/&& SX_SOFT\.test\(pat\)(?: && !\(retry && Date\.now\(\) - usedAt >= 270000\))?\) throw Object\.assign\(new Error\('refused'\)/g) || []).length === 2 && SRC.includes('const SX_SOFT = /^\\/(?:(players|teams)\\/sport\\/\\w+\\/)?search$|^\\/players\\/#\\/sport\\/\\w+\\/plays\\/recent$/;' /* (1.84.14: and Real's older /search, which stands in when the first is refused) */));
  }

  /* ======== 8. its review (Fable, adversarial, on the merged build): each check fails on the build before the fix */
  {
    const nm = n => SRC.includes(n);
    // F5: a running-line stat his line has more of than the plays can place — no number, never a guess drawn as ≈
    const st = S.sxStatBy('nba', 'p', null, 'reb'), g8 = { sv: sv({ min: '30:00', pts: 10, reb: 8, ast: 2, fg: '4/9', '3fg': '1/3', fts: '1/2' }) };
    const sum8 = { v: 1, vw: 'all', np: 4, P: { 101: { t: '1', x: { 1: { pts: 4, fgm: 2, tpm: 0, ftm: 0, fta: 0 }, 2: { pts: 3, fgm: 1, tpm: 1, ftm: 0, fta: 0 }, 3: { pts: 3, fgm: 1, tpm: 0, ftm: 1, fta: 2 } } } }, N: {}, cov: null };
    const r8 = ['q1', 'q2', 'h1', 'h2'].map(p => S.sxValPart(st, 'nba', g8, sum8, '101', p));
    check('8a F5: 8 rebounds on his line and no running line of his in the feed — no number for any part ("didn\'t add up"), not 8 put in the 1st', r8.every(x => x.v === null && x.far === true), r8);
    const sum8b = { ...sum8, N: { 101: { reb: { w: [101, 3, 201, 3], l: 6, k: 201 } } } /* (1.74.0: counts by the minute — period 1, minute 1: 3 … —, the last of them and its minute) */ }, g8b = { sv: sv({ min: '30:00', pts: 10, reb: 7, fg: '4/9', '3fg': '1/3', fts: '1/2' }) };
    const r8b = S.sxValPart(st, 'nba', g8b, sum8b, '101', 'q2');
    check('8b …one rebound past his running line (the measured slip across a period\'s end): still placed, ≈ — 4 in the 2nd', r8b.v === 4 && r8b.ax === true && r8b.far === false, r8b);
    // N2: one stale play takes back the basket before it only
    let sq = 0; const pl = (type, a, h, o = {}) => ({ id: ++sq, sequence: sq, period: 1, type, teamId: 1, awayTeamScore: a, homeTeamScore: h, additionalInfo: { nbaGameEventId: sq }, ...o });
    const PLx = [pl('FieldGoalMade', 47, 2, { primaryPlayerId: 101 }), pl('FieldGoalMade', 49, 2, { primaryPlayerId: 101 }), pl('Substitution', 46, 2), pl('FieldGoalMade', 51, 2, { primaryPlayerId: 101 })];
    for (let i = 0; i < 110; i++) PLx.push(pl('Substitution', 51, 2));
    const kept = S.sxPlaysOf({ plays: PLx }, 'nba').filter(p => p.type === 'FieldGoalMade').map(p => p.awayTeamScore);
    check('8c N2: a stale lower score drops the basket just before it (49), never every basket above it (47 kept)', kept.join() === '47,51', kept);
    // N4: a window of minutes
    check('8d N4: "Points in first 3 minutes" is never the whole game\'s points, nor Minutes (1.74.0: the first 3 minutes\' points); a window from the middle opens none', JSON.stringify(S.sxStatOf('nba', 'p', 'Points in first 3 minutes')) === '{"stat":"pts","part":"g","cw":"f","mn":3}' && S.sxStatOf('soccer', 't', 'Total Corners (40-60 mins)') === null && !!S.sxStatOf('nba', 'p', 'Points'), S.sxStatOf('nba', 'p', 'Points in first 3 minutes'));
    // N1: an answer too big to keep is held as failed
    check('8e N1: an answer too big to keep is not kept and is held a minute as failed — never read again at the next draw', nm('return false; // (its review, N1') && /if \(x == null \|\| !sxPut\(path, x,/.test(SRC));
    // the newest N read where more games are listed
    // (1.73.0, #14: ids of their own — 9500 is this test's game on screen, not begun, and a row of it with no word of its state is never a finished game)
    const LOG12 = { statsInfo: { season: 2027 }, playerBoxScores: Array.from({ length: 14 }, (_, i) => ({ ...logRow(9600 + i, `2027-01-${String(20 - i).padStart(2, '0')}`, { home: !!(i % 2), opp: 2, ok: 'BBB', on: 'Bees', us: 100, them: 90, sv: { min: '30:00', pts: 10 + i, reb: 3, fg: '4/8', '3fg': '1/2', fts: '1/1' } }), playerId: 105 })) };
    const old = answer0; answerX.f = p => (p === '/players/105/sport/nba' ? RJ(200, { ...CARD, player: { ...CARD.player, id: 105 } }) : p === '/players/105/sport/nba/seasonfeed?season=2027&limit=200' ? RJ(200, LOG12) : old(p));
    const s105 = { k: 'p', sp: 'nba', id: '105', n: 'Twelve Games' }; S.sxEnt(s105); await wait(400); S.sxEnt(s105);
    S.sxSeries(s105, { stat: 'pts', part: 'q1' }); await wait(300); // (1.73.0: his season's own plays asked first, 404 here)
    const c12 = S.sxSeries(s105, { stat: 'pts', part: 'q1' }), f12 = S.sxSeries(s105, { stat: 'pts', part: 'full' });
    check('8f N8: a part read for the newest 10 of 14 games says so (cap 10); the whole game has no cap', c12.cap === 10 && f12.cap === 0 && f12.games.length === 14, /* (1.73.0's review: 12 games before — the 3 or fewer left past the newest 10 are read with them) */ { cap: c12.cap, full: f12.cap, n: f12.games.length });
  }
  { // F6: With / Without by the side he played for in that game
    const calls6 = [];
    const row6 = (gid, day, tid, opp, pts, pid = 101) => ({ gameId: gid, playerId: pid, teamId: tid, awayTeamId: opp, homeTeamId: tid, opponentTeamId: opp, awayTeam: { key: 'O' + opp, name: 'Opp' }, homeTeam: { key: 'T' + tid, name: 'Us' }, awayTeamScore: 90, homeTeamScore: 100, gameResultLabel: 'W', season: 2027, seasonType: 'Regular Season', day, dateTime: `${day}T23:00:00Z`, statValues: SV({ min: '30:00', pts }) });
    // 101 plays for 1 now (9001, 9007) and played for 2 before (9005); 103 — the teammate now — was on 5 when 5 met 1 (9007)
    const L101 = { statsInfo: { season: 2027 }, playerBoxScores: [row6(9001, '2027-01-20', 1, 2, 11), row6(9007, '2027-01-10', 1, 5, 22), row6(9005, '2026-12-20', 2, 3, 33)] };
    const L103 = { statsInfo: { season: 2027 }, playerBoxScores: [row6(9001, '2027-01-20', 1, 2, 4, 103), row6(9007, '2027-01-10', 5, 1, 6, 103)] };
    const S6 = load(['sxSeries', 'sxEnt', 'view', 'cur', 'wrappedFetch'], {}, { file: process.env.RP_FILE || undefined,
      win: { Response: class { json() { return Promise.resolve({}); } }, location: { reload() {} }, addEventListener() {} },
      fetch: async url => { url = String(url); if (/livefeed/.test(url)) return RJ(200, {}); const p = url.replace('https://web.realapp.com', ''); calls6.push(p); await wait(5);
        return p === '/players/101/sport/nba' ? RJ(200, CARD) : p === '/players/101/sport/nba/seasonfeed?season=2027&limit=200' ? RJ(200, L101) : p === '/players/103/sport/nba/seasonfeed?season=2027&limit=200' ? RJ(200, L103) : RJ(404, {}); },
      doc: { hidden: false, readyState: 'interactive', addEventListener() {} }, setTimeout: ST });
    await S6.wrappedFetch('https://web.realapp.com/livefeed/all/feed', { headers: { 'real-request-token': 'tok' } });
    S6.view.open = true; S6.view.sx = { mode: 'p' }; S6.cur.sport = 'nba';
    const s6 = { k: 'p', sp: 'nba', id: '101', n: 'Avery Stone' }; S6.sxEnt(s6); await wait(300); S6.sxEnt(s6);
    const q6 = on => ({ stat: 'pts', part: 'full', wo: { id: '103', n: 'Casey Reed', on } });
    for (let i = 0; i < 20 && S6.sxSeries(s6, q6('with')).st !== 'ok'; i++) await wait(250); // (the draws ask: his log, then the teammate's)
    const w6 = S6.sxSeries(s6, { stat: 'pts', part: 'full', wo: { id: '103', n: 'Casey Reed', on: 'with' } }), o6 = S6.sxSeries(s6, { stat: 'pts', part: 'full', wo: { id: '103', n: 'Casey Reed', on: 'without' } });
    check('8g F6: With a teammate — only the game they played on the same side (11), never the meeting before the trade (22); Without — his games for his team now without him (22), never his old team\'s (33)',
      w6.games.map(g => g.v).join() === '11' && o6.games.map(g => g.v).join() === '22', [w6.games.map(g => g.v), o6.games.map(g => g.v), w6.st, w6.note, calls6]);
  }
  { // 1.71.2's review: a feed that failed is failed, never "still being read"; tonight's number reads nothing
    const D7 = i => `2027-01-${String(20 - i).padStart(2, '0')}`, L7 = { statsInfo: { season: 2027 }, playerBoxScores: Array.from({ length: 4 }, (_, i) => logRow(9600 + i, D7(i), { home: !!(i % 2), opp: 2, ok: 'BBB', on: 'Bees', us: 100, them: 90, sv: { min: '30:00', pts: 10 + i, reb: 3, fg: '4/8', '3fg': '1/2', fts: '1/1' } })) };
    for (const bad of [1, 4]) {
      const c7 = [], S7 = load(['sxSeries', 'sxEnt', '~sxTonight', 'sxMem', 'view', 'cur', 'wrappedFetch'], {}, { file: process.env.RP_FILE || undefined, win: { Response: class { json() { return Promise.resolve({}); } }, location: { reload() {} }, addEventListener() {} },
        fetch: async url => { url = String(url); if (/livefeed/.test(url)) return RJ(200, {}); const p = url.replace('https://web.realapp.com', ''); c7.push(p); await wait(5); const m = /^\/games\/(\d+)\/sport\/nba\/feed/.exec(p);
          return p === '/players/101/sport/nba' ? RJ(200, CARD) : /\/players\/101\/sport\/nba\/seasonfeed/.test(p) ? RJ(200, L7) : m ? (+m[1] - 9600 < bad ? RJ(500, {}) : RJ(200, hoopsFeed())) : RJ(404, {}); }, doc: { hidden: false, readyState: 'interactive', addEventListener() {} }, setTimeout: ST });
      await S7.wrappedFetch('https://web.realapp.com/livefeed/all/feed', { headers: { 'real-request-token': 'tok' } });
      S7.view.open = true; S7.view.sx = { mode: 'p' }; S7.cur.sport = 'nba';
      const s7 = { k: 'p', sp: 'nba', id: '101', n: 'Avery Stone', pos: 'G' }; S7.sxEnt(s7); await wait(300); S7.sxEnt(s7);
      let r7 = S7.sxSeries(s7, { stat: 'pts', part: 'q1' }); for (let i = 0; i < 40 && c7.filter(p => /\/feed/.test(p)).length < 4; i++) { await wait(250); r7 = S7.sxSeries(s7, { stat: 'pts', part: 'q1' }); } await wait(400); r7 = S7.sxSeries(s7, { stat: 'pts', part: 'q1' });
      check(`9a 1.71.2's review: ${bad} of 4 play feeds refused — the page is done with them (nothing "still being read"), the ${4 - bad} read stand`, r7.busy === 0 && r7.have === 4 - bad && r7.want === 4, { busy: r7.busy, have: r7.have, want: r7.want });
      if (bad === 1 && S7.sxTonight) { // the held answers gone, the tab on a live game: asked at every draw, it asks Real nothing
        Object.assign(S7.cur, { game: { id: 1, sport: 'nba', status: 'inprogress', awayTeamId: 1, homeTeamId: 2, awayTeam: { key: 'AAA' }, homeTeam: { key: 'BBB' }, period: 2, timeRemainingMinutes: 5, timeRemainingSeconds: 0, awayTeamScore: 40, homeTeamScore: 41 }, liveBox: [{ playerId: 101, teamId: 1, statValues: SV({ min: '15:00', pts: 12 }) }] });
        S7.sxMem.clear(); const n7 = c7.length; let t7 = null; for (let i = 0; i < 5; i++) t7 = S7.sxTonight(s7, { stat: 'pts', part: 'full' }); await wait(500);
        check('9b …tonight\'s number, from the box the panel holds (12), with every kept answer run out: not one read', c7.length === n7 && t7 && t7.v === 12, { reads: c7.slice(n7), t7 });
      }
    }
  }
  { // F1: an old sign-in's 401 on search is the sign-in run out — read again with a fresh one, search not turned off
    const calls1 = []; let good = 'tok1'; const t0 = Date.now, D = { off: 0 };
    const S1 = load(['sxSearch', 'view', 'cur', 'wrappedFetch', '~sxSearchOff'], {}, { file: process.env.RP_FILE || undefined,
      win: { Response: class { json() { return Promise.resolve({}); } }, location: { reload() {} }, addEventListener() {} },
      fetch: async (url, o) => { url = String(url); if (/livefeed/.test(url)) return RJ(200, {}); const p = url.replace('https://web.realapp.com', ''), tok = o && o.headers && o.headers['real-request-token']; calls1.push(`${p} ${tok}`); await wait(5);
        return tok !== good ? RJ(401, { message: 'expired' }) : RJ(200, { players: [{ id: 777, firstName: 'Tara', lastName: 'Quinn', position: 'F', team: 'BBB', teamId: 2 }] }); },
      doc: { hidden: false, readyState: 'interactive', addEventListener() {} }, setTimeout: ST });
    await S1.wrappedFetch('https://web.realapp.com/livefeed/all/feed', { headers: { 'real-request-token': 'tok1' } });
    S1.view.open = true; S1.view.sx = { mode: 'search' }; S1.cur.sport = 'nba';
    Date.now = () => t0() + D.off; D.off = 280000; good = 'tok2'; // (4 min 40 s later: the sign-in has run out; the page hasn't asked anything since)
    try {
      S1.sxSearch('tara', 'nba', 'p');
      setTimeout(() => S1.wrappedFetch('https://web.realapp.com/livefeed/all/feed', { headers: { 'real-request-token': 'tok2' } }), 600);
      await wait(2500);
      const r1 = S1.sxSearch('tara', 'nba', 'p');
      check('8h F1: a search refused with a sign-in old enough to have run out is asked again with the fresh one — Tara Quinn found, search still on', S1.sxSearchOff === false && r1.items.some(x => x.id === '777') && calls1.filter(c => /search/.test(c)).join(' ; ') === ['players', 'teams'].map(x => `/${x}/sport/nba/search?query=tara${x === 'players' ? '&includeNoOneOption=false' : ''} tok1`).concat(['players', 'teams'].map(x => `/${x}/sport/nba/search?query=tara${x === 'players' ? '&includeNoOneOption=false' : ''} tok2`)).join(' ; '), { off: S1.sxSearchOff, calls1 });
    } finally { Date.now = t0; }
  }
  done();
})().catch(e => { console.log('WRONG the test crashed:', e && e.stack || e); process.exitCode = 1; });
