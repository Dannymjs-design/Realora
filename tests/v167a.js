// 1.67.0 (a), in a browser: the games list reads its games side by side, and every list is kept and easy to find. IND @ CLE is on screen
// (automatic readings off). 🎯 opens the picker: three NBA games picked, then Cancel — they are kept as a draft and offered when 🎯 opens
// again ("Your picks from before — 3 games · Continue · Discard"); Continue, three more, "Read them": six games read up to 4 at once by a
// stand-in Claude that takes 2.5 s a call — the progress line says "Reading N at once — D of 6 read", "D/6" stands beside Lists while
// you back out to the game, and 🎯 then opens on "Your lists" with the list under "Reading now". Once read: Rename (the name kept), Pin
// (kept past 14 days), Delete. Real is asked with GET only; Anthropic with POST only.
//   node tests/v167a.js                   the whole test on this version
//   RP_FILE=<an older copy> node tests/v167a.js   the timing part only (pick six, Read them, until all six are saved) — the base's time
const puppeteer = require('puppeteer');
const fs = require('fs');
const FILE = process.env.RP_FILE || require('path').join(__dirname, '..', 'real-predictor.user.js'), BASE = !!process.env.RP_FILE;
const script = fs.readFileSync(FILE, 'utf8').replace('saver: true }', 'saver: false, onStats: false }').replace('const GAME_VIEW = false;', 'const GAME_VIEW = true;')
  .replace('}, 36000);', '}, 4000);').replace('Date.now() - lastLiveCheck < 69000', 'Date.now() - lastLiveCheck < 3000').replace('Date.now() - lastAutoRun < 180000', 'Date.now() - lastAutoRun < 3000').replace("attachShadow({ mode: 'closed' })", "attachShadow({ mode: 'open' })");
const CLAUDE_MS = +process.env.CLAUDE_MS || 2500; // (the stand-in Claude's time a call — a few seconds; CLAUDE_MS=10000 for a slower one)
const T = { 1: { id: 1, key: 'IND', name: 'Pacers' }, 2: { id: 2, key: 'CLE', name: 'Cavaliers' } };
const SIDES = [['BOS', 'Celtics'], ['DAL', 'Mavericks'], ['LAL', 'Lakers'], ['NOP', 'Pelicans'], ['MIA', 'Heat'], ['ORL', 'Magic'], ['DEN', 'Nuggets'], ['PHX', 'Suns'], ['GSW', 'Warriors'], ['SAC', 'Kings'], ['NYK', 'Knicks'], ['CHI', 'Bulls']];
SIDES.forEach(([key, name], i) => { T[10 + i] = { id: 10 + i, key, name }; });
const START = Math.round((Date.now() + 3 * 3600e3) / 60000) * 60000, DAY = new Date(START).toLocaleDateString('en-CA', { timeZone: 'America/New_York' });
const mk = (id, a, h) => ({ id, sport: 'nba', season: 2027, status: 'scheduled', day: DAY, dateTime: new Date(START + (id - 81) * 60000).toISOString(), awayTeamId: a, homeTeamId: h, awayTeam: T[a], homeTeam: T[h], period: 0, awayTeamScore: 0, homeTeamScore: 0, isClosed: false });
const G = { 77: mk(77, 1, 2) }; G[77].dateTime = new Date(START).toISOString();
const IDS = [81, 82, 83, 84, 85, 86]; IDS.forEach((id, i) => { G[id] = mk(id, 10 + 2 * i, 11 + 2 * i); });
const LABEL = Object.fromEntries(IDS.map(id => [id, `${G[id].awayTeam.key} @ ${G[id].homeTeam.key}`]));
const rk = f => ({ reason: 'r', against: 'a', risk: 'GAME SCRIPT: r', risk_clear: 70, ...f });
const ANSWERS = {}, NAMES = {};
IDS.forEach((id, i) => { const g = G[id], a = g.awayTeam.key, h = g.homeTeam.key, l = LABEL[id];
  NAMES[l] = [g.awayTeam.name, g.homeTeam.name];
  ANSWERS[l] = { key_factors: ['k'], risks: ['r'], poll_picks: [], period_points: [], team_stats: [], market_reads: [], summary: `${l} read.`, winner: { team: h, win_probability: 64 + i, projected_score: `${a} 104 - ${h} 112` }, projected_points: { away: 104, home: 112 },
    team_picks: [rk({ market: 'Spread', pick: `${h} -3.5`, confidence: 70 + i, team: h, counts: 'score' }), rk({ market: 'Total Points', pick: 'Over 205.5', confidence: 68, team: 'game', counts: 'score' })], player_props: [], player_projections: [] }; });
const page = `<!doctype html><html><head><title>Pacers vs Cavaliers | Real Sports App</title></head><body style="background:#000;color:#ddd"><h1>Game</h1><script>
const appFetch=window.fetch; setTimeout(()=>appFetch('https://web.realapp.com/games/77/sport/nba/feed',{headers:{'real-request-token':'t'+Date.now()}}),300); setInterval(()=>appFetch('https://web.realapp.com/livefeed/all/feed',{headers:{'real-request-token':'t'+Date.now()}}),2000);</script></body></html>`;
let checks = 0, wrong = 0;
const check = (what, ok, got) => { checks++; if (!ok) wrong++; console.log(`${ok ? 'ok   ' : 'WRONG'} ${what}${got !== undefined ? ` → ${typeof got === 'string' ? got : JSON.stringify(got)}` : ''}`); };
const sleep = ms => new Promise(r => setTimeout(r, ms));

(async () => {
  const b = await puppeteer.launch({ args: ['--no-sandbox'] });
  const p = await b.newPage(); await p.setViewport({ width: 1400, height: 1300 }); await p.emulateTimezone('America/New_York');
  const errs = [], methods = new Set(), reads = [];
  p.on('pageerror', e => errs.push(String(e)));
  await p.setRequestInterception(true);
  p.on('request', async r => { const u = r.url();
    if (u.startsWith('https://www.realapp.com/')) return r.respond({ contentType: 'text/html', body: page });
    if (u.startsWith('https://web.realapp.com/')) { const cors = { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*' };
      if (r.method() === 'OPTIONS') return r.respond({ status: 204, headers: cors, body: '' }); methods.add(r.method());
      const path = u.replace('https://web.realapp.com', '').split('?')[0]; let body = {}, m;
      if (!/^\/livefeed\//.test(path) && !/\/feed$/.test(path)) reads.push({ t: Date.now(), path });
      if ((m = /^\/games\/(\d+)\/sport\/nba\/light$/.exec(path)) && G[m[1]]) body = { game: G[m[1]] };
      else if ((m = /^\/teams\/(\d+)\/sport\/nba$/.exec(path)) && T[m[1]]) body = { team: { ...T[m[1]], sport: 'nba' } };
      else if (/^\/home\/nba\/day\/next$/.test(path)) body = { content: { games: Object.values(G) } };
      try { return await r.respond({ contentType: 'application/json', headers: cors, body: JSON.stringify(body) }); } catch { return; } }
    return r.continue(); });
  await p.evaluateOnNewDocument(`window.__store=JSON.parse(sessionStorage.getItem('__store')||'null')||{"settings":{"apiKey":"sk-ant-test","model":"claude-sonnet-5-5","auto":false,"together":false,"deep":false,"dailyBudget":30,"open":true,"pinned":true,"minConf":60,"learn":false}};
    const keep=()=>sessionStorage.setItem('__store',JSON.stringify(window.__store));
    window.GM_getValue=k=>window.__store[k]===undefined?undefined:JSON.parse(JSON.stringify(window.__store[k])); window.GM_setValue=(k,v)=>{window.__store[k]=JSON.parse(JSON.stringify(v)); keep();}; window.GM_deleteValue=k=>{delete window.__store[k]; keep();};
    window.unsafeWindow=window; window.GM_listValues=()=>Object.keys(window.__store); window.GM_setClipboard=()=>{};
    window.GM_info={script:{version:'1.67.0'}};
    window.__answers=ANSWERS; window.__names=NAMES; window.__gm=[]; window.__flight=0; window.__maxFlight=0;
    window.GM_xmlhttpRequest=o=>{ if(['api-web.nhle.com','site.api.espn.com','cdn.nba.com'].some(h=>String(o.url).startsWith('https://'+h+'/'))){setTimeout(()=>o.onerror&&o.onerror({status:0}),5);return {abort(){}};}
      const d=String(o.data||''), game=Object.keys(window.__names).find(l=>d.includes(window.__names[l][0])&&d.includes(window.__names[l][1]))||Object.keys(window.__answers).find(l=>d.includes(l+' read.'))||null; window.__gm.push({ method:o.method, url:String(o.url), game, t:Date.now() });
      window.__flight++; window.__maxFlight=Math.max(window.__maxFlight,window.__flight); let over=false; const end=()=>{ if(over) return false; over=true; window.__flight--; return true; };
      setTimeout(()=>{ if(!end()) return; o.onload({status:200,responseText:JSON.stringify({stop_reason:'end_turn',usage:{input_tokens:20000,output_tokens:5000},content:[{type:'text',text:JSON.stringify(window.__answers[game]||{})}]})}); },CLAUDE_MS);
      return { abort(){ end(); if(o.onabort) o.onabort(); } }; };`.replace('ANSWERS', JSON.stringify(ANSWERS)).replace('NAMES', JSON.stringify(NAMES)).replace('CLAUDE_MS', String(CLAUDE_MS)));
  await p.evaluateOnNewDocument(script);
  const R = () => 'document.getElementById("real-predictor")?.shadowRoot';
  const look = () => p.evaluate(() => { const r = document.getElementById('real-predictor')?.shadowRoot; return r ? [...r.children].filter(c => c.tagName !== 'STYLE').map(c => c.textContent).join(' ').replace(/\s+/g, ' ') : ''; });
  const q = sel => p.evaluate(s => { const r = document.getElementById('real-predictor')?.shadowRoot; const el = r && r.querySelector(s); return el ? el.outerHTML : null; }, sel);
  const el = async sel => (await p.evaluateHandle(s => document.getElementById('real-predictor')?.shadowRoot?.querySelector(s) || null, sel)).asElement();
  const click = sel => p.evaluate(s => { const e = document.getElementById('real-predictor')?.shadowRoot?.querySelector(s); if (!e) return false; e.click(); return true; }, sel); // (in the page: a redraw between finding and tapping it never loses the tap)
  const rec = id => p.evaluate(k => window.__store[k] || null, `pred:nba:${id}`);
  const store = k => p.evaluate(x => window.__store[x] === undefined ? null : window.__store[x], k);
  const until = async (f, ms = 90000) => { const t0 = Date.now(); while (Date.now() - t0 < ms) { if (await f()) return true; await sleep(150); } return false; };
  const txt = h => String(h || '').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ');
  void R;
  const cnt = async () => txt(await q('.nvrow [data-nv="lists"] small')).trim(); // (1.83.8: the count beside the word Lists; until then a chip in the head, "🎯 3/6")

  await p.goto('https://www.realapp.com/IndCleGame1');
  check('the panel is up on IND @ CLE', await until(async () => !!(await q('[data-act="pickHead"]')), 30000));
  await click('[data-act="pickHead"]');
  check('🎯 (no list kept yet) opens the picker on Real\'s NBA day list', await until(async () => /Pick games to read/.test(await look()) && !!(await q(`[data-act="pickTog"][data-k="nba:${IDS[0]}"]`)), 20000), (await look()).slice(0, 160));
  if (!BASE) {
    // the draft: three picked, Cancel, 🎯 again — offered
    for (const id of IDS.slice(0, 3)) { await click(`[data-act="pickTog"][data-k="nba:${id}"]`); await sleep(150); }
    const dr = await store('multiDraft');
    check('the half-made selection kept as a draft in storage as you pick (3 games, no odds)', !!dr && Array.isArray(dr.sel) && dr.sel.length === 3 && !/Spread|overUnder|Moneyline|odds/i.test(JSON.stringify(dr)), dr);
    await click('[data-act="pickClose"]'); await sleep(300);
    await click('[data-act="pickHead"]'); await sleep(400);
    const off = await look();
    check('🎯 again: "Your picks from before — 3 games" offered with Continue and Discard, nothing picked yet', /Your picks from before — 3 games/.test(off) && !!(await q('[data-act="pickDraftUse"]')) && !!(await q('[data-act="pickDraftDrop"]')) && !/Picked · /.test(off), off.match(/Your picks.{0,160}/)?.[0]);
    await click('[data-act="pickDraftUse"]'); await sleep(300);
    check('…Continue: the three back in ("Picked · 3"), the offer gone', /Picked · 3/.test(await look()) && !(await q('[data-act="pickDraftUse"]')), (await look()).match(/Picked.{0,60}/)?.[0]);
    for (const id of IDS.slice(3)) { await until(async () => !!(await q(`[data-act="pickTog"][data-k="nba:${id}"]`)), 20000); await click(`[data-act="pickTog"][data-k="nba:${id}"]`); await sleep(150); }
  } else for (const id of IDS) { await click(`[data-act="pickTog"][data-k="nba:${id}"]`); await sleep(150); }
  check('six games picked', /Picked · 6/.test(await look()), (await look()).match(/Picked.{0,60}/)?.[0]);
  if (!BASE) check('…the picker says they are read up to 4 at once', /Up to 4 at once, in the background/.test(await look()));
  const t0 = Date.now(), seen = { prog: '', chip: '', shelf: '', maxAt: 0 };
  await click('[data-act="pickRead"]'); await sleep(400);
  if (!BASE) {
    check('"Read them": the draft is read — gone from storage', (await store('multiDraft')) === null);
    // (1.84.10: a comma or a colon where these lines had a long dash)
    const prog = await until(async () => { const t = await look(), m = /Reading (\d) at once(?: —|,) (\d) of 6 read/.exec(t); if (m) { seen.prog = m[0]; seen.maxAt = Math.max(seen.maxAt, +m[1]); } return seen.maxAt >= 2; }, 30000);
    check('…the progress line: "Reading N at once — D of 6 read · …" (2 to 4 at once)', prog && seen.maxAt >= 2 && seen.maxAt <= 4, seen.prog);
    check('…the list\'s name and its Rename / Pin on top, "‹ Your lists" beside them', !!(await q('[data-act="multiHome"]')) && !!(await q('[data-act="multiRen"]')) && !!(await q('[data-act="multiPin"]')) && /NBA/.test(txt(await q('[data-act="multiRen"]')) + (await look())));
    // back out while it reads: the count beside Lists, which leads to that list; from the list, ‹ → "Your lists"
    await click('[data-act="nvGame"]'); await sleep(500);
    const chipOk = await until(async () => { const c = await cnt(); if (/^\d\/6$/.test(c)) seen.chip = c; return !!seen.chip; }, 15000);
    check('backed out to the game: "D/6" beside the word Lists while the list is read', chipOk && !/Your games ·/.test(await look()), seen.chip);
    await click('[data-act="pickHead"]'); await sleep(400);
    check('…tapped: the list being read opens', /Your games · 6 games · NBA/.test(await look()), (await look()).slice(0, 120));
    await click('[data-act="multiHome"]'); await sleep(500);
    const sh = await look(); seen.shelf = sh;
    check('‹ from it, a list kept: "Your lists", the list under "Reading now" with its progress and "read N of 6"', /Your lists/.test(sh) && /Reading now/.test(sh) && /read \d of 6/.test(sh) && !!(await q('[data-act="multiOpen"]')) && !!(await q('[data-act="pick"]')), sh.slice(0, 300));
    check('…its card by the list\'s name ("Thu Dec 17 · NBA" — its first game\'s day and sports) · 6 games', /^\s*\S{3} \S{3} \d{1,2} · NBA (?:&nbsp;)?6 games ·/.test(txt(await q('.lbl:has(> [data-act="multiOpen"])'))), txt(await q('.lbl:has(> [data-act="multiOpen"])'))); // (1.82.0, the look: the name in the button, "6 games · " first on the line under it; 1.70.7 F28: a no-break space before the card's "·" — "NBA · 6 games", never "NBA· 6 games")
  }
  const all = await until(async () => { for (const id of IDS) if (!(await rec(id))) return false; return true; }, 240000);
  const secs = (Date.now() - t0) / 1000;
  check('all six read and saved as their pre-game readings (auto: "pick")', all && (await Promise.all(IDS.map(rec))).every(r => r && r.auto === 'pick' && r.kind === 'pre'));
  const gm = await p.evaluate(() => window.__gm), mf = await p.evaluate(() => window.__maxFlight);
  const span = id => { const ts = reads.filter(x => new RegExp(`^/games/${id}/`).test(x.path)).map(x => x.t); return ts.length ? [((Math.min(...ts) - t0) / 1000).toFixed(1), ((Math.max(...ts) - t0) / 1000).toFixed(1), ts.length] : null; };
  console.log('SPANS', JSON.stringify(IDS.map(id => [id, span(id), gm.filter(x => x.game === LABEL[id]).map(x => ((x.t - t0) / 1000).toFixed(1))])), 'reads', reads.filter(x => x.t >= t0).length);
  console.log(`MEASURE ${BASE ? 'base' : 'new'}: six games read in ${secs.toFixed(1)} s (a stand-in Claude at ${CLAUDE_MS / 1000} s a call, ${gm.length} calls, at most ${mf} at once)`);
  if (BASE) { await b.close(); console.log('errors ' + JSON.stringify(errs)); console.log(`${checks} checks, ${wrong} wrong`); return; }
  check('…two Claude calls a game, at most 4 at once — and more than one at a time', gm.length === 12 && Object.values(LABEL).every(l => gm.filter(x => x.game === l).length === 2) && mf >= 2 && mf <= 4, { n: gm.length, mf });
  // once read: the shelf says so; Rename, Pin, Delete
  await until(async () => !(await cnt()), 15000);
  if (!/Your lists/.test(await look())) { await click('[data-act="pickHead"]'); await sleep(300); if (!/Your lists/.test(await look())) { await click('[data-act="pickHead"]'); await sleep(300); } }
  const sh2 = await until(async () => /read 6 of 6/.test(await look()) && !/Reading now/.test(await look()), 15000);
  check('read: the card says "read 6 of 6", under Today or Upcoming (no longer "Reading now"), no count beside Lists', sh2 && /(Today|Upcoming)/.test(await look()) && !(await cnt()), (await look()).slice(0, 260));
  await click('[data-act="multiOpen"]'); await sleep(400);
  await click('[data-act="multiRen"]'); await sleep(300);
  const inp = await el('[data-mren]');
  check('Rename: a field for the name', !!inp);
  if (inp) { await inp.click({ clickCount: 3 }); await inp.type('Friday six', { delay: 30 }); }
  await click('[data-act="multiRenOk"]'); await sleep(300);
  const L1 = await store('multi');
  check('…Save: the name kept on the list and shown', L1 && L1.sets[0].name === 'Friday six' && /Friday six/.test(await look()), L1 && L1.sets[0].name);
  await click('[data-act="multiPin"]'); await sleep(300);
  const L2 = await store('multi');
  check('Pin: the list kept until you unpin it (pin in storage), "Unpin" offered, 📌 by its name', L2 && +L2.sets[0].pin > 0 && /Unpin/.test(txt(await q('[data-act="multiPin"]'))) && /📌 Friday six/.test(await look()), L2 && L2.sets[0].pin);
  await click('[data-act="multiHome"]'); await sleep(300);
  check('"‹ Your lists": the card by its new name, 📌', /📌 Friday six (?:&nbsp;)?6 games ·/.test(txt(await q('.lbl:has(> [data-act="multiOpen"])'))), txt(await q('.lbl:has(> [data-act="multiOpen"])'))); // (1.82.0, the look: as above; 1.70.7 F28: a no-break space before the card's "·" — "NBA · 6 games", never "NBA· 6 games")
  await click('[data-act="multiOpen"]'); await sleep(300);
  await click('[data-act="multiDel"]'); await sleep(400);
  const after = await p.evaluate(() => ({ sets: (window.__store.multi && window.__store.multi.sets || []).length, preds: Object.keys(window.__store).filter(k => /^pred:/.test(k)).length }));
  check('Delete list: forgotten (no list left — back to the game), the six readings stay', after.sets === 0 && after.preds === 6 && !/Your games ·|Your lists/.test(await look()), after);
  check('only GETs went to Real', [...methods].every(m => m === 'GET'), [...methods]);
  check('only POSTs to Anthropic went anywhere else', gm.length > 0 && gm.every(x => x.method === 'POST' && x.url.startsWith('https://api.anthropic.com/')), [...new Set(gm.map(x => `${x.method} ${x.url}`))]);
  check('nothing odd on the panel (NaN, undefined)', !/NaN|undefined|\[object/.test(seen.shelf + (await look())));
  await b.close();
  console.log('errors ' + JSON.stringify(errs));
  console.log(`${checks} checks, ${wrong} wrong`);
})().catch(e => { console.error(e); process.exit(1); });
