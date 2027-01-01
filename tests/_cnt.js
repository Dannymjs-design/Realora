// 1.84.62's measured spreads of the panel's own counted lines taken out again (a Poisson, or 0.35 of the projection, as before), for the tests whose
// made-up combos and lines were laid out with the older chances: what the spreads do is tests/v237_spread_unit.js's. A script without them is left alone.
function noCnt(src) {
  if (!src.includes('  const CNT_VM = (() => {')) return src;
  const put = (a, b) => { if (!src.includes(a)) return; /* (1.99.0: a line of the game view, gone with it) */ if (src.split(a).length !== 2) throw new Error(`_cnt.js: not once: ${a}`); src = src.replace(a, () => b); };
  put('  const cntVar = (sport, market, m) => {', '  const cntVar = (sport, market, m) => { return null;');
  put('CNT_PART = { q: 2.8, h: 3 }', 'CNT_PART = { q: 0, h: 0 }');
  put('CNT_TEAM = { nhl: { sog: 1.24, hits: 1.65, blks: 1.5 }, soccer: { chance: 1.88, sot: 1.28, tkl: 1.82 } }', 'CNT_TEAM = {}');
  put("pts = !sd && fam === 'hoops' && market === 'Points';", "pts = false;");
  return src;
}
module.exports = { noCnt };
