// 1.66 (c) — zero delay on a score or a pause, and every other delay in reading and updating cut by 40% (the user, Dec 16 2026: "Also,
// there is a delay when there is a score in the game or a pause. There needs to be zero delay for this. Finally, find anything else in the
// panel with a delay and reduce it by 40%—for data reading and updating only."). Made-up fixtures; a stand-in Real store and a stand-in
// Real (GET only, answered locally).
//   node tests/v166c_unit.js            (RP_FILE=<another copy of the script> runs it against that copy)
'use strict';
process.env.TZ = 'UTC';
const fs = require('fs'), path = require('path');
const { load: load0, check, done } = require('./_script');
const FILE = process.env.RP_FILE || undefined;
const SRC = fs.readFileSync(FILE || path.join(__dirname, '..', 'real-predictor.user.js'), 'utf8');
const load = (names, store, o = {}) => load0(names, store, { ...o, ...(FILE ? { file: FILE } : {}) });
const sleep = ms => new Promise(r => setTimeout(r, ms));
const XHR = { XMLHttpRequest: class { open() {} setRequestHeader() {} send() {} } };

// ---- a stand-in of Real's page: webpack's chunk array, a module holding the GameStore (AddGames takes the socket's pushes) ----
function realPage() {
  // (a class, as Real's: its methods on the prototype — the wrap's review: prototype methods only, an own field never touched)
  class Store { constructor() { this.map = {}; } AddGames(o) { for (const g of o.games) { const k = `${g.sport}_${g.id}`; this.map[k] = Object.assign(this.map[k] || {}, g); } } GetGame(o) { return this.map[`${o.sport}_${o.gameId}`] || null; } }
  const GameStore = new Store();
  const req = id => (String(id) === '46367' ? { Z: GameStore } : {});
  req.m = { 101() {}, 46367() { /* class GameStore { AddGames GetGame } */ } };
  return { GameStore, chunk: { push(c) { try { c[2](req); } catch { /* */ } return 1; } } };
}
const ID = 77;
const GAME = (a, h, m = 6, s = 0, more = {}) => ({ id: ID, sport: 'nba', status: 'inprogress', isClosed: false, period: 3, periodName: '3rd', timeRemainingMinutes: m, timeRemainingSeconds: s, awayTeamScore: a, homeTeamScore: h, awayTeamId: 1, homeTeamId: 2, awayTeam: { id: 1, key: 'BOS', name: 'Celtics' }, homeTeam: { id: 2, key: 'NYK', name: 'Knicks' }, dateTime: new Date(Date.now() - 5400e3).toISOString(), ...more });
const NAMES = { a: ['BOS', 'Celtics', 'Boston', 'Boston Celtics'], h: ['NYK', 'Knicks', 'New York', 'New York Knicks'] };
const TOTAL = { market: 'Total Points', pick: 'Over 210.5', confidence: 70, team: 'game', counts: 'score', reason: 'r', against: 'a', risk: 'x', risk_clear: 70 };
const PROP = { player: 'Jalen Brunson', market: 'Points', line: '24.5', pick: 'over', projection: 27, range_low: 20, range_high: 33, confidence: 70, reason: 'r', against: 'a', risk: 'x', risk_clear: 70 };
const recOf = (sport = 'nba') => ({ at: Date.now() - 120000, kind: 'live', sport, label: 'BOS @ NYK', names: NAMES, bar: 60, frac: 0.5, fracRaw: 0.5, live: { away: 60, home: 58, period: '3rd', pnum: 3, clock: '9:00' },
  pred: { projected_points: { away: 108, home: 106 }, team_picks: [{ ...TOTAL }], player_props: [{ ...PROP }], player_projections: [], team_stats: [], period_points: [] } });

(async () => {
  // ==================================================================================================================================
  // §1 A score Real's store pushes: in the panel's game, and every line built on the score priced with it, in the same task
  // ==================================================================================================================================
  {
    const page = realPage(), intervals = [];
    const S = load(['cur', 'view', 'trackPick', 'settings', 'storeGame'], { settings: { minConf: 60, apiKey: 'sk-ant-test', auto: false, learn: false } },
      { win: { ...XHR, webpackChunk_real: page.chunk }, setInterval: (fn, ms) => { intervals.push({ fn, ms }); return intervals.length; } });
    const look = intervals.find(x => /realGameStore\(\)/.test(String(x.fn)) && /storeGame/.test(String(x.fn)));
    check('(guard) the store\'s look is an interval of its own', !!look, intervals.map(x => x.ms).join(','));
    check('the store looked at every 300 ms as the fallback (half a second before — the user\'s 40%)', look && look.ms === 300, look && look.ms);
    const rec = recOf();
    page.GameStore.AddGames({ games: [GAME(60, 58, 6, 0)] });
    Object.assign(S.cur, { key: `nba:${ID}`, gameId: ID, sport: 'nba', watch: { id: ID, sport: 'nba' }, game: GAME(60, 58, 6, 0), gameAt: Date.now(), data: rec, preds: { pre: null, live: rec, half: null, live2: null }, phase: 'done' });
    S.view.open = true;
    if (look) { look.fn(); page.GameStore.AddGames({ games: [{ id: ID, sport: 'nba', timeRemainingMinutes: 5, timeRemainingSeconds: 59 }] }); look.fn(); } // (the first look found the store; the clock moving: a sighting)
    const price = () => { const st = S.trackPick(S.cur.data.pred.team_picks[0], false, S.cur.data, S.cur.game, null); return st ? st.p : null; };
    const p0 = price();
    // a basket pushed through the store's own AddGames — no look of the panel's run since
    page.GameStore.AddGames({ games: [{ id: ID, sport: 'nba', homeTeamScore: 61 }] });
    await Promise.resolve(); await Promise.resolve();
    const p1 = price();
    check('§1 a basket pushed into Real\'s store is in the panel\'s game in the same task (a microtask: the wrap on the store\'s AddGames) — no wait for the next look',
      S.cur.game && +S.cur.game.homeTeamScore === 61, S.cur.game && `${S.cur.game.awayTeamScore}-${S.cur.game.homeTeamScore}`);
    check('…the total built on the score priced with it at once (trackPick on the panel\'s game)', p0 != null && p1 != null && p1 > p0, [p0, p1]);
    // Real's call goes through untouched: its own answer, its own map
    const r = page.GameStore.AddGames({ games: [{ id: ID, sport: 'nba', awayTeamScore: 62 }] });
    check('…the wrap hands Real\'s call through as it was (the store updated, its answer returned)', r === undefined && page.GameStore.map[`nba_${ID}`].awayTeamScore === 62);
    check('…a Get is never wrapped (GetGame stays Real\'s own)', /GetGame\(o\) \{/.test(String(page.GameStore.GetGame)));
    await Promise.resolve(); await Promise.resolve();
    check('…the next push at once too', +S.cur.game.awayTeamScore === 62, S.cur.game.awayTeamScore);
  }
  // ---- §1b the delay measured: pushes at random moments, the time to the price changing (real timers, the store look running) ----
  {
    const page = realPage(), ticks = [];
    const S = load(['cur', 'view', 'trackPick', 'settings'], { settings: { minConf: 60, apiKey: 'sk-ant-test', auto: false, learn: false } },
      { win: { ...XHR, webpackChunk_real: page.chunk }, setInterval: (fn, ms) => { if (/realGameStore\(\)/.test(String(fn)) && /storeGame/.test(String(fn))) { const t = setInterval(fn, ms); ticks.push(t); return t; } return 0; } });
    const rec = recOf();
    page.GameStore.AddGames({ games: [GAME(60, 58, 6, 0)] });
    Object.assign(S.cur, { key: `nba:${ID}`, gameId: ID, sport: 'nba', watch: { id: ID, sport: 'nba' }, game: GAME(60, 58, 6, 0), gameAt: Date.now(), data: rec, preds: { pre: null, live: rec, half: null, live2: null }, phase: 'done' });
    S.view.open = true;
    await sleep(700); page.GameStore.AddGames({ games: [{ id: ID, sport: 'nba', timeRemainingMinutes: 5, timeRemainingSeconds: 59 }] }); await sleep(700);
    const price = () => { const st = S.trackPick(S.cur.data.pred.team_picks[0], false, S.cur.data, S.cur.game, null); return st ? st.p : null; };
    const delays = [], turns = [];
    let h = 58;
    for (let i = 0; i < 12; i++) {
      await sleep(37 + ((i * 131) % 400)); // (a push at a moment the look doesn't know)
      const p0 = price(), t0 = process.hrtime.bigint(); h += 2;
      page.GameStore.AddGames({ games: [{ id: ID, sport: 'nba', homeTeamScore: h }] });
      let ms = null, n = 0;
      while (Number(process.hrtime.bigint() - t0) / 1e6 < 1500) { if (+S.cur.game.homeTeamScore === h && price() !== p0) { ms = Number(process.hrtime.bigint() - t0) / 1e6; break; } await new Promise(r => setImmediate(r)); n++; } // (up to 1.5 s: the build before shows it at its next look)
      delays.push(ms == null ? 9999 : ms); turns.push(ms == null ? 9999 : n);
    }
    for (const t of ticks) clearInterval(t);
    const avg = delays.reduce((a, b) => a + b, 0) / delays.length, max = Math.max(...delays);
    console.log(`      measured: a score pushed into Real's store → the total's price changed: average ${avg.toFixed(1)} ms, most ${max.toFixed(1)} ms (${delays.map(x => x.toFixed(1)).join(', ')}); turns of the event loop: ${turns.join(', ')}`);
    // (1.70.0: counted in turns of the event loop, not milliseconds — the price is worked out in the push's own microtask, so it has moved
    //  by the first turn after it on any machine; a wall-clock 5 ms failed whenever the machine was busy — the unit tests side by side, a
    //  push once took 5.4 ms with every other one under 3 —, and 1.65.2's look every half second takes hundreds of turns)
    check('§1b measured over 12 pushes at random moments: the price moves by the first turn of the event loop after the push every time — no timer waited for (1.65.2: up to the next half-second look — about 250 ms on average)', Math.max(...turns) <= 1, { turns, avg: +avg.toFixed(1), max: +max.toFixed(1) });
  }
  // ---- §1c beside the page: the listener in Real's page wraps the store as well and sends at once ----
  {
    const pa = (/function pageAgent\(NS, API\) \{[\s\S]*?\n {2}\}\n/.exec(SRC) || [''])[0];
    check('§1c the listener in Real\'s page (pageAgent): the store\'s update methods wrapped once found, each one looking at the watched game at once; the look every 300 ms as the fallback',
      /hookStore\(v\)/.test(pa) && /watchLook = look; watchT = setInterval\(look, 300\); look\(\);/.test(pa) && /const kick = \(\) => \{ if \(!watchLook \|\| hookDue \|\| inLook\) return;/.test(pa) && !/\}, 500\); return; \}/.test(pa));
  }
  // ==================================================================================================================================
  // §3 A pause: a store that sends its clock every second has stopped once its next second is 0.8 s late (DENSE_T1 1.8 s — its review)
  // ==================================================================================================================================
  {
    const S = load(['cur', 'noteObs', 'clockNow', 'clockObs'], { settings: { minConf: 60 } });
    const T = Date.now();
    const Gm = left => ({ id: 5, sport: 'nba', status: 'inprogress', period: 3, periodName: '3rd', timeRemainingMinutes: Math.floor(left / 60), timeRemainingSeconds: left % 60, awayTeamScore: 60, homeTeamScore: 58 });
    Object.assign(S.cur, { key: 'nba:5', sport: 'nba', game: Gm(360) });
    for (let k = 0; k <= 8; k++) S.noteObs(Gm(368 - k), T - 8000 + k * 1000, 'store');
    const c0 = S.clockNow(T + 500), c1 = S.clockNow(T + 1900), c2 = S.clockNow(T + 10000);
    check('§3 Real\'s store sending its clock every second: it runs at the real second between pushes', !!c0 && c0.dense && c0.running && Math.abs(c0.left - 359.5) < 0.01, c0);
    check('…and is stopped 1.8 s after its last push (its next second 0.8 s late) — 3 s before: a pause shown 1.2 s sooner', !!c1 && !c1.running && c1.stopped && Math.abs(c1.left - 358.2) < 0.01, c1);
    check('…held there', !!c2 && c2.stopped && Math.abs(c2.left - 358.2) < 0.01, c2);
  }
  // ==================================================================================================================================
  // §4 The box at once on a score (every team sport), never two at once; the scorer's credit read again 4.8 s on where a score is an event
  // ==================================================================================================================================
  {
    const queue = [];
    const fakeSet = (fn, ms = 0) => { if (ms < 1000) return setTimeout(fn, Math.min(ms, 3)); const t = { __fake: true, fn, ms, cleared: false }; queue.push(t); return t; };
    const realClear = clearTimeout; global.clearTimeout = t => { if (t && t.__fake) t.cleared = true; else realClear(t); };
    const panel = async (sport, o = {}) => {
      const st = { game: GAME(60, 58, 6, 0, { sport }), reads: [], methods: [], hold: null };
      const fetch = async (url, init = {}) => {
        const p = new URL(url).pathname; st.reads.push(p); st.methods.push(String(init.method || 'GET').toUpperCase());
        if (/\/stats$/.test(p) && st.hold) await st.hold;
        const body = /\/light$/.test(p) ? { game: { ...st.game } } : /\/stats$/.test(p) ? { playerBoxScores: [], gameBoxScore: { periods: [], teamBoxScores: [] }, stats: { injuries: [] } } : {};
        return { status: 200, ok: true, headers: { get: () => null }, json: async () => body, text: async () => JSON.stringify(body), clone() { return this; } };
      };
      const S = load(['storeGame', 'cur', 'view', 'wrappedFetch', 'boxSoon', '~boxReadP', 'BOX_SOON_MS', 'BOX_EVENT'], { settings: { minConf: 60, apiKey: 'sk-ant-test', auto: false, learn: false } }, { fetch, setTimeout: fakeSet, win: XHR });
      await S.wrappedFetch('https://web.realapp.com/livefeed/all/feed', { headers: { 'real-request-token': 'dummy' } });
      st.reads.length = 0; st.methods.length = 0;
      const rec = recOf(sport);
      Object.assign(S.cur, { key: `${sport}:${ID}`, gameId: ID, sport, watch: { id: ID, sport }, game: { ...st.game }, gameAt: Date.now(), data: rec, preds: { pre: null, live: rec, half: null, live2: null }, liveBox: [], livePeriods: [], liveTeamBox: [], liveInjuries: [], boxAt: Date.now() - (o.boxAge ?? 5000), phase: 'done' });
      S.st = st;
      S.storeGame({ ...st.game }); S.storeGame({ ...st.game, timeRemainingSeconds: 0, timeRemainingMinutes: 5, clockDecimal: null }); // (the store's first look, then a sighting)
      return S;
    };
    const stats = S => S.st.reads.filter(p => /\/stats$/.test(p)).length;
    { // basketball: a basket, the box read 5 s ago
      const S = await panel('nba'); queue.length = 0;
      S.storeGame({ ...S.cur.game, homeTeamScore: 60 });
      await sleep(30);
      check('§4 basketball: a basket pushed by the store reads Real\'s box at once — the box 5 s old (1.65.2: none — the minute\'s read stayed)', stats(S) === 1 && S.st.methods.every(m => m === 'GET'), S.st.reads);
      check('…no second read waiting for it (a basket is no event: its box has it)', !queue.some(t => !t.cleared && /boxSoonFire/.test(String(t.fn))), queue.map(t => t.ms));
    }
    { // hockey: a goal — the box at once, and once more 4.8 s on for the scorer's credit
      const S = await panel('nhl'); queue.length = 0;
      S.storeGame({ ...S.cur.game, homeTeamScore: 59 });
      await sleep(30);
      const due = queue.filter(t => !t.cleared && /boxSoonFire/.test(String(t.fn)));
      check('§4b hockey: a goal reads the box at once (1.65.2: ~8 s on, and only once the box was 30 s old)', stats(S) === 1, S.st.reads);
      check('…and once more 4.8 s after the goal for the scorer\'s credit (1.29\'s 8 s cut by the user\'s 40%)', due.length === 1 && Math.abs(due[0].ms - 4800) < 200 && S.BOX_SOON_MS === 4800, due.map(t => t.ms));
      // (1.70.12 (l): at most one box read in 3 s whatever asks — the 4.8 s timer fires with the clock 4.8 s on, as it does in the page)
      { const realNow = Date.now; Date.now = () => realNow() + 4800; try { if (due.length) { due[0].cleared = true; due[0].fn(); await sleep(30); } } finally { Date.now = realNow; } }
      check('…which reads it again', stats(S) === 2, S.st.reads);
    }
    { // never two at once: a second score while the first one's read is under way — one more read, 6 s after the first began (its review)
      const S = await panel('nba'); let free; S.st.hold = new Promise(r => { free = r; }); queue.length = 0;
      S.storeGame({ ...S.cur.game, homeTeamScore: 60 }); await sleep(20);
      S.storeGame({ ...S.cur.game, homeTeamScore: 61 }); await sleep(20);
      check('§4c a second basket while the first one\'s box read is under way: no second read at once (never two at once)', stats(S) === 1, S.st.reads);
      S.st.hold = null; free(); await sleep(60);
      const gap = queue.filter(t => !t.cleared && t.ms >= 2000 && t.ms <= 3000); // (1.70.12 (l): BOX_SCORE_GAP 6 s → 3 s — one number for every box read of the game on screen)
      check('…once it lands, one more set for 3 s after the first began (its review: at most one box read in 3 s a game since 1.70.12 (l), 6 s before — the one under way began before the second basket)', stats(S) === 1 && gap.length === 1, [S.st.reads, queue.filter(t => !t.cleared).map(t => t.ms)]);
      const realNow = Date.now; Date.now = () => realNow() + 6100;
      try { if (gap.length) { gap[0].cleared = true; gap[0].fn(); } await sleep(30); } finally { Date.now = realNow; }
      check('…which reads it then', stats(S) === 2, S.st.reads);
      S.storeGame({ ...S.cur.game, timeRemainingMinutes: 4 }); await sleep(30);
      check('…the clock moving on reads nothing', stats(S) === 2, S.st.reads);
    }
    { // nothing on screen reads the box: no read
      const S = await panel('nba'); S.cur.data.pred.player_props = []; S.cur.data.pred.team_picks = []; S.st.reads.length = 0;
      S.storeGame({ ...S.cur.game, homeTeamScore: 60 }); await sleep(30);
      check('§4d (guard) nothing on screen reads the box (no props, part or team picks, no lines of its own): no read', stats(S) === 0, S.st.reads);
    }
    global.clearTimeout = realClear;
  }
  // ==================================================================================================================================
  // §5 Every other delay in reading and updating cut by 40% — and what isn't: Claude's calls, backoffs, give-ups, the pool's 2 at a time
  // ==================================================================================================================================
  {
    const intervals = [];
    const names = ['BOX_FAST_MS', 'CLOCK_READ_MS', 'PROJ_GAP', 'BGL_EVERY', 'BGL_D2_EVERY', 'BGL_PRE_EVERY', 'BGL_TICK', 'CHAT_POLL_MS', 'LN_GAP', 'RA_GAP', 'RA_LIVE', 'RA_PRE', 'FL_TURN', 'BOOK_EVERY', 'EXT_EVERY', 'EXT_TIMEOUT', 'EXT_REST',
      'KALSHI_EVERY', 'KALSHI_BREAK', 'KALSHI_PRE', 'KALSHI_BACK', 'KALSHI_GIVE', 'PJ_EVERY', 'END_SOON_MS', 'END_BOX_MS', 'DEEP', 'READ_MAX', 'READ_LIMIT', 'FL_GAP', 'RA_RETRY', 'DENSE_T1', 'ML_RETRY', 'BOOK_BACK', 'EXT_FAIL_NEXT', 'bookGap', 'BGL_BACK', 'BGL_D2_BACK', 'BGL_PRE_BACK', 'CLOCK_REST', 'BOX_SCORE_GAP', 'KALSHI_UNREAD', 'KALSHI_MISS'];
    let S = null; try { S = load(names, { settings: { minConf: 60 } }, { setInterval: (fn, ms) => { intervals.push({ fn: String(fn), ms }); return 0; } }); } catch (e) { S = null; console.log('  (not loaded: ' + String(e).slice(0, 120) + ')'); }
    const v = n => { try { return S ? S[n] : undefined; } catch { return undefined; } };
    const cut = { BOX_FAST_MS: 12000, CLOCK_READ_MS: 9000, PROJ_GAP: 27000, BGL_EVERY: 72000, BGL_D2_EVERY: 36000, BGL_PRE_EVERY: 360000, BGL_TICK: 18000, CHAT_POLL_MS: 36000, LN_GAP: 360000, RA_GAP: 33000, RA_LIVE: 72000, RA_PRE: 360000,
      FL_TURN: 12000, BOOK_EVERY: 108000, EXT_EVERY: 3600, KALSHI_EVERY: 1200, KALSHI_BREAK: 3600, KALSHI_PRE: 9000, PJ_EVERY: 12000, END_SOON_MS: 1200, END_BOX_MS: 1800 };
    const bad = Object.entries(cut).filter(([n, x]) => v(n) !== x).map(([n, x]) => `${n} ${v(n)} (want ${x})`);
    check('§5 the reading and updating cadences cut by 40% (the box 20 → 12 s, Real\'s clock read 15 → 9 s, the games you left 2 min / 1 min / 10 min / 30 s → 72 s / 36 s / 6 min / 18 s, the chat a minute → 36 s, the late news 10 → 6 min, Real\'s answers 55 s / 2 min / 10 min → 33 s / 72 s / 6 min, the free look 20 → 12 s, Real\'s line 3 min → 108 s, the outside clocks 6 → 3.6 s, Kalshi 2 / 6 / 15 s → 1.2 / 3.6 / 9 s, …)', !bad.length, bad.join(' · '));
    check('…the pool\'s spacing ~120 ms, a deep reading\'s 210 ms — 1.66.1, the user: "Cut the gap to 120 ms" (kept at 200 / 350 by 1.66.0\'s review until he said so)', /async function throttle\(gap = 120\)/.test(SRC) && /gap = 120\) \{ \/\/ \(1\.28/.test(SRC) && /signal = null, gap = 120 \} = \{\}\)/.test(SRC) && v('DEEP') && v('DEEP').gap === 210);
    check('…NOT cut (its review): the back-offs — the games you left 2 min / 1 min / 10 min a failure doubling, Real\'s clock read a minute after Real didn\'t answer; the box after a score at most one read per 6 s; the Kalshi counts scaled to cover the same time (50 unreadable answers, 34 disagreeing)',
      v('BGL_BACK') === 120000 && v('BGL_D2_BACK') === 60000 && v('BGL_PRE_BACK') === 600000 && v('CLOCK_REST') === 60000 && v('BOX_SCORE_GAP') === 3000 /* (1.70.12 (l): 6 s → 3 s at the user's word, Dec 21 2026 — one number for every box read of the game on screen) */ && v('KALSHI_UNREAD') === 50 && v('KALSHI_MISS') === 34,
      [v('BGL_BACK'), v('BGL_D2_BACK'), v('BGL_PRE_BACK'), v('CLOCK_REST'), v('BOX_SCORE_GAP'), v('KALSHI_UNREAD'), v('KALSHI_MISS')]);
    const iv = re => (intervals.find(x => re.test(x.fn)) || {}).ms;
    const want = [[/liveCheck\(\); \}$/, 36000, 'the live check'], [/chatPoll\(\)/, 9000, 'the chat look'], [/lnTick\(\); mbTick\(\)/, 18011, 'the late news'], [/bglTick\(\); \}$/, 18007, 'the games you left'], [/raTick\(\); \}$/, 18000, 'Real\'s answers'],
      [/flTick\(\); \}$/, 9007, 'the free look'], [/mlTick\(\); \}$/, 18017, 'the games list\'s late news'], [/bookTick\(\); \}$/, 12000, 'Real\'s line in play'], [/extTick\(\)$/, 600, 'the outside clocks\' tick'], [/realGameStore\(\)/, 300, 'the store\'s look'], [/^settlePending$|function settlePending/, 36000, 'the settle round'], [/newsTick/, 2400, 'the results notice'], [/bgWatch/, 3000, 'the background\'s look']];
    const off = want.filter(([re, ms]) => iv(re) !== ms).map(([re, ms, n]) => `${n} ${iv(re)} (want ${ms})`);
    check('…the intervals that drive them: the live check a minute → 36 s, the chat 15 → 9 s, the late news 30 → 18 s, the games you left 30 → 18 s, Real\'s answers 30 → 18 s, the free look 15 → 9 s, the list\'s late news 30 → 18 s, Real\'s line 20 → 12 s, the outside clocks\' tick 1 s → 600 ms, the store\'s look 500 → 300 ms, the settle round a minute → 36 s, the results notice 4 → 2.4 s, the background 5 → 3 s', !off.length, off.join(' · '));
    check('…the board, the combos, the risk folds and the watched lines re-priced every 600 ms / 1.2 s / 600 ms / 600 ms (a second / 2 s before)', /if \(now - lbTickAt < 600\) return;/.test(SRC) && /if \(now - sgpTickAt < 1200\) return;/.test(SRC) && /if \(!force && now - rkTickAt < 600\) return;/.test(SRC) && /if \(!force && now - watchTickAt < 600\) return;/.test(SRC));
    // not cut: Claude's calls and their spacing, backoffs and holds after an error, give-ups, the pool's 2 at a time
    check('…NOT cut: the automatic readings\' 3 minutes, the reviews\' round, the halftime look\'s rules (Claude — the cost rule)', /Date\.now\(\) - lastAutoRun < 180000/.test(SRC) && /setInterval\(gradePending, 180000\);/.test(SRC) && /extra < \(saverOn\(\) \? 0 : 2\)/.test(SRC) && /Date\.now\(\) - \(base\.at \|\| 0\) >= 10 \* 60000/.test(SRC));
    check('…NOT cut: the backoffs and holds (Kalshi\'s 429 steps, a source\'s 5-minute rest, the free look\'s 10 minutes when Real doesn\'t answer, Real\'s answers\' 15-minute retry), the give-ups (8 s, 25 s), the pool\'s 2 at a time',
      JSON.stringify(v('KALSHI_BACK')) === '[5,10,20,40,60]' && v('EXT_REST') === 300000 && v('FL_GAP') === 600000 && v('RA_RETRY') === 900000 && v('EXT_TIMEOUT') === 8000 && v('READ_LIMIT') === 25000 && v('READ_MAX') === 2,
      [v('KALSHI_BACK'), v('EXT_REST'), v('FL_GAP'), v('RA_RETRY'), v('EXT_TIMEOUT'), v('READ_LIMIT'), v('READ_MAX')]);
    const bg = f => { try { return S.bookGap({ failed: f }); } catch { return null; } };
    check('…NOT cut: the waits after a failure — an outside clock\'s next ask 6 s, Real\'s line 6 / 12 minutes after a second / third failed read in a row (its cadence 108 s), the list\'s late news 10 minutes after Real didn\'t answer (its cadence 6)',
      v('EXT_FAIL_NEXT') === 6000 && v('BOOK_BACK') === 180000 && bg(0) === 108000 && bg(1) === 108000 && bg(2) === 360000 && bg(3) === 720000 && bg(9) === 720000 && v('ML_RETRY') === 600000 && /now - \(\+x\.ask \|\| 0\) < ML_RETRY\) continue;/.test(SRC),
      [v('EXT_FAIL_NEXT'), v('BOOK_BACK'), bg(1), bg(2), bg(3), v('ML_RETRY')]);
  }
  done();
})();
