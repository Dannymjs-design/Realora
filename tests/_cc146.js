// (1.46) A made-up NBA game, live, shaped like what collect() gathers: twelve finished games a side read in full (boxes, timelines, the
// listed games — no odds field), four key players with their logs, tonight's box — for the prompt cache's tests (v146_unit.js): the
// briefing built from it, at three moments of the game.
const A = 11, H = 22, T = { [A]: { id: A, key: 'ATA', name: 'Atalanta' }, [H]: { id: H, key: 'LEC', name: 'Lecce' } }, tk = t => (t === A ? 'ATA' : t === H ? 'LEC' : 'T' + t);
const NOW = new Date(), days = n => new Date(+NOW - n * 864e5).toISOString();
const sv = o => Object.entries(o).map(([label, value]) => ({ label, value }));
const NAMES = ['One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight'], POS = ['G', 'G', 'F', 'F', 'C', 'G', 'F', 'C'];
const roster = t => NAMES.map((n, k) => ({ id: t * 100 + k, displayName: `${tk(t)} ${n}`, firstName: tk(t), lastName: n, position: POS[k], teamId: t }));
const R = { [A]: roster(A), [H]: roster(H) };
const row = (t, p, o) => ({ playerId: p.id, teamId: t, player: p, position: p.position, started: o.st ? 1 : 0, minutes: o.min, seconds: 0, value: o.min / 10, didNotPlay: false,
  statValues: sv({ min: o.min, pts: o.pts, reb: o.reb, oreb: 2, dreb: o.reb - 2, ast: o.ast, fg: `${Math.round(o.pts / 2.4)}/${Math.round(o.pts / 1.1)}`, '3fg': '2/6', fts: '3/4', pf: 2, st: 1, blk: 1, to: 2 }) });
const rows = (t, f = 1) => R[t].map((p, k) => row(t, p, { min: [34, 33, 30, 28, 26, 20, 15, 12][k] * f, pts: [24, 18, 14, 12, 10, 8, 6, 4][k] * f, reb: [5, 4, 7, 8, 11, 3, 4, 5][k] * f, ast: [7, 5, 3, 2, 1, 2, 1, 0][k] * f, st: k < 5 }));
const deep = {}, metas = [], perTeam = { [A]: [], [H]: [] }, sums = {};
let gid = 500;
for (const t of [A, H]) for (let k = 0; k < 12; k++) {
  const id = gid++, home = k % 2 === 0, opp = 900 + id, us = 100 + (k * 7) % 19, them = 95 + (k * 5) % 17;
  metas.push({ id, sport: 'nba', season: 2027, status: 'final', isClosed: true, dateTime: days(k * 2 + 1), homeTeamId: home ? t : opp, awayTeamId: home ? opp : t, homeTeamScore: home ? us : them, awayTeamScore: home ? them : us,
    homeTeam: home ? T[t] : { id: opp, key: 'O' + opp }, awayTeam: home ? { id: opp, key: 'O' + opp } : T[t] });
  const mine = { teamId: t, statValues: sv({ fg: '40/86', '3fg': '12/33', fts: '16/20', reb: 44, ast: 25, to: 13, st: 8, blk: 5, pf: 19 }) }, theirs = { teamId: opp, statValues: sv({ fg: '38/85', '3fg': '11/32', fts: '15/19', reb: 43, ast: 23, to: 14, st: 7, blk: 4, pf: 20 }) };
  deep[id] = { gameBoxScore: { teamBoxScores: home ? [theirs, mine] : [mine, theirs], periods: [] }, playerBoxScores: rows(t), metadata: {} };
  const cumMe = [[0, 0]]; for (let q = 0; q < 4; q++) cumMe.push([cumMe[q][0] + us / 4, cumMe[q][1] + them / 4]);
  const toAH = x => (home ? [x[1], x[0]] : [x[0], x[1]]);
  sums[id] = { a: home ? opp : t, h: home ? t : opp, t: days(k * 2 + 1), lab: ['1st', '2nd', '3rd', '4th'], cum: cumMe.map(toAH), fin: toAH(cumMe[4]), tl: Array.from({ length: 17 }, (_, j) => toAH([us * j / 16, them * j / 16])) };
  perTeam[t].push(String(id));
}
const of = t => metas.filter(m => m.homeTeamId === t || m.awayTeamId === t);
const logOf = p => ({ games: of(p.teamId).map(m => ({ ...m, playerStats: sv({ min: 30, pts: 18, reb: 5, ast: 4 }) })) });
const keyP = [R[A][0], R[A][1], R[H][0], R[H][1]];
/** the game live: period, minutes left in it, the score, and how much of a full box tonight's players have */
const mkLive = (per, mm, sc, f) => ({ game: { id: 1, sport: 'nba', season: 2027, status: 'inprogress', dateTime: new Date(+NOW - 50 * 60000).toISOString(), awayTeamId: A, homeTeamId: H, awayTeam: T[A], homeTeam: T[H], period: per, periodName: ['', '1st', '2nd', '3rd', '4th'][per], timeRemainingMinutes: mm, timeRemainingSeconds: 0, awayTeamScore: sc[0], homeTeamScore: sc[1] },
  live: true, stats: { playerBoxScores: [...rows(A, f), ...rows(H, f)], stats: { injuries: [] }, gameBoxScore: { teamBoxScores: [{ teamId: A, statValues: sv({ fg: '20/43', reb: 22 }) }, { teamId: H, statValues: sv({ fg: '19/42', reb: 21 }) }], periods: [] }, metadata: { details: [{ label: 'Arena' }] } },
  teamIds: [A, H], deep, key: keyP, feeds: keyP.map(logOf), players: { players: [...R[A], ...R[H]] }, extra: { pastTalk: {} },
  teamData: [{ team: T[A] }, { games: of(A) }, T[A], { team: T[H] }, { games: of(H) }, T[H]], teamFeeds: [{ games: of(A) }, { games: of(H) }], flow: { sched: {}, perTeam, sums }, posts: { posts: [] }, postComments: [], polls: [] });
module.exports = { mkLive };
