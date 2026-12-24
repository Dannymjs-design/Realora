// 1.70.10 — the merge of the design pass's four areas (a the main panel, b the tiles, c the live projections, d the games list): what the
// merge itself changed, drawing only. A games list's explainer folded for good once seen (1.70.6's first-sight rule, `exSeen` under its own
// key 'mxintro', beside the list's own s.iv rule); the phone's Games bar keeping its ▾ in view; the LIVE line's rows at the tiles' row size;
// the version. Run against another copy with RP_FILE=<file> (d's commit alone fails m1, the base fails every check but the guards).
'use strict';
const fs = require('fs'), path = require('path');
const { load: load0, check, done } = require('./_script');
const FILE = process.env.RP_FILE || undefined;
const SRC = fs.readFileSync(FILE || path.join(__dirname, '..', 'real-predictor.user.js'), 'utf8');
const has = n => new RegExp(`(?:(?:function\\*?|const|let|var)\\s+${n}\\b|,\\s*${n}\\s*=)`).test(SRC);
const load = (names, store = {}, opts = {}) => load0(names.filter(n => has(n.replace(/^~/, ''))), store, { ...opts, ...(FILE ? { file: FILE } : {}) });
const T = (what, f) => { let r; try { r = f(); } catch (e) { return check(what, false, `threw: ${e && e.message}`); } check(what, !!r[0], r[1]); };
const CSS = (() => { const a = SRC.indexOf('const CSS = `'); return a < 0 ? '' : SRC.slice(a, SRC.indexOf('`;', a)); })();
const MIN = 60000, H1 = 3600e3;

// ── m1–m3: the list's explainer ──
const drawList = (exSeen, iv) => {
  const now = Date.now();
  const games = [801, 802].map((id, i) => ({ sport: 'nba', id, label: `A${id} @ H${id}`, start: now + (3 + i) * H1 }));
  const list = { id: 'M1', made: now - MIN, games, ...(iv ? { iv } : {}) };
  const store = { settings: { apiKey: 'sk-ant-standin-000', dailyBudget: 500, minConf: 60 }, multi: { v: 1, sets: [list] }, ...(exSeen ? { exSeen } : {}) };
  const S = load(['multiHtml', 'view', 'gs', 'gv'], store, { setTimeout });
  S.view.multi = 'M1';
  return { S, h: S.multiHtml() };
};
const OPEN = /Each game is read in full/;
T('m1. a list just made, once the explainer was seen on an earlier list (exSeen\'s "mxintro" older than 3 minutes): "▸ How this list reads" shut from the start', () => {
  const { h } = drawList({ mxintro: Date.now() - 2 * H1 });
  return [/▸ How this list reads/.test(h) && !OPEN.test(h), (h.match(/[▸▾] How this list reads/) || ['none'])[0]];
});
T('m2. (guard) the first list ever (no "mxintro" seen): the explainer open, as 1.68.0 (c) shows it — and its first sight kept in exSeen', () => {
  const { S, h } = drawList(null);
  const seen = S.gv('exSeen', {}) || {};
  return [OPEN.test(h), Object.keys(seen)];
});
T('m2b. the first sight is kept under its own key ("mxintro" in exSeen), no new storage key', () => {
  const { S } = drawList(null);
  const seen = S.gv('exSeen', {}) || {};
  return [+seen.mxintro > 0, Object.keys(seen)];
});
T('m3. (guard) a tap still opens it on a list made after it was seen (view.mlIntro)', () => {
  const { S } = drawList({ mxintro: Date.now() - 2 * H1 });
  S.view.mlIntro = { id: 'M1', open: true }; const h = S.multiHtml(); S.view.mlIntro = null;
  return [OPEN.test(h) && /▾ How this list reads/.test(h), ''];
});
T('m3b. (guard) inside its first 3 minutes of being seen the explainer stays open on a new list too, as 1.70.6\'s explainers', () => {
  const { h } = drawList({ mxintro: Date.now() - MIN });
  return [OPEN.test(h), ''];
});

// ── m4: the phone's Games bar keeps its ▾ ──
T('m4. the Games bar\'s ▾ is never clipped by its words (1.82.0, the look: the bar is a chip as wide as what it says — its name, one count, ▾ —, no fade and no mask; a phone\'s fading row with the ▾ held at its edge before)', () => [
  /\.lkbar \.glt,\.lkfi\{[^}]*flex:none;[^}]*white-space:nowrap/.test(CSS) && /\.lkbar \.gc~\.gc:not\(\.gc-today\)\{display:none\}/.test(CSS) && !/\.glt[^{}]*\{[^}]*(?:mask-image|overflow: ?hidden)/.test(CSS) && !/\.gar[^{}]*\{[^}]*(?:display: ?none|position: ?absolute)/.test(CSS) && /<span class="gar">[▾▴$][^<]*<\/span>/.test(SRC) && !/\.lkbar\{[^}]*overflow: ?hidden/.test(CSS) /* (the ▾ is the chip's own last word, always shown) */, '']);

// ── m5: one row size across the areas ──
T('m5. the LIVE line at 13 px on every device (1.82.0, the look: the page\'s own body size — it stands alone under the head), the tiles\' rows 12 px on a desktop and 12.5 on a phone as before', () => [
  /\n    \.live\{[^}]*font-size:13px/.test(CSS)
  && /\.ldr \.lw\b[^{]*\{[^}]*font-size: ?12px/.test(CSS) && /\.wrap\.ph \.ldr \.lw, \.wrap\.ph \.trk \.tl \{ font-size: 12\.5px; \}/.test(CSS), '']);

// ── m7–m9: the merge's look at the audit ──
T('m7. the head\'s start time at the head\'s own size (13.5 px; the phone\'s .hsc 15 px) — at 12 / 13 px the audit read the game\'s state smaller than the words beside it', () => [
  /\.hsc\.pre \{ font-weight: 600; font-size: 13\.5px; color: var\(--dim\); \}/.test(CSS) && !/\.wrap\.ph \.hsc\.pre \{/.test(CSS) && /\.wrap\.ph \.hsc \{ font-size: 15px; \}/.test(CSS), '']);
T('m8. a tile\'s "▸ N more" a 44 px tap on a phone (1.82.0, the look: every link of the panel\'s pages reaches 13 px above and below its own line of 18; before, a 32 px button and 6 px), the tile no taller', () => [
  /\.ldr \.lfx \.exb\{position:relative;[^}]*\}\.ldr \.lfx \.exb::after\{content:"";position:absolute;inset:-10px -12px\}/.test(CSS) && /\.wrap\.ph \.lnk:not\(\.sxv \*,\.hm \*,\.hmp \*\)\{position:relative\}\.wrap\.ph \.lnk:not\(\.sxv \*,\.hm \*,\.hmp \*\)::after\{content:"";position:absolute;inset:-13px -6px\}/.test(CSS), '']);
T('m9. the games list\'s progress sentence at 13 px, its count as before', () => [/\.mxpg\{font-size:13px\}/.test(CSS) && /\.mxpg b\{font-size:13px\}/.test(CSS), '']);

// ── m6: the version ──
// (1.70.11 moved m6: the version is 1.70.10 or later, read as numbers — never a pattern that a later version outgrows; each release's own
//  test pins its own version; @name as it was)
T('m6. @version at least 1.70.10 — @name and @namespace as they were', () => { const v = (SRC.match(/^\/\/ @version {6}(\d+)\.(\d+)\.(\d+)$/m) || []).slice(1).map(Number); const ok = v.length === 3 && (v[0] > 1 || (v[0] === 1 && (v[1] > 70 || (v[1] === 70 && v[2] >= 10)))); return [ok && /^\/\/ @name {9}Real Predictor/m.test(SRC), (SRC.match(/^\/\/ @version.*$/m) || [''])[0]]; });

done();
