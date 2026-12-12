// Tennis on Real: the two "teams" of a match are the players' FLAGS (USA, Spain); the players are awayPlayerId / homePlayerId.
// Until 1.19.2 the script took the flag for the player: the match was "USA vs Spain", each side's history was asked for by the flag's
// team id, and every reading keyed by team id (sets and tiebreaks, serve and return, the picks' sides) went with it — and two
// players from the same country could not be told apart at all. Now a tennis game is re-pointed so each side IS its player.
// Shapes below are Real's own (from real responses): game.awayTeam = { key: 'USA', name: 'USA' }, awayPlayer = { displayName: 'B. Shelton' }.
const { load, check, done } = require('./_script');
const S = load(['playerSides', 'playerStats', 'playerLog', 'tennisSummary', 'moreReadings', 'playReadings', 'tagBets', 'sorted'], { settings: { totalsHigh: false } });
const USA = 312911, ESP = 152926, SHELTON = 4329433, ALCARAZ = 4329426, FRITZ = 4329440;
const pl = (id, first, last, teamId, rank) => ({ id, sport: 'tennis', teamId, firstName: first, lastName: last, displayName: `${first[0]}. ${last}`, isMatchPlayer: true, overallRank: rank });
const flag = (id, key, name) => ({ id, sport: 'tennis', key, name, displayName: name });
const P = { [SHELTON]: pl(SHELTON, 'Ben', 'Shelton', USA, 4), [ALCARAZ]: pl(ALCARAZ, 'Carlos', 'Alcaraz', ESP, 3), [FRITZ]: pl(FRITZ, 'Taylor', 'Fritz', USA, 6) };
const F = { [USA]: flag(USA, 'USA', 'USA'), [ESP]: flag(ESP, 'ESP', 'Spain') };
const match = (id, awayP, homeP, more = {}) => ({ id, sport: 'tennis', status: 'final', isClosed: true, awayTeamId: P[awayP].teamId, homeTeamId: P[homeP].teamId, awayTeam: F[P[awayP].teamId], homeTeam: F[P[homeP].teamId], awayPlayerId: awayP, homePlayerId: homeP, awayPlayer: P[awayP], homePlayer: P[homeP], ...more });

// ---- one match
{
  const g = match(1, SHELTON, ALCARAZ), who = {}, r = S.playerSides(g, who);
  check('each side\'s team id becomes its player\'s id', r.awayTeamId === SHELTON && r.homeTeamId === ALCARAZ && r.sidesArePlayers === true && r.countryIds.join() === `${USA},${ESP}`, [r.awayTeamId, r.homeTeamId]);
  check('each side\'s team becomes the player: key "B. Shelton", name "Ben Shelton", with his flag kept as the country', r.awayTeam.key === 'B. Shelton' && r.awayTeam.name === 'Ben Shelton' && r.awayTeam.country === 'USA' && r.homeTeam.name === 'Carlos Alcaraz' && r.homeTeam.country === 'Spain' && r.homeTeam.rank === 3, r.awayTeam);
  check('the original game object is left as it was, and re-pointing twice changes nothing more', g.awayTeamId === USA && S.playerSides(r, who) === r);
  check('the players met along the way are remembered by id', who[SHELTON].lastName === 'Shelton' && who[ALCARAZ].lastName === 'Alcaraz');
  const usa = S.playerSides(match(2, SHELTON, FRITZ));
  check('two Americans: "USA vs USA" by flag, two different sides by player', usa.countryIds[0] === usa.countryIds[1] && usa.awayTeamId === SHELTON && usa.homeTeamId === FRITZ && usa.awayTeam.name !== usa.homeTeam.name, [usa.awayTeam.name, usa.homeTeam.name]);
  const bare = S.playerSides({ id: 3, sport: 'tennis', awayTeamId: USA, homeTeamId: ESP, awayTeam: F[USA], homeTeam: F[ESP], awayPlayerId: 777, homePlayerId: ALCARAZ }, { [ALCARAZ]: P[ALCARAZ] });
  check('a player whose name isn\'t known yet is "opponent from USA" — never a bare id, never the flag passed off as the player', bare.awayTeam.name === 'opponent from USA' && bare.homeTeam.name === 'Carlos Alcaraz', bare.awayTeam.name);
  check('games of other sports, and tennis games without player ids, are not touched', S.playerSides({ id: 4, sport: 'nba', awayTeamId: 1, homeTeamId: 2, awayPlayerId: 5, homePlayerId: 6 }).awayTeamId === 1 && S.playerSides({ id: 5, sport: 'tennis', awayTeamId: USA, homeTeamId: ESP }).awayTeamId === USA && S.playerSides(null) === null);
}

// ---- box scores, game logs and the point-by-point summary follow
{
  const who = {}, g = S.playerSides(match(1, SHELTON, ALCARAZ), who);
  const st = { playerBoxScores: [{ playerId: SHELTON, teamId: USA, statValues: [] }, { playerId: ALCARAZ, teamId: ESP, statValues: [] }], gameBoxScore: { teamBoxScores: [{ teamId: USA, statValues: [] }, { teamId: ESP, statValues: [] }] },
    gameTeamComparison: { awayTeamStandings: { teamId: USA, wins: 2, losses: 3 }, homeTeamStandings: { teamId: ESP, wins: 3, losses: 2 }, previousMeetings: [match(9, ALCARAZ, SHELTON)] } };
  S.playerStats(st, g, who);
  check('a box score: each player\'s row and each side\'s team box now carry the player\'s id', st.playerBoxScores.map(b => b.teamId).join() === `${SHELTON},${ALCARAZ}` && st.gameBoxScore.teamBoxScores.map(t => t.teamId).join() === `${SHELTON},${ALCARAZ}` && st.playerBoxScores[0].countryTeamId === USA);
  check('the head-to-head record and the earlier meetings are re-pointed too', st.gameTeamComparison.awayTeamStandings.teamId === SHELTON && st.gameTeamComparison.previousMeetings[0].awayTeamId === ALCARAZ && st.gameTeamComparison.previousMeetings[0].homeTeam.name === 'Ben Shelton');
  S.playerStats(st, g, who);
  check('doing it again changes nothing', st.playerBoxScores[0].teamId === SHELTON && st.gameBoxScore.teamBoxScores[1].teamId === ALCARAZ);
  const log = { playerBoxScores: [{ playerId: SHELTON, teamId: USA, awayTeamId: USA, homeTeamId: ESP, awayPlayerId: SHELTON, homePlayerId: ALCARAZ, awayTeam: F[USA], homeTeam: F[ESP], played: true }, { playerId: SHELTON, teamId: USA, awayTeamId: USA, homeTeamId: USA, played: true }] };
  S.playerLog(log, who);
  check('a game log entry: his side is him, the opponent is the other player (by name when known); an entry without player ids is left alone', log.playerBoxScores[0].teamId === SHELTON && log.playerBoxScores[0].homeTeamId === ALCARAZ && log.playerBoxScores[0].homeTeam.name === 'Carlos Alcaraz' && log.playerBoxScores[1].teamId === USA);
  const pt = (server, winner, a, h) => ({ server, winner, awayScore: a, homeScore: h, isAce: false, isDoubleFault: false, firstServeFault: false });
  const sum = S.tennisSummary({ game: match(1, SHELTON, ALCARAZ), plays: [{ id: 1, type: 'Game', additionalInfo: { server: 'away', isBreak: false, points: [pt('away', 'away', 1, 0), pt('away', 'away', 2, 0), pt('away', 'away', 3, 0), pt('away', 'away', 4, 0)] } }] });
  check('the point-by-point summary is filed under the players, so a countryman\'s match can never be counted as his', sum.a === SHELTON && sum.h === ALCARAZ && sum.S.away.held === 1, { a: sum.a, h: sum.h });
}

// ---- the readings, and the picks' sides
{
  const who = {}, NOW = new Date('2026-11-30T19:45:00Z'), tk = t => who[t] ? `${who[t].firstName} ${who[t].lastName}` : 'T' + t;
  const sets = (mine, theirs) => ({ awayScoreInfo: { setScores: mine.map((g, k) => ({ games: g, isWinner: g > theirs[k] })) }, homeScoreInfo: { setScores: theirs.map((g, k) => ({ games: g, isWinner: g > mine[k] })) }, bestOf: 3, groupSubLabel: 'Hard', roundDisplay: 'SF' });
  const day = n => new Date(+NOW - n * 864e5).toISOString();
  // what Real returns for the USA flag: Shelton's matches AND Fritz's
  const usaGames = [match(11, SHELTON, ALCARAZ, { dateTime: day(3), additionalInfo: sets([6, 6], [3, 4]) }), match(12, FRITZ, ALCARAZ, { dateTime: day(4), additionalInfo: sets([1, 2], [6, 6]) }), match(13, SHELTON, FRITZ, { dateTime: day(6), additionalInfo: sets([7, 6], [6, 4]) }), match(14, FRITZ, ALCARAZ, { dateTime: day(9), additionalInfo: sets([0, 1], [6, 6]) })];
  const game = S.playerSides(match(1, SHELTON, ALCARAZ, { status: 'scheduled', isClosed: false, dateTime: NOW.toISOString(), additionalInfo: { tournamentName: 'ATP Finals', groupSubLabel: 'Hard', bestOf: 3, round: 'Final', awaySeed: 4, homeSeed: 2 } }), who);
  const mine = usaGames.map(x => S.playerSides(x, who)).filter(x => x.awayTeamId === SHELTON || x.homeTeamId === SHELTON);
  check('of the four matches under the USA flag, only Shelton\'s two are his', mine.map(x => x.id).join() === '11,13');
  const d = { game, live: false, stats: null, players: { players: [P[SHELTON], P[ALCARAZ]] }, teamIds: [SHELTON, ALCARAZ], deep: {}, key: [], feeds: [], teamData: [null, { games: mine }, { team: game.awayTeam }, null, { games: [] }, { team: game.homeTeam }], teamFeeds: [], extra: {} };
  const L = []; S.moreReadings(d, L, { tk, when: NOW, sport: 'tennis', solo: true, game });
  const txt = L.join('\n');
  check('sets and tiebreaks: Shelton is 2-0 in his own two matches (Fritz\'s two defeats are not his), and the seeds are named by player', /Ben Shelton — last 2 matches 2-0 · sets 4-0/.test(txt) && /seeds: Ben Shelton 4, Carlos Alcaraz 2/.test(txt), (txt.match(/Ben Shelton — last[^\n]*/) || [''])[0].slice(0, 120));
  const names = { a: ['Ben Shelton', 'B. Shelton', 'Shelton'], h: ['Carlos Alcaraz', 'C. Alcaraz', 'Alcaraz'] };
  const T = (market, pick, confidence, team) => ({ market, pick, confidence, team, counts: 'score' });
  const p = S.tagBets({ team_picks: [T('Match Winner', 'Alcaraz', 72, 'Carlos Alcaraz'), T('Moneyline', 'Ben Shelton', 61, 'Ben Shelton'), T('Game Handicap', 'Shelton +4.5', 74, 'Ben Shelton'), T('Game Handicap', 'C. Alcaraz -2.5', 70, 'Carlos Alcaraz'), T('Total Games', 'Over 21.5', 66, 'game'), T('Shelton Total Games', 'Over 9.5', 64, 'Ben Shelton')], player_props: [] }, names, 'tennis');
  const r = S.sorted(p.team_picks);
  check('with the players as the sides: one row for the match winner, one for the game handicap; the match total and one player\'s total stay apart', r.show.map(t => t.pick).sort().join(' | ') === 'Alcaraz | Over 21.5 | Over 9.5 | Shelton +4.5' && r.folded.length === 2 && r.folded.some(f => f.t.pick === 'Ben Shelton' && f.why === 'side') && r.folded.some(f => f.t.pick === 'C. Alcaraz -2.5' && f.why === 'mid'), { show: r.show.map(t => t.pick), folded: r.folded.map(f => `${f.t.pick}: ${f.why}`) });
}
done();
