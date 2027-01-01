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
const S = load(['tbWin', 'setDist', 'tnState', 'tnWinner', 'endedEarly', 'tnWalkover', 
  'playerSides', 'fixCover', 'diag']);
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


// ===================================================================== the set and match maths (py/model.py's numbers)
{
  check('a tiebreak at an even point is a coin flip; at .55 a point it is well above .55', Math.abs(S.tbWin(0.5) - 0.5) < 1e-12 && S.tbWin(0.55) > 0.6 && S.tbWin(0.55) < 0.7, S.tbWin(0.55));
  const sd = S.setDist(0.8, 0.8, 0.5, 'A', 5, 5); const tot = sd.reduce((a, e) => a + e[2], 0);
  check('a set from 5-5 ends 7-5 or goes to the tiebreak (13 games), and its chances add up to 1', Math.abs(tot - 1) < 1e-12 && sd.every(e => e[1] === 12 || e[1] === 13), sd.map(e => `${e[0]} ${e[1]} ${e[2].toFixed(3)}`));
  const st = S.tnState({ additionalInfo: { awayScoreInfo: { isServing: true, setScores: [{ games: 7, isWinner: true, tiebreak: 7 }, { games: 3, isWinner: false }] }, homeScoreInfo: { setScores: [{ games: 6, isWinner: false, tiebreak: 5 }, { games: 2, isWinner: false }] } } });
  check('the live state from Real\'s score infos: a set up (7-6 counted 13 games, a tiebreak played), 3-2 in the 2nd, the away player serving', st.sa === 1 && st.sb === 0 && st.done === 13 && st.tb && st.ga === 3 && st.gb === 2 && st.srv === 'A', st);
}

// ===================================================================== a match won when the other player retired; walkovers
{
  const ret = match(77, RUUD, A, { additionalInfo: { bestOf: 3, winnerQualifier: 'home', awayScoreInfo: { setScores: [{ games: 6, isWinner: true }, { games: 1, isWinner: false }] }, homeScoreInfo: { setScores: [{ games: 4, isWinner: false }, { games: 2, isWinner: false }] } } });
  const r = S.playerSides(ret);
  const noQ = S.playerSides({ ...ret, additionalInfo: { ...ret.additionalInfo, winnerQualifier: undefined } });
  check('without Real\'s winner the sets decide (1-0 in finished sets for Ruud) — and a full 6-4 6-3 is not early', S.tnWinner(noQ) === 'away' && S.endedEarly(S.playerSides(match(78, A, H, { additionalInfo: { bestOf: 3, winnerQualifier: 'away', awayScoreInfo: { setScores: [{ games: 6, isWinner: true }, { games: 6, isWinner: true }] }, homeScoreInfo: { setScores: [{ games: 4 }, { games: 3 }] } } }))) === false);
  const wo = S.playerSides(match(79, A, Z, { additionalInfo: { bestOf: 3, winnerQualifier: 'away', awayScoreInfo: { setScores: [] }, homeScoreInfo: { setScores: [] } } }));
  check('no set played with a result: a walkover, ended early', S.tnWalkover(wo) && S.endedEarly(wo));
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

// ===================================================================== SERVE & RETURN from every point, and the model with its floors
{
  const mk = (id, aw, hm, k) => ({ ...tn, a: aw, h: hm, P: { away: { ...tn.P.away }, home: { ...tn.P.home } }, S: tn.S, id });
  // Shelton plays away in 5 summaries (10 service games each = 50), Alcaraz home in 5 (50): both past the 40-game floor, under 80 → thin
  const five = {}; for (let k = 0; k < 5; k++) {   }
  const three = {}; for (let k = 0; k < 3; k++) {   }
  const nine = {}; for (let k = 0; k < 9; k++) {   }
  const liveGame = { ...tonight, status: 'inprogress', additionalInfo: { ...tonight.additionalInfo, awayScoreInfo: { isServing: true, setScores: [{ games: 6, isWinner: true }, { games: 2 }] }, homeScoreInfo: { setScores: [{ games: 4, isWinner: false }, { games: 3 }] } } };
  const over = { ...liveGame, additionalInfo: { ...liveGame.additionalInfo, awayScoreInfo: { setScores: [{ games: 6, isWinner: true }, { games: 6, isWinner: true }] }, homeScoreInfo: { setScores: [{ games: 4 }, { games: 3 }] } } };
  const crashed = Object.values(S.diag.items || {}).filter(it => /crashed/i.test(it.kind));
  check('no reading section crashed', !crashed.length, crashed.map(c => c.detail));
}

// ===================================================================== (1.26 review) live: TONIGHT from every point once a set is finished
{
  const liveG = { ...tonight, status: 'inprogress', isClosed: false };
  const run = now => { const d = { game: liveG, live: true, stats: null, players: { players: [P[A], P[H]] }, whoIs: P, teamIds: [A, H], deep: {}, key: [], feeds: [], teamData: [], teamFeeds: [], extra: { tennis: {}, tennisNow: now } };
    const L = []; const tk = t => (who[t] ? `${who[t].firstName} ${who[t].lastName}` : 'T' + t); S.playReadings(d, L, { tk, sport: 'tennis', solo: true, game: liveG }); return (sec(L.join('\n'), 'SERVE & RETURN').match(/^TONIGHT[\s\S]*$/m) || [''])[0].trim(); }; // (the TONIGHT lines close the section)
  // set 1 finished (6-2, Shelton away: holds all 4, Alcaraz broken twice, saving 1 of 3 break points) with one notable game listed — Shelton's hold with 2 aces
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
  const R = load(['wrappedFetch'], store, { fetch, win: { XMLHttpRequest: class { open() {} setRequestHeader() {} send() {} } }, setTimeout: (fn, ms) => (ms >= 8000 ? 0 : setTimeout(fn, Math.min(ms, 2))) });
  await R.wrappedFetch('https://web.realapp.com/livefeed/all/feed', { headers: { 'real-request-token': 'dummy' } });
  const old = { a: A, h: Z, ended: true, S: { away: { sg: 1, held: 1 }, home: { sg: 1, held: 1 } }, sets: [[1, 6, 3, 0, '']], games: 1 };
  for (const id of [...ids, ...hids]) store[`tn2:${id}`] = JSON.stringify({ ...old, ...(id >= 800 ? { a: H, h: SIN } : {}) });
  store[`tn2:${ids[1]}`] = JSON.stringify({ ...old, pv: 1 }); // (saved with every point already)
  const feeds = () => asked.filter(x => /\/feed\?/.test(x) && /view=all/.test(x)).map(x => +x.split('/')[2]).sort((a, b) => a - b);
  fail = true;  const n0 = feeds();
  asked.length = 0; fail = false;
   const n1 = feeds();
  asked.length = 0;
   const n2 = feeds();
  asked.length = 0; 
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
