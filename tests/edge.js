// 1.26, in a browser: a reading made on a live game goes to the user's Edge as its summary, once, after it is saved — and nothing else
// does. IND @ CLE, live in the 2nd quarter, with an Edge key in ⚙. Checks: the reading is saved and shown as before; then ONE request to
// the Edge address's Realora route, no cookies, only the content type and the Edge key in its headers (never the API key), carrying the
// summary (the game, the in-game slot, the score it was read at, the projected score, the winner and its chance) and nothing of the
// briefing or the picks; ⚙ says when it was sent; Real is asked with GET only. A second tab with no key sends nothing.
const puppeteer = require('puppeteer');
const fs = require('fs');
const script = fs.readFileSync(require('path').join(__dirname, '..', 'real-predictor.user.js'), 'utf8').replace('saver: true }', 'saver: false, onStats: false }').replace('const GAME_VIEW = false;', 'const GAME_VIEW = true;')
  .replace('}, 36000);', '}, 4000);').replace('Date.now() - lastLiveCheck < 69000', 'Date.now() - lastLiveCheck < 3000').replace('Date.now() - lastAutoRun < 180000', 'Date.now() - lastAutoRun < 3000').replace("attachShadow({ mode: 'closed' })", "attachShadow({ mode: 'open' })");
const KEY = 'rk_' + 'Zx9_Yw8-Vu7'.repeat(4).slice(0, 43);
const read = { summary: 'a reading that must not leave the panel', winner: { team: 'CLE', win_probability: 76, projected_score: 'IND 104 - CLE 118' }, projected_points: { away: 104, home: 118 },
  team_picks: [{ market: 'Spread', pick: 'CLE -7.5', confidence: 66, team: 'CLE', counts: 'score', reason: 'r', against: 'a', risk: 'GAME SCRIPT: r', risk_clear: 70 }],
  player_props: [], player_projections: [], key_factors: ['k'], risks: ['r'], poll_picks: [], period_points: [], team_stats: [], market_reads: [] };
const T = { 1: { id: 1, key: 'IND', name: 'Pacers' }, 2: { id: 2, key: 'CLE', name: 'Cavaliers' } };
const game = { id: 77, sport: 'nba', season: 2026, status: 'inprogress', awayTeamId: 1, homeTeamId: 2, awayTeam: T[1], homeTeam: T[2], dateTime: new Date(Date.now() - 50 * 60000).toISOString(), period: 2, periodName: '2nd', timeRemainingMinutes: 10, timeRemainingSeconds: 32, awayTeamScore: 22, homeTeamScore: 33, isClosed: false, gameEndDateTime: null };
const sv = o => Object.entries(o).map(([label, value]) => ({ label, value }));
const box = { playerBoxScores: [{ teamId: 1, playerId: 11, player: { firstName: 'Pascal', lastName: 'Siakam' }, statValues: sv({ min: 15, pts: 11 }) }, { teamId: 2, playerId: 21, player: { firstName: 'Jarrett', lastName: 'Allen' }, statValues: sv({ min: 14, pts: 8 }) }],
  gameBoxScore: { periods: [{ label: '1st', awayTeamScore: 20, homeTeamScore: 31 }], teamBoxScores: [] } };
const page = `<!doctype html><html><head><title>Pacers vs Cavaliers | Real Sports App</title></head><body style="background:#000;color:#ddd"><h1>Game</h1><script>
const appFetch=window.fetch; setTimeout(()=>appFetch('https://web.realapp.com/games/77/sport/nba/feed',{headers:{'real-request-token':'t'+Date.now()}}),300); setInterval(()=>appFetch('https://web.realapp.com/livefeed/all/feed',{headers:{'real-request-token':'t'+Date.now()}}),2000);</script></body></html>`;
let checks = 0, wrong = 0;
const check = (what, ok, got) => { checks++; if (!ok) wrong++; console.log(`${ok ? 'ok   ' : 'WRONG'} ${what}${got !== undefined ? ` → ${typeof got === 'string' ? got : JSON.stringify(got)}` : ''}`); };
const sleep = ms => new Promise(r => setTimeout(r, ms));

async function tab(b, store, errs, methods) {
  const p = await b.newPage(); await p.setViewport({ width: 1400, height: 1300 });
  p.on('pageerror', e => errs.push(String(e)));
  await p.setRequestInterception(true);
  p.on('request', r => { const u = r.url();
    if (u.startsWith('https://www.realapp.com/')) return r.respond({ contentType: 'text/html', body: page });
    if (u.startsWith('https://web.realapp.com/')) { const cors = { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*' };
      if (r.method() === 'OPTIONS') return r.respond({ status: 204, headers: cors, body: '' }); methods.add(r.method());
      const path = u.split('?')[0]; let body = {};
      if (/\/games\/77\/sport\/nba\/light$/.test(path)) body = { game };
      else if (/\/games\/77\/sport\/nba\/stats$/.test(path)) body = box;
      else if (/\/games\/77\/sport\/nba\/players$/.test(path)) body = { players: [{ id: 11, teamId: 1, firstName: 'Pascal', lastName: 'Siakam', position: 'F', team: T[1] }, { id: 21, teamId: 2, firstName: 'Jarrett', lastName: 'Allen', position: 'C', team: T[2] }] };
      return r.respond({ contentType: 'application/json', headers: cors, body: JSON.stringify(body) }); }
    return r.continue(); });
  // GM_xmlhttpRequest: Anthropic answers with the reading; any other address is recorded (the URL, the headers, whether cookies would go, the body) and answered 200.
  await p.evaluateOnNewDocument(`window.__store=${JSON.stringify(store)};
    window.GM_getValue=k=>window.__store[k]===undefined?undefined:JSON.parse(JSON.stringify(window.__store[k])); window.GM_setValue=(k,v)=>{window.__store[k]=JSON.parse(JSON.stringify(v))}; window.GM_deleteValue=k=>{delete window.__store[k]};
    window.unsafeWindow=window; window.GM_listValues=()=>Object.keys(window.__store); window.GM_setClipboard=()=>{}; window.GM_info={script:{version:'1.25.0'}}; window.__calls=0; window.__other=[];
    window.GM_xmlhttpRequest=o=>{ if(['api-web.nhle.com','site.api.espn.com','cdn.nba.com'].some(h=>String(o.url).startsWith('https://'+h+'/'))){setTimeout(()=>o.onerror&&o.onerror({status:0}),5);return {abort(){}};} /* 1.29: the outside scoreboards (the live clock) answer nothing here */ if(String(o.url).startsWith('https://api.anthropic.com/')){ window.__calls++; setTimeout(()=>o.onload({status:200,responseText:JSON.stringify({stop_reason:'end_turn',usage:{input_tokens:20000,output_tokens:5000},content:[{type:'text',text:JSON.stringify(READ)}]})}),800); return; }
      window.__other.push({ method:o.method, url:o.url, headers:o.headers, anonymous:o.anonymous, data:o.data, at:Date.now(), saved:!!(window.__store['pred:nba:77:live']||window.__store['pred:nba:77']) }); setTimeout(()=>o.onload({status:200,responseText:'{"ok":true}'}),200); };`.replace('READ', JSON.stringify(read)));
  await p.evaluateOnNewDocument(script);
  await p.goto('https://www.realapp.com/IndCleGame1');
  const t0 = Date.now();
  while (Date.now() - t0 < 120000) { const saved = await p.evaluate(() => !!window.__store['pred:nba:77:live'] || !!window.__store['pred:nba:77']); if (saved) break; await sleep(500); }
  await sleep(1500);
  return p;
}

(async () => {
  const b = await puppeteer.launch({ args: ['--no-sandbox'] });
  const errs = [], methods = new Set();
  const settings = { apiKey: 'sk-ant-test-NEVER-TO-EDGE', model: 'claude-sonnet-5-5', auto: true, dailyBudget: 30, open: true, pinned: true, minConf: 60 };
  const p = await tab(b, { settings, edge: { key: KEY } }, errs, methods);
  const saved = await p.evaluate(() => window.__store['pred:nba:77:live'] || window.__store['pred:nba:77']);
  const other = await p.evaluate(() => window.__other.filter(o => !/\/api\/realora\/(?:saved|changes)$/.test(o.url))); // (1.84.64: his Saved list goes there too — tests/v240_saved_sync_unit.js; 1.92.0: which stat changes Edge saw is asked there — tests/v268_edge_changes_unit.js)
  check('the reading is made and saved as before', !!saved && saved.kind === 'live' && saved.pred?.projected_points?.home === 118, saved && saved.kind);
  check('then one request to the Edge address\'s Realora route, made after the reading was saved', other.length === 1 && other[0].method === 'POST' && other[0].url === 'https://edgehq.up.railway.app/api/realora/readings' && other[0].saved === true, other.map(o => `${o.method} ${o.url}`));
  const o = other[0] || {}, body = (() => { try { return JSON.parse(o.data); } catch { return {}; } })();
  check('…no cookies, and only the content type and the Edge key in its headers — never the API key',
    o.anonymous === true && JSON.stringify(Object.keys(o.headers || {}).sort()) === '["content-type","x-realora-key"]' && o.headers['x-realora-key'] === KEY && !String(o.data).includes('sk-ant'), o.headers);
  check('…its body: the game, the in-game slot and the score it was read at, the projected score, the winner and its chance',
    body.sport === 'nba' && body.gameId === '77' && body.slot === 'live' && body.live?.away === saved?.live?.away && body.live?.home === saved?.live?.home && body.away?.proj === 104 && body.home?.proj === 118
    && JSON.stringify(body.winner) === '{"side":"home","chance":76}' && body.away?.names?.includes('IND') && body.home?.names?.includes('CLE') && body.ver === '1.25.0', body);
  check('…and nothing of the briefing, the reading\'s words or the picks', !/must not leave|GAME SCRIPT|CLE -7.5|LIVE NOW|team_picks/.test(String(o.data)), String(o.data).slice(0, 120));
  const s = await p.evaluate(() => { const r = document.getElementById('real-predictor').shadowRoot; r.querySelector('[data-act="settings"]')?.click(); return new Promise(res => setTimeout(() => res(r.textContent.replace(/\s+/g, ' ')), 300)); });
  check('⚙ says when it was sent, shows the key\'s last four only, and never the whole key', /Edge: sent \d{1,2}:\d{2}/.test(s) && !s.includes(KEY) && (await p.evaluate(() => document.getElementById('real-predictor').shadowRoot.innerHTML)).includes(`…${KEY.slice(-4)}`), (s.match(/Edge: [^·]{0,40}/) || [''])[0]);
  await p.close();
  // A tab with no Edge key: the same reading, and nothing goes to Edge.
  const p2 = await tab(b, { settings }, errs, methods);
  const other2 = await p2.evaluate(() => window.__other), saved2 = await p2.evaluate(() => !!(window.__store['pred:nba:77:live'] || window.__store['pred:nba:77']));
  check('with no Edge key the reading is made and nothing is sent anywhere but Anthropic', saved2 && other2.length === 0, other2.length);
  console.log(`Real methods: ${[...methods].join(',')} · non-GET: ${[...methods].filter(m => m !== 'GET').length}`);
  check('only GETs went to Real', [...methods].every(m => m === 'GET'), [...methods]);
  console.log('errors', JSON.stringify(errs));
  console.log(`${checks} checks, ${wrong} wrong`);
  await b.close();
  if (wrong || errs.length) process.exitCode = 1;
})();
