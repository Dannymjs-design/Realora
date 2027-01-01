// 1.58.5, in a browser: a game that starts in 50 minutes, its pre-game reading saved (its Hold switch on, so nothing is asked of Claude),
// the totals bar of 85% on:
//   - Team picks opens with the "Wait for the drop" strip; a tap on it goes to the list, which is amber
//   - a group's heading ("Halves & quarters") folds its cards in place, stays shut after a reload, opens with a second tap; Props too
//   - GET only to Real, nothing asked of Claude, no page error
// SHOT=<file.png> also saves a picture of the panel.
const puppeteer = require('puppeteer');
const fs = require('fs');
const script = fs.readFileSync(require('path').join(__dirname, '..', 'real-predictor.user.js'), 'utf8').replace('saver: true }', 'saver: false, onStats: false }').replace('const GAME_VIEW = false;', 'const GAME_VIEW = true;').replace("attachShadow({ mode: 'closed' })", "attachShadow({ mode: 'open' })");
const now = Date.now(), BOS = { id: 5, key: 'BOS', name: 'Celtics' }, DAL = { id: 6, key: 'DAL', name: 'Mavericks' };
const start = new Date(now + 50 * 60000).toISOString();
const game = () => ({ id: 77, sport: 'nba', season: 2026, status: 'Scheduled', awayTeamId: 5, homeTeamId: 6, awayTeam: BOS, homeTeam: DAL, dateTime: start, period: 0, periodName: '', awayTeamScore: 0, homeTeamScore: 0 });
const T = (market, pick, confidence, team, counts = 'score') => ({ market, pick, confidence, team, counts, reason: 'r', against: 'a' });
const P = (player, market, line, pick, confidence) => ({ player, market, line: String(line), pick, projection: +line + 2, range_low: +line - 4, range_high: +line + 8, confidence, reason: 'r', against: 'a' });
const rec = { at: now - 30 * 60000, ver: '1.58.4', start, kind: 'pre', label: 'BOS @ DAL', sport: 'nba', bar: 60, tb: 85, frac: 1, fracRaw: 1, live: null, names: { a: ['BOS', 'Celtics', 'Boston Celtics'], h: ['DAL', 'Mavericks', 'Dallas Mavericks'] },
  pred: { summary: 'Boston by a few.', winner: { team: 'BOS', win_probability: 64 }, projected_points: { away: 112, home: 108 },
    team_picks: [T('Spread', 'BOS -2.5', 72, 'BOS'), T('Total Points', 'Over 214.5', 68, 'game'), T('1st Half Spread', 'BOS -1.5', 70, 'BOS'), T('Total Rebounds', 'Over 88.5', 87, 'game', 'rebounds')],
    player_props: [P('Jaylen Brown', 'Points', 24.5, 'over', 70), P('Kyrie Irving', 'Assists', 5.5, 'over', 65), P('Luka Dončić', 'Points', 29.5, 'over', 67)],
    player_projections: [], key_factors: ['k'], risks: ['r'], poll_picks: [] } };
const store = { settings: { apiKey: 'sk-ant-test', model: 'claude-sonnet-5-5', auto: true, dailyBudget: 30, open: true, minConf: 60, totalsHigh: true, liveBoard: false }, 'pred:nba:77': rec, holdGames: { 'nba:77': now } };
const page = `<!doctype html><html><head><title>Celtics vs Mavericks | Real Sports App</title></head><body style="background:#000;color:#ddd"><h1>Game</h1><script>
fetch('https://web.realapp.com/games/77/sport/nba/light', { headers: { 'real-request-token': 't' } });
setInterval(() => fetch('https://web.realapp.com/livefeed/all/feed', { headers: { 'real-request-token': 't' + Date.now() } }), 2000);</script></body></html>`;
let checks = 0, wrong = 0;
const check = (what, ok, got) => { checks++; if (!ok) wrong++; console.log(`${ok ? 'ok   ' : 'WRONG'} ${what}${got !== undefined && !ok ? ` → ${typeof got === 'string' ? got : JSON.stringify(got)}` : ''}`); };
const sleep = ms => new Promise(r => setTimeout(r, ms));
(async () => {
  const b = await puppeteer.launch({ args: ['--no-sandbox'] });
  const errs = [], methods = new Set();
  const pg = await b.newPage(); await pg.setViewport({ width: 1400, height: 1000, deviceScaleFactor: process.env.SHOT ? 2 : 1 });
  pg.on('pageerror', e => errs.push(String(e)));
  await pg.setRequestInterception(true);
  pg.on('request', r => { const u = r.url();
    if (u.startsWith('https://www.realapp.com/')) return r.respond({ contentType: 'text/html', body: page });
    if (u.startsWith('https://web.realapp.com/')) { const cors = { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*' };
      if (r.method() === 'OPTIONS') return r.respond({ status: 204, headers: cors, body: '' }); methods.add(r.method());
      const path = u.split('?')[0].replace('https://web.realapp.com', ''); let body = {};
      if (/\/games\/77\/sport\/nba\/light$/.test(path)) body = { game: game() };
      else if (/\/teams\/5\/sport\/nba$/.test(path)) body = { team: BOS }; else if (/\/teams\/6\/sport\/nba$/.test(path)) body = { team: DAL };
      return r.respond({ contentType: 'application/json', headers: cors, body: JSON.stringify(body) }); }
    return r.continue(); });
  // the store lives on the Node side across a reload (window.__store is set again from it on each load)
  await pg.exposeFunction('__save', (k, v) => { if (v === undefined) delete store[k]; else store[k] = JSON.parse(v); });
  const boot = () => `window.__store=${JSON.stringify(store)};
    window.GM_getValue=k=>window.__store[k]===undefined?undefined:JSON.parse(JSON.stringify(window.__store[k])); window.GM_setValue=(k,v)=>{window.__store[k]=JSON.parse(JSON.stringify(v)); window.__save(k, JSON.stringify(v));}; window.GM_deleteValue=k=>{delete window.__store[k]; window.__save(k)};
    window.unsafeWindow=window; window.GM_listValues=()=>Object.keys(window.__store); window.GM_setClipboard=()=>{}; window.GM_info={script:{version:'1.58.5'}}; window.__calls=0; window.GM_notification=()=>{};
    window.GM_xmlhttpRequest=o=>{if(['api-web.nhle.com','site.api.espn.com','cdn.nba.com'].some(h=>String(o.url).startsWith('https://'+h+'/'))){setTimeout(()=>o.onerror&&o.onerror({status:0}),5);return {abort(){}};} window.__calls++; setTimeout(()=>o.onload({status:500,responseText:'{}'}),10); return {abort(){}};};`;
  let bootId = (await pg.evaluateOnNewDocument(boot())).identifier;
  await pg.evaluateOnNewDocument(script);
  await pg.goto('https://www.realapp.com/BosDalGame77');
  const root = '(document.getElementById("real-predictor") || {}).shadowRoot';
  const txt = () => pg.evaluate(`(() => { const r = ${root}; return r ? r.querySelector('.body').textContent.replace(/\\s+/g, ' ') : ''; })()`);
  const click = sel => pg.evaluate(`(() => { const r = ${root}, el = r && r.querySelector(${JSON.stringify(sel)}); if (!el) return false; el.click(); return true; })()`);
  const count = sel => pg.evaluate(`(() => { const r = ${root}; return r ? r.querySelectorAll(${JSON.stringify(sel)}).length : 0; })()`);
  const shown = sel => pg.evaluate(`(() => { const r = ${root}, el = r && r.querySelector(${JSON.stringify(sel)}); if (!el) return null; const b = el.getBoundingClientRect(); return b.width > 0 && b.height > 0; })()`);
  const waitFor = async re => { for (let i = 0; i < 40 && !re.test(await txt()); i++) await sleep(250); };
  await waitFor(/Spread/);
  let t = await txt();
  check('Team picks opens with the strip: "⏳ Wait for the drop · 1", the total, its chance, "see why ↓"', /⏳ Wait for the drop · 1/.test(t) && /Over 214\.5 68%/.test(t) && /see why ↓/.test(t), (t.match(/⏳[^]{0,200}/) || [t.slice(0, 300)])[0]);
  check('…above the cards (the strip comes before the first group heading)', await pg.evaluate(`(() => { const r = ${root}, a = r.querySelector('.scalpcall'), c = r.querySelector('.cat'); return !!(a && c && (a.compareDocumentPosition(c) & Node.DOCUMENT_POSITION_FOLLOWING)); })()`));
  check('the list is amber, solid, its rows in full colour', await pg.evaluate(`(() => { const r = ${root}, w = r.querySelector('.watch.scalp'); if (!w) return false; const s = getComputedStyle(w), h = getComputedStyle(w.querySelector('.h')); const c = getComputedStyle(r.querySelector('.scalpcall')); return s.borderTopStyle === 'solid' && parseFloat(s.borderLeftWidth) >= 1 && s.borderLeftColor === 'rgb(107, 90, 30)' && s.borderLeftColor === c.borderLeftColor && s.backgroundColor === c.backgroundColor && h.color === 'rgb(236, 238, 242)'; })()`)); // (1.82.0, the look: the amber is its ground and border, the strip's own; its heading is white, as every heading)
  if (process.env.SHOT) await pg.screenshot({ path: process.env.SHOT.replace(/\.png$/, '-1.png') });
  const top0 = await pg.evaluate(`${root}.querySelector('.watch.scalp').getBoundingClientRect().top`);
  await click('.scalpcall'); await sleep(900);
  const top1 = await pg.evaluate(`${root}.querySelector('.watch.scalp').getBoundingClientRect().top`);
  check('a tap on the strip goes to the list (it scrolls up into view)', top1 < top0 - 20, { top0, top1 });
  // the groups
  const heads = await pg.evaluate(`[...${root}.querySelectorAll('.cat')].map(x => x.dataset.k + ':' + x.textContent.trim())`);
  check('the cards in groups, each heading foldable: who wins or the spread, halves & quarters, team numbers', heads.some(x => /^t\|(win|spread):/.test(x)) /* (1.70.7 F5: a spread card groups under Spread, not who wins) */ && heads.some(x => /^t\|part:.*Halves & quarters/i.test(x)) && heads.some(x => /^t\|count:.*Team numbers/i.test(x)), heads);
  const partCard = '.catg:has(> .cat[data-k="t|part"]) .catb > *';
  check('"Halves & quarters" open: its card shows', await shown(partCard));
  await click('.cat[data-k="t|part"]'); await sleep(300);
  check('a tap shuts it in place: its card hidden, the heading still there with "tap to show"', (await shown(partCard)) === false && /tap to show/i.test(await pg.evaluate(`getComputedStyle(${root}.querySelector('.catg.shut .ch'), '::after').content`)) && (await count('.catg.shut')) === 1);
  check('…kept in storage', JSON.stringify(store.catShut) === JSON.stringify(['t|part']), store.catShut);
  if (process.env.SHOT) { await click('.cat[data-k="t|count"]'); await sleep(200); await pg.evaluate(`${root}.querySelector('.cat').scrollIntoView({ block: 'start' })`); await sleep(200); await pg.screenshot({ path: process.env.SHOT.replace(/\.png$/, '-2.png') }); await click('.cat[data-k="t|count"]'); await sleep(200); }
  await pg.removeScriptToEvaluateOnNewDocument(bootId); bootId = (await pg.evaluateOnNewDocument(boot())).identifier;
  await pg.reload(); await waitFor(/Spread/);
  check('after a reload it is still shut', (await count('.catg.shut')) === 1 && (await shown(partCard)) === false);
  await click('.cat[data-k="t|part"]'); await sleep(300);
  check('a second tap opens it again, and storage forgets it', (await shown(partCard)) === true && (await count('.catg.shut')) === 0 && Array.isArray(store.catShut) && store.catShut.length === 0, store.catShut);
  await click('[data-tab="props"]'); await sleep(300);
  const ph = await pg.evaluate(`[...${root}.querySelectorAll('.cat')].map(x => x.dataset.k)`);
  check('Props: a heading per stat, foldable the same way', ph.includes('p|p:points') && ph.includes('p|p:assists'), ph);
  await click('.cat[data-k="p|p:assists"]'); await sleep(300); t = await txt();
  check('…"Assists" shut: Irving\'s card hidden, the points cards still there', (await count('.catg.shut')) === 1 && /Dončić/.test(t) && (await shown('.catg.shut .catb > *')) === false);
  t = await txt();
  check('nothing odd in the panel', !/undefined|NaN|\[object/.test(t));
  check('GET only to Real, nothing asked of Claude', [...methods].join() === 'GET' && (await pg.evaluate(() => window.__calls)) === 0, [...methods]);
  console.log('errors', errs);
  console.log(`${checks} checks, ${wrong} wrong`);
  await b.close();
  if (wrong || errs.length) process.exitCode = 1;
})().catch(e => { console.error(e); process.exitCode = 1; process.exit(1); });
