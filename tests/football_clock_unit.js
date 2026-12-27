// Football's own clock: when a game's points come (the last two minutes of each half hold far more than the minutes alone), what the lead
// does to each side late, what having the ball is worth in the 4th quarter, and how far apart the finals lie (scoring plays by the drives,
// at the values they really have). The older numbers spread a game's points evenly: with a quarter left 11.7 were said and 13.5 came.
//   node tests/football_clock_unit.js      RP_FILE=<an older copy>: the checks that show what changed fail there.
require('./_script').always.noLead = 1; // (1.84.59: an NBA lead's own give-back and the 4th quarter's share taken out — they are tests/v234_lead_back_unit.js's; what this file checks is something else)
const { load, check, done } = require('./_script'), { noFb } = require('./_fbc'), { gitShow, noHistory } = require('./_git'), fs = require('fs'), path = require('path');
const FILE = process.env.RP_FILE || path.join(__dirname, '..', 'real-predictor.user.js'), SRC = fs.readFileSync(FILE, 'utf8'), has = (s, n) => new RegExp(`(?:const|function) ${n}\\b|, ${n} = `).test(s);
const NAMES = ['cur', 'liveBase', 'trackPick', 'fracLeftRaw', 'nvOf', 'hoopsWin', 'sideDist', 'gridModel', 'gridLive', 'EVENT_PTS', 'GRID_Q', 'gridG', 'gridSt', 'projLive', 'winPart', 'gridNext', 'gridNeed', 'GRID_NEED', 'bandOf', 'convDist', 'sgpPrep', 'sgpScoreLayer', 'probOf'], mk = (src, more = []) => load(NAMES.filter(n => has(src, n)), { settings: { minConf: 60, totalsHigh: false } }, { src });
const S = mk(SRC), NM = { a: ['AWY', 'Aways'], h: ['HOM', 'Homes'] }, near = (x, y, e) => Number.isFinite(x) && Math.abs(x - y) <= e, f1 = v => (Number.isFinite(v) ? v.toFixed(1) : String(v));
let gid = 100; // (sec: seconds of regulation left; ball: who has it, first down on its own 35)
const G = (sp, sec, a, h, more = {}) => { const p = sec > 0 ? Math.min(4, 4 - Math.floor((sec - 1e-9) / 900)) : 4, l = sec - (4 - p) * 900; return { id: ++gid, sport: sp, season: 2027, seasonType: 'regularseason', status: 'inprogress', isClosed: false, homeTeamId: 2, awayTeamId: 1, awayTeam: { id: 1, sport: sp, key: 'AWY', name: 'Aways' }, homeTeam: { id: 2, sport: sp, key: 'HOM', name: 'Homes' },
  period: p, periodName: ['1st', '2nd', '3rd', '4th'][p - 1], timeRemainingMinutes: Math.floor(l / 60), timeRemainingSeconds: l % 60, awayTeamScore: a, homeTeamScore: h, ...more }; };
const ball = (s, yte = 65, down = 1) => ({ possessionTeamId: s === 'a' ? 1 : 2, additionalInfo: { down, distanceToGo: 10, yardsToEndzone: yte } });
const R = (sp, pa, ph, more = {}) => ({ at: Date.now() - 3 * 3600e3, ver: 't', kind: 'pre', sport: sp, label: 'AWY @ HOM', names: NM, frac: 1, fracRaw: 1, bar: 60, live: null, pred: { winner: { team: 'HOM', win_probability: 55 }, projected_points: { away: pa, home: ph }, team_picks: [], player_props: [], player_projections: [], period_points: [], team_stats: [], market_reads: [] }, ...more });
const on = (X, g, r) => Object.assign(X.cur, { sport: g.sport, key: `${g.sport}:${g.id}`, gameId: g.id, watch: { sport: g.sport, id: g.id }, game: g, gameAt: Date.now(), data: r, preds: { pre: r }, liveBox: [], livePeriods: [], liveTeamBox: [], liveInjuries: [], boxAt: Date.now(), phase: 'done' });
const base = (g, r, X = S) => { on(X, g, r); return X.liveBase(r, g, {}); }, rest = (g, r, X = S) => { const B = base(g, r, X); return B ? B.ra + B.rh : NaN; };
const P = (g, r, market, pick, team = 'game', X = S) => { on(X, g, r); const st = X.trackPick({ market, pick, team, counts: 'score', confidence: 50, reason: 'r', against: 'a' }, false, r, g, []); return st && Number.isFinite(st.p) ? 100 * st.p : NaN; };

// ── 1. when the points come, against ESPN's games (816 NFL games of 2023–25, 739 college games of 2025; written out here on their own)
const SHARE = { nfl: [[2700, 0.80], [1800, 0.493], [900, 0.287], [600, 0.20], [360, 0.134], [180, 0.079], [120, 0.055]], ncaaf: [[2700, 0.78], [1800, 0.471], [900, 0.255], [600, 0.17], [360, 0.107], [180, 0.059], [120, 0.042]] };
const ST0 = (sp, sec) => (S.gridSt ? S.gridSt(sp, 0, sec / 3600) : 1);
for (const sp of ['nfl', 'ncaaf']) { const got = SHARE[sp].map(([s, w]) => [s, w, rest(G(sp, s, 10, 10), R(sp, 23, 23, {})) / 46 / ST0(sp, s)]);
  check(`${sp}: the share of a game's points still to come with 45, 30, 15, 10, 6, 3 and 2 minutes left is the measured one, within a point in a hundred (level game, the lead's part taken out)`, got.every(([, w, v]) => near(v, w, 0.011)), got.map(([s, w, v]) => `${s / 60}m ${v.toFixed(3)} (${w})`).join(' · ')); }
{ const r = R('nfl', 23, 23), a = rest(G('nfl', 885, 10, 10), r), b = rest(G('nfl', 360, 10, 10), r);
  check('so a level NFL game of 46 has 13 to 14.5 points to come with a quarter left and 7 to 8.2 at 6:00 (11.3 and 4.6 by the minutes alone)', a > 13 && a < 14.5 && b > 7 && b < 8.2, [f1(a), f1(b)]); }

// ── 2. the lead
{ const r = R('nfl', 23, 23), q = (s, d) => { const B = base(G('nfl', s, 14, 14 + d), r); return [B.ra, B.rh]; }, [a6, h6] = q(180, 6), [a12, h12] = q(180, 12), [a20, h20] = q(180, 20), [e, l] = q(3000, 6);
  check('3:00 left: a side 6 behind is given about twice what the side ahead is, 12 behind too, and a side 20 ahead under half of what one 6 ahead is', a6 / h6 > 1.8 && a6 / h6 < 2.2 && a12 / h12 > 1.8 && h20 < 0.5 * h6, [a6 / h6, a12 / h12, h20 / h6].map(v => v.toFixed(2)));
  check('…and early (50 minutes left) next to nothing: within 3 in 100 of each other', near(e / l, 1, 0.03), (e / l).toFixed(3)); }

// ── 3. it only runs down
{ const bad = []; let n = 0; for (const sp of ['nfl', 'ncaaf']) for (const d of [0, 1, 3, 4, 7, 10, 14, 17, 24]) { const r = R(sp, 24, 21); let was = null, ml = null; for (let s = 3585; s >= 30; s -= 45) { if (s % 900 === 0) continue; const g = G(sp, s, 14, 14 + d), t = rest(g, r), p = d ? P(g, r, 'Moneyline', 'AWY', 'AWY') : null; n++; if (was != null && t > was + 1e-9) bad.push([sp, d, s, 'the rest', was, t]); if (ml != null && p > ml + 0.35 && !(d === 1 && s < 330 && s > 80 && p < 49 && p < ml + 2.6)) bad.push([sp, d, s, 'the side behind', ml, p]); was = t; ml = p; } }
  check(`the score unmoved, nothing climbs as the clock runs: the points to come never, the chance of the side behind never by more than a third of a point — but for a side one behind from 5:00 on, who needs a field goal and wins 45 to 51 times in 100 all the way down to 1:00 (${n} moments, two leagues, nine leads)`, n > 1200 && !bad.length, bad.slice(0, 6)); }
{ const r = R('nfl', 23, 23), steps = []; for (const s of [900, 1800, 2700, 600]) { const a = rest(G('nfl', s + 5, 10, 13), r), b = rest(G('nfl', s - 5, 10, 13), r); steps.push([s, a - b]); }
  check('no step at a quarter\'s turn, nor where the ball\'s late rules begin (10:00 left)', steps.every(([, d]) => d >= 0 && d < 0.35), steps); }

// ── 4. a reading's own moment
{ const g = G('nfl', 1500, 10, 17), fr = +S.fracLeftRaw(g, 'nfl').toFixed(4), r = R('nfl', 20, 27, { kind: 'live', live: { away: 10, home: 17, pnum: 3, period: '3rd' }, frac: fr, fracRaw: fr }), B = base(g, r);
  check('an in-game reading at its own moment keeps its own numbers: 20–27 at 10–17, ten and ten still to come', B && near(B.ra, 10, 0.02) && near(B.rh, 10, 0.02), B && [B.ra, B.rh]); }

// ── 5. how far apart the finals lie (before the game: the spread of a side's points and of the total)
{ const sd = (sp, m) => { let e = 0, v = 0; const D = [...S.sideDist(sp, m)]; for (const [x, p] of D) e += x * p; for (const [x, p] of D) v += p * (x - e) ** 2; return [e, Math.sqrt(v)]; };
  const [e, s] = sd('nfl', 23), [ec, sc] = sd('ncaaf', 27);
  check('NFL: a side expected at 23 finishes 9 to 10.5 points around it (11.7 before: every price too near an even one); college at 27 10 to 11.8; the mean untouched', near(e, 23, 0.05) && s > 9 && s < 10.5 && near(ec, 27, 0.05) && sc > 10 && sc < 11.8, [e, s, ec, sc].map(f1)); }
{ const w = o => o.reduce((a, [, p]) => a + p, 0), m = o => o.reduce((a, [v, p]) => a + v * p, 0); check('the scoring plays\' mix adds up to one, a play worth 5.2 to 5.4 points in the NFL, 5.8 to 6 in college', S.EVENT_PTS && near(w(S.EVENT_PTS.nfl), 1, 1e-9) && near(w(S.EVENT_PTS.ncaaf), 1, 1e-9) && m(S.EVENT_PTS.nfl) > 5.2 && m(S.EVENT_PTS.nfl) < 5.45 && m(S.EVENT_PTS.ncaaf) > 5.75 && m(S.EVENT_PTS.ncaaf) < 6, S.EVENT_PTS && [m(S.EVENT_PTS.nfl), m(S.EVENT_PTS.ncaaf)]); }

// ── 6. the ball, late
{ const r = R('nfl', 23, 23), q = s => [ball('a'), {}, ball('h')].map(b => P(G('nfl', s, 20, 23, b), r, 'Moneyline', 'AWY', 'AWY')), x = q(180), y = q(110);
  check('3 down with 3:00 and 1:50 left: with the ball clearly likelier than without it, and never nothing', x[0] > x[2] + 8 && y[0] > y[2] + 8 && x[2] > 4 && y[2] > 1.5 && x[0] < 60, [x.map(f1), y.map(f1)]);
  const a = P(G('nfl', 905, 20, 23, ball('a')), r, 'Moneyline', 'AWY', 'AWY'), b = P(G('nfl', 895, 20, 23, ball('a')), r, 'Moneyline', 'AWY', 'AWY'); check('…and no step as the 4th quarter begins', near(a, b, 1.2), [a, b]); }

// ── 7. the parts, the time windows and the readout go by it too
{ const r = R('nfl', 23, 23, {}); r.pred.period_points = [{ period: 'H1', away: 11.5, home: 11.5 }, { period: 'H2', away: 11.5, home: 11.5 }];
  const B = base(G('nfl', 1500, 14, 14), r), g = G('nfl', 420, 20, 20), W = S.hoopsWin ? [S.hoopsWin('nfl', true, 9, 0, 420, 120), S.hoopsWin('nfl', false, 9, 0, 420, 120)] : [];
  check('a stretch of the 4th gets its share of the points, not of the minutes: from 7:00 to 2:00 left 64 in 100 of the rest (71 by the minutes)', B && near(W[0] / 9, 0.637, 0.02) && near(W[1] / 9, 300 / 420, 1e-6), W);
  on(S, g, r); const t = { market: 'Total Points', pick: 'Over 45.5', team: 'game', counts: 'score', confidence: 60, reason: 'r', against: 'a' }, st = S.trackPick(t, false, r, g, []), v = st && S.nvOf(st.nums, t, false, r), usual = v && v.need / v.x;
  check('"Needs vs. Normal": 6 points in the last 7:00 stand against what the last 7:00 usually hold (6.9 of a game of 46), not a ninth of the game (5.4)', v && v.need === 6 && near(usual, 0.15 * 46, 0.15) && near(v.need / v.left / v.rate, v.x, 1e-6), v && [v.need, v.x, usual]); }

// (a reading whose quarters are a fourth of the game each: the 4th quarter's line, the Projections tab's row and the game's total are one number of points to come)
{ const row = (p, a, h) => ({ period: p, away: a, home: h }), r = R('nfl', 24, 21); r.pred.period_points = ['Q1', 'Q2', 'Q3', 'Q4'].map(p => row(p, 6, 5.25)); const bad = [], seen = [];
  for (const [sec, a, h, per] of [[300, 20, 17, [[7, 3], [3, 7], [7, 0], [3, 7]]], [840, 17, 17, [[7, 3], [3, 7], [7, 0], [0, 7]]], [1300, 14, 10, [[7, 3], [3, 7], [4, 0]]]]) { const g = G('nfl', sec, a, h); on(S, g, r); S.cur.livePeriods = per.map(([x, y], i) => ({ label: ['1st', '2nd', '3rd', '4th'][i], awayTeamScore: x, homeTeamScore: y }));
    const B = S.liveBase(r, g, {}), PL = S.projLive ? S.projLive(r) : null, parts = PL ? r.pred.period_points.map(x => PL.part(x)) : [], left = parts.reduce((t, x) => t + (x && x.more ? x.more[0] + x.more[1] : x && x.proj ? x.proj[0] + x.proj[1] : 0), 0); seen.push([sec, B && B.ra + B.rh, left]); if (!B || !near(left, B.ra + B.rh, 0.03)) bad.push([sec, left, B && B.ra + B.rh]); }
  check('the parts still to come add up to the points the game still has: 5:00 and 14:00 left in the 4th, 6:40 left in the 3rd (the 4th quarter alone said 4.6 where the total said 5.9)', !bad.length, bad.length ? bad : seen); }

// ── 8. the model's own step in play
{ const g = G('nfl', 180, 17, 23), L = S.gridLive ? S.gridLive({ a: 23, h: 23 }, g, 'nfl') : null, u = L && L.a - 17, l = L && L.h - 23;
  check('the panel\'s own football model counts what is left the same way: 3:00 left at 17–23, 2.6 to 3.3 points for the side behind and 1.2 to 1.7 for the one ahead (1.2 each by the minutes)', L && u > 2.6 && u < 3.3 && l > 1.2 && l < 1.7, [u, l]); }

// ── 8b. late, the kind of the next score goes by the lead (ESPN's plays again: 1,555 games; written out here on their own)
if (S.gridNext || !process.env.RP_FILE) {
  const fg = (sp, d, s) => { const K = S.gridNext(sp, d, s), w = K.reduce((a, [, p]) => a + p, 0); return [100 * K.filter(e => e[0] === 3).reduce((a, e) => a + e[1], 0), 100 * K.filter(e => e[0] === 6 || e[0] === 8).reduce((a, e) => a + e[1], 0), w]; };
  const bad = []; for (const [sp, d, s, lo, hi] of [['nfl', -1, 120, 80, 92], ['nfl', -3, 60, 60, 72], ['nfl', -5, 120, 3, 12], ['nfl', -8, 60, 2, 10], ['nfl', -14, 300, 0, 8], ['nfl', -10, 60, 65, 80], ['nfl', 0, 120, 65, 78], ['nfl', 2, 300, 50, 60], ['ncaaf', -1, 60, 80, 95], ['ncaaf', -7, 120, 5, 12], ['ncaaf', 0, 300, 36, 48], ['ncaaf', 10, 300, 18, 28]]) { const v = fg(sp, d, s); if (!(v[0] >= lo && v[0] <= hi && near(v[2], 1, 1e-9))) bad.push([sp, d, s, v]); }
  check('a side one behind with 2:00 left scores a field goal 80 to 92 times in 100, one 5 to 8 behind 3 to 12, a level one 65 to 78 (40 for all of them by the season\'s mix)', !bad.length, bad);
  const go = [-8, -1, -5, -7, 0, -2].map(d => { const v = fg('nfl', d, 240); return v[1] / (100 - v[0]); });
  check('two points are tried after a touchdown 8, 5 and 1 behind (all of them), about half the time 2 behind, next to never 7 behind or level', go.slice(0, 3).every(v => v > 0.99) && go[3] < 0.15 && go[4] < 0.06 && go[5] > 0.4 && go[5] < 0.62, go.map(v => v.toFixed(2)));
  const off = []; for (const sp of ['nfl', 'ncaaf']) for (const d of [-24, -16, -10, -8, -3, -1, 0, 3, 7, 14]) for (const s of [1199, 900, 420, 200, 90, 30, 5]) for (const e of [0.05, 0.6, 2.4, 5, 11]) { let m = 0, w = 0; for (const [v, q] of S.sideDist(sp, e, null, false, [d, s])) { m += v * q; w += q; } if (!near(m, e, e * 0.004 + 1e-6) || !near(w, 1, 1e-6)) off.push([sp, d, s, e, m, w]); }
  check('only what the points are made of moves: 700 lots of points still to come keep their mean to 4 in 1,000 and add up to one', !off.length, off.slice(0, 4));
  const r = R('nfl', 24, 21), ml = (s, d, y) => P(G('nfl', s, 14, 14 + d, ball('a', y)), r, 'Moneyline', 'AWY', 'AWY'), v = [ml(60, 1, 35), ml(120, 2, 45), ml(60, 5, 45), ml(300, 8, 65)];
  check('so one behind at the other side\'s 35 with 1:00 left wins 62 to 74 times in 100 (53 before), two behind at its 45 with 2:00 left 50 to 62 (44), and 5 behind stays under 45', v[0] > 62 && v[0] < 74 && v[1] > 50 && v[1] < 62 && v[2] < 45, v.map(f1));
  const lv = (s, d) => { const g = G('nfl', s, 14, 14 + d, ball('a', 60)), B = base(g, r), A = S.sideDist('nfl', B.ra, null, false, [-d, s]), H = S.sideDist('nfl', B.rh, null, false, [d, s]); let p = 0; for (const [x, q] of A) p += q * (H.get(x - d) || 0); return 100 * p; }, w = [lv(300, 8), lv(120, 8), lv(120, 3), lv(120, 7)];
  check('and ends level: 8 behind 3 to 14 times in 100 (1 before; 11 and 6 came), 3 behind 13 to 28 (10; 29 came), 7 behind 10 to 27 (21 came)', w[0] > 3 && w[0] < 14 && w[1] > 3 && w[1] < 14 && w[2] > 13 && w[2] < 28 && w[3] > 10 && w[3] < 27, w.map(f1));
  const st = []; for (const d of [1, 4, 8, 14]) for (const [m, p, t] of [['Moneyline', 'AWY', 'AWY'], ['Total Points', 'Over 44.5', 'game'], ['Spread', 'AWY +6.5', 'AWY']]) { const q = s => P(G('nfl', s, 14, 14 + d), r, m, p, t); for (const s of [1200, 600, 300, 120]) if (!(Math.abs(q(s + 1) - q(s - 1)) < 0.7)) st.push([d, m, s, q(s + 1), q(s - 1)]); }
  check('it comes in without a step: 48 prices a second either side of 20:00, 10:00, 5:00 and 2:00 left', !st.length, st.slice(0, 4));
  // the range drawn and the combos stand on the same scores as the price
  const g = G('nfl', 150, 20, 23, ball('a', 55)); on(S, g, r); const mk1 = (m, p, t) => S.trackPick({ market: m, pick: p, team: t, counts: 'score', confidence: 50, reason: 'r', against: 'a' }, false, r, g, []), B = base(g, r), A = S.sideDist('nfl', B.ra, null, false, [-3, 150]), H = S.sideDist('nfl', B.rh, null, false, [3, 150]), T = S.convDist(A, H, 1), n = mk1('Total Points', 'Over 45.5', 'game').nums, b = S.bandOf(n);
  let c = 0, lo = null, hi = null; for (const k of [...T.keys()].sort((x, y) => x - y)) { c += T.get(k); if (lo == null && c >= 0.1 - 1e-9) lo = 43 + k; if (hi == null && c >= 0.9 - 1e-9) hi = 43 + k; }
  check('the likely range of the total is the price\'s own 1 in 10 past each end', b && b[0] === lo && b[1] === hi, [b, lo, hi]);
  const prep = S.sgpPrep(r, { recNow: r, gameNow: g, data: {}, liveG: true }), L = prep && S.sgpScoreLayer({ prep, sport: 'nfl', seed: 4321, nrm: new Map() }); let nA = 0, nL = 0, N = 0; if (L) { N = L.reg[0].length; for (let i = 0; i < N; i++) { const d = L.reg[0][i] - L.reg[1][i]; if (d > 0) nA++; else if (!d) nL++; } }
  let pA = 0, pL = 0; for (const [x, q] of A) for (const [y, z] of H) { const d = x - 3 - y; if (d > 0) pA += q * z; else if (!d) pL += q * z; }
  check('the combos draw the same ends: 3 behind with 2:30 left, ahead and level at the end of regulation as the cards have it, within 2 in 100', N > 1000 && near(nA / N, pA, 0.02) && near(nL / N, pL, 0.02) && pL > 0.1, [N, (100 * nA) / N, 100 * pA, (100 * nL) / N, 100 * pL].map(f1));
}

// ── 9. nothing else moved: with the clock taken out the prices are the script's before it, to the last digit
{ const BASE = 'e82bf18', old = process.env.RP_FILE ? null : gitShow(BASE); if (!process.env.RP_FILE) { if (old == null) noHistory(check, BASE, 'football with its clock taken out against the script before it'); else {
  const X = mk(noFb(SRC)), Y = mk(old), diff = []; let n = 0;
  for (const sp of ['nfl', 'ncaaf']) for (const s of [3300, 2000, 1700, 890, 500, 170, 40]) for (const [a, h] of [[7, 7], [10, 17], [28, 7]]) for (const b of [{}, ball('a', 40, 3)]) for (const [m, p, t] of [['Total Points', 'Over 44.5', 'game'], ['Spread', 'AWY +6.5', 'AWY'], ['Moneyline', 'HOM', 'HOM'], ['2nd Half Total', 'Under 23.5', 'game'], ['AWY Team Total', 'Over 20.5', 'AWY']]) { const g = G(sp, s, a, h, b), r = R(sp, 24, 21), x = P(g, r, m, p, t, X), y = P(g, r, m, p, t, Y); n++; if (!Object.is(x, y)) diff.push([sp, s, a, h, m, x, y]); }
  check(`(guard) ${n} football prices with the clock taken out: the script's before it, to the last digit`, n > 400 && !diff.length, diff.slice(0, 5));
  const { noMarK } = require('./_xs'), S0 = mk(noMarK(SRC)), Y0 = mk(noMarK(old)); // (basketball's and hockey's own widths aside: their tests hold them)
  const other = []; let k = 0; for (const [sp, pa, ph, g] of [['nba', 112, 115, G('nba', 1200, 60, 66)], ['nhl', 3, 3.2, G('nhl', 1500, 1, 2, { period: 2, periodName: '2nd' })], ['soccer', 1.4, 1.2, G('soccer', 1200, 1, 0, { period: 2, periodName: 'H2', timeRemainingMinutes: 70 })], ['mlb', 4.2, 4.4, G('mlb', 0, 2, 3, { period: 6, periodName: 'Top 6th' })]]) for (const [m, p, t] of [['Total', `Over ${Math.round(pa + ph) + 0.5}`, 'game'], ['Moneyline', 'AWY', 'AWY']]) { const r = R(sp, pa, ph), x = P(g, r, m, p, t, S0), y = P(g, r, m, p, t, Y0); k++; if (!Object.is(x, y)) other.push([sp, m, x, y]); }
  check('(guard) the other sports with the clock in: as before to the last digit', k === 8 && !other.length, other); } } }
done();
