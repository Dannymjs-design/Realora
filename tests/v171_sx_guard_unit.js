// 1.71.0 — the stat explorer (🔍) is a visual and research layer only. The owner, Dec 21 2026: "Visual & research layer ONLY — zero
// changes to projections. Do NOT modify any projection math, READING_SYSTEM, PICKS_SYSTEM, READING_SCHEMA, PICKS_SCHEMA, collect()/brief()
// model inputs, calibrate() learner, psApply(), fillAlts(), soccerAlts(), priceCheck(), flipCheck(), or track-record grading. Existing
// unit/replay/backtest outputs must remain byte-for-byte identical."
// This guard runs the same readings through this build, through this very build with the explorer cut out (tests/_sx.js — 1.79.0: its own
// pricing changed the numbers on purpose, so "the explorer changes nothing" is read against the script without it, the tightest base there
// is) and through 1.70.12 on main (83a2b52), the clock held still, a stand-in Claude answering all the same, and checks:
//   a. READING_SYSTEM, PICKS_SYSTEM, READING_SCHEMA and PICKS_SCHEMA byte for byte 1.70.12's;
//   b. every request a stand-in Claude is sent — the reading, the check (deep), the picks and the review, before the start and in play,
//      standard and deep, run()'s in-game path (readingSteps) after a pre-game reading, and a seeded learner, for eight leagues — byte for
//      byte what the script without the explorer sends; and 1.70.12's, but for 1.79.0's four approved wordings and, in play, the numbers of
//      its one mask (tests/_v1790.js, eq13: a pre-game request's numbers may not move at all);
//   c. the reading each path returns (askClaude's pred; readingSteps' saved record, its version field set aside) and every reading and
//      learner record it stored, byte for byte those of the script without the explorer.
//   d. (1.84.5, moved: until then the explorer asked Claude nothing at all. The owner, Dec 24 2026: "Let Haiku read player/team stats when I'm on a player's card longer than usual (e.g., [X seconds] or switching through stats). Have it show
//      insights on whatever stat I'm currently looking at") its two blocks hold one call to Claude, in one function (sxInAsk), and no other road out; and with saved lines, marks, bets, prices, chances and keys planted wherever the page could
//      reach them, nothing of any of it is in what that call sends.
// The machinery is tests/v17011_payload_unit.js's (copied).
//   node tests/v171_sx_guard_unit.js   (RP_FILE=<another copy> compares that copy with itself without the explorer, and with 1.70.12)
'use strict';
const { TO1840 } = require('./_v1840'); // (1.84.0: the older build's prompt with the 13 sentences — tests/_v1840.js)
process.env.TZ = 'UTC';
const fs = require('fs'), path = require('path');
const { load: load0, check, done } = require('./_script');
const { gitShow, noHistory } = require('./_git');
const { M56 } = require('./_models'); // (1.80.0: the newest models — an older build's request with the new model's name, the level it had said, and the review's room; nothing else)
const { noSx } = require('./_sx'), { eq13, liveGate, V1790 } = require('./_v1790');
const FILE = process.env.RP_FILE || undefined;
const SRC = require('./_v1790').V18435(fs.readFileSync(FILE || path.join(__dirname, '..', 'real-predictor.user.js'), 'utf8')); // (1.84.39, the owner's "Fix them": its three put back in the script — tests/_v1790.js; tests/v221_told_now_unit.js holds them)
const BASE_REF = '83a2b52', BASE_SRC = gitShow(BASE_REF); // (1.70.12 on main — 1.70.11's 1a1a0cd before 1.71.0 was merged with 1.70.12)
const T = (what, f) => { let r; try { r = f(); } catch (e) { return check(what, false, `threw: ${e && e.stack ? e.stack.split('\n').slice(0, 3).join(' | ') : e}`); } check(what, !!r[0], r[1]); };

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
  nfl: [i => [24 + (i % 3) * 3, 20 + (i % 2) * 4], i => [17 + (i % 4) * 3, 23 + (i % 3) * 2]], ncaaf: [i => [31 + (i % 3) * 3, 20 + (i % 2) * 4], i => [21 + (i % 4) * 3, 27 + (i % 3) * 2]] };
const SEASON = sp => (sp === 'nba' || sp === 'ncaam' || sp === 'ncaaw' || sp === 'nhl' ? 2027 : 2026);
const HOOP = sp => sp === 'nba' || sp === 'wnba' || sp === 'ncaam' || sp === 'ncaaw';
const GOALS = sp => sp === 'soccer' || sp === 'nhl';
/** each side's finished games as Real's team page lists them (12: 6 at home, 6 away) — what HOME & ROAD SCORING reads */
const finalsOf = (sport, tid, gen) => Array.from({ length: 12 }, (_, i) => { const [us, them] = gen(i), home = i % 2 === 0, opp = 700 + tid * 20 + i;
  return { id: 60000 + tid * 100 + i, sport, status: 'final', isClosed: true, dateTime: new RealDate(T0 - (i + 2) * 864e5).toISOString(), homeTeamId: home ? tid : opp, awayTeamId: home ? opp : tid, homeTeamScore: home ? us : them, awayTeamScore: home ? them : us }; });
const mkD = (sport, o = {}) => {
  const s = SEASON(sport), n0 = sport === 'nfl' || sport === 'ncaaf' ? [17, 10] : [30, 15];
  const sched = { [A]: [...rows(sport, n0[0], s - 1, GEN[sport][0]), ...rows(sport, n0[1], s, GEN[sport][0])], [H]: [...rows(sport, n0[0], s - 1, GEN[sport][1]), ...rows(sport, n0[1], s, GEN[sport][1])] };
  const game = { id: 1, sport, season: s, seasonType: 'regularseason', status: o.live ? 'inprogress' : 'scheduled', dateTime: NOW.toISOString(), awayTeamId: A, homeTeamId: H, awayTeam: TM[A], homeTeam: TM[H], ...(o.game || {}) };
  return { game, live: !!o.live, stats: null, teamIds: [A, H], deep: {}, key: [], feeds: [], players: { players: [] }, extra: { pastTalk: {}, tags: {}, pbp: {} },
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
  ncaaf: { period: 3, periodName: '3rd', timeRemainingMinutes: 8, timeRemainingSeconds: 0, awayTeamScore: 17, homeTeamScore: 14 } };
const PARTS = sp => (sp === 'soccer' || sp === 'ncaam' ? ['H1', 'H2'] : sp === 'nhl' ? ['P1', 'P2', 'P3'] : ['Q1', 'Q2', 'Q3', 'Q4']);
const PTS = { nba: [110, 114], wnba: [82, 85], ncaam: [70, 76], ncaaw: [62, 66], soccer: [1.2, 1.5], nhl: [2.8, 3.2], nfl: [20, 27], ncaaf: [20, 27] };
/** Claude's reading — the same answer to both builds (bad: a deep reading's parts that don't add up — so its check step is sent) */
const READING = (sp, bad) => { const [pa, ph] = PTS[sp], parts = PARTS(sp);
  return { summary: 's', winner: { team: 'Homes', win_probability: 64, projected_score: `AWY ${Math.round(pa)} - HOM ${Math.round(ph)}` }, projected_points: { away: pa, home: ph },
    team_picks: [], player_props: [], player_projections: [], key_factors: ['k'], risks: ['r'], poll_picks: [],
    period_points: parts.map((x, i) => ({ period: x, away: +((pa / parts.length) * (bad && i === 0 ? 1.4 : 1)).toFixed(2), home: +(ph / parts.length).toFixed(2) })), team_stats: [],
    market_reads: [{ ref: 'M1', market: GOALS(sp) ? 'Both teams to score' : 'Overtime', team: 'game', probability: 40, basis: 'b' }] }; };
const PICKS = { team_picks: [{ market: 'Total', pick: 'Over 5.5', confidence: 66, team: 'game', counts: 'score', reason: 'r', against: 'a', risk: 'x', risk_clear: 70 }], player_props: [] };
const TOT_L = { nba: 225.5, wnba: 165.5, ncaam: 145.5, ncaaw: 130.5, soccer: 2.5, nhl: 5.5, ncaaf: 48.5, nfl: 44.5 };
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
  const d = mkD(sport, o.live ? { live: true, game: LIVE_G[sport] } : {}), br = S.brief(d);
  const res = await S.askClaude(br, 'LINES', 'LOGS', o.live ? 'AWY 1-0 HOM' : false, sport, () => {}, [], d.model || null, [], null, { ...(o.deep ? { deep: true } : {}), where: () => null, game: d.game, names: { a: ['AWY'], h: ['HOM'] } });
  if (o.review) {
    const g = d.game, rec = { at: T0 - 5 * 3600e3, ver: 'x', start: g.dateTime, kind: 'pre', sport, label: 'AWY @ HOM', names: { a: ['AWY', 'Aways'], h: ['HOM', 'Homes'] }, bar: 60, pred: res.pred };
    const k = `pred:${sport}:1`; store[k] = rec; await S.gradeOne(k, store[k]);
  }
  return { sink, br, pred: res && res.pred, store };
}
/** run()'s in-game path (readingSteps) after a pre-game reading with shown picks, and that reading's review; or a learner seeded first */
async function stepsRun(src, sport, o = {}) {
  const sink = [], store = { settings: { ...settings } }, S = mkS(sport, sink, src, store, false, PICKS_OF(sport));
  await S.wrappedFetch('https://web.realapp.com/livefeed/all/feed', { headers: { 'real-request-token': 'dummy' } });
  const save = (i, d, res, live) => { const g = d.game, rec = { at: T0 - (6 - i) * 3600e3, ver: 'x', start: g.dateTime, kind: live ? 'live' : 'pre', sport, label: 'AWY @ HOM', names: { a: ['AWY', 'Aways'], h: ['HOM', 'Homes'] }, bar: 60, pred: res.pred }; store[`pred:${sport}:${100 + i}`] = rec; return rec; };
  const ask = async (d, live) => S.askClaude(S.brief(d), 'LINES', 'LOGS', live ? 'AWY 1-0 HOM' : false, sport, () => {}, [], d.model || null, [], null, { where: () => null, game: d.game, names: { a: ['AWY'], h: ['HOM'] } });
  for (let i = 0; i < (o.seed || 0); i++) { const d = mkD(sport), r = save(i, d, await ask(d, false), false); await S.gradeOne(`pred:${sport}:${100 + i}`, r); }
  const d0 = mkD(sport), pre = save(10, d0, await ask(d0, false), false); pre.tb = 85;
  const all = sink.slice(); sink.length = 0;
  const d = mkD(sport, { live: true, game: LIVE_G[sport] });
  const out = await S.readingSteps({ target: { id: 1, sport }, kind: 'live', game: d.game, data: d, predsThen: { pre }, opts: {}, signal: new AbortController().signal, onStep: () => {}, myKey: `${sport}:1`, readAt: T0, atHalf: false, bg: true, label: 'AWY @ HOM' });
  if (o.review && out) { const k = Object.keys(store).find(x => /^pred:/.test(x) && store[x] && store[x].kind === 'live' && store[x].at >= T0 - 60e3) || null; const live = k ? store[k] : null; if (live) { live.at = T0 - 5 * 3600e3; await S.gradeOne(k, live); } }
  return { sink: [...all, ...sink], out, store };
}
const body = b => JSON.stringify(b);
const at = (x, y) => { let i = 0; while (i < x.length && x[i] === y[i]) i++; return { i, here: x.slice(Math.max(0, i - 80), i + 160), there: y.slice(Math.max(0, i - 80), i + 160) }; };
/** a stored or returned reading without the fields that name the build (its version) or the tab (the grading tab's id) */
const VOL = new Set(['ver', 'v0', 'gradingBy']);
const noVer = v => JSON.stringify(v, (k, x) => (VOL.has(k) ? undefined : x));
const storeOf = st => Object.keys(st || {}).filter(k => /^(pred:|learn|r1:|scard|preshrink|offscript|livec:|chatsit)/.test(k)).sort().map(k => [k, noVer(st[k])]);

(async () => {
  if (!BASE_SRC) { noHistory(check, BASE_REF, 'the requests and readings against 1.70.12'); done(); return; }

  // ================= a. the prompts and schemas
  for (const n of ['READING_SYSTEM', 'PICKS_SYSTEM', 'READING_SCHEMA', 'PICKS_SCHEMA']) {
    T(`a. ${n} byte for byte 1.70.12's`, () => { const a = load0([n], {}, { src: SRC })[n], b = load0([n], {}, { src: BASE_SRC })[n]; const x = typeof a === 'string' ? a : JSON.stringify(a), y = typeof b === 'string' ? TO1840(b) : JSON.stringify(b); return [!!y && x === y, x === y ? y.length : at(x || '', y || '')]; });
  }

  // ================= b. / c.
  let nReq = 0, nRec = 0;
  const CUT = noSx(SRC); // (null: a script with no explorer — 1.70.12 itself, run by RP_FILE)
  T('(guard) the explorer is cut out whole: its engine and its page, nothing of it still called by what is left', () => [!CUT || (CUT.cut > 1000 && !CUT.left.length && !/\bsxSeries\b|\bsxDraw0?\(scroll\) \{/.test(CUT.src)), CUT && [CUT.cut, CUT.left]]);
  const cmp = async (nm, mk, sport) => {
    let X = null, Y = null, Z = null;
    try { X = await mk(SRC); Y = await mk(BASE_SRC); Z = CUT ? await mk(CUT.src) : X; } catch (e) { check(`${nm}: the requests could be made`, false, String(e && e.stack || e).split('\n').slice(0, 3).join(' | ')); return; }
    T(`b. ${nm}: every request to Claude byte for byte the one sent with the explorer cut out`, () => {
      if (X.sink.length !== Z.sink.length || X.sink.some((x, i) => x.k !== Z.sink[i].k)) return [false, [X.sink.map(x => x.k), Z.sink.map(x => x.k)]];
      for (let i = 0; i < X.sink.length; i++) { const x = body(X.sink[i].body), y = body(Z.sink[i].body); if (x !== y) return [false, { kind: X.sink[i].k, ...at(x, y) }]; }
      nReq += X.sink.length; return [X.sink.length > 0, X.sink.map(x => x.k).join(', ')];
    });
    T(`b. ${nm}: …and 1.70.12's, but for 1.79.0's approved wordings and, in play, the numbers its maths moves`, () => {
      if (X.sink.length !== Y.sink.length || X.sink.some((x, i) => x.k !== Y.sink[i].k)) return [false, [X.sink.map(x => x.k), Y.sink.map(x => x.k)]];
      const gate = liveGate();
      for (let i = 0; i < X.sink.length; i++) { const x = V1790(body(X.sink[i].body), sport), y = body(Y.sink[i].body), live = gate(X.sink[i].k, y); if (!eq13(x, y, live)) return [false, { kind: X.sink[i].k, live, ...at(x, y) }]; }
      return [X.sink.length > 0, X.sink.length];
    });
    T(`c. ${nm}: the reading it returns and every record it stored byte for byte those with the explorer cut out`, () => {
      Y = Z; const xr = noVer(X.pred || X.out || null), yr = noVer(Y.pred || Y.out || null);
      if (xr !== yr) return [false, { what: 'returned', ...at(xr, yr) }];
      const xs = storeOf(X.store), ys = storeOf(Y.store);
      if (xs.length !== ys.length || xs.some((x, i) => x[0] !== ys[i][0])) return [false, [xs.map(x => x[0]), ys.map(x => x[0])]];
      for (let i = 0; i < xs.length; i++) if (xs[i][1] !== ys[i][1]) return [false, { key: xs[i][0], ...at(xs[i][1], ys[i][1]) }];
      nRec += 1 + xs.length; return [yr !== 'null', `the reading and ${xs.length} stored records`];
    });
  };
  const SPORTS = ['ncaam', 'nba', 'wnba', 'ncaaw', 'soccer', 'nhl', 'ncaaf', 'nfl'];
  for (const sport of SPORTS) {
    for (const live of [false, true]) for (const deep of [false, true]) {
      const o = { live, deep, review: !live && !deep };
      await cmp(`${sport} ${live ? 'in play' : 'pre-game'} ${deep ? 'deep' : 'standard'}${o.review ? ' + review' : ''}`, src => requests(src, sport, o), sport);
    }
    for (const o of [{ review: true }, { seed: 3 }]) await cmp(`${sport} ${o.seed ? `learner seeded by ${o.seed} graded readings, then an in-game update` : 'in-game update (readingSteps) after a pre-game reading, and its review'}`, src => stepsRun(src, sport, o), sport);
  }
  console.log(`  compared: ${nReq} requests to Claude, ${nRec} readings and records`);
  // ================= d. (1.84.5) the one call the explorer makes itself
  {
    const cut = (a, b) => { const i = SRC.indexOf(a), j = i < 0 ? -1 : SRC.indexOf(b, i); return i < 0 || j < 0 ? '' : SRC.slice(i, j).replace(/\/\*[\s\S]*?\*\//g, ' ').replace(/(^|\s)\/\/ [^\n]*/g, ' '); }, n = (t, re) => (t.match(re) || []).length;
    const eng = cut('/* 1.71.0 — the stat explorer: engine', '/* ---- 1.71.0 — the stat explorer: engine (end) */'), page = cut('/* 1.71.0 — the stat explorer: the page (', '  function renderInner() {\n'), ins = cut('/* 1.84.5 — the stat explorer: insights (', '/* ---- 1.84.5 — the stat explorer: insights (end) */'), qs = cut('/* 1.84.15 — the stat explorer: questions in the search bar (', '/* ---- 1.84.15 — the stat explorer: questions in the search bar (end) */'), rest = page.replace(ins, ' ').replace(qs, ' '), out = /\b(?:askClaude|claudeJson|edgeSend|GM_xmlhttpRequest|alertSend)\b/g, ask = (/ {2}async function sxInAsk\(\) \{[\s\S]*?\n {2}\}\n/.exec(ins) || [''])[0];
    T('d. (1.84.15) the questions in the search bar hold two calls, the way there and the answer, each in its one function; no Edge, no note; three counts and nothing else kept; nothing read of what he took, saved or signed in with', () => [!qs || (n(qs, /\bclaudeJson\(/g) === 2 && n(qs, out) === 2 && n((/ {2}async function sxqWay\([\s\S]*?\n {2}\}\n/.exec(qs) || [''])[0], /\bclaudeJson\(/g) === 1 && n((/ {2}async function sxqGo\([\s\S]*?\n {2}\}\n/.exec(qs) || [''])[0], /\bclaudeJson\(/g) === 1 && n(qs, /\bgs\(/g) === 1 && n(qs, /\bgs\(SXQ_KEY, \{ n: /g) === 1 && n(qs, /\bgv\(/g) === 1 && !/\b(?:note|noteOnce|gsOk)\(|\bGM_|sxSaved|sxSv[A-Z]|'mine:|\bmb[A-Z]\w*\(|mybets|apiKey|appHeaders|appCreds|edgeKey|\.conf\b|win_probability|realGet|bgGet/.test(qs)), [qs.length, n(qs, out)]]);
    T('d. everything of the explorer but its insights and the questions asks Claude nothing and tells no one anything, as before', () => [eng.length > 1e5 && rest.length > 1e5 && (!ins || rest.length < page.length) && !n(eng, out) && !n(rest, out), [n(eng, out), n(rest, out), ins.length]]);
    T('d. …and the insights hold one call, in the one function, to Haiku alone; no Edge, no note, nothing kept', () => [!ins || (n(ins, /\bclaudeJson\(/g) === 1 && n(ask, /\bclaudeJson\(/g) === 1 && n(ins, out) === 1 && /model: PICKS_CHEAP/.test(ask) && !/\b(?:note|noteOnce|gs|gsOk|gv)\(|\bGM_|sxSaved|sxSv[A-Z]|'mine:|\bmb[A-Z]\w*\(|mybets|apiKey|appHeaders|appCreds|edgeKey|moneyline|\.conf\b|win_probability/.test(ins)), [ins.length, n(ins, out)]]);
    // (the page itself, a stand-in Claude, and planted things no request may carry: a page kept by its star at 91.5, a mark at 93.5 taken at 71.3, Real's prices, a card's chance, both keys)
    if (ins) { global.Date = RealDate; const X = require('./_sx179.js'), F = X.man('nba', 'F'), sent = [], plant = a => JSON.parse(JSON.stringify(a), (k, v) => (v && typeof v === 'object' && !Array.isArray(v) && (v.awayTeamId || v.homeTeamId) ? { ...v, awayMoneyline: -7137 /* (1.84.15: 137 before; a game's own score can be 137) */, homeMoneyline: 4117, overOdds: -1163, pointSpreadOdds: 1.913, payout: 88.13 } : v));
      const store = { settings: { apiKey: 'sk-ant-PLANTED1', apiKey2: 'sk-ant-PLANTED2', edgeKey: 'PLANTED3', dailyBudget: 5 }, sxSaved: [{ k: 'p', sp: 'nba', id: F.id, n: F.n, key: 'RIV', stat: 'pts', line: 91.5, side: 'o', at: RealDate.now() }], 'mine:nba:880501': { r: [{ ref: 'P1', player: F.n, market: 'Points', line: 93.5, pick: 'Over 93.5', cn: 71.3 }] }, mybets: [{ line: 93.5, cn: 71.3 }] };
      const w = await X.tab({ names: ['sxInSee'], src: SRC.replace('SX_IN_WAIT = 6000', 'SX_IN_WAIT = 60'), store, f: (p, a) => plant(a()), claude: b => { sent.push(JSON.stringify(b)); return { lines: [], say: '' }; } });
      for (const [sel, q] of [[F, { stat: 'reb', line: 8.5, from: { st: 'reb', line: 8.5, side: 'o', conf: 83.7, proj: 9.4, part: 'full' } }], [X.side('nba', true), { stat: 'pts' }]]) { await w.open(sel, q); w.look(); w.S.sxInSee(); const n0 = sent.length; for (let i = 0; i < 100 && sent.length === n0; i++) await X.wait(50); /* (Dec 28 2026: 300 ms were too few on a busy machine) */ await X.wait(100); }
      if (qs) for (const q of ['why did duarte miss his line last game', 'how many rebounds do the owls allow', 'compare duarte and corrigan points']) { const S = (w.Q ||= await X.tab({ names: ['sxqS', 'sxqGo'], store, f: (p, a) => plant(a()), setInterval: () => 0, claude: b => { sent.push(JSON.stringify(b)); return { say: [{ text: 'Read from the season.', at: ['WS'] }] }; } })).S; S.setRender(() => {}); S.view.sx = { ...S.sxBlank(), mode: 'search', q, ask: q, back: {} }; S.sxAct('sxqAsk', { dataset: {}, getAttribute: () => null }); for (let i = 0; i < 900 && /^(?:way|read|ask)$/.test((S.sxqS.cur || { st: 'way' }).st); i++) { await X.wait(5); try { w.Q.look(); } catch { /* not in yet */ } } } // (1.84.15: three questions, the same planted)
      const bad = sent.map(t => (t.match(/PLANTED|sk-ant|91\.5|93\.5|71\.3|83\.7|7137|4117|1163|1\.913|88\.13|oneyline|[Oo]dds [+−-]?\d|saved|starred|880501/) || [''])[0]);
      T('d. two pages asked for and three questions asked, with all of that planted: no request carries a saved line, what he took, a price, a chance, an id or a key', () => [sent.length === (qs ? 5 : 2) && bad.every(x => !x), [sent.length, bad]]); global.Date = StillDate; }
  }
  T('(guard) the comparison compared requests and readings in every league', () => [nReq >= SPORTS.length * 6 && nRec >= SPORTS.length * 6 + 3 * SPORTS.length, [nReq, nRec]]);
  done();
})();
