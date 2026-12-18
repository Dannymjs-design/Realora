// 1.70.1 (a) — a 1.70.0 defect: basketball's level end late in a close game. 1.70.0's foul game widened the margin's normal by its own
// extra variance (vx), and the chance regulation ends level, read off that normal, fell with it — NBA 106-106 at 0:05: "Under 225.5"
// 67% where such games went to overtime about 2 times in 3. 1.70.1 measures that chance (offline, once: ESPN's public play-by-play,
// written down as constants — LVL_END) at a lead of 0–3 inside 1:30, eased into the normal by 2:00, and prices it as one mixture in otMix
// (the written lines), the Overtime question, the Spread tile's overtime chance (otcOf) and the band's level test (lvlNoBand); the
// moneyline isn't the mixture (taken so, the leader's chance fell as the clock ran). Round 5 of its review: a written line (a handicap)
// takes the mixture in the last 0:30 only, eased out to its own normal sum by 0:35 (measured worse from there); the moneyline at a lead of
// 1–3 is held to 1 − ½ × the most the measured level end reaches up to the time left (the Winner tile said NBA up 2 at 0:05 95.8% beside
// an overtime chance of 22%; measured, 89.5%). The checks:
//   §1 lvlEnd itself: its knots, the normal outside them, continuous at 1:30 and 2:00;
//   §2 the measured figures: the Overtime question at a lead of 0–3 with 0:05, 0:10 and 0:20 left inside the 95% bands of the measured
//      level ends (every league); the two figures of the defect (Under 225.5 at 106-106, BOS +3.5), each one mixture;
//   §3 one chance for one thing: otcOf the Overtime question's; the moneyline at level an even chance;
//   §4 smooth: no step in a level game's Under as a level score is crossed (the unrounded level scores), nothing jumps at 1:30 or 2:00;
//   §5 the leader's chance never falls as the clock runs, a basket never lowers the scorer's (guards);
//   §6 the source: the table and its counts written as constants, no request;
//   §7 (round 5) a written line's mixture in the last 0:30 only, eased out by 0:35; the moneyline held under the level end — its
//      figures, never above 1 − P(overtime)/2 by more than 2.5 points, and smooth.
//   node tests/v1701a_unit.js            (RP_FILE=<another copy of the script> runs it against that copy — every check not marked
//   "(guard)" fails on 161a0de, 1.70.0 as merged; a name the copy lacks makes its checks fail, never the file stop)
'use strict';
process.env.TZ = 'UTC';
const fs = require('fs'), path = require('path');
const { load: load0, check, done } = require('./_script');
const FILE = process.env.RP_FILE || undefined;
const SRC = fs.readFileSync(FILE || path.join(__dirname, '..', 'real-predictor.user.js'), 'utf8');
const has = n => new RegExp(`(?:function\\*?|const|let|var)\\s+${n}\\b`).test(SRC);
const load = (names, store = {}, opts = {}) => load0(names.filter(n => has(n.replace(/^~/, ''))), store, { ...opts, ...(FILE ? { file: FILE } : {}) });
const T = (what, f) => { let r; try { r = f(); } catch (e) { return check(what, false, `threw: ${e && e.message}`); } check(what, !!r[0], r[1]); };
const r3 = x => (Number.isFinite(x) ? +x.toFixed(3) : x);

const S = load(['cur', 'liveBase', 'trackPick', 'otcOf', 'lvlEnd', 'LVL_END', 'LVL_END_K', 'LVL_END_TO', 'bpMem'], { settings: { minConf: 60, totalsHigh: true, learn: true, open: true } });
const fn = n => (typeof S[n] === 'function' ? S[n] : null);
const LG = { nba: [4, 12, 113], wnba: [4, 10, 82], ncaam: [2, 20, 72], ncaaw: [4, 10, 66] };
const DT = new Date(Date.now() - 2.2 * 3600e3).toISOString();
const at = (sp, secs, a, h, lean = 0, X = S) => {
  const [P, PM, pts] = LG[sp], reg = P * PM * 60;
  const g = { id: 24911, sport: sp, season: 2027, seasonType: 'regularseason', status: 'inprogress', isClosed: false, dateTime: DT, awayTeamId: 30, homeTeamId: 18,
    awayTeam: { id: 30, key: 'AWY', name: 'Aways' }, homeTeam: { id: 18, key: 'HOM', name: 'Homes' }, period: P, periodName: String(P), timeRemainingMinutes: Math.floor(secs / 60), timeRemainingSeconds: secs % 60, awayTeamScore: a, homeTeamScore: h,
    homeInBonus: false, awayInBonus: false, awayTimeoutsLeft: 2, homeTimeoutsLeft: 2, display: { isClutchTime: false } };
  const rec = { at: Date.now() - 3 * 3600e3, ver: 'test', kind: 'pre', sport: sp, label: 'AWY @ HOM', names: { a: ['AWY', 'Aways'], h: ['HOM', 'Homes'] }, frac: 1, fracRaw: 1, bar: 60, live: null,
    pred: { summary: 's', winner: { team: 'HOM', win_probability: 55, projected_score: 'x' }, projected_points: { away: pts - lean / 2, home: pts + lean / 2 }, team_picks: [], player_props: [], player_projections: [], poll_picks: [], period_points: [], team_stats: [], market_reads: [], key_factors: ['k'], risks: ['r'] } };
  try { X.bpMem.clear(); } catch { /* a build without it */ }
  Object.assign(X.cur, { sport: sp, key: `${sp}:24911`, gameId: 24911, watch: { sport: sp, id: 24911 }, game: g, gameAt: Date.now(), liveBox: [], boxAt: Date.now(), livePeriods: [], liveTeamBox: [], phase: 'done', preds: { pre: rec }, data: rec });
  return { g, rec, reg };
};
const pick = (sp, secs, a, h, t, lean = 0, X = S) => { const { g, rec } = at(sp, secs, a, h, lean, X); const st = X.trackPick(t, false, rec, g, []); return st && Number.isFinite(st.p) ? st.p : NaN; };
const OTQ = { market: 'Will the game go to overtime?', pick: 'Yes', team: 'game', counts: 'score' };
const ML = side => ({ market: 'Moneyline', pick: side, team: side, counts: 'score' });

// The measured level ends, written out here on their own (pooled over the four leagues: games weighed by the seconds spent at each knot,
// 0.8–1.25 × it — the script's comment): [level ends, games] at 0:05, 0:10 and 0:20 for a lead of 0, 1, 2 and 3.
const MEAS = { 0: [[46, 72], [40, 63], [33, 55]], 1: [[4, 54], [6, 65], [10, 80]], 2: [[15, 58], [14, 66], [17, 85]], 3: [[10, 77], [10, 89], [10, 92]] };
const wilson = (y, n, z = 1.96) => { const p = y / n, d = 1 + (z * z) / n, c = (p + (z * z) / (2 * n)) / d, w = (z * Math.sqrt((p * (1 - p)) / n + (z * z) / (4 * n * n))) / d; return [c - w, c + w]; };

// ── §1 lvlEnd ──
{
  const L = fn('lvlEnd'), K = S.LVL_END_K, TB = S.LVL_END;
  T('§1 lvlEnd at each knot is its table\'s figure, a lead of 0–3 (every league, the table pooled)', () => {
    if (!L || !Array.isArray(K) || !Array.isArray(TB)) return [false, 'no lvlEnd'];
    const bad = []; for (const sp of Object.keys(LG)) for (let M = 0; M < 4; M++) K.forEach((k, i) => { const v = L(sp, M, k, 0.05); if (!(Math.abs(v - TB[M][i]) < 1e-9)) bad.push([sp, M, k, v, TB[M][i]]); });
    return [!bad.length && TB.length === 4 && TB.every(r => r.length === K.length), bad.slice(0, 4)]; });
  T('…the normal\'s own chance outside it: a lead of 4+, 2:00 and more left, 0:00, no clock, the NHL, a lead either way the same', () => {
    if (!L) return [false, 'no lvlEnd'];
    const o = [L('nba', 4, 20, 0.07), L('nba', 2, 120, 0.07), L('nba', 2, 300, 0.07), L('nba', 2, 0, 0.07), L('nba', 2, null, 0.07), L('nhl', 0, 20, 0.07), L('ncaam', -2, 20, 0.07) - L('ncaam', 2, 20, 0.07)];
    return [o.slice(0, 6).every(v => v === 0.07) && o[6] === 0, o]; });
  T('…continuous: into 0:00 (1 at level, 0 ahead), at every knot, across 1:30 and into the normal at 2:00 — a thousandth of a second never moves it by 0.0005', () => {
    if (!L) return [false, 'no lvlEnd'];
    let worst = 0, wat = null; const ss = [0.0005, ...S.LVL_END_K, S.LVL_END_TO]; for (const sp of ['nba', 'ncaaw']) for (let M = 0; M < 4; M++) for (const s0 of ss) for (const e of [-0.001, 0.001]) {
      const a = s0 + e <= 0 ? (M === 0 ? 1 : 0) : L(sp, M, s0 + e, 0.08), b = L(sp, M, s0, 0.08), d = Math.abs(b - a); if (d > worst) { worst = d; wat = [sp, M, s0, e]; } } // (at 0:00: 1 level, 0 ahead)
    return [worst < 0.0005, { worst: +worst.toFixed(5), wat }]; });
}

// ── §2 the measured figures ──
T('§2 the Overtime question at a lead of 0–3 with 0:05, 0:10 and 0:20 left is inside the 95% band of the measured level ends — every league (161a0de: level at 0:05 0.34–0.40 against 46 of 72; up 3 at 0:05 0.01 against 10 of 77)', () => {
  const bad = []; let n = 0;
  for (const sp of Object.keys(LG)) { const B = Math.round(LG[sp][2] * 0.97);
    for (let M = 0; M < 4; M++) [5, 10, 20].forEach((s, i) => { const [lo, hi] = wilson(...MEAS[M][i]), p = pick(sp, s, B, B + M, OTQ); n++; if (!(p >= lo && p <= hi)) bad.push([sp, M, s, r3(p), [r3(lo), r3(hi)]]); }); }
  return [!bad.length && n === 48, bad.slice(0, 6)]; });
{ // the two figures of the defect, on v1631's own game (BOS @ DAL, the reading BOS 112-110, 106-106 with 0:05 of the 4th left)
  const T2 = [{ id: 1, key: 'BOS', name: 'BOS' }, { id: 2, key: 'DAL', name: 'DAL' }];
  const rows = [['1st', 28, 27], ['2nd', 26, 26], ['3rd', 26, 27], ['4th', 26, 26]].map(([label, a, h], i) => ({ label, sequence: i + 1, awayTeamScore: a, homeTeamScore: h }));
  const nba = (t, m, s, sc = 106) => { const g = { id: 77, sport: 'nba', status: 'inprogress', isClosed: false, period: 4, periodName: m || s ? '4th' : 'End 4th', timeRemainingMinutes: m, timeRemainingSeconds: s, awayTeamScore: sc, homeTeamScore: sc, awayTeamId: 1, homeTeamId: 2, awayTeam: T2[0], homeTeam: T2[1], season: 2026, seasonType: 'regular' };
    const rec = { sport: 'nba', at: Date.now() - 3600e3, names: { a: ['BOS'], h: ['DAL'] }, frac: 1, fracRaw: 1, pred: { projected_points: { away: 112, home: 110 }, period_points: [], winner: { team: 'DAL', win_probability: 55 }, team_picks: [], player_props: [] } };
    Object.assign(S.cur, { game: g, livePeriods: rows, liveBox: [], liveTeamBox: [], boxAt: Date.now(), key: 'k', finalBox: null, sport: 'nba', watch: { sport: 'nba', id: 77 } }); // (on screen: 1.70.0's foul game priced the game on screen only)
    const z = S.trackPick({ ...t, confidence: 70, reason: 'r' }, false, rec, g, []); return z && Number.isFinite(z.p) ? z.p : NaN; };
  const U = { market: 'Total Points', pick: 'Under 225.5', team: 'game', counts: 'score' }, SP = { market: 'Spread', pick: 'BOS +3.5', team: 'BOS', counts: 'score' };
  const u = nba(U, 0, 5), sp = nba(SP, 0, 5), ot = nba(OTQ, 0, 5), uE = nba(U, 0, 0), sE = nba(SP, 0, 0);
  T('§2 NBA 106-106, 0:05 left: "Under 225.5" near the measured — 30%–50% (a level end, 64% of such games, goes to overtime, whose points pass 13 about 19 times in 20; 161a0de: 67%)', () => [u >= 0.3 && u <= 0.5, r3(u)]);
  T('…"BOS +3.5" 80%–90% (161a0de: 93.5%), and one mixture: its regulation part where it doesn\'t end level, overtime\'s own price where it does — 1 − pL (1 − its price at "End 4th")', () => {
    const exp = 1 - ot * (1 - sE); return [sp >= 0.8 && sp <= 0.9 && Math.abs(sp - exp) < 0.01, { sp: r3(sp), level: r3(ot), atEnd: r3(sE), exp: r3(exp), under: [r3(u), r3(uE), r3(1 - ot * (1 - uE))] }]; });
  T('(guard) …"Under 225.5" the same mixture: 1 − pL (1 − its price at "End 4th")', () => [Math.abs(u - (1 - ot * (1 - uE))) < 0.01, [r3(u), r3(1 - ot * (1 - uE))]]);
}
// ── §3 one chance for one thing ──
T('(guard) §3 the Spread tile\'s overtime chance (otcOf) is the Overtime question\'s, a lead of 0–3, 0:05 to 1:50 (the NBA and men\'s college)', () => {
  const O = fn('otcOf'); if (!O) return [false, 'no otcOf'];
  const bad = []; for (const sp of ['nba', 'ncaam']) { const B = Math.round(LG[sp][2] * 0.97); for (let M = 0; M < 4; M++) for (const s of [5, 20, 45, 89, 100, 110]) {
    const { g, rec } = at(sp, s, B, B + M), o = O(rec, g, sp), q = pick(sp, s, B, B + M, OTQ); if (!o || !(Math.abs(o.p - q) < 0.005)) bad.push([sp, M, s, o && r3(o.p), r3(q)]); } }
  return [!bad.length, bad.slice(0, 6)]; });
T('(guard) §3 the moneyline at level stays an even chance — every league, 0:02 to 2:30, the reading even', () => {
  const bad = []; for (const sp of Object.keys(LG)) { const B = Math.round(LG[sp][2] * 0.97); for (const s of [2, 5, 10, 20, 30, 45, 60, 90, 119, 150]) { const p = pick(sp, s, B, B, ML('HOM')); if (!(Math.abs(p - 0.5) < 0.03)) bad.push([sp, s, r3(p)]); } }
  return [!bad.length, bad]; });

// ── §4 smooth ──
T('§4 a level game\'s Under steps no more than its neighbours as a level score is crossed — NBA 100-100, "Under 202.5", each second from 0:40 to 0:05: no second\'s move more than 1 point off the one before (161a0de: 15.6% at 0:20 → 11.8% at 0:19 → 12.9% at 0:18)', () => {
  const U = { market: 'Total Points', pick: 'Under 202.5', team: 'game', counts: 'score' }, P = []; for (let s = 40; s >= 5; s--) P.push(pick('nba', s, 100, 100, U));
  let worst = 0, wat = null; for (let i = 2; i < P.length; i++) { const d2 = Math.abs((P[i] - P[i - 1]) - (P[i - 1] - P[i - 2])); if (d2 > worst) { worst = d2; wat = [40 - i, P.slice(i - 2, i + 1).map(r3)]; } }
  return [worst < 0.01, { worst: r3(100 * worst), wat }]; });
T('(guard) §4 nothing jumps at 1:30 or 2:00: the Overtime question, the moneyline, "HOM +2.5" and a total near on track move under a point a second there — a lead of 0–3, every league', () => {
  const bad = []; for (const sp of Object.keys(LG)) { const B = Math.round(LG[sp][2] * 0.97), tot = 2 * B + Math.round((2 * LG[sp][2] * 95) / (LG[sp][0] * LG[sp][1] * 60)) + 0.5;
    for (let M = 0; M < 4; M++) for (const t of [OTQ, ML('HOM'), { market: 'Spread', pick: 'HOM +2.5', team: 'HOM', counts: 'score' }, { market: 'Total Points', pick: `Under ${tot + M}`, team: 'game', counts: 'score' }]) for (const s0 of [89, 119]) {
      const v = [s0, s0 + 1, s0 + 2].map(s => pick(sp, s, B + M, B, t)); for (let i = 1; i < 3; i++) if (!(Math.abs(v[i] - v[i - 1]) < 0.01)) bad.push([sp, M, t.pick, s0 + i, v.map(r3)]); } }
  return [!bad.length, bad.slice(0, 6)]; });

// ── §5 never against the score ──
T('(guard) §5 the leader\'s chance never falls as the clock runs: 4:00 to 0:01 every second, leads 1–5, either side ahead, the reading even, the leader +2 and the leader −6 — every league', () => {
  const bad = []; let n = 0;
  for (const sp of Object.keys(LG)) { const B = Math.round(LG[sp][2] * 0.97);
    for (const [lean, hl] of [[0, 1], [2, 1], [-6, 1], [2, 0]]) for (const M of [1, 2, 3, 4, 5]) { let prev = -1;
      for (let s = 240; s >= 1; s -= s > 130 ? 5 : 1) { const p = hl ? pick(sp, s, B, B + M, ML('HOM'), lean) : pick(sp, s, B + M, B, ML('AWY'), -lean); n++;
        if (!(p >= prev - 1e-9)) { bad.push([sp, lean, hl ? 'HOM' : 'AWY', M, s, r3(100 * prev), r3(100 * p)]); break; } prev = p; } } }
  return [!bad.length, { prices: n, falls: bad.slice(0, 6) }]; });
T('(guard) §5 a basket never lowers the scorer\'s chance: 1, 2 or 3 points either side, leads 0–5, 0:01 to 2:20, the reading even and the leader −6 — every league', () => {
  const bad = []; for (const sp of Object.keys(LG)) { const B = Math.round(LG[sp][2] * 0.97);
    for (const lean of [0, -6]) for (const s of [1, 2, 3, 5, 8, 12, 15, 20, 25, 30, 40, 60, 85, 95, 115, 140]) for (let M = 0; M <= 5; M++) { const pH = pick(sp, s, B, B + M, ML('HOM'), lean), pA = pick(sp, s, B, B + M, ML('AWY'), lean);
      for (const d of [1, 2, 3]) { const qH = pick(sp, s, B, B + M + d, ML('HOM'), lean), qA = pick(sp, s, B + d, B + M, ML('AWY'), lean); if (qH < pH - 1e-9) bad.push([sp, lean, s, M, 'HOM', d, r3(pH), r3(qH)]); if (qA < pA - 1e-9) bad.push([sp, lean, s, M, 'AWY', d, r3(pA), r3(qA)]); } } }
  return [!bad.length, bad.slice(0, 6)]; });

// ── §6 the source ──
T('§6 the table is written down as constants with its counts, and asks no one: no request, nothing stored, nothing sent', () => {
  const i = SRC.indexOf('Regulation\'s chance of ending level, measured'), j = SRC.indexOf('/** (B) Gauss–Hermite nodes'), blk = i >= 0 && j > i ? SRC.slice(i, j) : '';
  return [blk.length > 1500 && /const LVL_END = \[/.test(blk) && /46 of 72/.test(blk) && /10 of 77/.test(blk) && /Measured offline, once/.test(blk) && !/realGet|GM_setValue|GM_xmlhttpRequest|askClaude|edgeSend|\bnote\(|noteOnce\(|\bgs\(|fetch\(/.test(blk), blk.length]; });

// ── §7 round 5: where the measured level end prices what ──
{ // a written line: the mixture in the last 0:30 only — the same script with the mixture at every time (MIX) and never (NRM), from the source
  const HC = 'const LVL_HC_IN = 30, LVL_HC_OUT = 35;', hasHc = SRC.includes(HC), opt = { settings: { minConf: 60, totalsHigh: true, learn: true, open: true } };
  const X2 = rep => (hasHc ? load0(['cur', 'trackPick', 'bpMem'], opt, { src: SRC.replace(HC, rep) }) : null), MIX = X2('const LVL_HC_IN = 1e9, LVL_HC_OUT = 2e9;'), NRM = X2('const LVL_HC_IN = -2, LVL_HC_OUT = -1;');
  const LN = ['HOM +1.5', 'HOM +3.5', 'AWY +2.5', 'HOM -1.5', 'AWY -2.5'].map(pk => ({ market: 'Spread', pick: pk, team: pk.slice(0, 3), counts: 'score' }));
  T('§7 a written line takes the measured level end in the last 0:30 only: its price the mixture\'s to 0:30, its own normal sum from 0:35, between the two in between — every league, leads 0–3 (7926dc9: the mixture to 2:00 — at 0:35–1:30 the spreads measured worse, 0.6442 → 0.6495 pooled)', () => {
    if (!MIX || !NRM) return [false, 'no LVL_HC_IN / LVL_HC_OUT'];
    const bad = []; let n = 0, apart = 0;
    for (const sp of Object.keys(LG)) { const B = Math.round(LG[sp][2] * 0.97);
      for (let M = 0; M < 4; M++) for (const t of LN) for (const s of [5, 20, 30, 32, 34, 35, 40, 60, 90]) {
        const p = pick(sp, s, B, B + M, t), pm = pick(sp, s, B, B + M, t, 0, MIX), pn = pick(sp, s, B, B + M, t, 0, NRM); n++; if (Math.abs(pm - pn) > 0.002) apart++;
        const ok = s <= 30 ? Math.abs(p - pm) < 1e-9 : s >= 35 ? Math.abs(p - pn) < 1e-9 : p >= Math.min(pm, pn) - 1e-9 && p <= Math.max(pm, pn) + 1e-9;
        if (!ok) bad.push([sp, M, t.pick, s, r3(p), r3(pm), r3(pn)]); } }
    return [!bad.length && n === 720 && apart > 100, { n, apart, bad: bad.slice(0, 6) }]; });
  T('(guard) §7 …and no written line jumps as the mixture eases out: under a point a second from 0:45 to 0:20 — every league, leads 0–3, the reading even and HOM +2', () => {
    const bad = []; for (const sp of Object.keys(LG)) { const B = Math.round(LG[sp][2] * 0.97);
      for (const lean of [0, 2]) for (let M = 0; M < 4; M++) for (const t of LN) { let prev = null;
        for (let s = 45; s >= 20; s--) { const p = pick(sp, s, B, B + M, t, lean); if (prev != null && !(Math.abs(p - prev) < 0.01)) bad.push([sp, lean, M, t.pick, s, r3(prev), r3(p)]); prev = p; } } }
    return [!bad.length, bad.slice(0, 6)]; });
}
{ // the moneyline held under the level end
  T('§7 the moneyline at a lead of 2 with 0:05 left 87%–91%, of 3 with 0:03 left 93%–97% — the NBA, the reading HOM +2 (7926dc9: 95.8% beside an overtime chance of 22%, and 100.0%; measured, 89.5% and 94.7%)', () => {
    const u2 = pick('nba', 5, 110, 112, ML('HOM'), 2), u3 = pick('nba', 3, 110, 113, ML('HOM'), 2), a2 = pick('nba', 5, 112, 110, ML('AWY'), 2);
    return [u2 >= 0.87 && u2 <= 0.91 && u3 >= 0.93 && u3 <= 0.97 && a2 >= 0.87 && a2 <= 0.91, { up2: r3(u2), up3: r3(u3), awayUp2: r3(a2) }]; });
  T('§7 the leader never above 1 − P(overtime)/2 by more than 2.5 points — every league, leads 1–3, the readings −8 to +8, 0:01 to 2:30 (7926dc9: 8.7 points, men\'s college up 2 at 0:03 99.3% beside 18.9%)', () => {
    let worst = 0, wat = null, n = 0;
    for (const sp of Object.keys(LG)) { const B = Math.round(LG[sp][2] * 0.97);
      for (const lean of [-8, -4, 0, 2, 8]) for (let M = 1; M <= 3; M++) for (const s of [1, 2, 3, 4, 5, 6, 8, 10, 12, 15, 20, 25, 30, 40, 45, 60, 75, 90, 105, 119, 121, 150]) {
        const ml = pick(sp, s, B, B + M, ML('HOM'), lean), ot = pick(sp, s, B, B + M, OTQ, lean); n++; const g = ml - (1 - ot / 2); if (g > worst) { worst = g; wat = [sp, lean, M, s, r3(ml), r3(ot)]; } } }
    return [worst <= 0.025 && n === 1320, { worst: r3(100 * worst), wat }]; });
}

done();
