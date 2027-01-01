// 1.38 review, in a browser: two rows in the tray (a reading ended off screen, another under way); a real click on the one under way's
// game name takes its row away under the pointer — Chrome sends no pointerout for a node taken away, so a hover flag alone stayed true and
// the tray never folded again. The fold reads the hover as it is (trayHovered): the pointer away, it folds by itself.
const puppeteer = require('puppeteer');
const fs = require('fs');
const script = fs.readFileSync(require('path').join(__dirname, '..', 'real-predictor.user.js'), 'utf8').replace('saver: true }', 'saver: false, onStats: false }').replace('const GAME_VIEW = false;', 'const GAME_VIEW = true;')
  .replace('}, 36000);', '}, 2500);').replace("attachShadow({ mode: 'closed' })", "attachShadow({ mode: 'open' })");
const now = Date.now(), BOS = { id: 5, key: 'BOS', name: 'Celtics' }, DAL = { id: 6, key: 'DAL', name: 'Mavericks' };
const LAL = { id: 9, key: 'LAL', name: 'Lakers' }, DEN = { id: 10, key: 'DEN', name: 'Nuggets' }; // (1.51: the panel always stays on screen — a reading is off screen once another game is, so the tests leave for LAL @ DEN, held: it reads nothing)
const game79 = () => ({ id: 79, sport: 'nba', season: 2026, status: 'scheduled', isClosed: false, awayTeamId: 9, homeTeamId: 10, awayTeam: LAL, homeTeam: DEN, dateTime: new Date(now + 3 * 3600e3).toISOString(), period: 0, awayTeamScore: 0, homeTeamScore: 0 });
const NYK = { id: 7, key: 'NYK', name: 'Knicks' }, MIA = { id: 8, key: 'MIA', name: 'Heat' };
const game78 = () => ({ id: 78, sport: 'nba', season: 2026, status: 'scheduled', isClosed: false, awayTeamId: 7, homeTeamId: 8, awayTeam: NYK, homeTeam: MIA, dateTime: new Date(now + 3 * 3600e3).toISOString(), period: 0, awayTeamScore: 0, homeTeamScore: 0 });
const game = () => ({ id: 77, sport: 'nba', season: 2026, status: 'scheduled', isClosed: false, awayTeamId: 5, homeTeamId: 6, awayTeam: BOS, homeTeam: DAL, dateTime: new Date(now + 3 * 3600e3).toISOString(), period: 0, awayTeamScore: 0, homeTeamScore: 0 });
const news = { v: 1, items: [{ k: 'nba:88', sport: 'nba', id: '88', label: 'NYK @ MIA', upd: now - 20000, at: now - 20000, kind: 'settled', final: { away: 100, home: 98 }, slots: { pre: { w: 3, l: 1, live: false, half: false, box: 1 } }, wait: 1 }] };
const store = { settings: { apiKey: 'sk-ant-test', model: 'claude-sonnet-5-5', auto: true, deep: false, dailyBudget: 30, open: true, pinned: false, minConf: 60 }, gradedNews: news, holdGames: { 'nba:79': now } };
const page = `<!doctype html><html><head><title>Celtics vs Mavericks | Real Sports App</title></head><body style="background:#000;color:#ddd"><h1>Game</h1><script>
const appFetch = window.fetch; window.__appFetch = appFetch; setTimeout(() => appFetch('https://web.realapp.com/games/' + (/78/.test(location.pathname) ? 78 : 77) + '/sport/nba/feed', { headers: { 'real-request-token': 't' + Date.now() } }), 300);
setInterval(() => appFetch('https://web.realapp.com/livefeed/all/feed', { headers: { 'real-request-token': 't' + Date.now() } }), 2000);</script></body></html>`;
let checks = 0, wrong = 0;
const check = (what, ok, got) => { checks++; if (!ok) wrong++; console.log(`${ok ? 'ok   ' : 'WRONG'} ${what}${got !== undefined ? ` → ${typeof got === 'string' ? got : JSON.stringify(got)}` : ''}`); };
const sleep = ms => new Promise(r => setTimeout(r, ms));
(async () => {
  const b = await puppeteer.launch({ args: ['--no-sandbox'] });
  const errs = [], methods = new Set(), held = [], held78 = [];
  const pg = await b.newPage(); await pg.setViewport({ width: 1400, height: 1000 });
  pg.on('pageerror', e => errs.push(String(e)));
  await pg.setRequestInterception(true);
  pg.on('request', r => { const u = r.url();
    if (u.startsWith('https://www.realapp.com/')) return r.respond({ contentType: 'text/html', body: page });
    if (u.startsWith('https://web.realapp.com/')) { const cors = { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*' };
      if (r.method() === 'OPTIONS') return r.respond({ status: 204, headers: cors, body: '' }); methods.add(r.method());
      const path = u.split('?')[0]; let body = {};
      if (/\/games\/77\/sport\/nba\/light$/.test(path)) body = { game: game() }; else if (/\/games\/79\/sport\/nba\/light$/.test(path)) body = { game: game79() }; else if (/\/teams\/9\/sport\/nba$/.test(path)) body = { team: LAL }; else if (/\/teams\/10\/sport\/nba$/.test(path)) body = { team: DEN }; else if (/\/games\/78\/sport\/nba\/light$/.test(path)) body = { game: game78() }; else if (/\/teams\/7\/sport\/nba$/.test(path)) body = { team: NYK }; else if (/\/teams\/8\/sport\/nba$/.test(path)) body = { team: MIA };
      else if (/\/teams\/5\/sport\/nba$/.test(path)) body = { team: BOS }; else if (/\/teams\/6\/sport\/nba$/.test(path)) body = { team: DAL };
      const answer = () => r.respond({ contentType: 'application/json', headers: cors, body: JSON.stringify(body) });
      if (/\/games\/77\/sport\/nba\/players$/.test(path)) { held.push(answer); return; } if (/\/games\/78\/sport\/nba\/players$/.test(path)) { held78.push(answer); return; } // (the reading's gathering waits here until the end)
      return answer(); }
    return r.continue(); });
  await pg.evaluateOnNewDocument(`window.__store=${JSON.stringify(store)};
    window.GM_getValue=k=>window.__store[k]===undefined?undefined:JSON.parse(JSON.stringify(window.__store[k])); window.GM_setValue=(k,v)=>{window.__store[k]=JSON.parse(JSON.stringify(v))}; window.GM_deleteValue=k=>{delete window.__store[k]};
    window.unsafeWindow=window; window.GM_listValues=()=>Object.keys(window.__store); window.GM_setClipboard=()=>{}; window.GM_info={script:{version:'1.30.0'}}; window.__calls=0;
    window.GM_xmlhttpRequest=o=>{if(['api-web.nhle.com','site.api.espn.com','cdn.nba.com'].some(h=>String(o.url).startsWith('https://'+h+'/'))){setTimeout(()=>o.onerror&&o.onerror({status:0}),5);return {abort(){}};} window.__calls++; setTimeout(()=>o.onload({status:500,responseText:'{}'}),10); return {abort(){}};};`);
  await pg.evaluateOnNewDocument(script);
  await pg.goto('https://www.realapp.com/NykMiaGame78');


  const tray = () => pg.evaluate(() => { const h = document.getElementById('real-predictor-tray'), r = h && h.shadowRoot; if (!r) return null;
    return { fold: !!r.querySelector('.tr.fold'), rows: r.querySelectorAll('.rw').length, txt: r.querySelector('.tw').textContent.replace(/\s+/g, ' ').trim() }; });
  for (let i = 0; i < 60 && !held78.length; i++) await sleep(250);
  check('NYK @ MIA\'s pre-game reading starts gathering', held78.length > 0, held78.length);
  await pg.evaluate(() => { history.pushState({}, '', '/LalDenGame79'); window.__appFetch('https://web.realapp.com/games/79/sport/nba/feed', { headers: { 'real-request-token': 't' + Date.now() } }); });
  await sleep(1500);
  for (const a of held78.splice(0)) a();
  let t = null; for (let i = 0; i < 240 && !(t && /finished/.test(t.txt)); i++) { await sleep(250); t = await tray(); }
  check('…its game left, it ends off screen: the tray lists it as finished', !!t && /finished/.test(t.txt), t);
  await pg.evaluate(() => { history.pushState({}, '', '/BosDalGame77'); window.__appFetch('https://web.realapp.com/games/77/sport/nba/feed', { headers: { 'real-request-token': 't' + Date.now() } }); });
  for (let i = 0; i < 80 && !held.length; i++) await sleep(250);
  check('BOS @ DAL\'s reading starts gathering', held.length > 0, held.length);
  await pg.evaluate(() => { history.pushState({}, '', '/LalDenGame79'); window.__appFetch('https://web.realapp.com/games/79/sport/nba/feed', { headers: { 'real-request-token': 't' + Date.now() } }); });
  t = null; for (let i = 0; i < 40 && !(t && t.rows === 2); i++) { await sleep(250); t = await tray(); }
  check('two rows in the tray: NYK @ MIA\'s reading ended off screen, BOS @ DAL\'s under way', !!t && t.rows === 2, t);
  await pg.evaluate(() => { document.addEventListener('click', e => { if (e.composedPath().some(x => x && x.classList && x.classList.contains('g'))) { e.preventDefault(); window.__opened = (window.__opened || 0) + 1; } }, true); });
  const link = await pg.evaluateHandle(() => document.getElementById('real-predictor-tray').shadowRoot.querySelector('a.g[data-k]'));
  await link.click(); await sleep(500); t = await tray();
  check('a real click on BOS @ DAL\'s name: its row goes, the other stays (the tray shorter under the pointer)', !!t && t.rows === 1 && !/BOS @ DAL/.test(t.txt), t);
  await pg.mouse.move(950, 350); await sleep(300); await pg.mouse.move(1000, 400);
  let f = null; for (let i = 0; i < 48 && !(f && f.fold); i++) { await sleep(250); f = await tray(); }
  check('1.38 review: the pointer away, the tray still folds by itself (a row taken away under it sends no pointerout — the fold reads the hover as it is)', !!f && f.fold, f);
  for (const a of held.splice(0)) a();
  await sleep(500);
  const calls = await pg.evaluate(() => window.__calls);
  check('GET only to Real (Claude is asked only by the readings themselves: NYK @ MIA\'s answers 500 on purpose and is tried again, as a pre-game reading is)', [...methods].every(m => m === 'GET'), { calls, methods: [...methods] });
  check('no page errors', errs.length === 0, errs);
  await b.close();
  console.log('errors', JSON.stringify(errs));
  console.log(`${checks} checks, ${wrong} wrong`);
  process.exit(wrong ? 1 : 0);
})();
