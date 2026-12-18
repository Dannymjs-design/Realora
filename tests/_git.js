// tests/_git.js — an earlier version of a file, from git, for the tests that compare the script with one of its older versions
// (git show <commit>). 1.70.0: those tests used to pass a comparison as "skipped" whenever its commit wasn't in the checkout. A cloud
// session's checkout is a shallow clone, so every such comparison ran only on GitHub's CI (actions/checkout, fetch-depth: 0) — and when
// 1.68.0 (h) and 1.69.0 changed what four of them compare, CI failed them while every local run passed. Now:
//   - in a shallow clone, a commit it can't read FAILS the test, with how to get the history (node tests/run_all.js fetches it first);
//   - in a whole clone, a commit that isn't there is one no branch holds (a pull request's own commit, squashed away): that comparison
//     can never run — the test says so on a line of its own (NO_HISTORY), which run_all lists at the end, never a silent pass.
const path = require('path'), { execFileSync } = require('child_process');
const ROOT = path.join(__dirname, '..');
const git = args => execFileSync('git', args, { cwd: ROOT, encoding: 'utf8', maxBuffer: 64 << 20, stdio: ['ignore', 'pipe', 'ignore'] });
/** The file as it was at ref, or null. */
const gitShow = (ref, file = 'real-predictor.user.js') => { try { return git(['show', `${ref}:${file}`]); } catch { return null; } };
let shallow0 = null;
const isShallow = () => (shallow0 ??= (() => { try { return git(['rev-parse', '--is-shallow-repository']).trim() === 'true'; } catch { return false; } })());
const NO_HISTORY = 'NO HISTORY:';
/** The check of a comparison whose commit couldn't be read: a failure in a shallow clone, else a NO_HISTORY line (and a check that
 *  holds — there is nothing it could compare with). what: the comparison, in the test's own words. */
const noHistory = (check, ref, what) => {
  if (isShallow()) check(`${what}: ${ref} isn't in this checkout — a shallow clone. Fetch the history (git fetch --unshallow; node tests/run_all.js does it) and run again`, false, ref);
  else { console.log(`${NO_HISTORY} ${ref} — ${what}: no branch holds this commit, so this comparison cannot run`); check(`${what}: ${ref} is on no branch of this repository — the comparison cannot run (run_all lists it)`, true); }
};
module.exports = { gitShow, isShallow, noHistory, NO_HISTORY };
