// 1.26.2 — from the ATM @ BAR report (soccer, 0-1, the 2nd half starting): with Real's live team box there, every team number read but
// "ATM Tackles" — a team number with no projection and no typical count to price what is still to come gave up. Soccer tackles now have
// a typical count (Real's boxes: ~16-24 a side), any other such number goes by this game's own pace once a fifth of it is played, and a
// team pick the tracker still can't read says in the problem log what Real's live team box held (its teams against the game's, its columns).
const { load, check, done } = require('./_script');
const sv = o => Object.entries(o).map(([label, value]) => ({ label, value }));

(async () => {
  const S = load(['trackPick', 'cur', 'auditPred', 'diag'], { settings: { minConf: 60 } });
  const names = { a: ['ATM', 'Atlético de Madrid', 'Madrid', 'Atlético'], h: ['BAR', 'Barcelona'] };
  const tb = [{ teamId: 10, statValues: sv({ pos: 38, goal: 0, xG: 0.4, sot: 1, chance: 5, cor: 2, yellow: 2, red: 0, tkl: 14 }) }, { teamId: 20, statValues: sv({ pos: 62, goal: 1, xG: 1.2, sot: 3, chance: 9, cor: 4, yellow: 1, red: 0, tkl: 9 }) }];
  const game = { id: 1, sport: 'soccer', status: 'inprogress', awayTeamId: 10, homeTeamId: 20, awayTeam: { key: 'ATM', name: 'Atlético de Madrid' }, homeTeam: { key: 'BAR', name: 'Barcelona' }, awayTeamScore: 0, homeTeamScore: 1, period: 2, periodName: '2nd', timeRemainingMinutes: 45, timeRemainingSeconds: 0 };
  const rec = { sport: 'soccer', names, frac: 0.5, fracRaw: 0.5, live: { away: 0, home: 1, period: '2nd' }, pred: { projected_points: { away: 0.8, home: 1.9 } } };
  S.cur.liveTeamBox = tb;
  const tk = S.trackPick({ market: 'ATM Tackles (own line)', pick: 'Over 27.5', confidence: 60 }, false, rec, game, []);
  check('soccer team tackles are tracked: 14 so far, about 9 more to come for one side in the 45 minutes left (a typical match ~36 for the two)', !!tk && /14 tackles so far, needs 14 more/.test(tk.txt) && tk.p < 0.2, tk && tk.txt);
  // basketball team free throws have no typical count: this game's own pace so far
  const ng = { id: 2, sport: 'nba', status: 'inprogress', awayTeamId: 1, homeTeamId: 2, awayTeam: { key: 'IND', name: 'Pacers' }, homeTeam: { key: 'CLE', name: 'Cavaliers' }, awayTeamScore: 50, homeTeamScore: 55, period: 3, periodName: '3rd', timeRemainingMinutes: 12, timeRemainingSeconds: 0 };
  S.cur.liveTeamBox = [{ teamId: 1, statValues: sv({ fts: '12/16' }) }, { teamId: 2, statValues: sv({ fts: '10/12' }) }];
  const ft = S.trackPick({ market: 'IND Free Throws Made', pick: 'Over 20.5', confidence: 55 }, false, { sport: 'nba', names: { a: ['IND', 'Pacers'], h: ['CLE', 'Cavaliers'] }, frac: 0.5, fracRaw: 0.5, live: { away: 50, home: 55 }, pred: { projected_points: { away: 104, home: 110 } } }, ng, []);
  check('…a team number with no projection and no typical count goes by this game\'s pace once a fifth of it is played (IND 12 free throws made at the half: ~12 more)', !!ft && /12 .*so far/.test(ft.txt) && /expected ~12\.0 more/.test(ft.txt), ft && ft.txt);
  // a team pick that still can't be read: the log says what the live box held
  const S2 = load(['auditPred', 'diag', 'cur'], { settings: { minConf: 60 } });
  const T = (market, pick, confidence) => ({ market, pick, confidence, reason: 'r', against: 'a' });
  const rec2 = { at: Date.now(), sport: 'soccer', kind: 'live', names, bar: 60, frac: 0.5, fracRaw: 0.5, live: { away: 0, home: 1, period: '2nd' },
    pred: { projected_points: { away: 0.8, home: 1.9 }, winner: { team: 'Barcelona', win_probability: 70 }, period_points: [{ period: 'H2', away: 0.4, home: 0.6 }], team_stats: [], market_reads: [], player_props: [], team_picks: [T('ATM Corners', 'Over 6.5', 62)] } };
  S2.auditPred(rec2, { stats: { gameBoxScore: { periods: [], teamBoxScores: [{ teamId: 77, statValues: sv({ cor: 2 }) }, { teamId: 78, statValues: sv({ cor: 4 }) }] }, playerBoxScores: [] }, extra: { pbp: { 1: {} } }, flow: {} }, game);
  const it = Object.values(S2.diag.items || {}).find(x => /live tracker can't read/.test(x.kind));
  check('a team pick the tracker still can\'t read: the log says what Real\'s live team box held — here another game\'s teams (77/78 against 10/20) and its columns, never a value', !!it && /live team box: teams 77\/78 \(game 10\/20\), columns cor/.test(JSON.stringify(it)), it && JSON.stringify(it).slice(0, 400));
  done();
})();
