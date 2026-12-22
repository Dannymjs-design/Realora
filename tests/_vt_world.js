// 1.70.12, fix round 2 — a whole-script world on a virtual clock, for v17012r_unit.js: the script (tests/_script.js) against a stand-in
// Real (made-up answers in Real's shapes — nothing captured), its timers run by a virtual clock, every read it sends recorded.
// Run as a child process: node tests/_vt_world.js '<scenario JSON>'   (RP_FILE=<another copy> runs that copy) → one JSON line.
// Scenario: sport, seconds, open (false: folded), openAt (s), scoreEvery (ms, 0: none; a list: over and over), pts, storm [from, to] (s: 429s), only429 (a path
// pattern), leaseOther (another tab holds the game's lease, renewing it), events [[ms, kind, arg]] — kind 'score' ([away, home]: the
// store's score now), 'ws' ([away, home]: a GameStatsUpdated frame of this game whose box is of that score), 'wsr' (a frame of one player's
// row alone), 'page' (Real's own page reads its box: heard, no read of ours), 'fold' / 'open' (the panel), 'gather' (a /stats of the
// game asked as a reading's gathering asks it — realGetRaw), 'hide' (the tab hidden: true / false), 'prd' (a period: { period, periodName }), 'phase' (cur.phase: 'busy' — a
// reading being made — or 'done'), 'skew' / 'stamps' / 'store' / 'leaseOther' (that option from then on).
// (1.72.0, L2) steps: Real's box refreshed in steps, their lengths in ms, over and over ([10000, 10000, 15000]); a list of [from (s), lengths]
// changes them on the way. Each step stamps the players on the floor (onCourtAt — unless stamps: false) by Real's clock, skew ms off this
// one's; pub: how long after its stamp a step is served (ms, over and over). store: 'now' (the score and the clock pushed as they happen),
// 'with' (as at the last step), a number (that many ms behind). first: the first step's time (ms). quiet: true — the clock is only pushed with a score. lat: an answer's ms. settings: more of ⚙'s.
// → steps: [[stamped at, served at, first read at]…].
const fs = require('fs'), path = require('path');
const { load } = require('./_script');
const SC = JSON.parse(process.argv[2] || '{}');
let T = Date.parse('2026-12-21T20:00:00Z'), t0 = T, t0On = false; Date.now = () => T;
const timers = new Map(); let tid = 1e9;
const vSet = (fn, ms, rep) => { const id = ++tid; timers.set(id, { due: T + Math.max(0, +ms || 0), fn, rep: rep ? Math.max(1, +ms || 0) : 0 }); return id; };
const oCT = global.clearTimeout, oCI = global.clearInterval;
global.clearTimeout = id => { if (timers.has(id)) timers.delete(id); else try { oCT(id); } catch { /* not ours */ } };
global.clearInterval = id => { if (timers.has(id)) timers.delete(id); else try { oCI(id); } catch { /* not ours */ } };
const flush = async () => { for (let i = 0; i < 6; i++) await new Promise(r => setImmediate(r)); };
async function advance(to) {
  for (;;) {
    let next = null; for (const [id, t] of timers) if (t.due <= to && (!next || t.due < next[1].due)) next = [id, t];
    if (!next) break;
    T = Math.max(T, next[1].due); const [id, t] = next;
    if (t.rep) t.due = T + t.rep; else timers.delete(id);
    try { t.fn(); } catch { /* a timer's own error */ }
    await flush();
  }
  T = to; await flush();
}
const ID = 77, A = 11, H = 12, SP = SC.sport || 'nba';
let score = [40, 38], clk = 600, boxScore = [40, 38], ctx = null, eph = null;
// (fix round 7: batch — Real's own data in steps of SC.batch ms: what Real serves — the clock, the score, the box — is the game as at the last
//  step; vis holds it. dead [from, to] s: a dead ball, the clock stopped and no score. 'ctx': a stoppage notice in the game's context.)
const vis = { score: score.slice(), clk };
const STEPS = SC.steps ? (Array.isArray(SC.steps[0]) ? SC.steps : [[0, SC.steps]]) : null, stepLog = [], hist = []; let held = null, nextStep = STEPS ? SC.first || STEPS[0][1][0] : Infinity, stepI = 0, stepSet = 0, stopped = null;
const storeAt = () => { if (SC.store === 'with') return held || { score, clk }; if (typeof SC.store === 'number') { const t = T - t0 - SC.store; let h = hist[0]; for (const x of hist) { if (x.at <= t) h = x; else break; } return h || { score, clk }; } return { score, clk }; };
const visNow = () => (STEPS ? (() => { const v = storeAt(); if (!SC.quiet) return v; if (!stopped || stopped.score.join() !== v.score.join()) stopped = { score: v.score.slice(), clk: v.clk }; return stopped; })() : SC.batch ? vis : { score, clk });
/** (L2) Real's box as served now: the last step whose publication has come. */
const boxStep = () => { let b = null; for (const x of stepLog) if (x.pub <= T - t0) b = x; return b; };
const G = () => { const v = visNow(); return { id: ID, sport: SP, status: 'inprogress', isClosed: false, awayTeamScore: v.score[0], homeTeamScore: v.score[1], awayTeamId: A, homeTeamId: H, period: PRD.period, periodName: PRD.periodName, timeRemainingMinutes: Math.floor(v.clk / 60), timeRemainingSeconds: Math.floor(v.clk % 60), context: ctx, additionalInfo: { ephemeralInfo: eph }, dateTime: new Date(T - 3600e3).toISOString() }; };
const PRD = { period: 2, periodName: '2nd' };
const row = (id, tid, pts) => ({ id, teamId: tid, playerId: id * 10, minutes: 10, seconds: 0, player: { firstName: 'P', lastName: `N${id}` }, statValues: [{ label: 'pts', value: String(pts) }, { label: 'pf', value: '1' }] });
const periods = sc => [{ sequence: 1, label: '1st', awayTeamScore: 20, homeTeamScore: 18 }, { sequence: 2, label: '2nd', awayTeamScore: sc[0] - 20, homeTeamScore: sc[1] - 18 }];
const BOX = sc => ({ playerBoxScores: [row(1, A, 4 + Math.max(0, sc[0] - 40)), row(2, H, 6)], gameBoxScore: { periods: periods(sc), teamBoxScores: [{ teamId: A, statValues: [{ label: 'pf', value: '3' }] }, { teamId: H, statValues: [{ label: 'pf', value: '2' }] }] }, stats: { injuries: [] } });
const reads = []; let mode429 = false;
const fetch = async (url, init) => {
  const p = new URL(url).pathname; reads.push({ p, at: T - t0, m: (init && init.method) || 'GET', x: mode429 ? 1 : 0 });
  const st = mode429 && (!SC.only429 || new RegExp(SC.only429).test(p)) ? 429 : 200;
  let body = {};
  if (STEPS && /\/stats$/.test(p)) { const b = boxStep(); body = BOX(b ? b.sc : [40, 38]); if (b) { for (const x of stepLog) if (x.n <= b.n && x.read == null) x.read = T - t0; if (SC.stamps !== false) for (const r of body.playerBoxScores) r.onCourtAt = new Date(t0 + b.at + (SC.skew || 0)).toISOString(); body.playerBoxScores[0].seconds = b.n % 60; } }
  else if (/\/stats$/.test(p)) { if (!SC.boxLag) boxScore = visNow().score.slice(); body = BOX(boxScore); } else if (/\/light$/.test(p)) body = { game: G() };
  if (SC.lat && t0On) await new Promise(r => vSet(r, SC.lat, false));
  return { status: st, ok: st === 200, headers: { get: () => null }, json: async () => body, text: async () => JSON.stringify(body), url };
};
const store = { GetGame: () => (SC.noStore ? null : G()) }; // (noStore: Real's store gives nothing — the panel's own /light reads alone)
const mod = function () { return 'GetGame AddGames'; }; mod.toString = () => 'function(){GetGame;AddGames}';
const req = () => ({ gs: store }); req.m = { 1: mod };
const win = { XMLHttpRequest: class { open() {} setRequestHeader() {} send() {} }, webpackChunk_real: { push: a => { try { a[2](req); } catch { /* not the store */ } } } };
const visF = [], doc = { hidden: false, visibilityState: 'visible', addEventListener: (k, f) => { if (k === 'visibilitychange') visF.push(f); } };
const prop = { player: 'P N1', market: 'Points', line: '10.5', pick: 'over', projection: 12, range_low: 8, range_high: 16, confidence: 70, reason: 'r', against: 'a' };
const recOf = () => ({ at: T - 600000, kind: 'pre', sport: SP, label: 'X @ Y', names: { a: ['X'], h: ['Y'] }, bar: 60, pred: { projected_points: { away: 100, home: 98 }, team_picks: [], player_props: [prop], player_projections: [], team_stats: [], period_points: [] } });
const lsStore = { settings: { minConf: 60, apiKey: 'sk-ant-test', auto: false, learn: false, open: true, ...(SC.settings || {}) } };
const HAS = x => fs.readFileSync(process.env.RP_FILE || path.join(__dirname, '..', 'real-predictor.user.js'), 'utf8').includes(x);
(async () => {
  const S = load(['cur', 'view', 'wrappedFetch', 'realGetRaw', 'wsHeard', '~boxFromPage', '~liveSt', '~lp', ...(HAS('function rhSee(') ? ['~rh'] : [])], lsStore, { file: process.env.RP_FILE, fetch, win, doc, setTimeout: (fn, ms) => vSet(fn, ms, false), setInterval: (fn, ms) => vSet(fn, ms, true) });
  await S.wrappedFetch('https://web.realapp.com/livefeed/all/feed', { headers: { 'real-request-token': 'dummy' } });
  reads.length = 0; t0 = T; t0On = true;
  Object.assign(S.cur, { key: `${SP}:${ID}`, gameId: ID, sport: SP, watch: { id: ID, sport: SP }, game: G(), gameAt: T, data: recOf(), preds: { pre: recOf(), live: null, half: null, live2: null }, liveBox: [], livePeriods: [], liveTeamBox: [], liveInjuries: [], boxAt: T - 30000, phase: 'done' });
  S.view.open = SC.open !== false;
  const lease = () => { lsStore.livePollLease = { [`${SP}:${ID}`]: { t: 'another-tab', at: T } }; };
  if (SC.leaseOther) lease();
  const END = (SC.seconds || 240) * 1000, EV = SC.scoreEvery == null ? 7000 : SC.scoreEvery; let evI = 0; const evN = () => (Array.isArray(EV) ? EV[evI++ % EV.length] : EV);
  const evs = (SC.events || []).map(e => ({ at: e[0], k: e[1], v: e[2] })).sort((a, b) => a.at - b.at);
  let nextScore = evN() || Infinity, side = 0, nextSec = 1000, ei = 0; const leaseW = []; const gathers = [], seen = [], batches = [], boxSeen = []; let bWait = null; let chg = null; const STEP = SC.sample || 1000; // (sample: ms between looks at the panel's score — seen: [changed at, shown at])
  while (T - t0 < END) {
    const due = Math.min(nextSec, nextScore, nextStep, ei < evs.length ? evs[ei].at : Infinity);
    await advance(t0 + due);
    const now = T - t0;
    { const lpp = S.cur.livePeriods; if (Array.isArray(lpp)) { const sa = lpp.reduce((t, r) => t + (+r.awayTeamScore || 0), 0), sh = lpp.reduce((t, r) => t + (+r.homeTeamScore || 0), 0); for (const b of batches) if (!b.shown && b.sc[0] === sa && b.sc[1] === sh) { b.shown = now; } } }
    if (chg && S.cur.game && +S.cur.game.awayTeamScore === chg.a && +S.cur.game.homeTeamScore === chg.h) { seen.push([chg.at, now]); chg = null; }
    { const L = lsStore.livePollLease, e = L && L[`${SP}:${ID}`]; if (e && e.t !== 'another-tab' && (!leaseW.length || leaseW[leaseW.length-1] !== e.at - t0)) leaseW.push(e.at - t0); }
    const dead = SC.dead && now >= SC.dead[0] * 1000 && now < SC.dead[1] * 1000;
    if (now >= nextStep) { while (stepSet + 1 < STEPS.length && now >= STEPS[stepSet + 1][0] * 1000) { stepSet++; stepI = 0; } const L = STEPS[stepSet][1], n = stepLog.length; stepLog.push({ n, at: now, pub: now + (SC.pub ? SC.pub[n % SC.pub.length] : 0), sc: score.slice(), read: null }); held = { score: score.slice(), clk }; nextStep = now + L[++stepI % L.length]; }
    if (now >= nextSec) { nextSec += STEP; if (!dead) clk = Math.max(1, clk - STEP / 1000); if (STEPS && typeof SC.store === 'number') { hist.push({ at: now, score: score.slice(), clk }); if (hist.length > 90) hist.shift(); } if (SC.batch && now % SC.batch === 0) { vis.score = score.slice(); vis.clk = clk; batches.push({ at: now, sc: score.slice() }); } if (SC.leaseOther && now % 20000 === 0) lease(); mode429 = !!SC.storm && now >= SC.storm[0] * 1000 && now < SC.storm[1] * 1000; if (SC.openAt != null && now >= SC.openAt * 1000) S.view.open = true; }
    if (now >= nextScore && dead) nextScore += evN(); // (no score in a dead ball: the next one's turn)
    else if (now >= nextScore) { score[side] += SC.pts || 2; side = 1 - side; nextScore += evN(); if (SC.sample) chg = { at: now, a: score[0], h: score[1] }; }
    while (ei < evs.length && evs[ei].at <= now) {
      const e = evs[ei++];
      if (e.k === 'score') score = e.v.slice();
      else if (e.k === 'ws') S.wsHeard({ playerBoxScores: [row(1, A, 4 + Math.max(0, e.v[0] - 40))], gameBoxScore: { periods: periods(e.v), teamBoxScores: [{ teamId: A, statValues: [] }, { teamId: H, statValues: [] }] } }, T);
      else if (e.k === 'wsr') S.wsHeard({ playerBoxScores: [row(1, A, 4 + Math.max(0, score[0] - 40))] }, T); // (fix round 4: a frame of one player's row alone — no game box)
      else if (e.k === 'page') { const b = boxStep(), x = BOX(b ? b.sc : score); if (b && SC.stamps !== false) for (const r of x.playerBoxScores) r.onCourtAt = new Date(t0 + b.at + (SC.skew || 0)).toISOString(); if (b) x.playerBoxScores[0].seconds = b.n % 60; S.boxFromPage(ID, SP, x, T); }
      else if (e.k === 'fold') S.view.open = false;
      else if (e.k === 'ctx') ctx = e.v; else if (e.k === 'eph') eph = e.v;
      else if (e.k === 'open') S.view.open = true;
      else if (e.k === 'hide') { doc.hidden = !!e.v; doc.visibilityState = e.v ? 'hidden' : 'visible'; for (const f of visF) { try { f({ isTrusted: true }); } catch { /* the page's own */ } } }
      else if (e.k === 'prd') Object.assign(PRD, e.v);
      else if (e.k === 'skew') SC.skew = e.v; else if (e.k === 'stamps') SC.stamps = e.v; else if (e.k === 'store') SC.store = e.v; else if (e.k === 'leaseOther') SC.leaseOther = e.v;
      else if (e.k === 'phase') S.cur.phase = e.v;
      else if (e.k === 'gather') { gathers.push(now); S.realGetRaw(`/games/${ID}/sport/${SP}/stats`).catch(() => {}); }
    }
  }
  process.stdout.write(JSON.stringify({ leaseW, reads, gathers, seen, batches: batches.map(b => [b.at, b.shown == null ? null : b.shown - b.at]), liveSt: S.liveSt ? { rd: S.liveSt.rd, e429: S.liveSt.e429, steps: S.liveSt.steps } : null, lp: S.lp ? { back: S.lp.back, backUntil: S.lp.backUntil - T, lvl: S.lp.lvl } : null, steps: stepLog.map(x => [x.at, x.pub, x.read]), rh: S.rh ? { P: S.rh.P, next: S.rh.next ? S.rh.next - t0 : 0, d: S.rh.d } : null }) + '\n', () => process.exit(0)); // (once written: a long run's line is cut off by an exit before a pipe has taken it)
})().catch(e => { console.log(JSON.stringify({ err: String(e && e.stack) })); process.exit(1); });
