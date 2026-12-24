// tools/replay/work.js — where the replay tools find their data. Real's captured answers (the backfill: day lists, feeds, final boxes,
// schedules; the recorded live slate) never go in this repository — it is public, and the script updates itself from it. They live in a
// folder of your own, named by the WORK environment variable: WORK/bf (fetch.js's backfill and split.js's split), WORK/snaps and
// WORK/ev (a recorded live slate, for check_recon.js and run2.js --today), WORK/res (run2.js's results by default). BF, when set, names
// the backfill itself (else WORK/bf).
'use strict';
const path = require('path'), REPO = path.resolve(__dirname, '..', '..');
/** A folder for the data, resolved — refused (the process stops) when it is the repository or inside it. */
function outside(name, dir) {
  const W = path.resolve(dir), rel = path.relative(REPO, W);
  if (!rel || (!rel.startsWith('..') && !path.isAbsolute(rel))) { console.error(`tools/replay: ${name} (${W}) is the repository or inside it — captured answers never go in the repository; give a folder outside it.`); process.exit(2); }
  return W;
}
function work() {
  const w = process.env.WORK;
  if (!w) { console.error('tools/replay: set WORK to the folder that holds the backfill (WORK/bf …) — e.g. WORK=/path/to/replay-data node tools/replay/run2.js …. Captured answers stay outside the repository.'); process.exit(2); }
  return outside('WORK', w);
}
const bf = () => (process.env.BF ? outside('BF', process.env.BF) : path.join(work(), 'bf')); // (BF: the backfill somewhere else — a fresh holdout's own folder)
module.exports = { work, bf, outside };
