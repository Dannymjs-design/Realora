// 1.98.0 — the panel's own row: Stats · Saved, ⚙ and the fold (the owner, Jan 1 2027: "Remove the main Realora game view (click a game and the AI reads it) and make the whole panel Stats"; "Nothing needs a press to load").
// The panel is mounted in a small page (tests/_dom.js) and used by its own taps, as he does. Made-up saved lines. Run: node tests/v311_nav_unit.js
'use strict';
process.env.TZ = 'UTC';
const fs = require('fs'), path = require('path'), { load: load0, check, done } = require('./_script'), D = require('./_dom');
const SRC = fs.readFileSync(process.env.RP_FILE || path.join(__dirname, '..', 'real-predictor.user.js'), 'utf8'), J = JSON.stringify, now = Date.now(), later = (f, ms) => { const t = setTimeout(f, ms); t.unref(); return t; };
const T = (what, f) => { let r; try { r = f(); } catch (e) { r = [false, `threw: ${String((e && e.stack) || e).split('\n').slice(0, 3).join(' | ').slice(0, 400)}`]; } check(what, !!r[0], r[1] === undefined ? undefined : J(r[1]).slice(0, 500)); };
const line = (i, o = {}) => ({ k: 'p', sp: 'nba', id: String(900 + i), n: `Man Number${i}`, key: 'RIV', tid: '1', pos: 'G', at: now - i * 1000, fs: now - i * 1000, sd: 'o', ln: 20.5, kd: 'n', gm: { id: '77', t: now + 3600e3, a: 'RIV', h: 'LKP', K: ['RIV', 'LKP'] }, q: { stat: 'pts', line: 20.5, part: 'full', cw: 'full', side: 'o' }, ...o });
Object.getPrototypeOf(D.createElement('i')).getBoundingClientRect ||= () => ({ top: 0, bottom: 0, left: 0, right: 0, width: 0, height: 0 });
function world(o = {}) {
  const L = {}; let R; const doc = { hidden: false, title: '', addEventListener() {}, querySelector: () => null, getElementById: () => null, createElement: t => { const e = D.createElement(t); Object.defineProperty(e, 'id', { value: '', writable: true }); e.attachShadow = () => { R = D.el(''); R.addEventListener = (k, f) => { (L[k] ||= []).push(f); }; R.activeElement = null; return R; }; return e; } };
  doc.documentElement = D.createElement('html'); doc.body = D.createElement('body'); globalThis.document = doc;
  const store = { settings: { open: true, apiKey: o.nokey ? '' : 'sk-ant-standin-000', minConf: 60, dailyBudget: 30, ...(o.settings || {}) }, ...(o.saved ? { sxSaved: o.saved } : {}), ...(o.store || {}) };
  const S = load0(['mount', '~ui', 'render', 'view', 'cur', 'settings', 'onClick', 'diag', 'CSS', 'nvPlace', 'setPhone(v) { phoneIs = v; }'], store, { file: process.env.RP_FILE, doc, setTimeout: later });
  if (o.phone) S.setPhone(true); S.mount(); S.view.open = true; S.render();
  const q = s => R.querySelector(s), qa = s => R.querySelectorAll(s), txt = e => (e ? e.textContent.replace(/\s+/g, ' ').trim() : null), tap = s => { const e = typeof s === 'string' ? q(s) : s; if (!e) throw new Error(`nothing to tap: ${s}`); S.onClick({ target: e, clientX: 0, preventDefault() {}, stopPropagation() {} }); };
  return { S, q, qa, txt, tap, cur: () => qa('.nvw').filter(e => e.getAttribute('aria-current') === 'page').map(e => e.dataset.nv).join(), on: () => qa('.nvw').filter(e => e.classList.contains('on')).map(e => e.dataset.nv).join(), bad: () => Object.values(S.diag.items).filter(x => /crash|could not/i.test(x.kind)).map(x => `${x.kind}: ${x.detail}`) };
}
{ const w = world({ saved: [line(1), line(2)] }), W = () => w.qa('.nvw').map(e => w.txt(e.querySelector('b'))).join('|'), nodes = w.qa('.nvw'), P = [], at = n => P.push([n, w.cur(), w.on(), W()]);
  at('opened'); w.tap('[data-nv="saved"]'); at('saved'); w.tap('[data-nv="stats"]'); at('stats'); w.tap('[data-act="nvSet"]'); at('settings'); w.tap('[data-nv="saved"]'); at('saved again');
  T('1a two words on every page, Stats and Saved: no Game, no Lists', () => [P.every(p => p[3] === 'Stats|Saved'), P]);
  T('1b the page in view is the word lit, said to a reader too; ⚙ is neither', () => [J(P.map(p => p[1])) === J(['stats', 'saved', 'stats', '', 'saved']) && P.every(p => p[1] === p[2]), P.map(p => [p[1], p[2]])]);
  T('1c how many lines he keeps stands beside the word', () => [/2/.test(w.txt(w.q('[data-nv="saved"]'))), w.txt(w.q('[data-nv="saved"]'))]);
  T('1d the row is made once: through five pages the very same buttons, so a finger never lands on one that was just replaced', () => [nodes.length === 2 && w.qa('.nvw').every((e, i) => e === nodes[i]), nodes.length]);
  w.tap('[data-act="nvSet"]'); const open = w.S.view.settings; w.tap('[data-act="nvSet"]'); T('1e ⚙ opens the settings, and a second tap puts the page back', () => [open === true && !w.S.view.settings && w.cur() === 'saved', [open, w.S.view.settings, w.cur()]]);
  w.tap('[data-act="nvFold"]'); T('1f the fold folds the panel, whatever page stands', () => [w.S.view.open === false, w.S.view.open]);
  T('1g nothing broke on the way', () => [!w.bad().length, w.bad()]); }
{ const w = world(); w.tap('[data-nv="saved"]'); T('2 nothing kept: no number beside the word, and its page says how to keep one', () => [!/\d/.test(w.txt(w.q('[data-nv="saved"]'))) && /Nothing saved/.test(w.txt(w.q('.body'))), w.txt(w.q('.body')).slice(0, 200)]); }
{ const w = world({ nokey: true }); T('3 with no Claude key the panel opens on Stats all the same', () => [w.S.nvPlace() === 'stats' && w.cur() === 'stats' && !w.S.view.settings, [w.S.nvPlace(), w.cur()]]); }
T('4 nothing of the game view is left to press: no Game, Lists, slip, picker, reading or refresh', () => { const acts = new Set([...SRC.matchAll(/data-act="(\w+)"/g)].map(m => m[1])), bad = ['pick', 'multiOpen', 'multiHome', 'slip', 'refresh', 'resumeRead', 'cat', 'same', 'mbTog', 'watch', 'sgpAdd', 'rsReopen'].filter(a => acts.has(a)); return [!bad.length, bad]; });
done();
