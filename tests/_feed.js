// tests/_feed.js (1.95.0): a stand-in Edge for the feed of BALLDONTLIE (POST /api/realora/feed, the contract of tests/_feed.json, version 1). Made-up answers only; nothing leaves the process.
//   const { feed, tab } = require('./_feed');
//   const F = feed({ '/nba/v1/stats?player_ids[]=9&seasons[]=2026&period=1&per_page=100': { data: [...] }, 're:^/v1/games\\?': p => ({ data: [...] }) });
//   const S = tab(['bdAsk', 'bdGame', …], F, { settings, store, load });        // the whole script with an Edge key, its own feed timers alone running, by hand:
//   S.bdAsk(path, { ttl: 60 }); await S.go(2000);                               // two seconds later: the question went, the answer came
// An address with no answer here is `none`. What can be made to go wrong: F.wait(re, seconds, times), F.plan(re), F.none(re), F.down(re, seconds), F.mode('off' | 'key' | 'route' | 'rate' | 'down' | 'silent' | 'schema' | null: well again), F.late(ms).
// What it saw: F.got (every question: { at, want }), F.asked (every address, in order), F.n(path or re) how often one was asked, F.bad (questions that broke the contract).
'use strict';
const fs = require('fs'), path = require('path'), { load, hasName } = require('./_script');
const FILE = process.env.RP_FILE || path.join(__dirname, '..', 'real-predictor.user.js'), KEY = 'rk_' + 'aB3_dE5-gH7'.repeat(4).slice(0, 43), URL0 = 'https://edgehq.up.railway.app', PATH = '/api/realora/feed';
const settle = async () => { for (let i = 0; i < 10; i++) await new Promise(r => setImmediate(r)); };
/** The contract's own rules for a question (Edge's server/realoraFeed.ts), written here from it. */
const NOT = /odds|props?\b|player_props|dfs|futures|contracts|vendors|win_probabilities|fantasy/i, only = (o, k) => !!o && typeof o === 'object' && !Array.isArray(o) && Object.keys(o).sort().join() === k;
function shape(raw, b) { if (raw.length > 65536) return [413, { error: 'size' }]; if (!b) return [400, { error: 'json' }]; if (b.v !== 1) return [400, { error: 'version', v: [1] }]; if (!only(b, 'script,v,want') || !/^[0-9A-Za-z.+-]{1,16}$/.test(b.script) || !Array.isArray(b.want) || !b.want.length || b.want.length > 12 || !b.want.every(w => only(w, 'p,ttl') && Number.isSafeInteger(w.ttl) && w.ttl > 0 && w.ttl <= 31536000 && typeof w.p === 'string')) return [400, { error: 'schema' }]; const i = b.want.findIndex(w => w.p.length > 1800 || !/^\/[a-z0-9/_]+(\?[^#\s]*)?$/.test(w.p) || NOT.test(w.p)); return i >= 0 ? [400, { error: 'path', i }] : null; }
const lgOf = p => { const m = /^\/([a-z0-9]+)\//.exec(p); return !m || m[1] === 'v1' ? 'nba' : m[1]; };
function feed(answers = {}, o = {}) {
  const F = { answers: { ...answers }, got: [], asked: [], bad: [], rules: [], how: null, ms: 0, skew: 0, lim: o.lim || 5, now: () => Date.now(), kept: new Map() }, hit = (k, p) => (k instanceof RegExp ? k.test(p) : k.startsWith('re:') ? new RegExp(k.slice(3)).test(p) : k === p);
  const rule = (st, re, x = {}) => { F.rules.unshift({ st, re, ...x }); return F; };
  F.set = (p, b) => { F.answers[p] = b; F.kept.delete(p); return F; }; F.wait = (re, sec = 10, times = 1) => rule('wait', re, { in: sec, times }); F.plan = re => rule('plan', re); F.none = re => rule('none', re); F.down = (re, sec = 60, times = Infinity) => rule('down', re, { in: sec, times }); F.well = () => { F.rules.length = 0; F.how = null; return F; }; F.mode = m => { F.how = m; return F; }; F.late = ms => { F.ms = ms; return F; };
  F.n = p => F.asked.filter(x => hit(p, x)).length;
  /** One address's answer as Edge gives it. */
  F.one = w => {
    const p = w.p, t = F.now() + F.skew, r = F.rules.find(x => hit(x.re, p) && !(x.times <= 0)); if (r) { if (r.times != null) r.times--; if (r.st === 'wait') { const k = F.kept.get(p); return { p, st: 'wait', in: r.in, ...(k ? { at: k.at, body: k.body } : {}) }; } return r.st === 'down' ? { p, st: 'down', in: r.in } : { p, st: r.st }; }
    const k = F.kept.get(p); if (k && t - k.at <= w.ttl * 1000) return { p, st: 'ok', at: k.at, body: k.body }; const key = p in F.answers ? p : Object.keys(F.answers).find(x => x.startsWith('re:') && hit(x, p)), a = key == null ? undefined : F.answers[key], b = typeof a === 'function' ? a(p, w) : a; if (b === undefined || b === null) return { p, st: 'none' }; const body = JSON.parse(JSON.stringify(b)); F.kept.set(p, { at: t, body }); return { p, st: 'ok', at: t, body };
  };
  F.gm = q => {
    if (!String(q.url).endsWith(PATH)) return undefined; let b = null; try { b = JSON.parse(q.data); } catch { b = null; } const bad = shape(String(q.data || ''), b), head = q.method === 'POST' && q.anonymous === true && q.redirect === 'error' && q.headers && q.headers['x-realora-key'] === KEY && Object.keys(q.headers).sort().join() === 'content-type,x-realora-key'; if (bad || !head) F.bad.push(bad ? bad[1] : 'the request itself');
    F.got.push({ at: Date.now(), want: (b && b.want) || [], raw: q.data }); for (const w of (b && b.want) || []) F.asked.push(w.p); const say = () => { const m = F.how, H = { responseHeaders: `date: ${new Date(F.now() + F.skew).toUTCString()}\r\n` }, out = (s, x) => q.onload({ status: s, responseText: typeof x === 'string' ? x : JSON.stringify(x), finalUrl: q.url, ...H }); if (m === 'silent') return undefined; if (m === 'down') return q.onerror({ status: 0 }); if (m === 'timeout') return q.ontimeout({ status: 0 });
      if (m === 'key') return out(401, { error: 'key' }); if (m === 'route') return out(404, '<!doctype html>'); if (m === 'off') return out(503, { error: 'off' }); if (m === 'rate') return out(429, { error: 'rate' }); if (m === 'schema') return out(400, { error: 'schema' }); if (typeof m === 'number') return out(m, {}); if (bad) return out(bad[0], bad[1]); const lg = {}; for (const w of b.want) lg[lgOf(w.p)] = { lim: F.lim, left: 3, in: 12 }; return out(200, { v: 1, got: b.want.map(F.one), lg }); };
    if (F.ms > 0 && F.timer) F.timer(say, F.ms); else Promise.resolve().then(say); return { abort() {} };
  };
  return F;
}
/** The script with that Edge behind it. names: the inner functions wanted; o: { settings, store, src, load (more of _script's options), key: false (no Edge key), t0 }. Its clock is the test's: Date.now is held, S.go(ms) lets time pass and runs what was due of this feed's timers (and of any timer whose source matches o.timers). */
function tab(names, F, o = {}) {
  const src = o.src || fs.readFileSync(FILE, 'utf8'), has = hasName(src), q = []; if (o.t0 || !tab.held) { tab.now = o.t0 || tab.now || Date.now(); if (!tab.held) { tab.held = true; Date.now = () => tab.now; } }
  const mine = s => /\bbdPump\(|\bbdCntPut\(|\bx\.ok\(null\)/.test(s) || (o.timers && o.timers.test(s)); F.timer = (fn, ms) => { q.push({ at: tab.now + ms, fn, k: ++tab.id }); };
  const S = load([...new Set([...names, 'view', 'settings', 'cur', 'gv', 'gs', 'BDL', 'bdOn', 'bdAsk', 'bdSt', 'bdPump'])].filter(n => has(n.replace(/^~/, ''))), { settings: { ...(o.settings || {}) }, ...(o.key === false ? {} : { edge: { key: KEY } }), ...(o.store || {}) }, { src, doc: { hidden: false }, fetch: () => { throw new Error('a read of Real'); }, setTimeout: (fn, d) => { const k = ++tab.id; if (mine(String(fn))) q.push({ at: tab.now + (+d || 0), fn, k }); return k; }, ...(o.load || {}), gm: x => { const h = F.gm(x); return h !== undefined ? h : o.load && o.load.gm ? o.load.gm(x) : {}; } });
  S.go = async ms => { const end = tab.now + ms; await settle(); for (;;) { q.sort((a, b) => a.at - b.at || a.k - b.k); if (!q.length || q[0].at > end) break; const x = q.shift(); tab.now = Math.max(tab.now, x.at); x.fn(); await settle(); } tab.now = end; await settle(); }; S.view.open = true; S.q = q; return S;
}
tab.id = 0; tab.held = false; tab.now = 0;
module.exports = { feed, tab, settle, KEY, URL0, PATH };
