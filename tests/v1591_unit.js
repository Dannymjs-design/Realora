// 1.59.1 — a player's quiet start (the 1.59 report's ask, men's college basketball: "how often a guard with 0 points on a high usage rate at
// this point of the game ends over his line"): HOT & COLD STARTS' cold 1st halves (each side, the league, tonight at the break and before
// it), football's QUIET STARTS BY PLAYER (pq: receiving, rushing or passing yards by quarter), soccer's and hockey's QUIET STARTS BY PLAYER
// (ps — each player's shots by half / shots on goal by period, recorded in the play-by-play summary from 1.59.1 on), the FIX_BUILT rows
// and READING_SYSTEM's lines. Every number is worked out by hand from made-up data. Plain Node, the real script through tests/_script.js.
const { load, check, done } = require('./_script');
const sv = o => Object.entries(o).map(([label, value]) => ({ label, value }));
const sec = (txt, name) => { const i = txt.indexOf('\n# ' + name); if (i < 0) return ''; const j = txt.indexOf('\n# ', i + 3); return txt.slice(i, j < 0 ? undefined : j); };
const clean = txt => !/NaN|Infinity|undefined|\[object/.test(txt);
const has = (txt, s) => txt.includes(s);

const S = load(['FIX_BUILT', 'FIX_BUILT_V', 'fixCover', 'diag', 'pname'], {});
const A = 11, H = 22, T = { [A]: { id: A, key: 'ATA', name: 'Atalanta' }, [H]: { id: H, key: 'LEC', name: 'Lecce' } }, tk = t => (t === A ? 'ATA' : t === H ? 'LEC' : 'T' + t);
const NOW = new Date('2026-12-02T23:30:00Z');
const mkD = (sport, o = {}) => {
  const game = { id: 1, sport, season: 2027, status: o.live ? 'inprogress' : 'scheduled', dateTime: NOW.toISOString(), awayTeamId: A, homeTeamId: H, awayTeam: T[A], homeTeam: T[H], period: o.period ?? 0, periodName: '',
    timeRemainingMinutes: o.trm ?? null, timeRemainingSeconds: 0, awayTeamScore: o.score?.[0] ?? 0, homeTeamScore: o.score?.[1] ?? 0 };
  return { game, live: !!o.live, stats: o.stats || null, teamIds: [A, H], deep: {}, key: [], feeds: [], players: { players: o.players || [] }, extra: { pastTalk: {}, pbp: o.pbp || {}, ...(o.pbpNow ? { pbpNow: o.pbpNow } : {}) },
    teamData: [{ team: T[A] }, { games: [] }, T[A], { team: T[H] }, { games: [] }, T[H]], teamFeeds: [{ games: [] }, { games: [] }], flow: { sched: {}, perTeam: {}, sums: {} }, posts: { posts: [] }, postComments: [] };
};
const asked = d => { const L = []; S.askedReadings(d, L, { tk, sport: d.game.sport, solo: false, game: d.game, pools: {} }); return L.join('\n'); };
const crashed = () => Object.values(S.diag.items || {}).filter(it => /crashed/i.test(it.kind)).map(it => it.detail);
const pl = (id, nm) => ({ id, firstName: 'P', lastName: nm });
const hp = (tid, pid, nm, o) => ({ teamId: tid, playerId: pid, player: { id: pid, firstName: 'P', lastName: nm }, position: 'G', started: 1, statValues: sv(o) });

(async () => {
  // ================================================================================================ basketball: HOT & COLD STARTS' cold halves
  // ATA (away tonight) 6 games read play by play (each half 40 points on 16/30, 4/10 from three, both sides). P Cold's halves
  // [1st-half points, shots, 2nd-half points]: 10/8/8 four times, then 1/9/18 and 1/3/6 — usual 1st half 7.0 on 7.3 shots; cold: 2 points
  // or fewer (under 30% of 7.0 is 2.1) — the two 1-point halves; one on 9 shots (his usual or more: 0.8 × 7.3 = 5.9), one on 3. P Steady
  // 6 every 1st half (usual 6.0 — no cold half). The league adds 30 games of teams 50/51: five players, 1st halves 10 on 4/8 twenty-four
  // times and 0 six times — 0 on 8 shots and a 10-point 2nd half three times, 0 on 2 shots and 4 points three times.
  const Sx = () => ({ pts: [20, 20, 20, 20], fgm: [8, 8, 8, 8], fga: [15, 15, 15, 15], tpm: [2, 2, 2, 2], tpa: [5, 5, 5, 5] });
  const pbpB = {}, COLD = [[10, 8, 8], [10, 8, 8], [10, 8, 8], [10, 8, 8], [1, 9, 18], [1, 3, 6]];
  COLD.forEach(([h1, sh, h2], i) => { pbpB[301 + i] = { a: A, h: 900 + i, ended: true, S: { a: Sx(), h: Sx() }, ph: { 101: ['a', h1, h1 === 10 ? 4 : 0, sh, h2, 3, 8], 102: ['a', 6, 3, 6, 6, 3, 6] } }; });
  for (let i = 0; i < 30; i++) { const ph = {}; for (let k = 0; k < 5; k++) ph[2000 + k] = i % 5 ? ['a', 10, 4, 8, 10, 4, 8] : i % 10 === 0 ? ['a', 0, 0, 8, 10, 4, 8] : ['a', 0, 0, 2, 4, 2, 4]; pbpB[700 + i] = { a: 50, h: 51, ended: true, S: { a: Sx(), h: Sx() }, ph }; }
  const plB = [pl(101, 'Cold'), pl(102, 'Steady')];
  // the league (32 cases: 30 + P Cold's 2): 2nd half 234 / 32 = 7.3 against 316 / 32 = 9.9, the game 236 / 32 = 7.4 against 636 / 32 = 19.9,
  // 1 of 32 reached · kept shooting (16: fifteen on 8, P Cold's 9): 10.5 against 9.9, 10.6 against 19.9, 1 of 16 · fewer (16): 4.1, 4.2, 0 of 16

  // live at the break (24 minutes played): tonight's play by play — P Cold 1 on 0/4 in the 1st half; P Steady played (box) and took no shot
  const boxB = { playerBoxScores: [hp(A, 101, 'Cold', { min: 14, pts: 1, fg: '0/4' }), hp(A, 102, 'Steady', { min: 12, pts: 0, fg: '0/0' })] };
  // before the break (12 minutes played): P Cold 1 on 0/4 — about 7.0 × 12 / 24 = 3.5 by now, cold under max(1, 1.05); P Steady 2 (due 3.0: 0.9 → max 1) is not
  const boxB2 = { playerBoxScores: [hp(A, 101, 'Cold', { min: 9, pts: 1, fg: '0/4' }), hp(A, 102, 'Steady', { min: 9, pts: 2, fg: '1/2' })] };
  // late in the game (40 minutes): no cold line

  // ==================================================================================================== football: QUIET STARTS BY PLAYER
  // ATA 6 games: P Wr's quarters [catches, receiving yards] (2, 20) every quarter four times — 1st half 40, 2nd half 40 — and twice a quiet
  // 1st half: (1, 5) then nothing, his 2nd half 60 (30 + 30) and 10. Usual 1st half 170 / 6 = 28.3 (quiet: under 35% of it, 9.9). The
  // league adds 10 games of team 50 with four receivers: a 40-yard 1st half on 4 catches seven times, 0 three times (on 4 catches once, then
  // a 40-yard 2nd half; on 0 twice, 10 yards).
  const Q = (c, y) => [c, y, 0, 0, 0, 0];
  const pbpF = {};
  const wr = [[40, 40], [40, 40], [40, 40], [40, 40], [5, 60], [5, 10]];
  wr.forEach(([h1, h2], i) => { const q = h1 === 40 ? [Q(2, 20), Q(2, 20), Q(2, h2 / 2), Q(2, h2 / 2)] : [Q(1, 5), Q(0, 0), Q(1, h2 / 2), Q(1, h2 / 2)]; pbpF[501 + i] = { a: A, h: 900 + i, ended: true, pq: { 201: ['a', q] } }; });
  for (let i = 0; i < 10; i++) { const pq = {}; for (let k = 0; k < 4; k++) pq[3000 + k] = ['a', i < 7 ? [Q(2, 20), Q(2, 20), Q(2, 20), Q(2, 20)] : i === 7 ? [Q(2, 0), Q(2, 0), Q(2, 20), Q(2, 20)] : [Q(0, 0), Q(0, 0), Q(1, 5), Q(1, 5)]]; pbpF[800 + i] = { a: 50, h: 51, ended: true, pq }; }
  const plF = [pl(201, 'Wr')];
  // the league (14: twelve + P Wr's 2): 2nd half 310 / 14 = 22.1 against 40.0, game 320 / 14 = 22.9 against 80.0, 0 of 14 · catches as
  // usual (4: 4 catches against his 3.2 usual): 40.0 / 40.0 · fewer (10): 150 / 10 = 15.0, 160 / 10 = 16.0
  // live at the break (period 3, 15:00 left: 30 minutes): tonight P Wr 1 catch for 3 yards in the 1st half

  // ====================================================================================================== soccer: QUIET STARTS BY PLAYER
  // ATA 5 matches: P Nine's halves [shots, on target]: (2, 1) / (2, 1) three times, then no shot before the break twice — after it 3 (1 on
  // target) and 1 (none). Usual 1st half 6 / 5 = 1.20 (0.8+). The league adds 10 matches of team 50, six players: (2, 1) / (2, 1) seven
  // times, (0, 0) / (1, 1) three times.
  const pbpS = {};
  [[2, 1, 2, 1], [2, 1, 2, 1], [2, 1, 2, 1], [0, 0, 3, 1], [0, 0, 1, 0]].forEach((e, i) => { pbpS[601 + i] = { a: A, h: 900 + i, ended: true, ps: { 301: ['a', ...e] } }; });
  for (let i = 0; i < 10; i++) { const ps = {}; for (let k = 0; k < 6; k++) ps[4000 + k] = ['a', ...(i < 7 ? [2, 1, 2, 1] : [0, 0, 1, 1])]; pbpS[850 + i] = { a: 50, h: 51, ended: true, ps }; }
  const plS = [pl(301, 'Nine')];
  // the league (20: eighteen + P Nine's 2): 2nd half 22 / 20 = 1.1 against 2.0, the game 1.1 against 4.0, 0 of 20, on target in 18 + 1 = 19
  // live at 50' (0-0, the summary's score agrees): P Nine none in the 1st half; tonight's summary lists only a teammate
  // the summary behind the score (a goal Real's plays haven't caught up with): no TONIGHT line
  // too few matches with each player's shots (3): nothing
  const fewS = {}; for (const k of ['601', '602', '603']) fewS[k] = pbpS[k];

  // ======================================================================================================== hockey: QUIET STARTS BY PLAYER
  // ATA 6 games: P Sniper's shots on goal by period (2, 1, 1) four times, (0, 0, 2) and (0, 0, 0). First two periods: usual 12 / 6 = 2.00.
  const pbpH = {};
  [[2, 1, 1], [2, 1, 1], [2, 1, 1], [2, 1, 1], [0, 0, 2], [0, 0, 0]].forEach((e, i) => { pbpH[651 + i] = { a: A, h: 900 + i, ended: true, ps: { 401: ['a', ...e] } }; });
  const plH = [pl(401, 'Sniper')];
  // live in the 3rd (period 3, 15:00 left: 45'), 1-1: P Sniper with no row in tonight's summary but on the ice tonight → quiet
  const boxH = { playerBoxScores: [hp(A, 401, 'Sniper', { toi: '14:00', sog: 0 })] };

  // ================================================================================== pbpSummary records `ps` (soccer halves, hockey periods)
  const gS = { id: 9, awayTeamId: A, homeTeamId: H, status: 'final', isClosed: true, period: 2, awayTeamScore: 1, homeTeamScore: 0 };
  const playsS = [
    { type: 'Goal', period: 1, timeRemainingMinutes: 20, teamId: A, primaryPlayerId: 301, label: "20' Goal" },
    { type: 'ShotOffTarget', period: 1, timeRemainingMinutes: 30, teamId: A, primaryPlayerId: 301, label: "30' Shot off target" },
    { type: 'ShotOnGoal', period: 2, timeRemainingMinutes: 60, teamId: A, primaryPlayerId: 301, label: "60' Shot saved" },
    { type: 'ShotOnGoal', period: 2, timeRemainingMinutes: 70, teamId: H, primaryPlayerId: 501, label: "70' Shot blocked" },
  ];
  const gH = { id: 8, awayTeamId: A, homeTeamId: H, status: 'final', isClosed: true, period: 3, awayTeamScore: 1, homeTeamScore: 0 };
  const playsH = [
    { type: 'ShotOnGoal', period: 1, timeRemainingMinutes: 10, teamId: A, primaryPlayerId: 401, label: 'Shot on goal' },
    { type: 'Goal', period: 3, timeRemainingMinutes: 5, teamId: A, primaryPlayerId: 401, label: 'Goal' },
    { type: 'ShotOnGoal', period: 4, timeRemainingMinutes: 3, teamId: A, primaryPlayerId: 401, label: 'Shot on goal' },
  ];
  // (no ps in other sports' summaries)

  // =================================================================================================== the asks filed, READING_SYSTEM
  // (an alias moves whatever the record's mark; a section's own name only past the mark: 10 is 1.59.1's, so a 1.59.0 record (9) moves
  // "QUIET STARTS BY PLAYER" and a 1.59.1 one doesn't)
  const fc = (name, sp, from) => S.fixCover(name, sp, from);
  check('FIX_BUILT: COLD HALF RECOVERY / SCORELESS 1ST HALF / COLD SCORER (basketball) → HOT & COLD STARTS, at any mark; FIX_BUILT_V 10 or later',
    ['nba', 'ncaam', 'ncaaw', 'wnba'].every(sp => fc('COLD HALF RECOVERY', sp, 10) === 'HOT & COLD STARTS' && fc('SCORELESS 1ST HALF', sp, 10) === 'HOT & COLD STARTS' && fc('COLD SCORER', sp, 10) === 'HOT & COLD STARTS') && S.FIX_BUILT_V >= 10, // (1.67.0 (f) raised it to 11: FACEOFF PACE — 1.59.1's rows stay at 10
    [fc('COLD HALF RECOVERY', 'ncaam', 10), S.FIX_BUILT_V].join(' '));
  check('FIX_BUILT: SHOT SHARE TONIGHT (the ask\'s own name, a take-deeper) stays with its section and is not moved by a 1.59 record',
    fc('SHOT SHARE TONIGHT', 'ncaam', 9) === null && fc('SHOT SHARE TONIGHT', 'ncaam', 2) === 'SHOT SHARE TONIGHT', String(fc('SHOT SHARE TONIGHT', 'ncaam', 9)));
  check('FIX_BUILT: QUIET STARTS BY PLAYER (football, soccer, hockey) — moved from a 1.59.0 record (9), not from a 1.59.1 one (10)',
    ['nfl', 'ncaaf', 'soccer', 'nhl'].every(sp => fc('QUIET STARTS BY PLAYER', sp, 9) === 'QUIET STARTS BY PLAYER' && fc('QUIET STARTS BY PLAYER', sp, 10) === null), JSON.stringify(['nfl', 'soccer', 'nhl'].map(sp => [fc('QUIET STARTS BY PLAYER', sp, 9), fc('QUIET STARTS BY PLAYER', sp, 10)])));
  check('FIX_BUILT: the aliases (SLOW START RECEIVERS, SHOTLESS 1ST HALF, QUIET SHOOTERS) in their own sport only',
    fc('SLOW START RECEIVERS', 'nfl', 10) === 'QUIET STARTS BY PLAYER' && fc('SHOTLESS 1ST HALF', 'soccer', 10) === 'QUIET STARTS BY PLAYER' && fc('QUIET SHOOTERS', 'nhl', 10) === 'QUIET STARTS BY PLAYER'
    && fc('SLOW START RECEIVERS', 'soccer', 10) !== 'QUIET STARTS BY PLAYER' && fc('QUIET SHOOTERS', 'nba', 10) !== 'QUIET STARTS BY PLAYER', '');
  const RS = S.READING_SYSTEM;

  check('no section crashed', !crashed().length, crashed().join(' | '));
  done();
})();
