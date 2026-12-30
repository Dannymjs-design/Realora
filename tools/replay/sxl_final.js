#!/usr/bin/env node
// sxl_final (the projection lab) — the final test of a rule in docs/projection-lab/rules: base against candidate, every mark of it, once. Written before the games were read.
//   WORK=<folder> node tools/replay/sxl_final.js <base tag> <candidate tag> <sport>
'use strict';
const path = require('path'), S = require('./sxl_score'), [BT, CT, sp] = process.argv.slice(2), G = [], KS = Array.from({ length: 51 }, (_, i) => 1 - i / 100), key = r => `${r.p}|${r.k}|${r.pt}|${r.id}`, Z = [{}, {}]; let N = 0, broken = 0;
const cell = () => ({ n: 0, a0: 0, s0: 0, a1: 0, s1: 0, c: KS.map(() => [0, 0]), ra: 0 });
for (const f of S.files(CT, sp)) {
  const a = S.read(path.join(S.dirOf(BT, sp), f)), b = S.read(path.join(S.dirOf(CT, sp), f)), by = new Map(b.R.map(r => [key(r), r])), C = {};
  S.walk(a, (o, r, i, [bd], t, h, ot) => { if (r.p < 0 || r.pt !== 'full' || ot || !(r.v0 > 0)) return; const q = by.get(key(r)), v = q && q.V[i]; if (v == null) return; const u = 1 / r.v0, x = u * (r.V[i] - r.fin), y = u * (v - r.fin);
    for (const k of [bd, /^(?:pts|reb|ast)$/.test(r.k) && bd === 'l' ? r.k : null, /^(?:pts|reb|ast)$/.test(r.k) && bd === 'l' ? 'three' : null].filter(Boolean)) { const z = C[k] || (C[k] = cell()); z.n++; z.a0 += Math.abs(x); z.s0 += x * x; z.a1 += Math.abs(y); z.s1 += y * y; z.ra += Math.abs(u * (h + r.v0 * (1 - t) - r.fin)); if (bd === 'l' && k === 'l') KS.forEach((c, j) => { const w = u * (h + c * (r.V[i] - h) - r.fin); z.c[j][0] += Math.abs(w); z.c[j][1] += w * w; }); }
    if (bd === 'l' && r.line != null && r.fin !== r.line) { const d = Math.abs(o.M[i][4] - o.M[i][5]), um = o.P[r.p].um; [r.P[i], q.P[i]].forEach((p, w) => { if (p == null) return; const c = Math.max(p, 1 - p), k = [um >= 20, d < 12 ? 0 : d < 20 ? 1 : d < 30 ? 2 : 3, p > 0.5, Math.floor(c * 10)].join(), z = Z[w][k] || (Z[w][k] = [0, 0, 0]); z[0]++; z[1] += c; z[2] += (r.fin > r.line) === (p > 0.5) ? 1 : 0; }); } });
  const P = new Map(b.R.map(r => [`${r.p}|${r.k}|${r.pt}`, r])); for (const r of b.R) if (r.p >= 0 && r.k === 'pra') { const X = ['pts', 'reb', 'ast'].map(k => P.get(`${r.p}|${k}|${r.pt}`)); if (X.every(Boolean)) r.V.forEach((v, i) => { if (v != null && X.every(x => x.V[i] != null) && Math.abs(v - X.reduce((t, x) => t + x.V[i], 0)) > 0.03) broken++; }); }
  if (Object.keys(C).length) G.push(C); N++;
}
const L = k => G.filter(g => g[k] && g[k].n).map(g => g[k]), rng = s => () => { s |= 0; s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
/** 100 x (B / A - 1), or of their square roots, with its 90% interval by game. */
function rel(X, A, B, rt) { const f = I => { let a = 0, b = 0; for (const i of I) { a += A(X[i]) / X[i].n; b += B(X[i]) / X[i].n; } return 100 * ((rt ? Math.sqrt(b / a) : b / a) - 1); }, n = X.length, R = rng(20261229), all = [...X.keys()], T = Array.from({ length: 4000 }, () => f(all.map(() => Math.floor(R() * n)))).sort((a, b) => a - b); return [f(all), T[200], T[3799]]; }
const p = z => `${z[0].toFixed(2)}% [${z[1].toFixed(2)}, ${z[2].toFixed(2)}]`, out = (n, ok, t) => { if (/NaN|undefined/.test(t)) ok = false; /* (nothing to judge is no pass) */ console.log(`${ok ? 'PASS' : 'FAIL'}  ${n}. ${t}`); return ok; }, mean = (X, f) => X.reduce((t, x) => t + f(x) / x.n, 0) / X.length;
const l = L('l'), a = rel(l, x => x.a0, x => x.a1), s = rel(l, x => x.s0, x => x.s1, 1); console.log(`${sp}, ${CT} against ${BT}: ${N} games, ${l.length} with a player's number late`); let ok = l.length >= 40;
ok = out(1, a[0] <= -1 && a[2] < 0, `late, average miss ${p(a)}`) && ok; ok = out(2, s[2] < 0, `late, squared miss ${p(s)}`) && ok;
{ const want = mean(l, x => x.a1), j = KS.reduce((m, _, i) => (Math.abs(mean(l, x => x.c[i][0]) - want) < Math.abs(mean(l, x => x.c[m][0]) - want) ? i : m), 0), z = rel(l, x => x.c[j][1], x => x.s1, 1); ok = out(3, z[2] < 0, `squared miss against a plain cut of x${KS[j].toFixed(2)} ${p(z)}`) && ok; }
for (const k of ['pts', 'reb', 'ast', 'e', 'm']) { const X = L(k), y = rel(X, x => x.a0, x => x.a1), w = rel(X, x => x.s0, x => x.s1, 1); ok = out(4, !(y[1] > 0.005) && !(w[1] > 0.005), `${k}: average ${p(y)}, squared ${p(w)}`) && ok; }
{ const z = rel(L('three'), x => x.ra, x => x.a1); ok = out(5, z[0] <= -1, `against has + before x time left ${p(z)}`) && ok; }
{ const e = Z.map(z => { const V = Object.values(z), n = V.reduce((t, x) => t + x[0], 0); return 100 * V.reduce((t, x) => t + Math.abs(x[1] - x[2]), 0) / n; }); ok = out(6, e[1] <= e[0], `chances off by ${e[1].toFixed(2)} points, untouched ${e[0].toFixed(2)}`) && ok; }
ok = out(7, broken === 0, `${broken} sums off`) && ok; console.log(ok ? 'THE RULE PASSES' : 'THE RULE FAILS');
