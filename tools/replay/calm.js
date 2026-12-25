#!/usr/bin/env node
// tools/replay/calm.js (the model remaster) — how calm a number is, counted on what the owner sees, and what more movement may cost.
// Until now a change had to leave the swing (the highest less the lowest projection of a game's first half) "not worse". Swing grows with how much a number
// listens to the game, whether or not the listening helps: no number that learns could pass, however much nearer it came. So:
//   quiet    turn-rounds a game with NOTHING between them: the figure goes one way, then back, and since before the first move there was no score, no new
//            period and no red card. For a total or a margin with run3.js --series it is the SHOWN figure (the Settled headline by the script's own rule,
//            a read every 5 s), else the raw one from moment to moment; for a player's or a side's row "nothing" is his own count unchanged in the period;
//   jump     how often it moves by a quarter of its spread or more from one moment to the next with nothing between (score3.js's σ);
//   cross    how often a chance crosses 80 (either way, for either side of the line) from one moment to the next with nothing between: the reading's own
//            line, the winner. The clock alone carries some over: both arms have those;
//   basket   how far the number moves when somebody scores: the raw figure the second before and the second after (--series), else the moment before;
//   beside score3.js's own: swing σ, boomerang, flips, turns, the shown flips.
// THE EXCHANGE RATE (pays): a change may move more where it is nearer for it — at least 1 % less error, proved, for every 10 % more movement. score3.js's
// `improve` verdict asks it of the swing, the boomerang, the flips, the shown flips, quiet, jump and cross. A count of under one a game is weighed as one
// (rise): 0.02 → 0.04 turn-rounds a game is not "twice the movement".
//   node tools/replay/calm.js <base result> [<candidate> …] [--file=<script whose Settled rule is replayed>] [--every] [--json=<file>]
'use strict';
const path = require('path'), RATE = 0.1, BAR = 0.8, JUMP = 0.25, COUNTS = new Set(['flips', 'shown', 'quiet', 'jump', 'cross']), r1 = v => Math.round(v * 10) / 10;

/** Turn-rounds with nothing between: V the figure as shown (one decimal), E whether something happened at that step — its own move is the event's, and what follows starts afresh. */
function quietTurns(V, E) { let last = NaN, dir = 0, n = 0; for (let i = 0; i < V.length; i++) { const v = r1(V[i]); if (E[i]) dir = 0; if (!Number.isFinite(v)) continue; if (Number.isFinite(last) && v !== last && !E[i]) { const d = Math.sign(v - last); if (dir && d !== dir) n++; dir = d; } last = v; } return n; }
/** How often a chance goes over or under 80 for either side from one moment to the next with nothing between. */
function crossings(P, E) { let n = 0, was = null; for (let i = 0; i < P.length; i++) { const p = P[i]; if (p == null) { was = null; continue; } const up = Math.max(p, 1 - p) >= BAR; if (was != null && up !== was && !E[i]) n++; was = up; } return n; }
const mean = a => (a.length ? a.reduce((x, y) => x + y, 0) / a.length : NaN);
/** An item of measure.js, its moments in order → { quiet, jump, cross, basket }. sg: its spread (no jump without one). */
function calmOf(it, sg = 0) {
  const m = it.m.filter(x => x.f != null && x.f < 1), o = {}; if (m.length < 3) return o; const row = m[0].have != null, V = m.map(x => x.T), E = m.map((x, i) => (row ? i > 0 && (x.have !== m[i - 1].have || x.per !== m[i - 1].per) : !!x.ev));
  o.quiet = quietTurns(V, E); if (sg > 0) o.jump = V.filter((v, i) => i && !E[i] && Math.abs(v - V[i - 1]) >= JUMP * sg - 1e-9).length; if (m.some(x => x.p[0] != null)) o.cross = crossings(m.map(x => x.p[0]), E);
  const B = V.map((v, i) => (i && (row ? m[i].have > m[i - 1].have : !m[i].grid) ? Math.abs(v - V[i - 1]) : null)).filter(v => v != null); if (B.length) o.basket = mean(B); return o;
}
/** The same of a game's 15- or 30-s series second by second (settled.js: x its seriesC, S the shown figure of number k): quiet of the shown and the raw figure, the raw one's move at a score. */
function calmSeries(x, k, S) {
  const E = new Uint8Array(x.n), B = []; for (let i = 1; i < x.n; i++) { const sc = x.sa[i] !== x.sa[i - 1] || x.sh[i] !== x.sh[i - 1]; if (sc || x.per[i] !== x.per[i - 1] || x.rd[i] !== x.rd[i - 1]) E[i] = 1; const d = sc ? Math.abs(x[k][i] - x[k][i - 1]) : NaN; if (Number.isFinite(d)) B.push(d); }
  return { quiet: quietTurns(S, E), raw: quietTurns(x[k], E), basket: mean(B) };
}
/** How much more a stability figure moves in the new arm, as a share of the old (p: measure.js's pairedOf); a count of under one a game is weighed as one. */
const rise = (p, k) => p.d / Math.max(p.base, COUNTS.has(k) ? 1 : 1e-9);
/** What a rise costs: gain the best proved fall of an error, a share → { ok, need }. */
const pays = (up, gain, rate = RATE) => ({ ok: gain + 1e-12 >= rate * up, need: rate * up });
module.exports = { RATE, BAR, JUMP, quietTurns, crossings, calmOf, calmSeries, rise, pays };

if (require.main === module) {
  const args = process.argv.slice(2), A = Object.fromEntries(args.filter(a => a.startsWith('--')).map(a => { const m = /^--([^=]+)=?(.*)$/.exec(a); return [m[1], m[2]]; })), files = args.filter(a => !a.startsWith('--')); if (!files.length) { console.error('usage: node tools/replay/calm.js <base result> [<candidate> …] [--file=<script>] [--every] [--json=<file>]'); process.exit(1); }
  const { read, itemsOf, sigmas, byGame, pairedOf, bothOf } = require('./measure'), settled = require('./settled'), JS = files.map(read), out = {}; let RULE = null;
  const NAME = { T: 'total', M: 'margin; its chance: the winner', 'p:all': 'every prop', 't:all': 'every side count' }, COL = [['quiet', 'turn-rounds with nothing between, a game', 2], ['raw', '… of the raw figure', 1], ['jump', `moves of ${JUMP}σ with nothing between`, 2], ['cross', '80 crossed with nothing between', 2], ['basket', 'a move a score', 3]], f = (v, d) => (Number.isFinite(v) ? v.toFixed(d) : '—'), sg = (v, d) => `${v >= 0 ? '+' : ''}${f(v, d)}`;
  const S0 = JS[0].sigma || sigmas(itemsOf(JS[0])), sig = (sp, fam) => (S0[sp] || {})[fam] || 0;
  const arm = J => { const o = new Map(), G = new Map(J.games.map(g => [g.key, g])); for (const [sp, F] of itemsOf(J)) { const M = new Map(); o.set(sp, M); for (const [fam, L] of F) { if (/^m[TM]$/.test(fam)) continue; // → sport → family → [{ g, id, it, c }]
    const W = L.map(it => { const c = calmOf(it, sig(sp, fam)), g = G.get(it.g); if (/^[TM]$/.test(fam) && settled.seriesOfGame(g)) { RULE = RULE || settled.loadRule(A.file ? path.resolve(A.file) : path.join(__dirname, '..', '..', 'real-predictor.user.js')); const x = RULE.sldRule(sp, fam) && settled.seriesC(settled.seriesOfGame(g), 5, sp); if (x) Object.assign(c, calmSeries(x, fam, settled.settleBuilt(RULE, x, fam, sp)), { shown: 1 }); } return { g: it.g, id: it.id, it, c, sg: sig(sp, fam) }; });
    M.set(fam, W); const all = `${fam.slice(0, 2)}all`; if (/^[tp]:/.test(fam)) M.set(all, [...(M.get(all) || []), ...W.map(w => ({ ...w, id: `${fam}|${w.id}` }))]); } } return o; };
  const AR = JS.map(arm);
  for (const [sp, F] of AR[0]) for (const ci of files[1] ? files.slice(1).map((_, i) => i + 1) : [0]) {
    console.log(`\n### ${sp} — ${path.basename(files[0])}${ci ? ` → ${path.basename(files[ci])}` : ''}\n\n| number | games | ${COL.map(c => c[1]).join(' | ')} |\n|---|---|${COL.map(() => '---').join('|')}|`);
    for (const [fam, L0] of [...F].sort(([a], [b]) => 'TM'.includes(b) - 'TM'.includes(a))) {
      if (/^[pt]:/.test(fam) && !/:all$/.test(fam) && !('every' in A)) continue; let L = L0, K = null;
      if (ci) { const m = new Map(((AR[ci].get(sp) || new Map()).get(fam) || []).map(x => [x.id, x])); L = L0.filter(x => m.has(x.id) && m.get(x.id).it.L === x.it.L); K = L.map(x => m.get(x.id)); if (!L.length) continue; const cut = L.map((x, i) => (x.c.shown ? null : bothOf(x.it, K[i].it))), on = (Z, j) => Z.map((x, i) => (cut[i] ? { ...x, c: calmOf(cut[i][j], x.sg) } : x)); [L, K] = [on(L, 0), on(K, 1)]; }
      const o = ((out[sp] = out[sp] || {})[fam] = out[sp][fam] || {}), cells = COL.map(([k, , d]) => { const b = byGame(L, x => x.c[k]); if (!b.size) return '—'; if (!K) { o[k] = mean([...b.values()]); return f(o[k], d); } const p = pairedOf(b, byGame(K, x => x.c[k])); if (!p) return '—'; o[k] = p; return `${f(p.base, d)} → ${f(p.cand, d)}${p.base ? ` (${sg(100 * p.dp, 1)} %)` : ''} [${sg(p.lo, d + 1)}, ${sg(p.hi, d + 1)}]${p.lo > 0 || p.hi < 0 ? ' *' : ''}`; });
      console.log(`| ${NAME[fam] || fam.slice(2)}${L[0] && L[0].c.shown ? ' (the shown figure)' : ''} | ${new Set(L.map(x => x.g)).size} | ${cells.join(' | ')} |`);
    }
  }
  if (A.json) require('fs').writeFileSync(A.json, JSON.stringify(out));
}
