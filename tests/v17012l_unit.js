// 1.70.12 (l) — live stats near-immediately: Real's own page heard first (its /stats answer, its socket's GameStatsUpdated), an adaptive
// poll for the game on screen where nothing is heard, one writer for every box (readLiveBox0), the box drawn at most once a second.
// The user, Dec 21 2026: "Eliminate the ~30-second lag on displayed live game stats (score, clock, period, fouls, shots, box stats) without
// triggering Real rate limits or redraw spikes … Zero-extra-GET tap first".
// Each check fails on 1.70.10 (RP_FILE=<1.70.10's script>) or is marked a guard. Nothing is sent anywhere: Real is a stand-in, timers are local.
const fs = require('fs'), path = require('path');
const { load, check, done } = require('./_script');
const FILE = process.env.RP_FILE || path.join(__dirname, '..', 'real-predictor.user.js');
const SRC = fs.readFileSync(FILE, 'utf8');
const haveMemo = new Map(); // (a name the copy lacks is left out — its checks then come out wrong, never the file stop)
const okName = n => { if (!haveMemo.has(n)) { let ok = true; try { load([n], {}, { file: FILE }); } catch { ok = false; } haveMemo.set(n, ok); } return haveMemo.get(n); };
const L = (names, store, opts) => { let ok = names; try { return load(names, store, { file: FILE, ...opts }); } catch { ok = names.filter(okName); } const S = load(ok, store, { file: FILE, ...opts }); for (const n of names) if (!ok.includes(n)) S[n.replace(/^~/, '')] = undefined; return S; };
const sleep = ms => new Promise(r => setTimeout(r, ms));
const XHR = { XMLHttpRequest: class { open() {} setRequestHeader() {} send() {} } };
const ID = 77, A = 11, H = 12;
const row = (id, tid, pts, mins = 10) => ({ id, teamId: tid, playerId: id * 10, minutes: mins, seconds: 0, player: { firstName: 'P', lastName: `N${id}` }, statValues: [{ label: 'pts', value: String(pts) }, { label: 'pf', value: '1' }] });
const BOX = (pts = 4, sa = 20, sh = 18) => ({ playerBoxScores: [row(1, A, pts), row(2, H, 6)], gameBoxScore: { periods: [{ sequence: 1, label: '1st', awayTeamScore: sa, homeTeamScore: sh }], teamBoxScores: [{ teamId: A, statValues: [{ label: 'pf', value: '3' }] }, { teamId: H, statValues: [{ label: 'pf', value: '2' }] }] }, stats: { injuries: [] } });
const G = (more = {}) => ({ id: ID, sport: 'nba', status: 'inprogress', isClosed: false, awayTeamScore: 40, homeTeamScore: 38, awayTeamId: A, homeTeamId: H, period: 2, periodName: '2nd', timeRemainingMinutes: 6, timeRemainingSeconds: 10, dateTime: new Date(Date.now() - 3600e3).toISOString(), ...more });
const prop = { player: 'P N1', market: 'Points', line: '10.5', pick: 'over', projection: 12, range_low: 8, range_high: 16, confidence: 70, reason: 'r', against: 'a' };
const recOf = () => ({ at: Date.now() - 600000, kind: 'pre', sport: 'nba', label: 'X @ Y', names: { a: ['X'], h: ['Y'] }, bar: 60, pred: { projected_points: { away: 100, home: 98 }, team_picks: [], player_props: [prop], player_projections: [], team_stats: [], period_points: [] } });
const NAMES = ['lpLeaseTake', 'cur', 'view', 'wrappedFetch', 'boxFastTick', 'readLiveBox', 'readLiveBox0', '~boxReadP', 'wsTapInstall', 'wsHeard', 'boxFromWs', 'boxFromPage', 'pageBoxOf', 'liveSt', 'lp', 'lpReset', 'lpAdapt', 'lpEvery', 'LIVE_LEVELS', 'liveStReport', 'patHold', 'BOX_SCORE_GAP', '~boxLast', '~boxSigNow', 'boxSigOf', 'LP_LEASE', 'TAB_ID', 'boxDraw'];

(async () => {
  // ==================================================================================================================================
  // §1 The socket's tap: Real's socket as Real made it, its address never read, its frames to Real's own handlers unchanged, only
  //    GameStatsUpdated parsed — after a prefix check — and only for the game on screen
  // ==================================================================================================================================
  {
    const urlReads = [], argsSeen = [];
    let ownAdd = 0; // (fix round 2 — R-F7: an addEventListener Real's socket class has of its own is never the tap's way in)
    class FakeWS extends EventTarget { // (a stand-in of the browser's WebSocket — an EventTarget, as the browser's is: Real's code makes it, listens to it)
      constructor(...a) { super(); argsSeen.push(a); this._u = a[0]; this.onmessage = null; }
      get url() { urlReads.push(1); return this._u; }
      addEventListener(t, f, o) { ownAdd++; return super.addEventListener(t, f, o); }
      emit(data) { const ev = new MessageEvent('message', { data }); this.dispatchEvent(ev); if (this.onmessage) this.onmessage(ev); }
    }
    FakeWS.OPEN = 1; FakeWS.CONNECTING = 0;
    const win = { ...XHR, WebSocket: FakeWS };
    const S = L([...NAMES, 'W'], { settings: { minConf: 60, apiKey: 'sk-ant-test', auto: false, learn: false, open: true } }, { win, setTimeout: (fn, ms) => setTimeout(fn, Math.min(ms || 0, 3)) });
    const P = S.W.WebSocket; // (the page's window as the script holds it)
    check('§1a WebSocket wrapped at the script\'s start in the page\'s world (wsTapInstall)', typeof S.wsTapInstall === 'function' && P !== FakeWS);
    const args = ['wss://web.realsports.io/socket.io/?EIO=3&sessionToken=SECRET', ['proto']];
    const sock = new P(...args);
    check('§1b (guard) Real\'s socket is Real\'s own: made from its own arguments, handed on as they came; instanceof both; statics kept', sock instanceof FakeWS && sock instanceof P && argsSeen.length === 1 && argsSeen[0][0] === args[0] && argsSeen[0][1] === args[1] && P.OPEN === 1 && P.CONNECTING === 0 && P.prototype === FakeWS.prototype);
    const real = []; sock.onmessage = ev => real.push(ev.data);
    const parsed = [], P0 = JSON.parse; JSON.parse = function (x, ...r) { parsed.push(String(x)); return P0.call(this, x, ...r); };
    // the box held of the game on screen — readLiveBox0's `heard`
    Object.assign(S.cur, { key: `nba:${ID}`, gameId: ID, sport: 'nba', watch: { id: ID, sport: 'nba' }, game: G(), gameAt: Date.now(), data: recOf(), preds: { pre: recOf(), live: null, half: null, live2: null }, liveBox: [], livePeriods: [], liveTeamBox: [], liveInjuries: [], boxAt: 0, phase: 'done' });
    if (S.readLiveBox0) await S.readLiveBox0(S.cur.watch, () => true, 'page', { st: BOX(4), at: Date.now() - 2000 });
    const decoys = ['0{"sid":"SID-SECRET","upgrades":[],"pingInterval":25000}', '40', '42["SocketInitialData",{"user":{"email":"owner@example.com","token":"T"}}]', '42["GameUpdated",{"game":{"id":77}}]', '2', '3probe', '42["GameStatsUpdatedX",{}]', '42["GameStatsLeaderboardUpdated",{}]'];
    const bin = new Uint8Array([4, 2, 1]);
    const other = '42["GameStatsUpdated",{"playerBoxScores":[{"id":901,"teamId":55,"statValues":[]}]}]';
    const mine = `42/gamestats,7["GameStatsUpdated",${JSON.stringify({ playerBoxScores: [row(1, A, 9)], playerBoxScorePriority: [1, 2] })}]`;
    const all = [...decoys, bin, other, mine];
    for (const f of all) sock.emit(f);
    await sleep(40);
    JSON.parse = P0;
    check('§1c (guard) Real\'s own handler got every frame, in order, unchanged (the tap only listens)', real.length === all.length && real.every((x, i) => x === all[i]), real.length);
    check('§1d2 (fix round 2 — R-F7) the tap listens through EventTarget\'s own addEventListener: an override on Real\'s socket class is never called', ownAdd === 0, ownAdd);
    check('§1d (guard) the socket\'s address was never read (its url getter, the constructor\'s arguments — the handshake carries the sign-in)', urlReads.length === 0, urlReads.length);
    const leak = parsed.filter(x => /SID-SECRET|owner@example|SocketInitialData|"GameUpdated"|GameStatsUpdatedX|Leaderboard/.test(x));
    check('§1e no decoy parsed — the open packet, the connect packet, SocketInitialData, a GameUpdated with no play in it (1.96.0: one with plays is — v307_push_unit), a near-name, a binary frame: the prefix check comes first', leak.length === 0 && parsed.some(x => /^\["GameStatsUpdated"/.test(x)), { leak: leak.length, parsed: parsed.length });
    const r1 = (S.cur.liveBox || []).find(r => r.id === 1);
    check('§1f the game on screen\'s GameStatsUpdated is taken: its row added to the box held, through the one writer', !!r1 && r1.statValues[0].value === '9' && (S.cur.liveBox || []).length === 2, r1 && r1.statValues[0]);
    check('§1g …another game\'s (rows of neither side, ids not in the box held) set aside, counted', !!S.liveSt && S.liveSt.ws.seen === 2 && S.liveSt.ws.took === 1 && S.liveSt.ws.off === 1, S.liveSt && S.liveSt.ws);
    const st0 = S.liveSt ? S.liveSt.ws.off : 0;
    S.cur.key = 'nba:999'; S.cur.watch = { id: 999, sport: 'nba' };
    if (S.wsHeard) S.wsHeard({ playerBoxScores: [row(1, A, 11)] }, Date.now());
    check('§1h …and one with no box held of the game on screen (another game on screen now): set aside', !!S.liveSt && S.liveSt.ws.off === st0 + 1);
    const rep = S.liveStReport ? S.liveStReport() : '';
    check('§1i the 🔧 line: counts only — no frame\'s words, no address, no id', /Real's socket: 3 box updates seen, 1 taken, 2 set aside/.test(rep) && !/SECRET|realsports|owner|\b77\b|\b901\b/.test(rep), rep);
    const pa = (/function pageAgent\(NS, API\) \{[\s\S]*?\n {2}\}\n/.exec(SRC) || [''])[0];
    check('§1j beside the page, the listener in Real\'s page runs the same tap (its third argument) and sends only the payload', /arguments\[2\]/.test(pa) && /t: 'ws', d, at/.test(pa) && /\$\{wsTapInstall\.toString\(\)\}/.test(SRC));
    const tapSrc = S.wsTapInstall ? Function.prototype.toString.call(S.wsTapInstall) : '';
    check('§1k (source) the tap never touches .url, never keeps a frame (no store, no log), and its allow-list is GameStatsUpdated and, 1.96.0, GameUpdated (its plays alone: v307_push_unit b)', !!tapSrc && !/\.url\b|args\[|args\.|String\(args|JSON\.stringify\(args|\$\{args|GM_|note\(|gs\(|console\./.test(tapSrc) /* (fix round 2, R-F7's note: args.at(0) and the like too) */ && (tapSrc.match(/GameStatsUpdated/g) || []).length === 2 && !/SocketInitialData/.test(tapSrc) && (tapSrc.match(/\bGame[A-Z][A-Za-z]*(?=[|')"])/g) || []).every(x => x === 'GameStatsUpdated' || x === 'GameUpdated'));
  }
  // ==================================================================================================================================
  // §2 Real's page's own /stats answer heard (Response.json) — the whole box only, the game on screen only; a read asked before it set aside
  // ==================================================================================================================================
  {
    const realNow = Date.now; let skew = 0; Date.now = () => realNow() + skew;
    let pending = null; const reads = [];
    const fetch = async url => { const p = new URL(url).pathname; reads.push(p); if (/\/stats$/.test(p) && pending) await pending; const body = /\/stats$/.test(p) ? BOX(5) : {}; return { status: 200, ok: true, headers: { get: () => null }, json: async () => body, text: async () => JSON.stringify(body), clone() { return this; } }; };
    class Resp { constructor(url, body) { this.url = url; this.status = 200; this._b = body; } json() { return Promise.resolve(this._b); } text() { return Promise.resolve(JSON.stringify(this._b)); } }
    const win = { ...XHR, Response: Resp };
    const S = L(NAMES, { settings: { minConf: 60, apiKey: 'sk-ant-test', auto: false, learn: false, open: true } }, { fetch, win, setTimeout: (fn, ms) => (ms >= 20000 ? 0 : setTimeout(fn, Math.min(ms || 0, 3))) }); // (the read's 25 s give-up never fires here)
    await S.wrappedFetch('https://web.realapp.com/livefeed/all/feed', { headers: { 'real-request-token': 'dummy' } });
    Object.assign(S.cur, { key: `nba:${ID}`, gameId: ID, sport: 'nba', watch: { id: ID, sport: 'nba' }, game: G(), gameAt: Date.now(), data: recOf(), preds: { pre: recOf(), live: null, half: null, live2: null }, liveBox: [], livePeriods: [], liveTeamBox: [], liveInjuries: [], boxAt: Date.now() - 30000, phase: 'done' });
    // a read of the panel's own, asked now and held…
    let free; pending = new Promise(r => { free = r; });
    const rd = S.readLiveBox0 ? S.readLiveBox0(S.cur.watch, () => true, 'poll') : Promise.resolve(null);
    await sleep(10); skew += 500;
    // …while Real's page reads the box itself
    const box = BOX(13);
    await new Resp(`https://web.realapp.com/games/${ID}/sport/nba/stats`, box).json(); await sleep(10);
    const got = (S.cur.liveBox || []).find(r => r.id === 1);
    check('§2a Real\'s page\'s own /stats answer of the game on screen taken as a box of that moment, no read of the panel\'s', !!got && got.statValues[0].value === '13' && S.liveSt && S.liveSt.page === 1, got && got.statValues[0]);
    check('§2b (guard) …a copy: Real\'s own object is never held', S.cur.liveBox !== box.playerBoxScores);
    pending = null; free(); const r = await rd; await sleep(10);
    const still = (S.cur.liveBox || []).find(x => x.id === 1);
    check('§2c a read asked before the heard box lands: set aside — the older box never replaces the newer', !!still && still.statValues[0].value === '13' && r && r.drop === true && S.liveSt.drop === 1, still && still.statValues[0]);
    skew += 500;
    await new Resp(`https://web.realapp.com/games/${ID}/sport/nba/stats?playerBoxScoresBeforePosition=12`, BOX(20)).json(); await sleep(10);
    await new Resp(`https://web.realapp.com/games/555/sport/nba/stats`, BOX(21)).json(); await sleep(10);
    await new Resp(`https://web.realapp.com/games/${ID}/sport/nba/stats`, { ...BOX(22), hasMorePlayerBoxScores: true }).json(); await sleep(10);
    const v = (S.cur.liveBox || []).find(x => x.id === 1);
    check('§2d (guard) a page of a long box, another game\'s box, a box with more to come: none taken', !!v && v.statValues[0].value === '13' && S.liveSt.page === 1, v && v.statValues[0]);
    check('§2e (guard) no request of the panel\'s for any of it', reads.filter(p => /\/stats$/.test(p)).length === 1, reads);
    Date.now = realNow;
  }
  // ==================================================================================================================================
  // §3 The poll: 4 s, finding Real's pace (4 → 6 → 9 → 12 s), its gates one by one, never two at once, the 3 s cap, Real's rate limit
  // ==================================================================================================================================
  {
    const realNow = Date.now; let skew = 0; Date.now = () => realNow() + skew;
    const reads = []; let hold = null, pts = 4, change = true, bsc = [40, 38];
    const fetch = async url => { const p = new URL(url).pathname; reads.push({ p, at: Date.now() }); if (/\/stats$/.test(p) && hold) await hold; if (change) pts++; const body = /\/stats$/.test(p) ? BOX(pts, bsc[0], bsc[1]) : {}; return { status: 200, ok: true, headers: { get: () => null }, json: async () => body, text: async () => JSON.stringify(body), clone() { return this; } }; };
    const store = { settings: { minConf: 60, apiKey: 'sk-ant-test', auto: false, learn: false, open: true } };
    const S = L([...NAMES, 'boxSoon'], store, { fetch, win: XHR, setTimeout: (fn, ms) => (+ms >= 20000 ? 0 : setTimeout(fn, Math.min(ms || 0, 3))) }); // (a give-up of 25 s never comes in a test of seconds: it had made every slow answer a failed one)
    await S.wrappedFetch('https://web.realapp.com/livefeed/all/feed', { headers: { 'real-request-token': 'dummy' } });
    const put = (o = {}) => { Object.assign(S.cur, { key: `nba:${o.id || ID}`, gameId: o.id || ID, sport: 'nba', watch: { id: o.id || ID, sport: 'nba' }, game: G({ id: o.id || ID, ...(o.g || {}) }), gameAt: Date.now(), data: recOf(), preds: o.noRec ? { pre: null, live: null, half: null, live2: null } : { pre: recOf(), live: null, half: null, live2: null }, liveBox: [], livePeriods: [], liveTeamBox: [], liveInjuries: [], boxAt: Date.now() - 30000, phase: o.phase || 'done' }); S.view.open = o.open !== false; };
    const n = () => reads.filter(x => /\/stats$/.test(x.p)).length;
    let clk = 600; const run = () => { clk -= 1; S.cur.game = { ...S.cur.game, timeRemainingMinutes: Math.floor(clk / 60), timeRemainingSeconds: clk % 60 }; }; // (the game's clock running)
    const step = async ms => { skew += ms; run(); S.boxFastTick(); await sleep(15); return n(); };
    put();
    const a = await step(0), b = await step(2000), c = await step(2100);
    check('§3a in play, the panel open: the box read once its last read is 4 s old (1.70.10: 12 s)', a === 1 && b === 1 && c === 2, [a, b, c]);
    // (the lead's ruling, 2b) a quiet game — Real's box at the score the panel knows, nothing changing for two minutes: the poll stays at 4 s
    change = false; const lv = []; for (let i = 0; i < 30; i++) { await step(4000); lv.push(S.lp ? S.lp.lvl : null); }
    const q0 = n(); change = true; await step(4000); const q1 = n();
    check('§3b a quiet game (Real\'s box at the score known, no change for 2 minutes): the poll stays at 4 s — an unchanged box is no sign Real is slow — and the next change is read at the next 4 s', !!S.lp && lv.every(x => x === 0) && q1 === q0 + 1, { levels: [...new Set(lv)], read: q1 - q0 });
    // Real's box behind the score the panel knows at two answers in a row: one level slower, on to 12 s
    const known = (a, h) => { S.cur.game = { ...S.cur.game, awayTeamScore: a, homeTeamScore: h }; S.cur.gameAt = Date.now(); };
    // (Moved: the owner, Dec 31 2026: "A player scored and the live projection took 14 seconds to update", "Then find and fix other slow spots". A score the box hasn't got is a box owed: read every 3 s, for 45 s at most in one go; only a box that
    //  stays behind for longer, or whose last scores came later than 16 s, is one that lags, and then the levels are 1.70.12's)
    const lag0 = [], r0 = n(); let ka = 40; { const t0 = Date.now(); while (Date.now() - t0 < 42000) { ka += 2; known(ka, 38); await step(3000); lag0.push(S.lp ? S.lp.lvl : null); } }
    check('§3c0 Real\'s box behind the score known: the box is owed, read at the 3 s mark at the first level, for 45 s', lag0.length === 14 && lag0.every(x => x === 0) && n() - r0 >= 13, { lag0, reads: n() - r0 });
    skew += 4000; run(); S.boxFastTick(); await sleep(15); if (S.lp) { S.lp.lvl = 0; S.lp.lag = 0; }
    const lag = []; for (let i = 0; i < 8; i++) { ka += 2; known(ka, 38); await step(S.lpEvery ? S.lpEvery().ms : 12000); lag.push(S.lp ? S.lp.lvl : null); }
    check('§3c Real\'s box behind the score known (its period rows at 40-38 while the panel knows 42…56-38): one level slower every two answers — 4 → 6 → 9 → 12 s', !!S.lp && lag[0] === 0 && lag[1] === 1 && lag[3] === 2 && lag[5] === 3 && lag[7] === 3, lag);
    // …and Real's box carrying a score first known less than the level's time ago: one faster
    const up = []; for (let i = 0; i < 6; i++) { ka += 2; known(ka, 38); skew += 1000; bsc = [ka, 38]; await step(S.lpEvery ? S.lpEvery().ms - 1000 : 12000); up.push(S.lp ? S.lp.lvl : null); }
    check('§3c2 …Real\'s box carrying the score first known under the level\'s time ago at two answers in a row: one level faster (the lead\'s 2c — one answer stepped a 10 s box back every time)', up[0] === 3 && up[1] === 2 && up[2] === 2 && up[3] === 1 && up[4] === 1 && up[5] === 0, up);
    // (2c) a score's own read is evidence too: the box it brings behind the score, then a poll behind it — one level slower
    { put(); if (S.lpReset) S.lpReset(); await step(4000); bsc = [40, 38]; if (S.lp) S.lp.owed = [30000, 30000, 30000]; /* (one that lags) */ skew += 4000; known(44, 38); if (S.boxSoon) S.boxSoon(Date.now()); await sleep(20); const l1 = S.lp ? S.lp.lag : null; await step(4000); const l2 = S.lp ? S.lp.lvl : null;
      check('§3c3 a score\'s read whose box is behind the score, then a poll behind it: one level slower (the score\'s read is a poll of the box — in the harness it otherwise hid every lag of a 10 s box)', l1 === 1 && l2 === 1, { lagAfterScoreRead: l1, level: l2 }); }
    // stand-ins whose box Real refreshes only every 10 s and every 30 s, the game scoring every 7 s: the poll backs off by the lag rule
    const slowBox = async every => { put(); if (S.lpReset) S.lpReset(); let sa = 40, shown = [40, 38], lastRef = Date.now(), lastEv = Date.now(); const n0 = n(), t0 = Date.now(), lvs = [];
      bsc = shown.slice(); while (Date.now() - t0 < 4 * 60000) { const ms = S.lpEvery ? S.lpEvery().ms : 12000; skew += ms; while (Date.now() - lastEv >= 7000) { lastEv += 7000; sa += 2; } if (Date.now() - lastRef >= every) { lastRef = Date.now() - ((Date.now() - lastRef) % every); shown = [sa, 38]; } bsc = shown.slice(); known(sa, 38); run(); S.boxFastTick(); await sleep(15); lvs.push(S.lp ? S.lp.lvl : null); }
      bsc = [40, 38]; return { perMin: +((n() - n0) / ((Date.now() - t0) / 60000)).toFixed(1), slow: lvs.filter(x => x > 0).length, of: lvs.length, last: lvs.slice(-6) }; };
    const p10 = await slowBox(10000), p30 = await slowBox(30000);
    check('§3k Real\'s box refreshed every 10 s / every 30 s while the game scores every 7 s: the one is owed (20 a minute at the most), the other backs off by the lag rule once three of its scores came late', p10.perMin <= 20.5 && p30.slow > p30.of * 0.6 && p30.perMin < 9, { p10, p30 }); // (moved, Dec 31 2026: the 10 s box is owed all the way, at the 3 s mark at the most; the 30 s one is known to lag after three)
    // (2c: two fresh answers to step faster — a score every 7 s here keeps a 10 s box near 4 s about half the time)
    // the gates, one by one
    const none = async (what, o, extra) => { put(o); if (extra) extra(); const k = n(); await step(30000); await step(30000); return n() === k ? '' : what; };
    const realDoc = S.view; // (document.hidden is the loader's own)
    // (Moved: the owner, Dec 31 2026: "Then find and fix other slow spots". A break has two reads of its own, 3 s and 15 s after it was first seen, and none after them)
    { put({ g: { periodName: 'Halftime', timeRemainingMinutes: 0, timeRemainingSeconds: 0 } }); const k = n(), at = []; for (let i = 0; i < 40; i++) { const w = n(); skew += 1500; S.boxFastTick(); await sleep(12); if (n() > w) at.push(i * 1.5); } check('§3d0 at a break: two reads of the box, some 3 s and 15 s after it began, then none for the rest of a minute', n() - k === 2 && at[0] >= 3 && at[0] <= 4.6 && at[1] >= 15 && at[1] <= 17, at); }
    const off = [await none('the panel folded', { open: false }), await none('no reading of the game', { noRec: true }),
      await none('a kind Real is holding', {}, () => { if (S.patHold) S.patHold.set('/games/#/sport/nba/stats', { until: Date.now() + 10 * 60000, ms: 15000, probes: 0 }); })].filter(Boolean);
    if (S.patHold) S.patHold.clear();
    if (S.lp) Object.assign(S.lp, { back: 0, backUntil: 0, stepAt: 0 }); // (the hold above was Real's refusal too: its step down undone for the checks below)
    const steps0 = S.liveSt ? S.liveSt.steps : 0;
    check('§3d no poll folded, with no reading of the game, nor while Real holds the kind (it waits the hold out — the score read keeps noHold)', !off.length, off);
    // a reading being made: 12 s
    put({ phase: 'busy' }); const b0 = n(); await step(30000); const b1 = n(); await step(6000); const b2 = n(); await step(6500); const b3 = n();
    check('§3e while a reading of the game is being made: every 12 s (1.70.10: none)', b1 === b0 + 1 && b2 === b1 && b3 === b2 + 1, [b0, b1, b2, b3]);
    // another tab polls this game: 12 s here
    put(); store[S.LP_LEASE || 'livePollLease'] = { [`nba:${ID}`]: { t: 'another-tab', at: Date.now() } };
    const e = S.lpEvery ? S.lpEvery() : { ms: null };
    store[S.LP_LEASE || 'livePollLease'] = { [`nba:${ID}`]: { t: 'another-tab', at: Date.now() - 40000 } }; const e40 = S.lpEvery ? S.lpEvery() : { ms: null };
    store[S.LP_LEASE || 'livePollLease'] = { [`nba:${ID}`]: { t: 'another-tab', at: Date.now() - 46000 } }; const e46 = S.lpEvery ? S.lpEvery() : { ms: null };
    check('§3f another visible tab polls this game (the lease): this one keeps 12 s — the other\'s lease 40 s old still holds, 46 s old is free (45 s, renewed every 20 s — bglLease\'s cadence)', e.ms === 12000 && e40.ms === 12000 && e46.ms !== 12000, { e, e40, e46 });
    delete store[S.LP_LEASE || 'livePollLease'];
    { const w0 = []; const L0 = { ...store }; if (S.lp) S.lp.leaseAt = 0; const take = S.lpLeaseTake || (() => {}); const t = Date.now(); take(t); const a1 = JSON.stringify(store[S.LP_LEASE || 'livePollLease']); take(t + 10000); const a2 = JSON.stringify(store[S.LP_LEASE || 'livePollLease']); take(t + 21000); const a3 = JSON.stringify(store[S.LP_LEASE || 'livePollLease']);
      check('§3f2 this tab\'s lease written at once, not again 10 s on, again 21 s on (renewed every 20 s)', !!a1 && a1 === a2 && a3 !== a2, [a1, a2, a3]); delete store[S.LP_LEASE || 'livePollLease']; }
    // never two box reads at once: a read under way, the tick does nothing
    put(); let free; hold = new Promise(r => { free = r; }); const g0 = n(); for (let i = 0; i < 5 && n() === g0; i++) await step(30000); /* (Dec 31 2026: the rest after the read that failed above is over within them) */ const h0 = n(); await step(8000); await step(8000); const h1 = n(); hold = null; free(); await sleep(20);
    check('§3g (guard) never two box reads at once: a slow answer never queues a second', h1 === h0 && h0 === g0 + 1, [g0, h0, h1]);
    // Real's rate limit on the box: 12 s for 5 minutes, a second inside them: the live check alone
    put(); if (S.lpReset) S.lpReset(); await step(30000);
    if (S.patHold) S.patHold.set('/games/#/sport/nba/stats', { until: Date.now() + 1500, ms: 0, probes: 0 });
    await step(10); const r1 = S.lpEvery ? S.lpEvery() : {};
    skew += 60000; if (S.patHold) S.patHold.set('/games/#/sport/nba/stats', { until: Date.now() + 1500, ms: 0, probes: 0 });
    await step(10); const r2 = S.lpEvery ? S.lpEvery() : {};
    if (S.patHold) S.patHold.clear();
    check('§3h Real\'s rate limit: 12 s for 5 minutes, a second inside them the live check\'s 36 s alone (no poll) — each timed from the refusal', r1.ms === 12000 && !(r2.ms < Infinity) && S.liveSt.steps === steps0 + 2, [r1, r2]);
    skew += 11 * 60000; const r3 = S.lpEvery ? S.lpEvery() : {};
    check('…and back to the levels after them', r3.ms != null && r3.ms < 12000, r3);
    check('§3i (guard) GET only, /stats only', reads.every(x => /\/stats$|\/livefeed/.test(x.p)));
    put(); if (S.lpReset) S.lpReset(); for (let i = 0; i < 12; i++) await step(1000); // (the 300 ms turn's time, on a stand-in clock)
    if (S.lp) Object.assign(S.lp, { back: 12000, backUntil: Date.now() + 60000 }); for (let i = 0; i < 4; i++) await step(1000);
    const rep = S.liveStReport ? S.liveStReport() : '';
    check('§3j the 🔧 line counts the poll\'s reads and its time at each level, Real\'s rate limits and the steps down', /the poll \d+/.test(rep) && /4 s \d+ s/.test(rep) && /12 s after Real's rate limit \d+ s/.test(rep) && /stepped down [2-9]×/.test(rep), rep);
    Date.now = realNow;
  }
  // ==================================================================================================================================
  // §4 At most one /stats start in 3 s for the game on screen, whatever asks (the poll, a score, the end, the live check)
  // ==================================================================================================================================
  {
    const starts = [];
    const fetch = async url => { const p = new URL(url).pathname; if (/\/stats$/.test(p)) starts.push(Date.now()); const body = /\/stats$/.test(p) ? BOX(4) : {}; return { status: 200, ok: true, headers: { get: () => null }, json: async () => body, text: async () => JSON.stringify(body), clone() { return this; } }; };
    const S = L([...NAMES, '~boxStart', 'boxFlying'], { settings: { minConf: 60, apiKey: 'sk-ant-test', auto: false, learn: false, open: true } }, { fetch, win: XHR, setTimeout: (fn, ms) => (ms >= 1000 ? 0 : setTimeout(fn, Math.min(ms || 0, 3))) }); // (a wait of a second or more never ends here: the second read stays planned)
    await S.wrappedFetch('https://web.realapp.com/livefeed/all/feed', { headers: { 'real-request-token': 'dummy' } });
    Object.assign(S.cur, { key: `nba:${ID}`, gameId: ID, sport: 'nba', watch: { id: ID, sport: 'nba' }, game: G(), gameAt: Date.now(), data: recOf(), preds: { pre: recOf(), live: null, half: null, live2: null }, liveBox: [], livePeriods: [], liveTeamBox: [], liveInjuries: [], boxAt: 0, phase: 'done' });
    const t0 = Date.now(); S.readLiveBox(S.cur.watch, () => true, 'score'); const a0 = S.boxStart ? S.boxStart.at : null;
    S.readLiveBox(S.cur.watch, () => true, 'check'); const a1 = S.boxStart ? S.boxStart.at : null;
    await sleep(60);
    check('§4a a second box read asked at once is planned no sooner than 3 s after the first (1.70.10: at once — the live check\'s, the end\'s)', a0 != null && a1 - a0 >= 3000 && starts.length === 1 && a0 - t0 < 50, { planned: a1 - a0, sent: starts.length, BOX_SCORE_GAP: S.BOX_SCORE_GAP });
    check('§4b …and counted as under way meanwhile (boxFlying): nothing starts beside it', S.boxFlying ? S.boxFlying.size >= 1 : false);
  }
  // ==================================================================================================================================
  // §4c While Real's socket brings the game's box, a score's read waits 2 s for the socket's own update, and reads nothing when it came
  // ==================================================================================================================================
  {
    const realNow = Date.now; let skew = 0; Date.now = () => realNow() + skew;
    const reads = [], queue = [];
    const fetch = async url => { const p = new URL(url).pathname; reads.push(p); const body = /\/stats$/.test(p) ? BOX(4) : {}; return { status: 200, ok: true, headers: { get: () => null }, json: async () => body, text: async () => JSON.stringify(body), clone() { return this; } }; };
    const S = L([...NAMES, 'boxSoon'], { settings: { minConf: 60, apiKey: 'sk-ant-test', auto: false, learn: false, open: true } }, { fetch, win: XHR, setTimeout: (fn, ms) => { if (/edgeLinesTick|kptSync|steSync/.test(String(fn))) return 0; /* (1.81.0, 1.84.64, 1.92.0: the page's first look for the phone's ★ lines, for the Saved list and for Edge's stat changes isn't the box's timer) */ if ((ms || 0) >= 1000 && ms < 20000) { const t = { fn, ms, at: Date.now() + ms }; queue.push(t); return t; } return ms >= 20000 ? 0 : setTimeout(fn, Math.min(ms || 0, 3)); } });
    await S.wrappedFetch('https://web.realapp.com/livefeed/all/feed', { headers: { 'real-request-token': 'dummy' } });
    Object.assign(S.cur, { key: `nba:${ID}`, gameId: ID, sport: 'nba', watch: { id: ID, sport: 'nba' }, game: G(), gameAt: Date.now(), data: recOf(), preds: { pre: recOf(), live: null, half: null, live2: null }, liveBox: [], livePeriods: [], liveTeamBox: [], liveInjuries: [], boxAt: 0, phase: 'done' });
    if (S.readLiveBox0) await S.readLiveBox0(S.cur.watch, () => true, 'page', { st: BOX(4, 40, 38), at: Date.now() - 10000 }); // (the box of the score on the board: until 1.96.0 this check had fired another of the page's timers and passed by it)
    skew += 5000; if (S.wsHeard) S.wsHeard({ playerBoxScores: [row(1, A, 5)] }, Date.now()); skew += 5000; if (S.wsHeard) S.wsHeard({ playerBoxScores: [row(1, A, 6)] }, Date.now()); // (the socket alive for this game; 1.96.0: two updates within 20 s of each other, the newest under 15 s old, now that Real's page starts it for every game: one alone had stood for a minute)
    const n = () => reads.filter(x => /\/stats$/.test(x)).length, fire = async () => { const i = queue.findIndex(t => /boxGap/.test(String(t.fn))), t = i < 0 ? null : queue.splice(i, 1)[0]; /* (the box's own timer, none of the page's others) */ if (t) { skew = Math.max(skew, t.at - realNow()); t.fn(); } await sleep(20); };
    skew += 4000; const at1 = Date.now(); if (S.boxSoon) S.boxSoon(at1); await sleep(20);
    const r0 = n(); skew += 800; if (S.wsHeard) S.wsHeard({ playerBoxScores: [row(1, A, 8)] }, Date.now()); queue.sort((x, y) => x.at - y.at); await fire();
    check('§4c a score while Real\'s socket brings the box: no read at once, and none once the socket\'s update for it came (1.70.10: a read at once)', r0 === 0 && n() === 0, { atOnce: r0, after: n() });
    skew += 6000; S.cur.game = { ...S.cur.game, awayTeamScore: 42 }; const at2 = Date.now(); if (S.boxSoon) S.boxSoon(at2); await sleep(20); queue.sort((x, y) => x.at - y.at); await fire(); await sleep(20);
    check('…and when the socket\'s update doesn\'t come within the 2 s: the box is read', n() === 1, n());
    Date.now = realNow;
  }
  // ==================================================================================================================================
  // §4d A score's read at a slower level waits for the level's own turn (Real's box known to lag); §4e a cap's wait ends with no read when the
  //     tab is hidden meanwhile (the read goal.js caught in a hidden tab, fixed before c0385df)
  // ==================================================================================================================================
  {
    const reads = [], queue = []; const doc = { hidden: false, readyState: 'interactive', addEventListener() {} };
    const fetch = async url => { const p = new URL(url).pathname; reads.push(p); const body = /\/stats$/.test(p) ? BOX(4) : {}; return { status: 200, ok: true, headers: { get: () => null }, json: async () => body, text: async () => JSON.stringify(body), clone() { return this; } }; };
    const S = L([...NAMES, 'boxSoon', '~boxStart'], { settings: { minConf: 60, apiKey: 'sk-ant-test', auto: false, learn: false, open: true } }, { fetch, win: XHR, doc, setTimeout: (fn, ms) => { if ((ms || 0) >= 1000 && ms < 20000) { const t = { fn, ms }; queue.push(t); return t; } return ms >= 20000 ? 0 : setTimeout(fn, Math.min(ms || 0, 3)); } });
    await S.wrappedFetch('https://web.realapp.com/livefeed/all/feed', { headers: { 'real-request-token': 'dummy' } });
    Object.assign(S.cur, { key: `nba:${ID}`, gameId: ID, sport: 'nba', watch: { id: ID, sport: 'nba' }, game: G(), gameAt: Date.now(), data: recOf(), preds: { pre: recOf(), live: null, half: null, live2: null }, liveBox: [], livePeriods: [], liveTeamBox: [], liveInjuries: [], boxAt: Date.now() - 30000, phase: 'done' });
    const n = () => reads.filter(x => /\/stats$/.test(x)).length;
    if (S.lp) { S.lp.key = S.cur.key; S.lp.lvl = 2; } // (the poll at 9 s: Real's box known to lag)
    if (S.boxStart) S.boxStart.key = ''; S.cur.boxAt = Date.now() - 2000; // (the last box taken 2 s ago)
    if (S.boxSoon) S.boxSoon(Date.now()); await sleep(20);
    const set = queue.filter(t => t.ms >= 6500 && t.ms <= 7100);
    check('§4d a score at the 9 s level (Real\'s box lagging): no read at once — set for the level\'s own turn, 9 s after the last box', n() === 0 && set.length === 1, { reads: n(), set: queue.map(t => t.ms) });
    queue.length = 0; if (S.lp) S.lp.lvl = 0; await sleep(10); if (S.boxStart) S.boxStart.key = ''; S.cur.boxAt = Date.now() - 30000;
    if (S.boxSoon) S.boxSoon(Date.now() + 1); await sleep(20);
    check('§4d2 …at the 4 s level a score reads at once', n() === 1, n());
    // §4e: a second read asked at once is planned for the 3 s mark; the tab hidden meanwhile: nothing read when the wait ends
    const n4e = n(); queue.length = 0; const r2 = S.readLiveBox ? S.readLiveBox(S.cur.watch, () => true, 'check') : null; await sleep(10);
    const wait = queue.find(t => t.ms >= 1000 && t.ms <= 3100);
    doc.hidden = true; if (wait) wait.fn(); const got = r2 ? await r2 : 'none'; await sleep(20); doc.hidden = false;
    check('§4e a box read waiting for the 3 s mark ends with nothing read when the tab was hidden meanwhile (a build without the fix read it once — goal.js\'s hidden tab)', !!wait && got === null && n() === n4e, { planned: !!wait, got, reads: n() });
  }
  // ==================================================================================================================================
  // §5 (source) What the rule keeps: the strings the browser tests replace, hidden tabs, the store look folded, the clock read's numbers
  // ==================================================================================================================================
  {
    const keep = ['}, 36000);', 'Date.now() - lastLiveCheck < 69000', 'Date.now() - lastLiveCheck > 12000', 'const CLOCK_READ_MS = 9000;', 'boxFastRest = 0,', 'const BOX_FAST_MS = 12000;'];
    check('§5a (guard) the strings the browser tests replace are kept as written', keep.every(k => SRC.includes(k)), keep.filter(k => !SRC.includes(k)));
    const tick = (/const CLOCK_REST = 60000;[\s\S]*?\n {2}setInterval\(\(\) => \{\n[\s\S]*?\n {2}\}, 300\);/.exec(SRC) || [''])[0];
    check('§5b the store is looked at folded too (no view.open in the 300 ms turn\'s first gate), never in a hidden tab', /if \(!cur\.watch \|\| !cur\.game \|\| !isLive\(cur\.game\) \|\| document\.hidden\) \{/.test(tick));
    check('§5c0 (guard) the clock read only while Real\'s store is not trusted — 1.70.10\'s own rule, storeAlive (no /light through a timeout while the store is alive)', /if \(storeAlive\(\) \|\| periodLeft\(cur\.game, cur\.sport\) == null/.test(tick) && !/storeQuiet/.test(SRC));
    check('§5c the clock read while the store gives nothing: 5 s open, 9 s folded, one /light in 4 s', /CLOCK_FAST_MS = Math\.round\(CLOCK_READ_MS \* 5 \/ 9\)/.test(SRC) && /fold \? CLOCK_READ_MS : CLOCK_FAST_MS/.test(tick) && /lightAt < LIGHT_CAP_MS/.test(tick));
    check('§5d (guard) the fast poll asks nothing in a hidden tab (boxFastTick\'s first gate)', /\(!ten && INDIVIDUAL\.has\(watch\.sport\)\) \|\| document\.hidden \|\| !view\.open\)/.test(SRC) /* (moved, 1.96.0: tennis has it too) */);
  }
  done();
})();
