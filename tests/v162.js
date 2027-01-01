// 1.62, in a browser: the phone layout. A soccer game in play (FUL @ TOT, 0-0 at 30'), its pre-game reading saved and held (nothing is
// asked of Claude), on a phone (iPhone 13, emulated):
//   - the panel fills the screen, its list scrolls under the head and the tabs stay on top while it scrolls
//   - a tap on its head folds it to a round 48 px button above Real's own bar (no list; 1.81.0), another opens it again; the head never drags it
//   - its fields are 16 px (a phone zooms the page in on a smaller one); the second panel's ⧉ is not offered
//   - ⚙ "Phone layout": Never → the desktop panel at once; Always → the phone layout again; Automatic on a wide window → the desktop panel,
//     and narrowing the window → the phone layout
//   - folded and reloaded on the game: it opens (a game you go to opens on a phone)
//   - GET only to Real, nothing asked of Claude, no page error
const puppeteer = require('puppeteer');
const fs = require('fs');
const script = fs.readFileSync(require('path').join(__dirname, '..', 'real-predictor.user.js'), 'utf8').replace('saver: true }', 'saver: false, onStats: false }').replace('const GAME_VIEW = false;', 'const GAME_VIEW = true;').replace("attachShadow({ mode: 'closed' })", "attachShadow({ mode: 'open' })");
const now = Date.now(), FUL = { id: 13, key: 'FUL', name: 'Fulham' }, TOT = { id: 11, key: 'TOT', name: 'Tottenham' };
const game = { id: 555, sport: 'soccer', season: 2026, status: 'inprogress', awayTeamId: 13, homeTeamId: 11, awayTeam: FUL, homeTeam: TOT, dateTime: new Date(now - 32 * 60000).toISOString(), period: 1, periodName: '1st', timeRemainingMinutes: 30, timeRemainingSeconds: 0, awayTeamScore: 0, homeTeamScore: 0, isClosed: false, gameEndDateTime: null };
const T = (market, pick, confidence, team = 'game', counts = 'score') => ({ market, pick, confidence, team, counts, reason: 'r '.repeat(40), against: 'a' });
const picks = [T('Total Goals', 'Under 2.5', 66), T('Double Chance', 'TOT or Draw', 70, 'TOT')];
for (let i = 0; i < 14; i++) picks.push(T(`Corners ${i}`, `Over ${i + 3}.5`, 61 + (i % 9), 'game', 'corners'));
const rec = { at: now - 3 * 3600e3, ver: '1.61.0', start: game.dateTime, kind: 'pre', label: 'FUL @ TOT', sport: 'soccer', bar: 60, tb: 85, frac: 1, fracRaw: 1, live: null, names: { a: ['FUL', 'Fulham'], h: ['TOT', 'Tottenham'] },
  pred: { summary: 'Few goals. '.repeat(30), winner: { team: 'TOT', win_probability: 40 }, projected_points: { away: 1.2, home: 1.3 }, period_points: [{ period: 'H1', away: 0.5, home: 0.55 }, { period: 'H2', away: 0.7, home: 0.75 }],
    team_picks: picks, player_props: [], player_projections: [], key_factors: ['k'], risks: ['r'], poll_picks: [], team_stats: [], market_reads: [] } };
const store = { settings: { apiKey: 'sk-ant-test', model: 'claude-sonnet-5-5', auto: true, dailyBudget: 30, open: true, pinned: true, minConf: 60, totalsHigh: true, liveBoard: false, panelPos: { x: 600, y: 300 } }, 'pred:soccer:555': rec, holdGames: { 'soccer:555': now } };
const page = `<!doctype html><html><head><meta name="viewport" content="width=device-width, initial-scale=1.0, user-scalable=no" /><title>Fulham vs Tottenham | Real Sports App</title></head><body style="background:#000;color:#ddd"><h1>Game</h1><script>
const appFetch=window.fetch; setTimeout(()=>appFetch('https://web.realapp.com/games/555/sport/soccer/feed',{headers:{'real-request-token':'t'+Date.now()}}),300); setInterval(()=>appFetch('https://web.realapp.com/livefeed/all/feed',{headers:{'real-request-token':'t'+Date.now()}}),2000);</script></body></html>`;
let checks = 0, wrong = 0;
const check = (what, ok, got) => { checks++; if (!ok) wrong++; console.log(`${ok ? 'ok   ' : 'WRONG'} ${what}${got !== undefined && !ok ? ` → ${typeof got === 'string' ? got : JSON.stringify(got)}` : ''}`); };
const sleep = ms => new Promise(r => setTimeout(r, ms));
(async () => {
  const b = await puppeteer.launch({ args: ['--no-sandbox'] });
  const errs = [], methods = new Set();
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
  await pg.goto('https://www.realapp.com/FulTotGame');
  const txt = () => pg.evaluate(() => { const h = document.getElementById('real-predictor'); return h && h.shadowRoot ? h.shadowRoot.textContent.replace(/\s+/g, ' ') : ''; });
  const geo = () => pg.evaluate(() => {
    const r = document.getElementById('real-predictor').shadowRoot, w = r.querySelector('.wrap'), bd = r.querySelector('.body'), tb = r.querySelector('.body .tabs'), hd = r.querySelector('.head');
    const R = e => { if (!e) return null; const x = e.getBoundingClientRect(); return { l: Math.round(x.left), t: Math.round(x.top), w: Math.round(x.width), h: Math.round(x.height), b: Math.round(x.bottom), r: Math.round(x.right) }; };
    return { W: innerWidth, H: innerHeight, cls: w.className, wrap: R(w), body: R(bd), bodyOn: bd.style.display !== 'none', tabs: R(tb), head: R(hd), sh: bd.scrollHeight, ch: bd.clientHeight };
  });
  const t0 = Date.now(); while (!/Wait for the drop|Team picks/.test(await txt()) && Date.now() - t0 < 30000) await sleep(500);
  await sleep(800);
  let g = await geo();
  check('on a phone the panel takes the phone layout (Automatic)', /\bph\b/.test(g.cls) && !/\bshut\b/.test(g.cls), g.cls);
  check('…and fills the screen, whatever place was kept for it on a desktop', g.wrap.l === 0 && g.wrap.t === 0 && g.wrap.w === g.W && Math.abs(g.wrap.h - g.H) <= 1, g);
  check('…its list reaches the foot of the screen and scrolls', g.bodyOn && Math.abs(g.body.b - g.H) <= 1 && g.sh > g.ch, g);
  await pg.evaluate(() => { const bd = document.getElementById('real-predictor').shadowRoot.querySelector('.body'); bd.scrollTop = 600; });
  await sleep(300);
  g = await geo();
  if (process.env.SHOTDIR) await pg.screenshot({ path: `${process.env.SHOTDIR}/scrolled.png` });
  check('…and the tabs stay on top of the list while it scrolls', g.tabs && Math.abs(g.tabs.t - g.body.t) <= 1, g);
  const fs16 = await pg.evaluate(() => { const r = document.getElementById('real-predictor').shadowRoot, i = r.querySelector('input'); return i ? parseFloat(getComputedStyle(i).fontSize) : 0; });
  check('its fields are 16 px (a phone zooms in on smaller ones)', fs16 >= 16, fs16);
  const dup = await pg.evaluate(() => { const b = document.getElementById('real-predictor').shadowRoot.querySelector('[data-act="dup"]'); return b ? getComputedStyle(b).display : 'none'; });
  check('the second panel (⧉) is not offered on a phone', dup === 'none', dup);
  // a drag on the head never moves it
  const hd = g.head;
  await pg.touchscreen.touchStart(hd.l + 60, hd.t + 20); await pg.touchscreen.touchMove(hd.l + 60, hd.t + 220); await pg.touchscreen.touchEnd();
  await sleep(400);
  g = await geo();
  const pos = await pg.evaluate(() => (window.__store.settings || {}).panelPos);
  check('a drag on the head never moves it (and the desktop place is kept as it was)', g.wrap.t === 0 && g.wrap.l === 0 && pos && pos.x === 600 && pos.y === 300, { g: g.wrap, pos });
  // fold
  await pg.evaluate(() => { const r = document.getElementById('real-predictor').shadowRoot; r.querySelector('.head b').click(); });
  await sleep(500);
  g = await geo();
  if (process.env.SHOTDIR) await pg.screenshot({ path: `${process.env.SHOTDIR}/folded.png` });
  check('a tap on the head folds it to the round button above Real\'s own bar, no list (1.81.0: 48 px, 12 from the right, 64 from the foot)', /\bshut\b/.test(g.cls) && !g.bodyOn && g.wrap.w === 48 && g.wrap.h === 48 && g.wrap.r === g.W - 12 && g.wrap.b === g.H - 64, g);
  check('…kept folded in the settings', (await pg.evaluate(() => window.__store.settings.open)) === false);
  await pg.evaluate(() => { const r = document.getElementById('real-predictor').shadowRoot; r.querySelector('.head b').click(); });
  await sleep(500);
  g = await geo();
  check('another tap opens it on the whole screen again', /\bph\b/.test(g.cls) && !/\bshut\b/.test(g.cls) && g.wrap.t === 0 && g.wrap.w === g.W && g.bodyOn, g);
  // ⚙ Phone layout
  await pg.evaluate(() => { const r = document.getElementById('real-predictor').shadowRoot; const s = r.querySelector('[data-act="settings"]'); if (s) s.click(); });
  await sleep(500);
  const hasSel = await pg.evaluate(() => !!document.getElementById('real-predictor').shadowRoot.querySelector('select[data-set="phone"]'));
  check('⚙ has "Phone layout"', hasSel && /Phone layout/.test(await txt()));
  const setPhone = v => pg.evaluate(v => { const s = document.getElementById('real-predictor').shadowRoot.querySelector('select[data-set="phone"]'); s.value = v; s.dispatchEvent(new Event('change', { bubbles: true })); }, v);
  await setPhone('off'); await sleep(500);
  g = await geo();
  check('"Never": the desktop panel at once, at the place kept for it (kept whole on screen)', !/\bph\b/.test(g.cls) && g.wrap.w < g.W && g.wrap.t > 0 && (await pg.evaluate(() => window.__store.settings.phone)) === 'off', g);
  await setPhone('on'); await sleep(500);
  g = await geo();
  check('"Always": the phone layout again', /\bph\b/.test(g.cls) && g.wrap.t === 0 && g.wrap.w === g.W, g);
  await setPhone('auto'); await sleep(300);
  await pg.setViewport({ width: 1300, height: 900, isMobile: false, hasTouch: false, deviceScaleFactor: 1 }); // (a mouse: the page reloads)
  { const t1 = Date.now(); while (!/Team picks|Wait for the drop/.test(await txt().catch(() => '')) && Date.now() - t1 < 30000) await sleep(500); }
  await sleep(900);
  g = await geo();
  check('"Automatic" on a wide window: the desktop panel', !/\bph\b/.test(g.cls) && g.wrap.w <= 420 && g.wrap.w > 300, g);
  await pg.setViewport({ width: 600, height: 800, isMobile: false, hasTouch: false, deviceScaleFactor: 1 });
  await sleep(900);
  g = await geo();
  check('…a narrow window with a mouse keeps the desktop panel (1.62 review)', !/\bph\b/.test(g.cls) && g.wrap.w < g.W, g);
  await pg.setViewport({ width: 1300, height: 900, isMobile: true, hasTouch: true, deviceScaleFactor: 1 }); // (a touch screen: the page reloads)
  { const t1 = Date.now(); while (!/Team picks|Wait for the drop/.test(await txt().catch(() => '')) && Date.now() - t1 < 30000) await sleep(500); }
  await sleep(900);
  g = await geo();
  check('…a wide touch screen (a tablet on its side): the desktop panel', !/\bph\b/.test(g.cls) && g.wrap.w <= 420, g);
  await pg.setViewport({ width: 420, height: 800, isMobile: true, hasTouch: true, deviceScaleFactor: 1 });
  await sleep(900);
  g = await geo();
  check('…and narrowing the touch screen takes the phone layout', /\bph\b/.test(g.cls) && g.wrap.w === g.W && g.wrap.t === 0, g);
  // folded, then reloaded on the game: it opens
  await pg.emulate(puppeteer.KnownDevices['iPhone 13']); // (a change to a touch screen reloads the page)
  { const t1 = Date.now(); while (!/Team picks|Wait for the drop/.test(await txt().catch(() => '')) && Date.now() - t1 < 30000) await sleep(500); }
  await sleep(600);
  await pg.evaluate(() => { const r = document.getElementById('real-predictor').shadowRoot; r.querySelector('.head b').click(); });
  await sleep(400);
  check('folded before the reload', (await pg.evaluate(() => window.__store.settings.open)) === false);
  await pg.reload();
  { const t1 = Date.now(); while (!/Team picks|Wait for the drop/.test(await txt()) && Date.now() - t1 < 30000) await sleep(500); }
  await sleep(600);
  g = await geo();
  check('a game you go to opens on a phone (folded before)', /\bph\b/.test(g.cls) && !/\bshut\b/.test(g.cls) && g.bodyOn && g.wrap.h > 600, g);
  if (process.env.SHOTDIR) await pg.screenshot({ path: `${process.env.SHOTDIR}/open.png` });
  check('nothing asked of Claude, GET only to Real, no page error', (await pg.evaluate(() => window.__claude)) === 0 && [...methods].every(m => m === 'GET') && !errs.length, { claude: await pg.evaluate(() => window.__claude), methods: [...methods], errs });
  console.log(`errors ${JSON.stringify(errs)} · Real methods ${JSON.stringify([...methods])}`);
  console.log(`${checks} checks, ${wrong} wrong`);
  await b.close();
  process.exit(wrong || errs.length ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
