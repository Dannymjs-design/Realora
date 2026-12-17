// 1.67.0 (l), in a browser — the panel runs better, and nothing it shows changes (the user, Dec 17 2026: "Also check if there is any code
// that can help the panel run better"; Dec 13: "i dont want to reduce what we have and i dont want to mess anything up"). A Real-like page
// whose stand-in socket pushes the clock into Real's own live game store (as tests/projlive.js); a saved pre-game reading with team picks
// and a prop, and a learner record of a full season. With the panel open on Team picks while the game is on:
//  - the live lines tick with Real's clock, each showing what its own numbers say at the clock shown (the ticker reads a line's data-*
//    once now — Chrome's own dataset, not a stand-in);
//  - the learner is read from storage a few times in 10 s, not ~90 times a second (learnedSd's record kept a moment — lrnRO);
//  - a review graded while it runs (another tab's write) is picked up within LRN_MS;
//  - GET only, no page errors.
//   node tests/v167l.js          (RP_FILE=<an older copy> runs it against that copy: the storage check fails on 1.66.0)
const puppeteer = require('puppeteer');
const fs = require('fs'), path = require('path');
const FILE = process.env.RP_FILE || path.join(__dirname, '..', 'real-predictor.user.js');
const script = fs.readFileSync(FILE, 'utf8').replace('saver: true }', 'saver: false }')
  .replace('}, 36000);', '}, 4000);').replace("attachShadow({ mode: 'closed' })", "attachShadow({ mode: 'open' })").replace('const CLOCK_READ_MS = 9000;', 'const CLOCK_READ_MS = 1500;');
const now = Date.now(), T = { 1: { id: 1, key: 'IND', name: 'Pacers' }, 2: { id: 2, key: 'CLE', name: 'Cavaliers' } };
const game0 = { id: 77, sport: 'nba', season: 2026, status: 'inprogress', awayTeamId: 1, homeTeamId: 2, awayTeam: T[1], homeTeam: T[2], dateTime: new Date(now - 50 * 60000).toISOString(), period: 2, periodName: '2nd', timeRemainingMinutes: 9, timeRemainingSeconds: 42, awayTeamScore: 28, homeTeamScore: 33, overUnder: 221.5 };
const sv = o => Object.entries(o).map(([label, value]) => ({ label, value }));
const pl = (teamId, first, last, stats) => ({ teamId, playerId: first + last, player: { firstName: first, lastName: last }, statValues: sv(stats) });
const stats = { gameBoxScore: { periods: [{ label: '1st', awayTeamScore: 20, homeTeamScore: 31 }, { label: '2nd', awayTeamScore: 8, homeTeamScore: 2 }], teamBoxScores: [{ teamId: 1, statValues: sv({ '3fg': '4/11', reb: 14, ast: 6 }) }, { teamId: 2, statValues: sv({ '3fg': '5/12', reb: 16, ast: 8 }) }] },
  playerBoxScores: [pl(1, 'Pascal', 'Siakam', { min: 20, pts: 14, reb: 3, ast: 2, '3fg': '2/4', fg: '6/11', fts: '0/0', pf: 2 }), pl(2, 'Jarrett', 'Allen', { min: 18, pts: 10, reb: 7 }), pl(1, 'Tyrese', 'Haliburton', { min: 19, pts: 8 }), pl(2, 'Donovan', 'Mitchell', { min: 20, pts: 15 })] };
const tp = (market, pick, team, conf, extra = {}) => ({ market, pick, team, counts: 'score', confidence: conf, reason: 'r', against: 'a', ...extra });
const rec = { at: now - 70 * 60000, ver: '1.66.0', start: game0.dateTime, kind: 'pre', label: 'IND @ CLE', sport: 'nba', names: { a: ['IND', 'Indiana', 'Pacers'], h: ['CLE', 'Cleveland', 'Cavaliers'] }, bar: 60, frac: 1, fracRaw: 1,
  pred: { summary: 's', winner: { team: 'Cavaliers', win_probability: 64 }, projected_points: { away: 108, home: 116 },
    team_picks: [tp('Moneyline', 'CLE', 'CLE', 66), tp('Spread', 'CLE -4.5', 'CLE', 62), tp('Total Points', 'Over 210.5', 'game', 72), tp('CLE Team Total', 'Over 108.5', 'CLE', 65)],
    player_props: [{ player: 'Pascal Siakam', team: 'IND', market: 'Points', line: '20.5', pick: 'over', projection: 24, range_low: 16, range_high: 32, confidence: 66, reason: 'r', against: 'a' }],
    period_points: [{ period: 'Q1', away: 27, home: 29 }, { period: 'Q2', away: 27, home: 29 }, { period: 'Q3', away: 27, home: 29 }, { period: 'Q4', away: 27, home: 29 }],
    team_stats: [], market_reads: [], player_projections: [{ player: 'Pascal Siakam', team: 'IND', stats: [{ stat: 'MIN', value: 34 }, { stat: 'PTS', value: 24, low: 16, high: 32 }] }] } };
// a learner of a full season (its spreads read by the tracker for every line), padded as a user's grows: ~60 KB
const statErr = {}; for (let i = 0; i < 400; i++) statErr['STAT' + i] = { n: 40 + i, sum: 12.5 * i, abs: 31.25, sq: 100.5 + i, rn: 20, in: 15, below: 3, above: 2 };
const learn = sd => ({ games: 150, calibV: 2, rec: {}, calib: {}, calibScript: {}, statErr, playbook: [], updatedAt: now - 864e5, shown: { w: 80, l: 70 }, score: { pre: { n: 150, nt: 150, mar: 150 * sd * sd, tot: 150 * 4 * sd * sd, team: 150 * sd * sd }, live: { n: 60, nt: 60, mar: 60 * sd * sd, tot: 60 * 4 * sd * sd, team: 60 * sd * sd } }, range: { n: 0, in: 0, below: 0, above: 0 }, mix: {}, calibBy: {}, partErr: {}, teamErr: {}, readRec: {}, readBands: {}, projErr: {}, gen: {} });
const store0 = { settings: { apiKey: 'sk-ant-test', model: 'claude-sonnet-5-5', auto: false, dailyBudget: 30, open: true, pinned: true, minConf: 60, learn: true }, 'pred:nba:77': rec, 'learn:nba': learn(12) };
const page = `<!doctype html><html><head><title>Pacers vs Cavaliers Live Score | Real Sports App</title></head><body style="background:#000;color:#ddd"><h1>Game</h1><script>
self.webpackChunkreal = self.webpackChunkreal || [];
var nodeFetch = (function () { var r = self; var t = r.fetch; return t; })();
var map = {}; var GameStore = { map: map, AddGames: function (o) { o.games.forEach(function (g) { var k = g.sport + '_' + g.id; map[k] = Object.assign(map[k] || {}, g); }); }, GetGame: function (o) { return map[o.sport + '_' + o.gameId] || null; } };
var req = function (id) { return String(id) === '46367' ? { Z: GameStore } : {}; }; req.m = { 101: function () {}, 46367: function () { /* class GameStore { AddGames GetGame } */ } };
self.webpackChunkreal.push = function (d) { if (d && typeof d[2] === 'function') d[2](req); return Array.prototype.push.call(this, d); };
GameStore.AddGames({ games: [${JSON.stringify(game0)}] });
nodeFetch('https://web.realapp.com/games/77/sport/nba/feed', { headers: { 'real-request-token': 't' + Date.now() } }).then(function (v) { return v.json(); });
setInterval(function () { nodeFetch('https://web.realapp.com/livefeed/all/feed', { headers: { 'real-request-token': 't' + Date.now() } }).then(function (v) { return v.json(); }); }, 20000);
window.__sock = { running: false, left: 9 * 60 + 42 };
setInterval(function () { var s = window.__sock; if (!s.running) return; s.left = Math.max(0, s.left - 1); GameStore.AddGames({ games: [{ id: 77, sport: 'nba', timeRemainingMinutes: Math.floor(s.left / 60), timeRemainingSeconds: s.left % 60 }] }); window.__tell && window.__tell({ timeRemainingMinutes: Math.floor(s.left / 60), timeRemainingSeconds: s.left % 60 }); }, 1000);
</script></body></html>`;
let checks = 0, wrong = 0;
const check = (what, ok, got) => { checks++; if (!ok) wrong++; console.log(`${ok ? 'ok   ' : 'WRONG'} ${what}${got !== undefined ? ` → ${typeof got === 'string' ? got : JSON.stringify(got)}` : ''}`); };
const sleep = ms => new Promise(r => setTimeout(r, ms));
(async () => {
  const b = await puppeteer.launch({ args: ['--no-sandbox'] });
  const errs = [], methods = new Set();
  const stand = `window.__store = ${JSON.stringify(store0)}; window.__reads = {};
    window.GM_getValue=k=>{ const f = String(k).replace(/:.*$/, ':'); window.__reads[f] = (window.__reads[f] || 0) + 1; return window.__store[k]===undefined?undefined:JSON.parse(JSON.stringify(window.__store[k])); };
    window.GM_setValue=(k,v)=>{window.__store[k]=JSON.parse(JSON.stringify(v));}; window.GM_deleteValue=k=>{delete window.__store[k];};
    window.unsafeWindow=window; window.GM_listValues=()=>Object.keys(window.__store); window.GM_setClipboard=()=>{}; window.GM_info={script:{version:'1.66.0'}};
    window.GM_xmlhttpRequest=o=>{setTimeout(()=>o.onload({status:500,responseText:'{}'}),10)};`;
  const pg = await b.newPage(); await pg.setViewport({ width: 1400, height: 1100 });
  pg.on('pageerror', e => errs.push(String(e)));
  const game = { ...game0 };
  await pg.exposeFunction('__tell', o => { Object.assign(game, o); });
  await pg.setRequestInterception(true);
  pg.on('request', r => { const u = r.url();
    if (u.startsWith('https://www.realapp.com/')) return r.respond({ contentType: 'text/html', body: page });
    if (u.startsWith('https://web.realapp.com/')) { const cors = { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*' };
      if (r.method() === 'OPTIONS') return r.respond({ status: 204, headers: cors, body: '' }); methods.add(r.method());
      const p = u.split('?')[0]; let body = {};
      if (/\/games\/77\/sport\/nba\/(light|feed)$/.test(p)) body = { game };
      else if (/\/games\/77\/sport\/nba\/stats$/.test(p)) body = stats;
      return r.respond({ contentType: 'application/json', headers: cors, body: JSON.stringify(body) }); }
    return r.continue(); });
  await pg.evaluateOnNewDocument(stand + '\n' + script);
  await pg.goto('https://www.realapp.com/IndCleGame1');
  await sleep(5000);
  await pg.evaluate(() => { const r = document.getElementById('real-predictor').shadowRoot; r.querySelector('[data-tab="team"]')?.click(); });
  await pg.evaluate(() => { window.__sock.running = true; });
  await sleep(6000);
  const grab = () => pg.evaluate(() => {
    const r = document.getElementById('real-predictor')?.shadowRoot; if (!r) return null;
    const secs = s => { const m = /^(\d+):(\d+)(?:\.(\d))?$/.exec(String(s || '').trim()); return m ? +m[1] * 60 + +m[2] + (m[3] ? +m[3] / 10 : 0) : NaN; };
    // each ticking line: what it shows against what its own numbers make of the time it shows (h + m × left / s; a held count h + m)
    const lines = [...r.querySelectorAll('.lt[data-t="1"]')].map(lt => { const d = lt.dataset, lc = lt.querySelector('.lc'), lp = lt.querySelector('.lp'); const left = lc ? secs(lc.textContent) : NaN, shown = lp ? parseFloat(String(lp.textContent).replace('−', '-')) : NaN;
      const want = d.hd === '1' ? +d.h + +d.m : +d.h + +d.m * Math.max(0, Math.min(1, left / Math.max(1, +d.s)));
      return { k: d.k || '', left, shown, want, txt: (lc ? lc.textContent : '') + ' ' + (lp ? lp.textContent : '') }; });
    return { lines, bad: /\bNaN\b|\bundefined\b|\bnull%/.test(r.textContent), clock: lines.find(l => Number.isFinite(l.left))?.left };
  });
  const g1 = await grab(); await sleep(3000); const g2 = await grab();
  const num = g => g.lines.filter(l => l.k !== 'margin' && Number.isFinite(l.left) && Number.isFinite(l.shown) && Number.isFinite(l.want));
  check('Team picks in play: lines tick with Real\'s clock (their clocks ran ~3 s in 3 s)', !!g1 && g1.lines.length >= 3 && g1.clock - g2.clock > 1.5 && g1.clock - g2.clock < 4.5, { n: g1 && g1.lines.length, c1: g1 && g1.clock, c2: g2 && g2.clock });
  check('…each shows what its own numbers say at the clock it shows (Chrome\'s dataset, read once a line)', num(g2).length >= 1 && num(g2).every(l => Math.abs(l.shown - l.want) <= 0.06 || Math.abs(l.shown - l.want) / Math.max(1, Math.abs(l.want)) < 0.002), num(g2).map(l => [l.txt, +l.want.toFixed(3)]));
  check('…nothing odd in the panel (NaN, undefined)', !g2.bad);
  // the learner's reads over 10 s of play
  const r0 = await pg.evaluate(() => ({ ...window.__reads })); await sleep(10000); const r1 = await pg.evaluate(() => ({ ...window.__reads }));
  const per = f => ((r1[f] || 0) - (r0[f] || 0)) / 10;
  check('the learner read from storage a few times in 10 s of play — never again for every line, every frame (1.66.0: ~90 a second on a live game\'s Team picks)', per('learn:') <= 2 && per('learnbak:') <= 2, { learn: per('learn:'), learnbak: per('learnbak:') });
  // another tab grades a review: the spreads move within LRN_MS
  const before = await pg.evaluate(() => [...document.getElementById('real-predictor').shadowRoot.querySelectorAll('.lt[data-t="1"]')].map(x => x.closest('.pick, .best, .row, div')?.textContent || '').join('|'));
  await pg.evaluate(l => { window.__store['learn:nba'] = l; }, learn(3)); await sleep(9000);
  const after = await pg.evaluate(() => [...document.getElementById('real-predictor').shadowRoot.querySelectorAll('.lt[data-t="1"]')].map(x => x.closest('.pick, .best, .row, div')?.textContent || '').join('|'));
  const rd = await pg.evaluate(() => ({ ...window.__reads }));
  check('…a review graded in another tab (the learner\'s record written under it) is read again within 2 s of the next ask', (rd['learn:'] || 0) > (r1['learn:'] || 0) && before !== after, { reads: (rd['learn:'] || 0) - (r1['learn:'] || 0) });
  console.log('Real methods', JSON.stringify([...methods]));
  check('GET only to Real', methods.size > 0 && [...methods].every(m => m === 'GET'), [...methods]);
  console.log(`${checks} checks, ${wrong} wrong`);
  console.log('errors', JSON.stringify(errs));
  await b.close();
})();
