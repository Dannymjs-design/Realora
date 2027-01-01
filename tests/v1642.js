// 1.64.2, in a browser: ⚙ "Keep Real's answers" with no API key — a helper browser signed in to Real (the user, Dec 15 2026, of a bot
// signed in on his account: "build the save Real's answers option for the bot as long as its not using credit"). IND @ CLE three hours
// before its start:
//   - with no key the panel asks Claude nothing; it gathers the game on screen as a reading would (GET only) and keeps Real's answers —
//     never Real's chat, never a price (Real's lines kept as names and numbers)
//   - 🔧 "Save Real's answers" makes the file (one answer a line)
//   - tools/watch/answers.js lists the game in the file, then replays it into the panel with an agent's stand-in answering Claude through
//     the folder bridge: the reading is made from the file alone (Real never asked), saved and shown, no page error, nothing but GETs
const puppeteer = require('puppeteer');
const fs = require('fs'), path = require('path'), os = require('os'), { spawn, execFileSync } = require('child_process');
const ROOT = path.join(__dirname, '..');
const script = fs.readFileSync(path.join(ROOT, 'real-predictor.user.js'), 'utf8').replace('saver: true }', 'saver: false, onStats: false }').replace('const GAME_VIEW = false;', 'const GAME_VIEW = true;').replace("attachShadow({ mode: 'closed' })", "attachShadow({ mode: 'open' })")
  .replace('setInterval(() => { raTick(); }, 18000);', 'setInterval(() => { raTick(); }, 1500);');
const T = { 1: { id: 1, key: 'IND', name: 'Pacers' }, 2: { id: 2, key: 'CLE', name: 'Cavaliers' }, 9: { id: 9, key: 'BOS', name: 'Celtics' } };
const START = Math.round((Date.now() + 3 * 3600e3) / 60000) * 60000;
const game = { id: 77, sport: 'nba', season: 2027, status: 'scheduled', awayTeamId: 1, homeTeamId: 2, awayTeam: T[1], homeTeam: T[2], dateTime: new Date(START).toISOString(), period: 0, awayTeamScore: 0, homeTeamScore: 0, isClosed: false, gameEndDateTime: null, pointSpread: -4.5, overUnder: 221.5, odds: { homeMoneyline: -180 } };
const past = (id, t, i) => ({ id, sport: 'nba', season: 2027, status: 'final', isClosed: true, awayTeamId: t, homeTeamId: 9, awayTeam: T[t], homeTeam: T[9], dateTime: new Date(Date.now() - (i + 1) * 864e5).toISOString(), awayTeamScore: 104 + i, homeTeamScore: 99, period: 4, periodName: 'Final' });
const PAST = Object.fromEntries([1, 2].flatMap(t => [0, 1, 2, 3, 4, 5].map(i => { const id = t * 100 + i; return [id, past(id, t, i)]; })));
const sv = o => Object.entries(o).map(([label, value]) => ({ label, value }));
const boxOf = g => ({ playerBoxScores: [{ teamId: g.awayTeamId, playerId: g.awayTeamId * 10 + 1, player: { firstName: 'A', lastName: `Player${g.awayTeamId}` }, statValues: sv({ min: 34, pts: 22, reb: 6, ast: 5 }) }],
  gameBoxScore: { periods: [{ label: '1st', awayTeamScore: 26, homeTeamScore: 25 }, { label: '2nd', awayTeamScore: 26, homeTeamScore: 25 }, { label: '3rd', awayTeamScore: 26, homeTeamScore: 25 }, { label: '4th', awayTeamScore: g.awayTeamScore - 78, homeTeamScore: 24 }], teamBoxScores: [] } });
const ODDS = { groups: [{ id: 1, title: 'Spread' }], markets: [{ id: 10, oddsGroupId: 1, displayName: 'Spread', marketType: 'spread', status: 'open', outcomes: [{ label: 'CLE', line: -4.5, formattedLine: '-4.5', price: 1.91, americanOdds: -110, status: 'open' }, { label: 'IND', line: 4.5, formattedLine: '+4.5', price: 1.91, americanOdds: -110, status: 'open' }] }] };
const READ = { summary: 'CLE by 8.', winner: { team: 'CLE', win_probability: 69, projected_score: 'IND 104 - CLE 112' }, projected_points: { away: 104, home: 112 },
  team_picks: [], player_props: [], player_projections: [], key_factors: ['k'], risks: ['r'], poll_picks: [], team_stats: [], market_reads: [],
  period_points: [{ period: 'Q1', away: 26, home: 28 }, { period: 'Q2', away: 26, home: 28 }, { period: 'Q3', away: 26, home: 28 }, { period: 'Q4', away: 26, home: 28 }] };
const PICKS = { team_picks: [{ market: 'Spread', pick: 'CLE -4.5', confidence: 66, team: 'CLE', counts: 'score', projection: 8, reason: 'r', against: 'a', risk: 'GAME SCRIPT: r', risk_clear: 70 }], player_props: [], poll_picks: [] };
const page = `<!doctype html><html><head><title>Pacers vs Cavaliers | Real Sports App</title></head><body style="background:#000;color:#ddd"><h1>Game</h1><script>
const appFetch=window.fetch; setTimeout(()=>appFetch('https://web.realapp.com/games/77/sport/nba/feed',{headers:{'real-request-token':'t'+Date.now()}}),300); setInterval(()=>appFetch('https://web.realapp.com/livefeed/all/feed',{headers:{'real-request-token':'t'+Date.now()}}),2000);</script></body></html>`;
let checks = 0, wrong = 0;
const check = (what, ok, got) => { checks++; if (!ok) wrong++; console.log(`${ok ? 'ok   ' : 'WRONG'} ${what}${got !== undefined && !ok ? ` → ${typeof got === 'string' ? got : JSON.stringify(got)}` : ''}`); };
const sleep = ms => new Promise(r => setTimeout(r, ms));

(async () => {
  const TMP = fs.mkdtempSync(path.join(os.tmpdir(), 'v1642-'));
  const b = await puppeteer.launch({ args: ['--no-sandbox'] });
  const p = await b.newPage(); await p.setViewport({ width: 1400, height: 1300 });
  const errs = [], methods = new Set(), reads = [];
  p.on('pageerror', e => errs.push(String(e)));
  await p.setRequestInterception(true);
  p.on('request', async r => { const u = r.url();
    if (u.startsWith('https://www.realapp.com/')) return r.respond({ contentType: 'text/html', body: page });
    if (u.startsWith('https://web.realapp.com/')) { const cors = { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*' };
      if (r.method() === 'OPTIONS') return r.respond({ status: 204, headers: cors, body: '' }); methods.add(r.method());
      const path0 = u.replace('https://web.realapp.com', ''), pth = path0.split('?')[0]; let body = {}, m;
      if (!/^\/livefeed\//.test(pth) && !/^\/games\/77\/sport\/nba\/feed$/.test(pth)) reads.push(pth);
      if (pth === '/games/77/sport/nba/light') body = { game };
      else if ((m = /^\/games\/(\d+)\/sport\/nba\/light$/.exec(pth)) && PAST[m[1]]) body = { game: PAST[m[1]] };
      else if ((m = /^\/games\/(\d+)\/sport\/nba\/stats$/.exec(pth)) && PAST[m[1]]) body = boxOf(PAST[m[1]]);
      else if ((m = /^\/teams\/(\d+)\/sport\/nba$/.exec(pth)) && T[m[1]]) body = { team: T[m[1]] };
      else if ((m = /^\/teams\/([12])\/sport\/nba\/recentgames$/.exec(pth))) body = { games: Object.values(PAST).filter(g => g.awayTeamId === +m[1]) };
      else if (/^\/odds\/markets$/.test(pth)) body = ODDS;
      else if (/^\/comments\//.test(pth)) body = { comments: [{ id: 1, text: 'a chat line from someone', user: { userName: 'someone' } }] };
      else if (/^\/games\/77\/sport\/nba\/posts$/.test(pth)) body = { posts: [{ id: 5, text: 'Who wins?', user: { userName: 'poster' }, userId: 99 }] };
      try { return await r.respond({ contentType: 'application/json', headers: cors, body: JSON.stringify(body) }); } catch { return; } }
    return r.continue(); });
  await p.evaluateOnNewDocument(`window.__store={"settings":{"apiKey":"","model":"claude-sonnet-5-5","auto":true,"dailyBudget":30,"open":true,"pinned":true,"minConf":60,"learn":false,"keepAnswers":true}};
    window.GM_getValue=k=>window.__store[k]===undefined?undefined:JSON.parse(JSON.stringify(window.__store[k])); window.GM_setValue=(k,v)=>{window.__store[k]=JSON.parse(JSON.stringify(v))}; window.GM_deleteValue=k=>{delete window.__store[k]};
    window.unsafeWindow=window; window.GM_listValues=()=>Object.keys(window.__store); window.GM_setClipboard=()=>{}; window.GM_info={script:{version:'1.64.2'}};
    window.__claude=0; window.GM_xmlhttpRequest=o=>{ if(/anthropic/.test(String(o.url))) window.__claude++; setTimeout(()=>o.onerror&&o.onerror({status:0}),5); return {abort(){}}; };
    const co=URL.createObjectURL.bind(URL); URL.createObjectURL=b=>{ try{ b.text().then(t=>{ window.__file=t; }); }catch(e){} return co(b); };`);
  await p.evaluateOnNewDocument(script);
  await p.goto('https://www.realapp.com/PacersCavs');
  const txt = () => p.evaluate(() => { const h = document.getElementById('real-predictor'); return h && h.shadowRoot ? h.shadowRoot.textContent.replace(/\s+/g, ' ') : ''; });
  const click = sel => p.evaluate(sel => { const h = document.getElementById('real-predictor'); const el = h && h.shadowRoot && h.shadowRoot.querySelector(sel); if (el) { el.click(); return true; } return false; }, sel);
  { const t0 = Date.now(); while (!reads.includes('/teams/2/sport/nba/recentgames') && Date.now() - t0 < 60000) await sleep(500); }
  { let n = -1, still = 0; const t0 = Date.now(); while (still < 6 && Date.now() - t0 < 90000) { await sleep(1000); if (reads.length === n) still++; else { still = 0; n = reads.length; } } } // (the gathering's end: no read for 6 s)
  const a = await txt();
  check('no key: the panel says to add one, and ⚙ shows "Keep Real\'s answers" ticked with what is kept', /Add your Claude API key|API key/.test(a) && /Keep Real's answers/.test(a) && /kept since|Nothing kept yet/.test(a), a.slice(0, 300));
  check('…the game on screen gathered as a reading would — its light, box, players, both sides\' pages and recent games — GET only', ['/games/77/sport/nba/light', '/games/77/sport/nba/players', '/teams/1/sport/nba', '/teams/2/sport/nba/recentgames'].every(x => reads.includes(x)) && [...methods].every(m => m === 'GET'), { reads: reads.slice(0, 20), methods: [...methods] });
  check('…and Claude was never asked (nothing spent)', (await p.evaluate(() => window.__claude)) === 0);
  // 🔧 → Save Real's answers
  const ok = /Save Real's answers/.test(await txt()); // (with no key ⚙ is all the panel shows: the button is under the box there, as in 🔧)
  const saved = await click('[data-act="raFile"]');
  { const t0 = Date.now(); while (!(await p.evaluate(() => window.__file)) && Date.now() - t0 < 10000) await sleep(300); }
  const file = String(await p.evaluate(() => window.__file) || ''), lines = file.trim().split('\n');
  let head = {}; try { head = JSON.parse(lines[0]); } catch { /* checked */ }
  check('⚙ / 🔧 "Save Real\'s answers" makes the file: a line saying what it is, then one answer a line', ok && saved && head.realPredictorAnswers === 1 && head.n === lines.length - 1 && lines.length > 10, { ok, saved, n: head.n, lines: lines.length });
  const zlib = require('zlib'), all = lines.slice(1).map(l => { const x = JSON.parse(l); return { p: x.p, t: x.z ? zlib.gunzipSync(Buffer.from(x.z, 'base64')).toString('utf8') : JSON.stringify(x.b) }; });
  const oddsL = all.find(x => /^\/odds\/markets/.test(x.p)), lightL = all.find(x => x.p === '/games/77/sport/nba/light'), postsL = all.find(x => /\/posts$/.test(x.p));
  check('…never Real\'s chat (/comments); never a price — Real\'s lines as names and numbers, the game\'s odds taken out (its spread and total kept)', !all.some(x => /^\/comments\//.test(x.p)) && oddsL && /-4\.5/.test(oddsL.t) && !/price|americanOdds|1\.91|-110/.test(oddsL.t) && lightL && !/odds|Moneyline|-180/.test(lightL.t) && /"pointSpread":-4.5/.test(lightL.t), [oddsL && oddsL.t.slice(0, 160), lightL && lightL.t.slice(0, 160)]);
  check('…no person\'s name on a post, nothing of a key, the settings or a sign-in', postsL && !/someone|poster|userId|"user"/.test(postsL.t) && !/sk-ant|apiKey|real-request-token|settings/.test(file), postsL && postsL.t);
  await b.close();
  const F = path.join(TMP, 'answers.jsonl'); fs.writeFileSync(F, file);
  // the replay tool: the games in the file
  const tool = path.join(ROOT, 'tools', 'watch', 'answers.js');
  const list = execFileSync(process.execPath, [tool, F], { encoding: 'utf8' });
  check('tools/watch/answers.js lists the game in the file (GAME=nba:77, IND @ CLE)', /GAME=nba:77\s+IND @ CLE/.test(list), list);
  // …and replays it: an agent's stand-in answers Claude through the folder bridge
  const OUT = path.join(TMP, 'out'), env = { ...process.env, GAME: 'nba:77', OUT, STEP: '300', WAIT: '25', TO: new Date(JSON.parse(lines[lines.length - 1]).t + 60000).toISOString(), SCRIPT: path.join(ROOT, 'real-predictor.user.js') };
  const kid = spawn(process.execPath, [tool, F], { env, stdio: ['ignore', 'pipe', 'pipe'] }); let klog = ''; kid.stdout.on('data', d => { klog += d; }); kid.stderr.on('data', d => { klog += d; });
  const answered = new Set(), t0 = Date.now();
  while (!fs.existsSync(path.join(OUT, 'DONE')) && Date.now() - t0 < 300000) {
    for (const d of fs.existsSync(OUT) ? fs.readdirSync(OUT).filter(x => /^req_\d+_/.test(x)) : []) {
      if (answered.has(d) || !fs.existsSync(path.join(OUT, d, 'meta.json'))) continue;
      const step = d.replace(/^req_\d+_/, ''); fs.writeFileSync(path.join(OUT, d, 'answer.json'), JSON.stringify(step === 'picks' ? PICKS : step === 'review' ? { picks: [] } : READ)); answered.add(d);
    }
    await sleep(1000);
  }
  try { kid.kill(); } catch { /* ended */ }
  const s0 = path.join(OUT, 's00'), pan = fs.existsSync(path.join(s0, 'panel2.txt')) ? fs.readFileSync(path.join(s0, 'panel2.txt'), 'utf8') : '';
  const preds = fs.existsSync(path.join(s0, 'preds2.json')) ? JSON.parse(fs.readFileSync(path.join(s0, 'preds2.json'), 'utf8')) : {};
  const ers = fs.existsSync(path.join(OUT, 'errors.json')) ? JSON.parse(fs.readFileSync(path.join(OUT, 'errors.json'), 'utf8')) : null;
  const reqs = [...answered].map(x => x.replace(/^req_\d+_/, ''));
  check('…the replay: the reading is made from the file alone, Claude answered through the bridge (req_NN_reading, req_NN_picks)', reqs.includes('reading') && reqs.includes('picks'), { reqs, log: klog.slice(-600) });
  // (1.69.0: one minus on one screen — the panel writes "CLE −4.5" as the card does, k1 and the review's R4)
  check('…saved and shown: CLE −4.5 on the panel, pred:nba:77 saved', /CLE [-−]4\.5/.test(pan) && !!(preds['pred:nba:77'] && preds['pred:nba:77'].pred), pan.slice(0, 400));
  check('…no page error, nothing but GETs to "Real", nothing sent outside', ers && !ers.errs.length && !ers.aborted.some(x => /^(POST|PUT|DELETE)/.test(x)), ers);
  const unk = Object.keys((ers && ers.unknown) || {});
  check('…every read the reading made was in the file (only the pool\'s past days are not — seedPool\'s head start after a reading, which the helper never makes)', ers && unk.every(k => /^\/games\/nba\/day\//.test(k)), unk);
  console.log(`errors ${JSON.stringify(errs)} · Real methods ${JSON.stringify([...methods])}`);
  if (process.env.KEEP) console.log(`kept ${TMP}`); else fs.rmSync(TMP, { recursive: true, force: true });
  console.log(`\n${checks} checks, ${wrong} wrong`);
  process.exit(wrong ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
