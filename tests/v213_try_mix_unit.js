// 1.84.23 — football in play, measured on finished games (Dec 25 2026): what is still to come of a passer's throws and of a side's passing yards.
//  1. a passer's throws go by how the side mixes throws and runs (what the player usually throws, and tonight's mix), not by the league's throws a game;
//  2. the NFL: late, a side ahead throws less than the score rule already says;  3. a side's passing yards go by the score, as its passer's do;
//  4. what none of it touches: every other league, runs, targets, the numbers before a game, who has been taken over from.
// Every check but those marked (guard) fails on 1.84.22: `git show a3f4dcb:real-predictor.user.js > /tmp/b.js`, then RP_FILE=/tmp/b.js.
const { check, done, load } = require('./_script'), { gitShow, noHistory } = require('./_git'), fs = require('fs'), os = require('os'), path = require('path');
const T = (name, f) => { let ok = false, d; try { [ok, d] = f(); } catch (e) { d = String(e && e.stack || e).slice(0, 400); } check(name, !!ok, d); };
const NAMES = ['~sxEnRest', '~sxEnTry', '~sxEnTs', '~sxEnSide'], S = load(NAMES, {}, { file: process.env.RP_FILE || undefined });
const QB = (u, o = {}) => ({ mu: u, n: 8, pos: 'QB', M: 0, U: { patt: u, car: 3, tgt: 0 }, of: {}, ...o }), RB = { mu: 16, n: 8, pos: 'RB', M: 0, U: { car: 16, patt: 0, tgt: 2 }, of: {} };
// f of the game gone, the side's throws and runs so far, the score [us, them]
const at = (f, p, c, sc, o = {}) => ({ f, el: 60 * f, left: 60 * (1 - f), per: Math.min(4, 1 + Math.floor(f * 4)), has: 0, m: null, sc, side: { patt: p, car: c, tgt: p }, use: { patt: p, car: 3 }, lead: 1, ...o });
const q = (sp, u, N) => S.sxEnRest(sp, 'patt', QB(u), N);
const r2 = x => +x.toFixed(2);

/* ---- 1: the mix */
for (const [sp, n, hi, lo] of [['ncaaf', '1a college', 42, 22], ['nfl', '1b the NFL', 40, 25]]) T(`${n}: a passer who usually throws ${hi} has more throws to come than one who throws ${lo}, a quarter in and at half time, their sides having thrown and run the same`, () => { const G = [[0.25, 8, 8], [0.5, 16, 15]].map(([f, p, c]) => [q(sp, hi, at(f, p, c, [7, 7])), q(sp, lo, at(f, p, c, [7, 7]))]); return [G.every(([a, b]) => a > b * 1.08 && a < b * 1.6), G.map(g => g.map(r2))]; });
T('1c a side that has run far more than it throws tonight throws less from here than one that has thrown far more', () => { const x = ['ncaaf', 'nfl'].map(sp => [q(sp, 32, at(0.5, 24, 9, [14, 14])), q(sp, 32, at(0.5, 9, 24, [14, 14]))]); return [x.every(([a, b]) => a > b * 1.2), x.map(g => g.map(r2))]; });
T('1d the usual player on the usual side: as it was, near enough (guard)', () => { const x = [['ncaaf', 30, 31.5], ['nfl', 33, 27]].map(([sp, p, c]) => { const N = at(0.5, Math.round(p * S.sxEnTs('patt', 0.5, sp)), Math.round(c * S.sxEnTs('car', 0.5, sp)), [14, 14]); return q(sp, p, N) / (p * (1 - S.sxEnTs('patt', 0.5, sp))); }); return [x.every(v => Math.abs(v - 1) < 0.08), x]; });
T('1e the yards go with the throws', () => { const y = u => S.sxEnRest('ncaaf', 'pyds', { ...QB(u), mu: 240 }, at(0.25, 7, 8, [7, 7])) / 240 * u, a = y(42) / y(22); return [a > 1.08, a]; });
T('1f never without end, whatever was thrown (guard)', () => { const N = ['nfl', 'ncaaf'].flatMap(sp => [[0, 40], [45, 0], [0, 0]].map(([p, c]) => q(sp, 30, at(0.5, p, c, [10, 10])))); return [N.every(x => Number.isFinite(x) && x > 4 && x < 36), N.map(r2)]; });

/* ---- 2: the NFL, late */
const old = gitShow('d2271b3') || gitShow('4cc417f'), tmp = path.join(os.tmpdir(), `v213-${process.pid}.js`); if (old) fs.writeFileSync(tmp, old);
const had = !!old, F0 = had ? load(NAMES, {}, { file: tmp }) : S; if (had) fs.unlinkSync(tmp);
const was = (sp, k, P, N) => F0.sxEnRest(sp, k, P, N), of = (sp, k, P, N) => S.sxEnRest(sp, k, P, N) / was(sp, k, P, N);
if (!had) noHistory(check, '4cc417f', '2 to 4: what moved and what didn\'t against 1.84.20');
else {
  const late = d => at(0.75, 24, 20, [20 + d, 20]), lvl = of('nfl', 'patt', QB(33), late(0));
  T('2a three quarters in: nine ahead or more, 0.77 of what a level score has; four ahead 0.9; behind as level', () => { const x = [12, 9, 4, 0, -10].map(d => r2(of('nfl', 'patt', QB(33), late(d)) / lvl)); return [x.join() === '0.77,0.77,0.9,1,1', x]; });
  T('2b it comes in from 0.4 of the game on, a little at a time: nothing before, and no step anywhere', () => { const w = f => { const N = d => at(f, Math.round(33 * f), Math.round(27 * f), [20 + d, 20]); return of('nfl', 'patt', QB(33), N(10)) / of('nfl', 'patt', QB(33), N(0)); }; let step = 0; for (let f = 0.02; f < 0.98; f += 0.01) step = Math.max(step, Math.abs(w(f + 0.01) - w(f))); return [Math.abs(w(0.2) - 1) < 1e-9 && Math.abs(w(0.4) - 1) < 1e-9 && w(0.6) < 0.9 && w(0.95) < w(0.6) && step < 0.01, [w(0.2), w(0.4), w(0.6), w(0.95), step]]; });
  T('2c not in college (guard)', () => { const x = [14, 0].map(d => of('ncaaf', 'patt', QB(30), late(d))); return [Math.abs(x[0] - x[1]) < 1e-9, x]; });

  /* ---- 3: a side's passing yards */
  const side = (sp, k, sc, f = 0.75) => S.sxEnSide(sp, k, k === 'pyds' ? 230 : 120, { f, has: k === 'pyds' ? 190 : 80, sc }, 0, 1), side0 = (sp, k, f = 0.75) => F0.sxEnSide(sp, k, k === 'pyds' ? 230 : 120, { f, has: k === 'pyds' ? 190 : 80 }, 0, 1);
  T('3a ahead by 14 after three quarters a side has far fewer passing yards to come than one behind by 14, in both leagues; it was the same number', () => { const x = ['nfl', 'ncaaf'].map(sp => [side(sp, 'pyds', [28, 14]), side(sp, 'pyds', [14, 28]), side0(sp, 'pyds')]); return [x.every(([a, b, o]) => a < 0.75 * o && b > 1.15 * o), x.map(g => g.map(r2))]; });
  T('3b level: as it was; its runs too, whatever the score (guard)', () => { const x = ['nfl', 'ncaaf'].flatMap(sp => [side(sp, 'pyds', [14, 14]) - side0(sp, 'pyds'), side(sp, 'ruyds', [28, 14]) - side0(sp, 'ruyds'), side(sp, 'ruyds', [3, 28]) - side0(sp, 'ruyds')]); return [x.every(v => Math.abs(v) < 1e-9), x]; });
  T('3c the same pull as its passer\'s own yards have', () => { const p = d => S.sxEnRest('ncaaf', 'patt', QB(30), late(d)), x = [10, -10].map(d => [p(d) / p(0), side('ncaaf', 'pyds', [20 + d, 20]) / side('ncaaf', 'pyds', [20, 20])]); return [x.every(([a, b]) => Math.abs(a / b - 1) < 0.02), x]; });

  /* ---- 4: what none of it touches */
  T('4a a runner\'s carries and a receiver\'s targets, ahead and behind: to the last digit (measured, and not better) (guard)', () => { const P = { mu: 60, n: 8, pos: 'WR', M: 0, U: { tgt: 8, car: 0, patt: 0 }, of: {} }, x = ['nfl', 'ncaaf'].flatMap(sp => [12, 0, -12].flatMap(d => [of(sp, 'reyds', P, { ...late(d), lead: null, use: { tgt: 6 } }), of(sp, 'car', RB, { ...late(d), lead: null, use: { car: 12 } })])); return [x.every(v => v === 1), x]; });
  T('4b before the game, and a passer another has taken over from: as they were (guard)', () => { const x = [of('nfl', 'patt', QB(33), at(0, 0, 0, [0, 0])), of('ncaaf', 'patt', QB(30), at(0, 0, 0, [0, 0])), of('ncaaf', 'patt', QB(30), at(0.4, 9, 24, [14, 14], { lead: -1, use: { patt: 9 } }))]; return [x.every(v => Math.abs(v - 1) < 1e-9), x]; });
  T('4c basketball, hockey, soccer, baseball: to the last digit (guard)', () => { const N = { f: 0.6, el: 28, left: 20, per: 3, has: 6, m: 20, sc: [60, 44], use: {}, side: {}, lead: null }, P = { mu: 11, n: 20, pos: 'F', M: 32, U: {}, of: {} }, x = [['nba', 'pts'], ['ncaam', 'reb'], ['nhl', 'sog'], ['nhl', 'sv'], ['soccer', 'sh'], ['mlb', 'h']].map(([sp, k]) => { const n = k === 'sv' ? { ...N, sc: [2, 2] } /* (a goalie's go by the score since 1.84.24: v215) */ : N; return S.sxEnRest(sp, k, P, n) === was(sp, k, P, n); }); return [x.every(Boolean), x]; });
}
done();
