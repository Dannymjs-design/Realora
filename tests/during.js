// 1.21.1, in a browser: the game moves while Claude is reading. IND @ CLE, Dec 2 2026 — a 2nd-quarter reading was read at 22-33; while the
// two Claude calls ran, IND went on an 8-0 run and Siakam hit his second three (28-33), and ten seconds after the reading appeared six
// of its picks sat in "slipped into the red". Here Real's stand-in moves the game the moment the stand-in Claude is asked, and holds
// its answer back a moment. The reading must open on numbers that are true when it appears: no slipped box, the picks the game went
// against brought down to where they stand ("Lowered from"), the panel saying why — and only GETs to Real.
const puppeteer = require('puppeteer');
const fs = require('fs');
const script = fs.readFileSync(require('path').join(__dirname, '..', 'real-predictor.user.js'), 'utf8')
  .replace('}, 60000);', '}, 4000);').replace('Date.now() - lastLiveCheck < 115000', 'Date.now() - lastLiveCheck < 3000').replace('Date.now() - lastAutoRun < 180000', 'Date.now() - lastAutoRun < 3000').replace("attachShadow({ mode: 'closed' })", "attachShadow({ mode: 'open' })");
const read = { summary: 'CLE up 11 early in the 2nd quarter; Mobley and Allen own the glass.', winner: { team: 'Cleveland Cavaliers', win_probability: 76, projected_score: 'IND 104 - CLE 118' }, projected_points: { away: 104, home: 118 },
  team_picks: [{ market: '1st Half Spread (own line)', pick: 'CLE -7.5', confidence: 73, team: 'CLE', counts: 'score', reason: 'r', against: 'a' }, { market: 'Spread', pick: 'CLE -7.5', confidence: 66, team: 'CLE', counts: 'score', reason: 'r', against: 'a' },
    { market: 'Moneyline', pick: 'CLE', confidence: 76, team: 'CLE', counts: 'score', reason: 'r', against: 'a' }],
  player_props: [{ player: 'Pascal Siakam', market: 'Made Threes', line: '2.5', pick: 'under', projection: 2.2, range_low: 1, range_high: 4, confidence: 66, hit_rate: '6/10', reason: 'r', against: 'a' }],
  player_projections: [], key_factors: ['k'], risks: ['r'], poll_picks: [], period_points: [], team_stats: [], market_reads: [] };
const T = { 1: { id: 1, key: 'IND', name: 'Pacers' }, 2: { id: 2, key: 'CLE', name: 'Cavaliers' } };
const game = { id: 77, sport: 'nba', season: 2026, status: 'inprogress', awayTeamId: 1, homeTeamId: 2, awayTeam: T[1], homeTeam: T[2], dateTime: new Date(Date.now() - 50 * 60000).toISOString(), period: 2, periodName: '2nd', timeRemainingMinutes: 10, timeRemainingSeconds: 32, awayTeamScore: 22, homeTeamScore: 33, isClosed: false, gameEndDateTime: null };
const sv = o => Object.entries(o).map(([label, value]) => ({ label, value }));
const boxOf = threes => ({ playerBoxScores: [{ teamId: 1, playerId: 11, player: { firstName: 'Pascal', lastName: 'Siakam' }, statValues: sv({ min: 15, pts: 8 + threes * 3, reb: 3, '3fg': `${threes}/${threes + 2}` }) },
  { teamId: 2, playerId: 21, player: { firstName: 'Jarrett', lastName: 'Allen' }, statValues: sv({ min: 14, pts: 8, reb: 6 }) }, { teamId: 1, playerId: 12, player: { firstName: 'A', lastName: 'B' }, statValues: sv({ min: 10, pts: 4 }) },
  { teamId: 2, playerId: 22, player: { firstName: 'C', lastName: 'D' }, statValues: sv({ min: 10, pts: 6 }) }], gameBoxScore: { periods: [{ label: '1st', awayTeamScore: 20, homeTeamScore: 31 }], teamBoxScores: [] } });
const page = `<!doctype html><html><head><title>Pacers vs Cavaliers | Real Sports App</title></head><body style="background:#000;color:#ddd"><h1>Game</h1><script>
const appFetch=window.fetch; setTimeout(()=>appFetch('https://web.realapp.com/games/77/sport/nba/feed',{headers:{'real-request-token':'t'+Date.now()}}),300); setInterval(()=>appFetch('https://web.realapp.com/livefeed/all/feed',{headers:{'real-request-token':'t'+Date.now()}}),2000);</script></body></html>`;
let checks = 0, wrong = 0;
const check = (what, ok, got) => { checks++; if (!ok) wrong++; console.log(`${ok ? 'ok   ' : 'WRONG'} ${what}${got !== undefined ? ` → ${typeof got === 'string' ? got : JSON.stringify(got)}` : ''}`); };
const sleep = ms => new Promise(r => setTimeout(r, ms));
(async () => {
  const b = await puppeteer.launch({ args: ['--no-sandbox'] });
  const p = await b.newPage(); await p.setViewport({ width: 1400, height: 1300 });
  const errs = [], methods = new Set(); let moved = false; const lightsAfterMove = [];
  p.on('pageerror', e => errs.push(String(e)));
  await p.exposeFunction('__claudeAsked', () => { if (!moved) { moved = true; Object.assign(game, { awayTeamScore: 28, timeRemainingMinutes: 9, timeRemainingSeconds: 42 }); } }); // the 8-0 run, while Claude reads
  await p.setRequestInterception(true);
  p.on('request', r => { const u = r.url();
    if (u.startsWith('https://www.realapp.com/')) return r.respond({ contentType: 'text/html', body: page });
    if (u.startsWith('https://web.realapp.com/')) { const cors = { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*' };
      if (r.method() === 'OPTIONS') return r.respond({ status: 204, headers: cors, body: '' }); methods.add(r.method());
      const path = u.split('?')[0]; let body = {};
      if (/\/games\/77\/sport\/nba\/light$/.test(path)) { body = { game }; if (moved) lightsAfterMove.push(Date.now()); }
      else if (/\/games\/77\/sport\/nba\/stats$/.test(path)) body = boxOf(moved ? 2 : 1);
      else if (/\/players$/.test(path)) body = { players: [{ id: 11, teamId: 1, firstName: 'Pascal', lastName: 'Siakam', position: 'F', team: T[1] }, { id: 21, teamId: 2, firstName: 'Jarrett', lastName: 'Allen', position: 'C', team: T[2] }] };
      return r.respond({ contentType: 'application/json', headers: cors, body: JSON.stringify(body) }); }
    return r.continue(); });
  await p.evaluateOnNewDocument(`window.__store={"settings":{"apiKey":"sk-ant-test","model":"claude-sonnet-5-5","auto":true,"dailyBudget":30,"open":true,"pinned":true,"minConf":60}};
    window.GM_getValue=k=>window.__store[k]===undefined?undefined:JSON.parse(JSON.stringify(window.__store[k])); window.GM_setValue=(k,v)=>{window.__store[k]=JSON.parse(JSON.stringify(v))}; window.GM_deleteValue=k=>{delete window.__store[k]};
    window.unsafeWindow=window; window.GM_listValues=()=>Object.keys(window.__store); window.GM_setClipboard=()=>{}; window.GM_info={script:{version:'1.21.1'}}; window.__calls=0;
    window.GM_xmlhttpRequest=o=>{window.__calls++; window.__claudeAsked(); setTimeout(()=>o.onload({status:200,responseText:JSON.stringify({stop_reason:'end_turn',usage:{input_tokens:20000,output_tokens:5000},content:[{type:'text',text:JSON.stringify(READ)}]})}),1500)};`.replace('READ', JSON.stringify(read)));
  await p.evaluateOnNewDocument(script);
  const look = () => p.evaluate(() => { const r = document.getElementById('real-predictor')?.shadowRoot; return r ? r.textContent.replace(/\s+/g, ' ') : ''; });
  await p.goto('https://www.realapp.com/IndCleGame1');
  { const t0 = Date.now(); while (Date.now() - t0 < 90000) { const n = await p.evaluate(() => window.__calls); const saved = await p.evaluate(() => !!window.__store['pred:nba:77:live'] || !!window.__store['pred:nba:77']); if (n >= 2 && saved) break; await sleep(500); } }
  await sleep(600); // (the panel is drawn as the reading is saved — this is the first look, well inside ten seconds)
  const txt = await look(), saved = await p.evaluate(() => window.__store['pred:nba:77:live'] || window.__store['pred:nba:77']);
  check('the reading was made from 22-33 and saved (two Claude calls)', !!saved && saved.live?.away === 22 && saved.live?.home === 33, saved && saved.live);
  check('when the reading was ready, Real was read again (the game had moved: 28-33)', lightsAfterMove.length >= 1 && saved?.caughtUp?.now === '28-33' && saved?.caughtUp?.lowered >= 1, saved && saved.caughtUp);
  check('the panel opens with no "slipped into the red" box — nothing slipped before you saw it', !/slipped into the red/.test(txt), (txt.match(/\d+ picks? (have|has) slipped[^:]*/) || ['(none)'])[0]);
  check('…it says why some picks are lower than Claude gave them, with the scores', /The game moved on while this reading was being made \(22-33 → 28-33\)/.test(txt), (txt.match(/The game moved on[^.]*\./) || [''])[0]);
  const spr = saved?.pred?.team_picks?.find(t => t.market === '1st Half Spread (own line)'), sia = saved?.pred?.player_props?.[0];
  check('…the 1st-half spread (73% at 22-33) is shown at its chance now, and so is Siakam\'s Under 2.5 threes after his second three', spr?.cut?.why === 'moved' && spr.confidence < 60 && spr.raw_confidence === 73 && sia?.cut?.why === 'moved' && sia.confidence < 50, { spread: spr && [spr.raw_confidence, spr.confidence], siakam: sia && [sia.raw_confidence, sia.confidence] });
  await sleep(9000); // a couple of live checks later, the game still where it was
  const txt2 = await look();
  check('ten seconds on, still nothing in the slipped box (the live % started where the picks were shown)', !/slipped into the red/.test(txt2), (txt2.match(/\d+ picks? (have|has) slipped[^:]*/) || ['(none)'])[0]);
  console.log(`Claude calls: ${await p.evaluate(() => window.__calls)} · Real methods: ${[...methods].join(',')} · non-GET: ${[...methods].filter(m => m !== 'GET').length}`);
  console.log('errors ' + JSON.stringify(errs));
  console.log(`${checks} checks, ${wrong} wrong`);
  await b.close();
  if (wrong || errs.length) process.exitCode = 1;
})();
