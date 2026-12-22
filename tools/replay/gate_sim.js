#!/usr/bin/env node
// gate_sim (1.72.0) — how gate.js behaves before it is used: on games drawn again and again from results of TUNE games (never the days it will
// judge), as many a sport as those days have, how often each part passes a build that is no worse, one that is a known size worse, one that
// only answers late, and the build itself as TUNE has it.
//   node tools/replay/gate_sim.js <dir>[,<dir>…] [--cand=<name>] [--n=nba:34,ncaam:25,…] [--b=nba:28,ncaam:19,ncaaw:9] [--sims=400] [--draws=400]
//        [--regress=0.02] [--cover=0.07] [--late=15] [--json=<file>]
//     each dir as gate.js reads it (a sport's family is taken from the dir that has most games of it); no fresh game, no request.
//   neutral  every game's accuracy with its two arms swapped at the toss of a coin: neither better nor worse, moving as much as the build does
//            (its paths, its lag and its range as they are);
//   worse x  the neutral build with x % of 1.70.12's own MAE added, in one part's games;
//   lagging  1.70.12's own numbers held back: each new moment moves the number only a share of the way (0.7, 0.5, 0.3);
//   as built the build's own numbers.
'use strict';
const fs = require('fs'), path = require('path'); const M = require('./measure'), G = require('./gate');
const args = process.argv.slice(2), A = Object.fromEntries(args.filter(a => a.startsWith('--')).map(a => { const m = /^--([^=]+)=?([\s\S]*)$/.exec(a); return [m[1], m[2]]; })), dirs = (args.find(a => !a.startsWith('--')) || '').split(',').filter(Boolean);
if (!dirs.length) { console.error('usage: node tools/replay/gate_sim.js <dir>[,<dir>…] [--cand=<name>] [--n=…] [--b=…] [--sims=400]'); process.exit(2); }
const counts = (t, d) => Object.fromEntries((t || d).split(',').map(x => x.split(':')).map(([s, n]) => [s, +n])), NA = counts(A.n, 'nba:34,ncaam:25,ncaaw:20,nhl:30,nfl:16,ncaaf:2,soccer:25'), NB = counts(A.b, 'nba:28,ncaam:19,ncaaw:9'), SIMS = +A.sims || 400, DRAWS = +A.draws || 400, sizes = { regress: A.regress ? +A.regress : undefined, cover: A.cover ? +A.cover : undefined, late: A.late ? +A.late : undefined, tail: A.tail ? +A.tail : undefined, brier: A.brier ? +A.brier : undefined };
const lagged = (J, k) => { const C = JSON.parse(JSON.stringify(J)), run = (L, get, set) => { let e = null; for (const x of L) { const v = get(x); if (!Number.isFinite(v)) continue; e = e == null ? v : k * v + (1 - k) * e; set(x, e); } };
  for (const g of C.games) { for (const z of ['T', 'M', 'mT', 'mM', 'pO', 'pH']) run(g.states || [], s => s[z], (s, v) => { s[z] = v; });
    for (const i of [7, 11]) { const L = ((g.series && g.series.st) || []).filter(r => r[i] != null && r[i + 1] != null), kk = 1 - Math.pow(1 - k, 0.25); let e = null; for (const r of L) { const v = r[i] + r[i + 1]; e = e == null ? v : kk * v + (1 - kk) * e; r[i + 1] = e - r[i]; } }
    for (const r of g.rows || []) for (const i of [1, 3, 4, 5]) run((r.v || []).filter(Boolean), v => (i > 1 && (v[i] === 0 || v[i] === 1) ? NaN : v[i]), (v, x) => { v[i] = i === 1 ? Math.max(v[0] ?? -Infinity, x) : x; }); }
  return C; };
/** tier → Map(`sport|family` → its games' values) from the dirs, and the same with 1.70.12's own numbers held back. */
function load() {
  const T = { A: new Map(), B: new Map() }, H = Object.fromEntries([0.7, 0.5, 0.3].map(k => [k, { A: new Map(), B: new Map() }])), put = (m, V) => { for (const [k, v] of V) if (!m.has(k) || m.get(k).G.size < v.G.size) m.set(k, v); };
  for (const d of dirs) for (const [tier, f] of fs.readdirSync(d).map(f => [(/^([AB])(?:_[a-z]+)?_base\.json$/.exec(f) || [])[1], f]).filter(x => x[0])) { const c = f.replace('_base.json', `_${A.cand || 'cand'}.json`); if (!fs.existsSync(path.join(d, c))) continue; const JB = M.read(path.join(d, f)); put(T[tier], G.valuesOf(JB, M.read(path.join(d, c)))); if (!('nolag' in A)) for (const k of Object.keys(H)) put(H[k][tier], G.valuesOf(JB, lagged(JB, +k))); }
  return [T, H];
}
const [T, H] = load(), R = M.rng(20261222);
/** A window drawn: each tier's games of a sport drawn with replacement (one draw for all the sport's families: a game is a game), t(game's values, sport, tier, coin) applied. */
function draw(S, t, part) {
  const o = { A: new Map(), B: new Map() };
  for (const [tier, N] of [['A', NA], ['B', NB]]) for (const [sp, n] of Object.entries(N)) {
    if (part && (part.tier !== tier || !part.sports.includes(sp))) continue;
    const F = [...S[tier]].filter(([k]) => k.startsWith(`${sp}|`)), groups = new Map(); for (const [k, v] of F) { const id = v.G.size; if (!groups.has(id)) groups.set(id, []); groups.get(id).push([k, v]); } // (families of one result share their games)
    const u = Array.from({ length: n }, () => [R(), R() < 0.5]);
    for (const L of groups.values()) for (const [k, v] of L) { const E = [...v.G], X = new Map(); if (!E.length) continue; u.forEach(([a, coin], i) => { const [g, x] = E[Math.floor(a * E.length)]; X.set(`${g}#${i}`, t ? t(x, k, tier, coin) : x); }); o[tier].set(k, { ...v, G: X }); }
  }
  return o;
}
const sw = p => (p ? [p[1], p[0]] : p), swap = x => ({ ...x, ae: sw(x.ae), b: sw(x.b), ph: Object.fromEntries(Object.entries(x.ph).map(([k, v]) => [k, { ae: sw(v.ae), b: sw(v.b) }])) });
const neutral = (x, k, tier, coin) => (coin ? swap(x) : x), add = (x, r) => (x.ae ? { ...x, ae: [x.ae[0], x.ae[1] + r * x.ae[0]] } : x);
const worse = (part, r) => (x, k, tier, coin) => { const [sp, f] = k.split('|'), y = neutral(x, k, tier, coin); return tier === part.tier && part.sports.includes(sp) && (part.holds || []).some(h => h[0] === f && h[1] === 'ae') ? add(y, r) : y; };
function runs(S, t, n = SIMS, part) { const c = {}; let clean = 0; for (let i = 0; i < n; i++) { const V = (part ? (V => [G.judgePart(part, V[part.tier], { draws: DRAWS, sizes })])(draw(S, t, part)) : G.judge(draw(S, t), { draws: DRAWS, sizes })); if (!V.some(p => p.verdict === 'FAIL')) clean++; for (const p of V) { const q = (c[p.id] ||= { PASS: 0, FAIL: 0, 'NOT JUDGED': 0, UNCHANGED: 0, 'NOTHING PRICED': 0, why: {} }); q[p.verdict]++; for (const w of p.why) { const z = w.replace(/[\d.]+ %?( s)?/g, '').replace(/ \(most.*/, ''); q.why[z] = (q.why[z] || 0) + 1; } } } return { n, clean, c }; }
const pc = (x, n) => `${Math.round(100 * x / n)} %`, out = { n: NA, b: NB, sims: SIMS, sizes, rows: [] }, say = (label, r, only) => { out.rows.push({ label, ...r }); console.log(`\n${label}: no part fails in ${pc(r.clean, r.n)} of ${r.n} draws`); for (const [id, q] of Object.entries(r.c)) { if (only && !only.includes(id)) continue; const w = Object.entries(q.why).sort((a, b) => b[1] - a[1]).slice(0, 4).map(([k, v]) => `${k} ${pc(v, r.n)}`).join(', '); console.log(`  ${id.padEnd(13)} ${['PASS', 'FAIL', 'NOT JUDGED', 'UNCHANGED', 'NOTHING PRICED'].filter(z => q[z]).map(z => `${z} ${pc(q[z], r.n)}`).join(' · ')}${w ? `   (${w})` : ''}`); } };
console.log(`games a draw — rebuilt: ${Object.entries(NA).map(x => x.join(' ')).join(', ')} · recorded: ${Object.entries(NB).map(x => x.join(' ')).join(', ')} · drawn from ${[...T.A, ...T.B].filter(([k]) => /\|(T|p:all)$/.test(k)).map(([k, v]) => `${k} ${v.G.size}`).join(', ')}`);
const only = A.only ? A.only.split(',') : ['neutral', 'worse', 'lag', 'built'];
if (only.includes('neutral')) say('a build no worse (neutral)', runs(T, neutral));
if (only.includes('worse')) for (const p of G.PARTS.filter(p => (p.holds || []).some(h => h[1] === 'ae'))) for (const r of [0.02, 0.04, 0.06]) say(`${p.id}: ${100 * r} % worse MAE`, runs(T, worse(p, r), Math.ceil(SIMS / 2), p), [p.id]);
if (only.includes('lag')) for (const k of Object.keys(H)) say(`1.70.12 held back, ${k} of each step`, runs(H[k], null, Math.ceil(SIMS / 2)));
if (only.includes('built')) say('the build as TUNE has it', runs(T, null));
if (A.json) fs.writeFileSync(A.json, JSON.stringify(out, null, 1));
