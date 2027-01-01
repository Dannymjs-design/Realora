// 1.28, in a browser: "games starting together". IND @ CLE, three hours before its start, with three more NBA games at the same time on
// Real's day list (and one two hours later). After the game on screen's own reading, the others are read in the background one at a time —
// never two at once, never while the panel reads, never the later game — each saved as a pre-game reading marked "together", the panel's
// reading untouched; the board appears under Top picks while they are read and opens in full; Stop stops the one being read (its Claude call
// aborted, nothing saved) and the rest. Real is asked with GET only; Anthropic with POST only. A stand-in Claude answers each game with its
// own picks (the game told by its label in the request) and holds NYK @ MIL's first step until the call is aborted.
const puppeteer = require('puppeteer');
const fs = require('fs');
const script = fs.readFileSync(require('path').join(__dirname, '..', 'real-predictor.user.js'), 'utf8').replace('saver: true }', 'saver: false, onStats: false }').replace('const GAME_VIEW = false;', 'const GAME_VIEW = true;')
  .replace('}, 36000);', '}, 4000);').replace('Date.now() - lastLiveCheck < 69000', 'Date.now() - lastLiveCheck < 3000').replace('Date.now() - lastAutoRun < 180000', 'Date.now() - lastAutoRun < 3000').replace("attachShadow({ mode: 'closed' })", "attachShadow({ mode: 'open' })")
  .replace('BG_REST = 15000', 'BG_REST = 1500').replace('BG_KICK = 10000', 'BG_KICK = 1000'); // (the background's pause between games and its kick, shortened)
const T = { 1: { id: 1, key: 'IND', name: 'Pacers' }, 2: { id: 2, key: 'CLE', name: 'Cavaliers' }, 3: { id: 3, key: 'BOS', name: 'Celtics' }, 4: { id: 4, key: 'DAL', name: 'Mavericks' }, 5: { id: 5, key: 'LAL', name: 'Lakers' },
  6: { id: 6, key: 'NOP', name: 'Pelicans' }, 7: { id: 7, key: 'NYK', name: 'Knicks' }, 8: { id: 8, key: 'MIL', name: 'Bucks' }, 9: { id: 9, key: 'TOR', name: 'Raptors' }, 10: { id: 10, key: 'SAS', name: 'Spurs' } };
const START = Math.round((Date.now() + 3 * 3600e3) / 60000) * 60000, DAY = new Date(START).toLocaleDateString('en-CA', { timeZone: 'America/New_York' });
const mk = (id, a, h, start = START) => ({ id, sport: 'nba', season: 2027, status: 'scheduled', day: DAY, dateTime: new Date(start).toISOString(), awayTeamId: a, homeTeamId: h, awayTeam: T[a], homeTeam: T[h], period: 0, awayTeamScore: 0, homeTeamScore: 0,
  isClosed: false, gameEndDateTime: null, closedAt: null, pointSpread: '-4.5', overUnder: '221.5', homeMoneyline: -180, awayMoneyline: 150, drawMoneyline: null, spreadTeamId: null });
const G = { 77: mk(77, 1, 2), 78: mk(78, 3, 4), 79: mk(79, 5, 6), 80: mk(80, 7, 8), 81: mk(81, 9, 10, START + 2 * 3600e3) };
const LABEL = { 77: 'IND @ CLE', 78: 'BOS @ DAL', 79: 'LAL @ NOP', 80: 'NYK @ MIL', 81: 'TOR @ SAS' };
const readOf = (id, c) => { const H = G[id].homeTeam.key, rk = (n, f) => ({ reason: 'r', against: 'a', risk: `${n}: r`, risk_clear: 70, ...f });
  return { summary: `${LABEL[id]} read.`, winner: { team: H, win_probability: c, projected_score: `${G[id].awayTeam.key} 104 - ${H} 112` }, projected_points: { away: 104, home: 112 },
    team_picks: [rk('GAME SCRIPT', { market: 'Spread', pick: `${H} -3.5`, confidence: c, team: H, counts: 'score' }), rk('PACE & EFFICIENCY', { market: 'Total Points', pick: 'Over 210.5', confidence: c - 5, team: 'game', counts: 'score' })],
    player_props: [], player_projections: [], key_factors: ['k'], risks: ['r'], poll_picks: [], period_points: [], team_stats: [], market_reads: [] }; };
const ANSWERS = { 'IND @ CLE': readOf(77, 72), 'BOS @ DAL': readOf(78, 81), 'LAL @ NOP': readOf(79, 76), 'NYK @ MIL': readOf(80, 70) };
const NAMES = Object.fromEntries([77, 78, 79, 80].map(id => [LABEL[id], [G[id].awayTeam.name, G[id].homeTeam.name]]));
const page = `<!doctype html><html><head><title>Pacers vs Cavaliers | Real Sports App</title></head><body style="background:#000;color:#ddd"><h1>Game</h1><script>
const appFetch=window.fetch; setTimeout(()=>appFetch('https://web.realapp.com/games/77/sport/nba/feed',{headers:{'real-request-token':'t'+Date.now()}}),300); setInterval(()=>appFetch('https://web.realapp.com/livefeed/all/feed',{headers:{'real-request-token':'t'+Date.now()}}),2000);</script></body></html>`;
let checks = 0, wrong = 0;
const check = (what, ok, got) => { checks++; if (!ok) wrong++; console.log(`${ok ? 'ok   ' : 'WRONG'} ${what}${got !== undefined ? ` → ${typeof got === 'string' ? got : JSON.stringify(got)}` : ''}`); };
const sleep = ms => new Promise(r => setTimeout(r, ms));

(async () => {
  check('the test\'s own replacements are in the script (the background\'s pause and kick)', /BG_REST = 1500,/.test(script) && /BG_KICK = 1000,/.test(script) && /\}, 4000\);/.test(script));
  const b = await puppeteer.launch({ args: ['--no-sandbox'] });
  const p = await b.newPage(); await p.setViewport({ width: 1400, height: 1300 });
  const errs = [], methods = new Set(), reads = []; let dayReads = 0;
  p.on('pageerror', e => errs.push(String(e)));
  await p.setRequestInterception(true);
  p.on('request', async r => { const u = r.url();
    if (u.startsWith('https://www.realapp.com/')) return r.respond({ contentType: 'text/html', body: page });
    if (u.startsWith('https://web.realapp.com/')) { const cors = { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*' };
      if (r.method() === 'OPTIONS') return r.respond({ status: 204, headers: cors, body: '' }); methods.add(r.method());
      const path = u.replace('https://web.realapp.com', '').split('?')[0]; let body = {}, m;
      if (!/^\/livefeed\//.test(path) && !/\/feed$/.test(path)) reads.push({ t: Date.now(), path }); // (the script's reads; Real's page's own aren't counted)
      if ((m = /^\/games\/(\d+)\/sport\/nba\/light$/.exec(path)) && G[m[1]]) body = { game: G[m[1]] };
      else if ((m = /^\/teams\/(\d+)\/sport\/nba$/.exec(path)) && T[m[1]]) body = { team: T[m[1]] };
      else if (/^\/home\/nba\/day\/next$/.test(path)) { dayReads++; body = { content: { games: Object.values(G) } }; }
      try { return await r.respond({ contentType: 'application/json', headers: cors, body: JSON.stringify(body) }); } catch { return; } } // (a read the panel aborted meanwhile)
    return r.continue(); });
  // GM_xmlhttpRequest: a stand-in Claude — each call told by the game's label in it, answered in 0.8 s with that game's own picks, except
  // the held game's (until it is aborted); the briefing names both sides, the picks step gets the reading back (its summary names the game); in flight counted; every request recorded (method, address, game).
  await p.evaluateOnNewDocument(`window.__store={"settings":{"apiKey":"sk-ant-test","model":"claude-sonnet-5-5","auto":true,"dailyBudget":30,"open":true,"pinned":true,"minConf":60,"learn":false}};
    window.GM_getValue=k=>window.__store[k]===undefined?undefined:JSON.parse(JSON.stringify(window.__store[k])); window.GM_setValue=(k,v)=>{window.__store[k]=JSON.parse(JSON.stringify(v))}; window.GM_deleteValue=k=>{delete window.__store[k]};
    window.unsafeWindow=window; window.GM_listValues=()=>Object.keys(window.__store); window.GM_setClipboard=()=>{}; window.GM_info={script:{version:'1.28.0'}};
    window.__answers=ANSWERS; window.__names=NAMES; window.__hold='NYK @ MIL'; window.__gm=[]; window.__flight=0; window.__maxFlight=0; window.__aborts=0; window.__held=null;
    window.GM_xmlhttpRequest=o=>{ if(['api-web.nhle.com','site.api.espn.com','cdn.nba.com'].some(h=>String(o.url).startsWith('https://'+h+'/'))){setTimeout(()=>o.onerror&&o.onerror({status:0}),5);return {abort(){}};} /* 1.29: the outside scoreboards (the live clock) answer nothing here */ const d=String(o.data||''), game=Object.keys(window.__names).find(l=>d.includes(window.__names[l][0])&&d.includes(window.__names[l][1]))||Object.keys(window.__answers).find(l=>d.includes(l+' read.'))||null; window.__gm.push({ method:o.method, url:String(o.url), game, t:Date.now() });
      window.__flight++; window.__maxFlight=Math.max(window.__maxFlight,window.__flight); let over=false; const end=()=>{ if(over) return false; over=true; window.__flight--; return true; };
      if(game && game===window.__hold) window.__held=game;
      else setTimeout(()=>{ if(!end()) return; o.onload({status:200,responseText:JSON.stringify({stop_reason:'end_turn',usage:{input_tokens:20000,output_tokens:5000},content:[{type:'text',text:JSON.stringify(window.__answers[game]||window.__answers['IND @ CLE'])}]})}); },800);
      return { abort(){ if(!end()) return; window.__aborts++; if(o.onabort) o.onabort(); } }; };`.replace('ANSWERS', JSON.stringify(ANSWERS)).replace('NAMES', JSON.stringify(NAMES)));
  await p.evaluateOnNewDocument(script);
  const look = () => p.evaluate(() => { const r = document.getElementById('real-predictor')?.shadowRoot; return r ? [...r.children].filter(c => c.tagName !== 'STYLE').map(c => c.textContent).join(' ').replace(/\s+/g, ' ') : ''; });
  const q = sel => p.evaluate(s => { const r = document.getElementById('real-predictor')?.shadowRoot; const el = r && r.querySelector(s); return el ? el.outerHTML : null; }, sel);
  const click = async sel => { const h = (await p.evaluateHandle(s => document.getElementById('real-predictor')?.shadowRoot?.querySelector(s) || null, sel)).asElement(); if (!h) return false; await h.click(); return true; };
  const rec = id => p.evaluate(k => window.__store[k] || null, `pred:nba:${id}`);
  const until = async (f, ms = 90000) => { const t0 = Date.now(); while (Date.now() - t0 < ms) { if (await f()) return true; await sleep(150); } return false; };
  const gameOf = path => +((/^\/games\/(\d+)\//.exec(path) || [])[1] || 0);

  await p.goto('https://www.realapp.com/IndCleGame1');
  // 1) the game on screen's own reading first
  // (1.69.0: one minus on one screen — the panel writes "CLE −4.5" as the card does, k1 and the review's R4)
  check('the game on screen is read and shown first (its own reading — not marked as a background one)', await until(async () => !!(await rec(77)) && /CLE [-−]3\.5/.test(await look())) && !(await rec(77)).auto);
  // 2) the others, in the background, one at a time
  const twoRead = await until(async () => !!(await rec(78)) && !!(await rec(79)) && !!(await p.evaluate(() => window.__held)), 150000);
  check('the games starting with it are read in the background — BOS @ DAL and LAL @ NOP saved, NYK @ MIL being read', twoRead, await p.evaluate(() => Object.keys(window.__store).filter(k => /^pred:/.test(k))));
  const r78 = await rec(78), r79 = await rec(79);
  check('…each saved as a pre-game reading marked "together", with the group\'s start, in its own names', r78 && r78.auto === 'together' && r78.autoWith === START && r78.kind === 'pre' && r78.label === 'BOS @ DAL' && r79 && r79.auto === 'together' && r79.label === 'LAL @ NOP', r78 && { auto: r78.auto, label: r78.label, autoWith: r78.autoWith });
  const gm = await p.evaluate(() => window.__gm), first77 = gm.find(x => x.game === 'IND @ CLE').t;
  const span = id => { const ts = reads.filter(x => gameOf(x.path) === id).map(x => x.t); return ts.length ? [Math.min(...ts), Math.max(...ts)] : null; };
  const s78 = span(78), s79 = span(79), s80 = span(80);
  check('…one at a time: each game\'s reads after the one before was done (BOS @ DAL, then LAL @ NOP, then NYK @ MIL), all after the game on screen was gathered', s78 && s79 && s80 && s78[0] > first77 && s79[0] > s78[1] && s80[0] > s79[1], { s78, s79, s80, first77 });
  check('…never two Claude calls at once', (await p.evaluate(() => window.__maxFlight)) === 1, await p.evaluate(() => window.__maxFlight));
  check('…the day list read once; the game two hours later never read', dayReads === 1 && !span(81), { dayReads, s81: span(81) });
  check('…every Claude call told by its game (the stand-in found each one\'s label)', gm.every(x => x.game), gm.map(x => x.game));
  // 3) the board on the Team picks tab, while NYK @ MIL is read
  const best = await q('.best:has([data-act="board"])');
  const bestTxt = (best || '').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ');
  check('the board under Top picks: the best across the 3 games read, the background\'s progress on NYK @ MIL, Stop, and "All 4 games"', /Best across 3 games at/.test(bestTxt) && /Reading the others: 3 of 3 — NYK @ MIL/.test(bestTxt) && /data-act="bgStop"/.test(best || '') && /All 4 games/.test(bestTxt), bestTxt.slice(0, 220));
  // (1.82.0, the look: a chance's % is a small sign of its own, beside its ring)
  const shown = [...bestTxt.matchAll(/\d+ ((?:[A-Z]{3}) @ (?:[A-Z]{3})) · (?:Spread|Total Points) ([^%]*?) (\d+) ?%/g)].map(m => ({ game: m[1], pick: m[2], c: +m[3] }));
  check('…three picks, each in its own reading\'s words (BOS @ DAL\'s spread is DAL\'s, never the game on screen\'s), the best first', shown.length === 3 && shown.every((x, i) => !i || shown[i - 1].c >= x.c)
    && shown.every(x => x.pick.includes(x.game.slice(-3)) || /^(· (?:alt|safer line) )?Over /.test(x.pick) /* (1.70.7 F36) */) /* (1.58.3: a total inside its likely range shows its safer line) */ && !/BOS @ DAL · Spread CLE/.test(bestTxt), shown);
  // (1.69.0: one minus on one screen — the panel writes "CLE −4.5" as the card does, k1 and the review's R4)
  check('…the panel\'s own reading untouched: still IND @ CLE\'s', /CLE [-−]3\.5/.test(await look()) && !(await q('.wait')), (await look()).slice(0, 120));
  await click('[data-act="board"]'); await sleep(400);
  const board = await look();
  check('"All 4 games" opens the board: the best picks across the games, then each game (NYK @ MIL being read)', /Games starting at/.test(board) && /Best picks across the games/.test(board) && /Each game/.test(board) && /reading…/.test(board) && /LAL @ NOP/.test(board), board.slice(0, 260));
  // 4) Stop
  const nReads = reads.length, nCalls = (await p.evaluate(() => window.__gm)).length;
  await click('.working [data-act="bgStop"]'); await sleep(600);
  check('Stop: NYK @ MIL\'s Claude call is aborted, nothing of it saved, the Stop kept for the other tabs', (await p.evaluate(() => window.__aborts)) === 1 && !(await rec(80)) && (await p.evaluate(() => Object.keys(window.__store.bgStopped || {}).length)) === 1, await p.evaluate(() => window.__aborts));
  const board2 = await look();
  check('…the board says so: no progress line, NYK @ MIL "not read"', !/Reading the others/.test(board2) && /NYK @ MIL[^·]*not read/.test(board2), (board2.match(/NYK @ MIL.{0,40}/) || [''])[0]);
  await sleep(6000);
  check('…and nothing more is read in the background', reads.slice(nReads).every(x => !gameOf(x.path) || gameOf(x.path) === 77) && (await p.evaluate(() => window.__gm)).length === nCalls, reads.slice(nReads).map(x => x.path).slice(0, 6));
  await click('[data-act="closeBoard"]'); await sleep(400);
  // (1.69.0: one minus on one screen — the panel writes "CLE −4.5" as the card does, k1 and the review's R4)
  check('Done: back to the Team picks tab, the readings made stay on the board', /CLE [-−]3\.5/.test(await look()) && /Best across 3 games/.test(await look()) && !/Reading the others/.test(await look()));
  const gm2 = await p.evaluate(() => window.__gm);
  console.log(`Claude calls: ${gm2.length} · Real methods: ${[...methods].join(',')} · non-GET: ${[...methods].filter(m => m !== 'GET').length}`);
  check('only GETs went to Real', [...methods].every(m => m === 'GET'), [...methods]);
  check('only POSTs to Anthropic went anywhere else', gm2.length > 0 && gm2.every(x => x.method === 'POST' && x.url.startsWith('https://api.anthropic.com/')), [...new Set(gm2.map(x => `${x.method} ${x.url}`))]);
  console.log('errors ' + JSON.stringify(errs));
  console.log(`${checks} checks, ${wrong} wrong`);
  await b.close();
  if (wrong || errs.length) process.exitCode = 1;
})();
