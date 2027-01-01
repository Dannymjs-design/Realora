// 1.29.1, in a browser: moving along the gauge. The user, watching a basketball game on 1.29: "I see you added a bar for the live
// projection can we have a hover feature?" — "i was thinking of a moving through the bar type of hover". A live NBA reading (IND @ CLE,
// 2nd quarter) — and "when scrolling through the bar with the cursor it should show like alt line for that pick then the rest of the info
// on that card can stay": the real mouse moving along a live line's gauge reads an alt line for the pick there ("Alt line Over 8.5": what
// it needs from now, the projection and the range against it, safer or harder than the pick's own line, then now / the time left / the
// clock as before), a marker where that line sits; higher lines need more; the pick's own tick reads its own line; never a %; its clock
// runs with Real's; leaving hides it; the "likely …" words show the line as a whole; a click pins it on its line through a live re-draw,
// a click elsewhere lets it go; a finger drags along it; no native titles doubling it; only GETs to Real.
//   node tests/hover.js   (SHOT=<file.png> saves a screenshot of the card; RP_FILE=<another copy of the script>)
// (1.69.0 h1, the watch of DSU @ WIS: the cards said "19:25.0 left" where the tiles said "19:25 left" — the old tenths on every card clock were the defect; every clock is now Real's form: whole seconds, tenths in the last minute)
const puppeteer = require('puppeteer');
const fs = require('fs');
const script = fs.readFileSync(process.env.RP_FILE || require('path').join(__dirname, '..', 'real-predictor.user.js'), 'utf8').replace('saver: true }', 'saver: false, onStats: false }').replace('const GAME_VIEW = false;', 'const GAME_VIEW = true;')
  .replace('}, 36000);', '}, 4000);').replace('Date.now() - lastLiveCheck < 69000', 'Date.now() - lastLiveCheck < 3000').replace('Date.now() - lastAutoRun < 180000', 'Date.now() - lastAutoRun < 3000').replace("attachShadow({ mode: 'closed' })", "attachShadow({ mode: 'open' })").replace('const CLOCK_READ_MS = 9000;', 'const CLOCK_READ_MS = 1500;');
const clock = { running: false, at: 0, left: 0 };
const players = [['Pascal', 'Siakam', 1, 24, 7, 3.9, 1.6], ['Tyrese', 'Haliburton', 1, 19, 4, 9.1, 2.9], ['Myles', 'Turner', 1, 15, 7.2, 1.5, 1.8], ['Andrew', 'Nembhard', 1, 11, 3.1, 4.6, 1.1], ['Obi', 'Toppin', 1, 9.5, 4.1, 1.2, 0.9],
  ['Jarrett', 'Allen', 2, 13.6, 10.2, 1.8, 0], ['Donovan', 'Mitchell', 2, 26.5, 4.5, 5.2, 3.3], ['Darius', 'Garland', 2, 20.1, 2.9, 6.8, 2.4], ['Evan', 'Mobley', 2, 18.4, 9.1, 3.2, 0.9], ['Max', 'Strus', 2, 10.2, 4, 2.6, 2.1]];
const read = { summary: 'CLE by 6.', winner: { team: 'Cleveland Cavaliers', win_probability: 70, projected_score: 'IND 108.4 - CLE 114.2' }, projected_points: { away: 108.4, home: 114.2 },
  period_points: [{ period: 'Q1', away: 27, home: 29 }, { period: 'Q2', away: 27.5, home: 28.5 }, { period: 'Q3', away: 27, home: 28.5 }, { period: 'Q4', away: 26.9, home: 28.2 }],
  team_stats: [{ team: 'IND', stat: 'threes', value: 12.4, low: 8, high: 17 }, { team: 'CLE', stat: 'threes', value: 13.1, low: 9, high: 18 }, { team: 'IND', stat: 'rebounds', value: 42, low: 35, high: 50 }, { team: 'CLE', stat: 'rebounds', value: 45.5, low: 38, high: 53 },
    { team: 'IND', stat: 'assists', value: 27, low: 21, high: 33 }, { team: 'CLE', stat: 'assists', value: 25.5, low: 20, high: 31 }, { team: 'IND', stat: 'turnovers', value: 13, low: 9, high: 18 }, { team: 'CLE', stat: 'turnovers', value: 12.4, low: 8, high: 17 }],
  team_picks: [{ market: 'Spread', pick: 'CLE -5.5', confidence: 68, team: 'CLE', counts: 'score', reason: 'r', against: 'a', risk: 'PACE & EFFICIENCY: IND runs', risk_clear: 70 }],
  player_props: [], player_projections: players.map(([f, l, tm, pts, reb, ast, th]) => ({ player: `${f} ${l}`, team: tm === 1 ? 'IND' : 'CLE', stats: [{ stat: 'MIN', value: 32 }, { stat: 'PTS', value: pts, low: pts * 0.6, high: pts * 1.4 }, { stat: 'REB', value: reb, low: reb * 0.5, high: reb * 1.6 }, { stat: 'AST', value: ast, low: ast * 0.4, high: ast * 1.7 }, { stat: '3FG', value: th, low: 0, high: th * 2 + 1 }] })),
  key_factors: ['k'], risks: ['r'], poll_picks: [], market_reads: [] };
const T = { 1: { id: 1, key: 'IND', name: 'Pacers' }, 2: { id: 2, key: 'CLE', name: 'Cavaliers' } };
const game = { id: 77, sport: 'nba', season: 2026, status: 'inprogress', awayTeamId: 1, homeTeamId: 2, awayTeam: T[1], homeTeam: T[2], dateTime: new Date(Date.now() - 50 * 60000).toISOString(), period: 2, periodName: '2nd', timeRemainingMinutes: 10, timeRemainingSeconds: 32, awayTeamScore: 22, homeTeamScore: 33, isClosed: false, gameEndDateTime: null };
const sv = o => Object.entries(o).map(([label, value]) => ({ label, value }));
let late = false; // (1.79.0: the last seconds of a level game — each player two short of his number)
const stats = () => ({ playerBoxScores: players.map(([f, l, tm, pts, reb, ast], i) => ({ teamId: tm, playerId: 10 + i, player: { firstName: f, lastName: l }, statValues: sv({ min: late ? 48 : 13, pts: late ? Math.max(0, Math.round(pts) - 2) : Math.round(pts / 3), reb: Math.round(reb / 3), ast: Math.round(ast / 3), '3fg': '1/3', stl: 0, blk: 0 }) })),
  gameBoxScore: { periods: [{ label: '1st', awayTeamScore: 20, homeTeamScore: 31 }], teamBoxScores: [{ teamId: 1, statValues: sv({ '3fg': '3/11', reb: 13, ast: 6, to: 4, fts: '3/4' }) }, { teamId: 2, statValues: sv({ '3fg': '5/12', reb: 17, ast: 9, to: 3, fts: '4/5' }) }] } });
const page = `<!doctype html><html><head><title>Pacers vs Cavaliers | Real Sports App</title></head><body style="background:#000;color:#ddd"><h1>Game</h1><script>
const appFetch=window.fetch; setTimeout(()=>appFetch('https://web.realapp.com/games/77/sport/nba/feed',{headers:{'real-request-token':'t'+Date.now()}}),300); setInterval(()=>appFetch('https://web.realapp.com/livefeed/all/feed',{headers:{'real-request-token':'t'+Date.now()}}),2000);</script></body></html>`;
let checks = 0, wrong = 0;
const check = (what, ok, got) => { checks++; if (!ok) wrong++; console.log(`${ok ? 'ok   ' : 'WRONG'} ${what}${got !== undefined ? ` → ${typeof got === 'string' ? got : JSON.stringify(got)}` : ''}`); };
const sleep = ms => new Promise(r => setTimeout(r, ms));
(async () => {
  const b = await puppeteer.launch({ args: ['--no-sandbox'] });
  const p = await b.newPage(); await p.setViewport({ width: 1400, height: 1300, hasTouch: true });
  const errs = [], methods = new Set();
  p.on('pageerror', e => errs.push(String(e)));
  await p.setRequestInterception(true);
  p.on('request', async r => { const u = r.url();
    if (u.startsWith('https://www.realapp.com/')) return r.respond({ contentType: 'text/html', body: page });
    if (u.startsWith('https://web.realapp.com/')) { const cors = { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*' };
      if (r.method() === 'OPTIONS') return r.respond({ status: 204, headers: cors, body: '' }); methods.add(r.method());
      const path = u.split('?')[0]; let body = {};
      if (/\/games\/77\/sport\/nba\/light$/.test(path)) { if (clock.running) { const l = Math.max(0, clock.left - (Date.now() - clock.at) / 1000); Object.assign(game, { timeRemainingMinutes: Math.floor(l / 60), timeRemainingSeconds: Math.floor(l % 60) }); } body = { game }; }
      else if (/\/games\/77\/sport\/nba\/stats$/.test(path)) body = stats();
      else if (/\/games\/77\/sport\/nba\/players$/.test(path)) body = { players: players.map(([f, l, tm], i) => ({ id: 10 + i, teamId: tm, firstName: f, lastName: l, position: 'F', team: T[tm] })) };
      return r.respond({ contentType: 'application/json', headers: cors, body: JSON.stringify(body) }); }
    return r.continue(); });
  await p.evaluateOnNewDocument(`window.__store={"settings":{"apiKey":"sk-ant-test","model":"claude-sonnet-5-5","auto":true,"dailyBudget":30,"open":true,"pinned":true,"minConf":60,"totalsHigh":false,"liveBoard":false}};
    window.GM_getValue=k=>window.__store[k]===undefined?undefined:JSON.parse(JSON.stringify(window.__store[k])); window.GM_setValue=(k,v)=>{window.__store[k]=JSON.parse(JSON.stringify(v))}; window.GM_deleteValue=k=>{delete window.__store[k]};
    window.unsafeWindow=window; window.GM_listValues=()=>Object.keys(window.__store); window.GM_setClipboard=()=>{}; window.GM_info={script:{version:'1.28.0'}}; window.__calls=0;
    window.GM_xmlhttpRequest=o=>{if(['api-web.nhle.com','site.api.espn.com','cdn.nba.com'].some(h=>String(o.url).startsWith('https://'+h+'/'))){setTimeout(()=>o.onerror&&o.onerror({status:0}),5);return {abort(){}};} /* 1.29: the outside scoreboards (the live clock) answer nothing here */ window.__calls++; setTimeout(()=>o.onload({status:200,responseText:JSON.stringify({stop_reason:'end_turn',usage:{input_tokens:20000,output_tokens:5000},content:[{type:'text',text:JSON.stringify(READ)}]})}),800)};`.replace('READ', JSON.stringify(read)));
  await p.evaluateOnNewDocument(script);
  const root = 'document.getElementById("real-predictor").shadowRoot';
  const html = () => p.evaluate(() => document.getElementById('real-predictor')?.shadowRoot?.innerHTML || '');
  const tab = k => p.evaluate(k => { const x = document.getElementById('real-predictor').shadowRoot.querySelector(`button[data-tab="${k}"]`); if (x) x.click(); return !!x; }, k);
  const genRows = () => p.evaluate(() => [...document.getElementById('real-predictor').shadowRoot.querySelectorAll('.row')].filter(r => [...r.querySelectorAll(':scope > .pick .badge2')].some(x => /panel's line/.test(x.textContent))).map(r => r.textContent.replace(/\s+/g, ' ')));
  await p.goto('https://www.realapp.com/IndCleGame1');
  { const t0 = Date.now(); while (Date.now() - t0 < 120000) { const saved = await p.evaluate(() => !!window.__store['pred:nba:77:live'] || !!window.__store['pred:nba:77']); if (saved) break; await sleep(500); } }
  await sleep(1500);
  const saved = await p.evaluate(() => window.__store['pred:nba:77:live'] || window.__store['pred:nba:77']);
  check('…in-game, every team line starts from what was there at the reading (at0 from Real\'s live team box) and lies above it', (saved?.gen?.team || []).filter(t => t.counts && t.counts !== 'score').every(t => Number.isFinite(+t.at0) && +String(t.pick).split(' ')[1] > +t.at0), (saved?.gen?.team || []).filter(t => t.counts !== 'score').map(t => `${t.market} ${t.pick} from ${t.at0}`).slice(0, 4));
  check('the reading is saved', !!saved);
  await tab('team'); await sleep(500);
  Object.assign(clock, { running: true, at: Date.now(), left: game.timeRemainingMinutes * 60 + game.timeRemainingSeconds }); await sleep(4500); // (Real's clock runs: the lines tick)
  const R = () => document.getElementById('real-predictor').shadowRoot;
  const box = sel => p.evaluate((sel) => { const r = document.getElementById('real-predictor').shadowRoot, el = [...r.querySelectorAll(sel)].find(e => { const b = e.getBoundingClientRect(); return b.width > 0 && b.top > 0 && b.bottom < innerHeight; }); if (!el) return null; el.scrollIntoView({ block: 'center' }); const b = el.getBoundingClientRect(); return { x: b.left + b.width / 2, y: b.top + b.height / 2, w: b.width, h: b.height }; }, sel);
  const card = () => p.evaluate(() => { const el = document.getElementById('real-predictor').shadowRoot.querySelector('.lgpop'); if (!el) return null; const cs = getComputedStyle(el), b = el.getBoundingClientRect(); return { shown: cs.display !== 'none' && b.width > 0, txt: [...el.children].map(x => [...x.childNodes].map(c => c.textContent).join(' ')).join(' · ').replace(/\s+/g, ' ').trim(), html: el.innerHTML, top: b.top, left: b.left, w: b.width, h: b.height }; });
  const titles = await p.evaluate(() => { const r = document.getElementById('real-predictor').shadowRoot; return [...r.querySelectorAll('.lg[title], .lb[title]')].length; });
  check('the gauges and their "likely …" words carry no native title (the card says it; no tooltip doubling it)', titles === 0, titles);
  // a live count line with a line on it (an Over): its gauge, the tick's and the dot's x on screen
  const gauge = () => p.evaluate(() => { const r = document.getElementById('real-predictor').shadowRoot;
    const all = [...r.querySelectorAll('.lg[data-t="1"]')].filter(e => e.dataset.k === 'count' && e.dataset.l !== '' && e.dataset.dr !== 'under' && e.querySelector('.lgt')), el = all.find(e => e.dataset.l === '10.5') || all[0]; // (1.51: every line drawn — the pick's own Over 10.5, not the first count line on the tab)
    if (!el) return null; el.scrollIntoView({ block: 'center' }); const b = el.getBoundingClientRect(), at = s => { const x = el.querySelector(s); if (!x) return null; const q = x.getBoundingClientRect(); return q.left + (s === '.lgd' ? q.width / 2 : 0); };
    return { x: b.left, y: b.top + 6, w: b.width, h: b.height, cy: b.top + b.height / 2, tick: at('.lgt'), dot: at('.lgd'), line: +el.dataset.l, have: +el.dataset.h, a: +el.dataset.a, z: +el.dataset.z }; });
  const mark = () => p.evaluate(() => { const r = document.getElementById('real-predictor').shadowRoot, m = r.querySelectorAll('.lgx'); if (m.length !== 1) return { n: m.length }; const b = m[0].getBoundingClientRect(); return { n: 1, x: b.left }; });
  const g0 = await gauge();
  check('a live count line with a gauge and its line is on the Team picks tab', !!g0 && g0.w > 100 && Number.isFinite(g0.tick), g0);
  await p.mouse.move(5, 5); await sleep(200);
  const xAt = v => g0.x + ((v - g0.a) / (g0.z - g0.a)) * g0.w;
  const head = t => (t.match(/(?:Alt line|This line|Your pick's line) (?:Over|Under) ([−+]?[\d.]+)/) || [])[1];
  // (1.70.7 F36: "This line" on the card — "Alt line" before; read either)
  // a lower alt line (left of the pick's tick by more than the snap): safer for an Over
  const vLo = Math.max(g0.have + 1, g0.a + 0.6), lo = Math.min(xAt(vLo), g0.tick - 12);
  await p.mouse.move(lo, g0.y, { steps: 4 }); await sleep(400);
  const c1 = await card(), m1 = await mark();
  check('moving onto the bar shows an alt line for the pick there ("Alt line Over N.5"), what it needs from now with the time left, the projection against it, the likely range against it, how it compares with the pick\'s own line — and the rest as before (now, the time left, the clock)',
    !!c1 && c1.shown && /(?:Alt|This) line Over \d+\.5/.test(c1.txt) /* (1.70.7 F36: "This line", "Alt line" before) */ && /From now (needs \d+ more|already past it) · \d+:\d\d(?:\.\d)? left/.test(c1.txt) && /On track for [\d.]+ — ([\d.]+ (past|short of) it|right on it)/.test(c1.txt) && /Likely .+ — .+ \(8 times in 10\)/.test(c1.txt) && /Your pick Over 10\.5 — this line is [\d.]+ lower: safer/.test(c1.txt) && /Now .+ left · clock (running|stopped) · /.test(c1.txt) && /not priced, not one of the reading's picks/.test(c1.txt), c1 && c1.txt);
  check('…the alt line is a half-point line under the pointer, with a marker on the bar where that line sits', !!head(c1.txt) && /\.5$/.test(head(c1.txt)) && m1.n === 1 && Math.abs(m1.x - xAt(+head(c1.txt))) < 3, { alt: head(c1.txt), m1, at: head(c1.txt) && xAt(+head(c1.txt)) });
  check('…never a % (1.22), never undefined / NaN', !!c1 && !/%/.test(c1.txt) && !/undefined|NaN|null|\[object/.test(c1.txt), c1 && c1.txt);
  check('…placed beside the bar, inside the window, centred near the marker', !!c1 && c1.top > 0 && c1.left >= 0 && c1.left + c1.w <= 1400 && Math.abs(c1.top - g0.cy) < 260 && Math.abs(c1.left + c1.w / 2 - m1.x) < c1.w, c1 && { top: c1.top, left: c1.left, w: c1.w, gauge: g0 });
  if (process.env.SHOT) { await p.screenshot({ path: process.env.SHOT }); console.log('screenshot', process.env.SHOT); }
  // a higher alt line: harder, needs more
  const hi = Math.min(g0.x + g0.w - 2, Math.max(g0.tick + 18, xAt(Math.ceil(g0.line) + 3)));
  await p.mouse.move(hi, g0.y, { steps: 6 }); await sleep(300);
  const c2 = await card(), m2 = await mark(), needN = t => +((t.match(/From now needs (\d+) more/) || [])[1] || 0);
  check('moving right along the bar reads higher alt lines, each needing more — and harder than the pick\'s own line', !!c2 && +head(c2.txt) > +head(c1.txt) && needN(c2.txt) > needN(c1.txt) && /this line is [\d.]+ higher: harder/.test(c2.txt), [head(c1.txt), head(c2.txt), c2 && c2.txt.slice(0, 200)]);
  check('…the marker moves to that line', m2.n === 1 && m2.x > m1.x && Math.abs(m2.x - xAt(+head(c2.txt))) < 3, { m2, at: xAt(+head(c2.txt)) });
  if (process.env.SHOT) { await p.screenshot({ path: process.env.SHOT.replace(/\.png$/, '-2.png') }); }
  await p.mouse.move(g0.tick + 2, g0.y, { steps: 3 }); await sleep(300);
  const c3 = await card();
  check('on the pick\'s own tick it reads the pick\'s own line', !!c3 && /Your pick's line Over 10\.5/.test(c3.txt) && !/Your pick Over/.test(c3.txt), c3 && c3.txt.slice(0, 200));
  await p.mouse.move(lo, g0.y, { steps: 3 }); await sleep(300);
  const c4a = await card(); await sleep(1600); const c4b = await card();
  const clk = t => (t.match(/(\d+:\d\d(?:\.\d)?) left/) || [])[1];
  check('…it runs with the clock as the line does (the time left moves while the pointer rests)', !!c4b && c4b.shown && !!clk(c4a.txt) && !!clk(c4b.txt) && clk(c4a.txt) !== clk(c4b.txt), [clk(c4a.txt), clk(c4b && c4b.txt)]);
  await p.mouse.move(lo, g0.y + 140, { steps: 3 }); await sleep(300);
  check('moving the pointer away hides the card and the marker', (await card())?.shown === false && (await mark()).n === 0, [(await card())?.shown, await mark()]);
  const lb = await box('.lb');
  if (lb) { await p.mouse.move(lb.x, lb.y, { steps: 3 }); await sleep(400); const c5 = await card(); check('hovering a line\'s "likely …" words shows the line as a whole (now, the projection against the line, the range, what it needs) and invites moving along the bar', !!c5 && c5.shown && /On track for/.test(c5.txt) && /Likely/.test(c5.txt) && /To come/.test(c5.txt) && /move along the bar/.test(c5.txt) && (await mark()).n === 0, c5 && c5.txt.slice(0, 120)); await p.mouse.move(5, 5, { steps: 3 }); await sleep(300); }
  await p.evaluate(() => document.addEventListener('pointerdown', e => { if (e.pointerType === 'touch') window.__pid = e.pointerId; }, true)); // (the touch's own pointer, for the events the browser sends it)
  const g1 = await gauge(), px = g1.x + ((g0.tick - g0.x) + 20);
  await p.mouse.move(px, g1.y, { steps: 3 }); await sleep(200);
  await p.mouse.click(px, g1.y); await sleep(300);
  const pinV = head((await card()).txt);
  await p.mouse.move(px + 300, g1.y + 200, { steps: 3 }); await sleep(300);
  let c6 = await card();
  check('a click pins the card on that alt line: it stays after the pointer leaves, on the same line, and says a tap elsewhere closes it', !!c6 && c6.shown && head(c6.txt) === pinV && /tap elsewhere to close/.test(c6.txt) && (await mark()).n === 1, [pinV, c6 && c6.txt.slice(-80)]);
  await p.evaluate(() => { const r = document.getElementById('real-predictor').shadowRoot; for (const e of r.querySelectorAll('.lg')) e.__old = 1; });
  { const t0 = Date.now(); while (Date.now() - t0 < 15000) { const re = await p.evaluate(() => [...document.getElementById('real-predictor').shadowRoot.querySelectorAll('.lg')].some(e => !e.__old)); if (re) break; await sleep(300); } }
  await sleep(500);
  const re = await p.evaluate(() => [...document.getElementById('real-predictor').shadowRoot.querySelectorAll('.lg')].every(e => !e.__old));
  c6 = await card();
  const mOn = await p.evaluate(() => { const r = document.getElementById('real-predictor').shadowRoot, m = r.querySelector('.lgx'); return !!m && !m.closest('.lg').__old; });
  check('…it follows its line through a live re-draw (the gauges drawn afresh; the card, its number and the marker on the new gauge)', re && !!c6 && c6.shown && head(c6.txt) === pinV && mOn, { redrawn: re, shown: c6 && c6.shown, v: c6 && head(c6.txt), pinV, mOn });
  await p.mouse.click(30, 1250); await sleep(300);
  check('a click elsewhere lets it go (the card and the marker)', (await card())?.shown === false && (await mark()).n === 0, [(await card())?.shown, await mark()]);
  // review fixes: a resting pointer's card through a re-draw — kept while the pointer is still on that pick's bar, gone once a re-draw
  // moved the bar from under it; a pinned card scrolled out of the panel; a touch the browser took for a scroll
  const redraw = async () => { await p.evaluate(() => { for (const e of document.getElementById('real-predictor').shadowRoot.querySelectorAll('.lg')) e.__old = 1; }); const t0 = Date.now(); while (Date.now() - t0 < 15000) { if (await p.evaluate(() => [...document.getElementById('real-predictor').shadowRoot.querySelectorAll('.lg')].some(e => !e.__old))) break; await sleep(300); } await sleep(500); };
  const lineAt = (x, y) => p.evaluate((x, y) => { const r = document.getElementById('real-predictor').shadowRoot, el = r.querySelector('.lgx')?.closest('.lg'); if (!el) return null; const b = el.getBoundingClientRect(), a = +el.dataset.a, z = +el.dataset.z, L = +el.dataset.l; // (the line popAlt reads at the pointer on this bar's own scale)
    const raw = a + Math.max(0, Math.min(1, (x - b.left) / b.width)) * (z - a), pxPer = b.width / (z - a), snap = Math.min(6 / pxPer, Number.isInteger(L * 2) && !Number.isInteger(L) ? 0.5 : 0.25);
    return Math.abs(L - raw) <= snap ? L : Math.max(0.5, Math.round(raw - 0.5) + 0.5); }, x, y);
  { const g = await gauge(), x = g.x + g.w * 0.3; await p.mouse.move(x, g.y, { steps: 3 }); await sleep(300);
    const before = await card();
    await p.evaluate(() => { const r = document.getElementById('real-predictor').shadowRoot, st = document.createElement('style'); st.id = '__narrow'; st.textContent = '.lg{max-width:170px !important}'; r.appendChild(st); }); // (the bar's scale under the resting pointer changes — as a re-draw's new range does)
    await redraw(); const after = await card(), want = await lineAt(x, g.y);
    check('an unpinned card stays through a live re-draw while the pointer still rests on that pick\'s bar — reading the line under the pointer on the new bar (review: it kept the old bar\'s value)', !!before && before.shown && !!after && after.shown && want != null && +head(after.txt) === want, [before && head(before.txt), after && after.shown, after && head(after.txt), want]);
    await p.evaluate(() => document.getElementById('real-predictor').shadowRoot.getElementById('__narrow')?.remove()); await p.mouse.move(x, g.y + 1, { steps: 1 }); await sleep(300);
    await p.evaluate(() => { const r = document.getElementById('real-predictor').shadowRoot, st = document.createElement('style'); st.id = '__shift'; st.textContent = '.lg{margin-left:160px !important}'; r.appendChild(st); });
    await redraw(); const moved = await card();
    check('…and goes once a re-draw moved the bar from under the resting pointer (review: it stayed, pointing at nothing)', !!moved && moved.shown === false && (await mark()).n === 0, [moved && moved.shown, await mark()]);
    await p.evaluate(() => document.getElementById('real-predictor').shadowRoot.getElementById('__shift')?.remove()); await p.mouse.move(5, 5, { steps: 2 }); await sleep(300); }
  { const g = await gauge(), x = g.x + g.w * 0.3; await p.mouse.click(x, g.y); await sleep(300);
    const pinned = await card();
    const sc = await p.evaluate(() => { const r = document.getElementById('real-predictor').shadowRoot, body = r.querySelector('.body'), el = r.querySelector('.lgx')?.closest('.lg'); if (!body || !el) return null; const b0 = body.getBoundingClientRect(), e0 = el.getBoundingClientRect(); body.scrollTop += (e0.bottom - b0.top) + 40; return { can: body.scrollHeight > body.clientHeight, top: body.scrollTop }; });
    await sleep(400); const out = await card();
    const vis = await p.evaluate(() => { const r = document.getElementById('real-predictor').shadowRoot, body = r.querySelector('.body'), el = r.querySelector('.lg[data-t="1"]'), b = body.getBoundingClientRect(); return [...r.querySelectorAll('.lg')].some(e => { const q = e.getBoundingClientRect(); return q.bottom < b.top; }); });
    check('a pinned card hides while its bar is scrolled out of the panel (review: it floated over the panel\'s head)', !!pinned && pinned.shown && !!sc && (!vis || (!!out && out.shown === false)), { pinned: pinned && pinned.shown, sc, vis, out: out && out.shown });
    await p.evaluate(() => { const r = document.getElementById('real-predictor').shadowRoot, el = r.querySelector('.lgx')?.closest('.lg'); if (el) el.scrollIntoView({ block: 'center' }); }); await sleep(400);
    const back = await card();
    check('…and shows again, on the same line, once it is scrolled back', !!back && back.shown && head(back.txt) === head(pinned.txt), [back && back.shown, back && head(back.txt), head(pinned.txt)]);
    await p.mouse.click(30, 1250); await sleep(300); }
  { const g = await gauge(), xp = g.x + g.w * 0.25; await p.mouse.click(xp, g.y); await sleep(300);
    const before = await card(); await p.mouse.move(5, 5, { steps: 2 }); await sleep(200);
    await p.touchscreen.touchStart(g.x + g.w * 0.7, g.y); await sleep(250);
    const on = await card();
    await p.evaluate(() => { const r = document.getElementById('real-predictor').shadowRoot, el = r.querySelector('.lgx')?.closest('.lg') || r.querySelector('.lg'); el.dispatchEvent(new PointerEvent('pointercancel', { bubbles: true, composed: true, pointerType: 'touch', pointerId: window.__pid })); });
    await sleep(200); const off = await card();
    await p.touchscreen.touchMove(g.x + g.w * 0.7, g.y + 300); await p.touchscreen.touchEnd(); await sleep(800); const after = await card();
    check('a touch the browser takes for a scroll (pointercancel) pins nothing new, and the card pinned before it comes back on its line (review: a swipe starting on a bar threw it away)', !!before && before.shown && !!on && on.shown && head(on.txt) !== head(before.txt) && !!off && off.shown && head(off.txt) === head(before.txt) && /tap elsewhere to close/.test(off.txt) && !!after && after.shown && head(after.txt) === head(before.txt), [before && head(before.txt), on && head(on.txt), off && off.shown && head(off.txt), after && after.shown && head(after.txt)]);
    await p.mouse.click(30, 1250); await sleep(300); }
  // a pinned card keeps the line it was pinned on when the bar's scale changes (review: the snap to the pick's own line was re-decided
  // in pixels at every re-draw's new scale, so a pin switched between "Your pick's line" and an alt line on its own)
  { const g = await gauge(); await p.mouse.click(g.tick + 4, g.y); await sleep(300);
    const own = await card();
    await p.evaluate(() => { const el = document.getElementById('real-predictor').shadowRoot.querySelector('.lgx')?.closest('.lg'); if (!el) return; const L = +el.dataset.l; el.dataset.a = String(L - 4); el.dataset.z = String(L + 4); });
    await sleep(400); const still = await card();
    check('a card pinned on the pick\'s own line stays on it when the bar\'s scale narrows', !!own && /Your pick's line/.test(own.txt) && !!still && still.shown && /Your pick's line/.test(still.txt) && !/Alt line|This line/.test(still.txt), [own && own.txt.slice(0, 60), still && still.txt.slice(0, 60)]);
    await p.mouse.click(30, 1250); await sleep(300); }
  // review round 3: a tap on a pinned card closes it and nothing beneath it acts; a drag whose lift lands outside the panel still ends
  { const g = await gauge(); await p.mouse.click(g.x + g.w * 0.4, g.y); await sleep(300);
    const c = await card(), st0 = await p.evaluate(() => { const r = document.getElementById('real-predictor').shadowRoot; return { open: r.querySelectorAll('.rkf.open, .rkf[open], .rkb:not([hidden])').length, tab: r.querySelector('button[data-tab].on, button[data-tab].act')?.dataset.tab || '' }; });
    const cx = c.left + c.w / 2, cy = c.top + 12;
    const hit = await p.evaluate((x, y) => { const e = document.getElementById('real-predictor').shadowRoot.elementFromPoint(x, y); return e ? (e.closest('.lgpop') ? 'card' : e.className || e.tagName) : null; }, cx, cy);
    await p.mouse.click(cx, cy); await sleep(300);
    const gone = await card(), st1 = await p.evaluate(() => { const r = document.getElementById('real-predictor').shadowRoot; return { open: r.querySelectorAll('.rkf.open, .rkf[open], .rkb:not([hidden])').length, tab: r.querySelector('button[data-tab].on, button[data-tab].act')?.dataset.tab || '' }; });
    check('a click on a pinned card closes it and nothing beneath it acts (review: it let clicks through to the fold, Refresh or another bar beneath) — the card itself takes no pointer events (review 4: a pinned card that did took the wheel and swipes)', !!c && c.shown && hit !== 'card' && !!gone && gone.shown === false && (await mark()).n === 0 && st1.open === st0.open && st1.tab === st0.tab, { hit, shown: gone && gone.shown, st0, st1 }); }
  { const g = await gauge(); await p.mouse.click(g.x + g.w * 0.4, g.y); await sleep(300);
    const c = await card(), look = await p.evaluate(() => { const el = document.getElementById('real-predictor').shadowRoot.querySelector('.lgpop'), cs = getComputedStyle(el); return { op: cs.opacity, f: cs.filter, pe: cs.pointerEvents }; });
    check('a pinned card is drawn whole — never faded or grey (review 4: it took the 📌 button\'s .pin style)', !!c && c.shown && look.op === '1' && look.f === 'none' && look.pe === 'none', look);
    { const fvn = await p.evaluate(() => getComputedStyle(document.getElementById('real-predictor').shadowRoot.querySelector('.lgpop')).fontVariantNumeric), tops = [], clks = [];
      await sleep(2500); // (1.66.1: the reads a click starts land sooner at the 120 ms gap and move what sits above the gauge a few px — measured once they have)
      for (let i = 0; i < 16; i++) { const cc = await card(); tops.push(cc && cc.shown ? Math.round(cc.top) : null); clks.push(cc && clk(cc.txt)); await sleep(200); }
      check('…its digits are all one width and it holds its place while the clock runs in it (review 6: the running clock re-wrapped it and it jumped by a line every second)', /tabular-nums/.test(fvn) && tops.every(t => t != null && t === tops[0]) && new Set(clks).size > 1, { fvn, tops, clks: [...new Set(clks)].slice(0, 4) }); }
    await p.mouse.move(c.left + c.w / 2, c.top + 20); await sleep(150);
    const sc0 = await p.evaluate(() => document.getElementById('real-predictor').shadowRoot.querySelector('.body').scrollTop);
    await p.mouse.wheel({ deltaY: 120 }); await sleep(250); await p.mouse.wheel({ deltaY: 120 }); await sleep(350);
    const sc1 = await p.evaluate(() => document.getElementById('real-predictor').shadowRoot.querySelector('.body').scrollTop), win = await p.evaluate(() => scrollY);
    check('…the wheel over a pinned card scrolls the panel, notch after notch (review 4: it stuck after one and scrolled Real\'s page)', sc1 >= sc0 + 200 && win === 0, { sc0, sc1, win });
    await p.mouse.click(30, 1250); await sleep(300);
    await p.evaluate(() => { document.getElementById('real-predictor').shadowRoot.querySelector('.body').scrollTop = 0; }); await sleep(300); }
  { const g = await gauge(); await p.touchscreen.tap(g.x + g.w * 0.4, g.y); await sleep(500);
    const c = await card(); await p.touchscreen.tap(c.left + c.w / 2, c.top + 14); await sleep(500);
    const after = await card();
    check('a finger: a tap pins the card, a tap on the card closes it, and pins nothing beneath it', !!c && c.shown && !!after && after.shown === false && (await mark()).n === 0, [c && c.shown, after && after.shown]); }
  { const g = await gauge(); await p.touchscreen.touchStart(g.x + g.w * 0.2, g.y); await sleep(250);
    const v1 = head((await card())?.txt || '');
    await p.evaluate(() => { const el = document.getElementById('real-predictor').shadowRoot.querySelector('.lgx')?.closest('.lg'); el.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, composed: true, pointerType: 'touch', pointerId: 4242, isPrimary: false, clientX: 20, clientY: 20 })); });
    await p.touchscreen.touchMove(g.x + g.w * 0.8, g.y); await sleep(300);
    const v2 = head((await card())?.txt || '');
    check('a second finger touching the panel leaves the first finger\'s drag going (review 4: it ended it)', v1 && v2 && +v2 > +v1, [v1, v2]);
    await p.touchscreen.touchEnd(); await sleep(800); await p.mouse.click(30, 1250); await sleep(300); }
  { const g = await gauge(); await p.touchscreen.touchStart(g.x + g.w * 0.3, g.y); await sleep(250);
    const on = await card();
    await p.evaluate(() => document.body.dispatchEvent(new PointerEvent('pointerup', { bubbles: true, composed: true, pointerType: 'touch', pointerId: window.__pid }))); await sleep(100); // (the lift heard outside the panel — a re-draw took the bar it started on)
    await p.evaluate(() => { const r = document.getElementById('real-predictor').shadowRoot, el = r.querySelector('.lg'); el.dispatchEvent(new PointerEvent('pointercancel', { bubbles: true, composed: true, pointerType: 'touch', pointerId: window.__pid })); }); await sleep(200);
    const kept = await card();
    check('a drag whose lift lands outside the panel still ends (review: the drag stayed on and a later scroll threw the pinned card away)', !!on && on.shown && !!kept && kept.shown && head(kept.txt) === head(on.txt) && /tap elsewhere to close/.test(kept.txt), [on && head(on.txt), kept && kept.shown, kept && head(kept.txt)]);
    await p.touchscreen.touchEnd(); await sleep(800); await p.mouse.click(30, 1250); await sleep(300); }
  // review 5: the card stays over the panel sideways; where it can't (a panel narrower than it), a click on the part over Real's page only
  // closes it — Real's page gets neither the click nor the press; a quick tap on the card just after pinning closes it too
  { const g = await gauge(); await p.mouse.click(g.x + 4, g.y); await sleep(300);
    const c = await card(), pr = await p.evaluate(() => { const b = document.getElementById('real-predictor').shadowRoot.querySelector('.card').getBoundingClientRect(); return { left: b.left, right: b.right }; });
    check('a card pinned at the left end of a bar stays over the panel (review 5: it hung past it over Real\'s page)', !!c && c.shown && c.left >= pr.left - 0.5 && c.left + c.w <= pr.right + 0.5, { c: c && { left: c.left, w: c.w }, pr });
    await p.mouse.click(30, 1250); await sleep(300); }
  { await p.evaluate(() => { const d = document.createElement('div'); d.id = '__catch'; d.style.cssText = 'position:fixed;inset:0;z-index:1'; window.__hits = 0; for (const t of ['click', 'mousedown', 'pointerdown']) d.addEventListener(t, () => { window.__hits++; }); document.body.appendChild(d);
      const st = document.createElement('style'); st.id = '__thin'; st.textContent = '.wrap{width:250px !important}'; document.getElementById('real-predictor').shadowRoot.appendChild(st); });
    await sleep(500); const g = await gauge(); await p.mouse.click(g.x + 4, g.y); await sleep(300);
    const c = await card(), pr = await p.evaluate(() => { const b = document.getElementById('real-predictor').shadowRoot.querySelector('.card').getBoundingClientRect(); return { left: b.left, top: b.top, bottom: b.bottom }; });
    const pt = c && c.left < pr.left - 6 ? { x: c.left + 3, y: c.top + Math.min(20, c.h / 2) } : null;
    await p.evaluate(() => { window.__hits = 0; }); if (pt) { await p.mouse.click(pt.x, pt.y); await sleep(300); }
    const hits = await p.evaluate(() => window.__hits), after = await card();
    check('a panel narrower than the card: a click on the part of the pinned card over Real\'s page closes it, and Real\'s page gets neither the click nor the press (review 5: it went through)', !!pt && hits === 0 && !!after && after.shown === false, { pt, hits, shown: after && after.shown, c: c && { left: c.left }, pr });
    await p.evaluate(() => { document.getElementById('__catch')?.remove(); document.getElementById('real-predictor').shadowRoot.getElementById('__thin')?.remove(); }); await sleep(500); }
  { const g = await gauge(); await p.evaluate(() => { const r = document.getElementById('real-predictor').shadowRoot, el = [...r.querySelectorAll('.lg[data-t="1"]')].find(e => e.dataset.k === 'count'), body = r.querySelector('.body'); body.scrollTop += el.getBoundingClientRect().top - body.getBoundingClientRect().top - 90; }); await sleep(400); // (1.70.7 F25: the tabs stay on top on a desktop too — the gauge brought clear of them, 90 px down, not 30)
    const g2 = await p.evaluate(() => { const el = [...document.getElementById('real-predictor').shadowRoot.querySelectorAll('.lg[data-t="1"]')].find(e => e.dataset.k === 'count'), b = el.getBoundingClientRect(); return { x: b.left, y: b.top + 6, w: b.width }; });
    await p.touchscreen.tap(g2.x + g2.w * 0.5, g2.y); await sleep(250);
    const c = await card(), spot = c && c.shown ? await p.evaluate(c => { const r = document.getElementById('real-predictor').shadowRoot; for (let y = c.top + 8; y < c.top + c.h - 4; y += 6) for (let x = c.left + 8; x < c.left + c.w - 4; x += 12) { const e = r.elementFromPoint(x, y); if (e && (e.closest('.rkh') || (e.closest('.lg') && e.closest('.lg').dataset.act === 'gz'))) return { x, y, what: e.closest('.rkh') ? 'fold' : 'bar' }; } return null; }, c) : null;
    const st0 = await p.evaluate(() => document.getElementById('real-predictor').shadowRoot.querySelectorAll('.rkf.open').length);
    if (spot) await p.touchscreen.tap(spot.x, spot.y); await sleep(500);
    const after = await card(), st1 = await p.evaluate(() => document.getElementById('real-predictor').shadowRoot.querySelectorAll('.rkf.open').length);
    check('a quick tap on the card just after a tap pinned it (well within 0.7 s) closes it — the fold or bar beneath it does nothing (review 5: it fell through for 700 ms)', !!c && c.shown && !!spot && !!after && after.shown === false && st1 === st0, { spot, shown: after && after.shown, st0, st1 });
    await p.mouse.click(30, 1250); await sleep(300); }
  { await p.setViewport({ width: 800, height: 400, hasTouch: true }); await sleep(600);
    const g = await p.evaluate(() => { const r = document.getElementById('real-predictor').shadowRoot, el = [...r.querySelectorAll('.lg[data-t="1"]')].find(e => e.dataset.k === 'count'); if (!el) return null; el.scrollIntoView({ block: 'center' }); const b = el.getBoundingClientRect(); return { x: b.left, y: b.top + 6, w: b.width, top: b.top, bottom: b.bottom }; });
    await sleep(300); await p.touchscreen.tap(g.x + g.w * 0.5, g.y); await sleep(600);
    const c = await card(), gb = await p.evaluate(() => { const el = document.getElementById('real-predictor').shadowRoot.querySelector('.lgx')?.closest('.lg'); if (!el) return null; const b = el.getBoundingClientRect(); return { top: b.top, bottom: b.bottom }; });
    check('a landscape phone (800×400): a tap on a bar in the middle of the panel shows its card, beside the bar — never over it (review 4: it covered the bar and the tap\'s own click closed it)', !!g && !!c && c.shown && !!gb && (c.top >= gb.bottom || c.top + c.h <= gb.top), { g, c: c && { shown: c.shown, top: c.top, h: c.h }, gb });
    await p.mouse.click(30, 390); await sleep(300); await p.setViewport({ width: 1400, height: 1300, hasTouch: true }); await sleep(600); }
  // a finger: a touch drags along the bar (pointer events of the touch kind), the card stays pinned after the finger lifts
  const g2 = await gauge(), t1 = g2.x + g2.w * 0.2, t2 = g2.x + g2.w * 0.8;
  await p.touchscreen.touchStart(t1, g2.y); await sleep(250);
  const v1 = head((await card())?.txt || '');
  await p.touchscreen.touchMove(t2, g2.y); await sleep(250);
  const v2 = head((await card())?.txt || '');
  await p.touchscreen.touchEnd(); await sleep(900);
  const c7 = await card();
  check('a finger on the bar reads that point, dragging it along reads further, and the card stays once the finger lifts', v1 != null && v2 != null && +v2 > +v1 && !!c7 && c7.shown && head(c7.txt) === v2 && /tap elsewhere to close/.test(c7.txt), { v1, v2, after: c7 && c7.shown && head(c7.txt) });
  await p.mouse.click(30, 1250); await sleep(300);
  clock.running = false;
  // 1.79.0 (its third review, C3-2): the last seconds of a level game on a phone — an overtime counted in a player's minutes, so no range and no
  // gauge: his readout's own words are the tap that opens the card (a phone has no hover, and "OT counted" was explained nowhere)
  { await p.evaluate(() => { const b = [...document.getElementById('real-predictor').shadowRoot.querySelectorAll('[data-act="hold"]')].find(x => /Hold/.test(x.textContent)); if (b) b.click(); }); await sleep(500); // (Hold: the reading of the 2nd quarter stays the one on screen)
    late = true; Object.assign(game, { period: 4, periodName: '4th', timeRemainingMinutes: 0, timeRemainingSeconds: 10, awayTeamScore: 108, homeTeamScore: 108 }); await tab('props');
    const nvAt = () => p.evaluate(() => { const r = document.getElementById('real-predictor').shadowRoot, el = [...r.querySelectorAll('.nv[data-act="gz"]')].find(e => e.getClientRects().length); if (!el) return null; el.scrollIntoView({ block: 'center' }); const q = el.getClientRects()[0], hit = (x, y) => { const e = r.elementFromPoint(x, y); return !!(e && e.closest('.nv') === el); }; return { t: el.innerText, x: q.left + q.width / 2, y: q.top + q.height / 2, h: q.height, hit: hit(q.left + q.width / 2, q.top + q.height / 2), title: el.hasAttribute('title'), gauge: !!el.parentElement.querySelector('.lg') }; });
    // (the merge) on a desktop the same words answer the mouse, as the gauge's do: the native title is gone from them, so the hover is all there is
    let m = null; for (const t0 = Date.now(); Date.now() - t0 < 60000 && !(m && /OT counted/.test(m.t)); await sleep(700)) { if (await p.evaluate(() => { const r = document.getElementById('real-predictor').shadowRoot, w = r.querySelector('.wrap'); if (w && w.classList.contains('shut')) r.querySelector('.head').click(); return true; })) m = await nvAt(); }
    if (m) { await p.mouse.move(m.x, m.y, { steps: 3 }); await sleep(400); const c = await card(); check('on a desktop hovering the readout of a line with no gauge opens its card, with no range and nothing about a bar', !!c && c.shown && /On track for/.test(c.txt) && /an overtime is counted in/.test(c.txt) && !/8 times in 10|move along the bar|undefined|NaN|%/.test(c.txt), c && c.txt);
      await p.mouse.move(m.x, m.y + 260, { steps: 3 }); await sleep(400); const c1 = await card(); check('…and off it the card goes', !!c1 && !c1.shown, c1 && c1.shown); } else check('on a desktop hovering the readout of a line with no gauge opens its card', false, m);
    await p.setViewport({ width: 390, height: 844, hasTouch: true }); await sleep(800); await tab('props');
    let n = null; for (const t0 = Date.now(); Date.now() - t0 < 60000 && !(n && /OT counted/.test(n.t)); await sleep(700)) { if (await p.evaluate(() => { const r = document.getElementById('real-predictor').shadowRoot, w = r.querySelector('.wrap'); if (w && w.classList.contains('shut')) r.querySelector('.head').click(); return true; })) n = await nvAt(); }
    check('a level game\'s last seconds: a readout with "OT counted" and no gauge under it can be tapped itself, 40 px tall on a phone, no native title doubling the card', !!n && /OT counted/.test(n.t) && !n.gauge && n.hit && n.h >= 40 && !n.title, n);
    if (n) { await p.touchscreen.tap(n.x, n.y); await sleep(500); const c = await card(); if (process.env.SHOT) await p.screenshot({ path: process.env.SHOT.replace(/\.png$/, '-ot.png') });
      check('…a tap on it opens the card: what he has, what he is on track for, and that an overtime is counted in — no range, nothing about a bar', !!c && c.shown && /On track for/.test(c.txt) && /an overtime is counted in/.test(c.txt) && /the chance of an overtime counted in them/.test(c.txt) && /tap elsewhere to close/.test(c.txt) && !/8 times in 10|move along the bar|undefined|NaN|%/.test(c.txt), c && c.txt);
      await sleep(4500); const c1 = await card(); check('…it stays through the live re-draws', !!c1 && c1.shown && /an overtime is counted in/.test(c1.txt), c1 && c1.shown);
      await p.touchscreen.tap(8, 8); await sleep(500); check('…and a tap elsewhere closes it', (await card())?.shown === false); } }
  console.log(`Claude calls: ${await p.evaluate(() => window.__calls)} · Real methods: ${[...methods].join(',')} · non-GET: ${[...methods].filter(m => m !== 'GET').length}`);
  check('only GETs went to Real', [...methods].every(m => m === 'GET'), [...methods]);
  console.log('errors ' + JSON.stringify(errs));
  console.log(`${checks} checks, ${wrong} wrong`);
  await b.close();
  if (wrong || errs.length) process.exitCode = 1;
})();
