// 1.59 — the review's findings, each a check that fails on the build before the fix (b292d71): TURNOVER-DRIVEN SHORT FIELDS took the
// oldest games (a play-by-play summary has no time of its own); PERIOD GOAL DISTRIBUTION's "3rd-period goals" alias could never match (an
// earlier row takes it); SHORT REST & ROTATION left a 4-day turnaround out and compared the eleven with a match that wasn't the one before;
// SCORING SWINGS read "Putting Average" as higher-is-better; two lines' wording. Plain Node, the real script through tests/_script.js
// (V159R_FILE: another copy of the script, e.g. the build before the fix).
const fs = require('fs'), path = require('path');
const { load, check, done } = require('./_script');
const sv = o => Object.entries(o).map(([label, value]) => ({ label, value }));
const sec = (txt, name) => { const i = txt.indexOf('\n# ' + name); if (i < 0) return ''; const j = txt.indexOf('\n# ', i + 3); return txt.slice(i, j < 0 ? undefined : j); };
const FILE = process.env.V159R_FILE || path.join(__dirname, '..', 'real-predictor.user.js'), SRC = fs.readFileSync(FILE, 'utf8');
const S = load(['askedReadings', 'FIX_BUILT', 'fixCover', 'golfSwings', 'pname', 'diag'], {}, { file: FILE });
const A = 11, H = 22, T = { [A]: { id: A, key: 'ATA', name: 'Atalanta' }, [H]: { id: H, key: 'LEC', name: 'Lecce' } }, tk = t => (t === A ? 'ATA' : t === H ? 'LEC' : 'T' + t);
const NOW = new Date('2026-12-02T23:30:00Z'), days = n => new Date(+NOW - n * 864e5).toISOString();
const metaRow = (id, t, home, us, them, ago, sport, opp = 900 + id) => ({ id, sport, season: 2027, status: 'final', isClosed: true, dateTime: days(ago), homeTeamId: home ? t : opp, awayTeamId: home ? opp : t,
  homeTeamScore: home ? us : them, awayTeamScore: home ? them : us, homeTeam: home ? T[t] : { id: opp, key: 'O' + opp }, awayTeam: home ? { id: opp, key: 'O' + opp } : T[t] });
const mkD = (sport, o = {}) => { const metas = o.metas || [], of = t => metas.filter(m => m.homeTeamId === t || m.awayTeamId === t);
  const game = { id: 1, sport, season: 2027, status: 'scheduled', dateTime: NOW.toISOString(), awayTeamId: A, homeTeamId: H, awayTeam: T[A], homeTeam: T[H], period: 0, awayTeamScore: 0, homeTeamScore: 0 };
  return { game, live: false, stats: null, teamIds: [A, H], deep: o.deep || {}, key: [], feeds: [], players: { players: [] }, extra: { pastTalk: {}, ...(o.extra || {}) },
    teamData: [{ team: T[A] }, { games: of(A) }, T[A], { team: T[H] }, { games: of(H) }, T[H]], teamFeeds: [{ games: of(A) }, { games: of(H) }], flow: { sched: {}, perTeam: {}, sums: {} }, posts: { posts: [] }, postComments: [] }; };
const asked = d => { const L = []; S.askedReadings(d, L, { tk, sport: d.game.sport, solo: false, game: d.game, pools: {} }); return L.join('\n'); };
const XI = ids => Object.fromEntries(ids.map((id, k) => [String(k + 1), { id, firstName: 'P', lastName: 'n' + id, position: 'M' }]));

(async () => {
  // (1) the play-by-play summaries carry no time (pbpSummary's own shape): 12 of ATA's games, ids rising with the date as Real's do — the
  // newest 6 (ids 806–811) start at the 20, the oldest 6 (800–805) at the 80; the last 6 must be the newest
  {
    const metas = [], pbp = {}, dr = (n, pts, start) => [n, 6 * n, pts, 3, 2, 2, 3, 2, start * n, n];
    for (let i = 0; i < 12; i++) { const id = 811 - i; metas.push(metaRow(id, A, true, 20, 17, i + 1, 'nfl')); pbp[id] = { a: 900 + id, h: A, x: { h: { dr: i < 6 ? dr(10, 25, 20) : dr(10, 15, 80) }, a: { dr: dr(10, 15, 75) } } }; }
    const sf = sec(asked(mkD('nfl', { metas, extra: { pbp } })), 'TURNOVER-DRIVEN SHORT FIELDS');
    check('review: TURNOVER-DRIVEN SHORT FIELDS reads the last 6 games — dated from the game, a summary has no time — its drives start 20 yards out, 2.50 points a drive',
      sf.includes("ATA (last 6 play by play): its drives start 20 yards from the end zone on average (its opponents' 75), 2.50 points a drive (allows 1.50)"), sf);
  }
  // (2) "3rd-period goals" is LATE GOALS & EMPTY NETS' (an earlier row): PERIOD GOAL DISTRIBUTION's row holds no alias it can never reach
  {
    const row = (S.FIX_BUILT || []).find(b => b.to === 'PERIOD GOAL DISTRIBUTION');
    check('review: PERIOD GOAL DISTRIBUTION\'s row holds no "3rd-period goals / scoring" (LATE GOALS & EMPTY NETS takes them); "3rd-period total" and "scoreless 3rd-period goals" reach it',
      !!row && !row.re.test('3RD-PERIOD GOALS') && !row.re.test('THIRD PERIOD SCORING') && S.fixCover('3RD-PERIOD TOTAL', 'nhl', 8) === 'PERIOD GOAL DISTRIBUTION' && S.fixCover('SCORELESS 3RD-PERIOD GOALS', 'nhl', 8) === 'PERIOD GOAL DISTRIBUTION'
      && S.fixCover('3RD-PERIOD GOALS', 'nhl', 8) === 'LATE GOALS & EMPTY NETS', [row && row.re.source, S.fixCover('3RD-PERIOD TOTAL', 'nhl', 8)]);
  }
  // (3a) a Tuesday-to-Saturday turnaround is 4 days: ATA's 7 matches 4 and 7 days apart — the 4-day ones are the short rest
  {
    const deep = {}, metas = [], AGO = [1, 5, 12, 16, 23, 27, 34];
    AGO.forEach((ago, i) => { const id = 560 + i, s = i % 2 === 0 && i < 6; metas.push(metaRow(id, A, true, s ? 1 : 2, 0, ago, 'soccer'));
      deep[id] = { gameBoxScore: { teamBoxScores: [{ teamId: A, lineup: {}, statValues: sv({ sot: s ? 3 : 6, chance: s ? 9 : 14 }) }, { teamId: 900 + id, lineup: {}, statValues: sv({ sot: 3, chance: 9 }) }] }, playerBoxScores: [], metadata: {} }; });
    const rr = sec(asked(mkD('soccer', { deep, metas })), 'SHORT REST & ROTATION');
    check('review: SHORT REST & ROTATION counts a 4-day turnaround as short rest — under 5 days (3) 1.0 goals, 3.0 on target · 5½+ days (3) 2.0, 6.0', /after under 5 days' rest \(3\) 1\.0 goals, 3\.0 on target, 9\.0 shots · after 5½\+ days \(3\) 2\.0 goals, 6\.0 on target, 14\.0 shots/.test(rr), rr);
  }
  // (3b) a cup match between two read in full (in the list, not read): the newest match's eleven is no comparison against the one before the cup
  {
    const B = [601, 602, 603, 604, 605, 606, 607, 608, 609, 610, 611], R = [601, 602, 603, 604, 605, 606, 607, 621, 622, 623, 624];
    const deep = {}, metas = [metaRow(599, A, true, 1, 0, 4.5, 'soccer')], AGO = [1, 8, 11, 18, 21, 28, 31];
    AGO.forEach((ago, i) => { const id = 570 + i; metas.push(metaRow(id, A, true, 1, 0, ago, 'soccer'));
      deep[id] = { gameBoxScore: { teamBoxScores: [{ teamId: A, lineup: XI(i === 0 ? R : B), statValues: sv({ sot: 4, chance: 10 }) }, { teamId: 900 + id, lineup: {}, statValues: sv({ sot: 3, chance: 9 }) }] }, playerBoxScores: [], metadata: {} }; });
    const rr = sec(asked(mkD('soccer', { deep, metas })), 'SHORT REST & ROTATION');
    // short rest: the newest (3.5 days after the cup match — its eleven against the cup's: not read, no count), 8 (3 after 11), 18, 28 → changes 0.0 over the three compared
    check('review: …the eleven is compared only with the match played just before — after a cup match not read in full, no count (0.0 changes, not 1.0)', /after under 5 days' rest \(4\) 1\.0 goals, 4\.0 on target, 10\.0 shots, 0\.0 changes to the eleven/.test(rr), rr);
  }
  // (4) "Putting Average" (putts a hole): fewer is better, as with "Putts" — only strokes gained is higher-is-better
  {
    const EV = [[[68, 68, 68, 68], 1.70, '3'], [[70, 70, 70, 70], 1.80, '30'], [[69, 69, 69, 69], 1.72, 'T8'], [[72, 72, 72, 72], 1.82, 'CUT'], [[70, 70, 71, 71], 1.76, '20']];
    const log = EV.map(([r, pa, pos], k) => ({ gameId: 100 + k, dateTime: days(7 * (k + 1)), gameStatus: 'final', position: pos, roundScores: r, statValues: sv({ 'Putting Average': pa }) }));
    const sw = S.golfSwings({ key: [{ id: 1, displayName: 'G One' }], feeds: [{ playerBoxScores: log }] }, { id: 999 }, S.pname) || '';
    check('review: SCORING SWINGS reads "Putting Average" as fewer-is-better — his better putting weeks the 3rd and 8th (5.5), his worse the 30th and the cut (50.0)', sw.includes('average finish 5.5 in his better putting weeks (2), 50.0 in his worse (2;'), sw);
  }
  // (5) the words say what the numbers are
  check('review: XG & COMEBACKS\' heading — the 3x+ part is inside the 2x+ rows, not a split of them', !/the rows split 3x\+, 2x and less/.test(SRC) && /the 2x\+ rows with the 3x\+ part of them/.test(SRC));
  check('review: OFFENSIVE REBOUND RATE — the share is of the rebounds of its misses (offensive / (offensive + the other side\'s defensive)), not of the misses', !/of its own missed shots \(offensive rebounds/.test(SRC) && /of the rebounds of its own misses \(offensive rebounds/.test(SRC));
  check('nothing crashed', !Object.values(S.diag.items || {}).some(it => /crashed/i.test(it.kind)));
  done();
})();
