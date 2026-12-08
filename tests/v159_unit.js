// 1.59 — the readings the misses asked for in the report after 1.58.6 (v1.58.4) that nothing built yet: basketball's BLOWOUT BENCH,
// THREES & WHISTLES, OFFENSIVE REBOUND RATE, SHORT-HANDED FATIGUE, STAR USAGE VS DEFENSE and BLOWOUTS & DROUGHTS' scoring after first going
// 20+ up; hockey's PERIOD GOAL DISTRIBUTION and SHOTS ALLOWED & SHOOTERS; soccer's PASS SHARE BY ROLE & SHAPE, CORNER SHARE, SHORT REST &
// ROTATION, XG & COMEBACKS' 3x+ rows (who levelled, who won) and HALF-TIME CHANGES' tonight's-eleven line; football's TURNOVER-DRIVEN SHORT
// FIELDS, RB SHARE WHEN TRAILING and DEFENDERS & LINEMEN OUT; golf's SCORING SWINGS and FIELD SCORE SPREAD (golfSwings / golfSpread /
// golfPar); the asks filed under them (FIX_BUILT_V 9), and the take-deeper asks under a section's own name left as they are. Each section's
// numbers are worked out by hand from made-up data shaped like Real's (the listed games carry odds fields in a Proxy that records any read).
// Plain Node, the real script through tests/_script.js.
const { load, check, done } = require('./_script');
const sv = o => Object.entries(o).map(([label, value]) => ({ label, value }));
const sec = (txt, name) => { const i = txt.indexOf('\n# ' + name); if (i < 0) return ''; const j = txt.indexOf('\n# ', i + 3); return txt.slice(i, j < 0 ? undefined : j); };
const clean = txt => !/NaN|Infinity|undefined|\[object/.test(txt);
const esc = x => String(x).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const has = (txt, s) => txt.includes(s);
const ODDS = /spread|overunder|moneyline|odds|line$|price/i, oddsRead = new Set();
const watch = o => new Proxy(o, { get(t, k) { if (typeof k === 'string' && ODDS.test(k)) oddsRead.add(k); return t[k]; } });

const S = load(['askedReadings', 'stateReadings', 'READING_SYSTEM', 'FIX_BUILT', 'FIX_BUILT_V', 'fixCover', 'readingKey', 'diag', 'golfSwings', 'golfSpread', 'golfPar', 'pname'], {});
const A = 11, H = 22, T = { [A]: { id: A, key: 'ATA', name: 'Atalanta' }, [H]: { id: H, key: 'LEC', name: 'Lecce' } }, tk = t => (t === A ? 'ATA' : t === H ? 'LEC' : 'T' + t);
const NOW = new Date('2026-12-02T23:30:00Z'), days = n => new Date(+NOW - n * 864e5).toISOString();
const metaRow = (id, t, home, us, them, ago, sport, opp = 900 + id) => watch({ id, sport, season: 2027, status: 'final', isClosed: true, dateTime: days(ago), homeTeamId: home ? t : opp, awayTeamId: home ? opp : t,
  homeTeamScore: home ? us : them, awayTeamScore: home ? them : us, homeTeam: home ? T[t] : { id: opp, key: 'O' + opp }, awayTeam: home ? { id: opp, key: 'O' + opp } : T[t], pointSpread: -6.5, overUnder: 221.5, awayMoneyline: 150, homeMoneyline: -170 });
const mkD = (sport, o = {}) => { const metas = o.metas || [], of = t => metas.filter(m => m.homeTeamId === t || m.awayTeamId === t);
  const game = { id: 1, sport, season: 2027, status: o.live ? 'inprogress' : 'scheduled', dateTime: NOW.toISOString(), awayTeamId: A, homeTeamId: H, awayTeam: T[A], homeTeam: T[H], period: o.period ?? 0, periodName: o.periodName ?? '',
    timeRemainingMinutes: o.trm ?? null, timeRemainingSeconds: o.trs ?? 0, awayTeamScore: o.score?.[0] ?? 0, homeTeamScore: o.score?.[1] ?? 0 };
  return { game, live: !!o.live, stats: o.stats || null, teamIds: [A, H], deep: o.deep || {}, key: o.key || [], feeds: o.feeds || [], players: { players: o.players || [] }, extra: { pastTalk: {}, ...(o.extra || {}) },
    teamData: [{ team: T[A] }, { games: of(A) }, T[A], { team: T[H] }, { games: of(H) }, T[H]], teamFeeds: [{ games: of(A) }, { games: of(H) }], flow: o.flow || { sched: {}, perTeam: {}, sums: {} }, posts: { posts: [] }, postComments: [] }; };
const asked = (d, pools = {}) => { const L = []; S.askedReadings(d, L, { tk, sport: d.game.sport, solo: false, game: d.game, pools }); return L.join('\n'); };
const states = (d, pools = {}) => { const L = []; S.stateReadings(d, L, { tk, sport: d.game.sport, solo: false, game: d.game, pools }); return L.join('\n'); };
const crashed = () => Object.values(S.diag.items || {}).filter(it => /crashed/i.test(it.kind)).map(it => it.detail);
// a basketball timeline in flowSummary's shape from each side's points in the 16 steps of regulation, and quarters → 16 steps (as v150_hoops_unit.js)
const tlOf = (id, tid, home, mine, theirs, ago, o = {}) => { const cm = [[0, 0]]; for (let k = 0; k < 16; k++) cm.push([cm[k][0] + mine[k], cm[k][1] + theirs[k]]);
  const tl = cm.map(x => (home ? [x[1], x[0]] : [x[0], x[1]])); return { a: home ? o.opp ?? 900 + id : tid, h: home ? tid : o.opp ?? 900 + id, t: days(ago), lab: ['1st', '2nd', '3rd', '4th'], cum: [0, 4, 8, 12, 16].map(k => tl[k]), fin: tl[16], tl, fv: 1 }; };
const q4 = parts => { const s = parts.flatMap(([f, a]) => [0, 1, 2, 3].map(() => [f / 4, a / 4])); return [s.map(x => x[0]), s.map(x => x[1])]; };
const hp = (tid, pid, nm, pos, st, o) => ({ teamId: tid, playerId: pid, player: { id: pid, firstName: 'P', lastName: nm }, position: pos, started: st, statValues: sv(o) });

(async () => {
  // ===================================================================== basketball: BLOWOUT BENCH, THREES & WHISTLES and OFFENSIVE REBOUND RATE
  // ATA (home) 8 games read in full: won by 25 and 28, lost by 25 (the blowouts), and five within 10. Five starters (marked), four off the
  // bench. Close: starters 34' and 15 points (6/12, 1/3 from three, 3 assists), the bench 10, 10, 5, 5 minutes and 6, 4, 2, 2 points (0/3
  // from three), 2 fouls each on both sides (9 + 8 players → 34). Blowouts: starters 26' and 12 (5/10), the bench 20, 20, 15, 15 minutes and
  // 10, 8, 5, 5 points (threes 2/4, 2/3, 1/2, 1/2), 3 fouls each (51). LEC: 8 games, team boxes only (no players — no bench rows).
  const RES = [[120, 95], [118, 90], [85, 110], [100, 95], [98, 100], [105, 100], [101, 99], [110, 104]];
  const deepB = {}, metasB = [];
  const benchRows = (g, blow) => {
    const rows = [];
    for (let k = 1; k <= 5; k++) rows.push(hp(A, 100 + k, 'S' + k, ['G', 'G', 'F', 'F', 'C'][k - 1], 1, blow ? { min: 26, pts: 12, fg: '5/10', '3fg': '1/3', ast: 3, pf: 3 } : { min: 34, pts: 15, fg: '6/12', '3fg': '1/3', ast: 3, pf: 2 }));
    const B = blow ? [[20, 10, '4/8', '2/4'], [20, 8, '3/6', '2/3'], [15, 5, '2/4', '1/2'], [15, 5, '2/4', '1/2']] : [[10, 6, '3/6', '0/2'], [10, 4, '2/4', '0/1'], [5, 2, '1/2', '0/0'], [5, 2, '1/2', '0/0']];
    B.forEach(([min, pts, fg, t3], k) => rows.push(hp(A, 110 + k, 'B' + (k + 1), 'F', 0, { min, pts, fg, '3fg': t3, ast: 1, pf: blow ? 3 : 2 })));
    for (let k = 0; k < 8; k++) rows.push(hp(900 + g, 5000 + 10 * g + k, 'o' + k, 'F', k < 5 ? 1 : 0, { min: k < 5 ? 34 : 17, pts: 12, fg: '5/10', pf: blow ? 3 : 2 }));
    return rows;
  };
  RES.forEach(([us, them], i) => { const id = 301 + i, blow = Math.abs(us - them) >= 20;
    metasB.push(metaRow(id, A, true, us, them, i + 1, 'nba'));
    deepB[id] = { gameBoxScore: { teamBoxScores: [{ teamId: A, statValues: sv({ fg: '36/80', '3fg': '10/30', fts: '15/20', oreb: 10, dreb: 30 }) }, { teamId: 900 + id, statValues: sv({ fg: '35/80', '3fg': '10/30', fts: '15/20', oreb: 8, dreb: 32 }) }] }, playerBoxScores: benchRows(id, blow), metadata: {} }; });
  for (let i = 0; i < 6; i++) { const id = 401 + i; metasB.push(metaRow(id, H, false, 100, 100 + (i % 2 ? 3 : -3), i + 1, 'nba'));
    deepB[id] = { gameBoxScore: { teamBoxScores: [{ teamId: H, statValues: sv({ fg: '30/80', '3fg': '8/25', fts: '12/15', oreb: 12, dreb: 28 }) }, { teamId: 900 + id, statValues: sv({ fg: '34/80', '3fg': '8/25', fts: '12/15', oreb: 9, dreb: 31 }) }] }, playerBoxScores: [], metadata: {} }; }
  // LEC minute by minute (perTeam): two games 20 up after the 1st quarter ([35-15], then 25-25, 20-25, 20-25), six level all the way
  const sumsB = {}, perB = { [H]: [] };
  for (let i = 0; i < 8; i++) { const id = 601 + i, [m, t] = q4(i < 2 ? [[35, 15], [25, 25], [20, 25], [20, 25]] : [[25, 25], [25, 25], [25, 25], [25, 25]]); sumsB[id] = tlOf(id, H, true, m, t, i + 1); perB[H].push(String(id)); }
  oddsRead.clear();
  const preB = asked(mkD('nba', { deep: deepB, metas: metasB, flow: { sched: {}, perTeam: perB, sums: sumsB } }));
  {
    const bb = sec(preB, 'BLOWOUT BENCH, THREES & WHISTLES');
    // won by 20+ (2): starters 26', 9 players with 10+ minutes of 9, bench 28 in 70' (0.40 a minute), threes 6/11, assisted (15 + 4) × 2 /
    // (25 + 11) × 2 = 53%, fouls 27 + 24 = 51 · lost by 20+ (1): the same · within 10 (5): 34', 7 with 10+, bench 14 in 30' (0.47), 0/3,
    // 19 / 37 = 51%, fouls 34
    const W = "starters ~26' each, 9.0 players with 10+ min (9.0 used), bench 28.0 pts in 70' (0.40 a minute), bench threes 6.0/11.0, 53% of its baskets assisted, fouls (both sides) 51.0";
    check('BLOWOUT BENCH (ATA): won by 20+ (2) / lost by 20+ (1): starters ~26\', 9 with 10+ min, bench 28.0 pts in 70\' (0.40 a minute), threes 6.0/11.0, 53% assisted, fouls 51.0',
      has(bb, `ATA (last 8 read in full; the bench is everyone but the five who started): won by 20+ (2): ${W} · lost by 20+ (1): ${W} · within 10 (5): `), bb.slice(0, 700));
    check('…within 10 (5): starters ~34\', 7 with 10+, bench 14.0 pts in 30\' (0.47 a minute), threes 0.0/3.0, 51% assisted, fouls 34.0',
      has(bb, "within 10 (5): starters ~34' each, 7.0 players with 10+ min (9.0 used), bench 14.0 pts in 30' (0.47 a minute), bench threes 0.0/3.0, 51% of its baskets assisted, fouls (both sides) 34.0\n"), bb.slice(0, 900));
    // the players whose minutes move most: the bench's 10-minute swings first, then the starters' 8
    check('…who moves with the margin: P B1 (bench) 20\' and 10.0 pts in blowouts (3) against 10\' and 6.0 in close games (5), 4.0 threes tried — the bench first, then the starters',
      has(bb, "\n  P B1 (bench): 20' and 10.0 pts in blowouts (3) against 10' and 6.0 in close games (5), 4.0 threes tried in blowouts · P B2 (bench): 20' and 8.0 pts in blowouts (3) against 10' and 4.0 in close games (5), 3.0 threes tried in blowouts")
      && has(bb, "· P S1 (starter): 26' and 12.0 pts in blowouts (3) against 34' and 15.0 in close games (5) ·") && (bb.match(/\(starter\)/g) || []).length === 3, bb.split('\n').slice(2, 3).join('').slice(0, 900));
    check('…LEC (team boxes only) has no row; clean', !/\nLEC/.test(bb) && clean(bb), bb.slice(-300));

    const orr = sec(preB, 'OFFENSIVE REBOUND RATE');
    // ATA: 10 / (10 + 32) = 24% of its 44 misses, the other side 8 / (8 + 30) = 21% of 45 · LEC: 12 / (12 + 31) = 28% of 50, the other side 9 / (9 + 28) = 24% of 46
    check('OFFENSIVE REBOUND RATE (ATA): takes back 24% of its own missed shots (10.0 a game on 44.0), the other side 21% (8.0 on 45.0) · rebounds 40.0 (P25–P75 40–40)',
      has(orr, "ATA (last 8 read in full): takes 24% of the rebounds of its own misses (offensive rebounds 10.0 a game on 44.0 missed shots), the other side 21% of the rebounds of its misses (8.0 on 45.0) · its rebounds 40.0 a game (P25–P75 40–40; Real's team box, team rebounds in)"), orr);
    check('…LEC: 28% of its own (12.0 on 50.0), the other side 24% (9.0 on 46.0)', has(orr, 'LEC (last 6 read in full): takes 28% of the rebounds of its own misses (offensive rebounds 12.0 a game on 50.0 missed shots), the other side 24% of the rebounds of its misses (9.0 on 46.0)'), orr);
    const oA = 10 / 42, aA = 8 / 38, oH = 12 / 43, aH = 9 / 37, mA = (oA + aH) / 2, mH = (oH + aA) / 2, pcR = v => Math.round(Math.round(1000 * v) / 10); // (the script's pc of a share to the 1000th: 24.48% → 245 → 25%)
    const rA = mA * (44 + 46) / 2 + (1 - mH) * (50 + 45) / 2, rH = mH * (50 + 45) / 2 + (1 - mA) * (44 + 46) / 2;
    check(`…MATCHUP: ATA ≈ (24% + 24%) / 2 = ${pcR(mA)}%, LEC ≈ ${pcR(mH)}% — rebounds ATA ≈ ${rA.toFixed(1)}, LEC ≈ ${rH.toFixed(1)}`,
      has(orr, `MATCHUP — offensive rebound share: ATA ≈ (its 24% + what LEC gives up, 24%) / 2 = ${pcR(mA)}% · LEC ≈ ${pcR(mH)}% — each side's rebounds ≈ its offensive share of its own misses + the rest of the other side's (ATA ≈ ${rA.toFixed(1)}, LEC ≈ ${rH.toFixed(1)} before team rebounds`) && clean(orr), orr.split('\n').pop());

    const bd = sec(preB, 'BLOWOUTS & DROUGHTS');
    // LEC 20 up after the 1st quarter (step 4, 12') twice: 65 more in 36' = 1.81 a minute, the other side 75 = 2.08; over the same minutes of
    // its 8 games (2 × 1.81 + 6 × 2.08) / 8 = 2.01, the other side's 2.08
    check('BLOWOUTS & DROUGHTS (deepened): LEC after first going 20+ up (2, at ~12.0\'): 1.81 points a minute from there (usual 2.01), the other side 2.08 (usual 2.08)',
      has(bd, "after first going 20+ up (2, at ~12.0' on average): 1.81 points a minute from there (its usual over those minutes 2.01), the other side 2.08 (usual 2.08)") && /each side's points a minute after it first goes 20\+ up against its usual/.test(bd), bd);
    check('the games read in full: no odds field read, nothing crashed, clean', oddsRead.size === 0 && !crashed().length && clean(preB), [...oddsRead, ...crashed()]);
  }
  // ---- live: a 20-point margin with 18 minutes left — tonight's bench line
  {
    const live = [];
    for (let k = 1; k <= 5; k++) live.push(hp(A, 100 + k, 'S' + k, 'G', 1, { min: 24, pts: 12, fg: '5/10', '3fg': '1/2', pf: 1 }));
    [[10, '2/5'], [6, '1/2'], [0, '0/0'], [2, '0/1']].forEach(([pts, t3], k) => live.push(hp(A, 110 + k, 'B' + (k + 1), 'F', 0, { min: 8, pts, fg: '2/4', '3fg': t3, pf: 1 })));
    const txt = asked(mkD('nba', { deep: deepB, metas: metasB, live: true, period: 3, periodName: '3rd', trm: 6, score: [80, 60], stats: { gameBoxScore: { teamBoxScores: [], periods: [] }, playerBoxScores: live } }));
    const bb = sec(txt, 'BLOWOUT BENCH, THREES & WHISTLES');
    check('BLOWOUT BENCH live: TONIGHT (20-point margin, 30.0 of 48 min): ATA bench 18 pts, threes 3/8, fouls 9 (LEC has no box: no part)', has(bb, '\nTONIGHT (20-point margin, 30.0 of 48 min): ATA bench 18 pts, threes 3/8, fouls 9') && !/LEC bench/.test(bb), bb.split('\n').pop());
    const close = sec(asked(mkD('nba', { deep: deepB, metas: metasB, live: true, period: 3, periodName: '3rd', trm: 6, score: [70, 60], stats: { gameBoxScore: { teamBoxScores: [], periods: [] }, playerBoxScores: live } })), 'BLOWOUT BENCH, THREES & WHISTLES');
    check('…a 10-point game: no TONIGHT line', !!close && !/TONIGHT/.test(close));
  }

  // ===================================================================== SHORT-HANDED FATIGUE
  // ATA's top three scorers T1 (25), T2 (20), T3 (18): T1 and T2 out of g1–g2, all three on in g3–g8 (34 minutes). Minute by minute: g1
  // 25-25, 25-25, 20-32, 20-25 (a 2nd-half quarter lost by 12); g2 20-30, 20-25, 22-30, 25-25 (down 15 at the half, the 2nd half -8);
  // g3–g8 25-22 every quarter
  const deepS = {}, metasS = [], sumsS = {};
  for (let i = 0; i < 8; i++) {
    const id = 321 + i, rows = [], short = i < 2;
    if (!short) { rows.push(hp(A, 201, 'T1', 'G', 1, { min: 34, pts: 25, fg: '9/18' }), hp(A, 202, 'T2', 'F', 1, { min: 34, pts: 20, fg: '8/16' })); }
    rows.push(hp(A, 203, 'T3', 'F', 1, { min: 34, pts: 18, fg: '7/14' }));
    for (let k = 0; k < 6; k++) rows.push(hp(A, 210 + k, 'R' + k, 'G', k < 2 ? 1 : 0, { min: 22, pts: 6, fg: '3/7' }));
    const parts = i === 0 ? [[25, 25], [25, 25], [20, 32], [20, 25]] : i === 1 ? [[20, 30], [20, 25], [22, 30], [25, 25]] : [[25, 22], [25, 22], [25, 22], [25, 22]];
    const us = parts.reduce((s, p) => s + p[0], 0), them = parts.reduce((s, p) => s + p[1], 0), [m, t] = q4(parts);
    metasS.push(metaRow(id, A, true, us, them, i + 1, 'nba'));
    deepS[id] = { gameBoxScore: { teamBoxScores: [{ teamId: A, statValues: sv({ fg: '35/80' }) }, { teamId: 900 + id, statValues: sv({ fg: '35/80' }) }] }, playerBoxScores: rows, metadata: {} };
    sumsS[id] = tlOf(id, A, true, m, t, i + 1);
  }
  const OUT2 = [{ id: 201, teamId: A, firstName: 'P', lastName: 'T1', injuryStatus: 'Out' }, { id: 202, teamId: A, firstName: 'P', lastName: 'T2', injuryStatus: 'Doubtful' }];
  {
    const sf = sec(asked(mkD('nba', { deep: deepS, metas: metasS, players: OUT2, flow: { sched: {}, perTeam: {}, sums: sumsS } })), 'SHORT-HANDED FATIGUE');
    check('SHORT-HANDED FATIGUE (ATA): 2+ of them out (2): 1st half -7.5 (45.0-52.5), 2nd half -12.5 (43.5-56.0), a 2nd-half quarter lost by 10+ in 1/2, down 10+ at the half in 1: 0, the 2nd half -8.0',
      has(sf, 'ATA (top three scorers P T1, P T2, P T3; last 8 read in full): 2+ of them out (2): 1st half -7.5 (45.0-52.5), 2nd half -12.5 (43.5-56.0), a 2nd-half quarter lost by 10+ in 1/2, down 10+ at the half in 1: lost a 2nd-half quarter by 10+ in 0, the 2nd half -8.0 · '), sf);
    check('…all three on (6): +6.0 (50.0-44.0) both halves, lost a 2nd-half quarter by 10+ in 0/6 (never down 10+ at the half: no such part)',
      has(sf, '· all three on (6): 1st half +6.0 (50.0-44.0), 2nd half +6.0 (50.0-44.0), a 2nd-half quarter lost by 10+ in 0/6\n  TONIGHT listed out: P T1 (Out), P T2 (Doubtful)') && clean(sf), sf);
    const few = {}; for (const [id, sm] of Object.entries(sumsS)) if (+id > 322) few[id] = sm;
    const sf2 = sec(asked(mkD('nba', { deep: deepS, metas: metasS, players: OUT2, flow: { sched: {}, perTeam: {}, sums: few } })), 'SHORT-HANDED FATIGUE');
    check('…no short-handed game minute by minute and two of the three listed out tonight: the TONIGHT line alone, "too few to split by half"',
      has(sf2, 'ATA: TONIGHT P T1 (Out), P T2 (Doubtful) listed out — only 0 games minute by minute with 2+ of its top three scorers out, too few to split by half'), sf2);
    check('…none listed out and too few: no section', !sec(asked(mkD('nba', { deep: deepS, metas: metasS, flow: { sched: {}, perTeam: {}, sums: few } })), 'SHORT-HANDED FATIGUE'));
  }

  // ===================================================================== STAR USAGE VS DEFENSE
  // the defences on file (flowPool): 12 sides in 3 games each against sides seen once — O1…O4 allow 100, F1…F4 110, O5…O8 115 — and LEC 98
  // → 13 defences, the stingiest third's cut 100. ATA's star: 18 on 15 shots in 34' against O1…O4, 30 on 22 in 36' against O5…O8
  const deepU = {}, metasU = [], sumsU = {};
  const defs = [[1101, 100], [1102, 100], [1103, 100], [1104, 100], [1201, 110], [1202, 110], [1203, 110], [1204, 110], [1105, 115], [1106, 115], [1107, 115], [1108, 115], [H, 98]];
  let lid = 7000; for (const [t, al] of defs) for (let j = 0; j < 3; j++) { const id = lid++, [m, th] = q4([[25, al / 4], [25, al / 4], [25, al / 4], [25, al / 4]]); sumsU[id] = tlOf(id, t, true, m, th, 2 + j, { opp: 8000 + id }); }
  for (let i = 0; i < 8; i++) {
    const id = 341 + i, stingy = i < 4, oppId = stingy ? 1101 + i : 1105 + (i - 4);
    const rows = [hp(A, 301, 'Star', 'G', 1, stingy ? { min: 34, pts: 18, fg: '7/15' } : { min: 36, pts: 30, fg: '11/22' })];
    for (let k = 0; k < 4; k++) rows.push(hp(A, 310 + k, 'M' + k, 'F', 1, { min: 30, pts: 10, fg: '4/9' }));
    metasU.push(metaRow(id, A, true, 100, 98, i + 1, 'nba', oppId));
    deepU[id] = { gameBoxScore: { teamBoxScores: [{ teamId: A, statValues: sv({ fg: '35/80' }) }, { teamId: oppId, statValues: sv({ fg: '35/80' }) }] }, playerBoxScores: rows, metadata: {} };
  }
  {
    const LG = [{ id: 7501, teamId: H, firstName: 'L', lastName: 'Guard', position: 'G', injuryStatus: 'Out', seasonAverages: { minutes: 31 } }, { id: 7502, teamId: H, firstName: 'L', lastName: 'Deep', position: 'F', injuryStatus: 'Out', seasonAverages: { minutes: 8 } }];
    oddsRead.clear();
    const txt = asked(mkD('nba', { deep: deepU, metas: metasU, players: LG, flow: { sched: {}, perTeam: {}, sums: sumsU } })), su = sec(txt, 'STAR USAGE VS DEFENSE');
    check('STAR USAGE VS DEFENSE: P Star against the stingiest third (100.0 allowed or fewer, 4) 18.0 pts on 15.0 shots in 34\', 25+ in 0/4, 30+ in 0 · against the rest (4) 30.0 on 22.0 in 36\', 25+ in 4/4, 30+ in 4',
      has(su, "P Star (ATA's top scorer, last 8 read in full): against the stingiest third of the defences on file (100.0 points allowed or fewer, 4) 18.0 pts on 15.0 shots in 34', 25+ in 0/4, 30+ in 0 · against the rest (4) 30.0 pts on 22.0 shots in 36', 25+ in 4/4, 30+ in 4"), su);
    check('…TONIGHT LEC allows 98.0 a game (a stingy defence; 1 of 13 on file), listed out: L Guard (G, 31\' a game) — a bench player listed out is not named',
      has(su, " · TONIGHT LEC allows 98.0 a game (a stingy defence; 1 of 13 on file), listed out: L Guard (G, 31' a game)") && !/L Deep/.test(su) && clean(su), su.slice(-300));
    check('…no odds field read, nothing crashed', oddsRead.size === 0 && !crashed().length, [...oddsRead, ...crashed()]);
    const few = Object.fromEntries(Object.entries(sumsU).slice(0, 8 * 3));
    check('…under 9 defences on file: no section', !sec(asked(mkD('nba', { deep: deepU, metas: metasU, flow: { sched: {}, perTeam: {}, sums: few } })), 'STAR USAGE VS DEFENSE'));
  }

  // ===================================================================== hockey: PERIOD GOAL DISTRIBUTION
  {
    const evOf = goals => goals.map(([m, s]) => [null, s, Math.min(3, Math.floor(m / 20) + 1), 'G', (m % 20) / 20]);
    const fsum = (id, ago, goals, fin, ot, o = {}) => { const reg = [goals.filter(g => g[1] === 'a').length, goals.filter(g => g[1] === 'h').length];
      return { a: o.a ?? 900 + id, h: o.h ?? H, t: days(ago), lab: ot ? ['P1', 'P2', 'P3', 'OT'] : ['P1', 'P2', 'P3'], cum: ot ? [[0, 0], [0, 0], [0, 0], reg] : [], fin, ev: evOf(goals), ...(o.lg ? { tl: Array.from({ length: 17 }, () => [0, 0]), fv: 1 } : {}) }; };
    // LEC (home, 'h') in 8: for by period 1st 6, 2nd 2, 3rd 4 · against 2, 3, 4 · scoreless 3rd in g3, g5, g6 · 2+ in the 3rd g2, g7 · level
    // after the 2nd g1, g4, g5, g7 — their 3rd 1, 1, 0, 3; g5 to overtime
    const G8 = [[[5, 'h'], [25, 'a'], [45, 'h']], [[10, 'h'], [30, 'h'], [50, 'a'], [55, 'a']], [[15, 'a']], [[5, 'h'], [15, 'a'], [41, 'h']], [[22, 'h'], [35, 'a']], [[2, 'h'], [4, 'h'], [6, 'h']], [[50, 'h'], [52, 'a'], [58, 'h']], [[30, 'a'], [45, 'a']]];
    const FIN = [[1, 2], [2, 3], [1, 0], [1, 2], [1, 2], [0, 3], [1, 2], [2, 0]], OT = [false, true, false, false, true, false, false, false];
    const sums = {}, per = { [H]: [] };
    G8.forEach((g, i) => { sums[700 + i] = fsum(700 + i, i + 1, g, FIN[i], OT[i]); per[H].push(String(700 + i)); });
    // the league: 40 more (with a timeline: flowPool's) — 20 level 1-1 after the 2nd and no more (to overtime), 20 at 1-0 and 2 in the 3rd
    for (let k = 0; k < 40; k++) { const g = k < 20 ? [[10, 'a'], [30, 'h']] : [[10, 'a'], [45, 'h'], [50, 'h']]; sums[2000 + k] = fsum(2000 + k, 20 + k, g, [1, k < 20 ? 1 : 2], false, { a: 3000 + k, h: 3100 + k, lg: true }); }
    const flow = { sched: {}, perTeam: per, sums };
    const pg = sec(asked(mkD('nhl', { flow })), 'PERIOD GOAL DISTRIBUTION');
    check('PERIOD GOAL DISTRIBUTION (LEC): for / against by period 1st 0.75/0.25, 2nd 0.25/0.38, 3rd 0.50/0.50 · a scoreless 3rd in 38%, over 1.5 in 25% · level after the 2nd (4): 0 25%, 1 50%, 2+ 25%, to overtime 25%',
      has(pg, 'LEC (last 8 minute by minute): goals for / against by period — 1st 0.75/0.25, 2nd 0.25/0.38, 3rd 0.50/0.50 · a scoreless 3rd in 38%, the 3rd over 1.5 goals in 25% · level after the 2nd (4): 0 goals in the 3rd 25%, 1 50%, 2+ 25%, to overtime 25%'), pg);
    check('…the league (40): 1.00 / 0.50 / 1.00 a game, a scoreless 3rd in 50%, over 1.5 in 50% · level after the 2nd (20): 0 goals 100%, to overtime 100%',
      has(pg, 'All NHL games on file (40): goals a game by period 1.00 / 0.50 / 1.00 · a scoreless 3rd in 50%, over 1.5 in the 3rd 50% · level after the 2nd (20): 0 goals in the 3rd 100%, 1 0%, 2+ 0%, to overtime 100%') && !/\nATA/.test(pg) && clean(pg), pg);
    const lv = sec(asked(mkD('nhl', { flow, live: true, period: 3, periodName: '3rd', trm: 10, score: [2, 2] })), 'PERIOD GOAL DISTRIBUTION');
    check('…live in the 3rd, level: TONIGHT: 2-2 in the 3rd with ~10.0\' left — the "level after the 2nd" rows', has(lv, 'TONIGHT: 2-2 in the 3rd with ~10.0\' left — level: the "level after the 2nd" rows above'), lv.split('\n').pop());
    const few = { sched: {}, perTeam: { [H]: per[H].slice(0, 7) }, sums };
    check('…under 8 games minute by minute: no section (the league alone is never printed)', !sec(asked(mkD('nhl', { flow: few })), 'PERIOD GOAL DISTRIBUTION'));
  }

  // ===================================================================== hockey: SHOTS ALLOWED & SHOOTERS
  {
    const pbp = {};
    // LEC (home) 6: 30 shots for each, 24, 26, 22, 30, 28, 20 against · ATA (away) 6: 28 for, 32 against
    [24, 26, 22, 30, 28, 20].forEach((sa, i) => { pbp[800 + i] = { a: 960 + i, h: H, sn: [[20, 0, 0, 5, 5]], cf: [sa, 30], rf: [1, 1], t: days(i + 1) }; });
    for (let i = 0; i < 6; i++) pbp[820 + i] = { a: A, h: 980 + i, sn: [[20, 0, 0, 5, 5]], cf: [28, 32], rf: [1, 1], t: days(i + 1) };
    const pool = Array.from({ length: 30 }, (_, i) => ({ a: 4000 + i, h: 4100 + i, sn: [[20, 0, 0, 5, 5]], cf: [30, 30], rf: [1, 1] }));
    const SN = { id: 611, teamId: H, displayName: 'LEC Sniper', position: 'W' }, LOW = { id: 612, teamId: H, displayName: 'LEC Quiet', position: 'D' };
    const log = sogs => ({ playerBoxScores: sogs.map((v, k) => ({ gameId: 50 + k, statValues: sv({ sog: v, toi: '18:00' }) })) });
    oddsRead.clear();
    const sa = sec(asked(mkD('nhl', { extra: { pbp }, key: [SN, LOW], feeds: [log([3, 2, 3, 2, 3, 2, 3, 2]), log([1, 1, 0, 1, 1, 1])] }), { pbp: pool }), 'SHOTS ALLOWED & SHOOTERS');
    // LEC: 30.0 for, 25.0 against, P25–P75 22.5 → 23 and 27.5 → 28, under 25 in 3/6, its share 180 / 330 = 55%
    check('SHOTS ALLOWED & SHOOTERS (LEC): shots 30.0 for, 25.0 against a game (allowed P25–P75 23–28, under 25 in 50%), its share 55%',
      has(sa, 'LEC (last 6 play by play): shots 30.0 for, 25.0 against a game (allowed P25–P75 23–28, under 25 in 50%), its share 55%'), sa);
    check('…ATA: 28.0 for, 32.0 against (32–32, under 25 in 0%), its share 47% · the league (30 games): 30.0 shots a side', has(sa, 'ATA (last 6 play by play): shots 28.0 for, 32.0 against a game (allowed P25–P75 32–32, under 25 in 0%), its share 47%') && has(sa, 'League (30 games on file): 30.0 shots a side a game'), sa);
    // LEC Sniper 2.5 a game in 8, 2+ in 8, 3+ in 4 → ATA allows 32 / 30 = ×1.07 → 2.7 · LEC Quiet 0.8 a game: under 1.2, no row
    check('…the shooter: LEC Sniper 2.5 a game in his last 8, 2+ in 8, 3+ in 4 → against ATA (allows ×1.07 the league\'s shots) about 2.7; a 0.8-a-game shooter is no row',
      has(sa, "LEC Sniper (LEC): 2.5 shots on goal a game in his last 8, 2+ in 8, 3+ in 4 → against ATA (allows ×1.07 the league's shots) about 2.7") && !/LEC Quiet/.test(sa) && clean(sa), sa.split('\n').slice(-2).join(' / '));
    check('…no odds field read, nothing crashed', oddsRead.size === 0 && !crashed().length, [...oddsRead, ...crashed()]);
    const noLg = sec(asked(mkD('nhl', { extra: { pbp }, key: [SN], feeds: [log([3, 2, 3, 2, 3, 2, 3, 2])] }), { pbp: pool.slice(0, 29) }), 'SHOTS ALLOWED & SHOOTERS');
    check('…under 30 league games: no league line and no shooters scaled by it, the sides\' rows stay', has(noLg, 'LEC (last 6 play by play)') && !/League \(|Shooters against/.test(noLg), noLg);
    const p4 = Object.fromEntries(Object.entries(pbp).filter(([id]) => +id < 804 || +id >= 820 && +id < 824));
    check('…4 games a side: no section', !sec(asked(mkD('nhl', { extra: { pbp: p4 } }), { pbp: pool }), 'SHOTS ALLOWED & SHOOTERS'));
  }

  // ===================================================================== soccer: XG & COMEBACKS — the 3x+ rows, levelled and won
  {
    // the pool: 15 matches with the away side behind 0-1 at 30' — 5 with 1.00 xG to 0.20 (5x: 3x+ and 2x+), won 2-1; 5 with 0.60 to 0.25 (2.4x),
    // drew 1-1; 5 with 0.20 to 1.00 (out-created), lost 0-2
    const pool = [];
    for (let i = 0; i < 5; i++) pool.push({ a: 4000 + i, h: 4100 + i, sn: [[30, 0, 1, 1.0, 0.2]], rf: [2, 1] }, { a: 4200 + i, h: 4300 + i, sn: [[30, 0, 1, 0.6, 0.25]], rf: [1, 1] }, { a: 4400 + i, h: 4500 + i, sn: [[30, 0, 1, 0.2, 1.0]], rf: [0, 2] });
    const xc = sec(states(mkD('soccer'), { pbp: pool }), 'XG & COMEBACKS');
    check('XG & COMEBACKS (deepened): the pool (15) — behind with 2x+ (10): scored again 10 (100%), 2+ in 5, level or better 10, won 5 (3x+ and 0.8+: 5 of 5 scored again, 5 level or better, 5 won)',
      has(xc, "All soccer matches on file played by play (15, every league): behind with 2x+ the leader's xG (0.5+) — scored again in 10 of 10 (100%), 2+ more in 5, level or better at the end in 10, won in 5 (3x+ and 0.8+: 5 of 5 (100%) scored again, 5 level or better, 5 won)"), xc);
    check('…behind and out-created (5): scored again 0, level or better 0, won 0; the heading says the 3x+ part is inside the 2x+ rows',
      has(xc, '· behind and out-created — scored again in 0 of 5 (0%), 2+ more in 0, level or better at the end in 0, won in 0') && /the 2x\+ rows with the 3x\+ part of them, each with how often the side behind levelled or better and won/.test(xc) && clean(xc), xc);
    const no3 = sec(states(mkD('soccer'), { pbp: pool.map((sm, k) => (k % 3 ? sm : { ...sm, sn: [[30, 0, 1, 0.6, 0.25]] })) }), 'XG & COMEBACKS');
    check('…no match at 3x+ (the five 5x matches at 2.4x instead): no 3x+ part, the same 10 behind with 2x+', has(no3, "All soccer matches on file played by play (15, every league): behind with 2x+ the leader's xG (0.5+) — scored again in 10 of 10 (100%), 2+ more in 5, level or better at the end in 10, won in 5 · ") && !/3x\+ and 0\.8\+/.test(no3), no3);
    check('…under 15 matches: no league line', !/All soccer matches on file/.test(states(mkD('soccer'), { pbp: pool.slice(0, 14) })));
  }

  // ===================================================================== soccer: PASS SHARE BY ROLE & SHAPE, HALF-TIME CHANGES' tonight's eleven
  const XI = (ids, pos = {}) => Object.fromEntries(ids.map((id, k) => [String(k + 1), { id, firstName: 'P', lastName: 'n' + id, position: pos[id] || 'M' }]));
  {
    // ATA 6 matches: the newest 3 in a 3-5-2 (a back three), the 3 before in a 4-2-3-1. 400 passes a match. CB1 (D): 60 in a back three, 80 in
    // a back four; MID (M): 100 / 60; the keeper (G) left out. Each match: CB1 off at the break (46') in the newest 2, MID off at 70' in the other 4
    const deep = {}, metas = [], ids = [501, 502, 503, 504, 505, 506, 507, 508, 509, 510, 511];
    for (let i = 0; i < 6; i++) {
      const id = 520 + i, three = i < 3, sub = i < 2 ? { 502: { subOffMinute: '46' } } : { 503: { subOffMinute: '70' } };
      metas.push(metaRow(id, A, true, 1, 1, i + 1, 'soccer'));
      deep[id] = { gameBoxScore: { teamBoxScores: [{ teamId: A, formationUsed: three ? '352' : '4231', lineup: XI(ids, { 501: 'G', 502: 'D' }), subMinutes: sub, statValues: sv({ pass: 400, chance: 10, sot: 4, cor: 5 }) }, { teamId: 900 + id, lineup: {}, statValues: sv({ pass: 350, chance: 9, sot: 3, cor: 4 }) }] },
        playerBoxScores: [{ teamId: A, playerId: 501, player: { id: 501, firstName: 'P', lastName: 'Keeper' }, position: 'G', statValues: sv({ min: 90, pass: 30 }) },
          { teamId: A, playerId: 502, player: { id: 502, firstName: 'P', lastName: 'CB1' }, position: 'D', statValues: sv({ min: 90, pass: three ? 60 : 80 }) },
          { teamId: A, playerId: 503, player: { id: 503, firstName: 'P', lastName: 'MID' }, position: 'M', statValues: sv({ min: 90, pass: three ? 100 : 60 }) }], metadata: {} };
    }
    const tonight = f => ({ gameBoxScore: { teamBoxScores: [{ teamId: A, formationUsed: f, lineup: XI(ids, { 501: 'G', 502: 'D' }), statValues: [] }, { teamId: H, lineup: {}, statValues: [] }] } });
    oddsRead.clear();
    const txt = asked(mkD('soccer', { deep, metas, stats: tonight('3421') })), ps = sec(txt, 'PASS SHARE BY ROLE & SHAPE');
    // MID 0.25 / 0.15 → 20%, 80.0 a 90 · CB1 0.15 / 0.20 → 17.5 → 18%, 70.0 a 90
    check('PASS SHARE BY ROLE & SHAPE (ATA): its shapes a back three 3, a back four 3 · P MID M 20% of the passes, 80.0 a 90 (6) — back three 25%, 100.0 a 90 (3) / back four 15%, 60.0 a 90 (3)',
      has(ps, "ATA (last 6 read in full; its shapes: a back three 3, a back four 3; starters of 60'+): P MID M 20% of the passes, 80.0 a 90 (6) — back three 25%, 100.0 a 90 (3) / back four 15%, 60.0 a 90 (3) · P CB1 D 18% of the passes, 70.0 a 90 (6) — back three 15%, 60.0 a 90 (3) / back four 20%, 80.0 a 90 (3)"), ps);
    check('…the keeper is no row; TONIGHT\'s shape 3-4-2-1 — a back three, used in 3 of the matches above', !/Keeper/.test(ps) && has(ps, "\n  TONIGHT's shape (from Real): 3-4-2-1 — a back three, used in 3 of the matches above") && clean(ps), ps.split('\n').pop());
    const ps5 = sec(asked(mkD('soccer', { deep, metas, stats: tonight('541') })), 'PASS SHARE BY ROLE & SHAPE');
    check('…a back five tonight, never used: "read each player\'s passes loosely"', has(ps5, "TONIGHT's shape (from Real): 5-4-1 — a back five, not used in the matches above: read each player's passes loosely"), ps5.split('\n').pop());
    const ht = sec(txt, 'HALF-TIME CHANGES');
    // CB1 off at the break (46') in the newest 2 of his 6 starts; MID never (70' once) — tonight's eleven, the keeper left out
    check('HALF-TIME CHANGES (deepened): tonight\'s eleven, taken off at the break in their starts read: P n502 2/6, P n503 0/6 … (the keeper left out)',
      /\n {2}tonight's eleven, taken off at the break in their starts read: P n502 2\/6, P n503 0\/6, P n504 0\/6/.test(ht) && !/P n501 /.test(ht), ht);
    check('…no eleven posted tonight: no such line', !/tonight's eleven/.test(sec(asked(mkD('soccer', { deep, metas })), 'HALF-TIME CHANGES')));
    check('…no odds field read, nothing crashed', oddsRead.size === 0 && !crashed().length, [...oddsRead, ...crashed()]);
  }

  // ===================================================================== soccer: CORNER SHARE
  {
    // ATA 6 matches: 65% of the ball against the weaker sides (8-2 corners), 50% against its level (5-4), 35% against the stronger (3-6).
    // The points a match (flowPool): ATA 1 win, 1 draw, 1 loss (1.33); weaker sides 0.33, its level 1.33, stronger 3.00; LEC 0.00
    const deep = {}, metas = [], sums = {};
    const LV = [[1301, 0.33], [1302, 0.33], [1303, 1.33], [1304, 1.33], [1305, 3], [1306, 3]];
    LV.forEach(([opp], i) => { const id = 540 + i, b = i < 2 ? [65, 8, 2] : i < 4 ? [50, 5, 4] : [35, 3, 6];
      metas.push(metaRow(id, A, true, 1, 1, i + 1, 'soccer', opp));
      deep[id] = { gameBoxScore: { teamBoxScores: [{ teamId: A, statValues: sv({ pos: b[0], cor: b[1], chance: 10, sot: 4, pass: 400 }) }, { teamId: opp, statValues: sv({ pos: 100 - b[0], cor: b[2], chance: 8, sot: 3, pass: 300 }) }] }, playerBoxScores: [], metadata: {} }; });
    let sid = 9000;
    const res = (t, pts) => { const fin = pts === 3 ? [0, 1] : pts === 1 ? [1, 1] : [1, 0]; sums[sid] = { a: 9500 + sid, h: t, t: days(3), lab: ['1st', '2nd'], cum: [], fin, ev: [], tl: Array.from({ length: 17 }, () => [0, 0]), fv: 1 }; sid++; };
    for (const p of [3, 1, 0]) res(A, p);
    for (const [t, v] of LV) for (const p of v === 3 ? [3, 3, 3] : v > 1 ? [3, 1, 0] : [1, 0, 0]) res(t, p);
    for (const p of [0, 0, 0]) res(H, p);
    oddsRead.clear();
    const cs = sec(asked(mkD('soccer', { deep, metas, flow: { sched: {}, perTeam: {}, sums } })), 'CORNER SHARE');
    // corners 32 / 6 = 5.3 won, 24 / 6 = 4.0 conceded; the totals 10, 10, 9, 9, 9, 9 → 9.3 (P25 9, P75 9.75 → 10)
    check('CORNER SHARE (ATA): corners won-conceded 5.3-4.0 a match, the match\'s total 9.3 (P25–P75 9–10) · by its share of the ball: 60%+ (2) 8.0-2.0, 45–60% (2) 5.0-4.0, under 45% (2) 3.0-6.0',
      has(cs, "ATA (last 6 read in full): corners won-conceded 5.3-4.0 a match, the match's total 9.3 (P25–P75 9–10) · by its share of the ball: 60%+ of the ball (2) 8.0-2.0, 45–60% (2) 5.0-4.0, under 45% (2) 3.0-6.0"), cs);
    check('…by the opponent\'s level (it takes 1.33): against weaker sides (2) 8.0-2.0, against its level (2) 5.0-4.0, against stronger sides (2) 3.0-6.0 · tonight LEC takes 0.00 a match — a weaker side',
      has(cs, " · by the opponent's level (points a match in their other matches; it takes 1.33): against weaker sides (2) 8.0-2.0, against its level (2) 5.0-4.0, against stronger sides (2) 3.0-6.0 · tonight LEC takes 0.00 a match — a weaker side") && clean(cs), cs);
    check('…no odds field read, nothing crashed', oddsRead.size === 0 && !crashed().length, [...oddsRead, ...crashed()]);
    const d5 = Object.fromEntries(Object.entries(deep).slice(0, 5));
    check('…5 matches: no section', !sec(asked(mkD('soccer', { deep: d5, metas, flow: { sched: {}, perTeam: {}, sums } })), 'CORNER SHARE'));
  }

  // ===================================================================== soccer: SHORT REST & ROTATION
  {
    // ATA 7 matches, newest first 1, 4, 11, 14, 21, 24, 31 days ago: rests 3, 7, 3, 7, 3, 7 (the oldest has none). After 3 days: 1 goal, 3 on
    // target, 9 shots and the eleven 4 changed (a rotated eleven); after 7: 2, 6, 14 and the same eleven as the match before
    const deep = {}, metas = [], AGO = [1, 4, 11, 14, 21, 24, 31];
    const B = [601, 602, 603, 604, 605, 606, 607, 608, 609, 610, 611], R = [601, 602, 603, 604, 605, 606, 607, 621, 622, 623, 624];
    const XIS = [R, B, B, R, R, B, B]; // (newest first: m1 rotated, m2 back to B…)
    AGO.forEach((ago, i) => { const id = 560 + i, shortR = i % 2 === 0 && i < 6;
      metas.push(metaRow(id, A, true, shortR ? 1 : 2, 0, ago, 'soccer'));
      deep[id] = { gameBoxScore: { teamBoxScores: [{ teamId: A, lineup: XI(XIS[i]), statValues: sv({ sot: shortR ? 3 : 6, chance: shortR ? 9 : 14 }) }, { teamId: 900 + id, lineup: {}, statValues: sv({ sot: 3, chance: 9 }) }] }, playerBoxScores: [], metadata: {} }; });
    const rr = sec(asked(mkD('soccer', { deep, metas })), 'SHORT REST & ROTATION');
    // m1 (R) against m2 (B): 4 changed · m3 (B) against m4 (R): 4 · m5 (R) against m6 (B): 4 · m2 (B) against m3 (B), m4 (R) against m5 (R),
    // m6 (B) against m7 (B): 0
    check('SHORT REST & ROTATION (ATA): after under 5 days\' rest (3) 1.0 goals, 3.0 on target, 9.0 shots, 4.0 changes · after 5½+ days (3) 2.0, 6.0, 14.0, 0.0 changes · TONIGHT 1.0 days — a quick turnaround',
      has(rr, "ATA (last 6 read in full): after under 5 days' rest (3) 1.0 goals, 3.0 on target, 9.0 shots, 4.0 changes to the eleven · after 5½+ days (3) 2.0 goals, 6.0 on target, 14.0 shots, 0.0 changes to the eleven · TONIGHT 1.0 days since its last listed match — a quick turnaround") && clean(rr), rr);
    const metas2 = AGO.map((ago, i) => metaRow(560 + i, A, true, 1, 0, 7 * i + 1, 'soccer')); // (a week apart every time)
    check('…no match after a short rest: no section', !sec(asked(mkD('soccer', { deep, metas: metas2 })), 'SHORT REST & ROTATION'));
  }

  // ===================================================================== football: TURNOVER-DRIVEN SHORT FIELDS, RB SHARE WHEN TRAILING, DEFENDERS & LINEMEN OUT
  {
    // ATA (home) 6 games read in full: lost 10-30 and 7-27, 21-24 and 20-17, won 31-10 and 35-14; the other side's yards 400, 380, 350, 300, 250,
    // 270; took the ball away 3 times in the newest two, once in the next two. RB1 8 / 16 / 22 carries by the result, RB2 4 / 6 / 10, the
    // quarterback 5 (left out). DEF1 (LB, 10 tackles and a sack) in the newest 4, DEF2 (CB, 5) in all six.
    const deep = {}, metas = [], SC = [[10, 30], [7, 27], [21, 24], [20, 17], [31, 10], [35, 14]], YD = [400, 380, 350, 300, 250, 270];
    SC.forEach(([us, them], i) => { const id = 500 + i, mg = us - them, cls = mg <= -14 ? 0 : mg >= 14 ? 2 : 1;
      metas.push(metaRow(id, A, true, us, them, i + 1, 'nfl'));
      const rows = [hp(A, 701, 'QB', 'QB', 1, { car: 5, pyds: 250 }), hp(A, 702, 'RB1', 'RB', 1, { car: [8, 16, 22][cls], ryds: 60 }), hp(A, 703, 'RB2', 'RB', 0, { car: [4, 6, 10][cls], ryds: 30 }), hp(A, 711, 'DEF2', 'CB', 1, { tkl: 5 })];
      if (i < 4) rows.push(hp(A, 710, 'DEF1', 'LB', 1, { tkl: 10, sack: 1 }));
      deep[id] = { gameBoxScore: { teamBoxScores: [{ teamId: A, statValues: sv({ to: 1, yds: 330 }) }, { teamId: 900 + id, statValues: sv({ to: i < 2 ? 3 : 1, yds: YD[i] }) }] }, playerBoxScores: rows, metadata: {} }; });
    const dr = (n, pts, start) => [n, 6 * n, pts, 3, 2, 2, 3, 2, start * n, n];
    const pbp = {};
    for (let i = 0; i < 4; i++) pbp[500 + i] = { a: 900 + 500 + i, h: A, t: days(i + 1), x: { h: { dr: i < 2 ? dr(10, 28, 60) : dr(10, 14, 75) }, a: { dr: dr(10, 15, 75) } } };
    for (let i = 0; i < 3; i++) pbp[530 + i] = { a: H, h: 990 + i, t: days(i + 1), x: { a: { dr: dr(10, 18, 80) }, h: { dr: dr(10, 22, 70) } } };
    const players = [{ id: 702, teamId: A, firstName: 'P', lastName: 'RB1', position: 'RB', injuryStatus: 'Questionable' }, { id: 710, teamId: A, firstName: 'P', lastName: 'DEF1', position: 'LB', injuryStatus: 'Out' },
      { id: 720, teamId: A, firstName: 'P', lastName: 'Tackle', position: 'OT', injuryStatus: 'Out' }, { id: 721, teamId: A, firstName: 'P', lastName: 'Guard', position: 'OG', injuryStatus: 'Injured Reserve' }, { id: 722, teamId: A, firstName: 'P', lastName: 'Center', position: 'C', injuryStatus: 'Active' }];
    oddsRead.clear();
    const txt = asked(mkD('nfl', { deep, metas, players, extra: { pbp } }));
    const sf = sec(txt, 'TURNOVER-DRIVEN SHORT FIELDS');
    // ATA: starts (60 + 60 + 75 + 75) / 4 = 67.5 → 68, its opponents' 75; (2.8 + 2.8 + 1.4 + 1.4) / 4 = 2.10 a drive, allows 1.50
    check('TURNOVER-DRIVEN SHORT FIELDS (ATA): drives start 68 yards out (its opponents\' 75), 2.10 points a drive (allows 1.50) · took the ball away 2+ times (2): from 60, 2.80 · once or never (2): from 75, 1.40',
      has(sf, "ATA (last 4 play by play): its drives start 68 yards from the end zone on average (its opponents' 75), 2.10 points a drive (allows 1.50) · took the ball away 2+ times (2): its drives from 60, 2.80 points a drive · once or never (2): from 75, 1.40"), sf);
    check('…LEC (no games read in full: no takeaway split): from 80 (its opponents\' 70), 1.80 a drive (allows 2.20) · MATCHUP ATA ≈ 69, LEC ≈ 78',
      has(sf, "LEC (last 3 play by play): its drives start 80 yards from the end zone on average (its opponents' 70), 1.80 points a drive (allows 2.20)\n") && has(sf, 'MATCHUP — where the drives start: ATA ≈ 69 yards out (its usual and what LEC allows), LEC ≈ 78') && clean(sf), sf);
    const rb = sec(txt, 'RB SHARE WHEN TRAILING');
    check('RB SHARE WHEN TRAILING (ATA): P RB1 15.3 carries a game in 6 — lost by 14+ (2) 8.0, 67% · within 13 (2) 16.0, 73% · won by 14+ (2) 22.0, 69% [Questionable]',
      has(rb, "ATA (last 6 read in full; carries by backs and receivers, the quarterbacks' left out): P RB1: 15.3 carries a game in 6 — lost by 14+ (2) 8.0 carries, 67% of the team's · within 13 (2) 16.0 carries, 73% of the team's · won by 14+ (2) 22.0 carries, 69% of the team's [Questionable] · P RB2: 6.7 carries a game in 6 — lost by 14+ (2) 4.0 carries, 33% of the team's · within 13 (2) 6.0 carries, 27% of the team's · won by 14+ (2) 10.0 carries, 31% of the team's") && !/P QB/.test(rb) && clean(rb), rb);
    const dl = sec(txt, 'DEFENDERS & LINEMEN OUT');
    // DEF1 in the newest 4: (30 + 27 + 24 + 17) / 4 = 24.5 points and (400 + 380 + 350 + 300) / 4 = 357.5 → 358 yards; without: 12.0 and 260 ·
    // DEF2 in all six: no "without" — no row
    check('DEFENDERS & LINEMEN OUT (ATA): P DEF1 [listed out tonight]: with him (4) 24.5 points, 358 yards allowed · without (2) 12.0, 260 yards; DEF2 (every game) is no row',
      has(dl, 'ATA: its busiest defenders (tackles, sacks and interceptions; last 6 read in full) — points allowed with and without each: P DEF1 [listed out tonight]: with him (4) 24.5 points, 358 yards allowed · without (2) 12.0, 260 yards') && !/P DEF2/.test(dl), dl);
    check('…TONIGHT listed out — offensive line 2 (P Tackle OT, P Guard OG), defence 1 (P DEF1 LB) — two or more linemen out (an active centre is not listed)',
      has(dl, '\n  TONIGHT listed out — offensive line 2 (P Tackle OT, P Guard OG), defence 1 (P DEF1 LB) — two or more linemen out: more pressure and sacks on its quarterback, fewer yards a carry; SITUATIONAL FOOTBALL has its sacks allowed') && !/Center/.test(dl) && clean(dl), dl);
    check('…no odds field read, nothing crashed', oddsRead.size === 0 && !crashed().length, [...oddsRead, ...crashed()]);
    const one = sec(asked(mkD('nfl', { players: [players[2]] })), 'DEFENDERS & LINEMEN OUT');
    check('…nothing read in full and one lineman out: the TONIGHT line alone, no "two or more" note', has(one, 'ATA: TONIGHT listed out — offensive line 1 (P Tackle OT), defence 0') && !/two or more linemen out/.test(one), one);
    check('…the same sections in college football', !!sec(asked(mkD('ncaaf', { deep, metas, players, extra: { pbp } })), 'RB SHARE WHEN TRAILING'));
  }

  // ===================================================================== golf: golfPar, golfSwings, golfSpread
  {
    const par = v => S.golfPar({ statValues: sv({ '+/-': v }) });
    check('golfPar: "E" → 0, "+2" → 2, "-14" → -14, "abc" → null, 99 → null (over 40), no column → null',
      par('E') === 0 && par('+2') === 2 && par('-14') === -14 && par('abc') === null && par(99) === null && S.golfPar({ statValues: sv({ pos: 'T5' }) }) === null, [par('E'), par('+2'), par('-14'), par('abc'), par(99)]);
    check('…the other column names Real uses ("to par")', S.golfPar({ statValues: sv({ 'to par': '-3' }) }) === -3);
    // G One: 5 events, newest first — 68 ×4 (SG +1.5, 3rd), 70 ×4 (-0.5, 30th), 69 ×4 (+1.0, 8th), 72 ×4 (-1.0, cut: 70), 70, 70, 71, 71 (0.0, 20th)
    const EV = [[[68, 68, 68, 68], '+1.5', '3'], [[70, 70, 70, 70], '-0.5', '30'], [[69, 69, 69, 69], '+1.0', 'T8'], [[72, 72, 72, 72], '-1.0', 'CUT'], [[70, 70, 71, 71], '0.0', '20']];
    const log = EV.map(([r, sg, pos], k) => ({ gameId: 100 + k, dateTime: days(7 * (k + 1)), gameStatus: 'final', position: pos, roundScores: r, statValues: sv({ 'SG Putting': sg }) }));
    const P1 = { id: 1, displayName: 'G One' }, P2 = { id: 2, displayName: 'G Two' };
    const d = { key: [P1, P2], feeds: [{ playerBoxScores: log }, { playerBoxScores: [log[0]] }] }, game = { id: 999 };
    const rnd = EV.flatMap(e => e[0]), m = rnd.reduce((x, y) => x + y, 0) / rnd.length, sd = Math.sqrt(rnd.reduce((x, y) => x + (y - m) ** 2, 0) / rnd.length);
    const vs = [1.5, -0.5, 1.0, -1.0, 0.0], vm = vs.reduce((x, y) => x + y, 0) / 5, vsd = Math.sqrt(vs.reduce((x, y) => x + (y - vm) ** 2, 0) / 5);
    const sw = S.golfSwings(d, game, S.pname) || '';
    check(`golfSwings: G One 20 rounds in his last 5 events, 69.9 a round, rounds spread ${sd.toFixed(2)} (best 68, worst 72), event averages 68.0 to 72.0`,
      has(sw, `G One: 20 rounds in his last 5 events, 69.9 a round, rounds spread ${sd.toFixed(2)} strokes (best 68, worst 72), event averages from 68.0 to 72.0`), sw);
    // the median putting week 0.0: better (SG > 0) the 3rd and 8th → 5.5, worse the 30th and the cut (70) → 50.0
    check(`…putting (Real's "SG Putting"): 1.5, -0.5, 1.0, -1.0, 0.0 (spread ${vsd.toFixed(2)}) — average finish 5.5 in his better putting weeks (2), 50.0 in his worse (2)`,
      has(sw, ` · putting (Real's "SG Putting"): 1.5, -0.5, 1.0, -1.0, 0.0 (spread ${vsd.toFixed(2)}) — average finish 5.5 in his better putting weeks (2), 50.0 in his worse (2; a missed cut counts 70)`), sw);
    check('…a golfer with one event (4 rounds) is no row; the courses caveat follows', !/G Two/.test(sw) && /courses differ in par and difficulty/.test(sw) && clean(sw));
    const putts = log.map((b, k) => ({ ...b, statValues: sv({ Putts: [27, 30, 28, 31, 29][k] }) }));
    const sw2 = S.golfSwings({ key: [P1], feeds: [{ playerBoxScores: putts }] }, game, S.pname) || '';
    // putts a round: fewer is better — the median 29: better 27 (3rd), 28 (8th) → 5.5; worse 30 (30th), 31 (cut) → 50.0
    check('…"Putts" (a round): fewer is better — the same weeks are his better ones (5.5 against 50.0)', has(sw2, 'average finish 5.5 in his better putting weeks (2), 50.0 in his worse (2;'), sw2);
    check('…no putting column: no putting part; under 8 rounds: null', !/putting/.test(S.golfSwings({ key: [P1], feeds: [{ playerBoxScores: log.map(b => ({ ...b, statValues: [] })) }] }, game, S.pname) || 'x') && S.golfSwings({ key: [P1], feeds: [{ playerBoxScores: log.slice(0, 1) }] }, game, S.pname) === null);
    // last year: the winner -14, 2nd -12, T3 -11 (two), 5th -10, 6th–9th -9, -9, -8, -8, 10th -7, 11th–19th -6 … -2, 20th -3, …, a missed cut left out
    const PAR = { 1: '-14', 2: '-12', 5: '-10', 6: '-9', 7: '-9', 8: '-8', 9: '-8', 10: '-7', 20: '-3', 21: '-2', 22: 'E', 23: '+1', 24: '+2' };
    const LY = [{ position: 'T3', statValues: sv({ '+/-': '-11' }) }, { position: 'T3', statValues: sv({ '+/-': '-11' }) }, { position: 'CUT', statValues: sv({ '+/-': '+9' }) }];
    for (let p = 1; p <= 24; p++) if (p !== 3 && p !== 4) LY.push({ position: String(p), statValues: sv({ '+/-': PAR[p] ?? String(-6 + Math.min(4, p - 11)) }) });
    const spr = S.golfSpread(LY) || '';
    check('golfSpread: the winner -14 · 2nd -12 (+2), 3rd -11 (+3), 5th -10 (+4), 10th -7 (+7), 20th -3 (+11)',
      spr === 'Last year at this event: the winner -14 · 2nd -12 (+2), 3rd -11 (+3), 5th -10 (+4), 10th -7 (+7), 20th -3 (+11) — score to par (strokes behind the winner); a score line for a contender sits among these', spr);
    check('…under 20 made the cut: no 20th; under 10: null', !/20th/.test(S.golfSpread(LY.slice(0, 15)) || '') && /10th/.test(S.golfSpread(LY.slice(0, 15)) || '') && S.golfSpread(LY.slice(0, 9)) === null, S.golfSpread(LY.slice(0, 15)));
  }

  // ===================================================================== nothing on file, every sport, pre-game and live
  const NEW = /BLOWOUT BENCH|OFFENSIVE REBOUND RATE|SHORT-HANDED FATIGUE|STAR USAGE VS DEFENSE|PERIOD GOAL DISTRIBUTION|SHOTS ALLOWED & SHOOTERS|PASS SHARE BY ROLE|CORNER SHARE|SHORT REST & ROTATION|TURNOVER-DRIVEN|RB SHARE WHEN|DEFENDERS & LINEMEN/;
  for (const sp of ['nba', 'wnba', 'ncaam', 'ncaaw', 'nfl', 'ncaaf', 'nhl', 'mlb', 'ncaabb', 'soccer', 'tennis', 'ufc', 'golf']) {
    for (const lv of [false, true]) {
      const d = mkD(sp, lv ? { live: true, period: 2, periodName: '2nd', trm: 5, score: [10, 8], stats: { gameBoxScore: { periods: [], teamBoxScores: [] }, playerBoxScores: [] } } : {});
      const txt = asked(d) + states(d);
      if (NEW.test(txt)) check(`nothing on file (${sp}${lv ? ', live' : ''}): no 1.59 section`, false, txt.slice(0, 300));
    }
  }
  check('nothing on file in 13 sports, pre-game and live: no 1.59 section, no crash', !crashed().length, crashed());
  check('…the sections are each sport\'s own: no basketball section in hockey, no football one in soccer', !NEW.test(sec(preB, 'PERIOD GOAL DISTRIBUTION')) && !/TURNOVER-DRIVEN|PASS SHARE/.test(preB));

  // ===================================================================== READING_SYSTEM names every new section
  {
    const RS = String(S.READING_SYSTEM), also = (RS.match(/Also \(1\.59\):[^\n]*/g) || []).join('\n');
    const names = ['BLOWOUT BENCH, THREES & WHISTLES', 'OFFENSIVE REBOUND RATE', 'SHORT-HANDED FATIGUE', 'STAR USAGE VS DEFENSE', 'BLOWOUTS & DROUGHTS', 'PERIOD GOAL DISTRIBUTION', 'SHOTS ALLOWED & SHOOTERS',
      'XG & COMEBACKS', 'PASS SHARE BY ROLE & SHAPE', 'CORNER SHARE', 'SHORT REST & ROTATION', 'HALF-TIME CHANGES', 'TURNOVER-DRIVEN SHORT FIELDS', 'RB SHARE WHEN TRAILING', 'DEFENDERS & LINEMEN OUT', 'SCORING SWINGS', 'FIELD SCORE SPREAD'];
    const miss = names.filter(n => !also.includes(n));
    check('READING_SYSTEM: the "Also (1.59):" clauses name every new and deepened section, each in its sport\'s bullet', !miss.length && (RS.match(/Also \(1\.59\):/g) || []).length >= 5, miss);
  }

  // ===================================================================== the asks of the report, filed under the sections
  {
    const k = a => S.readingKey(a, []);
    const ASKS = [['nba', 'STAR USAGE VS DEFENSE', 'STAR USAGE VS DEFENSE'], ['nba', 'TOP SCORER VS ELITE DEFENSES', 'STAR USAGE VS DEFENSE'], ['nba', 'SHORT-HANDED FATIGUE', 'SHORT-HANDED FATIGUE'], ['nba', 'DEPLETED-ROSTER FATIGUE', 'SHORT-HANDED FATIGUE'],
      ['ncaam', 'BENCH DEPTH', 'BLOWOUT BENCH, THREES & WHISTLES'], ['ncaam', 'STARTERS EXIT TIME', 'BLOWOUT BENCH, THREES & WHISTLES'], ['ncaam', 'ASSIST RATE IN BLOWOUTS', 'BLOWOUT BENCH, THREES & WHISTLES'], ['ncaam', 'BLOWOUT WHISTLE RATE', 'BLOWOUT BENCH, THREES & WHISTLES'],
      ['ncaam', 'BENCH THREE-POINT VOLUME', 'BLOWOUT BENCH, THREES & WHISTLES'], ['ncaam', 'GARBAGE-TIME BENCH POINTS', 'BLOWOUT BENCH, THREES & WHISTLES'], ['ncaaw', 'OFFENSIVE REBOUND RATE', 'OFFENSIVE REBOUND RATE'], ['ncaaw', 'OREB %', 'OFFENSIVE REBOUND RATE'], ['ncaaw', 'SECOND-CHANCE POINTS', 'OFFENSIVE REBOUND RATE'],
      ['nhl', 'GOALS BY PERIOD', 'PERIOD GOAL DISTRIBUTION'], ['nhl', 'PERIOD SCORING SPLITS', 'PERIOD GOAL DISTRIBUTION'], ['nhl', 'SCORELESS 3RD-PERIOD GOALS', 'PERIOD GOAL DISTRIBUTION'], ['nhl', 'THIRD-PERIOD TOTALS', 'PERIOD GOAL DISTRIBUTION'], ['nhl', 'SHOTS AGAINST PER GAME', 'SHOTS ALLOWED & SHOOTERS'], ['nhl', 'SHOOTERS VS DEFENSE', 'SHOTS ALLOWED & SHOOTERS'],
      ['soccer', 'LIVE XG GAP', 'XG & COMEBACKS'], ['soccer', 'LIVE XG EDGE', 'XG & COMEBACKS'], ['soccer', 'HALF-TIME SUB RATE', 'HALF-TIME CHANGES'], ['soccer', 'HALF-TIME SUBSTITUTION PATTERNS', 'HALF-TIME CHANGES'], ['soccer', 'BACK-LINE PASS SHARE', 'PASS SHARE BY ROLE & SHAPE'], ['soccer', 'ROLE CHANGE', 'PASS SHARE BY ROLE & SHAPE'],
      ['soccer', 'CENTRE-BACK PASSING SHARE', 'PASS SHARE BY ROLE & SHAPE'], ['soccer', 'FORMATION CHANGE', 'PASS SHARE BY ROLE & SHAPE'], ['soccer', 'CORNERS VS LOW BLOCKS', 'CORNER SHARE'], ['soccer', 'CORNERS VS LOW-BLOCK', 'CORNER SHARE'], ['soccer', 'CORNERS BY POSSESSION', 'CORNER SHARE'], ['soccer', 'ROTATED ATTACK OUTPUT', 'SHORT REST & ROTATION'], ['soccer', 'FIXTURE CONGESTION', 'SHORT REST & ROTATION'], ['soccer', 'MIDWEEK REST', 'SHORT REST & ROTATION'],
      ['nfl', 'FIELD POSITION', 'TURNOVER-DRIVEN SHORT FIELDS'], ['nfl', 'SHORT FIELDS', 'TURNOVER-DRIVEN SHORT FIELDS'], ['nfl', 'POINTS OFF TURNOVERS', 'TURNOVER-DRIVEN SHORT FIELDS'], ['nfl', 'RB SHARE WHEN TRAILING', 'RB SHARE WHEN TRAILING'], ['nfl', 'CARRY SHARE WHEN TRAILING', 'RB SHARE WHEN TRAILING'],
      ['nfl', 'DEPTH-CHART-ADJUSTED DEFENSE', 'DEFENDERS & LINEMEN OUT'], ['nfl', 'OFFENSIVE LINE ATTRITION', 'DEFENDERS & LINEMEN OUT'], ['ncaaf', 'O-LINE INJURIES', 'DEFENDERS & LINEMEN OUT'],
      ['golf', 'PUTTING VOLATILITY', 'SCORING SWINGS'], ['golf', 'ROUND-SCORE SWINGS', 'SCORING SWINGS'], ['golf', 'FIELD SCORE SPREAD', 'FIELD SCORE SPREAD'], ['golf', 'WINNING SCORE GAP', 'FIELD SCORE SPREAD']];
    const bad = ASKS.filter(([sp, a, to]) => S.fixCover(k(a), sp, 8) !== to).map(([sp, a, to]) => `${sp} ${a} → ${S.fixCover(k(a), sp, 8)} (not ${to})`);
    check(`the report's ${ASKS.length} asks are filed under the sections that hold them (a record marked 8; FIX_BUILT_V 9, 10 since 1.59.1)`, S.FIX_BUILT_V >= 9 && !bad.length, bad);
    // an alias row is the first row to take its names: no earlier row (another section's or the same section's older one) shadows it
    const firstOf = (sp, a) => (S.FIX_BUILT.find(b => b.sports.has(sp) && b.re.test(k(a))) || {}).to || null;
    const shadow = ASKS.filter(([sp, a, to]) => a !== to && firstOf(sp, a) !== to).map(([sp, a]) => `${sp} ${a} → ${firstOf(sp, a)}`);
    check('…no earlier row takes any of the aliases (none is dead)', !shadow.length, shadow);
    const ALL_SP = ['nba', 'wnba', 'ncaam', 'ncaaw', 'nfl', 'ncaaf', 'nhl', 'mlb', 'ncaabb', 'soccer', 'tennis', 'ufc', 'golf'];
    const GROUP = { nba: 'h', wnba: 'h', ncaam: 'h', ncaaw: 'h', nfl: 'f', ncaaf: 'f', nhl: 'n', soccer: 's', golf: 'g' };
    const leak = ASKS.flatMap(([sp, a, to]) => ALL_SP.filter(o => GROUP[o] !== GROUP[sp] && S.fixCover(k(a), o, 8) === to).map(o => `${o} ${a}`));
    check('…and in no other sport', !leak.length, leak);
    const hoops = ASKS.filter(([sp]) => GROUP[sp] === 'h');
    check('…the basketball rows read in every basketball league', hoops.every(([, a, to]) => ['nba', 'wnba', 'ncaam', 'ncaaw'].every(sp => S.fixCover(k(a), sp, 8) === to)));
    // the new sections' own names move a record marked 8, never one marked 9
    const NEWS = [['nba', 'BLOWOUT BENCH, THREES & WHISTLES'], ['nba', 'OFFENSIVE REBOUND RATE'], ['nba', 'SHORT-HANDED FATIGUE'], ['nba', 'STAR USAGE VS DEFENSE'], ['nhl', 'PERIOD GOAL DISTRIBUTION'], ['nhl', 'SHOTS ALLOWED & SHOOTERS'],
      ['soccer', 'PASS SHARE BY ROLE & SHAPE'], ['soccer', 'CORNER SHARE'], ['soccer', 'SHORT REST & ROTATION'], ['nfl', 'TURNOVER-DRIVEN SHORT FIELDS'], ['nfl', 'RB SHARE WHEN TRAILING'], ['nfl', 'DEFENDERS & LINEMEN OUT'], ['golf', 'SCORING SWINGS'], ['golf', 'FIELD SCORE SPREAD']];
    const nb = NEWS.filter(([sp, n]) => S.fixCover(n, sp, 8) !== n || S.fixCover(n, sp, 9) != null).map(([sp, n]) => `${sp} ${n}: ${S.fixCover(n, sp, 8)} / ${S.fixCover(n, sp, 9)}`);
    check('a new section\'s own name moves a record marked 8, never one marked 9', !nb.length, nb);
    // a take-deeper ask under a section's own name — the sections 1.59 took deeper — stays one (a deepened section keeps its own since)
    const DEEPER = [['nba', 'BLOWOUTS & DROUGHTS'], ['nba', 'RUNS & BIG QUARTERS'], ['nhl', 'SHOT VOLUME & SCORE STATE'], ['soccer', 'XG & COMEBACKS'], ['soccer', 'HALF-TIME CHANGES']];
    // (a record marked before the section was built — BLOWOUTS & DROUGHTS 4, RUNS & BIG QUARTERS and HALF-TIME CHANGES 3 — moves it as before: from 4 on none may)
    const moved = DEEPER.flatMap(([sp, n]) => [4, 5, 6, 7, 8].filter(m => S.fixCover(n, sp, m) != null).map(m => `${sp} ${n} @${m} → ${S.fixCover(n, sp, m)}`));
    check('…a take-deeper ask under a deepened section\'s own name (BLOWOUTS & DROUGHTS, RUNS & BIG QUARTERS, SHOT VOLUME & SCORE STATE, XG & COMEBACKS, HALF-TIME CHANGES) stays one at marks 4–8', !moved.length, moved);
    check('…"shots allowed" and "shot suppression" stay SHOT VOLUME & SCORE STATE\'s (1.44\'s rows)', S.fixCover('SHOTS ALLOWED', 'nhl', 8) === 'SHOT VOLUME & SCORE STATE' && S.fixCover('SHOT SUPPRESSION', 'nhl', 8) === 'SHOT VOLUME & SCORE STATE');
    check('…an ask nothing reads stays an ask (CROWD NOISE, KICKER WIND, TEE TIME WAVE)', S.fixCover(k('CROWD NOISE'), 'nba', 8) === null && S.fixCover(k('KICKER WIND'), 'nfl', 8) === null && S.fixCover(k('TEE TIME WAVE'), 'golf', 8) === null);
  }
  done();
})();
