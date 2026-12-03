// 1.27.1 — from the report the user sent after 1.27 (CHA @ BOS, an NHL game, MINN @ MSU):
//  - "Game decided by 5 or fewer (own line)" / "No" wasn't tracked: a final margin either way, Yes / No, now is (overtime included);
//  - a prop with no projection gave "NaN%": it now takes the middle of its range, else it isn't priced;
//  - the tracker's "can't read" notes say why (no projected score, the game earlier than the reading, the player not in the box, no column,
//    no line, no projection) — the NHL props in the report couldn't be told apart from the report alone.
const { load, check, done } = require('./_script');
const sv = o => Object.entries(o).map(([label, value]) => ({ label, value }));

(async () => {
  const S = load(['trackPick', 'cur', 'auditPred', 'diag'], { settings: { minConf: 60 } });
  const bg = { id: 2, sport: 'nba', status: 'inprogress', awayTeamId: 2, homeTeamId: 9, awayTeam: { key: 'CHA', name: 'Hornets' }, homeTeam: { key: 'BOS', name: 'Celtics' }, awayTeamScore: 3, homeTeamScore: 0, period: 1, periodName: '1st', timeRemainingMinutes: 10, timeRemainingSeconds: 45 };
  const brec = { sport: 'nba', label: 'CHA @ BOS', names: { a: ['CHA', 'Charlotte Hornets', 'Charlotte', 'Hornets'], h: ['BOS', 'Boston Celtics', 'Boston', 'Celtics'] }, frac: 0.97, fracRaw: 0.97, live: { away: 3, home: 0 }, pred: { projected_points: { away: 108, home: 117 } } };
  const no = S.trackPick({ market: 'Game decided by 5 or fewer (own line)', pick: 'No', confidence: 70 }, false, brec, bg, []), yes = S.trackPick({ market: 'Game decided by 5 or fewer', pick: 'Yes', confidence: 30 }, false, brec, bg, []);
  check('"Game decided by 5 or fewer" is tracked: Yes and No add up to 100%, and a projected 9-point game makes 5 or fewer the less likely (about a quarter)', !!no && !!yes && Math.abs(no.p + yes.p - 1) < 1e-9 && yes.p > 0.15 && yes.p < 0.4, [no && no.txt, yes && yes.txt]);
  const six = S.trackPick({ market: 'Winning margin 6 or more', pick: 'Yes', confidence: 70 }, false, brec, bg, []);
  check('…and "6 or more" is its other side (the two add up to 100%)', !!six && Math.abs(six.p + yes.p - 1) < 1e-6, six && six.txt);
  const side1 = S.trackPick({ market: 'CHA to win by 6 or more', pick: 'Yes', confidence: 40 }, false, brec, bg, []), side2 = S.trackPick({ market: 'BOS margin 6 or more', pick: 'Yes', confidence: 60 }, false, brec, bg, []);
  check('…a one-side margin ("CHA to win by 6 or more", "BOS margin 6 or more") is never read as either side\'s', !(side1 && /at the end is/.test(side1.txt)) && !(side2 && /at the end is/.test(side2.txt)), [side1 && side1.txt, side2 && side2.txt]);
  const fin = { ...bg, status: 'final', isClosed: true, period: 4, periodName: 'Final', timeRemainingMinutes: 0, timeRemainingSeconds: 0, awayTeamScore: 104, homeTeamScore: 108 };
  const fNo = S.trackPick({ market: 'Game decided by 5 or fewer', pick: 'No', confidence: 70 }, false, brec, fin, []);
  check('…settled at the final on the margin (104-108, 4 apart: "5 or fewer" happened, so the No lost)', fNo?.done === 'lost', fNo);
  const q1 = S.trackPick({ market: '1st Quarter decided by 3 or fewer', pick: 'Yes', confidence: 60 }, false, brec, bg, []);
  check('…a part of the game ("1st Quarter decided by 3 or fewer") is not read as the whole game\'s margin', !q1 || !/at the end is/.test(q1.txt), q1 && q1.txt);
  { // review of 1.27.1: every way a part of the game is written, a side by name or role, overtime words, a half-point floor, count props without a projection
    const parts = ['Second-half margin 6 or more', '1H winning margin 6+', '3rd Qtr margin 3 or fewer', 'Halftime margin 5 or fewer', 'Regulation margin 3 or fewer', 'Largest lead margin 10 or more', 'Rest of game margin 4 or fewer'];
    const bad = parts.map(m => [m, S.trackPick({ market: m, pick: 'Yes', confidence: 55 }, false, brec, bg, [])]).filter(([, r]) => r && /at the end is/.test(r.txt));
    check('…no part of the game is read as the whole game\'s margin (halves, 1H, Qtr, halftime, regulation, the largest lead, the rest of the game)', !bad.length, bad.map(([m, r]) => `${m}: ${r.txt}`));
    const named = S.trackPick({ market: 'Winning margin 6 or more', pick: 'Yes (BOS)', confidence: 55 }, false, brec, bg, []), role = S.trackPick({ market: 'Home team winning margin 6 or more', pick: 'Yes', confidence: 55 }, false, brec, bg, []);
    check('…a side named in the pick ("Yes (BOS)") or by its role ("Home team …") is no either-side margin', !(named && /at the end is/.test(named.txt)) && !(role && /at the end is/.test(role.txt)), [named && named.txt, role && role.txt]);
    const ot = S.trackPick({ market: 'Winning margin 6 or more (incl. OT)', pick: 'Yes', confidence: 70 }, false, brec, bg, []);
    check('…"(incl. OT)" is the margin, not the overtime yes / no (the same as without it)', !!ot && !!six && Math.abs(ot.p - six.p) < 1e-9 && /6\+ at the end is/.test(ot.txt), ot && ot.txt);
    const half = S.trackPick({ market: 'Winning margin 5.5+', pick: 'Yes', confidence: 70 }, false, brec, bg, []);
    check('…"5.5+" is 6 or more, never 5 or more', !!half && !!six && Math.abs(half.p - six.p) < 1e-9 && /6\+ at the end/.test(half.txt), half && half.txt);
  }
  // a prop with no projection
  const ng = { id: 1, sport: 'nhl', status: 'inprogress', awayTeamId: 5, homeTeamId: 6, awayTeam: { key: 'TBL', name: 'Lightning' }, homeTeam: { key: 'NYR', name: 'Rangers' }, awayTeamScore: 0, homeTeamScore: 0, period: 1, periodName: '1st', timeRemainingMinutes: 17, timeRemainingSeconds: 34 };
  const box = [{ playerId: 11, teamId: 5, player: { firstName: 'Brayden', lastName: 'Point', id: 11 }, statValues: sv({ pts: 0, goal: 0, sog: 0, hits: 0, blks: 0, toi: '2:26' }) }];
  const nrec = { sport: 'nhl', label: 'TBL @ NYR', names: { a: ['TBL', 'Lightning'], h: ['NYR', 'Rangers'] }, frac: 0.95, fracRaw: 0.95, live: { away: 0, home: 0 }, pred: { projected_points: { away: 3, home: 3 } } };
  const np = S.trackPick({ player: 'Brayden Point', market: 'Hits (own line)', line: '0.5', pick: 'under', confidence: 60 }, true, nrec, ng, box);
  const rg = S.trackPick({ player: 'Brayden Point', market: 'Hits (own line)', line: '0.5', pick: 'under', confidence: 60, range_low: 0, range_high: 2 }, true, nrec, ng, box);
  check('a prop with no projection: never "NaN%" — the middle of its range when it has one, else not priced', np === null && !!rg && Number.isFinite(rg.p) && !/NaN/.test(rg.txt), [np, rg && rg.txt]);
  const sog = S.trackPick({ player: 'Brayden Point', market: 'Shots on Goal', line: '2.5', pick: 'over', confidence: 62 }, true, { ...nrec, frac: 0, fracRaw: 0 }, { ...ng, timeRemainingMinutes: 20, timeRemainingSeconds: 0 }, box);
  check('…a count prop with no projection is still priced from its confidence (as before 1.27.1), never "NaN%"', !!sog && Number.isFinite(sog.p) && !/NaN/.test(sog.txt), [sog && sog.p, sog && sog.txt]);
  // the notes say why
  const T = (market, pick, c) => ({ market, pick, confidence: c, reason: 'r', against: 'a' });
  const rec2 = { at: Date.now(), sport: 'nhl', kind: 'live', label: 'TBL @ NYR', names: nrec.names, bar: 60, frac: 0.8, fracRaw: 0.8, live: { away: 0, home: 0, period: '1st' },
    pred: { projected_points: { away: 3, home: 3 }, winner: { team: 'Rangers', win_probability: 55 }, period_points: [{ period: 'P1', away: 1, home: 1 }], team_stats: [], market_reads: [], team_picks: [], player_props: [{ player: 'Brayden Point', market: 'Hits (own line)', line: '0.5', pick: 'under', confidence: 62, projection: 0.4, reason: 'r', against: 'a' }] } };
  S.auditPred(rec2, { stats: { gameBoxScore: { periods: [], teamBoxScores: [] }, playerBoxScores: box }, extra: { pbp: { 1: {} } }, flow: {} }, ng);
  const it = Object.values(S.diag.items || {}).find(x => /Prop the live tracker can't read/.test(x.kind));
  check('a prop the tracker can\'t read says why — here the game shows an earlier moment than the reading was made at (Real\'s answers lagging each other)', !!it && /why: the game shows an earlier moment than the reading \(4% played, the reading at 20%\)/.test(JSON.stringify(it)), it && JSON.stringify(it).slice(0, 300));
  done();
})();
