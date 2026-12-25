// Football's own clock (when a game's points come, what the score does to each side late, the ball late, the drives' spread and the mix of
// the scoring plays) taken out again, for the tests that compare football's prices with an older version: they still show that nothing
// ELSE changed. The clock itself is checked in its own file (tests/football_clock_unit.js). A script without it is left alone.
function noFb(src) {
  if (!src.includes('  const GRID_CLK = {')) return src;
  const put = (a, b) => { const n = src.split(a).length - 1; if (n !== 1) throw new Error(`_fbc.js: ${n} × ${a.slice(0, 90)}`); src = src.replace(a, () => b); };
  src = src.replace(/  const GRID_CLK = \{[^\n]*\n/, '  const GRID_CLK = {};\n').replace(/  const GRID_ST = \{[^\n]*\n/, '  const GRID_ST = {};\n');
  if (src.includes('  const GRID_NEED = {')) src = src.replace(/  const GRID_NEED = \{[\s\S]*?\n  \};\n/, '  const GRID_NEED = {};\n'); // (the kinds of a side's scores late, by what the score asks for)
  put('nfl: [[7, 0.5125], [3, 0.4015], [6, 0.0525], [8, 0.0265], [2, 0.007]]', 'nfl: [[7, 0.58], [3, 0.38], [6, 0.02], [2, 0.02]]');
  put('EVENT_PTS.ncaaf = [[7, 0.672], [3, 0.26], [6, 0.039], [8, 0.0205], [2, 0.0085]];', 'EVENT_PTS.ncaaf = EVENT_PTS.nfl;');
  put('const GRID_Q = { ncaaf: { q: 0.34, x: 1 }, nfl: { q: .38, x: 1 } };', 'const GRID_Q = { ncaaf: { q: 0.3, x: 1 } };');
  return src;
}
module.exports = { noFb };
