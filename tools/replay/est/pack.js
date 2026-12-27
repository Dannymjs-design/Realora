// tools/replay/est/pack.js <sport> — (1.83.4) fetch.js's answers → WORK/est/pack-<sport>.json: every player's finished games, oldest first, with each number
// the stat explorer has for him, read by the script's own functions (sxGameOf, sxStatsAll, sxValP). An answer that came back full is left out: it is cut.
//   WORK=/path/outside node tools/replay/est/pack.js nba
'use strict';
const fs = require('fs'), path = require('path'), zlib = require('zlib'), DIR = path.join(require('../work').work(), 'est'), { load } = require('../../../tests/_script');
const sp = process.argv[2], S = load(['sxGameOf', 'sxValP', 'sxStatsAll']), seen = new Set(), P = {}, SL = {}, HELD = require('../held').here().check(); let cut = 0, n = 0, open = 0, shut = 0;
for (const x of fs.readFileSync(path.join(DIR, 'index.jsonl'), 'utf8').split('\n').filter(Boolean).map(l => JSON.parse(l))) {
  if (x.st !== 200 || !x.p.startsWith(`/explore/sport/${sp}/`)) continue; if (x.rows >= +/limit=(\d+)/.exec(x.p)[1]) { cut++; continue; }
  for (const r of JSON.parse(zlib.gunzipSync(fs.readFileSync(path.join(DIR, 'data', x.f)))).playerBoxScores) {
    const k = `${r.gameId}|${r.playerId}`; if (seen.has(k)) continue; seen.add(k); if (HELD.no(sp, { id: r.gameId, day: r.day })) { shut++; continue; } if (r.gameStatus !== 'final') { open++; continue; } r.gameResultLabel = r.gameResultLabel || '';
    const g = S.sxGameOf(r, sp, r.playerId), pos = r.position || ''; if (!g || g.dnp) continue; const v = {};
    for (const s of SL[pos] ||= S.sxStatsAll(sp, 'p', null, pos).filter(z => z.kind === 'n')) { let y = null; try { y = S.sxValP(s, sp, g); } catch { y = null; } if (y != null) v[s.key] = +y; }
    (P[r.playerId] ||= []).push({ t: g.t, d: r.day, m: +g.mins || 0, pos, v }); n++;
  }
}
for (const k in P) P[k].sort((a, b) => a.t - b.t); fs.writeFileSync(path.join(DIR, `pack-${sp}.json`), JSON.stringify(P)); console.log(`${sp}: ${Object.keys(P).length} players, ${n} games; ${cut} answers cut, ${open} games not over${shut ? `, ${shut} rows of shut games left out (held.js)` : ''}`);
