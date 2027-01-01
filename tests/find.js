// 1.30, in a browser: the find box (asks 4 and 9 — "a pick search bar … instead of scrolling through", "a player name search bar").
// A live game whose pre-game reading is saved (its Hold switch on, so nothing new is asked of Claude); the panel re-draws as Real's score
// moves. Typed into with real keys:
//   - the lists keep only what matches, and the box keeps what is typed, its focus and its caret through the panel's re-draws
//   - Real's page hears none of those keys: a stand-in of Real's own rule ("/" anywhere but a text field jumps to Real's search) never fires
//   - a chip fills it, Clear empties it, another tab and back keeps it; GET only to Real, nothing asked of Claude
const puppeteer = require('puppeteer');
const fs = require('fs');
const script = fs.readFileSync(require('path').join(__dirname, '..', 'real-predictor.user.js'), 'utf8').replace('saver: true }', 'saver: false, onStats: false }').replace('const GAME_VIEW = false;', 'const GAME_VIEW = true;')
  .replace('}, 36000);', '}, 2500);').replace('Date.now() - lastLiveCheck < 69000', 'Date.now() - lastLiveCheck < 2000').replace('Date.now() - lastAutoRun < 180000', 'Date.now() - lastAutoRun < 3000').replace("attachShadow({ mode: 'closed' })", "attachShadow({ mode: 'open' })");
const now = Date.now(), BOS = { id: 5, key: 'BOS', name: 'Celtics' }, DAL = { id: 6, key: 'DAL', name: 'Mavericks' };
let score = 50;
const game = () => ({ id: 77, sport: 'nba', season: 2026, status: 'inprogress', awayTeamId: 5, homeTeamId: 6, awayTeam: BOS, homeTeam: DAL, dateTime: new Date(now - 50 * 60000).toISOString(), period: 2, periodName: '2nd', timeRemainingMinutes: 5, timeRemainingSeconds: 20, awayTeamScore: score, homeTeamScore: 44 });
const T = (market, pick, confidence, team) => ({ market, pick, confidence, team, counts: 'score', reason: 'r', against: 'a', risk: 'GAME: x', risk_clear: 70 });
const P = (player, market, line, pick, confidence) => ({ player, market, line: String(line), pick, projection: +line + 2, confidence, reason: 'r', against: 'a', risk: 'FORM: y', risk_clear: 70 });
const rec = { at: now - 3 * 3600e3, ver: '1.29.1', start: new Date(now - 50 * 60000).toISOString(), kind: 'pre', label: 'BOS @ DAL', sport: 'nba', bar: 60, names: { a: ['BOS', 'Celtics', 'Boston Celtics'], h: ['DAL', 'Mavericks', 'Dallas Mavericks'] },
  pred: { summary: 'Boston by a few.', winner: { team: 'BOS', win_probability: 64 }, projected_points: { away: 112, home: 108 },
    team_picks: [T('Spread', 'BOS -2.5', 72, 'BOS'), T('Total Points', 'Over 214.5', 68, 'game'), T('DAL Team Total', 'Under 105.5', 66, 'DAL')],
    player_props: [P('Jaylen Brown', 'Points', 24.5, 'over', 70), P('Kyrie Irving', 'Assists', 5.5, 'over', 65), P('P.J. Washington', 'Rebounds', 7.5, 'over', 62), P('Luka Dončić', 'Points', 29.5, 'over', 67)],
    player_projections: [{ player: 'Jaylen Brown', team: 'BOS', stats: [{ stat: 'PTS', value: 26 }] }, { player: 'Kyrie Irving', team: 'DAL', stats: [{ stat: 'PTS', value: 24 }] }, { player: 'P.J. Washington', team: 'DAL', stats: [{ stat: 'PTS', value: 12 }] }, { player: 'Luka Dončić', team: 'DAL', stats: [{ stat: 'PTS', value: 31 }] }],
    key_factors: ['k'], risks: ['r'], poll_picks: [] } };
const store = { settings: { apiKey: 'sk-ant-test', model: 'claude-sonnet-5-5', auto: true, dailyBudget: 30, open: true, pinned: true, minConf: 60, totalsHigh: false, liveBoard: false }, 'pred:nba:77': rec, holdGames: { 'nba:77': now } };
// Real's page: its own search field and Real's rule for keys (its omnibar) — a "/" typed anywhere but a text field jumps to Real's search
const page = `<!doctype html><html><head><title>Celtics vs Mavericks | Real Sports App</title></head><body style="background:#000;color:#ddd"><input id="rs" placeholder="Real's search"><h1>Game</h1><script>
window.__realKeys = []; const typing = t => t && /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName);
window.addEventListener('keydown', e => { window.__realKeys.push(e.key); if (!typing(e.target) && e.key === '/') { e.preventDefault(); document.getElementById('rs').focus(); } });
fetch('https://web.realapp.com/games/77/sport/nba/light', { headers: { 'real-request-token': 't' } });
setInterval(() => fetch('https://web.realapp.com/livefeed/all/feed', { headers: { 'real-request-token': 't' + Date.now() } }), 2000);</script></body></html>`;
let checks = 0, wrong = 0;
const check = (what, ok, got) => { checks++; if (!ok) wrong++; console.log(`${ok ? 'ok   ' : 'WRONG'} ${what}${got !== undefined ? ` → ${typeof got === 'string' ? got : JSON.stringify(got)}` : ''}`); };
const sleep = ms => new Promise(r => setTimeout(r, ms));
(async () => {
  const b = await puppeteer.launch({ args: ['--no-sandbox'] });
  const errs = [], methods = new Set();
  const pg = await b.newPage(); await pg.setViewport({ width: 1400, height: 1100 });
  pg.on('pageerror', e => errs.push(String(e)));
  await pg.setRequestInterception(true);
  pg.on('request', r => { const u = r.url();
    if (u.startsWith('https://www.realapp.com/')) return r.respond({ contentType: 'text/html', body: page });
    if (u.startsWith('https://web.realapp.com/')) { const cors = { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*' };
      if (r.method() === 'OPTIONS') return r.respond({ status: 204, headers: cors, body: '' }); methods.add(r.method());
      const path = u.split('?')[0]; let body = {};
      if (/\/games\/77\/sport\/nba\/light$/.test(path)) body = { game: game() };
      else if (/\/teams\/5\/sport\/nba$/.test(path)) body = { team: BOS }; else if (/\/teams\/6\/sport\/nba$/.test(path)) body = { team: DAL };
      return r.respond({ contentType: 'application/json', headers: cors, body: JSON.stringify(body) }); }
    return r.continue(); });
  await pg.evaluateOnNewDocument(`window.__store=${JSON.stringify(store)};
    window.GM_getValue=k=>window.__store[k]===undefined?undefined:JSON.parse(JSON.stringify(window.__store[k])); window.GM_setValue=(k,v)=>{window.__store[k]=JSON.parse(JSON.stringify(v))}; window.GM_deleteValue=k=>{delete window.__store[k]};
    window.unsafeWindow=window; window.GM_listValues=()=>Object.keys(window.__store); window.GM_setClipboard=()=>{}; window.GM_info={script:{version:'1.30.0'}}; window.__calls=0;
    window.GM_xmlhttpRequest=o=>{if(['api-web.nhle.com','site.api.espn.com','cdn.nba.com'].some(h=>String(o.url).startsWith('https://'+h+'/'))){setTimeout(()=>o.onerror&&o.onerror({status:0}),5);return {abort(){}};} window.__calls++; setTimeout(()=>o.onload({status:500,responseText:'{}'}),10); return {abort(){}};};`);
  await pg.evaluateOnNewDocument(script);
  await pg.goto('https://www.realapp.com/BosDalGame77');
  const st = () => pg.evaluate(() => { const r = document.getElementById('real-predictor')?.shadowRoot; if (!r) return null; const f = r.querySelector('[data-find]'), body = r.querySelector('.body');
    const cards = [...body.querySelectorAll('.row')].filter(x => x.querySelector('.lbl') && !x.querySelector('.rk')).map(x => x.querySelector('.lbl').textContent.replace(/\s+/g, ' ').trim());
    return { bar: r.querySelector('.find').style.display, val: f.value, focus: r.activeElement === f, caret: f.selectionStart, cards, body: body.textContent.replace(/\s+/g, ' '), chips: [...r.querySelectorAll('.fc button')].map(x => x.textContent), real: window.__realKeys.slice(), docFocus: document.activeElement && document.activeElement.id, live: (body.querySelector('.live') || {}).textContent || '' }; });
  for (let i = 0; i < 60 && !(x => x && /Spread/.test(x.body) && x.live && x.bar === 'none')(await st()); i++) await sleep(250); // (1.83.8: …and the score with it: on a busy machine the reading was on the screen a moment before Real said the game is on)
  let s = await st();
  // (1.82.0, the look: in play the box is folded behind its chip "⌕ Find", beside Games — a tap opens it, and it stays open)
  check('in play the find box is behind its chip', s && s.bar === 'none' && await pg.evaluate(() => { const c = document.getElementById('real-predictor').shadowRoot.querySelector('.head [data-act="lkFind"]'); return !!c && getComputedStyle(c).display !== 'none' && /^Find/.test(c.title); }) /* (1.83.8: the glass in the game's own row; a chip under the head until then) */, s && s.bar);
  await pg.evaluate(() => { document.getElementById('real-predictor').shadowRoot.querySelector('.head [data-act="lkFind"]').click(); }); await sleep(300); s = await st();
  check('a live game\'s saved reading on screen, the find box above its lists (its chips: each side, 70%+ / 80%+)', s && s.bar === '' && s.cards.length >= 3 && ['BOS', 'DAL', '70%+'].every(c => s.chips.includes(c)), s && { bar: s.bar, cards: s.cards, chips: s.chips });
  await pg.evaluate(() => { document.getElementById('real-predictor').shadowRoot.querySelector('[data-tab="props"]').click(); });
  await sleep(300);
  // a real click on the box, then real keys
  const box = await pg.evaluateHandle(() => document.getElementById('real-predictor').shadowRoot.querySelector('[data-find]'));
  await box.click(); await pg.keyboard.type('j/b', { delay: 40 });
  await sleep(400); s = await st();
  check('"/" typed into the box stays in it — Real\'s page heard none of the keys and its search never took the focus', s.val === 'j/b' && s.focus && s.real.length === 0 && s.docFocus !== 'rs', { val: s.val, focus: s.focus, real: s.real, docFocus: s.docFocus });
  await pg.keyboard.press('Escape'); await sleep(100); s = await st();
  check('…nor Escape', s.real.length === 0, s.real);
  for (let i = 0; i < 3; i++) await pg.keyboard.press('Backspace');
  const live0 = (await st()).live;
  await pg.keyboard.type('bro', { delay: 60 });
  score = 53; await sleep(3200); // the score moves: the live check re-draws the panel meanwhile
  await pg.keyboard.type('wn', { delay: 60 });
  score = 55; await sleep(5200); // (1.70.12, fix round 6 — S-3: one /light in 4 s for the game on screen (LIGHT_CAP_MS) now holds this test's live check, sped up to 2.5 s, to a read every 4 s; at the real intervals — the live check every 36 s, the clock read every 5 s with no store — nothing is later than 1.70.11: the score shown at a median 2.6 s, worst 6.2 s, against 1.70.11's 3.7 s / 8.8 s, measured on (l)'s harness)
  s = await st();
  check('the panel re-draws as Real\'s score moves — and the box keeps what was typed, its focus and its caret', s.live !== live0 && /55/.test(s.live) && s.val === 'brown' && s.focus && s.caret === 5, { live0, live: s.live, val: s.val, focus: s.focus, caret: s.caret });
  check('…and the lists keep only what matches: Jaylen Brown\'s card, "1 of 4 props match “brown”"', s.cards.length === 1 && /Jaylen Brown/.test(s.cards[0]) && /1 of 4 props match “brown”/.test(s.body) && /Props \(1 of 4\)/.test(s.body), { cards: s.cards, line: (s.body.match(/\d+ of \d+ props match[^·]*/) || [''])[0] });
  await pg.evaluate(() => { document.getElementById('real-predictor').shadowRoot.querySelector('[data-tab="team"]').click(); }); await sleep(300); s = await st();
  check('another tab keeps the query: Team picks with "brown" → none, his prop one tap away', s.val === 'brown' && s.cards.length === 0 && /No team pick matches “brown” · 1 prop/.test(s.body), (s.body.match(/No team pick matches[^C]*/) || [''])[0]);
  // (1.48: a chip joins what was typed — "brown" + DAL is nobody here; emptied first, the chip alone fills it)
  await pg.evaluate(() => { [...document.getElementById('real-predictor').shadowRoot.querySelectorAll('.fc button')].find(x => x.textContent === 'DAL').click(); }); await sleep(400); s = await st();
  check('a chip joins what was typed (1.48): "brown DAL" — Brown plays for BOS, so nothing on Team picks', s.val === 'brown DAL' && s.cards.length === 0, { val: s.val, cards: s.cards });
  await pg.evaluate(() => { [...document.getElementById('real-predictor').shadowRoot.querySelectorAll('.body [data-act="findClear"]')][0].click(); }); await sleep(400);
  await pg.evaluate(() => { [...document.getElementById('real-predictor').shadowRoot.querySelectorAll('.fc button')].find(x => x.textContent === 'DAL').click(); }); await sleep(400); s = await st();
  check('a chip fills the empty box (DAL) and the lists follow: DAL\'s team total only', s.val === 'DAL' && s.cards.length === 1 && /DAL Team Total|Under 105\.5/.test(s.cards[0]), { val: s.val, cards: s.cards });
  await pg.evaluate(() => { [...document.getElementById('real-predictor').shadowRoot.querySelectorAll('.body [data-act="findClear"]')][0].click(); }); await sleep(400); s = await st();
  check('Clear empties it and every pick is back', s.val === '' && s.cards.length >= 3, { val: s.val, cards: s.cards });
  check('Real\'s page never heard a key typed into the panel', s.real.length === 0, s.real);
  check('GET only to Real, nothing asked of Claude', [...methods].join() === 'GET' && (await pg.evaluate(() => window.__calls)) === 0, [...methods]);
  console.log('errors', errs);
  console.log(`${checks} checks, ${wrong} wrong`);
  await b.close();
  if (wrong || errs.length) process.exitCode = 1;
})().catch(e => { console.error(e); process.exitCode = 1; });
