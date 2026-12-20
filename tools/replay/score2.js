#!/usr/bin/env node
// score2 — scores run2.js results. usage: node tools/replay/score2.js <base result> [<candidate result> …] [--md] [--json] [--phases=Pre,Early,Mid,Late] [--mixed]
// Per sport × phase — Pre (the kick-off state, f = 0), Early (0 < f ≤ 1/3), Mid (1/3 < f ≤ 2/3), Late (2/3 < f < 1); f is the share of
// regulation played (overtime, soccer's 2nd-half added time and the end of regulation, f = 1, are in no phase). A game counts once in a
// phase: its moments there are averaged first, then the games are averaged.
//   Total MAE / RMSE: projected total T against the final total (soccer: the 90 minutes; others Real's final, overtime and an NHL
//     shoot-out's +1 included). RMSE = sqrt(mean over games of the game's mean squared error).
//   Margin MAE / RMSE: projected margin M (home − away) against the final's.
//   Win Brier / log-loss: pH (trackPick's Moneyline, home) against "home won" (soccer: a draw is a no; a tie elsewhere counts ½).
//   O/U Brier / log-loss: pO (Over the game's line L, the baseline's pre-game total floored + 0.5) against "final total > L".
//   ECE Win / O/U: over every moment of the phase, 10 equal-width bins, Σ |mean p − mean outcome| × share of moments.
//   Probabilities are clipped to [0.001, 0.999] for log-loss.
// A candidate is compared on the games both priced (paired): Δ = cand − base of the phase's game-level means, Δ% = Δ / base, and a 90%
// interval from 2,000 bootstrap draws over games (fixed seed) for the four primary metrics: Total MAE, Margin MAE, Win Brier, O/U Brier.
// Lower is better for every metric. When a candidate's line L differs from the base's for a game, the O/U columns are not comparable:
// re-run the candidate with --lines=<base result> (score2 says how many games differ).
'use strict';
const fs = require('fs'), path = require('path');
const args = process.argv.slice(2), files = args.filter(a => !a.startsWith('--')), A = Object.fromEntries(args.filter(a => a.startsWith('--')).map(a => { const m = /^--([^=]+)=?(.*)$/.exec(a); return [m[1], m[2]]; }));
if (!files.length) { console.error('usage: node tools/replay/score2.js <base> [<cand> …] [--md] [--json]'); process.exit(1); }
// (1.70.6) the files' priors must be of one kind: run2.js scores the model's points by default since 1.70.6 (`priorAs` 'points') and its
// margin with --margin (a file with no `priorAs` is 1.70.5's runner: 'margin'); for basketball the two differ, so a Δ between them is two
// prior definitions, not two builds. --mixed compares them all the same.
{ const kinds = files.map(f => { try { return JSON.parse(fs.readFileSync(f, 'utf8')).priorAs || 'margin'; } catch { return null; } });
  if (!('mixed' in A) && new Set(kinds.filter(Boolean)).size > 1) { console.error(`score2: the files were priced with different priors (${files.map((f, i) => `${path.basename(f)}: ${kinds[i]}`).join(', ')}) — run2.js's default since 1.70.6 is the model's points, --margin the old way; run the arms alike, or pass --mixed to compare them anyway`); process.exit(2); } }
const PHASES = (A.phases || 'Pre,Early,Mid,Late').split(',');
const phaseOf = s => (s.k === 'kick' || (s.f === 0 && s.k === 'start') ? 'Pre' : s.f > 0 && s.f <= 1 / 3 ? 'Early' : s.f > 1 / 3 && s.f <= 2 / 3 ? 'Mid' : s.f > 2 / 3 && s.f < 1 ? 'Late' : null);
const clip = p => Math.min(0.999, Math.max(0.001, p));
const METRICS = ['totMAE', 'totRMSE', 'marMAE', 'marRMSE', 'winBrier', 'winLL', 'ouBrier', 'ouLL'], PRIMARY = ['totMAE', 'marMAE', 'winBrier', 'ouBrier'];
const LABEL = { totMAE: 'Total MAE', totRMSE: 'Total RMSE', marMAE: 'Margin MAE', marRMSE: 'Margin RMSE', winBrier: 'Win Brier', winLL: 'Win log-loss', ouBrier: 'O/U Brier', ouLL: 'O/U log-loss', winECE: 'Win ECE', ouECE: 'O/U ECE' };
const mean = a => (a.length ? a.reduce((x, y) => x + y, 0) / a.length : NaN);

/** a result file → Map(sport → Map(phase → Map(gameKey → { totAE, totSE, marAE, marSE, winB, winL, ouB, ouL, L, mom: [[pH, yW], [pO, yO]…] }))) */
function perGame(file) {
  const J = JSON.parse(fs.readFileSync(file, 'utf8')), M = new Map();
  for (const g of J.games || []) {
    if (!g.states || !g.states.length || !g.final || g.L == null) continue;
    const F = g.final, yW = F.M > 0 ? 1 : F.M < 0 ? 0 : g.sport === 'soccer' ? 0 : 0.5, yO = F.T > g.L ? 1 : 0;
    const by = {};
    for (const s of g.states) { if (s.err || !Number.isFinite(s.T)) continue; const ph = phaseOf(s); if (!ph) continue; (by[ph] = by[ph] || []).push(s); }
    for (const [ph, L] of Object.entries(by)) {
      const at = (f, ok = () => true) => mean(L.filter(ok).map(f));
      const okW = s => Number.isFinite(s.pH), okO = s => Number.isFinite(s.pO);
      const r = { L: g.L, n: L.length,
        totAE: at(s => Math.abs(s.T - F.T)), totSE: at(s => (s.T - F.T) ** 2), marAE: at(s => Math.abs(s.M - F.M)), marSE: at(s => (s.M - F.M) ** 2),
        winB: at(s => (s.pH - yW) ** 2, okW), winL: at(s => -(yW * Math.log(clip(s.pH)) + (1 - yW) * Math.log(1 - clip(s.pH))), okW),
        ouB: at(s => (s.pO - yO) ** 2, okO), ouL: at(s => -(yO * Math.log(clip(s.pO)) + (1 - yO) * Math.log(1 - clip(s.pO))), okO),
        momW: L.filter(okW).map(s => [s.pH, yW]), momO: L.filter(okO).map(s => [s.pO, yO]), below: L.filter(s => s.T < s.sc[0] + s.sc[1] - 1e-9).length };
      if (!M.has(g.sport)) M.set(g.sport, new Map()); const P = M.get(g.sport); if (!P.has(ph)) P.set(ph, new Map()); P.get(ph).set(g.key, r);
    }
  }
  return { J, M };
}
const ece = mom => { if (!mom.length) return NaN; const b = Array.from({ length: 10 }, () => [0, 0, 0]); for (const [p, y] of mom) { const i = Math.min(9, Math.floor(p * 10)); b[i][0] += p; b[i][1] += y; b[i][2]++; } return b.reduce((a, [sp, sy, n]) => a + (n ? Math.abs(sp / n - sy / n) * n : 0), 0) / mom.length; };
function summary(G) { // G: Map(key → r) → the phase's numbers
  const R = [...G.values()], nn = (a, k) => a.map(r => r[k]).filter(Number.isFinite);
  return { games: R.length, moments: R.reduce((a, r) => a + r.n, 0), totMAE: mean(nn(R, 'totAE')), totRMSE: Math.sqrt(mean(nn(R, 'totSE'))), marMAE: mean(nn(R, 'marAE')), marRMSE: Math.sqrt(mean(nn(R, 'marSE'))), winBrier: mean(nn(R, 'winB')), winLL: mean(nn(R, 'winL')), ouBrier: mean(nn(R, 'ouB')), ouLL: mean(nn(R, 'ouL')), winECE: ece(R.flatMap(r => r.momW)), ouECE: ece(R.flatMap(r => r.momO)), below: R.reduce((a, r) => a + r.below, 0) };
}
const GKEY = { totMAE: 'totAE', marMAE: 'marAE', winBrier: 'winB', ouBrier: 'ouB' };
function rng(seed) { let a = seed >>> 0; return () => { a |= 0; a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
function paired(B, C, metric) { // B, C: Map(key → r); → { n, base, cand, d, dp, lo, hi }
  const k = GKEY[metric], keys = [...B.keys()].filter(x => C.has(x) && Number.isFinite(B.get(x)[k]) && Number.isFinite(C.get(x)[k]));
  if (!keys.length) return null;
  const b = keys.map(x => B.get(x)[k]), c = keys.map(x => C.get(x)[k]), d = c.map((v, i) => v - b[i]), mb = mean(b), md = mean(d);
  const R = rng(20261219), N = 2000, boots = [];
  for (let t = 0; t < N; t++) { let s = 0; for (let i = 0; i < d.length; i++) s += d[Math.floor(R() * d.length)]; boots.push(s / d.length); }
  boots.sort((x, y) => x - y);
  return { n: keys.length, base: mb, cand: mb + md, d: md, dp: mb ? md / mb : NaN, lo: boots[Math.floor(0.05 * N)], hi: boots[Math.floor(0.95 * N) - 1], lineDiff: keys.filter(x => B.get(x).L !== C.get(x).L).length };
}
const base = perGame(files[0]), cands = files.slice(1).map(perGame);
const f2 = (v, d = 3) => (Number.isFinite(v) ? v.toFixed(d) : '—'), pct = v => (Number.isFinite(v) ? `${v >= 0 ? '+' : ''}${(100 * v).toFixed(1)}%` : '—');
const out = { base: files[0], cands: files.slice(1), sports: {} };
for (const [sport, P] of base.M) {
  out.sports[sport] = {};
  for (const ph of PHASES) { const G = P.get(ph); if (!G) continue; const s = summary(G); s.cands = cands.map(c => { const CG = c.M.get(sport) && c.M.get(sport).get(ph); if (!CG) return null; const o = { summary: summary(CG) }; for (const m of PRIMARY) o[m] = paired(G, CG, m); return o; }); out.sports[sport][ph] = s; }
}
if ('json' in A) { console.log(JSON.stringify(out, null, 1)); process.exit(0); }
const name = f => path.basename(f, '.json');
for (const [sport, P] of Object.entries(out.sports)) {
  if ('md' in A) {
    console.log(`\n### ${sport} — base ${name(files[0])}${cands.length ? ` vs ${files.slice(1).map(name).join(', ')}` : ''}\n`);
    if (!cands.length) {
      console.log('| phase | games | moments | Total MAE | Total RMSE | Margin MAE | Margin RMSE | Win Brier | Win LL | O/U Brier | O/U LL | ECE Win | ECE O/U |');
      console.log('|---|---|---|---|---|---|---|---|---|---|---|---|---|');
      for (const [ph, s] of Object.entries(P)) console.log(`| ${ph} | ${s.games} | ${s.moments} | ${f2(s.totMAE, 2)} | ${f2(s.totRMSE, 2)} | ${f2(s.marMAE, 2)} | ${f2(s.marRMSE, 2)} | ${f2(s.winBrier)} | ${f2(s.winLL)} | ${f2(s.ouBrier)} | ${f2(s.ouLL)} | ${f2(s.winECE)} | ${f2(s.ouECE)} |`);
    } else cands.forEach((c, ci) => {
      console.log(`${name(files[ci + 1])} — Old → New (Δ%) [90% bootstrap of Δ over games]\n`);
      console.log('| phase | games | Total MAE | Margin MAE | Win Brier | O/U Brier |'); console.log('|---|---|---|---|---|---|');
      for (const [ph, s] of Object.entries(P)) { const o = s.cands[ci]; if (!o) continue; const cell = m => { const x = o[m]; return x ? `${f2(x.base, m.endsWith('MAE') ? 2 : 4)} → ${f2(x.cand, m.endsWith('MAE') ? 2 : 4)} (${pct(x.dp)}) [${f2(x.lo, 4)}, ${f2(x.hi, 4)}]${x.lineDiff && m === 'ouBrier' ? ` ⚠ ${x.lineDiff} lines differ` : ''}` : '—'; }; console.log(`| ${ph} | ${o.totMAE ? o.totMAE.n : 0} | ${cell('totMAE')} | ${cell('marMAE')} | ${cell('winBrier')} | ${cell('ouBrier')} |`); }
      console.log('');
    });
    continue;
  }
  console.log(`\n${sport}  (base ${name(files[0])})`);
  console.log(`  ${'phase'.padEnd(6)} ${'games'.padStart(5)} ${'moments'.padStart(7)} ${['TotMAE', 'TotRMSE', 'MarMAE', 'MarRMSE', 'WinBr', 'WinLL', 'OUBr', 'OULL', 'ECEw', 'ECEo'].map(x => x.padStart(8)).join('')}  T<score`);
  for (const [ph, s] of Object.entries(P)) {
    console.log(`  ${ph.padEnd(6)} ${String(s.games).padStart(5)} ${String(s.moments).padStart(7)} ${[s.totMAE, s.totRMSE, s.marMAE, s.marRMSE].map(v => f2(v, 2).padStart(8)).join('')}${[s.winBrier, s.winLL, s.ouBrier, s.ouLL, s.winECE, s.ouECE].map(v => f2(v, 4).padStart(8)).join('')}  ${s.below}`);
    s.cands.forEach((o, ci) => { if (!o) return; console.log(`    ${name(files[ci + 1])}: ${PRIMARY.map(m => { const x = o[m]; return x ? `${LABEL[m]} ${f2(x.base, 4)}→${f2(x.cand, 4)} (${pct(x.dp)}, Δ 90% [${f2(x.lo, 4)}, ${f2(x.hi, 4)}], n ${x.n})${x.lineDiff && m === 'ouBrier' ? ` ⚠ ${x.lineDiff} games' lines differ` : ''}` : `${LABEL[m]} —`; }).join(' · ')}`); });
  }
}
