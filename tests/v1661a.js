// 1.66.1 (a), in a browser — the break on the LIVE head. A Real-like page whose stand-in socket pushes game updates into Real's own live
// game store (as tests/live135.js), a saved pre-game reading of an NBA game with a 2nd-quarter pick (something on screen reads the box):
//  - in play: no banner, no period line;
//  - Real pushes "Half" with a score: the box is read at once at the break; the LIVE line says "Halftime — the 3rd quarter starts at
//    12:00" and, under it, "Q2: IND 30–22 CLE · 1st half: …" (the game so far: this tab saw no box at the 1st's break);
//  - the 3rd under way: both gone;
//  no NaN / undefined, GET only to Real, no page errors.
const puppeteer = require('puppeteer');
const fs = require('fs');
const script = fs.readFileSync(require('path').join(__dirname, '..', 'real-predictor.user.js'), 'utf8').replace('saver: true }', 'saver: false, onStats: false }').replace('const GAME_VIEW = false;', 'const GAME_VIEW = true;')
  .replace("attachShadow({ mode: 'closed' })", "attachShadow({ mode: 'open' })").replace('const CLOCK_READ_MS = 9000;', 'const CLOCK_READ_MS = 1500;');
const now = Date.now(), T = { 1: { id: 1, key: 'IND', name: 'Pacers' }, 2: { id: 2, key: 'CLE', name: 'Cavaliers' } };
const game0 = { id: 77, sport: 'nba', season: 2026, status: 'inprogress', awayTeamId: 1, homeTeamId: 2, awayTeam: T[1], homeTeam: T[2], dateTime: new Date(now - 50 * 60000).toISOString(), period: 2, periodName: '2nd', timeRemainingMinutes: 0, timeRemainingSeconds: 40, awayTeamScore: 48, homeTeamScore: 53 };
const sv = o => Object.entries(o).map(([label, value]) => ({ label, value }));
const pl = (teamId, first, last, stats) => ({ teamId, playerId: first + last, player: { firstName: first, lastName: last }, statValues: sv(stats) });
const rows = (a, b) => [{ label: '1st', sequence: 1, awayTeamScore: 20, homeTeamScore: 31 }, { label: '2nd', sequence: 2, awayTeamScore: a, homeTeamScore: b }, { label: '3rd', sequence: 3, awayTeamScore: null, homeTeamScore: null }, { label: '4th', sequence: 4, awayTeamScore: null, homeTeamScore: null }];
const statsQ2 = { gameBoxScore: { periods: rows(28, 22), teamBoxScores: [{ teamId: 1, statValues: sv({ fg: '19/40', '3fg': '6/15', fts: '4/5', to: 5, reb: 20 }) }, { teamId: 2, statValues: sv({ fg: '20/41', '3fg': '5/14', fts: '8/9', to: 6, reb: 22 }) }] },
  playerBoxScores: [pl(1, 'Pascal', 'Siakam', { min: 20, pts: 14, reb: 3 }), pl(2, 'Jarrett', 'Allen', { min: 18, pts: 10, reb: 7 })] };
const statsHalf = { gameBoxScore: { periods: rows(30, 22), teamBoxScores: [{ teamId: 1, statValues: sv({ fg: '20/41', '3fg': '6/15', fts: '4/5', to: 4, reb: 21 }) }, { teamId: 2, statValues: sv({ fg: '20/42', '3fg': '5/14', fts: '8/9', to: 11, reb: 22 }) }] },
  playerBoxScores: [pl(1, 'Pascal', 'Siakam', { min: 21, pts: 16, reb: 3 }), pl(2, 'Jarrett', 'Allen', { min: 19, pts: 10, reb: 7 })] };
const rec = { at: now - 70 * 60000, ver: '1.34.0', start: game0.dateTime, kind: 'pre', label: 'IND @ CLE', sport: 'nba', names: { a: ['IND', 'Indiana', 'Pacers'], h: ['CLE', 'Cleveland', 'Cavaliers'] }, bar: 60, frac: 1, fracRaw: 1,
  pred: { summary: 's', winner: { team: 'CLE', win_probability: 64 }, projected_points: { away: 108, home: 116 },
    team_picks: [{ market: '2nd Quarter Total Points', pick: 'Under 60.5', confidence: 68, team: 'game', counts: 'score', reason: 'PACE & EFFICIENCY: both sides run.' }], player_props: [],
    period_points: [{ period: 'Q1', away: 27, home: 29 }, { period: 'Q2', away: 27, home: 29 }, { period: 'Q3', away: 27, home: 29 }, { period: 'Q4', away: 27, home: 29 }],
    team_stats: [], market_reads: [], player_projections: [], statOrder: [], statLines: [] } };
const store0 = { settings: { apiKey: 'sk-ant-test', model: 'claude-sonnet-5-5', auto: false, dailyBudget: 30, open: true, pinned: true, minConf: 60, totalsHigh: false }, 'pred:nba:77': rec };
const page = `<!doctype html><html><head><title>Pacers vs Cavaliers Live Score | Real Sports App</title></head><body style="background:#000;color:#ddd"><h1>Game</h1><script>
self.webpackChunkreal = self.webpackChunkreal || [];
var nodeFetch = (function () { var r = self; var t = r.fetch; return t; })();
var map = {}; var GameStore = { map: map, AddGames: function (o) { o.games.forEach(function (g) { var k = g.sport + '_' + g.id; map[k] = Object.assign(map[k] || {}, g); }); }, GetGame: function (o) { return map[o.sport + '_' + o.gameId] || null; } };
var req = function (id) { return String(id) === '46367' ? { Z: GameStore } : {}; }; req.m = { 101: function () {}, 46367: function () { /* class GameStore { AddGames GetGame } */ } };
self.webpackChunkreal.push = function (d) { if (d && typeof d[2] === 'function') d[2](req); return Array.prototype.push.call(this, d); };
GameStore.AddGames({ games: [${JSON.stringify(game0)}] });
nodeFetch('https://web.realapp.com/games/77/sport/nba/feed', { headers: { 'real-request-token': 't' + Date.now() } }).then(function (v) { return v.json(); });
setInterval(function () { nodeFetch('https://web.realapp.com/livefeed/all/feed', { headers: { 'real-request-token': 't' + Date.now() } }).then(function (v) { return v.json(); }); }, 20000);
window.__push = function (o) { o.id = 77; o.sport = 'nba'; GameStore.AddGames({ games: [o] }); window.__tell && window.__tell(o); };
</script></body></html>`;
let checks = 0, wrong = 0;
const check = (what, ok, got) => { checks++; if (!ok) wrong++; console.log(`${ok ? 'ok   ' : 'WRONG'} ${what}${got !== undefined ? ` → ${typeof got === 'string' ? got : JSON.stringify(got)}` : ''}`); };
const sleep = ms => new Promise(r => setTimeout(r, ms));
(async () => {
  const b = await puppeteer.launch({ args: ['--no-sandbox'] });
  const errs = [], methods = new Set(), reads = [];
  const stand = `window.__store = JSON.parse(sessionStorage.getItem('gm') || ${JSON.stringify(JSON.stringify(store0))});
    window.GM_getValue=k=>window.__store[k]===undefined?undefined:JSON.parse(JSON.stringify(window.__store[k])); window.GM_setValue=(k,v)=>{window.__store[k]=JSON.parse(JSON.stringify(v)); sessionStorage.setItem('gm', JSON.stringify(window.__store));}; window.GM_deleteValue=k=>{delete window.__store[k]};
    window.unsafeWindow=window; window.GM_listValues=()=>Object.keys(window.__store); window.GM_setClipboard=()=>{}; window.GM_info={script:{version:'1.34.0'}};
    window.GM_xmlhttpRequest=o=>{ if (/anthropic/.test(o.url)) { let gone = false; return { abort(){ if (gone) return; gone = true; o.onabort && o.onabort(); } }; } setTimeout(()=>o.onload({status:500,responseText:'{}'}),10); return { abort(){} }; };`;
  const pg = await b.newPage(); await pg.setViewport({ width: 1400, height: 1100 });
  pg.on('pageerror', e => errs.push(String(e)));
  const game = { ...game0 }; let box = statsQ2;
  await pg.exposeFunction('__tell', o => { Object.assign(game, o); });
  await pg.setRequestInterception(true);
  pg.on('request', r => { const u = r.url();
    if (u.startsWith('https://www.realapp.com/')) return r.respond({ contentType: 'text/html', body: page });
    if (u.startsWith('https://web.realapp.com/')) { const cors = { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*' };
      if (r.method() === 'OPTIONS') return r.respond({ status: 204, headers: cors, body: '' }); methods.add(r.method());
      const path = u.split('?')[0]; let body = {};
      reads.push({ at: Date.now(), path: path.replace('https://web.realapp.com', '') });
      if (/\/games\/77\/sport\/nba\/(light|feed)$/.test(path)) body = { game };
      else if (/\/games\/77\/sport\/nba\/stats$/.test(path)) body = box;
      return r.respond({ contentType: 'application/json', headers: cors, body: JSON.stringify(body) }); }
    return r.continue(); });
  await pg.evaluateOnNewDocument(stand + '\n' + script);
  await pg.goto('https://www.realapp.com/IndCleGame1');
  await sleep(6000);
  const root = 'document.getElementById("real-predictor").shadowRoot';
  const q = fn => pg.evaluate(new Function(`const r = ${root}; if (!r) return null; return (${fn})(r);`));
  const head = () => q(r => { const l = r.querySelector('.live'); return l ? { live: l.textContent.replace(/\s+/g, ' ').trim(), w: l.querySelector('.brkw')?.textContent || null, p: l.querySelector('.brkp')?.textContent || null, pTitle: l.querySelector('.brkp')?.title || null } : null; });

  const h0 = await head();
  check('in play (0:40 of the 2nd): the LIVE line has no banner and no period line', !!h0 && /LIVE/.test(h0.live) && !h0.w && !h0.p, h0);

  const t0 = Date.now(); box = statsHalf;
  await pg.evaluate(() => window.__push({ period: 2, periodName: 'Half', timeRemainingMinutes: 0, timeRemainingSeconds: 0, awayTeamScore: 50, homeTeamScore: 53 }));
  let h1 = null; for (let i = 0; i < 40; i++) { await sleep(250); h1 = await head(); if (h1 && h1.p && /·/.test(h1.p)) break; }
  check('Real\'s "Half": the banner says it in plain words — "Halftime — the 3rd quarter starts at 12:00"', !!h1 && h1.w === 'Halftime — the 3rd quarter starts at 12:00', h1);
  check('…and under it the 2nd just played, with the game so far said as such (no box of the 1st\'s break in this tab)', !!h1 && h1.p === 'Q2: IND 30–22 CLE · 1st half: CLE 11 turnovers, IND 4 · free throws 4/5 vs 8/9', h1 && h1.p);
  check('…from Real\'s box read at the break (the score pushed: read at once, or 6 s after the read before — BOX_SCORE_GAP)', reads.some(x => /\/stats$/.test(x.path) && x.at >= t0 && x.at - t0 < 8000), reads.filter(x => x.at >= t0).map(x => [x.path, x.at - t0]));
  check('…its title says where the numbers come from', !!h1 && /team box for the game so far, at this break/.test(h1.pTitle || ''), h1 && h1.pTitle);

  await pg.evaluate(() => window.__push({ period: 3, periodName: '3rd', timeRemainingMinutes: 11, timeRemainingSeconds: 30, awayTeamScore: 52, homeTeamScore: 53 }));
  let h2 = null; for (let i = 0; i < 20; i++) { await sleep(250); h2 = await head(); if (h2 && !h2.w) break; }
  check('the 3rd under way: the banner and the line are gone', !!h2 && !h2.w && !h2.p && /52-53/.test(h2.live), h2);

  check('nothing in the panel says NaN / undefined', !(await q(r => /\bNaN\b|\bundefined\b|null%/.test(r.textContent))));
  console.log('Real methods', JSON.stringify([...methods]));
  check('GET only to Real', methods.size > 0 && [...methods].every(m => m === 'GET'), [...methods]);
  console.log(`${checks} checks, ${wrong} wrong`);
  console.log('errors', JSON.stringify(errs));
  await b.close();
})();
