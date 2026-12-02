// 1.23.6 — "it's still giving me issues like nothing was changed": when Tampermonkey starts the panel after Real's page, the panel never
// hears Real's sign-in, and a reload doesn't always start it in time. Now the panel reads through Real's own reader — the function Real's
// page reads with, found once in Real's code (webpack): Real's code puts Real's sign-in on each read itself, so the panel never sees, keeps
// or makes one. Checked here with a stand-in of Real's code, shaped like Real's bundle (webpackChunkreal; a module whose reader sends
// RealRequestToken / RealSessionToken with cache: no-cache):
// - no sign-in heard → the read goes through Real's reader, GET only, Real's data host, and its answer comes back;
// - a sign-in heard → used as before (the reader is only the fallback);
// - a borrowed sign-in that has run out → Real's reader carries on at once (no waiting for Real's page, no pause);
// - Real refusing the reader (a read it answered before, or two kinds) → set aside for a minute, back to waiting as before;
// - 429 → spaced and tried again; a late start with the reader found → no reload; its answers aren't counted as Real's page's;
// - Real's code without the reader → as before; looked for at most every 30 s; the report says what it found (never a value).
const { load, check, done } = require('./_script');
const RJ = (status, body = {}) => ({ status, ok: status >= 200 && status < 300, headers: { get: k => (k === 'content-type' ? 'application/json' : null) }, json: async () => body });

const realPerf = globalThis.performance;
Object.defineProperty(globalThis, 'performance', { configurable: true, writable: true, value: { now: () => 0, timeOrigin: Date.now(), getEntriesByType: t => (t === 'navigation' ? [{ type: 'navigate' }] : []) } });
class FakeResponse { constructor(url) { this.url = url; } json() { return Promise.resolve({}); } }

/** A stand-in of Real's page code: its webpack chunk list and, when `reader`, the module whose function reads Real with Real's sign-in. */
function realCode({ reader = true, answer, win, signed = true } = {}) {
  const calls = [];
  async function realRequest(url, opts) { /* headers: RealRequestToken, RealSessionToken; cache: 'no-cache' */
    calls.push({ url, method: (opts && opts.method) || 'GET', signal: !!(opts && opts.signal), auth: !!(opts && opts.headers && opts.headers['real-auth-info']) });
    const r = await answer(url, calls.length);
    if (r && r.__status) { const e = new Error('Request failed'); e.statusCode = r.__status; throw e; }
    return r;
  }
  // Real's store (ApiDalStore): its dals' Get puts Real's account sign-in (real-auth-info) on top of the request function's own headers, and
  // reads Real's signed-out server when the page isn't signed in — as Real's DalBase.Request does
  const store = { get HasAuthInfo() { return signed; }, GetUrl: ({ method }) => (!signed && method === 'GET' ? 'https://mobileweb.realapp.com' : 'https://web.realapp.com') };
  store.Game = { Get: (p, t = {}) => realRequest(`${store.GetUrl({ method: 'GET' })}${p}`, { method: 'GET', headers: signed ? { 'real-auth-info': 'u!d!t' } : {}, ...t }) };
  const m = { 101: function other() { /* a module about colours */ }, 58872: function requestModule() { /* RealRequestToken RealSessionToken no-cache — the bare request function: never used alone */ },
    ...(reader ? { 68822: function storeModule() { /* new ApiDalStore(ApiEndpoint, { publicUrl: MobileWebApiEndpoint }) */ } } : {}) };
  const req = id => (String(id) === '68822' && reader ? { Z: store } : String(id) === '58872' ? { Z: realRequest } : {}); req.m = m;
  let pushes = 0;
  const chunks = []; chunks.push = function (d) { pushes++; if (d && typeof d[2] === 'function') d[2](req); return Array.prototype.push.call(this, d); };
  return { chunks, calls, pushes: () => pushes };
}
const NAMES = ['realGetRaw', 'wrappedFetch', 'pageNetLine', 'diag', 'canRead', 'pageNet', '~lateSeen', '~lateAct', 'heardAnswer', 'headersBack', '~appHeaders', 'stepTxt', 'cur', 'unseenTxt'];
function tab({ code, fetch, store = {}, timeouts = 'fast', Resp } = {}) {
  const reloads = [];
  const win = { Response: Resp || class extends FakeResponse {}, location: { reload: () => reloads.push(1) }, addEventListener() {}, ...(code ? { webpackChunkreal: code.chunks } : {}) };
  const S = load(NAMES, store, { win, fetch: fetch || (async () => { throw new Error('the page fetch was used'); }), doc: { hidden: false, readyState: 'interactive', addEventListener() {} },
    setTimeout: timeouts === 'fast' ? (fn, ms) => (ms === 25000 ? 0 : setTimeout(fn, Math.min(ms, 5))) : (fn, ms) => (ms >= 8000 ? 0 : setTimeout(fn, Math.min(ms, 5))) }); // ('nolong': a wait for Real's page — 12 s, 15 s — never ends)
  return { S, reloads, win };
}
const notes = S => Object.values(S.diag.items || {}).map(x => `${x.kind} — ${x.detail}`);
const within = (p, ms = 3000) => Promise.race([p, new Promise(r => setTimeout(() => r('__hung'), ms))]);

(async () => {
  try {
    { // no sign-in heard: the read goes through Real's own reader
      const code = realCode({ answer: async () => ({ game: { id: 1 } }) });
      const { S } = tab({ code });
      const j = await within(S.realGetRaw('/games/1/sport/nba/light'));
      check('no sign-in heard: Real\'s own reader reads it — the answer comes back', j && j.game && j.game.id === 1, j);
      check('…GET only, to Real\'s data host, with Real\'s whole sign-in (its account part too, added by Real\'s store) and a way to give up', code.calls.length === 1 && code.calls[0].method === 'GET' && code.calls[0].url === 'https://web.realapp.com/games/1/sport/nba/light' && code.calls[0].signal && code.calls[0].auth, code.calls);
      check('…the panel can read (no "waiting for Real\'s sign-in")', S.canRead() === true);
      check('…the report says the reader was found and Real\'s page is signed in — and nothing of a sign-in', /Real's own reader: found \(1 kinds of read answered through it\), Real's page signed in/.test(S.pageNetLine()) && !/token|sess/i.test(S.pageNetLine()), S.pageNetLine().split(' · ').slice(2, 4).join(' · '));
      await within(S.realGetRaw('/games/1/sport/nba/stats'));
      check('…Real\'s code is looked into once, not on every read', code.pushes() === 1, code.pushes());
    }
    { // a sign-in heard from Real's page: used as before
      const code = realCode({ answer: async () => ({ from: 'reader' }) });
      const sent = [];
      const { S } = tab({ code, fetch: async (url, init) => { sent.push({ url: String(url), init }); return RJ(200, { from: 'borrowed' }); } });
      await S.wrappedFetch('https://web.realapp.com/livefeed/all/feed', { headers: { 'real-request-token': 'tok' } });
      const j = await within(S.realGetRaw('/games/1/sport/nba/light'));
      check('a sign-in heard from Real\'s page is used as before (the reader is only the fallback)', j && j.from === 'borrowed' && code.calls.length === 0, { j, reader: code.calls.length });
    }
    { // a borrowed sign-in that has run out: the reader carries on at once — no waiting for Real's page (a wait of 8 s or more would never end here)
      const code = realCode({ answer: async () => ({ from: 'reader' }) });
      let n = 0;
      const { S } = tab({ code, timeouts: 'nolong', fetch: async url => { n++; return /livefeed/.test(url) ? RJ(200) : RJ(401, { statusCode: 401 }); } });
      await S.wrappedFetch('https://web.realapp.com/livefeed/all/feed', { headers: { 'real-request-token': 'old' } });
      const realNow = Date.now; Date.now = () => realNow() + 300000; // five minutes on: Real's sign-in has run out
      const j = await within(S.realGetRaw('/games/1/sport/nba/light'));
      Date.now = realNow;
      check('a borrowed sign-in that has run out: Real\'s own reader carries on at once (no wait, no pause)', j && j.from === 'reader', j);
    }
    { // Real refusing the reader: a read it answered before, now refused → set aside for a minute, back to waiting for Real's page as before
      let refuse = false;
      const code = realCode({ answer: async () => (refuse ? { __status: 401 } : { ok: 1 }) });
      const { S } = tab({ code });
      await within(S.realGetRaw('/games/1/sport/nba/light'));
      refuse = true;
      const a = await within(S.realGetRaw('/games/1/sport/nba/light').catch(e => String(e.message)));
      check('the reader refused on a read it answered before: Real isn\'t signing this tab in — the read says so (no-headers), noted without a value', a === 'no-headers' && notes(S).some(x => /^Real refused a read — 401 \/games\/#\/sport\/nba\/light · through Real's own reader — set aside for a minute/.test(x)), notes(S));
      check('…set aside: the panel can\'t read now (it waits for Real\'s page, as before)', S.canRead() === false && /found, refused just now/.test(S.pageNetLine()), S.canRead());
      const b = await within(S.realGetRaw('/games/1/sport/nba/stats').catch(e => String(e.message)));
      check('…a read meanwhile waits for Real\'s sign-in and says so when none comes', b === 'no-headers', b);
      const code2 = realCode({ answer: async u => (/momentum|splits/.test(u) ? { __status: 403 } : { ok: 1 }) });
      const t2 = tab({ code: code2 });
      await within(t2.S.realGetRaw('/games/1/sport/nba/light'));
      await within(t2.S.realGetRaw('/games/1/sport/nba/momentum'));
      check('one kind of read refused (never answered before): the reader stays', t2.S.canRead() === true);
      const s2 = await within(t2.S.realGetRaw('/games/1/sport/nba/splits').catch(e => String(e.message)));
      check('…a second kind refused too (no answer between): set aside', s2 === 'no-headers' && t2.S.canRead() === false, s2);
      // two one-off refusals with answered reads between them don't add up (the borrowed sign-in's rule)
      const code3 = realCode({ answer: async u => (/momentum|splits/.test(u) ? { __status: 403 } : { ok: 1 }) });
      const t3 = tab({ code: code3 });
      await within(t3.S.realGetRaw('/games/1/sport/nba/light')); await within(t3.S.realGetRaw('/games/1/sport/nba/momentum'));
      for (let i = 0; i < 3; i++) await within(t3.S.realGetRaw('/games/1/sport/nba/stats'));
      const s3 = await within(t3.S.realGetRaw('/games/1/sport/nba/splits').catch(e => String(e.message)));
      check('two one-off refusals with answered reads between them: the reader stays', s3 === null && t3.S.canRead() === true, s3);
      // a page Real hasn't signed in: nothing ever answered — set aside at the first refusal (no refused read every minute, the pause shows)
      const code4 = realCode({ answer: async () => ({ __status: 401 }) });
      const t4 = tab({ code: code4 });
      const s4 = await within(t4.S.realGetRaw('/games/1/sport/nba/light').catch(e => String(e.message)));
      check('a tab Real hasn\'t signed in (nothing answered yet): set aside at the first refusal', s4 === 'no-headers' && t4.S.canRead() === false && code4.calls.length === 1, s4);
      t4.S.cur.waitSign = true; t4.S.cur.step = 'x'; t4.S.cur.unseen = { path: '/a', noSign: true };
      check('…the panel says Real is refusing its reads and to check the Real sign-in — not "reload and it starts in time"', /Real is refusing the panel's reads/.test(t4.S.stepTxt()) && /check you're still signed in to Real/.test(t4.S.unseenTxt()) && !/starts in time/.test(t4.S.unseenTxt()), [t4.S.stepTxt(), t4.S.unseenTxt()]);
      const realNow = Date.now; Date.now = () => realNow() + 61000;
      const back = await within(t4.S.headersBack(240000), 3000);
      Date.now = realNow;
      check('…and a wait for Real\'s sign-in wakes when the reader\'s minute aside is over (not after 4 minutes)', back === true, back);
    }
    { // an error whose body isn't Real's JSON (a page in between): its status taken from the answer itself — a 429 still waits and tries again
      class HtmlResponse { constructor(url, status) { this.url = url; this.status = status; } json() { return Promise.reject(new SyntaxError('Unexpected token <')); } }
      const code = realCode({ answer: async (u, n) => { if (n === 1) { await new HtmlResponse(u, 429).json(); } return { ok: 3 }; } }); // (Real's reader reads the body first: a SyntaxError, no statusCode)
      const t = tab({ code, Resp: HtmlResponse });
      const j = await within(t.S.realGetRaw('/games/1/sport/nba/light'));
      check('a 429 whose body isn\'t Real\'s JSON: its status is read from the answer, and it waits and tries again', j && j.ok === 3 && code.calls.length === 2, { j, calls: code.calls.length });
    }
    { // the reader's own requests go through the panel's fetch listener when it started in time: never taken for Real's page's
      let pageFetch = null;
      const code = realCode({ answer: async u => { await pageFetch(u, { headers: { 'real-request-token': 'fresh', 'real-session-token': 's' } }); return { ok: 1 }; } });
      const t = tab({ code, fetch: async () => RJ(200, {}) }); pageFetch = t.S.wrappedFetch;
      await within(t.S.realGetRaw('/games/1/sport/nba/light'));
      check('the reader\'s own request through the fetch listener: not counted as Real\'s page, its sign-in not taken', t.S.pageNet.web === 0 && !t.S.appHeaders, { web: t.S.pageNet.web, borrowed: !!t.S.appHeaders });
    }
    { // a read through the reader that never answers: given up, and not counted as answered
      const code = realCode({ answer: () => new Promise(() => {}) });
      const reloads = [];
      const S = load(NAMES, {}, { win: { Response: FakeResponse, location: { reload: () => reloads.push(1) }, addEventListener() {}, webpackChunkreal: code.chunks }, fetch: async () => RJ(200), doc: { hidden: false, readyState: 'interactive', addEventListener() {} },
        setTimeout: (fn, ms) => setTimeout(fn, Math.min(ms, 5)) });
      const j = await within(S.realGetRaw('/games/1/sport/nba/light'));
      check('a read through the reader that never answers: given up (25 s), noted, and not counted as answered', j === null && /found \(0 kinds of read answered/.test(S.pageNetLine()) && notes(S).some(x => /^Real didn't answer in time/.test(x)), S.pageNetLine().split(' · ')[2]);
    }
    { // 429: spaced out and tried again
      const code = realCode({ answer: async (u, n) => (n === 1 ? { __status: 429 } : { ok: 2 }) });
      const { S } = tab({ code });
      const j = await within(S.realGetRaw('/games/1/sport/nba/light'));
      check('Real says "slow down" (429) through the reader: it waits and tries again', j && j.ok === 2 && code.calls.length === 2, code.calls.length);
    }
    { // the reader's answers are the panel's own, not Real's page reading; a late start with the reader found isn't reloaded
      let R = null;
      const code = realCode({ answer: async u => { await new R(u).json(); await new R(u).json(); return { ok: 1 }; } });
      const t = tab({ code });
      R = t.win.Response; // (the stand-in Real reads its answer as Real's code does — through Response.prototype.json, which the panel listens on)
      // (Real's code was there before the script: a late start)
      check('Real\'s app already running at the start: a late start', t.S.lateSeen > 0, t.S.lateAct);
      check('…with Real\'s own reader found there is nothing to reload for', t.reloads.length === 0 && /reads through Real's own reader/.test(t.S.lateAct), t.S.lateAct);
      await within(t.S.realGetRaw('/games/9/sport/nhl/feed'));
      check('…the reader\'s answers are not counted as answers Real\'s page read', t.S.pageNet.answers === 0, t.S.pageNet.answers);
    }
    { // Real's code without the reader: as before (waits for Real's page); looked for at most every 30 s
      const code = realCode({ reader: false });
      const { S } = tab({ code });
      const e = await within(S.realGetRaw('/games/1/sport/nba/light').catch(x => String(x.message)));
      check('Real\'s code without its reader: the panel waits for Real\'s sign-in as before', e === 'no-headers' && S.canRead() === false, e);
      check('…the report says why', /Real's own reader: Real's reader wasn't found in its code/.test(S.pageNetLine()), S.pageNetLine().split(' · ')[2]);
      await within(S.realGetRaw('/games/1/sport/nba/stats').catch(() => null));
      check('…and Real\'s code isn\'t searched again on every read (30 s apart)', code.pushes() === 1, code.pushes());
    }
    { // no Real code on the page (the script started in time): nothing looked into, the borrowed sign-in as ever
      const { S } = tab({ fetch: async () => RJ(200, { ok: 1 }) });
      await S.wrappedFetch('https://web.realapp.com/livefeed/all/feed', { headers: { 'real-request-token': 'tok' } });
      const j = await within(S.realGetRaw('/games/1/sport/nba/light'));
      check('started in time (no Real code yet): the borrowed sign-in, as ever', j && j.ok === 1 && /Real's own reader: Real's code isn't loaded yet|Real's own reader: not looked for yet/.test(S.pageNetLine()), S.pageNetLine().split(' · ')[2]);
    }
    { // a page Real hasn't signed in: Real's store reads Real's signed-out server, as Real's page does — and the report says so
      const code = realCode({ signed: false, answer: async u => (/mobileweb/.test(u) ? { ok: 'public' } : { __status: 401 }) });
      const { S } = tab({ code });
      const j = await within(S.realGetRaw('/home/nba/day/next?cohort=0&day=2026-12-02'));
      check('a page Real hasn\'t signed in: the store reads Real\'s signed-out server (no account sign-in), and the report says the page isn\'t signed in', j && j.ok === 'public' && /mobileweb/.test(code.calls[0].url) && !code.calls[0].auth && /Real's page NOT signed in/.test(S.pageNetLine()), { call: code.calls[0], line: S.pageNetLine().split(' · ')[2] });
    }
  } finally { Object.defineProperty(globalThis, 'performance', { configurable: true, writable: true, value: realPerf }); }
  done();
})();
