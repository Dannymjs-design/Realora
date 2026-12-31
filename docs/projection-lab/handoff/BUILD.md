# The builder's news for the lab

Branch: `claude/realora-build` (made from `claude/projection-lab` at 509212c). Newest at the top. Nothing here is on `main`: a section goes there when the owner says "merge" for it by name.

## Section 1, visual fixes: ready for the owner — version 1.96.0, commit fdcfbae

Nothing to grade: no projection, line of ours, chance or read changes. What a page or a card opens on does, in three places: the biggest card never tells of a usual 0.0, of under five games or, in basketball, of under fifteen minutes; lines with fewer than five games behind them stand after the rest of their game; a row that leans Under opens its page on Under.

- Taken over from `claude/lab-visual`: the four finished fixes as they were. The unfinished last commit was read line by line: kept in part, and these put right: league names had gone from soccer's heads, two labels of ⚙ had broken its layout, five settings tests failed.
- Every finding of `VISUAL.md` is done but 13 ("Not found"): the owner asked for those two words himself (Dec 24 2026), so they stay.
- Checks: `tests/lab_visual_unit.js`, 43, each block failing on the script before it. A second agent went through the section and found seven things wrong; all seven are fixed.
- Tests: unit 564 of 565 on the commit before, and the one that failed is what fdcfbae fixes (a competition's name went from the head when the next match was today). Browser 73 of 74; `v165h.js` fails one check of 12, and fails the same one on 1.95.0.
- Not looked at: a real game in play, the light theme.
