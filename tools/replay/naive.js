// The NAIVE pre-game prior — ev/run.js's neutralPrior, kept as a baseline for the sports the script has no model of its own (NHL,
// NFL, college football) and as the fallback anywhere the script's model gives none. Labelled `how: 'naive'` in every output.
// Each side's points for and against a game (the free look's rows: us / them from "x-y" and the outcome, as schedScore reads them),
// this season's finished games before the start (as-of rows — never the season feed or standings); a side with none this season takes
// last season's. Total = (A for + H against)/2 + (H for + A against)/2; margin (home − away) = (H for + A against)/2 − (A for + H against)/2
// + a home edge (NHL 0.15, NFL / college football 1.5, else 2.5 — ev's figures). → { a, h, n: [games a, games h] } or null.
'use strict';
const HOME = { nhl: 0.15, nfl: 1.5, ncaaf: 1.5 };
const usThem = r => { const m = /^(\d+)-(\d+)$/.exec(String(r.sc || '')); if (!m) return null; const x = +m[1], y = +m[2], us = r.o === 'W' ? Math.max(x, y) : r.o === 'L' ? Math.min(x, y) : x; return [us, x + y - us]; };
function sideOf(rows, season) {
  const pick = s => rows.filter(r => +r.s === +s).map(usThem).filter(Boolean);
  let L = pick(season); if (!L.length) L = pick(season - 1); if (!L.length) return null;
  return { f: L.reduce((a, x) => a + x[0], 0) / L.length, ag: L.reduce((a, x) => a + x[1], 0) / L.length, n: L.length };
}
/** sport, game { s (season) }, rows { a: [...], h: [...] } (as-of rows of each side) → { a, h, n } or null */
function naivePrior(sport, game, rows) {
  const a = sideOf(rows.a || [], game.s), h = sideOf(rows.h || [], game.s); if (!a || !h) return null;
  const home = HOME[sport] != null ? HOME[sport] : 2.5, T = (a.f + h.ag) / 2 + (h.f + a.ag) / 2, m = (h.f + a.ag) / 2 - (a.f + h.ag) / 2 + home;
  return { a: (T - m) / 2, h: (T + m) / 2, n: [a.n, h.n] };
}
module.exports = { naivePrior, prior: naivePrior };
