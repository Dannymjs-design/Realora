// tools/replay/measure.js — how a run3.js result is measured, one definition for score3.js (the scoreboard) and gate.js (the release's
// verdict): a result → its items (a number of a game, a side or a player, moment by moment), an item's accuracy by phase and its path's
// stability (score3.js's head says what each word means), the game as the unit everywhere, the paired Δ and its interval; and two arms of one
// number on the moments both priced (bothOf), and whether one arm answers late (lagOf). No file is written, nothing is asked of anyone.
'use strict';
const fs = require('fs'), zlib = require('zlib');
const EPS_K = 0.07, THETA = [0.25, 0.5, 0.75], BOOM_W = 1 / 8, TURN = 0.25, TURN_P = 0.15, STINT = 3, GAP = 0.2, GATE = 40, PHASES = ['Pre', 'Early', 'Mid', 'Late'], REG_MIN = { nba: 48, wnba: 40, ncaam: 40, ncaaw: 40 }, DRAWS = 2000, SEED = 20261219;
const HOOPS = new Set(['nba', 'wnba', 'ncaam', 'ncaaw']), inSig = (sp, fam) => /all$/.test(fam) || !/^[a-z]+$/.test(sp); // (inSig: a table whose rows are each in their own σ)
const phaseOf = (k, f) => (k === 'kick' || (f === 0 && k === 'start') ? 'Pre' : f > 0 && f <= 1 / 3 ? 'Early' : f > 1 / 3 && f <= 2 / 3 ? 'Mid' : f > 2 / 3 && f < 1 ? 'Late' : null);
const clip = p => Math.min(0.999, Math.max(0.001, p)), mean = a => (a.length ? a.reduce((x, y) => x + y, 0) / a.length : NaN), num = v => (v != null && Number.isFinite(+v) ? +v : null);
const q = (a, z) => { if (!a.length) return NaN; const b = [...a].sort((x, y) => x - y); return b[Math.floor(z * (b.length - 1))]; };
const read = f => JSON.parse(/\.gz$/.test(f) ? zlib.gunzipSync(fs.readFileSync(f)) : fs.readFileSync(f, 'utf8'));

// ---------------------------------------------------------------- a result → its items: sport → family → [item]
const REG_S = { nba: 2880, wnba: 2400, ncaam: 2400, ncaaw: 2400, nhl: 3600, nfl: 3600, ncaaf: 3600, soccer: 5400 };
// (ser, itemsOf's: every result holds every game's 15-s series — the total's and margin's swing, boomerang and turns are read off it: a dip that touches its pre-game number between two minutes is seen)
const pathOf = (g, id) => { const i = id === 'T' ? 7 : 11, st = g.series && g.series.st, o = (st || []).filter(r => r[i] != null && r[i + 1] != null && r[1] < REG_S[g.sport]).map(r => ({ f: r[1] / REG_S[g.sport], T: r[i] + r[i + 1], at: `${r[2]}|${r[1]}|${r[4]}|${r[5]}|${r[6]}` })); return o.length > 10 ? o : null; };
// item: { g (game key), id, P0, fin, L, sd (his own spread) | null, y: [won at each line], main, extra: [line indexes], m: [{ i (the moment's place in the result), ph, f, grid, T, p: [] }] }
function itemsOf(J, { thin, ser = false } = {}) { // (thin: undefined — rows on a prior of 5+ boxes; true — the thin ones alone; 'all')
  const S = new Map(), put = (sp, fam, it) => { if (!S.has(sp)) S.set(sp, new Map()); const F = S.get(sp); if (!F.has(fam)) F.set(fam, []); F.get(fam).push(it); };
  const wantThin = thin === undefined ? false : thin === 'all' ? null : true;
  for (const g of J.games || []) {
    if (!g.final) continue;
    if (g.states && g.states.length && g.L != null && wantThin !== true) {
      const F = g.final, yO = F.T > g.L ? 1 : 0, yW = F.M > 0 ? 1 : F.M < 0 ? 0 : g.sport === 'soccer' ? 0 : 0.5, st = g.states.map((s, i) => ({ ...s, i })).filter(s => !s.err && Number.isFinite(s.T));
      const mk = (id, fin, y, vOf, pOf, P0, sd = () => null) => { const m = st.map(s => ({ i: s.i, ph: phaseOf(s.k, s.f), f: s.f, per: s.per, grid: s.k !== 'score', ev: s.k !== 'grid', T: vOf(s), p: [pOf(s)], s: sd(s) })).filter(x => x.T != null); if (m.length) put(g.sport, id, { g: g.key, id: `${g.key}|${id}`, P0: P0 ?? m[0].T, fin, L: g.L, sd: null, y: [y], extra: [], m, path: ser && (id === 'T' || id === 'M') ? pathOf(g, id) : null }); };
      mk('T', F.T, yO, s => s.T, s => num(s.pO), null, s => num(s.sT)); mk('M', F.M, yW, s => num(s.M), s => num(s.pH), null, s => num(s.sM));
      if (st.some(s => s.mT != null) && g.prior) { mk('mT', F.T, yO, s => num(s.mT), () => null, g.prior.a + g.prior.h); mk('mM', F.M, yW, s => num(s.mM), () => null, g.prior.h - g.prior.a); }
    }
    for (const r of g.rows || []) {
      if (r.fin == null || (wantThin != null && !!r.thin !== wantThin)) continue;
      const mins = (g.mins && r.kind === 'prop' && g.mins[r.who]) || null, m = []; (r.v || []).forEach((v, i) => { if (!v) return; const [f, per, , k] = g.ps[i]; m.push({ i, ph: phaseOf(k, f), f, per, grid: true, T: v[1], Tp: v[2], p: [num(v[3]), num(v[4]), num(v[5])], have: v[0], mn: mins ? num(mins[i]) : null }); });
      if (!m.length) continue;
      const y = r.L.map(L => (L == null ? null : r.fin > L ? 1 : 0)), extra = [1, 2].filter((i, j, a) => r.L[i] != null && r.L[i] !== r.L[0] && !(j && r.L[i] === r.L[a[0]]));
      put(g.sport, `${r.kind === 'prop' ? 'p' : 't'}:${r.fam}`, { g: g.key, id: `${g.key}|${r.id}`, P0: m[0].T, fin: r.fin, mu: r.mu, L: r.L[0], Ls: r.L.join('/'), sd: r.sd, live0: r.live0, y, extra, m, reg: REG_MIN[g.sport] });
    }
  }
  return S;
}
/** A family's own spread: the pre-game RMSE of the number (the kick-off's projection against the final), a game's rows averaged first. */
const sigmaOf = L => { const by = new Map(); for (const it of L) { const pre = it.m.find(x => x.ph === 'Pre'), v = pre ? pre.T : it.P0; if (!by.has(it.g)) by.set(it.g, []); by.get(it.g).push((v - it.fin) ** 2); } return Math.sqrt(mean([...by.values()].map(mean))); };
function sigmas(S) { const o = {}; for (const [sp, F] of S) { o[sp] = {}; for (const [fam, L] of F) { const v = sigmaOf(L); if (v > 0) o[sp][fam] = +v.toFixed(4); } if (o[sp].T) o[sp].mT = o[sp].T; if (o[sp].M) o[sp].mM = o[sp].M; } return o; }

// ---------------------------------------------------------------- one item's numbers
function accuracy(it, s = 1) { // → { phase: { ae, se, e (what we said less what it came to), b, l, bS, lS, mom: [[p, y]], momS } } (errors divided by s)
  const o = {};
  for (const ph of PHASES) {
    const L = it.m.filter(x => x.ph === ph); if (!L.length) continue;
    const at = i => { const P = L.filter(x => x.p[i] != null && it.y[i] != null).map(x => [x.p[i], it.y[i]]); return { b: mean(P.map(([p, y]) => (p - y) ** 2)), l: mean(P.map(([p, y]) => -(y * Math.log(clip(p)) + (1 - y) * Math.log(1 - clip(p))))), P }; };
    const M = at(0), E = it.extra.map(at), C = L.filter(x => x.s > 0), cov = z => (C.length ? C.filter(x => Math.abs(x.T - it.fin) <= z * x.s).length / C.length : NaN);
    o[ph] = { n: L.length, ae: mean(L.map(x => Math.abs(x.T - it.fin))) / s, se: mean(L.map(x => (x.T - it.fin) ** 2)) / (s * s), e: mean(L.map(x => x.T - it.fin)) / s, b: M.b, l: M.l, bS: mean(E.map(x => x.b).filter(Number.isFinite)), lS: mean(E.map(x => x.l).filter(Number.isFinite)), mom: M.P, momS: E.flatMap(x => x.P), c80: cov(1.2816), c50: cov(0.6745) };
  }
  return o;
}
/** The card against the Projections tab: [the share of moments where the two numbers differ by 0.05 or more, their mean difference]. */
const tabOf = it => { const D = it.m.filter(x => x.Tp != null && x.f < 1).map(x => Math.abs(x.T - x.Tp)); return D.length ? [D.filter(d => d >= 0.05).length / D.length, mean(D)] : null; };
/** How many times a path turns back by at least th from its last extreme (the first move away from the start is no turn). */
function turnsOf(V, th) { let dir = 0, hi = V[0], lo = V[0], n = 0; for (const v of V) { if (dir >= 0) { hi = Math.max(hi, v); if (hi - v >= th - 1e-9) { if (dir) n++; dir = -1; lo = v; continue; } } if (dir <= 0) { lo = Math.min(lo, v); if (v - lo >= th - 1e-9) { if (dir) n++; dir = 1; hi = v; } } } return n; }
/** A basketball player's bench stints in a recording → [[the moment he sat, the last before he was back]]: his minutes still over STINT game
 *  minutes or more, then running again, his line open and his count the same at both ends. */
function stintsOf(R, reg) {
  const o = []; if (!(reg > 0) || !R.some(x => x.mn != null)) return o;
  for (let i = 0; i < R.length - 1; i++) { if (!(R[i].mn > 0)) continue; let j = i; while (j + 1 < R.length && R[j + 1].mn != null && R[j + 1].mn - R[i].mn < 0.05) j++;
    if (j > i && j + 1 < R.length && R[j + 1].mn > R[i].mn && (R[j].f - R[i].f) * reg >= STINT && R[i].have === R[j].have && R[i].p[0] > 0 && R[i].p[0] < 1 && R[j].p[0] != null) o.push([R[i], R[j]]); i = Math.max(i, j); }
  return o;
}
/** The stability of one number's path: sg its σ, ep its ε. */
function stability(it, sg, ep) { // (its first two: what the owner sees move with nothing happening — calm.js)
  const R = it.path || it.m.filter(x => x.f != null && x.f < 1), P0 = it.path ? it.path[0].T : it.P0, C = require('./calm').calmOf(it, sg), o = {}; for (const k of ['quiet', 'jump', 'cross', 'basket']) if (Number.isFinite(C[k])) o[k] = C[k]; if (R.length < 3 || !(sg > 0)) return o;
  const st = stintsOf(R, it.reg); if (st.length) { o.stintP = 100 * mean(st.map(([a, b]) => Math.abs(b.p[0] - a.p[0]))); o.stintT = mean(st.map(([a, b]) => Math.abs(b.T - a.T))) / sg; o.stintN = st.length; }
  const gap = to => { let last = 0, g = 0; for (const x of R) { if (x.f > to) break; g = Math.max(g, x.f - last); last = x.f; } return Math.max(g, to - last); }; // (a recording that came in late or stopped part-way holds no whole path: left out of what its gap would hide)
  if (gap(0.5) > GAP) return o;
  const H = R.filter(x => x.f > 0 && x.f <= 0.5).map(x => x.T), span = H.length ? Math.max(...H) - Math.min(...H) : NaN; o.swing = span / sg;
  if (it.sd > 0) o.swingOwn = span / it.sd;
  if (gap(0.95) > GAP) return o;
  const boom = d => { for (let i = 0; i < R.length; i++) { const v = R[i].T, dn = v < P0 - d, up = v > P0 + d; if (!dn && !up) continue; for (let j = i + 1; j < R.length && R[j].f - R[i].f <= BOOM_W + 1e-9; j++) if ((dn && R[j].T >= P0) || (up && R[j].T <= P0)) return 1; } return 0; };
  for (const t of THETA) o[`boom${100 * t}`] = boom(t * sg);
  if (it.sd > 0) o.boomOwn = boom(0.5 * it.sd);
  let fl = 0, last = 0; const Q = it.m.filter(x => x.f != null && x.f < 1), G = Q.filter(x => x.grid); for (let i = 1; i < G.length; i++) { const d = G[i].T - G[i - 1].T; if (Math.abs(d) < ep - 1e-9) continue; const s = Math.sign(d); if (last && s !== last) fl++; last = s; }
  o.flips = fl;
  o.turns = turnsOf(R.map(x => x.T), TURN * sg); const P = Q.map(x => x.p[0]).filter(x => x != null); if (P.length > 2) o.turnsP = turnsOf(P, TURN_P);
  return o;
}
const ece = P => { if (!P.length) return NaN; const b = Array.from({ length: 10 }, () => [0, 0, 0]); for (const [p, y] of P) { const i = Math.min(9, Math.floor(p * 10)); b[i][0] += p; b[i][1] += y; b[i][2]++; } return b.reduce((a, [sp, sy, n]) => a + (n ? Math.abs(sp / n - sy / n) * n : 0), 0) / P.length; };
/** items' values → one a game (its items averaged), in the games' order. */
const byGame = (L, vOf) => { const m = new Map(); for (const it of L) { const v = vOf(it); if (!Number.isFinite(v)) continue; if (!m.has(it.g)) m.set(it.g, []); m.get(it.g).push(v); } return new Map([...m].map(([k, a]) => [k, mean(a)])); };
function rng(seed) { let a = seed >>> 0; return () => { a |= 0; a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
function pairedOf(B, C) { // Map(game → value) each → score2.js's paired Δ and interval
  const keys = [...B.keys()].filter(k => C.has(k)); if (!keys.length) return null;
  const b = keys.map(k => B.get(k)), d = keys.map((k, i) => C.get(k) - b[i]), mb = mean(b), md = mean(d), R = rng(SEED), boots = [];
  for (let t = 0; t < DRAWS; t++) { let s = 0; for (let i = 0; i < d.length; i++) s += d[Math.floor(R() * d.length)]; boots.push(s / d.length); }
  boots.sort((x, y) => x - y);
  return { n: keys.length, base: mb, cand: mb + md, d: md, dp: mb ? md / mb : NaN, lo: boots[Math.floor(0.05 * DRAWS)], hi: boots[Math.floor(0.95 * DRAWS) - 1] };
}
/** The same for a figure that is no plain mean of the games': of(the games' values) → the figure. root: √ of the mean (an RMSE from squared misses); lean: how
 *  far from 0 the mean is (a one-way miss: said too high or too low). d and its range are the figure's own, over the same drawn games in both arms. */
const FIG = { root: a => Math.sqrt(mean(a)), lean: a => Math.abs(mean(a)) };
function pairedFig(B, C, kind) {
  const keys = [...B.keys()].filter(k => C.has(k)); if (!keys.length) return null; const b = keys.map(k => B.get(k)), c = keys.map(k => C.get(k)), f = FIG[kind], at = f(c) - f(b), R = rng(SEED), boots = [], n = keys.length;
  for (let t = 0; t < DRAWS; t++) { let x = 0, y = 0; for (let i = 0; i < n; i++) { const j = Math.floor(R() * n); x += b[j]; y += c[j]; } boots.push(f([y / n]) - f([x / n])); } boots.sort((x, y) => x - y);
  return { n, base: kind === 'lean' ? mean(b) : f(b), cand: kind === 'lean' ? mean(c) : f(c), d: at, dp: f(b) ? at / f(b) : NaN, lo: boots[Math.floor(0.05 * DRAWS)], hi: boots[Math.floor(0.95 * DRAWS) - 1] };
}

// ---------------------------------------------------------------- two arms of one number
/** Two arms' items of one number, on the moments both priced → [base, candidate, moments one arm alone priced, moments both did]. A moment is
 *  the same place in the two results at the same share of the game; a chance one arm alone gave is taken from both and counted. */
const ALONE = 0.005; // (over half a per cent of its moments priced in one arm only: not the same test in both arms)
function bothOf(x, y) {
  const Y = new Map(y.m.map(q => [q.i, q])), X = new Map(x.m.map(q => [q.i, q])), ok = (q, M) => { const o = M.get(q.i); return !!o && o.f === q.f; }, dif = (q, o) => q.p.some((p, k) => (p == null) !== (o.p[k] == null)), alone = x.m.filter(q => !ok(q, Y)).length + y.m.filter(q => !ok(q, X)).length;
  const half = x.m.filter(q => ok(q, Y) && dif(q, Y.get(q.i))).length, lone = (() => { if (!x.path || !y.path) return 0; const a = new Set(x.path.map(q => q.at)), b = new Set(y.path.map(q => q.at)); return x.path.filter(q => !b.has(q.at)).length + y.path.filter(q => !a.has(q.at)).length; })(), both = x.m.length + y.m.length - alone;
  if (!alone && !half && !lone && !!x.path === !!y.path) return [x, y, 0, both / 2];
  const cut = (z, M) => ({ ...z, m: z.m.filter(q => ok(q, M)).map(q => { const o = M.get(q.i); return dif(q, o) ? { ...q, p: q.p.map((p, k) => (o.p[k] == null ? null : p)) } : q; }) }), a = cut(x, Y), b = cut(y, X);
  if (x.path && y.path) { const A = new Set(x.path.map(q => q.at)), B = new Set(y.path.map(q => q.at)); a.path = x.path.filter(q => B.has(q.at)); b.path = y.path.filter(q => A.has(q.at)); } else a.path = b.path = null;
  return [a, b, alone + half + lone, both / 2];
}
/** Whether an arm answers LATE — never merely that it moves less. Only the moves of the base that HOLD are followed: a step of HELD σ or more of
 *  which at least half still stands at each of the next LAG_K minutes and three quarters at the last. Over them, each arm's own way there as a share
 *  of where it ends, and the area above it: how many minutes, on average, the answer was still to come. An arm that answers half as far at once isn't
 *  late, and one that leaves out the jumps that come back isn't either; one that goes half the way each minute is. */
const LAG_K = 6, HELD = 0.1, LATE = 15; // (LATE: seconds of game clock, about one possession — a candidate is late when its whole interval is past it)
/** One game's number in both arms → { n, B, C }: how many moves held, each arm's ways over them added up (in σ); null with none. */
function lagSums(x, y, sg) {
  const M = new Map(y.m.map(q => [q.i, q.T])), G = x.m.filter(q => q.grid && q.f != null && q.f < 1 && M.has(q.i)).sort((a, b) => a.f - b.f), n = LAG_K + 1, B = Array(n).fill(0), C = Array(n).fill(0); let k = 0;
  for (let i = 1; i + LAG_K < G.length; i++) {
    const p = G[i - 1], d = G[i].T - p.T, z = Math.sign(d), h = Math.abs(d); if (!(h >= HELD * sg)) continue; const r = Array.from({ length: n }, (_, a) => z * (G[i + a].T - p.T)); if (r.some(v => v < 0.5 * h) || r[LAG_K] < 0.75 * h) continue;
    k++; for (let a = 0; a < n; a++) { B[a] += r[a] / sg; C[a] += z * (M.get(G[i + a].i) - M.get(p.i)) / sg; }
  }
  return k ? { n: k, B, C } : null;
}
/** Games' ways added up → how many minutes later than the base the new arm answers (0: as soon), or NaN. */
function lagOf(L) {
  const n = LAG_K + 1, B = Array(n).fill(0), C = Array(n).fill(0); for (const s of L) if (s) for (let a = 0; a < n; a++) { B[a] += s.B[a]; C[a] += s.C[a]; }
  const late = r => r.slice(0, LAG_K).reduce((a, v) => a + 1 - v / r[LAG_K], 0); return B[LAG_K] > 0 && C[LAG_K] > 0.05 * B[LAG_K] ? late(C) - late(B) : NaN;
}

/** The lag in seconds of the game's clock, its 90 % interval over games (step: seconds between moments) → { s, lo, hi, n } or null. */
function lagPaired(L0, step = 60, draws = 400) {
  const L = L0.filter(Boolean); if (!L.length) return null; const at = lagOf(L); if (!Number.isFinite(at)) return null;
  const R = rng(SEED), b = []; for (let t = 0; t < draws; t++) { const v = lagOf(L.map(() => L[Math.floor(R() * L.length)])); if (Number.isFinite(v)) b.push(v); } b.sort((x, y) => x - y); const r = v => { const z = Math.round(10 * step * v) / 10; return z === 0 ? 0 : z; };
  return b.length ? { s: r(at), lo: r(b[Math.floor(0.05 * b.length)]), hi: r(b[Math.ceil(0.95 * b.length) - 1]), n: L.length } : null;
}
module.exports = { LATE, ALONE, lagPaired, EPS_K, THETA, BOOM_W, TURN, TURN_P, STINT, GAP, GATE, PHASES, REG_MIN, REG_S, DRAWS, SEED, HOOPS, LAG_K, phaseOf, clip, mean, num, q, read, pathOf, itemsOf, sigmaOf, sigmas, accuracy, tabOf, turnsOf, stintsOf, stability, ece, byGame, rng, pairedOf, pairedFig, bothOf, lagSums, lagOf };
