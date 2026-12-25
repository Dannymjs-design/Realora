// 1.26.2 — from the ATM @ BAR report (soccer, 0-1, the 2nd half starting): with Real's live team box there, every team number read but
// "ATM Tackles" — a team number with no projection and no typical count to price what is still to come gave up. Soccer tackles now have
// a typical count (Real's boxes: ~16-24 a side), any other such number goes by this game's own pace once a fifth of it is played, and a
// team pick the tracker still can't read says in the problem log what Real's live team box held (its teams against the game's, its columns).
const { load, check, done } = require('./_script');
const sv = o => Object.entries(o).map(([label, value]) => ({ label, value }));

(async () => {
  const S = load(['trackPick', 'cur', 'auditPred', 'diag'], { settings: { totalsHigh: false, minConf: 60 } });
  const names = { a: ['ATM', 'Atlético de Madrid', 'Madrid', 'Atlético'], h: ['BAR', 'Barcelona'] };
  const tb = [{ teamId: 10, statValues: sv({ pos: 38, goal: 0, xG: 0.4, sot: 1, chance: 5, cor: 2, yellow: 2, red: 0, tkl: 14 }) }, { teamId: 20, statValues: sv({ pos: 62, goal: 1, xG: 1.2, sot: 3, chance: 9, cor: 4, yellow: 1, red: 0, tkl: 9 }) }];
  const game = { id: 1, sport: 'soccer', status: 'inprogress', awayTeamId: 10, homeTeamId: 20, awayTeam: { key: 'ATM', name: 'Atlético de Madrid' }, homeTeam: { key: 'BAR', name: 'Barcelona' }, awayTeamScore: 0, homeTeamScore: 1, period: 2, periodName: '2nd', timeRemainingMinutes: 45, timeRemainingSeconds: 0 };
  const rec = { sport: 'soccer', names, frac: 0.5, fracRaw: 0.5, live: { away: 0, home: 1, period: '2nd' }, pred: { projected_points: { away: 0.8, home: 1.9 } } };
  S.cur.liveTeamBox = tb;
  const tk = S.trackPick({ market: 'ATM Tackles (own line)', pick: 'Over 27.5', confidence: 60 }, false, rec, game, []);
  check('soccer team tackles are tracked: 14 so far, about 9 more to come for one side in the 45 minutes left (a typical match ~36 for the two)', !!tk && /14 tackles so far, needs 14 more/.test(tk.txt) && tk.p < 0.2, tk && tk.txt);
  // NBA team free throws now have a typical count (~35 made a game for the two)
  const ng = { id: 2, sport: 'nba', status: 'inprogress', awayTeamId: 1, homeTeamId: 2, awayTeam: { key: 'IND', name: 'Pacers' }, homeTeam: { key: 'CLE', name: 'Cavaliers' }, awayTeamScore: 50, homeTeamScore: 55, period: 3, periodName: '3rd', timeRemainingMinutes: 12, timeRemainingSeconds: 0 };
  const nrec = { sport: 'nba', names: { a: ['IND', 'Pacers'], h: ['CLE', 'Cavaliers'] }, frac: 0.5, fracRaw: 0.5, live: { away: 50, home: 55 }, pred: { projected_points: { away: 104, home: 110 } } };
  S.cur.liveTeamBox = [{ teamId: 1, statValues: sv({ fts: '12/16' }) }, { teamId: 2, statValues: sv({ fts: '10/12' }) }];
  const ft = S.trackPick({ market: 'IND Free Throws Made', pick: 'Over 20.5', confidence: 55 }, false, nrec, ng, []);
  // (1.79.0 (M3): the no-number fallback — the usual count, measured (37 a game) — 18.5 × ½ = 9.3; it was 35 / 2 × ½ = 8.8)
  check('NBA team free throws made: priced from the typical count (12 at the half, ~9.3 more for one side), and flagged as one', !!ft && /12 free throws so far/.test(ft.txt) && /expected ~9\.3 more/.test(ft.txt) && ft.nums?.fb === 'typ', ft && [ft.txt, ft.nums?.fb]);
  const pct = S.trackPick({ market: 'IND Free Throw Percentage', pick: 'Over 75.5', confidence: 55 }, false, nrec, ng, []), att = S.trackPick({ market: 'Free Throw Attempts', pick: 'Over 40.5', confidence: 55 }, false, nrec, ng, []);
  check('…free-throw percentage isn\'t the made count Real\'s box gives: not tracked (review of 1.26.2)', pct === null, pct && pct.txt);
  // (1.69.0 (c): the attempts are the second number of Real's made / tried column — 16 + 12 tried — so they are followed now; before,
  // the market was left untracked for want of a column, which was the defect: "Free Throws Attempted" is a market Real lists)
  check('…while free-throw attempts are the tries of that column: 28 so far (1.69.0 (c))', !!att && /^28 free throw attempts so far/.test(att.txt), att && att.txt);
  { S.cur.liveTeamBox = tb; const sa2 = S.trackPick({ market: 'BAR Shots Attempted', pick: 'Over 15.5', confidence: 60 }, false, rec, game, []);
    check('…but soccer\'s shot attempts are Real\'s chance column: still tracked (review of 1.26.2)', !!sa2 && /9 shots so far/.test(sa2.txt), sa2 && sa2.txt); }
  { const mg = { id: 9, sport: 'mlb', status: 'inprogress', awayTeamId: 7, homeTeamId: 8, awayTeam: { key: 'BOS', name: 'Red Sox' }, homeTeam: { key: 'NYY', name: 'Yankees' }, awayTeamScore: 1, homeTeamScore: 2, period: 3, periodName: 'Top 3rd' };
    S.cur.liveTeamBox = [{ teamId: 7, statValues: sv({ k: 4, so: 3 }) }, { teamId: 8, statValues: sv({ k: 3, so: 4 }) }];
    let ks = null, err = null; try { ks = S.trackPick({ market: 'NYY Ks', pick: 'Over 8.5', confidence: 60, team: 'NYY', counts: 'strikeouts' }, false, { sport: 'mlb', names: { a: ['BOS', 'Red Sox'], h: ['NYY', 'Yankees'] }, frac: 0.75, fracRaw: 0.75, live: { away: 1, home: 2 }, pred: { projected_points: { away: 4, home: 5 } } }, mg, []); } catch (e) { err = e.message; }
    check('a team pick that came in by what it counts ("NYY Ks", counts strikeouts) — no market word the table knows: tracked, named by what it counts, never a crash (review of 1.26.2)', !err && !!ks && /strikeouts so far/.test(ks.txt), err || (ks && ks.txt)); }
  // NHL: shots on goal and giveaways find their typical count (it was looked up under the wrong label)
  const hg = { id: 3, sport: 'nhl', status: 'inprogress', awayTeamId: 5, homeTeamId: 6, awayTeam: { key: 'NYR', name: 'Rangers' }, homeTeam: { key: 'BOS', name: 'Bruins' }, awayTeamScore: 1, homeTeamScore: 0, period: 2, periodName: '2nd', timeRemainingMinutes: 20, timeRemainingSeconds: 0 };
  S.cur.liveTeamBox = [{ teamId: 5, statValues: sv({ sog: 9, gva: 3 }) }, { teamId: 6, statValues: sv({ sog: 6, gva: 1 }) }];
  const sog = S.trackPick({ market: 'BOS Shots on Goal', pick: 'Over 26.5', confidence: 55 }, false, { sport: 'nhl', names: { a: ['NYR', 'Rangers'], h: ['BOS', 'Bruins'] }, frac: 0.67, fracRaw: 0.67, live: { away: 1, home: 0 }, pred: { projected_points: { away: 3, home: 3 } } }, hg, []);
  // (1.79.0 (M3): the usual 54 measured: 27 × ⅔ = 18.0; it was 58 / 2 × ⅔ = 19.3)
  check('NHL team shots on goal: the typical count of a game is found (BOS 6 after 20 minutes: ~18 more, not the pace\'s 12)', !!sog && /expected ~18\.0 more/.test(sog.txt), sog && sog.txt);
  // a number with no typical count at all: this game's own rate, only from a real count, never in overtime (1.79.0 (M3): never this side's
  // pace alone — pulled toward the two sides' together: (6 + 6 × 9) / 6.5 × ½ = 4.6 —, flagged, and priced as wide as so little says; it was 6 / ½ × ½ = 6.0)
  const sg = { ...game, period: 2, timeRemainingMinutes: 45 }, srec = rec;
  S.cur.liveTeamBox = [{ teamId: 10, statValues: sv({ blks: 6 }) }, { teamId: 20, statValues: sv({ blks: 3 }) }];
  const b6 = S.trackPick({ market: 'ATM Blocked Shots', pick: 'Over 9.5', confidence: 55 }, false, srec, sg, []), b3 = S.trackPick({ market: 'BAR Blocked Shots', pick: 'Over 4.5', confidence: 55 }, false, srec, sg, []);
  check('…no typical count at all: this game\'s own rate once the count is a real one (ATM 6 blocked shots at the half, BAR 3: ~4.9 more — the 2nd half with its added time —, flagged "own"); a count of 3 is no rate — not priced, never "nothing more to come" (review of 1.26.2)', !!b6 && /expected ~4\.9 more/.test(b6.txt) && b6.nums?.fb === 'own' && b3 === null, [b6 && b6.txt, b3 && b3.txt]);
  // a team pick that still can't be read: the log says what the live box held
  const S2 = load(['auditPred', 'diag', 'cur'], { settings: { totalsHigh: false, minConf: 60 } });
  const T = (market, pick, confidence) => ({ market, pick, confidence, reason: 'r', against: 'a' });
  const rec2 = { at: Date.now(), sport: 'soccer', kind: 'live', names, bar: 60, frac: 0.5, fracRaw: 0.5, live: { away: 0, home: 1, period: '2nd' },
    pred: { projected_points: { away: 0.8, home: 1.9 }, winner: { team: 'Barcelona', win_probability: 70 }, period_points: [{ period: 'H2', away: 0.4, home: 0.6 }], team_stats: [], market_reads: [], player_props: [], team_picks: [T('ATM Corners', 'Over 6.5', 62)] } };
  S2.auditPred(rec2, { stats: { gameBoxScore: { periods: [], teamBoxScores: [{ teamId: 77, statValues: sv({ cor: 2 }) }, { teamId: 78, statValues: sv({ cor: 4 }) }] }, playerBoxScores: [] }, extra: { pbp: { 1: {} } }, flow: {} }, game);
  const it = Object.values(S2.diag.items || {}).find(x => /live tracker can't read/.test(x.kind));
  check('a team pick the tracker still can\'t read: the log says what Real\'s live team box held — here another game\'s teams (77/78 against 10/20) and its columns, never a value', !!it && /live team box: teams 77\/78 \(game 10\/20\), columns cor/.test(JSON.stringify(it)), it && JSON.stringify(it).slice(0, 400));
  done();
})();
