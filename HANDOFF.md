# Handoff: where the work stands (saved Dec 25 2026)

For a new Claude session on this repository: **start here.** Everything named below is in the history of branch `claude/trusting-planck-srvx91`.

```bash
git fetch origin claude/trusting-planck-srvx91
```

## What is live
**1.84.56 is on `main`** (Dec 25). `CLAUDE.md`, `docs/HISTORY.md`, `READINGS.md` and `REAL-DATA.md` are current for everything released. The whole test suite passed on it (521 files, 637 picture checks). `tests/v18442_press.js` check 3a can fail when run beside other tests and is right alone.

## Read these first
```bash
git show 8444c00:wip-2026-12-25b/RESUME.md      # order of work, state of each step, open decisions
git show 8444c00:wip-2026-12-25b/ASK.md         # the remaster request, word for word
git show 8444c00:wip-2026-12-25b/PLAN.md        # the plan the owner approved
git show 8444c00:wip-2026-12-25b/tasks/S1.md    # FIRST: keep the numbers from before a game on screen, and grade them
git show 8444c00:wip-2026-12-25b/tasks/S1L.md   # SECOND: the Stat Explorer learns from its own misses
```
In the same folder: `tasks/S5.md`, `reports/`, `FIXLIST-open.md` (small open items), `data/backfill_ids.json`, `tools/`. Each step's notes and scripts: `git ls-tree -r --name-only b80a292 | grep wip-2026-12-25/`.
`RESUME.md` and the notes name folders like `S/r5` and `r13`: those were on the old machine. Use the commits below instead.

## The unfinished steps (code)
All start from 1.84.52 (`bb9b746`). Merge `main` into each before going on. See one with `git diff bb9b746 <commit>` (the test in `e988e6d`: `git diff bfbd530 e988e6d`).

| Step | Commit |
|---|---|
| 0, measuring tools (the guard for shut games, `90d2fd9`, is finished) | `af38398` |
| 1, the number before a game | `8604fd9` |
| 2, college margins | live since 1.84.55 (`e988e6d` is a test never run) |
| 3a, one number everywhere | `8ceebfc` |
| 3b, cards read the score (`babee97` is finished) | `9d01632` |
| 4, an NBA lead gives some back | `602ad9d` |
| 5, honest chances (nothing in the script yet) | `8095aae` |
| Longer last ten on the main screen for soccer and hockey (waits for step 1) | `457f41d` has it; `8d8a20d` took it out |

Order: step 1, then S1L, then 3b and 3a, 4, 5.

## Rules that carry over (the rest are in `CLAUDE.md`)
- Show the owner the exact words before anything sent to Claude changes (step 7).
- No game that started on or after Dec 24 2026 is opened for measuring before its planned check (`tools/replay/held.json` at `90d2fd9`, and `tools/replay/pending/`).
- A remaster step: one deciding run on a frozen script, the whole suite, its own version. An ordinary fix: its first tests, ship, anything left goes in a later version.
- Real is read-only (GET only). No odds or prices. Never change `@name`, `@namespace` or storage keys.

## Not in this repository
- Real's recorded answers used for measuring (never committed): fetch them again with `tools/replay/fetch.js`, ids in `data/backfill_ids.json` (under an hour).
- ESPN's public final scores used by step 4: fetch again.
- The owner's two private record files (his learner and backtest exports): ask him to upload them again if step 5 needs them.

## Also
- Another Claude session records games and checks live numbers against Real's (branch `claude/awesome-lovelace-q13xmr`; its `tools/watch/numbers.js`, commit `3926fcf`, is not on `main`). It records nothing without the owner's yes.
- The old session has a restart set for Mon Dec 28 2026, 02:01 UTC. **Only one session should do this work**: ask the owner whether that restart has been turned off before starting.
