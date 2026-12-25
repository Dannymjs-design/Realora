// run3.js --parts against the data worker's parts_<sport>.json, row by row (the same script, the same games): node cmp_parts.js <sport> <result>
const fs = require('fs'), S = '/tmp/claude-0/s/146292039528/scratchpad', [, , sp, f] = process.argv, J = JSON.parse(fs.readFileSync(f, 'utf8')), W = JSON.parse(fs.readFileSync(`${S}/r13/data/out/parts_${sp}.json`, 'utf8'));
const mine = new Map(); for (const g of J.games) for (const r of g.parts || []) mine.set(`${g.id}|${r.part}|${r.when}`, r); const have = new Set(J.games.map(g => String(g.id))); let n = 0, same = 0, miss = 0, bad = 0, extra = 0; const seen = new Set();
for (const r of W.rows) { const id = String(r.g).replace(/^.*[:_]/, ''); if (!have.has(id)) continue; n++; const k = `${id}|${r.part}|${r.when}`, m = mine.get(k); seen.add(k); if (!m) { miss++; if (miss < 4) console.log('not in mine', k); continue; }
  const A = JSON.stringify([r.T, r.M, r.fT, r.fM, r.L.map(x => x.slice(0, 2)), r.S.map(x => x.slice(0, 2))]), B = JSON.stringify([m.T, m.M, m.fT, m.fM, m.L, m.S]); if (A === B) same++; else { bad++; if (bad < 5) console.log(k, '\n  his ', A.slice(0, 420), '\n  mine', B.slice(0, 420)); } }
for (const k of mine.keys()) if (!seen.has(k)) { extra++; if (extra < 4) console.log('only in mine', k); }
console.log(sp, 'his rows of my games', n, 'the same', same, 'differ', bad, 'missing', miss, 'extra', extra);
