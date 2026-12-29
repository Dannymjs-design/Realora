// (1.86.2) What the insight and the questions tell Claude about an opponent: with another side picked, "X allow 113.8" names the side the number is of (the owner, Dec 29 2026: "Do all six").
// Run: node tests/v257_insight_side_unit.js  (RP_FILE=<1.86.1>: check 1 fails)
const J = JSON.stringify, X = require('./_sx179'), { T, world, man, side, done } = X;
(async () => {
  const w = await world({ names: ['sxOpps', 'sxVsSet', 'sxInCur', 'sxInRow', 'sxOppKey', 'setM(a, b) { sxMatch = a; sxOppBadge = b; }'] });
  w.S.setM(() => ({ st: 'ok', all: [] }), () => ({ row: { them: '113.8', themW: '14th most', themRank: 14, label: 'Opponent points per game' } })); // (the made-up season has no ranks of Real's)
  const row = (r, o) => { const c = w.S.sxInCur(r.m), F = c && c.F; if (!F || !F.opp) return null; F.oppK = c.hd.opp; const t = w.S.sxInRow(F); return { t, k: (/(\S+) (?:allow|make|have)(?: allowed)? [\d.,]+[^:]*: \S+/.exec(t) || [])[1], v: F.opp.v, nx: c.hd.opp }; };
  const P = man('nba', 'C'); await w.open(P, { stat: 'pts', win: 'l10' }); const L = w.S.sxOpps(P, { sea: 'both', yr: 1 }).filter(x => !x.next);
  await T('1 another side picked: the number has that side\'s name, never the next opponent\'s', async () => { let n = 0; const bad = []; for (const o of L.slice(0, 6)) { await w.open(P, { stat: 'pts', win: 'l10' }); w.S.sxVsSet(w.S.view.sx, String(o.tid)); const r = await w.settle(), x = row(r); if (!x) continue; n++; if (x.k !== o.key || x.k === x.nx) bad.push([o.key, x]); } return [n > 0 && !bad.length, J([n, bad.slice(0, 2)])]; });
  await T('2 (guard) nobody picked: the next opponent\'s number under its name, as before', async () => { const r = await w.open(P, { stat: 'pts', win: 'l10' }), x = row(await w.settle()); return [!!x && x.k === x.nx, J(x)]; });
  done();
})();
