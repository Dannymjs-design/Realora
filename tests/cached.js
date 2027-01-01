// 1.22.2, in a browser: "it's stuck on a game I already looked at and the hover feature isn't working on it". A game page tells the panel
// which game it is by the feed Real's app loads for it — but Real can open a game from its own cache without loading anything, and then
// the panel used to fall back to the last game you opened, as if that were this page's game. Now: (1) a game you've looked at before is
// found by the page title's two teams among the saved readings, and its picks (made before 1.22, so no main risk) still have a risk fold —
// their own case against them; (2) a game the panel has never seen says so, instead of passing the last game off as this one, and the
// problem log keeps the page's address and title. No Claude call is needed (the readings are saved); only GETs go to Real.
const puppeteer = require('puppeteer');
const fs = require('fs');
const script = fs.readFileSync(require('path').join(__dirname, '..', 'real-predictor.user.js'), 'utf8').replace('saver: true }', 'saver: false, onStats: false }').replace('const GAME_VIEW = false;', 'const GAME_VIEW = true;')
  .replace('}, 36000);', '}, 4000);').replace('Date.now() - lastLiveCheck < 69000', 'Date.now() - lastLiveCheck < 3000').replace('Date.now() - lastAutoRun < 180000', 'Date.now() - lastAutoRun < 3000').replace("attachShadow({ mode: 'closed' })", "attachShadow({ mode: 'open' })");
const now = Date.now(), T = { 1: { id: 1, key: 'IND', name: 'Pacers' }, 2: { id: 2, key: 'CLE', name: 'Cavaliers' }, 5: { id: 5, key: 'BOS', name: 'Celtics' }, 6: { id: 6, key: 'DAL', name: 'Mavericks' } };
const ind = { id: 77, sport: 'nba', season: 2026, status: 'scheduled', awayTeamId: 1, homeTeamId: 2, awayTeam: T[1], homeTeam: T[2], dateTime: new Date(now + 2 * 3600e3).toISOString(), period: 0, awayTeamScore: 0, homeTeamScore: 0 };
const wild = { id: 2026020431, sport: 'nhl', season: 2026, status: 'inprogress', awayTeamId: 30, homeTeamId: 24, awayTeam: { id: 30, sport: 'nhl', key: 'MIN', name: 'Wild', displayName: 'Wild' }, homeTeam: { id: 24, sport: 'nhl', key: 'ANA', name: 'Ducks', displayName: 'Ducks' }, dateTime: new Date(now - 3600e3).toISOString(), period: 2, periodName: '2nd', timeRemainingMinutes: 11, timeRemainingSeconds: 4, awayTeamScore: 1, homeTeamScore: 2 };
const slateReads = [];
const pick = (market, p, c, against) => ({ market, pick: p, confidence: c, team: 'CLE', counts: 'score', reason: 'r', against });
const saved = (label, names, start, picks) => ({ at: now - 3 * 3600e3, ver: '1.21.0', start, kind: 'pre', label, sport: 'nba', names, bar: 60, pred: { summary: 's', winner: { team: names.h[2], win_probability: 64 }, projected_points: { away: 104, home: 112 }, team_picks: picks, player_props: [] } });
const store = { settings: { apiKey: 'sk-ant-test', model: 'claude-sonnet-5-5', auto: true, dailyBudget: 30, open: true, pinned: true, minConf: 60 },
  lastGame: { id: 55, sport: 'nba' }, // the game you looked at last: BOS @ DAL
  'pred:nba:55': saved('BOS @ DAL', { a: ['BOS', 'Boston', 'Celtics'], h: ['DAL', 'Dallas', 'Mavericks'] }, new Date(now - 4 * 3600e3).toISOString(), [pick('Spread', 'DAL +6.5', 66, 'BOS won both meetings by 10+')]),
  'pred:nba:77': saved('IND @ CLE', { a: ['IND', 'Indiana', 'Pacers'], h: ['CLE', 'Cleveland', 'Cavaliers'] }, ind.dateTime, [pick('Spread', 'CLE -5.5', 71, 'IND are 8-2 on the road'), pick('Moneyline', 'CLE', 74, 'Mobley is questionable')]) };
const page = `<!doctype html><html><head><title>Pacers vs Cavaliers Predictions, Odds & Preview - Dec 2, 2026 | Real Sports App</title></head><body style="background:#000;color:#ddd"><h1>Game</h1><script>
const appFetch=window.fetch; setInterval(()=>appFetch('https://web.realapp.com/livefeed/all/feed',{headers:{'real-request-token':'t'+Date.now()}}),2000);</script></body></html>`; // (Real opened it from its cache: no feed asked for)
let checks = 0, wrong = 0;
const check = (what, ok, got) => { checks++; if (!ok) wrong++; console.log(`${ok ? 'ok   ' : 'WRONG'} ${what}${got !== undefined ? ` → ${typeof got === 'string' ? got : JSON.stringify(got)}` : ''}`); };
const sleep = ms => new Promise(r => setTimeout(r, ms));
(async () => {
  const b = await puppeteer.launch({ args: ['--no-sandbox'] });
  const errs = [], methods = new Set();
  // a tab on Real: its page (html), the stand-in Real (GET only) and the stand-in Tampermonkey with the script at document start
  const openTab = async (html, st = store) => {
    const pg = await b.newPage(); await pg.setViewport({ width: 1400, height: 1100 });
    pg.on('pageerror', e => errs.push(String(e)));
    await pg.setRequestInterception(true);
    pg.on('request', r => { const u = r.url();
      if (u.startsWith('https://www.realapp.com/')) return r.respond({ contentType: 'text/html', body: html });
      if (u.startsWith('https://web.realapp.com/')) { const cors = { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*' };
        if (r.method() === 'OPTIONS') return r.respond({ status: 204, headers: cors, body: '' }); methods.add(r.method());
        const path = u.split('?')[0]; let body = {};
        if (/\/games\/77\/sport\/nba\/light$/.test(path)) body = { game: ind };
        else if (/\/home\/[a-z]+\/day\/next$/.test(path)) { slateReads.push(u.replace('https://web.realapp.com', '')); body = /\/home\/nhl\//.test(path) && /day=2026-12-01/.test(u) ? { content: { day: '2026-12-01', games: [wild] } } : { content: { games: [] } }; }
        else if (/\/games\/2026020431\/sport\/nhl\/light$/.test(path)) body = { game: wild };
        else if (/\/games\/55\/sport\/nba\/light$/.test(path)) body = { game: { ...ind, id: 55, awayTeamId: 5, homeTeamId: 6, awayTeam: T[5], homeTeam: T[6], status: 'closed', isClosed: true } };
        return r.respond({ contentType: 'application/json', headers: cors, body: JSON.stringify(body) }); }
      return r.continue(); });
    await pg.evaluateOnNewDocument(`window.__store=${JSON.stringify(st)};
      window.GM_getValue=k=>window.__store[k]===undefined?undefined:JSON.parse(JSON.stringify(window.__store[k])); window.GM_setValue=(k,v)=>{window.__store[k]=JSON.parse(JSON.stringify(v))}; window.GM_deleteValue=k=>{delete window.__store[k]};
      window.unsafeWindow=window; window.GM_listValues=()=>Object.keys(window.__store); window.GM_setClipboard=()=>{}; window.GM_info={script:{version:'1.23.3'}}; window.__calls=0;
      window.GM_xmlhttpRequest=o=>{if(['api-web.nhle.com','site.api.espn.com','cdn.nba.com'].some(h=>String(o.url).startsWith('https://'+h+'/'))){setTimeout(()=>o.onerror&&o.onerror({status:0}),5);return {abort(){}};} /* 1.29: the outside scoreboards (the live clock) answer nothing here */ window.__calls++; setTimeout(()=>o.onload({status:500,responseText:'{}'}),10)};`);
    await pg.evaluateOnNewDocument(script);
    return pg;
  };
  const p = await openTab(page);
  const root = () => p.evaluate(() => { const r = document.getElementById('real-predictor')?.shadowRoot; return r ? { txt: r.textContent.replace(/\s+/g, ' '), html: r.innerHTML } : { txt: '', html: '' }; });
  await p.goto('https://www.realapp.com/IndCleGame9');
  await sleep(8000);
  let s = await root();
  check('a game Real opened from its cache (no feed) is found by the page title\'s teams: the panel shows IND @ CLE, not the last game (BOS @ DAL)', /IND @ CLE/.test(s.txt) && !/BOS @ DAL/.test(s.txt) && !/last game you opened/.test(s.txt), (s.txt.match(/^.{0,90}/) || [''])[0]);
  check('…its picks are the reading saved for it, in their grade band\'s colour', ((c71) => c71(71) && c71(74))(n => new RegExp(`<span class="conf g-c[^"]*" style="--p: ?${n};?">${n}<small[^>]*>%</small></span>`).test(s.html)) /* (1.82.0, the look: the same span, its % a small sign and a ring at that very number beside it) */, (s.html.match(/<span class="conf [^"]*"[^>]*>\d+.{0,30}<\/span>/g) || []).slice(0, 3));
  check('…and its picks have their risk fold even though the reading is from before 1.22: its own case against it', /<b>Against it<\/b><span class="cv"><\/span><\/button><div class="risk">IND are 8-2 on the road/.test(s.html), (s.html.match(/<div class="rkf">.{0,160}/) || ['(no fold)'])[0]);
  const shown = await p.evaluate(async () => { const r = document.getElementById('real-predictor').shadowRoot, row = [...r.querySelectorAll('.row')].find(x => /CLE [-−]5\.5/.test(x.textContent)); /* (1.69.0 (r), R4: one minus on one screen, "CLE −5.5") */ if (!row) return 'no row'; const b = row.querySelector(':scope > .lkf > .rkf > .rkh'); /* (1.82.0, the look: a card's risk stands in its foot, under "Same call", whose fold is a .rkh too: the risk's own is asked for) */ if (!b) return 'no fold'; b.click(); await new Promise(res => setTimeout(res, 50)); const box = b.parentElement.querySelector(':scope > .risk'); return box ? getComputedStyle(box).display : 'no box'; });
  check('…a click opens it (1.24: a fold, not a hover box)', shown === 'block', shown);
  check('…the page\'s address is remembered for next time', await p.evaluate(() => window.__store.paths && window.__store.paths['/IndCleGame9'] && window.__store.paths['/IndCleGame9'].id === 77), await p.evaluate(() => window.__store.paths));
  // now a game the panel has never seen, also opened from Real's cache
  await p.evaluate(() => { history.pushState({}, '', '/LalHouGame7'); document.title = 'Lakers vs Rockets Predictions, Odds & Preview - Dec 2, 2026 | Real Sports App'; });
  await sleep(9000);
  s = await root();
  check('a game the panel has never seen isn\'t passed off as the last one: the panel says it can\'t tell which game this is, and that reloading picks it up', /Real opened this game from its own cache without loading it, so the panel can't tell which game it is\. Reload the page \(F5\) and it picks it up\./.test(s.txt), (s.txt.match(/Real opened this game[^.]*\./) || ['(no notice)'])[0]);
  check('…and the problem log keeps the page\'s address and title, to look into', await p.evaluate(() => JSON.stringify(window.__store).includes('Could not tell which game this page is') && JSON.stringify(window.__store).includes('/LalHouGame7') && JSON.stringify(window.__store).includes('Lakers vs Rockets')));
  // 1.23.1 — the report's "/yOTEivFEEL9bb · "Games"": a page of Real's with a short address that isn't a game (its title names no two teams)
  await p.evaluate(() => { history.pushState({}, '', '/yOTEivFEEL9bb'); document.title = 'Games'; });
  await sleep(9000);
  s = await root();
  check('a page that isn\'t a game (titled "Games") is no game the panel "can\'t tell": no notice, nothing in the problem log', !/Real opened this game from its own cache/.test(s.txt) && !(await p.evaluate(() => JSON.stringify(window.__store).includes('/yOTEivFEEL9bb'))), (s.txt.match(/Real opened this game[^.]*\./) || ['(no notice)'])[0]);
  check('no Claude call was needed (the readings were saved)', await p.evaluate(() => window.__calls) === 0, await p.evaluate(() => window.__calls));
  // 1.23.2 — the report's next line: the same address, its title now "Wild vs Ducks Live Score & Player Stats - Dec 1, 2026" — a game never
  // read before, opened from Real's cache: found on that day's games on Real (the slate Real's home page reads), the likeliest sport first
  const before = slateReads.length;
  await p.evaluate(() => { document.title = 'Wild vs Ducks Live Score & Player Stats - Dec 1, 2026 | Real Sports App'; });
  await sleep(9000);
  s = await root();
  const st2 = await p.evaluate(() => ({ last: window.__store.lastGame, path: (window.__store.paths || {})['/yOTEivFEEL9bb'] }));
  check('a game never read before, opened from Real\'s cache, is found on that day\'s games on Real by the title\'s two teams (Wild @ Ducks, Dec 1)', st2.last && st2.last.id === 2026020431 && st2.last.sport === 'nhl' && st2.path && st2.path.id === 2026020431 && !/Real opened this game from its own cache/.test(s.txt), st2);
  check('…reading Dec 1\'s slate, a few GETs at most, and stopping at the first match', slateReads.length - before >= 1 && slateReads.length - before <= 11 && slateReads.slice(before).every(x => /day=2026-12-01/.test(x)) && /\/home\/nhl\//.test(slateReads[slateReads.length - 1]), slateReads.slice(before));
  // 1.23.3 — the report after that: the same page in a tab where Real served everything from its cache and made no request at all — no sign-in
  // to borrow, so nothing can be looked up yet: the panel says so (and logs nothing); the moment Real's page asks for anything, it finds the game
  const quiet = `<!doctype html><html><head><title>Wild vs Ducks Live Score & Player Stats - Dec 1, 2026 | Real Sports App</title></head><body style="background:#000;color:#ddd"><h1>Game</h1><script>
const appFetch=window.fetch; window.__wake=()=>{ appFetch('https://web.realapp.com/livefeed/all/feed',{headers:{'real-request-token':'t'+Date.now()}}); };</script></body></html>`;
  const p2 = await openTab(quiet, { ...store, paths: {} });
  await p2.goto('https://www.realapp.com/yOTEivFEEL9bb');
  await sleep(8000);
  const q = await p2.evaluate(() => { const r = document.getElementById('real-predictor')?.shadowRoot; return { txt: r ? r.textContent.replace(/\s+/g, ' ') : '', logged: JSON.stringify(window.__store).includes('Could not tell which game'), net: JSON.stringify(window.__store.net || {}) }; });
  check('a tab Real signed nothing in (it served the game from its cache and made no request): the panel says why it can\'t look the game up yet, and how to wake it — nothing logged, nothing read', /hasn't signed this page in yet, so the panel can't look the game up\. Click Real's Feed or Game tab \(or reload the page\)/.test(q.txt) && !q.logged && !/web\.realapp\.com/.test(q.net), { notice: (q.txt.match(/Real opened this game[^.]*\./) || [''])[0], logged: q.logged });
  await p2.evaluate(() => window.__wake()); // you click Real's Feed tab: Real's page asks for something, signed in
  await sleep(6000);
  const q2 = await p2.evaluate(() => ({ last: window.__store.lastGame, path: (window.__store.paths || {})['/yOTEivFEEL9bb'], logged: JSON.stringify(window.__store).includes('Could not tell which game') }));
  check('…and the moment Real\'s page signs in, the panel looks the game up by itself and switches to it (Wild @ Ducks)', q2.last && q2.last.id === 2026020431 && q2.path && q2.path.id === 2026020431 && !q2.logged, q2);
  check('only GETs went to Real', [...methods].every(m => m === 'GET'), [...methods]);
  console.log('errors ' + JSON.stringify(errs));
  console.log(`${checks} checks, ${wrong} wrong`);
  await b.close();
  if (wrong || errs.length) process.exitCode = 1;
})();
