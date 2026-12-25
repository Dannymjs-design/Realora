// 1.84.47 — a player who never got in the game is not graded with another man's numbers. The owner, Dec 25 2026, told "If a player never got in the game, his pick
// can be graded with another player's numbers when it should be void" and asked "Want me to fix the full-game picks too?": "Fix full-game too".
// findBox took the only row of his last name. Real never writes a man two ways (13,375 men in its boxes and rosters, none), so a different first name is
// another man, but for an initial or a short form of the name. Made up in Real's shapes. (guard) holds before and after.
//   node tests/v227_box_names_unit.js   (RP_FILE=<another copy>)
'use strict';
process.env.TZ = 'UTC';
const path = require('path'), { load, check, done } = require('./_script');
const FILE = process.env.RP_FILE || path.join(__dirname, '..', 'real-predictor.user.js');
const S = load(['cur', 'findBox', 'trackPick', 'settleOf', 'pboxKey', 'bxFirst', 'bxLast'], { settings: { minConf: 60 } }, { file: FILE });
const A = 1, H = 2, sv = o => Object.entries(o).map(([label, value]) => ({ label, value: String(value) }));
let q = 100; const row = (f, l, t, st = { min: 25, pts: 10, reb: 4 }) => { const id = ++q; return { id: id * 7, playerId: id, teamId: t, player: { id, firstName: f, lastName: l }, position: 'G', started: 1, minutes: 25, seconds: 0, statValues: sv(st) }; };
const who = (box, n) => { const b = S.findBox(box, n); return b ? `${S.bxFirst(b)} ${S.bxLast(b)}` : null; };
{ const B = [row('Ray', 'Davis', H), row('Hampus', 'Lindholm', H), row('Kenrich', 'Williams', A), row('Jaylin', 'Williams', A), row('Paul', 'Washington', A), row('Andre', 'Johnson', H), row('Alex', 'Wilson', H)];
  const r = Object.fromEntries(['Gabe Davis', 'Elias Lindholm', 'Jalen Williams', 'P.J. Washington', 'AJ Johnson', "A'ja Wilson"].map(n => [n, who(B, n)]));
  check("a man not in the box is no one there, never the man who has his last name (his own first letter or not, P.J. not Paul, A'ja not Alex)", Object.values(r).every(x => x === null), r); }
{ const B = [row('Michael', 'Smith', H), row('Matt', 'Smith', H), row('Nathan', 'Reed', A), row('Cameron', 'Johnson', A), row('Keldon', 'Johnson', A), row('P.J.', 'Tucker', H), row('Luke', "O'Nien", H), row('Virgil', 'van Dijk', A), row('Amon-Ra', 'St. Brown', A), row('JR', 'Jacobs', H), row("De'Aaron", 'Fox', A), row('Enrique', 'Hernández', H)];
  const want = { 'Nate Reed': 'Nathan Reed', 'Cam Johnson': 'Cameron Johnson', 'PJ Tucker': 'P.J. Tucker', "L. O'Nien": "Luke O'Nien", 'V. van Dijk': 'Virgil van Dijk', 'Amon-Ra St. Brown': 'Amon-Ra St. Brown', 'JR Jacobs': 'JR Jacobs', "D. Fox": "De'Aaron Fox", Tucker: 'P.J. Tucker', 'Kiké Hernandez': 'Enrique Hernández', 'K. Johnson': 'Keldon Johnson' };
  const r = Object.fromEntries(Object.keys(want).map(n => [n, who(B, n)])); check('(guard) the same man written shorter is found: a short form, an initial, initials without their dots, the last name alone', Object.keys(want).every(n => r[n] === want[n]), r);
  check('"Mike Smith" beside a Matt Smith: Michael (before, two with his initial were no one)', who(B, 'Mike Smith') === 'Michael Smith', who(B, 'Mike Smith')); }
const G = (o = {}) => ({ id: 9300, sport: 'nba', season: 2027, status: 'final', isClosed: true, period: 4, periodName: 'Final', timeRemainingMinutes: 0, timeRemainingSeconds: 0, awayTeamId: A, homeTeamId: H, awayTeamScore: 101, homeTeamScore: 108, awayTeam: { key: 'AWY', name: 'Aways' }, homeTeam: { key: 'HOM', name: 'Homes' }, dateTime: '2026-12-18T00:00:00Z', ...o });
const five = t => 'abcde'.split('').map(x => row('Kit', `Filler${x}${t}`, t)), box = [...five(A), ...five(H), row('Ray', 'Davis', A, { min: 31, pts: 24, reb: 6 })];
const rec = () => ({ sport: 'nba', kind: 'pre', at: Date.now() - 9e6, frac: 1, fracRaw: 1, live: null, names: { a: ['AWY', 'Aways'], h: ['HOM', 'Homes'] }, pred: { projected_points: { away: 100, home: 104 }, team_picks: [], player_props: [], player_projections: [], risks: [], key_factors: [] } });
const prop = (player, line, pick = 'over') => ({ player, team: 'HOM', market: 'Points', line: String(line), pick, projection: 14, confidence: 62 });
{ const saved = rec(); saved.pred.player_props = [prop('Gabe Davis', 12.5), prop('Gabe Davis', 12.5, 'under'), prop('Ray Davis', 12.5)]; Object.assign(S.cur, { game: G(), sport: 'nba', key: 'nba:9300', gameId: 9300, watch: { sport: 'nba', id: 9300 }, livePeriods: [], liveBox: box, liveTeamBox: [], liveInjuries: [], boxAt: Date.now(), boxMom: null, preds: {}, data: null, finalBox: 'nba:9300', partPq: null });
  const r = S.settleOf(saved, 'nba', G(), { playerBoxScores: box, gameBoxScore: { periods: [], teamBoxScores: [] } }, true), at = Object.fromEntries((r?.picks || []).map(p => [p.ref, p.done]));
  check('the review: Gabe Davis, not in the box, is void both ways (before: won and lost on Ray\'s 24); Ray Davis won', at.P1 === 'void' && at.P2 === 'void' && at.P3 === 'won', at); }
{ const g = G({ status: 'inprogress', isClosed: false, period: 3, periodName: '3rd Quarter', timeRemainingMinutes: 6, awayTeamScore: 70, homeTeamScore: 72 }); Object.assign(S.cur, { game: g, finalBox: null }); const saved = rec(); saved.pred.player_props = [prop('Gabe Davis', 22.5)]; S.cur.preds = { pre: saved };
  const x = S.trackPick(saved.pred.player_props[0], true, saved, g, box); check('in play: his card is not won on Ray\'s 24; it says he has none', !!x && x.done !== 'won' && !/24/.test(x.txt || ''), x && [x.done, x.txt]); }
done();
