// 1.69.0 (L2) — the live clock waits for Real. The user, Dec 17 2026: "Also is there a better way to get accurate time stats for the
//   sports? … Basketball especially (screenshot included) when stuff like this happens time just goes up and down. When an activity gets
//   sent to real it jumps up the timer, this happens with live projections too it would go down and once it reads a play the live
//   projection jumps." Late in a basketball game Real sends its clock at plays only; between them the panel ran its clock on (up to 25 s
//   at the real second past a play, then easing on at the share of time the clock runs; through a whistle with no word yet, at that share
//   too), so Real's next play put it back up and the projection (score + rest × the clock shown) dipped and jumped back. Now: in a stop-
//   heavy spell of a basketball game (the rule books' late window, or the clock running under 0.3 of the time lately) every stream holds
//   at its last sighting (a store sending every second: at most 1 s past it); a stream on its own waits for its next sighting everywhere
//   else too (at the real second for its usual gap between running sightings, then held; held through a stoppage and an unclear move);
//   and the clock shown waits below Real's number rather than going back up by 2 s or less. The mix with an outside scoreboard (1.29) is
//   estimated as it was outside those spells; soccer's clock is untouched. The simulation is tests/_clocksim.js's late spell — every
//   parameter invented.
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
  T('1. NBA, the last 2:30 with Real\'s store at plays only (6 games): the clock shown goes up 6 times at most, 30 s in all (it went up 57 times, 363 s, before)', () => [L.riseN <= 6 && L.rise <= 30, L]);
  T('…its error against the true clock 1.2 s at most (2.1 s before): waiting for Real is nearer the truth, not further', () => [L.err <= 1.2, L.err]);
  T('…the live projection (score + 0.05 a second left, at the clock shown) falls no more than the clock\'s own run does (150 s × 0.05 × 6 = 45) and rises without a score 2 points at most in all (18 before: it dipped, then jumped back)', () => [L.dip <= 46 && L.jump <= 2, L]);
  const D = sim('nba', 'late', 'dense');
  T('…Real\'s store sending its clock every second as well: the clock shown never goes up (47 times before, up to 1.9 s each: after each notice at Real\'s number), its error no worse', () => [D.riseN === 0 && D.err <= 0.95, D]);
  const R = sim('nba', 'late', 'reads');
  T('…no store, Real read every 9 s: up 10 times at most, 60 s in all (101 times, 618 s, before)', () => [R.riseN <= 10 && R.rise <= 60 && R.err <= 1.2, R]);
  const W = sim('ncaaw', 'late', 'sparse', 4), M = sim('ncaam', 'late', 'sparse', 4);
  T('…women\'s and men\'s college the same (4 games each): up 4 times at most, 25 s in all', () => [W.riseN <= 4 && W.rise <= 25 && M.riseN <= 4 && M.rise <= 25, { W, M }]);
  const N = sim('nba', 'norm', 'sparse', 4), H = sim('nhl', 'norm', 'sparse', 4), F = sim('nfl', 'norm', 'sparse', 4);
  T('…normal play with Real\'s store sparse waits for Real too: NBA up 300 s at most, the NHL 500, the NFL 2500 (4 games each; before: about 2–6 times as much)', () => [N.rise <= 300 && H.rise <= 500 && F.rise <= 2500, { N: N.rise, H: H.rise, F: F.rise }]);
  T('…and nearer the truth there too: NBA 4.5 s at most, the NHL 6, the NFL 12', () => [N.err <= 4.5 && H.err <= 6 && F.err <= 12, { N: N.err, H: H.err, F: F.err }]);
}

// ── 2. the estimate itself (clockEst): sightings in Real's shapes ──
{
  const S = load(['clockEst']), b = 1.75e12;
  const o = (period, left, t, x = {}) => ({ key: 'g:1', period, left, at: b + t * 1000, src: 'store', ...x });
  // a running stretch: sightings 5 s apart (Real's store sparse), each 5 s lower, ending at `end` at t = 30
  const runTo = (period, end, x) => Array.from({ length: 7 }, (_, i) => o(period, end + 30 - 5 * i, 5 * i, x));
  const at = s => b + s * 1000;
  T('2. NBA, the 4th with 1:30 left (the rule book\'s last 2:00): Real\'s last play at 1:30 and 6 s of silence — held at 1:30, not running (before: run on to 1:24)', () => { const e = S.clockEst(runTo(4, 90), at(36), 'nba'); return [e.left === 90 && e.running === false, e]; });
  T('…with 3:30 left (no late window, a normal share): Real\'s own stream runs at the real second for its usual gap (5 s), then waits — 3:25 after 20 s, never eased on (before: about 3:11)', () => { const e = S.clockEst(runTo(4, 210), at(50), 'nba'); return [e.left === 205 && e.running === false, e]; });
  T('…men\'s college: the 2nd half\'s last minute holds; the 1st half\'s last minute does not (it runs its 5 s first)', () => { const a = S.clockEst(runTo(2, 50), at(36), 'ncaam'), c = S.clockEst(runTo(1, 50), at(36), 'ncaam'); return [a.left === 50 && c.left === 45, [a.left, c.left]]; });
  T('…women\'s college: the 4th\'s last minute holds; the 3rd\'s does not', () => { const a = S.clockEst(runTo(4, 50), at(36), 'ncaaw'), c = S.clockEst(runTo(3, 50), at(36), 'ncaaw'); return [a.left === 50 && c.left === 45, [a.left, c.left]]; });
  T('…the NBA\'s overtime: its last 2:00 holds too', () => { const e = S.clockEst(runTo(5, 100), at(36), 'nba'); return [e.left === 100, e.left]; });
  // a store that sends its clock every second, then silence
  const perSec = (period, end) => Array.from({ length: 21 }, (_, i) => o(period, end + 20 - i, i));
  T('…a store sending its clock every second, in the late window: at most 1 s past its last push (1.8 s before), and still taken as stopped once its next second is 0.8 s late (DENSE_T1, 1.66)', () => {
    const e1 = S.clockEst(perSec(4, 80), at(21.5), 'nba'), e2 = S.clockEst(perSec(4, 80), at(25), 'nba');
    return [e1.left === 79 && e1.running === true && e2.left === 79 && e2.running === false, [e1, e2]]; });
  T('…the same store outside a late window: as 1.66 had it (1.8 s past the push, then stopped)', () => { const e = S.clockEst(perSec(2, 300), at(25), 'nba'); return [Math.abs(e.left - 298.2) < 1e-6 && e.running === false, e]; });
  T('…a move that is not the real second (10 s for 3 s of clock: a restart Real hasn\'t sent in full), Real\'s own: held at Real\'s number, never run at the share (before: run on)', () => {
    const obs = [...runTo(2, 400), o(2, 397, 40)]; const e = S.clockEst(obs, at(60), 'nba'); return [e.left === 397 && e.running === false && e.state === 'unknown', e]; });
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
done();
