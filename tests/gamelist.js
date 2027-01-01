// 1.49, in a browser: the games you read at the top of the panel (the user: "At the top show a list of games of ongoing games i read
// already , it would also have current reading games and result games , in there would have a search engine too by team abbr this is
// convient for seeing quickly moving through the readings without clicking on anything through real").
// Real's page is a live game's (BOS @ DAL); two more games have readings saved — one finished and reviewed (NYK @ MIA), one tonight (LAL @
// DEN); every game on Hold, so nothing is asked of Claude. With real clicks and keys:
//   - the bar under the panel's head: the counts by section; a tap opens the list: Live, Up next, Results
//   - its search field typed into: "ny" keeps NYK @ MIA; Real's page hears none of the keys; the field keeps what is typed through re-draws
//   - a row tapped: the panel shows that game while Real's page stays where it is — and still shows it seconds later (the page's game never
//     takes it back); › and ‹ move through the list; back to BOS @ DAL the panel follows the page again
//   - the body is shortened by the bar's height; GET only to Real, nothing asked of Claude
const puppeteer = require('puppeteer');
const fs = require('fs');
const script = fs.readFileSync(require('path').join(__dirname, '..', 'real-predictor.user.js'), 'utf8').replace('saver: true }', 'saver: false, onStats: false }').replace('const GAME_VIEW = false;', 'const GAME_VIEW = true;')
  .replace('}, 36000);', '}, 2500);').replace('Date.now() - lastLiveCheck < 69000', 'Date.now() - lastLiveCheck < 2000').replace('Date.now() - lastAutoRun < 180000', 'Date.now() - lastAutoRun < 3000').replace("attachShadow({ mode: 'closed' })", "attachShadow({ mode: 'open' })");
const now = Date.now(), H = 3600e3;
const team = (id, key, name) => ({ id, key, name });
const TEAMS = { 5: team(5, 'BOS', 'Celtics'), 6: team(6, 'DAL', 'Mavericks'), 7: team(7, 'NYK', 'Knicks'), 8: team(8, 'MIA', 'Heat'), 9: team(9, 'LAL', 'Lakers'), 10: team(10, 'DEN', 'Nuggets') };
let score = 50;
const games = {
  77: () => ({ id: 77, sport: 'nba', season: 2026, status: 'inprogress', awayTeamId: 5, homeTeamId: 6, awayTeam: TEAMS[5], homeTeam: TEAMS[6], dateTime: new Date(now - 50 * 60000).toISOString(), period: 2, periodName: '2nd', timeRemainingMinutes: 5, timeRemainingSeconds: 0, awayTeamScore: score, homeTeamScore: 48 }),
  88: () => ({ id: 88, sport: 'nba', season: 2026, status: 'final', isClosed: true, isPostProcessed: true, awayTeamId: 7, homeTeamId: 8, awayTeam: TEAMS[7], homeTeam: TEAMS[8], dateTime: new Date(now - 26 * H).toISOString(), period: 4, periodName: 'Final', awayTeamScore: 104, homeTeamScore: 99 }),
  99: () => ({ id: 99, sport: 'nba', season: 2026, status: 'scheduled', awayTeamId: 9, homeTeamId: 10, awayTeam: TEAMS[9], homeTeam: TEAMS[10], dateTime: new Date(now + 4 * H).toISOString(), period: 0, awayTeamScore: 0, homeTeamScore: 0 }),
};
const T = (market, pick, confidence, team) => ({ market, pick, confidence, team, counts: 'score', reason: 'r', against: 'a', risk: 'GAME: x', risk_clear: 70 });
const rec = (id, a, h, an, hn, start, o = {}) => ({ at: start - 3 * H, ver: '1.48.0', start: new Date(start).toISOString(), kind: 'pre', label: `${a} @ ${h}`, sport: 'nba', bar: 60, names: { a: [a, an], h: [h, hn] },
  pred: { summary: `${a} by a few.`, winner: { team: a, win_probability: 64 }, projected_points: { away: 112, home: 108 }, team_picks: [T('Spread', `${a} -2.5`, 72, a), T('Total Points', 'Over 214.5', 68, 'game')], player_props: [], player_projections: [], key_factors: ['k'], risks: ['r'], poll_picks: [] }, ...o });
const store = { settings: { apiKey: 'sk-ant-test', model: 'claude-sonnet-5-5', auto: true, dailyBudget: 30, open: true, pinned: true, minConf: 60, liveBoard: false, learnAuto: false, together: false },
  'pred:nba:77': rec(77, 'BOS', 'DAL', 'Celtics', 'Mavericks', now - 50 * 60000),
  'pred:nba:88': rec(88, 'NYK', 'MIA', 'Knicks', 'Heat', now - 26 * H, { graded: { wins: 6, losses: 2, shown: { wins: 2, losses: 0 }, final: { away: 104, home: 99 }, gradedAt: now - 20 * H } }),
  'pred:nba:99': rec(99, 'LAL', 'DEN', 'Lakers', 'Nuggets', now + 4 * H),
  holdGames: { 'nba:77': now, 'nba:88': now, 'nba:99': now } };
const page = `<!doctype html><html><head><title>Celtics vs Mavericks | Real Sports App</title></head><body style="background:#000;color:#ddd"><input id="rs" placeholder="Real's search"><h1>Game</h1><script>
window.__realKeys = []; window.addEventListener('keydown', e => window.__realKeys.push(e.key));
fetch('https://web.realapp.com/games/77/sport/nba/light', { headers: { 'real-request-token': 't' } });
setInterval(() => fetch('https://web.realapp.com/livefeed/all/feed', { headers: { 'real-request-token': 't' + Date.now() } }), 2000);</script></body></html>`;
let checks = 0, wrong = 0;
const check = (what, ok, got) => { checks++; if (!ok) wrong++; console.log(`${ok ? 'ok   ' : 'WRONG'} ${what}${got !== undefined ? ` → ${typeof got === 'string' ? got : JSON.stringify(got)}` : ''}`); };
const sleep = ms => new Promise(r => setTimeout(r, ms));
(async () => {
  const b = await puppeteer.launch({ args: ['--no-sandbox'] });
  const errs = [], methods = new Set();
  const pg = await b.newPage(); await pg.setViewport({ width: 1400, height: 1100 });
  pg.on('pageerror', e => errs.push(String(e)));
  await pg.setRequestInterception(true);
  pg.on('request', r => { const u = r.url();
    if (u.startsWith('https://www.realapp.com/')) return r.respond({ contentType: 'text/html', body: page });
    if (u.startsWith('https://web.realapp.com/')) { const cors = { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*' };
      if (r.method() === 'OPTIONS') return r.respond({ status: 204, headers: cors, body: '' }); methods.add(r.method());
      const p = u.split('?')[0]; let body = {}, m;
      if ((m = /\/games\/(\d+)\/sport\/nba\/light$/.exec(p)) && games[m[1]]) body = { game: games[m[1]]() };
      else if ((m = /\/teams\/(\d+)\/sport\/nba$/.exec(p)) && TEAMS[m[1]]) body = { team: TEAMS[m[1]] };
      return r.respond({ contentType: 'application/json', headers: cors, body: JSON.stringify(body) }); }
    return r.continue(); });
  await pg.evaluateOnNewDocument(`window.__store=${JSON.stringify(store)};
    window.GM_getValue=k=>window.__store[k]===undefined?undefined:JSON.parse(JSON.stringify(window.__store[k])); window.GM_setValue=(k,v)=>{window.__store[k]=JSON.parse(JSON.stringify(v))}; window.GM_deleteValue=k=>{delete window.__store[k]};
    window.unsafeWindow=window; window.GM_listValues=()=>Object.keys(window.__store); window.GM_setClipboard=()=>{}; window.GM_info={script:{version:'1.49.0'}}; window.__calls=0;
    window.GM_xmlhttpRequest=o=>{if(['api-web.nhle.com','site.api.espn.com','cdn.nba.com'].some(h=>String(o.url).startsWith('https://'+h+'/'))){setTimeout(()=>o.onerror&&o.onerror({status:0}),5);return {abort(){}};} window.__calls++; setTimeout(()=>o.onload({status:500,responseText:'{}'}),10); return {abort(){}};};`);
  await pg.evaluateOnNewDocument(script);
  await pg.goto('https://www.realapp.com/BosDalGame77');
  const st = () => pg.evaluate(() => { const r = document.getElementById('real-predictor')?.shadowRoot; if (!r) return null; const gl = r.querySelector('.gl'), f = r.querySelector('[data-gl]'), body = r.querySelector('.body');
    return { bar: gl.style.display, open: gl.classList.contains('all') ? '' : 'none', head: r.querySelector('.glh').textContent.replace(/\s+/g, ' ').trim(), seen: r.querySelector('.glh').innerText.replace(/\s+/g, ' ').trim(), rows: [...r.querySelectorAll('.glr')].map(x => ({ k: x.dataset.k, on: x.classList.contains('on'), t: x.innerText.replace(/\s+/g, ' ').trim() })),
      val: f.value, focus: r.activeElement === f, nav: r.querySelector('.nvrow').offsetHeight, hd: r.querySelector('.head').offsetHeight, title: r.querySelector('.head').textContent.replace(/\s+/g, ' ').trim(), body: body.textContent.replace(/\s+/g, ' '), mh: body.style.maxHeight, glH: gl.offsetHeight, fH: r.querySelector('.find').style.display === 'none' ? 0 : r.querySelector('.find').offsetHeight, path: location.pathname, real: window.__realKeys.slice() }; });
  const tap = sel => pg.evaluate(q => { const e = document.getElementById('real-predictor').shadowRoot.querySelector(q); if (e) e.click(); return !!e; }, sel);
  for (let i = 0; i < 40 && !/BOS/.test((await st())?.title || ''); i++) await sleep(250); await sleep(600);
  // (1.83.8: Game · Stats · Lists: the games are a menu under the word Game — tapped on its own page —, over the page, no bar and no chip under the head)
  let s = await st(); const room = x => `calc(-${150 + x.nav + x.hd - 58 + x.fH}px+100vh)`, mh = x => x.mh.replace(/\s/g, '');
  check('the games\' menu is shut at first: nothing of it on the screen, and the page\'s height leaves it no room', s.bar === 'none' && mh(s) === room(s), { bar: s.bar, mh: s.mh, room: room(s) });
  { // (1.63.4: on GitHub's runner the find bar wrapped onto a second line after the body was fitted — a bar that grows fits the body again)
    await tap('[data-act="lkFind"]'); await pg.evaluate(() => { const f = document.getElementById('real-predictor').shadowRoot.querySelector('.find'), x = document.createElement('div'); x.className = 'rp-grow'; x.style.height = '37px'; f.appendChild(x); });
    await sleep(400); const s2 = await st();
    check('the find field open: the page is fitted under it, and again when it grows (wrapping onto a second line)', s2.fH > 37 && mh(s2) === room(s2) && s2.mh !== s.mh, { fH: s2.fH, mh: s2.mh, room: room(s2) });
    await pg.evaluate(() => { document.getElementById('real-predictor').shadowRoot.querySelector('.rp-grow')?.remove(); }); await tap('[data-act="lkFind"]'); await sleep(400);
  }
  await tap('[data-act="nvGame"]'); await sleep(300); s = await st();
  check('Game tapped on its own page opens it: BOS @ DAL (on screen), LAL @ DEN to come — yesterday\'s NYK @ MIA is behind "All games" —; under them "All games ▾ ‹ game 1 of 3 ›"; the page under it keeps its height', s.bar === '' && s.open === 'none' && s.rows.map(r => r.k).join() === 'nba:77,nba:99' && s.rows[0].on && /All games ▾ ‹ game 1 of 3 ›$/.test(s.seen) && mh(s) === room(s), { bar: s.bar, open: s.open, rows: s.rows, seen: s.seen, mh: s.mh });
  await tap('[data-act="glTog"]'); await sleep(300); s = await st();
  check('…"All games": the search and the sections, NYK @ MIA "final 104-99 · 2-0" with them', s.open === '' && s.rows.map(r => r.k).join() === 'nba:77,nba:99,nba:88' && /NYK @ MIA final 104-99 · 2-0/.test(s.rows[2].t) && /^Fewer ▴/.test(s.seen.replace(/^.*?(?=Fewer)/, '')), { open: s.open, rows: s.rows.map(r => r.k), seen: s.seen });
  const box = await pg.evaluateHandle(() => document.getElementById('real-predictor').shadowRoot.querySelector('[data-gl]'));
  await box.click(); await pg.keyboard.type('n', { delay: 50 });
  score = 53; await sleep(3000); // the live check re-draws the panel meanwhile
  await pg.keyboard.type('y', { delay: 50 }); await sleep(400); s = await st();
  check('its search, typed with real keys ("ny"), keeps NYK @ MIA alone — what is typed and the focus kept through the panel\'s re-draws', s.val === 'ny' && s.focus && s.rows.map(r => r.k).join() === 'nba:88', { val: s.val, focus: s.focus, rows: s.rows.map(r => r.k) });
  check('…Real\'s page heard none of the keys', s.real.length === 0, s.real);
  await pg.evaluate(() => document.getElementById('real-predictor').shadowRoot.querySelector('.glr[data-k="nba:88"]').click());
  for (let i = 0; i < 20 && !/NYK/.test((await st()).title); i++) await sleep(200);
  await sleep(2500); s = await st();
  check('a row tapped: the panel shows NYK @ MIA while Real\'s page stays at BOS @ DAL — and still shows it seconds later; the menu goes by itself (1.51 — item 13)', /NYK/.test(s.title) && s.path === '/BosDalGame77' && s.bar === 'none', { title: s.title, path: s.path, bar: s.bar, head: s.head });
  await tap('[data-act="nvGame"]'); await sleep(300);
  await pg.evaluate(() => { const r = document.getElementById('real-predictor').shadowRoot, f = r.querySelector('[data-gl]'); f.value = ''; f.dispatchEvent(new Event('input', { bubbles: true })); }); await sleep(300);
  await pg.evaluate(() => document.getElementById('real-predictor').shadowRoot.querySelector('[data-act="glPrev"]').click());
  for (let i = 0; i < 20 && !/LAL/.test((await st()).title); i++) await sleep(200);
  s = await st();
  check('‹ moves to the game before it in the list (LAL @ DEN)', /LAL/.test(s.title) && /‹ ?(?:2\/3|game 2 of 3) ?›/.test(s.head), { title: s.title, head: s.head });
  await pg.evaluate(() => document.getElementById('real-predictor').shadowRoot.querySelector('[data-act="glPrev"]').click());
  for (let i = 0; i < 20 && !/BOS/.test((await st()).title); i++) await sleep(200);
  await sleep(1500); s = await st();
  check('…and once more: back to BOS @ DAL, the page\'s own game', /BOS/.test(s.title) && /‹ ?(?:1\/3|game 1 of 3) ?›/.test(s.head) /* (1.70.7 F27: "game 1 of 3"; 1.82.0: read from the bar's whole text — the list is folded by now, and its chip shows the count alone) */ && s.path === '/BosDalGame77', { title: s.title, head: s.head });
  // (1.63.9 — the user: "make the abbriviation of the teams clickable and take me to the game on real , not reloading the page if possible")
  // Real's router stand-in: like Real's own (its web bundle), it follows a popstate's state.path and pushes the page there
  await pg.evaluate(() => { window.__mark = 'no reload'; window.__pops = []; window.addEventListener('popstate', e => { const p = (e.state && e.state.path) || location.pathname; window.__pops.push(p); if (p !== location.pathname) history.pushState({ path: p }, '', location.origin + p); }); });
  await pg.evaluate(() => { const r = document.getElementById('real-predictor').shadowRoot; if (r.querySelector('.gl').style.display === 'none') r.querySelector('[data-act="nvGame"]').click(); });
  await sleep(400);
  const lk = await pg.evaluate(() => { const r = document.getElementById('real-predictor').shadowRoot; return { own: !!r.querySelector('.glr[data-k="nba:77"] .greal'), lal: r.querySelector('.glr[data-k="nba:99"] .greal')?.textContent || '' }; });
  check('the games list: a game\'s team keys are a link to it on Real (LAL @ DEN) — not on the page\'s own game', lk.lal === 'LAL @ DEN' && !lk.own, lk);
  await pg.evaluate(() => document.getElementById('real-predictor').shadowRoot.querySelector('.glr[data-k="nba:99"] .greal').click());
  for (let i = 0; i < 25 && !/LAL/.test((await st()).title); i++) await sleep(200);
  await sleep(1200); s = await st();
  const nav = await pg.evaluate(() => ({ mark: window.__mark, pops: window.__pops, path: location.pathname }));
  check('…tapped: Real\'s page goes to LAL @ DEN by its own router, no reload (Real\'s address for game 99), and the panel follows it', nav.mark === 'no reload' && nav.pops.length === 1 && /^\/[A-Za-z0-9]{8,16}$/.test(nav.path) && nav.path === nav.pops[0] && /LAL/.test(s.title), { nav, title: s.title });
  check('GET only to Real, nothing asked of Claude', [...methods].every(m => m === 'GET') && (await pg.evaluate(() => window.__calls)) === 0, [...methods]);
  console.log('errors', errs);
  console.log(`${checks} checks, ${wrong} wrong`);
  await b.close();
  if (wrong || errs.length) process.exitCode = 1;
})().catch(e => { console.error(e); process.exitCode = 1; });
