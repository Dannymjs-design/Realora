# wt32-tier — where step 2 stands (Dec 25 2026, 20:40 UTC). Picked up again Sunday 8:01 PM Eastern.
S = /tmp/claude-0/s/146292039528/scratchpad · B = S/r13/build/wt32-tier · worktree S/r5/wt32-tier, branch wt32-tier. Every run through S/r13/heavy.sh, two at a time at most.

## Stands
- **Points 1, 2, 5: the port, commit `bfbd530`** (in the lead's join as `dc684e4`, 1.84.55). Script md5 7383c365…, 307 bytes less than 1.84.52. Margins equal to the frozen candidate's on all 300 men's and 243 women's
  tuning games with a model (`B/keep/prove.txt`, `bash B/w/prove.sh`), 1.84.52 against it in `B/keep/summary.txt`. `tests/v231_tier_unit.js` 53 checks, payload tests and guards 0 wrong.
- **v1800_unit in the join (two "P" checks wrong): not the port.** It is NBA and `noTier` takes the levels out. 1.84.53 asks a player's log with `?limit=40`, and `tools/preview/fixtures.js` gave a log only where
  a limit is asked (the plain path has none), so 1.79.0 got nothing and the new script ten games. The lead's edit there (`+q.get('limit') >= 200`) is the right place.

## WORSE since the port, found after the commit — the lead decides
**Women's college, the last third of a game** (77 tuning games rebuilt minute by minute, 1.84.52 against the port, each with its own pre-game numbers; `B/keep/cmp_tuning.txt`, `B/keep/p4live.txt`):
- the live margin misses by 4.92 → 5.19 points, +5.4 % [0.8, 10.4]. The frozen rule's clause d ("more than 5 % higher with its interval wholly above 0") would hold on these games with TODAY'S script.
- the scoring model's own figure 4.96 → 5.42, +9.4 % [3.6, 15.8] (what Claude is sent in play as "Right now … projected final").
- a lead of 15 or more at 67–80 % played: said 1.8 → 3.8 points too far for the leader; at 80–90 % 1.7 → 2.7; at 90–97 % 1.5 → 2.0.
- the winner's chance is better all the same (Brier .0085 → .0073); the middle third's margin no better (8.91 → 9.08, −6.9 to +11.2 %); the first third better (13.20 → 11.87, −20.1 to +1.2 %); before the start 15.76 → 12.63 (−30.2 to −8.0 %).
- Men's: nothing worse. First third 13.54 → 11.05, middle 9.05 → 8.14, last 4.74 → 4.56 (105 games).
- These games are before Dec 24, so by the rule they are a bug check, no verdict. The rule judges the FROZEN pair on 1.79.0's script, whose own check said "miss the same" (`S/r6/pair/P1.md`, last section). On Jan 5 run the
  frozen pair for the verdict and today's pair beside it: they may differ here.
- Why, as I read it, not proven: the give-back of a big lead (`GT_HOOPS.ncaaw` m .04, men's .08) and what each side's rest learns from the game (`ANCH.tot.ncaaw.rest.s` 200) were chosen while the margin before
  the game was too short; with the right one they push the leader too far. The model's figure (`mdlHoops`) has no give-back at all.
- HISTORY's "Left." bullet of 1.84.55 doesn't say it. A line for it: "In the last third of women's games the live margin misses a little more than before (4.92 → 5.19 points, 77 tuning games; a lead of 15+ is said about
  2 points further than before): the give-back of a big lead was measured round the old margin. To be measured again."

## Point 3 — looked at, nothing to change in the script; test written, NEVER RUN (commit `e988e6d`, "WIP")
- There is no standings margin for college (`HM_MT`: NBA, NHL, NFL, soccer). Before a college game the main screen's margin comes from a saved reading or the game's kept free look (`hmMdl` → `flModel`), the conferences
  from the look itself. So list row, picker, free look, main screen, side's page (game open or not) and the reading's stand-in all said one margin in 8 made-up states (`B/keep/screens.js`). With no look and no reading: no margin.
- The main screen draws no side rows for a college game ("tap one in Next up for its players"); left so.
- At 0-0 the tiles' model line reads up to 0.6 under it (`mdlHoops` never takes less than 2 % as played): there before the port.
- No conference named: 0 of 300 men's, 22 of 309 women's games have one such side. Then that side is its own games alone, no pull; the other as ever. Nothing named at all: the margin as before the port.
- **Next:** `node tests/v231_tier_screens_unit.js`, then with `RP_FILE=S/r13/build/base18452.js` (checks not marked "(guard)" must be wrong there); take its first line ("WIP") out; HISTORY lines; the "Tests by version" line.

## Point 4 — half done
Measured:
- In play: above.
- **The winner's chance before the start is now too timid** (`B/keep/widths.txt`): today's `MAR_W` was measured round worse margins. Same margin, today's widths against 1.79.0's: men's (300) Brier .1053 → .1004
  [−.0074, −.0021], log-loss .337 → .307; women's (243) .0586 → .0536 [−.0070, −.0025], .208 → .174. Said 80s: men's 85 came 94 (70 games), women's 86 came 96 (48). The numbers to fit again are c, q, d of
  `MAR_W.ncaam / ncaaw` (what isn't known of the sides before a game), not w and g. `MAR_W` is also wt35-lead's; settle who does it.
- The total: untouched (13.15 → 13.13 and 14.17 → 14.17).
Not measured yet:
- the parts' share of the margin (`PRD.c`: women's quarters .24 / .34 / .24 / .18, men's halves .56 / .44, and their spreads `sd.M`, `r.M`), the one-sided-game chance (`blowChance`, `BLOW_K` has none for the colleges
  because their margin was short: that reason is gone), `GT_HOOPS` on more games, the typical miss's margin, his own record's blend weight (`L.mix`).
- `B/keep/breaks.js` asks the script at the tip and at every break of finished games from public period scores (no feed): written, never run. Women's 2025-26 (1,441 games with a power-conference side) is there to fit
  on, 2026-27 to Dec 23 (230) to check on; men's 2026-27 (300). It refuses men's 2025-26 (January–April is shut) and anything from Dec 24. `--gt= --gtt= --ks=` try the three constants in place.
**Next, in this order:**
1. `node B/w/breaks.js ncaaw 2026 B/out/brk_w2026_base.json --file=S/r13/build/base18452.js`, the same with `--file=B/out/port.js`, then 2027 and `ncaam 2027`. Look at three games by hand first: it has never run.
2. Write RULE.md's second part before the check: candidates `GT_HOOPS.ncaaw.m` (one number), chosen on 2025-26 alone; deciding figure the live margin's miss after three quarters on 2026-27 to Dec 23, then the 77 rebuilt games.
   Tie it to `HOOPS_TIER`'s row: if a league's row comes out on Jan 5, its partner constant must go back with it.
3. Parts, one-sided chance, widths: print; change nothing the lead hasn't given to this step.
4. A HISTORY block, a test for each change, `node S/r13/size.js <script> <base>` (307 bytes in hand).

## Commands
- `bash B/w/arms.sh` (both arms minute by minute, about 90 s; results `B/out/run3_*`), then `python3 -I B/w/p4live.py` and
  `OUT=B/out/cmp BN=base CN=port node tools/replay/pending/margin_cmp.js ncaam,ncaaw` (B/out/cmp holds links to those results).
- `bash B/w/prove.sh` then `python3 -I B/w/summary.py` · `node B/w/reqdiff.js` (what moves in Claude's requests).
- Batch 3 of my wider tests was stopped before it began; the lead's whole suite on the join covers it.

## Lines for CLAUDE.md
- **College basketball's margin before a game (1.84.55)**: `HOOPS_TIER` / `hoopsTierDiff` / `hoopsPts`. A side's rating is its listed games' margins, each plus the level of the opponent's conference, pulled to its own conference's
  level by n / (n + 5); the margin is the whole difference and the home edge of 3; the total stays. Frozen Dec 24 (`tools/replay/pending/p1_RULE.md`): never tuned; a league that fails on Jan 5 loses its row, nothing else.
  Claude is sent its numbers and, in women's college, that the team totals hold the home edge (three places): HOME & ROAD SCORING's heading now goes by `hoopsPts`, not by `HOOPS_PRE[sport].pts` alone.
- `flSlim`'s college rows are five long (the opponent's conference last); a look kept by an older version has four and is read with no conference. `tools/replay/asof.js` hands the conference over for ncaam and ncaaw too.
- Tests: `tests/v231_tier_unit.js` reads the one line `const HOOPS_TIER = {…};`. Before a comparison with an older build take the levels out: `noTier(src)` in `tests/_v1790.js` (inside `V18435`).
