// 1.28, in a browser: a deep pre-game reading ("it can take as long as it wants if it's a pre game and the game doesn't start soon" — the
// user, Dec 4 2026). IND @ CLE three hours before its start. The panel reads it on its own: the wait screen lists the stages — Real's data
// with its reads counted, then Claude reading with a clock that moves (patched in place, the KB of the streamed answer beside it), then the
// check of the reading's numbers (its quarters don't add up to its projected score here), then the picks. Real is read deeper (the league's
// recent games before Claude) with its reads spaced. A Cancel during the check aborts that call and saves nothing; Predict makes the whole
// deep reading, saved as deep and checked, its made line "Deep pre-game reading · checked". The stand-in Claude answers as Anthropic's
// stream does (server-sent events, handed over with onprogress and at onload, as Tampermonkey does). Real is asked with GET only; Anthropic
// with POST only, every call streamed with its effort.
const puppeteer = require('puppeteer');
const fs = require('fs');
const script = fs.readFileSync(require('path').join(__dirname, '..', 'real-predictor.user.js'), 'utf8').replace('saver: true }', 'saver: false, onStats: false }').replace('const GAME_VIEW = false;', 'const GAME_VIEW = true;')
  .replace('}, 36000);', '}, 4000);').replace('Date.now() - lastLiveCheck < 69000', 'Date.now() - lastLiveCheck < 3000').replace('Date.now() - lastAutoRun < 180000', 'Date.now() - lastAutoRun < 3000').replace("attachShadow({ mode: 'closed' })", "attachShadow({ mode: 'open' })");
const T = { 1: { id: 1, key: 'IND', name: 'Pacers' }, 2: { id: 2, key: 'CLE', name: 'Cavaliers' }, 9: { id: 9, key: 'BOS', name: 'Celtics' } };
const START = Math.round((Date.now() + 3 * 3600e3) / 60000) * 60000;
const game = { id: 77, sport: 'nba', season: 2027, status: 'scheduled', awayTeamId: 1, homeTeamId: 2, awayTeam: T[1], homeTeam: T[2], dateTime: new Date(START).toISOString(), period: 0, awayTeamScore: 0, homeTeamScore: 0, isClosed: false, gameEndDateTime: null };
const past = (id, t, i) => ({ id, sport: 'nba', season: 2027, status: 'final', isClosed: true, awayTeamId: t, homeTeamId: 9, awayTeam: T[t], homeTeam: T[9], dateTime: new Date(Date.now() - (i + 1) * 864e5).toISOString(), awayTeamScore: 104 + i, homeTeamScore: 99, period: 4, periodName: 'Final' });
const PAST = Object.fromEntries([1, 2].flatMap(t => [0, 1, 2, 3, 4, 5].map(i => { const id = t * 100 + i; return [id, past(id, t, i)]; })));
const sv = o => Object.entries(o).map(([label, value]) => ({ label, value }));
const boxOf = g => ({ playerBoxScores: [{ teamId: g.awayTeamId, playerId: g.awayTeamId * 10 + 1, player: { firstName: 'A', lastName: `Player${g.awayTeamId}` }, statValues: sv({ min: 34, pts: 22, reb: 6, ast: 5 }) }],
  gameBoxScore: { periods: [{ label: '1st', awayTeamScore: 26, homeTeamScore: 25 }, { label: '2nd', awayTeamScore: 26, homeTeamScore: 25 }, { label: '3rd', awayTeamScore: 26, homeTeamScore: 25 }, { label: '4th', awayTeamScore: g.awayTeamScore - 78, homeTeamScore: 24 }], teamBoxScores: [] } });
const READ = { summary: 'CLE by 8.', winner: { team: 'CLE', win_probability: 69, projected_score: 'IND 104 - CLE 112' }, projected_points: { away: 104, home: 112 },
  team_picks: [{ market: 'Spread', pick: 'CLE -4.5', confidence: 66, team: 'CLE', counts: 'score', reason: 'r', against: 'a', risk: 'GAME SCRIPT: r', risk_clear: 70 }],
  player_props: [], player_projections: [], key_factors: ['k'], risks: ['r'], poll_picks: [], team_stats: [], market_reads: [],
  period_points: [{ period: 'Q1', away: 26, home: 28 }, { period: 'Q2', away: 26, home: 28 }, { period: 'Q3', away: 26, home: 28 }, { period: 'Q4', away: 26, home: 28 }] };
const OFF = JSON.parse(JSON.stringify(READ)); OFF.period_points[3] = { period: 'Q4', away: 16, home: 18 }; // (its quarters add up to 94-102 under a 104-112 projection: the check step runs)
const page = `<!doctype html><html><head><title>Pacers vs Cavaliers | Real Sports App</title></head><body style="background:#000;color:#ddd"><h1>Game</h1><script>
const appFetch=window.fetch; setTimeout(()=>appFetch('https://web.realapp.com/games/77/sport/nba/feed',{headers:{'real-request-token':'t'+Date.now()}}),300); setInterval(()=>appFetch('https://web.realapp.com/livefeed/all/feed',{headers:{'real-request-token':'t'+Date.now()}}),2000);</script></body></html>`;
const CANCELLED = 'Reading cancelled — nothing was saved. Press Predict when you want one.';
let checks = 0, wrong = 0;
const check = (what, ok, got) => { checks++; if (!ok) wrong++; console.log(`${ok ? 'ok   ' : 'WRONG'} ${what}${got !== undefined ? ` → ${typeof got === 'string' ? got : JSON.stringify(got)}` : ''}`); };
const sleep = ms => new Promise(r => setTimeout(r, ms));

(async () => {
  const b = await puppeteer.launch({ args: ['--no-sandbox'] });
  const p = await b.newPage(); await p.setViewport({ width: 1400, height: 1300 });
  const errs = [], methods = new Set(), reads = [];
  p.on('pageerror', e => errs.push(String(e)));
  await p.setRequestInterception(true);
  p.on('request', async r => { const u = r.url();
    if (u.startsWith('https://www.realapp.com/')) return r.respond({ contentType: 'text/html', body: page });
    if (u.startsWith('https://web.realapp.com/')) { const cors = { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*' };
      if (r.method() === 'OPTIONS') return r.respond({ status: 204, headers: cors, body: '' }); methods.add(r.method());
      const path = u.replace('https://web.realapp.com', '').split('?')[0]; let body = {}, m;
      if (!/^\/livefeed\//.test(path) && !/^\/games\/77\/sport\/nba\/feed$/.test(path)) reads.push({ t: Date.now(), path }); // (the script's reads; Real's page's own aren't counted)
      if (path === '/games/77/sport/nba/light') body = { game };
      else if ((m = /^\/games\/(\d+)\/sport\/nba\/light$/.exec(path)) && PAST[m[1]]) body = { game: PAST[m[1]] };
      else if ((m = /^\/games\/(\d+)\/sport\/nba\/stats$/.exec(path)) && PAST[m[1]]) body = boxOf(PAST[m[1]]);
      else if ((m = /^\/teams\/(\d+)\/sport\/nba$/.exec(path)) && T[m[1]]) body = { team: T[m[1]] };
      else if ((m = /^\/teams\/([12])\/sport\/nba\/recentgames$/.exec(path))) body = { games: Object.values(PAST).filter(g => g.awayTeamId === +m[1]) };
      else if (/^\/games\/nba\/day\//.test(path)) body = { games: [] };
      try { return await r.respond({ contentType: 'application/json', headers: cors, body: JSON.stringify(body) }); } catch { return; } } // (a read the panel aborted meanwhile)
    return r.continue(); });
  // GM_xmlhttpRequest: a stand-in Claude that answers as Anthropic's stream does — message_start, the text in deltas, message_delta,
  // message_stop — handing the text over as it comes (onprogress, a growing responseText) and whole at onload. Each call is told by its
  // system and text: the reading (its quarters don't add up), the check (held while window.__holdCheck, until aborted), the picks.
  await p.evaluateOnNewDocument(`window.__store={"settings":{"apiKey":"sk-ant-test","model":"claude-sonnet-5-5","auto":true,"dailyBudget":30,"open":true,"pinned":true,"minConf":60,"learn":false}};
    window.GM_getValue=k=>window.__store[k]===undefined?undefined:JSON.parse(JSON.stringify(window.__store[k])); window.GM_setValue=(k,v)=>{window.__store[k]=JSON.parse(JSON.stringify(v))}; window.GM_deleteValue=k=>{delete window.__store[k]};
    window.unsafeWindow=window; window.GM_listValues=()=>Object.keys(window.__store); window.GM_setClipboard=()=>{}; window.GM_info={script:{version:'1.28.0'}};
    window.__gm=[]; window.__aborts=0; window.__holdCheck=true; window.__progress=0;
    const ev=(type,data)=>'event: '+type+'\\ndata: '+JSON.stringify(Object.assign({type},data))+'\\n\\n';
    const sse=text=>{ const n=Math.ceil(text.length/3); return [ev('message_start',{message:{id:'msg_01',type:'message',role:'assistant',content:[],stop_reason:null,usage:{input_tokens:30000,output_tokens:1}}}),
      ev('content_block_start',{index:0,content_block:{type:'text',text:''}}), ...[0,1,2].map(i=>ev('content_block_delta',{index:0,delta:{type:'text_delta',text:text.slice(i*n,(i+1)*n)}})),
      ev('content_block_stop',{index:0}), ev('message_delta',{delta:{stop_reason:'end_turn',stop_sequence:null},usage:{output_tokens:6000}}), ev('message_stop',{})]; };
    window.GM_xmlhttpRequest=o=>{ if(['api-web.nhle.com','site.api.espn.com','cdn.nba.com'].some(h=>String(o.url).startsWith('https://'+h+'/'))){setTimeout(()=>o.onerror&&o.onerror({status:0}),5);return {abort(){}};} /* 1.29: the outside scoreboards (the live clock) answer nothing here */ let b={}; try{ b=((b)=>{if(b&&Array.isArray(b.system))b.system=b.system.map(x=>x.text).join('');const m=b&&b.messages&&b.messages[0];if(m&&Array.isArray(m.content))m.content=m.content.map(x=>x.text).join('');return b;})(JSON.parse(o.data||'{}')); }catch{}
      const kind=String(b.system||'').startsWith('You are a sharp')?(/# YOUR READING \\(to check\\)/.test(String(b.messages&&b.messages[0]&&b.messages[0].content||''))?'check':'read'):'picks';
      window.__gm.push({ method:o.method, url:String(o.url), kind, stream:b.stream===true, effort:b.output_config&&b.output_config.effort, max:b.max_tokens, timeout:o.timeout, t:Date.now() });
      let over=false; const parts=sse(JSON.stringify(kind==='read'?__OFF__:__READ__)), timers=[];
      const step=(i,ms)=>timers.push(setTimeout(()=>{ if(over) return; if(i<parts.length-1){ window.__progress++; if(o.onprogress) o.onprogress({ responseText: parts.slice(0,i+1).join(''), loaded: parts.slice(0,i+1).join('').length }); } else { over=true; o.onload({ status:200, responseText: parts.join('') }); } },ms));
      if(!(kind==='check'&&window.__holdCheck)) { const gap=kind==='read'?700:150; parts.forEach((_,i)=>step(i,(i+1)*gap)); }
      return { abort(){ if(over) return; over=true; timers.forEach(clearTimeout); window.__aborts++; if(o.onabort) o.onabort(); } }; };`.replace('__OFF__', JSON.stringify(OFF)).replace('__READ__', JSON.stringify(READ)));
  await p.evaluateOnNewDocument(script);
  const look = () => p.evaluate(() => { const r = document.getElementById('real-predictor')?.shadowRoot; return r ? [...r.children].filter(c => c.tagName !== 'STYLE').map(c => c.textContent).join(' ').replace(/\s+/g, ' ') : ''; });
  const q = sel => p.evaluate(s => { const r = document.getElementById('real-predictor')?.shadowRoot; const el = r && r.querySelector(s); return el ? el.outerHTML : null; }, sel);
  const txt = sel => p.evaluate(s => { const r = document.getElementById('real-predictor')?.shadowRoot; const el = r && r.querySelector(s); return el ? el.textContent.replace(/\s+/g, ' ') : ''; }, sel);
  const click = async sel => { const h = (await p.evaluateHandle(s => document.getElementById('real-predictor')?.shadowRoot?.querySelector(s) || null, sel)).asElement(); if (!h) return false; await h.click(); return true; };
  const saved = () => p.evaluate(() => Object.keys(window.__store).filter(k => /^pred:nba:77/.test(k)));
  const gm = () => p.evaluate(() => window.__gm);
  const until = async (f, ms = 90000) => { const t0 = Date.now(); while (Date.now() - t0 < ms) { if (await f()) return true; await sleep(100); } return false; };
  const BAD = /undefined|NaN|\[object Object\]|null%/;

  await p.goto('https://www.realapp.com/IndCleGame1');
  // 1) the panel reads the game on its own, deep: the stages while Real's data is read
  await until(() => q('.wait .stages'), 30000);
  const w1 = await txt('.wait');
  check('a game 3 h away is read deep: the wait screen says so and lists the stages, Real\'s data being read with its reads counted, and (1.35) when it should be ready in place of "Usually 6–15 minutes"', /Deep pre-game reading — the game starts in (2 h 5\d min|3 h)( \d+ min)?, so the panel takes its time\./.test(w1) && /● Real's data · \d+:\d\d/.test(w1)
    && /○ Claude reads the game \(no odds\)/.test(w1) && /○ Checking the reading's numbers against each other/.test(w1) && /○ Picks against the lines/.test(w1) && /about \d+:\d\d left · ready ~\d{1,2}:\d\d/.test(w1) && !/Usually 6–15 minutes/.test(w1), w1.slice(0, 300));
  check('…Cancel and ⚙ are on the wait screen, on top of the panel (1.34)', !!(await q('.wait')) && !!(await q('.foot.ftop [data-act="cancelRead"]')) && !!(await q('.foot.ftop [data-act="settings"]')));
  // 2) Claude reading: Real's data done (time and reads), Claude's clock moving, the streamed KB beside it
  await until(async () => (await gm()).length >= 1);
  const firstClaude = (await gm())[0].t;
  await until(async () => /● Claude reads the game/.test(await txt('.wait')), 10000);
  const w2 = await txt('.wait');
  const nReads = +((/✓ Real's data · \d+:\d\d · (\d+) reads/.exec(w2) || [])[1] || 0);
  check('Claude reading: "✓ Real\'s data" with its time and reads, "● Claude reads the game" with a clock', nReads > 10 && /● Claude reads the game \(no odds\) · \d+:\d\d/.test(w2), w2.slice(0, 300));
  const e1 = await txt('.wait [data-elapsed]');
  await p.evaluate(() => { const r = document.getElementById('real-predictor').shadowRoot; const s = r.querySelector('.wait [data-elapsed]'); if (s) s.__mark = 'clock'; });
  await sleep(2600); // (the stage clock ticks once a second)
  const e2 = await p.evaluate(() => { const r = document.getElementById('real-predictor').shadowRoot; const s = r.querySelector('.wait [data-elapsed]'); return s ? { t: s.textContent, same: s.__mark === 'clock' } : null; });
  check('…the clock moves on its own between renders (the same element, its text patched)', e2 && e2.t !== e1 && /^\d+:\d\d$/.test(e2.t), { e1, e2 });
  await until(async () => /KB received/.test(await txt('.wait')), 4000);
  check('…the streamed answer\'s size shown as it comes ("N KB received")', /● Claude reads the game \(no odds\) · \d+:\d\d · \d+ KB received/.test(await txt('.wait')) && (await p.evaluate(() => window.__progress)) > 0, (await txt('.wait')).slice(0, 260));
  const dayRead = reads.filter(x => /^\/games\/nba\/day\//.test(x.path));
  check('Real read deeper before Claude: the league\'s recent days read (seedPool) before the first Claude call', dayRead.length >= 5 && dayRead.every(x => x.t < firstClaude), dayRead.length);
  const gath = reads.filter(x => x.t < firstClaude).map(x => x.t).sort((a, c) => a - c), gaps = gath.slice(1).map((t, i) => t - gath[i]).sort((a, c) => a - c);
  check('…its reads spaced: 210 ms apart (350 before 1.66 (c) — the user\'s 40%; the odd live-check read at the usual 120 ms)', gaps.length > 10 && gaps[Math.floor(gaps.length / 2)] >= 195 && gaps[0] >= 105, { n: gath.length, min: gaps[0], median: gaps[Math.floor(gaps.length / 2)] });
  // 3) the reading's quarters don't add up: the check step, held; Cancel during it
  await until(async () => /● Checking the reading's numbers against each other/.test(await txt('.wait')), 20000);
  const w3 = await txt('.wait');
  check('the reading\'s numbers don\'t agree: "✓ Claude reads the game", then "● Checking the reading\'s numbers against each other" with its clock', /✓ Claude reads the game \(no odds\) · \d+:\d\d/.test(w3) && /● Checking the reading's numbers against each other · \d+:\d\d/.test(w3) && (await gm()).map(x => x.kind).join() === 'read,check', w3.slice(0, 300));
  check('…nothing in the panel\'s words is "undefined", "NaN", "[object Object]" or "null%"', !BAD.test(await look()));
  await click('.foot.ftop [data-act="cancelRead"]'); await sleep(600);
  const tA = await look();
  check('Cancel during the check: its call aborted, nothing saved, the panel says so, the stages gone', (await p.evaluate(() => window.__aborts)) === 1 && (await saved()).length === 0 && tA.includes(CANCELLED) && !(await q('.wait')) && !(await q('.stages')), { aborts: await p.evaluate(() => window.__aborts), saved: await saved(), t: tA.slice(0, 120) });
  const callsA = (await gm()).length;
  await sleep(5000);
  check('…not started again by itself', (await gm()).length === callsA && !(await q('.wait')));
  // 4) Predict: the whole deep reading — read, checked, picked — saved as deep and checked
  await p.evaluate(() => { window.__holdCheck = false; });
  await click('[data-act="refresh"]');
  check('Predict: a deep reading again (its stages listed)', await until(() => q('.wait .stages'), 20000));
  await until(async () => (await saved()).length > 0 && !(await q('.wait')), 120000);
  const rec = await p.evaluate(k => window.__store[k], (await saved())[0]);
  check('…saved as a deep reading, its numbers checked (parts found, the check step ran) — check, picks: the first step cancelled after it was read is kept (1.63.2), not paid for again', rec && rec.deep === true && rec.checks && rec.checks.step === 'ran' && (rec.checks.found || []).join() === 'parts' && (await gm()).slice(callsA).map(x => x.kind).join() === 'check,picks', rec && { deep: rec.deep, checks: rec.checks, kinds: (await gm()).slice(callsA).map(x => x.kind) });
  const shown = await look();
  // (1.69.0 (r), R4: Top picks and the tiles write the spread with the card's minus, "CLE −4.5")
  check('…shown, its made line "Deep pre-game reading · checked"', /Deep pre-game reading · checked · /.test(shown) && /CLE [-−]4\.5/.test(shown) && !BAD.test(shown), (/Deep pre-game reading[^·]*·[^·]*·[^·]*/.exec(shown) || [''])[0]);
  const calls = await gm();
  check('every Claude call streamed with its effort and room: the reading and the check at xhigh / high with 64000, the picks at high with 48000, 30 minutes each', calls.every(c => c.stream && c.timeout === 30 * 60000)
    && calls.filter(c => c.kind === 'read').every(c => c.effort === 'xhigh' && c.max === 64000) && calls.filter(c => c.kind === 'check').every(c => c.effort === 'high' && c.max === 64000) && calls.filter(c => c.kind === 'picks').every(c => c.effort === 'high' && c.max === 48000),
    calls.map(c => `${c.kind} ${c.effort} ${c.max} ${c.stream}`));
  console.log(`Claude calls: ${calls.length} · Real reads: ${reads.length} · Real methods: ${[...methods].join(',')} · non-GET: ${[...methods].filter(m => m !== 'GET').length}`);
  check('only GETs went to Real', [...methods].every(m => m === 'GET'), [...methods]);
  check('only POSTs to Anthropic went anywhere else', calls.length > 0 && calls.every(x => x.method === 'POST' && x.url.startsWith('https://api.anthropic.com/')), [...new Set(calls.map(x => `${x.method} ${x.url}`))]);
  console.log('errors ' + JSON.stringify(errs));
  console.log(`${checks} checks, ${wrong} wrong`);
  await b.close();
  if (wrong || errs.length) process.exitCode = 1;
})();
