// chunk.js — run3 over a sport's chosen games in short runs, one after the other, the parts joined: node chunk.js <sport> <out> [size] [extra run3 options …]
'use strict';
const fs = require('fs'), { spawnSync } = require('child_process'), T = '/tmp/claude-0/s/146292039528/scratchpad/r5/wt32-tier/tools/replay/run3.js';
const [sp, out, size, ...ex] = process.argv.slice(2), W = process.env.WORK, L = JSON.parse(fs.readFileSync(process.env.LIST || `${W}/bf/games/${sp}/_chosen.json`, 'utf8')).filter(g => g.st !== 'offseason').map(g => String(g.id)), n = +size || 40, P = [], t0 = Date.now();
for (let i = 0; i < L.length; i += n) {
  const f = `${out}.p${i / n}`; P.push(f); if (fs.existsSync(f)) continue; const t = Date.now();
  const r = spawnSync('nice', ['-n', '15', process.execPath, T, `--sport=${sp}`, '--set=all', `--only=${L.slice(i, i + n).join(',')}`, `--out=${f}`, ...ex], { encoding: 'utf8' });
  console.log(`${sp} part ${i / n}: ${((Date.now() - t) / 1000).toFixed(0)} s · ${(r.stdout || '').trim().split('\n').pop().replace(/^.*?: /, '').slice(0, 420)} ${(r.stderr || '').slice(0, 300)}`); if (r.status !== 0) { console.log('FAILED', r.status); process.exit(1); }
}
const R = P.map(f => JSON.parse(fs.readFileSync(f, 'utf8'))), o = { ...R[0], games: R.flatMap(r => r.games), ms: R.reduce((a, r) => a + r.ms, 0) }; for (const k of ['skipped', 'exceptions', 'missing']) { const m = {}; for (const r of R) for (const [a, v] of Object.entries(r[k] || {})) m[a] = (m[a] || 0) + v; o[k] = m; }
fs.writeFileSync(out, JSON.stringify(o)); for (const f of P) fs.unlinkSync(f);
console.log(`${out}: ${o.games.length} games, ${o.games.filter(g => g.states && g.states.length).length} priced · run ${(o.ms / 1000).toFixed(0)} s, wall ${((Date.now() - t0) / 1000).toFixed(0)} s · skipped ${JSON.stringify(o.skipped)}`);
