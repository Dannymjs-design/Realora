#!/usr/bin/env node
// A fresh backfill's folder started from an older one (1.70.13 — a holdout of its own beside WORK/bf): what never changes is copied, so Real
// isn't asked for it again and the priors have the season so far. No request.
//   days/<sport>/*          the older backfill's day lists (which game was when; soccer's league table is worked out from them)
//   sched/<sport>/<team>_<season>   LAST season's schedules only — this season's are read afresh by fetch.js (they have grown since)
//   games/<sport>/<id>.stats.json.gz   the final boxes of its games, and games/<sport>/_earlier.json naming them (its _chosen.json's rows)
// Never copied: a feed, _chosen.json, split/, states/ — the older games are priors here, never games to price. A copy, never a link (fetch.js may
// write a file again: a link would write into the older folder). A file already there is left as it is.
// usage: BF=<new folder> node tools/replay/seed.js --old=<older backfill> [sport,…]
'use strict';
const fs = require('fs'), path = require('path');
const OPT = Object.fromEntries(process.argv.slice(2).filter(a => a.startsWith('--')).map(a => { const m = /^--([^=]+)=?(.*)$/.exec(a); return [m[1], m[2]]; })), POS = process.argv.slice(2).filter(a => !a.startsWith('--'));
const stop = m => { console.error(`seed.js: ${m}`); process.exit(2); };
if (!process.env.BF) stop('BF=<the new folder> is needed (never the older backfill itself)');
const NEW = require('./work').bf(), OLD = OPT.old ? path.resolve(OPT.old) : stop('--old=<the older backfill> is needed');
if (NEW === OLD || !path.relative(OLD, NEW).startsWith('..')) stop(`BF (${NEW}) is the older backfill or inside it`);
if (!fs.existsSync(path.join(OLD, 'games'))) stop(`no backfill at ${OLD}`);
const ls = d => (fs.existsSync(d) ? fs.readdirSync(d) : []), cp = (a, b) => { if (fs.existsSync(b)) return 0; fs.mkdirSync(path.dirname(b), { recursive: true }); fs.copyFileSync(a, b); return 1; };
for (const s of POS[0] ? POS[0].split(',') : ls(path.join(OLD, 'games')).sort()) {
  let d = 0, sc = 0, bx = 0, C = [];
  for (const f of ls(path.join(OLD, 'days', s))) d += cp(path.join(OLD, 'days', s, f), path.join(NEW, 'days', s, f));
  const S = ls(path.join(OLD, 'sched', s)).map(f => [f, +(/_(\d{4})\.json\.gz$/.exec(f) || [])[1]]).filter(([, y]) => y), now = Math.max(...S.map(([, y]) => y));
  for (const [f, y] of S) if (y < now) sc += cp(path.join(OLD, 'sched', s, f), path.join(NEW, 'sched', s, f));
  try { C = JSON.parse(fs.readFileSync(path.join(OLD, 'games', s, '_chosen.json'), 'utf8')); } catch { /* none */ }
  const E = path.join(NEW, 'games', s, '_earlier.json'), by = new Map(); try { for (const g of JSON.parse(fs.readFileSync(E, 'utf8'))) by.set(String(g.id), g); } catch { /* none yet */ }
  for (const g of C) { const f = `${g.id}.stats.json.gz`, a = path.join(OLD, 'games', s, f); if (!fs.existsSync(a)) continue; bx += cp(a, path.join(NEW, 'games', s, f)); if (!by.has(String(g.id))) by.set(String(g.id), g); }
  if (by.size) { fs.mkdirSync(path.dirname(E), { recursive: true }); fs.writeFileSync(E, JSON.stringify([...by.values()].sort((x, y) => Date.parse(x.at) - Date.parse(y.at)))); }
  console.log(`${s.padEnd(7)} ${d} day lists · ${sc} schedules of ${Number.isFinite(now) ? now - 1 : '—'} · ${bx} final boxes (${by.size} named in _earlier.json)`);
}
