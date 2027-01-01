// 1.61, in a browser: a soccer game in play (FUL @ TOT, 0-0 at 30'), its pre-game reading saved and held (nothing is asked of Claude), the
// totals bar of 85% on — "Wait for the drop" lists Total Goals Under 2.5:
//   - Real's line is read (GET /odds/markets) only while the total waits on screen, never two reads closer than the gap (3 minutes,
//     shortened here to 5 s), and the row says Real's line; when Real's line moves to one at the 85% bar: "the drop is here"
// (1.84.27: the row's own words are a wait with its chance — "If there is no goal by 54' …" —, no "not yet — the drop is Under N or higher")
//   - the panel shut: no more reads; the line first named is kept in storage
//   - GET only to Real, nothing asked of Claude, no page error, no price shown
const puppeteer = require('puppeteer');
const fs = require('fs');
const script = fs.readFileSync(require('path').join(__dirname, '..', 'real-predictor.user.js'), 'utf8').replace('saver: true }', 'saver: false, onStats: false }').replace('const GAME_VIEW = false;', 'const GAME_VIEW = true;').replace("attachShadow({ mode: 'closed' })", "attachShadow({ mode: 'open' })")
  .replace('BOOK_EVERY = 108000', 'BOOK_EVERY = 5000').replace('setInterval(() => { bookTick(); }, 12000);', 'setInterval(() => { bookTick(); }, 500);');
const now = Date.now(), FUL = { id: 13, key: 'FUL', name: 'Fulham' }, TOT = { id: 11, key: 'TOT', name: 'Tottenham' };
const game = { id: 555, sport: 'soccer', season: 2026, status: 'inprogress', awayTeamId: 13, homeTeamId: 11, awayTeam: FUL, homeTeam: TOT, dateTime: new Date(now - 32 * 60000).toISOString(), period: 1, periodName: '1st', timeRemainingMinutes: 30, timeRemainingSeconds: 0, awayTeamScore: 0, homeTeamScore: 0, isClosed: false, gameEndDateTime: null };
const T = (market, pick, confidence, team = 'game', counts = 'score') => ({ market, pick, confidence, team, counts, reason: 'r', against: 'a' });
const rec = { at: now - 3 * 3600e3, ver: '1.60.2', start: game.dateTime, kind: 'pre', label: 'FUL @ TOT', sport: 'soccer', bar: 60, tb: 85, frac: 1, fracRaw: 1, live: null, names: { a: ['FUL', 'Fulham'], h: ['TOT', 'Tottenham'] },
  pred: { summary: 'Few goals.', winner: { team: 'TOT', win_probability: 40 }, projected_points: { away: 1.2, home: 1.3 }, period_points: [{ period: 'H1', away: 0.5, home: 0.55 }, { period: 'H2', away: 0.7, home: 0.75 }],
    team_picks: [T('Total Goals', 'Under 2.5', 66), T('Double Chance', 'TOT or Draw', 70, 'TOT')], player_props: [], player_projections: [], key_factors: ['k'], risks: ['r'], poll_picks: [], team_stats: [], market_reads: [] } };
const store = { settings: { apiKey: 'sk-ant-test', model: 'claude-sonnet-5-5', auto: true, dailyBudget: 30, open: true, pinned: true, minConf: 60, totalsHigh: true, liveBoard: false }, 'pred:soccer:555': rec, holdGames: { 'soccer:555': now } };
const page = `<!doctype html><html><head><title>Fulham vs Tottenham | Real Sports App</title></head><body style="background:#000;color:#ddd"><h1>Game</h1><script>
const appFetch=window.fetch; setTimeout(()=>appFetch('https://web.realapp.com/games/555/sport/soccer/feed',{headers:{'real-request-token':'t'+Date.now()}}),300); setInterval(()=>appFetch('https://web.realapp.com/livefeed/all/feed',{headers:{'real-request-token':'t'+Date.now()}}),2000);</script></body></html>`;
let checks = 0, wrong = 0;
const check = (what, ok, got) => { checks++; if (!ok) wrong++; console.log(`${ok ? 'ok   ' : 'WRONG'} ${what}${got !== undefined && !ok ? ` → ${typeof got === 'string' ? got : JSON.stringify(got)}` : ''}`); };
const sleep = ms => new Promise(r => setTimeout(r, ms));
let bookL = 2.5;
(async () => {
  const b = await puppeteer.launch({ args: ['--no-sandbox'] });
  const errs = [], methods = new Set(), oddsAt = [];
  const pg = await b.newPage(); await pg.setViewport({ width: 1400, height: 1100 });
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
      else if (/\/odds\/markets$/.test(path)) { oddsAt.push(Date.now()); body = { groups: [{ id: 1, title: 'Total Goals' }], markets: [{ id: 10, oddsGroupId: 1, displayName: 'Total Goals', outcomes: [{ label: 'Over', line: bookL, formattedLine: `O ${bookL}`, odds: -110 }, { label: 'Under', line: bookL, formattedLine: `U ${bookL}`, odds: -120 }] }] }; }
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
  const t0 = Date.now(); while (!/Wait for the drop/.test(await txt()) && Date.now() - t0 < 30000) await sleep(500);
  const a = await txt(), row = (a.match(/Total Goals Under 2\.5[^]*?(?=Total Goals|A total is a pick only)/) || [''])[0];
  check('the panel opens on the game in play with "Wait for the drop" listing Total Goals Under 2.5', /Wait for the drop/.test(a) && /Under 2\.5/.test(row), a.slice(0, 400));
  { const t1 = Date.now(); while (!oddsAt.length && Date.now() - t1 < 15000) await sleep(300); }
  await sleep(1500);
  const b1 = await txt();
  check('(1.84.27) the row says the wait as a condition with its chance: "If there is no goal by M\' (about N in 10), Under 2.5 is about 85%"', /If there is no goal by \d+'(?:\+\d+)? \(about \d+ in 10\), Under 2\.5 is about 85%/.test(b1) && !/not yet|or higher/.test(b1), (b1.match(/On track for[^]{0,300}/) || [''])[0]);
  check('Real\'s line is read and shown on the row: "Real\'s line now: Under 2.5 (read …), N% by the reading\'s numbers"', oddsAt.length >= 1 && /Real's line now: Under 2\.5 \(read [^)]*\), \d+% by the reading's numbers\./.test(b1), { reads: oddsAt.length, row: (b1.match(/Real's line now[^]{0,120}/) || [''])[0] });
  check('…and the strip on top says Real\'s line too', /Wait for the drop · \d+[^]*Real Under 2\.5/.test(b1));
  // the gap: over ~14 s with a 5 s gap, three reads at most, never two closer than the gap
  const n0 = oddsAt.length; await sleep(14000);
  const gaps = oddsAt.slice(1).map((x, i) => x - oddsAt[i]);
  check('Real\'s line read again at the gap (5 s here, 3 minutes in the script) — never two reads closer than that (less the second of slack the timer is given, as the chat poll has)', oddsAt.length - n0 >= 2 && oddsAt.length - n0 <= 3 && gaps.every(g => g >= 4000), { reads: oddsAt.length - n0, gaps });
  // Real's line moves to one at the 85% bar by the reading's numbers (Under 4.5 at 0-0)
  bookL = 4.5; await sleep(6500);
  const c1 = await txt();
  check('Real\'s line moves to Under 4.5: "the drop is here"', /Real's line now: Under 4\.5 \(read [^)]*\), (?:8[5-9]|9\d)% by the reading's numbers: the drop is here/.test(c1) && /Real Under 4\.5[^]{0,40}the drop is here/.test(c1), { row: (c1.match(/Real's line now[^]{0,160}/) || [''])[0], strip: (c1.match(/⏳ Wait for the drop[^]{0,260}/) || [''])[0] });
  check('no price on the panel (Real\'s odds were in the answer: -110 / -120)', !/-110|-120/.test(c1));
  const mem = await pg.evaluate(() => window.__store.waits); // (1.84.27: a goals sport's wait is kept itself — its line, its score, its chance —, not 1.61's line first named)
  check('(1.84.27) the wait is kept by game: its line, the score it began at, its chance', !!(mem && mem.g['soccer:555'] && mem.g['soccer:555'].w[0].L === 2.5 && mem.g['soccer:555'].w[0].sc === '0-0' && mem.g['soccer:555'].w[0].o > 0), mem && mem.g);
  const others = await pg.evaluate(() => Object.keys(window.__store).filter(k => !/^pred:/.test(k) && /\b4\.5\b/.test(JSON.stringify(window.__store[k])))); // (Under 4.5 is Real's line alone here)
  check('(1.84.27) of Real\'s line only how far it stood from the panel\'s own even line is kept: one number a waiting total — the line itself (4.5) nowhere in storage', mem.gap.length === 1 && mem.gap[0].length === 3 && Math.abs(mem.gap[0][2]) < 10 && !others.length, { gap: mem.gap, others });
  // the panel shut: no more reads
  await pg.evaluate(() => document.getElementById('real-predictor').shadowRoot.querySelector('.head').click()); // (a tap on the head folds the panel)
  await sleep(1000); const n1 = oddsAt.length; await sleep(11000);
  const shut = await pg.evaluate(() => window.__store.settings.open === false);
  check('the panel shut: Real\'s line is not read again', oddsAt.length === n1, { before: n1, after: oddsAt.length, shut });
  check('nothing asked of Claude, GET only to Real, no page error', (await pg.evaluate(() => window.__claude)) === 0 && [...methods].every(m => m === 'GET') && !errs.length, { claude: await pg.evaluate(() => window.__claude), methods: [...methods], errs });
  console.log(`errors ${JSON.stringify(errs)} · Real methods ${JSON.stringify([...methods])}`);
  console.log(`\n${checks} checks, ${wrong} wrong`);
  await b.close(); process.exit(wrong ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
