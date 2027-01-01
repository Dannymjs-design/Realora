// 1.29, in a browser — "a better server or site it can pull from for even more accurate time left that accounts for the stops". An NHL game:
// the true clock runs on the page (window.__T); Real's (stand-in) socket pushes it into Real's own live game store every second, but 6 s
// late (Real's scoreboard behind); the NHL's own feed (the stand-in GM_xmlhttpRequest — Tampermonkey's request) answers the day's list and
// the game's page with the true clock and its running flag, 2 s old (its Age header); ESPN's list doesn't have the game. Checked:
//  - the panel finds the game on the NHL's list, learns that Real's scoreboard runs ~6 s behind the NHL's, and its LIVE clock follows the
//    NHL's (the truth), not Real's — its title says whose clock it is;
//  - the moment the NHL's feed says the clock stopped (while Real's scoreboard, 6 s behind, still runs), the panel's clock holds there,
//    dimmed, its title "clock stopped — …"; when play goes on it runs again;
//  - the outside requests: GET only, anonymous, no headers, to the NHL's and ESPN's hosts only; GET only to Real; no page errors.
const puppeteer = require('puppeteer');
const fs = require('fs');
const script = fs.readFileSync(require('path').join(__dirname, '..', 'real-predictor.user.js'), 'utf8').replace('saver: true }', 'saver: false, onStats: false }').replace('const GAME_VIEW = false;', 'const GAME_VIEW = true;')
  .replace('}, 36000);', '}, 4000);').replace("attachShadow({ mode: 'closed' })", "attachShadow({ mode: 'open' })");
const now = Date.now(), T = { 1: { id: 1, key: 'UTAH', name: 'Mammoth' }, 2: { id: 2, key: 'VGK', name: 'Golden Knights' } };
const start = new Date(now - 50 * 60000).toISOString().replace(/\.\d+Z$/, 'Z');
const game0 = { id: 77, sport: 'nhl', season: 2026, status: 'inprogress', awayTeamId: 1, homeTeamId: 2, awayTeam: T[1], homeTeam: T[2], dateTime: start, period: 2, periodName: '2nd', timeRemainingMinutes: 12, timeRemainingSeconds: 0, awayTeamScore: 1, homeTeamScore: 2 };
const stats = { gameBoxScore: { periods: [{ label: '1st', awayTeamScore: 1, homeTeamScore: 1 }], teamBoxScores: [] }, playerBoxScores: [] };
const rec = { at: now - 60000, ver: '1.28.0', start, kind: 'live', label: 'UTAH @ VGK', sport: 'nhl', names: { a: ['UTAH', 'Utah', 'Mammoth'], h: ['VGK', 'Vegas', 'Golden Knights'] }, bar: 60, frac: 0.55, fracRaw: 0.55, live: { away: 1, home: 1, period: '2nd', pnum: 2 },
  pred: { summary: 's', winner: { team: 'Golden Knights', win_probability: 62 }, projected_points: { away: 2.6, home: 3.4 }, team_picks: [{ market: 'Total Goals', pick: 'Over 5.5', confidence: 61, team: 'game', counts: 'score', reason: 'r', against: 'a' }], player_props: [] } };
const store0 = { settings: { apiKey: 'sk-ant-test', model: 'claude-sonnet-5-5', auto: false, dailyBudget: 30, open: true, pinned: true, minConf: 60, totalsHigh: false }, 'pred:nhl:77:live': rec };
// Real's page: webpack (a GameStore module), its feed read once; the true clock (__T) and Real's socket, 6 s behind it
const page = `<!doctype html><html><head><title>Mammoth vs Golden Knights Live Score | Real Sports App</title></head><body style="background:#000;color:#ddd"><h1>Game</h1><script>
self.webpackChunkreal = self.webpackChunkreal || [];
var nodeFetch = (function () { var r = self; var t = r.fetch; return t; })();
var map = {}; var GameStore = { map: map, AddGames: function (o) { o.games.forEach(function (g) { var k = g.sport + '_' + g.id; map[k] = Object.assign(map[k] || {}, g); }); }, GetGame: function (o) { return map[o.sport + '_' + o.gameId] || null; } };
var req = function (id) { return String(id) === '46367' ? { Z: GameStore } : {}; }; req.m = { 101: function () {}, 46367: function () { /* class GameStore { AddGames GetGame } */ } };
self.webpackChunkreal.push = function (d) { if (d && typeof d[2] === 'function') d[2](req); return Array.prototype.push.call(this, d); };
GameStore.AddGames({ games: [${JSON.stringify(game0)}] });
nodeFetch('https://web.realapp.com/games/77/sport/nhl/feed', { headers: { 'real-request-token': 't' + Date.now() } }).then(function (v) { return v.json(); });
setInterval(function () { nodeFetch('https://web.realapp.com/livefeed/all/feed', { headers: { 'real-request-token': 't' + Date.now() } }).then(function (v) { return v.json(); }); }, 20000);
// the true clock: segments { t0, left0, run }
window.__T = { segs: [{ t0: Date.now() - 6000, left0: 726, run: true }] };
window.__truth = function (ms) { var s = null; window.__T.segs.forEach(function (x) { if (x.t0 <= ms) s = x; }); s = s || window.__T.segs[0]; return s.run ? Math.max(0, s.left0 - (ms - s.t0) / 1000) : s.left0; };
window.__runs = function (ms) { var s = null; window.__T.segs.forEach(function (x) { if (x.t0 <= ms) s = x; }); return !!(s || window.__T.segs[0]).run; };
window.__set = function (ms, run) { window.__T.segs.push({ t0: ms, left0: window.__truth(ms), run: run }); };
// Real's socket: every second, Real's clock as it was 6 s ago (whole seconds), pushed when it changed
window.__real = []; var lastSent = null;
setInterval(function () { var v = Math.round(window.__truth(Date.now() - 6000)); if (v === lastSent) return; lastSent = v; window.__real.push({ at: Date.now(), v: v });
  GameStore.AddGames({ games: [{ id: 77, sport: 'nhl', timeRemainingMinutes: Math.floor(v / 60), timeRemainingSeconds: v % 60 }] }); window.__tell && window.__tell({ timeRemainingMinutes: Math.floor(v / 60), timeRemainingSeconds: v % 60 }); }, 1000);
</script></body></html>`;
let checks = 0, wrong = 0;
const check = (what, ok, got) => { checks++; if (!ok) wrong++; console.log(`${ok ? 'ok   ' : 'WRONG'} ${what}${got !== undefined ? ` → ${typeof got === 'string' ? got : JSON.stringify(got)}` : ''}`); };
const sleep = ms => new Promise(r => setTimeout(r, ms));
(async () => {
  const b = await puppeteer.launch({ args: ['--no-sandbox'] });
  const errs = [], methods = new Set();
  // Tampermonkey's request: the NHL's own feed (its list and the game's page — the true clock 2 s ago, with its running flag), ESPN (an empty
  // list), anything else (Claude) refused; every request recorded with its shape
  const stand = `window.__store = JSON.parse(sessionStorage.getItem('gm') || ${JSON.stringify(JSON.stringify(store0))});
    window.GM_getValue=k=>window.__store[k]===undefined?undefined:JSON.parse(JSON.stringify(window.__store[k])); window.GM_setValue=(k,v)=>{window.__store[k]=JSON.parse(JSON.stringify(v)); sessionStorage.setItem('gm', JSON.stringify(window.__store));}; window.GM_deleteValue=k=>{delete window.__store[k]};
    window.unsafeWindow=window; window.GM_listValues=()=>Object.keys(window.__store); window.GM_setClipboard=()=>{}; window.GM_info={script:{version:'1.29.0'}};
    window.__gm = [];
    window.GM_xmlhttpRequest=o=>{ const u=String(o.url); window.__gm.push({ t:Date.now(), url:u, keys:Object.keys(o).sort().join(','), method:o.method, anonymous:o.anonymous, headers:o.headers===undefined?null:o.headers, data:o.data===undefined?null:o.data, redirect:o.redirect });
      const nhlGame=()=>{ const t=Date.now()-2000; if(window.__stopNext){ window.__stopNext=false; window.__set(Date.now()-3000,false); window.__stoppedAt=Date.now(); window.__stopV=Math.round(window.__truth(t)); } return { id:2026020999, startTimeUTC:'${start}', gameState:'LIVE', neutralSite:false, periodDescriptor:{number:2,periodType:'REG'}, clock:{ timeRemaining:'', secondsRemaining:Math.round(window.__truth(t)), running:window.__runs(t), inIntermission:false }, awayTeam:{ id:68, abbrev:'UTA', commonName:{default:'Mammoth'}, placeName:{default:'Utah'}, score:1 }, homeTeam:{ id:54, abbrev:'VGK', commonName:{default:'Golden Knights'}, placeName:{default:'Vegas'}, score:2 } }; };
      let body=null, hdr='';
      if(u.startsWith('https://api-web.nhle.com/v1/score/')){ body={ games:[nhlGame()] }; hdr='age: 2\\r\\n'; }
      else if(u==='https://api-web.nhle.com/v1/gamecenter/2026020999/play-by-play'){ body=nhlGame(); hdr='age: 2\\r\\n'; window.__nhlAsks=(window.__nhlAsks||0)+1; }
      else if(u.startsWith('https://site.api.espn.com/')) body={ events:[] };
      setTimeout(()=>{ if(body) o.onload({ status:200, responseHeaders:hdr, responseText:JSON.stringify(body), finalUrl:u }); else o.onload({ status:500, responseText:'{}' }); }, 30);
      return { abort(){} }; };`;
  const pg = await b.newPage(); await pg.setViewport({ width: 1400, height: 1100 });
  pg.on('pageerror', e => errs.push(String(e)));
  const game = { ...game0 };
  await pg.exposeFunction('__tell', o => { Object.assign(game, o); });
  await pg.setRequestInterception(true);
  pg.on('request', r => { const u = r.url();
    if (u.startsWith('https://www.realapp.com/')) return r.respond({ contentType: 'text/html', body: page });
    if (u.startsWith('https://web.realapp.com/')) { const cors = { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*' };
      if (r.method() === 'OPTIONS') return r.respond({ status: 204, headers: cors, body: '' }); methods.add(r.method());
      const path = u.split('?')[0]; let body = {};
      if (/\/games\/77\/sport\/nhl\/(light|feed)$/.test(path)) body = { game };
      else if (/\/games\/77\/sport\/nhl\/stats$/.test(path)) body = stats;
      return r.respond({ contentType: 'application/json', headers: cors, body: JSON.stringify(body) }); }
    if (!u.startsWith('data:')) return r.abort(); // (nothing else leaves the test machine)
    return r.continue(); });
  await pg.evaluateOnNewDocument(stand + '\n' + script);
  await pg.goto('https://www.realapp.com/UtahVgkGame');
  await sleep(6000);
  const secs = s => { const m = /^(\d+):(\d+)(?:\.(\d))?$/.exec(s || ''); return m ? +m[1] * 60 + +m[2] + (m[3] ? +m[3] / 10 : 0) : NaN; };
  const grab = () => pg.evaluate(() => { const r = document.getElementById('real-predictor')?.shadowRoot; if (!r) return null; const el = r.querySelector('.lt[data-t="1"]'), hc = r.querySelector('.gclk'), lc = el && el.querySelector('.lc');
    const real = window.__real[window.__real.length - 1];
    return { head: hc ? hc.textContent : null, title: hc ? hc.title : null, hStp: !!(hc && hc.classList.contains('stp')), line: lc ? lc.textContent : null, lStp: !!(lc && lc.classList.contains('stp')), truth: window.__truth(Date.now()), real: real ? real.v : null, realAt: real ? real.at : null, now: Date.now() }; });
  const g0 = await grab();
  check('the panel is up on the live NHL game with its LIVE clock and a ticking line', !!g0 && !!g0.head && !!g0.line, g0);
  // the NHL's feed found and its lag learnt: the title says whose clock it is
  let g1 = null; for (let k = 0; k < 40; k++) { g1 = await grab(); if (/the NHL's own feed — Real's scoreboard ~[5-7] s behind it|moved on ~[5-7] s to the outside clock's time/.test(g1.title || '')) break; await sleep(2000); }
  check('the game found on the NHL\'s own list, and Real\'s scoreboard learnt to run ~6 s behind it — the LIVE clock\'s title says whose clock it is', /the NHL's own feed — Real's scoreboard ~[5-7] s behind it|moved on ~[5-7] s to the outside clock's time/.test(g1.title || ''), g1.title);
  check('…and goes on with the LIVE line\'s own title — the score and when it was read (1.21) — never hiding it', / · read at \d/.test(g1.title || ''), g1.title);
  // (the shown clock glides onto the NHL's time — about a second and a half when the lag was learnt from the list's sighting, a little longer when
  // it came with the game page's first answer on a slow start: looked at until it is there, 8 s at most)
  let g2 = null; for (let k = 0; k < 16; k++) { await sleep(k ? 500 : 1500); g2 = await grab(); if (Math.abs(secs(g2.head) - g2.truth) <= 1.5) break; }
  check('…the LIVE clock follows the NHL\'s (the true clock, within 1.5 s) — not Real\'s scoreboard, 6 s behind', Math.abs(secs(g2.head) - g2.truth) <= 1.5 && g2.real - secs(g2.head) >= 4, { head: g2.head, truth: g2.truth.toFixed(1), realShows: g2.real });
  check('…running: not dimmed', !g2.hStp && !g2.lStp && !/clock stopped/.test(g2.title));
  // the NHL's next snapshot says the clock stopped (3 s ago) — Real's scoreboard, 6 s behind, still runs for a few seconds
  const asks0 = await pg.evaluate(() => { window.__stopNext = true; return window.__nhlAsks || 0; });
  for (let k = 0; k < 56; k++) { const s = await pg.evaluate(() => !!window.__stoppedAt && Date.now() - window.__stoppedAt > 700); if (s) break; await sleep(500); }
  await sleep(800);
  const g3 = await grab(), stopV = await pg.evaluate(() => window.__stopV), stillRuns = await pg.evaluate(() => { const r = window.__real; return r.length >= 2 && Date.now() - r[r.length - 1].at < 1600 && r[r.length - 1].v < r[r.length - 2].v; });
  check('the NHL\'s feed says the clock stopped while Real\'s scoreboard still runs (it is 6 s behind): the panel\'s clock is dimmed, its title "clock stopped — the clock from the NHL\'s own feed …"', g3.hStp && g3.lStp && /^clock stopped — the clock from the NHL's own feed/.test(g3.title) && stillRuns, { title: g3.title, hStp: g3.hStp, lStp: g3.lStp, realStillRuns: stillRuns, asks: [asks0] });
  await sleep(1500);
  const g4 = await grab(); await sleep(2000); const g5 = await grab();
  check('…it holds where the NHL\'s clock stopped (glided back up if it had run past), and stays there', Math.abs(secs(g4.head) - stopV) <= 1 && g4.head === g5.head, { stopV, g4: g4.head, g5: g5.head });
  // play goes on
  await pg.evaluate(() => { window.__set(Date.now(), true); });
  let g6 = null; for (let k = 0; k < 20; k++) { await sleep(1500); g6 = await grab(); if (!g6.hStp && secs(g6.head) < stopV - 2) break; }
  check('…play goes on: the clock runs again and is no longer dimmed', !g6.hStp && !g6.lStp && secs(g6.head) < stopV - 2, { head: g6.head, stopV, title: g6.title });
  // the requests
  const gm = await pg.evaluate(() => window.__gm), outside = gm.filter(x => !/api\.anthropic\.com/.test(x.url));
  check('outside requests: the NHL\'s list, then its game page; ESPN\'s list for the day and the next — nothing else', outside.length >= 4 && outside.every(x => /^https:\/\/(api-web\.nhle\.com\/v1\/(score\/\d{4}-\d\d-\d\d|gamecenter\/2026020999\/play-by-play)|site\.api\.espn\.com\/apis\/site\/v2\/sports\/hockey\/nhl\/scoreboard\?dates=\d{8})$/.test(x.url)) && outside.some(x => /play-by-play$/ /* (moved, 1.96.0: the same clock out of the page with the plays in it; the owner, Dec 31 2026: "Count a point or stat as soon as play-by-play has it") */.test(x.url)), outside.map(x => x.url).filter((u, i, a) => a.indexOf(u) === i));
  check('…every one a GET, anonymous (no cookies), no headers, no body, never a redirect — the URL is all that goes out', outside.every(x => x.method === 'GET' && x.anonymous === true && x.headers === null && x.data === null && x.redirect === 'error' && x.keys === 'anonymous,method,onabort,onerror,onload,ontimeout,redirect,timeout,url'), outside[0]);
  check('…ESPN asked only for its day lists (the game isn\'t on them): two requests, then it stops', outside.filter(x => /espn/.test(x.url)).length === 2, outside.filter(x => /espn/.test(x.url)).length);
  { const nh = outside.filter(x => /api-web\.nhle\.com/.test(x.url)), gaps = nh.slice(1).map((x, i) => (x.t - nh[i].t) / 1000);
    check('…the NHL\'s feed asked about every 18 s (its cache\'s 19 s, the answer 2 s old) — never faster', nh.length >= 2 && gaps.every(g => g >= 16.5 && g <= 22), gaps.map(g => g.toFixed(1))); }
  console.log('Real methods', JSON.stringify([...methods]));
  check('GET only to Real', [...methods].every(m => m === 'GET'));
  console.log(`${checks} checks, ${wrong} wrong`);
  console.log('errors', JSON.stringify(errs));
  await b.close();
})();
