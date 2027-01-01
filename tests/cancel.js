// 1.28, in a browser: a reading can be cancelled while it is made, and ⚙ can be used meanwhile. IND @ CLE, live in the 2nd quarter, a stand-in
// Claude that holds its answer until it is told to give one (or the call is aborted). First reading: the wait screen has Cancel, what was
// spent today and ⚙; ⚙ opened mid-read shows the reading's working line (with Cancel) and keeps a half-typed number across the step renders
// and the live checks (the form is drawn once, then only patched); Cancel stops the reading — the Claude call is aborted, nothing is saved,
// the panel says so, and the live checks don't start it again. Then Predict makes one; Refresh starts another over it — the working line
// has Cancel, a click stops it and the reading on screen stays, untouched in storage. Real is asked with GET only; Anthropic with POST only.
const puppeteer = require('puppeteer');
const fs = require('fs');
const script = fs.readFileSync(require('path').join(__dirname, '..', 'real-predictor.user.js'), 'utf8').replace('saver: true }', 'saver: false, onStats: false }').replace('const GAME_VIEW = false;', 'const GAME_VIEW = true;')
  .replace('}, 36000);', '}, 4000);').replace('Date.now() - lastLiveCheck < 69000', 'Date.now() - lastLiveCheck < 3000').replace('Date.now() - lastAutoRun < 180000', 'Date.now() - lastAutoRun < 3000').replace("attachShadow({ mode: 'closed' })", "attachShadow({ mode: 'open' })");
const read = { summary: 'CLE up 11 in the 2nd quarter.', winner: { team: 'CLE', win_probability: 76, projected_score: 'IND 104 - CLE 118' }, projected_points: { away: 104, home: 118 },
  team_picks: [{ market: 'Spread', pick: 'CLE -7.5', confidence: 66, team: 'CLE', counts: 'score', reason: 'r', against: 'a', risk: 'GAME SCRIPT: r', risk_clear: 70 }],
  player_props: [], player_projections: [], key_factors: ['k'], risks: ['r'], poll_picks: [], period_points: [], team_stats: [], market_reads: [] };
const T = { 1: { id: 1, key: 'IND', name: 'Pacers' }, 2: { id: 2, key: 'CLE', name: 'Cavaliers' } };
const game = { id: 77, sport: 'nba', season: 2026, status: 'inprogress', awayTeamId: 1, homeTeamId: 2, awayTeam: T[1], homeTeam: T[2], dateTime: new Date(Date.now() - 50 * 60000).toISOString(), period: 2, periodName: '2nd', timeRemainingMinutes: 10, timeRemainingSeconds: 32, awayTeamScore: 22, homeTeamScore: 33, isClosed: false, gameEndDateTime: null };
const sv = o => Object.entries(o).map(([label, value]) => ({ label, value }));
const box = { playerBoxScores: [{ teamId: 1, playerId: 11, player: { firstName: 'Pascal', lastName: 'Siakam' }, statValues: sv({ min: 15, pts: 11 }) }, { teamId: 2, playerId: 21, player: { firstName: 'Jarrett', lastName: 'Allen' }, statValues: sv({ min: 14, pts: 8 }) }],
  gameBoxScore: { periods: [{ label: '1st', awayTeamScore: 20, homeTeamScore: 31 }], teamBoxScores: [] } };
const page = `<!doctype html><html><head><title>Pacers vs Cavaliers | Real Sports App</title></head><body style="background:#000;color:#ddd"><h1>Game</h1><script>
const appFetch=window.fetch; setTimeout(()=>appFetch('https://web.realapp.com/games/77/sport/nba/feed',{headers:{'real-request-token':'t'+Date.now()}}),300); setInterval(()=>appFetch('https://web.realapp.com/livefeed/all/feed',{headers:{'real-request-token':'t'+Date.now()}}),2000);</script></body></html>`;
const CANCELLED = 'Reading cancelled — nothing was saved. Press Predict when you want one.';
let checks = 0, wrong = 0;
const check = (what, ok, got) => { checks++; if (!ok) wrong++; console.log(`${ok ? 'ok   ' : 'WRONG'} ${what}${got !== undefined ? ` → ${typeof got === 'string' ? got : JSON.stringify(got)}` : ''}`); };
const sleep = ms => new Promise(r => setTimeout(r, ms));

(async () => {
  const b = await puppeteer.launch({ args: ['--no-sandbox'] });
  const p = await b.newPage(); await p.setViewport({ width: 1400, height: 1300 });
  const errs = [], methods = new Set(); let slowPlayers = true;
  p.on('pageerror', e => errs.push(String(e)));
  await p.setRequestInterception(true);
  p.on('request', async r => { const u = r.url();
    if (u.startsWith('https://www.realapp.com/')) return r.respond({ contentType: 'text/html', body: page });
    if (u.startsWith('https://web.realapp.com/')) { const cors = { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*' };
      if (r.method() === 'OPTIONS') return r.respond({ status: 204, headers: cors, body: '' }); methods.add(r.method());
      const path = u.split('?')[0]; let body = {};
      if (/\/games\/77\/sport\/nba\/light$/.test(path)) body = { game };
      else if (/\/games\/77\/sport\/nba\/stats$/.test(path)) body = box;
      else if (/\/games\/77\/sport\/nba\/players$/.test(path)) { // the gathering takes a while the first time: the step renders and live checks come while ⚙ is open
        body = { players: [{ id: 11, teamId: 1, firstName: 'Pascal', lastName: 'Siakam', position: 'F', team: T[1] }, { id: 21, teamId: 2, firstName: 'Jarrett', lastName: 'Allen', position: 'C', team: T[2] }] };
        if (slowPlayers) { slowPlayers = false; await sleep(6000); } }
      try { return await r.respond({ contentType: 'application/json', headers: cors, body: JSON.stringify(body) }); } catch { return; } } // (a read the panel aborted meanwhile)
    return r.continue(); });
  // GM_xmlhttpRequest: a stand-in Claude that holds its answer (window.__mode 'hold') until the call is aborted, or answers in 0.8 s ('answer');
  // Tampermonkey's handle: abort() calls onabort and the answer never comes. Every request is recorded (method, address).
  await p.evaluateOnNewDocument(`window.__store={"settings":{"apiKey":"sk-ant-test","model":"claude-sonnet-5-5","auto":true,"dailyBudget":30,"open":true,"pinned":true,"minConf":60}};
    window.GM_getValue=k=>window.__store[k]===undefined?undefined:JSON.parse(JSON.stringify(window.__store[k])); window.GM_setValue=(k,v)=>{window.__store[k]=JSON.parse(JSON.stringify(v))}; window.GM_deleteValue=k=>{delete window.__store[k]};
    window.unsafeWindow=window; window.GM_listValues=()=>Object.keys(window.__store); window.GM_setClipboard=()=>{}; window.GM_info={script:{version:'1.28.0'}};
    window.__calls=0; window.__aborts=0; window.__gm=[]; window.__mode='hold';
    window.GM_xmlhttpRequest=o=>{ if(['api-web.nhle.com','site.api.espn.com','cdn.nba.com'].some(h=>String(o.url).startsWith('https://'+h+'/'))){setTimeout(()=>o.onerror&&o.onerror({status:0}),5);return {abort(){}};} /* 1.29: the outside scoreboards (the live clock) answer nothing here */ window.__gm.push({ method:o.method, url:String(o.url) }); window.__calls++; let over=false;
      if(window.__mode==='answer') setTimeout(()=>{ if(over) return; over=true; o.onload({status:200,responseText:JSON.stringify({stop_reason:'end_turn',usage:{input_tokens:20000,output_tokens:5000},content:[{type:'text',text:JSON.stringify(READ)}]})}); },800);
      return { abort(){ if(over) return; over=true; window.__aborts++; if(o.onabort) o.onabort(); } }; };`.replace('READ', JSON.stringify(read)));
  await p.evaluateOnNewDocument(script);
  const look = () => p.evaluate(() => { const r = document.getElementById('real-predictor')?.shadowRoot; return r ? [...r.children].filter(c => c.tagName !== 'STYLE').map(c => c.textContent).join(' ').replace(/\s+/g, ' ') : ''; });
  const q = sel => p.evaluate(s => { const r = document.getElementById('real-predictor')?.shadowRoot; const el = r && r.querySelector(s); return el ? el.outerHTML : null; }, sel);
  const click = sel => p.evaluate(s => { const el = document.getElementById('real-predictor')?.shadowRoot?.querySelector(s); if (!el) return false; el.click(); return true; }, sel); // (1.67.0: clicked in the page — the panel redraws under a puppeteer handle: "Node is detached from document" on GitHub's runner)
  const saved = () => p.evaluate(() => Object.keys(window.__store).filter(k => /^pred:nba:77/.test(k)));
  const spent = () => p.evaluate(() => Object.values(window.__store.spend || {}).reduce((a, x) => a + x, 0));
  const until = async (f, ms = 60000) => { const t0 = Date.now(); while (Date.now() - t0 < ms) { if (await f()) return true; await sleep(150); } return false; };

  await p.goto('https://www.realapp.com/IndCleGame1');
  // 1) The first reading: the wait screen has Cancel, what was spent today and ⚙
  await until(() => q('.wait'));
  const foot = await p.evaluate(() => { const r = document.getElementById('real-predictor').shadowRoot, w = r.querySelector('.wait'), f = w && w === w.parentElement.firstElementChild && w.nextElementSibling; return f && f.classList.contains('foot') && f.classList.contains('ftop') ? f.outerHTML : ''; }); // (1.34: the buttons on top of the panel; 1.82.0, the look: what is being done is a card first on the page, the buttons right under it)
  check('the first reading: the wait screen has Cancel, what was spent today, and ⚙ — on top of the panel (1.34)', /data-act="cancelRead"[^>]*>Cancel</.test(foot) && /Spent today \$0\.00 of \$30\.00/.test(foot) && /data-act="settings"/.test(foot), foot.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' '));
  // 2) ⚙ opened mid-read: the working line with Cancel; a half-typed number stays through the step renders and the live checks
  await click('.foot.ftop [data-act="settings"]'); await sleep(300);
  const busy = await q('[data-view="settings"] [data-busy]');
  check('⚙ opened mid-read: its working line says the reading carries on (a new key or model for the steps not started yet), with Cancel', /the reading carries on while you're here(?: —|,) a new key or model is used for its Claude steps that haven't started yet/ /* (1.84.1, the look: a comma where a long dash stood in ⚙) */.test(busy || '') && /data-act="cancelRead"/.test(busy || ''), (busy || '').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').slice(0, 200));
  await p.evaluate(() => { const r = document.getElementById('real-predictor').shadowRoot; r.querySelector('[data-view="settings"]').__mark = 'form'; r.querySelector('[data-set="minConf"]').__mark = 'field'; });
  const field = (await p.evaluateHandle(() => document.getElementById('real-predictor').shadowRoot.querySelector('[data-set="minConf"]'))).asElement();
  await field.click(); await field.evaluate(f => f.select()); await p.keyboard.type('7'); // half-typed: no Enter, the field never left
  const steps = new Set();
  const seen = await until(async () => { const t = await p.evaluate(() => document.getElementById('real-predictor').shadowRoot.querySelector('[data-busy] .working span')?.textContent || ''); if (t) steps.add(t.split('…')[0]); return (await p.evaluate(() => window.__calls)) >= 1; }, 90000);
  await sleep(4500); // (a live check more, while Claude holds its answer)
  const kept = await p.evaluate(() => { const r = document.getElementById('real-predictor').shadowRoot, f = r.querySelector('[data-set="minConf"]'); return { value: f && f.value, same: !!f && f.__mark === 'field' && r.querySelector('[data-view="settings"]').__mark === 'form', focused: r.activeElement === f }; });
  check('…Claude was asked while ⚙ stayed open, and the working line followed the steps', seen && steps.size >= 2, [...steps]);
  check('…the half-typed value is still in its field — the same field, still focused: ⚙ was patched, never drawn again', kept.value === '7' && kept.same && kept.focused, kept);
  const busy2 = await q('[data-view="settings"] [data-busy]');
  check('…its working line now says what the reading is doing, still with Cancel', /data-act="cancelRead"/.test(busy2 || '') && !/Reading the game…/.test(busy2 || ''), (busy2 || '').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').slice(0, 90));
  await click('[data-act="closeSettings"]'); await sleep(300);
  check('…leaving the field saves it as usual (Done)', (await p.evaluate(() => window.__store.settings.minConf)) === 7, await p.evaluate(() => window.__store.settings.minConf));
  // 3) Cancel on the wait screen
  check('back on the wait screen, Cancel is there', !!(await q('.foot.ftop [data-act="cancelRead"]')));
  const callsA = await p.evaluate(() => window.__calls);
  await click('.foot.ftop [data-act="cancelRead"]'); await sleep(500);
  const tA = await look();
  check('Cancel stops the reading: the Claude call in flight is aborted', (await p.evaluate(() => window.__aborts)) === 1, await p.evaluate(() => window.__aborts));
  check('…nothing is saved, and the panel says so (never "cancelled" as an error)', (await saved()).length === 0 && tA.includes(CANCELLED) && !(await q('.wait')) && !(await q('.err')), (await saved()).concat(tA.slice(0, 160)));
  const spA = await spent();
  check('…what the aborted call had cost to send is counted (an estimate of its input, cents at most) — and shown at once', spA > 0 && spA < 0.1 /* (1.84.50: 2.4 characters a token, as Claude counts them; before, 4: 6 cents where 4 were said) */ && tA.includes(`Spent today $${spA.toFixed(2)} of`), [spA, (tA.match(/Spent today \$[\d.]+/) || [''])[0]]);
  await sleep(10000); // two live checks or more: a cancelled automatic reading is not started again
  const tA2 = await look();
  check('the live checks don\'t start the cancelled reading again', (await p.evaluate(() => window.__calls)) === callsA && !(await q('.wait')) && (await saved()).length === 0 && /cancel/i.test(tA2), { calls: await p.evaluate(() => window.__calls), text: tA2.slice(0, 160) });
  // 4) Predict makes one (Claude answers); then Refresh starts another over it, and Cancel in its working line keeps the reading on screen
  await p.evaluate(() => { window.__mode = 'answer'; });
  await click('[data-act="refresh"]');
  await until(async () => (await saved()).length > 0 && !(await q('.wait')) && !(await q('.working')), 90000);
  const keyB = (await saved())[0], recB = await p.evaluate(k => JSON.stringify(window.__store[k]), keyB), spB = await spent(), cost = JSON.parse(recB).cost;
  check('Predict clears the decline and makes a reading (Claude answering), its cost counted once', !!keyB && cost > 0 && Math.abs(spB - spA - cost) < 1e-9, { keyB, cost, added: spB - spA });
  await p.evaluate(() => { window.__mode = 'hold'; });
  const callsB = await p.evaluate(() => window.__calls);
  await click('[data-act="refresh"]');
  await until(() => q('.working [data-act="cancelRead"]'));
  const work = await q('.working');
  // (1.69.0: one minus on one screen — the panel writes "CLE −4.5" as the card does, k1 and the review's R4)
  check('Refresh over a reading: the working line on top has Cancel, and the reading stays up beneath it', /data-act="cancelRead"[^>]*>Cancel</.test(work || '') && /CLE [-−]7\.5/.test(await look()), (work || '').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').slice(0, 120));
  await until(async () => (await p.evaluate(() => window.__calls)) > callsB, 90000); await sleep(300);
  await click('.working [data-act="cancelRead"]'); await sleep(500);
  const tB = await look(), recB2 = await p.evaluate(k => JSON.stringify(window.__store[k]), keyB);
  check('Cancel stops it: the call aborted, the reading on screen stays (no working line), and storage is untouched', (await p.evaluate(() => window.__aborts)) === 2 && !(await q('.working')) && /CLE [-−]7\.5/.test(tB) /* (1.69.0: one minus on one screen) */ && recB2 === recB && (await saved()).length === 1, { aborts: await p.evaluate(() => window.__aborts), same: recB2 === recB, saved: await saved() });
  const spC = await spent();
  check('…only the aborted call\'s estimate is added — no reading cost counted for it', spC > spB && spC - spB < 0.1 /* (1.84.50, as above) */, spC - spB);
  const callsC = await p.evaluate(() => window.__calls);
  await sleep(9000);
  check('…and the live checks don\'t start it again', (await p.evaluate(() => window.__calls)) === callsC && !(await q('.working')), await p.evaluate(() => window.__calls));
  const gm = await p.evaluate(() => window.__gm);
  console.log(`Claude calls: ${gm.length} · Real methods: ${[...methods].join(',')} · non-GET: ${[...methods].filter(m => m !== 'GET').length}`);
  check('only GETs went to Real', [...methods].every(m => m === 'GET'), [...methods]);
  check('only POSTs to Anthropic went anywhere else', gm.length > 0 && gm.every(x => x.method === 'POST' && x.url.startsWith('https://api.anthropic.com/')), [...new Set(gm.map(x => `${x.method} ${x.url}`))]);
  console.log('errors ' + JSON.stringify(errs));
  console.log(`${checks} checks, ${wrong} wrong`);
  await b.close();
  if (wrong || errs.length) process.exitCode = 1;
})();
