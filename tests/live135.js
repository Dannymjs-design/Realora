// (the visual review of 1.95.0, its 10: no long dash in the panel's own words: "Live: now", "Final: actual", a comma or a full stop elsewhere)
// 1.35, in a browser — the live numbers. A Real-like page whose stand-in socket pushes game updates into Real's own live game store (as
// tests/projlive.js), a saved pre-game reading of the game with a 2nd-quarter total pick (an Under, well under its line: the Live board keeps it) and the Projections tab's numbers, and a stand-in
// Claude that never answers (a reading under way). With the panel open:
//  - Refresh: the working line counts down an estimated finish ("about 0:52 left · ready ~3:41 PM"), once a second; Cancel ends it;
//  - the pick's live line: the time left coloured by its own stretch (3:15 of the 2nd quarter's 12 minutes — yellow — and orange once
//    Real's clock runs under a quarter of it, in place, with no redraw), the projection coloured against the line;
//  - the Projections tab: the legend's time left coloured by the game's share still to play;
//  - Real's clock out at "End 4th" with a winner: Real's box read within a few seconds (not at the live check's next minute);
//  - the final: at once the tab shows the last live box as the final numbers, said so, then Real's final box within a few seconds;
//  GET only to Real.
const puppeteer = require('puppeteer');
const fs = require('fs');
const script = fs.readFileSync(require('path').join(__dirname, '..', 'real-predictor.user.js'), 'utf8').replace('saver: true }', 'saver: false, onStats: false }')
  .replace("attachShadow({ mode: 'closed' })", "attachShadow({ mode: 'open' })").replace('const CLOCK_READ_MS = 9000;', 'const CLOCK_READ_MS = 1500;'); // (the live check keeps its minute: the box reads at the end must come from the end itself)
const now = Date.now(), T = { 1: { id: 1, key: 'IND', name: 'Pacers' }, 2: { id: 2, key: 'CLE', name: 'Cavaliers' } };
const game0 = { id: 77, sport: 'nba', season: 2026, status: 'inprogress', awayTeamId: 1, homeTeamId: 2, awayTeam: T[1], homeTeam: T[2], dateTime: new Date(now - 50 * 60000).toISOString(), period: 2, periodName: '2nd', timeRemainingMinutes: 3, timeRemainingSeconds: 15, awayTeamScore: 28, homeTeamScore: 33 };
const sv = o => Object.entries(o).map(([label, value]) => ({ label, value }));
const pl = (teamId, first, last, stats) => ({ teamId, playerId: first + last, player: { firstName: first, lastName: last }, statValues: sv(stats) });
const stats = { gameBoxScore: { periods: [{ label: '1st', awayTeamScore: 20, homeTeamScore: 31 }, { label: '2nd', awayTeamScore: 8, homeTeamScore: 2 }], teamBoxScores: [{ teamId: 1, statValues: sv({ '3fg': '4/11', reb: 14, ast: 6 }) }, { teamId: 2, statValues: sv({ '3fg': '5/12', reb: 16, ast: 8 }) }] },
  playerBoxScores: [pl(1, 'Pascal', 'Siakam', { min: 20, pts: 14, reb: 3 }), pl(2, 'Jarrett', 'Allen', { min: 18, pts: 10, reb: 7 })] };
const statsEnd = { gameBoxScore: { periods: [{ label: '1st', awayTeamScore: 20, homeTeamScore: 31 }, { label: '2nd', awayTeamScore: 30, homeTeamScore: 22 }, { label: '3rd', awayTeamScore: 25, homeTeamScore: 24 }, { label: '4th', awayTeamScore: 25, homeTeamScore: 27 }],
  teamBoxScores: [{ teamId: 1, statValues: sv({ '3fg': '11/30', reb: 41, ast: 22 }) }, { teamId: 2, statValues: sv({ '3fg': '13/33', reb: 45, ast: 25 }) }] },
  playerBoxScores: [pl(1, 'Pascal', 'Siakam', { min: 36, pts: 27, reb: 6 }), pl(2, 'Jarrett', 'Allen', { min: 33, pts: 15, reb: 12 })] };
const rec = { at: now - 70 * 60000, ver: '1.34.0', start: game0.dateTime, kind: 'pre', label: 'IND @ CLE', sport: 'nba', names: { a: ['IND', 'Indiana', 'Pacers'], h: ['CLE', 'Cleveland', 'Cavaliers'] }, bar: 60, frac: 1, fracRaw: 1,
  pred: { summary: 's', winner: { team: 'CLE', win_probability: 64 }, projected_points: { away: 108, home: 116 },
    team_picks: [{ market: '2nd Quarter Total Points', pick: 'Under 50.5', confidence: 68, team: 'game', counts: 'score', reason: 'PACE & EFFICIENCY: both sides run.', against: 'a' }], player_props: [],
    period_points: [{ period: 'Q1', away: 27, home: 29 }, { period: 'Q2', away: 27, home: 29 }, { period: 'Q3', away: 27, home: 29 }, { period: 'Q4', away: 27, home: 29 }],
    team_stats: [{ team: 'IND', stat: 'rebounds', value: 42 }, { team: 'CLE', stat: 'rebounds', value: 46 }], market_reads: [],
    player_projections: [{ player: 'Pascal Siakam', team: 'IND', stats: [{ stat: 'PTS', value: 24, low: 16, high: 32 }, { stat: 'REB', value: 7 }] }, { player: 'Jarrett Allen', team: 'CLE', stats: [{ stat: 'PTS', value: 13.6 }, { stat: 'REB', value: 10.2 }] }],
    statOrder: ['PTS', 'REB'], statLines: [] } };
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
window.__sock = { running: false, left: 3 * 60 + 15 };
setInterval(function () { var s = window.__sock; if (!s.running) return; s.left = Math.max(0, s.left - 1); GameStore.AddGames({ games: [{ id: 77, sport: 'nba', timeRemainingMinutes: Math.floor(s.left / 60), timeRemainingSeconds: s.left % 60 }] }); window.__tell && window.__tell({ timeRemainingMinutes: Math.floor(s.left / 60), timeRemainingSeconds: s.left % 60 }); }, 1000);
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
    window.__claude = 0;
    window.GM_xmlhttpRequest=o=>{ if (/anthropic/.test(o.url)) { window.__claude++; let gone = false; return { abort(){ if (gone) return; gone = true; o.onabort && o.onabort(); } }; } setTimeout(()=>o.onload({status:500,responseText:'{}'}),10); return { abort(){} }; };`;
  const pg = await b.newPage(); await pg.setViewport({ width: 1400, height: 1100 });
  pg.on('pageerror', e => errs.push(String(e)));
  const game = { ...game0 }; let box = stats;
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
  await sleep(5000);
  const root = 'document.getElementById("real-predictor").shadowRoot';
  const q = fn => pg.evaluate(new Function(`const r = ${root}; if (!r) return null; return (${fn})(r);`));

  // ── ask 8: a reading under way counts down its finish ──
  await q(r => { const x = r.querySelector('[data-act="refresh"]'); if (x) x.click(); return !!x; });
  await sleep(6000);
  const eta = () => q(r => { const e = r.querySelector('[data-eta]'); return e ? e.textContent : null; });
  const e1 = await eta(); await sleep(2100); const e2 = await eta();
  const sec = s => { const m = /about (\d+):(\d\d) left/.exec(s || ''); return m ? +m[1] * 60 + +m[2] : NaN; };
  const claudeN = await pg.evaluate(() => window.__claude);
  check('Refresh: while Claude reads the game, the working line says when the reading should be ready ("about M:SS left · ready ~3:41 PM") — no "Usually 20–60 seconds"', /^about \d+:\d\d left · ready ~\d{1,2}:\d\d/.test(e1 || '') && claudeN >= 1 && !(await q(r => /Usually 20–60/.test(r.textContent))), { e1, claudeN });
  check('…and it counts down once a second, in place (2 s → about 2 s less)', sec(e1) - sec(e2) >= 1 && sec(e1) - sec(e2) <= 3, { e1, e2 });
  await q(r => { const x = r.querySelector('[data-act="cancelRead"]'); if (x) x.click(); return !!x; });
  await sleep(1500);
  check('…Cancel ends it: no countdown left, the reading on screen stays', !(await eta()) && !!(await q(r => /2nd Quarter Total Points/.test(r.textContent))), await eta());

  // ── the Projections tab: the legend's time left coloured ──
  await q(r => r.querySelector('[data-tab="players"]').click());
  await sleep(3000);
  const leg = await q(r => { const m = [...r.querySelectorAll('.msg')].find(x => /Live: now › on track for/.test(x.textContent)); const lc = m && m.querySelector('.lc'); return m ? { txt: m.textContent, cls: lc ? [...lc.classList].join(' ') : null, o: m.querySelector('.lt')?.dataset.o } : null; });
  check('the Projections tab: the legend\'s time left coloured by the game\'s share still to play (~27 of 48 minutes — green)', !!leg && /\bg-a\b/.test(leg.cls || '') && leg.o === '2880', leg);

  await q(r => r.querySelector('[data-tab="team"]').click());
  await sleep(1500);

  // ── ask 15: the pick's live line, coloured, and its colour moving with Real's clock ──
  const line = () => q(r => { const lt = [...r.querySelectorAll('.lt[data-o]')].find(x => x.dataset.o === '720'); if (!lt) return null; const c = e => (e ? [...e.classList].filter(z => /^g-/.test(z)).join(' ') : null); return { o: lt.dataset.o, l: lt.dataset.l, lc: c(lt.querySelector('.lc')), lp: c(lt.querySelector('.lp')), clock: lt.querySelector('.lc')?.textContent }; });
  const l1 = await line();
  check('the 2nd-quarter total\'s live line: its time left coloured by the quarter still to play (about 3:15 of 12:00 — yellow), its projection — 10 so far with about 3:15 to play, far under 50.5 — green', !!l1 && l1.l === '50.5' && l1.lc === 'g-c' && l1.lp === 'g-a', l1);
  // (1.35 review) Top picks: its live line's projection takes its grade colour too (a rule of its box outranked it)
  await q(r => r.querySelector('[data-lm="pre"]')?.click()); await sleep(1200);
  const tp = await q(r => { const t = r.querySelector('.best .rk2 b.lp'), c = r.querySelector('.trk .lp'); if (!t || !c) return { t: !!t, c: !!c }; const g = e => [...e.classList].find(z => /^g-/.test(z)) || ''; return { tg: g(t), cg: g(c), tc: getComputedStyle(t).color, cc: getComputedStyle(c).color, plain: getComputedStyle(t.parentElement).color }; });
  // (1.82.0, the look: that colour is one blue in both places, not the grade's — a green to red is a chance's alone; its grade class stays on it)
  check('…Top picks (the Pre-game view): its live line\'s projection is coloured as the card\'s — never left plain', !!tp && /^g-/.test(tp.tg || '') && tp.tg === tp.cg && tp.tc === tp.cc && tp.tc !== tp.plain, tp);
  await q(r => r.querySelector('[data-lm="live"]')?.click()); await sleep(1200);
  await pg.evaluate(() => { window.__sock.running = true; });
  await sleep(24000);
  const l2 = await line();
  check('…Real\'s clock runs: under a quarter of the quarter left it turns orange, in place (the ticker, between Real\'s reads)', !!l2 && l2.lc === 'g-d' && l2.clock !== l1.clock, { l1, l2 });
  await pg.evaluate(() => { window.__sock.running = false; });

  // ── ask 13: the end of the game (on the Projections tab) ──
  await q(r => r.querySelector('[data-tab="players"]').click());
  await sleep(9000); // (the box the tab read on opening is 8 s+ old)
  const s0 = reads.filter(x => /\/stats$/.test(x.path)).length, l0 = reads.filter(x => /\/light$/.test(x.path)).length, tEnd = Date.now();
  box = statsEnd;
  await pg.evaluate(() => window.__push({ period: 4, periodName: 'End 4th', timeRemainingMinutes: 0, timeRemainingSeconds: 0, awayTeamScore: 100, homeTeamScore: 104 }));
  await sleep(5500);
  const sEnd = reads.filter(x => /\/stats$/.test(x.path) && x.at > tEnd);
  check('regulation\'s clock out with a winner ("End 4th"): Real\'s box read within a few seconds, once — not at the live check\'s next minute', sEnd.length === 1 && sEnd[0].at - tEnd < 5500, { reads: reads.filter(x => x.at > tEnd).map(x => [x.path, x.at - tEnd]), s0, l0 });
  const tFin = Date.now();
  await pg.evaluate(() => window.__push({ status: 'closed', isClosed: true, periodName: 'Final' }));
  await sleep(700);
  const f1 = await q(r => { const m = [...r.querySelectorAll('.msg')].find(x => /Final: actual/.test(x.textContent)); return { legend: m ? m.textContent : null, lts: r.querySelectorAll('.lt').length, siakam: [...r.querySelectorAll('td')].find(td => /^projected 24/.test(td.title || ''))?.textContent }; });
  check('the final: at once the tab shows Real\'s last live box as the final numbers, said so — never the reading\'s own numbers again, nothing running', /from Real's last live box · its final box is read in a moment/.test(f1.legend || '') && f1.lts === 0 && f1.siakam === '27', f1);
  await sleep(7000);
  const f2 = await q(r => { const m = [...r.querySelectorAll('.msg')].find(x => /Final: actual/.test(x.textContent)); return m ? m.textContent : null; });
  const after = reads.filter(x => x.at > tFin).map(x => [x.path, x.at - tFin]);
  check('…and within a few seconds Real\'s final box (the live check\'s wrap-up, brought forward): "Final: actual (projected)"', /^Final: actual \(projected\)$/.test((f2 || '').trim()) && after.some(([p, dt]) => /\/stats$/.test(p) && dt < 7000) && after.some(([p, dt]) => /\/light$/.test(p) && dt < 6000), { f2, after });

  check('nothing in the panel says NaN / undefined', !(await q(r => /\bNaN\b|\bundefined\b|null%/.test(r.textContent))));
  console.log('Real methods', JSON.stringify([...methods]));
  check('GET only to Real', methods.size > 0 && [...methods].every(m => m === 'GET'), [...methods]);
  console.log(`${checks} checks, ${wrong} wrong`);
  console.log('errors', JSON.stringify(errs));
  await b.close();
})();
