// 1.68.0 (j) — basketball's asks of #95 / #96 that nothing built yet, as briefing sections (askedReadings): PACE BY QUARTER, BENCH RUNS,
// CLUTCH FREE THROWS, LEAD PROTECTION IN CLUTCH, TRANSITION DEFENSE and MINUTES FOR RETURNING STARTERS; the play-by-play summary's new parts
// they read (pbpHoopsJ: ft / fp — free throws by trip, clutch and whole game —, rb — Real's runs by who was on); READING_SYSTEM's basketball
// bullet naming all six; FIX_BUILT's rows (FIX_BUILT_V 12) so the asks filed under them move to "would have warned". Every number is worked
// out by hand from made-up data shaped like Real's answers (the plays' fts "2/2" and totalFreeThrows, /stats' runs with their sequences and
// displayTime, the team box's fbp / pot, a season log's didNotPlay rows with injuryBodyPart); the listed games carry odds fields in a Proxy
// that records any read. Plain Node, the real script through tests/_script.js.
//   node tests/v168j_unit.js            (RP_FILE=<another copy of the script> runs it against that copy, RP_READINGS_MD=<another
//   READINGS.md> its table check — every check not marked
//   "(guard)" or "the review" fails on 1.67.0; "the review"'s fail on the build before the review's fixes — `git show 608ba7f:…` for the
//   script and READINGS.md —, those that check something is gone passing on 1.67.0, which had none of it; a name the copy lacks makes its
//   checks fail, never the file stop)
'use strict';
process.env.TZ = 'UTC';
const fs = require('fs'), path = require('path');
const { load: load0, check, done } = require('./_script');
const FILE = process.env.RP_FILE || undefined;
const SRC = fs.readFileSync(FILE || path.join(__dirname, '..', 'real-predictor.user.js'), 'utf8');
const has = n => new RegExp(`(?:function\\*?|const|let|var)\\s+${n}\\b`).test(SRC);
const load = (names, store = {}, opts = {}) => load0(names.filter(n => has(n.replace(/^~/, ''))), store, { ...opts, ...(FILE ? { file: FILE } : {}) });
const T = (what, f) => { let r; try { r = f(); } catch (e) { return check(what, false, `threw: ${e && e.message}`); } check(what, !!r[0], r[1]); };
const sv = o => Object.entries(o).map(([label, value]) => ({ label, value }));
const secOf = (txt, name) => { const i = txt.indexOf('\n# ' + name + ' ('); if (i < 0) return ''; const j = txt.indexOf('\n# ', i + 3); return txt.slice(i, j < 0 ? undefined : j); };
const clean = t => !/NaN|Infinity|undefined|\[object|null/.test(t);
const ODDS = /spread|overunder|moneyline|odds|price/i, oddsRead = new Set();
const watch = o => new Proxy(o, { get(t, k) { if (typeof k === 'string' && ODDS.test(k)) oddsRead.add(k); return t[k]; } });

const S = load(['askedReadings', 'pbpSummary', 'READING_SYSTEM', 'FIX_BUILT', 'FIX_BUILT_V', 'fixCover', 'diag'], {});
const A = 30, H = 18, TM = { [A]: { id: A, key: 'AWY', name: 'Aways' }, [H]: { id: H, key: 'HOM', name: 'Homes' } }, tk = t => (t === A ? 'AWY' : t === H ? 'HOM' : 'T' + t);
const NOW = new Date('2026-12-17T01:00:00Z'), days = n => new Date(+NOW - n * 864e5).toISOString();
const crashed = () => Object.values(S.diag?.items || {}).filter(it => /crashed|could not be read/i.test(it.kind)).map(it => `${it.kind}: ${it.detail}`);

/* ============================================================ 1. the play-by-play summary: ft / fp / rb (pbpHoopsJ) */
// AWY (away, 30) at HOM (home, 18), a final. Starters (Real's marks) AWY 101–105, HOM 201–205; bench AWY 111–113, HOM 211–213.
const pRow = (id, tid, st, min) => ({ playerId: id, teamId: tid, started: st, minutes: min, seconds: 0, player: { id, firstName: 'P', lastName: 'L' + id }, statValues: sv({ min, pts: 10 }) });
const BOX_PL = [101, 102, 103, 104, 105].map(id => pRow(id, A, 1, 34)).concat([111, 112, 113].map(id => pRow(id, A, 0, 14)), [201, 202, 203, 204, 205].map(id => pRow(id, H, 1, 33)), [211, 212, 213].map(id => pRow(id, H, 0, 15)));
const RUNS = [
  { start: { sequence: 1010 }, end: { sequence: 1020 }, scoreDiff: 8, displayTime: '5:00 Q2 - 1:00 Q2', awayTeamScore: { start: 40, end: 50, diff: 10 }, homeTeamScore: { start: 40, end: 42, diff: 2 }, playGroupDetail: 'AWY 10-2 run' },
  { start: { sequence: 1030 }, end: { sequence: 1040 }, scoreDiff: 9, displayTime: '9:00 Q4 - 5:30 Q4', awayTeamScore: { start: 80, end: 83, diff: 3 }, homeTeamScore: { start: 75, end: 87, diff: 12 }, playGroupDetail: 'HOM 12-3 run' }];
const pl = (seq, type, tid, per, mm, ss, a, h, pts, p1, p2, x = {}) => ({ sequence: seq, type, teamId: tid, period: per, timeRemainingMinutes: mm, timeRemainingSeconds: ss, awayTeamScore: a, homeTeamScore: h, points: pts, primaryPlayerId: p1, secondaryPlayerId: p2 ?? null, distance: x.dist ?? (type.startsWith('FieldGoal') ? 10 : null), metadata: x.fts ? { fts: x.fts } : {}, additionalInfo: x.tot ? { totalFreeThrows: x.tot } : {} });
const PLAYS = [
  pl(5, 'FreeThrows', A, 1, 8, 0, 12, 10, 2, 103, 204, { fts: '2/2', tot: 2 }),
  pl(6, 'FreeThrows', H, 1, 7, 0, 12, 10, 0, 204, 103, { fts: '0/2', tot: 2 }),
  pl(7, 'FreeThrows', H, 1, 6, 0, 12, 11, 1, 205, 101), // (no attempts named: left out)
  // run 1 (seq 10–20, the 2nd): AWY's bench 10-2 — 111 (assist 112), 112 three (assist 111), 111 at the line 2/2 (HOM's 211 fouled), 113 three; HOM 211 (assist 212), 202 missed; 213's technical left out
  pl(11, 'FieldGoalMade', A, 2, 4, 30, 42, 40, 2, 111, 112), pl(12, 'FieldGoalMade', A, 2, 4, 0, 45, 40, 3, 112, 111, { dist: 25 }), pl(13, 'FieldGoalMade', H, 2, 3, 30, 45, 42, 2, 211, 212),
  pl(14, 'FreeThrows', A, 2, 3, 0, 47, 42, 2, 111, 211, { fts: '2/2', tot: 2 }), pl(15, 'FieldGoalMissed', H, 2, 2, 30, 47, 42, 0, 202), pl(16, 'TechnicalFoul', H, 2, 2, 0, 47, 42, 0, 213),
  pl(17, 'FieldGoalMade', A, 2, 1, 30, 50, 42, 3, 113, null, { dist: 24 }),
  // run 2 (seq 30–40, the 4th from 9:00): HOM's starters 12-3 — 201 three (assist 202), 203, 201 three, 204 (assist 205), 202 at the line 2/2 at 5:40 (not clutch: 5+ minutes left); AWY 101 three (assist 102)
  pl(31, 'FieldGoalMade', H, 4, 8, 30, 80, 78, 3, 201, 202, { dist: 25 }), pl(32, 'FieldGoalMade', H, 4, 8, 0, 80, 80, 2, 203), pl(33, 'FieldGoalMade', A, 4, 7, 30, 83, 80, 3, 101, 102, { dist: 26 }),
  pl(34, 'FieldGoalMade', H, 4, 7, 0, 83, 83, 3, 201, null, { dist: 24 }), pl(35, 'FieldGoalMade', H, 4, 6, 30, 83, 85, 2, 204, 205), pl(36, 'FreeThrows', H, 4, 5, 40, 83, 87, 2, 202, 101, { fts: '2/2', tot: 2 }),
  // clutch time (the 4th, 5:00 or less, within 5 before the trip): AWY 101 1/2, HOM 202 2/2, AWY 102 2 of 3 (no fts — totalFreeThrows 3), HOM 203 2/2
  pl(50, 'FreeThrows', A, 4, 2, 0, 101, 102, 1, 101, 203, { fts: '1/2', tot: 2 }), pl(51, 'FreeThrows', H, 4, 1, 30, 101, 104, 2, 202, 102, { fts: '2/2', tot: 2 }),
  pl(52, 'FreeThrows', A, 4, 0, 20, 103, 104, 2, 102, 204, { tot: 3 }), pl(53, 'FreeThrows', H, 4, 0, 10, 103, 106, 2, 203, 101, { fts: '2/2', tot: 2 })];
const G0 = { id: 24900, sport: 'nba', status: 'final', isClosed: true, awayTeamId: A, homeTeamId: H, period: 4, awayTeamScore: 103, homeTeamScore: 106 };
// a whole game's feed (the review: a feed of Real's notable plays only — far under 100 events in regulation — keeps no ft / rb): 120 missed
// shots with no player named open the 1st (seq 1–120), the plays above follow from 1000 on (the runs' sequences with them)
const FILL = Array.from({ length: 120 }, (_, i) => pl(i + 1, 'FieldGoalMissed', i % 2 ? H : A, 1, 11 - Math.floor(i / 60), 59 - (i % 60), 0, 0, 0, null));
const feed = (g, plays, whole = true) => ({ game: g, plays: [{ sequence: 0, type: 'Period', period: 1 }, ...(whole ? FILL : []), ...plays.map(p => ({ ...p, sequence: p.sequence + 1000 }))] });
T('pbpSummary with the game\'s box: each side\'s free throws by trip — clutch made / tried, then the whole game ("1/2" in fts, else totalFreeThrows with its points; a trip naming neither left out)', () => {
  const v = S.pbpSummary(feed(G0, PLAYS), 'nba', { stats: { runs: RUNS }, playerBoxScores: BOX_PL });
  return [JSON.stringify(v?.ft) === JSON.stringify({ a: [3, 5, 7, 9], h: [4, 4, 6, 8] }), v?.ft];
});
T('…and each player who went to the line in clutch time, his side and made / tried', () => {
  const v = S.pbpSummary(feed(G0, PLAYS), 'nba', { stats: { runs: RUNS }, playerBoxScores: BOX_PL });
  return [JSON.stringify(v?.fp) === JSON.stringify({ 101: ['a', 1, 2], 102: ['a', 2, 3], 202: ['h', 2, 2], 203: ['h', 2, 2] }), v?.fp];
});
T('…Real\'s runs by who was on: [side, its points, the other\'s, the period, its bench\'s points, its bench / all sightings, the other side\'s] — a technical foul never a sighting; rk "m" by Real\'s marks', () => {
  const v = S.pbpSummary(feed(G0, PLAYS), 'nba', { stats: { runs: RUNS }, playerBoxScores: BOX_PL });
  return [JSON.stringify(v?.rb) === JSON.stringify([['a', 10, 2, 2, 10, 6, 6, 3, 4], ['h', 12, 3, 4, 0, 0, 7, 0, 3]]) && v.rk === 'm', { rb: v?.rb, rk: v?.rk }];
});
T('…a box with no runs list leaves rb out, an empty list is rb: []; no box at all, no rb (the free throws kept either way)', () => {
  const a = S.pbpSummary(feed(G0, PLAYS), 'nba', { stats: {}, playerBoxScores: BOX_PL }), b = S.pbpSummary(feed(G0, PLAYS), 'nba', { stats: { runs: [] }, playerBoxScores: BOX_PL }), c = S.pbpSummary(feed(G0, PLAYS), 'nba');
  return [a && !('rb' in a) && Array.isArray(b?.rb) && !b.rb.length && c && !('rb' in c) && !!a.ft && !!c.ft, { a: a && 'rb' in a, b: b?.rb, c: c && 'rb' in c }];
});
// men's college: no starter marks — a final goes by each side's five with the most minutes (rk 'n'); a game in play by Real's marks only (none: no rb)
const COL_PL = BOX_PL.map(b => ({ ...b, started: 0 }));
T('men\'s college, a final with no starter marks: the bench is the players outside each side\'s five with the most minutes (rk "n") — the same runs (its free throws by fts alone: the trip with only totalFreeThrows is the NBA\'s)', () => {
  const v = S.pbpSummary(feed({ ...G0, sport: 'ncaam', period: 2 }, PLAYS.map(p => ({ ...p, period: p.period <= 2 ? 1 : 2, additionalInfo: {} }))), 'ncaam', { stats: { runs: RUNS }, playerBoxScores: COL_PL });
  return [v?.rk === 'n' && JSON.stringify(v?.rb?.map(r => r.slice(0, 3).concat(r.slice(4)))) === JSON.stringify([['a', 10, 2, 10, 6, 6, 3, 4], ['h', 12, 3, 0, 0, 7, 0, 3]]) && v.ft?.a?.[3] === 6, { rk: v?.rk, rb: v?.rb, ft: v?.ft }];
});
T('…a college game in play (no marks): no rb at all — never a guess at who started; its free throws by fts alone', () => {
  const v = S.pbpSummary(feed({ ...G0, sport: 'ncaam', period: 2, status: 'inprogress', isClosed: false }, PLAYS.map(p => ({ ...p, period: p.period <= 2 ? 1 : 2, additionalInfo: {} }))), 'ncaam', { stats: { runs: RUNS }, playerBoxScores: COL_PL });
  return [v && !('rb' in v) && JSON.stringify(v.ft) === JSON.stringify({ a: [1, 2, 5, 6], h: [4, 4, 6, 8] }), { rb: v && v.rb, ft: v?.ft }];
});

// (the review) a feed of Real's notable plays only (these 25 plays, no more): its few trips and runs never pass for the game's
T('the review: a thin feed — the same plays without the rest of the game (under 100 events in regulation) — keeps no ft, fp or rb', () => {
  const v = S.pbpSummary(feed(G0, PLAYS, false), 'nba', { stats: { runs: RUNS }, playerBoxScores: BOX_PL });
  return [v && v.S && !('ft' in v) && !('fp' in v) && !('rb' in v), { ft: v?.ft, rb: v?.rb }];
});
T('(guard) …a game in play in its 1st quarter (no part played yet to ask) keeps its free throws', () => {
  const v = S.pbpSummary(feed({ ...G0, status: 'inprogress', isClosed: false, period: 1 }, PLAYS.filter(p => p.period === 1), false), 'nba', null);
  return [!!v?.ft && v.ft.a[3] === 2, v?.ft];
});

/* ============================================================ 2. the sections */
const metaRow = (id, t, home, us, them, ago, opp) => watch({ id, sport: 'nba', season: 2027, status: 'final', isClosed: true, dateTime: days(ago), homeTeamId: home ? t : opp, awayTeamId: home ? opp : t,
  homeTeamScore: home ? us : them, awayTeamScore: home ? them : us, homeTeam: home ? TM[t] : { id: opp, key: 'O' + opp }, awayTeam: home ? { id: opp, key: 'O' + opp } : TM[t], pointSpread: -6.5, overUnder: 221.5, awayMoneyline: 150, homeMoneyline: -170 });
const sideS = (fga, to, ftt, pts) => ({ fga, tpa: fga.map(x => Math.round(x / 3)), fgm: fga.map(x => Math.round(x / 2)), tpm: [3, 3, 3, 3], ftt, ftp: ftt.map(x => 2 * x - 2), pts, c: { Turnover: to }, v: {} });
const SM = (a, h, sa, sh, x = {}) => ({ a, h, P: 4, ended: true, S: { a: sa, h: sh }, x: { a: x.xa || {}, h: x.xh || {} }, ...(x.more || {}) });
const tbox = (tid, o) => ({ teamId: tid, statValues: sv(o) });
// AWY's six (501–503 away, 504–506 home): both sides 22 shots, 3 turnovers, 5 trips a quarter; the 4th 18 shots within 10 after three (501, 502, 504), 14 at 15+ (503, 505, 506)
// Real's box: each side 84 shots, 10 offensive boards, 25 free throws tried; AWY 14 turnovers in 501–503, 10 after, its opponents 12 → 98 or 96 possessions a game, 97 on average
const close = id => [501, 502, 504].includes(id);
const pbp = {}, deep = {}, metas = [];
for (const [i, id] of [501, 502, 503, 504, 505, 506].entries()) {
  const away = id <= 503, opp = 900 + id, f4 = close(id) ? 18 : 14, mine = close(id) ? [25, 25, 25, 25] : [30, 30, 30, 20], theirs = close(id) ? [25, 25, 25, 25] : [24, 24, 24, 30];
  const sMine = sideS([22, 22, 22, f4], [3, 3, 3, 3], [5, 5, 5, 5], mine), sOpp = sideS([22, 22, 22, f4], [3, 3, 3, 3], [5, 5, 5, 5], theirs);
  const xMine = id <= 504 ? { cl: [4, 2, 1, 0, 3, 7, 1, 12] } : {}, xOpp = id <= 504 ? { cl: [3, 1, 0, 0, 2, 4, 0, 9] } : {};
  const ft = id <= 503 ? { [away ? 'a' : 'h']: [3, 5, 15, 20], [away ? 'h' : 'a']: [4, 4, 14, 18] } : null;
  const s = away ? 'a' : 'h', o = away ? 'h' : 'a';
  pbp[id] = SM(away ? A : opp, away ? opp : A, away ? sMine : sOpp, away ? sOpp : sMine, { xa: away ? xMine : xOpp, xh: away ? xOpp : xMine,
    more: { ...(id <= 504 ? { clp: { 101: [5, 2, 6], 102: [2, 1, 2] } } : {}), ...(ft ? { ft, fp: { 101: [s, 2, 3] } } : {}), ...(id <= 503 ? { rb: [[s, 10, 2, 2, 10, 6, 6, 3, 4], [o, 12, 3, 4, 0, 0, 7, 0, 3]], rk: 'm' } : {}) } });
  const hiTo = id <= 503, me = tbox(A, { fg: '40/84', '3fg': '10/28', fts: '19/25', oreb: 10, dreb: 30, to: hiTo ? 14 : 10, fbp: 12, pot: 15 }), op = tbox(opp, { fg: '40/84', '3fg': '10/28', fts: '19/25', oreb: 10, dreb: 30, to: 12, fbp: hiTo ? 18 : 10, pot: hiTo ? 20 : 12 });
  const runs = [{ start: { sequence: 10 }, end: { sequence: 20 }, displayTime: '5:00 Q2 - 1:00 Q2', awayTeamScore: { diff: away ? 10 : 2 }, homeTeamScore: { diff: away ? 2 : 10 } }, { start: { sequence: 30 }, end: { sequence: 40 }, displayTime: '6:00 Q4 - 2:00 Q4', awayTeamScore: { diff: away ? 3 : 12 }, homeTeamScore: { diff: away ? 12 : 3 } }];
  if (id === 506) runs.push({ start: { sequence: 50 }, end: { sequence: 60 }, displayTime: '8:00 Q3 - 1:00 Q3', awayTeamScore: { diff: 8 }, homeTeamScore: { diff: 21 } });
  deep[id] = { gameBoxScore: { teamBoxScores: away ? [me, op] : [op, me] }, playerBoxScores: [], stats: { runs } };
  metas.push(metaRow(id, A, !away, 110, 110, i + 1, opp));
}
// HOM's six (601–606, home): even quarters, 30 events a quarter a side, every margin level; Real's box 100 possessions; fast breaks 8 (allows 6), off turnovers 10 (allows 14)
for (const [i, id] of [601, 602, 603, 604, 605, 606].entries()) {
  const opp = 950 + id, s = sideS([22, 22, 22, 22], [3, 3, 3, 3], [5, 5, 5, 5], [25, 25, 25, 25]);
  pbp[id] = SM(opp, H, s, s);
  deep[id] = { gameBoxScore: { teamBoxScores: [tbox(opp, { fg: '40/87', fts: '20/25', oreb: 10, dreb: 30, to: 12, fbp: 6, pot: 14 }), tbox(H, { fg: '40/87', fts: '20/25', oreb: 10, dreb: 30, to: 12, fbp: 8, pot: 10 })] }, playerBoxScores: [], stats: { runs: [] } };
  metas.push(metaRow(id, H, true, 105, 100, i + 1, opp));
}
// the league: 20 more games play by play with Real's runs (a bench 10-2 run each, its bench named on 4 of its 6), every trip's attempts
for (let i = 0; i < 20; i++) pbp[701 + i] = SM(800 + i, 850 + i, sideS([22, 22, 22, 22], [3, 3, 3, 3], [5, 5, 5, 5], [25, 25, 25, 25]), sideS([22, 22, 22, 22], [3, 3, 3, 3], [5, 5, 5, 5], [25, 25, 25, 25]), { more: { rb: [['a', 10, 2, 1, 6, 4, 6, 1, 4]], rk: 'm', ft: { a: [3, 4, 15, 20], h: [2, 4, 16, 20] } } });
for (let i = 0; i < 10; i++) pbp[761 + i] = SM(870 + i, 880 + i, sideS([22, 22, 22, 22], [3, 3, 3, 3], [5, 5, 5, 5], [25, 25, 25, 25]), sideS([22, 22, 22, 22], [3, 3, 3, 3], [5, 5, 5, 5], [25, 25, 25, 25])); // (10 old ones: no ft, no rb)

// the timelines (flowSummary's shape): AWY away in eight; its margin at step 14 (~6' left) and at the end of regulation; g3 level → overtime, won 9-5
const tlOf = (id, a, h, m14, mE, ago, o = {}) => { const st = []; for (let k = 0; k < 16; k++) st.push([6, 6]);
  if (m14 > 0) st[13][0] += m14; else st[13][1] -= m14; const x = mE - m14, at = o.late ? 15 : 14; if (x > 0) st[at][0] += x; else st[at][1] -= x;
  const tl = [[0, 0]]; for (let k = 0; k < 16; k++) tl.push([tl[k][0] + st[k][0], tl[k][1] + st[k][1]]);
  return { a, h, t: days(ago), lab: ['1st', '2nd', '3rd', '4th'], cum: [0, 4, 8, 12, 16].map(k => tl[k]), fin: o.fin ? o.fin(tl[16]) : tl[16], tl, fv: 1 }; };
const AW = [[3, 5], [4, -2], [2, 0, x => [x[0] + 9, x[1] + 5]], [8, 10], [7, 3], [-3, 1], [-2, -6], [0, 2]];
const sums = {}, perA = [];
AW.forEach(([m, e, fin], i) => { const id = 1001 + i; sums[id] = tlOf(id, A, 1900 + i, m, e, i + 1, { fin }); perA.push(String(id)); });
// the league's 40, the home side leading at step 14: by 1–2 (won 6 of 10), 3–5 (7 of 10), 6–8 (9 of 10), 9–12 (10 of 10); a lead lost in the last step
const LGL = [[1, 2, 6], [3, 5, 7], [6, 8, 9], [9, 12, 10]];
LGL.forEach(([lo, hi, won], b) => { for (let j = 0; j < 10; j++) { const L = lo + (j % (hi - lo + 1)), id = 2001 + 10 * b + j, w = j < won; const t = tlOf(id, 3000 + id, 4000 + id, -L, w ? -L : 1, 30, { late: true }); sums[id] = t; } });

// the key players and their season logs (newest first): 101 Ike Knox (AWY starter: back from 3 out hurt, then 2 out resting — 2 games back now),
// 102 Jon Webb (AWY bench: never a starter's return), 201 Kai Starr (HOM starter: the last 5 missed, Questionable), 203 Ari Reyes (HOM: back from 10 out)
let gid = 7000;
const lrow = (min, st, x = {}) => ({ gameId: ++gid, dateTime: days(60 - (gid - 7000)), minutes: min, seconds: 0, started: st, played: min > 0, didNotPlay: !(min > 0), injuryStatus: min > 0 ? null : 'Out', injuryBodyPart: x.bp ?? null, statValues: sv({ min, fts: x.fts || '2/2' }) });
const P_ = (n, min, st, fts) => Array.from({ length: n }, () => lrow(min, st, { fts })), M_ = (n, bp) => Array.from({ length: n }, () => lrow(0, 0, { bp }));
const old2new = rows => rows.slice().reverse();
const log101 = old2new([...P_(12, 34, 1, '8/10'), ...M_(3, 'Left Ankle Sprain'), lrow(24, 1, { fts: '8/10' }), lrow(28, 1, { fts: '8/10' }), lrow(31, 1, { fts: '8/10' }), ...P_(5, 34, 1, '8/10'), ...M_(2, 'Rest'), lrow(30, 1, { fts: '8/10' }), lrow(33, 1, { fts: '8/10' })]);
const log102 = old2new([...P_(8, 18, 0, '3/4'), ...M_(3, 'Illness'), lrow(15, 0, { fts: '3/4' }), lrow(16, 0, { fts: '3/4' }), lrow(18, 0, { fts: '3/4' }), ...P_(2, 18, 0, '3/4')]);
const log201 = old2new([...P_(10, 32, 1), ...M_(5, 'Right Knee')]);
const log203 = old2new([...P_(6, 30, 1), ...M_(10, 'Left Foot'), lrow(20, 0), lrow(24, 1), lrow(27, 1), ...P_(2, 30, 1)]);
const KEY = [{ id: 101, teamId: A, firstName: 'Ike', lastName: 'Knox' }, { id: 102, teamId: A, firstName: 'Jon', lastName: 'Webb' }, { id: 201, teamId: H, firstName: 'Kai', lastName: 'Starr' }, { id: 203, teamId: H, firstName: 'Ari', lastName: 'Reyes' }];
const FEEDS = [{ playerBoxScores: log101.slice(0, 10).map(r => r) }, { playerBoxScores: [...log102, ...P_(4, 18, 0, '10/10').map(b => ({ ...b, ls: 1 }))] /* (1.84.45: four games of last season, filled in by collect() early in a season — no part of "this season") */ }, { playerBoxScores: log201 }, { playerBoxScores: log203 }];
FEEDS[0] = { playerBoxScores: log101 }; // (his whole log: the two returns)
const PLAYERS = [{ id: 101, teamId: A, firstName: 'Ike', lastName: 'Knox', injuryStatus: null }, { id: 102, teamId: A, firstName: 'Jon', lastName: 'Webb' }, { id: 201, teamId: H, firstName: 'Kai', lastName: 'Starr', injuryStatus: 'Questionable' }, { id: 203, teamId: H, firstName: 'Ari', lastName: 'Reyes' }];

const mkD = (o = {}) => {
  const of = t => metas.filter(m => m.homeTeamId === t || m.awayTeamId === t);
  const game = { id: 24990, sport: o.sport || 'nba', season: 2027, status: o.live ? 'inprogress' : 'scheduled', dateTime: NOW.toISOString(), awayTeamId: A, homeTeamId: H, awayTeam: TM[A], homeTeam: TM[H], period: o.period ?? 0,
    timeRemainingMinutes: o.trm ?? null, timeRemainingSeconds: 0, awayTeamScore: o.score?.[0] ?? 0, homeTeamScore: o.score?.[1] ?? 0 };
  return { game, live: !!o.live, stats: o.stats || null, teamIds: [A, H], deep: o.deep ?? deep, key: o.key ?? KEY, feeds: o.feeds ?? FEEDS, players: { players: o.players ?? PLAYERS }, extra: { pastTalk: {}, pbp: o.pbp ?? pbp, ...(o.extra || {}) },
    teamData: [{ team: TM[A] }, { games: of(A) }, TM[A], { team: TM[H] }, { games: of(H) }, TM[H]], teamFeeds: [{ games: of(A) }, { games: of(H) }], flow: o.flow ?? { sched: {}, perTeam: { [A]: perA }, sums }, posts: { posts: [] }, postComments: [] };
};
const asked = d => { const L = []; S.askedReadings(d, L, { tk, sport: d.game.sport, solo: false, game: d.game, pools: {} }); return L.join('\n'); };
let PRE = '';
T('(guard) the briefing\'s asked readings run on the made-up NBA game, nothing crashed', () => { PRE = asked(mkD()); return [PRE.length > 0 && !crashed().length, crashed()]; });

// ---- PACE BY QUARTER
{
  const t = secOf(PRE, 'PACE BY QUARTER');
  // AWY: 97 possessions shared by each quarter's events — within 10 (3): 60/60/60/52 of 232 → 25.09, 21.74; 15+ (3): 60/60/60/44 of 224 → 25.98, 19.05
  T('PACE BY QUARTER: AWY\'s possessions by quarter from Real\'s box shared out by the play by play — Q1 25.5 · Q4 20.4, regulation 97.0 (6 with Real\'s box)', () => [/AWY \(its last 6 play by play\): possessions by quarter Q1 25\.5 · Q2 25\.5 · Q3 25\.5 · Q4 20\.4 \(regulation 97\.0; 6 with Real's box\)/.test(t), t.split('\n')[1]]);
  T('…the 4th by the margin after three: within 10 (3) 21.8 possessions, 15+ either way (3) 19.0 (each game\'s own possessions, 98 or 96)', () => [/the 4th within 10 after three \(3\): 21\.8 possessions · 15\+ either way \(3\): 19\.0 possessions/.test(t), t.split('\n')[1]]);
  T('…HOM 25.0 a quarter (100 possessions); the MATCHUP averages the two — Q1 25.3 · Q4 22.7, regulation ~98.5', () => [/HOM \(its last 6 play by play\): possessions by quarter Q1 25\.0 · Q2 25\.0 · Q3 25\.0 · Q4 25\.0 \(regulation 100\.0/.test(t) && /MATCHUP \(the two sides' games averaged\): Q1 25\.3 · Q2 25\.3 · Q3 25\.3 · Q4 22\.7 — regulation ~98\.5/.test(t), t.split('\n').slice(2, 4)]);
  T('…the league\'s share of regulation\'s possessions by quarter (42 games play by play); no NaN or undefined; for quarter and half totals', () => [/All NBA games on file play by play \(42\): regulation's possessions by quarter Q1 2\d% · Q2 2\d% · Q3 2\d% · Q4 2\d%/.test(t) && /for quarter and half totals and period_points/.test(t) && clean(t), t.split('\n').slice(-1)[0]]);
  // men's college: halves; no box for these games — the shares only
  const pc2 = {}; for (const [id, sm] of Object.entries(pbp)) if (+id < 700) pc2[id] = { ...sm, P: 2, S: Object.fromEntries(['a', 'h'].map(s => [s, { ...sm.S[s], fga: [sm.S[s].fga[0] + sm.S[s].fga[1], sm.S[s].fga[2] + sm.S[s].fga[3]], ftt: [10, 10], pts: [sm.S[s].pts[0] + sm.S[s].pts[1], sm.S[s].pts[2] + sm.S[s].pts[3]], c: { Turnover: [6, 6] } }])) };
  const tc = secOf(asked(mkD({ sport: 'ncaam', pbp: pc2, deep: {} })), 'PACE BY QUARTER');
  T('…men\'s college by half, and with no box the share of regulation\'s possessions only — AWY H1 53% · H2 47% (no margin split: none of its games was 15+ at the half)', () => [/AWY \(its last 6 play by play\): the share of regulation's possessions by half H1 53% · H2 47% \(no box read for enough of them to count possessions\)$/m.test(tc) && /HOM \(its last 6 play by play\): the share of regulation's possessions by half H1 50% · H2 50%/.test(tc), tc.split('\n')[1]]);
  T('(guard) …no play by play: no section', () => [!secOf(asked(mkD({ pbp: {} })), 'PACE BY QUARTER'), 'none']);
}

// ---- BENCH RUNS
{
  const t = secOf(PRE, 'BENCH RUNS');
  T('BENCH RUNS: AWY\'s Real runs in its last 6 read in full — made 1.2 a game, allowed 1.0, by quarter made 0/6/1/0, allowed 0/0/0/6, biggest made 21-8, allowed 12-3', () => [/AWY: Real's runs \(last 6 read in full\): made 1\.2 a game, allowed 1\.0 · by the quarter they began in \(Q1\/Q2\/Q3\/Q4\) made 0\/6\/1\/0, allowed 0\/0\/0\/6 · biggest made 21-8, allowed 12-3/.test(t), t.split('\n')[1]]);
  T('…who was on (3 games play by play): made 3 — 3 with its bench on; its bench scored 100% of those runs\' points · allowed 3 — 0 with its bench on, 3 with its starters', () => [/who was on \(3 games play by play; on = 60%\+ of its players named on the run's plays\): made 3 — 3 with its bench on, 0 with its starters, 0 mixed; its bench scored 100% of those runs' points · allowed 3 — 0 with its bench on, 3 with its starters/.test(t), t.split('\n')[2]]);
  T('…the league (23 games, 26 runs): the bench on for 88%, the starters 12%, the benches 56% of the runs\' points; HOM (Real lists no runs in its games: not "none") has no line', () => [/All NBA games on file play by play with Real's runs \(23, 26 runs, 1\.1 a game\): made with the bench on 88%, with the starters 12% · the benches scored 56% of the runs' points/.test(t) && !/^HOM/m.test(t) && clean(t), t.split('\n').slice(-1)[0]]);
  T('…the heading says how the bench is told (Real\'s starter marks)', () => [/the bench is the players Real didn't list as starting/.test(t), t.split('\n')[0].slice(0, 120)]);
}

// ---- CLUTCH FREE THROWS
{
  const t = secOf(PRE, 'CLUTCH FREE THROWS');
  T('the review: CLUTCH FREE THROWS no longer says how often a side gets to the line in clutch time (CLUTCH TIME, ASSISTED BASKETS & SHOT RANGE says it) — its line starts at the line\'s makes', () => [!/trips to the line a clutch game/.test(t) && /AWY \(its last 6 play by play; clutch time = the last 5 minutes or overtime within 5\): at the line in clutch time/.test(t) && !/how often it gets to the line/.test(t.split('\n')[1]), t.split('\n').slice(1, 3)]);
  T('…at the line in clutch time 9/15 (60%) against 75% in the whole of those games, its opponents 12/12 (100%) — 3 games with every trip\'s attempts, few tries said', () => [/at the line in clutch time 9\/15 \(60%\) against 75% in the whole of those games, its opponents 12\/12 \(100%\) — 3 games with every trip's attempts; few tries — the season figures below say more/.test(t), t.split('\n')[2]]);
  T('…its late ball-handlers by clutch shots, with their clutch trips and season percentage from their logs: Ike Knox 20 shots, 6/9 — 80% (176/220 in his 22 games played: a game he missed never counts); Jon Webb 8 — 75% (39/52 in 13)', () => [/its late ball-handlers \(the most clutch shots on file\): Ike Knox 20 clutch shots, 6\/9 at the line in clutch time — 80% this season \(176\/220 in 22\) · Jon Webb 8 clutch shots — 75% this season \(39\/52 in 13\)/.test(t), t.split('\n')[3]]);
  T('…the league with every trip\'s attempts (23): clutch-time free throws 65% (121/187) against 77% all game; no NaN', () => [/All NBA games on file play by play with every trip's attempts \(23\): clutch-time free throws 65% \(121\/187\) against 77% all game/.test(t) && clean(t), t.split('\n').slice(-1)[0]]);
}

// ---- (the review) thin summaries — Real's notable plays only — never stand for a game's free throws or runs
{
  const thin = {}, side = () => sideS([2, 1, 2, 3], [0, 0, 0, 0], [0, 0, 0, 1], [20, 25, 22, 30]);
  for (const [id, sm] of Object.entries(pbp)) thin[id] = +id >= 501 && +id <= 503 ? { ...sm, S: { a: side(), h: side() } } : sm;
  const txt = asked(mkD({ pbp: thin })), cft = secOf(txt, 'CLUTCH FREE THROWS'), br = secOf(txt, 'BENCH RUNS');
  T('the review: AWY\'s three summaries with ft / rb made thin — CLUTCH FREE THROWS has no "at the line in clutch time" for AWY (3 whole games left: under 4)', () => [!/^AWY/m.test(cft) && !/9\/15/.test(cft), cft.split('\n').filter(l => /^AWY|at the line/.test(l))]);
  T('…and BENCH RUNS no "who was on" for AWY (its Real runs from the games read in full kept)', () => [!/who was on \(/.test(br) && /AWY: Real's runs \(last 6 read in full\)/.test(br), br.split('\n').filter(l => /who was on|^AWY/.test(l))]);
  const thinL = {}; for (const [id, sm] of Object.entries(pbp)) thinL[id] = +id >= 701 ? { ...sm, S: { a: side(), h: side() } } : sm;
  const tl = asked(mkD({ pbp: thinL }));
  T('…the league\'s thin summaries: no league line in BENCH RUNS or CLUTCH FREE THROWS (PACE BY QUARTER drops them too)', () => [!/All NBA games on file play by play with Real's runs/.test(secOf(tl, 'BENCH RUNS')) && !/All NBA games on file play by play with every trip's attempts/.test(secOf(tl, 'CLUTCH FREE THROWS')) && !/All NBA games on file play by play \(/.test(secOf(tl, 'PACE BY QUARTER')), [secOf(tl, 'BENCH RUNS').split('\n').slice(-1)[0], secOf(tl, 'CLUTCH FREE THROWS').split('\n').slice(-1)[0]]]);
}

// ---- LEAD PROTECTION IN CLUTCH
{
  const t = secOf(PRE, 'LEAD PROTECTION IN CLUTCH');
  T('LEAD PROTECTION IN CLUTCH: AWY up 1–5 with ~6\' left in 3 — won 2 (1 to overtime, won), the margin −2.0 from there; up 6–10 in 2 won 2, −1.0; down 1–5 in 2 won 1, +0.0', () => [/AWY \(last 8 minute by minute, with ~6\.0' left\): up 1–5 in 3: won 2 of 3 \(1 to overtime, 1 of them won\), the margin -2\.0 from there to the end of regulation · up 6–10 in 2: won 2 of 2, the margin -1\.0 from there to the end of regulation · down 1–5 in 2: won 1 of 2, the margin \+0\.0 from there to the end of regulation/.test(t), t.split('\n')[1]]);
  T('…the league\'s leaders by the lead then (47 with a leader): 1–2 67% (12), 3–5 62% (13), 6–8 92% (12), 9–12 100% (10)', () => [/All NBA games on file \(47 with a leader at ~6\.0' left\): the leader won, by its lead then — 1–2 67% \(12; [^)]*\), 3–5 62% \(13; [^)]*\), 6–8 92% \(12; [^)]*\), 9–12 100% \(10; [^)]*\)/.test(t) && clean(t), t.split('\n').slice(-1)[0]]);
  const lv = secOf(asked(mkD({ live: true, period: 4, trm: 4, score: [100, 104] })), 'LEAD PROTECTION IN CLUTCH');
  T('…live, HOM up 4 with ~4\' left: the league\'s leaders by 3–5 with ~3\' left (step 15) won 75% (12)', () => [/TONIGHT: HOM up 4 with ~4\.0' of regulation left — the league's leaders by 3–5 with ~3\.0' left won 75% \(12\)/.test(lv), lv.split('\n').slice(-1)[0]]);
  T('(guard) …a coarse or missing timeline: no section', () => [!secOf(asked(mkD({ flow: { sched: {}, perTeam: {}, sums: {} } })), 'LEAD PROTECTION IN CLUTCH'), 'none']);
}

// ---- TRANSITION DEFENSE
{
  const t = secOf(PRE, 'TRANSITION DEFENSE');
  T('TRANSITION DEFENSE: AWY allows 14.0 fast-break points (the middle half 10–18; 13% of the points it allows), its own 12.0', () => [/AWY \(last 6 read in full\): fast-break points allowed 14\.0 a game \(the middle half 10–18; 13% of the points it allows\), its own 12\.0/.test(t), t.split('\n')[1]]);
  T('…points off its turnovers allowed 16.0 — 1.33 a turnover on 12.0; 18.0 allowed in its 3 games with more than 12 turnovers, 10.0 in the other 3', () => [/points off its turnovers allowed 16\.0 — 1\.33 a turnover, on 12\.0 turnovers a game · fast-break points allowed in its 3 games with more than 12 turnovers 18\.0, in the other 3 10\.0/.test(t), t.split('\n')[1]]);
  T('…the MATCHUP: fast-break points AWY ~9.0, HOM ~11.0 · off turnovers AWY ~14.5, HOM ~13.0; the games read here (24 team games)', () => [/MATCHUP \(its own against the other side's allowed, averaged\): fast-break points AWY ~9\.0, HOM ~11\.0 · points off turnovers AWY ~14\.5, HOM ~13\.0/.test(t) && /All the games read in full here \(24 team games\)/.test(t) && clean(t), t.split('\n').slice(3)]);
  const z = {}; for (const [id, f] of Object.entries(deep)) z[id] = { ...f, gameBoxScore: { teamBoxScores: f.gameBoxScore.teamBoxScores.map(b => ({ ...b, statValues: b.statValues.map(q => (q.label === 'fbp' || q.label === 'pot' ? { ...q, value: 0 } : q)) })) } };
  T('(guard) …a box that lists fast-break points and points off turnovers as 0 (college): no section', () => [!secOf(asked(mkD({ sport: 'ncaam', deep: z })), 'TRANSITION DEFENSE'), 'none']);
  const lv = secOf(asked(mkD({ live: true, period: 2, trm: 0, score: [50, 52], stats: { gameBoxScore: { teamBoxScores: [tbox(A, { fg: '20/40', fbp: 9, pot: 7, to: 6 }), tbox(H, { fg: '20/40', fbp: 4, pot: 8, to: 5 })] }, playerBoxScores: [] } })), 'TRANSITION DEFENSE');
  T('…live at the half: tonight\'s so far against each defence\'s usual by now (HOM allows 6 a game → 3.0 for AWY, AWY 14 → 7.0 for HOM)', () => [/TONIGHT so far \(24\.0 of 48 min\): fast-break points AWY 9, HOM 4 · points off turnovers AWY 7, HOM 8 — at each defence's usual fast-break points allowed, ~3\.0 for AWY and ~7\.0 for HOM by now/.test(lv), lv.split('\n').slice(-1)[0]]);
}

// ---- MINUTES FOR RETURNING STARTERS
{
  const t = secOf(PRE, 'MINUTES FOR RETURNING STARTERS');
  // returns: 101 after 3 (hurt) 24/28/31 of 34; 101 after 2 (rest) 30/33 of 287/9; 203 after 10 (hurt) 20/24/27 of 30 — 102 was never a starter
  T('MINUTES FOR RETURNING STARTERS: 3 starters\' returns (the bench player\'s left out) — missed 2–3 (2): 82%, 93%, 91%, started 2 of 2 · missed 10+ (1): 67%, 80%, 90%, started 0 of 1', () => [/Starters' returns in the key players' logs \([^)]*; 3 — few, read loosely\): missed 2–3 \(2\): first game back 82% of his minutes before, the second 93%, the third 91% · started 2 of 2 on return · missed 10\+ \(1\): first game back 67% of his minutes before, the second 80%, the third 90% · started 0 of 1 on return/.test(t), t.split('\n')[1]]);
  T('…hurt (2) against other absences (1): 69% / 81% / 91% against 94% / 103%', () => [/hurt \(Real names the injury on the games he missed — 2\): first game back 69% of his minutes before, the second 81%, the third 91% · started 1 of 2 on return · other absences \(1\): first game back 94% of his minutes before, the second 103% · started 1 of 1 on return/.test(t), t.split('\n')[2]]);
  T('…the recent returns, each player\'s (Ike Knox after 2 out — 30, 33 against 32; Ari Reyes after 10 out (Left Foot) — 20, 24, 27 against 30, started 2 of 3)', () => [/Ike Knox \(AWY\): back on \w{3} \d+ after 2 out — 30, 33 minutes against 32 before, started 2 of 2/.test(t) && /Ari Reyes \(HOM\): back on \w{3} \d+ after 10 out \(Left Foot\) — 20, 24, 27 minutes against 30 before, started 2 of 3/.test(t) && !/Jon Webb/.test(t), t.split('\n').slice(3)]);
  // (the review) one minutes figure for tonight, said once: RETURN FROM TIME OFF's; here only the row for the absence's length, as a share,
  // and only where that row holds 3+ returns — Kai Starr out 5 (the 4–9 row: none here) and Ike Knox back after 2 (the 2–3 row: 2) get none
  T('the review: no TONIGHT line here gives a minutes figure, and none from "the starters\' returns together" — a row of 3+ returns of his absence\'s length only (none in this game)', () => [!/TONIGHT/.test(t) && !/~\d+ of his/.test(t), t.split('\n').filter(l => /TONIGHT/.test(l))]);
  // Cal Ortiz (HOM, 204): three returns from 4, 5 and 6 out (21, 24, 27 of his 30, a start each time), then out 4 and back once
  const old204 = old2new([...P_(12, 30, 1), ...M_(4, 'Left Hamstring'), lrow(21, 1), lrow(24, 1), lrow(27, 1), ...P_(12, 30, 1), ...M_(5, 'Left Hamstring'), lrow(21, 1), lrow(24, 1), lrow(27, 1),
    ...P_(12, 30, 1), ...M_(6, 'Left Hamstring'), lrow(21, 1), lrow(24, 1), lrow(27, 1), ...P_(12, 30, 1), ...M_(4, 'Left Hamstring'), lrow(21, 1)]);
  const K2 = [...KEY, { id: 204, teamId: H, firstName: 'Cal', lastName: 'Ortiz' }], F2 = [...FEEDS, { playerBoxScores: old204 }], PL2 = st => PLAYERS.map(q => (q.id === 201 ? { ...q, injuryStatus: st } : q)).concat([{ id: 204, teamId: H, firstName: 'Cal', lastName: 'Ortiz' }]);
  const t2 = secOf(asked(mkD({ key: K2, feeds: F2, players: PL2('Questionable') })), 'MINUTES FOR RETURNING STARTERS');
  T('…with a 4–9 row of 4 returns: Kai Starr (out 5, Questionable) — "starters back from 4–9 out (4 returns) ran 70% of their minutes before in the first game back"; Cal Ortiz 1 game back after 4 — 80% in game 2 back', () => [/TONIGHT Kai Starr \(HOM\) has missed the last 5 \(Right Knee\) — listed Questionable: if he plays, starters back from 4–9 out \(4 returns\) ran 70% of their minutes before in the first game back/.test(t2) && /TONIGHT Cal Ortiz \(HOM\) is 1 game back after 4 out: starters back from 4–9 out \(4 returns\) ran 80% of their minutes before in game 2 back/.test(t2) && !/TONIGHT Ike Knox/.test(t2) && /missed 4–9 \(4\): first game back 70% of his minutes before, the second 80%, the third 90% · started 4 of 4 on return/.test(t2), t2.split('\n').filter(l => /TONIGHT|4–9/.test(l))]);
  T('…Kai Starr listed Doubtful: no TONIGHT line (askedOut — he is out, as RETURN FROM TIME OFF has him)', () => { const t3 = secOf(asked(mkD({ key: K2, feeds: F2, players: PL2('Doubtful') })), 'MINUTES FOR RETURNING STARTERS'); return [!/TONIGHT Kai Starr/.test(t3) && /TONIGHT Cal Ortiz/.test(t3), t3.split('\n').filter(l => /TONIGHT/.test(l))]; });
  const lv = secOf(asked(mkD({ key: K2, feeds: F2, players: PL2('Questionable'), live: true, period: 2, trm: 3, score: [40, 44], stats: { gameBoxScore: { teamBoxScores: [] }, playerBoxScores: [{ playerId: 204, teamId: H, minutes: 14, seconds: 0, started: 1, statValues: sv({ min: 14 }), player: { id: 204 } }] } })), 'MINUTES FOR RETURNING STARTERS');
  T('…in-game, a player on tonight\'s box has no TONIGHT line (MINUTES FROM HERE sets MIN); one not on it keeps his', () => [!/TONIGHT Cal Ortiz/.test(lv) && /TONIGHT Kai Starr/.test(lv), lv.split('\n').filter(l => /TONIGHT/.test(l))]);
  // (the review) college: Real's logs mark a start on a few games only — marks are read only in the NBA and WNBA (startKnown's rule)
  const colLog = mark => old2new([...P_(9, 32, 0), lrow(32, mark ? 1 : 0), ...M_(3, 'Left Ankle Sprain'), lrow(22, 0), lrow(27, 0), lrow(30, 0), ...P_(2, 32, 0)]);
  const tc = mark => secOf(asked(mkD({ sport: 'ncaaw', key: [KEY[0]], feeds: [{ playerBoxScores: colLog(mark) }], players: [PLAYERS[0]] })), 'MINUTES FOR RETURNING STARTERS');
  T('the review: a women\'s college starter (32 minutes) whose log marks one start in 15 is a starter by his minutes, as with none — and no "started k of n" from marks Real keeps on a few games', () => { const a = tc(true), b = tc(false); return [/missed 2–3 \(1\): first game back 69% of his minutes before/.test(a) && /Ike Knox \(AWY\): back on/.test(a) && !/started/.test(a.split('\n').slice(2).join('\n')) && a.replace(/back on \w+ \d+/, '') === b.replace(/back on \w+ \d+/, ''), a.split('\n').slice(2)]; });
  T('(guard) …no key players\' logs: no section', () => [!secOf(asked(mkD({ key: [], feeds: [] })), 'MINUTES FOR RETURNING STARTERS'), 'none']);
}

// ---- live: tonight's runs, clutch free throws and pace from tonight's play by play
{
  const now = SM(A, H, sideS([22, 22, 22, 10], [3, 3, 3, 1], [5, 5, 5, 3], [25, 25, 25, 12]), sideS([22, 22, 22, 10], [3, 3, 3, 1], [5, 5, 5, 3], [25, 25, 25, 14]),
    { more: { ended: false, rb: [['a', 10, 2, 2, 10, 6, 6, 3, 4]], rk: 'm', ft: { a: [3, 4, 15, 18], h: [1, 2, 10, 12] }, fp: { 101: ['a', 3, 4], 201: ['h', 1, 2] } } });
  now.ended = false;
  const lb = { gameBoxScore: { teamBoxScores: [tbox(A, { fg: '35/76', fts: '15/18', oreb: 9, to: 10, fbp: 10, pot: 12 }), tbox(H, { fg: '35/76', fts: '10/12', oreb: 9, to: 10, fbp: 8, pot: 11 })] }, playerBoxScores: [], stats: { runs: [] } };
  const txt = asked(mkD({ live: true, period: 4, trm: 4, score: [87, 89], stats: lb, extra: { pbpNow: now } }));
  T('live: BENCH RUNS says tonight\'s runs and who was on — "AWY 10-2 in the 2nd — its bench on, its bench 10 of the 10; the other side with its bench on"', () => [/TONIGHT \(Real's runs so far\): AWY 10-2 in the 2nd — its bench on, its bench 10 of the 10; the other side with its bench on/.test(secOf(txt, 'BENCH RUNS')), secOf(txt, 'BENCH RUNS').split('\n').slice(-1)[0]]);
  T('…CLUTCH FREE THROWS tonight in clutch time so far: AWY 3/4, HOM 1/2 (Ike Knox 3/4, Kai Starr 1/2)', () => [/TONIGHT in clutch time so far: at the line AWY 3\/4, HOM 1\/2 \(Ike Knox 3\/4, Kai Starr 1\/2\)/.test(secOf(txt, 'CLUTCH FREE THROWS')), secOf(txt, 'CLUTCH FREE THROWS').split('\n').slice(-1)[0]]);
  // possessions so far: (76 − 9 + 10 + 0.44 × 18 + 76 − 9 + 10 + 0.44 × 12) / 2 = 83.6; the 4th's events 28 of 208
  T('…PACE BY QUARTER tonight so far: 83.6 possessions shared by the quarters\' events (the 4th so far 11.3)', () => [/TONIGHT so far \(44\.0 of 48 min\): 83\.6 possessions — Q1 24\.1 · Q2 24\.1 · Q3 24\.1 · Q4 11\.3 so far/.test(secOf(txt, 'PACE BY QUARTER')), secOf(txt, 'PACE BY QUARTER').split('\n').slice(-1)[0]]);
  T('(guard) …and nothing crashed', () => [!crashed().length, crashed()]);
}

/* ============================================================ 3. the prompt and the asks */
T('the review: READING_SYSTEM says LEAD PROTECTION IN CLUTCH reads ~5–6 minutes left (6:00 in the NBA), CLUTCH FREE THROWS no trips, and RETURN FROM TIME OFF\'s tonight figure is the start for MIN', () => { const r = String(S.READING_SYSTEM || ''), seg = r.slice(Math.max(0, r.indexOf('Also (1.68.0 j)'))); return [r.includes('Also (1.68.0 j)') && /leads of 1–5 and 6–10 with ~5–6 minutes left/.test(seg) && !/CLUTCH FREE THROWS \(trips/.test(seg) && /RETURN FROM TIME OFF's tonight figure is the start, this section's row for the absence's length moves it/.test(seg), seg.slice(0, 0) || 'see READING_SYSTEM']; });
T('READING_SYSTEM\'s basketball bullet names all six, each a lean on the base and what it is for', () => {
  const r = String(S.READING_SYSTEM || ''), i = r.indexOf('Also (1.68.0 j): PACE BY QUARTER'), seg = i >= 0 ? r.slice(i, i + 3000) : '';
  return [i > 0 && ['BENCH RUNS', 'CLUTCH FREE THROWS', 'LEAD PROTECTION IN CLUTCH', 'TRANSITION DEFENSE', 'MINUTES FOR RETURNING STARTERS'].every(n => seg.includes(n)) && /a lean on the base the SCORING MODEL, PACE & EFFICIENCY and MINUTES WATCH set — never the base itself/.test(seg) && !/\bodds\b|\bprices?\b/i.test(seg), seg.slice(0, 200)];
});
T('FIX_BUILT_V is 12 and every section the six rows name is a heading the briefing writes', () => [S.FIX_BUILT_V >= 12 /* (1.69.0 made it 13) */ && ['PACE BY QUARTER', 'BENCH RUNS', 'CLUTCH FREE THROWS', 'LEAD PROTECTION IN CLUTCH', 'TRANSITION DEFENSE', 'MINUTES FOR RETURNING STARTERS'].every(n => S.FIX_BUILT.some(b => b.to === n && b.since === 12) && SRC.includes(`\\n# ${n} (`)), S.FIX_BUILT_V]);
T('the asks under them find their section (the names the reviews asked under, in any basketball league; TRANSITION DEFENSE in the NBA only)', () => {
  const ok = [['nba', 'PACE BY QUARTER', 'PACE BY QUARTER'], ['ncaam', 'POSSESSIONS BY HALF', 'PACE BY QUARTER'], ['wnba', 'BENCH RUNS', 'BENCH RUNS'], ['nba', 'CLUTCH FT%', 'CLUTCH FREE THROWS'], ['ncaaw', 'CLUTCH LEAD PROTECTION', 'LEAD PROTECTION IN CLUTCH'],
    ['nba', 'TRANSITION DEFENSE', 'TRANSITION DEFENSE'], ['nba', 'MINUTES PROJECTION AFTER INJURY', 'MINUTES FOR RETURNING STARTERS'], ['nba', 'INJURY MINUTES PROJECTION', 'MINUTES FOR RETURNING STARTERS']];
  const no = [['ncaam', 'TRANSITION DEFENSE'], ['wnba', 'TRANSITION DEFENSE'], ['nhl', 'BENCH RUNS'], ['nfl', 'PACE BY QUARTER']];
  const bad = ok.filter(([sp, n, to]) => S.fixCover(n, sp) !== to).map(x => x.join(' ')).concat(no.filter(([sp, n]) => S.fixCover(n, sp)).map(x => x.join(' ') + ' (covered)'));
  return [!bad.length, bad];
});
T('the review: READINGS.md lists TRANSITION DEFENSE for the NBA and WNBA only — college boxes list fast-break points as 0, so the section never shows there', () => {
  const md = fs.readFileSync(process.env.RP_READINGS_MD || path.join(__dirname, '..', 'READINGS.md'), 'utf8'), tab = n => { const i = md.indexOf('\n## ' + n + '\n'); if (i < 0) return ''; const j = md.indexOf('\n## ', i + 4); return md.slice(i, j < 0 ? undefined : j); };
  const has = n => /\| \*\*NEW 1\.68\*\* TRANSITION DEFENSE/.test(tab(n));
  return [has('NBA') && has('WNBA') && !has("Men's college basketball") && !has("Women's college basketball") && /NEW 1\.68\*\* PACE BY QUARTER/.test(tab("Men's college basketball")), ['NBA', 'WNBA', "Men's college basketball", "Women's college basketball"].map(n => `${n}: ${has(n)}`)];
});
T('(guard) no odds field of the listed games was read while the sections were made', () => [!oddsRead.size, [...oddsRead]]);
done();
