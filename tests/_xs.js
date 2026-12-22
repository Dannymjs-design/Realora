// tests/_xs.js — the script with 1.72.0 (XS)'s in-play margin spread off (marSpreadK 1 everywhere, a 2nd half's and a 4th quarter's margin
// back on 1.70.12's own prdRatio), for the older guards that hold a price to an earlier version's last digit: what moved the whole game's
// margin is that one factor, and with it off every other digit still stands (what the factor itself does is tests/v1720xs_unit.js's).
// A copy without the function (RP_FILE=<an older one>) comes back as it is.
const XS_LINE = '  function marSpreadK(sport, fLeft, ot = false) {';
const XS_PART = "const marW = !win || win.what === 'rest of the game' || (toEnd && !before);";
const XS_OWN = '  function marOwn(sport, r) {';
const noMarK = src => {
  if (!/function marSpreadK\(/.test(src)) return src;
  for (const l of [XS_LINE, XS_PART, XS_OWN]) if (src.split(l).length !== 2) throw new Error(`not written the way tests/_xs.js reads it: ${l.trim()}`);
  return src.replace(XS_LINE, `${XS_LINE} return 1;`).replace(XS_PART, "const marW = !win || win.what === 'rest of the game';").replace(XS_OWN, `${XS_OWN} return r;`);
};
/** …and with the review's fix round off as well: the overtime's way in (B-3: otRamp, from half-time on) back to 1.63.1's switch as the last
 *  quarter begins, and the likely range near level (B-7: LVL_NEAR, LVL_TAIL) back to the level end's own rule. What the two do is
 *  tests/v1720m2_unit.js's section 7 (7d, 7h). */
const RAMP_LINE = '  const otRamp = (f, sport) => {', TAIL_LINE = "    const LVL_TAIL = 0.2, LVL_NEAR = sport === 'nhl' ? 0 : HOOPS.has(sport) ? 6 : 8;";
const noOtRamp = src => {
  if (!src.includes(RAMP_LINE)) return src;
  for (const l of [RAMP_LINE, TAIL_LINE]) if (src.split(l).length !== 2) throw new Error(`not written the way tests/_xs.js reads it: ${l.trim()}`);
  return src.replace(RAMP_LINE, `${RAMP_LINE} return f <= OT_LATE ? 1 : 0;`).replace(TAIL_LINE, '    const LVL_TAIL = 9, LVL_NEAR = 0;');
};
module.exports = { noOtRamp, noMarK, XS_LINE, XS_PART, XS_OWN };
