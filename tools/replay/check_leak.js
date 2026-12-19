#!/usr/bin/env node
// Self-check 4: no as-of row on or after the game's start. 20 random games (fixed seed) across the sports' TUNE and HOLD ids (mechanical
// only — no model is run): every row of each side's as-of history must have a real start before the game's start, or — a dated-only row
// — an ET day at least one day before the game's ET day. usage: node tools/replay/check_leak.js [N=20]
'use strict';
const fs = require('fs'), path = require('path'), { asOf } = require('./asof');
const N = +process.argv[2] || 20, BF = require('./work').bf();
let a = 20261219; const R = () => { a = (a * 1103515245 + 12345) & 0x7fffffff; return a / 0x7fffffff; };
const pool = []; for (const sp of ['nba', 'ncaam', 'ncaaw', 'nhl', 'nfl', 'ncaaf', 'soccer']) { const s = JSON.parse(fs.readFileSync(path.join(BF, 'split', `${sp}.json`), 'utf8')); for (const id of [...s.tune, ...s.hold]) pool.push([sp, id]); }
let rows = 0, bad = 0, n = 0; const out = [];
while (n < N && pool.length) {
  const [sp, id] = pool.splice(Math.floor(R() * pool.length), 1)[0], A = asOf(sp), G = A.game(id); if (!G) continue; n++;
  const start = G.at, startDay = A.etDay(start); let gr = 0, gb = 0, last = null;
  for (const t of [G.a, G.h]) for (const r of A.rows(t, G)) { gr++; const leak = r.at != null ? r.at >= start : !(r.date && Date.parse(r.date + 'T00:00:00Z') <= Date.parse(startDay + 'T00:00:00Z') - 86400000); if (leak || String(r.gameId) === String(id)) gb++; const d = r.at != null ? new Date(r.at).toISOString() : r.date; if (!last || d > last) last = d; }
  rows += gr; bad += gb; out.push(`${sp}_${id} start ${new Date(start).toISOString()} · ${gr} rows · newest ${last || '—'} · leaks ${gb}`);
}
console.log(out.join('\n')); console.log(`${n} games · ${rows} as-of rows · rows at or after the start: ${bad}`);
