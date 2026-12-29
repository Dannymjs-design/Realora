// 1.33, in a browser: "your games" — pick games across sports and have them read. IND @ CLE is on screen (automatic readings off, so the
// panel reads nothing by itself). 🎯 opens the picker: Real's NBA day list (BOS @ DAL and LAL @ NOP picked), then the NHL's (BOS @ TOR
// picked; a finished game can't be). "Read them" saves the list and the background reader reads each game in full — side by side since
// 1.67.0 (a), up to 4 at once (one at a time before it) — each saved as the game's pre-game reading marked 'pick'. The list's view then shows each game's winner, the
// best TEAM picks across the games (never a player prop, though each reading has one) and combos across them; Copy legs copies one; a
// reload keeps the list; Delete list forgets it and the readings stay. Real is asked with GET only; Anthropic with POST only.
const puppeteer = require('puppeteer');
const fs = require('fs');
const script = fs.readFileSync(process.env.RP_FILE || require('path').join(__dirname, '..', 'real-predictor.user.js'), 'utf8').replace('saver: true }', 'saver: false, onStats: false }')
  .replace('}, 36000);', '}, 4000);').replace('Date.now() - lastLiveCheck < 69000', 'Date.now() - lastLiveCheck < 3000').replace('Date.now() - lastAutoRun < 180000', 'Date.now() - lastAutoRun < 3000').replace("attachShadow({ mode: 'closed' })", "attachShadow({ mode: 'open' })")
  .replace('BG_REST = 15000', 'BG_REST = 1500').replace('BG_KICK = 10000', 'BG_KICK = 1000'); // (the background's pause between games and its kick, shortened)
const T = { 1: { id: 1, key: 'IND', name: 'Pacers' }, 2: { id: 2, key: 'CLE', name: 'Cavaliers' }, 3: { id: 3, key: 'BOS', name: 'Celtics' }, 4: { id: 4, key: 'DAL', name: 'Mavericks' }, 5: { id: 5, key: 'LAL', name: 'Lakers' },
  6: { id: 6, key: 'NOP', name: 'Pelicans' }, 11: { id: 11, key: 'BOS', name: 'Bruins' }, 12: { id: 12, key: 'TOR', name: 'Maple Leafs' }, 13: { id: 13, key: 'NYR', name: 'Rangers' }, 14: { id: 14, key: 'NJD', name: 'Devils' } };
const START = Math.round((Date.now() + 3 * 3600e3) / 60000) * 60000, DAY = new Date(START).toLocaleDateString('en-CA', { timeZone: 'America/New_York' });
const mk = (id, sport, a, h, o = {}) => ({ id, sport, season: 2027, status: 'scheduled', day: DAY, dateTime: new Date(START).toISOString(), awayTeamId: a, homeTeamId: h, awayTeam: T[a], homeTeam: T[h], period: 0, awayTeamScore: 0, homeTeamScore: 0,
  isClosed: false, gameEndDateTime: null, closedAt: null, pointSpread: '-4.5', overUnder: '221.5', homeMoneyline: -180, awayMoneyline: 150, drawMoneyline: null, spreadTeamId: null, ...o });
const G = { nba: { 77: mk(77, 'nba', 1, 2), 78: mk(78, 'nba', 3, 4), 79: mk(79, 'nba', 5, 6) },
  nhl: { 701: mk(701, 'nhl', 11, 12), 702: mk(702, 'nhl', 13, 14, { status: 'final', isClosed: true, period: 3, awayTeamScore: 2, homeTeamScore: 3, dateTime: new Date(Date.now() - 4 * 3600e3).toISOString() }) } };
const LABEL = { 78: 'BOS @ DAL', 79: 'LAL @ NOP', 701: 'BOS @ TOR' };
const rk = (n, f) => ({ reason: 'r', against: 'a', risk: `${n}: r`, risk_clear: 70, ...f });
const base = { key_factors: ['k'], risks: ['r'], poll_picks: [], period_points: [], team_stats: [], market_reads: [] };
const prop = (who, line, c) => ({ player: who, market: 'Points', line: String(line), pick: 'over', projection: line + 5, confidence: c, hit_rate: '7/10', alt_line: '', alt_confidence: 0, alt_hit_rate: '', range_low: line - 4, range_high: line + 12, reason: 'r', against: 'a', risk: 'MINUTES WATCH: r', risk_clear: 70 });
const ANSWERS = {
  'BOS @ DAL': { ...base, summary: 'BOS @ DAL read.', winner: { team: 'DAL', win_probability: 74, projected_score: 'BOS 104 - DAL 114' }, projected_points: { away: 104, home: 114 },
    team_picks: [rk('GAME SCRIPT', { market: 'Spread', pick: 'DAL -3.5', confidence: 72, team: 'DAL', counts: 'score' }), rk('PACE & EFFICIENCY', { market: 'Total Points', pick: 'Over 208.5', confidence: 70, team: 'game', counts: 'score' })],
    player_props: [prop('Kyrie Irving', 24.5, 80)], player_projections: [{ player: 'Kyrie Irving', team: 'DAL', stats: [{ label: 'PTS', value: 29.5 }] }] },
  'LAL @ NOP': { ...base, summary: 'LAL @ NOP read.', winner: { team: 'NOP', win_probability: 70, projected_score: 'LAL 108 - NOP 116' }, projected_points: { away: 108, home: 116 },
    team_picks: [rk('GAME SCRIPT', { market: 'Spread', pick: 'NOP -2.5', confidence: 69, team: 'NOP', counts: 'score' }), rk('PACE & EFFICIENCY', { market: 'Total Points', pick: 'Over 214.5', confidence: 66, team: 'game', counts: 'score' })],
    player_props: [prop('Zion Williamson', 22.5, 81)], player_projections: [{ player: 'Zion Williamson', team: 'NOP', stats: [{ label: 'PTS', value: 27.5 }] }] },
  'BOS @ TOR': { ...base, summary: 'BOS @ TOR read.', winner: { team: 'TOR', win_probability: 62, projected_score: 'BOS 2.6 - TOR 3.4' }, projected_points: { away: 2.6, home: 3.4 },
    team_picks: [rk('SCORING MODEL', { market: 'Total Goals', pick: 'Under 7.5', confidence: 72, team: 'game', counts: 'score' }), rk('SCORING MODEL', { market: 'Moneyline', pick: 'TOR', confidence: 62, team: 'TOR', counts: 'score' })],
    player_props: [prop('Auston Matthews', 0.5, 79)], player_projections: [{ player: 'Auston Matthews', team: 'TOR', stats: [{ label: 'G', value: 0.8 }] }] } };
const NAMES = { 'BOS @ DAL': ['Celtics', 'Mavericks'], 'LAL @ NOP': ['Lakers', 'Pelicans'], 'BOS @ TOR': ['Bruins', 'Maple Leafs'] };
const page = `<!doctype html><html><head><title>Pacers vs Cavaliers | Real Sports App</title></head><body style="background:#000;color:#ddd"><h1>Game</h1><script>
const appFetch=window.fetch; setTimeout(()=>appFetch('https://web.realapp.com/games/77/sport/nba/feed',{headers:{'real-request-token':'t'+Date.now()}}),300); setInterval(()=>appFetch('https://web.realapp.com/livefeed/all/feed',{headers:{'real-request-token':'t'+Date.now()}}),2000);</script></body></html>`;
let checks = 0, wrong = 0;
const check = (what, ok, got) => { checks++; if (!ok) wrong++; console.log(`${ok ? 'ok   ' : 'WRONG'} ${what}${got !== undefined ? ` → ${typeof got === 'string' ? got : JSON.stringify(got)}` : ''}`); };
const sleep = ms => new Promise(r => setTimeout(r, ms));

(async () => {
  check('the test\'s own replacements are in the script (the background\'s pause and kick)', /BG_REST = 1500,/.test(script) && /BG_KICK = 1000,/.test(script) && /\}, 4000\);/.test(script));
  const b = await puppeteer.launch({ args: ['--no-sandbox'] });
  const p = await b.newPage(); await p.setViewport({ width: 1400, height: 1300 }); await p.emulateTimezone('America/New_York'); // (1.63.2: the picker's day is the browser's own — this test was written for a browser on Eastern time: one day list)
  const errs = [], methods = new Set(), reads = []; const dayReads = { nba: 0, nhl: 0 };
  p.on('pageerror', e => errs.push(String(e)));
  await p.setRequestInterception(true);
  p.on('request', async r => { const u = r.url();
    if (u.startsWith('https://www.realapp.com/')) return r.respond({ contentType: 'text/html', body: page });
    if (u.startsWith('https://web.realapp.com/')) { const cors = { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*' };
      if (r.method() === 'OPTIONS') return r.respond({ status: 204, headers: cors, body: '' }); methods.add(r.method());
      const path = u.replace('https://web.realapp.com', '').split('?')[0]; let body = {}, m;
      if (!/^\/livefeed\//.test(path) && !/\/feed$/.test(path)) reads.push({ t: Date.now(), path });
      if ((m = /^\/games\/(\d+)\/sport\/(nba|nhl)\/light$/.exec(path)) && G[m[2]][m[1]]) body = { game: G[m[2]][m[1]] };
      else if ((m = /^\/teams\/(\d+)\/sport\/(nba|nhl)$/.exec(path)) && T[m[1]]) body = { team: { ...T[m[1]], sport: m[2] } };
      else if ((m = /^\/home\/(nba|nhl)\/day\/next$/.exec(path))) { dayReads[m[1]]++; body = { content: { games: Object.values(G[m[1]]) } }; }
      try { return await r.respond({ contentType: 'application/json', headers: cors, body: JSON.stringify(body) }); } catch { return; } }
    return r.continue(); });
  // GM_xmlhttpRequest: a stand-in Claude — each call told by the game's names in it (the picks step by the reading's summary), answered in
  // 0.6 s with that game's own reading and picks; calls in flight counted; every request recorded (method, address, game); the clipboard kept.
  await p.evaluateOnNewDocument(`window.__store=JSON.parse(sessionStorage.getItem('__store')||'null')||{"settings":{"apiKey":"sk-ant-test","model":"claude-sonnet-5-5","auto":false,"together":false,"deep":false,"dailyBudget":30,"open":true,"pinned":true,"minConf":60,"learn":false}};
    const keep=()=>sessionStorage.setItem('__store',JSON.stringify(window.__store)); /* (Tampermonkey's storage outlives a reload: kept in the tab's sessionStorage) */
    window.GM_getValue=k=>window.__store[k]===undefined?undefined:JSON.parse(JSON.stringify(window.__store[k])); window.GM_setValue=(k,v)=>{window.__store[k]=JSON.parse(JSON.stringify(v)); keep();}; window.GM_deleteValue=k=>{delete window.__store[k]; keep();};
    window.unsafeWindow=window; window.GM_listValues=()=>Object.keys(window.__store); window.__clip=JSON.parse(sessionStorage.getItem('__clip')||'[]'); const clip=t=>{window.__clip.push(String(t)); sessionStorage.setItem('__clip',JSON.stringify(window.__clip));}; window.GM_setClipboard=clip;
    try { Object.defineProperty(navigator,'clipboard',{value:{writeText:t=>{clip(t);return Promise.resolve();}}}); } catch (e) { }
    window.GM_info={script:{version:'1.33.0'}};
    window.__answers=ANSWERS; window.__names=NAMES; window.__gm=JSON.parse(sessionStorage.getItem('__gm')||'[]'); window.__flight=0; window.__maxFlight=0;
    window.GM_xmlhttpRequest=o=>{ if(['api-web.nhle.com','site.api.espn.com','cdn.nba.com'].some(h=>String(o.url).startsWith('https://'+h+'/'))){setTimeout(()=>o.onerror&&o.onerror({status:0}),5);return {abort(){}};}
      const d=String(o.data||''), game=Object.keys(window.__names).find(l=>d.includes(window.__names[l][0])&&d.includes(window.__names[l][1]))||Object.keys(window.__answers).find(l=>d.includes(l+' read.'))||null; window.__gm.push({ method:o.method, url:String(o.url), game, t:Date.now() }); sessionStorage.setItem('__gm',JSON.stringify(window.__gm));
      window.__flight++; window.__maxFlight=Math.max(window.__maxFlight,window.__flight); let over=false; const end=()=>{ if(over) return false; over=true; window.__flight--; return true; };
      setTimeout(()=>{ if(!end()) return; o.onload({status:200,responseText:JSON.stringify({stop_reason:'end_turn',usage:{input_tokens:20000,output_tokens:5000},content:[{type:'text',text:JSON.stringify(window.__answers[game]||{})}]})}); },600);
      return { abort(){ end(); if(o.onabort) o.onabort(); } }; };`.replace('ANSWERS', JSON.stringify(ANSWERS)).replace('NAMES', JSON.stringify(NAMES)));
  await p.evaluateOnNewDocument(script);
  const look = () => p.evaluate(() => { const r = document.getElementById('real-predictor')?.shadowRoot; return r ? [...r.children].filter(c => c.tagName !== 'STYLE').map(c => c.textContent).join(' ').replace(/\s+/g, ' ') : ''; });
  const q = sel => p.evaluate(s => { const r = document.getElementById('real-predictor')?.shadowRoot; const el = r && r.querySelector(s); return el ? el.outerHTML : null; }, sel);
  const qa = sel => p.evaluate(s => { const r = document.getElementById('real-predictor')?.shadowRoot; return r ? [...r.querySelectorAll(s)].map(e => e.outerHTML) : []; }, sel);
  // (the panel redraws under a handle — a list drawn whole once its combos are worked out, 1.67.0 (m1): a handle gone from the page is
  //  looked up again, and at the last the element is clicked in the page itself)
  const click = async sel => {
    for (let i = 0; i < 3; i++) {
      const h = (await p.evaluateHandle(s => document.getElementById('real-predictor')?.shadowRoot?.querySelector(s) || null, sel)).asElement(); if (!h) return false;
      try { await h.click(); return true; } catch (e) { if (!/detached|not clickable|no longer attached/i.test(String(e && e.message))) throw e; await sleep(150); }
    }
    return p.evaluate(s => { const e = document.getElementById('real-predictor')?.shadowRoot?.querySelector(s); if (!e) return false; e.click(); return true; }, sel);
  };
  const rec = (sport, id) => p.evaluate(k => window.__store[k] || null, `pred:${sport}:${id}`);
  const until = async (f, ms = 90000) => { const t0 = Date.now(); while (Date.now() - t0 < ms) { if (await f()) return true; await sleep(150); } return false; };
  const gameOf = path => +((/^\/games\/(\d+)\//.exec(path) || [])[1] || 0);
  const txt = h => String(h || '').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ');

  await p.goto('https://www.realapp.com/IndCleGame1');
  check('the panel is up on IND @ CLE (automatic readings off: nothing read by itself)', await until(async () => !!(await q('[data-act="pickHead"]')), 30000) && !(await rec('nba', 77)));
  // 1) the picker: NBA's day list
  await click('[data-act="pickHead"]');
  check('🎯 opens the picker on the sport on screen (NBA) and Real\'s day list', await until(async () => /Pick games to read/.test(await look()) && !!(await q('[data-act="pickTog"][data-k="nba:78"]')), 20000), (await look()).slice(0, 200));
  check('…the day list read once, with GET', dayReads.nba === 1, dayReads);
  await click('[data-act="pickTog"][data-k="nba:78"]'); await sleep(200);
  await click('[data-act="pickTog"][data-k="nba:79"]'); await sleep(200);
  const one = await look();
  check('picking BOS @ DAL and LAL @ NOP: "Picked · 2", what reading them comes to, "Read them" still waits for… no — two is enough', /Picked · 2/.test(one) && /About \$\d+\.\d\d to read the 2 not read yet/.test(one) && !(await q('[data-act="pickRead"][disabled]')), one.match(/Picked.{0,160}/)?.[0]);
  // 2) the NHL's: a finished game can't be picked
  if (!(await q('[data-act="pickSport"][data-s="nhl"]'))) { await click('[data-act="pickMore"]'); await sleep(200); } // (1.70.7 F18: a sport out of season or with no games that day is behind "＋ N more")
  await click('[data-act="pickSport"][data-s="nhl"]');
  check('NHL: its day list loads; the finished game says so and has no ＋', await until(async () => !!(await q('[data-act="pickTog"][data-k="nhl:701"]')), 20000) && !(await q('[data-act="pickTog"][data-k="nhl:702"]')) && /NYR @ \w?NJD\s*(?:\d{1,2}:\d\d [AP]M\s*)?final/.test(await look()) /* (1.82.0, the look: each side with its badge — the letter in it —, its start over "final") */, (await look()).match(/NYR @ NJD.{0,30}/)?.[0]);
  await click('[data-act="pickTog"][data-k="nhl:701"]'); await sleep(200);
  check('…BOS @ TOR picked: three games across two sports', /Picked · 3/.test(await look()) && /NHL ·[^·]*·?\s*BOS @ TOR/.test(await look()), (await look()).match(/Picked.{0,240}/)?.[0]);
  // 3) Read them
  await click('[data-act="pickRead"]'); await sleep(500);
  const list0 = await look();
  check('"Read them": the list\'s view — 3 games · NBA, NHL — its progress and Stop', /Your games · 3 games · NBA, NHL/.test(list0) && !!(await q('.working [data-act="multiStop"]')), list0.slice(0, 240));
  const saved = await p.evaluate(() => window.__store.multi);
  check('…the list saved in storage (three games, their sports and ids — nothing of Real\'s odds)', saved && saved.sets && saved.sets.length === 1 && saved.sets[0].games.map(g => g.key).join(',') === 'nba:78,nba:79,nhl:701' && !/Spread|overUnder|Moneyline/i.test(JSON.stringify(saved)), saved && saved.sets && saved.sets[0].games.map(g => g.key));
  const allRead = await until(async () => !!(await rec('nba', 78)) && !!(await rec('nba', 79)) && !!(await rec('nhl', 701)), 150000);
  check('each game read in full and saved as its pre-game reading', allRead, await p.evaluate(() => Object.keys(window.__store).filter(k => /^pred:/.test(k))));
  const r78 = await rec('nba', 78), r701 = await rec('nhl', 701);
  check('…marked as read for your list (auto: "pick"), pre-game, in its own names', r78 && r78.auto === 'pick' && r78.kind === 'pre' && r78.label === 'BOS @ DAL' && r701 && r701.auto === 'pick' && r701.label === 'BOS @ TOR', r78 && { auto: r78.auto, kind: r78.kind, label: r78.label });
  const span = id => { const ts = reads.filter(x => gameOf(x.path) === id).map(x => x.t); return ts.length ? [Math.min(...ts), Math.max(...ts)] : null; };
  const s78 = span(78), s79 = span(79), s701 = span(701);
  // (1.67.0 (a): a list's games are read side by side — up to 4 at once; before it one at a time, in the list's order)
  check('…all at once (1.67.0 (a)): the three games gathered side by side — each begun before the first was done', s78 && s79 && s701 && s79[0] < s78[1] && s701[0] < s78[1], { s78, s79, s701 });
  const gm = await p.evaluate(() => window.__gm), mf = await p.evaluate(() => window.__maxFlight);
  check('…two Claude calls a game (the reading, the picks), each told by its game — at most 4 at once', gm.length === 6 && gm.every(x => x.game) && ['BOS @ DAL', 'LAL @ NOP', 'BOS @ TOR'].every(n => gm.filter(x => x.game === n).length === 2) && mf >= 1 && mf <= 4, { gm: gm.map(x => x.game), mf });
  check('…the game on screen only looked at (its own score — never gathered, never sent to Claude), the finished game never read', reads.filter(x => gameOf(x.path) === 77).every(x => /\/light$/.test(x.path)) && !gm.some(x => /IND|CLE/.test(x.game || '')) && !span(702), { s77: reads.filter(x => gameOf(x.path) === 77).map(x => x.path), s702: span(702) });
  // 4) the list's view
  await until(async () => !(await q('.working')) && /Best team picks across the games/.test(await look()), 20000);
  const list = await look();
  check('each game with its winner and projected score — basketball\'s in whole points, hockey\'s to a tenth (2.6-3.4, never "3-3")', /BOS @ \w?DAL.*DAL[^@]*74%.*BOS 104[-–]114 DAL/.test(list) && /LAL @ \w?NOP.*NOP[^@]*70%.*LAL 108[-–]116 NOP/.test(list) && /BOS @ \w?TOR.*TOR[^@]*62%.*BOS 2\.6[-–]3\.4 TOR/.test(list) /* (1.70.7 F4: "proj. BOS 104–114 DAL", the projected score never in the live score's form; 1.82.0: \w? — a side's badge has its letter in it) */, list.slice(0, 400));
  const best = txt(await q('.best'));
  check('"Best team picks across the games": team picks from all three games', /BOS @ DAL ·/.test(best) && /LAL @ NOP ·/.test(best) && /BOS @ TOR ·/.test(best), best.slice(0, 400));
  if (/data-act="multiAlt"/.test(await p.evaluate(() => document.getElementById('real-predictor').shadowRoot.innerHTML))) check('…(1.53) player props among the legs where they are at your bar, the alt lines in a fold of their own (▸ Alt lines)', (r78.pred.player_props || []).length === 1 && !/· alt\b/.test(best), (r78.pred.player_props || []).length);
  else check('…never a player prop, though each reading has one (Irving, Williamson, Matthews)', !/Irving|Williamson|Matthews/.test(list) && (r78.pred.player_props || []).length === 1, (r78.pred.player_props || []).length);
  const cards = await qa('.best.sgp');
  check('"Combos across the games": at least one combo of 2+ legs across 2+ games, its chance in %', /Combos across the games/.test(list) && cards.length >= 1 && cards.every(c => /(\d) legs/.test(txt(c)) && /together /.test(txt(c)) && /<b class="g-[a-f] conf lkc"[^>]*>\d+<small[^>]*>%<\/small><\/b>/.test(c.slice(0, c.indexOf('class="row'))) /* (1.82.0, the look: the chance at the right of the heading, a ring beside it) */ && /· [23] games/.test(txt(c))), cards.map(c => txt(c).slice(0, 120)));
  const legsOk = cards.every(c => { const t = txt(c); return [...t.matchAll(/(BOS @ DAL|LAL @ NOP|BOS @ TOR) ·/g)].length >= 2; });
  check('…each combo\'s legs named by their own games', legsOk);
  check('…no odds, no NaN or undefined anywhere on it', !/NaN|undefined|\[object|Infinity|moneyline odds|\+150|-180/.test(list));
  // 5) Copy legs
  await click('.best.sgp [data-act="multiCopy"]'); await sleep(300);
  const clip = await p.evaluate(() => window.__clip);
  check('Copy legs: the combo\'s legs, each with its game, to paste — "Copied ✓"', clip.length === 1 && /^Your games — \d legs across [23] games, together \d+% as read before each game \(no odds\)/.test(clip[0]) && /\n1\. (BOS @ DAL|LAL @ NOP|BOS @ TOR) — /.test(clip[0]) && /Copied ✓/.test(await look()), clip[0]);
  // 6) a reload keeps the list; 🎯 shows it among the lists
  await p.reload(); await until(async () => !!(await q('[data-act="pickHead"]')), 30000); await sleep(500);
  await click('[data-act="pickHead"]');
  check('after a reload: 🎯 opens on "Your lists" — your list by its name ("… · NBA, NHL · 3 games", 1.67.0 (a); 1.70.7 F28: the space before "·" is a no-break one, so the dot never starts a line)', await until(async () => !!(await q('[data-act="multiOpen"]')), 15000) && /NBA, NHL ?(?:&nbsp;|\u00a0)?\s?3 games ·/.test(txt(await q('.lbl:has(> [data-act="multiOpen"])'))) /* (1.82.0, the look: the count first on the line under the name) */ && /Your lists/.test(await look()), txt(await q('.lbl:has(> [data-act="multiOpen"])')));
  await click('[data-act="multiOpen"]'); await sleep(400);
  await until(async () => (await qa('.best.sgp')).length === cards.length, 15000); // (its rows and best picks first, "Working out the combos…", then the list whole — 1.67.0 (m1))
  check('…opened, its games read and its combos there again, nothing read anew', /Your games · 3 games/.test(await look()) && (await qa('.best.sgp')).length === cards.length && (await p.evaluate(() => window.__gm.length)) === 6, (await qa('.best.sgp')).length);
  // 7) Delete list: the readings stay
  await click('[data-act="multiMenu"]'); await sleep(300); // (1.70.7 F17: Delete list is in the list's "⋯ List" fold)
  await click('[data-act="multiDel"]'); await sleep(400);
  const after = await p.evaluate(() => ({ sets: (window.__store.multi && window.__store.multi.sets || []).length, preds: Object.keys(window.__store).filter(k => /^pred:/.test(k)).length }));
  check('Delete list: the list is forgotten, the three readings stay', after.sets === 0 && after.preds === 3 && !/Your games ·/.test(await look()), after);
  const gm2 = await p.evaluate(() => window.__gm);
  console.log(`Claude calls: ${gm2.length} · Real methods: ${[...methods].join(',')} · non-GET: ${[...methods].filter(m => m !== 'GET').length}`);
  check('only GETs went to Real', [...methods].every(m => m === 'GET'), [...methods]);
  check('only POSTs to Anthropic went anywhere else', gm2.length > 0 && gm2.every(x => x.method === 'POST' && x.url.startsWith('https://api.anthropic.com/')), [...new Set(gm2.map(x => `${x.method} ${x.url}`))]);
  console.log('errors ' + JSON.stringify(errs));
  console.log(`${checks} checks, ${wrong} wrong`);
  await b.close();
  if (wrong || errs.length) process.exitCode = 1;
})();
