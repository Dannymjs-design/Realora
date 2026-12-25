// same.js — the port's proof: today's script with HOOPS_TIER against the frozen candidate (p1.js, md5 61dc13d0…), and today's without it against 1.79.0's, on every tuning game of college
// basketball (r13/data/w/list_*.json, all before Dec 24): pre.margin, pre.a, pre.h, pre.T at full precision, from the same as-of rows (tools/replay/asof.js).
//   WORK=… node same.js <out.json> <new.js> <frozen.js> [<sport,sport>]
'use strict';
const fs = require('fs'), path = require('path'), crypto = require('crypto');
const TREE = process.env.TREE || '/tmp/claude-0/s/146292039528/scratchpad/r5/wt32-tier', LD = '/tmp/claude-0/s/146292039528/scratchpad/r13/data/w';
const { load } = require(TREE + '/tests/_script.js'), { asOf } = require(TREE + '/tools/replay/asof');
const [outF, nF, fF, sp0] = process.argv.slice(2), md5 = f => crypto.createHash('md5').update(fs.readFileSync(f)).digest('hex');
const L = f => load(['flSlim', 'flModel', 'hoopsModel'], { settings: { minConf: 60, learn: true, totalsHigh: true, saver: true } }, { src: fs.readFileSync(f, 'utf8'), saver: true });
const X = { n: L(nF), f: L(fF) }, etDay = ms => new Date(ms - 5 * 3600000).toISOString().slice(0, 10), OUT = { new: [nF, md5(nF)], frozen: [fF, md5(fF)], sports: {} };
for (const sport of (sp0 || 'ncaam,ncaaw').split(',')) {
  const list = JSON.parse(fs.readFileSync(process.env['LIST_' + sport] || `${LD}/list_${sport}.json`, 'utf8')), AS = asOf(sport), R = { games: 0, noModel: 0, onlyOne: 0, tier: 0, tierBoth: 0, max: { margin: 0, a: 0, h: 0, T: 0, final: 0 }, differ: 0, worst: null, rows: {} };
  for (const [id, g] of Object.entries(list)) {
    const at = Date.parse(g.t + ':00.000Z'); if (etDay(at) >= '2026-12-24') continue;
    const gm = { id: +id, at, a: g.a, h: g.h, s: g.ss }, dl = AS.games.get(String(id));
    const st = { id: +id, sport, season: g.ss, status: 'scheduled', dateTime: new Date(at).toISOString(), awayTeamId: g.a, homeTeamId: g.h, awayTeam: { id: g.a, key: 'AWY', conference: g.ac || (dl && dl.aconf) || null }, homeTeam: { id: g.h, key: 'HOM', conference: g.hc || (dl && dl.hconf) || null }, seasonType: g.ty, awayTeamScore: 0, homeTeamScore: 0, period: 1 };
    const mk = () => ({ game: { ...st }, teamIds: [g.a, g.h], flow: { sched: { [g.a]: AS.flRows(g.a, gm), [g.h]: AS.flRows(g.h, gm) } }, extra: {}, teamFeeds: [g.a, g.h].map(t => { const v = AS.seasonAvg(t, gm); return v ? { statsInfo: { games: v.G, season: g.ss, stats: [{ label: 'ppg', value: v.ppg }, { label: 'oppg', value: v.oppg }] } } : null; }) });
    const one = S => { const x = S.flSlim(mk(), sport); const m = x ? S.flModel(sport, { x, ok: 1 }, { ...st }) : null; return m && m.pre ? m.pre : null; };
    const a = one(X.n), b = one(X.f); if (!a && !b) { R.noModel++; continue; } if (!a || !b) { R.onlyOne++; continue; }
    R.games++; if (a.tier) R.tier++; if (a.tier && b.tier) R.tierBoth++;
    let d = 0; for (const k of Object.keys(R.max)) { const z = Math.abs(a[k] - b[k]); if (z > R.max[k]) R.max[k] = z; if (k !== 'final' && z > d) d = z; } if (d > 0) R.differ++; if (!R.worst || d > R.worst.d) R.worst = { id, d, a: [a.margin, a.T], b: [b.margin, b.T] };
    R.rows[id] = [a.margin, b.margin, a.T, g.hs - g.as];
  }
  OUT.sports[sport] = R; const { rows, ...say } = R; console.log(sport, JSON.stringify(say));
}
fs.writeFileSync(outF, JSON.stringify(OUT));
