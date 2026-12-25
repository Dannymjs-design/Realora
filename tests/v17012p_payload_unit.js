// 1.70.12 (p) — basketball's period picks: the words to Claude. The owner (Dec 21 2026): "Add a clearly scoped period-picks block to
// basketball Claude requests only, keeping NHL, NFL, CFB, and Soccer payloads unchanged". Every request a stand-in Claude is sent — the
// reading, the check (a deep reading), the picks and the review, before the start and in play, standard and deep, run()'s in-game path
// (readingSteps) and a seeded learner — by this build and by 1.70.10 on main (dce1821), for made-up games in Real's shapes:
//   a. the NBA, the WNBA, women's and men's college: a request that carries the briefing differs from 1.70.10's by exactly the PERIOD
//      SHARES section (once, right after SCORING MODEL), a picks request by exactly the PERIOD SPREADS line (once) — taken out, the
//      body is 1.70.10's byte for byte; every other request byte for byte;
//   b. soccer, the NHL, the NFL and college football: every request byte for byte 1.70.10's, neither piece anywhere;
//   c. men's college: its section and its line hold no "Q1" … "Q4", "quarter" only in the sentence that forbids them; it says it has
//      two halves; the four-quarter leagues' sections name Q1–Q4;
//   d. the "Tonight" line before the tip only (in play the constants alone), its numbers the SCORING MODEL's "Before tip" split by PRD;
//   e. READING_SYSTEM and PICKS_SYSTEM byte for byte 1.70.10's.
// The machinery is tests/v1709_payload_unit.js's (copied). The clock is held still while the requests are made.
//   node tests/v17012p_payload_unit.js   (RP_FILE=<another copy> compares that copy with 1.70.10)
'use strict';
const { TO1840 } = require('./_v1840'); // (1.84.0: the older build's prompt with the 13 sentences — tests/_v1840.js)
process.env.TZ = 'UTC';
const fs = require('fs'), path = require('path');
const { load: load0, check, done } = require('./_script');
const { gitShow, noHistory } = require('./_git');
const { M56 } = require('./_models'); // (1.80.0: the newest models — an older build's request with the new model's name, the level it had said, and the review's room; nothing else)
const { V1790, eq13, liveGate } = require('./_v1790'); // (1.79.0: eq13 — a reading made in play and what follows it compared on the listed places' numbers, tests/_v1790.js's one mask, everything else and every pre-game request byte for byte; the owner's four approved wording items put back — tests/v1790_payload_unit.js asserts each)
const FILE = process.env.RP_FILE || undefined;
const SRC = require('./_v1790').V18435(fs.readFileSync(FILE || path.join(__dirname, '..', 'real-predictor.user.js'), 'utf8')); // (1.84.39, the owner's "Fix them": its three put back in the script — tests/_v1790.js; tests/v221_told_now_unit.js holds them)
const BASE_REF = 'dce1821', BASE_SRC = gitShow(BASE_REF); // (1.70.10 on main)
const T = (what, f) => { let r; try { r = f(); } catch (e) { return check(what, false, `threw: ${e && e.stack ? e.stack.split('\n').slice(0, 3).join(' | ') : e}`); } check(what, !!r[0], r[1]); };
const count = (t, s) => String(t).split(s).length - 1;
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
  return { sink, br };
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
  return { sink: [...all, ...sink] };
}
/* (1.70.12, the merge) 1.70.11 took ", which already hold the league's home edge" out of READING_SYSTEM's basketball bullet (one system prompt
 * for every sport — tests/v17011_payload_unit.js holds that change). Put back here, the one place, before anything is compared — so this test
 * keeps meaning what it means: the period block, line and name against 1.70.10, nothing else. (tests/v17012_payload_unit.js holds the two together.) */
const V17011 = t => String(t).split("HOME & ROAD SCORING (a nudge on SCORING MODEL's team totals — never their start)").join("HOME & ROAD SCORING (a nudge on SCORING MODEL's team totals, which already hold the league's home edge — never their start)");
const body = b => V1790(V17011(JSON.stringify(b)));
const at = (x, y) => { let i = 0; while (i < x.length && x[i] === y[i]) i++; return { here: x.slice(Math.max(0, i - 80), i + 160), there: y.slice(Math.max(0, i - 80), i + 160) }; };
/* the two pieces, as they sit in a request's JSON body */
const BLOCK_RE = /\\n\\n# PERIOD SHARES \(basketball[\s\S]*?(?=\\n\\n# |\\n# |"|$)/g, LINE_RE = /\\n\\n# PERIOD SPREADS \(basketball[\s\S]*?(?=\\n\\n|")/g;
const NAMED = ' · PERIOD SHARES'; // (the review's "THE READINGS IT WAS MADE FROM" names each section of the briefing: the new one by its name)
const strip = x => x.replace(BLOCK_RE, '').replace(LINE_RE, '').split(NAMED).join('');
const HOOPS4 = ['ncaam', 'nba', 'wnba', 'ncaaw'];
const same = (X, Y, sport, tally) => {
  if (X.length !== Y.length || X.some((x, i) => x.k !== Y[i].k)) return [false, { kinds: [X.map(x => x.k), Y.map(x => x.k)] }];
  const gate = liveGate();
  for (let i = 0; i < X.length; i++) {
    const x = body(X[i].body), y = body(Y[i].body), live = gate(X[i].k, y), nb = (x.match(BLOCK_RE) || []).length, nl = (x.match(LINE_RE) || []).length, brief = y.includes('# SCORING MODEL') || y.includes('# LIVE NOW') || y.includes('Before tip:');
    const t = (tally[X[i].k] ||= { block: 0, line: 0, n: 0 }); t.n++; t.block += nb; t.line += nl;
    if (!HOOPS4.includes(sport)) { if (nb || nl || !eq13(x, y, live)) return [false, { kind: X[i].k, nb, nl, ...at(x, y) }]; continue; }
    if (X[i].k === 'picks' && nl !== 1) return [false, { kind: X[i].k, why: 'the picks step without its PERIOD SPREADS line once', nl }];
    if (X[i].k !== 'picks' && nl) return [false, { kind: X[i].k, why: 'the picks line in another request', nl }];
    if (y.includes('# SCORING MODEL') && nb !== 1) return [false, { kind: X[i].k, why: 'a request with the briefing without PERIOD SHARES once', nb }];
    if (!y.includes('# SCORING MODEL') && nb) return [false, { kind: X[i].k, why: 'PERIOD SHARES in a request without the briefing', nb }];
    if (X[i].k === 'review') { // (the lead's ruling, item 4: a basketball review differs from 1.70.10's by " · PERIOD SHARES" in its readings list and nothing else)
      const want = y.includes('THE READINGS IT WAS MADE FROM') && /SCORING MODEL ·/.test(y) ? 1 : 0, got = count(x, NAMED);
      t.named = (t.named || 0) + got;
      if (got !== want || nb || nl || !eq13(x.split(NAMED).join(''), y, live)) return [false, { kind: 'review', why: 'a review must differ by " · PERIOD SHARES" once (where it lists the readings) and nothing else', want, got, nb, nl }];
    }
    if (!eq13(strip(x), y, live)) return [false, { kind: X[i].k, brief, ...at(strip(x), y) }];
  }
  return [true, X.map(x => x.k).join(', ')];
};
const blockOf = br => { const i = br.indexOf('\n# PERIOD SHARES ('); if (i < 0) return ''; const j = br.indexOf('\n# ', i + 3); return br.slice(i, j < 0 ? undefined : j).replace(/\n+$/, ''); };

(async () => {
  if (!BASE_SRC) { noHistory(check, BASE_REF, 'the requests against 1.70.10'); done(); return; }
  const hasN = n => new RegExp(`(?:function\\*?|const|let|var)\\s+${n}\\b`).test(SRC), P = load0(['PRD', 'PRD_LG', 'prdBrief', 'prdPicksLine'].filter(hasN), {}, { src: SRC }); for (const n of ['prdBrief', 'prdPicksLine']) if (!P[n]) P[n] = () => ''; // (a copy without them — RP_FILE=1.70.10 —: its checks wrong, never the file stopped)
  // ================= c. / d. the section's own words, through the real briefing path
  for (const sp of HOOPS4) for (const live of [false, true]) {
    const S = mkS(sp, [], SRC, { settings: { ...settings } }), d = mkD(sp, live ? { live: true, game: LIVE_G[sp] } : {}), br = S.brief(d), b = blockOf(br), nm = `${sp} ${live ? 'in play' : 'pre-game'}`;
    T(`c. ${nm}: PERIOD SHARES once, right after SCORING MODEL`, () => { const i = br.indexOf('\n# SCORING MODEL ('), j = br.indexOf('\n# PERIOD SHARES ('), k = br.indexOf('\n# ', i + 3); return [count(br, '\n# PERIOD SHARES (') === 1 && i >= 0 && j === k, { i, j, k }]; });
    if (sp === 'ncaam') {
      const ln = P.prdPicksLine(sp), noQ = x => x.replace("write no quarter row (Q1–Q4) and no read of a quarter: this league has no quarters", '§').replace("make no quarter pick", '§');
      T(`c. ${nm}: men's college's section says two halves and no quarters, and holds no Q1–Q4 nor "quarter" outside that sentence (but PACE BY QUARTER's own name)`, () => [/two 20-minute halves, no quarters/.test(b) && /H1 and H2 only/.test(b) && !/\bQ[1-4]\b|quarter/i.test(noQ(b).replace("two 20-minute halves, no quarters", '§').replace('PACE BY QUARTER', '§')), b]);
      T(`c. men's college's picks line: halves only, "make no quarter pick", no Q1–Q4`, () => [/no quarters: make no quarter pick/.test(ln) && !/\bQ[1-4]\b|quarter/i.test(noQ(ln).replace('two halves and no quarters', '§')), ln]);
    } else T(`c. ${nm}: the section names Q1–Q4 (a four-quarter league)`, () => [['Q1', 'Q2', 'Q3', 'Q4'].every(q => b.includes(`${q} `)), b]);
    const tl = /\nTonight the SCORING MODEL's regulation score splits this way: [^\n]*/.exec(b);
    if (live) T(`d. ${nm}: no "Tonight" line in play`, () => [!tl && b.length > 300, b]);
    else T(`d. ${nm}: the "Tonight" line before the tip, from the SCORING MODEL's "Before tip" split by PRD`, () => { const pre = d.model && d.model.pre, want = P.prdBrief(sp, { A: 'AWY', H: 'HOM', a: pre && pre.a, h: pre && pre.h }); return [!!tl && !!pre && b === want, { tl: tl && tl[0], want: (/\nTonight[^\n]*/.exec(want) || [''])[0], pre }]; });
  }
  // ================= a. / b. every request against 1.70.10's
  const tallies = {};
  const cmp = async (sport, nm, mk) => {
    let X = null, Y = null;
    try { X = await mk(SRC); Y = await mk(BASE_SRC); } catch (e) { check(`${nm}: the requests could be made`, false, String(e && e.stack || e).split('\n').slice(0, 3).join(' | ')); return; }
    const t = (tallies[sport] ||= {});
    T(`${HOOPS4.includes(sport) ? 'a' : 'b'}. ${nm}: ${X.sink.length} requests — ${HOOPS4.includes(sport) ? "byte for byte 1.70.10's once PERIOD SHARES (each request with the briefing), PERIOD SPREADS (each picks request) and the section's name in a review's list of the readings are taken out" : "every one byte for byte 1.70.10's (the whole JSON body)"}`, () => same(X.sink, Y.sink, sport, t));
  };
  for (const sport of ['ncaam', 'nba', 'wnba', 'ncaaw', 'soccer', 'nhl', 'ncaaf', 'nfl']) {
    for (const live of [false, true]) for (const deep of [false, true]) {
      const o = { live, deep, review: !live && !deep };
      await cmp(sport, `${sport} ${live ? 'in play' : 'pre-game'} ${deep ? 'deep' : 'standard'}${o.review ? ' + review' : ''}`, src => requests(src, sport, o));
    }
    for (const o of [{ review: true }, { seed: 3 }]) await cmp(sport, `${sport} ${o.seed ? `learner seeded by ${o.seed} graded readings, then an in-game update` : 'in-game update (readingSteps) after a pre-game reading, and its review'}`, src => stepsRun(src, sport, o));
  }
  for (const [sp, t] of Object.entries(tallies)) console.log(`  compared, ${sp}: ${Object.entries(t).map(([k, v]) => `${k} ${v.n} (block ${v.block}, line ${v.line})`).join(' · ')}`);
  T('(guard) a. each basketball league sent requests with the section and picks requests with the line (both kinds compared)', () => [HOOPS4.every(sp => tallies[sp] && Object.values(tallies[sp]).some(v => v.block > 0) && tallies[sp].picks && tallies[sp].picks.line > 0), tallies]);
  T('a. every basketball league\'s reviews named the section (" · PERIOD SHARES" once in a review\'s readings list); no other sport\'s did', () => [HOOPS4.every(sp => tallies[sp]?.review?.named > 0) && ['soccer', 'nhl', 'ncaaf', 'nfl'].every(sp => !tallies[sp]?.review?.named), Object.fromEntries(Object.entries(tallies).map(([k, v]) => [k, v.review]))]);
  // ================= e. the system prompts
  for (const n of ['READING_SYSTEM', 'PICKS_SYSTEM']) {
    const a = V17011(load0([n], {}, { src: SRC })[n]), b = TO1840(load0([n], {}, { src: BASE_SRC })[n]); // (1.70.12, the merge: 1.70.11's stretch put back — V17011)
    T(`e. ${n} byte for byte 1.70.10's`, () => [typeof a === 'string' && a.length > 1000 && a === b, at(a || '', b || '')]);
  }
  done();
})();
