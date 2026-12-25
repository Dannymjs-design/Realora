#!/usr/bin/env node
// pairs (the remaster, R-065) — two lines of one game together: what the combos say against what came, read off run3.js --pairs.
//   node tools/replay/run3.js --sport=nba --set=tune --nototals --pairs --file=<script> --jobs=3 --out=$WORK/pairs/nba_base.json
//   node tools/replay/pairs.js <result> [<result of another build>] [--how=mate,foe,same,…] [--by=lift] [--min=300]
// The lift: how much likelier the two come together than their chances multiplied. "Came" is held against the lines' own hit rates, so a
// line said too high or too low by itself doesn't count as a link. ± is 90 % by game. A game counts once, however many pairs it has.
'use strict';
const fs = require('fs'), A = Object.fromEntries(process.argv.slice(2).filter(a => a.startsWith('--')).map(a => { const [k, v] = a.slice(2).split('='); return [k, v ?? '']; })), F = process.argv.slice(2).filter(a => !a.startsWith('--'));
/** The sums of a result by kind → { key: { t: the eight sums, g: each game's own } } (fold: opposite and like directions of two lines of a kind stay apart). */
function sums(file) { const o = {}; for (const g of JSON.parse(fs.readFileSync(file, 'utf8')).games) for (const [k, e] of Object.entries(g.pk || {})) { const c = o[k] || (o[k] = { t: [0, 0, 0, 0, 0, 0, 0, 0], g: [] }); e.forEach((v, i) => { c.t[i] += v; }); c.g.push(e); } return o; }
/** One kind: → { n, came, said, pm }: the lifts, and the 90 % interval of the one that came, by game. */
function lift({ t, g }) {
  const [n, h, q, p, ha, hb, ca, cb] = t, k = (ha / ca) * (hb / cb), came = h / (p * k), said = q / p, r = h / (p * k); let v = 0;
  for (const e of g) v += (e[1] - r * k * e[3] - (h / ha) * (e[4] - (ha / ca) * e[6]) - (h / hb) * (e[5] - (hb / cb) * e[7])) ** 2; // (the ratio's spread by game, the lines' own hit rates let move with it)
  return { n, came, said, pm: (1.645 * Math.sqrt(v)) / (p * k), games: g.length };
}
module.exports = { sums, lift };
if (require.main === module) {
  if (!F.length) { console.error('node tools/replay/pairs.js <result> [<other build>] [--how=mate,foe] [--by=lift]'); process.exit(1); }
  const S = F.map(sums), how = A.how ? A.how.split(',') : null, min = +(A.min || 300), rows = [];
  for (const k of Object.keys(S[0])) { const [h, a, b] = k.split('|'); if (h === 'best' || (how && !how.includes(h)) || ('by' in A) !== a.startsWith('lift ')) continue; const L = S.map(s => (s[k] ? lift(s[k]) : null)); if (L[0].n < min) continue; rows.push([h, a.startsWith('lift ') ? a : `${a} + ${b}`, L]); }
  rows.sort((x, y) => (x[0] < y[0] ? -1 : x[0] > y[0] ? 1 : x[1] < y[1] ? -1 : 1));
  const f = v => v.toFixed(2); console.log(`${''.padEnd(34)}pairs   came          ${F.map((_, i) => (i ? 'build' : 'said').padEnd(8)).join('')}`);
  if (S[0]['best|2 legs|']) { console.log('the combos each build would go for (2, 3, 4 legs of 60 % and up): how often all of it came, what was said, the legs multiplied'); for (const n of [2, 3, 4]) console.log(`  ${n} legs  ` + S.map(s => { const e = s[`best|${n} legs|`]?.t; return e ? `${e[0]}: ${(100 * e[1] / e[0]).toFixed(1)} % came, ${(100 * e[2] / e[0]).toFixed(1)} said, ${(100 * e[2] / e[0] * (e[4] / e[6]) ** n).toFixed(1)} at the legs' own rate (a leg: ${(100 * e[4] / e[0]).toFixed(1)} came of ${(100 * e[6] / e[0]).toFixed(1)}); the legs multiplied ${(100 * e[3] / e[0]).toFixed(1)}` : '–'; }).join('\n          ')); }
  let last = ''; for (const [h, n, L] of rows) { if (h !== last) console.log(h); last = h; const a = L[0]; console.log(`  ${n.padEnd(30)}${String(a.n).padStart(7)}   ${f(a.came)} ±${f(a.pm)}    ${L.map(x => (x ? `${f(x.said)}${Math.abs(x.said - a.came) > 0.03 && Math.abs(x.said - a.came) > a.pm ? (x.said > a.came ? ' ▲' : ' ▼') : '  '}` : '  – ').padEnd(8)).join('')}${'by' in A ? L.slice(1).map(x => (x ? ` (came ${f(x.came)} ±${f(x.pm)}, ${x.n})` : '')).join('') : ''}`); }
  const err = L => { let s = 0, w = 0; for (const [, , l] of rows) { const x = l[L]; if (!x) continue; const q = 1 / (x.pm * x.pm + 0.0004); s += q * (x.said - l[0].came) ** 2; w += q; } return Math.sqrt(s / Math.max(1e-9, w)); };
  if (!('by' in A)) console.log(`off by, root mean square over the kinds: ${F.map((_, i) => err(i).toFixed(3)).join(' → ')}`);
}
