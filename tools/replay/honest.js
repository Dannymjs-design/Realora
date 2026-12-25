// tools/replay/honest.js (the model remaster) — how honest the chances of a run3.js result are: what was SAID against what CAME, by band (60–69, 70–79, 80 and
// over) and by the slope with its range; the low lines alone; the quarters and halves; the players' first quarter. score3.js --page prints it. A module:
// no file is written, nothing is asked of anyone.
// A LOOK is one line at one moment: [the side at 50 % or more, whether it came, the Over's chance, whether the Over came]. The looks of a cell:
//   total, margin   the tape's ladder of lines round the number (run3.js --series=30 --tape), a phase thinned to about 12 moments a game; a line the score
//                   has passed, or that ends level, is left out;
//   winner (home)   the home side's chance to win at every state (soccer: to win or not; elsewhere a drawn game is left out);
//   props, side counts, and each family of them    the row's three lines at every moment it was priced; `props, line ≤ 1.5` and `≤ 2.5` the low ones alone.
// BAND: a game's looks in it averaged first, then the games; ± is 1.645 standard errors of (came − said) by game; from 8 games on.
// SLOPE: of what came on the log-odds of what was said, through a free middle, each game weighing the same: 1 is honest, under 1 too sure. Its range is the
//   middle 90 % of 60 draws of whole games, from one stream over a result's cells in their order: the very draws of the remaster's BASELINE.md.
// PARTS (run3.js --parts): a quarter, a half or a period before the game, as it begins and half way: its own number and a ladder of lines round it, against
//   Real's period rows. Bands there are over all looks together (from 20), their ± half the range of 200 draws of whole games.
'use strict';
const { REG_S, SEED, mean, rng, pairedOf } = require('./measure');
const PH = ['Pre', 'Early', 'Mid', 'Late'], BAND = [[0.5, 0.6], [0.6, 0.7], [0.7, 0.8], [0.8, 0.9], [0.9, 0.995], [0.8, 0.995]], LOW = [1.5, 2.5], WHO = 'winner (home)';
const phOf = (f, k) => (k === 'kick' || f === 0 ? 'Pre' : f <= 1 / 3 ? 'Early' : f <= 2 / 3 ? 'Mid' : f < 1 ? 'Late' : null);
const sdv = a => { const m = mean(a); return Math.sqrt(a.reduce((x, y) => x + (y - m) ** 2, 0) / Math.max(1, a.length - 1)); }, clip = p => Math.min(0.999, Math.max(0.001, p)), logit = p => Math.log(p / (1 - p));
const bandName = ([x, y]) => `${Math.round(100 * x)}–${y > 0.99 ? 100 : Math.round(100 * y)}`;

// ---------------------------------------------------------------- a result → its looks: cell → phase → game → [look]
/** mate: the other arm's result — then the players' and sides' rows and the winner alone, and only the looks both arms priced (the ladders stand round each arm's own number: no pairs). */
function cellsOf(J, mate = null) {
  const G = new Map(), M = mate && new Map((mate.games || []).map(g => [g.key, g]));
  const put = (name, ph, g, p, y) => { if (!(p > 0.0005 && p < 0.9995) || y == null) return; if (!G.has(name)) G.set(name, new Map()); const a = G.get(name); if (!a.has(ph)) a.set(ph, new Map()); const b = a.get(ph); if (!b.has(g)) b.set(g, []); b.get(g).push(p >= 0.5 ? [p, y, p, y] : [1 - p, 1 - y, p, y]); };
  for (const g of J.games || []) {
    const h = M ? M.get(g.key) : null; if (!g.final || (M && !h)) continue; const reg = REG_S[g.sport], ch = !M && g.series && g.series.ch;
    if (ch) { // (a look of the tape: [at, seconds played, period, away, home, total, margin, [line, P(under), …], [home margin past, P, …], …])
      const by = {}; ch.forEach((c, i) => { const ph = i === 0 ? 'Pre' : phOf(c[1] / reg, ''); if (ph) (by[ph] = by[ph] || []).push(c); });
      for (const [ph, C] of Object.entries(by)) { const st = Math.max(1, Math.floor(C.length / 12)); C.filter((_, i) => i % st === 0).forEach(c => {
        for (let i = 0; i < (c[7] || []).length; i += 2) { const L = c[7][i]; if (L < c[3] + c[4] || (Number.isInteger(L) && L === g.final.T)) continue; put('total', ph, g.key, 1 - c[7][i + 1], g.final.T > L ? 1 : 0); }
        for (let i = 0; i < (c[8] || []).length; i += 2) { const x = c[8][i]; if (Number.isInteger(x) && x === g.final.M) continue; put('margin', ph, g.key, c[8][i + 1], g.final.M > x ? 1 : 0); }
      }); }
    }
    (g.states || []).forEach((s, i) => { const ph = phOf(s.f, s.k); if (!ph || s.pH == null || (g.final.M === 0 && g.sport !== 'soccer')) return; if (h) { const z = (h.states || [])[i]; if (!z || z.f !== s.f || z.pH == null) return; } put(WHO, ph, g.key, s.pH, g.final.M > 0 ? 1 : 0); });
    const R = h ? new Map((h.rows || []).map(r => [r.id, r])) : null;
    for (const r of g.rows || []) {
      if (r.fin == null || r.thin) continue; const z = R && R.get(r.id); if (R && (!z || z.thin || z.L.join() !== r.L.join())) continue; const k = r.kind === 'prop' ? 'props' : 'side counts';
      r.v.forEach((v, i) => { if (!v) return; const [f, , , kd] = g.ps[i], ph = phOf(f, kd); if (!ph) return; const w = z ? z.v[i] : null; if (z && !w) return;
        for (let j = 0; j < 3; j++) { const L = r.L[j], p = v[3 + j]; if (L == null || p == null || (z && w[3 + j] == null) || (j && L === r.L[0]) || (j === 2 && L === r.L[1])) continue; const y = r.fin > L ? 1 : 0; put(k, ph, g.key, p, y); put(`${k}: ${r.fam}`, ph, g.key, p, y); if (k === 'props') for (const lo of LOW) if (L <= lo) put(`props, line ≤ ${lo}`, ph, g.key, p, y); } });
    }
  }
  return G;
}

// ---------------------------------------------------------------- one cell
/** The logistic line through [log-odds, came, weight] → { a, s } or null. */
function fit(P) {
  let a = 0, s = 1; for (let it = 0; it < 25; it++) { let g0 = 0, g1 = 0, h0 = 0, h1 = 0, h2 = 0; for (const [x, y, w] of P) { const q = 1 / (1 + Math.exp(-(a + s * x))), v = w * q * (1 - q); g0 += w * (y - q); g1 += w * (y - q) * x; h0 += v; h1 += v * x; h2 += v * x * x; } const D = h0 * h2 - h1 * h1; if (!(D > 1e-9)) return null; const da = (h2 * g0 - h1 * g1) / D, ds = (h0 * g1 - h1 * g0) / D; a += da; s += ds; if (Math.abs(da) + Math.abs(ds) < 1e-7) break; }
  return Number.isFinite(s) ? { a, s } : null;
}
/** A game's looks as the line's points, thinned to about `cap`, each game weighing the same. */
const ptsOf = (gs, cap = 200) => gs.map(L => { const w = 1 / L.length, st = Math.max(1, Math.floor(L.length / cap)); return L.filter((_, i) => i % st === 0).map(([, , p, y]) => [logit(clip(p)), y, w * st]); });
const drawn = (pts, rnd) => { const D = []; for (let i = 0; i < pts.length; i++) for (const x of pts[Math.floor(rnd() * pts.length)]) D.push(x); return D; };
function slopeOf(gs, rnd, draws = 60) {
  const pts = ptsOf(gs), f0 = fit(pts.flat()); if (!f0) return null; const R = []; for (let b = 0; b < draws; b++) { const q = fit(drawn(pts, rnd)); if (q) R.push(q.s); } R.sort((x, y) => x - y);
  return { s: +f0.s.toFixed(3), lo: +R[Math.floor(0.05 * R.length)].toFixed(3), hi: +R[Math.floor(0.95 * R.length)].toFixed(3), a: +f0.a.toFixed(3) };
}
/** A band of a cell: a game's looks in it averaged first → [[said, came, looks] a game]. */
const inBand = (gs, [x, y]) => gs.map(L => { const z = L.filter(q => q[0] >= x && q[0] < y); return z.length ? [mean(z.map(q => q[0])), mean(z.map(q => q[1])), z.length] : null; });
const brierG = L => mean(L.map(q => (q[2] - q[3]) ** 2)), llG = L => mean(L.map(q => -(q[3] * Math.log(clip(q[2])) + (1 - q[3]) * Math.log(1 - clip(q[2])))));
function cellOf(gs, rnd, draws) {
  const slope = slopeOf(gs, rnd, draws), bands = BAND.map(b => { const c = inBand(gs, b).filter(Boolean); return c.length >= 8 ? { band: bandName(b), said: +(100 * mean(c.map(q => q[0]))).toFixed(1), came: +(100 * mean(c.map(q => q[1]))).toFixed(1), ci: +((100 * 1.645 * sdv(c.map(q => q[1] - q[0]))) / Math.sqrt(c.length)).toFixed(1), games: c.length, looks: c.reduce((a, q) => a + q[2], 0) } : null; });
  return { games: gs.length, looks: gs.reduce((a, L) => a + L.length, 0), brier: +mean(gs.map(brierG)).toFixed(4), logloss: +mean(gs.map(llG)).toFixed(4), over: [2, 3].map(i => +(100 * mean(gs.map(L => mean(L.map(q => q[i]))))).toFixed(1)), slope, bands };
}
/** BASELINE.md's stream of draws. */
function stream(seed = 20261225) { let s = seed; return () => { s = (Math.imul(s, 1664525) + 1013904223) >>> 0; return s / 4294967296; }; }
/** Every cell of 10 games or more → { name: { phase: cellOf } }. */
function grade(G, { rnd = stream(), draws = 60, least = 10 } = {}) { const o = {}; for (const [name, P] of G) for (const ph of PH) { const by = P.get(ph); if (by && by.size >= least) (o[name] = o[name] || {})[ph] = cellOf([...by.values()], rnd, draws); } return o; }

// ---------------------------------------------------------------- two arms
/** How much further from what came a band is in the new arm: |came − said| now less |came − said| before, in points, with its 90 % range by game. */
function bandPair(b, c, x) {
  const B = inBand(b, x), C = inBand(c, x), gap = (Z, I) => { let s = 0, n = 0; for (const i of I) { const z = Z[i]; if (z) { s += z[1] - z[0]; n++; } } return n ? (100 * s) / n : NaN; }, n = B.length, I0 = B.map((_, i) => i), at = Math.abs(gap(C, I0)) - Math.abs(gap(B, I0));
  if (!Number.isFinite(at) || Math.min(B.filter(Boolean).length, C.filter(Boolean).length) < 8) return null; const R = rng(SEED), o = [];
  for (let t = 0; t < 1000; t++) { const I = I0.map(() => Math.floor(R() * n)), v = Math.abs(gap(C, I)) - Math.abs(gap(B, I)); if (Number.isFinite(v)) o.push(v); } o.sort((p, q) => p - q);
  return { band: bandName(x), base: gap(B, I0), cand: gap(C, I0), d: at, lo: o[Math.floor(0.05 * o.length)], hi: o[Math.ceil(0.95 * o.length) - 1] };
}
/** The slope's distance from 1 in the new arm less the old one's, the same games drawn in both. */
function slopePair(b, c, draws = 100) {
  const P = ptsOf(b, 100), Q = ptsOf(c, 100), f = fit(P.flat()), g = fit(Q.flat()); if (!f || !g) return null; const R = rng(SEED), o = [];
  for (let t = 0; t < draws; t++) { const X = [], Y = []; for (let i = 0; i < P.length; i++) { const k = Math.floor(R() * P.length); for (const x of P[k]) X.push(x); for (const x of Q[k]) Y.push(x); } const u = fit(X), v = fit(Y); if (u && v) o.push(Math.abs(v.s - 1) - Math.abs(u.s - 1)); } o.sort((p, q) => p - q);
  return o.length ? { base: f.s, cand: g.s, d: Math.abs(g.s - 1) - Math.abs(f.s - 1), lo: o[Math.floor(0.05 * o.length)], hi: o[Math.ceil(0.95 * o.length) - 1] } : null;
}
/** Two arms' results on the looks both priced → { name: { phase: { games, brier, ll, bands: [60s, 70s, 80+], slope } } }, every Δ = new less old (minus is better). */
function pairs(J, K, { least = 10 } = {}) {
  const B = cellsOf(J, K), C = cellsOf(K, J), o = {};
  for (const [name, P] of B) for (const ph of PH) { const x = P.get(ph), y = C.get(name) && C.get(name).get(ph); if (!x || !y) continue; const k = [...x.keys()].filter(g => y.has(g)); if (k.length < least) continue; const b = k.map(g => x.get(g)), c = k.map(g => y.get(g)), m = (L, f) => new Map(L.map((l, i) => [k[i], f(l)]));
    (o[name] = o[name] || {})[ph] = { games: k.length, brier: pairedOf(m(b, brierG), m(c, brierG)), ll: pairedOf(m(b, llG), m(c, llG)), bands: [1, 2, 5].map(i => bandPair(b, c, BAND[i])), slope: slopePair(b, c) }; }
  return o;
}

// ---------------------------------------------------------------- the quarters and halves (run3.js --parts: games[].parts)
const PBAND = [[0.6, 0.7, '60–70'], [0.7, 0.8, '70–80'], [0.8, 1.01, '80–100']];
/** A result's parts → Map('1st Quarter|before the game' → its rows, a game each). */
function partsOf(J) { const o = new Map(); for (const g of J.games || []) for (const r of g.parts || []) { const k = `${r.part}|${r.when}`; if (!o.has(k)) o.set(k, []); o.get(k).push({ g: g.key, ...r }); } return o; }
/** A part's ladder → one list of [p, came, weight] a game. */
const partG = (R, key, fin) => { const G = []; for (const r of R) { const P = []; for (const [L, p] of r[key]) if (p != null && r[fin] !== L) P.push([Math.min(1 - 1e-4, Math.max(1e-4, p)), r[fin] > L ? 1 : 0]); if (P.length) G.push(P.map(([p, y]) => [p, y, 1 / P.length])); } return G; };
const partSlope = F => { const x = fit(F.filter(([p]) => p > 0.01 && p < 0.99).map(([p, y, w]) => [logit(p), y, w])); return x ? x.s : NaN; };
const partBand = (G, [lo, hi]) => { let s = 0, c = 0, n = 0; for (const L of G) for (const [p, y] of L) { const a = Math.max(p, 1 - p); if (a < lo || a >= hi) continue; s += a; c += p >= 0.5 ? y : 1 - y; n++; } return n >= 20 ? [s / n, c / n, n] : null; };
/** The range of a figure over whole games: 200 draws. pick(n): a whole number under n. */
const rangeOf = (G, f, pick, draws = 200) => { const r = []; for (let t = 0; t < draws; t++) { const L = []; for (let i = 0; i < G.length; i++) L.push(G[pick(G.length)]); const v = f(L); if (v != null && Number.isFinite(v)) r.push(v); } r.sort((x, y) => x - y); return r.length ? [r[Math.floor(0.05 * r.length)], r[Math.floor(0.95 * r.length) - 1]] : [NaN, NaN]; };
/** One part at one moment → { games, T: { mae, rmse, lean, brier, ll, slope: { s, lo, hi }, bands }, M: the same }. */
function partCell(R, pick) {
  const o = { games: R.length }; if (!pick) { const r = rng(SEED); pick = n => Math.floor(r() * n); }
  for (const [k, lad, fin] of [['T', 'L', 'fT'], ['M', 'S', 'fM']]) {
    const X = R.filter(r => r[k] != null).map(r => r[k] - r[fin]), G = partG(R, lad, fin), F = G.flat(), W = F.reduce((a, x) => a + x[2], 0), c = o[k] = { mae: mean(X.map(Math.abs)), rmse: Math.sqrt(mean(X.map(x => x * x))), lean: mean(X) }; if (!G.length) continue;
    c.brier = F.reduce((a, [p, y, w]) => a + w * (p - y) ** 2, 0) / W; c.ll = -F.reduce((a, [p, y, w]) => a + w * (y ? Math.log(p) : Math.log(1 - p)), 0) / W;
    const [lo, hi] = [partSlope(F), rangeOf(G, L => partSlope(L.flat()), pick)].flatMap((v, i) => (i ? v : [])); c.slope = { s: partSlope(F), lo, hi };
    c.bands = PBAND.map(b => { const z = partBand(G, b); if (!z) return null; const e = rangeOf(G, L => (partBand(L, b) || [])[1], pick); return { band: b[2], said: +(100 * z[0]).toFixed(1), came: +(100 * z[1]).toFixed(1), ci: +((100 * (e[1] - e[0])) / 2).toFixed(1), looks: z[2] }; });
  }
  return o;
}
module.exports = { PH, BAND, WHO, cellsOf, cellOf, grade, stream, fit, slopeOf, inBand, bandPair, slopePair, pairs, partsOf, partG, partCell, phOf, brierG, llG };
