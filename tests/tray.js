// 1.30, in a browser: the results notice and the tray reach the page (the script runs in strict mode; a ShadowRoot's host is read-only —
// 1.30.0's first build assigned it, which threw, so neither ever showed: no test opened them in a browser).
//   - a results item waiting in storage: the notice shows "Results in · …" with each reading's record, plain numbers, then goes by itself
//   - a reading under way, its game left for a page that is no game: the tray lists it with Pause and Cancel; real clicks on them act,
//     and a paused row isn't written again while the page's path check runs (a press on Resume is never lost to a rewrite)
//   - GET only to Real, nothing asked of Claude
const puppeteer = require('puppeteer');
const fs = require('fs');
const script = fs.readFileSync(require('path').join(__dirname, '..', 'real-predictor.user.js'), 'utf8')
  .replace('}, 60000);', '}, 2500);').replace("attachShadow({ mode: 'closed' })", "attachShadow({ mode: 'open' })");
const now = Date.now(), BOS = { id: 5, key: 'BOS', name: 'Celtics' }, DAL = { id: 6, key: 'DAL', name: 'Mavericks' };
const game = () => ({ id: 77, sport: 'nba', season: 2026, status: 'scheduled', isClosed: false, awayTeamId: 5, homeTeamId: 6, awayTeam: BOS, homeTeam: DAL, dateTime: new Date(now + 3 * 3600e3).toISOString(), period: 0, awayTeamScore: 0, homeTeamScore: 0 });
const news = { v: 1, items: [{ k: 'nba:88', sport: 'nba', id: '88', label: 'NYK @ MIA', upd: now - 20000, at: now - 20000, kind: 'settled', final: { away: 100, home: 98 }, slots: { pre: { w: 3, l: 1, live: false, half: false, box: 1 } }, wait: 1 }] };
const store = { settings: { apiKey: 'sk-ant-test', model: 'claude-sonnet-5-5', auto: true, deep: false, dailyBudget: 30, open: true, pinned: false, minConf: 60 }, gradedNews: news };
const page = `<!doctype html><html><head><title>Celtics vs Mavericks | Real Sports App</title></head><body style="background:#000;color:#ddd"><h1>Game</h1><script>
const appFetch = window.fetch; setTimeout(() => appFetch('https://web.realapp.com/games/77/sport/nba/feed', { headers: { 'real-request-token': 't' + Date.now() } }), 300);
setInterval(() => appFetch('https://web.realapp.com/livefeed/all/feed', { headers: { 'real-request-token': 't' + Date.now() } }), 2000);</script></body></html>`;
let checks = 0, wrong = 0;
const check = (what, ok, got) => { checks++; if (!ok) wrong++; console.log(`${ok ? 'ok   ' : 'WRONG'} ${what}${got !== undefined ? ` → ${typeof got === 'string' ? got : JSON.stringify(got)}` : ''}`); };
const sleep = ms => new Promise(r => setTimeout(r, ms));
(async () => {
  const b = await puppeteer.launch({ args: ['--no-sandbox'] });
  const errs = [], methods = new Set(), held = [];
  const pg = await b.newPage(); await pg.setViewport({ width: 1400, height: 1000 });
  pg.on('pageerror', e => errs.push(String(e)));
  await pg.setRequestInterception(true);
  pg.on('request', r => { const u = r.url();
    if (u.startsWith('https://www.realapp.com/')) return r.respond({ contentType: 'text/html', body: page });
    if (u.startsWith('https://web.realapp.com/')) { const cors = { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*' };
      if (r.method() === 'OPTIONS') return r.respond({ status: 204, headers: cors, body: '' }); methods.add(r.method());
      const path = u.split('?')[0]; let body = {};
      if (/\/games\/77\/sport\/nba\/light$/.test(path)) body = { game: game() };
      else if (/\/teams\/5\/sport\/nba$/.test(path)) body = { team: BOS }; else if (/\/teams\/6\/sport\/nba$/.test(path)) body = { team: DAL };
      const answer = () => r.respond({ contentType: 'application/json', headers: cors, body: JSON.stringify(body) });
      if (/\/games\/77\/sport\/nba\/players$/.test(path)) { held.push(answer); return; } // (the reading's gathering waits here until the end)
      return answer(); }
    return r.continue(); });
  await pg.evaluateOnNewDocument(`window.__store=${JSON.stringify(store)};
    window.GM_getValue=k=>window.__store[k]===undefined?undefined:JSON.parse(JSON.stringify(window.__store[k])); window.GM_setValue=(k,v)=>{window.__store[k]=JSON.parse(JSON.stringify(v))}; window.GM_deleteValue=k=>{delete window.__store[k]};
    window.unsafeWindow=window; window.GM_listValues=()=>Object.keys(window.__store); window.GM_setClipboard=()=>{}; window.GM_info={script:{version:'1.30.0'}}; window.__calls=0;
    window.GM_xmlhttpRequest=o=>{if(['api-web.nhle.com','site.api.espn.com','cdn.nba.com'].some(h=>String(o.url).startsWith('https://'+h+'/'))){setTimeout(()=>o.onerror&&o.onerror({status:0}),5);return {abort(){}};} window.__calls++; setTimeout(()=>o.onload({status:500,responseText:'{}'}),10); return {abort(){}};};`);
  await pg.evaluateOnNewDocument(script);
  await pg.goto('https://www.realapp.com/BosDalGame77');

  // the results notice
  const note = () => pg.evaluate(() => { const h = document.getElementById('real-predictor-note'), r = h && h.shadowRoot, t = r && r.querySelector('.t'); return h ? { on: !!(t && t.classList.contains('on')), txt: t ? t.textContent.replace(/\s+/g, ' ').trim() : '' } : null; });
  let n = null; for (let i = 0; i < 60 && !(n && n.on); i++) { await sleep(250); n = await note(); }
  check('a game\'s results in storage: the notice is on the page — "Results in · NYK @ MIA · final 100-98", the pre-game reading\'s 3-1', !!n && n.on && /Results in · NYK @ MIA · final 100-98/.test(n.txt) && /Pre-game 3-1/.test(n.txt), n);
  check('…plain numbers: no %, no letter grade, no NaN', !!n && !/%|NaN|\bundefined\b/.test(n.txt), n && n.txt);
  const shown = await pg.evaluate(() => (window.__store.gradedNews.items[0] || {}).shownKind);
  check('…marked shown, so no other tab shows it again', shown === 'settled', shown);
  for (let i = 0; i < 48 && n && n.on; i++) { await sleep(250); n = await note(); }
  check('…and it goes by itself (8 s)', !n || !n.on, n);

  // the tray
  for (let i = 0; i < 60 && !held.length; i++) await sleep(250);
  check('the pre-game reading of the game on screen starts gathering', held.length > 0, held.length);
  await pg.evaluate(() => { history.pushState({}, '', '/home'); });
  const tray = () => pg.evaluate(() => { const h = document.getElementById('real-predictor-tray'), r = h && h.shadowRoot; if (!r) return null;
    return { txt: r.querySelector('.tw').textContent.replace(/\s+/g, ' ').trim(), btns: [...r.querySelectorAll('[data-tact]')].map(x => x.dataset.tact) }; });
  let t = null; for (let i = 0; i < 20 && !(t && t.btns.includes('pause')); i++) { await sleep(250); t = await tray(); }
  check('its game left for a page of Real that is no game: the tray is on the page, the reading listed with Pause and Cancel', !!t && /1 reading under way/.test(t.txt) && /BOS @ DAL · pre-game/.test(t.txt) && t.btns.includes('pause') && t.btns.includes('cancel'), t);
  const btn = act => pg.evaluateHandle(a => document.getElementById('real-predictor-tray').shadowRoot.querySelector(`[data-tact="${a}"]`), act);
  await (await btn('pause')).click(); await sleep(300); t = await tray();
  check('a real click on Pause: the row says Paused, with Resume', !!t && /Paused/.test(t.txt) && t.btns.includes('resume'), t);
  await pg.evaluate(() => { document.getElementById('real-predictor-tray').shadowRoot.querySelector('[data-tact="resume"]').__mark = 1; });
  await sleep(2500);
  const same = await pg.evaluate(() => { const x = document.getElementById('real-predictor-tray').shadowRoot.querySelector('[data-tact="resume"]'); return !!(x && x.__mark); });
  check('…two and a half seconds of the page\'s path check later, Resume is the same button — the row wasn\'t written again under it', same, same);
  await (await btn('resume')).click(); await sleep(300); t = await tray();
  check('a real click on Resume: the row runs again (Pause)', !!t && !/Paused/.test(t.txt) && t.btns.includes('pause'), t);
  await (await btn('cancel')).click(); await sleep(400); t = await tray();
  check('a real click on Cancel: the reading stops and leaves the tray', !t || !/under way/.test(t.txt), t);
  for (const a of held.splice(0)) a();
  await sleep(500);
  const calls = await pg.evaluate(() => window.__calls);
  check('nothing asked of Claude; GET only to Real', calls === 0 && [...methods].every(m => m === 'GET'), { calls, methods: [...methods] });
  check('no page errors', errs.length === 0, errs);
  await b.close();
  console.log('errors', JSON.stringify(errs));
  console.log(`${checks} checks, ${wrong} wrong`);
  process.exit(wrong ? 1 : 0);
})();
