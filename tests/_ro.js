// 1.84.60's pull of the score on a live card (football's tries and a hockey side's shots, a goalie's saves) taken out again, for the tests that
// compare a card in play with an older version or with the clock's own share: they still show that nothing ELSE changed. What the pull does is
// tests/v235_rest_unit.js's. A script without it is left alone.
function noRo(src) {
  if (!src.includes('  function gridPl(rec, game, box, bx, sport, B, player, k, mu) {')) return src;
  const put = (a, b) => { if (src.split(a).length !== 2) throw new Error(`_ro.js: not once: ${a}`); src = src.replace(a, () => b); };
  put('  function gridPl(rec, game, box, bx, sport, B, player, k, mu) {', '  function gridPl(rec, game, box, bx, sport, B, player, k, mu) { return [1, 1];');
  put('  function hkPl(rec, game, B, k, s) {', '  function hkPl(rec, game, B, k, s) { return [1, 1];');
  return src;
}
module.exports = { noRo };
