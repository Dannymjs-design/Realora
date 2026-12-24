// 1.81.0 — a stand-in Edge for the ★ lines' message (contract version 1), and a tab of the panel on a clock the test holds.
// The checker (shape, cant) is the contract's own (its make.js), word for word in what it refuses; the fixtures are tests/_edge_lines.json, made-up games. No network.
const fs = require('fs'), path = require('path');
const { load } = require('./_script');
const FILE = process.env.RP_FILE || path.join(__dirname, '..', 'real-predictor.user.js');
const FX = JSON.parse(fs.readFileSync(path.join(__dirname, '_edge_lines.json'), 'utf8'));
const KEY = 'rk_' + 'aB3_dE5-gH7'.repeat(4).slice(0, 43), URL0 = 'https://edgehq.up.railway.app', PATH = '/api/realora/lines', HOUR = 36e5;

// ---- the contract's rules
const HO = 'pts reb ast stl blk to pf oreb dreb fg fga 3fg 3fga fts fta', HT = 'score reb ast stl blk to pf oreb dreb fg 3fg 3fga fts pip fbp pot', FP = 'pyds ptd cmp patt pint car ruyds rutd rec reyds retd tgt td tkl solo sack dint fgm xpm kpts', FT = 'score yds pyds ruyds fd to sack pty ptyyds fg';
const KEYS = { nba: [HO, HT], ncaam: [HO, HT], ncaaw: [HO, HT], nfl: [FP, FT], ncaaf: [FP, FT], nhl: ['goal ast pts sog hits blks pim gva tka fo save ga', 'score sog hits blks pim gva tka fo ppg ppo'], soccer: ['goal ast chance sot yellow red save ga', 'score cor chance sot yellow red save off'] };
const Q = ['game', 'h1', 'h2', 'q1', 'q2', 'q3', 'q4'], PT = { nba: Q, ncaaw: Q, nfl: Q, ncaaf: Q, ncaam: ['game', 'h1', 'h2'], nhl: ['game', 'reg', 'p1', 'p2', 'p3'], soccer: ['game', 'h1', 'h2'] };
const NAME = /^[\p{L}\p{N} .,'’‘&()\-/]+$/u, int = Number.isSafeInteger, only = (o, k) => o && typeof o === 'object' && !Array.isArray(o) && Object.keys(o).every(x => k.includes(x)) && k.every(x => x in o);
const names = s => only(s, ['names']) && Array.isArray(s.names) && s.names.length >= 1 && s.names.length <= 8 && s.names.every(n => typeof n === 'string' && n.length <= 64 && NAME.test(n));
const SPORTS = ['nfl', 'ncaaf', 'nba', 'wnba', 'ncaam', 'ncaaw', 'nhl', 'mlb', 'ncaabb', 'soccer'], PARTS = ['game', 'reg', 'h1', 'h2', 'q1', 'q2', 'q3', 'q4', 'p1', 'p2', 'p3', 'f5', 'i1'];
function line(l) {
  if (!only(l, ['id', 'who', 'player', 'tag', 'side', 'stat', 'dir', 'line', 'part'])) return false;
  if (!/^[0-9a-z]{8,16}$/.test(l.id) || !['player', 'side', 'game'].includes(l.who) || !PARTS.includes(l.part) || ![null, 'a', 'h'].includes(l.side) || ![null, 'over', 'under'].includes(l.dir)) return false;
  if (!(l.tag === null || /^[A-Z]{1,3}$/.test(l.tag)) || !(l.player === null || (typeof l.player === 'string' && l.player.length <= 64 && NAME.test(l.player)))) return false;
  if (!(l.line === null || (Number.isFinite(l.line) && Math.abs(l.line) <= 2000 && Math.abs(l.line * 4 - Math.round(l.line * 4)) < 1e-9))) return false;
  if (typeof l.stat !== 'string' || !/^(win|spread|[a-z0-9]{2,8}(\+[a-z0-9]{2,8}){0,4})$/.test(l.stat)) return false;
  if (l.who === 'player') return !!l.player && l.stat !== 'win' && l.stat !== 'spread' && !!l.dir && l.line !== null && l.line >= 0;
  if (l.player !== null || l.tag !== null) return false; if ((l.who === 'side') !== (l.side !== null)) return false;
  if (l.stat === 'win') return l.who === 'side' && l.dir === null && l.line === null; if (l.stat === 'spread') return l.who === 'side' && l.dir === null && l.line !== null;
  return !!l.dir && l.line !== null && l.line >= 0;
}
function shape(m) {
  if (!m || typeof m !== 'object' || Array.isArray(m)) return 'schema'; if (m.v !== 1) return 'version'; if (!only(m, ['v', 'from', 'rev', 'ver', 'games'])) return 'schema';
  if (!/^[0-9a-z]{12}$/.test(m.from) || !int(m.rev) || m.rev <= 0 || !/^[0-9A-Za-z.+-]{1,16}$/.test(m.ver) || !Array.isArray(m.games) || m.games.length > 40) return 'schema';
  const seen = new Set(); let n = 0;
  for (const g of m.games) {
    if (!only(g, ['sport', 'gameId', 'start', 'away', 'home', 'lines']) || !SPORTS.includes(g.sport) || typeof g.gameId !== 'string' || !/^[0-9A-Za-z_-]{1,24}$/.test(g.gameId) || !int(g.start) || !names(g.away) || !names(g.home) || !Array.isArray(g.lines) || g.lines.length < 1 || g.lines.length > 40) return 'schema';
    const k = `${g.sport}|${g.gameId}`; if (seen.has(k)) return 'schema'; seen.add(k); const ids = new Set(); for (const l of g.lines) { if (!line(l) || ids.has(l.id)) return 'schema'; ids.add(l.id); n++; }
  }
  return n > 200 ? 'schema' : null;
}
function cant(m) {
  const out = [];
  for (const g of m.games) for (const l of g.lines) {
    const S = KEYS[g.sport]; let w = null; if (!S) w = 'sport'; else if (!PT[g.sport].includes(l.part) || (l.who === 'player' && l.part !== 'game') || (l.part !== 'game' && !['score', 'win', 'spread'].includes(l.stat))) w = 'part';
    else if (l.stat !== 'win' && l.stat !== 'spread' && !l.stat.split('+').every(k => S[l.who === 'player' ? 0 : 1].split(' ').includes(k))) w = 'stat';
    if (!w && l.line !== null && Math.abs(l.line * 2 - Math.round(l.line * 2)) > 1e-9) w = 'line'; if (w) out.push({ game: `${g.sport}:${g.gameId}`, id: l.id, why: w });
  }
  return out;
}
/** One Edge: every request it got (`got`: { url, headers, opts, body, raw }), what it holds by browser, and how it answers (`mode`: 'ok', or { status, body, raw, down, silent, finalUrl }). */
function edge() {
  const E = { got: [], sets: {}, mode: 'ok', phone: 'on' };
  E.answer = m => { const w = shape(m); if (w) return [400, w === 'version' ? { error: w, v: [1] } : { error: w }]; const had = E.sets[m.from], stale = !!had && m.rev < had.rev; if (!stale) E.sets[m.from] = m; const H = E.sets[m.from]; return [200, { ok: true, v: 1, rev: H.rev, stale, lines: H.games.reduce((a, g) => a + g.lines.length, 0), phone: E.phone, cant: cant(H) }]; };
  E.gm = o => {
    if (!/^https:\/\/[^/]+\/api\/realora\//.test(String(o.url))) return undefined; const raw = o.data, body = JSON.parse(raw); if (!String(o.url).endsWith(PATH)) return {}; // (a reading's summary: another matter)
    E.got.push({ url: o.url, method: o.method, headers: o.headers, opts: { anonymous: o.anonymous, redirect: o.redirect, timeout: o.timeout }, body, raw });
    const M = E.mode; Promise.resolve().then(() => {
      if (M === 'ok') { const [s, a] = E.answer(body); return o.onload({ status: s, responseText: JSON.stringify(a) }); }
      if (M.silent) return undefined; if (M.down) return o.onerror({ status: 0 }); if (M.took) E.answer(body);
      return o.onload({ status: M.status, responseText: M.raw != null ? M.raw : JSON.stringify(M.body || {}), ...(M.finalUrl ? { finalUrl: M.finalUrl } : {}) });
    });
    return {};
  };
  Object.defineProperty(E, 'last', { get: () => E.got[E.got.length - 1] || { body: {}, raw: '', headers: {}, opts: {}, none: 1 } }); // (a build that sends nothing: its checks fail, the file goes on)
  return E;
}

// ---- the clock the test holds: every tab's timers on it
const realNow = Date.now; let now = realNow(), tabs = []; Date.now = () => now;
const settle = async () => { for (let i = 0; i < 6; i++) await new Promise(r => setImmediate(r)); };
/** The clock moved on, `ms`: timers and the panel's own 15-second look (its interval of 15007 ms) run in order. */
async function go(ms) {
  const end = now + ms;
  for (;;) { let n = null; for (const t of tabs) if (t.on) for (const x of t.q) if (x.at <= end && (!n || x.at < n.x.at)) n = { t, x }; if (!n) break; now = Math.max(now, n.x.at); if (n.x.every) n.x.at += n.x.every; else n.t.q = n.t.q.filter(y => y !== n.x); try { n.x.fn(); } catch (e) { console.log('a timer threw', e.message); } await settle(); }
  now = end; await settle();
}
const setNow = t => { now = t; };
/** One tab of the panel: `store` is the browser's storage (two tabs share it), E its Edge. Only the timers this feature sets run (a delay under 5 s from its own code, and its look). */
function tab(store, E, opt = {}) {
  const src0 = opt.src || fs.readFileSync(opt.file || FILE, 'utf8'), src = src0.replace(/const VER = [^\n]*?\|\| '';/, `const VER = '${opt.ver || '1.76.0'}';`), has = n => new RegExp(`(?:const|let|function) ${n.replace('~', '')}\\b|[,;] ${n.replace('~', '')} = `).test(src0);
  const T = { on: true, q: [], note: [] };
  const mine = () => /edgeLines|elSoon|elAnswer/.test(new Error().stack || '');
  const st = (fn, ms) => { if (ms === 4000 ? /edgeLinesTick\(true\)/.test(String(fn)) : mine()) { const x = { at: now + ms, fn }; T.q.push(x); return x; } return 0; };
  const names = ['cur', 'view', 'settings', 'mbSave', 'mbLoad', 'mbToggle', 'mbHtml', 'mbFile', 'mbTick', 'mbLite', 'mbRowLite', 'betOf', 'alertSend', 'edgeChange', 'edgeSettingsHtml', 'diagReport', 'onChange', 'onClick', 'diag', 'mxStarSet', 'mxAlerts', 'storeFam', 'dropTake', 'dropTakeHtml', 'dropWait', 'edgeLineOf', 'edgeLinesTick', 'edgeLinesTxt', 'edgeLinesSay', 'edgeLinesBye', 'edgeTells', 'elSha', 'elGame', 'elState', ...(opt.names || [])].filter(has);
  const S = load(names, store, { src, gm: E.gm, setTimeout: st, setInterval: (fn, ms) => { if (ms === 15007) T.q.push({ at: now + ms, every: ms, fn }); return 0; }, saver: undefined, ...(opt.load || {}) });
  Object.assign(T, { S, close: () => { T.on = false; T.q = []; } }); tabs.push(T); return T;
}
const closeAll = () => { for (const t of tabs) t.close(); tabs = []; };

// ---- marks as the panel keeps them (mbToggle's own shape), from a reading's rows
const reading = (sport, a, h, start, at = 1700000000000, more = {}) => ({ at, sport, kind: 'pre', start: new Date(start).toISOString(), names: { a, h }, label: `${a[0]} @ ${h[0]}`, live: null, pred: { winner: {}, player_projections: more.pp || [], team_picks: more.team || [], player_props: more.props || [] }, ...(more.rec || {}) });
const prop = (player, market, line, pick = 'over', o = {}) => ({ player, market, line: String(line), pick, projection: 20.4, confidence: 74, hit_rate: '7/10', alt_line: '', alt_confidence: 0, reason: 'a secret reason', ...o });
const team = (market, pick, side, counts = 'score', o = {}) => ({ market, pick, team: side, counts, confidence: 71, projection: 221.2, alt_pick: '', alt_confidence: 0, reason: 'a secret reason', ...o });
/** A game's marks (mine:'s value) for rows of one reading. */
const marks = (rec, rows, o = {}) => ({ sp: rec.sport, lab: rec.label, at: now, rs: { [rec.at]: rec }, l: rows.map((t, i) => ({ r: rec.at, ref: `${t.player ? 'P' : 'T'}${i + 1}`, p: t.player ? 1 : 0, a: 0, t, x: `${t.player || ''} ${t.market} ${t.pick}`, c: 74, at: (o.at || 1700000000000) + i, lv: 0, cn: 77, sc: '41-44', gm: '6:12 2nd Quarter', ...(o.e || {}) })) });
module.exports = { FX, KEY, URL0, PATH, HOUR, FILE, edge, shape, cant, tab, go, settle, setNow, now: () => now, closeAll, reading, prop, team, marks };
