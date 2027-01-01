// 1.32, in a browser: same-game combos (docs/SGP-SPEC.md §13). IND @ CLE (NBA) against a stand-in Real and a stand-in Claude, with
// Tampermonkey's storage kept in the page's localStorage so a reload and a second tab share it, as Tampermonkey's does:
//  · a pre-game reading → the teaser under Top picks and the Combos tab (at most 4 cards at your bar, each leg a line the Team picks or
//    Props tab shows, together in its grade's colour, "alone, multiplied" uncoloured, no live %);
//  · ＋ on two cards → Your combo with its together line — kept through a reload and seen by a second tab;
//  · live: "Live: 1 of 2 in, 1 to go", the leg passed ✓, the leg to watch with its live line ticking with Real's clock and its gauge; a
//    combo's risk fold opened with a click stays open through the live check's re-draws; the leg lost → the combo ✗;
//  · the final → the review → graded.sgp written once (the learner counts it once), Results and 📈 show it; seven tabs on one row;
//  · GET only to Real; Claude = the reading + its picks + one review (the combos cost no call); no other host (never Kalshi); Edge (a key
//    set) gets a summary with nothing of the combos.
const puppeteer = require('puppeteer');
const fs = require('fs');
let script = fs.readFileSync(require('path').join(__dirname, '..', 'real-predictor.user.js'), 'utf8').replace('saver: true }', 'saver: false, onStats: false }').replace('const GAME_VIEW = false;', 'const GAME_VIEW = true;');
for (const [a, b] of [['}, 36000);', '}, 4000);'], ['Date.now() - lastLiveCheck < 69000', 'Date.now() - lastLiveCheck < 3000'], ['Date.now() - lastAutoRun < 180000', 'Date.now() - lastAutoRun < 3000'],
  ["attachShadow({ mode: 'closed' })", "attachShadow({ mode: 'open' })"], ['const CLOCK_READ_MS = 9000;', 'const CLOCK_READ_MS = 1500;'],
  ['setTimeout(gradePending, 25000);', 'setTimeout(gradePending, 2500);'], ['setInterval(gradePending, 180000);', 'setInterval(gradePending, 3000);']]) {
  if (!script.includes(a)) throw new Error(`the script no longer has "${a}" — this test speeds it up there`);
  script = script.replace(a, b);
}
const GID = 77, T = { 1: { id: 1, key: 'IND', name: 'Pacers' }, 2: { id: 2, key: 'CLE', name: 'Cavaliers' } };
const players = [['Pascal', 'Siakam', 1, 24, 7, 3.9], ['Tyrese', 'Haliburton', 1, 19, 4, 9.1], ['Myles', 'Turner', 1, 15, 7.2, 1.5], ['Andrew', 'Nembhard', 1, 11, 3.1, 4.6], ['Obi', 'Toppin', 1, 9.5, 4.1, 1.2],
  ['Jarrett', 'Allen', 2, 13.6, 10.2, 1.8], ['Donovan', 'Mitchell', 2, 26.5, 4.5, 5.2], ['Darius', 'Garland', 2, 20.1, 2.9, 6.8], ['Evan', 'Mobley', 2, 18.4, 9.1, 3.2], ['Max', 'Strus', 2, 10.2, 4, 2.6]];
const tp = (market, pick, team, conf, extra = {}) => ({ market, pick, team, counts: 'score', confidence: conf, reason: 'r', against: 'a', risk: 'PACE & EFFICIENCY: IND runs', risk_clear: 70, ...extra });
const pp = (player, team, market, line, pick, proj, lo, hi, conf) => ({ player, team, market, line: String(line), pick, projection: proj, range_low: lo, range_high: hi, confidence: conf, reason: 'r', against: 'a', risk: 'MINUTES WATCH: a quiet night', risk_clear: 72 });
const read = { summary: 'CLE by 6.', winner: { team: 'CLE', win_probability: 70, projected_score: 'IND 108.4 - CLE 114.2' }, projected_points: { away: 108.4, home: 114.2 },
  period_points: [{ period: 'Q1', away: 27, home: 29 }, { period: 'Q2', away: 27.5, home: 28.5 }, { period: 'Q3', away: 27, home: 28.5 }, { period: 'Q4', away: 26.9, home: 28.2 }],
  team_stats: [{ team: 'IND', stat: 'threes', value: 12.4, low: 8, high: 17 }, { team: 'CLE', stat: 'threes', value: 13.1, low: 9, high: 18 }, { team: 'IND', stat: 'rebounds', value: 42, low: 35, high: 50 }, { team: 'CLE', stat: 'rebounds', value: 45.5, low: 38, high: 53 }],
  team_picks: [tp('Moneyline', 'CLE', 'CLE', 70), tp('Total Points', 'Over 214.5', 'game', 68), tp('CLE Team Total', 'Over 104.5', 'CLE', 84)],
  // (1.84.23: Mitchell at 88%, 82% before: the best pair stood at 60% with your bar at 60%, and the draws, seeded by the reading's own time, took it under in a run of three)
  player_props: [pp('Donovan Mitchell', 'CLE', 'Points', 19.5, 'over', 28, 20, 36, 88), pp('Myles Turner', 'IND', 'Points', 17.5, 'under', 15, 9, 21, 68), pp('Jarrett Allen', 'CLE', 'Rebounds', 8.5, 'over', 10.2, 6, 14, 66)],
  player_projections: players.map(([f, l, tm, pts, reb, ast]) => ({ player: `${f} ${l}`, team: tm === 1 ? 'IND' : 'CLE', stats: [{ stat: 'MIN', value: 32 }, { stat: 'PTS', value: pts, low: pts * 0.6, high: pts * 1.4 }, { stat: 'REB', value: reb, low: reb * 0.5, high: reb * 1.6 }, { stat: 'AST', value: ast, low: ast * 0.4, high: ast * 1.7 }] })),
  key_factors: ['k'], risks: ['r'], poll_picks: [], market_reads: [] };
// the review: every pick as the final box has it (the script settles the combos from the box itself)
const grade = { picks: [{ ref: 'W', type: 'winner', market: 'Winner', pick: 'CLE', confidence: 70, result: 'win', actual: 'CLE 118-109' }, { ref: 'T1', type: 'team', market: 'Moneyline', pick: 'CLE', confidence: 70, result: 'win', actual: '118-109' },
  { ref: 'T2', type: 'team', market: 'Total Points', pick: 'Over 214.5', confidence: 68, result: 'win', actual: '227' }, { ref: 'T3', type: 'team', market: 'CLE Team Total', pick: 'Over 104.5', confidence: 84, result: 'win', actual: '118' },
  { ref: 'P1', type: 'prop', market: 'Points', pick: 'Donovan Mitchell Over 19.5', confidence: 88, result: 'win', actual: '28' }, { ref: 'P2', type: 'prop', market: 'Points', pick: 'Myles Turner Under 17.5', confidence: 68, result: 'loss', actual: '19' },
  { ref: 'P3', type: 'prop', market: 'Rebounds', pick: 'Jarrett Allen Over 8.5', confidence: 66, result: 'win', actual: '11' }],
  projections: [], misses: [{ ref: 'P2', pick: 'Myles Turner Under 17.5', flagged: 'no', underestimated: 'his shots', reading: '', add: '' }], reads: [], summary: '6-1.', playbook: [] };
const START = Date.now() + 60 * 60000;
const game = { id: GID, sport: 'nba', season: 2026, status: 'scheduled', awayTeamId: 1, homeTeamId: 2, awayTeam: T[1], homeTeam: T[2], dateTime: new Date(START).toISOString(), period: 0, periodName: '', timeRemainingMinutes: null, timeRemainingSeconds: null, awayTeamScore: 0, homeTeamScore: 0, isClosed: false, gameEndDateTime: null };
const clock = { running: false, at: 0, left: 0 };
let box = null; // { name → points } once the game is on
const sv = o => Object.entries(o).map(([label, value]) => ({ label, value }));
const stats = () => {
  if (!box) return {};
  const ptsOf = (f, l) => box[`${f} ${l}`] ?? 6;
  const fin = /final/i.test(game.status), q = (a, h) => ({ awayTeamScore: a, homeTeamScore: h });
  const periods = fin ? [{ label: '1st', ...q(27, 30) }, { label: '2nd', ...q(26, 29) }, { label: '3rd', ...q(28, 30) }, { label: '4th', ...q(28, 29) }] : [{ label: '1st', ...q(22, 25) }, { label: '2nd', ...q(game.awayTeamScore - 22, game.homeTeamScore - 25) }];
  return { playerBoxScores: players.map(([f, l, tm, , reb, ast], i) => ({ teamId: tm, playerId: 10 + i, player: { firstName: f, lastName: l }, statValues: sv({ min: fin ? 34 : 15, pts: ptsOf(f, l), reb: fin ? Math.round(reb + 1) : Math.round(reb / 2), ast: fin ? Math.round(ast) : Math.round(ast / 2), '3fg': '1/3', stl: 0, blk: 0, pf: 1 }) })),
    gameBoxScore: { periods, teamBoxScores: [{ teamId: 1, statValues: sv({ '3fg': fin ? '12/33' : '5/14', reb: fin ? 41 : 19, ast: 9, to: 4, fts: '6/8', pts: game.awayTeamScore }) }, { teamId: 2, statValues: sv({ '3fg': fin ? '14/36' : '6/15', reb: fin ? 47 : 22, ast: 11, to: 3, fts: '7/9', pts: game.homeTeamScore }) }] } };
};
const page = `<!doctype html><html><head><title>Pacers vs Cavaliers | Real Sports App</title></head><body style="background:#000;color:#ddd"><h1>Game</h1><script>
const appFetch=window.fetch; setTimeout(()=>appFetch('https://web.realapp.com/games/${GID}/sport/nba/feed',{headers:{'real-request-token':'t'+Date.now()}}),300); setInterval(()=>appFetch('https://web.realapp.com/livefeed/all/feed',{headers:{'real-request-token':'t'+Date.now()}}),2000);</script></body></html>`;
const SETTINGS = { apiKey: 'sk-ant-test', model: 'claude-sonnet-5-5', auto: true, dailyBudget: 30, open: true, pinned: true, minConf: 60, learn: true };
const EDGE = { key: 'rk_' + 'A1b2C3d4E5f6G7h8I9j0K1l2' };
let checks = 0, wrong = 0;
const check = (what, ok, got) => { checks++; if (!ok) wrong++; console.log(`${ok ? 'ok   ' : 'WRONG'} ${what}${got !== undefined ? ` → ${typeof got === 'string' ? got : JSON.stringify(got)}` : ''}`); };
const sleep = ms => new Promise(r => setTimeout(r, ms));
const net = [], methods = new Set(), errs = [];
// Tampermonkey's storage in localStorage ('gm:' + key): one store for every page of the origin; the GM requests recorded through __net
const GM = `(() => { const P = 'gm:';
  if (!localStorage.getItem(P + 'settings')) { localStorage.setItem(P + 'settings', ${JSON.stringify(JSON.stringify(SETTINGS))}); localStorage.setItem(P + 'edge', ${JSON.stringify(JSON.stringify(EDGE))}); }
  window.GM_getValue = (k, d) => { const v = localStorage.getItem(P + k); return v == null ? d : JSON.parse(v); };
  window.GM_setValue = (k, v) => { localStorage.setItem(P + k, JSON.stringify(v)); };
  window.GM_deleteValue = k => { localStorage.removeItem(P + k); };
  window.GM_listValues = () => Object.keys(localStorage).filter(k => k.startsWith(P)).map(k => k.slice(P.length));
  window.unsafeWindow = window; window.GM_setClipboard = () => {}; window.GM_info = { script: { version: '1.32.0' } };
  const READ = ${JSON.stringify(JSON.stringify(read))}, GRADE = ${JSON.stringify(JSON.stringify(grade))};
  window.GM_xmlhttpRequest = o => { const u = String(o.url), d = String(o.data || '');
    const kind = /You review your own earlier/.test(d) ? 'review' : /You turn a finished game reading/.test(d) ? 'picks' : /You are a sharp, calibrated/.test(d) ? 'reading' : '';
    try { window.__net && window.__net(JSON.stringify({ m: o.method || 'GET', u, kind, body: u.includes('railway.app') ? d : '' })); } catch (e) { /* recorded where it can be */ }
    if (u.startsWith('https://api.anthropic.com/')) { const txt = kind === 'review' ? GRADE : READ; setTimeout(() => o.onload({ status: 200, finalUrl: u, responseText: JSON.stringify({ stop_reason: 'end_turn', usage: { input_tokens: 20000, output_tokens: 5000 }, content: [{ type: 'text', text: txt }] }) }), 800); return { abort() {} }; }
    if (u.startsWith('https://edgehq.up.railway.app/')) { setTimeout(() => o.onload({ status: 200, finalUrl: u, responseText: '{"ok":true}' }), 20); return { abort() {} }; }
    setTimeout(() => o.onerror && o.onerror({ status: 0 }), 5); return { abort() {} }; /* the outside scoreboards (the live clock) answer nothing here */ };
})();`;
async function openPage(b) {
  const p = await b.newPage(); await p.setViewport({ width: 1400, height: 1300 });
  p.on('pageerror', e => errs.push(String(e)));
  await p.exposeFunction('__net', s => net.push(JSON.parse(s)));
  await p.setRequestInterception(true);
  p.on('request', async r => { const u = r.url();
    if (u.startsWith('https://www.realapp.com/')) return r.respond({ contentType: 'text/html', body: page });
    if (u.startsWith('https://web.realapp.com/')) { const cors = { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*' };
      if (r.method() === 'OPTIONS') return r.respond({ status: 204, headers: cors, body: '' }); methods.add(r.method());
      const path = u.split('?')[0]; let body = {};
      if (new RegExp(`/games/${GID}/sport/nba/light$`).test(path)) { if (clock.running) { const l = Math.max(0, clock.left - (Date.now() - clock.at) / 1000); Object.assign(game, { timeRemainingMinutes: Math.floor(l / 60), timeRemainingSeconds: Math.floor(l % 60) }); } body = { game }; }
      else if (new RegExp(`/games/${GID}/sport/nba/stats$`).test(path)) body = stats();
      else if (new RegExp(`/games/${GID}/sport/nba/players$`).test(path)) body = { players: players.map(([f, l, tm], i) => ({ id: 10 + i, teamId: tm, firstName: f, lastName: l, position: 'F', team: T[tm] })) };
      return r.respond({ contentType: 'application/json', headers: cors, body: JSON.stringify(body) }); }
    if (u.startsWith('https://realsports.io/') || u.startsWith('data:')) return r.continue();
    methods.add(`other host ${new URL(u).host}`); return r.respond({ status: 404, body: '' }); });
  await p.evaluateOnNewDocument(GM);
  await p.evaluateOnNewDocument(require('./_n1790').nLeftSrc); await p.evaluateOnNewDocument(script); // (1.79.0 (R): the readout's clock is whole minutes from 5:00 up — read back to the second by nLeft, tests/_n1790.js)
  return p;
}
const inRoot = (p, fn, ...a) => p.evaluate((src, ...a) => { const r = document.getElementById('real-predictor')?.shadowRoot; return r ? (0, eval)(`(${src})`)(r, ...a) : null; }, String(fn), ...a);
const tab = (p, k) => inRoot(p, (r, k) => { const x = r.querySelector(`button[data-tab="${k}"]`); if (x) x.click(); return !!x; }, k);
const store = (p, k) => p.evaluate(k => { const v = localStorage.getItem('gm:' + k); return v == null ? null : JSON.parse(v); }, k);
const until = async (fn, ms = 60000, step = 500) => { const t0 = Date.now(); let v = null; while (Date.now() - t0 < ms) { v = await fn(); if (v) return v; await sleep(step); } return v; };
const cards = p => inRoot(p, r => [...r.querySelectorAll('.best.sgp')].map(c => ({ head: c.querySelector('.h')?.textContent.replace(/\s+/g, ' ').trim() || '', html: c.innerHTML, txt: c.textContent.replace(/\s+/g, ' '),
  tone: c.className, legs: [...c.querySelectorAll(':scope > .row')].map(x => [...x.querySelectorAll('.lbl b')].map(b => b.textContent.trim())), fold: !!c.querySelector('.rkh') })));
const claude = () => net.filter(x => x.u.startsWith('https://api.anthropic.com/'));

(async () => {
  const b = await puppeteer.launch({ args: ['--no-sandbox'] });
  let p = await openPage(b);
  await p.goto('https://www.realapp.com/IndCleGame1');

  // ── 1. the pre-game reading and its combos ───────────────────────────────────────────────────────────────────────────────────────
  const saved0 = await until(() => store(p, `pred:nba:${GID}`), 150000);
  await sleep(2000);
  const saved = await store(p, `pred:nba:${GID}`);
  check('the pre-game reading is saved with its combos beside the panel\'s own lines, outside pred (pred holds no combo)', !!saved0 && !!saved?.sgp && Array.isArray(saved.sgp.list) && saved.sgp.list.length >= 1 && !('sgp' in (saved.pred || {})) && !!saved.gen, saved && { list: saved.sgp?.list?.length, ok: saved.sgp?.ok });
  await tab(p, 'team'); await sleep(400);
  const teaser = await inRoot(p, r => { const t = r.querySelector('.sgpteaser'); return t ? [t.textContent.replace(/\s+/g, ' ').trim(), !!t.querySelector('button.lnk[data-tab="sgp"]'), t.innerHTML] : null; });
  check('Team picks: the teaser under Top picks — the at-bar card with the most legs, together in its grade\'s colour, "Combos ›"', !!teaser && /^Best combo: \d legs · together \d+% · Combos ›$/.test(teaser[0]) && teaser[1] && /class="g-[a-f]"/.test(teaser[2]), teaser && teaser[0]);
  // what the Team picks and Props tabs show (the panel's own lines opened in full), for the legs
  const shownTxt = [];
  for (const k of ['team', 'props']) { await tab(p, k); await sleep(300); await inRoot(p, r => { for (const x of r.querySelectorAll('button[data-act="genall"][aria-expanded="false"]')) x.click(); }); await sleep(300); shownTxt.push(await inRoot(p, r => r.querySelector('.body, .bd, main')?.textContent || r.textContent)); }
  const shown = shownTxt.join(' ').replace(/\s+/g, ' ');
  const tabsPre = await inRoot(p, r => [...r.querySelectorAll('button[data-tab]')].map(x => x.textContent));
  await tab(p, 'sgp'); await sleep(400);
  let C = await cards(p);
  // (1.36) the demon combo on top, its flame a CSS animation behind its words — running under "reduce motion" too (1.45)
  const fire = await inRoot(p, r => { const d = r.querySelector('.best.sgp.demon'); if (!d) return null; const cs = getComputedStyle(d, '::before'); return [cs.animationName, d.querySelector('.fire')?.textContent || '', /\p{Extended_Pictographic}/u.test(d.textContent), [...r.querySelectorAll('.best.sgp')].indexOf(d), cs.content]; });
  check('1.36: the demon combo first on the Combos tab, its flame running ("flame" behind its words), "Demon combo · N legs", no emoji', !!fire && fire[0] === 'flame' && /^Demon combo · \d+ legs$/.test(fire[1]) && !fire[2] && fire[3] === 0, fire);
  await p.emulateMediaFeatures([{ name: 'prefers-reduced-motion', value: 'reduce' }]); await sleep(100);
  { // (1.63.5, Leeds v Liverpool watched: the layout check read "clipped DIV.best sgp e-f demon" — the flame drawn past the card's sides made it scroll sideways)
    const wide = [];
    for (let i = 0; i < 6; i++) { wide.push(await inRoot(p, r => { const d = r.querySelector('.best.sgp.demon'); return d ? d.scrollWidth - d.clientWidth : null; })); await sleep(260); }
    check('1.63.5: the demon combo never overflows its card sideways while its flame moves (the panel\'s layout check: no "clipped DIV.best sgp demon")', wide.every(x => x != null && x <= 2), wide);
  }
  const still = await inRoot(p, r => { const d = r.querySelector('.best.sgp.demon'); return d ? getComputedStyle(d, '::before').animationName : null; });
  check('…with "reduce motion" the flame still runs (1.45: the user has reduce motion on and wants it animated)', still === 'flame', still);
  await p.emulateMediaFeatures([{ name: 'prefers-reduced-motion', value: 'no-preference' }]);
  const best = C.filter(c => /^(Best \d|Moves together most)/.test(c.head));
  check('the Combos tab: 1–4 cards at your bar ("Best N" / "Moves together most"), its label counting them', best.length >= 1 && best.length <= 4 && tabsPre.includes(`Combos (${best.length})`), { heads: best.map(c => c.head.slice(0, 60)), tabs: tabsPre });
  check('…each card\'s together % in its grade\'s colour (60%+), "alone, multiplied" beside it uncoloured', best.every(c => /· (?:<\/i>)?together /.test(c.html) && +(c.html.match(/<b class="g-[a-f] conf lkc"[^>]*>(\d+)<small[^>]*>%<\/small><\/b>/) || [])[1] >= 60 /* (1.82.0, the look: the chance at the right of the heading, a ring beside it) */ && /<span class="dim">· alone, multiplied: \d+%(?:<i class="lkx">)? — they (move together|move about independently|pull apart)(?:<\/i>)?<\/span>/ /* (1.83, the look: those words stand aside, .lkx) */.test(c.html)), best.map(c => c.head));
  const legBad = best.flatMap(c => c.legs).filter(l => !l.length || !l.every(w => shown.includes(w)));
  check('…every leg is a line the Team picks or Props tab shows (its player, its line)', best.every(c => c.legs.length >= 2) && !legBad.length, legBad.slice(0, 4));
  let tabHtml = await inRoot(p, r => r.innerHTML);
  check('…no live % and nothing priced (no "% now", no odds, no fair price), no NaN', !/\d+% now|now ~?\d+%|~\d+% to|NaN|undefined|fair price|\bodds:/i.test(tabHtml.replace(/No odds, no prices\./g, '')));

  // ── 2. your combo: ＋ on two cards, kept through a reload and in a second tab ──────────────────────────────────────────────────
  await tab(p, 'props'); await sleep(300);
  // (1.38: ＋ on Claude's own card — the reading's own lines, data-gen="1", are many more now)
  const plus = name => inRoot(p, (r, name) => { const row = [...r.querySelectorAll('.row')].find(x => (x.querySelector(':scope > .pick .lbl')?.textContent || '').includes(name) && x.dataset.gen !== '1' && !/panel's line/.test(x.querySelector(':scope > .pick')?.textContent || '')); const bt = row && row.querySelector('button.sgpadd'); if (!bt) return null; const was = bt.textContent; bt.click(); return was; }, name);
  const was1 = await plus('Mitchell'); await sleep(400);
  const on1 = await inRoot(p, r => { const row = [...r.querySelectorAll('.row')].find(x => (x.querySelector(':scope > .pick .lbl')?.textContent || '').includes('Mitchell') && x.dataset.gen !== '1'); const bt = row && row.querySelector('button.sgpadd'); return bt ? [bt.textContent, bt.getAttribute('aria-pressed')] : null; });
  check('Props: ＋ at the right of Mitchell\'s card adds it (✓, pressed)', was1 === '＋' && on1 && on1[0] === '✓' && on1[1] === 'true', { was1, on1 });
  const was2 = await plus('Turner'); await sleep(400);
  const msg2 = await inRoot(p, r => [...r.querySelectorAll('.sgpmsg')].map(x => x.textContent.replace(/\s+/g, ' ')).join(' | '));
  const line2 = await inRoot(p, r => r.querySelector('.sgpteaser')?.textContent.replace(/\s+/g, ' ').trim());
  check('…＋ on Turner\'s Under adds the second leg, the builder saying on the Props tab itself that an Under may not be listed by an exchange\'s combos, your combo\'s line above it', was2 === '＋' && /Turner.*an Under — Kalshi's combos may not list it\./.test(msg2 || '') && /^Your combo: 2 legs · together \d+% · Combos ›$/.test(line2 || ''), { msg2, line2 });
  let mine = await store(p, `sgp:nba:${GID}`), open = mine?.combos?.find(c => c.id === mine.open);
  check('…kept at once in Tampermonkey\'s storage (sgp:nba:77): the open combo, 2 legs, its together priced at the tap', !!open && open.legs.length === 2 && Number.isFinite(+open.c) && +open.at === +saved.at, open && { legs: open.legs.map(l => l.ref), c: open.c });
  await tab(p, 'team'); await sleep(300);
  const teaser2 = await inRoot(p, r => r.querySelector('.sgpteaser')?.textContent.replace(/\s+/g, ' ').trim());
  check('…the teaser now follows your combo', /^Your combo: 2 legs · together \d+% · Combos ›$/.test(teaser2 || ''), teaser2);
  // (1.36) my slip: the head's chip counts the open legs across games; it opens the slip and Done closes it
  await sleep(3200); await tab(p, 'team'); await sleep(300); // (the slip reads the stores at most every 3 s)
  const chip = await inRoot(p, r => { const b = r.querySelector('button[data-act="slipHead"]'); return b ? b.textContent : null; });
  await inRoot(p, r => r.querySelector('button[data-act="slipHead"]')?.click()); await sleep(300);
  const slipV = await inRoot(p, r => { const t = (r.textContent || '').replace(/\s+/g, ' '); return [/My slip · 2 legs across 1 game/.test(t), /The whole slip ?· together /.test(t) && [...r.querySelectorAll('.best.sgp > .h')].some(h => /^The whole slip/.test(h.textContent.trim()) && /^\d+%$/.test(h.querySelector('.conf.lkc')?.textContent || '')) /* (1.82.0, the look: its chance at the right, a ring beside it) */, r.querySelectorAll('button[data-act="slipDel"]').length, !!r.querySelector('.head > [data-act="slipClose"]') /* (1.82.0: ‹ in the head) */]; });
  await inRoot(p, r => r.querySelector('button[data-act="slipClose"]')?.click()); await sleep(300);
  const back = await inRoot(p, r => !r.textContent.includes('The whole slip') && !!r.querySelector('button[data-tab="sgp"]'));
  check('1.36: the head\'s "Slip 2" chip opens my slip — "My slip · 2 legs across 1 game", the whole slip\'s chance, × on each leg, Done on top — and Done closes it', chip === 'Slip 2' && slipV && slipV.every(x => x === true || x === 2) && back, { chip, slipV, back });
  // automatic readings off from here, so Claude is asked only for the review (a held line passing its mark would ask for a fresh read)
  await p.evaluate(() => { const s = JSON.parse(localStorage.getItem('gm:settings')); s.auto = false; localStorage.setItem('gm:settings', JSON.stringify(s)); });
  await p.reload(); await until(() => inRoot(p, r => !!r.querySelector('button[data-tab="sgp"]')), 30000);
  await tab(p, 'sgp'); await sleep(400);
  C = await cards(p);
  check('a reload: Your combo · 2 legs is still there, its together line with it', C.some(c => /^Your combo · 2 legs/.test(c.head) && /· (?:<\/i>)?together /.test(c.html) && /<b class="g-[a-f] conf lkc"[^>]*>\d+<small[^>]*>%<\/small><\/b>/.test(c.html)), C.map(c => c.head.slice(0, 40)));
  {
    const p2 = await openPage(b); await p2.goto('https://www.realapp.com/IndCleGame1');
    await until(() => inRoot(p2, r => !!r.querySelector('button[data-tab="sgp"]')), 30000);
    await tab(p2, 'sgp'); await sleep(400);
    const C2 = await cards(p2);
    check('a second tab on the game sees your combo too (no reading made there: the saved one is shown)', C2.some(c => /^Your combo · 2 legs/.test(c.head)) && claude().length === 2, { heads: C2.map(c => c.head.slice(0, 40)), claude: claude().length });
    await p2.close(); await p.bringToFront();
  }

  // ── 3. live ──────────────────────────────────────────────────────────────────────────────────────────────────────────────────
  Object.assign(game, { status: 'inprogress', dateTime: new Date(Date.now() - 40 * 60000).toISOString(), period: 2, periodName: '2nd', timeRemainingMinutes: 8, timeRemainingSeconds: 32, awayTeamScore: 44, homeTeamScore: 51 });
  box = { 'Donovan Mitchell': 21, 'Myles Turner': 9 };
  // the panel learns of the start by itself once the start it holds has come (dueLive); here the start moved forward, so the game is
  // opened again, as one does when a game begins
  await p.reload(); await until(() => inRoot(p, r => !!r.querySelector('button[data-tab="sgp"]')), 30000); await tab(p, 'sgp'); await sleep(300);
  const live1 = await until(async () => { const c = (await cards(p)).find(x => /^Your combo · 2 legs/.test(x.head)); return c && /Live: 1 of 2 in, 1 to go/.test(c.head) ? c : null; }, 60000);
  check('live: Your combo says "Live: 1 of 2 in, 1 to go"', !!live1, live1 ? live1.head : await inRoot(p, r => ({ live: r.querySelector('.live')?.textContent, vis: document.visibilityState, mine: [...r.querySelectorAll('.best.sgp')].map(c => c.querySelector('.h')?.textContent).slice(0, 1) })));
  const legs1 = await inRoot(p, r => { const c = [...r.querySelectorAll('.best.sgp')].find(x => /^Your combo · 2 legs/.test(x.querySelector('.h')?.textContent.trim() || '')); return c ? [...c.querySelectorAll(':scope > .row')].map(x => ({ cls: x.className, txt: x.textContent.replace(/\s+/g, ' '), won: !!x.querySelector('.res.win'), watch: /Leg to watch — /.test(x.textContent), lg: !!x.querySelector('.trk .lg'), lt: !!x.querySelector('.lt[data-t="1"]') })) : null; });
  const mi = (legs1 || []).find(x => /Mitchell/.test(x.txt)), tu = (legs1 || []).find(x => /Turner/.test(x.txt));
  check('…Mitchell\'s leg, past its line, has its ✓', !!mi && mi.won && /s-won/.test(mi.cls), mi && mi.txt.slice(0, 80));
  check('…Turner\'s leg is the leg to watch: its live line in numbers and its gauge', !!tu && tu.watch && tu.lg && tu.lt && !/\d+% now/.test(tu.txt), tu && tu.txt.slice(0, 160));
  { // the leg to watch ticks with Real's clock between reads
    Object.assign(clock, { running: true, at: Date.now(), left: game.timeRemainingMinutes * 60 + game.timeRemainingSeconds }); await sleep(4500);
    const grab = () => inRoot(p, r => { const c = [...r.querySelectorAll('.best.sgp')].find(x => /^Your combo/.test(x.querySelector('.h')?.textContent.trim() || '')), el = c && c.querySelector('.lt[data-t="1"]'); return el ? [window.__nLeft(el).lc, el.querySelector('.lp')?.textContent, el.dataset.s, el.dataset.hd === '1', ((el.closest('.trk') || el).textContent.match(/ in ~\d+m/) || [''])[0], (r.querySelector('.gclk, .hgclk') || {}).textContent || ''] : null; }); // (1.79.0 (M1): his own minutes left, "in ~26m", and the game's clock)
    let a = null, z = null;
    for (let i = 0; i < 8; i++) { a = await grab(); await sleep(1300); z = await grab(); /* (1.69.0 (h1): the clock in Real's form — whole seconds —, so 1.3 s apart: 0.7 s can fall inside one second shown) */ if (a && z && a[2] === z[2] && (!z[3] || a[1] === z[1]) && (!z[4] || a[5] !== z[5])) break; } // (1.38: a held line's number can be finishing a glide from a box read for a second or so — then it holds)
    check('…its clock moves on its own while Real\'s clock runs — and its projection with it, or (a prop from Real\'s box, 1.38) held between box reads', !!a && !!z && a[2] === z[2] && (z[4] ? z[3] && a[4] === z[4] && a[5] !== z[5] /* (1.79.0 (M1): a player's leg goes by his own minutes, from Real's box: they and his projection hold between box reads while the game's clock runs) */ : a[0] !== z[0]) && (z[3] ? a[1] === z[1] : a[1] !== z[1]), { before: a, after: z });
    clock.running = false;
  }
  { // (1.48 — "have the percentages live for the combos same thing with demon") the combo's chance now: one leg left, it is that leg's
    //   chance now; Turner closer to his line (Under 17.5) → the leg's and the combo's chances drop with Real's next box, no new reading
    const pct = () => inRoot(p, r => { const c = [...r.querySelectorAll('.best.sgp')].find(x => /^Your combo/.test(x.querySelector('.h')?.textContent.trim() || '')); if (!c) return null; const n = c.querySelector('[data-sgn]'); return { n: n && n.textContent, cls: n && n.className, legs: [...c.querySelectorAll('[data-sgl]')].map(e => e.textContent), head: c.querySelector('.h').textContent.replace(/\s+/g, ' ').trim() }; });
    const a = await until(async () => { const z = await pct(); return z && z.n ? z : null; }, 15000);
    check('…live, your combo\'s chance now — "together N% now · read at M%", in its grade\'s colour; with one leg left, that leg\'s chance now', !!a && /^\d+%$/.test(a.n) && /\bg-[a-f]\b/.test(a.cls) && a.legs.length === 1 && a.legs[0] === a.n && /· together now ?· read at \d+%.*\D\d+%$/.test(a.head) && a.head.endsWith(a.n) /* (1.82.0, the look: the chance now at the end of the heading) */, a);
    const calls0 = claude().length;
    box = { 'Donovan Mitchell': 21, 'Myles Turner': 15 };
    const b2 = await until(async () => { const z = await pct(); return z && z.n && a && parseInt(z.n, 10) < parseInt(a.n, 10) ? z : null; }, 20000);
    check('…Turner closer to his line (9 → 15 points): the leg\'s and the combo\'s chances drop with Real\'s next box — no new reading', !!b2 && b2.legs[0] === b2.n && claude().length === calls0, { a, b2, calls: [calls0, claude().length] });
    box = { 'Donovan Mitchell': 21, 'Myles Turner': 9 };
  }
  { // a combo's risk fold, opened with a click, stays open through the live check's re-draws
    const opened = await inRoot(p, r => { const c = [...r.querySelectorAll('.best.sgp')].find(x => x.querySelector('.rkh')); if (!c) return null; const h = c.querySelector('.h').textContent.trim(); c.querySelector('.rkh').click(); return h; });
    await sleep(300);
    const isOpen = h => inRoot(p, (r, h) => { const c = [...r.querySelectorAll('.best.sgp')].find(x => x.querySelector('.h').textContent.trim().slice(0, 12) === h.slice(0, 12)), k = c && c.querySelector('.rkf > .risk'); return k ? getComputedStyle(k).display !== 'none' : null; }, h);
    const o1 = opened && await isOpen(opened);
    Object.assign(game, { awayTeamScore: 46 }); // a basket: the live check re-draws the tab
    const redrawn = await until(() => inRoot(p, r => /IND 46-51|46-51/.test(r.querySelector('.live')?.textContent || '')), 20000);
    await sleep(500);
    const o2 = opened && await isOpen(opened);
    check('…a combo\'s risk fold opens with a click and stays open through the live check\'s re-draw', !!opened && o1 === true && !!redrawn && o2 === true, { opened, o1, redrawn: !!redrawn, o2 });
  }
  box = { 'Donovan Mitchell': 23, 'Myles Turner': 19 }; Object.assign(game, { awayTeamScore: 50, homeTeamScore: 55 });
  const lost = await until(async () => { const c = (await cards(p)).find(x => /^Your combo · 2 legs/.test(x.head)); return c && /✗ Lost — /.test(c.txt) ? c : null; }, 30000);
  check('…Turner passes 17.5: his leg lost turns the combo ✗ ("✗ Lost — … lost", the card\'s edge red)', !!lost && /s-lost/.test(lost.tone) && /Turner.*lost/.test(lost.txt), lost && lost.txt.match(/✗ Lost — .{0,120}/)?.[0]);

  // ── 4. the final, the review ─────────────────────────────────────────────────────────────────────────────────────────────────
  box = { 'Donovan Mitchell': 28, 'Myles Turner': 19, 'Jarrett Allen': 14 };
  Object.assign(game, { status: 'final', isClosed: true, isPostProcessed: true, period: 4, periodName: 'Final', timeRemainingMinutes: 0, timeRemainingSeconds: 0, awayTeamScore: 109, homeTeamScore: 118, gameEndDateTime: new Date(Date.now() - 60000).toISOString() });
  const g1 = await until(async () => { const s = await store(p, `pred:nba:${GID}`); return s?.graded ? s : null; }, 120000, 1000);
  check('the review comes once the game is final: graded.sgp on the reading — the panel\'s combos and yours, each settled on Real\'s final box', !!g1?.graded?.sgp && g1.graded.sgp.rows.some(x => x.w === 'mine' && x.done === 'lost') && g1.graded.sgp.rows.filter(x => x.w !== 'mine').every(x => ['won', 'lost', 'reduced', 'open'].includes(x.done)), g1?.graded?.sgp && g1.graded.sgp.rows.map(x => `${x.w}:${x.done}`));
  mine = await store(p, `sgp:nba:${GID}`); open = mine?.combos?.find(c => c.id === mine.open);
  check('…your combo keeps how it ended in its own store (res: lost — Mitchell won, Turner lost)', open?.res?.done === 'lost' && JSON.stringify([...open.res.legs].sort()) === JSON.stringify(['lost', 'won']), open?.res);
  const L1 = await store(p, 'learn:nba');
  await sleep(9000); // three more rounds of the review timer
  const g2 = await store(p, `pred:nba:${GID}`), L2 = await store(p, 'learn:nba');
  check('…written once: the reading\'s review unchanged three rounds later, the learner\'s combos counted once (yours apart)', g2?.graded?.at === g1.graded.at && JSON.stringify(L2?.sgp) === JSON.stringify(L1?.sgp) && (L1?.sgp?.mine?.l || 0) === 1 && ((L1?.sgp?.pre?.w || 0) + (L1?.sgp?.pre?.l || 0)) >= 1, L1?.sgp && { pre: L1.sgp.pre && [L1.sgp.pre.w, L1.sgp.pre.l], mine: L1.sgp.mine && [L1.sgp.mine.w, L1.sgp.mine.l] });
  await sleep(500);
  await until(() => inRoot(p, r => !!r.querySelector('button[data-tab="results"]')), 20000);
  const tabsFin = await inRoot(p, r => { const bs = [...r.querySelectorAll('.tabs button[data-tab]')], row = r.querySelector('.tabs'); return { n: bs.length, labels: bs.map(x => x.textContent), tops: [...new Set(bs.map(x => Math.round(x.getBoundingClientRect().top)))], fits: row ? row.scrollWidth <= row.clientWidth + 1 : false, more: row ? row.classList.contains('more') : false, whole: bs.every(x => x.scrollWidth <= x.clientWidth + 1), cue: row ? row.scrollWidth <= row.clientWidth + 1 || row.classList.contains('cr') : false }; });
  check('seven tabs (Results, Team picks, Props, Combos, Projections, Polls, Why) on one row, each label whole, the row scrolling with its fade', tabsFin.n === 7 && tabsFin.tops.length === 1 && tabsFin.whole && tabsFin.cue /* (1.70.7 F3: the row scrolls with an edge fade — every label whole — where 1.70.6 shrank its labels to fit) */ && tabsFin.labels.some(x => /^Combos/.test(x)), tabsFin);
  await tab(p, 'results'); await sleep(400);
  const res = await inRoot(p, r => r.textContent.replace(/\s+/g, ' '));
  check('Results: the combos\' line — the panel\'s record at your bar and yours', /Same-game combos: the panel's \d+-\d+/.test(res) && /yours 0-1|Yours/.test(res) && !/NaN|undefined/.test(res), (res.match(/Same-game combos: .{0,160}/) || [''])[0]);
  await tab(p, 'sgp'); await sleep(400);
  C = await cards(p);
  check('the Combos tab after the final: your combo "✗ Lost — …", no ＋ left anywhere', C.some(c => /^Your combo · 2 legs/.test(c.head) && /✗ Lost — /.test(c.txt)) && !(await inRoot(p, r => !!r.querySelector('button.sgpadd'))), C.map(c => c.head.slice(0, 40)));
  await inRoot(p, r => r.querySelector('button[data-act="record"]')?.click()); await sleep(800);
  const rec = await inRoot(p, r => r.textContent.replace(/\s+/g, ' '));
  check('📈: the combos\' record ("Same-game combos the panel suggested …", yours kept apart)', /Same-game combos the panel suggested \(graded by the script on Real's final box/.test(rec) && /yours 0-1(?:, expected 0\.\d)? \(kept apart/ /* (1.84.21: what was expected beside every record) */.test(rec) && !/NaN|undefined/.test((rec.match(/Same-game combos the panel suggested.{0,400}/) || [''])[0]), (rec.match(/Same-game combos the panel suggested.{0,220}/) || [''])[0]);
  await inRoot(p, r => r.querySelector('button[data-act="closeRecord"]')?.click());

  // ── 5. the network ─────────────────────────────────────────────────────────────────────────────────────────────────────────────
  const kinds = claude().map(x => x.kind);
  check('Claude: the reading, its picks and one review — three calls (the combos cost none)', kinds.length === 3 && kinds.filter(k => k === 'reading').length === 1 && kinds.filter(k => k === 'picks').length === 1 && kinds.filter(k => k === 'review').length === 1, kinds);
  check('only GETs went to Real, and the page asked no other host', [...methods].every(m => m === 'GET'), [...methods]);
  const hosts = [...new Set(net.map(x => new URL(x.u).host))];
  check('Tampermonkey\'s requests: Anthropic, Edge and the outside scoreboards only — never Kalshi', hosts.every(h => ['api.anthropic.com', 'edgehq.up.railway.app', 'api-web.nhle.com', 'site.api.espn.com', 'cdn.nba.com'].includes(h)) && !hosts.some(h => /kalshi/.test(h)), hosts);
  const edge = net.filter(x => x.u.startsWith('https://edgehq.up.railway.app/'));
  check('Edge (a key set): the reading\'s summary went, with nothing of the combos in it', edge.length >= 1 && edge.every(x => x.m === 'POST' && !/sgp|combo|parlay|legs/i.test(x.body)), edge.map(x => x.body.slice(0, 120)));
  const diag = await store(p, 'diag');
  const kindsLog = Object.values(diag?.items || {}).map(x => x.kind);
  check('nothing about the combos in the problem log', !kindsLog.some(k => /combo/i.test(k)), kindsLog);
  console.log('errors ' + JSON.stringify(errs));
  console.log(`${checks} checks, ${wrong} wrong`);
  await b.close();
  if (wrong || errs.length) process.exitCode = 1;
})();
