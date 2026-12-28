# Hand-off, Dec 28 2026: the owner's feedback batch, half built

Main is **1.84.63** and live. Nothing below is on main. The owner stopped here and wants another session to go on; that session has room for as many agents as it likes (their word: "They wont have any issues with limits"). **No Fable** ("you dont need to use fable").

This branch (`claude/awesome-hamilton-16jper`) is main plus `HANDOFF.md` and `wip-2026-12-28/`. **Neither goes to main.** Every package's commits are reachable from this branch by their ids (kept by merges that change no file), so `git fetch origin claude/awesome-hamilton-16jper` brings them all:

| package | commit | state |
|---|---|---|
| A1 saved lines: own copies, History, sync | `b76fe236a2` | built, tested (v240: 34 right), previews made. Needs a look at the joined build |
| A2 hold / watch / exit on a saved line | `ded1152135` | half: the rule block is in, a replay tool, first figures. No test, not looked at on screen |
| B main screen words, icons, a game stays in Stats, tappable header | `b10d5fece2` | all five parts in (v242: 21 right; parts 2, 4, 5 have few or no checks of their own). No notes, screens to be looked at |
| C live projections that swing | `52dde84722` | cause found, fix in, being measured. No test file yet (v243) |
| D1 supporting stats by stat and period, made / missed | `f1758b30d2` | data half begun: the table by stat, who an assist went to. Made / missed, minutes by period, tests (v244) missing |
| D2 averages at the top, supporting stats nearer the bars, a tapped bar's reason | none | only read, nothing written (v245) |
| E1 live team stats, "Not known", time left of the period | `9266a73f4f` | built, tested (v246: 174 right; the guard right) |
| E2 the 2-against-many question, more periods, First to score | none | only read; answer wanted by `notes/FROM_E1.md` (v247) |
| F no head-to-head: closest opponent; the H2H card | none | only read; an audit script (v248) |
| H far-off numbers reported, safer lines, later games' lines, golf | `86178123e2` | items 2, 3, 4 built; item 1 (the report) nearly: v249 has 2 of 31 wrong (4b, 4e, perhaps the test's own expectation after a text change) |
| G Edge's half of the sync | Edge repo, branch `claude/awesome-hamilton-16jper` | built. Its whole gate passed but for one type error, fixed since; the second run was cut off, so run `pnpm check` and the tests once more |

All seven commits pass `node --check`. Every line of the agents' work is unreviewed.

## Read first
1. `CLAUDE.md` (hard rules), then `wip-2026-12-28/FEEDBACK.md`: the owner's words, the spec. `BRIEF.md`: the rules each agent got (paths in it are of the old container: make new ones). `SYNC_CONTRACT.md`: what goes between the panel and Edge, final. `WORDS.md`: the wording drafts.
2. `wip-2026-12-28/tools/`: `tmerge.py ours base theirs out` joins the script's long lines (a line merge, then each conflict token by token); `ship.sh`, `suite.sh`, `copy.sh` (old paths inside); the agents' measuring scripts (`c/`, `a2/`, `f/`).

## What was decided
- The owner left four questions to our recommendation: safer lines on Claude's own picks get the measured spreads (H 2, yes); what Claude is told changes only after they have seen the exact words; main-screen lines past the first six games are read gently (H 3, yes: one at a time, 2 a minute, 20 more an evening); golf cards below the top 20 fixed (H 4, yes), baseball's two-way players wait for the season.
- **Wording for Claude (`WORDS.md`)**: they were shown items 1 to 6 word for word and asked "Should I ship wording changes 1 to 6?". The answer was "Ok continue and you dont need to use fable". It was taken as a yes and said back to them ("if you didn't mean that, just tell me"); they did not object. Ship 1 to 6 **last, as a version of its own**; 7 and 8 stay out.
- **Edge**: its half goes live only with their "Approved" in their own words. Open the pull request, never merge it. Realora's half may ship before: with an Edge that doesn't know the address it says so quietly (check that it does).
- CLAUDE.md's rule on what goes to Edge needs its new exception for saved pages (their words: "Sync saved items between desktop and mobile when I log in or open the saved section"): only the contract's fields, never a price, stake, chance, key or reading.

## What C found (Cam Spencer, 17.6 before the game, 12.2 a minute in): a bug
With steady inputs a player's number is smooth. The number from BEFORE the game was worked out afresh in play, and the news about teammates comes and goes with the day list (it holds each game's 3 newest notes only): 17.6 with one teammate noted out, 16.7 with no note, 13.9 with all active. So it jumped between them. The fix holds one number from before the game (`pgRec`, `sxFz`) and moves a live number only by a real amount or an event.
Figures on finished NBA games: accuracy the same at every eighth of the game; starters unchanged; bench players 4.57 before the game, 4.29 → 4.33 after an eighth, the same from the half on, and 0.38 → 0.10 of movement a minute in the first six minutes.
Open: the second change ("who comes off the bench isn't marked down for sitting", 5f72b38) says 10.0 points where 4.7 came for bench players who haven't come in yet (8.3 before it), partly because players who never played were counted. Measure it on those who did play (`tools/c/b1.js`), and take it out if it is worse. Also: v210 once showed one wrong (an NFL passer's 2nd half), then 29 right. Every other sport and the sides still to be walked.

## What A2 found (46 NBA games, 1,963 lines, both sides)
EXIT as drafted: right 84.5 in 100, 23.5 minutes of play before the end, 72 in 100 of the lost lines; taken back 0.2 times each. "First look under an even chance" is right 58 in 100. "Behind the pace" from three quarters on: 82.5. On the side that was the likelier one: also 84.5, 43 in 100 of the lost ones. NFL figures and college football (0 lines priced: why?) are open.

## The data they measured on
Finished games' feeds and boxes (NBA, NFL, college football, before Dec 24 2026) were in the old container only and are never put in the repository. Fetch again with `tools/replay/fetch.js` (signed out, GET only, few and slow); never a game of `tools/replay/held.json` nor one that began on or after Dec 24 2026.

## How to go on
1. `git fetch origin claude/awesome-hamilton-16jper`; make a worktree a package at its commit (`git worktree add --detach <dir> <commit>`), D2, E2 and F from main. Run the agents side by side (4 cores: `nice`, only near tests).
2. E2 before D1 and F where they touch the same rows; D1 and D2 share the page: join D1 first.
3. Join one package at a time on main's script, run its test and the guards (`v171_sx_guard`, `v172_sx_silent`, `v180_home_guard`, `v1790_payload`, `v220`, `look_unit`, `v1704`) after each. Look at each new thing on a phone (430 px) and a desktop.
4. Ship in small versions as parts are ready (E1, A1, B and H first; then C once its open point is settled; then the rest): `@version`, a block in `docs/HISTORY.md` with "Tests by version", CLAUDE.md's version and a short bullet. The whole suite after each merge.
5. Then the words (1 to 6), then Edge's pull request for their "Approved", then remove these leftovers.

## Waiting for games (unchanged)
Jan 5: the written rules in `tools/replay/pending/`; mid-January step 6; February p3b / step 8; one later look at NBA Jan 1 to Apr 12 2026 as a brake on 1.84.59; on the first live evening whether `/light` answers for a game that isn't on screen.
