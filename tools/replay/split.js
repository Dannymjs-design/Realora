// The fixed split (PLAN.md): per sport, the chosen finals (bf/games/<sport>/_chosen.json) minus seasonType 'offseason', sorted by start
// (then id): the oldest 70% (ceil) TUNE, the newest 30% HOLD. A pure function of _chosen.json — files still arriving change nothing; a game
// whose feed / stats file is missing, or a 0-0 with no plays, is dropped at run time (run2.js counts it), never here.
// Also bf/split/today.json: today's recorded games (WORK/ev/games) — the watch log's two (ev/watchlog.json) TUNE, the rest HOLD.
// A holdout's own folder (1.79.0): BF=<folder> node split.js --all-hold [--from=YYYY-MM-DD] [--to=YYYY-MM-DD] → { tune: [], hold: every chosen final },
// with --from / --to only those of these Eastern days (the rest under `left`: in no set — a day fetched for the priors alone), today.json
// neither read nor written.
// A shut game (held.js) is in no set, unless --rule=<file> names a written rule that covers it.
// usage: node split.js [sport,…] [--all-hold] [--from=] [--to=] [--rule=<file>]
'use strict';
const fs = require('fs'), path = require('path');
const W = require('./work'), BF = W.bf(), WORK = process.env.BF && !process.env.WORK ? null : W.work();
const OPT = Object.fromEntries(process.argv.slice(2).filter(a => a.startsWith('--')).map(a => { const m = /^--([^=]+)=?(.*)$/.exec(a); return [m[1], m[2]]; })), POS = process.argv.slice(2).filter(a => !a.startsWith('--'));
const etDay = at => new Date(Date.parse(at) - 5 * 3600000).toISOString().slice(0, 10); // (an Eastern day, as asof.js reads one)
/** All a folder holds as HOLD (of the days asked): no TUNE. */
function allHold(chosen, from, to) {
  const L = chosen.filter(g => g && g.st !== 'offseason' && g.id != null && Number.isFinite(Date.parse(g.at))).sort((x, y) => Date.parse(x.at) - Date.parse(y.at) || String(x.id).localeCompare(String(y.id)));
  const inR = g => (!from || etDay(g.at) >= from) && (!to || etDay(g.at) <= to), H = L.filter(inR);
  return { tune: [], hold: H.map(g => g.id), left: L.filter(g => !inR(g)).map(g => g.id), first: H.length ? H[0].at : null, last: H.length ? H[H.length - 1].at : null };
}
const SPORTS = ['nba', 'nhl', 'ncaam', 'ncaaw', 'nfl', 'ncaaf', 'soccer'];
function splitOf(chosen) {
  const L = chosen.filter(g => g && g.st !== 'offseason' && g.id != null && Number.isFinite(Date.parse(g.at)))
    .sort((x, y) => Date.parse(x.at) - Date.parse(y.at) || String(x.id).localeCompare(String(y.id)));
  const nT = Math.ceil(L.length * 0.7);
  return { tune: L.slice(0, nT).map(g => g.id), hold: L.slice(nT).map(g => g.id), cut: L[nT] ? L[nT].at : null, lastTune: L[nT - 1] ? L[nT - 1].at : null, dropped: chosen.length - L.length };
}
module.exports = { splitOf, allHold, SPORTS };
if (require.main === module) {
  const HELD = require('./held').here().check(), openOf = (s, f) => HELD.open(s, JSON.parse(fs.readFileSync(f, 'utf8')), { get: g => ({ id: g && g.id, at: g && g.at }), many: true }), only = (POS[0] || SPORTS.join(',')).split(','), day = /^\d{4}-\d{2}-\d{2}$/, hold = 'all-hold' in OPT;
  for (const k of ['from', 'to']) if (k in OPT && (!hold || !day.test(OPT[k]))) { console.error(`split.js: --${k}=YYYY-MM-DD goes with --all-hold`); process.exit(2); }
  if (hold && path.resolve(BF) === path.join(WORK || '', 'bf') && fs.existsSync(path.join(BF, 'split')) && !('force' in OPT)) { console.error(`split.js: --all-hold on ${BF}, which has a TUNE / HOLD split already — a holdout has a folder of its own: BF=<folder> (--force does it anyway)`); process.exit(2); }
  fs.mkdirSync(path.join(BF, 'split'), { recursive: true });
  for (const s of only) {
    const f = path.join(BF, 'games', s, '_chosen.json'); if (!fs.existsSync(f)) { console.log(`${s}: no _chosen.json`); continue; }
    if (hold) {
      const sp = allHold(openOf(s, f), OPT.from, OPT.to); fs.writeFileSync(path.join(BF, 'split', `${s}.json`), JSON.stringify({ tune: [], hold: sp.hold, left: sp.left }));
      console.log(`${s.padEnd(7)} tune 0 · hold ${String(sp.hold.length).padStart(4)}${sp.left.length ? ` · left out ${sp.left.length} (other days)` : ''} · ${sp.first || '—'} … ${sp.last || '—'}`); continue;
    }
    const sp = splitOf(openOf(s, f));
    fs.writeFileSync(path.join(BF, 'split', `${s}.json`), JSON.stringify({ tune: sp.tune, hold: sp.hold }));
    console.log(`${s.padEnd(7)} tune ${String(sp.tune.length).padStart(4)} · hold ${String(sp.hold.length).padStart(4)} · dropped ${sp.dropped} (offseason) · last tune ${sp.lastTune} · first hold ${sp.cut}`);
  }
  if (HELD.nothing()) { console.error('split.js: every game asked for is shut (held.js)'); process.exit(2); }
  // today's recorded games
  if (hold || !WORK || path.resolve(BF) !== path.join(WORK, 'bf')) process.exit(0); // (today.json is WORK/bf's own)
  const GD = path.join(WORK, 'ev', 'games'); let wl = {}; try { wl = JSON.parse(fs.readFileSync(path.join(WORK, 'ev', 'watchlog.json'), 'utf8')); } catch { /* none */ }
  if (fs.existsSync(GD)) {
    const t = { tune: [], hold: [] };
    for (const f of fs.readdirSync(GD).filter(f => f.endsWith('.json'))) { const k = f.replace(/\.json$/, ''); (wl[k] ? t.tune : t.hold).push(k); }
    fs.writeFileSync(path.join(BF, 'split', 'today.json'), JSON.stringify(t));
    console.log(`today   tune ${t.tune.length} (the watch log's: ${t.tune.join(', ')}) · hold ${t.hold.length}`);
  }
}
