# Step 5, honest chances: where it stands (paused Dec 25 2026, 3:45 PM Eastern)

S = /tmp/claude-0/s/146292039528/scratchpad. Task: S/r13/build/S5.md, rules: S/r13/build/BUILD.md. Branch `wt36-chance` (worktree S/r5/wt36-chance) = 1.84.52
(`bb9b746`) and one EMPTY commit "WIP: …". **The script is unchanged** (md5 22ddfd051899113d4f157065f0dea03a, 8,989,333 bytes, the same as S/r13/build/base18452.js).

## What stands, what doesn't
- Stands: the first measured spreads (below), the code read, the design. Tested: nothing, there is nothing to test yet.
- Half done: three measuring scripts are written but never got a place on the machine (stopped, no output): quarter points (`q_fit.py`), players' whole-game counts and points
  (`players.py`), players in play (`rest_spread_p.py`); also `dump.js` (the explorer's tables out of the script; `players.py` needs its `spreads.json`) and `whatif.js` (re-prices the older games
  with a table; only `node --check` has been run on it).
- Not begun: code, tests, HISTORY block, the save %, his own record through the chain, RULE.md. **THE DECIDING RUN HAS NOT BEEN MADE** (once only, after RULE.md).
- No game of HOLDOUT.json and none from Dec 24 on was opened (rows_side.js and rows_q.js count 0 held games).
- Already seen of the newer 30 %: its SPREADS for side counts (printed beside the older ones in the three .txt files) and the data worker's bands, which hold all tuning games together. Not seen: how
  any new price does there. `q_fit.py`, `players.py`, `rest_spread_p.py` write that part to `q_newer_*`, `players_newer_*`, `rest_p_newer_*`: do not open them before RULE.md stands. Choose from the
  "older" figures alone.

## Measured: a side's count, spread ÷ mean, before the game, OLDER 70 % of the tuning games (1 = the Poisson the panel uses now)
From S/r13/data/work/est/team-*.json (`python3 -I keep/pack_side.py nba wnba nhl nfl soccer mlb` → keep/pack_side.txt). One side / both sides added; (older games):
- NBA (262): reb .92/.91 · ast .93/.98 · threes .99/.99 · FG made .60/.66 · **FT made 2.16/2.69** · stl .95/1.10 · blk 1.05/1.12 · to .94/1.16 · oreb 1.32/1.28 · fouls .83/1.11
- WNBA (215): reb 1.02/1.03 · ast .97/1.13 · threes 1.15/1.38 · **FT made 2.02/2.31** · stl 1.12/1.09 · blk 1.10/1.19 · to .96/1.12 · oreb 1.30/1.23 · fouls .86/1.14
- NHL (329): **SOG 1.27/1.07 · hits 1.68/1.46 · blocks 1.47/1.24 · penalty minutes 5.87/9.97** (counted in twos: halve it)
- NFL (100): sacks 1.63/1.52 · interceptions 1.07/1.05 · rushing yards 20.6/16.6
- Soccer (749): shots on target 1.33/1.18 · cards .96/1.14 · **tackles 1.92/2.21 · shots 2.29/1.80**
- MLB (501): hits 1.49/1.44 · K 1.03/1.07 · HR 1.09/1.10 · walks 1.25/1.32 · steals 1.44/1.47
Colleges, off run3's rows at the start (`python3 -I keep/rest_spread.py nba wnba ncaam ncaaw nhl nfl ncaaf soccer` → keep/rest_spread.txt; each cell all / OLDER / newer): men's (44 older games) threes 1.26, ast
2.06, FT 1.93, reb 1.77, to 1.36; women's (40) threes 1.01, ast 2.57, FT 2.49, reb 1.79, to 1.32. So few games that one figure is ±.3: pull them to the NBA's / WNBA's. An idea, not chosen: (n × own + 60 × pro) ÷ (n + 60), n = sides.
Columns the packs lack (paint, fast break, second chance, off turnovers, tries; NFL first downs, penalties, QB hits; corners): `WORK=S/r13/data/work node keep/rows_side.js <sport>`, then `python3 -I keep/disp_side.py <sport…>`
→ keep/disp_side.txt (NBA 235 older games: paint 1.98, fast break 2.40, second chance 2.38, off turnovers 2.24; corners 1.21 on 13 games: too few).
They agree with the explorer's own table for a side (`SX_ET`), so that table can be the source, with small ones of our own for: both sides added, the colleges, NHL hits.
In play (rest_spread.txt): college reb / ast / to / threes and NHL hits fall towards 1 as the rest gets small (shape 1 + b × rest: hits b ≈ .033); FT, shots and SOG keep theirs to the end; NBA and WNBA reb / ast /
threes / to are right as they are (1).

## The base to beat (1.84.48, every tuning game together; `node keep/bands.js S/r13/data/out/<sport>.grade.json <sport>`), 80 and up, said → came
Before the game, side counts: NBA 87.5→84.6 · WNBA 87.9→86.2 · men's 91.3→86.1 · women's 89.8→82.0 · NHL 88.3→83.4 · soccer 89.0→82.5 · NFL 85.7→89.2 · college football 84.9→86.2. Worst families: free throws made (NBA
93.3→84.0, WNBA 92.8→82.6, men's 93.2→84.8, women's 91.7→79.8), women's ast 92.5→83.6, NHL hits 89.3→83.6, soccer shots 91.5→80.8. NBA props 86.1→83.2. In that grader "before the game" is `trackPick` at the kick-off stand-in, NOT
`propChance` / `teamStatChance`: the tracker's side counts need the new spread too, or the lead's scoring shows no change.

## The design (nothing of it is written)
1. One count function = today's `nbChance(m, ph, base, L, over, lump)` (ph ≤ 1: the Poisson, unchanged). Move `nbCdf` / `nbChance` (23381) up beside `poisChance` (21832), inside the block `teamstat_unit` lifts. Callers: `propChance` 13788,
   `countAlt` 13711, `teamStatChance` 21847, `checkTeamStats` 21952; `poisLine` 14338 becomes a one-line alias (v146_unit loads it). A push is no win on either side, as in play.
2. `cntPh(sport, labels, m, who)`, who = player / one side / both → spread ÷ mean; no sport or an unknown stat → 1. Players: `SX_VR`'s a + b·m (stats in `SX_VRX`: `SX_EK`'s a). Read through an accessor with a neutral name:
   v171_sx_engine_unit forbids `sx` / `SX_` inside genLines, fillAlts, trackPick0, liveBase and others.
3. Sport as a last optional argument (default `cur.sport`): tools/replay/run3.js calls `propChance(t, line, true, undefined, true)` and `teamStatChance(t, pick)`; `checkTeamStats(pred, T, sport)` with no default (teamstat_unit passes none).
4. `propChance` adds 0.69 to a whole-number projection for an Over; genLines asks it that way. Projections are means (HIS.md), so take it out; keep it only for a bare 1 / 0 on a yes / no market (`yesNoMk`; v1840b §8 pins 82 / 50 %).
   v138_unit 46–47 pins the +0.69 and v130_review 171–173 a projection of 0.
5. Points, yards, sums: with a range the width × `rangeFactor` (own rows carry it already, never twice); with none √(a·m + b·m²) instead of .35 × the projection. A quarter's points: the measured spread of `q_fit.py`, in baskets of 2.2
   (`SX_ELP`). The part row `tp` in genLines (~40257) has no market: pass one so the table can find the stat.
6. In play: `tPh = Math.max(tOut.phi, cntPh(…))` for side counts in trackPick0 (~26960). NOTHING sent to Claude may change: the four `trackPick(…, { noNote: true })` calls in run() (57170, 57176, 57191, 57193) give Claude its
   "~N% now", so they need an option of their own that keeps today's price (`noNote` alone also serves live0 and lcRows).
7. Nothing lowered twice: own lines priced the new way are filed under new keys in the learner (`genCalAdd` / `genCalShift` 17552) so the bands filled by the old prices don't lower them again; the same question for `calibrateScriptAlts` 14055 (`L.calibScript`).
8. Save %: since 1.84.49 every average on the page is already saves over shots (`sxAvG` 46293). What is left, read in the code and not yet run: our ESTIMATE of it. `sxEst0` hands `svp` to `sxEBase` 48844, which averages the games'
   percentages and then moves it by the minutes of his newest games; S/r13/lead/svp.js shows it. It wants saves ÷ shots and no minutes factor. `svp` is the explorer's only percentage stat; on the Stats page an NHL side's "Faceoffs won" and
   soccer's possession are averaged by game (`SX_PFT` 48240, it says so), and Real's box holds only the percentage there.

## Next three things
1. `S/r13/heavy.sh bash S/r13/build/wt36-chance/m/batch1.sh`, then `…/m/batch2.sh` (two at a time at most). Read q_fit_pro / q_fit_col / players_* / rest_p, choose the table on the older rows, check it with `whatif.js <sport> <table>`.
2. Write 1–5 into the script and commit; then 6 and 7, with the payload tests; then 8 (it stands alone and can go first).
3. RULE.md (md5, games, the one figure: said against came at 80 and up on the newer 30 %, side counts and quarter points together), one deciding run, his record before and after, tests, HISTORY, hand-back.

A fresh machine also needs S/r13/data (HOLDOUT.json, work/bf, work/est, out/*.json, w/) and tests' node_modules: none of it is in keep/. The scripts hold S and WORK as absolute paths. `rows_q.js` and `rows_side.js` rebuild the per-game rows (left out of
keep/ on purpose). The four `his_*.py` take the path of his learner file as their argument. HIS.md, beside this note, has the counts and percentages of his own record: it is NOT in keep/ and never goes into the repository.
