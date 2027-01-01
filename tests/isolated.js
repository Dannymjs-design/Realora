// 1.23.8, in a browser — "still not working" after 1.23.5–1.23.7: Tampermonkey can run a script in its own space beside the page (an
// isolated world: the page's DOM is shared, its JavaScript isn't). There the panel's listening and Real's own reader can't reach Real's
// page — nothing heard, nothing reported. This test runs the script exactly that way (Chrome's isolated world, as an extension gets it) on a
// page that does what Real's does (webpack, the browser's fetch kept from its own start, signed reads read with .json(), its own reader):
//  1. started at document start beside the page: the panel puts a listener into the page, hears Real's page (which kind of sign-in only),
//     finds the game from its feed, and its reads carry the sign-in Real's page used — made in the page, never handed to the panel;
//  2. started late beside the page (Real's code first): the panel reads through Real's own reader, in the page, with Real's own sign-in;
// and neither world gets a sign-in value in the report or storage; GET only; no Claude call needed for the checks.
const puppeteer = require('puppeteer');
const fs = require('fs');
const script = fs.readFileSync(require('path').join(__dirname, '..', 'real-predictor.user.js'), 'utf8').replace('saver: true }', 'saver: false, onStats: false }')
  .replace('}, 36000);', '}, 4000);').replace('Date.now() - lastLiveCheck < 69000', 'Date.now() - lastLiveCheck < 3000').replace('Date.now() - lastAutoRun < 180000', 'Date.now() - lastAutoRun < 3000').replace("attachShadow({ mode: 'closed' })", "attachShadow({ mode: 'open' })");
const now = Date.now(), T = { 1: { id: 1, key: 'IND', name: 'Pacers' }, 2: { id: 2, key: 'CLE', name: 'Cavaliers' }, 8: { id: 8, key: 'CHA', name: 'Hornets' }, 9: { id: 9, key: 'ORL', name: 'Magic' } };
const ind = { id: 77, sport: 'nba', season: 2026, status: 'scheduled', awayTeamId: 1, homeTeamId: 2, awayTeam: T[1], homeTeam: T[2], dateTime: new Date(now + 2 * 3600e3).toISOString(), period: 0, awayTeamScore: 0, homeTeamScore: 0 };
const cha = { ...ind, id: 88, awayTeamId: 8, homeTeamId: 9, awayTeam: T[8], homeTeam: T[9] };
const pick = (market, p, c) => ({ market, pick: p, confidence: c, team: 'CLE', counts: 'score', reason: 'r', against: 'a' });
const store0 = { settings: { apiKey: 'sk-ant-test', model: 'claude-sonnet-5-5', auto: true, dailyBudget: 30, open: true, pinned: true, minConf: 60 },
  'pred:nba:77': { at: now - 3 * 3600e3, ver: '1.23.3', start: ind.dateTime, kind: 'pre', label: 'IND @ CLE', sport: 'nba', names: { a: ['IND', 'Indiana', 'Pacers'], h: ['CLE', 'Cleveland', 'Cavaliers'] }, bar: 60,
    pred: { summary: 's', winner: { team: 'Cavaliers', win_probability: 64 }, projected_points: { away: 104, home: 112 }, team_picks: [pick('Spread', 'CLE -5.5', 71), pick('Moneyline', 'CLE', 74)], player_props: [] } } };
// Real's page: webpack, node-fetch's shim (the browser's fetch kept from its own start), its own reader in a webpack module
const page = (title, gid) => `<!doctype html><html><head><title>${title}</title></head><body style="background:#000;color:#ddd"><h1>Game</h1><script>
self.webpackChunkreal = self.webpackChunkreal || [];
var nodeFetch = (function () { var r = self; var t = r.fetch; return t; })();
async function realRequest(e, o) { /* RealRequestToken RealSessionToken no-cache */ o = o || {}; var y = { method: o.method || 'GET', cache: 'no-cache', headers: Object.assign({ Accept: 'application/json', 'real-device-uuid': 'u', 'real-request-token': 't' + Date.now(), 'real-session-token': 'sess' }, o.headers || {}) }; if (o.signal) y.signal = o.signal; var v = await nodeFetch(e, y), C = await v.json(); if (v.ok) return C; var err = new Error('Request failed'); err.statusCode = v.status; throw err; }
var store = { HasAuthInfo: true, GetUrl: function () { return 'https://web.realapp.com'; } }; store.Game = { Get: function (p, t) { return realRequest('https://web.realapp.com' + p, Object.assign({ method: 'GET', headers: { 'real-auth-info': 'u!d!t' } }, t || {})); } };
var req = function (id) { return String(id) === '68822' ? { Z: store } : String(id) === '58872' ? { Z: realRequest } : {}; }; req.m = { 101: function () {}, 58872: function () { /* RealRequestToken RealSessionToken no-cache */ }, 68822: function () { /* new ApiDalStore(ApiEndpoint, { publicUrl: MobileWebApiEndpoint }) */ } };
self.webpackChunkreal.push = function (d) { if (d && typeof d[2] === 'function') d[2](req); return Array.prototype.push.call(this, d); };
setTimeout(function () { realRequest('https://web.realapp.com/games/${gid}/sport/nba/feed'); }, 150);
setInterval(function () { realRequest('https://web.realapp.com/livefeed/all/feed'); }, 2000);
</script></body></html>`;
let checks = 0, wrong = 0;
const check = (what, ok, got) => { checks++; if (!ok) wrong++; console.log(`${ok ? 'ok   ' : 'WRONG'} ${what}${got !== undefined ? ` → ${typeof got === 'string' ? got : JSON.stringify(got)}` : ''}`); };
const sleep = ms => new Promise(r => setTimeout(r, ms));
(async () => {
  const b = await puppeteer.launch({ args: ['--no-sandbox'] });
  const errs = [], methods = new Set();
  // the stand-in Tampermonkey, in the extension's own space (worldName): storage kept in the shared sessionStorage
  const stand = store => `window.__store = JSON.parse(sessionStorage.getItem('gm') || ${JSON.stringify(JSON.stringify(store))});
    window.GM_getValue=k=>window.__store[k]===undefined?undefined:JSON.parse(JSON.stringify(window.__store[k])); window.GM_setValue=(k,v)=>{window.__store[k]=JSON.parse(JSON.stringify(v)); sessionStorage.setItem('gm', JSON.stringify(window.__store));}; window.GM_deleteValue=k=>{delete window.__store[k]; sessionStorage.setItem('gm', JSON.stringify(window.__store));};
    window.unsafeWindow=window; window.GM_listValues=()=>Object.keys(window.__store); window.GM_setClipboard=t=>{sessionStorage.setItem('clip', t)}; try { Object.defineProperty(navigator, 'clipboard', { value: { writeText: t => { sessionStorage.setItem('clip', t); return Promise.resolve(); } } }); } catch (e) { } window.GM_info={script:{version:'1.23.8'}};
    window.GM_xmlhttpRequest=o=>{if(['api-web.nhle.com','site.api.espn.com','cdn.nba.com'].some(h=>String(o.url).startsWith('https://'+h+'/'))){setTimeout(()=>o.onerror&&o.onerror({status:0}),5);return {abort(){}};} /* 1.29: the outside scoreboards (the live clock) answer nothing here */ sessionStorage.setItem('calls', +(sessionStorage.getItem('calls')||0)+1); setTimeout(()=>o.onload({status:500,responseText:'{}'}),10)};`;
  const openTab = async (html, store, late) => {
    const pg = await b.newPage(); await pg.setViewport({ width: 1400, height: 1100 });
    const reads = []; pg.on('pageerror', e => errs.push(String(e)));
    await pg.setRequestInterception(true);
    pg.on('request', r => { const u = r.url();
      if (u.startsWith('https://www.realapp.com/')) return r.respond({ contentType: 'text/html', body: html });
      if (u.startsWith('https://web.realapp.com/')) { const cors = { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*' };
        if (r.method() === 'OPTIONS') return r.respond({ status: 204, headers: cors, body: '' }); methods.add(r.method());
        const path = u.split('?')[0]; let body = {};
        if (!/\/feed$/.test(path)) reads.push({ path: path.replace('https://web.realapp.com', ''), token: !!r.headers()['real-request-token'], session: !!r.headers()['real-session-token'], auth: !!r.headers()['real-auth-info'], method: r.method() });
        if (/\/games\/77\/sport\/nba\/(light|feed)$/.test(path)) body = { game: ind };
        else if (/\/games\/88\/sport\/nba\/(light|feed)$/.test(path)) body = { game: cha };
        else if (/\/home\/nba\/day\/next$/.test(path)) body = { content: { games: [ind] } }; // (1.99.0: the night's list, where the page's game is picked)
        return r.respond({ contentType: 'application/json', headers: cors, body: JSON.stringify(body) }); }
      return r.continue(); });
    const cdp = await pg.target().createCDPSession(); await cdp.send('Page.enable'); await cdp.send('Runtime.enable');
    if (!late) await cdp.send('Page.addScriptToEvaluateOnNewDocument', { source: stand(store) + '\n' + script, worldName: 'tampermonkey' });
    return { pg, reads, cdp, runLate: async () => { // late: in the extension's space, after Real's code has run
      const tree = await cdp.send('Page.getFrameTree'); const { executionContextId } = await cdp.send('Page.createIsolatedWorld', { frameId: tree.frameTree.frame.id, worldName: 'tampermonkey' });
      await cdp.send('Runtime.evaluate', { expression: stand(store) + '\n' + script, contextId: executionContextId }); } };
  };
  const root = pg => pg.evaluate(() => { const r = document.getElementById('real-predictor')?.shadowRoot; return r ? [...r.children].filter(e => e.tagName !== 'STYLE').map(e => e.textContent).join(' ').replace(/\s+/g, ' ') : ''; });
  const report = async pg => { await pg.evaluate(() => { const r = document.getElementById('real-predictor')?.shadowRoot; r?.querySelector('[data-act="nvSet"]')?.click(); r?.querySelector('[data-act="diag"]')?.click(); }); await sleep(400);
    await pg.evaluate(() => document.getElementById('real-predictor')?.shadowRoot?.querySelector('[data-act="diagCopy"]')?.click()); await sleep(500);
    return pg.evaluate(() => sessionStorage.getItem('clip') || ''); };

  // 1. beside the page, at document start
  const t1 = await openTab(page('Pacers vs Cavaliers Predictions, Odds & Preview - Dec 2, 2026 | Real Sports App', 77), store0, false);
  await t1.pg.goto('https://www.realapp.com/IndCleGame1');
  await sleep(9000);
  const w1 = await t1.pg.evaluate(() => ({ fetchIsAgent: /seen\(String\(url\)/.test(String(window.fetch)), panel: !!document.getElementById('real-predictor') }));
  check('beside the page (the extension\'s own space): the panel put its listener into Real\'s page, and the panel is up', w1.fetchIsAgent && w1.panel, w1);
  let txt = await root(t1.pg);
  check('…it found this page\'s game from Real\'s page (IND @ CLE)', (await t1.pg.evaluate(() => { const g = document.getElementById('real-predictor')?.shadowRoot?.querySelector('.gp'); return g ? g.textContent : ''; })).replace(/\s+/g, ' ').match(/IND.*CLE/) != null, (txt.match(/^.{0,100}/) || [''])[0]);
  const mine1 = t1.reads.filter(x => /\/games\/77\//.test(x.path));
  check('…its reads went out GET with the sign-in Real\'s page used (made in the page — the panel never holds it)', mine1.length >= 1 && mine1.every(x => x.method === 'GET' && x.token && x.session), mine1.slice(0, 3));
  let rep = await report(t1.pg);
  const line1 = rep.split('\n').find(l => /^Real's sign-in on this tab/.test(l)) || '';
  check('…the report: Real\'s page heard with its own sign-in headers, the panel runs beside the page through its listener', /asked web\.realapp\.com ×[1-9]\d* \([1-9]\d* with its own sign-in headers/.test(line1) && /it runs beside Real's page \(Tampermonkey's own space/.test(line1), line1);
  check('…and no sign-in value anywhere in the report or the stored data', !/t1\d{12}|sess\b|real-request-token|sk-ant/.test(rep) && !/t1\d{12}|"sess"/.test(await t1.pg.evaluate(() => sessionStorage.getItem('gm') || '')), '');
  await t1.pg.close();

  // 2. beside the page, late (Real's code first): Real's own reader, in the page
  const t2 = await openTab(page('Hornets vs Magic Predictions, Odds & Preview - Dec 2, 2026 | Real Sports App', 88), store0, true);
  await t2.pg.goto('https://www.realapp.com/ChaOrlGame2'); await sleep(1500);
  await t2.runLate();
  await sleep(14000);
  const mine2 = t2.reads.filter(x => /\/games\/88\//.test(x.path));
  check('late beside the page: the panel reads this game through Real\'s own reader in the page — GET, Real\'s own sign-in on each read', mine2.length >= 1 && mine2.every(x => x.method === 'GET' && x.token && x.session && x.auth), mine2.slice(0, 3));
  txt = await root(t2.pg);
  check('…no "can\'t read Real" and no waiting for Real\'s sign-in', !/Can't read Real on this tab/.test(txt) && !/Waiting for Real's sign-in/.test(txt), (txt.match(/^.{0,140}/) || [''])[0]);
  const st2 = JSON.parse(await t2.pg.evaluate(() => sessionStorage.getItem('gm') || '{}'));
  check('…and no late-start problem in the log: Real\'s own reader took over, so the panel works (1.24.1 — the report\'s sign-in line still says it)', !Object.values(st2.diag?.items || {}).some(x => x.kind === "The panel started after Real's page"), Object.values(st2.diag?.items || {}).map(x => `${x.kind} — ${x.detail}`.slice(0, 160)));
  check('…and the page wasn\'t reloaded', (await t2.pg.evaluate(() => performance.getEntriesByType('navigation')[0].type)) === 'navigate');
  await t2.pg.close();

  console.log('Real methods', JSON.stringify([...methods]));
  console.log(`${checks} checks, ${wrong} wrong`);
  console.log('errors', JSON.stringify(errs));
  await b.close();
})();
