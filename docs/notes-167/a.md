# 1.67.0 (a) — the games list reads its games at the same time, and every list is kept on "Your lists"

## 1. HISTORY block

- **1.67.0 (a) — the games list reads its games at the same time, and every list is kept on "Your lists"** (the user, Dec 17 2026: "In the multi-games section, when I select multiple games, have it read all of them simultaneously so it finishes faster. Also, if I start a list and back out, make sure that read list is saved and organized somewhere accessible").
  - **All at once.** The tab that leads reads up to `MULTI_PAR` (4) of a list's games at the same time (`multiTake`). Before, it read one at a time, and from 1.56 the next game was gathered while Claude read the one before (`bgPrefetch`).
    - Each game in flight is its own run in `BGQ.lr` (key → run). Each has its own AbortController, `bgRead` mark, step on its row, and spend hold `${TAB_ID}:bg:{game}` (`hk`).
    - `BGQ.run` stays the one run of the other sources (together, learn, left). They wait while a list reads: `bgTick` starts them only when no list game is in flight and none is to start.
    - The first game is admitted as the list's games always were (`bgGate`'s budget). Each further game only if its estimate fits today's budget with every reading in flight counted (`multiFits`: spend + every hold — this tab's list games, the panel's, other tabs' — + its estimate ≤ budget × `bgShare('pick')`). The estimate is the picker's own (`multiEst`, shared with `pickCost`), held from the moment the game is taken. A deep reading's plan puts its own price on the same key.
    - **The pace.** A 429 or 529 on any of this tab's Claude calls (claudeJson's retry loop calls `mpSee`) steps the list down: 4 → 2 → 1. A burst inside `MP_STEP` (60 s) counts as one step. It goes back up a step at a time after `MP_HOLD` (10 min) from the last sign (`multiPar`, `mpUntil`, `mpState` in tab memory). The progress line says so: "(Claude asked to slow down — 2 at a time until 9:40 PM)".
    - **The lease** names the list while it reads (`bgLeaseList`): `{ by, at, key, step, c, keys: { key: step }, list }`. It is renewed at every step: at once when a game comes or goes, steps at most every 2 s, else every 15 s. Another tab's fresh lease stops the list here, as before. `leaseHas` / `leaseStep` read the old single-game lease and the new one alike, so the other tabs' boards, `multiGames` and `glReadingNow` show every game in flight.
    - `bgRuns()` lists every run (`BGQ.run` and `BGQ.lr`), with lookups by key and by signal: `bgRunOf` / `bgRunBySig`. These act on each game in flight:
      - Stop / Resume / Delete / Edit (`bgStop` walks them, `bgAbortRun(r, why)`);
      - opening one of the games (run()'s `listRun`);
      - the gates (`bgStep(r)` per run);
      - `fgMarked`.
    - `bgListGathering()` (any list game still gathering from Real) is added to the checks that waited on `BGQ.run.collecting`: reviews, settle, `flTick`, `raTick`, `mlTick`. `flListNext` skips a game in flight.
    - Real's reads all still go through the one pool (2 at a time, ~200 ms gaps, 429 backoff), so N games gather in turn on the same pool. Claude's calls are what run side by side.
    - `bgPrefetch` stays for one-at-a-time (`multiPar() === 1`, the backed-off pace) and returns null otherwise.
    - After a list game is done, the next starts `MP_NEXT` (1 s) later, with no `BG_REST_PICK` rest while list games remain. A tick that a reading on screen or another tab's gathering blocks tries again in 2 s (`bgSoonT`).
    - Progress line, 2+ in flight: "Reading 4 at once — 3 of 11 read · BOS @ NYK: Claude is reading the game (no odds) · …" (`multiProgress`).
    - The picker says "Up to 4 at once, in the background … fewer at once for a while if Claude asks to slow down".
  - **Kept and organized** (storage and drawing only; no request of its own, no Claude call).
    - 🎯 opens on **"Your lists"** whenever a list is kept (`view.multi = MULTI_HOME` = `'#lists'`; `multiHomeHtml`). Its groups:
      - Reading now (with its progress line);
      - Today;
      - Upcoming;
      - Earlier, by day.
    - Pinned lists come first in their group (`multiHomeGroups`). Each card shows:
      - its name (`multiName`: yours, else "Wed Dec 16 · NBA, NHL");
      - its number of games and its sports;
      - "read N of M", and how many are being read, in play, final and still to read (`multiCard`, from the games index, the background's marks, the lease and the live reads — no reading loaded);
      - its results so far, by multiTally's own rules ("So far — legs 3 in · 1 out · 4 open · combos 1 won · 0 lost · 2 open").
    - The shelf's results are worked out off the draw (`mhTally` / `mhFill`): one list per 40 ms turn, kept `MH_TTL` (20 s), then a redraw. "＋ New list" opens the picker, and its ✕ brings you back to the shelf (`P.from = 'home'`).
    - **Your picks from before** (`pickDraft` / `pickDraftPut` / `pickDraftSave` / `pickOfferHtml`, `multiDraft` in storage). The picker's half-made selection is kept as you tap: `{ at, sel, sp, dd }`, the games and the sport and day you were on. A new list's picker offers it: "Your picks from before — 5 games · Continue · Discard". Continue puts the games back and goes to that sport and day. The draft is gone once read, discarded, every game in it has started, or `MD_DAYS` (2) old. Reading part of an offer keeps the rest as the draft. Editing a list never writes one.
    - **The head chip** "🎯 3/6" shows while a list reads, here or in another tab (`multiChipOf` / `multiChipHtml` / `multiChipPatch`). It shows in both heads and in the phone's folded head. A tap opens that list.
    - **Kept longer.** A list is kept 14 days after its last game (`MULTI_KEEP`, was 3 days), 30 at most (`MULTI_SETS`, was 10). A pinned one stays until you unpin it (`multiKept`; `multiWrite` sorts pinned first, then newest). A list whose games are all settled keeps a compact summary (`multiSumKeep` → `s.sum`), written once, again only at another kind or bar: `{ at, k, T, r, n, t, m }`, where `t` is the compact tally (`multiTc`) and `m` is each shown leg's `[game, ref, alt, mark]`, 60 at most.
    - **Rename, Pin, Delete** on the list's own view.
      - "‹ Your lists" goes back to the shelf.
      - Rename opens a field and Save keeps the name: spaces tidied, 40 characters, an empty name gives back the default. No key press.
      - Pin / Unpin shows 📌 on the card.
      - Delete goes back to the shelf when lists remain, else to the game.
    - The list's view, legs, combos, tally, order and late news are unchanged under the new head.
  - Review: —. Left: see IDEAS NOT BUILT.

## 2. CLAUDE.md — layout text and changed hard-rule wording

**Layout (add to the "1.58's modules" paragraph, after 1.66.0 (d)):**

1.67.0 (a): the games list read side by side and kept.
- `MULTI_PAR` / `MP_LEVELS` / `MP_HOLD` / `MP_STEP` / `MP_NEXT` / `mpState` / `mpSee` / `multiPar` / `mpUntil`: up to 4 list games in flight. A 429 / 529 on a Claude call (claudeJson) steps the list down to 2, then 1. Each step is held 10 minutes from the last sign, then goes back up a step.
- `multiTake` / `multiEst` / `multiFits`: the next games, each held at the picker's estimate. The first is admitted as always; the others only where they fit the budget with every hold counted.
- `BGQ.lr` (the list's runs, key → run; `BGQ.run` the other sources' one run).
- `bgRuns` / `bgRunOf` / `bgRunBySig` / `bgAbortRun` / `bgListGathering`.
- `bgLeaseList` (the lease naming the list's games: `keys` key → step, `list` the group) / `leaseHas` / `leaseStep`.
- `heldElse`'s prefix rule: a game's own hold `${TAB_ID}:bg:{game}` is excluded with the tab's `${TAB_ID}:bg`.
- `bgSoonT`.

"Your lists":
- `MULTI_HOME` (`view.multi` `'#lists'`) / `multiHomeHtml` / `multiHomeGroups` / `multiHomeSig` / `multiCard` / `mhTally` / `mhFill` / `mhMemo` / `MH_TTL`.
- `multiName` / `multiDayTxt` / `multiSports` / `multiFirst`.
- `multiTop` (multiHtml's best picks, shared).
- `multiAllDone` / `multiTc` / `multiTcTxt` / `multiSumKeep` / `MS_MARK` (`s.sum`).
- `multiKept` (`MULTI_KEEP` 14 days after the last game, `MULTI_SETS` 30, `s.pin`).
- `s.name`, `view.mren` (Rename; `data-mren`).
- `multiChipOf` / `multiChipHtml` / `multiChipPatch` / `mcMemo` / `mcSig` (the head's "🎯 3/6").
- `pickDraft` / `pickDraftPut` / `pickDraftSave` / `pickOfferHtml` / `MD_KEY` / `MD_DAYS` (`multiDraft` in storage: the picker's half-made selection offered again).
- `multiHome()`.
- pickAct's `multiHome` / `multiChip` / `multiRen` / `multiRenOk` / `multiRenNo` / `multiPin` / `pickDraftUse` / `pickDraftDrop`.

**Hard-rule wording changed.**

*"Be gentle with Real"* — after "Late news (1.58, `lnTick`) …", add:
> A games list's games (1.67.0 (a), `multiTake`) are read up to 4 at the same time in the tab that leads. Each gathers through the same pool, 2 at a time, the same gaps and back-off: N games in flight never mean more than 2 of Real's reads at once. Only Claude's calls overlap.

*"Cost counts now"* — add after "A new kind of Claude call says its kind …":
> **Claude's calls side by side are new** (1.67.0 (a); the user, Dec 17 2026: "when I select multiple games, have it read all of them simultaneously so it finishes faster"). A games list sends up to 4 readings to Anthropic at the same time, where every version before read them one after another. Each reading is the same request it was: the saver's choices, readPlan's rules and the daily budget all stand. The first game is admitted as always. Each further one only if its estimate fits what is left of today's budget with every reading in flight counted (`multiFits`: every hold, this tab's and the others'). So N started together never pass the budget. A 429 or 529 from Anthropic steps the list down to 2, then 1, for 10 minutes from the last (`mpSee`), and the progress line says so. The other background sources (together, learn, left) stay one at a time and wait while a list reads.

*The games list's lines* — under "1.63.2: the games list …" (or in its own line):
> A list is kept 14 days after its last game (`MULTI_KEEP`), 30 at most (`MULTI_SETS`), a pinned one until unpinned. 🎯 opens on "Your lists" whenever one is kept. The picker's half-made selection is kept as a draft (`multiDraft`) until read, discarded, every game started, or 2 days old. Nothing of either is sent anywhere.

## 3. TEST HOOKS

- `tests/v167a.js` (browser):
  - `CLAUDE_MS` (env, default 2500): the stand-in Claude's time per call.
  - `RP_FILE`: run against another copy of the script (e.g. `git show ca2f3c2:real-predictor.user.js > /tmp/base_a.js`). It then runs only the timing part and prints `MEASURE base: …`.
  - It prints `SPANS` (each Claude call's start and end) and `MEASURE`.
  - Its clicks are made in the page (`e.click()`), because the panel redraws under a puppeteer handle.
- `tests/v167a_unit.js` (via `_script.js`): `RP_FILE` runs it against another copy. On 1.66.0 it gives 44 checks, 38 wrong, every feature failing at least one check. `HOME(S)` / `has()` guard names the base lacks, so it reports rather than crashes. It prints two `MEASURE` lines for the summary's storage size.
- `tests/v133_multi_unit.js`, `tests/v156_review_unit.js`: load `mpState` and set `lv = 2` with a far `at` before the list runs. They test 1.56's one-at-a-time read-ahead, which is now the backed-off pace (`multiPar() === 1`).
- `tests/v163_unit.js`: the "old list forgotten" fixture is now 15 days past its games (was 4), for `MULTI_KEEP`'s 14 days.
- `tests/multi.js`: "one at a time" became "all at once — each begun before the first was done". The stand-in Claude's six calls are 2 per game, with 1–4 at once. The reload check expects the default name "… · NBA, NHL · 3 games" and "Your lists".
- No exact string the tests replace was changed. Kept as before:
  - `}, 36000);`;
  - the `readPlan(game, { kind: 'pre', share: bgShare(src), hold: BG_HOLD(), bg: src !== 'left' })` text (v164's regex);
  - mlTick's `(BGQ.run && BGQ.run.collecting)` (v1632's regex);
  - `if (src === 'pick') bgPrefetch(job, signal)`.

## 4. READINGS

No new reading section; `READINGS.md` needs no change. The briefing, both Claude steps' prompts and schemas, and the readings' rules are untouched. A list game's reading is the same request it was: `readPlan` with `bg: true`, the saver's model and effort. Only when it is sent changes.

## 5. IDEAS NOT BUILT

1. **A shared cap across tabs.** Each tab's pace (`mpState`) is its own. With two leading tabs on two different lists (possible only after a lease lapses), the cap is per tab. A `mp` time in storage, like `kalshiHold`, would make it one.
2. **The hold given back as each step is counted.** A standard list reading's hold stays at its estimate until the reading ends, while its calls are already counted by addSpend. For a few seconds that counts it twice, the safe way. Giving back the picks step's share as it lands would admit the next game a little sooner near the budget's edge.
3. **Shelf search / filter by sport**, and "Read again" on an earlier list. That would mean new lines for games already played, so it was left until asked.
4. **The summary used for the shelf's results.** Today `s.sum` is written and kept, and the shelf still works its tally out from the readings while they are saved (`mhTally`). Once a list's readings are slimmed or gone (after 10 days the games index no longer lists them), the shelf could show `s.sum.t` alone.
5. **"Your lists" as a ⚙ / 📈 export.** One line a list with its results, saved as a file like the watch log, for the user's own records.

## 6. MEASUREMENTS

- **Six games, a stand-in Claude** (`tests/v167a.js`, the same mocked Real; base = 1.66.0 at ca2f3c2 via `RP_FILE`):

| Claude per call | 1.66.0 (one at a time, read-ahead) | 1.67.0 (a) (up to 4 at once) | Speed-up |
|---|---|---|---|
| 2.5 s | 61.8 s, at most 1 call at once | 49.7 s, at most 4 at once | about 20% |
| 10 s | 152.6 s | 80.4 s | 1.9× |

  - At 2.5 s a call, the gathering from Real (one pool, 2 at a time, unchanged) is most of the time. At a real reading's minutes a call, Claude is most of it, so the gain grows toward 4×, less the pool's share.
- **Summary storage** (`s.sum`, `tests/v167a_unit.js`):
  - a settled 2-game list with 3 legs: 152 bytes;
  - a 16-game list with 12 best picks and 12 six-leg combos: 1005 bytes (60 legs' marks at most).
  - At 30 lists that is under 31 KB at most.
- **Tests run here:**
  - `node --check` passes.
  - `v167a_unit` 44 / 0 (base 44 / 38 wrong).
  - `v133_multi_unit` 71 / 0, `v156_review_unit` 22 / 0, `v163_unit` 41 / 0, `v164_unit` 65 / 0.
  - All 68 unit tests grep finds for the changed names pass (look_unit's CSS cap included: no CSS was added).
  - Browser tests, each `errors []`: `multi.js` 26 / 0, `v167a.js` 25 / 0, `gamelist.js` 12 / 0, `together.js` 18 / 0.
  - `v1642_unit`, `v166c_unit` and `v128_deep_unit` failed once under 5–8 tests at once (timing). Each passes alone: 43 / 0, 30 / 0, 124 / 0.
