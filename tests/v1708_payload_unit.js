// 1.70.8 — nothing new is sent to Claude. Every request a stand-in Claude is sent — the reading, the check (a deep reading), the picks and
// the review — by this build and by 1.70.5 on main (9a55bde), for made-up games in Real's shapes: the NBA, men's college, women's college,
// soccer, college football and the NFL, before the start and in play, standard and deep (a deep reading's parts don't add up, so its check
// step is sent). The system prompts, the schemas and every other
// field byte for byte; the user content with every number masked (\d+(?:\.\d+)? → #) the same — a number inside an existing field may move
// (the models Claude already reads got better: soccer's split pull, men's college's points, the NBA's home edge).
// EXCEPT exactly these, each asserted positively:
//   W1 — women's college: "topped up with last season" is gone where no last-season game is in a side's numbers (on 1.70.5 for a side with
//        1–2 games and none of last season; here not) — and stays where last season's games ARE in the numbers (men's college);
//   W2 — a side Real lists no game of but whose season feed counts 3+ games: the model restored, so every place a basketball model shows in
//        Claude's requests shows (the user's approved women's fix) — SCORING MODEL, the picks step's blend sentence, the deep check step's
//        "(your reading blended with the script's own scoring model — see SCORING MODEL)" and the review's claude_points / model_points —,
//        each, numbers masked, 1.70.5's own words for a SHORT_LIST game; none on 1.70.5 for that game.
// College football and the NFL: byte for byte WITHOUT masking for the readings above (their models are quiet — no section). College
// football's drives move the tracker's prices, and those DO reach a request: an in-game update's earlier picks ("— 64% pre-game → ~N% now",
// the picks step's # PICKS FROM EARLIER READINGS) carry them as numbers — so the in-game path is compared masked.
// The paths run: askClaude for every sport × pre-game / in play × standard / deep, a review of each standard pre-game reading; run()'s
// in-game path (readingSteps) after a pre-game reading with shown picks — its held lines, # KEEP THE EARLIER LINES, a drift update's moved
// lines — and that in-play reading's review, for college football, men's and women's college, the NBA and soccer; a learner seeded by 4
// graded readings (learnBlock's YOUR TRACK RECORD with its mix, score-projection and score-by-part lines — the mix line none for college
// football's quiet model) for the NBA, men's and women's college, soccer and college football. Not driven here: run() itself (its gathering
// from Real, its slots and its draw — readingSteps is what it calls with what it gathered), the halftime second look, and the games list's
// background readings (bgReadOne → readingSteps, the same requests).
// The games list's caching (fixMem): a game gathered twice in one tab (collect() as a list game gathers, `bg`) — the second briefing byte
// for byte the first, its past boxes, last-season schedules and splits from fixMem (no read of them the second time).
// The clock is held still while the requests are made (both builds at the same moment), so a time in them is the same time.
//   node tests/v1708_payload_unit.js   (RP_FILE=<another copy> compares that copy with 1.70.5)
'use strict';
process.env.TZ = 'UTC';
const fs = require('fs'), path = require('path');
const { load: load0, check, done } = require('./_script');
const { gitShow, noHistory } = require('./_git');
const { M56 } = require('./_models'); // (1.80.0: the newest models — an older build's request with the new model's name, the level it had said, and the review's room; nothing else)
const { V1790S, V1790U } = require('./_v1790'); // (1.79.0: the owner's four approved wording items put back — the review's system prompt, SCORING MODEL's two sentences, HOME & ROAD SCORING's no-model heading; tests/v1790_payload_unit.js asserts each)
const FILE = process.env.RP_FILE || undefined;
const SRC = require('./_v1790').V18435(fs.readFileSync(FILE || path.join(__dirname, '..', 'real-predictor.user.js'), 'utf8')); // (1.84.35, the owner's "Fix them": its three put back in the script — tests/_v1790.js; tests/v221_told_now_unit.js holds them)
const BASE_REF = '9a55bde', BASE_SRC = gitShow(BASE_REF); // (1.70.5 on main)
const T = (what, f) => { let r; try { r = f(); } catch (e) { return check(what, false, `threw: ${e && e.stack ? e.stack.split('\n').slice(0, 3).join(' | ') : e}`); } check(what, !!r[0], r[1]); };

// ---------- the clock held still
const RealDate = Date, T0 = RealDate.parse('2026-12-02T20:00:00Z');
let VT = null; // (a gathering's own clock: its reads' spacing waits move it on, as tests/v128_deep_unit.js's does — reset before each briefing)
class StillDate extends RealDate { constructor(...a) { if (a.length) super(...a); else super(VT ?? T0); } static now() { return VT ?? T0; } }
global.Date = StillDate;

// ---------- fixtures
const A = 11, H = 22, NOW = new RealDate('2026-12-02T23:30:00Z');
const TM = { [A]: { id: A, key: 'AWY', name: 'Aways', conference: 'MAC' }, [H]: { id: H, key: 'HOM', name: 'Homes', conference: 'MAC' } };
let gid = 5000;
const rows = (sport, n, season, gen, oc) => Array.from({ length: n }, (_, i) => { const [us, them] = gen(i); return { g: gid++, s: season, sc: `${Math.max(us, them)}-${Math.min(us, them)}`, o: us > them ? 'W' : us < them ? 'L' : sport === 'soccer' ? 'D' : 'T', opp: 900 + i, v: i % 2 ? '@' : 'vs', d: 'Nov 1', ...(sport === 'nfl' || sport === 'ncaaf' ? { oc: oc || (i % 3 ? 'MAC' : 'SEC') } : {}) }; });
const GEN = { nba: [i => [112 + (i % 5) * 3, 108 + (i % 3) * 4], i => [110 + (i % 4) * 2, 111 + (i % 3) * 3]], ncaam: [i => [75 + (i % 5) * 3, 68 + (i % 3) * 4], i => [70 + (i % 4) * 2, 72 + (i % 3) * 3]],
  ncaaw: [i => [68 + (i % 5) * 3, 61 + (i % 3) * 4], i => [63 + (i % 4) * 2, 66 + (i % 3) * 3]], soccer: [i => [1 + (i % 3 === 0), i % 2], i => [i % 2, 1 + (i % 4 === 0)]],
  nfl: [i => [24 + (i % 3) * 3, 20 + (i % 2) * 4], i => [17 + (i % 4) * 3, 23 + (i % 3) * 2]], ncaaf: [i => [31 + (i % 3) * 3, 20 + (i % 2) * 4], i => [21 + (i % 4) * 3, 27 + (i % 3) * 2]] };
const SEASON = sp => (sp === 'nba' || sp === 'ncaam' || sp === 'ncaaw' ? 2027 : 2026);
/** a gathering: o.n = [last season's games, this season's] a side (each side its own with o.nA / o.nH); o.feeds — each side's season feed */
const mkD = (sport, o = {}) => {
  const s = SEASON(sport), n0 = o.n || (sport === 'nfl' || sport === 'ncaaf' ? [17, 10] : [30, 15]), nA = o.nA || n0, nH = o.nH || n0;
  const sched = { [A]: [...rows(sport, nA[0], s - 1, GEN[sport][0]), ...rows(sport, nA[1], s, GEN[sport][0])], [H]: [...rows(sport, nH[0], s - 1, GEN[sport][1]), ...rows(sport, nH[1], s, GEN[sport][1])] };
  const game = { id: 1, sport, season: s, seasonType: 'regularseason', status: o.live ? 'inprogress' : 'scheduled', dateTime: NOW.toISOString(), awayTeamId: A, homeTeamId: H, awayTeam: TM[A], homeTeam: TM[H], ...(o.game || {}) };
  return { game, live: !!o.live, stats: null, teamIds: [A, H], deep: {}, key: [], feeds: [], players: { players: [] }, extra: { pastTalk: {}, tags: {}, pbp: {} },
    teamData: [{ team: TM[A] }, { games: [] }, TM[A], { team: TM[H] }, { games: [] }, TM[H]], teamFeeds: o.feeds || [{ games: [] }, { games: [] }], flow: { sched, perTeam: {}, sums: {} }, posts: { posts: [] }, postComments: [], polls: [] };
};
const feed = (G, ppg, oppg, season) => ({ games: [], statsInfo: { games: G, season, stats: [{ label: 'ppg', value: ppg }, { label: 'oppg', value: oppg }] } });
const LIVE_G = {
  nba: { period: 3, periodName: '3rd', timeRemainingMinutes: 6, timeRemainingSeconds: 0, awayTeamScore: 70, homeTeamScore: 66 },
  ncaam: { period: 2, periodName: '2nd', timeRemainingMinutes: 12, timeRemainingSeconds: 0, awayTeamScore: 40, homeTeamScore: 45 },
  ncaaw: { period: 3, periodName: '3rd', timeRemainingMinutes: 4, timeRemainingSeconds: 0, awayTeamScore: 41, homeTeamScore: 38 },
  soccer: { period: 2, periodName: '2nd Half', clock: { minutes: 60 }, timeRemainingMinutes: 30, timeRemainingSeconds: 0, awayTeamScore: 1, homeTeamScore: 0 },
  nfl: { period: 3, periodName: '3rd', timeRemainingMinutes: 8, timeRemainingSeconds: 0, awayTeamScore: 17, homeTeamScore: 14 },
  ncaaf: { period: 3, periodName: '3rd', timeRemainingMinutes: 8, timeRemainingSeconds: 0, awayTeamScore: 17, homeTeamScore: 14 } };
const GOALS = sp => sp === 'soccer';
const HOOP = sp => sp === 'nba' || sp === 'ncaam' || sp === 'ncaaw';
/** Claude's reading — the same answer to both builds */
/* (bad: a deep reading's parts that don't add up — so its check step is sent) */ const READING = (sp, bad) => { const g = GOALS(sp), pa = g ? 1.2 : HOOP(sp) ? (sp === 'nba' ? 110 : 70) : 20, ph = g ? 1.5 : HOOP(sp) ? (sp === 'nba' ? 114 : 76) : 27, parts = sp === 'soccer' || sp === 'ncaam' ? ['H1', 'H2'] : ['Q1', 'Q2', 'Q3', 'Q4'];
  return { summary: 's', winner: { team: 'Homes', win_probability: 64, projected_score: `AWY ${Math.round(pa)} - HOM ${Math.round(ph)}` }, projected_points: { away: pa, home: ph },
    team_picks: [], player_props: [], player_projections: [], key_factors: ['k'], risks: ['r'], poll_picks: [],
    period_points: parts.map((x, i) => ({ period: x, away: +((pa / parts.length) * (bad && i === 0 ? 1.4 : 1)).toFixed(2), home: +(ph / parts.length).toFixed(2) })), team_stats: [],
    market_reads: [{ ref: 'M1', market: g ? 'Both teams to score' : 'Overtime', team: 'game', probability: 40, basis: 'b' }] }; };
const PICKS = { team_picks: [{ market: 'Total', pick: 'Over 5.5', confidence: 66, team: 'game', counts: 'score', reason: 'r', against: 'a', risk: 'x', risk_clear: 70 }], player_props: [] };
/** an earlier reading's one pick the score has already lost (an Under under the score now): nothing to keep, so a drift update sends its
 *  `moved` lines in # RECHECK's place */
const LOST_OF = sp => ({ team_picks: [{ market: 'Total Points', pick: `Under ${sp === 'soccer' ? 0.5 : 20.5}`, confidence: 90, team: 'game', counts: 'score', reason: 'r', against: 'a', risk: 'x', risk_clear: 70 }], player_props: [] });
/** an earlier reading's picks, as its sport writes them (for run()'s in-game path: held / moved / keep) */
const TOT_L = { nba: 225.5, ncaam: 145.5, ncaaw: 130.5, soccer: 2.5, ncaaf: 48.5, nfl: 44.5 };
const PICKS_OF = sp => ({ team_picks: [{ market: 'Moneyline', pick: 'HOM', confidence: 64, team: 'HOM', counts: 'score', reason: 'r', against: 'a', risk: 'x', risk_clear: 70 }, { market: 'Total Points', pick: `Over ${TOT_L[sp]}`, confidence: 70, team: 'game', counts: 'score', reason: 'r', against: 'a', risk: 'x', risk_clear: 70 }, { market: 'Spread', pick: GOALS(sp) ? 'HOM -0.5' : sp === 'ncaaf' ? 'HOM -7.5' /* (−3.5 before 1.79.0's fix round, B-3: with the overtime in a 3rd quarter's price the drives' chance and 1.70.5's round to the same 37% there) */ : 'HOM -3.5', confidence: 61, team: 'HOM', counts: 'score', reason: 'r', against: 'a', risk: 'x', risk_clear: 70 }], player_props: [] });
const REVIEW = { picks: [{ ref: 'T1', type: 'team', market: 'Total', pick: 'Over 5.5', confidence: 66, result: 'win', actual: 'x' }], projections: [], misses: [], reads: [], summary: 's', playbook: [] };
const kindOf = b => { const t = JSON.stringify(b); return t.includes('THE PREDICTION (JSON)') ? 'review' : t.includes('# THE READING (fixed)') ? 'picks' : t.includes('# YOUR READING (to check)') ? 'check' : 'reading'; };
const stand = (sink, sport, bad, pk) => body => { const k = kindOf(body); sink.push({ k, body: M56(body) }); return k === 'review' ? REVIEW : k === 'picks' ? pk || PICKS : READING(sport, bad && k === 'reading'); };
const NAMES = ['askClaude', 'brief', 'gradeOne', 'wrappedFetch', 'cur', 'readingSteps', 'learnBlock'];
const settings = { apiKey: 'sk-ant-test', minConf: 60, saver: false, learn: true, dailyBudget: 50, auto: true, model: 'claude-sonnet-5-5' };
const FIN = sport => ({ id: 1, sport, season: SEASON(sport), status: 'closed', isClosed: true, isPostProcessed: true, period: 4, periodName: 'Final', timeRemainingMinutes: 0, timeRemainingSeconds: 0, awayTeamScore: GOALS(sport) ? 1 : 17, homeTeamScore: GOALS(sport) ? 2 : 30, awayTeamId: A, homeTeamId: H, awayTeam: TM[A], homeTeam: TM[H], dateTime: NOW.toISOString(), gameEndDateTime: new RealDate(T0 - 3600e3).toISOString() });
/** the final's period rows, adding up to the final (so the review grades the reading's period_points — learnBlock's "Score by part") */
const FIN_ROWS = sport => { const n = sport === 'ncaam' || sport === 'soccer' ? 2 : 4, F = FIN(sport), sp = (t, i) => Math.floor(t / n) + (i === n - 1 ? t % n : 0);
  return Array.from({ length: n }, (_, i) => ({ label: ['1st', '2nd', '3rd', '4th'][i], awayTeamScore: sp(F.awayTeamScore, i), homeTeamScore: sp(F.homeTeamScore, i) })); };
const realStub = sport => async url => { const p = new URL(url).pathname; const body = /\/light$/.test(p) ? { game: FIN(sport) } : /\/stats$/.test(p) ? { playerBoxScores: [], gameBoxScore: { periods: FIN_ROWS(sport), teamBoxScores: [] } } : {}; return { status: 200, ok: true, headers: { get: () => null }, json: async () => body }; };
const hasName = (src, n) => new RegExp(`(?:function\\*?|const|let|var)\\s+${n}\\b`).test(src);
const mkS = (sport, sink, src, store, bad, pk) => load0(NAMES.filter(n => hasName(src, n)), store, { src, claude: stand(sink, sport, bad, pk), fetch: realStub(sport), win: { XMLHttpRequest: class { open() {} setRequestHeader() {} send() {} } }, setTimeout: (fn, ms) => (ms >= 8000 ? 0 : setTimeout(fn, Math.min(ms, 3))) });

/** Every request of one reading (and, pre-game standard, its review), in order: [{ k, body }] */
async function requests(src, sport, o) {
  const sink = [], store = { settings: { ...settings } }, S = mkS(sport, sink, src, store, !!o.deep);
  await S.wrappedFetch('https://web.realapp.com/livefeed/all/feed', { headers: { 'real-request-token': 'dummy' } });
  const d = mkD(sport, o.live ? { ...o.d, live: true, game: LIVE_G[sport] } : o.d || {}), br = S.brief(d);
  const res = await S.askClaude(br, 'LINES', 'LOGS', o.live ? 'AWY 1-0 HOM' : false, sport, () => {}, [], d.model || null, [], null, { ...(o.deep ? { deep: true } : {}), where: () => null, game: d.game, names: { a: ['AWY'], h: ['HOM'] } });
  if (o.review) {
    const g = d.game, rec = { at: T0 - 5 * 3600e3, ver: 'x', start: g.dateTime, kind: o.live ? 'live' : 'pre', sport, label: 'AWY @ HOM', names: { a: ['AWY', 'Aways'], h: ['HOM', 'Homes'] }, bar: 60, pred: res.pred, ...(o.live ? { live: { away: g.awayTeamScore, home: g.homeTeamScore, period: g.period }, frac: 0.4, fracRaw: 0.4 } : {}) };
    const k = `pred:${sport}:1`; store[k] = rec; await S.gradeOne(k, store[k]);
  }
  return { sink, br };
}
/** (1.70.8 review, F2) run()'s in-game path: readingSteps (the in-game reading run() makes) after an earlier pre-game reading with shown
 *  picks — its `held` lines ("— 64% pre-game → ~N% now (…)"), its # KEEP THE EARLIER LINES and, on a drift update, its `moved` lines — and
 *  that reading's own in-play review; the learner seeded by `seed` graded pre-game readings before it (learnBlock's YOUR TRACK RECORD). */
async function stepsRun(src, sport, o = {}) {
  const sink = [], store = { settings: { ...settings } }, S = mkS(sport, sink, src, store, false, o.lost ? LOST_OF(sport) : PICKS_OF(sport));
  await S.wrappedFetch('https://web.realapp.com/livefeed/all/feed', { headers: { 'real-request-token': 'dummy' } });
  const save = (i, d, res, live) => { const g = d.game, rec = { at: T0 - (6 - i) * 3600e3, ver: 'x', start: g.dateTime, kind: live ? 'live' : 'pre', sport, label: 'AWY @ HOM', names: { a: ['AWY', 'Aways'], h: ['HOM', 'Homes'] }, bar: 60, pred: res.pred, ...(live ? { live: { away: g.awayTeamScore, home: g.homeTeamScore, period: g.period }, frac: 0.4, fracRaw: 0.4 } : {}) }; store[`pred:${sport}:${100 + i}`] = rec; return rec; };
  const ask = async (d, live) => S.askClaude(S.brief(d), 'LINES', 'LOGS', live ? 'AWY 1-0 HOM' : false, sport, () => {}, [], d.model || null, [], null, { where: () => null, game: d.game, names: { a: ['AWY'], h: ['HOM'] } });
  for (let i = 0; i < (o.seed || 0); i++) { const d = mkD(sport), r = save(i, d, await ask(d, false), false); await S.gradeOne(`pred:${sport}:${100 + i}`, r); }
  const d0 = mkD(sport), pre = save(10, d0, await ask(d0, false), false); pre.tb = 85;
  sink.length = 0;
  const d = mkD(sport, { live: true, game: LIVE_G[sport] });
  const out = await S.readingSteps({ target: { id: 1, sport }, kind: 'live', game: d.game, data: d, predsThen: { pre }, opts: o.drift ? { reason: 'drift' } : {}, signal: new AbortController().signal, onStep: () => {}, myKey: `${sport}:1`, readAt: T0, atHalf: false, bg: true, label: 'AWY @ HOM' });
  const lb = S.learnBlock ? S.learnBlock(sport) : '';
  if (o.review && out) { const k = Object.keys(store).find(x => /^pred:/.test(x) && store[x] && store[x].kind === 'live' && store[x].at >= T0 - 60e3) || null; const live = k ? store[k] : null; if (live) { live.at = T0 - 5 * 3600e3; await S.gradeOne(k, live); } }
  return { sink, lb };
}
/* (1.70.9 — tests/v1709_payload_unit.js holds that change) HOME & ROAD SCORING's heading says, in the NBA, the WNBA and women's college,
 * that the model's team totals do NOT hold the league's home edge; 1.70.5 said they did, in every league. Mapped back to 1.70.5's words
 * here, the one place, before anything is compared — so this test keeps meaning what it meant (1.70.8 against 1.70.5). */
const V1709 = t => String(t).split("the SCORING MODEL's team totals do not hold the league's home edge in this league, so that edge is still to be counted: beyond it, a side's own home / road gap, over 8+ games each way, is worth a nudge toward tonight's side of it").join("the SCORING MODEL's totals already hold the league's home edge: a side's own home / road gap well beyond it, over 8+ games each way, is worth a nudge toward tonight's side of it");
/* (1.70.12 (p) — tests/v17012p_payload_unit.js holds that change) basketball's reading carries PERIOD SHARES, its picks step PERIOD SPREADS,
 * and a review's list of the readings names the section: taken out here, the one place, so this test keeps meaning what it meant. */
const V17012 = t => String(t).replace(/\n\n# PERIOD SHARES \(basketball[\s\S]*?(?=\n\n# |\n# |$)/g, '').replace(/\\n\\n# PERIOD SHARES \(basketball[\s\S]*?(?=\\n\\n# |\\n# |"|$)/g, '').replace(/\n\n# PERIOD SPREADS \(basketball[^\n]*/g, '').replace(/\\n\\n# PERIOD SPREADS \(basketball[\s\S]*?(?=\\n\\n|")/g, '').split(' · PERIOD SHARES').join('');
const mask = t => V1709(V1790U(t)).replace(/\d+(?:\.\d+)?/g, '#');
const userOf = b => { const m = b.messages && b.messages[0]; return V17012(V1709(V1790U(typeof m?.content === 'string' ? m.content : JSON.stringify(b.messages)))); };
/* (1.70.11 — tests/v17011_payload_unit.js holds that change) READING_SYSTEM's basketball bullet no longer says SCORING MODEL's team totals
 * "already hold the league's home edge" (one system prompt for every sport). Put back here, the one place, before anything is compared — so
 * this test keeps meaning what it meant (1.70.8 against 1.70.5). */
const V17011 = t => String(t).split("HOME & ROAD SCORING (a nudge on SCORING MODEL's team totals — never their start)").join("HOME & ROAD SCORING (a nudge on SCORING MODEL's team totals, which already hold the league's home edge — never their start)");
const restOf = b => V1790S(V17011(JSON.stringify({ ...b, messages: (b.messages || []).map((m, i) => (i === 0 ? { ...m, content: '<user>' } : m)) })));
/** where two texts first part, for a check's message */
const at = (x, y) => { let i = 0; while (i < x.length && x[i] === y[i]) i++; return { here: x.slice(Math.max(0, i - 80), i + 120), there: y.slice(Math.max(0, i - 80), i + 120) }; };
/** compare two runs' requests: kinds, every field but the user content byte for byte, the user content masked (or not) */
// (1.79.0: `gone` — { k, text, n } — a field 1.70.5 sent in that kind of request that may be missing here: taken out of 1.70.5's text at one
// place, and only where that alone makes the two the same; counted in gone.n, so the caller asserts it happened, and once)
const same = (X, Y, raw, fix = t => t, gone = null) => {
  if (X.length !== Y.length || X.some((x, i) => x.k !== Y[i].k)) return [false, { kinds: [X.map(x => x.k), Y.map(x => x.k)] }];
  for (let i = 0; i < X.length; i++) {
    if (restOf(X[i].body) !== restOf(Y[i].body)) return [false, { kind: X[i].k, field: 'system / schema / settings', ...at(restOf(X[i].body), restOf(Y[i].body)) }];
    const u = fix(userOf(X[i].body)), v = fix(userOf(Y[i].body)), a = raw ? u : mask(u), b = raw ? v : mask(v);
    if (a !== b && gone && gone.k === X[i].k) { const p = b.split(gone.text); if (p.some((_, j) => j && p.slice(0, j).join(gone.text) + p.slice(j).join(gone.text) === a)) { gone.n++; continue; } }
    if (a !== b) return [false, { kind: X[i].k, ...at(a, b) }];
  }
  return [true, X.map(x => x.k)];
};

(async () => {
  if (!BASE_SRC) { noHistory(check, BASE_REF, 'the requests against 1.70.5'); done(); return; }
  const SRC_NOW = SRC;
  // ================= every sport: the requests as 1.70.5's
  const runs = {};
  for (const sport of ['nba', 'ncaam', 'ncaaw', 'soccer', 'ncaaf', 'nfl']) {
    const raw = sport === 'ncaaf' || sport === 'nfl';
    for (const live of [false, true]) for (const deep of [false, true]) {
      const o = { live, deep, review: !live && !deep }, nm = `${sport} ${live ? 'in play' : 'pre-game'} ${deep ? 'deep' : 'standard'}`;
      let X = null, Y = null;
      try { X = await requests(live && /^(?:nfl|ncaaf)$/.test(sport) ? require('./_fbc').noFb(SRC_NOW) : SRC_NOW, sport, o); /* (football in play goes by its own clock now: tests/v1790_payload_unit.js lists the figures it moves) */ Y = await requests(BASE_SRC, sport, o); } catch (e) { check(`${nm}: the requests could be made`, false, String(e && e.stack || e).split('\n').slice(0, 3).join(' | ')); continue; }
      runs[nm] = [X, Y];
      T(`${nm}: ${X.sink.length} requests (${X.sink.map(x => x.k).join(', ')}) — ${raw ? 'byte for byte, numbers too' : 'system, schema and settings byte for byte, the words with numbers masked'} as 1.70.5's`, () => same(X.sink, Y.sink, raw));
      if (sport !== 'nfl' && sport !== 'ncaaf') T(`${nm} (guard): the briefing has its model section${sport === 'soccer' ? ' (SCORING MODEL, goals)' : ' (SCORING MODEL)'} on both`, () => [X.br.includes('# SCORING MODEL') && Y.br.includes('# SCORING MODEL'), [X.br.includes('# SCORING MODEL'), Y.br.includes('# SCORING MODEL')]]);
    }
  }
  // the models Claude already reads moved their numbers (so the masked comparison above is not comparing two equal things)
  const sm = t => { const i = t.indexOf('# SCORING MODEL'); return i < 0 ? '' : t.slice(i, t.indexOf('\n#', i + 5) > 0 ? t.indexOf('\n#', i + 5) : undefined); };
  for (const nm of ['ncaam pre-game standard', 'soccer pre-game standard', 'nba pre-game standard']) {
    const r = runs[nm]; if (!r) continue;
    T(`${nm}: SCORING MODEL's figures differ from 1.70.5's (${nm.startsWith('ncaam') ? 'the points carry the margin' : nm.startsWith('soccer') ? 'the sides\' split pull' : 'the home edge 1.5: the overtime points, the one-sided-game chance'}) — same words`, () => [sm(r[0].br) !== sm(r[1].br) && mask(sm(r[0].br)) === mask(sm(r[1].br)), { now: sm(r[0].br).slice(0, 160), was: sm(r[1].br).slice(0, 160) }]);
  }

  // ================= W1 — women's college: "topped up with last season" only where last season is in the numbers
  {
    const TU = ', topped up with last season';
    const o = { d: { nA: [0, 2], nH: [0, 15] } }; // the away side: 2 games this season, none of last (Real serves none before 2027)
    const X = await requests(SRC_NOW, 'ncaaw', o), Y = await requests(BASE_SRC, 'ncaaw', o);
    T('W1 women\'s college, a side with 2 games and no last season: 1.70.5 said "topped up with last season", this build doesn\'t', () => [Y.br.includes(TU) && !X.br.includes(TU), { now: X.br.includes(TU), was: Y.br.includes(TU) }]);
    T('W1 …and that is the only difference: every request as 1.70.5\'s once those words are taken out of 1.70.5\'s', () => same(X.sink, Y.sink, false, t => t.split(TU).join('')));
    const om = { d: { nA: [30, 2], nH: [30, 15] } }; // men's college: 2 games this season and last season's in the numbers
    const Xm = await requests(SRC_NOW, 'ncaam', om), Ym = await requests(BASE_SRC, 'ncaam', om);
    T('(guard) W1 men\'s college, a side with 2 games and last season\'s in its numbers: "topped up with last season" on both', () => [Xm.br.includes(TU) && Ym.br.includes(TU), { now: Xm.br.includes(TU), was: Ym.br.includes(TU) }]);
  }

  // ================= W2 — a side Real lists none of, with a season feed: SCORING MODEL here, in 1.70.5's own words
  {
    const S0 = SEASON('ncaaw');
    const o0 = { d: { nA: [0, 0], nH: [0, 15], feeds: [feed(6, 61.5, 72, S0), feed(15, 70.2, 64.1, S0)] } };
    const X = await requests(SRC_NOW, 'ncaaw', o0), Y = await requests(BASE_SRC, 'ncaaw', o0);
    T('W2 women\'s college, the away side listed none, its season feed 6 games: SCORING MODEL here, none on 1.70.5', () => [X.br.includes('# SCORING MODEL') && !Y.br.includes('# SCORING MODEL'), { now: X.br.includes('# SCORING MODEL'), was: Y.br.includes('# SCORING MODEL') }]);
    // with the model there, the picks step also gets the blend's sentence ("projected_points blend the reading (…) with the script's own
    // scoring model (…)") — 1.70.5's own words for every basketball game with a model, the SHORT_LIST game's below included
    const BLEND = /\n\nprojected_points blend the reading [^\n]*/, cut = t => { const s = sm(t); return (s ? t.replace(`\n${s}`, '') : t).replace(BLEND, ''); }; // (the section as brief() puts it: a line of its own)
    T('W2 …and that is the only difference: every request as 1.70.5\'s with the section — and the picks step\'s blend sentence it brings — taken out', () => same(X.sink, Y.sink, false, cut));
    // 1.70.5's SCORING MODEL of a SHORT_LIST game (one game listed of 9 — the season's numbers): the same words line by line
    const o1 = { d: { nA: [0, 1], nH: [0, 15], feeds: [feed(9, 61.5, 72, S0), feed(15, 70.2, 64.1, S0)] } };
    const Y1 = await requests(BASE_SRC, 'ncaaw', o1);
    const lines = t => mask(sm(t)).split('\n').map(l => l.trim()).filter(Boolean), have = new Set(lines(Y1.br)), miss = lines(X.br).filter(l => !have.has(l));
    T('W2 …in words 1.70.5 already sends: each line of it, numbers masked, is a line of 1.70.5\'s SCORING MODEL for a SHORT_LIST game', () => [lines(Y1.br).length > 2 && miss.length === 0, { miss: miss.map(l => l.slice(0, 200)) }]);
    const bl = t => (mask(t).match(BLEND) || [''])[0], pk = R => userOf((R.sink.find(x => x.k === 'picks') || {}).body || {});
    T('W2 …and the blend sentence, numbers masked, is 1.70.5\'s own for that SHORT_LIST game', () => [!!bl(pk(X)) && bl(pk(X)) === bl(pk(Y1)) && !bl(pk(Y)), { now: bl(pk(X)).slice(0, 200), was: bl(pk(Y1)).slice(0, 200) }]);
  }

  // ================= W2, deep and reviewed (1.70.8 review, F1 — accepted as part of the approved women's fix): with the model restored, every
  // place a basketball model shows in Claude's requests shows — the deep check step's "(your reading blended with the script's own scoring
  // model — see SCORING MODEL)" and the review's claude_points / model_points — each, numbers masked, 1.70.5's own for a SHORT_LIST game
  {
    const S0 = SEASON('ncaaw'), o0 = { nA: [0, 0], nH: [0, 15], feeds: [feed(6, 61.5, 72, S0), feed(15, 70.2, 64.1, S0)] }, o1 = { nA: [0, 1], nH: [0, 15], feeds: [feed(9, 61.5, 72, S0), feed(15, 70.2, 64.1, S0)] };
    const BLEND = /\n\nprojected_points blend the reading [^\n]*/, CK = / \(your reading blended with the script's own scoring model — see SCORING MODEL\)/, RV = /,"claude_points":\{[^}]*\},"model_points":\{[^}]*\}/;
    const cut = t => { const s0 = sm(t); return (s0 ? t.replace(`\n${s0}`, '') : t).replace(BLEND, '').replace(CK, '').replace(RV, ''); };
    const one = (R, k, re) => (mask(userOf((R.sink.find(x => x.k === k) || {}).body || {})).match(re) || [''])[0];
    for (const [nm, oo] of [['deep', { deep: true }], ['standard + review', { review: true }]]) {
      const X = await requests(SRC_NOW, 'ncaaw', { ...oo, d: o0 }), Y = await requests(BASE_SRC, 'ncaaw', { ...oo, d: o0 }), Y1 = await requests(BASE_SRC, 'ncaaw', { ...oo, d: o1 });
      T(`W2 ${nm}: every request as 1.70.5's once the section, the blend sentence, the check step's clause and the review's claude_points / model_points are taken out`, () => same(X.sink, Y.sink, false, cut));
      const [k, re] = oo.deep ? ['check', CK] : ['review', RV];
      T(`W2 ${nm}: the ${oo.deep ? 'check step\'s clause' : 'review\'s claude_points / model_points'} here, not on 1.70.5 for that game, and 1.70.5's own (masked) for a SHORT_LIST game`, () => [!!one(X, k, re) && !one(Y, k, re) && one(X, k, re) === one(Y1, k, re), { now: one(X, k, re), was: one(Y, k, re), short: one(Y1, k, re) }]);
    }
  }

  // ================= F2 — run()'s in-game path (readingSteps): an earlier reading's held / moved / keep lines, a seeded learner, an in-play review
  for (const [sport, o] of [['ncaaf', { review: true }], ['ncaaf', { drift: true, lost: true }], ['ncaam', { review: true }], ['nba', { review: true }], ['ncaaw', { review: true }], ['soccer', { review: true }], ['nba', { seed: 4 }], ['ncaam', { seed: 4 }], ['ncaaw', { seed: 4 }], ['soccer', { seed: 4 }], ['ncaaf', { seed: 4 }]]) {
    const nm = `${sport} ${o.seed ? `learner seeded by ${o.seed} graded readings` : `in-game update${o.drift ? ' (drift)' : ''} after a pre-game reading${o.lost ? ' whose pick is lost' : ''}${o.review ? ', and its review' : ''}`}`;
    let X = null, Y = null; try { X = await stepsRun(SRC_NOW, sport, o); Y = await stepsRun(BASE_SRC, sport, o); } catch (e) { check(`${nm}: could be made`, false, String(e && e.stack || e).split('\n').slice(0, 3).join(' | ')); continue; }
    // (1.79.0, M2: women's college's learning step reads this made-up game's total a point higher (likely range 124–146, was 123–145), so the
    // Over's safer line, 123.5 at 91 %, clears the range by itself; on 1.70.5 none did and rangeCheck made one, stamped with the range it was made
    // past — `alt_range`, 1.58.3's own field, there only on a line rangeCheck makes. The one field of a review that goes, by name)
    // (1.84.24, the owner, Dec 25 2026, "Yes to all eight", the first: "Drop 'past its likely range', keep 85 %": a total's own safer line at 85%+
    // inside its range is kept — college football's here too —, so rangeCheck makes no other and the same one field goes; nothing is added)
    const gone = /^(ncaaw|ncaaf)$/.test(sport) && o.review ? { k: 'review', text: ',"alt_range":[#,#]', n: 0 } : null;
    T(`${nm}: ${X.sink.length} requests (${X.sink.map(x => x.k).join(', ')}) — the words with numbers masked as 1.70.5's${gone ? ', but for one "alt_range" the review no longer carries' : ''}`, () => { const S = same(X.sink, Y.sink, false, t => t, gone); return [S[0] && (!gone || gone.n === 1), gone ? { gone: gone.n, r: S[1] } : S[1]]; });
    const rd = X.sink.map(x => userOf(x.body)).join('\n'); // (the held lines go to the picks step — # PICKS FROM EARLIER READINGS; the track record to both)
    if (o.seed) { // (round 2: enough graded readings that learnBlock prints the lines the changed models feed — the blend's mix line, the score projections, the score by part — before comparing; a quiet model — college football's — has no mix line, by 1.70.5's rule)
      const want = [/# YOUR TRACK RECORD ON/, /Pre-game score projections \(n=/, /Score by part/, ...(sport === 'ncaaf' ? [] : [/Totals, your reading vs the script's scoring model/])];
      T(`(guard) ${nm}: the requests carry the track record with its${sport === 'ncaaf' ? '' : ' mix,'} score-projection and score-by-part lines`, () => [want.every(re => re.test(rd)) && !!X.lb && (sport !== 'ncaaf' || !/Totals, your reading vs the script's scoring model/.test(rd)), want.map(re => re.test(rd))]); }
    else {
      T(`(guard) ${nm}: the picks step carries the earlier picks with their chance now ("pre-game → …")`, () => [/% pre-game → (?:~\d+% now|lost)/.test(rd), (rd.match(/[^\n]*pre-game → ~[^\n]*/) || [''])[0]]);
      T(`(guard) ${nm}: …${o.lost ? 'nothing to keep, so the drift update\'s "when made → ~N% now" lines' : 'its # KEEP THE EARLIER LINES'}`, () => [o.lost ? /% when made → [^\n]*\[lost\]/.test(rd) : /KEEP THE EARLIER LINES/.test(rd), { keep: /KEEP THE EARLIER LINES/.test(rd), moved: (rd.match(/[^\n]*when made → [^\n]*/) || [''])[0] }]);
      if (o.review) T(`(guard) ${nm}: …and the in-play reading was reviewed`, () => [X.sink.some(x => x.k === 'review') && Y.sink.some(x => x.k === 'review'), X.sink.map(x => x.k)]);
      if (sport === 'ncaaf' && !o.lost) { const pct = t => (t.map(x => userOf(x.body)).join('\n').match(/pre-game → ~\d+% now/g) || []).join(' ');
        T(`${nm}: the held lines' chances are the drives' — numbers in an existing line, not 1.70.5's (${pct(X.sink)} vs ${pct(Y.sink)})`, () => [pct(X.sink) && pct(X.sink) !== pct(Y.sink), [pct(X.sink), pct(Y.sink)]]); }
    }
  }

  // ================= the games list's caching (fixMem): a game gathered twice in one tab, the same briefing
  {
    const TMb = { 1: { id: 1, key: 'IND', name: 'Pacers' }, 2: { id: 2, key: 'CLE', name: 'Cavaliers' } };
    const G = { id: 900, sport: 'nba', season: 2027, status: 'scheduled', awayTeamId: 1, homeTeamId: 2, awayTeam: TMb[1], homeTeam: TMb[2], dateTime: new RealDate(T0 + 3 * 3600e3).toISOString(), period: 0, awayTeamScore: 0, homeTeamScore: 0 };
    const real = (p, q) => { const sp = new URLSearchParams(q); let m;
      if ((m = /^\/games\/(\d+)\/sport\/nba\/light$/.exec(p))) return +m[1] === 900 ? { game: G } : { game: { id: +m[1], status: 'final', isClosed: true } };
      if ((m = /^\/teams\/([12])\/sport\/nba\/recentgames$/.exec(p))) { const t = +m[1]; return { games: Array.from({ length: 12 }, (_, i) => ({ id: t * 1000 + 111 - i, sport: 'nba', status: 'final', isClosed: true, dateTime: new RealDate(T0 - (i + 1) * 864e5).toISOString(), awayTeamId: t, homeTeamId: 9, awayTeamScore: 100 + i, homeTeamScore: 95 })) }; }
      if ((m = /^\/teams\/([12])\/sport\/nba\/schedule$/.exec(p))) { const t = +m[1], season = +sp.get('season'), it = (id, opp) => ({ type: 'game', gameId: id, status: 'final', outcome: 'W', scoreLabel: '100-90', opponent: { id: opp }, dateLabel: 'd', venueLabel: 'v' });
        return { schedule: { season, sections: [{ title: 'Regular Season', items: season === 2027 ? Array.from({ length: 15 }, (_, i) => it(t * 1000 + 1 + i, 9)) : Array.from({ length: 12 }, (_, i) => it(t * 1000 + 100 + i, 9)) }] } }; }
      if ((m = /^\/games\/(\d+)\/sport\/nba\/stats$/.exec(p)) && +m[1] !== 900) return { playerBoxScores: [1, 2].flatMap(t => [0, 1, 2, 3, 4].map(i => ({ playerId: t * 100 + i, teamId: t, player: { id: t * 100 + i, firstName: 'P', lastName: `${t}-${i}` }, stats: [{ label: 'PTS', value: 10 + i }, { label: 'MIN', value: 30 - i }] }))), gameBoxScore: { periods: [], teamBoxScores: [{ teamId: 1, stats: [] }, { teamId: 9, stats: [] }] } }; // (a whole box: both team rows and players — fixMem keeps only that)
      if (/^\/playerstretch\//.test(p)) return { averageStats: [{ label: 'PTS', value: 12.5 }, { label: 'MIN', value: 28 }], firstSectionTitle: 'Averages · 3 games' }; // (a split with its numbers)
      if (p === '/games/900/sport/nba/players') return { players: [1, 2].flatMap(t => Array.from({ length: 10 }, (_, i) => ({ id: t * 100 + i, teamId: t, firstName: 'P', lastName: `${t}-${i}`, position: 'G', seasonAverages: { minutes: 36 - i } }))) };
      return null; };
    const gather = async src => {
      const fetched = []; const f = async url => { const u = new URL(url); fetched.push(u.pathname + u.search); await new Promise(r => setTimeout(r, 1)); const body = real(u.pathname, u.search) || {}; return { status: 200, ok: true, headers: { get: () => null }, json: async () => JSON.parse(JSON.stringify(body)) }; };
      const S = load0(['collect', 'brief', 'wrappedFetch', 'cur'].filter(n => hasName(src, n)), { settings: { ...settings } }, { src, fetch: f, win: { XMLHttpRequest: class { open() {} setRequestHeader() {} send() {} } }, setTimeout: (fn, ms) => { if (ms >= 8000) return 0; VT = (VT ?? T0) + Math.max(0, ms || 0); return setTimeout(fn, 1); } });
      await S.wrappedFetch('https://web.realapp.com/livefeed/all/feed', { headers: { 'real-request-token': 'dummy' } });
      let vt = T0; const run = async () => { fetched.length = 0; VT = vt; const d = await S.collect(900, 'nba', () => {}, { bg: true }); vt = VT; VT = null; return { br: S.brief(d), reads: fetched.slice() }; }; // (the gathering's clock runs on from one gathering to the next — the reads' spacing is booked on it —; each briefing at the still moment)
      const a = await run(), b = await run(); return { a, b };
    };
    const FIXED = x => /^\/games\/(?!900\/)\d+\/sport\/nba\/stats$/.test(x) || /^\/teams\/\d+\/sport\/nba\/schedule\?season=2026$/.test(x) || /^\/playerstretch\/\d+\/stats\?.*season=2026/.test(x);
    let X = null, Y = null; try { X = await gather(SRC_NOW); Y = await gather(BASE_SRC); } catch (e) { check('the games list\'s cache: two gatherings could be made', false, String(e && e.stack || e).split('\n').slice(0, 3).join(' | ')); }
    if (X && Y) {
      const n = r => r.reads.filter(FIXED).length;
      T(`multi: a game gathered twice in one tab — the second briefing byte for byte the first (${X.b.br.length} characters)`, () => [X.a.br.length > 1000 && X.a.br === X.b.br, at(X.a.br, X.b.br)]);
      T(`multi: …its past boxes, last-season schedules and splits from fixMem the second time — ${n(X.a)} read the first time, ${n(X.b)} the second (1.70.5: ${n(Y.a)}, then ${n(Y.b)})`, () => [n(X.a) > 0 && n(X.b) === 0 && n(Y.b) > 0, { now: [n(X.a), n(X.b)], was: [n(Y.a), n(Y.b)] }]);
      T('(guard) multi: …and the first gathering\'s briefing is 1.70.5\'s word for word (numbers masked — the NBA\'s home edge moves its overtime and one-sided-game figures)', () => [mask(V17012(X.a.br)) === mask(Y.a.br), at(mask(V17012(X.a.br)), mask(Y.a.br))]); // (1.70.12 (p): PERIOD SHARES taken out first)
    }
  }

  done();
})();
