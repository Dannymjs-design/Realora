// 1.67.0 (f), in a browser — the NHL's rows on the Live view's tiles. A Real-like page (a webpack GameStore with the game, its feed read
// once) in the 3rd at 1-1 with 10:00 left, a saved pre-game reading of it (with the `hk` 1.67.0 keeps: a goalie's last games, each side's
// record from a margin after two) and a stand-in Real whose /stats has both team boxes and both goalies. With the panel open:
//  - the Winner tile: "Overtime ~N% · a shoot-out ~M%" and "Level after two (1-1) — …";
//  - the Total tile: shots on goal and the finishing beside the reading's, the goalies in net now against their last games, power plays and
//    penalty minutes;
//  - Real's store pushes a goal (VGK 2-1): the overtime line comes down, the after-two line stays (the score after two is Real's rows);
//  - GET only to Real, nothing to any other host, no page errors.
const puppeteer = require('puppeteer');
const fs = require('fs');
const script = fs.readFileSync(require('path').join(__dirname, '..', 'real-predictor.user.js'), 'utf8').replace('saver: true }', 'saver: false, onStats: false }').replace('const GAME_VIEW = false;', 'const GAME_VIEW = true;')
  .replace('}, 36000);', '}, 4000);').replace("attachShadow({ mode: 'closed' })", "attachShadow({ mode: 'open' })");
const now = Date.now(), T = { 1: { id: 1, key: 'UTAH', name: 'Mammoth' }, 2: { id: 2, key: 'VGK', name: 'Golden Knights' } };
const start = new Date(now - 100 * 60000).toISOString().replace(/\.\d+Z$/, 'Z');
const game0 = { id: 77, sport: 'nhl', season: 2026, seasonType: 'regularseason', status: 'inprogress', awayTeamId: 1, homeTeamId: 2, awayTeam: T[1], homeTeam: T[2], dateTime: start, period: 3, periodName: '3rd', timeRemainingMinutes: 10, timeRemainingSeconds: 0, awayTeamScore: 1, homeTeamScore: 1 };
const sv = o => Object.entries(o).map(([label, value]) => ({ label, value }));
const gk = (tid, id, last, s, toi) => ({ teamId: tid, position: 'G', playerId: id, minutes: +toi.split(':')[0], player: { id, firstName: 'Sam', lastName: last, displayName: `Sam ${last}` }, statValues: sv({ 'sv/s': s, toi }) });
const statsOf = (a, h) => ({ gameBoxScore: { periods: [{ sequence: 1, label: '1st', awayTeamScore: 1, homeTeamScore: 0 }, { sequence: 2, label: '2nd', awayTeamScore: 0, homeTeamScore: 1 }, { sequence: 3, label: '3rd', awayTeamScore: 0, homeTeamScore: h - 1 }],
  teamBoxScores: [{ teamId: 1, statValues: sv({ sog: 17, hits: 16, 'fo%': '53.3', pim: 19, 'pp%': 0, ppo: 3 }) }, { teamId: 2, statValues: sv({ sog: 24 + h, hits: 12, 'fo%': '46.7', pim: 15, 'pp%': 25, ppo: 4 }) }] },
  playerBoxScores: [gk(1, 901, 'Ames', `24/${24 + h}`, '45:25'), gk(2, 902, 'Brook', `${17 - a}/17`, '45:30')] }); // (each side's shots on goal the other's goalie's shots faced; a goal adds one to both)
let stats = statsOf(1, 1);
const rec = { at: now - 120 * 60000, ver: '1.67.0', start, kind: 'pre', label: 'UTAH @ VGK', sport: 'nhl', names: { a: ['UTAH', 'Utah', 'Mammoth'], h: ['VGK', 'Vegas', 'Golden Knights'] }, bar: 60, frac: 1, fracRaw: 1,
  hk: { v: 1, g: { 901: [9, 230, 257] }, l: { 1: [[6, 1, 0], [3, 1, 0], [4, 2, 2], [3, 2, 0], [4, 4, 0]], 2: [[2, 0, 0], [5, 1, 0], [6, 3, 3], [4, 3, 0], [7, 7, 0]] } },
  pred: { summary: 's', winner: { team: 'Golden Knights', win_probability: 58 }, projected_points: { away: 2.7, home: 3.2 }, period_points: [{ period: 'P1', away: 0.9, home: 1.0 }, { period: 'P2', away: 0.9, home: 1.1 }, { period: 'P3', away: 0.9, home: 1.1 }],
    team_picks: [{ market: 'Total Goals', pick: 'Over 5.5', confidence: 61, team: 'game', counts: 'score', reason: 'r', against: 'a' }],
    player_props: [{ player: 'Sam Brook', team: 'VGK', market: 'Saves', pick: 'Over 24.5', confidence: 66, reason: 'r', projection: 27 }],
    team_stats: [{ team: 'UTAH', stat: 'Shots on goal', value: 29, low: 24, high: 34 }, { team: 'VGK', stat: 'Shots on goal', value: 27, low: 22, high: 32 }, { team: 'UTAH', stat: 'Penalty minutes', value: 8, low: 4, high: 12 }, { team: 'VGK', stat: 'Penalty minutes', value: 9, low: 4, high: 12 }] } };
const store0 = { settings: { apiKey: 'sk-ant-test', model: 'claude-sonnet-5-5', auto: false, dailyBudget: 30, open: true, pinned: true, minConf: 60, totalsHigh: false }, 'pred:nhl:77': rec };
const page = `<!doctype html><html><head><title>Mammoth vs Golden Knights Live Score | Real Sports App</title></head><body style="background:#000;color:#ddd"><h1>Game</h1><script>
self.webpackChunkreal = self.webpackChunkreal || [];
var nodeFetch = (function () { var r = self; var t = r.fetch; return t; })();
var map = {}; var GameStore = { map: map, AddGames: function (o) { o.games.forEach(function (g) { var k = g.sport + '_' + g.id; map[k] = Object.assign(map[k] || {}, g); }); }, GetGame: function (o) { return map[o.sport + '_' + o.id]; } };
var req = function (id) { return String(id) === '46367' ? { Z: GameStore } : {}; }; req.m = { 101: function () {}, 46367: function () { /* class GameStore { AddGames GetGame } */ } };
self.webpackChunkreal.push = function (d) { if (d && typeof d[2] === 'function') d[2](req); return Array.prototype.push.call(this, d); };
GameStore.AddGames({ games: [${JSON.stringify(game0)}] });
nodeFetch('https://web.realapp.com/games/77/sport/nhl/feed', { headers: { 'real-request-token': 't' + Date.now() } }).then(function (v) { return v.json(); });
setInterval(function () { nodeFetch('https://web.realapp.com/livefeed/all/feed', { headers: { 'real-request-token': 't' + Date.now() } }).then(function (v) { return v.json(); }); }, 20000);
window.__push = function (g) { GameStore.AddGames({ games: [Object.assign({ id: 77, sport: 'nhl' }, g)] }); };
</script></body></html>`;
let checks = 0, wrong = 0;
const check = (what, ok, got) => { checks++; if (!ok) wrong++; console.log(`${ok ? 'ok   ' : 'WRONG'} ${what}${got !== undefined ? ` → ${typeof got === 'string' ? got : JSON.stringify(got)}` : ''}`); };
const sleep = ms => new Promise(r => setTimeout(r, ms));
(async () => {
  const b = await puppeteer.launch({ args: ['--no-sandbox'] });
  const errs = [], methods = new Set(), other = [];
  const stand = `window.__store = JSON.parse(sessionStorage.getItem('gm') || ${JSON.stringify(JSON.stringify(store0))});
    window.GM_getValue=k=>window.__store[k]===undefined?undefined:JSON.parse(JSON.stringify(window.__store[k])); window.GM_setValue=(k,v)=>{window.__store[k]=JSON.parse(JSON.stringify(v)); sessionStorage.setItem('gm', JSON.stringify(window.__store));};
    window.GM_deleteValue=k=>{delete window.__store[k];}; window.unsafeWindow=window; window.GM_listValues=()=>Object.keys(window.__store); window.GM_setClipboard=()=>{}; window.GM_info={script:{version:'1.67.0'}};
    window.__gm = []; window.GM_xmlhttpRequest=o=>{ window.__gm.push(String(o.url)); setTimeout(()=>o.onerror&&o.onerror({status:0}),5); return { abort(){} }; };`;
  const pg = await b.newPage(); await pg.setViewport({ width: 1400, height: 1100 });
  pg.on('pageerror', e => errs.push(String(e)));
  const game = { ...game0 };
  await pg.setRequestInterception(true);
  pg.on('request', r => { const u = r.url();
    if (u.startsWith('https://www.realapp.com/')) return r.respond({ contentType: 'text/html', body: page });
    if (u.startsWith('https://web.realapp.com/')) { const cors = { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*' };
      if (r.method() === 'OPTIONS') return r.respond({ status: 204, headers: cors, body: '' }); methods.add(r.method());
      const path = u.split('?')[0]; let body = {};
      if (/\/games\/77\/sport\/nhl\/(light|feed)$/.test(path)) body = { game };
      else if (/\/games\/77\/sport\/nhl\/stats$/.test(path)) body = stats;
      return r.respond({ contentType: 'application/json', headers: cors, body: JSON.stringify(body) }); }
    if (!u.startsWith('data:')) { other.push(u); return r.abort(); }
    return r.continue(); });
  await pg.evaluateOnNewDocument(stand + '\n' + script);
  await pg.goto('https://www.realapp.com/UtahVgkGame');
  const rows = () => pg.evaluate(() => { const r = document.getElementById('real-predictor')?.shadowRoot; if (!r) return null; const o = {}; for (const e of r.querySelectorAll('.hkot, .hkld, .hksh, .hknet, .hksp')) o[[...e.classList].find(c => /^hk/.test(c))] = e.textContent.replace(/\s+/g, ' ').trim(); return o; });
  let R = null; for (let k = 0; k < 30; k++) { await sleep(1000); R = await rows(); if (R && R.hkot && R.hknet && R.hksp) break; }
  const ot0 = R && /^Overtime ~(\d+)% · a shoot-out ~(\d+)%$/.exec(R.hkot || '');
  check('the Winner tile at 1-1 with 10:00 of the 3rd left: "Overtime ~N% · a shoot-out ~M%"', !!ot0 && +ot0[1] >= 25 && +ot0[1] <= 65 && +ot0[2] < +ot0[1], R && R.hkot);
  check('…and the after-two line from the reading\'s `hk`: "Level after two (1-1) — UTAH level after two in 4 of its last 20 — won 2 (2 went to overtime) · VGK level in 6 of its last 24 — won 3 (3 went to overtime)"', R && R.hkld === 'Level after two (1-1) — UTAH level after two in 4 of its last 20 — won 2 (2 went to overtime) · VGK level in 6 of its last 24 — won 3 (3 went to overtime)', R && R.hkld);
  check('the Total tile: shots on goal and the finishing, beside the reading\'s shots (and where the Projections tab has them on track to end)', /^Shots UTAH 17 – VGK 25 · scored on 6% – 4% of them \(the league about 10%\) · the reading 29–27, on track for \d+–\d+$/.test(R && R.hksh || ''), R && R.hksh);
  check('…the goalies in net now, one against his last 9 the reading read', R && R.hknet === 'In net: Sam Ames 24 of 25 (.960 · his last 9 .895) · Sam Brook 16 of 17 (.941)', R && R.hknet);
  check('…power plays (pp% × ppo) and penalty minutes beside the reading\'s', R && R.hksp === 'Power plays UTAH 0 for 3 · VGK 1 for 4 · penalty minutes 19–15 (the reading 8–9)', R && R.hksp);
  // VGK scores: Real's store pushes the score, the box after it says so
  stats = statsOf(1, 2); Object.assign(game, { homeTeamScore: 2, timeRemainingMinutes: 9, timeRemainingSeconds: 30 });
  await pg.evaluate(() => window.__push({ homeTeamScore: 2, timeRemainingMinutes: 9, timeRemainingSeconds: 30 }));
  let R2 = null; for (let k = 0; k < 30; k++) { await sleep(1000); R2 = await rows(); const m = R2 && /^Overtime ~(\d+)%/.exec(R2.hkot || ''); if ((m && ot0 && +m[1] < +ot0[1]) || (R2 && !R2.hkot)) break; }
  const ot1 = R2 && /^Overtime ~(\d+)%/.exec(R2.hkot || '');
  check('VGK goes up 2-1 (Real\'s store pushes it): the overtime line comes down', !!ot0 && (!R2.hkot || (!!ot1 && +ot1[1] < +ot0[1] - 5)), [R && R.hkot, R2 && R2.hkot]);
  check('…the after-two line stays as it was (the score after two is Real\'s rows, not the score now)', !!(R && R.hkld && R2 && R2.hkld === R.hkld), R2 && R2.hkld); // (review of 1.67.0 (f): the line there before and after — on a build without it, undefined === undefined passed)
  check('GET only to Real', [...methods].every(m => m === 'GET') && methods.size > 0, [...methods]);
  check('…and nothing to any other host (no request of the rows\' own)', !other.length && !(await pg.evaluate(() => window.__gm)).some(u => !/api-web\.nhle\.com|site\.api\.espn\.com|cdn\.nba\.com/.test(u)), other.slice(0, 4));
  console.log(`${checks} checks, ${wrong} wrong`);
  console.log('errors', JSON.stringify(errs));
  await b.close();
})();
