// 1.67.0 (b), in a browser: the games list, much better. IND @ CLE is on screen (automatic readings off). 🎯 opens the picker — the head
// says "Pick games to read" (G3) — with a start window: "Next 3 h" leaves out IND @ CLE (six hours off), "＋ Add all 6" picks the rest;
// "Read them": six games read by a stand-in Claude, the head naming the list ("🎯 <name> · D/6 read"). Once read: a row's ⋯ (Leave out of
// the combos — the row says so —, Open on Real: Real's own router takes the page to the game, the word Lists brings that list back),
// best picks by start and at the list's own 75%, a size's chip ("2 legs"), One leg a game, Copy the list (no odds), Duplicate (the picker
// with its games, Cancel back to the list), Delete and "↶ Undo delete". Real is asked with GET only; Anthropic with POST only.
//   node tests/v167b.js
const puppeteer = require('puppeteer');
const fs = require('fs');
const FILE = process.env.RP_FILE || require('path').join(__dirname, '..', 'real-predictor.user.js');
const script = fs.readFileSync(FILE, 'utf8').replace('saver: true }', 'saver: false, onStats: false }').replace('const GAME_VIEW = false;', 'const GAME_VIEW = true;')
  .replace('}, 36000);', '}, 4000);').replace('Date.now() - lastLiveCheck < 69000', 'Date.now() - lastLiveCheck < 3000').replace('Date.now() - lastAutoRun < 180000', 'Date.now() - lastAutoRun < 3000').replace("attachShadow({ mode: 'closed' })", "attachShadow({ mode: 'open' })");
const CLAUDE_MS = +process.env.CLAUDE_MS || 400;
const T = { 1: { id: 1, key: 'IND', name: 'Pacers' }, 2: { id: 2, key: 'CLE', name: 'Cavaliers' } };
const SIDES = [['BOS', 'Celtics'], ['DAL', 'Mavericks'], ['LAL', 'Lakers'], ['NOP', 'Pelicans'], ['MIA', 'Heat'], ['ORL', 'Magic'], ['DEN', 'Nuggets'], ['PHX', 'Suns'], ['GSW', 'Warriors'], ['SAC', 'Kings'], ['NYK', 'Knicks'], ['CHI', 'Bulls']];
SIDES.forEach(([key, name], i) => { T[10 + i] = { id: 10 + i, key, name }; });
const START = Math.round((Date.now() + 2 * 3600e3) / 60000) * 60000, DAY = new Date(START).toLocaleDateString('en-CA', { timeZone: 'America/New_York' });
const mk = (id, a, h, start) => ({ id, sport: 'nba', season: 2027, status: 'scheduled', day: DAY, dateTime: new Date(start).toISOString(), awayTeamId: a, homeTeamId: h, awayTeam: T[a], homeTeam: T[h], period: 0, awayTeamScore: 0, homeTeamScore: 0, isClosed: false });
const G = { 77: mk(77, 1, 2, START + 4 * 3600e3) };
const IDS = [81, 82, 83, 84, 85, 86]; IDS.forEach((id, i) => { G[id] = mk(id, 10 + 2 * i, 11 + 2 * i, START + i * 10 * 60000); });
const LABEL = Object.fromEntries(IDS.map(id => [id, `${G[id].awayTeam.key} @ ${G[id].homeTeam.key}`]));
const rk = f => ({ reason: 'r', against: 'a', risk: 'GAME SCRIPT: r', risk_clear: 70, ...f });
const ANSWERS = {}, NAMES = {};
IDS.forEach((id, i) => { const g = G[id], a = g.awayTeam.key, h = g.homeTeam.key, l = LABEL[id];
  NAMES[l] = [g.awayTeam.name, g.homeTeam.name];
  ANSWERS[l] = { key_factors: ['k'], risks: ['r'], poll_picks: [], period_points: [], team_stats: [], market_reads: [], summary: `${l} read.`, winner: { team: h, win_probability: 64 + i, projected_score: `${a} 104 - ${h} 112` }, projected_points: { away: 104, home: 112 },
    team_picks: [rk({ market: 'Spread', pick: `${h} -3.5`, confidence: 70 + 2 * i, team: h, counts: 'score' }), rk({ market: 'Moneyline', pick: h, confidence: 74 + i, team: h, counts: 'score' }), rk({ market: `${h} Team Total`, pick: 'Over 108.5', confidence: 66 + i, team: h, counts: 'score' })], player_props: [], player_projections: [] }; });
// (Real's own router, as far as this test needs it: a popstate naming a path moves the page there and its app reads that game's feed)
const page = `<!doctype html><html><head><title>Pacers vs Cavaliers | Real Sports App</title></head><body style="background:#000;color:#ddd"><h1>Game</h1><script>
const appFetch=window.fetch; setTimeout(()=>appFetch('https://web.realapp.com/games/77/sport/nba/feed',{headers:{'real-request-token':'t'+Date.now()}}),300); setInterval(()=>appFetch('https://web.realapp.com/livefeed/all/feed',{headers:{'real-request-token':'t'+Date.now()}}),2000);
addEventListener('popstate',e=>{ const p=e.state&&e.state.path; if(!p) return; history.pushState({},'',p); window.__routed=(window.__routed||[]).concat(p); setTimeout(()=>appFetch('https://web.realapp.com/games/'+(window.__next||77)+'/sport/nba/feed',{headers:{'real-request-token':'t'+Date.now()}}),100); });</script></body></html>`;
let checks = 0, wrong = 0;
const check = (what, ok, got) => { checks++; if (!ok) wrong++; console.log(`${ok ? 'ok   ' : 'WRONG'} ${what}${got !== undefined ? ` → ${typeof got === 'string' ? got : JSON.stringify(got)}` : ''}`); };
const sleep = ms => new Promise(r => setTimeout(r, ms));

(async () => {
  const b = await puppeteer.launch({ args: ['--no-sandbox'] });
  const p = await b.newPage(); await p.setViewport({ width: 1400, height: 1300 }); await p.emulateTimezone('America/New_York');
  const errs = [], methods = new Set();
  p.on('pageerror', e => errs.push(String(e)));
  await p.setRequestInterception(true);
  p.on('request', async r => { const u = r.url();
    if (u.startsWith('https://www.realapp.com/')) return r.respond({ contentType: 'text/html', body: page });
    if (u.startsWith('https://web.realapp.com/')) { const cors = { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*' };
      if (r.method() === 'OPTIONS') return r.respond({ status: 204, headers: cors, body: '' }); methods.add(r.method());
      const path = u.replace('https://web.realapp.com', '').split('?')[0]; let body = {}, m;
      if ((m = /^\/games\/(\d+)\/sport\/nba\/light$/.exec(path)) && G[m[1]]) body = { game: G[m[1]] };
      else if ((m = /^\/teams\/(\d+)\/sport\/nba$/.exec(path)) && T[m[1]]) body = { team: { ...T[m[1]], sport: 'nba' } };
      else if (/^\/home\/nba\/day\/next$/.test(path)) body = { content: { games: Object.values(G) } };
      try { return await r.respond({ contentType: 'application/json', headers: cors, body: JSON.stringify(body) }); } catch { return; } }
    return r.continue(); });
  await p.evaluateOnNewDocument(`window.__store=JSON.parse(sessionStorage.getItem('__store')||'null')||{"settings":{"apiKey":"sk-ant-test","model":"claude-sonnet-5-5","auto":false,"together":false,"deep":false,"dailyBudget":30,"open":true,"pinned":true,"minConf":60,"learn":false}};
    const keep=()=>sessionStorage.setItem('__store',JSON.stringify(window.__store));
    window.GM_getValue=k=>window.__store[k]===undefined?undefined:JSON.parse(JSON.stringify(window.__store[k])); window.GM_setValue=(k,v)=>{window.__store[k]=JSON.parse(JSON.stringify(v)); keep();}; window.GM_deleteValue=k=>{delete window.__store[k]; keep();};
    window.unsafeWindow=window; window.GM_listValues=()=>Object.keys(window.__store); window.__clip=null; window.GM_setClipboard=t=>{ window.__clip=String(t); }; try { Object.defineProperty(navigator,'clipboard',{ configurable:true, value:{ writeText:t=>{ window.__clip=String(t); return Promise.resolve(); } } }); } catch {}
    window.GM_info={script:{version:'1.67.0'}};
    window.__answers=ANSWERS; window.__names=NAMES; window.__gm=[];
    window.GM_xmlhttpRequest=o=>{ if(['api-web.nhle.com','site.api.espn.com','cdn.nba.com'].some(h=>String(o.url).startsWith('https://'+h+'/'))){setTimeout(()=>o.onerror&&o.onerror({status:0}),5);return {abort(){}};}
      const d=String(o.data||''), game=Object.keys(window.__names).find(l=>d.includes(window.__names[l][0])&&d.includes(window.__names[l][1]))||Object.keys(window.__answers).find(l=>d.includes(l+' read.'))||null; window.__gm.push({ method:o.method, url:String(o.url), game, t:Date.now() });
      let over=false; setTimeout(()=>{ if(over) return; over=true; o.onload({status:200,responseText:JSON.stringify({stop_reason:'end_turn',usage:{input_tokens:20000,output_tokens:5000},content:[{type:'text',text:JSON.stringify(window.__answers[game]||{})}]})}); },CLAUDE_MS);
      return { abort(){ if(over) return; over=true; if(o.onabort) o.onabort(); } }; };`.replace('ANSWERS', JSON.stringify(ANSWERS)).replace('NAMES', JSON.stringify(NAMES)).replace('CLAUDE_MS', String(CLAUDE_MS)));
  await p.evaluateOnNewDocument(script);
  const look = () => p.evaluate(() => { const r = document.getElementById('real-predictor')?.shadowRoot; return r ? [...r.children].filter(c => c.tagName !== 'STYLE').map(c => c.textContent).join(' ').replace(/\s+/g, ' ') : ''; });
  const head = () => p.evaluate(() => { const r = document.getElementById('real-predictor')?.shadowRoot, h = r && r.querySelector('.head'); return h ? h.textContent.replace(/\s+/g, ' ').trim() : ''; });
  const q = sel => p.evaluate(s => { const r = document.getElementById('real-predictor')?.shadowRoot; const el = r && r.querySelector(s); return el ? el.outerHTML : null; }, sel);
  const qa = sel => p.evaluate(s => { const r = document.getElementById('real-predictor')?.shadowRoot; return r ? [...r.querySelectorAll(s)].map(e => e.outerHTML) : []; }, sel);
  const click = sel => p.evaluate(s => { const e = document.getElementById('real-predictor')?.shadowRoot?.querySelector(s); if (!e) return false; e.click(); return true; }, sel);
  const rec = id => p.evaluate(k => window.__store[k] || null, `pred:nba:${id}`);
  const store = k => p.evaluate(x => window.__store[x] === undefined ? null : window.__store[x], k);
  const until = async (f, ms = 60000) => { const t0 = Date.now(); while (Date.now() - t0 < ms) { if (await f()) return true; await sleep(150); } return false; };
  const txt = h => String(h || '').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ');

  await p.goto('https://www.realapp.com/IndCleGame1');
  check('the panel is up on IND @ CLE', await until(async () => !!(await q('[data-act="pickHead"]')), 30000));
  await click('[data-act="pickHead"]');
  check('🎯 opens the picker on Real\'s NBA day list — the head says "Pick games to read" (G3)', await until(async () => !!(await q(`[data-act="pickTog"][data-k="nba:${IDS[0]}"]`)), 20000) && /^‹?Pick games to read/.test(await head()) /* (1.82.0, the look: ‹ first in the head of a page) */, await head());
  check('…its start window: All day, Next 3 h, "With IND @ CLE" (the game on screen); "＋ Add all 7"', !!(await q('[data-act="pickWin"][data-k="soon"]')) && /With IND @ CLE/.test(txt(await q('[data-act="pickWin"][data-k="with"]'))) && /＋ Add all 7/.test(txt(await q('[data-act="pickAll"]'))), txt(await q('[data-act="pickAll"]')));
  await click('[data-act="pickWin"][data-k="soon"]'); await sleep(250);
  check('"Next 3 h": IND @ CLE (six hours off) left out — "＋ Add all 6"', !(await q('[data-act="pickTog"][data-k="nba:77"]')) && /＋ Add all 6/.test(txt(await q('[data-act="pickAll"]'))), txt(await q('[data-act="pickAll"]')));
  await click('[data-act="pickAll"]'); await sleep(250);
  check('…tapped: the six picked ("Picked · 6 · 6 to read")', /Picked · 6\s*· 6 to read/.test(await look()), (await look()).match(/Picked.{0,40}/)?.[0]);
  await click('[data-act="pickRead"]'); await sleep(600);
  const hd = await head();
  check('"Read them": the head names the list — "🎯 <its day> · NBA · D/6 read" (never "Prediction ready to run")', /(?:🎯 )?\S{3} \S{3} \d{1,2} · NBA · \d\/6 read/.test(hd) /* (1.70.7 F26: the list's head title carries no 🎯 of its own) */ && !/Prediction ready to run/.test(hd), hd);
  const all = await until(async () => { for (const id of IDS) if (!(await rec(id))) return false; return true; }, 120000);
  check('all six read and saved', all);
  await until(async () => /Best team picks/.test(await look()) && !/Reading \d at once/.test(await look()), 20000);
  await sleep(600);
  // the strip under the games, the spend line (1.84.10: a colon where a long dash was)
  const L0 = await look();
  check('under the games: "Next — BOS @ DAL at … (in 2 h …)" and "This list\'s readings: $… for 6 · m:ss a game"', /Next(?: —|:) BOS @ DAL at [^(]+\(in (1 h \d+ min|2 h[^)]*)\)/.test(L0) && /This list's readings: \$\d+\.\d\d for 6 · \d+:\d\d a game/.test(L0), (L0.match(/Next(?: —|:) .{0,80}/) || [''])[0] + ' | ' + (L0.match(/This list's readings.{0,60}/) || [''])[0]);
  // ⋯ on a row: Leave out of the combos
  check('each row has ⋯ (its own actions)', (await qa('[data-act="multiRow"]')).length === 6);
  await click(`[data-act="multiRow"][data-k="nba:${IDS[0]}"]`); await sleep(250);
  check('…⋯: Open on Real, Leave out of the combos, Remove from this list — "read in m:ss · its reading $…"', !!(await q(`[data-act="multiGo"][data-k="nba:${IDS[0]}"]`)) && !!(await q(`[data-act="multiCut"][data-k="nba:${IDS[0]}"]`)) && !!(await q(`[data-act="multiRm"][data-k="nba:${IDS[0]}"]`)) && /read in \d+:\d\d · its reading \$\d+\.\d\d/.test(await look()), (await look()).match(/read in .{0,50}/)?.[0]);
  await click(`[data-act="multiCut"][data-k="nba:${IDS[0]}"]`); await sleep(400);
  const legsOf = async () => (await qa('.best.sgp')).map(txt);
  const cards = await legsOf();
  check('…Leave out of the combos: BOS @ DAL in no combo, said on its row and over the combos', cards.length > 0 && cards.every(c => !/BOS @ DAL/.test(c)) && /Left out of the combos: BOS @ DAL/.test(await look()) && (await store('multi')).sets[0].cut.join() === `nba:${IDS[0]}`, cards.slice(0, 2));
  await click(`[data-act="multiRow"][data-k="nba:${IDS[0]}"]`); await sleep(200);
  await click(`[data-act="multiCut"][data-k="nba:${IDS[0]}"]`); await sleep(300);
  // best picks: by start, the list's own 75%
  await click('[data-act="multiSort"][data-k="start"]'); await sleep(300);
  const best = txt(await q('.best:not(.sgp)'));
  check('Best picks "By start": the soonest game\'s first', /Best team picks across the games · at your bar \(60%\+\), at most 3 a game · by start/.test(best) && best.indexOf('BOS @ DAL') < best.indexOf('GSW @ SAC'), best.slice(0, 240));
  await click('[data-act="multiMin"][data-k="75"]'); await sleep(400);
  const best75 = txt(await q('.best:not(.sgp)')), pcts = [...best75.matchAll(/(\d+) ?%/g) /* (1.82.0, the look: a chance's sign in its own tag) */].map(m => +m[1]).filter(x => x !== 75);
  check('"75%+": the list\'s own bar — its best picks all 75%+, kept on the list', /at this list's bar \(75%\+\)/.test(best75) && pcts.length > 0 && pcts.every(x => x >= 75) && (await store('multi')).sets[0].min === 75, pcts);
  await click('[data-act="multiMin"][data-k="0"]'); await sleep(300);
  // combos: a size's chip, one leg a game
  await click('[data-act="multiLegs"][data-k="2"]'); await sleep(400);
  const two = (await qa('.best.sgp .h')).map(txt);
  check('"2 legs": only 2-leg combos, the likeliest three', two.length >= 2 && two.length <= 3 && two.every(h => /^2 legs/.test(h.trim())), two);
  await click('[data-act="multiLegs"][data-k="0"]'); await sleep(300);
  check('the longest combo at your bar named over the combos ("Longest at your bar — N legs · N%")', /Longest at your bar(?: —|:) \d legs · \d+%/.test(await look()), (await look()).match(/Longest at your bar.{0,40}/)?.[0]);
  await click('[data-act="multiOne"]'); await sleep(400);
  const one = await legsOf();
  check('"One leg a game": every combo one leg a game (kept on the list)', (await store('multi')).sets[0].one === 1 && one.length > 0 && one.every(c => { const ls = [...c.matchAll(/(\w{2,3} @ \w{2,3}) ·/g)].map(m => m[1]); return new Set(ls).size === ls.length; }), one.slice(0, 1));
  await click('[data-act="multiOne"]'); await sleep(300);
  // Copy the list
  await click('[data-act="multiCopyAll"]'); await sleep(300);
  const clip = await p.evaluate(() => window.__clip);
  check('"Copy the list": every game\'s read, the best picks, the combos — no odds', /^\S{3} \S{3} \d{1,2} · NBA — 6 games, your bar 60%/.test(clip || '') && /\nGames:\n- BOS @ DAL · NBA · /.test(clip || '') && /\nBest picks:\n1\. /.test(clip || '') && /legs across \d games — together \d+%/.test(clip || '') && /Copied ✓/.test(txt(await q('[data-act="multiCopyAll"]'))), (clip || '').slice(0, 300));
  // Open on Real — and back
  await p.evaluate(() => { window.__next = 81; });
  await click(`[data-act="multiGo"][data-k="nba:${IDS[0]}"]`);
  const moved = await until(async () => { const r = await p.evaluate(() => window.__routed || []); return r.length > 0; }, 5000);
  const routed = await p.evaluate(() => ({ r: window.__routed || [], path: location.pathname }));
  const back = await until(async () => /DAL 64%/.test(await head()), 8000); // (the panel follows the page to BOS @ DAL)
  check('a game\'s label opens it on Real — Real\'s router to its own address, no reload — and the panel shows that game', moved && /^\/[A-Za-z0-9]{8,16}$/.test(routed.path) && back && !/Your games ·/.test(await look()), { routed, head: await head() });
  await click('[data-act="pickHead"]'); await sleep(400);
  check('…Lists: the list it was opened from again (1.83.8; a chip in the head, "‹ 🎯", until then)', /Your games · 6 games · NBA/.test(await look()), (await look()).slice(0, 120));
  // Duplicate, Cancel
  await click('[data-act="multiDup"]'); await sleep(400);
  check('Duplicate: the picker with its six games ("Picked · 6 · 0 to read")', /Picked · 6\s*· 0 to read/.test(await look()) && /^‹?Pick games to read/.test(await head()) /* (1.82.0, the look: ‹ first in the head of a page) */, (await look()).match(/Picked.{0,40}/)?.[0]);
  await click('[data-act="pickClose"]'); await sleep(300);
  check('…Cancel: back to the list', /Your games · 6 games · NBA/.test(await look()));
  // Delete, Undo
  await click('[data-act="multiDel"]'); await sleep(400);
  check('Delete list: gone — "↶ Undo delete" in the head', ((await store('multi')) || { sets: [] }).sets.length === 0 && /↶ Undo delete/.test(await head()), await head());
  await click('[data-act="multiUndo"]'); await sleep(400);
  check('…Undo: the list back as it was, open', ((await store('multi')) || { sets: [] }).sets.length === 1 && /Your games · 6 games · NBA/.test(await look()));
  check('only GETs went to Real', [...methods].every(m => m === 'GET'), [...methods]);
  const gm = await p.evaluate(() => window.__gm);
  check('only POSTs to Anthropic went anywhere else', gm.length > 0 && gm.every(x => x.method === 'POST' && x.url.startsWith('https://api.anthropic.com/')), [...new Set(gm.map(x => `${x.method} ${x.url}`))]);
  check('nothing odd on the panel (NaN, undefined)', !/NaN|undefined|\[object/.test(await look()));
  await b.close();
  console.log('errors ' + JSON.stringify(errs));
  console.log(`${checks} checks, ${wrong} wrong`);
})().catch(e => { console.error(e); process.exit(1); });
