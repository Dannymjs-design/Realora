// 1.34, in a browser — the cards rebuilt (the user: "a pre game and live, for the live it would in real time have the percentages move as
// well as the percentage colors, if the percentage start dropping below our threshold it gets removed and replaced, hit picks can stay just
// minimized … cards are actively moving around animated"; "Put the buttons on top of the panel"; "hidden reading message while its in
// automatic and already shows the games picks"). Real's page here is clock.js's: a webpack GameStore its stand-in socket pushes game
// updates into. Checked:
//  - a live game opens on the Live board: every reading's lines, one a question, each with its chance NOW in its grade's colour; Pre-game
//    shows the pre-game reading's cards, Live comes back; the buttons sit on top of the panel;
//  - Real's store pushes a score: the chances move and their colours with them, the cards slide to their new places (Web Animations), a line
//    that falls under your bar leaves for the dropped list — no new reading, no Claude call;
//  - an automatic reading of a game whose picks are on screen is a blue LED on the Live tab (1.47 — no "updating" word), not a working line
//    over the picks; a tap on the LED shows the working line with Pause and Cancel;
//  - (1.47) on Live the cards move slowly, one after another (200 ms apart), never in a batch; an update plays in: the halftime look lands over the Live board — its changes a step at a time from the top (the tiles, then
//    the cards: a changed chance counting to its new number with a blue glow, new cards fading in on their turn), not all at once;
//  - GET only to Real.
const puppeteer = require('puppeteer');
const fs = require('fs');
const script = fs.readFileSync(require('path').join(__dirname, '..', 'real-predictor.user.js'), 'utf8').replace('saver: true }', 'saver: false, onStats: false }').replace('const GAME_VIEW = false;', 'const GAME_VIEW = true;')
  .replace('}, 36000);', '}, 4000);').replace('Date.now() - lastLiveCheck < 69000', 'Date.now() - lastLiveCheck < 3000').replace('Date.now() - lastAutoRun < 180000', 'Date.now() - lastAutoRun < 3000').replace("attachShadow({ mode: 'closed' })", "attachShadow({ mode: 'open' })");
const now = Date.now(), T = { 1: { id: 1, key: 'IND', name: 'Pacers' }, 2: { id: 2, key: 'CLE', name: 'Cavaliers' } };
const game0 = { id: 77, sport: 'nba', season: 2026, status: 'inprogress', awayTeamId: 1, homeTeamId: 2, awayTeam: T[1], homeTeam: T[2], dateTime: new Date(now - 50 * 60000).toISOString(), period: 2, periodName: '2nd', timeRemainingMinutes: 9, timeRemainingSeconds: 42, awayTeamScore: 28, homeTeamScore: 39 };
const pl = (teamId, first, last, stats) => ({ teamId, playerId: first + last, player: { firstName: first, lastName: last }, statValues: Object.entries(stats).map(([label, value]) => ({ label, value })) });
const stats = { gameBoxScore: { periods: [{ label: '1st', awayTeamScore: 20, homeTeamScore: 31 }], teamBoxScores: [] }, playerBoxScores: [pl(1, 'Pascal', 'Siakam', { min: 20, pts: 14, reb: 3 }), pl(2, 'Jarrett', 'Allen', { min: 18, pts: 10, reb: 7 })] };
const names = { a: ['IND', 'Indiana', 'Pacers'], h: ['CLE', 'Cleveland', 'Cavaliers'] };
const tp = (market, pick, confidence, team, more = {}) => ({ market, pick, confidence, team, counts: 'score', reason: `${market}: GAME SCRIPT says so`, against: 'a', risk: 'GAME SCRIPT: a run', risk_clear: 70, ...more });
const pre = { at: now - 3 * 3600e3, ver: '1.33.0', start: game0.dateTime, kind: 'pre', label: 'IND @ CLE', sport: 'nba', names, bar: 60, live: null,
  pred: { summary: 'CLE by a few.', winner: { team: 'CLE', win_probability: 70 }, projected_points: { away: 108, home: 116 }, team_picks: [tp('Spread', 'CLE -4.5', 68, 'CLE'), tp('Total Points', 'Over 216.5', 64, 'game')],
    player_props: [{ player: 'Pascal Siakam', market: 'Points', line: '21.5', pick: 'over', projection: 23, confidence: 63, range_low: 15, range_high: 31, reason: 'r' }] } };
const live = { at: now - 60000, ver: '1.33.0', start: game0.dateTime, kind: 'live', label: 'IND @ CLE', sport: 'nba', names, bar: 60, frac: 0.719, fracRaw: 0.7194, live: { away: 22, home: 33, period: '2nd', pnum: 2 },
  pred: { summary: 's', winner: { team: 'CLE', win_probability: 72 }, projected_points: { away: 104, home: 118 }, team_picks: [tp('Spread', 'CLE -7.5', 66, 'CLE'), tp('Total Points', 'Over 220.5', 62, 'game')],
    player_props: [{ player: 'Pascal Siakam', market: 'Points', line: '22.5', pick: 'over', projection: 24, confidence: 64, range_low: 16, range_high: 32, reason: 'r', at0: 11 }] } };
const read = { summary: 'CLE up in the 3rd.', winner: { team: 'CLE', win_probability: 74, projected_score: 'IND 104 - CLE 118' }, projected_points: { away: 104, home: 118 },
  team_picks: [tp('Spread', 'CLE -6.5', 67, 'CLE')], player_props: [], player_projections: [], key_factors: ['k'], risks: ['r'], poll_picks: [], period_points: [], team_stats: [], market_reads: [] };
const page = game => `<!doctype html><html><head><title>Pacers vs Cavaliers Live Score | Real Sports App</title></head><body style="background:#000;color:#ddd"><h1>Game</h1><script>
self.webpackChunkreal = self.webpackChunkreal || [];
var nodeFetch = (function () { var r = self; var t = r.fetch; return t; })();
var map = {}; var GameStore = { map: map, AddGames: function (o) { o.games.forEach(function (g) { var k = g.sport + '_' + g.id; map[k] = Object.assign(map[k] || {}, g); }); }, GetGame: function (o) { return map[o.sport + '_' + o.gameId] || null; } };
var req = function (id) { return String(id) === '46367' ? { Z: GameStore } : {}; }; req.m = { 101: function () {}, 46367: function () { /* class GameStore { AddGames GetGame } */ } };
self.webpackChunkreal.push = function (d) { if (d && typeof d[2] === 'function') d[2](req); return Array.prototype.push.call(this, d); };
GameStore.AddGames({ games: [${JSON.stringify(game)}] });
nodeFetch('https://web.realapp.com/games/77/sport/nba/feed', { headers: { 'real-request-token': 't' + Date.now() } }).then(function (v) { return v.json(); });
setInterval(function () { nodeFetch('https://web.realapp.com/livefeed/all/feed', { headers: { 'real-request-token': 't' + Date.now() } }).then(function (v) { return v.json(); }); }, 20000);
window.__push = function (o) { GameStore.AddGames({ games: [Object.assign({ id: 77, sport: 'nba' }, o)] }); window.__tell && window.__tell(o); };
// the cards' animations, counted (Web Animations — what the panel's FLIP uses)
window.__anim = 0; window.__animL = []; var a0 = Element.prototype.animate; Element.prototype.animate = function (k, o) { window.__anim++; try { window.__animL.push({ d: (o && o.delay) || 0, glow: JSON.stringify(k).indexOf('boxShadow') >= 0, fade: JSON.stringify(k).indexOf('opacity') >= 0, ghost: this.classList && this.classList.contains('ghost'), tile: this.classList && this.classList.contains('tile'), at: Date.now() }); } catch (e) {} return a0.apply(this, arguments); };
</script></body></html>`;
let checks = 0, wrong = 0;
const check = (what, ok, got) => { checks++; if (!ok) wrong++; console.log(`${ok ? 'ok   ' : 'WRONG'} ${what}${got !== undefined ? ` → ${typeof got === 'string' ? got : JSON.stringify(got)}` : ''}`); };
const sleep = ms => new Promise(r => setTimeout(r, ms));
const stand = (store, mode) => `window.__store = ${JSON.stringify(store)};
    window.GM_getValue=k=>window.__store[k]===undefined?undefined:JSON.parse(JSON.stringify(window.__store[k])); window.GM_setValue=(k,v)=>{window.__store[k]=JSON.parse(JSON.stringify(v))}; window.GM_deleteValue=k=>{delete window.__store[k]};
    window.unsafeWindow=window; window.GM_listValues=()=>Object.keys(window.__store); window.GM_setClipboard=()=>{}; window.GM_info={script:{version:'1.34.0'}};
    window.__calls=0; window.__mode='${mode}';
    window.GM_xmlhttpRequest=o=>{ if(['api-web.nhle.com','site.api.espn.com','cdn.nba.com'].some(h=>String(o.url).startsWith('https://'+h+'/'))){setTimeout(()=>o.onerror&&o.onerror({status:0}),5);return {abort(){}};} window.__calls++; let over=false;
      if(window.__mode==='answer') setTimeout(()=>{ if(over) return; over=true; o.onload({status:200,responseText:JSON.stringify({stop_reason:'end_turn',usage:{input_tokens:20000,output_tokens:5000},content:[{type:'text',text:JSON.stringify(${JSON.stringify(read)})}]})}); },800);
      return { abort(){ if(over) return; over=true; if(o.onabort) o.onabort(); } }; };`;

(async () => {
  const b = await puppeteer.launch({ args: ['--no-sandbox'] });
  const errs = [], methods = new Set();
  const open = async (game, store, mode) => {
    const pg = await b.newPage(); await pg.setViewport({ width: 1400, height: 1300 });
    pg.on('pageerror', e => errs.push(String(e)));
    const g = { ...game };
    await pg.exposeFunction('__tell', o => { Object.assign(g, o); });
    await pg.setRequestInterception(true);
    pg.on('request', r => { const u = r.url();
      if (u.startsWith('https://www.realapp.com/')) return r.respond({ contentType: 'text/html', body: page(game) });
      if (u.startsWith('https://web.realapp.com/')) { const cors = { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*' };
        if (r.method() === 'OPTIONS') return r.respond({ status: 204, headers: cors, body: '' }); methods.add(r.method());
        const path = u.split('?')[0]; let body = {};
        if (/\/games\/77\/sport\/nba\/(light|feed)$/.test(path)) body = { game: g };
        else if (/\/games\/77\/sport\/nba\/stats$/.test(path)) body = stats;
        return r.respond({ contentType: 'application/json', headers: cors, body: JSON.stringify(body) }); }
      return r.continue(); });
    await pg.evaluateOnNewDocument(stand(store, mode) + '\n' + script);
    await pg.goto('https://www.realapp.com/IndCleGame1');
    return pg;
  };
  const R = 'document.getElementById("real-predictor").shadowRoot';
  const board = pg => pg.evaluate(() => { const r = document.getElementById('real-predictor')?.shadowRoot; if (!r) return null;
    const rows = [...r.querySelectorAll('.row.lbr')].map(x => ({ line: x.querySelector('.lbl')?.textContent.replace(/\s+/g, ' ').trim(), pct: x.querySelector('.lpct')?.textContent, cls: x.querySelector('.lpct')?.className, edge: (x.className.match(/\be-[a-f]\b/) || [''])[0] }));
    const body = r.querySelector('.body'), first = body && body.firstElementChild;
    return { head: !!r.querySelector('.lbhead'), rows, top: first ? first.className : '', menu: !!r.querySelector('.headline ~ .tabs.lkmt button:not([data-tab])'), ftop: (f => (f ? `${f.className}<${f.previousElementSibling ? f.previousElementSibling.className : ''}` : ''))(r.querySelector('.body > .foot.ftop')), sw: [...r.querySelectorAll('[data-lm]')].map(x => `${x.dataset.lm}${x.classList.contains('on') ? '*' : ''}`).join(','), drop: (r.querySelector('.lbdrop button')?.textContent || ''), cards: r.querySelectorAll('.row:not(.lbr)').length };
  });
  const click = (pg, sel) => pg.evaluate(s => { const el = document.getElementById('real-predictor')?.shadowRoot?.querySelector(s); if (el) el.click(); return !!el; }, sel);
  const grade = p => (p >= 90 ? 'a' : p >= 80 ? 'b' : p >= 70 ? 'c' : p >= 60 ? 'd' : 'f');

  // ── 1. the Live board ─────────────────────────────────────────────────────────────────────────────────────────────────────────
  {
    const pg = await open(game0, { settings: { apiKey: 'sk-ant-test', model: 'claude-sonnet-5-5', auto: false, dailyBudget: 30, open: true, pinned: true, minConf: 60, totalsHigh: false }, 'pred:nba:77': pre, 'pred:nba:77:live': live }, 'hold');
    await sleep(5000);
    let B = await board(pg);
    const spread = B && B.rows.find(x => /CLE [-−]\d/.test(x.line || ''));
    check('a live game opens on the Live board: one row a question, each with its chance now — a number in its grade\'s colour, its edge the same', !!B && B.head && B.rows.length >= 2 && B.rows.every(x => /^\d+%$/.test(x.pct) && x.cls.includes(`g-${grade(parseInt(x.pct, 10))}`) && x.edge === `e-${grade(parseInt(x.pct, 10))}`), B && B.rows);
    // (1.69.0: k1 and the review's R4 write a line's minus as the card does — "CLE −7.5" — on the board, the tiles and Top picks)
    check('…one spread row (the newest reading\'s side and line), not one a reading', !!spread && B.rows.filter(x => /CLE [-−]\d/.test(x.line || '')).length === 1, B && B.rows.map(x => x.line));
    // (1.70.10 a: a8 — in play on a desktop too the view's buttons go under the game's tiles, as the phone's since 1.70.6; still above the tabs)
    check('the buttons sit under the game\'s tiles in play (moved by 1.83.3: under the tabs that follow them, put away until the "⋯" at the end of the tabs is tapped)', /\bftop\b/.test(B.ftop) && /\blkoff\b.*<tabs\b.*\blkmt\b/.test(B.ftop) && B.menu, [B.ftop, B.menu]);
    check('…with Pre-game / Live, Live on', B.sw === 'pre,live*', B.sw);
    await click(pg, '[data-lm="pre"]'); await sleep(400);
    const P = await board(pg);
    check('Pre-game: the pre-game reading\'s cards, as read (no live chance)', !P.head && !P.rows.length && P.cards >= 2 && P.sw === 'pre*,live' && await pg.evaluate(() => /CLE [-−]4\.5/.test(document.getElementById('real-predictor').shadowRoot.querySelector('.body').textContent)), P);
    await click(pg, '[data-lm="live"]'); await sleep(400);
    B = await board(pg);
    check('…Live: the board again', B.head && B.rows.length >= 2 && B.sw === 'pre,live*');
    await sleep(1900); // (1.84.4: for two seconds after a tap no card takes the slow slide — a live change after that does)
    // Real's store pushes a score: CLE pulls away — the spread's chance rises, its colour with it; the cards slide
    const before = B.rows.find(x => /CLE [-−]\d/.test(x.line || '')), calls0 = await pg.evaluate(() => window.__calls);
    await pg.evaluate(() => window.__push({ awayTeamScore: 30, homeTeamScore: 55, timeRemainingMinutes: 4, timeRemainingSeconds: 10 })); await sleep(2500);
    B = await board(pg);
    const after = B.rows.find(x => /CLE [-−]\d/.test(x.line || ''));
    check('a score pushed into Real\'s store: the spread\'s chance moves up at once (no new reading), in its new grade\'s colour', !!before && !!after && parseInt(after.pct, 10) > parseInt(before.pct, 10) && after.cls.includes(`g-${grade(parseInt(after.pct, 10))}`), { before, after });
    // IND runs off 28 straight: the spread falls under the bar — it leaves the board for the dropped list
    const anim1 = await pg.evaluate(() => window.__anim); await pg.evaluate(() => window.__push({ awayTeamScore: 58, homeTeamScore: 55, timeRemainingMinutes: 3, timeRemainingSeconds: 0 })); await sleep(6000);
    // (1.84.24, the owner's "Yes to all eight": a named line stays on the list until it breaks, so the first score moves no card; the spread's leaving does)
    check('…the cards slide to their places (Web Animations)', (await pg.evaluate(() => window.__anim)) > anim1, await pg.evaluate(() => window.__anim) - anim1);
    { const L1 = (await pg.evaluate(() => window.__animL)).slice(anim1).filter(x => !x.glow), ds = L1.map(x => x.d), byD = new Set(ds);
      check('…slowly, one after another — never a batch: each card its own turn, 200 ms apart (1.47)', L1.length >= 1 && byD.size === ds.length && [...byD].sort((x, y) => x - y).every((d, i, z) => i === 0 || d - z[i - 1] >= 200), ds); }
    B = await board(pg);
    check('a line that falls under your bar leaves the Live list — no "Dropped" section (1.42)', !B.rows.some(x => /CLE [-−]\d/.test(x.line || '')) && !B.drop, { rows: B.rows.map(x => `${x.line} ${x.pct}`), drop: B.drop });
    const dropTxt = await pg.evaluate(() => (document.getElementById('real-predictor').shadowRoot.querySelector('.lbdrop') || {}).textContent || '');
    check('…nor anywhere else on the list (1.42: the reading\'s own cards keep it — behind ≡)', !/CLE [-−]7\.5/.test(dropTxt), dropTxt.replace(/\s+/g, ' '));
    check('no Claude call — the board is the readings\' own lines re-priced', (await pg.evaluate(() => window.__calls)) === calls0);
    await pg.close();
  }

  // ── 2. an automatic reading over picks on screen: a chip, not a working line ─────────────────────────────────────────────────
  {
    const g3 = { ...game0, period: 3, periodName: '3rd', timeRemainingMinutes: 8, timeRemainingSeconds: 0, awayTeamScore: 52, homeTeamScore: 63 };
    const pg = await open(g3, { settings: { apiKey: 'sk-ant-test', model: 'claude-sonnet-5-5', auto: true, dailyBudget: 30, open: true, pinned: true, minConf: 60, totalsHigh: false }, 'pred:nba:77': pre }, 'hold');
    let chip = null;
    for (let i = 0; i < 40 && !chip; i++) { await sleep(500); chip = await pg.evaluate(() => { const r = document.getElementById('real-predictor')?.shadowRoot; const led = r && r.querySelector('.led'); return led ? { led: true, onLive: !!led.closest('[data-lm="live"]'), word: /updating/i.test(r.querySelector('.gamerow')?.textContent || ''), working: !!r.querySelector('.body .working'), rows: r.querySelectorAll('.row').length, board: !!r.querySelector('.lbhead') } : null; }); }
    check('the halftime look starts by itself over the pre-game reading\'s picks: a blue LED on the Live tab, no "updating" word, no working line over the picks, the picks still there (the board: the spread — Over 216.5 needs 102 in 20 minutes, dropped)', !!chip && chip.onLive && !chip.word && !chip.working && chip.rows >= 1 && chip.board, chip);
    await click(pg, '.led'); await sleep(400);
    const w = await pg.evaluate(() => { const r = document.getElementById('real-predictor').shadowRoot, x = r.querySelector('.working'); return x ? { cancel: !!x.querySelector('[data-act="cancelRead"]'), pause: !!x.querySelector('[data-act="pauseRead"]') } : null; });
    check('…a tap on it shows the working line with Pause and Cancel', !!w && w.cancel && w.pause, w);
    await click(pg, '.working [data-act="cancelRead"]'); await sleep(800);
    check('…Cancel stops it: nothing saved, the picks stay', await pg.evaluate(() => !window.__store['pred:nba:77:half'] && !!document.getElementById('real-predictor').shadowRoot.querySelector('.row')));
    await pg.close();
  }

  // ── 3. (1.47) the update plays in ─────────────────────────────────────────────────────────────────────────────────────────────
  {
    const g3 = { ...game0, period: 3, periodName: '3rd', timeRemainingMinutes: 8, timeRemainingSeconds: 0, awayTeamScore: 52, homeTeamScore: 63 };
    const pg = await open(g3, { settings: { apiKey: 'sk-ant-test', model: 'claude-sonnet-5-5', auto: true, dailyBudget: 30, open: true, pinned: true, minConf: 60, totalsHigh: false }, 'pred:nba:77': pre }, 'answer');
    let saved = false;
    for (let i = 0; i < 300 && !saved; i++) { await sleep(100); saved = await pg.evaluate(() => !!window.__store['pred:nba:77:half']); }
    const t0 = await pg.evaluate(() => Date.now());
    // (review) a re-draw while it plays — a score Real's store pushes — never cuts it short: the cards stay the ones playing (the score's
    //  digits written in place), the full draw once the play is over
    let playing = false;
    for (let i = 0; i < 60 && !playing; i++) { await sleep(50); playing = await pg.evaluate(t0 => window.__animL.some(x => x.at >= t0 - 1500 && x.d >= 200), t0); }
    await pg.evaluate(() => { for (const el of document.getElementById('real-predictor').shadowRoot.querySelectorAll('.body [data-fl]')) el.__mark = 1; window.__push({ awayTeamScore: 54, homeTeamScore: 63, timeRemainingMinutes: 7, timeRemainingSeconds: 40 }); });
    await sleep(800); // (Real's store is read every 500 ms; the play runs ~2 s)
    const mid = await pg.evaluate(() => { const r = document.getElementById('real-predictor').shadowRoot, els = [...r.querySelectorAll('.body [data-fl]')]; return { n: els.length, kept: els.filter(e => e.__mark).length, score: /\b54\b/.test((r.querySelector('.live') || {}).textContent || '') }; });
    check('(review) a score Real\'s store pushes while the update plays: the cards playing are kept (no re-draw cuts the play short) and the score shows at once', playing && mid.n >= 1 && mid.kept === mid.n && mid.score, { playing, ...mid });
    await sleep(2500);
    const fin = await pg.evaluate(() => { const r = document.getElementById('real-predictor').shadowRoot, els = [...r.querySelectorAll('.body [data-fl]')]; return { n: els.length, fresh: els.filter(e => !e.__mark).length }; });
    check('…and the panel is drawn in full once the play is over', fin.n >= 1 && fin.fresh === fin.n, fin);
    const L = (await pg.evaluate(() => window.__animL)).filter(x => x.at >= t0 - 1500);
    const ds = [...new Set(L.map(x => x.d))].sort((a, b) => a - b);
    check('the halftime look saved by itself over the Live board', saved);
    check('…its changes play in slowly, one after another (animations started at staggered delays — 200 ms apart, never past 3 s), not all at once', L.length >= 2 && ds.length >= 2 && ds.every(d => d <= 3000) && ds.slice(1).every((d, i) => d - ds[i] >= 200), { n: L.length, ds });
    check('…a changed chance counts to its new number with a blue glow (a tile or a card)', L.some(x => x.glow), L.map(x => `${x.d}${x.glow ? 'g' : ''}${x.fade ? 'f' : ''}${x.tile ? 't' : ''}${x.ghost ? 'x' : ''}`));
    const B = await board(pg);
    check('…and every number ends on what the board computes (whole percents, in their grade\'s colour)', !!B && B.rows.length >= 1 && B.rows.every(x => /^\d+%$/.test(x.pct) && x.cls.includes(`g-${grade(parseInt(x.pct, 10))}`)), B && B.rows);
    check('…no ghost left behind', await pg.evaluate(() => !document.getElementById('real-predictor').shadowRoot.querySelector('.ghost')));
    await pg.close();
  }

  check('GET only to Real', [...methods].every(m => m === 'GET'), [...methods]);
  check('no page error', !errs.length, errs.slice(0, 3));
  await b.close();
  console.log(`${checks} checks, ${wrong} wrong`);
  console.log('errors', JSON.stringify(errs));
  process.exit(wrong ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
