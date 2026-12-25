'use strict';
// The public games this step may use: regular-season finals of r6/pair/p3/work/espn, by day. A day of the shut windows (HOLDOUT.json: the NBA's
// Jan 1 – Jun 2026, the WNBA's Aug 1 – Sep 11 2025; everything from Dec 24 2026) is never opened: its file isn't read.
const fs = require('fs'), path = require('path'), W = '/tmp/claude-0/s/146292039528/scratchpad/r6/pair/p3/work/espn';
const shut = (lg, d) => d >= '2026-12-24' || (lg === 'nba' && d >= '2026-01-01' && d < '2026-08-01') || (lg === 'wnba' && d >= '2025-08-01' && d < '2026-01-01'); // (the WNBA's shut stretch runs to Sep 11 2025; its play-offs after it are left out too)
function load(lg) {
  const out = new Map(); let opened = 0, left = 0;
  for (const f of fs.readdirSync(path.join(W, lg)).sort()) {
    const d = f.slice(0, 10); if (shut(lg, d)) { left++; continue; } opened++;
    for (const e of JSON.parse(fs.readFileSync(path.join(W, lg, f)))) {
      if (e.st !== 'STATUS_FINAL' || e.stype !== 2) continue; const h = e.t.find(t => t.ha === 'home'), w = e.t.find(t => t.ha === 'away'); if (!h || !w || !(h.sc + w.sc > 100)) continue;
      const t = Date.parse(e.date); if (!(h.ls.length >= 4 && w.ls.length >= 4) || +h.id > 30 && lg === 'nba' || +w.id > 30 && lg === 'nba') continue;
      const s4 = a => a.slice(0, 4).reduce((x, y) => x + y, 0);
      out.set(e.id, { id: e.id, t, day: d, season: e.syear, H: +h.id, A: +w.id, hs: h.sc, as: w.sc, qh: h.ls.slice(0, 4), qa: w.ls.slice(0, 4), regH: s4(h.ls), regA: s4(w.ls), ot: Math.max(0, h.ls.length - 4), neu: !!e.neu, ab: `${w.ab}@${h.ab}`, note: e.note });
    }
  }
  const L = [...out.values()].sort((x, y) => x.t - y.t); L.opened = opened; L.left = left; return L;
}
module.exports = { load, shut };
if (require.main === module) for (const lg of ['nba', 'wnba']) { const L = load(lg), c = {}; for (const g of L) c[g.season] = (c[g.season] || 0) + 1; console.log(lg, L.length, 'games', JSON.stringify(c), 'days opened', L.opened, 'left shut', L.left, L[0].day, L[L.length - 1].day); }
