// Loads the whole userscript in plain Node (no browser, no installs) with stand-in page and Tampermonkey bits, and hands back
// the inner functions a test asks for by name — so a test exercises the script's real wiring, not a copy of one function.
//   const { load, check, done } = require('./_script');
//   const S = load(['calibrate', 'getLearn', 'settings', 'cur'], { settings: { minConf: 60 } });
// Timers never fire and nothing is ever sent anywhere: fetch fails loudly if called, and so does GM_xmlhttpRequest unless the test
// hands in a stand-in Claude (opts.claude) — which answers locally, nothing leaves the machine.
const fs = require('fs'), path = require('path');
const FILE = path.join(__dirname, '..', 'real-predictor.user.js');

function load(names, store = {}, opts = {}) { // opts.claude(body) → the JSON object a stand-in Claude answers with (for tests of the two-step ask)
  const src = fs.readFileSync(FILE, 'utf8');
  const start = src.indexOf('(function () {'), end = src.lastIndexOf('})();');
  if (start < 0 || end < 0) throw new Error('the script is not shaped the way this loader expects');
  const code = `return ${src.slice(start, end)}\n  return { ${names.join(', ')} };\n})();`;
  const nope = what => () => { throw new Error(`${what} was called in a unit test`); };
  const doc = { hidden: false, addEventListener() {}, createElement: () => ({ attachShadow: () => ({ querySelector: () => null, addEventListener() {} }), remove() {} }), documentElement: { contains: () => false, appendChild() {} }, body: null };
  const win = { fetch: nope('fetch'), Event: function () {}, dispatchEvent() {}, document: doc };
  const fn = new Function('unsafeWindow', 'window', 'document', 'location', 'navigator', 'GM_getValue', 'GM_setValue', 'GM_listValues', 'GM_deleteValue', 'GM_setClipboard', 'GM_xmlhttpRequest', 'GM_info', 'setInterval', 'setTimeout', code);
  const out = fn(win, win, doc, { pathname: '/' }, { userAgent: 'node', clipboard: {} },
    k => store[k], (k, v) => { store[k] = v; }, () => Object.keys(store), k => { delete store[k]; }, () => {},
    opts.claude ? o => { const body = JSON.parse(o.data); Promise.resolve().then(() => o.onload({ status: 200, responseText: JSON.stringify({ stop_reason: 'end_turn', usage: { input_tokens: 1, output_tokens: 1 }, content: [{ type: 'text', text: JSON.stringify(opts.claude(body)) }] }) })); } : nope('GM_xmlhttpRequest'),
    { script: { version: 'test' } }, () => 0, () => 0);
  out.store = store;
  return out;
}

let checks = 0, wrong = 0;
/** One line per check: "ok" or "WRONG", what it is, and what came out. */
function check(what, ok, got) {
  checks++; if (!ok) wrong++;
  console.log(`${ok ? 'ok   ' : 'WRONG'} ${what}${got !== undefined ? ` → ${typeof got === 'string' ? got : JSON.stringify(got)}` : ''}`);
}
/** Prints the tally and makes the process fail when anything was wrong. */
function done() { console.log(`${checks} checks, ${wrong} wrong`); if (wrong) process.exitCode = 1; }

module.exports = { load, check, done };
