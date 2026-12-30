// The projection lab, Dec 30 2026 — football points come in threes and sevens, and soccer goals one by one. Late in a quarter or a half a side's points, the total, the margin and
// the winner of that part were priced on a bell curve: NFL chances of 80 in 100 and more came in 8 in 100 less often than said (224 games). The projection is what it was; only
// the chance beside a line is made from the ways a side can still score. Hockey, basketball, college football, soccer's margins, whole games and overtime are as they were.
//   node tests/lab_part_points_unit.js        RP_FILE=<another copy of the script> shows it failing on an older one
const { load, check, done } = require('./_script'), fs = require('fs'), path = require('path');
const T = (globalThis.__lab = { sc: { for: 0, against: 0 }, r: [1, 1], st: 'on', f: 0.24 }), file = process.env.RP_FILE || path.join(__dirname, '..', 'real-predictor.user.js');
let src = fs.readFileSync(file, 'utf8'); const hook = (head, body) => { if (src.split(head).length !== 2) throw new Error(`not found once: ${head}`); src = src.replace(head, () => head + body); };
hook('  function sxTonight(sel, q) {', " if (globalThis.__lab) { const L = globalThis.__lab, c = L.sc; return { s: L.st, v: L.st === 'next' ? null : q.stat === 'tot' ? c.for + c.against : q.stat === 'mar' || q.stat === 'win' ? c.for - c.against : c[q.lens] ?? null }; }");
hook('  function sxNsTwo(sel, q) {', " if (globalThis.__lab) return { C: { f: globalThis.__lab.f, ot: globalThis.__lab.ot }, g: { h: { sc: 0 }, a: { sc: 0 } }, h: true };");
hook('  function sxNsPt(sel, q, X, W, part) {', " if (globalThis.__lab) return { r: globalThis.__lab.r, w: [6, 6], fs: [0, 0], by: 'est' };");
const S = load(['sxEstSd', 'sxTonight', 'sxStatBy'], {}, { src }), SC = { nfl: 'pts', ncaaf: 'pts', nba: 'pts', nhl: 'g', soccer: 'g' }, r3 = x => Math.round(x * 1000) / 1000;
/** A side's chance to go over a line in a part, with rest = [its own, the other's] still to come on average. A margin's line is asked as a spread is written. */
const ask = (sp, stat, part, line, o) => { Object.assign(T, { sc: { for: 0, against: 0 }, st: 'on', f: 0.24, ot: 0 }, o); const sel = { k: 't', sp, id: '9', tid: '9', n: 'A Side' }, q = { stat, part, lens: /^(?:tot|mar|win)$/.test(stat) ? 'game' : 'for', line: stat === 'mar' ? -line : stat === 'win' ? null : line }; return S.sxEstSd(sel, q, S.sxTonight(sel, q)); };
const near = (nm, x, a, b) => check(`${nm}: ${r3(x)}, between ${a} and ${b}`, x >= a && x <= b, true);

// a side with one point and a half to come on average, late in the 1st quarter: a score or nothing
{ const o = { r: [1.5, 1.5] }, p = L => ask('nfl', 'pts', 'q1', L, o).p;
  near('NFL, 1.5 to come, over 0.5: about one side in four scores at all', p(0.5), 0.2, 0.35);
  check('…over 1.5 is the same thing: nobody scores one point', Math.abs(p(0.5) - p(1.5)) < 0.01, true);
  near('…over 5.5 takes a touchdown, and that is no rarity', p(5.5), 0.1, 0.2);
  check('…a harder line is never likelier', [0.5, 1.5, 2.5, 3.5, 6.5, 7.5, 9.5, 13.5].every((L, i, A) => !i || p(L) <= p(A[i - 1]) + 1e-9), true); }
{ const o = { r: [1.5, 1.5], sc: { for: 7, against: 3 } };
  near('NFL total, 3 to come, 10 stand, over 10.5', ask('nfl', 'tot', 'q1', 10.5, o).p, 0.35, 0.55);
  near('NFL margin, 4 ahead: to win the part by more than 3.5', ask('nfl', 'mar', 'q1', 3.5, o).p, 0.65, 0.82);
  const w = ask('nfl', 'win', 'q1', null, o).p, m = ask('nfl', 'mar', 'q1', -0.5, o).p, m1 = ask('nfl', 'mar', 'q1', 0.5, o).p; check(`the winner's chance (${r3(w)}) lies between ahead by a point (${r3(m1)}) and not behind (${r3(m)})`, w >= m1 - 1e-3 && w <= m + 1e-3, true);
  const a = ask('nfl', 'win', 'q1', null, { r: [2, 3], sc: { for: 3, against: 7 } }).p, b = ask('nfl', 'win', 'q1', null, { r: [3, 2], sc: { for: 7, against: 3 } }).p; check(`one side's ${r3(a)} and the other's ${r3(b)} make one`, Math.abs(a + b - 1) < 0.002, true); }
near('soccer, 0.2 of a goal to come, over 0.5: 1 − e^−0.2', ask('soccer', 'g', 'h1', 0.5, { r: [0.2, 0.3], f: 0.4 }).p, 0.175, 0.187);
near('soccer total, 0.5 to come, over 1.5', ask('soccer', 'tot', 'h1', 1.5, { r: [0.2, 0.3], f: 0.4 }).p, 0.085, 0.095);
check('what they have is over the line: certain', ask('nfl', 'pts', 'q1', 6.5, { sc: { for: 7, against: 0 } }).p, 1);
{ const z = ask('nfl', 'pts', 'q1', 6.5, { r: [2.25, 1], sc: { for: 3, against: 0 } }); check('the projection is what stands and what is to come', Math.abs(z.v - 5.25) < 1e-9, true); }
// left alone, to the digit: these numbers are the script's before the change
const OLD = [0.034, 0.091, 0.053, 0.976, 0.5, 0.5, 0.105, 0.187, 0.401, 0.83];
const asIs = () => [['ncaaf', 'pts', 'q1', 3.5], ['ncaaf', 'mar', 'q1', 2.5], ['nba', 'pts', 'q1', 3.5], ['nhl', 'g', 'p1', 0.5], ['nhl', 'mar', 'p1', 0.5], ['soccer', 'mar', 'h1', 0.5], ['nfl', 'pts', 'ot', 3.5], ['nfl', 'mar', 'ot', 2.5], ['nfl', 'pts', 'full', 3.5], ['soccer', 'g', 'full', 0.5]].map(([sp, k, pt, L]) => [`${sp} ${k} ${pt} over ${L}`, r3((ask(sp, k, pt, L, { r: [1.5, 1], ot: pt === 'ot' ? 1 : 0 }) || {}).p ?? -1)]);
if (process.env.SHOW) console.log(JSON.stringify(asIs().map(x => x[1])));
asIs().forEach(([nm, p], i) => check(`left as it was: ${nm}`, p, OLD[i]));
done();
