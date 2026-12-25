// 1.70.12 — the release's payload test (the merge). The owner (Dec 21 2026): "Exact payload diff audit covering the Step 1 system-prompt
// fix and the new basketball period-picks block" — "keeping NHL, NFL, CFB, and Soccer payloads unchanged outside Step 1's shared
// system-prompt fix". Every request a stand-in Claude is sent — the reading, the check (a deep reading), the picks and the review, before the
// start and in play, standard and deep, run()'s in-game path (readingSteps) and a seeded learner — by this build and by 1.70.10 on main
// (dce1821), for made-up games in Real's shapes, eight leagues:
//   a. soccer, the NHL, the NFL and college football: a request that carries READING_SYSTEM (the reading, the check) differs from 1.70.10's
//      by exactly 1.70.11's one stretch — ", which already hold the league's home edge" put back at its one place, the body is 1.70.10's
//      byte for byte —; every other request (the picks, the review) byte for byte as it is;
//   b. the NBA, the WNBA, women's and men's college: exactly that stretch (the reading, the check), the PERIOD SHARES section once (the
//      reading, and a check that carries the briefing), the PERIOD SPREADS line once (the picks step) and " · PERIOD SHARES" once in a
//      review's list of the readings — each proved by undoing it (the stretch put back, the section, the line and the name taken out) and
//      comparing the whole body byte for byte with 1.70.10's: nothing else, in any field (the system prompts, the schemas, the settings);
//      each piece only where it belongs (never in another kind of request, never twice);
//   c. men's college: its section and its line, as sent, hold no Q1–Q4 and no "quarter" outside the sentences that forbid them;
//   c2. every section and line sent word for word the golden strings (tests/_prd_golden.js — review M's I-2, fix round 1);
//   c3. no price-like form, odds word or Kalshi in those sections and lines, in every request of every league (the safety review's R-F8);
//   d. how many requests of each sport and kind were compared, and how many carried each piece (printed; each league's kinds all there).
// tests/v17011_payload_unit.js (the stretch alone) and tests/v17012p_payload_unit.js (the period pieces alone) each map the other's words back,
// one place each. The machinery is tests/v17012p_payload_unit.js's (copied). The clock is held still while the requests are made.
//   node tests/v17012_payload_unit.js   (RP_FILE=<another copy> compares that copy with 1.70.10)
'use strict';
const { TO1840 } = require('./_v1840'); // (1.84.0: the older build's prompt with the 13 sentences — tests/_v1840.js)
process.env.TZ = 'UTC';
const fs = require('fs'), path = require('path');
const { load: load0, check, done } = require('./_script');
const { gitShow, noHistory } = require('./_git');
const { M56 } = require('./_models'); // (1.80.0: the newest models — an older build's request with the new model's name, the level it had said, and the review's room; nothing else)
const { V1790, eq13, liveGate } = require('./_v1790'); // (1.79.0: eq13 — a reading made in play and what follows it compared on the listed places' numbers, tests/_v1790.js's one mask, everything else and every pre-game request byte for byte; the owner's four approved wording items put back — tests/v1790_payload_unit.js asserts each)
const FILE = process.env.RP_FILE || undefined;
const SRC = require('./_v1790').V18435(fs.readFileSync(FILE || path.join(__dirname, '..', 'real-predictor.user.js'), 'utf8')); // (1.84.35, the owner's "Fix them": its three put back in the script — tests/_v1790.js; tests/v221_told_now_unit.js holds them)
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
const body = b => V1790(JSON.stringify(b));
const at = (x, y) => { let i = 0; while (i < x.length && x[i] === y[i]) i++; return { here: x.slice(Math.max(0, i - 80), i + 160), there: y.slice(Math.max(0, i - 80), i + 160) }; };
/* the four pieces, as they sit in a request's JSON body */
const OLD_B = "HOME & ROAD SCORING (a nudge on SCORING MODEL's team totals, which already hold the league's home edge — never their start)"; // (1.70.10's)
const NEW_B = "HOME & ROAD SCORING (a nudge on SCORING MODEL's team totals — never their start)"; // (1.70.11's)
const BLOCK_RE = /\\n\\n# PERIOD SHARES \(basketball[\s\S]*?(?=\\n\\n# |\\n# |"|$)/g, LINE_RE = /\\n\\n# PERIOD SPREADS \(basketball[\s\S]*?(?=\\n\\n|")/g;
const NAMED = ' · PERIOD SHARES';
const HOOPS4 = ['ncaam', 'nba', 'wnba', 'ncaaw'];
const n = (x, re) => (x.match(re) || []).length;
/** One request against 1.70.10's: what it carries, then each piece undone in turn — the result must be 1.70.10's byte for byte. */
const one = (sport, X, Y, t, live) => {
  const x = body(X.body), y = body(Y.body), hoop = HOOPS4.includes(sport), k = X.k;
  const c = { stretch: count(x, NEW_B), old: count(x, OLD_B), block: n(x, BLOCK_RE), line: n(x, LINE_RE), named: count(x, NAMED) };
  const want = { stretch: count(y, OLD_B), old: 0, block: hoop && y.includes('# SCORING MODEL') ? 1 : 0, line: hoop && k === 'picks' ? 1 : 0,
    named: hoop && k === 'review' && y.includes('THE READINGS IT WAS MADE FROM') && /SCORING MODEL ·/.test(y) ? 1 : 0 };
  const tk = (t[k] ||= { n: 0, stretch: 0, block: 0, line: 0, named: 0 }); tk.n++; for (const f of ['stretch', 'block', 'line', 'named']) tk[f] += c[f];
  for (const f of Object.keys(want)) if (c[f] !== want[f]) return [false, { kind: k, why: `${f}: ${c[f]} where ${want[f]} belongs` }];
  if ((k === 'reading' || k === 'check') && want.stretch !== 1) return [false, { kind: k, why: '1.70.10\'s request of this kind carries READING_SYSTEM once', old: want.stretch }];
  if ((k === 'picks' || k === 'review') && want.stretch) return [false, { kind: k, why: 'READING_SYSTEM in a picks or review request' }];
  if ((c.block && k !== 'reading' && k !== 'check') || (c.named && k !== 'review')) return [false, { kind: k, why: 'a piece in another kind of request' }];
  let u = x.split(NEW_B).join(OLD_B).replace(BLOCK_RE, '').replace(LINE_RE, '').split(NAMED).join('');
  if (!eq13(u, y, live)) return [false, { kind: k, why: 'with every piece undone the body is not 1.70.10\'s', ...at(u, y) }];
  // each piece is needed: undone alone it leaves the body different where it is there (so it is that piece, and nothing hides behind another)
  const only = [['stretch', z => z.split(NEW_B).join(OLD_B)], ['block', z => z.replace(BLOCK_RE, '')], ['line', z => z.replace(LINE_RE, '')], ['named', z => z.split(NAMED).join('')]];
  for (const [f] of only) if (c[f]) { u = only.filter(([g]) => g !== f).reduce((z, [, h]) => h(z), x); if (eq13(u, y, live)) return [false, { kind: k, why: `${f} undone was not needed` }]; }
  return [true, k];
};

(async () => {
  if (!BASE_SRC) { noHistory(check, BASE_REF, 'the requests against 1.70.10'); done(); return; }
  const tallies = {}, sent = {};
  const cmp = async (sport, nm, mk) => {
    let X = null, Y = null;
    try { X = await mk(SRC); Y = await mk(BASE_SRC); } catch (e) { check(`${nm}: the requests could be made`, false, String(e && e.stack || e).split('\n').slice(0, 3).join(' | ')); return; }
    const t = (tallies[sport] ||= {});
    if (X.sink.length !== Y.sink.length || X.sink.some((x, i) => x.k !== Y.sink[i].k)) { check(`${nm}: the same requests in the same order as 1.70.10`, false, [X.sink.map(x => x.k), Y.sink.map(x => x.k)]); return; }
    const sp = (sent[sport] ||= []); for (const x of X.sink) sp.push(x);
    T(`${HOOPS4.includes(sport) ? 'b' : 'a'}. ${nm}: ${X.sink.length} requests (${X.sink.map(x => x.k).join(', ')}) — each 1.70.10's byte for byte once ${HOOPS4.includes(sport) ? "1.70.11's stretch is put back and PERIOD SHARES, PERIOD SPREADS and the section's name in a review's list are taken out, each where it belongs and once" : "1.70.11's stretch is put back where the request carries READING_SYSTEM; the rest as they are"}`, () => {
      const gate = liveGate(); for (let i = 0; i < X.sink.length; i++) { const r = one(sport, X.sink[i], Y.sink[i], t, gate(X.sink[i].k, body(Y.sink[i].body))); if (!r[0]) return r; }
      return [X.sink.length > 0, X.sink.map(x => x.k).join(', ')];
    });
  };
  for (const sport of ['ncaam', 'nba', 'wnba', 'ncaaw', 'soccer', 'nhl', 'ncaaf', 'nfl']) {
    for (const live of [false, true]) for (const deep of [false, true]) {
      const o = { live, deep, review: !live && !deep };
      await cmp(sport, `${sport} ${live ? 'in play' : 'pre-game'} ${deep ? 'deep' : 'standard'}${o.review ? ' + review' : ''}`, src => requests(src, sport, o));
    }
    for (const o of [{ review: true }, { seed: 3 }]) await cmp(sport, `${sport} ${o.seed ? `learner seeded by ${o.seed} graded readings, then an in-game update` : 'in-game update (readingSteps) after a pre-game reading, and its review'}`, src => stepsRun(src, sport, o));
  }
  // ================= c. men's college: no quarter in its section or its line, as sent
  {
    const forbid = z => z.replace("write no quarter row (Q1–Q4) and no read of a quarter: this league has no quarters", '§').replace("make no quarter pick", '§').replace('two halves and no quarters', '§').replace('two 20-minute halves, no quarters', '§').replace('PACE BY QUARTER', '§');
    const B = [], L = []; for (const x of sent.ncaam || []) { const b = body(x.body); B.push(...(b.match(BLOCK_RE) || [])); L.push(...(b.match(LINE_RE) || [])); }
    T(`c. men's college: every PERIOD SHARES section sent (${B.length}) says two halves and holds no Q1–Q4 and no "quarter" outside the sentences that forbid them`, () => [B.length > 0 && B.every(b => /two 20-minute halves, no quarters/.test(b) && !/\bQ[1-4]\b|quarter/i.test(forbid(b))), B.find(b => /\bQ[1-4]\b|quarter/i.test(forbid(b))) || B.length]);
    T(`c. men's college: every PERIOD SPREADS line sent (${L.length}) says "make no quarter pick" and holds no Q1–Q4 and no other "quarter"`, () => [L.length > 0 && L.every(l => /make no quarter pick/.test(l) && !/\bQ[1-4]\b|quarter/i.test(forbid(l))), L.find(l => /\bQ[1-4]\b|quarter/i.test(forbid(l))) || L.length]);
  }
  // ================= c2. the words themselves (review M's I-2, fix round 1): every section and line sent is the golden one — tests/_prd_golden.js
  {
    const { PRD_GOLDEN } = require('./_prd_golden'), un = m => JSON.parse(`"${m}"`).replace(/^\n+/, ''), un0 = q => q.replace(/^\n+/, ''), tn = z => z.replace(/^(Tonight the SCORING MODEL's regulation score splits this way: ).*$/m, '$1#');
    const bad = []; let nb = 0, nl = 0;
    for (const sp of HOOPS4) { const g = PRD_GOLDEN[sp]; for (const x of sent[sp] || []) { const b = body(x.body);
      for (const m of b.match(BLOCK_RE) || []) { nb++; const z = un(m); if (z !== un0(g.brief) && tn(z) !== tn(un0(g.tonight))) bad.push(`${sp} ${x.k}: ${z.slice(0, 160)}`); }
      for (const m of b.match(LINE_RE) || []) { nl++; if (un(m) !== g.picks) bad.push(`${sp} picks: ${un(m).slice(0, 120)}`); } } }
    T(`c2. every PERIOD SHARES section (${nb}) and PERIOD SPREADS line (${nl}) sent is the golden text word for word (a section before the tip with its "Tonight" numbers the model's)`, () => [nb > 0 && nl > 0 && bad.length === 0, bad.slice(0, 3)]);
  }
  // ================= c3. no price, odds or Kalshi word in the new words, in every request of every league (the safety review's R-F8, fix round 2)
  {
    const PRICE = /odds|moneyline|price|kalshi|\$|\(-?\d{3}\)|[+-]1\d\d\b|\bevens\b|\b[1-9]\.\d{2}\b/i /* (fix round 4 — R-N4: decimal odds, "1.91"-style — the section's numbers carry one decimal at most —, and "evens" / "at evens") */, un = m => JSON.parse(`"${m}"`); // (the section's own true words — "no lines" — trip none of these)
    const bad = []; let n = 0;
    for (const [sp, xs] of Object.entries(sent)) for (const x of xs) { const b = body(x.body); for (const m of [...(b.match(BLOCK_RE) || []), ...(b.match(LINE_RE) || [])]) { n++; const z = un(m); if (PRICE.test(z)) bad.push(`${sp} ${x.k}: ${(z.match(PRICE) || [''])[0]} — ${z.slice(0, 100)}`); } }
    T(`c3. every PERIOD SHARES section and PERIOD SPREADS line sent (${n}, every league's requests) holds no price-like form and nothing of Kalshi's ("(-110)", "+150", "1.91", "evens", "$", "price", "moneyline", "odds", "Kalshi")`, () => [n > 0 && bad.length === 0, bad.slice(0, 3)]);
  }
  // ================= d. the counts
  let all = 0; const sum = { stretch: 0, block: 0, line: 0, named: 0 };
  for (const [sp, t] of Object.entries(tallies)) {
    console.log(`  compared, ${sp}: ${Object.entries(t).map(([k, v]) => `${k} ${v.n} (stretch ${v.stretch}${HOOPS4.includes(sp) ? `, block ${v.block}, line ${v.line}, named ${v.named}` : ''})`).join(' · ')}`);
    for (const v of Object.values(t)) { all += v.n; for (const f of Object.keys(sum)) sum[f] += v[f]; }
  }
  console.log(`  compared in all: ${all} requests — the stretch put back in ${sum.stretch}, PERIOD SHARES taken out of ${sum.block}, PERIOD SPREADS of ${sum.line}, the section's name of ${sum.named}`);
  T('d. every league sent all four kinds (reading, check, picks, review); each basketball league carried the section, the line and the name, no other league any of them; every reading and check the stretch', () => {
    const kinds = ['reading', 'check', 'picks', 'review'];
    const okAll = Object.keys(tallies).length === 8 && Object.values(tallies).every(t => kinds.every(k => t[k] && t[k].n > 0) && t.reading.stretch === t.reading.n && t.check.stretch === t.check.n);
    const hoop = HOOPS4.every(sp => tallies[sp].reading.block > 0 && tallies[sp].check.block > 0 && tallies[sp].picks.line === tallies[sp].picks.n && tallies[sp].review.named > 0);
    const rest = ['soccer', 'nhl', 'ncaaf', 'nfl'].every(sp => Object.values(tallies[sp]).every(v => !v.block && !v.line && !v.named));
    return [okAll && hoop && rest, Object.fromEntries(Object.entries(tallies).map(([s, t]) => [s, Object.fromEntries(Object.entries(t).map(([k, v]) => [k, `${v.n}:${v.stretch}/${v.block}/${v.line}/${v.named}`]))]))];
  });
  // ================= e. the system prompts themselves
  {
    const a = load0(['READING_SYSTEM', 'PICKS_SYSTEM'], {}, { src: SRC }), b = load0(['READING_SYSTEM', 'PICKS_SYSTEM'], {}, { src: BASE_SRC }); for (const k of ['READING_SYSTEM', 'PICKS_SYSTEM']) b[k] = TO1840(b[k]);
    T("e. READING_SYSTEM: 1.70.10's byte for byte once the stretch is put back at its one place (the new wording once, the old nowhere)", () => [typeof a.READING_SYSTEM === 'string' && count(a.READING_SYSTEM, NEW_B) === 1 && count(a.READING_SYSTEM, OLD_B) === 0 && a.READING_SYSTEM.split(NEW_B).join(OLD_B) === b.READING_SYSTEM, at(a.READING_SYSTEM || '', b.READING_SYSTEM || '')]);
    T("e. PICKS_SYSTEM byte for byte 1.70.10's", () => [typeof a.PICKS_SYSTEM === 'string' && a.PICKS_SYSTEM.length > 1000 && a.PICKS_SYSTEM === b.PICKS_SYSTEM, at(a.PICKS_SYSTEM || '', b.PICKS_SYSTEM || '')]);
  }
  done();
})();
