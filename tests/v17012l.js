// 1.70.12 (l) — live stats near-immediately, in a browser: the core of the latency harness (the whole harness and its before / after table
// are kept outside the repository). Run: node tests/v17012l.js   (RP_FILE=<another copy> to run it against that copy; ends with
// "N checks, 0 wrong" and "errors []").
// The real script in headless Chromium against a stand-in Real whose game changes at known instants (a basket, a rebound, an assist every 7 s):
//  1. Real's store and Real's socket (its GameStatsUpdated, with decoy frames — an open packet, a connect packet, an account's
//     SocketInitialData, another event, a ping): a box change reaches his Saved list within 1.5 s, with no read of the panel's for it,
//     and Real's own handler gets every frame;
//  2. nothing heard (no store pushes, no socket): the panel's reads alone — a box change within 6 s, the score within 7 s;
//  2b. (1.96.0) no box socket until Real's own page is told a stats tab is about to open (a stand-in of React's tree with its GameTabs): the panel does, once, and
//     the box is pushed from then on, with nobody touching the page;
//  3. a hidden tab reads nothing; every read of Real's is a GET, two of the panel's reads never closer than 120 ms; no page or console error.
// Nothing leaves the machine: every request is answered here, the socket is a loopback server (Chromium started so that an https page may reach it).
const fs = require('fs'), http = require('http'), crypto = require('crypto');
const puppeteer = require('puppeteer');
let WORLD = 'w1';
const RAW = fs.readFileSync(process.env.RP_FILE || require('path').join(__dirname, '..', 'real-predictor.user.js'), 'utf8');
const script = RAW.replace('saver: true }', 'saver: false }').replace("attachShadow({ mode: 'closed' })", "attachShadow({ mode: 'open' })");
const sleep = ms => new Promise(r => setTimeout(r, ms));
const ID = 77, A = 1, H = 2, T = { 1: { id: 1, key: 'IND', name: 'Pacers' }, 2: { id: 2, key: 'CLE', name: 'Cavaliers' } };
const t0 = Date.now();
// ---- the game, as Real's server has it ----
const S = { a: 28, h: 33, left: 11 * 60 + 40, pts: 14, reb: 3, ast: 2, ver: 0, pf: 2 };
const game = () => ({ id: ID, sport: 'nba', season: 2026, status: 'inprogress', awayTeamId: A, homeTeamId: H, awayTeam: T[A], homeTeam: T[H], dateTime: new Date(t0 - 50 * 60000).toISOString(), period: 2, periodName: '2nd', timeRemainingMinutes: Math.floor(S.left / 60), timeRemainingSeconds: S.left % 60, awayTeamScore: S.a, homeTeamScore: S.h });
const sv = o => Object.entries(o).map(([label, value]) => ({ label, value: String(value) }));
const rowsNow = () => [{ id: 501, teamId: A, playerId: 9001, minutes: 20, seconds: 0, player: { id: 9001, firstName: 'Pascal', lastName: 'Siakam' }, statValues: sv({ min: 20, pts: S.pts, reb: S.reb, ast: S.ast, pf: S.pf }) },
  { id: 502, teamId: H, playerId: 9002, minutes: 18, seconds: 0, player: { id: 9002, firstName: 'Jarrett', lastName: 'Allen' }, statValues: sv({ min: 18, pts: 10, reb: 7, ast: 1, pf: 1 }) }];
const boxNow = () => ({ playerBoxScores: rowsNow(), gameBoxScore: { periods: [{ sequence: 1, label: '1st', awayTeamScore: 20, homeTeamScore: 31 }, { sequence: 2, label: '2nd', awayTeamScore: S.a - 20, homeTeamScore: S.h - 31 }], teamBoxScores: [{ teamId: A, statValues: sv({ pf: S.pf + 3 }) }, { teamId: H, statValues: sv({ pf: 4 }) }] }, stats: { injuries: [] } });
const REFRESH = 0;
let served = boxNow(), servedAt = Date.now(); // (r10 / r30: Real's box as of its last refresh)
const statsBody = () => { if (!REFRESH) return boxNow(); if (Date.now() - servedAt >= REFRESH) { served = boxNow(); servedAt = Date.now(); } return served; };
// ---- his saved lines (1.99.0: what the numbers are read for): the same man's points, rebounds and assists, no key in this browser ----
const SV = (key, name, ln) => ({ k: 'p', sp: 'nba', id: '9001', n: 'Pascal Siakam', key: 'IND', tid: '1', w: 'x', at: t0 - 9e6, fs: t0 - 9e6, sd: 'o', ln, kd: 'n', sw: `Over ${ln}`, rw: `Over ${ln}`, tw: name, q: { stat: key, line: ln, side: 'o', part: 'full' }, gm: { id: '77', t: t0 - 50 * 60000, I: ['1', '2'] } });
const store0 = { settings: { apiKey: '', dailyBudget: 30, open: true, pinned: true, minConf: 60, learn: false, preload: false, insights: false }, sxSaved: [SV('pts', 'PTS', 70.5), SV('reb', 'REB', 31.5), SV('ast', 'AST', 30.5)] };
// ---- Real's socket: a loopback WebSocket server (Real's own is web.realsports.io; the tap never looks at the address) ----
const socks = new Set();
const wsSrv = http.createServer((q, r) => { r.writeHead(404); r.end(); });
wsSrv.on('upgrade', (req, sock) => { const k = req.headers['sec-websocket-key'], acc = crypto.createHash('sha1').update(k + '258EAFA5-E914-47DA-95CA-C5AB0DC85B11').digest('base64');
  sock.write(`HTTP/1.1 101 Switching Protocols\r\nUpgrade: websocket\r\nConnection: Upgrade\r\nSec-WebSocket-Accept: ${acc}\r\n\r\n`); socks.add(sock); sock.on('close', () => socks.delete(sock)); sock.on('error', () => socks.delete(sock)); sock.on('data', () => {});
  wsSend('0{"sid":"SID-NOT-FOR-THE-PANEL","pingInterval":25000}'); wsSend('40'); wsSend('42["SocketInitialData",{"user":{"email":"owner@example.com"},"stats":{},"gameBoxScore":null,"playerBoxScores":[]}]'); });
function wsSend(txt) { const b = Buffer.from(txt); let h; if (b.length < 126) h = Buffer.from([0x81, b.length]); else if (b.length < 65536) { h = Buffer.alloc(4); h[0] = 0x81; h[1] = 126; h.writeUInt16BE(b.length, 2); } else { h = Buffer.alloc(10); h[0] = 0x81; h[1] = 127; h.writeBigUInt64BE(BigInt(b.length), 2); } for (const s of socks) { try { s.write(Buffer.concat([h, b])); } catch { /* gone */ } } }
// ---- Real's page: webpack with a GameStore shaped like Real's (AddGames and GetGame own fields), its fetch kept from its start ----
const page = (port, own = false) => `<!doctype html><html><head><title>Pacers vs Cavaliers Live Score | Real Sports App</title></head><body style="background:#000;color:#ddd"><h1>Game</h1><script>
self.webpackChunkreal = self.webpackChunkreal || [];
var nodeFetch = (function () { var r = self; var t = r.fetch; return t; })();
var map = {}; function GameStoreC() { var me = this; this.map = map; this.AddGames = function (o) { o.games.forEach(function (g) { var k = g.sport + '_' + g.id; map[k] = Object.assign(map[k] || {}, g); }); }; this.GetGame = function (o) { return map[o.sport + '_' + o.gameId] || null; }; } var GameStore = new GameStoreC();
var DalStore = { GetUrl: function () { return ''; }, HasAuthInfo: ${own}, Game: { Get: function () { return Promise.reject(new Error('not in this test')); } } };
var req = function (id) { return String(id) === '46367' ? { Z: GameStore } : ${own} && String(id) === '58' ? { Z: DalStore } : {}; }; req.m = { 101: function () {}, 58: function () { /* ApiEndpoint publicUrl MobileWebApiEndpoint */ }, 46367: function () { /* class GameStore { AddGames GetGame } */ } };
self.webpackChunkreal.push = function (d) { if (d && typeof d[2] === 'function') d[2](req); return Array.prototype.push.call(this, d); };
GameStore.AddGames({ games: [${JSON.stringify(game())}] });
nodeFetch('https://web.realapp.com/games/77/sport/nba/feed', { headers: { 'real-request-token': 't' + Date.now() } }).then(function (v) { return v.json(); });
setInterval(function () { nodeFetch('https://web.realapp.com/livefeed/all/feed', { headers: { 'real-request-token': 't' + Date.now() } }).then(function (v) { return v.json(); }); }, 20000);
window.__push = function (g) { GameStore.AddGames({ games: [Object.assign({ id: 77, sport: 'nba' }, g)] }); };
window.__pageBox = function () { nodeFetch('https://web.realapp.com/games/77/sport/nba/stats?pv=1', { headers: { 'real-request-token': 't' + Date.now() } }).then(function (v) { return v.json(); }); };
window.__realGot = 0;
window.__told = []; window.__gs = 0;
if (${own}) { var root = document.createElement('div'); root.id = 'realweb'; document.body.appendChild(root); // (Real's page: React's root, and in its tree the game page's tabs — what reads the box is mounted the first time a stats tab is about to open)
  var tabs = { props: { gameId: 77, sport: 'nba', plays: [] }, Tab: 'Default', hasOpenedStatsManagerTab: false, gameStatsManager: null, HandleTabWillChange: function (id) { window.__told.push(id); if (this.hasOpenedStatsManagerTab) return; this.hasOpenedStatsManagerTab = true; var me = this; setTimeout(function () { me.gameStatsManager = {}; window.__pageBox(); var g = new WebSocket('ws://127.0.0.1:${port}/socket.io/?socketType=gamestats'); g.onmessage = function () { window.__gs++; }; }, 30); } };
  root['__reactContainer$t3st'] = { stateNode: { current: { tag: 3, stateNode: null, child: { tag: 0, stateNode: null, child: { tag: 1, stateNode: { props: {} }, sibling: { tag: 1, stateNode: tabs, child: { tag: 5, stateNode: root } } } } } } }; }
if (${port || 0} && !${own}) { var ws = new WebSocket('ws://127.0.0.1:${port}/socket.io/?EIO=3&transport=websocket&sessionToken=NOT-FOR-THE-PANEL'); ws.onmessage = function () { window.__realGot++; }; }
</script></body></html>`;
// ---- the measurement in the page: a MutationObserver on the panel's shadow root ----
const probe = `(() => { window.__want = []; window.__seen = []; window.__lt = []; window.__hid = false;
  try { new PerformanceObserver(l => { for (const e of l.getEntries()) window.__lt.push(Math.round(e.duration)); }).observe({ type: 'longtask', buffered: true }); } catch (e) {}
  Object.defineProperty(document, 'hidden', { configurable: true, get: () => window.__hid }); Object.defineProperty(document, 'visibilityState', { configurable: true, get: () => (window.__hid ? 'hidden' : 'visible') });
  const look = () => { const sr = document.getElementById('real-predictor')?.shadowRoot; if (!sr) return; const now = Date.now();
    for (let i = window.__want.length - 1; i >= 0; i--) { const w = window.__want[i]; let ok = false;
      if (/score$/.test(w.k)) { const t = [...sr.querySelectorAll('.gp .gps em')].map(x => x.textContent).join('-'); ok = t === w.a + '-' + w.h; }
      else { for (const r of sr.querySelectorAll('.body .svr')) { const tx = r.textContent.replace(/\\s+/g, ' '); if (tx.includes(w.m) && new RegExp('has ' + w.v + '(?!\\\\d)').test(tx)) ok = true; } }
      if (ok) { window.__seen.push({ k: w.k, ms: now - w.t }); window.__want.splice(i, 1); } } };
  const start = () => { const sr = document.getElementById('real-predictor')?.shadowRoot; if (!sr) return setTimeout(start, 300); new MutationObserver(look).observe(sr, { subtree: true, childList: true, characterData: true, attributes: true }); };
  start(); setInterval(look, 250); })();`;
const stand = `window.__store = ${JSON.stringify(store0)};
  window.GM_getValue=k=>window.__store[k]===undefined?undefined:JSON.parse(JSON.stringify(window.__store[k])); window.GM_setValue=(k,v)=>{window.__store[k]=JSON.parse(JSON.stringify(v));}; window.GM_deleteValue=k=>{delete window.__store[k]};
  window.unsafeWindow=window; window.GM_listValues=()=>Object.keys(window.__store); window.GM_setClipboard=()=>{}; window.GM_info={script:{version:'harness'}};
  window.GM_xmlhttpRequest=o=>{setTimeout(()=>o.onerror?o.onerror({status:0}):o.onload({status:500,responseText:'{}'}),10); return {abort(){}};};`;
let checks = 0, wrong = 0;
const check = (what, ok, got) => { checks++; if (!ok) wrong++; console.log(`${ok ? 'ok   ' : 'WRONG'} ${what}${got !== undefined ? ` → ${typeof got === 'string' ? got : JSON.stringify(got)}` : ''}`); };
const q = (a, p) => { const s = a.slice().sort((x, y) => x - y); return s.length ? s[Math.min(s.length - 1, Math.floor(p * s.length))] : null; };
(async () => {
  await new Promise(r => wsSrv.listen(0, '127.0.0.1', r)); const PORT = wsSrv.address().port;
  const b = await puppeteer.launch({ args: ['--no-sandbox', '--disable-features=LocalNetworkAccessChecks,PrivateNetworkAccessSendPreflights,BlockInsecurePrivateNetworkRequests,PrivateNetworkAccessRespectPreflightResults'] });
  const errs = [], nonGet = [];
  const run = async (world, secs, main = false) => { // (main: the first page, the game of Real's page picked on it; else his Saved list)
    WORLD = world; const own = world === 'w2', push = world === 'w1' || own, port = push ? PORT : 0, reqs = [];
    const pg = await b.newPage(); await pg.setViewport({ width: 1400, height: 1100 });
    pg.on('pageerror', e => errs.push(String(e))); pg.on('console', m => { if (m.type() === 'error' && !/Failed to load resource/.test(m.text())) errs.push('console: ' + m.text()); });
    await pg.setRequestInterception(true);
    pg.on('request', r => { const u = r.url();
      if (u.startsWith('https://www.realapp.com/')) return r.respond({ contentType: 'text/html', body: page(port, own) });
      if (u.startsWith('https://web.realapp.com/')) { const cors = { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*' };
        if (r.method() === 'OPTIONS') return r.respond({ status: 204, headers: cors, body: '' });
        if (r.method() !== 'GET') nonGet.push(r.method());
        const path = u.split('?')[0]; if (!/\/livefeed\/|\/feed$/.test(path)) reqs.push({ at: Date.now(), p: path.replace(/^https:\/\/web\.realapp\.com/, '').replace(/\d+/g, '#') });
        let body = {};
        if (/\/games\/77\/sport\/nba\/light$/.test(path)) body = { game: game() }; else if (/\/feed$/.test(path)) body = { game: game(), plays: [] }; else if (/\/games\/77\/sport\/nba\/stats$/.test(path)) body = statsBody(); else if (/\/home\/nba\/day\/next$/.test(path)) { const d = new Date().toLocaleDateString('en-CA', { timeZone: 'America/New_York' }); body = { day: d, content: { games: /day=([\d-]+)/.exec(u)[1] === d ? [game()] : [] } }; } /* (the night's list, as the main screen asks for it) */
        return r.respond({ contentType: 'application/json', headers: cors, body: JSON.stringify(body) }); }
      return r.continue(); });
    await pg.evaluateOnNewDocument(`window.__sent = []; (() => { const f0 = window.fetch; window.fetch = function (u, i) { try { const x = String(typeof u === 'string' ? u : u && u.url); if (/^https:\\/\\/web\\.realapp\\.com\\/games\\//.test(x) && !/\\/feed(\\?|$)/.test(x)) window.__sent.push(performance.now()); } catch (e) {} return f0.apply(this, arguments); }; })();`);
    await pg.evaluateOnNewDocument(stand + '\n' + script); await pg.evaluateOnNewDocument(probe);
    await pg.goto('https://www.realapp.com/IndCleGame' + world);
    await sleep(6000); if (!main) await pg.evaluate(() => document.getElementById('real-predictor').shadowRoot.querySelector('.nvw[data-nv="saved"]')?.click()); await sleep(2000); if (process.env.SEE) console.log(await pg.evaluate(() => [...document.getElementById('real-predictor').shadowRoot.querySelectorAll('.body .svr')].map(r => r.textContent.replace(/\s+/g, ' ')).join('\n') || document.getElementById('real-predictor').shadowRoot.querySelector('.body').innerText.slice(0, 900)));
    const clockT = setInterval(() => { S.left = Math.max(1, S.left - 1); if (push) pg.evaluate(o => window.__push && window.__push(o), { timeRemainingMinutes: Math.floor(S.left / 60), timeRemainingSeconds: S.left % 60 }).catch(() => {}); }, 1000);
    const cyc = ['pts', 'reb', 'ast']; let n = 0; const end = Date.now() + secs * 1000;
    while (Date.now() < end) {
      await sleep(7000);
      const k = cyc[n++ % 3]; if (k === 'pts') { S.a += 2; S.pts += 2; } else S[k] += 1;
      const t = Date.now();
      if (push) { await pg.evaluate(o => window.__push(o), { awayTeamScore: S.a, homeTeamScore: S.h }).catch(() => {}); wsSend(`42["GameStatsUpdated",${JSON.stringify({ playerBoxScores: [rowsNow()[0]], playerBoxScorePriority: [501, 502], gameBoxScore: boxNow().gameBoxScore })}]`); wsSend('42["GameUpdated",{"plays":[]}]'); wsSend('2'); }
      if (!main) await pg.evaluate((o, t1) => window.__want.push({ ...o, t: t1 }), { k: `open:${k}`, m: { pts: 'Over 70.5', reb: 'Over 31.5', ast: 'Over 30.5' }[k], v: S[k] }, t);
      if (k === 'pts' && main) await pg.evaluate((o, t1) => window.__want.push({ ...o, t: t1 }), { k: 'open:score', a: S.a, h: S.h }, t);
    }
    await sleep(8000);
    // hidden: nothing read
    const h0 = reqs.length; await pg.evaluate(() => { window.__hid = true; document.dispatchEvent(new Event('visibilitychange')); }); await sleep(1500); const h1 = reqs.length; await sleep(20000); const h2 = reqs.length;
    clearInterval(clockT);
    const pr = await pg.evaluate(() => ({ seen: window.__seen, miss: window.__want.map(w => w.k), realGot: window.__realGot, sent: window.__sent, told: window.__told, gs: window.__gs }));
    const sent = pr.sent.slice().sort((x, y) => x - y), gaps = sent.slice(1).map((v, i) => v - sent[i]);
    await pg.close();
    return { seen: pr.seen, miss: pr.miss, realGot: pr.realGot, told: pr.told, gs: pr.gs, minGap: gaps.length ? Math.min(...gaps) : null, hidden: h2 - h1, hidden0: h1 - h0, stats: reqs.filter(r => /stats$/.test(r.p)).length };
  };
  const w1 = await run('w1', 64), box1 = w1.seen.filter(x => !/score/.test(x.k)).map(x => x.ms);
  check('1. Real\'s socket: each box change in his Saved list within 1.5 s, none missed', box1.length >= 6 && !w1.miss.some(k => !/score/.test(k)) && Math.max(...box1) <= 1500, { n: box1.length, median: q(box1, 0.5), worst: Math.max(...box1), missed: w1.miss });
  check('…Real\'s own handler got every frame the socket sent (the tap only listens)', w1.realGot >= 3 + 3 * Math.floor(box1.length), w1.realGot);
  const w2 = await run('w2', 40), box2 = w2.seen.filter(x => !/score/.test(x.k)).map(x => x.ms);
  check('2b. (1.96.0) Real\'s page told once that its Game tab is about to open, by the panel alone: its box socket opens, and each box change is in his Saved list within 1.5 s, none missed', JSON.stringify(w2.told) === '["Stats"]' && w2.gs > 3 && box2.length >= 4 && !w2.miss.some(k => !/score/.test(k)) && Math.max(...box2) <= 1500, { told: w2.told, frames: w2.gs, n: box2.length, median: q(box2, 0.5), worst: Math.max(...box2), missed: w2.miss });
  const w3 = await run('w3', 64), box3 = w3.seen.filter(x => !/score/.test(x.k)).map(x => x.ms), w4 = await run('w3', 50, true), sc3 = w4.seen.map(x => x.ms);
  check('2. nothing heard: the panel\'s own reads — each box change within 6 s (the poll at 4 s; 1.70.10: 12 s), none missed', box3.length >= 6 && !w3.miss.some(k => !/score/.test(k)) && Math.max(...box3) <= 6000, { n: box3.length, median: q(box3, 0.5), worst: Math.max(...box3), missed: w3.miss });
  check('…the score on the game\'s own page, with no store pushes, within 7.5 s, none missed', sc3.length >= 2 && !w4.miss.length && Math.max(...sc3) <= 7500, [sc3, w4.miss]);
  check('3. a hidden tab reads nothing (after the reads under way land)', w1.hidden === 0 && w2.hidden === 0 && w3.hidden === 0, { w1: w1.hidden, w2: w2.hidden, w3: w3.hidden });
  check('…two of the panel\'s reads never closer than 120 ms (the pool counts whole milliseconds by Date.now — the page\'s performance.now at the fetch can read 119.x on either build)', w1.minGap >= 118 && w3.minGap >= 118, { w1: w1.minGap, w3: w3.minGap });
  check('…every read of Real\'s a GET', nonGet.length === 0, nonGet);
  console.log(`${checks} checks, ${wrong} wrong`); console.log('errors', JSON.stringify(errs));
  await b.close(); wsSrv.close(); process.exit(wrong || errs.length ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
