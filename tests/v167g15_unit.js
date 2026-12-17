// 1.67.0 (m1, G15) — the games-list watch's last finding (an NHL game won in a shoot-out, Real's rows of it): a check that fails on the
// build before the fix (checks marked "(guard)" pass there too).
//   G15 playedParts — Real's "SO" row holds the shoot-out's own goals (2-0), not the one goal the final gives the winner, so with it summed
//       (5-3 against a 4-3 final) the whole table was thrown away and the reading's P1–P3 of every such game went ungraded ("Score by part
//       could not be checked"). Now, for the NHL, a row Real labels as the shoot-out is left out when the rows don't add up with it, and the
//       shoot-out rule (regulation and overtime level, the final one apart) applies to the rest.
// The rows are the game's as the watch logged them (labels and numbers only); nothing else of the game is used.
//   node tests/v167g15_unit.js     (RP_FILE=<another copy of the script> runs it against that)
'use strict';
process.env.TZ = 'UTC';
const fs = require('fs'), path = require('path');
const { load: load0, check, done } = require('./_script');
const FILE = process.env.RP_FILE || undefined;
const SRC = fs.readFileSync(FILE || path.join(__dirname, '..', 'real-predictor.user.js'), 'utf8');
const has = n => new RegExp(`(?:function\\s+${n}\\s*\\(|(?:const|let|var)\\s+${n}\\s*=|,\\s*${n}\\s*=)`).test(SRC);
const load = (names, store = {}, opts = {}) => load0(names.filter(n => has(n.replace(/^~/, ''))), store, { ...opts, ...(FILE ? { file: FILE } : {}) });
const T = (what, fn) => { let ok = false, got; try { const r = fn(); ok = !!r[0]; got = r[1]; } catch (e) { got = `threw: ${String(e && e.message).slice(0, 160)}`; } check(what, ok, got); };

const S = load(['playedParts', 'gradeParts', 'regOnlyOf']);
const row = (label, seq, a, h) => ({ label, sequence: seq, awayTeamScore: a, homeTeamScore: h });
const game = (a, h) => ({ id: 77, sport: 'nhl', status: 'final', period: 5, periodName: 'SO', awayTeamScore: a, homeTeamScore: h, awayTeam: { key: 'SJS', name: 'Sharks' }, homeTeam: { key: 'VGK', name: 'Golden Knights' } });
const SO_ROWS = [row('1st', 1, 1, 2), row('2nd', 2, 1, 1), row('3rd', 3, 1, 0), row('OT', 4, 0, 0), row('SO', 5, 2, 0)];
const pred = { period_points: [{ period: 'P1', away: 1, home: 1 }, { period: 'P2', away: 1, home: 1 }, { period: 'P3', away: 1, home: 1 }] };

T('G15 a shoot-out final whose SO row holds the shoot-out goals (5-3 summed, final 4-3) is still graded by its periods', () => {
  const pp = S.playedParts(SO_ROWS, game(4, 3), 'nhl');
  return [Array.isArray(pp) && pp.length >= 3 && String(pp.slice(0, 3)) === '1,2,1,1,1,0', JSON.stringify(pp)];
});
T('G15 … and the reading\'s P1, P2 and P3 are graded against 1-2, 1-1, 1-0', () => {
  const pp = S.playedParts(SO_ROWS, game(4, 3), 'nhl'), g = S.gradeParts(pred, 'nhl', pp, game(4, 3), false, 0);
  return [g.length === 3 && g.map(x => `${x.part}:${x.aa}-${x.ah}`).join(' ') === 'P1:1-2 P2:1-1 P3:1-0', JSON.stringify(g)];
});
T('G15 the SO row spelled "Shootout" the same', () => {
  const rows = SO_ROWS.map(x => (x.label === 'SO' ? { ...x, label: 'Shootout' } : x));
  const pp = S.playedParts(rows, game(4, 3), 'nhl');
  return [Array.isArray(pp) && String(pp.slice(0, 3)) === '1,2,1,1,1,0', JSON.stringify(pp)];
});
T('(guard) a shoot-out with an SO row of the one goal the final gives (1-0) — every row kept, as before', () => {
  const rows = SO_ROWS.map(x => (x.label === 'SO' ? { ...x, awayTeamScore: 1, homeTeamScore: 0 } : x));
  const pp = S.playedParts(rows, game(4, 3), 'nhl');
  return [Array.isArray(pp) && pp.length === 5, JSON.stringify(pp)];
});
T('(guard) a shoot-out final with no SO row at all — as before', () => {
  const pp = S.playedParts(SO_ROWS.slice(0, 4), game(4, 3), 'nhl');
  return [Array.isArray(pp) && pp.length === 4, JSON.stringify(pp)];
});
T('(guard) rows with a hole in them still grade nothing, SO row or not (a 3rd with no score in it)', () => {
  const rows = SO_ROWS.map(x => (x.label === '3rd' ? { ...x, awayTeamScore: null, homeTeamScore: 1 } : x));
  const pp = S.playedParts(rows, game(4, 3), 'nhl');
  return [pp === null, JSON.stringify(pp)];
});
T('(guard) the shoot-out row dropped never makes a 2-goal final (4-2) a shoot-out', () => {
  const pp = S.playedParts(SO_ROWS, game(4, 2), 'nhl');
  return [pp === null, JSON.stringify(pp)];
});
T('(guard) another sport\'s row labelled "SO" is never left out (a basketball game whose rows don\'t add up stays ungraded)', () => {
  const rows = [row('1st', 1, 20, 20), row('2nd', 2, 20, 20), row('3rd', 3, 20, 20), row('4th', 4, 20, 19), row('SO', 5, 3, 0)];
  const pp = S.playedParts(rows, { ...game(80, 79), sport: 'nba' }, 'nba');
  return [pp === null, JSON.stringify(pp)];
});
T('(guard) a regulation win in hockey is graded as before', () => {
  const rows = [row('1st', 1, 1, 0), row('2nd', 2, 0, 2), row('3rd', 3, 2, 0), row('OT', 4, null, null), row('SO', 5, null, null)];
  const pp = S.playedParts(rows, game(3, 2), 'nhl');
  return [Array.isArray(pp) && pp.length === 3, JSON.stringify(pp)];
});
if (S.regOnlyOf) T('(guard) regOnlyOf still hands a review of a shoot-out game regulation\'s score (3-3)', () => {
  const r = S.regOnlyOf(game(4, 3), { gameBoxScore: { periods: SO_ROWS } }, 'nhl');
  return [r && r.game.awayTeamScore === 3 && r.game.homeTeamScore === 3, JSON.stringify(r && r.game)];
});
done();
