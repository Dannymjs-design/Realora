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

done();
