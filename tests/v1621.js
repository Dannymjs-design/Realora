// 1.62.1, in a browser: the button on every Real page (the user sent a recording of Real's home page on his phone with no panel: "yes add
// the button"). On a phone (iPhone 13, emulated), nothing read yet in this browser:
//   - Real's home page: the panel folded to its head in the corner, "Realora" — no game, no request of its own // (1.81.0: the owner: "change panel name to Realora")
//   - tapped: Stats; ⚙ opens the settings with the key field
//   - folded again; then a game page: the game opens on the whole screen
//   - back on the home page: the button again, folded
//   - a desktop (a mouse, wide), the home page: the panel with Stats, as he left it
//   - GET only to Real, nothing asked of Claude, no page error
const puppeteer = require('puppeteer');
const fs = require('fs');
const script = fs.readFileSync(require('path').join(__dirname, '..', 'real-predictor.user.js'), 'utf8').replace('saver: true }', 'saver: false }').replace("attachShadow({ mode: 'closed' })", "attachShadow({ mode: 'open' })");
const now = Date.now(), FUL = { id: 13, key: 'FUL', name: 'Fulham' }, TOT = { id: 11, key: 'TOT', name: 'Tottenham' };
const game = { id: 555, sport: 'soccer', season: 2026, status: 'inprogress', awayTeamId: 13, homeTeamId: 11, awayTeam: FUL, homeTeam: TOT, dateTime: new Date(now - 32 * 60000).toISOString(), period: 1, periodName: '1st', timeRemainingMinutes: 30, timeRemainingSeconds: 0, awayTeamScore: 0, homeTeamScore: 0, isClosed: false, gameEndDateTime: null };
const T = (market, pick, confidence, team = 'game', counts = 'score') => ({ market, pick, confidence, team, counts, reason: 'r '.repeat(40), against: 'a' });
const picks = [T('Total Goals', 'Under 2.5', 66), T('Double Chance', 'TOT or Draw', 70, 'TOT')];
for (let i = 0; i < 14; i++) picks.push(T(`Corners ${i}`, `Over ${i + 3}.5`, 61 + (i % 9), 'game', 'corners'));
const rec = { at: now - 3 * 3600e3, ver: '1.61.0', start: game.dateTime, kind: 'pre', label: 'FUL @ TOT', sport: 'soccer', bar: 60, tb: 85, frac: 1, fracRaw: 1, live: null, names: { a: ['FUL', 'Fulham'], h: ['TOT', 'Tottenham'] },
  pred: { summary: 'Few goals. '.repeat(30), winner: { team: 'TOT', win_probability: 40 }, projected_points: { away: 1.2, home: 1.3 }, period_points: [{ period: 'H1', away: 0.5, home: 0.55 }, { period: 'H2', away: 0.7, home: 0.75 }],
    team_picks: picks, player_props: [], player_projections: [], key_factors: ['k'], risks: ['r'], poll_picks: [], team_stats: [], market_reads: [] } };
const store0 = { settings: { apiKey: 'sk-ant-test', model: 'claude-sonnet-5-5', auto: true, dailyBudget: 30, open: true, pinned: true, minConf: 60, totalsHigh: true, liveBoard: false, panelPos: { x: 600, y: 300 } }, 'pred:soccer:555': rec, holdGames: { 'soccer:555': now } };
const page = `<!doctype html><html><head><meta name="viewport" content="width=device-width, initial-scale=1.0, user-scalable=no" /><title>Real Sports App</title></head><body style="background:#000;color:#ddd"><h1>Real</h1><script>
if (location.pathname === '/FulTotGame') document.title = 'Fulham vs Tottenham | Real Sports App';
const appFetch=window.fetch; if (location.pathname === '/FulTotGame') setTimeout(()=>appFetch('https://web.realapp.com/games/555/sport/soccer/feed',{headers:{'real-request-token':'t'+Date.now()}}),300); setInterval(()=>appFetch('https://web.realapp.com/livefeed/all/feed',{headers:{'real-request-token':'t'+Date.now()}}),2000);</script></body></html>`;
const store = { settings: { open: true } }; // a new phone: no key, nothing read
let checks = 0, wrong = 0;
const check = (what, ok, got) => { checks++; if (!ok) wrong++; console.log(`${ok ? 'ok   ' : 'WRONG'} ${what}${got !== undefined && !ok ? ` → ${typeof got === 'string' ? got : JSON.stringify(got)}` : ''}`); };
const sleep = ms => new Promise(r => setTimeout(r, ms));
(async () => {
  const b = await puppeteer.launch({ args: ['--no-sandbox'] });
  const errs = [], methods = new Set(); let ownReads = 0;
  const pg = await b.newPage(); await pg.emulate(puppeteer.KnownDevices['iPhone 13']);
  pg.on('pageerror', e => errs.push(String(e)));
  await pg.setRequestInterception(true);
  pg.on('request', r => {
    const u = r.url();
    if (u.startsWith('https://www.realapp.com/')) return r.respond({ contentType: 'text/html', body: page });
    if (u.startsWith('https://web.realapp.com/')) {
      const cors = { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*' };
      if (r.method() === 'OPTIONS') return r.respond({ status: 204, headers: cors, body: '' });
      methods.add(r.method());
      const path = u.split('?')[0]; let body = {};
      if (/\/light/.test(path)) body = { game };
      else if (/\/feed$/.test(path)) body = { game };
      else if (/\/games\/555\/sport\/soccer\/stats$/.test(path)) body = { gameBoxScore: { periods: [{ awayTeamScore: 0, homeTeamScore: 0 }], teamBoxScores: [] }, playerBoxScores: [] };
      return r.respond({ contentType: 'application/json', headers: cors, body: JSON.stringify(body) });
    }
    return r.continue();
  });
  await pg.evaluateOnNewDocument(`window.__store=JSON.parse(sessionStorage.getItem('gm')||${JSON.stringify(JSON.stringify(store))});
    window.GM_getValue=k=>window.__store[k]; window.GM_setValue=(k,v)=>{window.__store[k]=v;sessionStorage.setItem('gm',JSON.stringify(window.__store))};
    window.unsafeWindow=window; window.GM_listValues=()=>Object.keys(window.__store); window.GM_deleteValue=k=>{delete window.__store[k]}; window.__claude=0;
    window.GM_xmlhttpRequest=o=>{ if(/anthropic/.test(String(o.url))) window.__claude++; setTimeout(()=>o.onerror&&o.onerror({status:0}),5); return {abort(){}}; };`);
  await pg.evaluateOnNewDocument(script);
  const txt = () => pg.evaluate(() => { const h = document.getElementById('real-predictor'); return h && h.shadowRoot ? h.shadowRoot.textContent.replace(/\s+/g, ' ') : ''; }).catch(() => '');
  const geo = () => pg.evaluate(() => {
    const h = document.getElementById('real-predictor'); if (!h || !document.documentElement.contains(h)) return null;
    const r = h.shadowRoot, w = r.querySelector('.wrap'), bd = r.querySelector('.body');
    const R = e => { const x = e.getBoundingClientRect(); return { l: Math.round(x.left), t: Math.round(x.top), w: Math.round(x.width), h: Math.round(x.height), b: Math.round(x.bottom), r: Math.round(x.right) }; };
    return { W: innerWidth, H: innerHeight, cls: w.className, wrap: R(w), bodyOn: bd.style.display !== 'none', head: (r.querySelector('.head .icb') ? r.querySelector('.head .icb').getAttribute('aria-label') + ' ' : '') + r.querySelector('.head').textContent.replace(/\s+/g, ' ') } /* (1.81.0: a picture, its name read out) */;
  }).catch(() => null);
  const on = () => pg.evaluate(() => { const r = document.getElementById('real-predictor').shadowRoot, n = r.querySelector('.nvw.on b'); return n ? n.textContent : ''; }).catch(() => '');
  const tapHead = () => pg.evaluate(() => document.getElementById('real-predictor').shadowRoot.querySelector('.head b').click());
  const waitFor = async (fn, ms = 15000) => { const t = Date.now(); for (;;) { const v = await fn(); if (v || Date.now() - t > ms) return v; await sleep(300); } };
  await pg.goto('https://www.realapp.com/');
  let g = await waitFor(geo, 8000);
  check('Real\'s home page on a phone, nothing read: the panel is there, folded to its head in the corner', g && /\bph\b/.test(g.cls) && /\bshut\b/.test(g.cls) && !g.bodyOn && g.wrap.b === g.H - 64 /* (1.81.0: the round button above Real's own bar) */ && g.wrap.r <= g.W - 8 && g.wrap.h < 70, g);
  check('…named "Realora"', g && /Realora/.test(g.head), g && g.head); // (1.81.0: the owner: "change panel name to Realora")
  await sleep(2500);
  check('…still there a moment later (it no longer comes and goes)', !!(await geo()));
  await tapHead(); await sleep(500);
  g = await geo(); let t = await txt();
  check('tapped: the whole screen, Stats (1.99.0: how to get a reading, before)', g && /\bph\b/.test(g.cls) && !/\bshut\b/.test(g.cls) && g.wrap.t === 0 && g.wrap.w === g.W && (await on()) === 'Stats', { g, on: await on() });
  await pg.evaluate(() => document.getElementById('real-predictor').shadowRoot.querySelector('[data-act="nvSet"]').click()); await sleep(500);
  const keyField = await pg.evaluate(() => !!document.getElementById('real-predictor').shadowRoot.querySelector('input[data-set="apiKey"]'));
  check('⚙ opens the settings with the API key field', keyField);
  await pg.evaluate(() => { const r = document.getElementById('real-predictor').shadowRoot; const i = r.querySelector('input[data-set="apiKey"]'); i.value = 'sk-ant-test'; i.dispatchEvent(new Event('change', { bubbles: true })); });
  await sleep(300);
  check('…a key typed there is kept', (await pg.evaluate(() => window.__store.settings.apiKey)) === 'sk-ant-test');
  // a game page
  await pg.goto('https://www.realapp.com/FulTotGame');
  await waitFor(async () => /FUL|Fulham|TOT/.test(await txt()), 20000);
  await sleep(800);
  g = await geo(); t = await txt();
  check('a game page: the game opens on the whole screen', g && /\bph\b/.test(g.cls) && !/\bshut\b/.test(g.cls) && g.bodyOn && g.wrap.t === 0 && (await on()) === 'Stats', { g, on: await on() });
  await sleep(1500);
  // back on the home page, the game left (no reading made: the stand-in Claude never answers)
  await pg.goto('https://www.realapp.com/');
  g = await waitFor(geo, 8000); await sleep(1200); g = await geo();
  check('back on the home page: the button again, folded', g && /\bshut\b/.test(g.cls) && /Realora/.test(g.head), g); // (1.81.0: the owner: "change panel name to Realora")
  // a desktop
  await pg.setViewport({ width: 1300, height: 900, isMobile: false, hasTouch: false, deviceScaleFactor: 1 });
  await sleep(2500);
  g = await geo();
  check('a desktop (a mouse, wide), a page with no game: Stats stands there as he left it (1.99.0: no panel, before)', g && !/\bph\b/.test(g.cls) && g.bodyOn && g.wrap.b <= g.H && (await on()) === 'Stats', g);
  check('nothing asked of Claude, GET only to Real, no page error', (await pg.evaluate(() => window.__claude)) === 0 && [...methods].every(m => m === 'GET') && !errs.length, { claude: await pg.evaluate(() => window.__claude), methods: [...methods], errs });
  console.log(`errors ${JSON.stringify(errs)} · Real methods ${JSON.stringify([...methods])}`);
  console.log(`${checks} checks, ${wrong} wrong`);
  await b.close();
  process.exit(wrong || errs.length ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
