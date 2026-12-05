// 1.27 — the final review's findings on Grok's readings, each fixed and checked here (plain Node, the real script through _script.js):
//  free throws in team_stats are the MADE ones (the MATCHUP line gives them, the prompt says so — the tracker, the grading and the
//  pricing all count Real's fts made part); in-game basketball MIN has one source (MINUTES FROM HERE — MINUTES BY GAME SCRIPT's rows only
//  check its blowout cut); MLB strikeouts have one source (STRIKEOUT MATCHUP — the leash's own-K-rate figure only where it doesn't list
//  him); XG & COMEBACKS' xG line names its side and leaves all-zero boxes out; noteFix's add branch knows LIVE_PARTS; the learner's
//  "moved under" mark survives a tab still on 1.26.x (`built`); a thin play-by-play / tennis re-read is marked (tried once more a day
//  later, then kept for good — never read again on every reading); never more than 2 of Real's reads in flight anywhere (READ_MAX),
//  polls and comments through one pool. The boxes and feeds below are made up but shaped like Real's (the hoops ones as in
//  v126_hoops_unit.js; season-feed rows carry lines that must never be read).
const { load, check, done } = require('./_script');
const S = load(['brief', 'moreReadings', 'stateReadings', 'lgHoops', 'teamStatAlts', 'teamCount', 'READING_SYSTEM', 'noteFix', 'fixBuilt', 'getLearn', 'learnBlock', 'FIX_BUILT_V', 'livePart', 'diag']);
const A = 11, H = 22;
const T = { [A]: { id: A, key: 'ATA', name: 'Atalanta' }, [H]: { id: H, key: 'LEC', name: 'Lecce' } };
const tk = t => (t === A ? 'ATA' : t === H ? 'LEC' : 'T' + t);
const sv = o => Object.entries(o).map(([label, value]) => ({ label, value }));
const sec = (txt, name) => { const i = txt.indexOf('\n# ' + name); if (i < 0) return ''; const j = txt.indexOf('\n# ', i + 3); return txt.slice(i, j < 0 ? undefined : j); };
const line = (txt, re) => (txt.match(re) || [''])[0];
const clean = txt => !/undefined|NaN|Infinity|\[object/.test(txt);
const noLines = txt => !/13\.25|333\.25|555/.test(txt);
const NOW = new Date('2026-12-02T23:30:00Z');
const days = n => new Date(+NOW - n * 864e5).toISOString();
const f1 = v => v.toFixed(1);
const NAMES = ['One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight'], POS = ['G', 'G', 'F', 'F', 'C', 'G', 'F', 'C'];
const roster = t => NAMES.map((n, k) => ({ id: t * 100 + k, displayName: `${tk(t)} ${n}`, firstName: tk(t), lastName: n, position: POS[k] }));
const R = { [A]: roster(A), [H]: roster(H) };
const row = (t, p, o) => ({ playerId: p.id, teamId: t, player: p, position: p.position, started: o.st ? 1 : 0, minutes: o.min, seconds: 0, value: (o.min || 0) / 10, didNotPlay: false, injuryStatus: null,
  statValues: sv({ min: o.min, pts: o.pts ?? 0, reb: 0, oreb: 0, dreb: 0, ast: 0, fg: '0/0', '3fg': '0/0', fts: '0/0', pf: o.pf ?? 0 }) });
const mkGame = (id, t, home, us, them, ago, rows, tb = {}, otb = {}, periods = [], o = {}) => {
  const opp = o.opp ?? 900 + id, mine = { teamId: t, statValues: sv(tb) }, theirs = { teamId: opp, statValues: sv(otb) };
  return { meta: { id, sport: o.sport || 'nba', season: 2027, status: 'final', isClosed: true, dateTime: days(ago), homeTeamId: home ? t : opp, awayTeamId: home ? opp : t, homeTeamScore: home ? us : them, awayTeamScore: home ? them : us,
    homeTeam: home ? T[t] : { id: opp, key: 'O' + opp }, awayTeam: home ? { id: opp, key: 'O' + opp } : T[t], pointSpread: -13.25, overUnder: 333.25, awayMoneyline: 555 },
  full: { gameBoxScore: { teamBoxScores: home ? [theirs, mine] : [mine, theirs], periods }, playerBoxScores: rows, metadata: o.metadata || {} } };
};
const mkD = (sport, games, o = {}) => {
  const deep = {}, metas = [];
  for (const g of games) { deep[g.meta.id] = g.full; metas.push(g.meta); }
  const of = t => metas.filter(m => m.homeTeamId === t || m.awayTeamId === t);
  const game = { id: 1, sport, season: 2027, status: o.live ? 'inprogress' : 'scheduled', dateTime: NOW.toISOString(), awayTeamId: A, homeTeamId: H, awayTeam: T[A], homeTeam: T[H], ...(o.game || {}) };
  return { game, live: !!o.live, stats: o.stats || null, teamIds: [A, H], deep, key: o.key || [], feeds: o.feeds || [], players: { players: [] }, extra: { pastTalk: {}, pbp: {}, ...(o.extra || {}) },
    teamData: [{ team: T[A] }, { games: of(A) }, T[A], { team: T[H] }, { games: of(H) }, T[H]], teamFeeds: [{ games: of(A) }, { games: of(H) }], flow: o.flow || { sched: {}, perTeam: {}, sums: {} }, posts: { posts: [] }, postComments: [], polls: [] };
};
const more = d => { const L = []; S.moreReadings(d, L, { tk, when: NOW, sport: d.game.sport, solo: false, game: d.game }); return L.join('\n'); };
const RS = S.READING_SYSTEM;

// ===================================================================== free throws in team_stats are the made ones
{
  // ATA's 8 games on the road at 103 possessions, 20 of 25 free throws; LEC's 8 at home at 95, 18 of 25 (as v126_hoops_unit.js's MATCHUP)
  const tb = (fg, t3, ft, to) => ({ fg, '3fg': t3, fts: ft, oreb: 10, dreb: 30, to, pot: 15 });
  const games = [...Array.from({ length: 8 }, (_, k) => mkGame(400 + k, A, false, 110, 104, k + 1, [], tb('40/85', '10/30', '20/25', 17), tb('38/85', '9/30', '19/25', 17))),
    ...Array.from({ length: 8 }, (_, k) => mkGame(500 + k, H, true, 102, 98, k + 1, [], tb('37/80', '10/28', '18/25', 14), tb('36/80', '9/28', '17/25', 14)))];
  const d = mkD('nba', games), br = S.brief(d), pe = sec(br, 'PACE & EFFICIENCY'), mu = line(pe, /^MATCHUP tonight[^\n]*/m), lg = S.lgHoops('nba', d);
  const poss = (103 * 95) / lg.pace, ftA = (((25 / 103) * (25 / 95)) / lg.ftp) * poss, ftH = (((25 / 95) * (25 / 103)) / lg.ftp) * poss;
  const pA = (160 + 40 * lg.ft) / (200 + 40), pH = (144 + 40 * lg.ft) / (200 + 40); // (own makes and tries over the 8 games, pulled toward the league's 78% by 40 tries)
  check(`MATCHUP: free throws tried ATA ${f1(ftA)}, LEC ${f1(ftH)} → made at each side's FT% (80% and 73%, pulled toward the league's) ATA ${f1(ftA * pA)}, LEC ${f1(ftH * pH)} — named as team_stats' free throws`,
    mu.includes(`free throws tried ATA ${f1(ftA)}, LEC ${f1(ftH)} → made (team_stats' free throws: the tries × each side's FT%, its own pulled toward the league's) ATA ${f1(ftA * pA)} (${Math.round(100 * pA)}%), LEC ${f1(ftH * pH)} (${Math.round(100 * pH)}%)`) && Math.round(100 * pA) === 80 && Math.round(100 * pH) === 73,
    mu.slice(mu.indexOf('free throws tried')));
  check('…the section\'s heading says the made ones are team_stats\' free throws; nothing undefined, no line from the season-feed rows', /free throws expected: tried, and made — the made ones are team_stats' free throws/.test(pe) && clean(pe) && noLines(pe));
  check('the tracker / grading side counts made: Real\'s fts "19/25" is 19 for team_stats\' free throws (teamStatAlts → fts, the made part)',
    S.teamCount([{ teamId: A, statValues: sv({ fts: '19/25' }) }], [], A, S.teamStatAlts('free throws')) === 19);
  check('READING_SYSTEM: team_stats\' basketball list says free throws are MADE, never tried', /basketball: threes, rebounds, assists, turnovers, steals, blocks, fouls, free throws \(MADE, never tried: Real's box gives fts as made\/tried and counts the made ones\)/.test(RS));
  check('…the MATCHUP line is the base for free throws in team_stats by its "made" figure, never the tried one; THREE-POINT VARIANCE & FREE THROWS no longer sends team_stats\' free throws to its attempts',
    /the base for turnovers in team_stats and for free throws there — its "made" figure, never the tried one/.test(RS) && !/the base for turnovers and free throws in team_stats/.test(RS) && !/threes and free throws in team_stats/.test(RS) && /free throws drawn and conceded — attempts, with the made a game beside them/.test(RS));
}
// THREE-POINT VARIANCE & FREE THROWS: the made a game beside the attempts, and the heading
{
  const tb = (ft, oft) => ({ fg: '40/85', '3fg': '10/30', fts: ft, oreb: 10, dreb: 30, to: 14 });
  const fts = ['20/25', '15/20', '18/24', '12/16', '24/30', '23/31'];
  const games = fts.map((ft, k) => mkGame(600 + k, A, false, 110, 104, k + 1, [], tb(ft), { ...tb('19/25'), '3fg': '9/30' }));
  const tv = sec(more(mkD('nba', games, { key: [], feeds: [] })), 'THREE-POINT VARIANCE & FREE THROWS');
  // made 112 of 146 over 6 → 18.7 a game, 77%
  check('THREE-POINT VARIANCE & FREE THROWS: the attempts drawn with the made a game beside them (18.7, 77%)', /free-throw attempts drawn, newest first: 25, 20, 24, 16, 30, 31 \(avg 24\.3, 16–31; made 18\.7 a game, 77%\)/.test(tv), line(tv, / {2}free-throw[^\n]*/));
  check('…its heading sends team_stats\' free throws to the made ones (no "threes made and free throws in team_stats")', /team_stats' free throws are the made ones — the made a game here, PACE & EFFICIENCY's MATCHUP for tonight/.test(tv) && !/threes made and free throws in team_stats/.test(tv));
}

// ===================================================================== in-game basketball: MINUTES FROM HERE sets MIN
{
  // six NBA games read in full, ATA One's minutes after three quarters (two 15+, three within 6, one +10); tonight: the 4th, 11:00 left,
  // ATA up 17 (92-75), ATA One 28.5 minutes — MINUTES FROM HERE has him, so MINUTES BY GAME SCRIPT's rows are a check on its cut only
  const Q = [[20, 26], [-18, 28], [2, 36], [-4, 37], [5, 35], [10, 34]];
  const per = m3 => [{ label: '1st', awayTeamScore: 25 + m3, homeTeamScore: 25 }, { label: '2nd', awayTeamScore: 25, homeTeamScore: 25 }, { label: '3rd', awayTeamScore: 25, homeTeamScore: 25 }, { label: '4th', awayTeamScore: 25, homeTeamScore: 25 + m3 }];
  const games = Q.map(([m3, min], k) => mkGame(700 + k, A, false, 100, 100, k + 1, R[A].map((p, i) => row(A, p, { min: i === 0 ? min : 20, st: i < 5 })), {}, {}, per(m3)));
  const log = { playerBoxScores: Array.from({ length: 8 }, (_, k) => ({ played: true, minutes: 33, started: 1, gameResultLabel: k % 2 ? 'W 110-104' : 'L 100-103', statValues: sv({ min: 33 }) })) };
  const St = { ...R[A][0], teamId: A };
  const live = mkD('nba', games, { live: true, key: [St], feeds: [log], game: { period: 4, timeRemainingMinutes: 11, timeRemainingSeconds: 0, awayTeamScore: 92, homeTeamScore: 75 },
    stats: { playerBoxScores: [row(A, St, { min: 28.5, pf: 1, st: 1 })], stats: { injuries: [] }, gameBoxScore: { teamBoxScores: [], periods: [] } } });
  const txt = more(live), mh = sec(txt, 'MINUTES FROM HERE'), ms = sec(txt, 'MINUTES BY GAME SCRIPT');
  check('live, the 4th with ATA up 17: MINUTES FROM HERE has ATA One (blowout watch)', /ATA One 28\.5 min, 1 PF → about [\d.]+ total/.test(mh), line(mh, /ATA: [^\n]*/));
  check('…MINUTES BY GAME SCRIPT says in-game MINUTES FROM HERE sets MIN, and its after-the-3rd rows (the 15+ row too) are whole-game minutes — only a check on the size of its blowout cut',
    /IN-GAME: MINUTES FROM HERE sets MIN — its garbage-time cut is the blowout already; these rows are whole-game minutes, only a check on the size of that cut/.test(ms)
    && /\n {2}after the 3rd \(whole-game minutes — only a check on the size of MINUTES FROM HERE's blowout cut, never MIN itself\): within 6 36\.0 \(3 games\) · 15\+ either way 27\.0 \(2 games\)/.test(ms)
    && /\n {2}after the 3rd, each \(whole-game minutes — only a check/.test(ms), ms.split('\n').filter(l => /after the 3rd/.test(l)));
  const pre = sec(more(mkD('nba', games, { key: [St], feeds: [log] })), 'MINUTES BY GAME SCRIPT');
  check('…pre-game the rows are MIN\'s (no "only a check", no IN-GAME note)', /\n {2}after the 3rd: within 6 36\.0/.test(pre) && !/only a check|IN-GAME/.test(pre));
  const noMf = mkD('nba', games, { live: true, key: [St], feeds: [log] }); // (in-game, but MINUTES FROM HERE has no line — no clock in the game: its rows stay MIN's)
  check('…in-game without a MINUTES FROM HERE line the rows are not called a check', !sec(more(noMf), 'MINUTES FROM HERE') && !/only a check|IN-GAME/.test(sec(more(noMf), 'MINUTES BY GAME SCRIPT')));
  check('READING_SYSTEM: one instruction — in-game MINUTES FROM HERE sets MIN for every player it lists (a 15+ margin into the 4th included); MINUTES BY GAME SCRIPT and MINUTES WATCH only check its cut then; no "live, … use the 15+ row"',
    /in an in-game reading it sets MIN for every player it lists, a 15\+ margin going into the 4th included \(its garbage-time cut is that blowout\): MINUTES BY GAME SCRIPT's rows — the 15\+ row, an in-game "about N tonight" — and MINUTES WATCH then only check the size of its cut, and set MIN only for a player it doesn't list/.test(RS)
    && !/live, a 15\+ margin going into the 4th = use the 15\+ row/.test(RS) && /pre-game, weigh them by that chance \(its "about N tonight" figure\) when you set MIN/.test(RS) && /MINUTES BY GAME SCRIPT \(minutes when the side wins or loses by 20\+ and in games within 6: pre-game, set MIN/.test(RS)
    && /MINUTES WATCH: set every player's MIN from it first [^.;]*— in an in-game basketball reading MINUTES FROM HERE sets MIN for the players it lists instead/.test(RS));
}

// ===================================================================== MLB strikeouts: one source
check('READING_SYSTEM: the leash sets a starter\'s strikeouts only in college or for an MLB starter STRIKEOUT MATCHUP doesn\'t list; STRIKEOUT MATCHUP\'s matchup K replaces the leash\'s own-K-rate figure',
  /set every starting pitcher's IP \/ outs, batters faced, hits and walks allowed from it — and his strikeouts from its own-K-rate figure only in college baseball or for an MLB starter STRIKEOUT MATCHUP doesn't list —/.test(RS)
  && !/set every starting pitcher's IP \/ outs, batters faced, strikeouts, hits and walks allowed from it/.test(RS) && /start every starting pitcher's K in player_projections, and team_stats strikeouts \(by its pitchers\), there — its matchup K replaces the leash's own-K-rate figure/.test(RS));
// (the leash line itself — MLB says STRIKEOUT MATCHUP replaces its figure, college doesn't — is checked in v126_baseball_unit.js, with its fixture)

// ===================================================================== XG & COMEBACKS: the xG line names its side; all-zero boxes left out
{
  const mk = (id, t, home, xgF, xgA, zero) => mkGame(id, t, home, 1, 0, id % 10 + 1, [], zero ? { xG: '0', shots: 0, sog: 0 } : { xG: xgF, shots: 12, sog: 5 }, zero ? { xG: '0', shots: 0, sog: 0 } : { xG: xgA, shots: 8, sog: 3 }, [], { sport: 'soccer' });
  const games = [mk(100, A, true, '1.50', '0.80'), mk(101, A, false, '1.20', '1.00'), mk(102, A, true, '1.80', '0.60'), mk(103, A, false, null, null, true),
    mk(200, H, true, '0.90', '1.10'), mk(201, H, false, '1.00', '1.40'), mk(202, H, true, '0.80', '0.50')];
  const d = mkD('soccer', games.map(g => ({ ...g, meta: { ...g.meta, sport: 'soccer' } })));
  const L = []; S.stateReadings(d, L, { tk, sport: 'soccer', solo: false, game: d.game, pools: {} });
  const xc = sec(L.join('\n'), 'XG & COMEBACKS');
  check('XG & COMEBACKS without minute-by-minute lines (none from Real\'s momentum): each side\'s xG line starts with its side', /\nATA xG \(last 3 read in full\): 1\.50 a match for, 0\.80 against/.test(xc) && /\nLEC xG \(last 3 read in full\): 0\.90 a match for, 1\.00 against/.test(xc), xc.split('\n').slice(1));
  check('…the all-zero box (Real\'s for a game it has no stats for) is left out — 3 read in full, not 4 at 0.00 (1.13 for)', !/last 4 read in full/.test(xc) && !/1\.13 a match for/.test(xc) && clean(xc) && noLines(xc));
}

// ===================================================================== noteFix: a live-only part asked for in the add branch
{
  const names = { a: ['IND', 'Indiana', 'Pacers'], h: ['CLE', 'Cleveland', 'Cavaliers'] };
  const PRE = ['SCORING MODEL', 'FOUL LOAD', 'MINUTES WATCH', 'MINUTES BY GAME SCRIPT', 'INJURIES / STATUS'], LIVE = [...PRE, 'LIVE NOW', 'FOUL TROUBLE RIGHT NOW', 'MINUTES FROM HERE'];
  const N = {}, nba = (m, sections = PRE) => S.noteFix(N, { pick: 'p', reading: '', add: '', ...m }, { sport: 'nba', names, sections });
  for (let k = 0; k < 3; k++) nba({ reading: 'FOUL TROUBLE RIGHT NOW', add: 'FOUL TROUBLE RIGHT NOW: count the bonus fouls' });
  for (let k = 0; k < 2; k++) nba({ reading: 'SCORING MODEL', add: 'LIVE NOW: weigh the run' });
  check('pre-game misses asking (add) for FOUL TROUBLE RIGHT NOW ×3 and LIVE NOW ×2 — parts only in-game briefings have: "would have warned" once a miss, never a reading to build',
    N.fix.warned['FOUL TROUBLE RIGHT NOW']?.n === 3 && N.fix.warned['LIVE NOW']?.n === 2 && N.fix.warned['SCORING MODEL']?.n === 2 && !N.fix.add['FOUL TROUBLE RIGHT NOW'] && !N.fix.add['LIVE NOW'] && !Object.keys(N.fix.add).length, { warned: N.fix.warned, add: N.fix.add });
  nba({ reading: 'SCORING MODEL', add: 'FOUL TROUBLE RIGHT NOW: by the referee crew' }, LIVE);
  check('…an in-game briefing that had it: the ask is a take-deeper one, filed under its name with its words', N.fix.add['FOUL TROUBLE RIGHT NOW']?.what === 'by the referee crew' && N.fix.warned['FOUL TROUBLE RIGHT NOW']?.n === 3, { add: N.fix.add });
  const So = {}; S.noteFix(So, { pick: 'p', add: 'FOUL TROUBLE RIGHT NOW: who is in foul trouble' }, { sport: 'soccer', names, sections: ['GAME'] });
  check('…FOUL TROUBLE RIGHT NOW is basketball\'s: in soccer it stays an ask', So.fix.add['FOUL TROUBLE RIGHT NOW']?.n === 1 && !So.fix.warned['FOUL TROUBLE RIGHT NOW'] && S.livePart('FOUL TROUBLE RIGHT NOW', 'nba') && !S.livePart('FOUL TROUBLE RIGHT NOW', 'soccer'));
  nba({ add: 'REFEREE TENDENCIES: fouls called by this crew' });
  check('…an ask nothing has stays an ask', N.fix.add['REFEREE TENDENCIES']?.what === 'fouls called by this crew');
  const lb = (() => { const st = { settings: { minConf: 60, learn: true }, 'learn:nba': { games: 4, calibV: 2, rec: {}, calib: {}, fix: N.fix } }; return load(['learnBlock'], st).learnBlock('nba'); })();
  check('…so learnBlock names FOUL TROUBLE RIGHT NOW among the readings to weigh more, and LIVE NOW not as one to build', /weigh these more: [^\n]*FOUL TROUBLE RIGHT NOW ×3/.test(lb) && !/not in the briefing yet[^\n]*LIVE NOW/.test(lb), lb.split('\n').filter(l => /weigh these more|not in the briefing/.test(l)));
}

// ===================================================================== the learner's mark survives a tab still on 1.26.x
{
  const rec = fix => ({ games: 6, calibV: 2, rec: {}, calib: {}, fix });
  // a take-deeper ask under MINUTES FROM HERE (since 2) filed by 1.27, then the record written back whole by a 1.26.2 tab: v 1, built kept
  const st = { settings: { minConf: 60, learn: true }, 'learn:nba': rec({ misses: 1, warned: {}, add: { 'MINUTES FROM HERE': { n: 1, what: 'also count the bonus fouls', last: 'p', at: 5 } }, v: 1, built: 2 }) };
  const S1 = load(['getLearn'], st), F = S1.getLearn('nba').fix;
  check('after a 1.26.x tab wrote the record back (v 1, built 2): 1.27 keeps the take-deeper ask under MINUTES FROM HERE, its words too — nothing moved to "would have warned"',
    F.add['MINUTES FROM HERE']?.what === 'also count the bonus fouls' && !F.warned['MINUTES FROM HERE'] && F.built === S.FIX_BUILT_V, F);
  const st2 = { settings: { minConf: 60, learn: true }, 'learn:nba': rec({ misses: 1, warned: {}, add: { 'MINUTES FROM HERE': { n: 2, what: 'minutes left by the margin', last: 'p', at: 5 } }, v: 1 }) };
  const F2 = load(['getLearn'], st2).getLearn('nba').fix;
  check('…a 1.26 record (v 1, no built) asking for MINUTES FROM HERE — built in 1.27 — still moves it once to "would have warned", and is saved with built 2',
    F2.warned['MINUTES FROM HERE']?.n === 2 && !F2.add['MINUTES FROM HERE'] && st2['learn:nba'].fix.built === S.FIX_BUILT_V && st2['learn:nba'].fix.v === S.FIX_BUILT_V, F2);
  const st3 = { settings: { minConf: 60, learn: true }, 'learn:nba': rec({ misses: 1, warned: {}, add: { 'MINUTES FROM HERE': { n: 1, what: 'x', last: 'p', at: 5 } }, v: 2 }) };
  load(['getLearn'], st3).getLearn('nba');
  check('…a record 1.27 marked before `built` existed (v 2) is saved once with built set, its take-deeper ask kept', st3['learn:nba'].fix.built === S.FIX_BUILT_V && st3['learn:nba'].fix.add['MINUTES FROM HERE']?.what === 'x');
  const N = {}; S.noteFix(N, { pick: 'p', add: 'TRANSITION DEFENSE: x' }, { sport: 'nba', names: { a: ['IND'], h: ['CLE'] }, sections: ['GAME'] });
  check('…a new record carries built as well as v', N.fix.v === S.FIX_BUILT_V && N.fix.built === S.FIX_BUILT_V, N.fix);
  // the stale tab's own code path: a 1.26.x fixBuilt sets v to its own 1 and leaves built alone — then this version's fixBuilt moves nothing
  const L = { fix: { misses: 1, warned: {}, add: { 'MINUTES FROM HERE': { n: 1, what: 'y', at: 1 } }, v: 1, built: 2 } };
  check('fixBuilt: from the higher of v and built — nothing moved, both marked', !S.fixBuilt(L, 'nba').length && L.fix.add['MINUTES FROM HERE'] && L.fix.v === S.FIX_BUILT_V && L.fix.built === S.FIX_BUILT_V);
}

// ===================================================================== collect(): a thin tennis re-read, Real's reads at most 2 in flight
const realNow = Date.now; let skew = 0; Date.now = () => realNow() + skew;
(async () => {
  { // tennis: summaries saved before TN_V (no pv) that Real answers with no plays at all — marked, not read again on every reading
    const USA = 312911, ESP = 152926, PA = 4329433, PH = 4329426, PZ = 4329427;
    const FLAG = { [USA]: { id: USA, key: 'USA', name: 'USA' }, [ESP]: { id: ESP, key: 'ESP', name: 'Spain' } };
    const TP = { [PA]: { id: PA, sport: 'tennis', teamId: USA, firstName: 'Ben', lastName: 'Shelton', displayName: 'B. Shelton', overallRank: 4 }, [PH]: { id: PH, sport: 'tennis', teamId: ESP, firstName: 'Carlos', lastName: 'Alcaraz', displayName: 'C. Alcaraz', overallRank: 3 }, [PZ]: { id: PZ, sport: 'tennis', teamId: USA, firstName: 'Tom', lastName: 'Zed', displayName: 'T. Zed', overallRank: 30 } };
    const tRow = (id, k, aw, hm) => ({ id, sport: 'tennis', status: 'final', isClosed: true, dateTime: new Date(realNow() - (k + 1) * 864e5).toISOString(), awayTeamId: TP[aw].teamId, homeTeamId: TP[hm].teamId, awayTeam: FLAG[TP[aw].teamId], homeTeam: FLAG[TP[hm].teamId], awayPlayerId: aw, homePlayerId: hm, awayPlayer: TP[aw], homePlayer: TP[hm], additionalInfo: { awayScoreInfo: { setScores: [{ score: 6, isWinner: true }] }, homeScoreInfo: { setScores: [{ score: 2 }] } } });
    const store = { settings: { minConf: 60, learn: false, apiKey: 'sk-ant-test' } }, asked = [], methods = new Set();
    const fetch = async (url, init = {}) => {
      skew += 250; methods.add(String(init.method || 'GET').toUpperCase());
      const u = new URL(url), p = u.pathname; asked.push(p + u.search);
      let body = {};
      if (p === '/games/1/sport/tennis/light') body = { game: { id: 1, sport: 'tennis', season: 2026, status: 'scheduled', dateTime: new Date(realNow() + 3600e3).toISOString(), awayTeamId: USA, homeTeamId: ESP, awayTeam: FLAG[USA], homeTeam: FLAG[ESP], awayPlayerId: PA, homePlayerId: PH, awayPlayer: TP[PA], homePlayer: TP[PH], additionalInfo: { bestOf: 3 } } };
      else if (p === `/teams/${USA}/sport/tennis/recentgames`) body = { games: [700, 701].map((id, k) => tRow(id, k, PA, PZ)) };
      else if (p === `/teams/${ESP}/sport/tennis/recentgames`) body = { games: [tRow(800, 0, PH, PZ)] };
      else if (/^\/games\/\d+\/sport\/tennis\/feed$/.test(p) && u.searchParams.get('view') === 'all') { const id = +p.split('/')[2]; body = { game: id >= 800 ? tRow(id, 0, PH, PZ) : tRow(id, 0, PA, PZ), plays: [] }; }
      return { status: 200, ok: true, headers: { get: () => null }, json: async () => body, text: async () => JSON.stringify(body) };
    };
    const Rt = load(['collect', 'wrappedFetch'], store, { fetch, win: { XMLHttpRequest: class { open() {} setRequestHeader() {} send() {} } }, setTimeout: (fn, ms) => (ms >= 8000 ? 0 : setTimeout(fn, Math.min(ms, 2))) });
    await Rt.wrappedFetch('https://web.realapp.com/livefeed/all/feed', { headers: { 'real-request-token': 'dummy' } });
    const old = { a: PA, h: PZ, ended: true, S: { away: { sg: 1, held: 1 }, home: { sg: 1, held: 1 } }, sets: [[1, 6, 2, 0, '']], games: 1 };
    for (const id of [700, 701, 800]) store[`tn2:${id}`] = JSON.stringify(id >= 800 ? { ...old, a: PH } : old);
    const feeds = () => asked.filter(x => /\/feed\?/.test(x) && /view=all/.test(x)).map(x => +x.split('/')[2]).sort((a, b) => a - b);
    const d1 = await Rt.collect(1, 'tennis', () => {}), n1 = feeds(), s700 = JSON.parse(store['tn2:700']);
    check('tennis: three summaries saved before every point was kept, Real answering their feeds with no plays — read once each, kept for the reading, marked thin (no pv)', n1.join() === '700,701,800' && !!d1?.extra?.tennis?.[700] && s700.thin === 1 && s700.pv === undefined, { n1, thin: s700.thin });
    asked.length = 0; await Rt.collect(1, 'tennis', () => {}); const n2 = feeds();
    check('…the next reading reads none of them again (it read them on every reading)', !n2.length, n2);
    for (const id of [700, 701, 800]) { const c = JSON.parse(store[`tn2:${id}`]); c.thinAt -= 864e5 + 60000; store[`tn2:${id}`] = JSON.stringify(c); }
    asked.length = 0; await Rt.collect(1, 'tennis', () => {}); const n3 = feeds();
    for (const id of [700, 701, 800]) { const c = JSON.parse(store[`tn2:${id}`]); c.thinAt -= 864e5 + 60000; store[`tn2:${id}`] = JSON.stringify(c); }
    asked.length = 0; await Rt.collect(1, 'tennis', () => {}); const n4 = feeds();
    check('…a day later once more, then never again (two empty answers: kept for good)', n3.join() === '700,701,800' && !n4.length && JSON.parse(store['tn2:700']).thin === 2, { n3, n4 });
    check('tennis: GET only', methods.size === 1 && methods.has('GET'), [...methods]);
  }
  { // polls and the comments under posts: one pool — never more than 2 of Real's reads in flight, Real answering slowly
    const store = { settings: { minConf: 60, learn: false, apiKey: 'sk-ant-test' } }, methods = new Set();
    let inflight = 0, max = 0, pollsAsked = 0, commentsAsked = 0;
    const g = { id: 1, sport: 'nba', season: 2026, status: 'scheduled', dateTime: new Date(realNow() + 3600e3).toISOString(), awayTeamId: A, homeTeamId: H, awayTeam: T[A], homeTeam: T[H] };
    const fetch = async (url, init = {}) => {
      skew += 250; methods.add(String(init.method || 'GET').toUpperCase());
      const u = new URL(url), p = u.pathname;
      inflight++; max = Math.max(max, inflight);
      try {
        let body = {};
        if (p === '/games/1/sport/nba/light') body = { game: g };
        else if (p === '/games/1/sport/nba/posts') body = { posts: Array.from({ length: 6 }, (_, k) => ({ id: 9000 + k, commentCount: 5 + k, additionalInfo: { pollId: 7000 + k } })) };
        else if (/^\/polls\//.test(p)) { pollsAsked++; await new Promise(r => setTimeout(r, 15)); body = { poll: { id: +p.split('/')[2] } }; }
        else if (/^\/comments\/type\/post\//.test(p)) { commentsAsked++; await new Promise(r => setTimeout(r, 15)); body = { comments: [] }; }
        return { status: 200, ok: true, headers: { get: () => null }, json: async () => body, text: async () => JSON.stringify(body) };
      } finally { inflight--; }
    };
    const Rp = load(['collect', 'wrappedFetch', '~readsOut'], store, { fetch, win: { XMLHttpRequest: class { open() {} setRequestHeader() {} send() {} } }, setTimeout: (fn, ms) => (ms >= 8000 ? 0 : setTimeout(fn, Math.min(ms, 2))) });
    await Rp.wrappedFetch('https://web.realapp.com/livefeed/all/feed', { headers: { 'real-request-token': 'dummy' } });
    inflight = 0; max = 0;
    const d = await Rp.collect(1, 'nba', () => {});
    check('collect(): 6 polls and 6 posts\' comments read (one pool) — never more than 2 of Real\'s reads in flight (two pools side by side had 4)', pollsAsked === 6 && commentsAsked === 6 && max <= 2 && max === 2 && d?.polls?.length === 6 && d.postComments.length === 6 && d.postComments.every((c, i) => c?.post?.id === 9000 + 5 - i), { pollsAsked, commentsAsked, max });
    check('…every slot given back once the reading is gathered', Rp.readsOut === 0, Rp.readsOut);
    check('polls / comments: GET only', methods.size === 1 && methods.has('GET'), [...methods]);
  }
  { // READ_MAX anywhere: six reads started at once from separate callers (a reading's pool, the live check…) — 2 in flight at most;
    // a read waiting for a fresh sign-in after a 401 gives its slot back while it waits
    const store = { settings: { minConf: 60, learn: false, apiKey: 'sk-ant-test' } };
    let inflight = 0, max = 0, refuse = false, refused = 0;
    const fetch = async (url, init = {}) => {
      skew += 250; inflight++; max = Math.max(max, inflight);
      try {
        await new Promise(r => setTimeout(r, 10));
        if (refuse && /\/games\/99\//.test(url)) { refused++; return { status: 401, ok: false, headers: { get: k => (/content-type/i.test(k) ? 'application/json' : null) }, json: async () => ({}), text: async () => '{}' }; }
        return { status: 200, ok: true, headers: { get: () => null }, json: async () => ({ ok: url }), text: async () => '{}' };
      } finally { inflight--; }
    };
    const Rr = load(['realGetRaw', 'wrappedFetch', '~readsOut', '~appHeaders'], store, { fetch, win: { XMLHttpRequest: class { open() {} setRequestHeader() {} send() {} } }, setTimeout: (fn, ms) => (ms >= 8000 ? 0 : setTimeout(fn, Math.min(ms, 2))) });
    await Rr.wrappedFetch('https://web.realapp.com/livefeed/all/feed', { headers: { 'real-request-token': 'dummy' } });
    inflight = 0; max = 0;
    const got = await Promise.all(Array.from({ length: 6 }, (_, k) => Rr.realGetRaw(`/games/${k}/sport/nba/light`)));
    check('six reads started together: all answered, never more than 2 in flight, every slot given back', got.every(x => x && x.ok) && max === 2 && Rr.readsOut === 0, { max, out: Rr.readsOut });
    refuse = true;
    const waiting = Rr.realGetRaw('/games/99/sport/nba/light'); // (Real refuses a kind of read it answered a moment ago: the sign-in has run out — dropped, and the read waits for Real's page to send a fresh one)
    for (let i = 0; i < 50 && !(refused && !Rr.appHeaders); i++) await new Promise(r => setTimeout(r, 5));
    check('a read waiting for a fresh sign-in after a 401 holds no slot while it waits', refused === 1 && !Rr.appHeaders && Rr.readsOut === 0, { refused, out: Rr.readsOut });
    refuse = false;
    await Rr.wrappedFetch('https://web.realapp.com/livefeed/all/feed', { headers: { 'real-request-token': 'fresh' } }); // (Real's page signs in again: the read goes on)
    const after = await waiting;
    check('…and when Real\'s page signs in again it reads (taking a slot again) and gives it back', after && after.ok && Rr.readsOut === 0, { after, out: Rr.readsOut });
  }
  const crashed = Object.values(S.diag.items || {}).filter(it => /reading section crashed|play-by-play reading crashed/i.test(it.kind)).map(it => `${it.kind}: ${it.detail}`);
  check('no reading section crashed along the way', !crashed.length, crashed);
  Date.now = realNow;
  done();
})();
