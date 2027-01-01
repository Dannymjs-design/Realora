// Loads the whole userscript in plain Node (no browser, no installs) with stand-in page and Tampermonkey bits, and hands back
// the inner functions a test asks for by name — so a test exercises the script's real wiring, not a copy of one function.
//   const { load, check, done } = require('./_script');
//   const S = load(['calibrate', 'getLearn', 'settings', 'cur'], { settings: { minConf: 60 } });
// Timers never fire and nothing is ever sent anywhere: fetch fails loudly if called, and so does GM_xmlhttpRequest unless the test
// hands in a stand-in Claude (opts.claude) — which answers locally, nothing leaves the machine.
const fs = require('fs'), path = require('path');
const FILE = path.join(__dirname, '..', 'real-predictor.user.js');

const copy = v => (v === undefined ? undefined : JSON.parse(JSON.stringify(v)));
// (1.46) the prompt cache: a request may send its system prompt as one text block with a cache marker, and its user message as text blocks
// (the briefing's steady part marked). The stand-in Claude is handed the plain text of both, as before 1.46 — what it was sent marked is on
// body.__cc (not enumerable: a body compared or stringified is the plain one); the request as sent is o.data.
const ccFlat = b => {
  if (!b || typeof b !== 'object') return b;
  const cc = { system: false, content: false };
  if (Array.isArray(b.system)) { cc.system = b.system.some(x => x && x.cache_control); b.system = b.system.map(x => (x && x.text) || '').join(''); }
  const m = b.messages && b.messages[0];
  if (m && Array.isArray(m.content) && m.content.every(x => x && x.type === 'text')) { cc.content = m.content.some(x => x.cache_control); m.content = m.content.map(x => x.text).join(''); }
  Object.defineProperty(b, '__cc', { value: cc, enumerable: false });
  return b;
};
const always = {}; // (always.noLead = 1 at a file's top: every script it loads has the NBA's lead and its 4th quarter as before 1.84.59 — for a file whose NBA game in play is there for something else; always.noRo = 1: football's and hockey's live counts by the clock, without the score's pull of 1.84.60; always.noCnt = 1: the panel's own counted lines at the spreads they had before 1.84.62)
function load(names, store = {}, opts = {}) { // opts.claude(body) → the JSON object a stand-in Claude answers with (for tests of the two-step ask)
  const src0 = (always.noCnt ? require('./_cnt').noCnt : x => x)((always.noRo ? require('./_ro').noRo : x => x)((opts.noLead || always.noLead ? require('./_lead').noLead : x => x)((opts.noFb ? require('./_fbc').noFb : x => x)((opts.noSoc ? require('./_soc').noSoc : x => x)(opts.src || fs.readFileSync(opts.file || FILE, 'utf8')))))); // (opts.noFb: football's own clock taken out, tests/_fbc.js; opts.noSoc: soccer's own clock taken out — tests/_soc.js —, for a test that is about something else and whose soccer game was made with the older numbers; opts.noLead: the NBA's lead and its 4th quarter as before, tests/_lead.js)
  const AS = (x, on, a, b) => (on ? x : x.replace(a, b)); // (1.87.0: the panel's first page is Stats; a test opens on the game unless it says so. 1.90.0: reading ahead is off in a test that doesn't ask for it — it counts its own reads —, and the made-up seasons are of 22 games: a page of one is of that season alone, as every test before it had it — opts.au: as the owner has it)
  // (1.110.0: a live number standing its ground is off in a test that doesn't ask for it — opts.stand, always.stand, RP_STAND=1 —: most of them check what a number works out to at a moment, and with it on they say what was said before)
  const src = AS(AS(AS(AS(src0, opts.stand || always.stand || process.env.RP_STAND, 'sxSt = new Map(); let sxStNo = ', 'sxSt = new Map(); let sxStNo = 1 || '), opts.onStats, 'onStats: true, saver: true }', 'onStats: false, saver: true }'), opts.preload, 'preload: true, onStats', 'preload: false, onStats'), opts.au, 'const SX_AU = 25 ', 'const SX_AU = 20 ');
  // // (opts.file: another copy of the script — e.g. an older version, to compare a reading's text before and after a change; 1.28 opts.src: its text, e.g. from git show)
  const start = src.indexOf('(function () {'), end = src.lastIndexOf('})();');
  if (start < 0 || end < 0) throw new Error('the script is not shaped the way this loader expects');
  const code = `${opts.box ? 'with (__box) ' : ''}return ${src.slice(start, end)}\n  return { ${(process.env.RP_LENIENT ? names.filter(n => { const q = n.replace(/^~/, ''), k = !/^[\w$]+$/.test(q) || hasName(src)(q) || new RegExp(`(?:^|[\\s,;{(])${q.replace(/\$/g, '\\$')} ?=(?![=>])`).test(src); if (!k) GONE.add(n.replace(/^~/, '')); return k; }) : names).map(n => (n.startsWith('~') ? `get ${n.slice(1)}() { return ${n.slice(1)}; }` : n)).join(', ')} };\n})();`; // ('~name': read live — a let the script changes later)
  const nope = what => () => { throw new Error(`${what} was called in a unit test`); };
  const doc0 = { hidden: false, addEventListener() {}, createElement: () => ({ attachShadow: () => ({ querySelector: () => null, addEventListener() {} }), remove() {} }), documentElement: { contains: () => false, appendChild() {} }, body: null };
  const doc = opts.doc ? Object.assign(opts.doc, Object.fromEntries(Object.entries(doc0).filter(([k]) => !(k in opts.doc)))) : doc0; // opts.doc: e.g. { title } for a game page's title — the same object, so a test can change it later (hidden…)
  const win = { fetch: opts.fetch || nope('fetch'), Event: function () {}, dispatchEvent() {}, addEventListener() {}, removeEventListener() {}, document: doc, ...(opts.win || {}) }; // opts.fetch: a stand-in Real (GETs answered locally); opts.win: extra page objects (e.g. XMLHttpRequest)
  // (1.84.23: a window that can be listened to, as every page's. Without it the script's ten `window.addEventListener` at its top each threw "is not a function", and to word that error Node reads the whole script again, 150 ms a time: a load took 1.3 to 1.8 s, most of a test's time)
  const fn = new Function('__box', 'unsafeWindow', 'window', 'document', 'location', 'navigator', 'GM_getValue', 'GM_setValue', 'GM_listValues', 'GM_deleteValue', 'GM_setClipboard', 'GM_xmlhttpRequest', 'GM_info', 'setInterval', 'setTimeout', code); // (opts.box: the sandbox Tampermonkey runs a script in, "with (proxy)" round the whole of it — tests/v18444_names_unit.js)
  // (1.29) opts.gm(o): a stand-in for any GM_xmlhttpRequest — e.g. the outside scoreboards' GETs; it answers through o.onload / o.onerror
  // itself and returns a handle (undefined: the request goes on to the stand-in Claude, or fails as before)
  const gmBy = gmFn => (opts.gm ? o => { const h = opts.gm(o); return h === undefined ? gmFn(o) : h; } : gmFn);
  // (1.64) GM_getValue('settings'): a test's settings without `saver` — or none stored at all — run with the cost saver off, the behaviour
  // every test before 1.64 was written for; opts.saver: as the user gets it (no `saver`: on)
  const out = fn(opts.box, win, win, doc, opts.location || { pathname: '/' }, // (1.49: opts.location — a page address a test can move)
    { userAgent: 'node', clipboard: {} },
    k => { const v = copy(store[k]); if (k === 'settings' && !opts.saver && (v === undefined || (v && typeof v === 'object' && !('saver' in v)))) return { ...(v || {}), saver: false }; return v; }, (k, v) => { store[k] = copy(v); }, () => Object.keys(store), k => { delete store[k]; }, opts.clipboard || (() => {}), // (values are copied both ways, as Tampermonkey stores them; 1.28: opts.clipboard(text) — GM_setClipboard)
    gmBy(opts.claude ? o => { const body = ccFlat(JSON.parse(o.data)); let aborted = false; Promise.resolve().then(() => { if (aborted) return; const ans = opts.claude(body, o); // { __networkError } / { __status } stand for a failed call (1.25: the request itself is the second argument, for Edge's)
      if (ans && ans.__hold) return; // (1.28) { __hold: true }: a call that never answers — until it is aborted (the handle below)
      if (ans && ans.__networkError) return o.onerror({ status: 0, error: ans.__networkError });
      if (ans && ans.__status) return o.onload({ status: ans.__status, responseHeaders: ans.__headers || '', responseText: JSON.stringify({ error: { message: ans.__message || 'error' } }) }); // (1.28: __headers — e.g. a 429's retry-after)
      if (ans && ans.__sse != null) { if (ans.__progress && o.onprogress) o.onprogress({ status: 200, responseText: String(ans.__sse).slice(0, ans.__progress) }); return o.onload({ status: 200, responseText: String(ans.__sse) }); } // (1.28) a streamed answer: its SSE text (__progress: a part of it handed to onprogress first)
      if (ans && ans.__raw) return o.onload({ status: 200, responseText: JSON.stringify(ans.__raw) }); // (1.28) a whole message as the API sends it (a refusal, a cut-off answer)
      if (ans && ans.__finalUrl) return o.onload({ status: 200, finalUrl: ans.__finalUrl, responseText: '{}' }); // (1.25: an answer from another address)
      o.onload({ status: 200, responseText: JSON.stringify({ stop_reason: 'end_turn', usage: { input_tokens: 1, output_tokens: 1 }, content: [{ type: 'text', text: JSON.stringify(ans) }] }) }); });
      return { abort() { if (aborted) return; aborted = true; if (o.onabort) o.onabort(); } }; } : nope('GM_xmlhttpRequest')), // (1.28: Tampermonkey's handle — abort() calls onabort, and an answer not given yet never comes)
    { script: { version: 'test' } }, opts.setInterval || (() => 0), opts.setTimeout || (() => 0)); // (1.28: opts.setInterval — a test's own interval timer) // timers never fire, unless the test hands in its own setTimeout
  out.store = store;
  return out;
}

/** (1.84.23) hasName(src)(name): whether that copy of the script declares it. The whole text read once a copy, not once a name (25 ms a name, sixty names a world). */
const NAMED = new Map();
const hasName = src => { let S = NAMED.get(src); if (!S) { S = new Set(); for (const m of src.matchAll(/(?:const|let|var|function\*?)\s+([\w$]+)|[,;] ([\w$]+) = /g)) S.add(m[1] || m[2]); NAMED.set(src, S); } return n => S.has(n); };

const GONE = new Set(); if (process.env.RP_LENIENT) process.on('exit', () => { if (GONE.size) console.log(`GONE ${[...GONE].join(' ')}`); }); // (RP_LENIENT=1: a name the script no longer has is left out and listed)
let checks = 0, wrong = 0, finished = false;
/* (1.28 final) A test that stops partway — an awaited step that never settles (a stand-in timer that never fires) lets Node exit 0 with the
 * rest of its checks never run, and run_all.js would call it passed. Checks made but done() never reached is a failure. */
process.on('exit', () => { if (checks && !finished) { console.log(`WRONG the test stopped after ${checks} checks without reaching its end (done() never ran — something awaited never settled)`); process.exitCode = 1; } });
/** One line per check: "ok" or "WRONG", what it is, and what came out. */
function check(what, ok, got) {
  checks++; if (!ok) wrong++; if (!ok && process.env.RP_LENIENT) console.log(`@@ ${new Error().stack.split('\n').slice(2).map(l => (/([\w.-]+\.js):(\d+):(\d+)\)?$/.exec(l) || []).slice(1).join(':')).filter(Boolean).join(' ')}`);
  console.log(`${ok ? 'ok   ' : 'WRONG'} ${what}${got !== undefined ? ` → ${typeof got === 'string' ? got : JSON.stringify(got)}` : ''}`);
}
/** Prints the tally and makes the process fail when anything was wrong. */
function done() { finished = true; console.log(`${checks} checks, ${wrong} wrong`); if (wrong) process.exitCode = 1; const t = setTimeout(() => process.exit(), 3000); if (t.unref) t.unref(); /* (1.84.10: a test that hands the script its own timers was kept alive for five minutes by the script's longest one: 310 s for v17010d_unit, 2 s of them its own) */ }

module.exports = { always, ccFlat, load, check, done, hasName };
