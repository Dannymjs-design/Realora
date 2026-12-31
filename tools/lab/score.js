// tools/lab/score.js — THE JUDGE. Frozen before the first idea (frozen.json holds its md5; bench.js stops if a byte of it differs). Nobody edits it.
// What it measures is sxl_cmp.js's, to the digit: a miss is (number − final) in shares of the player's number before the game (a side's: of FIX, the usual spread of that number); the even 30-second grid alone; within a game all looks
// weigh the same, then every GAME weighs one. Only numbers a line would be about (sxl_score.js inPool) whose rebuilt count ends on Real's final.
// Four numbers are judged on the very same looks: today's (b), the technique's (c), a plain cut of the same size (k: what is still to come times one constant a stat, part and third), and the technique's own scrambled twin (s: the same changes,
// handed to somebody else of the same stat and part in another game, at another moment of the same third).
// A SEARCH PASS (all): squared miss smaller than today's, z >= Z1 by game; smaller than the plain cut's and than the twin's, each with z >= Z2; the average miss not clearly worse (90%); no third clearly worse on squared miss (z < Z3);
// log loss of the chances not clearly worse (90%); needless jumps (a move of 10% and more with nothing of the player's own) up by no more than JUMP.
// A CONFIRM PASS: the same marks on games no idea was chosen on, the first with p <= 0.05 after Holm over every winner sent there in that sport.
'use strict';
const { inPool, partAt } = require('../replay/sxl_score'), { REG } = require('../replay/sxl');
const RULE = { Z1: 3.0, Z2: 1.645, Z3: 2.33, JUMP: 0.01, MIN: 40 }, FIX = { pts: 12, tot: 17, mar: 14, g: 1.4 };
const rng = s => () => { s = (s + 0x6D2B79F5) >>> 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
/** Which third of its own part (0, 1, 2) a look lies in; 3: before the part has begun; -1: not judged (over, or overtime). */
function band(sp, pt, f, per) { if (per > REG[sp]) return -1; if (pt === 'full') return f >= 1 ? -1 : Math.min(2, Math.floor(3 * f)); const W = partAt(sp, pt); if (!W || f >= W[1] - 1e-9) return -1; return f < W[0] - 1e-9 ? 3 : Math.min(2, Math.floor(3 * (f - W[0]) / (W[1] - W[0]))); }
const scaleOf = r => (r.p < 0 ? (FIX[r.k] || 1) * (r.pt === 'full' ? 1 : 0.6) : r.v0);
/** (Dec 31) Stats the play-by-play can't count: the replay says 0, so only players whose final IS 0 agreed with it and were graded. Cutting such a number would have won. Not judged at all. */
const NOCOUNT = { nba: ['oreb', 'dreb'], nfl: ['ff', 'tkl', 'tast', 'tfl', 'pd', 'qbh', 'yac', 'puyd'], ncaaf: ['ff', 'tkl', 'tast', 'tfl', 'pd', 'qbh', 'yac', 'puyd'], soccer: ['pass', 'tkl', 'pata', 'cc', 'xg', 'disp', 'touch'] };
/** The rows of a game a target asks about. T: { who: 'p' | 't', stats: null | [..], parts: ['full'], bands: null | [0, 1, 2, 3], pre: true (the number before the game alone: the first moment) } */
function rowsOf(g, T) { const NC = NOCOUNT[g.sp] || []; const L = []; for (let i = 0; i < g.nR; i++) { const r = g.R[i]; if ((r.p < 0) !== (T.who === 't') || !(T.parts || ['full']).includes(r.pt) || (T.stats && !T.stats.includes(r.k)) || !g.Z.ok[i] || !Number.isFinite(g.Z.fin[i]) || (r.p >= 0 && NC.includes(r.k))) continue; if (r.p >= 0 && (!(r.v0 > 0) || !inPool(r, g.sp))) continue; if (r.p < 0 && r.v0 == null) continue; L.push(i); } return L; }
/** A chance moved with its number: the same bell-curve step as the number's, by the spread of what is still to come (SD, by stat: sd² = a·rest). */
const pn = z => { const t = 1 / (1 + 0.2316419 * Math.abs(z)), d = 0.3989423 * Math.exp(-z * z / 2), p = d * t * (0.3193815 + t * (-0.3565638 + t * (1.781478 + t * (-1.821256 + t * 1.330274)))); return z > 0 ? 1 - p : p; };
function pq(p) { p = Math.min(0.9999, Math.max(0.0001, p)); let lo = -4, hi = 4; for (let i = 0; i < 26; i++) { const m = (lo + hi) / 2; if (pn(m) < p) lo = m; else hi = m; } return (lo + hi) / 2; }
const N = 4 /* builds */, W = 1 + 2 * N;
/** One game. B: today's numbers, C: the technique's (Float32Array nR × nM), K: rowkey|band → the plain cut, S: the twin's numbers, sd: stat → a, CC: the technique's own chances or null. → { all: [n, sq×4, abs×4], b0.., k:stat, ll: [n, b, c], j: [rows, b, c] } */
function game(g, T, B, C, K, S, sd, CC) {
  const L = rowsOf(g, T), o = { all: new Float64Array(W), b: [0, 1, 2, 3].map(() => new Float64Array(W)), k: {}, ll: [0, 0, 0], j: [0, 0, 0], cal: [new Float64Array(20), new Float64Array(20), new Float64Array(20), new Float64Array(20), new Float64Array(20), new Float64Array(20)] }, nM = g.nM; if (!L.length) return null;
  for (const i of L) { const r = g.R[i], sc = scaleOf(r), fin = g.Z.fin[i], ks = (o.k[r.k] ||= new Float64Array(W)), a = i * nM; o.j[0]++;
    for (let j = 0; j < (T.pre ? 1 : nM); j++) { const b = B[a + j], c = C[a + j], h0 = g.H[a + j], h = Number.isFinite(h0) ? h0 : r.p < 0 || T.pre ? 0 : NaN; /* (Dec 31: before the game a player has nothing, and the table says so with no number at all: it counted as no look, so target.pre judged nobody) */ if (!Number.isFinite(b) || !Number.isFinite(c)) continue; if (r.p >= 0 && !Number.isFinite(h)) continue;
      if (j && g.f[j] < 1 && g.H[a + j] === g.H[a + j - 1]) { const u = B[a + j - 1], v = C[a + j - 1]; if (Math.abs(b - u) / Math.abs(sc) >= 0.1) o.j[1]++; if (Math.abs(c - v) / Math.abs(sc) >= 0.1) o.j[2]++; }
      if (g.ev[j]) continue; const t = band(g.sp, r.pt, g.f[j], g.per[j]); if (t < 0) continue; if (T.bands && !T.bands.includes(t)) continue; const m = K ? K[`${r.p < 0 ? 't:' : ''}${r.k}|${r.pt}|${t}`] ?? 1 : 1, k = h + m * (b - h), s = S ? S[a + j] : b, X = [b, c, k, Number.isFinite(s) ? s : b];
      for (const q of [o.all, o.b[t], ks]) { q[0]++; for (let z = 0; z < N; z++) { const e = (X[z] - fin) / sc; q[1 + z] += e * e; q[1 + N + z] += Math.abs(e); } }
      const p0 = g.C[a + j]; if (r.line != null && Number.isFinite(p0) && fin !== r.line && r.k !== 'mar' && t < 3) { o.ll[0]++; if (h < r.line) { const y = fin > r.line ? 1 : 0, rest = Math.max(0.15, b - h), own = CC && Number.isFinite(CC[a + j]) ? CC[a + j] : null, p1 = own != null ? own : c === b ? p0 : pn(pq(p0) + (c - b) / Math.sqrt((sd[`${r.p < 0 ? 't:' : ''}${r.k}`] || 1) * rest)); [p0, p1].forEach((p, z) => { const d = Math.min(0.995, Math.max(0.005, p)); o.ll[1 + z] -= Math.log(y ? d : 1 - d); const q = Math.min(19, Math.floor(20 * p)); o.cal[3 * z][q]++; o.cal[3 * z + 1][q] += p; o.cal[3 * z + 2][q] += y; }); } } } }
  return o;
}
/** Games → the verdict. G: a list of game()'s answers. */
function judge(G) {
  const X = G.filter(Boolean), pick = f => X.map(f).filter(q => q && q[0] > 0).map(q => Array.from(q.slice(1), v => v / q[0]));
  const cmp = (Q, i, j) => { const n = Q.length; if (n < 5) return { n, d: null, z: 0, lo: null, hi: null }; const mj = Q.reduce((t, q) => t + q[j], 0) / n, D = Q.map(q => q[i] - q[j]), m = D.reduce((a, b) => a + b, 0) / n, sd = Math.sqrt(D.reduce((t, x) => t + (x - m) ** 2, 0) / (n - 1)) || 1e-12; const se = sd / Math.sqrt(n); return { n, d: 100 * m / mj, z: Math.abs(m) < 1e-15 ? 0 : -m / se, lo: 100 * (m - 1.645 * se) / mj, hi: 100 * (m + 1.645 * se) / mj }; };
  const A = pick(g => g.all), sq = cmp(A, 1, 0), cut = cmp(A, 1, 2), twin = cmp(A, 1, 3), abs = cmp(A, N + 1, N), th = [0, 1, 2, 3].map(t => { const q = pick(g => g.b[t]); return { sq: cmp(q, 1, 0), abs: cmp(q, N + 1, N) }; }), ll = cmp(pick(g => g.ll), 1, 0), J = X.reduce((t, g) => [t[0] + g.j[0], t[1] + g.j[1], t[2] + g.j[2]], [0, 0, 0]), jump = [J[1] / J[0], J[2] / J[0]];
  const cal = [0, 1].map(z => { let n = 0, e = 0; for (let q = 0; q < 20; q++) { let a = 0, p = 0, y = 0; for (const g of X) { a += g.cal[3 * z][q]; p += g.cal[3 * z + 1][q]; y += g.cal[3 * z + 2][q]; } n += a; e += Math.abs(p - y); } return n ? 100 * e / n : null; });
  const st = {}; for (const k of new Set(X.flatMap(g => Object.keys(g.k)))) st[k] = cmp(pick(g => g.k[k]), 1, 0);
  const no = []; if (sq.n < RULE.MIN) no.push(`only ${sq.n} games`); if (!(sq.z >= RULE.Z1)) no.push('gain not clear'); if (!(cut.z >= RULE.Z2)) no.push('a plain cut does as well'); if (!(twin.z >= RULE.Z2)) no.push('its scrambled twin does as well'); if (abs.lo > 0) no.push('average miss worse'); th.forEach((t, i) => { if (t.sq.n >= 5 && t.sq.z <= -RULE.Z3) no.push(`worse in ${['the first third', 'the middle', 'the last third', 'the time before'][i]}`); }); if (ll.n >= 5 && ll.lo > 0) no.push('chances worse'); if (jump[1] > jump[0] * (1 + RULE.JUMP) + 1e-9) no.push('more jumps');
  return { n: sq.n, sq, abs, cut, twin, ll, cal, jump, th, st, pass: !no.length, no };
}
module.exports = { RULE, FIX, rng, band, scaleOf, rowsOf, game, judge, pn, pq };
