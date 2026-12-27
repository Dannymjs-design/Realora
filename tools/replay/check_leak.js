#!/usr/bin/env node
// Self-check 4: nothing of a game, or of any later one, in what is known before it. N random games (fixed seed) across the sports' TUNE and HOLD
// ids (mechanical only — no model is run):
//   rows    — every row of each side's as-of history (asof.js) has a real start before the game's start, or — a dated-only row — an ET day
//             at least one day before the game's ET day;
//   priors  — (1.79.0) the player / team priors (asofp.js) use only such games' boxes, and the league's numbers only games that began 6 h or
//             more before the start; and, as a black box: with every box from the start on — the game's own first — replaced by nonsense the
//             priors come out the same to the last digit, while nonsense in one earlier box moves them (the check would see a leak).
// usage: WORK=… node tools/replay/check_leak.js [N=20] [--sport=nba,…] [--boxes=<bf>,<bf>]   (BF=<folder>: another backfill; --boxes: the
// folders the earlier boxes are looked for in, in order — asofp's `boxes`; default the backfill itself). Exits 2 on a leak.
'use strict';
const fs = require('fs'), path = require('path'), { asOf } = require('./asof'), { priorFor } = require('./asofp');
const OPT = Object.fromEntries(process.argv.slice(2).filter(a => a.startsWith('--')).map(a => { const m = /^--([^=]+)=?(.*)$/.exec(a); return [m[1], m[2]]; }));
const N = +process.argv.slice(2).find(a => !a.startsWith('--')) || 20, BF = require('./work').bf(), boxes = OPT.boxes ? OPT.boxes.split(',').filter(Boolean) : [BF];
let a = 20261219; const R = () => { a = (a * 1103515245 + 12345) & 0x7fffffff; return a / 0x7fffffff; };
const pool = []; for (const sp of (OPT.sport || 'nba,ncaam,ncaaw,nhl,nfl,ncaaf,soccer').split(',')) { let s; try { s = JSON.parse(fs.readFileSync(path.join(BF, 'split', `${sp}.json`), 'utf8')); } catch { continue; } for (const id of [...s.tune, ...s.hold]) pool.push([sp, id]); } let shut = 0;
let rows = 0, bad = 0, n = 0, pUsed = 0, pBad = 0, moved = 0, movable = 0; const out = [];
const junk = B => (B ? { teams: Object.fromEntries(Object.entries(B.teams).map(([t, v]) => [t, Object.fromEntries(Object.entries(v).map(([l, x]) => [l, x * 7 + 1000]))])), rows: B.rows.map(r => ({ ...r, min: r.min == null ? null : r.min * 3 + 1, v: Object.fromEntries(Object.entries(r.v).map(([l, x]) => [l, x * 7 + 1000])) })) } : B);
while (n < N && pool.length) {
  const [sp, id] = pool.splice(Math.floor(R() * pool.length), 1)[0], A = asOf(sp); let G; try { G = A.game(id); } catch { shut++; continue; } if (!G) continue; n++; // (a shut game, held.js: asof.js says no)
  const start = G.at, startDay = A.etDay(start), early = r => (r.at != null ? r.at < start : !!r.date && Date.parse(r.date + 'T00:00:00Z') <= Date.parse(startDay + 'T00:00:00Z') - 86400000); let gr = 0, gb = 0, last = null; const byId = new Map();
  for (const t of [G.a, G.h]) for (const r of A.rows(t, G)) { gr++; byId.set(String(r.gameId), r); if (!early(r) || String(r.gameId) === String(id)) gb++; const d = r.at != null ? new Date(r.at).toISOString() : r.date; if (!last || d > last) last = d; }
  rows += gr; bad += gb;
  // ---- the priors
  const P = priorFor(sp, G, { bf: BF, boxes }); let pb = 0, used = [];
  if (P) {
    used = Object.values(P.src.games).flat(); for (const u of used) { const r = byId.get(String(u)); if (!r || !early(r) || String(u) === String(id)) pb++; }
    if (P.src.newest != null && !(P.src.newest <= start - 6 * 3600000)) pb++;
    const after = priorFor(sp, G, { bf: BF, boxes, _tamper: (g, B) => (String(g.id) === String(id) || !early(g) ? junk(B) : B) }); if (JSON.stringify(after) !== JSON.stringify(P)) pb++;
    if (used.length) { movable++; const one = String(used[used.length - 1]), was = priorFor(sp, G, { bf: BF, boxes, _tamper: (g, B) => (String(g.id) === one ? junk(B) : B) }); if (JSON.stringify(was) !== JSON.stringify(P)) moved++; }
  }
  pUsed += used.length; pBad += pb;
  out.push(`${sp}_${id} start ${new Date(start).toISOString()} · ${gr} rows · newest ${last || '—'} · leaks ${gb} · priors: ${used.length} earlier boxes, ${P ? Object.keys(P.players).length : 0} players, the league's ${P ? P.src.league : 0} · leaks ${pb}`);
}
console.log(out.join('\n')); console.log(`${n} games · ${rows} as-of rows · rows at or after the start: ${bad} · priors: ${pUsed} earlier boxes, leaks ${pBad}; nonsense in an earlier box moved them in ${moved} of ${movable}${shut ? ` · ${shut} shut games left out` : ''}`);
if (bad || pBad || moved !== movable) { console.error('LEAK (or a check that could not see one)'); process.exit(2); }
