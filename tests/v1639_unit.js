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
  const pairs = [['nba:24226', '/zV5TBHVFBQ4'], ['nba:24228', '/XbBTqHMF7Ov'], ['nba:24231', '/n4ATpHQFoL3'], ['nhl:2026020527', '/mrTxixFkkPxBl'], ['nhl:2026020530', '/DpTxiRFEEPvw9'], ['soccer:60986', '/XbBTWFMF5OW'], ['soccer:61675', '/n8gTNFOF9y9'], ['ncaam:401920313', '/LRTJcmFOkj0RE']];
  const got = S.err ? S : tryV(() => pairs.map(([k]) => S.realGamePath(k)));
  check('1: a game\'s page on Real is worked out from its sport and id as Real\'s own links have it (NBA, NHL, soccer, college)', Array.isArray(got) && got.every((p, i) => p === pairs[i][1]), got);
  const S2 = L0(['realGamePath'], { paths: { '/AbCdEfGh123': { sport: 'nba', id: 24226 } } });
  const g2 = S2.err ? S2 : tryV(() => [S2.realGamePath('nba:24226'), S2.realGamePath('xx:5'), S2.realGamePath('nba:')]);
  check('…the address this browser saw for the game comes first; an unknown sport or no id has none', Array.isArray(g2) && g2[0] === '/AbCdEfGh123' && g2[1] === null && g2[2] === null, g2);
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
  check('…the file holds the game, each view kept with Real\'s score then, and the problem report', !!r && !r.err && r.n === 1 && /==== BOS @ BKN \(nba:24226\) · 4 views kept/.test(r.txt) && /props · BOS 55 - 48 BKN · 2nd 5:30/.test(r.txt) && /Jayson Tatum Points Over 24\.5/.test(r.txt) && /REAL PREDICTOR PROBLEM REPORT/.test(r.txt), r && (r.txt || r.err || '').slice(0, 600));
  check('…and never a key', !!r && !r.err && !/SECRET|sk-ant/.test(r.txt), r && r.err);
  const S2 = L0(['wlSee', 'cur', 'view'], { settings: { watchLog: false } });
  const r2 = S2.err ? S2 : tryV(() => { Object.assign(S2.cur, { key: 'nba:1', game: null }); Object.assign(S2.view, { open: true, tab: 'picks' }); return [S2.wlSee('Team picks · something long enough to keep', 1e12), Object.keys(S2.store).filter(k => /^wl:/.test(k))]; });
  check('…off (the default): nothing kept', Array.isArray(r2) && r2[0] === false && !r2[1].length, r2);
}

console.log(`\n${n} checks, ${bad} wrong`);
process.exitCode = bad ? 1 : 0;
