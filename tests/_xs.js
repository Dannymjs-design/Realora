// tests/_xs.js — the script with 1.79.0 (XS)'s in-play margin spread off (marSpreadK 1 everywhere, a 2nd half's and a 4th quarter's margin
// back on 1.70.12's own prdRatio), for the older guards that hold a price to an earlier version's last digit: what moved the whole game's
// margin is that one factor, and with it off every other digit still stands (what the factor itself does is tests/v1790xs_unit.js's).
// A copy without the function (RP_FILE=<an older one>) comes back as it is.
const XS_LINE = '  function marSpreadK(sport, fLeft, ot = false) {';
const XS_PART = "const marW = !win || win.what === 'rest of the game' || (toEnd && !before);";
const XS_OWN = '  function marOwn(sport, r) {';
// (the remaster) Basketball's own widths from the tip on — the margin's, the total's and a side's (marCome, totSpreadK), and the leagues' own
// averages (TYPICAL_TOTAL: the WNBA, men's college) — go off with it: what they do is tests/hoops_width_unit.js's.
const HW = [['  function marSpreadK(sport, fLeft, ot = false, who = null, pre = false) {', ' return 1;'], ['  function totSpreadK(sport, which, fLeft, ot = false, who = null, pre = false) {', ' return 1;'], ['  function ownK(sport, which, r, pre = false) {', ' return r;']];
const HW_LV = [['nba: 228, wnba: 174, ncaam: 150,', 'nba: 228, wnba: 165, ncaam: 145,'], ['wnba: { r: 0.97 * 165 / 174,', 'wnba: { r: 0.97,'], ['ncaam: { r: 1.14 * 145 / 150,', 'ncaam: { r: 1.14,']];
/** 1.79.0's own factor back in its place (the period picks' ratios, in play alone), the rest of the remaster's widths out: what
 *  tests/v1790xs_unit.js checks is where that factor is read, whatever its figures. */
const XS_WAS = `
    if (pre) return 1;
    const M = HOOPS.has(sport) && PRD[sport] ? PRD[sport].r.M : null, L = +fLeft;
    if (!M || ot || !(L > 0) || !(L < 1)) return 1;
    const h2 = +M.H2, q4 = +M.Q4 > 0 ? +M.Q4 : h2, secs = L * REG_PERIODS[sport] * PERIOD_MIN[sport] * 60;
    const r = L >= 0.5 ? h2 : L <= 0.25 ? q4 : q4 + ((h2 - q4) * (L - 0.25)) / 0.25, late = Math.max(0, Math.min(1, (secs - MAR_FADE[1]) / (MAR_FADE[0] - MAR_FADE[1])));
    return Math.min(marOwn(sport, 1 + (r - 1) * late), 1 / Math.sqrt(L));`;
const xsAsWas = src => { if (!src.includes('  const MAR_W = {')) return src; let s = noHoopsW(noNhlT(src)); for (const [a, b] of [[`${HW[0][0]} return 1;`, `${HW[0][0]} { ${XS_WAS} }`], [`${HW[2][0]} return r;`, `${HW[2][0]} if (which !== 'mar') return r;`]]) { if (s.split(a).length !== 2) throw new Error(`not written the way tests/_xs.js reads it: ${a.trim()}`); s = s.replace(a, () => b); } return s; };
const noHoopsW = src => {
  if (!src.includes('  const MAR_W = {')) return src;
  for (const [l, x] of [...HW.map(([l, r]) => [l, l + r]), ...HW_LV]) { if (HW_LV.some(z => z[0] === l) && !src.includes(l) && src.includes(x)) continue; if (src.split(l).length !== 2) throw new Error(`not written the way tests/_xs.js reads it: ${l.trim()}`); src = src.replace(l, () => x); }
  return src;
};
// (the remaster) Hockey's totals spread as they do (nhlTight in the state walk: tests/nhl_width_unit.js) go off with it too.
const NT_LINE = '  function nhlTight(J) {';
const noNhlT = src => { if (!src.includes('  const NHL_TIGHT = ')) return src; if (src.split(NT_LINE).length !== 2) throw new Error(`not written the way tests/_xs.js reads it: ${NT_LINE.trim()}`); return src.replace(NT_LINE, `${NT_LINE} return J;`); };
const noMarK = src0 => {
  const src = noNhlT(src0);
  if (!/function marSpreadK\(/.test(src)) return src;
  if (src.includes('  const MAR_W = {')) { if (src.split(XS_PART).length !== 2) throw new Error(`not written the way tests/_xs.js reads it: ${XS_PART}`); return noHoopsW(src).replace(XS_PART, "const marW = !win || win.what === 'rest of the game';"); }
  for (const l of [XS_LINE, XS_PART, XS_OWN]) if (src.split(l).length !== 2) throw new Error(`not written the way tests/_xs.js reads it: ${l.trim()}`);
  return src.replace(XS_LINE, `${XS_LINE} return 1;`).replace(XS_PART, "const marW = !win || win.what === 'rest of the game';").replace(XS_OWN, `${XS_OWN} return r;`);
};
/** …and with the review's fix round off as well: the overtime's way in (B-3: otRamp, from half-time on) back to 1.63.1's switch as the last
 *  quarter begins, and the likely range near level (B-7: LVL_NEAR, LVL_TAIL) back to the level end's own rule. What the two do is
 *  tests/v1790m2_unit.js's section 7 (7d, 7h). */
const RAMP_LINE = '  const otRamp = (f, sport) => {', TAIL_LINE = "    const LVL_TAIL = 0.2, LVL_NEAR = sport === 'nhl' ? 0 : HOOPS.has(sport) ? 6 : 8;";
const noOtRamp = src => {
  if (!src.includes(RAMP_LINE)) return src;
  for (const l of [RAMP_LINE, TAIL_LINE]) if (src.split(l).length !== 2) throw new Error(`not written the way tests/_xs.js reads it: ${l.trim()}`);
  return src.replace(RAMP_LINE, `${RAMP_LINE} return f <= OT_LATE ? 1 : 0;`).replace(TAIL_LINE, '    const LVL_TAIL = 9, LVL_NEAR = 0;');
};
module.exports = { noOtRamp, noMarK, noHoopsW, noNhlT, xsAsWas, XS_LINE, XS_PART, XS_OWN };
