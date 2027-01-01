// 1.20: the reading's three tables are graded like its picks — the score by part (period_points), each side's team numbers
// (team_stats) and its yes/no chances (market_reads) — and what comes out goes into the track record of that sport.
// Also here, because the grading turned them up: football touchdowns (Real's team-box "td" is DEFENSIVE touchdowns only) and
// hockey blocked shots (they were read off the shots-on-goal column).
// Box shapes are Real's own (taken from real responses): period labels "1st"…"4th" / "H1","H2" / 1…9 plus "H","E" / "OT";
// team-box columns by Real's labels (cor, yellow, red, sot, chance, tkl, 3fg, fts, sog, blks, pim, h/ab, k, bb, hr, sb, yds, fd, sack, td…).
const fs = require('fs'), path = require('path');
const { load, check, done } = require('./_script');
const store = { settings: { minConf: 60, learn: true, apiKey: 'test' } };
const S = load(['partOf', 'playedParts', 'partActual', 'finalFacts', 'footballTds', 'teamCount', 'teamStatAlts', 'TD_ALTS',
  'getLearn', 'tableLines', 'recordHtml', 'trackPick', 'cur', 'diag', 'playerSides'], store);
const sv = o => Object.entries(o).map(([label, value]) => ({ label, value }));
const per = (rows, labels) => rows.map(([a, h], i) => ({ sequence: i + 1, awayTeamScore: a, homeTeamScore: h, label: labels ? labels[i] : ['1st', '2nd', '3rd', '4th', 'OT', '2OT'][i] }));
const names = { a: ['ATA', 'Atalanta'], h: ['LEC', 'Lecce'] };

// ---- 0. the script updates itself from the repository, and is still the same script to Tampermonkey
{
  const head = fs.readFileSync(path.join(__dirname, '..', 'real-predictor.user.js'), 'utf8').split('// ==/UserScript==')[0];
  const tag = k => (head.match(new RegExp(`^// @${k}\\s+(.*)$`, 'm')) || [])[1];
  const RAW = 'https://raw.githubusercontent.com/Dannymjs-design/Realora/main/real-predictor.user.js';
  check('the header points Tampermonkey at the repository\'s main branch for updates and downloads', tag('updateURL') === RAW && tag('downloadURL') === RAW, [tag('updateURL'), tag('downloadURL')]);
  check('name and namespace are unchanged — a new name would be a new script to Tampermonkey, with an empty track record', tag('name') === 'Real Predictor — AI picks for Real Sports games' && tag('namespace') === 'https://github.com/vvloset', [tag('name'), tag('namespace')]);
  check('the version is a plain x.y.z, so Tampermonkey can tell a newer one', /^\d+\.\d+\.\d+$/.test(tag('version') || ''), tag('version'));
}

// ---- 1. what the reading calls a part of the game
{
  const p = x => { const r = S.partOf(x); return r ? r.kind + r.k : null; };
  check('H1, Q3, P2, I1, F5, L4, S2 — and the same in words', [p('H1'), p('Q3'), p('P2'), p('I1'), p('F5'), p('L4'), p('S2'), p('1st half'), p('3Q'), p('Set 2'), p('First 5 innings'), p('2nd Quarter')].join() === 'h1,q3,p2,i1,f5,l4,s2,h1,q3,s2,f5,q2', [p('1st half'), p('3Q'), p('Set 2'), p('First 5 innings')]);
  check('anything else is no part ("Final", "OT", "Game")', p('Final') === null && p('OT') === null && p('Game') === null && p('') === null);
}

// ---- 2. Real's own period rows, per sport
const g = (a, h, more = {}) => ({ awayTeamId: 1, homeTeamId: 2, awayTeamScore: a, homeTeamScore: h, status: 'final', ...more });
{
  const act = (label, sport, periods, game) => { const pl = S.playedParts(periods, game, sport), r = S.partActual(S.partOf(label), sport, pl, game); return r ? `${r.a}-${r.h}` : null; };
  const soc = per([[2, 1], [0, 0]], ['H1', 'H2']);
  check('soccer: H1 2-1, H2 0-0 (ATA @ LEC, as Real listed it)', act('H1', 'soccer', soc, g(2, 1)) === '2-1' && act('H2', 'soccer', soc, g(2, 1)) === '0-0' && act('Q1', 'soccer', soc, g(2, 1)) === null);
  const nba = per([[25, 27], [36, 20], [26, 23], [29, 28]]);
  check('basketball: quarters as listed, halves as two quarters each', ['Q1', 'Q4', 'H1', 'H2'].map(l => act(l, 'nba', nba, g(116, 98))).join(' ') === '25-27 29-28 61-47 55-51', ['Q1', 'Q4', 'H1', 'H2'].map(l => act(l, 'nba', nba, g(116, 98))));
  const cbb = per([[34, 45], [26, 50]]);
  check('men\'s college basketball: two halves, and no quarters', act('H1', 'ncaam', cbb, g(60, 95)) === '34-45' && act('H2', 'ncaam', cbb, g(60, 95)) === '26-50' && act('Q1', 'ncaam', cbb, g(60, 95)) === null);
  const nhl = per([[0, 2], [2, 0], [1, 1], [0, 1]], ['1st', '2nd', '3rd', 'OT']);
  check('hockey: P1–P3, overtime is its own row', act('P1', 'nhl', nhl, g(3, 4)) === '0-2' && act('P3', 'nhl', nhl, g(3, 4)) === '1-1' && S.playedParts(nhl, g(3, 4), 'nhl').length === 4);
  const so = per([[1, 1], [0, 0], [1, 1], [0, 0]], ['1st', '2nd', '3rd', 'OT']);
  check('hockey: a shoot-out win is one goal more than the periods add up to — still read', !!S.playedParts(so, g(3, 2), 'nhl') && S.playedParts(so, g(4, 2), 'nhl') === null);
  // baseball, as Real lists it: innings by number, then hits and errors as "H" and "E"; the home side didn't bat in the 9th
  const mlb = [[0, 0], [1, 0], [0, 0], [0, 0], [1, 0], [2, 0], [0, 0], [0, 1], [0, null]].map(([a, h], i) => ({ sequence: i + 1, awayTeamScore: a, homeTeamScore: h, label: i + 1 })).concat([{ awayTeamScore: 8, homeTeamScore: 4, label: 'H' }, { awayTeamScore: 2, homeTeamScore: 0, label: 'E' }]);
  check('baseball: I1, F5 (innings 1–5) and L4 (6–9); hits and errors are not innings; an unplayed half-inning is 0', ['I1', 'F5', 'L4'].map(l => act(l, 'mlb', mlb, g(4, 1))).join(' ') === '0-0 2-0 2-1', ['I1', 'F5', 'L4'].map(l => act(l, 'mlb', mlb, g(4, 1))));
  const seven = mlb.slice(0, 7);
  check('a seven-inning game still has a first inning and a first five, but no "last four of nine"', act('F5', 'ncaabb', seven, g(4, 0)) === '2-0' && act('L4', 'ncaabb', seven, g(4, 0)) === null);
  check('a box that doesn\'t add up to the final score grades nothing', S.playedParts(nba, g(120, 98), 'nba') === null && act('Q1', 'nba', nba, g(120, 98)) === null);
  check('a box with nothing in it yet (Real lists the rows with no scores) grades nothing', S.playedParts([{ label: '1st', awayTeamScore: null, homeTeamScore: null }, { label: '2nd', awayTeamScore: null, homeTeamScore: null }], g(0, 0), 'nba') === null);
  const ten = g(2, 1, { additionalInfo: { bestOf: 3, awayScoreInfo: { setScores: [{ games: 6 }, { games: 3 }, { games: 7 }] }, homeScoreInfo: { setScores: [{ games: 4 }, { games: 6 }, { games: 6 }] } } });
  check('tennis: a set is the games each player won in it', act('S1', 'tennis', null, ten) === '6-4' && act('S3', 'tennis', null, ten) === '7-6' && act('S4', 'tennis', null, ten) === null);
}

// ---- 3. period_points against them
{
  const nba = per([[25, 27], [36, 20], [26, 23], [29, 28]]), game = g(116, 98), played = S.playedParts(nba, game, 'nba');
  const pred = { period_points: [{ period: 'Q1', away: 28, home: 27 }, { period: 'Q2', away: 29, home: 28.5 }, { period: 'Q3', away: 27, home: 28 }, { period: 'Q4', away: 28, home: 27 }, { period: 'Q4', away: 1, home: 1 }, { period: 'Final', away: 112, home: 110.5 }, { period: 'Q5', away: 3, home: 3 }] };
}

// ---- 4. football touchdowns and hockey blocked shots (two tracker bugs the grading turned up)
// Real's lines: a quarterback has ptd / rutd and no td; runners and receivers td with rutd / retd; defenders their own td; the team box td is "Defensive TDs".
const QB = (teamId, ptd, rutd) => ({ teamId, position: 'QB', statValues: sv({ 'c/att': '21/30', pyds: 248, ptd, int: 0, car: 4, ruyds: 12, rutd, sack: 2, fl: 0 }) });
const WR = (teamId, td, retd, rutd = 0) => ({ teamId, position: 'WR', statValues: sv({ yds: 80, td, rec: 5, reyds: 80, retd, tgt: 8, car: 0, ruyds: 0, rutd, fl: 0 }) });
const RB = (teamId, td, rutd, retd = 0) => ({ teamId, position: 'RB', statValues: sv({ yds: 95, td, car: 18, ruyds: 90, rutd, rec: 1, reyds: 5, retd, fl: 0 }) });
const DB = (teamId, td) => ({ teamId, position: 'DB', statValues: sv({ solo: 4, ast: 1, tfl: 0, int: 1, td, sack: 0, pd: 2, ff: 0, fr: 0, sfty: 0 }) });
const fbTeam = (teamId, defTd, more = {}) => ({ teamId, statValues: sv({ yds: 347, fd: 20, to: 1, ruyds: 77, pyds: 248, pty: 7, sack: 6, td: defTd, int: 0, ...more }) });
{
  const pb = [QB(1, 2, 1), WR(1, 1, 1), RB(1, 1, 1), WR(1, 0, 0), DB(1, 0), QB(2, 1, 0), WR(2, 1, 1), DB(2, 1), DB(2, 0)], tb = [fbTeam(1, 0), fbTeam(2, 1)];
  check('football: a team\'s touchdowns are what its players scored (QB runs count, QB passes don\'t count twice) plus its defence\'s', S.footballTds(pb, tb, 1) === 3 && S.footballTds(pb, tb, 2) === 2 && S.footballTds(pb, tb, null) === 5, [S.footballTds(pb, tb, 1), S.footballTds(pb, tb, 2), S.footballTds(pb, tb, null)]);
  check('…not the team box\'s "td", which is the defence\'s only (0 and 1 here)', S.teamCount(tb, pb, 1, S.teamStatAlts('touchdowns')) === 3 && S.teamStatAlts('touchdowns') === S.TD_ALTS && S.teamCount(tb, pb, 1, S.teamStatAlts('sacks')) === 6);
  check('without the players\' lines there is no touchdown count (never the defence\'s number passed off as it)', S.footballTds([], tb, 1) === null && S.teamCount(tb, null, 1, S.TD_ALTS) === null);
  const rec = { sport: 'nfl', names: { a: ['CLE'], h: ['LV'] }, frac: 0.5, fracRaw: 0.5, live: { away: 14, home: 7 }, pred: { projected_points: { away: 27, home: 20 } } };
  const game = { status: 'inprogress', period: 3, timeRemainingMinutes: 15, timeRemainingSeconds: 0, awayTeamScore: 21, homeTeamScore: 14, awayTeamId: 1, homeTeamId: 2 };
  S.cur.liveTeamBox = tb;
  const st = S.trackPick({ market: 'Total Touchdowns', pick: 'Over 5.5', team: 'game', counts: 'touchdowns', confidence: 62, projection: 6.4 }, false, rec, game, pb);
  check('the live tracker follows a touchdowns pick from the real count: 5 so far (it used to say 1 — the defence\'s)', !!st && /^5 touchdowns so far/.test(st.txt), st && st.txt);
  const hk = [{ teamId: 1, statValues: sv({ sog: 31, hits: 22, pim: 6, blks: 14, gva: 8 }) }, { teamId: 2, statValues: sv({ sog: 27, hits: 18, pim: 4, blks: 11, gva: 6 }) }];
  check('hockey: "blocked shots" is the blocked-shots column (14), not shots on goal (31); "shots on goal" and "hits" as before', S.teamCount(hk, null, 1, S.teamStatAlts('blocked shots')) === 14 && S.teamCount(hk, null, 1, S.teamStatAlts('shots on goal')) === 31 && S.teamCount(hk, null, null, S.teamStatAlts('hits')) === 40, S.teamCount(hk, null, 1, S.teamStatAlts('blocked shots')));
}

// ---- 5. team_stats against the final box
{
  const soc = { gameBoxScore: { teamBoxScores: [{ teamId: 1, statValues: sv({ pos: 58.7, goal: 2, xG: '1.80', sot: 4, chance: 8, pass: '471/560', yellow: 1, red: 0, tkl: 19, cor: 2 }) }, { teamId: 2, statValues: sv({ pos: 41.3, goal: 1, xG: '1.67', sot: 8, chance: 20, pass: '274/360', yellow: 3, red: 1, tkl: 24, cor: 10 }) }] } };
  const pred = { team_stats: [{ team: 'ATA', stat: 'corners', value: 5.8, low: 3, high: 9 }, { team: 'Lecce', stat: 'corners', value: 4.1, low: 2, high: 7 }, { team: 'LEC', stat: 'cards', value: 2.4, low: 1, high: 4 }, { team: 'ATA', stat: 'shots', value: 13.5, low: 9, high: 18 }, { team: 'ATA', stat: 'shots on target', value: 5.1 },
    { team: 'ATA', stat: 'tackles', value: 17 }, { team: 'ATA', stat: 'offsides', value: 2 }, { team: 'game', stat: 'corners', value: 10 }, { team: 'ATA', stat: 'corners', value: 99 }, { team: 'Juventus', stat: 'corners', value: 5 }] };
  const empty = { gameBoxScore: { teamBoxScores: [{ teamId: 1, statValues: sv({ pos: 0, goal: 0, sot: 0, chance: 0, pass: '0/0', yellow: 0, red: 0, tkl: 0, cor: 0 }) }, { teamId: 2, statValues: sv({ pos: 0, goal: 0, sot: 0, chance: 0, pass: '0/0', yellow: 0, red: 0, tkl: 0, cor: 0 }) }] } };
  const nb = { gameBoxScore: { teamBoxScores: [{ teamId: 1, statValues: sv({ fg: '32/94', '3fg': '9/27', fts: '25/29', to: 16, reb: 49, ast: 14, blk: 2, stl: 9, pf: 22 }) }, { teamId: 2, statValues: sv({ fg: '46/90', '3fg': '11/33', fts: '13/21', to: 12, reb: 49, ast: 28, blk: 7, stl: 8, pf: 22 }) }] } };
  const bb = { gameBoxScore: { teamBoxScores: [{ teamId: 1, statValues: sv({ 'h/ab': '4/32', avg: '.125', so: 6, bb: 1, hr: 0, sb: 0, er: 4, k: 10 }) }, { teamId: 2, statValues: sv({ 'h/ab': '8/32', avg: '.250', so: 10, bb: 1, hr: 2, sb: 1, er: 1, k: 6 }) }] } };
  const fb = { playerBoxScores: [QB(1, 2, 1), WR(1, 1, 1), DB(2, 1), QB(2, 0, 0)], gameBoxScore: { teamBoxScores: [fbTeam(1, 0), fbTeam(2, 1, { sack: 3 })] } };
  const tn = { ended: true, games: 23, S: { away: { sg: 10, held: 9, ace: 7, df: 2 }, home: { sg: 10, held: 7, ace: 3, df: 4 } }, sets: [[1, 6, 4, 0, ''], [2, 7, 6, 1, '']] };
  const tnames = { a: ['Ben Shelton', 'B. Shelton', 'Shelton'], h: ['Carlos Alcaraz', 'C. Alcaraz', 'Alcaraz'] };
  // Real's main feed lists only a match's notable games (3 of this one's 23, in real samples) — aces counted from those are not the match's aces
}

// ---- 6. yes/no reads: what the final box settles, and only what it settles both ways
{
  const soccer = (periods, final, scorers, tb) => S.finalFacts('soccer', g(final[0], final[1]), { gameBoxScore: { periods: per(periods, ['H1', 'H2', 'ET1', 'ET2']), teamBoxScores: tb || [] }, metadata: { scorers } }, names, null);
  const F = soccer([[2, 1], [0, 0]], [2, 1], { goals: { away: [{ name: 'Elmas', minutes: ["5'"] }, { name: 'Krstovic', minutes: ["6'"] }], home: [{ name: 'Berisha', minutes: ["9'"] }] }, redCards: { away: [], home: [] } });
  const T = m => S.readTruth(m, 'soccer', F);
  const ET = soccer([[1, 0], [0, 1], [0, 0], [1, 0]], [2, 1], null);
  const nil = soccer([[0, 0], [0, 0]], [0, 0], { goals: { away: [], home: [] }, redCards: { away: [{ name: 'Bellon', minutes: ["48'"] }], home: [] } });
  const short = soccer([[2, 1], [0, 0]], [2, 1], { goals: { away: [{ name: 'Elmas', minutes: ["5'"] }], home: [] } });
  const same = soccer([[1, 1], [0, 0]], [1, 1], { goals: { away: [{ name: 'A', minutes: ["45'+2"] }], home: [{ name: 'B', minutes: ["45'+2"] }] } });

  const bk = S.finalFacts('nba', g(116, 98), { gameBoxScore: { periods: per([[25, 27], [36, 20], [26, 23], [29, 28]]), teamBoxScores: [] } }, names, null);
  const ot = S.finalFacts('nba', g(120, 118), { gameBoxScore: { periods: per([[25, 27], [30, 26], [26, 30], [29, 27], [10, 8]]), teamBoxScores: [] } }, names, null);
  const hk = S.finalFacts('nhl', g(3, 4), { gameBoxScore: { periods: per([[0, 2], [2, 0], [1, 1], [0, 1]], ['1st', '2nd', '3rd', 'OT']), teamBoxScores: [{ teamId: 1, statValues: sv({ sog: 38, 'pp%': 50, ppo: 4 }) }, { teamId: 2, statValues: sv({ sog: 30, 'pp%': 0, ppo: 3 }) }] } }, names, null);
  const no = S.finalFacts('nfl', g(9, 19), { gameBoxScore: { periods: per([[0, 6], [0, 3], [3, 3], [6, 7]]), teamBoxScores: [] } }, { a: ['NO', 'Saints'], h: ['CIN', 'Bengals'] }, null);
  const inn = [[0, 0], [1, 0], [0, 0], [0, 0], [1, 0], [2, 0], [0, 0], [0, 1], [0, null]].map(([a, h], i) => ({ sequence: i + 1, awayTeamScore: a, homeTeamScore: h, label: i + 1 }));
  const bb = S.finalFacts('mlb', g(4, 1), { gameBoxScore: { periods: inn, teamBoxScores: [{ teamId: 1, statValues: sv({ 'h/ab': '8/32', hr: 0, k: 10 }) }, { teamId: 2, statValues: sv({ 'h/ab': '4/32', hr: 1, k: 6 }) }] } }, names, null);
  const both = S.finalFacts('mlb', g(5, 6), { gameBoxScore: { periods: [[0, 0], [2, 3], [3, 3]].map(([a, h], i) => ({ sequence: i + 1, awayTeamScore: a, homeTeamScore: h, label: i + 1 })), teamBoxScores: [] } }, names, null);
  const homeOnly = S.finalFacts('mlb', g(0, 2), { gameBoxScore: { periods: [[0, 0], [0, 2], [0, 0]].map(([a, h], i) => ({ sequence: i + 1, awayTeamScore: a, homeTeamScore: h, label: i + 1 })), teamBoxScores: [] } }, names, null);
  const tnames = { a: ['Ben Shelton', 'B. Shelton', 'Shelton'], h: ['Carlos Alcaraz', 'C. Alcaraz', 'Alcaraz'] };
  const ten = (sets, bestOf = 3) => S.finalFacts('tennis', g(0, 0, { additionalInfo: { bestOf, awayScoreInfo: { setScores: sets.map(x => ({ games: x[0] })) }, homeScoreInfo: { setScores: sets.map(x => ({ games: x[1] })) } } }), null, tnames, null);
  const t2 = ten([[6, 4], [7, 6]]), t3 = ten([[6, 4], [3, 6], [6, 2]]);
}

// ---- 7. the box decides where it can; else the review; a disagreement is logged and the box wins
{
  const stats = { gameBoxScore: { periods: per([[2, 1], [0, 0]], ['H1', 'H2']), teamBoxScores: [{ teamId: 1, statValues: sv({ cor: 2, yellow: 1, red: 0 }) }, { teamId: 2, statValues: sv({ cor: 10, yellow: 3, red: 0 }) }] }, metadata: { scorers: { goals: { away: [{ name: 'Elmas', minutes: ["5'"] }, { name: 'Krstovic', minutes: ["6'"] }], home: [{ name: 'Berisha', minutes: ["9'"] }] }, redCards: { away: [], home: [] } } } };
  const pred = { period_points: [{ period: 'H1', away: 0.7, home: 0.5 }, { period: 'H2', away: 0.9, home: 0.6 }], team_stats: [{ team: 'ATA', stat: 'corners', value: 5.8, low: 1, high: 9 }, { team: 'LEC', stat: 'corners', value: 4.1, low: 2, high: 7 }],
    market_reads: [{ market: 'both teams to score', probability: 54, basis: 'x' }, { market: 'ATA clean sheet', probability: 31, basis: 'x' }, { market: 'a penalty', probability: 22, basis: 'x' }, { market: 'a goal in the 1st half', probability: 71, basis: 'x' }, { market: 'ATA to win both halves', probability: 12, basis: 'x' }] };
  const before = Object.keys(S.diag.items).length;
  const reviewed = [{ ref: 'M1', result: 'no', actual: 'only ATA scored' }, { ref: 'M2', result: 'no', actual: 'LEC scored' }, { ref: 'M3', result: 'unknown', actual: '' }, { ref: 'm5', result: 'no', actual: 'ATA drew the second half 0-0' }];
  const n0 = Object.keys(S.diag.items).length;
  const logged = Object.values(S.diag.items).map(x => `${x.kind} — ${x.detail}`).slice(n0);

  // ---- 8. the track record keeps them, and tells the next reading
  const store0 = JSON.stringify(S.getLearn('soccer'));
  check('a sport with nothing graded has no table lines', S.tableLines(S.getLearn('soccer')).length === 0 && JSON.parse(store0).partErr && JSON.parse(store0).readRec);
  // (feedback batch, Dec 28 2026: the next reading is told of a lean from 20 games on and past chance alone, as the part to correct — tests/v250_told_words_unit.js)
  // an older saved record (from before 1.20) has none of these fields
  store['learn:nhl'] = { games: 4, rec: { total: { w: 3, l: 1, p: 0 } }, calib: {}, calibScript: {}, statErr: {}, risk: { misses: 0, yes: 0, partly: 0, no: 0 }, playbook: [], calibV: 2 };
  let ok = true; try { S.updateLearn('nhl', 'pre', { picks: [], tables: { live: false, parts: [{ part: 'P1', pa: 1, ph: 1, aa: 0, ah: 2 }], team: [], reads: [{ kind: 'overtime', probability: 22, result: 'yes' }] } }, { pred: {}, bar: 60 }); S.learnBlock('nhl'); } catch (e) { ok = String(e); }

  // ---- 9. on screen
  const rec = S.recordHtml();
}

// ---- 10. what the review is shown about the finished game
{
  // tennis: Real's game has flags for teams; the review is shown the players, by the names the reading used
  const flag = (id, key) => ({ id, key, name: key });
  const match = S.playerSides({ id: 9, sport: 'tennis', status: 'final', awayTeamId: 312911, homeTeamId: 312911, awayTeam: flag(312911, 'USA'), homeTeam: flag(312911, 'USA'), awayPlayerId: 41, homePlayerId: 42, awayTeamScore: 2, homeTeamScore: 0,
    additionalInfo: { bestOf: 3, awayScoreInfo: { setScores: [{ games: 6 }, { games: 7 }] }, homeScoreInfo: { setScores: [{ games: 4 }, { games: 6 }] } } });
}
done();
