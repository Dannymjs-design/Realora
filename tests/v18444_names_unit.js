/* 1.84.44 — the language's own names (Math, String, undefined) are the script's own. Tampermonkey runs a script inside "with (proxy)", where a name the
 * script doesn't declare itself is asked of the proxy at every use. The script is run here in such a sandbox of ours, which counts who asks for what
 * and how often: a player's page opened and pressed, a live game drawn. A name asked too often is named: it goes on the list at the script's top, or,
 * where it is the page's (Date, document), is kept once in the function that asks so often. RP_FILE=<another copy>: 1 to 5 are wrong on 1.84.43. */
const { SRC, world, man, check, done } = require('./_sx179'), { load } = require('./_script'), vm = require('vm'), fs = require('fs'), path = require('path');
const LANG = new Set(vm.runInNewContext('Object.getOwnPropertyNames(globalThis)')); for (const k of ['console', 'globalThis', 'WebAssembly']) LANG.delete(k);
const SWAP = new Set(['Date', 'Promise']); // (left as they are, asked at every use: a page, an extension or a test's clock may put another in their place)
const OUT = ['unsafeWindow', 'window', 'document', 'location', 'navigator', 'GM_getValue', 'GM_setValue', 'GM_listValues', 'GM_deleteValue', 'GM_setClipboard', 'GM_xmlhttpRequest', 'GM_info', 'setInterval', 'setTimeout'];
let n = new Map(); const fresh = () => { const was = n; n = new Map(); return [...was].sort((a, b) => b[1] - a[1]); }, sum = L => L.reduce((a, x) => a + x[1], 0), lang = L => L.filter(([k]) => LANG.has(k) && !SWAP.has(k));
const box = new Proxy({}, { has: (t, k) => typeof k === 'string' && k in globalThis && !OUT.includes(k), get: (t, k) => { if (typeof k !== 'string') return undefined; n.set(k, (n.get(k) || 0) + 1); return k === 'globalThis' ? box : globalThis[k]; } }); // (globalThis is the sandbox itself, as there)
(async () => {
  const w = await world({ box }), first = new Map(fresh()); await w.open(man('nba', 'G'), { stat: 'pts', line: 14.5 }); await w.act('sxWin', { v: 'l5' }); fresh();
  // one press and the page it draws, as his does (no waiting on a read: they are in)
  const press = (a, d) => { fresh(); w.S.sxAct(a, { dataset: d, getAttribute: () => null }); const r = w.look(); return [r, fresh()]; }, P = [['sxWin', { v: 'l10' }], ['sxStat', { v: 'reb' }], ['sxLine', { v: '1' }], ['sxSide', { v: 'u' }]].map(([a, d]) => [a, ...press(a, d)]);
  check('0. (guard) the page is drawn inside the sandbox: a bar a game, the count over the chart', P.every(([, r]) => (r.part('ch').match(/<rect/g) || []).length > 10 && /last \d+/i.test(r.t)), P[2][1].t.slice(0, 90));
  check('1. a window, a stat, the line, a side pressed on a player\'s page: none of the language\'s names is asked of the sandbox', P.every(x => lang(x[2]).length === 0), P.map(x => [x[0], ...lang(x[2]).slice(0, 5)]));
  check('2. all a press asks of it is under 410', P.every(x => sum(x[2]) < 410) /* (1.96.0, moved from 400: four looks more at the clock, for how old the numbers are) */, P.map(x => [x[0], sum(x[2]), ...x[2].slice(0, 3)]));
  // a live game's whole view (tests/v17012m_unit.js's NBA game, in the 3rd)
  const f = fs.readFileSync(path.join(__dirname, 'v17012m_unit.js'), 'utf8'), { game, rec, onScreen } = new Function(`${f.slice(f.indexOf('const NM = {'), f.indexOf('const NAMES ='))};return { game, rec, onScreen };`)();
  const S = load(['cur', 'predHtml'], { settings: { minConf: 60, totalsHigh: true } }, { src: SRC, box }), r = rec(); onScreen(S, r, game()); S.predHtml(r); fresh(); const h = S.predHtml(r), L = fresh();
  check('0b. (guard) the live game is drawn inside it: its score and its tiles', /SAC @ OKC/.test(h) && /class="tile/.test(h) && h.length > 8000, h.length);
  check('3. a live game drawn: none of the language\'s names is asked', lang(L).length === 0, lang(L).slice(0, 8));
  check('4. all it asks is under 500', sum(L) < 500, [sum(L), ...L.slice(0, 6)]);
  check('5. each of the names is asked once, as the script starts', ['Math', 'String', 'Number', 'undefined', 'JSON', 'Map'].every(k => first.get(k) === 1), ['Math', 'String', 'Number', 'undefined', 'JSON', 'Map'].map(k => first.get(k)));
  // a name of the language written into the script later, as a name (never a word of a text or a comment), and not on the list
  const kept = new Set((/^  const \{ (Math, [\s\S]*?) \} = globalThis;/m.exec(SRC) || ['', ''])[1].split(/,\s*/).map(x => x.trim())), code = SRC.replace(/^\s*(?:\/\/|\/?\*).*$/gm, ''), FEW = new Set([...SWAP, 'Function', 'Proxy', 'Reflect', 'Intl', 'eval', 'escape', 'unescape']);
  const miss = [...LANG].filter(k => !kept.has(k) && !FEW.has(k) && new RegExp(`(?:[=(,?:!{;&|+] ?|return |new |typeof )${k}(?:\\.[a-z]\\w*)?\\(`).test(code));
  check('6. every name of the language the script uses is on the list, but for those left as they are', kept.size > 20 && miss.length === 0, miss.length ? miss : [...kept].length);
  check('7. (guard) none that a page or a test may swap is on it', !['Date', 'Promise', 'document', 'location', 'history', 'fetch', 'XMLHttpRequest', 'WebSocket', 'Response', 'setTimeout', 'setInterval', 'performance', 'Function'].some(k => kept.has(k)), [...kept].join(' '));
  done();
})().catch(e => { console.log('WRONG threw', e.stack); process.exit(1); });
