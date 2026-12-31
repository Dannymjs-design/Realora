# Handover: the lab finds, the builder builds

Two Claudes work on Realora from here. They meet on GitHub only.

| | The LAB (the owner's PC) | The BUILDER (you) |
|---|---|---|
| Does | hunts, confirms, grades, saves BALLDONTLIE's data | everything in `real-predictor.user.js`: visual fixes, repairs, blanks, confirmed winners, releases |
| Branch | `claude/projection-lab` | your own, from `claude/projection-lab` |
| Writes | `tools/lab/`, `tools/replay/`, `docs/projection-lab/` | the script, `tests/`, HISTORY, CLAUDE.md, and `docs/projection-lab/handoff/BUILD.md` |
| Never touches | the script | `tools/lab/`, `tools/replay/` (above all held.js, held.json, `pending/`, score.js, split.json, frozen.json), LEDGER.md |

- **The lab's news** for you: `docs/projection-lab/handoff/NEWS.md` on `claude/projection-lab`. Fetch and read it when you start and before each section.
- **Your news** for the lab: `docs/projection-lab/handoff/BUILD.md` on your branch: branch, commit, what is ready to be graded, questions.
- The recorded games, Real's answers and BALLDONTLIE's are on the PC alone and never go to GitHub. So you can't grade: say in BUILD.md which commit is ready, and the lab prices it against 1.95.0 on real games and writes the answer in NEWS.md. Never write that a projection got better before that.

## Rules that bind both
CLAUDE.md's hard rules, and the owner's:
- **Nothing merges to main until the owner says "merge", for that section by name.** A merge installs in the owner's browser. This replaces "merging is automatic" in CLAUDE.md for this work.
- **Merged in sections**, each its own version with the whole suite run on it. Run tests on your own machine, not on GitHub's runners.
- Real is read-only, gentle; no new read of Real or ESPN to make a number better. No odds in any projection. No keys, no captured data in the repository. `@name` and `@namespace` never change.
- What Claude is told in readings stays as it is, words and numbers, unless the owner says yes (`v171_sx_guard`, `v1790_payload`, `v18453_last_ten`).
- "Our line" is left alone. The number from before the game stays beside the live one. Parts and sums add up; a 4th quarter leaves overtime out, a 2nd half has it.
- A last-resort number is marked as an estimate. No betting advice words. No em dash in words the owner reads. No keyboard shortcuts. The phone gets no slower.
- Every fix has a test that fails before it and passes after.
- One agent edits the script at a time.

## Section 1: visual fixes
Branch `claude/lab-visual`: four fixes done, each its own commit with checks in `tests/lab_visual_unit.js` (the number from before the game on the Projections tab; the biggest card never leads with a usual of 0.0; rough lines last; an Under row opens on Under). The lab's lead has looked at the first one's pictures only. **The last commit is UNFINISHED and unreviewed** (long dashes, one decimal side by side, words; one check wrong): read it before you keep any of it. The rest of the list with places and smallest fixes: `VISUAL.md` (line numbers are of 42d8054). Not looked at by anyone: a real game in play, the light theme.

## Section 2: repairs (faults, found by the lab)
1. **Hockey giveaways sink to nothing.** `HM_DROP` leaves the `gva` column out of the rows the main screen keeps, and `SxVrRw` reads a missing column as 0: 0.85 said with no games held, 0.27 after 20, while 0.83 to 0.88 come. With the column back and nothing else changed the squared miss falls 14.3% (z 3.7). Days already stored lack it, so they are read again or the rule is left out for gva until then. `yac` (football, `HM_DROP_FB`) and `disp` (soccer) are on the same lists: check them. Better still: a column that isn't there is never a 0.
2. **A starting pitcher is priced as a reliever, stat by stat.** `sxEUse` picks the starter's or the reliever's usual separately for each stat, so a starter who allowed few hits is pulled to a reliever's. Choose once a pitcher, by his outs. The lab's stand-in: `winners/repair_mlb_role.js`. On games never looked at: squared miss -0.9%, average miss -0.5%. That missed the mark for an improvement (z 2.6, 3 asked), so it goes in as a repair, not as a winner.
3. **Sums that don't add up**, about 890 cases: `BLANKS.md`. Baseball's extra innings are rightly left out of f5 + l4: check first.
4. **To be confirmed by the lab, don't start:** the chance on points + rebounds + assists + steals + blocks looks too sure of itself (95 said, 90 came).

## Section 3: every stat gets a number
`tests/lab_every_number_unit.js` (about 16 minutes on 2 processes) fails today: 9,504 blanks of 77,783. Causes with lines: `BLANKS.md`. Nearly 7,950 are the first, middle and last minutes of a game (`sxLd` refuses part `g`), about 1,040 esports players with little history. A last-resort number is made of real rates, marked, and first in line for the lab to grade. Causes 4 and 7 there may be the made-up games' and not the panel's: check first.

## Section 4: confirmed winners, a sport at a time
Won on this season's games and again on Oct to Dec 2025 (baseball: Jul 19 to Aug 25, 2026), which nobody had looked at. The mechanism is in `winners/<id>.js` (`collect`/`fit` learn, `apply` changes the number), what it learnt on all search games in `winners/<id>.par.json`. Carry the rule, not the file: the bench's `api.hist` is the games the panel already holds.

| Id | What | Fresh games, squared miss | What the script needs |
|---|---|---|---|
| break_fb_off4 | NFL targets, catches, receiving yards, carries, rushing yards (4 weights) | -2.4%, 239 games | the held rows of this season; nothing new |
| break_fb_solo_true | NFL solo tackles | -3.1%, 239 games | held rows, tonight's box, the other side's snaps. The replay miscounts some tacklers, so part of it may be flattered |
| break_fb_punt1 | NFL punts, by the margin after half-time (1 weight) | -1.6%, 235 games | score and clock |
| break_fb_catch3b_v2 | College catches and receiving yards (3 weights) | -2.3%, 145 games | both sides' last boxes, so only for a game the owner has opened; other rows stay as they are |
| break_nhl_season_sog | Skaters' shots: last season's games at weight 0.25 | -1.1%, 587 games | last season's log: a player's page has it, the main screen doesn't. Row and page must not disagree and no new read is allowed: write how you would solve it in BUILD.md before building |
| break_mlb_bat | Batters: one pull to the league's rate times at-bats, by games played | -0.6%, 499 games | his at-bats and games, rates as constants |

Each goes into Stat Explorer's numbers alone, before and live, page and main screen the same, and must not reach readings, the learner or grading. After each: tell the lab the commit, wait for its grade, then the next. The last test, on the games `held.js` guards, is the lab's, once, under a written rule.

Failed on the fresh games, don't build: `LEDGER.md` ("The bigger lab").

## Still being checked by the lab
NBA players (one joined idea, about -1.3% on the search), soccer shots and minutes, men's and women's college basketball, side scores in college, esports, UFC, golf, tennis. They come through NEWS.md.
