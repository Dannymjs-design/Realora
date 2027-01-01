// 1.24, in a browser — "for the minutes left it's not looking at the actual time and pauses". Real's clock runs at the real second while play
// is on and stops for fouls, free throws, timeouts and reviews; Real's page doesn't poll for it — Real's socket pushes each game update into
// its own live game store. This page does what Real's does: a webpack module whose GameStore Real's (stand-in) socket updates — the clock
// runs for a while, then stops (a timeout), then the score changes. Checked, with the script started in the page and beside it (Chrome's
// isolated world, as Tampermonkey may run it):
//  - the panel's clock and projections run at the real second while Real's clock runs, and stop when it stops;
//  - a score pushed to Real's store shows on the panel at once, without waiting for the next read;
//  - while Real's store is alive the panel makes no extra clock reads (no /light beyond the minute's live check); GET only.
const puppeteer = require('puppeteer');
const fs = require('fs');
const script = fs.readFileSync(require('path').join(__dirname, '..', 'real-predictor.user.js'), 'utf8').replace('saver: true }', 'saver: false, onStats: false }').replace('const GAME_VIEW = false;', 'const GAME_VIEW = true;')
  .replace('}, 36000);', '}, 4000);').replace("attachShadow({ mode: 'closed' })", "attachShadow({ mode: 'open' })").replace('const CLOCK_READ_MS = 9000;', 'const CLOCK_READ_MS = 1500;');
// (the live check every 4 s here, and a clock read every 1.5 s when Real's store isn't alive — so a clock read would show as /light reads
// well beyond the live checks)
const now = Date.now(), T = { 1: { id: 1, key: 'IND', name: 'Pacers' }, 2: { id: 2, key: 'CLE', name: 'Cavaliers' } };
const game0 = { id: 77, sport: 'nba', season: 2026, status: 'inprogress', awayTeamId: 1, homeTeamId: 2, awayTeam: T[1], homeTeam: T[2], dateTime: new Date(now - 50 * 60000).toISOString(), period: 2, periodName: '2nd', timeRemainingMinutes: 9, timeRemainingSeconds: 42, awayTeamScore: 28, homeTeamScore: 33 };
const pl = (teamId, first, last, stats) => ({ teamId, playerId: first + last, player: { firstName: first, lastName: last }, statValues: Object.entries(stats).map(([label, value]) => ({ label, value })) });
const stats = { gameBoxScore: { periods: [{ label: '1st', awayTeamScore: 20, homeTeamScore: 31 }], teamBoxScores: [] }, playerBoxScores: [pl(1, 'Pascal', 'Siakam', { min: 20, pts: 14, reb: 3 }), pl(2, 'Jarrett', 'Allen', { min: 18, pts: 10, reb: 7 })] };
const rec = { at: now - 60000, ver: '1.23.9', start: game0.dateTime, kind: 'live', label: 'IND @ CLE', sport: 'nba', names: { a: ['IND', 'Indiana', 'Pacers'], h: ['CLE', 'Cleveland', 'Cavaliers'] }, bar: 60, frac: 0.719, fracRaw: 0.7194, live: { away: 22, home: 33, period: '2nd', pnum: 2 }, // (made at 10:32 of the 2nd: 34:32 of 48:00 left)
  pred: { summary: 's', winner: { team: 'Cavaliers', win_probability: 72 }, projected_points: { away: 104, home: 118 }, team_picks: [{ market: 'Spread', pick: 'CLE -7.5', confidence: 66, team: 'CLE', counts: 'score', reason: 'r', against: 'a' }, { market: 'Total Points', pick: 'Over 220.5', confidence: 62, team: 'game', counts: 'score', reason: 'r', against: 'a' }],
    player_props: [{ player: 'Pascal Siakam', market: 'Points', line: '22.5', pick: 'over', projection: 24, confidence: 64, range_low: 16, range_high: 32, reason: 'r', at0: 11 }] } };
const store0 = { settings: { apiKey: 'sk-ant-test', model: 'claude-sonnet-5-5', auto: false, dailyBudget: 30, open: true, pinned: true, minConf: 60, liveBoard: false }, 'pred:nba:77:live': rec };
// Real's page: webpack (a GameStore module), the browser's fetch kept from its start, its feed read once; its "socket" pushes game updates
const page = `<!doctype html><html><head><title>Pacers vs Cavaliers Live Score | Real Sports App</title></head><body style="background:#000;color:#ddd"><h1>Game</h1><script>
self.webpackChunkreal = self.webpackChunkreal || [];
var nodeFetch = (function () { var r = self; var t = r.fetch; return t; })();
// (1.66 (c) review: a class, as Real's module ('class GameStore') — its methods on the prototype, which the panel's wrap hears; an own
//  method is left to the 300 ms look)
var map = {}; function GameStoreC() { this.map = map; } GameStoreC.prototype.AddGames = function (o) { o.games.forEach(function (g) { var k = g.sport + '_' + g.id; map[k] = Object.assign(map[k] || {}, g); }); }; GameStoreC.prototype.GetGame = function (o) { return map[o.sport + '_' + o.gameId] || null; }; var GameStore = new GameStoreC();
var req = function (id) { return String(id) === '46367' ? { Z: GameStore } : {}; }; req.m = { 101: function () {}, 46367: function () { /* class GameStore { AddGames GetGame } */ } };
self.webpackChunkreal.push = function (d) { if (d && typeof d[2] === 'function') d[2](req); return Array.prototype.push.call(this, d); };
GameStore.AddGames({ games: [${JSON.stringify(game0)}] });
nodeFetch('https://web.realapp.com/games/77/sport/nba/feed', { headers: { 'real-request-token': 't' + Date.now() } }).then(function (v) { return v.json(); });
setInterval(function () { nodeFetch('https://web.realapp.com/livefeed/all/feed', { headers: { 'real-request-token': 't' + Date.now() } }).then(function (v) { return v.json(); }); }, 20000);
// the socket: while "running", Real's clock comes down a second a second (an update every second); "stopped" pushes nothing new
window.__sock = { running: false, left: 9 * 60 + 42, sparse: 0, tick: 0 };
setInterval(function () { var s = window.__sock; if (!s.running) return; s.tick++;
  if (s.sparse) { s.left = Math.max(0, s.left - 1); if (s.tick % s.sparse) return; GameStore.AddGames({ games: [{ id: 77, sport: 'nba', timeRemainingMinutes: Math.floor(s.left / 60), timeRemainingSeconds: s.left % 60 }] }); window.__tell && window.__tell({ timeRemainingMinutes: Math.floor(s.left / 60), timeRemainingSeconds: s.left % 60 }); return; } /* (sparse: Real's clock runs, but it is sent only every few seconds — Real "skips") */
  s.left = Math.max(0, s.left - 1); GameStore.AddGames({ games: [{ id: 77, sport: 'nba', timeRemainingMinutes: Math.floor(s.left / 60), timeRemainingSeconds: s.left % 60 }] }); window.__tell && window.__tell({ timeRemainingMinutes: Math.floor(s.left / 60), timeRemainingSeconds: s.left % 60 }); }, 1000);
window.__score = function (a, h) { GameStore.AddGames({ games: [{ id: 77, sport: 'nba', awayTeamScore: a, homeTeamScore: h }] }); window.__tell && window.__tell({ awayTeamScore: a, homeTeamScore: h }); };
</script></body></html>`;
let checks = 0, wrong = 0;
const check = (what, ok, got) => { checks++; if (!ok) wrong++; console.log(`${ok ? 'ok   ' : 'WRONG'} ${what}${got !== undefined ? ` → ${typeof got === 'string' ? got : JSON.stringify(got)}` : ''}`); };
const sleep = ms => new Promise(r => setTimeout(r, ms));
(async () => {
  const b = await puppeteer.launch({ args: ['--no-sandbox'] });
  const errs = [], methods = new Set();
  const stand = `window.__store = JSON.parse(sessionStorage.getItem('gm') || ${JSON.stringify(JSON.stringify(store0))});
    window.GM_getValue=k=>window.__store[k]===undefined?undefined:JSON.parse(JSON.stringify(window.__store[k])); window.GM_setValue=(k,v)=>{window.__store[k]=JSON.parse(JSON.stringify(v)); sessionStorage.setItem('gm', JSON.stringify(window.__store));}; window.GM_deleteValue=k=>{delete window.__store[k]};
    window.unsafeWindow=window; window.GM_listValues=()=>Object.keys(window.__store); window.GM_setClipboard=()=>{}; window.GM_info={script:{version:'1.24.0'}};
    window.GM_xmlhttpRequest=o=>{setTimeout(()=>o.onload({status:500,responseText:'{}'}),10)};`;
  for (const where of ['in the page', 'beside the page']) {
    const pg = await b.newPage(); await pg.setViewport({ width: 1400, height: 1100 });
    pg.on('pageerror', e => errs.push(String(e)));
    const lights = [], game = { ...game0 }; // (Real's server has what Real's socket pushed: the same game)
    await pg.exposeFunction('__tell', o => { Object.assign(game, o); });
    await pg.setRequestInterception(true);
    pg.on('request', r => { const u = r.url();
      if (u.startsWith('https://www.realapp.com/')) return r.respond({ contentType: 'text/html', body: page });
      if (u.startsWith('https://web.realapp.com/')) { const cors = { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*' };
        if (r.method() === 'OPTIONS') return r.respond({ status: 204, headers: cors, body: '' }); methods.add(r.method());
        const path = u.split('?')[0]; let body = {};
        if (/\/games\/77\/sport\/nba\/light$/.test(path)) { lights.push(Date.now()); body = { game }; }
        else if (/\/games\/77\/sport\/nba\/feed$/.test(path)) body = { game };
        else if (/\/games\/77\/sport\/nba\/stats$/.test(path)) body = stats;
        return r.respond({ contentType: 'application/json', headers: cors, body: JSON.stringify(body) }); }
      return r.continue(); });
    await pg.evaluateOnNewDocument(require('./_n1790').nLeftSrc); // (1.79.0 (R): the readout's clock is whole minutes from 5:00 up — read back to the second by nLeft, tests/_n1790.js)
    if (where === 'in the page') await pg.evaluateOnNewDocument(stand + '\n' + script);
    else { const cdp = await pg.target().createCDPSession(); await cdp.send('Page.enable'); await cdp.send('Page.addScriptToEvaluateOnNewDocument', { source: stand + '\n' + script, worldName: 'tampermonkey' }); }
    await pg.goto('https://www.realapp.com/IndCleGame' + (where === 'in the page' ? '1' : '2'));
    await sleep(6000);
    // (1.63.5: a tile's clock ticks too and carries no projection — the line looked at is a card's, one not held to the box (data-hd), with the most still to come)
    const grab = () => pg.evaluate(() => { const r = document.getElementById('real-predictor')?.shadowRoot; if (!r) return null; const el = [...r.querySelectorAll('.lt[data-t="1"]')].filter(x => x.querySelector('.lp') && x.querySelector('.lc') /* (1.79.0 (R): a player's line by his own minutes has no clock) */ && !x.dataset.hd).sort((x, y) => Math.abs(+y.dataset.m) - Math.abs(+x.dataset.m))[0], hc = r.querySelector('.gclk'), sc = r.querySelector('.live .sc');
      return { at: Date.now(), clock: el ? window.__nLeft(el).lc : null, proj: el ? el.querySelector('.lp').dataset.x || el.querySelector('.lp').textContent : null, /* (1.84.45, his decision 8: whole points are said, the tenth is in data-x) */ dot: el ? el.closest('.trk, .rk2')?.querySelector('.lgd')?.style.getPropertyValue('--x') || null : null, head: hc ? hc.textContent : null, score: sc ? sc.textContent.trim() : null }; });
    const first = await grab();
    check(`${where}: the live lines are up with their clocks (Real's clock not seen running yet: still)`, !!first && !!first.clock && !!first.head, first);
    // Real's clock runs (pushed every second)
    const l0 = lights.length, t0 = Date.now();
    await pg.evaluate(() => { window.__sock.running = true; }); await sleep(4500);
    const r1 = await grab(); await sleep(2000); const r2 = await grab();
    const secs = s => { const m = /^(\d+):(\d+)(?:\.(\d))?$/.exec(s || ''); return m ? +m[1] * 60 + +m[2] + (m[3] ? +m[3] / 10 : 0) : NaN; };
    const ran = secs(r1.clock) - secs(r2.clock), ranHead = secs(r1.head) - secs(r2.head);
    // (1.70.0: the clocks show whole seconds since 1.69.0 (h1), so two looks `el` seconds apart — the page's own time between them, a slow
    // machine's grab included — read el ± 1 s apart; 2.8 s at most was a tenths-of-a-second clock's bound, and a 2.3 s gap read 3 s)
    const el = (r2.at - r1.at) / 1000, near = x => x >= 1 && Math.abs(x - el) < 1.05;
    check(`${where}: while Real's clock runs, the panel's runs at the real second (2 s → about 2 s off the line's clock and the LIVE line's), and the projection moves with it`, near(ran) && near(ranHead) && (r1.proj !== r2.proj || (!!r1.dot && r1.dot !== r2.dot)), { r1, r2, ran, ranHead, el: +el.toFixed(2) }); // (1.63.5: at one decimal a slow line's number can hold for 2 s — its gauge's dot, drawn from the same projection, moves every frame)
    // a timeout: Real's clock stops
    await pg.evaluate(() => { window.__sock.running = false; }); await sleep(5000);
    const s1 = await grab(); await sleep(2500); const s2 = await grab();
    check(`${where}: Real's clock stopped (a timeout): the panel's clock and projection stop too`, s1.clock === s2.clock && s1.proj === s2.proj && s1.dot === s2.dot && s1.head === s2.head, { s1, s2 });
    // a basket pushed to Real's store: on the panel at once
    await pg.evaluate(() => window.__score(31, 33)); await sleep(1500);
    const sc = await grab();
    check(`${where}: a score pushed to Real's store shows on the panel at once (no waiting for the next read)`, /31-33/.test(sc.score || ''), sc.score);
    const extra = lights.slice(l0).length, span = (Date.now() - t0) / 1000;
    check(`${where}: while Real's store is alive, no extra clock reads (only the live checks: one every 4 s here, none every 1.5 s)`, extra <= Math.ceil(span / 4) + 1, { lightsInWindow: extra, seconds: Math.round(span) });
    // 1.24.2 — Real skips: its clock runs, but is sent only every 8 s. The panel's clock keeps moving between the updates, never jumps
    // (no step of more than ~1.6 s between half-second looks) and never goes back
    if (where === 'in the page') {
      await pg.evaluate(() => { window.__sock.sparse = 8; window.__sock.tick = 0; window.__sock.running = true; }); await sleep(18000);
      // (1.69.0 (L2): what each of the panel's own turns leaves on screen — a MutationObserver's look at the LIVE line's clock once a turn is
      // done: a re-draw wrote Real's last number, up to 7 s over the clock shown, until the next frame's tick — a look in between read the
      // clock gone back up; now the clocks are set as the panel is drawn)
      await pg.evaluate(() => { const r = document.getElementById('real-predictor').shadowRoot; window.__hd = []; window.__mo = new MutationObserver(() => { const h = r.querySelector('.gclk'), l = [...r.querySelectorAll('.lt[data-t="1"]')].find(x => x.querySelector('.lp') && !x.dataset.hd); if (h) window.__hd.push(h.textContent); if (l) (window.__lc ||= []).push(window.__nLeft(l).lc); }); window.__mo.observe(r, { subtree: true, childList: true, characterData: true }); });
      const seen = [], tms = [], t00 = Date.now(); for (let k = 0; k < 40; k++) { const r = await grab(); seen.push(secs(r.head)); tms.push(Date.now() - t00); await sleep(500); }
      const hd = (await pg.evaluate(() => { window.__mo.disconnect(); return window.__hd; })).map(secs).filter(Number.isFinite).filter((x, k, a) => !k || x !== a[k - 1]);
      const lcs = (await pg.evaluate(() => window.__lc || [])).map(secs).filter(Number.isFinite).filter((x, k, a) => !k || x !== a[k - 1]);
      const ups = hd.slice(1).map((x, k) => x - hd[k]).filter(x => x > 0), upsL = lcs.slice(1).map((x, k) => x - lcs[k]).filter(x => x > 0.05);
      // (1.70.0: the looks are the clock's distinct numbers, one a second of a whole-second clock — the window's own seconds, about 20, less
      // 3: "more than 20" asked for more numbers than the window had seconds on a slow machine's 20 s window)
      const win = seen[0] - seen[seen.length - 1];
      check(`${where}: …and no turn of the panel's own leaves its clock above where it was — the LIVE line's nor a line's (a re-draw writes the clock shown, never Real's last number)`, win > 12 && hd.length >= win - 3 && !ups.length && lcs.length >= win - 3 && !upsL.length, { looks: hd.length, ups, lineLooks: lcs.length, upsL: upsL.map(x => +x.toFixed(1)), win });
      await pg.evaluate(() => { window.__sock.running = false; window.__sock.sparse = 0; });
      const steps = seen.slice(1).map((x, k) => seen[k] - x), moved = seen[0] - seen[seen.length - 1];
      check(`${where}: Real sending its clock only every 8 s: the panel's clock keeps running between the updates (about 20 s in 20 s), never jumps (no step over 1.6 s) and never goes back`, moved > 12 && moved < 26 && steps.every(x => x >= -0.05 && x <= 1.6), { moved, maxStep: Math.max(...steps), minStep: Math.min(...steps), secs: (tms[tms.length - 1] / 1000).toFixed(1), seen: seen.join(' ') });
    }
    await pg.close();
  }
  console.log('Real methods', JSON.stringify([...methods]));
  console.log(`${checks} checks, ${wrong} wrong`);
  console.log('errors', JSON.stringify(errs));
  await b.close();
})();
