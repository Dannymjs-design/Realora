// tests/v167i_unit.js — 1.67.0 (i): tennis in the panel (the user, Dec 17 2026: "have agents go through each sport and add features that
// benefit the user"). A tennis match has no clock and its tracker follows nothing (one-on-one sports aren't followed live): in play the panel
// said the sets, the games and the points and nothing of what they mean, and the script's own set maths (SETS & TOTAL GAMES MODEL) was the
// briefing's alone. Seven pieces, each display only: the match situation in words (tsit), the set maths now (tnm), the game / tiebreak in
// play's chance, the games still to come (tnLeast), the run of games this tab saw (tnRun), the load and the meetings before the match (tnx)
// and the match in numbers at the final (tnRes). Tennis is out of season: every fixture below is made up, in Real's tennis shapes (the
// /light game's additionalInfo.awayScoreInfo / homeScoreInfo — setScores, gameScore, isServing; awayPlayerId / homePlayerId; tn2: summaries
// as tennisSummary writes them).   node tests/v167i_unit.js   (RP_FILE=<another copy> runs it against that copy)
'use strict';
process.env.TZ = 'UTC';
const fs = require('fs'), path = require('path');
const { load: load0, check, done } = require('./_script');
const FILE = process.env.RP_FILE || undefined;
const SRC = fs.readFileSync(FILE || path.join(__dirname, '..', 'real-predictor.user.js'), 'utf8');
const has = n => new RegExp(`(?:function\\*?\\s+${n}\\s*\\(|(?:const|let|var)\\s+${n}\\s*=|,\\s*${n}\\s*=)`).test(SRC);
const load = (names, store = {}, opts = {}) => load0(names.filter(n => has(n.replace(/^~/, ''))), store, { ...opts, ...(FILE ? { file: FILE } : {}) });
const T = (what, f) => { let r; try { r = f(); } catch (e) { return check(what, false, `threw: ${e && e.message}`); } check(what, !!r[0], r[1]); };
const txt = h => String(h || '').replace(/<br>/g, ' | ').replace(/<[^>]+>/g, ' ').replace(/&amp;/g, '&').replace(/&#39;/g, "'").replace(/&quot;/g, '"').replace(/\s+/g, ' ').trim();

// ── the fixtures: a made-up best-of-three match, J. Away (away) v C. Home (home), in Real's /light shape ────────────────────────────────
const TA = 9300001, TH = 9300002, FA = 71, FH = 72, GID = 7701;
const NM = { a: ['J. Away', 'Joe Away'], h: ['C. Home', 'Carl Home'] };
/** sets: [[away games, home games, away tiebreak pts?, home tiebreak pts?], …]; x: { srv: 'a' | 'h', pa, ph (gameScore), sa, sh (sets won), status, level, bo } */
const ai = (sets, x = {}) => ({ bestOf: x.bo || 3, tournamentLevel: x.level || 'atp_1000', tournamentName: x.tname || 'Made-up Masters', groupSubLabel: 'Hard', winnerQualifier: x.w || null,
  awayScoreInfo: { setScores: sets.map(s => ({ games: s[0], isWinner: !!(x.flags && x.flags[0]), tiebreak: s[2] ?? null })), gameScore: x.pa ?? null, isServing: x.srv === 'a' },
  homeScoreInfo: { setScores: sets.map(s => ({ games: s[1], isWinner: false, tiebreak: s[3] ?? null })), gameScore: x.ph ?? null, isServing: x.srv === 'h' } });
const game = (sets, x = {}) => ({ id: x.id || GID, sport: 'tennis', status: x.status || 'inprogress', isClosed: x.status === 'final', period: sets.length, periodName: `Set ${sets.length}`,
  awayTeamId: FA, homeTeamId: FH, awayPlayerId: TA, homePlayerId: TH, awayTeam: { id: FA, key: 'ITA', name: 'Italy' }, homeTeam: { id: FH, key: 'ESP', name: 'Spain' },
  awayTeamScore: x.sa ?? 0, homeTeamScore: x.sh ?? 0, dateTime: new Date(Date.now() - 5400e3).toISOString(), conference: 'ATP', additionalInfo: ai(sets, x) });
// tonight's rates as tennisModel keeps them (tnr): J. Away holds 84%, C. Home 80%; points on serve 66% / 63%
const TNR = { h: [0.84, 0.8], s: [0.66, 0.63] };
const mkRec = (o = {}) => ({ at: Date.now() - 7200e3, ver: 'test', kind: 'pre', sport: 'tennis', label: 'J. Away vs C. Home', names: NM, frac: 1, fracRaw: 1, bar: 60, live: null, ...o,
  pred: { summary: 's', winner: { team: 'J. Away', win_probability: 64, projected_score: 'J. Away 2-1' }, projected_points: null, team_picks: [{ market: 'Moneyline', pick: 'J. Away', confidence: 64, reason: 'r', against: 'a' }], player_props: [], player_projections: [], poll_picks: [], period_points: [], team_stats: [], market_reads: [], key_factors: ['k'], risks: ['r'], ...(o.pred || {}) } });
const NAMES = ['cur', 'view', 'settings', 'predHtml', 'tnState', 'tnPtOf', 'tnGameWin', 'tnPStar', 'tnBreakNet', 'tnSitOf', 'tnSitTxt', 'tnRunSee', 'tnRunTxt', 'tnLeast', 'tnmModel', 'tnmNow', 'tnmImplied', 'tnHeadHtml',
  'tnxMake', 'tnxFresh', 'tnPreHtml', 'tnmTileHtml', 'tnResHtml', 'tnTileHtml', 'tennisModel', 'matchDist', 'tbWin', 'tnDecided'];
const S = load(NAMES, { settings: { minConf: 60, totalsHigh: true, learn: true, open: true } });
const who = s => (s === 'A' ? 'J. Away' : 'C. Home');

// ── 1. the match situation in words (tsit) ────────────────────────────────────────────────────────────────────────────────────────────
T('tsit: at 3-2 with J. Away to serve, J. Away is a break up (net +1); with C. Home to serve the set is on serve (0)', () => {
  const a = S.tnBreakNet(S.tnState(game([[3, 2]], { srv: 'a' }))), b = S.tnBreakNet(S.tnState(game([[3, 2]], { srv: 'h' })));
  return [a === 1 && b === 0, [a, b]];
});
T('…at 4-1 with J. Away serving game 6: two breaks up? no — he served 2 of the 5 and won 4: +2; with no server Real gives: null', () => {
  const a = S.tnBreakNet(S.tnState(game([[4, 1]], { srv: 'a' }))), c = S.tnBreakNet(S.tnState(game([[4, 1]], {})));
  return [a === 2 && c === null, [a, c]];
});
T('tsit: J. Away serving for the match at 5-4 in set 2 (set 1 his), 30-40 — "J. Away serving · J. Away a break up in set 2 · serving for the match · break point for C. Home"', () => {
  const x = S.tnSitOf(game([[6, 3], [5, 4]], { srv: 'a', pa: '30', ph: '40', sa: 1 })), t = S.tnSitTxt(x, who);
  return [t === 'J. Away serving · J. Away a break up in set 2 · serving for the match · break point for C. Home', t];
});
T('…at 40-15 on the same game: "two match points for J. Away"; at 15-15 no point named', () => {
  const t = S.tnSitTxt(S.tnSitOf(game([[6, 3], [5, 4]], { srv: 'a', pa: '40', ph: '15', sa: 1 })), who), u = S.tnSitTxt(S.tnSitOf(game([[6, 3], [5, 4]], { srv: 'a', pa: '15', ph: '15', sa: 1 })), who);
  return [/ · serving for the match · two match points for J\. Away$/.test(t) && /serving for the match$/.test(u), [t, u]];
});
T('…C. Home serving to stay in the set at 4-5 in set 1, 15-40: "two set points for J. Away" (a break would end it)', () => {
  const t = S.tnSitTxt(S.tnSitOf(game([[5, 4]], { srv: 'h', pa: '40', ph: '15' })), who);
  return [/C\. Home serving · .*serving to stay in the set · two set points for J\. Away$/.test(t), t];
});
T('…a tiebreak at 6-6, 6-4 to J. Away in set 1: "tiebreak in set 1 · 6-4 J. Away · two set points for J. Away"', () => {
  const t = S.tnSitTxt(S.tnSitOf(game([[6, 6]], { srv: 'h', pa: '6', ph: '4' })), who);
  return [/^tiebreak in set 1 · 6-4 J\. Away · two set points for J\. Away · C\. Home serving$/.test(t), t];
});
T('…a Next Gen match (no-ad, sets to 4) at 3-2, 40-40 with C. Home serving to stay in the set: "deciding point — set point for J. Away"', () => {
  const t = S.tnSitTxt(S.tnSitOf(game([[3, 2]], { srv: 'h', pa: '40', ph: '40', level: 'atp_next_generation', tname: 'Next Gen ATP Finals', bo: 5 })), who);
  return [/serving to stay in the set · deciding point — set point for J\. Away$/.test(t), t];
});
T('…Real\'s point score read as tennis has it: AD against 40, a tiebreak\'s points as numbers, nothing made up from a blank', () => {
  const a = S.tnPtOf(game([[4, 4]], { pa: 'AD', ph: '40' })), b = S.tnPtOf(game([[6, 6]], { pa: '5', ph: '3' }), true), c = S.tnPtOf(game([[4, 4]], {})), d = S.tnPtOf(game([[4, 4]], { pa: 'AD', ph: '15' }));
  return [a && a.a === 4 && a.b === 3 && b && b.a === 5 && b.b === 3 && c === null && d === null, [a, b, c, d]];
});

// ── 2. the game / tiebreak in play's chance ───────────────────────────────────────────────────────────────────────────────────────────
T('tnGameWin: a server winning 65% of his points holds ~83% from love; ~21% from 0-40 (three points to deuce, then deuce); a no-ad deciding point is his point chance', () => {
  const h = S.tnGameWin(0.65), l = S.tnGameWin(0.65, 0, 3), n = S.tnGameWin(0.65, 3, 3, true), deuce = S.tnGameWin(0.6, 3, 3);
  return [Math.abs(h - 0.83) < 0.01 && Math.abs(l - 0.65 ** 3 * 0.4225 / 0.545) < 1e-9 && Math.abs(n - 0.65) < 1e-9 && Math.abs(deuce - 0.36 / 0.52) < 1e-9, [h, l, n, deuce]];
});
T('tnPStar: the point chance that gives the set maths\' own hold rate back from love (84% → p, and p → 84%)', () => {
  const p = S.tnPStar(0.84); return [Math.abs(S.tnGameWin(p) - 0.84) < 1e-4 && p > 0.6 && p < 0.7, p];
});

// ── 3. the set maths now (tnm) ────────────────────────────────────────────────────────────────────────────────────────────────────────
const rec = mkRec({ tnr: TNR });
T('tnm: the kept rates give the call before the match (J. Away ~60%) and, a set up and 3-1 on serve in the 2nd, much more', () => {
  const n0 = S.tnmNow(rec, game([[0, 0]], {})), n1 = S.tnmNow(rec, game([[6, 4], [3, 1]], { srv: 'h', sa: 1 }));
  return [n0 && n1 && n0.how === 'rates' && n0.win > 0.5 && n0.win < 0.75 && Math.abs(n0.win - n0.pre) < 0.02 && n1.win > n0.win + 0.2, [n0 && n0.win, n0 && n0.pre, n1 && n1.win]];
});
T('…the point score moves it: J. Away serving at 4-4 in the decider, 0-40 is worse for him than 40-0 (the game\'s hold from its points)', () => {
  const lo = S.tnmNow(rec, game([[6, 4], [3, 6], [4, 4]], { srv: 'a', pa: '0', ph: '40', sa: 1, sh: 1 })), hi = S.tnmNow(rec, game([[6, 4], [3, 6], [4, 4]], { srv: 'a', pa: '40', ph: '0', sa: 1, sh: 1 }));
  return [lo && hi && lo.hold < 0.4 && hi.hold > 0.95 && lo.win < hi.win - 0.2, [lo && lo.hold, hi && hi.hold, lo && lo.win, hi && hi.win]];
});
T('…a tiebreak from its points: 6-2 to J. Away in the 1st-set tiebreak, he wins it ~95%+, and the set with it', () => {
  const n = S.tnmNow(rec, game([[6, 6]], { srv: 'h', pa: '6', ph: '2' })); return [n && n.tbA > 0.94 && Math.abs(n.set - n.tbA) < 1e-9 && n.tbSet === 1, n && [n.tbA, n.set, n.tbSet]];
});
T('…a reading that kept no rates: its own 64% for J. Away carried through the score (at 0-0, 64%; how "read")', () => {
  const r0 = mkRec(), n = S.tnmNow(r0, game([[0, 0]], {})); return [n && n.how === 'read' && Math.abs(n.win - 0.64) < 0.01, n && [n.how, n.win]];
});
T('…the set records alone (tnr.ps): a set up, the match only by sets', () => {
  const n = S.tnmNow(mkRec({ tnr: { ps: 0.55 } }), game([[6, 3], [2, 2]], { sa: 1 })); return [n && n.how === 'sets' && n.win > 0.7 && n.win < 0.85 && n.hold == null, n && [n.how, n.win]];
});
T('tennisModel keeps its rates on the data it is given (d.tnr — run() saves them as tnr)', () => {
  const sm = (a, h, aw) => ({ a, h, ended: true, sets: [[1, 6, 4, 0, ''], [2, 6, 4, 0, '']], games: 20, pv: 1, sf: 1, P: { away: { sg: 10, held: aw ? 9 : 8, sp: 60, spw: aw ? 42 : 38, bpf: 2, bps: 1, tbp: 0, tbw: 0 }, home: { sg: 10, held: 7, sp: 60, spw: 36, bpf: 3, bps: 1, tbp: 0, tbw: 0 } } });
  const ex = {}; for (let k = 0; k < 6; k++) { ex[100 + k] = sm(TA, 500 + k, true); ex[200 + k] = sm(TH, 600 + k, false); }
  const d = { teamIds: [TA, TH], extra: { tennis: ex }, teamData: [], live: false };
  const g = { id: GID, additionalInfo: { bestOf: 3 }, awayTeamId: TA, homeTeamId: TH };
  const t = S.tennisModel(d, g, x => (x === TA ? 'J. Away' : 'C. Home'));
  return [typeof t === 'string' && d.tnr && d.tnr.h.length === 2 && d.tnr.s.length === 2 && d.tnr.h[0] > d.tnr.h[1], d.tnr || t];
});
T('(source) run() saves the rates and the load / meetings on a tennis reading (tnr, tnx)', () => [/if \(sport === 'tennis'\) \{ if \(data\.tnr && typeof data\.tnr === 'object'\) out\.tnr = data\.tnr; if \(data\.tnx && typeof data\.tnx === 'object'\) out\.tnx = data\.tnx; \}/.test(SRC), 'source']);

T('…a WTA match (Real\'s "wta_1000") carries the reading\'s chance on the women\'s lower level of points on serve; an ATP one on the higher', () => {
  const w = S.tnmModel(mkRec(), game([[0, 0]], { level: 'wta_1000' })), a = S.tnmModel(mkRec(), game([[0, 0]], { level: 'atp_1000' }));
  return [w && a && w.how === 'read' && (w.sA + w.sB) / 2 < 0.6 && (a.sA + a.sB) / 2 > 0.6, [w && (w.sA + w.sB) / 2, a && (a.sA + a.sB) / 2]];
});

// ── 4. the games still to come (tnLeast) ──────────────────────────────────────────────────────────────────────────────────────────────
T('tnLeast: a set up, 2-5 down in the 2nd — at least 5 more games (his set at 7-5 ends it), not the 1 the settling rule\'s lower bound gives', () => {
  const st = S.tnState(game([[6, 3], [2, 5]], { sa: 1 })), n = S.tnLeast(st, 3); return [n === 5, n];
});
T('…0-0 in a best of three: 12; 6-6 in the decider: 1; Next Gen\'s sets to 4 at 0-0 in a best of five: 12', () => {
  const a = S.tnLeast(S.tnState(game([[0, 0]], {})), 3), b = S.tnLeast(S.tnState(game([[6, 4], [4, 6], [6, 6]], { sa: 1, sh: 1 })), 3), c = S.tnLeast(S.tnState(game([[0, 0]], { level: 'atp_next_generation', bo: 5 })), 5);
  return [a === 12 && b === 1 && c === 12, [a, b, c]];
});

// ── 5. the run of games this tab saw (tnRun) ──────────────────────────────────────────────────────────────────────────────────────────
T('tnRun: 1-1, 2-1, 3-1, 4-1 seen one game at a time — "J. Away has won the last 3 games seen here"; then C. Home one, J. Away four more across the set: "the last 4 games"', () => {
  const seq = [[[1, 1]], [[2, 1]], [[3, 1]], [[4, 1]]].map(s => game(s, { id: 7702 }));
  for (const g of seq) S.tnRunSee(g);
  const a = S.tnRunTxt(seq[0], who);
  for (const s of [[[4, 2]], [[5, 2]], [[6, 2]], [[6, 2], [1, 0]], [[6, 2], [2, 0]]]) S.tnRunSee(game(s, { id: 7702, sa: s.length > 1 ? 1 : 0 }));
  const b = S.tnRunTxt(seq[0], who);
  return [a === 'J. Away has won the last 3 games seen here' && b === 'J. Away has won the last 4 games', [a, b]];
});
T('…a jump of three games at once (the tab away) is a gap: no run is claimed across it', () => {
  S.tnRunSee(game([[6, 2], [5, 1]], { id: 7702, sa: 1 })); const t = S.tnRunTxt(game([[0, 0]], { id: 7702 }), who); return [t === '', t];
});

// ── 6. the head line in play ──────────────────────────────────────────────────────────────────────────────────────────────────────────
T('the LIVE line\'s tennis note: the situation, "holds from here ~…", the games to come and a tiebreak in the set', () => {
  Object.assign(S.cur, { sport: 'tennis', key: `tennis:${GID}`, preds: { pre: rec, live: null, half: null, live2: null }, data: rec });
  const h = S.tnHeadHtml(game([[6, 3], [5, 4]], { srv: 'a', pa: '30', ph: '40', sa: 1 }), rec), t = txt(h);
  return [/class="warn note tnh"/.test(h) && /^J\. Away serving · J\. Away a break up in set 2 · serving for the match · break point for C\. Home · J\. Away holds from here ~\d+% \| Games: 18 played, at least 1 more · the set maths ~[\d.]+ more \([\d.]+ in all, middle half \d+–\d+\)/.test(t), t];
});
T('…in a tiebreak: "J. Away wins the tiebreak ~…"; (guard) no note for another sport or a match not in play', () => {
  const t = txt(S.tnHeadHtml(game([[6, 6]], { srv: 'h', pa: '6', ph: '2' }), rec)), nba = S.tnHeadHtml(game([[6, 6]], { srv: 'h' }), { ...rec, sport: 'nba' }), fin = S.tnHeadHtml(game([[6, 4], [6, 4]], { status: 'final', sa: 2 }), rec);
  return [/J\. Away wins the tiebreak ~9\d%/.test(t) && nba === '' && fin === '', [t, nba, fin]];
});

// ── 7. the load and the meetings before the match (tnx) ───────────────────────────────────────────────────────────────────────────────
T('tnxMake keeps numbers only: each side\'s load (the hours to a hundredth — the review: the 12-hour rule on MATCH SET-UP\'s own hours) and the meetings (J. Away 2-1, sets 4-3)', () => {
  const loads = [{ tid: TA, hrs: 22.4, w4: { m: 3, s: 8, min: 410, timed: 8 }, w7: { m: 4, s: 11 } }, { tid: TH, hrs: 46, w4: { m: 1, s: 2, min: 95, timed: 2 }, w7: { m: 2, s: 5 } }];
  const meet = (sets, w) => ({ x: { additionalInfo: { winnerQualifier: w, bestOf: 3 }, awayTeamId: TA, homeTeamId: TH }, s2: sets.map(([me, op]) => ({ me, op, tb: false, won: me > op })) });
  const x = S.tnxMake(loads, [meet([[6, 4], [6, 3]], 'away'), meet([[4, 6], [6, 4], [6, 3]], 'away'), meet([[3, 6], [6, 7]], 'home')], [TA, TH], { awayTeamId: TA });
  return [x && JSON.stringify(x) === JSON.stringify({ ld: [[22.4, 3, 8, 410, 8, 4, 11], [46, 1, 2, 95, 2, 2, 5]], h2h: [2, 1, 4, 3] }), x];
});
T('tnxFresh: MATCH SET-UP\'s own rule — fully timed, 30+ min less on court in 4 days; else 2+ fewer sets; else 12+ h more rest', () => {
  const a = S.tnxFresh([[22, 3, 8, 410, 8, 0, 0], [46, 1, 2, 95, 2, 0, 0]]), b = S.tnxFresh([[22, 2, 6, 0, 0, 0, 0], [40, 1, 3, 0, 0, 0, 0]]), c = S.tnxFresh([[20, 1, 2, 0, 0, 0, 0], [40, 1, 2, 0, 0, 0, 0]]), d = S.tnxFresh([[20, 1, 2, 0, 0, 0, 0], [24, 1, 2, 0, 0, 0, 0]]);
  return [a && a.s === 1 && a.why === '5h15 less on court in 4 days' && b && b.s === 1 && /3 fewer sets/.test(b.why) && c && c.s === 1 && /20 h more rest/.test(c.why) && d === null, [a, b, c, d]];
});
T('the tennis tile before the match: the set maths as kept, the load with the fresher, the meetings', () => {
  const r = mkRec({ tnr: TNR, tnx: { ld: [[22, 3, 8, 410, 8, 4, 11], [46, 1, 2, 95, 2, 2, 5]], h2h: [2, 1, 5, 3] } });
  const t = txt(S.tnPreHtml(r, game([], { status: 'scheduled' }), who));
  return [/^Set maths: J\. Away \d+% ~[\d.]+ games \(middle half \d+–\d+\) · a tiebreak \d+% · a deciding set \d+% · J\. Away: 3 matches, 8 sets in 4 days \(4 matches, 11 sets in 7\), last match 22 h before this one · C\. Home: 1 match, 2 sets in 4 days \(2 matches, 5 sets in 7\), last match 46 h before this one → fresher: C\. Home \(5h15 less on court in 4 days\) · met on Real: J\. Away 2-1 \(sets 5-3\)$/.test(t), t];
});

// ── 8. the match in numbers at the final (tnRes) ──────────────────────────────────────────────────────────────────────────────────────
{
  const sum = { a: TA, h: TH, ended: true, games: 36, pv: 1, sf: 1, pg: 36, sets: [[1, 6, 4, 0, ''], [2, 6, 7, 1, ''], [3, 7, 6, 1, '']],
    S: { away: { sg: 16, held: 14, sp: 100, spw: 70, f1: 60, f1w: 45, s2: 40, s2w: 25, ace: 12, df: 2, bpf: 4, bps: 2, su: 0 }, home: { sg: 15, held: 12, sp: 95, spw: 60, f1: 55, f1w: 40, s2: 40, s2w: 20, ace: 5, df: 4, bpf: 6, bps: 3, su: 0 } },
    P: { away: { sg: 16, held: 14, sp: 100, spw: 70, bpf: 4, bps: 2, tbp: 10, tbw: 6 }, home: { sg: 15, held: 12, sp: 95, spw: 60, bpf: 6, bps: 3, tbp: 12, tbw: 6 } } };
  const R = load(['cur', 'tnResHtml', 'tnTileHtml', 'predHtml', 'view'], { settings: { minConf: 60, open: true }, [`tn2:${GID}`]: JSON.stringify(sum) });
  const fin = game([[6, 4, null, null], [6, 7, 5, 7], [7, 6, 7, 3]], { status: 'final', sa: 2, sh: 1, w: 'away' });
  T('tnRes: the final tile — the sets the winner\'s way with the tiebreak loser\'s points, holds and breaks (every point read), aces and double faults (every game), and the set maths\' call before it', () => {
    Object.assign(R.cur, { sport: 'tennis', preds: { pre: rec, live: null, half: null, live2: null }, data: rec, game: fin });
    const t = txt(R.tnResHtml(rec, fin, who));
    return [/^J\. Away 6-4 6-7\(5\) 7-6\(3\) 36 games, 2 tiebreaks · held: J\. Away 14\/16, C\. Home 12\/15 · breaks 3-2 · aces 12-5 · double faults 2-4 \(J\. Away first\) · the set maths before the match: J\. Away \d+% ✓, ~[\d.]+ games$/.test(t), t];
  });
  T('…a home winner reads his own way ("C. Home 4-6 …" is "C. Home 6-4 …"), and (guard) with no summary kept, no counts (a summary from a sample: v167i_rev_unit.js i8)', () => {
    const f2 = game([[4, 6], [6, 3], [3, 6]], { status: 'final', sa: 1, sh: 2, w: 'home', id: 7703 }), t = txt(R.tnResHtml(rec, f2, who));
    return [/^C\. Home 6-4 3-6 6-3 28 games · the set maths before the match: J\. Away \d+% ✗/.test(t) && !/aces/.test(t), t];
  });
}

// ── 9. the panel: the tile and the LIVE note where they belong ────────────────────────────────────────────────────────────────────────
T('the panel in play: the "Match" tile in the headline (a row of its own) and the tennis note under the LIVE line (2-1 with C. Home to serve game 4: on serve)', () => {
  const g = game([[6, 3], [2, 1]], { srv: 'h', pa: '15', ph: '30', sa: 1 });
  Object.assign(S.cur, { sport: 'tennis', key: `tennis:${GID}`, gameId: GID, watch: { sport: 'tennis', id: GID }, game: g, gameAt: Date.now(), data: rec, preds: { pre: rec, live: null, half: null, live2: null }, liveBox: [], livePeriods: [], liveTeamBox: [], liveInjuries: [], boxAt: Date.now(), phase: 'done' });
  S.view.open = true; S.view.tab = 'team';
  const h = String(S.predHtml()), head = (h.match(/<div class="headline">[^]*?<div class="tabs/) || [''])[0];
  const tile = /<div class="tile tnt" style="grid-column:1\/-1"><div class="k">Match<\/div><div class="v">Set maths: J\. Away <b>\d+%<\/b>/.test(head);
  const note = /<div class="live"[^]*?<div class="warn note tnh"[^>]*>C\. Home serving · on serve in set 2 · C\. Home holds from here ~\d+%/.test(h);
  return [tile && note, [tile, note, txt(head).slice(0, 300)]];
});
T('(guard) another sport\'s panel draws no tennis tile', () => { const t = S.tnTileHtml({ ...rec, sport: 'nba' }); return [t === '', t]; });
T('(guard) tennis\'s set settling is untouched: a set\'s winner still settles by its score (tnDecided)', () => {
  const v = S.tnDecided({ market: 'Set 1 Winner', pick: 'J. Away' }, 'J. Away', game([[6, 3], [1, 0]], { sa: 1 }), NM); return [v === 'won', v];
});
done();
