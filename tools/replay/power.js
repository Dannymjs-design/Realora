#!/usr/bin/env node
// tools/replay/power.js (the model remaster) — how small a gain N games can show, so that a rule names its expected gain and its games BEFORE the deciding run.
// PROVED: the paired 90 % range by game (score3.js) lies wholly under zero. How large must a true gain be to be proved 8 times in 10?
//   For a change that is RIGHT — it moves each number just as far as the truth asks — over N independent bets:
//     19.3 / N of the average miss (MAE) · 12.4 / N of the RMSE · 24.8 / N of the Brier or the log-loss (least). A change that is only partly right needs more.
//   One total or margin is ONE bet a game, however often it is looked at. A game's props are many, but fewer than its rows, as a side's go together: worthOf
//   counts them from how a game's misses move together — for a change that tells players apart, and for one that moves a whole side at once.
//   A change already run says it better: the spread of one game's difference (sd, a share of the old figure) gives the games a gain of that kind takes: need.
//   A band: ± 1.645 √(p (1 − p) / N), and (2.49 √(p (1 − p)) / off)² bets to see it `off` too sure (bandBets).
//   node tools/replay/power.js [--games=134,202,734]                     the smallest gains with N games; the bands
//   node tools/replay/power.js --gain=2                                  the independent bets a gain of 2 % takes
//   node tools/replay/power.js <result> … [--games=734,202]              what a game's props and side counts are worth in bets, and the smallest gains with its games
//   node tools/replay/power.js <base result> --against=<candidate>       a real change: each figure's Δ, one game's spread, the games for 1, 2 and 3 %   [--json=<file>]
'use strict';
const { PHASES, mean, read, itemsOf, accuracy, bothOf, byGame, pairedOf, sigmas } = require('./measure');
const Z = 2.49, RIGHT = { mae: 19.3, rmse: 12.4, brier: 24.8 }, NAME = { mae: 'MAE', rmse: 'RMSE', brier: 'Brier, log-loss' };
/** The smallest gain N independent bets can show of a right change, as a share; and the bets a gain takes. */
const least = (what, n) => RIGHT[what] / n, betsFor = (what, gain) => Math.ceil(RIGHT[what] / gain - 1e-9);
/** The games a gain (a share of the old figure) takes when one game's difference spreads by sd (the same share). */
const need = (sd, gain) => Math.ceil((Z * sd / gain) ** 2);
const bandRange = (n, p = 0.85) => 1.645 * Math.sqrt(p * (1 - p) / n), bandBets = (off, p = 0.85) => Math.ceil((Z * Math.sqrt(p * (1 - p)) / off) ** 2);

const AT = { Pre: 0, Early: 0.17, Mid: 0.5, Late: 0.83 }; // (one look a phase, nearest these shares of the game: a game's looks are not counted as bets)
/** A result's rows of one sport → { 'props|Pre|miss': { games, rows (a game), byPlayer, bySide } …, 'props ≤ 1.5|Pre|brier' …, 'side counts|…', 'p:pts|…', 't:reb|…' }: the independent bets a game's rows are worth. */
function worthOf(J, sp) {
  const V = {}, G = (J.games || []).filter(g => (!sp || g.sport === sp) && g.rows && g.rows.length), put = (k, g, who, side, x) => { const o = V[k] = V[k] || new Map(), m = o.get(g) || { n: 0, B: 0, pl: new Map(), sd: new Map() }; m.n++; m.B += x * x; m.pl.set(who, (m.pl.get(who) || 0) + x); m.sd.set(side, (m.sd.get(side) || 0) + x); o.set(g, m); };
  for (const g of G) {
    const ix = {}; for (const [ph, f] of Object.entries(AT)) { let b = -1, d = 9; g.ps.forEach((q, i) => { const e = Math.abs(q[0] - f); if (e < d) { d = e; b = i; } }); if (d < 0.04) ix[ph] = b; }
    for (const r of g.rows) for (const [ph, i] of Object.entries(ix)) {
      const v = r.v[i]; if (!v || r.fin == null) continue; const prop = r.kind === 'prop', K = prop ? 'props' : 'side counts', who = r.who + r.side;
      if (Number.isFinite(v[1]) && r.sd > 0) for (const k of [K, `${prop ? 'p' : 't'}:${r.fam}`]) put(`${k}|${ph}|miss`, g.key, who, r.side, (r.fin - v[1]) / r.sd);
      for (let j = 0; j < 3; j++) { const L = r.L[j], q = v[3 + j]; if (L == null || q == null || r.fin === L || v[0] > L) continue; for (const k of [K, ...(prop ? [1.5, 2.5].filter(x => L <= x).map(x => `props ≤ ${x}`) : [])]) put(`${k}|${ph}|brier`, g.key, who, r.side, (r.fin > L ? 1 : 0) - q); }
    }
  }
  const o = {}, sq = m => [...m.values()].reduce((a, x) => a + x * x, 0);
  for (const [k, m] of Object.entries(V)) { const M = [...m.values()]; if (M.length < 20) continue; const B = mean(M.map(x => x.B / x.n)), of = q => +(B / mean(M.map(x => sq(x[q]) / (x.n * x.n)))).toFixed(1); o[k] = { games: M.length, rows: Math.round(mean(M.map(x => x.n))), byPlayer: of('pl'), bySide: of('sd') }; }
  return o;
}
/** Two arms of the same games → [{ sport, fam, ph, what: 'mae' | 'brier', n, base, d, lo, hi (Δ and its range, shares), sd (one game's difference, a share), need: [games for 1, 2, 3 %] }]. */
function changeOf(J, K) {
  const A = itemsOf(J), B = itemsOf(K), S = sigmas(A), out = [];
  for (const [sp, F] of A) { const all = new Map(); const FF = new Map(F); for (const [fam, L] of F) if (/^[pt]:/.test(fam)) { const n = fam[0] === 'p' ? 'props' : 'side counts', M = new Map(((B.get(sp) || new Map()).get(fam) || []).map(x => [x.id, x])); for (const it of L) { const x = M.get(it.id); if (!x || (it.Ls ?? it.L) !== (x.Ls ?? x.L)) continue; if (!all.has(n)) all.set(n, []); all.get(n).push([it, x, S[sp][fam] || 1]); } } else if (/^m/.test(fam)) FF.delete(fam);
    const sets = [...['T', 'M'].filter(k => F.has(k)).map(k => { const M = new Map(((B.get(sp) || new Map()).get(k) || []).map(x => [x.id, x])); return [k === 'T' ? 'total' : 'margin; the winner', F.get(k).filter(it => M.has(it.id) && M.get(it.id).L === it.L).map(it => [it, M.get(it.id), 1])]; }), ...all];
    for (const [fam, P] of sets) { const Q = P.map(([x, y, s]) => { const [a, b] = bothOf(x, y); return [{ g: x.g, a: accuracy(a, s) }, { g: x.g, a: accuracy(b, s) }]; });
      for (const ph of PHASES) for (const [what, k] of [['mae', 'ae'], ['brier', 'b']]) { const [b, c] = [0, 1].map(i => byGame(Q.map(q => q[i]), z => (z.a[ph] ? z.a[ph][k] : NaN))), p = pairedOf(b, c); if (!p || p.n < 20) continue; const ks = [...b.keys()].filter(g => c.has(g)), df = ks.map(g => c.get(g) - b.get(g)), m = mean(df), sd = Math.sqrt(df.reduce((t, x) => t + (x - m) ** 2, 0) / (df.length - 1)) / p.base; if (!(sd > 0)) continue; out.push({ sport: sp, fam, ph, what, n: p.n, base: p.base, d: p.dp, lo: p.lo / p.base, hi: p.hi / p.base, sd, need: [0.01, 0.02, 0.03].map(g => need(sd, g)) }); } } }
  return out;
}
/** A share as this file prints it: two digits. */
const share = v => (!Number.isFinite(v) ? '—' : 100 * v < 10 ? `${(100 * v).toFixed(1)} %` : `${(100 * v).toFixed(0)} %`);
module.exports = { Z, RIGHT, least, betsFor, need, bandRange, bandBets, worthOf, changeOf, share };

if (require.main === module) {
  const args = process.argv.slice(2), A = Object.fromEntries(args.filter(a => a.startsWith('--')).map(a => { const m = /^--([^=]+)=?(.*)$/.exec(a); return [m[1], m[2]]; })), files = args.filter(a => !a.startsWith('--')), row = c => console.log(`| ${c.join(' | ')} |`), head = c => { row(c); console.log(`|${c.map(() => '---').join('|')}|`); }, int = n => n.toLocaleString('en-US'), NS = (A.games || '').split(',').map(Number).filter(n => n > 0); let out = null;
  if (A.against) {
    out = changeOf(read(files[0]), read(A.against)); console.log(`A real change, ${files[0].split('/').pop()} → ${A.against.split('/').pop()}: what one game's difference spreads by, and the games a gain of that kind takes (proved 8 times in 10)\n`); head(['sport', 'number', 'when', 'figure', 'games', 'was', 'Δ', '90 % range', 'one game\'s difference ±', 'games for 1 %', '2 %', '3 %']);
    for (const x of out) row([x.sport, x.fam, x.ph, NAME[x.what].split(',')[0], x.n, x.base.toFixed(4), `${(100 * x.d).toFixed(1)} %`, `[${(100 * x.lo).toFixed(1)}, ${(100 * x.hi).toFixed(1)}]${x.lo > 0 || x.hi < 0 ? ' *' : ''}`, `${(100 * x.sd).toFixed(1)} %`, ...x.need.map(int)]);
  } else if (files.length) {
    out = {}; for (const f of files) { const J = read(f); for (const sp of new Set((J.games || []).map(g => g.sport))) { const W = out[sp] = worthOf(J, sp), G = (J.games || []).filter(g => g.sport === sp && g.rows && g.rows.length).length; console.log(`\n### ${sp} · ${G} games\n`); head(['rows', 'when', 'rows a game', 'bets a game: telling players apart / moving a whole side', ...[G, ...NS].map(n => `smallest gain with ${int(n)} games`)]);
      for (const [k, x] of Object.entries(W)) { const [n, ph, w] = k.split('|'); if (/^[pt]:/.test(n) ? !('every' in A) && !/^p:(pts|sog)$/.test(n) : false) continue; const c = w === 'miss' ? 'mae' : 'brier'; row([`${n}, ${c === 'mae' ? 'MAE' : 'Brier'}`, ph, x.rows, `${x.byPlayer} / ${x.bySide}`, ...[G, ...NS].map(g => `${(100 * least(c, g * x.byPlayer)).toFixed(2)} / ${(100 * least(c, g * x.bySide)).toFixed(2)} %`)]); } } }
  } else if (A.gain) { const g = +A.gain / 100; console.log(`A gain of ${A.gain} %, if the change is right, takes: ${Object.keys(RIGHT).map(w => `${NAME[w]} ${int(betsFor(w, g))}`).join(' · ')} independent bets (a total or a margin: that many games).`); out = Object.fromEntries(Object.keys(RIGHT).map(w => [w, betsFor(w, g)])); }
  else { console.log('Totals, margins, winners: a gain under this can\'t be proved with N games\n'); head(['games', ...Object.values(NAME)]); for (const n of NS.length ? NS : [60, 100, 150, 200, 300, 500, 734, 1104, 2000, 4000]) row([int(n), ...Object.keys(RIGHT).map(w => share(least(w, n)))]);
    console.log(`\nA band said about 85: its range is ${[100, 300, 1000].map(n => `±${(100 * bandRange(n)).toFixed(1)} points with ${int(n)} independent bets`).join(', ')}; to see it 3 points too sure takes ${int(bandBets(0.03))}, 5 points ${int(bandBets(0.05))}.`); }
  if (A.json) require('fs').writeFileSync(A.json, JSON.stringify(out));
}
