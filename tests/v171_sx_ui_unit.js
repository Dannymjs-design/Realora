// 1.71.0 (U) — the stat explorer's page (🔍): a PickFinder-style look at any player's or team's game log against a line, inside the panel
// (the owner, Dec 21 2026). This test covers the page only — the builders on made-up data, the routing, the redraw rule and the deep links;
// (1.71.3: the page laid out anew — the third critique's 49 findings, tests/v1713_sx_page_unit.js —, so the markup these checks read moved;
// each says where, and what it checks is as it was.)
// the engine (what it reads of Real, the stats each sport has, the sums) is v171_sx_engine_unit's. Where a check needs the engine's answer
// it hands the page its own stand-ins (setEng, below: the engine's names are function bindings), so nothing here hangs on the engine's numbers.
const fs = require('fs'), path = require('path');
const { load, check, done, hasName } = require('./_script');
const FILE = process.env.RP_FILE || path.join(__dirname, '..', 'real-predictor.user.js');
const SRC = fs.readFileSync(FILE, 'utf8');
const T = (what, f) => { let r; try { r = f(); } catch (e) { r = [false, 'threw: ' + (e && e.stack ? e.stack.split('\n').slice(0, 3).join(' | ') : e)]; } check(what, !!r[0], r[1]); };
const has = n => /\(/.test(n) || hasName(SRC)(n.replace(/^~/, ''));
const SPI = /<svg class="spi"[\s\S]*?<\/svg>/g; // (feedback batch, Dec 27 2026: a small drawing of the sport stands before these words)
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
  'sxBarsSvg', 'sxKpiHtml', '~sxAvgHtml', '~confClass', 'sxSearchHtml', '~sxSee', 'sxDetailHtml', 'sxHeadHtml', 'sxModel', 'sxSig', 'sxAct', 'sxStart', 'sxGo', 'sxFromEl', 'sxDeco', 'sxHeadDeco', 'sxPlLink', 'sxBlank', 'sxNumIn', 'sxLineType', 'sxInput', 'sxBarShow', '~nvPlace', '~nvOn', '~nvRowHtml', 'sxFmt', 'setRead(v) { appHeaders = v ? { x: 1 } : null; }', 'errSet(p, t) { sxErr.set(p, t); }', 'errClear() { sxErr.clear(); }', 'sxFailing', 'setNoKey(v) { settings.noKeyShort = !v; }'];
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
  sxSnaps: (sel, q) => [...(q.from && q.from.line != null ? [{ k: 'posted', label: 'Posted', v: q.from.line }] : []), { k: 'proj', label: 'Proj', v: 20.5 } /* (1.74.0: averages alone are no row) */, { k: 'l10', label: 'L10', v: 21.5 }],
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
  const svg = S.sxBarsSvg(GAMES.slice(0, 10), 19.5, { w: 390, key: 'k', proj: 21.8 }); // (1.71.2: a phone's full width — the line's pill has its own column at the right now)
  const bars = svg.match(/<rect class="b[oupn]( ax)?" /g) || [], hits = svg.match(/<rect class="hit" data-act="sxBar" data-g="\d+"/g) || [];
  T('c1. one bar a game with a number (the game with none has none), one tap column for every game', () => [bars.length === 9 && hits.length === 10, `${bars.length} bars, ${hits.length} taps`]);
  // (a bar's colour by its value: the bars and their value labels are drawn in the same order, a game with a number each)
  const byV = s => { const b = [...s.matchAll(/<rect class="(b[oupn])[^"]*" x=/g)].map(m => m[1]), v = [...s.matchAll(/<text class="v[^"]*"[^>]*>([^<]*)</g)].map(m => m[1]); return new Map(v.map((x, i) => [x, b[i]])); };
  const cls = v => byV(svg).get(String(v)) || '';
  T('c2. an Over: green over the line, red under it, grey a push (24, 18, 19.5 against 19.5)', () => [cls(24) === 'bo' && cls(18) === 'bu' && cls(19.5) === 'bp', `${cls(24)} ${cls(18)} ${cls(19.5)}`]);
  // (1.71.0, the lead's merge: the bars agree with the hit rates over them — green where the side picked wins. An Under at 100% used to draw every bar red)
  T('c3. an Under: green under the line, red over it, a push grey — the bars agree with the hit rates', () => { const u = S.sxBarsSvg(GAMES.slice(0, 10), 19.5, { w: 366, key: 'k', proj: 21.8, side: 'u' }), M = byV(u); return [M.get('24') === 'bu' && M.get('18') === 'bo' && M.get('19.5') === 'bp', `${M.get('24')} ${M.get('18')} ${M.get('19.5')}`]; });
  // (1.71.3: the plot is 150 px tall from 22, its pill 20 px)
  T('c4. the dashed threshold sits at the line (top 22 + (30 − 19.5) / 30 × 150 = 74.5) with its pill on the right', () => { const m = /<line class="th" x1="[\d.]+" x2="([\d.]+)" y1="([\d.]+)"/.exec(svg), p = /<svg class="sxc sxax"[\s\S]*<rect class="tpb" x="[\d.]+" y="([\d.]+)"[^>]*\/><text class="tpt"[^>]*>19\.5</.exec(svg); return [m && +m[2] === 74.5 && p && Math.abs(+p[1] + 10 - 74.5) < 0.11, `${m && m[2]} pill centred at ${p && +p[1] + 10}`]; }); // (1.71.2, F29: the pill in a column of its own at the right, at the line's height — a long chart scrolls under it no more)
  T('c5. the projection is a faint dotted line of its own', () => [/<line class="pj" [^>]*y1="([\d.]+)"/.test(svg) && /stroke-dasharray:1 5/.test(rule('.sxc .pj')) && /<line class="pjb"/.test(svg), '']); // (1.71.2, F44: 2 px dots over a dark edge — on a red bar the old ones all but vanished)
  // (1.71.3: the minutes have a chart of their own under it — F29 —, here in the tap's title; its second review, 20: an away game by its outlined chip, one scheme for every width — the "@" stood beside the key, or on a row of its own)
  T('c6. under each bar its date and opponent ("12/19 vs BOS" says BOS; an away game by its outlined chip), and its minutes in its title', () => { const at = g => +new RegExp(`data-g="${g}" x="([\\d.]+)"`).exec(svg)[1], away = [...svg.matchAll(/<rect class="oc aw" x="([\d.]+)" y="[\d.]+" width="([\d.]+)"/g)].map(m => +m[1] + m[2] / 2); return [/>12\/20<\/text>/.test(svg) && />BOS<\/text>/.test(svg) && />MIN<\/text>/.test(svg) && !/>@/.test(svg) && away.length === 5 && away.some(x => x > at(101) && x < at(100)) && !away.some(x => x > at(100)) && /<title>12\/19 · @MIN[^<]*31m<\/title>/.test(svg) && !/>vs /.test(svg), away.join()]; });
  T('c7. oldest on the left, newest on the right', () => { const x = g => +new RegExp(`data-g="${g}" x="([\\d.]+)"`).exec(svg)[1]; return [x(100) > x(105) && x(105) > x(109), `${x(100)} ${x(109)}`]; });
  T('c8. a game with no number: a "–", no bar, still its tap column', () => [/<text class="nv"[^>]*>–<\/text>/.test(svg) && /data-g="106"/.test(svg), '']);
  T('c9. ten games in a desktop panel\'s 380 px column: no scroll box', () => { const s = S.sxBarsSvg(GAMES.slice(0, 10), 19.5, { w: 380, key: 'k' }), w = +/<svg class="sxc[^"]*" width="(\d+)"/.exec(s)[1]; return [!/class="sxcw sxs"/.test(s) && w <= 380, `${w} px`]; });
  // (1.71.3, F41: by the labels drawn — 4 px at least between two of a row, its widths a sans's)
  T('c9b. the labels never touch: no two of a row nearer than their own widths and 4 px ("@MIN", "12/20")', () => { const w = t => [...t].reduce((a, c) => a + (c === '@' ? 10.3 : /[MW]/.test(c) ? 9.6 : c === 'I' ? 2.8 : /[A-Z]/.test(c) ? 7.4 : c === '/' ? 3.8 : 6.6), 0), row = re => [...svg.matchAll(re)].map(m => [+m[1], m[2]]).sort((a, b) => a[0] - b[0]), bad = []; for (const L of [row(/<text class="op" x="([\d.]+)"[^>]*>([^<]+)</g), row(/<text class="" x="([\d.]+)"[^>]*>(\d+\/\d+)</g)]) { if (L.length < 4) bad.push(`${L.length} labels`); L.forEach(([x, t], i) => { if (i && x - L[i - 1][0] < (w(t) + w(L[i - 1][1])) / 2 + 3.9) bad.push(`${L[i - 1][1]}|${t}`); }); } return [!bad.length, bad.join()]; });
  const many = Array.from({ length: 30 }, (_, i) => G(i, 10 + (i % 9))), sv2 = S.sxBarsSvg(many, 14.5, { w: 366, key: 'm' }), W2 = +/<svg class="sxc[^"]*" width="(\d+)"/.exec(sv2)[1]; /* (1.71.3: a chart of small bars is "sxc sm") */
  // (1.71.2, F29: a season's thirty games fit the column as thin bars. 1.84.2, the owner: "we arent going to do that show all numbers" — 18 px a game (16.8 where the window fits the column), so each bar has room for its number, the newest first on screen and the older ones by a drag)
  const barW = s => [...s.matchAll(/<rect class="b[oupn][^"]*" x="[\d.]+" y="[\d.]+" width="([\d.]+)"/g)].map(m => +m[1]);
  T('c10. thirty games: 18 px a game, every one with its number, in a scroll box, drawn at 1:1 (its viewBox its own size)', () => { const ws = barW(sv2); return [/class="sxcw sxs"/.test(sv2) && Math.abs(W2 - (4 + 30 * 18)) < 2 && ws.length === 30 && ws.every(w => w >= 12) && (sv2.match(/<text class="v[ "]/g) || []).length === 30 && new RegExp(`viewBox="0 0 ${W2} \\d+"`).test(sv2), `${W2} px, bars ${Math.min(...ws)}–${Math.max(...ws)}`]; });
  T('c10b. sixty games: a scroll box, 18 px a game (1.84.2; 8 before)', () => { const s = S.sxBarsSvg(Array.from({ length: 60 }, (_, i) => G(i, 10 + (i % 9))), 14.5, { w: 366, key: 'm' }), w = +/<svg class="sxc[^"]*" width="(\d+)"/.exec(s)[1]; return [/class="sxcw sxs"/.test(s) && Math.abs(w - (4 + 60 * 18)) < 2 && (s.match(/<text class="v[ "]/g) || []).length === 60, `${w} px`]; });
  T('c11. three games: bars as wide as 44 px at most', () => { const s3 = S.sxBarsSvg(GAMES.slice(0, 3), 19.5, { w: 366 }); const ws = (s3.match(/<rect class="b[oupn][^"]*" x="[\d.]+" y="[\d.]+" width="(\d+)"/g) || []).map(s => +/width="(\d+)"/.exec(s)[1]); return [ws.length === 3 && ws.every(w => w <= 44 && w >= 22), ws.join(',')]; });
  // (1.73.0: 12 px, 11 before)
  T('c12. no text under 12 px: the chart\'s text is 12 px by the stylesheet, and nothing in it sets a size', () => [/font-size:12px/.test(rule('.sxc text')) && !/font-size|style=/.test(svg + sv2), rule('.sxc text')]);
  T('c13. the tapped game outlined', () => { const s = S.sxBarsSvg(GAMES.slice(0, 10), 19.5, { w: 390, sel: 103 }); return [/<rect class="sel"/.test(s) && (s.match(/<rect class="sel"/g) || []).length === 1 && /<text class="on"[^>]*>12\/17</.test(s), '']; });
  const sp = S.sxBarsSvg([G(0, 4), G(1, 3), G(2, 3.5), G(3, -6)], -3.5, { w: 366, kind: 'spread' });
  // (1.71.1's ">+3.5" for a −3.5 spread was 1.71.2's "−3.5"; 1.71.3, F17: the bars are margins, so the mark on them says the margin it takes — "wins by 3.5"; the spread is the field's)
  T('c14. a spread of −3.5: the threshold at a margin of 3.5 — 4 covers, 3 falls short, 3.5 a push; a loss drawn below the zero line', () => { const M = byV(sp), c = v => M.get(`${v > 0 ? '+' : ''}${v}`.replace('-', '−')); /* (1.71.2: a margin's bars signed, as its log) */ return [c(4) === 'bo' && c(3) === 'bu' && c(3.5) === 'bp' && c(-6) === 'bu' && /<text class="tpt"[^>]*>wins<\/text><text class="tpt"[^>]*>by 3\.5</.test(sp), `${c(4)} ${c(3)} ${c(3.5)} ${c(-6)}`]; });
  const bn = S.sxBarsSvg([G(0, 1), G(1, 0), G(2, 1)], 0.5, { w: 366, kind: 'bin' });
  T('c15. a yes / no stat: Yes and No under no threshold line', () => [/>Yes</.test(bn) && />No</.test(bn) && !/class="th"/.test(bn) && (bn.match(/class="bo"/g) || []).length === 2 && (bn.match(/class="bu"/g) || []).length === 1, '']);
  T('c16. no games, no chart', () => [S.sxBarsSvg([], 10, {}) === '', '']);
  T('c17. every chart\'s words are clean (no undefined, NaN, null%)', () => [![svg, sv2, sp, bn].some(s => LOOK.test(s)), '']);
}

// ======== the hit rates
{
  const { S } = fresh();
  const k = S.sxKpiHtml(ENG.sxCalc(), { win: 'l10', opp: 'all', h2h: 'MIN', kind: 'n', side: 'o', lnTxt: '19.5' });
  const cell = w => (new RegExp(`data-v="${w}"[^>]*>(?:<i>[^<]*</i>)<b class="([a-z-]+)">([^<]*)</b><small>([^<]*)</small>`).exec(k) || []).slice(1).join(' ');
  // (1.71.2, F14: the pick cards' own colour steps, so 56% is no amber here and red there; F10: a rate is of the games won or lost, a push
  //  neither — 3 won, 7 lost, 1 pushed is 30%, written 3–7–1)
  const cc = v => (S.confClass ? S.confClass(v) : '');
  T('k1. L5 80%, L10 56%, L15 30% — in the pick cards\' own colours, each over its record', () => [cell('l5') === `${cc(80)} 80% 4–1–0` && cell('l10') === `g-d 56% 5–4–0` /* (1.87.0: every rate in the cards' colours; 45 to 59 % was grey from 1.74.0 on) */ && /* (1.71.2's review: one way of writing a record on a page with a push on it) */ cell('l15') === `${cc(30)} 30% 3–7–1`, `${cell('l5')} | ${cell('l10')} | ${cell('l15')}`]);
  T('k2. a window with no games says "—" and "none" in the muted colour (1.71.2, F42: "0/0" read as a result)', () => [cell('l20') === 'na — none', cell('l20')]);
  T('k3. the window shown lit (L10), H2H against MIN', () => [/class="on" data-act="sxWin" data-v="l10"/.test(k) && /Against MIN/.test(k) && !/data-v="h2h"[^>]*disabled/.test(k), '']);
  // (1.71.2, F15 / F28 / F37: the averages are their own strip under the chart, in plain words; a colour only for a gap of half the games' own
  //  spread or a run of 3 — "+1.6" over a spread of 5 and "2 over" say nothing yet)
  // (1.71.3, F18: AVG and MEDIAN say of which games — "AVG L10" —, and a yes / no stat has its run alone: its rate is the tray's, F37)
  const avg = (c, o) => (S.sxAvgHtml ? S.sxAvgHtml({ ...ENG.sxCalc(), ...c }, { kind: 'n', side: 'o', rec: { h: 5, m: 4, p: 0, n: 9 }, ...o }) : '');
  T('k4. MEDIAN, VS LINE, STREAK (1.74.0, #50: the average is on the tile of the window that is on): a gap past half the games\' spread and a run of 3 coloured — green on an Over, red on an Under —, smaller ones not', () => { const a = avg({ sd: 5 }), b = avg({ sd: 2, strk: { n: 3, side: 'o' } }), u = avg({ sd: 2, strk: { n: 3, side: 'o' } }, { side: 'u' }); return [!/<i>AVG(?! VS LINE<)/.test(a) /* (1.86.1: said whose it is) */ && /<i>MEDIAN<\/i><b>21</.test(a) && /<i>AVG VS LINE<\/i><b>\+1\.6</.test(a) && /<i>STREAK<\/i><b>2 over</.test(a) && /<i>AVG VS LINE<\/i><b class="hi">\+1\.6</.test(b) && /<i>STREAK<\/i><b class="hi">3 over</.test(b) && /<i>AVG VS LINE<\/i><b class="lo">\+1\.6</.test(u) && /<i>STREAK<\/i><b class="lo">3 over</.test(u), txt(a)]; });
  // (1.71.3's second review, 26: a tile that can't be used is left out, never drawn dead)
  T('k5. no opponent: H2H can\'t be chosen; H2H chosen: it is lit and no window is', () => { const n = S.sxKpiHtml(ENG.sxCalc(), { win: 'l10', opp: 'all', kind: 'n' }), h = S.sxKpiHtml(ENG.sxCalc(), { win: 'l10', opp: 'h2h', h2h: 'MIN', kind: 'n' }); return [!/data-v="h2h"/.test(n) && /data-v="szn"/.test(n) && /class="on" data-act="sxWin" data-v="h2h"/.test(h) && !/class="on" data-act="sxWin" data-v="l10"/.test(h), '']; });
  T('k6. a yes / no stat: its run only, and one game is none', () => { const b = avg({ strk: { n: 1, side: 'u' } }, { kind: 'bin', rec: { h: 5, m: 7, p: 0, n: 12 } }), c = avg({ strk: { n: 4, side: 'u' } }, { kind: 'bin', rec: { h: 5, m: 7, p: 0, n: 12 } }); return [b === '' /* (1.71.2's review: one game is no streak; 1.71.3: a tile of a dash is none) */ && /<i>STREAK<\/i><b[^>]*>4 no</.test(c) && !/AVG|RATE/.test(c), txt(b + c)]; });
  T('k7. no sums at all (Real not read yet): every hit-rate cell "—", the words clean', () => { const e = S.sxKpiHtml(null, { win: 'l10', opp: 'all', h2h: 'MIN', kind: 'n' }); /* (with its opponent: 26 leaves H2H out without one) */ return [!LOOK.test(e) && (e.match(/>—</g) || []).length === 7 /* (1.90.0: L25 too) */, txt(e)]; });
  T('k8. the colours: the averages\' --ok and --bad; no in-between shade of their own (1.71.2: the hit rates take the cards\')', () => [/color:var\(--ok\)/.test(rule('.sxk .hi')) && /color:var\(--bad\)/.test(rule('.sxk .lo')) && !rule('.sxk .md'), '']);
}

// ======== the search page, the detail page
{
  const { S, ui } = fresh();
  S.view.sx = { ...S.sxBlank(), back: {} };
  const h = S.sxSearchHtml().replace(SPI, '');
  // (1.71.3: the headings are headings — F45 —, the two sides discs with their names)
  T('s1. nothing typed: "This game" — both teams, then its players by team — and the recent lookups', () => [/<div class="sec" role="heading"[^>]*>This game · SAC @ MIN<\/div>/.test(h) && /<b>Kings<\/b><\/button>/.test(h) && /<b>Timberwolves<\/b><\/button>/.test(h) && /sxqh[^>]*>SAC</.test(h) && />Anthony Edwards</.test(h) && /<h3>Yours<\/h3>/.test(h) && /title="Connor McDavid · EDM(?: · [^"]*)?"[\s\S]{0,900}?<small>McDavid<\/small>/.test(h) /* (1.83.6, moved: faces under "Yours", the words on each one's title) */ /* (1.74.0, #30: the first is the one last open; 1.81.0: a row of the new search page) */, txt(h).slice(0, 300)]);
  // (1.71.2, F22: with nothing typed the sports and the preference changed nothing — they come with the first two letters)
  T('s2. a search typed: no row of sport chips and no "Players first / Teams first" switch (1.74.0, #92; 1.81.0: the sport is a word of the field)', () => { S.view.sx.q = 'sa'; const t = S.sxSearchHtml(); S.view.sx.q = ''; return [/Domantas/.test(t) && !/data-sxr="sp"/.test(t) && !/data-act="sxEnt"|Players first|Teams first/.test(t) && !/data-act="sx(Sp|Ent)"/.test(h), '']; });
  S.view.sx.q = 'sa'; S.sxSee('p', 'nhl', 202, 'Sam Bennett', 'FLA', 951);
  const r = S.sxSearchHtml().replace(SPI, '');
  T('s3. a search: one row a result, each one tap (sxPick), another sport named', () => [(r.match(/<button class="(?:sxh1|sxhr[^"]*)" data-act="sxPick" data-i="\d"/g) || []).length >= 2 && /<b><mark>Sa<\/mark>m Bennett(?: · [^<]*)?<\/b><small>FLA · NHL</.test(r) && !/Sabonis[^<]*<\/b><small>[^<]*NBA/.test(r), r]);
  T('s4. the search words are clean', () => [!LOOK.test(txt(h) + txt(r)), '']);
  // the detail
  S.view.sx = { ...S.sxBlank(), mode: 'p', sel: { k: 'p', sp: 'nba', id: 101, n: 'Domantas Sabonis', key: 'SAC', tid: 901, pos: 'C' }, stat: 'pts', line: 19.5, back: {} };
  const m = S.sxModel(), d = S.sxDetailHtml(m).replace(SPI, '');
  // (1.71.2, F27: the next game is words — the link quietly turned H2H on; the H2H tile and the Opponent filter do that)
  // (1.71.3: ‹ is a drawn arrow, his initials on a disc, the position by the name, the league on a pill)
  T('d1. the head: ‹, his disc, the name, the position, the team key, the next game, the league', () => { const H = d.slice(0, d.indexOf('data-sxp="pj"')); return [/<button class="sxbk" data-act="sxClose" aria-label="Back"[^>]*><svg/.test(H) && /<i class="sxav cr hd" aria-hidden="true"><svg(?:(?!<\/i>)[\s\S])*>DS<\/text><\/svg><\/i>/.test(H) /* (1.81.0: a tile, never a grey disc) */ && /<b role="heading" aria-level="2">Domantas Sabonis<\/b><span class="dim">C<\/span>(?:<span class="badge2">|<button class="lnk sxlk"[^>]*>)SAC</.test(H) /* (1.73.0, #24: the team's key opens its page) */ && /SAC vs MIN · Thu 10:00 PM/.test(txt(H)) && /<em class="sxlg">NBA<\/em>/.test(H), txt(H)]; });
  T('d2. a status that isn\'t "active" is said, amber', () => { const h2 = S.sxHeadHtml({ ...m, card: { ...m.card, status: 'Questionable' } }), h3 = S.sxHeadHtml({ ...m, card: { ...m.card, status: 'Active' } }); return [/<span class="badge2 newsb hard">Questionable<\/span>/.test(h2) && !/newsb/.test(h3), '']; });
  // (1.71.2, F28: the periods fold behind "Full ▾"; 1.71.3: they are the Period list among the filters, a native one)
  const per = (/<select data-sxf="part"[^>]*>([\s\S]*?)<\/select>/.exec(d) || ['', ''])[1];
  T('d3. the stats as tabs, the periods in one list, the line − 19.5 + with Over | Under, the lines to snap to', () => [/data-sxr="st"><button class="on" data-act="sxStat" data-v="pts"/.test(d) && /<option value="q1">1Q<\/option>/.test(per) && /data-act="sxLine" data-v="-1"[^>]*>−<\/button><input type="text" inputmode="decimal" data-sxl value="19\.5"/.test(d) && /class="on" data-act="sxSide" data-v="o"[^>]*>Over</.test(d) && /data-act="sxSnap" data-v="21\.5"[^>]*>Avg L10 21\.5</.test(d) && !/Posted/.test(d), '']); // (1.71.3's second review, 25: the chip named as the average under the chart is, whatever the engine's own word)
  // (1.71.0, the lead's merge: the engine's parts are the ones besides the whole game — Full is the page's own, first and on by default. Before
  //  the fix a full-game deep link ("Pts + Ast Under 32.5") opened on 1Q with no Full pill at all)
  T('d3b. the parts: Full first and on by default, then the stat\'s own (1Q 1H) — none of them "full" twice', () => [/^<option value="full" selected>Full<\/option><option value="q1">1Q<\/option><option value="h1">1H<\/option>$/.test(per) && m.part === 'full', `part ${m.part} ${per}`]);
  // (1.71.3: the reading's tile, a notice, the supporting stats and the teammates have regions too; the filters stand over the hit rates)
  T('d4. the parts in one column, each its own region: head, reading, stats, the answer, line, snaps, filters, hit rates, chart, supporting stats, averages, splits, log', () => { const at = ['hd', 'pj', 'st', 'ms', 'an', 'ln', 'sn', 'fl', 'tm', 'kp', 'ch', 'su', 'cp', 'av', 'ex', 'sp', 'lg'] /* (feedback batch, Dec 27 2026: the supporting stats right under the bars) */.map(k => d.indexOf(`<div data-sxp="${k}">`)); return [at.every((x, i) => x > 0 && (!i || x > at[i - 1])) && /<div class="tbl sxlog">/.test(d), at.join()]; });
  // (1.71.3, F39: the log's number is a pill with a ✓ or a ✗ beside it)
  T('d5. the game log: every game, the stat coloured by the line, each row a tap as its bar', () => [(d.match(/<tr class="[^"]*" data-act="sxBar" data-g="\d+"/g) || []).length === 12 && /<td class="sxv o"><span>24</.test(d) && /<td class="sxv u"><span>18</.test(d) && /<td class="sxv p"><span>19\.5</.test(d), '']);
  T('d5b. an Under: the log\'s numbers coloured as its bars — green under the line, red over it', () => { const u = S.sxDetailHtml({ ...m, side: 'u' }); return [/<td class="sxv u"><span>24</.test(u) && /<td class="sxv o"><span>18</.test(u) && /<td class="sxv p"><span>19\.5</.test(u), '']; });
  T('d5c. a bar tapped: the strip\'s number coloured as its bar — red on an Under for 24 over 19.5, green on an Over', () => { const g = m.games.find(x => +x.v === 24), q2 = { ...m.q, bar: g && g.gid }, u = S.sxDetailHtml({ ...m, side: 'u', q: q2 }), o = S.sxDetailHtml({ ...m, side: 'o', q: q2 }); return [!!g && /<b class="under">24 /.test(u) && /<b class="over">24 /.test(o), '']; });
  T('d6. the filters: opponent, venue, season, a teammate — the window is the hit rates\' own row (1.71.2, F26)', () => [!/<span>Window<\/span>/.test(d) && /<span>Venue<\/span>/.test(d) && /<span>Versus<\/span>[^]*vs MIN/.test(d) && /<span>Season<\/span>/.test(d) && /<button class="sxmb" data-act="sxWo" data-v="open"[^>]*><span[^>]*>Without</.test(d), '']); // (1.71.3: labelled lists, the teammates' a button; 1.74.0, #104: "Versus", "Without" — short enough for a fifth of a phone)
  T('d7. the detail\'s words are clean', () => [!LOOK.test(txt(d)), (txt(d).match(LOOK) || [''])[0]]);
  // a team's page, the lens, a margin
  S.view.sx = { ...S.sxBlank(), mode: 't', sel: { k: 't', sp: 'nba', id: 902, n: 'Minnesota Timberwolves', key: 'MIN' }, lens: 'game', stat: 'mar', line: -3.5, back: {} };
  const t = S.sxDetailHtml(S.sxModel());
  T('d8. a team: whose numbers (1.78.0: LKP, Allowed, LKP + RIV — For · Against · Game before; its margin is its own), the margin against a spread — its number signed, no Over | Under', () => [/class="on" data-act="sxScope" data-v="own"/.test(t) && /data-sxl value="−3\.5"/.test(t) && !/data-act="sxSide"/.test(t) && />Teammate</.test(t) === false, '']);
  // nothing from the engine at all: the page still draws, honestly
  // (1.71.0, the lead's merge: AVG MED DIFF were the whole season's beside the chart's ten bars — the margin view said AVG −2.1 over bars that averaged −1.8)
  T('d8b. AVG MED DIFF are the window\'s (L10\'s under L10): the page asks the sums again for the games the chart shows', () => { const seen = []; S.setEng({ sxCalc: (gs, ...a) => { seen.push(gs.length); return { ...ENG.sxCalc(), avg: gs.length, med: gs.length, diff: gs.length }; } }); const mm = S.sxModel(); S.setEng(ENG); return [mm.cg.length === 10 && seen.includes(mm.games.length) && seen.includes(10) && mm.calc.avg === 10 && mm.calc.med === 10 && mm.calc.diff === 10 && mm.calc.w, `${seen} → ${mm.calc.avg}`]; });
  T('d9. Real not read yet (no stats, no games): the page draws its head and nothing false', () => { S.setEng({ sxStats: () => [], sxSeries: () => null, sxEnt: () => ({ st: 'load' }) }); S.view.sx = { ...S.sxBlank(), mode: 'p', sel: { k: 'p', sp: 'nba', id: 5, n: 'Someone' }, back: {} }; const e = S.sxDetailHtml(S.sxModel()); S.setEng(ENG); return [/<b role="heading"[^>]*>Someone<\/b>/.test(e) && !LOOK.test(txt(e)), txt(e)]; });
  void ui;
}

// ======== routing: open, the redraw rule, back
{
  const { S, ui } = fresh();
  ui.body.scrollTop = 345;
  S.sxAct('sxOpen', { dataset: {} });
  T('r1. 🔍 opens the search, keeping where the panel was (its tab, its reading, its scroll)', () => [S.view.sx && S.view.sx.mode === 'search' && S.view.sx.back.tab === 'props' && S.view.sx.back.which === 'pre' && S.view.sx.back.scroll === 345 && ui.body.innerHTML.startsWith('<div data-view="hm"'), JSON.stringify(S.view.sx && S.view.sx.back)]); // (1.81.0: on the main screen; the field tapped brings the search's own first page, which these checks go on with)
  S.view.sx.hm = false; S.render();
  T('r2. the word Stats lit while it is open, its search bar shown (1.83.8: 🔍 and 🎯 are the words Stats and Lists, in a row of their own over the head)', () => [S.nvPlace && S.nvPlace() === 'stats' && !/data-act="(?:sxOpen|pickHead)"/.test(S.headHtml()) && ui.sxBar.style.display === '', ui.sxBar.style.display]);
  const n0 = ui.body.sets; S.render(); S.render(); S.cur.game = { ...GAME, homeTeamScore: 80 }; S.render();
  T('r3. the body is not drawn again while nothing it shows changed — a score, the live ticks', () => [ui.body.sets === n0, `${n0} → ${ui.body.sets}`]);
  S.bumpV(); S.render(); const n1 = ui.body.sets; S.view.sx.q = S.view.sx.ask = 'sabonis'; S.render(); const n2 = ui.body.sets; S.bumpV(); S.render();
  T('r4. …and is, once the engine has something new (sxVer) (1.83.6, moved to a page with a name typed: the first page is its own signature, written again only where a word of it moved)', () => [n1 === n0 && n2 === n0 + 1 && ui.body.sets === n0 + 2, `${n0} ${n1} ${n2} ${ui.body.sets}`]); S.view.sx.q = S.view.sx.ask = '';
  { const q0 = S.view.sx; S.view.sx = { ...S.sxBlank(), mode: 'saved', back: {} }; S.render(); const s0 = ui.body.sets; S.render(); S.render(); const s1 = ui.body.sets; S.view.sx = q0; S.render(); T('r4b. (1.89.0) the Saved list neither: a draw with nothing new writes nothing', () => [s1 === s0, `${s0} → ${s1}`]); }
  T('r5. the games bar and the watch bar hide while it is open', () => { S.view.wPend = { x: 1 }; S.cur.data = REC; S.glDraw(); S.watchBarShow(); const hid = ui.gl.style.display === 'none' && ui.wbar.style.display === 'none'; S.cur.data = null; S.view.wPend = null; return [hid && /at = nvOn\(\) && nvPlace\(\) === 'game', show = at && !!view\.gm, ix = at \?/.test(SRC) /* (1.83.8: the games are a menu under the word Game, on the game's own page alone) */, `${ui.gl.style.display} ${ui.wbar.style.display}`]; });
  S.view.settings = true; S.render();
  T('r6. ⚙ still wins over 🔍 — and its bar hides', () => [!ui.body.innerHTML.startsWith('<div data-view="sx"') && ui.sxBar.style.display === 'none', ui.body.innerHTML.slice(0, 60)]);
  S.view.settings = false; S.render();
  T('r7. ⚙ closed: back on the explorer', () => [ui.body.innerHTML.startsWith('<div data-view="sx"'), '']);
  // a search, a player from it, back to the search and its scroll
  S.sxInput('sa'); fire();
  T('r8. the search field\'s words become the search (at once, 1.81.0)', () => [S.view.sx.q === 'sa' && /class="sxh1" data-act="sxPick"/.test(ui.body.innerHTML), S.view.sx.q]);
  ui.body.scrollTop = 120;
  S.sxAct('sxPick', { dataset: { i: '0' } });
  T('r9. a result opens his page, its way back the search', () => [S.view.sx.mode === 'p' && +S.view.sx.sel.id === 101 && S.view.sx.ret && S.view.sx.ret.q === 'sa' && S.view.sx.ret.scroll === 120 && S.view.sx.back.tab === 'props', JSON.stringify([S.view.sx.sel, S.view.sx.ret, S.view.sx.back])]);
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
  S.sxAct('sxClose', { dataset: {} }); T('r15b. ‹ from what was typed: the main screen first, the words gone (1.81.0)', () => [S.view.sx && S.view.sx.q === '' && S.view.sx.hm === undefined && ui.sxIn.value === '' && ui.body.innerHTML.startsWith('<div data-view="hm"'), `${S.view.sx && S.view.sx.q}`]);
  S.sxAct('sxClose', { dataset: {} });
  T('r16. ‹ from the search: the panel as it was — its tab, its reading — and its scroll put back after the draw', () => [S.view.sx === null && S.view.tab === 'props' && S.view.which === 'pre' && ui.body.scrollTop === 345 && !ui.body.innerHTML.startsWith('<div data-view="sx"'), `${S.view.tab} ${ui.body.scrollTop}`]);
  // the game changed meanwhile
  S.sxAct('sxOpen', { dataset: {} }); S.cur.key = 'nba:78'; S.view.tab = 'team'; S.sxAct('sxClose', { dataset: {} });
  T('r17. the game on screen changed meanwhile: back to the new game\'s own view, not the old tab', () => [S.view.sx === null && S.view.tab === 'team', S.view.tab]);
  // the head's other buttons, and a click routed through onClick
  S.cur.key = 'nba:77';
  const tgt = (act, inHead) => { const t = { dataset: { act }, closest: sel => (sel === '[data-tab],[data-act],[data-which]' ? t : sel === '.head' && inHead ? {} : null) }; return { target: t }; };
  S.onClick(tgt('sxOpen', true));
  T('r18. a click on Stats goes through the panel\'s own click (onClick → sxAct)', () => [!!S.view.sx, '']);
  S.onClick(tgt('sxOpen', true));
  T('r19. Stats tapped while open: its first page, still open (1.83.8: it closed it; the word Game is the way out)', () => [!!S.view.sx && S.view.sx.mode === 'search', '']);
  S.onClick(tgt('sxOpen', true)); S.onClick(tgt('pickHead', true));
  T('r20. Lists lets the explorer go and opens the picker, with no list kept yet', () => [S.view.sx === null && !!S.view.pick, `${!!S.view.sx} ${!!S.view.pick}`]);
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
  T('l4. a game\'s total (no one side): the home side\'s Game page on that very line, never an empty search (1.71.2, F7)', () => { const q = S.view.sx; return [q.mode === 't' && q.sel && q.sel.id === 902 && q.lens === 'game' && q.stat === 'tot' && q.line === 226.5 && q.side === 'o', JSON.stringify({ mode: q.mode, lens: q.lens, stat: q.stat, line: q.line })]; });
  S.sxAct('sxClose', { dataset: {} });
  // the decoration: a card's name and a market's words become the tap; nothing in .nolog
  const nm = El('b', '', 'Domantas Sabonis'), mk = El('span', 'dim', 'Points'), ln = El('span', 'over', 'Over 19.5'), lb = El('span', 'lbl', '', [nm, mk, ln]); El('div', 'row', '', [lb]);
  const nm2 = El('b', '', 'Domantas Sabonis'), lb2 = El('span', 'lbl', '', [nm2, El('span', 'dim', 'Points'), El('b', '', '19.5')]); El('div', 'mbbox nolog', '', [lb2]);
  const tm = El('span', 'dim', 'Spread'), tb = El('b', '', 'MIN -3.5'), lb3 = El('span', 'lbl', '', [tm, tb]); El('div', 'row', '', [lb3]);
  const un = El('b', '', 'Nobody Here'), lb4 = El('span', 'lbl', '', [un, El('span', 'dim', 'Points'), El('b', '', '9.5')]); El('div', 'row', '', [lb4]);
  ui.body.lbl = [lb, lb2, lb3, lb4];
  S.sxDeco();
  T('l5. a prop card\'s name and a team pick\'s market words become the tap (sxFrom) — never inside .nolog, never a name the reading hasn\'t', () => [nm.dataset.act === 'sxFrom' && nm.classList.contains('sxn') && tm.dataset.act === 'sxFrom' && tm.classList.contains('sxm') && !nm2.dataset.act && !un.dataset.act && mk.dataset.act === 'sxFrom' /* (1.74.0, #115, moved: a prop card's market words are the tap too) */, `${nm.dataset.act} ${tm.dataset.act} ${nm2.dataset.act} ${un.dataset.act}`]);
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
// (1.84.5, moved: the page's insights block — the owner, Dec 24 2026: "Let Haiku read player/team stats when I'm on a player's card longer than usual" — makes one call to Claude, in sxInAsk; everything else of the page is held to this as before, and the block itself to
//  the rest of it: tests/v171_sx_guard_unit.js, part d, and tests/v186_insight_unit.js)
const INS = (() => { const i = PAGE.indexOf('/* 1.84.5 — the stat explorer: insights ('), j = i < 0 ? -1 : PAGE.indexOf('/* ---- 1.84.5 — the stat explorer: insights (end) */', i); return i < 0 || j < 0 ? '' : PAGE.slice(i, j); })(), QS = (() => { const i = PAGE.indexOf('/* 1.84.15 — the stat explorer: questions in the search bar ('), e = '/* ---- 1.84.15 — the stat explorer: questions in the search bar (end) */', j = i < 0 ? -1 : PAGE.indexOf(e, i); return j < 0 ? '' : PAGE.slice(i, j); })() /* (1.84.15: the questions' block too: its two calls and its three counts are held by v171_sx_guard_unit's part d and v190_ask_unit) */, PAGE0 = PAGE.replace(QS, () => ' '), PAGE1 = INS ? PAGE0.replace(INS, () => INS.replace('await claudeJson(SX_IN_SYS,', 'await (SX_IN_SYS,').replace(/\/\*[\s\S]*?\*\//g, ' ')) : PAGE0;
T('n3. it reads nothing of Real, keeps nothing, tells no one: no realGet, bgGet, fetch, GM_*, gs(, askClaude, edgeSend, note(', () => [!/\brealGet|\bbgGet|\bfetch\(|GM_[a-z]+\(|\bgs\(|\bgsOk\(|askClaude|claudeJson|edgeSend|\bnote\(|noteOnce\(/i.test(PAGE1), (PAGE1.match(/\brealGet|\bbgGet|\bfetch\(|GM_[a-z]+\(|\bgs\(|askClaude|edgeSend|\bnote\(/i) || [''])[0]]);
T('n4. no price words: no odds, price, value or edge on the page', () => [!/\b(odds|price|edge|value bet|\+EV)\b/i.test(txt(PAGE0 /* (1.84.15: a question about odds is told there are none here: v190_ask_unit, 4f) */.replace(/^ {2}const SX_IN_(?:BAD|SYS) = .*$/gm, '') /* (1.84.5: the words Claude is told never to write, and the list its answer is held against) */.replace(/\/\*[\s\S]*?\*\/|\/\/[^\n]*/g, '').replace(/your Edge(?: key in ⚙)?|under Edge/g, '') /* (feedback batch, Dec 27 2026: his own Edge, by name) */.replace(/`/g, ' '))), '']);
T('n5. Game · Stats · Lists: three words, each a button, drawn once in mount over the head — and neither 🔍 nor 🎯 in the head any more (1.83.8; until then the two stood in it)', () => { const h = L().nvRowHtml ? L().nvRowHtml() : ''; return [['game', 'stats', 'lists'].every(k => new RegExp(`<button class="nvw" data-act="\\w+" data-nv="${k}">`).test(h)) && />Game<[\s\S]*>Stats<[\s\S]*>Lists</.test(h) && !/data-act="(?:sxOpen|pickHead)"[^>]*>(?:🔍|🎯)</.test(SRC), h.slice(0, 160)]; });
T('n6. the search bar drawn once in mount (like the find box; 1.81.0: a search form — the glass, the field, ✕, Cancel), routed with the composition guard, fitted, flex:none on a phone', () => [/<form class="sxbar" style="display:none" role="search"[^>]*>[^`]*?<input type="search" data-sx [^`]*?data-act="sxFx"[^`]*?data-act="sxClose"[^`]*?>Cancel<\/button><\/form>/.test(SRC) && /el\.dataset\.sx != null && !e\.isComposing\) sxInput/.test(SRC) && /\[ui\.find, ui\.wbar, ui\.sxBar(?:, ui\.news)?(?:, ui\.nv, ui\.head[^\]]*)?\]/.test(SRC) /* (1.84.10: the row Game · Stats · Lists and the head too) */ /* (1.83.8: the games' menu lies over the page and takes no room in it) */ /* (1.81.0: the lines of what was told while folded are fitted with them) */ && /ui\.sxBar\.offsetHeight/.test(SRC) && /flex:none/.test(rule('.wrap.ph .sxbar')), '']);
T('n7. no text under 12 px in its rules (1.73.0; 11 before)', () => { const bad = rules.filter(([s, b]) => /\.sx/.test(s) && /font-size:\s*([\d.]+)px/.test(b) && +/font-size:\s*([\d.]+)px/.exec(b)[1] < 12); return [!bad.length, bad.map(x => x[0]).join(' | ')]; });
// (1.71.1, the owner: "Compact vertical margins/padding across the control stack on narrow viewports … without hurting touch targets (>= 36–40px
//  tap height on interactive controls)" — every control 40 px (the search's result rows 44), the AVG / MED / DIFF / STRK tiles no buttons; was 44 px)
T('n8. a phone\'s taps 40 px: the pills, the switches, the hit-rate cells, the line\'s − + and field, ‹, Try again; the search field 44 and the result rows 52 (1.81.0)', () => { const t = rules.find(([s, b]) => /^\.wrap\.ph :is\(\.sxv \.fc button,/.test(s) && /min-height:40px/.test(b)); return [!!t && ['.sxv .fc button', '.sxv .sw button', '.sxv .btn', '.sxk button', '.sxln input', '.sxbk', '.sxpl .lnk', '.sxag', '.sxsl', '.sxmb', '.sxex .exb', '.sxmr'].every(x => t[0].includes(x)) && +(/min-height:(\d+)px/.exec(rule('.sxhr')) || [])[1] >= 52 && /height:44px/.test(rule('.sxfd')) && /width:40px;height:40px/.test(rule('.sxfx')) && /min-height:40px/.test(rule('.sxcn')), t && t[0]]; }); // (1.71.3: the filters' lists, the explainer's and the log's own taps with them)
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
    return [tap && !/again in a minute/.test(SRC.replace('Anthropic asked us to slow down. Try again in a minute.', '')) /* (1.81.0: the main screen's own words for Claude's rate limit, not a read of Real's) */ && S.sxFailing() === false, txt(h).slice(0, 200)];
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
    S.view.sx = { ...P, sel: { ...P.sel, pos: 'C' } }; S.sxModel(); const k1 = seen.length;
    S.setEng({ sxEnt: sel => ({ st: 'ok', card: { n: sel.n, key: sel.key, team: { id: 901, key: 'SAC', name: 'Kings' }, pos: 'G' } }) }); S.sxModel(); S.setEng(ENG);
    return [seen[0] === 'C' && seen[k1] === 'G', seen.join()]; // (1.71.2: tonight's number asks by the card the tab holds, never through sxEnt — it would read)
  });
  // F7: search 350 ms after the last letter
  T('rv6. F7: the search reads 350 ms after the last letter (the spec\'s), not 200', () => { S.view.sx = { ...S.sxBlank(), mode: 'search', back: {} }; timers.length = 0; S.sxInput('Zzab'); const t = timers.find(([, ms]) => ms === 350); timers.length = 0; return [!!t, '']; });
  // N8: a window past the games read
  // (1.71.3's second review, 26: L15 and L20 were left out there; 1.73.0, #2 / #3: they say how many more games they need, and a tap reads them)
  T('rv7. N8: a part read for the newest 10 of more games — L15 and L20 say how many more they need, never a rate over 10 under L15; the season the rate of those ten, with a + (1.87.2)', () => {
    const k = S.sxKpiHtml(ENG.sxCalc(), { win: 'l10', kind: 'n', side: 'o', lnTxt: '5.5', tot: 22, got: 10, allLab: 'SZN' });
    const cell = lab => (k.match(new RegExp(`<button[^>]*><i>${lab}</i>[\\s\\S]*?</button>`)) || [''])[0];
    return [/<b>＋5<\/b><small>games/.test(cell('L15')) && /<b>＋10<\/b><small>games/.test(cell('L20')) && /%/.test(cell('SZN')) && /<small>[^<]*\+<\/small>/.test(cell('SZN')) /* (1.73.0: words that say a tap adds them; "read 5 more" in grey looked switched off) */ && !/%/.test(cell('L15') + cell('L20')) && /%/.test(cell('L10')) && !/disabled/.test(k), [cell('L15'), cell('SZN'), cell('L10')]];
  });
  // N10: one snap lit
  T('rv8. N10: two snaps of the same number — only the first lit', () => {
    S.setEng({ sxSnaps: () => [{ k: 'posted', label: 'Posted', v: 21.5 }, { k: 'l10', label: 'L10', v: 21.5 }] });
    S.view.sx = { ...P, line: 21.5 }; const h = S.sxDetailHtml(S.sxModel()); S.setEng(ENG);
    const sn = (h.match(/data-sxr="sn">[\s\S]*?<\/div>/) || [''])[0];
    return [(sn.match(/class="on"/g) || []).length === 1, sn];
  });
  // N6: no dead 🔍 while the no-key panel is ⚙ alone
  T('rv9. N6: the row Game · Stats · Lists is there with no key too, before ⚙\'s first Done as after it (1.87.2: Stats needs no key and is where the panel opens; before, ⚙ stood alone)', () => {
    if (!S.setNoKey) return [false, 'no setter'];
    S.cur.phase = 'nokey'; S.view.open = true; S.setNoKey(true); const a = S.nvOn(); S.setNoKey(false); const b = S.nvOn(); S.cur.phase = 'idle';
    return [a === true && b === true, JSON.stringify([a, b])];
  });
}
// (the lead's look at the rebuilt previews) a margin's legend: a whole-number spread pushes at its number — never "a 2 margin covers −2"
{
  const { S } = fresh({ data: REC });
  const lg = line => { S.view.sx = { ...S.sxBlank(), mode: 't', sel: { k: 't', sp: 'nba', id: 902, n: 'Minnesota Timberwolves', key: 'MIN' }, lens: 'game', stat: 'mar', line, back: {} }; return txt(S.sxDetailHtml(S.sxModel())); };
  const a = lg(-2), b = lg(-3.5);
  // (1.71.2, F16: one spread everywhere on the controls, the margin in words)
  T('rv11. the margin\'s caption: −2 — a win by more than 2, exactly 2 pushes; −3.5 — a win by more than 3.5', () => [/green: covers −2 \(a win by more than 2; exactly 2 pushes\)/.test(a) && /green: covers −3\.5 \(a win by more than 3\.5\)/.test(b), [a.match(/green:[^·]*/), b.match(/green:[^·]*/)].join(' | ')]);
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
