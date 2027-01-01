// 1.73.0 — finding people in the stat explorer (🔍): the fourth critique's #15–#20, #67–#70, #91, #117, #119, and sxRoster.
// The owner, Dec 22 2026: "Fix all 120". A card's player name opened him only in the tab that made the reading (after a reload, 6 hours or
// 4 other games it opened an empty search, the bet gone); the search asked six sports and said nobody matched anywhere; a name with a dot,
// a city, a refusal, a tab not signed in each ended at "No player or team matches". Here the whole script runs against a made-up Real
// (made-up players; Real's shapes): what is read, and what the page then says. On 1.72.0 every check but those marked (guard) is wrong
// (RP_FILE=<another copy>: a name that copy lacks makes its checks wrong, never the file stop).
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

/* ---- the page's stand-ins: a body that keeps what was written */
function mkBody() {
  const b = { _h: '', scrollTop: 0, style: {} };
  Object.defineProperty(b, 'innerHTML', { get() { return this._h; }, set(v) { this._h = String(v); } });
  b.querySelector = sel => { const m = /\[data-view="([^"]+)"\]/.exec(sel); return m && b._h.startsWith(`<div data-view="${m[1]}"`) ? { querySelector: () => null, querySelectorAll: () => [], contains: () => false, innerHTML: b._h } : null; };
  b.querySelectorAll = () => []; return b;
}
const mkUi = () => { const st = () => ({ display: 'none' }); return { head: { innerHTML: '', querySelector: () => null }, body: mkBody(), gl: { style: st() }, wbar: { style: st() }, sxBar: { style: st() }, sxIn: { value: '' }, find: null }; };
const has = n => { const b = n.replace(/^~/, '').split('(')[0]; return /[({]/.test(n) || new RegExp(`\\n  (?:const|let|function|async function) (?:[^\\n]*?[ ,])?${b}\\b`).test(SRC); };
const NAMES = ['view', 'cur', 'render', 'wrappedFetch', 'canRead', 'sxStart', 'sxGo', 'sxAct', 'sxBlank', 'sxSearch', 'sxQuick', 'sxEnt', 'sxResolve', 'sxSearchHtml', 'sxModel', 'sxAns', 'sxHeadHtml', 'sxNextCur', 'sxSpOrder', 'gsOk', 'sxWhy', 'sxMem', 'sxErr', '~sxSearchOff', 'sxRoster', 'sxSpOrder', 'sxAgain', 'pickSrc', 'store', 'sxInput',
  'setUi(v) { ui = v; }', 'off(v) { sxSearchOff = v; }', 'errAt(p, t) { sxErr.set(p, t); }', 'noSign() { appHeaders = null; }'].filter(n => n !== 'store' && has(n));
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
  const S = load(NAMES, store, { file: FILE, src: SRC1, setTimeout: ST, win: { innerWidth: 390, Response: class { json() { return Promise.resolve({}); } }, location: { reload() {} }, addEventListener() {} }, doc: { hidden: false, readyState: 'interactive', addEventListener() {}, createTextNode: d => ({ data: d }) },
    fetch: async url => { url = String(url); if (/livefeed/.test(url)) return RJ(200, {}); const p = url.replace('https://web.realapp.com', ''); calls.push(decodeURIComponent(p)); let a = ans.f(p); if (a === undefined) a = base(p); fly++; if (a && a.__wait) { await wait(a.__wait); a = a.body; } else await wait(3); fly--; return a === undefined ? RJ(404, {}) : a && a.__status ? RJ(a.__status, {}) : RJ(200, a); } });
  if (!o.out) await S.wrappedFetch('https://web.realapp.com/livefeed/all/feed', { headers: { 'real-request-token': 'tok' } });
  const ui = mkUi(); S.setUi(ui); const rec = 'rec' in o ? o.rec : REC(), sport = o.sport || 'nba', game = 'game' in o ? o.game : clone(GAME);
  Object.assign(S.view, { open: true, tab: 'props', which: 'pre' }); Object.assign(S.cur, { key: `${sport}:7700`, sport, gameId: 7700, watch: { id: 7700, sport }, game, data: rec, preds: { pre: rec, live: null, half: null, live2: null }, phase: 'done', liveBox: o.box || null });
  /** Drawn until nothing more is read for 0.3 s — the pool sends a read every 120 ms (the script's own redraw needs a page: here a draw a turn). */
  const go = async () => { let n = -1, t = Date.now(); const t0 = t; while (Date.now() - t < 300 && Date.now() - t0 < 9000) { S.render(); await wait(20); if (calls.length !== n || fly) { n = calls.length; t = Date.now(); } } S.render(); };
  const page = () => txt(ui.body.innerHTML), q = () => S.view.sx || {}, reads = re => calls.filter(c => re.test(c));
  const act = (a, d = {}) => S.sxAct(a, { dataset: d }), item = nm => { const re = /data-act="sxPick" data-i="(\d+)"[^>]*>([\s\S]*?)<\/button>/g; let m; while ((m = re.exec(ui.body.innerHTML))) { const t = txt(m[2].replace(/<\/?mark>/g, '')), p = nm.split(' '); if (t.includes(nm) || t.includes(`${p.slice(1).join(' ')}, ${p[0]}`)) return m[1]; } return null; }; // (1.81.0: a name found by its last one is written "Jansen, Isaac")
  const type = async (s, wait) => { q().q = s; q().ask = wait ? '' : s; await go(); }; // (1.81.0: what was there when he stopped typing; wait: still typing)
  return { S, ui, calls, ans, rec, go, page, q, reads, act, item, type, store };
}
const LIST = /^\/games\/7700\/sport\/\w+\/players$/, SEARCH = /\/search\?query=/;
const card = (rec, i, o = {}) => { const t = rec.pred.player_props[i]; return { t, rec, kind: 'p', pk: `${t.pick === 'under' ? 'Under' : 'Over'} ${t.line}`, ...o }; };

(async () => {
  /* ======== #15 — a name tapped on a card, in a tab that gathered nothing */
  {
    const w = await tab(), b0 = J(w.rec); w.S.sxGo(card(w.rec, 0)); const m0 = w.q().mode, p0 = w.page(), n0 = w.reads(LIST).length;
    T('15a the tap opens his page being found — his name, the bet — not the search', () => [m0 === 'find' && w.q().n !== null && /Isaac Jansen/.test(p0) && /Under 32\.5 Points \+ Assists/.test(p0) && /Finding Isaac Jansen/.test(p0) && !/matches/.test(p0), `${m0}: ${p0}`]);
    await w.go(); const q = w.q();
    T('15b …then the page itself on the bet tapped: P+A, Under 32.5, the reading\'s 81%', () => [q.mode === 'p' && String(q.sel.id) === '101' && q.stat === 'pa' && q.line === 32.5 && q.side === 'u' && q.from.conf === 81 && q.from.proj === 24.8 && q.sel.key === 'LKP', { mode: q.mode, sel: q.sel, stat: q.stat, line: q.line, side: q.side }]);
    T('15c …by ONE read of the game\'s own player list, asked by the tap (none before it)', () => [w.reads(LIST).length === 1 && w.reads(SEARCH).length === 0 && w.calls[0] === '/games/7700/sport/nba/players' && n0 <= 1, w.calls]);
    w.act('sxClose'); w.S.sxGo(card(w.rec, 2)); const q2 = w.q();
    T('15d another name of the game: at once, on its period — the list is kept', () => [q2.mode === 'p' && String(q2.sel.id) === '102' && q2.part === 'q1' && q2.line === 4.5 && w.reads(LIST).length === 1, { mode: q2.mode, part: q2.part }]);
    T('15e (guard) the saved reading is as it was, byte for byte', () => [J(w.rec) === b0, '']);
  }
  { const w = await tab({ game: null }); w.S.sxGo(card(w.rec, 0)); await w.go(); const q = w.q(); T('15f right after a reload, the game itself not read yet: found all the same, his side\'s key the card\'s', () => [q.mode === 'p' && String(q.sel.id) === '101' && q.sel.key === 'LKP' && q.line === 32.5, { mode: q.mode, sel: q.sel }]); }
  {
    const w = await tab(); w.S.sxGo(card(w.rec, 1)); await w.go(); const q = w.q();
    T('15g "J. Hale" with two of them on the list: no guess — the search with Hale typed, both there, and it says why', () => [q.mode === 'search' && q.q === 'Hale' && w.item('Jordan Hale') != null && w.item('Jamie Hale') != null && /Couldn't match J\. Hale to one player/.test(w.page()), w.page()]);
    w.act('sxPick', { i: w.item('Jamie Hale') }); const r = w.q();
    T('16a …the one picked opens on the card\'s bet: Rebounds, Over 5.5', () => [r.mode === 'p' && String(r.sel.id) === '203' && r.stat === 'reb' && r.line === 5.5 && r.side === 'o' && r.from && r.from.conf === 81, { mode: r.mode, sel: r.sel, stat: r.stat, line: r.line }]);
    w.act('sxClose'); const s = w.q();
    T('16b ‹ from there: the search as it was, the bet still kept', () => [s.mode === 'search' && s.q === 'Hale' && s.from0 && s.from0.n === 'J. Hale' && /Over 5\.5 Rebounds/.test(s.from0.txt), { mode: s.mode, q: s.q, f: s.from0 }]);
  }
  /* ======== #16 — the list not to be had: the search, the bet kept */
  {
    const w = await tab({ real: p => (LIST.test(p) ? { __status: 500 } : /^\/players\/sport\/nba\/search/.test(p) ? { players: [{ ...SQUAD[4], team: 'LKP' }, { id: 555, firstName: 'Ruben', lastName: 'Jansen', position: 'C', team: 'LKP', teamId: 902 }] } : SEARCH.test(p) ? { teams: [] } : undefined) });
    w.S.sxGo(card(w.rec, 0)); await w.go(); const q = { ...w.q() }, pg = w.page();
    T('16c Real silent on the list: the search with his name typed and the bet said — never that he doesn\'t exist', () => [q.mode === 'search' && q.q === 'Isaac Jansen' && /Pick Isaac Jansen here and the page opens on Under 32\.5 Points \+ Assists/.test(pg) && !/No player/.test(pg) && w.item('Isaac Jansen') != null, pg]);
    T('16d (guard) the search box holds the name too', () => [w.ui.sxIn.value === 'Isaac Jansen', w.ui.sxIn.value]);
    w.act('sxPick', { i: w.item('Isaac Jansen') }); const r = { ...w.q() };
    T('16e he is picked there: on the bet, not on points at the average', () => [r.mode === 'p' && r.stat === 'pa' && r.line === 32.5 && r.side === 'u' && r.from && r.from.proj === 24.8, { mode: r.mode, stat: r.stat, line: r.line, side: r.side }]);
    w.act('sxClose'); await w.type('jansen'); w.act('sxPick', { i: w.item('Ruben Jansen') }); const x = w.q();
    T('16f (guard) another Jansen picked: his own default page, nothing of the card', () => [x.mode === 'p' && String(x.sel.id) === '555' && x.from == null && x.line == null, { sel: x.sel, from: x.from }]);
  }
  {
    const w = await tab(), far = { ...REC(), sport: 'nhl', id: 8800, names: { a: ['AAA', 'Aces'], h: ['BBB', 'Bears'] } }; w.S.sxGo({ t: prop('Nils Aker', 'Shots', 'over', 2.5), rec: far, kind: 'p', pk: 'Over 2.5' }); const q = { ...w.q() }; await w.go();
    T('16g another game\'s reading (or the game on screen changed): this game\'s list isn\'t asked, nor said to lack him — the search in his own sport, the bet kept', () => [q.mode === 'search' && q.q === 'Nils Aker' && q.sp === 'nhl' && q.from0 && q.from0.txt === 'Over 2.5 Shots' && !q.from0.why && w.reads(LIST).length === 0 && !/Couldn't match/.test(w.page()), { mode: q.mode, sp: q.sp, f: q.from0, r: w.reads(LIST) }]);
  }
  /* ======== #17 — 🔍's first page with nothing gathered */
  {
    const w = await tab({ real: p => (LIST.test(p) ? { __wait: 120, body: { players: SQUAD } } : undefined) }); w.act('sxOpen'); await wait(20); w.S.render(); const p0 = w.page(), i0 = w.item('Isaac Jansen');
    T('17a the reading\'s own players at once, under their sides, and that the rest is being read', () => [/LKP Isaac Jansen Kofi Duarte/.test(p0) && /RIV J\. Hale Elias Mercer/.test(p0) && /Reading the rest of this game's players/.test(p0) && i0 != null, p0]);
    await w.go(); const p1 = w.page();
    T('17b then everyone, the reading\'s first, by one read', () => [['Owen Tolliver', 'P.J. Wexford', "De'Aaron Foss", 'Jordan Hale'].every(n => p1.includes(n)) && p1.indexOf('Isaac Jansen') < p1.indexOf('Owen Tolliver') && w.reads(LIST).length === 1 && !/Reading/.test(p1), p1]);
  }
  {
    const w = await tab({ real: p => (LIST.test(p) ? { __wait: 120, body: { players: SQUAD } } : undefined) }); w.act('sxOpen'); await wait(20); w.S.render(); w.act('sxPick', { i: w.item('Isaac Jansen') }); const m = w.q().mode; await w.go(); const q = { ...w.q() }; w.act('sxClose'); const b = w.q().mode;
    T('17c a name tapped before the list is in: his page once it is; ‹ goes back to the search', () => [m === 'find' && q.mode === 'p' && String(q.sel.id) === '101' && b === 'search' && w.reads(LIST).length <= 2, { m, mode: q.mode, b, n: w.reads(LIST).length }]);
  }
  { const w = await tab({ rec: null }); w.act('sxOpen'); const p0 = (w.S.render(), w.page()); await w.go(); const p1 = w.page(); T('17d no reading at all (no key): "Reading this game\'s players…", then both sides\' players', () => [/Reading this game's players/.test(p0) && /Isaac Jansen/.test(p1) && /Elias Mercer/.test(p1), `${p0} ⇒ ${p1}`]); }
  { const w = await tab({ real: p => (LIST.test(p) ? { __status: 500 } : undefined) }); w.act('sxOpen'); await w.go(); const p0 = w.page(); w.ans.f = () => undefined; w.act('sxAgain'); await w.go(); T('17e Real silent: said, with Try again — which brings them', () => [/Real didn't answer for this game's players\. Try again/.test(p0) && /Owen Tolliver/.test(w.page()), p0]); }
  { const box = SQUAD.map(p => ({ playerId: p.id, teamId: p.teamId, position: p.position, player: { ...p, avatar: null } /* (1.81.0: as Real writes everyone, a picture or none: a box that names no picture at all has the game's list read once) */, statValues: [] })), w = await tab({ box }); w.act('sxOpen'); await w.go(); T('17f (guard) the box is on screen: everyone from it, no read', () => [/Owen Tolliver/.test(w.page()) && w.reads(LIST).length === 0, w.calls]); }
  { const golf = { id: 7700, season: 2027, status: 'scheduled', dateTime: GAME.dateTime }, w = await tab({ sport: 'golf', game: golf, rec: null, real: p => (/^\/games\/7700\/sport\/golf\/stats$/.test(p) ? { playerBoxScores: [{ id: 1, playerId: 41, position: 'T3', player: { id: 41, firstName: 'Anders', lastName: 'Lindqvist' } }] } : undefined) }); w.act('sxOpen'); await w.go(); T('17g golf: the field, from the tournament\'s box (it has no two squads)', () => [/Anders Lindqvist/.test(w.page()) && w.reads(/\/players$/).length === 0, w.page()]); }

  /* ======== #18 — a player who isn't in the game on screen: his next game */
  {
    const real = p => (p === '/players/888/sport/nba' ? cardOf(888, 'Marco', 'Silva', 930, 'BEL') : /^\/players\/888\/sport\/nba\/seasonfeed/.test(p) ? logOf(888, 930) : /^\/teams\/930\/sport\/nba\/schedule/.test(p) ? { __wait: 700, body: SCH(930, { id: 931, key: 'DUN', name: 'Dunes' }) } : undefined);
    const w = await tab({ real }), sel = { k: 'p', sp: 'nba', id: 888, n: 'Marco Silva' }; w.S.sxStart({ mode: 'p', sel }); let e = null; for (let i = 0; i < 15 && !(e && e.st === 'ok'); i++) { await wait(40); e = w.S.sxEnt(sel); } await wait(300); e = w.S.sxEnt(sel);
    T('18a his own games are in while the schedule is still on its way — his page doesn\'t wait for it', () => [e.st === 'ok' && e.card.next === null && e.card.nextKnown === false && w.reads(/schedule/).length === 1, { st: e.st, next: e.card.next, calls: w.calls }]);
    await wait(700); e = w.S.sxEnt(sel);
    T('18b then his next game and its opponent — for H2H and the matchup —, by one read of his side\'s schedule', () => [e.card.nextKnown === true && e.card.next && e.card.next.opp === 'DUN' && e.card.next.oppTid === '931' && /^BEL @ DUN/.test(e.card.next.txt) && w.reads(/schedule/).length === 1 && w.calls.findIndex(c => /schedule/.test(c)) > w.calls.findIndex(c => /seasonfeed/.test(c)), { next: e.card.next, calls: w.calls }]);
    const m = w.S.sxModel(); T('18c …so the page knows whom he plays', () => [String(m.oppTid) === '931', String(m && m.oppTid)]);
  }
  { const real = p => (/^\/players\/77\/sport\/(golf|tennis)$/.test(p) ? cardOf(77, 'Lena', 'Brandt', 4, 'GER') : undefined); const w = await tab({ real }); for (const sp of ['golf', 'tennis']) { const sel = { k: 'p', sp, id: 77, n: 'Lena Brandt' }; w.S.sxStart({ mode: 'p', sel }); for (let i = 0; i < 4; i++) { w.S.sxEnt(sel); await wait(30); } } const s0 = { k: 'p', sp: 'nba', id: 101, n: 'Isaac Jansen' }; w.S.sxStart({ mode: 'p', sel: s0 }); for (let i = 0; i < 4; i++) { w.S.sxEnt(s0); await wait(30); } T('18d (guard) a golfer, a tennis player and a player of the game on screen: no schedule read', () => [w.reads(/schedule/).length === 0, w.calls]); }

  /* ======== #19 / #69 — every sport */
  const none = p => (/^\/teams\/sport/.test(p) ? { teams: [] } : /^\/players\/sport/.test(p) ? { players: [] } : undefined), spOf = c => /\/sport\/(\w+)\/search/.exec(c)[1], kOf = c => /^\/(\w+)\//.exec(c)[1];
  {
    const w = await tab({ real: none }); w.act('sxOpen'); await w.type('zzyzx', 1); w.act('sxAll'); await w.go(); const c = w.reads(SEARCH), pl = c.filter(x => kOf(x) === 'players').map(spOf), all13 = ['nba', 'nfl', 'nhl', 'soccer', 'ncaam', 'ncaaf', 'mlb', 'wnba', 'ncaaw', 'ncaabb', 'tennis', 'ufc', 'golf'], got = new Set(c.map(spOf));
    T('19a "All sports" for a name nobody has: all 13 asked — baseball, the WNBA, women\'s college, tennis, golf, UFC too —, the game\'s own first, each once', () => [all13.every(s => got.has(s)) && spOf(c[0]) === 'nba' && new Set(c).size === c.length && c.length === 23, `${c.length}: ${[...got]}`]);
    T('19b …the players of the 6 likeliest sports, their teams, then the other sports\' the same way (1.74.0, #92: it was players everywhere before any team), a fighter asked for as the team Real has him as', () => [pl.length === 12 && c.slice(0, 6).every(x => kOf(x) === 'players') && c.slice(6, 12).every(x => kOf(x) === 'teams') && c.slice(6, 12).map(spOf).join() === c.slice(0, 6).map(spOf).join() && c.slice(12).filter(x => spOf(x) === 'ufc').length === 1, c.map(x => `${kOf(x)[0]}:${spOf(x)}`).join(' ')]);
    T('19c …and only then is it said', () => [/^Not found$/.test(w.page()) /* (1.84.14: two words, the box is gone; 1.81.0: its card) */, w.page()]);
  }
  {
    const w = await tab({ real: p => (/^\/players\/sport\/mlb\/search/.test(p) ? { players: [{ id: 70, firstName: 'Shota', lastName: 'Ohara', position: 'DH', team: 'BAY', teamId: 7 }] } : none(p)) }); w.act('sxOpen'); await w.type('ohara', 1); w.act('sxAll'); await w.go(); const c = w.reads(SEARCH);
    T('19d a baseball player in December, in "All sports": found (1.84.14: every sport is asked to the end — it stopped at the first round with anybody in it)', () => [w.item('Shota Ohara') != null && c.length === 23 && new Set(c).size === 23, `${c.length} ${w.page()}`]);
  }
  {
    const w = await tab({ real: p => (/^\/players\/sport\/nfl\/search/.test(p) ? { players: [{ id: 71, firstName: 'Cole', lastName: 'Brandt', position: 'QB', team: 'KCY', teamId: 8 }] } : none(p)) }); w.act('sxOpen'); await w.type('brandt', 1); w.act('sxAll'); await w.go(); const c = w.reads(SEARCH), pg = w.page(), h = w.ui.body.innerHTML;
    T('19e found in the first six: the other sports are asked all the same, and no list of them stands on the page (1.84.14: it stopped there, said "Asked so far" and gave a button a sport)', () => [c.length === 23 && w.item('Cole Brandt') != null && !/Asked so far/.test(pg) && !/data-act="sxSp"/.test(h), `${c.length} ${pg}`]);
    await w.type('golf brandt'); T('19f a sport typed beside the name: golf\'s answer is held already, nothing asked again (1.84.14: it was a button)', () => [w.reads(SEARCH).length === 23 && /Golf/.test(w.page()) && w.item('Cole Brandt') != null, [w.reads(SEARCH).slice(23), w.page()]]);
  }
  { const w = await tab({ real: p => (/^\/players\/sport\/nhl\/search/.test(p) ? { __status: 500 } : none(p)) }); w.act('sxOpen'); await w.type('brandt', 1); w.act('sxAll'); await w.go(); T('19g one sport silent: "Real didn\'t answer", naming it — never "Not found"; the others are still asked (1.84.14: it named those that did, and stopped)', () => [/Real didn't answer for NHL\. Try again/.test(w.page()) && !/Not found/.test(w.page()) && w.reads(SEARCH).some(c => spOf(c) === 'golf'), w.page()]); }
  {
    const w = await tab({ real: none }), day = w.S.pickSrc(0)[0]; w.act('sxOpen'); await w.type('ab'); const chips = h => [...h.matchAll(/data-act="sxSp" data-v="(\w+)"/g)].map(m => m[1]), A = w.S.sxSpOrder();
    T('69a every sport the panel knows is asked by the search of all of Real, the game\'s first (1.81.0: no row of sport chips — "golf brandt" is typed, or the sports not asked yet are tapped)', () => [A.length === 13 && A[0] === 'nba' && !chips(w.ui.body.innerHTML).length && ['mlb', 'wnba', 'ncaabb', 'tennis', 'golf', 'ufc', 'soccer'].every(s => A.includes(s)), A]);
    w.S.gsOk(`slate:mlb:${day}`, { games: [{ start: Date.now() }], at: Date.now() }); /* (1.109.0: kept as the panel keeps it: the order is looked at anew after every list kept, else once a minute) */ const O = w.S.sxSpOrder(); T('69b a sport with games today comes ahead of those without', () => [O[0] === 'nba' && O[1] === 'mlb' && O.length === 13, O]);
  }

  /* ======== #20 — dots, apostrophes, cities */
  {
    const w = await tab({ real: p => { const m = /^\/(players|teams)\/sport\/nba\/search\?query=([^&]*)/ /* (1.84.14: the players' path ends "&includeNoOneOption=false", as Real's own pickers ask) */.exec(p); if (!m) return none(p); const t = decodeURIComponent(m[2]).toLowerCase(); return m[1] === 'teams' ? { teams: 'granite valley bison'.split(' ').some(x => x.startsWith(t.split(' ')[0])) ? [{ id: 950, key: 'GRV', name: 'Bison' }] : [] } : { players: 'pj wexler'.startsWith(t) ? [{ id: 72, firstName: 'P.J.', lastName: 'Wexler', position: 'G', team: 'MDW', teamId: 9 }] : 'deandre'.startsWith(t) ? [{ id: 73, firstName: "De'Andre", lastName: 'Cole', position: 'C', team: 'MDW', teamId: 9 }] : [] }; }, rec: null, box: [{ playerId: 1, teamId: 901, player: { ...P(1, 'Max', 'Moss'), avatar: null } }] });
    w.act('sxOpen'); await w.type('pj'); const a = w.item('P.J. Wexler'), n = w.reads(SEARCH).length; await w.type('pj w'); const b = w.item('P.J. Wexler'); await w.type('p.j. wex'); const c = w.item('P.J. Wexler');
    T('20a "pj", "pj w", "p.j. wex": P.J. Wexler stays — from the kept answer, the NBA\'s players not asked again for "pj w"', () => [a != null && b != null && c != null && n === 23 /* (1.84.14: every sport) */ && w.reads(/players\/sport\/nba.*query=pj w(?:&|$)/).length === 0, { a, b, c, n, L: w.reads(SEARCH).slice(20) }]);
    await w.type('dea'); const d = w.item("De'Andre Cole"); await w.type('deandre'); const e = w.item("De'Andre Cole"); await w.type("de'andre c"); const f = w.item("De'Andre Cole");
    T('20b "dea", "deandre", "de\'andre c": De\'Andre Cole stays', () => [d != null && e != null && f != null, { d, e, f }]);
    await w.type('gr'); const g = w.item('Bison'); await w.type('granite'); const h = w.item('Bison');
    T('20c a team by its city: "gr" found the Bison, "granite" does — Real asked again, since nothing on the kept answer says why it matched', () => [g != null && h != null && w.reads(/teams\/sport\/nba.*query=granite$/).length === 1, { g, h, r: w.reads(SEARCH) }]);
    await w.type('zzzy'); const n1 = w.reads(SEARCH).length; await w.type('zzzyx'); T('20d (guard) nobody for "zzzy", nobody for "zzzyx": not asked again', () => [w.reads(SEARCH).length === n1, w.reads(SEARCH).slice(n1)]);
  }
  { const w = await tab({ real: none }); w.act('sxOpen'); await w.go(); await w.type('lakep'); T('20e the game\'s own side by its city, from the names the reading holds: "lakep" is the Owls', () => [w.item('Owls') != null, w.page()]); }

  /* ======== #67 / #68 / #91 — nobody asked, refused, nobody there, no answer */
  {
    const w = await tab({ out: true }); w.act('sxOpen'); await w.type('brandt'); const pg = w.page();
    T('67a a tab Real hasn\'t signed in: what to tap, and that nothing was searched — never "No player or team matches" (1.81.0: "Nothing was loaded", and no button that could ask nobody)', () => [/tap Real's Feed or Game tab, or reload the page/.test(pg) && !/Not found|Nobody called/.test(pg) /* (1.84.14: one line; a search that could not be made is never "Not found") */ && !/Search all of Real/.test(pg) && w.calls.length === 0, pg]);
    w.S.sxStart({ mode: 'p', sel: { k: 'p', sp: 'nba', id: 101, n: 'Isaac Jansen' }, stat: 'pts', line: 21.5 }); w.S.render(); const m = w.S.sxModel(), a = w.S.sxAns(m);
    T('67b his page there: the answer says "not read yet", not "reading…", with what to tap under it', () => [a && /: not read yet$/.test(a.main) && /tap Real's Feed or Game tab/.test(w.page()) && !/reading…/i.test(w.page()), `${a && a.main} | ${w.page().slice(0, 200)}`]);
    w.act('sxClose'); w.S.sxGo(card(w.rec, 0)); T('67c a card\'s name there: the page being found says the same', () => [w.q().mode === 'find' && /tap Real's Feed or Game tab.*Isaac Jansen's page opens by itself then/.test(w.page()), w.page()]);
  }
  {
    const w = await tab({ real: p => (SEARCH.test(p) ? { __status: 401 } : undefined) }); w.act('sxOpen'); await w.type('brandt'); await w.go(); const p0 = w.page(), h0 = w.ui.body.innerHTML, n0 = w.reads(SEARCH).length;
    T('68a Real refuses the search: said, with Try again — and no "Look in all sports", which could ask nobody', () => [w.S.sxSearchOff === true && /isn't available on this tab/.test(p0) && /data-act="sxAgain"/.test(h0) && !/Look in all sports/.test(p0) && !/Not found/.test(p0) /* (1.84.14) */, p0]);
    w.act('sxAgain'); await w.go(); const n1 = w.reads(SEARCH).length;
    T('68b Try again asks Real again — the reads already on their way when the refusal lands, two at most (1.84.14: the pool\'s two; it was one after another) —; refused again, it is off again', () => [n1 > n0 && n1 <= n0 + 2 && w.S.sxSearchOff === true, `${n0} → ${n1}`]);
    w.ans.f = p => (/^\/players\/sport\/nba\/search/.test(p) ? { players: [{ id: 71, firstName: 'Cole', lastName: 'Brandt', position: 'G', team: 'KCY', teamId: 8 }] } : none(p)); w.act('sxAgain'); await w.go();
    T('68c answered this time: the search is on again (1.84.14: and goes on to every sport)', () => [w.S.sxSearchOff === false && w.item('Cole Brandt') != null && w.reads(SEARCH).length === n1 + 23, { off: w.S.sxSearchOff, r: w.reads(SEARCH).slice(n1) }]);
  }
  { const w = await tab({ real: p => (SEARCH.test(p) ? {} : undefined) }); w.act('sxOpen'); await w.go(); await w.type('zzzz'); const a = w.page(); T('91a an answer with no list in it is "no match", not "Real didn\'t answer"', () => [/^Not found$/.test(a) /* (1.84.14) */ && !/didn't answer/.test(a), a]); }
  { const w = await tab({ real: p => (SEARCH.test(p) ? { __status: 500 } : undefined) }); w.act('sxOpen'); await w.go(); await w.type('zzzz'); await w.go(); const a = w.page(); T('91b (guard) no answer stays "Real didn\'t answer. Try again"', () => [/Real didn't answer\. Try again/.test(a) && !/No player/.test(a), a]); }

  /* ======== #70 — a football side of 46 */
  {
    const big = Array.from({ length: 46 }, (_, i) => P(3000 + i, 'Player', `Number${String.fromCharCode(65 + (i % 26))}${String.fromCharCode(97 + Math.floor(i / 26))}`, i ? 'LB' : 'QB', 901)), small = Array.from({ length: 19 }, (_, i) => P(4000 + i, 'Home', `Guy${String.fromCharCode(65 + i)}`, 'LB', 902)), rec = { ...REC(), sport: 'nfl', pred: { player_props: [prop('Player NumberTb', 'Rushing Yards', 'over', 40.5)], team_picks: [] } };
    const box = [...big, ...small].map(p => ({ playerId: p.id, teamId: p.teamId, position: p.position, player: p, statValues: [] })), w = await tab({ sport: 'nfl', rec, box, real: none }); w.act('sxOpen'); w.S.render(); const p0 = w.page(), h0 = w.ui.body.innerHTML;
    T('70a every one of a side\'s 46 is there, the reading\'s player first; no "28 more" to press', () => [!/\bmore\b/.test(p0) && (p0.match(/Player Number/g) || []).length === 46 && /RIV Player NumberTb/.test(p0) && (p0.match(/Home Guy/g) || []).length === 19 && !/data-act="sxMore"/.test(h0), p0.slice(0, 300)]); // (1.93.0, the owner, Dec 30 2026: "Nothing in the panel should need a press to load": 18 stood there and "28 more")
    T('70c the search finds the 46th man and the last home one (it knew the first 60)', () => { const f = s => w.S.sxSearch(s, 'nfl', 'p').items.some(x => x.k === 'p'); return [f('homeg') === false && f('guyS'.toLowerCase()) && f('numbertb'), '']; });
  }

  /* ======== #117 — the first letter, one letter off */
  {
    const w = await tab({ real: none }); w.act('sxOpen'); await w.go(); const n0 = w.reads(SEARCH).length; await w.type('d'); const pg = w.page();
    T('117a one letter: this game\'s own D\'s, no read (1.81.0: no words about two letters; a name nobody here has is asked of Real once he stops)', () => [w.item('Kofi Duarte') != null && w.item("De'Aaron Foss") != null && w.item('Owen Tolliver') == null && w.reads(SEARCH).length === n0, pg]);
    for (const [s, who] of [['durte', 'Kofi Duarte'], ['Jasnen', 'Isaac Jansen'], ['toliver', 'Owen Tolliver']]) { await w.type(s); T(`117b "${s}": ${who}, and the slip said (1.81.0: read at once, not asked)`, () => [new RegExp(`Understood player ${who} \\(${s.toLowerCase()}\\)`).test(w.page()) && w.item(who) != null, w.page()]); }
    await w.type('isaac janzen'); T('117b2 "isaac janzen": a name of two words with a last name nobody has here is nobody; Isaac Jansen is the closest, a row and never the card', () => [/Not found Closest names/.test(w.page()) /* (1.84.14) */ && /Closest names/.test(w.page()) && !/Understood player/.test(w.page()) && w.item('Isaac Jansen') != null, w.page()]);
    await w.type('qqqq'); T('117c (guard) nothing near it: no "Did you mean"', () => [!/Did you mean/.test(w.page()) && /^Not found$/.test(w.page()) /* (1.84.14) */ && !/Closest names/.test(w.page()), w.page()]);
  }

  /* ======== #119 — the game over, or not played */
  {
    const w = await tab(), sel = { k: 'p', sp: 'nba', id: 101, n: 'Isaac Jansen', tid: 902, key: 'LKP' }; w.S.sxStart({ mode: 'p', sel }); const at = st => { w.S.cur.game = { ...clone(GAME), status: st }; return w.S.sxEnt(sel).card; };
    const c = at('final'); T('119a after the final the opponent is still RIV, and it says "final"', () => [c.next && c.next.oppTid === '901' && c.next.opp === 'RIV' && c.next.txt === 'LKP vs RIV · final' && c.nextKnown === true && !c.next.live, c]);
    for (const [st, x] of [['postponed', 'postponed'], ['Canceled', 'cancelled'], ['suspended', 'suspended']]) { const d = at(st); T(`119b a game Real has as "${st}": "${x}" beside the opponent`, () => [d.next && d.next.txt === `LKP vs RIV · ${x}` && d.next.oppTid === '901', d.next]); }
    const h = (() => { at('postponed'); const m = w.S.sxModel(); return txt(w.S.sxHeadHtml(m)); })(); T('119c …in the page\'s head', () => [/LKP vs RIV · postponed/.test(h), h]);
    const l = at('inProgress'); T('119d (guard) in play: "live now"', () => [l.next.live === true && / · live now$/.test(l.next.txt), l.next]);
  }

  /* ======== the seam: a team's players, a page's way back */
  {
    const w = await tab({ real: p => (/^\/teams\/950\/sport\/nba\/players/.test(p) ? { players: [P(61, 'Theo', 'Grant', 'C', 950), P(62, 'Nils', 'Aker', 'G', 950)] } : /^\/teams\/951/.test(p) ? { __status: 500 } : undefined) }); w.act('sxOpen'); await w.go(); const n = w.calls.length;
    T('S1 sxRoster, a side of the game on screen: from the game\'s list, no read', () => { const r = w.S.sxRoster('nba', 902); return [r.length === 4 && r[0].id === '101' && r[0].n === 'Isaac Jansen' && r[0].pos === 'F' && w.calls.length === n, r]; });
    const u = w.S.sxRoster && w.S.sxRoster('nba', 950); await wait(60); T('S2 …another team: undefined while its roster is read, then its players', () => { const r = w.S.sxRoster('nba', 950); return [u === undefined && r.length === 2 && r[1].n === 'Nils Aker' && w.reads(/teams\/950/).length === 1, r]; });
    if (w.S.sxRoster) { w.S.sxRoster('nba', 951); await wait(500); for (let i = 0; i < 40 && w.S.sxRoster('nba', 951) === undefined; i++) await wait(100); } T('S3 …null when Real didn\'t answer; none in tennis', () => [w.S.sxRoster('nba', 951) === null && w.S.sxRoster('tennis', 1).length === 0, '']);
    w.S.view.sx = { ...w.S.sxBlank(), mode: 'p', sel: { k: 'p', sp: 'nba', id: 5, n: 'X' }, back: {}, back2: [{ k: 1 }] }; w.S.sxStart({ mode: 'search', q: '' }); const b1 = w.q().back2; w.act('sxPick', { i: w.item('Kofi Duarte') }); T('S4 a page\'s way back (back2) is kept through the search and the pick there', () => [b1 && b1.length === 1 && w.q().back2 && w.q().back2.length === 1 && w.q().mode === 'p', { b1, b2: w.q().back2 }]);
  }
  done();
})();
