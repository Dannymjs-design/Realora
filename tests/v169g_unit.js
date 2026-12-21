// tests/v169g_unit.js — 1.69.0 (g): baseball, tennis, UFC and golf — the readings the v1.68.0 report asked for, and the markets Real lists
// for these sports that the panel could not project, follow, settle or key (the user, Dec 17 2026: "I want improved sections across all
// sports it's not covering all the markets"; both meanings, the readings and the markets).
//  Tennis: BREAK COUNT PACE (each player's breaks a set and break points a return game from his own matches, and tonight his breaks, return
//  games and break points by how many sets it goes — the set maths walked game by game: tnBrkSet / tnBrkMatch), SERVE & RETURN's aces and
//  double faults tonight (tnServeCounts); tnDecided settles a player's own games, the games and sets handicaps, set betting and a set's
//  tiebreak by the set rows (tnDecided169).
//  UFC: STRIKES & TAKEDOWNS PER MINUTE by how the fight ends (ufcStrikesEnd), GAME FLOW's decisions and cards (ufcCards); ufJudge settles
//  "X wins 30-27" by the cards — it was read as who wins — and a unanimous / split / majority decision by Real's word (ufCardsJudge).
//  Golf: KEY PLAYERS' finishes counted (golfKeyFin), LAST YEAR AT THIS EVENT read both ways (golfLastYear); a card's finishing-position line
//  (gfPlaceTxt) and a head-to-head (gfH2h) by Real's leaderboard.
//  Baseball: "Hits + Runs + Errors" was counted as the hits alone (a pick counting hits settled on them) — its own count now (HRE_RE,
//  HRE_ALTS, hreCount), and its own bet key.
// Every fixture is made up in Real's shapes (REAL-DATA.md). Each check fails on the build before (54c95dd) and passes on this one.
//   node tests/v169g_unit.js   (RP_FILE=<another copy> runs it against that copy)
'use strict';
process.env.TZ = 'UTC';
const fs = require('fs'), path = require('path');
const { load: load0, check, done } = require('./_script');
const FILE = process.env.RP_FILE || undefined;
const SRC = fs.readFileSync(FILE || path.join(__dirname, '..', 'real-predictor.user.js'), 'utf8');
const has = n => new RegExp(`(?:function\\*?\\s+${n}\\s*\\(|(?:const|let|var)\\s+${n}\\s*=|,\\s*${n}\\s*=)`).test(SRC);
const load = (names, store = {}, opts = {}) => load0(names.filter(n => has(n.replace(/^~/, ''))), store, { ...opts, ...(FILE ? { file: FILE } : {}) });
const T = (what, f) => { let r; try { r = f(); } catch (e) { return check(what, false, `threw: ${e && e.message}`); } check(what, !!r[0], r[1]); };
const near = (a, b, e = 1e-6) => Number.isFinite(a) && Math.abs(a - b) < e;
const clean = t => typeof t === 'string' && !/undefined|NaN|Infinity|\[object/.test(t);
const sec = (txt, name) => { const i = txt.indexOf('\n# ' + name); if (i < 0) return ''; const j = txt.indexOf('\n# ', i + 3); return txt.slice(i, j < 0 ? undefined : j); };
const NOW = new Date('2026-12-17T15:00:00Z');

const S0 = load(['cur', 'settings', 'tnBrkSet', 'tnBrkMatch', 'tnRatesOf', 'tnBreakPace', 'tnServeCounts', 'matchDist', 'tnDecided', 'scoreDecided', 'playReadings', 'READING_SYSTEM', 'fixCover', 'FIX_BUILT_V',
  'ufcFight', 'ufcDistance', 'ufcStrikes', 'ufcStrikesEnd', 'ufcCards', 'ufSurv', 'ufFinMin', 'ufEnd', 'ufJudge', 'brief',
  'golfKeyFin', 'golfLastYear', 'gfRowsOf', 'gfStand', 'gfH2h', 'gfCardHtml',
  'trackPick', 'settleOf', 'teamStatAlts', 'betOf', 'hreCount'], { settings: { minConf: 60, learn: false, open: true } });
// (a name another copy of the script doesn't have reads as a function giving nothing, so the copy reports rather than stops)
const S = new Proxy(S0, { get: (o, k) => (k in o || typeof k !== 'string' ? o[k] : () => null) });

// ===================================================================== tennis: the set maths walked game by game
T('tennis (1): a set where every game is held goes 6-6 to the tiebreak — no break either way, six service games each, the next set served by the one who received the tiebreak\'s first point', () => {
  const m = S.tnBrkSet(1, 1, 0.5, 'A'), live = m ? [...m].filter(([, v]) => v[0] > 0) : [], a = m && m.get('A|0|0|B'), b = m && m.get('B|0|0|B');
  return [live.length === 2 && a && b && near(a[0], 0.5) && near(a[1], 3) && near(a[2], 3) && near(b[0], 0.5) && near(b[1], 3), live]; });
T('tennis (1): the match walked set by set says what matchDist says — a deciding set at .80 / .75 holds, best of 3; best of 5 at even holds 3 / 4 / 5 sets 25% / 37.5% / 37.5% — and its chances add up to 1', () => {
  const M = S.tnBrkMatch(0.8, 0.75, 0.65, 0.62, 3), md = S.matchDist(0.8, 0.75, 0.65, 0.62, 3), F = S.tnBrkMatch(0.8, 0.8, 0.64, 0.64, 5);
  const tot = M ? Object.values(M.byN).reduce((a, n) => a + n.p, 0) : 0;
  return [M && near(M.byN[3].p, md.decider, 1e-6) && near(tot, 1, 1e-6) && F && near(F.byN[3].p, 0.25, 1e-6) && near(F.byN[4].p, 0.375, 1e-6) && near(F.byN[5].p, 0.375, 1e-6), M && { d3: M.byN[3].p, md: md.decider, tot }]; });
T('tennis (1): each player\'s breaks are his return games times the other\'s break chance (Wald: E[breaks by A] = (1 − hB) × E[B\'s service games]) — and even players break alike', () => {
  const M = S.tnBrkMatch(0.82, 0.7, 0.66, 0.6, 3), sB = M ? Object.values(M.byN).reduce((a, n) => a + n.sB, 0) : 0, sA = M ? Object.values(M.byN).reduce((a, n) => a + n.sA, 0) : 0, E = S.tnBrkMatch(0.78, 0.78, 0.63, 0.63, 3);
  return [M && near(M.eA, (1 - 0.7) * sB, 1e-6) && near(M.eB, (1 - 0.82) * sA, 1e-6) && E && near(E.eA, E.eB, 1e-9), M && { eA: M.eA, want: 0.3 * sB }]; });
T('tennis (1): live, from a set up and 3-2 with the leader serving — only the games still to come, and no match longer than it can be', () => {
  const L = S.tnBrkMatch(0.8, 0.75, 0.65, 0.62, 3, { sa: 1, sb: 0, ga: 3, gb: 2, srv: 'A' }), ns = L ? Object.keys(L.byN).map(Number) : [];
  return [L && ns.every(n => n === 2 || n === 3) && L.byN[2].p > 0.5 && L.eA < 2 && L.eA > 0, L && { ns, p2: L.byN[2] && L.byN[2].p, eA: L.eA }]; });

// ===================================================================== tennis: BREAK COUNT PACE and SERVE & RETURN's counts, the briefing
const PA = 11, PB = 22, PX = 33;
const side = (sg, held, sp, spw, bpf, bps) => ({ sg, held, sp, spw, bpf, bps, tbp: 0, tbw: 0 });
const Sx = (sg, held, sp, ace, df) => ({ sg, held, sp, spw: Math.round(sp * 0.65), f1: Math.round(sp * 0.6), f1w: Math.round(sp * 0.45), s2: Math.round(sp * 0.4), s2w: Math.round(sp * 0.2), ace, df, bpf: 2, bps: 1, su: 0 });
const tm = (a, h, whole) => ({ a, h, ended: true, pv: 1, sets: [[1, 6, 4, 0, '40m'], [2, 6, 3, 0, '35m']], games: whole ? 19 : 3, pg: 19,
  S: { away: whole ? Sx(10, 9, 60, 5, 2) : Sx(2, 1, 16, 1, 1), home: whole ? Sx(9, 6, 55, 3, 3) : Sx(1, 0, 10, 0, 1) }, P: { away: side(10, 9, 60, 40, 3, 2), home: side(9, 6, 55, 33, 7, 4) } });
const tennis = {}; { let k = 1; for (let i = 0; i < 5; i++) { tennis[k++] = tm(PA, PX, i < 3); tennis[k++] = tm(PX, PB, i < 2); } }
const tnD = (o = {}) => ({ teamIds: [PA, PB], extra: { tennis, ...(o.now ? { tennisNow: o.now } : {}) }, live: !!o.live, game: o.game, stats: null, players: { players: [] }, deep: {}, key: [], feeds: [], teamData: [null, { games: [] }, null, null, { games: [] }, null], teamFeeds: [] });
const tnG = { id: 9, sport: 'tennis', status: 'scheduled', dateTime: NOW.toISOString(), awayTeamId: PA, homeTeamId: PB, additionalInfo: { bestOf: 3 } };
const tnk = t => (t === PA ? 'R. Blanch' : t === PB ? 'M. Landaluce' : 'X');
T('tennis (2): BREAK COUNT PACE — each player\'s breaks a set from the matches with every game read, his break points a return game and their conversion from every point, his break points faced on serve', () => {
  const t = S.tnBreakPace(tnD(), tnG, tnk) || '';
  return [t.includes('R. Blanch — 5 matches with every game read: broke 1.50 times a set (15 in 10 sets') && t.includes('was broken 0.50 a set') && t.includes('every point read (45 return games): breaks in 33% of return games, earns 0.78 break points a return game and converts 43%') && t.includes('on serve faces 0.30 break points a service game, saves 67%') && clean(t), t]; });
T('tennis (2): …then tonight by the set maths\' holds: each one\'s breaks in the match, by how many sets it goes (with the return games and the break points they come from), and the breaks-of-serve lines', () => {
  const t = S.tnBreakPace(tnD(), tnG, tnk) || '', R = S.tnRatesOf(tnD(), tnG), M = R && S.tnBrkMatch(R.hA, R.hB, R.sA, R.sB, 3);
  return [M && t.includes(`→ tonight (the set maths' holds: R. Blanch ~${Math.round(100 * R.hA)}%, M. Landaluce ~${Math.round(100 * R.hB)}%`) && t.includes(`R. Blanch breaks ~${M.eA.toFixed(1)} times in the match, M. Landaluce ~${M.eB.toFixed(1)}`) && /\n {2}2 sets \(\d+%\): R\. Blanch ~[\d.]+ breaks on ~[\d.]+ return games \(~[\d.]+ break points\)/.test(t) && /\n {2}3 sets \(\d+%\)/.test(t) && /breaks of serve — R\. Blanch: over [\d.]+ \d+%/.test(t), t]; });
T('tennis (2): live, the breaks still to come from the score — the set being played from its games — and tonight\'s breaks so far from every point', () => {
  const g = { ...tnG, status: 'inprogress', awayTeamScore: 1, homeTeamScore: 0, period: 2, additionalInfo: { bestOf: 3, awayScoreInfo: { isServing: true, setScores: [{ games: 6, isWinner: true }, { games: 3 }] }, homeScoreInfo: { setScores: [{ games: 4 }, { games: 2 }] } } };
  const t = S.tnBreakPace(tnD({ live: true, now: { a: PA, h: PB, P: { away: side(5, 4, 30, 20, 1, 0), home: side(5, 4, 30, 18, 2, 1) } } }), g, tnk) || '';
  return [/RIGHT NOW \(sets 1-0, 3-2 in the set being played; the breaks already in this set not counted\): still to come R\. Blanch ~[\d.]+ breaks/.test(t) && t.includes('so far tonight (every point Real\'s set histories hold): R. Blanch broke 1, M. Landaluce 1'), t]; });
T('tennis (3): SERVE & RETURN\'s aces and double faults a service game — from the matches Real listed whole, else his notable games\' rate a point × his points a service game — met with tonight\'s service games by sets', () => {
  const t = S.tnServeCounts(tnD(), tnG, tnk) || '', R = S.tnRatesOf(tnD(), tnG), M = R && S.tnBrkMatch(R.hA, R.hB, R.sA, R.sB, 3);
  const eg = M ? Object.values(M.byN).reduce((a, n) => a + n.sA, 0) : 0; // (R. Blanch's service games tonight, by chance)
  return [M && t.includes('R. Blanch — aces 0.50 and double faults 0.20 a service game (3 matches Real listed whole (30 service games') && t.includes(`aces ~${(0.5 * eg).toFixed(1)}`) && /M\. Landaluce — aces 0\.26 and double faults 0\.39 a service game \(estimate: his notable games' rate a service point \(140 points\)/.test(t) && /double faults ~[\d.]+ \(over \d\.5 \d+%/.test(t), t]; });
T('tennis (4): the briefing — BREAK COUNT PACE after the model, and SERVE & RETURN carries tonight\'s counts', () => {
  const L = []; S.playReadings(tnD({ game: tnG }), L, { tk: tnk, sport: 'tennis', solo: true, game: tnG }); const txt = L.join('\n');
  return [/\n# BREAK COUNT PACE \(tennis: /.test(txt) && txt.indexOf('# BREAK COUNT PACE') > txt.indexOf('# SETS & TOTAL GAMES MODEL') && /Aces and double faults tonight/.test(sec(txt, 'SERVE & RETURN')) && clean(txt), txt.slice(txt.indexOf('# BREAK COUNT'), txt.indexOf('# BREAK COUNT') + 300)]; });
T('tennis (4): READING_SYSTEM says what each is for; the misses\' "breaks per set" asks map to it (FIX_BUILT\'s row since 13 — FIX_BUILT_V left for the merge); "BREAK POINTS" stays SERVE & RETURN\'s', () => [
  /BREAK COUNT PACE each player's breaks a set/.test(S.READING_SYSTEM || '') && /SERVE & RETURN's aces and double faults a service game met with tonight's service games/.test(S.READING_SYSTEM || '') && S.fixCover('BREAKS PER SET', 'tennis', 12) === 'BREAK COUNT PACE' && S.fixCover('BREAK POINT VOLUME', 'tennis', 12) === 'BREAK COUNT PACE' && S.fixCover('BREAK COUNT PACE', 'tennis', 12) === 'BREAK COUNT PACE' && S.fixCover('BREAK POINTS', 'tennis', 12) === 'SERVE & RETURN' && S.FIX_BUILT_V >= 13 /* (1.70.12 (p) made it 14 — PERIOD SHARES) (the merge bumped it once) */,
  [S.fixCover('BREAKS PER SET', 'tennis', 12), S.FIX_BUILT_V]]);

// ===================================================================== tennis: the markets the set rows settle
const NM = { a: ['J. Away', 'Joe Away'], h: ['C. Home', 'Carl Home'] };
const tset = (sets, x = {}) => ({ id: 1, sport: 'tennis', status: x.status || 'inprogress', isClosed: x.status === 'final', period: sets.length, awayTeamId: 1, homeTeamId: 2, awayTeamScore: x.sa ?? 0, homeTeamScore: x.sh ?? 0,
  additionalInfo: { bestOf: 3, awayScoreInfo: { setScores: sets.map(s => ({ games: s[0], isWinner: s[0] > s[1] && s[0] >= 6, tiebreak: s[2] ?? null })) }, homeScoreInfo: { setScores: sets.map(s => ({ games: s[1], isWinner: s[1] > s[0] && s[1] >= 6, tiebreak: s[3] ?? null })) } } });
const TD = (m, pk, g, team) => S.tnDecided({ market: m, team }, pk, g, NM);
const live = tset([[6, 4], [3, 2]], { sa: 1 }), fin = tset([[6, 4], [4, 6], [6, 3]], { sa: 2, sh: 1, status: 'final' }), l11 = tset([[6, 4], [4, 6], [2, 1]], { sa: 1, sh: 1 });
T('tennis (5): a player\'s own games won — the Over won once he has more (9 games, Over 8.5), the Under lost; at the end by his games (16: Over 15.5 ✓, Under 16.5 ✓); a match total with Claude\'s side on it is still the match\'s', () => {
  const v = [TD('Joe Away Total Games Won', 'Over 8.5', live), TD('Joe Away Total Games Won', 'Under 8.5', live), TD('Joe Away Total Games Won', 'Over 12.5', live), TD('Joe Away Total Games Won', 'Over 15.5', fin), TD('Joe Away Total Games Won', 'Under 16.5', fin), TD('Player Games Won', 'Over 12.5', fin, 'C. Home'), TD('Total Games', 'Over 22.5', fin, 'J. Away')];
  return [v.join() === 'won,lost,,won,won,won,', v]; });
T('tennis (5): the games handicap at the end (16-13: Away −3.5 ✗, Home +3.5 ✓, Home +2.5 ✗) and the sets handicap — live too, once the margin can\'t come back (1-1 in sets: Away −1.5 lost)', () => {
  const v = [TD('Game Handicap', 'Joe Away -3.5', fin), TD('Game Handicap', 'Carl Home +3.5', fin), TD('Game Handicap', 'Carl Home +2.5', fin), TD('Game Handicap', 'Joe Away -3.5', live), TD('Set Handicap', 'Joe Away -1.5', fin), TD('Set Handicap', 'Carl Home +1.5', fin), TD('Set Handicap', 'Joe Away -1.5', l11)];
  return [v.join() === 'lost,won,lost,,lost,won,lost', v]; });
T('tennis (5): set betting by the sets — Away 2-1 ✓ at the end, 2-0 lost as soon as the other takes a set, a "2-1" naming no player left alone; a set\'s tiebreak by its own row', () => {
  const tb = tset([[7, 6, 7, 5], [3, 2]], { sa: 1 });
  const v = [TD('Set Betting', 'Joe Away 2-1', fin), TD('Set Betting', 'Carl Home 2-1', fin), TD('Set Betting', 'Joe Away 2-0', l11), TD('Set Betting', 'Joe Away 2-1', l11), TD('Correct Score', '2-1', l11), TD('Set 1 Tiebreak', 'Yes', tb), TD('Set 1 Tiebreak', 'No', tb), TD('Set 1 Tiebreak', 'Yes', live)];
  return [v.join() === 'won,lost,lost,,,won,lost,lost' && S.scoreDecided({ market: 'Set Betting' }, 'Joe Away 2-1', fin, NM, 'tennis') === 'won', v]; });

// ===================================================================== UFC: the cards, the decisions, the strikes by how it ends
const unm = { a: ['A. Daniyalbekov', 'Abus Daniyalbekov', 'DAN'], h: ['M. Oliveira', 'Mario Oliveira', 'MO'] };
const ufG = (ar, hr, ctx) => ({ id: 5, sport: 'ufc', status: 'final', isClosed: true, awayTeamId: 1, homeTeamId: 2, awayResult: ar, homeResult: hr, context: ctx, awayTeamScore: 0, homeTeamScore: 0 });
const E1 = S.ufEnd(ufG('UD', 'L', 'Main · R3\n29-28, 30-27, 29-28')), E2 = S.ufEnd(ufG('UD', 'L', 'Main · R3\n30-27, 30-27, 30-27')), E3 = S.ufEnd(ufG('SD', 'L', 'Main · R3\n29-28, 28-29, 29-28')), E4 = S.ufEnd(ufG('KO/TKO', 'L', 'Main · R2, 1:02\nPunch'));
const UJ = (m, pk, E) => S.ufJudge({ market: m, pick: pk }, E, unm);
T('ufc (6): "Daniyalbekov wins 30-27" by the cards — it was judged as who wins: a mix of cards is left to the review; all three 30-27 ✓; no card 30-27 (a split) ✗; a finish ✗ — and its No the other way', () => {
  const v = [UJ('Daniyalbekov wins 30-27', 'No', E1), UJ('Daniyalbekov wins 30-27', 'Yes', E2), UJ('Daniyalbekov wins 30-27', 'No', E2), UJ('Daniyalbekov wins 30-27', 'Yes', E3), UJ('Daniyalbekov wins 30-27', 'No', E3), UJ('Daniyalbekov wins 30-27', 'Yes', E4), UJ('Oliveira wins 30-27', 'No', E2)];
  return [v.join() === ',won,lost,lost,won,lost,won', v]; });
T('ufc (6): a unanimous, split or majority decision by Real\'s own word (UD / SD / MD) — a split on a unanimous decision is lost; a plain decision and the moneyline as before', () => {
  const v = [UJ('Daniyalbekov wins by unanimous decision', 'Yes', E1), UJ('Daniyalbekov by split decision', 'Yes', E1), UJ('Daniyalbekov by split decision', 'Yes', E3), UJ('Daniyalbekov by split decision', 'Yes', E4), UJ('Daniyalbekov wins by decision', 'Yes', E3), UJ('Moneyline', 'Daniyalbekov', E3)];
  return [v.join() === 'won,lost,won,lost,won,won', v]; });
let fid = 12000;
const UA = 4146, UH = 4208;
const fight = (me, opp, mine, theirs, context, daysAgo, home = false) => ({ id: ++fid, sport: 'ufc', season: 2023, status: 'final', isClosed: true, day: new Date(+NOW - daysAgo * 864e5).toISOString().slice(0, 10), dateTime: new Date(+NOW - daysAgo * 864e5).toISOString(),
  awayTeamId: home ? opp : me, homeTeamId: home ? me : opp, awayResult: home ? theirs : mine, homeResult: home ? mine : theirs, awayTeamScore: 0, homeTeamScore: 0, context, period: 1 });
const fa = [fight(UA, 9001, 'L', 'UD', 'Prelims · R3\n27-30, 27-30, 27-30', 70), fight(UA, 9002, 'L', 'UD', 'Prelims · R3\n27-30, 28-29, 27-30', 220), fight(UA, 9003, 'KO/TKO', 'L', 'Prelims · R3, 3:17\nPunches', 455),
  fight(UA, 9004, 'UD', 'L', 'Main · R3\n30-27, 30-27, 29-28', 660, true), fight(UA, 9005, 'UD', 'L', 'Main · R3\n30-27, 29-28, 29-28', 800), fight(UA, 9006, 'KO/TKO', 'L', 'Main · R1, 1:10\nKnee', 900), fight(UA, 9007, 'L', 'Sub', 'Prelims · R2, :30\nGuillotine', 1000), fight(UA, 9008, 'SD', 'L', 'Prelims · R3\n29-28, 28-29, 29-28', 1100)];
const fh = [fight(UH, 9101, 'UD', 'L', 'Prelims · R3\n30-27, 30-27, 30-27', 120), fight(UH, 9102, 'KO/TKO', 'L', 'Prelims · R1, 4:00\nPunches', 300), fight(UH, 9103, 'KO/TKO', 'L', 'Prelims · R1, 2:00\nPunch', 400), fight(UH, 9104, 'KO/TKO', 'L', 'Prelims · R2, 2:30\nElbows', 500, true),
  fight(UH, 9105, 'Sub', 'L', 'Prelims · R1, 1:00\nArm Triangle', 600), fight(UH, 9106, 'L', 'KO/TKO', 'Prelims · R3, 4:00\nPunches', 700), fight(UH, 9107, 'UD', 'L', 'Prelims · R3\n29-28, 29-28, 29-28', 800)];
const ufc0 = { id: 13304, sport: 'ufc', season: 2023, status: 'scheduled', isClosed: false, dateTime: NOW.toISOString(), awayTeamId: UA, homeTeamId: UH, context: 'Prelims · MW\n3 Rnd (5-5-5)' };
const sv = (label, value) => ({ statType: 0, rank: null, label, displayLabel: label, display: null, value });
const rates = (games, l) => ({ statsInfo: { teamId: null, games, categories: ['Striking', 'Grappling'], stats: { Striking: [sv('SLpM', l[0]), sv('SApM', l[1]), sv('Str. Acc', l[2]), sv('Str. Def', l[3]), sv('KD Avg', l[4])], Grappling: [sv('TD Avg', l[5]), sv('TD Acc', l[6]), sv('TD Def', l[7]), sv('Sub Avg', l[8]), sv('Fight Time', l[9])] } } });
const ufD = () => ({ game: ufc0, live: false, stats: null, players: { players: [] }, teamIds: [UA, UH], deep: {}, key: [], feeds: [], plays: null, extra: {},
  teamData: [null, { games: fa.slice(0, 4) }, { team: { id: UA, key: 'RB', name: 'Robert Bryczek' } }, null, { games: fh.slice(0, 3) }, { team: { id: UH, key: 'AD', name: 'Anvarbek Daniyalbekov' } }],
  teamFeeds: [{ games: fa.slice(4), ...rates(8, ['2.72', '3.74', '40%', '54%', '0.26', '0.26', '0%', '79%', '0.26', '14:11']) }, { games: fh.slice(3), ...rates(7, ['4.10', '2.60', '52%', '61%', '0.80', '2.40', '48%', '70%', '0.90', '9:30']) }] });
const uk = t => (t === UA ? 'Robert Bryczek' : t === UH ? 'Anvarbek Daniyalbekov' : 'F' + t);
T('ufc (7): STRIKES & TAKEDOWNS PER MINUTE by how the fight ends — a finish in each round (its chance, the mean minute) and the distance, the chances adding up to 1, each fighter\'s strikes then', () => {
  const d = ufD(), u = S.ufcDistance(d, ufc0, uk), t = S.ufcStrikes(d, ufc0, uk, u) || '', h = u.h, ra = (2.72 + 2.60) / 2, rb = (4.10 + 3.74) / 2;
  const ends = [1, 2, 3].map(k => Math.pow(1 - h, k - 1) * h), dist = Math.pow(1 - h, 3), P0 = v => `${Math.round(100 * v)}%`;
  return [near(ends.reduce((a, v) => a + v, 0) + dist, 1, 1e-9) && near(dist, u.pDist, 1e-9) && t.includes(`→ by how it ends (a finish ~${P0(h)} a round, as the distance line has it): finished in round 1 ${P0(ends[0])}, ~${S.ufFinMin(1, h).toFixed(1)} min: Robert Bryczek ~${Math.round(ra * S.ufFinMin(1, h))}`) && t.includes(`the distance ${P0(dist)}, ~15.0 min: Robert Bryczek ~${Math.round(ra * 15)}`) && t.includes(`Anvarbek Daniyalbekov ~${Math.round(rb * 15)} (`) && clean(t), t.slice(t.indexOf('→ by how'), t.indexOf('→ by how') + 400)]; });
T('ufc (7): …and each strikes line as the minutes it needs at his rate, against how often the fight lasts that long (the distance line\'s finish chance a round as a constant hazard: (1 − h)^(t/5))', () => {
  const d = ufD(), u = S.ufcDistance(d, ufc0, uk), t = S.ufcStrikes(d, ufc0, uk, u) || '', ra = (2.72 + 2.60) / 2, need = 30 / ra;
  return [t.includes(`over 29.5 needs ~${need.toFixed(1)} min — the fight lasts that long ${Math.round(100 * Math.pow(1 - u.h, need / 5))}%`) && near(S.ufSurv(need, u.h, 3), Math.pow(1 - u.h, need / 5), 1e-12) && S.ufSurv(15.5, u.h, 3) === 0 && /a round begun lasts ~[\d.]+ min on average/.test(t), (t.match(/→ Robert Bryczek's significant strikes[^\n]*/) || [''])[0]]; });
T('ufc (8): GAME FLOW\'s decisions and cards — each fighter\'s decisions on file by Real\'s word, his cards (his score first, whichever way Real writes them), the clean sweeps; tonight a decision to each and "wins 30-27" on all three cards and on at least one', () => {
  const d = ufD(), u = S.ufcDistance(d, ufc0, uk), t = S.ufcCards(d, ufc0, uk, u) || '';
  return [t.includes('Robert Bryczek — 5 decisions on file: won 3 (UD 2, SD 1), lost 2 (UD 2) · his cards (his score first): 27-30 ×5, 29-28 ×5, 30-27 ×3, 28-29 ×2 · a clean sweep (every card by the most) in 1 of 5 — 0 his') && t.includes('Anvarbek Daniyalbekov — 2 decisions on file: won 2 (UD 2), lost 0') && /→ tonight \(3 rounds\): the distance ~\d+% \(the line above\); a decision to Robert Bryczek ~\d+%, to Anvarbek Daniyalbekov ~\d+%/.test(t) && /Anvarbek Daniyalbekov ~\d+% \/ ~\d+% — "wins 30-27" is a decision win by that score/.test(t), t]; });
T('ufc (8): both reach the briefing — GAME FLOW and STRIKES & TAKEDOWNS PER MINUTE — and READING_SYSTEM says what they are for', () => {
  const txt = S.brief({ ...ufD(), feeds: [] }) || '';
  return [/\nRobert Bryczek — 5 decisions on file/.test(sec(txt, 'GAME FLOW')) && /→ by how it ends/.test(sec(txt, 'STRIKES & TAKEDOWNS PER MINUTE')) && clean(txt) && /STRIKES & TAKEDOWNS PER MINUTE by how the fight ends/.test(S.READING_SYSTEM || '') && /GAME FLOW's decisions and cards/.test(S.READING_SYSTEM || ''), sec(txt, 'GAME FLOW').slice(-600)]; });

// ===================================================================== golf: finishes counted, last year both ways, the cards
const gpl = (id, first, last) => ({ id, sport: 'golf', firstName: first, lastName: last, displayName: `${first} ${last}`, teamId: 312911 });
const lrow = (gid, pos, par, k) => ({ gameId: gid, gameStatus: 'final', dateTime: new Date(+NOW - (k + 1) * 7 * 864e5).toISOString(), position: pos, positionDisplay: pos, statValues: [{ label: '+/-', value: par === 0 ? 'E' : par > 0 ? `+${par}` : String(par) }] });
const kim = { playerBoxScores: [['T8', -12], ['T14', -9], ['CUT', 3], ['T3', -15], ['T22', -6], ['T9', -11], ['T40', -2], ['2', -16]].map(([p, v], k) => lrow(600 + k, p, v, k)) };
T('golf (9): KEY PLAYERS — a golfer\'s finishes counted (top 5 / 10 / 20, inside 10.5 / 20.5 / 30.5, cuts, the median finish) and his score to par where he made the cut', () => {
  const t = S.golfKeyFin(kim, { id: 1 }) || '';
  return [t === 'finishes, last 8 events: top 5 2/8, top 10 4/8, top 20 5/8, cuts made 7/8 · median finish 11.5 (a missed cut as 70), 9 where he made the cut · finished inside 10.5 in 4 of 8, inside 20.5 in 5, inside 30.5 in 6 · score to par where he made the cut: −12, −9, −15, −6, −11, −2, −16 (median −11; courses differ — set it against LAST YEAR AT THIS EVENT\'s scores)', t]; });
const ly = []; for (let i = 0; i < 40; i++) ly.push({ player: gpl(300 + i, 'G' + i, 'Last' + i), position: String(i + 1), positionDisplay: String(i + 1), statValues: [{ label: '+/-', value: String(-18 + Math.floor(i / 2)) }] });
T('golf (9): LAST YEAR AT THIS EVENT read both ways — the score each place took, how many finished at or under each score, and a key golfer\'s usual finish at that place\'s score', () => {
  const t = S.golfLastYear(ly, { key: [gpl(1, 'Tom', 'Kim')], feeds: [kim] }, { id: 1 }, p => p.displayName) || '';
  return [t.includes('the score each place took: 1st −18, 3rd −17, 5th −16, 10th −14, 15th −11, 20th −9, 30th −4') && t.includes('golfers at or under each score: −18 2, −17 4, −16 6, −15 8, −14 10, −13 12') && t.includes('Tom Kim 9th → ~−14'), t]; });
const grow = (p, pos, par, thru = 'F', rnd = 4) => ({ id: 9e9 + p.id, sport: 'golf', playerId: p.id, teamId: 312911, player: p, position: pos, positionDisplay: pos, currentRound: rnd, thru, roundScores: [68, 69, 70, 68].slice(0, rnd),
  statValues: [{ label: '+/-', value: par === 0 ? 'E' : par > 0 ? `+${par}` : String(par) }, { label: 'thru', value: thru }] });
const board = []; { const pars = []; for (let i = 0; i < 30; i++) pars.push(-16 + Math.floor(i / 2)); pars.forEach((v, i) => { const same = pars.filter(x => x === v).length, first = pars.indexOf(v) + 1, p = i === 7 ? gpl(107, 'Xander', 'Schauffele') : i === 14 ? gpl(114, 'Tom', 'Kim') : gpl(200 + i, 'G' + i, 'Golfer' + i); board.push(grow(p, `${same > 1 ? 'T' : ''}${first}`, v, '12', 4)); }); }
T('golf (10): a finishing-position line on a card — "finish under 10.5" needs 10th or better: where he is now, the places to spare or behind, and the score 10th place has now', () => {
  const rows = S.gfRowsOf(board) || [], x = rows.find(r => r.b.playerId === 107), k = rows.find(r => r.b.playerId === 114), s = S.gfStand(x, 'T. Schauffele finish under 10.5', rows, 4) || '', s2 = S.gfStand(k, 'Kim Finishing Position over 10.5', rows, 4) || '';
  return [s.includes('Under 10.5 needs 10th or better: T7 now, 3 places to spare · 10th place is −12 now') && s2.includes('Over 10.5 needs 11th or worse: T15 now, 4 places to spare · 11th place is −11 now'), [s, s2]]; });
T('golf (10): a head-to-head names both golfers by Real\'s leaderboard — each one\'s score and place and who is ahead by how many', () => {
  const rows = S.gfRowsOf(board) || [], h = S.gfH2h({ market: 'Schauffele vs Kim — Head to Head', pick: 'Kim' }, rows, false) || '', f = S.gfH2h({ market: 'Schauffele vs Kim — Head to Head', pick: 'Schauffele' }, rows, true) || '';
  return [h === 'head to head: Kim −9 (T15) vs Schauffele −13 (T7) — Kim 4 behind' && f === 'head to head: Schauffele −13 (T7) vs Kim −9 (T15) — Schauffele finished ahead', [h, f]]; });
T('golf (10): both readings reach the briefing — KEY PLAYERS\' golf lines and LAST YEAR AT THIS EVENT both ways — and READING_SYSTEM names them', () => {
  const gG = { id: 12026491, sport: 'golf', status: 'scheduled', period: 1, dateTime: NOW.toISOString(), homeTeamId: 1, awayTeamId: 2 };
  const dG = { game: gG, live: false, stats: { playerBoxScores: [], metadata: { tournamentName: 'The Made Up Open' }, previousYearGame: { id: 777 } }, players: { players: [] }, teamIds: [2, 1], deep: { 777: { playerBoxScores: ly } }, key: [gpl(114, 'Tom', 'Kim')], feeds: [kim], teamData: [], extra: {}, teamFeeds: [] };
  let b = ''; try { b = S.brief(dG) || ''; } catch (e) { b = 'THREW ' + e.message; }
  return [/\nLast year read both ways — the score each place took: 1st −18/.test(sec(b, 'LAST YEAR AT THIS EVENT')) && /\nfinishes, last 8 events: top 5 2\/8/.test(b.slice(b.indexOf('# KEY PLAYERS'))) && /KEY PLAYERS' finishes counted \(top 5 \/ 10 \/ 20/.test(S.READING_SYSTEM || '') && /LAST YEAR AT THIS EVENT read both ways/.test(S.READING_SYSTEM || ''), b.slice(b.indexOf('# LAST YEAR'), b.indexOf('# LAST YEAR') + 500)]; });

// ===================================================================== baseball: hits + runs + errors
const bnm = { a: ['NYY', 'New York', 'Yankees'], h: ['BOS', 'Boston', 'Red Sox'] };
const bpred = { projected_points: { away: 4.6, home: 4.2 }, winner: { team: 'NYY', win_probability: 54 }, team_picks: [], player_props: [], period_points: [], team_stats: [], market_reads: [] };
const brec = { sport: 'mlb', pred: bpred, frac: 1, fracRaw: 1, names: bnm, live: null, label: 'NYY @ BOS' };
const btb = (ah, ae, hh, he, withE = true) => [{ teamId: 1, statValues: [{ label: 'h/ab', value: `${ah}/30` }, { label: 'k', value: '5' }], hits: ah, ...(withE ? { errors: ae } : {}) }, { teamId: 2, statValues: [{ label: 'h/ab', value: `${hh}/30` }, { label: 'k', value: '6' }], hits: hh, ...(withE ? { errors: he } : {}) }];
const bper = (withE = true) => [1, 2, 3, 4, 5, 6, 7, 8, 9].map(i => ({ label: String(i), sequence: i, awayTeamScore: i === 2 ? 3 : 0, homeTeamScore: i === 5 ? 2 : 0 })).concat([{ label: 'H', awayTeamScore: 9, homeTeamScore: 7 }, ...(withE ? [{ label: 'E', awayTeamScore: 1, homeTeamScore: 0 }] : [])]);
const bG = { id: 1, sport: 'mlb', status: 'final', isClosed: true, awayTeamId: 1, homeTeamId: 2, period: 9, awayTeamScore: 3, homeTeamScore: 2, endTime: NOW.toISOString() };
const hre = (mk, pk, counts, team = /NYY/.test(mk) ? 'NYY' : 'game', withE = true) => { Object.assign(S.cur, { sport: 'mlb', liveTeamBox: btb(9, 1, 7, 0, withE), livePeriods: bper(withE), liveBox: null, preds: {} }); return S.trackPick({ market: mk, pick: pk, confidence: 70, team, counts }, false, brec, bG, null); };
T('baseball (11): "Hits + Runs + Errors" counts all three — NYY 9 hits, 3 runs and an error is 13: Over 12.5 won (it was settled lost on the 9 hits alone); the game\'s 22 whatever the pick says it counts', () => {
  const a = hre('NYY Hits + Runs + Errors', 'Over 12.5', 'hits'), b = hre('Total Hits + Runs + Errors', 'Under 22.5', 'other'), c = hre('Total Hits + Runs + Errors', 'Over 20.5', 'score'), h = hre('Total Hits', 'Over 15.5', 'hits');
  return [a && a.done === 'won' && /13 hits \+ runs \+ errors/.test(a.txt) && b && b.done === 'won' && /22 hits \+ runs \+ errors/.test(b.txt) && c && c.done === 'won' && h && h.done === 'won' && /16 hits/.test(h.txt), [a && a.txt, b && b.txt, c && c.txt, h && h.txt]]; });
T('baseball (11): with no errors in Real\'s box or rows the count isn\'t passed off as the hits — not followed', () => {
  const a = hre('NYY Hits + Runs + Errors', 'Over 12.5', 'hits', 'NYY', false);
  return [a === null && S.hreCount(btb(9, 1, 7, 0, false), 1, bG, bper(false)) === null && S.hreCount(btb(9, 1, 7, 0, false), 1, bG, bper(true)) === 13, a && a.txt]; });
T('baseball (11): settled from Real\'s final box (settleOf): NYY Over 12.5 ✓, the game\'s Under 21.5 ✗ — none left open', () => {
  Object.assign(S.cur, { liveTeamBox: null, livePeriods: null });
  const saved = { at: +NOW - 4 * 3600e3, sport: 'mlb', label: 'NYY @ BOS', names: bnm, bar: 60, pred: { ...bpred, team_picks: [{ market: 'NYY Hits + Runs + Errors', pick: 'Over 12.5', confidence: 70, team: 'NYY', counts: 'hits' }, { market: 'Total Hits + Runs + Errors', pick: 'Under 21.5', confidence: 66, team: 'game', counts: 'other' }] } };
  const r = S.settleOf(saved, 'mlb', bG, { gameBoxScore: { teamBoxScores: btb(9, 1, 7, 0), periods: bper() }, playerBoxScores: [] }, true), pk = r ? Object.fromEntries(r.picks.map(x => [x.ref, x.done])) : {};
  return [pk.T1 === 'won' && pk.T2 === 'lost' && r.open === 0, r && r.picks]; });
T('baseball (11): its own count and its own bet — never the hits total\'s ladder ("stat hits"), whatever the pick says it counts', () => {
  const k1 = S.betOf({ market: 'Total Hits + Runs + Errors', pick: 'Over 20.5', team: 'game', counts: 'hits' }, false, false, bnm, 'mlb'), k2 = S.betOf({ market: 'Total Hits', pick: 'Over 15.5', team: 'game', counts: 'hits' }, false, false, bnm, 'mlb');
  return [JSON.stringify(S.teamStatAlts('total hits + runs + errors')) === '[["h+r+e"]]' && k1 && k2 && k1.k !== k2.k && k1.k === 'total|stat h+r+e|game|game', [k1 && k1.k, k2 && k2.k]]; });

// ===================================================================== the hard rules
const NEW = ['tnRatesOf', 'tnBrkSet', 'tnBrkMatch', 'tnTail', 'tnLadTxt', 'tnBrkHist', 'tnBreakPace', 'tnServeCounts', 'tnDecided169', 'ufSurv', 'ufRoundMins', 'ufFinMin', 'ufcStrikesEnd', 'x5', 'ufCardsOf', 'ufCardsIn', 'ufcCards', 'ufCardsJudge', 'golfKeyFin', 'golfLastYear', 'gfPlaceTxt', 'gfH2h', 'hreCount'];
const S2 = (() => { try { return load(NEW, {}); } catch { return {}; } })(); // (another copy may have none of them)
T('no request and no Claude call: none of 1.69.0 (g)\'s functions reads Real, asks Claude, writes storage or sends anything (realGet, GM_xmlhttpRequest, fetch, askClaude, claudeJson, edge, GM_setValue, note)', () => {
  const miss = NEW.filter(n => typeof S2[n] !== 'function'), bad = NEW.filter(n => typeof S2[n] === 'function' && /\b(realGet\w*|GM_xmlhttpRequest|GM_setValue|gsSet\w*|fetch|askClaude|claudeJson|addSpend|edgeSend\w*|alertSend|note|noteOnce)\s*\(/.test(S2[n].toString()));
  return [!miss.length && !bad.length, { miss, bad }]; });
T('the reading never sees odds or prices: the new briefing text holds a line\'s number only — no odds, price, moneyline, "+110" or "1.85"', () => {
  const L = []; S.playReadings(tnD({ game: tnG }), L, { tk: tnk, sport: 'tennis', solo: true, game: tnG }); const d = ufD(), u = S.ufcDistance(d, ufc0, uk);
  const txt = [L.join('\n'), S.ufcStrikes(d, ufc0, uk, u), S.ufcCards(d, ufc0, uk, u), S.golfKeyFin(kim, { id: 1 }), S.golfLastYear(ly, { key: [gpl(1, 'Tom', 'Kim')], feeds: [kim] }, { id: 1 }, p => p.displayName)].join('\n');
  return [txt.length > 2000 && !/\bodds\b|\bprice|money ?line|\bpayout|\bvig\b|[+−-]\d{3}\b(?! min)|\b\d\.\d\d\b(?=\s*(?:odds|decimal))/i.test(txt), txt.match(/\bodds\b|\bprice|money ?line|\bpayout|\bvig\b|[+−-]\d{3}\b/i)]; });

done();
