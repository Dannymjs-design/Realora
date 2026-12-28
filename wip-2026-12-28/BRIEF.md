# Shared brief for every agent on this batch (Dec 27-28 2026)

The owner tested Realora and its Stat Explorer (🔍) and sent `FEEDBACK.md` (this folder; read all of it once, his words are the spec). You own ONE package, named in your task. Build it, don't only report.

## Where
- Your own git worktree is given in your task (detached at main = 1.84.63, node_modules linked). Work only there. Never touch /home/user/Realora, other agents' worktrees, `git stash`, branches, or push anything. No pull requests.
- The product is one file, `real-predictor.user.js` (9 MB, 64,000 lines, some lines very long). Never read it whole: `grep -n`, then `sed -n 'a,bp' | cut -c1-1500`. CLAUDE.md is the rules and the map of names (READ its hard rules first, then grep it for your area); `docs/HISTORY.md` has each feature's why (grep the feature before changing it).
- Preview pictures: `node tools/preview/build.js --only=<view> --phone|--desktop --out=<your folder>` (`--list` for names; needs PUPPETEER_EXECUTABLE_PATH=/opt/pw-browsers/chromium). Look at your own screens (Read the png) at 430 px phone and desktop before you say it is done.

## Rules that don't bend
- Real is GET only, gently: no new polling. A new read of Real only on his tap or behind an existing gate (say each one, how many GETs and when, in NOTES). No odds, prices, "value", edge in money. Never `@name`, `@namespace`, storage keys, DOM ids renamed. No keyboard shortcuts. No price of Real's anywhere.
- Nothing sent to Claude (Anthropic) changes in words or numbers unless your task says so: `v1790_payload_unit`, `v171_sx_guard_unit` and `v220_three_numbers_unit` must stay right.
- The explorer never feeds projections, readings, prompts, learners, grading (`v171_sx_guard_unit`, `v172_sx_silent_unit`, `v180_home_guard_unit` say what names what).
- Never open a finished game that started on or after Dec 24 2026 for measuring; the held list is `tools/replay/held.json` (`tools/replay/held.js`). No captured answers of Real, nothing private in the repository. Real's public API may be looked at signed out, GET only, few requests, a generic client name, nothing of the user's in any request.
- Colours: green to red is a chance alone, blue is tappable/chosen, amber needs his eye, a red dot is a live game. Whole points in basketball and football text, halves for goals and runs. Plain words, short sentences, no long dashes, no jargon, they/them for a player only where the panel already does ("their").
- Nothing on a phone under 12 px, taps 40 px, no sideways overflow, nothing cut off. The panel must not jump when something arrives.

## How to build so that ten packages can be joined
- Put new code in new small functions in one block of your own (a header comment of at most 4 lines), and touch existing long lines with the smallest possible insert (one call). Don't reformat, rename or move code that isn't yours. Don't bump `@version`, don't edit CLAUDE.md or docs/HISTORY.md.
- Keep it lean: short comments (what and why in one line), no quotes of the owner longer than a few words, reuse the helpers there are.
- Reproduce each reported problem FIRST with a check that fails on the script as it is, find the cause, then fix it for every sport and stat it applies to, not only the example.
- One new test file `tests/<number given>_unit.js` on `tests/_script.js` / `tests/_sx179.js` / `tests/_live_sum_world.js` / `tests/_hm_world.js` as fits. Checks that fail before and pass after. Where an older test pins something the owner now asked to change, move the pin with a short comment "(feedback batch, Dec 27 2026: ...)"; never weaken or delete a check to get green.
- Run `node --check`, your tests, and the unit files near your change (grep the tests for the names you touched). Don't run the whole suite: the machine has 4 cores and about ten agents. Prefix heavy runs with `nice -n 10`, one at a time, foreground, no sleeps over 5 minutes.
- Commit in your worktree (several small commits are fine). Commit message ends with:
  Co-Authored-By: Claude Opus 5.6 <noreply@anthropic.com>
  Claude-Session: https://claude.ai/code/session_01QpndCQJDHvRMxFUNvLrRmU

## What you hand back
Write `NOTES.md` in the folder given (not in the worktree), and answer with its contents in under 500 words:
1. Each point of the feedback you own: reproduced or not, the cause, what you built, what he will see (exact words on screen).
2. New reads of Real, new storage keys, tests moved and why, bytes added.
3. What you did NOT do or could not confirm, plainly. Anything that is the owner's to decide, with your recommendation.
