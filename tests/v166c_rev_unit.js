// 1.66 (c) — its review's findings, a check each (each fails on the build before the fixes). Made-up stand-ins of Real's page and of Real
// (GET only, answered locally); no real data.
//   R1  the store wrap's look never kicks itself (a GetGame that calls an update-named method), in the panel and beside the page
//   R2  the wrap never changes Real's own handlers: only update-named prototype methods, never an own (arrow-field) function, never on* /
//       handle* / process*; a non-writable prototype method hooked beside the page too
//   R3  the box after a score: at once, but at most one read in 6 s a game (later scores folded into the one set); the event sports'
//       4.8 s second read kept; a score's read counts as the 12 s tick's; Real not answering rests it a minute
//   R4  the pool's spacing ~120 ms (a deep reading's 210) — 1.66.1, the user: "Cut the gap to 120 ms" (200 / 350 before)
//   R5  the games you left: a failure's back-off on its old base (2 minutes doubling)
//   R6  Real's clock read: a minute's wait after Real didn't answer
//   R7  beside the page: the first score after a watch starts reaches the panel
//   R8  a store clock pushed every second, its pushes a little late: never flashed as stopped (DENSE_T1)
//   R9  a score read waiting for another game's box read: fired for its own game
//   R10 Kalshi's counts that stand for a time scaled with its cadence
//   R11 the texts that named the old numbers
//   node tests/v166c_rev_unit.js        (RP_FILE=<another copy of the script> runs it against that copy — its docs read beside it)
'use strict';
process.env.TZ = 'UTC';
const fs = require('fs'), path = require('path'), vm = require('vm');
const { load: load0, check, done } = require('./_script');
const FILE = process.env.RP_FILE || undefined;
const SCRIPT = FILE || path.join(__dirname, '..', 'real-predictor.user.js');
const SRC = fs.readFileSync(SCRIPT, 'utf8');
const DOC = f => { try { return fs.readFileSync(path.join(path.dirname(SCRIPT), f), 'utf8'); } catch { return ''; } };
const load = (names, store, o = {}) => load0(names, store, { ...o, ...(FILE ? { file: FILE } : {}) });
const sleep = ms => new Promise(r => setTimeout(r, ms));
const XHR = { XMLHttpRequest: class { open() {} setRequestHeader() {} send() {} } };
const realNow = Date.now; let skew = 0; Date.now = () => realNow() + skew; // (time moved on by the checks — only ever forward)

const ID = 77;
const GAME = (a, h, m = 6, s = 0, more = {}) => ({ id: ID, sport: 'nba', status: 'inprogress', isClosed: false, period: 3, periodName: '3rd', timeRemainingMinutes: m, timeRemainingSeconds: s, awayTeamScore: a, homeTeamScore: h, awayTeamId: 1, homeTeamId: 2, awayTeam: { id: 1, key: 'BOS', name: 'Celtics' }, homeTeam: { id: 2, key: 'NYK', name: 'Knicks' }, dateTime: new Date(realNow() - 5400e3).toISOString(), ...more });
const NAMES = { a: ['BOS', 'Celtics', 'Boston', 'Boston Celtics'], h: ['NYK', 'Knicks', 'New York', 'New York Knicks'] };
const TOTAL = { market: 'Total Points', pick: 'Over 210.5', confidence: 70, team: 'game', counts: 'score', reason: 'r', against: 'a', risk: 'x', risk_clear: 70 };
const PROP = { player: 'Jalen Brunson', market: 'Points', line: '24.5', pick: 'over', projection: 27, range_low: 20, range_high: 33, confidence: 70, reason: 'r', against: 'a', risk: 'x', risk_clear: 70 };
const recOf = (sport = 'nba') => ({ at: Date.now() - 120000, kind: 'live', sport, label: 'BOS @ NYK', names: NAMES, bar: 60, frac: 0.5, fracRaw: 0.5, live: { away: 60, home: 58, period: '3rd', pnum: 3, clock: '9:00' },
  pred: { projected_points: { away: 108, home: 106 }, team_picks: [{ ...TOTAL }], player_props: [{ ...PROP }], player_projections: [], team_stats: [], period_points: [] } });
const chunkOf = store => { const req = id => (String(id) === '46367' ? { Z: store } : {}); req.m = { 101() {}, 46367() { /* class GameStore { AddGames GetGame } */ } }; return { push(c) { try { c[2](req); } catch { /* */ } return 1; } }; };
const own = (o, k) => Object.prototype.hasOwnProperty.call(o, k);

// ---- the panel in Real's page, with a made-up store: its look found, the game on screen ----
function panelWith(store, g = GAME(60, 58)) {
  const intervals = [];
  const S = load(['cur', 'view', 'storeGame'], { settings: { minConf: 60, apiKey: 'sk-ant-test', auto: false, learn: false } },
    { win: { ...XHR, webpackChunk_real: chunkOf(store) }, setInterval: (fn, ms) => { intervals.push({ fn, ms }); return intervals.length; } });
  const look = intervals.find(x => /realGameStore\(\)/.test(String(x.fn)) && /storeGame/.test(String(x.fn)));
  Object.assign(S.cur, { key: `nba:${ID}`, gameId: ID, sport: 'nba', watch: { id: ID, sport: 'nba' }, game: { ...g }, gameAt: Date.now(), phase: 'done' });
  S.view.open = true;
  return { S, look: () => { if (look) look.fn(); } };
}
// ---- the listener the panel puts into Real's page (a classic script there), with a made-up store ----
const PA = (/function pageAgent\(NS, API\) \{[\s\S]*?\n {2}\}\n/.exec(SRC) || [''])[0];
function pageWith(store) {
  const handlers = {}, sent = [];
  const document = { addEventListener(t, f) { (handlers[t] = handlers[t] || []).push(f); }, dispatchEvent(e) { for (const f of handlers[e.type] || []) f(e); return true; } };
  class CustomEvent { constructor(type, o) { this.type = type; this.detail = o && o.detail; } }
  document.addEventListener('NS:s', e => sent.push(JSON.parse(e.detail)));
  const ctx = { document, CustomEvent, setInterval: () => 1, clearInterval() {}, setTimeout, Promise, JSON, Object, Map, WeakSet, WeakMap, Date, String, Array, Function, URL,
    fetch() { return Promise.reject(new Error('no fetch here')); }, XMLHttpRequest: class { open() {} setRequestHeader() {} send() {} }, Response: class { json() {} text() {} }, webpackChunk_real: chunkOf(store) };
  ctx.window = ctx; vm.createContext(ctx);
  vm.runInContext(`(${PA})("NS", "https://web.realapp.com");`, ctx);
  return { sent, games: () => sent.filter(m => m.t === 'game'), to: m => document.dispatchEvent(new CustomEvent('NS:p', { detail: JSON.stringify(m) })) };
}
const G0 = { id: ID, sport: 'nba', status: 'inprogress', period: 3, periodName: '3rd', timeRemainingMinutes: 6, timeRemainingSeconds: 0, awayTeamScore: 60, homeTeamScore: 58 };

(async () => {
  check('(guard) pageAgent found in the script', !!PA && /GetGame/.test(PA));
  // ==================================================================================================================================
  // R1 (high) the wrap's look never kicks itself: Real's GetGame touching its own map through an update-named method (SetGames)
  // ==================================================================================================================================
  {
    const n = { gets: 0, cap: false };
    class Store { constructor() { this.map = {}; this.seen = []; }
      AddGames(o) { for (const g of o.games) { const k = `${g.sport}_${g.id}`; this.map[k] = Object.assign(this.map[k] || {}, g); } }
      SetGames(k) { this.seen.unshift(k); this.seen.length = Math.min(this.seen.length, 20); }
      GetGame(o) { n.gets++; const k = `${o.sport}_${o.gameId}`; if (n.gets < 300) this.SetGames(k); else n.cap = true; return this.map[k] || null; } }
    const store = new Store(); store.AddGames({ games: [GAME(60, 58)] });
    const P = panelWith(store);
    P.look(); store.AddGames({ games: [{ id: ID, sport: 'nba', homeTeamScore: 61 }] }); await sleep(30);
    check('R1 in Real\'s page: a look and one push read the game a handful of times — never an endless chain of looks, each kicked by the GetGame of the one before (Real\'s page frozen)', !n.cap && n.gets <= 6, n);
    check('…and the push still reaches the panel at once (AddGames, a prototype method, wrapped)', +P.S.cur.game.homeTeamScore === 61, P.S.cur.game.homeTeamScore);
    store.AddGames({ games: [{ id: ID, sport: 'nba', homeTeamScore: 63 }] }); await Promise.resolve(); await Promise.resolve(); await Promise.resolve();
    check('…and the next push too (the look\'s flag let go after it)', +P.S.cur.game.homeTeamScore === 63, P.S.cur.game.homeTeamScore);
  }
  {
    const n = { gets: 0, cap: false };
    class Store { constructor() { this.map = { nba_77: { ...G0 } }; this.seen = []; }
      AddGames(o) { for (const g of o.games) Object.assign(this.map[`${g.sport}_${g.id}`], g); }
      SetGames(k) { this.seen.unshift(k); }
      GetGame(o) { n.gets++; if (n.gets < 300) this.SetGames(o.gameId); else n.cap = true; return this.map[`${o.sport}_${o.gameId}`] || null; } }
    const store = new Store(), P = pageWith(store);
    P.to({ t: 'watch', sport: 'nba', id: ID }); await sleep(20);
    const g0 = P.games().length;
    store.AddGames({ games: [{ id: ID, sport: 'nba', homeTeamScore: 61 }] }); await sleep(20);
    check('R1b beside the page (the listener in Real\'s page): one watch and one push read the game a handful of times — never a chain of looks kicked by their own GetGame', !n.cap && n.gets <= 6, n);
    check('…the push sent to the panel at once', P.games().length === g0 + 1 && P.games().pop().g.homeTeamScore === 61, P.games().length - g0);
  }
  { // (the reviewer's) a plain-object store whose GetGame touches its list through SetRecent
    const n = { gets: 0, cap: false }, map = { nba_77: { ...G0 } };
    const store = { map, recent: [], AddGames(o) { for (const g of o.games) Object.assign(map[`${g.sport}_${g.id}`], g); },
      SetRecent(k) { this.recent.unshift(k); this.recent.length = Math.min(this.recent.length, 20); },
      GetGame(o) { n.gets++; if (n.gets < 300) this.SetRecent(o.gameId); else n.cap = true; return map[`${o.sport}_${o.gameId}`] || null; } };
    const P = pageWith(store); P.to({ t: 'watch', sport: 'nba', id: ID }); await sleep(30);
    check('R1c beside the page, a plain store with SetRecent: one watch reads the game a handful of times', !n.cap && n.gets <= 4, n);
  }
  // ==================================================================================================================================
  // R2 the wrap never changes Real's own handlers
  // ==================================================================================================================================
  {
    class Socket { constructor() { this.h = new Set(); } on(f) { this.h.add(f); } off(f) { this.h.delete(f); } emit(m) { for (const f of [...this.h]) f(m); } }
    const socket = new Socket();
    class Store {
      constructor() { this.map = {}; this.plays = []; this.onPlay = m => { this.plays.push(m); }; socket.on(this.onPlay); }
      Reconnect() { socket.off(this.onPlay); socket.on(this.onPlay); }
      AddGames(o) { for (const g of o.games) this.map[`${g.sport}_${g.id}`] = Object.assign(this.map[`${g.sport}_${g.id}`] || {}, g); }
      GetGame(o) { return this.map[`${o.sport}_${o.gameId}`] || null; }
    }
    const store = new Store(); store.AddGames({ games: [GAME(60, 58)] });
    const P = panelWith(store); P.look(); store.Reconnect(); socket.emit({ id: 'p1' });
    check('R2 (the reviewer\'s) Real\'s own handler, taken off and put back by Real\'s code after the panel found the store, still handles each push once', store.plays.length === 1 && socket.h.size === 1, { handled: store.plays.length, subscribed: socket.h.size });
  }
  {
    const ownAdd = function (o) { for (const g of o.games) this.map[`${g.sport}_${g.id}`] = Object.assign(this.map[`${g.sport}_${g.id}`] || {}, g); };
    class Store { constructor() { this.map = {}; this.AddGames = ownAdd; } GetGame(o) { return this.map[`${o.sport}_${o.gameId}`] || null; }
      handleGames() {} onGames() {} processGames() {} receiveGame() {} loadGames() {} }
    const P0 = { h: Store.prototype.handleGames, o: Store.prototype.onGames, p: Store.prototype.processGames, r: Store.prototype.receiveGame, l: Store.prototype.loadGames };
    const store = new Store(); store.AddGames({ games: [GAME(60, 58)] });
    const P = panelWith(store); P.look();
    check('R2b in Real\'s page: an own (arrow-field-like) AddGames is never replaced — prototype methods only', store.AddGames === ownAdd, typeof store.AddGames);
    check('…and on* / handle* / process* / receive* / load* are never wrapped (neither on the store nor its prototype)', ['handleGames', 'onGames', 'processGames', 'receiveGame', 'loadGames'].every(k => !own(store, k)) && Store.prototype.handleGames === P0.h && Store.prototype.onGames === P0.o && Store.prototype.processGames === P0.p && Store.prototype.receiveGame === P0.r && Store.prototype.loadGames === P0.l,
      ['handleGames', 'onGames', 'processGames', 'receiveGame', 'loadGames'].filter(k => own(store, k)));
    const store2 = new Store(); store2.map.nba_77 = { ...G0 }; const B = pageWith(store2); B.to({ t: 'watch', sport: 'nba', id: ID }); await sleep(10);
    check('…the same beside the page', store2.AddGames === ownAdd && ['handleGames', 'onGames', 'processGames', 'receiveGame', 'loadGames'].every(k => !own(store2, k)), ['AddGames', 'handleGames', 'onGames', 'processGames', 'receiveGame', 'loadGames'].filter(k => own(store2, k)));
  }
  { // (the reviewer's B) a non-writable prototype AddGames, as MobX 6 defines a class's action
    class Store { constructor() { this.map = { nba_77: { ...G0 } }; } GetGame(o) { return this.map[`${o.sport}_${o.gameId}`] || null; } }
    Object.defineProperty(Store.prototype, 'AddGames', { value(o) { for (const g of o.games) Object.assign(this.map[`${g.sport}_${g.id}`], g); }, writable: false, configurable: false, enumerable: false });
    const store = new Store(), P = pageWith(store);
    P.to({ t: 'watch', sport: 'nba', id: ID }); await sleep(10); const n0 = P.games().length;
    store.AddGames({ games: [{ id: ID, sport: 'nba', homeTeamScore: 61 }] }); await Promise.resolve(); await Promise.resolve();
    check('R2c beside the page: a basket pushed through a non-writable prototype AddGames is sent at once (the defineProperty fallback, sloppy mode)', P.games().length === n0 + 1 && P.games().pop().g.homeTeamScore === 61, { before: n0, after: P.games().length });
  }
  // ==================================================================================================================================
  // R3 the box after a score: at once, at most one read in 6 s a game; the 4.8 s second read kept; counted as the tick's; a failure rests
  // ==================================================================================================================================
  const queue = [];
  const fakeSet = (fn, ms = 0) => { if (ms < 1000) return setTimeout(fn, Math.min(ms, 3)); const t = { __fake: true, fn, ms, cleared: false }; queue.push(t); return t; };
  const realClear = clearTimeout; global.clearTimeout = t => { if (t && t.__fake) t.cleared = true; else realClear(t); };
  const live = () => queue.filter(t => !t.cleared);
  const panel = async (sport, o = {}) => {
    const st = { game: GAME(60, 58, 6, 0, { sport }), reads: [], hold: null, fail: false };
    const fetch = async url => {
      const p = new URL(url).pathname; st.reads.push(p);
      if (/\/stats$/.test(p) && st.hold) await st.hold;
      if (/\/stats$/.test(p) && st.fail) return { status: 500, ok: false, headers: { get: () => null }, json: async () => ({}), text: async () => '{}', clone() { return this; } };
      const body = /\/light$/.test(p) ? { game: { ...st.game } } : /\/stats$/.test(p) ? { playerBoxScores: [], gameBoxScore: { periods: [], teamBoxScores: [] }, stats: { injuries: [] } } : {};
      return { status: 200, ok: true, headers: { get: () => null }, json: async () => body, text: async () => JSON.stringify(body), clone() { return this; } };
    };
    const S = load(['storeGame', 'cur', 'view', 'wrappedFetch', 'boxFastTick', '~boxFastAt', '~boxFastRest', 'BOX_SOON_MS'], { settings: { minConf: 60, apiKey: 'sk-ant-test', auto: false, learn: false } }, { fetch, setTimeout: fakeSet, win: XHR });
    await S.wrappedFetch('https://web.realapp.com/livefeed/all/feed', { headers: { 'real-request-token': 'dummy' } });
    st.reads.length = 0;
    S.st = st; S.set = (g, id = ID) => { const rec = recOf(sport); Object.assign(S.cur, { key: `${sport}:${id}`, gameId: id, sport, watch: { id, sport }, game: { ...g }, gameAt: Date.now(), data: rec, preds: { pre: null, live: rec, half: null, live2: null }, liveBox: [], livePeriods: [], liveTeamBox: [], liveInjuries: [], boxAt: Date.now() - (o.boxAge ?? 30000), phase: 'done' }); S.view.open = true; S.storeGame({ ...g }); S.storeGame({ ...g, timeRemainingSeconds: 0, timeRemainingMinutes: 5, clockDecimal: null }); };
    S.set(st.game);
    return S;
  };
  const stats = (S, id = ID) => S.st.reads.filter(p => p === `/games/${id}/sport/${S.cur.sport}/stats`).length;
  const basket = async (S, h) => { S.storeGame({ ...S.cur.game, homeTeamScore: h }); await sleep(30); };
  {
    const S = await panel('nba'); queue.length = 0;
    await basket(S, 60);
    check('R3 (guard) a basket with no box read in the last 6 s: Real\'s box read at once', stats(S) === 1, S.st.reads);
    // (1.70.12 (l): BOX_SCORE_GAP 6 s → 3 s — the same steps on the 3 s scale: a basket 1 s on, a third 2 s on, the set read at 3 s)
    skew += 1000; await basket(S, 62);
    const t1 = live().filter(t => t.ms >= 1000 && t.ms <= 2100);
    check('R3 a basket 1 s after the last box read began: no read at once — one set for 3 s after that read (at most one box read in 3 s a game; 6 s before 1.70.12 (l))', stats(S) === 1 && t1.length === 1, [S.st.reads, live().map(t => t.ms)]);
    skew += 1000; await basket(S, 64);
    check('…a third basket meanwhile folded into the one set (no read, no second timer)', stats(S) === 1 && live().filter(t => t.ms >= 1000 && t.ms <= 6000).length === 1, live().map(t => t.ms));
    skew += 1100; if (t1.length) { t1[0].cleared = true; t1[0].fn(); } await sleep(30);
    check('…the one set reads the box at its time — one read for both baskets', stats(S) === 2, S.st.reads);
    skew += 7000; await basket(S, 66);
    check('…a basket 7 s after the last read began: at once', stats(S) === 3, S.st.reads);
    const tick0 = S.boxFastAt;
    check('…a score\'s read counts as the 12 s tick\'s (boxFastAt set when it began — the tick waits its whole interval from it)', Math.abs(tick0 - Date.now()) < 1000, [tick0, Date.now()]);
  }
  {
    const S = await panel('nhl'); queue.length = 0;
    S.storeGame({ ...S.cur.game, homeTeamScore: 59 }); await sleep(30);
    const due = live().filter(t => /boxSoonFire/.test(String(t.fn)));
    check('R3b hockey: a goal reads the box at once, and once more 4.8 s on for the scorer\'s credit', stats(S) === 1 && due.length === 1 && Math.abs(due[0].ms - S.BOX_SOON_MS) < 200, [S.st.reads, due.map(t => t.ms)]);
    skew += 4800; if (due.length) { due[0].cleared = true; due[0].fn(); } await sleep(30);
    check('…that second read made though under 6 s since the first (the 6 s floor is the baskets\', never the scorer\'s credit)', stats(S) === 2, S.st.reads);
  }
  {
    const S = await panel('nba'); queue.length = 0; S.st.fail = true;
    await basket(S, 60); await sleep(30);
    const n0 = stats(S);
    check('R3c (guard) a basket: the box asked for (Real answers 500)', n0 >= 1, S.st.reads);
    // (Moved: the owner, Dec 31 2026: "A player scored and the live projection took 14 seconds to update", "Then find and fix other slow spots": one read Real didn't answer had cost a minute of boxes; 5 s now, 20 after a second, the minute after a third)
    skew += 2000; await basket(S, 62); S.boxFastTick(); await sleep(30); const w = live().filter(t => t.ms >= 2000 && t.ms <= 3100);
    check('R3c a score read Real didn\'t answer rests 5 s, as the tick does: a basket 2 s later reads nothing at once and is set for the rest\'s end', stats(S) === n0 && w.length === 1, [n0, S.st.reads, live().map(t => t.ms)]);
    skew += 3100; if (w.length) { w[0].cleared = true; w[0].fn(); } await sleep(30);
    check('…read as it ends — Real fails again: 20 s', stats(S) === n0 + 1, [n0, S.st.reads]);
    S.st.fail = false; skew += 12000; await basket(S, 64); const n1 = stats(S); skew += 8200; S.boxFastTick(); await sleep(30);
    check('…12 s on nothing, 20 s on the box again', n1 === n0 + 1 && stats(S) === n0 + 2, [n0, n1, S.st.reads]);
  }
  // ==================================================================================================================================
  // R9 a score read waiting for a box read under way: fired for its own game (boxAfter keyed by game)
  // ==================================================================================================================================
  {
    const S = await panel('nba'); queue.length = 0; let free; S.st.hold = new Promise(r => { free = r; });
    await basket(S, 60);
    check('R9 (guard) game 77\'s box read under way', stats(S) === 1, S.st.reads);
    skew += 7000; S.set(GAME(40, 41, 8, 0, { id: 88 }), 88); await sleep(10);
    S.storeGame({ ...S.cur.game, homeTeamScore: 43 }); await sleep(20);
    check('…another game on screen and a basket there: no read while 77\'s is under way (never two at once)', stats(S, 88) === 0, S.st.reads);
    S.st.hold = null; free(); await sleep(60);
    check('R9 once 77\'s read lands, the basket\'s read goes for game 88 — never for 77\'s key (which is off screen: nothing read)', stats(S, 88) === 1, S.st.reads);
  }
  global.clearTimeout = realClear;
  // ==================================================================================================================================
  // R4 the pool's spacing ~120 ms (a deep reading's 210) — 1.66.1, at the user's word ("Cut the gap to 120 ms"); 200 / 350 before
  // ==================================================================================================================================
  {
    const starts = [];
    const fetch = async () => { starts.push(realNow()); const body = { ok: 1 }; return { status: 200, ok: true, headers: { get: () => null }, json: async () => body, text: async () => '{}', clone() { return this; } }; };
    const S = load(['realGetRaw', 'wrappedFetch', 'DEEP'], { settings: { minConf: 60 } }, { fetch, setTimeout, win: XHR });
    await S.wrappedFetch('https://web.realapp.com/livefeed/all/feed', { headers: { 'real-request-token': 'dummy' } }); starts.length = 0;
    await Promise.all([1, 2, 3, 4].map(i => S.realGetRaw(`/games/${i}/sport/nba/light`)));
    const gaps = starts.slice(1).map((t, i) => t - starts[i]);
    check('R4 reads asked together start ~120 ms apart (1.66.1: the user\'s "Cut the gap to 120 ms" — never closer)', gaps.length === 3 && gaps.every(g => g >= 105 && g < 180), gaps);
    check('…the pool\'s defaults 120 ms, a deep reading\'s 210 ms (1.66.1)', /async function throttle\(gap = 120\)/.test(SRC) && /signal = null, gap = 120 \} = \{\}\)/.test(SRC) && S.DEEP && S.DEEP.gap === 210, S.DEEP && S.DEEP.gap);
  }
  // ==================================================================================================================================
  // R5 the games you left: a failure's back-off on its old base
  // ==================================================================================================================================
  {
    const now = Date.now();
    const store = { settings: { minConf: 60 }, bgLive: {
      'nba:11': { at: now - 400000, failAt: now - 150000, fail: 1, st: 'live', sc: [50, 48], start: now - 3600e3 },
      'nba:12': { at: now - 1800000, failAt: now - 600000, fail: 3, st: 'live', sc: [50, 48], start: now - 3600e3 },
      'nba:13': { at: now - 80000, st: 'live', sc: [50, 48], start: now - 3600e3 } } };
    const S = load(['bglDue'], store);
    check('R5 a game left whose last read Real didn\'t answer (once) waits 4 minutes (2 × 2 min) — 150 s on it is not due yet', S.bglDue('nba:11', now) === false, S.bglDue('nba:11', now));
    check('…three failures in a row: 16 minutes (8 × 2 min) — 10 minutes on it is not due yet', S.bglDue('nba:12', now) === false, S.bglDue('nba:12', now));
    check('…(guard) with no failure the cadence is the cut one: 80 s on, due (72 s)', S.bglDue('nba:13', now) === true, S.bglDue('nba:13', now));
  }
  // ==================================================================================================================================
  // R6 Real's clock read: a minute after Real didn't answer
  // ==================================================================================================================================
  {
    const Tm = [{ id: 1, key: 'BOS', name: 'Celtics' }, { id: 2, key: 'NYK', name: 'Knicks' }];
    const g = { id: 9, sport: 'nba', status: 'inprogress', isClosed: false, awayTeamId: 1, homeTeamId: 2, awayTeam: Tm[0], homeTeam: Tm[1], dateTime: new Date(realNow() - 2 * 3600e3).toISOString(), period: 4, periodName: '4th', timeRemainingMinutes: 3, timeRemainingSeconds: 0, awayTeamScore: 100, homeTeamScore: 98 };
    const asks = [];
    const fetch = async url => { const p = new URL(url).pathname; if (/\/light$/.test(p)) asks.push(Date.now()); return { status: 500, ok: false, headers: { get: () => null }, json: async () => ({}), text: async () => '{}', clone() { return this; } }; };
    const ints = [], R = load(['cur', 'view', 'wrappedFetch', 'setUi(v) { ui = v; }'], {}, { fetch, setInterval: (fn, ms) => { ints.push([fn, ms]); return ints.length; }, setTimeout: (fn, ms) => (ms >= 20000 ? 0 : setTimeout(fn, 0)), win: XHR });
    await R.wrappedFetch('https://web.realapp.com/livefeed/all/feed', { headers: { 'real-request-token': 'dummy' } });
    Object.assign(R.cur, { key: 'nba:9', sport: 'nba', watch: { id: 9, sport: 'nba' }, gameId: 9, game: { ...g }, gameAt: Date.now(), phase: 'done', preds: { pre: null, live: null, half: null, live2: null } });
    R.view.open = true; R.setUi({ body: { querySelector: q => (/\.lt\[data-t="1"\]|\.gclk/.test(q) ? { nodeType: 1 } : null), querySelectorAll: () => [] } });
    const look = (ints.find(x => /CLOCK_READ_MS/.test(String(x[0]))) || [() => {}])[0];
    skew += 20000; look(); await sleep(40);
    const t0 = asks[0];
    for (let s = 1; s <= 70; s++) { skew += 1000; R.cur.gameAt = Date.now(); look(); await sleep(5); }
    const next = asks[1] != null ? Math.round((asks[1] - t0) / 1000) : null;
    check('R6 a clock read Real didn\'t answer: the next one a minute later ("a minute before the next try" — a back-off, never cut)', next != null && next >= 59 && next <= 62, { secondsToNextRead: next });
  }
  // ==================================================================================================================================
  // R7 beside the page: the first score after the panel starts watching a game is on the panel
  // ==================================================================================================================================
  {
    const G = { ...GAME(60, 58) };
    const map = { nba_77: { ...G } };
    const GameStore = { map, AddGames(o) { for (const x of o.games) Object.assign(map[`${x.sport}_${x.id}`] = map[`${x.sport}_${x.id}`] || {}, x); }, GetGame(o) { return map[`${o.sport}_${o.gameId}`] || null; } };
    const handlers = {}, attrs = {}, pageInts = [];
    const pageCtx = { setInterval: (fn, ms) => { pageInts.push({ fn, ms }); return pageInts.length; }, clearInterval() {}, setTimeout, Promise, JSON, Object, Map, WeakSet, WeakMap, Date, String, Array, Function, URL, CustomEvent,
      fetch() { return Promise.reject(new Error('no fetch')); }, XMLHttpRequest: class { open() {} setRequestHeader() {} send() {} }, Response: class { json() {} text() {} }, webpackChunk_real: chunkOf(GameStore) };
    const run = s => { if (s && s.textContent) vm.runInContext(s.textContent, pageCtx); };
    const el = { setAttribute(k, v) { attrs[k] = String(v); }, getAttribute(k) { return k in attrs ? attrs[k] : null; }, removeAttribute(k) { delete attrs[k]; }, contains: () => false, appendChild: run };
    const doc = { hidden: false, documentElement: el, head: { appendChild: run }, body: null, addEventListener(t, f) { (handlers[t] = handlers[t] || []).push(f); }, removeEventListener() {},
      dispatchEvent(e) { for (const f of handlers[e.type] || []) f(e); return true; }, createElement: () => ({ textContent: '', remove() {}, attachShadow: () => ({ querySelector: () => null, addEventListener() {} }) }), querySelector: () => null, querySelectorAll: () => [] };
    pageCtx.document = doc; pageCtx.window = pageCtx; vm.createContext(pageCtx);
    const ints = [];
    const S = load(['cur', 'view', 'bridge'], { settings: { minConf: 60 } }, { doc, setInterval: (fn, ms) => { ints.push({ fn, ms }); return ints.length; }, win: { ...XHR, CustomEvent } });
    check('R7 (guard) the script runs beside the page here (its listener put into the page)', S.bridge.on === true && S.bridge.ready === true, { on: S.bridge.on, ready: S.bridge.ready });
    Object.assign(S.cur, { key: 'nba:77', sport: 'nba', watch: { id: 77, sport: 'nba' }, gameId: 77, game: { ...G }, gameAt: Date.now(), phase: 'done', preds: { pre: null, live: null, half: null, live2: null } });
    S.view.open = true;
    const look = (ints.find(x => /CLOCK_READ_MS/.test(String(x.fn))) || { fn() {} }).fn;
    look();
    const pageLook = () => { const w = pageInts.filter(x => /findGames|GetGame/.test(String(x.fn))).pop(); if (w) w.fn(); };
    pageLook(); await Promise.resolve(); await Promise.resolve();
    GameStore.AddGames({ games: [{ id: 77, sport: 'nba', homeTeamScore: 61 }] });
    await Promise.resolve(); await Promise.resolve(); pageLook(); await Promise.resolve();
    check('R7 beside the page: the first basket Real pushes after the panel starts watching is on the panel (the last sighting forgotten before the watch is asked, not after its first answer)', +S.cur.game.homeTeamScore === 61, `${S.cur.game.awayTeamScore}-${S.cur.game.homeTeamScore}`);
  }
  // ==================================================================================================================================
  // R8 a store clock pushed every second, its pushes up to 0.7 s late: never shown stopped
  // ==================================================================================================================================
  {
    const Gm = left => ({ id: 5, sport: 'nba', status: 'inprogress', period: 3, periodName: '3rd', timeRemainingMinutes: Math.floor(left / 60), timeRemainingSeconds: left % 60, awayTeamScore: 60, homeTeamScore: 58 });
    const runJ = (J, seed = 7) => {
      const S = load(['cur', 'noteObs', 'clockNow'], { settings: { minConf: 60 } });
      let x = seed; const rnd = () => ((x = (x * 1103515245 + 12345) % 2147483648) / 2147483648);
      const T = Date.now() - 120000; Object.assign(S.cur, { key: 'nba:5', sport: 'nba', game: Gm(600) });
      const pushes = []; for (let k = 0; k < 100; k++) pushes.push({ at: T + k * 1000 + Math.round(rnd() * J), left: 600 - k });
      let stopped = 0, n = 0, pi = 0;
      for (let now = T + 10000; now < T + 99000; now += 50) {
        while (pi < pushes.length && pushes[pi].at <= now) { S.noteObs(Gm(pushes[pi].left), pushes[pi].at, 'store'); pi++; }
        if (pi < 10) continue;
        const c = S.clockNow(now); n++; if (c && c.stopped) stopped++;
      }
      return { J, stoppedShare: +(stopped / n).toFixed(3) };
    };
    const S = load(['cur', 'noteObs', 'clockNow', 'DENSE_T1'], { settings: { minConf: 60 } });
    const T = Date.now() - 60000; Object.assign(S.cur, { key: 'nba:5', sport: 'nba', game: Gm(360) });
    for (let k = 0; k <= 8; k++) S.noteObs(Gm(368 - k), T + k * 1000, 'store');
    const c = S.clockNow(T + 8000 + 1550), c2 = S.clockNow(T + 8000 + 1900);
    check('R8 a running clock whose next per-second push is 0.6 s late is still running 1.55 s after the last push (no "stopped" flash)', c && !c.stopped && c.running, c && { left: c.left, running: c.running, stopped: c.stopped });
    check('…stopped by 1.9 s (DENSE_T1 1.8 s — still 1.2 s sooner than the 3 s before 1.66)', S.DENSE_T1 === 1.8 && c2 && c2.stopped, [S.DENSE_T1, c2 && c2.stopped]);
    const rows = [300, 500, 700].map(J => runJ(J));
    check('…pushes late by up to 0.7 s, the clock running throughout: never shown stopped', rows.every(r => r.stoppedShare === 0), rows);
  }
  // ==================================================================================================================================
  // R10 Kalshi: its counts that stand for a time cover the same time at its faster cadence
  // ==================================================================================================================================
  {
    const S = load(['KALSHI_UNREAD', 'KALSHI_MISS', 'KALSHI_EVERY'], { settings: { minConf: 60 } });
    const span = (n, old) => n * S.KALSHI_EVERY >= old && n * S.KALSHI_EVERY <= old * 1.1;
    check('R10 Kalshi\'s unreadable answers: a game let go after the same minute as before (30 × 2 s → 50 × 1.2 s)', span(S.KALSHI_UNREAD, 30 * 2000), [S.KALSHI_UNREAD, S.KALSHI_EVERY]);
    check('…a match whose score keeps disagreeing: dropped after the same 40 s (20 × 2 s → 34 × 1.2 s)', span(S.KALSHI_MISS, 20 * 2000), S.KALSHI_MISS);
    let sk; try { sk = load(['KALSHI_SKEWS'], { settings: { minConf: 60 } }).KALSHI_SKEWS; } catch { sk = undefined; } // (none before the review: its window a bare 30)
    check('…the Date-header dates\' median over the same stretch (30 answers → 50)', sk != null && span(sk, 30 * 2000) && /k\.skews\.length > KALSHI_SKEWS/.test(SRC), sk);
  }
  // ==================================================================================================================================
  // R11 the texts that named the old numbers
  // ==================================================================================================================================
  {
    const ph = (/const planHoldLoad = [^\n]*/.exec(SRC) || [''])[0], ms = +((/Date\.now\(\) - planHoldAt > (\d+)/.exec(ph) || [])[1]), said = +((/read again every (\d+) s/.exec(ph) || [])[1]);
    check('R11 planHoldLoad says its own number (read again every 9 s)', ms === 9000 && said === 9, [ms, said]);
    check('…the redraw\'s comment no longer says a score draws at once "a slide under way or not" (that change was taken back)', !/draws at once, a slide under way or not/.test(SRC));
    check('…no comment says the live check reads the box "once a minute" / "about once a minute" any more', !/the live check reads it once a minute|Real's box is read about once a minute|each read of Real's box \(about once a minute\)/.test(SRC));
    check('…Kalshi\'s header says its cadence as it is (1.2 s in play)', /every 1\.2 s in play, 3\.6 s in a break/.test(SRC) && !/every 2 s in play, 6 s in a break/.test(SRC));
    check('…the combos and the board re-priced as they are (1.2 s / 600 ms)', !/re-priced every 2 s \(sgpTick\)/.test(SRC) && /re-priced every 1\.2 s \(sgpTick/.test(SRC));
    const rd = DOC('REAL-DATA.md'), wr = DOC(path.join('tools', 'watch', 'README.md'));
    check('…REAL-DATA.md: the late news\'s players list every 6 minutes, Real\'s line in play every 108 s', /late-news check \(1\.58\) — again at most every 6 minutes/.test(rd) && /in play every 108 s at most/.test(rd), [rd.length]);
    check('…tools/watch/README.md: Real\'s answers in play every 72 s, the players list every 6 minutes', /light, box and plays every 72 s/.test(wr) && /players list every\s+6 minutes/.test(wr), [wr.length]);
  }
  done();
})();
