// 1.69.0 (L2) — the live clock waits for Real. The user, Dec 17 2026: "Also is there a better way to get accurate time stats for the
//   sports? … Basketball especially (screenshot included) when stuff like this happens time just goes up and down. When an activity gets
//   sent to real it jumps up the timer, this happens with live projections too it would go down and once it reads a play the live
//   projection jumps." Late in a basketball game Real sends its clock at plays only; between them the panel ran its clock on (up to 25 s
//   at the real second past a play, then easing on at the share of time the clock runs; through a whistle with no word yet, at that share
//   too), so Real's next play put it back up and the projection (score + rest × the clock shown) dipped and jumped back. Now: in a stop-
//   heavy spell of a basketball game (the rule books' late window, or the clock running under 0.3 of the time lately) every stream holds
//   at its last sighting (a store sending every second: at most 1 s past it); a basketball store's stoppage (a free throw, a whistle) is
//   held at any time; and the clock shown waits below Real's number rather than going back up by 2 s or less. Outside those spells the
//   clock runs on as before (the review of 1.69.0 (L2): held there, a clock that ran on while Real said nothing froze, then fell 15–27 s at
//   once — the same up and down), Real's store at its own usual gap between running sightings, read across up to 2 minutes (football's
//   plays ~40 s apart). The mix with an outside scoreboard (1.29) is estimated as it was outside those spells; soccer's clock is untouched.
//   The simulation is tests/_clocksim.js's late spell — every parameter invented.
// Run: node tests/v169l2_unit.js   (RP_FILE=<another copy of the script> runs it on that one: on 1.69.0's base the new checks fail)
'use strict';
process.env.TZ = 'UTC';
const fs = require('fs'), path = require('path');
const { load: load0, check, done } = require('./_script');
const { lateSuite, LATE_NAMES } = require('./_clocksim');
const FILE = process.env.RP_FILE || undefined;
const SRC = fs.readFileSync(FILE || path.join(__dirname, '..', 'real-predictor.user.js'), 'utf8');
const has = n => new RegExp(`(?:(?:function\\*?|const|let|var)\\s+${n}\\b|,\\s*${n}\\s*=)`).test(SRC);
const load = (names, store = {}, opts = {}) => load0(names.filter(n => has(n.replace(/^~/, ''))), store, { ...opts, ...(FILE ? { file: FILE } : {}) });
const T = (what, f) => { let r; try { r = f(); } catch (e) { return check(what, false, `threw: ${e && e.message}`); } check(what, !!r[0], r[1]); };
const sim = (sport, kind, mode, n = 6) => { const S = load(LATE_NAMES, { settings: { minConf: 60 } }); return lateSuite(S, sport, kind, mode, n); };

// ── 1. the simulation: how often the clock shown goes UP (Real's own clock never does in it), its error, the projection ──
{
  const L = sim('nba', 'late', 'sparse');
  T('1. NBA, the last 2:30 with Real\'s store at plays only (6 games): inside the last 2:00 the clock shown never goes up (it went up 44 times, 249 s, before)', () => [L.riseNL === 0 && L.riseL === 0, L]);
  T('…and from 2:30, before the late window, 7 times at most, 80 s in all (57 times, 363 s, before)', () => [L.riseN <= 7 && L.rise <= 80, L]);
  T('…its error against the true clock 1.0 s at most (2.1 s before): waiting for Real is nearer the truth, not further', () => [L.err <= 1.0, L.err]);
  T('…the live projection (score + 0.05 a second left, at the clock shown) falls no more than the clock\'s own run does (150 s × 0.05 × 6 = 45) and rises without a score 4 points at most in all (18 before: it dipped, then jumped back)', () => [L.dip <= 46 && L.jump <= 4, L]);
  const D = sim('nba', 'late', 'dense');
  T('…Real\'s store sending its clock every second as well: the clock shown never goes up (47 times before, up to 1.9 s each: after each notice at Real\'s number), its error no worse', () => [D.riseN === 0 && D.err <= 0.95, D]);
  const R = sim('nba', 'late', 'reads');
  T('…no store, Real read every 9 s: never up inside the last 2:00; up 10 times at most, 60 s in all from 2:30 (101 times, 618 s, before)', () => [R.riseNL === 0 && R.riseN <= 10 && R.rise <= 60 && R.err <= 1.2, R]);
  const W = sim('ncaaw', 'late', 'sparse', 4), M = sim('ncaam', 'late', 'sparse', 4);
  T('…women\'s and men\'s college the same (4 games each): never up inside the last minute (16 times before), 70 s in all from 2:30 (253 s before)', () => [W.riseNL === 0 && M.riseNL === 0 && W.rise <= 70 && M.rise <= 70, { W, M }]);
  // (the review of 1.69.0 (L2)) normal play: the clock never freezes while the true clock runs and then falls all at once — measured
  // both ways, the clock going back up and the clock falling more than a second in a frame (`snap`) / standing still while it ran (`frz`)
  const N = sim('nba', 'norm', 'sparse', 4), H = sim('nhl', 'norm', 'sparse', 4), F = sim('nfl', 'norm', 'sparse', 4);
  T('…normal play with Real\'s store sparse (4 games each): the clock shown never falls all at once more than before (falls past 1 s in a frame — NBA 6 at most, the NHL 14, the NFL 36; 4, 11 and 33 before; an earlier 1.69.0 build 26, 57, 65), nor stands still while the clock runs (NBA 600 s, the NHL 550, the NFL 450; 511, 474, 372 before; 1469, 2682, 2344)', () => [N.snap <= 6 && H.snap <= 14 && F.snap <= 36 && N.frz <= 600 && H.frz <= 550 && F.frz <= 450, { N, H, F }]);
  T('…and goes back up and misses the truth no more than before (NBA 676 s, the NHL 1837, the NFL 2812 of rises; errors 4.35, 6.5, 14 s)', () => [N.rise <= 676 && H.rise <= 1837 && F.rise <= 2812 && N.err <= 4.35 && H.err <= 6.5 && F.err <= 14, { N, H, F }]);
  // (the review) a clock running through several plays: football's running game (Real's store at its plays, ~40 s apart, the clock
  // running between them), hockey's long shifts, a basketball half's long stretches; and reads with spells of the live check's alone
  const RF = sim('nfl', 'run', 'sparse', 4), RH = sim('nhl', 'run', 'sparse', 4), RB = sim('nba', 'run', 'sparse', 4), RR = sim('nhl', 'run', 'reads36', 4);
  T('…the clock running through several plays (4 games each): no freeze-and-fall past before (falls past 1 s in a frame — NFL 12 at most, the NHL 10, NBA 2, the NHL by reads 12; 12, 8, 1, 12 before; an earlier 1.69.0 build 62, 52, 6, 52; standing still 230, 260, 360, 600 s; 181, 228, 330, 557 before; 1700, 1683, 1006, 1787)', () => [RF.snap <= 12 && RH.snap <= 10 && RB.snap <= 2 && RR.snap <= 12 && RF.frz <= 230 && RH.frz <= 260 && RB.frz <= 360 && RR.frz <= 600, { RF, RH, RB, RR }]);
  T('…and no further from the truth there (NFL 5.6 s at most, the NHL 5.1, NBA 3.1, the NHL by reads 4.3; 5.6, 4.9, 3.0, 4.2 before; an earlier 1.69.0 build 8.5, 6.5, 3.3, 6.3)', () => [RF.err <= 5.6 && RH.err <= 5.1 && RB.err <= 3.1 && RR.err <= 4.3, { RF: RF.err, RH: RH.err, RB: RB.err, RR: RR.err }]);
}

// ── 2. the estimate itself (clockEst): sightings in Real's shapes ──
{
  const S = load(['clockEst']), b = 1.75e12;
  const o = (period, left, t, x = {}) => ({ key: 'g:1', period, left, at: b + t * 1000, src: 'store', ...x });
  // a running stretch: sightings 5 s apart (Real's store sparse), each 5 s lower, ending at `end` at t = 30
  const runTo = (period, end, x) => Array.from({ length: 7 }, (_, i) => o(period, end + 30 - 5 * i, 5 * i, x));
  const at = s => b + s * 1000;
  T('2. NBA, the 4th with 1:30 left (the rule book\'s last 2:00): Real\'s last play at 1:30 and 6 s of silence — held at 1:30, not running (before: run on to 1:24)', () => { const e = S.clockEst(runTo(4, 90), at(36), 'nba'); return [e.left === 90 && e.running === false, e]; });
  T('…with 3:30 left (no late window, a normal share): Real\'s store runs at the real second for its own usual gap (5 s), then eases on at the share of the time the clock runs — never frozen (the review: an earlier 1.69.0 build held at 3:25)', () => { const e = S.clockEst(runTo(4, 210), at(50), 'nba'); return [e.left < 205 - 5 && e.left > 210 - 50 && e.running === true, e]; });
  T('…men\'s college: the 2nd half\'s last minute holds; the 1st half\'s last minute does not (it runs its 5 s, then eases on)', () => { const a = S.clockEst(runTo(2, 50), at(36), 'ncaam'), c = S.clockEst(runTo(1, 50), at(36), 'ncaam'); return [a.left === 50 && c.left < 45 && c.running === true, [a.left, c.left]]; });
  T('…women\'s college: the 4th\'s last minute holds; the 3rd\'s does not', () => { const a = S.clockEst(runTo(4, 50), at(36), 'ncaaw'), c = S.clockEst(runTo(3, 50), at(36), 'ncaaw'); return [a.left === 50 && c.left < 45 && c.running === true, [a.left, c.left]]; });
  T('…the NBA\'s overtime: its last 2:00 holds too', () => { const e = S.clockEst(runTo(5, 100), at(36), 'nba'); return [e.left === 100, e.left]; });
  // a store that sends its clock every second, then silence
  const perSec = (period, end) => Array.from({ length: 21 }, (_, i) => o(period, end + 20 - i, i));
  T('…a store sending its clock every second, in the late window: at most 1 s past its last push (1.8 s before), and still taken as stopped once its next second is 0.8 s late (DENSE_T1, 1.66)', () => {
    const e1 = S.clockEst(perSec(4, 80), at(21.5), 'nba'), e2 = S.clockEst(perSec(4, 80), at(25), 'nba');
    return [e1.left === 79 && e1.running === true && e2.left === 79 && e2.running === false, [e1, e2]]; });
  T('…the same store outside a late window: as 1.66 had it (1.8 s past the push, then stopped)', () => { const e = S.clockEst(perSec(2, 300), at(25), 'nba'); return [Math.abs(e.left - 298.2) < 1e-6 && e.running === false, e]; });
  T('…a move that is not the real second (10 s for 3 s of clock: a restart Real hasn\'t sent in full) in the late window: held at Real\'s number, never run at the share (before: run on)', () => {
    const obs = [...runTo(4, 100), o(4, 97, 40)]; const e = S.clockEst(obs, at(60), 'nba'); return [e.left === 97 && e.running === false && e.state === 'unknown', e]; });
  T('…(guard) the same move outside it: its expected run at the share, as before', () => {
    const obs = [...runTo(2, 400), o(2, 397, 40)]; const e = S.clockEst(obs, at(60), 'nba'); return [e.left < 397 && e.state === 'unknown', e]; });
  T('…a free throw (the score up one, the clock where it was, 30 s on), Real\'s own: held through the stoppage — 20 s later still at Real\'s number (before: eased on after 15 s)', () => {
    const obs = [...runTo(2, 400), o(2, 400, 60)]; const e = S.clockEst(obs, at(95), 'nba'); return [e.left === 400 && e.running === false && e.state === 'stopped', e]; });
  T('…the mix with an outside scoreboard (1.29\'s one stream) outside a late window: estimated as before — easing on past its first run', () => {
    const obs = runTo(2, 400).map((x, i) => ({ ...x, from: i % 2 ? 'espn' : 'real' })); const e = S.clockEst(obs, at(70), 'nba'); return [e.left < 400 - 7.5 - 5 && e.running === true, e]; });
  T('…a store that sent every second, stopped, then sends only every 8 s while its clock runs (tests/clock.js\'s 1.24.2 case): its old 1 s gaps left out, so it runs through its 8 s — 5:53 at 6 s after the push at 5:59, still running (an earlier 1.69.0 build held at 5:56)', () => {
    const obs = [...Array.from({ length: 7 }, (_, i) => o(2, 581 - i, i)), o(2, 575, 13.5), o(2, 567, 23.5), o(2, 559, 31.5)];
    const e = S.clockEst(obs, at(37.5), 'nba'); return [Math.abs(e.left - 553) < 1e-6 && e.running === true, e]; });
  T('…soccer\'s clock untouched: it runs within a half from the minute seen to turn', () => {
    const obs = [o(2, 1800, 0, { min: 60 }), o(2, 1740, 50, { min: 61 })]; const e = S.clockEst(obs, at(80), 'soccer'); return [Math.abs(e.left - 1710) < 1e-6 && e.running === true, e]; });
}

// ── 3. the clock shown (glideTo) ──
{
  const S = load(['glideTo', 'cur', 'clkWaitReport']), b = 1.75e12;
  Object.assign(S.cur, { key: 'nba:7', sport: 'nba' });
  const run = (from, to, t0, secs) => { let v = null; for (let t = 0; t <= secs; t += 0.1) v = S.glideTo({ left: from - (from - to) * Math.min(1, t / secs), period: 2, running: true, state: 'running', dense: true }, b + (t0 + t) * 1000); return v; };
  const stop = (at, t0, secs) => { const vs = []; for (let t = 0; t <= secs; t += 0.1) vs.push(S.glideTo({ left: at, period: 2, running: false, state: 'stopped', dense: true }, b + (t0 + t) * 1000)); return vs; };
  run(300, 298.2, 0, 1.8); const w = stop(300, 2, 4);
  T('3. the clock shown ran 1.8 s past Real\'s number before the whistle was heard: it waits there, never climbing back up (before: it climbed to 300)', () => [w.every(v => Math.abs(v - w[0]) < 1e-9 && v <= 298.4), [w[0], w[w.length - 1]]]);
  T('…and runs again once Real\'s clock comes down to it', () => { const v = run(300, 297, 6.1, 3); return [v < 297.2, v]; });
  T('…the 🔧 report counts it — a count only (no figure of any outside feed)', () => { const t = S.clkWaitReport ? S.clkWaitReport() : ''; return [/waited below Real's number rather than going back up 1×/.test(t) && !/kalshi/i.test(t), t]; });
  const S2 = load(['glideTo', 'cur']); Object.assign(S2.cur, { key: 'nba:8', sport: 'nba' });
  { let v = null; for (let t = 0; t <= 5; t += 0.1) v = S2.glideTo({ left: 300 - t, period: 2, running: true, state: 'running', dense: true }, b + t * 1000); }
  const up = []; for (let t = 0; t <= 6; t += 0.1) up.push(S2.glideTo({ left: 300, period: 2, running: false, state: 'stopped', dense: true }, b + (5.1 + t) * 1000));
  T('…a gap of more than 2 s (Real\'s correction, or a clock that truly ran past) still climbs — all the way to Real\'s number, not stopping 2 s under it', () => [Math.abs(up[up.length - 1] - 300) < 1e-9, up[up.length - 1]]);
}

// ── 4. the pieces other tests read, and what the change keeps ──
{
  T('4. the clock read\'s cadence and the strings the browser tests replace stay as written', () => [SRC.includes('const CLOCK_READ_MS = 9000;') && SRC.includes('}, 36000);') && SRC.includes('Date.now() - lastLiveCheck < 69000') && SRC.includes('const DENSE_T1 = 1.8;'), '']);
  T('…the block says no figure of Kalshi\'s feed (it names no outside feed\'s lag, cadence or accuracy)', () => { const i = SRC.indexOf('1.69.0 (L2) — the clock waits for Real'), j = SRC.indexOf('function clockEst(', i); const blk = i >= 0 && j > i ? SRC.slice(i, j) : ''; return [!!blk && !/kalshi/i.test(blk), blk.length]; });
}

// ── 5. the review of 1.69.0 (L2): a clock that ran on while Real said nothing is never held long enough to fall back all at once ──
{
  const S = load(['clockEst']), b = 1.75e12, at = s => b + s * 1000;
  const o = (sp, left, t, src = 'store', x = {}) => ({ key: `${sp}:1`, period: 2, left, at: b + t * 1000, src, ...x });
  // football, Real's store at its plays ~40 s apart, the clock running between them (truth = 900 − t)
  const r40 = Array.from({ length: 5 }, (_, i) => o('nfl', 900 - 40 * i, 40 * i)), r50 = Array.from({ length: 5 }, (_, i) => o('nfl', 900 - 50 * i, 50 * i));
  T('5. the NFL, Real\'s store every 40 s with the clock running: 38 s after the last play it is at 11:42 with the true clock, still running (an earlier 1.69.0 build: held at 11:55 from 25 s — the old 25 s cap on the gap it runs)', () => { const e = S.clockEst(r40, at(198), 'nfl'); return [Math.abs(e.left - 702) < 0.5 && e.running === true, e]; });
  T('…every 50 s: read as running across the gap (up to 2 minutes, at the real second), 45 s on at 10:55 with the true clock (that build: never running, held at 11:40)', () => { const e = S.clockEst(r50, at(245), 'nfl'); return [Math.abs(e.left - 655) < 0.5 && e.running === true && e.state === 'running', e]; });
  T('…the NHL by reads every 9 s, then a spell with none (an update under way stops the clock read): 55 s on, eased on as before (887, the truth 882; that build: held at 928)', () => {
    const rd = Array.from({ length: 8 }, (_, i) => o('nhl', 1000 - 9 * i, 9 * i, 'read')); const e = S.clockEst(rd, at(118), 'nhl'); return [e.left < 890 && e.left > 882 && e.running === true, e]; });
  // the clock shown, frame by frame (clockEst → glideTo), while the true clock runs the whole time
  const frames = (sp, times, src, T0, end, truth) => { const G = load(['clockEst', 'glideTo', 'cur']); Object.assign(G.cur, { key: `${sp}:1`, sport: sp }); let drop = 0, frz = 0, err = 0, prev = null;
    for (let t = 0; t <= end; t = Math.round((t + 0.1) * 10) / 10) { const obs = times.filter(x => x <= t).map(x => ({ key: `${sp}:1`, period: 2, left: truth(x), at: b + x * 1000, src })); const e = G.clockEst(obs, b + t * 1000, sp); if (!e) continue;
      const v = G.glideTo({ ...e }, b + t * 1000); if (prev != null && t > T0) { drop = Math.max(drop, prev - v - 0.1); if (Math.abs(prev - v) < 1e-9) frz += 0.1; err = Math.max(err, Math.abs(v - truth(t))); } prev = v; }
    return { drop: +drop.toFixed(2), frz: +frz.toFixed(1), err: +err.toFixed(1) }; };
  T('…frame by frame, the NHL by reads every 9 s then only every 36 s: the clock shown never falls more than a second in a frame, never stands still (that build: fell 27 s at once, stood still 81 of 108 s)', () => { const f = frames('nhl', [...Array.from({ length: 8 }, (_, i) => 9 * i), 99, 135, 171], 'read', 63, 171, t => 1100 - t); return [f.drop <= 1 && f.frz <= 1, f]; });
  T('…and the NFL\'s store at plays 40 s apart: never a fall past a second, never still, within 3 s of the truth (that build: 15 s falls, still 60 of 160 s)', () => { const f = frames('nfl', Array.from({ length: 6 }, (_, i) => 40 * i), 'store', 41, 200, t => 900 - t); return [f.drop <= 1 && f.frz <= 1 && f.err <= 3, f]; });
  // (the review's nit) after Real's own stop notice, a store that sends every second: in the late window still taken as stopped only
  // once its next second is late (DENSE_T1, 1.8 s), never 1 s after a push — the brief "stopped" flash 1.66's review fixed
  const ob = (left, t, x = {}) => ({ key: 'nba:1', period: 4, left, at: b + t * 1000, src: 'store', ...x });
  const ps = [...Array.from({ length: 10 }, (_, i) => ob(100 - i, i)), ob(90, 10, { stop: true, note: 'Timeout' }), ob(89, 71)];
  T('…after a timeout Real\'s notice told, the first push of a store that sends every second: still running 1.2 s after it, 1 s past it at most (that build: taken as stopped at 1.0 s)', () => { const e = S.clockEst(ps, at(72.2), 'nba'), e2 = S.clockEst(ps, at(73), 'nba'); return [e.running === true && e.left >= 88 && e2.running === false, [e, e2]]; });
}
// ── 6. the merge's check: one long stop is no stop-heavy spell (a timeout, a TV break, the break between quarters, read every 9 s:
// the share was thin for most of a minute of play after it, and the clock shown stood still between the reads all that time) ──
{
  const S = load(['clockEst']), b = 1.75e12, at = s => b + s * 1000;
  // NBA 2nd quarter, Real read every 9 s: running 2 minutes, a 150 s TV timeout (the same clock read 17 times), then play on again
  const rd = []; let t = 0, left = 600; const push = () => rd.push({ key: 'nba:1', period: 2, left, at: b + t * 1000, src: 'read' });
  for (; t < 120; t += 9) { left -= 9; push(); } for (let k = 0; k < 150; k += 9, t += 9) push(); for (let k = 0; k < 2; k++) { t += 9; left -= 9; push(); }
  T('6. NBA, Real read every 9 s, play on again after a 150 s timeout: 4 s after a read the clock has run on (before: held at the read all through play\'s first 45 s — a stop-heavy spell read from one long stop)', () => { const e = S.clockEst(rd, at(t + 4), 'nba'); return [e.left < left - 3 && e.running === true, { read: left, est: e.left }]; });
  // (guard) a spell of short stops — 20 s stops, 4 s runs, read every 4 s: the share thin over six stoppages — still holds at the read
  const sp = []; let t2 = 0, l2 = 400; const p2 = () => sp.push({ key: 'nba:1', period: 2, left: l2, at: b + t2 * 1000, src: 'read' });
  p2(); for (let k = 0; k < 6; k++) { for (let q = 0; q < 20; q += 4) { t2 += 4; p2(); } t2 += 4; l2 -= 4; p2(); }
  T('…(guard) a spell of short stops (six of 20 s, 4 s of play between them, read every 4 s): still held at the read, waiting for Real', () => { const e = S.clockEst(sp, at(t2 + 3), 'nba'); return [e.left === l2, { read: l2, est: e.left, share: e.share }]; });
}

// ── 7. §6's review: late in a game a long stop — a timeout, a review — is the stop-heavy spell's own: in a late period's last 5 minutes
// it stays in the share, so the clock read every 9 s waits for Real there as before §6 (§6's rule left it out, and the clock shown ran on
// past Real's next read and went back up — ncaaw seed 5: 87.8 → 97, the truth 97.8) — 12 games a case ──
{
  const NR = sim('nba', 'late', 'reads', 12), N36 = sim('nba', 'late', 'reads36', 12), WR = sim('ncaaw', 'late', 'reads', 12), W36 = sim('ncaaw', 'late', 'reads36', 12), MR = sim('ncaam', 'late', 'reads', 12);
  T('7. the last 2:30 read every 9 s (12 games): the clock shown goes back up no more than before §6\'s rule — NBA 13 times at most, 70 s in all (12, 63 s before it; 17, 101 s with it alone)', () => [NR.riseN <= 13 && NR.rise <= 70 && NR.riseNL === 0, NR]);
  T('…with spells of the live check\'s reads alone (every 36 s): NBA 15 times, 120 s at most (15, 111 s; 16, 136 s with §6\'s rule alone)', () => [N36.riseN <= 15 && N36.rise <= 120, N36]);
  T('…women\'s college read every 9 s: 13 times, 70 s at most, never inside the last minute (12, 64 s; 24, 155 s and once inside it with §6\'s rule alone)', () => [WR.riseN <= 13 && WR.rise <= 70 && WR.riseNL === 0, WR]);
  T('…women\'s college every 36 s: 16 times, 120 s at most (15, 112 s; 21, 205 s with §6\'s rule alone)', () => [W36.riseN <= 16 && W36.rise <= 120, W36]);
  T('…men\'s college read every 9 s: the same (13, 70 s at most; never inside the last minute)', () => [MR.riseN <= 13 && MR.rise <= 70 && MR.riseNL === 0, MR]);
}
done();
