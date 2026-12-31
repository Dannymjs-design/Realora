// (the visual review of 1.95.0, its 10: no long dash in the panel's own words: "Live: now", "Final: actual", a comma or a full stop elsewhere)
// 1.28, in a browser — the Projections tab, live (the user: "i just saw a total tackles move from 30 to 29 to 38 — we might need something
// similar to a live projection we have for the picks"). A Real-like page whose stand-in socket pushes game updates into Real's own live game
// store (as tests/clock.js); a saved reading of the game with the score by quarter, team numbers and players' projections, and no picks.
// With the panel open on the Projections tab:
//  - the legend, the score by part, the team numbers and the players' numbers show "now › on track for", and their projections run with
//    Real's clock while it runs and stop when it stops (a timeout);
//  - the live check reads Real's box for the tab (no pick needs it here), the Team tab with nothing to follow doesn't; GET only;
//  - a wide table keeps its sideways scroll when the panel is drawn again (a score pushed by Real).
// (1.69.0 h1, the watch of DSU @ WIS: the cards said "19:25.0 left" where the tiles said "19:25 left" — the old tenths on every card clock were the defect; every clock is now Real's form: whole seconds, tenths in the last minute)
const puppeteer = require('puppeteer');
const fs = require('fs');
const script = fs.readFileSync(require('path').join(__dirname, '..', 'real-predictor.user.js'), 'utf8').replace('saver: true }', 'saver: false, onStats: false }')
  .replace('}, 36000);', '}, 4000);').replace("attachShadow({ mode: 'closed' })", "attachShadow({ mode: 'open' })").replace('const CLOCK_READ_MS = 9000;', 'const CLOCK_READ_MS = 1500;');
const now = Date.now(), T = { 1: { id: 1, key: 'IND', name: 'Pacers' }, 2: { id: 2, key: 'CLE', name: 'Cavaliers' } };
const game0 = { id: 77, sport: 'nba', season: 2026, status: 'inprogress', awayTeamId: 1, homeTeamId: 2, awayTeam: T[1], homeTeam: T[2], dateTime: new Date(now - 50 * 60000).toISOString(), period: 2, periodName: '2nd', timeRemainingMinutes: 9, timeRemainingSeconds: 42, awayTeamScore: 28, homeTeamScore: 33 };
const sv = o => Object.entries(o).map(([label, value]) => ({ label, value }));
const pl = (teamId, first, last, stats) => ({ teamId, playerId: first + last, player: { firstName: first, lastName: last }, statValues: sv(stats) });
const COLS = { min: 20, pts: 14, reb: 3, ast: 2, stl: 1, blk: 0, to: 1, pf: 2, '3fg': '2/4', fg: '6/11', fts: '0/0', 'fg%': 55, '+/-': 4, oreb: 1, dreb: 2 };
const stats = { gameBoxScore: { periods: [{ label: '1st', awayTeamScore: 20, homeTeamScore: 31 }, { label: '2nd', awayTeamScore: 8, homeTeamScore: 2 }], teamBoxScores: [{ teamId: 1, statValues: sv({ '3fg': '4/11', reb: 14, ast: 6 }) }, { teamId: 2, statValues: sv({ '3fg': '5/12', reb: 17, ast: 9 }) }] },
  playerBoxScores: [pl(1, 'Pascal', 'Siakam', COLS), pl(2, 'Jarrett', 'Allen', { min: 18, pts: 10, reb: 7 }), pl(1, 'Tyrese', 'Haliburton', { min: 19, pts: 8 }), pl(2, 'Donovan', 'Mitchell', { min: 20, pts: 15 })] };
const stat = (s, v, o = {}) => ({ stat: s, value: v, ...o });
const rec = { at: now - 70 * 60000, ver: '1.27.1', start: game0.dateTime, kind: 'pre', label: 'IND @ CLE', sport: 'nba', names: { a: ['IND', 'Indiana', 'Pacers'], h: ['CLE', 'Cleveland', 'Cavaliers'] }, bar: 60, frac: 1, fracRaw: 1,
  pred: { summary: 's', winner: { team: 'Cavaliers', win_probability: 64 }, projected_points: { away: 108, home: 116 }, team_picks: [], player_props: [],
    period_points: [{ period: 'Q1', away: 27, home: 29 }, { period: 'Q2', away: 27, home: 29 }, { period: 'Q3', away: 27, home: 29 }, { period: 'Q4', away: 27, home: 29 }],
    team_stats: [{ team: 'IND', stat: 'threes', value: 12.4, low: 8, high: 17 }, { team: 'CLE', stat: 'threes', value: 13.1 }, { team: 'IND', stat: 'rebounds', value: 42 }, { team: 'CLE', stat: 'rebounds', value: 46 }],
    market_reads: [{ market: 'Overtime', probability: 6 }],
    player_projections: [{ player: 'Pascal Siakam', team: 'IND', stats: [stat('MIN', 34), stat('PTS', 24, { low: 16, high: 32 }), stat('REB', 7), stat('AST', 4), stat('STL', 1.1), stat('BLK', 0.6), stat('TO', 2.2), stat('PF', 2.8), stat('3FG', 1.6, { att: 4.2 }), stat('FG', 9.5, { att: 18 }), stat('FTS', 3.2, { att: 4 }), stat('FG%', 52), stat('+/-', 3), stat('OREB', 1.4), stat('DREB', 5.6)] },
      { player: 'Jarrett Allen', team: 'CLE', stats: [stat('MIN', 30), stat('PTS', 13.6), stat('REB', 10.2)] }],
    statOrder: ['MIN', 'PTS', 'REB', 'AST', 'STL', 'BLK', 'TO', 'PF', '3FG', 'FG', 'FTS', 'FG%', '+/-', 'OREB', 'DREB'], statLines: [] } };
const store0 = { settings: { apiKey: 'sk-ant-test', model: 'claude-sonnet-5-5', auto: false, dailyBudget: 30, open: true, pinned: true, minConf: 60 }, 'pred:nba:77': rec };
const page = `<!doctype html><html><head><title>Pacers vs Cavaliers Live Score | Real Sports App</title></head><body style="background:#000;color:#ddd"><h1>Game</h1><script>
self.webpackChunkreal = self.webpackChunkreal || [];
var nodeFetch = (function () { var r = self; var t = r.fetch; return t; })();
var map = {}; var GameStore = { map: map, AddGames: function (o) { o.games.forEach(function (g) { var k = g.sport + '_' + g.id; map[k] = Object.assign(map[k] || {}, g); }); }, GetGame: function (o) { return map[o.sport + '_' + o.gameId] || null; } };
var req = function (id) { return String(id) === '46367' ? { Z: GameStore } : {}; }; req.m = { 101: function () {}, 46367: function () { /* class GameStore { AddGames GetGame } */ } };
self.webpackChunkreal.push = function (d) { if (d && typeof d[2] === 'function') d[2](req); return Array.prototype.push.call(this, d); };
GameStore.AddGames({ games: [${JSON.stringify(game0)}] });
nodeFetch('https://web.realapp.com/games/77/sport/nba/feed', { headers: { 'real-request-token': 't' + Date.now() } }).then(function (v) { return v.json(); });
setInterval(function () { nodeFetch('https://web.realapp.com/livefeed/all/feed', { headers: { 'real-request-token': 't' + Date.now() } }).then(function (v) { return v.json(); }); }, 20000);
window.__sock = { running: false, left: 9 * 60 + 42 };
setInterval(function () { var s = window.__sock; if (!s.running) return; s.left = Math.max(0, s.left - 1); GameStore.AddGames({ games: [{ id: 77, sport: 'nba', timeRemainingMinutes: Math.floor(s.left / 60), timeRemainingSeconds: s.left % 60 }] }); window.__tell && window.__tell({ timeRemainingMinutes: Math.floor(s.left / 60), timeRemainingSeconds: s.left % 60 }); }, 1000);
window.__score = function (a, h) { GameStore.AddGames({ games: [{ id: 77, sport: 'nba', awayTeamScore: a, homeTeamScore: h }] }); window.__tell && window.__tell({ awayTeamScore: a, homeTeamScore: h }); };
</script></body></html>`;
let checks = 0, wrong = 0;
const check = (what, ok, got) => { checks++; if (!ok) wrong++; console.log(`${ok ? 'ok   ' : 'WRONG'} ${what}${got !== undefined ? ` → ${typeof got === 'string' ? got : JSON.stringify(got)}` : ''}`); };
const sleep = ms => new Promise(r => setTimeout(r, ms));
(async () => {
  const b = await puppeteer.launch({ args: ['--no-sandbox'] });
  const errs = [], methods = new Set(), reads = [];
  const stand = `window.__store = JSON.parse(sessionStorage.getItem('gm') || ${JSON.stringify(JSON.stringify(store0))});
    window.GM_getValue=k=>window.__store[k]===undefined?undefined:JSON.parse(JSON.stringify(window.__store[k])); window.GM_setValue=(k,v)=>{window.__store[k]=JSON.parse(JSON.stringify(v)); sessionStorage.setItem('gm', JSON.stringify(window.__store));}; window.GM_deleteValue=k=>{delete window.__store[k]};
    window.unsafeWindow=window; window.GM_listValues=()=>Object.keys(window.__store); window.GM_setClipboard=()=>{}; window.GM_info={script:{version:'1.27.1'}};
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
      reads.push({ at: Date.now(), path: path.replace('https://web.realapp.com', '') });
      if (/\/games\/77\/sport\/nba\/(light|feed)$/.test(path)) body = { game };
      else if (/\/games\/77\/sport\/nba\/stats$/.test(path)) body = stats;
      return r.respond({ contentType: 'application/json', headers: cors, body: JSON.stringify(body) }); }
    return r.continue(); });
  await pg.evaluateOnNewDocument(stand + '\n' + script);
  await pg.goto('https://www.realapp.com/IndCleGame1');
  await sleep(5000);
  await pg.evaluate(() => { const r = document.getElementById('real-predictor').shadowRoot; r.querySelector('[data-tab="players"]').click(); });
  await sleep(6000); // (a live check or two: Real's box read for the tab)
  const grab = () => pg.evaluate(() => {
    const r = document.getElementById('real-predictor')?.shadowRoot; if (!r) return null;
    const txt = el => (el ? el.textContent.trim() : null);
    const secs = s => { const m = /^(\d+):(\d+)(?:\.(\d))?$/.exec(s || ''); return m ? +m[1] * 60 + +m[2] + (m[3] ? +m[3] / 10 : 0) : NaN; };
    const legend = [...r.querySelectorAll('.msg')].find(x => /Live: now › on track for/.test(x.textContent)), left = secs(txt(legend?.querySelector('.lc')));
    // each running number against the legend's clock: what it shows, and what its own numbers make of the time left (h + m × left / s)
    const line = td => { const lt = td?.querySelector('.lt'); if (!lt) return null; const d = lt.dataset, shown = parseFloat(lt.querySelector('.lp').textContent); return { shown, hd: d.hd === '1', want: (d.hd === '1' ? +d.h + +d.m : +d.h + +d.m * Math.max(0, left) / +d.s) + +(d.go || 0) }; }; // (1.38: a count from Real's box holds between box reads — data-hd —, and a number gliding carries what is left of it — data-go)
    const teamTd = [...r.querySelectorAll('td')].find(td => /^the reading: 12\.4/.test(td.title || ''));
    const plTd = [...r.querySelectorAll('td')].find(td => /^has 14 now · the reading: 24/.test(td.title || ''));
    const row = [...r.querySelectorAll('tr')].find(tr => tr.textContent.includes('Pascal Siakam') && tr.querySelector('td'));
    return { legend: txt(legend), clock: txt(legend?.querySelector('.lc')), team: txt(teamTd), player: txt(plTd), teamLine: line(teamTd), playerLine: line(plTd),
      pctStatic: !!row && [...row.children].some(td => td.textContent.trim() === '52' && !td.querySelector('.lt')),
      lines: r.querySelectorAll('.lt[data-t="1"]').length, bad: /\bNaN\b|\bundefined\b|\bnull%/.test(r.textContent), score: txt(r.querySelector('.live .sc')) };
  });
  const near = x => !!x && Math.abs(x.shown - x.want) <= 0.06; // (one decimal, and a frame between the two looks)
  const first = await grab();
  check('the Projections tab, live: a legend "Live: now › on track for" with the time left, the team numbers and the players\' numbers as now › on track for', !!first && /Live: now › on track for · \d+:\d\d(?:\.\d)? left/.test(first.legend || '') && /^4 › \d+\.\d$/.test(first.team || '') && /^\d+\.\d$/.test(first.player || '') && first.lines >= 10 && !first.bad, first);
  check('…a percentage stays as the reading had it (FG% 52)', first.pctStatic);
  const statsReads = reads.filter(x => /\/stats$/.test(x.path)).length;
  check('the live check reads Real\'s box for the tab (no pick needs it here)', statsReads >= 1, reads.map(x => x.path).slice(-8));
  // Real's clock runs (pushed every second)
  await pg.evaluate(() => { window.__sock.running = true; }); await sleep(4500);
  const r1 = await grab(); await sleep(2000); const r2 = await grab();
  const secs = s => { const m = /^(\d+):(\d+)(?:\.(\d))?$/.exec(s || ''); return m ? +m[1] * 60 + +m[2] + (m[3] ? +m[3] / 10 : 0) : NaN; };
  const ran = secs(r1.clock) - secs(r2.clock);
  check('while Real\'s clock runs, the legend\'s clock runs at the real second (2 s → about 2 s)', ran > 1.2 && ran < 2.8, { r1: r1.clock, r2: r2.clock, ran });
  check('…and the team-number and player projections sit where their own numbers say (1.38: held between Real\'s box reads)', [r1, r2].every(x => x.teamLine?.hd && x.playerLine?.hd) && [r1, r2].every(x => near(x.teamLine) && near(x.playerLine)), { r1: [r1.teamLine, r1.playerLine], r2: [r2.teamLine, r2.playerLine] });
  await sleep(20000); const r3 = await grab();
  check('…after ~25 s of Real\'s clock neither has gone up with nothing scored — held, or brought down by a box read that found nothing more (1.38: no slide between box reads, no jump back up)', !!r3.teamLine && !!r3.playerLine && r3.teamLine.shown <= r1.teamLine.shown + 1e-9 && r3.playerLine.shown <= r1.playerLine.shown + 1e-9 && near(r3.teamLine) && near(r3.playerLine), { r1: [r1.team, r1.player], r3: [r3.team, r3.player, r3.clock] });
  // a timeout: Real's clock stops
  await pg.evaluate(() => { window.__sock.running = false; }); await sleep(5000);
  // (1.66 (c): Real's box is read every 12 s while you watch — 20 s before — so a read during the timeout is likely: it brings a held
  //  projection down to the time its box says has run, as 1.38 does. The two looks are taken after the first box read since the stop)
  { const stopAt = Date.now() - 5000; for (let i = 0; i < 40 && !reads.some(x => x.at > stopAt && /\/stats$/.test(x.path)); i++) await sleep(500); await sleep(1200); }
  const s1 = await grab(); await sleep(2500); const s2 = await grab();
  check('Real\'s clock stopped (a timeout): the legend\'s clock and every projection stop too', s1.clock === s2.clock && s1.team === s2.team && s1.player === s2.player && near(s2.teamLine) && near(s2.playerLine), { s1: [s1.clock, s1.team, s1.player], s2: [s2.clock, s2.team, s2.player] });
  // a wide table keeps its sideways scroll when the panel is drawn again
  const sl = await pg.evaluate(() => { const r = document.getElementById('real-predictor').shadowRoot, t = [...r.querySelectorAll('.tbl')].pop(); t.scrollLeft = 60; return { w: t.scrollWidth, c: t.clientWidth, s: t.scrollLeft }; });
  await pg.evaluate(() => window.__score(31, 33)); await sleep(1500);
  const after = await pg.evaluate(() => { const r = document.getElementById('real-predictor').shadowRoot, t = [...r.querySelectorAll('.tbl')].pop(); return { s: t.scrollLeft, score: r.querySelector('.live .sc')?.textContent.trim() }; });
  check('a wide table keeps its sideways scroll when the panel is drawn again (a score pushed by Real)', sl.s > 0 && /31-33/.test(after.score || '') && Math.abs(after.s - sl.s) < 2, { before: sl, after });
  // the Team tab with nothing to follow: no box read for it
  await pg.evaluate(() => { const r = document.getElementById('real-predictor').shadowRoot; r.querySelector('[data-tab="team"]').click(); });
  await sleep(1500); const n0 = reads.filter(x => /\/stats$/.test(x.path)).length; await sleep(9000);
  const n1 = reads.filter(x => /\/stats$/.test(x.path)).length, lights = reads.filter(x => /\/light$/.test(x.path)).length;
  check('on the Team tab with no pick to follow, the live check reads no box (it still reads the score)', n1 === n0 && lights >= 2, { statsBefore: n0, statsAfter: n1, lights });
  console.log('Real methods', JSON.stringify([...methods]));
  check('GET only to Real (1.28 review: asserted, not just printed)', methods.size > 0 && [...methods].every(m => m === 'GET'), [...methods]);
  console.log(`${checks} checks, ${wrong} wrong`);
  console.log('errors', JSON.stringify(errs));
  await b.close();
})();
