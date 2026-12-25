// 1.84.45 (B) — what is counted from the play-by-play, each count put right. The owner, Dec 25 2026, asked "You already told me to fix wrong stats. I'm still asking because
// this changes what Claude reads for your picks: can I fix these, and any others the check finds?": "Fix them all".
//   1 basketball: a two with its free throw (3 points on Real) is a two, a long two is a two, a four-point three a three (the explorer's rule, threeOf); the points from
//     the line hold the and-1's free throw;
//   2 football: a touchdown's yards are in its quarter's passing or rushing, and so are a lost fumble's; in college a sack comes off the rushing, as in Real's box; a
//     rushing touchdown is no catch;
//   3 hockey: a fight is five minutes to each side (one play on Real);
//   4 soccer: a goal VAR took off is no goal and no shot, "Penalty awarded" is no kick, the 1st half's added time is the 1st half's, extra time's shots are in no
//     quarter-hour, a 0-0 is a match in goal timing, a side's record by competition is its whole season's;
//   5 a summary kept with the old count: hockey's put right from the fights it lists (no read of Real), the others' read once more, and never told while they can't be;
//     no league line of threes or of soccer's plays from them.
// Every game is made up in the shapes of Real's answers, every number below counted by hand from its plays. Checks marked (guard) hold before and after; every other
// fails on the build before.
//   node tests/v225_told_plays_unit.js   (RP_FILE=<another copy>)
'use strict';
process.env.TZ = 'UTC';
const fs = require('fs'), path = require('path');
const { load: load0, check, done } = require('./_script');
const FILE = process.env.RP_FILE || path.join(__dirname, '..', 'real-predictor.user.js'), SRC = fs.readFileSync(FILE, 'utf8'), J = JSON.stringify;
const has = n => new RegExp(`(?:function\\*?|const|let|var)\\s+${n}\\b`).test(SRC);
const load = (names, store = {}, opts = {}) => load0(names.filter(n => has(n.replace(/^~/, ''))), store, { ...opts, file: FILE });
const T = (what, f) => { let r; try { r = f(); } catch (e) { return check(what, false, `threw: ${e && e.stack ? e.stack.split('\n').slice(0, 3).join(' | ') : e}`); } check(what, !!r[0], r[1]); };
const S = load(['pbpSummary', 'fightMend', 'pbpV', 'PBP_V', 'brief', 'diag']);
const A = 11, H = 22, NOW = Date.now(), days = n => new Date(NOW - n * 864e5).toISOString(), TM = { [A]: { id: A, key: 'AWY', name: 'Aways' }, [H]: { id: H, key: 'HOM', name: 'Homes' } };
const sv = o => Object.entries(o).map(([label, value]) => ({ label, value: String(value) }));
const sec = (txt, name) => { const i = txt.indexOf('\n# ' + name); if (i < 0) return ''; const j = txt.indexOf('\n# ', i + 3); return txt.slice(i + 1, j < 0 ? undefined : j); };
const crashed = () => Object.values(S.diag?.items || {}).filter(it => /crashed|could not be read/i.test(it.kind)).map(it => `${it.kind}: ${it.detail}`);
let SEQ = 0; const play = (type, teamId, period, m, s, o = {}) => ({ id: ++SEQ, sequence: SEQ, type, teamId, period, timeRemainingMinutes: m, timeRemainingSeconds: s, points: 0, distance: null, label: type, detail: null, subType: null, primaryPlayerId: null, secondaryPlayerId: null, metadata: {}, additionalInfo: {}, ...o });
const final = (id, a, h, sa, sh, period) => ({ id, awayTeamId: a, homeTeamId: h, awayTeamScore: sa, homeTeamScore: sh, status: 'final', isClosed: true, period });
/** The plays with the score each carries, from their points. */
const score = P => { let a = 0, h = 0; return P.map(p => { if (p.teamId === A) a += p.points; else if (p.teamId === H) h += p.points; return { ...p, awayTeamScore: a, homeTeamScore: h }; }); };

/* ============================================================ 1. basketball */
const and1 = (t, q, m, o = {}) => play('FieldGoalMade', t, q, m, 0, { points: 3, distance: 6, label: "6' drive bank floater and-1", metadata: { fts: '1/1' }, ...o });
const two = (t, q, m, o = {}) => play('FieldGoalMade', t, q, m, 0, { points: 2, distance: 2, label: "2' layup", ...o });
const three = (t, q, m, o = {}) => play('FieldGoalMade', t, q, m, 0, { points: 3, distance: 25, label: "25' three", ...o });
const four = (t, q, m, o = {}) => three(t, q, m, { points: 4, label: "26' three and-1", distance: 26, metadata: { fts: '1/1' }, ...o });
const miss = (t, q, m, o = {}) => play('FieldGoalMissed', t, q, m, 0, { distance: 26, label: "Missed 26' three", ...o });
const fts = (t, q, m, n, of) => play('FreeThrows', t, q, m, 0, { points: n, label: `${n}/${of} free throws`, metadata: { fts: `${n}/${of}` }, additionalInfo: { totalFreeThrows: of } });
// AWY: 1st — an and-1 two from 6 ft, a three; 2nd — a four-point three, a long two from 23 ft, a missed three; 4th — an and-1 at the rim (2 ft), 2 of 2 at the line.
// HOM: 1st — a layup, a three; 3rd — a layup; 4th, 3:00 left — an and-1 two from 6 ft (90 behind it in no way: the last 5 minutes within 5).
const hoopsPlays = () => score([and1(A, 1, 10, { primaryPlayerId: 1 }), two(H, 1, 9, { primaryPlayerId: 9 }), three(A, 1, 8, { primaryPlayerId: 1 }), three(H, 1, 7, { primaryPlayerId: 9 }), four(A, 2, 6, { primaryPlayerId: 1 }), two(A, 2, 5, { distance: 23, label: "23' jumper", primaryPlayerId: 2 }),
  miss(A, 2, 4, { primaryPlayerId: 2 }), two(H, 3, 5, { primaryPlayerId: 9 }), two(H, 3, 4, { primaryPlayerId: 9 }), two(H, 3, 3, { primaryPlayerId: 9 }), and1(A, 4, 6, { distance: 2, label: "2' layup and-1", primaryPlayerId: 2 }), fts(A, 4, 5, 2, 2), and1(H, 4, 3, { primaryPlayerId: 9 })]);
for (const sp of ['nba', 'wnba', 'ncaaw']) {
  SEQ = 0; const P = hoopsPlays(), z = P[P.length - 1], sm = S.pbpSummary({ game: final(1, A, H, z.awayTeamScore, z.homeTeamScore, 4), plays: P }, sp), a = sm.S.a, h = sm.S.h;
  T(`1. ${sp}: threes made by quarter — AWY 1, 1, 0, 0 (its two and-1s are twos, its four-point three is a three), HOM 1, 0, 0, 0`, () => [J([a.tpm, h.tpm]) === '[[1,1,0,0],[1,0,0,0]]', [a.tpm, h.tpm]]);
  T(`1. ${sp}: threes tried — AWY 1 in the 1st, 2 in the 2nd (the miss with it; the two from 23 ft is no three), HOM 1`, () => [J([a.tpa, h.tpa]) === '[[1,2,0,0],[1,0,0,0]]', [a.tpa, h.tpa]]);
  T(`1. (guard) ${sp}: baskets and points as they were — AWY 2-2-0-1 made for 6-6-0-5 points`, () => [J([a.fgm, a.pts, h.pts]) === '[[2,2,0,1],[6,6,0,5],[5,0,6,3]]', [a.fgm, a.pts, h.pts]]);
  T(`1. ${sp}: where the shots came from — AWY at the rim 1 of 1, mid-range 1 of 1 (the and-1 from 6 ft), from three 2 of 3… and the long two mid-range`, () => [J(sm.x.a.rg) === '[1,1,2,2,3,2]', sm.x.a.rg]);
}
const hd = (sport, extra, games) => ({ game: { id: 1, sport, season: 2027, status: 'scheduled', dateTime: new Date(NOW + 3600e3).toISOString(), awayTeamId: A, homeTeamId: H, awayTeam: TM[A], homeTeam: TM[H] }, teamIds: [A, H],
  teamData: [{ team: TM[A] }, { games }, TM[A], { team: TM[H] }, { games }, TM[H]], teamFeeds: [{ games }, { games }], extra: { pastTalk: {}, ...extra }, players: { players: [] }, posts: { posts: [] }, postComments: [], deep: {}, feeds: [], key: [], polls: [] });
const three3 = (sport, make, box) => { const games = [], pbp = {}, deep = {}; for (let i = 1; i <= 3; i++) { SEQ = 0; const P = make(i), z = P.slice().reverse().find(p => p.awayTeamScore != null), g = { ...final(100 + i, A, H, z.awayTeamScore, z.homeTeamScore, z.period), sport, season: 2027, dateTime: days(i * 3), awayTeam: TM[A], homeTeam: TM[H] }; games.push(g); pbp[g.id] = S.pbpSummary({ game: g, plays: P }, sport); if (box) deep[g.id] = box(g); } const d = hd(sport, { pbp }, games); d.deep = deep; return d; };
T("1. PLAY BY PLAY tells AWY's threes 1.0 of 1.0, 1.0 of 2.0 and none in the 4th; allowed 1.0 of 1.0 (its and-1s were in it)", () => { const t = sec(S.brief(three3('nba', hoopsPlays)), 'PLAY BY PLAY'), l = t.split('\n').find(x => /3PT made\/att/.test(x)) || t; return [l === '  3PT made/att Q1 1.0/1.0 (100%) · Q2 1.0/2.0 (50%) · Q3 0.0/0.0 · Q4 0.0/0.0 · allowed Q1 1.0/1.0 (100%) · Q2 0.0/0.0 · Q3 0.0/0.0 · Q4 0.0/0.0', l]; });

/* ============================================================ 2. football */
const run = (t, q, m, y, id, o = {}) => play('Rush', t, q, m, 0, { distance: y, label: `${y}-yd rush`, primaryPlayerId: id, additionalInfo: { possessionTeamId: t, down: 1, distanceToGo: 10, yardsToEndzone: 60 }, ...o });
const pass = (t, q, m, y, id, yac, o = {}) => play('PassCompleted', t, q, m, 0, { distance: y, label: `${y}-yd catch`, primaryPlayerId: id, secondaryPlayerId: t === A ? 50 : 60, additionalInfo: { possessionTeamId: t, yac, down: 1, distanceToGo: 10, yardsToEndzone: 60 }, ...o });
const td = (t, q, m, y, id, sub, yac = 0, off = t) => play('Touchdown', t, q, m, 0, { points: 7, distance: y, label: `${y}-yd TD`, subType: sub, primaryPlayerId: id, secondaryPlayerId: sub === 'PassCompleted' && off === t ? (t === A ? 50 : 60) : null, additionalInfo: { possessionTeamId: off, yac, down: 1, distanceToGo: 10, yardsToEndzone: 30 } });
// AWY: 1st — a run of 5, a catch of 12 (4 after the catch), a touchdown catch of 30 (10); 2nd — a touchdown run of 8; 4th — a touchdown on an interception run back 40 (HOM's ball).
// HOM: 1st — a catch of 9 (3); 2nd — a run of 4 it lost the ball on (Real's play is AWY's, its yards in totalYardsGained), a sack of 7 (AWY's play); 3rd — a touchdown
// run of 2, a run of 6; 4th — a kick-off run back for a touchdown (no yards of offence).
const gridPlays = () => score([run(A, 1, 12, 5, 51), pass(A, 1, 11, 12, 52, 4), td(A, 1, 10, 30, 52, 'PassCompleted', 10), pass(H, 1, 8, 9, 62, 3), td(A, 2, 5, 8, 51, 'Rush'), play('Fumble', A, 2, 4, 0, { distance: 0, label: 'Fumble recovered on 4-yd rush', subType: 'Rush', primaryPlayerId: 54, secondaryPlayerId: 61, additionalInfo: { possessionTeamId: H, totalYardsGained: 4 } }),
  play('Sack', A, 2, 3, 0, { distance: 7, label: '7-yd sack', primaryPlayerId: 55, secondaryPlayerId: 60, additionalInfo: { possessionTeamId: H, totalYardsGained: -7 } }), run(H, 3, 9, 6, 61), td(H, 3, 8, 2, 61, 'Rush'), td(A, 4, 9, 40, 53, 'PassIntercepted', 0, H), td(H, 4, 8, 0, 63, 'Kickoff', 0, H)]);
for (const sp of ['nfl', 'ncaaf']) {
  SEQ = 0; const P = gridPlays(), z = P[P.length - 1], f = { game: final(1, A, H, z.awayTeamScore, z.homeTeamScore, 4), plays: P }, sm = S.pbpSummary(f, sp);
  T(`2. ${sp}: yards passing by quarter — AWY 42 in the 1st (12 + the touchdown's 30), HOM 9; the interception's 40 are no one's`, () => [J([sm.S.a.pyd, sm.S.h.pyd]) === '[[42,0,0,0],[9,0,0,0]]', [sm.S.a.pyd, sm.S.h.pyd]]);
  T(`2. ${sp}: yards rushing by quarter — AWY 5, then the touchdown's 8; HOM ${sp === 'nfl' ? '4 (the run it fumbled on)' : '-3 (the fumbled run\'s 4 less the sack\'s 7)'} in the 2nd, 8 in the 3rd (6 + the touchdown's 2)`, () => [J([sm.S.a.ryd, sm.S.h.ryd]) === `[[5,8,0,0],[0,${sp === 'nfl' ? 4 : -3},8,0]]`, [sm.S.a.ryd, sm.S.h.ryd]]);
  T(`2. ${sp}: catches, yards after them, yards — AWY 2, 14, 42 (its touchdown run is no catch), HOM 1, 3, 9`, () => [J([sm.x.a.yac, sm.x.h.yac]) === '[[2,14,42],[1,3,9]]', [sm.x.a.yac, sm.x.h.yac]]);
}

/* ============================================================ 3. hockey: a fight */
const pen = (t, q, m, mins, what) => play('Penalty', t, q, m, 0, { label: what, detail: what, primaryPlayerId: 70, additionalInfo: { penaltyMinutes: mins } });
const fight = (t, q, m) => play('Fight', t, q, m, 0, { label: 'Fight', detail: 'Fighting', primaryPlayerId: 71, secondaryPlayerId: 81, additionalInfo: { penaltyMinutes: 5 } });
const nGoal = (t, q, m) => play('Goal', t, q, m, 0, { points: 1, distance: 20, label: 'Goal', primaryPlayerId: 72 });
const iceP = () => score([pen(A, 1, 15, 2, 'Tripping'), fight(H, 1, 10), nGoal(A, 2, 9), pen(H, 2, 5, 2, 'Hooking'), fight(A, 3, 12), nGoal(H, 3, 5), nGoal(A, 3, 2)]);
{ SEQ = 0; const P = iceP(), sm = S.pbpSummary({ game: final(1, A, H, 2, 1, 3), plays: P }, 'nhl');
  T('3. nhl: penalty minutes — a minor and two fights each: 12 and 12 (the fights are one play each on Real, a major to both sides)', () => [sm.x.a.pim === 12 && sm.x.h.pim === 12, [sm.x.a.pim, sm.x.h.pim]]);
  T('3. nhl: …counted as Fighting beside the minors', () => [J([sm.x.a.pn, sm.x.h.pn]) === '[{"Tripping":1,"Fighting":2},{"Fighting":2,"Hooking":1}]', [sm.x.a.pn, sm.x.h.pn]]); }

/* ============================================================ 4. soccer */
const shot = (t, q, m, o = {}) => play('ShotOnGoal', t, q, m, 0, { distance: 14, label: '14-yd shot', primaryPlayerId: 30, additionalInfo: { xG: 0.1 }, ...o });
const goal = (t, q, m, o = {}) => play('Goal', t, q, m, 0, { distance: 10, label: '10-yd goal', primaryPlayerId: 31, additionalInfo: { xG: 0.4 }, ...o });
const card = (t, q, m, o = {}) => play('Card', t, q, m, 0, { label: 'Yellow card', primaryPlayerId: 32, ...o });
const other = (type, t, q, m, label) => play(type, t, q, m, 0, { label, primaryPlayerId: 33 });
/** The board after each play as Real writes it: the goal VAR takes off carries its own score, the plays after it the score gone back. */
const board = P => { let a = 0, h = 0; return P.map(p => { if (p.type !== 'Goal') return { ...p, awayTeamScore: a, homeTeamScore: h }; const na = a + (p.teamId === A ? 1 : 0), nh = h + (p.teamId === H ? 1 : 0); if (!p.off) { a = na; h = nh; } const { off, ...q } = p; return { ...q, points: 1, awayTeamScore: na, homeTeamScore: nh }; }); };
// AWY 1-1 HOM. HOM's goal in the 30th was taken off; HOM scored in the 1st half's added time (Real's 45, period 1); AWY from the spot in the 70th after "Penalty given".
const socP = () => board([shot(A, 1, 10), goal(H, 1, 30, { off: 1 }), other('VAR', H, 1, 31, 'VAR: goal disallowed'), card(A, 1, 45), goal(H, 1, 45), shot(H, 2, 50), other('PenaltyAwarded', A, 2, 68, 'Penalty given'), goal(A, 2, 70, { label: 'Penalty goal', distance: 12, additionalInfo: { xG: 0.79 } }), card(H, 2, 80)]);
{ SEQ = 0; const P = socP(), f = { game: final(1, A, H, 1, 1, 2), plays: P }, sm = S.pbpSummary(f, 'soccer');
  T('4. soccer: HOM has 2 shots and 1 goal — the goal VAR took off is neither', () => [sm.x.h.sh[0] === 2 && sm.x.h.sh[2] === 1 && J(sm.S.h.pts) === '[1,0]', [sm.x.h.sh, sm.S.h.pts]]);
  T('4. soccer: the goals listed are the two that stand (HOM in the 45th, AWY in the 70th)', () => [J((sm.gl || []).map(g => [Math.round(g[0]), g[1]])) === '[[45,"h"],[70,"a"]]', sm.gl]);
  T('4. soccer: a goal and a card in the 1st half\'s added time are in 31-45\' and before half-time', () => [J(sm.x.h.q) === '[0,0,1,1,0,0]' && sm.x.a.cd[0][0] < 45 && Math.round(sm.x.a.cd[0][0]) === 45, [sm.x.h.q, sm.x.a.cd]]);
  T('4. soccer: one penalty kick, AWY\'s goal — "Penalty given" is not a second one', () => [(sm.pk || []).length === 1, sm.pk]); }
{ SEQ = 0; const stands = board([goal(A, 1, 20), other('VAR', A, 1, 21, 'VAR: goal given'), goal(A, 2, 60), goal(H, 2, 88)]), sm = S.pbpSummary({ game: final(1, A, H, 2, 1, 2), plays: stands }, 'soccer');
  T('4. (guard) soccer: goals VAR let stand are all there — 2 and 1', () => [sm.x.a.sh[2] === 2 && sm.x.h.sh[2] === 1 && sm.gl.length === 3, [sm.x.a.sh, sm.x.h.sh]]); }
{ SEQ = 0; const again = board([goal(A, 1, 20, { off: 1 }), other('VAR', A, 1, 21, 'VAR: goal disallowed'), goal(A, 2, 60), shot(H, 2, 88)]), sm = S.pbpSummary({ game: final(1, A, H, 1, 0, 2), plays: again }, 'soccer');
  T('4. soccer: the goal taken off, then a goal that stands with the same number on the board — the 60th\'s is the one kept', () => [J((sm.gl || []).map(g => Math.round(g[0]))) === '[60]' && sm.x.a.sh[0] === 1, [sm.gl, sm.x.a.sh]]); }
{ SEQ = 0; const live = board([goal(A, 1, 20, { off: 1 }), other('VAR', A, 1, 22, 'VAR: goal disallowed'), shot(H, 1, 30)]), sm = S.pbpSummary({ game: { ...final(1, A, H, 0, 0, 1), status: 'inprogress', isClosed: false }, plays: live }, 'soccer');
  T('4. soccer in play: the goal taken off is out once a play after it carries the score gone back', () => [!(sm.gl || []).length && !sm.x.a.sh, [sm.gl, sm.x.a.sh]]); }
{ SEQ = 0; const et = board([shot(A, 1, 10), shot(H, 2, 89), shot(A, 3, 100), shot(H, 4, 118)]), sm = S.pbpSummary({ game: final(1, A, H, 0, 0, 4), plays: et }, 'soccer');
  T('4. soccer: extra time\'s shots are shots of the match, in no quarter-hour', () => [sm.x.a.sh[0] === 2 && sm.x.h.sh[0] === 2 && J([sm.x.a.q, sm.x.h.q]) === '[[1,0,0,0,0,0],[0,0,0,0,0,1]]', [sm.x.a.q, sm.x.h.q]]); }

/* ============================================================ 5. what is told of them, and the summaries kept with the old count */
const rowOf = (t, name, re) => { const x = sec(t, name); return x.split('\n').find(l => re.test(l)) || x; };
T('2. PLAY BY PLAY tells AWY 42.0 yards passing in the 1st, 5.0 and 8.0 rushing; DOWN BY DOWN 7.0 yards after a catch', () => { const t = S.brief(three3('nfl', gridPlays)), l = rowOf(t, 'PLAY BY PLAY', /rush yards/), y = (/yards after the catch [^·]*/.exec(sec(t, 'DOWN BY DOWN')) || [''])[0];
  return [/rush yards Q1 5\.0 · Q2 8\.0 · Q3 0\.0 · Q4 0\.0 · pass yards \(completions\) Q1 42\.0 · Q2 0\.0/.test(l) && /^yards after the catch 7\.0 a catch \(33% of receiving yards\)/.test(y), [l, y]]; });
T('3. SHOT QUALITY, ZONES & PENALTIES tells the fights: AWY "fighting 2.0" and 12.0 minutes a game, its opponents 12.0', () => { const x = sec(S.brief(three3('nhl', iceP)), 'SHOT QUALITY'), l = (/penalties taken a game: [^·]*/.exec(x) || [x])[0]; return [/^penalties taken a game: fighting 2\.0, tripping 1\.0 — 12\.0 minutes \(opponents 12\.0: fighting 2\.0, hooking 1\.0\)/.test(l), l]; });
const nil = g => ({ gameBoxScore: { teamBoxScores: [A, H].map(t => ({ teamId: t, statValues: sv({ shot: 9, cor: 4 }) })) }, metadata: g.awayTeamScore + g.homeTeamScore ? { scorers: { goals: { away: g.awayTeamScore ? [{ minutes: ["70'"] }] : [], home: g.homeTeamScore ? [{ minutes: ["45'+1"] }] : [] } } } : {} });
{ const d = () => { const x = three3('soccer', i => (i === 3 ? board([shot(A, 1, 10), shot(H, 2, 80)]) : socP()), nil); return x; }, t = S.brief(d());
  T('4. GOALS: a 0-0 is one of AWY\'s 3 matches — 1 goalless (Real lists no scorers for it: it was left out, "last 2")', () => { const g = sec(t, 'GOALS'); return [/AWY \(last 3\): scored 2, conceded 2/.test(g) && /AWY got it in 0\/3[^\n]*conceded it in 2\/3[^\n]*1 goalless/.test(g), g.slice(0, 1200)]; });
  T('4. PENALTIES & SET-PIECE TAKERS: AWY took 2 (its 2 goals from the spot), not 4', () => { const g = sec(t, 'PENALTIES'); return [/AWY \(last 3, every play\): penalties taken 2, scored 2/.test(g), g.slice(0, 700)]; }); }
{ const sched = [['W 2-0', 'EPL', 27], ['L 0-3', 'EPL', 20], ['D 1-1', 'EPL', 16], ['W 1-0', 'UCL', 12], ['L 1-2', 'UCL', 8], ['W 9-0', 'EPL', 400]].map(([sc, c, n], i) => ({ g: 900 + i, s: n > 300 ? 2026 : 2027, sc: sc.slice(2), o: sc[0], opp: 700 + i, v: i % 2 ? 'vs' : '@', d: 'Nov ' + (i + 1), c }));
  T('4. COMPETITION: AWY\'s record by competition is its whole season\'s, from its schedule — UCL W1 D0 L1, goals 2-2, EPL W1 D1 L1, goals 3-4; last season\'s 9-0 is not in it', () => { const d = three3('soccer', socP, nil); d.flow = { sched: { [A]: sched, [H]: [] } }; for (const x of d.teamData) for (const g of x.games || []) g.conference = 'EPL'; d.game.conference = 'EPL'; const g = sec(S.brief(d), 'COMPETITION'); return [/AWY by competition \(this season on Real\): UCL W1 D0 L1, goals 2-2 · EPL W1 D1 L1, goals 3-4/.test(g), g.slice(0, 900)]; }); }
T('(guard) no section crashed on any of these', () => [!crashed().length, crashed()]);
{ SEQ = 0; const P = iceP(), now = S.pbpSummary({ game: final(1, A, H, 2, 1, 3), plays: P }, 'nhl'), was = JSON.parse(J(now)); for (const s of ['a', 'h']) { delete was.x[s].pn.Fighting; was.x[s].pim -= 10; }
  const srt = x => (x && typeof x === 'object' && !Array.isArray(x) ? Object.fromEntries(Object.keys(x).sort().map(k => [k, srt(x[k])])) : x);
  T('5. hockey: a summary kept with the old count is put right from what it holds — the same as one read again —, once', () => { const m = S.fightMend(was); return [J(srt(m)) === J(srt(now)) && S.fightMend(m) === m, [m.x.a.pim, m.x.h.pim]]; });
  T('5. hockey: one with no fight stays as it is', () => { const z = { S: { a: { c: { Penalty: [1, 0, 0] } }, h: { c: {} } }, x: { a: { pim: 2 }, h: {} } }; return [S.fightMend(z) === z && S.fightMend(null) === null, z]; }); }
/* ============================================================ 6. and nothing else: this build against the same build with the old counts put back (tests/_v1790.js's V18442B) */
{ const { V18442B } = require('./_v1790'), OLD = V18442B(SRC), O = has('gridYd') ? load0(['pbpSummary', 'brief'], {}, { src: OLD }) : null;
  T('6. the old counts put back, each at its one place; a copy without them comes back as it is, one with a place gone is refused', () => { let threw = ''; try { V18442B(SRC.replace('if (tri) x.tpa[k]++;', '')); } catch (e) { threw = String(e.message); } return [OLD !== SRC && V18442B(OLD) === OLD && /not each there once/.test(threw), threw.slice(0, 80)]; });
  const parts = t => new Map(String(t).split(/\n(?=# )/).map(x => [x.split(/ \(|:|\n/)[0], x])), WANT = { nba: ['# CLUTCH TIME, ASSISTED BASKETS & SHOT RANGE', '# PLAY BY PLAY'], nfl: ['# DOWN BY DOWN, DRIVES & BIG PLAYS', '# PLAY BY PLAY'], nhl: ['# SHOT QUALITY, ZONES & PENALTIES'],
    soccer: ['# GOALS', '# LEADS & HOW EACH SIDE HOLDS THEM', '# PENALTIES & SET-PIECE TAKERS', '# PLAY BY PLAY', '# SHOTS IN DETAIL', '# TRAILING-SIDE PRESSURE'] };
  for (const [sp, make, box] of [['nba', hoopsPlays], ['nfl', gridPlays], ['nhl', iceP], ['soccer', i => (i === 3 ? board([shot(A, 1, 10), shot(H, 2, 80)]) : socP()), nil], ['mlb', () => score([play('Single', A, 1, 0, 0), play('HomeRun', H, 2, 0, 0, { points: 1 })])]]) {
    T(`6. ${sp}: what the briefing says otherwise is in ${(WANT[sp] || []).length || 'no'} section(s)${WANT[sp] ? `: ${WANT[sp].map(x => x.slice(2)).join(', ')}` : ''}; every other letter as before, the headings too`, () => {
      const d = three3(sp, make, box), was = { ...d, extra: { ...d.extra, pbp: Object.fromEntries(d.teamData[1].games.map((g, i) => { SEQ = 0; return [g.id, O.pbpSummary({ game: g, plays: make(i + 1) }, sp)]; })) } }, a = parts(S.brief(d)), b = parts(O.brief(was));
      const diff = [...new Set([...a.keys(), ...b.keys()])].filter(k => a.get(k) !== b.get(k)).sort(), heads = J([...a.values()].map(x => x.split('\n')[0])) === J([...b.values()].map(x => x.split('\n')[0]));
      return [heads && J(diff) === J((WANT[sp] || []).slice().sort()), diff]; }); } }
T('5. the versions: football 2, soccer 2, basketball 1; hockey stays at 1 (nothing of it is read again)', () => [J(S.PBP_V) === J({ soccer: 2, nhl: 1, nfl: 2, ncaaf: 2, nba: 1, wnba: 1, ncaam: 1, ncaaw: 1 }), S.PBP_V]);
(async () => {
  const realNow = Date.now; let skew = 0; Date.now = () => realNow() + skew;
  for (const sport of ['nba', 'soccer', 'nfl', 'nhl']) {
    const store = { settings: { minConf: 60, learn: false, apiKey: 'sk-ant-test' } }, asked = [], methods = new Set(); let fail = true;
    SEQ = 0; const make = { nba: hoopsPlays, soccer: socP, nfl: gridPlays, nhl: iceP }[sport], P = make(), z = P[P.length - 1], fin = { ...final(101, A, 901, z.awayTeamScore, z.homeTeamScore, z.period), sport, season: 2027, dateTime: days(1) };
    const plays = P.map(p => ({ ...p, teamId: p.teamId === H ? 901 : p.teamId, additionalInfo: p.additionalInfo.possessionTeamId === H ? { ...p.additionalInfo, possessionTeamId: 901 } : p.additionalInfo })), OLDV = { nba: 0, soccer: 1, nfl: 1, nhl: 1 }[sport];
    const old = S.pbpSummary({ game: fin, plays }, sport); if (OLDV) old.pv = OLDV; else delete old.pv; old.MARK = 'old'; if (sport === 'nhl') for (const s of ['a', 'h']) { delete old.x[s].pn.Fighting; old.x[s].pim -= 10; }
    const fetch = async (url, init = {}) => { skew += 250; methods.add(String(init.method || 'GET').toUpperCase()); const u = new URL(url), p = u.pathname; let body = {};
      if (p === `/games/1/sport/${sport}/light`) body = { game: { id: 1, sport, season: 2027, status: 'scheduled', dateTime: new Date(NOW + 3600e3).toISOString(), awayTeamId: A, homeTeamId: H } };
      else if (p === `/teams/${A}/sport/${sport}/recentgames`) body = { games: [fin] };
      else if (p === `/teams/${A}/sport/${sport}/schedule` && u.searchParams.get('season') === '2027') body = { schedule: { sections: [{ items: [{ type: 'game', gameId: 300, isGameFinal: true, status: 'final', scoreLabel: '2-0', outcome: 'W', competitionLabel: 'UCL', opponent: { id: 901 }, venueLabel: 'vs', dateLabel: 'Nov 3' }] }] } };
      else if (/\/games\/101\/sport\/[a-z]+\/feed$/.test(p) && u.searchParams.get('view') === 'all') { asked.push(p); if (fail) return { status: 503, ok: false, headers: { get: () => null }, json: async () => ({}), text: async () => '' }; body = { game: fin, plays }; }
      return { status: 200, ok: true, headers: { get: () => null }, json: async () => body, text: async () => J(body) }; };
    const R = load(['collect', 'wrappedFetch'], store, { fetch, win: { XMLHttpRequest: class { open() {} setRequestHeader() {} send() {} } }, setTimeout: (fn, ms) => (ms >= 8000 ? 0 : setTimeout(fn, Math.min(ms, 2))) });
    await R.wrappedFetch('https://web.realapp.com/livefeed/all/feed', { headers: { 'real-request-token': 'dummy' } });
    const K = `pbp2:${sport}:101`; store[K] = J(old); store.flowidx = J([K]);
    const one = async () => { asked.length = 0; const d = await R.collect(1, sport, () => {}); return { n: asked.length, sm: d?.extra?.pbp?.[101], sched: d?.flow?.sched?.[A], kept: JSON.parse(store[K] || 'null') }; };
    const a = await one(); fail = false; const b = await one(), c = await one();
    if (sport === 'nhl') { check('5. nhl: a kept summary is used at once with its fights\' minutes, no read of Real', a.n === 0 && b.n === 0 && a.sm?.x?.a?.pim === 12 && a.sm.MARK === 'old', { a: a.n, b: b.n, pim: a.sm?.x?.a?.pim }); }
    else {
      check(`5. ${sport}: Real not answering — the summary of the old count is not in the reading, and is still kept`, a.n >= 1 && !a.sm && a.kept?.MARK === 'old', { n: a.n, used: a.sm?.MARK, kept: a.kept?.MARK });
      check(`5. ${sport}: the next reading reads it once more, one GET, and keeps it with the new count`, b.n === 1 && b.sm && !b.sm.MARK && b.kept?.pv === S.PBP_V[sport] && !b.kept.MARK, { n: b.n, pv: b.kept?.pv });
      check(`5. (guard) ${sport}: …and the one after asks for it no more`, c.n === 0 && !!c.sm, { n: c.n }); }
    if (sport === 'soccer') check('4. soccer: the schedule\'s rows carry the competition Real names ("UCL") — where the record by competition comes from', c.sched?.length === 1 && c.sched[0].c === 'UCL' && c.sched[0].sc === '2-0', c.sched);
    check(`5. (guard) ${sport}: GET only`, methods.size === 1 && methods.has('GET'), [...methods]);
  }
  Date.now = realNow;
  done();
})();
