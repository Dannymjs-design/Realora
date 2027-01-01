// 1.28 wave 3, in a browser: the panel's own lines. The user: "for the team picks page I want it to have generated lines that it would
// think the markets would have, based on the projected numbers from the team numbers page, and use the same format as the other picks …
// the same thing for player props". A live NBA reading (IND @ CLE, 2nd quarter) whose picks step gave one spread and no props: the Team
// picks and Props tabs show the panel's own lines after Claude's cards, each with its badge, drawn as Claude's cards are (the number in
// its grade's colour, the live line in words and numbers, its fold), "and N more" opening the rest; their live lines tick with Real's
// clock between reads; the reading is saved with them apart from Claude's picks (`gen`); only GETs go to Real, one call to Claude.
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
const stats = () => ({ playerBoxScores: players.map(([f, l, tm, pts, reb, ast], i) => ({ teamId: tm, playerId: 10 + i, player: { firstName: f, lastName: l }, statValues: sv({ min: 13, pts: Math.round(pts / 3), reb: Math.round(reb / 3), ast: Math.round(ast / 3), '3fg': '1/3', stl: 0, blk: 0 }) })),
  gameBoxScore: { periods: [{ label: '1st', awayTeamScore: 20, homeTeamScore: 31 }], teamBoxScores: [{ teamId: 1, statValues: sv({ '3fg': '3/11', reb: 13, ast: 6, to: 4, fts: '3/4' }) }, { teamId: 2, statValues: sv({ '3fg': '5/12', reb: 17, ast: 9, to: 3, fts: '4/5' }) }] } });
const page = `<!doctype html><html><head><title>Pacers vs Cavaliers | Real Sports App</title></head><body style="background:#000;color:#ddd"><h1>Game</h1><script>
const appFetch=window.fetch; setTimeout(()=>appFetch('https://web.realapp.com/games/77/sport/nba/feed',{headers:{'real-request-token':'t'+Date.now()}}),300); setInterval(()=>appFetch('https://web.realapp.com/livefeed/all/feed',{headers:{'real-request-token':'t'+Date.now()}}),2000);</script></body></html>`;
let checks = 0, wrong = 0;
const check = (what, ok, got) => { checks++; if (!ok) wrong++; console.log(`${ok ? 'ok   ' : 'WRONG'} ${what}${got !== undefined ? ` → ${typeof got === 'string' ? got : JSON.stringify(got)}` : ''}`); };
const sleep = ms => new Promise(r => setTimeout(r, ms));
(async () => {
  const b = await puppeteer.launch({ args: ['--no-sandbox'] });
  const p = await b.newPage(); await p.setViewport({ width: 1400, height: 1300 });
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
  await p.evaluateOnNewDocument(`window.__store={"settings":{"apiKey":"sk-ant-test","model":"claude-sonnet-5-5","auto":true,"dailyBudget":30,"open":true,"pinned":true,"minConf":60,"liveBoard":false}};
    window.GM_getValue=k=>window.__store[k]===undefined?undefined:JSON.parse(JSON.stringify(window.__store[k])); window.GM_setValue=(k,v)=>{window.__store[k]=JSON.parse(JSON.stringify(v))}; window.GM_deleteValue=k=>{delete window.__store[k]};
    window.unsafeWindow=window; window.GM_listValues=()=>Object.keys(window.__store); window.GM_setClipboard=()=>{}; window.GM_info={script:{version:'1.28.0'}}; window.__calls=0;
    window.GM_xmlhttpRequest=o=>{if(['api-web.nhle.com','site.api.espn.com','cdn.nba.com'].some(h=>String(o.url).startsWith('https://'+h+'/'))){setTimeout(()=>o.onerror&&o.onerror({status:0}),5);return {abort(){}};} /* 1.29: the outside scoreboards (the live clock) answer nothing here */ window.__calls++; setTimeout(()=>o.onload({status:200,responseText:JSON.stringify({stop_reason:'end_turn',usage:{input_tokens:20000,output_tokens:5000},content:[{type:'text',text:JSON.stringify(READ)}]})}),800)};`.replace('READ', JSON.stringify(read)));
  await p.evaluateOnNewDocument(require('./_n1790').nLeftSrc); await p.evaluateOnNewDocument(script); // (1.79.0 (R): the readout's clock is whole minutes from 5:00 up — read back to the second by nLeft, tests/_n1790.js)
  const root = 'document.getElementById("real-predictor").shadowRoot';
  const html = () => p.evaluate(() => document.getElementById('real-predictor')?.shadowRoot?.innerHTML || '');
  const tab = k => p.evaluate(k => { const x = document.getElementById('real-predictor').shadowRoot.querySelector(`button[data-tab="${k}"]`); if (x) x.click(); return !!x; }, k);
  const genRows = () => p.evaluate(() => [...document.getElementById('real-predictor').shadowRoot.querySelectorAll('.row[data-gen="1"]')].map(r => r.textContent.replace(/\s+/g, ' '))); // (1.34: merged with Claude's cards, no label — found by data-gen)
  await p.goto('https://www.realapp.com/IndCleGame1');
  { const t0 = Date.now(); while (Date.now() - t0 < 120000) { const saved = await p.evaluate(() => !!window.__store['pred:nba:77:live'] || !!window.__store['pred:nba:77']); if (saved) break; await sleep(500); } }
  await sleep(1500);
  const saved = await p.evaluate(() => window.__store['pred:nba:77:live'] || window.__store['pred:nba:77']);
  check('the reading is saved with the panel\'s own lines apart from Claude\'s picks (`gen`: team and props), Claude\'s spread its only team pick', !!saved?.gen && saved.gen.team.length >= 6 && saved.gen.props.length >= 12 && saved.pred.team_picks.length === 1 && !saved.pred.team_picks.some(t => t.gen) && !saved.pred.player_props.length, saved?.gen && { team: saved.gen.team.length, props: saved.gen.props.length });
  check('…in-game, every team line starts from what was there at the reading (at0 from Real\'s live team box) and lies above it', (saved?.gen?.team || []).filter(t => t.counts && t.counts !== 'score').every(t => Number.isFinite(+t.at0) && +String(t.pick).split(' ')[1] > +t.at0), (saved?.gen?.team || []).filter(t => t.counts !== 'score').map(t => `${t.market} ${t.pick} from ${t.at0}`).slice(0, 4));
  await tab('team'); await sleep(400);
  let h = await html(); const tr = await genRows();
  check('Team picks: Claude\'s spread and the lines from the reading\'s numbers on one list, sorted by what they are (1.34: no "panel\'s line" label, no section of their own), the number in its grade\'s colour', h.indexOf('CLE -5.5') > 0 && !/panel's (own )?line/i.test(h) && tr.length >= 6 && !/data-act="genall"/.test(h) && !/undefined|NaN|\[object Object\]|null%/.test(tr.join(' ')), tr.slice(0, 3)); // (1.51: every line — no cut at 12)
  check('…each live, in words and numbers (no "% to hit now")', tr.every(x => /Live: /.test(x)) && !tr.some(x => /\d+% (now|to hit)|~\d+% now/.test(x)), tr.map(x => (x.match(/Live: .{0,60}/) || [''])[0]).slice(0, 3));
  await tab('props'); await sleep(400);
  h = await html(); let pr = await genRows();
  const V153 = /data-act="lines"/.test(h); // (1.53: main lines by default, "Alt lines only" behind the switch)
  if (V153) {
    check('Props (1.53, main lines — the default): the panel\'s own lines at their main line only, never a safer one', pr.length >= 1 && pr.every(x => !/ · (?:alt|safer line)/.test(x)) /* (1.70.7 F36: "· safer line", "· alt" before) */ && !/data-act="genall"/.test(h) && !/undefined|NaN|\[object Object\]|null%/.test(pr.join(' ')), { rows: pr.length });
    await p.evaluate(() => document.getElementById('real-predictor').shadowRoot.querySelector('button[data-act="lines"][data-v="alt"]').click()); await sleep(400);
    const pa = await genRows();
    check('…"Alt lines only": the safer lines, and main and alt together every one of the panel\'s own lines at your bar (1.51: no "and N more")', pa.length >= 1 && pa.every(x => / · (?:alt|safer line)/.test(x)) && pr.length + pa.length >= 12 && !/undefined|NaN|\[object Object\]|null%/.test(pa.join(' ')), { main: pr.length, alt: pa.length });
    await p.evaluate(() => document.getElementById('real-predictor').shadowRoot.querySelector('button[data-act="lines"][data-v="main"]').click()); await sleep(400);
    h = await html(); pr = await genRows();
  } else check('Props: the panel\'s own lines for the players (Claude gave no props) — every one of them (1.51: no "and N more")', pr.length >= 12 && !/data-act="genall"/.test(h) && !/undefined|NaN|\[object Object\]|null%/.test(pr.join(' ')), { rows: pr.length });
  if (/data-act="genall" data-k="props"/.test(h)) {
    await p.evaluate(() => document.getElementById('real-predictor').shadowRoot.querySelector('button[data-act="genall"][data-k="props"]').click()); await sleep(300);
    const pr2 = await genRows();
    check('…a click on "and N more" opens the rest in place', pr2.length > pr.length && /Show fewer/.test(await html()), { before: pr.length, after: pr2.length }); pr = pr2;
  }
  { // a fold opened with a click: where the line comes from, no chance in it
    const fold = await p.evaluate(() => { const r = document.getElementById('real-predictor').shadowRoot, row = r.querySelector('.row[data-gen="1"]'); const bt = row && row.querySelector('.rkh'); if (!bt) return 'no fold'; bt.click(); return null; });
    await sleep(300);
    const txt = await p.evaluate(() => { const r = document.getElementById('real-predictor').shadowRoot, row = r.querySelector('.row[data-gen="1"]'); const k = row && row.querySelector('.rkf > .risk'); return k ? (getComputedStyle(k).display !== 'none' ? k.textContent.replace(/\s+/g, ' ') : '(closed)') : '(none)'; });
    const V152 = /function dataRisk\(/.test(require('fs').readFileSync(__dirname + '/../real-predictor.user.js', 'utf8')); // (1.52: a main risk from the line's own numbers, and the chance it doesn't happen — "where it comes from" is gone from the fold)
    if (V152) check('…its fold opens with a click: the main risk from the line\'s own numbers (its range never under 0) and the chance it doesn\'t happen', fold === null && /(PLAYER|SCORING) PROJECTION/.test(txt) && !/panel's/.test(txt) && !/range -/.test(txt) && /that it doesn't happen/.test(txt), txt.slice(0, 140));
    else check('…its fold opens with a click: where the line comes from (the projection, its range never under 0), no "that it doesn\'t happen" chance', fold === null && /From the projection/.test(txt) && !/panel's/.test(txt) && !/range -/.test(txt) && !/that it doesn't happen/.test(txt), txt.slice(0, 140));
  }
  { // the live lines tick with Real's clock between reads
    // (1.79.0 (M1): a player's line goes by his own minutes, from Real's box — "in ~26m", no clock of its own —, so what ticks is read on Team
    //  picks, and the player's lines are read after it: they hold between box reads while the clock runs)
    const byMin = /const plHoops = |function plHoops\(/.test(script); if (byMin) { await tab('team'); await sleep(400); }
    const grab = () => p.evaluate(() => { const r = document.getElementById('real-predictor').shadowRoot, rows = [...r.querySelectorAll('.row[data-gen="1"]')]; const el = rows.map(x => x.querySelector('.lt[data-t="1"]')).filter(Boolean).sort((x, y) => +y.dataset.m - +x.dataset.m)[0]; return el ? [window.__nLeft(el).lc, el.querySelector('.lp')?.textContent, el.dataset.s, el.dataset.hd || ''] : null; });
    // (1.70.12, fix round 8: the wait is for the panel's first sighting of the running clock — the line's own data-s moving —, 15 s at most; a
    //  fixed 4.5 s before. This test's live check, sped up to every 4 s, shares the one-/light-in-4-s mark (LIGHT_CAP_MS): a check waits for the
    //  mark, and when that wait carries it past the next 4-s turn the turn is skipped (liveChecking), so its reads come 4 or 8 s apart and
    //  Real's running clock could still be unread 5.8 s after it started — the line then rightly stood at the stopped clock (1 run in 4 here,
    //  none with the mark off). At the real intervals — the live check every 36 s, the clock read every 5 s where it was 9 — a running
    //  clock is seen sooner than on 1.70.11)
    const s0 = ((await grab()) || [])[2];
    Object.assign(clock, { running: true, at: Date.now(), left: game.timeRemainingMinutes * 60 + game.timeRemainingSeconds });
    // (1.71.2: …and for a sighting of it RUNNING — 2+ s gone since the stopped clock. A read landing 0.5 s after the clock starts says 1 s gone in the 4 since
    //  the last one: a clock mostly stopped, which the panel holds until its next read — rightly; this test then watched it for 1.3 s and called it stuck,
    //  2 runs in 3 on 1.71.1 too)
    for (let i = 0; i < 40; i++) { await sleep(500); const g = await grab(); if (g && +s0 - +g[2] >= 2) break; }
    let a = null, b2 = null;
    // (1.70.0: the clock in Real's form — whole seconds since 1.69.0 (h1) —, so 1.3 s apart as combos.js. 1.79.0: until a pair of one read has the clock moved — the
    //  panel's clock may wait a second or two under Real's number, 1.69.0 (L2) —; one that stands still fails all of them. 1.84.48: points are said whole since
    //  1.84.36, and a second of clock moves the projection by a tenth: the pair is looked for over a minute at most, one end of a read to the other)
    for (let i = 0, ok = false; i < 14 && !ok; i++) { a = await grab(); for (let k = 0; k < 4 && !ok; k++) { await sleep(1300); const g = await grab(); if (!g || !a || g[2] !== a[2]) break; b2 = g; ok = a[0] !== g[0] && (!!a[3] || a[1] !== g[1]); } }
    check('…their live lines\' clock and projection move on their own while Real\'s clock runs, as Claude\'s do (1.38: a count held from Real\'s box — data-hd — keeps its projection until the next box — only its clock is checked)', !!a && !!b2 && a[2] === b2[2] && a[0] !== b2[0] && (!!a[3] || a[1] !== b2[1]), { before: a, after: b2 });
    if (byMin) {
      await tab('props'); await sleep(400);
      const his = () => p.evaluate(() => { const r = document.getElementById('real-predictor').shadowRoot; return { box: [...r.querySelectorAll('.row[data-gen="1"] .lt')].map(x => x.dataset.s).join(), clk: (r.querySelector('.gclk, .hgclk') || {}).textContent || '', rows: [...r.querySelectorAll('.row[data-gen="1"] .trk')].filter(x => x.querySelector('.lt')).map(x => ((x.textContent.match(/ in ~\d+m/) || ['no minutes: ' + x.textContent.slice(0, 60)])[0]) + '|' + (x.querySelector('.lt .lp') || {}).textContent) }; });
      let u = null, v = null; for (let i = 0; i < 8; i++) { u = await his(); await sleep(1300); v = await his(); if (u.box === v.box && u.clk !== v.clk) break; }
      check('…and a player\'s own lines hold between box reads while the game clock runs: his minutes left ("in ~26m") and his projection (1.79.0)', u.box === v.box && u.clk !== v.clk && u.rows.length >= 1 && u.rows.filter(x => / in ~\d+m\|/.test(x)).length >= 3 && u.rows.every(x => / in ~\d+m\||must stay under/.test(x)) /* (an Under with no room left asks for nothing in his minutes: it says so with the game's clock) */ && u.rows.map(x => x.replace(/\d+:\d\d left/, '')).join() === v.rows.map(x => x.replace(/\d+:\d\d left/, '')).join(), { before: u, after: v });
    }
    clock.running = false;
  }
  const tabs = await p.evaluate(() => [...document.getElementById('real-predictor').shadowRoot.querySelectorAll('button[data-tab]')].map(x => x.textContent));
  { // (1.34 review: the tab counts every line it draws — Claude's none here, the reading's own lines, those behind "and N more" too)
    const pc = +(((tabs.find(t => /^Props/.test(t)) || '').match(/\((\d+)\)/) || [])[1]);
    const drawnP = await p.evaluate(async () => { const r = document.getElementById('real-predictor').shadowRoot; r.querySelector('[data-tab="props"]').click(); await new Promise(z => setTimeout(z, 400)); const b = r.querySelector('.body').innerHTML; const n = (b.match(/data-gen="1"/g) || []).length + +((b.match(/and (\d+) more lines from this reading's numbers/) || [])[1] || 0); r.querySelector('[data-tab="team"]').click(); return n; });
    check('the Props tab counts every line it draws — here the lines from the reading\'s numbers (Claude gave no props)', pc > 0 && pc === drawnP, { tabs, drawnP });
  }
  { // (1.70.12 (p) stage 2c: at 390 px, a Periods box row opened by a tap, ☆ on its card, the mark in "Your bets on this game")
    await p.setViewport({ width: 390, height: 844 }); await sleep(800); // (no isMobile: puppeteer reloads the page for it — the phone layout's 44 px target is measured by the previews' audit)
    const r0 = await p.evaluate(async () => { const r = document.getElementById('real-predictor').shadowRoot, w = ms => new Promise(z => setTimeout(z, ms)); r.querySelector('[data-tab="team"]')?.click(); await w(500);
      const bt = r.querySelector('.prd button[data-act="prdRow"]'); if (!bt) return { err: 'no box row', box: !!r.querySelector('.prd') }; const k = bt.dataset.k, shut = !r.querySelector('.prd .prc'), ph = !!r.querySelector('.wrap.ph'), h = bt.getBoundingClientRect().height;
      bt.click(); await w(500); const st = r.querySelector('.prd .prc .mbc:not(.on)'); if (!st) return { err: 'no ☆ in the opened row', k, html: (r.querySelector('.prd') || {}).innerHTML?.slice(0, 400) };
      const ref = st.dataset.r; st.click(); await w(600);
      const box = r.querySelector('.mbbox'), on = !!r.querySelector(`.prd .prc .mbc.on[data-r="${ref}"]`), opened = r.querySelector(`.prd button[data-act="prdRow"][data-k="${k}"]`)?.getAttribute('aria-expanded');
      return { k, shut, ph, h, ref, on, opened, bets: box ? box.textContent.replace(/\s+/g, ' ').slice(0, 300) : null, nolog: !!(box && box.classList.contains('nolog')), store: Object.keys(window.__store).filter(x => /prd/.test(x) || String(JSON.stringify(window.__store[x])).includes(k)) }; });
    check('390 px: a Periods box row is shut until tapped, its fold a 44 px target on the phone; a tap opens its cards, ☆ on one marks it (★ on the card, the row stays open) and "Your bets on this game" lists it with its %; nothing of the fold stored', !r0.err && r0.shut && (!r0.ph || r0.h >= 44) && r0.on && r0.opened === 'true' && r0.nolog && /\d+%/.test(r0.bets || '') && r0.store.length === 0, r0);
    await p.setViewport({ width: 1400, height: 1300 }); await sleep(400);
  }
  console.log(`Claude calls: ${await p.evaluate(() => window.__calls)} · Real methods: ${[...methods].join(',')} · non-GET: ${[...methods].filter(m => m !== 'GET').length}`);
  check('the reading\'s two calls to Claude only (the panel\'s lines cost none); only GETs went to Real', (await p.evaluate(() => window.__calls)) === 2 && [...methods].every(m => m === 'GET'), [...methods]);
  { // (1.70.12, fix round 6 — S-2: the Periods box sits between the "Wait for the drop" strip and the slide's anchor (.flipa) on the Live list,
    //  so a Periods row opening, or a period beginning — the box growing or shrinking — moves the whole list, never slides each card below it)
    await p.evaluate(() => { window.__store.settings.liveBoard = true; window.__anims = []; const a0 = Element.prototype.animate; Element.prototype.animate = function (k, o) { try { if (this.dataset && this.dataset.fl != null) { const m = /translate\(([-\d.]+)px, ([-\d.]+)px\)/.exec((k && k[0] && k[0].transform) || ''); if (m) window.__anims.push(+m[2]); } } catch { /* only counting */ } return a0.call(this, k, o); }; });
    await tab('team'); await sleep(300); const lmOn = await p.evaluate(() => { const b = document.getElementById('real-predictor').shadowRoot.querySelector('[data-lm="live"]'); if (b) b.click(); return !!b; }); await sleep(900); // (the Live list: the slot switch's "live" — the setting is read at the start)
    const r6 = await p.evaluate(async () => { const r = document.getElementById('real-predictor').shadowRoot, w = ms => new Promise(z => setTimeout(z, ms)), box = () => r.querySelector('.prd'), H = () => (box() ? box().getBoundingClientRect().height : 0);
      const rows = r.querySelectorAll('.body [data-fl]').length, lm = !!r.querySelector('[data-lm="live"]'), order = (() => { const b = r.querySelector('.body').innerHTML, iS = b.indexOf('scalpcall'), iB = b.indexOf('class="best prd'), iA = b.indexOf('class="flipa"'), iG = b.indexOf('catg'), P = r.querySelector('.best.prd'); return { iS, iB, iA, iG, next: !!P && P.previousElementSibling === r.querySelector('.catg') }; })();
      const bt = r.querySelector('.prd button[data-act="prdRow"][aria-expanded="false"]') || r.querySelector('.prd button[data-act="prdRow"]'); if (!bt) return { err: 'no box row', rows, box: !!box() };
      window.__anims = []; const h0 = H(); bt.click(); await w(1500); const h1 = H();
      return { rows, order, d: h1 - h0, anims: window.__anims.slice() }; });
    const slid = (r6.anims || []).filter(dy => Math.abs(Math.abs(dy) - Math.abs(r6.d)) <= 2);
    check('S-2. the Live list: the Periods box right after the first group of cards (moved by 1.83.3: the first card comes first); a Periods row opened (the box grows) slides no card below it — the list moves whole', !r6.err && r6.rows > 0 && r6.order.iA >= 0 && r6.order.iG > r6.order.iA && r6.order.iB > r6.order.iG && r6.order.next && (r6.order.iS < 0 || r6.order.iS < r6.order.iB) && Math.abs(r6.d) > 10 && slid.length === 0, { ...r6, slid });
    // a period beginning: the 2nd half's row leaves the box (the box shrinks), Real's clock read brings the new period
    const h0 = await p.evaluate(() => { window.__anims = []; const b = document.getElementById('real-predictor').shadowRoot.querySelector('.prd'); return b ? b.getBoundingClientRect().height : 0; });
    Object.assign(game, { period: 3, periodName: '3rd', timeRemainingMinutes: 11, timeRemainingSeconds: 50 }); Object.assign(clock, { running: false });
    let r7 = null; for (let i = 0; i < 20; i++) { await sleep(1000); r7 = await p.evaluate(() => { const b = document.getElementById('real-predictor').shadowRoot.querySelector('.prd'); return { h: b ? b.getBoundingClientRect().height : 0, anims: window.__anims.slice(), rows: document.getElementById('real-predictor').shadowRoot.querySelectorAll('.prd .prr').length }; }); if (r7.h !== h0) break; }
    await sleep(1500); const an7 = await p.evaluate(() => window.__anims.slice()), d7 = r7.h - h0, slid7 = an7.filter(dy => Math.abs(Math.abs(dy) - Math.abs(d7)) <= 2);
    check('S-2. …and a period beginning (the box shrinks as the 3rd quarter starts): no card below slides by the box\'s change', Math.abs(d7) > 10 && slid7.length === 0, { h0, h1: r7 && r7.h, rows: r7 && r7.rows, anims: an7.slice(0, 12), slid: slid7 });
    await p.evaluate(() => { window.__store.settings.liveBoard = false; });
  }
  console.log('errors ' + JSON.stringify(errs));
  console.log(`${checks} checks, ${wrong} wrong`);
  await b.close();
  if (wrong || errs.length) process.exitCode = 1;
})();
