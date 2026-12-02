// 1.23.4 — "the panel is now just saying: Waiting for Real to finish signing in on this page" (Wild vs Ducks, Dec 1 2026), after
// "one update" — and no request from the script since 10:01 PM. The panel reads Real with the sign-in Real's own page uses. Now:
// - it takes that sign-in in any of the ways Real may send it: its own "real-…" headers, an Authorization header, or cookies only;
// - one endpoint refusing a read no longer throws away a sign-in Real accepted a moment ago (which left the panel waiting until Real's
//   page was used again);
// - the 🔧 report says what Real's page sent on this tab (counts only — never a header's value) and how many reads Real refused.
const { load, check, done } = require('./_script');
const json = (status, body = {}) => ({ status, ok: status >= 200 && status < 300, headers: { get: k => (k === 'content-type' ? 'application/json' : null) }, json: async () => body });

(async () => {
  const mk = (fetchImpl) => {
    const sent = [];
    const R = load(['wrappedFetch', 'realGetRaw', 'pageNetLine', 'diag'], { settings: { minConf: 60 } }, {
      fetch: async (url, init) => { sent.push({ url: String(url), init: init || {} }); return fetchImpl(String(url), init || {}); },
      setTimeout: (fn, ms) => (ms === 25000 ? 0 : setTimeout(fn, Math.min(ms, 3))), win: { XMLHttpRequest: class { open() {} setRequestHeader() {} send() {} } } });
    return { R, sent };
  };
  const kinds = R => Object.values(R.diag.items || {}).map(x => `${x.kind} ${x.detail}`);

  { // Real's own headers, as before
    const { R, sent } = mk(async () => json(200, { game: { id: 1 } }));
    await R.wrappedFetch('https://web.realapp.com/livefeed/all/feed', { headers: { 'real-request-token': 'tok' } });
    const j = await R.realGetRaw('/games/1/sport/nhl/light');
    const mine = sent.filter(x => /\/games\/1\//.test(x.url));
    check('Real\'s own sign-in headers ("real-…") are taken, as before', j && j.game && mine.length === 1 && mine[0].init.headers['real-request-token'] === 'tok' && mine[0].init.method === 'GET', mine.map(x => x.init.method));
  }
  { // an Authorization header
    const { R, sent } = mk(async () => json(200, { ok: 1 }));
    await R.wrappedFetch('https://web.realapp.com/livefeed/all/feed', { headers: { Authorization: 'Bearer abc' } });
    const j = await R.realGetRaw('/games/1/sport/nhl/light');
    const mine = sent.filter(x => /\/games\/1\//.test(x.url));
    check('…an Authorization header is taken as Real\'s sign-in too', !!j && mine.length === 1 && mine[0].init.headers.Authorization === 'Bearer abc', mine.length);
  }
  { // cookies only: the script reads the way the app does; if Real refuses that, it goes back to waiting
    let status = 200;
    const { R, sent } = mk(async () => json(status, { ok: 1 }));
    await R.wrappedFetch('https://web.realapp.com/livefeed/all/feed', { credentials: 'include' });
    const j = await R.realGetRaw('/games/1/sport/nhl/light');
    const mine = sent.filter(x => /\/games\/1\//.test(x.url));
    check('…and a page that signs with cookies only: the script reads the same way (credentials: include), GET only', !!j && mine.length === 1 && mine[0].init.credentials === 'include' && mine[0].init.method === 'GET', mine.map(x => x.init.credentials));
    status = 401;
    const j2 = await R.realGetRaw('/games/1/sport/nhl/stats').catch(e => String(e.message));
    check('…until Real refuses that: then no cookie reads any more, and the panel waits for Real\'s sign-in as before', j2 === 'no-headers' || j2 === null, j2);
  }
  { // one endpoint refusing a read doesn't throw away a sign-in Real accepted a moment ago
    const { R } = mk(async url => (/momentum/.test(url) ? json(403) : json(200, { ok: 1 })));
    await R.wrappedFetch('https://web.realapp.com/livefeed/all/feed', { headers: { 'real-request-token': 'tok' } });
    await R.realGetRaw('/games/1/sport/nhl/light');
    const m = await R.realGetRaw('/games/1/sport/nhl/momentum');
    const after = await R.realGetRaw('/games/1/sport/nhl/stats');
    check('one endpoint refusing a read (momentum 403) doesn\'t throw away a sign-in Real accepted seconds ago: the next read still goes through', m === null && !!after && after.ok === 1 && kinds(R).some(k => /^Real refused one read 403 \/games\/#\/sport\/nhl\/momentum · the sign-in kept/.test(k)) && kinds(R).length === 1, kinds(R)); // (one line in the log for it)
  }
  { // a young sign-in Real stops accepting everywhere (two different reads refused): it has run out — dropped at the second (paused.js's USI @ WGA)
    let expired = false;
    const { R } = mk(async url => (expired ? json(401) : json(200, { ok: 1 })));
    await R.wrappedFetch('https://web.realapp.com/livefeed/all/feed', { headers: { 'real-request-token': 'tok' } });
    await R.realGetRaw('/games/1/sport/nhl/light');
    expired = true;
    const a = await R.realGetRaw('/games/1/sport/nhl/light').catch(x => String(x.message));
    check('…but a read Real answered with this sign-in, now refused: the sign-in has run out, however young — dropped, the panel waits for a fresh one', a === 'no-headers' && /the panel's sign-in: none/.test(R.pageNetLine()), a);
    const { R: R3 } = mk(async url => (/(momentum|splits)/.test(url) ? json(403) : json(200, { ok: 1 })));
    await R3.wrappedFetch('https://web.realapp.com/livefeed/all/feed', { headers: { 'real-request-token': 'tok' } });
    await R3.realGetRaw('/games/1/sport/nhl/light');
    const m1 = await R3.realGetRaw('/games/1/sport/nhl/momentum'), m2 = await R3.realGetRaw('/games/1/sport/nhl/splits').catch(x => String(x.message));
    check('…and two different reads refused in a row (neither answered before): run out too — dropped at the second', m1 === null && m2 === 'no-headers', { m1, m2 });
    // the same one endpoint refusing again and again, between answered reads, never drops it
    const { R: R2 } = mk(async url => (/momentum/.test(url) ? json(403) : json(200, { ok: 1 })));
    await R2.wrappedFetch('https://web.realapp.com/livefeed/all/feed', { headers: { 'real-request-token': 'tok' } });
    let ok = true;
    for (let i = 0; i < 3; i++) { await R2.realGetRaw('/games/1/sport/nhl/light'); await R2.realGetRaw('/games/1/sport/nhl/momentum'); const s2 = await R2.realGetRaw('/games/1/sport/nhl/stats').catch(() => null); ok = ok && !!s2 && s2.ok === 1; }
    check('…while one endpoint refusing again and again between answered reads never drops it', ok, ok);
  }
  { // an expired sign-in still goes back to waiting for a fresh one (Real's page hands one over when it's used)
    const { R } = mk(async () => json(401));
    await R.wrappedFetch('https://web.realapp.com/livefeed/all/feed', { headers: { 'real-request-token': 'old' } });
    const realNow = Date.now; Date.now = () => realNow() + 300000;
    const e = await R.realGetRaw('/games/1/sport/nhl/light').catch(x => String(x.message));
    Date.now = realNow;
    check('…while a sign-in that has expired (five minutes old, refused) still goes: the panel waits for Real\'s page to hand over a fresh one', e === 'no-headers', e);
  }
  { // the report line: what Real's page sent here — counts only, never a value
    const { R } = mk(async () => json(200, {}));
    await R.wrappedFetch('https://web.realapp.com/livefeed/all/feed', { headers: { 'real-request-token': 'SECRET-TOKEN-1' } });
    await R.wrappedFetch('https://web.realapp.com/games/9/sport/nhl/feed', { credentials: 'include' });
    await R.wrappedFetch('https://web.realapp.com/homemenu', {});
    await R.wrappedFetch('https://mobileweb.realapp.com/livefeed/all/feed', {});
    await R.wrappedFetch(new (class { constructor() { this.url = 'https://web.realapp.com/x'; this.headers = { Authorization: 'Bearer SECRET-2' }; } })());
    const line = R.pageNetLine();
    check('the 🔧 report says what Real\'s page sent on this tab: how many requests, with which kind of sign-in (counts only)', /Real's page asked web\.realapp\.com ×4 \(1 with its own sign-in headers, 1 with an Authorization header, 1 with cookies only, 1 with neither\), mobileweb\.realapp\.com ×1 \(Real's signed-out site\)/.test(line) && /its reads Real refused: 0/.test(line), line);
    check('…and never a value: no token, no header text', !/SECRET|Bearer|real-request-token/.test(line));
  }
  done();
})().catch(e => { console.log('WRONG crashed: ' + (e && e.stack || e)); process.exitCode = 1; });
