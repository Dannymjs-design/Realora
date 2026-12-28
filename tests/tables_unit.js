// 1.20: the reading's three tables are graded like its picks — the score by part (period_points), each side's team numbers
// (team_stats) and its yes/no chances (market_reads) — and what comes out goes into the track record of that sport.
// Also here, because the grading turned them up: football touchdowns (Real's team-box "td" is DEFENSIVE touchdowns only) and
// hockey blocked shots (they were read off the shots-on-goal column).
// Box shapes are Real's own (taken from real responses): period labels "1st"…"4th" / "H1","H2" / 1…9 plus "H","E" / "OT";
// team-box columns by Real's labels (cor, yellow, red, sot, chance, tkl, 3fg, fts, sog, blks, pim, h/ab, k, bb, hr, sb, yds, fd, sack, td…).
const fs = require('fs'), path = require('path');
const { load, check, done } = require('./_script');
const store = { settings: { minConf: 60, learn: true, apiKey: 'test' } };
const S = load(['partOf', 'playedParts', 'partActual', 'gradeParts', 'gradeTeamNums', 'gradeReads', 'gradeTables', 'finalFacts', 'readTruth', 'readKind', 'footballTds', 'teamCount', 'teamStatAlts', 'TD_ALTS',
  'updateLearn', 'getLearn', 'learnBlock', 'tableLines', 'tablesHtml', 'recordHtml', 'withRefs', 'finalBrief', 'GRADE_SCHEMA', 'GRADE_SYSTEM', 'READING_SYSTEM', 'PICKS_SYSTEM', 'trackPick', 'cur', 'diag', 'playerSides', 'tennisSummary', 'tnWhole', 'tnGames'], store);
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
  const pre = S.gradeParts(pred, 'nba', played, game, false, 1);
  check('before the game: every quarter is checked, once (a repeated or unknown part is left out)', pre.map(x => x.part).join() === 'Q1,Q2,Q3,Q4' && pre[0].pa === 28 && pre[0].aa === 25 && pre[0].ah === 27, pre.map(x => `${x.part} ${x.pa}-${x.ph} vs ${x.aa}-${x.ah}`));
  const half = S.gradeParts(pred, 'nba', played, game, true, 0.5);
  check('a halftime reading is only checked on the quarters still to come (the first two carry the real score already)', half.map(x => x.part).join() === 'Q3,Q4', half.map(x => x.part));
  check('…and one made late in the 3rd only on the 4th', S.gradeParts(pred, 'nba', played, game, true, 0.3).map(x => x.part).join() === 'Q4');
  check('an in-game reading whose time left isn\'t known is not checked at all', S.gradeParts(pred, 'nba', played, game, true, undefined).length === 0);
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
  const r = S.gradeTeamNums(pred, 'soccer', names, g(2, 1), soc, null), by = Object.fromEntries(r.map(x => [`${x.side} ${x.stat}`, x.actual]));
  check('soccer: corners, cards (yellow + red), shots (Real\'s "chance"), shots on target and tackles, each for the side named by key or by name', by['a corners'] === 2 && by['h corners'] === 10 && by['h cards'] === 4 && by['a shots'] === 8 && by['a shots on target'] === 4 && by['a tackles'] === 19, by);
  check('a number the box doesn\'t count (offsides), one for "both", a repeat and one for a team that isn\'t playing are left out', r.length === 6, r.map(x => `${x.team} ${x.stat}`));
  check('the low–high range is kept when the reading gave one', r[0].low === 3 && r[0].high === 9 && r.find(x => x.stat === 'tackles').low === null);
  const empty = { gameBoxScore: { teamBoxScores: [{ teamId: 1, statValues: sv({ pos: 0, goal: 0, sot: 0, chance: 0, pass: '0/0', yellow: 0, red: 0, tkl: 0, cor: 0 }) }, { teamId: 2, statValues: sv({ pos: 0, goal: 0, sot: 0, chance: 0, pass: '0/0', yellow: 0, red: 0, tkl: 0, cor: 0 }) }] } };
  check('an all-zero box (a game Real has no stats for) grades no team number', S.gradeTeamNums(pred, 'soccer', names, g(2, 1), empty, null).length === 0);
  check('Real\'s "teamBoxScoreDisabled" (women\'s college games) only hides the box on Real\'s page — the numbers under it are real and are checked', S.gradeTeamNums(pred, 'soccer', names, g(2, 1), { ...soc, stats: { teamBoxScoreDisabled: true } }, null).length === 6);
  const nb = { gameBoxScore: { teamBoxScores: [{ teamId: 1, statValues: sv({ fg: '32/94', '3fg': '9/27', fts: '25/29', to: 16, reb: 49, ast: 14, blk: 2, stl: 9, pf: 22 }) }, { teamId: 2, statValues: sv({ fg: '46/90', '3fg': '11/33', fts: '13/21', to: 12, reb: 49, ast: 28, blk: 7, stl: 8, pf: 22 }) }] } };
  const rb = S.gradeTeamNums({ team_stats: ['threes', 'free throws', 'rebounds', 'assists', 'turnovers', 'steals', 'blocks', 'fouls'].map(stat => ({ team: 'ATA', stat, value: 10 })) }, 'nba', names, g(98, 116), nb, null);
  check('basketball: threes and free throws are the made ones of "9/27" and "25/29"', rb.map(x => x.actual).join() === '9,25,49,14,16,9,2,22', rb.map(x => `${x.stat} ${x.actual}`));
  const bb = { gameBoxScore: { teamBoxScores: [{ teamId: 1, statValues: sv({ 'h/ab': '4/32', avg: '.125', so: 6, bb: 1, hr: 0, sb: 0, er: 4, k: 10 }) }, { teamId: 2, statValues: sv({ 'h/ab': '8/32', avg: '.250', so: 10, bb: 1, hr: 2, sb: 1, er: 1, k: 6 }) }] } };
  const rm = S.gradeTeamNums({ team_stats: ['hits', 'strikeouts', 'walks', 'home runs', 'stolen bases'].map(stat => ({ team: 'LEC', stat, value: 5 })) }, 'mlb', names, g(1, 4), bb, null);
  check('baseball: hits from "8/32", strikeouts by its pitchers (k), walks drawn (bb), home runs, stolen bases', rm.map(x => x.actual).join() === '8,6,1,2,1', rm.map(x => `${x.stat} ${x.actual}`));
  const fb = { playerBoxScores: [QB(1, 2, 1), WR(1, 1, 1), DB(2, 1), QB(2, 0, 0)], gameBoxScore: { teamBoxScores: [fbTeam(1, 0), fbTeam(2, 1, { sack: 3 })] } };
  const rf = S.gradeTeamNums({ team_stats: ['touchdowns', 'sacks', 'first downs', 'total yards', 'penalties'].map(stat => ({ team: 'LEC', stat, value: 2 })).concat([{ team: 'ATA', stat: 'touchdowns', value: 3 }]) }, 'nfl', names, g(20, 10), fb, null);
  check('football: touchdowns from the players\' lines (2 and 1), the rest from the team box', rf.map(x => `${x.side}:${x.actual}`).join() === 'h:1,h:3,h:20,h:347,h:7,a:2', rf.map(x => `${x.side} ${x.stat} ${x.actual}`));
  const tn = { ended: true, games: 23, S: { away: { sg: 10, held: 9, ace: 7, df: 2 }, home: { sg: 10, held: 7, ace: 3, df: 4 } }, sets: [[1, 6, 4, 0, ''], [2, 7, 6, 1, '']] };
  const tnames = { a: ['Ben Shelton', 'B. Shelton', 'Shelton'], h: ['Carlos Alcaraz', 'C. Alcaraz', 'Alcaraz'] };
  const rt = S.gradeTeamNums({ team_stats: [{ team: 'Shelton', stat: 'aces', value: 9 }, { team: 'Shelton', stat: 'double faults', value: 3 }, { team: 'Shelton', stat: 'breaks of serve', value: 2 }, { team: 'Alcaraz', stat: 'breaks of serve', value: 2 }, { team: 'Alcaraz', stat: 'games won', value: 11 }] }, 'tennis', tnames, g(2, 0), null, tn);
  check('tennis: aces, double faults, breaks of serve (his opponent\'s lost service games) and games won, from the match\'s points', rt.map(x => x.actual).join() === '7,2,3,1,10', rt.map(x => `${x.team} ${x.stat} ${x.actual}`));
  check('…and nothing when the match point by point isn\'t there', S.gradeTeamNums({ team_stats: [{ team: 'Shelton', stat: 'aces', value: 9 }] }, 'tennis', tnames, g(2, 0), null, null).length === 0);
  // Real's main feed lists only a match's notable games (3 of this one's 23, in real samples) — aces counted from those are not the match's aces
  check('…nor when Real listed only some of its games: 3 of 23 is not a count of anything', S.tnWhole(tn) === true && S.tnWhole({ ...tn, games: 3 }) === false && S.tnGames(tn) === 23 && S.gradeTeamNums({ team_stats: [{ team: 'Shelton', stat: 'aces', value: 9 }, { team: 'Shelton', stat: 'games won', value: 12 }] }, 'tennis', tnames, g(2, 0), null, { ...tn, games: 3 }).length === 0);
}

// ---- 6. yes/no reads: what the final box settles, and only what it settles both ways
{
  const soccer = (periods, final, scorers, tb) => S.finalFacts('soccer', g(final[0], final[1]), { gameBoxScore: { periods: per(periods, ['H1', 'H2', 'ET1', 'ET2']), teamBoxScores: tb || [] }, metadata: { scorers } }, names, null);
  const F = soccer([[2, 1], [0, 0]], [2, 1], { goals: { away: [{ name: 'Elmas', minutes: ["5'"] }, { name: 'Krstovic', minutes: ["6'"] }], home: [{ name: 'Berisha', minutes: ["9'"] }] }, redCards: { away: [], home: [] } });
  const T = m => S.readTruth(m, 'soccer', F);
  check('soccer 2-1 (2-1 at the half): both teams to score yes; a clean sheet for either side no; the draw no', T('both teams to score') === true && T('BTTS') === true && T('ATA clean sheet') === false && T('a clean sheet for Lecce') === false && T('the draw') === false);
  check('a goal in the 1st half yes; goals in both halves no; ATA to lead at half-time yes, LEC no, level at half-time no', T('a goal in the 1st half') === true && T('goals in both halves') === false && T('ATA to lead at half-time') === true && T('Lecce leading at half-time') === false && T('draw at half-time') === false, [T('a goal in the 1st half'), T('goals in both halves'), T('ATA to lead at half-time'), T('Lecce leading at half-time'), T('draw at half-time')]);
  check('who scored first comes from the scorers\' minutes: ATA (5\') yes, LEC no', T('ATA to score first') === true && T('Lecce to score first') === false && F.first === 'a');
  check('a red card: none listed → no; extra time: no', T('a red card') === false && T('extra time') === false);
  check('worded as a negative, or about one side without naming it → left to the review', T('no goal in the 1st half') === null && T('neither side scores') === null && T('to score first') === null && T('clean sheet') === null && T('draw no bet') === null && T('Lecce to win or draw') === null);
  check('what a box can\'t tell stays unknown: a penalty, something else entirely', T('a penalty') === null && T('Lookman to be booked') === null);
  const ET = soccer([[1, 0], [0, 1], [0, 0], [1, 0]], [2, 1], null);
  check('a cup tie that went to extra time is settled on the 90 minutes: 1-1 — the draw yes, extra time yes, ATA clean sheet no', S.readTruth('the draw', 'soccer', ET) === true && S.readTruth('extra time', 'soccer', ET) === true && S.readTruth('ATA clean sheet', 'soccer', ET) === false && ET.ft.join() === '1,1');
  const nil = soccer([[0, 0], [0, 0]], [0, 0], { goals: { away: [], home: [] }, redCards: { away: [{ name: 'Bellon', minutes: ["48'"] }], home: [] } });
  check('0-0: nobody scored first (no for both), both clean sheets yes, a red card yes — for ATA, not for LEC', S.readTruth('ATA to score first', 'soccer', nil) === false && S.readTruth('LEC clean sheet', 'soccer', nil) === true && S.readTruth('a red card', 'soccer', nil) === true && S.readTruth('a red card for Lecce', 'soccer', nil) === false && S.readTruth('ATA red card', 'soccer', nil) === true);
  const short = soccer([[2, 1], [0, 0]], [2, 1], { goals: { away: [{ name: 'Elmas', minutes: ["5'"] }], home: [] } });
  check('scorers that don\'t account for every goal → who scored first is not guessed', short.first === undefined && S.readTruth('ATA to score first', 'soccer', short) === null);
  const same = soccer([[1, 1], [0, 0]], [1, 1], { goals: { away: [{ name: 'A', minutes: ["45'+2"] }], home: [{ name: 'B', minutes: ["45'+2"] }] } });
  check('two goals in the same minute → not guessed either', S.readTruth('ATA to score first', 'soccer', same) === null);
  check('with a box that doesn\'t add up, nothing about the score is decided', S.readTruth('both teams to score', 'soccer', soccer([[1, 0], [0, 0]], [2, 1], null)) === null);

  const bk = S.finalFacts('nba', g(116, 98), { gameBoxScore: { periods: per([[25, 27], [36, 20], [26, 23], [29, 28]]), teamBoxScores: [] } }, names, null);
  check('basketball 116-98 (61-47 at the half): overtime no; ATA to lead at half-time yes, LEC no; decided by 5 or fewer no, by 20 or fewer yes', S.readTruth('overtime', 'nba', bk) === false && S.readTruth('ATA to lead at half-time', 'nba', bk) === true && S.readTruth('LEC to lead at half-time', 'nba', bk) === false && S.readTruth('a game decided by 5 or fewer', 'nba', bk) === false && S.readTruth('decided by 20 points or fewer', 'nba', bk) === true);
  check('…and who scored first can\'t be told from quarters both sides scored in', S.readTruth('ATA to score first', 'nba', bk) === null);
  const ot = S.finalFacts('nba', g(120, 118), { gameBoxScore: { periods: per([[25, 27], [30, 26], [26, 30], [29, 27], [10, 8]]), teamBoxScores: [] } }, names, null);
  check('a fifth period is overtime', S.readTruth('overtime', 'nba', ot) === true);
  const hk = S.finalFacts('nhl', g(3, 4), { gameBoxScore: { periods: per([[0, 2], [2, 0], [1, 1], [0, 1]], ['1st', '2nd', '3rd', 'OT']), teamBoxScores: [{ teamId: 1, statValues: sv({ sog: 38, 'pp%': 50, ppo: 4 }) }, { teamId: 2, statValues: sv({ sog: 30, 'pp%': 0, ppo: 3 }) }] } }, names, null);
  check('hockey 3-4 in overtime: overtime yes; LEC scored first (alone in the 1st) yes, ATA no; a shutout no; a power-play goal for ATA yes (50% of 4), for LEC no', S.readTruth('overtime', 'nhl', hk) === true && S.readTruth('LEC to score first', 'nhl', hk) === true && S.readTruth('ATA to score first', 'nhl', hk) === false && S.readTruth('a shutout', 'nhl', hk) === false && S.readTruth('a power-play goal for ATA', 'nhl', hk) === true && S.readTruth('LEC power play goal', 'nhl', hk) === false, [hk.first, hk.ppg]);
  check('…an empty-net goal is not in a box score', S.readTruth('an empty-net goal', 'nhl', hk) === null);
  const no = S.finalFacts('nfl', g(9, 19), { gameBoxScore: { periods: per([[0, 6], [0, 3], [3, 3], [6, 7]]), teamBoxScores: [] } }, { a: ['NO', 'Saints'], h: ['CIN', 'Bengals'] }, null);
  check('a team whose key is a word — New Orleans is "NO" — is not read as a negative: "NO to score first" no, "CIN to score first" yes', S.readTruth('NO to score first', 'nfl', no) === false && S.readTruth('CIN to score first', 'nfl', no) === true && S.readTruth('no touchdown in the 1st quarter', 'nfl', no) === null, [S.readTruth('NO to score first', 'nfl', no), S.readTruth('CIN to score first', 'nfl', no)]);
  const inn = [[0, 0], [1, 0], [0, 0], [0, 0], [1, 0], [2, 0], [0, 0], [0, 1], [0, null]].map(([a, h], i) => ({ sequence: i + 1, awayTeamScore: a, homeTeamScore: h, label: i + 1 }));
  const bb = S.finalFacts('mlb', g(4, 1), { gameBoxScore: { periods: inn, teamBoxScores: [{ teamId: 1, statValues: sv({ 'h/ab': '8/32', hr: 0, k: 10 }) }, { teamId: 2, statValues: sv({ 'h/ab': '4/32', hr: 1, k: 6 }) }] } }, names, null);
  check('baseball 4-1: a run in the 1st inning no; extra innings no; ATA scored first yes; a home run for LEC yes, for ATA no', S.readTruth('a run in the 1st inning', 'mlb', bb) === false && S.readTruth('extra innings', 'mlb', bb) === false && S.readTruth('ATA to score first', 'mlb', bb) === true && S.readTruth('a home run for Lecce', 'mlb', bb) === true && S.readTruth('ATA home run', 'mlb', bb) === false);
  const both = S.finalFacts('mlb', g(5, 6), { gameBoxScore: { periods: [[0, 0], [2, 3], [3, 3]].map(([a, h], i) => ({ sequence: i + 1, awayTeamScore: a, homeTeamScore: h, label: i + 1 })), teamBoxScores: [] } }, names, null);
  const homeOnly = S.finalFacts('mlb', g(0, 2), { gameBoxScore: { periods: [[0, 0], [0, 2], [0, 0]].map(([a, h], i) => ({ sequence: i + 1, awayTeamScore: a, homeTeamScore: h, label: i + 1 })), teamBoxScores: [] } }, names, null);
  check('baseball: both sides scored in the 2nd — the visitors batted first, so they scored first; when only the home side scored in it, the home side did', both.first === 'a' && S.readTruth('LEC to score first', 'mlb', both) === false && homeOnly.first === 'h' && S.readTruth('LEC to score first', 'mlb', homeOnly) === true, [both.first, homeOnly.first]);
  const tnames = { a: ['Ben Shelton', 'B. Shelton', 'Shelton'], h: ['Carlos Alcaraz', 'C. Alcaraz', 'Alcaraz'] };
  const ten = (sets, bestOf = 3) => S.finalFacts('tennis', g(0, 0, { additionalInfo: { bestOf, awayScoreInfo: { setScores: sets.map(x => ({ games: x[0] })) }, homeScoreInfo: { setScores: sets.map(x => ({ games: x[1] })) } } }), null, tnames, null);
  const t2 = ten([[6, 4], [7, 6]]), t3 = ten([[6, 4], [3, 6], [6, 2]]);
  check('tennis 6-4 7-6: a tiebreak yes; a deciding set no; Shelton to win the first set yes, Alcaraz no; a straight-sets win yes — Shelton\'s, not Alcaraz\'s', S.readTruth('a tiebreak in the match', 'tennis', t2) === true && S.readTruth('the match going to a deciding set', 'tennis', t2) === false && S.readTruth('Shelton to win the first set', 'tennis', t2) === true && S.readTruth('Alcaraz to win the first set', 'tennis', t2) === false && S.readTruth('a straight sets win', 'tennis', t2) === true && S.readTruth('Shelton in straight sets', 'tennis', t2) === true && S.readTruth('Alcaraz in straight sets', 'tennis', t2) === false);
  check('tennis 6-4 3-6 6-2: no tiebreak; a deciding set yes; straight sets no', S.readTruth('a tiebreak in the match', 'tennis', t3) === false && S.readTruth('deciding set', 'tennis', t3) === true && S.readTruth('a straight-sets win', 'tennis', t3) === false);
  check('a retirement after one set is nobody\'s straight-sets win; a tiebreak in one named set is left to the review', S.readTruth('a straight sets win', 'tennis', ten([[6, 4]])) === null && S.readTruth('a tiebreak in the first set', 'tennis', t2) === null);
}

// ---- 7. the box decides where it can; else the review; a disagreement is logged and the box wins
{
  const stats = { gameBoxScore: { periods: per([[2, 1], [0, 0]], ['H1', 'H2']), teamBoxScores: [{ teamId: 1, statValues: sv({ cor: 2, yellow: 1, red: 0 }) }, { teamId: 2, statValues: sv({ cor: 10, yellow: 3, red: 0 }) }] }, metadata: { scorers: { goals: { away: [{ name: 'Elmas', minutes: ["5'"] }, { name: 'Krstovic', minutes: ["6'"] }], home: [{ name: 'Berisha', minutes: ["9'"] }] }, redCards: { away: [], home: [] } } } };
  const pred = { period_points: [{ period: 'H1', away: 0.7, home: 0.5 }, { period: 'H2', away: 0.9, home: 0.6 }], team_stats: [{ team: 'ATA', stat: 'corners', value: 5.8, low: 1, high: 9 }, { team: 'LEC', stat: 'corners', value: 4.1, low: 2, high: 7 }],
    market_reads: [{ market: 'both teams to score', probability: 54, basis: 'x' }, { market: 'ATA clean sheet', probability: 31, basis: 'x' }, { market: 'a penalty', probability: 22, basis: 'x' }, { market: 'a goal in the 1st half', probability: 71, basis: 'x' }, { market: 'ATA to win both halves', probability: 12, basis: 'x' }] };
  const refs = S.withRefs(pred).market_reads.map(x => x.ref).join();
  check('the review is shown each read with a ref of its own (M1…)', refs === 'M1,M2,M3,M4,M5' && pred.market_reads[0].ref === undefined, refs);
  const before = Object.keys(S.diag.items).length;
  const reviewed = [{ ref: 'M1', result: 'no', actual: 'only ATA scored' }, { ref: 'M2', result: 'no', actual: 'LEC scored' }, { ref: 'M3', result: 'unknown', actual: '' }, { ref: 'm5', result: 'no', actual: 'ATA drew the second half 0-0' }];
  const T = S.gradeTables({ pred, names, frac: 1, fracRaw: 1 }, 'soccer', g(2, 1), stats, null, reviewed, false);
  const res = Object.fromEntries(T.reads.map(x => [x.market, `${x.result}/${x.by}`]));
  check('both teams to score: the box says yes although the review said no — the box is used', res['both teams to score'] === 'yes/box' && res['ATA clean sheet'] === 'no/box' && res['a goal in the 1st half'] === 'yes/box', res);
  check('…and the disagreement goes into the problem log, once', Object.keys(S.diag.items).length === before + 1 && Object.values(S.diag.items).some(x => /graded two ways/.test(x.kind) && /both teams to score/.test(x.detail)), Object.values(S.diag.items).map(x => x.kind));
  check('a penalty stays unknown; "to win both halves" is not "to score in both halves" — the review\'s call (no)', res['a penalty'] === 'unknown/' && res['ATA to win both halves'] === 'no/review' && S.readKind('ATA to win both halves') === 'other' && S.readKind('ATA to score in both halves') === 'goals in both halves', res);
  check('where the box overruled the review, the review\'s explanation is not shown beside the box\'s answer', T.reads[0].actual === '' && T.reads[1].actual === 'LEC scored');
  check('the same pass checks the score by part and the team numbers', T.parts.map(x => `${x.part} ${x.aa}-${x.ah}`).join() === 'H1 2-1,H2 0-0' && T.team.map(x => x.actual).join() === '2,10' && T.live === false, T.parts);
  check('a reading with none of the three tables gives nothing to keep', S.gradeTables({ pred: { team_picks: [] }, names }, 'soccer', g(2, 1), stats, null, [], false) === null);
  const n0 = Object.keys(S.diag.items).length;
  S.gradeTables({ pred: { period_points: pred.period_points, team_stats: [{ team: 'Juventus', stat: 'corners', value: 5 }] }, names, frac: 1 }, 'soccer', g(3, 1), stats, null, [], false);
  const logged = Object.values(S.diag.items).map(x => `${x.kind} — ${x.detail}`).slice(n0);
  check('a table that was there but could not be checked at all is logged with what Real listed (here: a box that doesn\'t add up to 3-1, and a team that isn\'t playing)', logged.length === 2 && /Score by part could not be checked — soccer: the reading's parts H1 H2 against Real's rows H1:2-1 H2:0-0, final 3-1/.test(logged[0]) && /Team numbers could not be checked — soccer: corners for Juventus — the sides are known as ATA \/ LEC/.test(logged[1]), logged);
  S.gradeTables({ pred: { period_points: pred.period_points }, names, frac: 0.4, fracRaw: 0.4 }, 'soccer', g(3, 1), stats, null, [], true);
  check('…but not for an in-game reading, whose parts are often all under way already', Object.keys(S.diag.items).length === n0 + 2);

  // ---- 8. the track record keeps them, and tells the next reading
  const store0 = JSON.stringify(S.getLearn('soccer'));
  check('a sport with nothing graded has no table lines', S.tableLines(S.getLearn('soccer')).length === 0 && JSON.parse(store0).partErr && JSON.parse(store0).readRec);
  for (let i = 0; i < 6; i++) S.updateLearn('soccer', 'pre', { picks: [], tables: T }, { pred, bar: 60 });
  const L = S.getLearn('soccer'), h1 = L.partErr.pre.H1, cor = L.teamErr.pre.corners, bt = L.readRec['both teams to score'];
  check('six graded games: H1 projected 1.2 goals, 3 came → total −1.8 each time; home margin +0.8', h1.n === 6 && Math.abs(h1.tot / h1.n + 1.8) < 1e-9 && Math.abs(h1.mar / h1.n - 0.8) < 1e-9 && Math.abs(h1.totA / h1.n - 1.8) < 1e-9, h1);
  check('corners: 12 team-games, +3.8 and −5.9 → −1.05 on average, missing by 4.85; one of two ranges caught', cor.n === 12 && Math.abs(cor.sum / cor.n + 1.05) < 1e-9 && Math.abs(cor.abs / cor.n - 4.85) < 1e-9 && cor.rn === 12 && cor.in === 6 && cor.above === 6, cor);
  check('yes/no reads by kind and by how sure it was; an unknown one is not counted', bt.n === 6 && bt.yes === 6 && bt.sum === 324 && L.readRec['clean sheet / shutout'].yes === 0 && !L.readRec.penalty && L.readBands['40-59'].n === 6 && L.readBands['60-79'].yes === 6 && L.readBands['0-19'].n === 6, [Object.keys(L.readRec), Object.keys(L.readBands)]);
  // (feedback batch, Dec 28 2026: the next reading is told of a lean from 20 games on and past chance alone, as the part to correct — tests/v250_told_words_unit.js)
  const early = S.learnBlock('soccer'), kept = JSON.stringify(store['learn:soccer']);
  check('after six games nothing of the three tables is told: the one sentence that nothing has run high or low', /\nNone of your numbers has run high or low by more than chance would give\. Correct nothing for it\.(\n|$)/.test(early) && !/Score by part|Team numbers|chances have run|H1/.test(early), early);
  for (let i = 6; i < 50; i++) S.updateLearn('soccer', 'pre', { picks: [], tables: T }, { pred, bar: 60 });
  const block = S.learnBlock('soccer'), says = block.split('\n');
  check('fifty such games: the next reading is told about the score by part', says.includes('Your H1 totals before the game have run 1.8 too low over 50 games, more than chance gives: add about 1.3.') && says.includes('Your H1 margins for the home side before the game have run 0.8 too high over 50 games: take about 0.6 off.') && says.some(l => /^Your H2 totals before the game have run 1\.5 too high over 50 games: take about 1\.1 off\.$/.test(l)), says.filter(l => /H1|H2/.test(l)));
  check('…the team numbers: how the ranges did (100 of them), and no word of corners 1.05 low, missing by 4.85 (chance gives that)', says.includes('Team numbers, before the game — your team_stats: their low–high ranges caught 50% (aim for 80%) — widen them.') && !/corners/.test(block), says.filter(l => /Team numbers|corners/.test(l)));
  check('…and the yes/no chances: said 54% → happened 100%, said 31% → never', says.includes('Your "both teams to score" yes/no chances have run 46 points too low over 50 games: add about 33 points.') && says.includes('Your "clean sheet / shutout" yes/no chances have run 31 points too high over 50 games: take about 22 points off.'), says.filter(l => /chances/.test(l)));
  store['learn:soccer'] = JSON.parse(kept);
  S.updateLearn('soccer', 'half', { picks: [], tables: { ...T, live: true } }, { pred, bar: 60 });
  check('in-game readings are kept apart from pre-game ones (and one game of them is told to nobody)', S.getLearn('soccer').partErr.live.H1.n === 1 && S.getLearn('soccer').partErr.pre.H1.n === 6 && !/in-game/.test(S.learnBlock('soccer')));
  check('both prompts say the tables are graded and what to do about it', /Your three tables are graded after every game too/.test(S.READING_SYSTEM) && /score by part, team numbers or yes\/no chances have run high or low/.test(S.PICKS_SYSTEM));
  check('the reading is told what its football and baseball team numbers are checked against', /touchdowns \(every one the team scores\), sacks and interceptions \(made by its defence\)/.test(S.READING_SYSTEM) && /strikeouts \(by its pitchers\), walks \(drawn by its batters\)/.test(S.READING_SYSTEM));
  // an older saved record (from before 1.20) has none of these fields
  store['learn:nhl'] = { games: 4, rec: { total: { w: 3, l: 1, p: 0 } }, calib: {}, calibScript: {}, statErr: {}, risk: { misses: 0, yes: 0, partly: 0, no: 0 }, playbook: [], calibV: 2 };
  let ok = true; try { S.updateLearn('nhl', 'pre', { picks: [], tables: { live: false, parts: [{ part: 'P1', pa: 1, ph: 1, aa: 0, ah: 2 }], team: [], reads: [{ kind: 'overtime', probability: 22, result: 'yes' }] } }, { pred: {}, bar: 60 }); S.learnBlock('nhl'); } catch (e) { ok = String(e); }
  check('a record saved by an older version takes the new tallies without complaint', ok === true && S.getLearn('nhl').partErr.pre.P1.n === 1 && S.getLearn('nhl').games === 5, ok);

  // ---- 9. on screen
  const html = S.tablesHtml(T, { names, label: 'ATA @ LEC' });
  check('Results tab: score by part with what it was off by', /Score by part vs actual/.test(html) && /<td>H1<\/td><td>0\.7 – 0\.5<\/td><td>2 – 1<\/td><td class="over">-1\.8<\/td>/.test(html), (html.match(/<td>H1<\/td>.*?<\/tr>/) || [''])[0]);
  check('Results tab: team numbers, biggest misses first (for their size: 5.8 against 2 before 4.1 against 10), the range on hover', /Team numbers vs actual/.test(html) && html.indexOf('<td>ATA</td><td>corners</td>') < html.indexOf('<td>LEC</td><td>corners</td>') && /<td>LEC<\/td><td>corners<\/td><td title="likely 2–7">4\.1<\/td><td>10<\/td><td class="over">-5\.9<\/td>/.test(html), (html.match(/<td>LEC<\/td><td>corners.*?<\/tr>/) || [''])[0]);
  check('Results tab: yes/no chances with what happened, and how many couldn\'t be told', /<td>both teams to score<\/td><td><span class="g-f" title="the reading's chance of yes: 54%">Yes 54%<\/span><\/td><td class="over">yes<\/td>/.test(html) && /<td title="LEC scored">ATA clean sheet<\/td><td><span class="g-d" title="the reading's chance of yes: 31%">No 69%<\/span><\/td><td class="under">no<\/td>/.test(html) && /1 more could not be told from the final box/.test(html) && !/a penalty/.test(html));
  check('nothing graded → nothing shown, and no crash on an older graded game', S.tablesHtml(null, {}) === '' && S.tablesHtml(undefined, null) === '');
  const rec = S.recordHtml();
  check('📈 track record: the three tallies are listed for the sport', /Score by part before the game: H1 total -1\.8 \(miss ±1\.8, 6\)/.test(rec) && /Team numbers before the game: corners -1\.1 \(12\) · ranges caught 50%/.test(rec) && /Yes \/ no chances, said → happened: /.test(rec) && /the reading's own tables \(score by part, team numbers, yes \/ no chances\)/.test(rec), (rec.match(/Score by part before[^<]*/) || [''])[0]);
}

// ---- 10. what the review is shown about the finished game
{
  check('the review\'s answer has room for the yes/no reads, and is told never to guess them', !!S.GRADE_SCHEMA.properties.reads && S.GRADE_SCHEMA.required.includes('reads') && /"unknown" when the data given doesn't settle it either way/.test(S.GRADE_SYSTEM) && /DEFENCE's touchdowns only/.test(S.GRADE_SYSTEM));
  const fb = S.finalBrief({ awayTeamId: 1, homeTeamId: 2, awayTeamScore: 20, homeTeamScore: 10, status: 'final' }, { playerBoxScores: [{ ...QB(1, 2, 1), team: { id: 1, key: 'CLE' }, player: { firstName: 'D', lastName: 'W' } }, { ...WR(1, 1, 1), team: { id: 1, key: 'CLE' }, player: { firstName: 'J', lastName: 'J' } }, { ...DB(2, 1), team: { id: 2, key: 'LV' }, player: { firstName: 'X', lastName: 'Y' } }, { ...QB(2, 0, 0), team: { id: 2, key: 'LV' }, player: { firstName: 'F', lastName: 'M' } }], gameBoxScore: { periods: per([[7, 0], [3, 7], [7, 3], [3, 0]]), teamBoxScores: [fbTeam(1, 0), fbTeam(2, 1)] } }, 'nfl');
  check('football: the touchdowns each team scored are spelled out, with a word on the team line\'s "td"', /Touchdowns scored: CLE 2, LV 1 \(the "td" on the team lines below is the defence's touchdowns only\)/.test(fb), (fb.match(/Touchdowns scored[^\n]*/) || [''])[0]);
  const sb = S.finalBrief({ awayTeamId: 1, homeTeamId: 2, awayTeamScore: 2, homeTeamScore: 1, status: 'final' }, { gameBoxScore: { periods: per([[2, 1], [0, 0]], ['H1', 'H2']), teamBoxScores: [{ teamId: 1, team: { id: 1, key: 'ATA' }, statValues: sv({ cor: 2 }) }, { teamId: 2, team: { id: 2, key: 'LEC' }, statValues: sv({ cor: 10 }) }] }, metadata: { scorers: { goals: { away: [{ name: 'Elmas', minutes: ["5'"] }, { name: 'Krstovic', minutes: ["6'"] }], home: [{ name: 'Berisha', minutes: ["9'"] }] }, redCards: { away: [], home: [{ name: 'Coulibaly', minutes: ["80'"] }] } } } }, 'soccer');
  check('soccer: who scored when, and who was sent off', /Goals: ATA — Elmas 5'; Krstovic 6' · LEC — Berisha 9'/.test(sb) && /Red cards: ATA — none · LEC — Coulibaly 80'/.test(sb), (sb.match(/Goals:[^\n]*/) || [''])[0]);
  // tennis: Real's game has flags for teams; the review is shown the players, by the names the reading used
  const flag = (id, key) => ({ id, key, name: key });
  const match = S.playerSides({ id: 9, sport: 'tennis', status: 'final', awayTeamId: 312911, homeTeamId: 312911, awayTeam: flag(312911, 'USA'), homeTeam: flag(312911, 'USA'), awayPlayerId: 41, homePlayerId: 42, awayTeamScore: 2, homeTeamScore: 0,
    additionalInfo: { bestOf: 3, awayScoreInfo: { setScores: [{ games: 6 }, { games: 7 }] }, homeScoreInfo: { setScores: [{ games: 4 }, { games: 6 }] } } });
  const tb = S.finalBrief(match, { playerBoxScores: [], gameBoxScore: { teamBoxScores: [] } }, 'tennis', { a: ['Ben Shelton'], h: ['Taylor Fritz'] }, { ended: true, games: 23, S: { away: { sg: 10, held: 9, ace: 7, df: 2 }, home: { sg: 10, held: 7, ace: 3, df: 4 } }, sets: [[1, 6, 4, 0, ''], [2, 7, 6, 1, '']] });
  check('tennis: two Americans are shown as the two players — sets, aces, double faults, breaks and the tiebreak', /FINAL: Ben Shelton 2 - 0 Taylor Fritz/.test(tb) && /Sets \(Ben Shelton first\): 6-4, 7-6 · best of 3/.test(tb) && /Match numbers: Ben Shelton — aces 7, double faults 2, breaks of serve 3 · Taylor Fritz — aces 3, double faults 4, breaks of serve 1 · tiebreak in set 2/.test(tb), tb.split('\n').slice(0, 3));
}
done();
