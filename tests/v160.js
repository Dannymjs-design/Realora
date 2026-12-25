// 1.60, in a browser: the off-script check. IND @ CLE (NBA) against a stand-in Real and a stand-in Claude, Tampermonkey's storage kept in
// the page's localStorage; ⚙ totals at your bar (so the reading's totals are rows), and the sport's record seeded with both corrections on
// (60 leaning lines said 70 and hit 60, their script came 20 times and they won 4 — the shift −7 and the cap):
//  · a pre-game reading → saved with `os` (the game's four scripts, outside the picks); every line marked with its worst script; the
//    leaning lines of Claude's own said 7 lower (os0 kept); the rows past the cap marked os_out;
//  · the panel: the strip on top of Team picks, a leaning card's own line and its "leans on one game script → N%" step, the rows left out
//    listed under the picks with their reason, none of them a card or a combo leg;
//  · the final (a low-scoring game: that script came) → the review → the reading adds itself to the record once; 📈 shows the sport's line;
//  · GET only to Real; Claude = the reading + its picks + one review (the check costs no call); no other host.
const puppeteer = require('puppeteer');
const fs = require('fs');
let script = fs.readFileSync(require('path').join(__dirname, '..', 'real-predictor.user.js'), 'utf8').replace('saver: true }', 'saver: false }').replace('MP_ON = true', 'MP_ON = false'); // (1.91.0: the shift as it was before the three numbers, which keep it as a record only)
for (const [a, b] of [['}, 36000);', '}, 4000);'], ['Date.now() - lastLiveCheck < 69000', 'Date.now() - lastLiveCheck < 3000'], ['Date.now() - lastAutoRun < 180000', 'Date.now() - lastAutoRun < 3000'],
  ["attachShadow({ mode: 'closed' })", "attachShadow({ mode: 'open' })"], ['setTimeout(gradePending, 25000);', 'setTimeout(gradePending, 2500);'], ['setInterval(gradePending, 180000);', 'setInterval(gradePending, 3000);']]) {
  if (!script.includes(a)) throw new Error(`the script no longer has "${a}" — this test speeds it up there`);
  script = script.replace(a, b);
}
const GID = 77, T = { 1: { id: 1, key: 'IND', name: 'Pacers' }, 2: { id: 2, key: 'CLE', name: 'Cavaliers' } };
const players = [['Pascal', 'Siakam', 1, 24, 7, 3.9], ['Tyrese', 'Haliburton', 1, 19, 4, 9.1], ['Myles', 'Turner', 1, 15, 7.2, 1.5], ['Andrew', 'Nembhard', 1, 11, 3.1, 4.6], ['Obi', 'Toppin', 1, 9.5, 4.1, 1.2],
  ['Jarrett', 'Allen', 2, 13.6, 10.2, 1.8], ['Donovan', 'Mitchell', 2, 26.5, 4.5, 5.2], ['Darius', 'Garland', 2, 20.1, 2.9, 6.8], ['Evan', 'Mobley', 2, 18.4, 9.1, 3.2], ['Max', 'Strus', 2, 10.2, 4, 2.6]];
const tp = (market, pick, team, conf) => ({ market, pick, team, counts: 'score', confidence: conf, reason: 'r', against: 'a', risk: 'PACE & EFFICIENCY: IND runs', risk_clear: 70 });
const pp = (player, team, market, line, pick, proj, lo, hi, conf) => ({ player, team, market, line: String(line), pick, projection: proj, range_low: lo, range_high: hi, confidence: conf, reason: 'r', against: 'a', risk: 'MINUTES WATCH: a quiet night', risk_clear: 72 });
// six rows that all need the points to come (the total, both team totals, both halves, a half's team total), a side, three props
const read = { summary: 'CLE by 6.', winner: { team: 'CLE', win_probability: 70, projected_score: 'IND 108.4 - CLE 114.2' }, projected_points: { away: 108.4, home: 114.2 },
  period_points: [{ period: 'Q1', away: 27, home: 29 }, { period: 'Q2', away: 27.5, home: 28.5 }, { period: 'Q3', away: 27, home: 28.5 }, { period: 'Q4', away: 26.9, home: 28.2 }],
  team_stats: [{ team: 'IND', stat: 'threes', value: 12.4, low: 8, high: 17 }, { team: 'CLE', stat: 'threes', value: 13.1, low: 9, high: 18 }, { team: 'IND', stat: 'rebounds', value: 42, low: 35, high: 50 }, { team: 'CLE', stat: 'rebounds', value: 45.5, low: 38, high: 53 }],
  team_picks: [tp('Moneyline', 'CLE', 'CLE', 70), tp('Total Points', 'Over 214.5', 'game', 78), tp('CLE Team Total', 'Over 106.5', 'CLE', 70), tp('IND Team Total', 'Over 101.5', 'IND', 70), tp('1st Half Total', 'Over 106.5', 'game', 70), tp('2nd Half Total', 'Over 104.5', 'game', 75), tp('1st Half CLE Team Total', 'Over 54.5', 'CLE', 66)],
  player_props: [pp('Donovan Mitchell', 'CLE', 'Points', 19.5, 'over', 26.5, 18, 35, 82), pp('Myles Turner', 'IND', 'Points', 17.5, 'under', 15, 9, 21, 68), pp('Jarrett Allen', 'CLE', 'Rebounds', 8.5, 'over', 10.2, 6, 14, 66)],
  player_projections: players.map(([f, l, tm, pts, reb, ast]) => ({ player: `${f} ${l}`, team: tm === 1 ? 'IND' : 'CLE', stats: [{ stat: 'MIN', value: 32 }, { stat: 'PTS', value: pts, low: pts * 0.6, high: pts * 1.4 }, { stat: 'REB', value: reb, low: reb * 0.5, high: reb * 1.6 }, { stat: 'AST', value: ast, low: ast * 0.4, high: ast * 1.7 }] })),
  key_factors: ['k'], risks: ['r'], poll_picks: [], market_reads: [] };
// the review of a 95-99 final: every total lost, the side and the three props won
const G = (ref, type, market, pick, confidence, result, actual) => ({ ref, type, market, pick, confidence, result, actual });
const grade = { picks: [G('W', 'winner', 'Winner', 'CLE', 70, 'win', 'CLE 99-95'), G('T1', 'team', 'Moneyline', 'CLE', 70, 'win', '99-95'), G('T2', 'team', 'Total Points', 'Over 214.5', 78, 'loss', '194'), G('T3', 'team', 'CLE Team Total', 'Over 106.5', 70, 'loss', '99'),
  G('T4', 'team', 'IND Team Total', 'Over 101.5', 70, 'loss', '95'), G('T5', 'team', '1st Half Total', 'Over 106.5', 70, 'loss', '96'), G('T6', 'team', '2nd Half Total', 'Over 104.5', 75, 'loss', '98'), G('T7', 'team', '1st Half CLE Team Total', 'Over 54.5', 66, 'loss', '50'),
  G('P1', 'prop', 'Points', 'Donovan Mitchell Over 19.5', 82, 'win', '24'), G('P2', 'prop', 'Points', 'Myles Turner Under 17.5', 68, 'win', '12'), G('P3', 'prop', 'Rebounds', 'Jarrett Allen Over 8.5', 66, 'win', '9')],
  projections: [], misses: [], reads: [], summary: '5-6.', playbook: [] };
const START = Date.now() + 100000; // (soon: the live check reads a game only from a minute before its start — that read is what sees the final)
const game = { id: GID, sport: 'nba', season: 2026, status: 'scheduled', awayTeamId: 1, homeTeamId: 2, awayTeam: T[1], homeTeam: T[2], dateTime: new Date(START).toISOString(), period: 0, periodName: '', timeRemainingMinutes: null, timeRemainingSeconds: null, awayTeamScore: 0, homeTeamScore: 0, isClosed: false, gameEndDateTime: null };
let box = null;
const sv = o => Object.entries(o).map(([label, value]) => ({ label, value }));
const stats = () => (!box ? {} : { playerBoxScores: players.map(([f, l, tm, , reb, ast], i) => ({ teamId: tm, playerId: 10 + i, player: { firstName: f, lastName: l }, statValues: sv({ min: 34, pts: box[`${f} ${l}`] ?? 8, reb: Math.round(reb - 1), ast: Math.round(ast), '3fg': '1/3', stl: 0, blk: 0, pf: 1 }) })),
  gameBoxScore: { periods: [{ label: '1st', awayTeamScore: 22, homeTeamScore: 24 }, { label: '2nd', awayTeamScore: 24, homeTeamScore: 26 }, { label: '3rd', awayTeamScore: 25, homeTeamScore: 24 }, { label: '4th', awayTeamScore: 24, homeTeamScore: 25 }],
    teamBoxScores: [{ teamId: 1, statValues: sv({ '3fg': '9/33', reb: 41, ast: 19, to: 12, fts: '12/16', pts: 95 }) }, { teamId: 2, statValues: sv({ '3fg': '10/36', reb: 47, ast: 21, to: 11, fts: '13/18', pts: 99 }) }] } });
const page = `<!doctype html><html><head><title>Pacers vs Cavaliers | Real Sports App</title></head><body style="background:#000;color:#ddd"><h1>Game</h1><script>
const appFetch=window.fetch; setTimeout(()=>appFetch('https://web.realapp.com/games/${GID}/sport/nba/feed',{headers:{'real-request-token':'t'+Date.now()}}),300); setInterval(()=>appFetch('https://web.realapp.com/livefeed/all/feed',{headers:{'real-request-token':'t'+Date.now()}}),2000);</script></body></html>`;
const SETTINGS = { apiKey: 'sk-ant-test', model: 'claude-sonnet-5-5', auto: true, dailyBudget: 30, open: true, pinned: true, minConf: 55, learn: true, totalsHigh: false, liveBoard: false, together: false, learnAuto: false };
// The record is derived: the daily walk rebuilds it from the reviewed readings still saved. So the storage starts with 15 of them, made on
// 1.60 (each 4 lines leaning on a low-scoring game and 8 props leaning on nothing, all said 70): in 5 the low-scoring script came and 4 of
// their 20 leaning lines won, in 10 it did not and 32 of 40 won; 96 of the 120 others won — and with the record they add up to.
const RECORD = { at: Date.now(), s: { nba: { r: 15, f: { n: 60, sum: 4200, hit: 36 }, t: { n: 120, sum: 8400, hit: 96 }, c: { n: 20, hit: 4 }, o: { n: 40, hit: 32 } } }, add: {} };
const DAY = 86400000, OLD = {};
for (let i = 0; i < 15; i++) {
  const came = i < 5, at = Date.now() - (40 - i) * DAY, won = ref => (ref[0] === 'T' ? (came ? i < 4 && ref === 'T1' : !(i < 13 && ref === 'T4')) : !(ref === 'P1' || (ref === 'P2' && i < 9)));
  const tm = (market, pick) => ({ market, pick, team: 'game', counts: 'score', confidence: 70, reason: 'r', against: 'a', os: ['lo', 20, 208.5] });
  const pred = { winner: { team: 'BOS', win_probability: 61 }, projected_points: { away: 108, home: 113 }, team_picks: [tm('Total Points', 'Over 213.5'), tm('1st Half Total', 'Over 105.5'), tm('2nd Half Total', 'Over 104.5'), tm('1st Quarter Total', 'Over 52.5')],
    player_props: Array.from({ length: 8 }, (_, j) => ({ player: `Player ${'ABCDEFGH'[j]}`, team: j < 4 ? 'NYK' : 'BOS', market: 'Points', line: '14.5', pick: 'over', projection: 18, confidence: 70, reason: 'r', against: 'a', os: ['a', 60, 2.5] })), player_projections: [] };
  const refs = ['T1', 'T2', 'T3', 'T4', 'P1', 'P2', 'P3', 'P4', 'P5', 'P6', 'P7', 'P8'];
  OLD[`pred:nba:${9000 + i}`] = { at, ver: '1.60.0', kind: 'pre', sport: 'nba', names: { a: { key: 'NYK', name: 'Knicks' }, h: { key: 'BOS', name: 'Celtics' } }, label: 'NYK @ BOS', bar: 55, start: new Date(at + 3600000).toISOString(), pred,
    os: { v: 1, q: { a: 2.5, h: -13.5, hi: 237.5, lo: 208.5 }, p: { a: 25, h: 26, hi: 25, lo: 25 }, m: 12, n: { lo: 4 } },
    graded: { at: at + 5 * 3600000, final: came ? { away: 95, home: 99 } : { away: 110, home: 115 }, picks: refs.map(ref => ({ ref, type: ref[0] === 'T' ? 'team' : 'prop', result: won(ref) ? 'win' : 'loss', confidence: 70 })), learn: { kind: 'pre' }, learned: 1 } };
}
let checks = 0, wrong = 0;
const check = (what, ok, got) => { checks++; if (!ok) wrong++; console.log(`${ok ? 'ok   ' : 'WRONG'} ${what}${got !== undefined && !ok ? ` → ${typeof got === 'string' ? got : JSON.stringify(got)}` : ''}`); };
const sleep = ms => new Promise(r => setTimeout(r, ms));
const net = [], methods = new Set(), errs = [];
const GM = `(() => { const P = 'gm:';
  if (!localStorage.getItem(P + 'settings')) { localStorage.setItem(P + 'settings', ${JSON.stringify(JSON.stringify(SETTINGS))}); localStorage.setItem(P + 'offscript', ${JSON.stringify(JSON.stringify(RECORD))}); for (const [k, v] of Object.entries(JSON.parse(${JSON.stringify(JSON.stringify(OLD))}))) localStorage.setItem(P + k, JSON.stringify(v)); }
  window.GM_getValue = (k, d) => { const v = localStorage.getItem(P + k); return v == null ? d : JSON.parse(v); };
  window.GM_setValue = (k, v) => { localStorage.setItem(P + k, JSON.stringify(v)); };
  window.GM_deleteValue = k => { localStorage.removeItem(P + k); };
  window.GM_listValues = () => Object.keys(localStorage).filter(k => k.startsWith(P)).map(k => k.slice(P.length));
  window.unsafeWindow = window; window.GM_setClipboard = () => {}; window.GM_notification = () => {}; window.GM_info = { script: { version: '1.60.0' } };
  const READ = ${JSON.stringify(JSON.stringify(read))}, GRADE = ${JSON.stringify(JSON.stringify(grade))};
  window.GM_xmlhttpRequest = o => { const u = String(o.url), d = String(o.data || '');
    const kind = /You review your own earlier/.test(d) ? 'review' : /You turn a finished game reading/.test(d) ? 'picks' : /You are a sharp, calibrated/.test(d) ? 'reading' : '';
    try { window.__net && window.__net(JSON.stringify({ m: o.method || 'GET', u, kind, has: /offscript|os_out|"os0"|leans on one game script/i.test(d) })); } catch (e) { /* recorded where it can be */ }
    if (u.startsWith('https://api.anthropic.com/')) { const txt = kind === 'review' ? GRADE : READ; setTimeout(() => o.onload({ status: 200, finalUrl: u, responseText: JSON.stringify({ stop_reason: 'end_turn', usage: { input_tokens: 20000, output_tokens: 5000 }, content: [{ type: 'text', text: txt }] }) }), 600); return { abort() {} }; }
    setTimeout(() => o.onerror && o.onerror({ status: 0 }), 5); return { abort() {} }; /* the outside scoreboards (the live clock) answer nothing here */ };
})();`;
async function openPage(b) {
  const p = await b.newPage(); await p.setViewport({ width: 1400, height: 1300, deviceScaleFactor: process.env.SHOT ? 2 : 1 });
  p.on('pageerror', e => errs.push(String(e)));
  await p.exposeFunction('__net', s => net.push(JSON.parse(s)));
  await p.setRequestInterception(true);
  p.on('request', async r => { const u = r.url();
    if (u.startsWith('https://www.realapp.com/')) return r.respond({ contentType: 'text/html', body: page });
    if (u.startsWith('https://web.realapp.com/')) { const cors = { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*' };
      if (r.method() === 'OPTIONS') return r.respond({ status: 204, headers: cors, body: '' }); methods.add(r.method());
      const path = u.split('?')[0]; let body = {};
      if (new RegExp(`/games/${GID}/sport/nba/light$`).test(path)) body = { game };
      else if (new RegExp(`/games/${GID}/sport/nba/stats$`).test(path)) body = stats();
      else if (new RegExp(`/games/${GID}/sport/nba/players$`).test(path)) body = { players: players.map(([f, l, tm], i) => ({ id: 10 + i, teamId: tm, firstName: f, lastName: l, position: 'F', team: T[tm] })) };
      return r.respond({ contentType: 'application/json', headers: cors, body: JSON.stringify(body) }); }
    if (u.startsWith('https://realsports.io/') || u.startsWith('data:')) return r.continue();
    methods.add(`other host ${new URL(u).host}`); return r.respond({ status: 404, body: '' }); });
  await p.evaluateOnNewDocument(GM);
  await p.evaluateOnNewDocument(script);
  return p;
}
const inRoot = (p, fn, ...a) => p.evaluate((src, ...a) => { const r = document.getElementById('real-predictor')?.shadowRoot; return r ? (0, eval)(`(${src})`)(r, ...a) : null; }, String(fn), ...a);
const tab = (p, k) => inRoot(p, (r, k) => { const x = r.querySelector(`button[data-tab="${k}"]`); if (x) x.click(); return !!x; }, k);
const store = (p, k) => p.evaluate(k => { const v = localStorage.getItem('gm:' + k); return v == null ? null : JSON.parse(v); }, k);
const until = async (fn, ms = 60000, step = 500) => { const t0 = Date.now(); let v = null; while (Date.now() - t0 < ms) { v = await fn(); if (v) return v; await sleep(step); } return v; };
const flat = s => String(s || '').replace(/\s+/g, ' ').trim();

(async () => {
  const b = await puppeteer.launch({ args: ['--no-sandbox'] });
  const p = await openPage(b);
  await p.goto('https://www.realapp.com/IndCleGame1');

  // ── 1. the pre-game reading ──────────────────────────────────────────────────────────────────────────────────────────────────────
  await until(() => store(p, `pred:nba:${GID}`), 150000);
  await sleep(2000);
  const saved = await store(p, `pred:nba:${GID}`), O = saved && saved.os, tps = saved?.pred?.team_picks || [], pps = saved?.pred?.player_props || [], all = [...tps, ...pps];
  check('the pre-game reading is saved with the game\'s four scripts outside its picks (os: the cuts, each script\'s share)', !!O && O.v === 1 && ['a', 'h', 'hi', 'lo'].every(k => Math.abs(Math.abs(O.q[k] % 1) - 0.5) < 1e-9 && O.p[k] >= 8 && O.p[k] <= 45) && !('os' in (saved.pred || {})), O);
  check('every line of its picks is marked with its worst script, its chance there and the cut', all.length >= 10 && all.every(t => Array.isArray(t.os) && ['a', 'h', 'hi', 'lo'].includes(t.os[0]) && t.os[1] >= 0 && t.os[1] <= 100 && t.os[2] === O.q[t.os[0]]), all.map(t => t.os));
  const total = tps.find(t => t.market === 'Total Points'), ml = tps.find(t => t.market === 'Moneyline');
  check('the total\'s Over leans on the low-scoring games; the moneyline CLE on IND winning', total && total.os[0] === 'lo' && total.os[1] < 40 && ml && ml.os[0] === 'a' && ml.os[1] < 40, [total && total.os, ml && ml.os]);
  const moved = all.filter(t => t.os0 != null);
  check('the sport\'s record has the shift on (−7): the leaning lines of Claude\'s own are said 7 lower, each keeping what it was', O.by === -7 && moved.length >= 4 && O.moved >= moved.length && moved.every(t => t.os1 === Math.max(50, t.os0 - 7) && t.confidence <= t.os1), { by: O.by, moved: moved.map(t => [t.market, t.os0, t.os1, t.confidence]) });
  check('…the total 78 → 71; the who-wins pick is left beside the winner\'s chance; a prop leaning on nothing is left alone', total.os0 === 78 && total.os1 === 71 && ml.os0 == null && pps.some(t => t.os0 == null && t.os[1] >= 40), [total.os0, total.os1, ml.os0]);
  const out = tps.filter(t => t.os_out);
  check('…and the cap: the rows past it are marked with their script, the reading says how many', O.cap === 3 && out.length >= 1 && O.cut === out.length && out.every(t => t.os_out === 'lo') && O.n.lo === 3, { cap: O.cap, cut: O.cut, n: O.n, out: out.map(t => t.market) });
  const keptLo = tps.filter(t => !t.os_out && t.os[0] === 'lo' && t.os[1] < 40 && t.confidence >= 55);
  check('…the strongest are kept: every kept row at least as strong as every row left out', keptLo.length === 3 && Math.min(...keptLo.map(t => t.confidence)) >= Math.max(...out.map(t => t.confidence)), [keptLo.map(t => t.confidence), out.map(t => t.confidence)]);
  const legs = Object.keys(saved.sgp?.leg || {}), outRefs = out.map(t => `T${tps.indexOf(t) + 1}`);
  check('no combo leg is made of a row left out', !!saved.sgp && !legs.some(r => outRefs.includes(r.replace(/A$/, ''))), { legs, outRefs });

  // ── 2. the panel ─────────────────────────────────────────────────────────────────────────────────────────────────────────────────
  await tab(p, 'team'); await sleep(500);
  const body = flat(await inRoot(p, r => r.querySelector('.body').textContent));
  const strip = flat(await inRoot(p, r => r.querySelector('.oscall')?.textContent));
  check('Team picks opens with the strip: the script in words, how likely the reading makes it, how many shown rows lean on it, how many were left out', new RegExp(`^⚠ One game script · 3 of the reading's \\d+ picksIf \\d+ points or fewer \\(about ${O.p.lo}% by this reading\\), those 3 are each under 40% to win\\.${out.length} more left out — listed under the picks$`).test(strip), strip);
  check('…above the cards', await inRoot(p, r => { const a = r.querySelector('.oscall'), c = r.querySelector('.row'); return !!(a && c && (a.compareDocumentPosition(c) & Node.DOCUMENT_POSITION_FOLLOWING)); }));
  const cardsNow = await inRoot(p, r => [...r.querySelectorAll('.row')].map(x => x.textContent.replace(/\s+/g, ' ')));
  check('a leaning card says what it leans on, and names the shift as its own step', cardsNow.some(c => /Leans on the game · if \d+ points or fewer, this (is about \d+%|loses)/.test(c) && /Claude said \d+% · leans on one game script → \d+%/.test(c)), cardsNow.find(c => /Leans on/.test(c)) || cardsNow[0]);
  const left = await inRoot(p, r => [...r.querySelectorAll('.watch')].filter(w => /One game script · more rows leaning on it/.test(w.querySelector('.h')?.textContent || '')).map(w => [...w.querySelectorAll('.wrow')].map(x => x.textContent.replace(/\s+/g, ' '))));
  check('the rows left out are listed under the picks with the reason — still saved and graded', left.length === 1 && left[0].length === out.length && left[0].every(x => /leans on the game not going one way \(\d+ points or fewer\), like stronger rows above/.test(x)) && /left out, still saved and graded/.test(body), left);
  const cardHeads = await inRoot(p, r => [...r.querySelectorAll('.row .lbl')].map(x => x.textContent.replace(/\s+/g, ' ')));
  check('…and none of them is a card', out.every(t => !cardHeads.some(h => h.includes(t.market) && h.includes(t.pick.replace('Over ', '')))), { heads: cardHeads.slice(0, 12), out: out.map(t => t.market) });
  if (process.env.SHOT) await p.screenshot({ path: process.env.SHOT });

  // ── 3. the final, the review, the record ─────────────────────────────────────────────────────────────────────────────────────────
  box = { 'Donovan Mitchell': 24, 'Myles Turner': 12, 'Jarrett Allen': 9 };
  Object.assign(game, { status: 'final', isClosed: true, isPostProcessed: true, period: 4, periodName: 'Final', timeRemainingMinutes: 0, timeRemainingSeconds: 0, awayTeamScore: 95, homeTeamScore: 99, gameEndDateTime: new Date(Date.now() - 60000).toISOString() });
  const g1 = await until(async () => { const s = await store(p, `pred:nba:${GID}`); return s?.graded ? s : null; }, 150000, 1000);
  const shownN = g1?.graded?.shown ? g1.graded.shown.wins + g1.graded.shown.losses : -1;
  check('the review comes once the game is final; the rows left out are not in the shown tally (still graded)', !!g1?.graded && g1.graded.picks.length === grade.picks.length && shownN > 0 && shownN <= all.length - out.length, g1?.graded && { shown: g1.graded.shown, n: g1.graded.picks.length });
  const rec = await until(async () => { const s = await store(p, 'offscript'); return s?.s?.nba?.r === 16 ? s : null; }, 20000);
  // what this reading adds: its own lines said 50%+ (never the who-wins pick), by whether they lean — the low-scoring script came
  const own = all.filter(t => t.market !== 'Moneyline' && !t.own), lean = own.filter(t => t.os[1] < 40), st = rec?.s?.nba;
  check('the reading adds itself to the sport\'s record at once: 16 readings, its leaning lines and the others', !!st && st.r === 16 && st.f.n === 60 + lean.length && st.t.n === 120 + own.length - lean.length && rec.add[`pred:nba:${GID}`] === 1, st);
  check('…by what each line said BEFORE the shift, and — 95-99 is the low-scoring script — every leaning line\'s script came and it lost', !!st && Math.abs(st.f.sum - 4200 - lean.reduce((a, t) => a + (t.os0 ?? t.confidence), 0)) < 1e-6 && st.c.n === 20 + lean.length && st.c.hit === 4 && st.o.n === 40 && st.t.hit === 96 + own.length - lean.length, st && { sum: st.f.sum, c: st.c, o: st.o, want: lean.map(t => t.os0 ?? t.confidence) });
  await sleep(7000); // two more rounds of the review timer
  const rec2 = await store(p, 'offscript');
  check('…once (later rounds add nothing)', rec2?.s?.nba?.r === 16 && rec2.s.nba.f.n === st.f.n, rec2?.s?.nba);
  const stripEnd = flat(await inRoot(p, r => { const x = r.querySelector('button[data-tab="team"]'); if (x) x.click(); return ''; })); await sleep(600);
  const stripFin = flat(await inRoot(p, r => r.querySelector('.oscall')?.textContent));
  check('after the final the strip says the script came', /It came\./.test(stripFin), stripFin + stripEnd);

  await inRoot(p, r => r.querySelector('button[data-act="record"]')?.click()); await sleep(800);
  const recTxt = flat(await inRoot(p, r => r.textContent));
  check('📈 says where the sport stands, in a sentence, with no figure missing', /off-script/i.test(recTxt) && !/NaN|undefined/.test((recTxt.match(/off-script.{0,500}/i) || [''])[0]), (recTxt.match(/.{0,80}off-script.{0,400}/i) || [recTxt.slice(0, 300)])[0]);

  // ── 4. the rules ─────────────────────────────────────────────────────────────────────────────────────────────────────────────────
  const claude = net.filter(x => x.u.startsWith('https://api.anthropic.com/')), kinds = claude.map(x => x.kind);
  check('Claude: the reading, its picks and one review — three calls (the check costs none)', kinds.length === 3 && ['reading', 'picks', 'review'].every(k => kinds.filter(x => x === k).length === 1), kinds);
  check('…and nothing of the check in what Claude was sent (the review sees the picks as they were given)', !claude.some(x => x.has), claude.map(x => [x.kind, x.has]));
  check('only GETs went to Real, and the page asked no other host', [...methods].every(m => m === 'GET'), [...methods]);
  const hosts = [...new Set(net.map(x => new URL(x.u).host))];
  check('Tampermonkey\'s requests: Anthropic and the outside scoreboards only', hosts.every(h => ['api.anthropic.com', 'api-web.nhle.com', 'site.api.espn.com', 'cdn.nba.com'].includes(h)), hosts);
  const diag = await store(p, 'diag'), kindsLog = Object.values(diag?.items || {}).map(x => x.kind);
  check('nothing about the check in the problem log', !kindsLog.some(k => /off-script|game script/i.test(k)), kindsLog);
  console.log('errors ' + JSON.stringify(errs));
  console.log(`${checks} checks, ${wrong} wrong`);
  await b.close();
  if (wrong || errs.length) process.exitCode = 1;
})();
