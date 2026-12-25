// 1.58.5 — the card groups fold, and "Wait for the drop" is shown better. The user: "for the sections in the team picks and props be able
//   to minimize the headers like team numbers halves etc for all sports, and also the wait for the drop info is too hidden it needs to be
//   shown better." The fixtures are made up.
// Run: node tests/v1585_unit.js   (V1585_FILE=<an older copy of the script> runs it on one)
'use strict';
const { load: load0 } = require('./_script');
const path = require('path'), fs = require('fs');
const FILE = process.env.V1585_FILE || path.join(__dirname, '..', 'real-predictor.user.js');
const SRC = fs.readFileSync(FILE, 'utf8');
let n = 0, bad = 0;
const check = (what, ok, got) => { n++; if (!ok) bad++; console.log(`${ok ? 'ok   ' : 'WRONG'} ${what}${ok || got === undefined ? '' : ` → ${typeof got === 'string' ? got : JSON.stringify(got)}`}`); };
const part = (what, fn) => { try { fn(); } catch (e) { check(`${what} (this part could not run)`, false, String((e && e.stack) || e).slice(0, 300)); } };
const plain = h => String(h || '').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
const has = x => new RegExp(`(?:function |const |let )${x}\\b`).test(SRC);

// ── the groups fold ─────────────────────────────────────────────────────────────────────────────────────────────────────────────────
part('the groups fold', () => {
  if (!has('catToggle')) { check('1.58.5: a group\'s heading folds it (catToggle)', false, 'none'); return; }
  const store = { settings: { minConf: 60 } };
  const X = load0(['groupHtml', 'catShut', 'catToggle'], store, { file: FILE });
  const T = (market, pick, extra = {}) => ({ t: { market, pick, confidence: 70, team: 'game', ...extra } });
  const items = [T('Total Points', 'Over 215.5', { counts: 'score' }), T('1st Half Total', 'Over 108.5', { counts: 'score' }), T('Total Rebounds', 'Over 88.5', { counts: 'rebounds' }), T('Spread', 'BOS -3.5', { team: 'BOS', counts: 'score' })];
  const row = x => `<div class="row" data-fl="${x.t.pick}">${x.t.pick}</div>`;
  const h0 = X.groupHtml(items, false, 'nba', row);
  const heads = [...h0.matchAll(/<div class="cat" data-act="cat" data-k="([^"]+)"[^>]*aria-expanded="(true|false)"/g)].map(m => [m[1], m[2]]);
  // (1.70.7 F5: the Spread pick has its own group, "Spread" — 't|spread' — where it sat under "Who wins", 't|win')
  check('every group heading folds (data-act "cat"), keyed by team / prop and the group: spread, points, halves, team numbers', JSON.stringify(heads.map(x => x[0])) === JSON.stringify(['t|spread', 't|total', 't|part', 't|count']) && heads.every(x => x[1] === 'true'), heads);
  check('…each group\'s cards inside its own box, under its heading', (h0.match(/<div class="catg">/g) || []).length === 4 && /class="catb"><div class="row" data-fl="Over 88\.5">/.test(h0), h0.slice(0, 400));
  check('a tap shuts "Halves & quarters" — kept in storage', X.catToggle('t|part') === true && JSON.stringify(store.catShut) === JSON.stringify(['t|part']));
  const h1 = X.groupHtml(items, false, 'nba', row);
  check('…drawn shut on the next draw (and on any game: the key has no game in it), its count still showing', /<div class="catg shut"><div class="cat" data-act="cat" data-k="t\|part"[^>]*aria-expanded="false"/.test(h1) && (h1.match(/catg shut/g) || []).length === 1, h1);
  const hs = X.groupHtml([T('1st Half Total', 'Under 2.5', { counts: 'score' }), T('Total Goals', 'Under 3.5', { counts: 'score' })], false, 'soccer', row);
  check('…every sport: soccer\'s "Halves" is the same group, shut too', /<div class="catg shut"><div class="cat"[^>]*data-k="t\|part"[^>]*>.*Halves/.test(hs), hs.slice(0, 300));
  check('a second tap opens it again', X.catToggle('t|part') === false && !/catg shut/.test(X.groupHtml(items, false, 'nba', row)));
  const P = (player, market) => ({ t: { player, market, pick: 'over', line: 4.5, confidence: 70 } });
  X.catToggle('p|p:rebounds');
  const hp = X.groupHtml([P('A', 'Points'), P('B', 'Points'), P('C', 'Rebounds')], true, 'nba', x => `<div class="row">${x.t.player}</div>`);
  check('props by their stat: "Rebounds" shut on its own, "Points" open', /<div class="catg shut"><div class="cat"[^>]*data-k="p\|p:rebounds"/.test(hp) && /<div class="catg"><div class="cat"[^>]*data-k="p\|p:points"/.test(hp), hp.slice(0, 400));
  check('one group only: no heading, as before', !/data-act="cat"/.test(X.groupHtml([P('A', 'Points')], true, 'nba', x => `<div class="row">${x.t.player}</div>`)));
  // 1.58.5 folded "Rarely miss" the same way (its own key, p|sure). The user, Dec 17 2026: "i think rarely miss section needs to be removed"
  //   — asked, "In the lists, not legs": 1.69.0 has no such section, its lines are in their own groups (tests/v169b_unit.js).
  check('1.69.0: no "Rarely miss" section to fold (the user: "i think rarely miss section needs to be removed")', !/(?:function |const )sureHtml\b/.test(SRC) && !/Rarely miss ·/.test(SRC));
  check('a broken store reads as nothing shut', (() => { const Y = load0(['catShut'], { catShut: 'x' }, { file: FILE }); return Y.catShut().size === 1; })() && (() => { const Y = load0(['catShut'], { catShut: null }, { file: FILE }); return Y.catShut().size === 0; })());
});
part('the tap and the look', () => {
  const a = SRC.indexOf('function onClick'), body = SRC.slice(a, a + 60000);
  check('the tap folds in place (no re-draw: the ticking lines and the scroll stay) and stores it', /a === 'cat'\) \{[^]*?catToggle\(t\.dataset\.k[^]*?classList\.toggle\('shut', shut\)/.test(body));
  check('shut: its cards are hidden, the arrow turns, "tap to show" beside the count', /\.catg\.shut > \.catb \{ display: none; \}/.test(SRC) && /\.catg\.shut > \.cat \.cv::before \{ transform: rotate\(-90deg\); \}/.test(SRC) && /content: 'tap to show · '/.test(SRC));
  check('the first heading keeps its small top margin (it is the first in its box now, not the list\'s)', /\.catg:first-child > \.cat \{ margin-top: 4px; \}/.test(SRC) && !/\.cat:first-child \{/.test(SRC));
});

// ── Wait for the drop, shown better ─────────────────────────────────────────────────────────────────────────────────────────────────
part('Wait for the drop on top', () => {
  if (!has('scalpCallHtml')) { check('1.58.5: the strip on top of Team picks (scalpCallHtml)', false, 'none'); return; }
  const NAMES = ['trackPick', 'cur', 'view', 'fracLeftRaw', 'goalCurve', 'settings', 'tagBets', 'liveOf', 'isLive', 'totBar', 'bandOf', 'scalpOf', 'lineBar', 'genLines', 'genPred', 'sgpBuild', 'clearNow', 'totSide', 'clearsBand', 'totRow', 'scalpPlan', 'planTxt', 'rangeRule', 'asShown', 'supportOf', 'needsGoal', 'lbBuild', 'momentGame', 'rangeCheck', 'numsBand', 'scalpHtml', 'scalpCallHtml', 'sorted', 'calmOf',
    'clearMemo: () => { lbMemo = null; }'];
  const X = load0(NAMES, { settings: { minConf: 60, learn: true } }, { file: FILE }); X.F = require('./_sgp_fx')(X, 60); const tp = X.F.tp;
  const f = X.F.FX.soccer(); f.ppts = { away: 1.05, home: 0.9 }; f.team_picks = [tp('Total Goals', 'Under 2.5', 'game', 70) /* (1.84.16: his Under 3.5 at 88% is a pick now — the range is no gate, the owner's "Yes to all eight"; a total that waits is one under 75%) */, tp('Double Chance', 'FUL or Draw', 'FUL', 70)]; f.props = [];
  const m = X.F.moment(f, null); X.tagBets(m.pred, m.rec.names, 'soccer');
  const rec = { ...m.rec, at: Date.now() - 2 * 3600e3, ver: '1.58.4', kind: 'pre', bar: 60, tb: 85, pred: { ...m.pred, summary: 's' } };
  const at = (min, a, h) => ({ id: 7, sport: 'soccer', status: min ? 'inprogress' : 'scheduled', isClosed: false, period: min < 45 ? 1 : 2, periodName: min < 45 ? '1st Half' : '2nd Half', timeRemainingMinutes: min, timeRemainingSeconds: 0, awayTeamId: 1, homeTeamId: 2, awayTeam: { key: 'FUL' }, homeTeam: { key: 'TOT' }, seasonType: 'regular', awayTeamScore: a, homeTeamScore: h });
  const g0 = X.momentGame(rec, at(0, 0, 0)); const band = (t, alt) => X.numsBand(X.trackPick({ ...t, promoted: !!alt }, false, rec, g0, null));
  X.rangeCheck(rec.pred, 60, band, (t, ip, alt) => X.supportOf(t, ip, alt, rec, g0, null), (t, ip, alt) => X.needsGoal({ ...t, promoted: !!alt }, ip, rec, g0, null));
  Object.assign(X.cur, { data: rec, preds: { pre: rec, live: null, half: null, live2: null }, game: at(5, 0, 0), sport: 'soccer', phase: 'done', key: 'soccer:7', liveBox: null }); X.view.lmode = ''; X.clearMemo();
  const B = X.lbBuild(false), list = X.scalpHtml(rec, B), strip = X.scalpCallHtml();
  check('the list: amber, its heading with a count ("⏳ Wait for the drop · 1"), the rows before the explanation', /<div class="watch scalp"><div class="h">⏳ Wait for the drop · 1 ·/.test(list) && list.indexOf('class="wrow"') < list.indexOf('A total is a pick only at'), list.slice(0, 300));
  check('…the line to wait for picked out (wto) — or the scalp\'s next goal', /class="wto"|Scalp: /.test(list));
  check('the strip on top: what waits, its chance now and the condition with its own (1.84.27) — a tap goes to the list', /data-act="toScalp"/.test(strip) && /⏳ Wait for the drop · 1/.test(plain(strip)) && /Under 2\.5 \d+%/.test(plain(strip)) && /Under 2\.5 \d+% → 85% if no goal by \d+' \(about \d in 10\)/.test(plain(strip)) && /see why ↓/.test(plain(strip)), plain(strip));
  const fin = { ...at(90, 3, 1), status: 'final', isClosed: true }; X.cur.game = fin; X.clearMemo();
  X.scalpHtml(rec, X.lbBuild(false));
  check('after the final: no strip (the totals that waited are listed as before, nothing to wait for)', X.scalpCallHtml() === '');
  check('nothing waiting: no strip', (X.scalpHtml(null), X.scalpCallHtml() === ''));
  const tb = SRC.slice(SRC.indexOf("if (view.tab === 'team' && LB)"), SRC.indexOf("} else if (view.tab === 'sgp')"));
  check('the strip leads both Team picks views (the Live list and a reading\'s own cards), never while finding', /scC = FQ \? '' : scalpCallHtml\(\)/.test(tb) && /\+ scC \+ (?:\(FQ \? '' : prdBoxHtml\(r\)(?:\s*\/\*[^*]*\*\/)?\s*\) \+ )?(?:\(FQ \? '' : '<div class="flipa"><\/div>'\) \+ )?lbHtml\(false/.test(tb) /* (1.70.12 (p) put the Periods box between the strip (scC) and the slide's anchor (.flipa) on the Live list — fix round 6 (S-2) moved this pin: strip, box, anchor, in that order; the reading's own cards have no [data-fl] row to slide, and keep strip then anchor) */ && /scalpSum = null;[^]*if \(!FQ\) body = scalpCallHtml\(\) \+ (?:'<div class="flipa"><\/div>' \+ )?body;/.test(tb));
});
// ── the review of this change ───────────────────────────────────────────────────────────────────────────────────────────────────────
part('the review', () => {
  const store = { settings: { minConf: 60 }, catShut: ['t|count'] };
  const X = load0(['groupHtml', 'findQuery', 'setFind: q => { findQ = q ? findQuery(q) : null; }'], store, { file: FILE });
  const T = (market, pick, extra = {}) => ({ t: { market, pick, confidence: 70, team: 'game', ...extra } });
  const items = [T('Total Points', 'Over 215.5', { counts: 'score' }), T('Total Rebounds', 'Over 88.5', { counts: 'rebounds' })], row = x => `<div class="row">${x.t.pick}</div>`;
  check('(review) "Team numbers" shut: drawn shut', /catg shut/.test(X.groupHtml(items, false, 'nba', row)));
  X.setFind('rebounds');
  check('(review) …while the find box searches, every group is open — a match is never hidden in a shut group', !/catg shut/.test(X.groupHtml(items, false, 'nba', row)));
  X.setFind(null);
  check('(review) the slide reads where the list starts under the strip (.flipa, drawn in both Team picks views), so the strip growing or going never slides each card', /m\.anchorA = fa \? fa\.getBoundingClientRect\(\)\.top : null/.test(SRC) && /const sh = m\.anchorA != null && fa \? fa\.getBoundingClientRect\(\)\.top - m\.anchorA/.test(SRC) && /\+ scC \+ \(FQ \? '' : prdBoxHtml\(r\)(?:\s*\/\*[^*]*\*\/)?\s*\) \+ \(FQ \? '' : '<div class="flipa"><\/div>'\) \+ lbHtml/.test(SRC) /* (fix round 6, S-2: the Periods box between the strip and the anchor — 1.70.12 (p)) */ && /scalpCallHtml\(\) \+ '<div class="flipa"><\/div>' \+ body/.test(SRC));
  check('(review) the first row under the list\'s heading has no line above it (a rule that matches)', /\.watch\.scalp > \.h \+ \.wrow \{ border-top: 0; \}/.test(SRC) && !/\.wrow:first-of-type/.test(SRC));
  // (review, 1.58.5) "Rarely miss" shut read "tap to show" with no dangling "·" — the section is gone in 1.69.0 (the user's wish), so nothing to check.
  check('(review) after the final, "Totals that were not picks" is no amber box — nothing waits', /<div class="watch scalp done"><div class="h">Totals that were not picks/.test(SRC) && /\.watch\.scalp:not\(\.done\) \{ border:/.test(SRC));
  const ch = fs.readFileSync(path.join(__dirname, 'chase.js'), 'utf8');
  check('(review) tests/chase.js counts the cards inside their groups too (its "not shown as a pick" check read none)', /all\('\.body > \.row, \.body \.catb > \.row'\)/.test(ch));
});
console.log(`${n} checks, ${bad} wrong`);
process.exit(bad ? 1 : 0);
