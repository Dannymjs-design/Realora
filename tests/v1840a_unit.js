// 1.84.0, part 4 — the lines priced or settled on the wrong part of the game (review E of 1.79.0, "Older than the join"): each check is wrong on
// 1.80.0 or marked (guard).
//   1 the NHL's "1P / 2P / 3P" (a period there, a three elsewhere)   2 a player's overtime, 4th-quarter and regulation points
//   3 "(excl. OT)" in every wording   4 a stretch of minutes, in every sport   5 what reads a part's name: hit rates, the Live board, the
//   picks that are over, the bets' keys, the kinds of record   6 one number a part: its card and the Projections tab, eight leagues
//   7 football's ball in the quarter it is played in   8 the NHL's level 3rd   9 the men's 1st-half total, as the panel makes it
// Part 1 — football's counts: each check from 10 on is wrong on 1.81.0 (881a065) or marked (guard).
//   10 the NFL's total yards, net of the sacks, at the doors a box comes in by   11 the touchdowns a side's points say
//   12 what the learner lets go, and what teaches it since
// 13–18: what the review of part 4 found (its report's I1, I2 and minor findings): each is wrong on 965b122, part 4 as it was reviewed, or
// marked (guard); 18 holds the four mutants of part 4 its own checks let live.
//   13 a half the panel prices before the game, in every sport with halves, and as it is saved   14 baseball's situation in its parts
//   15 "First Points", a level 2nd half, one key a bet, no chasing   16 a combo leg, lines already won   17 the sport asked about
// 19–20: what came after both were joined; each is wrong on 9bd5778 or marked (guard).
//   19 the NFL's TEAM SPLITS net too, and the words over a net number   20 regulation in every wording is one bet
//   21 the explorer's touchdowns are the panel's, live and final, a season's games too   22 every counted word after a bare "4th"
// 21–25: the review of the football counts (its report's I1, M1–M5) and the second look at part 4 (its S1, S2, S4, S5); wrong on 9bd5778, or marked
// (guard) — a mutant no check killed —; 24 is right there and wrong on 1.81.0: the four ways a final is read, none of which a check held.
//   23 the touchdowns box after box, and at a final whose rows don't add up   24 a kick run back at a final   25 the second look at part 4
//   node tests/v1840a_unit.js   (RP_FILE=<another copy> runs it against that copy)
'use strict';
process.env.TZ = 'UTC';
const fs = require('fs'), path = require('path');
const { load, check, done } = require('./_script');
const SRC = fs.readFileSync(process.env.RP_FILE || path.join(__dirname, '..', 'real-predictor.user.js'), 'utf8');
const T = (what, f) => { let r; try { r = f(); } catch (e) { return check(what, false, `threw: ${e && e.stack ? e.stack.split('\n').slice(0, 2).join(' | ') : e}`); } check(what, !!r[0], r[1]); };
const NAMES = ['cur', 'trackPick', 'liveBase', 'projLive', 'stampRowPts', 'momentGame', 'nhlQuiet', 'supportOf', 'genLines', 'gameProjHtml', 'gameWindow', 'partSay', 'betOf', 'sameBetKey', 'marketCat', 'pickHitRate', 'dropSettled', 'scoreDecided', 'partOverTxt', 'partPqFor', 'statRow', 'BETS_V', 'moveShare', 'partMk', 'propWin', 'tsWin', 'tsSameWin', 'mbAgainst', 'flipRel', 'minWin', 'partSnapNote', 'pboxSave', 'pboxKey', 'pboxSlim', 'partSeen', 'sgpPartMk'];
const has = n => new RegExp(`(?:function\\*?|const|let|var)\\s+${n}\\b|,\\s*${n}\\s*=`).test(SRC);
const S = load(NAMES.filter(has), { settings: { minConf: 60, learn: true } }, { src: SRC });
const cur = S.cur, names = { a: ['AWY', 'Away', 'Awayers'], h: ['HOM', 'Home', 'Homers'] };
const LEN = { nba: 12, wnba: 10, ncaaw: 10, ncaam: 20, nhl: 20, nfl: 15, ncaaf: 15, soccer: 45 }, NP = { nba: 4, wnba: 4, ncaaw: 4, nfl: 4, ncaaf: 4, ncaam: 2, nhl: 3, soccer: 2 };
const TOT = { nba: [110, 114], wnba: [80, 84], ncaaw: [62, 70], ncaam: [70, 76], nhl: [2.8, 3.2], nfl: [21, 24], ncaaf: [24, 28], soccer: [1.2, 1.6] };
const sv = o => Object.entries(o).map(([label, value]) => ({ label, value: String(value) }));
const sum = (r, i) => r.reduce((t, x) => t + x[i], 0);
/** A made-up game: rows — each period's score —, its clock in the last of them. */
function game(sp, per, m, s, rows, o = {}) {
  const g = { id: 9001, sport: sp, season: 2027, seasonType: 'Regular', status: o.final ? 'final' : 'inprogress', period: per, periodName: o.name || (o.final ? 'Final' : String(per)), timeRemainingMinutes: m, timeRemainingSeconds: s, awayTeamScore: sum(rows, 0), homeTeamScore: sum(rows, 1), awayTeamId: 1, homeTeamId: 2, awayTeam: { key: 'AWY', name: 'Awayers' }, homeTeam: { key: 'HOM', name: 'Homers' }, dateTime: '2026-12-18T00:00:00Z', ...(o.g || {}) };
  Object.assign(cur, { game: g, sport: sp, key: `${sp}:${g.id}`, gameId: g.id, watch: { sport: sp, id: g.id }, livePeriods: rows.map((x, i) => ({ label: String(i + 1), sequence: i + 1, awayTeamScore: x[0], homeTeamScore: x[1] })), liveBox: o.box || [], liveTeamBox: [], liveInjuries: [], boxAt: Date.now(), boxMom: null, preds: o.pre ? { pre: o.pre } : {}, data: o.pre || null, finalBox: o.final ? `${sp}:${g.id}` : null, partPq: null });
  return g;
}
const rec = (sp, pred = {}, x = {}) => ({ sport: sp, label: 'AWY @ HOM', kind: 'pre', at: Date.now() - 36e5, frac: 1, fracRaw: 1, names, live: null, ...x, pred: { projected_points: { away: TOT[sp][0], home: TOT[sp][1] }, team_picks: [], player_props: [], player_projections: [], period_points: [], ...pred } });
const tp = (market, pick, x = {}) => ({ market, pick, confidence: 62, projection: null, team: /^(AWY|HOM)/.test(pick) ? pick.slice(0, 3) : 'game', ...x });
const pp = (market, line, projection, x = {}) => ({ player: 'Sam Star', team: 'HOM', market, pick: 'over', line: String(line), projection, range_low: projection * 0.6, range_high: projection * 1.4, confidence: 62, ...x });
const st = (t, sp, g, box = [], o) => S.trackPick(t, !!t.player, rec(sp), g, box, false, false, o);
const say = x => (!x ? 'not followed' : x.done ? `${x.done} · ${x.txt}` : `${(100 * x.p).toFixed(1)}% · ${x.txt}`);
const on = x => (x && x.nums ? +x.nums.have + +x.nums.more : NaN);
const star = (o, id = 11) => [{ id: id * 7, playerId: id, teamId: 2, team: { key: 'HOM' }, player: { id, firstName: 'Sam', lastName: 'Star', displayName: 'S. Star' }, position: 'G', started: true, minutes: parseInt(o.min || o.toi || 0, 10), seconds: 0, onCourtAt: new Date().toISOString(), didNotPlay: false, statValues: sv(o) }];

// ===== 1. the NHL's "1P / 2P / 3P"
const NH = [[1, 1], [0, 1]]; // 1-2 with ten minutes of the 2nd left
T('1a the NHL\'s "1P Total", "2P Total", "3P Total": the period\'s own goals — won at 2, on the period being played, still to start — never the game\'s 3', () => { const g = game('nhl', 2, 10, 0, NH), r = ['1P Total', '2P Total', '3P Total Goals'].map(m => st(tp(m, 'Over 1.5'), 'nhl', g)); return [r[0]?.done === 'won' && /finished with 2/.test(r[0].txt) && !r[1]?.done && /^2nd period: 1 so far/.test(r[1].txt) && !r[2]?.done && /^3rd period: 0 so far/.test(r[2].txt), r.map(say)]; });
T('1b …as the same line written out: every price of "2P …" is "2nd Period …"\'s, to the last digit (total, a side\'s, winner, puck line)', () => { const g = game('nhl', 2, 10, 0, NH), L = [['Total', 'Over 1.5'], ['HOM Team Total', 'Over 1.5'], ['Winner', 'HOM'], ['Puck Line', 'HOM -0.5']], r = L.map(([m, p]) => ['2P', '2nd Period'].map(k => { const x = st(tp(`${k} ${m}`, p, { team: /Total$/.test(m) && !/Team/.test(m) ? 'game' : 'HOM' }), 'nhl', g); return x && !x.done ? [x.p, x.txt] : say(x); })); return [r.every(([x, y]) => JSON.stringify(x) === JSON.stringify(y) && Array.isArray(x)), r]; });
T('1c a player\'s "1P Shots on Goal": what he had in the 1st period, not his game so far', () => { const g = game('nhl', 1, 8, 0, [[1, 0]]), x = st(pp('1P Shots on Goal', 1.5, 1.2), 'nhl', g, star({ g: 0, a: 0, sog: 1, toi: '6:00' })); return [!!x && !x.done && /^1st period: /.test(x.txt), say(x)]; });
T('1d "1P + 2P Total" asks two periods: not followed, never the whole game', () => { const g = game('nhl', 2, 10, 0, NH); return [st(tp('1P + 2P Total', 'Over 3.5'), 'nhl', g) === null, say(st(tp('1P + 2P Total', 'Over 3.5'), 'nhl', g))]; });
T('1e (guard) "3P" is a three everywhere else: basketball\'s "3P Made" is no 3rd period, soccer\'s and football\'s words stay as written', () => { const r = [['nba', '3P Made'], ['ncaaw', 'Team 3P Total'], ['wnba', '3P'], ['nfl', '2P Conversions'], ['soccer', '1P Total']].map(([sp, m]) => [S.partSay(m, sp), S.gameWindow(m.toLowerCase(), sp, rec(sp), 1)]); return [r.every(([x, w], i) => x === ['3P Made', 'Team 3P Total', '3P', '2P Conversions', '1P Total'][i] && w === null), r]; });
T('1f (guard) "3P+" is a count, "4+ 3P" too: no period, in the NHL either', () => { const r = ['3P+', '2P or more', '+3P'].map(m => S.partSay(m, 'nhl')); return [r.join() === '3P+,2P or more,+3P', r]; });

// ===== 2. a player's part named by its ordinal, overtime, regulation
const NB = [[28, 30], [27, 25], [14, 18]]; // the 3rd quarter, 6:00 left
const bx = o => star({ min: 24, pts: 14, reb: 5, ast: 3, ...o });
T('2a "OT Points", "Overtime Points", "Points in OT": not followed before, in or after overtime — it was his whole game\'s (54%, then lost)', () => { const r = [['OT Points'], ['Overtime Points'], ['Points in OT'], ['OT Rebounds']].flatMap(([m]) => [st(pp(m, 2.5, 3), 'nba', game('nba', 3, 6, 0, NB), bx()), st(pp(m, 2.5, 3), 'nba', game('nba', 5, 3, 0, [...NB.slice(0, 2), [25, 25], [20, 20], [4, 4]]), bx({ min: 38, pts: 25 })), st(pp(m, 2.5, 3), 'nba', game('nba', 5, 0, 0, [...NB.slice(0, 2), [25, 25], [20, 20], [4, 8]], { final: true }), bx({ min: 40, pts: 25 }))]); return [r.every(x => x === null), r.map(say)]; });
T('2b …the NHL\'s and football\'s too', () => { const r = [st(pp('OT Shots on Goal', 0.5, 0.6), 'nhl', game('nhl', 2, 10, 0, NH), star({ g: 0, a: 0, sog: 2, toi: '9:00' })), st(pp('Overtime Receiving Yards', 9.5, 12), 'nfl', game('nfl', 2, 10, 0, [[7, 3], [0, 7]]), star({ rec: 4, reyds: 41, td: 0 }))]; return [r.every(x => x === null), r.map(say)]; });
T('2c "4th Points" is the 4th quarter\'s: nothing of it before it starts, priced as "4th Quarter Points" is to the last digit', () => { const g = game('nba', 3, 6, 0, NB), r = ['4th Points', '4th Quarter Points', '3rd Points', '3rd Quarter Points'].map(m => st(pp(m, 5.5, 7), 'nba', g, bx())); return [!!r[0] && /^4th quarter: has 0/.test(r[0].txt) && r[0].p === r[1]?.p && r[0].txt === r[1].txt && say(r[2]) === say(r[3]), r.map(say)]; });
T('2d a side\'s and the game\'s "4th Total Points", "3rd Spread", the men\'s "1st Points" (a half), the NHL\'s "3rd Total"', () => { const g = game('nba', 3, 6, 0, NB), a = [st(tp('4th Total Points', 'Over 105.5'), 'nba', g), st(tp('3rd Spread', 'HOM -2.5'), 'nba', g)], b = st(tp('1st Total', 'Over 60.5'), 'ncaam', game('ncaam', 1, 10, 0, [[18, 20]])), c = st(tp('3rd Total Goals', 'Over 1.5'), 'nhl', game('nhl', 2, 10, 0, NH)); return [/^4th quarter: 0 so far/.test(a[0]?.txt) && /^3rd quarter: up 4/.test(a[1]?.txt) && /^1st half: 38 so far/.test(b?.txt) && /^3rd period: 0 so far/.test(c?.txt), [...a, b, c].map(say)]; });
T('2e (guard) an order is no part: "1st Goal", "First Touchdown Scorer", "First Rushing Touchdown", "1st Downs", "First Basket", "1st Goalscorer"', () => { const L = [['nhl', '1st Goal'], ['nfl', 'First Touchdown Scorer'], ['nfl', 'First Rushing Touchdown'], ['nfl', '1st Downs'], ['nba', 'First Basket'], ['nhl', '1st Goalscorer'], ['nba', 'First Points Scorer']], r = L.map(([sp, m]) => S.partSay(m, sp)); return [r.every((x, i) => x === L[i][1]), r]; });
T('2f "Regulation Points", "Points (excl. OT)": in regulation his whole game with no overtime in it; in overtime what he had at its start', () => {
  // (both sides' minutes add up to the clock's, as Real's box has them: his own minutes count then, and an overtime's chance in them)
  const PJ = { player_projections: [{ player: 'Sam Star', team: 'HOM', stats: [{ stat: 'MIN', value: 38 }, { stat: 'PTS', value: 26 }] }] }, full = (E, me) => { const o = (id, tid, mins) => ({ ...star({ min: mins, pts: 8 }, id)[0], teamId: tid, player: { id, firstName: 'Al', lastName: `Other${id}` } }), left = E * 5 - me.min; return [star(me)[0], ...[E, E, E, left - 3 * E].map((m, i) => o(20 + i, 2, m)), ...[E, E, E, E, E].map((m, i) => o(30 + i, 1, m))]; };
  const st = (t, sp, g, box) => { cur.liveBox = box; return S.trackPick(t, true, rec(sp, PJ), g, box); };
  const lvl = [[28, 28], [27, 27], [25, 25], [20, 20]], M = ['Regulation Points', 'Points in Regulation', 'Points (Regulation)', 'Points (excl. OT)', 'Points - no OT'];
  const g0 = game('nba', 4, 1, 0, lvl), W = st(pp('Points', 25.5, 26), 'nba', g0, full(47, { min: 37, pts: 24 })), r0 = M.map(m => st(pp(m, 25.5, 26), 'nba', g0, full(47, { min: 37, pts: 24 })));
  S.partSeen.clear(); const box0 = full(48, { min: 38, pts: 24 }), gE = game('nba', 4, 0, 0, lvl, { name: 'End 4th', box: box0 }); S.partSnapNote(gE, box0, 'nba');
  const g1 = game('nba', 5, 2, 0, [...lvl, [4, 4]]), r1 = M.map(m => st(pp(m, 25.5, 26), 'nba', g1, full(51, { min: 41, pts: 29 }))), w1 = st(pp('Points', 25.5, 26), 'nba', g1, full(51, { min: 41, pts: 29 }));
  return [r0.every(x => x && !x.done && x.p < W.p - 0.01 && x.p === r0[0].p) && r1.every(x => x?.done === 'lost') && w1?.done === 'won', { whole: say(W), regulation: r0.map(say), inOT: r1.map(say), wholeInOT: say(w1) }]; });
T('2g a part\'s plus / minus isn\'t his game\'s ("4th Quarter Plus/Minus"): not followed', () => { const x = st(pp('4th Quarter Plus/Minus', 1.5, 2), 'nba', game('nba', 3, 6, 0, NB), bx({ '+/-': '+9' })); return [x === null, say(x)]; });

// ===== 3. overtime left out, in any wording
const X = ['(excl. OT)', '(excluding overtime)', '(without overtime)', '(not including OT)', '- no OT', '(OT excluded)', '(OT not included)', 'without OT', '(Regulation Only)', 'ex OT', '- Reg. Time', '(Regular-Time)', '(Reg. only)', '(does not include overtime)'];
T('3a "2nd Half Total (excl. OT)" and thirteen more wordings: 100 in regulation\'s half, 124 with overtime — Over 105.5 is lost, in five leagues with an overtime', () => { const out = []; for (const sp of ['nba', 'wnba', 'ncaaw', 'ncaam', 'nfl', 'ncaaf']) { const four = NP[sp] === 4, k = /nf|aaf/.test(sp) ? 0.25 : 1, R = four ? [[25, 25], [25, 25], [25, 25], [25, 25], [10, 14]] : [[50, 50], [50, 50], [10, 14]], rows = R.map(x => x.map(v => Math.round(v * k))), L = 105.5 * k; for (const w of X) { const x = st(tp(`2nd Half Total ${w}`, `Over ${Math.round(L) + 0.5}`), sp, game(sp, NP[sp] + 1, 0, 0, rows, { final: true })); if (x?.done !== 'lost') out.push(`${sp} ${w}: ${say(x)}`); } } return [!out.length, out.length ? out.slice(0, 6) : 'all lost']; });
T('3b (guard) with nothing said, or "(incl. OT)", "(OT included)", the 2nd half counts it: won', () => { const R = [[25, 25], [25, 25], [25, 25], [25, 25], [10, 14]], r = ['2nd Half Total', '2nd Half Total (incl. OT)', '2nd Half Total (including overtime)'].map(m => st(tp(m, 'Over 105.5'), 'nba', game('nba', 5, 0, 0, R, { final: true }))); return [r.every(x => x?.done === 'won'), r.map(say)]; });
T('3c "2nd Half Spread (excl. OT)" and "2nd Half Moneyline (excl. OT)": level at regulation\'s end is level, whoever wins in overtime', () => { const g = game('nba', 5, 0, 0, [[25, 25], [25, 25], [25, 25], [25, 25], [10, 14]], { final: true }), r = [st(tp('2nd Half Spread (excl. OT)', 'HOM -2.5'), 'nba', g), st(tp('2nd Half Spread (excl. OT)', 'AWY +1.5'), 'nba', g)]; return [r[0]?.done === 'lost' && r[1]?.done === 'won', r.map(say)]; });
T('3d before the end it holds no overtime: level with 0:20 left, "2nd Half Total Over" is likelier with it than without', () => { const g = game('nba', 4, 0, 20, [[25, 25], [25, 25], [25, 25], [24, 24]]), a = st(tp('2nd Half Total', 'Over 102.5'), 'nba', g), b = st(tp('2nd Half Total (excl. OT)', 'Over 102.5'), 'nba', g); return [!!a && !!b && a.p > b.p + 0.1 && !/overtime/.test(b.txt), [say(a), say(b)]]; });
T('3e "Total Points (excl. OT)" and "Total Points (OT included)" are followed, each by its words (both had no live line)', () => { const g = game('nba', 5, 0, 0, [[25, 25], [25, 25], [25, 25], [25, 25], [10, 14]], { final: true }), r = [st(tp('Total Points (excl. OT)', 'Over 205.5'), 'nba', g), st(tp('Total Points (OT included)', 'Over 205.5'), 'nba', g)]; return [r[0]?.done === 'lost' && r[1]?.done === 'won', r.map(say)]; });
T('3f (guard) a pick that is only "No Overtime" still answers the overtime question', () => { const g = game('nba', 4, 2, 0, [[25, 25], [25, 25], [25, 25], [12, 24]]), r = [st(tp('Overtime', 'No Overtime'), 'nba', g), st(tp('Will the game go to overtime?', 'No'), 'nba', g)]; return [r.every(x => x && !x.done && x.p > 0.9) && S.partSay('No Overtime', 'nba') === 'No Overtime', r.map(say)]; });
T('3g (guard) a 4th quarter never counts overtime, a 2nd half and the rest of the game do', () => { const R = [[25, 25], [25, 25], [25, 25], [25, 25], [10, 14]], g = game('nba', 5, 0, 0, R, { final: true }), r = [st(tp('4th Quarter Total', 'Over 55.5'), 'nba', g), st(tp('2nd Half Total', 'Over 105.5'), 'nba', g)]; return [r[0]?.done === 'lost' && r[1]?.done === 'won', r.map(say)]; });

// ===== 4. a stretch of minutes
T('4a "Last 5 Minutes Spread" and Total are no whole game\'s in football, the NHL and soccer, nor "Last Five Minutes" in basketball: not followed', () => { const G = { nba: () => game('nba', 3, 6, 0, NB), nfl: () => game('nfl', 4, 4, 0, [[7, 3], [7, 0], [3, 7], [7, 3]]), ncaaf: () => game('ncaaf', 4, 4, 0, [[7, 3], [7, 0], [3, 7], [7, 3]]), nhl: () => game('nhl', 3, 4, 0, [[1, 1], [1, 0], [0, 1]]), soccer: () => game('soccer', 2, 80, 0, [[1, 0], [0, 1]]) }, out = []; for (const sp of Object.keys(G)) for (const [m, p] of [['Last Five Minutes Spread', 'HOM -2.5'], ['Last 5 Minutes Total', 'Over 1.5'], ['Final 2 Minutes Total Points', 'Over 3.5'], ['Last 10 Mins Moneyline', 'HOM']]) { const x = st(tp(m, p), sp, G[sp]()); if (x !== null) out.push(`${sp} ${m}: ${say(x)}`); } return [!out.length, out.length ? out : 'none followed']; });
T('4c (guard) the match\'s own length is the match: "Total Goals (90 mins)", "60 Minute Total", "Total Points (48 min)"', () => { const r = [st(tp('Total Goals (90 mins)', 'Over 2.5'), 'soccer', game('soccer', 2, 80, 0, [[1, 0], [0, 1]])), st(tp('60 Minute Total', 'Over 5.5'), 'nhl', game('nhl', 3, 4, 0, [[1, 1], [1, 0], [0, 1]])), st(tp('Total Points (48 min)', 'Over 220.5'), 'nba', game('nba', 3, 6, 0, NB))]; return [r.every(x => x && !x.done && Number.isFinite(x.p)), r.map(say)]; });
T('4d (guard) "Goal in the First 10 Minutes" · Yes and a player\'s "Minutes" keep their own reading', () => { const r = [st(tp('Goal in the First 10 Minutes', 'Yes'), 'nhl', game('nhl', 1, 15, 0, [[0, 0]])), st(pp('Minutes', 33.5, 35), 'nba', game('nba', 3, 6, 0, NB), bx())]; return [r.every(x => x && Number.isFinite(x.p)) && /first 10/.test(r[0].txt), r.map(say)]; });

// ===== 5. what reads a part's name
const key = (m, pick, sp, o = {}) => { const b = S.betOf({ market: m, pick, team: 'game', counts: 'score', ...o }, !!o.player, false, names, sp); return b && b.k; };
T('5d a bet is keyed by the part it is on: "1P Total" with "1st Period Total", "4th Points" with "4th Quarter Points", a quarter\'s "(excl. OT)" with the quarter\'s; "(excl. OT)" and "(Regulation)" apart from the plain line; minutes have no bet', () => {
  const o = { player: 'Sam Star', line: '5.5', pick: 'over', team: 'HOM' }, same = [[key('1P Total', 'Over 1.5', 'nhl'), key('1st Period Total', 'Over 1.5', 'nhl')], [key('3P Moneyline', 'HOM', 'nhl', { team: 'HOM' }), key('3rd Period Moneyline', 'HOM', 'nhl', { team: 'HOM' })], [key('4th Total', 'Over 55.5', 'nba'), key('4th Quarter Total', 'Over 55.5', 'nba')], [key('4th Points', '', 'nba', o), key('4th Quarter Points', '', 'nba', o)], [key('4th Quarter Total (excl. OT)', 'Over 55.5', 'nba'), key('4th Quarter Total', 'Over 55.5', 'nba')]];
  const diff = [[key('2nd Half Total (excl. OT)', 'Over 105.5', 'nba'), key('2nd Half Total', 'Over 105.5', 'nba')], [key('Total Goals (Regulation)', 'Over 5.5', 'nhl'), key('Total Goals', 'Over 5.5', 'nhl')], [key('Points (excl. OT)', '', 'nba', o), key('Points', '', 'nba', o)], [key('Regulation Points', '', 'nba', o), key('Points', '', 'nba', o)]];
  const none = [key('Last 5 Minutes Spread', 'HOM -2.5', 'nfl', { team: 'HOM' }), key('Last 5 Minutes Total', 'Over 9.5', 'nhl')];
  return [same.every(([a, b]) => a && a === b) && diff.every(([a, b]) => a && b && a !== b) && none.every(x => !x), { same, diff, none }]; });
T('5e …so a saved reading is tagged again: BETS_V 10', () => [/const BETS_V = (1\d|[2-9]\d);/.test(SRC), (/const BETS_V = \d+/.exec(SRC) || [])[0]]);
T('5f the record files them with the other quarters and periods ("1P Total", "3P Moneyline", "4th Total Points"); (guard) never basketball\'s "3P Made" or "3P Total"', () => { const r = [['1P Total', 'Over 1.5'], ['3P Moneyline', 'HOM'], ['4th Total Points', 'Over 55.5'], ['3P Total', 'Over 24.5'], ['Team 3P Made', 'Over 12.5'], ['2nd Half Total', 'Over 110.5']].map(([m, p]) => S.marketCat('team', m, p)); return [r.slice(0, 3).every(x => x === 'quarter / period') && r.slice(3).every(x => x === 'total'), r]; });

// ===== 6. one number a part: its card, the Projections tab's row
const SPLIT = { nba: [['Q1', 0.255], ['Q2', 0.25], ['Q3', 0.256], ['Q4', 0.239]], wnba: [['Q1', 0.25], ['Q2', 0.25], ['Q3', 0.25], ['Q4', 0.25]], ncaaw: [['Q1', 0.25], ['Q2', 0.25], ['Q3', 0.25], ['Q4', 0.25]], ncaam: [['H1', 0.47], ['H2', 0.53]], nhl: [['P1', 0.3], ['P2', 0.35], ['P3', 0.35]], nfl: [['Q1', 0.2], ['Q2', 0.3], ['Q3', 0.22], ['Q4', 0.28]], ncaaf: [['Q1', 0.22], ['Q2', 0.3], ['Q3', 0.22], ['Q4', 0.26]] };
const LAB = { Q1: '1st Quarter', Q2: '2nd Quarter', Q3: '3rd Quarter', Q4: '4th Quarter', H1: '1st Half', H2: '2nd Half', P1: '1st Period', P2: '2nd Period', P3: '3rd Period' };
function pre(sp, side = false) { // (a pre-game reading with its rows and Claude's own pick on each part, stamped as run() stamps them)
  const [A, H] = TOT[sp], parts = SPLIT[sp].map(x => x[0]).concat(NP[sp] === 4 ? ['H1', 'H2'] : []), r = rec(sp, { period_points: SPLIT[sp].map(([k, f]) => ({ period: k, away: +(A * f).toFixed(2), home: +(H * f).toFixed(2) })) });
  r.pred.team_picks = parts.map(p => (side ? tp(`${LAB[p]} HOM Team Total`, `Over ${sp === 'nhl' ? 9.5 : 299.5}`, { p, team: 'HOM' }) : tp(`${LAB[p]} Total`, `Over ${sp === 'nhl' ? 9.5 : 299.5}`, { p })));
  const g0 = S.momentGame(r, { awayTeamId: 1, homeTeamId: 2 });
  S.stampRowPts(r.pred, sp, names, null, 1, pts => { const r2 = { ...r, pred: { ...r.pred, projected_points: pts } }; return { track: t => S.nhlQuiet(() => S.trackPick(t, false, r2, g0, [])) }; });
  return r;
}
const tot2 = (v, x, side) => { const s = y => (side ? y[1] : y[0] + y[1]); return !v ? null : v.state === 'done' ? s(v.got) : v.state === 'next' ? (v.proj ? s(v.proj) : side ? x.home : x.away + x.home) : s(v.have) + s(v.more); };
/** Every part's number on its card and on the tab, for one moment → [[part, card, tab]]. */
function both(sp, r, g, side = false) {
  const lv = S.projLive(r), cell = {}; for (const x of r.pred.period_points) cell[x.period] = tot2(lv.part(x), x, side); if (NP[sp] === 4) { cell.H1 = cell.Q1 + cell.Q2; cell.H2 = cell.Q3 + cell.Q4; }
  return r.pred.team_picks.map(t => { const x = S.trackPick(t, false, r, g, []); return x && x.nums ? [t.p, +on(x).toFixed(3), +cell[t.p].toFixed(3)] : null; }).filter(Boolean);
}
/** …over a whole game at a pace: the widest gap by part. */
function gaps(sp, pace, side = false) {
  const r = pre(sp, side), P = NP[sp], L = LEN[sp], out = {}, [A, H] = TOT[sp], cum = f => [Math.round(A * pace * f), Math.round(H * pace * f)];
  for (let i = 1; i < 16; i++) { const f = i / 16, per = Math.min(P, Math.floor(f * P + 1e-9) + 1), left = (per / P - f) * P * L, rows = []; for (let k = 1; k <= per; k++) { const a = cum(Math.min(f, k / P)), b = cum(Math.min(f, (k - 1) / P)); rows.push([a[0] - b[0], a[1] - b[1]]); } const g = game(sp, per, Math.floor(left + 1e-9), Math.round((left % 1) * 60), rows, { pre: r }); for (const [p, c, t] of both(sp, r, g, side)) if (!out[p] || Math.abs(c - t) > Math.abs(out[p][0])) out[p] = [+(c - t).toFixed(2), c, t, `P${per} ${left.toFixed(1)}`]; }
  return out;
}

// ===== 7. football: the drive being played
const ball = (side, y, d = 1, t = 10) => ({ possessionTeamId: side, additionalInfo: { possessionTeamId: side, down: d, distanceToGo: t, yardsToEndzone: y } });

// ===== 8. the NHL level in the 3rd

// ===== 9. the panel's own 1st-half total

// ============================== part 1 — football's counts ==============================
const AT = async (what, f) => { let r; try { r = await f(); } catch (e) { return check(what, false, `threw: ${e && e.stack ? e.stack.split('\n').slice(0, 2).join(' | ') : e}`); } check(what, !!r[0], r[1]); };
const J = JSON.stringify, fsv = o => Object.entries(o).map(([label, value]) => (typeof value === 'number' ? { label, value, displayValue: value, secondaryValue: null, headToHeadValue: value } : { label, value }));
const A = 26, H = 30;
/** A side's players: its passer, its runner, its kicker (fg / xp as Real writes them; k0: no kicker's line). */
const side = (id, o = {}) => [
  { id: id * 10 + 1, playerId: id * 10 + 1, teamId: id, player: { firstName: 'Pat', lastName: `Passer${id}` }, statValues: fsv({ 'c/att': '20/30', pyds: 260, ptd: 1, int: 0, car: 2, ruyds: 5, rutd: 0, sack: 3 }) },
  { id: id * 10 + 2, playerId: id * 10 + 2, teamId: id, player: { firstName: 'Ron', lastName: `Runner${id}` }, statValues: fsv({ yds: 90, td: o.td || 0, car: 18, ruyds: 90, rutd: o.td || 0, lng: 20, rec: 1, reyds: 0, retd: 0 }) },
  ...(o.k0 ? [] : [{ id: id * 10 + 3, playerId: id * 10 + 3, teamId: id, player: { firstName: 'Kit', lastName: `Kicker${id}` }, statValues: fsv({ 'fg%': o.fg || '0/0', 'xp%': o.xp || '0/0', lng: 40 }) }])];
const team = (id, o = {}) => ({ id: id * 100, teamId: id, sport: 'nfl', statValues: fsv({ yds: o.yds ?? 380, fd: 20, to: 1, ruyds: o.ru ?? 100, pyds: o.py ?? 255, sack: 2, td: o.dtd || 0, sfty: o.sf || 0 }) });
const pers = rows => rows.map((x, i) => ({ sequence: i + 1, label: ['1st', '2nd', '3rd', '4th'][i], awayTeamScore: x[0], homeTeamScore: x[1] }));
/** A /stats answer: each side's lines, its team row, the period rows. */
const boxOf = (a, h, rows) => JSON.parse(J({ playerBoxScores: [...side(A, a), ...side(H, h)], gameBoxScore: { periods: pers(rows), teamBoxScores: [team(H, h), team(A, a)] }, stats: { runs: [] } }));
const val = (row, l) => { const q = row && (row.statValues || []).find(x => x.label === l); return q ? q.value : null; };
const tbRow = (st, id) => ((st && st.gameBoxScore && st.gameBoxScore.teamBoxScores) || []).find(t => t.teamId === id);
const RJ = (st, b) => ({ ok: st === 200, status: st, url: '', headers: { get: () => null }, json: async () => b, clone() { return this; }, text: async () => J(b) });
const NM2 = ['cur', 'view', 'settings', 'realGetRaw', 'wrappedFetch', 'readLiveBox0', 'boxFromPage', 'wsHeard', 'trackPick', 'projLive', 'footballTds', 'nflNet', 'trackHtml', 'gameProjHtml', 'tablesHtml', 'sxSeries', 'sxTonight', 'sxStatBy', 'sxTeamBoxVal', 'fbTdBare', 'settleGame', 'gradeOne', 'bglRead', 'bglSnap', 'run', 'fbTdLines', 'fbTdFit', 'fbTdSee', 'fbTdAll', 'teamCount', 'TD_ALTS', 'gradeTeamNums', 'brief', 'fdMakeTxt', 'sxTdP', 'sxNetYd', 'getLearn', 'updateLearn', 'learnSave', 'learnBlock', 'learnInputs', 'learnInputsBack', 'gradeTables', 'learnKey', 'raFlushAll', 'sxProjOf'].filter(has);
/** The script with a stand-in Real that answers each path from ANS, signed in. */
async function world(sport = 'nfl', store = {}) {
  const { claude, ...kept } = store, st$ = { settings: { minConf: 60, learn: true, keepAnswers: !!store.keep }, ...kept }, ANS = new Map(), calls = [], X = load(NM2, st$, { src: SRC, ...(claude ? { claude } : {}), setTimeout: (f, ms) => (ms < 7000 ? setTimeout(f, 0) : 0),
    fetch: async url => { const q = String(url).replace(/^https:\/\/[^/]+/, ''); calls.push(q); return ANS.has(q) ? RJ(200, JSON.parse(J(ANS.get(q)))) : RJ(/livefeed/.test(q) ? 200 : 404, {}); } });
  await X.wrappedFetch('https://web.realapp.com/livefeed/all/feed', { headers: { 'real-auth-info': 'x', 'real-request-token': 'y' } });
  X.store$ = st$; return { X, ANS, calls };
}
const LIVE = (sp, a, h, o = {}) => ({ id: 9002, sport: sp, season: 2027, seasonType: 'Regular', status: 'inprogress', period: 3, periodName: '3rd', timeRemainingMinutes: 8, timeRemainingSeconds: 0, awayTeamScore: a, homeTeamScore: h, awayTeamId: A, homeTeamId: H, awayTeam: { id: A, key: 'AWY', name: 'Awayers' }, homeTeam: { id: H, key: 'HOM', name: 'Homers' }, dateTime: new Date(Date.now() - 2 * 36e5).toISOString(), ...o });
const seat = (X, g) => Object.assign(X.cur, { game: g, sport: g.sport, key: `${g.sport}:${g.id}`, gameId: g.id, watch: { sport: g.sport, id: g.id }, boxAt: X.cur.key === `${g.sport}:${g.id}` ? X.cur.boxAt || 0 : 0 });
const mkRec = (pred = {}, x = {}) => ({ sport: 'nfl', label: 'AWY @ HOM', kind: 'pre', at: Date.now() - 3 * 36e5, frac: 1, fracRaw: 1, names, live: null, ...x, pred: { projected_points: { away: 21, home: 24 }, winner: { team: 'HOM', win_probability: 58 }, team_picks: [], player_props: [], player_projections: [], team_stats: [], market_reads: [], ...pred } });

(async () => {
  // ===== 10. the NFL's total yards
  const P = '/games/9002/sport/nfl/stats', G0 = boxOf({ td: 2, xp: '2/2' }, { td: 1, xp: '1/1', yds: 355 }, [[7, 0], [7, 7]]);
  const yCard = tp('AWY Total Yards', 'Over 340.5', { team: 'AWY', counts: 'total yards', projection: 350 });


  // ===== 11. the touchdowns
  // the made-up drive: the kick run back is in nobody's line. Real's box a moment behind the score its store shows, lines and rows of one moment

  // ===== 12. the learner
  const E = (n, sum) => ({ n, sum, abs: Math.abs(sum), rn: 0, in: 0, below: 0, above: 0 }), band = { '80-84': { n: 6, won: 3, sum: 492 } }, lk = { g: 4, n: 8, sx: 0.4, sy: -3, sxx: 5, syy: 9, sxy: 1.5 };
  const full = () => ({ games: 6, wins: 3, n: 1, rec: {}, calib: {}, calibV: 99, fgV: 1, kindSeeded: 1, teamErr: { pre: { 'total yards': E(6, 90), yards: E(2, 30), 'rushing yards': E(6, 12), 'passing yards': E(6, -9), sacks: E(6, 6) }, live: { 'Total Yards': E(5, 70) } },
    gen: { calSeeded: 1, pre: { w: 1, l: 1, p: 0, bands: {} }, byKind: { 'team:total yards': { w: 6, l: 6 }, 'team:passing yards': { w: 2, l: 1 } }, cal: { pre: { '*': band, 'team:total yards': band, 'team:total yards|over': band, 'team:rushing yards|over': band } } }, sgp: { v: 1, seeded: 1, link: { 't:total yards~own': lk, 't:total yards~opp': lk, 't:rushing yards~own': lk } } });
  const keys = L => J([Object.keys(L.teamErr.pre).sort(), Object.keys(L.teamErr.live), Object.keys(L.gen.byKind), Object.keys(L.gen.cal.pre).sort(), Object.keys(L.sgp.link)]);
  const T2 = m => ({ picks: [], misses: [], ...m, fg: 1, tables: { live: false, parts: [], reads: [], fg: 1, ...m, team: [{ team: 'AWY', side: 'a', stat: 'total yards', projected: 372, low: 300, high: 440, actual: 355 }, { team: 'AWY', side: 'a', stat: 'passing yards', projected: 250, low: 200, high: 300, actual: 255 }] } }), sv0 = i => ({ sport: 'nfl', at: Date.now() - i * 1e6, kind: 'pre', pred: { team_picks: [], player_props: [] } });


  // ===== 13. the panel's own half lines, before the game: every sport with halves
  const HS = ['nba', 'wnba', 'ncaaw', 'ncaam', 'nfl', 'ncaaf', 'soccer'], SP2 = { ...SPLIT, soccer: [['H1', 0.45], ['H2', 0.55]] };
  const lineN = t => +(/(\d+(?:\.\d+)?)\s*$/.exec(t.pick) || [])[1], near = t => (/Half Total/.test(t.market) ? 1.01 : 2.01) /* (a football side scores by sevens and threes: its even line can be two points off) */, halfT = G => ((G && G.team) || []).filter(t => /^(1st|2nd) Half (?:\w+ Team )?Total$/.test(t.market));
  // the save path: a stand-in Claude's reading, made and stored as run() stores one
  const TM = { [A]: { id: A, key: 'AWY', name: 'Aways' }, [H]: { id: H, key: 'HOM', name: 'Homes' } }; let gid = 5000;
  const saved = async sp => {
    const [pa, ph] = TOT[sp], rowsS = (n, us, them) => Array.from({ length: n }, (_, i) => ({ g: gid++, s: 2026, sc: `${Math.round(us) + (i % 3)}-${Math.round(them) + (i % 2)}`, o: us > them ? 'W' : 'L', opp: 900 + i, v: i % 2 ? '@' : 'vs', d: 'Nov 1' })), st = { settings: { minConf: 60, apiKey: 'sk-ant-test', saver: false, learn: true, dailyBudget: 50, auto: true, model: 'claude-sonnet-5-5' } };
    const kindOf = b => { const t = J(b); return t.includes('# THE READING (fixed)') ? 'picks' : 'reading'; }, claude = b => (kindOf(b) === 'picks' ? { team_picks: [], player_props: [] } : { summary: 's', winner: { team: 'Homes', win_probability: 57, projected_score: `AWY ${Math.round(pa)} - HOM ${Math.round(ph)}` }, projected_points: { away: pa, home: ph }, team_picks: [], player_props: [], player_projections: [], key_factors: ['k'], risks: ['r'], poll_picks: [], period_points: SP2[sp].map(([k, f]) => ({ period: k, away: +(pa * f).toFixed(2), home: +(ph * f).toFixed(2) })), team_stats: [], market_reads: [] });
    const X = load(['readingSteps', 'cur'], st, { src: SRC, claude, fetch: async () => RJ(404, {}), setTimeout: (f, ms) => (ms >= 8000 ? 0 : setTimeout(f, Math.min(ms, 3))) });
    const g = { id: 1, sport: sp, season: 2026, seasonType: 'regularseason', status: 'scheduled', dateTime: new Date(Date.now() + 36e5).toISOString(), awayTeamId: A, homeTeamId: H, awayTeam: TM[A], homeTeam: TM[H] };
    const d = { game: g, live: false, stats: null, teamIds: [A, H], deep: {}, key: [], feeds: [], players: { players: [] }, extra: { pastTalk: {}, tags: {}, pbp: {} }, teamData: [{ team: TM[A] }, { games: [] }, TM[A], { team: TM[H] }, { games: [] }, TM[H]], teamFeeds: [{ games: [] }, { games: [] }], flow: { sched: { [A]: rowsS(12, pa, ph), [H]: rowsS(12, ph, pa) }, perTeam: {}, sums: {} }, posts: { posts: [] }, postComments: [], polls: [], label: 'AWY @ HOM' };
    await X.readingSteps({ target: { id: 1, sport: sp }, kind: 'pre', game: g, data: d, predsThen: {}, opts: {}, signal: new AbortController().signal, onStep: () => {}, myKey: `${sp}:1`, readAt: Date.now(), atHalf: false, bg: true, label: 'AWY @ HOM' });
    return st[Object.keys(st).find(k => k.startsWith('pred:'))];
  };

  // ===== 14. a move of the moment where no share of it is measured: baseball
  const DOOR = (() => { const e = SRC.lastIndexOf('})();'); return `${SRC.slice(0, e)}\n  const __ev = q => eval(q);\n${SRC.slice(e)}`; })();
  T('14 bases loaded in the top of the 3rd (the chat\'s +1 run) moves the rest of the game, the first five innings and the inning being played with the game\'s total — it had stopped at the total', () => {
    const X = load(['__ev'], { settings: { minConf: 60 } }, { src: DOOR }), ev = X.__ev, c = ev('cur'), r = { ...rec('nba'), sport: 'mlb', pred: { ...rec('nba').pred, projected_points: { away: 4, home: 4.5 } } };
    const g = { id: 9001, sport: 'mlb', season: 2027, seasonType: 'Regular', status: 'inprogress', period: 3, periodName: 'Top 3rd', awayTeamScore: 1, homeTeamScore: 1, awayTeamId: 1, homeTeamId: 2, awayTeam: { key: 'AWY', name: 'Awayers' }, homeTeam: { key: 'HOM', name: 'Homers' }, dateTime: '2026-12-18T00:00:00Z', additionalInfo: { half: 'top', outs: 0 } };
    Object.assign(c, { game: g, sport: 'mlb', key: 'mlb:9001', gameId: 9001, watch: { sport: 'mlb', id: 9001 }, livePeriods: [[1, 0], [0, 1], [0, 0]].map((x, i) => ({ label: String(i + 1), sequence: i + 1, awayTeamScore: x[0], homeTeamScore: x[1] })), liveBox: [], liveTeamBox: [], liveInjuries: [], boxAt: Date.now(), boxMom: null, preds: { pre: r }, data: r }); ev('view').open = true;
    const L = [['Total Runs', 'Over 8.5'], ['Total Runs - Rest of Game', 'Over 5.5'], ['First 5 Innings Total', 'Over 4.5'], ['3rd Inning Total', 'Over 0.5']], pr = () => L.map(([m, p]) => { const x = ev('trackPick')(tp(m, p), false, r, g, []); return x ? +(100 * x.p).toFixed(1) : null; }), was = pr(), M = ev('csMemOf')('mlb', 9001, g), now = Date.now(); M.scAt = now - 6e5;
    M.open.push({ id: 'x', key: 'bl|a', team: true, k: 'bl', n: 3, q: 'x', last: now, on: now, until: now + 9e4, side: 'a', f: 'y', g: 'on', w: 'bases loaded', pe: 0.6, p0: 0.12, a0: 1, h0: 1, per: 3, half: ev('csHalf')(g), poss: '', x: 2 }); ev('csVer++'); const is = pr(); return [is.every((x, i) => x != null && x > was[i] + 2), L.map((l, i) => `${l[0]} ${was[i]} → ${is[i]}`)]; });

  // ===== 15. what a market asks, and the bet it is
  const R = load([...NAMES, 'flipCheck', 'tagBets', 'sgpLeg', 'ownHitRates'].filter((n, i, L) => has(n) && L.indexOf(n) === i), { settings: { minConf: 60, learn: true } }, { src: SRC });
  T('15a "First Points" · HOM and "First Goals" ask who scores first: no part, no bet of the 1st quarter\'s winner; "1st Points", "First Total" are the part\'s', () => { const r = [['nba', 'First Points'], ['nfl', 'First Points'], ['nhl', 'First Goals']].map(([sp, m]) => [S.partSay(m, sp), key(m, 'HOM', sp, { team: 'HOM' })]), g = ['1st Points', 'First Total'].map(m => S.partSay(m, 'nba')); return [r.every(([x, k], i) => x === ['First Points', 'First Points', 'First Goals'][i] && !k) && g.join() === '1st quarter Points,1st quarter Total', [r, g]]; });
  T('15b "2nd Half Winner (excl. OT)" level at regulation\'s end gives the stake back to both sides, as a level quarter\'s winner does; (guard) a 3-way\'s level half is lost, a "Moneyline (Regulation)" too', () => {
    const g = game('nba', 5, 2, 0, [[25, 25], [25, 25], [20, 25], [30, 25], [5, 4]]), d = ['HOM', 'AWY'].map(s => st(tp('2nd Half Winner (excl. OT)', s, { team: s }), 'nba', g)), q = st(tp('2nd Half 3-Way Winner (excl. OT)', 'HOM', { team: 'HOM' }), 'nba', g), g2 = game('nba', 5, 2, 0, [[25, 25], [25, 25], [25, 25], [25, 25], [5, 4]]), w = st(tp('4th Quarter Winner', 'HOM', { team: 'HOM' }), 'nba', g2), v = st(tp('Moneyline (Regulation)', 'HOM', { team: 'HOM' }), 'nba', g2); return [d.every(x => x && x.done === 'push') && w && w.done === 'push' && q && q.done === 'lost' && v && v.done === 'lost', [...d, q, w, v].map(say)]; });
  T('15c one bet, one key, however regulation is said: a total, a moneyline, a spread, a player\'s points, a 2nd half — each apart from the plain line; in soccer it changes nothing', () => {
    const o = { player: 'Sam Star', line: '5.5', pick: 'over', team: 'HOM' }, fam = [
      ['Total Points (Regulation)', 'Total Points Regulation Time', 'Total Points - Reg. Time', 'Total Points (excl. OT)', 'Regulation Total Points'].map(m => key(m, 'Over 220.5', 'nba')).concat([null, key('Total Points', 'Over 220.5', 'nba')]),
      ['Moneyline (Regulation)', 'Moneyline Regulation Time', 'Regulation Moneyline', 'Moneyline (excl. OT)'].map(m => key(m, 'HOM', 'nba', { team: 'HOM' })).concat([null, key('Moneyline', 'HOM', 'nba', { team: 'HOM' })]),
      ['Spread (Regulation)', 'Spread - no OT', 'Regulation Time Spread'].map(m => key(m, 'HOM -3.5', 'nfl', { team: 'HOM' })).concat([null, key('Spread', 'HOM -3.5', 'nfl', { team: 'HOM' })]),
      ['Points (Regulation)', 'Regulation Points', 'Points in Regulation', 'Points Regulation Time', 'Points - no OT'].map(m => key(m, '', 'nba', o)).concat([null, key('Points', '', 'nba', o)]),
      ['2nd Half Total (Regulation)', '2nd Half Total (excl. OT)', '2nd Half Total Regulation Time', '2nd Half Regulation Total'].map(m => key(m, 'Over 105.5', 'nba')).concat([null, key('2nd Half Total', 'Over 105.5', 'nba')])], soc = [['2nd Half Total (Regulation)', '2nd Half Total Regulation Time', '2nd Half Total'].map(m => key(m, 'Over 1.5', 'soccer')), ['Total Goals (Regulation)', 'Total Goals Regulation Time', 'Total Goals'].map(m => key(m, 'Over 2.5', 'soccer'))];
    return [fam.every(L => { const i = L.indexOf(null, 0), a = L.slice(0, i), b = L[i + 1]; return i > 0 && a.every(x => x && x === a[0]) && b && b !== a[0]; }) && soc.every(L => L.every(x => x && x === L[0])), [fam, soc]]; });

  // ===== 16. a combo's leg, the lines already won

  // ===== 17. the sport asked about, never the screen's

  // ===== 18. what each part of the one number does (the review's mutants that lived)
  T('18d (guard) a card with no row of its own takes the drive\'s points where they fall too: at the 4 with 5:00 of the 3rd left, nearly all of them in the 3rd quarter', () => { const r = rec('nfl'), mk = o => game('nfl', 3, 5, 0, [[3, 7], [7, 7], [0, 3]], { pre: r, ...o }), v = o => { const g = mk(o); return ['3rd Quarter Total', '4th Quarter Total', 'Total Points'].map(m => on(S.trackPick(tp(m, 'Over 299.5'), false, r, g, []))); }, a = v({}), b = v({ g: ball(1, 4, 1, 4) }), d = b.map((x, i) => x - a[i]); return [d[2] > 1 && d[0] / d[2] > 0.85 && d[1] / d[2] < 0.15, { without: a, with: b }]; });

  // ===== 19. the NFL's TEAM SPLITS, and the words over a net number
  // (made-up numbers in Real's shape: totals 600 + 1250 = 1850, Real's own 2000 before the sacks, over 7 games)
  const SP = (o = {}) => { const q = (type, label, value) => ({ type: String(type), label, size: 'lg', isPercentage: false, value }); return { totalStats: [q(1, 'yds', o.y ?? 2000), q(3, 'td', 15), ...(o.noR ? [] : [q(60, 'ruyds', 600)]), q(31, 'pyds', 1250), q(129, 'sack', 12)], averageStats: [q(1, 'yds', o.avg ?? '285.7'), q(3, 'td', '2.1'), q(5, 'top', '29.4'), q(129, 'sack', '1.7')], firstSectionTitle: o.title ?? 'Averages · 7 games (4-3)', secondSectionTitle: 'Totals', disclaimer: null, statEducationText: 'Press a stat to learn more' }; };
  const AV = (id, sp = 'nfl', w = 'away') => `/teamstretch/${id}/stats?sport=${sp}&numGames=1000&location=${w}&season=2026`, yv = b => [b.totalStats, b.averageStats].map(L => (L.find(q => q.label === 'yds') || {}).value);

  // ===== 20. regulation in every wording is one bet
  T('20a the NHL\'s total, moneyline, puck line and a side\'s total "(Regulation Time)", "(60 min)", "60 Minute …", "3-Way", "1X2": one key a bet, never the one that counts overtime', () => {
    const fam = [[['Total Goals (Regulation Time)', 'Total Goals (60 min)', 'Total Goals (60 minutes)', '60-Minute Total Goals', 'Total Goals - 60 Min', 'Total Goals in 60 Minutes', 'Total Goals 3-Way', 'Total Goals (3-Way)'], 'Over 5.5', 'Total Goals'], [['Regulation Line', 'Moneyline (Regulation)', '60 Minute Line', '60-Minute Line', 'Moneyline (60 min)', '3-Way', '3-Way Moneyline', 'Moneyline (3-way)', 'Money Line (3 way)', '3-Way Result', '1X2', 'Regulation 3-Way'], 'AWY', 'Moneyline'], [['Puck Line (Regulation)', 'Puck Line (60 min)', '3-Way Puck Line'], 'AWY -1.5', 'Puck Line'], [['AWY Total Goals (Regulation)', 'AWY Total Goals (60 min)'], 'Over 2.5', 'AWY Total Goals']].map(([L, p, w]) => [[...new Set(L.map(m => key(m, p, 'nhl')))], key(w, p, 'nhl')]);
    return [fam.every(([k, w]) => k.length === 1 && k[0] && w && k[0] !== w), fam]; });
  T('20b …football\'s and basketball\'s; a period\'s 3-way in the NHL is that period\'s winner (a level one loses either way)', () => { const a = ['nfl', 'ncaaf', 'nba', 'ncaaw'].map(sp => [[...new Set(['3-Way', '1X2', 'Moneyline (3-Way)', 'Regulation Winner'].map(m => key(m, 'AWY', sp)))], key('Moneyline', 'AWY', sp)]), n = [key('Total Points (60 min)', 'Over 45.5', 'nfl'), key('Total Points (Regulation)', 'Over 45.5', 'nfl'), key('1st Period 3-Way', 'AWY', 'nhl'), key('1st Period Moneyline', 'AWY', 'nhl')]; return [a.every(([k, w]) => k.length === 1 && k[0] && w && k[0] !== w) && n[0] && n[0] === n[1] && n[2] && n[2] === n[3], [a, n]]; });
  T('20c soccer\'s 90 minutes are its game: 1X2, 3-Way, the match result and "(Regulation)" are the plain key', () => { const a = [...new Set(['1X2', '3-Way', 'Match Result (3-way)', 'Match Result', 'Moneyline', 'Regulation Winner'].map(m => key(m, 'AWY', 'soccer')))], b = [...new Set(['Total Goals (Regulation Time)', 'Total Goals (90 min)', 'Total Goals'].map(m => key(m, 'Over 2.5', 'soccer')))], c = [key('1st Half 3-Way', 'AWY', 'soccer'), key('1st Half Result', 'AWY', 'soccer')]; return [a.length === 1 && a[0] === 'moneyline|game' && b.length === 1 && b[0] === 'total|score|game|game' && c[0] && c[0] === c[1], [a, b, c]]; });
  T('20d (guard) another question keeps its own: a 3-way handicap on a whole number, a quarter\'s 3-way in basketball (its winner gives the stake back on a level quarter), "(60 min incl. OT)", the draw', () => { const a = [key('3-Way Handicap', 'AWY -1', 'nhl'), key('Puck Line (Regulation)', 'AWY -1', 'nhl'), key('1st Quarter 3-Way', 'AWY', 'nba'), key('Total Goals (60 min incl. OT)', 'Over 5.5', 'nhl'), key('Total Goals', 'Over 5.5', 'nhl'), key('3-Way', 'Draw', 'nhl')]; return [a[0] !== a[1] && a[2] == null && a[3] === a[4] && a[5] == null, a]; });

  // ===== 21. the explorer's touchdowns
  // (24 points: a pass, a run, a kick run back — in nobody's line —, three extra points and a field goal; the runner's and the passer's lines have two touchdowns)
  const K24 = { td: 2, fg: '1/1', xp: '3/3' }, K7 = { td: 1, xp: '1/1' }, R24 = [[14, 7], [10, 0]];

  // ===== 22. a bare ordinal before any counted word
  const ORD22 = { nba: ['Threes', '3-Pointers', '3 Pointers Made', 'Three Pointers', '3PM', '3-Point Attempts', 'PRA', 'P+R+A', 'Reb+Ast', 'Field Goals Made', 'Free Throws Made', 'Fouls', 'Bench Points', 'Offensive Rebounds', 'Two-Pointers', 'Team Total'], nfl: ['Touchdowns', 'TDs', 'Passing Touchdowns', 'Rushing TDs', 'Rush + Rec Yards', 'Rushing & Receiving Yards', 'Pass + Rush Yards', 'Rush Yards', 'Sacks', 'Interceptions', 'Tackles', 'Carries', 'Targets', 'Field Goals', 'First Downs', 'Penalty Yards'], nhl: ['Faceoffs Won', 'Blocked Shots', 'Penalty Minutes', 'PIM', 'Power Play Points', 'G+A', 'SOG'] };
  T('22a "4th Threes", "4th PRA", "4th Touchdowns", "3rd Rush + Rec Yards", the NHL\'s "2nd Faceoffs Won"…: the part, whatever is counted — each word of the tables a book writes', () => { const miss = []; for (const sp in ORD22) for (const w of ORD22[sp]) { const o = sp === 'nhl' ? '2nd' : '4th', p = sp === 'nhl' ? 'period' : 'quarter'; if (S.partSay(`${o} ${w}`, sp) !== `${o} ${p} ${w}`) miss.push(`${sp} ${o} ${w}`); } return [!miss.length, miss]; });
  T('22b in the 3rd quarter "4th Threes" Over 1.5 has nothing yet, as "4th Quarter Threes" (it was "has 4", won); football\'s "4th Touchdowns" too', () => { const g = game('nba', 3, 6, 0, NB), r = ['4th Threes', '4th Quarter Threes'].map(m => st(pp(m, 1.5, 1.1), 'nba', g, bx({ '3fg': '4/9', fg: '6/12' }))), f = game('nfl', 3, 6, 0, [[7, 3], [7, 7], [0, 7]]), q = ['4th Rushing Touchdowns', '4th Quarter Rushing Touchdowns'].map(m => st(pp(m, 0.5, 0.4), 'nfl', f, star({ car: 12, ruyds: 60, rutd: 2, rec: 1, reyds: 4, retd: 0 }))); return [r.concat(q).every(x => !x || !x.done) && say(r[0]) === say(r[1]) && say(q[0]) === say(q[1]), r.concat(q).map(say)]; });
  T('22c (guard) an order or a down is no part: "1st Touchdown", "1st 3-Pointer", "First Threes", "First Field Goals", "1st Sack", "3rd Down Conversions", "1st Downs", "3rd Downs", "4th Down Stops", "Third Down Yards", "Second Chance Points"', () => { const L = [['nfl', ['1st Touchdown', 'First Touchdowns', '2nd TD Scorer', '1st Field Goal', 'First Field Goals', '1st Sack', '1st Interception', '3rd Down Conversions', '1st Downs', 'Total 1st Downs', '3rd Downs', '4th Down Stops', '4th Down Attempts', 'Third Down Yards', 'First Downs']], ['nba', ['1st 3-Pointer', 'First Three Pointer', 'First Threes', 'First 3 Pointers', '2nd Double-Double', 'Second Chance Points']], ['nhl', ['1st Goal', '2nd Penalty', '1st Power Play Goal']], ['soccer', ['2nd Corners', '1st Cards']]], bad = L.flatMap(([sp, x]) => x.filter(w => S.partSay(w, sp) !== w)); return [!bad.length, bad]; });

  // ===== 23. the touchdowns, box after box and at a final whose rows don't add up
  /** Box after box of one game: [a side's lines and kicks, the period rows, the score the panel has (the rows' without one)] → AWY's count at each. */
  const boxes = (sp, L, o = {}) => { N.cur.liveTeamBox = null; return L.map(([a, rows, sc]) => { const st = boxOf(a, { td: 0 }, rows), t = sc || [sum(rows, 0), sum(rows, 1)], g = LIVE(sp, t[0], t[1], o); Object.assign(N.cur, { game: g, sport: sp, key: `${sp}:${g.id}` }); N.fbTdSee(st, g, sp); if (!o.status) N.cur.liveTeamBox = st.gameBoxScore.teamBoxScores; return N.teamCount(st.gameBoxScore.teamBoxScores, st.playerBoxScores, A, N.TD_ALTS); }); };

  // ===== 24. a kick run back where it decides a pick: the final, by each of the ways it is read
  // (24 points, 2 touchdowns in the lines: "AWY Touchdowns" Over 2.5 is won — it was lost)
  const F24 = o => LIVE('nfl', 24, 7, { status: 'final', isClosed: true, isPostProcessed: true, period: 4, periodName: 'Final', timeRemainingMinutes: 0, gameEndDateTime: new Date(Date.now() - 36e5).toISOString(), ...o }), B24 = () => boxOf(K24, K7, [...R24, [0, 0], [0, 0]]), T25 = () => tp('AWY Touchdowns', 'Over 2.5', { team: 'AWY', counts: 'touchdowns', projection: 2.6, confidence: 75 });
  const kept24 = () => ({ ...mkRec({ team_picks: [T25(), { ...T25(), market: 'AWY Total Touchdowns', confidence: 74 }], team_stats: [{ team: 'AWY', stat: 'touchdowns', value: 2.6, low: 1, high: 4 }] }), bar: 60, start: new Date(Date.now() - 4 * 36e5).toISOString(), sections: ['GAME'] }), K0 = 'pred:nfl:9002', did = (X, r) => ((X.store$[K0].settled || {}).picks || []).filter(p => p.ref === 'T1').map(p => p.done).join(), paths = ANS => { ANS.set('/games/9002/sport/nfl/light', { game: F24() }); ANS.set('/games/9002/sport/nfl/stats', B24()); };

  // ===== 25. the second look at part 4
  const NR = [[1, 1], [1, 0], [0, 1], [0, 1]], tg = w => tp(`Total Goals ${w}`, 'Over 4.5', { counts: 'score' }), bk = t => (S.betOf(t, false, false, names, 'nhl') || {}).k;
  T('25a "(incl. OT, shootout excluded)" counts the overtime: 2-3 after one is Over 4.5 won, the game\'s own bet — in every wording of it; a player\'s too (it was read as regulation alone: 4, lost)', () => { const g = game('nhl', 4, 0, 0, NR, { final: 1, name: 'Final/OT' }), L = ['(incl. OT, shootout excluded)', '(OT included, shootout excluded)', '(incl. OT, SO not included)', '(including overtime, shootout does not count)', '(incl. OT, excl. SO)', '(Regulation or OT)', '(Regulation, OT or SO)'], r = L.map(w => { const x = st(tg(w), 'nhl', g); return x && x.done === 'won' && bk(tg(w)) === bk(tp('Total Goals', 'Over 4.5', { counts: 'score' })) ? '' : `${w}: ${say(x)} · ${bk(tg(w))}`; }).filter(Boolean); return [!r.length && !S.propWin('Points (incl. OT, shootout excluded)', 'nhl', rec('nhl'), 1), r]; });
  T('25b "(doesn\'t include OT)", "(don\'t include OT)", "(does not count overtime)" leave it out, as "(does not include overtime)": 4 goals in regulation, lost, regulation\'s own bet', () => { const g = game('nhl', 4, 0, 0, NR, { final: 1, name: 'Final/OT' }), L = ["(doesn't include OT)", '(doesn’t include OT)', "(don't include OT)", '(does not count overtime)', '(does not include overtime)'], r = L.map(w => { const x = st(tg(w), 'nhl', g); return x && x.done === 'lost' && / \(regulation\)$/.test(bk(tg(w))) ? '' : `${w}: ${say(x)} · ${bk(tg(w))}`; }).filter(Boolean); return [!r.length, r]; });
  T('25c "Moneyline (Regulation or OT)" is priced as the moneyline', () => { const g = game('nhl', 3, 8, 0, [[1, 1], [1, 0], [0, 1]]), r = ['Moneyline', 'Moneyline (Regulation or OT)', 'Moneyline (Regulation, OT or SO)'].map(m => say(st(tp(m, 'HOM'), 'nhl', g))); return [new Set(r).size === 1 && /%/.test(r[0]), r]; });
  T('25f (guard) a pick\'s own words name no part by a bare ordinal: "Under 220.5 (4th under in a row)" is the game\'s total', () => { const g = game('nba', 3, 6, 0, NB), a = ['Under 220.5', 'Under 220.5 (4th under in a row)'].map(q => say(st(tp('Total Points', q, { counts: 'score' }), 'nba', g))), k = ['Under 220.5', 'Under 220.5 (4th under in a row)'].map(q => (S.betOf(tp('Total Points', q, { counts: 'score' }), false, false, names, 'nba') || {}).k); return [a[0] === a[1] && k[0] === k[1], [a, k]]; });
  done();
})();
