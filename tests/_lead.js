// The NBA's lead that gives some of itself back, and its 4th quarter under a flat one, taken out again, for the tests that compare an NBA
// game in play with an older version: they still show that nothing ELSE changed. The two are checked in their own file
// (tests/v234_lead_back_unit.js). A script without them is left alone.
function noLead(src) {
  if (!src.includes('  const LEAD_BACK = {') || src.includes('  const LEAD_BACK = {};')) return src; // (none in it, or out already)
  const put = (a, b) => { const n = src.split(a).length - 1; if (n !== 1) throw new Error(`_lead.js: ${n} × ${a}`); src = src.replace(a, () => b); };
  put('  const LEAD_BACK = { nba: 0.21 };', '  const LEAD_BACK = {};');
  put('  const Q4_SHORT = { nba: 0.007 };', '  const Q4_SHORT = {};');
  return src;
}
/** …and back in again, for tests/v234_lead_payload_unit.js, which takes its script through _v1790.js's V18435. */
const backLead = src => src.replace('  const LEAD_BACK = {};', '  const LEAD_BACK = { nba: 0.21 };').replace('  const Q4_SHORT = {};', '  const Q4_SHORT = { nba: 0.007 };');
module.exports = { noLead, backLead };
