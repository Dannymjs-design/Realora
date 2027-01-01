// 1.84.63's further look back (2,000 rows an answer, cut answers none of the evening's windows, soccer's three days and its own room), taken out
// again for the tests that compare the main screen's numbers with an older version: both then hold as many games. The look back itself is
// checked in tests/v225_home_rows_unit.js. A script without it is left alone.
function noFar(src) {
  if (!src.includes('HM_CAP_SOC = ')) return src;
  const put = (re, b) => { const n = (src.match(new RegExp(re.source, 'g')) || []).length; if (n !== 1) throw new Error(`_far.js: ${n} × ${re.source.slice(0, 80)}`); src = src.replace(re, () => b); };
  put(/const HM_CAP = 2\.4e6, HM_CAP_SP = 480e3, HM_CAP_SOC = 1\.25e6/, 'const HM_CAP = 1.3e6, HM_CAP_SP = 480e3, HM_CAP_SOC = 480e3');
  put(/HM_LIM = 2000, HM_CUTS = 6/, 'HM_LIM = 1000, HM_CUTS = 0');
  put(/Math\.min\(sp === 'soccer' \? 3 : 7/, "Math.min(sp === 'soccer' ? 7 : 7");
  return src;
}
module.exports = { noFar: src => require('./_win').noWin(noFar(src)) }; // (1.103.0: the projection lab's own rules out too)
