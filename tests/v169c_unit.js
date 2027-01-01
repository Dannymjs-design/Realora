// 1.69.0 (c) — basketball (NBA, WNBA, men's and women's college): the markets the panel could not follow, settle or key, and the
// briefing sections the reviews of the v1.68.0 report asked for. Markets: a player's attempts (3-point, field-goal, free-throw tries —
// Real's made / tried columns), every sum of points, rebounds, assists, steals and blocks in any wording (PSUM), 2-point field goals
// (TWO_PT: field goals less threes), a team's offensive / defensive rebounds, field goals made, 3-point / field-goal / free-throw tries,
// points in the paint, fast-break, second-chance points and points off turnovers (their own columns), bench points (BENCH_ALTS: from the
// players Real doesn't mark as starters), 2-point field goals (TWO_ALTS / TWO_ATT); a market about a count that is not the score — the
// largest lead, lead changes, times tied — never followed as the score, nor a "first N minutes" one as the whole game; a college box's
// fast-break / paint / second-chance / off-turnover points listed as 0 read as unread (NIL_TEAM). The sections: LEAD-PROTECTION PACE,
// FIRST-HALF CEILING, ASSIST RATE ON MADE SHOTS, USAGE WITH A STAR OUT, STARTERS WHEN BEHIND, LATE THREES & THE LINE, THREE-POINT VOLUME,
// POSSESSION ENDINGS, and RUNS & BIG QUARTERS, BLOWOUTS & DROUGHTS, LATE LEADS & OVERTIME, FOULS & FREE THROWS FOR AND AGAINST and
// OFFENSIVE REBOUND RATE deeper; READING_SYSTEM's basketball bullet; FIX_BUILT's rows at 13 (FIX_BUILT_V 13: the merge bumped it once).
// Every number is worked out by hand from made-up data shaped like Real's answers; the listed games carry odds fields in a Proxy that
// records any read. Plain Node, the real script through tests/_script.js.
//   node tests/v169c_unit.js            (RP_FILE=<another copy of the script> runs it against that copy — every check not marked
//   "(guard)" fails on 1.68.0, `git show 54c95dd:real-predictor.user.js`; a name the copy lacks makes its checks fail, never the file stop)
'use strict';
process.env.TZ = 'UTC';
const fs = require('fs'), path = require('path');
const { load: load0, check, done } = require('./_script');
const FILE = process.env.RP_FILE || undefined;
const SRC = fs.readFileSync(FILE || path.join(__dirname, '..', 'real-predictor.user.js'), 'utf8');
const has = n => new RegExp(`(?:function\\*?|const|let|var)\\s+${n}\\b`).test(SRC);
const load = (names, store = {}, opts = {}) => load0(names.filter(n => has(n.replace(/^~/, ''))), store, { ...opts, ...(FILE ? { file: FILE } : {}) });
const T = (what, f) => { let r; try { r = f(); } catch (e) { return check(what, false, `threw: ${e && e.message}`); } check(what, !!r[0], r[1]); };
const sv = o => Object.entries(o).map(([label, value]) => ({ label, value: String(value) }));
const secOf = (txt, name) => { const i = txt.indexOf('\n# ' + name + ' ('); if (i < 0) return ''; const j = txt.indexOf('\n# ', i + 3); return txt.slice(i, j < 0 ? undefined : j); };
const clean = t => !!t && !/NaN|Infinity|undefined|\[object|null/.test(t);
const ODDS = /spread|overunder|moneyline|odds|price/i, oddsRead = new Set();
const watch = o => new Proxy(o, { get(t, k) { if (typeof k === 'string' && ODDS.test(k)) oddsRead.add(k); return t[k]; } });

const S = load(['askedReadings', 'trackPick', 'cur', 'betOf', 'settings', 'propValue', 'READING_SYSTEM', 'FIX_BUILT', 'FIX_BUILT_V', 'fixCover', 'diag', 'teamStatAlts', 'TEAM_STATS', 'TWO_PT', 'playReadings'], { settings: { minConf: 60 } });
const crashed = () => Object.values(S.diag?.items || {}).filter(it => /crashed|could not be read/i.test(it.kind)).map(it => `${it.kind}: ${it.detail}`);

/* ============================================================ 1. the markets */
const NB = { a: ['SAS', 'San Antonio Spurs', 'Spurs'], h: ['BOS', 'Boston Celtics', 'Celtics'] };
const gm = (sport, st, a, h, per, m) => ({ id: 25123, sport, season: 2027, status: st, isClosed: st === 'final', period: per, periodName: String(per), timeRemainingMinutes: m, timeRemainingSeconds: 0, awayTeamScore: a, homeTeamScore: h,
  awayTeamId: 1, homeTeamId: 2, awayTeam: { key: 'SAS', name: 'Spurs' }, homeTeam: { key: 'BOS', name: 'Celtics' }, dateTime: new Date(Date.now() - 2 * 3600e3).toISOString() });
const recOf = sport => ({ sport, label: 'SAS @ BOS', kind: 'pre', at: Date.now() - 3 * 3600e3, frac: 1, fracRaw: 1, names: NB, pred: { projected_points: { away: 110, home: 116 }, team_picks: [], player_props: [] } });
// Real's team box (SAS 1, BOS 2): made / tried pairs, offensive / defensive boards, paint, fast-break, second-chance points, off turnovers
const TB = [{ teamId: 1, statValues: sv({ fg: '30/70', '3fg': '10/30', fts: '12/15', oreb: 8, dreb: 25, reb: 33, ast: 20, stl: 6, blk: 4, to: 10, pf: 15, fbp: 12, pot: 14, pip: 40, scp: 9 }) },
  { teamId: 2, statValues: sv({ fg: '32/68', '3fg': '12/33', fts: '14/18', oreb: 7, dreb: 28, reb: 35, ast: 22, stl: 5, blk: 3, to: 12, pf: 14, fbp: 10, pot: 12, pip: 44, scp: 8 }) }];
const pr = (id, tid, st, pts, x = {}) => ({ playerId: id, teamId: tid, minutes: x.min ?? 25, seconds: 0, started: st, player: { id, firstName: x.fn || 'P', lastName: x.ln || 'L' + id },
  statValues: sv({ min: `${x.min ?? 25}:00`, pts, reb: x.reb ?? 4, oreb: x.oreb ?? 1, dreb: x.dreb ?? 3, ast: x.ast ?? 2, stl: x.stl ?? 1, blk: x.blk ?? 0, to: 1, pf: 2, fg: x.fg || '4/9', '3fg': x['3fg'] || '1/3', fts: x.fts || '1/2', '+/-': 0 }) });
// Wembanyama: 18 points, 9 boards, 3 assists, 1 steal, 4 blocks; 7 of 14 from the field, 2 of 6 from three, 2 of 3 at the line
const WEMBY = pr(11, 1, 1, 18, { fn: 'Victor', ln: 'Wembanyama', reb: 9, oreb: 3, dreb: 6, ast: 3, stl: 1, blk: 4, fg: '7/14', '3fg': '2/6', fts: '2/3' });
// SAS's starters 11–15 (Real's marks), its bench 16–18: 9 + 8 + 7 = 24 bench points; BOS's five 21–25, bench 26–27: 6 + 5 = 11
const PB = [WEMBY, pr(12, 1, 1, 15), pr(13, 1, 1, 12), pr(14, 1, 1, 10), pr(15, 1, 1, 8), pr(16, 1, 0, 9), pr(17, 1, 0, 8), pr(18, 1, 0, 7),
  pr(21, 2, 1, 20), pr(22, 2, 1, 18), pr(23, 2, 1, 16), pr(24, 2, 1, 14), pr(25, 2, 1, 12), pr(26, 2, 0, 6), pr(27, 2, 0, 5)];
const tp = (sport, t, game, prop, tb = TB, pb = PB) => { Object.assign(S.cur, { game, sport, key: `${sport}:25123`, livePeriods: null, liveBox: pb, liveTeamBox: tb, liveInjuries: [], liveStats: { gameBoxScore: { teamBoxScores: tb } } });
  return S.trackPick({ confidence: 70, reason: '', ...t }, prop, recOf(sport), game, pb); };
const FIN = gm('nba', 'final', 101, 106, 4, 0), LIVE = gm('nba', 'inprogress', 60, 62, 3, 6);
const team = (market, pick, tm, counts) => ({ market, pick, team: tm, counts, projection: 20 });
const fin = (t, sport = 'nba', tb, pb) => { const r = tp(sport, t, sport === 'nba' ? FIN : { ...FIN, sport }, false, tb, pb); return r ? `${r.done || ''} ${r.txt || ''}` : 'NULL'; };
const keyOf = (t, prop = false) => { const b = S.betOf(t, prop, false, NB, 'nba'); return b ? b.k || b.key || JSON.stringify(b) : 'none'; };

T('a team\'s offensive and defensive rebounds are their own columns — "SAS Offensive Rebounds Over 9.5" lost with 8 (1.68.0 read every rebound, 33); the game\'s 15', () => {
  const a = fin(team('SAS Offensive Rebounds', 'Over 9.5', 'SAS', 'rebounds')), b = fin(team('SAS Defensive Rebounds', 'Over 30.5', 'SAS', 'rebounds')), c = fin(team('Total Offensive Rebounds', 'Over 13.5', 'game', 'rebounds'));
  return [/^lost finished with 8 offensive rebounds/.test(a) && /^lost finished with 25 defensive rebounds/.test(b) && /^won finished with 15 offensive rebounds/.test(c), [a, b, c]];
});
T('…field goals made are the box\'s made field goals, never the score — SAS 30, the game 62 ("Field Goals Made" read as SAS\'s points before)', () => {
  const a = fin(team('SAS Field Goals Made', 'Over 40.5', 'SAS', 'other')), b = fin(team('Total Field Goals Made', 'Over 80.5', 'game', 'other'));
  return [/^lost finished with 30 field goals/.test(a) && /^lost finished with 62 field goals/.test(b), [a, b]];
});
T('…tries are the second number of Real\'s made / tried column: SAS 3-point tries 30, the game\'s 63, SAS\'s free-throw tries 15 — made free throws still 12', () => {
  const a = fin(team('SAS 3-Point Field Goals Attempted', 'Over 35.5', 'SAS', 'threes')), b = fin(team('Total Three Pointers Attempted', 'Over 70.5', 'game', 'threes')), c = fin(team('SAS Free Throws Attempted', 'Over 14.5', 'SAS', 'free throws')), m = fin(team('SAS Free Throws Made', 'Over 11.5', 'SAS', 'free throws'));
  return [/^lost finished with 30 3-point field goals attempted/.test(a) && /^lost finished with 63 three pointers attempted/.test(b) && /^won finished with 15 free throws attempted/.test(c) && /^won finished with 12 free throws/.test(m), [a, b, c, m]];
});
T('…points in the paint, fast-break and second-chance points and points off turnovers read their own columns (40, 12, 9, 14 — never the score, nor turnovers)', () => {
  const r = [['SAS Points in the Paint', 'Over 50.5', 40, 'points in the paint'], ['SAS Fast Break Points', 'Over 14.5', 12, 'fast break points'], ['SAS Second Chance Points', 'Over 12.5', 9, 'second chance points'], ['SAS Points off Turnovers', 'Over 16.5', 14, 'points off turnovers']]
    .map(([m, p, n, w]) => [fin(team(m, p, 'SAS', 'other')), n, w]);
  return [r.every(([t, n, w]) => new RegExp(`^lost finished with ${n} ${w}`).test(t)), r.map(x => x[0])];
});
T('…2-point field goals: field goals less threes — the game\'s 40 made (30 − 10 + 32 − 12), SAS\'s 2-point tries 40 (70 − 30)', () => {
  const a = fin(team('Total 2-Point Field Goals Made', 'Over 38.5', 'game', 'other')), b = fin(team('SAS 2-Point Field Goals Attempted', 'Over 41.5', 'SAS', 'other'));
  return [/^won finished with 40 2-point field goals/.test(a) && /^lost finished with 40 2-point field goals attempted/.test(b), [a, b]];
});
T('…bench points from the players Real doesn\'t mark as starting (five a side marked): SAS 24, BOS 11; no line when the marks don\'t say five', () => {
  const a = fin(team('SAS Bench Points', 'Over 20.5', 'SAS', 'other')), b = fin(team('BOS Bench Points', 'Over 12.5', 'BOS', 'other')), c = fin(team('SAS Bench Points', 'Over 20.5', 'SAS', 'other'), 'nba', TB, PB.map(x => ({ ...x, started: 0 })));
  return [/^won finished with 24 bench points/.test(a) && /^lost finished with 11 bench points/.test(b) && c === 'NULL', [a, b, c]];
});
T('…a count that is not the score — the largest lead, lead changes, times tied — is never followed as the score, nor the first 5 minutes as the whole game', () => {
  const r = [team('Largest Lead', 'Over 15.5', 'game', 'other'), team('Lead Changes', 'Over 8.5', 'game', 'other'), team('Times Tied', 'Over 5.5', 'game', 'other'), team('Total Points 1st 5 Minutes', 'Over 20.5', 'game', 'score')]
    .map(t => [fin(t), tp('nba', t, LIVE, false)]);
  return [r.every(([f, l]) => f === 'NULL' && l == null), r.map(([f, l]) => `${f} / ${l ? l.txt : 'null'}`)];
});
T('…college boxes list fast-break, paint, second-chance points and points off turnovers as 0: unread there (no line), never "finished with 0"', () => {
  const z = TB.map(b => ({ ...b, statValues: b.statValues.map(q => (['fbp', 'pot', 'pip', 'scp'].includes(q.label) ? { ...q, value: '0' } : q)) }));
  const r = ['ncaam', 'ncaaw'].flatMap(sp => [fin(team('SAS Points off Turnovers', 'Over 10.5', 'SAS', 'other'), sp, z), fin(team('SAS Points in the Paint', 'Over 30.5', 'SAS', 'other'), sp, z)]);
  return [r.every(x => x === 'NULL'), r];
});
T('(guard) …and the old team counts are as they were: turnovers 22, steals 11, blocks 7, the game\'s threes 22, assists 42, every rebound 68', () => {
  const r = [['Total Turnovers', 22, 'turnovers'], ['Total Steals', 11, 'steals'], ['Total Blocks', 7, 'blocks'], ['Total Threes', 22, 'threes'], ['Total Assists', 42, 'assists'], ['Total Rebounds', 68, 'rebounds']]
    .map(([m, n, w]) => [fin(team(m, 'Over 0.5', 'game', w)), n, w]);
  return [r.every(([t, n, w]) => new RegExp(`^won finished with ${n} ${w}`).test(t)), r.map(x => x[0])];
});
T('…each has a bet of its own — "stat oreb", "stat fg", "stat 3fg#2", "stat pip", "stat 2pm", "stat bench" — so a line on offensive boards never folds with one on every board', () => {
  const k = [keyOf(team('SAS Offensive Rebounds', 'Over 9.5', 'SAS', 'rebounds')), keyOf(team('SAS Rebounds', 'Over 30.5', 'SAS', 'rebounds')), keyOf(team('SAS Field Goals Made', 'Over 40.5', 'SAS', 'other')), keyOf(team('SAS 3-Point Field Goals Attempted', 'Over 35.5', 'SAS', 'threes')),
    keyOf(team('SAS Points in the Paint', 'Over 50.5', 'SAS', 'other')), keyOf(team('Total 2-Point Field Goals Made', 'Over 50.5', 'game', 'other')), keyOf(team('SAS Bench Points', 'Over 30.5', 'SAS', 'other'))];
  return [/stat oreb\|a/.test(k[0]) && /stat rebounds\|a/.test(k[1]) && /stat fg\|a/.test(k[2]) && /stat 3fg#2\|a/.test(k[3]) && /stat pip\|a/.test(k[4]) && /stat 2pm\|game/.test(k[5]) && /stat bench\|a/.test(k[6]), k];
});

T('…basketball\'s field goals are basketball\'s: "Total Field Goals Made" is a team count in the NBA and the college game, none in the NFL (a kick — its team box has no column) or when the caller names no sport but basketball\'s', () => {
  const r = ['nba', 'wnba', 'ncaam', 'ncaaw', 'nfl', 'ncaaf'].map(sp => JSON.stringify(S.teamStatAlts('Total Field Goals Made', sp))), a = JSON.stringify(S.teamStatAlts('Total Field Goals Attempted', 'nfl'));
  // (the merge with 1.69.0 (f): football's field goals are a count of their own — its kickers' lines, footballFgs —, so the NFL and college
  //  football give football's entry, never basketball's 'hoops' one; the tries stay no count in football)
  const bk = S.teamStatAlts('Total Field Goals Made', 'nba'), fb = S.teamStatAlts('Total Field Goals Made', 'nfl');
  return [r.slice(0, 4).every(x => x === '[["fg"]]') && (r[4] === 'null' || (fb && fb !== bk && S.teamStatAlts('Total Field Goals Made', 'ncaaf') === fb)) && a === 'null', [r, a]];
});
T('…the team table\'s two-pointer is the player table\'s TWO_PT, written twice so each table can be read on its own', () => {
  const two = (S.TEAM_STATS || []).filter(([, a]) => /^2pm/.test(a[0][0])).map(([re]) => re.source);
  return [!!S.TWO_PT && two.length === 2 && two[1] === S.TWO_PT.source && two[0].startsWith(S.TWO_PT.source), two];
});
// a player's own lines (Wembanyama, the box above)
const prop = (market, line) => ({ player: 'Victor Wembanyama', market, line, pick: 'over', projection: +line + 1, range_low: +line - 5, range_high: +line + 5 });
const pv = mk => S.propValue(WEMBY, mk);
T('a player\'s tries: 3-point tries 6 (made 2), field-goal tries 14 (made 7), free-throw tries 3 (made 2)', () => {
  const r = [pv('3-Point Field Goals Attempted'), pv('Three Pointers Attempted'), pv('Field Goals Attempted'), pv('Free Throws Attempted'), pv('3-Pointers Made'), pv('Field Goals Made'), pv('Free Throws Made')];
  return [JSON.stringify(r) === JSON.stringify([6, 6, 14, 3, 2, 7, 2]), r];
});
T('…every sum in any wording: "Points, Rebounds & Assists" 30, "Assists + Rebounds" 12, "Blocks + Steals" 5, "Points + Rebounds + Assists + Blocks + Steals" 35, "Points and Assists" 21', () => {
  const r = [pv('Points, Rebounds & Assists'), pv('Pts + Reb + Ast'), pv('Assists + Rebounds'), pv('Rebounds + Assists'), pv('Blocks + Steals'), pv('Steals + Blocks'), pv('Points + Rebounds + Assists + Blocks + Steals'), pv('Points and Assists'), pv('Points + Rebounds')];
  return [JSON.stringify(r) === JSON.stringify([30, 30, 12, 12, 5, 5, 35, 21, 27]), r];
});
T('…2-point field goals made 5 (7 − 2), tried 8 (14 − 6); a market Real\'s box has no column for (fantasy points, dunks) gives no number', () => {
  const r = [pv('2-Point Field Goals Made'), pv('Two Pointers Made'), pv('2-Point Field Goals Attempted'), pv('Fantasy Points'), pv('Dunks')];
  return [JSON.stringify(r) === JSON.stringify([5, 5, 8, null, null]), r];
});
T('…and the tracker follows them at the final: "Points, Rebounds & Assists Over 28.5" won with 30, "3-Point Field Goals Attempted Over 6.5" lost with 6', () => {
  const a = tp('nba', prop('Points, Rebounds & Assists', '28.5'), FIN, true), b = tp('nba', prop('3-Point Field Goals Attempted', '6.5'), FIN, true);
  return [a?.done === 'won' && /\b30\b/.test(a.txt) && b?.done === 'lost' && /\b6\b/.test(b.txt), [a && `${a.done} ${a.txt}`, b && `${b.done} ${b.txt}`]];
});
T('(guard) …the plain props are as they were: points 18, rebounds 9, blocks 4, double-double 0', () => { const r = [pv('Points'), pv('Rebounds'), pv('Blocks'), pv('Double-Double')]; return [JSON.stringify(r) === JSON.stringify([18, 9, 4, 0]), r]; });

/* ============================================================ 2. the sections */
const A = 30, H = 18, TM = { [A]: { id: A, key: 'AWY', name: 'Aways' }, [H]: { id: H, key: 'HOM', name: 'Homes' } }, tk = t => (t === A ? 'AWY' : t === H ? 'HOM' : 'T' + t);
const NOW = new Date('2026-12-17T01:00:00Z'), days = n => new Date(+NOW - n * 864e5).toISOString();
// a timeline from quarter scores [[away, home] × 4]: each quarter over its 4 steps (the remainder in the last)
const tlOf = (a, h, qs, ago) => { const tl = [[0, 0]]; for (const q of qs) for (let s = 0; s < 4; s++) { const p = tl[tl.length - 1]; tl.push([0, 1].map(i => p[i] + (s < 3 ? Math.floor(q[i] / 4) : q[i] - 3 * Math.floor(q[i] / 4)))); }
  return { a, h, t: days(ago), lab: ['1st', '2nd', '3rd', '4th'], cum: [0, 4, 8, 12, 16].map(k => tl[k]), fin: tl[16], tl, fv: 1 }; };
// AWY (away in all ten, the opponents league sides 3001–3010): [own, opponent] by quarter
const AQ = {
  501: [[42, 20], [30, 22], [25, 25], [20, 30]], 502: [[25, 25], [25, 25], [25, 25], [25, 22]], 503: [[30, 25], [28, 25], [25, 25], [24, 26]], 504: [[20, 35], [22, 30], [25, 25], [30, 20]],
  505: [[41, 22], [35, 20], [22, 28], [18, 28]], 506: [[26, 24], [26, 24], [26, 24], [26, 24]], 507: [[24, 28], [24, 28], [24, 28], [30, 20]], 508: [[28, 26], [27, 25], [25, 25], [25, 28]],
  509: [[22, 30], [24, 30], [25, 25], [28, 22]], 510: [[30, 30], [30, 30], [30, 30], [30, 25]] };
// HOM (home in all ten, the opponents 3001–3010 too): even games but for 601 (30 up at the half) and 602 (30 down at the half)
const HQ = {}; for (let i = 0; i < 10; i++) HQ[601 + i] = [[26, 24], [26, 24], [26, 24], [26, 24]];
HQ[601] = [[40, 20], [30, 20], [22, 26], [20, 26]]; HQ[602] = [[20, 40], [20, 30], [25, 25], [25, 20]];
const sum4 = (qs, i) => qs.reduce((x, q) => x + q[i], 0);
const sums = {}, perA = [], perH = [], metas = [], deep = {}, pbp = {};
const oppOf = id => 3001 + ((id % 100) - 1) % 10;
const metaRow = (id, t, home, us, them, ago, opp) => watch({ id, sport: 'nba', season: 2027, status: 'final', isClosed: true, dateTime: days(ago), homeTeamId: home ? t : opp, awayTeamId: home ? opp : t,
  homeTeamScore: home ? us : them, awayTeamScore: home ? them : us, homeTeam: home ? TM[t] : { id: opp, key: 'O' + opp }, awayTeam: home ? { id: opp, key: 'O' + opp } : TM[t], pointSpread: -6.5, overUnder: 221.5, awayMoneyline: 150, homeMoneyline: -170 });
const tbox = (tid, o) => ({ teamId: tid, statValues: sv(o) });
const prow = (id, tid, st, min, x) => ({ playerId: id, teamId: tid, minutes: min, seconds: 0, started: st, position: x.pos || 'G', player: { id, firstName: x.fn || 'P', lastName: x.ln || 'L' + id, position: x.pos || 'G' },
  statValues: sv({ min, pts: x.pts, reb: x.reb ?? 3, ast: 2, fg: `${Math.round(x.fga / 2)}/${x.fga}`, '3fg': x.t3 || '1/3', fts: `${Math.max(0, x.fta - 1)}/${x.fta}`, pf: 2 }) });
// AWY's players: 101 Star Guard (out of 508–510), 102 Wing One (more shots without him), 103, 104 Big Centre (C, out of 505–507), 105; the bench 111–113
const awyRows = id => {
  const noStar = id >= 508, noBig = id >= 505 && id <= 507, r = [];
  if (!noStar) r.push(prow(101, A, 1, 36, { fn: 'Star', ln: 'Guard', fga: 20, fta: 8, pts: 28 }));
  r.push(prow(102, A, 1, 34, { fn: 'Wing', ln: 'One', fga: noStar ? 17 : 12, fta: noStar ? 6 : 3, pts: noStar ? 20 : 14 }), prow(103, A, 1, 32, { fga: noStar ? 12 : 10, fta: 2, pts: 12 }));
  if (!noBig) r.push(prow(104, A, 1, 30, { fn: 'Big', ln: 'Centre', pos: 'C', fga: 8, fta: 4, pts: 12, reb: 11 }));
  r.push(prow(105, A, 1, 30, { fga: 9, fta: 2, pts: 10, reb: 6 }), prow(111, A, 0, 18, { fga: 6, fta: 1, pts: 8, t3: '2/5' }), prow(112, A, 0, 16, { fga: 5, fta: 1, pts: 6, t3: '1/4' }), prow(113, A, 0, 14, { fga: 4, fta: 1, pts: 4, t3: '0/1' }));
  if (noBig) r.push(prow(114, A, 1, 26, { fga: 6, fta: 2, pts: 8, reb: 7, pos: 'F' }));
  return r;
};
const homRows = () => [201, 202, 203, 204, 205].map(i => prow(i, H, 1, 33, { fga: 12, fta: 3, pts: 15, reb: 5 })).concat([211, 212, 213].map(i => prow(i, H, 0, 15, { fga: 5, fta: 1, pts: 6 })));
for (const [i, id] of Object.keys(AQ).map(Number).entries()) {
  const qs = AQ[id], us = sum4(qs, 0), them = sum4(qs, 1), opp = oppOf(id), noBig = id >= 505 && id <= 507;
  sums[id] = tlOf(A, opp, qs, i + 1); perA.push(String(id)); metas.push(metaRow(id, A, false, us, them, i + 1, opp));
  deep[id] = { gameBoxScore: { teamBoxScores: [tbox(A, { fg: '40/86', '3fg': '12/34', fts: '18/23', oreb: 10, dreb: noBig ? 28 : 33, to: 13, ast: 24, scp: 14 }), tbox(opp, { fg: '38/88', '3fg': '11/32', fts: '16/21', oreb: noBig ? 15 : 9, dreb: 32, to: 12, ast: 22, scp: 12 })] }, playerBoxScores: awyRows(id), stats: {} };
}
for (const [i, id] of Object.keys(HQ).map(Number).entries()) {
  const qs = HQ[id], us = sum4(qs, 0), them = sum4(qs, 1), opp = oppOf(id);
  sums[id] = tlOf(opp, H, qs.map(q => [q[1], q[0]]), i + 1); perH.push(String(id)); metas.push(metaRow(id, H, true, us, them, i + 1, opp));
  deep[id] = { gameBoxScore: { teamBoxScores: [tbox(opp, { fg: '37/85', '3fg': '10/30', fts: '15/20', oreb: 9, dreb: 31, to: 14, ast: 20 }), tbox(H, { fg: '39/84', '3fg': '11/31', fts: '20/26', oreb: 11, dreb: 32, to: 11, ast: 25 })] }, playerBoxScores: homRows(), stats: {} };
}
// the league: 48 games among 3001–3012; the home side's margin 2 × (its strength − the other's) + 2, all of it in the 1st quarter
for (let j = 0; j < 48; j++) { const a = 3001 + (j % 12), h = 3001 + ((j * 5 + 1 + Math.floor(j / 12)) % 12) === a ? 3001 + ((j + 6) % 12) : 3001 + ((j * 5 + 1 + Math.floor(j / 12)) % 12), M = 2 * ((h - 3001) - (a - 3001)) + 2;
  sums[2001 + j] = tlOf(a, h, [[25, 25 + Math.max(-20, M)], [25, 25], [25, 25], [25, 25]], 20 + j); }
// play by play (AWY's 501–506): 22 shots a quarter a side, 8 of them threes (5 in the 4th), 5 trips to the line (the 4th: AWY 4, its opponent 10 in 503 and 505)
const sideS = (tpa, ftt) => ({ fga: [22, 22, 22, 22], tpa, fgm: ftt.map(x => 12 - x), tpm: [2, 2, 2, 2] /* (1.84.45: baskets that go with the 25 points and the line's — the section takes the line's as what no basket gave) */, ftt, ftp: ftt.map(x => 2 * x - 1), pts: [25, 25, 25, 25], c: { Turnover: [3, 3, 3, 3] }, v: {} });
for (const id of [501, 502, 503, 504, 505, 506]) { const gap = id === 503 || id === 505; pbp[id] = { a: A, h: oppOf(id), P: 4, ended: true, S: { a: sideS([8, 8, 8, 5], [5, 5, 5, 4]), h: sideS([8, 8, 8, 8], [5, 5, 5, gap ? 10 : 4]) }, x: { a: { cl: [8, 4, 2, 1, 4, 14, 1, 20] }, h: { cl: [7, 3, 3, 1, 3, 11, 0, 16] } } }; }

const PLAYERS = [{ id: 101, teamId: A, firstName: 'Star', lastName: 'Guard', injuryStatus: 'Out' }, { id: 104, teamId: A, firstName: 'Big', lastName: 'Centre', injuryStatus: null }];
const KEY = [{ id: 101, teamId: A, firstName: 'Star', lastName: 'Guard' }, { id: 102, teamId: A, firstName: 'Wing', lastName: 'One' }];
let gid = 7000; const lr = (fts, ago) => ({ gameId: ++gid, dateTime: days(ago), gameStatus: 'final', minutes: 34, seconds: 0, played: true, statValues: sv({ min: 34, fts }) });
const FEEDS = [{ playerBoxScores: Array.from({ length: 20 }, (_, i) => lr(i < 10 ? '7/8' : '6/8', i + 1)) }, { playerBoxScores: Array.from({ length: 12 }, (_, i) => lr('2/3', i + 1)) }];
const mkD = (o = {}) => {
  const of = t => metas.filter(m => m.homeTeamId === t || m.awayTeamId === t);
  const game = { id: 24990, sport: o.sport || 'nba', season: 2027, status: o.live ? 'inprogress' : 'scheduled', dateTime: NOW.toISOString(), awayTeamId: A, homeTeamId: H, awayTeam: TM[A], homeTeam: TM[H], period: o.period ?? 0,
    timeRemainingMinutes: o.trm ?? null, timeRemainingSeconds: 0, awayTeamScore: o.score?.[0] ?? 0, homeTeamScore: o.score?.[1] ?? 0 };
  return { game, live: !!o.live, stats: o.stats || null, teamIds: [A, H], deep, key: KEY, feeds: FEEDS, players: { players: PLAYERS }, extra: { pastTalk: {}, pbp },
    teamData: [{ team: TM[A] }, { games: of(A) }, TM[A], { team: TM[H] }, { games: of(H) }, TM[H]], teamFeeds: [{ games: of(A) }, { games: of(H) }], flow: { sched: {}, perTeam: { [A]: perA, [H]: perH }, sums }, posts: { posts: [] }, postComments: [] };
};
const asked = d => { const L = []; S.askedReadings(d, L, { tk, sport: d.game.sport, solo: false, game: d.game, pools: {} }); return L.join('\n'); };
let PRE = '';
const line = (t, re) => t.split('\n').find(l => re.test(l)) || '';

// ---- the new sections
{
  const t = secOf(PRE, 'LEAD-PROTECTION PACE');
  // AWY entered a quarter 15+ up 6 times (501's 2nd–4th, 505's 2nd–4th): its own 30, 25, 20, 35, 22, 18 → 25.0 against its usual in those quarters (27.1, 25.2, 25.6 for the 2nd–4th) 26.0
}
{
  const t = secOf(PRE, 'FIRST-HALF CEILING');
  // AWY's 1st-half margins: +30, 0, +8, −23, +34, +4, −8, +4, −14, 0 → +3.5; best +34, +30, +8; 20+ in 2, 30+ in 2, 40+ in 0; its 1st halves 72, 50, 58, 42, 76, 52, 48, 55, 46, 60 → 55.9, 60+ in 3
}
{
  const t = secOf(PRE, 'ASSIST RATE ON MADE SHOTS');
  // AWY ≈ (40 + 37) / 2 × (60% + 54%) / 2 = 38.5 × 0.5710 = 22.0; HOM ≈ (39 + 38) / 2 × (64.1% + 57.9%) / 2 = 23.5
}
{
  const t = secOf(PRE, 'USAGE WITH A STAR OUT');
}
{
  const t = secOf(PRE, 'STARTERS WHEN BEHIND');
  // trailing by 6–15 going into the 4th: 507 (−12) and 509 (−14)
}
{
  const t = secOf(PRE, 'LATE THREES & THE LINE');
  // before the 4th: 24 of 66 shots from three (36%), 15 trips on 66 shots (0.23), 27 of 75 points from the line (36%); in it 5 of 22 (23%), 4 trips (0.18), 7 of 25 (28%)
  // clutch: 48 shots, 12 threes (25%), 24 trips (0.50 a shot); its 84 points, 6 × 2 × (4 − 1) + 6 × 3 × 1 = 54 from the field → 30 from the line (36%)
  // up 5+ going into the 4th in 501 (+30), 503 (+8), 505 (+28), 506 (+6): out-tripped by 6 in 503 and 505, both held
}
{
  const t = secOf(PRE, 'THREE-POINT VOLUME');
}
{
  const t = secOf(PRE, 'POSSESSION ENDINGS');
  // AWY: 86 + 0.44 × 23 − 10 + 13 = 99.1 possessions; a turnover 13 / 99.1 = 13%, a miss not got back 36 / 99.1 = 36%, a basket 40%, the line 10%
}

// ---- the sections taken deeper
{
  const t = secOf(PRE, 'RUNS & BIG QUARTERS');
  // AWY's own quarters: 40+ twice (42 in 501, 41 in 505) of 40, in 2/10 games, its most 42; allowed 40+ none
}
{
  const t = secOf(PRE, 'BLOWOUTS & DROUGHTS');
  // a 20+ margin at the half in 501 (+30: 2nd half 45 + 55 = 100), 504 (−23: 55 + 45 = 100), 505 (+34: 40 + 56 = 96) → 98.7 against the usual
}
{
  const t = secOf(PRE, 'LATE LEADS & OVERTIME');
  // up 10+ going into the 4th: 501 (+30), 505 (+28) — each lost the 4th by 10; down 10+: 504 (−23), 507 (−12), 509 (−14) — 504 and 507 won the 4th by 10
}
{
  const t = secOf(PRE, 'FOULS & FREE THROWS FOR AND AGAINST');
  // AWY made 18 of 23 at the line (78%), its opponents 16 of 21 (76%); Star Guard 70 of 80 in his last 10 (88%), 130 of 160 on file (81%)
}
{
  const t = secOf(PRE, 'OFFENSIVE REBOUND RATE');
  // without Big Centre (505–507): the other side took back 15 / (15 + 28) = 35% of its misses' boards, 9 / (9 + 33) = 21% with him
}
{
  // TURNOVER BATTLE & SLOW FOES deeper (the women's college reviews): AWY forced 7 more than it gave in 501–503 (margins +20, +3, +6) and
  // gave 7 more in 504–505 (−13, +18); HOM forced 6 more in all ten — so the league's ten-plus games with a 5+ gap (15 here), the side that
  // won the battle won the box's score in 13 (AWY's box wins every game, 110–103: 504 and 505 are the two the battle's loser won)
  const tov = (id, me, op) => { const g = deep[id], [x, y] = g.gameBoxScore.teamBoxScores; const to = (b, v) => ({ ...b, statValues: b.statValues.map(q => (q.label === 'to' ? { ...q, value: String(v) } : q)) });
    return { ...g, gameBoxScore: { ...g.gameBoxScore, teamBoxScores: id < 600 ? [to(x, me), to(y, op)] : [to(x, op), to(y, me)] } }; };
  const d2 = mkD(), dp = { ...deep };
  for (const id of [501, 502, 503]) dp[id] = tov(id, 8, 15); for (const id of [504, 505]) dp[id] = tov(id, 18, 11); for (let id = 601; id <= 610; id++) dp[id] = tov(id, 8, 14);
  d2.deep = dp;
}
{
  // CLUTCH TIME's shot-takers (the men's college reviews' CLOSER USAGE): AWY's six play-by-play games have 8 clutch shots each (48);
  // Star Guard took 3 of them in each (18, 38%), Wing One 2 (12, 25%)
  const pb2 = {}; for (const [id, v] of Object.entries(pbp)) pb2[id] = { ...v, clp: { 101: [3, 2, 5], 102: [2, 1, 2] } };
  const d3 = mkD(); d3.extra = { ...d3.extra, pbp: pb2 };
  let txt = ''; try { const L = []; S.playReadings(d3, L, { tk, sport: 'nba', solo: false, game: d3.game }); txt = L.join('\n'); } catch (e) { txt = 'threw ' + e.message; }
  const w = line(txt, /who takes the clutch shots/);
}
T('(guard) …the deeper sections and the new ones crashed nothing, and no odds field of the listed games was read', () => [!crashed().length && !oddsRead.size, [crashed(), [...oddsRead]]]);

/* ============================================================ 3. the prompt and the asks */
T('the asks of the v1.68.0 report find their section in each league that asked (from a record moved under 12)', () => {
  const ok = [['nba', 'USAGE JUMP WITH A STAR OUT', 'USAGE WITH A STAR OUT'], ['nba', 'MISSING-BIG GLASS LEAKAGE', 'OFFENSIVE REBOUND RATE'],
    ['nba', 'TRAILING-TEAM VOLUME', 'STARTERS WHEN BEHIND'], ['nba', 'LEAD-PROTECTION PACE', 'LEAD-PROTECTION PACE'], ['nba', 'ASSIST RATE ON MADE SHOTS', 'ASSIST RATE ON MADE SHOTS'], ['nba', 'FREE THROW MAKE RATE', 'FOULS & FREE THROWS FOR AND AGAINST'],
    ['ncaam', 'OPPONENT OFFENSIVE GLASS', 'OFFENSIVE REBOUND RATE'], ['ncaam', 'BENCH SHOOTER SHARE', 'THREE-POINT VOLUME'], ['ncaam', 'THREE-POINT VOLUME', 'THREE-POINT VOLUME'], ['ncaam', 'LATE THREE-POINT RATE', 'LATE THREES & THE LINE'],
    ['ncaam', 'LATE FREE-THROW RATE', 'LATE THREES & THE LINE'], ['ncaam', 'LATE THREE-POINT ATTEMPT DROP', 'LATE THREES & THE LINE'], ['ncaam', 'FREE-THROW GAP IN CLOSE GAMES', 'LATE THREES & THE LINE'],
    ['ncaaw', 'FIRST HALF CEILING', 'FIRST-HALF CEILING'], ['ncaaw', 'STARTER MINUTES IN BLOWOUTS', 'STARTERS WHEN BEHIND'], ['ncaaw', 'OPPONENT MISS VOLUME', 'OFFENSIVE REBOUND RATE'], 
    ['ncaaw', 'OPPONENT MISS-TO-BOARD RATE', 'OFFENSIVE REBOUND RATE'], ['ncaaw', 'SHOT-TO-TURNOVER MIX', 'POSSESSION ENDINGS'], ['ncaaw', 'MISS VOLUME', 'OFFENSIVE REBOUND RATE'], ['wnba', 'USAGE JUMP WITH A STAR OUT', 'USAGE WITH A STAR OUT'],
    ['ncaam', 'CLOSER USAGE', 'CLUTCH TIME, ASSISTED BASKETS & SHOT RANGE'], ['nba', 'BIG-QUARTER RATE', 'RUNS & BIG QUARTERS'], ['ncaaw', 'TURNOVER BATTLE MARGIN', 'TURNOVER BATTLE & SLOW FOES'], ['ncaam', 'FREE-THROW MAKE RATE', 'FOULS & FREE THROWS FOR AND AGAINST']];
  // (a section taken deeper, asked again by its own name, is a take-deeper ask: never moved — RUNS & BIG QUARTERS ×3, BLOWOUTS & DROUGHTS ×2,
  // LATE LEADS & OVERTIME, TURNOVER BATTLE & SLOW FOES ×2 stay asks, as 1.44's and 1.59's deeper sections did)
  const no = [['nhl', 'CLOSER USAGE'], ['nhl', 'LEAD-PROTECTION PACE'], ['soccer', 'FIRST HALF CEILING'], ['nfl', 'TURNOVER BATTLE & SLOW FOES'], ['nba', 'RUNS & BIG QUARTERS'], ['nba', 'BLOWOUTS & DROUGHTS'], ['ncaaw', 'LATE LEADS & OVERTIME'], ['ncaaw', 'TURNOVER BATTLE & SLOW FOES']];
  const bad = ok.filter(([sp, n, to]) => S.fixCover(n, sp, 12) !== to).map(x => `${x.join(' → ')} (got ${S.fixCover(x[1], x[0], 12)})`).concat(no.filter(([sp, n]) => S.fixCover(n, sp, 12)).map(x => x.join(' ') + ' (covered)'));
  return [!bad.length, bad];
});
T('(guard) the names 1.68.0 already covered keep their section: ASSIST RATE (REBOUND & ASSIST CHANCES), SECOND-CHANCE POINTS (OFFENSIVE REBOUND RATE), BENCH 3PT VOLUME (BLOWOUT BENCH, THREES & WHISTLES)', () => {
  const r = [S.fixCover('ASSIST RATE', 'nba'), S.fixCover('SECOND-CHANCE POINTS', 'nba'), S.fixCover('BENCH 3PT VOLUME', 'ncaam')];
  return [JSON.stringify(r) === JSON.stringify(['REBOUND & ASSIST CHANCES', 'OFFENSIVE REBOUND RATE', 'BLOWOUT BENCH, THREES & WHISTLES']), r];
});
done();
