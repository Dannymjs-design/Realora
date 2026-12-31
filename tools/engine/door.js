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
  'sxEst', 'sxPathLog', 'sxLogParse', 'sxValP', 'sxPut', 'sxRmOf', 'sxStatBy'];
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
  return fn(win, win, doc, { pathname: '/' }, { userAgent: 'node', clipboard: {} }, k => copy(store.get(k)), (k, v) => { store.set(k, copy(v)); }, () => [...store.keys()], k => { store.delete(k); }, () => {}, gm, { script: { version: 'door' } }, () => 0, later);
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
  const st = { asked: 0, refused: 0, listAt: {}, boxAt: {}, soft: 0, err: '' };
  /** Real's path → the feed's answer. /odds/ never; another league's: not here. "Not here yet" (503) is remembered, so the next look asks again. */
  const feed = async p => { if (/\/odds\b/i.test(p)) { st.refused++; return { st: 404, body: null }; } if (!inLg(p)) return { st: 404, body: null }; st.asked++; let r = null; try { r = await o.feed(p); } catch (e) { st.err = String((e && e.message) || e).slice(0, 120); r = { st: 503 }; } if (r && r.st === 200 && r.body) return r; if (!r || r.st !== 404) st.soft++; return { st: 404, body: null }; };
  const S = boot(src, NAMES, async url => { url = String(url); if (/livefeed/.test(url)) return RJ(200, {}); const p = url.replace(/^https:\/\/(?:mobile)?web\.realapp\.com/, ''), r = await feed(p), m = /^\/home\/(\w+)\/day\/next/.exec(p); if (r.st === 200 && m) st.listAt[m[1]] = Date.now(); return RJ(r.st, r.body); });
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
    for (const g of games(sp)) { if (g.st === 2 || g.st === 3 || !(g.t > 0) || Date.now() < g.t - 60000 || Date.now() - g.t > 8 * 3600e3) continue; const k = `${sp}|${g.id}`; if (Date.now() - (st.boxAt[k] || 0) < liveMs - 500) continue; st.boxAt[k] = Date.now();
      const r = await feed(`/games/${g.id}/sport/${sp}/stats`); if (r.st !== 200) continue; const b = r.body;
      if (b.game) { const y = S.hmGame(b.game, sp); if (y && y.id === g.id) for (const L of S.HM.L.values()) { const i = L && Array.isArray(L.g) ? L.g.findIndex(x => x.id === g.id && x.sp === sp) : -1; if (i >= 0) { L.g[i] = { ...L.g[i], st: y.st, per: y.per, pn: y.pn, mi: y.mi, se: y.se, a: { ...L.g[i].a, sc: y.a.sc }, h: { ...L.g[i].h, sc: y.h.sc } }; S.HM.lv++; } } }
      const gg = gameOf(sp, g.id); if (gg && gg.st >= 1) { try { S.hmLiveLand(gg, b); } catch (e) { st.err = String(e && e.message).slice(0, 120); } } }
  }
  /** One look of a league: what was "not here yet" is asked again, tonight's list where a game is near or on, the queue, the boxes. */
  const looking = new Map(); function look(sp) { if (!leagues.includes(sp)) return Promise.resolve(); if (looking.has(sp)) return looking.get(sp); const p = look0(sp).catch(e => { st.err = String(e && e.message).slice(0, 120); }).then(() => { looking.delete(sp); }); looking.set(sp, p); return p; }
  async function look0(sp, max) {
    if (st.soft) { st.soft = 0; S.HM.err.clear(); S.HM.mt.clear(); } if (S.HM.stop) S.HM.stop = ''; if (!S.HM.open) S.HM.stale = true; S.hmOpen();
    const G = games(sp), age = Date.now() - (st.listAt[sp] || 0); if (st.listAt[sp] && age > (G.some(near) ? 20000 : 10 * 60000)) { const p = S.hmListPath(sp, S.hmDay()), r = await feed(p); if (r.st === 200) { S.hmHear(p, r.body); st.listAt[sp] = Date.now(); } }
    await pump(max || o.pumpMs || 8000); await live(sp);
  }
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
    const sd = num(z.s) ? z.s : num(z.sd) ? z.sd : undefined;
    return { v: +(+z.v).toFixed(3), p: z.over ? null : num(z.p) ? +z.p : null, live: !!z.live, ...(num(z.has) ? { has: z.has } : {}), ...(num(z.v0) ? { before: +(+z.v0).toFixed(3) } : {}), ...(sd !== undefined ? { sd: +sd.toFixed(3) } : {}), ...(num(z.n) ? { n: z.n } : {}),
      by: z.by === 'model' ? 'model' : z.by === 'reading' ? 'reading' : 'est', ...(z.over ? { why: 'over' } : {}), ...(z.past ? { past: true } : {}), asOf: asOf(sp, g) };
  }

  return {
    version, sha, look,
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
