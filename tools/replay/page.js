// tools/replay/page.js (the model remaster) — score3.js --page: one table a sport with everything a change is judged by, one result or a candidate beside the
// base. A module: score3.js hands it the results as it has read them and prints what it gives back.
// ROWS: the total; the margin (its chance: who wins) and the lines round it; the quarters, halves and periods (run3.js --parts); every prop, the props'
//   lines of 1.5 and under and of 2.5 and under; the players' first quarter (--parts); every side count; with --every each family of props and side counts too.
// COLUMNS: MAE and RMSE of the projection; the lean (what we said less what it came to: + is said too high); Brier and log-loss of the chance; what was said
//   and what came at 60–69, 70–79 and 80 and over, ± by game; the slope (1 honest, under 1 too sure) with its range (honest.js says how each is counted).
// TWO ARMS: base → candidate (Δ %) [the 90 % range of Δ over the same games], * where the range is clear of zero; minus is better everywhere: for the lean, a
//   band and the slope Δ is how much FURTHER from 0, from what came, from 1 the candidate is. A total or a margin's ladder stands round each arm's own number:
//   its bands and slope are shown side by side, without a range.
'use strict';
const { PHASES, HOOPS, mean, byGame, pairedOf, pairedFig, rng, SEED } = require('./measure'), H = require('./honest');
const WHEN = { Pre: 'Before', Early: 'Early', Mid: 'Mid', Late: 'Late' }, METRIC = [['mae', 'ae'], ['rmse', 'se'], ['lean', 'e'], ['brier', 'b'], ['ll', 'l']];
const only = (J, sp) => ({ ...J, games: (J.games || []).filter(g => g.sport === sp) });

/** One arm's figures of a set of items in a phase. */
function figures(L, ph) { const at = L.filter(it => it.acc[ph]); if (!at.length) return null; const g = k => byGame(at, it => it.acc[ph][k]), m = {}; for (const [n, k] of METRIC) { const v = mean([...g(k).values()]); m[n] = n === 'rmse' ? Math.sqrt(v) : v; } return { games: new Set(at.map(it => it.g)).size, rows: at.length, m }; }
/** The same of two arms, on the items and moments both have. */
function paired(b, c, ph) { const g = (L, k) => byGame(L, it => (it.acc[ph] ? it.acc[ph][k] : NaN)), o = {}; for (const [n, k] of METRIC) o[n] = n === 'rmse' ? pairedFig(g(b, k), g(c, k), 'root') : n === 'lean' ? pairedFig(g(b, k), g(c, k), 'lean') : pairedOf(g(b, k), g(c, k)); return o; }
const three = c => (c ? [1, 2, 5].map(i => c.bands[i]) : [null, null, null]);

// ---------------------------------------------------------------- the players' first quarter, half or period (run3.js --parts: games[].first)
const FWHEN = [['before, the card', r => r.cf.map(c => (c == null ? null : c / 100)), r => r.mu], ['before, the tracker', r => (r.v[0] ? r.v[0].slice(2) : []), r => (r.v[0] ? r.v[0][1] : null)], ['half way', r => (r.v[1] ? r.v[1].slice(2) : []), r => (r.v[1] ? r.v[1][1] : null)]];
/** → Map('every' | family → Map(when → { looks: Map(game → [look]), miss: Map(game → [said less came]) })); mate: only the rows and looks both arms priced. */
function firstOf(J, mate = null) {
  const o = new Map(), M = mate && new Map((mate.games || []).map(g => [g.key, new Map((g.first || []).map(r => [r.id, r]))])); const cell = (n, w) => { if (!o.has(n)) o.set(n, new Map()); const F = o.get(n); if (!F.has(w)) F.set(w, { looks: new Map(), miss: new Map() }); return F.get(w); }, add = (m, g, v) => { if (!m.has(g)) m.set(g, []); m.get(g).push(v); };
  for (const g of J.games || []) for (const r of g.first || []) {
    if (r.thin) continue; const z = M ? M.get(g.key) && M.get(g.key).get(r.id) : null; if (M && (!z || z.L.join() !== r.L.join() || z.thin)) continue;
    for (const [w, pOf, tOf] of FWHEN) { const P = pOf(r), Z = z ? pOf(z) : null, T = tOf(r); for (const n of ['every', r.fam]) { const c = cell(n, w); r.L.forEach((L, j) => { const p = P[j]; if (L == null || p == null || !(p > 0.0005 && p < 0.9995) || (Z && Z[j] == null) || r.L.indexOf(L) !== j) return; const y = r.fin > L ? 1 : 0; add(c.looks, g.key, p >= 0.5 ? [p, y, p, y] : [1 - p, 1 - y, p, y]); }); if (T != null) add(c.miss, g.key, T - r.fin); } }
  }
  return o;
}
function firstRows(J, cands, sp, every) {
  const A0 = firstOf(J), P = cands.map(K => [firstOf(J, K), firstOf(K, J)]), out = [], word = { ncaam: 'half', soccer: 'half', nhl: 'period' }[sp] || 'quarter';
  for (const n of A0.keys()) { if (n !== 'every' && !every && n !== 'pts' && n !== 'sog') continue; for (const [w] of FWHEN) { const c = A0.get(n).get(w); if (!c || c.looks.size < 10) continue; const g = [...c.looks.values()], ms = [...c.miss.values()], x = H.cellOf(g, rng(SEED), 100), all = n === 'every';
    const m = { mae: all ? null : mean(ms.map(a => mean(a.map(Math.abs)))), rmse: all ? null : Math.sqrt(mean(ms.map(a => mean(a.map(v => v * v))))), lean: all ? null : mean(ms.map(mean)), brier: x.brier, ll: x.logloss };
    const pr = P.map(([B, C]) => { const b = B.get(n) && B.get(n).get(w), k = C.get(n) && C.get(n).get(w); if (!b || !k) return null; const f = (q, z, fn) => new Map([...q[z]].map(([a, v]) => [a, fn(v)])), D = (z, fn) => pairedOf(f(b, z, fn), f(k, z, fn)), G = [...b.looks.keys()].filter(a => k.looks.has(a)), bl = G.map(a => b.looks.get(a)), cl = G.map(a => k.looks.get(a));
      return { m: { ...(all ? {} : { mae: D('miss', a => mean(a.map(Math.abs))), rmse: pairedFig(f(b, 'miss', a => mean(a.map(v => v * v))), f(k, 'miss', a => mean(a.map(v => v * v))), 'root'), lean: pairedFig(f(b, 'miss', mean), f(k, 'miss', mean), 'lean') }), brier: D('looks', H.brierG), ll: D('looks', H.llG) }, bands: [1, 2, 5].map(i => H.bandPair(bl, cl, H.BAND[i])), slope: H.slopePair(bl, cl) }; });
    out.push({ what: `Players' 1st ${word}: ${all ? 'every stat' : n}`, when: w, games: c.looks.size, rows: ms.reduce((a, b) => a + b.length, 0), m, bands: three(x), slope: x.slope, cands: pr }); } }
  return out;
}

// ---------------------------------------------------------------- the quarters, halves and periods
function partRows(J, cands) {
  const A0 = H.partsOf(J), C = cands.map(K => H.partsOf(K)), out = [], b3 = c => (c && c.bands ? c.bands : [null, null, null]);
  for (const [k, R] of A0) { const [part, when] = k.split('|'), x = H.partCell(R), Z = C.map(c => { const K = new Map((c.get(k) || []).map(r => [r.g, r])), b = R.filter(r => K.has(r.g)), q = b.map(r => K.get(r.g)); return b.length ? { b, c: q, x: H.partCell(q) } : null; });
    for (const [t, lab, fin, lad] of [['T', 'total', 'fT', 'L'], ['M', 'margin', 'fM', 'S']]) { const c = x[t]; if (!Number.isFinite(c.mae)) continue;
      const pr = Z.map(z => { if (!z) return null; const f = (L, fn) => new Map(L.filter(r => r[t] != null).map(r => [r.g, fn(r[t] - r[fin])])), D = fn => pairedOf(f(z.b, fn), f(z.c, fn)), same = z.b.every((r, i) => r[lad].map(q => q[0]).join() === z.c[i][lad].map(q => q[0]).join()), G = [z.b, z.c].map(L => new Map(L.map(r => [r.g, H.partG([r], lad, fin)[0]]).filter(q => q[1]))), P2 = fn => pairedOf(...G.map(g => new Map([...g].map(([a, L]) => [a, fn(L)])))), y = z.x[t];
        return { m: { mae: D(Math.abs), rmse: pairedFig(f(z.b, v => v * v), f(z.c, v => v * v), 'root'), lean: pairedFig(f(z.b, v => v), f(z.c, v => v), 'lean'), brier: same ? P2(L => mean(L.map(([p, y1]) => (p - y1) ** 2))) : null, ll: same ? P2(L => mean(L.map(([p, y1]) => -Math.log(y1 ? p : 1 - p)))) : null }, side: { bands: b3(y), slope: y.slope } }; });
      out.push({ what: `${part}, ${lab}`, when, games: x.games, rows: x.games, m: { mae: c.mae, rmse: c.rmse, lean: c.lean, brier: c.brier, ll: c.ll }, bands: b3(c).map(b => (b && b.looks >= 30 ? b : null)), slope: c.slope || null, cands: pr }); } }
  return out;
}

/** The page of one sport → its rows. base: { J, F: family → items }; cands: [{ J, two(family) → [base's items, the candidate's] on what both priced }]. */
function rowsOf(sp, base, cands, { every = false } = {}) {
  const J = only(base.J, sp), KJ = cands.map(c => only(c.J, sp)), cells = H.grade(H.cellsOf(J)), side = KJ.map(K => H.grade(H.cellsOf({ ...K, games: K.games.map(g => ({ ...g, states: [], rows: [] })) }))), two = KJ.map(K => H.pairs(J, K)), out = [];
  const add = (what, L, cell, { low = null, fam = null, ladder = false } = {}) => { for (const ph of PHASES) {
    const f = L ? figures(L, ph) : null, c = (cells[cell] || {})[ph]; if (!f && !c) continue; const m = f ? { ...f.m } : {}; if ((low || !L) && c) { m.brier = c.brier; m.ll = c.logloss; }
    const pr = cands.map((k, i) => { const P = (two[i][cell] || {})[ph], z = fam ? k.two(fam) : null, w = low && z ? z.map(q => q.filter(it => it.L <= low)) : z, q = w && w[0].length ? paired(w[0], w[1], ph) : {}; if (low && P) { q.brier = P.brier; q.ll = P.ll; } const y = ladder ? (side[i][cell] || {})[ph] : null; return { m: q, ...(P && !ladder ? { bands: P.bands, slope: P.slope } : {}), ...(y ? { side: { bands: three(y), slope: y.slope } } : {}) }; });
    out.push({ what, when: WHEN[ph], games: f ? f.games : c.games, rows: f ? f.rows : null, m, bands: three(c).map(b => (b && b.games >= 15 ? b : null)), slope: c ? c.slope : null, cands: pr }); } };
  const F = base.F, P = [...F.keys()].filter(k => /^p:/.test(k) && k !== 'p:all'), T = [...F.keys()].filter(k => /^t:/.test(k) && k !== 't:all'), lowL = P.flatMap(k => F.get(k));
  if (F.has('T')) add('Total', F.get('T'), 'total', { fam: 'T', ladder: true }); if (F.has('M')) add('Margin; its chance: the winner', F.get('M'), H.WHO, { fam: 'M' }); if (cells.margin) add('Lines round the margin', null, 'margin', { ladder: true });
  out.push(...partRows(J, KJ));
  if (F.has('p:all')) { add('Every prop (in spreads)', F.get('p:all'), 'props', { fam: 'p:all' }); for (const lo of [1.5, 2.5]) add(`Props, lines of ${lo} and under`, lowL.filter(it => it.L <= lo), `props, line ≤ ${lo}`, { low: lo, fam: 'p:*' }); if (every) for (const k of P) add(`Prop: ${k.slice(2)}`, F.get(k), `props: ${k.slice(2)}`, { fam: k }); }
  out.push(...firstRows(J, KJ, sp, every));
  if (F.has('t:all')) { add('Every side count (in spreads)', F.get('t:all'), 'side counts', { fam: 't:all' }); if (every) for (const k of T) add(`Side count: ${k.slice(2)}`, F.get(k), `side counts: ${k.slice(2)}`, { fam: k }); }
  return out;
}

// ---------------------------------------------------------------- printing
/** A figure with d places; a tie goes to the even digit, as BASELINE.md's was printed. */
const fx = (v, d) => { if (!Number.isFinite(v)) return '—'; const t = v * 10 ** d; return (Number.isInteger(v * 2 ** 20) && Math.abs(t % 1) === 0.5 ? (2 * Math.round(t / 2)) / 10 ** d : v).toFixed(d); };
const sg = (v, d) => (Number.isFinite(v) ? `${v >= 0 ? '+' : ''}${fx(v, d)}` : '—'), star = p => (p.lo > 0 || p.hi < 0 ? ' *' : ''), pc = v => (Number.isFinite(v) ? ` (${v >= 0 ? '+' : ''}${(100 * v).toFixed(1)} %)` : '');
/** One sport's table. ci: which candidate, or null for the base alone. */
function print(rows, ci, say = console.log) {
  const row = c => say(`| ${c.join(' | ')} |`), hd = ['what', 'when', 'games', 'rows', 'MAE', 'RMSE', 'lean', 'Brier', 'log-loss', '60–69', '70–79', '80 and over', 'slope']; row(hd); say(`|${hd.map(() => '---').join('|')}|`);
  for (const r of rows) {
    const d = r.m.mae < 3 ? 3 : 2, k = ci == null ? null : r.cands[ci] || { m: {} }, D = { mae: d, rmse: d, lean: d, brier: 4, ll: 3 }, one = (n, v) => (n === 'lean' ? sg(v, D[n]) : fx(v, D[n]));
    const met = n => { const p = k && k.m[n]; return p ? `${one(n, p.base)} → ${one(n, p.cand)}${n === 'lean' ? '' : pc(p.dp)} [${sg(p.lo, D[n] + 1)}, ${sg(p.hi, D[n] + 1)}]${star(p)}` : one(n, r.m[n]); }, b1 = b => (b ? `${b.said.toFixed(1)}→${b.came.toFixed(1)} ±${b.ci.toFixed(1)}` : '—');
    const band = i => { const b = r.bands[i]; if (!k) return b1(b); const p = k.bands && k.bands[i], s = k.side && k.side.bands[i]; return p ? `${b1(b)}; came less said ${sg(p.base, 1)} → ${sg(p.cand, 1)} [${sg(p.lo, 1)}, ${sg(p.hi, 1)}]${star(p)}` : s ? `${b1(b)} → ${b1(s)}` : b1(b); };
    const s1 = s => (s ? `${fx(s.s, 2)} [${fx(s.lo, 2)}, ${fx(s.hi, 2)}]` : '—'), slope = !k ? s1(r.slope) : k.slope ? `${fx(k.slope.base, 2)} → ${fx(k.slope.cand, 2)} [${sg(k.slope.lo, 2)}, ${sg(k.slope.hi, 2)}]${star(k.slope)}` : k.side ? `${s1(r.slope)} → ${s1(k.side.slope)}` : s1(r.slope);
    row([r.what, r.when, r.games, r.rows == null ? '—' : r.rows, ...['mae', 'rmse', 'lean', 'brier', 'll'].map(met), band(0), band(1), band(2), slope]);
  }
}
module.exports = { rowsOf, print, fx, firstOf, HOOPS };
