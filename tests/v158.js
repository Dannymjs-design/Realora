// 1.58, in a browser: the features whose behaviour in Chrome matters — on a game that starts in 50 minutes, its pre-game reading saved
// (its Hold switch on, so nothing is asked of Claude):
//   - ☆ on a card marks it as one of your bets: ★, and "Your bets on this game" on top
//   - late news: Real's players list read again (the reading is half an hour old) — the notice on top, the mark on his card, no new reading
//     by itself while the game is on hold
//   - the Projections tab's What-if box: a tap on −10% prices every line again
//   - 📈 "Put back…": a copy of the learner pasted into the field is taken the moment it is whole; ⚙'s new switches; 🔧's backtest pack
//   - GET only to Real, nothing asked of Claude, no page error
const puppeteer = require('puppeteer');
const fs = require('fs');
const script = fs.readFileSync(require('path').join(__dirname, '..', 'real-predictor.user.js'), 'utf8').replace('saver: true }', 'saver: false, onStats: false }').replace('const GAME_VIEW = false;', 'const GAME_VIEW = true;')
  .replace('}, 36000);', '}, 2500);').replace('Date.now() - lastLiveCheck < 69000', 'Date.now() - lastLiveCheck < 2000').replace('Date.now() - lastAutoRun < 180000', 'Date.now() - lastAutoRun < 3000').replace("attachShadow({ mode: 'closed' })", "attachShadow({ mode: 'open' })")
  .replace('}, 18000 + 11);', '}, 1500);');
if (!/\}, 1500\);/.test(script)) throw new Error('the late-news interval is not where this test speeds it up');
const now = Date.now(), BOS = { id: 5, key: 'BOS', name: 'Celtics' }, DAL = { id: 6, key: 'DAL', name: 'Mavericks' };
const start = new Date(now + 50 * 60000).toISOString();
const game = () => ({ id: 77, sport: 'nba', season: 2026, status: 'Scheduled', awayTeamId: 5, homeTeamId: 6, awayTeam: BOS, homeTeam: DAL, dateTime: start, period: 0, periodName: '', awayTeamScore: 0, homeTeamScore: 0 });
const T = (market, pick, confidence, team) => ({ market, pick, confidence, team, counts: 'score', reason: 'r', against: 'a', risk: 'GAME: x', risk_clear: 70 });
const P = (player, market, line, pick, confidence) => ({ player, market, line: String(line), pick, projection: +line + 2, range_low: +line - 4, range_high: +line + 8, confidence, reason: 'r', against: 'a', risk: 'FORM: y', risk_clear: 70 });
const rec = { at: now - 30 * 60000, ver: '1.58.0', start, kind: 'pre', label: 'BOS @ DAL', sport: 'nba', bar: 60, frac: 1, fracRaw: 1, live: null, names: { a: ['BOS', 'Celtics', 'Boston Celtics'], h: ['DAL', 'Mavericks', 'Dallas Mavericks'] },
  news0: { at: now - 30 * 60000, n: 4, st: {}, xi: {}, tn: { BOS: 'Celtics', DAL: 'Mavericks' } },
  pred: { summary: 'Boston by a few.', winner: { team: 'BOS', win_probability: 64 }, projected_points: { away: 112, home: 108 },
    team_picks: [T('Spread', 'BOS -2.5', 72, 'BOS'), T('Total Points', 'Over 214.5', 68, 'game'), T('DAL Team Total', 'Under 110.5', 66, 'DAL')],
    player_props: [P('Jaylen Brown', 'Points', 24.5, 'over', 70), P('Kyrie Irving', 'Assists', 5.5, 'over', 65), P('Luka Dončić', 'Points', 29.5, 'over', 67)],
    player_projections: [{ player: 'Jaylen Brown', team: 'BOS', stats: [{ stat: 'PTS', value: 26 }] }, { player: 'Kyrie Irving', team: 'DAL', stats: [{ stat: 'PTS', value: 24 }] }, { player: 'Luka Dončić', team: 'DAL', stats: [{ stat: 'PTS', value: 31 }] }],
    key_factors: ['k'], risks: ['r'], poll_picks: [] } };
const store = { settings: { apiKey: 'sk-ant-test', model: 'claude-sonnet-5-5', auto: true, dailyBudget: 30, open: true, minConf: 60, totalsHigh: false, liveBoard: false }, 'pred:nba:77': rec, holdGames: { 'nba:77': now } };
const players = [{ id: 11, teamId: 5, firstName: 'Jaylen', lastName: 'Brown', name: 'Jaylen Brown', injuryStatus: 'Out', position: 'G' }, { id: 12, teamId: 5, firstName: 'Derrick', lastName: 'White', name: 'Derrick White', injuryStatus: '', position: 'G' },
  { id: 21, teamId: 6, firstName: 'Kyrie', lastName: 'Irving', name: 'Kyrie Irving', injuryStatus: '', position: 'G' }, { id: 22, teamId: 6, firstName: 'Luka', lastName: 'Dončić', name: 'Luka Dončić', injuryStatus: '', position: 'G' }];
const copy = JSON.stringify({ realPredictorLearner: 1, ver: '1.57.0', at: new Date(now - 864e5).toISOString(), learn: { nhl: { games: 30, gamesBy: { pre: 30, live: 0 }, rec: { total: { w: 20, l: 10, p: 0 } }, calib: {}, shown: { w: 20, l: 10 } } } });
const page = `<!doctype html><html><head><title>Celtics vs Mavericks | Real Sports App</title></head><body style="background:#000;color:#ddd"><h1>Game</h1><script>
fetch('https://web.realapp.com/games/77/sport/nba/light', { headers: { 'real-request-token': 't' } });
setInterval(() => fetch('https://web.realapp.com/livefeed/all/feed', { headers: { 'real-request-token': 't' + Date.now() } }), 2000);</script></body></html>`;
let checks = 0, wrong = 0;
const check = (what, ok, got) => { checks++; if (!ok) wrong++; console.log(`${ok ? 'ok   ' : 'WRONG'} ${what}${got !== undefined ? ` → ${typeof got === 'string' ? got : JSON.stringify(got)}` : ''}`); };
const sleep = ms => new Promise(r => setTimeout(r, ms));
(async () => {
  const b = await puppeteer.launch({ args: ['--no-sandbox'] });
  const errs = [], methods = new Set(), paths = [];
  const pg = await b.newPage(); await pg.setViewport({ width: 1400, height: 1100 });
  pg.on('pageerror', e => errs.push(String(e)));
  await pg.setRequestInterception(true);
  pg.on('request', r => { const u = r.url();
    if (u.startsWith('https://www.realapp.com/')) return r.respond({ contentType: 'text/html', body: page });
    if (u.startsWith('https://web.realapp.com/')) { const cors = { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*' };
      if (r.method() === 'OPTIONS') return r.respond({ status: 204, headers: cors, body: '' }); methods.add(r.method());
      const path = u.split('?')[0].replace('https://web.realapp.com', ''); paths.push(path); let body = {};
      if (/\/games\/77\/sport\/nba\/light$/.test(path)) body = { game: game() };
      else if (/\/games\/77\/sport\/nba\/players$/.test(path)) body = { players };
      else if (/\/teams\/5\/sport\/nba$/.test(path)) body = { team: BOS }; else if (/\/teams\/6\/sport\/nba$/.test(path)) body = { team: DAL };
      return r.respond({ contentType: 'application/json', headers: cors, body: JSON.stringify(body) }); }
    return r.continue(); });
  await pg.evaluateOnNewDocument(`window.__store=${JSON.stringify(store)};
    window.GM_getValue=k=>window.__store[k]===undefined?undefined:JSON.parse(JSON.stringify(window.__store[k])); window.GM_setValue=(k,v)=>{window.__store[k]=JSON.parse(JSON.stringify(v))}; window.GM_deleteValue=k=>{delete window.__store[k]};
    window.unsafeWindow=window; window.GM_listValues=()=>Object.keys(window.__store); window.GM_setClipboard=()=>{}; window.GM_info={script:{version:'1.58.0'}}; window.__calls=0; window.__notes=[]; window.GM_notification=o=>{window.__notes.push(o.title)};
    window.GM_xmlhttpRequest=o=>{if(['api-web.nhle.com','site.api.espn.com','cdn.nba.com'].some(h=>String(o.url).startsWith('https://'+h+'/'))){setTimeout(()=>o.onerror&&o.onerror({status:0}),5);return {abort(){}};} window.__calls++; setTimeout(()=>o.onload({status:500,responseText:'{}'}),10); return {abort(){}};};`);
  await pg.evaluateOnNewDocument(script);
  await pg.goto('https://www.realapp.com/BosDalGame77');
  const root = '(document.getElementById("real-predictor") || {}).shadowRoot';
  const txt = () => pg.evaluate(`(() => { const r = ${root}; return r ? r.querySelector('.body').textContent.replace(/\\s+/g, ' ') : ''; })()`);
  const click = sel => pg.evaluate(`(() => { const r = ${root}, el = r && r.querySelector(${JSON.stringify(sel)}); if (!el) return false; el.click(); return true; })()`);
  const count = sel => pg.evaluate(`(() => { const r = ${root}; return r ? r.querySelectorAll(${JSON.stringify(sel)}).length : 0; })()`);
  for (let i = 0; i < 40 && !/Spread/.test(await txt()); i++) await sleep(250);
  check('the pre-game reading on screen, every card with ☆', /Spread/.test(await txt()) && (await count('.mbc')) >= 3 && (await count('.mbc.on')) === 0, await count('.mbc'));
  // ★
  await click('.mbc'); await sleep(300);
  let t = await txt();
  check('a tap on ☆: the card shows ★ and "Your bets on this game (1)" is on top with what it said', (await count('.mbc.on')) === 1 && /Your bets on this game \(1\)/.test(t) && /★\s*Spread: BOS -2\.5\s*72% when you took it/.test(t), (t.match(/Your bets[^R]{0,90}/) || [''])[0]);
  const mine = await pg.evaluate(() => window.__store['mine:nba:77']);
  check('…kept in this browser only (the mark, its row, what the tracker needs of its reading)', mine && mine.l.length === 1 && mine.l[0].ref === 'T1' && mine.l[0].c === 72 && !!mine.rs, mine && mine.l[0] && { ref: mine.l[0].ref, c: mine.l[0].c });
  // late news
  for (let i = 0; i < 30 && !/Late news since this reading/.test(await txt()); i++) await sleep(300);
  t = await txt();
  check('late news: Real\'s players list read again — the notice says who is out and how many of the reading\'s lines are his', /Late news since this reading \(checked [^)]+\): Jaylen Brown \(BOS\) is now Out · 1 of this reading's lines is his\./.test(t) && /Read again/.test(t), (t.match(/Late news[^.]*\./) || [''])[0]);
  await click('[data-tab="props"]'); await sleep(300); t = await txt();
  check('…his card is marked', /Jaylen Brown.*late news: Out/i.test(t), (t.match(/Jaylen Brown.{0,80}/) || [''])[0]);
  check('…one GET for it; and no reading by itself while the game is on hold', paths.filter(p => /\/players$/.test(p)).length === 1 && (await pg.evaluate(() => window.__calls)) === 0, paths.filter(p => /\/players$/.test(p)).length);
  // what if
  await click('[data-tab="players"]'); await sleep(300);
  check('the Projections tab has "What if… ▸"', await click('[data-act="wiOpen"]')); await sleep(300);
  check('…open: the total, the margin and the players — buttons only', (await count('[data-act="wiTot"]')) === 7 && (await count('[data-act="wiMar"]')) === 5 && (await count('[data-act="wiOut"]')) >= 3 && (await count('.wibox input')) === 0);
  await click('[data-act="wiTot"][data-v="-10"]'); await sleep(300); t = await txt();
  check('a tap on −10%: the score as read and what-if, and the lines that move', /BOS 100\.8 – 97\.2 DAL \(as read 112 – 108\)/.test(t) && /Total Points: Over 214\.5\s*68%\s*→\s*\d+%/.test(t) && (await count('.wib.on')) >= 2, (t.match(/BOS 100[^A]{0,160}/) || [''])[0]);
  const before = await pg.evaluate(() => JSON.stringify(window.__store['pred:nba:77'].pred.projected_points));
  check('…the saved reading is as it was', before === JSON.stringify({ away: 112, home: 108 }), before);
  // ⚙
  await click('[data-act="settings"]'); await sleep(300);
  const sets = await pg.evaluate(`[...${root}.querySelectorAll('[data-set]')].map(x => [x.dataset.set, x.type === 'checkbox' ? x.checked : null])`), by = Object.fromEntries(sets);
  check('⚙ has the new switches: late news and its own reading on, slimming on, desktop alerts and the second opinion off', by.lateNews === true && by.newsAuto === true && by.slim === true && by.alerts === false && by.second === false, sets.filter(x => ['lateNews', 'newsAuto', 'slim', 'alerts', 'second'].includes(x[0])));
  await click('[data-act="closeSettings"]'); await sleep(300);
  // 📈: put the learner back
  await click('[data-act="record"]'); await sleep(300);
  check('📈 has "Put back…"', await click('[data-act="learnBack"]')); await sleep(300);
  check('…a file field and a paste field', (await count('[data-lr="file"]')) === 1 && (await count('[data-lr="txt"]')) === 1);
  await pg.evaluate(`(() => { const el = ${root}.querySelector('[data-lr="txt"]'); el.value = ${JSON.stringify(copy)}; el.dispatchEvent(new Event('input', { bubbles: true, composed: true })); })()`); await sleep(400); t = await txt();
  check('a copy pasted into it is taken the moment it is whole: the sport\'s record is back, and 📈 lists it', /Put back: NHL \(30 graded readings\)/.test(t) && /NHL/.test(t) && (await pg.evaluate(() => window.__store['learn:nhl'] && window.__store['learn:nhl'].games)) === 30 && (await count('[data-lr="txt"]')) === 0, (t.match(/Put back:[^.]*\./) || [''])[0]);
  check('…and now there is a record, "Save as a file" is there', (await count('[data-act="learnFile"]')) === 1);
  await click('[data-act="closeRecord"]'); await sleep(300);
  // 🔧
  await click('[data-act="diag"]'); await sleep(300);
  check('🔧 has "Backtest file" (nothing reviewed yet: it says so)', await click('[data-act="btFile"]')); await sleep(300); t = await txt();
  check('…', /Nothing reviewed yet/.test(t), (t.match(/Nothing reviewed[^C]{0,30}/) || [''])[0]);
  await click('[data-act="closeDiag"]'); await sleep(300); t = await txt();
  check('back on the game: your bet is still on top; nothing odd in the panel', /Your bets on this game \(1\)/.test(t) && !/undefined|NaN|\[object/.test(t));
  check('no desktop alert (off by default)', (await pg.evaluate(() => window.__notes.length)) === 0);
  check('GET only to Real, nothing asked of Claude', [...methods].join() === 'GET' && (await pg.evaluate(() => window.__calls)) === 0, [...methods]);
  console.log('errors', errs);
  console.log(`${checks} checks, ${wrong} wrong`);
  await b.close();
  if (wrong || errs.length) process.exitCode = 1;
})().catch(e => { console.error(e); process.exitCode = 1; });
