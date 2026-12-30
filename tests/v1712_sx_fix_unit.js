// 1.71.2 — the stat explorer's second critique (54 findings on 1.71.1; the owner, Dec 21 2026: "Fix all 54"). One check or more a finding,
// each wrong on 1.71.1 (`git show b36bdbb:real-predictor.user.js > /tmp/b.js`, then RP_FILE=/tmp/b.js), but those marked (guard). What only a
// browser shows — the answer kept on screen, the sideways scroll, the log's edge, a narrow phone — is tests/v1712_sx.js's.
// (1.71.3: the page laid out anew after the third critique — tests/v1713_sx_page_unit.js —, so the markup many of these read moved: the filters
// are lists, a split a row with a bar, the reading a tile that always says its own card's bet. Each such check says so; what it checks stands.)
const fs = require('fs'), path = require('path');
const { load, check, done, hasName } = require('./_script');
const FILE = process.env.RP_FILE || path.join(__dirname, '..', 'real-predictor.user.js');
const SRC = fs.readFileSync(FILE, 'utf8');
const T = (what, f) => { let r; try { r = f(); } catch (e) { r = [false, 'threw: ' + (e && e.stack ? e.stack.split('\n').slice(0, 3).join(' | ') : e)]; } check(what, !!r[0], r[1]); };
const has = n => /\(/.test(n) || hasName(SRC)(n.replace(/^~/, ''));
const SPI = /<svg class="spi"[\s\S]*?<\/svg>/g; // (feedback batch, Dec 27 2026: a small drawing of the sport stands before these words)
const txt = h => String(h || '').replace(/<[^>]+>/g, ' ').replace(/&#39;|&apos;/g, "'").replace(/&gt;/g, '>').replace(/&amp;/g, '&').replace(/\s+/g, ' ').trim();
const LOOK = /\bundefined\b|\bNaN\b|\[object Object\]|\bnull%/;
const a0 = SRC.indexOf('const CSS = `'), CSS = a0 > 0 ? SRC.slice(a0, SRC.indexOf('\n  `;', a0)) : '';
const rules = []; { const re = /([^{}]+)\{([^{}]*)\}/g; let m; while ((m = re.exec(CSS))) rules.push([m[1].replace(/\/\*[\s\S]*?\*\//g, '').trim().replace(/\s+/g, ' '), m[2]]); }
const rule = sel => rules.filter(([s]) => s === sel).map(([, b]) => b).join(';');

function box(html) { return { querySelector: () => null, querySelectorAll: () => [], contains: () => false, innerHTML: html }; }
function mkBody() {
  const b = { _h: '', scrollTop: 0, style: {} };
  Object.defineProperty(b, 'innerHTML', { get() { return this._h; }, set(v) { this._h = String(v); } });
  b.querySelector = sel => { const m = /\[data-view="([^"]+)"\]/.exec(sel); return m && b._h.startsWith(`<div data-view="${m[1]}"`) ? box(b._h) : null; };
  b.querySelectorAll = () => []; return b;
}
const st0 = () => ({ display: 'none' });
const mkUi = () => ({ head: { innerHTML: '', querySelector: () => null }, body: mkBody(), gl: { style: st0() }, wbar: { style: st0() }, sxBar: { style: st0() }, sxIn: { value: '' }, find: null });
const ENGN = ['sxResolve', 'sxStatOf', 'sxStats', 'sxQuick', 'sxSearch', 'sxEnt', 'sxSeries', 'sxCalc', 'sxSnaps', 'sxTeammates', 'sxMatch', 'sxRecentAdd', 'sxTonight'].filter(n => new RegExp(`function ${n}\\b`).test(SRC));
const NAMES = ['view', 'cur', 'render', 'sxBarsSvg', 'sxKpiHtml', '~sxAvgHtml', '~sxAnsHtml', '~sxReadHtml', '~sxBase', '~sxPct', '~sxTally', '~sxNmS', '~sxMarW', '~sxOther', '~sxLogCue', '~confClass', '~sxRankDir', 'sxSearchHtml', 'sxDetailHtml', 'sxHeadHtml', 'sxModel', 'sxSnapHtml', 'sxLineHtml', 'sxFiltHtml', 'sxSplitHtml',
  'sxMatchHtml', 'sxChartHtml', 'sxStripHtml', 'sxLogHtml', 'sxDraw', 'sxSig', 'sxAct', 'sxStart', 'sxGo', 'sxBlank', 'sxLineType', '~SX_LOG_N', '~chipKeyHtml', 'setUi(v) { ui = v; }', 'setPh(v) { phoneIs = v; }', 'setRoot(v) { root = v; }', 'errSet(p, t) { sxErr.set(p, t); sxVer++; }', 'errClear() { sxErr.clear(); sxVer++; }', 'errOld(p) { sxErr.set(p, Date.now() - 90000); }',
  ...ENGN.map(n => `real_${n}() { return ${n}; }`), `setEng(o) { ${ENGN.map(n => `if (o.${n}) ${n} = o.${n};`).join(' ')} }`];
const timers = [];
const S = load(NAMES.filter(has), {}, { file: FILE, win: { innerWidth: 1280 }, setTimeout: (f, ms) => { timers.push([f, ms]); return timers.length; } });
const REAL = Object.fromEntries(ENGN.map(n => [n, S[`real_${n}`]()]));

const GAME = { id: 77, sport: 'nba', status: 'live', awayTeamId: 901, homeTeamId: 902, awayTeam: { key: 'RIV', name: 'Comets' }, homeTeam: { key: 'LKP', name: 'Owls' }, awayTeamScore: 81, homeTeamScore: 77 };
const G = (i, v, o = {}) => ({ gid: 100 + i, t: 1e12 - i * 864e5, d: `12/${20 - i}`, at: i % 2 ? '@' : 'vs', opp: ['BEL', 'RIV', 'SNC'][i % 3], oppTid: [903, 901, 904][i % 3], home: !(i % 2), sc: '110-104', wl: 'W', min: `${30 + i}m`, v, ax: false, vol: [['FGA', 25], ['3PA', 10]], box: [['MIN', 30 + i], ['PTS', v], ['REB', 7], ['FG', '12/25'], ['3FG', '4/10']], sea: 2026, post: false, ...o });
const PTS = { key: 'pts', label: 'Points', short: 'PTS', mk: 'Points', step: 1, kind: 'n', parts: ['q1', 'h1'] }, PA = { key: 'pa', label: 'Pts + Ast', short: 'P+A', mk: 'Pts + Ast', step: 1, kind: 'n', parts: ['q1'] }, DD = { key: 'dd', label: 'Double-double', short: 'DD', mk: 'Double Double', step: 1, kind: 'bin', parts: [] };
const TOT = { key: 'tot', label: 'Total points', short: 'TOTAL', mk: 'Total Points', step: 1, kind: 'n', parts: ['q1'], src: 'sc' }, MAR = { key: 'mar', label: 'Margin', short: 'MARGIN', mk: 'Spread', step: 0.5, kind: 'spread', parts: ['q1'], src: 'sc' };
const TP = { key: 'pts', label: 'Points', short: 'PTS', mk: 'Points', step: 1, kind: 'n', parts: [], src: 'sc' };
const REC = { sport: 'nba', id: 77, label: 'RIV @ LKP', names: { a: ['RIV', 'Comets'], h: ['LKP', 'Owls'] }, pred: { player_props: [], team_picks: [] } };
let GS = [];
const BASE = {
  sxStats: (sp, k, lens) => (k === 't' ? (lens === 'game' ? [TOT, MAR] : [TP]) : [PTS, PA, DD]),
  sxStatOf: (sp, k, mk) => { const s = String(mk).toLowerCase(), part = /1st quarter/.test(s) ? 'q1' : 'full'; return /spread/.test(s) ? { stat: 'mar', part, lens: 'game' } : k === 't' && /total/.test(s) ? { stat: 'tot', part, lens: 'game' } : /ast/.test(s) ? { stat: 'pa', part } : /point/.test(s) ? { stat: 'pts', part } : null; },
  sxResolve: (t, rec, kind) => (kind === 'p' ? { k: 'p', sp: 'nba', id: 101, n: t.player, key: 'LKP', tid: 902 } : /LKP|Owls/.test(t.team) ? { k: 't', sp: 'nba', id: 902, n: 'Owls', key: 'LKP' } : /RIV|Comets/.test(t.team) ? { k: 't', sp: 'nba', id: 901, n: 'Comets', key: 'RIV' } : null),
  sxEnt: sel => ({ st: 'ok', card: { n: sel.n, key: sel.key, team: { id: sel.tid || sel.id, key: sel.key, name: sel.n }, pos: '', status: '', rec: '', rank: '', next: { txt: 'LKP vs RIV · Mon 10:52 PM', gid: 77, oppTid: String(sel.id) === '901' ? 902 : 901 } } }),
  sxSeries: () => ({ st: 'ok', games: GS, have: GS.length, want: GS.length, busy: 0, cap: 0, note: '', unit: 'PTS', side: 'o', kind: 'n' }),
  sxCalc: REAL.sxCalc, sxSnaps: () => [], sxQuick: () => ({ game: null, recent: [] }), sxSearch: () => ({ busy: false, items: [], note: '', remote: true }), sxTeammates: () => ({ st: 'ok', list: [] }), sxMatch: () => ({ st: 'ok', rows: [], src: '' }), sxRecentAdd: () => {}, sxTonight: () => null,
};
const SEL = { k: 'p', sp: 'nba', id: 101, n: 'Isaac Jansen', key: 'LKP', tid: 902 }, OWLS = { k: 't', sp: 'nba', id: 902, n: 'Owls', key: 'LKP' };
Object.assign(S.cur, { game: GAME, sport: 'nba', key: 'nba:77', data: REC, phase: 'done', preds: { pre: REC } });
Object.assign(S.view, { open: true, tab: 'props', which: 'pre', sx: null });
S.setUi(mkUi());
/** The page on made-up games: q over the blank state, eng over the stand-ins → { m, h: the page, t: its words, r: one region's html }. */
function page(q = {}, games, eng = {}) {
  if (games) GS = games; S.setEng({ ...BASE, ...eng });
  S.view.sx = { ...S.sxBlank(), mode: (q.sel || SEL).k, sel: SEL, stat: 'pts', back: {}, ...q };
  const m = S.sxModel(), h = S.sxDetailHtml(m);
  return { m, h, t: txt(h), r: K => (K === 'ch' ? ['ch', 'cp'] : [K]).map(k => (h.split(/<div data-sxp="/).find(x => x.startsWith(`${k}">`)) || '').slice(k.length + 2)).join('') /* (feedback batch, Dec 27 2026: the chart's caption is a part of its own, `cp`, after the supporting stats) */ };
}
const tile = (h, v) => { const m = new RegExp(`<button[^>]*data-v="${v}"[^>]*><i>([^<]*)</i><b(?: class="([^"]*)")?>([^<]*)</b>(?:<small>([^<]*)</small>)?`).exec(h); return m ? { lab: m[1], cls: m[2] || '', big: m[3], small: m[4] || '' } : null; }; // (1.74.0: under 5 decided the count alone, no per cent under it)
// (1.71.3: a split's cell is a row — "Season", its average, its record, its rate as a bar —, named in plain case)
const cellOf = (h, l) => { const m = new RegExp(`<i>${l}</i><b[^>]*>([^<]*)</b>(?:<small>([^<]*)</small>)?`, 'i').exec(h); return m ? `${m[1]}${m[2] != null ? ` ${m[2]}` : ''}` : null; };
const seq = (n, f, o) => Array.from({ length: n }, (_, i) => G(i, f(i), typeof o === 'function' ? o(i) : o));

// ======== the wrong numbers
{
  const L = seq(20, i => (i < 10 ? 30 : 20)), P = page({ stat: 'pts', line: 24.5 }, L), sp = P.r('sp');
  T('F1. Splits\' numbers are every game\'s (their median 25), not the chosen window\'s (the last 10\'s 30); 1.74.0, #50: the whole sample, the last 5 and 10 are the tray\'s alone', () => [cellOf(sp, 'MEDIAN') === '25 · 20 games' && !/<i>(All|Season|Last \d+)</i.test(sp) && tile(P.h, 'szn').small === '10/20', txt(sp)]);
}
{
  // 15 games: 4 double-doubles, two of them in the last 10
  const L = seq(15, i => ([1, 3, 11, 13].includes(i) ? 1 : 0)), n = page({ stat: 'dd', side: 'u', sideX: true /* (1.74.0, #102: No by a tap) */ }, L), y = page({ stat: 'dd', side: 'o' }, L);
  // (1.71.3, F37: a third RATE tile under the chart said the tray's number again — gone)
  T('F2. a yes / no stat with No picked: the tile and Splits both count No (80% of the last 10; 73% of 15)', () => [tile(n.h, 'l10').big === '80%' && !/<i>RATE</.test(n.h) && tile(n.h, 'szn').big === '73%' && tile(n.h, 'szn').small === '11/15' && cellOf(n.r('sp'), 'HOME') === '100% 8/8' /* (1.74.0, #50: Home and Away only) */, txt(n.r('kp') + n.r('av') + n.r('sp'))]);
  // (…"in every place": the tray, the splits, and a bar as long as it says)
  T('F3. …each percent worked out from its counts, rounded once: 4 of 15 is 27% in every place (it was 30% in RATE)', () => [tile(y.h, 'szn').big === '27%' && tile(y.h, 'szn').small === '4/15' && cellOf(y.r('sp'), 'AWAY') === '57% 4/7' && /style="width:57%"/.test(y.r('sp')) /* (1.74.0, #50) */, txt(y.r('sp'))]);
}
{
  const P = page({ line: 24.5, opp: 'h2h', venue: 'home', wo: { id: 7, n: 'Kofi Duarte', on: 'with' } }, [G(1, 30, { home: true })]);
  T('F4. the filters on are removable chips over the tiles', () => { const an = P.r('an'); return [['vs RIV', 'At home', 'With K. Duarte'].every(x => an.includes(`>${x} ×</button>`)) && /data-act="sxOpp" data-v="all"/.test(an) && /data-act="sxVenue" data-v="all"/.test(an) && /data-act="sxWo" data-v="x"/.test(an), txt(an)]; });
  const V = page({ line: 24.5, venue: 'home' }, seq(8, i => 20 + i * 2, { home: true })), k = V.r('kp');
  // (1.71.3's second review, 26: left out of the tray — it was drawn off, "— of 8")
  T('F4b. a window longer than the sample is not offered (L10 of 8 home games), and the whole sample says what it is: ALL, 5 of 8, not SZN', () => [!/<i>L(10|15|20)</.test(k) && !/disabled/.test(k) && tile(k, 'szn').lab === 'ALL' && tile(k, 'szn').small === '5/8' /* (1.74.0, #106: how many stands under it — "ALL 164" ran over the tile beside it) */ && tile(k, 'l5').big === '40%', txt(k)]);
  const H = page({ line: 24.5, opp: 'h2h' }, null, { sxSeries: (s, q) => ({ st: 'ok', games: q.opp === 'h2h' ? [G(1, 30), G(4, 20)] : seq(20, i => 20 + i % 10), busy: 0, cap: 0, note: '' }) });
  T('F4c. H2H on: the other windows still say every opponent\'s record — what a tap brings back — and are never a dead end', () => { const x = tile(H.r('kp'), 'l10'); return [x && x.big === '50%' && x.small === '5/10' && !/<button disabled/.test(H.r('kp')) && tile(H.r('kp'), 'h2h').big === '50%' && tile(H.r('kp'), 'h2h').small === '1/2' /* (feedback batch, Dec 27 2026: the H2H tile as L5's and L10's, the rate big and the count under it) */, txt(H.r('kp'))]; });
}
{
  const L = seq(34, i => (i < 22 ? (i % 2 ? 20 : 30) : i < 25 ? 30 : 20), i => ({ sea: i < 22 ? 2026 : 2025, d: `1/${1 + i % 28}` })), P = page({ line: 24.5, sea: 'both', win: 'szn' }, L);
  T('F5. both seasons, the whole sample picked: the tile counts what the chart draws — BOTH (1.73.0; ALL 34 before), 14 of 34 = 41%', () => { const x = tile(P.r('kp'), 'szn'); return [x.lab === 'BOTH' && x.big === '41%' && x.small === '14/34' && P.m.cg.length === 34, JSON.stringify(x)]; });
}
{
  const go = (t, pk) => { S.setEng(BASE); S.view.sx = null; S.sxGo({ t, rec: REC, kind: 't', pk }); return S.view.sx; };
  T('F6. a safer spread on the other side opens the side its words name: "RIV +10.5" on an LKP pick is the Comets\' page at +10.5, the projection turned round', () => { const q = go({ market: 'Spread', team: 'LKP', pick: 'LKP -3.5', projection: 5.2, confidence: 66, alt_pick: 'RIV +10.5', alt_confidence: 90 }, 'RIV +10.5'); return [q.sel.id === 901 && q.line === 10.5 && q.from.proj === -5.2 && q.from.opp === 902, JSON.stringify({ sel: q.sel, line: q.line, from: q.from })]; });
  T('F7. a game\'s total opens the home side\'s Game page on that stat, line and side — never an empty search', () => { const q = go({ market: 'Total Points', team: 'game', pick: 'Over 199.5', projection: 227.8, confidence: 92 }, 'Over 199.5'); return [q.mode === 't' && q.sel.id === 902 && q.lens === 'game' && q.stat === 'tot' && q.line === 199.5 && q.side === 'o' && q.from.conf === 92, JSON.stringify({ mode: q.mode, sel: q.sel, stat: q.stat, line: q.line })]; });
  T('F7b. …a quarter\'s total its part too', () => { const q = go({ market: '1st Quarter Total Points', team: 'game', pick: 'Under 67.5' }, 'Under 67.5'); return [q.sel && q.sel.id === 902 && q.part === 'q1' && q.line === 67.5 && q.side === 'u', JSON.stringify({ part: q.part, line: q.line })]; });
}
{
  const vals = [34, 39, 34, 28, 33, 38, 29, 22, 39, 33], L = seq(22, i => (i < 10 ? vals[i] : i % 3 ? 30 : 35)), P = page({ stat: 'pa', line: 32.5, side: 'u' }, L);
  T('F8. the answer in one sentence over the tiles: "Under 32.5 P+A: 3 of last 10", then the state of the moments\' own read (1.84.2: it reads by itself, so the line says that and no longer names the card a second time; 1.78.0: the tap that read it)', () => [(x => /<b>Under 32\.5 P\+A: 3 of last 10<\/b>/.test(x) && /Reading the plays of \d+ games…/.test(x) && !/When it was lost|data-act="sxWh"/.test(x) && !/this season/.test(x) && /11\/22/.test(P.r('kp')))(P.r('an').replace(/\u00a0/g, ' ')) /* (1.71.3: a count's words joined, so "3 of last" and "10" never part at a line's end) */ && P.h.indexOf('data-sxp="an"') < P.h.indexOf('data-sxp="kp"'), txt(P.r('an'))]);
  T('F8b. …the page\'s largest type (19 px, the tiles 15–16)', () => [/font-size:19px/.test(rule('.sxan b')), rule('.sxan b')]);
}
// ======== the tiles
{
  const P = page({ line: 24.5 }, [G(0, 30)]), k = P.r('kp');
  T('F9. under 5 games decided the count stands under the rate, whose colour is that of every rate (1.87.0, the owner: "color coded like it is for l10 etc always")', () => { const x = tile(k, 'szn'); return [x.big === '100%' && x.small === '1/1' && x.cls === 'g-a' /* (feedback batch, Dec 27 2026: the H2H tile as L5's and L10's, the rate big and the count under it) */, JSON.stringify(x)]; });
  const W = page({ line: 33, side: 'u' }, [33, 30, 40, 33, 29, 31, 35, 36, 20, 21].map((v, i) => G(i, v))), w = W.r('kp');
  // (1.77.0's review, moved: a number's record is said over–under–pushed, by the side picked: "won–lost" beside it read as the side's own)
  T('F10. a push neither won nor lost: Under 33 over 33, 30, 40, 33, 29 is 2–1–2 (67% of the 3 decided), and the answer says so', () => { const x = tile(w, 'l5'), z = tile(w, 'l10'); return [x.big === '67%' && x.small === '2–1–2' && x.cls === 'g-d' /* (1.77.0's design audit: a window of five in the others' form, its rate in its own colour since 1.87.0 — the bare count stood there alone) */ && z.big === '63%' && z.small === '5–3–2' && /5–3–2 in the last 10/.test(txt(W.r('an'))) && /under–over–pushed/.test(txt(W.r('an'))), JSON.stringify([x, z, txt(W.r('an'))])]; });
  const cc = v => S.confClass(v), C = page({ line: 24.5 }, seq(22, i => (i % 11 < 8 ? 30 : 20)));
  T('F14. the rates in the pick cards\' own colours (73% is the card\'s 73%)', () => { const x = tile(C.r('kp'), 'szn'); return [x.big === '73%' && x.cls === cc(73) && tile(C.r('kp'), 'l5').cls === cc(100), JSON.stringify(x)]; });
}
{
  const L = seq(22, i => (i < 10 ? (i % 2 ? 9 : 4) : null)), E = { sxSeries: () => ({ st: 'ok', games: L, have: 10, want: 10, busy: 0, cap: 10, note: '1Q from Real\'s play-by-play of the last 10 games' }) }, P = page({ part: 'q1', line: 6.5, win: 'l15' }, L, E);
  T('F11. a period read for the newest 10 of 22: the season tile has the rate of those ten with a + (1.87.2; ＋12 before), L15 and L20 say how many more they need, the chart and the log of those 10 alone', () => { const k = P.r('kp'); return [/<i>SZN<\/i><b class="g-[a-f]">50%<\/b><small>5\/10\+</.test(k) && /<i>L15<\/i><b>＋5<\/b><small>games</.test(k) /* (…and in words that say a tap adds them) */ && !/10 READ/.test(k) && P.m.cg.length === 10 && (P.r('ch').match(/<rect class="hit"/g) || []).length === 10 /* (1.71.3: the supporting stats have a chart too) */ && /the last 10 of 22/i.test(txt(P.r('lg'))) && (P.h.match(/<tr [^>]*data-act="sxBar"/g) || []).length === 10, txt(k)]; });
  const B = page({ part: 'q1', line: 6.5 }, L, { sxSeries: () => ({ st: 'ok', games: L.map((g, i) => (i < 4 ? g : { ...g, v: null, pd: 1 })), have: 4, want: 10, busy: 6, cap: 10, note: '' }) }); // (pd — 1.74.0, #86: the engine marks the ones still being read; a game with no number at all takes no place in a window)
  T('F11b. while they are read: no rate coloured, the answer says how far, the ones to come grey bars', () => [!/class="g-/.test(B.r('kp')) && /reading 4 of 10 games/.test(txt(B.r('an'))) && (B.h.match(/<rect class="bk"/g) || []).length === 6 && !/>–<\/text>/.test(B.h), txt(B.r('an'))]);
}
// ======== the line and its chips
{
  let blurred = 0; const fld = { dataset: { sxl: '' }, blur() { blurred++; } };
  T('F12. another stat tapped with the cursor in the line\'s field: the field is left first', () => { page({}, seq(12, i => 20 + i)); S.setRoot({ activeElement: fld, querySelector: () => null }); S.sxAct('sxStat', { dataset: { v: 'dd' } }); const a = blurred; S.sxAct('sxSide', { dataset: { v: 'u' } }); S.setRoot(null); return [a === 1 && blurred === 1, `${a} ${blurred}`]; });
  S.setEng(BASE);
  const sn = REAL.sxSnaps(SEL, { stat: 'pts', part: 'full', from: { mk: 'Points', st: 'pts', line: 32.5, proj: 24.8 } }, seq(22, i => (i < 10 ? [34, 39, 34, 28, 33, 38, 29, 22, 39, 33][i] : 32)));
  T('F13. the chips: the last 10\'s average as it is ("Avg L10 32.9", not its median 33.5), and none that sets a line another sets', () => { const l = sn.find(x => x.k === 'l10'); return [(!l || (l.label === 'Avg L10' && Math.abs(l.x - 32.9) < 1e-9)) && new Set(sn.map(x => x.v)).size === sn.length, JSON.stringify(sn)]; });
  T('F13b. …the average\'s chip says its own number, a tap its half step', () => { const s2 = REAL.sxSnaps(SEL, { stat: 'pts', part: 'full' }, seq(22, i => (i < 10 ? [34, 39, 34, 28, 33, 38, 29, 22, 39, 33][i] : 26))), h = S.sxSnapHtml({ kind: 'n', snaps: [{ k: 'posted', label: 'Card', v: 20 }, ...s2] /* (1.74.0: averages alone are no row) */, line: 20, have: 22, q: {} }); return [/data-v="32\.5"[^>]*>Avg L10 32\.9</.test(h) && /Avg SZN/.test(h), txt(h)]; });
  T('F17. the card\'s own line is "Card", never "Posted"', () => { const p = sn.find(x => x.k === 'posted'); return [p && p.label === 'Card' && p.v === 32.5, JSON.stringify(p)]; });
}
{
  const c = { avg: 21.1, med: 21, diff: 0.2, sd: 6, strk: { n: 1, side: 'o' }, w: {} }, o = { kind: 'n', side: 'u', rec: { h: 5, m: 5, p: 0, n: 10 } };
  T('F15. a gap of +0.2 and a run of 1 are not coloured; a gap of half the spread and a run of 3 are', () => { if (!S.sxAvgHtml) return [false, 'no strip of its own']; const a = S.sxAvgHtml(c, o), b = S.sxAvgHtml({ ...c, diff: 3.4, strk: { n: 3, side: 'u' } }, o); return [!/class="(hi|lo)"/.test(a) && /<b class="lo">\+3\.4</.test(b) && /<b class="hi">3 under</.test(b), txt(a)]; });
  const mg = [23, -18, 2, -35, 19, 7, -14, 28, -3, 8].map((v, i) => G(i, v)), M = page({ sel: OWLS, lens: 'game', stat: 'mar', line: -2 }, mg, { sxSnaps: () => [{ k: 'l10', label: 'Avg L10', v: -1.5, x: 1.7 }, { k: 'szn', label: 'Avg SZN', v: 2, x: -2.1 }] });
  // (1.71.3, F5 / F17: only what is a spread is written as one — the field, the answer; an average or a mark on the bars' own axis is a result, in words)
  T('F16. a margin: the field and the answer are the one spread (−2), every average and the mark on the bars in words', () => { const pill = [...M.h.matchAll(/<text class="tpt"[^>]*>([^<]*)</g)].map(m => m[1]).join(' '); return [/data-sxl value="−2"/.test(M.h) && pill === 'wins by 2' && !M.r('sn').includes('Avg') /* (1.74.0: averages alone are no row — the tiles below say them) */ && /<b[^>]*>\d+%<\/b><small>[^<]*<\/small><em>\+1\.7<\/em>/.test(M.r('kp')) /* (1.74.0, #50 / #95: the average on the tile, one line) */ && /LKP −2: would have covered/.test(M.t) && /won by 23/.test(txt(M.r('lg'))) && /LKP −2: would have covered 5–4–1 in the last 10/.test(M.t) /* (1.74.0, #54: its line was never offered in those games) */, `${pill} · ${txt(M.r('an'))} · ${txt(M.r('sn'))}`]; });
}
{
  const L = seq(12, i => [34, 39, 34, 28, 33, 38, 29, 22, 39, 33, 30, 30][i]), f = { line: 32.5, side: 'u', part: 'full', mk: 'Pts + Ast', st: 'pa', proj: 24.8, conf: 81, opp: 901, gid: 77 }, pre = g => { const was = S.cur.game; S.cur.game = { ...GAME, status: 'scheduled' }; try { return g(); } finally { S.cur.game = was; } } /* (1.83.4: before its game — on now, a number from before it is grey, with no ring) */, P = pre(() => page({ stat: 'pa', line: 32.5, side: 'u', from: f }, L)), O = pre(() => page({ stat: 'pa', line: 32.5, side: 'o', from: f }, L));
  T('F18. from a pick card: the reading\'s chance, its projection and how far that is from the last 10', () => [/The reading · Pts \+ Ast, whole game 24\.8 ▼ Under 32\.5 by 7\.7 81% last 10: 3 of 10 under · average 32\.9/.test(txt(P.r('pj'))) /* (1.83.4, moved: the strip — the number, its lean against the line in hand, the history in the games shown — in place of the tile's sentence) */, txt(P.r('pj'))]);
  // (1.71.3, F15: hiding the chance on the Over left a reading with no number and no reason; the tile names the bet the 81% is of, whatever is picked below)
  T('F18b. …the chance only as the card\'s own side\'s and line\'s: with the Over picked, "The reading: Under 32.5", 81% nowhere else (the Over is not 81%)', () => [/‹ Under 32\.5 · 81% 24\.8/.test(txt(O.r('pj'))) && !/<svg/.test(O.r('pj')) /* (1.83.4, moved: with the other side picked the bet is a small tap back, and no ring) */ && /^Over 32\.5/.test(txt(O.r('an'))) && !/81%/.test(txt(O.h.replace(O.r('pj'), ''))), txt(O.r('pj'))]);
  const N = page({ stat: 'pa', line: 32.5 }, L, { sxTonight: () => ({ v: 16, home: true, opp: 'RIV' }) });
  // (1.71.3's second review, 2: the number says what it counts)
  T('F19. a game in play: "Tonight: 16 P+A so far" and a hollow bar with its number, in no count', () => [/Tonight: 16 P\+A so far/.test(N.t) && /<rect class="bw"/.test(N.h) && />16<\/text>/.test(N.h) && />now<\/text>/.test(N.h) && tile(N.h, 'l10').small === '7/10' && /not counted/.test(N.t), txt(N.r('pj'))]);
  T('F19b. …from the box the panel already holds: his line there, nothing read', () => { if (!REAL.sxTonight) return [false, 'no sxTonight']; S.setEng({ sxStats: REAL.sxStats, sxEnt: () => ({ st: 'ok', card: null }) }); const was = S.cur.liveBox; S.cur.liveBox = [{ playerId: 101, teamId: 902, statValues: [{ label: 'PTS', value: '16' }] }]; const r = REAL.sxTonight(SEL, { stat: 'pts', part: 'full' }), q1 = REAL.sxTonight(SEL, { stat: 'pts', part: 'q1' }); S.cur.liveBox = was; return [(r === null || r.v === 16 || (r.v === null && r.un > 0)) /* (1.84.6: a box with no such column of his says so — a word in the bar's place —, it gave nothing at all) */ && q1 === null, JSON.stringify(r)]; });
}
// ======== the search
{
  const sr = (q, eng, o = {}) => { S.setEng({ ...BASE, ...eng }); S.view.sx = { ...S.sxBlank(), mode: 'search', q, back: {}, ...o }; return S.sxSearchHtml(); };
  S.setEng({ ...BASE, sxQuick: () => ({ game: { teams: [{ k: 't', sp: 'nba', id: '902', n: 'Owls', sub: 'LKP', key: 'LKP', tid: '902' }], players: [{ k: 'p', sp: 'nba', id: '101', n: 'Isaac Jansen', sub: 'F · LKP', key: 'LKP', tid: '902' }] }, recent: [] }) });
  T('F20. "owls" with Players preferred finds the Owls of this very game', () => { const r = REAL.sxSearch('owls', 'nba', 'p'); return [r.items.some(x => x.k === 't' && x.n === 'Owls'), JSON.stringify(r.items.map(x => x.n))]; });
  T('F21. Real failing is said, with Try again — never "No player matches"', () => { const h = sr('zzz', { sxSearch: () => ({ busy: false, items: [], note: '', remote: false, err: true }) }); return [/Real didn't answer\./.test(txt(h)) && /data-act="sxAgain"/.test(h) && !/matches/.test(txt(h)), txt(h).slice(-60)]; });
  T('F22. nothing typed: no sport chips, no Players | Teams (they changed nothing); nor while typing (1.74.0, #92: the Players | Teams switch is gone; 1.81.0: the sport is a word of the field)', () => { const a = sr('', {}), b = sr('ow', {}); return [!/data-act="sx(Sp|Ent)"/.test(a) && !/data-act="sx(Sp|Ent)"/.test(b) && /Owls/.test(b), '']; });
  T('F23. a way back beside the search field (1.81.0: "Cancel", after it)', () => [/<form class="sxbar" style="display:none"[^>]*>[^`]*?<input type="search" data-sx [^`]*?<button type="button" class="sxcn" data-act="sxClose">Cancel<\/button><\/form>/.test(SRC), '']);
  T('F38. a result says its team once', () => { const h = sr('mer', { sxSearch: () => ({ busy: false, items: [{ k: 'p', sp: 'nba', id: '5', n: 'Elias Mercer', sub: 'G · RIV', key: 'RIV', tid: '901' }], note: '', remote: true }) }).replace(SPI, ''); return [(/<small>(RIV[^<]*)<\/small>/.exec(h) || ['', ''])[1].split('RIV').length === 2 /* (1.81.0: "RIV · tonight @ LKP 7:30") */, h.slice(-400)]; });
}
// ======== the chart's surroundings, the filters
{
  T('F24. "Try again" only for a read of this page: another lookup\'s failure a moment ago shows none', () => { S.errSet('/players/999/sport/nba/seasonfeed?season=2025', Date.now()); const P = page({ line: 24.5 }, seq(12, i => 20 + i), { sxSeries: () => ({ st: 'ok', games: GS, have: 12, want: 12, busy: 0, cap: 0, note: '', use: new Set(['/players/101/sport/nba/seasonfeed']) }) }); S.errClear(); return [!/sxAgain/.test(P.r('ch')), txt(P.r('ch')).slice(-120)]; });
  const P = page({ line: 24.5 }, seq(22, i => 20 + (i * 7) % 13)), f = P.r('fl');
  T('F26. one place for the window: the tiles; no Window row in the filters', () => [!/Window/.test(txt(f)) && ['Venue', 'Versus', 'Season', 'Without'].every(x => txt(f).includes(x)), txt(f)]);
  T('F27. the head\'s next game is words, no tap that turns H2H on', () => [/LKP vs RIV · Mon 10:52 PM/.test(P.t) && !/data-act="sxOpp"/.test(P.r('hd')), txt(P.r('hd'))]);
  // (1.71.3: the periods are one of the filters' lists, "Period — Full")
  T('F28. the periods behind one control, no row of their own, the averages under the chart — the bars two rows higher', () => [/<select data-sxf="part"[^>]*><option value="full" selected>Full</.test(f) && !/data-act="sxPart"/.test(P.h) && !/data-sxp="pt"/.test(P.h) && P.h.indexOf('data-sxp="av"') > P.h.indexOf('data-sxp="ch"') && /<i>MEDIAN L10</.test(P.r('av')), '']);
  T('F28b. a chosen setting is a tint and a ring, not a solid blue', () => { const r = rules.filter(([s]) => /^\.sxv :is\(\.fc button\.on/.test(s)).map(x => x[1]).join(); return [/background:rgba\(91,157,255,\.17\)/.test(r) && /border-color:var\(--acc\)/.test(r), r]; });
  const L = seq(22, i => 20 + (i * 7) % 13), svg = S.sxBarsSvg(L, 24.5, { w: 366, key: 'k' }), W = +(/<svg class="sxc[^"]*" width="(\d+)"/.exec(svg) || [])[1]; // (1.71.3: thin bars' chart is "sxc sm")
  T('F29. a season\'s 22 bars, each with its number (1.84.2: 18 px a game, the older ones by a drag — they were squeezed into the column with no numbers), fewer labels, the newest one\'s among them; the line\'s number in a column of its own', () => { const d = (svg.match(/>12\/\d+<\/text>/g) || []).length; return [Math.abs(W - (4 + 22 * 18)) < 2 && (svg.match(/<rect class="hit"/g) || []).length === 22 && (svg.match(/<text class="v[ "]/g) || []).length === 22 && d < 12 && />12\/20<\/text>/.test(svg) && /class="sxcw sxs"/.test(svg) && /<svg class="sxc sxax"[\s\S]*class="tpt"/.test(svg), `${W} px, ${d} dates`]; });
  T('F29b. …no date cut off at either edge: the whole of each label inside the drawing', () => { const bad = [...svg.matchAll(/<text class="" x="([\d.]+)"[^>]*>([^<]+)</g)].filter(m => +m[1] - m[2].length * 3 < 0 || +m[1] + m[2].length * 3 > W); return [!!svg.match(/class="sxc sxax"/) && !bad.length, bad.map(m => m[2]).join()]; });
  T('F34. a teammate by his initial: "with K. Duarte" (two Duartes play)', () => { const x = page({ line: 24.5, wo: { id: 7, n: 'Kofi Duarte', on: 'with' } }, seq(8, i => 20 + i)); return [/with K\. Duarte/.test(x.t) && !/with Duarte/.test(x.t), txt(x.r('an'))]; });
  T('F43. one line under the chart: which games, which way they run, what green is — and no "The games listed"', () => { const c = page({ line: 24.5, win: 'szn' }, L), x = (c.r('ch').match(/<div class="sxcap[^>]*>[^<]*/g) || []); return [x.length === 1 && /[Tt]his season, 22 games · newest on the right(?:, \d older: (?:scroll|drag))? · (?:outlined: away · )?green: over\s24\.5/ /* (1.86.1: after "Points chart: " where another chart stands between) */ /* (1.84.2: how many stand further left) */.test(x[0].replace(/\u00a0/g, ' ')) /* (1.89.0: no line of it starts with a "·") */ /* (1.73.0: the chart's words at 12 px, 11 before — 22 bars of 366 px have room for fewer chips) */ /* (1.71.3's second review, 20: the outlined chip said once) */ && !/games listed/.test(c.t), x.join()]; });
  T('F52. what green means follows the side picked: "green: under 24.5"', () => { const c = page({ line: 24.5, side: 'u' }, L); return [/green: under 24\.5/.test(c.t), '']; });
}
{
  const none = page({ line: 24.5, opp: 'h2h' }, []), h = none.h;
  T('F33. nothing to show: no line, no −/+, no tiles; what is missing, in words, and the taps that would find it', () => [/No game vs RIV this season\./.test(none.t) && /data-act="sxSea" data-v="both">Look at both seasons</.test(h) && /data-act="sxClr"/.test(h) && !/data-sxl/.test(h) && !/data-act="sxLine"/.test(h) && !/data-act="sxWin"/.test(h) && !/0\/0/.test(none.t), none.t.slice(0, 300)]);
  const e = page({ line: 24.5 }, [], { sxSeries: () => ({ st: 'err', games: [], note: 'Real didn\'t answer' }), sxEnt: s => ({ st: 'err', why: 'Real didn\'t answer for Isaac Jansen', card: { n: s.n, key: s.key } }) });
  T('F33b. a failure: said once, with one Try again, and no dead controls', () => [(e.t.match(/didn't answer/g) || []).length === 1 && (e.h.match(/data-act="sxAgain"/g) || []).length === 1 && !/data-sxl|data-act="sxWin"/.test(e.h) && !txt(e.r('fl')), e.t]);
  S.errSet('/games/1/sport/nba/feed', Date.now());
  const p = page({ part: 'q1', line: 5.5 }, seq(10, () => null), { sxSeries: () => ({ st: 'ok', games: GS, have: 0, want: 10, busy: 0, cap: 0, note: '', use: new Set(['/games/1/sport/nba/feed']) }) }); S.errClear();
  // (1.71.3, F21: it names what failed — the quarter, not the player — and the whole game is one tap away)
  T('F33c. every game\'s read failed: said as that — never "Real gives no 1Q points"', () => [/(?:Real didn't answer|No answer) for the 1st quarter\./.test(p.t) /* (1.88.0: a part not Real's alone to say names nobody) */ && /data-act="sxAgain"/.test(p.r('ch')) && /data-act="sxPart" data-v="full"/.test(p.r('ch')) && !/gives no/.test(p.t), txt(p.r('ch'))]);
}
{
  const TM = [{ id: 7, n: 'Kofi Duarte', status: '', out: false, miss: 0, of: 22 }, { id: 8, n: 'Ruben Jansen', status: '', out: false, miss: 3, of: 22 }], P = page({ line: 24.5, wq: true }, seq(22, i => 20 + i % 9), { sxTeammates: () => ({ st: 'ok', list: TM }) }), f = P.r('tm');
  // (1.71.3, F20: the list is a card of its own under the filters, and a count says of how many games — "missed 2" once was "Without (3)")
  T('F35. the teammate list says how many each missed; one who missed none isn\'t in it (1.74.0, #34; off before)', () => [!/Kofi Duarte/.test(f) && /data-i="0"[^>]*>Ruben Jansen <span class="dim">3 of 22</.test(f) && /Games each missed/.test(txt(f)), txt(f)]);
  const W = page({ line: 24.5, wo: { id: 8, n: 'Ruben Jansen', on: 'with' } }, seq(19, i => 20 + i % 9), { sxSeries: () => ({ st: 'ok', games: GS, busy: 0, cap: 0, note: 'With Ruben Jansen: 19 games', wo: { w: 19, o: 3 } }) });
  T('F35b. picked: each of With and Without says its record (1.74.0, #32; its count before), a tap from the other', () => [/^R\. Jansen Without .*With 8 of 19$/.test(txt(W.r('tm'))) && /class="on" data-act="sxWo" data-v="with"/.test(W.r('tm')), txt(W.r('tm'))]);
  T('F35c. the count of games he missed comes from what the tab holds: his own season log, no read', () => { const fn = SRC.slice(SRC.indexOf('  function sxMissed('), SRC.indexOf('  function sxTeammates(')); return [fn.length > 40 && !/sxGet\(|realGet|bgGet/.test(fn), `${fn.length}`]; });
}
{
  const P = page({ line: 24.5 }, seq(12, i => 20 + i)), btn = [...P.h.matchAll(/<button[^>]*data-act="(sxStat|sxSide|sxWin|sxVenue|sxOpp|sxSea)"[^>]*>/g)].filter(m => !/disabled/.test(m[0]));
  // (1.71.3: the filters are native lists, which say their own choice: each named, one option of each selected)
  const lists = [...P.h.matchAll(/<select data-sxf="\w+" aria-label="([^"]+)"[^>]*>([\s\S]*?)<\/select>/g)];
  T('F36. every setting says whether it is the one picked (aria-pressed, or its list\'s selected option)', () => [btn.length >= 9 && btn.every(m => /aria-pressed="(true|false)"/.test(m[0])) && lists.length === 4 && lists.every(m => m[1] && (m[2].match(/ selected/g) || []).length === 1), `${btn.filter(m => /aria-pressed/.test(m[0])).length} of ${btn.length}; ${lists.length} lists`]);
  T('F36b. the chart\'s own label has the result and the newest game', () => { const a = (/<svg class="sxc[^"]*"[^>]*aria-label="([^"]*)"/.exec(P.h) || [])[1] || ''; return [/7 of last 10|\d+ of last 10/.test(a) && /Newest: 20 on 12\/20 vs BEL/.test(a), a]; });
  T('F36c. a game of the log is a button: reached by keyboard, as the bar\'s tap', () => [(P.r('lg').match(/<td><button data-act="sxBar" data-g="\d+"/g) || []).length === 12, '']);
  T('F37. MEDIAN, VS LINE, STREAK in words; an explainer that folds itself away (exFold), the page drawn again as it does', () => [/<i>MEDIAN L10</.test(P.h) /* (1.71.3, F18: of which games) */ && /<i>AVG VS LINE</.test(P.h) /* (1.86.1: said whose it is) */ && /<i>STREAK</.test(P.h) && !/<i>(MED|DIFF|STRK)\b/.test(P.h) && /data-act="exFold" data-k="sx"/.test(P.h) && /What these mean/.test(P.t) && /exOn\('sx'\)/.test(SRC), '']);
  const all = lens => S.real_sxStats ? REAL.sxStats('nba', 't', lens).concat(REAL.sxStats('soccer', 't', lens)).map(s => s.short) : [];
  T('F37b. the pills in plain words: MARGIN, CLEAN SHEET, BOTH SCORE — never MAR, CS, BTTS', () => { const L = all('game').concat(all('for')); return [L.includes('MARGIN') && L.includes('CLEAN SHEET') && L.includes('BOTH SCORE') && !L.some(x => /^(MAR|CS|BTTS|TOT|S\+B|COR|CRD)$/.test(x)), L.join()]; });
}
{
  const type = (v, now = true) => { page({ line: 32.5 }, seq(12, i => 25 + i)); const el = { value: v }; const u = mkUi(); u.body.querySelector = s => (s === '[data-sxl]' ? el : null); S.setUi(u); S.sxLineType(v, now); S.setUi(mkUi()); return [S.view.sx.line, el.value]; };
  T('F39. the field left on "abc", on nothing or on −5: the last good line back in it; 32.25 is 32.5 (the half-point grid)', () => { const a = type('abc'), b = type(''), c = type('-5'), d = type('32.25'); return [a.join() === '32.5,32.5' && b.join() === '32.5,32.5' && c.join() === '32.5,32.5' && d[0] === 32.5 && d[1] === '32.5', JSON.stringify([a, b, c, d])]; });
  T('F41. the cards\' key says a name can be tapped', () => [/tap an underlined name for its game log/.test(SRC), '']);
  const ld = page({ line: null }, [], { sxSeries: () => ({ st: 'load', games: [], note: 'Reading the season…' }) });
  T('F42. while the season is read: grey tiles and bars, no "0/0"', () => [/class="sxk sxty sxsk"/.test(ld.h) && /class="sxgb"/.test(ld.h) && !/0\/0/.test(ld.t) && !/—/.test(txt(ld.r('kp') + ld.r('an') + ld.r('ln'))), ld.t.slice(0, 200)]);
}
{
  const svg = S.sxBarsSvg(seq(10, i => 20 + i), 24.5, { w: 390, proj: 25.8 /* (1.86.1: 24.8 is as good as on the line, and has no dots) */, key: 'k' });
  T('F44. the projection\'s number beside its dots, a dark edge under them, never on the line\'s own number', () => { const y = c => +((new RegExp(`class="${c}"[^>]* y="([\\d.]+)"`).exec(svg) || [])[1]); return [/<text class="pjt"[^>]*>25\.8</.test(svg) && /<line class="pjb"/.test(svg) && Math.abs(y('pjt') - y('tpt')) >= 14 && /stroke-width:3\.5/.test(rule('.sxc .pjb')) /* (1.86.1: one dark band, no longer a ring round every dot) */, `${y('pjt')} ${y('tpt')}`]; });
  const P = page({ line: 24.5, stat: 'pts', bar: 100 }, seq(12, i => 20 + i)), s = P.r('ch').slice(P.r('ch').indexOf('class="sxst"'));
  T('F45. a tapped game says its line once: FG 12/25, no FGA 25 before it', () => [/FG 12\/25/.test(txt(s)) && !/FGA/.test(txt(s)) && (txt(s).match(/3PT|3PA/g) || []).length === 1, txt(s)]);
  const sp = page({ line: 24.5, win: 'szn' }, seq(22, i => 20 + i % 9)).r('sp');
  T('F46. Splits: a record beside every average, and the median (1.74.0, #50: Home and Away only)', () => [/\d+\/11$/.test(cellOf(sp, 'HOME')) && /\d+\/11$/.test(cellOf(sp, 'AWAY')) && !cellOf(sp, 'SEASON') && /<i>Median<\/i><b>\d/.test(sp), txt(sp)]);
  const hi = S.sxBarsSvg([133, 105, 101, 145, 118, 107, 110, 130, 126, 99].map((v, i) => G(i, v)), 117.5, { w: 390, key: 'k' }), lo = S.sxBarsSvg([34, 39, 34, 28, 33].map((v, i) => G(i, v)), 32.5, { w: 390, key: 'k' });
  T('F47. a team\'s 99–145: the bars start above 0, cut and marked with the number they start at; a player\'s 28–39 from 0', () => [/class="brk"/.test(hi) && /<text class="bt"[^>]*>(\d+)</.test(hi) && !/class="brk"/.test(lo), (/<text class="bt"[^>]*>(\d+)</.exec(hi) || [])[1]]);
  T('F47b. …and the caption says so', () => { const c = page({ sel: OWLS, lens: 'for', line: 117.5 }, [133, 105, 101, 145, 118, 107, 110, 130, 126, 99].map((v, i) => G(i, v))); return [/bars start at 80/.test(c.t), txt(c.r('ch'))]; });
  // (1.71.3: a window that is off has no box to fade: its words in the panel's muted grey, 4.6:1 on the tray, and a dash)
  T('F48. a tile that is off keeps its words readable: never faded', () => [!rules.some(([s, b]) => /\.sx[kv]\b[^,]*:disabled/.test(s) && /opacity/.test(b)) && /color:var\(--mute\)/.test(rule('.sxv button:disabled')), rule('.sxv button:disabled')]);
  T('F49. the desktop\'s pills 24 px high or more', () => [+(/min-height:(\d+)px/.exec(rule('.sxv .fc button,.sxv .sw button')) || [])[1] >= 24 && /min-height:\d/.test(rule('.sxv .fc button,.sxv .sw button')), '']);
}
{
  T('F50. the same spread from the other side in one tap: LKP −3.5 ⇄ RIV +3.5, the reading\'s margin with it', () => { const P = page({ sel: OWLS, lens: 'game', stat: 'mar', line: -3.5, from: { line: -3.5, side: 'o', part: 'full', st: 'mar', proj: 5.2, conf: 66, opp: 901 } }, seq(10, i => i - 4)); const b = /data-act="sxFlip"[^>]*>RIV ›</.test(P.h) /* (1.78.0: the switch's last part, "See RIV" before) */; S.sxAct('sxFlip', { dataset: {} }); const q = S.view.sx; return [b && q.sel.id === '901' && q.line === 3.5 && q.from.line === 3.5 && q.from.proj === -5.2 && q.from.conf === 34 /* (1.71.3's second review, 1: a half-point spread has no push, so the other side's chance is the rest of 100) */, JSON.stringify({ sel: q.sel, line: q.line, from: q.from })]; });
  T('F50b. a game\'s total keeps its line on the other side', () => { page({ sel: OWLS, lens: 'game', stat: 'tot', line: 226.5 }, seq(10, i => 220 + i)); S.sxAct('sxFlip', { dataset: {} }); const q = S.view.sx; return [String(q.sel.id) === '901' && q.line === 226.5 && q.stat === 'tot', JSON.stringify(q.sel)]; });
  T('F51. a phone\'s ‹ at the page\'s left edge, a result\'s words centred in its row', () => [/margin:0 -4px 0 -10px/.test(rule('.wrap.ph .sxbk')) && /place-items:center/.test(rule('.sxbk')) && /align-items:center/.test(rule('.sxhr')) /* (1.81.0: its rows) */, rule('.wrap.ph .sxbk')]); // (1.71.3: a 40 px box about a 18 px arrow, 1 px from the column's edge)
  T('F53. no tap laid over its neighbour: the filters\' link its own box, not padding pulled out by a negative margin', () => [!rules.some(([s, b]) => /sxfl \.lnk/.test(s) && /margin:-12px/.test(b)) && rules.some(([s, b]) => /^\.wrap\.ph :is\(.*\.sxsl,\.sxmb/.test(s) && /min-height:40px/.test(b)) && /inset:-1px/.test(rule('.sxsl select')) /* (1.74.0: over its box's border too) */, '']); // (1.71.3: the filters' own 40 px boxes, a list's tap exactly its box)
  T('F54. the sideways rows never cut the focus ring: it is drawn inside the button', () => [/outline:2px solid var\(--acc\);outline-offset:-2px/.test(rules.filter(([s]) => /:focus-visible/.test(s) && /^\.sxv :is\(button/.test(s)).map(x => x[1]).join()), '']); // (1.71.3: a row of tabs has no room round it)
}
// ======== the matchup
{
  const R = [['Points', '114.7', '116.6', 13, 10], ['Assists', '22.5', '23.5', 25, 22], ['Rebounds', '42.0', '43.2', 20, 16], ['Def · Opponent points', '116.8', '111.3', 22, 13, '22nd fewest allowed', '13th fewest allowed'], ['Def · Steals', '7.1', '5.3', 9, 16]].map(([label, us, them, usRank, themRank, usW, themW]) => ({ label, us, them, usRank, themRank, usW, themW })), MT = { sxMatch: () => ({ st: 'ok', rows: R, src: 'feed' }) };
  const P = page({ stat: 'pa', line: 24.5 }, seq(12, i => 20 + i), MT).r('sp'), tb = (P.match(/<table[^>]*>[\s\S]*?<\/table>/g) || []).map(txt);
  T('F32. the stat\'s own rows first (points allowed and assists for P+A), every other one of Real\'s right under them', () => [tb.length === 1 && /^LKP RIV What each side allows Points 116\.8 9th most 111\.3 13th fewest/.test(tb[0]) /* (1.78.0: a rank from the nearer end, as the clash and the Stats page say it — it was "22nd fewest"; 1.71.3, F31: grouped by whose doing it is, the group's words not said again in the row; a rank "13th") */ && /Their own numbers Assists .*Points .*Rebounds .*Steals/.test(tb[0]) && !/more of Real's season numbers/.test(txt(P)) /* (1.93.0, the owner, Dec 30 2026: "Nothing in the panel should need a press to load": they stood behind "3 more of Real's season numbers") */, tb.join(' || ')]);
  T('F32b. which way a rank runs is said in words where the engine knows it ("13th fewest", 1.74.0, #53; "1st is the fewest" beside the row before); a rank alone where it doesn\'t', () => [/111\.3 13th fewest/.test(tb[0]) && /Assists 22\.5 25th of 30 23\.5 22nd of 30/.test(tb[0]) && !/1st is/.test(tb[0]) && S.sxRankDir({ label: 'Points', us: '114.7', them: '116.6', usRank: 2, themRank: 24 }) === '', tb[0]]);
}
// ======== its reviews (of the first build, 8164212 — each wrong there)
{
  const SP = lens => ({ sxStats: (sp, k, l) => (k === 't' ? (l === 'game' ? [TOT, MAR] : [TP]) : [PTS, PA, DD]) }), L = seq(12, i => 100 + i), f = { line: 110.5, side: 'o', part: 'full', mk: 'Team Total Points', st: 'pts', lens: 'for', proj: 112.3, conf: 70, opp: 901, gid: 77 };
  T('R3a. a side\'s own total\'s card, then Against: what it allows is not what the reading projected', () => { const a = page({ sel: OWLS, lens: 'for', stat: 'pts', line: 110.5, from: f }, L, SP()), b = page({ sel: OWLS, lens: 'against', stat: 'pts', line: 110.5, from: f }, L, SP()); return [/The reading · LKP points, whole game (?:as read 70% )?112\.3/.test(txt(a.r('pj'))) && /^No projection · (?:Points|PTS) allowed(?: by LKP)? ‹ Over 110\.5 Team Total P\S*(?: · 70%)?/.test(txt(b.r('pj'))) /* (1.86.1: the way back goes without its chance where the title would be cut; second round: and "by LKP" goes before a letter is) */ /* (1.83.4, moved: said as there being none, the card's bet a tap back) */ && !/last-10/.test(txt(b.r('pj'))) && !/class="pj"/.test(b.h) && b.m.proj == null, txt(b.r('pj'))]; }); // (1.71.3, F15: the tile stays and names its own bet — nothing of it on the other numbers)
  T('R3b. …nor a market the page has no stat for (Fantasy Points opens on Points): no reading\'s words, no dotted line', () => { // (1.72.0, moved: "The reading doesn't project points" is said — none of the card's words, chance or number)
    const a = page({ stat: 'pts', line: 20.5, from: { ...f, mk: 'Fantasy Points', st: null, lens: null, line: null, proj: 46.2 } }, seq(12, i => 20 + i)); return [!/The reading:|projects \d|46\.2/.test(a.t) && !/class="rg"/.test(a.h) && a.m.proj == null && !/class="pj"/.test(a.h), txt(a.r('pj'))]; });
  T('R3c. …the card\'s own chips the same', () => { const G1 = seq(12, i => 100 + i); S.setEng({ sxStats: REAL.sxStats, sxStatOf: REAL.sxStatOf }); const x = l => REAL.sxSnaps(OWLS, { stat: 'pts', lens: l, part: 'full', from: { ...f, mk: 'Points' } }, G1).map(c => c.k); return [x('for').includes('posted') && !x('against').includes('posted') && !x('against').includes('proj'), `${x('for')} | ${x('against')}`]; });
  const M = seq(14, i => 18 + (i * 5) % 11), H = page({ line: 22.5, opp: 'h2h', win: 'l10' }, M);
  T('R4. H2H with 14 meetings and L10 on before it: the chart, the average, the tile and the answer are of the same 14', () => [H.m.cg.length === 14 && tile(H.h, 'h2h').small.endsWith('/14') && /of 14/.test(txt(H.r('an'))) && /14 games/.test(txt(H.r('ch'))), `${H.m.cg.length} · ${txt(H.r('an'))}`]);
  T('R5. a line of 0.2 typed is refused like 0 (it became "Over 0")', () => { page({ line: 24.5 }, seq(12, i => 20 + i)); const el = { value: '0.2' }, u = mkUi(); u.body.querySelector = s => (s === '[data-sxl]' ? el : null); S.setUi(u); S.sxLineType('0.2', true); S.setUi(mkUi()); return [S.view.sx.line === 24.5 && el.value === '24.5', `${S.view.sx.line} ${el.value}`]; });
  T('R6. met only away, Home picked: "No game vs MDW at home", the opponent\'s key from his side\'s schedule', () => { const a = page({ line: 24.5, opp: 'h2h', venue: 'home' }, [], { sxEnt: s => ({ st: 'ok', card: { n: s.n, key: s.key, next: { txt: 'vs MDW · Fri', gid: 9, oppTid: '955', opp: 'MDW' } } }) }); return [/No game vs MDW at home this season\./.test(a.t), txt(a.r('ch'))]; });
  T('R8. a thin chart\'s dates never run into each other, 23 to 82 games, a game in play or none', () => { const bad = []; for (const n of [23, 26, 30, 36, 40, 60, 82]) for (const now of [null, { v: 12, home: true, opp: 'RIV' }]) { const v = S.sxBarsSvg(seq(n, i => 20 + i % 9, i => ({ d: `12/${10 + i % 20}`, opp: 'MDW', at: '@' })), 24.5, { w: 366, room: 366, key: 'k', now }), xs = [...v.matchAll(/<text class="(?:on|po)?" x="([\d.]+)" y="[\d.]+" text-anchor="middle">(\d+\/\d+|now)</g)].map(m => +m[1]).sort((a, b) => a - b); for (let i = 1; i < xs.length; i++) if (xs[i] - xs[i - 1] < (now && i === xs.length - 1 ? 30 : 38) /* ("now" is half a date's width) */) bad.push(`${n}${now ? '+now' : ''}: ${xs[i - 1]}→${xs[i]}`); if (xs.length < 3) bad.push(`${n}: ${xs.length} dates`); } return [!bad.length, bad.join(' · ')]; });
  T('R2. tonight\'s number moves while nobody taps: his row, the chart and the explainer drawn from the page as it stands — the engine asked for nothing (it would read again what has run out)', () => {
    let v = 16; const n = { ent: 0, ser: 0, tm: 0, mt: 0 }, cnt = (k, f) => (...a) => { n[k]++; return f(...a); }, L22 = seq(22, i => 20 + i % 9);
    GS = L22; S.setEng({ ...BASE, sxTonight: () => ({ v, home: true, opp: 'RIV' }), sxEnt: cnt('ent', BASE.sxEnt), sxSeries: cnt('ser', BASE.sxSeries), sxTeammates: cnt('tm', BASE.sxTeammates), sxMatch: cnt('mt', BASE.sxMatch) });
    S.view.sx = { ...S.sxBlank(), mode: 'p', sel: SEL, stat: 'pts', line: 24.5, back: {} };
    const els = ['pj', 'ch', 'ex', 'fl', 'sp'].map(k => ({ dataset: { sxp: k }, innerHTML: '' })), bx = { querySelector: () => null, querySelectorAll: s => (s === '[data-sxp]' ? els : []), contains: () => false }, u = mkUi(); let on = false; u.body.querySelector = () => (on ? bx : null); S.setUi(u);
    S.sxDraw(0); on = true; const a = { ...n }; v = 18; S.sxDraw(0); const b = { ...n }, rd = els[0].innerHTML, ch = els[1].innerHTML; S.view.sx.venue = 'home'; S.sxDraw(0); const c = { ...n }; S.setUi(mkUi());
    return [a.ser > 0 && JSON.stringify(a) === JSON.stringify(b) && /Tonight:<\/b> 18 points so far/.test(rd) && />18<\/text>/.test(ch) && !els[3].innerHTML && c.ser > b.ser, JSON.stringify([a, b, c, txt(rd)])]; });
  T('R13. …and the head goes with it ("live now" from the start of the game on screen, gone once it is over); "Try again" stays while a part is still missing, past the minute a failure is held', () => {
    let v = 16; const st = S.cur.game.status, NX = { txt: 'LKP vs RIV · Mon 10:52 PM', gid: 77, oppTid: 901, cur: 1 }, P1 = '/players/101/sport/nba/seasonfeed?season=2025';
    GS = seq(22, i => 20 + i % 9); S.setEng({ ...BASE, sxTonight: () => (v == null ? null : { v, home: true, opp: 'RIV' }), sxEnt: s => ({ st: 'ok', card: { n: s.n, key: s.key, team: { id: 902, key: 'LKP' }, pos: '', next: NX } }), sxSeries: () => ({ st: 'ok', games: GS, busy: 0, cap: 0, note: '', use: new Set([P1]) }) });
    S.view.sx = { ...S.sxBlank(), mode: 'p', sel: SEL, stat: 'pts', line: 24.5, back: {} }; S.errSet(P1, Date.now());
    const els = ['hd', 'pj', 'cp' /* (feedback batch, Dec 27 2026: "Try again" stands in the caption's own part) */, 'ex'].map(k => ({ dataset: { sxp: k }, innerHTML: '' })), bx = { querySelector: () => null, querySelectorAll: s => (s === '[data-sxp]' ? els : []), contains: () => false }, u = mkUi(); let on = false; u.body.querySelector = () => (on ? bx : null); S.setUi(u);
    S.sxDraw(0); on = true; v = 20; S.errOld(P1); S.sxDraw(0); const h1 = els[0].innerHTML, a1 = /sxAgain/.test(els[2].innerHTML);
    S.cur.game.status = 'final'; v = null; S.sxDraw(0); const h2 = els[0].innerHTML; S.cur.game.status = st; S.errClear(); S.setUi(mkUi());
    return [/LKP vs RIV · live now/.test(txt(h1)) /* (1.73.0: the opponent is a link) */ && a1 && !/live now|10:52/.test(h2) && h2.length > 20, `${txt(h1)} | ${a1} | ${txt(h2)}`]; });
  T('R10. thin charts: no value over another, no date into the tapped game\'s or into "now" — 23 to 60 games of three digits, the newest, the oldest or none tapped', () => { const bad = [], W = t => [...t].reduce((a, c) => a + (/\d/.test(c) ? 6.7 : 5.8), 0);
    for (const k of [23, 30, 40, 60]) for (const sel of [null, 100, 100 + k - 1]) for (const now of [null, { v: 104, home: true, opp: 'RIV' }]) { const h = S.sxBarsSvg(seq(k, i => 100 + (i * 7) % 11, i => ({ d: `12/${10 + i % 20}`, opp: 'MDW', at: '@' })), 104.5, { w: 366, room: 366, key: 'k', now, sel }), pick = re => [...h.matchAll(re)].map(m => [+m[1], m[2]]).sort((a, b) => a[0] - b[0]);
      const V = pick(/<text class="v" x="([\d.]+)"[^>]*>([^<]+)</g), D = pick(/<text class="(?:on|po)?" x="([\d.]+)" y="[\d.]+" text-anchor="middle">(\d+\/\d+|now)</g);
      for (let i = 1; i < V.length; i++) if (V[i][0] - V[i - 1][0] < (W(V[i][1]) + W(V[i - 1][1])) / 2) bad.push(`${k}/${sel}: ${V[i - 1][1]}|${V[i][1]}`);
      for (let i = 1; i < D.length; i++) if (D[i][0] - D[i - 1][0] < 34) bad.push(`${k}/${sel}${now ? '+now' : ''}: ${D[i - 1][1]}|${D[i][1]}`); }
    return [!bad.length, bad.slice(0, 6).join(' · ')]; });
  T('R11. the median says how many numbers it is of (6 of 10 games with one: "of 6")', () => { const p = page({ line: 24.5, win: 'szn' }, seq(10, i => (i < 6 ? 20 + i : null))); return [(cellOf(p.r('sp'), 'MEDIAN') || '').endsWith('· 6 games'), cellOf(p.r('sp'), 'MEDIAN')]; });
  T('R12. H2H on, pushes only against others: the tiles and the splits write a record one way', () => { const p = page({ line: 24, opp: 'h2h' }, null, { sxSeries: (s, q) => ({ st: 'ok', games: q.opp === 'h2h' ? [G(1, 30), G(4, 20), G(7, 31)] : seq(20, i => 20 + i % 10), busy: 0, cap: 0, note: '' }) }); return [tile(p.h, 'h2h').big === '67%' && tile(p.h, 'h2h').small === '2–1–0' /* (feedback batch, Dec 27 2026: the H2H tile as L5's and L10's, the rate big and the count under it) */ && /2–0–0$/.test(cellOf(p.r('sp'), 'AWAY') || '') && /0–1–0$/.test(cellOf(p.r('sp'), 'HOME') || '') /* (1.74.0, #50: Home and Away) */, `${tile(p.h, 'h2h').big} ${tile(p.h, 'h2h').small} · ${txt(p.r('sp'))}`]; });
  T('R9. no pronoun guessed for a teammate who missed none', () => [!/He played in every one/.test(SRC), '']);
  // (the screens' review)
  const PG = page({ line: 23, side: 'u' }, seq(22, i => 20 + i % 9)), kp = PG.r('kp');
  T('V7. a page with a push on it writes every record one way: won–lost–pushed, the tiles and the splits', () => { const r = [...(kp + PG.r('sp')).matchAll(/<small>([^<]*)<\/small>/g)].map(m => m[1]).filter(x => /^\d/.test(x) && !/%/.test(x)); return [r.length >= 6 && r.every(x => /^\d+–\d+–\d+$/.test(x)), r.join(' ')]; });
  const MX = { sxSeries: (s, q) => ({ st: 'ok', games: q.opp === 'h2h' ? [G(1, 30), G(4, 20)] : seq(20, i => 20 + i % 10), busy: 0, cap: 0, note: '' }) };
  T('V4. H2H on: the other windows keep their colours, its own beside them (1.87.0, the owner: "color coded like it is for l10 etc always")', () => { const k = page({ line: 24.5, opp: 'h2h' }, null, MX).r('kp'); return [['l5', 'l10', 'l15', 'l20', 'h2h', 'szn'].every(x => /^g-/.test(tile(k, x).cls)) && tile(k, 'l5').cls === 'g-f' && tile(k, 'l10').cls === 'g-d', txt(k)]; });
  T('V5. two medians on a page say what each is of; the window\'s own average isn\'t said again in Splits', () => { const p = page({ line: 24.5 }, seq(22, i => 20 + i % 9)); return [(cellOf(p.r('sp'), 'MEDIAN') || '').endsWith('· 22 games') && !/LAST/i.test(txt(p.r('sp'))) /* (1.74.0, #50) */, txt(p.r('sp'))]; });
  T('V6. "What these mean" says only what is on the page', () => { const n = page({ line: 24.5 }, seq(12, i => 20 + i)).r('ex'), b = page({ stat: 'dd' }, seq(12, i => i % 2)).r('ex'), g = page({ sel: OWLS, lens: 'game', stat: 'mar', line: -3.5 }, seq(10, i => i - 5)).r('ex'); return [/Avg vs line/.test(n) /* (1.86.1: said whose it is) */ && !/pushed/.test(n) && !/Avg vs line|pushed/.test(b) && !/Avg vs line/.test(g) && /pushed/.test(PG.r('ex')), `${txt(b)}`]; });
  T('V8. a period\'s log: the whole game\'s columns grey and named so, the minutes "34m"', () => { const p = page({ part: 'q1', line: 5.5 }, seq(10, i => 4 + i % 4, { min: null }), { sxSeries: () => ({ st: 'ok', games: GS, have: 10, want: 10, busy: 0, cap: 10, note: '' }) }), l = p.r('lg'); return [/the last 10 Grey columns are the whole game's numbers\./.test(txt(l)) && /<td class="dim">31m</.test(l), txt(l).slice(0, 160)]; });
  T('V9. a soccer draw is "D"', () => [/g\.wl === 'T' && sp === 'soccer' \? 'D'/.test(SRC), '']);
  // (1.71.3's second review, 27: said as what it is, in no colour — a dash looked like no answer)
  T('V10. a run of one game is said plainly, uncoloured', () => [/<i>STREAK<\/i><b>1 under</.test(page({ line: 24.5 }, [20, 30, 20, 30, 20, 30].map((v, i) => G(i, v))).r('av')), '']);
  T('V11. a filter on: named in the answer, never "in all"; its chip on a line of its own (1.78.0: "When it came in" stands where the whole sample\'s count was — where nothing times the stat it still does)', () => { const p = page({ line: 24.5, venue: 'home', win: 'l5' }, seq(11, i => (i < 4 ? 30 : 20), { home: true })), a = p.r('an'); return [/4 of last 5 at home/.test(txt(a)) && !/in all/.test(txt(a)) && /<div class="sxas sxa1"><div class="fc sxaf"[^>]*>/.test(a) /* (1.86.1: a class more, which places it) */ && /class="sxwa/.test(a), txt(a)]; });
  T('V14. Against: the log\'s column is the opponent\'s points', () => [/<th>Opp\u00a0PTS<\/th>/.test(page({ sel: OWLS, lens: 'against', stat: 'pts', line: 110.5 }, seq(8, i => 100 + i), SP()).r('lg')), '']);
}
// ======== (guard) what must not have moved
T('g1. (guard) no page has an undefined, a NaN or an object in its words', () => { const L = [page({ line: 24.5 }, seq(22, i => 20 + i % 9)), page({ line: null }, []), page({ sel: OWLS, lens: 'game', stat: 'mar', line: -3.5 }, seq(10, i => i - 5)), page({ stat: 'dd' }, seq(12, i => i % 2))].map(x => x.t); return [!L.some(t => LOOK.test(t)), (L.join(' ').match(LOOK) || [''])[0]]; });
T('g2. (guard) no reading, prompt, learner or tracker function names the explorer (v171_sx_guard_unit compares their output)', () => [['collect', 'brief', 'askClaude', 'calibrate', 'trackPick0', 'liveBase', 'learnBlock', 'updateLearn', 'gradeOne0'].every(n => { const i = SRC.indexOf(`\n  function ${n}(`) >= 0 ? SRC.indexOf(`\n  function ${n}(`) : SRC.indexOf(`\n  async function ${n}(`); if (i < 0) return true; return !/\b(sx[A-Z]\w*|SX_\w+)\b/.test(SRC.slice(i, SRC.indexOf('\n  }\n', i))); }), '']);
T('v. @version 1.71.2 or later', () => { const v = ((/@version\s+([\d.]+)/.exec(SRC) || [])[1] || '').split('.').map(Number); return [v[0] > 1 || v[1] > 71 || (v[1] === 71 && v[2] >= 2), v.join('.')]; });
done();
