// 1.59.1 — the review's findings, each a check that fails on the build before the fix (0adfaade): a summary has a player's row only when he
// shot, scored or touched the ball, so his quiet games went missing (his usual ran high, "a shot in the 3rd in N" was N of N) — a game where
// he is on the play log (`pl`) counts as a zero row now (`qHist`); soccer's and hockey's section read unfinished summaries; the live lines
// counted a substitute who came on after the break, a bench player with 2 minutes, a player who first came on in the 3rd quarter, and
// opened in the 1st half's stoppage time. Plain Node, the real script through tests/_script.js (V1591R_FILE: another copy of the script).
const path = require('path');
const { load, check, done } = require('./_script');
const sv = o => Object.entries(o).map(([label, value]) => ({ label, value }));
const sec = (txt, name) => { const i = txt.indexOf('\n# ' + name); if (i < 0) return ''; const j = txt.indexOf('\n# ', i + 3); return txt.slice(i, j < 0 ? undefined : j); };
const FILE = process.env.V1591R_FILE || path.join(__dirname, '..', 'real-predictor.user.js');
const S = load(['askedReadings', 'pname', 'diag'], {}, { file: FILE });
const A = 11, H = 22, T = { [A]: { id: A, key: 'ATA', name: 'Atalanta' }, [H]: { id: H, key: 'LEC', name: 'Lecce' } }, tk = t => (t === A ? 'ATA' : t === H ? 'LEC' : 'T' + t);
const NOW = new Date('2026-12-02T23:30:00Z');
const mkD = (sport, o = {}) => {
  const game = { id: 1, sport, season: 2027, status: o.live ? 'inprogress' : 'scheduled', dateTime: NOW.toISOString(), awayTeamId: A, homeTeamId: H, awayTeam: T[A], homeTeam: T[H], period: o.period ?? 0, periodName: '',
    timeRemainingMinutes: o.trm ?? null, timeRemainingSeconds: 0, awayTeamScore: o.score?.[0] ?? 0, homeTeamScore: o.score?.[1] ?? 0 };
  return { game, live: !!o.live, stats: o.stats || null, teamIds: [A, H], deep: {}, key: [], feeds: [], players: { players: o.players || [] }, extra: { pastTalk: {}, pbp: o.pbp || {}, ...(o.pbpNow ? { pbpNow: o.pbpNow } : {}) },
    teamData: [{ team: T[A] }, { games: [] }, T[A], { team: T[H] }, { games: [] }, T[H]], teamFeeds: [{ games: [] }, { games: [] }], flow: { sched: {}, perTeam: {}, sums: {} }, posts: { posts: [] }, postComments: [] };
};
const asked = d => { const L = []; S.askedReadings(d, L, { tk, sport: d.game.sport, solo: false, game: d.game, pools: {} }); return L.join('\n'); };
const pl = (id, nm) => ({ id, firstName: 'P', lastName: nm });
const hp = (tid, pid, nm, o) => ({ teamId: tid, playerId: pid, player: { id: pid, firstName: 'P', lastName: nm }, position: 'G', started: 1, statValues: sv(o) });
const onLog = (...ids) => Object.fromEntries(ids.map(id => [id, { Hit: [1, 0] }])); // the play log: every play's primary player

(async () => {
  // (1) hockey: P Sniper (2, 1, 1) four times, (0, 0, 1) once, and two games with no shot on goal — on the play log (a hit) but with no row
  // of shots. All 7: usual first two periods 12 / 7 = 1.71, quiet 3 of 7, his 3rd then (1 + 0 + 0) / 3 = 0.3, a shot in the 3rd in 1 of 3.
  // (Before: 1 of 5, usual 2.40, "a shot on goal in the 3rd in 1" — every quiet start on file had one.)
  const pbpH = {};
  [[2, 1, 1], [2, 1, 1], [2, 1, 1], [2, 1, 1], [0, 0, 1], null, null].forEach((e, i) => { pbpH[651 + i] = { a: A, h: 900 + i, ended: true, ps: { ...(e ? { 401: ['a', ...e] } : {}), 402: ['a', 1, 0, 0] }, pl: onLog(401, 402) }; });
  const hk = sec(asked(mkD('nhl', { pbp: pbpH, players: [pl(401, 'Sniper')] })), 'QUIET STARTS BY PLAYER');
  check('hockey: a game on the play log with no shot is a zero row — P Sniper 3 of 7 (usual 1.71), his 3rd 0.3, a shot in the 3rd in 1',
    hk.includes('P Sniper 3 of 7 (usual first two periods 1.71) — the 3rd period then 0.3 shots on goal against 1.0 in the other games, the whole game 0.3 against 4.0 — still reached his usual game in 0 of 3, a shot on goal in the 3rd in 1'), hk.slice(0, 900));

  // (2) soccer: P Nine (2, 1) / (2, 1) three times and two matches on the play log with no shot: 2 of 5, usual 1.20 (before: 3 rows — none)
  const pbpS = {};
  [[2, 1, 2, 1], [2, 1, 2, 1], [2, 1, 2, 1], null, null].forEach((e, i) => { pbpS[601 + i] = { a: A, h: 900 + i, ended: true, ps: { ...(e ? { 301: ['a', ...e] } : {}), 302: ['a', 1, 0, 0, 0] }, pl: onLog(301, 302) }; });
  const so = sec(asked(mkD('soccer', { pbp: pbpS, players: [pl(301, 'Nine')] })), 'QUIET STARTS BY PLAYER');
  check('soccer: matches on the play log with no shot count — P Nine 2 of 5 (usual 1.20), nothing after the break',
    so.includes('P Nine 2 of 5 (usual 1st half 1.20) — the 2nd half then 0.0 shots against 2.0 in the other games, the whole game 0.0 against 4.0 — still reached his usual game in 0 of 2, a shot on target after the break in 0'), so.slice(0, 900));
  // …and a match Real had not finished is no game of his: four full matches and an unfinished one with no shot yet → no quiet start
  const pbpU = {};
  [[2, 1, 2, 1], [2, 1, 2, 1], [2, 1, 2, 1], [2, 1, 2, 1]].forEach((e, i) => { pbpU[611 + i] = { a: A, h: 900 + i, ended: true, ps: { 301: ['a', ...e] }, pl: onLog(301) }; });
  pbpU[620] = { a: A, h: 990, ended: false, ps: { 301: ['a', 0, 0, 0, 0] }, pl: onLog(301) };
  check('soccer: an unfinished summary is left out (no "P Nine 1 of 5")', !/P Nine \d+ of/.test(asked(mkD('soccer', { pbp: pbpU, players: [pl(301, 'Nine')] }))));

  // (3) football: P Wr (2, 20) every quarter four times and two games on the play log with no catch: 2 of 6, usual 1st half 160 / 6 = 26.7
  const Q = (c, y) => [c, y, 0, 0, 0, 0], pbpF = {};
  for (let i = 0; i < 6; i++) pbpF[501 + i] = { a: A, h: 900 + i, ended: true, pq: { ...(i < 4 ? { 201: ['a', [Q(2, 20), Q(2, 20), Q(2, 20), Q(2, 20)]] } : {}), 202: ['a', [[0, 0, 1, 3, 0, 0], [0, 0, 1, 3, 0, 0], [0, 0, 1, 3, 0, 0], [0, 0, 1, 3, 0, 0]]] }, pl: onLog(201, 202) };
  const fb = sec(asked(mkD('nfl', { pbp: pbpF, players: [pl(201, 'Wr')] })), 'QUIET STARTS BY PLAYER');
  check('football: games on the play log with no catch count — P Wr 2 of 6 (usual 1st half 26.7; 0 on 0 catches twice)',
    fb.includes('P Wr — receiving yards 2 of 6 (usual 1st half 26.7; then 0 on 0 catches, 0 on 0 catches) — the 2nd half then 0.0 receiving yards against 40.0 in the other games, the whole game 0.0 against 80.0 — still reached his usual game in 0 of 2'), fb.slice(0, 900));

  // (4) basketball: P Cold 10 / 8 shots / 8 four times and two games on the play log with no shot: 2 of 6, usual 6.7 on 5.3 shots
  const Sx = () => ({ pts: [20, 20, 20, 20], fgm: [8, 8, 8, 8], fga: [15, 15, 15, 15], tpm: [2, 2, 2, 2], tpa: [5, 5, 5, 5] }), pbpB = {};
  for (let i = 0; i < 6; i++) pbpB[301 + i] = { a: A, h: 900 + i, ended: true, S: { a: Sx(), h: Sx() }, ph: { ...(i < 4 ? { 101: ['a', 10, 4, 8, 8, 3, 8] } : {}), 102: ['a', 6, 3, 6, 6, 3, 6] }, pl: onLog(101, 102) };
  const plB = [pl(101, 'Cold'), pl(102, 'Steady')];
  const bb = sec(asked(mkD('nba', { pbp: pbpB, players: plB })), 'HOT & COLD STARTS');
  check('basketball: games on the play log with no shot count — P Cold 2 of 6 (usual 6.7 on 5.3 shots)',
    bb.includes('P Cold 2 of 6 (usual 1st half 6.7 on 5.3 shots; 0 of them on his usual shots or more — 0 on 0, 0 on 0) — the 2nd half then 0.0 points against 8.0 in the other games, the whole game 0.0 against 18.0 — still reached his usual game in 0 of 2'), bb.slice(0, 1200));

  // (5) live: tonight's lines count only a player who was on for the early part
  // soccer at 65' (0-0): P Nine came on at 55' (10 minutes) and has a shot since — not quiet "in the 1st half"; on all match (63') he is
  const pbpL = {}; [[2, 1, 2, 1], [2, 1, 2, 1], [2, 1, 2, 1], [0, 0, 1, 0], [0, 0, 1, 0]].forEach((e, i) => { pbpL[631 + i] = { a: A, h: 900 + i, ended: true, ps: { 301: ['a', ...e] }, pl: onLog(301) }; });
  const soL = (min, period, trm) => sec(asked(mkD('soccer', { live: true, period, trm, score: [0, 0], pbp: pbpL, players: [pl(301, 'Nine')], stats: { playerBoxScores: [hp(A, 301, 'Nine', { min })] }, pbpNow: { a: A, h: H, rf: [0, 0], ps: { 301: ['a', 0, 0, 1, 0] } } })), 'QUIET STARTS BY PLAYER');
  const sub = soL(10, 2, 65), full = soL(63, 2, 65);
  check('soccer live: a substitute who came on after the break is not a quiet starter; a player on all match is', !/TONIGHT/.test(sub) && /TONIGHT quiet so far .*P Nine/.test(full), sub.slice(-300) + ' || ' + full.slice(-300));
  // …and in the 1st half's stoppage time (period 1, 47') the half isn't over: no line
  check('soccer live: no line in the 1st half\'s stoppage time (47\', period 1)', !/TONIGHT/.test(soL(47, 1, 47)));
  // basketball before the break (12'): P Steady (usual 6.0) on for 2 minutes, 0 points — not "cold"; P Cold on for 9, 1 point — cold
  const boxE = { playerBoxScores: [hp(A, 101, 'Cold', { min: 9, pts: 1, fg: '0/4' }), hp(A, 102, 'Steady', { min: 2, pts: 0, fg: '0/0' })] };
  const e12 = sec(asked(mkD('nba', { live: true, period: 1, trm: 0, pbp: pbpB, players: plB, stats: boxE })), 'HOT & COLD STARTS');
  check('basketball before the break: a bench player with 2 of 12 minutes is not cold; a starter with 9 is', /TONIGHT cold so far: P Cold \(ATA\)/.test(e12) && !/P Steady \(ATA\) 0 on/.test(e12), e12.slice(-400));
  // basketball at 30' (6 minutes into the 3rd): P Steady not in tonight's play by play and P Cold's only tries in the 3rd — neither
  // "0 on 0/0 in the 1st half" (their minutes now include the 3rd quarter's; no 1st-half try)
  const boxM = { playerBoxScores: [hp(A, 101, 'Cold', { min: 5, pts: 2, fg: '1/3' }), hp(A, 102, 'Steady', { min: 6, pts: 0, fg: '0/0' })] };
  const m30 = sec(asked(mkD('nba', { live: true, period: 3, trm: 6, pbp: pbpB, players: plB, stats: boxM, pbpNow: { a: A, h: H, ph: { 101: ['a', 0, 0, 0, 2, 1, 3] } } })), 'HOT & COLD STARTS');
  check('basketball in the 3rd: players with no 1st-half try are not listed as cold in the 1st half', !/0 on 0\/0 in the 1st half/.test(m30), m30.slice(-400));
  done();
})();
