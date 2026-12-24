// tools/replay/est/score.js — (1.85.0) the stat explorer's own estimate (the script's sxEBase, sxEMid, sxEOver) on pack.js's games: each game of a player's
// against the number said from his earlier ones alone. Prints, a sport and a stat: the miss of the number shown (its middle), the season average's and the
// last ten's; how often our own line was gone over, and the season average's nearest .5; then what a lean is worth, said against what came in, with a
// 90 % interval over players.
//   WORK=/path/outside node tools/replay/est/score.js [old|new] [--sport=nba] [--file=another copy of the script]
//   WORK=/path/outside node tools/replay/est/score.js usual [--sport=nba]      the SX_EK row of a sport, from the older part alone
// The day a sport's games are parted at (CUT: about 70 % before it) and the minutes a player has to have had lately to count.
'use strict';
const fs = require('fs'), path = require('path'), DIR = path.join(require('../work').work(), 'est'), opt = (k, d) => { const a = process.argv.find(x => x.startsWith(`--${k}=`)); return a ? a.slice(k.length + 3) : d; };
const CUT = { nba: ['2026-11-30', 15], wnba: ['2026-08-10', 15], nhl: ['2026-11-28', 10], nfl: ['2026-11-23', 0], soccer: ['2026-11-30', 40], mlb: ['2026-09-06', 0] }, SPS = (opt('sport') ? [opt('sport')] : Object.keys(CUT)).filter(s => fs.existsSync(path.join(DIR, `pack-${s}.json`)));
const MAIN = { nba: 'pts reb ast 3pm pra stl blk to', wnba: 'pts reb ast 3pm pra stl blk to', nhl: 'sog pts g a hits blks sv', nfl: 'pyds ptd cmp ruyds car reyds rec tkl kpts', soccer: 'sh sot g pass tkl sv', mlb: 'h tb hrr k bb outs ha er' }, SKIP = /^(?:pm|svp)$/; // (the stats people look up; a number that can fall under 0, and a rate, go another way)
const S = require('../../../tests/_script').load(['sxEBase', 'sxEMid', 'sxEOver', 'sxEPos', 'sxEk'], opt('file') ? { file: path.resolve(opt('file')) } : {}), read = sp => JSON.parse(fs.readFileSync(path.join(DIR, `pack-${sp}.json`), 'utf8')), av = a => a.reduce((x, y) => x + y, 0) / a.length;
const near = x => { const lo = Math.floor(x - 0.5) + 0.5; return Math.max(0.5, x - lo <= lo + 1 - x ? lo : lo + 1); }; // (the .5 nearest a number)
if (process.argv.includes('usual')) { // spread rule and the position's usual (a minute; a game where the sport's list gives no minutes), as SX_EK has them
  for (const sp of SPS) { const U = {}, A = {}, [cut, mm] = CUT[sp], POS = S.sxEk(sp).P; for (const G of Object.values(read(sp))) { const by = {}; for (const g of G) if (g.d <= cut && g.m >= mm) for (const k in g.v) { const p = S.sxEPos(sp, g.pos), pp = p === 'P' && /^SP/.test(g.pos) ? 'SP' : p, u = (U[k] ||= {})[pp] ||= [0, 0]; u[0] += g.v[k]; u[1] += mm ? g.m : 1; u[2] = (u[2] || 0) + 1; (by[k] ||= []).push(g.v[k]); }
      for (const k in by) if (by[k].length > 4) { const v = by[k], m = av(v), z = A[k] ||= [0, 0, 0]; z[0] += v.reduce((q, x) => q + (x - m) ** 2, 0) * v.length / (v.length - 1); z[1] += m * v.length; z[2] += v.length; } }
    console.log(`${sp}: ${Object.keys(U).filter(k => A[k] && A[k][2] > 150 && A[k][1] > 0).map(k => `${k}:${+(A[k][0] / A[k][1]).toPrecision(2)}/${POS.map(p => (U[k][p] && U[k][p][2] >= 60 ? +(U[k][p][0] / U[k][p][1]).toPrecision(2) : '')).join('/')}`.replace(/\/+$/, '')).join(' ')}`); }
  process.exit(0);
}
let sd = 11; const rnd = () => { sd = (sd * 1103515245 + 12345) & 0x7fffffff; return sd / 0x7fffffff; }, pc = x => `${(100 * x).toFixed(0)}%`;
/** [[player, came in 0/1], …] → "57% (56–58), n 24,981", the players drawn again 400 times. */
const rate = L => { const M = new Map(); for (const [c, y] of L) { const x = M.get(c) || [0, 0]; x[0] += y; x[1]++; M.set(c, x); } const C = [...M.values()], R = []; if (!L.length) return '–'; for (let b = 0; b < 400; b++) { let s = 0, t = 0; for (let i = 0; i < C.length; i++) { const x = C[Math.floor(rnd() * C.length)]; s += x[0]; t += x[1]; } R.push(s / t); } R.sort((a, b) => a - b); return `${pc(L.reduce((s, x) => s + x[1], 0) / L.length)} (${(100 * R[20]).toFixed(0)}–${(100 * R[379]).toFixed(0)}), n ${L.length.toLocaleString('en-US')}`; };
const old = process.argv.includes('old'), B = [[0.5, 0.55], [0.55, 0.6], [0.6, 0.65], [0.65, 0.7], [0.7, 0.8], [0.8, 1.01]], SAID = B.map(() => []), LEAN = {}, OV = [];
for (const sp of SPS) { const P = read(sp), [cut, mm] = CUT[sp], main = new Set(MAIN[sp].split(' ')), R = {};
  for (const pid in P) { const G = P[pid]; for (let i = 5; i < G.length; i++) { const g = G[i]; if ((g.d <= cut) !== old || av(G.slice(Math.max(0, i - 10), i).map(x => x.m)) < mm) continue;
    for (const k in g.v) { if (SKIP.test(k)) continue; const H = G.slice(0, i).filter(x => k in x.v).reverse(); if (H.length < 5) continue; const V = H.map(x => x.v[k]), b = S.sxEBase(sp, k, V, H.map(x => x.m), { pos: g.pos }); if (!b || b.mu < 0.15) continue; const y = g.v[k], s = av(V), mid = S.sxEMid(b.mu, b.va), own = Math.max(0.5, Math.floor(mid + 1e-6) + 0.5), r = R[k] ||= [0, 0, 0, 0, 0, 0];
      r[0]++; r[1] += Math.abs(mid - y); r[2] += Math.abs(s - y); r[3] += Math.abs(av(V.slice(0, 10)) - y); r[4] += y > own; r[5] += y > near(s);
      if (main.has(k) && b.mu >= 0.4) { OV.push([sp + pid, +(y > own)]); const L = near(s), p = S.sxEOver(b.mu, b.va, L), c = Math.max(p, 1 - p), j = B.findIndex(z => c >= z[0] && c < z[1]), w = [sp + pid, +((p >= 0.5) === (y > L))]; SAID[j].push(w); if (j) (LEAN[sp] ||= []).push(w); } } } }
  console.log(`\n${sp}, the ${old ? 'older' : 'newest'} games   n · our miss, against the season average's, the last ten's · over: our line, the average's`); const T = [0, 0, 0];
  for (const k in R) { const r = R[k]; if (r[0] < 60) continue; const a = 100 * (r[1] / r[2] - 1), b = 100 * (r[1] / r[3] - 1); T[0]++; T[1] += a; T[2] += b; if (main.has(k)) console.log(`  ${k.padEnd(6)}${String(r[0]).padStart(7)} · ${(r[1] / r[0]).toFixed(2).padStart(6)} ${a.toFixed(1).padStart(6)}% ${b.toFixed(1).padStart(6)}% · ${pc(r[4] / r[0])} ${pc(r[5] / r[0])}`); }
  if (T[0]) console.log(`  all ${T[0]} stats: ${(T[1] / T[0]).toFixed(1)}%, ${(T[2] / T[0]).toFixed(1)}%`); }
console.log(`\nOver our own line: ${rate(OV)}\nA lean against the season average's nearest .5, said → came in`); B.forEach((b, i) => console.log(`  ${pc(b[0])}–${pc(Math.min(1, b[1]))}: ${rate(SAID[i])}`)); console.log('When it leans (55% and up)'); for (const s in LEAN) console.log(`  ${s}: ${rate(LEAN[s])}`);
