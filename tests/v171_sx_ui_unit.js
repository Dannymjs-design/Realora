// 1.71.0 (U) — the stat explorer's page (🔍): a PickFinder-style look at any player's or team's game log against a line, inside the panel
// (the owner, Dec 21 2026). This test covers the page only — the builders on made-up data, the routing, the redraw rule and the deep links;
// the engine (what it reads of Real, the stats each sport has, the sums) is v171_sx_engine_unit's. Where a check needs the engine's answer
// it hands the page its own stand-ins (setEng, below: the engine's names are function bindings), so nothing here hangs on the engine's numbers.
const fs = require('fs'), path = require('path');
const { load, check, done } = require('./_script');
const FILE = process.env.RP_FILE || path.join(__dirname, '..', 'real-predictor.user.js');
const SRC = fs.readFileSync(FILE, 'utf8');
const T = (what, f) => { let r; try { r = f(); } catch (e) { r = [false, 'threw: ' + (e && e.stack ? e.stack.split('\n').slice(0, 3).join(' | ') : e)]; } check(what, !!r[0], r[1]); };
const has = n => /\(/.test(n) || new RegExp(`(?:const|let|var|function)\\s+${n.replace(/^~/, '')}\\b`).test(SRC);
const txt = h => String(h || '').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
const LOOK = /\bundefined\b|\bNaN\b|\[object Object\]|\bnull%/; // (drawnLook's own words)
const a0 = SRC.indexOf('const CSS = `'), CSS = a0 > 0 ? SRC.slice(a0, SRC.indexOf('\n  `;', a0)) : '';
const rules = []; { const re = /([^{}]+)\{([^{}]*)\}/g; let m; while ((m = re.exec(CSS))) rules.push([m[1].replace(/\/\*[\s\S]*?\*\//g, '').trim().replace(/\s+/g, ' '), m[2]]); }
const rule = sel => rules.filter(([s]) => s === sel).map(([, b]) => b).join(';');
const B0 = SRC.indexOf('/* 1.71.0 — the stat explorer: the page'), B1 = SRC.indexOf('/* SX_STUBS_BEGIN'), B2 = SRC.indexOf('  function renderInner() {');
const PAGE = SRC.slice(B0, B1 > B0 && B1 < B2 ? B1 : B2);

// ---- a stand-in DOM, as much of it as the page touches
function El(tag, cls = '', text = '', kids = [], ds = {}) {
  const e = { tagName: tag.toUpperCase(), dataset: { ...ds }, title: '', parentElement: null, _cls: new Set(String(cls).split(/\s+/).filter(Boolean)), children: kids, textContent: text };
  e.classList = { add: c => e._cls.add(c), remove: c => e._cls.delete(c), contains: c => e._cls.has(c), toggle: (c, on) => (on ?? !e._cls.has(c)) ? e._cls.add(c) : e._cls.delete(c) };
  e.closest = sel => { for (let p = e; p; p = p.parentElement) for (const s of sel.split(',').map(x => x.trim())) { if (s.startsWith('.') && p._cls.has(s.slice(1))) return p; if (s === '[data-act]' && p.dataset.act) return p; if (s === '[data-tab],[data-act],[data-which]') return null; } return null; };
  for (const k of kids) k.parentElement = e;
  if (!text) e.textContent = kids.map(k => k.textContent).join('');
  return e;
}
const all = (e, f, out = []) => { for (const k of e.children || []) { if (f(k)) out.push(k); all(k, f, out); } return out; };
function box(html) { return { querySelector: () => null, querySelectorAll: () => [], contains: () => false, innerHTML: html }; }
function mkBody() {
  const b = { _h: '', sets: 0, scrollTop: 0, style: {}, lbl: [] };
  Object.defineProperty(b, 'innerHTML', { get() { return this._h; }, set(v) { this._h = String(v); this.sets++; } });
  b.querySelector = sel => { const m = /\[data-view="([^"]+)"\]/.exec(sel); return m && b._h.includes(`data-view="${m[1]}"`) && (sel.includes(':scope') ? b._h.startsWith(`<div data-view="${m[1]}"`) || new RegExp(`^<div[^>]*data-view="${m[1]}"`).test(b._h) : true) ? box(b._h) : null; };
  b.querySelectorAll = sel => (sel === '.lbl' ? b.lbl : []);
  return b;
}
function mkUi() { const st = () => ({ display: 'none' }); return { head: { innerHTML: '', querySelector: () => null }, body: mkBody(), gl: { style: st() }, wbar: { style: st() }, sxBar: { style: st() }, sxIn: { value: '' }, find: null }; }

// ---- the script, with the engine's names handed stand-ins where a check needs them
const timers = [];
const NAMES = ['CSS', 'view', 'cur', 'render', 'onClick', 'glDraw', 'watchBarShow', 'headHtml', 'setUi(v) { ui = v; }', 'setPh(v) { phoneIs = v; }', 'bumpV() { sxVer++; }',
  'setEng(o) { try { for (const [k, f] of Object.entries(o)) { if (k === "sxResolve") sxResolve = f; else if (k === "sxStatOf") sxStatOf = f; else if (k === "sxStats") sxStats = f; else if (k === "sxQuick") sxQuick = f; else if (k === "sxSearch") sxSearch = f; else if (k === "sxEnt") sxEnt = f; else if (k === "sxSeries") sxSeries = f; else if (k === "sxCalc") sxCalc = f; else if (k === "sxSnaps") sxSnaps = f; else if (k === "sxTeammates") sxTeammates = f; else if (k === "sxMatch") sxMatch = f; else if (k === "sxRecentAdd") sxRecentAdd = f; } return true; } catch { return false; } }',
  'sxBarsSvg', 'sxKpiHtml', 'sxSearchHtml', 'sxDetailHtml', 'sxHeadHtml', 'sxModel', 'sxSig', 'sxAct', 'sxStart', 'sxGo', 'sxFromEl', 'sxDeco', 'sxHeadDeco', 'sxPlLink', 'sxBlank', 'sxNumIn', 'sxLineType', 'sxInput', 'sxBarShow', 'sxPin', 'sxFmt', 'setRead(v) { appHeaders = v ? { x: 1 } : null; }', 'errSet(p, t) { sxErr.set(p, t); }', 'errClear() { sxErr.clear(); }', 'sxFailing', 'setNoKey(v) { settings.noKeyShort = !v; }'];
const docX = { createElement: tag => El(tag), createTextNode: d => ({ nodeType: 3, data: d }) };
const L = () => load(NAMES.filter(has), {}, { file: FILE, setTimeout: (f, ms) => { timers.push([f, ms]); return timers.length; }, doc: docX, win: { innerWidth: 1280 } });
const fire = () => { while (timers.length) timers.shift()[0](); };

const GAME = { id: 77, sport: 'nba', status: 'live', awayTeamId: 901, homeTeamId: 902, awayTeam: { key: 'SAC', name: 'Kings' }, homeTeam: { key: 'MIN', name: 'Timberwolves' }, awayTeamScore: 81, homeTeamScore: 77 };
const REC = { sport: 'nba', id: 77, label: 'SAC @ MIN', pred: { player_props: [{ player: 'Domantas Sabonis', market: 'Points', pick: 'over', line: 19.5, projection: 21.8 }, { player: 'Domantas Sabonis', market: '1st Quarter Points', pick: 'under', line: 5.5, projection: 4.9 }], team_picks: [{ market: 'Total Points', pick: 'Over 226.5', team: 'game', projection: 229 }, { market: 'Spread', pick: 'MIN -3.5', team: 'MIN', projection: 5 }] } };
// the engine's answers, made up in its contract's shapes
const STATS = { p: [{ key: 'pts', label: 'Points', short: 'PTS', mk: 'Points', step: 1, kind: 'n', parts: ['q1', 'h1'] }, { key: 'reb', label: 'Rebounds', short: 'REB', mk: 'Rebounds', step: 1, kind: 'n', parts: [] }, { key: 'dd', label: 'Double-double', short: 'DD', mk: 'Double Double', step: 1, kind: 'bin', parts: [] }],
  t: { for: [{ key: 'pts', label: 'Team points', short: 'PTS', mk: 'Points', step: 1, kind: 'n', parts: [] }], against: [{ key: 'pa', label: 'Points allowed', short: 'PTS', mk: 'Points', step: 1, kind: 'n', parts: [] }], game: [{ key: 'tot', label: 'Game total', short: 'TOTAL', mk: 'Total Points', step: 1, kind: 'n', parts: [] }, { key: 'mar', label: 'Margin', short: 'MARGIN', mk: 'Spread', step: 0.5, kind: 'spread', parts: [] }] } };
const G = (i, v, o = {}) => ({ gid: 100 + i, t: 1e12 - i * 864e5, d: `12/${20 - i}`, at: i % 2 ? '@' : 'vs', opp: ['BOS', 'MIN', 'LAL'][i % 3], oppTid: [903, 902, 904][i % 3], home: !(i % 2), sc: '110-104', wl: 'W', min: `${30 + i}m`, v, ax: false, vol: [['FGA', 14]], box: [['PTS', v], ['REB', 7]], sea: 'cur', post: false, ...o });
const GAMES = [24, 18, 19.5, 30, 12, 22, null, 25, 17, 21, 28, 16].map((v, i) => G(i, v));
const ENG = {
  sxStats: (sp, k, lens) => (k === 't' ? STATS.t[lens] || STATS.t.for : STATS.p),
  sxStatOf: (sp, k, mk) => { const s = String(mk).toLowerCase(); const part = /1st quarter/.test(s) ? 'q1' : 'full'; const stat = /spread/.test(s) ? 'mar' : /total points/.test(s) && k === 't' ? 'tot' : /point/.test(s) ? 'pts' : /rebound/.test(s) ? 'reb' : null; return stat ? { stat, part } : null; },
  sxResolve: (t, rec, kind) => (kind === 'p' ? (t.player === 'Domantas Sabonis' ? { k: 'p', sp: 'nba', id: 101, n: 'Domantas Sabonis', key: 'SAC', tid: 901, pos: 'C' } : null) : t.team === 'MIN' ? { k: 't', sp: 'nba', id: 902, n: 'Minnesota Timberwolves', key: 'MIN' } : t.team === 'SAC' ? { k: 't', sp: 'nba', id: 901, n: 'Sacramento Kings', key: 'SAC' } : null),
  sxEnt: sel => ({ st: 'ok', card: { n: sel.n, key: sel.key, team: { id: sel.tid, key: sel.key, name: 'Kings' }, pos: sel.pos || '', status: '', rec: '', rank: '', next: { txt: 'SAC vs MIN · Thu 10:00 PM', gid: 77, oppTid: 902 } } }),
  sxSeries: () => ({ st: 'ok', games: GAMES, have: 12, want: 12, note: '', approx: false, unit: 'PTS', side: 'o', kind: 'n' }),
  sxCalc: () => ({ w: { l5: { h: 4, p: 0, m: 1, n: 5 }, l10: { h: 5, p: 0, m: 4, n: 9 }, l15: { h: 3, p: 1, m: 7, n: 11 }, l20: { h: 0, p: 0, m: 0, n: 0 }, h2h: { h: 2, p: 0, m: 1, n: 3 }, szn: { h: 6, p: 1, m: 4, n: 11 } }, avg: 21.1, med: 21, diff: 1.6, strk: { n: 2, side: 'o' }, lo: 12, hi: 30, home: 22, away: 20.1, l5a: 20.7, l10a: 21.2 }),
  sxSnaps: (sel, q) => [...(q.from && q.from.line != null ? [{ k: 'posted', label: 'Posted', v: q.from.line }] : []), { k: 'l10', label: 'L10', v: 21.5 }],
  sxQuick: () => ({ game: { teams: [{ k: 't', sp: 'nba', id: 901, n: 'Kings', key: 'SAC', tid: 901 }, { k: 't', sp: 'nba', id: 902, n: 'Timberwolves', key: 'MIN', tid: 902 }], players: [{ k: 'p', sp: 'nba', id: 101, n: 'Domantas Sabonis', key: 'SAC', tid: 901 }, { k: 'p', sp: 'nba', id: 104, n: 'Anthony Edwards', key: 'MIN', tid: 902 }] }, recent: [{ k: 'p', sp: 'nhl', id: 201, n: 'Connor McDavid', key: 'EDM', sub: 'C' }] }),
  sxSearch: (q, sp, k) => ({ busy: false, items: [{ k, sp: 'nba', id: 101, n: 'Domantas Sabonis', sub: 'C', key: 'SAC', tid: 901 }, { k, sp: 'nhl', id: 201, n: 'Connor McDavid', sub: 'C', key: 'EDM', tid: 950 }], note: '', remote: false }),
  sxTeammates: () => ({ st: 'ok', list: [{ id: 7, n: 'Malik Monk', status: 'Out', out: true }] }),
  sxMatch: () => ({ st: 'ok', rows: [{ label: 'Points', us: 117.2, them: 113.4, usRank: 6, themRank: 18 }], src: 'season averages' }),
  sxRecentAdd: () => {},
};
function fresh(o = {}) {
  const S = L(); const eng = S.setEng ? S.setEng(ENG) : false; const ui = mkUi(); S.setUi(ui); if (S.setPh) S.setPh(!!o.phone);
  Object.assign(S.cur, { game: GAME, sport: 'nba', key: 'nba:77', data: o.data === undefined ? null : o.data, phase: o.phase || 'idle', preds: o.data ? { pre: o.data } : {} });
  Object.assign(S.view, { open: true, tab: 'props', which: 'pre', settings: false, record: false, diag: false, board: false, slip: false, pick: null, multi: null, sx: null });
  return { S, ui, eng };
}

// ======== the chart
{
  const { S, eng } = fresh();
  T('0. (guard) the page loads, its engine stand-ins taken', () => [!!S.sxBarsSvg && eng, `${!!S.sxBarsSvg} ${eng}`]);
  const svg = S.sxBarsSvg(GAMES.slice(0, 10), 19.5, { w: 366, key: 'k', proj: 21.8 });
  const bars = svg.match(/<rect class="b[oupn]( ax)?" /g) || [], hits = svg.match(/<rect class="hit" data-act="sxBar" data-g="\d+"/g) || [];
  T('c1. one bar a game with a number (the game with none has none), one tap column for every game', () => [bars.length === 9 && hits.length === 10, `${bars.length} bars, ${hits.length} taps`]);
  // (a bar's colour by its value: the bars and their value labels are drawn in the same order, a game with a number each)
  const byV = s => { const b = [...s.matchAll(/<rect class="(b[oupn])[^"]*" x=/g)].map(m => m[1]), v = [...s.matchAll(/<text class="v"[^>]*>([^<]*)</g)].map(m => m[1]); return new Map(v.map((x, i) => [x, b[i]])); };
  const cls = v => byV(svg).get(String(v)) || '';
  T('c2. an Over: green over the line, red under it, grey a push (24, 18, 19.5 against 19.5)', () => [cls(24) === 'bo' && cls(18) === 'bu' && cls(19.5) === 'bp', `${cls(24)} ${cls(18)} ${cls(19.5)}`]);
  // (1.71.0, the lead's merge: the bars agree with the hit rates over them — green where the side picked wins. An Under at 100% used to draw every bar red)
  T('c3. an Under: green under the line, red over it, a push grey — the bars agree with the hit rates', () => { const u = S.sxBarsSvg(GAMES.slice(0, 10), 19.5, { w: 366, key: 'k', proj: 21.8, side: 'u' }), M = byV(u); return [M.get('24') === 'bu' && M.get('18') === 'bo' && M.get('19.5') === 'bp', `${M.get('24')} ${M.get('18')} ${M.get('19.5')}`]; });
  T('c4. the dashed threshold sits at the line (top 18 + (30 − 19.5) / 30 × 128 = 62.8) with its pill on the right', () => { const m = /<line class="th" x1="[\d.]+" x2="([\d.]+)" y1="([\d.]+)"/.exec(svg), p = /<rect class="tpb" x="([\d.]+)"[^>]*\/><text class="tpt"[^>]*>19\.5</.exec(svg); return [m && +m[2] === 62.8 && p && +p[1] > +m[1], `${m && m[2]} pill at ${p && p[1]}`]; });
  T('c5. the projection is a faint dotted line of its own', () => [/<line class="pj" [^>]*y1="([\d.]+)"/.test(svg) && /\.sxc \.pj\{[^}]*stroke-dasharray:1 4/.test(CSS), '']);
  T('c6. under each bar its date and opponent ("12/19 vs BOS" says BOS; an away game "@MIN"), and its minutes', () => [/>12\/20<\/text>/.test(svg) && />BOS<\/text>/.test(svg) && />@MIN<\/text>/.test(svg) && />31m<\/text>/.test(svg) && !/>vs /.test(svg), '']);
  T('c7. oldest on the left, newest on the right', () => { const x = g => +new RegExp(`data-g="${g}" x="([\\d.]+)"`).exec(svg)[1]; return [x(100) > x(105) && x(105) > x(109), `${x(100)} ${x(109)}`]; });
  T('c8. a game with no number: a "–", no bar, still its tap column', () => [/<text class="nv"[^>]*>–<\/text>/.test(svg) && /data-g="106"/.test(svg), '']);
  T('c9. ten games in a desktop panel\'s 380 px column: no scroll box', () => { const s = S.sxBarsSvg(GAMES.slice(0, 10), 19.5, { w: 380, key: 'k' }), w = +/<svg class="sxc" width="(\d+)"/.exec(s)[1]; return [!/class="sxcw sxs"/.test(s) && w <= 380, `${w} px`]; });
  T('c9b. the labels never touch: each column at least as wide as its widest label ("@MIN", "12/20")', () => { const xs = [...svg.matchAll(/<rect class="hit"[^>]* x="([\d.]+)" y="0" width="(\d+)"/g)].map(m => +m[2]); return [xs.length === 10 && xs.every(w => w >= 32), xs.join(',')]; });
  const many = Array.from({ length: 30 }, (_, i) => G(i, 10 + (i % 9))), sv2 = S.sxBarsSvg(many, 14.5, { w: 366, key: 'm' }), W2 = +/<svg class="sxc" width="(\d+)"/.exec(sv2)[1];
  T('c10. thirty games: a scroll box (wider than the column), each bar 22–44 px, drawn at 1:1 (its viewBox its own size)', () => { const ws = (sv2.match(/<rect class="b[oupn][^"]*" x="[\d.]+" y="[\d.]+" width="(\d+)"/g) || []).map(s => +/width="(\d+)"/.exec(s)[1]); return [/class="sxcw sxs"/.test(sv2) && W2 > 366 && ws.every(w => w >= 22 && w <= 44) && new RegExp(`viewBox="0 0 ${W2} \\d+"`).test(sv2), `${W2} px, bars ${Math.min(...ws)}–${Math.max(...ws)}`]; });
  T('c11. three games: bars as wide as 44 px at most', () => { const s3 = S.sxBarsSvg(GAMES.slice(0, 3), 19.5, { w: 366 }); const ws = (s3.match(/<rect class="b[oupn][^"]*" x="[\d.]+" y="[\d.]+" width="(\d+)"/g) || []).map(s => +/width="(\d+)"/.exec(s)[1]); return [ws.length === 3 && ws.every(w => w <= 44 && w >= 22), ws.join(',')]; });
  T('c12. no text under 11 px: the chart\'s text is 11 px by the stylesheet, and nothing in it sets a size', () => [/font-size:11px/.test(rule('.sxc text')) && !/font-size|style=/.test(svg + sv2), rule('.sxc text')]);
  T('c13. the tapped game outlined', () => { const s = S.sxBarsSvg(GAMES.slice(0, 10), 19.5, { w: 366, sel: 103 }); return [/<rect class="sel"/.test(s) && (s.match(/<rect class="sel"/g) || []).length === 1 && /<text class="on"[^>]*>12\/17</.test(s), '']; });
  const sp = S.sxBarsSvg([G(0, 4), G(1, 3), G(2, 3.5), G(3, -6)], -3.5, { w: 366, kind: 'spread' });
  // (1.71.1, the owner: the margin's pill says which way it covers — ">+3.5" for a −3.5 spread, never a bare "3.5" beside the caption's "−3.5")
  T('c14. a spread of −3.5: the threshold at a margin of 3.5 — 4 covers, 3 falls short, 3.5 a push; a loss drawn below the zero line', () => { const M = byV(sp), c = v => M.get(String(v).replace('-', '−')); return [c(4) === 'bo' && c(3) === 'bu' && c(3.5) === 'bp' && c(-6) === 'bu' && /<text class="tpt"[^>]*>&gt;\+3\.5</.test(sp), `${c(4)} ${c(3)} ${c(3.5)} ${c(-6)}`]; });
  const bn = S.sxBarsSvg([G(0, 1), G(1, 0), G(2, 1)], 0.5, { w: 366, kind: 'bin' });
  T('c15. a yes / no stat: Yes and No under no threshold line', () => [/>Yes</.test(bn) && />No</.test(bn) && !/class="th"/.test(bn) && (bn.match(/class="bo"/g) || []).length === 2 && (bn.match(/class="bu"/g) || []).length === 1, '']);
  T('c16. no games, no chart', () => [S.sxBarsSvg([], 10, {}) === '', '']);
  T('c17. every chart\'s words are clean (no undefined, NaN, null%)', () => [![svg, sv2, sp, bn].some(s => LOOK.test(s)), '']);
}

// ======== the hit rates
{
  const { S } = fresh();
  const k = S.sxKpiHtml(ENG.sxCalc(), { win: 'l10', opp: 'all', h2h: 'MIN', kind: 'n', side: 'o', lnTxt: '19.5' });
  const cell = w => (new RegExp(`data-v="${w}"[^>]*>(?:<i>[^<]*</i>)<b class="([a-z]+)">([^<]*)</b><small>([^<]*)</small>`).exec(k) || []).slice(1).join(' ');
  T('k1. L5 80% green, L10 56% amber, L15 27% red — each over its hits of the games', () => [cell('l5') === 'hi 80% 4/5' && cell('l10') === 'md 56% 5/9' && cell('l15') === 'lo 27% 3/11', `${cell('l5')} | ${cell('l10')} | ${cell('l15')}`]);
  T('k2. a window with no games says "—" and 0/0 in the muted colour', () => [cell('l20') === 'na — 0/0', cell('l20')]);
  T('k3. the window shown lit (L10), H2H against MIN', () => [/class="on" data-act="sxWin" data-v="l10"/.test(k) && /Against MIN/.test(k) && !/data-v="h2h"[^>]*disabled/.test(k), '']);
  T('k4. AVG MED DIFF STRK: +1.6 green on an Over, red on an Under; "2 over" green on an Over', () => { const u = S.sxKpiHtml(ENG.sxCalc(), { win: 'l10', opp: 'all', kind: 'n', side: 'u' }); return [/<i>DIFF<\/i><b class="hi">\+1\.6</.test(k) && /<i>DIFF<\/i><b class="lo">\+1\.6</.test(u) && /<i>STRK<\/i><b class="hi">2 over</.test(k) && /<i>STRK<\/i><b class="lo">2 over</.test(u) && /<i>AVG<\/i><b>21\.1</.test(k) && /<i>MED<\/i><b>21</.test(k), '']; });
  T('k5. no opponent: H2H can\'t be chosen; H2H chosen: it is lit and no window is', () => { const n = S.sxKpiHtml(ENG.sxCalc(), { win: 'l10', opp: 'all', kind: 'n' }), h = S.sxKpiHtml(ENG.sxCalc(), { win: 'l10', opp: 'h2h', h2h: 'MIN', kind: 'n' }); return [/data-v="h2h"[^>]*disabled/.test(n) && /class="on" data-act="sxWin" data-v="h2h"/.test(h) && !/class="on" data-act="sxWin" data-v="l10"/.test(h), '']; });
  T('k6. a yes / no stat: its rate and run only', () => { const b = S.sxKpiHtml({ ...ENG.sxCalc(), avg: 0.42, strk: { n: 1, side: 'u' } }, { win: 'l10', kind: 'bin', side: 'o' }); return [/class="sxk k2"/.test(b) && /<i>RATE<\/i><b>42%</.test(b) && /1 no</.test(b) && !/AVG/.test(b), '']; });
  T('k7. no sums at all (Real not read yet): every cell "—", the words clean', () => { const e = S.sxKpiHtml(null, { win: 'l10', opp: 'all', kind: 'n' }); return [!LOOK.test(e) && (e.match(/>—</g) || []).length >= 7, txt(e)]; });
  T('k8. the colours: 60%+ --ok, 40–60 --mid, under 40 --bad', () => [/color:var\(--ok\)/.test(rule('.sxk .hi')) && /color:var\(--mid\)/.test(rule('.sxk .md')) && /color:var\(--bad\)/.test(rule('.sxk .lo')), '']);
}

// ======== the search page, the detail page
{
  const { S, ui } = fresh();
  S.view.sx = { ...S.sxBlank(), back: {} };
  const h = S.sxSearchHtml();
  T('s1. nothing typed: "This game" — both teams, then its players by team — and the recent lookups', () => [/<div class="sec">This game · SAC @ MIN<\/div>/.test(h) && />Kings<\/button>/.test(h) && />Timberwolves<\/button>/.test(h) && /sxqh[^>]*>SAC</.test(h) && />Anthony Edwards</.test(h) && /<div class="sec">Recent<\/div>/.test(h) && /<b>Connor McDavid<\/b><span class="dim">EDM · C · NHL<\/span>/.test(h), txt(h).slice(0, 300)]);
  T('s2. the sports: this game\'s first, then all, as a row that scrolls; Players | Teams', () => [/data-sxr="sp"><button class="on" data-act="sxSp" data-v="cur"[^>]*>NBA · this game<\/button><button class="" data-act="sxSp" data-v="all"/.test(h) && /data-act="sxEnt" data-v="p">Players</.test(h), '']);
  S.view.sx.q = 'sa';
  const r = S.sxSearchHtml();
  T('s3. a search: one row a result, each one tap (sxPick), another sport named', () => [(r.match(/class="sxi" data-act="sxPick" data-i="\d"/g) || []).length === 2 && /<b>Connor McDavid<\/b><span class="dim">EDM · C · NHL</.test(r) && !/Domantas Sabonis<\/b><span class="dim">[^<]*NBA/.test(r), '']);
  T('s4. the search words are clean', () => [!LOOK.test(txt(h) + txt(r)), '']);
  // the detail
  S.view.sx = { ...S.sxBlank(), mode: 'p', sel: { k: 'p', sp: 'nba', id: 101, n: 'Domantas Sabonis', key: 'SAC', tid: 901, pos: 'C' }, stat: 'pts', line: 19.5, back: {} };
  const m = S.sxModel(), d = S.sxDetailHtml(m);
  T('d1. the head: ‹, the name, the team key, the position and sport, the next game — a tap on it keeps only that opponent', () => [/<button class="sxbk" data-act="sxClose"[^>]*>‹<\/button><b>Domantas Sabonis<\/b><span class="badge2">SAC<\/span><\/div><div class="sxsub dim small">C · NBA · <button class="lnk sxmu" data-act="sxOpp" data-v="h2h"[^>]*>SAC vs MIN · Thu 10:00 PM<\/button>/.test(d), (/<div class="sxh">.*?<\/div><div class="sxsub[^]*?<\/div>/.exec(d) || [''])[0]]);
  T('d2. a status that isn\'t "active" is said, amber', () => { const h2 = S.sxHeadHtml({ ...m, card: { ...m.card, status: 'Questionable' } }), h3 = S.sxHeadHtml({ ...m, card: { ...m.card, status: 'Active' } }); return [/<span class="badge2 newsb hard">Questionable<\/span>/.test(h2) && !/newsb/.test(h3), '']; });
  T('d3. the stats as pills, the periods this stat has, the line − 19.5 + with Over | Under, the lines to snap to', () => [/data-sxr="st"><button class="on" data-act="sxStat" data-v="pts"/.test(d) && /data-act="sxPart" data-v="q1">1Q</.test(d) && /data-act="sxLine" data-v="-1"[^>]*>−<\/button><input type="text" inputmode="decimal" data-sxl value="19\.5"/.test(d) && /class="on" data-act="sxSide" data-v="o">Over</.test(d) && /data-act="sxSnap" data-v="21\.5"[^>]*>L10 21\.5</.test(d) && !/Posted/.test(d), '']);
  // (1.71.0, the lead's merge: the engine's parts are the ones besides the whole game — Full is the page's own, first and on by default. Before
  //  the fix a full-game deep link ("Pts + Ast Under 32.5") opened on 1Q with no Full pill at all)
  T('d3b. the parts: Full first and on by default, then the stat\'s own (1Q 1H) — none of them "full" twice', () => [/data-act="sxPart" data-v="full">Full<\/button><button class="" data-act="sxPart" data-v="q1">1Q</.test(d) && /<button class="on" data-act="sxPart" data-v="full">/.test(d) && (d.match(/data-v="full"/g) || []).length === 1 && m.part === 'full', `part ${m.part}`]);
  T('d4. the parts in one column, each its own region: head, stats, line, snaps, hit rates, chart, filters, splits, log', () => [['hd', 'st', 'ln', 'sn', 'kp', 'ch', 'fl', 'sp', 'lg'].every(k => d.includes(`<div data-sxp="${k}">`)) && /<div class="tbl sxlog">/.test(d), '']);
  T('d5. the game log: every game, the stat coloured by the line, each row a tap as its bar', () => [(d.match(/<tr class="[^"]*" data-act="sxBar" data-g="\d+"/g) || []).length === 12 && /<td class="sxv o">24</.test(d) && /<td class="sxv u">18</.test(d) && /<td class="sxv p">19\.5</.test(d), '']);
  T('d5b. an Under: the log\'s numbers coloured as its bars — green under the line, red over it', () => { const u = S.sxDetailHtml({ ...m, side: 'u' }); return [/<td class="sxv u">24</.test(u) && /<td class="sxv o">18</.test(u) && /<td class="sxv p">19\.5</.test(u), '']; });
  T('d5c. a bar tapped: the strip\'s number coloured as its bar — red on an Under for 24 over 19.5, green on an Over', () => { const g = m.games.find(x => +x.v === 24), q2 = { ...m.q, bar: g && g.gid }, u = S.sxDetailHtml({ ...m, side: 'u', q: q2 }), o = S.sxDetailHtml({ ...m, side: 'o', q: q2 }); return [!!g && /<b class="under">24 /.test(u) && /<b class="over">24 /.test(o), '']; });
  T('d6. the filters: window, venue, opponent, season, a teammate', () => [/<span>Window<\/span>/.test(d) && /<span>Venue<\/span>/.test(d) && /<span>Opponent<\/span>[^]*vs MIN/.test(d) && /<span>Season<\/span>/.test(d) && /<span>Teammate<\/span>[^]*Choose a teammate/.test(d), '']);
  T('d7. the detail\'s words are clean', () => [!LOOK.test(txt(d)), (txt(d).match(LOOK) || [''])[0]]);
  // a team's page, the lens, a margin
  S.view.sx = { ...S.sxBlank(), mode: 't', sel: { k: 't', sp: 'nba', id: 902, n: 'Minnesota Timberwolves', key: 'MIN' }, lens: 'game', stat: 'mar', line: -3.5, back: {} };
  const t = S.sxDetailHtml(S.sxModel());
  T('d8. a team: For · Against · Game, the margin against a spread — its number signed, no Over | Under', () => [/class="on" data-act="sxLens" data-v="game"/.test(t) && /data-sxl value="−3\.5"/.test(t) && !/data-act="sxSide"/.test(t) && /<span>Teammate</.test(t) === false, '']);
  // nothing from the engine at all: the page still draws, honestly
  // (1.71.0, the lead's merge: AVG MED DIFF were the whole season's beside the chart's ten bars — the margin view said AVG −2.1 over bars that averaged −1.8)
  T('d8b. AVG MED DIFF are the window\'s (L10\'s under L10): the page asks the sums again for the games the chart shows', () => { const seen = []; S.setEng({ sxCalc: (gs, ...a) => { seen.push(gs.length); return { ...ENG.sxCalc(), avg: gs.length, med: gs.length, diff: gs.length }; } }); const mm = S.sxModel(); S.setEng(ENG); return [mm.cg.length === 10 && seen.includes(mm.games.length) && seen.includes(10) && mm.calc.avg === 10 && mm.calc.med === 10 && mm.calc.diff === 10 && mm.calc.w, `${seen} → ${mm.calc.avg}`]; });
  T('d9. Real not read yet (no stats, no games): the page draws its head and nothing false', () => { S.setEng({ sxStats: () => [], sxSeries: () => null, sxEnt: () => ({ st: 'load' }) }); S.view.sx = { ...S.sxBlank(), mode: 'p', sel: { k: 'p', sp: 'nba', id: 5, n: 'Someone' }, back: {} }; const e = S.sxDetailHtml(S.sxModel()); S.setEng(ENG); return [/<b>Someone<\/b>/.test(e) && !LOOK.test(txt(e)), txt(e)]; });
  void ui;
}

// ======== routing: open, the redraw rule, back
{
  const { S, ui } = fresh();
  ui.body.scrollTop = 345;
  S.sxAct('sxOpen', { dataset: {} });
  T('r1. 🔍 opens the search, keeping where the panel was (its tab, its reading, its scroll)', () => [S.view.sx && S.view.sx.mode === 'search' && S.view.sx.back.tab === 'props' && S.view.sx.back.which === 'pre' && S.view.sx.back.scroll === 345 && ui.body.innerHTML.startsWith('<div data-view="sx"'), JSON.stringify(S.view.sx && S.view.sx.back)]);
  T('r2. the head\'s 🔍 lit while it is open, its search bar shown', () => [/class="pin on" data-act="sxOpen"[^>]*>🔍<\/button>/.test(S.headHtml()) && ui.sxBar.style.display === '', ui.sxBar.style.display]);
  const n0 = ui.body.sets; S.render(); S.render(); S.cur.game = { ...GAME, homeTeamScore: 80 }; S.render();
  T('r3. the body is not drawn again while nothing it shows changed — a score, the live ticks', () => [ui.body.sets === n0, `${n0} → ${ui.body.sets}`]);
  S.bumpV(); S.render();
  T('r4. …and is, once the engine has something new (sxVer)', () => [ui.body.sets === n0 + 1, `${ui.body.sets}`]);
  T('r5. the games bar and the watch bar hide while it is open', () => { S.view.wPend = { x: 1 }; S.cur.data = REC; S.glDraw(); S.watchBarShow(); const hid = ui.gl.style.display === 'none' && ui.wbar.style.display === 'none'; S.cur.data = null; S.view.wPend = null; return [hid && /&& !view\.sx, ix = show/.test(SRC), `${ui.gl.style.display} ${ui.wbar.style.display}`]; });
  S.view.settings = true; S.render();
  T('r6. ⚙ still wins over 🔍 — and its bar hides', () => [!ui.body.innerHTML.startsWith('<div data-view="sx"') && ui.sxBar.style.display === 'none', ui.body.innerHTML.slice(0, 60)]);
  S.view.settings = false; S.render();
  T('r7. ⚙ closed: back on the explorer', () => [ui.body.innerHTML.startsWith('<div data-view="sx"'), '']);
  // a search, a player from it, back to the search and its scroll
  S.sxInput('sa'); fire();
  T('r8. the search field\'s words become the search (200 ms on)', () => [S.view.sx.q === 'sa' && /class="sxi" data-act="sxPick"/.test(ui.body.innerHTML), S.view.sx.q]);
  ui.body.scrollTop = 120;
  S.sxAct('sxPick', { dataset: { i: '0' } });
  T('r9. a result opens his page, its way back the search', () => [S.view.sx.mode === 'p' && S.view.sx.sel.id === 101 && S.view.sx.ret && S.view.sx.ret.q === 'sa' && S.view.sx.ret.scroll === 120 && S.view.sx.back.tab === 'props', JSON.stringify(S.view.sx.ret)]);
  T('r10. his page drawn from its top; the search bar hidden', () => [ui.body.scrollTop === 0 && ui.sxBar.style.display === 'none' && /data-sxp="kp"/.test(ui.body.innerHTML), `${ui.body.scrollTop}`]);
  S.sxAct('sxStat', { dataset: { v: 'reb' } });
  T('r11. a stat: its own line again (the default), the tapped game let go', () => [S.view.sx.stat === 'reb' && S.view.sx.line === null && S.view.sx.bar === null, '']);
  S.sxAct('sxLine', { dataset: { v: '1' } });
  T('r12. + raises the line a step on the half-point grid (from the snap, L10 21.5 → 22.5)', () => [S.view.sx.line === 22.5, S.view.sx.line]);
  S.sxAct('sxBar', { dataset: { g: '103' } }); const tapped = S.view.sx.bar; S.sxAct('sxBar', { dataset: { g: '103' } });
  T('r13. a bar tapped shows its game; tapped again, let go', () => [tapped === '103' && S.view.sx.bar === null, `${tapped} ${S.view.sx.bar}`]);
  S.sxAct('sxWin', { dataset: { v: 'h2h' } }); const h2 = S.view.sx.opp; S.sxAct('sxWin', { dataset: { v: 'l5' } });
  T('r14. H2H keeps the opponent\'s games; a window lets it go', () => [h2 === 'h2h' && S.view.sx.opp === 'all' && S.view.sx.win === 'l5', `${h2} ${S.view.sx.opp}`]);
  S.sxAct('sxClose', { dataset: {} });
  T('r15. ‹ from his page: the search again, its words and its scroll', () => [S.view.sx && S.view.sx.mode === 'search' && S.view.sx.q === 'sa' && ui.body.scrollTop === 120 && ui.sxIn.value === 'sa', `${S.view.sx && S.view.sx.mode} ${ui.body.scrollTop}`]);
  S.view.tab = 'team'; ui.body.scrollTop = 9; // (the explorer's own scroll)
  S.sxAct('sxClose', { dataset: {} });
  T('r16. ‹ from the search: the panel as it was — its tab, its reading — and its scroll put back after the draw', () => [S.view.sx === null && S.view.tab === 'props' && S.view.which === 'pre' && ui.body.scrollTop === 345 && !ui.body.innerHTML.startsWith('<div data-view="sx"'), `${S.view.tab} ${ui.body.scrollTop}`]);
  // the game changed meanwhile
  S.sxAct('sxOpen', { dataset: {} }); S.cur.key = 'nba:78'; S.view.tab = 'team'; S.sxAct('sxClose', { dataset: {} });
  T('r17. the game on screen changed meanwhile: back to the new game\'s own view, not the old tab', () => [S.view.sx === null && S.view.tab === 'team', S.view.tab]);
  // the head's other buttons, and a click routed through onClick
  S.cur.key = 'nba:77';
  const tgt = (act, inHead) => { const t = { dataset: { act }, closest: sel => (sel === '[data-tab],[data-act],[data-which]' ? t : sel === '.head' && inHead ? {} : null) }; return { target: t }; };
  S.onClick(tgt('sxOpen', true));
  T('r18. a click on 🔍 goes through the panel\'s own click (onClick → sxAct)', () => [!!S.view.sx, '']);
  S.onClick(tgt('sxOpen', true));
  T('r19. 🔍 tapped while open closes it', () => [S.view.sx === null, '']);
  S.onClick(tgt('sxOpen', true)); S.onClick(tgt('pickHead', true));
  T('r20. 🎯 from the head lets 🔍 go and opens the picker', () => [S.view.sx === null && !!S.view.pick, `${!!S.view.sx} ${!!S.view.pick}`]);
}

// ======== the line typed
{
  const { S } = fresh();
  T('t1. the line as typed: "24,5", "−5.5", "+3" — and nothing for words', () => [S.sxNumIn('24,5') === 24.5 && S.sxNumIn('−5.5') === -5.5 && S.sxNumIn('+3') === 3 && S.sxNumIn('abc') === null && S.sxNumIn('') === null, '']);
  S.sxStart({ mode: 'p', sel: { k: 'p', sp: 'nba', id: 101, n: 'Domantas Sabonis', key: 'SAC', tid: 901 }, stat: 'pts' });
  timers.length = 0; S.sxLineType('24,5'); const before = S.view.sx.line; fire();
  T('t2. read 300 ms after the last change (a timer, never a key)', () => [before === null && S.view.sx.line === 24.5, `${before} → ${S.view.sx.line}`]);
  S.sxLineType('26', true);
  T('t3. …and at once when the field is left', () => [S.view.sx.line === 26, S.view.sx.line]);
}

// ======== the deep links
{
  const { S, ui } = fresh({ data: REC, phase: 'done' });
  S.sxGo({ t: REC.pred.player_props[1], rec: REC, kind: 'p', pk: 'Under 5.5' });
  T('l1. a 1Q prop opens his page on Points · 1Q, its line and side, the reading\'s projection and tonight\'s opponent', () => { const q = S.view.sx; return [q.mode === 'p' && q.sel.id === 101 && q.stat === 'pts' && q.part === 'q1' && q.line === 5.5 && q.side === 'u' && q.from.proj === 4.9 && q.from.opp === 902 && q.from.mk === '1st Quarter Points' && q.back.tab === 'props', JSON.stringify({ stat: q.stat, part: q.part, line: q.line, side: q.side, from: q.from })]; });
  S.sxAct('sxClose', { dataset: {} });
  T('l2. ‹ from a deep link: straight back to the panel', () => [S.view.sx === null && S.view.tab === 'props', '']);
  S.sxGo({ t: REC.pred.team_picks[1], rec: REC, kind: 't', pk: 'MIN -3.5' });
  T('l3. a spread pick opens the team on Game · the margin at −3.5', () => { const q = S.view.sx; return [q.mode === 't' && q.sel.id === 902 && q.lens === 'game' && q.stat === 'mar' && q.line === -3.5, JSON.stringify({ lens: q.lens, stat: q.stat, line: q.line })]; });
  S.sxAct('sxClose', { dataset: {} });
  S.sxGo({ t: REC.pred.team_picks[0], rec: REC, kind: 't', pk: 'Over 226.5' });
  T('l4. a game\'s total (no one side): the search, on teams — this game\'s two first', () => [S.view.sx.mode === 'search' && S.view.sx.ent === 't', JSON.stringify({ mode: S.view.sx.mode, ent: S.view.sx.ent })]);
  S.sxAct('sxClose', { dataset: {} });
  // the decoration: a card's name and a market's words become the tap; nothing in .nolog
  const nm = El('b', '', 'Domantas Sabonis'), mk = El('span', 'dim', 'Points'), ln = El('span', 'over', 'Over 19.5'), lb = El('span', 'lbl', '', [nm, mk, ln]); El('div', 'row', '', [lb]);
  const nm2 = El('b', '', 'Domantas Sabonis'), lb2 = El('span', 'lbl', '', [nm2, El('span', 'dim', 'Points'), El('b', '', '19.5')]); El('div', 'mbbox nolog', '', [lb2]);
  const tm = El('span', 'dim', 'Spread'), tb = El('b', '', 'MIN -3.5'), lb3 = El('span', 'lbl', '', [tm, tb]); El('div', 'row', '', [lb3]);
  const un = El('b', '', 'Nobody Here'), lb4 = El('span', 'lbl', '', [un, El('span', 'dim', 'Points'), El('b', '', '9.5')]); El('div', 'row', '', [lb4]);
  ui.body.lbl = [lb, lb2, lb3, lb4];
  S.sxDeco();
  T('l5. a prop card\'s name and a team pick\'s market words become the tap (sxFrom) — never inside .nolog, never a name the reading hasn\'t', () => [nm.dataset.act === 'sxFrom' && nm.classList.contains('sxn') && tm.dataset.act === 'sxFrom' && tm.classList.contains('sxm') && !nm2.dataset.act && !un.dataset.act && !mk.dataset.act, `${nm.dataset.act} ${tm.dataset.act} ${nm2.dataset.act} ${un.dataset.act}`]);
  S.sxFromEl(nm);
  T('l6. the name tapped: his page on the card\'s own line', () => [S.view.sx && S.view.sx.mode === 'p' && S.view.sx.line === 19.5 && S.view.sx.side === 'o' && S.view.sx.stat === 'pts' && S.view.sx.part === 'full', JSON.stringify(S.view.sx && { line: S.view.sx.line, stat: S.view.sx.stat })]);
  S.sxAct('sxClose', { dataset: {} });
  S.sxFromEl(tm);
  T('l7. the market\'s words tapped: the team on its own line', () => [S.view.sx && S.view.sx.mode === 't' && S.view.sx.line === -3.5, '']);
  S.sxAct('sxClose', { dataset: {} });
  T('l8. the Projections tab\'s opened player: a "Game log" link (no "›": v128 keeps that mark to the live numbers), which opens the page', () => { const h = S.sxPlLink({ player: 'Domantas Sabonis', team: 'SAC' }, REC); S.sxFromEl({ dataset: { act: 'sxFrom', sxp: 'Domantas Sabonis', sxt: 'SAC' } }); const ok = /data-act="sxFrom" data-sxp="Domantas Sabonis"[^>]*>Game log and hit rates</.test(h) && !/›/.test(h) && S.view.sx && S.view.sx.mode === 'p' && S.view.sx.sel.id === 101; S.sxAct('sxClose', { dataset: {} }); return [ok, h]; });
  T('l9. the expansion takes it as its own whole piece, between the hockey and baseball ladders', () => [/\$\{hkSvLadderHtml\(x, r\)\}\$\{sxPlLink\(x, r\)\}\$\{bbLadHtml\(x, r\)\}/.test(SRC), '']);
  // the head's keys in play
  const tn = { nodeType: 3, data: 'SAC 81-77 MIN', replaceWith(...n) { hs.childNodes = n; } }, hs = { classList: { contains: () => false }, childNodes: [tn] };
  ui.head.querySelector = s => (s === '.hsc' ? hs : null);
  S.sxHeadDeco();
  const keys = hs.childNodes.filter(x => x.dataset && x.dataset.act === 'sxFrom');
  T('l10. in play the head\'s two team keys become the tap, the score between them as it was', () => [keys.length === 2 && keys[0].textContent === 'SAC' && keys[1].dataset.sxs === 'h' && hs.childNodes.map(x => x.textContent ?? x.data).join('') === 'SAC 81-77 MIN', hs.childNodes.map(x => x.textContent ?? x.data).join('|')]);
  S.sxFromEl(keys[1]);
  T('l11. the home key tapped: the home team\'s page', () => [S.view.sx && S.view.sx.mode === 't' && S.view.sx.sel.id === 902, JSON.stringify(S.view.sx && S.view.sx.sel)]);
}

// ======== the source: no key handler, no read, nothing kept or told
T('n1. the page block is there, before renderInner (renderInner and renderInner0 stay side by side — v162 reads them so), its stand-ins for the engine last', () => [B0 > 0 && B0 < B2 && (B1 < 0 || (B1 > B0 && B1 < B2)), `${B0} ${B1} ${B2}`]);
T('n2. no keyboard anywhere in it — the line is read on input and change only', () => [!/keydown|keyup|keypress|accesskey|keyCode|\be\.key\b/.test(PAGE), (PAGE.match(/keydown|keyup|keypress|accesskey/) || [''])[0]]);
T('n3. it reads nothing of Real, keeps nothing, tells no one: no realGet, bgGet, fetch, GM_*, gs(, askClaude, edgeSend, note(', () => [!/\brealGet|\bbgGet|\bfetch\(|GM_[a-z]+\(|\bgs\(|\bgsOk\(|askClaude|claudeJson|edgeSend|\bnote\(|noteOnce\(/i.test(PAGE), (PAGE.match(/\brealGet|\bbgGet|\bfetch\(|GM_[a-z]+\(|\bgs\(|askClaude|edgeSend|\bnote\(/i) || [''])[0]]);
T('n4. no price words: no odds, price, value or edge on the page', () => [!/\b(odds|price|edge|value bet|\+EV)\b/i.test(txt(PAGE.replace(/\/\*[\s\S]*?\*\/|\/\/[^\n]*/g, '').replace(/`/g, ' '))), '']);
T('n5. the head\'s 🔍 on the phone\'s folded home too (beside 🎯)', () => [/data-act="pickHead" title="Pick games to read">🎯<\/button>\$\{sxPin\(\)\}/.test(SRC) && /⧉<\/button>\$\{sxPin\(\)\}/.test(SRC), '']);
T('n6. the search bar drawn once in mount (like the find box), routed with the composition guard, fitted, flex:none on a phone', () => [/<div class="sxbar" style="display:none"><input type="search" data-sx /.test(SRC) && /el\.dataset\.sx != null && !e\.isComposing\) sxInput/.test(SRC) && /\[ui\.find, ui\.gl, ui\.wbar, ui\.sxBar\]/.test(SRC) && /ui\.sxBar\.offsetHeight/.test(SRC) && /flex:none/.test(rule('.wrap.ph .sxbar')), '']);
T('n7. no text under 11 px in its rules', () => { const bad = rules.filter(([s, b]) => /\.sx/.test(s) && /font-size:\s*([\d.]+)px/.test(b) && +/font-size:\s*([\d.]+)px/.exec(b)[1] < 11); return [!bad.length, bad.map(x => x[0]).join(' | ')]; });
// (1.71.1, the owner: "Compact vertical margins/padding across the control stack on narrow viewports … without hurting touch targets (>= 36–40px
//  tap height on interactive controls)" — every control 40 px (the search's result rows 44), the AVG / MED / DIFF / STRK tiles no buttons; was 44 px)
T('n8. a phone\'s taps 40 px: the pills, the switches, the hit-rate cells, the line\'s − + and field, ‹, Try again; the result rows 44', () => [/min-height:40px/.test(rule('.wrap.ph :is(.sxbar input,.sxv .fc button,.sxv .sw button,.sxv .btn,.sxk button,.sxln input,.sxbk,.sxpl .lnk,.sxag)')) && /min-height:44px/.test(rule('.wrap.ph .sxi')), '']);
// ---- its review (Fable, adversarial, on the merged build): each check fails on the build before the fix
{
  const { S, ui } = fresh({ data: REC }); void ui;
  const P = { ...S.sxBlank(), mode: 'p', sel: { k: 'p', sp: 'nba', id: 101, n: 'Domantas Sabonis', key: 'SAC', tid: 901 }, back: {} };
  // F2 (a): a page drawn while Real can't be read is drawn again — and read — once it can
  T('rv1. F2: the page\'s signature holds the read gate, so "Waiting for Real to sign in" is drawn again when the sign-in lands', () => { S.view.sx = { ...P }; if (S.setRead) S.setRead(false); const a = S.sxSig(); if (S.setRead) S.setRead(true); const b = S.sxSig(); if (S.setRead) S.setRead(false); return [!!S.setRead && a !== b, `${a.slice(-12)} → ${b.slice(-12)}`]; });
  // F2 (b): no promise of a read that never comes — a failure offers Try again, a tap that forgets it
  T('rv2. F2: a read failed a moment ago — "Try again" on the page (no "asked again in a minute" anywhere); the tap forgets the failure and draws', () => {
    if (!S.errSet || !S.sxFailing) return [false, 'no sxFailing'];
    S.view.sx = { ...P }; S.errSet('/players/101/sport/nba', Date.now()); S.setEng({ sxEnt: sel => ({ st: 'err', why: 'Real didn\'t answer for Domantas Sabonis', card: { n: sel.n, key: sel.key } }) });
    const h = S.sxDetailHtml(S.sxModel()); S.setEng(ENG);
    const tap = /data-act="sxAgain"/.test(h); S.sxAct('sxAgain', { dataset: {} });
    return [tap && !/again in a minute/.test(SRC) && S.sxFailing() === false, txt(h).slice(0, 200)];
  });
  T('rv3. F2: no failure, no Try again', () => { if (S.errClear) S.errClear(); S.view.sx = { ...P }; const h = S.sxDetailHtml(S.sxModel()); return [!/sxAgain/.test(h), '']; });
  // F3: a spread keeps no hidden Under
  T('rv4. F3: Under picked on Points, then the margin (no side switch): its hit rates are "covered" — the sums are asked with Over', () => {
    const seen = []; S.setEng({ sxCalc: (gs, line, side, kind) => { seen.push(`${side}:${kind}`); return ENG.sxCalc(); } });
    S.view.sx = { ...S.sxBlank(), mode: 't', sel: { k: 't', sp: 'nba', id: 902, n: 'Minnesota Timberwolves', key: 'MIN' }, lens: 'game', stat: 'mar', line: -3.5, side: 'u', back: {} };
    const m = S.sxModel(), h = S.sxDetailHtml(m); S.setEng(ENG);
    return [m.side === 'o' && seen.length && seen.every(x => x === 'o:spread') && !/short/.test(h.match(/<div class="sxk">[\s\S]*?<\/div>/)?.[0] || ''), seen.join()];
  });
  // F4: the player's position goes to the stat list
  T('rv5. F4: the stats asked by his position (the card\'s, else the row\'s) — a receiver, a goalie, a pitcher opens on his own', () => {
    const seen = []; S.setEng({ sxStats: (sp, k, lens, pos) => { seen.push(pos); return ENG.sxStats(sp, k, lens); } });
    S.view.sx = { ...P, sel: { ...P.sel, pos: 'C' } }; S.sxModel();
    S.setEng({ sxEnt: sel => ({ st: 'ok', card: { n: sel.n, key: sel.key, team: { id: 901, key: 'SAC', name: 'Kings' }, pos: 'G' } }) }); S.sxModel(); S.setEng(ENG);
    return [seen[0] === 'C' && seen[seen.length - 1] === 'G', seen.join()];
  });
  // F7: search 350 ms after the last letter
  T('rv6. F7: the search reads 350 ms after the last letter (the spec\'s), not 200', () => { S.view.sx = { ...S.sxBlank(), mode: 'search', back: {} }; timers.length = 0; S.sxInput('Sab'); const t = timers.find(([, ms]) => ms === 350); timers.length = 0; return [!!t, '']; });
  // N8: a window past the games read
  T('rv7. N8: a part read for the newest 10 of more games — L15 / L20 say "10 read", never a rate over 10 under L15', () => {
    const k = S.sxKpiHtml(ENG.sxCalc(), { win: 'l10', kind: 'n', side: 'o', lnTxt: '5.5', cap: 10 });
    const cell = lab => (k.match(new RegExp(`<button[^>]*><i>${lab}</i>[\\s\\S]*?</button>`)) || [''])[0];
    return [/—/.test(cell('L15')) && /10 read/.test(cell('L15')) && /disabled/.test(cell('L20')) && /%/.test(cell('L10')) && !/disabled/.test(cell('L10')), cell('L15')];
  });
  // N10: one snap lit
  T('rv8. N10: two snaps of the same number — only the first lit', () => {
    S.setEng({ sxSnaps: () => [{ k: 'posted', label: 'Posted', v: 21.5 }, { k: 'l10', label: 'L10', v: 21.5 }] });
    S.view.sx = { ...P, line: 21.5 }; const h = S.sxDetailHtml(S.sxModel()); S.setEng(ENG);
    const sn = (h.match(/data-sxr="sn">[\s\S]*?<\/div>/) || [''])[0];
    return [(sn.match(/class="on"/g) || []).length === 1, sn];
  });
  // N6: no dead 🔍 while the no-key panel is ⚙ alone
  T('rv9. N6: with no key before ⚙\'s first Done the head has no 🔍; with the short view it has', () => {
    if (!S.setNoKey) return [false, 'no setter'];
    S.cur.phase = 'nokey'; S.setNoKey(true); const a = S.sxPin(); S.setNoKey(false); const b = S.sxPin(); S.cur.phase = 'idle';
    return [a === '' && /🔍/.test(b), JSON.stringify([a, b.slice(0, 40)])];
  });
}
// (the lead's look at the rebuilt previews) a margin's legend: a whole-number spread pushes at its number — never "a 2 margin covers −2"
{
  const { S } = fresh({ data: REC });
  const lg = line => { S.view.sx = { ...S.sxBlank(), mode: 't', sel: { k: 't', sp: 'nba', id: 902, n: 'Minnesota Timberwolves', key: 'MIN' }, lens: 'game', stat: 'mar', line, back: {} }; return txt(S.sxDetailHtml(S.sxModel())); };
  const a = lg(-2), b = lg(-3.5);
  // (1.71.1, the owner: the margin said with its sign, "matching the caption (a margin over +2 covers)")
  T('rv11. the margin\'s legend: −2 — a margin over +2 covers, +2 pushes; −3.5 — a margin over +3.5 covers', () => [/dashed: −2 — a margin over \+2 covers, \+2 pushes/.test(a) && /dashed: −3\.5 — a margin over \+3\.5 covers(?!,)/.test(b) && !/margin covers/.test(a + b), [a.match(/dashed:[^·]*/), b.match(/dashed:[^·]*/)].join(' | ')]);
}
// N5: a name whose card market isn't one of his props opens his page on its default stat — never another prop's line
{
  const { S, ui } = fresh({ data: REC });
  const nm = El('b', '', 'Domantas Sabonis'), dim = El('span', 'dim', 'Rebounds'), pk = El('b', '', 'Over 9.5');
  const lb = El('div', 'lbl', '', [nm, dim, pk]); El('div', 'row', '', [lb]);
  ui.body.lbl = [lb]; S.sxDeco();
  let go = null; S.setEng({ sxResolve: (t, rec, kind) => { go = t; return ENG.sxResolve(t, rec, kind); } });
  S.sxFromEl(nm); S.setEng(ENG);
  T('rv10. N5: the name on a Rebounds card he has no prop of opens his page with no market and no line (not his Points prop\'s 19.5)', () => [nm.dataset.act === 'sxFrom' && go && !go.market && go.line == null && (S.view.sx && S.view.sx.line == null) && !(S.view.sx && S.view.sx.from && S.view.sx.from.line != null), JSON.stringify({ go, line: S.view.sx && S.view.sx.line, from: S.view.sx && S.view.sx.from })]);
}
done();
