// 1.67.0 (a), its review, in a browser (finding a8): a list's name being typed while the list's games are read. IND @ CLE is on screen;
// three NBA games are picked and read by a stand-in Claude that takes 4 s a call, so the list's view is drawn again as their steps move.
// Rename is opened and "Fri" typed: through every redraw the field is the same one — focused, its caret where it was, the name kept —
// while what is around it is drawn anew (a phone's keyboard closed at each redraw when the field was replaced). Then Save.
// Real is asked with GET only; Anthropic with POST only.
//   node tests/v167a_rev.js               RP_FILE=<an older copy> node tests/v167a_rev.js   (the base: the field replaced at a redraw)
const puppeteer = require('puppeteer');
const fs = require('fs');
const FILE = process.env.RP_FILE || require('path').join(__dirname, '..', 'real-predictor.user.js');
const script = fs.readFileSync(FILE, 'utf8').replace('saver: true }', 'saver: false, onStats: false }').replace('const GAME_VIEW = false;', 'const GAME_VIEW = true;')
  .replace('}, 36000);', '}, 4000);').replace('Date.now() - lastLiveCheck < 69000', 'Date.now() - lastLiveCheck < 3000').replace('Date.now() - lastAutoRun < 180000', 'Date.now() - lastAutoRun < 3000').replace("attachShadow({ mode: 'closed' })", "attachShadow({ mode: 'open' })");
const CLAUDE_MS = 4000;
const T = { 1: { id: 1, key: 'IND', name: 'Pacers' }, 2: { id: 2, key: 'CLE', name: 'Cavaliers' } };
const SIDES = [['BOS', 'Celtics'], ['DAL', 'Mavericks'], ['LAL', 'Lakers'], ['NOP', 'Pelicans'], ['MIA', 'Heat'], ['ORL', 'Magic']];
SIDES.forEach(([key, name], i) => { T[10 + i] = { id: 10 + i, key, name }; });
const START = Math.round((Date.now() + 3 * 3600e3) / 60000) * 60000, DAY = new Date(START).toLocaleDateString('en-CA', { timeZone: 'America/New_York' });
const mk = (id, a, h) => ({ id, sport: 'nba', season: 2027, status: 'scheduled', day: DAY, dateTime: new Date(START + (id - 81) * 60000).toISOString(), awayTeamId: a, homeTeamId: h, awayTeam: T[a], homeTeam: T[h], period: 0, awayTeamScore: 0, homeTeamScore: 0, isClosed: false });
const G = { 77: mk(77, 1, 2) }; G[77].dateTime = new Date(START).toISOString();
const IDS = [81, 82, 83]; IDS.forEach((id, i) => { G[id] = mk(id, 10 + 2 * i, 11 + 2 * i); });
const LABEL = Object.fromEntries(IDS.map(id => [id, `${G[id].awayTeam.key} @ ${G[id].homeTeam.key}`]));
const rk = f => ({ reason: 'r', against: 'a', risk: 'GAME SCRIPT: r', risk_clear: 70, ...f });
const ANSWERS = {}, NAMES = {};
IDS.forEach((id, i) => { const g = G[id], a = g.awayTeam.key, h = g.homeTeam.key, l = LABEL[id];
  NAMES[l] = [g.awayTeam.name, g.homeTeam.name];
  ANSWERS[l] = { key_factors: ['k'], risks: ['r'], poll_picks: [], period_points: [], team_stats: [], market_reads: [], summary: `${l} read.`, winner: { team: h, win_probability: 64 + i, projected_score: `${a} 104 - ${h} 112` }, projected_points: { away: 104, home: 112 },
    team_picks: [rk({ market: 'Spread', pick: `${h} -3.5`, confidence: 70 + i, team: h, counts: 'score' })], player_props: [], player_projections: [] }; });
const page = `<!doctype html><html><head><title>Pacers vs Cavaliers | Real Sports App</title></head><body style="background:#000;color:#ddd"><h1>Game</h1><script>
const appFetch=window.fetch; setTimeout(()=>appFetch('https://web.realapp.com/games/77/sport/nba/feed',{headers:{'real-request-token':'t'+Date.now()}}),300); setInterval(()=>appFetch('https://web.realapp.com/livefeed/all/feed',{headers:{'real-request-token':'t'+Date.now()}}),2000);</script></body></html>`;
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
  await p.evaluateOnNewDocument(`window.__store={"settings":{"apiKey":"sk-ant-test","model":"claude-sonnet-5-5","auto":false,"together":false,"deep":false,"dailyBudget":30,"open":true,"pinned":true,"minConf":60,"learn":false}};
    window.GM_getValue=k=>window.__store[k]===undefined?undefined:JSON.parse(JSON.stringify(window.__store[k])); window.GM_setValue=(k,v)=>{window.__store[k]=JSON.parse(JSON.stringify(v));}; window.GM_deleteValue=k=>{delete window.__store[k];};
    window.unsafeWindow=window; window.GM_listValues=()=>Object.keys(window.__store); window.GM_setClipboard=()=>{};
    window.GM_info={script:{version:'1.67.0'}};
    window.__answers=ANSWERS; window.__names=NAMES; window.__gm=[];
    window.GM_xmlhttpRequest=o=>{ if(['api-web.nhle.com','site.api.espn.com','cdn.nba.com'].some(h=>String(o.url).startsWith('https://'+h+'/'))){setTimeout(()=>o.onerror&&o.onerror({status:0}),5);return {abort(){}};}
      const d=String(o.data||''), game=Object.keys(window.__names).find(l=>d.includes(window.__names[l][0])&&d.includes(window.__names[l][1]))||Object.keys(window.__answers).find(l=>d.includes(l+' read.'))||null; window.__gm.push({ method:o.method, url:String(o.url), game });
      let over=false; const t=setTimeout(()=>{ if(over) return; over=true; o.onload({status:200,responseText:JSON.stringify({stop_reason:'end_turn',usage:{input_tokens:20000,output_tokens:5000},content:[{type:'text',text:JSON.stringify(window.__answers[game]||{})}]})}); },CLAUDE_MS);
      return { abort(){ if(over) return; over=true; clearTimeout(t); if(o.onabort) o.onabort(); } }; };`.replace('ANSWERS', JSON.stringify(ANSWERS)).replace('NAMES', JSON.stringify(NAMES)).replace('CLAUDE_MS', String(CLAUDE_MS)));
  await p.evaluateOnNewDocument(script);
  const look = () => p.evaluate(() => { const r = document.getElementById('real-predictor')?.shadowRoot; return r ? [...r.children].filter(c => c.tagName !== 'STYLE').map(c => c.textContent).join(' ').replace(/\s+/g, ' ') : ''; });
  const q = sel => p.evaluate(s => { const r = document.getElementById('real-predictor')?.shadowRoot; const el = r && r.querySelector(s); return el ? el.outerHTML : null; }, sel);
  const click = sel => p.evaluate(s => { const e = document.getElementById('real-predictor')?.shadowRoot?.querySelector(s); if (!e) return false; e.click(); return true; }, sel);
  const until = async (f, ms = 60000) => { const t0 = Date.now(); while (Date.now() - t0 < ms) { if (await f()) return true; await sleep(150); } return false; };

  await p.goto('https://www.realapp.com/IndCleGame1');
  check('the panel is up on IND @ CLE', await until(async () => !!(await q('[data-act="pickHead"]')), 30000));
  await click('[data-act="pickHead"]');
  await until(async () => !!(await q(`[data-act="pickTog"][data-k="nba:${IDS[0]}"]`)), 20000);
  for (const id of IDS) { await click(`[data-act="pickTog"][data-k="nba:${id}"]`); await sleep(150); }
  await click('[data-act="pickRead"]');
  const reading = await until(async () => /Reading \d (at once|of 3)/.test(await look()) && !!(await q('[data-act="multiRen"]')), 30000);
  check('three games picked and being read, the list\'s view open with its Rename', reading, (await look()).slice(0, 160));
  await click('[data-act="multiRen"]'); await sleep(300);
  const ok0 = await p.evaluate(() => { const r = document.getElementById('real-predictor').shadowRoot, i = r.querySelector('[data-mren]'); if (!i) return false; i.focus(); return r.activeElement === i; });
  await p.keyboard.type('Fri', { delay: 40 });
  // the field and the line above it marked: a redraw replaces the line, and must leave the field as it is
  const marked = await p.evaluate(() => { const r = document.getElementById('real-predictor').shadowRoot, i = r.querySelector('[data-mren]'), s = r.querySelector('.body > .sec') || r.querySelector('.sec'); if (!i || !s) return false; i.__mark = 1; s.__mark = 1; i.setSelectionRange(2, 2); return true; });
  check('Rename: the field focused and "Fri" typed into it', ok0 && marked && (await p.evaluate(() => document.getElementById('real-predictor').shadowRoot.querySelector('[data-mren]').value)) === 'Fri');
  const redrawn = await until(() => p.evaluate(() => { const r = document.getElementById('real-predictor').shadowRoot, s = r.querySelector('.sec'); return !!s && !s.__mark; }), 30000);
  const st = await p.evaluate(() => { const r = document.getElementById('real-predictor').shadowRoot, i = r.querySelector('[data-mren]'); return i ? { same: i.__mark === 1, focused: r.activeElement === i, v: i.value, caret: [i.selectionStart, i.selectionEnd], n: r.querySelectorAll('[data-mren]').length } : null; });
  check('the list drawn again while its games are read (the line above the field replaced)', redrawn);
  check('…the field is the same one through it — focused, the caret where it was, "Fri" kept, one field (it was replaced at each redraw: a phone\'s keyboard closed)', !!st && st.same && st.focused && st.v === 'Fri' && st.caret[0] === 2 && st.caret[1] === 2 && st.n === 1, st);
  await p.keyboard.type('day', { delay: 40 });
  await click('[data-act="multiRenOk"]'); await sleep(400);
  const L = await p.evaluate(() => window.__store.multi || null);
  check('…the rest typed after the redraw goes on where the caret was: Save keeps "Frdayi" — every letter, none lost', !!L && L.sets[0].name === 'Frdayi' && /Frdayi/.test(await look()), L && L.sets[0].name);
  await until(async () => IDS.every(id => true) && (await p.evaluate(ids => ids.every(id => !!window.__store[`pred:nba:${id}`]), IDS)), 60000);
  check('only GETs went to Real', [...methods].every(m => m === 'GET'), [...methods]);
  const gm = await p.evaluate(() => window.__gm);
  check('only POSTs to Anthropic went anywhere else', gm.length > 0 && gm.every(x => x.method === 'POST' && x.url.startsWith('https://api.anthropic.com/')), [...new Set(gm.map(x => `${x.method} ${x.url}`))]);
  await b.close();
  console.log('errors ' + JSON.stringify(errs));
  console.log(`${checks} checks, ${wrong} wrong`);
})().catch(e => { console.error(e); process.exit(1); });
