#!/usr/bin/env node
// score3 (1.70.13) — the scoreboard of run3.js results: accuracy AND stability, sport × family × phase, one result or a candidate paired
// against the base. usage:
//   node tools/replay/score3.js <base> [<candidate> …] [--md] [--json=<file>] [--sigma=<file>] [--thin[=all]] [--rule=whipsaw|improve|stint]
//        [--pool] [--fam=T,M,p:pts,…] [--sport=nba,…] [--series-c=5] [--file=<script copy for the Settled rule>] [--mixed]
//   node tools/replay/score3.js <TUNE result> [<TUNE result> …] --sigma-out=<file>     every family's own spread, for run3.js --sigma
// FAMILIES. The game: T the projected total ("on track for"), M the margin (home − away; its chance is the home side's to win), mT / mM the
// scoring model's own total and margin in play. Rows: t:<count> a side's (t:reb, t:sog …), p:<market> a player's (p:pts, p:sog …); t:all and
// p:all every row of the kind together, each number in its own family's spread (σ) — one more powerful test where the families are thin.
// --pool adds basketball's leagues as one sport beside them, each number in its own league's σ (a night's recordings are few a league).
// A row whose prior stands on under 5 earlier boxes (`thin`) is left out of every table; --thin scores those alone, --thin=all everything.
// ACCURACY (score2.js's phases and averaging: Pre the kick-off, Early 0 < f ≤ 1/3, Mid ≤ 2/3, Late < 1, f the share of regulation played;
// overtime in none): MAE / RMSE of the projected final against what it came to; Brier, log-loss (p clipped to 0.001–0.999) and ECE (10 bins)
// of the chance at the main line; and at the two lines a spread either side of it (±σ: the tails one line never tests). A row's moments are
// averaged in a phase first, then the game's rows of the family (each row counts once), then the games: the game is the unit everywhere.
// The range held (basketball's total and margin, whose spread is a normal's): how often the final fell inside the 50 % and 80 % ranges the
//           tracker priced the number with at that moment — 50 % and 80 % when its spread is honest. Shown, in no rule.
// STABILITY, on the raw number, regulation only, in units of σ = the family's pre-game RMSE on TUNE (--sigma-out; run3.js --sigma writes it
// into the result, so both arms share it; else --sigma here; else the base result's own, said):
//   (the total and the margin on the results' 15-s series where every result holds one — run3.js --series —, else on the 60-s states and
//           every score: the coarser grid misses touches, NBA totals 27.6 % → 19.4 % at θ 0.5 on the same games: never compare the two)
//   swing   the early-to-mid max swing: the highest less the lowest projection over 0 < f ≤ 1/2, peak to trough in either order;
//   boom    the boomerang (overshoot) rate: the share of games (rows) whose projection goes from more than θσ under its pre-game number P0
//           to P0 or over it within W = 1/8 of regulation — or the mirror; θ 0.5, with 0.25 and 0.75 beside it (however long it sat low
//           before: what counts is the snap back);
//   flips   direction flips a game (row): sign changes of the successive moves of at least ε on the 60-s grid (never the state after each
//           score; a recording: its rounds). ε = half of 1.70.12's Settled deadband for the game's total and margin (SLD_RULE, from the
//           result), EPS_K × σ for every other number — the size the script's own ε has against the game numbers' σ;
//   turns   the same question asked of the path, not of its steps: the times the number turns back by at least TURN (0.25) σ from its last
//           extreme. A move-by-move ε depends on how big one step is — a player's number held flat on the bench and moving at his own rate
//           a minute on the floor steps further each minute than one sliding with the clock, and so counts more flips on a calmer path;
//           and the same of the main line's chance, by 15 points or more (what moves a pick's card);
//   shown   flips of the displayed number, raw → after the stability layer (settled.js replays the Settled headline), and how late the
//           layer shows a genuine run in the last 5:00 and overtime (p95, seconds) — only where the results hold --series.
//   stint   a basketball player's bench stint in a recording (his minutes still for STINT = 3 game minutes or more while the clock runs, then
//           running again; his count the same, his line open): how far the main line's chance and the projection moved while he sat — the
//           whipsaw the 1.70.13 audit measured on the card, read off the game itself;
//   (own)   for a player's row the swing and the boomerang also in his own spread (the row's σ), beside the family's.
// PAIRED. On the games (and rows) both arms priced: Δ = candidate − base, a 90 % interval from 2,000 bootstrap draws over games, fixed seed
// (score2.js's own). Lower is better for every number here. * marks an interval that excludes zero.
// THE TWO RULES (pre-registered): `whipsaw` — for a number that whipsaws today (a basketball player's props; the scoring model in play):
//   the boomerang rate (θ 0.5) or the swing falls AND the raw flips fall, each by an interval that excludes zero; the displayed flips don't
//   rise; no primary accuracy metric worse by one in any phase; the run lag in the last 5:00 doesn't grow (from 40 runs on). `improve` —
//   for every other number: a primary accuracy metric better by an interval that excludes zero in a phase, none worse by one in any, and
//   neither boom, swing, flips nor displayed flips worse by one.
//   --rule=stint puts a third in whipsaw's place for a basketball player's props: a bench stint's move, the boomerang rate or the swing falls,
//   none of them nor the turns rises, no primary metric worse — for a candidate whose paths are flat on the bench and step while he plays.
//   Primary: MAE and the main line's Brier (T: O/U Brier; M: Win Brier). Under 40 paired games: "indicative" — said, never gated on.
'use strict';
const fs = require('fs'), path = require('path'), zlib = require('zlib');
const args = process.argv.slice(2), files = args.filter(a => !a.startsWith('--')), A = Object.fromEntries(args.filter(a => a.startsWith('--')).map(a => { const m = /^--([^=]+)=?([\s\S]*)$/.exec(a); return [m[1], m[2]]; }));
if (!files.length) { console.error('usage: node tools/replay/score3.js <base> [<cand> …] [--md] [--json=<file>] [--sigma=<file>] [--sigma-out=<file>] [--thin[=all]] [--rule=whipsaw|improve|stint] [--pool] [--fam=…] [--sport=…]'); process.exit(1); }
const EPS_K = 0.07, THETA = [0.25, 0.5, 0.75], BOOM_W = 1 / 8, TURN = 0.25, TURN_P = 0.15, STINT = 3, GAP = 0.2, GATE = 40, PHASES = ['Pre', 'Early', 'Mid', 'Late'], REG_MIN = { nba: 48, wnba: 40, ncaam: 40, ncaaw: 40 }, DRAWS = 2000, SEED = 20261219;
const HOOPS = new Set(['nba', 'wnba', 'ncaam', 'ncaaw']), inSig = (sp, fam) => /all$/.test(fam) || !/^[a-z]+$/.test(sp); // (inSig: a table whose rows are each in their own σ)
const phaseOf = (k, f) => (k === 'kick' || (f === 0 && k === 'start') ? 'Pre' : f > 0 && f <= 1 / 3 ? 'Early' : f > 1 / 3 && f <= 2 / 3 ? 'Mid' : f > 2 / 3 && f < 1 ? 'Late' : null);
const clip = p => Math.min(0.999, Math.max(0.001, p)), mean = a => (a.length ? a.reduce((x, y) => x + y, 0) / a.length : NaN), num = v => (v != null && Number.isFinite(+v) ? +v : null);
const q = (a, z) => { if (!a.length) return NaN; const b = [...a].sort((x, y) => x - y); return b[Math.floor(z * (b.length - 1))]; };
const read = f => JSON.parse(/\.gz$/.test(f) ? zlib.gunzipSync(fs.readFileSync(f)) : fs.readFileSync(f, 'utf8'));

// ---------------------------------------------------------------- a result → its items: sport → family → [item]
const REG_S = { nba: 2880, wnba: 2400, ncaam: 2400, ncaaw: 2400, nhl: 3600, nfl: 3600, ncaaf: 3600, soccer: 5400 };
let SER = false; // (every result holds every game's 15-s series: the total's and margin's swing, boomerang and turns are read off it — a dip that touches its pre-game number between two minutes is seen)
const pathOf = (g, id) => { const i = id === 'T' ? 7 : 11, st = g.series && g.series.st, o = (st || []).filter(r => r[i] != null && r[i + 1] != null && r[1] < REG_S[g.sport]).map(r => ({ f: r[1] / REG_S[g.sport], T: r[i] + r[i + 1] })); return o.length > 10 ? o : null; };
// item: { g (game key), id, P0, fin, L, sd (his own spread) | null, y: [won at each line], main, extra: [line indexes], m: [{ ph, f, grid, T, p: [] }] }
function itemsOf(J) {
  const S = new Map(), put = (sp, fam, it) => { if (!S.has(sp)) S.set(sp, new Map()); const F = S.get(sp); if (!F.has(fam)) F.set(fam, []); F.get(fam).push(it); };
  const wantThin = 'thin' in A ? (A.thin === 'all' ? null : true) : false, bad = [];
  for (const g of J.games || []) {
    if (!g.final) continue;
    if (g.states && g.states.length && g.L != null && wantThin !== true) {
      const F = g.final, yO = F.T > g.L ? 1 : 0, yW = F.M > 0 ? 1 : F.M < 0 ? 0 : g.sport === 'soccer' ? 0 : 0.5, st = g.states.filter(s => !s.err && Number.isFinite(s.T));
      const mk = (id, fin, y, vOf, pOf, P0, sd = () => null) => { const m = st.map(s => ({ ph: phaseOf(s.k, s.f), f: s.f, per: s.per, grid: s.k !== 'score', T: vOf(s), p: [pOf(s)], s: sd(s) })).filter(x => x.T != null); if (m.length) put(g.sport, id, { g: g.key, id: `${g.key}|${id}`, P0: P0 ?? m[0].T, fin, L: g.L, sd: null, y: [y], extra: [], m, path: SER && (id === 'T' || id === 'M') ? pathOf(g, id) : null }); };
      mk('T', F.T, yO, s => s.T, s => num(s.pO), null, s => num(s.sT)); mk('M', F.M, yW, s => num(s.M), s => num(s.pH), null, s => num(s.sM));
      if (st.some(s => s.mT != null) && g.prior) { mk('mT', F.T, yO, s => num(s.mT), () => null, g.prior.a + g.prior.h); mk('mM', F.M, yW, s => num(s.mM), () => null, g.prior.h - g.prior.a); }
    }
    for (const r of g.rows || []) {
      if (r.fin == null || (wantThin != null && !!r.thin !== wantThin)) continue;
      const mins = (g.mins && r.kind === 'prop' && g.mins[r.who]) || null, m = []; (r.v || []).forEach((v, i) => { if (!v) return; const [f, per, , k] = g.ps[i]; m.push({ ph: phaseOf(k, f), f, per, grid: true, T: v[1], Tp: v[2], p: [num(v[3]), num(v[4]), num(v[5])], have: v[0], mn: mins ? num(mins[i]) : null }); });
      if (!m.length) continue;
      const y = r.L.map(L => (L == null ? null : r.fin > L ? 1 : 0)), extra = [1, 2].filter((i, j, a) => r.L[i] != null && r.L[i] !== r.L[0] && !(j && r.L[i] === r.L[a[0]]));
      put(g.sport, `${r.kind === 'prop' ? 'p' : 't'}:${r.fam}`, { g: g.key, id: `${g.key}|${r.id}`, P0: m[0].T, fin: r.fin, mu: r.mu, L: r.L[0], Ls: r.L.join('/'), sd: r.sd, live0: r.live0, y, extra, m, reg: REG_MIN[g.sport] });
      if (r.mu == null) bad.push(r.id);
    }
  }
  return S;
}
/** A family's own spread: the pre-game RMSE of the number (the kick-off's projection against the final), a game's rows averaged first. */
const sigmaOf = L => { const by = new Map(); for (const it of L) { const pre = it.m.find(x => x.ph === 'Pre'), v = pre ? pre.T : it.P0; if (!by.has(it.g)) by.set(it.g, []); by.get(it.g).push((v - it.fin) ** 2); } return Math.sqrt(mean([...by.values()].map(mean))); };
function sigmas(S) { const o = {}; for (const [sp, F] of S) { o[sp] = {}; for (const [fam, L] of F) { const v = sigmaOf(L); if (v > 0) o[sp][fam] = +v.toFixed(4); } if (o[sp].T) o[sp].mT = o[sp].T; if (o[sp].M) o[sp].mM = o[sp].M; } return o; }

// ---------------------------------------------------------------- one item's numbers
function accuracy(it, s = 1) { // → { phase: { ae, se, b, l, bS, lS, mom: [[p, y]], momS } } (errors divided by s)
  const o = {};
  for (const ph of PHASES) {
    const L = it.m.filter(x => x.ph === ph); if (!L.length) continue;
    const at = i => { const P = L.filter(x => x.p[i] != null && it.y[i] != null).map(x => [x.p[i], it.y[i]]); return { b: mean(P.map(([p, y]) => (p - y) ** 2)), l: mean(P.map(([p, y]) => -(y * Math.log(clip(p)) + (1 - y) * Math.log(1 - clip(p))))), P }; };
    const M = at(0), E = it.extra.map(at), C = L.filter(x => x.s > 0), cov = z => (C.length ? C.filter(x => Math.abs(x.T - it.fin) <= z * x.s).length / C.length : NaN);
    o[ph] = { n: L.length, ae: mean(L.map(x => Math.abs(x.T - it.fin))) / s, se: mean(L.map(x => (x.T - it.fin) ** 2)) / (s * s), b: M.b, l: M.l, bS: mean(E.map(x => x.b).filter(Number.isFinite)), lS: mean(E.map(x => x.l).filter(Number.isFinite)), mom: M.P, momS: E.flatMap(x => x.P), c80: cov(1.2816), c50: cov(0.6745) };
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
function stability(it, sg, ep) {
  const R = it.path || it.m.filter(x => x.f != null && x.f < 1), P0 = it.path ? it.path[0].T : it.P0, o = {}; if (R.length < 3 || !(sg > 0)) return o;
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

// ---------------------------------------------------------------- the results
const JS = files.map(read);
{ const kinds = JS.map(J => J.priorAs || 'margin'); if (!('mixed' in A) && new Set(kinds).size > 1) { console.error(`score3: the results were priced with different priors (${files.map((f, i) => `${path.basename(f)}: ${kinds[i]}`).join(', ')}) — run the arms alike, or pass --mixed`); process.exit(2); } }
if ('sigma-out' in A) { // every result given pooled: the TUNE spreads
  const S = new Map(); for (const J of JS) for (const [sp, F] of itemsOf(J)) { if (!S.has(sp)) S.set(sp, new Map()); for (const [f, L] of F) S.get(sp).set(f, [...(S.get(sp).get(f) || []), ...L]); }
  const o = sigmas(S); fs.writeFileSync(A['sigma-out'], JSON.stringify(o, null, 1)); for (const [sp, F] of Object.entries(o)) console.log(`${sp}: ${Object.entries(F).map(([f, v]) => `${f} ${v}`).join(' · ')}`); process.exit(0);
}
SER = JS.every(J => { const G = (J.games || []).filter(g => g.states && g.states.length && g.final); return G.length > 0 && G.every(g => pathOf(g, 'T')); });
const ALL = JS.map(itemsOf), baseSig = JS[0].sigma || (A.sigma ? read(A.sigma) : null), own = sigmas(ALL[0]), sigSrc = JS[0].sigma ? 'the result\'s own (TUNE)' : A.sigma ? path.basename(A.sigma) : 'the base result itself — run3.js --sigma for TUNE\'s';
const sigma = (sp, fam) => (baseSig && baseSig[sp] && baseSig[sp][fam]) || (own[sp] && own[sp][fam]) || NaN;
const epsG = JS[0].eps || {}, eps = (sp, fam) => { const e = epsG[sp] && typeof epsG[sp] === 'object' ? epsG[sp] : epsG, k = fam.replace(/^m(?=[TM]$)/, ''); return (k === 'T' || k === 'M') && e[k] > 0 ? e[k] : EPS_K * sigma(sp, fam); };
const sportOk = sp => !A.sport || A.sport.split(',').includes(sp), famOk = f => !A.fam || A.fam.split(',').includes(f);
const ORDER = ['T', 'M', 'mT', 'mM', 't:all', 'p:all'], famSort = (a, b) => { const i = x => (ORDER.includes(x) ? ORDER.indexOf(x) + (/^[tp]:all$/.test(x) ? 0 : 0) : x.startsWith('t:') ? 4.5 : 5.5); return i(a) - i(b) || 0; };

const POOL = 'basketball, every league', sortFams = G => { const x = [...G.keys()].sort(famSort).map(k => [k, G.get(k)]); G.clear(); for (const [k, v] of x) if (famOk(k)) G.set(k, v); }, scaled = (acc, sg) => Object.fromEntries(Object.entries(acc).map(([ph, a]) => [ph, { ...a, ae: a.ae / sg, se: a.se / (sg * sg) }]));
/** One arm's items with their numbers worked out: sport → family → [{ g, id, …, acc, stab }], the pooled families added. */
function worked(S) {
  const o = new Map();
  for (const [sp, F] of S) {
    if (!sportOk(sp)) continue; const G = new Map(); o.set(sp, G);
    for (const [fam, L] of F) { const sg = sigma(sp, fam), ep = eps(sp, fam), W = L.map(it => ({ g: it.g, id: it.id, L: it.L, Ls: it.Ls, mu: it.mu, live0: it.live0, tab: tabOf(it), sg, acc: accuracy(it), stab: stability(it, sg, ep) })); G.set(fam, W);
      const all = `${fam.slice(0, 2)}all`; if (/^[tp]:/.test(fam) && sg > 0) G.set(all, [...(G.get(all) || []), ...L.map((it, i) => ({ g: it.g, id: `${fam}|${it.id}`, L: it.L, Ls: it.Ls, mu: it.mu, live0: it.live0, tab: W[i].tab, sg: 1, acc: accuracy(it, sg), stab: W[i].stab }))]); }
    sortFams(G);
  }
  if ('pool' in A) { // (--pool: basketball's leagues as one sport beside them, every number in its own league's σ — a night's recordings are few a league)
    const P = new Map(); for (const [sp, G] of o) if (HOOPS.has(sp)) for (const [fam, L] of G) { const u = /all$/.test(fam); P.set(fam, [...(P.get(fam) || []), ...L.map(x => (u ? x : { ...x, sg: 1, acc: scaled(x.acc, x.sg) }))]); }
    if (P.size) { sortFams(P); o.set(POOL, P); }
  }
  return o;
}
const ARMS = ALL.map(worked);
// the displayed number (settled.js), where a result holds --series
const cS = +A['series-c'] || 5; let RULE = null; const settled = require('./settled');
const shownOf = J => { const o = new Map(); for (const g of J.games || []) { if (!settled.seriesOfGame(g) || !sportOk(g.sport)) continue; RULE = RULE || settled.loadRule(A.file ? path.resolve(A.file) : path.join(__dirname, '..', '..', 'real-predictor.user.js')); for (const k of ['T', 'M']) { const R = RULE.sldRule(g.sport, k); if (!R) continue; const x = settled.gameSettled(RULE, g, g.sport, k, cS, R.db); if (!x) continue; const key = `${g.sport}|${k}`; if (!o.has(key)) o.set(key, new Map()); o.get(key).set(g.key, { raw: x.fr, shown: x.fs, lag: [...x.l52, ...x.l2] }); } } return o; };
const SHOWN = JS.map(shownOf);

const ACC = [['ae', 'MAE'], ['b', 'Brier'], ['bS', 'Brier ±σ'], ['c80', '80 % range held']], PRIM = new Set(['ae', 'b']), STAB = [['swing', 'swing σ'], ['boom50', 'boomerang θ0.5'], ['flips', 'flips'], ['turns', 'turns ≥ 0.25σ']], STAB2 = [['stintP', 'a bench stint\'s move, chance points'], ['stintT', 'a bench stint\'s move, σ'], ['turnsP', 'chance turns ≥ 15 pts'], ['boom25', 'boomerang θ0.25'], ['boom75', 'boomerang θ0.75'], ['swingOwn', 'swing, own σ'], ['boomOwn', 'boomerang, own σ']];
const nG = L => new Set(L.map(x => x.g)).size;
function describe(L, sp, fam, sh) { // one arm's own numbers
  const acc = {}, P = PHASES.filter(ph => L.some(it => it.acc[ph]));
  for (const ph of P) { const at = L.filter(it => it.acc[ph]), g = k => mean([...byGame(at, it => it.acc[ph][k]).values()]); acc[ph] = { games: nG(at), items: at.length, moments: at.reduce((a, it) => a + it.acc[ph].n, 0), mae: g('ae'), rmse: Math.sqrt(g('se')), brier: g('b'), ll: g('l'), ece: ece(at.flatMap(it => it.acc[ph].mom)), brierS: g('bS'), llS: g('lS'), eceS: ece(at.flatMap(it => it.acc[ph].momS)), c50: g('c50'), c80: g('c80') }; }
  const s = k => L.map(it => it.stab[k]).filter(Number.isFinite), gm = k => mean([...byGame(L, it => it.stab[k]).values()]);
  const stab = { games: nG(L), items: L.length, sigma: inSig(sp, fam) ? 1 : sigma(sp, fam), eps: inSig(sp, fam) ? null : eps(sp, fam), swing: gm('swing'), swingMed: q(s('swing'), 0.5), swingP90: q(s('swing'), 0.9), boom25: gm('boom25'), boom50: gm('boom50'), boom75: gm('boom75'), flips: gm('flips'), turns: gm('turns'), turnsP: gm('turnsP'), stintP: gm('stintP'), stintT: gm('stintT'), stints: s('stintN').reduce((a, b) => a + b, 0), swingOwn: gm('swingOwn'), boomOwn: gm('boomOwn') };
  const X = sh.get(`${sp}|${fam}`); if (X) { const v = [...X.values()]; stab.rawFlips = mean(v.map(x => x.raw)); stab.shownFlips = mean(v.map(x => x.shown)); stab.lag5 = settledQ(v.flatMap(x => x.lag)); }
  const tb = L.map(it => it.tab).filter(Boolean); if (tb.length) stab.tab = { share: mean(tb.map(x => x[0])), mean: mean(tb.map(x => x[1])) };
  const l0 = L.map(it => it.live0).filter(Boolean); if (l0.length) stab.live0 = { T: Math.max(...l0.map(x => Math.abs(x[0]))), p: Math.max(...l0.map(x => Math.abs(x[1] || 0))) };
  return { acc, stab };
}
const settledQ = a => { if (!a.length) return null; const b = [...a].sort((x, y) => x - y); return b[Math.min(b.length - 1, Math.floor(0.95 * b.length))]; };
const ruleOf = (sp, fam) => (A.rule === 'whipsaw' || A.rule === 'improve' ? A.rule : (HOOPS.has(sp) || sp === POOL) && (/^p:/.test(fam) || /^m[TM]$/.test(fam)) ? (A.rule === 'stint' && /^p:/.test(fam) ? 'stint' : 'whipsaw') : 'improve');
function compare(B, C, sp, fam, shB, shC) { // the paired Δs and the rule's answer
  const ids = new Map(C.map(it => [it.id, it])), b = [], c = []; let off = 0; for (const it of B) { const x = ids.get(it.id); if (!x) continue; if ((it.Ls ?? it.L) !== (x.Ls ?? x.L) || it.mu !== x.mu) { off++; if (!('mixed' in A)) continue; } b.push(it); c.push(x); }
  if (!b.length) return { n: 0, off };
  const o = { n: nG(b), items: b.length, off, acc: {}, stab: {} }, worse = [], better = [];
  for (const ph of PHASES) { const r = {}; for (const [k] of ACC) { const p = pairedOf(byGame(b, it => (it.acc[ph] ? it.acc[ph][k] : NaN)), byGame(c, it => (it.acc[ph] ? it.acc[ph][k] : NaN))); if (!p) continue; r[k] = p; if (PRIM.has(k)) { if (p.lo > 0) worse.push(`${ph} ${k === 'ae' ? 'MAE' : 'Brier'}`); if (p.hi < 0) better.push(`${ph} ${k === 'ae' ? 'MAE' : 'Brier'}`); } } if (Object.keys(r).length) o.acc[ph] = r; }
  for (const [k] of [...STAB, ...STAB2]) { const p = pairedOf(byGame(b, it => it.stab[k]), byGame(c, it => it.stab[k])); if (p) o.stab[k] = p; }
  const X = shB.get(`${sp}|${fam}`), Y = shC.get(`${sp}|${fam}`); if (X && Y) { o.stab.shown = pairedOf(new Map([...X].map(([k, v]) => [k, v.shown])), new Map([...Y].map(([k, v]) => [k, v.shown]))); const LG = [X, Y].map(m => [...m.values()].flatMap(v => v.lag)); o.lag5 = LG.map(settledQ); o.runs5 = Math.min(...LG.map(x => x.length)); }
  const dn = k => !!o.stab[k] && o.stab[k].hi < 0, up = k => !!o.stab[k] && o.stab[k].lo > 0, rule = ruleOf(sp, fam), why = [];
  const calm = dn('boom50') || dn('swing'), lagUp = o.lag5 && o.lag5[0] != null && o.lag5[1] != null && o.runs5 >= GATE && o.lag5[1] > o.lag5[0];
  if (rule === 'whipsaw') { if (!calm) why.push('neither the boomerang rate nor the swing falls by an interval excluding zero'); if (!dn('flips')) why.push('the raw flips don\'t fall by one'); }
  else if (rule === 'stint') { if (!calm && !dn('stintP')) why.push('neither a bench stint\'s move, the boomerang rate nor the swing falls by an interval excluding zero'); for (const k of ['stintP', 'boom50', 'swing', 'turns']) if (up(k)) why.push(`${k} worse by one`); }
  else { if (!better.length) why.push('no primary accuracy metric better by an interval excluding zero'); for (const k of ['boom50', 'swing', 'flips']) if (up(k)) why.push(`${k} worse by one`); }
  if (up('shown')) why.push('the displayed flips rise'); if (lagUp) why.push(`the Settled layer's run lag in the last 5:00 grows (p95 ${o.lag5[0]} → ${o.lag5[1]} s)`);
  if (worse.length) why.push(`worse: ${worse.join(', ')}`);
  const none = [...Object.values(o.acc).flatMap(r => Object.values(r)), ...Object.values(o.stab)].every(p => !p || (p.d === 0 && p.lo === 0 && p.hi === 0));
  return Object.assign(o, { rule, better, worse, verdict: none ? 'UNCHANGED' : why.length ? 'FAIL' : 'PASS', why: none ? [] : why, indicative: o.n < GATE });
}
const out = { base: files[0], cands: files.slice(1), sigma: sigSrc, epsK: EPS_K, path: SER ? '15-s series' : '60-s states and scores', sports: {} };
for (const [sp, F] of ARMS[0]) { out.sports[sp] = {}; for (const [fam, L] of F) out.sports[sp][fam] = { ...describe(L, sp, fam, SHOWN[0]), cands: ARMS.slice(1).map((arm, i) => (arm.get(sp) && arm.get(sp).get(fam) ? compare(L, arm.get(sp).get(fam), sp, fam, SHOWN[0], SHOWN[i + 1]) : null)) }; }
if (A.json) fs.writeFileSync(A.json, JSON.stringify(out, null, 1));

// ---------------------------------------------------------------- the tables
const f = (v, d = 3) => (Number.isFinite(v) ? v.toFixed(d) : '—'), pct = v => (Number.isFinite(v) ? `${(100 * v).toFixed(1)}%` : '—'), dpc = v => (Number.isFinite(v) ? `${v >= 0 ? '+' : ''}${(100 * v).toFixed(1)}%` : '—'), name = x => path.basename(x).replace(/\.json(\.gz)?$/, '');
const LAB = { T: 'game total', M: 'margin (its chance: the win)', mT: 'scoring model, total', mM: 'scoring model, margin', 't:all': 'every team count (in σ)', 'p:all': 'every prop (in σ)' }, lab = (x, sp = '') => (LAB[x] ? `**${x}** ${LAB[x]}` : `**${x}**`) + (sp === POOL && !/all$/.test(x) ? ' (in σ)' : '');
const row = c => console.log(`| ${c.join(' | ')} |`), head = c => { row(c); console.log(`|${c.map(() => '---').join('|')}|`); };
for (const [sp, F] of Object.entries(out.sports)) {
  if (!files[1]) {
    console.log(`\n### ${sp} — ${name(files[0])}\n\nAccuracy\n`);
    head(['family', 'phase', 'games', 'rows', 'MAE', 'RMSE', 'Brier', 'log-loss', 'ECE', 'Brier ±σ', 'ECE ±σ', '50 % / 80 % range held']);
    for (const [fam, x] of Object.entries(F)) for (const [ph, a] of Object.entries(x.acc)) { const d = x.stab.sigma < 3 ? 3 : 2; row([lab(fam, sp), ph + (a.games < GATE ? ' (indicative)' : ''), a.games, a.items, f(a.mae, d), f(a.rmse, d), f(a.brier, 4), f(a.ll, 4), f(a.ece, 3), f(a.brierS, 4), f(a.eceS, 3), Number.isFinite(a.c80) ? `${pct(a.c50)} / ${pct(a.c80)}` : '—']); }
    console.log(`\nStability (σ: ${sigSrc}; the total and margin on the ${out.path})\n`);
    head(['family', 'games', 'σ', 'ε', 'swing, σ: mean (median / p90)', 'boomerang θ 0.25 / 0.5 / 0.75', 'raw flips', 'turns ≥ 0.25σ', 'chance turns ≥ 15 pts', 'a bench stint\'s move: chance pts · σ (stints)', 'own σ: swing · boomerang', 'shown flips: raw → Settled (run lag, last 5:00, p95)', 'first moment − prior: T / chance (max)', 'card ≠ Projections tab: moments (mean gap)']);
    for (const [fam, x] of Object.entries(F)) { const s = x.stab; row([lab(fam), s.games + (s.games < GATE ? ' (indicative)' : ''), inSig(sp, fam) ? 'each its own' : f(s.sigma, 2), s.eps == null ? '—' : f(s.eps, 3), `${f(s.swing, 2)} (${f(s.swingMed, 2)} / ${f(s.swingP90, 2)})`, `${pct(s.boom25)} / **${pct(s.boom50)}** / ${pct(s.boom75)}`, f(s.flips, 2), f(s.turns, 2), f(s.turnsP, 2), s.stints ? `${f(s.stintP, 1)} · ${f(s.stintT, 2)} (${s.stints})` : '—', Number.isFinite(s.swingOwn) ? `${f(s.swingOwn, 2)} · ${pct(s.boomOwn)}` : '—', s.shownFlips != null ? `${f(s.rawFlips, 1)} → ${f(s.shownFlips, 1)}${s.lag5 != null ? ` (${s.lag5} s)` : ''}` : '—', s.live0 ? `${f(s.live0.T, 3)} / ${f(s.live0.p, 3)}` : '—', s.tab ? `${pct(s.tab.share)} (${f(s.tab.mean, 3)})` : '—']); }
    continue;
  }
  files.slice(1).forEach((cf, ci) => {
    console.log(`\n### ${sp} — ${name(files[0])} → ${name(cf)}\n\nBase → candidate (Δ%) [90% of Δ, bootstrap over games]; * excludes zero; lower is better, but for the range held: 0.800 is honest\n`);
    const cell = (p, d) => (p ? `${f(p.base, d)} → ${f(p.cand, d)} (${dpc(p.dp)}) [${f(p.lo, d + 1)}, ${f(p.hi, d + 1)}]${p.lo > 0 || p.hi < 0 ? ' *' : ''}` : '—');
    head(['family', 'phase', 'games', ...ACC.map(x => x[1])]);
    for (const [fam, x] of Object.entries(F)) { const o = x.cands[ci]; if (!o || !o.n) continue; for (const [ph, r] of Object.entries(o.acc)) row([lab(fam), ph, r.ae ? r.ae.n + (r.ae.n < GATE ? ' (indicative)' : '') : 0, cell(r.ae, x.stab.sigma < 3 ? 3 : 2), cell(r.b, 4), cell(r.bS, 4), r.c80 ? cell(r.c80, 3).replace(' *', ' (moves)') : '—']); }
    console.log(''); head(['family', 'games', ...STAB.map(x => x[1]), 'shown flips', ...STAB2.map(x => x[1])]);
    for (const [fam, x] of Object.entries(F)) { const o = x.cands[ci]; if (!o || !o.n) continue; const c2 = k => cell(o.stab[k], k.startsWith('boom') ? 3 : 2); row([lab(fam), o.n + (o.indicative ? ' (indicative)' : ''), ...STAB.map(([k]) => c2(k)), c2('shown') + (o.lag5 && o.lag5[0] != null ? ` · run lag p95 ${o.lag5[0]} → ${o.lag5[1]} s` : ''), ...STAB2.map(([k]) => c2(k))]); }
    console.log(''); head(['family', 'rule', 'games', 'verdict', 'better (excluding zero)', 'why not']);
    for (const [fam, x] of Object.entries(F)) { const o = x.cands[ci]; if (!o) continue; if (!o.n) { row([lab(fam), '—', 0, 'not comparable', '—', `${o.off} rows with another line or prior — run the candidate with --priorFrom and --lines`]); continue; } row([lab(fam), o.rule, o.n, `${o.verdict}${o.indicative && o.verdict !== 'UNCHANGED' ? ' (indicative: under 40 games)' : ''}`, o.better.join(', ') || '—', [...o.why, ...(o.off ? [`${o.off} rows left out: another line or prior`] : [])].join('; ') || '—']); }
  });
}
