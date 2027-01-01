// 1.30, in a browser: the results notice and the tray reach the page (the script runs in strict mode; a ShadowRoot's host is read-only —
// 1.30.0's first build assigned it, which threw, so neither ever showed: no test opened them in a browser).
//   - a results item waiting in storage: the notice shows "Results in · …" with each reading's record, plain numbers, then goes by itself
//   - a reading under way, its game left for a page that is no game: the tray lists it with Pause and Cancel; real clicks on them act,
//     and a paused row isn't written again while the page's path check runs (a press on Resume is never lost to a rewrite)
//   - 1.38: the tray folds by itself, ▸ opens it, and pressing a game's name in it (to open it in a new tab) takes its card away
//   - GET only to Real, nothing asked of Claude
const puppeteer = require('puppeteer');
const fs = require('fs');
const script = fs.readFileSync(require('path').join(__dirname, '..', 'real-predictor.user.js'), 'utf8').replace('saver: true }', 'saver: false, onStats: false }').replace('const GAME_VIEW = false;', 'const GAME_VIEW = true;')
  .replace('}, 36000);', '}, 2500);').replace("attachShadow({ mode: 'closed' })", "attachShadow({ mode: 'open' })");
const now = Date.now(), BOS = { id: 5, key: 'BOS', name: 'Celtics' }, DAL = { id: 6, key: 'DAL', name: 'Mavericks' };
const LAL = { id: 9, key: 'LAL', name: 'Lakers' }, DEN = { id: 10, key: 'DEN', name: 'Nuggets' }; // (1.51: the panel always stays on screen — a reading is off screen once another game is, so the tests leave for LAL @ DEN, held: it reads nothing)
const game79 = () => ({ id: 79, sport: 'nba', season: 2026, status: 'scheduled', isClosed: false, awayTeamId: 9, homeTeamId: 10, awayTeam: LAL, homeTeam: DEN, dateTime: new Date(now + 3 * 3600e3).toISOString(), period: 0, awayTeamScore: 0, homeTeamScore: 0 });
const game = () => ({ id: 77, sport: 'nba', season: 2026, status: 'scheduled', isClosed: false, awayTeamId: 5, homeTeamId: 6, awayTeam: BOS, homeTeam: DAL, dateTime: new Date(now + 3 * 3600e3).toISOString(), period: 0, awayTeamScore: 0, homeTeamScore: 0 });
const news = { v: 1, items: [{ k: 'nba:88', sport: 'nba', id: '88', label: 'NYK @ MIA', upd: now - 20000, at: now - 20000, kind: 'settled', final: { away: 100, home: 98 }, slots: { pre: { w: 3, l: 1, live: false, half: false, box: 1 } }, wait: 1 }] };
const store = { settings: { apiKey: 'sk-ant-test', model: 'claude-sonnet-5-5', auto: true, deep: false, dailyBudget: 30, open: true, pinned: false, minConf: 60 }, gradedNews: news, holdGames: { 'nba:79': now } };
const page = `<!doctype html><html><head><title>Celtics vs Mavericks | Real Sports App</title></head><body style="background:#000;color:#ddd"><h1>Game</h1><script>
const appFetch = window.fetch; window.__appFetch = appFetch; setTimeout(() => appFetch('https://web.realapp.com/games/77/sport/nba/feed', { headers: { 'real-request-token': 't' + Date.now() } }), 300);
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
      if (/\/games\/77\/sport\/nba\/light$/.test(path)) body = { game: game() }; else if (/\/games\/79\/sport\/nba\/light$/.test(path)) body = { game: game79() }; else if (/\/teams\/9\/sport\/nba$/.test(path)) body = { team: LAL }; else if (/\/teams\/10\/sport\/nba$/.test(path)) body = { team: DEN };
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
  await pg.evaluate(() => { history.pushState({}, '', '/LalDenGame79'); window.__appFetch('https://web.realapp.com/games/79/sport/nba/feed', { headers: { 'real-request-token': 't' + Date.now() } }); });
  const tray = () => pg.evaluate(() => { const h = document.getElementById('real-predictor-tray'), r = h && h.shadowRoot; if (!r) return null;
    return { txt: r.querySelector('.tw').textContent.replace(/\s+/g, ' ').trim(), btns: [...r.querySelectorAll('[data-tact]')].map(x => x.dataset.tact) }; });
  let t = null; for (let i = 0; i < 20 && !(t && t.btns.includes('pause')); i++) { await sleep(250); t = await tray(); }
  check('its game left for another game: the tray is on the page, the reading listed with Pause and Cancel', !!t && /1 reading under way/.test(t.txt) && /BOS @ DAL · pre-game/.test(t.txt) && t.btns.includes('pause') && t.btns.includes('cancel'), t);
  const btn = act => pg.evaluateHandle(a => document.getElementById('real-predictor-tray').shadowRoot.querySelector(`[data-tact="${a}"]`), act);
  // (the tray redraws its rows as a reading moves on: a handle found one moment can be detached the next — on a slow machine the click
  //  landed on a detached one. Found again and clicked, a few times: puppeteer throws before it clicks, so no click is made twice)
  const press = async (get, o) => { for (let i = 0; i < 12; i++) { try { await (await get()).click(o); return; } catch (e) { if (!/detached|not clickable|no node|Node is/i.test(String(e && e.message || e))) throw e; await sleep(150); } } throw new Error('press: never clicked'); };
  await press(() => btn('pause')); await sleep(300); t = await tray();
  check('a real click on Pause: the row says Paused, with Resume', !!t && /Paused/.test(t.txt) && t.btns.includes('resume'), t);
  await pg.evaluate(() => { document.getElementById('real-predictor-tray').shadowRoot.querySelector('[data-tact="resume"]').__mark = 1; });
  await sleep(2500);
  const same = await pg.evaluate(() => { const x = document.getElementById('real-predictor-tray').shadowRoot.querySelector('[data-tact="resume"]'); return !!(x && x.__mark); });
  check('…two and a half seconds of the page\'s path check later, Resume is the same button — the row wasn\'t written again under it', same, same);
  await press(() => btn('resume')); await sleep(300); t = await tray();
  check('a real click on Resume: the row runs again (Pause)', !!t && !/Paused/.test(t.txt) && t.btns.includes('pause'), t);
  // 1.38: it folds by itself, ▸ opens it, and opening the game from it takes its row away (the reading carries on in this tab)
  await pg.mouse.move(900, 300);
  const folded = () => pg.evaluate(() => { const r = document.getElementById('real-predictor-tray')?.shadowRoot; return r ? { fold: !!r.querySelector('.tr.fold'), rows: r.querySelectorAll('.rw').length, head: (r.querySelector('.th')?.textContent || '').trim() } : null; });
  let f = null; for (let i = 0; i < 40 && !(f && f.fold); i++) { await sleep(250); f = await folded(); }
  check('1.38: left alone, the tray folds by itself to its one line ("1 reading under way") — no rows, no buttons but ▸', !!f && f.fold && f.rows === 0 && /1 reading under way/.test(f.head), f);
  await press(() => btn('fold')); await sleep(300); f = await folded(); t = await tray();
  check('…▸ opens it again: the row with Pause and Cancel', !!f && !f.fold && f.rows === 1 && !!t && t.btns.includes('pause'), f);
  await pg.mouse.move(900, 300); await sleep(300);
  await pg.evaluate(() => { document.addEventListener('auxclick', e => { if (e.composedPath().some(x => x && x.classList && x.classList.contains('g'))) { e.preventDefault(); window.__mid = (window.__mid || 0) + 1; } }, true); }); // (a middle-click would open a new tab: counted instead)
  // 1.38 review: a paused reading keeps its row when its game's name is pressed — its Resume / Cancel are the only ones it has in this tab
  await press(() => btn('pause')); await sleep(300);
  await pg.evaluate(() => { document.addEventListener('click', e => { if (e.composedPath().some(x => x && x.classList && x.classList.contains('g'))) { e.preventDefault(); window.__opened = (window.__opened || 0) + 1; } }, true); }); // (the link would open a new tab: counted instead)
  const link = () => pg.evaluateHandle(() => document.getElementById('real-predictor-tray').shadowRoot.querySelector('a.g[data-tact="go"]'));
  await press(link); await sleep(400); t = await tray();
  check('1.38 review: a paused reading\'s name pressed — its row stays, with Resume and Cancel', !!t && /Paused/.test(t.txt) && t.btns.includes('resume') && t.btns.includes('cancel'), t);
  await press(() => btn('resume')); await sleep(300); await pg.mouse.move(900, 300); await sleep(300);
  const lk = await link();
  const href = await pg.evaluate(a => a && a.getAttribute('href'), lk);
  await press(link); await sleep(400); t = await tray();
  const opened = await pg.evaluate(() => window.__opened || 0);
  check('…pressing the game\'s name in it (to open it in a new tab): its card goes away — the tray leaves the page', opened === 2 && /\/BosDalGame77$/.test(String(href)) && !t, { opened, href, t });
  await pg.evaluate(() => { history.pushState({}, '', '/BosDalGame77'); });
  let cx = null; for (let i = 0; i < 24 && !cx; i++) { await sleep(250); cx = await pg.evaluateHandle(() => document.getElementById('real-predictor')?.shadowRoot?.querySelector('[data-act="cancelRead"]') || null); if (!(await cx.evaluate(x => !!x))) cx = null; }
  check('…the reading carried on in this tab: back on its game, the panel shows it under way (Cancel)', !!cx, !!cx);
  // (1.38 review: left again, it is in the tray again; the tray last left the page under the pointer — it still folds by itself, and a
  //  middle-click on its game's name takes its row away too)
  await pg.evaluate(() => { history.pushState({}, '', '/LalDenGame79'); window.__appFetch('https://web.realapp.com/games/79/sport/nba/feed', { headers: { 'real-request-token': 't' + Date.now() } }); });
  t = null; for (let i = 0; i < 20 && !(t && t.btns.includes('pause')); i++) { await sleep(250); t = await tray(); }
  check('1.38 review: its game seen again and left again — the reading is listed in the tray again', !!t && /1 reading under way/.test(t.txt), t);
  await pg.mouse.move(900, 300);
  f = null; for (let i = 0; i < 40 && !(f && f.fold); i++) { await sleep(250); f = await folded(); }
  check('…and folds by itself, though the last tray left the page under the pointer', !!f && f.fold, f);
  await press(() => btn('fold')); await sleep(300); await pg.mouse.move(900, 300); await sleep(200);
  await press(link, { button: 'middle' }); await sleep(400); t = await tray();
  const mid = await pg.evaluate(() => window.__mid || 0);
  check('…a middle-click on its game\'s name (a new tab): its card goes away too', mid === 1 && !t, { mid, t });
  await pg.evaluate(() => { history.pushState({}, '', '/BosDalGame77'); });
  // (the panel redraws the reading's line as its timer runs: a button found one moment can be gone the next — on a slow machine the click
  //  landed on a detached one. Found again and clicked, a few times, until a click lands)
  let clicked = false; for (let i = 0; i < 24 && !clicked; i++) { await sleep(250); const cx = await pg.evaluateHandle(() => document.getElementById('real-predictor')?.shadowRoot?.querySelector('[data-act="cancelRead"]') || null); if (!(await cx.evaluate(x => !!x))) continue; try { await cx.click(); clicked = true; } catch { /* redrawn under the pointer: found again */ } }
  await sleep(400); await pg.evaluate(() => { history.pushState({}, '', '/LalDenGame79'); window.__appFetch('https://web.realapp.com/games/79/sport/nba/feed', { headers: { 'real-request-token': 't' + Date.now() } }); }); await sleep(600); t = await tray();
  check('a real click on Cancel: the reading stops and leaves the tray', !t || !/under way/.test(t.txt), t);
  for (const a of held.splice(0)) a();
  await sleep(500);
  const calls = await pg.evaluate(() => window.__calls);
  check('at most the one reading asked of Claude (1.38 review: the test now runs past READ_LIMIT, so the gathering gives up the reads held back and reaches its Claude step) — nothing more from the tray; GET only to Real', calls <= 1 && [...methods].every(m => m === 'GET'), { calls, methods: [...methods] });
  check('no page errors', errs.length === 0, errs);
  await b.close();
  console.log('errors', JSON.stringify(errs));
  console.log(`${checks} checks, ${wrong} wrong`);
  process.exit(wrong ? 1 : 0);
})();
