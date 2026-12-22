// 1.70.13 — the one anchored rate every live remainder goes through (anchRate / anchW / anchK / ANCH): the owner's shrink formula,
// (n × live + k × prior) / (n + k), and k = Infinity as 1.70.12 to the last digit.
//   node tests/v17013_core_unit.js   (RP_FILE=<another copy> runs it against that copy — 1.70.12 has none of these names: every check wrong)
const fs = require('fs'), path = require('path');
const { load, check, done } = require('./_script');
const SRC = fs.readFileSync(process.env.RP_FILE || path.join(__dirname, '..', 'real-predictor.user.js'), 'utf8');
const has = n => new RegExp(`(?:function\\*?|const|let|var)\\s+${n}\\b`).test(SRC);
const NAMES = ['anchRate', 'anchW', 'anchK', 'ANCH'];
const S = load(NAMES.filter(has), {}, { src: SRC });
const anchRate = S.anchRate || (() => NaN), anchW = S.anchW || (() => NaN), anchK = S.anchK || (() => NaN), ANCH = S.ANCH || {};
const near = (a, b, e = 1e-12) => Math.abs(a - b) <= e;
check('0 the four names are in the script', NAMES.every(has), NAMES.filter(n => !has(n)));

// 1 — the formula, with sum = n × the live rate
check('1a the owner\'s formula: (n × live + k × prior) / (n + k)', near(anchRate(2, 30, 10, 20), (30 + 20 * 2) / 30), anchRate(2, 30, 10, 20));
check('1b equal weights: halfway between the prior (2) and the live rate (3)', near(anchRate(2, 10 * 3, 10, 10), 2.5), anchRate(2, 30, 10, 10));
check('1c nothing banked over n = k: half the prior', anchRate(2, 0, 12, 12) === 1, anchRate(2, 0, 12, 12));

// 2 — k = Infinity, nothing seen, a bad input: the prior itself, exactly
for (const pr of [0, 0.37, 2.4583333333333335, 117.3]) {
  check(`2a k = Infinity is the prior to the last digit (${pr})`, anchRate(pr, 999, 50, Infinity) === pr, anchRate(pr, 999, 50, Infinity));
  check(`2b nothing seen yet is the prior (${pr})`, anchRate(pr, 5, 0, 30) === pr, anchRate(pr, 5, 0, 30));
}
check('2c a bad n, sum or k never moves the prior', anchRate(2, 5, -3, 30) === 2 && anchRate(2, NaN, 10, 30) === 2 && anchRate(2, 5, 10, NaN) === 2 && anchRate(2, 5, 10, undefined) === 2 && anchRate(2, 5, 10, 0) === 2 && anchRate(2, 5, 10, -8) === 2);
check('2d no prior: no made-up rate (a fallback is the caller\'s own, and labelled)', anchRate(undefined, 5, 10, 30) === undefined && Number.isNaN(anchRate(NaN, 5, 10, 30)) && anchRate(null, 5, 10, 30) === null);

// 3 — always between the prior and the live rate; a larger k nearer the prior, more seen nearer the live rate
{ let fine = true, why = '';
  for (let i = 0; i < 600 && fine; i++) {
    const pr = 0.1 + (i % 7), lv = 0.05 + ((i * 3) % 11), nn = 1 + (i % 13), k = 0.5 + (i % 17), r = anchRate(pr, lv * nn, nn, k), lo = Math.min(pr, lv), hi = Math.max(pr, lv);
    if (!(r >= lo - 1e-12 && r <= hi + 1e-12)) { fine = false; why = `outside: ${[pr, lv, nn, k, r]}`; }
    if (Math.abs(anchRate(pr, lv * nn, nn, k * 2) - pr) > Math.abs(r - pr) + 1e-12) { fine = false; why = `k: ${[pr, lv, nn, k]}`; }
    if (Math.abs(anchRate(pr, lv * nn * 2, nn * 2, k) - lv) > Math.abs(r - lv) + 1e-12) { fine = false; why = `n: ${[pr, lv, nn, k]}`; }
  }
  check('3 bounded and monotone', fine, why || undefined); }

// 4 — the weight tonight's play gets
check('4a anchW = n / (n + k); 0 with no live weight', anchW(10, 30) === 0.25 && anchW(10, Infinity) === 0 && anchW(0, 30) === 0 && anchW(10, NaN) === 0 && anchW(10, 0) === 0, [anchW(10, 30), anchW(10, Infinity)]);
check('4b anchRate = prior + weight × (live − prior)', near(anchRate(2, 30, 10, 30), 2 + anchW(10, 30) * (3 - 2)));

// 5 — the table: three families; nothing listed = Infinity; a number or a { v, e } pair
check('5a ANCH has its three families', ['tot', 'team', 'prop'].every(f => ANCH[f] && typeof ANCH[f] === 'object'), Object.keys(ANCH));
check('5b a family, sport or stat not listed is Infinity', anchK('prop', 'no-such-sport', 'pts') === Infinity && anchK('nope', 'nba', 'pts') === Infinity && anchK('team', 'no-such-sport', 'sog', 'v') === Infinity);
{ const P = ANCH.prop || {}, was = P.zz; P.zz = { a: 24, b: { v: 30, e: 150 }, c: 0, d: -4, e: 'x', f: Infinity };
  check('5c a number, a { v, e } pair, and anything else Infinity', anchK('prop', 'zz', 'a') === 24 && anchK('prop', 'zz', 'b', 'v') === 30 && anchK('prop', 'zz', 'b', 'e') === 150 && anchK('prop', 'zz', 'b', 'q') === Infinity && anchK('prop', 'zz', 'b') === Infinity && anchK('prop', 'zz', 'c') === Infinity && anchK('prop', 'zz', 'd') === Infinity && anchK('prop', 'zz', 'e') === Infinity && anchK('prop', 'zz', 'f') === Infinity,
    [anchK('prop', 'zz', 'a'), anchK('prop', 'zz', 'b', 'v'), anchK('prop', 'zz', 'b', 'e')]);
  if (was === undefined) delete P.zz; else P.zz = was; }
done();
