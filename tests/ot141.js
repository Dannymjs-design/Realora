// (the visual review of 1.95.0, its 10: no long dash in the panel's own words: "Live: now", "Final: actual", a comma or a full stop elsewhere)
// 1.41, in a browser — overtime on the Projections tab (the user, COL @ NYR in overtime: "also another section should open up when ot
// happens next to final … and start a projection from there … for all sports and ot"). A Real-like page whose stand-in socket pushes game
// updates into Real's own live game store (as tests/projlive.js); a saved reading of an NBA game with the score by quarter and the reading's
// own chance of overtime (6%), and no picks. With the panel open on the Projections tab:
//  - level at "End 4th": an "OT · next" column beside the Final, 0 › a whole overtime at the plain rate; the chance of overtime settled
//    (✗ Yes — the reading leaned No);
//  - Real's store starts the overtime: "● OT" with its own clock, 0 › what is still to come, running with Real's clock; the Final is
//    regulation + overtime (100 + the same rest);
//  - a basket pushed in overtime shows in the column at once (IND 3 so far);
//  - no NaN / undefined; GET only to Real.
const puppeteer = require('puppeteer');
const fs = require('fs');
const script = fs.readFileSync(require('path').join(__dirname, '..', 'real-predictor.user.js'), 'utf8').replace('saver: true }', 'saver: false, onStats: false }')
  .replace('}, 36000);', '}, 4000);').replace("attachShadow({ mode: 'closed' })", "attachShadow({ mode: 'open' })").replace('const CLOCK_READ_MS = 9000;', 'const CLOCK_READ_MS = 1500;');
const now = Date.now(), T = { 1: { id: 1, key: 'IND', name: 'Pacers' }, 2: { id: 2, key: 'CLE', name: 'Cavaliers' } };
const game0 = { id: 78, sport: 'nba', season: 2026, status: 'inprogress', awayTeamId: 1, homeTeamId: 2, awayTeam: T[1], homeTeam: T[2], dateTime: new Date(now - 150 * 60000).toISOString(), period: 4, periodName: 'End 4th', timeRemainingMinutes: 0, timeRemainingSeconds: 0, awayTeamScore: 100, homeTeamScore: 100 };
const sv = o => Object.entries(o).map(([label, value]) => ({ label, value }));
const Q = [{ label: '1st', awayTeamScore: 25, homeTeamScore: 25 }, { label: '2nd', awayTeamScore: 25, homeTeamScore: 25 }, { label: '3rd', awayTeamScore: 25, homeTeamScore: 25 }, { label: '4th', awayTeamScore: 25, homeTeamScore: 25 }];
const stats = { gameBoxScore: { periods: Q.slice(), teamBoxScores: [{ teamId: 1, statValues: sv({ reb: 40 }) }, { teamId: 2, statValues: sv({ reb: 42 }) }] }, playerBoxScores: [] };
const rec = { at: now - 170 * 60000, ver: '1.40.0', start: game0.dateTime, kind: 'pre', label: 'IND @ CLE', sport: 'nba', names: { a: ['IND', 'Indiana', 'Pacers'], h: ['CLE', 'Cleveland', 'Cavaliers'] }, bar: 60, frac: 1, fracRaw: 1,
  pred: { summary: 's', winner: { team: 'Cavaliers', win_probability: 64 }, projected_points: { away: 108, home: 116 }, team_picks: [], player_props: [],
    period_points: [{ period: 'Q1', away: 27, home: 29 }, { period: 'Q2', away: 27, home: 29 }, { period: 'Q3', away: 27, home: 29 }, { period: 'Q4', away: 27, home: 29 }],
    team_stats: [], market_reads: [{ market: 'Overtime', probability: 6, team: 'game' }], player_projections: [], statOrder: [], statLines: [] } };
const store0 = { settings: { apiKey: 'sk-ant-test', model: 'claude-sonnet-5-5', auto: false, dailyBudget: 30, open: true, pinned: true, minConf: 60 }, 'pred:nba:78': rec };
const page = `<!doctype html><html><head><title>Pacers vs Cavaliers Live Score | Real Sports App</title></head><body style="background:#000;color:#ddd"><h1>Game</h1><script>
self.webpackChunkreal = self.webpackChunkreal || [];
var nodeFetch = (function () { var r = self; var t = r.fetch; return t; })();
var map = {}; var GameStore = { map: map, AddGames: function (o) { o.games.forEach(function (g) { var k = g.sport + '_' + g.id; map[k] = Object.assign(map[k] || {}, g); }); }, GetGame: function (o) { return map[o.sport + '_' + o.gameId] || null; } };
var req = function (id) { return String(id) === '46367' ? { Z: GameStore } : {}; }; req.m = { 101: function () {}, 46367: function () { /* class GameStore { AddGames GetGame } */ } };
self.webpackChunkreal.push = function (d) { if (d && typeof d[2] === 'function') d[2](req); return Array.prototype.push.call(this, d); };
GameStore.AddGames({ games: [${JSON.stringify(game0)}] });
nodeFetch('https://web.realapp.com/games/78/sport/nba/feed', { headers: { 'real-request-token': 't' + Date.now() } }).then(function (v) { return v.json(); });
setInterval(function () { nodeFetch('https://web.realapp.com/livefeed/all/feed', { headers: { 'real-request-token': 't' + Date.now() } }).then(function (v) { return v.json(); }); }, 20000);
window.__sock = { running: false, left: 300 };
window.__push = function (o) { GameStore.AddGames({ games: [Object.assign({ id: 78, sport: 'nba' }, o)] }); window.__tell && window.__tell(o); };
setInterval(function () { var s = window.__sock; if (!s.running) return; s.left = Math.max(0, s.left - 1); window.__push({ timeRemainingMinutes: Math.floor(s.left / 60), timeRemainingSeconds: s.left % 60 }); }, 1000);
</script></body></html>`;
let checks = 0, wrong = 0;
const check = (what, ok, got) => { checks++; if (!ok) wrong++; console.log(`${ok ? 'ok   ' : 'WRONG'} ${what}${got !== undefined ? ` → ${typeof got === 'string' ? got : JSON.stringify(got)}` : ''}`); };
const sleep = ms => new Promise(r => setTimeout(r, ms));
(async () => {
  const b = await puppeteer.launch({ args: ['--no-sandbox'] });
  const errs = [], methods = new Set();
  const stand = `window.__store = JSON.parse(sessionStorage.getItem('gm') || ${JSON.stringify(JSON.stringify(store0))});
    window.GM_getValue=k=>window.__store[k]===undefined?undefined:JSON.parse(JSON.stringify(window.__store[k])); window.GM_setValue=(k,v)=>{window.__store[k]=JSON.parse(JSON.stringify(v)); sessionStorage.setItem('gm', JSON.stringify(window.__store));}; window.GM_deleteValue=k=>{delete window.__store[k]};
    window.unsafeWindow=window; window.GM_listValues=()=>Object.keys(window.__store); window.GM_setClipboard=()=>{}; window.GM_info={script:{version:'1.40.0'}};
    window.GM_xmlhttpRequest=o=>{setTimeout(()=>o.onload({status:500,responseText:'{}'}),10)};`;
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
      if (/\/games\/78\/sport\/nba\/(light|feed)$/.test(path)) body = { game };
      else if (/\/games\/78\/sport\/nba\/stats$/.test(path)) body = stats;
      return r.respond({ contentType: 'application/json', headers: cors, body: JSON.stringify(body) }); }
    return r.continue(); });
  await pg.evaluateOnNewDocument(stand + '\n' + script);
  await pg.goto('https://www.realapp.com/IndCleGame2');
  await sleep(5000);
  await pg.evaluate(() => { const r = document.getElementById('real-predictor').shadowRoot; r.querySelector('[data-tab="players"]').click(); });
  await sleep(6000);
  const grab = () => pg.evaluate(() => {
    const r = document.getElementById('real-predictor')?.shadowRoot; if (!r) return null;
    const txt = el => (el ? el.textContent.replace(/\s+/g, ' ').trim() : null);
    const t = [...r.querySelectorAll('table')].find(x => /Score by part/.test(x.querySelector('th')?.textContent || ''));
    const heads = t ? [...t.querySelectorAll('th')].map(th => txt(th)) : [];
    const rows = t ? [...t.querySelectorAll('tbody tr:not(.b4r)' /* (1.96.0: the numbers from before the game stand in a line of their own under each) */)].map(tr => [...tr.children].map(td => txt(td))) : [];
    const otCells = t ? [...t.querySelectorAll('td.otc')] : [];
    const line = td => { const lt = td?.querySelector('.lt'); if (!lt) return null; const d = lt.dataset; return { s: +d.s, h: +d.h, m: +d.m, shown: parseFloat(lt.querySelector('.lp').textContent) }; };
    const reads = [...r.querySelectorAll('table')].find(x => /The reading's own chances/.test(x.querySelector('th')?.textContent || ''));
    const legend = [...r.querySelectorAll('.msg')].find(x => /Live: now › on track for/.test(x.textContent));
    return { heads, rows, ot: otCells.map(line), otTitle: otCells[0]?.title || '', reads: reads ? [...reads.querySelectorAll('tr')].map(tr => [...tr.children].map(c => txt(c))) : [], legend: txt(legend), clock: txt(legend?.querySelector('.lc')),
      bad: /\bNaN\b|\bundefined\b|\bnull%/.test(r.textContent) };
  });
  const e1 = await grab();
  check('level at "End 4th": "OT · next" beside the Final', e1.heads.join('|') === 'Score by part|Q1|Q2|Q3|Q4|OT · next|Final', e1.heads);
  check('…each side 0 › a whole overtime at the plain rate (9–15 points)', e1.rows.length === 2 && e1.rows.every(rw => { const m = /^0 › (\d+\.\d)$/.exec(rw[5] || ''); return m && +m[1] > 9 && +m[1] < 15; }), e1.rows);
  check('…the reading\'s chance of overtime settled: ✗ Yes (it leaned No, 94%)', e1.reads.some(rw => rw[0] === 'Overtime' && rw[1] === 'No 94%' && rw[rw.length - 1] === '✗ Yes'), e1.reads);
  // Real's store starts the overtime: the 5th period, 5:00, the clock running; Real's period rows gain the OT row
  stats.gameBoxScore.periods = Q.concat([{ label: 'OT', awayTeamScore: 0, homeTeamScore: 0 }]);
  await pg.evaluate(() => { window.__push({ period: 5, periodName: 'OT', timeRemainingMinutes: 5, timeRemainingSeconds: 0 }); window.__sock.left = 300; window.__sock.running = true; });
  await sleep(6000);
  const o1 = await grab(); await sleep(3000); const o2 = await grab();
  check('overtime under way: "● OT" beside the Final', o1.heads.join('|') === 'Score by part|Q1|Q2|Q3|Q4|● OT|Final', o1.heads);
  check('…0 › what is still to come, on the overtime\'s own clock (data-s under 300 s), the Final regulation + the same rest', o1.ot.length === 2 && o1.ot.every(x => x && x.h === 0 && x.s > 0 && x.s <= 300 && x.m > 3 && x.m < 15) && o1.rows.every(rw => /^100 › \d+\.\d$/.test(rw[6] || '')), { ot: o1.ot, rows: o1.rows });
  const want = (x, left) => x.h + x.m * Math.max(0, left) / x.s;
  const secs = s => { const m = /^(\d+):(\d+)(?:\.(\d))?$/.exec(s || ''); return m ? +m[1] * 60 + +m[2] + (m[3] ? +m[3] / 10 : 0) : NaN; };
  check('…it runs with Real\'s clock: down as the clock runs, where its own numbers say', o2.ot[0] && o2.ot[0].shown < o1.ot[0].shown && Math.abs(o2.ot[0].shown - want(o2.ot[0], secs(o2.clock))) <= 0.11, { o1: o1.ot[0], o2: o2.ot[0], clock: [o1.clock, o2.clock] });
  check('…its title says what it is', /^overtime: now › on track for/.test(o1.otTitle), o1.otTitle);
  // a basket in overtime
  stats.gameBoxScore.periods = Q.concat([{ label: 'OT', awayTeamScore: 3, homeTeamScore: 0 }]);
  await pg.evaluate(() => window.__push({ awayTeamScore: 103 })); await sleep(2500);
  const o3 = await grab();
  check('a three pushed by Real in overtime: IND\'s overtime cell starts from 3 at once, its Final from 103', /^3 › \d+\.\d$/.test(o3.rows[0]?.[5] || '') && /^103 › /.test(o3.rows[0]?.[6] || '') && /^0 › /.test(o3.rows[1]?.[5] || ''), o3.rows);
  check('no NaN / undefined on the tab at any point', [e1, o1, o2, o3].every(x => !x.bad));
  check('GET only to Real', methods.size > 0 && [...methods].every(m => m === 'GET'), [...methods]);
  console.log(`${checks} checks, ${wrong} wrong`);
  console.log('errors', JSON.stringify(errs));
  await b.close();
})();
