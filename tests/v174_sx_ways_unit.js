// 1.74.0 (W) — the ways in and around the stat explorer (🔍): what can be tapped to open it, and what it remembers. The fourth critique's #26
// (a card's safer line as a chip), #28, #29, #30, #71, #72, #73, #74, #92, #93, #115, #116, #120. The owner, Dec 22 2026: "Fix all 120". A name in the
// games list, the slip, "Your bets", a tile or a poll opened nothing; every number of a Projections row opened points; a line typed was gone after a
// look at another stat, the next player started over, and 🔍 or 🎯 tapped again lost the page. The whole script runs here against a made-up Real, its
// panel a small DOM. On 1.73.0 every check but those marked (guard) is wrong (RP_FILE=<another copy>: a name that copy lacks makes its checks wrong,
// never the file stop).
const { load, check, done } = require('./_script');
const fs = require('fs'), path = require('path');
const FILE = process.env.RP_FILE || path.join(__dirname, '..', 'real-predictor.user.js'), SRC = fs.readFileSync(FILE, 'utf8');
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
    T('28e (guard) nothing of it is stored', () => [!Object.keys(w.store).some(k => /sx/i.test(k) && k !== 'sxRecent' && k !== 'exSeen') && !/40\.5/.test(J({ ...w.store, sxRecent: 0 })) /* (1.81.0: but for the one number a recent page was left on, on its own row) */, Object.keys(w.store)]);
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
  await part(async () => {
    const w = await tab(); await open(w, 0); w.act('sxStat', { v: 'reb' }); w.act('sxWin', { v: 'l20' }); await w.go(); w.act('sxClose'); const out = w.S.view.sx, n = w.calls.length; w.act('sxOpen'); await w.go(); const m0 = w.q().mode; await last(w); const q = { ...w.q() };
    T('30a closed and Stats tapped again: its first page, the page he left the first recent row there; tapped, as it was left — no read for it (1.83.8: until then 🔍 opened that page by itself; a word always lands on its place\'s first page)', () => [out === null && m0 === 'search' && q.mode === 'p' && String(q.sel.id) === '101' && q.stat === 'reb' && q.win === 'l20' && w.calls.length === n, { mode: q.mode, stat: q.stat, win: q.win, reads: w.calls.length - n }]);
    w.act('sxClose'); const s = { ...w.q() };
    T('30b …‹ from it is the search, and from there out', () => { w.act('sxClose'); return [s.mode === 'search' && w.S.view.sx === null, s.mode]; });
    w.act('sxOpen'); await w.go();
    T('30c (guard) a search left with nothing typed: the search again', () => [w.q().mode === 'search', w.q().mode]);
    w.act('sxClose');
    const w2 = await tab({ store: { sxRecent: [{ k: 'p', sp: 'nba', id: '101', n: 'Isaac Jansen', key: 'LKP' }, { k: 'p', sp: 'nba', id: '102', n: 'Kofi Duarte', key: 'LKP' }] } }); w2.act('sxOpen'); await w2.go();
    T('30d after a reload the last one open is the first of the recent lookups (1.81.0: without the words, each row says what it was left on. 1.83.6, moved: faces under "Yours")', () => [/Yours Saved › Saved, then the last ones you opened IJ Jansen KD Duarte/.test(w2.page()), w2.page()]);
    // the coordinator's ruling, Dec 23 2026: on another game 🔍 is that game's search, never the page he left on the one before
    { const w5 = await tab({ store: { sxRecent: [{ k: 'p', sp: 'nba', id: '102', n: 'Kofi Duarte', key: 'LKP' }] } }), C = w5.S.cur, A = { key: C.key, gameId: C.gameId, watch: C.watch }, B = { key: 'nba:78', gameId: 78, watch: { id: 78, sport: 'nba' } }; await open(w5, 0); w5.act('sxStat', { v: 'reb' }); w5.act('sxWin', { v: 'l20' }); await w5.go(); w5.act('sxClose');
      Object.assign(C, B); w5.act('sxOpen'); await w5.go(); const m5 = w5.q().mode, p5 = [...w5.ui.body.innerHTML.matchAll(/<button data-act="sxPick"[^>]*title="([^"]*)"/g)].map(m => m[1]).join(' | '), /* (1.83.6, moved: faces, their words on the title) */ it = (w5.S.sxUi.items || []).findIndex(x => x.lo);
      T('30e Real shows another game: 🔍 opens the search, the page he left its first recent row, "last open"', () => [m5 === 'search' && (p5.match(/last open/g) || []).length === 1 && /^Isaac Jansen[^|]{0,60}last open \|/.test(p5), { m5, p5: p5.slice(0, 200) }]);
      w5.act('sxClose'); w5.act('sxOpen'); await w5.go(); const again = w5.q().mode, i2 = (w5.S.sxUi.items || []).findIndex(x => x.lo), n5 = w5.calls.length; w5.act('sxPick', { i: String(i2) }); await w5.go(); const q5 = { ...w5.q() };
      T('30f …one tap back to it, as he left it, nothing read — after the search was closed and opened again too', () => [it >= 0 && again === 'search' && q5.mode === 'p' && String(q5.sel.id) === '101' && q5.stat === 'reb' && q5.win === 'l20' && w5.calls.length === n5, { it, again, mode: q5.mode, stat: q5.stat, win: q5.win, reads: w5.calls.length - n5 }]);
      w5.act('sxClose'); w5.act('sxClose'); Object.assign(C, A); await open(w5, 0); w5.act('sxStat', { v: 'reb' }); await w5.go(); w5.act('sxClose'); Object.assign(C, B); w5.act('sxOpen'); await w5.go(); w5.act('sxClose'); Object.assign(C, A); w5.act('sxOpen'); await w5.go(); await last(w5); const q6 = { ...w5.q() };
      T('30g …and back on the game he left it on, that row is the page again', () => [q6.mode === 'p' && q6.stat === 'reb', { mode: q6.mode, stat: q6.stat }]); }
    const w3 = await tab(); await open(w3, 0); w3.act('sxStat', { v: 'reb' }); await w3.go(); w3.S.view.sx.back.pick = null; w3.S.sxCover('slipHead'); const mid = w3.S.view.sx; w3.S.view.slip = true; w3.S.view.slip = false; w3.S.sxUncover(); const p = w3.S.view.sx;
    T('116a the slip opened from the head over a page and closed: the page again, as it was (1.83.8: Lists is a place of its own now, with no Close to come back from)', () => [mid === null && p && p.stat === 'reb' && String(p.sel.id) === '101', { mid, stat: p && p.stat }]);
    const w4 = await tab({ store: { multi: { v: 1, sets: [{ id: 'm1', made: Date.now() - 36e5, iv: 1, games: [{ sport: 'nba', id: 9101, label: 'AAA @ BBB', start: Date.now() + 36e5 }] }, { id: 'm2', made: Date.now(), iv: 1, games: [{ sport: 'nba', id: 9102, label: 'CCC @ DDD', start: Date.now() + 36e5 }] }] } } }); w4.S.view.multi = 'm1'; w4.S.sxGo(card(w4.rec, 0)); await w4.go(); w4.S.nvLists();
    T('116b …and a page opened over a list: Lists shows that list, not the shelf afresh', () => [w4.S.view.multi === 'm1' && w4.S.view.sx === null, { multi: w4.S.view.multi }]);
  });
  /* ======== #92, #93 — the search */
  await part(async () => {
    const w = await tab({ real: p => (/^\/players\/sport\/nba\/search/.test(p) ? { players: [{ id: 610, firstName: 'Cleo', lastName: 'Lakeport', position: 'G', team: 'BEL', teamId: 905 }, { id: 611, firstName: 'Lake', lastName: 'Ortiz', position: 'F', team: 'BEL', teamId: 905 }] } : /^\/teams\/sport\/nba\/search/.test(p) ? { teams: [{ id: 770, key: 'LKS', name: 'Lakers' }, { id: 771, key: 'BLK', name: 'Black Lakes' }] } : undefined) });
    const rows = () => [...w.ui.body.innerHTML.matchAll(/data-act="sxPick"[^>]*>([\s\S]*?)<\/button>/g)].map(m => txt(m[1].replace(/<\/?mark>/g, '')));
    w.act('sxOpen'); await w.go(); w.q().sp = 'nba'; await w.type('lakers'); const o = rows(); await w.type('lake'); const h = w.ui.body.innerHTML, o2 = rows();
    T('92a no "Players first / Teams first" switch over the results', () => [w.q().mode === 'search' && o2.length > 3 && !/Teams first|Players first/.test(h) && !/data-act="sxEnt"/.test(h), txt(h)]);
    T('92b …what fits the words best is first instead: "lake" the player whose first name it is, the Lakers, a last name, then a team\'s second word — not every player before every team', () => { const at = n => o2.findIndex(x => x.includes(n)); return [/^(?:LKP|OWL) Owls/.test(o2[0] || '') /* (1.81.0: tonight's own side first — Lakeport —, then the ones known from Real's search alone) */ && at('Lake Ortiz') > 0 && at('Lake Ortiz') < at('Lakers') && at('Lakers') < at('Lakeport, Cleo') && at('Lakeport, Cleo') < at('Black Lakes'), o2]; });
    T('92c (guard) …and "lakers" the Lakers, over every player', () => [/Lakers/.test(o[0] || ''), o]);
    T('93 the two sides on the first page look like buttons (a border)', () => [/\.sxtm1\{[^}]*border:1px solid var\(--line\)/.test(SRC), '']);
  });
  /* ======== #71 — the games list, the slip, Your bets: a row of another game */
  await part(async () => {
    const w = await tab({ real: farReal() }), far = FAR(), g = { sport: 'nba', id: 8800, key: 'nba:8800', label: 'MDW @ SNC', rec: far, start: Date.now() + 9e6 }, keys = ['key', 'sport', 'gameId', 'game', 'data', 'preds', 'liveBox', 'watch'], was = keys.map(k => w.S.cur[k]);
    const leg = { gi: 0, t: far.pred.player_props[0], isProp: true, alt: false, c: 81, ref: 'P1' }, h = w.S.multiLegHtml(leg, [g], 0), n = el(h, '[data-act="sxFrom"]');
    T('71a a games list\'s prop leg: the player\'s name is a tap — his name alone, the row\'s words as they were', () => [n && n.textContent === 'Remy Baxter' && !n.closest('button, a') && /MDW @ SNC · Remy Baxter · Rebounds Over 8\.5/.test(txt(h).replace(/ · {1,2}/g, ' · ')), txt(h)]);
    w.S.sxFromEl(n); await w.go(); const q = w.q();
    T('71b …to his page on that leg — found on HIS game\'s list, one read; this game\'s is not asked', () => [q.mode === 'p' && String(q.sel.id) === '301' && q.stat === 'reb' && q.line === 8.5 && q.side === 'o' && q.sel.key === 'SNC' && w.reads(/\/games\/8800\/sport\/nba\/players/).length === 1 && w.reads(LIST).length === 0, { mode: q.mode, sel: q.sel, stat: q.stat, line: q.line, reads: w.calls }]);
    T('71c (guard) the panel is still on its own game, everything of it in place', () => [keys.every((k, i) => w.S.cur[k] === was[i]), keys.filter((k, i) => w.S.cur[k] !== was[i])]);
    T('26a the card\'s safer line comes along as a chip of its own', () => { const s = w.S.sxSnaps(q.sel, q, []).map(x => `${x.label} ${x.v}`); return [s[0] === 'Card 8.5' && s[1] === 'Safer 6.5', s]; });
    T('26b …on that very stat only', () => { const s = w.S.sxSnaps(q.sel, { ...q, stat: 'ast' }, []).map(x => x.label); return [w.S.sxSnaps(q.sel, q, []).some(x => x.k === 'safer') && !s.includes('Safer'), s]; });
    w.act('sxClose');
    const m = h2 => el(w.S.multiLegHtml(h2, [g], 0), '[data-act="sxFrom"]'), tl = { gi: 0, t: far.pred.team_picks[0], isProp: false, alt: false, c: 66, ref: 'T1' }, n2 = m(tl); w.S.sxFromEl(n2); const f1 = w.q().mode, lt = w.page(); await w.go(); const q2 = w.q();
    T('71d a team leg\'s market: the side\'s page on that line; with nothing held of that game, one read of it', () => [n2.textContent === 'Spread' && f1 === 'find' && /Finding SNC on Real/.test(lt) && q2.mode === 't' && String(q2.sel.id) === '912' && q2.lens === 'game' && q2.stat === 'mar' && q2.line === -4.5 && w.reads(/\/games\/8800\/sport\/nba\/light/).length === 1, { f1, lt: lt.slice(0, 80), sel: q2.sel, line: q2.line }]);
    T('71e (guard) nothing of Real\'s lines is kept from that read', () => [!/moneyline|-180/.test(J([...(w.S.view.sx ? [w.S.view.sx] : [])])) && !/-180/.test(J(w.store)), '']);
    w.act('sxClose'); const n3 = m({ gi: 0, t: far.pred.team_picks[1], isProp: false, alt: false, c: 71, ref: 'T2' }); const r0 = w.calls.length; w.S.sxFromEl(n3); const q3 = w.q();
    T('71f a total\'s: the game\'s page at that line, at once — the read is kept', () => [q3.mode === 't' && q3.lens === 'game' && q3.stat === 'tot' && q3.line === 221.5 && w.calls.filter((c, i) => i >= r0 && /8800/.test(c)).length === 0, { mode: q3.mode, stat: q3.stat, line: q3.line }]);
  });
  await part(async () => {
    const far = FAR(), at = Date.parse(far.start), w0 = await tab(), day = w0.S.easternDay ? w0.S.easternDay(at) : '', w = await tab({ real: farReal(), store: { [`slate:nba:${day}`]: { at: Date.now(), games: [{ id: 8800, start: at, a: { id: 911, key: 'MDW', name: 'Midways' }, h: { id: 912, key: 'SNC', name: 'Sonics' } }] } } });
    w.S.sxGo({ t: far.pred.team_picks[0], rec: far, kind: 't', pk: 'SNC -4.5', gk: 'nba:8800' }); const q = w.q();
    T('71g …and with the day\'s list the picker keeps, no read at all', () => [q.mode === 't' && String(q.sel.id) === '912' && q.line === -4.5 && w.reads(/8800.*light/).length === 0, { mode: q.mode, sel: q.sel }]);
    const w2 = await tab({ real: farReal({ '/games/8800/sport/nba/light': { __status: 500 }, '/games/8800/sport/nba/players': { __status: 500 } }) }); w2.S.sxGo({ t: far.pred.team_picks[0], rec: far, kind: 't', pk: 'SNC -4.5', gk: 'nba:8800' }); await w2.go(); const a = { ...w2.q() }, pa = w2.page(); w2.act('sxClose'); w2.act('sxClose'); w2.S.sxGo({ t: far.pred.player_props[0], rec: far, kind: 'p', pk: 'Over 8.5', gk: 'nba:8800' }); await w2.go(); const b = w2.q();
    T('71h Real silent on that game: the search with the name typed and the reason said, for a side and for a player', () => [a.mode === 'search' && a.q === 'SNC' && a.sp === 'nba' && /Real didn't answer for this one's game/.test(pa) && b.mode === 'search' && b.q === 'Remy Baxter', { a: [a.mode, a.q, a.sp], b: [b.mode, b.q], pa: pa.slice(0, 160) }]);
  });
  await part(async () => {
    const w = await tab({ real: farReal() }), far = FAR(), h = w.S.sgpLegH(far, 'P1', 'nba:8800'), n = el(h, '[data-act="sxFrom"]');
    T('71i a slip\'s leg, and "What breaks it": the name a tap, its words those of 1.73.0', () => [n && n.textContent === 'Remy Baxter' && txt(h).replace(/ +/g, ' ') === w.S.sgpLegTxt(far, 'P1') && /sgpLegH\(it\.rec, r, it\.key\)/.test(SRC) && /sgpLegH\(it\.rec, l\.ref, it\.key\)/.test(SRC), h]);
    T('71j …the same draw is the same text (the second panel is only written when it changed)', () => [!!n && w.S.sgpLegH(far, 'P1', 'nba:8800') === h, '']);
    T('71k no page to open (no reading of it, a sport 🔍 has none of): the words as they are', () => [w.S.sxWay('Remy Baxter', { t: { player: 'x' }, rec: null, kind: 'p' }) === 'Remy Baxter' && w.S.sxWay('x', { t: { player: 'x' }, rec: far, kind: 'p', gk: 'cricket:5' }) === 'x', '']);
    w.S.mbToggle(w.rec.at, 'P1'); const mb = el(w.S.mbHtml()), t0 = mb.querySelector('.mbt');
    T('71l "Your bets": the name in a line you took is a tap, still inside .nolog', () => { const n4 = t0.querySelector('[data-act="sxFrom"]'); return [n4 && n4.textContent === 'Isaac Jansen' && !!n4.closest('.nolog') && /^Isaac Jansen Points \+ Assists/.test(t0.textContent), t0.textContent]; });
  });
  T('74 the second panel: its names are taps, and one opens the page in the first', () => { const L = SRC.slice(SRC.indexOf("d2Root.addEventListener('click'"), SRC.indexOf("d2Root.addEventListener('click'") + 600); return [/closest\('\[data-act="sxFrom"\]'\)[\s\S]*sxFromEl\(w, e\)/.test(L) && /<span class="d2t">\$\{sxWayLeg\(/.test(SRC), '']; });
  /* ======== #115, #73 — the game's own views, decorated after the draw */
  await part(async () => {
    const w = await tab(), S = w.S, B = w.ui.body; w.rec.pred.team_picks = [{ market: 'Spread', team: 'RIV', pick: 'RIV +10.5', confidence: 75 }, { market: 'Total Points', team: 'game', pick: 'Over 198.5', confidence: 88 }]; w.rec.pred.player_projections[0].stats = [{ stat: 'PTS', value: 21.4 }, { stat: 'REB', value: 7.2 }];
    const draw = h => { B.innerHTML = h; S.sxDeco(); return B; }, tap = async (sel, i = 0) => { const e = B.querySelectorAll(sel)[i]; S.sxFromEl(e && e.closest('[data-act="sxFrom"]'), { target: e }); await w.go(); const q = { ...w.q() }; S.view.sx = null; return q; };
    const CARD = '<div class="row"><div class="pick"><span class="lbl"><b>Isaac Jansen</b><span class="dim">Points + Assists</span><b>Under 32.5</b></span></div></div>';
    let b = draw(CARD), q = null; const dim = b.querySelector('.dim'); T('115a a prop card\'s market words are a tap as his name is', () => [dim.dataset.act === 'sxFrom' && dim.classList.contains('sxm') && b.textContent === 'Isaac JansenPoints + AssistsUnder 32.5', dim.dataset.act]);
    if (dim.dataset.act) q = await tap('.dim'); T('115b …to him, on that stat and line', () => [q && String(q.sel.id) === '101' && q.stat === 'pa' && q.line === 32.5 && q.side === 'u', q && { stat: q.stat, line: q.line }]);
    const TILES = '<div class="gamerow"><span class="game">RIV @ LKP</span></div><div class="headline"><div class="tile"><div class="k">Winner</div><div class="v">RIV <span>68%</span><div class="ts">read before the game: a coin flip, leaning LKP</div></div></div><div class="tile"><div class="k">Spread</div><div class="v">RIV +10.5 <span>75%</span></div></div><div class="tile lad"><div class="k">Total</div><div class="v"><div class="ldr"><div class="lr"><span class="ll">Over 198.5</span></div><div class="lr"><span class="ll">needs 84 more points</span></div></div></div></div></div>';
    const plain = el(TILES).textContent; b = draw(TILES); const tt = taps(b);
    T('115c the tiles: the sides and the lines are taps, the words around them not, and no word changes', () => [J(tt) === J(['RIV', 'LKP', 'RIV', 'LKP', 'RIV +10.5', 'Over 198.5']) && b.textContent === plain, tt]);
    q = null; if (tt.length > 4) q = await tap('.tile .sxm', 0); T('115d the Spread tile\'s line: RIV\'s page on the margin at +10.5', () => [q && String(q.sel.id) === '901' && q.stat === 'mar' && q.line === 10.5, q && { sel: q.sel && q.sel.key, stat: q.stat, line: q.line }]);
    draw(TILES); q = null; if (tt.length > 5) q = await tap('.tile .sxm', 1); T('115e the Total tile\'s: the game\'s total at 198.5, with the reading\'s own chance', () => [q && q.lens === 'game' && q.stat === 'tot' && q.line === 198.5 && q.from && q.from.conf === 88, q && { stat: q.stat, line: q.line, conf: q.from && q.from.conf }]);
    b = draw('<div class="row rp"><div class="pick"><span class="lbl"><span class="dim">Game poll</span><b>Who wins RIV @ LKP?</b></span></div><div class="why"><div class="rpo"><span>LKP</span><span>57%</span></div><div class="rpo"><span>Kofi Duarte</span><span>9%</span></div><div class="rpo"><span>Neither</span><span>2%</span></div></div></div><div><b>Elias Mercer</b> running ahead</div>');
    T('115f a poll\'s question and options, and a name standing by itself in bold', () => [J(taps(b)) === J(['RIV', 'LKP', 'LKP', 'Kofi Duarte', 'Elias Mercer']), taps(b)]);
    b = draw('<div class="wrow"><b>Kofi Duarte</b> <span class="dim">1st Quarter Points</span> Over 4.5</div><div class="wrow"><span class="dim">Total Points</span> <b>Over 198.5</b></div>'); const w1 = taps(b); q = null; if (w1.length) q = await tap('.wrow > b');
    T('115g the watch list\'s and "Wait for the drop"\'s rows', () => [J(w1) === J(['Kofi Duarte', '1st Quarter Points', 'Total Points']) && q && q.part === 'q1' && q.line === 4.5, { w1, part: q && q.part, line: q && q.line }]);
    b = draw('<div class="nolog"><b>Kofi Duarte</b><span class="rpo"><span>RIV</span></span></div><div><button data-act="pl"><b>Isaac Jansen</b></button><a href="#"><b>LKP</b></a></div><b>Kofi Duarte Jr</b><b>Rivals</b><div class="scalpcall" data-act="toScalp"><b>LKP</b></div>');
    T('115h (guard) never in .nolog, nor inside a button, a link or another tap, nor part of another word', () => [taps(b).length === 0, taps(b)]);
    /* the head before the start */
    const hd = (h, live) => { const H = w.ui.head; H.innerHTML = h; S.view.open = true; S.sxHeadDeco(); return H; }, H1 = hd('<span class="hsc pre">9:40 PM</span><b>LKP 64% · <span class="psc">proj. RIV 112–115 LKP</span></b>');
    T('115i the head before the start: both sides\' keys in its projected score', () => [J(H1.querySelectorAll('.sxhk').map(e => [e.textContent, e.dataset.sxs])) === J([['RIV', 'a'], ['LKP', 'h']]) && H1.textContent === '9:40 PMLKP 64% · proj. RIV 112–115 LKP', H1.innerHTML && H1.querySelectorAll('.sxhk').map(e => e.textContent)]);
    /* #73 */
    const TBL = '<div class="tbl"><table><thead><tr><th>Score by part</th><th>Q1</th><th>Final</th></tr></thead><tbody><tr><td>RIV</td><td>28.2</td><td>112.9</td></tr><tr><td>LKP</td><td>29</td><td>115</td></tr></tbody></table></div><div class="tbl"><table><thead><tr><th>Player</th><th>MIN</th><th>PTS</th><th>REB</th><th>XYZ</th></tr></thead><tbody><tr class="team-h"><td colspan="5">LKP</td></tr><tr><td><button class="lnk pl" data-act="pl">Isaac Jansen</button></td><td>34</td><td>21.4</td><td>7.2</td><td>3</td></tr><tr class="plx"><td colspan="5"><div class="plp"><div class="pp"><span class="mk">Points + Assists</span><b>Under 32.5</b> <span>81%</span></div><div class="pp"><span class="mk">REB</span><span>7.2, likely 3–12</span></div></div></td></tr></tbody></table></div><div class="tbl"><table><thead><tr><th>The reading\'s own chances</th></tr></thead></table></div>';
    const cell = async (r, c, t = 1) => { draw(TBL); const tb = B.querySelectorAll('.tbl')[t], td = tb.querySelectorAll('tbody tr')[r].children[c]; if (tb.dataset.act !== 'sxFrom') return null; S.sxFromEl(tb, { target: td }); await w.go(); const x = S.view.sx ? { ...S.view.sx } : null; S.view.sx = null; return x; };
    const p1 = await cell(1, 3), p2 = await cell(1, 2), p3 = await cell(1, 4), s1 = await cell(0, 1, 0), s2 = await cell(1, 2, 0), t1 = await cell(1, 0, 0);
    T('73a a number in a player\'s Projections row opens that number\'s stat, not points', () => [p1 && String(p1.sel.id) === '101' && p1.stat === 'reb' && p1.line == null && p2 && p2.stat === 'pts', { p1: p1 && p1.stat, p2: p2 && p2.stat }]);
    T('73b …a column no stat here is opens nothing', () => [p1 && p3 === null, p3 && p3.stat]);
    T('73c a side\'s score by part: that side, on that part; its name, its page', () => [s1 && String(s1.sel.id) === '901' && s1.stat === 'pts' && s1.part === 'q1' && s2 && String(s2.sel.id) === '902' && s2.part === 'full' && t1 && String(t1.sel.id) === '902', { s1: s1 && [s1.sel.key, s1.stat, s1.part], s2: s2 && [s2.sel.key, s2.part] }]);
    draw(TBL); const tb = B.querySelectorAll('.tbl'), pp = tb[1].querySelectorAll('.pp'), go2 = async e => { const tbl = e.closest('.tbl'); if (tbl.dataset.act !== 'sxFrom') return null; S.sxFromEl(tbl, { target: e }); await w.go(); const x = S.view.sx ? { ...S.view.sx } : null; S.view.sx = null; return x; }, o1 = await go2(pp[0].children[1]); draw(TBL); const o2 = await go2(B.querySelectorAll('.pp')[1].children[1]);
    T('73d an opened player\'s lines: a prop of his on its line, a number on its stat', () => [o1 && o1.stat === 'pa' && o1.line === 32.5 && o1.side === 'u' && o1.from.conf === 81 && o2 && o2.stat === 'reb', { o1: o1 && [o1.stat, o1.line], o2: o2 && o2.stat }]);
    T('73e the reading\'s own chances are no such table; a player\'s own button stays his', () => { draw(TBL); const Z = B.querySelectorAll('.tbl'), bt = B.querySelector('button.pl'); return [Z[1].dataset.act === 'sxFrom' && !Z[2].dataset.act && bt.closest('[data-act]') === bt, '']; });
    T('73f every column of the panel\'s tables that is a stat here is found, in every sport', () => { const M = { nba: 'PTS REB AST STL BLK TO FG 3FG FTS', nhl: 'GOAL G A AST SOG HITS BLK TOI SV GA', soccer: 'GOAL G A SOT CHANCE PASS TKL SV', nfl: 'SOLO PYDS PTD INT CAR RUYDS REC REYDS C/ATT', mlb: 'H/AB R RBI HR BB K', golf: 'BIRD BOG', tennis: 'ACES DF' }, bad = []; for (const sp in M) for (const c of M[sp].split(' ')) if (!S.sxColStat(sp, c)) bad.push(`${sp} ${c}`); return [!bad.length, bad]; });
    /* #72 */
    S.setPh(true); const nm = el('<div><button data-act="x">x</button><b class="sxn" data-act="sxFrom">Isaac Jansen</b><b class="sxn" data-act="sxFrom">Kofi Duarte</b></div>'), [bt, n1, n2] = nm.children[0].children; bt.box = { left: 0, right: 60, top: 0, bottom: 20 }; n1.box = { left: 0, right: 90, top: 26, bottom: 44 }; n2.box = { left: 0, right: 90, top: 60, bottom: 78 }; n1.root = { elementsFromPoint: () => [n1, n2, bt] };
    const at = y => S.sxUnder(n1, { clientX: 30, clientY: y });
    T('72a a name\'s tap area on a phone: 40 px without moving a word (13 px past it above and below)', () => [/\.wrap\.ph :is\(\.sxn,\.sxm,\.sxhk\)::after\{content:"";position:absolute;inset:-13px -3px\}/.test(SRC), '']);
    T('72b …and where it reaches over a button or another name, the one nearest the finger is tapped', () => [at(35) === n1 && at(18) === bt && at(50) === n1 && at(56) === n2, [at(35) === n1, at(18) === bt, at(50) === n1, at(56) === n2]]);
    /* #120 */
    const fit = rects => { const H = hd('<span class="hsc fin">FINAL RIV 112-118 LKP</span><b>leaned LKP</b>'), x = H.querySelector('b'); x.box = { left: 232, right: 246, top: 10, bottom: 53, width: 14, height: 43 }; x.rects = rects; S.view.sx = { mode: 'p' }; S.sxHeadFit(); S.view.sx = null; return x.style.display; };
    T('120 over a page on a phone the head\'s call isn\'t shown where it can\'t be whole, and stays where it can', () => [fit([{ right: 281, bottom: 30 }, { right: 260, bottom: 51 }]) === 'none' && fit([{ right: 246, bottom: 51 }]) !== 'none', '']);
    S.setPh(false);
  });
  done();
})();
