// tests/_xs.js — the script with 1.70.13 (XS)'s in-play margin spread off (marSpreadK 1 everywhere, a 2nd half's and a 4th quarter's margin
// back on 1.70.12's own prdRatio), for the older guards that hold a price to an earlier version's last digit: what moved the whole game's
// margin is that one factor, and with it off every other digit still stands (what the factor itself does is tests/v17013xs_unit.js's).
// A copy without the function (RP_FILE=<an older one>) comes back as it is.
const XS_LINE = '  function marSpreadK(sport, fLeft, ot = false) {';
const XS_PART = "const marW = !win || win.what === 'rest of the game' || (toEnd && !before);";
const XS_OWN = '  function marOwn(sport, r) {';
const noMarK = src => {
  if (!/function marSpreadK\(/.test(src)) return src;
  for (const l of [XS_LINE, XS_PART, XS_OWN]) if (src.split(l).length !== 2) throw new Error(`not written the way tests/_xs.js reads it: ${l.trim()}`);
  return src.replace(XS_LINE, `${XS_LINE} return 1;`).replace(XS_PART, "const marW = !win || win.what === 'rest of the game';").replace(XS_OWN, `${XS_OWN} return r;`);
};
module.exports = { noMarK, XS_LINE, XS_PART, XS_OWN };
