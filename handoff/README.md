# Realora 1.93.0: where the work stands (Dec 30 2026)
Delete this folder before the merge to main. The owner's 13 items word for word, the rules and the lab: `handoff/lab/BRIEF.md` (its /tmp paths are gone: run the lab from here: `LAB=<folder outside the repo> node handoff/lab/hub.js &`, then `look.js`, `ids.js`, `day.js`; needs puppeteer on NODE_PATH, Chromium in /opt/pw-browsers).

Branch `claude/festive-ride-lsngd9` = main 1.92.0 plus this. Edge: branch `claude/realora-notify-lsngd9` (36b775d).

## 5-8, 10 (built and seen on a phone picture; tests NOT adjusted, suite NOT run)
Table and long runs filter gone; cards' filter over the cards (`hmFpHtml`, closes at a pick), search filter in its field (`sxSrHtml`, `sxFlOn`, `sxFlOk`, `sxSrAct`); lists grow by themselves (`hmGw`, `hmGe`, `hmGrow`, `hmLook`), college games read as he stops at them (`hmSeeCol`); lines are the page's last part (`HM_ORD`).
Still to do: "More" on the stat page's names (`data-act="sxTabs"`), "10 more of Real's season numbers", `sxLog`, `sxWin szn` "Read N more", `sxPgMr`, `q.rd.tda`, `q.seaW`, `hmTcRd` "Read them", `sxCalM`, `sxSvH`; the "Without" panel closes at a pick; `sxMore` act and `.sxmo`, `.hmdv` styles now unused; `hmTallyHtml` has no place (idea: under Last night); `hmWhyHtml` unused; wide desktop not looked at; delete `tests/v185_home_table_unit.js`; fix the tests naming hmMore, hmRuns, hmAllG, hmLim, hmQsM, hmFlt, hmfb, Long runs (v180_home_*, v185_home_proj, v225, v242_main_words, v256_*, v260_look_again, v264) and tools/preview/build.js; `look_unit` budget.
## 9: not begun
A team total opened from the main stat page without H2H opens on L10: `hmRowGo`, `hmTmGo` (it opens on `opp: 'h2h'`), `sxVsSet`.
## 11: cause found, not fixed
The line "N of last M under, what's behind it" (`hmRunLink`, in part `an` over the line control) comes and goes as the line moves: 19 px. Take the link out of `an` (the card below stays), and in `sxDraw`'s `still` hold the `ln` part where it was after `sxLine` / `sxSnap`; min-height on `an`. Measure with `handoff/lab/line_steps.txt` as look.js `--do`.
## 1-3 (+ supporting stats loading by themselves): half built
`handoff/when_it_came_in.patch` (against main d6bc61c; the agent was stopped before its report): `git apply --3way`. Look at LOU @ AUB, Real's game 48328 (LOU 324, AUB 38), 1Q, side and player.
## 4: designed and partly measured, script untouched
The sentence is `sxPjNoW`'s fallback for why 'score', drawn by `sxPjStrip` from `sxPjA`: a side's score comes only from a model of its next game, and college games have none until opened on Real (`hmMdl`). Also blank: under 5 games (`sxEst0`), every overtime part, largest lead, `g.fst`.
Design: opt-in `ld: 1` in the query (in `sxNbF` and `sxNbOf`'s key), from display only; `hmPj` also feeds combos and notes: never fill its blanks directly. Scores: both schedules loaded by itself through `flOf`, `flSlim`, `flModel`; no list: conference level from `HOOPS_TIER` (never retune); then `sxNsTwo`'s fallback before the game too; no next game: "their usual game". Players in `sxNbRaw` by `sxEnLg`'s rule; box counts in `sxNsRaw` (season numbers, `s2*`, similar sides `sxCzMake`, league usual). Loading is waited for in `sxHoldOf`. No existing number moves; new ones marked, no arrow.
Measured (tools/replay/est/README.md, few.js): few games alone are the worst way, the in-play rule beats the league usual, similar men pay only in men's college. Nothing on sides measured yet. Games from Dec 24 2026 on are frozen by tools/replay/pending. Test number v271.
## 12-13: Edge half built, Realora not begun
Cause: the iPhone has never opened Realora's own page, so pushes go out under Edge's app, and an iPhone draws the icon of the app a push was turned on in. Edge's 36b775d: emojis, the steps in the card, a weekly hint, `push.devices` in health. Left there: an entry at the end of docs/PROJECT-RECORD.md, `pnpm gate`, PR, the owner's "Approved", then verify production.
Left in Realora: emoji by kind in `alertSend` (table `tests/_emoji.json`, same file in Edge; late news, reading ready, second opinion, drop, list read are missing in both), a link to the page in the settings, `edgeTest` reads the answer's `app`, `tests/v269_notify_unit.js` and the title pins (v158, v1645_review, v167b, v168c, v168h, v1708_multi, v180_name, v181_edge_lines, v191, v201, v214_wait, v252). Then a picture of a real notification (Xvfb, dunst, headed Chromium).
## Edge's stat change watch (PR 1146)
Live as df08f45; `/api/health` answered with `statChanges` all at 0 before the first game. Look during tonight's NBA / NHL games (from 7 PM New York) whether `reads` grows without `refused`.
## At the end
`@version` 1.93.0, docs/HISTORY.md, CLAUDE.md, previews, whole suite, browser tests, PR, merge; then tell the owner where each of the 13 stands.
