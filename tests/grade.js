// 1.20, end to end in a browser: a finished game goes through the whole review — the script reads Real's light and stats (GET only),
// asks the (stand-in) Claude to grade the picks and the yes/no reads, checks the score by part and the team numbers itself, keeps it
// all in the saved reading and in the sport's track record, shows it on the Results tab — and the next reading is told.
// Real's responses are shaped like the real ones (ATA @ LEC as Real listed it: H1 2-1, H2 0-0; scorers with minutes; the team box).
const puppeteer = require('puppeteer');
const fs = require('fs');
const script = fs.readFileSync(require('path').join(__dirname, '..', 'real-predictor.user.js'), 'utf8').replace('saver: true }', 'saver: false, onStats: false }').replace('const GAME_VIEW = false;', 'const GAME_VIEW = true;')
  .replace('setTimeout(gradePending, 25000);', 'setTimeout(gradePending, 2500); window.__rp = { learnBlock, getLearn, diag };').replace('setInterval(gradePending, 180000);', 'setInterval(gradePending, 3000);').replace("attachShadow({ mode: 'closed' })", "attachShadow({ mode: 'open' })");
if (!/window\.__rp = \{ learnBlock/.test(script)) throw new Error('the grading timer is not where this test expects it');
const GID = 61698, T = { 13: { id: 13, key: 'ATA', name: 'Atalanta' }, 11: { id: 11, key: 'LEC', name: 'Lecce' } };
const started = Date.now() - 3 * 3600e3;
const pred = { summary: 'ATA by a goal', winner: { team: 'ATA', win_probability: 58, projected_score: 'ATA 2 - LEC 1' }, projected_points: { away: 1.6, home: 1.1 },
  period_points: [{ period: 'H1', away: 0.7, home: 0.5 }, { period: 'H2', away: 0.9, home: 0.6 }],
  team_stats: [{ team: 'ATA', stat: 'corners', value: 5.8, low: 1, high: 9 }, { team: 'LEC', stat: 'corners', value: 4.1, low: 2, high: 7 }, { team: 'ATA', stat: 'cards', value: 2.1, low: 1, high: 4 }, { team: 'LEC', stat: 'cards', value: 2.4, low: 1, high: 4 }, { team: 'ATA', stat: 'shots', value: 13.5, low: 9, high: 18 }, { team: 'LEC', stat: 'shots on target', value: 3.4, low: 1, high: 6 }],
  market_reads: [{ market: 'both teams to score', probability: 54, basis: 'both scored in 3 of ATA\'s last 6' }, { market: 'ATA clean sheet', probability: 31, basis: 'x' }, { market: 'the draw', probability: 26, basis: 'x' }, { market: 'a goal in the 1st half', probability: 71, basis: 'x' }, { market: 'ATA to score first', probability: 57, basis: 'x' }, { market: 'a penalty', probability: 22, basis: 'x' }, { market: 'ATA to win both halves', probability: 14, basis: 'x' }],
  team_picks: [{ market: 'Moneyline', pick: 'ATA', team: 'ATA', counts: 'score', confidence: 62, reason: 'r', against: 'a' }, { market: 'Total Goals', pick: 'Over 2.5', team: 'game', counts: 'score', confidence: 64, projection: 2.7, reason: 'r', against: 'a' }, { market: 'Total Corners', pick: 'Over 9.5', team: 'game', counts: 'corners', confidence: 61, projection: 9.9, reason: 'r', against: 'a' }],
  player_props: [], player_projections: [{ player: 'Nikola Krstovic', team: 'LEC', stats: [{ stat: 'CHANCE', value: 2.4, low: 0, high: 5 }] }], poll_picks: [], key_factors: ['k'], risks: ['r'] };
const store = { settings: { apiKey: 'sk-ant-test', model: 'claude-sonnet-5-5', auto: true, dailyBudget: 30, open: true, pinned: true, minConf: 60, totalsHigh: false, learn: true },
  [`pred:soccer:${GID}`]: { at: started - 3600e3, ver: '1.20.0', start: new Date(started).toISOString(), kind: 'pre', sport: 'soccer', label: 'ATA @ LEC', names: { a: ['ATA', 'Atalanta'], h: ['LEC', 'Lecce'] }, pred, frac: 1, fracRaw: 1, bar: 60, model: 'claude-sonnet-5-5', cost: 0.2, earlier: [] } };
const game = { id: GID, sport: 'soccer', season: 2026, status: 'final', isClosed: true, isPostProcessed: true, awayTeamId: 13, homeTeamId: 11, awayTeam: T[13], homeTeam: T[11], dateTime: new Date(started).toISOString(), gameEndDateTime: new Date(started + 2 * 3600e3).toISOString(), period: 2, periodName: 'FT', awayTeamScore: 2, homeTeamScore: 1 };
const sv = o => Object.entries(o).map(([label, value]) => ({ label, value }));
const stats = { gameBoxScore: { periods: [{ sequence: 1, awayTeamScore: 2, homeTeamScore: 1, label: 'H1' }, { sequence: 2, awayTeamScore: 0, homeTeamScore: 0, label: 'H2' }],
    teamBoxScores: [{ teamId: 13, team: T[13], statValues: sv({ pos: 58.7, goal: 2, xG: '1.80', sot: 4, chance: 8, pass: '471/560', yellow: 1, red: 0, tkl: 19, cor: 2 }) }, { teamId: 11, team: T[11], statValues: sv({ pos: 41.3, goal: 1, xG: '1.67', sot: 8, chance: 20, pass: '274/360', yellow: 3, red: 0, tkl: 24, cor: 10 }) }] },
  playerBoxScores: [{ teamId: 11, team: T[11], player: { firstName: 'Nikola', lastName: 'Krstovic' }, statValues: sv({ min: 90, goal: 0, sot: 2, chance: 5 }) }],
  metadata: { scorers: { goals: { away: [{ name: 'Elmas', minutes: ["5'"] }, { name: 'Krstovic', minutes: ["6'"] }], home: [{ name: 'Berisha', minutes: ["9'"] }] }, redCards: { away: [], home: [] }, shootoutDisplay: null } } };
// the review: right on the picks; wrong on "both teams to score" (the box will overrule it); honest about what a box can't tell
const grade = { picks: [{ ref: 'W', type: 'winner', market: 'Winner', pick: 'ATA', confidence: 58, result: 'win', actual: 'ATA won 2-1' }, { ref: 'T1', type: 'team', market: 'Moneyline', pick: 'ATA', confidence: 62, result: 'win', actual: '2-1' }, { ref: 'T2', type: 'team', market: 'Total Goals', pick: 'Over 2.5', confidence: 64, result: 'win', actual: '3 goals' }, { ref: 'T3', type: 'team', market: 'Total Corners', pick: 'Over 9.5', confidence: 61, result: 'win', actual: '12 corners' }],
  projections: [{ player: 'Nikola Krstovic', stat: 'CHANCE', projected: 2.4, actual: 5 }], misses: [],
  reads: [{ ref: 'M1', result: 'no', actual: 'only one side scored' }, { ref: 'M2', result: 'no', actual: 'LEC scored once' }, { ref: 'M3', result: 'no', actual: 'ATA won' }, { ref: 'M4', result: 'yes', actual: 'three goals before the break' }, { ref: 'M5', result: 'yes', actual: 'Elmas 5\'' }, { ref: 'M6', result: 'unknown', actual: 'not in the box score' }, { ref: 'M7', result: 'no', actual: 'the second half was 0-0' }],
  summary: '4-0: the result and the goals were read right.', playbook: ['Early goals: three in ten minutes tells little about the next eighty.'] };
const page = `<!doctype html><html><head><title>Atalanta vs Lecce | Real Sports App</title></head><body style="background:#000;color:#ddd"><h1>Game</h1><script>
const appFetch=window.fetch; setTimeout(()=>appFetch('https://web.realapp.com/games/${GID}/sport/soccer/feed',{headers:{'real-request-token':'t'+Date.now()}}),300); setInterval(()=>appFetch('https://web.realapp.com/livefeed/all/feed',{headers:{'real-request-token':'t'+Date.now()}}),2000);</script></body></html>`;
let checks = 0, wrong = 0;
const check = (what, ok, got) => { checks++; if (!ok) wrong++; console.log(`${ok ? 'ok   ' : 'WRONG'} ${what}${got !== undefined ? ` → ${typeof got === 'string' ? got : JSON.stringify(got)}` : ''}`); };
const sleep = ms => new Promise(r => setTimeout(r, ms));
(async () => {
  const b = await puppeteer.launch({ args: ['--no-sandbox'] });
  const errs = [], methods = new Set(), paths = [];
  const p = await b.newPage(); await p.setViewport({ width: 1400, height: 1300 });
  p.on('pageerror', e => errs.push(String(e)));
  await p.setRequestInterception(true);
  p.on('request', r => { const u = r.url();
    if (u.startsWith('https://www.realapp.com/')) return r.respond({ contentType: 'text/html', body: page });
    if (u.startsWith('https://web.realapp.com/')) { const cors = { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*' };
      if (r.method() === 'OPTIONS') return r.respond({ status: 204, headers: cors, body: '' }); methods.add(r.method());
      const path = u.replace('https://web.realapp.com', '').split('?')[0]; if (!/livefeed/.test(path)) paths.push(path);
      let body = {};
      if (/\/light$/.test(path)) body = { game };
      else if (new RegExp(`/games/${GID}/sport/soccer/stats$`).test(path)) body = stats;
      return r.respond({ contentType: 'application/json', headers: cors, body: JSON.stringify(body) }); }
    return r.continue(); });
  await p.evaluateOnNewDocument(`window.__store=JSON.parse(sessionStorage.getItem('gm')||'null')||${JSON.stringify(store)};
    window.GM_getValue=k=>window.__store[k]; window.GM_setValue=(k,v)=>{window.__store[k]=v;sessionStorage.setItem('gm',JSON.stringify(window.__store))}; window.GM_listValues=()=>Object.keys(window.__store); window.GM_deleteValue=k=>{delete window.__store[k]};
    window.GM_setClipboard=()=>{}; window.unsafeWindow=window; window.GM_info={script:{version:'1.20.0'}}; window.__calls=[];
    window.GM_xmlhttpRequest=o=>{if(['api-web.nhle.com','site.api.espn.com','cdn.nba.com'].some(h=>String(o.url).startsWith('https://'+h+'/'))){setTimeout(()=>o.onerror&&o.onerror({status:0}),5);return {abort(){}};} /* 1.29: the outside scoreboards (the live clock) answer nothing here */ const body=((b)=>{if(b&&Array.isArray(b.system))b.system=b.system.map(x=>x.text).join('');const m=b&&b.messages&&b.messages[0];if(m&&Array.isArray(m.content))m.content=m.content.map(x=>x.text).join('');return b;})(JSON.parse(o.data));const grading=/review your own earlier/.test(body.system);window.__calls.push({url:o.url,method:o.method,grading,system:body.system,user:body.messages[0].content,max:body.max_tokens,schema:!!(body.output_config&&body.output_config.format&&body.output_config.format.schema&&body.output_config.format.schema.properties.reads)});
      const out=grading?${JSON.stringify(JSON.stringify(grade))}:'{}';
      setTimeout(()=>o.onload({status:200,responseText:JSON.stringify({stop_reason:'end_turn',usage:{input_tokens:9000,output_tokens:1500},content:[{type:'text',text:out}]})}),200)};`);
  await p.evaluateOnNewDocument(script);
  await p.goto('https://www.realapp.com/nGameAtaLec');
  const t0 = Date.now(); let rec = null;
  while (Date.now() - t0 < 60000) { rec = await p.evaluate(k => window.__store[k], `pred:soccer:${GID}`); if (rec && rec.graded) break; await sleep(400); }
  check('1. the finished game was reviewed on its own, from the game\'s page', !!(rec && rec.graded && !rec.graded.void), rec && rec.graded ? `${rec.graded.wins}-${rec.graded.losses} after ${((Date.now() - t0) / 1000).toFixed(1)}s` : 'not graded');
  if (!(rec && rec.graded)) { console.log('errors ' + JSON.stringify(errs)); console.log(`${checks} checks, ${wrong + 1} wrong`); await b.close(); process.exitCode = 1; return; }
  const calls = await p.evaluate(() => window.__calls), gcall = calls.find(c => c.grading);
  check('2. one review call, to Anthropic only, with room in its answer for the yes/no reads', calls.filter(c => c.grading).length === 1 && calls.every(c => /^https:\/\/api\.anthropic\.com\//.test(c.url)) && gcall.schema && gcall.max === 24000 /* (1.80.0: 12000 before the newest models — what is thrown away while an answer is held to its schema counts toward it) */, calls.map(c => `${c.method} ${c.url}`));
  check('3. the review was shown each yes/no read with its own ref, and who scored when', /"market":"both teams to score","probability":54,[^}]*"ref":"M1"/.test(gcall.user) && /"ref":"M7"/.test(gcall.user) && /Goals: ATA — Elmas 5'; Krstovic 6' · LEC — Berisha 9'/.test(gcall.user) && /By period: H1 2-1 · H2 0-0/.test(gcall.user), (gcall.user.match(/Goals:[^\n]*/) || [''])[0]);
  const T2 = rec.graded.tables || {};
  check('4. score by part, checked by the script: H1 2-1 and H2 0-0 against 0.7-0.5 and 0.9-0.6', (T2.parts || []).map(x => `${x.part} ${x.pa}-${x.ph} / ${x.aa}-${x.ah}`).join(' | ') === 'H1 0.7-0.5 / 2-1 | H2 0.9-0.6 / 0-0' && T2.live === false, T2.parts);
  check('5. team numbers from Real\'s final box: corners 2 and 10, cards 1 and 3, ATA shots 8, LEC shots on target 8', (T2.team || []).map(x => `${x.team} ${x.stat} ${x.actual}`).join(', ') === 'ATA corners 2, LEC corners 10, ATA cards 1, LEC cards 3, ATA shots 8, LEC shots on target 8', (T2.team || []).map(x => `${x.team} ${x.stat} ${x.actual}`));
  const rd = Object.fromEntries((T2.reads || []).map(x => [x.market, `${x.result}/${x.by}`]));
  check('6. yes/no reads: the box decides what it can (both teams to score yes — overruling the review; who scored first from the scorers\' minutes), the review the rest, a penalty stays unknown', rd['both teams to score'] === 'yes/box' && rd['ATA clean sheet'] === 'no/box' && rd['the draw'] === 'no/box' && rd['a goal in the 1st half'] === 'yes/box' && rd['ATA to score first'] === 'yes/box' && rd['a penalty'] === 'unknown/' && rd['ATA to win both halves'] === 'no/review', rd);
  const L = await p.evaluate(() => window.__store['learn:soccer']);
  check('7. the sport\'s track record took all three in', !!L && L.games === 1 && L.partErr.pre.H1.n === 1 && L.teamErr.pre.corners.n === 2 && L.teamErr.pre.cards.n === 2 && L.readRec['both teams to score'].yes === 1 && L.readRec['to score first'].n === 1 && !L.readRec.penalty && L.rec.total.w === 2, L && { parts: Object.keys(L.partErr.pre), team: Object.keys(L.teamErr.pre), reads: Object.keys(L.readRec) });
  const diag = await p.evaluate(() => Object.values(window.__rp.diag.items).map(x => `${x.kind} — ${x.detail}`));
  check('8. the one read the box overruled is in the problem log, and nothing else is', diag.length === 1 && /graded two ways — soccer "both teams to score": the final box says yes, the review said no/.test(diag[0]), diag);
  await sleep(1200);
  const html = await p.evaluate(() => { const sr = document.getElementById('real-predictor').shadowRoot; return sr ? sr.innerHTML : ''; });
  const text = html.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ');
  check('9. the panel opens on the Results tab with the three tables under the picks', /Results 3-0/.test(text) && /Score by part vs actual/.test(text) && /Team numbers vs actual/.test(text) && /Yes \/ no chances vs what happened/.test(text) && /1 more could not be told from the final box/.test(text), (text.match(/Score by part vs actual.{0,160}/) || [text.slice(0, 200)])[0]);
  if (process.env.SHOT) { await p.evaluate(() => { const el = document.getElementById('real-predictor').shadowRoot.querySelector('.body'); if (el) { el.style.maxHeight = 'none'; } }); await p.setViewport({ width: 1400, height: 2000, deviceScaleFactor: 1 }); await sleep(300); await p.screenshot({ path: process.env.SHOT, clip: { x: 940, y: 40, width: 460, height: 1900 } }); } // SHOT=/path/to.png saves a picture of the Results tab
  check('9b. (1.28) the Results tab starts with the strip of the game\'s readings — here the pre-game one, 3-0, the one shown', /<div class="sw rstrip"><button data-which="pre" class="on"[^>]*>Pre-game <b>3-0<\/b>(?: <span class="dim">expected 1\.9<\/span>)?<\/button><\/div>/.test(html), (html.match(/<div class="sw rstrip">.*?<\/div>/) || ['no strip'])[0]);
  check('10. nothing odd on screen', !/undefined|NaN|\[object/.test(text), (text.match(/.{30}(undefined|NaN|\[object).{30}/) || [''])[0]);
  await p.evaluate(() => document.getElementById('real-predictor').shadowRoot.querySelector('[data-act="record"]').click()); await sleep(400);
  const recText = (await p.evaluate(() => document.getElementById('real-predictor').shadowRoot.innerHTML)).replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ');
  check('11. 📈 the track record says every finished game is graded on its tables too (the tallies themselves appear after a few games)', /the reading's own tables \(score by part, team numbers, yes \/ no chances\)/.test(recText) && /SOCCER 1 graded/.test(recText) && !/undefined|NaN/.test(recText), (recText.match(/SOCCER.{0,80}/) || [''])[0]);
  await sleep(800); // (1.28: opening 📈 measures the storage in slices, then draws again)
  const recText2 = (await p.evaluate(() => document.getElementById('real-predictor').shadowRoot.innerHTML)).replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ');
  check('11b. (1.28) 📈 counts pre-game and in-game readings apart and says what is stored (the measure made on opening it)', /SOCCER 1 graded reading \(1 pre-game · 0 in-game\)/.test(recText2) && /Stored: learner \S+ (KB|bytes) \(1 sport\) · saved readings \S+ (KB|bytes) \(\d+ readings? of \d+ games?[^;]*; [1-9]\d* reviewed, \d+ waiting/.test(recText2) && !/undefined|NaN|\[object/.test(recText2), [(recText2.match(/SOCCER.{0,60}/) || [''])[0], (recText2.match(/Stored:.{0,200}/) || ['no storage line'])[0]]);
  // nineteen more games like it, and the next reading of this sport is told
  const block = await p.evaluate(key => { const r = window.__store[key]; for (let i = 0; i < 19; i++) { const L2 = window.__store['learn:soccer']; L2.games++; L2.gamesBy.pre++; for (const x of r.graded.tables.parts) { const e = L2.partErr.pre[x.part]; e.n++; e.tot += x.pa + x.ph - x.aa - x.ah; e.totA += Math.abs(x.pa + x.ph - x.aa - x.ah); e.mar += x.ph - x.pa - (x.ah - x.aa); e.marA += Math.abs(x.ph - x.pa - (x.ah - x.aa)); } window.GM_setValue('learn:soccer', L2); } return window.__rp.learnBlock('soccer'); }, `pred:soccer:${GID}`);
  check('12. after twenty such games the next reading is told its first halves run low, as the part to correct (feedback batch, Dec 28 2026: from 20 games on, past chance)', /^Your H1 totals before the game have run 1\.8 too low over 20 games, more than chance gives: add about 0\.9\.$/m.test(block), (block.match(/Your [^\n]*/g) || [block.slice(0, 200)]).join(' | '));
  const wanted = paths.filter(x => !/\/feed$/.test(x));
  check('13. Real was only read, and only for what the review needs (light, stats and — 1.37 — the chat of that game)', [...methods].join() === 'GET' && wanted.filter(x => /\/stats$/.test(x)).length >= 1 && wanted.every(x => new RegExp(`^/games/${GID}/sport/soccer/`).test(x) || new RegExp(`^/comments/type/game/entity/${GID}(\\?|$)`).test(x) || /^\/games\/soccer\/day\//.test(x) || /^\/teams\//.test(x)), [...new Set(wanted)]);
  console.log(`Real methods: ${[...methods].join(',') || 'none'} · non-GET: ${[...methods].filter(m => m !== 'GET').length}`);
  console.log('errors ' + JSON.stringify(errs));
  console.log(`${checks} checks, ${wrong} wrong`);
  await b.close();
  if (wrong || errs.length) process.exitCode = 1;
})();
