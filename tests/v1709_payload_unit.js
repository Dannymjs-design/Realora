// 1.70.9 — basketball's HOME & ROAD SCORING says the truth about the model's home edge, league by league. Its heading used to tell
// Claude, for every basketball league, "the SCORING MODEL's totals already hold the league's home edge"; that holds only where the
// model's points carry its margin — HOOPS_PRE[sport].pts (men's college since 1.70.8). The user: keep it for men's college, correct it
// for the NBA and women's college (the WNBA with the NBA). Every request a stand-in Claude is sent — the reading, the check (a deep
// reading), the picks and the review, before the start and in play, standard and deep, run()'s in-game path (readingSteps) and a seeded
// learner — by this build and by 1.70.8 on main (2f93fb5), for made-up games in Real's shapes whose sides list enough finals at home and
// away for the section to be written:
//   a. the heading by league, through the real briefing path: men's college the old clause, the NBA, the WNBA and women's college the
//      new one, none both, the rest of the heading the same in all four;
//   b. the switch is HOOPS_PRE[sport].pts — the script loaded with `pts` moved (off men's college, onto the NBA): the clause follows;
//   c. men's college, soccer, college football, the NFL and the NHL: every request byte for byte 1.70.8's (the whole JSON body);
//   d. the NBA, the WNBA, women's college: every request that carries the briefing differs from 1.70.8's by exactly the clause (the new
//      one once where the old one was — put the old one back and the body is 1.70.8's byte for byte); every other request byte for byte;
//   e. READING_SYSTEM byte for byte 1.70.8's (its basketball bullet "which already hold the league's home edge" is left: one system prompt
//      for every sport).
// The machinery is tests/v1708_payload_unit.js's (copied, with the finals on Real's team pages added to the fixture, the WNBA and the
// NHL). The clock is held still while the requests are made (both builds at the same moment).
//   node tests/v1709_payload_unit.js   (RP_FILE=<another copy> compares that copy with 1.70.8)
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
const BASE_REF = '2f93fb5', BASE_SRC = gitShow(BASE_REF); // (1.70.8 on main)
const T = (what, f) => { let r; try { r = f(); } catch (e) { return check(what, false, `threw: ${e && e.stack ? e.stack.split('\n').slice(0, 3).join(' | ') : e}`); } check(what, !!r[0], r[1]); };

/* the two clauses, as the heading writes them */
const OLD = "the SCORING MODEL's totals already hold the league's home edge: a side's own home / road gap well beyond it, over 8+ games each way, is worth a nudge toward tonight's side of it";
const NEW = "the SCORING MODEL's team totals do not hold the league's home edge in this league, so that edge is still to be counted: beyond it, a side's own home / road gap, over 8+ games each way, is worth a nudge toward tonight's side of it";
const HEAD = '\n# HOME & ROAD SCORING (basketball';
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
/* (1.70.11 — tests/v17011_payload_unit.js holds that change) READING_SYSTEM's basketball bullet no longer says SCORING MODEL's team totals
 * "already hold the league's home edge" (one system prompt for every sport). Put back here, the one place, before anything is compared — so
 * this test keeps meaning what it meant (1.70.9 against 1.70.8: here and in e.). */
const V17011 = t => String(t).split("HOME & ROAD SCORING (a nudge on SCORING MODEL's team totals — never their start)").join("HOME & ROAD SCORING (a nudge on SCORING MODEL's team totals, which already hold the league's home edge — never their start)");
const body = b => V1790(V17011(JSON.stringify(b)));
/* (1.70.12 (p)) basketball's PERIOD SHARES (the reading), PERIOD SPREADS (the picks step) and the section's name in a review's list of the readings,
 * as they sit in a request's JSON body — taken out of this build's requests before they are compared (tests/v17012p_payload_unit.js holds them) */
const V17012 = x => x.replace(/\\n\\n# PERIOD SHARES \(basketball[\s\S]*?(?=\\n\\n# |\\n# |"|$)/g, '').replace(/\\n\\n# PERIOD SPREADS \(basketball[\s\S]*?(?=\\n\\n|")/g, '').split(' · PERIOD SHARES').join('');
const at = (x, y) => { let i = 0; while (i < x.length && x[i] === y[i]) i++; return { here: x.slice(Math.max(0, i - 80), i + 160), there: y.slice(Math.max(0, i - 80), i + 160) }; };
/* every request byte for byte; `back`: put the old clause back where the new one is first (d.) — each request's tally into `tally` */
const same = (X, Y, back, tally) => {
  if (tally) for (const y of Y) { const t = (tally[y.k] ||= { carrying: 0, other: 0 }); if (count(body(y.body), OLD)) t.carrying++; else t.other++; } // (what was compared, counted from 1.70.8's requests)
  if (X.length !== Y.length || X.some((x, i) => x.k !== Y[i].k)) return [false, { kinds: [X.map(x => x.k), Y.map(x => x.k)] }];
  const gate = liveGate();
  for (let i = 0; i < X.length; i++) {
    let x = V17012(body(X[i].body)); const y = body(Y[i].body), live = gate(X[i].k, y), nx = count(x, NEW), ox = count(x, OLD), oy = count(y, OLD); // (1.70.12 (p): PERIOD SHARES / PERIOD SPREADS taken out first — tests/v17012p_payload_unit.js holds them)
    if (back) {
      if (ox !== 0) return [false, { kind: X[i].k, why: 'this build still sends the old clause', ox }];
      if (nx !== oy) return [false, { kind: X[i].k, why: 'the new clause not once where the old one was', new: nx, old: oy }];
      x = x.split(NEW).join(OLD);
    } else if (nx) return [false, { kind: X[i].k, why: 'the new clause in a league whose model points carry the margin', nx }];
    if (!eq13(x, y, live)) return [false, { kind: X[i].k, ...at(x, y) }];
  }
  return [true, X.map(x => x.k).join(', ')];
};
const tallyTxt = t => Object.entries(t).map(([k, v]) => `${k} ${v.carrying + v.other} (${v.carrying} with the section)`).join(' · ');
const headOf = br => { const i = br.indexOf(HEAD); return i < 0 ? '' : br.slice(i, br.indexOf('\n', i + 1)); };

(async () => {
  if (!BASE_SRC) { noHistory(check, BASE_REF, 'the requests against 1.70.8'); done(); return; }
  const HOOPS4 = ['ncaam', 'nba', 'wnba', 'ncaaw'];

  // ================= a. the heading by league, through the real briefing path
  const heads = {};
  for (const sp of HOOPS4) for (const live of [false, true]) {
    const sink = [], S = mkS(sp, sink, SRC, { settings: { ...settings } });
    const br = S.brief(mkD(sp, live ? { live: true, game: LIVE_G[sp] } : {})), h = headOf(br), nm = `${sp} ${live ? 'in play' : 'pre-game'}`;
    if (!live) heads[sp] = h;
    T(`(guard) a. ${nm}: the briefing has HOME & ROAD SCORING`, () => [!!h, br.length]);
    const want = sp === 'ncaam' ? OLD : NEW, not = sp === 'ncaam' ? NEW : OLD;
    T(`a. ${nm}: the heading carries ${sp === 'ncaam' ? 'the old clause ("already hold the league\'s home edge")' : 'the new clause ("do not hold the league\'s home edge in this league")'} once, and not the other`, () => [count(h, want) === 1 && count(h, not) === 0 && count(br, not) === 0, h]);
  }
  T('a. the rest of the heading is the same in all four leagues', () => { const r = HOOPS4.map(sp => heads[sp].split(OLD).join('§').split(NEW).join('§')); return [r[0] && r.every(x => x === r[0]) && r[0].includes('§'), r]; });

  // ================= b. the switch is HOOPS_PRE[sport].pts
  {
    const LINE = 'const HOOPS_PRE = { ncaam: { bM: 1.25, pts: 1 }, nba: { bM: 1, home: 1.5 } };';
    T('(guard) b. HOOPS_PRE is written as 1.70.8 wrote it', () => [SRC.includes(LINE), LINE]);
    const MOVED = SRC.replace(LINE, 'const HOOPS_PRE = { ncaam: { bM: 1.25 }, nba: { bM: 1, home: 1.5, pts: 1 }, ncaaw: { pts: 1 } };');
    for (const [sp, want] of [['ncaam', NEW], ['nba', OLD], ['ncaaw', OLD], ['wnba', NEW]]) {
      const S = mkS(sp, [], MOVED, { settings: { ...settings } }), h = headOf(S.brief(mkD(sp)));
      T(`b. pts moved (off men's college, onto the NBA and women's college): ${sp} carries the ${want === OLD ? 'old' : 'new'} clause`, () => [count(h, want) === 1 && count(h, want === OLD ? NEW : OLD) === 0, h]);
    }
  }

  // ================= c. / d. every request against 1.70.8's
  const tallies = {};
  const cmp = async (sport, nm, mk) => {
    let X = null, Y = null;
    try { X = await mk(SRC); Y = await mk(BASE_SRC); } catch (e) { check(`${nm}: the requests could be made`, false, String(e && e.stack || e).split('\n').slice(0, 3).join(' | ')); return; }
    const back = HOOPS4.includes(sport) && sport !== 'ncaam', t = (tallies[sport] ||= {});
    T(`${back ? 'd' : 'c'}. ${nm}: ${X.sink.length} requests — ${back ? 'byte for byte 1.70.8\'s once the old clause is put back where the new one is (once per request that carries the section); the others byte for byte' : 'every one byte for byte 1.70.8\'s (the whole JSON body)'}`, () => same(X.sink, Y.sink, back, t));
    if (HOOPS4.includes(sport)) T(`(guard) ${nm}: the section reached Claude (a request with it on 1.70.8)`, () => [Y.sink.some(x => count(body(x.body), OLD) > 0), Y.sink.map(x => x.k)]);
  };
  for (const sport of ['ncaam', 'nba', 'wnba', 'ncaaw', 'soccer', 'nhl', 'ncaaf', 'nfl']) {
    for (const live of [false, true]) for (const deep of [false, true]) {
      const o = { live, deep, review: !live && !deep };
      await cmp(sport, `${sport} ${live ? 'in play' : 'pre-game'} ${deep ? 'deep' : 'standard'}${o.review ? ' + review' : ''}`, src => requests(src, sport, o));
    }
    for (const o of [{ review: true }, { seed: 3 }]) await cmp(sport, `${sport} ${o.seed ? `learner seeded by ${o.seed} graded readings, then an in-game update` : 'in-game update (readingSteps) after a pre-game reading, and its review'}`, src => stepsRun(src, sport, o));
  }
  for (const [sp, t] of Object.entries(tallies)) console.log(`  compared, ${sp}: ${tallyTxt(t)}`);
  T('(guard) d. the NBA, the WNBA and women\'s college each sent picks steps and requests with the section (the comparison compared both kinds)', () => [['nba', 'wnba', 'ncaaw'].every(sp => tallies[sp] && tallies[sp].picks?.other > 0 && Object.values(tallies[sp]).some(v => v.carrying > 0)), tallies]);

  // ================= e. READING_SYSTEM byte for byte
  {
    const a = V17011(load0(['READING_SYSTEM'], {}, { src: SRC }).READING_SYSTEM), b = TO1840(load0(['READING_SYSTEM'], {}, { src: BASE_SRC }).READING_SYSTEM);
    T('e. READING_SYSTEM byte for byte 1.70.8\'s (its "which already hold the league\'s home edge" left, one prompt for every sport)', () => [typeof a === 'string' && a.length > 1000 && a === b && a.includes('which already hold the league\'s home edge'), at(a || '', b || '')]);
  }
  done();
})();
