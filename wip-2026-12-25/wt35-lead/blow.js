'use strict';
// The chance of a one-sided game from here (15+ after three quarters: blowFrom), asked with the margin headed for as it is and with the lead's
// give-back in it, at every minute of this season's rebuilt games. Not this step's number: only to know whether it should follow or stay.
const fs = require('fs'), S0 = '/tmp/claude-0/s/146292039528/scratchpad', { load } = require(S0 + '/r5/wt35-lead/tests/_script.js');
const S = load(['blowFrom'], { settings: { minConf: 60, learn: true } }, { src: fs.readFileSync(S0 + '/r13/build/base18452.js', 'utf8') });
const R = JSON.parse(fs.readFileSync(__dirname + '/marks_base.json')); const acc = {};
for (const g of R) { const D36 = g.v[36][1] - g.v[36][0], y = Math.abs(D36) >= 15 ? 1 : 0;
  for (let k = 1; k < 36; k++) { const v = g.v[k], D = v[1] - v[0], L = (48 - k) / 48, mF = v[2], nF = mF - 0.21 * Math.sqrt(L) * D, a = S.blowFrom('nba', D, mF, 1 - L), b = S.blowFrom('nba', D, nF, 1 - L); if (!a || !b) continue;
    for (const key of ['all', k < 12 ? '1st' : k < 24 ? '2nd' : '3rd', ...(Math.abs(D) >= 10 ? ['lead 10+'] : [])]) { const x = acc[key] ||= { g: new Map() }; const e = x.g.get(g.id) || [0, 0, 0, 0, 0, 0]; const q = p => Math.max(1e-4, Math.min(1 - 1e-4, p)); e[0]++; e[1] += (a.p - y) ** 2; e[2] += (b.p - y) ** 2; e[3] += a.p; e[4] += b.p; e[5] += y; x.g.set(g.id, e); } } }
let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
for (const [k, x] of Object.entries(acc)) { const E = [...x.g.values()], sum = (i, L = E) => L.reduce((t, e) => t + e[i], 0), n = sum(0), d = []; for (let b = 0; b < 1500; b++) { let s = 0, m = 0; for (let i = 0; i < E.length; i++) { const e = E[Math.floor(rnd() * E.length)]; s += e[2] - e[1]; m += e[0]; } d.push(s / m); } d.sort((p, q) => p - q);
  console.log(`${k}: said ${(100 * sum(3) / n).toFixed(1)} -> ${(100 * sum(4) / n).toFixed(1)}, came ${(100 * sum(5) / n).toFixed(1)}; Brier ${(sum(1) / n).toFixed(4)} -> ${(sum(2) / n).toFixed(4)} [${d[75].toFixed(4)} ${d[1425].toFixed(4)}]`); }
