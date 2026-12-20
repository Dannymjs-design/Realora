// 1.70.5 review — the fixes the two adversarial reviews of the 1.70.5 merge asked for ("models" and "live"), each with a check that fails
// on the merged build as it was reviewed (RP_FILE=<that copy>) and holds here. Made-up games in Real's shapes; a stand-in Claude and a
// stand-in Real answer locally (nothing leaves the machine).
//   M1 (blocker) — nothing of the NHL's or football's blend reaches Claude, by any version of the script: at the save a quiet model's
//      figures leave pred for the record's `mq` (mqTake), the review files them as `mixQ` → `L.mixq` (never `mixErr` / `L.mix`, which an
//      older tab's learnBlock reads), the check step never sees Claude's own numbers before the carry (raw_probability).
//   M2 — an in-play quiet blend never pushes the leader under its score (soccer's clamp); M3 — college football's conferences kept with
//      the free look (a list row and the screen agree); M4 — the NHL's list row in the NHL's words; M5 — no "only N games" warning for a
//      football side with 4+ this season; M6 — the free look's start word; M7 — gridLive's `ot` the overtime's points.
//   L1 — no ball move in football's overtime; L2 — the NHL level floor held by the tickers (kp); L3 — the ball's row says what moved;
//   L4 — the floor on the Projections tab and the games list; L5 — an in-game football reading's model half holds the ball's worth.
'use strict';
process.env.TZ = 'UTC';
const fs = require('fs'), path = require('path');
const { load: load0, check, done } = require('./_script');
const { gitShow, noHistory } = require('./_git');
const FILE = process.env.RP_FILE || undefined;
const SRC = fs.readFileSync(FILE || path.join(__dirname, '..', 'real-predictor.user.js'), 'utf8');
const has = n => new RegExp(`(?:(?:function\\*?|const|let|var)\\s+${n}\\b|,\\s*${n}\\s*=)`).test(SRC);
const load = (names, store = {}, o = {}) => load0(names.filter(n => has(n.replace(/^~/, ''))), store, { ...(FILE ? { file: FILE } : {}), ...o });
const T = (what, f) => { let r; try { r = f(); } catch (e) { return check(what, false, `threw: ${e && e.stack ? e.stack.split('\n').slice(0, 3).join(' | ') : e}`); } check(what, !!r[0], r[1]); };
const TA = async (what, f) => { let r; try { r = await f(); } catch (e) { return check(what, false, `threw: ${e && e.stack ? e.stack.split('\n').slice(0, 3).join(' | ') : e}`); } check(what, !!r[0], r[1]); };
const BASE_REF = '0833cce'; // 1.70.4 on main
const BASE_SRC = gitShow(BASE_REF);

// ---------- fixtures (as the "models" review's own: two sides' schedules a model can read)
const A = 11, H = 22, NOW = new Date('2026-12-02T23:30:00Z');
const TM = { [A]: { id: A, key: 'AWY', name: 'Aways', conference: 'MAC' }, [H]: { id: H, key: 'HOM', name: 'Homes', conference: 'MAC' } };
let gid = 5000;
const rows = (sport, n, season, gen) => Array.from({ length: n }, (_, i) => { const [us, them] = gen(i); return { g: gid++, s: season, sc: `${Math.max(us, them)}-${Math.min(us, them)}`, o: us > them ? 'W' : us < them ? 'L' : 'T', opp: 900 + i, v: i % 2 ? '@' : 'vs', d: 'Nov 1', ...(sport === 'nfl' || sport === 'ncaaf' ? { oc: i % 3 ? 'MAC' : 'SEC' } : {}) }; });
const GEN = { nhl: [i => [3 + (i % 3 === 0), 2 + (i % 4 === 0)], i => [2 + (i % 5 === 0), 3 + (i % 2)]], nfl: [i => [24 + (i % 3) * 3, 20 + (i % 2) * 4], i => [17 + (i % 4) * 3, 23 + (i % 3) * 2]], ncaaf: [i => [31 + (i % 3) * 3, 20 + (i % 2) * 4], i => [21 + (i % 4) * 3, 27 + (i % 3) * 2]],
  soccer: [i => [1 + (i % 3 === 0), i % 2], i => [i % 2, 1 + (i % 4 === 0)]], ncaam: [i => [75 + (i % 5) * 3, 68 + (i % 3) * 4], i => [70 + (i % 4) * 2, 72 + (i % 3) * 3]] };
const mkD = (sport, o = {}) => {
  const n = sport === 'nfl' || sport === 'ncaaf' ? [17, 10] : sport === 'nhl' ? [60, 25] : [30, 15];
  const sched = { [A]: [...rows(sport, n[0], 2025, GEN[sport][0]), ...rows(sport, n[1], 2026, GEN[sport][0])], [H]: [...rows(sport, n[0], 2025, GEN[sport][1]), ...rows(sport, n[1], 2026, GEN[sport][1])] };
  const game = { id: 1, sport, season: 2026, seasonType: 'regularseason', status: o.live ? 'inprogress' : 'scheduled', dateTime: NOW.toISOString(), awayTeamId: A, homeTeamId: H, awayTeam: TM[A], homeTeam: TM[H], ...(o.game || {}) };
  return { game, live: !!o.live, stats: null, teamIds: [A, H], deep: {}, key: [], feeds: [], players: { players: [] }, extra: { pastTalk: {}, tags: {}, pbp: {} },
    teamData: [{ team: TM[A] }, { games: [] }, TM[A], { team: TM[H] }, { games: [] }, TM[H]], teamFeeds: [{ games: [] }, { games: [] }], flow: { sched, perTeam: {}, sums: {} }, posts: { posts: [] }, postComments: [], polls: [] };
};
const GOALS = sp => sp === 'nhl' || sp === 'soccer';
/** Claude's reading — the parts add up, a yes/no read the goals sports' carry moves, a total pick. */
const READING = (sp, live) => { const g = GOALS(sp), pa = g ? 2.6 : sp === 'ncaam' ? 70 : 20, ph = g ? 3.4 : sp === 'ncaam' ? 78 : 27, parts = sp === 'nhl' ? ['P1', 'P2', 'P3'] : sp === 'soccer' || sp === 'ncaam' ? ['H1', 'H2'] : ['Q1', 'Q2', 'Q3', 'Q4'];
  const p = live && live.pp ? live.pp : { away: pa, home: ph };
  return { summary: 's', winner: { team: 'Homes', win_probability: 64, projected_score: `AWY ${Math.round(p.away)} - HOM ${Math.round(p.home)}` }, projected_points: p,
    team_picks: [], player_props: [], player_projections: [], key_factors: ['k'], risks: ['r'], poll_picks: [],
    period_points: live ? [] : parts.map(x => ({ period: x, away: +(p.away / parts.length).toFixed(2), home: +(p.home / parts.length).toFixed(2) })), team_stats: [],
    market_reads: [{ ref: 'M1', market: 'Both teams to score', team: 'game', probability: 60, basis: 'b' }] }; };
const PICKS = { team_picks: [{ market: 'Total', pick: 'Over 5.5', confidence: 66, team: 'game', counts: 'score', reason: 'r', against: 'a', risk: 'x', risk_clear: 70 }], player_props: [] };
const REVIEW = { picks: [{ ref: 'T1', type: 'team', market: 'Total', pick: 'Over 5.5', confidence: 66, result: 'win', actual: 'x' }], projections: [], misses: [], reads: [], summary: 's', playbook: [] };
const kindOf = b => { const t = JSON.stringify(b); return t.includes('THE PREDICTION (JSON)') ? 'review' : t.includes('# THE READING (fixed)') ? 'picks' : t.includes('# YOUR READING (to check)') ? 'check' : 'reading'; };
const stand = (sink, o = {}) => body => { const k = kindOf(body); sink.push({ k, body }); return k === 'review' ? REVIEW : k === 'picks' ? PICKS : READING(o.sport, o.live); };
const ASK_NAMES = ['askClaude', 'brief', 'withRefs', '~mqTake', '~blendOf', '~mixErrOf', 'updateLearn', 'getLearn', 'learnBlock', 'modelWeight', 'gradeOne', 'wrappedFetch', 'diag', 'cur'];
const settings = { apiKey: 'sk-ant-test', minConf: 60, saver: false, learn: true, dailyBudget: 50, auto: true, model: 'claude-sonnet-5-5' };
const LIVE_G = { nhl: { period: 3, periodName: '3rd', timeRemainingMinutes: 8, timeRemainingSeconds: 0, awayTeamScore: 1, homeTeamScore: 1 }, nfl: { period: 3, periodName: '3rd', timeRemainingMinutes: 8, timeRemainingSeconds: 0, awayTeamScore: 17, homeTeamScore: 14 }, ncaaf: { period: 3, periodName: '3rd', timeRemainingMinutes: 8, timeRemainingSeconds: 0, awayTeamScore: 17, homeTeamScore: 14 } };
/** One reading, made by askClaude as run() makes it and saved as run() saves it (its save line: out.mq = mqTake(res.pred)). */
async function readAndSave(S, sink, sport, live, deep) {
  const o = live ? { live: true, game: LIVE_G[sport] } : {}, d = mkD(sport, o), br = S.brief(d);
  const res = await S.askClaude(br, 'LINES', 'LOGS', live ? 'live' : false, sport, () => {}, [], d.model || null, [], null, { ...(deep ? { deep: true } : {}), where: () => null, game: d.game, names: { a: ['AWY'], h: ['HOM'] } });
  const out = { at: Date.now() - 5 * 3600e3, ver: '1.70.5', start: d.game.dateTime, kind: live ? 'live' : 'pre', sport, label: 'AWY @ HOM', names: { a: ['AWY', 'Aways'], h: ['HOM', 'Homes'] }, bar: 60, pred: res.pred, ...(live ? { live: { away: o.game.awayTeamScore, home: o.game.homeTeamScore, period: 3 }, frac: 0.4, fracRaw: 0.4 } : {}) };
  if (S.mqTake) { const mq = S.mqTake(res.pred); if (mq) out.mq = mq; }
  return out;
}
const FIN = sport => ({ id: 1, sport, season: 2026, status: 'closed', isClosed: true, isPostProcessed: true, period: sport === 'nhl' ? 3 : 4, periodName: 'Final', timeRemainingMinutes: 0, timeRemainingSeconds: 0, awayTeamScore: sport === 'nhl' ? 2 : 17, homeTeamScore: sport === 'nhl' ? 4 : 30, awayTeamId: A, homeTeamId: H, awayTeam: TM[A], homeTeam: TM[H], dateTime: NOW.toISOString(), gameEndDateTime: new Date(Date.now() - 3600e3).toISOString() });
const realStub = sport => async url => { const p = new URL(url).pathname; const body = /\/light$/.test(p) ? { game: FIN(sport) } : /\/stats$/.test(p) ? { playerBoxScores: [], gameBoxScore: { periods: [], teamBoxScores: [] } } : {}; return { status: 200, ok: true, headers: { get: () => null }, json: async () => body }; };
const mkS = (sport, sink, src, store) => { const o = { claude: stand(sink, { sport }), fetch: realStub(sport), win: { XMLHttpRequest: class { open() {} setRequestHeader() {} send() {} } }, setTimeout: (fn, ms) => (ms >= 8000 ? 0 : setTimeout(fn, Math.min(ms, 3))) };
  return src ? load0(ASK_NAMES.filter(n => new RegExp(`(?:function\\*?|const|let|var)\\s+${n.replace(/^~/, '')}\\b`).test(src)), store, { ...o, src }) : load(ASK_NAMES, store, o); };
const BLEND_KEYS = /"(?:model_points|claude_points|raw_probability|claude_win_probability|carried|quiet|nhl)"/;
const predOf = body => { const t = typeof body.messages?.[0]?.content === 'string' ? body.messages[0].content : JSON.stringify(body.messages); const i = t.indexOf('THE PREDICTION (JSON):'); return i < 0 ? '' : t.slice(i, t.indexOf('\n', i + 25) > 0 ? t.indexOf('\n', i + 25) : undefined); };

(async () => {
  // ================= M1 — nothing of the blend reaches Claude
  for (const sport of ['nhl', 'nfl', 'ncaaf']) {
    const store = { settings: { ...settings } }, sink = [], S = mkS(sport, sink, null, store);
    await S.wrappedFetch('https://web.realapp.com/livefeed/all/feed', { headers: { 'real-request-token': 'dummy' } });
    const recs = [];
    for (let i = 0; i < 3; i++) recs.push(await readAndSave(S, sink, sport, i === 2, false));
    await TA(`M1a ${sport}: the saved reading's pred holds none of the blend (model_points, claude_points, Claude's own numbers before the carry, carried) — they are the record's mq`, async () => {
      const r = recs[0], t = JSON.stringify(r.pred);
      return [!BLEND_KEYS.test(t) && r.mq && Number.isFinite(+r.mq.model?.total) && Number.isFinite(+r.mq.claude?.away) && S.blendOf && S.blendOf(r).model === r.mq.model, { pred: (t.match(BLEND_KEYS) || [])[0], mq: r.mq }];
    });
    // the reviews, this build
    for (let i = 0; i < 3; i++) { const k = `pred:${sport}:${100 + i}`; store[k] = recs[i]; }
    let ok = true; for (let i = 0; i < 3; i++) { sink.length = 0; const k = `pred:${sport}:${100 + i}`; ok = (await S.gradeOne(k, store[k])) && ok; const rv = sink.filter(x => x.k === 'review'); if (!rv.length || rv.some(x => BLEND_KEYS.test(predOf(x.body)))) ok = ok && false; }
    T(`M1b ${sport}: three reviews by this build — each review's THE PREDICTION (JSON) holds none of the blend's keys`, () => [ok, sink.map(x => x.k)]);
    const L = S.getLearn(sport);
    T(`M1c ${sport}: the review files the blend's misses for the quiet sport as L.mixq (n 3, modelWeight learns from it) — never L.mix, which every learnBlock reads`, () => [!(L.mix && (L.mix.pre || L.mix.live)) && L.mixq && (+L.mixq.pre?.n || 0) + (+L.mixq.live?.n || 0) === 3 && S.modelWeight(sport, false) !== 0.5, { mix: L.mix, mixq: L.mixq, w: S.modelWeight(sport, false) }]);
    sink.length = 0; await readAndSave(S, sink, sport, false, false);
    T(`M1d ${sport}: the next reading's requests (reading and picks) say nothing of the scoring model's mix`, () => [sink.length >= 2 && sink.every(x => !/your reading vs the script's scoring model|leans \d+% on the model/i.test(JSON.stringify(x.body))), sink.map(x => [x.k, (JSON.stringify(x.body).match(/[^"]{0,60}scoring model[^"]{0,60}/) || [''])[0]])]);
    // an older tab (1.70.4) reviewing a reading this build saved, and reading with the learner this build kept
    if (!BASE_SRC) noHistory(check, BASE_REF, `M1e ${sport}: 1.70.4 reviewing a 1.70.5 reading`);
    else {
      const store2 = JSON.parse(JSON.stringify(store)); for (const k of Object.keys(store2)) if (/^pred:/.test(k)) delete store2[k].graded;
      const sink2 = [], B = mkS(sport, sink2, BASE_SRC, store2);
      await B.wrappedFetch('https://web.realapp.com/livefeed/all/feed', { headers: { 'real-request-token': 'dummy' } });
      let ok2 = true; for (let i = 0; i < 3; i++) { const k = `pred:${sport}:${100 + i}`; ok2 = (await B.gradeOne(k, store2[k])) && ok2; }
      const rv = sink2.filter(x => x.k === 'review');
      T(`M1e ${sport}: a 1.70.4 tab reviewing readings this build saved sends none of the blend's keys`, () => [ok2 && rv.length === 3 && rv.every(x => !BLEND_KEYS.test(predOf(x.body))), rv.map(x => (predOf(x.body).match(BLEND_KEYS) || [''])[0])]);
      const lb = B.learnBlock(sport);
      T(`M1f ${sport}: …and its track record (learnBlock, read with the learner this build kept and the reviews it made) has no "scoring model" line`, () => [!/your reading vs the script's scoring model/i.test(lb), (lb.match(/[^\n]*scoring model[^\n]*/) || [''])[0]]);
    }
  }
  // M1g — the check step of a deep NHL reading: Claude's own numbers before the carry are never shown back
  await TA('M1g nhl deep: the check step\'s YOUR READING holds no raw_probability / claude_win_probability', async () => {
    const sink = [], S = mkS('nhl', sink, null, { settings: { ...settings } }), d = mkD('nhl'); S.brief(d);
    const RD = () => ({ ...READING('nhl'), projected_points: { away: 1.9, home: 2.4 }, period_points: [{ period: 'P1', away: 0.9, home: 1.1 }, { period: 'P2', away: 0.9, home: 1.0 }, { period: 'P3', away: 0.4, home: 0.6 }], market_reads: [{ ref: 'M1', market: 'Both Teams To Score', probability: 88 }, { ref: 'M2', market: 'Total Goals Over 5.5', probability: 52 }] });
    const S2 = load(['askClaude', 'brief'], { settings: { ...settings } }, { claude: b => { sink.push(b); return kindOf(b) === 'picks' ? PICKS : RD(); } }); S2.brief(d);
    await S2.askClaude('BRIEF', 'L', 'G', false, 'nhl', () => {}, [], d.model || null, [], null, { deep: true, where: () => null, names: { a: ['AWY'], h: ['HOM'] } });
    const ck = sink.find(b => kindOf(b) === 'check'), t = ck ? ck.messages[0].content : '', yr = t.slice(t.indexOf('# YOUR READING'), t.indexOf('# NUMBERS IN IT'));
    return [!!ck && !/raw_probability|claude_win_probability/.test(yr), { check: !!ck, keys: (yr.match(/raw_probability|claude_win_probability/g) || []) }];
  });
  // M1h — basketball and soccer as before: the blend stays on pred, L.mix
  await TA('M1h (guard) ncaam / soccer: not a quiet model — mqTake leaves the reading as it is (pred.model_points kept)', async () => {
    const out = [];
    for (const sp of ['ncaam', 'soccer']) { const sink = [], S = mkS(sp, sink, null, { settings: { ...settings } }); const d = mkD(sp); const br = S.brief(d); const res = await S.askClaude(br, 'L', 'G', false, sp, () => {}, [], d.model || null, [], null, { where: () => null, game: d.game, names: { a: ['AWY'], h: ['HOM'] } }); const mq = S.mqTake ? S.mqTake(res.pred) : 'none'; out.push([sp, mq, !!res.pred.model_points]); }
    return [out.every(x => (x[1] === null || x[1] === 'none') && x[2]), out]; // (a guard: holds on the merged build too — no mqTake there)
  });

  // ================= M2 — the in-play clamp
  await TA('M2 nfl 24-3, 9:00 of the 4th, Claude 24-13: the blended leader is never under its score and the total stays between the model and Claude', async () => {
    const live = { pp: { away: 24, home: 13 } }, S = load(['askClaude', 'brief'], { settings: { ...settings } }, { claude: b => (kindOf(b) === 'picks' ? PICKS : READING('nfl', live)) });
    const d = mkD('nfl', { live: true, game: { period: 4, periodName: '4th', timeRemainingMinutes: 9, timeRemainingSeconds: 0, awayTeamScore: 24, homeTeamScore: 3 } }); const br = S.brief(d);
    const res = await S.askClaude(br, 'L', 'G', 'AWY 24-3 HOM', 'nfl', () => {}, [], d.model, [], null, { where: () => null, game: d.game, names: { a: ['AWY'], h: ['HOM'] } });
    const p = res.pred.projected_points, mT = d.model.live.final, tot = +p.away + +p.home;
    return [+p.away >= 24 && tot <= 37 + 1e-9 && tot >= Math.min(mT, 37) - 0.05 && !res.pred.below_score, { p, mT, below: res.pred.below_score }];
  });
  await TA('M2 nhl 4-1, 10:00 of the 3rd, Claude 4.1-2.6: the same', async () => {
    const live = { pp: { away: 4.1, home: 2.6 } }, S = load(['askClaude', 'brief'], { settings: { ...settings } }, { claude: b => (kindOf(b) === 'picks' ? PICKS : READING('nhl', live)) });
    const d = mkD('nhl', { live: true, game: { period: 3, periodName: '3rd', timeRemainingMinutes: 10, timeRemainingSeconds: 0, awayTeamScore: 4, homeTeamScore: 1 } }); const br = S.brief(d);
    const res = await S.askClaude(br, 'L', 'G', 'AWY 4-1 HOM', 'nhl', () => {}, [], d.model, [], null, { where: () => null, game: d.game, names: { a: ['AWY'], h: ['HOM'] } });
    const p = res.pred.projected_points, mT = d.model.live.final, tot = +p.away + +p.home;
    return [+p.away >= 4 && tot <= Math.max(6.7, mT) + 1e-9 && tot >= Math.min(mT, 6.7) - 0.01 && !res.pred.below_score, { p, mT, below: res.pred.below_score }];
  });

  // ================= M3–M6 — the free look
  try {
    const store = {}, S = load(['flLine', 'flModel', 'flSlim', 'flWords', 'gridModel', '~flStartWord'], store);
    const r = (n, gf, ga, s, oc) => Array.from({ length: n }, (_, i) => ({ s, sc: `${gf}-${ga}`, o: gf > ga ? 'W' : 'L', v: i % 2 ? '@' : 'vs', ...(oc ? { oc } : {}) }));
    const now = Date.now();
    const gN = { id: 78, sport: 'nhl', season: 2026, status: 'scheduled', awayTeamId: 1, homeTeamId: 2, awayTeam: { key: 'AWY' }, homeTeam: { key: 'HOM' } };
    const xN = S.flSlim({ game: gN, flow: { sched: { 1: [...r(40, 3, 3, 2025), ...r(20, 3, 3, 2026)], 2: [...r(40, 3, 2, 2025), ...r(20, 3, 2, 2026)] } } }, 'nhl');
    const gF = { id: 90, sport: 'ncaaf', season: 2026, status: 'scheduled', awayTeamId: 11, homeTeamId: 12, awayTeam: { key: 'A', conference: 'MAC' }, homeTeam: { key: 'H', conference: 'MAC' } };
    const schF = { 11: r(8, 24, 24, 2026, 'MAC'), 12: r(8, 24, 24, 2026, 'MAC') }, xF = S.flSlim({ game: gF, flow: { sched: schF } }, 'ncaaf');
    store.flSt = { 'nhl:78': { x: xN, at: now, ask: now, n: 1, ok: 1 }, 'ncaaf:90': { x: xF, at: now, ask: now, n: 1, ok: 1 } };
    const line = S.flLine({ sport: 'ncaaf', id: 90, start: now + 3600e3 }), scr = S.flModel('ncaaf', store.flSt['ncaaf:90'], gF), own = S.gridModel({ game: gF, teamIds: [11, 12], flow: { sched: schF } }, 'ncaaf');
    T('M3 college football: a list row drawn first and the game on screen give the same model — each side\'s own conference (MAC: tier 1), never Power 4 by default', () => [scr && own && Math.abs(scr.pre.T - own.pre.T) < 1e-9 && scr.sides.every(s => s.tier === 1) && line.includes(`total ${Math.round(own.pre.T)}`), { line, screen: scr && scr.pre.T, own: own && own.pre.T, tiers: scr && scr.sides.map(s => s.tier) }]);
    const nl = S.flLine({ sport: 'nhl', id: 78, start: now + 3600e3 }), nw = S.flWords('nhl', S.flModel('nhl', { x: xN, ok: 1 }, gN), ['AWY', 'HOM']).pre;
    T('M4 NHL list row: who wins with overtime and the final\'s total — as the screen\'s free look says it', () => { const pc = nw.match(/AWY \d+% · HOM \d+% to win/), tot = nw.match(/total (\d+(?:\.\d)?)/); return [!!pc && nl.includes(pc[0]) && nl.includes(`total ${tot[1]}`) && !/\blevel\b|by \d/.test(nl), { nl, nw }]; });
    for (const sp of ['nfl', 'ncaaf']) {
      const g = { id: 5, sport: sp, season: 2026, status: 'scheduled', awayTeamId: 11, homeTeamId: 12, awayTeam: { key: 'A', conference: 'SEC' }, homeTeam: { key: 'H', conference: 'SEC' } };
      const m = S.gridModel({ game: g, teamIds: [11, 12], flow: { sched: { 11: [...r(17, 24, 20, 2025, 'SEC'), ...r(16, 27, 20, 2026, 'SEC')], 12: [...r(17, 21, 22, 2025, 'SEC'), ...r(16, 20, 24, 2026, 'SEC')] } } }, sp);
      const w = S.flWords(sp, m, ['A', 'H']).warns;
      T(`M5 ${sp}: sides with 16 games this season — no "only N games this season" warning`, () => [m && !w.some(x => /only \d+ games? this season/.test(x)), w]);
      const m3 = S.gridModel({ game: g, teamIds: [11, 12], flow: { sched: { 11: [...r(17, 24, 20, 2025, 'SEC'), ...r(2, 27, 20, 2026, 'SEC')], 12: [...r(17, 21, 22, 2025, 'SEC'), ...r(2, 20, 24, 2026, 'SEC')] } } }, sp);
      T(`M5 ${sp} (guard): 2 games this season — the warning stays`, () => [S.flWords(sp, m3, ['A', 'H']).warns.some(x => /only 2 games this season/.test(x)), S.flWords(sp, m3, ['A', 'H']).warns]);
    }
  } catch (e) { check(`the block (the free look) ran on this copy`, false, String(e && e.stack || e).split('\n').slice(0, 2).join(' | ')); }
  await TA('M6 the free look in play says each sport\'s own start: kick-off (soccer, NFL, college football), puck drop (the NHL), tip (basketball)', async () => {
    const json = (status, body) => ({ status, ok: true, headers: { get: () => 'application/json' }, json: async () => body, text: async () => JSON.stringify(body) });
    const item = (g, sc, v) => ({ type: 'game', gameId: g, status: 'final', outcome: 'W', scoreLabel: sc, venueLabel: v, dateLabel: 'Nov 3', opponent: { id: 900 + (g % 50), conference: 'SEC' } });
    const got = {};
    for (const [sp, want, sc, live] of [['soccer', 'kick-off', '2-1', { period: 2, periodName: '2nd Half', timeRemainingMinutes: 60, timeRemainingSeconds: 0, awayTeamScore: 1, homeTeamScore: 0 }], ['nfl', 'kick-off', '27-20', { period: 3, periodName: '3rd', timeRemainingMinutes: 10, timeRemainingSeconds: 0, awayTeamScore: 17, homeTeamScore: 10 }], ['ncaaf', 'kick-off', '27-20', { period: 3, periodName: '3rd', timeRemainingMinutes: 10, timeRemainingSeconds: 0, awayTeamScore: 17, homeTeamScore: 10 }], ['nhl', 'puck drop', '3-2', { period: 2, periodName: '2nd', timeRemainingMinutes: 10, timeRemainingSeconds: 0, awayTeamScore: 2, homeTeamScore: 1 }], ['ncaam', 'tip', '75-70', { period: 2, periodName: '2nd', timeRemainingMinutes: 10, timeRemainingSeconds: 0, awayTeamScore: 50, homeTeamScore: 40 }]]) {
      const store = { settings: { minConf: 60, apiKey: '' } }, game = { id: 9001, sport: sp, season: 2026, seasonType: 'regularseason', status: 'scheduled', dateTime: new Date(Date.now() + 3 * 3600e3).toISOString(), awayTeamId: A, homeTeamId: H, awayTeam: { id: A, key: 'AWY', name: 'Away', conference: 'SEC' }, homeTeam: { id: H, key: 'HOM', name: 'Home', conference: 'SEC' } };
      let g0 = 6000; const SC = {}; for (const t of [A, H]) for (const s of [2025, 2026]) SC[`${t}:${s}`] = { schedule: { season: s, summary: {}, filters: [], sections: [{ title: 'Nov', items: Array.from({ length: s === 2025 ? 30 : 15 }, (_, k) => item(g0++, sc, k % 2 ? '@' : 'vs')) }] } };
      const fetch = async url => { const p = String(url).replace(/^https:\/\/[^/]+/, ''); let m; if (/\/light$/.test(p)) return json(200, { game }); if ((m = /^\/teams\/(\d+)\/sport\/[a-z]+\/schedule\?season=(\d+)$/.exec(p))) return json(200, SC[`${m[1]}:${m[2]}`] || {}); if (/seasonfeed/.test(p)) return json(200, {}); return json(200, {}); };
      const S = load(['~flTick', '~flHtml', 'wrappedFetch', 'settings', 'cur', 'view', '~flShapeMake'], store, { fetch, setTimeout: (fn, ms) => setTimeout(fn, Math.min(ms, 3)), win: { XMLHttpRequest: class { open() {} setRequestHeader() {} send() {} } } });
      await S.wrappedFetch('https://web.realapp.com/livefeed/all/feed', { headers: { 'real-request-token': 'tok' } });
      Object.assign(S.cur, { watch: { id: 9001, sport: sp }, key: `${sp}:9001`, game, sport: sp, phase: 'nokey', step: '', data: null }); S.view.open = true;
      await S.flTick(Date.now()); if (S.flShapeMake) await S.flShapeMake(sp);
      S.cur.game = { ...game, status: 'inprogress', ...live };
      const h = String(S.flHtml('set') || '').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ');
      got[sp] = [want, (h.match(/Before [a-z-]+( [a-z]+)?:/) || [''])[0]];
    }
    return [Object.values(got).every(([w, s]) => s === `Before ${w}:`), got];
  });
  T('M7 gridLive: `ot` is the overtime\'s points — in regulation the part of the final no clock runs down, in overtime the overtime\'s own', () => {
    const S = load(['gridLive', 'GRID_MODEL'], {});
    const reg = S.gridLive({ a: 22, h: 24 }, { status: 'inprogress', period: 4, periodName: '4th', timeRemainingMinutes: 1, timeRemainingSeconds: 0, awayTeamScore: 20, homeTeamScore: 20 }, 'nfl');
    const ot = S.gridLive({ a: 22, h: 24 }, { status: 'inprogress', period: 5, periodName: 'OT', timeRemainingMinutes: 5, timeRemainingSeconds: 0, awayTeamScore: 20, homeTeamScore: 20 }, 'nfl');
    return [reg && reg.otPts > 0 && reg.ot === reg.otPts && Math.abs(reg.final - reg.T - reg.ot) < 1e-9 && ot && ot.ot === S.GRID_MODEL.nfl.otPts && Math.abs(ot.final - (40 + ot.ot)) < 1e-9, { reg, ot }];
  });

  // ================= L1, L3, L5 — football's ball
  try {
    const S = load(['cur', 'liveBase', 'trackPick', 'csLift', '~csRealF', '~csRowHtml', '~csRowsNow', '~gridBallAt', 'gridBall', '~fdKneelCut', 'brief', 'gridModel'], { settings: { minConf: 60 } });
    const KC = { id: 1, key: 'KC', name: 'Chiefs' }, DEN = { id: 2, key: 'DEN', name: 'Broncos' };
    const G = (sp, x) => ({ id: 77, sport: sp, season: 2026, status: 'inprogress', awayTeamId: 1, homeTeamId: 2, awayTeam: KC, homeTeam: DEN, possessionTeamId: 1, ...x });
    const rec = (sp, x = {}) => ({ at: Date.now() - 600e3, sport: sp, kind: 'pre', names: { a: ['KC'], h: ['DEN'] }, pred: { projected_points: { away: 24, home: 23 }, winner: { team: 'KC', win_probability: 52 }, team_picks: [{ market: 'Moneyline', pick: 'KC', confidence: 60, team: 'KC', counts: 'score' }, { market: 'Total', pick: 'Over 44.5', confidence: 60, team: 'game', counts: 'score' }], player_props: [] }, ...x });
    const put = (sp, g) => Object.assign(S.cur, { sport: sp, game: g, key: `${sp}:${g.id}`, watch: { sport: sp, id: g.id }, preds: {}, liveBox: null, liveTeamBox: null, livePeriods: null, liveInjuries: null });
    for (const sp of ['nfl', 'ncaaf']) {
      const out = [];
      for (const [y, dn] of [[75, 1], [30, 1], [50, 4]]) {
        const g = G(sp, { period: 5, periodName: 'OT', timeRemainingMinutes: sp === 'nfl' ? 8 : 15, timeRemainingSeconds: 0, awayTeamScore: 20, homeTeamScore: 20, additionalInfo: { yardsToEndzone: y, down: dn, distanceToGo: 10, possessionTeamId: 1 } });
        put(sp, g); const L = S.csLift(rec(sp), g); const rf = S.csRealF ? S.csRealF(g, sp, rec(sp)) : null;
        out.push([y, dn, L && L.gx ? L.gx : null, rf && (rf.x != null)]);
      }
      T(`L1 ${sp} overtime: the ball moves neither side's rest (the table is regulation's)`, () => [out.every(x => !x[2] && !x[3]), out]);
    }
    // L3 — the ball's row
    const g7 = x => G('nfl', { id: 78, period: 2, periodName: '2nd', timeRemainingMinutes: 8, timeRemainingSeconds: 0, awayTeamScore: 7, homeTeamScore: 7, additionalInfo: { possessionTeamId: 1, ...x } });
    const rowsAt = (y, dn) => { const g = g7({ yardsToEndzone: y, down: dn, distanceToGo: 10 }); put('nfl', g); const rs = S.csRowsNow(rec('nfl')); return rs.filter(r => r.src === 'real').map(r => S.csRowHtml(r, g, 'nfl')); };
    const r4 = rowsAt(50, 4), r1 = rowsAt(50, 1), r60 = rowsAt(60, 1), r30 = rowsAt(30, 1);
    T('L3a 4th down at midfield: both rests fall — the row says so (each side, a fall as a fall)', () => [r4.length === 1 && /KC's rest −[\d.]+, DEN's −[\d.]+/.test(r4[0]), r4]);
    T('L3b 1st down at midfield: the row says what moved for both sides — never "+0.63" alone', () => [r1.length === 1 && /KC's rest \+[\d.]+, DEN's −[\d.]+/.test(r1[0]), r1]);
    T('L3c the yard line as the LIVE line names it — "at the KC 40", "at the DEN 30", never "at the 60"', () => [r60.length === 1 && /at the KC 40/.test(r60[0]) && !/at the 60/.test(r60[0]) && /at the DEN 30/.test(r30[0] || ''), [r60, r30]]);
    {
      const g = G('nfl', { id: 79, period: 4, periodName: '4th', timeRemainingMinutes: 1, timeRemainingSeconds: 30, awayTeamScore: 24, homeTeamScore: 17, awayTimeoutsLeft: 3, homeTimeoutsLeft: 0, additionalInfo: { possessionTeamId: 1, yardsToEndzone: 30, down: 1, distanceToGo: 10 } });
      put('nfl', g); const kn = S.fdKneelCut ? S.fdKneelCut(g, 'nfl') : null, rs = S.csRowsNow(rec('nfl')).filter(r => r.src === 'real');
      T('L3d the kneel-out in force: no ball row (the kneel prices the rest)', () => [!!kn && rs.length === 0, { kn, rs: rs.map(r => r.w) }]);
    }
    // L5 — an in-game reading's model half holds the ball's worth
    {
      const d = mkD('nfl', { live: true, game: { period: 2, periodName: '2nd', timeRemainingMinutes: 8, timeRemainingSeconds: 0, awayTeamScore: 7, homeTeamScore: 7, possessionTeamId: A, additionalInfo: { possessionTeamId: A, yardsToEndzone: 2, down: 1, distanceToGo: 2 } } });
      const plain = S.gridModel({ ...d, flow: d.flow }, 'nfl'); S.brief(d);
      const B = S.gridBall('nfl', 2, 1), want = (B.t + B.m) / 2, wantO = (B.t - B.m) / 2;
      T('L5 NFL, a reading made at the opponent\'s 2: the blend\'s model half holds the ball\'s worth the tracker takes out afterwards (gridBall: the side with the ball (t + m) / 2, the other (t − m) / 2)', () => {
        const L0 = plain.live, L1 = d.model.live;
        return [Math.abs(L1.a - L0.a - want) < 1e-9 && Math.abs(L1.h - L0.h - wantO) < 1e-9 && Math.abs(L1.final - L0.final - want - wantO) < 1e-9, { before: [L0.a, L0.h, L0.final], after: [L1.a, L1.h, L1.final], want: [want, wantO] }];
      });
      const d2 = mkD('nfl', { live: true, game: { period: 2, periodName: '2nd', timeRemainingMinutes: 8, timeRemainingSeconds: 0, awayTeamScore: 7, homeTeamScore: 7 } }), p2 = S.gridModel({ ...d2 }, 'nfl'); S.brief(d2);
      T('L5 (guard) no ball from Real: the model half as before', () => [Math.abs(d2.model.live.final - p2.live.final) < 1e-9, [d2.model.live.final, p2.live.final]]);
    }
  } catch (e) { check(`the block (football's ball) ran on this copy`, false, String(e && e.stack || e).split('\n').slice(0, 2).join(' | ')); }

  // ================= L2, L4 — the NHL level floor
  try {
    const S = load(['cur', 'liveBase', 'trackPick', 'kpOf0', 'tickAt', 'projLive', '~multiOnTrack'], { settings: { minConf: 60 } });
    const NYR = { id: 1, key: 'NYR', name: 'Rangers' }, BOS = { id: 2, key: 'BOS', name: 'Bruins' };
    const g = (m, s) => ({ id: 88, sport: 'nhl', season: 2026, seasonType: 'regularseason', status: 'inprogress', awayTeamId: 1, homeTeamId: 2, awayTeam: NYR, homeTeam: BOS, period: 3, periodName: '3rd', timeRemainingMinutes: m, timeRemainingSeconds: s, awayTeamScore: 2, homeTeamScore: 2 });
    const rec = { at: Date.now() - 3600e3, sport: 'nhl', kind: 'pre', names: { a: ['NYR'], h: ['BOS'] }, pred: { projected_points: { away: 2.9, home: 3.1 }, winner: { team: 'BOS', win_probability: 54 }, period_points: [{ period: 'P1', away: 1, home: 1 }, { period: 'P2', away: 1, home: 1 }, { period: 'P3', away: 0.9, home: 1.1 }], team_picks: [{ market: 'Total Goals', pick: 'Under 5.5', confidence: 70, team: 'game', counts: 'score' }], player_props: [] } };
    for (const [m, s] of [[1, 0], [3, 0]]) {
      const G = g(m, s); Object.assign(S.cur, { sport: 'nhl', game: G, key: 'nhl:88', watch: { sport: 'nhl', id: 88 }, preds: { pre: rec }, data: rec, liveBox: null, liveTeamBox: null, livePeriods: null, liveInjuries: null });
      const t = S.trackPick(rec.pred.team_picks[0], false, rec, G), n = t && t.nums;
      const at30 = n ? +n.have + S.kpOf0(n) + (+n.more - S.kpOf0(n)) * Math.max(0, n.secs - 30) / n.secs : NaN;
      T(`L2 NHL 2-2, ${m}:00 of the 3rd, Under 5.5: on track for 5.0 and 30 s later the ticker still holds the floored goal (≥ 4.9) — the floor's part is kp`, () => [n && Math.abs(+n.have + +n.more - 5) < 1e-6 && at30 >= 4.9, { have: n && n.have, more: n && n.more, kp: n && n.kp, at30 }]);
      const lv = S.projLive(rec, rec.pred), fin = lv && lv.fin, F = fin && fin.more ? fin.have[0] + fin.have[1] + fin.more[0] + fin.more[1] : NaN;
      T(`L4 NHL 2-2, ${m}:00 of the 3rd: the Projections tab's Final is the Total tile's (${(+n.have + +n.more).toFixed(2)})`, () => [Math.abs(F - (+n.have + +n.more)) < 0.01 && fin.kp && fin.kp[0] + fin.kp[1] > 0, { F, kp: fin && fin.kp }]);
      if (S.multiOnTrack) { const o = S.multiOnTrack({ key: 'nhl:88', sport: 'nhl' }, rec, { game: G, here: true }); T(`L4 NHL 2-2, ${m}:00 of the 3rd: the games list's row is on track for the same final`, () => [o && Math.abs(o.a + o.h - (+n.have + +n.more)) < 0.01, o]); }
      else check(`L4 NHL 2-2, ${m}:00: multiOnTrack not in this copy`, false);
    }
    // guard: not level — no floor anywhere
    const G = { ...g(3, 0), homeTeamScore: 3 }; Object.assign(S.cur, { game: G });
    const t = S.trackPick(rec.pred.team_picks[0], false, rec, G);
    T('L2/L4 (guard) 2-3 in the 3rd: no floor — no kp, the walk\'s own rest', () => [t && t.nums && !(+t.nums.kp > 0) && +t.nums.more < 1, t && t.nums]);
  } catch (e) { check(`the block (the NHL level floor) ran on this copy`, false, String(e && e.stack || e).split('\n').slice(0, 2).join(' | ')); }

  // ================= the "rules" review — Real's reads under a refused kind (F1, F2) and in a hidden tab (F5)
  try {
    const RJ = (status, body = {}) => ({ status, ok: status >= 200 && status < 300, headers: { get: k => (k === 'content-type' ? 'application/json' : null) }, json: async () => body });
    const within = (p, ms) => Promise.race([p, new Promise(r => setTimeout(() => r('__hung'), ms))]);
    const win = { Response: class { json() { return Promise.resolve({}); } }, location: { reload() {} }, addEventListener() {} };
    const perf = () => Object.defineProperty(globalThis, 'performance', { configurable: true, writable: true, value: { now: () => 0, timeOrigin: Date.now(), getEntriesByType: t => (t === 'navigation' ? [{ type: 'navigation' }] : []) } });
    perf();
    await TA('F1 a reading paused while its read of a kind is retried after a 429 holds no one: the game on screen\'s box read is answered within 3 s (the reading still paused)', async () => {
      const calls = []; let gate = null, first = true;
      const S = load(['realGetRaw', 'wrappedFetch', 'RUN_GATES'], {}, { win, doc: { hidden: false, readyState: 'interactive', addEventListener() {} }, setTimeout: (fn, ms) => (ms >= 8000 ? 0 : setTimeout(fn, Math.min(ms, 5))),
        fetch: async url => { url = String(url); if (/livefeed/.test(url)) return RJ(200, {}); calls.push(url.replace('https://web.realapp.com', '')); if (first && /stats/.test(url)) { first = false; gate.paused = true; return RJ(429); } return RJ(200, { ok: 1 }); } });
      await S.wrappedFetch('https://web.realapp.com/livefeed/all/feed', { headers: { 'real-request-token': 'tok' } });
      const ctl = new AbortController(); gate = { paused: false, onScreen: () => true }; S.RUN_GATES.set(ctl.signal, gate);
      S.realGetRaw('/games/1/sport/nba/stats', { signal: ctl.signal }).catch(() => null);
      await new Promise(r => setTimeout(r, 200));
      const b = await within(S.realGetRaw('/games/2/sport/nba/stats'), 3000);
      return [b && b.ok === 1 && gate.paused, { b, calls, paused: gate.paused }];
    });
    await TA('F2 a list game\'s box kind held after its give-up: the game on screen\'s box after a score (readLiveBox0) goes at once, and still sends its answer to the kind', async () => {
      const calls = [];
      const S = load(['realGetRaw', 'wrappedFetch', 'cur', 'readLiveBox0'], {}, { win, doc: { hidden: false, readyState: 'interactive', addEventListener() {} }, setTimeout: (fn, ms) => (ms >= 8000 && ms !== 15000 ? 0 : setTimeout(fn, Math.min(ms, 5))),
        fetch: async url => { url = String(url); if (/livefeed/.test(url)) return RJ(200, {}); calls.push(url.replace('https://web.realapp.com', '')); if (/games\/1\//.test(url)) return RJ(429); return RJ(200, { stats: {}, playerBoxScores: [], gameBoxScore: { periods: [], teamBoxScores: [] } }); } });
      await S.wrappedFetch('https://web.realapp.com/livefeed/all/feed', { headers: { 'real-request-token': 'tok' } });
      await within(S.realGetRaw('/games/1/sport/nba/stats'), 3000); // (refused 4 times → given up: the kind held 15 s)
      const g = { id: 2, sport: 'nba', status: 'inprogress', period: 2, periodName: '2nd', timeRemainingMinutes: 5, timeRemainingSeconds: 0, awayTeamScore: 40, homeTeamScore: 38, awayTeamId: 1, homeTeamId: 2, awayTeam: { key: 'A' }, homeTeam: { key: 'H' } };
      Object.assign(S.cur, { key: 'nba:2', watch: { sport: 'nba', id: 2 }, game: g, sport: 'nba' });
      const n0 = calls.length, t0 = Date.now(); await within(S.readLiveBox0({ sport: 'nba', id: 2 }, () => true).catch(() => null), 3000);
      const sent = calls.slice(n0).includes('/games/2/sport/nba/stats');
      const later = await within(S.realGetRaw('/games/3/sport/nba/stats'), 3000); // (the kind's answer came: the hold is over for everyone)
      return [sent && Date.now() - t0 < 2500 && later && !('__hung' === later), { sent, ms: Date.now() - t0, later, calls: calls.slice(n0) }];
    });
    // F5 — a stand-in clock whose timers fire only on whole seconds (a hidden tab): 2 reads a second, as 1.70.4; in front no gap under 110 ms
    const sends = async hidden => {
      const at = [], cl = s => (hidden ? Math.ceil((Date.now() + Math.max(1, s)) / 1000) * 1000 - Date.now() : s);
      const S = load(['realGetRaw', 'wrappedFetch'], {}, { win, doc: { hidden, readyState: 'interactive', addEventListener() {} }, setTimeout: (fn, ms) => (ms >= 8000 ? 0 : setTimeout(fn, cl(ms))),
        fetch: async url => { url = String(url); if (/livefeed/.test(url)) return RJ(200, {}); at.push(Date.now()); return RJ(200, { ok: 1 }); } });
      await S.wrappedFetch('https://web.realapp.com/livefeed/all/feed', { headers: { 'real-request-token': 'tok' } });
      await new Promise(r => setTimeout(r, hidden ? 1000 - (Date.now() % 1000) + 30 : 10));
      const t0 = Date.now(); await Promise.all(Array.from({ length: 6 }, (_, i) => within(S.realGetRaw(`/teams/${i}/sport/nba/schedule?season=2026`), 9000)));
      return { at: at.map(x => x - t0), ms: Date.now() - t0 };
    };
    const hid = await sends(true), front = await sends(false);
    T('F5 a hidden tab (timers on whole seconds): six reads gathered in about 3 s, two a second — the second wait never halves it', () => [hid.at.length === 6 && hid.ms < 3700, hid]);
    T('F5 (guard) in front: never two reads under 110 ms apart', () => { const gaps = front.at.slice(1).map((x, i) => x - front.at[i]); return [front.at.length === 6 && gaps.every(g => g >= 110), { gaps }]; });
  } catch (e) { check(`the block (Real's reads under a refused kind (F1, F2) and in a hidden tab (F5)) ran on this copy`, false, String(e && e.stack || e).split('\n').slice(0, 2).join(' | ')); }

  // ================= second round (the re-reviews)
  // R1 — the REAL save path: readingSteps with the stand-in Claude, the stored pred: key read back
  for (const sp of ['nhl', 'nfl', 'ncaam']) for (const live of [false, true]) {
    await TA(`R1 ${sp === 'ncaam' ? '(guard) ' : ''}${sp} ${live ? 'in play' : 'pre-game'}: readingSteps' own save — ${sp === 'ncaam' ? 'basketball keeps claude_points / model_points in pred (no mq)' : 'no blend key inside the stored pred, its figures in mq beside it'}`, async () => {
      const store = { settings: { ...settings } }, sink = [];
      const S = load(['readingSteps', 'cur'], store, { claude: stand(sink, { sport: sp }), fetch: realStub(sp), win: { XMLHttpRequest: class { open() {} setRequestHeader() {} send() {} } }, setTimeout: (fn, ms) => (ms >= 8000 ? 0 : setTimeout(fn, Math.min(ms, 3))) });
      const LG = { ...LIVE_G, ncaam: { period: 2, periodName: '2nd', timeRemainingMinutes: 8, timeRemainingSeconds: 0, awayTeamScore: 50, homeTeamScore: 55 } };
      const d = mkD(sp, live ? { live: true, game: LG[sp] } : {}); d.label = 'AWY @ HOM';
      await S.readingSteps({ target: { id: 1, sport: sp }, kind: live ? 'live' : 'pre', game: d.game, data: d, predsThen: {}, opts: {}, signal: new AbortController().signal, onStep: () => {}, myKey: `${sp}:1`, readAt: Date.now(), atHalf: false, bg: true, label: 'AWY @ HOM' });
      const k = Object.keys(store).find(x => x.startsWith('pred:')), rec = k && store[k], t = JSON.stringify((rec && rec.pred) || {});
      if (sp === 'ncaam') return [!!rec && /"claude_points"/.test(t) && /"model_points"/.test(t) && !rec.mq, { k, mq: rec && rec.mq }];
      return [!!rec && !BLEND_KEYS.test(t) && rec.mq && Number.isFinite(+rec.mq.model?.total) && Number.isFinite(+rec.mq.claude?.away), { k, key: (t.match(BLEND_KEYS) || [''])[0], mq: rec && rec.mq }];
    });
  }
  // R2 — slimOld: the ordinary slim keeps mq, the deep one lets it go
  T('R2 an old NHL reading slimmed keeps its blend (blendOf, rawProbOf) — the deep slim lets it go', () => {
    const now = Date.now(), store = { settings: { ...settings } }, S = load(['slimOld', '~blendOf', '~rawProbOf'], store);
    const mk = () => ({ at: now - 60 * 864e5, kind: 'pre', sport: 'nhl', gen: { team: [], props: [] }, sections: ['x'], pred: { projected_points: { away: 2.9, home: 3.1 }, market_reads: [{ market: 'Both teams to score', probability: 64 }], team_picks: [], player_props: [], player_projections: [] }, mq: { v: 1, model: { away: 3.2, home: 2.4, total: 5.6, weight: 0.5, quiet: 1 }, claude: { away: 2.6, home: 3.4 }, r: [[0, 60]] }, graded: { at: now - 40 * 864e5, learned: 1, learn: { sv: 1 } } });
    store['pred:nhl:5'] = mk(); store['pred:nhl:6'] = mk();
    S.slimOld('pred:nhl:5', store['pred:nhl:5'], now, { force: true }); S.slimOld('pred:nhl:6', store['pred:nhl:6'], now, { force: true, deep: true });
    const a = store['pred:nhl:5'], b = store['pred:nhl:6'];
    return [a.slim && !a.gen && S.blendOf(a).model?.total === 5.6 && +S.rawProbOf(a, a.pred.market_reads[0]) === 60 && b.slim && b.slim.d && !S.blendOf(b).model, { a: [!!a.slim, a.mq], b: [!!b.slim, b.mq] }];
  });
  // R3 — two retries of one paused run: when the first ends, the second still holds no one
  {
    const RJ = (status, body = {}) => ({ status, ok: status >= 200 && status < 300, headers: { get: k => (k === 'content-type' ? 'application/json' : null) }, json: async () => body });
    const within = (p, ms) => Promise.race([p, new Promise(r => setTimeout(() => r('__hung'), ms))]);
    await TA('R3 two reads of one paused reading retried after a 429: when one ends, a read of that kind with no reading is still answered within 3 s', async () => {
      let gate = null; const n = {};
      const S = load(['realGetRaw', 'wrappedFetch', 'RUN_GATES'], {}, { win: { Response: class { json() { return Promise.resolve({}); } }, location: { reload() {} }, addEventListener() {} }, doc: { hidden: false, readyState: 'interactive', addEventListener() {} }, setTimeout: (fn, ms) => (ms >= 8000 ? 0 : setTimeout(fn, Math.min(ms, 5))),
        fetch: async url => { url = String(url); if (/livefeed/.test(url)) return RJ(200, {}); const p = url.replace('https://web.realapp.com', ''), k = (n[p] = (n[p] || 0) + 1);
          if (/teams\/1\//.test(p)) { if (k === 1) { await new Promise(r => setTimeout(r, 40)); return RJ(429); } gate.paused = true; await new Promise(r => setTimeout(r, 100)); return RJ(500); }
          if (/teams\/2\//.test(p)) { if (k === 1) { await new Promise(r => setTimeout(r, 45)); return RJ(429); } return RJ(200, { ok: 2 }); }
          return RJ(200, { ok: 1 }); } });
      await S.wrappedFetch('https://web.realapp.com/livefeed/all/feed', { headers: { 'real-request-token': 'tok' } });
      const ctl = new AbortController(); gate = { paused: false, onScreen: () => true }; S.RUN_GATES.set(ctl.signal, gate);
      const r1 = S.realGetRaw('/teams/1/sport/nba/schedule', { signal: ctl.signal }).catch(e => 'err'); S.realGetRaw('/teams/2/sport/nba/schedule', { signal: ctl.signal }).catch(() => null);
      await within(r1, 3000);
      const b = await within(S.realGetRaw('/teams/3/sport/nba/schedule'), 3000); gate.paused = false;
      return [b && b.ok === 1, { b }];
    });
  }
  // R4 — the floor's whole rest held: 60 s later still 5.00
  {
    const S = load(['cur', 'trackPick', 'kpOf0', 'bandOf', 'projLive'], { settings: { minConf: 60 } });
    const G = { id: 88, sport: 'nhl', season: 2026, seasonType: 'regularseason', status: 'inprogress', awayTeamId: 1, homeTeamId: 2, awayTeam: { id: 1, key: 'NYR' }, homeTeam: { id: 2, key: 'BOS' }, period: 3, periodName: '3rd', timeRemainingMinutes: 3, timeRemainingSeconds: 0, awayTeamScore: 2, homeTeamScore: 2 };
    const rec = { at: Date.now() - 3600e3, sport: 'nhl', kind: 'pre', names: { a: ['NYR'], h: ['BOS'] }, pred: { projected_points: { away: 2.9, home: 3.1 }, winner: { team: 'BOS', win_probability: 54 }, period_points: [], team_picks: [{ market: 'Total Goals', pick: 'Under 5.5', confidence: 70, team: 'game', counts: 'score' }], player_props: [] } };
    Object.assign(S.cur, { sport: 'nhl', game: G, key: 'nhl:88', watch: { sport: 'nhl', id: 88 }, preds: { pre: rec }, data: rec, liveBox: null, liveTeamBox: null, livePeriods: null, liveInjuries: null });
    const t = S.trackPick(rec.pred.team_picks[0], false, rec, G), n = t && t.nums;
    const at60 = n ? +n.have + S.kpOf0(n) + (+n.more - S.kpOf0(n)) * Math.max(0, n.secs - 60) / n.secs : NaN;
    const bd = n ? S.bandOf(n) : null, lv = S.projLive(rec, rec.pred), f = lv && lv.fin;
    T('R4 NHL 2-2, 3:00 of the 3rd: 60 s later the ticker still says 5.00 (have + 1 while level, as a redraw); the range holds it, the Projections tab\'s Final and its held part agree', () => [n && Math.abs(at60 - 5) < 1e-9 && (!bd || (bd[0] <= 5 && bd[1] >= 5)) && f && Math.abs(f.have[0] + f.have[1] + f.kp[0] + f.kp[1] - 5) < 0.01, { at60, kp: n && n.kp, bd, fkp: f && f.kp }]);
  }
  done();
})();
