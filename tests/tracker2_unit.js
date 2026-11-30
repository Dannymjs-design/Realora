// Tracker gaps found by running every market on the prompt's menu through it (audit):
//  • a ladder rung ("25+ Points") means 25 or more — it was tracked as "more than 25";
//  • "longest reception / rush" is a best, not a running total — it was tracked as if yards kept adding up;
//  • a running back's line has LNG twice (rushing, then receiving) — "longest rush" read the receiving one;
//  • baseball: first-5-innings totals and "a run in the 1st inning" weren't tracked at all;
//  • plus-minus goes down as well as up — it must never be called won or lost before the end.
const { load, check, done } = require('./_script');
const S = load(['trackPick', 'propValue', 'propChance', 'lineIn', 'gameWindow', 'cur'], { settings: { minConf: 60 } });
const pl = (first, last, stats) => ({ player: { firstName: first, lastName: last }, statValues: stats.map(([label, value]) => ({ label, value })) });
const P = (player, market, line, pick, projection, confidence = 70, more = {}) => ({ player, market, line, pick, projection, confidence, range_low: projection * 0.5, range_high: projection * 1.6, ...more });
const show = r => (r ? `${r.done || Math.round(r.p * 100) + '%'} · ${r.txt}` : '(not tracked)');

// ---- ladder rungs
check('lineIn: "25+ Points" → 24.5, "60+ Yards" → 59.5, "Over 24.5" → 24.5, "+3.5" stays a handicap', S.lineIn('25+ Points') === 24.5 && S.lineIn('60+ Yards') === 59.5 && S.lineIn('Over 24.5') === 24.5 && S.lineIn('SEA +3.5') === 3.5 && S.lineIn('Points + Assists 32.5') === 32.5);
const nba = { sport: 'nba', names: { a: ['BOS'], h: ['NYK'] }, frac: 1, fracRaw: 1, live: null, pred: { projected_points: { away: 112, home: 108 } } };
const q = (per, min, a, h) => ({ status: 'inprogress', period: per, timeRemainingMinutes: min, timeRemainingSeconds: 0, awayTeamScore: a, homeTeamScore: h, awayTeamId: 1, homeTeamId: 2 });
const tatum = pts => [pl('Jayson', 'Tatum', [['min', 30], ['pts', pts], ['reb', 6], ['ast', 4], ['+/-', 9]]), pl('A', 'B', []), pl('C', 'D', []), pl('E', 'F', [])];
const rung = { ...P('Jayson Tatum', 'Points', '27.5', 'over', 29, 55), alt_line: '25+ Points', alt_confidence: 74, promoted: true };
let r = S.trackPick(rung, true, nba, q(3, 6, 80, 78), tatum(14));
check('"25+ Points" with 14: needs 11 more (not 12)', !!r && /has 14, needs 11 more/.test(r.txt), show(r));
r = S.trackPick(rung, true, nba, q(4, 6, 100, 98), tatum(25));
check('"25+ Points" with exactly 25: won', !!r && r.done === 'won' && /reached 25\+/.test(r.txt), show(r));
r = S.trackPick(P('Jayson Tatum', 'Points', '24.5', 'over', 29), true, nba, q(4, 6, 100, 98), tatum(24));
check('a plain "Over 24.5" with 24 is still open', !!r && !r.done, show(r));
check('the projection check reads a rung the same way: 2+ on a 2.2 projection ≈ 64%, not the 38% of "more than 2"', Math.abs(S.propChance({ market: 'Receptions', projection: 2.2 }, '2+ Receptions', true) - 0.645) < 0.02, S.propChance({ market: 'Receptions', projection: 2.2 }, '2+ Receptions', true).toFixed(3));

// ---- plus-minus
r = S.trackPick(P('Jayson Tatum', 'Plus-Minus', '4.5', 'over', 6), true, nba, q(3, 6, 80, 78), tatum(14));
check('plus-minus at +9 against Over 4.5 is not called won mid-game', !r || !r.done, show(r));

// ---- "longest" and the two LNG columns
const walker = pl('Kenneth', 'Walker', [['yds', 70], ['td', 1], ['car', 11], ['ruyds', 55], ['ruavg', 5], ['rutd', 1], ['lng', 14], ['rec', 2], ['reyds', 15], ['reavg', 7.5], ['yac', 9], ['retd', 0], ['lng', 9], ['tgt', 3]]);
const jsn = pl('Jaxon', 'Smith-Njigba', [['yds', 62], ['td', 0], ['rec', 5], ['reyds', 62], ['reavg', 12.4], ['yac', 20], ['retd', 0], ['lng', 22], ['tgt', 7], ['car', 1], ['ruyds', 4], ['rutd', 0]]);
check('a running back\'s longest rush is the LNG after his rushing yards (14), longest reception the one after receiving (9)', S.propValue(walker, 'Longest Rush') === 14 && S.propValue(walker, 'Longest Reception') === 9, [S.propValue(walker, 'Longest Rush'), S.propValue(walker, 'Longest Reception')]);
check('a receiver has one LNG: longest reception 22, and no longest rush to read', S.propValue(jsn, 'Longest Reception') === 22 && S.propValue(jsn, 'Longest Rush') === null);
const nfl = { sport: 'nfl', names: { a: ['SEA'], h: ['SF'] }, frac: 1, fracRaw: 1, live: null, pred: { projected_points: { away: 23, home: 21 } } };
const box = [walker, jsn, pl('A', 'B', []), pl('C', 'D', [])];
r = S.trackPick(P('Jaxon Smith-Njigba', 'Longest Reception', '24.5', 'over', 27, 70), true, nfl, q(3, 8, 14, 10), box);
check('longest reception Over 24.5 with a 22 so far: no "expected yards more", and the chance falls with the time left (70% → under 50%)', !!r && !r.done && r.p < 0.5 && r.p > 0.2 && /longest so far 22, needs one past 24\.5/.test(r.txt), show(r));
r = S.trackPick(P('Kenneth Walker', 'Longest Rush', '15.5', 'under', 14, 60), true, nfl, q(3, 8, 14, 10), box);
check('longest rush Under 15.5 with a 14 so far: safer as time runs out (60% → above 80%)', !!r && !r.done && r.p > 0.8, show(r));
r = S.trackPick(P('Kenneth Walker', 'Longest Rush', '12.5', 'under', 14, 60), true, nfl, q(3, 8, 14, 10), box);
check('longest rush Under 12.5 once he has a 14: lost', !!r && r.done === 'lost', show(r));

// ---- baseball innings
const mlb = { sport: 'mlb', names: { a: ['NYY', 'Yankees'], h: ['BOS', 'Red Sox'] }, frac: 1, fracRaw: 1, live: null, pred: { projected_points: { away: 4.8, home: 4.1 } } };
const inn = (n, a, h) => ({ status: 'inprogress', period: n, timeRemainingMinutes: null, awayTeamScore: a, homeTeamScore: h, awayTeamId: 1, homeTeamId: 2 });
const line = (...runs) => runs.map(([a, h]) => ({ awayTeamScore: a, homeTeamScore: h }));
const T = (market, pick, team = 'game') => ({ market, pick, team, counts: 'score', confidence: 70 });
check('windows: "First 5 Innings" → 5/9 of the game, "1st Inning" → 1/9, "F5" too; other sports unaffected', S.gameWindow('first 5 innings total over 4.5', 'mlb', mlb, 1).s1 === 5 / 9 && S.gameWindow('run in the 1st inning yes', 'mlb', mlb, 1).s1 === 1 / 9 && S.gameWindow('f5 total under 4.5', 'mlb', mlb, 1).s1 === 5 / 9 && S.gameWindow('3rd inning over 0.5', 'mlb', mlb, 1).s0 === 2 / 9 && S.gameWindow('1st inning something', 'nba', nba, 1) === false);
S.cur.livePeriods = line([1, 0], [0, 1], [0, 0]);
r = S.trackPick(T('First 5 Innings Total', 'Over 4.5'), false, mlb, inn(4, 1, 1), null);
check('F5 Over 4.5 in the 4th at 1-1: tracked, needs 3 more', !!r && !r.done && /first 5 innings: 2 so far, needs 3 more/.test(r.txt), show(r));
S.cur.livePeriods = line([1, 0], [0, 1], [0, 0], [2, 0], [0, 1], [0, 0]);
r = S.trackPick(T('First 5 Innings Total', 'Over 4.5'), false, mlb, inn(6, 3, 2), null);
check('F5 Over 4.5 once five innings are in (3-2): won', !!r && r.done === 'won', show(r));
r = S.trackPick(T('F5 Total', 'Under 4.5'), false, mlb, inn(7, 6, 2), null);
check('F5 Under 4.5 judged on the first five innings only (5 runs), not on the 6-2 score now: lost', !!r && r.done === 'lost', show(r));
S.cur.livePeriods = [];
r = S.trackPick(T('Run in the 1st Inning', 'Yes'), false, mlb, inn(1, 0, 0), null);
check('a run in the 1st inning — Yes, still 0-0 in the 1st: open', !!r && !r.done && r.p > 0.05 && r.p < 0.6, show(r));
r = S.trackPick(T('Run in the 1st Inning', 'Yes'), false, mlb, inn(1, 1, 0), null);
check('…Yes once a run is in: won', !!r && r.done === 'won', show(r));
S.cur.livePeriods = line([0, 0], [1, 0]);
r = S.trackPick(T('1st Inning', 'NRFI'), false, mlb, inn(3, 1, 0), null);
check('NRFI after a scoreless 1st (a run came in the 2nd): won', !!r && r.done === 'won', show(r));
r = S.trackPick(T('Run in the 1st Inning', 'No'), false, mlb, inn(3, 1, 0), null);
check('"Run in the 1st inning: No" after a scoreless 1st: won', !!r && r.done === 'won', show(r));
r = S.trackPick(T('Total', 'Over 8.5'), false, mlb, inn(3, 1, 0), null);
check('the whole-game total is unaffected', !!r && !r.done && /1 so far, needs 8 more/.test(r.txt), show(r));

// ---- a live reading whose projected final is at or below the score it was made at ("ATA finish on 1.5" at 2-0)
const soc = { sport: 'soccer', names: { a: ['ATA', 'Atalanta'], h: ['LEC', 'Lecce'] }, frac: 0.9, fracRaw: 0.9, live: { away: 2, home: 0 }, pred: { projected_points: { away: 1.5, home: 1.0 } } };
const sg = (min, a, h) => ({ status: 'inprogress', period: 1, timeRemainingMinutes: min, timeRemainingSeconds: 0, awayTeamScore: a, homeTeamScore: h, awayTeamId: 1, homeTeamId: 2 });
r = S.trackPick({ market: 'ATA Team Total', pick: 'Under 2.5', team: 'ATA', counts: 'score', confidence: 80 }, false, soc, sg(16, 2, 1), null);
check('ATA Under 2.5 at 2-1 after 16\': never "~100%, expected 0.0 more" — some scoring is still expected', !!r && !r.done && r.p < 0.8 && r.p > 0.3 && !/expected ~0\.0 more/.test(r.txt), show(r));
r = S.trackPick({ market: 'LEC Team Total', pick: 'Under 1.5', team: 'LEC', counts: 'score', confidence: 78 }, false, soc, sg(16, 2, 1), null);
check('the other side (projected above its score then) is tracked as before', !!r && /1 so far, room for 0 more .*expected ~(0\.9|1\.0) more/.test(r.txt), show(r));
done();
