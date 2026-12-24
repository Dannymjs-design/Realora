// 1.63.9 — the user's requests of Dec 13: the games list's team keys open the game on Real without reloading the page; a new reading taken
// over a little at a time (the freeze when a reading lands); the panel readable by Claude in Chrome when you ask for it. Each with a check
// that fails on the build before. Plain Node: node tests/v1639_unit.js (V1639_FILE=<an older script> to run the checks against it).
'use strict';
const path = require('path');
const { load } = require('./_script');
const FILE = process.env.V1639_FILE || path.join(__dirname, '..', 'real-predictor.user.js');
let n = 0, bad = 0;
const check = (what, ok, got) => { n++; if (!ok) bad++; console.log(`${ok ? 'ok   ' : 'WRONG'} ${what}${ok || got === undefined ? '' : ` → ${typeof got === 'string' ? got : JSON.stringify(got)}`}`); };
const L0 = (names, store = {}, opts = {}) => { try { return load(names, store, { file: FILE, ...opts }); } catch (e) { return { err: String(e).slice(0, 200) }; } };
const tryV = f => { try { return f(); } catch (e) { return { err: String(e).slice(0, 200) }; } };

// 1 — a game's page on Real: Real's own routing code (Hashids "routing", 11 long, of [4, the sport's number, 0, the game's id]). The pairs are
// game links as Real's own pages draw them (www.realapp.com/{code}), read from Real's NBA, NHL and soccer pages signed out, Dec 13 2026.
{
  const S = L0(['realGamePath']);
  const pairs = [['nba:24226', '/zV5TBHVFBQ4'], ['nba:24228', '/XbBTqHMF7Ov'], ['nba:24231', '/n4ATpHQFoL3'], ['nhl:2026020527', '/mrTxixFkkPxBl'], ['nhl:2026020530', '/DpTxiRFEEPvw9'], ['soccer:60986', '/XbBTWFMF5OW'], ['soccer:61675', '/n8gTNFOF9y9'], ['ncaam:401920313', '/LRTJcmFOkj0RE'], ['nfl:19649', '/ZpOT7tvFWP6'], ['mlb:849799', '/qYTpTWF8GW6'], ['ufc:13285', '/XWyTrUDFxlo'], ['ncaaf:48310', '/XLRTbImFqdG'], ['wnba:133815', '/2DTRfpFrkVD'], ['ncaabb:401874453', '/NJTPtgFoDg65V'], ['tennis:135114', '/ebTEcdFMl55'], ['ncaaw:401916170', '/aVTdTRFgwJlpb']];
  const got = S.err ? S : tryV(() => pairs.map(([k]) => S.realGamePath(k)));
  check('1: a game\'s page on Real is worked out from its sport and id as Real\'s own links have it (NBA, NHL, soccer, college)', Array.isArray(got) && got.every((p, i) => p === pairs[i][1]), got);
  const S2 = L0(['realGamePath'], { paths: { '/AbCdEfGh123': { sport: 'nba', id: 24226 } } });
  const g2 = S2.err ? S2 : tryV(() => [S2.realGamePath('nba:24226'), S2.realGamePath('xx:5'), S2.realGamePath('golf:401'), S2.realGamePath('nba:')]);
  check('…the address this browser saw for the game comes first; an unknown sport, golf (not checked on Real\'s links) or no id has none', Array.isArray(g2) && g2[0] === '/AbCdEfGh123' && g2[1] === null && g2[2] === null && g2[3] === null, g2);
}

// 2 — Real's page moved there with no reload: a popstate naming the path (Real's router follows it); the ordinary way only if it did not move
{
  const ev = [], assigned = [], timers = [];
  global.PopStateEvent = function (type, init) { this.type = type; this.state = init && init.state; };
  const loc = { pathname: '/nba', origin: 'https://www.realapp.com', assign: u => assigned.push(u) };
  const S = L0(['realGo'], {}, { location: loc, win: { dispatchEvent: e => { ev.push(e); } }, setTimeout: (f, ms) => { timers.push([f, ms]); return 1; } });
  const r = S.err ? S : tryV(() => { timers.length = 0; const ok = S.realGo('/zV5TBHVFBQ4'); return { ok, ev: ev.map(e => [e.type, e.state && e.state.path]), assigned: assigned.slice(), t: timers.length }; });
  check('2: tapping a game\'s team keys moves Real\'s page by its own router (a popstate naming the path) — no reload', !!r && !r.err && r.ok === true && r.ev.length === 1 && r.ev[0][0] === 'popstate' && r.ev[0][1] === '/zV5TBHVFBQ4' && !r.assigned.length && r.t === 1 && timers[0][1] === 2500, r);
  const r2 = S.err ? S : tryV(() => { timers[0][0](); return assigned.slice(); });
  check('…and if Real\'s page has not moved by then, the address opens the ordinary way', Array.isArray(r2) && r2.length === 1 && /\/zV5TBHVFBQ4$/.test(r2[0]), r2);
  const r3 = S.err ? S : tryV(() => [S.realGo('javascript:alert(1)'), S.realGo('/a/b'), S.realGo('https://evil.example/x')]);
  check('…only a game page\'s short address is ever followed', Array.isArray(r3) && r3.every(x => x === false), r3);
  delete global.PopStateEvent;
}

// 3 — the games list's row: the team keys are the link (not on the page's own game)
{
  const S = L0(['glRowHtml', 'cur'], {});
  const r = S.err ? S : tryV(() => S.glRowHtml({ k: 'nba:24226', e: null, sec: 'next', gm: null, st: Date.now() + 3600e3, due: false, lab: 'BOS @ BKN' }));
  check('3: a games-list row\'s team keys ("BOS @ BKN") are a link to the game on Real', typeof r === 'string' && /class="gn greal" data-act="glReal" data-k="nba:24226"[^>]*>BOS @ BKN</.test(r), r);
}

// 4 — the watch log: what the panel shows, kept while ⚙ "Watch log" is on — never ⚙, a tab again only when it changed and 2 minutes passed
{
  const store = { settings: { watchLog: true, apiKey: 'sk-ant-SECRET-test-key', open: true } };
  const S = L0(['wlSee', 'wlText', 'cur', 'view', 'settings', 'WL_EVERY'], store);
  const r = S.err ? S : tryV(() => {
    Object.assign(S.cur, { key: 'nba:24226', game: { status: 'inprogress', awayTeamScore: 55, homeTeamScore: 48, period: 2, periodName: '2nd', timeRemainingMinutes: 5, timeRemainingSeconds: 30, awayTeam: { key: 'BOS' }, homeTeam: { key: 'BKN' } } });
    Object.assign(S.view, { open: true, tab: 'picks', settings: false });
    const t0 = 1e12, kept = [];
    kept.push(S.wlSee('Team picks · Total Points Under 230.5 · 78% · on track', t0));
    kept.push(S.wlSee('Team picks · Total Points Under 230.5 · 78% · on track', t0 + 5000));           // the same text: not again
    kept.push(S.wlSee('Team picks · Total Points Under 230.5 · 81% · on track', t0 + 30000));          // changed, but under 2 minutes
    S.view.tab = 'props'; kept.push(S.wlSee('Props · Jayson Tatum Points Over 24.5 · 70%', t0 + 40000)); // a tab turned to: at once
    S.view.tab = 'picks'; kept.push(S.wlSee('Team picks · Total Points Under 230.5 · 83% · on track', t0 + 50000)); // turned back: at once
    S.view.settings = true; kept.push(S.wlSee('Settings · API key sk-ant-SECRET-test-key · model', t0 + 400000)); // ⚙: never
    S.view.settings = false; kept.push(S.wlSee('Team picks · Total Points Under 230.5 · 90% · on track', t0 + 50000 + S.WL_EVERY)); // 2 minutes on: kept
    const T = S.wlText();
    return { kept, n: T.n, txt: T.txt };
  });
  check('4: the watch log keeps a tab\'s text when it changed and 2 minutes passed, and at once when you turn to a tab — never the same text twice, never ⚙', !!r && !r.err && JSON.stringify(r.kept) === JSON.stringify([true, false, false, true, true, false, true]), r && r.kept);
  check('…the file holds the game, each view kept with Real\'s score then, and the problem report', !!r && !r.err && r.n === 1 && /==== BOS @ BKN \(nba:24226\) · 4 views kept/.test(r.txt) && /props · BOS 55 - 48 BKN · 2nd 5:30/.test(r.txt) && /Jayson Tatum Points Over 24\.5/.test(r.txt) && /REALORA PROBLEM REPORT/.test(r.txt), r && (r.txt || r.err || '').slice(0, 600)); // (1.81.0: the owner: "change panel name to Realora")
  check('…and never a key', !!r && !r.err && !/SECRET|sk-ant/.test(r.txt), r && r.err);
  const S2 = L0(['wlSee', 'cur', 'view'], { settings: { watchLog: false } });
  const r2 = S2.err ? S2 : tryV(() => { Object.assign(S2.cur, { key: 'nba:1', game: null }); Object.assign(S2.view, { open: true, tab: 'picks' }); return [S2.wlSee('Team picks · something long enough to keep', 1e12), Object.keys(S2.store).filter(k => /^wl:/.test(k))]; });
  check('…off (the default): nothing kept', Array.isArray(r2) && r2[0] === false && !r2[1].length, r2);
}

// 5 — the review's findings (each failing on the build before them)
// a tiny element tree: enough for cloneNode / querySelectorAll('.a, .b') / remove / textContent
const El = (cls, kids = [], text = '') => { const e = { cls: cls ? cls.split(' ') : [], kids: kids.slice(), text, parent: null };
  e.kids.forEach(k => { k.parent = e; });
  e.cloneNode = () => El(e.cls.join(' '), e.kids.map(k => k.cloneNode()), e.text);
  e.querySelectorAll = sel => { const want = sel.split(',').map(x => x.trim().replace(/^\./, '')), out = []; const walk = n => { for (const k of n.kids) { if (k.cls.some(c => want.includes(c))) out.push(k); walk(k); } }; walk(e); return out; };
  e.remove = () => { if (e.parent) e.parent.kids = e.parent.kids.filter(k => k !== e); };
  Object.defineProperty(e, 'textContent', { get: () => e.text + e.kids.map(k => k.textContent).join(' ') });
  return e; };
{
  // wlBodyTxt reads ui.body: hand it one through the loader's own ui (set after load)
  const S2 = L0(['wlBodyTxt', 'settings', 'setUi'], { settings: { watchLog: true, kalshiClock: true } }, { src: require('fs').readFileSync(FILE, 'utf8').replace('  function wlBodyTxt() {', '  function setUi(x) { ui = x; }\n  function wlBodyTxt() {') });
  const r2 = S2.err ? S2 : tryV(() => {
    const body = El('body', [El('row', [], 'Total Points Under 230.5 78%'), El('lt', [El('lc', [], '5:30.2')], ' left · on track for 221'), El('why small nolog', [], "Real's line now: Under 228.5 (read 1 min ago) — the drop is here"),
      El('mbc on', [], '★'), El('mbbox nolog', [], 'Your bets on this game ★ BOS -6.5'), El('cq', [], '"lol over is free"'), El('why', [], 'Q2 · 4:12 left in the half')]);
    S2.setUi({ body }); const withK = S2.wlBodyTxt(); S2.settings.kalshiClock = false; const noK = S2.wlBodyTxt(); return { withK, noK };
  });
  check("5a: the watch log never keeps Real's line in play, your ★ marks and bets, or chat quotes — and with Kalshi's clock on, no clock at all", !!r2 && !r2.err && /Total Points Under 230\.5 78%/.test(r2.withK) && !/Real's line|228\.5|drop is here|★|Your bets|BOS -6\.5|lol over/.test(r2.withK) && !/5:30|4:12/.test(r2.withK) && /5:30\.2/.test(r2.noK) && !/228\.5|★/.test(r2.noK), r2);
}
{
  const S = L0(['wlSee', 'cur', 'view'], { settings: { watchLog: true } });
  const r = S.err ? S : tryV(() => {
    Object.assign(S.cur, { key: 'nba:5', game: null }); Object.assign(S.view, { open: true, tab: 'picks' });
    let made = 0; const mk = () => { made++; return 'Team picks · a line long enough to keep ' + made; };
    S.wlSee(mk, 1e12); S.wlSee(mk, 1e12 + 1000); S.wlSee(mk, 1e12 + 2000);
    return made;
  });
  check('5b: the watch log makes its text only when a view is due — a render inside the 2 minutes reads nothing', r === 1, r);
}
{
  const old = 1e12, store = { settings: { watchLog: false }, 'wl:i': { 'nba:7': { n: 25, at: Date.now() - 5 * 864e5, lab: 'A @ B' }, 'nba:8': { n: 1, at: Date.now() - 3600e3, lab: 'C @ D' } }, 'wl:nba:7:0': [{ at: old, t: 'x' }], 'wl:nba:7:1': [{ at: old, t: 'y' }], 'wl:nba:8:0': [{ at: Date.now(), t: 'z' }] };
  const S = L0(['wlSweep', 'storeFam'], store);
  const r = S.err ? S : tryV(() => { S.wlSweep(); return { keys: Object.keys(store).filter(k => /^wl:/.test(k)).sort(), fam: S.storeFam('wl:nba:8:0') }; });
  check('5c: games kept past 3 days are let go with the setting off too; the storage line names the watch log', !!r && !r.err && JSON.stringify(r.keys) === JSON.stringify(['wl:i', 'wl:nba:8:0']) && r.fam === 'watch log', r);
}
{
  const assigned = [], timers = [];
  global.PopStateEvent = function (type, init) { this.type = type; this.state = init && init.state; };
  const loc = { pathname: '/nba', origin: 'https://www.realapp.com', assign: u => assigned.push(u) };
  const S = L0(['realGo'], {}, { location: loc, win: { dispatchEvent() {} }, setTimeout: (f, ms) => { timers.push([f, ms]); return timers.length; } });
  const r = S.err ? S : tryV(() => { timers.length = 0; S.realGo('/zV5TBHVFBQ4'); loc.pathname = '/XbBTqHMF7Ov'; timers.forEach(([f, ms]) => ms === 2500 && f()); return assigned.slice(); });
  check('5d: a tap\'s fallback never reloads the page back to that game once Real\'s page has moved on (another tap, Real\'s own navigation)', Array.isArray(r) && r.length === 0, r);
  delete global.PopStateEvent;
}

// 6 — the second review's findings (each failing on the build before them)
{
  const src = require('fs').readFileSync(FILE, 'utf8');
  const marks = {
    'the ★ line you hold ("★ Yours: Under 228.5 (Real\'s line)")': /class="why small wheld nolog">★ <b>Yours:/.test(src),
    'the strip\'s "→ yours: …"': /x\.mine \? ` <span class="nolog">→ <b>\$\{esc\(x\.to\)\}<\/b><\/span>`/.test(src) && /to: `yours: \$\{held\.e\.x\}`, mine: true/.test(src),
    'the "against your bet" badge': /<span class="badge2 mbo nolog"/.test(src),
    'a watched line\'s chat quote': /· <span class="cq">“\$\{esc\(l\.q\)\}”<\/span>/.test(src),
    'the "Odd text" problem-log entry strips them too (and Kalshi\'s clock)': /querySelectorAll\(WL_OUT\)\) \{ const s0 = q\.textContent/.test(src) && /if \(settings\.kalshiClock === true\) txt = txt\.replace\(WL_CLK/.test(src),
  };
  const miss = Object.entries(marks).filter(([, ok]) => !ok).map(([k]) => k);
  check('6a: the ★ line you hold, the strip\'s "yours", the "against your bet" badge and a watched line\'s chat quote are kept out of the watch log — and out of the "Odd text" problem-log entry', !miss.length, miss);
}
{
  const assigned = [], timers = [], cleared = [];
  global.PopStateEvent = function (type, init) { this.type = type; this.state = init && init.state; };
  const loc = { pathname: '/AAAAAAAAAA1', origin: 'https://www.realapp.com', assign: u => assigned.push(u) };
  const S = L0(['realGo'], {}, { location: loc, win: { dispatchEvent() {} }, setTimeout: (f, ms) => { timers.push([f, ms, timers.length + 1]); return timers.length; } });
  const ct = global.clearTimeout; global.clearTimeout = id => { cleared.push(id); };
  const r = S.err ? S : tryV(() => { timers.length = 0; S.realGo('/zV5TBHVFBQ4'); S.realGo('/AAAAAAAAAA1'); const live = timers.filter(t => t[1] === 2500 && !cleared.includes(t[2])); live.forEach(([f]) => f()); return assigned.slice(); });
  global.clearTimeout = ct;
  check('6b: a tap on the game already on Real\'s page clears an earlier tap\'s fallback — the page is never taken to the earlier game', Array.isArray(r) && r.length === 0, r);
  delete global.PopStateEvent;
}
{
  const S = L0(['wlSee', 'cur', 'view', 'WL_EVERY'], { settings: { watchLog: true } });
  const r = S.err ? S : tryV(() => {
    Object.assign(S.cur, { key: 'nba:6', game: null }); Object.assign(S.view, { open: true, tab: 'projections' });
    let made = 0; const mk = () => { made++; return 'Projections · the same long table of numbers'; };
    S.wlSee(mk, 1e12); S.wlSee(mk, 1e12 + S.WL_EVERY + 1); S.wlSee(mk, 1e12 + S.WL_EVERY + 2000); S.wlSee(mk, 1e12 + S.WL_EVERY + 4000);
    return made;
  });
  check('6c: a view that stopped changing is not read again on every render — once more after 2 minutes, then not for another 2', r === 2, r);
}

{
  // review 3: an alert's id is kept in storage ('alerted', a day) — Real's line in play must never be part of it
  const src = require('fs').readFileSync(FILE, 'utf8');
  const ids = [...src.matchAll(/alertSend\(\s*(`[^`]*`)/g)].map(m => m[1]);
  const bad = ids.filter(x => /\bbk\b|book|\.L\}/.test(x));
  check('7a: no alert id holds Real\'s line in play (the drop alert is keyed by its question)', ids.length >= 5 && !bad.length, { n: ids.length, bad });
}

{
  // 1.63.10 — the live number beside the time left on the Total and Spread tiles (the user: "can the live projection be inputed next to the time left?")
  const S = L0(['ladLeft'], {});
  const r = S.err ? S : tryV(() => ({
    m: S.ladLeft({ secs: 600, tot: 2880, ticks: 1 }, { have: 6, more: 2.4, kind: 'margin', who: 'BOS' }),
    c: S.ladLeft({ secs: 600, tot: 2880, ticks: 1 }, { have: 104, more: 31.66, kind: 'count' }),
    b: S.ladLeft({ secs: null, leftTxt: 'top 7th' }, { have: 7, more: 1.96, kind: 'count' }),
    z: S.ladLeft({ secs: 600, tot: 2880, ticks: 1 }),
  }));
  check('8a: the Spread head says where the margin is on track for, in the ticking span (its numbers on it for the ticker)', !r.err && /data-h="6" data-m="2.4" data-k="margin" data-w="BOS"/.test(r.m) && /<\/span> left(?: in the game)?(?: · |<span class="lon"><span class="lsep"> · <\/span>)on track for <b class="lp">BOS by 8\.4<\/b>(?:<\/span>)?<\/span>$/.test(r.m) /* (1.70.10 (b): " · on track for X" in its own span, .lon — the tile head's big number on a line of its own; the words as they were) */ /* (1.69.0 (k): in words — "BOS by 8.4", was "BOS +8.4"; the user's "Yes go with the recommendation") */, r); // (1.70.7 F10: the tiles say "left in the game", not the head clock's)
  check('8b: the Total head: "… left(?: in the game)? · on track for 135.7", ticking', !r.err && /data-h="104" data-m="31.66" data-k="count"/.test(r.c) && /left(?: in the game)?(?: · |<span class="lon"><span class="lsep"> · <\/span>)on track for <b class="lp">135\.7<\/b>/.test(r.c) /* (1.70.10 (b): .lon) */, r.c); // (1.70.7 F10: the tiles say "left in the game", not the head clock's)
  check('8c: no clock (baseball): "· top 7th · on track for 9.0"', !r.err && (r.b === ' · top 7th · on track for <b>9.0</b>' || r.b === ' · top 7th<span class="lon"><span class="lsep"> · </span>on track for <b>9.0</b></span>') /* (1.70.10 (b): .lon — the same words, on a tile's head a line of its own) */, r.b);
  check('8d: without a number the clock alone, as before ("· 10:00 left")', !r.err && /^ · <span class="lt"[^>]*data-h="0" data-m="0"[^>]*><span class="lc[^"]*">10:00<\/span><\/span> left(?: in the game)?$/.test(r.z), r.z); // (1.70.7 F10: "left in the game")
}

console.log(`\n${n} checks, ${bad} wrong`);
process.exitCode = bad ? 1 : 0;
