// The ATA @ LEC live bug replayed in a headless browser (mocked Real, stand-in Claude): pre-game Total Goals Under 3.5; Atalanta
// score at 5' and 6', Lecce at 9'; the automatic fresh read comes back the way it did on the night — a 5.7-goal projection,
// "Over 4.5" at 66% with "Safer: Over 3.5" at 95% — with a track record that adds nine points to a 66.
// What must come out: Over 4.5 at about 60% and not shown as a pick (it's the other side of the pre-game pick, without a clear
// margin), Over 3.5 at 88% or less, the pre-game pick still in view, and the panel saying the two readings disagree.
// 1.23: the live lines are numbers now — what a pick has, what it needs, the time left and a projection that runs between reads
// ("2 so far, room for 1 more · 83:59.1 left · on track for 4.074"); what's expected still to come is the line's data-m (projection − have).
// Run: npm i puppeteer, then node tests/chase.js   (ends with "N checks, 0 wrong" and "errors []")
// (1.69.0 h1, the watch of DSU @ WIS: the cards said "19:25.0 left" where the tiles said "19:25 left" — the old tenths on every card clock were the defect; every clock is now Real's form: whole seconds, tenths in the last minute)
const puppeteer = require('puppeteer');
const fs = require('fs');
const script = fs.readFileSync(require('path').join(__dirname, '..', 'real-predictor.user.js'), 'utf8').replace('saver: true }', 'saver: false, onStats: false }').replace('}, 36000);', '}, 2500);').replace('Date.now() - lastLiveCheck < 69000', 'Date.now() - lastLiveCheck < 2000').replace('Date.now() - lastAutoRun < 180000', 'Date.now() - lastAutoRun < 2000').replace("attachShadow({ mode: 'closed' })", "attachShadow({ mode: 'open' })");
const T = { 13: { id: 13, key: 'ATA', name: 'Atalanta' }, 11: { id: 11, key: 'LEC', name: 'Lecce' } };
const tp = (market, pick, confidence, team, projection, more = {}) => ({ market, pick, confidence, team, counts: 'score', projection, alt_pick: '', alt_confidence: 0, reason: 'r', against: 'a', still_open: true, rechecked: false, ...more });
const base = { player_projections: [], key_factors: ['k'], risks: ['r'], poll_picks: [] };
// before kick-off: a tight, low-scoring match
const pre = { ...base, summary: 'Tight, low-scoring match expected.', winner: { team: 'ATA', win_probability: 48, projected_score: 'ATA 1 - LEC 1' }, projected_points: { away: 1.5, home: 1.0 },
  team_picks: [tp('Total Goals', 'Under 3.5', 80, 'game', 2.5), tp('LEC Team Total', 'Under 1.5', 72, 'LEC', 1.0), tp('Double Chance', 'ATA or Draw', 74, 'ATA', 0.5)], player_props: [] };
// the fresh read at 2-1 after 9', as it came back on the night: the flurry read as a new rate
const hot = { ...base, summary: 'Wide open: three goals in nine minutes.', winner: { team: 'ATA', win_probability: 68, projected_score: 'ATA 3 - LEC 2' }, projected_points: { away: 3.4, home: 2.3 },
  team_picks: [tp('Total Goals (live line)', 'Over 4.5', 66, 'game', 5.7, { alt_pick: 'Over 3.5', alt_confidence: 95 }), tp('Double Chance', 'ATA or Draw', 84, 'ATA', 1.1), tp('LEC Team Total (live line)', 'Over 1.5', 67, 'LEC', 2.3, { rechecked: true })],
  player_props: [{ player: 'Gianluca Scamacca', market: 'Anytime Goalscorer', line: '0.5', pick: 'over', projection: 0.9, confidence: 93, hit_rate: '5/10', alt_line: '', alt_confidence: 0, alt_hit_rate: '', range_low: 0, range_high: 2, reason: 'r', against: 'a', still_open: true, rechecked: false }] };
const game = { id: 61698, sport: 'soccer', season: 2026, status: 'scheduled', awayTeamId: 13, homeTeamId: 11, dateTime: new Date(Date.now() + 45e3).toISOString(), period: null, timeRemainingMinutes: null, timeRemainingSeconds: 0, awayTeamScore: 0, homeTeamScore: 0, isClosed: false, gameEndDateTime: null, periodName: '' };
const xg = [0, 0];
// each side's season so far (Atalanta 1.6 for / 1.1 against, Lecce 0.9 / 1.3): what the script's goals model is built from
const sched = (scores, home) => ({ schedule: { sections: [{ title: 'Regular Season', items: scores.map(([us, them], i) => ({ type: 'game', gameId: 7000 + i + (home ? 100 : 0), status: 'final', outcome: us > them ? 'W' : us < them ? 'L' : 'D', scoreLabel: `${Math.max(us, them)}-${Math.min(us, them)}`, opponent: { id: 500 + i }, venueLabel: (i % 2 === 1) === home ? 'vs' : '@', dateLabel: `Oct ${i + 1}` })) }] } });
const ATA = [[2, 1], [1, 1], [3, 0], [1, 2], [2, 0], [1, 1], [2, 2], [0, 1], [3, 1], [2, 1], [1, 0], [1, 2]], LEC = [[0, 1], [1, 1], [1, 2], [0, 2], [2, 1], [1, 1], [0, 0], [1, 3], [1, 2], [2, 2], [0, 1], [1, 1]];
// a track record that adds about nine points to anything rated 65–69% (and wants to lift the 90s too)
const store = { settings: { apiKey: 'sk-ant-test', model: 'claude-sonnet-5-5', auto: true, dailyBudget: 30, open: true, pinned: true, minConf: 60, totalsHigh: false, liveBoard: false, learn: true },
  'learn:soccer': { games: 40, calibV: 2, rec: {}, calib: { '65-69': { n: 60, hit: 49, sum: 60 * 66 }, '90+': { n: 40, hit: 40, sum: 40 * 93 } }, calibBy: {}, calibScript: {}, statErr: {}, playbook: [], risk: { misses: 0, yes: 0, partly: 0, no: 0 } } };
const page = `<!doctype html><html><head><title>Atalanta vs Lecce | Real Sports App</title></head><body style="background:#000;color:#ddd"><h1>Game</h1><script>
const appFetch=window.fetch; setTimeout(()=>appFetch('https://web.realapp.com/games/61698/sport/soccer/feed',{headers:{'real-request-token':'t'+Date.now()}}),300); setInterval(()=>appFetch('https://web.realapp.com/livefeed/all/feed',{headers:{'real-request-token':'t'+Date.now()}}),2000);</script></body></html>`;
let checks = 0, wrong = 0;
const check = (what, ok, got) => { checks++; if (!ok) wrong++; console.log(`${ok ? 'ok   ' : 'WRONG'} ${what}${got !== undefined ? ` → ${typeof got === 'string' ? got : JSON.stringify(got)}` : ''}`); };
const sleep = ms => new Promise(r => setTimeout(r, ms));
(async () => {
  const b = await puppeteer.launch({ args: ['--no-sandbox'] });
  const p = await b.newPage(); await p.setViewport({ width: 1400, height: 1400 });
  const errs = [], methods = new Set(); p.on('pageerror', e => errs.push(String(e)));
  await p.setRequestInterception(true);
  p.on('request', r => { const u = r.url();
    if (u.startsWith('https://www.realapp.com/')) return r.respond({ contentType: 'text/html', body: page });
    if (u.startsWith('https://web.realapp.com/')) { const cors = { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*' };
      if (r.method() === 'OPTIONS') return r.respond({ status: 204, headers: cors, body: '' }); methods.add(r.method());
      const path = u.split('?')[0]; let body = {};
      if (/\/light/.test(path)) body = { game };
      else if (/\/games\/61698\/sport\/soccer\/stats$/.test(path)) body = { gameBoxScore: { periods: [], teamBoxScores: [
        { teamId: 13, statValues: [{ label: 'pos', value: 56 }, { label: 'goal', value: game.awayTeamScore }, { label: 'xG', value: xg[0] }, { label: 'sot', value: game.awayTeamScore }, { label: 'chance', value: 3 }, { label: 'red', value: 0 }, { label: 'cor', value: 1 }] },
        { teamId: 11, statValues: [{ label: 'pos', value: 44 }, { label: 'goal', value: game.homeTeamScore }, { label: 'xG', value: xg[1] }, { label: 'sot', value: game.homeTeamScore }, { label: 'chance', value: 1 }, { label: 'red', value: 0 }, { label: 'cor', value: 1 }] }] },
        playerBoxScores: [{ teamId: 13, player: { firstName: 'Gianluca', lastName: 'Scamacca' }, statValues: [{ label: 'min', value: game.timeRemainingMinutes || 0 }, { label: 'goal', value: 0 }, { label: 'sot', value: 0 }] }, { teamId: 13, player: { firstName: 'Eljif', lastName: 'Elmas' }, statValues: [{ label: 'goal', value: game.awayTeamScore }] },
          { teamId: 11, player: { firstName: 'Medon', lastName: 'Berisha' }, statValues: [{ label: 'goal', value: game.homeTeamScore }] }, { teamId: 11, player: { firstName: 'Lameck', lastName: 'Banda' }, statValues: [{ label: 'goal', value: 0 }] }] };
      else if (/\/teams\/13\/sport\/soccer\/schedule/.test(path)) body = /season=2026/.test(u) ? sched(ATA, false) : {};
      else if (/\/teams\/11\/sport\/soccer\/schedule/.test(path)) body = /season=2026/.test(u) ? sched(LEC, true) : {};
      else if (/\/players$/.test(path)) body = { players: [{ id: 7, teamId: 13, firstName: 'Gianluca', lastName: 'Scamacca', position: 'F', team: T[13], seasonAverages: { minutes: 80 } }, { id: 8, teamId: 11, firstName: 'Medon', lastName: 'Berisha', position: 'M', team: T[11], seasonAverages: { minutes: 85 } }] };
      else if (/recentgames/.test(path)) body = { games: [{ id: 900, sport: 'soccer', status: 'final', isClosed: true, dateTime: '2026-11-20T00:00:00Z', homeTeamId: 11, awayTeamId: 13, homeTeam: T[11], awayTeam: T[13], homeTeamScore: 1, awayTeamScore: 1 }] };
      return r.respond({ contentType: 'application/json', headers: cors, body: JSON.stringify(body) }); }
    return r.continue(); });
  // the stand-in Claude answers the pre-game reading first, then the hot one for every in-game read; what it was asked is kept
  await p.evaluateOnNewDocument(`window.__store=JSON.parse(sessionStorage.getItem('gm')||'null')||STORE_J; window.__asked=JSON.parse(sessionStorage.getItem('asked')||'[]');
    window.GM_getValue=k=>window.__store[k]; window.GM_setValue=(k,v)=>{window.__store[k]=v;sessionStorage.setItem('gm',JSON.stringify(window.__store))};
    window.unsafeWindow=window; window.GM_listValues=()=>Object.keys(window.__store);
    window.GM_xmlhttpRequest=o=>{if(['api-web.nhle.com','site.api.espn.com','cdn.nba.com'].some(h=>String(o.url).startsWith('https://'+h+'/'))){setTimeout(()=>o.onerror&&o.onerror({status:0}),5);return {abort(){}};} /* 1.29: the outside scoreboards (the live clock) answer nothing here */ const body=((b)=>{if(b&&Array.isArray(b.system))b.system=b.system.map(x=>x.text).join('');const m=b&&b.messages&&b.messages[0];if(m&&Array.isArray(m.content))m.content=m.content.map(x=>x.text).join('');return b;})(JSON.parse(o.data)), u=body.messages[0].content, live=/LIVE NOW|LIVE GAME/.test(u);
      window.__asked.push({step:/^You are a sharp/.test(body.system)?'reading':'picks',live,model:(u.match(/# SCORING MODEL[^\\n]*\\n(?:[^#\\n][^\\n]*\\n?)*/)||[''])[0].slice(0,2600),held:(u.match(/# PICKS FROM EARLIER READINGS[^\\n]*\\n(?:- [^\\n]*\\n?)*/)||[''])[0].slice(0,900)}); sessionStorage.setItem('asked',JSON.stringify(window.__asked));
      setTimeout(()=>o.onload({status:200,responseText:JSON.stringify({stop_reason:'end_turn',usage:{input_tokens:20000,output_tokens:5000},content:[{type:'text',text:JSON.stringify(live?HOT_J:PRE_J)}]})}),300)};`
    .replace('STORE_J', JSON.stringify(store)).replace('HOT_J', JSON.stringify(hot)).replace('PRE_J', JSON.stringify(pre)));
  await p.evaluateOnNewDocument(require('./_n1790').nLeftSrc); await p.evaluateOnNewDocument(script); // (1.79.0 (R): the readout's clock is whole minutes from 5:00 up — read back to the second by nLeft, tests/_n1790.js)
  // 1.23: a live line's projection as a number ("4.074", "ATA +1.234", "ATA −0.500") and its clock in seconds ("83:59.0")
  const projOf = l => { const t = String(l.lp || ''); if (t === 'level') return 0; const w = /^(\S+) by (\d+(?:\.\d)?)$/.exec(t); if (w) return w[1] === l.w ? +w[2] : -w[2]; const v = t.replace(/^\S+ (?=[+−-])/, '').replace('−', '-'); return v ? +v : NaN; }, /* (1.69.0 (k): a margin in words — "ATA by 2.2", "level" — read by its side, data-w; the user's "Yes go with the recommendation") */ clockSecs = c => { const m = String(c || '').match(/^(\d+):(\d\d(?:\.\d)?)$/); return m ? +m[1] * 60 + +m[2] : NaN; };
  // the clock and projection of the first live line matching `src`, frame by frame (the panel redraws at each read, so it's found again each frame)
  // (1.69.0 h1: the clock in Real's form — whole seconds — so the frames run for 3.2 s at least, for three of its readings)
  const frames = (src, n = 45) => p.evaluate(async (src, n) => { const sr = document.getElementById('real-predictor')?.shadowRoot, re = new RegExp(src), out = [], t0 = performance.now();
    for (let i = 0; i < n || performance.now() - t0 < 3200; i++) { const el = sr && [...sr.querySelectorAll('.trk')].find(x => re.test(x.textContent)); const d = el?.querySelector('.lt')?.dataset || {}; out.push(el ? { lc: window.__nLeft(el.querySelector('.lt')).lc, lp: el.querySelector('.lp')?.dataset.x || el.querySelector('.lp')?.textContent || '', s: +d.s, h: +d.h, m: +d.m, go: +(d.go || 0) } : null); await new Promise(r => requestAnimationFrame(r)); }
    return out; }, src, n);
  const asked = () => p.evaluate(() => window.__asked);
  const waitAsked = async n => { const t0 = Date.now(); while ((await asked()).length < n && Date.now() - t0 < 60000) await sleep(300); await sleep(2500); };
  const { nT } = require('./_n1790'); // (1.79.0 (R): the live line's "Needs N in 17m · 1.15× normal" read back in 1.70.12's words — tests/_n1790.js)
  const ui = async () => { const s0 = await ui0(); if (s0) { s0.trk = s0.trk.map((t, i) => nT(t, s0.lines[i].lc)); for (const x of s0.lines) x.txt = nT(x.txt, x.lc); } return s0; };
  const ui0 = () => p.evaluate(() => { const sr = document.getElementById('real-predictor')?.shadowRoot; if (!sr) return null; const q = s => sr.querySelector(s), all = s => [...sr.querySelectorAll(s)].map(x => x.textContent.replace(/\s+/g, ' ').trim());
    // 1.23: each live line's numbers too — data-h (what it has), data-m (what's expected still to come), data-s (seconds left of its own stretch)
    const lines = [...sr.querySelectorAll('.trk')].map(x => { const lt = x.querySelector('.lt'), d = lt ? lt.dataset : {}; return { txt: x.textContent.replace(/\s+/g, ' ').trim(), lt: !!lt, s: lt ? +d.s : NaN, h: lt ? +d.h : NaN, m: lt ? +d.m : NaN, k: d.k || '', w: d.w || '', t: d.t || '', lc: window.__nLeft(lt).lc, lp: x.querySelector('.lp')?.dataset.x || x.querySelector('.lp')?.textContent || '' }; }); // (1.84.45, his decision 8: goals are said in halves and margins whole, the tenth in data-x — moved here with 1.84.55)
    return { live: q('.live')?.textContent.replace(/\s+/g, ' ').trim() || '', trk: all('.trk'), lines, warn: all('.warn'), rows: all('.body > .row, .body .catb > .row'), watch: all('.watch'), earlier: all('.earlier'), earlierHtml: [...sr.querySelectorAll('.earlier')].map(x => x.innerHTML), tabs: all('.lksw .sw button, .body .sw button') /* (1.82.0, the look: the Pre-game / Live switch stands in the row under the head, beside Games and Find) */, body: q('.body')?.textContent.replace(/\s+/g, ' ').trim() || '' }; });

  // ---- before kick-off
  await p.goto('https://www.realapp.com/Z6oTbFvFWKl'); await waitAsked(2);
  const preRec = await p.evaluate(() => window.__store['pred:soccer:61698']);
  const mdl0 = (await asked())[0].model;
  check('pre-game: the briefing carries the script\'s own goals model', /goals model/.test(mdl0) && /Before kick-off: ATA 1\.\d\d – LEC [01]\.\d\d goals/.test(mdl0), mdl0.split('\n')[1]?.slice(0, 150));
  check('pre-game: Under 3.5 is the pick (80%, never lifted past what a 2.5-goal game supports)', preRec?.pred.team_picks[0].pick === 'Under 3.5' && preRec.pred.team_picks[0].confidence <= 80, preRec?.pred.team_picks[0].confidence);

  // ---- 1-0 at 5', 2-0 at 6', 2-1 at 15'
  Object.assign(game, { status: 'inprogress', period: 1, timeRemainingMinutes: 2, periodName: 'H1' }); await sleep(5000);
  Object.assign(game, { awayTeamScore: 1, timeRemainingMinutes: 5 }); xg[0] = 0.31; await sleep(3500);
  Object.assign(game, { awayTeamScore: 2, timeRemainingMinutes: 6 }); xg[0] = 0.55; await sleep(3500);
  // (a fresh read's number glides to its new value — 1.38, data-go while it lasts: on a slow machine the read can land just before the
  //  sample, so wait for the glide to end, up to 6 s, before reading the line — CI's runner read 3.947 mid-glide to 4.07)
  await p.waitForFunction(() => { const sr = document.getElementById('real-predictor')?.shadowRoot; const el = sr && [...sr.querySelectorAll('.trk')].find(x => /2 so far · Room for 1 in/.test(x.textContent)); const d = el?.querySelector('.lt')?.dataset; return !!d && !d.go; }, { timeout: 6000, polling: 100 }).catch(() => {});
  let s = await ui(); const u35 = s.lines.find(x => /2 so far, room for 1 more/.test(x.txt)) || {};
  // 1.23: what's expected still to come is the line's data-m (= the projection minus what it has), no longer "(expected ~2.1 more)" in words
  check('2-0 after 6\': the tracker expects fewer goals from a side two up (2.4 more, where the pre-match rate alone says 2.5 with the added time in)', Number.isFinite(u35.m) && u35.m < 2.42, `${u35.txt} · expected more ${u35.m}`);
  check('2-0 after 6\': the line shows what it has, the minutes left of the game and a projection — no %', /^Live: 2 so far, room for 1 more · \d+:\d\d(?:\.\d)? left(?: · (?:easier than usual|harder than usual|about as usual))? · on track for \d+\.\d · likely 2–\d+(?: · (?:before|as read) [\d.]+)?$/.test(u35.txt || '') /* (1.69.0 (k): the high / low / avg in the number's hover, never the card's text; 1.83.3: the pace it needs, in words) */ && !/%/.test(u35.txt) && u35.k === 'count' && u35.h === 2 && Math.abs(u35.s - 84 * 60) <= 60 && clockSecs(u35.lc) <= u35.s && u35.s - clockSecs(u35.lc) < 60, `data-s ${u35.s} · clock ${u35.lc}`);
  check('2-0 after 6\': the projection is what it has plus what\'s expected still to come', Math.abs(projOf(u35) - (u35.h + u35.m)) < 0.051 && projOf(u35) <= u35.h + u35.m + 0.0505, `${u35.lp} vs ${u35.h} + ${u35.m}`);
  { // between Real's reads the clock runs down frame by frame and the projection slides down with it (never below what it has)
    const f = (await frames('2 so far · Room for 1 in')).filter(Boolean), pairs = f.slice(1).map((b, i) => [f[i], b]).filter(([a, b]) => a.s === b.s); // (same read)
    const ran = pairs.filter(([a, b]) => clockSecs(b.lc) < clockSecs(a.lc)), slid = ran.filter(([a, b]) => +b.lp - b.go <= +a.lp - a.go + 1e-6), seen = new Set(f.map(x => x.lc)); // (1.49: a re-draw in the window glides its number to the ticker's — data-go, what is left of the glide, as goal.js reads it since 1.38)
    // (at one decimal (1.63.5; three before) an 84-minute stretch moves the projection only every couple of seconds: each frame it must be what it has + what's to come × the share of the time still left)
    const follows = f.every(x => Math.abs(+x.lp - x.go - (x.h + x.m * clockSecs(x.lc) / x.s)) <= 0.0515); // (1.63.5: the number to one decimal)
    check('2-0 after 6\': the clock and the projection keep moving between reads', f.length >= 30 && seen.size >= 3 && ran.length >= 2 && slid.length === ran.length && follows && f.every(x => +x.lp >= x.h && clockSecs(x.lc) <= x.s), `${f.length} frames · ${seen.size} clock readings (${f[0]?.lc} → ${f[f.length - 1]?.lc}) · on track for ${f[0]?.lp} → ${f[f.length - 1]?.lp}${follows ? '' : ' · projection off the clock'}`); }
  Object.assign(game, { homeTeamScore: 1, timeRemainingMinutes: 15 }); xg[1] = 0.12; await sleep(3500); // (9' on the night: with soccer's own clock the numbers give Over 4.5 a clear margin there — soccer_live_unit)
  check('2-1 after 15\': no fresh read yet (under ten minutes since the reading)', (await asked()).length === 2);

  // ---- the automatic fresh read (the reading is now "eleven minutes old")
  await p.evaluate(() => { const v = window.__store['pred:soccer:61698']; v.at = Date.now() - 11 * 60000; window.GM_setValue('pred:soccer:61698', v); });
  await p.reload(); await waitAsked(4);
  { const t0 = Date.now(); while (!(await p.evaluate(() => !!window.__store['pred:soccer:61698:live'])) && Date.now() - t0 < 40000) await sleep(300); await sleep(2500); }
  const rec = await p.evaluate(() => window.__store['pred:soccer:61698:live']), A = await asked();
  check('the fresh read came on its own, after the score', !!rec && rec.trigger === 'score' && rec.live.away === 2 && rec.live.home === 1, rec && { trigger: rec.trigger, at: `${rec.live.away}-${rec.live.home}` });
  const mdl = A.find(x => x.step === 'reading' && x.live)?.model || '';
  check('1. the live briefing prices the rest from the model, not from the goals so far', /expected from here ATA \+[01]\.\d\d, LEC \+[01]\.\d\d \((1\.\d\d|2\.[0-4]\d) more goals\)/.test(mdl) /* (1.70.5: goalsModel's SOC_SHRINK 12 — 6 before — puts 2.42 more goals here, 2.3x before) */, (mdl.match(/Right now[^\n]*/) || [''])[0].slice(0, 200));
  check('1. …explains the game state, and calls the luck: 3 goals from 0.67 xG', /a side in front slows down/.test(mdl) && /luck check: 3 goals from 0\.67 xG — the scoring is 2\.33 goals AHEAD of the chances created/.test(mdl) && /NEVER project the rest of the match from how fast the goals have come/.test(mdl), (mdl.match(/luck check[^\n]*/) || [''])[0].slice(0, 170));
  const held = A.find(x => x.step === 'picks' && x.live)?.held || '';
  check('4. the picks step is told what you already hold, and not to chase', /NO CHASING/.test(held) && /Total Goals: Under 3\.5 — 80% pre-game → ~\d+% now/.test(held), held.split('\n')[1]);
  const pp = rec.pred.projected_points, o45 = rec.pred.team_picks.find(t => t.pick === 'Over 4.5'), lec = rec.pred.team_picks.find(t => /LEC/.test(t.market)), sca = rec.pred.player_props[0];
  check('1. the reading\'s 5.7 goals come down to what the model supports (about 5.3)', pp.away + pp.home < 5.45 && pp.away >= 2 && pp.home >= 1, `${rec.pred.claude_points.away + rec.pred.claude_points.home} → ${(pp.away + pp.home).toFixed(2)}`);
  check('5. Over 4.5: 66% at most, Claude\'s own (since 1.84.18 the script marks and no longer lowers it — his "Yes to all eight" —; the track record wanted +9 and is still held back; before: 64% at most, 62% before the added time was counted — soccer\'s own clock —, 60% before 1.70.5\'s SOC_SHRINK 12 — the goals model behind the price moved, as soccer_live_unit\'s check 1)', !!o45 && o45.confidence <= 66 && o45.confidence >= 50, o45 && `${o45.cut ? o45.cut.from + '→' : ''}${o45.confidence}%`);
  check('5. "Safer: Over 3.5": 88% at most (it came back at 95%)', !!o45 && o45.alt_confidence <= 88 && o45.alt_confidence >= 70, o45 && o45.alt_confidence);
  check('2. the 2nd look (LEC Over 1.5, 67% + 9 wanted) is not lifted past its own price', !!lec && lec.confidence <= 67, lec && lec.confidence);
  check('3. a player to score: 88% at most (came back at 93%)', sca.confidence <= 88, sca.confidence);
  check('4. Over 4.5 is marked as the other side of the pre-game pick, without a clear margin', !!o45.flip && o45.flip.clear === false && /Under 3\.5/.test(o45.flip.vs), o45.flip);
  s = await ui();
  check('4. it is not shown as a pick', !s.rows.some(r => /Over 4\.5/.test(r.slice(0, 60))), s.rows.map(r => r.slice(0, 44)).join(' | '));
  check('4. the panel says the two readings disagree', s.warn.some(w => /This reading disagrees with (a pick|\d+ picks) from the pre-game reading/.test(w)), (s.warn.find(w => /disagrees/.test(w)) || '').slice(0, 150));
  // 1.21, one row per bet: Over 4.5 isn't repeated on the watch list (its safer line Over 3.5 is a row, and it's the other side of a pick you may hold) — the pre-game pick's row says so instead
  check('4. …Over 4.5 is not repeated on the watch list (1.63.13: at the bar now, 60%, it may be named once in "No chasing" with the reason it is left out — never as a line to watch)', !s.watch.some(w => /Over 4\.5/.test(w) && !/^No chasing · left out/.test(w)) && s.watch.filter(w => /Over 4\.5/.test(w)).every(w => (w.match(/Over 4\.5/g) || []).length === 1), s.watch.map(w => w.slice(0, 80)));
  check('4. …and keeps the pre-game pick in view, tracked live, saying the latest reading takes the other side', s.earlier.some(e => /Your pre-game picks this reading disagrees with/.test(e) && /Under 3\.5 80% ?(?:[＋✓] ?)?· the latest reading takes the other side: Over 3\.5 \(\d+%\) ?Live: 3 so far, room for 0 more/.test(e)), (s.earlier.find(e => /disagrees/.test(e)) || '').slice(0, 220));
  check('4. (1.84.63) …its number is said as the cards\' are, whole or a half', (L => L.length > 0 && L.every(x => /^\d+(\.5)?$/.test(x)))(s.earlierHtml.flatMap(h => [...h.matchAll(/class="lp[^"]*"[^>]*>([^<]+)</g)].map(m => m[1]))), s.earlierHtml.flatMap(h => [...h.matchAll(/class="lp[^"]*"[^>]*>([^<]+)</g)].map(m => m[1])));
  // 1.22: the grade is a colour, never a letter — the pre-game pick's 80% sits in the 80s' colour (g-b), with no letter beside it
  check('4. …its 80% is shown as a number in the 80s\' colour (g-b), no grade letter', s.earlierHtml.some(h => /disagrees with/.test(h) && /<b>Under 3\.5<\/b> <span class="dim"><span class="g-b">80%<\/span>/.test(h) && !/class="gr"/.test(h)), (s.earlierHtml.find(h => /disagrees with/.test(h)) || '').match(/<b>Under 3\.5<\/b>.{0,90}/)?.[0]);
  const rds = await p.evaluate(async () => { const r = document.getElementById('real-predictor').shadowRoot, tap = async () => { r.querySelector('[data-act="slotsTog"]')?.click(); await new Promise(z => setTimeout(z, 600)); }, L = () => [...r.querySelectorAll('.rds button')].map(x => x.textContent.replace(/\s+/g, ' ').trim()); const shut = L(); await tap(); const open = L(); await tap(); return { shut, open, after: L() }; });
  check('both readings keep their own cards — Pre-game and Live in the row over the head, and each reading in the small list ≡ opens (1.42; 1.83.8: a tap opens it, and a tap shuts it — it no longer stands open by itself)', s.tabs.join('|') === 'Pre-game|Live' && !rds.shut.length && /^Pre-game\b.*\|In-game\b/.test(rds.open.join('|')) && !rds.after.length, { tabs: s.tabs, ...rds });
  // 1.23: the goals each live line expects still to come are its data-m (the projection minus what it has)
  const more = s.lines.filter(x => x.k === 'count' && Number.isFinite(x.m)).map(x => Math.round(x.m * 10) / 10);
  check('1. no live line expects more than about 2.4 more goals in total', more.length > 0 && Math.max(...more) <= 2.45, more.join(' '));
  const open = s.lines.filter(x => !/→ (won|lost|push|void)/.test(x.txt));
  check('every open live line shows what it has, the minutes left and a projection that is what it has plus what\'s still to come — no %', open.length >= 4 && open.every(x => x.lt && /^Live: [^%]+ · \d+:\d\d(?:\.\d)? left(?: · (?:easier than usual|harder than usual|about as usual))? · on track for (level|(ATA|LEC) by \d+(?:\.\d)?|\d+(?:\.\d)?) · likely ((level|(ATA|LEC) by \d+)( to (level|((ATA|LEC) by )?\d+))?|\d+(–\d+)?)( · (?:by the [^%]+ reading|priced by the newest reading \([^%)]+\)))?(?: · (?:before|as read) [\d.]+)?$/.test(x.txt) /* (1.69.0 (k): a margin in words as Results writes it, the high / low / avg in the hover — the user's "Yes go with the recommendation") */ && Math.abs(x.s - 75 * 60) <= 60 && Math.abs(projOf(x) - (x.h + x.m)) < 0.051),
    open.map(x => `${x.txt} [lp ${x.lp} h ${x.h} m ${x.m.toFixed(3)} s ${x.s}]`).join(' | ').slice(0, 1800));
  check('nothing odd on the panel, no problem logged about the tracker', !/undefined|NaN|\[object Object\]/.test(s.body) && !Object.values((await p.evaluate(() => window.__store.diag))?.items || {}).some(it => /crashed/i.test(it.kind)));
  console.log(`${checks} checks, ${wrong} wrong`);
  console.log('errors ' + JSON.stringify(errs) + ' · Real methods ' + JSON.stringify([...methods]));
  await b.close(); if (wrong || errs.length) process.exitCode = 1;
})();
