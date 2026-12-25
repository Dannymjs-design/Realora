// 1.70.3 (A) — basketball's overtime priced as measured (the NBA, the WNBA, men's and women's college). The user, Dec 19 2026, chose it:
// "Price basketball's overtime margin properly … When a close game is level or nearly level late, overtime is priced too narrow: BOS
// +3.5 at 0:05 says 87.5% where similar games held about 79–84%." 1.70.2 priced an overtime as regulation's clock share (its points,
// its margin's and its total's spread), a level "End 4th" had none of the foul game the overtime's tip has (the price stepped when the
// overtime began), and an overtime's own level end — another overtime — was left out (NBA level, 0:05 of an overtime: "+3.5" 99.9%).
// 1.70.3 measures them offline, once (ESPN's public scoreboards and play-by-play, written down as constants — OT_HOOPS, OT_LVL) and
// prices an overtime with them everywhere the tracker does (liveBase's rate, trackPick0's spreads — otK —, otMix's level end in an
// overtime, the margin questions' onTie and the band's test — otSd —, the combos' score layer — sgpPrep's base.otH). The checks:
//   §1 the measured figures, written out here on their own, and the overtime's level end from 2:00 to 0:45 against the measured
//      (its review, finding 1: the pros' and college's, pooled over the play-by-play's checkpoints);
//   §2 "End 4th" level against the measured: the side +1.5 to +9.5 within 4 points of what such games did (the NBA, men's and women's
//      college; the WNBA's 56 games nearer than 1.70.2 at every line), totals and a side's total within 4 points, the moneyline ½;
//   §3 one price across the tip: "End 4th" level is the overtime's 5:00 (and "End OT" the next one's), every line; no step over a point
//      a second from 5:00 to 0:10 of an overtime;
//   §4 an overtime's own level end: at 0:05 and 0:10 of a level overtime the level end the prices imply is inside the measured band;
//   §5 the moneyline: ½ at level, the leader's chance never falling as an overtime's clock runs, a basket never lowering the scorer's;
//   §6 an overtime's last seconds take regulation's measured level end (LVL_END) — at a level score its own from 1:00, a straight line
//      from 0:05: what a point does to a handicap or an Over there is what it does in regulation since 1.70.1 (a 2-point lead ends
//      level more often than a 1-point one);
//   §7 late regulation follows: NBA level, 0:05 left, "BOS +3.5" inside the measured; other sports untouched (1.70.2's own prices);
//   §8 the combos: the score layer's overtime at the measured spread, and its level end the card's own — late in regulation and late
//      in an overtime the combos' draws give a line what its card says (its review, finding 4), and at a lead of 1–3 the moneyline and
//      the near handicaps stay with the card (its re-review, finding 2);
//   §9 the source: the figures written down with their counts, no request;
//   §10 its review: the note's words are 1.70.1's (finding 3), a bare "OT 0:00" with a lead priced as 1.70.2 prices it (finding 5 — that
//      check is 1.70.2's own prices: it fails on aaef49a, the build reviewed, and passes on 1.70.2), the level-score prices shared
//      across one draw's lines with the same answers (finding 6) — and, its re-review (finding 3), with the same answers when a read
//      brings new period rows under the box it had —, and the tip's foul game only for a live game of its own (finding 8).
//   node tests/v1703a_unit.js            (RP_FILE=<another copy of the script> runs it against that copy — every check not marked
//   "(guard)" fails on 5d23c56, 1.70.2 as merged, but §10's bare "OT 0:00" with a lead; every check of its review fails on aaef49a, the
//   build reviewed, but the level bare 0:00 one, which keeps what it did; the two of its re-review — §8's lead of 1–3 and §10's period
//   rows — fail on 30b4fd3; a name the copy lacks makes its checks fail, never the file stop)
'use strict';
process.env.TZ = 'UTC';
const fs = require('fs'), path = require('path');
const { load: load0, check, done } = require('./_script');
const FILE = process.env.RP_FILE || undefined;
const SRC = fs.readFileSync(FILE || path.join(__dirname, '..', 'real-predictor.user.js'), 'utf8');
const has = n => new RegExp(`(?:(?:function\\*?|const|let|var)\\s+${n}\\b|,\\s*${n}\\s*=)`).test(SRC);
const load = (names, store = {}, opts = {}) => load0(names.filter(n => has(n.replace(/^~/, ''))), store, { ...opts, ...(FILE ? { file: FILE } : {}) });
const T = (what, f) => { let r; try { r = f(); } catch (e) { return check(what, false, `threw: ${e && e.message}`); } check(what, !!r[0], r[1]); };
const r3 = x => (Number.isFinite(x) ? +x.toFixed(3) : x);
const OPT = { settings: { minConf: 60, totalsHigh: true, learn: true, open: true } };

const NAMES = ['cur', 'liveBase', 'trackPick', 'bpMem', 'sgpPrep', 'sgpScoreLayer', 'OT_HOOPS', 'OT_LVL', 'OT_LVL_FADE', 'otSd', 'otHoops', 'lvlEnd', 'otZMem'];
const S = load(NAMES, OPT);
const LG = { nba: [4, 12, 113], wnba: [4, 10, 82], ncaam: [2, 20, 72], ncaaw: [4, 10, 66] };
const ORD = ['', '1st', '2nd', '3rd', '4th'];
const DT = new Date(Date.now() - 2.2 * 3600e3).toISOString();
// a game: per — the period (P regulation's last, P+1 the first overtime); secs — its clock; end — "End …" at 0:00
const at = (sp, per, secs, a, h, o = {}, X = S) => {
  const P = o.P || LG[sp][0], pts = o.pts || LG[sp][2], pn = per > P ? (per === P + 1 ? 'OT' : `${per - P}OT`) : String(per);
  const g = { id: 24911, sport: sp, season: 2027, seasonType: 'regularseason', status: 'inprogress', isClosed: false, dateTime: DT, awayTeamId: 30, homeTeamId: 18,
    awayTeam: { id: 30, key: 'AWY', name: 'Aways' }, homeTeam: { id: 18, key: 'HOM', name: 'Homes' }, period: per, periodName: o.end ? `End ${per > P ? pn : ORD[per]}` : pn, timeRemainingMinutes: Math.floor(secs / 60), timeRemainingSeconds: secs % 60,
    awayTeamScore: a, homeTeamScore: h, homeInBonus: false, awayInBonus: false, awayTimeoutsLeft: 2, homeTimeoutsLeft: 2, display: { isClutchTime: false } };
  const lean = o.lean || 0, rec = { at: Date.now() - 3 * 3600e3, ver: 'test', kind: 'pre', sport: sp, label: 'AWY @ HOM', names: { a: ['AWY', 'Aways'], h: ['HOM', 'Homes'] }, frac: 1, fracRaw: 1, bar: 60, live: null,
    pred: { summary: 's', winner: { team: 'HOM', win_probability: 55, projected_score: 'x' }, projected_points: { away: pts - lean / 2, home: pts + lean / 2 }, team_picks: [], player_props: [], player_projections: [], poll_picks: [], period_points: [], team_stats: [], market_reads: [], key_factors: ['k'], risks: ['r'] } };
  try { X.bpMem.clear(); } catch { /* a build without it */ }
  Object.assign(X.cur, { sport: sp, key: `${sp}:24911`, gameId: 24911, watch: { sport: sp, id: 24911 }, game: g, gameAt: Date.now(), liveBox: [], boxAt: Date.now(), livePeriods: [], liveTeamBox: [], phase: 'done', preds: { pre: rec }, data: rec, finalBox: null });
  return { g, rec };
};
const pr = (sp, per, secs, a, h, t, o = {}, X = S) => { const { g, rec } = at(sp, per, secs, a, h, o, X); const st = X.trackPick(t, false, rec, g, [], o.tp || {}); return st && Number.isFinite(st.p) ? st.p : NaN; };
const SP = pk => ({ market: 'Spread', pick: pk, team: pk.slice(0, 3), counts: 'score' });
const TOT = pk => ({ market: 'Total Points', pick: pk, team: 'game', counts: 'score' });
const TTH = pk => ({ market: 'HOM Team Total Points', pick: pk, team: 'HOM', counts: 'score' });
const ML = s => ({ market: 'Moneyline', pick: s, team: s, counts: 'score' });
const wilson = (y, n, z = 1.96) => { const p = y / n, d = 1 + (z * z) / n, c = (p + (z * z) / (2 * n)) / d, w = (z * Math.sqrt((p * (1 - p)) / n + (z * z) / (4 * n * n))) / d; return [c - w, c + w]; };
const { gitShow, noHistory } = require('./_git'), OLDSRC = gitShow('5d23c56'), OLD = OLDSRC ? load0(['cur', 'trackPick', 'bpMem'], OPT, { src: OLDSRC }) : null; // (1.70.2 as merged)

// What ESPN's public scoreboards said of the games level after regulation (offline, once — the script's comment): games, and how many
// ended within 1, 2, 3, 5, 7 and 9 points; how many saw more than 9.5, 12.5, 15.5, 18.5, 20.5 and 25.5 points after regulation; how many
// saw a side score more than 4.5, 6.5, 8.5, 10.5 and 12.5 after it (both sides counted: out of twice the games — the home side's run
// a little higher, the away side's lower; at a level "End 4th" the panel has no home side in an overtime).
const MEAS = {
  nba: { n: 288, within: [38, 69, 107, 178, 249, 271], tot: [283, 277, 254, 216, 183, 96], tt: [547, 504, 428, 339, 249] },
  wnba: { n: 56, within: [5, 12, 17, 29, 38, 49], tot: [54, 53, 45, 39, 31, 12], tt: [99, 89, 76, 58, 41] },
  ncaam: { n: 1466, within: [174, 394, 646, 1025, 1254, 1387], tot: [1437, 1356, 1205, 989, 808, 487], tt: [2761, 2487, 2055, 1560, 1128] },
  ncaaw: { n: 1058, within: [98, 229, 407, 667, 868, 975], tot: [1022, 937, 790, 593, 463, 229], tt: [1926, 1650, 1306, 945, 637] },
};
const WX = [1, 2, 3, 5, 7, 9], TK = [9, 12, 15, 18, 20, 25], TTK = [4, 6, 8, 10, 12];

// ── §1 the measured figures ──
T('§1 OT_HOOPS is the measured figures — r (the overtime\'s points against the plain rate), m (the margin\'s variance from the clock, pooled), t / tm (the total\'s and a side\'s own; the WNBA\'s the NBA\'s)', () => {
  const want = { nba: { r: 0.91, m: 1.6, t: 0.72, tm: 0.7 }, wnba: { r: 0.97 * 165 / 174 /* (the remaster: the WNBA's average 174 and men's college's 150 — an overtime's points as measured) */, m: 1.6, t: 0.72, tm: 0.7 }, ncaam: { r: 1.14 * 145 / 150, m: 1.6, t: 0.96, tm: 0.84 }, ncaaw: { r: 1.1, m: 1.6, t: 0.98, tm: 1.06 } };
  return [JSON.stringify(S.OT_HOOPS) === JSON.stringify(want), S.OT_HOOPS]; });
T('…OT_LVL: the level end from the tip (T — 37 of 344 NBA and WNBA first overtimes, 379 of 2,524 college ones), the level score\'s own factor on regulation\'s LVL_END (f — from 1:00, regulation\'s own in the last 0:05, a straight line between: OT_LVL_FADE) and the ease from the tip (P), fitted on the overtimes\' own states; otHoops null for any other sport (its review, finding 1)', () => {
  const want = { nba: { T: 0.108, f: 0.6, P: 5 }, wnba: { T: 0.108, f: 0.6, P: 5 }, ncaam: { T: 0.15, f: 0.76, P: 0.75 }, ncaaw: { T: 0.15, f: 0.76, P: 0.75 } };
  const ok = JSON.stringify(S.OT_LVL) === JSON.stringify(want) && JSON.stringify(S.OT_LVL_FADE) === '[5,60]' && typeof S.otHoops === 'function';
  return [ok && ['nhl', 'nfl', 'ncaaf', 'soccer', 'mlb'].every(sp => S.otHoops(sp) === null) && S.otHoops('nba') === S.OT_HOOPS.nba, { OT_LVL: S.OT_LVL, fade: S.OT_LVL_FADE }]; });
{ // ESPN's play-by-play: the overtimes at level at each mark from 0:45 to 2:00 that ended level (the pros: the NBA and the WNBA; college: men's and women's)
  const LV = { pro: [[45, 11, 30], [50, 8, 30], [60, 6, 32], [75, 10, 34], [90, 4, 30], [105, 8, 33], [120, 6, 45]], col: [[45, 39, 113], [50, 35, 105], [60, 31, 100], [75, 31, 102], [90, 33, 103], [105, 25, 109], [120, 29, 117]] };
  // (its re-review, the nit: 1.70.2's lvlEnd has no overtime of its own — it reads regulation's level end there, which is inside both
  //  bands too. The pros' check also asks for the overtime's own to be nearer what held than regulation's (1.70.2: 27.5% against 22.6%),
  //  which 1.70.2 fails; college's regulation figure, 29.0% against 29.8%, is as near as the overtime's, so that one stays a guard)
  for (const [grp, sp] of [['pro', 'nba'], ['col', 'ncaam']]) T(`${grp === 'col' ? '(guard) ' : ''}§1 an overtime at level from 0:45 to 2:00 ends level about as often as ${grp === 'pro' ? 'the NBA\'s and the WNBA\'s' : 'college\'s'} did — the level end lvlEnd says there, weighted as the marks were seen, inside the measured band (${grp === 'pro' ? '53 of 234' : '223 of 749'}; aaef49a said ${grp === 'pro' ? '34%' : '35%'} — its review, finding 1)${grp === 'pro' ? ', and nearer what held than regulation\'s own level end at those marks (1.70.2, which read regulation\'s there: 27.5%)' : ''}`, () => {
    if (typeof S.lvlEnd !== 'function') return [false, 'no lvlEnd'];
    let n = 0, k = 0, m = 0, mR = 0; for (const [s, kk, nn] of LV[grp]) { n += nn; k += kk; m += nn * S.lvlEnd(sp, 0, s, 0, true); mR += nn * S.lvlEnd(sp, 0, s, 0, false); } const [lo, hi] = wilson(k, n), v = m / n, vR = mR / n, y = k / n;
    return [v >= lo && v <= hi && (grp === 'col' || Math.abs(v - y) < Math.abs(vR - y)), { said: r3(v), held: r3(y), band: [r3(lo), r3(hi)], 'regulation\'s own': r3(vR) }]; });
}
T('…otSd: an NBA overtime\'s margin spread from its tip √(144 × 5/48 × 1.6 + the foul game\'s 5.29) = 5.41 (1.70.2: 3.87, no foul game at "End 4th")', () => {
  const v = typeof S.otSd === 'function' ? S.otSd('nba', 'mar') : NaN; return [Math.abs(v - 5.41) < 0.02 && S.otSd('nhl', 'mar') === null, r3(v)]; });

// ── §2 "End 4th" level against the measured ──
for (const sp of ['nba', 'ncaam', 'ncaaw']) {
  const P = LG[sp][0], M = MEAS[sp];
  T(`§2 ${sp} "End ${ORD[P]}" level: the side +1.5 to +9.5 (either side) within 4 points of what ${M.n} such games did (1.70.2: NBA +3.5 81.7% against 68.6%)`, () => {
    const bad = [], got = []; WX.forEach((x, i) => { const m = 0.5 + (0.5 * M.within[i]) / M.n; for (const s of ['HOM', 'AWY']) { const p = pr(sp, P, 0, 100, 100, SP(`${s} +${x + 0.5}`), { end: 1 }); if (s === 'HOM') got.push(`+${x + 0.5} ${r3(p)}/${r3(m)}`); if (!(Math.abs(p - m) <= 0.04)) bad.push([s, x + 0.5, r3(p), r3(m)]); } });
    return [!bad.length, bad.length ? bad.slice(0, 6) : got]; });
  T(`…its Over the level total + 9.5 to + 25.5 and a side's own Over + 4.5 to + 12.5 within 4 points of the measured (1.70.2: men's college + 15.5 66.9% against 82.2%)`, () => {
    const bad = [], got = [];
    TK.forEach((k, i) => { const p = pr(sp, P, 0, 100, 100, TOT(`Over ${200 + k + 0.5}`), { end: 1 }), m = M.tot[i] / M.n; got.push(`+${k}.5 ${r3(p)}/${r3(m)}`); if (!(Math.abs(p - m) <= 0.04)) bad.push(['tot', k + 0.5, r3(p), r3(m)]); });
    TTK.forEach((k, i) => { const p = pr(sp, P, 0, 100, 100, TTH(`HOM Over ${100 + k + 0.5}`), { end: 1 }), m = M.tt[i] / (2 * M.n); if (!(Math.abs(p - m) <= 0.04)) bad.push(['HOM', k + 0.5, r3(p), r3(m)]); });
    return [!bad.length, bad.length ? bad.slice(0, 6) : got]; });
}
T('§2 the WNBA (56 games, its margin\'s figure pooled with the other leagues\'): nearer the measured than 1.70.2 at every line +1.5 to +9.5', () => {
  if (!OLD) return [false, 'no 5d23c56'];
  const M = MEAS.wnba, bad = []; WX.forEach((x, i) => { const m = 0.5 + (0.5 * M.within[i]) / M.n, p = pr('wnba', 4, 0, 80, 80, SP(`HOM +${x + 0.5}`), { end: 1 }), q = pr('wnba', 4, 0, 80, 80, SP(`HOM +${x + 0.5}`), { end: 1 }, OLD); if (!(Math.abs(p - m) < Math.abs(q - m))) bad.push([x + 0.5, r3(p), r3(q), r3(m)]); });
  return [!bad.length, bad]; });
if (!OLD) noHistory(check, '5d23c56', '§2 the WNBA against 1.70.2');
T('(guard) §2 the moneyline at "End 4th" level is an even chance — every league, the reading even and HOM by 12', () => {
  const bad = []; for (const sp of Object.keys(LG)) for (const lean of [0, 12]) { const p = pr(sp, LG[sp][0], 0, 100, 100, ML('HOM'), { end: 1, lean }); if (!(Math.abs(p - 0.5) < 1e-6)) bad.push([sp, lean, p]); }
  return [!bad.length, bad]; });

// ── §3 one price across the tip ──
const tipLines = B => [ML('HOM'), ML('AWY'), ...[0.5, 1.5, 2.5, 3.5, 4.5, 5.5, 7.5, 9.5].flatMap(x => [SP(`HOM +${x}`), SP(`AWY +${x}`), SP(`HOM -${x}`)]),
  ...[3, 6, 9, 12, 15, 18, 21, 24, 27, 30].flatMap(k => [TOT(`Over ${2 * B + k + 0.5}`), TOT(`Under ${2 * B + k + 0.5}`)]), ...[4, 8, 12].map(k => TTH(`HOM Over ${B + k + 0.5}`))];
T('§3 "End 4th" level is priced as the overtime\'s tip: every line within half a point of its price at 5:00 of the overtime, level — every league (1.70.2: NBA +3.5 81.7% → 78.1%)', () => {
  const bad = []; let n = 0; for (const sp of Object.keys(LG)) { const P = LG[sp][0], B = 100; for (const t of tipLines(B)) { const e = pr(sp, P, 0, B, B, t, { end: 1 }), o = pr(sp, P + 1, 300, B, B, t); n++; if (!(Math.abs(e - o) < 0.005)) bad.push([sp, t.pick, r3(e), r3(o)]); } }
  return [!bad.length && n > 150, { n, bad: bad.slice(0, 6) }]; });
T('…and "End OT" level the next overtime\'s tip, the same way', () => {
  const bad = []; for (const sp of Object.keys(LG)) { const P = LG[sp][0], B = 110; for (const t of tipLines(B)) { const e = pr(sp, P + 1, 0, B, B, t, { end: 1 }), o = pr(sp, P + 2, 300, B, B, t); if (!(Math.abs(e - o) < 0.005)) bad.push([sp, t.pick, r3(e), r3(o)]); } }
  return [!bad.length, bad.slice(0, 6)]; });
T('(guard) …the same with the foul game muted (a reading\'s own moment: noNote) — "End 4th" level the tip\'s price there too', () => {
  const bad = []; for (const sp of Object.keys(LG)) { const P = LG[sp][0], B = 100; for (const t of tipLines(B)) { const e = pr(sp, P, 0, B, B, t, { end: 1, tp: { noNote: true } }), o = pr(sp, P + 1, 300, B, B, t, { tp: { noNote: true } }); if (!(Math.abs(e - o) < 0.005)) bad.push([sp, t.pick, r3(e), r3(o)]); } }
  return [!bad.length, bad.slice(0, 6)]; });
T('§3 no line steps over a point a second from 5:00 to 0:10 of an overtime — a lead of 0–3, the moneyline, "HOM +3.5", "AWY +1.5" and an Under near on track, every league (1.70.2: level "AWY +1.5" 82.0% → 83.2% at 0:11 → 0:10)', () => {
  const bad = []; for (const sp of Object.keys(LG)) { const P = LG[sp][0], B = 100;
    for (let M = 0; M <= 3; M++) for (const t of [ML('HOM'), SP('HOM +3.5'), SP('AWY +1.5'), TOT(`Under ${2 * B + 2 * M + 10.5}`)]) { let prev = null; for (let s = 300; s >= 10; s--) { const p = pr(sp, P + 1, s, B, B + M, t); if (prev != null && Math.abs(p - prev) > 0.01) bad.push([sp, M, t.pick, `${s + 1}→${s}`, r3(prev), r3(p)]); prev = p; } } }
  return [!bad.length, bad.slice(0, 6)]; });

// ── §4 an overtime's own level end ──
{ // in a level overtime with s left, "HOM +3.5" is one mixture: its price where it doesn't end level, the next tip's where it does
  const OTM = { 5: [132, 196], 10: [107, 177] }; // (ESPN's play-by-play: level overtimes at 0:05 / 0:10 that ended level)
  T('§4 the level end an overtime\'s prices imply at 0:05 and 0:10, level — 1 − ("HOM +3.5" now) over 1 − (its price at "End OT"), the regulation part taken as won — inside the measured band (132 of 196, 107 of 177); NBA and men\'s college (1.70.2: +3.5 99.9% — none)', () => {
    const bad = [], got = []; for (const sp of ['nba', 'ncaam']) { const P = LG[sp][0], e = pr(sp, P + 1, 0, 100, 100, SP('HOM +3.5'), { end: 1 });
      for (const s of [5, 10]) { const p = pr(sp, P + 1, s, 100, 100, SP('HOM +3.5')), lv = (1 - p) / (1 - e), [lo, hi] = wilson(...OTM[s]); got.push([sp, s, r3(lv)]); if (!(lv >= lo && lv <= hi)) bad.push([sp, s, r3(lv), [r3(lo), r3(hi)]]); } }
    return [!bad.length, bad.length ? bad : got]; });
}

// ── §5 the moneyline ──
T('(guard) §5 the moneyline at level is an even chance at every second of an overtime — every league', () => {
  const bad = []; for (const sp of Object.keys(LG)) for (const s of [300, 240, 150, 120, 91, 60, 30, 10, 5, 2]) { const p = pr(sp, LG[sp][0] + 1, s, 100, 100, ML('HOM')); if (!(Math.abs(p - 0.5) < 1e-6)) bad.push([sp, s, p]); }
  return [!bad.length, bad]; });
T('(guard) §5 the leader\'s chance never falls as an overtime\'s clock runs — leads 1–5, either side ahead, 5:00 to 0:01 — and a basket never lowers the scorer\'s, leads 0–5 — every league', () => {
  const bad = []; for (const sp of Object.keys(LG)) { const per = LG[sp][0] + 1;
    for (let M = 1; M <= 5; M++) for (const hl of [1, 0]) { let prev = -1; for (let s = 300; s >= 1; s -= s > 60 ? 5 : 1) { const p = hl ? pr(sp, per, s, 100, 100 + M, ML('HOM')) : pr(sp, per, s, 100 + M, 100, ML('AWY')); if (!(p >= prev - 1e-9)) { bad.push(['clock', sp, M, hl, s, r3(prev), r3(p)]); break; } prev = p; } }
    for (const s of [300, 180, 120, 60, 30, 10, 5, 2]) for (let M = 0; M <= 5; M++) { const p0 = pr(sp, per, s, 100, 100 + M, ML('HOM')); for (const d of [1, 2, 3]) { const p1 = pr(sp, per, s, 100, 100 + M + d, ML('HOM')); if (p1 < p0 - 1e-9) bad.push(['basket', sp, s, M, d, r3(p0), r3(p1)]); } } }
  return [!bad.length, bad.slice(0, 6)]; });

// ── §6 an overtime's last 0:30 takes regulation's measured level end ──
T('§6 in an overtime\'s last seconds its level end is regulation\'s (LVL_END, measured the same — its own from 1:00, a straight line from 0:05): the level end its prices imply at level — 1 − ("HOM +3.5" now) over 1 − (its price at the period\'s end) — regulation\'s at the same clock (0:02, 0:05, 0:10 — where nearly every end that isn\'t level wins "+3.5") within 0.02, every league; so what a point does to a handicap or an Over there is what it does in regulation since 1.70.1 (1.70.2: none in an overtime)', () => {
  const bad = [], got = []; for (const sp of Object.keys(LG)) { const P = LG[sp][0], eR = pr(sp, P, 0, 100, 100, SP('HOM +3.5'), { end: 1 }), eO = pr(sp, P + 1, 0, 100, 100, SP('HOM +3.5'), { end: 1 });
    for (const s of [2, 5, 10]) { const r = (1 - pr(sp, P, s, 100, 100, SP('HOM +3.5'))) / (1 - eR), o = (1 - pr(sp, P + 1, s, 100, 100, SP('HOM +3.5'))) / (1 - eO); got.push([sp, s, r3(o), r3(r)]); if (!(Math.abs(o - r) <= 0.02)) bad.push([sp, s, r3(o), r3(r)]); } }
  return [!bad.length, bad.length ? bad.slice(0, 6) : got.slice(0, 4)]; });

// ── §7 late regulation follows; other sports untouched ──
T('§7 NBA level, 0:05 left in regulation: "BOS +3.5" 79%–84% (such games held about that, by the measured level end and the overtime\'s own margin; 1.70.2: 87.5%)', () => {
  const p = pr('nba', 4, 5, 106, 106, SP('AWY +3.5')); return [p >= 0.79 && p <= 0.84, r3(p)]; });
T('(guard) §7 …and still one mixture: 1 − (the level end) × (1 − its price at "End 4th") — every league', () => {
  const OTQ = { market: 'Will the game go to overtime?', pick: 'Yes', team: 'game', counts: 'score' }, bad = [];
  for (const sp of Object.keys(LG)) { const P = LG[sp][0], p = pr(sp, P, 5, 100, 100, SP('AWY +3.5')), q = pr(sp, P, 5, 100, 100, OTQ), e = pr(sp, P, 0, 100, 100, SP('AWY +3.5'), { end: 1 }); if (!(Math.abs(p - (1 - q * (1 - e))) < 0.01)) bad.push([sp, r3(p), r3(q), r3(e)]); }
  return [!bad.length, bad]; });
if (!OLD) noHistory(check, '5d23c56', '§7 other sports against 1.70.2');
T('(guard) §7 other sports\' overtimes are their own: the NHL\'s "End 3rd" level and 3:00 of its overtime, the NFL\'s "End 4th" level and men\'s college football\'s — 1.70.2\'s prices to the last digit', () => {
  if (!OLD) return [true, 'no 5d23c56'];
  const bad = []; const cases = [['nhl', 3, 0, 3, 3, 1, [ML('HOM'), SP('HOM +1.5'), TOT('Over 6.5'), TOT('Under 7.5')]], ['nhl', 4, 180, 3, 3, 0, [ML('HOM'), TOT('Over 6.5')]], ...(has('GRID_CLK') ? [] : [['nfl', 4, 0, 20, 20, 1, [ML('HOM'), SP('HOM +2.5'), TOT('Over 43.5')]]]) /* (football's own clock: the NFL's points are its drives' too — tests/football_clock_unit.js) */, ...(has('GRID_Q') ? [] : [['ncaaf', 4, 0, 24, 24, 1, [ML('HOM'), SP('HOM +3.5'), TOT('Over 55.5')]]])]; // (1.70.8 cfb: college football's points are its drives' — GRID_Q — so its "End 4th" level prices move by design; tests/v1708_cfb_unit.js B8 pins 1.70.8's own at 24-24, and the NFL's here stay 1.70.2's)
  for (const [sp, per, s, a, h, end, ts] of cases) for (const t of ts) { const o = { end, P: sp === 'nhl' ? 3 : 4, pts: sp === 'nhl' ? 3 : 24 }, p = pr(sp, per, s, a, h, t, o), q = pr(sp, per, s, a, h, t, o, OLD); if (!(p === q || (Number.isNaN(p) && Number.isNaN(q)))) bad.push([sp, per, s, t.pick, p, q]); }
  return [!bad.length, bad]; });

// ── §8 the combos ──
{
  const { g, rec } = at('nba', 4, 0, 100, 100, { end: 1 }), prep = (() => { try { return S.sgpPrep(rec, { recNow: rec, gameNow: g, data: {}, liveG: true }); } catch { return null; } })();
  T('§8 the combos\' base carries the overtime\'s measured figures (base.otH: r, m, t and the tip\'s foul-game variance) — NBA "End 4th" level', () => {
    const o = prep && prep.base && prep.base.otH; return [!!o && o.r === 0.91 && o.m === 1.6 && o.t === 0.72 && o.vm > 5 && o.vm < 5.6, o || (prep && prep.base)]; });
  T('§8 …and its draws end within 3 points about as often as such games did — 37% (107 of 288), within 0.08 — and as the tracker\'s "HOM +3.5" says, within 0.04 (1.70.2: 63%)', () => {
    if (!prep || typeof S.sgpScoreLayer !== 'function') return [false, 'no sgpPrep / sgpScoreLayer'];
    const L = S.sgpScoreLayer({ prep, sport: 'nba', seed: 12345, nrm: new Map() }), N = L.fin[0].length; let w = 0; for (let i = 0; i < N; i++) if (Math.abs(L.fin[0][i] - L.fin[1][i]) <= 3.5) w++;
    const q = w / N, tr = 2 * pr('nba', 4, 0, 100, 100, SP('HOM +3.5'), { end: 1 }) - 1; return [Math.abs(q - 107 / 288) <= 0.08 && Math.abs(q - tr) <= 0.04, { draws: r3(q), tracker: r3(tr), measured: r3(107 / 288) }]; });
}

// ── §8 (its review, finding 4) the combos agree with the card late in a close game ──
{
  const cov = (L, pk) => { const N = L.fin[0].length; let w = 0; for (let i = 0; i < N; i++) { const a = L.fin[0][i], h = L.fin[1][i]; if (pk.k === 'sp' ? h - a + pk.x > 0 : a + h > pk.x) w++; } return w / N; };
  T('§8 the combos\' draws agree with the card within 2 points late in a close game — regulation\'s 0:20 and 0:05 level, an overtime\'s 0:20 and 0:05 level and 0:20 up 1: "HOM +3.5", "HOM −1.5", the Over at the score + 4.5 and + 10.5 — the NBA and men\'s college (aaef49a: NBA 0:05 level "HOM +3.5" card 81.0%, combos 90.3% — its review, finding 4: the level end\'s share is lvlEnd\'s own in the draws too)', () => {
    if (typeof S.sgpScoreLayer !== 'function') return [false, 'no sgpScoreLayer'];
    const bad = [], got = []; for (const sp of ['nba', 'ncaam']) { const P = LG[sp][0];
      for (const [lbl, per, secs, a, h] of [['reg 0:20 level', P, 20, 100, 100], ['reg 0:05 level', P, 5, 100, 100], ['OT 0:20 level', P + 1, 20, 100, 100], ['OT 0:05 level', P + 1, 5, 100, 100], ['OT 0:20 up 1', P + 1, 20, 100, 101]]) {
        const { g, rec } = at(sp, per, secs, a, h); let prep = null; try { prep = S.sgpPrep(rec, { recNow: rec, gameNow: g, data: {}, liveG: true }); } catch { prep = null; } if (!prep) { bad.push([sp, lbl, 'no prep']); continue; }
        const L = S.sgpScoreLayer({ prep, sport: sp, seed: 777, nrm: new Map() });
        for (const [t, pk] of [[SP('HOM +3.5'), { k: 'sp', x: 3.5 }], [SP('HOM -1.5'), { k: 'sp', x: -1.5 }], [TOT(`Over ${a + h + 4.5}`), { k: 'tot', x: a + h + 4.5 }], [TOT(`Over ${a + h + 10.5}`), { k: 'tot', x: a + h + 10.5 }]]) {
          const c = pr(sp, per, secs, a, h, t), d = cov(L, pk); if (sp === 'nba' && /0:05 level/.test(lbl) && t.pick === 'HOM +3.5') got.push([lbl, r3(c), r3(d)]); if (!(Math.abs(c - d) <= 0.02)) bad.push([sp, lbl, t.pick, r3(c), r3(d)]); } } }
    return [!bad.length, bad.length ? bad.slice(0, 6) : got]; });  // (its re-review, finding 2: made level at random, the draws moved the moneyline and the near handicaps off the card at a lead of 1–3 —
  //  the card prices those with the normal's own level end but in a handicap's last 0:30 —; now the draws made level are the overtime's
  //  own margins outside that 0:30, and inside it LVL_SG_B of them from each side alike, the rest at random)
  T('§8 …and at a lead of 1–3 the moneyline and the near handicaps stay with the card, within 2.5 points: women\'s college up 2 at 0:40, the moneyline (30b4fd3: card 87.2%, combos 82.8%); NBA up 2 at 0:20 (83.5% / 79.9%) and up 1 at 0:05 (81.2% / 85.1%), the moneyline; women\'s college up 3 at 1:30, "HOM −1.5" (81.3% / 77.7%); an NBA overtime up 2 at 0:20, the moneyline (82.0% / 78.6%) — and the totals keep the measured level end\'s points: NBA level at 0:20, the Over at the score + 4.5, within a point (68.7%) (its re-review, finding 2)', () => {
    if (typeof S.sgpScoreLayer !== 'function') return [false, 'no sgpScoreLayer'];
    const bad = [], got = []; for (const [sp, lbl, per, secs, a, h, t, pk, tol] of [['ncaaw', 'reg 0:40 up 2', 4, 40, 100, 102, ML('HOM'), { k: 'sp', x: -0.5 }, 0.025], ['nba', 'reg 0:20 up 2', 4, 20, 100, 102, ML('HOM'), { k: 'sp', x: -0.5 }, 0.025], ['nba', 'reg 0:05 up 1', 4, 5, 100, 101, ML('HOM'), { k: 'sp', x: -0.5 }, 0.025],
      ['ncaaw', 'reg 1:30 up 3', 4, 90, 100, 103, SP('HOM -1.5'), { k: 'sp', x: -1.5 }, 0.025], ['nba', 'OT 0:20 up 2', 5, 20, 100, 102, ML('HOM'), { k: 'sp', x: -0.5 }, 0.025], ['nba', 'reg 0:20 level', 4, 20, 100, 100, TOT('Over 204.5'), { k: 'tot', x: 204.5 }, 0.01]]) {
      const { g, rec } = at(sp, per, secs, a, h); let prep = null; try { prep = S.sgpPrep(rec, { recNow: rec, gameNow: g, data: {}, liveG: true }); } catch { prep = null; } if (!prep) { bad.push([sp, lbl, 'no prep']); continue; }
      const d = [777, 778].map(seed => cov(S.sgpScoreLayer({ prep, sport: sp, seed, nrm: new Map() }), pk)).reduce((x, y) => x + y, 0) / 2, c = pr(sp, per, secs, a, h, t); got.push([sp, lbl, t.pick, r3(c), r3(d)]); if (!(Math.abs(c - d) <= tol)) bad.push([sp, lbl, t.pick, r3(c), r3(d)]); }
    return [!bad.length, bad.length ? bad : got]; });
}

// ── §10 its review's other findings ──
T('§10 the note an overtime\'s level end adds to a line is 1.70.1\'s own words, " · overtime if it ends level" — in an overtime as in regulation — so no new wording reaches Claude (run()\'s moved / held lines) or the problem log (aaef49a: " · another overtime if it ends level" — its review, finding 3)', () => {
  const bad = [], got = []; for (const sp of ['nba', 'ncaam']) { const P = LG[sp][0];
    for (const [per, secs, a, h, t] of [[P + 1, 20, 100, 100, SP('HOM +3.5')], [P + 1, 10, 100, 101, TOT('Over 205.5')], [P, 20, 100, 100, SP('HOM +3.5')], [P + 1, 0, 100, 100, SP('HOM +1.5')]]) {
      const { g, rec } = at(sp, per, secs, a, h), st = S.trackPick(t, false, rec, g, []), x = String(st && st.txt); got.push(x.slice(-30)); if (!/ · overtime if it ends level$/.test(x) || /another overtime/.test(x)) bad.push([sp, per, secs, t.pick, x]); } }
  return [!bad.length && !/another overtime if it ends level/.test(SRC), bad.length ? bad.slice(0, 4) : got.slice(0, 2)]; });
if (!OLD) noHistory(check, '5d23c56', '§10 a bare overtime 0:00 with a lead against 1.70.2');
T('§10 an overtime\'s bare 0:00 with a lead (before Real says "End OT") prices no level end — 1.70.2\'s prices to the last digit, a lead of 1–3 either way, the moneyline, ±1.5, ±3.5 and an Over — every league (aaef49a: NBA up 2, the moneyline 95.6%, "HOM −1.5" 83.8% — its review, finding 5)', () => {
  if (!OLD) return [false, 'no 5d23c56'];
  const bad = []; let n = 0; for (const sp of Object.keys(LG)) { const per = LG[sp][0] + 1;
    for (const [a, h] of [[100, 101], [100, 102], [100, 103], [101, 100], [102, 100], [103, 100]]) for (const t of [ML('HOM'), ML('AWY'), SP('HOM +1.5'), SP('HOM -1.5'), SP('AWY +3.5'), SP('AWY -3.5'), TOT(`Over ${a + h + 2.5}`)]) {
      const p = pr(sp, per, 0, a, h, t), q = pr(sp, per, 0, a, h, t, {}, OLD); n++; if (!(p === q || Math.abs(p - q) < 1e-4 /* (the last instant at the league's own average) */ || (Number.isNaN(p) && Number.isNaN(q)))) bad.push([sp, a, h, t.pick, r3(p), r3(q)]); } }
  return [!bad.length && n > 100, bad.slice(0, 6)]; });
T('§10 …and level at a bare 0:00 still prices the overtime it brings, as aaef49a did: NBA "HOM +1.5" 63.3% (1.70.2: 100%)', () => {
  const p = pr('nba', 5, 0, 100, 100, SP('HOM +1.5')); return [Math.abs(p - 0.633) < 0.003, r3(p)]; });
{
  const S2 = (() => { const k = 'OTZ_MS = 20000'; if (!SRC.includes(k)) return null; try { return load0(['cur', 'trackPick', 'bpMem'], OPT, { src: SRC.replace(k, 'OTZ_MS = -1') }); } catch { return null; } })();
  T('§10 an overtime\'s level-score prices are kept across the lines and the draws of one game (otZMem — its review, finding 6) and change nothing: one reading, a game run from 2:00 of an overtime to 0:01, its score moving, 30 lines a draw — every price the same to its last digit as with nothing kept; a draw a second later at the same score asks for nothing new in 3 of 4 draws, and never for more than a fifth of what is kept', () => {
    if (!S2) return [false, 'no OTZ_MS = 20000 to switch off'];
    const lines = B => [ML('HOM'), ...[0.5, 1.5, 2.5, 3.5, 5.5, 7.5].flatMap(x => [SP(`HOM +${x}`), SP(`HOM -${x}`), SP(`AWY +${x}`)]), ...[2, 4, 6, 9, 12].flatMap(k => [TOT(`Over ${B + k + 0.5}`), TOT(`Under ${B + k + 0.5}`)]), TTH('HOM Over 104.5')];
    const kept = () => (S.otZMem instanceof Map ? [...S.otZMem.values()].reduce((x, e) => x + (e.m ? e.m.size : 0), 0) : 0);
    const BX = new Map(), draw = (X, sp, per, s, a, h, rec0) => { const { g } = at(sp, per, s, a, h, {}, X); X.cur.preds = { pre: rec0 }; X.cur.data = rec0; if (!BX.has(X)) BX.set(X, { b: [], p: [], t: [] }); const q = BX.get(X); Object.assign(X.cur, { liveBox: q.b, livePeriods: q.p, liveTeamBox: q.t }); return lines(a + h).map(t => { const st = X.trackPick(t, false, rec0, g, X.cur.liveBox); return st && Number.isFinite(st.p) ? st.p : NaN; }); }; // (the box, Real's period rows and the team box as Real's read put them there: one array each until the next read — 1.70.3 (A)'s re-review keys the memo by each)
    const bad = [], reuse = []; let n = 0; for (const sp of ['nba', 'ncaam']) { const per = LG[sp][0] + 1, r1 = at(sp, per, 120, 100, 100).rec, r2 = at(sp, per, 120, 100, 100, {}, S2).rec; let a = 100, h = 100;
      for (let s = 120; s >= 1; s -= 7) { if (s % 3 === 0) h += 2; else if (s % 5 === 0) a += 2; else if (s % 7 === 0) a += 1;
        const P = draw(S, sp, per, s, a, h, r1), Q = draw(S2, sp, per, s, a, h, r2); P.forEach((p, i) => { n++; if (!(p === Q[i] || (Number.isNaN(p) && Number.isNaN(Q[i])))) bad.push([sp, s, a, h, i, p, Q[i]]); });
        if (s > 1) { const k0 = kept(); draw(S, sp, per, s - 1, a, h, r1); reuse.push([k0, kept() - k0]); } } }
    const none = reuse.filter(([k0, d]) => k0 > 0 && d === 0).length, few = reuse.every(([k0, d]) => k0 > 0 && d <= k0 / 5); // (a second on, the likeliest level scores can move a point: a few new calls then)
    return [!bad.length && n > 500 && reuse.length > 10 && none >= 0.75 * reuse.length && few, bad.length ? bad.slice(0, 4) : { n, 'draws a second on with nothing new': `${none} of ${reuse.length}`, few }]; });
  T('§10 …and a read that brings Real\'s period rows under the box object it had prices with them: 1:00 of an overtime, level 100-100, the same box and team box, the rows alone changed — 25-22, 24-26, 25-25, 26-27 ↔ 30-20, 30-20, 20-30, 20-30 — "2nd Half Spread HOM +2.5" and "2nd Half Total Points Over 104.5" the same to the last digit as with nothing kept, NBA and women\'s college (its re-review, finding 3: 30b4fd3 kept the first rows\' level-end price — NBA "2nd Half Spread HOM +2.5" 97.15% where 99.99998% is its price); the box\'s moment (cur.boxMom) put with the rows and taken away again changes nothing either (a guard: in an overtime no price here reads it)', () => {
    if (!S2) return [false, 'no OTZ_MS = 20000 to switch off'];
    const rows1 = [[25, 22], [24, 26], [25, 25], [26, 27]], rows2 = [[30, 20], [30, 20], [20, 30], [20, 30]], R = x => x.map(([a, h], i) => ({ label: ORD[i + 1], awayTeamScore: a, homeTeamScore: h }));
    const L = [{ market: '2nd Half Spread', pick: 'HOM +2.5', team: 'HOM', counts: 'score' }, { market: '2nd Half Total Points', pick: 'Over 104.5', team: 'game', counts: 'score' }];
    const bad = [], got = []; let n = 0;
    for (const sp of ['nba', 'ncaaw']) { const per = LG[sp][0] + 1, K = [S, S2].map(X => ({ X, rec: at(sp, per, 60, 100, 100, {}, X).rec, b: [], t: [], r1: R(rows1), r2: R(rows2) }));
      for (const [w, mom] of [['r1', 0], ['r2', 0], ['r1', 0], ['r2', 1], ['r2', 0], ['r1', 1]]) { const P = K.map(k => { const { g } = at(sp, per, 60, 100, 100, {}, k.X), wh = JSON.stringify([per, 'OT', 1, 0, null, null, null, 'inprogress', '100-100']);
          Object.assign(k.X.cur, { preds: { pre: k.rec }, data: k.rec, liveBox: k.b, liveTeamBox: k.t, livePeriods: k[w], boxMom: mom ? { at: k.X.cur.boxAt, key: k.X.cur.key, where: wh, rows: { per: k[w], where: wh } } : null });
          return L.map(t => { const st = k.X.trackPick(t, false, k.rec, g, k.b); return st && Number.isFinite(st.p) ? st.p : NaN; }); });
        P[0].forEach((p, i) => { n++; got.push(r3(p)); if (!(p === P[1][i] || (Number.isNaN(p) && Number.isNaN(P[1][i])))) bad.push([sp, w, mom ? 'with the box\'s moment' : 'rows', L[i].pick, p, P[1][i]]); }); } }
    for (const X of [S, S2]) X.cur.boxMom = null;
    return [!bad.length && n === 24, bad.length ? bad.slice(0, 4) : got.slice(0, 6)]; });
}
T('§10 "End 4th" level prices the tip\'s foul game only for a game of its own — never a made-up one (scalpPlan\'s, a stop point\'s without its moment): foulGOwn, as foulGCut has it (its review, finding 8)', () => {
  const { g, rec } = at('nba', 4, 0, 100, 100, { end: 1 }), B1 = S.liveBase(rec, g), B2 = S.liveBase(rec, { ...g, madeUp: true });
  return [!!(B1 && B1.vx) && !!B2 && !B2.vx, { own: B1 && B1.vx, madeUp: B2 && B2.vx }]; });

// ── §9 the source ──
T('§9 the figures are written down as constants with their counts, and ask no one: no request, nothing stored, nothing sent', () => {
  const i = SRC.indexOf('/* 1.70.3 (A) — basketball\'s overtime priced as measured'), j = SRC.indexOf('/** The chance regulation ends level now, as the tracker\'s otMix takes it'), blk = i >= 0 && j > i ? SRC.slice(i, j) : '';
  return [blk.length > 2500 && /const OT_HOOPS = \{/.test(blk) && /const OT_LVL = \{/.test(blk) && /Measured offline, once/.test(blk) && /5,695 games, 288/.test(blk) && /1,466/.test(blk) && /1,058/.test(blk) && /37 of 344/.test(blk) && /379 of 2,524/.test(blk) && /380 of the NBA and the WNBA, 899 of college/.test(blk)
    && !/realGet|GM_setValue|GM_xmlhttpRequest|askClaude|edgeSend|\bnote\(|noteOnce\(|\bgs\(|fetch\(/.test(blk), blk.length]; });

done();
