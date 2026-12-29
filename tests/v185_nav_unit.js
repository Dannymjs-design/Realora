// 1.83.8 — Game · Stats · Lists. The owner, Dec 24 2026: "I think we should have naming instead of emojis to get to stat explorer and multi game".
// The panel is mounted in a small page (tests/_dom.js) and used by its own taps, as he does:
//  1 one row, made once: the same three words on every page, the one in view marked · 2 a word lands on its place's first page, Game where it was left; ‹ stays inside a place · 3 the list a game was opened
//  from, or the one being read · 4 what stands before Game and Lists · 5 the games under Game · 6 the readings under ≡ · 7 folding · 8 no key, no game · 9 sizes, words, no 🎯 or 🔍 left. Made-up games.
// RP_FILE=<another copy>: 1.83.0's has none of it.
'use strict';
process.env.TZ = 'UTC';
const fs = require('fs'), path = require('path'), { load: load0, check, done } = require('./_script'), D = require('./_dom');
const FILE = process.env.RP_FILE || path.join(__dirname, '..', 'real-predictor.user.js'), SRC = fs.readFileSync(FILE, 'utf8'), J = JSON.stringify, H1 = 3600e3;
const later = (f, ms) => { const t = setTimeout(f, ms); t.unref(); return t; }, has = n => new RegExp(`(?:(?:function\\*?|const|let|var)\\s+${n}\\b|,\\s*${n}\\s*=)`).test(SRC);
const T = (what, f) => { let r; try { r = f(); } catch (e) { r = [false, `threw: ${String((e && e.stack) || e).split('\n').slice(0, 3).join(' | ').slice(0, 400)}`]; } check(what, !!r[0], r[1] === undefined ? undefined : typeof r[1] === 'string' ? r[1].slice(0, 600) : J(r[1]).slice(0, 600)); };
const now = Date.now(), TM = { a: { id: 30, sport: 'nba', key: 'SAC', name: 'Kings' }, h: { id: 18, sport: 'nba', key: 'OKC', name: 'Thunder' } };
const game = (x = {}) => ({ id: 5, sport: 'nba', season: 2027, seasonType: 'regularseason', status: 'inprogress', isClosed: false, dateTime: new Date(now - 80 * 60e3).toISOString(), homeTeamId: 18, awayTeamId: 30, period: 3, periodName: '3', timeRemainingMinutes: 6, timeRemainingSeconds: 12, awayTeamScore: 70, homeTeamScore: 72, awayTeam: TM.a, homeTeam: TM.h, ...x });
const PRE = { status: 'scheduled', period: 0, periodName: '', awayTeamScore: null, homeTeamScore: null, dateTime: new Date(now + 5 * H1).toISOString() };
const rec = (x = {}) => ({ at: now - 3 * H1, ver: 'test', kind: 'pre', sport: 'nba', label: 'SAC @ OKC', names: { a: ['SAC', 'Kings', 'Sacramento Kings'], h: ['OKC', 'Thunder', 'Oklahoma City Thunder'] }, frac: 1, fracRaw: 1, bar: 60, live: null, start: new Date(now - 80 * 60e3).toISOString(),
  pred: { summary: 'OKC by a little.', winner: { team: 'OKC', win_probability: 64 }, projected_points: { away: 110, home: 114 }, team_picks: [{ market: 'Total Points', pick: 'Under 236.5', team: 'game', counts: 'score', confidence: 88, reason: 'r', against: 'a', risk: 'x' }], player_props: [{ player: 'Jonas Lowell', team: 'OKC', market: 'Points', line: 22.5, pick: 'over', projection: 27, confidence: 78, reason: 'r', against: 'a', risk: 'x', hit_rate: '', headshot: '' }], player_projections: [], period_points: [], team_stats: [], market_reads: [], poll_picks: [] }, ...x });
const ix = (id, st, x = {}) => [`nba:${id}`, { l: `T${id} @ U${id}`, a: `T${id}`, h: `U${id}`, sp: 'nba', st, at: now - H1, w: `U${id}`, wp: 61, sl: { pre: 1 }, ...x }];
const LIST = (id, ids, x = {}) => ({ id, made: now - H1, games: ids.map(n => ({ key: `nba:${n}`, sport: 'nba', id: n, label: `T${n} @ U${n}`, start: now + 2 * H1 })), ...x });
const NAMES = ['mount', '~ui', '~root', 'render', 'renderNow', 'view', 'cur', 'settings', 'onClick', 'diag', 'CSS', 'BGQ', 'TAB_ID', 'multiGo', 'nvRowHtml', 'nvPlace', 'nvMark', 'nvFit', 'MULTI_HOME', 'multiPut', 'multiChipOf', 'glDraw', 'setPhone(v) { phoneIs = v; }', 'setRender(f) { render = f; }'].filter(n => /\(/.test(n) || /^~/.test(n) || has(n));
Object.getPrototypeOf(D.createElement('i')).getBoundingClientRect ||= () => ({ top: 0, bottom: 0, left: 0, right: 0, width: 0, height: 0 }); // (the main screen asks where its page stands; without it, it gives way to the search's first page)
function world(o = {}) {
  const L = {}; let R; const doc = { hidden: false, title: '', addEventListener() {}, querySelector: () => null, getElementById: () => null, createElement: t => { const e = D.createElement(t); Object.defineProperty(e, 'id', { value: '', writable: true }); e.attachShadow = () => { R = D.el(''); R.addEventListener = (k, f) => { (L[k] ||= []).push(f); }; R.activeElement = null; return R; }; return e; } };
  doc.documentElement = D.createElement('html'); doc.body = D.createElement('body'); globalThis.document = doc;
  const g = o.g === null ? null : o.g || game(), r = o.r === null ? null : o.r || rec(), key = g && `${g.sport}:${g.id}`;
  const store = { settings: { open: true, apiKey: o.nokey ? '' : 'sk-ant-standin-000', minConf: 60, dailyBudget: 30, auto: false, ...(o.settings || {}) }, exSeen: { agree: now, mxintro: now - H1 }, gamesIdx: { v: 1, seeded: 9, g: Object.fromEntries([ix(5, now - 80 * 60e3, { l: 'SAC @ OKC', a: 'SAC', h: 'OKC' }), ...(o.ix || [])]) }, ...(o.store || {}) }; if (r && key) store[`pred:${key}`] = r;
  const S = load0(NAMES, store, { file: FILE, doc, setTimeout: later });
  if (g) Object.assign(S.cur, { sport: g.sport, key, gameId: g.id, watch: { sport: g.sport, id: g.id }, game: g, data: r, preds: { pre: r, live: o.live2 || null, half: null, live2: null }, liveBox: [], livePeriods: [], liveTeamBox: [], liveInjuries: [], boxAt: now, phase: o.phase || (r ? 'done' : 'ready') }); else Object.assign(S.cur, { phase: 'idle', key: null, game: null, data: null });
  for (const l of o.lists || []) S.multiPut(l); S.mount(); S.view.open = true; S.render(); let draws = 0; const r0 = S.render; if (o.count) S.setRender(() => { draws++; r0(); });
  const q = s => R.querySelector(s), qa = s => R.querySelectorAll(s), txt = e => (e ? e.textContent.replace(/\s+/g, ' ').trim() : null), tap = s => { const e = typeof s === 'string' ? q(s) : s; if (!e) throw new Error(`nothing to tap: ${s}`); S.onClick({ target: e, clientX: 0, preventDefault() {}, stopPropagation() {} }); };
  const seen = e => (!e ? '' : e.nodeType === 3 ? e.data : (e.classList && (e.classList.contains('lkoff') || e.classList.contains('lkx'))) || (e.style && e.style.display === 'none') ? '' : e.childNodes.map(seen).join(' '));
  return { S, R, L, q, qa, txt, tap, head: () => seen(q('.head')).replace(/\s+/g, ' ').trim(), body: () => seen(q('.body')).replace(/\s+/g, ' ').trim(), on: () => qa('.nvw').filter(e => e.classList.contains('on')).map(txt).join(), cur: () => qa('.nvw').filter(e => e.getAttribute('aria-current') === 'page').map(e => e.dataset.nv).join(), draws: () => draws, bad: () => Object.values(S.diag.items).filter(x => /crash|could not/.test(x.kind)).map(x => `${x.kind}: ${x.detail}`) };
}
const W3 = (x = {}) => world({ ix: [ix(6, now + 2 * H1), ix(7, now + 2 * H1), ix(8, now + 3 * H1)], lists: [LIST('L1', [6, 7]), LIST('L2', [8])], ...x });

/* ---- 1, 2: the row, the places */
{
  const w = W3(), nodes = w.qa('.nvw'), P = []; const at = n => P.push([n, w.on(), w.cur(), w.qa('.nvw').map(e => w.txt(e.querySelector('b'))).join('|'), w.head().slice(0, 90)]);
  at('game'); w.tap('[data-nv="stats"]'); at('stats'); w.tap('[data-nv="lists"]'); at('lists'); w.tap('[data-act="multiOpen"][data-id="L1"]'); at('list'); w.tap('.head [data-act="multiHome"]'); at('home'); w.tap('.head [data-act="pick"]'); at('picker'); w.tap('.head [data-act="pickClose"]'); at('home2'); w.tap('[data-nv="stats"]'); w.tap('.head [data-act="settings"]'); at('settings'); w.tap('[data-nv="game"]'); at('game2');
  const g = n => P.find(p => p[0] === n);
  T('1a the same three words on every page, in one order: Game, Stats, Lists', () => [P.every(p => p[3] === 'Game|Stats|Lists'), P.map(p => p[3])]);
  T('1b the page in view is the word lit, said to a reader too (aria-current) — ⚙ is none of them', () => [J(P.map(p => p[2])) === J(['game', 'stats', 'lists', 'lists', 'lists', 'lists', 'lists', '', 'game']) && P.every(p => (p[1] || '') === ({ game: 'Game', stats: 'Stats', lists: 'Lists' }[p[2]] || '')), P.map(p => [p[0], p[1], p[2]])]);
  T('1c the row is made once: through nine pages the very same buttons, so a finger never lands on one that was just replaced', () => [nodes.length === 3 && w.qa('.nvw').every((e, i) => e === nodes[i]) && nodes[0].closest('.nvrow') === w.q('.card').children[0], '']);
  T('1d nothing broke on the way', () => [!w.bad().length, w.bad()]);
  T('2a the second row is the page\'s own: the score, the day, "Your lists" with ＋ New and no ‹, a list\'s name with ‹ and ⋯, the picker with ‹, Settings', () => [/70.*72/.test(g('game')[4]) && !/70/.test(g('stats')[4]) && /^Your lists 2 lists ＋ New$/.test(g('lists')[4]) && /^\S.* 2 games .*⋯$/.test(g('list')[4]) && /^Pick games to read/.test(g('picker')[4]) && /^Settings spent today/.test(g('settings')[4]), P.map(p => [p[0], p[4]])]);
  T('2b ‹ stays inside a place: a list → Your lists, a new list → Your lists', () => [g('home')[4] === g('lists')[4] && g('home2')[4] === g('lists')[4], [g('home')[4], g('home2')[4]]]);
  T('2c a word pressed with ⚙ open shuts ⚙ and goes where it says', () => [w.S.view.settings === false && w.S.nvPlace() === 'game', w.S.view.settings]);
}
{
  const w = W3(), b = w.q('.body'); b.scrollTop = 420; w.tap('[data-nv="stats"]'); const s = b.scrollTop; b.scrollTop = 300; w.tap('[data-nv="lists"]'); const l = b.scrollTop; w.tap('[data-act="multiOpen"][data-id="L1"]'); b.scrollTop = 250; w.tap('[data-nv="lists"]'); const l2 = [b.scrollTop, w.S.view.multi]; b.scrollTop = 90; w.tap('[data-nv="lists"]'); const l3 = b.scrollTop; w.tap('[data-nv="game"]');
  T('2d Game comes back where it was left; another place starts at its top', () => [s === 0 && l === 0 && b.scrollTop === 420, [s, l, b.scrollTop]]);
  T('2e the word of the place he is in: its first page, and there its top', () => [J(l2) === J([0, w.S.MULTI_HOME]) && l3 === 0, [l2, l3]]);
  b.scrollTop = 420; w.S.render(); T('2f a redraw of the same page never moves it', () => [b.scrollTop === 420, b.scrollTop]);
}
{
  const w = W3(); w.tap('[data-nv="stats"]'); const d = w.q('.head > [data-hmp="dy"]'), h0 = d && d.innerHTML; w.S.render();
  T('2g2 (1.84.10) on a computer\'s narrow panel the days\' row fits: Saved is its count and its mark (its name on it for who hears or hovers), so the third day isn\'t cut off; on a phone under 384 px wide too; on a wider one and in the wide panel the word stands', () => { const h = w.q('.head [data-act="hmSv"]'), css = w.S.CSS || S.CSS; return [!!h && /^<span>Saved<\/span>/.test(h.innerHTML) && /^Saved/.test(h.getAttribute('aria-label')) && /\.wrap:not\(\.ph,\.hmw\) \.kpt>span\{display:none\}/.test(css) && /@media \(max-width:383px\)\{[^@]*\.wrap\.ph \.kpt>span\{display:none\}\}/.test(css), [h && h.innerHTML.slice(0, 80)]]; });
  T('2g Stats: the days, Saved and ⚙ are the page\'s own row, written there by the main screen (once: not in the page under it too); how the day stands is the page\'s first line', () => [!!h0 && w.qa('.head .hmch[data-act="hmDay"]').length >= 2 && !!w.q('.head [data-act="hmSv"]') && !!w.q('.head [data-act="settings"]') && w.q('.head > [data-hmp="dy"]') === d && !w.q('.body [data-hmp="dy"]') && !w.q('.body [data-act="hmDay"]') && !!w.q('.body .hmd'), h0]);
  w.S.view.sx.q = 'low'; w.S.render(); const t1 = w.txt(w.q('.head > [data-hmp="dy"]')); w.S.view.sx.q = ''; w.S.render();
  T('2h …a player or a side has its own row: the panel\'s is not shown over it', () => { w.S.view.sx.mode = 'x'; w.S.view.sx.kind = 'p'; w.S.view.sx.id = 1; w.S.render(); const a = w.q('.head').style.display; w.tap('[data-nv="game"]'); return [a === 'none' && w.q('.head').style.display === '', [a, w.q('.head').style.display, t1]]; });
}
/* ---- 3: the lists */
{
  const w = W3(); w.tap('[data-nv="lists"]'); w.tap('[data-act="multiOpen"][data-id="L2"]'); w.S.view.multi = null; w.S.view.mlBack = 'L2'; w.S.render(); w.tap('[data-nv="lists"]'); const a = w.S.view.multi; w.tap('[data-nv="game"]'); w.tap('[data-nv="lists"]');
  T('3a from a game opened out of a list the word leads back to that list — once; after that to Your lists', () => [a === 'L2' && w.S.view.multi === w.S.MULTI_HOME, [a, w.S.view.multi]]);
}
{
  const w = W3({ lists: [LIST('L1', [6, 7, 5]), LIST('L2', [8])], store: { 'pred:nba:6': rec({ label: 'T6 @ U6' }), 'pred:nba:7': rec({ label: 'T7 @ U7' }) } }); w.S.BGQ.lr ||= new Map(); w.S.BGQ.lr.set('nba:5', { key: 'nba:5', src: 'pick', group: 'multi:L1', ctl: new AbortController(), step: 'Claude is reading the game (no odds)', label: 'SAC @ OKC' }); w.S.multiChipOf(Date.now() + 3000); /* (looked at once in 2 s) */ w.S.render(); const e = w.q('[data-nv="lists"]'), n = w.txt(e.querySelector('small')), m = e.querySelector('.nvm'), say = e.getAttribute('aria-label');
  T('3b a list being read: a ring and how far before and after the word, on every page, in words for a reader', () => [/^\d\/3$/.test(n) && /lkrg/.test(m.className) && +m.style.getPropertyValue('--p') === Math.round((100 * +n[0]) / 3) && say === `Lists, ${n[0]} of 3 games read`, [n, m.className, m.style.getPropertyValue('--p'), say]]);
  w.tap(e); T('3c …and it leads to that list', () => [w.S.view.multi === 'L1', w.S.view.multi]);
}
T('3d no list yet: Lists opens the games to pick', () => { const w = world(); w.tap('[data-nv="lists"]'); return [!!w.S.view.pick && w.on() === 'Lists', [w.S.view.pick, w.on()]]; });
/* ---- 4: the mark before Game */
{
  const mk = (o, f) => { const w = world(o); if (f) { f(w.S); w.S.render(); } const e = w.q('[data-nv="game"]'); return [e.querySelector('.nvm').className.replace(/^nvm ?/, ''), e.getAttribute('aria-label'), e.querySelector('.nvm').style.getPropertyValue('--p')]; };
  const busy = S => { S.cur.phase = 'busy'; S.cur.step = 'Reading team rankings and splits'; }, L = [mk({}), mk({ g: game(PRE) }), mk({ g: game(PRE) }, busy), mk({ g: game(PRE) }, S => { S.cur.phase = 'error'; S.cur.err = 'x'; }), mk({ g: game(PRE), r: null })];
  T('4a one mark at a time, in words too: on now (red), read (blue), being read (a ring by its step), failed (amber), nothing read (none)', () => [J(L) === J([['lv', 'Game, on now', '0'], ['ok', 'Game, read', '0'], ['lkrg', 'Game, being read, step 1 of 3', '17'], ['am', 'Game, the reading failed', '0'], ['', 'Game', '0']]), L]);
  T('4b a final has none: it is over', () => { const a = mk({ g: game({ status: 'closed', isClosed: true, period: 4, periodName: 'Final', timeRemainingMinutes: 0, timeRemainingSeconds: 0, awayTeamScore: 101, homeTeamScore: 110 }) }); return [a[0] === '' && a[1] === 'Game', a]; });
  T('4c seen from Stats and Lists too', () => { const w = W3(); w.tap('[data-nv="stats"]'); const a = w.q('[data-nv="game"] .nvm').className; w.tap('[data-nv="lists"]'); return [a === 'nvm lv' && w.q('[data-nv="game"] .nvm').className === a, a]; });
}
/* ---- 5: the games under Game */
{
  const many = [6, 7, 8, 9, 10, 11, 12].map(n => ix(n, now + n * H1)), w = world({ ix: many, count: true }), gl = () => w.q('.gl').style.display !== 'none', rows = () => w.qa('.gll [data-act="glGo"]').map(e => e.dataset.k), G = w.q('[data-nv="game"]');
  const a = [gl(), G.getAttribute('aria-expanded')], n0 = w.draws(); w.tap(G); const b = [gl(), G.getAttribute('aria-expanded'), rows().length, rows().includes('nba:5'), w.draws() - n0, w.q('.gmx').style.display];
  T('5a Game, on Game: the games he read open under it, six at most, the one on screen among them — without drawing the page again', () => [J(a) === J([false, 'false']) && J(b) === J([true, 'true', 6, true, 0, '']), [a, b]]);
  w.tap('[data-act="glTog"]'); const c = [rows().length, w.qa('.gsh').length > 0, w.q('.gl').classList.contains('all'), w.txt(w.q('.glt'))]; w.tap('[data-act="glTog"]');
  T('5b all of them a tap away, in their sections with the search, and back to the six', () => [c[0] === 8 && c[1] && c[2] && /Fewer/.test(c[3]) && rows().length === 6 && !w.q('.gl').classList.contains('all'), [c, rows().length]]);
  w.tap('.gmx'); const d = gl(); w.tap(G); w.tap('[data-nv="stats"]'); const e = gl(); w.tap('[data-nv="game"]'); const f = gl();
  T('5c a tap beside it shuts it, and so does another place: Game shows the game, not the menu', () => [!d && !e && !f, [d, e, f]]);
  T('5d stands over the page, so opening it moves nothing', () => [/\.gl\{position:absolute/.test(w.S.CSS) && /\.gmx\{position:absolute;inset:0/.test(w.S.CSS) && !/ui\.gl\.offsetHeight/.test(SRC), '']);
  T('5e the game on screen is in the six even when it would stand further down', () => { const x = world({ g: game(PRE), ix: [1, 2, 3, 4, 6, 7, 8].map(n => ix(n + 20, now + n * 10 * 60e3)) }); x.tap('[data-nv="game"]'); const L = x.qa('.gll [data-act="glGo"]').map(q => q.dataset.k); return [L.length === 6 && L.includes('nba:5'), L]; });
}
/* ---- 6: the switch, the readings */
{
  const w = world({ live2: rec({ kind: 'live', at: now - 20 * 60e3, live: { away: 40, home: 41, period: 'Q2', clock: '6:00' } }) }), sw = w.q('.lksw'), t = () => w.txt(sw.querySelector('.sw:not(.rds)')), r = () => sw.querySelector('.rds');
  const a = [t(), !!r(), w.txt(sw.querySelector('.rdi'))]; w.tap('.rdi'); const b = [!!r(), r() && r().querySelectorAll('button').length, w.q('.gmx').style.display]; w.tap(r().querySelector('[data-which="live"]')); const c = [!!r(), w.txt(sw.querySelector('.rdi')), w.S.view.lmode]; w.tap('.rdi'); const d = !!r(); w.tap('.gmx'); const e = !!r(); w.tap('[data-nv="stats"]'); const f = sw.children.length;
  T('6a the switch stands in the top row, on Game alone; ≡ beside it opens the readings one by one, under it', () => [J(a) === J(['Pre-gameLive', false, '≡']) && b[0] && b[1] === 2 && b[2] === '' && f === 0, [a, b, f]]);
  T('6b one picked: the list shuts, ≡ is its name; a tap beside the list shuts it, the reading stays', () => [!c[0] && c[1] === 'In-game' && c[2] === 'slot' && d && !e, [c, d, e]]);
}
/* ---- 7: folding */
T('7a folded by its button; the folded panel has no such row, only itself; the game\'s row under it still folds by a tap, both rows move the panel', () => { const w = world(); w.tap('.nvf'); const a = [w.S.view.open, w.q('.nvrow').classList.contains('off'), w.head()]; return [!a[0] && a[1] && /SAC.*70.*72.*OKC/.test(a[2]) && /for \(const h of \[ui\.head, ui\.nv\]\) panelDrag\(h, w/.test(SRC), a]; });
T('7b the row\'s own empty stretch does nothing (a thumb that misses a word never folds the panel)', () => { const w = world(); w.tap(w.q('.nvrow > .sp')); return [w.S.view.open === true, w.S.view.open]; });
/* ---- 8: no key, no game */
T('8a no key yet: ⚙ in the game\'s place, the row over it (1.87.2: Stats needs no key; before, ⚙ stood alone)', () => { const w = world({ nokey: true, r: null, phase: 'nokey' }); return [!w.q('.nvrow').classList.contains('off') && /Add your Claude API key/.test(w.body() + w.head()), [w.q('.nvrow').className, w.head()]]; });
/* ---- 9: sizes and words */
{
  const { S } = world(), css = S.CSS, rule = s => { const i = css.indexOf(`${s}{`); return i < 0 ? '' : css.slice(i + s.length + 1, css.indexOf('}', i)); }, nv = css.slice(css.indexOf('1.83.8 — Game · Stats · Lists'), css.indexOf('.lksw{display:flex'));
  T('9a the row is 44 px, its words 15 px (600, 700 where he is — the wider word\'s room kept, so nothing shifts), the notch above it on a phone', () => [/height:44px/.test(rule('.nvrow')) && /font-size:15px;font-weight:600/.test(rule('.nvw')) && /font-weight:700/.test(rule('.nvw.on')) && /content:attr\(data-t\).*font-weight:700/.test(rule('.nvw b::after')) && /env\(safe-area-inset-top/.test(rule('.wrap.ph .nvrow')), [rule('.nvrow'), rule('.nvw')]]);
  T('9b nothing under 12 px in it, no colour outside the panel\'s own but Real\'s red', () => [[...nv.matchAll(/font-size:([\d.]+)px/g)].every(m => +m[1] >= 12) && [...nv.matchAll(/#[0-9a-f]{3,8}\b/gi)].every(m => /^#(ff4d4a|17233a|000|0000)$/i.test(m[0])), [...nv.matchAll(/#[0-9a-f]{3,8}\b/gi)].map(m => m[0])]);
  const w = W3(), bad = []; for (const s of [null, '[data-nv="stats"]', '[data-nv="lists"]', '[data-act="multiOpen"][data-id="L1"]', '.head [data-act="multiMenu"]', '[data-nv="lists"]', '.head [data-act="pick"]', '[data-nv="game"]', '[data-nv="game"]']) { if (s) w.tap(s); for (const e of w.qa('*')) if (!/^(STYLE)$/.test(e.tagName) && /🎯|🔍/u.test([...e.childNodes].filter(c => c.nodeType === 3).map(c => c.data).join('') + (e.getAttribute('title') || '') + (e.getAttribute('aria-label') || ''))) bad.push([s, e.outerHTML.slice(0, 120)]); }
  T('9c no 🎯 or 🔍 left on any of them; ⚙ says once where they went', () => { w.tap('[data-nv="stats"]'); w.tap('.head [data-act="settings"]'); return [!bad.length && /New: 🎯 is now Lists and 🔍 is now Stats, at the top\./.test(w.body()), bad.length ? bad : w.body().slice(0, 200)]; });
  T('9c2 the row\'s classes are its own: none of them stands on anything made elsewhere (its first name, nvr, was a prop card\'s "easier than usual", which became a row 44 px high)', () => { const i = SRC.indexOf('const nvRowHtml = '), rest = SRC.slice(0, SRC.lastIndexOf('/*', SRC.lastIndexOf('1.83.8 — Game · Stats · Lists', i))) + SRC.slice(SRC.indexOf('\n  function lkScore(', i)), own = [...new Set([...SRC.slice(i, SRC.indexOf('\n', i)).matchAll(/class="([^"]+)"/g)].flatMap(m => m[1].split(' ')))].filter(c => /^nv/.test(c)), bad = own.filter(c => new RegExp(`class="(?:[^"]* )?${c}\\b`).test(rest)); return [own.length > 4 && !bad.length, [own, bad]]; });
  T('9c3 the main screen\'s classes stay its own: its red dot is not a second one before the word Game (`.nvm.lv`), its day chips look the same in the row over it', () => [!/(?:^|[},\s])\.lv::before/.test(css.replace(/\.hm \.lv::before/g, '')) && /:is\(\.hm,\.hmdy\) \.hmch\{/.test(css), '']);
  T('9d1 the switch and its words never give way by breaking in two ("Pre-" over "game" on a desktop, beside the ornament): so what has no room is seen, and goes', () => [/\.nvrow :is\(\.lksw,\.sw\)\{flex:none;white-space:nowrap\}/.test(css), '']);
  T('9d what has no room goes in this order: "-game", the words\' width, then ▾ and the list\'s count — never a word', () => { const x = world(), N = x.q('.nvrow'), out = []; let need = 0; Object.defineProperty(N, 'clientWidth', { get: () => 390 }); Object.defineProperty(N, 'scrollWidth', { get: () => 390 + Math.max(0, need - ['nv1', 'nv2', 'nv3'].filter(c => N.classList.contains(c)).length) }); for (need of [0, 1, 2, 3]) { x.q('[data-nv="lists"] small').textContent = `${need}/9`; x.S.nvFit(); out.push(['nv1', 'nv2', 'nv3'].filter(c => N.classList.contains(c)).join()); } return [J(out) === J(['', 'nv1', 'nv1,nv2', 'nv1,nv2,nv3']) && !/\.nv\d [^{]*\bb\b[^{]*\{[^}]*display:none/.test(nv), out]; });
  T('9e the taps in it are his finger\'s size: the row\'s height, the switch reaching past itself', () => [/inset:-9px 0/.test(css) && /width:36px/.test(rule('.nvf')) && /align-items:stretch/.test(rule('.nvrow')), '']);
}
done();
