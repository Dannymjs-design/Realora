// 1.23.4, in a browser — "still no luck … only loads that game": the panel heard nothing from Real's page ("Real's page asked
// web.realapp.com ×0" for 45 minutes). Real's app takes the browser's fetch once, when its code loads (its bundle's node-fetch shim:
// `module.exports = self.fetch`), so a script Tampermonkey starts after that hears none of Real's reads. This page does what Real's does —
// a webpack global, the browser's fetch kept from the start, signed reads to web.realapp.com read with .json() — and the stand-in
// Tampermonkey starts the script late (after the page has loaded) on the loads the test says. Checked:
//  1. late on the first load, in time after a reload: the panel reloads once by itself, then hears Real's sign-in and the game, and counts
//     the reload as having helped; the problem log says what happened;
//  2. late every time where reloading hasn't helped: no reload; the game is still found from the answers Real's page reads (not the last
//     game passed off as this one); the 🔧 report says the panel started late and why it wasn't reloaded;
//  3. a game with no saved reading, late, its feed loaded before the script started: found from the browser's list of what the page loaded,
//     and the panel says to reload the page — never "click Real's Feed or Game tab", which can't help here.
// GET only to Real; no Claude call is needed.
const puppeteer = require('puppeteer');
const fs = require('fs');
const script = fs.readFileSync(require('path').join(__dirname, '..', 'real-predictor.user.js'), 'utf8').replace('saver: true }', 'saver: false, onStats: false }')
  .replace('}, 36000);', '}, 4000);').replace('Date.now() - lastLiveCheck < 69000', 'Date.now() - lastLiveCheck < 3000').replace('Date.now() - lastAutoRun < 180000', 'Date.now() - lastAutoRun < 3000').replace("attachShadow({ mode: 'closed' })", "attachShadow({ mode: 'open' })");
const now = Date.now(), T = { 1: { id: 1, key: 'IND', name: 'Pacers' }, 2: { id: 2, key: 'CLE', name: 'Cavaliers' }, 5: { id: 5, key: 'BOS', name: 'Celtics' }, 6: { id: 6, key: 'DAL', name: 'Mavericks' }, 8: { id: 8, key: 'CHA', name: 'Hornets' }, 9: { id: 9, key: 'ORL', name: 'Magic' } };
const ind = { id: 77, sport: 'nba', season: 2026, status: 'scheduled', awayTeamId: 1, homeTeamId: 2, awayTeam: T[1], homeTeam: T[2], dateTime: new Date(now + 2 * 3600e3).toISOString(), period: 0, awayTeamScore: 0, homeTeamScore: 0 };
const cha = { ...ind, id: 88, awayTeamId: 8, homeTeamId: 9, awayTeam: T[8], homeTeam: T[9] };
const pick = (market, p, c) => ({ market, pick: p, confidence: c, team: 'CLE', counts: 'score', reason: 'r', against: 'a' });
const saved = (label, names, start, picks) => ({ at: now - 3 * 3600e3, ver: '1.23.3', start, kind: 'pre', label, sport: 'nba', names, bar: 60, pred: { summary: 's', winner: { team: names.h[2], win_probability: 64 }, projected_points: { away: 104, home: 112 }, team_picks: picks, player_props: [] } });
const baseStore = () => ({ settings: { apiKey: 'sk-ant-test', model: 'claude-sonnet-5-5', auto: true, dailyBudget: 30, open: true, pinned: true, minConf: 60 },
  lastGame: { id: 55, sport: 'nba' }, // the game looked at last: BOS @ DAL
  'pred:nba:55': saved('BOS @ DAL', { a: ['BOS', 'Boston', 'Celtics'], h: ['DAL', 'Dallas', 'Mavericks'] }, new Date(now - 4 * 3600e3).toISOString(), [pick('Spread', 'DAL +6.5', 66)]),
  'pred:nba:77': saved('IND @ CLE', { a: ['IND', 'Indiana', 'Pacers'], h: ['CLE', 'Cleveland', 'Cavaliers'] }, ind.dateTime, [pick('Spread', 'CLE -5.5', 71), pick('Moneyline', 'CLE', 74)]) });
// Real's page, as its bundle does it: a webpack global, and the browser's fetch kept from the moment its code ran (node-fetch's browser shim)
// With `reader`, also as Real's bundle has it: webpack hands its require to a chunk's start-up function, and one module's function reads Real
// with Real's own sign-in (made fresh on each read) — 1.23.6 reads through it when no sign-in was heard.
const page = (title, gid, reader = false) => `<!doctype html><html><head><title>${title}</title></head><body style="background:#000;color:#ddd"><h1>Game</h1><script>
self.webpackChunkreal = self.webpackChunkreal || [];
var nodeFetch = (function () { var r = self; var t = r.fetch; t.default = r.fetch.bind(r); return t; })();
${reader ? `async function realRequest(e, o) { /* RealRequestToken RealSessionToken no-cache */ o = o || {}; var y = { method: o.method || 'GET', cache: 'no-cache', headers: Object.assign({ Accept: 'application/json', 'real-device-uuid': 'u', 'real-request-token': 't' + Date.now(), 'real-session-token': 'sess' }, o.headers || {}) }; if (o.signal) y.signal = o.signal; var v = await nodeFetch(e, y), C = await v.json(); if (v.ok) return C; var err = new Error('Request failed'); err.statusCode = v.status; throw err; }
var store = { HasAuthInfo: true, GetUrl: function () { return 'https://web.realapp.com'; } }; store.Game = { Get: function (p, t) { return realRequest('https://web.realapp.com' + p, Object.assign({ method: 'GET', headers: { 'real-auth-info': 'u!d!t' } }, t || {})); } };
var req = function (id) { return String(id) === '68822' ? { Z: store } : String(id) === '58872' ? { Z: realRequest } : {}; }; req.m = { 101: function () {}, 58872: function () { /* RealRequestToken RealSessionToken no-cache */ }, 68822: function () { /* new ApiDalStore(ApiEndpoint, { publicUrl: MobileWebApiEndpoint }) */ } };
self.webpackChunkreal.push = function (d) { if (d && typeof d[2] === 'function') d[2](req); return Array.prototype.push.call(this, d); };` : ''}
function api(path) { return nodeFetch('https://web.realapp.com' + path, { method: 'GET', cache: 'no-cache', headers: { Accept: 'application/json', 'real-device-uuid': 'u', 'real-request-token': 't' + Date.now() } }).then(function (v) { return v.json(); }); }
setTimeout(function () { api('/games/${gid}/sport/nba/feed'); }, 150);
setInterval(function () { api('/livefeed/all/feed'); }, 2000);
</script></body></html>`;
let checks = 0, wrong = 0;
const check = (what, ok, got) => { checks++; if (!ok) wrong++; console.log(`${ok ? 'ok   ' : 'WRONG'} ${what}${got !== undefined ? ` → ${typeof got === 'string' ? got : JSON.stringify(got)}` : ''}`); };
const sleep = ms => new Promise(r => setTimeout(r, ms));
(async () => {
  const b = await puppeteer.launch({ args: ['--no-sandbox'] });
  const errs = [], methods = new Set(), reads = [];
  // mode: 'late-first' (late on the first load only), 'always-late'
  const openTab = async (html, store, mode) => {
    const pg = await b.newPage(); await pg.setViewport({ width: 1400, height: 1100 });
    pg.on('pageerror', e => errs.push(String(e)));
    await pg.setRequestInterception(true);
    pg.on('request', r => { const u = r.url();
      if (u.startsWith('https://www.realapp.com/')) return r.respond({ contentType: 'text/html', body: html });
      if (u.startsWith('https://web.realapp.com/')) { const cors = { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*' };
        if (r.method() === 'OPTIONS') return r.respond({ status: 204, headers: cors, body: '' }); methods.add(r.method());
        const path = u.split('?')[0]; let body = {};
        if (!/\/(feed)$/.test(path)) reads.push({ path: path.replace('https://web.realapp.com', ''), token: !!r.headers()['real-request-token'], session: !!r.headers()['real-session-token'], auth: !!r.headers()['real-auth-info'], method: r.method() });
        if (/\/games\/77\/sport\/nba\/(light|feed)$/.test(path)) body = { game: ind };
        else if (/\/games\/88\/sport\/nba\/(light|feed)$/.test(path)) body = { game: cha };
        else if (/\/home\/nba\/day\/next$/.test(path)) body = { content: { games: [ind] } }; // (1.99.0: the night's list, where the page's game is picked)
        return r.respond({ contentType: 'application/json', headers: cors, body: JSON.stringify(body) }); }
      return r.continue(); });
    // the stand-in Tampermonkey: storage kept across reloads (as Tampermonkey's is); the script started at document start, or late
    await pg.evaluateOnNewDocument(`window.__store = JSON.parse(sessionStorage.getItem('gm') || ${JSON.stringify(JSON.stringify(store))});
      window.GM_getValue=k=>window.__store[k]===undefined?undefined:JSON.parse(JSON.stringify(window.__store[k])); window.GM_setValue=(k,v)=>{window.__store[k]=JSON.parse(JSON.stringify(v)); sessionStorage.setItem('gm', JSON.stringify(window.__store));}; window.GM_deleteValue=k=>{delete window.__store[k]; sessionStorage.setItem('gm', JSON.stringify(window.__store));};
      window.unsafeWindow=window; window.GM_listValues=()=>Object.keys(window.__store); window.GM_setClipboard=t=>{window.__clip=t}; window.GM_info={script:{version:'1.23.4'}}; window.__calls=0;
      window.GM_xmlhttpRequest=o=>{if(['api-web.nhle.com','site.api.espn.com','cdn.nba.com'].some(h=>String(o.url).startsWith('https://'+h+'/'))){setTimeout(()=>o.onerror&&o.onerror({status:0}),5);return {abort(){}};} /* 1.29: the outside scoreboards (the live clock) answer nothing here */ window.__calls++; setTimeout(()=>o.onload({status:500,responseText:'{}'}),10)};
      window.__loads = +(sessionStorage.getItem('loads') || 0) + 1; sessionStorage.setItem('loads', window.__loads);`);
    await pg.evaluateOnNewDocument(`window.__SCRIPT = ${JSON.stringify(script)};
      (function () { var run = function () { (0, eval)(window.__SCRIPT); };
        if (${JSON.stringify(mode)} === 'always-late' || window.__loads === 1) addEventListener('load', function () { setTimeout(run, 500); }); else run(); })();`);
    return pg;
  };
  const root = p => p.evaluate(() => { const r = document.getElementById('real-predictor')?.shadowRoot; if (!r) return ''; return [...r.children].filter(e => e.tagName !== 'STYLE').map(e => e.textContent).join(' ').replace(/\s+/g, ' '); });
  const report = async p => { await p.evaluate(() => { const r = document.getElementById('real-predictor')?.shadowRoot; r?.querySelector('[data-act="nvSet"]')?.click(); r?.querySelector('[data-act="diag"]')?.click(); }); await sleep(400);
    await p.evaluate(() => { window.__clip = null; try { Object.defineProperty(navigator, 'clipboard', { value: { writeText: t => { window.__clip = t; return Promise.resolve(); } } }); } catch (e) { } document.getElementById('real-predictor')?.shadowRoot?.querySelector('[data-act="diagCopy"]')?.click(); }); await sleep(500);
    return p.evaluate(() => window.__clip || ''); };

  // 1. late on the first load, in time after the reload
  const p1 = await openTab(page('Pacers vs Cavaliers Predictions, Odds & Preview - Dec 2, 2026 | Real Sports App', 77), baseStore(), 'late-first');
  await p1.goto('https://www.realapp.com/IndCleGame1');
  { const t0 = Date.now(); while (Date.now() - t0 < 20000 && (await p1.evaluate(() => window.__loads).catch(() => 0)) < 2) await sleep(300); }
  await sleep(6000);
  const loads = await p1.evaluate(() => window.__loads);
  check('late on the first load: the panel reloaded the page once by itself', loads === 2, loads);
  let st = await p1.evaluate(() => window.__store);
  check('…the problem log says Tampermonkey started it after Real\'s page, and that it reloaded once', Object.values(st.diag?.items || {}).some(x => x.kind === "The panel started after Real's page" && /Real's app (was )?already running/.test(x.detail) && /reloaded once to start in time/.test(x.detail)), Object.values(st.diag?.items || {}).map(x => `${x.kind} — ${x.detail}`));
  let txt = await root(p1);
  check('…after the reload it started in time: it hears Real\'s page and shows this game (IND @ CLE), not the last one', (await p1.evaluate(() => { const g = document.getElementById('real-predictor')?.shadowRoot?.querySelector('.gp'); return g ? g.textContent : ''; })).replace(/\s+/g, ' ').match(/IND.*CLE/) != null && !/BOS @ DAL/.test(txt) && !/Can't read Real on this tab/.test(txt), (txt.match(/^.{0,90}/) || [''])[0]);
  let rep = await report(p1);
  const line1 = rep.split('\n').find(l => /^Real's sign-in on this tab/.test(l)) || '';
  check('…the report: Real\'s page heard with its own sign-in, the panel started in time', /asked web\.realapp\.com ×[1-9]\d* \([1-9]\d* with its own sign-in headers/.test(line1) && /the panel started in time/.test(line1) && /the panel's sign-in: borrowed/.test(line1), line1);
  check('…and no sign-in value is in it', !/real-request-token|t17\d{11}|sk-ant/.test(rep), '');
  await sleep(10000);
  st = await p1.evaluate(() => window.__store);
  check('…15 s in, the reload is counted as having helped', st.lateStart && st.lateStart.helped === 1 && !st.lateStart.failed && !st.lateStart.pending, st.lateStart);
  await p1.close();

  // 2. late every time, where reloading hasn't helped: no reload; the game still found from what Real's page reads
  const s2 = { ...baseStore(), lateStart: { since: now - 3600e3, helped: 0, failed: 2 } };
  const p2 = await openTab(page('Pacers vs Cavaliers Predictions, Odds & Preview - Dec 2, 2026 | Real Sports App', 77), s2, 'always-late');
  await p2.goto('https://www.realapp.com/IndCleGame2');
  await sleep(9000);
  check('late, where reloading hasn\'t helped: no reload', await p2.evaluate(() => window.__loads) === 1, await p2.evaluate(() => window.__loads));
  txt = await root(p2);
  check('…the game is still found (from the answers Real\'s page read): IND @ CLE, not the last game', (await p2.evaluate(() => (window.__store.paths || {})['/IndCleGame2'] || {})).id === 77 && !/BOS @ DAL/.test(txt), (txt.match(/^.{0,90}/) || [''])[0]);
  rep = await report(p2);
  const line2 = rep.split('\n').find(l => /^Real's sign-in on this tab/.test(l)) || '';
  check('…the report says the panel started late, why it wasn\'t reloaded, and that Real\'s page went unheard', /asked web\.realapp\.com ×0 /.test(line2) && /answers Real's page read: [1-9]/.test(line2) && /the panel started LATE — after Real's page had loaded \(page complete, Real's app already running/.test(line2) && /not reloaded: reloading hasn't helped in this browser/.test(line2), line2);
  await p2.close();

  // 3. a game with no saved reading, late (a reload's own load): the panel says to reload — never to click Real's tabs
  const p3 = await openTab(page('Hornets vs Magic Predictions, Odds & Preview - Dec 2, 2026 | Real Sports App', 88), baseStore(), 'always-late');
  await p3.goto('https://www.realapp.com/ChaOrlGame3');
  await sleep(28000); // (the panel reloads the first load once; the reload's own load, late again, is never reloaded)
  txt = await root(p3);
  check('a game with no saved reading, late again after the panel\'s reload: the panel says it can\'t read Real on this tab and to reload — not to click Real\'s tabs', /Tampermonkey started the panel after Real's page had already loaded/.test(txt) && !/click Real's Feed or Game tab/i.test(txt), (txt.match(/Can't read Real[^.]*\.[^.]*\./) || [txt.slice(0, 160)])[0]);
  check('…the game is the one this page loaded before the script started (CHA @ ORL\'s feed), not the last game', !/BOS @ DAL/.test(txt) && !/Real opened this game from its own cache/.test(txt) && await p3.evaluate(() => window.__store.paths && window.__store.paths['/ChaOrlGame3'] && window.__store.paths['/ChaOrlGame3'].id === 88), await p3.evaluate(() => window.__store.paths));
  check('…reloaded once, never twice (the second load was itself a reload)', await p3.evaluate(() => window.__loads) === 2, await p3.evaluate(() => window.__loads));
  st = await p3.evaluate(() => window.__store);
  check('…counted as a reload that didn\'t help, and noted', st.lateStart && st.lateStart.failed === 1 && !st.lateStart.helped && Object.values(st.diag?.items || {}).some(x => x.kind === "A reload didn't fix the late start"), st.lateStart);
  check('no Claude call was needed', await p3.evaluate(() => window.__calls) === 0, await p3.evaluate(() => window.__calls));
  // 4. (1.23.6) late every time, but Real's own reader is there: no reload — the panel reads through it, with Real's own sign-in on each read
  reads.length = 0;
  const p4 = await openTab(page('Hornets vs Magic Predictions, Odds & Preview - Dec 2, 2026 | Real Sports App', 88, true), baseStore(), 'always-late');
  await p4.goto('https://www.realapp.com/ChaOrlGame4');
  await sleep(14000);
  check('late, with Real\'s own reader on the page: no reload', await p4.evaluate(() => window.__loads) === 1, await p4.evaluate(() => window.__loads));
  const mine = reads.filter(x => /\/games\/88\//.test(x.path));
  check('…the panel reads this game through Real\'s reader: GET, each read carrying Real\'s whole sign-in, its account part too (made by Real\'s code, not the panel)', mine.length >= 1 && mine.every(x => x.method === 'GET' && x.token && x.session && x.auth), mine.slice(0, 4));
  txt = await root(p4);
  check('…and the panel doesn\'t say it can\'t read Real, nor wait for Real\'s sign-in', !/Can't read Real on this tab/.test(txt) && !/Waiting for Real's sign-in/.test(txt), (txt.match(/^.{0,140}/) || [''])[0]);
  st = await p4.evaluate(() => window.__store);
  check('…and no late-start problem in the log: Real\'s own reader took over, so the panel works (1.24.1 — the report\'s sign-in line still says it)', !Object.values(st.diag?.items || {}).some(x => x.kind === "The panel started after Real's page"), Object.values(st.diag?.items || {}).map(x => `${x.kind} — ${x.detail}`.slice(0, 200)));
  await p4.close();
  console.log('Real methods', JSON.stringify([...methods]));
  console.log(`${checks} checks, ${wrong} wrong`);
  console.log('errors', JSON.stringify(errs));
  await b.close();
})();
