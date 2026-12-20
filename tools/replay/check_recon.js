#!/usr/bin/env node
// Self-check 2: the reconstruction against what Real showed live. For every recorded game in WORK/snaps that reached its final in the
// collector's snapshots, the game is rebuilt from the LAST snapshot's feed and stats (the backfill), and each earlier in-play snapshot —
// Real's live game object (score, period, clock) and, where one was taken in the same round, Real's live team box — is compared with the
// rebuilt state at that clock (the latest state at or before it in the same period). Mechanical only: no model, no prices.
// Usage: node tools/replay/check_recon.js [--json] [--scaled | --raw] [--only=id,id]  (default: recon's strict mode)
'use strict';
const fs = require('fs'), path = require('path'), zlib = require('zlib');
const R = require('./recon');
const SNAPS = path.join(require('./work').work(), 'snaps'); // (a recorded live slate: WORK/snaps)
const rd = f => JSON.parse(zlib.gunzipSync(fs.readFileSync(f)));
const ONLY = (process.argv.find(a => a.startsWith('--only=')) || '').slice(7) ? new Set(process.argv.find(a => a.startsWith('--only=')).slice(7).split(',')) : null;
const out = { games: [], score: [0, 0], period: [0, 0], clockAbs: [], labels: {} };
for (const d of fs.readdirSync(SNAPS)) {
  const [sport, id] = d.split('_'), dir = path.join(SNAPS, d);
  const idx = fs.readFileSync(path.join(dir, 'index.jsonl'), 'utf8').trim().split('\n').map(l => JSON.parse(l));
  const feeds = idx.filter(e => e.n === 'feed'), stats = idx.filter(e => e.n === 'stats');
  if (!feeds.length || !stats.length) continue;
  const F = rd(path.join(dir, feeds[feeds.length - 1].f)), ST = rd(path.join(dir, stats[stats.length - 1].f));
  if (!F.game || F.game.status !== 'final') continue;
  if (ONLY && !ONLY.has(id)) continue;
  const rec = R.fromFiles(sport, id, F, ST, 60, { scaled: process.argv.includes('--scaled'), raw: process.argv.includes('--raw') });
  const G = { game: d, ok: rec.ok, reason: rec.reason, compared: 0 };
  out.games.push(G);
  if (!rec.ok) continue;
  for (const e of feeds.slice(0, -1)) {
    const g = rd(path.join(dir, e.f)).game; if (!g || g.status !== 'inprogress' || !(+g.period >= 1) || /half|break|int/i.test(g.periodName || '')) continue;
    const el = R.elapsedOf(sport, g); if (el == null) continue;
    const cand = rec.states.filter(s => s.g.period === +g.period && s.e <= el + 0.5);
    const s = cand[cand.length - 1]; if (!s) continue;
    G.compared++;
    out.score[1]++; if (s.sc[0] === +g.awayTeamScore && s.sc[1] === +g.homeTeamScore) out.score[0]++; else (G.scoreOff = G.scoreOff || []).push(`${g.periodName} ${g.timeRemainingMinutes}:${g.timeRemainingSeconds} Real ${g.awayTeamScore}-${g.homeTeamScore} rebuilt ${s.sc.join('-')}`);
    out.period[1]++; if (s.g.periodName === g.periodName || s.g.period === +g.period) out.period[0]++;
    out.clockAbs.push(Math.abs(el - s.e));
    const se = stats.find(x => x.r === e.r); if (!se) continue;
    const live = rd(path.join(dir, se.f)), tbs = (live.gameBoxScore && live.gameBoxScore.teamBoxScores) || (live.stats && live.stats.teamBoxScores) || [];
    for (const row of s.tb) {
      const lr = tbs.find(x => String(x.teamId) === String(row.teamId)); if (!lr) continue;
      for (const v of row.statValues) {
        const lv = (lr.statValues || []).find(x => x.label === v.label); if (!lv) continue;
        const T = out.labels[v.label] = out.labels[v.label] || { n: 0, exact: 0, abs: 0 };
        const a = parseFloat(v.value), b = parseFloat(lv.value); T.n++;
        if (String(v.value) === String(lv.value) || Math.abs(a - b) < 0.011) T.exact++;
        if (Number.isFinite(a) && Number.isFinite(b)) T.abs += Math.abs(a - b);
      }
    }
  }
}
const ca = out.clockAbs; out.clock = { n: ca.length, meanAbsS: ca.length ? +(ca.reduce((a, b) => a + b, 0) / ca.length).toFixed(1) : null, maxAbsS: ca.length ? Math.max(...ca) : null }; delete out.clockAbs;
for (const T of Object.values(out.labels)) T.meanAbs = +(T.abs / T.n).toFixed(3);
if (process.argv.includes('--json')) console.log(JSON.stringify(out, null, 1));
else {
  console.log(`games final in the snapshots: ${out.games.map(g => `${g.game} (${g.ok ? `${g.compared} moments` : g.reason})`).join(', ')}`);
  console.log(`score exact ${out.score[0]}/${out.score[1]} · period ${out.period[0]}/${out.period[1]} · clock: the rebuilt state at most ${out.clock.maxAbsS} s behind (mean ${out.clock.meanAbsS} s — the 60 s grid)`);
  for (const g of out.games) if (g.scoreOff) console.log(`  ${g.game}: ${g.scoreOff.join(' · ')}`);
  console.log('team box label by label (exact / compared · mean |diff|):');
  for (const [k, T] of Object.entries(out.labels)) console.log(`  ${k.padEnd(8)} ${T.exact}/${T.n} · ${T.meanAbs}`);
}
