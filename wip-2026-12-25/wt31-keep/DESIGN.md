# Step 1 — the number before a game is kept, shown, graded; and what each reading keeps silently

Base: 1.84.52 (`bb9b746`). Worktree `r5/wt31-keep`. New names: `pg*` / `PG_*` (kept numbers), `ownNum` (our own number, asked from the
readings' side), `wn*` (the silent field). Nothing here is read by a reading, a price, a learner's correction, Claude, Edge or the 🔧 log.

## (a) The neutral block
- The player estimate's own maths — from `SX_EK` to `sxTsW` (`sxEk`, `sxEPos`, `sxEUse`, `sxEPhi`, `sxEOver`, `sxEMid`, `sxEAv`, `sxEVar`,
  `sxEBase`; `SX_VR…`, `sxVrS`, `sxVrPos`, `sxVrEw`, `sxVrAv`, `sxVrSide`, `sxVrOpp`, `sxVrMar`, `sxVrVol`, `sxVrOf`, `sxVrVa`; `SX_TS`, `sxTsHat`,
  `sxTsF`, `sxTsZ`, `sxTsO`, `sxTsW`) — stands between two marks ("shared: the player estimate" … "(end)"). Not one line of it moves or
  changes, so another step's change to it merges by itself. The guard's cut (`tests/_sx.js`) takes the explorer out and leaves this block in.
- What reads the panel's rows (`sxVrSrc` … `sxEst0`, `sxEst`) stays the explorer's. One neutral door asks it: `ownNum(sp, pid, key, gid)` →
  { v, s, n, k (why, a code), a (the plain average) } | null: no rows held, no rule, too few games. It asks nothing of Real.
- `sxVrWhy` also says its reason's own short code (`k`), next to its words.

## (b) What is kept, when
Row (one number that was on his screen before a start):
`pg:{sport}:{game}` = { v: 1, t: start, r: { "<who>|<stat>|<part>": [number, spread, whose, why, plain average, minute it was shown,
version, what it came to?] } }
- who: a player's id; `g` the game (its total, the home side's margin: one number whichever side's page or row says it); `t<id>` a side's
  own, `a<id>` what it allows, `b<id>` both sides of its games.
- part: `full`, `q1`, `h1`…; a stretch by the clock `q1.f6`. whose: `r` the reading's, `m` the model's, `e` ours.
- why: `out late st opp mar ts home` (sxVrWhy's), `few` (the league's usual, or under ten games), `last` (last season in it), '' nothing.
- plain average: all games of the season held that began before this one (the part's own for a part).
When: at a draw of a stat page whose strip shows a number for a game still to start (not "working it out…", not a chance without a number),
and of a main-screen row of such a game. The draw only notes it in this tab's memory; a timer writes it 3 s later, and leaving the tab at
once. The last one shown before the start stands: nothing is noted once the start has come.
Read back: per game, once until this tab or another writes it.

## What each screen shows
- Stat page (the strip's line 1, at its right, where "had 24.6" / "the reading had 24.6" stands): with a kept number "before the game
  24.6", in play (unless it is the number now) and at the final — also for our own estimate, which said nothing at the final. Nothing
  kept: today's page to the letter.
- Main screen: a row in play says "was 24.6" under "on track": with a kept number "before 24.6". At the final the same third small line,
  in the height the row has (62 px at 430). Nothing kept: as today. The word is the short one: the cell is 86 px wide, "before the game
  24.6" is about 118.
- 📈: one folded line "Our numbers before the game", from 10 graded: a small table by sport and stat (whole game; a part on its own row):
  how many, off by (average miss), high or low by, the plain average off by.

## (c) Grading
- Off the draw, at most once a minute, a few games a turn: for each kept game that began an hour ago or more, what each row came to, from
  rows the panel holds: the main screen's final box, its evening rows once that day is over, the game on screen's final box, the final a
  page has just drawn (the only one for a part), the final score for a total or a margin. A player who didn't play: `x`, no miss.
- Nothing is folded twice: a game's graded rows stay with it, and go into the sums only as the game is let go, three days after its start
  (sooner when the room is short, the oldest first). What never got a result is counted "not graded" by sport.
- Sums, one key `pg:sum`: { v: 1, s: { "sport|stat|part|whose|why": [n, error, squared, absolute, n with an average, our absolute on
  those, the average's absolute] }, ng: { sport: not graded }, dn: { sport: didn't play }, f: the last games folded }. 📈 and any later
  reader add the graded rows still held (`pgSums`).
- Room: 2,000 rows, 0.25 MB; `storeFam` "numbers before the game"; `storeRoom` / the trim know it (its games let go after Real's answers,
  never its sums).

## (d) The silent field, one a reading: `wn` beside `pred`
- `c`: Claude's own [away, home, home chance]; `m`: our model's; both before any mixing. `w`: whose the shown one is (0 Claude's, 1 the
  model's, between: the blend's weight). `d`: [the reading's total less Real's posted one, its margin less Real's] — the difference,
  never the number.
- `p`: a row a projected player number for which the main screen's rows give ours: [id, stat, Claude's, ours, the plain average].
- `k`: ids and flags: `o` listed out, `q` in doubt, `g` the likely goalies, `b` the likely quarterbacks, `n` [away, home] second night.
- At the review (or the final, once firm): signed sums in the sport's record, `L.wn`, pre-game and in play apart: total, margin (n,
  Claude's error and absolute, the model's), who wins (n, both Brier sums), players by stat (n, Claude / ours / average: error and
  absolute), the distance to the posted (n, sum, absolute). Through `learnInputs` / `learnInputsBack` like every other input, so a review
  counted late gives the same. Read by a later step; by no correction now.
- Backtest pack: `wn` = Claude's and the model's numbers, the weight, and the players' [stat, Claude's, ours, average, came]: no id, no
  name, no line — and not the distance to the posted, which next to a total would give the line away.
- `slimOld` lets it go once folded.

## What every test must prove (tests/vNEXT_keep_unit.js; wrong on the base, right here; plus guards)
1. (a) Explorer and main screen drawn on the same made-up evening: base and this build give the same markup, byte for byte, with nothing
   kept. The shared block stays when the explorer is cut out, names no read, write, price; `ownNum` gives the page's own number.
2. (b) A number on a page / in a row is written off the draw, once, the last before the start; a "working it out…" isn't; one drawn after
   the start isn't; after the rows change, page and row still say the kept one, in play and at the final; without a kept one, both as the
   base. Taps ask no more of the engine than before.
3. (b) No height more: the final's cell in the browser at 430 × 932.
4. (c) Each source grades right (box, evening rows, page's part, score); didn't play is no miss; sums equal hand-made ones; nothing counted
   twice with two tabs; three days → let go, "not graded" counted; 2,000 rows and 0.25 MB hold; the trims know the family; 📈's line from
   10, its numbers.
5. Guards: every request to Claude, every stored reading and learner record byte for byte but `wn`; no `pg:` or `wn` in withRefs,
   learnBlock, edge, note, the watch log.
6. (d) `wn` holds what askClaude had before mixing; the sums by hand; a missed review put back gives the same; slimmed after; the pack's row
   has no id, name or line.
Deciding run (RULE.md first): 200 finished tuning games through the page and the main screen; the record's sums equal the kit's own, to
the rounding.
