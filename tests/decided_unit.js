// "Already decided by the score" (found in the audit): a stat total such as "Total Touchdowns Under 5.5" was read as a points
// total, so at 21-14 it was marked lost (✗) and dropped from live readings. Only markets about the score itself count now.
const { load, check, done } = require('./_script');
const S = load(['scoreDecided', 'dropSettled', 'pickState', 'propDecided', 'cur'], { settings: { minConf: 60 } });
const names = { a: ['SEA', 'Seahawks', 'Seattle'], h: ['SF', '49ers', 'San Francisco'] };
const g = (a, h) => ({ status: 'inprogress', period: 3, awayTeamScore: a, homeTeamScore: h });
const D = (t, game = g(21, 14)) => S.scoreDecided(t, t.pick, game, names);
check('Total Touchdowns Under 5.5 at 21-14 is NOT decided (touchdowns aren\'t points)', D({ market: 'Total Touchdowns (own line)', pick: 'Under 5.5', team: 'game', counts: 'touchdowns' }) === null);
check('…also for an older reading without the "counts" field', D({ market: 'Total Touchdowns', pick: 'Under 5.5' }) === null);
check('Total Sacks, Total Rebounds, Total Corners: left to the tracker', [['Total Sacks', 'Under 4.5', 'sacks'], ['Total Rebounds', 'Over 30.5', 'rebounds'], ['Total Corners', 'Under 9.5', 'corners']].every(([market, pick, counts]) => D({ market, pick, team: 'game', counts }) === null));
check('Total Points Over 33.5 at 21-14 → won; Under 33.5 → lost', D({ market: 'Total Points', pick: 'Over 33.5', team: 'game', counts: 'score' }) === 'won' && D({ market: 'Total Points', pick: 'Under 33.5', team: 'game', counts: 'score' }) === 'lost');
check('Total Points Under 47.5 at 21-14 → still open', D({ market: 'Total Points', pick: 'Under 47.5', team: 'game', counts: 'score' }) === null);
check('a team total uses that team\'s score: SEA Over 20.5 won at 21, SF Over 20.5 open at 14', D({ market: 'Team Total', pick: 'Over 20.5', team: 'SEA', counts: 'score' }) === 'won' && D({ market: 'Team Total', pick: 'Over 20.5', team: 'SF', counts: 'score' }) === null);
check('…and by its name in the market for an older reading', D({ market: 'Seahawks Total Points', pick: 'Under 20.5' }) === 'lost' && D({ market: '49ers Total Points', pick: 'Under 20.5' }) === null);
check('a "Team Total" whose team isn\'t recognised is never judged by the game total', D({ market: 'Team Total', pick: 'Over 30.5' }) === null);
check('halves, quarters and rest-of-game lines are left to the tracker', ['1st Half Total', '3rd Quarter Total Points', 'Total Points rest of game (live line)'].every(market => D({ market, pick: 'Under 20.5', team: 'game', counts: 'score' }) === null));
check('both teams to score: decided once both have; a first-half one is not', D({ market: 'Both Teams To Score', pick: 'Yes' }, g(1, 1)) === 'won' && D({ market: 'Both Teams To Score', pick: 'No' }, g(1, 1)) === 'lost' && D({ market: 'Both Teams To Score', pick: 'Yes' }, g(1, 0)) === null && D({ market: '1st Half Both Teams To Score', pick: 'Yes' }, g(1, 1)) === null);
check('a spread or moneyline is never "decided" mid-game', D({ market: 'Spread', pick: 'SEA -3.5', team: 'SEA', counts: 'score' }) === null && D({ market: 'Moneyline', pick: 'SEA', team: 'SEA', counts: 'score' }) === null);

// the ✓ / ✗ marks in the panel
S.cur.data = { names };
check('panel mark: Over 33.5 ✓, touchdowns Under 5.5 no mark', S.pickState({ market: 'Total Points', pick: 'Over 33.5', counts: 'score', team: 'game' }, g(21, 14)) === 'won' && S.pickState({ market: 'Total Touchdowns', pick: 'Under 5.5', counts: 'touchdowns', team: 'game' }, g(21, 14)) === null);

// live readings: what's dropped
const p = { team_picks: [
  { market: 'Total Touchdowns', pick: 'Under 5.5', team: 'game', counts: 'touchdowns', confidence: 70 },                                   // kept
  { market: 'Total Points', pick: 'Over 33.5', team: 'game', counts: 'score', confidence: 99 },                                            // already won → dropped
  { market: 'Total Points', pick: 'Over 44.5', team: 'game', counts: 'score', confidence: 58, alt_pick: 'Over 34.5', alt_confidence: 97 }, // its alt is already won → alt cleared
  { market: 'Spread', pick: 'SEA -3.5', team: 'SEA', counts: 'score', confidence: 62, still_open: false }],                                // Claude flagged it → dropped
  player_props: [
    { player: 'A', market: 'Receptions', line: '4.5', pick: 'over', confidence: 97, at0: 5 },                                   // already has 5 → dropped
    { player: 'B', market: 'Receptions', line: '4.5', pick: 'over', confidence: 70, at0: 3, alt_line: '3+ Receptions', alt_confidence: 96 }, // rung already reached → alt cleared
    { player: 'C', market: 'Rushing Yards', line: '60.5', pick: 'under', confidence: 66, at0: 61 },                             // already past → lost → dropped
    { player: 'D', market: 'Rushing Yards rest of game', line: '20.5', pick: 'over', confidence: 66, at0: 48 },                 // a rest-of-game line: what he has doesn't count
    { player: 'E', market: 'Receptions', line: '4.5', pick: 'under', confidence: 61 }] };                                       // no live number: kept
S.dropSettled(p, g(21, 14), names);
check('live reading keeps the touchdowns pick and the open total', p.team_picks.map(t => t.pick).join(' | ') === 'Under 5.5 | Over 44.5', p.team_picks.map(t => `${t.market} ${t.pick}`).join(' | '));
check('…and clears an alt line the score has already passed', p.team_picks[1].alt_pick === '' && p.team_picks[1].alt_confidence === 0);
check('props the player has already settled are left out; rest-of-game and unread ones stay', p.player_props.map(t => t.player).join('') === 'BDE', p.player_props.map(t => t.player).join(''));
check('…a rung he has already reached is cleared from the alt', p.player_props[0].alt_line === '' && p.player_props[0].alt_confidence === 0);
check('the count of left-out picks is right', p.removed === 4, p.removed);
done();
