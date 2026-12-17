// 1.26.1 — from the RMA @ RSO report:
//  - five soccer team numbers (RSO / RMA shots on target, RSO corners, total corners, total cards) were logged as "Pick the live tracker
//    can't read" right after a live reading: the problem log's look at the fresh reading ran before the panel's live boxes were filled. It
//    now prices them with this game's own box, as the made-at pricing does — they read fine;
//  - a review of a pre-game reading named IS IT SUSTAINABLE (a part only an in-game reading has) as what would have warned, and the learner
//    counted it as a reading to build: a part that exists is "would have warned".
const { load, check, done } = require('./_script');
const sv = o => Object.entries(o).map(([label, value]) => ({ label, value }));

(async () => {
  const S = load(['auditPred', 'diag', 'cur', 'noteFix'], { settings: { totalsHigh: false, minConf: 60 } });
  const names = { a: ['RMA', 'Real Madrid', 'Madrid'], h: ['RSO', 'Real Sociedad', 'Donostia-San Sebastián, Gipuzkoa'] };
  const game = { id: 1, sport: 'soccer', status: 'inprogress', awayTeamId: 10, homeTeamId: 20, awayTeam: { key: 'RMA', name: 'Real Madrid' }, homeTeam: { key: 'RSO', name: 'Real Sociedad' }, period: 1, timeRemainingMinutes: 39, timeRemainingSeconds: 0, awayTeamScore: 0, homeTeamScore: 0 };
  const stats = { gameBoxScore: { periods: [], teamBoxScores: [{ teamId: 10, statValues: sv({ pos: 61, goal: 0, xG: 0.8, sot: 3, chance: 7, cor: 3, yellow: 1, red: 0 }) }, { teamId: 20, statValues: sv({ pos: 39, goal: 0, xG: 0.3, sot: 1, chance: 3, cor: 2, yellow: 0, red: 0 }) }] }, playerBoxScores: [] };
  const T = (market, pick, confidence) => ({ market, pick, confidence, reason: 'r', against: 'a' });
  const rec = { at: Date.now(), sport: 'soccer', kind: 'live', names, bar: 60, frac: 0.57, fracRaw: 0.57, live: { away: 0, home: 0, period: '1st' },
    pred: { projected_points: { away: 1.6, home: 0.9 }, winner: { team: 'Real Madrid', win_probability: 58 }, period_points: [{ period: 'H1', away: 0.4, home: 0.2 }], team_stats: [], market_reads: [], player_props: [],
      team_picks: [T('RSO Shots on Target', 'Under 4.5', 78), T('Total Cards (own line)', 'Under 4.5', 76), T('RSO Corners', 'Under 4.5', 62), T('RMA Shots on Target', 'Over 4.5', 66), T('Total Corners (own line)', 'Over 8.5', 72)] } };
  Object.assign(S.cur, { liveBox: null, livePeriods: null, liveTeamBox: null, liveInjuries: null }); // (no live check has run yet on this game)
  S.auditPred(rec, { stats, extra: { pbp: { 1: {} } }, flow: {} }, game);
  const cant = Object.values(S.diag.items || {}).filter(x => /live tracker can't read/.test(x.kind));
  check('a fresh live reading: its team numbers (shots on target, corners, cards) are priced with this game\'s own box — none logged as a pick the live tracker can\'t read', cant.length === 0, cant.map(x => x.detail));
  check('…and the panel\'s own live boxes are left as they were (the next live check fills them)', S.cur.liveTeamBox === null && S.cur.liveBox === null);
  const L = { fix: { misses: 0, warned: {}, add: {}, v: 9 } };
  S.noteFix(L, { pick: 'ARMY turnovers under 12.5', reading: 'IS IT SUSTAINABLE', add: '' }, { sport: 'ncaam', names: { a: ['ARMY'], h: ['UMBC'] }, sections: ['GAME', 'PACE & EFFICIENCY'] });
  check('a pre-game miss that names IS IT SUSTAINABLE (a part only in-game readings have): "would have warned", not a reading to build', L.fix.warned['IS IT SUSTAINABLE']?.n === 1 && !L.fix.add['IS IT SUSTAINABLE'], L.fix);
  S.noteFix(L, { pick: 'x', reading: 'BENCH LAPSES', add: '' }, { sport: 'ncaam', names: { a: ['ARMY'], h: ['UMBC'] }, sections: ['GAME'] });
  check('…a reading that is neither in that briefing nor one the script has is still one to build', !!L.fix.add['BENCH LAPSES'], L.fix.add);
  { const f = (sport, reading) => { const L2 = { fix: { misses: 0, warned: {}, add: {}, v: 9 } }; S.noteFix(L2, { pick: 'x', reading, add: '' }, { sport, names: { a: ['AAA'], h: ['BBB'] }, sections: ['GAME'] }); return L2.fix.warned[reading] ? 'warned' : L2.fix.add[reading] ? 'add' : '-'; };
    const got = { nbaFoul: f('nba', 'FOUL TROUBLE RIGHT NOW'), nhlFoul: f('nhl', 'FOUL TROUBLE RIGHT NOW'), nhlModel: f('nhl', 'SCORING MODEL'), tennisMbm: f('tennis', 'MINUTE BY MINUTE'), soccerSpot: f('soccer', 'GAMES IN THE SAME SPOT') };
    check('…by sport (review of 1.26.1): FOUL TROUBLE RIGHT NOW is basketball\'s, the minute-by-minute parts the team sports\' — elsewhere a review naming them asks for something to build; SCORING MODEL is never taken for a live-only part (NHL has none)', JSON.stringify(got) === JSON.stringify({ nbaFoul: 'warned', nhlFoul: 'add', nhlModel: 'add', tennisMbm: 'add', soccerSpot: 'warned' }), got); }
  { const S2 = load(['auditPred', 'diag', 'cur'], { settings: { totalsHigh: false, minConf: 60 } });
    Object.assign(S2.cur, { liveBox: null, livePeriods: null, liveTeamBox: null, liveInjuries: null });
    S2.auditPred(rec, { stats: { gameBoxScore: { periods: [] }, playerBoxScores: [] }, extra: { pbp: { 1: {} } }, flow: {} }, game);
    const kinds = Object.values(S2.diag.items || {}).map(x => x.kind);
    check('Real\'s live answer without a team box: the problem log says so once ("No live team box from Real yet"), not five picks it can\'t read', kinds.includes('No live team box from Real yet') && !kinds.some(k => /live tracker can't read/.test(k)), kinds); }
  done();
})();
