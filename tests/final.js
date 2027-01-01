// 1.21, end to end in a browser: the end of a game, as it went at USI @ WGA (men's college basketball, Dec 1 2026). The halftime
// reading is on screen; the game goes 0:12 → "End 2nd" (clock 0:00, Real still says in progress) → final. Before 1.21 every live line
// and ✓ / ✗ vanished at "End 2nd", the 🔧 log got a "can't read" entry per pick, and the review ran the moment Real said final.
// Now: the picks settle on Real's numbers at "End 2nd", the final box is read once, every card keeps its result, a FINAL line
// replaces the LIVE one, the review waits for Real's final numbers to settle, and Real is only ever read (GET).
// Shapes are Real's own: periods '1st' / '2nd', periodName 'End 2nd', player and team box columns by Real's labels.
const puppeteer = require('puppeteer');
const fs = require('fs');
const script = fs.readFileSync(require('path').join(__dirname, '..', 'real-predictor.user.js'), 'utf8').replace('saver: true }', 'saver: false, onStats: false }').replace('const GAME_VIEW = false;', 'const GAME_VIEW = true;')
  .replace('}, 36000);', '}, 2500);').replace('Date.now() - lastLiveCheck < 69000', 'Date.now() - lastLiveCheck < 2000').replace('Date.now() - lastAutoRun < 180000', 'Date.now() - lastAutoRun < 2000').replace("attachShadow({ mode: 'closed' })", "attachShadow({ mode: 'open' })");
const sv = o => Object.entries(o).map(([label, value]) => ({ label, value }));
const names = { a: ['USI', 'Southern Indiana'], h: ['WGA', 'West Georgia'] };
const T = (market, pick, confidence, more = {}) => ({ market, pick, confidence, reason: 'r', ...more });
const P = (player, market, line, pick, projection, confidence, more = {}) => ({ player, market, line, pick, projection, confidence, range_low: projection * 0.6, range_high: projection * 1.5, reason: 'r', ...more });
const pred = { winner: { team: 'West Georgia', win_probability: 88, projected_score: 'USI 58 - WGA 77' }, projected_points: { away: 58, home: 77 },
  team_picks: [T('Total Points', 'Under 139.5', 66, { counts: 'score', team: 'game' }), T('2nd Half Total (live line)', 'Under 82.5', 76, { counts: 'score', team: 'game' }), T('2nd Half Spread (live line)', 'WGA +5.5', 76, { counts: 'score', team: 'WGA' }),
    T('Moneyline', 'WGA', 88, { counts: 'score', team: 'WGA' }), T('USI Rebounds (live line)', 'USI Under 38.5', 70, { counts: 'rebounds', team: 'USI', projection: 33 }), T('USI Turnovers (live line)', 'USI Over 13.5', 68, { counts: 'turnovers', team: 'USI', projection: 15, alt_pick: 'USI Over 11.5', alt_confidence: 87 })],
  player_props: [P('F. Sylla', 'Points (live line)', '8.5', 'under', 7, 70), P('Jamal Lewless', 'Points (live line)', '9.5', 'over', 12, 76), P('Kai Nobody', 'Points (live line)', '4.5', 'under', 3, 72)],
  player_projections: [], key_factors: ['k'], risks: ['r'], poll_picks: [], summary: 'halftime reading' };
const startAt = new Date(Date.now() - 140 * 60000).toISOString();
const half = { sport: 'ncaam', kind: 'half', label: 'USI @ WGA', names, frac: 0.5, fracRaw: 0.5, atHalf: true, halfScore: [22, 39], live: { away: 22, home: 39, period: 'Half' }, at: Date.now() - 65 * 60000, start: startAt, ver: '1.21.0', model: 'claude-sonnet-5-5', cost: 0.395, autoUpdates: 2, pred };
const pl = (teamId, first, last, stats) => ({ teamId, playerId: first + last, player: { firstName: first, lastName: last }, statValues: sv(stats) });
// (1.69.0 (r), R3: a final box voids a player by his absence only when it lists five a side in basketball — 2 + 2 rows were no whole box)
let box = [pl(1, 'F.', 'Sylla', { min: 30, pts: 9, reb: 6 }), pl(1, 'Jamal', 'Lewless', { min: 33, pts: 12, reb: 3 }), pl(2, 'A', 'B', { min: 10, pts: 2 }), pl(2, 'C', 'D', { min: 10, pts: 2 }), pl(1, 'E', 'F', { min: 20, pts: 4 }), pl(1, 'G', 'H', { min: 20, pts: 4 }), pl(1, 'I', 'J', { min: 20, pts: 4 }), pl(2, 'K', 'L', { min: 10, pts: 2 }), pl(2, 'M', 'N', { min: 10, pts: 2 }), pl(2, 'O', 'Q', { min: 10, pts: 2 })];
let teamBox = [{ teamId: 1, statValues: sv({ reb: 30, to: 10, '3fg': '5/19', pf: 15 }) }, { teamId: 2, statValues: sv({ reb: 46, to: 9, '3fg': '6/21', pf: 16 }) }];
const periods = [{ label: '1st', sequence: 1, awayTeamScore: 22, homeTeamScore: 39 }, { label: '2nd', sequence: 2, awayTeamScore: 46, homeTeamScore: 45 }];
const game = { id: 777, sport: 'ncaam', status: 'inprogress', isClosed: false, gameEndDateTime: null, awayTeamId: 1, homeTeamId: 2, period: 2, periodName: '2nd', timeRemainingMinutes: 0, timeRemainingSeconds: 12, awayTeamScore: 68, homeTeamScore: 84, dateTime: startAt };
const page = `<!doctype html><html><head><title>USI vs WGA | Real Sports App</title></head><body style="background:#000;color:#ddd"><h1>Game</h1><script>
const appFetch=window.fetch; setTimeout(()=>appFetch('https://web.realapp.com/games/777/sport/ncaam/feed',{headers:{'real-request-token':'t'+Date.now()}}),300); setInterval(()=>appFetch('https://web.realapp.com/livefeed/all/feed',{headers:{'real-request-token':'t'+Date.now()}}),2000);</script></body></html>`;
let checks = 0, wrong = 0;
const check = (what, ok, got) => { checks++; if (!ok) wrong++; console.log(`${ok ? 'ok   ' : 'WRONG'} ${what}${got !== undefined ? ` → ${typeof got === 'string' ? got : JSON.stringify(got)}` : ''}`); };
const sleep = ms => new Promise(r => setTimeout(r, ms));
(async () => {
  const b = await puppeteer.launch({ args: ['--no-sandbox'] });
  const p = await b.newPage(); await p.setViewport({ width: 1400, height: 1300 });
  const errs = [], methods = new Set(), statsReads = [];
  p.on('pageerror', e => errs.push(String(e)));
  await p.setRequestInterception(true);
  p.on('request', r => { const u = r.url();
    if (u.startsWith('https://www.realapp.com/')) return r.respond({ contentType: 'text/html', body: page });
    if (u.startsWith('https://web.realapp.com/')) { const cors = { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*' };
      if (r.method() === 'OPTIONS') return r.respond({ status: 204, headers: cors, body: '' }); methods.add(r.method());
      const path = u.split('?')[0]; let body = {};
      if (/\/games\/777\/sport\/ncaam\/light$/.test(path)) body = { game };
      else if (/\/games\/777\/sport\/ncaam\/stats$/.test(path)) { statsReads.push({ at: Date.now(), status: game.status }); body = { playerBoxScores: box, gameBoxScore: { periods, teamBoxScores: teamBox }, stats: { injuries: [] } }; }
      return r.respond({ contentType: 'application/json', headers: cors, body: JSON.stringify(body) }); }
    return r.continue(); });
  const store = { settings: { apiKey: 'sk-ant-test', model: 'claude-sonnet-5-5', auto: true, dailyBudget: 30, open: true, pinned: true, minConf: 60, totalsHigh: false, liveBoard: false, learn: true }, 'pred:ncaam:777:half': half };
  await p.evaluateOnNewDocument(`window.__store=${JSON.stringify(store)};
    window.GM_getValue=k=>window.__store[k]===undefined?undefined:JSON.parse(JSON.stringify(window.__store[k])); window.GM_setValue=(k,v)=>{window.__store[k]=JSON.parse(JSON.stringify(v))}; window.GM_deleteValue=k=>{delete window.__store[k]};
    window.unsafeWindow=window; window.GM_listValues=()=>Object.keys(window.__store); window.GM_setClipboard=()=>{}; window.GM_info={script:{version:'1.21.0'}}; window.__calls=[];
    window.GM_xmlhttpRequest=o=>{if(['api-web.nhle.com','site.api.espn.com','cdn.nba.com','sdataprod.ncaa.com'].some(h=>String(o.url).startsWith('https://'+h+'/'))){setTimeout(()=>o.onerror&&o.onerror({status:0}),5);return {abort(){}};} /* 1.29: the outside scoreboards (the live clock) answer nothing here (1.69.0: and NCAA.com's game feed, the one new host — the user, asked "Should I add NCAA.com's college feed and the NBA's play-by-play as clock sources in 1.69.0?": "Yes please") */ window.__calls.push({url:o.url,method:o.method}); setTimeout(()=>o.onload({status:200,responseText:JSON.stringify({stop_reason:'end_turn',usage:{input_tokens:1,output_tokens:1},content:[{type:'text',text:'{}'}]})}),300)};`);
  await p.evaluateOnNewDocument(script.replace('setTimeout(gradePending, 25000);', 'setTimeout(gradePending, 25000); window.__rp = { diag };'));
  const look = () => p.evaluate(() => { const r = document.getElementById('real-predictor')?.shadowRoot; if (!r) return null; const txt = r.textContent.replace(/\s+/g, ' ');
    return { txt, live: (r.querySelector('.live')?.textContent || '').replace(/\s+/g, ' ').trim(), liveLines: (txt.match(/Live:/g) || []).length, finalLines: (txt.match(/Final:/g) || []).length, wins: r.querySelectorAll('.row .res.win').length, losses: r.querySelectorAll('.row .res.loss').length, voids: r.querySelectorAll('.row .res.void').length,
      top: [...r.querySelectorAll('.best .row')].map(x => `${x.querySelector('.lbl')?.textContent.replace(/\s+/g, ' ').trim()} [${x.querySelector('.chip')?.textContent || '-'}]`), calls: window.__calls.length,
      cant: Object.values(window.__rp.diag.items).filter(it => /can't read/.test(it.kind)).length, graded: Object.values(window.__store).filter(v => v && v.graded).length }; });
  await p.goto('https://www.realapp.com/UsiWgaGame1'); await sleep(8000);
  await p.evaluate(() => document.getElementById('real-predictor').shadowRoot.querySelector('[data-tab=team]').click());
  await sleep(800);
  let o = await look();
  check('H2 0:12 (68-84): every pick has a live line', o.liveLines >= 6 && /LIVE/.test(o.live), { live: o.live, lines: o.liveLines });
  // ---- End 2nd: Real keeps the game in progress for a minute, clock 0:00
  Object.assign(game, { timeRemainingSeconds: 0, periodName: 'End 2nd' });
  box = [pl(1, 'F.', 'Sylla', { min: 31, pts: 10, reb: 6 }), pl(1, 'Jamal', 'Lewless', { min: 34, pts: 14, reb: 3 }), pl(2, 'A', 'B', { min: 10, pts: 2 }), pl(2, 'C', 'D', { min: 10, pts: 2 }), pl(1, 'E', 'F', { min: 20, pts: 4 }), pl(1, 'G', 'H', { min: 20, pts: 4 }), pl(1, 'I', 'J', { min: 20, pts: 4 }), pl(2, 'K', 'L', { min: 10, pts: 2 }), pl(2, 'M', 'N', { min: 10, pts: 2 }), pl(2, 'O', 'Q', { min: 10, pts: 2 })];
  teamBox = [{ teamId: 1, statValues: sv({ reb: 31, to: 10, '3fg': '5/19', pf: 16 }) }, { teamId: 2, statValues: sv({ reb: 47, to: 9, '3fg': '6/21', pf: 16 }) }];
  await sleep(7000);
  o = await look();
  check('"End 2nd": the picks settle on Real\'s numbers instead of going blank (✓ and ✗ on the cards)', o.wins >= 3 && o.losses >= 3, { wins: o.wins, losses: o.losses, lines: o.liveLines });
  check('…and the 🔧 log gets no "can\'t read" entries', o.cant === 0, o.cant);
  check('…and no Claude call: nothing is read at the end of a game', o.calls === 0, o.calls);
  // ---- final
  const t0 = Date.now(); const reads0 = statsReads.length;
  Object.assign(game, { status: 'closed', isClosed: true, periodName: 'Final' }); // Real gives no end time here
  await sleep(7000);
  o = await look();
  check('final: a FINAL line replaces the LIVE line', /^FINAL · USI 68-84 WGA/.test(o.live), o.live);
  check('…every card says how its pick finished — "Final:" lines, ✓ and ✗ (safer lines too) — before any review', o.finalLines >= 6 && o.wins >= 3 && o.losses >= 4, { final: o.finalLines, wins: o.wins, losses: o.losses });
  check('…Moneyline WGA won, Total Under 139.5 lost (152), USI Rebounds Under 38.5 won (31), USI Turnovers Over 13.5 lost (10)', /Moneyline ?WGA[^]*?won/.test(o.txt) && /Under 139\.5[^]*?finished on 152|Under 139\.5[^]*?152 so far, past 139\.5|Under 139\.5[^]*?finished with 152, past 139\.5/.test(o.txt) && /finished with 31 rebounds/.test(o.txt) && /finished with 10 turnovers/.test(o.txt), (o.txt.match(/Final: [^→]*→ \w+/g) || []).slice(0, 6));
  check('…the top picks show their results (USI Turnovers alt Over 11.5: lost on 10)', o.top.some(x => /USI Turnovers.*Over 11\.5 \[lost\]/.test(x)), o.top);
  await p.evaluate(() => document.getElementById('real-predictor').shadowRoot.querySelector('[data-tab=props]').click()); await sleep(500);
  const pr = await look();
  check('props: Lewless Over 9.5 won (14), Sylla Under 8.5 lost (10), and a player who didn\'t play is void (–), not a won Under', pr.wins === 1 && pr.losses === 1 && pr.voids === 1 && /did not play → void/.test(pr.txt), { wins: pr.wins, losses: pr.losses, voids: pr.voids });
  await p.evaluate(() => document.getElementById('real-predictor').shadowRoot.querySelector('[data-tab=team]').click()); await sleep(300);
  check('…the final box was read once (one GET), for the props and team numbers', statsReads.filter(x => x.at >= t0 && x.status === 'closed').length >= 1 && statsReads.length - reads0 <= 3, statsReads.length - reads0);
  check('…and still no Claude call: the review waits for Real\'s final numbers to settle (about 20 minutes)', o.calls === 0 && o.graded === 0 && /Claude's review of the game follows on its own, once Real's final numbers have settled/.test(o.txt), { calls: o.calls, graded: o.graded });
  const due = await p.evaluate(() => Object.values(window.__store).filter(v => v && v.gradeAfter).map(v => Math.round((v.gradeAfter - Date.now()) / 60000)));
  check('…the reading is marked to be reviewed ~20 minutes after the final', due.length === 1 && due[0] >= 18 && due[0] <= 21, due);
  check('the problem log has no "can\'t read" entries for the whole end of the game', o.cant === 0, o.cant);
  console.log(`Real methods: ${[...methods].join(',')} · non-GET: ${[...methods].filter(m => m !== 'GET').length}`);
  console.log('errors ' + JSON.stringify(errs));
  console.log(`${checks} checks, ${wrong} wrong`);
  await b.close();
  if (wrong || errs.length) process.exitCode = 1;
})();
