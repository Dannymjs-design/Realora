// The NBA's overtime counted once (the projection lab, H21; the owner's yes of Dec 30 2026) put back as it was, for the tests that hold an NBA game to an older version's last digit: they still show that
// nothing ELSE changed. What it does is tests/lab_ot_once_unit.js's. A script without it is left alone.
const ON = '  const HOOPS_OTIN = { nba: 0.66 };', OFF = '  const HOOPS_OTIN = {};';
module.exports = { noOti: src => { if (!src.includes('  const HOOPS_OTIN = {') || src.includes(OFF)) return src; if (src.split(ON).length !== 2) throw new Error(`not written the way tests/_oti.js reads it: ${ON.trim()}`); return src.replace(ON, () => OFF); } };
