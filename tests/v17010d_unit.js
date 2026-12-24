// 1.70.10 (d) — the games list (🎯) drawn more plainly: one grid a row (the name, the state in one place, ⋯), each unread game's state a
// tag of its kind told apart by a shape as well as its words, a game Real failed with its try ("try 4 of 12") and one given up on Real's
// failures "not read — Real didn't answer 12 times"; the score of a game in play up front; one progress block; the list's explainer folded
// on every view by its own s.iv rule; "Your lists": the reader's reason once, "Final —" for a list over, a card being read saying what is
// read now (never "Reading 4 of 4" beside "read 0 of 4"); the picker's cost line with its "how" folded; the night board's dots with their
// unit and "no legs in the list"; the phone's list links a 44 px tap by an ::after box. Drawing only: no state, rule, time or order moves.
//   node tests/v17010d_unit.js        (RP_FILE=<another copy of the script> runs it against that copy — every check not marked "(guard)"
//   fails on the base, 1.70.9 with the preview tooling; a name the copy lacks makes its checks wrong, never the file stop)
'use strict';
const fs = require('fs'), path = require('path');
const { load: load0, check, done } = require('./_script');
const FILE = process.env.RP_FILE || undefined;
const SRC = fs.readFileSync(FILE || path.join(__dirname, '..', 'real-predictor.user.js'), 'utf8');
const has = n => new RegExp(`(?:(?:function\\*?|const|let|var)\\s+${n}\\b|,\\s*${n}\\s*=)`).test(SRC);
const load = (names, store = {}, opts = {}) => load0(names.filter(n => has(n.replace(/^~/, ''))), store, { ...opts, ...(FILE ? { file: FILE } : {}) });
const txt = h => String(h || '').replace(/<[^>]+>/g, ' ').replace(/&amp;/g, '&').replace(/&#39;|&apos;/g, "'").replace(/&quot;/g, '"').replace(/\s+/g, ' ').trim();
const T = (what, f) => { let r; try { r = f(); } catch (e) { return check(what, false, `threw: ${e && e.message}`); } check(what, !!r[0], r[1]); };
const CSS = (() => { const a = SRC.indexOf('const CSS = `'); return a < 0 ? '' : SRC.slice(a, SRC.indexOf('`;', a)); })();
const MIN = 60000, H1 = 3600e3;

// ── 1. multiGames carries the record's count and Real's flag; the states themselves as before ──
{
  const now = Date.now(), start = now + 3 * H1;
  const games = [501, 502, 503, 504].map(id => ({ sport: 'nba', id, label: `A${id} @ H${id}`, start }));
  const store = { settings: { apiKey: 'sk-ant-standin-000', dailyBudget: 500 }, multi: { v: 1, sets: [{ id: 'L1', made: now - 600e3, games }] } };
  const S = load(['multiGames', 'mxStateKind', 'mxStateWords', 'mxStateHtml', 'MULTI_REAL_TRIES', 'gs', 'gv'], store, { setTimeout });
  S.gs('bgRead', {
    'nba:501': { st: 'failed', why: 'real', rf: 1, n: 3, at: now - MIN, by: 'other' },   // waiting on Real's back-off, its 3rd failure
    'nba:502': { st: 'failed', why: 'real', rf: 1, n: 12, at: now - H1, by: 'other' },   // given up on Real's failures
    'nba:503': { st: 'failed', why: 'claude', perm: 1, n: 2, at: now - H1, by: 'other' }, // failed for another reason
  });
  let G = []; try { G = S.multiGames(store.multi.sets[0]); } catch { G = []; }
  const [w, gu, fc, q] = G;
  T('1a multiGames: a game Real failed carries the record\'s own count and Real\'s flag (tries 3, rf) — for the drawing', () => [!!w && w.tries === 3 && w.rf === 1 && !!gu && gu.tries === 12 && gu.rf === 1, w && { tries: w.tries, rf: w.rf }]);
  T('1b (guard) …its states as 1.70.8 says them: waiting on the back-off with its time, given up "not read — the reading failed", Claude\'s failure the same, a plain one waiting', () => [!!w && /^waiting — Real didn't answer; trying again at /.test(w.state) && !w.failed && !!w.retryAt && gu.failed && gu.state === 'not read — the reading failed' && fc.failed && fc.state === 'not read — the reading failed' && !('tries' in fc) && q.state === 'waiting', G.map(g => g.state)]);
  T('1c the row says its try beside its time: "… trying again at 3:41 PM · try 4 of 12" (MULTI_REAL_TRIES read from the script)', () => { const t = txt(S.mxStateHtml(w)); return [new RegExp(`^waiting — Real didn't answer; trying again at .+ · try 4 of ${S.MULTI_REAL_TRIES}( Try again)?$`).test(t) && S.MULTI_REAL_TRIES === 12, t]; });
  T('1d a game given up on Real\'s failures: "not read — Real didn\'t answer 12 times", with Try again', () => { const h = S.mxStateHtml(gu); return [/^not read — Real didn't answer 12 times Try again$/.test(txt(h)) && /data-act="multiRetry"/.test(h), txt(h)]; });
  T('1e …any other failure keeps "not read — the reading failed" exactly', () => [txt(S.mxStateHtml(fc)) === 'not read — the reading failed Try again', txt(S.mxStateHtml(fc))]);
  T('1f each state its kind, from the row\'s own fields: retry, fail, waiting (q); a read game none', () => [S.mxStateKind(w) === 'retry' && S.mxStateKind(gu) === 'fail' && S.mxStateKind(fc) === 'fail' && S.mxStateKind(q) === 'q' && S.mxStateKind({ rec: {}, state: '' }) === '' && S.mxStateKind({ state: 'reading…' }) === 'run' && S.mxStateKind({ state: 'not read — it started first' }) === 'late' && S.mxStateKind({ state: 'not read — stopped' }) === 'stop' && S.mxStateKind({ state: "not read yet — today's budget is spent" }) === 'gate', [w, gu, fc, q].map(S.mxStateKind)]);
  T('1g the tag: one span, its words in full, class mxst mxs-{kind} (no element more than the dim span of before)', () => { const h = S.mxStateHtml(q); return [/^<span class="dim mxst mxs-q">waiting<\/span>$/.test(h), h]; });
}

// ── 2. the stylesheet: the row's grid, the kinds' shapes (no glyph the panel uses elsewhere), the phone's taps ──
T('2a a list row is one grid — the sides, their scores, where the game stands, what the list has on it, ⋯ in a column of its own — on every device, what else its sentence says on a line under it (1.82.0, the look: a card of rows of 52 px; the name, the state and ⋯ in 1.70.10\'s two lines before)', () => [/\.lkg>\.pick\{display:grid;grid:auto\/auto auto minmax\(0,1fr\) auto 24px;column-gap:10px;align-items:center\}/.test(CSS) && /\.lkg>\.pick>\[data-act=multiRow\]\{grid-area:1\/5;/.test(CSS) && /\.lkgx\{display:flex;flex-wrap:wrap/.test(CSS), (CSS.match(/\.lkg>\.pick\{[^}]*\}/) || [''])[0]]);
T('2b the kinds told apart by a shape drawn in CSS (a ring, a filled dot, a half, a bar) — no ⟳ ⏸ ★ ☆ ◎ ✓ ✗ as a state\'s mark, no animation', () => { const k = (CSS.match(/\.mxst::before\{[^}]*\}[^/]*?\.mxs-fail\{[^}]*\}/) || [''])[0]; return [/\.mxst::before\{content:""/.test(CSS) && /\.mxs-retry::before\{background:linear-gradient/.test(CSS) && /:is\(\.mxs-fail,\.mxs-late,\.mxs-stop\)::before\{height:3px/.test(CSS) && !/[⟳⏸★☆◎✓✗]|animation/.test(k), k.slice(0, 200)]; });
T('2c on a phone the list\'s links lose the 44 px padding inside a row and keep a 44 px tap by an ::after box (the padding wrapped the names, doubled the rows)', () => [/\.ph :is\(\.mxl,\.mxh\)~:is\(\.row,\.msg\) \.lnk\[data-act\^=multi\]\{min-width:0;min-height:0;padding:0/.test(CSS) && /\.ph :is\(\.mxl,\.mxh\)~:is\(\.row,\.msg\) \.lnk\[data-act\^=multi\]::after,\.ph \.mxp \[data-act=pickTog\]::after\{content:"";position:absolute;inset:-14px -17px\}/.test(CSS) && /\.wrap\.ph \.gnv, \.wrap\.ph \.lnk\[data-act\^=multi\]/.test(CSS), 'mxl taps']);
T('2d the combo card\'s two actions one even gap apart, 14 px (they touched), on a list\'s card and on a game\'s own (1.82.0: 12 px under the list only, a wide gap elsewhere)', () => [/\.sgpb \.lnk\+\.nolog \{ margin-left:14px \}/.test(CSS), '']);
T('2e "Your lists"\' card time on one line', () => [/\.mxh~\.row>\.pick>\.small\{white-space:nowrap\}/.test(CSS), '']);

// ── 3. a list drawn: the anchor, the live line, the progress block, the explainer folded by s.iv ──
{
  const now = Date.now();
  const games = [601, 602, 603].map((id, i) => ({ sport: 'nba', id, label: `A${id} @ H${id}`, start: now + (3 + i) * H1 }));
  const list = { id: 'L3', made: now - 10 * MIN, iv: now - 10 * MIN, games };
  const store = { settings: { apiKey: 'sk-ant-standin-000', dailyBudget: 500, minConf: 60 }, multi: { v: 1, sets: [list] } };
  const S = load(['multiHtml', 'multiProgress', 'multiGames', 'mxLvCls', 'view', 'gs', 'gv'], store, { setTimeout });
  S.gs('bgRead', { 'nba:601': { st: 'failed', why: 'real', rf: 1, n: 1, at: now - MIN, by: 'other' } });
  let h = ''; try { S.view.multi = 'L3'; h = S.multiHtml(); } catch (e) { h = `threw ${e.message}`; }
  T('3a the list\'s first heading is the rows\' anchor (.sec.mxl) — no wrapper element added', () => [/^<div class="sec mxl">Your games · 3 games/.test(h), h.slice(0, 80)]);
  T('3b the explainer of a list first shown more than 3 minutes ago is folded — "▸ How this list reads" — on the full view too (s.iv, 1.68.0 (c)\'s rule)', () => [/▸ How this list reads/.test(h) && !/Each game is read in full/.test(h) && !/data-act="multiBoard" data-k="1" aria-pressed="true"/.test(h), (h.match(/How this list reads[^<]*/) || [''])[0]]);
  T('3c (guard) …tapped open, the same paragraph, in full', () => { S.view.mlIntro = { id: 'L3', open: true }; const h2 = S.multiHtml(); S.view.mlIntro = null; return [/Each game is read in full; this list shows its main lines/.test(h2) && /No odds, no prices\./.test(h2), '']; });
  T('3d the progress block: its sentence as before (the count bold), and under it what is going on — waiting on Real, when it should be done', () => { const m = h.match(/<div class="working mxpg">[^]*?<\/div>/); const t = m ? txt(m[0]) : ''; return [!!m && /<b>0 of 3 read<\/b>/.test(m[0]) && /^0 of 3 read — .+ 2 waiting · 1 waiting on Real · done ~.+ Stop$/.test(t), t]; });
  T('3e (guard) multiProgress\'s sentence is as it was (the alert and "Your lists" read it)', () => { const p = S.multiProgress(list, S.multiGames(list)); return [!p || /^0 of 3 read — /.test(p.txt), p && p.txt]; });
  T('3f a game in play or final: its where-it-is line is .mxlv — the score up front — the one span as before; else dim', () => [S.mxLvCls({ st: 'live' }) === 'mxlv' && S.mxLvCls({ st: 'final' }) === 'mxlv' && S.mxLvCls({ st: 'pre' }) === 'dim' && S.mxLvCls(null) === 'dim', '']);
  T('3g each unread row\'s state is a tag of its kind: the retry row and the plain waiting ones', () => [/<span class="dim mxst mxs-retry">waiting — Real didn't answer; trying again at [^<]+ · (?:<span class="nwr">)?try 2 of 12(?:<\/span>)?<\/span>/.test(h) /* (1.70.10, the reviews' U8: "try 2 of 12" in a nowrap span — v17010r pins it) */ && (h.match(/class="dim mxst mxs-q">waiting/g) || []).length === 2, (h.match(/mxst mxs-\w+">[^<]*/g) || [])]);
}

// ── 4. "Your lists": the reason once, "Final —", the card being read ──
{
  T('4a a gated card says it in short ("not read yet — budget spent", the sentence its title); the reason once above the lists', () => {
    const now = Date.now(), list = { id: 'G1', made: now - MIN, games: [{ sport: 'nba', id: 701, label: 'X @ Y', start: now + 3 * H1 }] };
    const S = load(['multiHomeHtml', 'view'], { settings: { apiKey: 'sk-ant-standin-000', dailyBudget: 0, minConf: 60 }, multi: { v: 1, sets: [list] } }, { setTimeout });
    const h = S.multiHomeHtml(); return [/<div class="warn small msg">Lists not read yet — today's budget is spent — raise it in ⚙ and the list carries on<\/div>/.test(h) && /title="not read yet — today's budget is spent[^"]*">read 0 of 1 · not read yet — budget spent</.test(h) && (h.match(/today's budget is spent/g) || []).length === 2 && /^<div class="sec mxh">Your lists<\/div>/.test(h), txt(h).slice(0, 300)]; });
  T('4b (source) a card being read says what is read now — "Now: …" from the progress\'s own parts — never "Reading N of M" beside "read 0 of M"; a decided list "Final —"', () => [/pr = p0 \? `Now: \$\{p0\.cur\}` : ''/.test(SRC) && /\$\{fin \? 'Final' : 'So far'\} — \$\{esc\(res\)\}/.test(SRC), '']);
}

// ── 5. the picker; the night board ──
{
  T('5a the picker\'s cost line: its first sentence as before, "Up to 4 at once …" folded one tap away ("▸ how")', () => [/data-k="z:pickc"[^>]*>\$\{[^}]*\} how<\/button><span class="exw"/.test(SRC) && /<div class="best mxp"><div class="h">Picked · /.test(SRC), '']);
  T('5b the night board: each open leg\'s chance with its unit ("84%"), and "no legs in the list" (the sentence its title)', () => [/<span class="\$\{confClass\(p\)\}"\$\{[^}`]*' data-now' : ''\}>\$\{p\}%<\/span>/.test(SRC) /* (1.83.0: marked where it is the chance now — the board says so) */ && /title="no leg of this game is in the list\\'s best picks or combos">no legs in the list</.test(SRC), '']);
}
done();
