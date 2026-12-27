// 1.79.0 — the release's payload test. The owner (Dec 21 2026): "Do not alter any outgoing Claude prompt wording or fields in 1.79.0 (run
// the full payload comparison test against 1.70.12)", and of four wording items "Approved—use your proposed replacements". Every request a
// stand-in Claude is sent — the reading, the check (a deep reading), the picks and the review, before the start and in play, standard and
// deep, run()'s in-game path (readingSteps: an earlier reading's held and keep lines, a drift update's moved lines, the halftime second
// look), a seeded learner, a game with no SCORING MODEL — by this build and by 1.70.12 on main (83a2b52), for made-up games in Real's
// shapes, the eight leagues of tests/v17012_payload_unit.js and baseball. Each is 1.70.12's byte for byte (the whole JSON body: the system
// prompt, the schema, every field) but for
//   (a) the four items, each asserted where it belongs, as often as it belongs, and nowhere else, and undone (tests/_v1790.js) before the
//       comparison:
//       1. SCORING MODEL's one-sided-game line — the NBA, the WNBA, women's college, wherever the briefing goes; never men's college (its
//          points carry the edge), never another sport;
//       2. HOME & ROAD SCORING's heading for a basketball game with no SCORING MODEL — only there; with a model the heading is 1.70.9's;
//       3. the last sentence of SCORING MODEL's first line — basketball only: men's college "already hold", the other three "do not hold";
//       4. GRADE_SYSTEM's overtime sentences — every sport's review (one system prompt), no other request;
//   (b) THE NUMBER MASK below: the lines whose NUMBERS 1.79.0's maths may move. Everything in such a line that is not a number in a listed
//       place is still compared byte for byte, a line not listed is compared whole, no number of a pre-game reading, its check, its picks or
//       its review may move at all, and the test prints how many lines it masked and how many really differed.
// And, apart from the mask, the one thing the 4th-quarter rule itself moves in a request (d3.): an earlier 4th-quarter pick held late in the
// game, whose chance now — and the tracker's own words beside it, " · overtime if it ends level" — follow the rule; a 2nd-half pick's line
// beside it is 1.70.12's byte for byte.
//   node tests/v1790_payload_unit.js   (RP_FILE=<another copy> compares that copy with 1.70.12)
'use strict';
process.env.TZ = 'UTC';
const fs = require('fs'), path = require('path');
const { load: load0, check, done } = require('./_script');
const { gitShow, noHistory } = require('./_git');
const { TO1840 } = require('./_v1840');
const { M56 } = require('./_models'); // (1.80.0: the newest models — an older build's request with the new model's name, the level it had said, and the review's room; nothing else)
const { V1790S, V1790U, items13, MASK, maskLine, sameText, LIVE_RE } = require('./_v1790');
const FILE = process.env.RP_FILE || undefined;
const SRC = require('./_v1790').V18435(fs.readFileSync(FILE || path.join(__dirname, '..', 'real-predictor.user.js'), 'utf8')); // (1.84.39, the owner's "Fix them": its three put back in the script — tests/_v1790.js; tests/v221_told_now_unit.js holds them)
const BASE_REF = '83a2b52', BASE_SRC = gitShow(BASE_REF); // (1.70.12 on main)
const T = (what, f) => { let r; try { r = f(); } catch (e) { return check(what, false, `threw: ${e && e.stack ? e.stack.split('\n').slice(0, 3).join(' | ') : e}`); } check(what, !!r[0], r[1]); };
const count = (t, s) => String(t).split(s).length - 1;

/* THE NUMBER MASK — MASK, maskLine, sameText — is tests/_v1790.js's, the one place: the older payload tests compare a request of a reading made
 * in play on the same listed places (eq13), and no other. */
// ---------- the clock held still
const RealDate = Date, T0 = RealDate.parse('2026-12-02T20:00:00Z');
class StillDate extends RealDate { constructor(...a) { if (a.length) super(...a); else super(T0); } static now() { return T0; } }
global.Date = StillDate;

// ---------- fixtures
const A = 11, H = 22, NOW = new RealDate('2026-12-02T23:30:00Z');
const TM = { [A]: { id: A, key: 'AWY', name: 'Aways', conference: 'MAC' }, [H]: { id: H, key: 'HOM', name: 'Homes', conference: 'MAC' } };
let gid = 5000;
const rows = (sport, n, season, gen, oc) => Array.from({ length: n }, (_, i) => { const [us, them] = gen(i); return { g: gid++, s: season, sc: `${Math.max(us, them)}-${Math.min(us, them)}`, o: us > them ? 'W' : us < them ? 'L' : sport === 'soccer' ? 'D' : 'T', opp: 900 + i, v: i % 2 ? '@' : 'vs', d: 'Nov 1', ...(sport === 'nfl' || sport === 'ncaaf' ? { oc: oc || (i % 3 ? 'MAC' : 'SEC') } : {}) }; });
const hoopG = (a, b) => [i => [a + (i % 5) * 3, b + (i % 3) * 4], i => [a - 2 + (i % 4) * 2, b + 3 + (i % 3) * 3]];
const GEN = { nba: hoopG(112, 108), wnba: hoopG(84, 80), ncaam: hoopG(75, 68), ncaaw: hoopG(68, 61), soccer: [i => [1 + (i % 3 === 0), i % 2], i => [i % 2, 1 + (i % 4 === 0)]], nhl: [i => [3 + (i % 3 === 0), 2 + (i % 2)], i => [2 + (i % 2), 3 + (i % 4 === 0)]],
  nfl: [i => [24 + (i % 3) * 3, 20 + (i % 2) * 4], i => [17 + (i % 4) * 3, 23 + (i % 3) * 2]], ncaaf: [i => [31 + (i % 3) * 3, 20 + (i % 2) * 4], i => [21 + (i % 4) * 3, 27 + (i % 3) * 2]],
  mlb: [i => [5 + (i % 3), 3 + (i % 2)], i => [3 + (i % 2), 4 + (i % 4 === 0)]], ncaabb: [i => [6 + (i % 3), 4 + (i % 2)], i => [4 + (i % 2), 6 + (i % 4 === 0)]] };
const SEASON = sp => (sp === 'nba' || sp === 'ncaam' || sp === 'ncaaw' || sp === 'nhl' ? 2027 : 2026);
const HOOP = sp => sp === 'nba' || sp === 'wnba' || sp === 'ncaam' || sp === 'ncaaw';
const GOALS = sp => sp === 'soccer' || sp === 'nhl';
/** each side's finished games as Real's team page lists them (12: 6 at home, 6 away) — what HOME & ROAD SCORING reads */
const finalsOf = (sport, tid, gen) => Array.from({ length: 12 }, (_, i) => { const [us, them] = gen(i), home = i % 2 === 0, opp = 700 + tid * 20 + i;
  return { id: 60000 + tid * 100 + i, sport, status: 'final', isClosed: true, dateTime: new RealDate(T0 - (i + 2) * 864e5).toISOString(), homeTeamId: home ? tid : opp, awayTeamId: home ? opp : tid, homeTeamScore: home ? us : them, awayTeamScore: home ? them : us }; });
const mkD = (sport, o = {}) => {
  const s = SEASON(sport), n0 = sport === 'nfl' || sport === 'ncaaf' ? [17, 10] : [30, 15];
  const sched = { [A]: [...rows(sport, n0[0], s - 1, GEN[sport][0]), ...rows(sport, n0[1], s, GEN[sport][0])], [H]: [...rows(sport, n0[0], s - 1, GEN[sport][1]), ...rows(sport, n0[1], s, GEN[sport][1])] };
  if (o.noModel) sched[A] = []; // (1.79.0: a side with no listed game and no season feed — hoopsModel gives none, HOME & ROAD SCORING still stands)
  const game = { id: 1, sport, season: s, seasonType: 'regularseason', status: o.live ? 'inprogress' : 'scheduled', dateTime: NOW.toISOString(), awayTeamId: A, homeTeamId: H, awayTeam: TM[A], homeTeam: TM[H], ...(o.game || {}) };
  return { game, live: !!o.live, stats: o.stats || null, teamIds: [A, H], deep: {}, key: [], feeds: [], players: { players: [] }, extra: { pastTalk: {}, tags: {}, pbp: {} },
    teamData: [{ team: TM[A] }, { games: finalsOf(sport, A, GEN[sport][0]) }, TM[A], { team: TM[H] }, { games: finalsOf(sport, H, GEN[sport][1]) }, TM[H]], teamFeeds: [{ games: [] }, { games: [] }], flow: { sched, perTeam: {}, sums: {} }, posts: { posts: [] }, postComments: [], polls: [] };
};
const LIVE_G = {
  nba: { period: 3, periodName: '3rd', timeRemainingMinutes: 6, timeRemainingSeconds: 0, awayTeamScore: 70, homeTeamScore: 66 },
  wnba: { period: 3, periodName: '3rd', timeRemainingMinutes: 5, timeRemainingSeconds: 0, awayTeamScore: 55, homeTeamScore: 50 },
  ncaam: { period: 2, periodName: '2nd', timeRemainingMinutes: 12, timeRemainingSeconds: 0, awayTeamScore: 40, homeTeamScore: 45 },
  ncaaw: { period: 3, periodName: '3rd', timeRemainingMinutes: 4, timeRemainingSeconds: 0, awayTeamScore: 41, homeTeamScore: 38 },
  soccer: { period: 2, periodName: '2nd Half', clock: { minutes: 60 }, timeRemainingMinutes: 30, timeRemainingSeconds: 0, awayTeamScore: 1, homeTeamScore: 0 },
  nhl: { period: 2, periodName: '2nd', timeRemainingMinutes: 9, timeRemainingSeconds: 0, awayTeamScore: 1, homeTeamScore: 2 },
  nfl: { period: 3, periodName: '3rd', timeRemainingMinutes: 8, timeRemainingSeconds: 0, awayTeamScore: 17, homeTeamScore: 14 },
  ncaaf: { period: 3, periodName: '3rd', timeRemainingMinutes: 8, timeRemainingSeconds: 0, awayTeamScore: 17, homeTeamScore: 14 },
  mlb: { period: 6, periodName: 'Top 6th', awayTeamScore: 3, homeTeamScore: 2 }, ncaabb: { period: 6, periodName: 'Top 6th', awayTeamScore: 3, homeTeamScore: 2 } };
const PARTS = sp => (sp === 'soccer' || sp === 'ncaam' ? ['H1', 'H2'] : sp === 'nhl' ? ['P1', 'P2', 'P3'] : sp === 'mlb' || sp === 'ncaabb' ? ['I1', 'F5', 'L4'] : ['Q1', 'Q2', 'Q3', 'Q4']);
const PTS = { nba: [110, 114], wnba: [82, 85], ncaam: [70, 76], ncaaw: [62, 66], soccer: [1.2, 1.5], nhl: [2.8, 3.2], nfl: [20, 27], ncaaf: [20, 27], mlb: [4.1, 4.6], ncaabb: [5.5, 6.2] };
/** Claude's reading — the same answer to both builds (bad: a deep reading's parts that don't add up — so its check step is sent) */
const READING = (sp, bad) => { const [pa, ph] = PTS[sp], parts = PARTS(sp);
  return { summary: 's', winner: { team: 'Homes', win_probability: 64, projected_score: `AWY ${Math.round(pa)} - HOM ${Math.round(ph)}` }, projected_points: { away: pa, home: ph },
    team_picks: [], player_props: [], player_projections: [], key_factors: ['k'], risks: ['r'], poll_picks: [],
    period_points: parts.map((x, i) => ({ period: x, away: +((pa / parts.length) * (bad && i === 0 ? 1.4 : 1)).toFixed(2), home: +(ph / parts.length).toFixed(2) })), team_stats: [],
    market_reads: [{ ref: 'M1', market: GOALS(sp) ? 'Both teams to score' : 'Overtime', team: 'game', probability: 40, basis: 'b' }] }; };
const PICKS = { team_picks: [{ market: 'Total', pick: 'Over 5.5', confidence: 66, team: 'game', counts: 'score', reason: 'r', against: 'a', risk: 'x', risk_clear: 70 }], player_props: [] };
const TOT_L = { nba: 225.5, wnba: 165.5, ncaam: 145.5, ncaaw: 130.5, soccer: 2.5, nhl: 5.5, ncaaf: 48.5, nfl: 44.5, mlb: 8.5, ncaabb: 11.5 };
const PICKS_OF = sp => ({ team_picks: [{ market: 'Moneyline', pick: 'HOM', confidence: 64, team: 'HOM', counts: 'score', reason: 'r', against: 'a', risk: 'x', risk_clear: 70 }, { market: 'Total Points', pick: `Over ${TOT_L[sp]}`, confidence: 70, team: 'game', counts: 'score', reason: 'r', against: 'a', risk: 'x', risk_clear: 70 }, { market: 'Spread', pick: GOALS(sp) ? 'HOM -0.5' : 'HOM -3.5', confidence: 61, team: 'HOM', counts: 'score', reason: 'r', against: 'a', risk: 'x', risk_clear: 70 }], player_props: [] });
const REVIEW = { picks: [{ ref: 'T1', type: 'team', market: 'Total', pick: 'Over 5.5', confidence: 66, result: 'win', actual: 'x' }], projections: [], misses: [], reads: [], summary: 's', playbook: [] };
const kindOf = b => { const t = JSON.stringify(b); return t.includes('THE PREDICTION (JSON)') ? 'review' : t.includes('# THE READING (fixed)') ? 'picks' : t.includes('# YOUR READING (to check)') ? 'check' : 'reading'; };
const stand = (sink, sport, bad, pk) => body => { const k = kindOf(body); sink.push({ k, body: M56(body) }); return k === 'review' ? REVIEW : k === 'picks' ? pk || PICKS : READING(sport, bad && k === 'reading'); };
const NAMES = ['askClaude', 'brief', 'gradeOne', 'wrappedFetch', 'cur', 'readingSteps', 'learnBlock'];
const settings = { apiKey: 'sk-ant-test', minConf: 60, saver: false, learn: true, dailyBudget: 50, auto: true, model: 'claude-sonnet-5-5' };
const FIN = sport => ({ id: 1, sport, season: SEASON(sport), status: 'closed', isClosed: true, isPostProcessed: true, period: 4, periodName: 'Final', timeRemainingMinutes: 0, timeRemainingSeconds: 0, awayTeamScore: GOALS(sport) ? 1 : 17, homeTeamScore: GOALS(sport) ? 2 : 30, awayTeamId: A, homeTeamId: H, awayTeam: TM[A], homeTeam: TM[H], dateTime: NOW.toISOString(), gameEndDateTime: new RealDate(T0 - 3600e3).toISOString() });
const FIN_ROWS = sport => { const n = PARTS(sport).length, F = FIN(sport), sp = (t, i) => Math.floor(t / n) + (i === n - 1 ? t % n : 0);
  return Array.from({ length: n }, (_, i) => ({ label: ['1st', '2nd', '3rd', '4th'][i], awayTeamScore: sp(F.awayTeamScore, i), homeTeamScore: sp(F.homeTeamScore, i) })); };
const realStub = sport => async url => { const p = new URL(url).pathname; const body = /\/light$/.test(p) ? { game: FIN(sport) } : /\/stats$/.test(p) ? { playerBoxScores: [], gameBoxScore: { periods: FIN_ROWS(sport), teamBoxScores: [] } } : {}; return { status: 200, ok: true, headers: { get: () => null }, json: async () => body }; };
const hasName = (src, n) => new RegExp(`(?:function\\*?|const|let|var)\\s+${n}\\b`).test(src);
const mkS = (sport, sink, src, store, bad, pk) => load0(NAMES.filter(n => hasName(src, n)), store, { src, claude: stand(sink, sport, bad, pk), fetch: realStub(sport), win: { XMLHttpRequest: class { open() {} setRequestHeader() {} send() {} } }, setTimeout: (fn, ms) => (ms >= 8000 ? 0 : setTimeout(fn, Math.min(ms, 3))) });

/** Every request of one reading (and, pre-game standard, its review), in order: [{ k, body }] */
async function requests(src, sport, o) {
  const sink = [], store = { settings: { ...settings } }, S = mkS(sport, sink, src, store, !!o.deep);
  await S.wrappedFetch('https://web.realapp.com/livefeed/all/feed', { headers: { 'real-request-token': 'dummy' } });
  const d = mkD(sport, { ...(o.live ? { live: true, game: LIVE_G[sport] } : {}), noModel: o.noModel }), br = S.brief(d);
  const res = await S.askClaude(br, 'LINES', 'LOGS', o.live ? 'AWY 1-0 HOM' : false, sport, () => {}, [], d.model || null, [], null, { ...(o.deep ? { deep: true } : {}), where: () => null, game: d.game, names: { a: ['AWY'], h: ['HOM'] } });
  if (o.review) {
    const g = d.game, rec = { at: T0 - 5 * 3600e3, ver: 'x', start: g.dateTime, kind: 'pre', sport, label: 'AWY @ HOM', names: { a: ['AWY', 'Aways'], h: ['HOM', 'Homes'] }, bar: 60, pred: res.pred };
    const k = `pred:${sport}:1`; store[k] = rec; await S.gradeOne(k, store[k]);
  }
  return { sink, br };
}
/** run()'s in-game path (readingSteps) after a pre-game reading with shown picks, and that reading's review; or a learner seeded first */
async function stepsRun(src, sport, o = {}) { // (1.79.0: o.picks — the pre-game reading's picks; o.g / o.stats — the game in play; o.drift — a drift update, its moved lines; o.kind 'half' — the halftime second look)
  const sink = [], store = { settings: { ...settings } }, S = mkS(sport, sink, src, store, false, o.picks || PICKS_OF(sport));
  await S.wrappedFetch('https://web.realapp.com/livefeed/all/feed', { headers: { 'real-request-token': 'dummy' } });
  const save = (i, d, res, live) => { const g = d.game, rec = { at: T0 - (6 - i) * 3600e3, ver: 'x', start: g.dateTime, kind: live ? 'live' : 'pre', sport, label: 'AWY @ HOM', names: { a: ['AWY', 'Aways'], h: ['HOM', 'Homes'] }, bar: 60, om: { v: 1 }, pred: res.pred }; store[`pred:${sport}:${100 + i}`] = rec; return rec; }; // (om: the mark run() leaves on a reading saved since 1.79.0 — oppKeep —, outside pred; 1.70.12 reads nothing of it)
  const ask = async (d, live) => S.askClaude(S.brief(d), 'LINES', 'LOGS', live ? 'AWY 1-0 HOM' : false, sport, () => {}, [], d.model || null, [], null, { where: () => null, game: d.game, names: { a: ['AWY'], h: ['HOM'] } });
  for (let i = 0; i < (o.seed || 0); i++) { const d = mkD(sport), r = save(i, d, await ask(d, false), false); await S.gradeOne(`pred:${sport}:${100 + i}`, r); }
  const d0 = mkD(sport), pre = save(10, d0, await ask(d0, false), false); pre.tb = 85; if (o.proj) pre.pred.player_projections = o.proj; // (o.proj: that reading's player projections — with none a player's lines go by the clock)
  const all = sink.slice(); sink.length = 0;
  const d = mkD(sport, { live: true, game: o.g || LIVE_G[sport], stats: o.stats });
  if (o.stats) S.cur.livePeriods = o.stats.gameBoxScore.periods; // (a drift update's moved lines read the rows on screen)
  const out = await S.readingSteps({ target: { id: 1, sport }, kind: o.kind || 'live', game: d.game, data: d, predsThen: { pre }, opts: o.drift ? { reason: 'drift' } : {}, signal: new AbortController().signal, onStep: () => {}, myKey: `${sport}:1`, readAt: T0, atHalf: o.kind === 'half', bg: true, label: 'AWY @ HOM' });
  if (o.review && out) { const k = Object.keys(store).find(x => /^pred:/.test(x) && store[x] && store[x].kind === 'live' && store[x].at >= T0 - 60e3) || null; const live = k ? store[k] : null; if (live) { live.at = T0 - 5 * 3600e3; await S.gradeOne(k, live); } }
  return { sink: [...all, ...sink] };
}
/* An in-game update whose earlier reading holds a total and a player's line, with Real's rows and box: the held lines as the tracker words
 * them, "(74 so far, needs 82 more with ~21 min left (expected ~88.7 more))" — [the total, the player's market, line and projection, his box] */
const HELD = { nba: ['Over 205.5', 'Points', 21.5, 27, { min: '24', pts: '15' }, [[26, 24], [25, 27], [19, 15]]], ncaam: ['Over 131.5', 'Points', 14.5, 18, { min: '22', pts: '9' }, [[30, 33], [10, 12]]], nfl: ['Over 38.5', 'Receiving Yards', 55.5, 74, { rec: '4', reyds: '41' }, [[7, 7], [7, 7], [3, 0]]], nhl: ['Over 4.5', 'Shots on Goal', 2.5, 3.6, { toi: '11:20', sog: '2' }, [[1, 1], [0, 1]]], soccer: ['Over 1.5', 'Shots', 1.5, 2.4, { min: '60', shots: '1' }, [[0, 0], [1, 0]]] };
const heldOf = sport => { const [tot, mk, line, pj, box, per] = HELD[sport], P = { confidence: 88, counts: 'score', reason: 'r', against: 'a', risk: 'x', risk_clear: 70 };
  const pl = (i, team, first, last, sv) => ({ playerId: i, teamId: team, player: { id: i, firstName: first, lastName: last }, statValues: Object.entries(sv).map(([label, value]) => ({ label, value })) });
  return { picks: { team_picks: [{ ...P, market: 'Total Points', pick: tot, team: 'game' }], player_props: [{ player: 'Jo Starr', team: 'AWY', market: mk, pick: 'over', line, projection: pj, range_low: pj * 0.6, range_high: pj * 1.4, confidence: 78, reason: 'r', against: 'a', risk: 'x', risk_clear: 70 }] },
    stats: { playerBoxScores: [pl(7, A, 'Jo', 'Starr', box), ...[1, 2, 3, 4, 5].flatMap(i => [pl(10 + i, A, 'Al', `Away${i}`, box), pl(20 + i, H, 'Hal', `Home${i}`, box)])], gameBoxScore: { teamBoxScores: [], periods: per.map(([x, y], i) => ({ sequence: i + 1, label: ['1st', '2nd', '3rd'][i], awayTeamScore: x, homeTeamScore: y })) } } }; };
// ---------- one request against 1.70.12's
const HOOPS4 = ['ncaam', 'nba', 'wnba', 'ncaaw'], EDGE = { nba: '+1.5', wnba: '+2.5', ncaaw: '+3.0' };
const userOf = b => { const m = b.messages && b.messages[0]; return typeof m?.content === 'string' ? m.content : JSON.stringify(b.messages); };
const restOf = b => JSON.stringify({ ...b, messages: (b.messages || []).map((m, i) => (i === 0 ? { ...m, content: '<user>' } : m)) });
const at = (x, y) => { let i = 0; while (i < x.length && x[i] === y[i]) i++; return { here: x.slice(Math.max(0, i - 80), i + 160), there: y.slice(Math.max(0, i - 80), i + 160) }; };
const F4 = ['i1', 'i2', 'i3pts', 'i3no', 'i4'];
/** What each item must be in a request of this kind, from what 1.70.12 sent there. */
const wantOf = (sport, k, y) => {
  const hoop = HOOPS4.includes(sport), sm = hoop && y.includes('# SCORING MODEL (the script') ? 1 : 0, hr = hoop && y.includes('# HOME & ROAD SCORING (basketball') ? 1 : 0;
  return { i1: sm && sport !== 'ncaam' ? 1 : 0, i2: hr && !sm ? 1 : 0, i3pts: sm && sport === 'ncaam' ? 1 : 0, i3no: sm && sport !== 'ncaam' ? 1 : 0, i4: k === 'review' ? 1 : 0 };
};
const totals = { n: 0, lines: 0, moved: 0, masked: {}, differed: {} }, movedBy = {}, movedPl = {}; // (movedBy: the lines that differ, by sport; movedPl: those of them that are an earlier player's line, held)
const GRID = new Set(['nfl', 'ncaaf']), movedFb = new Set(); // (the review's fix round, B-3: football's lines whose numbers moved, by name)
const one = (sport, X, Y, tally, pre = false) => {
  const k = X.k, xu = userOf(X.body), yu = userOf(Y.body), xr = restOf(X.body), yr = restOf(Y.body), c = items13(xu), cr = items13(xr), want = wantOf(sport, k, yu);
  c.i4 += cr.i4;
  const tk = (tally[k] ||= { n: 0, i1: 0, i2: 0, i3pts: 0, i3no: 0, i4: 0 }); tk.n++; for (const f of F4) tk[f] += c[f];
  for (const f of F4) if (c[f] !== want[f]) return [false, { kind: k, why: `item ${f}: ${c[f]} where ${want[f]} belongs` }];
  if (cr.i1 + cr.i2 + cr.i3pts + cr.i3no || (c.i4 && items13(xu).i4)) return [false, { kind: k, why: 'an item outside its place (a briefing sentence in the system prompt, or the review\'s sentence in the user content)' }];
  if (want.i1 && !xu.includes(` — this margin holds the league's home edge, HOM ${EDGE[sport]}, which the Before tip points leave out)`)) return [false, { kind: k, why: `item 1 without the league's own edge, HOM ${EDGE[sport]}` }];
  if (V1790S(xr) !== yr) return [false, { kind: k, field: 'system / schema / settings', ...at(V1790S(xr), yr) }];
  const R = sameText(V1790U(xu, sport), yu); totals.n++; totals.lines += R.lines; totals.moved += R.moved; movedBy[sport] = (movedBy[sport] || 0) + R.moved;
  if (R.moved) { const a = V1790U(xu, sport).split('\n'), b = yu.split('\n'); a.forEach((l, i) => { if (l !== b[i] && /^- Jo Starr /.test(l) && /^- Jo Starr /.test(b[i] || '')) movedPl[sport] = (movedPl[sport] || 0) + 1; }); }
  for (const f of ['masked', 'differed']) for (const [nm, n] of Object.entries(R[f])) totals[f][nm] = (totals[f][nm] || 0) + n;
  if (R.moved && GRID.has(sport)) for (const nm of Object.keys(R.differed)) movedFb.add(nm);
  if (!R.ok) return [false, { kind: k, field: 'the user content', why: R.why, here: R.here, there: R.there }];
  if (pre && R.moved) return [false, { kind: k, field: 'the user content', why: 'a number of a pre-game request moved — the mask is for readings made in play', differed: R.differed }];
  return [true, k];
};

(async () => {
  if (!BASE_SRC) { noHistory(check, BASE_REF, 'the requests against 1.70.12'); done(); return; }
  const tallies = {}, sent = {};
  const cmp = async (sport, nm, mk) => {
    let X = null, Y = null;
    try { X = await mk(SRC); Y = await mk(BASE_SRC); } catch (e) { check(`${nm}: the requests could be made`, false, String(e && e.stack || e).split('\n').slice(0, 3).join(' | ')); return null; }
    if (X.sink.length !== Y.sink.length || X.sink.some((x, i) => x.k !== Y.sink[i].k)) { check(`${nm}: the same requests in the same order as 1.70.12`, false, [X.sink.map(x => x.k), Y.sink.map(x => x.k)]); return null; }
    const t = (tallies[sport] ||= {}); (sent[sport] ||= []).push(...X.sink);
    T(`${nm}: ${X.sink.length} requests (${X.sink.map(x => x.k).join(', ')}) — each 1.70.12's byte for byte once the approved items that belong there are put back, but for the mask's numbers`, () => {
      for (let i = 0, live = false; i < X.sink.length; i++) { // (until the reading made in play is asked for, no number may move: the pre-game reading, its check, its picks, its review)
        if (X.sink[i].k === 'reading' && LIVE_RE.test(userOf(X.sink[i].body))) live = true;
        const r = one(sport, X.sink[i], Y.sink[i], t, !live); if (!r[0]) return r;
      }
      return [X.sink.length > 0, X.sink.map(x => x.k).join(', ')];
    });
    return { X, Y };
  };
  // ================= a. / b. every request
  const SPORTS = ['ncaam', 'nba', 'wnba', 'ncaaw', 'soccer', 'nhl', 'ncaaf', 'nfl', 'mlb', 'ncaabb'];
  for (const sport of SPORTS) {
    for (const live of [false, true]) for (const deep of [false, true]) {
      const o = { live, deep, review: !live && !deep };
      await cmp(sport, `${sport} ${live ? 'in play' : 'pre-game'} ${deep ? 'deep' : 'standard'}${o.review ? ' + review' : ''}`, src => requests(src, sport, o));
    }
    if (HOOPS4.includes(sport)) for (const [live, deep] of [[false, false], [true, false], [false, true]]) await cmp(sport, `${sport} ${live ? 'in play' : 'pre-game'}${deep ? ' deep' : ''}, no SCORING MODEL (a side with no game listed)${!live && !deep ? ' + review' : ''}`, src => requests(src, sport, { live, deep, noModel: true, review: !live && !deep }));
    if (HELD[sport]) await cmp(sport, `${sport} an in-game update with a total and a player's line held (their chance now and the rest expected), and its review`, src => stepsRun(src, sport, { ...heldOf(sport), review: true }));
    for (const o of [{ review: true }, ...(['nba', 'ncaam', 'soccer', 'nfl', 'mlb'].includes(sport) ? [{ seed: 3 }] : []), ...(['nba', 'ncaam', 'soccer', 'nhl', 'nfl', 'mlb'].includes(sport) ? [{ drift: true }, { kind: 'half' }] : [])]) await cmp(sport, `${sport} ${o.seed ? `learner seeded by ${o.seed} graded readings, then an in-game update` : o.drift ? 'a drift update (its moved lines)' : o.kind ? 'the halftime second look' : 'in-game update (readingSteps) after a pre-game reading, and its review'}`, src => stepsRun(src, sport, o));
  }
  // ================= c. where each item was seen, and the counts
  for (const [sp, t] of Object.entries(tallies)) console.log(`  compared, ${sp}: ${Object.entries(t).map(([k, v]) => `${k} ${v.n} (item 1 ${v.i1}, 2 ${v.i2}, 3 ${v.i3pts ? `"already hold" ${v.i3pts}` : v.i3no ? `"do not hold" ${v.i3no}` : 0}, 4 ${v.i4})`).join(' · ')}`);
  T('c. every league sent all four kinds; items 1–3 in basketball\'s readings and checks alone, item 4 once in every review and nowhere else', () => {
    const kinds = ['reading', 'check', 'picks', 'review'], all = SPORTS.every(sp => tallies[sp] && kinds.every(k => tallies[sp][k] && tallies[sp][k].n > 0));
    const rev = SPORTS.every(sp => tallies[sp].review.i4 === tallies[sp].review.n && kinds.slice(0, 3).every(k => tallies[sp][k].i4 === 0));
    const three = ['nba', 'wnba', 'ncaaw'].every(sp => ['reading', 'check'].every(k => { const v = tallies[sp][k]; return v.i1 > 0 && v.i1 === v.i3no && v.i2 > 0 && v.i3pts === 0 && v.i1 + v.i2 === v.n; }));
    const men = ['reading', 'check'].every(k => { const v = tallies.ncaam[k]; return v.i1 === 0 && v.i3no === 0 && v.i3pts > 0 && v.i2 > 0 && v.i3pts + v.i2 === v.n; });
    const none = SPORTS.every(sp => (HOOPS4.includes(sp) ? ['picks', 'review'] : kinds).every(k => ['i1', 'i2', 'i3pts', 'i3no'].every(f => tallies[sp][k][f] === 0)));
    return [all && rev && three && men && none, { all, rev, three, men, none }];
  });
  // (the review's fix round, B-2: BETS_V 8 → 9, the one digit of the reading's own stamp in its review's JSON; put back in tests/_v1790.js)
  T('c2. the picks\' stamp (betsV) is 9 — 10 since 1.84.0 — once in the review of every reading the panel tagged, and in no reading, check or picks request', () => { const n = Object.values(sent).flat().map(x => [x.k, (userOf(x.body).match(/"betsV":(?:9|10)(?=[,}])/g) || []).length, (userOf(x.body).match(/"betsV":/g) || []).length]), rv = n.filter(x => x[0] === 'review' && x[2]); return [rv.length >= SPORTS.length && n.every(x => x[1] === x[2] && x[2] <= (x[0] === 'review' ? 1 : 0)), [rv.length, n.filter(x => x[1] !== x[2] || x[2] > (x[0] === 'review' ? 1 : 0)).slice(0, 3)]]; });
  // ================= d. the mask: what it masked, what moved
  console.log(`  compared in all: ${totals.n} requests; the number mask touched ${totals.lines} lines, ${totals.moved} of them differ from 1.70.12's`);
  for (const [nm] of MASK) console.log(`    ${nm}: ${totals.masked[nm] || 0} masked, ${totals.differed[nm] || 0} differed`);
  // (the merge, stage 2: with a player's props priced on his own projection and minutes — part M1 —, a player's held line may differ in soccer and
  //  the NHL too: "Jo Starr Shots Over 1.5 — 78% pre-game → ~33% now (… (expected ~0.4 more))", ~38% and ~0.5 before; no other line of theirs)
  T('d. …and only basketball\'s requests hold one of them, but for a player\'s own held line in soccer and the NHL, and football\'s prices in play (its own clock; 6 lines before it: the overtime a level end brings comes in from half-time on — the review\'s fix round, B-3) (every other masked line of the other sports is 1.70.12\'s to the last digit)', () => [Object.entries(movedBy).every(([sp, k]) => HOOPS4.includes(sp) ? k > 0 : k === (movedPl[sp] || 0) + ({ nhl: 2 /* (the remaster: a held total's "now" and its review, the goals spread as they do) */, nfl: 21 /* (4 of them 1.79.0's; football's own clock: the readings made in play and their reviews, one of them with 1.84.24's safer total too) */, ncaaf: 2, mlb: 1, ncaabb: 1 /* (since 1.84.18 the review sees Claude's own number of a total the script used to cut: 70, was 47) */, soccer: 44 /* (soccer's own clock: every line of a reading made in play that holds a figure of its goals model) */ }[sp] || 0)) && movedPl.soccer === 1 && movedPl.nhl === 1 && movedPl.nfl === 1 /* (1.84.60: a football player's held line reads the score too) */ && !movedPl.mlb && [...movedFb].every(x => /^(?:held: |the review's JSON: |the reading's JSON: |check: )/.test(x)), [movedBy, movedPl, [...movedFb]]]);
  // (1.84.0: MINUTES BY GAME SCRIPT quotes the from-here chance only for players whose boxes were read in full — these made-up games have none;
  //  tests/v1840b_unit.js §4 meets that entry, on a whole briefing of both builds)
  const ELSEWHERE = new Set(['minutes at the from-here chance']);
  T('d. every listed line was met in the requests compared (a pattern that matches nothing guards nothing)', () => [MASK.every(([nm]) => totals.masked[nm] > 0 || ELSEWHERE.has(nm)), totals.masked]);
  // (0 on part AP alone; the joined build: 147 — every one in a basketball reading made in play, its check, its picks and its review (M2's
  // in-play model through the blend, its and XS's prices in the held lines and the review's picks); football and baseball 0; 149 with M1: a player's held line in soccer
  // and one in the NHL)
  // (the review's fix round: 155 — football's 6, above; basketball's 147 as they were)
  const EXPECT_MOVED = 221; // (1.84.60's one: an NFL player's held line; hockey's totals 2, 155 of 1.79.0's, soccer's own clock's 44, 1.84.18's 2 — a pick's number no longer cut, in baseball's reviews — and football's own clock's 17)
  T(`d. ${EXPECT_MOVED == null ? 'the lines that differ are the mask\'s alone (above)' : `the lines that differ from 1.70.12's: ${EXPECT_MOVED}`}`, () => [EXPECT_MOVED == null || totals.moved === EXPECT_MOVED, totals.differed]);
  // ================= d2. the mask masks numbers in their listed places, nothing else — on a real in-play request of each kind
  {
    const nba = (sent.nba || []).map(x => userOf(x.body)).filter(u => /^Right now \(/m.test(u) && /^ {2}from here: /m.test(u))[0] || '', soc = (sent.soccer || []).map(x => userOf(x.body)).filter(u => /^Right now \(/m.test(u))[0] || '', pk = (sent.nba || []).map(x => userOf(x.body)).filter(u => /pre-game → ~\d+% now .*\(expected ~/.test(u))[0] || ''; // (pk: a picks request with a held total and a held player's line)
    const rv = (sent.nba || []).filter(x => x.k === 'review').map(x => userOf(x.body)).filter(u => /"in_range":\[\d/.test(u) && /"model_points":\{/.test(u))[0] || '', ck = (sent.nba || []).filter(x => x.k === 'check').map(x => userOf(x.body)).filter(u => /^projected_points are fixed at /m.test(u))[0] || ''; // (a review of a reading with a total inside its range; a deep reading's check)
    const swap = (u, re, f) => { const v = u.replace(re, f); return v === u ? null : v; }, res = (u, v) => (v == null ? { ok: null } : sameText(v, u));
    const bump = n => String(+(+n + 1.3).toFixed(1));
    const ok = [ // [what, the text, the change, passes?]
      ['the projected final from here', nba, u => swap(u, /^(Right now .*: projected final [^ ]+ )([\d.]+)/m, (m, a, b) => a + bump(b)), true],
      ['the one-sided chance from here', nba, u => swap(u, /^( {2}from here: )(\d+)%/m, (m, a, b) => `${a}${+b + 3}%`), true],
      ['the pace\'s weight', nba, u => swap(u, /(tonight's pace gets )(\d+)%/, (m, a, b) => `${a}${+b + 5}%`), true],
      ['soccer\'s goals from here', soc, u => swap(u, /^(Right now .*expected from here [^ ]+ \+)([\d.]+)/m, (m, a, b) => a + (+b + 0.11).toFixed(2)), true],
      ['a held pick\'s chance now', pk, u => swap(u, /(pre-game → ~)(\d+)(% now)/, (m, a, b, c) => `${a}${+b - 4}${c}`), true],
      ['a held pick\'s rest', pk, u => swap(u, /(pre-game → [^\n]*\(expected ~)([\d.]+)/, (m, a, b) => a + bump(b)), true],
      ['the blend sentence\'s model', pk, u => swap(u, /(the script's own scoring model \()([\d.]+)-/, (m, a, b) => `${a}${bump(b)}-`), true],
      ['the reading\'s blended score', pk, u => swap(u, /("projected_points":\{"away":)([\d.]+)/, (m, a, b) => a + bump(b)), true],
      ['a part still to come', pk, u => swap(u, /(\{"period":"Q4","away":)([\d.]+)/, (m, a, b) => a + bump(b)), true],
      ['the check\'s fixed score', ck, u => swap(u, /^(projected_points are fixed at [^ ]+ )([\d.]+)/m, (m, a, b) => a + bump(b)), true],
      ['the review\'s pick at another confidence', rv, u => swap(u, /("confidence":)(\d+),/, (m, a, b) => `${a}${+b + 2},`), true],
      ['the review\'s safer total at another line', rv, u => swap(u, /("alt_pick":"(?:Over|Under) )(\d+)\.5"/, (m, a, b) => `${a}${+b + 2}.5"`), true],
      ['the review\'s likely range', rv, u => swap(u, /("in_range":\[)(\d+),/, (m, a, b) => `${a}${+b + 1},`), true],
      ['what the reading itself said, in the blend sentence', pk, u => swap(u, /(projected_points blend the reading \()([\d.]+)-/, (m, a, b) => `${a}${bump(b)}-`), false],
      ['a part already played', pk, u => swap(u, /(\{"period":"Q1","away":)([\d.]+)/, (m, a, b) => a + bump(b)), false],
      ['the winner\'s chance in the reading', pk, u => swap(u, /("win_probability":)(\d+)/, (m, a, b) => `${a}${+b + 1}`), false],
      ['a side in the blended score', pk, u => swap(u, /"projected_points":\{"away":/, () => '"projected_points":{"road":'), false],
      ['a confidence in any JSON but the review\'s own (picks with no refs)', rv.replace(/"ref":"[^"]*",?/g, ''), u => swap(u, /("confidence":)(\d+),/, (m, a, b) => `${a}${+b + 2},`), false],
      ['the review\'s pick on another side of its safer total', rv, u => swap(u, /"alt_pick":"Over /, () => '"alt_pick":"Under '), false],
      ['the review\'s pick on another line of its own', rv, u => swap(u, /("pick":"Over )(\d+)\.5"/, (m, a, b) => `${a}${+b + 1}.5"`), false],
      ['a safer total\'s chance (1.84.24: the first line at 85%, its range no gate)', rv, u => swap(u, /("alt_pick":"(?:Over|Under) [\d.]+","alt_confidence":)(\d+)/, (m, a, b) => `${a}${+b + 1}`), true],
      ['a risk\'s number', rv, u => swap(u, /("risk_clear":)(\d+)/, (m, a, b) => `${a}${+b + 1}`), false],
      ['a field of a reviewed pick taken out', rv, u => swap(u, /,"in_range":\[[^\]]*\]/, () => ''), false],
      ['the score in the same line', nba, u => swap(u, /^(Right now \([^)]*?)(\d+)-(\d+)/m, (m, a, b, c) => `${a}${+b + 1}-${c}`), false],
      ['the share played in the same line', nba, u => swap(u, /^Right now \((\d+)%/m, (m, a) => `Right now (${+a + 1}%`), false],
      ['the points a minute in the how: line', nba, u => swap(u, /(points per minute tonight )([\d.]+)/, (m, a, b) => a + (+b + 0.1).toFixed(2)), false],
      ['the margin now in the from-here line', nba, u => swap(u, /(— the margin now [^,]*?)(\d+), heading/, (m, a, b) => `${a}${+b + 1}, heading`), false],
      ['a sign in a listed place', nba, u => swap(u, /(heading for [^ ]+ )\+/, (m, a) => `${a}−`), false],
      ['a word of a masked line', nba, u => swap(u, /typical miss ±([\d.]+) → middle half/, (m, a) => `usual miss ±${a} → middle half`), false],
      ['a word of a held line', pk, u => swap(u, /(pre-game → ~\d+% )now/, (m, a) => `${a}live`), false],
      ['a held pick\'s own line', pk, u => swap(u, /Over (\d+)\.5 — (\d+)% pre-game/, (m, a, b) => `Over ${+a + 1}.5 — ${b}% pre-game`), false],
      ['what a held pick was read at', pk, u => swap(u, /(Over \d+\.5 — )(\d+)% pre-game/, (m, a, b) => `${a}${+b + 1}% pre-game`), false],
      ['a number of a line not listed (Before tip)', nba, u => swap(u, /^(Before tip: [^ ]+ )([\d.]+)/m, (m, a, b) => a + bump(b)), false],
      ['a line taken out', nba, u => swap(u, /^ {2}from here: .*\n/m, () => ''), false],
    ];
    for (const [nm, u, f, pass] of ok) T(`d2. the mask ${pass ? 'lets' : 'stops'} ${nm}${pass ? ' move — and counts it' : ''}`, () => { const v = u ? f(u) : null, r = res(u, v); return [v != null && r.ok === pass && (!pass || r.moved === 1), { made: v != null, ok: r.ok, moved: r.moved, why: r.why }]; });
  }
  // ================= d3. the 4th-quarter rule in a request: an earlier 4th-quarter pick held at 0:20 of a level 4th
  {
    const row = (q, l, a, h) => ({ sequence: q, label: l, awayTeamScore: a, homeTeamScore: h }), P4 = (mk, pick, team, c) => ({ market: mk, pick, confidence: c, team, counts: 'score', reason: 'r', against: 'a', risk: 'x', risk_clear: 70 });
    for (const [sport, g, rows, picks] of [
      ['nba', { period: 4, periodName: '4th', timeRemainingMinutes: 0, timeRemainingSeconds: 20, awayTeamScore: 106, homeTeamScore: 106 }, [row(1, '1st', 26, 27), row(2, '2nd', 27, 26), row(3, '3rd', 25, 25), row(4, '4th', 28, 28)], [P4('4th Quarter Total', 'Under 60.5', 'game', 86), P4('2nd Half Total', 'Under 116.5', 'game', 86)]],
      ['nfl', { period: 4, periodName: '4th', timeRemainingMinutes: 1, timeRemainingSeconds: 0, awayTeamScore: 24, homeTeamScore: 24 }, [row(1, '1st', 7, 3), row(2, '2nd', 7, 7), row(3, '3rd', 3, 7), row(4, '4th', 7, 7)], [P4('4th Quarter Total', 'Under 16.5', 'game', 86), P4('2nd Half Total', 'Under 30.5', 'game', 86)]]]) {
      const o = { drift: true, g, stats: { playerBoxScores: [], gameBoxScore: { periods: rows, teamBoxScores: [] } }, picks: { team_picks: picks, player_props: [] } };
      let X = null, Y = null; try { X = await stepsRun(sport === 'nfl' ? require('./_fbc').noFb(SRC) : SRC, sport, o); /* (football's own clock taken out — tests/_fbc.js —: this is about the 4th-quarter rule) */ Y = await stepsRun(BASE_SRC, sport, o); } catch (e) { check(`d3. ${sport}: the requests could be made`, false, String(e && e.stack || e).slice(0, 300)); continue; }
      const last = R => userOf(R.sink.filter(x => x.k === 'picks').pop().body), x = last(X), y = last(Y), OT = ' · overtime if it ends level';
      const L = (u, re) => u.split('\n').filter(l => re.test(l) && /→/.test(l)), q4 = /4th Quarter Total/, h2 = /2nd Half Total/;
      T(`d3. ${sport}: the held 4th-quarter line's chance now is regulation's, and the tracker's note beside it is gone — nothing else of the line moves: "${(L(x, q4)[0] || '').slice(0, 190)}"`, () => {
        const a = L(x, q4), b = L(y, q4); if (!a.length || a.length !== b.length) return [false, { a, b }];
        return [a.every((l, i) => b[i].includes(OT) && !l.includes(OT) && l !== b[i] && maskLine(l).t === maskLine(b[i].replace(OT, '')).t), { now: a[0], was: b[0] }];
      });
      T(`d3. ${sport}: …the held 2nd-half line beside it is 1.70.12's byte for byte, its overtime note there`, () => { const a = L(x, h2), b = L(y, h2); return [a.length > 0 && a.join('\n') === b.join('\n') && a[0].includes(OT), { now: a[0], was: b[0] }]; });
      T(`d3. ${sport}: …and the rest of that request, every other line, is 1.70.12's${sport === 'nba' ? ' but for the mask\'s numbers (basketball\'s blend in play)' : ''}`, () => { const cut = u => u.split('\n').filter(l => !q4.test(l)).join('\n'), u = V1790U(cut(x), sport), v = cut(y), S = sport === 'nba' ? sameText(u, v) : { ok: u === v }; return [S.ok && x.split('\n').length === y.split('\n').length, { ...S, ...at(u, v) }]; });
    }
  }
  // ================= d4. a rout with players projected: the earlier picks' lines, held and moved — on a starter's minutes, and in 1.70.12's words
  // (the review of the joined build: the blowout's words beside a starter's line followed the panel's new price — "· a blowout: the starters
  //  sit" gone from some lines, "his minutes trimmed" where 1.70.12 said the other —, and no request here had a reading with projections)
  {
    const P5 = { confidence: 78, reason: 'r', against: 'a', risk: 'x', risk_clear: 70 }, sv = o => Object.entries(o).map(([label, value]) => ({ label, value: String(value) }));
    const routOf = (sport, lead, played, on, out = 5) => { // the away side ahead; its five and the home side's: `on` — on the floor —, else `out` minutes on the bench
      const REG = sport === 'ncaam' ? 40 : 48, q = sport === 'ncaam' ? 20 : 12, left = REG - played, per = Math.min(REG / q, Math.floor(played / q) + 1), pl = per * q - played, N = per - 1, st = on ? played * 0.75 : Math.min(played - out, played * 0.72), T1 = RealDate.parse('2026-12-02T19:58:00Z');
      const man = (id, t, f, l, min, floor, pts) => ({ playerId: id, teamId: t, started: id % 100 < 5 ? 1 : 0, player: { id, firstName: f, lastName: l }, minutes: Math.floor(min), seconds: Math.round((min % 1) * 60), onCourtAt: new RealDate(floor ? T1 : T1 - out * 156e3).toISOString(), statValues: sv({ min: Math.round(min), pts, reb: 4, ast: 3, pf: 2, fg: '6/11', '3fg': '1/3', fts: '2/2', to: 1, stl: 1, blk: 0 }) });
      const side = (t, b, nm) => Array.from({ length: 10 }, (_, i) => man(b + i, t, nm, `${nm}${'abcdefghij'[i]}`, i < 5 ? st : played - st, i < 5 ? on : !on, i < 5 ? Math.round(0.6 * st) : 3));
      const tot = Math.round(2.3 * played), a = Math.round((tot * 2 + lead) / 2), h = a - lead, cut = (x, i) => (i < N ? Math.floor(x / (N + 1)) : x - N * Math.floor(x / (N + 1)));
      const who = [['Star Stara', 'AWY'], ['Star Starb', 'AWY'], ['Star Starg', 'AWY'], ['Home Homea', 'HOM']], pj = Math.round(0.6 * 0.7 * REG);
      return { g: { period: per, periodName: ['1st', '2nd', '3rd', '4th'][N], timeRemainingMinutes: Math.floor(pl), timeRemainingSeconds: Math.round((pl % 1) * 60), awayTeamScore: a, homeTeamScore: h },
        stats: { playerBoxScores: [...side(A, 100, 'Star'), ...side(H, 200, 'Home')], gameBoxScore: { teamBoxScores: [], periods: Array.from({ length: per }, (_, i) => ({ sequence: i + 1, label: ['1st', '2nd', '3rd', '4th'][i], awayTeamScore: cut(a, i), homeTeamScore: cut(h, i) })) } },
        picks: { team_picks: [{ ...P5, market: 'Total Points', pick: `Over ${sport === 'ncaam' ? 131.5 : 205.5}`, team: 'game', counts: 'score', confidence: 88 }], player_props: who.flatMap(([player, team], i) => [{ ...P5, player, team, market: 'Points', pick: i === 1 ? 'under' : 'over', line: i === 2 ? 5.5 : pj - 1.5, projection: i === 2 ? 7 : pj, range_low: 4, range_high: 30 }, ...(i < 2 ? [{ ...P5, player, team, market: 'Rebounds', pick: 'over', line: 5.5, projection: 7, range_low: 3, range_high: 11 }] : [])]) },
        proj: who.map(([player, team], i) => ({ player, team, line: 'MIN, PTS, REB', stats: [{ stat: 'MIN', value: Math.round((i === 2 ? 0.3 : 0.71) * REG) }, { stat: 'PTS', value: i === 2 ? 7 : pj }, { stat: 'REB', value: 7 }] })), left };
    };
    const W1 = ' · a blowout: the starters sit', W2 = 'his minutes trimmed', seen = { [W1]: 0, [W2]: 0, held: 0, moved: 0, differ: 0 }, u0 = b => userOf(b).split('\n').filter(l => /^- (?:Star|Home) /.test(l) && /→/.test(l));
    for (const sport of ['nba', 'ncaam']) for (const [lead, sh, on, drift] of [[23, 0.6, true], [23, 0.7, false], [26, 0.7, true], [17, 0.8, true], [27, 0.82, false], [17, 0.82, false], [23, 0.7, true, true], [22, 0.82, false, true]]) {
      const played = Math.round(sh * (sport === 'ncaam' ? 40 : 48) * 2) / 2, o = { ...routOf(sport, lead, played, on), ...(drift ? { drift: true } : {}) }, nm = `d4. ${sport}, a side ${lead} ahead with ${o.left}:00 left, its starters ${on ? 'on the floor' : 'on the bench'}${drift ? ', a drift update' : ''}`;
      const r = await cmp(sport, nm, src => stepsRun(src, sport, o)); if (!r) continue;
      const last = R => u0(R.sink.filter(x => x.k === 'picks').pop().body), x = last(r.X), y = last(r.Y);
      seen[drift ? 'moved' : 'held'] += x.length; for (const w of [W1, W2]) seen[w] += y.filter(l => l.includes(w)).length; seen.differ += x.filter((l, i) => l !== y[i]).length;
      T(`${nm}: every player's line in 1.70.12's words, its numbers alone moved`, () => [x.length > 0 && x.length === y.length && x.every((l, i) => maskLine(l).t === maskLine(y[i]).t), x.map((l, i) => [l, y[i]]).filter(([p, q]) => maskLine(p).t !== maskLine(q).t).slice(0, 2)]);
    }
    T('d4. …and those requests are the case: held and moved lines, the blowout said both ways by 1.70.12, his minutes priced (lines whose numbers moved)', () => [Object.values(seen).every(n => n > 0), seen]);
  }
  // ================= d5. a close game late (the second review, D2-1 / D2-6): the earlier picks' lines keep 1.70.12's words —
  // but for college football's overtime, which has no clock (Real sends 0:00): 1.70.12 said "with 0:01 left", 1.79.0 says no time at all —
  // "needs 6 more (expected ~13.3 more)" —, so that phrase is taken out of 1.70.12's lines there, and nothing put in
  // (" · overtime if it ends level" went from "AWY +5.5 — ~72% now (down 1 with ~11 min left …)" while an overtime was still coming in, and came
  //  to "HOM -3.5" up 8 with 8:45 left on the margin's measured spread; college football's overtime, no clock given, "with ~15 min left")
  {
    const P6 = { confidence: 88, counts: 'score', reason: 'r', against: 'a', risk: 'x', risk_clear: 70 }, NOTE = ' · overtime if it ends level', seen = { lines: 0, note: 0, moved: 0, one: 0 }, TIME = / with 0:01 left(?= \(expected| ·|\))/g, noTime = b => { const o = JSON.parse(b), m = o.messages[0], u = userOf(o).split('\n').map(l => (/% (?:pre-game|when made) → ~\d+% now \(/.test(l) ? l.replace(TIME, () => { seen.one++; return ''; }) : l)).join('\n'); if (typeof m.content !== 'string') throw new Error('the user content is no string'); m.content = u; return o; };
    const box = r => ({ playerBoxScores: [], gameBoxScore: { teamBoxScores: [], periods: r.map(([a, h], i) => ({ sequence: i + 1, label: ['1st', '2nd', '3rd', '4th', 'OT'][i], awayTeamScore: a, homeTeamScore: h })) } }), at = (period, periodName, m, s, awayTeamScore, homeTeamScore) => ({ period, periodName, timeRemainingMinutes: m, timeRemainingSeconds: s, awayTeamScore, homeTeamScore });
    for (const [sport, g, rows, tot, home, away] of [
      ['nba', at(4, '4th', 11, 0, 85, 86), [[28, 28], [28, 28], [27, 28], [2, 2]], 'Over 225.5', 'HOM -3.5', 'AWY +5.5'],
      ['nba', at(4, '4th', 8, 45, 85, 93), [[26, 28], [26, 28], [25, 28], [8, 9]], 'Over 225.5', 'HOM -3.5', 'AWY +9.5'],
      ['nba', at(3, 'End 3rd', 0, 0, 83, 81), [[28, 27], [28, 27], [27, 27]], 'Over 225.5', 'HOM -3.5', 'AWY +5.5'],
      ['ncaam', at(2, '2nd', 9, 15, 57, 56), [[36, 35], [21, 21]], 'Over 145.5', 'HOM -3.5', 'AWY +5.5'],
      ['ncaaf', at(5, 'OT', 0, 0, 31, 31), [[7, 7], [7, 7], [7, 7], [10, 10], [0, 0]], 'Over 67.5', 'HOM -3.5', 'AWY +5.5']]) for (const drift of [false, true]) {
      const o = { g, stats: box(rows), picks: { team_picks: [{ ...P6, market: 'Total Points', pick: tot, team: 'game' }, { ...P6, market: 'Spread', pick: home, team: 'HOM' }, { ...P6, market: 'Alternate Spread', pick: away, team: 'AWY' }], player_props: [] }, ...(drift ? { drift: true } : {}) }, nm = `d5. ${sport} ${g.periodName} ${g.timeRemainingMinutes}:${String(g.timeRemainingSeconds).padStart(2, '0')}, ${g.awayTeamScore}-${g.homeTeamScore}${drift ? ', a drift update' : ''}`;
      const cfOt = sport === 'ncaaf' && g.period === 5, r = await cmp(sport, nm, async src => { const R = await stepsRun(src, sport, o); if (cfOt && src === BASE_SRC) for (const x of R.sink) x.body = noTime(JSON.stringify(x.body)); return R; }); if (!r) continue;
      const L = R => userOf(R.sink.filter(x => x.k === 'picks').pop().body).split('\n').filter(l => /→/.test(l) && /% now/.test(l)), x = L(r.X), y = L(r.Y);
      seen.lines += x.length; seen.note += x.filter(l => l.includes(NOTE)).length; seen.moved += x.filter((l, i) => l !== y[i]).length;
      if (cfOt) T(`${nm}: a held line says no time — it has no clock`, () => [x.length > 0 && x.every(l => !/\bleft\b|clock|\d:\d\d|\bmin\b| {2}|\bwith\b/.test(l)) && x.some(l => /needs \d+ more \(expected ~[\d.]+ more\)/.test(l)), x]);
      T(`${nm}: every held line in 1.70.12's words, its numbers alone moved`, () => [x.length > 0 && x.length === y.length && x.every((l, i) => maskLine(l).t === maskLine(y[i]).t), x.map((l, i) => [l, y[i]]).filter(([p, q]) => maskLine(p).t !== maskLine(q).t).slice(0, 2)]);
    }
    T('d5. …and those requests are the case: lines with the overtime said, lines whose numbers moved, 1.70.12\'s "with 0:01 left" in college football\'s overtime', () => [Object.values(seen).every(n => n > 0), seen]);
  }
  // ================= e. the system prompts and the schemas themselves
  {
    const N = ['READING_SYSTEM', 'PICKS_SYSTEM', 'GRADE_SYSTEM', 'READING_SCHEMA', 'PICKS_SCHEMA', 'GRADE_SCHEMA'], a = load0(N, {}, { src: SRC }), b = load0(N, {}, { src: BASE_SRC });
    for (const n of N) if (/_SYSTEM$/.test(n)) b[n] = TO1840(b[n]); // (1.84.0: 1.70.12's prompts with the 13 sentences — tests/_v1840.js; tests/v1840b_payload_unit.js holds them)
    for (const n of N.filter(x => x !== 'GRADE_SYSTEM')) T(`e. ${n} byte for byte 1.70.12's`, () => { const x = typeof a[n] === 'string' ? a[n] : JSON.stringify(a[n]), y = typeof b[n] === 'string' ? b[n] : JSON.stringify(b[n]); return [x.length > 500 && x === y, at(x, y)]; });
    T('e. GRADE_SYSTEM (one prompt, every sport\'s review — tennis, UFC and golf too): 1.70.12\'s byte for byte once item 4\'s two sentences are put back at their one place', () => [items13(a.GRADE_SYSTEM).i4 === 1 && a.GRADE_SYSTEM !== b.GRADE_SYSTEM && V1790S(a.GRADE_SYSTEM) === b.GRADE_SYSTEM, at(V1790S(a.GRADE_SYSTEM || ''), b.GRADE_SYSTEM || '')]);
    T('e. …which grade a 4th quarter in basketball and football without overtime (a player\'s too), a 2nd half and the rest of the game with it', () => [/In basketball and football a 2nd-half or rest-of-the-game market counts it too\./.test(a.GRADE_SYSTEM) && /a 4th-quarter market in basketball and football \(a player's too\), and in hockey and baseball a market on one period or on some innings — is graded without it\./.test(a.GRADE_SYSTEM) && !/2nd-half, 4th-quarter/.test(a.GRADE_SYSTEM), null]);
    const g = require('./_prd_golden').PRD_GOLDEN; let n = 0, bad = [];
    for (const sp of HOOPS4) { const S = load0(['prdBrief', 'prdPicksLine'], {}, { src: SRC }), B = load0(['prdBrief', 'prdPicksLine'], {}, { src: BASE_SRC }), t = { A: 'AWY', H: 'HOM', a: 70, h: 76 }; for (const [x, y] of [[S.prdBrief(sp, null), B.prdBrief(sp, null)], [S.prdBrief(sp, t), B.prdBrief(sp, t)], [S.prdPicksLine(sp), B.prdPicksLine(sp)]]) { n++; if (x !== y || !x) bad.push(`${sp}: ${x.slice(0, 80)}`); } if (S.prdPicksLine(sp) !== g[sp].picks) bad.push(`${sp}: not the golden line`); }
    T(`e. PERIOD SHARES and PERIOD SPREADS word for word 1.70.12's (${n} texts; the 4th-quarter rule changes no word there)`, () => [n === 12 && !bad.length, bad]);
  }
  done();
})();
