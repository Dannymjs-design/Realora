// The projection lab's confirmed ideas (1.103.0 and on), taken out again, for the tests that compare a number with an older version's: they still show that nothing ELSE changed. Each idea is checked in tests/lab_winners_unit.js. A script without them is left alone.
// Each of them asks for its stats in one table: an empty one, and there is no such rule.
const OFF = [["const SX_FB4 = { w: [", "of: { tgt: 'tgt', rec: 'tgt', reyds: 'tgt', car: 'car', ruyds: 'car' }", 'of: {}']];
function noWin(src) { for (const [mark, a, b] of OFF) { if (!src.includes(mark)) continue; const n = src.split(a).length - 1; if (!n) continue; /* (out already) */ if (n !== 1) throw new Error(`_win.js: ${n} × ${a}`); src = src.replace(a, () => b); } return src; }
module.exports = { noWin };
