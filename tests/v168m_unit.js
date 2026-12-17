// 1.68.0, the merge — what the groups' reviews left open outside their own code, fixed when they were put together.
// (c)'s review: the games list's winner row marked a tennis match one player retired from by its sets (multiWinDone), as the coin flip's
// lean once did; a one-on-one final is marked by its sets only when it was played out (mxOneOk: endedEarly where its set scores are held,
// else two sets won at least) — otherwise only by the review's own mark. The players and the match are made up in Real's shapes.
//   node tests/v168m_unit.js            (RP_FILE=<another copy of the script> runs it against that copy)
'use strict';
process.env.TZ = 'UTC';
const fs = require('fs'), path = require('path');
const { load: load0, check, done } = require('./_script');
const FILE = process.env.RP_FILE || undefined;
const SRC = fs.readFileSync(FILE || path.join(__dirname, '..', 'real-predictor.user.js'), 'utf8');
const has = n => new RegExp(`(?:(?:function\\*?|const|let|var)\\s+${n}\\b|,\\s*${n}\\s*=)`).test(SRC);
const load = (names, store = {}, opts = {}) => load0(names.filter(n => has(n.replace(/^~/, ''))), store, { ...opts, ...(FILE ? { file: FILE } : {}) });
const T = (what, f) => { let r; try { r = f(); } catch (e) { return check(what, false, `threw: ${e && e.message}`); } check(what, !!r[0], r[1]); };

const A = 9001, H = 9002;
// A best-of-3: the away player won the 1st set 6-3, led the 2nd 1-2 down… and retired — Real names the home player the winner
// (winnerQualifier), while the sets read 1-0 to the away player.
const match = (x = {}) => ({ id: 555, sport: 'tennis', status: 'closed', isClosed: true, awayTeamId: A, homeTeamId: H, awayTeamScore: 1, homeTeamScore: 0,
  awayTeam: { id: 1, key: 'ESP', name: 'Spain' }, homeTeam: { id: 2, key: 'USA', name: 'USA' },
  additionalInfo: { bestOf: 3, winnerQualifier: 'home', awayScoreInfo: { setScores: [{ games: 6 }, { games: 1 }] }, homeScoreInfo: { setScores: [{ games: 3 }, { games: 2 }] } }, ...x });
const NM = { a: ['C. Alcaraz', 'Carlos Alcaraz', 'Alcaraz'], h: ['T. Fritz', 'Taylor Fritz', 'Fritz'] };
const rec = { at: Date.now() - 3 * 3600e3, kind: 'pre', sport: 'tennis', label: 'C. Alcaraz @ T. Fritz', names: NM,
  pred: { winner: { team: 'C. Alcaraz', win_probability: 64 }, team_picks: [{ market: 'Match Winner', pick: 'C. Alcaraz', team: 'C. Alcaraz', counts: 'score', confidence: 64 }], player_props: [] } };

const S = load(['cur', 'multiWinDone', 'mxOneOk', 'endedEarly']);
const g = { key: 'tennis:555', sport: 'tennis', id: 555, rec };

T('a retired match (the away player retired leading on sets): its winner row is not marked by the sets — "C. Alcaraz" is not ✓', () => {
  S.cur.key = g.key; S.cur.game = match();
  const ok = S.mxOneOk ? S.mxOneOk(g, 1, 0) : true;
  const early = !ok, fin = { st: 'final', sc: [1, 0], ...(early ? { early: 1 } : {}) };
  const w = S.multiWinDone(rec, { kind: 'winner', txt: 'C. Alcaraz' }, fin), r = S.multiWinDone(rec, { kind: 'row', t: rec.pred.team_picks[0] }, fin);
  return [S.endedEarly(match()) === true && ok === false && w === null && r === null, { ok, w, r }];
});
T('(guard) a match played out 2-0: its winner row by its sets, as before', () => {
  S.cur.key = g.key; S.cur.game = match({ awayTeamScore: 2, homeTeamScore: 0, additionalInfo: { bestOf: 3, winnerQualifier: 'away', awayScoreInfo: { setScores: [{ games: 6 }, { games: 6 }] }, homeScoreInfo: { setScores: [{ games: 3 }, { games: 4 }] } } });
  const ok = S.mxOneOk ? S.mxOneOk(g, 2, 0) : true, w = S.multiWinDone(rec, { kind: 'winner', txt: 'C. Alcaraz' }, { st: 'final', sc: [2, 0] });
  return [ok === true && w === 'won', { ok, w }];
});
T('(guard) a retired match the review settled: the review\'s own mark still shows (the winner row, and the pick row by its ref)', () => {
  const r2 = { ...rec, graded: { picks: [{ ref: 'W', result: 'loss' }, { ref: 'T1', result: 'loss' }] } };
  const fin = { st: 'final', sc: [1, 0], early: 1 };
  const w = S.multiWinDone(r2, { kind: 'winner', txt: 'C. Alcaraz' }, fin), r = S.multiWinDone(r2, { kind: 'row', t: r2.pred.team_picks[0] }, fin);
  return [w === 'lost' && r === 'lost', { w, r }];
});
T('(source) the list row passes "early" for a one-on-one final mxOneOk won\'t mark by its sets', () => [/multiWinDone\(g\.rec, W, early \? \{ \.\.\.nw, early: 1 \} : nw\)/.test(SRC) && /if \(fin\.early\) return null;/.test(SRC), 'source']);
// The final review of the merge (B1): slimOld's gate named the kept fields of some groups only — a reading that held only (a)'s hs / ct / mg,
// (b)'s hb, 1.67.0 (c)'s sh / sv / rn or (h)'s bbk (a basketball or baseball game with no panel's own lines) was never let go, though the
// body lets each go. Every kept field it deletes now opens the gate.
{
  const now = Date.now(), DAY = 864e5;
  const rd = o => ({ at: now - 50 * DAY, ver: '1.68.0', kind: 'pre', sport: 'nba', pred: { team_picks: [{ market: 'Total', pick: 'Over 210.5', confidence: 70 }], player_props: [] },
    graded: { at: now - 40 * DAY, picks: [{ ref: 'T1', result: 'win' }], learned: 1, learn: { sv: 1 } }, ...o });
  const keep = { hb: { lc: [1, 2] }, hs: { 1: [5, 9] }, ct: { 1: [2, 3] }, mg: { 1: 2 }, sh: { a: 1 }, sv: { 1: [3, 4] }, rn: { 1: 1 }, bbk: { lk: {} } };
  const store = {}; for (const [f, v] of Object.entries(keep)) store[`pred:nba:${f}`] = rd({ [f]: v });
  const S2 = load(['slimOld', 'settings'], store);
  const out = Object.keys(keep).map(f => { const k = `pred:nba:${f}`; let r = false; try { r = S2.slimOld(k, store[k], now); } catch (e) { r = `threw ${e.message}`; } return [f, r === true && !store[k][f] && !!store[k].slim]; });
  check('a reading reviewed 40 days ago that holds only one of the kept fields slimOld lets go (hb, hs, ct, mg, sh, sv, rn, bbk) is slimmed, each', out.every(x => x[1]), out.filter(x => !x[1]).map(x => x[0]));
}
done();
