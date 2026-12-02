// 1.22 — what the user asked for after the IND @ CLE game (Dec 2 2026): no "% to hit now" on the picks (it scared them off picks that
// could still win — the reading's own number stays, as an American letter grade with a colour per letter, so a 70% pick reads C-, not
// green); hover a pick for its one main risk and the chance it doesn't happen, live, taken from the readings; the misses teach which
// reading would have warned (or which to add), per sport; a single quarter is graded apart. And the reading is made from where the game
// is once everything has been gathered (the 6-0 run that came while it was gathered). Fixtures are shaped like Real's NBA responses.
const { load, check, done } = require('./_script');
const sv = o => Object.entries(o).map(([label, value]) => ({ label, value }));
const txtOf = h => String(h).replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
const realNow = Date.now;
let skew = 0;
Date.now = () => realNow() + skew; // (the script shares this clock: a test can make the gathering "take" a minute)

(async () => {
  const store = { settings: { minConf: 60, learn: true, apiKey: 'sk-ant-test', dailyBudget: 50, auto: true } };
  const S = load(['gradeOf', 'confClass', 'gradeHtml', 'riskHtml', 'trackHtml', 'predHtml', 'topHtml', 'cur', 'view', 'tagBets', 'stampLive0', 'fracLeftRaw', 'liveOf', 'marketCat',
    'briefSections', 'fixTop', 'learnBlock', 'recordHtml', 'diagReport', 'updateLearn', 'getLearn', 'PICKS_SCHEMA', 'PICKS_SYSTEM', 'READING_SYSTEM', 'GRADE_SCHEMA', 'GRADE_SYSTEM', 'shownConf'], store);

  // ---- grades
  const G = [[100, 'A+'], [97, 'A+'], [96, 'A'], [93, 'A'], [92, 'A-'], [90, 'A-'], [89, 'B+'], [87, 'B+'], [86, 'B'], [83, 'B'], [82, 'B-'], [80, 'B-'], [79, 'C+'], [77, 'C+'], [76, 'C'], [73, 'C'], [72, 'C-'], [70, 'C-'], [69, 'D+'], [67, 'D+'], [66, 'D'], [63, 'D'], [62, 'D-'], [60, 'D-'], [59, 'F'], [45, 'F'], [69.6, 'C-']];
  check('every % reads as an American letter grade (A+ 97+ … C- 70–72 … D- 60–62, F under 60; 69.6 shows as 70, so C-)', G.every(([c, g]) => S.gradeOf(c) === g), G.filter(([c, g]) => S.gradeOf(c) !== g));
  check('…each letter its own colour: A green, B teal, C yellow, D orange, F red — a 70% pick is C- (yellow), not green', S.confClass(95) === 'g-a' && S.confClass(85) === 'g-b' && S.confClass(70) === 'g-c' && S.confClass(65) === 'g-d' && S.confClass(52) === 'g-f', [95, 85, 70, 65, 52].map(S.confClass));
  check('…shown as the grade, then the number', txtOf(S.gradeHtml(73)) === 'C 73%' && txtOf(S.gradeHtml(88)) === 'B+ 88%', txtOf(S.gradeHtml(73)));

  // ---- the live panel: IND @ CLE, a 2nd-quarter reading made at 22-33, the game now 28-33
  const names = { a: ['IND', 'Indiana', 'Pacers'], h: ['CLE', 'Cleveland', 'Cavaliers'] };
  const Gm = (a, h, min, sec, more = {}) => ({ id: 77, sport: 'nba', status: 'inprogress', period: 2, periodName: '2nd', timeRemainingMinutes: min, timeRemainingSeconds: sec, awayTeamScore: a, homeTeamScore: h, awayTeamId: 1, homeTeamId: 2, ...more });
  const pl = (teamId, first, last, stats) => ({ teamId, playerId: first + last, player: { firstName: first, lastName: last }, statValues: sv(stats) });
  const box = (siakam3, allenReb) => [pl(1, 'Pascal', 'Siakam', { min: 15, pts: 11 + (siakam3 - 1) * 3, reb: 3, '3fg': `${siakam3}/${siakam3 + 2}` }), pl(2, 'Jarrett', 'Allen', { min: 14, pts: 8, reb: allenReb, '3fg': '0/0' })];
  const S0 = Gm(22, 33, 10, 32), box0 = box(1, 6);
  Object.assign(S.cur, { liveBox: box0, liveTeamBox: null, livePeriods: [{ label: '1st', awayTeamScore: 20, homeTeamScore: 31 }], sport: 'nba', key: 'nba:77' });
  const T = (market, pick, confidence, more = {}) => ({ market, pick, confidence, reason: 'r', against: 'a', ...more });
  const rec = { at: Date.now(), kind: 'live', sport: 'nba', names, label: 'IND @ CLE', frac: +S.fracLeftRaw(S0, 'nba').toFixed(3), fracRaw: +S.fracLeftRaw(S0, 'nba').toFixed(4), live: { away: 22, home: 33, period: '2nd', pnum: 2, clock: '10:32' },
    pred: { summary: 's', winner: { team: 'Cleveland Cavaliers', win_probability: 76 }, projected_points: { away: 104, home: 118 }, team_picks: [
      T('1st Half Spread (own line)', 'CLE -7.5', 73, { team: 'CLE', counts: 'score', risk: 'QUARTER SCORING: IND has won the 2nd quarter in 7 of its last 10', risk_clear: 70 }),
      T('Spread', 'CLE -7.5', 66, { team: 'CLE', counts: 'score', alt_pick: 'CLE -2.5', alt_confidence: 78, risk: 'GAME SCRIPT: a big lead sits CLE\'s starters early', risk_clear: 75 }),
      T('Moneyline', 'CLE', 76, { team: 'CLE', counts: 'score' })],
    player_props: [{ player: 'Pascal Siakam', market: 'Made Threes', line: '2.5', pick: 'under', projection: 2.2, confidence: 66, range_low: 1, range_high: 4, reason: 'r', against: 'a', at0: 1, risk: 'HOT HANDS: Siakam 3 of 4 from three in the 1st', risk_clear: 68 }] } };
  S.tagBets(rec.pred, names, 'nba'); S.stampLive0(rec.pred, rec, S0, box0);
  S.cur.data = rec; S.cur.preds = { pre: null, live: rec, half: null, live2: null }; S.cur.phase = 'done'; S.view.tab = 'team';
  S.cur.game = Gm(28, 33, 9, 42); S.cur.liveBox = box(2, 7);
  const html = String(S.predHtml()), txt = txtOf(html);
  check('no "% to hit now" anywhere on the picks — no live %, no meter, no "slipped into the red" box', !/now ~|~\d+% now|% now\b|slipped into the red|class="meter"/.test(html + txt), (txt.match(/.{30}(now ~|% now|slipped).{30}/) || ['(none)'])[0]);
  check('…each pick keeps the reading\'s own number, as its grade (73% → C 73%, 66% → D 66%)', /C 73%/.test(txt) && /D 66%/.test(txt) && /C 76%/.test(txt), (txt.match(/[A-F][+-]? \d+%/g) || []).slice(0, 8));
  check('…the edge of each row is its grade\'s colour, not a live one', /class="row e-c"/.test(html) && /class="row e-d"/.test(html) && !/ s-(ok|bad)\b/.test(html), (html.match(/class="row[^"]*"/g) || []).slice(0, 5));
  check('…what the game has done to a pick is said in words ("Live: …"), with no % in it', /Live: [^%]*?(down|up|needs|has|must|level|so far)/.test(txt), (txt.match(/Live: [^·]{0,90}/) || [''])[0]);
  check('…and the panel says the picks and grades are as read then (basketball: the "made at 22-33" line; a goal / run / touchdown sport gets its own note)', /made, at 22-33 2nd quarter; its picks and grades are as read then — the line under each pick says how it's going/.test(txt) && !/where it stands now/.test(txt), (txt.match(/Reasons on each card[^.]*\./) || [''])[0]);
  const spr = rec.pred.team_picks[0], sprHtml = txtOf(S.riskHtml(spr, S.liveOf(spr, false, rec)));
  check('hover a pick: its one main risk, from the reading, and the chance it doesn\'t happen (C- 70% when made)', /Main risk QUARTER SCORING: IND has won the 2nd quarter/.test(sprHtml) && /C- 70% that it doesn't happen/.test(sprHtml), sprHtml);
  check('…live: the game moved against the pick (a 6-0 IND run), so that chance is lower now', /now [A-F][+-]? (\d+)%/.test(sprHtml) && +(sprHtml.match(/now [A-F][+-]? (\d+)%/) || [])[1] < 70, sprHtml.match(/now .*/)?.[0]);
  check('…the hover box is on the row (and opens on tap: the row can take focus)', /<div class="row e-c" tabindex="0"><div class="risk"><b>Main risk<\/b> QUARTER SCORING/.test(html), (html.match(/<div class="row e-c"[^>]*>.{0,60}/) || [''])[0]);
  { S.cur.game = S0; S.cur.liveBox = box0; const at0 = txtOf(S.riskHtml(spr, S.liveOf(spr, false, rec)));
    check('…at the moment the reading was made, "now" is the same as when made (so it isn\'t shown twice)', /C- 70% that it doesn't happen/.test(at0) && !/ now /.test(at0), at0); S.cur.game = Gm(28, 33, 9, 42); S.cur.liveBox = box(2, 7); }
  const alt = { ...rec.pred.team_picks[1], promoted: true }, altTxt = txtOf(S.riskHtml(alt, null)), mainTxt = txtOf(S.riskHtml(rec.pred.team_picks[1], null));
  check('…a safer line faces the same risk with more room (CLE -2.5 shown: a higher chance than for -7.5)', +(altTxt.match(/(\d+)% that/) || [])[1] > +(mainTxt.match(/(\d+)% that/) || [])[1], { main: mainTxt.match(/\S+ \d+% that/)?.[0], safer: altTxt.match(/\S+ \d+% that/)?.[0] });
  check('…settled: the box says how it ended; a pick with no risk (a reading before 1.22) has no box', /The pick won/.test(txtOf(S.riskHtml(spr, { done: 'won', p: 1 }))) && S.riskHtml(rec.pred.team_picks[2], null) === '', txtOf(S.riskHtml(spr, { done: 'won', p: 1 })));
  { const top = String(S.topHtml(rec.pred, rec)), tt = txtOf(top);
    check('Top picks: the grade, no live % (a chip only once a pick is settled), and the risk on hover', !/now ~|% now/.test(tt) && /[A-F][+-]? \d+%/.test(tt) && /class="risk"/.test(top), (tt.match(/Top picks.{0,140}/) || [''])[0]); }
  { S.cur.game = { ...Gm(104, 118, 0, 0), status: 'closed', isClosed: true, period: 4, periodName: 'Final' }; const fin = txtOf(String(S.predHtml()));
    check('at the final: each pick says how it finished (✓ / ✗ / won / lost) — still no %', /Final: [^%]{0,120}→ (won|lost)/.test(fin) && !/now ~|% now/.test(fin), (fin.match(/Final: [^→]{0,80}→ \w+/) || [''])[0]);
    S.cur.game = Gm(28, 33, 9, 42); }

  // ---- the two steps: a main risk for every pick, from the readings; short stretches
  const tp = S.PICKS_SCHEMA.properties.team_picks.items, pp = S.PICKS_SCHEMA.properties.player_props.items;
  check('the picks step gives every pick a risk and the chance it does NOT happen (team picks and props, required)', ['risk', 'risk_clear'].every(k => tp.properties[k] && pp.properties[k] && tp.required.includes(k) && pp.required.includes(k)));
  check('…taken from the reading, naming the reading it comes from; the reading names the reading behind each risk and key factor', /risk and risk_clear: for every pick, the ONE thing most likely to beat it, taken from the reading/.test(S.PICKS_SYSTEM) && /Start every key factor and every risk with the name of the reading it comes from/.test(S.READING_SYSTEM));
  check('…a single quarter, period or inning needs a clearer edge (the 70% quarter pick that lost "right out of the gate")', /SHORT STRETCHES: a single quarter, period or inning is short/.test(S.PICKS_SYSTEM));
  const MC = [['1st Quarter Spread', 'CLE -2.5', 'quarter / period'], ['Q3 Total', 'Over 55.5', 'quarter / period'], ['2nd Period Total', 'Under 1.5', 'quarter / period'], ['1st Inning Run', 'Yes', 'quarter / period'], ['1st Half Spread', 'CLE -4.5', 'spread'], ['First 5 Innings Total', 'Over 4.5', 'total'], ['Spread', 'CLE -7.5', 'spread']];
  check('…and graded apart, so the track record says how short stretches do (quarters, periods, one inning — not halves, not the first five)', MC.every(([m, p, c]) => S.marketCat('team', m, p) === c), MC.map(([m, p]) => S.marketCat('team', m, p)));

  // ---- the misses teach which reading would have helped
  check('the review says, for every miss, which reading would have warned of it — and which reading to add or take deeper', !!S.GRADE_SCHEMA.properties.misses.items.properties.reading && !!S.GRADE_SCHEMA.properties.misses.items.properties.add && /THE READINGS IT WAS MADE FROM/.test(S.GRADE_SYSTEM));
  const brief = 'x\n# GAME (NBA) IND @ CLE\n…\n# LIVE NOW — IND 22 - 33 CLE, 2nd quarter\n…\n# FOUL TROUBLE RIGHT NOW (basketball, live: 6 fouls and a player is out)\n…\n# QUARTER SCORING: by quarter\n';
  check('a reading keeps the list of readings it was made from (its briefing\'s headings)', JSON.stringify(S.briefSections(brief)) === JSON.stringify(['GAME', 'LIVE NOW', 'FOUL TROUBLE RIGHT NOW', 'QUARTER SCORING']), S.briefSections(brief));
  S.updateLearn('nba', 'pre', { picks: [], misses: [
    { pick: 'CLE 1st Quarter -2.5', flagged: 'no', underestimated: 'IND\'s bench run', reading: 'QUARTER SCORING', add: 'QUARTER RUNS: how often each side gives up an 8-0 run in a quarter, last 20 games' },
    { pick: 'Siakam Under 2.5 threes', flagged: 'partly', underestimated: 'his hot start', reading: 'Quarter scoring', add: '' },
    { pick: 'Allen Under 10.5 rebounds', flagged: 'no', underestimated: 'IND missed 30 shots', reading: '', add: 'NEW: REBOUND CHANCES — misses each side gives up, by quarter' },
    { pick: 'IND +3.5', flagged: 'no', underestimated: 'a buzzer three', reading: '', add: '' }] }, { sections: ['LIVE NOW', 'QUARTER SCORING'], pred: {} });
  const fx = S.fixTop(S.getLearn('nba'));
  check('…counted per sport: QUARTER SCORING would have warned twice; QUARTER RUNS and REBOUND CHANCES asked for; luck counts for nothing', fx && fx.misses === 4 && fx.warned[0][0] === 'QUARTER SCORING' && fx.warned[0][1].n === 2 && fx.add.map(x => x[0]).join() === 'QUARTER RUNS,REBOUND CHANCES', fx && { warned: fx.warned.map(([k, e]) => `${k} ${e.n}`), add: fx.add.map(([k, e]) => `${k} ${e.n}`) });
  const lb = S.learnBlock('nba');
  check('…the next readings are told to weigh the readings that would have warned more, and to think the missing ones through', /weigh these more: QUARTER SCORING ×2/.test(lb) && /Readings your misses asked for[^:]*: QUARTER RUNS — how often each side gives up an 8-0 run/.test(lb), (lb.match(/Readings[^\n]*/g) || []).join(' | '));
  const rh = txtOf(S.recordHtml());
  check('…📈 shows what would have helped, per sport', /What would have helped \(from 4 reviewed misses\)/.test(rh) && /QUARTER SCORING ×2/.test(rh) && /Readings to add or take deeper: QUARTER RUNS ×1/.test(rh), (rh.match(/What would have helped.{0,160}/) || [''])[0]);
  const dr = S.diagReport();
  check('…and the 🔧 report carries the readings the misses asked for, so they can be sent back and built', /READINGS THE MISSES ASKED FOR/.test(dr) && /\[nba\] add \/ take deeper: QUARTER RUNS ×1 — how often each side gives up an 8-0 run/.test(dr), (dr.match(/READINGS THE MISSES[\s\S]{0,200}/) || [''])[0]);

  // ---- the review itself, end to end: told which readings were used; its answer reaches the learner and the Results tab
  {
    const store2 = { settings: { minConf: 60, learn: true, apiKey: 'sk-ant-test', dailyBudget: 50, auto: true, model: 'claude-sonnet-5-5' } };
    const fin = { id: 78, sport: 'nba', status: 'closed', isClosed: true, isPostProcessed: true, period: 4, periodName: 'Final', timeRemainingMinutes: 0, timeRemainingSeconds: 0, awayTeamScore: 108, homeTeamScore: 112, awayTeamId: 1, homeTeamId: 2, awayTeam: { id: 1, key: 'IND', name: 'Pacers' }, homeTeam: { id: 2, key: 'CLE', name: 'Cavaliers' }, gameEndDateTime: new Date(Date.now() - 3600e3).toISOString() };
    const fetch2 = async url => { const p = new URL(url).pathname; const body = /\/light$/.test(p) ? { game: fin } : /\/stats$/.test(p) ? { playerBoxScores: box(4, 12), gameBoxScore: { periods: [{ label: '1st', awayTeamScore: 30, homeTeamScore: 28 }], teamBoxScores: [] } } : {}; return { status: 200, ok: true, headers: { get: () => null }, json: async () => body }; };
    let asked = '';
    const R = load(['gradeOne', 'wrappedFetch', 'getLearn', 'fixTop'], store2, { fetch: fetch2, win: { XMLHttpRequest: class { open() {} setRequestHeader() {} send() {} } }, setTimeout: (fn, ms) => (ms >= 8000 ? 0 : setTimeout(fn, Math.min(ms, 3))),
      claude: body => { asked = JSON.stringify(body.messages); return { picks: [{ ref: 'T1', type: 'team', market: '1st Quarter Spread', pick: 'CLE -2.5', confidence: 70, result: 'loss', actual: 'IND won the 1st 30-28' }], projections: [], misses: [{ pick: 'CLE 1st Quarter -2.5', flagged: 'no', underestimated: 'IND\'s fast start', reading: 'QUARTER SCORING', add: 'QUARTER RUNS: 8-0 runs given up per quarter' }], reads: [], summary: 's', playbook: [] }; } });
    await R.wrappedFetch('https://web.realapp.com/livefeed/all/feed', { headers: { 'real-request-token': 'dummy' } });
    const key = 'pred:nba:78';
    store2[key] = { at: Date.now() - 4 * 3600e3, kind: 'pre', sport: 'nba', label: 'IND @ CLE', names, sections: ['GAME', 'QUARTER SCORING', 'FOUL TROUBLE RIGHT NOW'], pred: { team_picks: [{ market: '1st Quarter Spread', pick: 'CLE -2.5', confidence: 70, team: 'CLE', counts: 'score', reason: 'r', against: 'a' }], player_props: [] } };
    const ok = await R.gradeOne(key, store2[key]);
    check('the review is told which readings the prediction was made from', ok && /THE READINGS IT WAS MADE FROM:\\nGAME · QUARTER SCORING · FOUL TROUBLE RIGHT NOW/.test(asked), (asked.match(/THE READINGS IT WAS MADE FROM:[^"]{0,90}/) || ['(not in the review)'])[0]);
    const f2 = R.fixTop(R.getLearn('nba')), g2 = store2[key].graded;
    check('…and its answer reaches the learner (counted for NBA) and stays on the graded reading for the Results tab', f2 && f2.warned[0][0] === 'QUARTER SCORING' && f2.add[0][0] === 'QUARTER RUNS' && g2?.misses?.[0]?.reading === 'QUARTER SCORING', { fix: f2 && f2.warned.map(x => x[0]), graded: g2?.misses?.[0] });
    check('…the learner files a quarter pick under "quarter / period"', !!R.getLearn('nba').rec['quarter / period'], Object.keys(R.getLearn('nba').rec));
  }

  // ---- the reading starts from where the game is once everything has been gathered
  const runOnce = async (sport, gameObj, opts = {}) => {
    const id = gameObj.id, st = { settings: { minConf: 60, learn: false, apiKey: 'sk-ant-test', dailyBudget: 50, auto: true, model: 'claude-sonnet-5-5' } };
    let lights = 0, statsN = 0, claudeN = 0, firstBrief = '';
    const f = async url => {
      const p = new URL(url).pathname; let body = {};
      if (new RegExp(`/games/${id}/sport/${sport}/light$`).test(p)) { lights++; body = { game: { ...(opts.lightAt ? opts.lightAt(lights) : gameObj) } }; }
      else if (new RegExp(`/games/${id}/sport/${sport}/stats$`).test(p)) { statsN++; body = opts.statsAt ? opts.statsAt(statsN, lights) : { playerBoxScores: box(1, 6), gameBoxScore: { periods: [], teamBoxScores: [] } }; }
      else if (/\/players$/.test(p)) { if (!opts.fast) skew += 20000; body = opts.players || { players: [] }; } // (collect only: the gathering "takes" 20 s)
      if (body && body.__status) return { status: body.__status, ok: false, headers: { get: () => null }, json: async () => ({}) };
      return { status: 200, ok: true, headers: { get: () => null }, json: async () => body };
    };
    const read = { summary: 's', winner: { team: 'x', win_probability: 60, projected_score: '1-0' }, projected_points: { away: 104, home: 118 }, team_picks: [{ market: 'Spread', pick: 'CLE -7.5', confidence: 66, team: 'CLE', counts: 'score', reason: 'r', against: 'a', risk: 'GAME SCRIPT: x', risk_clear: 70 }], player_props: [], player_projections: [], key_factors: [], risks: [], poll_picks: [], period_points: [], team_stats: [], market_reads: [] };
    const R = load(['run', 'cur', 'wrappedFetch'], st, { fetch: f, win: { XMLHttpRequest: class { open() {} setRequestHeader() {} send() {} } }, setTimeout: (fn, ms) => (ms >= 8000 ? 0 : setTimeout(fn, Math.min(ms, 3))),
      claude: body => { claudeN++; if (!firstBrief) firstBrief = JSON.stringify(body.messages); return read; } });
    await R.wrappedFetch('https://web.realapp.com/livefeed/all/feed', { headers: { 'real-request-token': 'dummy' } });
    Object.assign(R.cur, { key: `${sport}:${id}`, gameId: id, sport, watch: { id, sport }, preds: { pre: null, live: null, half: null, live2: null } });
    await R.run(true);
    const k = Object.keys(st).find(x => /^pred:/.test(x));
    return { saved: k ? st[k] : null, lights, statsN, claudeN, firstBrief };
  };
  { const g = Gm(22, 33, 10, 32, { season: 2026, awayTeam: { id: 1, key: 'IND', name: 'Pacers' }, homeTeam: { id: 2, key: 'CLE', name: 'Cavaliers' }, dateTime: new Date(Date.now() - 50 * 60000).toISOString() });
    const moved = { ...g, awayTeamScore: 28, timeRemainingMinutes: 9, timeRemainingSeconds: 42 };
    const r1 = await runOnce('nba', g, { lightAt: n => (n >= 3 ? moved : g) });
    check('a reading of a live game is made from the score once everything is gathered (22-33 when it began, 28-33 a minute later)', r1.saved?.live?.away === 28 && r1.saved?.live?.home === 33 && /28 - 33/.test(r1.firstBrief), { live: r1.saved?.live, lights: r1.lights });
    const r2 = await runOnce('nba', g, { lightAt: n => (n >= 3 ? moved : g), statsAt: (n, lights) => (lights >= 3 ? { __status: 503 } : { playerBoxScores: box(1, 6), gameBoxScore: { periods: [], teamBoxScores: [] } }) });
    check('…but never the new score without its own box: Real\'s box not answering keeps what was gathered (22-33)', r2.saved?.live?.away === 22 && r2.claudeN === 2, { live: r2.saved?.live });
    const r3 = await runOnce('nba', g, { lightAt: n => (n >= 3 ? { ...g, awayTeamScore: 104, homeTeamScore: 118, status: 'closed', isClosed: true, period: 4, periodName: 'Final', timeRemainingMinutes: 0, timeRemainingSeconds: 0 } : g) });
    check('…a game decided while it was gathered isn\'t paid for: no Claude call, nothing saved', r3.claudeN === 0 && !r3.saved, { claude: r3.claudeN, saved: !!r3.saved });
    const r4 = await runOnce('nba', g, { fast: true, lightAt: n => (n >= 3 ? moved : g) });
    check('…a gathering that was quick anyway reads nothing more (no extra GETs)', r4.lights === 2 && r4.saved?.live?.away === 22, { lights: r4.lights }); }
  { const USA = 312911, ESP = 152926, SH = 4329433, AL = 4329426;
    const P = { [SH]: { id: SH, sport: 'tennis', teamId: USA, firstName: 'Ben', lastName: 'Shelton', displayName: 'B. Shelton', isMatchPlayer: true }, [AL]: { id: AL, sport: 'tennis', teamId: ESP, firstName: 'Carlos', lastName: 'Alcaraz', displayName: 'C. Alcaraz', isMatchPlayer: true } };
    const F = { [USA]: { id: USA, sport: 'tennis', key: 'USA', name: 'USA' }, [ESP]: { id: ESP, sport: 'tennis', key: 'ESP', name: 'Spain' } };
    const tg = { id: 501, sport: 'tennis', status: 'inprogress', awayTeamId: USA, homeTeamId: ESP, awayTeam: F[USA], homeTeam: F[ESP], awayPlayerId: SH, homePlayerId: AL, awayPlayer: P[SH], homePlayer: P[AL], dateTime: new Date(Date.now() - 40 * 60000).toISOString(), period: 2, periodName: '2nd Set', awayTeamScore: 1, homeTeamScore: 0, season: 2026 };
    const r5 = await runOnce('tennis', tg, { players: { players: [{ ...P[SH], team: F[USA] }, { ...P[AL], team: F[ESP] }] } });
    check('…tennis keeps its players as the sides (no re-read that would bring back the flags): "Ben Shelton vs Carlos Alcaraz"', /Ben Shelton/.test(r5.saved?.label || '') && !/team \d+/.test(r5.saved?.label || '') && r5.lights === 2, { label: r5.saved?.label, lights: r5.lights }); }
  Date.now = realNow;
  done();
})().catch(e => { Date.now = realNow; console.log('WRONG crashed: ' + (e && e.stack || e)); process.exitCode = 1; });
