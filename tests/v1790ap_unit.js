// 1.79.0 (AP) — the four wording items the owner approved, and 4th-quarter lines without overtime. The owner (Dec 21 2026): "Four wording
// items: Approved—use your proposed replacements"; "4th-quarter OT rule: Exclude OT for 4Q lines (keep OT included for 2H) to match standard
// sportsbook grading, and update the label accordingly"; "Yes, apply the no-overtime 4th-quarter rule to football as well as basketball (and
// keep 2H / rest-of-game including OT for both)". Checks (each fails on 1.70.12 — RP_FILE=<that copy> — but those marked (guard)):
//   1. a final after overtime: a 4th-quarter total, spread, winner and team total settled on regulation's 4th quarter (NBA 118–112 with a
//      28–28 4th; NFL 30–24 with a 7–7 4th; the WNBA, women's college, college football), as the player's 4th-quarter prop beside it is;
//   2. in overtime and at a level "End 4th" a 4th-quarter line is settled — never "with 2:00 of the 4th quarter left" —, with Real's rows
//      still short of the 4th too;
//   3. in play, late and level: priced to regulation's end, no "overtime if it ends level"; every 4th-quarter price is 1.70.12's own for a
//      regulation-only 4th quarter;
//   4. (guard) a 2nd half, the rest of the game, the whole game, the other quarters, and every other sport's lines: 1.70.12's word for word;
//   5. settled, graded and reviewed: settleOf, gradeGen and the review (a review on regulation is right, not one that "left out the overtime");
//   6. dropSettled and markClosing: a 4th quarter as any other quarter; the 2nd half as 1.70.12;
//   7. the combos: a 4th-quarter leg stops at regulation, a half carries the overtime;
//   8. prdSplit (the mean overtime points on the 2nd half only) and the Periods box's labels;
//   9. the wording items, through the real briefing path, by league, with and without a model; the review's rules.
//   node tests/v1790ap_unit.js   (RP_FILE=<another copy> runs it against that copy)
'use strict';
const fs = require('fs'), path = require('path');
require('./_script').always.noLead = 1; // (1.84.59: an NBA lead's own give-back and the 4th quarter's share taken out — they are tests/v234_lead_back_unit.js's; what this file checks is something else)
const { load, check, done } = require('./_script');
const { gitShow, noHistory } = require('./_git');
const SRC = require('./_v1790').noTier(fs.readFileSync(process.env.RP_FILE || path.join(__dirname, '..', 'real-predictor.user.js'), 'utf8')); // (1.84.55: college's margin by who each side played left out here — with a conference named, as in these games, women's points hold the home edge too and say so; the wording by league below is the one where nothing names a conference. tests/v231_tier_unit.js holds the other)
const BASE_REF = '83a2b52', BASE_SRC = gitShow(BASE_REF); // (1.70.12 on main)
const T = (what, f) => { let r; try { r = f(); } catch (e) { return check(what, false, `threw: ${e && e.stack ? e.stack.split('\n').slice(0, 3).join(' | ') : e}`); } check(what, !!r[0], r[1]); };
const has = (src, n) => new RegExp(`(?:function\\*?|const|let|var)\\s+${n}\\b`).test(src);
const NAMES = ['cur', 'trackPick', 'supportOf', 'genLines', 'prdSplit', 'prdBoxHtml', 'PRD', 'pboxSave', 'pboxKey', 'settleOf', 'regOnlyOf', 'gradeGen', 'gradeParts', 'playedParts', 'dropSettled', 'markClosing', 'fracLeft', 'sgpScoreVar', 'brief', 'hoopsModel', 'HOOPS_PRE', 'HOOPS_MODEL', 'GRADE_SYSTEM', 'partOtCounts', 'q4Reg', 'liveOf', 'trackHtml', 'spWhole'];
const L1 = s => load(NAMES.filter(n => has(s, n)), { settings: { minConf: 75, totalsHigh: true, learn: true } }, { src: s });
const S = L1(SRC), B = BASE_SRC ? L1(BASE_SRC) : null;
for (const n of NAMES) if (!(n in S)) S[n] = () => null; // (a copy without a piece: its checks wrong, never the file stopped)
/* The rule itself changes no maths, so every price it leaves alone is held to 1.70.12's last digit (sections 3 and 4). Three other parts of
 * 1.79.0 do move prices, so for that comparison alone each is taken out where it is (the merge): basketball's margin spread in play — S0, the
 * script with that one factor off (tests/_xs.js; its checks are tests/v1790xs_unit.js) —, college's learning step between readings — noLearn in
 * both builds (tests/v1790m2_unit.js) —, and a level 4th's measured level end in its last 2:00 — those spreads left out here, tests/v1790mg_unit.js. */
const { noMarK, noOtRamp } = require('./_xs'); // (noOtRamp: the review's fix round, B-3 and B-7, off — tests/v1790m2_unit.js 7d, 7h)
const S0 = L1(require('./_fbc').noFb(require('./_soc').noSoc(noOtRamp(noMarK(SRC))))) /* (soccer's and football's own clocks too) */, NL = sp => (/^ncaa[mw]$/.test(sp) ? { noLearn: true } : undefined);
for (const n of NAMES) if (!(n in S0)) S0[n] = () => null;

// ---------- fixtures
const names = { a: ['BOS', 'Celtics'], h: ['DET', 'Pistons'] };
const row = (seq, label, a, h) => ({ sequence: seq, label, awayTeamScore: a, homeTeamScore: h });
const LAB = ['1st', '2nd', '3rd', '4th', 'OT', '2OT'];
const rowsOf = xs => xs.map(([a, h], i) => row(i + 1, LAB[i], a, h));
const sumTo = (xs, n) => xs.slice(0, n).reduce((t, [a, h]) => [t[0] + a, t[1] + h], [0, 0]);
const PTS = { nba: [112, 114], wnba: [82, 84], ncaaw: [64, 66], ncaam: [72, 74], nfl: [23, 24], ncaaf: [27, 28], nhl: [2.9, 3.1], soccer: [1.3, 1.5], mlb: [4.2, 4.5] };
const recOf = (sport, o = {}) => ({ sport, label: 'BOS @ DET', names, kind: 'pre', frac: 1, fracRaw: 1, pred: { projected_points: { away: PTS[sport][0], home: PTS[sport][1] } }, ...o });
const gameOf = (sport, o) => ({ id: 1, sport, status: 'inprogress', isClosed: false, timeRemainingMinutes: 0, timeRemainingSeconds: 0, awayTeamId: 1, homeTeamId: 2, ...o });
const put = (X, sport, g, rows, box = []) => Object.assign(X.cur, { sport, game: g, key: `${sport}:1`, watch: { sport, id: 1 }, livePeriods: rows, liveBox: box, liveTeamBox: [], liveInjuries: null, preds: {}, boxMom: null });
const track = (X, sport, g, rows, t, isProp = false, box = [], rec = null, o = undefined) => { put(X, sport, g, rows, box); return X.trackPick({ team: 'game', counts: 'score', confidence: 50, reason: '', ...t }, isProp, rec || recOf(sport), g, box, o); };
const say = r => (r ? `${r.done || (Number.isFinite(r.p) ? `${Math.round(r.p * 1000) / 10}%` : '-')} — ${r.txt}` : 'null');
const Q4 = (mk, pick, team) => ({ market: `4th Quarter ${mk}`, pick, ...(team ? { team } : {}) }), H2 = (mk, pick, team) => ({ market: `2nd Half ${mk}`, pick, ...(team ? { team } : {}) });

// NBA: Q1 26-27, Q2 27-26, Q3 25-25, Q4 28-28 (106-106), OT 12-6 → 118-112
const NBA = [[26, 27], [27, 26], [25, 25], [28, 28], [12, 6]], NFL = [[7, 3], [7, 7], [3, 7], [7, 7], [6, 0]];
const finOf = (sport, xs) => { const [a, h] = sumTo(xs, xs.length); return gameOf(sport, { status: 'final', isClosed: true, period: xs.length, periodName: xs.length > 4 ? 'Final/OT' : 'Final', awayTeamScore: a, homeTeamScore: h }); };
const box = pts => [{ playerId: 7, teamId: 1, player: { firstName: 'Jayson', lastName: 'Tatum' }, statValues: [{ label: 'pts', value: String(pts) }, { label: 'min', value: '40' }] }, ...[2, 3, 4, 5, 8, 9, 10, 11].map(i => ({ playerId: 100 + i, teamId: i < 6 ? 1 : 2, player: { firstName: 'P', lastName: `X${i}` }, statValues: [{ label: 'pts', value: '10' }, { label: 'min', value: '30' }] }))];
for (const X of [S, B]) if (X && X.pboxSave) { try { for (const [n, v] of [[2, 12], [3, 20], [4, 24]]) X.pboxSave(X.pboxKey('nba', 1), n, box(v)); } catch { /* a copy without it */ } }

// ================= 1. a final after overtime
{
  const fin = finOf('nba', NBA), rs = rowsOf(NBA), at = t => track(S, 'nba', fin, rs, t);
  const TAB = [[Q4('Total', 'Over 55.5'), 'won', 56], [Q4('Total', 'Under 60.5'), 'won', 56], [Q4('Total', 'Over 60.5'), 'lost', 56], [Q4('Spread', 'DET -0.5', 'DET'), 'lost', 'level'], [Q4('Spread', 'BOS -0.5', 'BOS'), 'lost', 'level'], [Q4('Spread', 'BOS +0.5', 'BOS'), 'won', 'level'], [Q4('Winner', 'BOS', 'BOS'), 'push', 'level'], [Q4('Winner', 'DET', 'DET'), 'push', 'level'], [Q4('BOS Team Total', 'Over 30.5', 'BOS'), 'lost', 28], [Q4('BOS Team Total', 'Under 30.5', 'BOS'), 'won', 28]];
  T('1. NBA 118–112 after overtime, the 4th 28–28: every 4th-quarter total, spread, winner and team total settled on 28–28 — Under 60.5 won, a −0.5 either way lost, the winner the stake back, BOS over 30.5 lost', () => { const r = TAB.map(([t, d]) => [t.market, t.pick, at(t), d]); return [r.every(([, , x, d]) => x && x.done === d), r.map(([m, p, x]) => `${m} ${p}: ${say(x)}`)]; });
  T('1. …said on the score of the 4th: "finished on 56", "finished level (stake back)"', () => [/^4th quarter: finished on 56$/.test(at(Q4('Total', 'Under 60.5')).txt) && /^4th quarter: finished level \(stake back\)$/.test(at(Q4('Winner', 'BOS', 'BOS')).txt), [at(Q4('Total', 'Under 60.5')).txt, at(Q4('Winner', 'BOS', 'BOS')).txt]]);
  const HT = [[H2('Total', 'Over 110.5'), 'won'], [H2('Total', 'Under 123.5'), 'lost'], [H2('Spread', 'DET -0.5', 'DET'), 'lost'], [H2('Spread', 'BOS -5.5', 'BOS'), 'won'], [H2('Winner', 'BOS', 'BOS'), 'won'], [H2('BOS Team Total', 'Over 64.5', 'BOS'), 'won']];
  T('1. (guard) …the 2nd half with the overtime in it: 65–59, 124 in all', () => { const r = HT.map(([t, d]) => [at(t), d]); return [r.every(([x, d]) => x && x.done === d), r.map(([x]) => say(x))]; });
  T('1. a team line and a player\'s line of one 4th quarter agree at last: BOS\'s 28 (not 40) beside Tatum\'s 4 (not 10)', () => { const p = track(S, 'nba', fin, rs, { player: 'Jayson Tatum', team: 'BOS', market: '4th Quarter Points', pick: 'over', line: 5.5, projection: 7, range_low: 3, range_high: 11 }, true, box(30)), t = at(Q4('BOS Team Total', 'Over 30.5', 'BOS')); return [p && p.done === 'lost' && /with 4$/.test(p.txt) && t && t.done === 'lost' && /28$/.test(t.txt), [say(p), say(t)]]; });
  T('1. (guard) …and his 2nd-half points count the overtime: 18', () => { const p = track(S, 'nba', fin, rs, { player: 'Jayson Tatum', team: 'BOS', market: '2nd Half Points', pick: 'over', line: 17.5, projection: 14, range_low: 8, range_high: 20 }, true, box(30)); return [p && p.done === 'won' && /with 18$/.test(p.txt), say(p)]; });
  const f2 = finOf('nfl', NFL), r2 = rowsOf(NFL), at2 = t => track(S, 'nfl', f2, r2, t);
  T('1. NFL 30–24 after overtime, the 4th 7–7: Under 17.5 won (14), DET −0.5 lost, the winner the stake back, BOS over 10.5 lost', () => { const r = [[Q4('Total', 'Under 17.5'), 'won'], [Q4('Spread', 'DET -0.5', 'DET'), 'lost'], [Q4('Spread', 'BOS -0.5', 'BOS'), 'lost'], [Q4('Winner', 'BOS', 'BOS'), 'push'], [Q4('BOS Team Total', 'Over 10.5', 'BOS'), 'lost']].map(([t, d]) => [at2(t), d]); return [r.every(([x, d]) => x && x.done === d), r.map(([x]) => say(x))]; });
  T('1. (guard) …the NFL\'s 2nd half with it: 16–14 (Over 27.5 won, BOS the winner)', () => { const r = [[H2('Total', 'Over 27.5'), 'won'], [H2('Winner', 'BOS', 'BOS'), 'won'], [H2('Spread', 'DET -0.5', 'DET'), 'lost']].map(([t, d]) => [at2(t), d]); return [r.every(([x, d]) => x && x.done === d), r.map(([x]) => say(x))]; });
  for (const [sp, xs, L] of [['wnba', [[20, 21], [21, 20], [19, 19], [22, 22], [9, 5]], 46.5], ['ncaaw', [[15, 16], [16, 15], [14, 14], [18, 18], [8, 4]], 38.5], ['ncaaf', [[7, 3], [7, 7], [3, 7], [10, 10], [8, 6]], 24.5]]) T(`1. ${sp}: the same — Under ${L} on a level 4th won, BOS's winner the stake back`, () => { const f = finOf(sp, xs), a = track(S, sp, f, rowsOf(xs), Q4('Total', `Under ${L}`)), b = track(S, sp, f, rowsOf(xs), Q4('Winner', 'BOS', 'BOS')); return [a && a.done === 'won' && b && b.done === 'push', [say(a), say(b)]]; });
  T('1. (guard) a game decided in regulation: the 4th quarter settled as it always was', () => { const xs = NBA.slice(0, 3).concat([[30, 26]]), f = finOf('nba', xs), r = [Q4('Total', 'Over 55.5'), Q4('Winner', 'BOS', 'BOS'), Q4('Spread', 'DET +3.5', 'DET')].map(t => [track(S, 'nba', f, rowsOf(xs), t), B && track(B, 'nba', f, rowsOf(xs), t)]); return [r.every(([x, y]) => x && x.done && (!y || JSON.stringify(x) === JSON.stringify(y))), r.map(([x]) => say(x))]; });
  T('1. (guard) a final with no period rows: a 4th-quarter line is left to the review, as before', () => { const x = track(S, 'nba', fin, null, Q4('Total', 'Over 55.5')); return [x === null, say(x)]; });
}

// ================= 2. in overtime, and level at "End 4th"
{
  const end4 = gameOf('nba', { period: 4, periodName: 'End 4th', awayTeamScore: 106, homeTeamScore: 106 }), ot = gameOf('nba', { period: 5, periodName: 'OT', timeRemainingMinutes: 2, awayTeamScore: 114, homeTeamScore: 110 }), r4 = rowsOf(NBA.slice(0, 4)), r5 = rowsOf([...NBA.slice(0, 4), [8, 4]]);
  const LS = [[Q4('Total', 'Under 60.5'), 'won'], [Q4('Total', 'Over 57.5'), 'lost'], [Q4('Spread', 'DET -0.5', 'DET'), 'lost'], [Q4('Winner', 'BOS', 'BOS'), 'push'], [Q4('BOS Team Total', 'Over 30.5', 'BOS'), 'lost']];
  for (const [nm, g, rs] of [['level at "End 4th"', end4, r4], ['level at "End 4th", Real\'s rows still at three quarters', end4, r4.slice(0, 3)], ['in overtime, 2:00 left, 114–110', ot, r5]]) T(`2. NBA ${nm}: a 4th-quarter line is settled on the 4th's 28–28 — no "of the 4th quarter left"`, () => { const r = LS.map(([t, d]) => [track(S, 'nba', g, rs, t), d]); return [r.every(([x, d]) => x && x.done === d && !/left/.test(x.txt)), r.map(([x]) => say(x))]; });
  T('2. (guard) …a 2nd-half line there still runs, its overtime counted ("with 2:00 of the 2nd half left")', () => { const x = track(S, 'nba', ot, r5, H2('Spread', 'DET -0.5', 'DET')), y = track(S, 'nba', end4, r4, H2('Winner', 'BOS', 'BOS')); return [x && !x.done && /with 2:00 of the 2nd half left/.test(x.txt) && y && !y.done, [say(x), say(y)]]; });
  const n4 = gameOf('nfl', { period: 5, periodName: 'OT', timeRemainingMinutes: 7, awayTeamScore: 24, homeTeamScore: 24 });
  T('2. the NFL in overtime at 24–24: the 4th\'s 7–7 settled (Under 17.5 won, the winner the stake back)', () => { const rs = rowsOf([...NFL.slice(0, 4), [0, 0]]), a = track(S, 'nfl', n4, rs, Q4('Total', 'Under 17.5')), b = track(S, 'nfl', n4, rs, Q4('Winner', 'DET', 'DET')); return [a && a.done === 'won' && b && b.done === 'push', [say(a), say(b)]]; });
}

// ================= 3. / 4. in play: regulation's price for the 4th; everything else 1.70.12's
{
  const g4 = (sp, m, s, a, h, per = 4) => gameOf(sp, { period: per, periodName: LAB[per - 1], timeRemainingMinutes: m, timeRemainingSeconds: s, awayTeamScore: a, homeTeamScore: h });
  const g20 = g4('nba', 0, 20, 106, 106), rs = rowsOf(NBA.slice(0, 4));
  T('3. NBA 106–106 with 0:20 left, the 4th 28–28: "4th Quarter Under 60.5" is regulation\'s ~78 % (1.70.12: ~31 %, an overtime\'s points in it), BOS\'s over 29.5 ~52 % (~80 %), and no card says "overtime if it ends level"', () => { const u = track(S, 'nba', g20, rs, Q4('Total', 'Under 60.5')), b = track(S, 'nba', g20, rs, Q4('BOS Team Total', 'Over 29.5', 'BOS')), d = track(S, 'nba', g20, rs, Q4('Spread', 'DET -0.5', 'DET')); return [Math.abs(u.p - 0.782) < 0.02 && Math.abs(b.p - 0.52) < 0.03 && [u, b, d].every(x => !/overtime/.test(x.txt) && !x.done), [say(u), say(b), say(d)]]; });
  T('3. NFL 24–24 with 1:00 left, the 4th 7–7: "4th Quarter Under 16.5" ~43 % (1.70.12: ~23 %), DET −0.5 ~25 % (~36 %) (87 and 7 before football\'s own clock, 60 and 20 before the kind of the next score went by the lead: of 42 NFL games level with 1:00 left 8 saw no score again, and 33 had a winner in regulation)', () => { const g = g4('nfl', 1, 0, 24, 24), r = rowsOf(NFL.slice(0, 4)), u = track(S, 'nfl', g, r, Q4('Total', 'Under 16.5')), d = track(S, 'nfl', g, r, Q4('Spread', 'DET -0.5', 'DET')); return [Math.abs(u.p - 0.434) < 0.02 && Math.abs(d.p - 0.249) < 0.02 && !/overtime/.test(u.txt + d.txt), [say(u), say(d)]]; });
  T('3. at 0:01 of a level 4th and at "End 4th" the 4th-quarter line says the same thing (Under 60.5: ~100 % then won)', () => { const a = track(S, 'nba', g4('nba', 0, 1, 106, 106), rs, Q4('Total', 'Under 60.5')), b = track(S, 'nba', gameOf('nba', { period: 4, periodName: 'End 4th', awayTeamScore: 106, homeTeamScore: 106 }), rs, Q4('Total', 'Under 60.5')); return [a.p > 0.97 && b.done === 'won', [say(a), say(b)]]; });
  if (B) {
    // the grid: every league with quarters, the 4th late and level, close and apart, the breaks before it, an overtime; two readings
    const ST = { // [the periods so far (a, h), minutes, seconds, Real's name]
      nba: [[[26, 27], [27, 26], [25, 25], [0, 0]], [[26, 27], [27, 26], [25, 25], [16, 18]], [[26, 27], [27, 26], [25, 25], [24, 21]], [[26, 27], [27, 26], [25, 25], [28, 28]], [[30, 20], [28, 22], [27, 20], [15, 20]]],
      nfl: [[[7, 3], [7, 7], [3, 7], [0, 0]], [[7, 3], [7, 7], [3, 7], [7, 7]], [[7, 3], [7, 7], [3, 7], [0, 7]], [[14, 0], [7, 3], [7, 0], [0, 7]]],
      wnba: [[[20, 21], [21, 20], [19, 19], [22, 22]], [[20, 21], [21, 20], [19, 19], [10, 13]]], ncaaw: [[[15, 16], [16, 15], [14, 14], [18, 18]], [[15, 16], [16, 15], [14, 14], [6, 9]]], ncaaf: [[[7, 3], [7, 7], [3, 7], [10, 10]], [[7, 3], [7, 7], [3, 7], [3, 7]]] };
    const CL = { nba: [[11, 30], [6, 0], [2, 30], [1, 0], [0, 20], [0, 3]], nfl: [[14, 0], [8, 0], [2, 0], [0, 30]], wnba: [[8, 0], [2, 0], [0, 20]], ncaaw: [[8, 0], [2, 0], [0, 20]], ncaaf: [[8, 0], [2, 0], [0, 30]] };
    const LINES = (sp, sfx) => { const T4 = { nba: [50.5, 57.5, 60.5], nfl: [10.5, 14, 16.5], wnba: [40.5, 45], ncaaw: [33.5, 37], ncaaf: [13.5, 20] }[sp], tt = { nba: 28.5, nfl: 7, wnba: 21.5, ncaaw: 17.5, ncaaf: 9.5 }[sp];
      return [...T4.flatMap(L => [[`4th Quarter${sfx} Total`, `Over ${L}`], [`4th Quarter${sfx} Total`, `Under ${L}`]]), [`4th Quarter${sfx} Spread`, 'DET -0.5', 'DET'], [`4th Quarter${sfx} Spread`, 'BOS +3', 'BOS'], [`4th Quarter${sfx} Winner`, 'BOS', 'BOS'], [`4th Quarter${sfx} DET Team Total`, `Over ${tt}`, 'DET']].map(([market, pick, team]) => ({ market, pick, ...(team ? { team } : {}) })); };
    const live0 = sp => ({ kind: 'live', live: { away: sumTo(ST[sp][0], 3)[0] - 4, home: sumTo(ST[sp][0], 3)[1] - 2 }, frac: 0.3, fracRaw: 0.3 });
    let n = 0, nW = 0, nL = 0; const bad = [], bad2 = [], badW = [], badO = []; let nMoved = 0;
    for (const sp of Object.keys(ST)) for (const xs of ST[sp]) for (const [m, s] of CL[sp]) for (const rec of [recOf(sp), recOf(sp, live0(sp))]) {
      const [a, h] = sumTo(xs, 4), g = g4(sp, m, s, a, h), r = rowsOf(xs), A = LINES(sp, ''), R = LINES(sp, ' Regulation'); // (the same line with "Regulation" in its market: regulation-only in every version)
      A.forEach((t, i) => { const x = track(S, sp, g, r, t, false, [], rec), o = track(S, sp, g, r, R[i], false, [], rec), x0 = track(S0, sp, g, r, t, false, [], rec, NL(sp)), y = track(B, sp, g, r, R[i], false, [], rec, NL(sp)), z = track(B, sp, g, r, t, false, [], rec), z0 = NL(sp) ? track(B, sp, g, r, t, false, [], rec, NL(sp)) : z; n++; if (/Winner/.test(t.market)) { nW++; if (x0.p !== z0.p || x0.txt !== z0.txt) badW.push(`${sp} ${m}:${s} ${a}-${h}: ${say(x0)} ≠ ${say(z0)}`); return; } /* (a two-way winner: 1.70.12 priced a level end as the stake back whichever way — below) */ if (JSON.stringify(x) !== JSON.stringify(o)) badO.push(`${sp} ${m}:${s} ${a}-${h} ${t.market} ${t.pick}: ${say(x)} ≠ ${say(o)}`); const lvl4 = !/^n(fl|caaf)$/.test(sp) && /Spread/.test(t.market) && m < 2 && sumTo(xs, 3)[0] === sumTo(xs, 3)[1]; if (lvl4) nL++; else if (JSON.stringify(x0) !== JSON.stringify(y)) bad.push(`${sp} ${m}:${s} ${a}-${h} ${t.market} ${t.pick}: ${say(x0)} ≠ ${say(y)}`); if (z && x && Math.abs(z.p - x.p) > 0.005) nMoved++; if (x && /overtime/.test(x.txt)) bad2.push(say(x)); });
    }
    T(`3. every 4th-quarter total, spread and team total on a grid (${n - nW}: five leagues, the 4th from its start to 0:03, a pre-game and an in-game reading) is the same line's with "Regulation" in its market, to the letter, and none says "overtime"; ${nMoved} of them moved from 1.70.12's by half a point or more`, () => [n - nW > 500 && !badO.length && nMoved > 20 && !bad2.length, badO.slice(0, 3).concat(bad2.slice(0, 2))]);
    T(`3. …and that is 1.70.12's own price of a regulation-only 4th quarter ("4th Quarter Regulation Total"), ${n - nW - nL} of them: the rule, and no new maths (${nL} spreads of a basketball 4th that began level, in its last 2:00, take the measured level end — tests/v1790mg_unit.js)`, () => [n - nW - nL > 450 && nL < 80 && !bad.length && nMoved > 20, bad.slice(0, 3)]);
    T(`3. (guard) a 4th quarter's two-way winner on the same grid (${nW}): 1.70.12's chance and words while the quarter runs — a level end was an even chance there, the stake back here (its likely range now stays in the last seconds level: the end is fixed)`, () => [nW > 100 && !badW.length, badW.slice(0, 5)]);
    // 4. everything but a 4th quarter: 1.70.12's to the letter
    const OTH = { nba: ['1st Half', '2nd Half', '1st Quarter', '2nd Quarter', '3rd Quarter', ''], wnba: ['1st Half', '2nd Half', '3rd Quarter', ''], ncaaw: ['1st Half', '2nd Half', '3rd Quarter', ''], ncaam: ['1st Half', '2nd Half', ''], nfl: ['1st Half', '2nd Half', '1st Quarter', '3rd Quarter', ''], ncaaf: ['2nd Half', '3rd Quarter', ''], nhl: ['1st Period', '3rd Period', ''], soccer: ['1st Half', '2nd Half', ''], mlb: ['1st Inning', 'First 5 Innings', ''] };
    const TOT = { nba: { '': 226.5, h: 112.5, q: 55.5 }, wnba: { '': 166.5, h: 84.5, q: 40.5 }, ncaaw: { '': 130.5, h: 65.5, q: 30.5 }, ncaam: { '': 146.5, h: 77.5 }, nfl: { '': 47.5, h: 24.5, q: 9.5 }, ncaaf: { '': 55.5, h: 27.5, q: 13.5 }, nhl: { '': 5.5, p: 1.5 }, soccer: { '': 2.5, h: 1.5 }, mlb: { '': 8.5, i: 4.5 } };
    const G = { nba: [[NBA, 5, 2, 0, 'OT'], [NBA.slice(0, 4), 4, 0, 0, 'End 4th'], [NBA.slice(0, 4), 4, 0, 20, '4th'], [NBA.slice(0, 4), 4, 1, 0, '4th'], [NBA.slice(0, 3).concat([[16, 18]]), 4, 6, 0, '4th'], [NBA.slice(0, 2).concat([[12, 9]]), 3, 5, 0, '3rd'], [NBA.slice(0, 2), 2, 0, 0, 'Halftime'], [[[12, 14]], 1, 5, 0, '1st']],
      nfl: [[NFL, 5, 4, 0, 'OT'], [NFL.slice(0, 4), 4, 0, 0, 'End 4th'], [NFL.slice(0, 4), 4, 1, 0, '4th'], [NFL.slice(0, 3).concat([[0, 7]]), 4, 6, 0, '4th'], [NFL.slice(0, 2), 2, 0, 0, 'Halftime']], ncaam: [[[[33, 35], [40, 38], [6, 4]], 3, 2, 0, 'OT'], [[[33, 35], [40, 38]], 2, 0, 0, 'End 2nd'], [[[33, 35], [36, 34]], 2, 1, 0, '2nd'], [[[33, 35], [12, 14]], 2, 12, 0, '2nd']], nhl: [[[[1, 0], [0, 1], [1, 1]], 3, 3, 0, '3rd'], [[[1, 0], [0, 1], [1, 1], [0, 0]], 4, 3, 0, 'OT'], [[[1, 0], [0, 1]], 2, 9, 0, '2nd']], soccer: [[[[1, 0], [0, 1]], 2, 70, 0, '2nd Half'], [[[1, 0]], 1, 30, 0, '1st Half']], mlb: [[[[1, 0], [0, 2], [0, 0], [1, 0], [0, 0], [1, 1]], 6, 0, 0, 'Top 7th']] };
    for (const [sp, f] of [['wnba', [[20, 21], [21, 20], [19, 19], [22, 22], [9, 5]]], ['ncaaw', [[15, 16], [16, 15], [14, 14], [18, 18], [8, 4]]], ['ncaaf', [[7, 3], [7, 7], [3, 7], [10, 10], [8, 6]]]]) G[sp] = [[f, 5, 2, 0, 'OT'], [f.slice(0, 4), 4, 0, 0, 'End 4th'], [f.slice(0, 4), 4, 0, 40, '4th'], [f.slice(0, 3), 3, 0, 0, 'End 3rd']];
    const has61 = /flr = nhlFloorSplit\(flr/.test(require('fs').readFileSync(process.env.RP_FILE || require('path').join(__dirname, '..', 'real-predictor.user.js'), 'utf8'));
    let k = 0, open = 0; const off = [];
    for (const sp of Object.keys(G)) for (const [xs, per, m, s, pn] of G[sp]) for (const fin of [false, true]) {
      if (fin && (per < (sp === 'mlb' ? 9 : 4) && !(sp === 'ncaam' && per === 3))) continue;
      const [a, h] = sumTo(xs, xs.length), g = fin ? { ...finOf(sp, xs), period: per, periodName: 'Final/OT' } : gameOf(sp, { period: per, periodName: pn, timeRemainingMinutes: m, timeRemainingSeconds: s, awayTeamScore: a, homeTeamScore: h }), rs2 = rowsOf(xs);
      for (const part of [...OTH[sp], 'Rest of the Game']) { const w = part && !/Rest/.test(part) ? part.trim().toLowerCase() : '', L = TOT[sp][/half/.test(w) ? 'h' : /quarter/.test(w) ? 'q' : /period/.test(w) ? 'p' : /inning/.test(w) ? 'i' : ''], px = part ? `${part} ` : '';
        for (const t of [{ market: `${px}Total`, pick: `Over ${L}` }, { market: `${px}Total`, pick: `Under ${L}` }, { market: `${px}Spread`, pick: 'DET -2.5', team: 'DET' }, { market: `${px}Winner`, pick: 'BOS', team: 'BOS' }, { market: `${px}BOS Team Total`, pick: `Over ${Math.floor(L / 2) + 0.5}`, team: 'BOS' }]) for (const rec of [recOf(sp), recOf(sp, { kind: 'live', live: { away: 0, home: 0 }, frac: 0.6, fracRaw: 0.6 })]) {
          const hw = /^(?:2nd Half|Rest of the Game) Winner$/.test(t.market), lf = sp === 'nhl' && per === 3 && !fin && a === h && !part.replace('3rd Period', '') && /Team Total/.test(t.market) && has61, same = q => JSON.stringify(q && hw && !q.done ? { ...q, p: 'p', xo: null } : q && lf ? { ...q, txt: q.txt.replace(/~[\d.]+ more/, '~ more'), nums: { ...q.nums, more: 0, kp: undefined } } : q) /* (1.84.61: a side's own total, level in the NHL's 3rd, holds its share of the goal that must still come, as the game's total does: its "on track for" alone, never its price) */ /* (a half's winner takes the overtime of a level game as its half-point lines do — the review's fix round, tests/v1790m2_unit.js 7j —: its price alone, never its words) */, x = same(track(S0, sp, g, rs2, t, false, [], rec, NL(sp))) || 'null', y = same(track(B, sp, g, rs2, t, false, [], rec, NL(sp))) || 'null'; k++; if (y !== 'null' && !/"done"/.test(y)) open++; if (x !== y) off.push(`${sp} ${pn} ${t.market} ${t.pick}: ${x} ≠ ${y}`); } }
    }
    T(`4. (guard) a 2nd half (its overtime in it), the rest of the game, the whole game, the 1st–3rd quarters, the NHL's 3rd period, soccer's halves, baseball's innings — ${k} answers (${open} still open), in play, at the breaks, in overtime and at the final: 1.70.12's to the letter (basketball with its margin spread off, college with nothing learnt)`, () => [k > 900 && open > 200 && !off.length, off.slice(0, 4)]);
  } else noHistory(check, BASE_REF, 'the 4th quarter against 1.70.12\'s regulation-only one, and every other line against 1.70.12');
}

// ================= 5. settled, graded, reviewed
{
  const fin = finOf('nba', NBA), stats = { playerBoxScores: box(30), gameBoxScore: { periods: rowsOf(NBA), teamBoxScores: [] } }, P = (o, c = 80) => ({ team: 'game', counts: 'score', confidence: c, reason: 'r', ...o });
  const saved = () => ({ sport: 'nba', gameId: 1, at: 1, kind: 'pre', label: 'BOS @ DET', names, bar: 60, frac: 1, fracRaw: 1, pred: { projected_points: { away: 112, home: 114 }, period_points: [{ period: 'Q4', away: 28, home: 29 }, { period: 'H2', away: 56, home: 57 }], winner: { team: 'BOS', win_probability: 55 }, team_picks: [P(Q4('Total', 'Under 60.5')), P(Q4('Winner', 'BOS', 'BOS')), P(H2('Total', 'Over 110.5')), P(H2('Spread', 'BOS -4.5', 'BOS'))], player_props: [] }, gen: { bar: 60, team: [P(Q4('Total', 'Under 58.5')), P(H2('Total', 'Under 118.5'))], props: [] } });
  T('5. settleOf (a finished game\'s ✓ / ✗ before the review): the 4th\'s Under 60.5 won and its winner the stake back; the 2nd half\'s Over 110.5 and BOS −4.5 won with the overtime', () => { const se = S.settleOf(saved(), 'nba', fin, stats, true), by = Object.fromEntries((se?.picks || []).map(p => [p.ref, p.done])); return [by.T1 === 'won' && by.T2 === 'push' && by.T3 === 'won' && by.T4 === 'won', by]; });
  T('5. the panel\'s own lines graded (gradeGen, what the learner counts): its 4th-quarter Under 58.5 won, its 2nd-half Under 118.5 lost', () => { const g = S.gradeGen(saved(), 'nba', fin, stats, false), d = (g?.rows || []).map(r => `${r.kind}:${r.done}`); return [d.some(x => /4th quarter total:won/.test(x)) && d.some(x => /2nd half total:lost/.test(x)), d]; });
}

// ================= 6. dropSettled, markClosing
{
  const mk = sp => ({ team_picks: [{ ...Q4('Total', 'Under 60.5'), team: 'game', counts: 'score', confidence: 80 }, { ...H2('Total', 'Under 130.5'), team: 'game', counts: 'score', confidence: 80 }, { market: '3rd Quarter Total', pick: 'Under 60.5', team: 'game', counts: 'score', confidence: 80 }, { market: 'Total Points', pick: 'Under 260.5', team: 'game', counts: 'score', confidence: 80 }], player_props: [{ player: 'Jayson Tatum', market: sp === 'nfl' ? '4th Quarter Receiving Yards' : '4th Quarter Points', pick: 'under', line: 9.5, confidence: 80 }] });
  const left = (X, sp, g, rows) => { put(X, sp, g, rows); const p = X.dropSettled(mk(sp), g, names, sp, X.fracLeft(g, sp)); return [...p.team_picks, ...p.player_props].map(t => String(t.market).replace(/ (Total|Points|Receiving Yards)$/, '')); };
  const r4 = rowsOf(NBA.slice(0, 4)), ot = gameOf('nba', { period: 5, periodName: 'OT', timeRemainingMinutes: 3, awayTeamScore: 110, homeTeamScore: 108 }), e4 = gameOf('nba', { period: 4, periodName: 'End 4th', awayTeamScore: 106, homeTeamScore: 106 }), q4 = gameOf('nba', { period: 4, periodName: '4th', timeRemainingMinutes: 5, awayTeamScore: 90, homeTeamScore: 92 }), e3 = gameOf('nba', { period: 3, periodName: 'End 3rd', awayTeamScore: 78, homeTeamScore: 78 });
  const close = (sp, fl) => { const p = S.markClosing(mk(sp), sp, recOf(sp), fl) || {}; return [...(p.team_picks || []), ...(p.player_props || [])].filter(t => t.closing).map(t => `${t.market}:${t.closing.left}`); };
  T('6. (guard) …with 3:00 left (a quarter of it) nothing closes', () => { const a = close('nba', 3 / 48); return [a.length === 0, a]; });
}

// ================= 7. the combos' part legs
{
  const N = 30000, F = (v, w) => { const o = new Float32Array(N); for (let i = 0; i < N; i++) o[i] = i % 2 ? w : v; return o; }; // (SGP_N draws at most: every other draw a level game that went on)
  const sim = (sport, Pp, seg, ot) => { const reg = [0, 1].map(s => { const o = new Float32Array(N); for (let i = 0; i < N; i++) o[i] = seg[s].reduce((t, x) => t + x[i], 0); return o; }), fin = [0, 1].map(s => { const o = new Float32Array(reg[s]); for (let i = 1; i < N; i += 2) o[i] += ot[s]; return o; });
    return { sport, L: { reg, fin, seg, near: [new Float32Array(N), new Float32Array(N)], cont: false }, prep: { base: { mode: 'reg', P0: Pp, fNow: 1, a: 0, h: 0 }, parts: { Pp, jc: 0, inProg: false, at: {} } } }; };
  const four = () => sim('nba', 4, [[F(26, 26), F(27, 27), F(25, 25), F(30, 28)], [F(27, 27), F(26, 26), F(25, 25), F(24, 28)]], [12, 6]), v = (sm, who, win) => { const x = S.sgpScoreVar(sm, who, win); return x && [x.v[0], x.v[1], x.g[0], x.g[1]]; };
}

// ================= 8. the split and the Periods box
{
  T('8. prdSplit: the NBA\'s mean overtime points (1.2) on the 2nd half alone — 110–118: the 4th is 24.08 % of regulation\'s 226.8 (54.6), the four quarters add to 226.8, the halves to 228', () => { const a = S.prdSplit('nba', 110, 118, true), s = ks => ks.reduce((t, k) => t + a[k].a + a[k].h, 0); return [!!a && Math.abs(s(['Q4']) - 0.2408 * 226.8) < 0.11 && Math.abs(s(['Q1', 'Q2', 'Q3', 'Q4']) - 226.8) < 0.25 && Math.abs(s(['H1', 'H2']) - 228) < 0.15, a]; });
  T('8. …the WNBA the same (1.42)', () => { const a = S.prdSplit('wnba', 82, 86, true), s = ks => ks.reduce((t, k) => t + a[k].a + a[k].h, 0); return [!!a && Math.abs(s(['Q4']) - 0.2494 * (168 - 1.42)) < 0.11 && Math.abs(s(['H1', 'H2']) - 168) < 0.15, a]; });
  const pred = (a, h) => ({ projected_points: { away: a, home: h }, period_points: [], team_picks: [], player_props: [], player_projections: [], market_reads: [], team_stats: [] });
  const genOf = (sport, p) => { const rec = recOf(sport, { live: null, pred: p }), k = gameOf(sport, { period: 1, awayTeamScore: 0, homeTeamScore: 0, fracKnown: 1, kickoff: true }); Object.assign(S.cur, { sport, game: null, liveBox: null, liveTeamBox: null, livePeriods: null, preds: {} }); return S.genLines(p, { sport, names, live: null, T: 75, fracRaw: 1, support: (t, q, a) => S.supportOf(t, q, a, rec, k, null), track: (t, q) => S.trackPick(t, q, rec, k, null), at: pts => { const r2 = { ...rec, pred: { ...p, projected_points: pts } }; return { support: t => S.supportOf(t, false, false, r2, k, null), track: t => S.trackPick(t, false, r2, k, null) }; } }); };
  const boxOf = sport => { const gen = genOf(sport, sport === 'ncaam' ? pred(66, 80) : pred(108, 118)); Object.assign(S.cur, { sport, game: null }); return String(S.prdBoxHtml({ sport, names, gen, at: 1 })); }, seg = (h, nm) => (h.match(new RegExp(`<div class="prr[^>]*><b>${nm}</b>[^]*?(?=<div class="prr|$)`)) || [''])[0];
}

// ================= 9. the wording items
{
  const A = 11, H = 22, now = Date.now(), TM = { [A]: { id: A, key: 'AWY', name: 'Aways', conference: 'MAC' }, [H]: { id: H, key: 'HOM', name: 'Homes', conference: 'MAC' } }; let gid = 5000;
  const hoopG = (a, b) => [i => [a + (i % 5) * 3, b + (i % 3) * 4], i => [a - 2 + (i % 4) * 2, b + 3 + (i % 3) * 3]], GEN = { nba: hoopG(112, 108), wnba: hoopG(84, 80), ncaam: hoopG(75, 68), ncaaw: hoopG(68, 61) }, SEASON = sp => (sp === 'wnba' ? 2026 : 2027);
  const rows = (n, s, gen) => Array.from({ length: n }, (_, i) => { const [us, them] = gen(i); return { g: gid++, s, sc: `${Math.max(us, them)}-${Math.min(us, them)}`, o: us > them ? 'W' : 'L', opp: 900 + i, v: i % 2 ? '@' : 'vs', d: 'Nov 1' }; });
  const finals = (sp, tid, gen) => Array.from({ length: 12 }, (_, i) => { const [us, them] = gen(i), home = i % 2 === 0, opp = 700 + tid * 20 + i; return { id: 60000 + tid * 100 + i, sport: sp, status: 'final', isClosed: true, dateTime: new Date(now - (i + 2) * 864e5).toISOString(), homeTeamId: home ? tid : opp, awayTeamId: home ? opp : tid, homeTeamScore: home ? us : them, awayTeamScore: home ? them : us }; });
  const LIVE = { nba: [3, '3rd', 6, 70, 66], wnba: [3, '3rd', 5, 55, 50], ncaam: [2, '2nd', 14, 40, 45], ncaaw: [3, '3rd', 4, 41, 38] };
  const mkD = (sp, live, noModel) => { const s = SEASON(sp), sched = { [A]: noModel ? [] : [...rows(30, s - 1, GEN[sp][0]), ...rows(15, s, GEN[sp][0])], [H]: [...rows(30, s - 1, GEN[sp][1]), ...rows(15, s, GEN[sp][1])] }, [per, pn, m, a, h] = LIVE[sp];
    const game = { id: 1, sport: sp, season: s, seasonType: 'regularseason', status: live ? 'inprogress' : 'scheduled', dateTime: new Date(now + 3600e3).toISOString(), awayTeamId: A, homeTeamId: H, awayTeam: TM[A], homeTeam: TM[H], ...(live ? { period: per, periodName: pn, timeRemainingMinutes: m, timeRemainingSeconds: 0, awayTeamScore: a, homeTeamScore: h } : {}) };
    return { game, live, stats: null, teamIds: [A, H], deep: {}, key: [], feeds: [], players: { players: [] }, extra: { pastTalk: {}, tags: {}, pbp: {} }, teamData: [{ team: TM[A] }, { games: finals(sp, A, GEN[sp][0]) }, TM[A], { team: TM[H] }, { games: finals(sp, H, GEN[sp][1]) }, TM[H]], teamFeeds: [{ games: [] }, { games: [] }], flow: { sched, perTeam: {}, sums: {} }, posts: { posts: [] }, postComments: [], polls: [] }; };
  const sec = (t, h) => { const i = t.indexOf(`\n# ${h}`); if (i < 0) return ''; const j = t.indexOf('\n# ', i + 3); return t.slice(i + 1, j < 0 ? undefined : j); };
  const EDGE = { nba: 1.5, wnba: 2.5, ncaaw: 3 }, NOM = "there is no SCORING MODEL for this game, so the league's home edge is still to be counted: beyond it, a side's own home / road gap, over 8+ games each way, is worth a nudge toward tonight's side of it";
  const OLD2 = { p: "the SCORING MODEL's totals already hold the league's home edge: a side's own home / road gap well beyond it, over 8+ games each way, is worth a nudge toward tonight's side of it", n: "the SCORING MODEL's team totals do not hold the league's home edge in this league, so that edge is still to be counted: beyond it, a side's own home / road gap, over 8+ games each way, is worth a nudge toward tonight's side of it" };
}


done();
