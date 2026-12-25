// 1.70.11 — the shared system prompt no longer claims the model's team totals hold the league's home edge. The owner, Dec 21 2026: "Fix
// the shared system prompt home-edge contradiction: Remove the blanket sentence claiming model team totals "already hold the league's home
// edge" from the shared system prompt so NBA, WNBA, and Women's CBB no longer receive conflicting statements in one request. Keep home-edge
// status stated accurately inside each league's own model section (true for Men's CBB; false for NBA, WNBA, and Women's CBB)."
// READING_SYSTEM (one prompt for every sport) said in its basketball bullet "HOME & ROAD SCORING (a nudge on SCORING MODEL's team totals,
// which already hold the league's home edge — never their start)"; since 1.70.9 the section's own heading (hrEdge) says the opposite for
// the NBA, the WNBA and women's college, so those requests carried both. 1.70.11 takes out the stretch ", which already hold the league's
// home edge" and nothing else. Every request a stand-in Claude is sent — the reading, the check (a deep reading), the picks and the review,
// before the start and in play, standard and deep, run()'s in-game path (readingSteps) and a seeded learner, for eight leagues — by this
// build and by 1.70.10 on main (dce1821), the clock held still:
//   a. READING_SYSTEM differs from 1.70.10's by exactly the stretch, removed once: put back at its one place, byte for byte 1.70.10's; the
//      phrase "already hold the league's home edge" nowhere in it;
//   b. every request that carries READING_SYSTEM differs from 1.70.10's by exactly that stretch (the whole JSON body compared once it is
//      put back);
//   c. every request that does not carry it (the picks step, the review …) byte for byte 1.70.10's;
//   d. each league's own statement intact: a men's college reading holds "already hold the league's home edge" once (HOME & ROAD
//      SCORING's heading); an NBA, a WNBA and a women's college reading hold it nowhere and hold "do not hold the league's home edge in
//      this league" once.
// The machinery is tests/v1709_payload_unit.js's (copied). a, b and d fail on 1.70.10 (RP_FILE=<its copy>); c (nothing else moved) and
// the guards pass there.
//   node tests/v17011_payload_unit.js   (RP_FILE=<another copy> compares that copy with 1.70.10)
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

/* the bullet's clause, as 1.70.10 wrote it and as 1.70.11 writes it */
const STRETCH = ", which already hold the league's home edge";
const OLD_B = "HOME & ROAD SCORING (a nudge on SCORING MODEL's team totals, which already hold the league's home edge — never their start)";
const NEW_B = "HOME & ROAD SCORING (a nudge on SCORING MODEL's team totals — never their start)";
const PHRASE = "already hold the league's home edge", NOT_HELD = "do not hold the league's home edge in this league";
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
/* (1.70.12, the merge) basketball's PERIOD SHARES (the reading, a check that carries the briefing), PERIOD SPREADS (the picks step) and the
 * section's name in a review's list of the readings — 1.70.12 (p)'s, tests/v17012p_payload_unit.js holds them — taken out of this build's
 * requests here, the one place, before anything is compared, so this test keeps meaning what it means: the stretch against 1.70.10, nothing else.
 * (tests/v17012_payload_unit.js holds the two together.) */
const V17012 = x => x.replace(/\\n\\n# PERIOD SHARES \(basketball[\s\S]*?(?=\\n\\n# |\\n# |"|$)/g, '').replace(/\\n\\n# PERIOD SPREADS \(basketball[\s\S]*?(?=\\n\\n|")/g, '').split(' · PERIOD SHARES').join('');
const body = b => V1790(V17012(JSON.stringify(b)));
const at = (x, y) => { let i = 0; while (i < x.length && x[i] === y[i]) i++; return { here: x.slice(Math.max(0, i - 80), i + 160), there: y.slice(Math.max(0, i - 80), i + 160) }; };
/* every request against 1.70.10's, paired in order and tallied (counted from 1.70.10's requests: one carries READING_SYSTEM when 1.70.10's
   has the old clause). b: those that carry it, byte for byte once the stretch is put back; c: the rest, byte for byte as they are */
const pair = (X, Y, tally) => {
  if (X.length !== Y.length || X.some((x, i) => x.k !== Y[i].k)) return null;
  const gate = liveGate();
  return X.map((x, i) => { const y = body(Y[i].body), live = gate(x.k, y), c = count(y, OLD_B) > 0, t = (tally[x.k] ||= { carrying: 0, other: 0 }); if (c) t.carrying++; else t.other++; return { k: x.k, x: body(x.body), y, c, live }; });
};
const sameB = P => {
  for (const p of P.filter(q => q.c)) {
    const oy = count(p.y, OLD_B), ox = count(p.x, OLD_B), nx = count(p.x, NEW_B);
    if (ox) return [false, { kind: p.k, why: 'this build still sends the old clause', ox }];
    if (nx !== oy) return [false, { kind: p.k, why: 'the new clause not once where the old one was', new: nx, old: oy }];
    const x = p.x.split(NEW_B).join(OLD_B); if (!eq13(x, p.y, p.live)) return [false, { kind: p.k, ...at(x, p.y) }];
  }
  return [P.some(q => q.c), P.filter(q => q.c).map(q => q.k).join(', ')];
};
const sameC = P => { for (const p of P.filter(q => !q.c)) if (!eq13(p.x, p.y, p.live)) return [false, { kind: p.k, ...at(p.x, p.y) }]; return [true, P.filter(q => !q.c).map(q => q.k).join(', ') || '(none)']; };
const tallyTxt = t => Object.entries(t).map(([k, v]) => `${k} ${v.carrying + v.other} (${v.carrying} with READING_SYSTEM)`).join(' · ');

(async () => {
  if (!BASE_SRC) { noHistory(check, BASE_REF, 'the requests against 1.70.10'); done(); return; }

  // ================= a. READING_SYSTEM: the stretch removed once, nothing else
  {
    const a = load0(['READING_SYSTEM'], {}, { src: SRC }).READING_SYSTEM, b = TO1840(load0(['READING_SYSTEM'], {}, { src: BASE_SRC }).READING_SYSTEM);
    T('(guard) a. 1.70.10\'s READING_SYSTEM has the old clause once', () => [typeof b === 'string' && count(b, OLD_B) === 1, (b || '').length]);
    T('a. READING_SYSTEM: the new clause once, the old one nowhere; the stretch put back at that one place gives 1.70.10\'s byte for byte', () => [typeof a === 'string' && count(a, NEW_B) === 1 && count(a, OLD_B) === 0 && a.split(NEW_B).join(OLD_B) === b && a.length === b.length - STRETCH.length, at(a || '', b || '')]);
    T(`a. "${PHRASE}" is nowhere in READING_SYSTEM`, () => [typeof a === 'string' && count(a, PHRASE) === 0, count(a, PHRASE)]);
  }

  // ================= b. / c. every request against 1.70.10's
  const tallies = {}, readings = {};
  const cmp = async (sport, nm, mk) => {
    let X = null, Y = null;
    try { X = await mk(SRC); Y = await mk(BASE_SRC); } catch (e) { check(`${nm}: the requests could be made`, false, String(e && e.stack || e).split('\n').slice(0, 3).join(' | ')); return; }
    if (!readings[sport]) { const r = X.sink.find(x => x.k === 'reading'); if (r) readings[sport] = body(r.body); }
    const P = pair(X.sink, Y.sink, (tallies[sport] ||= {}));
    if (!P) { check(`${nm}: the same requests in the same order as 1.70.10`, false, [X.sink.map(x => x.k), Y.sink.map(x => x.k)]); return; }
    T(`b. ${nm}: each request carrying READING_SYSTEM byte for byte 1.70.10's once the stretch is put back at its one place`, () => sameB(P));
    T(`c. ${nm}: each request not carrying it byte for byte 1.70.10's`, () => sameC(P));
  };
  const SPORTS = ['ncaam', 'nba', 'wnba', 'ncaaw', 'soccer', 'nhl', 'ncaaf', 'nfl'];
  for (const sport of SPORTS) {
    for (const live of [false, true]) for (const deep of [false, true]) {
      const o = { live, deep, review: !live && !deep };
      await cmp(sport, `${sport} ${live ? 'in play' : 'pre-game'} ${deep ? 'deep' : 'standard'}${o.review ? ' + review' : ''}`, src => requests(src, sport, o));
    }
    for (const o of [{ review: true }, { seed: 3 }]) await cmp(sport, `${sport} ${o.seed ? `learner seeded by ${o.seed} graded readings, then an in-game update` : 'in-game update (readingSteps) after a pre-game reading, and its review'}`, src => stepsRun(src, sport, o));
  }
  let tot = 0, car = 0;
  for (const [sp, t] of Object.entries(tallies)) { console.log(`  compared, ${sp}: ${tallyTxt(t)}`); for (const v of Object.values(t)) { tot += v.carrying + v.other; car += v.carrying; } }
  console.log(`  compared in all: ${tot} requests, ${car} carrying READING_SYSTEM, ${tot - car} not`);
  T('(guard) b/c. every league sent requests with READING_SYSTEM and without it (the comparison compared both kinds)', () => [SPORTS.every(sp => tallies[sp] && Object.values(tallies[sp]).some(v => v.carrying > 0) && Object.values(tallies[sp]).some(v => v.other > 0)), tallies]);

  // ================= d. each league's own statement
  T('d. men\'s college: a reading request holds "already hold the league\'s home edge" once (HOME & ROAD SCORING\'s heading)', () => [!!readings.ncaam && count(readings.ncaam, PHRASE) === 1 && count(readings.ncaam, NOT_HELD) === 0 && count(readings.ncaam, '# HOME & ROAD SCORING (basketball') === 1, readings.ncaam && count(readings.ncaam, PHRASE)]);
  for (const sp of ['nba', 'wnba', 'ncaaw']) T(`d. ${sp}: a reading request holds "${PHRASE}" nowhere and "${NOT_HELD}" once`, () => [!!readings[sp] && count(readings[sp], PHRASE) === 0 && count(readings[sp], NOT_HELD) === 1, readings[sp] && [count(readings[sp], PHRASE), count(readings[sp], NOT_HELD)]]);
  done();
})();
