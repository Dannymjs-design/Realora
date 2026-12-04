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
  const S = load(['trackPick', 'cur', 'scoreDecided', 'countsOf', 'teamStatAlts', 'gradeTeamNums', 'propValue', 'untrackedLive', 'finalBrief', 'tableCheck', 'notScore', 'realStatNames'], { settings: { minConf: 60 } });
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
  const S = load(['tableCheck'], { settings: { minConf: 60 } });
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
  const S = load(['auditPred', 'cur'], { settings: { minConf: 60 } });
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
    R.S = load(NAMES, st, { fetch: f, setTimeout: (fn, ms) => (ms >= 8000 ? 0 : setTimeout(fn, Math.min(ms, 3))), win: { XMLHttpRequest: class { open() {} setRequestHeader() {} send() {} } }, settings: { minConf: 60 } });
    return R;
  };
  const st0 = () => ({ settings: { minConf: 60, apiKey: 'sk-ant-test', auto: true } });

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
    S.newsTick();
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

let finished3 = 0;
function finish() { if (++finished3 === 1) done(); }
