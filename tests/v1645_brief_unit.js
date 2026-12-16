// 1.64.5 — the briefing, as the helper browser's file of Dec 15 showed it (CAMP @ DUKE, gathered pre-game with no key and replayed with
// an agent in Claude's place). Made-up games from tests/_cc146's maker; every check fails on 1.64.4.
//   node tests/v1645_brief_unit.js
'use strict';
const { load, check, done } = require('./_script');
const { mkLive } = require('./_cc146');
const S = load(['brief'], { settings: { minConf: 60 } });
const pre = (sport = 'ncaam') => {
  const d = structuredClone(mkLive(2, 8, [40, 36], 0.4)); // (a copy: the maker's games are shared between calls)
  d.live = false; Object.assign(d.game, { sport, status: 'scheduled', period: null, periodName: null, awayTeamScore: 0, homeTeamScore: 0, dateTime: new Date(Date.now() + 5 * 3600e3).toISOString() });
  d.stats = null;
  for (const td of [d.teamData[1], d.teamData[4]]) for (const x of td.games) x.sport = sport;
  return d;
};
const txtOf = d => { const b = S.brief(d); return typeof b === 'string' ? b : String(b?.text || ''); };

{ // SCORING BASELINE: Real's recent games span two seasons — "this season" counts this season's
  const d = pre(), season = d.game.season;
  const gs = d.teamData[1].games.slice().sort((a, b) => new Date(a.dateTime) - new Date(b.dateTime));
  gs.slice(0, 4).forEach(x => { x.season = season - 1; x.seasonType = 'postseason'; });
  const ln = (txtOf(d).match(/^ATA — \d+ finished games? on Real.*$/m) || [''])[0];
  check('12 listed, 4 of them last season\'s: the baseline counts the 8 of this season', season != null && /^ATA — 8 finished games on Real this season/.test(ln), ln.slice(0, 120));
  const d2 = pre();
  d2.teamData[1].games.slice().sort((a, b) => new Date(a.dateTime) - new Date(b.dateTime)).slice(0, 8).forEach(x => { x.season = d2.game.season - 1; });
  const l2 = (txtOf(d2).match(/^ATA — \d+ finished games? on Real.*$/m) || [''])[0];
  check('…with under 6 of this season, the mix is kept and said: "(4 this season, 8 from last season)"', /^ATA — 12 finished games on Real \(4 this season, 8 from last season\)/.test(l2), l2.slice(0, 120));
}
{ // tierOf with no standings and no ratings: the game rows' own records
  const d = pre(); Object.assign(d.game, { awayWins: 5, awayLosses: 6, homeWins: 8, homeLosses: 2 });
  for (const td of [d.teamData[1], d.teamData[4]]) for (const x of td.games) { const oppHome = x.homeTeamId >= 900; if (oppHome) Object.assign(x, { homeWins: 9, homeLosses: 2, awayWins: 5, awayLosses: 6 }); else Object.assign(x, { awayWins: 9, awayLosses: 2, homeWins: 5, homeLosses: 6 }); }
  const t = txtOf(d), ln = (t.match(/^ATA — \d+ finished games? on Real.*$/m) || [''])[0], bl = (t.match(/^Baseline tonight.*$/m) || [''])[0];
  check('opponents whose rows say 9-2 are strong opponents, not "smaller programs"', /vs strong opponents 12g/.test(ln) && /vs smaller programs —/.test(ln), ln.slice(0, 160));
  check('…and tonight\'s 8-2 side is "a strong opponent", the 5-6 one "average", neither "a smaller program Real barely covers"', /ATA faces a strong opponent/.test(bl) && /LEC faces an average/.test(bl) && !/smaller program Real barely covers/.test(bl), bl.slice(-160));
  const d0 = pre(); const b0 = (txtOf(d0).match(/^ATA — \d+ finished games? on Real.*$/m) || [''])[0];
  check('…with no record anywhere, college\'s unknown opponents stay "smaller programs" (as before)', /vs smaller programs 12g/.test(b0), b0.slice(0, 160));
}
{ // MATCHUP's halves: 3+ whole timelines a side
  const d = pre('nba'), ids = Object.keys(d.flow.sums);
  ids.forEach((id, k) => { const s = d.flow.sums[id]; if (k === 0) { const f = s.fin; s.tl = s.tl.map((_, j) => j <= 8 ? [f[0] * 0.62 * j / 8, f[1] * 0.62 * j / 8] : [f[0] * (0.62 + 0.38 * (j - 8) / 8), f[1] * (0.62 + 0.38 * (j - 8) / 8)]); } else delete s.tl; });
  const ln = (txtOf(d).match(/^MATCHUP tonight.*$/m) || [''])[0];
  check('one whole timeline is no basis for the halves\' split', ln && !/by their timelines/.test(ln), (ln.match(/\(1st half[^)]*\)/) || ['—'])[0]);
  const ln2 = (txtOf(pre('nba')).match(/^MATCHUP tonight.*$/m) || [''])[0];
  check('…with every game\'s timeline, the split says how many whole games it is from', /by their timelines — \d+ and \d+ whole games\)/.test(ln2), (ln2.match(/\(1st half[^)]*\)/) || ['—'])[0]);
}
{ // TEAM BOX AVERAGES: basketball's pot / pip / fbp / scp at 0 in every box, both sides
  const d = pre();
  for (const full of Object.values(d.deep)) for (const tb of full.gameBoxScore.teamBoxScores) for (const l of ['pot', 'pip', 'fbp', 'scp']) tb.statValues.push({ label: l, value: l === 'fbp' ? 7 : 0 });
  const t = txtOf(d), ln = (t.match(/^ATA — avg over last \d+ games:.*$/m) || [''])[0], key = (t.match(/^# TEAM BOX AVERAGES.*$/m) || [''])[0];
  check('a column 0 in every game is left out (pip 0.0 is no "points in the paint"), one with numbers kept', ln && !/\bpip 0\.0\b|\bpot 0\.0\b|\bscp 0\.0\b/.test(ln) && /\bfbp 7\.0\b/.test(ln), ln.slice(-120));
  check('…and its key with it', !/pip = points in the paint/.test(key) && /fbp = fast-break points/.test(key), key.slice(0, 200));
  check('…and each game\'s team line under TEAM — LAST N', !/team: [^\n]*\bpip 0\b/.test(t) && /team: [^\n]*\bfbp 7\b/.test(t));
}
{ // ROTATION LATELY and KEY PLAYERS
  const d = pre();
  d.teamData[1].games.slice().sort((a, b) => new Date(b.dateTime) - new Date(a.dateTime)).forEach((m, k) => { for (const r of d.deep[m.id].playerBoxScores) if (k > 0) r.started = 0; });
  d.feeds = [];
  const t = txtOf(d), ln = (t.match(/^ATA \(last \d+ read in full; starters[^)]*\)/m) || [''])[0];
  check('ROTATION LATELY: Real marked 1 game of 12 — it says so, and the top five by minutes elsewhere', /as Real marks them in 1 of 12; elsewhere the top five by minutes/.test(ln), ln);
  check('KEY PLAYERS — LAST GAMES is no empty heading when no log came', !/# KEY PLAYERS — LAST GAMES/.test(t));
}
{ // STANDINGS: no "?" fields; the conference by its name where Real gives one
  const d = pre(); d.game.awayTeam = { ...d.game.awayTeam, conference: 'CAA' };
  const st = (tid, rk) => ({ teamId: tid, wins: 5, losses: 6, homeWins: 3, homeLosses: 2, awayWins: 2, awayLosses: 4, lastTenWins: 4, lastTenLosses: 6, streak: 'W1', conferenceRank: rk, conference: 10, divisionRank: null, gamesBack: null });
  d.stats = { gameTeamComparison: { awayTeamStandings: st(d.game.awayTeamId, 1), homeTeamStandings: st(d.game.homeTeamId, null) } };
  const t = txtOf(d), a = (t.match(/^away ATA: .*$/m) || [''])[0], h = (t.match(/^home LEC: .*$/m) || [''])[0];
  check('STANDINGS: no "div rank ?" or "GB ?", the conference by name ("conf rank 1 (CAA)")', a && !/\?/.test(a) && /conf rank 1 \(CAA\)/.test(a), a);
  check('…a conference rank Real leaves out is left out', h && !/conf rank/.test(h) && !/\?/.test(h), h);
}
{ // STANDINGS (the helper's STO @ LSU file): a conference Real ranks every side 1 — no conference game yet — and two sides called "Tigers"
  const d = pre(), [A, H] = d.teamIds, row = (id, name, w, l) => ({ id, name, w, l, t: 0, pct: '0', pts: null, gb: 0, rk: 1, l10: null, st: null, gd: null });
  d.extra.standings = { tables: { 23: { rows: [row(A, 'Hawks', 7, 4), row(601, 'Tigers', 9, 4), row(602, 'Bulldogs', 10, 1), row(H, 'Owls', 12, 0), row(603, 'Tigers', 9, 2)], legend: null } }, labels: { 23: 'Conference 23' } };
  const t = txtOf(d), tab = (t.split('Conference 23:')[1] || '').split('\n').slice(0, 7).join('\n');
  check('every side ranked 1 by Real: no "1." on each row, listed by overall record (12-0 first, 7-4 last)', tab && !/^\s+1\. /m.test(tab) && /listed by overall record/.test(tab) && tab.indexOf('12-0') < tab.indexOf('10-1') && tab.indexOf('10-1') < tab.indexOf('9-2') && tab.indexOf('9-2') < tab.indexOf('9-4') && tab.indexOf('9-4') < tab.indexOf('7-4'), tab);
  check('…two sides with one name are told apart by their ids', /Tigers \(team 601\)/.test(tab) && /Tigers \(team 603\)/.test(tab), tab);
  const d2 = pre(), [A2, H2] = d2.teamIds;
  d2.extra.standings = { tables: { 23: { rows: [{ ...row(H2, 'Owls', 12, 0), rk: 1 }, { ...row(602, 'Bulldogs', 10, 1), rk: 2 }, { ...row(A2, 'Hawks', 7, 4), rk: 3 }], legend: null } }, labels: { 23: 'Conference 23' } };
  const t2 = (txtOf(d2).split('Conference 23:')[1] || '').split('\n').slice(0, 5).join('\n');
  check('…Real\'s own ranks, where they differ, are kept as they were', /^\s+1\. /m.test(t2) && /^\s+3\. /m.test(t2) && !/listed by overall record/.test(t2), t2);
}
{ // MINUTES FROM HERE in a women's game: her, not his (the helper's STO @ LSU file: "well ahead of his usual load")
  const M = load(['minutesFromHere'], {}), A = 11, H = 22, tk = t => (t === A ? 'ATA' : 'LEC');
  const sv = o => Object.entries(o).map(([label, value]) => ({ label, value }));
  const St = { id: 1100, displayName: 'ATA One', firstName: 'ATA', lastName: 'One', position: 'G', teamId: A };
  const row = o => ({ playerId: St.id, teamId: A, player: St, position: 'G', started: 1, minutes: o.min, seconds: 0, didNotPlay: false, statValues: sv({ min: o.min, pts: 4, pf: o.pf || 0 }) });
  const logOf = m => ({ playerBoxScores: Array.from({ length: 10 }, () => ({ played: true, minutes: m, started: 1, gameResultLabel: 'W 70-64', statValues: sv({ min: m }) })) });
  const live = (mins, inj) => ({ live: true, game: { id: 1, sport: 'ncaaw', status: 'inprogress', period: 2, timeRemainingMinutes: 5, timeRemainingSeconds: 0, awayTeamId: A, homeTeamId: H, awayTeamScore: 30, homeTeamScore: 28 }, teamIds: [A, H], key: [St], feeds: [logOf(mins[1])], stats: { playerBoxScores: [row({ min: mins[0] })], stats: { injuries: inj || [] } } });
  const mf = d => M.minutesFromHere(d, { tk, sport: 'ncaaw', game: d.game }).join('\n');
  const a = mf(live([16, 20])), b = mf(live([10, 30], [{ player: { id: St.id, teamId: A }, status: 'Questionable', boxScoreLabel: 'Knee — questionable' }]));
  check('women\'s college: "well ahead of her usual load", "half her share"', /well ahead of her usual load/.test(a) && /half her share/.test(b) && !/\bhis\b/.test(a + b), [a, b]);
}
done();
