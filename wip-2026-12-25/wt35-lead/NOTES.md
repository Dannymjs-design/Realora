# Step 4 (NBA in play: a lead gives some back; the 4th quarter): where it stands, Dec 25 2026, 3:40 PM Eastern
`S` = /tmp/claude-0/s/146292039528/scratchpad. Task: `S/r13/build/S4.md`, rules: `S/r13/build/BUILD.md`.
Branch `wt35-lead` (worktree `S/r5/wt35-lead`), commit 602ad9d "WIP: …", on 1.84.52 (bb9b746). NOT pushed. Script md5 7674534f36fd5c21d55b6213839b01f4, 9,088,940 bytes as sent, 19 under the base.

**THE DECIDING RUN HAS NOT BEEN MADE.** It is made once, on a frozen script, after the tests. `RULE.md` is written; its candidate line still says @@MD5@@.

## In the branch
- `LEAD_BACK` / `leadBack` / `leadRest` (beside `gtHoops`): 0.21 × √(share of regulation left) × the lead comes off the live margin, half a side; whole to 4:00 left, gone at 2:00; the total never moves.
  In `liveBase` (after garbage time; off in overtime, level ends, settled games, readings made under 4:48), in `hoopsModel`'s step in play (what Claude is told) and in `mdlHoops` (the tiles' model line).
  A reading made in play: lead now − √k × the lead at its moment (k = its time still to play over its time then): nothing at its own moment.
- `Q4_SHORT` / `q4Left`: the NBA's 4th quarter 24.3 % of regulation, not 25; in `liveBase`'s `kS`; total only, half a side; gone by 4:00 left.
- The one-sided game's chance (`blowChance`'s "from here", `hbBlowHtml`) stays round the old margin: `liveBase` returns `gb`, the points given back, and both add it on again.
- Comments shortened to pay for it: `HOOPS_PRE`, `GL_LEARN`'s, `GT_HOOPS`' (docs/HISTORY.md holds what went).
- Tests: `tests/lead_back_unit.js`, `tests/lead_back_payload_unit.js`; `tests/_lead.js` (`noLead(src)`) and `load(…, { noLead: 1 })`: the script with both constants out, for comparisons with older versions.

## Tested, and on what
- `lead_back_unit.js` 19 checks, 0 wrong; on the base 10 wrong, 9 guards. `lead_back_payload_unit.js` 9 checks, 0 wrong: in an NBA game in play only the named numbers move, never a word; the WNBA, both
  colleges and a reading before the game byte for byte. No test reads a text I shortened (`keep/queue/textpins.js`: 0 lost; 76 patterns it could not judge).
- After those runs ONE condition changed (`!late` in the `kS` line, so a reading made in the last 4:48 is untouched) and one case was added to the check on late readings. Neither test has been run since; the
  script parses. The rehearsal below is of the build before both that and the shortened comments (md5 6b2dec93…).

## Half done
- None of the older unit tests has been run on it (my place in the queue never came). The 197 that touch it: `keep/tests_to_run.txt`, the likeliest first. Pins WILL move: where a test compares an NBA game in
  play with an older version, load the new script with `noLead`; where it pins a number, move it with a comment. `v1840b_payload_unit` and `v1790_payload_unit` need `noLead(SRC)` for the NBA in play.
- No block in docs/HISTORY.md and no "Tests by version" line. `keep/calm.py` (needs `marks.js <new script> marks_new.json` first) and `keep/example.js` were written and never run.
- `LEAD_BACK`'s comment says "1.3–2.7 points … home and away sides alike": that is REPORT.md 3.1's, with another pre-game number. With this script's points on 2023-24 it is +1.2 / +1.4 / +1.3, home sides ahead
  −0.2 / +0.5 / +1.1, away sides +2.8 / +2.5 / +1.6 (the points hold no home edge). Put the deciding run's own figures there; nothing but the comment then changes, so do it BEFORE freezing, without them, or
  show that the code is the same.
- The parts on the Projections tab (`partRows`) do not follow the lead: left to step 3a ("the Final stands, the parts are shared out from it"). If 3a isn't merged with this, they miss the Final by up to 2–3 points.

## Measured (scripts and outputs in `m/`, copies in `keep/` and `keep/out/`; run from `m/`)
| what | games | figure | command |
|---|---|---|---|
| share of a lead that comes back, after 1 / half / after 3 | NBA 2023-24, 1,216 | .174 [.095 .244] / .140 [.094 .186] / .108 [.083 .134]; with the home edge .187 / .147 / .112 | `python3 -I fit.py > fit_2024.txt` |
| one figure × √(time left) | same | .2074, with the home edge .2166 → **0.21**; as good as a free power | `python3 -I form.py > form_2024.txt` |
| "lead" or "lead over what was expected" | same | the second 0.013 of a point better [−.024 −.003] with the margin as it is, worse once the margin's width is free (loss 3571.6 / 3564.6) → "lead" | form.py, `form2.py > form2_2024.txt` |
| a reading made in play: √k or "gained since" | same | √k −.024 / −.018 / −.048 better where the reading gives nothing back, equal where it does | form2.py |
| the shape between the breaks | 394 rebuilt games, 2026-27 to Dec 19 | inside the range at every mark down to 4:00 left, under it after (faded there on purpose); miss lower at every mark from 45 to 3 left | `node marks.js <base> marks_base.json; python3 -I marks.py marks_base.json 0.21` |
| widths round the new centre | 2023-24 | RMSE 13.05 / 11.00 / 7.96, said 12.98 / 11.02 / 8.09 → `MAR_W` stays | rehearsal |
| rehearsal, on the season it was FITTED on (no proof) | 2023-24 | margin's miss 8.608 → 8.466 (−1.65 %); who wins at 80+: said 91.8 came 89.5 → said 91.1 came 90.9 | pubrun.js, pubscore.py: `keep/out/rehearsal_2023-24.txt` |
| 4th quarter under a flat one | 4 seasons | +1.94 / +1.58 / +2.46 / +2.35, every range over zero, close games too; share .2437 / .2431 / .2413 / .2429 | `python3 -I q4.py > q4.txt` |
| its constant, fitted on 2,944 older games | 2023-24 to Dec 31 2025 | .2430; on 2026-27 (453) the total's miss −0.3 / −1.1 / −3.0 % | `q4b.py`, `q4c.py` |
| the WNBA | 2025 to Jul 31 (167), 2026 (322) | its own .193 on 2026: −1.18 % [−2.40 +.06]: touches zero → unchanged | `wnba.py`, `wnba2.py` |
| colleges | 105 men's, 77 women's tuning games | the side ahead stands 2–5 points too LITTLE ahead to the half → nothing changed | `college.py` |
| the one-sided game's chance round the new margin | the 394 | Brier −.0002 [−.0018 +.0013]: no gain → left where it was | `node blow.js > blow.txt` |

Seen already of the later seasons, so not blind: the 4th quarter's figures (all four), the 394 rebuilt games of 2026-27, and the data worker's and the lead's own check of the idea with other pre-game numbers
(−1.4 / −1.5 / −1.9 %). The lead's term with this script's own pre-game margin has been scored on no later public game. No game of HOLDOUT.json and none from Dec 24 on was opened (`m/games.js`).

## The next three things
1. Tests: `lead_back_unit`, `lead_back_payload_unit`, then `keep/tests_to_run.txt`, all through `S/r13/heavy.sh`, two at a time (`keep/queue/tests.sh <out folder> - <test…>` prints one line each). Move the pins,
   fix the comment above. Then freeze: copy the script to `candidate.js`, write its md5 into `RULE.md`.
2. The deciding run, once (about 10 s a run; needs only the two scripts and `pub_nba.json`: `xz -dk keep/pub_nba.json.xz`; base = `git show bb9b746:real-predictor.user.js`; `REPO=<checkout of this branch>` for keep/pubrun.js):
   `node pubrun.js <base> pub_nba.json later_base.json --seasons=2025,2026,2027 --to=2026-12-19`, the same with candidate.js → `later_new.json` (2,143 games), `python3 -I pubscore.py later_base.json later_new.json > decide.txt`:
   its first figure decides. For the 4th quarter's own figure the pair again with `--seasons=2027 --to=2026-12-23` (453) and `--seasons=2025,2026`. Then, printed only: `--margin` (home edge in), the 38 newest
   (`--from=2026-12-20 --to=2026-12-23 --seasons=2027`), calm.py. Never refit after it.
3. HISTORY block and its "Tests by version" line (label NEXT), example.js for the before / after, commit, hand back as BUILD.md says. Then the lead's own run on Jan 1 – Apr 12 2026 (the shut days are one line, `shut`, in games.js; prior.js makes the pre-game numbers).

On a fresh machine: this branch, `keep/` and `RULE.md` are enough for 1 and 2. The other measurements need `S/r6/pair/p3/work` (the public finals by day, feat_*.json) and `S/r13/data/work/bf` (the backfill). `pub_nba.json.xz` is public finals with this
script's own pre-game numbers, nothing of Real's; it is data, not for the repository.
To say in the hand-back: the explorer's projection of a side in a game in play follows the tile; SCORING MODEL's "how:" sentence to Claude does not name the give-back (no wording was approved).
