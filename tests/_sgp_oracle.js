// 1.30 — exact prices the same-game combos' simulation is held against (tests/v132_sgp_model_unit.js). Plain Node, no script needed:
//  - soccer: each side's goals from here negative-binomial (size, mean — as sideDist's NB) or Poisson (no size), every goal in the 1st
//    half with chance p (the part's weight), the two sides independent → the exact joint of (away 1st half, away 2nd, home 1st, home 2nd);
//  - NHL: each side's goals Poisson (sideDist's [[1, 1]]), a level regulation end settled by one goal on a coin — the tracker's nhlOne;
//  - basketball: the regulation total T and margin D independent normals, A = (T + D) / 2 — P(A > a, T > t) by numeric integration.
'use strict';
const lgam = x => { // log Γ(x), Lanczos
  const g = 7, c = [0.99999999999980993, 676.5203681218851, -1259.1392167224028, 771.32342877765313, -176.61502916214059, 12.507343278686905, -0.13857109526572012, 9.9843695780195716e-6, 1.5056327351493116e-7];
  if (x < 0.5) return Math.log(Math.PI / Math.sin(Math.PI * x)) - lgam(1 - x);
  x -= 1; let a = c[0]; const t = x + g + 0.5; for (let i = 1; i < 9; i++) a += c[i] / (x + i);
  return 0.5 * Math.log(2 * Math.PI) + (x + 0.5) * Math.log(t) - t + Math.log(a);
};
/** P(n) for a side's count from here: NB(size, mean) — size null or 0: Poisson(mean). */
function countPmf(mean, size, nMax = 40) {
  const out = new Float64Array(nMax + 1);
  if (!(mean > 0)) { out[0] = 1; return out; }
  if (size > 0) { const q = mean / (size + mean); for (let n = 0; n <= nMax; n++) out[n] = Math.exp(lgam(n + size) - lgam(size) - lgam(n + 1) + size * Math.log(1 - q) + n * Math.log(q)); }
  else { let p = Math.exp(-mean); for (let n = 0; n <= nMax; n++) { out[n] = p; p *= mean / (n + 1); } }
  return out;
}
const lchoose = (n, k) => lgam(n + 1) - lgam(k + 1) - lgam(n - k + 1);
/** One side's (1st-half, 2nd-half) goals: P[x1][x2]. */
function halvesPmf(mean, size, p1, nMax = 30) {
  const pn = countPmf(mean, size, nMax), P = Array.from({ length: nMax + 1 }, () => new Float64Array(nMax + 1));
  for (let n = 0; n <= nMax; n++) for (let x1 = 0; x1 <= n; x1++) P[x1][n - x1] += pn[n] * Math.exp(lchoose(n, x1) + (x1 ? x1 * Math.log(p1) : 0) + (n - x1 ? (n - x1) * Math.log(1 - p1) : 0));
  return P;
}
/** The soccer grid: prob(ok) with ok(a1, a2, h1, h2) over the goals still to come in each half (the score now added by the caller). */
function soccerGrid({ ra, rh, szA = null, szH = null, pA, pH, nMax = 22 }) {
  const A = halvesPmf(ra, szA, pA, nMax), H = halvesPmf(rh, szH, pH, nMax);
  const cellsA = [], cellsH = [];
  for (let x1 = 0; x1 <= nMax; x1++) for (let x2 = 0; x1 + x2 <= nMax; x2++) { if (A[x1][x2] > 1e-14) cellsA.push([x1, x2, A[x1][x2]]); if (H[x1][x2] > 1e-14) cellsH.push([x1, x2, H[x1][x2]]); }
  return { prob(ok) { let s = 0; for (const [a1, a2, pa] of cellsA) for (const [h1, h2, ph] of cellsH) if (ok(a1, a2, h1, h2)) s += pa * ph; return s; } };
}
/** NHL: the final (A, H) from a regulation of independent Poisson rests, level settled by one goal on a coin. */
function nhlConv({ a = 0, h = 0, ra, rh, nMax = 25, J = null }) { // (J — 1.70.1 (n): the state walk's own joint of each side's goals added, [x, y, chance], in place of the two Poissons)
  const pa = J ? null : countPmf(ra, null, nMax), ph = J ? null : countPmf(rh, null, nMax), cells = [], tot = J ? J.reduce((u, e) => u + e[2], 0) : 1;
  const grid = J ? J.map(([x, y, p]) => [x, y, p / tot]) : [].concat(...Array.from({ length: nMax + 1 }, (_, x) => Array.from({ length: nMax + 1 }, (_, y) => [x, y, pa[x] * ph[y]])));
  for (const [x, y, p] of grid) {
    if (p < 1e-15) continue;
    const A = a + x, H = h + y;
    if (A === H) { cells.push([A + 1, H, p / 2, A, H]); cells.push([A, H + 1, p / 2, A, H]); } else cells.push([A, H, p, A, H]);
  }
  return { prob(ok) { let s = 0; for (const [A, H, p, rA, rH] of cells) if (ok(A, H, rA, rH)) s += p; return s; } };
}
const phi = x => 0.5 * (1 + erf(x / Math.SQRT2));
function erf(x) { // (Abramowitz–Stegun 7.1.26 is too coarse here: a series / continued fraction to ~1e-12)
  const s = Math.sign(x), z = Math.abs(x);
  if (z < 3) { let sum = z, term = z, n = 0; for (;;) { n++; term *= (-z * z) / n; const t = term / (2 * n + 1); sum += t; if (Math.abs(t) < 1e-16) break; } return s * (2 / Math.sqrt(Math.PI)) * sum; }
  let f = 0; for (let n = 60; n >= 1; n--) f = (n / 2) / (z + f); return s * (1 - Math.exp(-z * z) / Math.sqrt(Math.PI) / (z + f));
}
/** Basketball: P(A > a, T > t) with T ~ N(mT, sT²), D ~ N(mD, sD²) independent and A = (T + D) / 2 (regulation). */
function hoopsJoint({ mT, mD, sT, sD, a, t }) {
  // A > a ⟺ D > 2a − T: integrate over T > t of φ_T(T) · P(D > 2a − T)
  const lo = Math.max(t, mT - 9 * sT), hi = mT + 9 * sT; if (!(hi > lo)) return 0;
  const n = 4000, h = (hi - lo) / n; let s = 0;
  for (let i = 0; i <= n; i++) { const T = lo + i * h, w = i === 0 || i === n ? 1 : i % 2 ? 4 : 2, f = Math.exp(-0.5 * ((T - mT) / sT) ** 2) / (sT * Math.sqrt(2 * Math.PI)); s += w * f * (1 - phi((2 * a - T - mD) / sD)); }
  return (s * h) / 3;
}
module.exports = { countPmf, halvesPmf, soccerGrid, nhlConv, hoopsJoint, phi };
