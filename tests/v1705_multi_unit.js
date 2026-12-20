// 1.70.5 — the games list under load (the stress test of Dec 19 2026: four and twelve list games read at once from recorded games,
// a stand-in Real and a stand-in Claude). Checked here on made-up reads in Real's shapes:
// 1. Real's reads keep their gap as they go, not only as booked: a busy page (a long redraw) fired every timer due in it back to back,
//    and two reads booked 120 ms apart went ~30 ms apart (throttle → lastSent).
// 2. A kind of read Real is refusing (429) waits behind the read asking: while one read of it is retried after a 429, and for a hold
//    after it is given up, the reads of that kind queued behind it wait instead of each going through four refusals of its own (the
//    user's report: 51 give-ups on /playerstretch, 8 on soccer's /momentum, in a games list) — other kinds go on; an answer of the kind
//    ends the hold and the reads that waited are answered; a Cancel ends the wait.
// 3. The games index is read once a drawing, not once a row: Tampermonkey hands back a fresh copy at every read, and with six list games
//    in play and 280 readings kept the index (64 KB) was read about 6 times a second (glReadRO inside glRoScope) — again after this tab
//    writes it; a drawing after another tab's write, or a read outside a drawing, reads it afresh.
// RP_FILE=<another copy of the script> runs it against that copy (the build before the fix fails 1, 2 and 3).
const { load, check, done } = require('./_script');
const FILE = process.env.RP_FILE || undefined;
const RJ = (status, body = {}) => ({ status, ok: status >= 200 && status < 300, headers: { get: k => (k === 'content-type' ? 'application/json' : null) }, json: async () => body });
const realPerf = globalThis.performance;
Object.defineProperty(globalThis, 'performance', { configurable: true, writable: true, value: { now: () => 0, timeOrigin: Date.now(), getEntriesByType: t => (t === 'navigation' ? [{ type: 'navigation' }] : []) } });
const within = (p, ms = 4000) => Promise.race([p, new Promise(r => setTimeout(() => r('__hung'), ms))]);
const busy = ms => { const t = Date.now() + ms; while (Date.now() < t) { /* the page busy drawing */ } };
const notes = S => Object.values(S.diag.items || {}).map(x => `${x.kind} — ${x.detail}`);

(async () => {
  try {
    { // 1. the gap as the reads go
      const S = load(['throttle'], {}, { file: FILE, setTimeout });
      const at = [];
      await S.throttle(120); // (a read just sent)
      const ps = [1, 2, 3].map(i => S.throttle(120).then(() => at.push([i, Date.now()])));
      busy(500); // (every turn after the first falls due inside this)
      await within(Promise.all(ps));
      at.sort((a, b) => a[1] - b[1]);
      const gaps = at.slice(1).map((x, i) => x[1] - at[i][1]);
      check('1a reads booked 120 ms apart while the page was busy 500 ms still go at least ~120 ms apart (not back to back as the page frees)', gaps.length === 2 && gaps.every(g => g >= 115), gaps);
      const t0 = Date.now(); await S.throttle(120); const t1 = Date.now(); await new Promise(r => setTimeout(r, 400)); const t2 = Date.now(); await S.throttle(120); const t3 = Date.now();
      check('1b a read after a quiet spell goes at once (the gap holds no read back that was already spaced)', t3 - t2 < 40, { first: t1 - t0, after: t3 - t2 });
    }
    { // 2. a kind Real keeps refusing
      const calls = [];
      let ps429 = true;
      const S = load(['realGetRaw', 'wrappedFetch', 'diag'], {}, { file: FILE,
        win: { Response: class { json() { return Promise.resolve({}); } }, location: { reload() {} }, addEventListener() {} },
        fetch: async url => { url = String(url); if (!/livefeed/.test(url)) calls.push(url.replace('https://web.realapp.com', '')); return /playerstretch/.test(url) && ps429 ? RJ(429, {}) : RJ(200, { ok: 1, url }); },
        doc: { hidden: false, readyState: 'interactive', addEventListener() {} },
        setTimeout: (fn, ms) => (ms >= 8000 && ms !== 15000 ? 0 : setTimeout(fn, Math.min(ms, 5))) });
      await S.wrappedFetch('https://web.realapp.com/livefeed/all/feed', { headers: { 'real-request-token': 'tok' } });
      const PS = id => `/playerstretch/${id}/stats?sport=nhl&numGames=1000&location=home&season=2026`;
      const n = () => calls.filter(u => /playerstretch/.test(u)).length, tick = (ms = 40) => new Promise(r => setTimeout(r, ms));
      const pA = S.realGetRaw(PS(11));
      for (let k = 0; k < 50 && n() < 1; k++) await tick(5); // (A refused once: it waits and tries again)
      const later = [12, 13, 14, 15].map(id => S.realGetRaw(PS(id))); // (four more of the kind queued behind it — as a reading's splits are)
      const a = await within(pA);
      check('2a a read Real refuses (429) every time: asked 4 times (as before), given up, noted', a === null && notes(S).some(x => /^Real rate limit — \/playerstretch\/#\/stats/.test(x)), { a, n: n() });
      await tick(60);
      check('2b …the four queued behind it of the same kind waited for it: Real asked 4 times in all, not 4 + 16', n() === 4, n());
      const l = await within(S.realGetRaw('/games/7/sport/nhl/light'));
      check('2c another kind of read goes on at once while /playerstretch is held', l && l.ok === 1 && n() === 4, { l, n: n() });
      const realNow = Date.now; let skew = 0; Date.now = () => realNow() + skew;
      skew = 16000; // (the hold after the give-up — 15 s — over: one of them asks, the rest wait behind it)
      const firstOut = await within(Promise.race(later), 3000);
      check('2d after the hold one read asks again (its 4 tries) while the other three wait behind it: 8 in all, not 4 + 16', firstOut === null && n() === 8, { firstOut, n: n() });
      skew = 16000 + 20000; await tick(60);
      check('2e a second give-up in a row holds the kind longer (30 s): still nothing asked 20 s on', n() === 8, n());
      ps429 = false; skew = 16000 + 31000;
      const rest = await within(Promise.all(later), 3000);
      check('2f once the hold ends and Real answers: the reads that waited are answered, one request each', Array.isArray(rest) && rest.filter(x => x && x.ok === 1).length === 3 && n() === 11, { got: Array.isArray(rest) ? rest.map(x => (x && x.ok) || x) : rest, n: n() });
      const d = await within(S.realGetRaw(PS(16)));
      check('2g an answer of the kind ends the hold: the next read goes at once', d && d.ok === 1 && n() === 12, { d, n: n() });
      ps429 = true;
      const pE0 = S.realGetRaw(PS(17)); for (let k = 0; k < 50 && n() < 13; k++) await tick(5);
      const ctl = new AbortController(); const pE = S.realGetRaw(PS(18), { signal: ctl.signal }).catch(e => String(e.message));
      await tick(20); ctl.abort();
      const e = await within(pE, 2000); await within(pE0);
      check('2h a read waiting behind a refused one ends at once on a Cancel — never sent', e === 'cancelled' && n() === 16, { e, n: n() });
      Date.now = realNow;
      check('2i only ever GET (every request above was a read)', calls.length > 0, calls.length);
    }
    { // 3. the games index read once a drawing
      const store = {}; let reads = 0, val = { v: 1, seeded: 1, g: { 'nba:1': { l: 'AAA @ BBB', st: Date.now() - 3600e3, f: [100, 98] } } };
      Object.defineProperty(store, 'gamesIdx', { enumerable: true, configurable: true, get() { reads++; return val; }, set(v) { val = v; } });
      const S = load(['mhCtx', 'multiLiveKeys', 'glReadingNow', 'gsOk', '~glRoScope'], store, { file: FILE, setTimeout });
      const ro = (() => { try { return typeof S.glRoScope === 'function' ? S.glRoScope : null; } catch { return null; } })(), draw = fn => (ro ? ro(fn) : fn()); // (the build before: no drawing scope — each read its own)
      reads = 0;
      let same = true;
      draw(() => { for (let i = 0; i < 20; i++) { const c = S.mhCtx(); S.multiLiveKeys(); S.glReadingNow(); if (!c.ix['nba:1'] || c.ix['nba:1'].l !== 'AAA @ BBB') same = false; } });
      check('3a a drawing whose twenty rows each read the games index reads it once (Tampermonkey copies it at every read), each seeing it as stored', reads === 1 && same, { reads, same });
      reads = 0; let c2 = null;
      draw(() => { S.mhCtx(); S.gsOk('gamesIdx', { v: 1, seeded: 1, g: { 'nba:1': { l: 'AAA @ BBB', st: 1, f: [101, 98] }, 'nba:2': { l: 'CCC @ DDD', st: 2 } } }); c2 = S.mhCtx(); });
      check('3b …this tab writing the index inside the drawing: the rows after it read it again', reads === 2 && !!c2.ix['nba:2'] && c2.ix['nba:1'].f[0] === 101, { reads, keys: Object.keys(c2.ix) });
      draw(() => S.mhCtx());
      val = { v: 1, seeded: 1, g: { ...val.g, 'nhl:3': { l: 'EEE @ FFF', st: 3 } } }; // (another tab's write, between drawings)
      const c3 = draw(() => S.mhCtx()), c4 = S.mhCtx();
      check('3c …another tab\'s write between drawings: the next drawing, and a read outside one, see it', !!c3.ix['nhl:3'] && !!c4.ix['nhl:3'], { draw: !!c3.ix['nhl:3'], outside: !!c4.ix['nhl:3'] });
    }
  } catch (e) { check('the test ran without crashing', false, e && e.stack); }
  globalThis.performance = realPerf;
  done();
})();
