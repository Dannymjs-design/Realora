// The NBA's lead that gives some of itself back, and its 4th quarter under a flat one, taken out again, for the tests that compare an NBA
// game in play with an older version: they still show that nothing ELSE changed. The two are checked in their own file
// (tests/lead_back_unit.js). A script without them is left alone.
function noLead(src) {
  if (!src.includes('  const LEAD_BACK = {')) return src;
  const put = (a, b) => { const n = src.split(a).length - 1; if (n !== 1) throw new Error(`_lead.js: ${n} × ${a}`); src = src.replace(a, () => b); };
  put('  const LEAD_BACK = { nba: 0.21 };', '  const LEAD_BACK = {};');
  put('  const Q4_SHORT = { nba: 0.007 };', '  const Q4_SHORT = {};');
  return src;
}
module.exports = { noLead };
