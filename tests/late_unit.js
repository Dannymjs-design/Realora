// 1.23.4 — "still no luck … only loads that game" (the report: "Real's page asked web.realapp.com ×0" for 45 minutes on a tab opened at
// 10:29 PM, while a tab opened earlier read away). Real's app takes the browser's fetch once, when its code loads (the node-fetch browser
// shim in its bundle: `module.exports = self.fetch`), so the panel only hears Real's page when Tampermonkey starts the script first. When
// Tampermonkey starts it later, the panel heard nothing at all — no sign-in, no game. Now:
// - a late start is told (Real's app already running, its reads already made, or answers read that the panel never heard asked for);
// - the answers Real's page reads still find the game (Response.prototype.json / .text) — never the script's own reads;
// - the page is reloaded once, by itself, only where that can't disturb anything (never a reload's own load, never after typing, never
//   while a field has the focus, only in the tab's first 20 s in front — or when a hidden tab first comes to the front — and not where
//   reloading hasn't helped), and whether the reload helped is counted;
// - the panel and the 🔧 report say what happened.
const { load, check, done } = require('./_script');

const realPerf = globalThis.performance;
const setPerf = (nav, timeOrigin) => Object.defineProperty(globalThis, 'performance', { configurable: true, writable: true, value: { now: () => 0, timeOrigin: timeOrigin || Date.now(), getEntriesByType: t => (t === 'navigation' ? (nav ? [{ type: nav }] : []) : []) } });
class FakeResponse { constructor(url) { this.url = url; } json() { return Promise.resolve({ ok: 1 }); } text() { return Promise.resolve('{}'); } }
const NAMES = ['~lateSeen', '~lateAct', 'pageStart', 'seenGames', 'pageNet', 'pageNetLine', 'realGetRaw', 'wrappedFetch', 'diag', 'unseenTxt', 'cur', 'lateTxt', 'heardAnswer'];

function tab({ app = false, nav = 'navigate', hidden = false, store = {}, fetch, typed = false, focus = null, opened = 0 } = {}) {
  setPerf(nav, opened ? Date.now() - opened : 0);
  const timers = [], docL = {}, winL = {}, reloads = [];
  const doc = { hidden, readyState: app ? 'interactive' : 'loading', activeElement: focus, addEventListener: (k, fn) => { (docL[k] ||= []).push(fn); } };
  const win = { Response: class extends FakeResponse {}, location: { reload: () => reloads.push(Date.now()) }, addEventListener: (k, fn) => { (winL[k] ||= []).push(fn); }, ...(app ? { webpackChunkreal: [] } : {}) };
  const S = load(NAMES, store, { doc, win, fetch: fetch || (async () => ({ status: 200, ok: true, headers: { get: () => 'application/json' }, json: async () => ({}) })), setTimeout: (fn, ms) => { timers.push({ fn, ms }); return timers.length; } });
  if (typed) (winL.input || []).forEach(fn => fn({ isTrusted: true }));
  const fire = (min = 0, max = 1e9) => { const due = timers.filter(t => t.ms >= min && t.ms <= max); for (const t of due) timers.splice(timers.indexOf(t), 1); due.forEach(t => t.fn()); };
  return { S, win, doc, docL, winL, reloads, timers, store, fire };
}
const notes = S => Object.values(S.diag.items || {}).map(x => `${x.kind} — ${x.detail}`);

(async () => { try {
  { // Real's app already running when the script starts: told at once, the page reloaded once (after the note and the storage write)
    const t = tab({ app: true });
    check('Real\'s app already running at the start: a late start, told at once', t.S.lateSeen > 0 && t.S.pageStart.app === true, t.S.pageStart);
    check('…not reloaded on the spot (the storage write and the note get out first)', t.reloads.length === 0 && t.store.lateStart && t.store.lateStart.pending > 0, t.store.lateStart);
    t.fire(0, 2500);
    check('…then reloaded once', t.reloads.length === 1 && /reloaded once/.test(t.S.lateAct), t.S.lateAct);
    check('…and the problem log says why, without a value', notes(t.S).some(n => /^The panel started after Real's page — Real's app was already running/.test(n) && /reloaded once to start in time/.test(n)), notes(t.S));
  }
  { // the load after our reload: on time this time — counted as helped (15 s in)
    const store = { lateStart: { since: Date.now(), helped: 0, failed: 0, pending: Date.now() - 2000 } };
    const t = tab({ nav: 'reload', store });
    check('the load after the reload: its marker cleared at once', t.store.lateStart.pending === 0, t.store.lateStart);
    await t.S.wrappedFetch.call(null, 'https://web.realapp.com/livefeed/all/feed', { headers: { 'real-request-token': 'x' } }).catch(() => {});
    t.fire(15000, 15000);
    check('…Real\'s page heard this time: the reload is counted as having helped, at the first request heard', t.store.lateStart.helped === 1 && t.store.lateStart.failed === 0 && t.S.lateSeen === 0, t.store.lateStart);
    check('…and the report says the panel started in time', /the panel started in time/.test(t.S.pageNetLine()), t.S.pageNetLine().split(' · ').pop());
  }
  { // late again after our reload: counted as failed, noted, and never reloaded twice in a row
    const store = { lateStart: { since: Date.now(), helped: 0, failed: 0, pending: Date.now() - 2000 } };
    const t = tab({ app: true, nav: 'reload', store });
    t.fire(0, 2500);
    check('late again on the reload\'s own load: no second reload (never a loop)', t.reloads.length === 0 && /the panel's own reload didn't help/.test(t.S.lateAct), t.S.lateAct);
    check('…and the panel says to reload to try again and send the report (not that a reload starts it in time)', /even after a reload/.test(t.S.lateTxt()) && /send the 🔧 report/.test(t.S.lateTxt()), t.S.lateTxt());
    t.fire(0, 0);
    check('…counted as not having helped at once (no waiting: a quick F5 can\'t lose it), and noted', t.store.lateStart.failed === 1 && notes(t.S).some(n => /^A reload didn't fix the late start/.test(n)), t.store.lateStart);
  }
  { // a reload's own load in a browser that gives no navigation type: the stored marker alone says it is ours — never reloaded again
    const store = { lateStart: { since: Date.now(), helped: 0, failed: 0, pending: Date.now() - 2000 } };
    const t = tab({ app: true, nav: '', store });
    t.fire(0, 2500);
    check('no navigation type, our marker fresh: taken for our reload\'s load — not reloaded again', t.reloads.length === 0 && /own reload didn't help/.test(t.S.lateAct) && t.store.lateStart.failed === 1, t.S.lateAct);
  }
  { // Real's app global there at the start, but Real's page is heard all the same: no late start, and the reload is called off
    const t = tab({ app: true });
    check('Real\'s app already running: taken for a late start', t.S.lateSeen > 0, t.S.lateAct);
    await t.S.wrappedFetch('https://web.realapp.com/livefeed/all/feed', { headers: { 'real-request-token': 'x' } });
    t.fire(0, 2500);
    check('…but a request of Real\'s page is heard before the reload: called off — no reload, no late start, the marker cleared', t.reloads.length === 0 && t.S.lateSeen === 0 && /heard after all/.test(t.S.lateAct) && !t.store.lateStart.pending, { act: t.S.lateAct, store: t.store.lateStart });
    check('…the report says it started in time, and the problem log has no late start in it', /the panel started in time/.test(t.S.pageNetLine()) && !notes(t.S).some(n => /^The panel started after Real's page/.test(n)), notes(t.S));
    const img = tab({ app: true });
    await img.S.wrappedFetch('https://media.realapp.com/a.png').catch(() => {});
    img.fire(0, 2500);
    check('…a picture fetched from Real is not Real\'s page reading its data: the reload still goes', img.reloads.length === 1, img.S.lateAct);
  }
  { // the user's own F5 within two minutes of a late load: a reload all the same — never reloaded again, counted, and the text says so
    const store = { lateStart: { since: Date.now(), helped: 0, failed: 0, lastLate: Date.now() - 30000 } };
    const t = tab({ app: true, nav: 'reload', store });
    t.fire(0, 2500); t.fire(0, 0);
    check('your own F5 after a late load, late again: not reloaded by the panel, counted as a reload that didn\'t help', t.reloads.length === 0 && /a reload didn't help/.test(t.S.lateAct) && t.store.lateStart.failed === 1, { act: t.S.lateAct, store: t.store.lateStart });
    check('…and the panel no longer promises that F5 starts it in time', /even after a reload/.test(t.S.lateTxt()) && !/and it starts in time/.test(t.S.lateTxt()), t.S.lateTxt());
    check('…the problem log says so once the outcome is known', notes(t.S).some(n => /^The panel started after Real's page/.test(n) && /a reload didn't help/.test(n)), notes(t.S));
  }
  { // answers from Real's own pages (www) or its pictures: not Real's data — no late start from them
    const t = tab({ app: false });
    const R = t.win.Response;
    for (const u of ['https://www.realapp.com/api/x', 'https://www.realapp.com/y', 'https://media.realapp.com/z.json']) await new R(u).json();
    t.fire(0, 2500);
    check('answers from www.realapp.com and media.realapp.com: not counted, no late start, no reload', t.S.pageNet.answers === 0 && t.S.lateSeen === 0 && t.reloads.length === 0, t.S.pageNet.answers);
  }
  { // the 20 s are the page's own, not counted from the script's (late) start
    const t = tab({ app: true, opened: 30000 });
    t.fire(0, 2500);
    check('a page open 30 s before Tampermonkey started the script: not reloaded', t.reloads.length === 0 && /open a while/.test(t.S.lateAct), t.S.lateAct);
  }
  { // where reloading hasn't helped (twice, never once helping, these 3 days): not reloaded, said in the report
    const t = tab({ app: true, store: { lateStart: { since: Date.now() - 864e5, helped: 0, failed: 2 } } });
    t.fire(0, 2500);
    check('reloading hasn\'t helped in this browser: not reloaded', t.reloads.length === 0 && /hasn't helped/.test(t.S.lateAct), t.S.lateAct);
    check('…the report line says LATE and why there was no reload', /the panel started LATE — after Real's page had loaded \(page [^)]*Real's app already running[^)]*\) · not reloaded: reloading hasn't helped/.test(t.S.pageNetLine()), t.S.pageNetLine().split(' · ').slice(-2).join(' · '));
    const old = tab({ app: true, store: { lateStart: { since: Date.now() - 4 * 864e5, helped: 0, failed: 5 } } });
    old.fire(0, 2500);
    check('…a tally older than 3 days starts over (reloaded again)', old.reloads.length === 1, old.S.lateAct);
  }
  { // typing on the page, or a field with the focus: never reloaded
    const t = tab({ app: false });
    (t.winL.input || []).forEach(fn => fn({ isTrusted: true }));
    const R = t.win.Response;
    await new R('https://web.realapp.com/livefeed/all/feed').json(); await new R('https://web.realapp.com/games/88/sport/nba/feed').json();
    t.fire(0, 2500);
    check('late (answers read, nothing heard asked for) after typing on the page: not reloaded', t.S.lateSeen > 0 && t.reloads.length === 0 && /typing/.test(t.S.lateAct), t.S.lateAct);
    const f = tab({ app: true, focus: { tagName: 'TEXTAREA' } });
    f.fire(0, 2500);
    check('…nor while a field has the focus', f.reloads.length === 0 && /typing/.test(f.S.lateAct), f.S.lateAct);
  }
  { // a tab opened in the background: waits until it comes to the front, then reloads
    const t = tab({ app: true, hidden: true });
    check('a hidden tab: not reloaded while hidden', t.reloads.length === 0 && /waiting for the tab to be in front/.test(t.S.lateAct), t.S.lateAct);
    t.doc.hidden = false; (t.docL.visibilitychange || []).forEach(fn => fn({ isTrusted: true }));
    t.fire(0, 2500);
    check('…reloaded the moment it first comes to the front', t.reloads.length === 1, t.S.lateAct);
  }
  { // answers Real's page reads find the game even when its requests went by unheard; the script's own reads are not Real's page
    const t = tab({ app: false, fetch: async () => { const r = new t.win.Response('https://web.realapp.com/games/5/sport/nba/light'); r.status = 200; r.ok = true; r.headers = { get: () => 'application/json' }; return r; } });
    const R = t.win.Response;
    await new R('https://web.realapp.com/games/88/sport/nba/feed').json();
    check('one answer read: the game it is for is found (no request was heard)', t.S.seenGames.some(g => g.id === 88 && g.sport === 'nba') && t.S.lateSeen === 0, t.S.seenGames);
    await new R('https://web.realapp.com/games/88/sport/nba/feed').text();
    check('…the same game again a moment later is not listed twice', t.S.seenGames.filter(g => g.id === 88).length === 1, t.S.seenGames.length);
    await new R('https://media.realapp.com/x.json').json(); await new R('https://example.com/a').json();
    check('…pictures and other sites are not Real\'s page reading', t.S.pageNet.answers === 2, t.S.pageNet.answers);
    t.S.cur.unseen = { path: '/abc', noSign: true };
    check('two answers and nothing heard asked for: a late start', t.S.lateSeen > 0, t.S.pageNet);
    check('…the panel then says to reload, not to click Real\'s tabs', /Real opened this game from its own cache\. Tampermonkey started the panel after Real's page had already loaded, so the panel can't look the game up on this tab\. Reload the page \(F5\)/.test(t.S.unseenTxt()) && !/Click Real's Feed/.test(t.S.unseenTxt()), t.S.unseenTxt());
    // the script's own read (with a borrowed sign-in): its answer is not counted as Real's page
    await t.S.wrappedFetch('https://web.realapp.com/livefeed/all/feed', { headers: { 'real-request-token': 'x' } }).catch(() => {});
    const before = t.S.pageNet.answers, j = await t.S.realGetRaw('/games/5/sport/nba/light');
    check('the script\'s own reads are never counted as Real\'s page reading', j && before === t.S.pageNet.answers, { before, after: t.S.pageNet.answers });
  }
  { // on time: Real's page heard, no late start, nothing reloaded
    const t = tab({ app: false });
    await t.S.wrappedFetch('https://web.realapp.com/games/9/sport/nhl/feed', { headers: { 'real-request-token': 'x' } }).catch(() => {});
    const R = t.win.Response;
    await new R('https://web.realapp.com/games/9/sport/nhl/feed').json(); await new R('https://web.realapp.com/livefeed/all/feed').json();
    t.fire(0, 2500);
    check('on time (the request was heard): no late start, no reload, the game listed once', t.S.lateSeen === 0 && t.reloads.length === 0 && t.S.seenGames.filter(g => g.id === 9).length === 1, t.S.seenGames);
    check('…the report says the panel started in time', /the panel started in time/.test(t.S.pageNetLine()), t.S.pageNetLine().split(' · ').pop());
    const q = tab({ app: false });
    check('…and with nothing heard yet it says so', /the panel started — nothing heard yet \(page /.test(q.S.pageNetLine()), q.S.pageNetLine().split(' · ').pop());
  }
} finally { Object.defineProperty(globalThis, 'performance', { configurable: true, writable: true, value: realPerf }); }
done();
})();
