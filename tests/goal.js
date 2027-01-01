// The ATA @ LEC report, end to end in a headless browser (mocked Real, stand-in Claude):
//  1. track-record calibration no longer gives every main pick +12, and never lifts one past its own projection;
//  2. hit rates say how often the pick itself won, counted from Real's game logs;
//  3. (since 1.22) no "slipped" banner and no live % — the cards keep the reading's grades, the lines say how each pick is going;
//  4. after a goal the score and the live lines are right within one live check — also while a fresh read is being made;
//  5. top picks that all lean on the same outcome are flagged;
//  6. (1.23) each live line shows what the pick has, the time left of its stretch and a projection — the clock running down between
//     Real's reads and the projection sliding with it — and still no %.
// Run: npm i puppeteer, then node tests/goal.js   (ends with "N checks, 0 wrong" and "errors []")
// (1.69.0 h1, the watch of DSU @ WIS: the cards said "19:25.0 left" where the tiles said "19:25 left" — the old tenths on every card clock were the defect; every clock is now Real's form: whole seconds, tenths in the last minute)
const puppeteer = require('puppeteer');
const fs = require('fs');
const raw = fs.readFileSync(require('path').join(__dirname, '..', 'real-predictor.user.js'), 'utf8').replace('saver: true }', 'saver: false, onStats: false }').replace('const GAME_VIEW = false;', 'const GAME_VIEW = true;').replace("attachShadow({ mode: 'closed' })", "attachShadow({ mode: 'open' })");
// second copy: the live check left at once a minute, so only coming back to the tab can bring the score up to date
const slowScript = raw.replace('Date.now() - lastLiveCheck > 12000', 'Date.now() - lastLiveCheck > 1000');
const script = fs.readFileSync(require('path').join(__dirname, '..', 'real-predictor.user.js'), 'utf8').replace('saver: true }', 'saver: false, onStats: false }').replace('const GAME_VIEW = false;', 'const GAME_VIEW = true;').replace('}, 36000);', '}, 2500);').replace('Date.now() - lastLiveCheck < 69000', 'Date.now() - lastLiveCheck < 2000').replace('Date.now() - lastAutoRun < 180000', 'Date.now() - lastAutoRun < 2000').replace("attachShadow({ mode: 'closed' })", "attachShadow({ mode: 'open' })");
const T = { 13: { id: 13, key: 'ATA', name: 'Atalanta' }, 11: { id: 11, key: 'LEC', name: 'Lecce' } };
const tp = (market, pick, confidence, team, counts, projection, more = {}) => ({ market, pick, confidence, team, counts, projection, alt_pick: '', alt_confidence: 0, reason: 'r', against: 'an early goal', still_open: true, rechecked: false, ...more });
// what Claude answered before kick-off: a tight, low-scoring game (2.5 goals), with every main pick leaning on that
const reading = { summary: 'Tight, low-scoring match expected.', winner: { team: 'ATA', win_probability: 48, projected_score: 'ATA 1 - LEC 1' }, projected_points: { away: 1.5, home: 1.0 },
  team_picks: [tp('Total Goals', 'Under 3.5', 80, 'game', 'score', 2.5), tp('LEC Team Total', 'Under 1.5', 78, 'LEC', 'score', 1.0), tp('ATA Team Total', 'Under 2.5', 76, 'ATA', 'score', 1.5), tp('Both Teams To Score', 'No', 74, 'game', 'score', 2.5),
    tp('Moneyline (3-way)', 'Draw', 62, 'game', 'score', 0), tp('Total Corners', 'Over 8.5', 66, 'game', 'corners', 10.2)],
  player_props: [{ player: 'Charles De Ketelaere', market: 'Shots on Target', line: '2.5', pick: 'under', projection: 1.1, confidence: 95, hit_rate: '1/10', alt_line: '', alt_confidence: 0, alt_hit_rate: '', range_low: 0, range_high: 3, reason: 'r', against: 'a', still_open: true, rechecked: false },
    { player: 'Nikola Krstovic', market: 'Shots', line: '1.5', pick: 'over', projection: 2.4, confidence: 66, hit_rate: '7/10', alt_line: '', alt_confidence: 0, alt_hit_rate: '', range_low: 0, range_high: 5, reason: 'r', against: 'a', still_open: true, rechecked: false }],
  player_projections: [{ player: 'Charles De Ketelaere', team: 'ATA', stats: [{ stat: 'MIN', value: 80 }, { stat: 'SOT', value: 1.1 }] }, { player: 'Nikola Krstovic', team: 'LEC', stats: [{ stat: 'MIN', value: 85 }, { stat: 'CHANCE', value: 2.4 }] }], key_factors: ['k'], risks: ['r'], poll_picks: [] };
const game = { id: 61698, sport: 'soccer', season: 2026, status: 'scheduled', awayTeamId: 13, homeTeamId: 11, dateTime: new Date(Date.now() + 45e3).toISOString(), period: null, timeRemainingMinutes: null, timeRemainingSeconds: 0, awayTeamScore: 0, homeTeamScore: 0, isClosed: false, gameEndDateTime: null, periodName: "" }; // kick-off in under a minute
const box = { dk: { sot: 0 }, kr: { chance: 0 }, cor: [1, 0] };
const logs = (label, vals) => ({ playerBoxScores: vals.map((v, i) => ({ played: true, day: `Nov ${20 - i}`, teamId: 13, homeTeamId: 13, awayTeamId: 99, statValues: [{ label: 'min', value: 80 }, { label, value: v }] })) });
// the record an older version left: everything from 70 up in one band that hit 98% — the old code added +12 to every confident pick
const store = { settings: { apiKey: 'sk-ant-test', model: 'claude-sonnet-5-5', auto: true, dailyBudget: 30, open: true, pinned: true, minConf: 60, totalsHigh: false, liveBoard: false, learn: true },
  'learn:soccer': { games: 20, rec: { total: { w: 78, l: 2, p: 0 } }, calib: { '70+': { n: 80, hit: 78, sum: 80 * 77 } }, calibScript: {}, statErr: {}, playbook: [], risk: { misses: 0, yes: 0, partly: 0, no: 0 } } };
for (let i = 0; i < 20; i++) store[`pred:soccer:${1000 + i}`] = { at: 1e12 + i * 864e5, sport: 'soccer', kind: 'pre', bar: 60, start: new Date(1e12 + i * 864e5).toISOString(), ended: true,
  pred: { winner: { team: 'X', win_probability: 55 }, team_picks: [74, 76, 78, 80].map(c => ({ market: 'Total Goals', pick: 'Under 4.5', confidence: c })), player_props: [] },
  graded: { at: 1e12 + i * 864e5 + 1, wins: 4, losses: 0, picks: ['T1', 'T2', 'T3', 'T4'].map((ref, k) => ({ ref, type: 'team', result: k === 0 && i % 10 === 0 ? 'loss' : 'win' })) } };
const page = `<!doctype html><html><head><title>Atalanta vs Lecce | Real Sports App</title></head><body style="background:#000;color:#ddd"><h1>Game</h1><script>
const appFetch=window.fetch; setTimeout(()=>appFetch('https://web.realapp.com/games/61698/sport/soccer/feed',{headers:{'real-request-token':'t'+Date.now()}}),300); setInterval(()=>appFetch('https://web.realapp.com/livefeed/all/feed',{headers:{'real-request-token':'t'+Date.now()}}),2000);</script></body></html>`;
let checks = 0, wrong = 0;
const check = (what, ok, got) => { checks++; if (!ok) wrong++; console.log(`${ok ? 'ok   ' : 'WRONG'} ${what}${got !== undefined ? ` → ${typeof got === 'string' ? got : JSON.stringify(got)}` : ''}`); };
const sleep = ms => new Promise(r => setTimeout(r, ms));
(async () => {
  const b = await puppeteer.launch({ args: ['--no-sandbox'] });
  const errs = [], methods = new Set(), lights = [];
  const open = async code => { const p = await b.newPage(); await p.setViewport({ width: 1400, height: 1300 });
  p.on('pageerror', e => errs.push(String(e)));
  await p.setRequestInterception(true);
  p.on('request', r => { const u = r.url();
    if (u.startsWith('https://www.realapp.com/')) return r.respond({ contentType: 'text/html', body: page });
    if (u.startsWith('https://web.realapp.com/')) { const cors = { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*' };
      if (r.method() === 'OPTIONS') return r.respond({ status: 204, headers: cors, body: '' }); methods.add(r.method());
      const path = u.split('?')[0]; let body = {};
      if (/\/light/.test(path)) { body = { game }; lights.push({ at: Date.now(), score: `${game.awayTeamScore}-${game.homeTeamScore}` }); }
      else if (/\/games\/61698\/sport\/soccer\/stats$/.test(path)) body = { gameBoxScore: { periods: [], teamBoxScores: [{ teamId: 13, statValues: [{ label: 'cor', value: box.cor[0] }, { label: 'sot', value: box.dk.sot }] }, { teamId: 11, statValues: [{ label: 'cor', value: box.cor[1] }, { label: 'sot', value: 0 }] }] }, playerBoxScores: [
        { teamId: 13, player: { firstName: 'Charles', lastName: 'De Ketelaere' }, statValues: [{ label: 'min', value: game.timeRemainingMinutes || 0 }, { label: 'goal', value: game.awayTeamScore ? 1 : 0 }, { label: 'sot', value: box.dk.sot }, { label: 'chance', value: box.dk.sot }] },
        { teamId: 11, player: { firstName: 'Nikola', lastName: 'Krstovic' }, statValues: [{ label: 'min', value: game.timeRemainingMinutes || 0 }, { label: 'goal', value: game.homeTeamScore ? 1 : 0 }, { label: 'sot', value: 0 }, { label: 'chance', value: box.kr.chance }] },
        { teamId: 13, player: { firstName: 'Ederson', lastName: 'Silva' }, statValues: [{ label: 'min', value: 5 }] }, { teamId: 11, player: { firstName: 'Lameck', lastName: 'Banda' }, statValues: [{ label: 'min', value: 5 }] }] };
      else if (/\/players$/.test(path)) body = { players: [{ id: 7, teamId: 13, firstName: 'Charles', lastName: 'De Ketelaere', position: 'F', team: T[13], seasonAverages: { minutes: 80 } }, { id: 8, teamId: 11, firstName: 'Nikola', lastName: 'Krstovic', position: 'F', team: T[11], seasonAverages: { minutes: 85 } }] };
      else if (/\/players\/7\/sport\/soccer\/seasonfeed/.test(path)) body = logs('sot', [1, 0, 3, 2, 1, 0, 2, 1, 0, 1]);      // over 2.5 once in ten
      else if (/\/players\/8\/sport\/soccer\/seasonfeed/.test(path)) body = logs('chance', [3, 2, 1, 4, 0, 2, 2, 5, 1, 3]);   // over 1.5 seven times
      else if (/recentgames/.test(path)) body = { games: [{ id: 900, sport: 'soccer', status: 'final', isClosed: true, dateTime: '2026-11-20T00:00:00Z', homeTeamId: 11, awayTeamId: 13, homeTeam: T[11], awayTeam: T[13], homeTeamScore: 1, awayTeamScore: 1 }] };
      return r.respond({ contentType: 'application/json', headers: cors, body: JSON.stringify(body) }); }
    return r.continue(); });
  await p.evaluateOnNewDocument(`window.__store=JSON.parse(sessionStorage.getItem('gm')||'null')||STORE_J;
    window.GM_getValue=k=>window.__store[k]; window.GM_setValue=(k,v)=>{window.__store[k]=v;sessionStorage.setItem('gm',JSON.stringify(window.__store))};
    window.unsafeWindow=window; window.GM_listValues=()=>Object.keys(window.__store); window.__calls=0; window.__delay=300;
    window.GM_xmlhttpRequest=o=>{if(['api-web.nhle.com','site.api.espn.com','cdn.nba.com'].some(h=>String(o.url).startsWith('https://'+h+'/'))){setTimeout(()=>o.onerror&&o.onerror({status:0}),5);return {abort(){}};} /* 1.29: the outside scoreboards (the live clock) answer nothing here */ window.__calls++; setTimeout(()=>o.onload({status:200,responseText:JSON.stringify({stop_reason:'end_turn',usage:{input_tokens:20000,output_tokens:5000},content:[{type:'text',text:JSON.stringify(READ_J)}]})}),window.__delay)};`.replace('STORE_J', JSON.stringify(store)).replace('READ_J', JSON.stringify(reading)));
  await p.evaluateOnNewDocument(require('./_n1790').nLeftSrc); await p.evaluateOnNewDocument(code); return p; }; // (1.79.0 (R): the readout's clock is whole minutes from 5:00 up — read back to the second by nLeft, tests/_n1790.js)
  const p = await open(script);
  const calls = () => p.evaluate(() => window.__calls);
  const waitCalls = async n => { const t0 = Date.now(); while ((await calls()) < n && Date.now() - t0 < 60000) await sleep(300); await sleep(2500); };
  const { nT } = require('./_n1790'); // (1.79.0 (R): the live line's "Needs N in 17m · 1.15× normal" read back in 1.70.12's words — tests/_n1790.js)
  const ui = async (pg = p) => { const s0 = await ui0(pg); if (s0) s0.trk = s0.trk.map((t, i) => nT(t, s0.clk[i])); return s0; };
  const ui0 = pg => pg.evaluate(() => { const sr = document.getElementById('real-predictor')?.shadowRoot; if (!sr) return null; const q = s => sr.querySelector(s), all = s => [...sr.querySelectorAll(s)].map(x => x.textContent.replace(/\s+/g, ' ').trim());
    return { refresh: !!q('[data-act="refresh"]'), live: q('.live')?.textContent.replace(/\s+/g, ' ').trim() || '', trk: all('.trk'), clk: [...sr.querySelectorAll('.trk')].map(x => window.__nLeft(x.querySelector('.lt')).lc), warn: all('.warn'), best: q('.best')?.textContent.replace(/\s+/g, ' ').trim() || '', rows: all('.body > .row, .body .catb > .row'), working: q('.working')?.textContent.replace(/\s+/g, ' ').trim() || '', body: q('.body')?.textContent.replace(/\s+/g, ' ').trim() || '', foot: q('.foot')?.textContent.replace(/\s+/g, ' ').trim() || '' }; });
  const tab = name => p.evaluate(n => document.getElementById('real-predictor').shadowRoot.querySelector(`[data-tab="${n}"]`).click(), name);
  /** (1.23) Each live line on the open tab with its pick, and its numbers: Real's last read under the line (s: seconds left of the
   *  pick's own stretch, h: what it has, m: what's expected still to come, k: count / margin, t: whether it ticks) and the clock and
   *  the projection as the panel shows them right now (left: the clock in seconds). */
  const nums = async (pg = p) => (await nums0(pg)).map(x => ({ ...x, txt: nT(x.txt, x.lc) }));
  const nums0 = pg => pg.evaluate(() => [...document.getElementById('real-predictor').shadowRoot.querySelectorAll('.body .row')].filter(r => r.querySelector('.trk')).map(r => {
    const lt = r.querySelector('.trk .lt'), d = lt ? lt.dataset : {}, { lc, left } = window.__nLeft(lt);
    return { market: r.querySelector('.pick .lbl .dim')?.textContent.trim() || '', pick: r.querySelector('.pick .lbl b')?.textContent.trim() || '', txt: (() => { const c = r.querySelector('.trk').cloneNode(true); c.querySelectorAll('.trdw').forEach(e => e.remove()); return c.textContent.replace(/\s+/g, ' ').trim(); })(), tw: r.querySelector('.trk .trdw')?.textContent.replace(/\s+/g, ' ').trim() || '', // (1.66.0 (b): the trend warning read on its own — the numbers line as before)
      
      lt: !!lt, s: +d.s, h: +d.h, m: +d.m, k: d.k, t: d.t, hd: d.hd === '1', go: +(d.go || 0), lc, left, lp: lt?.querySelector('.lp')?.dataset.x || lt?.querySelector('.lp')?.textContent || '' }; })); // (1.84.45, his decision 8: goals said in halves, the tenth in data-x)
  const NUM_LINE = /^Live: .+ · \d+:\d\d(?:\.\d)? left(?: · (?:easier than usual|harder than usual|about as usual))? · on track for \d+(?:\.\d)? · likely \d+(–\d+)?$/; // "Live: 2 so far, room for 1 more · 83:58.7 left · on track for 4.1 · likely 2–6" (1.29: then where it is likely to end; 1.83.3: the pace it needs in words, "easier than usual")
  /** The projection the panel shows agrees with its clock: what it has + what was expected to come, shrunk with the time left (to the
   *  projection's three decimals, and the clock's tenth of a second — the clock shows the tenths it has run down to). */
  const projFits = x => x.s > 0 && Math.abs(+x.lp - ((x.hd ? x.h + x.m : x.h + (x.m * x.left) / x.s) + (x.go || 0))) <= 0.0506 + (x.hd ? 0 : (x.m * (/\./.test(x.lc) ? 0.1 : 1)) / x.s) + 1e-6; /* (1.69.0 h1: whole seconds over a minute — Real's form) */ // (1.38: a count from Real's box holds between box reads — data-hd: what it has + what was to come —; a number gliding to a new one carries what is left of the glide — data-go)
  /** Changes the game, then counts how many live checks it took for the panel to show the new score (and returns what it showed). */
  const afterGoal = async (change, want) => { const t0 = Date.now(); change(); let s;
    for (;;) { s = await ui(); if (s && s.live.includes(want)) break; if (Date.now() - t0 > 20000) return { polls: 99, s }; await sleep(100); }
    const shownAt = Date.now(); await sleep(1200); // let the box score that follows the score arrive
    return { polls: lights.filter(l => l.at >= t0 && l.at <= shownAt).length, ms: shownAt - t0, s: await ui() }; };

  // ---- before kick-off
  await p.goto('https://www.realapp.com/Z6oTbFvFWKl'); await waitCalls(2);
  const saved = await p.evaluate(() => window.__store['pred:soccer:61698']?.pred);
  const conf = Object.fromEntries((saved?.team_picks || []).map(t => [t.pick, `${t.raw_confidence ?? t.confidence}→${t.confidence}`]));
  const lifts = (saved?.team_picks || []).slice(0, 4).map(t => t.confidence - (t.raw_confidence ?? t.confidence));
  check('1. the four main picks no longer all get +12', lifts.length === 4 && !lifts.every(x => x === 12) && Math.max(...lifts) < 12, conf);
  check('1. Under 3.5 (2.5 goals projected → about 75%) is not pushed above Claude\'s 80%', saved?.team_picks[0].confidence === 80 && saved.team_picks[0].cal_held >= 74 && saved.team_picks[0].cal_held <= 76, saved?.team_picks[0] && { confidence: saved.team_picks[0].confidence, supports: saved.team_picks[0].cal_held });
  check('1. ATA Under 2.5 (projection supports ~81%) may rise, to 81 at most', saved?.team_picks[2].confidence > 76 && saved.team_picks[2].confidence <= 81, conf['Under 2.5']);
  check('1. the old "70+" band was rebuilt into 5-point bands from the saved graded games', await p.evaluate(() => { const L = window.__store['learn:soccer']; return L.calibV === 2 && !L.calib['70+'] && !!L.calib['75-79'] && !!L.calibBy.total; }));
  let s = await ui();
  check('5. top picks: the shared lean on a low-scoring game is one row (1.39: the game\'s Under, the team totals that fit it and BTTS No are one call — the strongest shown, "Same call · N more picks need a low-scoring game too" on it, no flag over five rows)', /Same call · [23] more picks need a low-scoring game too/.test(s.best) && !/Same bet, \d times/.test(s.best), s.best.slice(0, 400));
  await tab('props'); s = await ui();
  check('2. De Ketelaere SOT Under 2.5 says "won 9 of last 10" (Claude wrote 1/10)', /De Ketelaere.*Under 2\.5.*won 9 of last 10/.test(s.body) && !/hit 1\/10/.test(s.body), (s.body.match(/Charles De Ketelaere.{0,90}/) || [''])[0]);
  check('2. Krstovic Shots Over 1.5 says "won 7 of last 10"', /Krstovic.*Over 1\.5.*won 7 of last 10/.test(s.body));
  await tab('team');

  // ---- kick-off, then ATA score at 5' and again at 6'
  Object.assign(game, { status: 'inprogress', period: 1, timeRemainingMinutes: 2, periodName: 'H1' }); await sleep(6000);
  s = await ui(); check('live at 0-0: score line and live lines are up', /LIVE · ATA 0-0 LEC/.test(s.live) && s.trk.length >= 4, `${s.live} · ${s.trk.length} live lines`);
  const before = s.trk.join(' | ');
  let n = await nums(), u35 = n.find(x => x.market === 'Total Goals' && x.pick === 'Under 3.5'), cor = n.find(x => /Corners/.test(x.market));
  check('6. (1.23) live at 0-0: the Under 3.5 line shows what it has, the time left of the game and a projection — no %', !!u35 && NUM_LINE.test(u35.txt) && /^Live: 0 so far, room for 3 more · /.test(u35.txt) && !/%/.test(u35.txt)
    && u35.k === 'count' && u35.h === 0 && u35.s === 88 * 60 && u35.m > 1 && u35.m < 3 && u35.left <= u35.s && projFits(u35), u35 && { txt: u35.txt, secs: u35.s, have: u35.h, more: u35.m });
  check('6. …and the corners (a team number from Real\'s box) the same way: 1 so far, the clock, a projection above 1', !!cor && NUM_LINE.test(cor.txt) && /^Live: 1 corner so far, needs 8 more · /.test(cor.txt) && !/%/.test(cor.txt) && cor.h === 1 && +cor.lp > 1 && projFits(cor), cor && cor.txt);
  const proj00 = u35 ? +u35.lp : NaN;
  let r = await afterGoal(() => Object.assign(game, { awayTeamScore: 1, timeRemainingMinutes: 5 }), 'ATA 1-0 LEC');
  check('4. 1-0 at 5\': the score line is right after one live check', r.polls === 1, `${r.polls} check(s), ${r.ms} ms`);
  r = await afterGoal(() => { Object.assign(game, { awayTeamScore: 2, timeRemainingMinutes: 6 }); box.dk.sot = 1; }, 'ATA 2-0 LEC');
  check('4. 2-0 at 6\': the score line is right after one live check', r.polls === 1, `${r.polls} check(s), ${r.ms} ms`);
  check('4. …and the live lines moved with it (Under 3.5 now needs "room for 1 more")', r.s.trk.join(' | ') !== before && r.s.trk.some(x => /2 so far, room for 1 more/.test(x)), r.s.trk[0]);
  check('3. (1.22) two goals against the Unders: no "slipped" banner and no live % — each line says in words how its pick is going', !r.s.warn.some(w => /slipped/.test(w)) && r.s.trk.length >= 2 && r.s.trk.every(x => !/%/.test(x)), `${r.s.warn.filter(w => /slipped/.test(w)).length} slipped banners · ${r.s.trk[0]}`);
  n = await nums(); u35 = n.find(x => x.market === 'Total Goals' && x.pick === 'Under 3.5');
  // (what used to be "with ~84 min left (expected ~2.1 more)": the time left is now the clock, what's expected to come is projected − has)
  check('6. (1.23) 2-0 at 6\': Under 3.5 shows it has 2, 84 minutes left and a projection — what it still expects is the projection minus the 2', !!u35 && NUM_LINE.test(u35.txt) && /^Live: 2 so far, room for 1 more · /.test(u35.txt)
    && u35.h === 2 && u35.s === 84 * 60 && u35.m > 0.8 && u35.m < 2.6 && +u35.lp - u35.h > 0.8 && +u35.lp - u35.h <= u35.m + 0.0505 && projFits(u35), u35 && { txt: u35.txt, more: u35.m, projMinusHas: +(+u35.lp - u35.h).toFixed(3) });
  check('6. …and the projection rose with the two goals (by less than 2: four minutes gone, and a side two up slows down)', !!u35 && +u35.lp - proj00 > 1 && +u35.lp - proj00 < 2, u35 && `${proj00} at 0-0 → ${u35.lp} at 2-0`);
  { // between Real's reads the clock runs down at the game's pace (soccer: a second a second) and the projection slides with it
    // (Under 3.5 expects ~2.1 more goals in 84 minutes — its third decimal moves about every 2½ seconds; the corners, ~10 more, move
    //  several times a second: both must sit exactly where the clock says, every look)
    const seen = [];
    for (let i = 0; i < 14; i++) { seen.push(...(await nums()).filter(y => (y.market === 'Total Goals' && y.pick === 'Under 3.5') || /Corners/.test(y.market)).map(y => ({ ...y, corners: /Corners/.test(y.market) }))); await sleep(150); }
    const below = seen.filter(x => x.left < x.s - 0.05), bad = seen.filter(x => x.t !== '1' || !(x.left <= x.s && x.left >= x.s - 8) || !projFits(x)), cProj = new Set(seen.filter(x => x.corners).map(x => x.lp)), cHeld = seen.filter(x => x.corners).every(x => x.hd) && seen.filter(x => !x.corners).every(x => !x.hd);
    // (1.38: the corners — a team number from Real's box — hold between box reads; the score's Under 3.5 still runs with the clock)
    check('6. the clock runs down between Real\'s reads (never above the read, never far below it) and each projection sits where the clock says — the corners (Real\'s box) held between box reads (1.38)', seen.length === 28 && below.length >= 6 && !bad.length && cHeld,
      `${seen.length} looks · ${below.length} below Real's read · corners took ${cProj.size} projections: ${seen.filter(x => x.corners).slice(-3).map(x => `${x.lc} → ${x.lp}`).join(', ')} · Under 3.5: ${seen.filter(x => !x.corners).slice(-2).map(x => `${x.lc} → ${x.lp}`).join(', ')}${bad.length ? ` · off: ${JSON.stringify(bad[0])}` : ''}`);
  }
  await tab('props'); s = await ui();
  check('4. props follow the live box score too (De Ketelaere "has 1")', s.trk.some(x => /has 1(?:, room for 1 more| · Room for 1 SOT in ~\d+m · )/.test(x)) /* (1.79.0 (R): a player's Under says its room, "Room for 1 in 84:00" — "must stay under 2.5" before; (M1): the time is his own minutes left, "in ~75m", no clock) */, s.trk[0]);
  { const dk = (await nums()).find(x => /De Ketelaere/.test(x.txt) || /Shots on Target/.test(x.market));
    check('6. (1.23) the prop line shows what he has, the time left and a projection of at least what he has — no %', !!dk && (/ in ~\d+m · /.test(dk.txt) ? /^Live: has 1 · Room for 1 SOT in ~\d+m(?: · [1-5](?:\.\d\d)?×\+? normal)?(?: · (?:easier than usual|harder than usual|about as usual))? · on track for \d+\.\d · likely \d+(–\d+)?$/.test(dk.txt) && +dk.txt.match(/ in ~(\d+)m/)[1] > 60 && +dk.txt.match(/ in ~(\d+)m/)[1] <= 84 : NUM_LINE.test(dk.txt) && /^Live: has 1, room for 1 more · /.test(dk.txt)) /* (1.79.0 (M1): a starter's time left is his own minutes — his projected share of the 84 left — and no clock; its review, C-17: this Under is likelier than not, so a ratio under 1× is left out — one shown is 1× or more) */ && !/%/.test(dk.txt) && dk.h === 1 && dk.s === 84 * 60 && +dk.lp >= 1 && projFits(dk), dk && dk.txt); }
  await tab('team');

  // ---- a goal while a fresh read is being made: the reading stays up and keeps following the game
  await p.evaluate(() => { window.__delay = 7000; document.getElementById('real-predictor').shadowRoot.querySelector('[data-act="refresh"]').click(); });
  await sleep(1500); s = await ui();
  check('4. during a fresh read the reading stays on screen', !!s.working && /LIVE · ATA 2-0 LEC/.test(s.live) && s.trk.length >= 4 && !s.refresh, `${s.working.slice(0, 60)} · ${s.live} · ${s.trk.length} live lines · Refresh button: ${s.refresh}`);
  r = await afterGoal(() => Object.assign(game, { homeTeamScore: 1, timeRemainingMinutes: 9 }), 'ATA 2-1 LEC');
  check('4. 2-1 at 9\', mid-read: the score line is right after one live check', r.polls === 1 && !!r.s.working, `${r.polls} check(s), ${r.ms} ms, still reading: ${!!r.s.working}`);
  { n = await nums(); const x = n.find(y => y.market === 'Total Goals' && y.pick === 'Under 3.5');
    check('6. …and mid-read the live lines keep their numbers: Under 3.5 has 3, 81 minutes left, its projection above 3 — no %', !!x && NUM_LINE.test(x.txt) && /^Live: 3 so far, room for 0 more · /.test(x.txt) && x.h === 3 && x.s === 81 * 60 && +x.lp > 3 && projFits(x) && n.every(y => !/%/.test(y.txt) && !/%/.test(y.tw)), x && `${x.txt}${x.tw ? ` | ${x.tw}` : ''}`); }
  { const t0 = Date.now(); while (!(await p.evaluate(() => !!window.__store['pred:soccer:61698:live'])) && Date.now() - t0 < 40000) await sleep(300); await sleep(2500); }
  s = await ui();
  const live = await p.evaluate(() => window.__store['pred:soccer:61698:live']);
  check('4. the new reading is in, and the panel shows the score as it is now', !s.working && /LIVE · ATA 2-1 LEC/.test(s.live) && !!live && /Made at 2-/.test(s.foot), `${s.live} · ${s.foot.slice(0, 40)}`);
  check('…the live reading was made from the game as read (2-0 or 2-1), kept in its own slot', !!live && live.kind === 'live' && /^2-[01]$/.test(`${live.live.away}-${live.live.home}`) && Number.isFinite(live.pred.removed), live && { madeAt: `${live.live.away}-${live.live.home}`, removed: live.pred.removed });

  // ---- back on the tab after it was hidden: no waiting for the next round (a second tab whose live check runs once a minute, as shipped)
  const p2 = await open(slowScript); await p2.goto('https://www.realapp.com/Z6oTbFvFWKl');
  { const t0 = Date.now(); while (!/ATA 2-1 LEC/.test((await ui(p2))?.live || '') && Date.now() - t0 < 40000) await sleep(300); await sleep(3000); }
  const other = await b.newPage(); await other.bringToFront(); await sleep(800);
  if (await p2.evaluate(() => document.hidden)) {
    Object.assign(game, { awayTeamScore: 3, timeRemainingMinutes: 15 }); const n0 = lights.length; await sleep(3500);
    const stale = (await ui(p2)).live, readHidden = lights.length - n0;
    await p2.bringToFront(); const t0 = Date.now(); let ok = false;
    while (Date.now() - t0 < 5000) { if ((await ui(p2)).live.includes('ATA 3-1 LEC')) { ok = true; break; } await sleep(50); }
    check('4. hidden tab: nothing is read; back on it, the score catches up at once', /2-1/.test(stale) && readHidden === 0 && ok, `while hidden "${stale}", ${readHidden} reads · caught up ${Date.now() - t0} ms after coming back`);
  } else console.log('      (this browser keeps background tabs "visible", so the hidden-tab check was skipped)');
  await other.close();
  console.log(`${checks} checks, ${wrong} wrong`);
  console.log('errors ' + JSON.stringify(errs) + ' · Real methods ' + JSON.stringify([...methods]));
  await b.close(); if (wrong || errs.length) process.exitCode = 1;
})();
