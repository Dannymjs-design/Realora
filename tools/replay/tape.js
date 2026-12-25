#!/usr/bin/env node
// tape (the remaster) — what the panel's chances were worth, read off a price tape: run3.js --series=30 --tape keeps, every 30 s of a
// finished game, our chance for a ladder of lines round the projected total and margin (series.ch).
//   node tools/replay/tape.js said  <sport> <tape>            said against came: what we said at 60–70, 70–85, 85–95 and 95+ and how often it
//                                                             came, by the part of the game; the likely range's share of finals; the slope
//   node tools/replay/tape.js pair  <sport> <base> <build>    two builds on the same games and moments: likelihood of the final, Brier of
//                                                             every line, the bias (minus is better), the older and the newer half apart
//   node tools/replay/tape.js rival <sport> <tape>            our price against the plain rival: the score now + the number from before the
//                                                             game over the minutes left, its spread the width we started with. Minus: ours is
//                                                             better. A live term stays only where the build beats the rival with it, not without.
//   node tools/replay/tape.js lines <sport> <tape>            the line named at 85 (a spread 60): how often it changes a game, how long one stands
//   node tools/replay/tape.js gate  <sport> <base> <build>    said 70–85 and 85–95 for both, the pairing, and the named line's changes: the page a
//                                                             change of a model is judged by
//   node tools/replay/tape.js table <sport>:<base>:<build> …  one row a league: said against came over the whole game, base and build, and the
//                                                             call's changes a game
//   --call=<script copy>  (default the repository's) whose own call (nlStep, 1.84.24) names the lines: named, kept until it breaks, as good as
//                         in, the pause after. Without one in it, only the first line at the bar at each look is counted.
// A game counts once in every cell, whatever its number of moments; ± is 90 % by game. The bias is what came less what we said.
'use strict';
const fs = require('fs'), path = require('path');
const REG = { nba: 2880, wnba: 2400, ncaam: 2400, ncaaw: 2400, nfl: 3600, ncaaf: 3600, nhl: 3600, soccer: 5400 };
const Phi = z => { const t = 1 / (1 + 0.2316419 * Math.abs(z)), d = 0.3989422804 * Math.exp((-z * z) / 2) * t * (0.31938153 + t * (-0.356563782 + t * (1.781477937 + t * (-1.821255978 + t * 1.330274429)))); return z > 0 ? 1 - d : d; };
const Inv = p => { const q = Math.min(0.9999, Math.max(0.0001, p)); let lo = -4, hi = 4; for (let i = 0; i < 30; i++) { const m = (lo + hi) / 2; if (Phi(m) < q) lo = m; else hi = m; } return (lo + hi) / 2; };
const mean = a => a.reduce((x, y) => x + y, 0) / Math.max(1, a.length), sdv = a => { const m = mean(a); return Math.sqrt(a.reduce((x, y) => x + (y - m) ** 2, 0) / Math.max(1, a.length - 1)); };
const ci = a => (1.645 * sdv(a)) / Math.sqrt(Math.max(1, a.length));
/** The parts of a game: [name, from, to] in shares of regulation played. */
const PHASE = [['before', -1, 0.004], ['1st third', 0.004, 1 / 3], ['2nd third', 1 / 3, 2 / 3], ['last third', 2 / 3, 0.94], ['the end', 0.94, 1.0001]], BAND = [[0.6, 0.7], [0.7, 0.85], [0.85, 0.95], [0.95, 0.995]];

/** A tape's games, oldest first: { key, FT, FM, C: [{ e, P, now, d, T, M, tz, mz, bt, bm }] } — tz / mz the ladders as [line, z] (P under the
 *  total; the home margin past the line). */
function read(file, sport) {
  const pairs = l => { const o = []; for (let i = 0; i < (l || []).length; i += 2) o.push([l[i], Inv(l[i + 1])]); return o; };
  return JSON.parse(fs.readFileSync(path.resolve(file), 'utf8')).games.filter(g => (!sport || !g.sport || g.sport === sport) && g.series && g.series.ch && g.series.ch.length > 12 && g.final).map(g => ({ key: g.key || g.id, FT: +g.final.T, FM: +g.final.M,
    C: g.series.ch.map(c => ({ at: c[0], e: c[1], P: c[2], now: c[3] + c[4], d: c[4] - c[3], T: c[5], M: c[6], tz: pairs(c[7]), mz: pairs(c[8]), bt: c[9], bm: c[10] })) })).sort((a, b) => a.C[0].at - b.C[0].at);
}
const lerp = (z, x) => { const n = z.length; if (!n) return null; if (n === 1) return z[0][1]; let i = 0; while (i < n - 2 && x > z[i + 1][0]) i++; const [a, u] = z[i], [b, v] = z[i + 1]; return u + ((v - u) * (x - a)) / (b - a); };
const under = (c, L) => (L < c.now ? 0 : Phi(lerp(c.tz, L) ?? 4)), past = (c, x) => { const z = lerp(c.mz, x); return z == null ? null : Phi(z); };
/** P(the final is F) as this moment has it, a whole number of points. */
const mass = (c, kind, F) => Math.max(0.002, kind === 'total' ? under(c, F + 0.5) - under(c, F - 0.5) : past(c, F - 0.5) - past(c, F + 0.5));
const momentsOf = (g, reg, [, a, b], k = 12) => { const C = g.C.filter((c, i) => (a < 0 ? i === 0 || c.e / reg <= b : c.e / reg > a && c.e / reg <= b)), st = Math.max(1, Math.floor(C.length / k)); return C.filter((_, i) => i % st === 0); };

// ---------------------------------------------------------------- said against came
/** → { total | margin: [{ phase, bands: [{ said, came, ci, n }], range, slope }] } — slope: of what came on the logit of what we said (1 is right, under 1 too sure). */
function said(G, sport) {
  const reg = REG[sport], out = {};
  for (const kind of ['total', 'margin']) out[kind] = PHASE.map(ph => {
    const cell = BAND.map(() => []), cov = [], pts = [];
    for (const g of G) {
      const acc = BAND.map(() => [0, 0, 0]), rg = [0, 0], F = kind === 'total' ? g.FT : g.FM;
      for (const c of momentsOf(g, reg, ph)) {
        const b = kind === 'total' ? c.bt : c.bm; if (b) { rg[1]++; if (F >= Math.min(...b) && F <= Math.max(...b)) rg[0]++; }
        for (const [L] of kind === 'total' ? c.tz : c.mz) {
          if (kind === 'total' && L < c.now) continue; const p = kind === 'total' ? under(c, L) : 1 - past(c, L), w = F < L ? 1 : 0;
          for (const [q, v] of [[p, w], [1 - p, 1 - w]]) { const k = BAND.findIndex(([x, y]) => q >= x && q < y); if (k >= 0) { acc[k][0] += q; acc[k][1] += v; acc[k][2]++; } }
          if (p > 0.02 && p < 0.98) pts.push([Math.log(p / (1 - p)), w]);
        }
      }
      acc.forEach((x, k) => { if (x[2]) cell[k].push([x[0] / x[2], x[1] / x[2]]); }); if (rg[1]) cov.push(rg[0] / rg[1]);
    }
    let a = 0, s = 1; for (let it = 0; it < 25 && pts.length > 50; it++) { let g0 = 0, g1 = 0, h0 = 0, h1 = 0, h2 = 0; for (const [x, y] of pts) { const q = 1 / (1 + Math.exp(-(a + s * x))), v = q * (1 - q); g0 += y - q; g1 += (y - q) * x; h0 += v; h1 += v * x; h2 += v * x * x; } const D = h0 * h2 - h1 * h1; if (!(D > 0)) break; a += (h2 * g0 - h1 * g1) / D; s += (h0 * g1 - h1 * g0) / D; }
    return { phase: ph[0], bands: cell.map(v => ({ said: mean(v.map(x => x[0])), came: mean(v.map(x => x[1])), ci: ci(v.map(x => x[1] - x[0])), n: v.length })), range: cov.length ? mean(cov) : null, slope: s };
  });
  return out;
}

// ---------------------------------------------------------------- two prices of the same moments
/** other(c, g, kind) → that moment's chances from elsewhere: { mass(F), under(L) } or null. → a row a kind and phase: { ll, br, bias } each the
 *  mean by game of ours less the other's (thousandths), its ±, and by half. */
function versus(G, sport, other) {
  const reg = REG[sport], H = Math.floor(G.length / 2), out = [];
  for (const kind of ['total', 'margin']) for (const ph of PHASE) {
    const ll = [], br = [], half = [], bias = [[], []];
    G.forEach((g, gi) => {
      const F = kind === 'total' ? g.FT : g.FM, l = [], b = [], m0 = [], m1 = [];
      for (const c of momentsOf(g, reg, ph, 4)) {
        const z = kind === 'total' ? c.tz : c.mz, q = z.length < 3 ? null : other(c, g, kind); if (!q) continue;
        l.push(-Math.log(mass(c, kind, F)) + Math.log(Math.max(0.002, q.mass(F)))); let s = 0, n = 0;
        for (const [L] of z) { const p = kind === 'total' ? under(c, L) : 1 - past(c, L); if (!(p > 0.03 && p < 0.97)) continue; const w = F < L ? 1 : 0; s += (p - w) ** 2 - (q.under(L) - w) ** 2; n++; }
        if (n) b.push(s / n); m0.push(F - q.mu); m1.push(F - (kind === 'total' ? c.T : c.M));
      }
      if (l.length) { ll.push(1000 * mean(l)); br.push(b.length ? 1000 * mean(b) : 0); half.push(gi < H ? 0 : 1); bias[0].push(mean(m0)); bias[1].push(mean(m1)); }
    });
    out.push({ kind, phase: ph[0], n: ll.length, ll: mean(ll), llCi: ci(ll), llHalf: [0, 1].map(h => mean(ll.filter((_, i) => half[i] === h))), br: mean(br), brCi: ci(br), bias: [mean(bias[0]), mean(bias[1])] });
  }
  return out;
}
/** A build against its base: the base's look at the same clock and the same score (a score can fall on a look's own second: two looks, one
 *  clock); without one, its last look up to then. */
function pair(B, C, sport) {
  const M = new Map(B.map(g => [g.key, g])), G = C.filter(g => M.has(g.key));
  return versus(G, sport, (c, g, kind) => { const b = M.get(g.key).C; let x = null, same = null; for (const y of b) { if (y.e > c.e + 1) break; x = y; if (Math.abs(y.e - c.e) <= 1 && y.now === c.now && y.d === c.d && (!same || Math.abs(y.e - c.e) < Math.abs(same.e - c.e))) same = y; } x = same || x; if (!x || (kind === 'total' ? x.tz : x.mz).length < 3) return null; return { mu: kind === 'total' ? x.T : x.M, mass: F => mass(x, kind, F), under: L => (kind === 'total' ? under(x, L) : 1 - past(x, L)) }; });
}
/** The plain rival: the number from before the game over the minutes left on top of the score now, a normal whose spread is the width our own
 *  price started with, by the root of the time left. */
function rival(G, sport) {
  const reg = REG[sport], width = l => { const a = l[0], b = l[l.length - 1]; return Math.abs((b[0] - a[0]) / (b[1] - a[1] || 1e-9)); };
  return versus(G, sport, (c, g, kind) => {
    const s = g.C[0], z = kind === 'total' ? s.tz : s.mz; if (s.e > 0.02 * reg || z.length < 3) return null; const left = Math.max(1 / reg, 1 - c.e / reg), w0 = width(z) * Math.sqrt(left), sd = Math.max(0.35, w0), mu = kind === 'total' ? c.now + s.T * left : c.d + s.M * left;
    const cdf = x => Phi((x - mu) / sd), floor = kind === 'total' ? cdf(c.now - 0.5) : 0, P = x => (kind === 'total' && x < c.now ? 0 : (cdf(x) - floor) / Math.max(1e-9, 1 - floor)); return { mu, mass: F => P(F + 0.5) - P(F - 0.5), under: P };
  });
}

// ---------------------------------------------------------------- the line counter
/** The line named at the bar at every look, side by side (Under, Over, the side ahead's spread): the changes a game, the minutes one stands, and how
 *  often the one named first came. */
function lines(G, sport, bar = 0.85, spread = 0.6) {
  const reg = REG[sport], one = side => {
    const ch = [], st = [], first = [];
    for (const g of G) {
      let k = null, e0 = 0, n = 0, seen = null;
      for (const c of g.C) {
        if (c.e > reg) break; let L = null;
        if (side !== 'spread') { for (const [x] of side === 'under' ? c.tz : [...c.tz].reverse()) { if (x < c.now) continue; const p = side === 'under' ? under(c, x) : 1 - under(c, x); if (p >= bar) { L = side + x; if (!seen) seen = [p, (side === 'under' ? g.FT < x : g.FT > x) ? 1 : 0]; break; } } }
        else if (c.mz.length > 2) { const h = c.M >= 0; for (const [x] of h ? [...c.mz].reverse() : c.mz) { const p = h ? past(c, x) : 1 - past(c, x); if (p >= spread) { L = (h ? 'h' : 'a') + x; if (!seen) seen = [p, (h ? g.FM > x : g.FM < x) ? 1 : 0]; break; } } }
        if (L !== k) { if (k) { n++; st.push((c.e - e0) / 60); } k = L; e0 = c.e; }
      }
      ch.push(n); if (seen) first.push(seen);
    }
    st.sort((a, b) => a - b); return { side, changes: mean(ch), stands: st.length ? st[Math.floor(st.length / 2)] : null, first: first.length ? [mean(first.map(x => x[0])), mean(first.map(x => x[1])), first.length] : null };
  };
  return ['under', 'over', 'spread'].map(one);
}

/** The call (1.84.24): the script's own nlStep walked over the tape's looks, one reading from before the game: the first line NL's room past the
 *  bar, kept until it breaks, is as good as in or is settled; then none until the next period or NL's pause. → a row a side: lines named after the
 *  first a game (changes), minutes one stood, broken and as good as in a game, the first one's chance and whether it came. S: { nlStep, NL,
 *  nlNextPer } of the script. The spread's side is the reading's: the one projected to lead before the game. */
function calls(G, sport, S, bar = 85, spread = 60) {
  const reg = REG[sport], PER = { nba: 720, wnba: 600, ncaam: 1200, ncaaw: 600, nfl: 900, ncaaf: 900, nhl: 1200, soccer: 2700 }[sport], g0 = { sport, seasonType: 'regularseason' };
  return ['under', 'over', 'spread'].map(side => {
    const T = side !== 'spread', R = T ? S.NL.T : S.NL.S, B = T ? bar : spread, ch = [], st = [], br = [], as = [], first = [];
    for (const g of G) {
      const h = g.C.length ? g.C[0].M >= 0 : true; let C = null, open = null, n = 0, b = 0, i0 = 0, one = null;
      for (const c of g.C) {
        if (c.e > reg) break; if (!T && c.mz.length < 3) continue;
        const pc = k => { const p = T ? (side === 'under' ? under(c, k) : 1 - under(c, k)) : h ? past(c, -k) : 1 - past(c, k); return p == null || !Number.isFinite(p) ? null : Math.round(100 * Math.min(0.99, Math.max(0.01, p))); };
        const done = k => (T && c.now > k ? (side === 'under' ? 'lost' : 'won') : null);
        // (every half-point line between the ladder's ends, the nearest first — a spread's the one that lays the most)
        const z = T ? c.tz : c.mz, lo = Math.floor(z[0][0]) + 0.5, hi = z[z.length - 1][0], L = []; for (let x = lo; x <= hi + 1e-9; x++) if (!T || x >= c.now) L.push(T || !h ? x : -x); if (T ? side === 'over' : h) L.reverse();
        const E = { R, B, now: { x: Math.max(0, c.e), p: Math.min(reg / PER, Math.floor(c.e / PER) + 1), a: 0, h: 0, r: 1 }, next: S.nlNextPer ? S.nlNextPer(Math.max(0, c.e), sport, g0) : (Math.floor(c.e / PER) + 1) * PER,
          pc: C0 => pc(C0.k), done: C0 => done(C0.k), re: () => null, from: () => null, first: () => { for (const k of L) { const p = pc(k); if (p != null && p >= B + R.room && (R.top == null || p < R.top)) return { k, c: p }; } return null; } };
        const D = S.nlStep(C, E); if (D === C) continue;
        if (D && !D.e && (!C || C.e || D.k !== C.k)) { if (!one) one = [D.c / 100, D.k]; else if (!(C && C.e && C.k === D.k && D.n === C.n)) n++; open = c.e; }
        else if (D && !D.e && C && C.e) open = c.e; // (as good as in, and under the bar again: the line it was)
        if (D && D.e && !(C && C.e)) { if (open != null) st.push((c.e - open) / 60); open = null; if (D.e.w === 1) b++; if (D.e.w === 2) i0++; }
        C = D;
      }
      ch.push(n); br.push(b); as.push(i0); if (one) { const F = T ? g.FT : h ? g.FM : -g.FM, k = one[1]; first.push([one[0], T ? ((side === 'under' ? F < k : F > k) ? 1 : 0) : F + k > 0 ? 1 : 0]); }
    }
    st.sort((a, b) => a - b); return { side, changes: mean(ch), stands: st.length ? st[Math.floor(st.length / 2)] : null, broken: mean(br), asIn: mean(as), first: first.length ? [mean(first.map(x => x[0])), mean(first.map(x => x[1])), first.length] : null };
  });
}
/** Said against came over the whole game (its three thirds and before it, the last tenth too), a game once: [70–85, 85–95] of a kind. */
function whole(G, sport, kind) {
  const reg = REG[sport], cell = [[], []], B2 = [[0.7, 0.85], [0.85, 0.95]];
  for (const g of G) { const acc = [[0, 0, 0], [0, 0, 0]], F = kind === 'total' ? g.FT : g.FM;
    for (const ph of PHASE) for (const c of momentsOf(g, reg, ph, 6)) for (const [L] of kind === 'total' ? c.tz : c.mz) { if (kind === 'total' && L < c.now) continue; const p = kind === 'total' ? under(c, L) : 1 - past(c, L), w = F < L ? 1 : 0; for (const [q, v] of [[p, w], [1 - p, 1 - w]]) { const k = B2.findIndex(([x, y]) => q >= x && q < y); if (k >= 0) { acc[k][0] += q; acc[k][1] += v; acc[k][2]++; } } }
    acc.forEach((x, k) => { if (x[2]) cell[k].push([x[0] / x[2], x[1] / x[2]]); }); }
  return cell.map(v => ({ said: mean(v.map(x => x[0])), came: mean(v.map(x => x[1])), ci: ci(v.map(x => x[1] - x[0])), n: v.length }));
}

// ---------------------------------------------------------------- the pages
const pc = x => (Number.isFinite(x) ? (100 * x).toFixed(1) : '–'), n1 = x => (Number.isFinite(x) ? x.toFixed(1) : '–');
const saidRow = (r, ks) => `  ${r.phase.padEnd(11)}${ks.map(k => { const b = r.bands[k]; if (!b.n) return '–'.padEnd(26); const off = Math.abs(b.came - b.said) > b.ci; return `${pc(b.said)} → ${pc(b.came)} ±${pc(b.ci)}${off ? (b.came < b.said ? ' LOW' : ' high') : ''}`.padEnd(26); }).join('')} slope ${r.slope.toFixed(2)} · range holds ${pc(r.range)}`;
const pairRow = r => `  ${r.kind.padEnd(7)}${r.phase.padEnd(11)} likelihood ${n1(r.ll).padStart(7)} ±${n1(r.llCi)} (${r.llHalf.map(n1).join(' | ')})`.padEnd(66) + ` Brier ${n1(r.br).padStart(6)} ±${n1(r.brCi)}`.padEnd(24) + ` came less said ${r.bias[0].toFixed(2)} → ${r.bias[1].toFixed(2)} (${r.n})`;
const lineRow = r => `  ${r.side.padEnd(7)} changes a game ${n1(r.changes).padStart(5)} · one stands ${r.stands == null ? '–' : n1(r.stands)} min · the first one said ${r.first ? `${pc(r.first[0])}, came ${pc(r.first[1])} (${r.first[2]})` : '–'}`;
module.exports = { read, said, pair, rival, lines, calls, whole, versus, under, past, mass, Phi, Inv, REG, PHASE, BAND };
if (require.main === module) {
  const [cmd, sport, a, b] = process.argv.slice(2).filter(x => !x.startsWith('--')), bad = m => { console.error(m); process.exit(2); };
  const callOf = () => { const f = (process.argv.find(x => x.startsWith('--call=')) || '').slice(7) || path.join(__dirname, '..', '..', 'real-predictor.user.js'), src = fs.readFileSync(f, 'utf8'); return /function nlStep\(/.test(src) ? require('../../tests/_script').load(['nlStep', 'NL', 'nlNextPer'], {}, { src }) : null; };
  const callRow = r => `  ${r.side.padEnd(7)} the call: other lines a game ${n1(r.changes).padStart(4)} · one stands ${r.stands == null ? '–' : n1(r.stands)} min · broken ${n1(r.broken)} · as good as in ${n1(r.asIn)} a game · the first one said ${r.first ? `${pc(r.first[0])}, came ${pc(r.first[1])} (${r.first[2]})` : '–'}`;
  if (cmd === 'table') {
    const S = callOf(), bd = b => `${pc(b.said)} → ${pc(b.came)}`.padEnd(15), rows = process.argv.slice(3).filter(x => !x.startsWith('--')).map(x => x.split(':'));
    if (!rows.length || rows.some(r => !REG[r[0]] || !r[1] || !r[2])) bad('usage: node tools/replay/tape.js table <sport>:<base tape>:<build tape> …');
    console.log('said → came over the whole game, a game once (± 90 % of the build)'.padEnd(20)); console.log(`${''.padEnd(16)}${['70–85 base', 'build', '±', '85–95 base', 'build', '±'].map((x, i) => x.padEnd(i % 3 === 2 ? 6 : 16)).join('')}`);
    for (const [sp, x, y] of rows) { const A = read(x, sp), B = read(y, sp), keys = new Set(B.map(g => g.key)), A1 = A.filter(g => keys.has(g.key)); for (const kind of ['total', 'margin']) { const u = whole(A1, sp, kind), v = whole(B, sp, kind); console.log(`${sp.padEnd(7)} ${kind.padEnd(7)} ${[0, 1].map(k => `${bd(u[k])} ${bd(v[k])} ${pc(v[k].ci).padEnd(5)}`).join(' ')} (${v[1].n})`); } if (S) for (const [n, G] of [['base', A1], ['build', B]]) console.log(`        ${n.padEnd(6)}${calls(G, sp, S).map(r => `${r.side} ${n1(r.changes)} other lines a game, first said ${r.first ? pc(r.first[0]) : '–'} came ${r.first ? pc(r.first[1]) : '–'}`).join(' · ')}`); }
    process.exit(0);
  }
  if (!REG[sport] || !a || !['said', 'pair', 'rival', 'lines', 'gate'].includes(cmd)) bad('usage: node tools/replay/tape.js said|rival|lines <sport> <tape> · pair|gate <sport> <base tape> <build tape> · table <sport>:<base>:<build> … [--call=<script>]');
  if ((cmd === 'pair' || cmd === 'gate') && !b) bad(`${cmd} needs two tapes: the base and the build`);
  const A = read(a, sport), B = b ? read(b, sport) : null; if (!A.length || (B && !B.length)) bad('no game with a price tape in it (run3.js --series=30 --tape)');
  const page = (G, ks) => { const R = said(G, sport); for (const k of ['total', 'margin']) { console.log(` ${k}`); for (const r of R[k]) console.log(saidRow(r, ks)); } };
  console.log(`${sport} · ${A.length} games${B ? ` against ${B.length}` : ''}`);
  if (cmd === 'said') page(A, [0, 1, 2, 3]);
  if (cmd === 'rival') { console.log(' ours less the plain rival (thousandths; minus is better for us)'); for (const r of rival(A, sport)) console.log(pairRow(r)); }
  const SC = cmd === 'lines' || cmd === 'gate' ? callOf() : null, lineRows = G => { for (const r of lines(G, sport)) console.log(lineRow(r)); if (SC) for (const r of calls(G, sport, SC)) console.log(callRow(r)); }; // (the first line at the bar at each look; and the call, kept until it breaks)
  if (cmd === 'lines') lineRows(A);
  if (cmd === 'pair' || cmd === 'gate') { console.log(' the build less the base (thousandths; minus is better; older | newer half)'); for (const r of pair(A, B, sport)) console.log(pairRow(r)); }
  if (cmd === 'gate') for (const [n, G] of [['the base', A], ['the build', B]]) { console.log(` ${n}: said 70–85, 85–95 against came`); page(G, [1, 2]); lineRows(G); }
}
