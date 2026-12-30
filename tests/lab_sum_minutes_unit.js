// The projection lab, Dec 30 2026 — a basketball sum in play is its parts. A player not in the box yet has each number worked out apart (sxNbOf's hk), and the minutes the
// one-sided 4th's cut goes by were those of whichever number was worked out first: with points made on 19.5 minutes and rebounds on 20.5, the rebounds alone were cut and the
// same rebounds inside points + rebounds + assists were not (women's college: 53 looks in 295 games). Now they are the points' minutes, whichever is asked.
//   node tests/lab_sum_minutes_unit.js        RP_FILE=<another copy of the script> shows it failing on an older one
const { load, check, done } = require('./_script'), S = load(['sxNbOf', 'sxNbRest', 'sxStatBy'], {}, process.env.RP_FILE ? { file: process.env.RP_FILE } : {});
const K = ['pts', 'reb', 'ast'], M = { pts: 12, reb: 6, ast: 3 };
/** A page of a player's, late in a game with `apart` between the sides; vol: the minutes each number was made with. */
const page = (sp, vol, apart) => { const sel = { sp, id: '1', tid: '9', pos: 'G', k: 'p', n: 'A Player' }, o = { f: 0.75, el: 30, left: 10, per: 4, sc: [40, 40 + apart], m: 0, use: {}, side: {}, x: null }, B = S.sxNbOf(sel, {}, { o, hk: 'pts' });
  for (const k of K) B.r.set(k, { m: M[k], h: 0, s: S.sxStatBy(sp, 'p', null, k, 'G'), lg: 0, R: null, e: { v: M[k], mu: M[k], s: M[k] / 2, n: 10, nw: 1, vk: 'min', vol: vol[k] } }); return B; };
const rest = (B, k) => S.sxNbRest(B, k, M[k], B.r.get(k));
for (const [nm, vol] of [['points under 20 minutes, rebounds over', { pts: 19.5, reb: 20.5, ast: 19.5 }], ['points over, the others under', { pts: 20.5, reb: 19.5, ast: 19.5 }], ['all the same', { pts: 24, reb: 24, ast: 24 }]]) for (const apart of [3, 30]) {
  const one = page('ncaaw', vol, apart), sum = K.reduce((t, k) => t + rest(one, k), 0), parts = K.reduce((t, k) => t + rest(page('ncaaw', vol, apart), k), 0), back = page('ncaaw', vol, apart), rev = [...K].reverse().reduce((t, k) => t + rest(back, k), 0);
  check(`${nm}, ${apart} apart: there is something to come`, sum > 0 && Number.isFinite(sum), true);
  check(`${nm}, ${apart} apart: together ${sum.toFixed(3)}, each alone ${parts.toFixed(3)}`, Math.abs(sum - parts) < 1e-9, true);
  check(`${nm}, ${apart} apart: asked the other way round ${rev.toFixed(3)}`, Math.abs(sum - rev) < 1e-9, true);
}
{ const v = { pts: 24, reb: 24, ast: 24 }, a = rest(page('ncaaw', v, 3), 'reb'), b = rest(page('ncaaw', v, 30), 'reb'); check(`a one-sided 4th still takes from a regular (${a.toFixed(2)} → ${b.toFixed(2)})`, b < 0.6 * a, true); }
done();
