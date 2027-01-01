// 1.22, in a browser: the game moves while a reading is made. IND @ CLE, Dec 2 2026 — a 2nd-quarter reading was gathered at 22-33;
// IND's 6-0 run came while it was gathered, and more while Claude read; ten seconds after the reading appeared six picks sat in
// "slipped into the red". Now the score is read again once everything is gathered (the reading starts from 28-33), and the panel shows
// each pick at the reading's own number, coloured by its grade (the colour only — no letter is shown) — never a "% to hit now", never a
// slipped box — with the line under each pick saying in words how it's going. Only GETs go to Real.
// (1.69.0 h1, the watch of DSU @ WIS: the cards said "19:25.0 left" where the tiles said "19:25 left" — the old tenths on every card clock were the defect; every clock is now Real's form: whole seconds, tenths in the last minute)
const puppeteer = require('puppeteer');
const { n135 } = require('./_n135'); // (1.35's colours left out where the line is read by its exact shape — see tests/_n135.js)
const { nR } = require('./_n1790'); // (1.79.0 (R): "Needs N in 17m · 1.15× normal" read back in 1.70.12's words)
const fs = require('fs');
const script = fs.readFileSync(require('path').join(__dirname, '..', 'real-predictor.user.js'), 'utf8').replace('saver: true }', 'saver: false, onStats: false }').replace('const GAME_VIEW = false;', 'const GAME_VIEW = true;')
  .replace('}, 36000);', '}, 4000);').replace('Date.now() - lastLiveCheck < 69000', 'Date.now() - lastLiveCheck < 3000').replace('Date.now() - lastAutoRun < 180000', 'Date.now() - lastAutoRun < 3000').replace("attachShadow({ mode: 'closed' })", "attachShadow({ mode: 'open' })").replace('const CLOCK_READ_MS = 9000;', 'const CLOCK_READ_MS = 1500;');
// (1.24) Real's clock, when the test says it runs: it comes down with real time, as Real's does in play; otherwise it stays where it is (a stoppage)
const clock = { running: false, at: 0, left: 0 };
const read = { summary: 'CLE up 5 early in the 2nd quarter; Mobley and Allen own the glass.', winner: { team: 'Cleveland Cavaliers', win_probability: 76, projected_score: 'IND 104 - CLE 118' }, projected_points: { away: 104, home: 118 },
  team_picks: [{ market: '1st Half Spread (own line)', pick: 'CLE -7.5', confidence: 73, team: 'CLE', counts: 'score', reason: 'r', against: 'a', risk: 'QUARTER SCORING: IND has won the 2nd quarter in 7 of its last 10', risk_clear: 70 }, { market: 'Spread', pick: 'CLE -7.5', confidence: 66, team: 'CLE', counts: 'score', reason: 'r', against: 'a', risk: 'GAME SCRIPT: a big lead sits CLE\'s starters', risk_clear: 75 },
    { market: 'Moneyline', pick: 'CLE', confidence: 76, team: 'CLE', counts: 'score', reason: 'r', against: 'a', risk: 'LIVE NOW: IND\'s bench has outscored CLE\'s 14-4', risk_clear: 80 }],
  player_props: [{ player: 'Pascal Siakam', market: 'Made Threes', line: '2.5', pick: 'under', projection: 2.2, range_low: 1, range_high: 4, confidence: 66, hit_rate: '6/10', reason: 'r', against: 'a', risk: 'HOT HANDS: Siakam 2 of 3 from three', risk_clear: 64 }],
  player_projections: [], key_factors: ['k'], risks: ['r'], poll_picks: [], period_points: [], team_stats: [], market_reads: [] };
const T = { 1: { id: 1, key: 'IND', name: 'Pacers' }, 2: { id: 2, key: 'CLE', name: 'Cavaliers' } };
const game = { id: 77, sport: 'nba', season: 2026, status: 'inprogress', awayTeamId: 1, homeTeamId: 2, awayTeam: T[1], homeTeam: T[2], dateTime: new Date(Date.now() - 50 * 60000).toISOString(), period: 2, periodName: '2nd', timeRemainingMinutes: 10, timeRemainingSeconds: 32, awayTeamScore: 22, homeTeamScore: 33, isClosed: false, gameEndDateTime: null };
const sv = o => Object.entries(o).map(([label, value]) => ({ label, value }));
const boxOf = threes => ({ playerBoxScores: [{ teamId: 1, playerId: 11, player: { firstName: 'Pascal', lastName: 'Siakam' }, statValues: sv({ min: 15, pts: 8 + threes * 3, reb: 3, '3fg': `${threes}/${threes + 2}` }) },
  { teamId: 2, playerId: 21, player: { firstName: 'Jarrett', lastName: 'Allen' }, statValues: sv({ min: 14, pts: 8, reb: 6 }) }, { teamId: 1, playerId: 12, player: { firstName: 'A', lastName: 'B' }, statValues: sv({ min: 10, pts: 4 }) },
  { teamId: 2, playerId: 22, player: { firstName: 'C', lastName: 'D' }, statValues: sv({ min: 10, pts: 6 }) }], gameBoxScore: { periods: [{ label: '1st', awayTeamScore: 20, homeTeamScore: 31 }], teamBoxScores: [] } });
const page = `<!doctype html><html><head><title>Pacers vs Cavaliers | Real Sports App</title></head><body style="background:#000;color:#ddd"><h1>Game</h1><script>
const appFetch=window.fetch; setTimeout(()=>appFetch('https://web.realapp.com/games/77/sport/nba/feed',{headers:{'real-request-token':'t'+Date.now()}}),300); setInterval(()=>appFetch('https://web.realapp.com/livefeed/all/feed',{headers:{'real-request-token':'t'+Date.now()}}),2000);</script></body></html>`;
let checks = 0, wrong = 0;
const check = (what, ok, got) => { checks++; if (!ok) wrong++; console.log(`${ok ? 'ok   ' : 'WRONG'} ${what}${got !== undefined ? ` → ${typeof got === 'string' ? got : JSON.stringify(got)}` : ''}`); };
const sleep = ms => new Promise(r => setTimeout(r, ms));
(async () => {
  const b = await puppeteer.launch({ args: ['--no-sandbox'] });
  const p = await b.newPage(); await p.setViewport({ width: 1400, height: 1300 });
  const errs = [], methods = new Set(); let threes = 1, gathered = false, briefing = '';
  p.on('pageerror', e => errs.push(String(e)));
  await p.exposeFunction('__claudeAsked', body => { if (!briefing) briefing = body; Object.assign(game, { awayTeamScore: 30, timeRemainingMinutes: 8, timeRemainingSeconds: 51 }); }); // more scoring while Claude reads
  await p.setRequestInterception(true);
  p.on('request', async r => { const u = r.url();
    if (u.startsWith('https://www.realapp.com/')) return r.respond({ contentType: 'text/html', body: page });
    if (u.startsWith('https://web.realapp.com/')) { const cors = { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*' };
      if (r.method() === 'OPTIONS') return r.respond({ status: 204, headers: cors, body: '' }); methods.add(r.method());
      const path = u.split('?')[0]; let body = {};
      if (/\/games\/77\/sport\/nba\/light$/.test(path)) { if (clock.running) { const l = Math.max(0, clock.left - (Date.now() - clock.at) / 1000); Object.assign(game, { timeRemainingMinutes: Math.floor(l / 60), timeRemainingSeconds: Math.floor(l % 60) }); } body = { game }; }
      else if (/\/games\/77\/sport\/nba\/stats$/.test(path)) body = boxOf(threes);
      else if (/\/games\/77\/sport\/nba\/players$/.test(path)) { // gathering everything takes a while — and the game goes on: IND's 6-0 run, Siakam's second three
        body = { players: [{ id: 11, teamId: 1, firstName: 'Pascal', lastName: 'Siakam', position: 'F', team: T[1] }, { id: 21, teamId: 2, firstName: 'Jarrett', lastName: 'Allen', position: 'C', team: T[2] }] };
        if (!gathered) { gathered = true; Object.assign(game, { awayTeamScore: 28, timeRemainingMinutes: 9, timeRemainingSeconds: 42 }); threes = 2; await sleep(16000); } }
      return r.respond({ contentType: 'application/json', headers: cors, body: JSON.stringify(body) }); }
    return r.continue(); });
  await p.evaluateOnNewDocument(`window.__store={"settings":{"apiKey":"sk-ant-test","model":"claude-sonnet-5-5","auto":true,"dailyBudget":30,"open":true,"pinned":true,"minConf":60,"liveBoard":false}};
    window.GM_getValue=k=>window.__store[k]===undefined?undefined:JSON.parse(JSON.stringify(window.__store[k])); window.GM_setValue=(k,v)=>{window.__store[k]=JSON.parse(JSON.stringify(v))}; window.GM_deleteValue=k=>{delete window.__store[k]};
    window.unsafeWindow=window; window.GM_listValues=()=>Object.keys(window.__store); window.GM_setClipboard=()=>{}; window.GM_info={script:{version:'1.22.0'}}; window.__calls=0;
    window.GM_xmlhttpRequest=o=>{if(['api-web.nhle.com','site.api.espn.com','cdn.nba.com'].some(h=>String(o.url).startsWith('https://'+h+'/'))){setTimeout(()=>o.onerror&&o.onerror({status:0}),5);return {abort(){}};} /* 1.29: the outside scoreboards (the live clock) answer nothing here */ window.__calls++; window.__claudeAsked(window.__calls===1?String(o.data||''):''); setTimeout(()=>o.onload({status:200,responseText:JSON.stringify({stop_reason:'end_turn',usage:{input_tokens:20000,output_tokens:5000},content:[{type:'text',text:JSON.stringify(READ)}]})}),1500)};`.replace('READ', JSON.stringify(read)));
  await p.evaluateOnNewDocument(require('./_n1790').nLeftSrc); await p.evaluateOnNewDocument(script); // (1.79.0 (R): the readout's clock is whole minutes from 5:00 up — read back to the second by nLeft, tests/_n1790.js)
  const look = () => p.evaluate(() => { const r = document.getElementById('real-predictor')?.shadowRoot; return r ? r.textContent.replace(/\s+/g, ' ') : ''; });
  const html = () => p.evaluate(() => document.getElementById('real-predictor')?.shadowRoot?.innerHTML || '');
  await p.goto('https://www.realapp.com/IndCleGame1');
  { const t0 = Date.now(); while (Date.now() - t0 < 120000) { const n = await p.evaluate(() => window.__calls); const saved = await p.evaluate(() => !!window.__store['pred:nba:77:live'] || !!window.__store['pred:nba:77']); if (n >= 2 && saved) break; await sleep(500); } }
  await sleep(800); // the first look, well inside ten seconds
  const txt = await look(), h = await html(), saved = await p.evaluate(() => window.__store['pred:nba:77:live'] || window.__store['pred:nba:77']);
  check('the reading starts from where the game was once everything was gathered: 28-33 (gathering began at 22-33)', !!saved && saved.live?.away === 28 && saved.live?.home === 33 && /LIVE NOW — [^\\]*28 - 33/.test(briefing), saved && saved.live);
  check('…its readings listed with it (for the review to name the one that would have warned of a miss)', Array.isArray(saved?.sections) && saved.sections.includes('LIVE NOW'), saved?.sections?.slice(0, 6));
  check('the panel opens with no "% to hit now" and no slipped box — while the game is already 30-33', !/slipped into the red|now ~|~\d+% now/.test(txt) && !/class="meter"/.test(h), (txt.match(/.{20}(slipped|now ~|% now).{20}/) || ['(none)'])[0]);
  // (1.82.0, the look: a card's line is the same line laid out — its lead bold, "Live:" and "for" kept in the page and not shown, its % beside a ring drawn from that very number: read back here, so the pins
  //  below still check today's words, numbers and classes; a ring at another number is left as it is, and they fail)
  const hb = h.replace(/<i class="lkx">([^<]*)<\/i>/g, '$1').replace(/<b class="lkh">([^<]*)<\/b>/g, '$1').replace(/ lkc" style="--p: ?([\d.]+);?">([\d.]+)<small[^>]*>%<\/small>/g, (m, p, n) => (p === n ? `">${n}%` : m));
  const confs = hb.match(/<span class="conf[^"]*">[^<]*<\/span>/g) || [];
  check('…each pick at the reading\'s own number, in its grade\'s colour (the moneyline 76% in the C colour, the spread 66% in the D colour) — every % on a pick carries its colour, no letter shown',
    /<span class="conf g-c lkno">76%<\/span>/.test(hb) && /<span class="conf g-d lkno">66%<\/span>/.test(hb) && confs.length >= 3 && confs.every(x => /^<span class="conf g-[a-f] lkno">\d+%<\/span>$/.test(x)) /* (1.83.3: in play a chance as read has no ring — lkno, "as read" under it —, the ring is the chance now's alone) */
    && /<div class="k">Winner<\/div><div class="v">Cleveland Cavaliers <span class="g-c">76%<\/span><\/div><div class="bar g-c">/.test(h) && !/class="gr"/.test(h) && !/\b[A-F][+-]? \d+%/.test(txt), confs.slice(0, 6));
  check('…the line under each pick says how it\'s going, in words', /Live: [^%]{4,80}/.test(txt) && /its picks and grades are as read then/.test(txt), (txt.match(/Live: [^·]{0,70}/) || [''])[0]);
  check('…Top picks: no "Live: …" title on the row — the card\'s live line (numbers, running clock) is a line in its risk fold (1.39: CLE\'s moneyline and the game\'s CLE −7.5 are one call — one row, "1 more" on it — so two such lines, the moneyline\'s and Siakam\'s; the 1st half\'s CLE −7.5 is its own stretch and row, its line with no likely range at this moment)', !/<div class="row[^"]*"[^>]*title="Live:/.test(h) && ((nR(n135(h)) /* (1.79.0 (R): the readout read back in 1.70.12's words — tests/_n1790.js) */.split(/<div class="best(?: lktp)?">/)[1] || '').split('<div class="row e-')[0].match(/<div class="rk2">Live: (?:(?!<\/div>)[^%])*?<span class="lt" [^%]*?<\/span> left · on track for <b class="lp">[^<%]+<\/b><\/span><span class="lb"> · likely <span class="lbv">[^<%]+<\/span><\/span><span class="lg" [^%]*?<\/span><\/span><\/div>/g) || []).length === 3 /* (since 1.84.16 the 1st half's line says its likely range too: the range is words now, never a rule) */ && /Same call · 1 more pick needs CLE to come through too/.test(h), (h.match(/<div class="rk2">Live: [^<]*/g) || []).slice(0, 3)); // (1.23: the card's own line, numbers and running clock; 1.29: then where it is likely to end, and its gauge)
  { // 1.29 — the calm band: each live line says where its number is likely to end, a small neutral gauge under it — a range, never a chance
    // (once the ticker has moved a band or a dot, the browser writes its style back as "--x: 0.812;" — either way is the same position)
    // (1.82.0, the look: "on track …" stands over the gauge, at its dot, and "likely …" under it — the same words, the same nodes, the gauge between them, the joining words in the page but not on show — .lkx; a count's gauge fills from 0 to what he has: .lgh)
    const lines = (hb.match(/<div class="trk"><span class="tl">Live:[\s\S]*?<\/div>(?:<\/div>|(?=<div))/g) || []).filter(l => /class="lt"/.test(l));
    // (1.84.45, his decision 8: the number is whole points, its tenth in its title and data-x)
    check('1.29: every ticking live line ends "· likely …" (where its number is likely to end) with its gauge under it — no % in either', lines.length >= 3 && lines.every(l => /<span class="lkt" style="--x: ?[\d.]+;?">on track (?:<i class="lkx">)?for\s+(?:<\/i>\s*)?<b class="lp(?: g-[a-f])?"[^>]*>[^<%]+<\/b><\/span><\/span><\/span><span class="lg"[\s\S]*<div class="lku"><span class="lb">(?:<i class="lkx">)? · (?:<\/i>)?likely <span class="lbv">[^<%]+<\/span><\/span>/.test(l) && /<span class="lg" [^>]*data-t="1"[^>]*><span class="lgr"><span class="lgb" style="--x: ?[\d.]+; ?--w: ?[\d.]+;?"><\/span>(<span class="lgt" style="--x:[\d.]+" data-n="[^"%]+"><\/span>)?(?:<span class="lgh(?: up)?"[^>%]*><\/span>)?<span class="lgd" style="--x: ?[\d.]+;?"><\/span><\/span><\/span>/.test(l) && !/%/.test(l)), lines.map(l => l.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim()).slice(0, 4));
    const box = await p.evaluate(() => { const r = document.getElementById('real-predictor').shadowRoot, g = r.querySelector('.trk .lg[data-t="1"]'); if (!g) return null; const bar = g.querySelector('.lgr').getBoundingClientRect(), at = s => { const e = g.querySelector(s); if (!e) return null; const x = e.getBoundingClientRect(); return { l: x.left - bar.left, r: x.right - bar.left }; };
      const t = g.querySelector('.lgt'), lab = t && (() => { const cs = getComputedStyle(t, '::after'), m = /matrix\(([^)]+)\)/.exec(cs.transform), l = t.getBoundingClientRect().left - bar.left + (m ? +m[1].split(',')[4] : 0); return { l, r: l + parseFloat(cs.width), txt: t.dataset.n }; })(); // (the tick's words, under it by the stylesheet — kept inside the bar wherever the tick is)
      return { w: bar.width, h: g.getBoundingClientRect().height, band: at('.lgb'), tick: at('.lgt'), lab, dot: at('.lgd'), fill: getComputedStyle(g.querySelector('.lgb')).backgroundColor, dotFill: getComputedStyle(g.querySelector('.lgd')).backgroundColor }; });
    const inBar = x => !!x && x.l >= -4 && x.r <= box.w + 4;
    check('…the gauge is drawn: a bar with the band shaded on it, the line\'s tick (its words too) and the projection\'s dot inside it, the band a neutral grey, the dot the one blue (1.82.0: where he is on track is blue on the gauge and beside it)', !!box && box.w > 100 && box.h >= 14 && inBar(box.band) && box.band.r - box.band.l >= 3 && (!box.tick || (inBar(box.tick) && !!box.lab && box.lab.l >= -1 && box.lab.r <= box.w + 1)) && inBar(box.dot) && (c => c.length >= 3 && Math.max(...c.slice(0, 3)) - Math.min(...c.slice(0, 3)) <= 24)((box.fill.match(/[\d.]+/g) || []).map(Number)) && box.dotFill === 'rgb(91, 157, 255)', box);
    for (let k = 0; k < 3; k++) { // (a card with its live line, the band and the gauge — for a look by eye; no check reads it. 1.70.0: the panel
      //  can redraw between the look-up and the picture — "Node is detached from document" on GitHub's run — so it is looked up again)
      const card = await p.evaluateHandle(() => document.getElementById('real-predictor').shadowRoot.querySelector('.trk .lg[data-t="1"]')?.closest('.card, .row') || null);
      const el = card && card.asElement(); if (!el) break;
      try { await el.screenshot({ path: __dirname + '/during-band.png' }); break; } catch (e) { if (!/detached|not visible/i.test(String(e && e.message))) throw e; await sleep(200); } // (1.71.0: "Node is either not visible…" — the same redraw caught a moment later)
    }
  }
  check('…a pick\'s main risk from the reading (in its fold) and the chance it doesn\'t happen (70%, in the C colour, no letter)', /Main risk ?: the quarter scoring ?QUARTER SCORING: IND has won the 2nd quarter/.test(txt) /* (1.70.7 F15: "Main risk · QUARTER SCORING" in sentence case) */ && /70% that it doesn't happen/.test(txt) && /QUARTER SCORING: IND has won the 2nd quarter[^<]*(<\/span>)?<div class="rk2"[^>]*><span class="g-c">70%<\/span> that it doesn't happen/.test(h), (txt.match(/Main risk ?QUARTER[^·]{0,120}/) || [''])[0]);
  { // 1.24 — a real click: the fold opens (the 1st-half spread was lowered as the game moved — it sits on the watch list now); a hover does nothing
    // (the fold of that pick itself: its button carries the pick in its key)
    const fold = () => p.evaluate(() => { const b = [...document.getElementById('real-predictor').shadowRoot.querySelectorAll('.rkh')].find(x => /1st Half Spread/.test(x.dataset.k || '')); const k = b && b.parentElement.querySelector(':scope > .risk'); return k ? (getComputedStyle(k).display !== 'none' ? k.textContent : '') : 'no fold'; });
    const head = async () => (await p.evaluateHandle(() => [...document.getElementById('real-predictor').shadowRoot.querySelectorAll('.rkh')].find(x => /1st Half Spread/.test(x.dataset.k || '')) || null)).asElement();
    // (a live re-draw can replace the head between finding it and the mouse reaching it — then it is found again)
    const act = async how => { for (let i = 0; i < 4; i++) { const h = await head(); if (!h) return; try { await h[how](); return; } catch (e) { if (i === 3 || !/detached|not clickable/i.test(String(e && e.message))) throw e; await sleep(100); } } }; // ("not clickable" is the same: the head replaced between the look and the press; the fourth time it is said)
    await act('hover'); await sleep(200);
    check('1.24: hovering a pick no longer opens its risk', (await fold()) === '', await fold());
    await act('click'); await sleep(250);
    const shown = await fold();
    check('…clicking its fold opens it: the main risk and the chance it doesn\'t happen', /^QUARTER SCORING: IND has won the 2nd quarter[^]*70% that it doesn't happen/.test(shown), shown.slice(0, 120));
    await sleep(9000); // (a couple of live checks re-draw the panel)
    check('…and it stays open across the live re-draws', /70% that it doesn't happen/.test(await fold()), (await fold()).slice(0, 60));
    await act('click'); await sleep(250);
    check('…a second click folds it again', (await fold()) === '', await fold()); }
  { // 1.23 — the line's clock and projection run on their own between reads, every frame — 1.24: only while Real's clock is seen running
    // (two looks within one read — the same seconds-at-the-read — so the change is the ticking, not a new read)
    Object.assign(clock, { running: true, at: Date.now(), left: game.timeRemainingMinutes * 60 + game.timeRemainingSeconds }); await sleep(4500); // (two of Real's clock reads, 1.5 s apart, show it running)
    const grab = () => p.evaluate(() => { const r = document.getElementById('real-predictor').shadowRoot, el = [...r.querySelectorAll('.trk .lt[data-t="1"], .rk2 .lt[data-t="1"]')].sort((x, y) => +y.dataset.m - +x.dataset.m)[0], wrap = el && el.closest('.trk, .rk2'), g = wrap && wrap.querySelector('.lg');
      return el ? [window.__nLeft(el).lc, el.querySelector('.lp').textContent, el.dataset.s, wrap.querySelector('.lbv')?.textContent || '', g ? g.querySelector('.lgd').style.getPropertyValue('--x') : '', g ? g.querySelector('.lgb').style.getPropertyValue('--w') : ''] : null; }); // (1.29: [3] the band's words, [4] the dot, [5] the band's width)
    let a = null, b2 = null;
    // (1.63.5: the projection is shown to one decimal — three before —, so it moves a tenth every second or two: look for up to 3 s within one read)
    for (let i = 0; i < 8; i++) { a = await grab(); for (let j = 0; j < 6; j++) { await sleep(500); b2 = await grab(); if (!a || !b2 || a[2] !== b2[2] || (a[1] !== b2[1] && a[0] !== b2[0])) break; } /* (1.69.0 h1: the clock in whole seconds — Real's form — so wait until both have moved) */ if (a && b2 && a[2] === b2[2]) break; }
    check('1.23: each live line shows what it has, the time left and a projection — and, between reads, its clock and projection keep moving on their own while Real\'s clock runs', !!a && !!b2 && a[2] === b2[2] && a[0] !== b2[0] && a[1] !== b2[1] && /^\d+:\d\d(?:\.\d)?$/.test(b2[0]), { before: a, after: b2 });
    { const [lo, hi] = String(b2[3]).split('–').map(Number), pr = +b2[1];
      check('1.29: …and its gauge\'s dot moves with the projection, the band never wider than at the read, its words still holding the projection', !!a && !!b2 && a[4] !== b2[4] && +b2[5] <= +a[5] + 1e-9 && lo <= pr + 0.5 && pr <= hi + 0.5, { before: a && a.slice(3), after: b2 && b2.slice(3) }); }
    // 1.24 — a stoppage: Real's clock stays put, and so does the panel's (no running on through a timeout)
    clock.running = false; await sleep(5000);
    let s1 = null, s2 = null;
    for (let i = 0; i < 6; i++) { s1 = await grab(); await sleep(1200); s2 = await grab(); if (s1 && s2 && s1[2] === s2[2] && s1[0] === s2[0] && s1[1] === s2[1]) break; } // (1.38: a re-draw at the stopped clock glides the projection to Real's number for a second or so — then it holds; a clock running on would never hold)
    check('1.24: when Real\'s clock stops (a timeout, free throws), the panel\'s clock and projection stop too — they follow Real\'s own clock', !!s1 && !!s2 && s1[0] === s2[0] && s1[1] === s2[1], { s1, s2 });
    check('1.29: …and so do its band and its gauge\'s dot', !!s1 && !!s2 && s1[3] === s2[3] && s1[4] === s2[4] && s1[5] === s2[5], { s1: s1 && s1.slice(3), s2: s2 && s2.slice(3) }); }
  await sleep(9000); // a couple of live checks later
  const txt2 = await look();
  check('ten seconds on, still no slipped box and no live %', !/slipped into the red|now ~|~\d+% now/.test(txt2), (txt2.match(/.{20}(slipped|now ~|% now).{20}/) || ['(none)'])[0]);
  console.log(`Claude calls: ${await p.evaluate(() => window.__calls)} · Real methods: ${[...methods].join(',')} · non-GET: ${[...methods].filter(m => m !== 'GET').length}`);
  check('only GETs went to Real', [...methods].every(m => m === 'GET'), [...methods]);
  console.log('errors ' + JSON.stringify(errs));
  console.log(`${checks} checks, ${wrong} wrong`);
  await b.close();
  if (wrong || errs.length) process.exitCode = 1;
})();
