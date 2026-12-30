# Second test: men's college player numbers in play, the blowout curve (written Dec 30 2026; no game of these days had been played)

Candidate: today's lab script with the men's college blowout curve md5 d03fc0ced1b9b8dd2cf7447083c35136
Base: today's lab script without it md5 29f61d0ad76ded1a6bfaf469b8baccab
Games: ncaam 2027-01-05..2027-02-10
Question: player props in play

Why a second test: the first (ncaam_live_RULE.md, 297 of last season's games) held six marks and failed the seventh by 0.01 points, a mark that left no room for chance. The owner said yes on Dec 30 2026 to one new test on games not yet played.
What is changed: the regulars' share of the last ten minutes when the sides are more than 12 apart. The same five edits as then, nothing refitted.
Games taken: up to 300 finals of those days, spread evenly by date by fetch.js (--target=300), all that can be rebuilt. The players' past is this season's own box rows to the day before.
Not before Feb 11 2027. Scored once, by tools/replay/sxl_final.js with --chance: whole-game player numbers, each game once, 90% intervals by game (seeded). "Late" is the last third of regulation.

IT PASSES ONLY IF ALL HOLD
1. Late, all player stats: average miss at least 1% less, interval clear of zero.
2. Late, all player stats: squared miss less, interval clear of zero.
3. Late: squared miss less than the base with a plain cut of what is still to come, the cut chosen to give the same average miss as the candidate's; interval clear of zero.
4. Points, rebounds and assists, each late: neither miss clearly worse. First and middle thirds, all stats: neither clearly worse.
5. Late: average miss of points, rebounds and assists together at least 1% less than "has + our number before the game x time left".
6. Late chances, situation by situation (regular or not, 0-11 / 12-19 / 20-29 / 30+ apart, over or under, by tenths): said against came at most half a point further off than the base's, and the 90% interval of the difference, by game, not wholly over zero.
7. Every sum still comes to its parts.
Fewer than 40 games with a player's number: no verdict, a hint only.
If it fails it is dropped for good. Whatever happens, this question is then spent for these games.
The days begin on Jan 5 because an older written rule (PREREG.md) may read basketball's player numbers to Jan 4.
Both scripts are kept in realora-lab-data/frozen (retest-base, retest-curve); ncaam_retest_port.js beside this file made the second from the first.
Frozen a second time on Dec 30 2026, the same day and before any of its games, when the owner had college's exact minutes put into the script: both scripts have them. Nothing else of the rule was changed.
