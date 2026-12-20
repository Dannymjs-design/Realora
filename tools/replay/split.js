// The fixed split (PLAN.md): per sport, the chosen finals (bf/games/<sport>/_chosen.json) minus seasonType 'offseason', sorted by start
// (then id): the oldest 70% (ceil) TUNE, the newest 30% HOLD. A pure function of _chosen.json — files still arriving change nothing; a game
// whose feed / stats file is missing, or a 0-0 with no plays, is dropped at run time (run2.js counts it), never here.
// Also bf/split/today.json: today's recorded games (WORK/ev/games) — the watch log's two (ev/watchlog.json) TUNE, the rest HOLD.
// usage: node split.js [sport,…]
'use strict';
const fs = require('fs'), path = require('path');
const WORK = require('./work').work(), BF = path.join(WORK, 'bf');
const SPORTS = ['nba', 'nhl', 'ncaam', 'ncaaw', 'nfl', 'ncaaf', 'soccer'];
function splitOf(chosen) {
  const L = chosen.filter(g => g && g.st !== 'offseason' && g.id != null && Number.isFinite(Date.parse(g.at)))
    .sort((x, y) => Date.parse(x.at) - Date.parse(y.at) || String(x.id).localeCompare(String(y.id)));
  const nT = Math.ceil(L.length * 0.7);
  return { tune: L.slice(0, nT).map(g => g.id), hold: L.slice(nT).map(g => g.id), cut: L[nT] ? L[nT].at : null, lastTune: L[nT - 1] ? L[nT - 1].at : null, dropped: chosen.length - L.length };
}
module.exports = { splitOf, SPORTS };
if (require.main === module) {
  const only = (process.argv[2] || SPORTS.join(',')).split(',');
  fs.mkdirSync(path.join(BF, 'split'), { recursive: true });
  for (const s of only) {
    const f = path.join(BF, 'games', s, '_chosen.json'); if (!fs.existsSync(f)) { console.log(`${s}: no _chosen.json`); continue; }
    const sp = splitOf(JSON.parse(fs.readFileSync(f, 'utf8')));
    fs.writeFileSync(path.join(BF, 'split', `${s}.json`), JSON.stringify({ tune: sp.tune, hold: sp.hold }));
    console.log(`${s.padEnd(7)} tune ${String(sp.tune.length).padStart(4)} · hold ${String(sp.hold.length).padStart(4)} · dropped ${sp.dropped} (offseason) · last tune ${sp.lastTune} · first hold ${sp.cut}`);
  }
  // today's recorded games
  const GD = path.join(WORK, 'ev', 'games'); let wl = {}; try { wl = JSON.parse(fs.readFileSync(path.join(WORK, 'ev', 'watchlog.json'), 'utf8')); } catch { /* none */ }
  if (fs.existsSync(GD)) {
    const t = { tune: [], hold: [] };
    for (const f of fs.readdirSync(GD).filter(f => f.endsWith('.json'))) { const k = f.replace(/\.json$/, ''); (wl[k] ? t.tune : t.hold).push(k); }
    fs.writeFileSync(path.join(BF, 'split', 'today.json'), JSON.stringify(t));
    console.log(`today   tune ${t.tune.length} (the watch log's: ${t.tune.join(', ')}) · hold ${t.hold.length}`);
  }
}
