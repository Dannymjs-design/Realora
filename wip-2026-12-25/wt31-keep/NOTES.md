# Step 1 (S1.md): the number before a game, kept, shown and graded. Notes at the pause of Dec 25 2026, 3:40 PM Eastern

Branch `wt31-keep`, commit 8604fd9 (WIP), on 1.84.52 (bb9b746). NOT pushed. The same commit as a patch: `keep/wt31-keep-8604fd9.patch` (`git am -C1` on d3b430e, 1.84.52 on main, whose script is the same as bb9b746's).
main is on 1.84.53 (db42a8d) by now: merge it in first. The task and the rules are in `keep/S1.md` and `keep/BUILD.md`; the design in `keep/DESIGN.md` (where it differs from this note, this note holds).

## Stands and is tested (part a)
- The estimate's maths and tables (SX_EK … sxTsF) stand between two marks of their own, `==== shared: the player estimate` … `(end)`, inside the explorer's engine. Not one line of the code between them changed.
- `sxVrWhy` and `sxTsOld` also give a short code of why (`k`: out, late, st, opp, mar, ts, home). Nothing shows it yet.
- `ownNum(sp, pid, stat, gm)`, right after `hmEst`: the only name the readings' side needs → { key, v, s (its swing), n, k (`ownWhy`: also few, last), a (the plain average, `ownAvg`) } | null. stat: the explorer's key or Real's own label. It asks nothing of Real. Nothing calls it yet but the test.
- `tests/_sx.js` leaves the shared block in when it cuts the explorer out, and stubs `ownNum`.
- `tests/vNEXT_keep_unit.js`: section 1, 6 checks.

Run on this very script (md5 b1490aebda36ddbcfeeddc900366a326): vNEXT_keep_unit 6 checks 0 wrong (base: 5 wrong, the sixth is a guard; printed only, no file kept); v171_sx_guard_unit 154, v171_sx_engine_unit 102, v180_home_guard_unit 11, v185_sx_est_unit 47, none wrong (`keep/out/`).
NOT run yet on it: v187_est_unit, v225_season_num_unit, v217_tail_unit, v172_sx_silent_unit (they waited for a place when the pause came), look_unit, the five payload tests. Not shown yet either: the drawn explorer and main screen byte for byte the base's (only that the shared code is).

## Numbers so far, and the command of each (in the worktree)
- Bytes 8,989,333 → 8,991,368 (+2,035): `git show d3b430e:real-predictor.user.js | wc -c; wc -c real-predictor.user.js`. The rule wants the finished step at 0 or under.
- The shared block unchanged: `diff <(git show d3b430e:real-predictor.user.js | sed -n 48802,48948p) <(sed -n 48803,48949p real-predictor.user.js)` prints nothing.
- The test on both: `node tests/vNEXT_keep_unit.js`; `git show d3b430e:real-predictor.user.js > /tmp/b.js; RP_FILE=/tmp/b.js node tests/vNEXT_keep_unit.js`.
- What ownNum gives for each of Real's labels, five sports, made-up evenings: `node <keep>/t_own.js` from the worktree (null for some: hockey's goal, ast, +/-, gva, fo and the split times, soccer's goal, ast, chance, min; for every MLB label: why was not looked into, see 3 below).
- No finished game was measured. RULE.md isn't written; the 200-game run hasn't begun. No holdout game was opened.

## Half done, or only designed
- (b), (c): nothing in the script. `keep/pg_sketch.js` is the whole plan as code, NOT RUN: storage rows, when a number is taken, reading it back, grading, folding, the hooks.
- (d): design only (DESIGN.md): one new field `wn` on a reading, sums in a new `L.wn` through learnInputs / learnInputsBack / updateLearn, the pack without the difference to Real's posted numbers (it would give the line back), slimOld lets it go once folded; v171_sx_guard_unit leaves out and asserts exactly that field.

Decided on the way: a yes / no and a stretch by the clock aren't kept; a page's number doesn't depend on its filters (`sxEstQ`), so a filtered page keeps the same one; the kept words stand in `.nolog` (WL_OUT) so neither the watch log nor the odd-text check has them; on a row there is room for "before 24.6" only (86 px), the long form goes in its title; the last number shown before the listed start stands (S1.md; PLAN.md says the first); a final's ✓ / ✗ "leaned Over" still goes by the number worked out again: left so, to be said at hand-back.

## The next three
1. Merge main, run the ten tests above that haven't run, add the guard "nothing kept: page and rows byte for byte the base's" (`tests/_sx179.js` world({ src }) for pages, `tests/_hm_world.js` run(W, …, { src }) for rows, both builds).
2. Build (b) from the sketch, then (c): checks wrong on the base for each, pictures at 430 × 932 (`PV_W=430 PV_H=932 node tools/preview/build.js --only=sx-player-live,sx-player-final,home-live,home-results,home-table-live,record`: the scenarios need a kept number put into storage first), pins to move with a comment (v171_sx_engine_unit 7b, v180_home_guard_unit 1a / 2a / 2b, the storage tests).
3. RULE.md, then the deciding run: 200 finished tuning games (this season's before Dec 20 2026, not in HOLDOUT.json) drawn before their start on the main screen and some pages with the kit's rows as of that day, the clock moved past them, graded, `pg:sum` against sums made from `tools/replay/est`'s packs. On a fresh machine the packs are made again as `tools/replay/est/README.md` says. In it look at why ownNum was null for every MLB label. Then (d), HISTORY.md, the bytes.

Scripts: `snap.sh <name>` copies the worktree, `run.sh <name> <tests…>` runs tests on that copy one by one through heavy.sh (so the worktree can be changed meanwhile), `free.js` lists the names a stretch of the script uses and doesn't define, `patch/*.py` are the replacements already in the commit. Their paths are this machine's.
