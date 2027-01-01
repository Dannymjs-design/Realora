// 1.21, in a browser: Real's sign-in lapses and Real's page goes quiet (as at USI @ WGA, H2 5:20 → 3:27, when the panel froze for five
// minutes with a green dot). The script can only read Real with the sign-in Real's own page uses, and Real's page doesn't answer the
// script's nudges (checked on Real's own pages), so a pause can happen. Now it is visible — an amber dot and a line saying since when
// and what wakes Real's page — and the live lines catch up the moment Real's page asks for anything again, not at the next minute.
const puppeteer = require('puppeteer');
const fs = require('fs');
const script = fs.readFileSync(require('path').join(__dirname, '..', 'real-predictor.user.js'), 'utf8').replace('saver: true }', 'saver: false, onStats: false }').replace('const GAME_VIEW = false;', 'const GAME_VIEW = true;')
  .replace('}, 36000);', '}, 4000);').replace('Date.now() - lastLiveCheck < 69000', 'Date.now() - lastLiveCheck < 3000').replace('Date.now() - lastAutoRun < 180000', 'Date.now() - lastAutoRun < 3000').replace("attachShadow({ mode: 'closed' })", "attachShadow({ mode: 'open' })")
  .replace('const waitForFreshHeaders = (ms = 12000) =>', 'const waitForFreshHeaders = (ms = 1500) =>').replace('appHeaders = null; await waitForFreshHeaders(15000);', 'appHeaders = null; await waitForFreshHeaders(1500);'); // (shorter waits, same logic)
const names = { a: ['USI', 'Southern Indiana'], h: ['WGA', 'West Georgia'] };
const startAt = new Date(Date.now() - 100 * 60000).toISOString();
const pred = { winner: { team: 'West Georgia', win_probability: 88, projected_score: 'USI 58 - WGA 77' }, projected_points: { away: 58, home: 77 }, summary: 's', key_factors: [], risks: [], poll_picks: [], player_projections: [],
  team_picks: [{ market: 'Total Points', pick: 'Under 139.5', confidence: 66, team: 'game', counts: 'score', reason: 'r' }, { market: 'Moneyline', pick: 'WGA', confidence: 88, team: 'WGA', counts: 'score', reason: 'r' }], player_props: [] };
const half = { sport: 'ncaam', kind: 'half', label: 'USI @ WGA', names, frac: 0.5, fracRaw: 0.5, atHalf: true, halfScore: [22, 39], live: { away: 22, home: 39, period: 'Half' }, at: Date.now() - 40 * 60000, start: startAt, ver: '1.21.0', model: 'claude-sonnet-5-5', cost: 0.395, autoUpdates: 2, pred };
const game = { id: 777, sport: 'ncaam', status: 'inprogress', isClosed: false, awayTeamId: 1, homeTeamId: 2, period: 2, periodName: '2nd', timeRemainingMinutes: 5, timeRemainingSeconds: 20, awayTeamScore: 55, homeTeamScore: 67, dateTime: startAt };
const page = `<!doctype html><html><head><title>USI vs WGA | Real Sports App</title></head><body style="background:#000;color:#ddd"><h1>Game</h1><script>
window.appFetch=window.fetch; setTimeout(()=>appFetch('https://web.realapp.com/games/777/sport/ncaam/feed',{headers:{'real-request-token':'t'+Date.now()}}),300);</script></body></html>`; // Real's page loads once, then stays quiet
let checks = 0, wrong = 0;
const check = (what, ok, got) => { checks++; if (!ok) wrong++; console.log(`${ok ? 'ok   ' : 'WRONG'} ${what}${got !== undefined ? ` → ${typeof got === 'string' ? got : JSON.stringify(got)}` : ''}`); };
const sleep = ms => new Promise(r => setTimeout(r, ms));
(async () => {
  const b = await puppeteer.launch({ args: ['--no-sandbox'] });
  const p = await b.newPage(); await p.setViewport({ width: 1400, height: 1300 });
  const errs = [], methods = new Set(); let expired = false; const lights = [];
  p.on('pageerror', e => errs.push(String(e)));
  await p.setRequestInterception(true);
  p.on('request', r => { const u = r.url();
    if (u.startsWith('https://www.realapp.com/')) return r.respond({ contentType: 'text/html', body: page });
    if (u.startsWith('https://web.realapp.com/')) { const cors = { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*' };
      if (r.method() === 'OPTIONS') return r.respond({ status: 204, headers: cors, body: '' }); methods.add(r.method());
      const path = u.split('?')[0], fromApp = /\/feed$/.test(path); // the app's own request (the script never reads /feed of tonight's game here)
      if (!fromApp && expired) return r.respond({ status: 401, contentType: 'application/json', headers: cors, body: '{"statusCode":401}' }); // the sign-in the script borrowed has run out
      let body = {};
      if (/\/games\/777\/sport\/ncaam\/light$/.test(path)) { lights.push(Date.now()); body = { game }; }
      else if (/\/games\/777\/sport\/ncaam\/stats$/.test(path)) body = { playerBoxScores: [], gameBoxScore: { periods: [{ label: '1st', awayTeamScore: 22, homeTeamScore: 39 }], teamBoxScores: [] } };
      return r.respond({ contentType: 'application/json', headers: cors, body: JSON.stringify(body) }); }
    return r.continue(); });
  const store = { settings: { apiKey: 'sk-ant-test', model: 'claude-sonnet-5-5', auto: true, dailyBudget: 30, open: true, pinned: true, minConf: 60, learn: true }, 'pred:ncaam:777:half': half };
  await p.evaluateOnNewDocument(`window.__store=${JSON.stringify(store)};
    window.GM_getValue=k=>window.__store[k]===undefined?undefined:JSON.parse(JSON.stringify(window.__store[k])); window.GM_setValue=(k,v)=>{window.__store[k]=JSON.parse(JSON.stringify(v))}; window.GM_deleteValue=k=>{delete window.__store[k]};
    window.unsafeWindow=window; window.GM_listValues=()=>Object.keys(window.__store); window.GM_setClipboard=()=>{}; window.GM_info={script:{version:'1.21.0'}}; window.__calls=0;
    window.GM_xmlhttpRequest=o=>{if(['api-web.nhle.com','site.api.espn.com','cdn.nba.com','sdataprod.ncaa.com'].some(h=>String(o.url).startsWith('https://'+h+'/'))){setTimeout(()=>o.onerror&&o.onerror({status:0}),5);return {abort(){}};} /* 1.29: the outside scoreboards (the live clock) answer nothing here (1.69.0: and NCAA.com's game feed, the one new host — the user, asked "Should I add NCAA.com's college feed and the NBA's play-by-play as clock sources in 1.69.0?": "Yes please") */ window.__calls++; setTimeout(()=>o.onload({status:200,responseText:'{"content":[{"type":"text","text":"{}"}]}'}),200)};`);
  await p.evaluateOnNewDocument(script);
  const look = () => p.evaluate(() => { const r = document.getElementById('real-predictor')?.shadowRoot; return r ? { dot: (m => (!m ? undefined : `${m.classList.contains('am') ? 'amber' : m.classList.contains('lv') ? 'live' : m.className} · ${m.parentNode.title}`))(r.querySelector('.nvw[data-nv="game"] .nvm')) /* (1.83.8: the mark beside Game — red while the game is on, amber while its lines are paused — and what it says) */, live: (r.querySelector('.live .sc')?.textContent || '').trim(), txt: r.textContent.replace(/\s+/g, ' ') } : null; });
  await p.goto('https://www.realapp.com/UsiWgaGame1'); await sleep(7000);
  let o = await look();
  check('to start with: live score 55-67, the live dot beside Game', /USI 55-67 WGA/.test(o.live) && o.dot === 'live · Game: on now', o);
  // Real's page goes quiet and the borrowed sign-in runs out; the game goes on
  expired = true; Object.assign(game, { awayTeamScore: 63, homeTeamScore: 74, timeRemainingMinutes: 3, timeRemainingSeconds: 27 });
  await sleep(2500);
  o = await look();
  check('a few seconds in: the panel keeps the last score it read, nothing is said yet', /USI 55-67 WGA/.test(o.live) && !/Live lines paused/.test(o.txt), o.live);
  await sleep(20000);
  o = await look();
  check('from the first live check that can\'t read the game: an amber dot, and a line saying the live lines are paused, since when, and what wakes Real\'s page', o.dot === 'amber · Game: paused' && /Live lines paused since \d{1,2}:\d{2}/.test(o.txt) && /Real hasn't renewed this page's sign-in/.test(o.txt) && /Tap Real's Feed or Game tab, or leave this browser tab and come back, and they go on by themselves/.test(o.txt), { dot: o.dot, line: (o.txt.match(/Live lines paused[^.]*\./) || [''])[0] });
  check('…and the score shown is still the last one read (55-67), not passed off as live', /USI 55-67 WGA/.test(o.live), o.live);
  // Real's page asks for something (you click its Game tab): the sign-in is back, and the panel catches up right away
  expired = false; const t0 = Date.now(), n0 = lights.length;
  await p.evaluate(() => window.appFetch('https://web.realapp.com/games/777/sport/ncaam/feed', { headers: { 'real-request-token': 't' + Date.now() } }));
  await sleep(1800);
  o = await look();
  const first = lights.slice(n0)[0];
  check('the moment Real\'s page asks for something, the panel catches up (no waiting for the next minute\'s check)', !!first && first - t0 < 1600 && /USI 63-74 WGA/.test(o.live) && !/Live lines paused/.test(o.txt) && o.dot === 'live · Game: on now', { afterMs: first ? first - t0 : null, live: o.live, dot: o.dot });
  const calls = await p.evaluate(() => window.__calls);
  check('no Claude call from any of this', calls === 0, calls);
  console.log(`Real methods: ${[...methods].join(',')} · non-GET: ${[...methods].filter(m => m !== 'GET').length}`);
  console.log('errors ' + JSON.stringify(errs));
  console.log(`${checks} checks, ${wrong} wrong`);
  await b.close();
  if (wrong || errs.length) process.exitCode = 1;
})();
