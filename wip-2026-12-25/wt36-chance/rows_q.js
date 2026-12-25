// a basketball player's numbers in the 1st quarter and the 1st half of the rebuilt games, beside his as-of mean and spread (run3's stand-in: earlier boxes only)
// node rows_q.js <sport> → q_<sport>.json { rows: [{ g, at, pid, n, min, side, sh: [his side's as-of... none], per: {pts,reb,ast,3fg}, sd: {...}, q1: {...}|null, h1: {...}, fin: {...}, tq: [side pts in Q1, H1, final] }] }
'use strict';
const fs = require('fs'), z = require('zlib'), path = require('path'); const S = '/tmp/claude-0/s/146292039528/scratchpad', sp = process.argv[2];
const HO = JSON.parse(fs.readFileSync(S + '/r13/data/HOLDOUT.json')), shut = new Set(((HO.sports || {})[sp] ? JSON.stringify(HO.sports[sp]).match(/\d{3,}/g) : []) || []);
const out = JSON.parse(fs.readFileSync(`${S}/r13/data/out/${sp}.json`)), dir = `${S}/r13/data/work/bf/states12/${sp}/`, rows = []; let no = 0, held = 0;
const val = (b, l) => { const x = (b.statValues || []).find(q => q.label === l); if (!x) return 0; const v = String(x.value).split('/')[0]; return +v || 0; }, K = ['pts', 'reb', 'ast', '3fg'];
for (const g of out.games) {
  const f = `${dir}${g.id}.json.gz`; if (!fs.existsSync(f) || !g.players) { no++; continue; } if (shut.has(String(g.id))) { held++; continue; }
  const R = JSON.parse(z.gunzipSync(fs.readFileSync(f))); if (!R.ok) { no++; continue; }
  const at = R.states[0].at || g.start, Q = sp === 'ncaam' ? 2 : 4, end = per => { const L = R.states.filter(s => s.g.period <= per && s.f <= per / Q + 1e-9); return L.length ? L[L.length - 1] : null; };
  const s1 = Q === 4 ? end(1) : null, s2 = end(Q / 2), pb = s => new Map((s && s.pb || []).map(b => [String(b.playerId ?? (b.player || {}).id), b])), P1 = pb(s1), P2 = pb(s2), PE = new Map((R.pbEnd || []).map(b => [String(b.playerId ?? (b.player || {}).id), b]));
  for (const [pid, p] of Object.entries(g.players)) { if (!PE.has(pid)) continue; const side = p.side === 'a' ? 0 : 1, of = m => Object.fromEntries(K.map(k => [k, m.has(pid) ? val(m.get(pid), k) : 0]));
    rows.push({ g: String(g.id), at: g.start, pid, n: p.n, thin: p.thin ? 1 : 0, min: p.min, side, per: Object.fromEntries(K.map(k => [k, p.per[k]])), sd: Object.fromEntries(K.map(k => [k, p.sd[k]])), ...(s1 ? { q1: of(P1) } : {}), h1: of(P2), fin: of(PE), t: [s1 ? s1.sc[side] : null, s2.sc[side], side ? R.final.h : R.final.a] }); }
}
fs.writeFileSync(`${__dirname}/q_${sp}.json`, JSON.stringify({ sp, rows })); console.log(sp, 'games', new Set(rows.map(r => r.g)).size, 'rows', rows.length, 'left out', no, 'held', held, 'first', new Date(Math.min(...rows.map(r => Date.parse(r.at) || +r.at))).toISOString(), 'last', new Date(Math.max(...rows.map(r => Date.parse(r.at) || +r.at))).toISOString());
