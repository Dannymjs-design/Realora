// 1.68.0 (c), in a browser: the games list's taps and folds. Six NBA games read by a stand-in Claude (as tests/v167b.js reads them), then:
// each row's "▸ N legs · N open …%" unfolds the game's legs and folds them again; "Night board" makes the list one line a game (its legs as
// dots), the intro under "▸ How this list reads" (shown the first time, kept on the list as `iv`), the best picks and the combos behind
// "▸ Best picks and combos"; "Full view" back; a combo's "☆ Mark these N legs" (inside .nolog) makes its legs your ★ bets — mine:{sport}:{id},
// this browser only — and takes them off again; "☆ Mark every open leg (N)" marks them all. Real is asked with GET only; Anthropic with POST only.
//   node tests/v168c.js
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
  await p.evaluateOnNewDocument(`window.__store=JSON.parse(sessionStorage.getItem('__store')||'null')||{"settings":{"apiKey":"sk-ant-test","auto":false,"together":false,"deep":false,"dailyBudget":30,"open":true,"pinned":true,"minConf":60,"learn":false}};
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
  const L0 = await look();
  // ── a game's legs under its row ──
  const lg = await qa('[data-act="multiLg"]');
  check('each read row has "▸ N legs · N open …%" — its legs at the list\'s bar, folded', lg.length === 6 && lg.every(h => /aria-expanded="false"/.test(h) && /▸ \d+ legs? · \d+ open \d+/.test(txt(h))), lg.map(txt).slice(0, 2)); // (1.84.45: a game's best picks hold no second line that says the same thing — a side to win, and its spread —, so these made-up games have one leg each) (1.70.12, fix round 8 — the last review's F2: strict again, as 1.70.11 had it. Round 6 had let "1 leg" through: (p)'s period Winner rows were legs of a list and took the 12 best picks' places from Claude's own — NYK @ CHI's Spread CHI −3.5 left out. They are no legs now (prdNoLeg), so every row has its two again)
  await click(`[data-act="multiLg"][data-k="nba:${IDS[0]}"]`); await sleep(300);
  const ex = await q(`[data-act="multiLg"][data-k="nba:${IDS[0]}"]`), rows0 = (await qa('.mxlg .leg')).length || (await qa('.mxlg > *')).length;
  check('…tapped: the game\'s legs unfold under it — each a leg\'s row; the button says ▾ (aria-expanded)', /aria-expanded="true"/.test(ex || '') && /▾/.test(txt(ex)) && rows0 >= 1 && /BOS @ DAL/.test(txt(await q('.mxlg'))), { ex: txt(ex), rows0 });
  await click(`[data-act="multiLg"][data-k="nba:${IDS[0]}"]`); await sleep(300);
  check('…tapped again: folded', !(await q('.mxlg')) && /aria-expanded="false"/.test(await q(`[data-act="multiLg"][data-k="nba:${IDS[0]}"]`) || ''));
  // ── the night board ──
  check('six games, before the night: the full view, with "Night board" / "Full view" chips', !!(await q('[data-act="multiBoard"][data-k="1"]')) && /aria-pressed="true"/.test(await q('[data-act="multiBoard"][data-k="0"]') || '') && !(await q('[data-act="multiFold"]')) && !!(await q('.best:not(.sgp)')));
  await click('[data-act="multiBoard"][data-k="1"]'); await sleep(400);
  const nb = await look(), dots = await qa('.row .lkgg [data-act="multiLg"]'), own = await qa('.row .lkgo [data-act="multiLg"]'); // (moved by 1.84.10: the lowest leg's chance at the right of its game, the leg by its name on a line of its own, each a tap)
  check('"Night board": one line a game — its legs as dots (a tap unfolds them), the best picks and the combos behind one fold', dots.length === 6 && dots.every(h => /^\s*\d+( · \d+)*/.test(txt(h).trim())) && own.length + dots.filter(h => /[A-Z]{2,3} [−+]\d/.test(txt(h))).length === 6 /* (1.84.45: one leg a game here, and a short one stands beside its chance) */ && own.every(h => /^\S.*(?: · lowest of \d+ legs)?$/.test(txt(h).trim())) && !(await q('.best:not(.sgp)')) && !(await q('.best.sgp')) && /▸ Best picks and combos · \d+ best picks?, \d+ combos?/.test(nb), { dots: dots.map(txt), own: own.map(txt), fold: (nb.match(/. Best picks and combos.{0,40}/) || [''])[0] });
  const iv = ((await store('multi')) || { sets: [] }).sets[0]?.iv;
  check('…its intro shown the first time ("▾ How this list reads") and that time kept on the list (iv)', /aria-expanded="true"/.test(await q('[data-act="multiIntro"]') || '') && /Each game is read in full/.test(nb) && +iv > 0, { iv });
  await click('[data-act="multiIntro"]'); await sleep(300);
  check('…tapped: the intro folded ("▸ How this list reads")', /aria-expanded="false"/.test(await q('[data-act="multiIntro"]') || '') && !/Each game is read in full/.test(await look()));
  await click('[data-act="multiFold"]'); await sleep(400);
  check('…"▸ Best picks and combos" tapped: the best picks and the combos', /aria-expanded="true"/.test(await q('[data-act="multiFold"]') || '') && !!(await q('.best:not(.sgp)')) && (await qa('.best.sgp')).length > 0);
  await click('[data-act="multiFold"]'); await sleep(300);
  check('…tapped again: behind the fold', !(await q('.best:not(.sgp)')) && !(await q('.best.sgp')));
  await click('[data-act="multiBoard"][data-k="0"]'); await sleep(400);
  check('"Full view": the rows with their legs\' summary, the best picks and the combos again — the intro too', (await qa('[data-act="multiLg"]')).every(h => /▸ \d+ legs?/.test(txt(h))) && !!(await q('.best:not(.sgp)')) && (await qa('.best.sgp')).length > 0 && /Each game is read in full|▸ How this list reads/.test(await look()) /* (1.70.10 d: the full view's intro follows the list's own s.iv rule as the board's does — shown its first 3 minutes, then folded) */ && !(await q('[data-act="multiFold"]')));
  // ── ★ a combo, every open leg ──
  const mineAll = async () => p.evaluate(() => Object.keys(window.__store).filter(k => /^mine:/.test(k)).reduce((t, k) => t + ((window.__store[k] || {}).l || []).length, 0));
  const sb = await q('.best.sgp .nolog [data-act="multiStar"]'), nS = +((txt(sb).match(/these (\d) legs/) || [])[1] || 0);
  check('a combo card has "☆ Mark these N legs" — inside .nolog', !!sb && nS >= 2 && /aria-pressed="false"/.test(sb), txt(sb));
  await click('.best.sgp .nolog [data-act="multiStar"]'); await sleep(400);
  const m1 = await mineAll(), sb2 = await q('.best.sgp .nolog [data-act="multiStar"]');
  check(`…tapped: its ${nS} legs your ★ bets (mine:nba:{id}, this browser) — the card says "★ these ${nS} legs marked"`, m1 === nS && /aria-pressed="true"/.test(sb2 || '') && new RegExp(`★ these ${nS} legs marked`).test(txt(sb2)) && Object.keys(await p.evaluate(() => window.__store)).filter(k => /^mine:/.test(k)).every(k => /^mine:nba:\d+$/.test(k)), { m1, sb2: txt(sb2) });
  await click('.best.sgp .nolog [data-act="multiStar"]'); await sleep(400);
  check('…tapped again: the marks taken off', (await mineAll()) === 0, await mineAll());
  const ab = await q('.nolog [data-act="multiStarAll"]'), nA = +((txt(ab).match(/every open leg \((\d+)\)/) || [])[1] || 0);
  check('the foot\'s "☆ Mark every open leg (N)" beside "Copy the list" — inside .nolog', !!ab && nA > nS, txt(ab));
  await click('.nolog [data-act="multiStarAll"]'); await sleep(500);
  check(`…tapped: every open leg the list shows one of your bets (${nA})`, (await mineAll()) === nA && /★ every open leg \(\d+\) marked/.test(txt(await q('.nolog [data-act="multiStarAll"]'))), await mineAll());
  check('only GETs went to Real', [...methods].every(m => m === 'GET'), [...methods]);
  const gm = await p.evaluate(() => window.__gm);
  check('only POSTs to Anthropic went anywhere else', gm.length > 0 && gm.every(x => x.method === 'POST' && x.url.startsWith('https://api.anthropic.com/')), [...new Set(gm.map(x => `${x.method} ${x.url}`))]);
  check('nothing odd on the panel (NaN, undefined)', !/NaN|undefined|\[object/.test(await look()) && !/NaN|undefined/.test(L0));
  await b.close();
  console.log('errors ' + JSON.stringify(errs));
  console.log(`${checks} checks, ${wrong} wrong`);
})().catch(e => { console.error(e); process.exit(1); });
