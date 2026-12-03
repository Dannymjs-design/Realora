// 1.26 — Grok's tennis readings (Batch 6), each with its numbers worked out by hand:
//  every point from Real's set histories (each Set play's additionalInfo.pointHistory: server, winner, the game and set score after each
//  point — tennisSummary's `P`, stamped `pv` = TN_V): holds, breaks, break points, service and return points, tiebreak points, so
//  SERVE & RETURN and the grading of breaks no longer lean on the 3–5 notable Game plays Real lists; a summary saved before it is read
//  once more (at most TN_AGAIN = 6 a player, GET only); the won / endedEarly fix (a win where the opponent retired is a win, Real's
//  winnerQualifier first); MATCH SET-UP's games a match, after the 1st set, opponents by Real's rank, each player's load; and SETS &
//  TOTAL GAMES MODEL (an exact set and match recursion from both players' hold and point rates — the numbers from py/model.py).
// The feeds and match rows are made up but shaped like the captured ones (game.awayTeam a flag, awayPlayer the player; a Set play's
// pointHistory with "0" / "15" / "30" / "40" / "AD" and plain numbers in a tiebreak; setScores with isWinner and tiebreak).
const { load, check, done } = require('./_script');
const S = load(['tennisSummary', 'tennisNum', 'tnPWhole', 'tnWhole', 'tnGames', 'tbWin', 'setDist', 'matchDist', 'matchOf', 'tnState', 'tnWinner', 'tnWon', 'endedEarly', 'tnWalkover', 'tnMins', 'tennisModel',
  'moreReadings', 'playReadings', 'playerSides', 'TN_V', 'TN_AGAIN', 'READING_SYSTEM', 'fixCover', 'diag']);
const USA = 312911, ESP = 152926, DEU = 141531, ITA = 222000, A = 4329433, H = 4329426, Z = 4329427, SIN = 4329450, RUUD = 4329460;
const pl = (id, first, last, teamId, rank) => ({ id, sport: 'tennis', teamId, firstName: first, lastName: last, displayName: `${first[0]}. ${last}`, isMatchPlayer: true, overallRank: rank });
const P = { [A]: pl(A, 'Ben', 'Shelton', USA, 4), [H]: pl(H, 'Carlos', 'Alcaraz', ESP, 3), [Z]: pl(Z, 'Alexander', 'Zverev', DEU, 1), [SIN]: pl(SIN, 'Jannik', 'Sinner', ITA, 2), [RUUD]: pl(RUUD, 'Casper', 'Ruud', 999, 12) };
const FLAG = { [USA]: { id: USA, key: 'USA', name: 'USA' }, [ESP]: { id: ESP, key: 'ESP', name: 'Spain' }, [DEU]: { id: DEU, key: 'DEU', name: 'Germany' }, [ITA]: { id: ITA, key: 'ITA', name: 'Italy' }, 999: { id: 999, key: 'NOR', name: 'Norway' } };
const clean = t => !/undefined|NaN|Infinity|\[object/.test(t);
const sec = (txt, name) => { const i = txt.indexOf('\n# ' + name); if (i < 0) return ''; const j = txt.indexOf('\n# ', i + 3); return txt.slice(i, j < 0 ? undefined : j); };

// ===================================================================== a Set play's point history, built game by game
const STR = ['0', '15', '30', '40'];
const gameScore = (s, r) => (s >= 3 && r >= 3 ? (s === r ? ['40', '40'] : s > r ? ['AD', '40'] : ['40', 'AD']) : [STR[s], STR[r]]);
/** One set's pointHistory: games = [[server 'away'|'home', 'sssrs' — s: the server wins the point, r: the receiver]], then a tiebreak's points as [server, winner]. */
function setHistory(games, tb = []) {
  const rows = []; let sa = 0, sh = 0;
  for (const [srv, seq] of games) {
    const rcv = srv === 'away' ? 'home' : 'away'; let s = 0, r = 0;
    for (const c of seq) {
      if (c === 's') s++; else r++;
      const won = (s >= 4 || r >= 4) && Math.abs(s - r) >= 2, w = c === 's' ? srv : rcv;
      if (won) { if (w === 'away') sa++; else sh++; rows.push({ isGameWon: true, gameTarget: 6, awaySetScore: sa, homeSetScore: sh, awayGameScore: '0', homeGameScore: '0', serverQualifier: srv, winningQualifier: w }); break; }
      const [ms, mr] = gameScore(s, r), [ag, hg] = srv === 'away' ? [ms, mr] : [mr, ms];
      rows.push({ isGameWon: false, gameTarget: 6, awaySetScore: sa, homeSetScore: sh, awayGameScore: ag, homeGameScore: hg, serverQualifier: srv, winningQualifier: w });
    }
  }
  let ta = 0, th = 0;
  tb.forEach(([srv, w], k) => { if (w === 'away') ta++; else th++; const last = k === tb.length - 1; if (last) { if (w === 'away') sa++; else sh++; }
    rows.push({ isGameWon: last, gameTarget: 7, awaySetScore: sa, homeSetScore: sh, awayGameScore: last ? '0' : String(ta), homeGameScore: last ? '0' : String(th), serverQualifier: srv, winningQualifier: w }); });
  return rows;
}
const HOLD = 'ssss', HOLD15 = 'ssrss', BRK = 'rrrr', BRK_BP = 'rrrsr'; // (BRK_BP: 0-40, saves one, broken at 15-40)
// set 1, 6-2 to the away player: servers home, away, … — away holds all 4, home holds games 1 and 5, is broken in 3 (to love) and 7 (saving one)
const set1 = setHistory([['home', HOLD], ['away', HOLD], ['home', BRK], ['away', HOLD15], ['home', HOLD15], ['away', HOLD], ['home', BRK_BP], ['away', HOLD]]);
// set 2, 7-6: 12 games (each holds 4 of 6, breaks twice), then a 16-point tiebreak 9-7 to away (a server on every point)
const set2games = [['home', HOLD], ['away', HOLD], ['home', BRK], ['away', 'rrrr'], ['home', HOLD], ['away', HOLD], ['home', HOLD], ['away', 'rrsrr'], ['home', BRK], ['away', HOLD], ['home', HOLD], ['away', HOLD]];
const tbSeq = [['home', 'home'], ['away', 'away'], ['away', 'home'], ['home', 'away'], ['home', 'home'], ['away', 'away'], ['away', 'away'], ['home', 'home'], ['home', 'away'], ['away', 'home'], ['away', 'away'], ['home', 'home'], ['home', 'away'], ['away', 'home'], ['away', 'away'], ['home', 'away']];
const set2 = setHistory(set2games, tbSeq);
const match = (id, aw, hm, more = {}) => ({ id, sport: 'tennis', status: 'final', isClosed: true, awayTeamId: P[aw].teamId, homeTeamId: P[hm].teamId, awayTeam: FLAG[P[aw].teamId], homeTeam: FLAG[P[hm].teamId], awayPlayerId: aw, homePlayerId: hm, awayPlayer: P[aw], homePlayer: P[hm], ...more });
const feed = (g, sets, games = []) => ({ game: g, plays: [...sets.map(([n, a, h, hist, dur]) => ({ id: 2e9 + n, type: 'Set', additionalInfo: { setNumber: n, setGamesAway: a, setGamesHome: h, isTiebreak: a + h === 13, durationDisplay: dur, pointHistory: hist } })), ...games] });
const notable = { id: 1, type: 'Game', additionalInfo: { server: 'away', isBreak: false, aceCount: 2, points: [{ server: 'away', winner: 'away', awayScore: 15, homeScore: 0, isAce: true, isDoubleFault: false, firstServeFault: false }, { server: 'away', winner: 'away', awayScore: 30, homeScore: 0, isAce: true, isDoubleFault: false, firstServeFault: false }, { server: 'away', winner: 'home', awayScore: 30, homeScore: 15, isAce: false, isDoubleFault: false, firstServeFault: true }, { server: 'away', winner: 'away', awayScore: 40, homeScore: 15, isAce: false, isDoubleFault: false, firstServeFault: false }, { server: 'away', winner: 'away', awayScore: 50, homeScore: 15, isAce: false, isDoubleFault: false, firstServeFault: false }] } };
const g1 = match(135097, A, H, { additionalInfo: { bestOf: 3, winnerQualifier: 'away' } });
const tn = S.tennisSummary(feed(g1, [[1, 6, 2, set1, '50m'], [2, 7, 6, set2, '1h 7m']], [notable]));

check('every point of the two sets: Shelton (away) held 8 of 10, Alcaraz (home) 6 of 10; 16 tiebreak points (9-7)', tn.P.away.held === 8 && tn.P.away.sg === 10 && tn.P.home.held === 6 && tn.P.home.sg === 10 && tn.P.away.tbp + tn.P.home.tbp === 16 && tn.P.away.tbw + (tn.P.home.tbp - tn.P.home.tbw) === 9, { away: tn.P.away, home: tn.P.home });
check('break points from the score before each point: Alcaraz faced 3 in set 1 (0-40 to love = 3, saved none; then 0-40, saved one, broken at 15-40 = 2) …', tn.P.home.bpf >= 5 && tn.P.home.bps === 1, tn.P.home);
check('…and the summary carries the version, every game found (21: 8 + 12 + the tiebreak) and its sets with their times', tn.pv === S.TN_V && S.TN_V === 1 && tn.pg === 21 && tn.sets.map(r => `${r[1]}-${r[2]} ${r[4]}`).join(', ') === '6-2 50m, 7-6 1h 7m', { pv: tn.pv, pg: tn.pg, sets: tn.sets });
check('Real listed one notable game only, so the notable-games count is not whole — but every point is (tnPWhole)', !S.tnWhole(tn) && S.tnPWhole(tn));
check('breaks of serve are graded from every point: Shelton broke 4 times, Alcaraz 2 — without every game listed as a notable one', S.tennisNum(tn, 'a', 'breaks of serve') === 4 && S.tennisNum(tn, 'h', 'breaks of serve') === 2 && S.tennisNum(tn, 'a', 'aces') === null, [S.tennisNum(tn, 'a', 'breaks of serve'), S.tennisNum(tn, 'h', 'breaks of serve')]);
check('the notable games\' break points read Real\'s 15 / 30 / 40 / 50 (advantage): a hold to 15 from 40-15 is no break point', tn.S.away.bpf === 0 && tn.S.away.ace === 2, tn.S.away);
check('a feed with Set plays but no notable game with a server still gives a summary (every point), stamped with the version',
  (() => { const t = S.tennisSummary(feed(g1, [[1, 6, 2, set1, '50m']])); return t && t.games === 0 && t.P.away.sg === 4 && t.pv === 1; })());
check('a feed with no point history at all is stamped too (never asked for again) and has no P', (() => { const t = S.tennisSummary({ game: g1, plays: [notable, { id: 9, type: 'Set', additionalInfo: { setNumber: 1, setGamesAway: 6, setGamesHome: 4 } }] }); return t && t.pv === 1 && !t.P; })());

// ===================================================================== the set and match maths (py/model.py's numbers)
{
  const m = S.matchDist(0.80, 0.80, 0.64, 0.64, 3);
  check(`holds .80 / .80, service points .64 / .64, best of 3: match ${(100 * m.win).toFixed(1)}%, a tiebreak in a set ${(100 * m.tbSet).toFixed(1)}%, ${m.gps.toFixed(2)} games a set, a deciding set ${(100 * m.decider).toFixed(1)}%, total ${m.mean.toFixed(1)}`,
    Math.abs(m.win - 0.5) < 1e-9 && Math.abs(m.tbSet - 0.217) < 0.0005 && Math.abs(m.gps - 10.21) < 0.005 && Math.abs(m.decider - 0.5) < 1e-9 && Math.abs(m.mean - 25.53) < 0.01 && m.q25 === 20 && m.q75 === 31);
  const n = S.matchDist(0.86, 0.81, 0.68, 0.64, 3);
  check(`holds .86 / .81, points .68 / .64: a set ${(100 * n.pset).toFixed(1)}%, the match ${(100 * n.win).toFixed(1)}%, at least one tiebreak ${(100 * n.anyTb).toFixed(1)}%, total ${n.mean.toFixed(1)}`,
    Math.abs(n.pset - 0.603) < 0.0005 && Math.abs(n.win - 0.652) < 0.0005 && Math.abs(n.anyTb - 0.504) < 0.0005 && Math.abs(n.mean - 25.69) < 0.01 && Math.abs(n.ptb - 0.563) < 0.0005);
  const f = S.matchDist(0.80, 0.80, 0.64, 0.64, 5);
  check(`best of 5 at .80 / .80: a deciding (5th) set ${(100 * f.decider).toFixed(1)}%, set scores 3-0 12.5%, 3-2 18.75%`, Math.abs(f.decider - 0.375) < 1e-9 && Math.abs(f.scores['3-0'] - 0.125) < 1e-9 && Math.abs(f.scores['3-2'] - 0.1875) < 1e-9);
  check('a tiebreak at an even point is a coin flip; at .55 a point it is well above .55', Math.abs(S.tbWin(0.5) - 0.5) < 1e-12 && S.tbWin(0.55) > 0.6 && S.tbWin(0.55) < 0.7, S.tbWin(0.55));
  const sd = S.setDist(0.8, 0.8, 0.5, 'A', 5, 5); const tot = sd.reduce((a, e) => a + e[2], 0);
  check('a set from 5-5 ends 7-5 or goes to the tiebreak (13 games), and its chances add up to 1', Math.abs(tot - 1) < 1e-12 && sd.every(e => e[1] === 12 || e[1] === 13), sd.map(e => `${e[0]} ${e[1]} ${e[2].toFixed(3)}`));
  const live = S.matchDist(0.86, 0.81, 0.68, 0.64, 3, { sa: 1, sb: 0, done: 10, ga: 3, gb: 2, srv: 'A' });
  check(`live from a set up and 3-2 with the leader serving: the match ${(100 * live.win).toFixed(1)}% (above the ${(100 * n.win).toFixed(1)}% at the start), at least 15 games, no 0-2`, live.win > 0.9 && live.q25 >= 15 && !live.scores['0-2'], live.scores);
  const st = S.tnState({ additionalInfo: { awayScoreInfo: { isServing: true, setScores: [{ games: 7, isWinner: true, tiebreak: 7 }, { games: 3, isWinner: false }] }, homeScoreInfo: { setScores: [{ games: 6, isWinner: false, tiebreak: 5 }, { games: 2, isWinner: false }] } } });
  check('the live state from Real\'s score infos: a set up (7-6 counted 13 games, a tiebreak played), 3-2 in the 2nd, the away player serving', st.sa === 1 && st.sb === 0 && st.done === 13 && st.tb && st.ga === 3 && st.gb === 2 && st.srv === 'A', st);
}

// ===================================================================== a match won when the other player retired; walkovers
{
  const ret = match(77, RUUD, A, { additionalInfo: { bestOf: 3, winnerQualifier: 'home', awayScoreInfo: { setScores: [{ games: 6, isWinner: true }, { games: 1, isWinner: false }] }, homeScoreInfo: { setScores: [{ games: 4, isWinner: false }, { games: 2, isWinner: false }] } } });
  const r = S.playerSides(ret);
  check('4-6 2-1 and Ruud retired: Real says the home player won — a win for Shelton, a match that ended early', S.tnWinner(r) === 'home' && S.tnWon(r, A) === true && S.tnWon(r, RUUD) === false && S.endedEarly(r) === true);
  const noQ = S.playerSides({ ...ret, additionalInfo: { ...ret.additionalInfo, winnerQualifier: undefined } });
  check('without Real\'s winner the sets decide (1-0 in finished sets for Ruud) — and a full 6-4 6-3 is not early', S.tnWinner(noQ) === 'away' && S.endedEarly(S.playerSides(match(78, A, H, { additionalInfo: { bestOf: 3, winnerQualifier: 'away', awayScoreInfo: { setScores: [{ games: 6, isWinner: true }, { games: 6, isWinner: true }] }, homeScoreInfo: { setScores: [{ games: 4 }, { games: 3 }] } } }))) === false);
  const wo = S.playerSides(match(79, A, Z, { additionalInfo: { bestOf: 3, winnerQualifier: 'away', awayScoreInfo: { setScores: [] }, homeScoreInfo: { setScores: [] } } }));
  check('no set played with a result: a walkover, ended early', S.tnWalkover(wo) && S.endedEarly(wo));
  check('set times as Real writes them: "1h 7m" → 67, "50m" → 50, "2h" → 120', S.tnMins('1h 7m') === 67 && S.tnMins('50m') === 50 && S.tnMins('2h') === 120 && S.tnMins('') === null);
}

// ===================================================================== MATCH SET-UP: load, opponents by rank, after the 1st set, games a match
const NOW = new Date('2026-11-23T18:00:00Z');
const at = h => new Date(+NOW - h * 3600e3).toISOString();
const sc = (aw, hm, o = {}) => ({ bestOf: 3, groupSubLabel: 'Hard', roundDisplay: o.rd || 'R16', winnerQualifier: o.w, awaySeed: o.as, homeSeed: o.hs,
  awayScoreInfo: { setScores: aw.map((g, k) => ({ games: g, isWinner: o.wins ? o.wins[k] === 'a' : g > hm[k] && g >= 6, tiebreak: (g === 7 && hm[k] === 6) || (g === 6 && hm[k] === 7) ? 5 : null })) },
  homeScoreInfo: { setScores: hm.map((g, k) => ({ games: g, isWinner: o.wins ? o.wins[k] === 'h' : g > aw[k] && g >= 6, tiebreak: null })) } });
const who = {}, gm = (id, aw, hm, h, a, b, o) => S.playerSides({ ...match(id, aw, hm), dateTime: at(h + 2), gameEndDateTime: at(h), day: at(h).slice(0, 10), additionalInfo: sc(a, b, o) }, who);
// Shelton: three matches in the last three days (a three-setter with 2h40 of set time, two of 1h20), a win where Ruud retired, then older ones
const shel = [gm(201, A, SIN, 20, [6, 4, 7], [4, 6, 6], { w: 'away', rd: 'SF', hs: 2 }), gm(202, Z, A, 44, [3, 4], [6, 6], { w: 'home', rd: 'QF', as: 1 }), gm(203, A, RUUD, 68, [6, 6], [2, 3], { w: 'away', rd: 'R16' }),
  gm(204, RUUD, A, 120, [6, 1], [4, 2], { w: 'home', rd: 'R32', wins: ['a', null] }), gm(205, A, Z, 200, [3, 4], [6, 6], { w: 'home' }), gm(206, SIN, A, 260, [6, 6], [2, 1], { w: 'away' }), gm(207, A, SIN, 330, [7, 3, 6], [6, 6, 4], { w: 'away' }), gm(208, Z, A, 400, [6, 6], [7, 4], { w: 'home', wins: ['h', 'a'] })];
// Alcaraz: rested — his last match four days ago
const alc = [gm(301, H, RUUD, 96, [6, 6], [3, 4], { w: 'away' }), gm(302, SIN, H, 170, [4, 6, 3], [6, 3, 6], { w: 'home' }), gm(303, H, Z, 250, [6, 7], [3, 6], { w: 'away' })];
const sum = (id, aw, hm, mins) => ({ a: aw, h: hm, ended: true, pv: 1, S: { away: {}, home: {} }, sets: mins.map((t, k) => [k + 1, 6, 4, 0, t]), games: 0 });
const tonight = S.playerSides(match(1, A, H, { status: 'scheduled', isClosed: false, dateTime: NOW.toISOString(), additionalInfo: { tournamentName: 'ATP Finals', groupSubLabel: 'Hard', bestOf: 3, round: 'Final', awaySeed: 4, homeSeed: 2 } }), who);
const brief = (extraTn, live = false, game = tonight) => { const d = { game, live, stats: null, players: { players: [P[A], P[H]] }, whoIs: P, teamIds: [A, H], deep: {}, key: [], feeds: [], teamData: [null, { games: shel }, { team: game.awayTeam }, null, { games: alc }, { team: game.homeTeam }], teamFeeds: [], extra: { tennis: extraTn } };
  const L = []; const tk = t => (who[t] ? `${who[t].firstName} ${who[t].lastName}` : 'T' + t); S.moreReadings(d, L, { tk, when: NOW, sport: 'tennis', solo: true, game }); S.playReadings(d, L, { tk, sport: 'tennis', solo: true, game }); return L.join('\n'); };
{
  const txt = brief({ 201: sum(201, A, SIN, ['50m', '1h 0m', '50m']), 202: sum(202, Z, A, ['40m', '40m']), 203: sum(203, A, RUUD, ['40m', '40m']) });
  const su = sec(txt, 'MATCH SET-UP, SETS & TIEBREAKS');
  check('nothing undefined or NaN in the tennis sections', clean(txt), (txt.match(/.{0,60}(undefined|NaN).{0,40}/) || [''])[0]);
  check('the retired-from win counts as a win: Shelton 6-2 over his last 8 (the old count read 4-6 2-1 as a loss)', /Ben Shelton — last 8 matches 6-2 · /.test(su), (su.match(/Ben Shelton — last [^\n]*/) || [''])[0].slice(0, 80));
  check('…said in the recent list as "Casper Ruud retired from it" (an injury signal for him)', /W 4-6 2-1 vs C\. Ruud #12 — C\. Ruud retired from it/.test(su), (su.match(/recent: [^\n]*/) || [''])[0].slice(0, 400));
  check('the recent list names each opponent with Real\'s rank and his seed', /W 6-4 4-6 7-6\* vs J\. Sinner #2, seed 2 \(Hard, SF\)/.test(su) && /W 6-3 6-4 vs A\. Zverev #1, seed 1 \(Hard, QF\)/.test(su) && /L 3-6 4-6 vs A\. Zverev #1 \(Hard, R16\)/.test(su), (su.match(/recent: [^\n]*/) || [''])[0].slice(0, 200));
  check('against opponents ranked like tonight\'s: Real\'s top 10 (Sinner, Zverev: 4-2 in 6); Ruud\'s two (11–50) too few for a group; tonight\'s opponent #3 is top 10', /vs Real's top 10: 4-2 \(games 47%\) ← tonight's opponent/.test(su) && !/vs 11–50/.test(su) && /tonight's opponent is #3 \(ranks are Real's today, not at the time\)/.test(su), (su.match(/vs Real's top 10[^\n]*/) || [''])[0]);
  check('games a match over the matches played out (the two that ended early left out), with its spread and range, and how close the sets were', /\n  games a match: avg 22\.5, sd 7\.2, 15–33 \(6 played out; 2 that ended early left out\) · sets one-sided \(6-0\/6-1\/6-2\) 21%, 6-3\/6-4 64%, 7-5\/7-6 14%/.test(su), (su.match(/\n  games a match[^\n]*/) || [''])[0]);
  check('after the 1st set (played out): Shelton 4-0 after winning it, 0-2 after losing it (thin); Alcaraz never lost one: "none"', /\n  after winning the 1st set 4-0, after losing it 0-2 \(thin\)/.test(su) && /\n  after winning the 1st set 3-0 \(thin\), after losing it none/.test(su), (su.match(/\n  after winning[^\n]*/) || [''])[0]);
  check('load: three matches in three days and 5h20 of set time in 4 days → HEAVY; the retired win named; Alcaraz the fresher', /Load: Ben Shelton — last match 20 h before this one \(SF, 3 sets, 1 tiebreak, 2h40 of set time\) · last 4 days: 3 matches, 7 sets, 1 deciding, 1 tiebreak, 69 games, 5h20 of set time · last 7 days: 4 matches, 9 sets[^·]*\(set times for 7 of 9 sets\)/.test(su) && /HEAVY: 5h20 of set time in 4 days/.test(su) && /C\. Ruud retired against him/.test(su) && /Carlos Alcaraz — last match 4 days before this one/.test(su) && /→ Carlos Alcaraz the fresher: 7 fewer sets in 4 days/.test(su), (su.match(/Load: [^\n]*/) || [''])[0]);
  check('the reading prompt names what MATCH SET-UP now holds (load, opponents\' rank, after the 1st set)', /each player's load — days since his last match/.test(S.READING_SYSTEM) && /how the player does against opponents ranked like tonight's/.test(S.READING_SYSTEM) && /after losing the 1st set/.test(S.READING_SYSTEM));
}

// ===================================================================== SERVE & RETURN from every point, and the model with its floors
{
  const mk = (id, aw, hm, k) => ({ ...tn, a: aw, h: hm, P: { away: { ...tn.P.away }, home: { ...tn.P.home } }, S: tn.S, id });
  // Shelton plays away in 5 summaries (10 service games each = 50), Alcaraz home in 5 (50): both past the 40-game floor, under 80 → thin
  const five = {}; for (let k = 0; k < 5; k++) { five[500 + k] = mk(500 + k, A, Z, k); five[600 + k] = mk(600 + k, SIN, H, k); }
  const txt = brief(five), sr = sec(txt, 'SERVE & RETURN'), md = sec(txt, 'SETS & TOTAL GAMES MODEL');
  check('SERVE & RETURN from every point: Shelton holds 80% (50 service games), wins 76% of service points, breaks 40%, tiebreak points 45 of 80 — the notable games only for first serve and aces', /Ben Shelton — last 5 matches, every point \(Real's set histories, 5 of 5 matches\): holds 80% \(50 service games\), saves 0% of 10 break points, wins 76% of service points · returning: breaks in 40% of return games, converts 80% of 25 break points, wins 42% of return points · tiebreak points won 56% \(80\)/.test(sr) && /\| from the notable games only: first serve in/.test(sr), (sr.match(/Ben Shelton — [^\n]*/) || [''])[0].slice(0, 300));
  check('…the partial note now names only first serve, aces and double faults', /NOTE: first serve, aces and double faults come from the \d+ of \d+ games Real listed point by point/.test(sr) && !/the hold and break rates above are not his real ones/.test(sr));
  check('SETS & TOTAL GAMES MODEL: both players\' rates, the pooled level, tonight\'s holds, then the match — thin under 80 service games', /holds 80% \(50 service games\)/.test(md) && /Both samples together: holds 70%/.test(md) && /→ tonight Ben Shelton holds ~\d+%, Carlos Alcaraz ~\d+%/.test(md) && /THIN: Ben Shelton has 50 service games read point by point/.test(md) && /Ben Shelton wins a set \d+%, the 1st set \d+%, the match \d+% \(2-0 \d+%, 2-1 \d+%, 1-2 \d+%, 0-2 \d+%\); a set runs ~\d+\.\d games; a tiebreak in a set \d+%, at least one in the match \d+%; a deciding set \d+%; total games ~\d+\.\d \(middle half \d+–\d+\) — best of 3/.test(md), md.slice(0, 900));
  const three = {}; for (let k = 0; k < 3; k++) { three[500 + k] = mk(500 + k, A, Z, k); three[600 + k] = mk(600 + k, SIN, H, k); }
  const md3 = sec(brief(three), 'SETS & TOTAL GAMES MODEL');
  check('under 40 service games a player: no model — one line says why — and the set records alone', /No hold \/ break model: Ben Shelton has 30 service games read point by point, Carlos Alcaraz has 30 service games read point by point \(40 needed\)/.test(md3) && /From set records only: Ben Shelton won \d+ of \d+ sets, Carlos Alcaraz \d+ of \d+ \(each pulled toward 50% by 6 sets\) → Ben Shelton wins a set \d+%, the match \d+%/.test(md3), md3);
  const nine = {}; for (let k = 0; k < 9; k++) { nine[500 + k] = mk(500 + k, A, Z, k); nine[600 + k] = mk(600 + k, SIN, H, k); }
  check('90 service games each: the model without the thin tag', !/THIN/.test(sec(brief(nine), 'SETS & TOTAL GAMES MODEL')));
  const liveGame = { ...tonight, status: 'inprogress', additionalInfo: { ...tonight.additionalInfo, awayScoreInfo: { isServing: true, setScores: [{ games: 6, isWinner: true }, { games: 2 }] }, homeScoreInfo: { setScores: [{ games: 4, isWinner: false }, { games: 3 }] } } };
  const lv = sec(brief(five, true, liveGame), 'SETS & TOTAL GAMES MODEL');
  check('live: RIGHT NOW from the score — a set up, 2-3 in the 2nd, Shelton serving; 15 games played and the rest to come', /RIGHT NOW \(sets 1-0, 2-3 in the set being played, Ben Shelton serving; points within a game left out\): Ben Shelton wins the match \d+%, the set being played \d+%; a deciding set \d+%; a tiebreak still to come \d+%; total games ~\d+\.\d \(15 played, ~\d+\.\d to come; middle half \d+–\d+\)/.test(lv), (lv.match(/RIGHT NOW[^\n]*/) || [''])[0]);
  const over = { ...liveGame, additionalInfo: { ...liveGame.additionalInfo, awayScoreInfo: { setScores: [{ games: 6, isWinner: true }, { games: 6, isWinner: true }] }, homeScoreInfo: { setScores: [{ games: 4 }, { games: 3 }] } } };
  check('a match already decided (2-0 in sets) while Real still has it live gets no RIGHT NOW line', !/RIGHT NOW/.test(sec(brief(five, true, over), 'SETS & TOTAL GAMES MODEL')));
  check('nothing at all to read gives no model section', !sec(brief({}), 'SETS & TOTAL GAMES MODEL') || /From set records only/.test(sec(brief({}), 'SETS & TOTAL GAMES MODEL')));
  check('the reading prompt names the model and what it feeds, and market_reads take tennis\'s yes/no reads from it', /SETS & TOTAL GAMES MODEL is the script's own maths from both players' complete hold, break and point rates/.test(S.READING_SYSTEM) && /tennis's tiebreak, deciding set, first set and straight sets from SETS & TOTAL GAMES MODEL/.test(S.READING_SYSTEM));
  const crashed = Object.values(S.diag.items || {}).filter(it => /crashed/i.test(it.kind));
  check('no reading section crashed', !crashed.length, crashed.map(c => c.detail));
}

// ===================================================================== (1.26 review) live: TONIGHT from every point once a set is finished
{
  const liveG = { ...tonight, status: 'inprogress', isClosed: false };
  const run = now => { const d = { game: liveG, live: true, stats: null, players: { players: [P[A], P[H]] }, whoIs: P, teamIds: [A, H], deep: {}, key: [], feeds: [], teamData: [], teamFeeds: [], extra: { tennis: {}, tennisNow: now } };
    const L = []; const tk = t => (who[t] ? `${who[t].firstName} ${who[t].lastName}` : 'T' + t); S.playReadings(d, L, { tk, sport: 'tennis', solo: true, game: liveG }); return (sec(L.join('\n'), 'SERVE & RETURN').match(/^TONIGHT[\s\S]*$/m) || [''])[0].trim(); }; // (the TONIGHT lines close the section)
  // set 1 finished (6-2, Shelton away: holds all 4, Alcaraz broken twice, saving 1 of 3 break points) with one notable game listed — Shelton's hold with 2 aces
  const t1 = run(S.tennisSummary(feed(liveG, [[1, 6, 2, set1, '50m']], [notable])));
  check('live, a set finished with its notable game: tonight\'s holds and break points from every point (Alcaraz holds 50% of 4, saves 1 of 3 break points); the notable game only for first serve and aces — no "TONIGHT so far" row of 1-game numbers',
    /^TONIGHT, the sets finished, every point — Ben Shelton: holds 100% \(4 service games\)[^\n]* · Carlos Alcaraz: holds 50% \(4 service games\), saves 33% of 3 break points/.test(t1) && /\n {2}from the notable games only \(first serve, aces, double faults\) — Ben Shelton: first serve in [^·]*2\.00 aces[^·]* · Carlos Alcaraz: no notable game on his serve listed yet/.test(t1)
    && !/TONIGHT so far/.test(t1) && !/\(0 service games\)|\(1 service game\)/.test(t1) && /\n {2}sets \(Ben Shelton–Carlos Alcaraz\): 6-2 in 50m/.test(t1), t1);
  const t2 = run(S.tennisSummary(feed(liveG, [[1, 6, 2, set1, '50m']])));
  check('…the Set play alone (no notable game): the every-point line and the sets — never a blank "first serve in -, 0.00 aces … (0 service games)" row', /^TONIGHT, the sets finished, every point — Ben Shelton: holds 100%/.test(t2) && !/notable games only|TONIGHT so far|first serve in -|0 service games/.test(t2) && /\n {2}sets \(Ben Shelton–Carlos Alcaraz\): 6-2 in 50m/.test(t2), t2);
  const t3 = run(S.tennisSummary({ game: liveG, plays: [notable] }));
  check('…no set finished yet, a notable game listed: the notable-game rows as before ("TONIGHT so far — …" for each player)', /^TONIGHT so far — Ben Shelton: first serve in/.test(t3) && /\nTONIGHT so far — Carlos Alcaraz: /.test(t3) && !/every point/.test(t3), t3);
}

// ===================================================================== FIX_BUILT: the asks these readings cover
check('the misses\' asks map to the tennis sections (since 2): total games range → the model; hold rate → SERVE & RETURN; match load and form vs opponent rank → MATCH SET-UP; not in basketball',
  S.fixCover('TOTAL GAMES RANGE', 'tennis') === 'SETS & TOTAL GAMES MODEL' && S.fixCover('TIEBREAK PROBABILITY', 'tennis') === 'SETS & TOTAL GAMES MODEL' && S.fixCover('HOLD RATE', 'tennis') === 'SERVE & RETURN' && S.fixCover('BREAK POINTS', 'tennis') === 'SERVE & RETURN'
  && S.fixCover('MATCH LOAD', 'tennis') === 'MATCH SET-UP, SETS & TIEBREAKS' && S.fixCover('FORM VS OPPONENT RANK', 'tennis') === 'MATCH SET-UP, SETS & TIEBREAKS' && S.fixCover('AFTER THE NST SET', 'tennis') === 'MATCH SET-UP, SETS & TIEBREAKS' && S.fixCover('MATCH LOAD', 'nba') === null);

// ===================================================================== collect(): a summary saved before 1.26 is read once more — at most TN_AGAIN a player, GET only
const realNow = Date.now; let skew = 0; Date.now = () => realNow() + skew;
(async () => {
  const store = { settings: { minConf: 60, learn: false, apiKey: 'sk-ant-test' } }, asked = [], methods = new Set();
  const ids = Array.from({ length: 8 }, (_, k) => 700 + k), hids = [800, 801];
  const row = (id, k, aw, hm) => ({ id, sport: 'tennis', status: 'final', isClosed: true, dateTime: new Date(realNow() - (k + 1) * 864e5).toISOString(), awayTeamId: P[aw].teamId, homeTeamId: P[hm].teamId, awayTeam: FLAG[P[aw].teamId], homeTeam: FLAG[P[hm].teamId], awayPlayerId: aw, homePlayerId: hm, awayPlayer: P[aw], homePlayer: P[hm], additionalInfo: sc([6, 6], [3, 4], { w: 'away' }) });
  let fail = false;
  const fetch = async (url, init = {}) => {
    skew += 250; methods.add(String(init.method || 'GET').toUpperCase());
    const u = new URL(url), p = u.pathname; asked.push(p + u.search);
    let body = {};
    if (p === '/games/1/sport/tennis/light') body = { game: { id: 1, sport: 'tennis', season: 2026, status: 'scheduled', dateTime: new Date(realNow() + 3600e3).toISOString(), awayTeamId: USA, homeTeamId: ESP, awayTeam: FLAG[USA], homeTeam: FLAG[ESP], awayPlayerId: A, homePlayerId: H, awayPlayer: P[A], homePlayer: P[H], additionalInfo: { bestOf: 3 } } };
    else if (p === `/teams/${USA}/sport/tennis/recentgames`) body = { games: ids.map((id, k) => row(id, k, A, Z)) };
    else if (p === `/teams/${ESP}/sport/tennis/recentgames`) body = { games: hids.map((id, k) => row(id, k, H, SIN)) };
    else if (/^\/games\/\d+\/sport\/tennis\/feed$/.test(p) && u.searchParams.get('view') === 'all') { if (fail) return { status: 503, ok: false, headers: { get: () => null }, json: async () => ({}), text: async () => '' }; const id = +p.split('/')[2], g = (id >= 800 ? row(id, 0, H, SIN) : row(id, 0, A, Z)); body = feed(g, [[1, 6, 2, set1, '50m']]); }
    return { status: 200, ok: true, headers: { get: () => null }, json: async () => body, text: async () => JSON.stringify(body) };
  };
  const R = load(['collect', 'wrappedFetch'], store, { fetch, win: { XMLHttpRequest: class { open() {} setRequestHeader() {} send() {} } }, setTimeout: (fn, ms) => (ms >= 8000 ? 0 : setTimeout(fn, Math.min(ms, 2))) });
  await R.wrappedFetch('https://web.realapp.com/livefeed/all/feed', { headers: { 'real-request-token': 'dummy' } });
  const old = { a: A, h: Z, ended: true, S: { away: { sg: 1, held: 1 }, home: { sg: 1, held: 1 } }, sets: [[1, 6, 3, 0, '']], games: 1 };
  for (const id of [...ids, ...hids]) store[`tn2:${id}`] = JSON.stringify({ ...old, ...(id >= 800 ? { a: H, h: SIN } : {}) });
  store[`tn2:${ids[1]}`] = JSON.stringify({ ...old, pv: 1 }); // (saved with every point already)
  const feeds = () => asked.filter(x => /\/feed\?/.test(x) && /view=all/.test(x)).map(x => +x.split('/')[2]).sort((a, b) => a - b);
  fail = true; const d0 = await R.collect(1, 'tennis', () => {}); const n0 = feeds();
  check('Real not answering: the old summaries are kept for the reading (tried again next time)', !!d0?.extra?.tennis?.[700] && !d0.extra.tennis[700].P && JSON.parse(store['tn2:700']).pv === undefined, { n0 });
  asked.length = 0; fail = false;
  const d1 = await R.collect(1, 'tennis', () => {}); const n1 = feeds();
  check(`Shelton's six newest summaries without the version are read again (not the one saved with it), Alcaraz's two — one feed GET each: ${n1.join(',')}`, n1.join() === '700,702,703,704,705,706,800,801' && JSON.parse(store['tn2:700']).pv === 1 && !!d1.extra.tennis[700].P && S.TN_AGAIN === 6, n1);
  asked.length = 0;
  await R.collect(1, 'tennis', () => {}); const n2 = feeds();
  check('the next reading reads the one left (707), the next none', n2.join() === '707', n2);
  asked.length = 0; await R.collect(1, 'tennis', () => {});
  check('…and then nothing more', !feeds().length, feeds());
  check('GET only', methods.size === 1 && methods.has('GET'), [...methods]);
  // the captured feeds (when a folder of Real's bodies is given — they are not kept in the project): the holds table in the build notes
  const dir = process.env.REAL_BODIES;
  if (dir) {
    const fs = require('fs'), got = fs.readdirSync(dir).filter(f => /^tennis___games_/.test(f)).map(f => { const j = JSON.parse(fs.readFileSync(`${dir}/${f}`)), t = S.tennisSummary(j); return `${t.P.away.held}/${t.P.away.sg} ${t.P.home.held}/${t.P.home.sg} ${t.P.away.bpf}/${t.P.away.bps} ${t.P.home.bpf}/${t.P.home.bps}`; }).sort();
    check('the captured matches give the holds and break points counted by hand (8/10 6/10 5/3 7/3 · 10/11 11/11 2/1 0/0 · 14/15 14/15 3/2 1/0)', got.join(' · ') === ['10/11 11/11 2/1 0/0', '14/15 14/15 3/2 1/0', '8/10 6/10 5/3 7/3'].join(' · '), got);
  } else console.log('(skipped: the captured feeds\' cross-check — set REAL_BODIES to a folder of Real\'s bodies)');
  done();
})();
