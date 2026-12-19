// 1.70.2 — the two nits 1.70.1 (w1)'s last check left on the clock shown (lbShown, lbShownNow — this frame's clock, of this game):
//   A  one render longer than LB_SHOWN_MS (500 ms): the cards drawn after the 500 ms mark, and the board and combos of that render, were
//      priced at Real's read where the cards before it were priced at the clock shown. Now one render is one frame: the clock shown as it
//      began holds for all it draws (render()'s `lbHeld`).
//   B  with the tab hidden tickLive stamps nothing, so wxTick's first hidden turn (every 18 s, hidden or not) priced a watched line at
//      Real's read, 1–2 s back from the clock it was priced at a moment before, and a line just under your bar late in a game could alert
//      "back at your bar" as you left. Now wxTick keeps the clock shown when the tab was hidden (lbAt's `keep`, `lbShownHid`) while it
//      stays hidden — stamped within 500 ms of the hiding, of this game, and only while Real's read is above it, in its period.
// Made-up game in Real's shapes. Display and alerts only: no request, no Claude call, nothing new to Claude, the review, the learners or Edge.
//   node tests/v1702_unit.js   (RP_FILE=<another copy of the script> runs it on that copy: on 6c287f9 every check not marked "(guard)"
//   fails; a name the copy lacks makes its checks fail, never the file stop)
'use strict';
process.env.TZ = 'UTC';
const fs = require('fs'), path = require('path');
const { load: load0, check, done } = require('./_script');
const FILE = process.env.RP_FILE || undefined;
const SRC = fs.readFileSync(FILE || path.join(__dirname, '..', 'real-predictor.user.js'), 'utf8');
const has = n => new RegExp(`(?:(?:function\\*?|const|let|var)\\s+${n}\\b|,\\s*${n}\\s*=)`).test(SRC);
const T = (what, f) => { let r; try { r = f(); } catch (e) { return check(what, false, `threw: ${e && e.message}`); } check(what, !!r[0], r[1]); };

// the test's own handles: the clock shown (lbShown), when the tab was last hidden (lastHiddenAt), and a render whose body the test gives
let SRC2 = SRC
  .replace('let lbShown = null, lbTickAt = 0, lbRedrawAt = 0;', 'let lbShown = null, lbTickAt = 0, lbRedrawAt = 0; const lbShownSet = v => { lbShown = v; };')
  .replace("let lastHiddenAt = typeof document !== 'undefined' && document.hidden ? Date.now() : 0;", "let lastHiddenAt = typeof document !== 'undefined' && document.hidden ? Date.now() : 0; const lastHiddenSet = v => { lastHiddenAt = v; };")
  .replace(SRC.includes('  function renderNow0() {') ? '  function renderNow0() {' : '  function renderNow() {', m => `  let rnProbe = null; const rnProbeSet = f => { rnProbe = f; };\n${m} if (rnProbe) return rnProbe();`); // (the render's body: renderNow0 since 1.70.2, renderNow before)
const hooks = ['lbShownSet', 'lastHiddenSet', 'rnProbeSet'].every(h => SRC2.includes(`const ${h} = `));
const names = ['cur', 'settings', 'lbAt', 'render', 'lbShownSet', 'lastHiddenSet', 'rnProbeSet'].filter(n => /Set$/.test(n) ? hooks : has(n));
const doc = { hidden: false, title: '' };
const L = load0(names, { settings: { minConf: 60, open: true } }, { src: SRC2, doc });

// ── the made-up game: UMBC @ MD, women's college (10-minute quarters), 4:30 left in the 3rd on Real's read ──
const GID = 401916042, A = 2378, H = 120, KEY = `ncaaw:${GID}`, DT = new Date(Date.now() - 1.5 * 3600e3).toISOString();
const game = (per, mm, ss, a, h) => ({ id: GID, sport: 'ncaaw', season: 2027, seasonType: 'regularseason', status: 'inprogress', isClosed: false, dateTime: DT, awayTeamId: A, homeTeamId: H,
  awayTeam: { id: A, key: 'UMBC', name: 'UMBC' }, homeTeam: { id: H, key: 'MD', name: 'Maryland' }, period: per, periodName: String(per), timeRemainingMinutes: mm, timeRemainingSeconds: ss, clockDecimal: null, awayTeamScore: a, homeTeamScore: h });
const screen = g => Object.assign(L.cur, { sport: 'ncaaw', key: KEY, gameId: GID, watch: { sport: 'ncaaw', id: GID }, game: g, gameAt: Date.now(), liveBox: [], boxAt: Date.now(), livePeriods: [], liveTeamBox: [], liveInjuries: [] });
const shownAt = (secs, period, o = {}) => ({ secs, period, key: KEY, at: Date.now(), ...o });
const clk = b => (b && b.timeRemainingMinutes !== undefined ? `${b.timeRemainingMinutes}:${String(b.timeRemainingSeconds).padStart(2, '0')}` : b);
const at425 = b => !!b && +b.timeRemainingMinutes === 4 && +b.timeRemainingSeconds === 25;
const ok = hooks && !!L.lbAt && !!L.render && !!L.lbShownSet;
if (!ok) check('the test\'s handles (lbShown, lastHiddenAt, renderNow) and lbAt / render', false, { hooks, lbAt: !!L.lbAt, render: !!L.render });

// a render that runs `ms` past the moment it began, and what it asked for at its start and at its end
const longRender = (ms, at) => {
  const seen = {}, now0 = Date.now, t0 = now0();
  L.rnProbeSet(() => { seen.start = at(); Date.now = () => t0 + ms; try { seen.end = at(); } finally { Date.now = now0; } });
  try { L.render(); } finally { L.rnProbeSet(null); Date.now = now0; }
  return seen;
};

// ── A: one render, one frame ──
if (ok) {
  screen(game(3, 4, 30, 47, 60)); L.lbShownSet(shownAt(265, 3));
  const r = longRender(700, () => L.lbAt());
  T('A1. a render taking 700 ms, the clock shown 4:25 as it began (Real\'s read 4:30): its last card\'s board at 4:25 — the same as its first card\'s, never Real\'s read', () => [at425(r.start) && at425(r.end), [clk(r.start), clk(r.end)]]);
  const now0 = Date.now, t0 = now0(); let after;
  Date.now = () => t0 + 700; try { after = L.lbAt(); } finally { Date.now = now0; }
  T('(guard) the render over, the same stamp 700 ms old: none — lbShownNow\'s 500 ms as before (1.70.1 (w1)\'s 9d)', () => [after === null, clk(after)]);
  L.lbShownSet(shownAt(265, 3, { at: Date.now() - 60e3 }));
  const s = longRender(700, () => L.lbAt());
  T('(guard) a render begun with a stamp a minute old (the tab just back): none at its start nor its end', () => [s.start === null && s.end === null, [clk(s.start), clk(s.end)]]);
  L.lbShownSet(shownAt(265, 3, { key: 'ncaaw:999' }));
  const o = longRender(700, () => L.lbAt());
  T('(guard) a render begun with another game\'s stamp (the screen moved on): none', () => [o.start === null && o.end === null, [clk(o.start), clk(o.end)]]);
  // a render inside a render keeps the outer one's frame, and the frame is let go when the outer one ends
  L.lbShownSet(shownAt(265, 3)); const now1 = Date.now, t1 = now1(); const nest = {};
  L.rnProbeSet(() => { Date.now = () => t1 + 700; L.rnProbeSet(() => { nest.inner = L.lbAt(); }); try { L.render(); } finally { L.rnProbeSet(null); } nest.outer = L.lbAt(); });
  try { L.render(); } finally { L.rnProbeSet(null); }
  nest.after = L.lbAt(); Date.now = now1;
  T('A2. a render drawn inside a render, 700 ms in: the outer one\'s frame (4:25) inside and after it; none once the outer one ends', () => [at425(nest.inner) && at425(nest.outer) && nest.after === null, [clk(nest.inner), clk(nest.outer), clk(nest.after)]]);
}

// ── B: the clock shown when the tab was hidden, kept by wxTick while it stays hidden ──
if (ok && L.lastHiddenSet) {
  screen(game(3, 4, 30, 47, 60));
  const hideAt = Date.now() - 60e3;
  L.lbShownSet(shownAt(265, 3, { at: hideAt - 200 })); L.lastHiddenSet(hideAt); doc.hidden = true;
  const kept = L.lbAt(true), plain = L.lbAt();
  T('B1. hidden a minute ago, the clock shown 4:25 when it was hidden, Real\'s read still 4:30: wxTick\'s board at 4:25 — where the line was last priced, never Real\'s read', () => [at425(kept), clk(kept)]);
  T('(guard) …and every other caller (lbAt with no keep) as before: none', () => [plain === null, clk(plain)]);
  L.lbShownSet(shownAt(265, 3, { at: hideAt - 5000 }));
  const shut = L.lbAt(true);
  T('(guard) the last stamp 5 s before the hiding (the panel shut, the game not ticking): none — Real\'s read, as wxTick priced it a moment before', () => [shut === null, clk(shut)]);
  L.lbShownSet(shownAt(265, 3, { at: hideAt - 200 })); screen(game(3, 4, 20, 47, 62));
  const moved = L.lbAt(true);
  T('(guard) Real\'s read since moved under it (4:20): none — the read', () => [moved === null, clk(moved)]);
  screen(game(4, 9, 50, 47, 62));
  const per = L.lbAt(true);
  T('(guard) a new period on Real\'s read: none', () => [per === null, clk(per)]);
  screen(game(3, 4, 30, 47, 60)); L.lbShownSet(shownAt(265, 3, { at: hideAt - 200, key: 'ncaaw:999' }));
  const oth = L.lbAt(true);
  T('(guard) another game\'s stamp: none', () => [oth === null, clk(oth)]);
  L.lbShownSet(shownAt(265, 3, { at: hideAt - 200 })); doc.hidden = false;
  const vis = L.lbAt(true);
  T('(guard) the tab in front again before tickLive\'s next frame: none (its stamp a minute old) — tickLive stamps the clock shown within the frame', () => [vis === null, clk(vis)]);
  L.lbShownSet(null);
} else if (ok) check('B. lastHiddenAt\'s handle', false, 'not found');

// ── the source: wxTick keeps it; nothing else does ──
{
  const wx = (/function wxTick\([^]*?\n {2}\}\n/.exec(SRC) || [''])[0];
  T('B2. wxTick prices its lines at lbAt(true) — the clock shown when the tab was hidden', () => [/at = lbAt\(true\) \|\| cur\.game/.test(wx), (/at = lbAt\([^)]*\)/.exec(wx) || ['none'])[0]]);
  const others = (SRC.match(/lbAt\(true\)/g) || []).length;
  T('B3. wxTick alone keeps it (one lbAt(true) in the script)', () => [others === 1, others]);
  const blk = (/const LB_SHOWN_MS = 500;[^]*?const lbShownHid = [^\n]*\n/.exec(SRC) || [''])[0], held = /let lbHeld = null;/.test(blk);
  T('B4. the clock shown\'s block (lbHeld, lbShownHid) reads no storage, makes no request, notes nothing and asks Claude nothing', () => [held && !/\b(gs|gv|GM_setValue|GM_getValue|realGet|bgGet|GM_xmlhttpRequest|askClaude|edgeSend|note|noteOnce|fetch)\(/.test(blk), blk.length]);
}
done();
