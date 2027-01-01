// 1.74.0 (W) — the ways in and around the stat explorer (🔍): what can be tapped to open it, and what it remembers. The fourth critique's #26
// (a card's safer line as a chip), #28, #29, #30, #71, #72, #73, #74, #92, #93, #115, #116, #120. The owner, Dec 22 2026: "Fix all 120". A name in the
// games list, the slip, "Your bets", a tile or a poll opened nothing; every number of a Projections row opened points; a line typed was gone after a
// look at another stat, the next player started over, and 🔍 or 🎯 tapped again lost the page. The whole script runs here against a made-up Real, its
// panel a small DOM. On 1.73.0 every check but those marked (guard) is wrong (RP_FILE=<another copy>: a name that copy lacks makes its checks wrong,
// never the file stop).
const { load, check, done } = require('./_script');
const fs = require('fs'), path = require('path');
const FILE = process.env.RP_FILE || path.join(__dirname, '..', 'real-predictor.user.js'), SRC = fs.readFileSync(FILE, 'utf8').replace('SX_WH_MS = 1200', 'SX_WH_MS = 1e7') /* (1.84.2: "When it came in" reads by itself once he has stayed on the page a moment; that moment held off: this file counts the page's own reads) */;
const SRC1 = SRC.replace('const hmShown = () => !!(', 'const hmShown = () => false && !!('); // (1.81.0: 🔍 opens on the main screen — tests/v180_home_page_unit.js —; these checks are of the search's own first page, which a tap in the field brings)
const wait = ms => new Promise(r => setTimeout(r, ms)), J = JSON.stringify, clone = x => JSON.parse(J(x));
const ST = (f, ms, ...a) => { const t = setTimeout(f, ms, ...a); if (+ms >= 3000 && t && t.unref) t.unref(); return t; };
Object.defineProperty(globalThis, 'performance', { configurable: true, writable: true, value: { now: () => 0, timeOrigin: Date.now(), getEntriesByType: t => (t === 'navigation' ? [{ type: 'navigation' }] : []) } });
const T = (what, f) => { let ok = false, got; try { [ok, got] = f(); } catch (e) { got = `threw: ${e && e.message}`; } check(what, !!ok, got === undefined ? undefined : typeof got === 'string' ? got.slice(0, 420) : J(got).slice(0, 420)); };
const txt = h => String(h || '').replace(/<style[\s\S]*?<\/style>/g, '').replace(/<[^>]+>/g, ' ').replace(/&#39;/g, "'").replace(/&quot;/g, '"').replace(/&amp;/g, '&').replace(/\s+/g, ' ').trim();
const SV = o => Object.entries(o).map(([label, value]) => ({ label, value }));

/* ---- a made-up NBA game, its players' list, his card, log and his side's schedule */
const P = (id, firstName, lastName, position, teamId) => ({ id, firstName, lastName, position, teamId });
const SQUAD = [P(201, 'Elias', 'Mercer', 'G', 901), P(202, 'Jordan', 'Hale', 'F', 901), P(203, 'Jamie', 'Hale', 'G', 901), P(204, "De'Aaron", 'Foss', 'G', 901), P(101, 'Isaac', 'Jansen', 'F', 902), P(102, 'Kofi', 'Duarte', 'G', 902), P(103, 'P.J.', 'Wexford', 'F', 902), P(104, 'Owen', 'Tolliver', 'C', 902)];
const GAME = { id: 7700, season: 2027, status: 'scheduled', awayTeamId: 901, homeTeamId: 902, awayTeam: { key: 'RIV', name: 'Comets' }, homeTeam: { key: 'LKP', name: 'Owls' }, dateTime: new Date(Date.now() + 9e6).toISOString() };
const prop = (player, market, pick, line, o = {}) => ({ player, market, pick, line, projection: 24.8, confidence: 81, ...o });
const REC = () => ({ sport: 'nba', id: 7700, at: Date.now() - 36e5, label: 'RIV @ LKP', names: { a: ['RIV', 'Comets', 'Riverton'], h: ['LKP', 'Owls', 'Lakeport'] }, pred: { player_props: [prop('Isaac Jansen', 'Points + Assists', 'under', 32.5), prop('J. Hale', 'Rebounds', 'over', 5.5), prop('Kofi Duarte', '1st Quarter Points', 'over', 4.5)], team_picks: [], player_projections: [['Isaac Jansen', 'LKP'], ['J. Hale', 'RIV'], ['Kofi Duarte', 'LKP'], ['Elias Mercer', 'RIV']].map(([player, team]) => ({ player, team, stats: [] })) } }); // (a prop carries no team, a projection does — the script's own schemas)
const logOf = (id, tid) => ({ statsInfo: { season: 2027 }, playerBoxScores: Array.from({ length: 6 }, (_, i) => ({ gameId: 9000 + i, playerId: id, teamId: tid, homeTeamId: tid, awayTeamId: 905, homeTeam: { key: 'ME' }, awayTeam: { key: 'BEL', name: 'Bells' }, homeTeamScore: 110, awayTeamScore: 101, dateTime: new Date(Date.UTC(2026, 11, 20 - i, 1)).toISOString(), day: `2026-12-${20 - i}`, season: 2027, gameResultLabel: 'W 110-101', minutes: '30:00', statValues: SV({ min: '30:00', pts: 20 + i, reb: 7, ast: 8, fg: '8/15', '3fg': '2/5', fts: '2/2' }) })) });
const cardOf = (id, first, last, tid, key, position = 'F') => ({ player: { id, firstName: first, lastName: last, position, teamId: tid }, team: { id: tid, key, name: key }, seasonInfo: [{ id: 2027 }], currentSeason: 2027 });
const SCH = (tid, opp) => ({ schedule: { season: 2027, sections: [{ id: '2026-12', title: 'December', items: [{ type: 'game', gameId: 9400, dateLabel: 'Dec 30', venueLabel: '@', opponent: opp, status: 'scheduled', dateTime: new Date(Date.now() + 2 * 864e5).toISOString() }] }] } });

/* ---- the page's stand-in: a small DOM (elements, text nodes, the selectors the script uses here) */
class Txt { constructor(d) { this.nodeType = 3; this.data = d; this.parentElement = null; } get textContent() { return this.data; } splitText(i) { const n = new Txt(this.data.slice(i)); this.data = this.data.slice(0, i); const p = this.parentElement; if (p) { n.parentElement = p; p.childNodes.splice(p.childNodes.indexOf(this) + 1, 0, n); } return n; } replaceWith(...x) { rep(this, x); } get nextSibling() { return sib(this); } }
const rep = (n, x) => { const p = n.parentElement; if (!p) return; p.childNodes.splice(p.childNodes.indexOf(n), 1, ...x); for (const y of x) y.parentElement = p; n.parentElement = null; }, sib = n => { const p = n.parentElement; return p ? p.childNodes[p.childNodes.indexOf(n) + 1] || null : null; };
const unent = s => s.replace(/&#39;/g, "'").replace(/&quot;/g, '"').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&nbsp;/g, '\u00a0').replace(/&amp;/g, '&'), camel = s => s.replace(/-([a-z])/g, (m, c) => c.toUpperCase());
const one = (e, s) => { let x = s; const not = []; x = x.replace(/:not\(([^)]*)\)/g, (m, y) => { not.push(y); return ''; }); const fc = /:first-child/.test(x); x = x.replace(':first-child', ''); const tag = /^[a-z][a-z0-9]*/i.exec(x), cls = [...x.matchAll(/\.([\w-]+)/g)].map(m => m[1]), at = [...x.matchAll(/\[([\w-]+)(?:="([^"]*)")?\]/g)]; return (!tag || e.tagName === tag[0].toUpperCase()) && cls.every(c => e.classList.contains(c)) && at.every(([, k, v]) => (v === undefined ? e.getAttribute(k) != null : e.getAttribute(k) === v)) && (!fc || (e.parentElement && e.parentElement.children[0] === e)) && !not.some(y => one(e, y)); };
// (1.83.0: the script writes ":is(.tile, .lkex) .ts" since the look has a cell's own lines under the cells too: a comma inside brackets ends no selector, and :is(a, b) is each of them — the stand-in's reading of CSS, no check of the page moved)
const outIs = s => { const m = /:is\(([^()]*)\)/.exec(s); return m ? m[1].split(',').flatMap(x => outIs(s.slice(0, m.index) + x.trim() + s.slice(m.index + m[0].length))) : [s]; };
const mat = (e, sel) => sel.split(/,(?![^(]*\))/).flatMap(outIs).some(s => { const p = s.trim().replace(/\s*>\s*/g, ' > ').split(/\s+/); const up = (n, i) => { if (!n || !one(n, p[i])) return false; if (i === 0) return true; if (p[i - 1] === '>') return up(n.parentElement, i - 2); for (let q = n.parentElement; q; q = q.parentElement) if (up(q, i - 1)) return true; return false; }; return up(e, p.length - 1); });
class El {
  constructor(t, at = {}) { this.nodeType = 1; this.tagName = t.toUpperCase(); this.childNodes = []; this.parentElement = null; this.at = at; this.style = {}; this.scrollTop = 0; const me = this;
    this.dataset = new Proxy({}, { get: (o, k) => (typeof k === 'string' ? at[`data-${k.replace(/[A-Z]/g, c => `-${c.toLowerCase()}`)}`] : undefined), set: (o, k, v) => { at[`data-${k.replace(/[A-Z]/g, c => `-${c.toLowerCase()}`)}`] = String(v); return true; } });
    this.classList = { contains: c => (at.class || '').split(/\s+/).includes(c), add: c => { if (!me.classList.contains(c)) at.class = `${at.class || ''} ${c}`.trim(); }, remove() {}, toggle() {} }; }
  get className() { return this.at.class || ''; } set className(v) { this.at.class = v; } get title() { return this.at.title || ''; } set title(v) { this.at.title = v; } getAttribute(k) { return k in this.at ? this.at[k] : null; } setAttribute(k, v) { this.at[k] = String(v); }
  get children() { return this.childNodes.filter(n => n.nodeType === 1); } get firstChild() { return this.childNodes[0] || null; } get nextSibling() { return sib(this); } get previousElementSibling() { const c = this.parentElement ? this.parentElement.children : []; return c[c.indexOf(this) - 1] || null; }
  get textContent() { return this.childNodes.map(n => n.textContent).join(''); } set textContent(v) { this.childNodes = []; this.append(new Txt(String(v))); } append(...x) { for (const y of x) { const n = typeof y === 'string' ? new Txt(y) : y; if (n.parentElement) n.parentElement.childNodes.splice(n.parentElement.childNodes.indexOf(n), 1); n.parentElement = this; this.childNodes.push(n); } } replaceWith(...x) { rep(this, x); }
  get all() { return this.children.flatMap(c => [c, ...c.all]); } matches(s) { return mat(this, s); } closest(s) { for (let e = this; e; e = e.parentElement) if (mat(e, s)) return e; return null; } querySelectorAll(s) { return this.all.filter(e => mat(e, s)); } querySelector(s) { return this.all.find(e => mat(e, s)) || null; } contains(x) { for (let e = x; e; e = e.parentElement) if (e === this) return true; return false; }
  set innerHTML(h) { this._h = String(h); this.childNodes = []; let at = this; for (const m of this._h.matchAll(/<!--[\s\S]*?-->|<\/([\w-]+)>|<([\w-]+)((?:\s+[\w:-]+(?:="[^"]*")?)*)\s*(\/?)>|([^<]+)/g)) { if (m[1]) { let e = at; while (e !== this && e.tagName !== m[1].toUpperCase()) e = e.parentElement; if (e !== this) at = e.parentElement; } else if (m[2]) { const a = {}; for (const x of (m[3] || '').matchAll(/([\w:-]+)(?:="([^"]*)")?/g)) a[x[1]] = unent(x[2] || ''); const e = new El(m[2], a); at.append(e); if (!m[4] && !/^(?:br|input|img|hr|path|line|rect|circle)$/i.test(m[2])) at = e; } else if (m[5]) at.append(new Txt(unent(m[5]))); } } get innerHTML() { return this._h || ''; }
  get innerText() { return this.textContent; } addEventListener() {} setAttr() {} getBoundingClientRect() { return this.box || { left: 0, right: 100, top: 0, bottom: 20, width: 100, height: 20 }; } getClientRects() { return [this.getBoundingClientRect()]; } focus() {} scrollIntoView() {} getRootNode() { return this.root || { elementsFromPoint: () => [] }; }
}
const mkUi = () => { const e = () => new El('div'); return { head: e(), body: e(), gl: e(), wbar: e(), sxBar: e(), sxIn: { value: '' }, find: null }; };
const has = n => { const b = n.replace(/^~/, '').split('(')[0]; return /[({]/.test(n) || new RegExp(`\\n  (?:const|let|function|async function) (?:[^\\n]*?[ ,])?${b}\\b`).test(SRC); };
const NAMES = ['sxUi', 'view', 'cur', 'render', 'wrappedFetch', 'sxGo', 'sxAct', 'sxSearch', 'sxDeco', 'sxHeadDeco', 'sxHeadFit', 'sxFromEl', 'sxWay', 'sxUnder', 'sxSnaps', 'sxCover', 'nvLists', 'sxUncover', 'sxColStat', 'sxSetFor', 'multiLegHtml', 'sgpLegH', 'sgpLegTxt', 'mbHtml', 'mbToggle', 'easternDay', 'setUi(v) { ui = v; }', 'setPh(v) { phoneIs = v; }'];
/** A tab: the script, signed in (unless o.out), on the game (o.game) with a reading (o.rec) and nothing gathered in it — as after a reload. */
async function tab(o = {}) {
  const calls = [], ans = { f: o.real || (() => undefined) }; let fly = 0;
  const RJ = (status, body) => ({ status, ok: status < 300, headers: { get: k => (k === 'content-type' ? 'application/json' : null) }, json: async () => clone(body) });
  const base = p => {
    if (p === '/games/7700/sport/nba/players') return { players: SQUAD };
    let m = /^\/players\/(\d+)\/sport\/nba$/.exec(p); const who = m && SQUAD.find(x => x.id === +m[1]); if (who) return cardOf(who.id, who.firstName, who.lastName, who.teamId, who.teamId === 901 ? 'RIV' : 'LKP', who.position);
    m = /^\/players\/(\d+)\/sport\/nba\/seasonfeed/.exec(p); if (m) return logOf(+m[1], 902);
    return undefined;
  };
  const store = clone(o.store || {});
  const S = load(NAMES.filter(has), store, { file: FILE, src: SRC1, setTimeout: ST, win: { innerWidth: 390, Response: class { json() { return Promise.resolve({}); } }, location: { reload() {} }, addEventListener() {} }, doc: { hidden: false, readyState: 'interactive', addEventListener() {}, createTextNode: d => new Txt(d), createElement: t => new El(t), createRange: () => ({ selectNodeContents(b) { this.b = b; }, getClientRects() { return this.b.rects || []; } }) },
    fetch: async url => { url = String(url); if (/livefeed/.test(url)) return RJ(200, {}); const p = url.replace('https://web.realapp.com', ''); calls.push(decodeURIComponent(p)); let a = ans.f(p); if (a === undefined) a = base(p); fly++; if (a && a.__wait) { await wait(a.__wait); a = a.body; } else await wait(3); fly--; return a === undefined ? RJ(404, {}) : a && a.__status ? RJ(a.__status, {}) : RJ(200, a); } });
  for (const n of NAMES) if (!has(n)) S[n] = () => undefined; // (an older copy)
  if (!o.out) await S.wrappedFetch('https://web.realapp.com/livefeed/all/feed', { headers: { 'real-request-token': 'tok' } });
  const ui = mkUi(); S.setUi(ui); const rec = 'rec' in o ? o.rec : REC(), sport = o.sport || 'nba', game = 'game' in o ? o.game : clone(GAME);
  Object.assign(S.view, { open: true, tab: 'props', which: 'pre' }); Object.assign(S.cur, { key: `${sport}:7700`, sport, gameId: 7700, watch: { id: 7700, sport }, game, data: rec, preds: { pre: rec, live: null, half: null, live2: null }, phase: 'done', liveBox: o.box || null });
  /** Drawn until nothing more is read for 0.3 s — the pool sends a read every 120 ms (the script's own redraw needs a page: here a draw a turn). */
  const go = async () => { let n = -1, t = Date.now(); const t0 = t; while (Date.now() - t < 300 && Date.now() - t0 < 9000) { S.render(); await wait(20); if (calls.length !== n || fly) { n = calls.length; t = Date.now(); } } S.render(); };
  const page = () => txt(ui.body.innerHTML), q = () => S.view.sx || {}, reads = re => calls.filter(c => re.test(c));
  const act = (a, d = {}) => S.sxAct(a, { dataset: d }), item = nm => { const re = /data-act="sxPick" data-i="(\d+)"[^>]*>([\s\S]*?)<\/button>/g; let m; while ((m = re.exec(ui.body.innerHTML))) if (txt(m[2]).includes(nm)) return m[1]; return null; };
  const type = async s => { q().q = s; q().ask = s; await go(); }; // (1.81.0: ask, what was there when he stopped typing)
  return { S, ui, calls, ans, rec, go, page, q, reads, act, item, type, store };
}
const LIST = /^\/games\/7700\/sport\/\w+\/players$/, card = (rec, i, o = {}) => { const t = rec.pred.player_props[i]; return { t, rec, kind: 'p', pk: `${t.pick === 'under' ? 'Under' : 'Over'} ${t.line}`, ...o }; };
/** The page asked for, its games in (the made-up log). */
const open = async (w, i = 0, o = {}) => { w.S.sxGo(card(w.rec, i, o)); await w.go(); return w.q(); };
const line = (w, v) => w.act('sxSnap', { v: String(v) });
/* another game — a games list's, the slip's: its reading as it is saved (no id in it: the row says whose it is) */
const FAR = () => ({ sport: 'nba', at: Date.now() - 36e5, start: new Date(Date.now() + 9e6).toISOString(), label: 'MDW @ SNC', names: { a: ['MDW', 'Midways'], h: ['SNC', 'Sonics'] }, pred: { player_props: [prop('Remy Baxter', 'Rebounds', 'over', 8.5, { alt_line: 'Over 6.5', alt_confidence: 90 })], team_picks: [{ market: 'Spread', team: 'SNC', pick: 'SNC -4.5', confidence: 66 }, { market: 'Total Points', team: 'game', pick: 'Over 221.5', confidence: 71 }], player_projections: [{ player: 'Remy Baxter', team: 'SNC', stats: [] }] } });
const FARSQ = [P(301, 'Remy', 'Baxter', 'C', 912), P(302, 'Sol', 'Imanov', 'G', 911)], FARG = { id: 8800, sport: 'nba', season: 2027, status: 'scheduled', awayTeamId: 911, homeTeamId: 912, awayTeam: { key: 'MDW', name: 'Midways' }, homeTeam: { key: 'SNC', name: 'Sonics' }, spread: -4.5, moneyline: -180 };
const farReal = (more = {}) => p => (p in more ? more[p] : p === '/games/8800/sport/nba/players' ? { players: FARSQ } : p === '/games/8800/sport/nba/light' ? { game: FARG } : /^\/players\/301\/sport\/nba$/.test(p) ? cardOf(301, 'Remy', 'Baxter', 912, 'SNC', 'C') : undefined);
const el = (h, sel) => { const d = new El('div'); d.innerHTML = h; return sel ? d.querySelector(sel) : d; };
/** The words made taps in a piece of the panel, each with the class it has. */
const taps = d => d.all.filter(e => e.dataset.act === 'sxFrom').map(e => e.textContent);

/** One part of the test: what stops it on an older copy is one wrong check, and the rest goes on. */
const part = async f => { try { await f(); } catch (e) { check(`a part stopped: ${String(e && e.message).slice(0, 160)}`, false); } };

(async () => {
  /* ======== #28 — the line he typed, per player, stat and period */
  await part(async () => {
    const w = await tab(); await open(w, 0); line(w, 40.5); const a = w.q().line; w.act('sxStat', { v: 'reb' }); await w.go(); const b = w.q().line; line(w, 9.5); w.act('sxStat', { v: 'pa' }); await w.go(); const c = w.q().line; w.act('sxStat', { v: 'reb' }); await w.go(); const d = w.q().line;
    T('28a a line set on one stat is there again after a look at another, each stat its own', () => [a === 40.5 && b == null && c === 40.5 && d === 9.5, [a, b, c, d]]);
    w.act('sxStat', { v: 'pts' }); w.act('sxPart', { v: 'q1' }); await w.go(); line(w, 7.5); w.act('sxPart', { v: 'full' }); await w.go(); const f = w.q().line; w.act('sxPart', { v: 'q1' }); await w.go();
    T('28b …and a period\'s apart from the whole game\'s', () => [f == null && w.q().line === 7.5, [f, w.q().line]]);
    w.act('sxClose'); w.S.sxGo({ t: { player: 'Kofi Duarte', market: '' }, rec: w.rec, kind: 'p', pk: '' }); await w.go(); const g = w.q().line; w.act('sxClose'); w.S.sxGo({ t: { player: 'Isaac Jansen', market: 'Rebounds' }, rec: w.rec, kind: 'p', pk: '' }); await w.go();
    T('28c …his alone: another player has none of it, and back on his page it is there', () => [g == null && String(w.q().sel.id) === '101' && w.q().line === 9.5, [g, w.q().line]]);
    w.act('sxClose'); await open(w, 0);
    T('28d (guard) a card tapped opens on the card\'s own line', () => [w.q().line === 32.5, w.q().line]);
    T('28e (guard) nothing of it is stored', () => [!Object.keys(w.store).some(k => /sx/i.test(k) && k !== 'sxRecent' && k !== 'exSeen' && k !== 'sxOln' /* (1.84.63: tonight's lines of ours) */) && !/40\.5/.test(J({ ...w.store, sxRecent: 0 })) /* (1.81.0: but for the one number a recent page was left on, on its own row) */, Object.keys(w.store)]);
  });
  /* ======== #29 — the next player keeps the page as it was set up: from a page to a page. From the search nothing is carried (1.81.0, the hands-on check: "p+r 2h home" typed for one name stood on the next one's page) */
  await part(async () => {
    const w = await tab(); await open(w, 0); w.act('sxStat', { v: 'ast' }); w.act('sxSide', { v: 'u' }); w.act('sxVenue', { v: 'home' }); w.act('sxWin', { v: 'l5' }); w.act('sxSea', { v: 'both' }); line(w, 6.5); await w.go(); const from = w.q(); w.act('sxLk', { v: 'p', id: '103', n: 'Owen Tolliver', k: 'LKP' }); await w.go(); const q = { ...w.q() }; w.act('sxClose'); w.act('sxOpen'); await w.type('tolliver'); const i = w.item('Owen Tolliver'); w.act('sxPick', { i }); await w.go(); const z = w.q();
    const TID = String(q.sel && q.sel.id); /* (1.81.0, moved to a player with no card tonight: one with a card opens on what his row says, 29d) */
    T('29a0 …opened from the search: his page as it opens by itself — no part, side, venue, season or window of the last one\'s', () => [z.mode === 'p' && z.sel.n === 'Owen Tolliver' && z.stat !== 'ast' && z.side === 'o' && z.venue === 'all' && z.win === 'l10' && z.sea === 'cur' && !!from, { stat: z.stat, side: z.side, venue: z.venue, win: z.win, sea: z.sea }]);
    T('29a the next player opened from the page (a name tapped there): the same stat, side, venue, season and window', () => [q.mode === 'p' && String(q.sel.id) === TID && q.stat === 'ast' && q.side === 'u' && q.venue === 'home' && q.win === 'l5' && q.sea === 'both', { id: q.sel && q.sel.id, stat: q.stat, side: q.side, venue: q.venue, win: q.win, sea: q.sea }]);
    T('29b …never the line, the opponent or a teammate, which were about the other', () => [q.stat === 'ast' && q.line == null && q.opp !== 'h2h' && !q.wo, { line: q.line, opp: q.opp, wo: q.wo }]);
    T('29c a stat he can\'t have, or can\'t be known to have, is not carried (a goalie\'s page is his own)', () => { const S0 = { stat: 'sog', side: 'o', part: 'full', venue: 'all', win: 'l10' }; const g = w.S.sxSetFor({ k: 'p', sp: 'nhl', id: '5', pos: 'G' }, S0), c = w.S.sxSetFor({ k: 'p', sp: 'nhl', id: '6', pos: 'C' }, S0), u = w.S.sxSetFor({ k: 'p', sp: 'nhl', id: '7' }, S0); return [!g.stat && c.stat === 'sog' && !u.stat, [g.stat, c.stat, u.stat]]; });
  });
  /* ======== #30, #116 — back where he was */
  const last = async w => { const i = (w.S.sxUi.items || []).findIndex(x => x.lo); if (i >= 0) w.act('sxPick', { i: String(i) }); await w.go(); }; // (the row "last open")
  /* ======== #92, #93 — the search */
  await part(async () => {
    const w = await tab({ real: p => (/^\/players\/sport\/nba\/search/.test(p) ? { players: [{ id: 610, firstName: 'Cleo', lastName: 'Lakeport', position: 'G', team: 'BEL', teamId: 905 }, { id: 611, firstName: 'Lake', lastName: 'Ortiz', position: 'F', team: 'BEL', teamId: 905 }] } : /^\/teams\/sport\/nba\/search/.test(p) ? { teams: [{ id: 770, key: 'LKS', name: 'Lakers' }, { id: 771, key: 'BLK', name: 'Black Lakes' }] } : undefined) });
    const rows = () => [...w.ui.body.innerHTML.matchAll(/data-act="sxPick"[^>]*>([\s\S]*?)<\/button>/g)].map(m => txt(m[1].replace(/<\/?mark>/g, '')));
    w.act('sxOpen'); await w.go(); w.q().sp = 'nba'; await w.type('lakers'); const o = rows(); await w.type('lake'); const h = w.ui.body.innerHTML, o2 = rows();
    T('92a no "Players first / Teams first" switch over the results', () => [w.q().mode === 'search' && o2.length > 3 && !/Teams first|Players first/.test(h) && !/data-act="sxEnt"/.test(h), txt(h)]);
    T('92b …what fits the words best is first instead: "lake" the player whose first name it is, the Lakers, a last name, then a team\'s second word — not every player before every team', () => { const at = n => o2.findIndex(x => x.includes(n)); return [at('Lake Ortiz') === 0 /* (1.84.14, moved: one list, the whole word typed before a name that only begins with it, whoever plays tonight) */ && /^(?:LKP|OWL|OW) Owls/.test(o2[1] || '') && at('Lake Ortiz') < at('Lakers') && at('Lakers') < at('Lakeport, Cleo') && at('Lakeport, Cleo') < at('Black Lakes'), o2]; });
    T('92c (guard) …and "lakers" the Lakers, over every player', () => [/Lakers/.test(o[0] || ''), o]);
    T('93 the two sides on the first page look like buttons (a border)', () => [/\.sxtm1\{[^}]*border:1px solid var\(--line\)/.test(SRC), '']);
  });
  /* ======== #71 — the games list, the slip, Your bets: a row of another game */
  await part(async () => {
    const far = FAR(), at = Date.parse(far.start), w0 = await tab(), day = w0.S.easternDay ? w0.S.easternDay(at) : '', w = await tab({ real: farReal(), store: { [`slate:nba:${day}`]: { at: Date.now(), games: [{ id: 8800, start: at, a: { id: 911, key: 'MDW', name: 'Midways' }, h: { id: 912, key: 'SNC', name: 'Sonics' } }] } } });
    w.S.sxGo({ t: far.pred.team_picks[0], rec: far, kind: 't', pk: 'SNC -4.5', gk: 'nba:8800' }); const q = w.q();
    T('71g …and with the day\'s list the picker keeps, no read at all', () => [q.mode === 't' && String(q.sel.id) === '912' && q.line === -4.5 && w.reads(/8800.*light/).length === 0, { mode: q.mode, sel: q.sel }]);
    const w2 = await tab({ real: farReal({ '/games/8800/sport/nba/light': { __status: 500 }, '/games/8800/sport/nba/players': { __status: 500 } }) }); w2.S.sxGo({ t: far.pred.team_picks[0], rec: far, kind: 't', pk: 'SNC -4.5', gk: 'nba:8800' }); await w2.go(); const a = { ...w2.q() }, pa = w2.page(); w2.act('sxClose'); w2.act('sxClose'); w2.S.sxGo({ t: far.pred.player_props[0], rec: far, kind: 'p', pk: 'Over 8.5', gk: 'nba:8800' }); await w2.go(); const b = w2.q();
    T('71h Real silent on that game: the search with the name typed and the reason said, for a side and for a player', () => [a.mode === 'search' && a.q === 'SNC' && a.sp === 'nba' && /Real didn't answer for this one's game/.test(pa) && b.mode === 'search' && b.q === 'Remy Baxter', { a: [a.mode, a.q, a.sp], b: [b.mode, b.q], pa: pa.slice(0, 160) }]);
  });
  /* ======== #115, #73 — the game's own views, decorated after the draw */
  done();
})();
