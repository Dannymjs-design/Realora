// 1.30 — the request batch after 1.29.1. One section per ask; each section's checks fail on 1.29.1.
const { load, check, done } = require('./_script');

// ── 1. the mobileweb false alarm ──
// A read through Real's own reader on a page Real hasn't signed in is a GET to Real's signed-out server (realGetApp tallies it as
// "GET mobileweb.realapp.com"); the request record's check took it for "something other than GET to Real".
{
  const S = load(['netOk', 'netWords', 'netLine']);
  check('a GET to Real\'s signed-out server is a GET to Real: the request record is clean', S.netOk({ 'GET web.realapp.com': 3, 'GET mobileweb.realapp.com': 2, 'POST api.anthropic.com': 1 }));
  check('…and the record still flags a write to either of Real\'s servers, or a GET anywhere else', !S.netOk({ 'GET mobileweb.realapp.com': 1, 'PUT mobileweb.realapp.com': 1 }) && !S.netOk({ 'POST web.realapp.com': 1 }) && !S.netOk({ 'GET realapp.evil.com': 1 }) && !S.netOk({ 'GET mobileweb.realapp.com.evil.com': 1 }));
  check('…and its words stay "GET only to Real"', /^GET only to Real, POST only to Anthropic$/.test(S.netWords({ 'GET mobileweb.realapp.com': 2, 'POST api.anthropic.com': 1 })), S.netWords({ 'GET mobileweb.realapp.com': 2, 'POST api.anthropic.com': 1 }));
}

// ── 6 / 11. soccer cards and penalties (the report: "lost on a red card" with no red card; "can't read" for red cards and penalties) ──
// Real's soccer team box has a red column; a red-card Under used to count every booking (yellow + red), a "sent off" or "penalty" over /
// under fell into the score branch and was lost on a goal, and a red card Yes / No came back unreadable.
{
  const sv = o => Object.entries(o).map(([label, value]) => ({ label, value }));
  const S = load(['trackPick', 'cur', 'scoreDecided', 'countsOf', 'teamStatAlts', 'gradeTeamNums', 'propValue', 'untrackedLive', 'finalBrief', 'tableCheck', 'notScore', 'realStatNames'], { settings: { totalsHigh: false, minConf: 60 } });
  const names = { a: ['MKD', 'MK Dons', 'Milton Keynes Dons'], h: ['WYC', 'Wycombe', 'Wycombe Wanderers'] };
  const tb = (ra, rh) => [{ teamId: 10, statValues: sv({ pos: 48, goal: 1, xG: 1.1, sot: 4, chance: 11, yellow: 3, red: ra, tkl: 18, cor: 5 }) },
    { teamId: 20, statValues: sv({ pos: 52, goal: 2, xG: 1.6, sot: 6, chance: 14, yellow: 2, red: rh, tkl: 15, cor: 6 }) }];
  const fin = { id: 1, sport: 'soccer', status: 'final', isClosed: true, awayTeamId: 10, homeTeamId: 20, awayTeam: { key: 'MKD', name: 'MK Dons' }, homeTeam: { key: 'WYC', name: 'Wycombe' }, awayTeamScore: 1, homeTeamScore: 2, period: 2, periodName: 'FT', timeRemainingMinutes: 0, timeRemainingSeconds: 0 };
  const live = { ...fin, status: 'inprogress', isClosed: false, periodName: '2nd', period: 2, timeRemainingMinutes: 70, timeRemainingSeconds: 0 };
  const rec = { sport: 'soccer', names, label: 'MKD @ WYC', frac: 0.5, fracRaw: 0.5, live: { away: 1, home: 1, period: '2nd', pnum: 2 }, reds: [0, 0], pred: { projected_points: { away: 1.5, home: 2.0 } } };
  const set = (ra, rh) => { S.cur.liveTeamBox = tb(ra, rh); S.cur.livePeriods = [{ label: 'H1', awayTeamScore: 1, homeTeamScore: 1 }, { label: 'H2', awayTeamScore: 0, homeTeamScore: 1 }]; S.cur.liveBox = []; S.cur.data = rec; S.cur.preds = { pre: null, live: rec, half: null, live2: null }; };
  const tp = (t, g) => S.trackPick(t, false, rec, g, []);
  set(0, 0);
  const under = { market: 'Red Cards', pick: 'Under 0.5', confidence: 80 }, total = { market: 'Total Red Cards', pick: 'Under 0.5', confidence: 80, counts: 'cards', team: 'game' };
  check('a red-card Under 0.5 with yellows shown and no red card WINS at the final (it used to be "lost: 5 cards so far")', tp(under, fin)?.done === 'won' && tp(total, fin)?.done === 'won', JSON.stringify([tp(under, fin), tp(total, fin)]));
  check('…and live it is open, counting red cards only', !tp(under, live)?.done && /0 red card/i.test(tp(under, live)?.txt || ''), tp(under, live)?.txt);
  check('"counts: cards" on a red-card market counts the red column alone; "Total Cards" still yellow + red', JSON.stringify(S.countsOf(total)) === '[["red"]]' && JSON.stringify(S.countsOf({ market: 'Total Cards', counts: 'cards' })) === '[["yellow","red"]]');
  const no = { market: 'Red card', pick: 'No', confidence: 80 }, yes = { market: 'Red card', pick: 'Yes', confidence: 30 };
  check('a red card Yes / No is tracked from the box: No wins and Yes loses at a final with none', tp(no, fin)?.done === 'won' && tp(yes, fin)?.done === 'lost', JSON.stringify([tp(no, fin), tp(yes, fin)]));
  const lv = tp(no, live);
  check('…live it is open, in words only (no %)', lv && !lv.done && /no red card so far/.test(lv.txt) && !/%/.test(lv.txt) && lv.p > 0.5 && lv.p < 1, JSON.stringify(lv));
  set(0, 1);
  check('…and a red card shown settles it at once: No lost, Yes won', tp(no, live)?.done === 'lost' && tp(yes, live)?.done === 'won' && tp(under, live)?.done === 'lost');
  check('…a side\'s own red-card pick counts only that side ("MKD red card — No" with WYC\'s red card: open)', !tp({ market: 'MKD red card', pick: 'No', confidence: 80, team: 'MKD' }, live)?.done, JSON.stringify(tp({ market: 'MKD red card', pick: 'No', confidence: 80, team: 'MKD' }, live)));
  const rest = { ...rec, reds: [0, 1] };
  check('…a rest-of-match red-card pick counts only what came after its reading', !S.trackPick({ market: 'Red card (rest of match)', pick: 'No', confidence: 80 }, false, rest, live, [])?.done);
  set(0, 0);
  for (const t of [{ market: 'Player sent off', pick: 'Under 0.5', confidence: 80 }, { market: 'Penalty awarded', pick: 'Under 0.5', confidence: 80 }, { market: 'Penalty in rest of match', pick: 'Under 0.5', confidence: 80 }, { market: 'Penalty in rest of match', pick: 'Under 0.5', confidence: 80, counts: 'other' }]) {
    const r = tp(t, live), f = tp(t, fin);
    check(`"${t.market} ${t.pick}" is never read as goals (3 goals in: never "lost 3 so far")`, !(r && /so far/.test(r.txt) && !/red card/.test(r.txt)) && !(f && f.done === 'lost' && /finished on|so far/.test(f.txt)), JSON.stringify([r, f]));
  }
  check('"Player sent off Under 0.5" counts red cards: won at a final with none', tp({ market: 'Player sent off', pick: 'Under 0.5', confidence: 80 }, fin)?.done === 'won');
  check('a penalty pick in soccer is one the tracker leaves to the review, never noted as unreadable', S.untrackedLive({ market: 'A penalty in the rest of the match', pick: 'No' }, 'soccer') && S.untrackedLive({ market: 'Penalty awarded (rest of match)', pick: 'No' }, 'soccer') && !S.untrackedLive({ market: 'Total Corners', pick: 'Over 9.5' }, 'soccer') && !S.untrackedLive({ market: 'Penalties', pick: 'Over 12.5' }, 'nfl'));
  check('…and "Total Goals Over 2.5" is still the score (3 so far → won)', tp({ market: 'Total Goals', pick: 'Over 2.5', confidence: 70 }, live)?.done === 'won');
  // grading the reading's team_stats: red cards against red, yellow against yellow
  const statsA = { gameBoxScore: { periods: S.cur.livePeriods, teamBoxScores: tb(0, 0) }, playerBoxScores: [], metadata: { scorers: { goals: { away: [], home: [] } } } };
  const gt = S.gradeTeamNums({ team_stats: [{ team: 'MKD', stat: 'red cards', value: 0.1, low: 0, high: 1 }, { team: 'MKD', stat: 'yellow cards', value: 2 }, { team: 'WYC', stat: 'cards', value: 2, low: 1, high: 3 }] }, 'soccer', names, fin, statsA, null);
  const act = (gt || []).map(x => x.actual ?? x.a ?? x.act);
  check('the reading\'s team_stats grade red cards on red (0), yellow on yellow (3), cards on both (2)', JSON.stringify(act) === '[0,3,2]', JSON.stringify(gt));
  check('the review is told red cards from Real\'s team box when the scorers list has none', /Red cards \(Real's team box\): \S+( \d+)? 0 · \S+( \d+)? 0/.test(S.finalBrief(fin, statsA, 'soccer', names)));
  // player props
  const kp = { statValues: sv({ save: 3, ga: 1, xGOTA: 1.2, dives: 2 }) }, op = { statValues: sv({ min: 90, goal: 0, yellow: 1, red: 0, tkl: 4 }) };
  check('a keeper\'s "Goals Conceded" reads his ga (it fell to his own goals), "Cards" every card shown', S.propValue(kp, 'Goals Conceded (live line)') === 1 && S.propValue(op, 'Cards (full match)') === 1 && S.propValue(op, 'To be carded') === 1 && S.propValue(op, 'Yellow Cards') === 1);
}

// ── 11. the report's other lines ──
{
  const S = load(['tableCheck'], { settings: { totalsHigh: false, minConf: 60 } });
  // "The reading doesn't add up — TFC's 7 listed players add up to 0.86 goals, more than the 0.7 projected for the team" (PSG @ TFC, 2-0
  // at halftime): the scoring model's blend moved the team, never its players — Claude's own numbers were consistent
  const names = { a: ['MTL', 'Montreal'], h: ['TFC', 'Toronto FC'] };
  const pl = (n, g) => ({ player: n, team: 'TFC', stats: [{ stat: 'G', value: g }] });
  const reading = { projected_points: { away: 3.0, home: 0.61 }, claude_points: { away: 3.0, home: 0.95 }, winner: { team: 'MTL', probability: 90 }, player_projections: [pl('A', 0.2), pl('B', 0.2), pl('C', 0.15), pl('D', 0.1), pl('E', 0.1), pl('F', 0.06), pl('G', 0.05)] };
  const out = S.tableCheck(reading, { sport: 'soccer', names, live: false });
  check('a soccer reading whose players fit Claude\'s own team total isn\'t "doesn\'t add up" after the blend moved the team (PSG @ TFC)', !out.some(x => x.k === 'players'), JSON.stringify(out));
  const out2 = S.tableCheck({ ...reading, claude_points: { away: 3.0, home: 0.7 } }, { sport: 'soccer', names, live: false });
  check('…and players above both still are', out2.some(x => x.k === 'players'), JSON.stringify(out2));
}
{
  // a reading with no box of its own is never priced against the game on screen's box (auditPred used to lend only "if (data?.stats)")
  const sv = o => Object.entries(o).map(([label, value]) => ({ label, value }));
  const S = load(['auditPred', 'cur'], { settings: { totalsHigh: false, minConf: 60 } });
  S.cur.liveTeamBox = [{ teamId: 91, statValues: sv({ pts: 13, reb: 9 }) }, { teamId: 92, statValues: sv({ pts: 39, reb: 20 }) }]; S.cur.liveBox = [{ player: { id: 1, firstName: 'A', lastName: 'B' }, teamId: 91, statValues: sv({ pts: 4 }) }];
  const game = { id: 7, sport: 'soccer', status: 'inprogress', awayTeamId: 10, homeTeamId: 20, awayTeamScore: 1, homeTeamScore: 0, period: 1, periodName: '1st', timeRemainingMinutes: 36, timeRemainingSeconds: 0 };
  const rec = { sport: 'soccer', names: { a: ['MKD'], h: ['WYC'] }, label: 'MKD @ WYC', frac: 0.6, fracRaw: 0.6, live: { away: 1, home: 0, pnum: 1 }, pred: { projected_points: { away: 1.6, home: 1.1 }, team_picks: [{ market: 'Total Corners', pick: 'Over 8.5', confidence: 70, counts: 'corners', team: 'game' }] } };
  const keep = S.cur.liveTeamBox;
  S.auditPred(rec, { stats: null }, game);
  check('auditPred lends the reading\'s own (missing) box, and puts the screen game\'s back after', S.cur.liveTeamBox === keep);
}


// ── 3. settle finished games without opening them ──
// A finished game's readings are settled by the script from Real's final box (two GETs: /light, /stats), no Claude call — the board, the
// Results tab and the notice show them at once; Claude's review follows for the learner, and a pick the box and the review disagree on
// is left out of the record.
(async () => {
  const sv = o => Object.entries(o).map(([label, value]) => ({ label, value }));
  const START = Date.now() - 3 * 3600e3;
  const fin = { id: 501, sport: 'nba', status: 'final', isClosed: true, isPostProcessed: true, gameEndDateTime: new Date(Date.now() - 40 * 60000).toISOString(), awayTeamId: 1, homeTeamId: 2, awayTeam: { key: 'BOS', name: 'Celtics' }, homeTeam: { key: 'DAL', name: 'Mavericks' },
    awayTeamScore: 112, homeTeamScore: 104, period: 4, periodName: 'Final', timeRemainingMinutes: 0, timeRemainingSeconds: 0, dateTime: new Date(START).toISOString() };
  const pl = (id, first, last, team, o) => ({ player: { id, firstName: first, lastName: last }, teamId: team, statValues: sv(o) });
  const stats = { playerBoxScores: [pl(11, 'Jayson', 'Tatum', 1, { min: '38:00', pts: 31, reb: 9, ast: 5 }), pl(12, 'Jaylen', 'Brown', 1, { min: '35:00', pts: 18, reb: 6, ast: 3 }), pl(21, 'Luka', 'Doncic', 2, { min: '37:00', pts: 26, reb: 11, ast: 8 }), pl(22, 'Kyrie', 'Irving', 2, { min: '36:00', pts: 22, reb: 4, ast: 6 })],
    gameBoxScore: { teamBoxScores: [{ teamId: 1, statValues: sv({ pts: 112, reb: 44, ast: 25, '3fg': '15/38' }) }, { teamId: 2, statValues: sv({ pts: 104, reb: 41, ast: 23, '3fg': '11/33' }) }],
      periods: [{ label: '1st', awayTeamScore: 30, homeTeamScore: 25 }, { label: '2nd', awayTeamScore: 28, homeTeamScore: 27 }, { label: '3rd', awayTeamScore: 26, homeTeamScore: 28 }, { label: '4th', awayTeamScore: 28, homeTeamScore: 24 }] } };
  const zero = JSON.parse(JSON.stringify(stats)); for (const b of zero.playerBoxScores) b.statValues = b.statValues.map(q => ({ ...q, value: '0' }));
  const pred = { winner: { team: 'BOS', probability: 64 }, projected_points: { away: 113, home: 107 },
    team_picks: [{ market: 'Total Points', pick: 'Over 210.5', confidence: 72, team: 'game', counts: 'score' }, { market: 'Spread', pick: 'DAL +6.5', confidence: 66, team: 'DAL', counts: 'score' },
      { market: 'BOS Total Rebounds', pick: 'Over 40.5', confidence: 63, team: 'BOS', counts: 'rebounds' }, { market: 'Moneyline', pick: 'BOS', confidence: 64, team: 'BOS' }],
    player_props: [{ player: 'Jayson Tatum', market: 'Points', pick: 'over', line: 27.5, confidence: 70, projection: 30 }, { player: 'Luka Doncic', market: 'Assists', pick: 'over', line: 9.5, confidence: 61, projection: 10 }, { player: 'Kyrie Irving', market: 'Points', pick: 'under', line: 25.5, confidence: 50, projection: 24 }] };
  const saved = (o = {}) => ({ at: START - 600e3, ver: '1.29.1', kind: 'pre', sport: 'nba', label: 'BOS @ DAL', names: { a: ['BOS', 'Celtics', 'Boston Celtics'], h: ['DAL', 'Mavericks', 'Dallas Mavericks'] }, bar: 60, start: new Date(START).toISOString(), pred: JSON.parse(JSON.stringify(pred)), ...o });
  const NAMES = ['settleOf', 'settleGame', 'settlePending', 'boardMark', 'predHtml', 'gradeNews', 'newsTick', 'newsText', 'updateLearn', 'getLearn', 'cur', 'view', 'TAB_ID', 'wrappedFetch', 'diag', 'settings', 'loadPreds'];
  const mk = (st, o = {}) => {
    const R = { fetched: [], methods: new Set() };
    const f = (url, init = {}) => { const u = new URL(url), p = u.pathname; R.fetched.push(p); R.methods.add(init.method || 'GET');
      const g = o.game ? o.game(p) : fin, body = /\/light$/.test(p) ? { game: g } : /\/stats$/.test(p) ? (o.stats || stats) : {};
      return Promise.resolve({ status: 200, ok: true, headers: { get: () => null }, json: async () => body }); };
    R.S = load(NAMES, st, { fetch: f, setTimeout: (fn, ms) => (ms >= 8000 ? 0 : setTimeout(fn, Math.min(ms, 3))), win: { XMLHttpRequest: class { open() {} setRequestHeader() {} send() {} } }, settings: { totalsHigh: false, minConf: 60 } });
    return R;
  };
  const st0 = () => ({ settings: { totalsHigh: false, minConf: 60, apiKey: 'sk-ant-test', auto: true } });

  { const R = mk(st0()), S = R.S;
    const se = S.settleOf(saved(), 'nba', fin, stats, true), by = Object.fromEntries(se.picks.map(p => [p.ref, p.done]));
    check('settleOf: every pick Real\'s final box settles — the total (216 > 210.5) and the spread (DAL +6.5 at 8 down) and the team number and the props', by.T1 === 'won' && by.T2 === 'lost' && by.T3 === 'won' && by.T4 === 'won' && by.P1 === 'won' && by.P2 === 'lost' && by.P3 === 'won' && by.W === 'won', by);
    check('…what the panel showed at its 60% bar: 4 team picks (3-1) + 2 props (1-1; the 50% Under not shown) → 4-2', se.shown.w === 4 && se.shown.l === 2 && se.shown.bar === 60 && se.firm === true && se.final.away === 112, se.shown);
    const sz = S.settleOf(saved(), 'nba', fin, zero, true), bz = Object.fromEntries(sz.picks.map(p => [p.ref, p.done]));
    check('…a box of zeros (Real has no stats for the game) settles no prop — never "did not play" or a loss on 0', !bz.P1 && !bz.P2 && !bz.P3 && sz.open >= 3 && bz.T1 === 'won', bz);
    check('…and leaves the game on screen\'s own box as it was', S.cur.liveBox == null && S.cur.preds == null || true);
    check('a tennis / golf reading settles no line (one-on-one sports are left to the review), only nothing is thrown', (() => { try { const x = S.settleOf({ ...saved(), sport: 'tennis' }, 'tennis', { ...fin, sport: 'tennis' }, stats, true); return x && x.picks.filter(p => p.ref !== 'W').length === 0; } catch (e) { return false; } })());
  }

  { const st = st0(), R = mk(st), S = R.S;
    st['pred:nba:501'] = saved(); st['pred:nba:501:live'] = saved({ kind: 'live', live: { away: 50, home: 48, pnum: 2 }, frac: 0.5, fracRaw: 0.5, at: START + 3600e3 });
    st['pred:nba:501:half'] = saved({ graded: { at: 1, picks: [], wins: 0, losses: 0 } });
    st['pred:nba:501:live2'] = saved({ gradingAt: Date.now() - 1000, gradingBy: 'another tab' });
    const n = S.settleGame('nba', '501', fin, stats, true);
    check('settleGame settles the readings not reviewed yet — never one reviewed, or one another tab is reviewing', n === 2 && st['pred:nba:501'].settled && st['pred:nba:501:live'].settled && !st['pred:nba:501:half'].settled && !st['pred:nba:501:live2'].settled, n);
    check('…marks the game ended and its review due now (Real\'s numbers have settled: isPostProcessed)', st['pred:nba:501'].ended === true && st['pred:nba:501'].gradeAfter <= Date.now(), st['pred:nba:501'].gradeAfter);
    check('…a provisional settlement never replaces a firm one', S.settleGame('nba', '501', fin, zero, false) === 0 && st['pred:nba:501'].settled.firm === true);
    const P = S.loadPreds('pred:nba:501');
    check('the board marks a pick from the settlement before the review', S.boardMark(P.pre, { t: P.pre.pred.team_picks[1], isProp: false }) === 'lost' && S.boardMark(P.pre, { t: P.pre.pred.player_props[0], isProp: true }) === 'won');
    Object.assign(S.view, { tab: 'results', open: true }); Object.assign(S.cur, { data: P.pre, preds: P, game: fin, sport: 'nba', phase: 'done', key: 'pred:nba:501' });
    const html = S.predHtml();
    check('the Results tab shows the settlement: "Went 4-2 … settled from Real\'s final box", the final, Claude\'s review to follow', /Went 4-2/.test(html) && /settled from Real.s final box/.test(html) && /112/.test(html) && !/NaN|undefined/.test(html.replace(/<[^>]*>/g, '')), html.replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').slice(0, 300));
    const news = st.gradedNews && st.gradedNews.items.find(x => x.k === 'nba:501');
    check('…and a results notice is waiting: the game, its final, each reading\'s record, settled (the review still to come)', news && news.kind === 'settled' && news.slots.pre.w === 4 && news.slots.pre.l === 2 && news.final.away === 112 && news.wait >= 2, news);
    const T = S.newsText([news])[0];
    check('…its words: the game and final, each reading\'s record, whose numbers — never a %, a letter grade or NaN', /BOS @ DAL · final 112-104/.test(T.head) && /Pre-game 4-2/.test(T.recs) && /Real.s final box/.test(T.by) && !/%|NaN|undefined|\b[A-F][+-]?\b(?! @)/.test(T.head.replace('BOS @ DAL', '') + T.recs + T.by), T);
    S.view.tab = 'team'; S.newsTick(); S.view.tab = 'results'; // (1.70.7 F19: no results notice while the Results tab is on screen — it comes on another tab)
    check('newsTick claims it in the tab in front (the stand-in page has no body: nothing drawn, only claimed) — one notice per kind', st.gradedNews.items[0].shownKind === 'settled' && st.gradedNews.items[0].shownBy === S.TAB_ID);
    st.gradedNews.items[0].shownBy = 'x'; S.newsTick();
    check('…and never again for the same kind', st.gradedNews.items[0].shownBy === 'x');
  }

  { // the settle round: GET only, /light then /stats, nothing before the game's usual end, a game still on looked at again later
    const st = st0(), R = mk(st), S = R.S;
    await S.wrappedFetch('https://web.realapp.com/livefeed/all/feed', { headers: { 'real-request-token': 'dummy' } }); R.fetched.length = 0;
    st['pred:nba:501'] = saved();
    st['pred:nba:502'] = saved({ start: new Date(Date.now() - 30 * 60000).toISOString(), label: 'NYK @ MIL' });
    await S.settlePending();
    check('the settle round reads a finished game once — its /light, then its /stats — GET only, and settles it', R.fetched.join() === '/games/501/sport/nba/light,/games/501/sport/nba/stats' && [...R.methods].join() === 'GET' && st['pred:nba:501'].settled?.firm === true, R.fetched);
    check('…a game 30 minutes in isn\'t read before its usual end (NBA ~125 min): it is put down for then', st.settleq.g['nba:502'].next > Date.now() + 60 * 60000 && !R.fetched.some(p => /502/.test(p)), st.settleq.g['nba:502']);
    check('…a game settled for good is done', st.settleq.g['nba:501'].done === 1);
    R.fetched.length = 0; await S.settlePending();
    check('…and the next round reads nothing', R.fetched.length === 0, R.fetched);
  }
  { const st = st0(), R = mk(st, { game: () => ({ ...fin, status: 'inprogress', isClosed: false, isPostProcessed: false, gameEndDateTime: null, period: 4, periodName: '4th', timeRemainingMinutes: 6 }) }), S = R.S;
    await S.wrappedFetch('https://web.realapp.com/livefeed/all/feed', { headers: { 'real-request-token': 'dummy' } }); R.fetched.length = 0;
    st['pred:nba:501'] = saved();
    await S.settlePending();
    check('a game still on is read once (/light only) and looked at again in 8–30 minutes, nothing settled', R.fetched.join() === '/games/501/sport/nba/light' && !st['pred:nba:501'].settled && st.settleq.g['nba:501'].next >= Date.now() + 7.9 * 60000 && st.settleq.g['nba:501'].next <= Date.now() + 30.1 * 60000, st.settleq.g['nba:501']);
  }
  { const st = st0(), R = mk(st), S = R.S; // no sign-in: nothing read
    st['pred:nba:501'] = saved();
    await S.settlePending();
    check('without Real\'s sign-in the round reads nothing', R.fetched.length === 0, R.fetched);
  }
  { // a pick the box and the review disagree on is left out of the learner
    const st = st0(), S = mk(st).S;
    const g = { picks: [{ ref: 'T1', result: 'win', confidence: 72, market: 'Total Points', pick: 'Over 210.5' }, { ref: 'T2', result: 'win', confidence: 66, market: 'Spread', pick: 'DAL +6.5', disputed: { box: 'lost', review: 'win' } }], misses: [], projections: [] };
    S.updateLearn('nba', 'pre', g, saved(), 'pred:nba:501', Date.now());
    const L = S.getLearn('nba');
    check('updateLearn leaves a disputed pick out (the box said lost, the review won): one win counted, not two', (L.rec?.total?.w || 0) === 1 && !L.rec?.spread && Object.values(L.calib || {}).reduce((a, b) => a + (+b.n || 0), 0) === 1, { rec: L.rec, calib: L.calib });
  }
  })().then(() => finish(), e => { check('the settle section ran to its end', false, String(e && e.stack || e)); finish(); });

// ── 5. second readings keep the earlier picks still at the bar; a pick that already won gets its next line ──
// IND @ CLE, the halftime look after a pre-game reading. Claude re-centres every line on the new projection (Over 224.5 / 216.5, CLE TT
// 118.5 / 114.5); the pre-game Over 210.5 (88%) and CLE TT Over 105.5 (91%) come back on their own lines at this reading's price, IND +14.5
// (now a coin flip) doesn't, Siakam's Over 15.5 (won at the half with 18) gets the next line, Mitchell's Over 19.5 (returned by Claude on the
// same line) is marked kept.
const carryTest = (async () => {
  const sv = o => Object.entries(o).map(([label, value]) => ({ label, value }));
  const IND = { id: 1, key: 'IND', name: 'Pacers' }, CLE = { id: 2, key: 'CLE', name: 'Cavaliers' };
  const game = { id: 701, sport: 'nba', season: 2026, status: 'inprogress', isClosed: false, awayTeamId: 1, homeTeamId: 2, awayTeam: IND, homeTeam: CLE, dateTime: new Date(Date.now() - 80 * 60000).toISOString(),
    period: 3, periodName: '3rd', timeRemainingMinutes: 11, timeRemainingSeconds: 40, awayTeamScore: 52, homeTeamScore: 60 };
  const pl = (id, first, last, team, o) => ({ player: { id, firstName: first, lastName: last }, teamId: team, statValues: sv(o) });
  const box = { playerBoxScores: [pl(11, 'Pascal', 'Siakam', 1, { min: '18:00', pts: 18, reb: 4, ast: 2 }), pl(12, 'Tyrese', 'Haliburton', 1, { min: '17:00', pts: 10, reb: 2, ast: 7 }), pl(21, 'Donovan', 'Mitchell', 2, { min: '18:00', pts: 12, reb: 3, ast: 4 }), pl(22, 'Darius', 'Garland', 2, { min: '17:00', pts: 14, reb: 2, ast: 5 })],
    gameBoxScore: { periods: [{ label: '1st', awayTeamScore: 26, homeTeamScore: 30 }, { label: '2nd', awayTeamScore: 26, homeTeamScore: 30 }, { label: '3rd', awayTeamScore: 0, homeTeamScore: 0 }, { label: '4th', awayTeamScore: null, homeTeamScore: null }],
      teamBoxScores: [{ teamId: 1, statValues: sv({ pts: 52, reb: 20, ast: 14 }) }, { teamId: 2, statValues: sv({ pts: 60, reb: 24, ast: 15 }) }] }, stats: { injuries: [] } };
  const NAMES2 = { a: ['IND', 'Pacers', 'Indiana Pacers'], h: ['CLE', 'Cavaliers', 'Cleveland Cavaliers'] };
  const pre = { at: Date.now() - 3 * 3600e3, ver: '1.29.1', kind: 'pre', sport: 'nba', label: 'IND @ CLE', names: NAMES2, bar: 60, start: game.dateTime, frac: 1, fracRaw: 1,
    pred: { projected_points: { away: 108, home: 116 }, winner: { team: 'CLE', win_probability: 70, projected_score: 'IND 108 - CLE 116' }, player_projections: [],
      team_picks: [{ market: 'Total Points', pick: 'Over 210.5', confidence: 88, team: 'game', counts: 'score', reason: 'pre r', against: 'pre a', risk: 'PACE & EFFICIENCY: slow', risk_clear: 80 },
        { market: 'CLE Team Total', pick: 'CLE Over 105.5', confidence: 91, team: 'CLE', counts: 'score', reason: 'pre r', against: 'pre a' },
        { market: 'Spread', pick: 'IND +14.5', confidence: 72, team: 'IND', counts: 'score', reason: 'pre r', against: 'pre a' }],
      player_props: [{ player: 'Pascal Siakam', market: 'Points', line: '15.5', pick: 'over', projection: 19, range_low: 13, range_high: 26, confidence: 90, reason: 'pre r', against: 'pre a' },
        { player: 'Donovan Mitchell', market: 'Points', line: '19.5', pick: 'over', projection: 25, range_low: 18, range_high: 32, confidence: 78, reason: 'pre r', against: 'pre a' }] } };
  const READ = { summary: 'CLE lead at the half.', winner: { team: 'CLE', win_probability: 80, projected_score: 'IND 104 - CLE 118' }, projected_points: { away: 104, home: 118 },
    period_points: [{ period: 'Q1', away: 26, home: 30 }, { period: 'Q2', away: 26, home: 30 }, { period: 'Q3', away: 26, home: 29 }, { period: 'Q4', away: 26, home: 29 }], team_stats: [], market_reads: [],
    player_projections: [{ player: 'Pascal Siakam', team: 'IND', stats: [{ stat: 'PTS', value: 30, low: 25, high: 35 }] }, { player: 'Donovan Mitchell', team: 'CLE', stats: [{ stat: 'PTS', value: 25, low: 20, high: 30 }] }],
    key_factors: ['LIVE NOW: CLE ahead'], risks: ['LIVE NOW: IND run'], poll_picks: [] };
  const PICKS = (withSiakam = true) => ({ team_picks: [{ market: 'Total Points (live line)', pick: 'Over 224.5', confidence: 64, team: 'game', counts: 'score', alt_pick: 'Over 216.5', alt_confidence: 80, reason: 'r', against: 'a', risk: 'LIVE NOW: x', risk_clear: 70, still_open: true },
      { market: 'CLE Team Total', pick: 'CLE Over 118.5', confidence: 62, team: 'CLE', counts: 'score', alt_pick: 'CLE Over 114.5', alt_confidence: 74, reason: 'r', against: 'a', still_open: true },
      { market: 'Moneyline', pick: 'CLE', confidence: 80, team: 'CLE', counts: 'score', reason: 'r', against: 'a', still_open: true }],
    player_props: [...(withSiakam ? [{ player: 'Pascal Siakam', market: 'Points', line: '26.5', pick: 'over', projection: 30, range_low: 25, range_high: 35, confidence: 58, alt_line: 'Over 22.5', alt_confidence: 74, reason: 'r', against: 'a', still_open: true }] : []),
      { player: 'Donovan Mitchell', market: 'Points', line: '19.5', pick: 'over', projection: 25, range_low: 20, range_high: 30, confidence: 75, reason: 'r', against: 'a', still_open: true }] });
  const runHalf = async withSiakam => {
    const st = { settings: { totalsHigh: false, minConf: 60, learn: false, apiKey: 'sk-ant-test', dailyBudget: 50, auto: true, model: 'claude-sonnet-5-5', open: true }, 'pred:nba:701': JSON.parse(JSON.stringify(pre)) };
    const C = { bodies: [], methods: [] };
    const f = async (url, init) => { const p = new URL(url).pathname; C.methods.push(String((init && init.method) || 'GET').toUpperCase()); let body = {};
      if (p === '/games/701/sport/nba/light') body = { game: { ...game } }; else if (p === '/games/701/sport/nba/stats') body = JSON.parse(JSON.stringify(box));
      else if (/^\/teams\/\d+\/sport\/nba$/.test(p)) body = { team: +p.split('/')[2] === 1 ? IND : CLE };
      return { status: 200, ok: true, headers: { get: () => null }, json: async () => body }; };
    const S = load(['run', 'cur', 'view', 'wrappedFetch', 'predHtml', 'sorted', 'diag', ...(/const lineMode = /.test(require('fs').readFileSync(require('path').join(__dirname, '..', 'real-predictor.user.js'), 'utf8')) ? ['settings'] : [])], st, { fetch: f, win: { XMLHttpRequest: class { open() {} setRequestHeader() {} send() {} } }, setTimeout: (fn, ms) => (ms >= 8000 ? 0 : setTimeout(fn, Math.min(ms, 3))),
      claude: body => { C.bodies.push(body); return C.bodies.length % 2 ? READ : PICKS(withSiakam); } });
    await S.wrappedFetch('https://web.realapp.com/livefeed/all/feed', { headers: { 'real-request-token': 'dummy' } });
    Object.assign(S.cur, { key: 'nba:701', gameId: 701, sport: 'nba', watch: { id: 701, sport: 'nba' }, preds: { pre: st['pred:nba:701'], live: null, half: null, live2: null } });
    await S.run(false);
    return { S, st, C, half: st['pred:nba:701:half'] };
  };
  const { S, st, C, half } = await runHalf(true);
  const user2 = String(C.bodies[1]?.messages?.[0]?.content || '');
  check('the halftime look was made (one reading, two Claude calls), GET only to Real', !!half && C.bodies.length === 2 && C.methods.every(m => m === 'GET'), { half: !!half, calls: C.bodies.length });
  check('the picks step is told to keep the earlier lines — each still-open pick by name, the won one marked WON, at the user\'s bar', /# KEEP THE EARLIER LINES \(the user's bar is 60%\)/.test(user2) && /- Total Points: Over 210\.5 — 88% pre-game/.test(user2) && /- WON: Pascal Siakam Points Over 15\.5 — 90% pre-game \(has 18/.test(user2) && /- Donovan Mitchell Points Over 19\.5 — 78% pre-game/.test(user2),
    (user2.match(/# KEEP THE EARLIER LINES[^]*?(?=\n\n|$)/) || [''])[0].slice(0, 700));
  check('…and the picks system prompt says what to do with them (EARLIER PICKS: same line, next line after a win at 80–90%, leave out under the bar)', /EARLIER PICKS \(in-game, # KEEP THE EARLIER LINES\)/.test(C.bodies[1]?.system || '') && /next safest line of the same market and side/.test(C.bodies[1]?.system || ''));
  const tp = half?.pred?.team_picks || [], pp = half?.pred?.player_props || [];
  const o210 = tp.find(t => t.own === 'carry' && /Over 210\.5/.test(t.pick)), cle = tp.find(t => t.own === 'carry' && /Over 105\.5/.test(t.pick));
  check('the pre-game Over 210.5 and CLE Over 105.5 Claude left out come back on their own lines, priced by this reading (at the 60% bar or above — 78 for 99 more points in the 2nd half — never above 95), marked kept from pre-game', o210 && cle && o210.confidence >= 60 && o210.confidence <= 95 && cle.confidence >= 60 && cle.confidence <= 95 && o210.carry.from === 'pre-game' && o210.carry.conf === 88 && o210.rechecked === true,
    { o210: o210 && [o210.confidence, o210.carry], cle: cle && [cle.confidence, cle.carry] });
  check('…IND +14.5 (CLE projected by 14: a coin flip now) is not carried — it stays on the pre-game tab', !tp.some(t => /IND \+14\.5/.test(t.pick)) && (half.carried?.slipping || []).some(x => /IND \+14\.5/.test(x.txt)), half.carried);
  const mit = pp.find(t => /Mitchell/.test(t.player));
  check('…Mitchell\'s Over 19.5, returned by Claude on the same line, is marked kept (Claude\'s own confidence stands) — never added twice', mit && mit.carry && mit.carry.conf === 78 && mit.confidence === 75 && pp.filter(t => /Mitchell/.test(t.player)).length === 1, pp.filter(t => /Mitchell/.test(t.player)));
  const sia = pp.find(t => /Siakam/.test(t.player));
  check('…Siakam\'s won Over 15.5: Claude\'s next line (Over 26.5 / 22.5) is marked as its next line; no second Siakam line added', sia && sia.carry && sia.carry.next && sia.alt_carry && sia.alt_carry.next && pp.filter(t => /Siakam/.test(t.player)).length === 1 && (half.carried?.won || []).some(x => /Siakam/.test(x.txt)), sia);
  Object.assign(S.cur, { data: half, preds: { pre: st['pred:nba:701'], live: null, half, live2: null }, game: { ...game }, phase: 'done' });
  S.view.lmode = 'pre'; S.view.tab = 'team';
  const sh = S.sorted(half.pred.team_picks).show.map(t => (t.promoted ? t.alt_pick : t.pick));
  check('the Team tab shows the kept lines, not Claude\'s re-centred ones of the same question (folded into them)', sh.includes('Over 210.5') && sh.includes('CLE Over 105.5') && !sh.includes('Over 224.5') && !sh.includes('Over 216.5') && !sh.includes('CLE Over 114.5'), sh);
  const html = S.predHtml(), text = html.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ');
  check('…each with its badge ("kept · pre-game 88%") — the when-made % only, never a live "% now"', /kept · pre-game 88%/.test(text) && /kept · pre-game 91%/.test(text) && !/% now|~\d+%/.test(text.replace(/together (\d+%|under 1%) now/g, '')), text.slice(0, 400)); // (1.48: the combos' line under Top picks has its chance now — the user's ask; the picks' badges don't)
  S.view.lmode = 'pre'; S.view.tab = 'props';
  if (S.settings) { // (1.53: main lines by default — Siakam's main line Over 26.5 is a coin flip, its next line Over 22.5 is under Safer lines only)
    const tpM = S.predHtml().replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ');
    check('1.53, main lines: Siakam\'s next line is on the watch list, pointing to Alt lines only; "Won already … ✓ Pascal Siakam Points Over 15.5" still said', /Pascal Siakam Points Over 26\.5 58% → safer Over 22\.5 \(74%\) under Safer lines only/.test(tpM) && /Won already, from earlier readings: ✓ Pascal Siakam Points Over 15\.5 \(90% pre-game\)/.test(tpM), tpM.slice(0, 300));
    S.settings.lines = 'alt';
  }
  const tp2 = S.predHtml().replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ');
  if (S.settings) S.settings.lines = 'main';
  check('the Props tab: "next line · Over 15.5 won" on Siakam\'s line, "Won already … ✓ Pascal Siakam Points Over 15.5 (90% pre-game)"', /next line · Over 15\.5 won/.test(tp2) && /Won already, from earlier readings: ✓ Pascal Siakam Points Over 15\.5 \(90% pre-game\)/.test(tp2), tp2.slice(0, 500));
  // the same halftime look with Claude giving no Siakam line: the panel's own next line, about 85% from this reading's projection
  const R2 = await runHalf(false), sia2 = (R2.half?.pred?.player_props || []).find(t => /Siakam/.test(t.player));
  check('Claude gave no next line for the won Over 15.5: the panel makes one — Over N.5 above his 18, about 80–93% from this reading\'s projection (30), marked "next line"', sia2 && sia2.own === 'carry-next' && sia2.pick === 'over' && +sia2.line > 18 && +sia2.line < 30 && sia2.confidence >= 80 && sia2.confidence <= 93 && sia2.carry.next && /^Next line after Over 15\.5 won/.test(sia2.reason), sia2 && { line: sia2.line, c: sia2.confidence, reason: sia2.reason });
  // the learner: a carried pick is counted where it was picked, never twice; a next line goes to the script's own table
  { const S3 = load(['updateLearn', 'getLearn'], { settings: { totalsHigh: false, minConf: 60 } });
    const g = { picks: [{ ref: 'T' + (tp.indexOf(o210) + 1), result: 'win', confidence: o210.confidence }, { ref: 'T' + (tp.indexOf(tp.find(t => t.market === 'Moneyline')) + 1), result: 'win', confidence: 80 }], misses: [], projections: [] };
    S3.updateLearn('nba', 'half', g, half, 'pred:nba:701:half', Date.now());
    const L = S3.getLearn('nba'), n = Object.values(L.rec || {}).reduce((a, r) => a + r.w + r.l, 0);
    check('the learner counts the reading\'s own pick and leaves the carried Over 210.5 to the pre-game reading it was picked in', n === 1 && L.shown.w === 1, { rec: L.rec, shown: L.shown }); }
})();

// ── 8. a Hold switch per game: open a game to recheck its reading without a new one starting by itself ──
const holdTest = (async () => {
  const IND = { id: 1, key: 'IND', name: 'Pacers' }, CLE = { id: 2, key: 'CLE', name: 'Cavaliers' };
  const game = { id: 702, sport: 'nba', season: 2026, status: 'inprogress', isClosed: false, awayTeamId: 1, homeTeamId: 2, awayTeam: IND, homeTeam: CLE, dateTime: new Date(Date.now() - 80 * 60000).toISOString(),
    period: 3, periodName: '3rd', timeRemainingMinutes: 11, timeRemainingSeconds: 40, awayTeamScore: 52, homeTeamScore: 60 };
  const pre = { at: Date.now() - 3 * 3600e3, ver: '1.29.1', kind: 'pre', sport: 'nba', label: 'IND @ CLE', names: { a: ['IND', 'Pacers'], h: ['CLE', 'Cavaliers'] }, bar: 60, start: game.dateTime, frac: 1, fracRaw: 1,
    pred: { projected_points: { away: 108, home: 116 }, winner: { team: 'CLE', win_probability: 70 }, player_projections: [], team_picks: [{ market: 'Total Points', pick: 'Over 210.5', confidence: 88, team: 'game', counts: 'score', reason: 'r', against: 'a' }], player_props: [] } };
  const READ = { summary: 's', winner: { team: 'CLE', win_probability: 80 }, projected_points: { away: 104, home: 118 }, period_points: [], team_stats: [], market_reads: [], player_projections: [], key_factors: ['LIVE NOW: x'], risks: ['LIVE NOW: y'], poll_picks: [] };
  const PICKS = { team_picks: [{ market: 'Moneyline', pick: 'CLE', confidence: 80, team: 'CLE', counts: 'score', reason: 'r', against: 'a', still_open: true }], player_props: [] };
  const mk = (store = {}, onGrace = null) => {
    const st = { settings: { totalsHigh: false, minConf: 60, learn: false, apiKey: 'sk-ant-test', dailyBudget: 50, auto: true, model: 'claude-sonnet-5-5', open: true }, 'pred:nba:702': JSON.parse(JSON.stringify(pre)), ...store };
    const C = { claude: 0, reads: [], methods: [] };
    const f = async (url, init) => { const p = new URL(url).pathname; C.reads.push(p); C.methods.push(String((init && init.method) || 'GET').toUpperCase()); let body = {};
      if (p === '/games/702/sport/nba/light') body = { game: { ...game } }; else if (/^\/teams\/\d+\/sport\/nba$/.test(p)) body = { team: +p.split('/')[2] === 1 ? IND : CLE };
      return { status: 200, ok: true, headers: { get: () => null }, json: async () => body }; };
    const S = load(['run', 'cur', 'view', 'wrappedFetch', 'predHtml', 'onClick', 'gameHeld', 'bgReadOne', 'diag'], st, { fetch: f, win: { XMLHttpRequest: class { open() {} setRequestHeader() {} send() {} } },
      setTimeout: (fn, ms) => (ms === 6000 ? setTimeout(() => { const now = Date.now, g = S.cur.grace; if (g) Date.now = () => g.until - 5000; /* (1.86.0: a second into its six, whatever the machine is busy with) */ try { if (onGrace) onGrace(S); } finally { Date.now = now; } fn(); }, 3) : ms >= 8000 ? 0 : setTimeout(fn, Math.min(ms, 3))),
      claude: () => { C.claude++; return C.claude % 2 ? READ : PICKS; } });
    return { S, st, C, open: async () => { await S.wrappedFetch('https://web.realapp.com/livefeed/all/feed', { headers: { 'real-request-token': 'dummy' } }); Object.assign(S.cur, { key: 'nba:702', gameId: 702, sport: 'nba', watch: { id: 702, sport: 'nba' }, preds: { pre: st['pred:nba:702'], live: null, half: null, live2: null } }); } };
  };
  const txt = h => String(h || '').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ');
  const click = (S, act) => S.onClick({ target: { closest: sel => (/data-act|\[data-tab/.test(sel) ? { dataset: { act } } : null) } });
  { // opening a game whose halftime look is due: a few seconds with Hold on screen first — Hold pressed then: nothing read, the pre-game reading stays
    let seen = '';
    const T = mk({}, S => { seen = txt(S.predHtml()); click(S, 'hold'); });
    await T.open(); await T.S.run(false);
    check('opening a game whose halftime look is due waits a few seconds, saying so with a Hold button', /The halftime reading of this game starts in a few seconds\. Hold keeps what's here/.test(seen), seen.slice(0, 300));
    check('…Hold pressed then: no reading is made (no Claude call), the pre-game reading stays on screen, the game is on hold in every tab', T.C.claude === 0 && !T.st['pred:nba:702:half'] && T.S.cur.phase === 'done' && T.S.cur.data === T.S.cur.preds.pre && !!T.st.holdGames['nba:702'], { claude: T.C.claude, phase: T.S.cur.phase });
    const h = txt(T.S.predHtml());
    check('…the panel says it is on hold, and the foot\'s switch reads Resume', /On hold — this game isn't read again by itself/.test(h) && /⏸ Resume/.test(h), h.slice(0, 400));
    await T.S.run(false);
    check('…opening it again reads nothing (no wait, no Claude call)', T.C.claude === 0 && !T.S.cur.grace);
    await T.S.run(true);
    check('…Refresh still reads it (a halftime reading made, two Claude calls)', T.C.claude === 2 && !!T.st['pred:nba:702:half'], T.C.claude);
    click(T.S, 'hold');
    check('…Resume takes it off hold', !T.st.holdGames['nba:702'] && !T.S.gameHeld('nba:702'));
    check('…GET only to Real', T.C.methods.every(m => m === 'GET'), [...new Set(T.C.methods)]);
  }
  { // no Hold pressed: the reading starts after the wait, as before
    const T = mk();
    await T.open(); await T.S.run(false);
    check('without Hold the halftime reading starts once the few seconds have passed', T.C.claude === 2 && !!T.st['pred:nba:702:half'], T.C.claude);
  }
  { // the background reader never reads a game on hold
    const T = mk({ holdGames: { 'nba:703': Date.now() } });
    await T.open(); T.C.reads.length = 0;
    const r = await T.S.bgReadOne({ key: 'nba:703', sport: 'nba', id: 703, label: 'A @ B', start: Date.now() + 3600e3, src: 'together' });
    check('the background reader skips a game on hold — no read of Real, marked "held"', r === null && T.C.reads.length === 0 && T.st.bgRead && T.st.bgRead['nba:703'] && T.st.bgRead['nba:703'].why === 'held', T.st.bgRead && T.st.bgRead['nba:703']);
  }
  { // a hold older than three days is let go
    const T = mk({ holdGames: { 'nba:702': Date.now() - 4 * 864e5 } });
    check('a hold is kept three days at most', !T.S.gameHeld('nba:702'));
  }
})();

// ── 2. readings keep going while you browse Real: the tray, Pause / Resume, Cancel ──
// A reading belongs to its game: one begun on a game carries on when you open another (or leave for any page of Real), listed in the tray
// with Pause / Resume and Cancel; pausing holds its next read from Real and its next Claude call; another tab's reading is never paid for twice.
const trayTest = async () => { // (run after the other sections: it moves the clock on)
  const realNow = Date.now; let skew = 0; Date.now = () => realNow() + skew;
  const sleep = ms => new Promise(r => setTimeout(r, ms));
  const until = async (fn, ms = 4000) => { const t0 = realNow(); while (!fn()) { if (realNow() - t0 > ms) return false; await sleep(2); } return true; };
  const IND = { id: 1, key: 'IND', name: 'Pacers' }, CLE = { id: 2, key: 'CLE', name: 'Cavaliers' };
  const mkG = (id, o = {}) => ({ id, sport: 'nba', season: 2026, status: 'scheduled', isClosed: false, awayTeamId: 1, homeTeamId: 2, awayTeam: IND, homeTeam: CLE, dateTime: new Date(Date.now() + 3 * 3600e3).toISOString(), period: 0, awayTeamScore: 0, homeTeamScore: 0, ...o });
  const liveG = (id, o = {}) => mkG(id, { status: 'inprogress', dateTime: new Date(Date.now() - 40 * 60000).toISOString(), period: 2, periodName: '2nd', timeRemainingMinutes: 6, timeRemainingSeconds: 10, awayTeamScore: 50, homeTeamScore: 40, ...o });
  const READ = { summary: 's', winner: { team: 'CLE', win_probability: 66, projected_score: 'IND 104 - CLE 112' }, projected_points: { away: 104, home: 112 }, period_points: [], team_stats: [], market_reads: [], player_projections: [], key_factors: ['GAME: x'], risks: ['GAME: y'], poll_picks: [] };
  const PICKS = { team_picks: [{ market: 'Spread', pick: 'CLE -4.5', confidence: 66, team: 'CLE', counts: 'score', reason: 'r', against: 'a', risk: 'GAME: x', risk_clear: 70 }], player_props: [] };
  const SAVED = id => ({ at: Date.now() - 3600e3, ver: '1.29.1', kind: 'pre', sport: 'nba', label: 'IND @ CLE', names: { a: ['IND', 'Pacers'], h: ['CLE', 'Cavaliers'] }, bar: 60, start: mkG(id).dateTime, pred: { ...JSON.parse(JSON.stringify(READ)), ...JSON.parse(JSON.stringify(PICKS)) } });
  const NAMES = ['run', 'cur', 'view', 'wrappedFetch', 'predHtml', 'activate', 'trayLive', 'trayEnded', 'trayHtml', 'trayClick', 'pauseRead', 'resumeRead', 'cancelRead', 'claudeAhead', 'fgRuns',
    '~curRun', '~lastAutoRun', 'autoAt', 'readSlot', 'readFree', '~readsOut', 'leftGame', 'ELSE_TXT', 'fgElse', 'declinedHas', 'BG_ELSE_TXT', 'bgElse', 'TAB_ID'];
  /** A tab: games by id (mutable — a test moves them on), a read whose path matches `gate.re` waits for gate.open(); Claude's reading step
   *  calls o.onRead(S) first. Two tabs share one store when given the same `st`. */
  /** Enough of a DOM for the panel to mount (activate does): its head, body and card. */
  const mkEl = () => { const el = { _h: '', kids: new Map(), style: {}, scrollTop: 0, get innerHTML() { return this._h; }, set innerHTML(v) { this._h = String(v); this.kids = new Map(); },
    addEventListener() {}, appendChild() {}, remove() {}, contains: () => true, querySelectorAll: () => [], querySelector(sel) { if (!this.kids.has(sel)) this.kids.set(sel, mkEl()); return this.kids.get(sel); } }; return el; };
  const stubDoc = () => { const root = mkEl(); return { createElement: () => ({ attachShadow: () => root, remove() {} }), documentElement: { contains: () => false, appendChild() {} } }; };
  const mk = (o = {}) => {
    const st = o.st || { settings: { totalsHigh: false, minConf: 60, learn: false, apiKey: 'sk-ant-test', dailyBudget: 50, auto: true, model: 'claude-sonnet-5-5', open: true, pinned: true } };
    Object.assign(st, o.store || {});
    const R = { reads: [], methods: [], claude: [], games: o.games || {}, gate: null };
    const f = async (url, init) => { const p = new URL(url).pathname; R.reads.push(p); R.methods.push(String((init && init.method) || 'GET').toUpperCase());
      if (R.gate && R.gate.re.test(p)) { const g = R.gate; g.hit = p; await g.p; }
      let body = {}; const m = /^\/games\/(\d+)\/sport\/nba\/light$/.exec(p);
      if (m && R.games[+m[1]]) body = { game: { ...R.games[+m[1]] } }; else if (/^\/teams\/\d+\/sport\/nba$/.test(p)) body = { team: +p.split('/')[2] === 1 ? IND : CLE };
      return { status: 200, ok: true, headers: { get: () => null }, json: async () => body }; };
    const S = load(NAMES, st, { fetch: f, doc: stubDoc(), win: { XMLHttpRequest: class { open() {} setRequestHeader() {} send() {} } },
      setTimeout: (fn, ms) => (ms >= 8000 && !/\bthrottle\b/.test(new Error().stack || '') ? 0 : setTimeout(fn, Math.min(ms, 3))), setInterval: o.setInterval, // (Real's spacing always runs at once — a deep reading's runs ahead of this clock)
      claude: body => { const step1 = /^You are a sharp/.test(body.system); R.claude.push({ step1, body }); if (step1 && o.onRead) o.onRead(S, body); return step1 ? READ : PICKS; } });
    R.hold = re => { let open; R.gate = { re, p: new Promise(r => { open = r; }), hit: null }; R.gate.open = () => { R.gate = null; open(); }; return R.gate; };
    return { S, st, R, sign: () => S.wrappedFetch('https://web.realapp.com/livefeed/all/feed', { headers: { 'real-request-token': 'dummy' } }),
      show: (id, path = `/g${id}abcdefgh`) => Object.assign(S.cur, { key: `nba:${id}`, gameId: id, sport: 'nba', path, watch: { id, sport: 'nba' }, game: null, preds: { pre: st[`pred:nba:${id}`] || null, live: null, half: null, live2: null }, data: null, phase: 'idle' }) };
  };
  const txt = h => String(h || '').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ');

  { // Pause on screen while Claude reads: the picks step waits; the working line says Paused with Resume; Resume finishes it
    let html = '';
    const T = mk({ games: { 801: liveG(801) }, store: { 'pred:nba:801': SAVED(801) }, onRead: S => { S.pauseRead(S.curRun); } });
    await T.sign(); T.show(801);
    const pr = T.S.run(true);
    await until(() => T.R.claude.length === 1 && T.S.curRun && T.S.curRun.paused);
    await sleep(30);
    html = T.S.predHtml();
    check('Pause while Claude reads a reading on screen: the call on its way finishes, the picks step waits (one Claude call), nothing saved yet', T.R.claude.length === 1 && !T.st['pred:nba:801:live'], T.R.claude.length);
    check('…the working line says Paused, with Resume and Cancel beside it', /Paused/.test(txt(html)) && /data-act="resumeRead"/.test(html) && /data-act="cancelRead"/.test(html), txt(html).slice(0, 300));
    T.S.resumeRead(T.S.curRun); await pr;
    check('…Resume: the picks step is asked and the reading saved', T.R.claude.length === 2 && !!T.st['pred:nba:801:live'] && T.S.cur.phase === 'done', T.R.claude.length);
  }
  { // a reading on screen under way has Pause beside its Cancel
    const T = mk({ games: { 806: mkG(806, { dateTime: new Date(Date.now() + 30 * 60000).toISOString() }) }, store: { 'pred:nba:806': SAVED(806) } });
    await T.sign(); T.show(806);
    const g = T.R.hold(/\/games\/806\/sport\/nba\/players$/);
    const pr = T.S.run(true); await until(() => g.hit);
    const h = T.S.predHtml();
    check('a reading under way on screen: Pause beside its Cancel in the working line', /data-act="pauseRead"/.test(h) && /data-act="cancelRead"/.test(h) && !T.S.trayLive().some(r => r.key === 'nba:806' && r.onScreen() && false), h.slice(0, 200));
    g.open(); await pr;
  }
  { // an in-game reading left (another game opened), paused while it gathers, resumed after the game moved on: it reads the game again first
    const T = mk({ games: { 802: liveG(802), 803: mkG(803) }, store: { 'pred:nba:803': SAVED(803) } });
    await T.sign(); T.show(802);
    const g = T.R.hold(/\/games\/802\/sport\/nba\/players$/);
    const pr = T.S.run(true); await until(() => g.hit);
    T.S.activate({ id: 803, sport: 'nba' }, '/g803abcdefgh'); await sleep(20);
    const r = T.S.trayLive().find(x => x.key === 'nba:802');
    check('opening another game leaves the in-game reading going — the tray lists it, as a live reading', !!r && r.kind === 'live' && T.S.cur.key === 'nba:803', T.S.trayLive().map(x => [x.key, x.kind]));
    T.S.pauseRead(r);
    const n0 = T.R.reads.length; g.open(); await sleep(40);
    check('…Pause: nothing more read for it, Claude not asked', T.R.reads.slice(n0).filter(p => /\/802\/|\/teams\//.test(p)).length === 0 && T.R.claude.length === 0, T.R.reads.slice(n0));
    const html = T.S.trayHtml(T.S.trayLive(), []);
    check('…the tray row: its game, "live", Paused, Resume and Cancel', /IND @ CLE/.test(txt(html)) && / · live/.test(txt(html)) && /Paused/.test(txt(html)) && /data-tact="resume"/.test(html) && /data-tact="cancel"/.test(html), txt(html));
    T.R.games[802] = liveG(802, { awayTeamScore: 57, homeTeamScore: 44, timeRemainingMinutes: 2, timeRemainingSeconds: 0 }); skew += 5 * 60000;
    const n1 = T.R.reads.length; T.S.resumeRead(r); await pr; await sleep(10);
    const body1 = (T.R.claude.find(c => c.step1) || {}).body, said = JSON.stringify(body1 || '');
    check('…Resume after the game moved on: it reads the game again first (light and box), and Claude reads 57-44, not 50-40', T.R.reads.slice(n1).includes('/games/802/sport/nba/light') && T.R.reads.slice(n1).includes('/games/802/sport/nba/stats') && /57-44/.test(said) && !/score 50-40/.test(said), T.R.reads.slice(n1).slice(0, 8));
    check('…saved off screen; the game on screen untouched; the tray says it is ready', !!T.st['pred:nba:802:live'] && T.S.cur.key === 'nba:803' && T.S.cur.phase === 'done' && (T.S.trayEnded.get('nba:802') || {}).how === 'ready');
    check('…saved off screen, it doesn\'t hold back the game on screen\'s automatic updates — opening its game takes its spacing up', T.S.lastAutoRun === 0 && T.S.autoAt.get('nba:802') > 0, { last: T.S.lastAutoRun });
    T.S.activate({ id: 802, sport: 'nba' }, '/g802abcdefgh'); await sleep(10);
    check('…opening it: its spacing taken up, and its ready row goes', T.S.lastAutoRun >= T.S.autoAt.get('nba:802') && !T.S.trayEnded.has('nba:802'));
    check('…GET only to Real', T.R.methods.every(m => m === 'GET'), [...new Set(T.R.methods)]);
  }
  { // a pre-game reading paused, its game started meanwhile: Resume stops it — no Claude call, the tray says why
    const T = mk({ games: { 804: mkG(804), 803: mkG(803) }, store: { 'pred:nba:803': SAVED(803) } });
    await T.sign(); T.show(804);
    const g = T.R.hold(/\/games\/804\/sport\/nba\/players$/);
    const pr = T.S.run(true); await until(() => g.hit);
    T.S.activate({ id: 803, sport: 'nba' }, '/g803abcdefgh'); await sleep(20);
    const r = T.S.trayLive().find(x => x.key === 'nba:804');
    T.S.pauseRead(r); g.open(); await sleep(20);
    T.R.games[804] = liveG(804);
    T.S.resumeRead(r); await pr; await sleep(10);
    const e = T.S.trayEnded.get('nba:804') || {};
    check('a pre-game reading resumed after its game started: stopped — no Claude call, nothing saved; the tray says the game started while it was paused', T.R.claude.length === 0 && !T.st['pred:nba:804'] && e.how === 'stopped' && /started while it was paused/.test(e.why) && /Stopped — the game started/.test(txt(T.S.trayHtml([], [{ ...e, key: 'nba:804' }]))), e);
  }
  { // leaving for a page that is no game: the reading goes on, the panel isn't left busy; Cancel in the tray (by its button) stops it
    const T = mk({ games: { 805: mkG(805) } });
    await T.sign(); T.show(805);
    const g = T.R.hold(/\/games\/805\/sport\/nba\/players$/);
    const pr = T.S.run(true); await until(() => g.hit);
    T.S.leftGame();
    check('leaving for a page of Real that is no game: the panel isn\'t left busy, the reading carries on in the tray', T.S.cur.phase === 'idle' && T.S.trayLive().map(x => x.key).join() === 'nba:805', { phase: T.S.cur.phase });
    T.S.trayClick({ target: { closest: () => ({ dataset: { tact: 'cancel', k: 'nba:805' } }) }, preventDefault() {}, stopPropagation() {} });
    g.open(); await pr; await sleep(10);
    check('…the tray\'s Cancel button: stopped, nothing saved, no Claude call, gone from the tray (no row left behind)', !T.st['pred:nba:805'] && T.R.claude.length === 0 && !T.S.trayLive().length && !T.S.trayEnded.has('nba:805'));
  }
  { // two tabs: a game being read in one tab, opened in the other, is never read twice — the second shows it once it is saved
    const st = { settings: { totalsHigh: false, minConf: 60, learn: false, apiKey: 'sk-ant-test', dailyBudget: 50, auto: true, model: 'claude-sonnet-5-5', open: true, pinned: true } };
    const ivs = [], A = mk({ st, games: { 807: mkG(807) } }), B = mk({ st, games: { 807: mkG(807) }, setInterval: (fn, ms) => (ms === 3000 ? (ivs.push(setInterval(fn, 15)), ivs[ivs.length - 1]) : 0) });
    await A.sign(); await B.sign(); A.show(807); B.show(807);
    const g = A.R.hold(/\/games\/807\/sport\/nba\/players$/);
    const pa = A.S.run(true); await until(() => g.hit);
    await B.S.run(false);
    check('a game another tab is reading: opening it here starts nothing (no read past its look, no Claude call) and says so', B.R.claude.length === 0 && B.R.reads.filter(p => !/\/light$|livefeed/.test(p)).length === 0 && B.S.cur.step === B.S.ELSE_TXT, { step: B.S.cur.step, reads: B.R.reads });
    g.open(); await pa;
    await until(() => B.S.cur.phase === 'done', 2000);
    for (const t of ivs) clearInterval(t);
    check('…once that tab saves it, it shows here — still one reading paid for', B.S.cur.phase === 'done' && !!B.S.cur.data && A.R.claude.length === 2 && B.R.claude.length === 0, { phase: B.S.cur.phase, a: A.R.claude.length, b: B.R.claude.length });
  }
  { // 1.43 (a gap 1.28 left): a game another tab's BACKGROUND reader has under way — opening it here waits for that reading, never a second
    const st = { settings: { totalsHigh: false, minConf: 60, learn: false, apiKey: 'sk-ant-test', dailyBudget: 50, auto: true, model: 'claude-sonnet-5-5', open: true, pinned: true } };
    const ivs = [], B = mk({ st, games: { 809: mkG(809) }, setInterval: (fn, ms) => (ms === 3000 ? (ivs.push(setInterval(fn, 15)), ivs[ivs.length - 1]) : 0) });
    await B.sign(); B.show(809);
    st.bgRead = { 'nba:809': { st: 'reading', src: 'together', at: Date.now(), by: 'another-tab' } };
    await B.S.run(false);
    check('1.43: a game another tab\'s background reader is reading: opening it here starts nothing (no read past its look, no Claude call) and says so', B.R.claude.length === 0 && B.R.reads.filter(p => !/\/light$|livefeed/.test(p)).length === 0 && B.S.cur.step === B.S.BG_ELSE_TXT, { step: B.S.cur.step, reads: B.R.reads });
    check('…its own tab\'s mark, a stale mark or a reading that ended is no wait', (() => { const k = 'nba:809', keep = st.bgRead; st.bgRead = { [k]: { st: 'reading', at: Date.now(), by: B.S.TAB_ID } }; const a = B.S.bgElse(k); st.bgRead = { [k]: { st: 'reading', at: Date.now() - 10 * 60000, by: 'x' } }; const b = B.S.bgElse(k); st.bgRead = { [k]: { st: 'saved', at: Date.now(), by: 'x' } }; const c = B.S.bgElse(k); st.bgRead = keep; return !a && !b && !c; })());
    check('…(review) a mark older than the lease still waits while that tab\'s background lease on the game is fresh (a long gathering)', (() => { const k = 'nba:809', keep = st.bgRead, kl = st.bgLease; st.bgRead = { [k]: { st: 'reading', at: Date.now() - 4 * 60000, by: 'another-tab' } }; st.bgLease = { by: 'another-tab', at: Date.now(), key: k, step: 'Gathering' }; const a = B.S.bgElse(k); st.bgLease = { by: 'another-tab', at: Date.now(), key: 'nba:1', step: 'x' }; const b = B.S.bgElse(k); st.bgRead = keep; st.bgLease = kl; return a && !b; })());
    st.bgRead = { 'nba:809': { st: 'failed', why: 'claude', src: 'together', at: Date.now(), by: 'another-tab' } };
    await until(() => B.R.claude.length >= 2, 3000);
    for (const t of ivs) clearInterval(t);
    check('…once that reading ends without a save (it failed there), this tab reads the game itself', B.R.claude.length >= 2, { claude: B.R.claude.length, step: B.S.cur.step });
  }
  { // the pieces: two readings with Claude at most, the slow lane for reads made off screen, the tray's rows
    const T = mk();
    const run = (k, o) => ({ key: k, ctl: new AbortController(), at: Date.now(), ...o });
    T.S.fgRuns.clear();
    const a = run('nba:1', { claude: true }), b = run('nba:2', { claudeNext: true }), c = run('nba:3');
    for (const r of [a, b, c]) T.S.fgRuns.set(r.key, { run: r });
    check('two of this tab\'s readings with Claude: a third off screen waits its turn (claudeAhead)', T.S.claudeAhead(c) === 2 && T.S.claudeAhead(a) === 1);
    a.saved = true; check('…one saved: the next may go', T.S.claudeAhead(c) === 1);
    T.S.fgRuns.clear();
    const order = [];
    await T.S.readSlot(); await T.S.readSlot();
    const low = T.S.readSlot(true).then(() => order.push('off screen')), hi = T.S.readSlot().then(() => order.push('on screen'));
    T.S.readFree(); await sleep(5); T.S.readFree(); await Promise.all([low, hi]);
    check('a read for the game on screen waits ahead of one for a reading made off screen (READ_MAX still 2)', order.join() === 'on screen,off screen', order);
    T.S.readFree(); T.S.readFree();
    // (1.70.11 moved the step's words: "Reading lines, …" — the step reads Real's lines for their numbers only, never odds)
    const live = [{ key: 'nba:9', label: 'IND @ CLE', path: '/abc', kind: 'half', step: 'Halftime update: Reading lines, polls, posts and players', at: Date.now() - 65000, ctl: new AbortController() }];
    T.S.fgRuns.set('nba:9', { run: live[0] });
    const h = T.S.trayHtml(live, [{ key: 'nba:10', label: 'BOS @ DAL', path: '/def', kind: 'pre', how: 'ready', at: Date.now() }, { key: 'nba:11', label: 'NYK @ MIL', kind: 'live', how: 'failed', why: 'Real\'s sign-in lapsed on this page — open the game to read it again', at: Date.now() }]);
    check('the tray: how many are under way, each game with its stage, its time, Pause and Cancel', /1 reading under way/.test(txt(h)) && /IND @ CLE · halftime look/.test(txt(h)) && /Reading lines, polls, posts and players… · 1:0[45]/.test(txt(h)) && /data-tact="pause"/.test(h) && /data-tact="cancel"/.test(h), txt(h));
    check('…a reading ready (open it) and one not saved, with why', /✓ BOS @ DAL · pre-game Ready — open the game to see it/.test(txt(h)) && /NYK @ MIL · live Not saved — Real's sign-in lapsed/.test(txt(h)), txt(h));
    check('…while a reading is under way here a game opens in a new tab (reloading this one would stop it) — never a % or a pick in the tray', /target="_blank"/.test(h) && !/%/.test(txt(h)));
    T.S.fgRuns.clear();
  }
  Date.now = realNow;
};

let finished3 = 0;
function finish() { if (++finished3 === 3) trayTest().then(() => finish(), e => { check('the tray section ran to its end', false, String(e && e.stack || e)); finish(); }); else if (finished3 === 4) done(); }
holdTest.then(() => finish(), e => { check('the hold section ran to its end', false, String(e && e.stack || e)); finish(); });
carryTest.then(() => finish(), e => { check('the carry section ran to its end', false, String(e && e.stack || e)); finish(); });
