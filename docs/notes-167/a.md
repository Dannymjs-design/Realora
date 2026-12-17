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
    - `bgListGathering()` (any list game still gathering from Real) is added to the checks that waited on `BGQ.run.collecting`: reviews (`gradePending`), settle (`settlePending`), `flTick`, `bglTick`, `mlTick`. `flListNext` skips a game in flight.
    - Real's reads all still go through the one pool (2 at a time, ~200 ms gaps, 429 backoff), so N games gather in turn on the same pool. Claude's calls are what run side by side.
    - `bgPrefetch` stays for one-at-a-time (`multiPar() === 1`, the backed-off pace) and returns null otherwise.
    - After a list game is done, the next starts `MP_NEXT` (1 s) later, with no `BG_REST_PICK` rest while list games remain. A tick that a reading on screen or another tab's gathering blocks tries again in 2 s (`bgSoonT`).
    - Progress line, 2+ in flight: "Reading 2 at once — 0 of 3 read · IND @ CLE, BOS @ DAL" (`multiProgress`: the games in flight by name, no step; one in flight: "Reading 1 of 3 — IND @ CLE · Claude is reading the game (no odds)").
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
    - The shelf's results are worked out off the draw (`mhTally` / `mhFill`): one list per 40 ms turn (one simulation a turn before it is built), kept while what it is counted from stands (`mhSig`; `MH_TTL`, 20 s, only for a list with a game in play), then a redraw — see (7) REVIEW, a4. "＋ New list" opens the picker, and its ✕ brings you back to the shelf (`P.from = 'home'`).
    - **Your picks from before** (`pickDraft` / `pickDraftPut` / `pickDraftSave` / `pickOfferHtml`, `multiDraft` in storage). The picker's half-made selection is kept as you tap: `{ at, sel, sp, dd }`, the games and the sport and day you were on. A new list's picker offers it: "Your picks from before — 5 games · Continue · Discard". Continue puts the games back and goes to that sport and day. The draft is gone once read, discarded, every game in it has started, or `MD_DAYS` (2) old. Reading part of an offer keeps the rest as the draft. Editing a list never writes one.
    - **The head chip** "🎯 3/6" shows while a list reads, here or in another tab (`multiChipOf` / `multiChipHtml` / `multiChipPatch`). It shows in both heads and in the phone's folded head. A tap opens that list.
    - **Kept longer.** A list is kept 14 days after its last game (`MULTI_KEEP`, was 3 days), 30 at most (`MULTI_SETS`, was 10). A pinned one stays until you unpin it (`multiKept`; `multiWriteL` keeps pinned first — 25 at most, `MULTI_PINS` —, then newest; see (7) REVIEW, a9). A list whose games are all settled keeps a compact summary (`multiSumKeep` → `s.sum`), written once every game is done with, again when the kind, the bar or its readings' marks move: `{ at, k, T, r, n, t, m, g, x }` (see (7) REVIEW, a3), where `t` is the compact tally (`multiTc`) and `m` is each shown leg's `[game, ref, alt, mark]`, 60 at most.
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

## (7) REVIEW

Eleven findings: nine CONFIRMED, one PLAUSIBLE (reproduced), one REFUTED. Every CONFIRMED and PLAUSIBLE finding is fixed. The checks are in `tests/v167a_rev_unit.js` (18 checks) and `tests/v167a_rev.js` (browser, 8 checks). On the integration branch's script before the fixes, 17 of the unit checks are wrong: every one but the guard "…still side by side". The browser test's check for a8 is wrong there too. To run them on the base: `RP_FILE=/tmp/pre_a.js RP_NOTES=/tmp/pre_a_notes.md` (the script and these notes from `claude/funny-ritchie-lbf57v`).

- **a1 — list games gathered side by side read the paths they share again** (CONFIRMED, hard rule: be gentle with Real). A 4-game list read the league's power ratings 24 times, where one game after another read them 6. collect() looks in its caches (`rank:`, `standinfo:`, the day's games…) before it reads, but writes them only once its own pool of reads is done. Games gathered at the same moment each missed the others'.
  - Fixed in `bgGet`, which is now a wrapper over `bgGet0` (the old body). Between different list runs (`r.lr`), one read of a path is shared (`lrShared`, `lrShareOf` / `lrShareSet`). A read under way is joined. An answer that has landed is kept `LR_SHARE_MS` (20 s): the gap between one game's read landing and its caches being written.
  - The rules of the share:
    - A failed or empty answer is not kept.
    - A run never takes its own read again: each game's own reads are as one game alone makes them.
    - A joiner whose run stops is cancelled as before (`r.dead`). If the reader stops, the joiner reads the path itself.
    - The answer is taken as text the moment it lands, before its reader can change it. Each joiner parses its own copy, because collect() may change what it is handed.
    - Tab memory only. Cleared when no list game is in flight (`bgReadOne`'s finally).
  - The review suggested one list game gathering at a time. The share was chosen instead: it keeps the gathering side by side, so `tests/v167a.js` "more than one at a time" and `tests/multi.js` "each begun before the first was done" still hold. It also takes nothing from the pool's own rules: 2 at a time, the gaps, the back-off.
  - Measured (`tests/v167a_rev_unit.js`, 4 NBA games):
    - Real's reads in all: 136 → 112.
    - The paths the games share: 32 → 8, the same as one game alone. Power ratings 24 → 6, standings 4 → 1, the day's games 4 → 1.
    - What is still read twice is each game's own `/light`, 1.66's own.
    - `tests/v167a.js`, six games with a stand-in Claude at 2.5 s a call: 49.7 s → 44.0 s.
  - Checks: "a1 four games read side by side: what they share … read as often as for one game alone"; the guard "…still side by side (more than one with Claude at once), GET only to Real".
- **a2 — a sign to slow down every 30 s never reached 1 at a time** (CONFIRMED). `mpSee` renewed `at` inside `MP_STEP`, so the minute was measured from the last sign and never passed.
  - Fixed: the step is timed from when it was taken (`mpState.stepAt`). A sign inside `MP_STEP` of it only renews the hold (`at`).
  - Check: "a2 Claude asks to slow down every 30 s: down a step a minute — 1 at a time 90 s on" (base: 2).
- **a7 — the progress line read the pace's end before the pace; the pace stepped up once a look** (CONFIRMED, minor).
  - Fixed in `multiProgress`: `multiPar()` is called first. Read after it, the line said "until" a time already past.
  - Fixed in `multiPar`: it steps up once for every `MP_HOLD` that has passed. `at` moves by `MP_HOLD`, not to now: a pace an hour quiet is back at 4 on one look, not one step a look.
  - Checks: "a7 the last sign an hour ago at 1 at a time: back to 4" (base: 2); "a7 the pace 11 minutes after its last sign: the progress line says no "slow down"".
- **a3 — the summary from a provisional settle, written once, and used whatever its bar** (CONFIRMED).
  - Fixed: `multiAllDone` counts a game done (`multiRecDone`) only when it is reviewed, or settled for good (`settled.firm`) with nothing left to the review (`settled.open` 0). A first settle is provisional: settlePending settles it again.
  - Fixed in `multiSumKeep`: the summary keeps its readings' marks (`g`: each reading's time, its settle's time, firm and open, its review's time, hashed — `mhRecSig`). It is written again when they move, and never from fewer readings than it was counted from (`r`). It also keeps the games index's word for each game (`x`: its final, its readings' records, called off — `mhIxGame`).
  - Fixed in `mhTally`: the summary is the shelf's only at its own kind and bar (`multiBar`). Every game the index still lists must be as it was then (`mhSumOk`). A game the index no longer lists, after 10 days, is the summary's.
  - `tests/v167a_unit.js` §4's settled fixtures now carry `firm: true`, as settleOf writes a final. The summary is 179 bytes for the 2-game list and 1061 for the 16-game one (was 152 / 1005): `g` and `x` added.
  - Checks:
    - "a3 a list's summary waits for readings done with: not from a first (provisional) settle, nor while a line is left to the review";
    - "…settled for good: kept; the review then marks IND @ CLE's leg lost — the summary is written again with it";
    - "…"Your lists" never shows a summary counted at another bar … nor one the games index has moved past".
- **a4 — the shelf rebuilt every list every 20 s, cleared the simulations, and built a list in one long task** (CONFIRMED, performance).
  - Fixed in `mhTally` / `mhSig`: a list's results are kept while what they are counted from stands. That is the list's own choices and bar, the settings its lines are shown by, and each game as the index has it, with the live reads of a game in play: the background's (`bgLive`, `bglSnap`) and the game on screen's. `MH_TTL` applies only to a list with a game in play. Seven lists or more no longer push each other out of multiBuilt's memory of 6 every 20 s.
  - Fixed in `multiHome()`: it no longer clears `multiSims`. pickAct's `multiOpen` keeps them when the list is opened from "Your lists"; from another list, it clears them as before. `multiClose` still lets them go. The cap is as before: `MULTI_MAX` 16.
  - Fixed in `mhFill`: one simulation per 40 ms turn (`multiSimHas`: multiSim's memory or the game on screen's) before a list is built (`mhCur` keeps the list's games across turns).
  - Checks:
    - "a4 seven lists on "Your lists", nothing in play: their results worked out once — 21 s later none is built again";
    - "…"‹ Your lists" from a list keeps the simulations made";
    - "…and a list opened from "Your lists" keeps them too";
    - "a4 a list of three games with simulations to make: one simulation a turn of the shelf".
- **a5 — a card read whole readings for games the index no longer lists** (CONFIRMED, minor). It did this every 3 s the shelf showed.
  - Fixed in `multiCard`: whether such a game was read comes from the names in storage (`mhHasKey`: `GM_listValues` once a look), never the reading.
  - Check: "a5 a pinned list whose games the index no longer lists: its card drawn ("read 2 of 2") without loading either reading" (base: 4 readings read).
- **a6 — a list the reader can't read was filed under "Reading now"** (CONFIRMED, minor). That covers the budget spent, no key and a refused key.
  - Fixed: the shelf looks at the reader's gate for lists once a look (`mhCtx`'s `gate`: `bgGate('pick')` without the sign-in or the holds). A game that would wait counts as `blk`, not `wait`, so the list goes to its day's group. Its card says why, in the list's own words (`MULTI_OFF_TXT`): "not read yet — today's budget is spent — raise it in ⚙ and the list carries on". `multiHomeSig` carries the gate, so the shelf is drawn again when it opens.
  - Check: "a6 today's budget spent: the list is not under "Reading now" … — its card says why".
- **a9 — 30 pinned lists cut a new list on its own write, and multiPut said yes** (CONFIRMED, minor).
  - Fixed: `multiWriteL` keeps pinned lists first only up to `MULTI_PINS` (25, `MULTI_SETS` − 5), newest pin first. The rest by when they were made, then 30 at most. A list just made always has room.
  - Fixed in `multiPut`: it says yes only when the list is on file after the write. `multiWrite` is `!!multiWriteL(…)`.
  - Fixed in the Pin action: at 25 pinned, Pin is refused. The list's view says "25 lists are pinned already — unpin one on "Your lists" to pin this one." (`view.mpinFull`, cleared by the next Pin, "‹ Your lists" or opening a list).
  - Checks: "a9 30 lists pinned (from before the limit), a new one made: it is kept — and multiPut says so only when it is"; "…25 pinned: Pin on another is refused, and the list says so".
- **a8 — the name's field was replaced at every redraw while the list read; a word being composed was taken half-made** (PLAUSIBLE, reproduced in Chrome). Each redraw closed a phone's keyboard.
  - Fixed in the root's `input` listener: a list's name (`data-mren`) waits while `isComposing`. `compositionend` keeps it, as the find box and the games list's search do.
  - Fixed in `render()`'s list branch: when the name's field has the focus, the name's row (`data-mrow`) stays as it is (`multiKeepRow`): the field, its caret, the keyboard, a word being composed. Only what is around it is drawn anew. When the row isn't drawn there, the whole list is drawn and the field focused again, as before.
  - Checks:
    - unit: "a8 a list's name typed with an IME: a word still being composed waits — kept once the composition ends";
    - browser (`tests/v167a_rev.js`): "…the field is the same one through it — focused, the caret where it was, "Fri" kept, one field" — base: replaced, focused again;
    - browser, with it: "the list drawn again while its games are read" and "Save keeps "Frdayi" — every letter, none lost".
- **a10 — the notes named the wrong function and gave a wrong example** (CONFIRMED, words). §1 now says `bglTick` (with `gradePending` / `settlePending` named), not `raTick`. The progress line's example is what `multiProgress` says: "Reading 2 at once — 0 of 3 read · IND @ CLE, BOS @ DAL". §1's lines on the shelf's memo, the pins and the summary now say what the fixes made them.
  - Check: "a10 the notes: … (bglTick, not raTick); the progress line's example is what multiProgress says".
- **a11 — `tests/v163_unit.js`'s fixture** (REFUTED). Left as is.

**Tests run for the review:**
- `node --check` passes.
- `tests/v167a_rev_unit.js` 18 / 0 (base 18 / 17 wrong). `tests/v167a_unit.js` 44 / 0.
- The 56 unit tests that name a changed function all pass, four at a time, but one. That one is `tests/v16316_unit.js`: 53 / 1, "§3 (second review) run()'s re-read just before Claude lets go of what was drawn". It is the same on the integration branch's script before these fixes, and is not this group's code.
- Browser tests, each `errors []`:
  - `tests/v167a_rev.js` 8 / 0 (base 8 / 1);
  - `multi.js` 26 / 0, `v167a.js` 25 / 0, `v167b.js` 26 / 0;
  - `gamelist.js` 12 / 0, `together.js` 18 / 0.
