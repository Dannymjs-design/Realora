# 1.67.0 (b) — the games list, much better: fifteen new things in 🎯, and the list watch's fixes

## 1. HISTORY block

- **1.67.0 (b) — the games list, much better** (the user, Dec 17 2026: "Overall, significantly improve the multi-game tool with better functionality and more features—aiming for 10+"; and the watch of two lists through the panel on Dec 16 — its findings G3, G5, G6, G8–G12). Everything is in 🎯 and from what the panel already holds: the readings' own numbers, Real's day lists as the picker always read them, the background's marks. No request of its own, nothing to Claude, the review, the learners or Edge, never a price, odds or "value".
  - **The picker's start window** (`pickWinOk` / `pickShownOf` / `pickWinHtml`, `P.win`): chips over the day's games — All day, Next 3 h (`MX_SOON`), "With <the game on screen>" (within 30 minutes of its start — `MX_WITH`, `pickWithOf`), and "Teams of <list>" after Teams again. "＋ Add all N" picks every game shown that can still be read, to `MULTI_MAX` (`pickAll`; the draft kept as you pick, 1.67.0 (a)'s). A window with nothing in it says so, with All day as a link.
  - **Each picked game says what is known of it** (`mxPickNote`): "read · BOS +1.5 72%" / "read · coin flip" (its winner row), "being read now" (this tab's run, another tab's lease, a fresh mark — `mxBeingRead`), else the free look as before. G5: a game read showed the free look's other number ("model: TEX by 10" beside the list's "TEX 82%").
  - **A game being read is not "to read"** (`pickCost`'s `rd`; G11): "Picked · 4 · 1 to read · 1 being read now", "1 being read now — already paid for. About $0.29 to read the 1 not read yet" — its cost was already held when it started.
  - **A row's own actions** behind ⋯ (`multiRow`, `view.mlRow`; `mxRowHtml`): ↗ Open on Real, ⊘ Leave out of the combos / ⊕ Back in the combos (`s.cut`, game keys — `multiCutOf`; `multiBuild`'s `o2.cut`: its legs stay best picks), ✕ Remove from this list (its reading stays saved; `s.sum` made again). The row says "read in 2:28 · its reading $0.42", or "read before this list". A game's label opens it on Real too (`mxLbl`).
  - **Open on Real, and back** (`multiGo`): Real's own router (`realGo`, 1.63.9's — no reload; the ordinary way after 2.5 s) takes the page to the game, the panel follows it, and the head carries "‹ 🎯" (`view.mlBack`, `mxChipsHtml`) back to the list.
  - **Best picks your way** (`mxTopOf` / `mxTopCtl`): By chance / By start, one sport or all (`view.mlTop`, this tab), and the list's own bar — Your bar, 70, 75 or 80% (`s.min`, `multiBar`: its best picks' and its combos' legs; your ⚙ bar stays as it was for everything else). The heading says "at this list's bar (75%+)", "· NHL only", "· by start".
  - **Combos your way** (`mxComboCtl`): the "N legs" chips show a size's likeliest three (`multiBuild`'s `more` — `MB_MORE`, each a different set of legs, from the same beam), "One leg a game" (`s.one`: no same-game pair — `o2.one`), and over the cards "Longest at your bar — 4 legs · 61%" and "Safest of 3+ legs — 3 legs · 53%" (`mxBest`, by the chance now once a game is on), each card wearing its badge (`multiCardHtml`'s `tag`). Copy legs finds a size's next ones too.
  - **A combo leaning on one outcome is said** (`mxLeanTxt` — leanOf's tags, as Top picks' "Same bet" flag reads them): "⚠ Leans on one outcome: BOS @ DAL: its 2 legs all need BOS having a good game — the price takes them together, but they tend to win or lose as one."
  - **Copy the list** (`mxCopyTxt`, `multiCopyAll`): its name and bar, each game's read (its winner row, its projected score) or its state, the best picks, the combos — as text, "no odds".
  - **Desktop alerts** (⚙ "Desktop alerts", off by default; alertSend's own rules — only while you are away from Real's tab, each once): the list read (`mxReadDone`, from bgReadOne as its last game is saved — "Late: 6 of 6 games read — best pick …, 4 combos"), a combo one leg from winning, a leg lost (in play, or settled in the last 6 hours — `MX_LOST`) (`mxAlerts`, from a drawing of the list).
  - **Under the games, three strips**: what's on and what's next (`mxNextHtml`: "On now — 2 games: … · their legs 3 in · 0 out · 5 open · Next — BOS @ DAL at 9:10 PM (in 25 min) · 3 legs on it"), the late news across the list in one line (`mxNewsHtml`: "Jayson Tatum now Out (BOS @ DAL — 2 lines of the reading out of the legs) · …"), and what the list spent and when the rest is read (`mxSpendHtml`: "This list's readings: $2.52 for 6 · 2:30 a game · about 5 min for the 2 still to read · done ~9:48 PM" — each reading's own `cost`, the time it took kept on its background mark, `ms`, over `multiPar()` at once; before any is read, the usual step times — `rtUsual`).
  - **★ on a leg you marked** (`mxMine`: the mark's reading and ref, or the same bet's key, side and line on another reading of the game): "★" in `.nolog` beside the leg — a note in this browser, never sent, never in the problem log.
  - **Duplicate / Teams again** (`mxDupOpen`, `mxToCome` / `mxComeOk`): a list with games still to come → the picker with them in a new list; a list over → the picker on today with "Teams of <list>" (its teams' games). Cancel goes back to the list (`P.back`).
  - **"Your lists": the lists' own record** (`mxRecord` / `mxRecHtml`): "Your lists, the last 14 days — 3 lists settled · legs 21 in · 8 out (72%) (team picks … · props …) · NBA … · NHL … · combos 2 won · 5 lost", from their kept summaries (`s.sum`, 1.67.0 (a)'s) only.
  - **The winner row now** (`mxWinNow` / `mxWinNowHtml`; G12, "coin flip · leans MIN" at LAL by 10): a live row's winner row priced as a leg is (multiLegLive — the tracker's own chance on it, or on its moneyline); a coin flip says the side the game favours now ("· now LAL 74%"; soccer: its lean side's own chance, the draw kept out).
  - **The fixes from the watch:**
    - G3: over the picker and a list the head names it — "Pick games to read", "Editing <list>", "Your lists", "🎯 <list> · 3/6 read" (`mxHeadTitle`), never "Prediction ready to run".
    - G6 (its first part): a row's read age once past 90 s, "(read 2 min ago)" (`MX_AGO`; 4 minutes before) — a 3-minute-old score looked live.
    - G8: "LIVE · started 7:00 PM · its score not read yet" (was "not read yet" beside its own reading).
    - G9: a combo is filed at or under your bar by its chance now once a game of it is on (`mxNowC`; a decided one as read) — "now 66%" sat under "Under your bar".
    - G10: Delete keeps the list for Undo, 10 seconds (`view.mlUndo`, `MX_UNDO`, tab memory): "↶ Undo delete" in the head, "<name> deleted. ↶ Undo" on "Your lists"; Undo puts it back as it was and reads on unless you had stopped it.
  - The strips sit under the games' rows (the older tests find a row by its label in the panel's text; a strip naming the games above them would be found first).

## 2. CLAUDE.md — layout text and changed hard-rule wording

**Layout (add after 1.67.0 (a)):**

1.67.0 (b): the games list, much better.
- The picker: `pickWinOk` / `pickShownOf` / `pickWinHtml` / `pickWithOf` / `MX_SOON` / `MX_WITH` (`P.win`: all, soon, with, again — the start window) and pickAct's `pickWin` / `pickAll` ("＋ Add all N"); `mxPickNote` (a picked game's note — read, being read, else the free look) / `mxBeingRead`; `pickCost`'s `rd` (a game being read counted apart).
- A list's rows: `multiRow` / `view.mlRow` / `mxRowHtml` (⋯: Open on Real, Leave out of the combos, Remove), `mxLbl`, `multiGo` / `view.mlBack` (realGo, and the head's "‹ 🎯"), `multiCut` / `s.cut` / `multiCutOf` (multiBuild's `o2.cut`), `multiRm`; `MX_AGO` (the row's age past 90 s); `mxWinNow` / `mxWinNowHtml` (the winner row now).
- Best picks: `mxTopOf` / `mxTopCtl` / `view.mlTop` (`by`, `sp`), `multiMin` / `s.min` / `multiBar` / `MX_MINS` (the list's own bar).
- Combos: multiBuild's `more` / `MB_MORE` and `o2.one` (`s.one`, `multiOne`), `multiLegs` / `view.mlLegs`, `mxComboCtl`, `mxBest`, `mxNowC` (filed by the chance now — G9), `mxLeanTxt`, multiCardHtml's `tag`.
- `mxCopyTxt` / `multiCopyAll`; `mxAlerts` / `mxReadDone` / `MX_LOST`; `mxNextHtml`, `mxNewsHtml`, `mxSpendHtml` / `mxMed` (bgRead's `ms`, kept by bgReadOne when a reading is saved); `mxMine` / `mxMarks` (★, `.nolog`); `mxLegWords` / `mxLegsOf` / `mxLegSt`.
- `mxDupOpen` / `mxToCome` / `mxComeOk` / `P.back` / `P.again` (`multiDup`, `multiAgain`).
- `mxHeadTitle` (the head over the picker and a list — G3); `mxChipsHtml` / `mxChipSig` (the head's "↶ Undo delete" and "‹ 🎯"); `view.mlUndo` / `MX_UNDO` / `mxUndoOn` / `multiUndo` (G10).
- `mxRecord` / `mxRecHtml` / `MX_REC` ("Your lists, the last 14 days", from `s.sum`).

**Hard-rule wording.** No rule changes. To the games-list line of 1.67.0 (a) ("A list is kept 14 days …") add:
> A list may hold its own bar (`s.min`, 70 / 75 / 80%), the games left out of its combos (`s.cut`) and "one leg a game" (`s.one`); a deleted list is kept in this tab for 10 seconds for Undo. Its alerts are alertSend's (⚙ "Desktop alerts", off by default), and its copy is local text — nothing of either goes to any server.

## 3. TEST HOOKS

- `tests/v167b_unit.js` (via `_script.js`): one section a feature (§1–§14) and the fixes (§15: G3, G6, G8, G9, G10, G12) — 53 checks. `RP_FILE=<copy>` runs it against another copy: on 1.67.0 (a) (615a78b) and on 1.66.0 (ca2f3c2) 47 of 53 are wrong, every feature failing at least one; the six that pass there are follow-ups ("Back in the combos", "Your bar: back to yours", Cancel…). Its loader leaves out a name the copy doesn't have, so a base reports rather than crashes. It builds the three readings with `_sgp_fx` (as v1632 does), and uses `global.GM_notification` for the alerts (as v158).
- `tests/v167b.js` (browser): IND @ CLE on screen, six NBA games two hours off and IND @ CLE six; the picker's window and "＋ Add all 6", "Read them" with a 400 ms stand-in Claude (`CLAUDE_MS`), then ⋯ / Leave out, By start, 75%+, "2 legs", One leg a game, Copy the list (it stands in for `navigator.clipboard.writeText` and `GM_setClipboard`), Open on Real (the test page's own popstate router stands in for Real's: it pushes the path and reads that game's feed — `window.__next`), "‹ 🎯", Duplicate, Delete and Undo. 26 checks. Clicks are made in the page (`e.click()`).
- No exact string the tests replace was changed. Kept for the older tests: multiBuild's `parts: best.parts.map(x => ({ n: x.legs.length, p: x.p }))` (v1636's regex — the helper's parameter is named `best`), multiHtml's row ending `…flLine(g, …)))}${nws}${nop}` (v165h), the row's "label NHL · LIVE · score" with nothing between (v165f).
- `tests/multi.js` once failed with "Node is detached from document" when run beside two other browser tests (a puppeteer handle clicked while the picker redrew); alone it passes (twice). Not a change of this group.

## 4. READINGS

No new reading section; `READINGS.md` needs no change. Nothing here is sent to Claude: the briefing, both steps' prompts and schemas are untouched.

## 5. IDEAS NOT BUILT

1. **G7 — the first opening of a big list built off the draw.** The first draw of an 11-game list still builds every game's combo simulation and the combo search in one go (~1 s here for 12 games). Draw the rows and best picks first and the combos after, in slices (`multiBuildGen` on `sgpSimGen` / `searchG`), and warm the list's simulations while it reads (as `sgpWarmList` does for a reading).
2. **G6's second and third parts — the reader's turns by what is at stake**, and the list's games kept in the round while it was the last view (a stored `multiLast`). Both change the background reader's schedule (the 18 s turn and 72 s cadence stand); left for the reader's own group.
3. **The tally says its kind** ("So far (props) —") — the watch's nit; each kind builds its own legs and combos.
4. **A list's own note** (a line of text kept on the list — why these games), and **a list as a file** (one line a list with its results, like the watch log), for the user's own records.
5. **"Leave out" a single leg** (not the whole game) from the combos — a leg the user doesn't want, kept as its bet key on the list.

## 6. MEASUREMENTS

- **A 12-game list (team picks and props), drawn in Node** (`multiHtml`, the 1.32 fixtures, nothing in play; scratchpad `b167/measure.js`):

| | 1.67.0 (a) | 1.67.0 (b) |
|---|---|---|
| first draw (every game's simulation made) | 1042 ms | 1186 ms |
| a redraw after it, median of 15 | 11.7 ms | 13.1 ms |
| a redraw, the slowest of 15 | 19.0 ms | 18.5 ms |

  The redraw's ~1.4 ms is the new strips and chips (the combos' "now" is the legs' memoised look — multiLvOn). The first draw is G7 (idea 1), not made worse in kind.
- **Storage**: a list keeps at most `min` (a number), `cut` (game keys), `one` (1); a background mark one number more (`ms`). The Undo copy is tab memory only.
- **Tests run here**: `node --check real-predictor.user.js`; `tests/v167b_unit.js` 53 checks, 0 wrong; `tests/v167b.js` 26 checks, 0 wrong, errors []; and unchanged — v167a_unit 44/0, v133_multi_unit 71/0, v1632_unit 62/0, v1636_unit 103/0, v163_unit 41/0, v1645_list_unit 13/0, v1645_review_unit 25/0, v165f_unit 35/0, v165h_unit 71/0, v128_bg_unit 136/0, look_unit 29/0, v156_unit 42/0, v164_unit 65/0, v158_unit 179/0, v1639_unit 22/0, v128_lines_unit 89/0, v128_store_unit 102/0, v129_half_unit 53/0, v129_names_unit 70/0, v136_unit 66/0, v151_unit 40/0, v153_unit 73/0, v1652_unit 14/0; browser multi.js 26/0, v167a.js 25/0, gamelist.js 12/0 (errors [] each).
