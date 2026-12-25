// rows_side.js <sport> — every finished tuning game with a final box on disk: each side's count of every column of Real's team box against what it
// had made on average before the start (asofp.js: earlier boxes alone, pulled a little to the league's). Held games and Dec 24 on are never opened.
//   WORK=… node rows_side.js nba  → side_nba.json : { sport, rows: [{ g, at, day, l, a:[mu, n, fin], h:[mu, n, fin] }] }
'use strict';
const fs = require('fs'), path = require('path'), S = '/tmp/claude-0/s/146292039528/scratchpad', TREE = S + '/r5/wt36-chance', OUT = __dirname;
const sport = process.argv[2], lim = +process.argv[3] || 1e9, BF = process.env.WORK + '/bf', { asOf } = require(TREE + '/tools/replay/asof.js'), { priorFor, findBox } = require(TREE + '/tools/replay/asofp.js');
const HELD = new Set(Object.keys((JSON.parse(fs.readFileSync(S + '/r13/data/HOLDOUT.json', 'utf8')).sports[sport] || { games: {} }).games)), CUT = Date.parse('2026-12-24T05:00:00Z'), t0 = Date.now();
const A = asOf(sport), have = new Set(fs.readdirSync(`${BF}/games/${sport}`).filter(f => /\.stats\.json/.test(f)).map(f => f.split('.')[0])), rows = []; let held = 0, late = 0, nob = 0, n = 0;
const CH = JSON.parse(fs.readFileSync(`${BF}/games/${sport}/_chosen.json`, 'utf8')), ids = new Set([...A.games.keys(), ...CH.map(g => String(g.id))]), L = [...ids].filter(id => have.has(id)).map(id => { const g = A.game(id), d = A.games.get(id); return { ...g, day: (d && d.day) || new Date(g.at - 5 * 3600000).toISOString().slice(0, 10) }; }).sort((x, y) => x.at - y.at);
for (const g of L.slice(0, lim)) {
  if (HELD.has(String(g.id))) { held++; continue; } if (!(g.at < CUT)) { late++; continue; } if (/pre-?season|off-?season|all-?star/i.test(String(g.st || ''))) continue;
  const B = findBox([BF], sport, g.id); if (!B) { nob++; continue; } const P = priorFor(sport, { id: g.id, at: g.at, a: g.a, h: g.h, s: g.s }, { bf: BF }); if (!P) continue; n++;
  const va = B.teams[String(g.a)], vh = B.teams[String(g.h)], pa = P.teams[String(g.a)], ph = P.teams[String(g.h)]; if (!va || !vh || !pa || !ph) continue;
  for (const l of Object.keys(pa.per)) { if (ph.per[l] == null || va[l] == null || vh[l] == null) continue; rows.push({ g: String(g.id), at: g.at, day: g.day, st: g.st, l, a: [pa.per[l], pa.n, va[l]], h: [ph.per[l], ph.n, vh[l]], sc: [g.sa, g.sh] }); }
}
fs.writeFileSync(`${OUT}/side_${sport}.json`, JSON.stringify({ sport, rows })); console.log(`${sport}: ${L.length} boxed games, ${n} priced, ${new Set(rows.map(r => r.g)).size} with both sides' earlier boxes, held ${held}, late ${late}, no box ${nob}, ${rows.length} rows, ${((Date.now() - t0) / 1000).toFixed(1)} s`);
