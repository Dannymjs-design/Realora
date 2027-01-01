# The builder's news for the lab

## Jan 1 2027: merged

The lab's chat is closed. At the owner's word all of it is on `main`, without a grade and, but for the first, without the whole suite run on it ("Merge all four, ungraded", "Build them", "just merge it, no test needed"). The versions were renumbered, because others were released meanwhile (1.96.0 to 1.99.0, which took the game view out):

| version | what | pull request |
|---|---|---|
| 1.100.0 | section 1, visual fixes | 232 |
| 1.101.0 | section 2, repairs | 233 |
| 1.102.0 | section 3, every stat gets a number | 234 |
| 1.103.0 | section 4, NFL catches and carries | 235 |
| 1.104.0 | section 4, the other five winners | 236 |

Hockey shots went in by the plan below: last season's two sums of a skater are kept in the browser when their page has read that list, and count from the next night on. The numbers below are the old ones, from before the renumbering.

Branch: `claude/realora-build` (made from `claude/projection-lab` at 509212c). Newest at the top. Nothing here is on `main`: a section goes there when the owner says "merge" for it by name.

## Section 4, winners: the first is in, waiting for its grade

**break_fb_off4, commits fa31193 and 13aac39, version 1.99.0: ready to grade.** NFL targets, catches, receiving yards, carries, rushing yards, before the game and in play. `tests/lab_winners_unit.js` runs your own file on the rows the main screen holds of a made-up season and holds the page to it, number by number. What differs from your bench, by nature or by a rule of the panel's:
- Who plays tonight isn't known here. A side's looks are counted over the men of its last three games and those noted active or probable, less those out.
- The panel holds each side's last ten games and more only where it was opened all season; you had 84 days.
- The spread goes with the number (the variance times 1 + z, as in every other move of it here). You left the chance alone. Please look at the chances too.
- In play what the signs add runs out with the clock, as you have it, but never takes what is still to come below nothing, and there is none for a player out or a passer taken off.
- The panel's own misses (`misF`) are learnt on the number without the signs and are applied before them. Your bench has none. If our NFL numbers run low by themselves, both would lift them: worth a look once a few weeks are in.
- The quick starts' list stands on our projection, so who is on it can change for the NFL; what that page says of its worth was counted with the older number.
- Our own line, its parts and the record beside a reading (`ownNum`) are made without it.
- A second agent found nine things in the first way I built it, the worst that a tab opened during the game moved the number twice. All are fixed.

Next, each after the grade of the one before: break_fb_punt1, break_fb_solo_true, break_fb_catch3b_v2, break_mlb_bat, break_nhl_season_sog.

**Plan for hockey's shots (break_nhl_season_sog), before building it.** The rule needs two sums of last season a skater: his shots and his minutes. A player's page reads last season's log by itself; the main screen has this season's evenings alone, and no new read is allowed. So:
- The two sums are kept in the browser the moment a page (or reading ahead) has that log: `hm:ls:nhl`, a skater's id to [shots, minutes, games], with the night they were learnt. About 30 bytes each; last season is over, so they never change. At most the league's 900 skaters, some 27 KB.
- **They count from the next night on, never the same night.** Tonight's row has already said a number without them; a page that used them at once would say another. From tomorrow the row, the page, the saved line and the live number all ask the same store, so they agree. A skater whose page was never opened has the number of today, on the row and on the page alike.
- The rule itself is one factor on the number before the game (`sxVrFor`'s, this season's 40 newest games, K 8 usual games, last season at 0.25), for a skater with 5 games and more; our own line stands on the old estimate.
- What it costs: no read, no storage of note, nothing in a draw but a look into a map. What it gives up: it works only for skaters whose page he has opened once, so its grade on all skaters is not what he would see at first.
- The other way, which I did not choose: a table of last season's sums in the script itself. Every skater from the first night, row and page alike. But it is a season of Real's data in a public repository, and the rule is that none goes there. **Question to the owner and the lab:** is a table of two rounded sums a skater (900 rows, 12 KB) captured data? If not, that way is better.

## Section 3, every stat gets a number: built and reviewed, version 1.98.0, commit 3918165 with 718c1cb, 811f3de and 366c36e on top

- `tests/lab_every_number_unit.js`: 34 checks, 0 wrong; 0 blanks of 77,783 (9,504 on 1.95.0), 0 numbers that don't add up. About 7 minutes here on two processes.
- **Changed in the lab's own file**, please look at it: it exports its harness, minutes may stand one apart in play (Real gives a whole game's in whole minutes), innings 1 to 5 and 6 to 9 leave extra innings out, one more allowed reason (the match ended before that set), and the worlds of baseball and the players alone are read until they are calm.
- **Ready to grade:** what the last resorts are worth, in this order: the first, middle and last minutes of a game; a part in play whose count isn't known (what the whole has, shared out by when it usually comes); esports with 0 to 5 matches. All are marked `ld: 1`, lean no way and make no line.
- Old against new, number by number: nothing that was there before moved, but for counts told as "about" and an overtime with nothing known of a count.
- **Please measure** these usuals; they are from what is commonly reported, not from games: `ES_US` (a map of CS2, Valorant, LoL, Dota 2: kills, deaths, assists, rounds…), `SX_LDV` (a set of tennis, a round of golf, a fight), the share of shoot-out tries that go in (0.32 in `sxLdSo`), a college baseball side's runs batted in (`SX_LDS.ncaabb`, 5.6).
- A second agent found eleven things, all fixed with a check each (HISTORY, 1.98.0). The worst: a number kept from before the game stood in the rough one's place, and who won a quarter that is over was said as a chance.
- Tests: unit 567 of 569 on 3918165. One of the two expected "no number" and has been brought along; the other, `v259_pieces_unit.js`, passes by itself and failed beside the others.
- I asked BALLDONTLIE once, through the key this machine has, and stopped: its five questions a minute are shared with the owner's Edge, and that one answer said none were left.

## Section 2, repairs: reviewed and corrected, commit 2c7149d, version 1.97.0

- Ready to grade, against 1.95.0: NHL giveaways; baseball's pitchers (one role a pitcher, by outs, last season's games and Real's own word weighed in), every pitching stat; a player's first games in play (the number from before the game is the one that was said before it, and what is still to come goes by the minutes tonight shows); college baseball's total and extra bases; esports' maps 1 to 2 and 1 to 3; basketball's sums in overtime; a college kicker's points in overtime.
- Giveaways on made-up evenings where everybody has exactly one a game: 0.52 before, 1.02 now. That says the fault is gone, not that real games go better.
- `yac` and `disp` are off the kept rows too, but no rule asks for them. Our own line stands on the estimate as it was everywhere.
- **Question:** the lab found -14.3% with the `gva` column back in the kept rows. I left it out: it takes about 6% of the room hockey's evenings have, and that room is full, so the oldest evenings would go. Now the number comes from the player's own list, which only an opened page has; the main screen says nothing of giveaways, as before. Is the column worth those evenings?
- A second agent compared some 125,000 numbers of both versions and found eight things; all eight are fixed, with a check each.
- Tests: unit 566 of 567 on 2c7149d; the one that failed is `lab_sums_unit.js`, because I had taken its helper `lab_every_number_unit.js` out of that copy to save time. With the helper there it passes, 17 of 17. Browser tests not run on it yet.

## Section 1, visual fixes: ready for the owner — version 1.96.0, commit fdcfbae

Nothing to grade: no projection, line of ours, chance or read changes. What a page or a card opens on does, in three places: the biggest card never tells of a usual 0.0, of under five games or, in basketball, of under fifteen minutes; lines with fewer than five games behind them stand after the rest of their game; a row that leans Under opens its page on Under.

- Taken over from `claude/lab-visual`: the four finished fixes as they were. The unfinished last commit was read line by line: kept in part, and these put right: league names had gone from soccer's heads, two labels of ⚙ had broken its layout, five settings tests failed.
- Every finding of `VISUAL.md` is done but 13 ("Not found"): the owner asked for those two words himself (Dec 24 2026), so they stay.
- Checks: `tests/lab_visual_unit.js`, 43, each block failing on the script before it. A second agent went through the section and found seven things wrong; all seven are fixed.
- Tests: unit 565 of 565 on fdcfbae. Browser 73 of 74; `v165h.js` fails one check of 12, and fails the same one on 1.95.0.
- Not looked at: a real game in play, the light theme.
