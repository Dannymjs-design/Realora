// tools/engine/door.js — Realora's own numbers, outside the browser.
//
// The owner, Dec 31 2026: "Edge makes the pre-game and live projections itself, with the same engine as the panel (tests/_script.js already
// runs the script in Node), so there's one number everywhere." This file loads the WHOLE userscript, unchanged, in plain Node — stand-ins for
// the page and for Tampermonkey, as tests/_script.js has them — and asks it what a row of the main screen and a player's page ask it:
// sxEst(hmSel(sport, player), { stat, part, line, gm }). Nothing of the script is copied here: a number from this door IS the panel's number
// for the same inputs.
//
//   const { engine } = require('./door');                       (load(scriptPath, { feed, tz }) is the same)
//   const E = await engine({ file: '/path/to/real-predictor.user.js', leagues: ['nba'], feed });
//   E.version · E.sha · E.look(league) · E.info() · E.night(league) · E.ask([…]) · E.history(league, who, stat, line, 30)
//   E.reading({ league, gameId, at, players }) · E.status(league, gameId, who) · E.about(league, gameId) · E.final(league, gameId, asks)
//   E.race({ league, player, stat, line, side, gameId })        where tonight's number stands among his last 20 games at this moment (1.98.0)
// The door has no timer of its own: whoever holds it calls look(league) (every 5 s while a game is near or on, else every minute).
//
// feed(path) → Promise<{ st: 200 | 404 | 503, body }>: one of Real's own paths, answered in Real's shapes (tools/engine/feed_bdl.js makes one
// out of BALLDONTLIE); 503: not here yet, asked again at the next look. The door has NO network of its own: the script's fetch is this
// function, and its GM_xmlhttpRequest answers nothing. A path with /odds/ in it is refused here, before the feed: a line or a price can
// never reach the engine's store. A line is only ever the threshold of a question (Ask.line).
//
// Optional: tz, liveMs (the least time between two asks for one game's box, default 5 s), wait: false (don't fill before returning), at (a
// fixed moment the engine's clock starts from: for the shared fixture, tests/_engine.json).
'use strict';
const fs = require('fs'), crypto = require('crypto');

/** Every name of the script this door loads. tests/v303_engine_door_unit.js holds each against the script: a rename fails there. */
const NAMES = ['HM', 'view', 'wrappedFetch', 'hmPump', 'hmOpen', 'hmReset', 'sxBlank', 'hmGames', 'hmNow', 'hmGame', 'hmSel', 'hmSide', 'hmB', 'hmLiveBox', 'hmLiveLand', 'hmHear', 'hmListPath', 'hmDay',
  'sxEst', 'sxPathLog', 'sxLogParse', 'sxValP', 'sxPut', 'sxRmOf', 'sxStatBy', 'hmValsA'];
/** Loaded only where the script has them (the door runs on a script from before them too). plSt: "Is he playing?", one answer for every sport. */
const MAYBE = ['sxRtbIn', 'bdSea', 'plSt', 'svrTell', 'svrM', 'normName', 'lapOf', 'lapQuote', 'lapFrom', 'sxFeedParse', 'sxPathFeed', 'sxHeld', 'sxAgain', 'sxStRaw'];
/** The race's names (1.98.0): with one of them missing race() answers null, and the rest of the door is as it was. */
const RACE = ['lapOf', 'lapQuote', 'lapFrom', 'sxFeedParse', 'sxPathFeed', 'sxHeld', 'sxAgain'];
const RJ = (status, body) => ({ status, ok: status >= 200 && status < 300, headers: { get: k => (k === 'content-type' ? 'application/json' : null) }, json: async () => body || {} });
const copy = v => (v === undefined ? undefined : JSON.parse(JSON.stringify(v)));
const num = x => typeof x === 'number' && Number.isFinite(x);

/** The script's text → its inner functions by name (the loader of tests/_script.js, with a store of its own and real timeouts). */
function boot(src, names, fetch) {
  const a = src.indexOf('(function () {'), b = src.lastIndexOf('})();'); if (a < 0 || b < 0) throw new Error('the script is not shaped the way the door expects');
  const code = `return ${src.slice(a, b)}\n  return { ${names.join(', ')} };\n})();`, store = new Map();
  const doc = { hidden: false, readyState: 'interactive', addEventListener() {}, createElement: () => ({ attachShadow: () => ({ querySelector: () => null, addEventListener() {} }), remove() {} }), documentElement: { contains: () => false, appendChild() {} }, body: null };
  const win = { fetch, Event: function () {}, dispatchEvent() {}, addEventListener() {}, removeEventListener() {}, document: doc, Response: class { json() { return Promise.resolve({}); } }, location: { reload() {} } };
  const later = (f, ms, ...x) => { const t = setTimeout(f, ms, ...x); if (t && t.unref) t.unref(); return t; };
  const gm = o => { later(() => { try { if (o && o.onerror) o.onerror({ status: 0, error: 'no network in the door' }); } catch { /* nobody waits */ } }, 0); return { abort() {} }; };
  const fn = new Function('unsafeWindow', 'window', 'document', 'location', 'navigator', 'GM_getValue', 'GM_setValue', 'GM_listValues', 'GM_deleteValue', 'GM_setClipboard', 'GM_xmlhttpRequest', 'GM_info', 'setInterval', 'setTimeout', code);
  const S = fn(win, win, doc, { pathname: '/' }, { userAgent: 'node', clipboard: {} }, k => copy(store.get(k)), (k, v) => { store.set(k, copy(v)); }, () => [...store.keys()], k => { store.delete(k); }, () => {}, gm, { script: { version: 'door' } }, () => 0, later);
  return [S, store];
}

/** A clock that starts at `at` and runs on from there (the fixture's). */
function clockAt(at) { const RD = Date, t0 = RD.now(), now = () => at + (RD.now() - t0); class D extends RD { constructor(...x) { if (x.length) super(...x); else super(now()); } static now() { return now(); } } globalThis.Date = D; }

const PARTS = /^(?:full|ot|[qhp]\d|i\d|f5|l4|s\d|r\d)$/, SIDE_ST = /^(?:tot|mar|win|wrg)$/;

async function engine(o = {}) {
  if (typeof o.feed !== 'function' || !o.file) throw new Error('the door needs the script\'s file and a feed');
  if (o.tz) process.env.TZ = o.tz; // (the script's night turns at 5 in the morning "by the clock here": the owner's, not the server's)
  if (num(o.at)) clockAt(o.at);
  const src = fs.readFileSync(o.file, 'utf8'), version = (/@version\s+(\S+)/.exec(src) || [])[1] || '', sha = crypto.createHash('sha256').update(src).digest('hex');
  const leagues = (o.leagues || ['nba']).slice(), liveMs = o.liveMs || 5000, inLg = p => leagues.some(s => new RegExp(`/${s}(?:/|\\?|$)`).test(p));
  const st = { asked: 0, refused: 0, listAt: {}, boxAt: {}, soft: 0, err: '', fd: new Map(), fly: new Map(), race: 0, raceN: 0 };
  /** Real's path → the feed's answer. /odds/ never; another league's: not here. "Not here yet" (503) is remembered, so the next look asks again. */
  const feed = async p => { if (/\/odds\b/i.test(p)) { st.refused++; return { st: 404, body: null }; } if (!inLg(p)) return { st: 404, body: null }; st.asked++; let r = null; try { r = await o.feed(p); } catch (e) { st.err = String((e && e.message) || e).slice(0, 120); r = { st: 503 }; } if (r && r.st === 200 && r.body) return r; if (!r || r.st !== 404) st.soft++; return { st: 404, body: null }; };
  const has = n => new RegExp(`(?:function\\*? |const |let )${n}\\b`).test(src), [S, store] = boot(src, [...NAMES, ...MAYBE.filter(has)], async url => { url = String(url); if (/livefeed/.test(url)) return RJ(200, {}); const p = url.replace(/^https:\/\/(?:mobile)?web\.realapp\.com/, ''), r = await feed(p), m = /^\/home\/(\w+)\/day\/next/.exec(p); if (r.st === 200 && m) st.listAt[m[1]] = Date.now(); return RJ(r.st, r.body); });
  // The script reads only when it thinks its tab is signed in, in front and on its main screen: so it is told. Nothing of Real's is held: the "sign-in" is a word.
  await S.wrappedFetch('https://web.realapp.com/livefeed/all/feed', { headers: { 'real-request-token': 'door' } });
  S.view.open = true; S.view.sx = { ...S.sxBlank(), back: { tab: 'team' } }; S.hmReset(S.view.sx.back);
  const wait = ms => new Promise(r => setTimeout(r, ms));
  const games = sp => { let L = []; for (const d of [0, 1, 2]) { try { L = L.concat(S.hmGames(sp, d).map(S.hmNow)); } catch { /* that day isn't in yet */ } } const seen = new Set(); return L.filter(g => !seen.has(g.id) && seen.add(g.id)); };
  const gameOf = (sp, id) => games(sp).find(g => g.id === String(id)) || null;
  const near = g => g.st === 1 || (g.st === 0 && g.t > 0 && Math.abs(g.t - Date.now()) < 3 * 3600e3);
  /** The script's own queue (hmPump) until nothing more is on its way: what it asks for and in which order is the panel's own, so what is held is too. */
  async function pump(max) { const t = Date.now(); for (let q = 0; Date.now() - t < max;) { S.hmPump(); if (!S.HM.fly.size) { if (++q > 12) break; } else q = 0; await wait(20); } }
  /** A game that is on: its box; where the feed's answer carries the game itself (`game`), its period, clock and score too. */
  async function live(sp) {
    for (const g of games(sp)) { const X = S.HM.X.get(g.id), fin = g.st === 2 && !(X && X.f) && Date.now() - g.t < 30 * 3600e3, k = `${sp}|${g.id}${fin ? '|f' : ''}`; /* (a game that is over: its last box once, for what its numbers came to) */ if (g.st === 3 || !(g.t > 0) || Date.now() < g.t - 60000 || (g.st === 2 ? !fin : Date.now() - g.t > 8 * 3600e3)) continue; if (Date.now() - (st.boxAt[k] || 0) < (fin ? 30000 : liveMs - 500)) continue; st.boxAt[k] = Date.now();
      const r = await feed(`/games/${g.id}/sport/${sp}/stats`); if (r.st !== 200) continue; const b = r.body;
      if (b.game) { const y = S.hmGame(b.game, sp); if (y && y.id === g.id) for (const L of S.HM.L.values()) { const i = L && Array.isArray(L.g) ? L.g.findIndex(x => x.id === g.id && x.sp === sp) : -1; if (i >= 0) { L.g[i] = { ...L.g[i], st: y.st, per: y.per, pn: y.pn, mi: y.mi, se: y.se, a: { ...L.g[i].a, sc: y.a.sc }, h: { ...L.g[i].h, sc: y.h.sc } }; S.HM.lv++; } } }
      if (b.feed) st.fd.set(k, b.feed); const gg = gameOf(sp, g.id); if (gg && gg.st >= 1) { try { S.hmLiveLand(gg, b); } catch (e) { st.err = String(e && e.message).slice(0, 120); } } }
  }
  /** One look of a league: what was "not here yet" is asked again, tonight's list where a game is near or on, the queue, the boxes. */
  const looking = new Map(); function look(sp) { if (!leagues.includes(sp)) return Promise.resolve(); if (looking.has(sp)) return looking.get(sp); const p = look0(sp).catch(e => { st.err = String(e && e.message).slice(0, 120); }).then(() => { looking.delete(sp); }); looking.set(sp, p); return p; }
  async function look0(sp, max) {
    if (st.soft) { st.soft = 0; S.HM.err.clear(); S.HM.mt.clear(); } if (S.HM.stop) S.HM.stop = ''; if (!S.HM.open) S.HM.stale = true; S.hmOpen();
    const G = games(sp), age = Date.now() - (st.listAt[sp] || 0); if (st.listAt[sp] && age > (G.some(near) ? 20000 : 10 * 60000)) { const p = S.hmListPath(sp, S.hmDay()), r = await feed(p); if (r.st === 200) { S.hmHear(p, r.body); st.listAt[sp] = Date.now(); } }
    // (Who is hurt the script reads as its screen opens, and again only when it is opened anew; the door's stays open. So it is told its notes are old: every 5 minutes with a game near or on, else every 20.)
    const nt = S.HM.N.get(sp); if (nt && Date.now() - nt.at > (G.some(near) ? 5 : 20) * 60000) { nt.at = 0; S.HM.stale = true; }
    await pump(max || o.pumpMs || 8000); await table(sp); await live(sp);
  }
  /** The race's table (1.105.0: the script's numbers of an NBA game in play go by it): asked every five minutes until there is one, then every hour; what it means is the script's own to say (sxRtbIn). None: every number is as it was without it. */
  async function table(sp) { if (sp !== 'nba' || !S.sxRtbIn || !S.bdSea || Date.now() - st.race < (st.raceN ? 60 : 5) * 60000) return; st.race = Date.now(); const r = await feed(`/edge/sport/nba/race?season=${S.bdSea('nba')}`); if (r.st === 200) { S.sxRtbIn(r.body); st.raceN = Array.isArray(r.body.games) ? r.body.games.length : 0; } }
  if (o.wait !== false) for (const sp of leagues) await look0(sp, o.fillMs || 120000);

  const through = sp => { let t = 0; try { for (const g of S.hmB(sp).G.values()) if (g.t > t) t = g.t; } catch { /* nothing held */ } return t ? new Date(t).toISOString().slice(0, 10) : ''; };
  const held = sp => { try { return S.hmB(sp).G.size; } catch { return 0; } };
  const clockOf = g => (!g || g.st !== 1 ? null : `${g.per || ''}${g.mi != null ? ` ${g.mi}:${String(g.se ?? 0).padStart(2, '0')}` : ''}`.trim() || null);
  const asOf = (sp, g) => { const X = g ? S.hmLiveBox(g) : null; return { boxAt: X ? X.at : null, clock: clockOf(g), listAt: st.listAt[sp] || 0, through: through(sp), engine: `${version}+${sha.slice(0, 16)}` }; };
  const none = (sp, g, why = 'none') => ({ v: null, p: null, live: false, by: 'est', why, asOf: asOf(sp, g) });
  const selOf = (sp, who, g) => { if (who.kind === 'side') { const id = String(who.id), s = g ? (g.h.id === id ? g.h : g.a.id === id ? g.a : null) : null; return { k: 't', sp, id, tid: id, key: s ? s.k : '', n: s ? s.n : '' }; } return S.hmSel(sp, String(who.id)); };

  /** One question. A spread's line is the side's own as an app writes it (−3.5: p is the chance it wins by more than 3.5). */
  function one(a) {
    const sp = a && a.league; if (!sp || !leagues.includes(sp) || !a.who || !PARTS.test(String(a.part || 'full'))) return none(leagues.includes(sp) ? sp : leagues[0], null);
    const g = gameOf(sp, a.gameId); if (!held(sp)) return none(sp, g, 'hold');
    const sel = selOf(sp, a.who, g); if (a.who.kind === 'player' && !sel.n) return none(sp, g);
    const mn = num(a.min) && a.min ? { cw: a.min > 0 ? 'f' : 'l', mn: Math.abs(a.min) } : {};
    const q = { stat: a.stat, part: a.part || 'full', line: num(a.line) ? a.line : null, ...(a.lens ? { lens: a.lens } : a.who.kind === 'side' ? { lens: SIDE_ST.test(a.stat) ? 'game' : 'for' } : {}), ...(g ? { gm: g.id } : {}), ...mn };
    let z = null; try { z = S.sxEst(sel, q); } catch (e) { st.err = String(e && e.message).slice(0, 120); }
    if (!z) return none(sp, g); if (z.v == null) return { ...none(sp, g, z.why === 'few' ? 'few' : z.why === 'out' ? 'out' : 'none'), ...(num(z.n) ? { n: z.n } : {}) };
    // (wpl: what can come of the line, [over it / covers / wins, the stake back, under it]. A side's is the script's own (an unlisted getter on its answer, read straight off it); a player's count at a half line has no stake back.)
    const said = z => { let wpl = null; try { const w = z.wpl; if (Array.isArray(w) && w.length === 3 && w.every(num)) wpl = w.map(x => +x.toFixed(3)); } catch { wpl = null; } const pz = z.over ? null : num(z.p) ? +z.p : null; if (!wpl && pz != null && a.who.kind === 'player' && q.line != null && Math.abs(q.line % 1) === 0.5) wpl = [pz, 0, +(1 - pz).toFixed(3)]; return { v: +(+z.v).toFixed(3), p: pz, ...(wpl && !z.over ? { wpl } : {}) }; };
    const sd = num(z.s) ? z.s : num(z.sd) ? z.sd : undefined, N = said(z);
    // (1.110.1) A number in play stands its ground (the script's sxStand). raw: the one it works out to at this moment, only where that is another: for whoever acts on a number (an alert), never to be shown as ours.
    let raw = null; if (z.live && S.sxStRaw) { try { raw = S.sxStRaw(() => { const y = S.sxEst(sel, q); return y && y.v != null ? said(y) : null; }); } catch (e) { st.err = String(e && e.message).slice(0, 120); } if (raw && JSON.stringify(raw) === JSON.stringify(N)) raw = null; }
    return { ...N, live: !!z.live, ...(num(z.has) ? { has: z.has } : {}), ...(num(z.v0) ? { before: +(+z.v0).toFixed(3) } : {}), ...(sd !== undefined ? { sd: +sd.toFixed(3) } : {}), ...(num(z.n) ? { n: z.n } : {}),
      by: z.by === 'model' ? 'model' : z.by === 'reading' ? 'reading' : 'est', ...(z.over ? { why: 'over' } : {}), ...(z.past ? { past: true } : {}), ...(raw ? { raw } : {}), asOf: asOf(sp, g) };
  }

  /** …the same as the script keeps a reading since 1.99.0, when the panel's own are of its saved lines' games alone (`svr:{sport}:{game}`: each man's numbers by his id, the score): the script takes them from there, by the same order of sources. */
  function svr(sp, gameId, at, players, pp) {
    const k = `${sp}:${gameId}`, g = gameOf(sp, gameId), t = num(at) && at > 0 ? at : Date.now(), R = { v: 1, t: (g && g.t) || t, at: t, lv: '', p: {}, L: [] }; let B = null; try { B = S.hmB(sp); } catch { B = null; }
    for (const x of Array.isArray(players) && g && B ? players.slice(0, 60) : []) { const nm = x && S.normName(String(x[0] || '')), tid = x && (x[1] === 'a' ? g.a.id : g.h.id); if (!nm || !x[2] || typeof x[2] !== 'object') continue; const F = [...B.P].filter(([id, v]) => S.normName(v[0]) === nm && S.hmSide(sp, id) === tid); if (F.length !== 1) continue; const s = {}; for (const [sk, v] of Object.entries(x[2])) { if (!num(v) || v < 0) continue; let q = null; try { q = S.sxStatBy(sp, 'p', null, sk, F[0][1][1] || ''); } catch { q = null; } if (q && q.key === sk && q.kind === 'n') s[sk] = { m: v, r: v }; } if (Object.keys(s).length) R.p[`p:${F[0][0]}`] = { n: x[0], k: 'p', tid, s, q: {} }; }
    if (pp) R.g = { a: pp[0], h: pp[1], ra: pp[0], rh: pp[1] }; S.svrM.delete(k); if (Object.keys(R.p).length || R.g) store.set(`svr:${k}`, R); else store.delete(`svr:${k}`); S.svrTell();
  }
  /** A paid reading's player projections, handed in (Edge has them from the panel: the bridge's `players`): kept as the script keeps a saved reading, so the script itself takes them as it takes a saved reading's (sxNbRaw's order of sources: before the start the reading's number, in play what he has and the reading's share still to come). No formula here.
   *  players: [[full name, 'a' | 'h', { stat key: number }], …], each number kept as the reading's own row of that stat (tries and made / tried with them; a sum is made of its parts by the script). score: [away, home], the reading's projected score: the game's total, spread and team totals are then the reading's too.
   *  Neither: the reading is taken away. → how many players were kept. (The bridge's builder wrote and tested this version: scratchpad/bridge/DOOR-NEEDS.md.) */
  function reading({ league: sp, gameId, at, players, score }) {
    if (!leagues.includes(sp) || gameId == null) return 0; const key = `pred:${sp}:${gameId}`, ix = copy(store.get('gamesIdx')) || { v: 1, g: {} }, k = `${sp}:${gameId}`; if (!ix.g) ix.g = {};
    const P = new Set(), rows = []; for (const x of Array.isArray(players) ? players.slice(0, 60) : []) { const name = x && String(x[0] || '').trim(); if (!name || !x[2] || typeof x[2] !== 'object') continue; for (const [sk, v] of Object.entries(x[2])) { if (!num(v) || v < 0) continue; let Sx = null; try { Sx = S.sxStatBy(sp, 'p', null, sk, ''); } catch { Sx = null; } if (Sx && Sx.key === sk && Sx.kind === 'n') { rows.push({ player: name, market: Sx.label, pick: 'over', line: '', projection: v }); P.add(name); } } }
    const pp = Array.isArray(score) && score.length === 2 && score.every(num) ? score.slice() : null;
    if (S.svrTell) svr(sp, gameId, at, players, pp); if (!P.size && !pp) { store.delete(key); delete ix.g[k]; store.set('gamesIdx', ix); S.HM.mv++; return 0; }
    const t = num(at) && at > 0 ? at : Date.now(); store.set(key, { at: t, sport: sp, kind: 'pre', v: 'door', pred: { player_projections: [], player_props: rows, ...(pp ? { projected_points: { away: pp[0], home: pp[1] } } : {}) } }); const { pp: _was, ...e } = ix.g[k] || {}; ix.g[k] = { ...e, at: t, ...(pp ? { pp } : {}) }; store.set('gamesIdx', ix); S.HM.mv++; return P.size;
  }
  /** Is he playing? The script's own one answer (plSt), where the script has it → the seams' Status; a script from before it: null. */
  function status(sp, gameId, who) {
    if (!S.plSt || !leagues.includes(sp) || !who || who.kind !== 'player') return null; const g = gameOf(sp, gameId), id = String(who.id), sel = S.hmSel(sp, id); if (!g) return null;
    let s = null; try { s = S.plSt(sp, id, sel.n || '', { id: g.id, status: g.st === 1 ? 'inprogress' : g.st === 2 ? 'final' : 'scheduled', dateTime: new Date(g.t).toISOString(), awayTeamId: g.a.id, homeTeamId: g.h.id }); } catch { s = null; }
    const k = s && /^(?:wait|in|bench|left|out)$/.test(s.k) ? s.k : 'unknown'; return { league: sp, gameId: String(gameId), who, state: k, since: (s && +s.at) || 0, sure: !!s && (!s.chat || !!s.ok), from: !s ? '' : s.chat ? 'chat' : g.st === 1 ? 'box' : 'notes', words: (s && s.w) || '' };
  }

  /** A game's men and what is known of it: whether who began is known for both sides (in play: in the box held; before: in each side's newest evening held), whether who is on the floor is, and of every man the store or the box knows, the script's own "is he playing" (plSt; a script from before it: unknown). */
  function about(sp, gameId) {
    if (!leagues.includes(sp)) return null; const g = gameOf(sp, gameId); if (!g) return null; const X = S.hmLiveBox(g), B = (() => { try { return S.hmB(sp); } catch { return null; } })(), ids = new Set(), sides = [g.a.id, g.h.id];
    if (B) for (const [pid] of B.P) { let t = ''; try { t = S.hmSide(sp, pid) || ''; } catch { t = ''; } if (sides.includes(t)) ids.add(String(pid)); } if (X) for (const pid of X.m.keys()) ids.add(String(pid));
    const bySide = k => sides.every(t => { const L = X ? [...X.m.values()].filter(x => x.tid === t) : []; return L.length >= 5 && L.some(x => x[k] !== undefined); }), five = t => { const G = B && B.byT.get(t), n = G && G[0] ? [...G[0].p.values()].filter(y => y[0] === t && y[1]).length : 0; return n === 5; };
    const men = [...ids].map(id => { const x = status(sp, gameId, { kind: 'player', id }); return x ? { id, state: x.state, sure: x.sure, since: x.since, words: x.words, from: x.from } : { id, state: 'unknown', sure: false, since: 0, words: '', from: '' }; });
    return { starters: g.st === 1 && X ? bySide('s5') : sides.every(five), floor: g.st === 1 && !!X && bySide('fl'), men };
  }
  /** What the number of each ask came to, once its game is over: from its last box while it is on a list; a game of the days before from the evenings held (a whole game's count of a player, the sides' score). Open: not over, or not known here. */
  function final(sp, gameId, asks) {
    const A = Array.isArray(asks) ? asks : [], open = () => ({ state: 'open' }); if (!leagues.includes(sp)) return A.map(open); const g = gameOf(sp, gameId), id = String(gameId);
    const side = (a, hid, aid, hs, as) => { const h = String(hid) === String(a.who.id), aw = String(aid) === String(a.who.id); if ((!h && !aw) || !num(hs) || !num(as)) return open(); const us = h ? hs : as, th = h ? as : hs, n = a.stat === 'tot' ? us + th : a.stat === 'mar' ? us - th : /^(?:pts|g|r)$/.test(a.stat) && (a.lens || 'for') !== 'game' ? (a.lens === 'against' ? th : us) : null; return n == null ? open() : { state: 'final', n }; };
    const whole = a => !!a && !!a.who && (a.part || 'full') === 'full' && !a.min; // (a part of a finished game: not said here)
    if (g) { if (g.st === 3) return A.map(() => ({ state: 'void', why: 'off' })); const X = S.HM.X.get(g.id); if (g.st !== 2 || !X || !X.f) return A.map(open);
      return A.map(a => { try { if (!whole(a)) return open(); if (a.who.kind === 'side') return side(a, g.h.id, g.a.id, g.h.sc, g.a.sc); const pid = String(a.who.id), x = X.m.get(pid); if (!x) return { state: 'void', why: 'didnt-play' }; const Sx = S.sxStatBy(sp, 'p', null, a.stat, S.hmSel(sp, pid).pos || ''); if (!Sx || Sx.key !== a.stat) return open(); const v = S.sxValP(Sx, sp, x); return num(v) ? { state: 'final', n: v } : open(); } catch { return open(); } }); }
    let G = null; try { const B = S.hmB(sp); G = B.G.get(id) || B.G.get(+id) || null; } catch { G = null; } if (!G) return A.map(open);
    return A.map(a => { try { if (!whole(a)) return open(); if (a.who.kind === 'side') return side(a, G.hid, G.aid, G.hs, G.as);
      const pid = String(a.who.id); if (![...G.p.keys()].some(k => String(k) === pid)) return { state: 'void', why: 'didnt-play' }; const x = S.hmValsA(sp, pid, a.stat).find(y => y.g === G || String(y.g.gid) === id); return x && num(x.v) ? { state: 'final', n: x.v } : open(); } catch { return open(); } });
  }

  /** "Race against himself", for a saved line and for an alert's last sentence: where tonight's number stands among his last 20 games at this same moment of the game, and in how many of them
   *  he added enough from here on. Every count is the script's own (lapOf, lapQuote, lapFrom: nothing is worked out here), over "his last 20" with no filter, by the box's number alone.
   *  A past game stands in it only where its plays come to his box (the script's rule); its plays are asked of the feed as Real's own game feed, one answer a game for every player of both
   *  sides, each once (a finished game's never change).
   *  NOTHING WAITS FOR A READ: the answer is made at once from the plays that are held, the games still missing are asked for behind it (one after the other; what the feed hasn't got
   *  yet, 503, is asked again at the next call), and the next call has them. `wait: true` (the tests, the fixture) comes back only once they were all asked for.
   *  → null: no race in this script, or he isn't known | { can: 0, no: why in words } | { can: 1, quote: { k, n, w: 'ahead of 12 of 15' } | null, from: { k, n, push } | null,
   *      games: how many stand in it, of: how many were looked at, pend: how many of them have no plays here yet, out: how many are here and left out (the plays don't come to his box,
   *      or a play has no clock), miss: [words], at: { x, v, clock } | null }
   *  quote and from are null before his game is on, once it is over, and under 8 games (the study's rule, the script's LAP_MIN). from needs a line. */
  const feedIn = (sp, p) => { let f = st.fly.get(p); if (!f) { f = (async () => { const r = await feed(p); if (r.st !== 200) return 0; let x = null; try { x = await S.sxFeedParse(r.body, sp, 'all'); } catch { x = null; } S.sxPut(p, x || { none: 1 }, 864e5); S.sxAgain(); return 1; })().catch(() => 0).finally(() => { st.fly.delete(p); }); st.fly.set(p, f); } return f; };
  async function race(a) {
    if (!a || RACE.some(k => typeof S[k] !== 'function')) return null; const sp = a.league; if (!leagues.includes(sp) || a.stat == null) return null;
    const id = String(a.player && typeof a.player === 'object' ? a.player.id : a.player), g0 = gameOf(sp, a.gameId) || games(sp)[0], sea = (g0 && g0.sn) || null; let sel = null; try { sel = S.hmSel(sp, id); } catch { sel = null; } if (!sel || !sel.n || !sea) return null;
    const line = num(a.line) ? a.line : null, side = /^u/i.test(String(a.side || '')) ? 'u' : 'o', q = { stat: a.stat, part: 'full', line, side, lap: {} }, ask = () => { try { return S.lapOf(sel, q, { plain: 1, line, side, proj: null }); } catch (e) { st.err = String(e && e.message).slice(0, 120); return null; } };
    const lp = S.sxPathLog(sp, id, sea), la = st.fd.get(lp) || 0; if (Date.now() - la > 6e5 || S.sxHeld(lp) === undefined) { const r = await feed(lp); let lg = null; if (r.st === 200) { try { lg = S.sxLogParse(r.body, sp, id); } catch { lg = null; } } if (!lg || !Array.isArray(lg.g)) return null; S.sxPut(lp, lg, 36e5); if (st.fd.size > 4000) st.fd.clear(); st.fd.set(lp, Date.now()); S.sxAgain(); }
    let L = ask(); if (!L) return null; if (!L.can) return { can: 0, no: L.no || '' };
    const lack = () => (L.G || []).map(g => S.sxPathFeed(sp, g.gid, 'all')).filter(p => S.sxHeld(p) === undefined), need = lack();
    if (need.length) { const work = (async () => { for (const p of need) await feedIn(sp, p); })(); if (a.wait) { await work; L = ask(); if (!L || !L.can) return null; } }
    const pend = lack().length, now = L.now && !L.now.over && num(L.now.x) && num(L.now.v) && !L.now.un ? L.now : null; let Q = null, F = null; try { Q = S.lapQuote(L); if (now && line != null) F = S.lapFrom(L, now.x, now.v); } catch (e) { st.err = String(e && e.message).slice(0, 120); }
    return { can: 1, quote: Q ? { k: Q.k, n: Q.n, w: Q.w } : null, from: F && !F.few && !F.end ? { k: F.k, n: F.n, push: F.push || 0 } : null, games: L.past.length, of: L.of, pend, out: Math.max(0, L.of - L.past.length - pend), miss: (L.miss || []).map(x => x[1]), at: now ? { x: now.x, v: now.v, clock: now.clk || null } : null };
  }

  return {
    version, sha, look, reading, status, about, final, race,
    info() { const L = {}; for (const sp of leagues) { let b = null; for (const g of games(sp)) { const X = S.hmLiveBox(g); if (X && X.at > (b || 0)) b = X.at; } L[sp] = { through: through(sp), games: held(sp), boxAt: b }; } return L; },
    night(league) {
      if (!leagues.includes(league)) return []; let P = null; try { P = S.hmB(league).P; } catch { P = new Map(); }
      const by = new Map(); for (const [pid, p] of P) { let t = ''; try { t = S.hmSide(league, pid) || ''; } catch { t = ''; } if (!t) continue; if (!by.has(t)) by.set(t, []); by.get(t).push({ id: String(pid), name: p[0] || '', side: t, ...(p[1] ? { pos: p[1] } : {}) }); }
      const sd = s => ({ id: s.id, key: s.k, name: s.n, ...(num(s.sc) ? { score: s.sc } : {}) });
      return games(league).map(g => ({ league, gameId: g.id, start: g.t, state: g.st === 1 ? 1 : g.st === 2 ? 2 : 0, away: sd(g.a), home: sd(g.h), players: [...(by.get(g.a.id) || []), ...(by.get(g.h.id) || [])].filter(x => x.name) }));
    },
    ask(batch) { return (Array.isArray(batch) ? batch : []).slice(0, 500).map(a => { try { return one(a); } catch { return none(leagues[0], null); } }); },
    /** His last n games played, from his own season log (the main screen's store holds about twenty a side). roleChanged: one of the script's own role marks (sxRmOf: a start, a new side, back after games out…) lies inside those n games and still holds. */
    async history(league, who, stat, line, n = 30) {
      if (!leagues.includes(league) || !who || who.kind !== 'player' || !num(line)) return null; const id = String(who.id), sel = S.hmSel(league, id), g0 = games(league)[0], sea = (g0 && g0.sn) || null; if (!sea) return null;
      const path = S.sxPathLog(league, id, sea), r = await feed(path); if (r.st !== 200) return null; let lg = null; try { lg = S.sxLogParse(r.body, league, id); } catch { lg = null; } if (!lg || !Array.isArray(lg.g)) return null;
      const Sx = S.sxStatBy(league, 'p', null, stat, sel.pos || ''); if (!Sx || Sx.key !== stat) return null;
      const V = []; for (const g of lg.g) { if (g.dnp || !(g.t < Date.now())) continue; let v = null; try { v = S.sxValP(Sx, league, g); } catch { v = null; } if (num(v)) V.push({ v, m: num(g.mins) ? g.mins : null, gid: g.gid }); }
      const W = V.slice(0, n), av = L => { const m = L.map(x => x.m).filter(num); return m.length ? +(m.reduce((a, b) => a + b, 0) / m.length).toFixed(2) : null; };
      let role = false; try { S.sxPut(path, lg, 6e5); const M = S.sxRmOf(sel, [sea], sel.tid, 'cur'), in30 = new Set(W.slice(0, -1).map(x => String(x.gid))); for (const [gid, L] of M) if (in30.has(String(gid)) && L.some(x => x.on)) role = true; } catch { role = false; }
      return { n: W.length, over: W.filter(x => x.v > line).length, under: W.filter(x => x.v < line).length, push: W.filter(x => x.v === line).length, last: W.slice(0, 10).map(x => x.v), min5: av(W.slice(0, 5)), min30: av(W), roleChanged: role };
    },
  };
}
/** load(scriptPath, { feed, tz, leagues }): the same engine, by the script's path. */
const load = (scriptPath, o = {}) => engine({ ...o, file: scriptPath });
module.exports = { engine, load, NAMES };
