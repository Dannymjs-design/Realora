# Final test: men's college player numbers in play (written Dec 29 2026, before any of these games was read)

Candidate: the college blowout curve, the repair and the soft border (H4b + H5 + H8) md5 8ed13de95d5ba01052c3d6653fb23963
Base: untouched 1.89.0 md5 15446311e8a8ab5d3d9f6e7e1f90617b
Games: ncaam 2026-01-01..2026-04-10
Question: player props in play

What is changed: the regulars' share of the last ten minutes when the sides are more than 12 apart (nothing else moves but the sums the repair mends). Nothing was made from these games.
Games taken: up to 300 finals of those days, spread evenly by date by fetch.js (--target=300), all that can be rebuilt. The players' past is that season's own box rows to the day before. No season before it is given to either build.
Scored once, by tools/replay/sxl_final.js, whole-game player numbers, each game once, 90% intervals by game (seeded). "Late" is the last third of regulation.

IT PASSES ONLY IF ALL HOLD
1. Late, all player stats: average miss at least 1% less, interval clear of zero.
2. Late, all player stats: squared miss less, interval clear of zero.
3. Late: squared miss less than the untouched build with a plain cut of what is still to come, the cut chosen to give the same average miss as the candidate's; interval clear of zero.
4. Points, rebounds and assists, each late: neither miss clearly worse. First and middle thirds, all stats: neither clearly worse.
5. Late: average miss of points, rebounds and assists together at least 1% less than "has + our number before the game x time left".
6. Late chances, situation by situation (regular or not, 0-11 / 12-19 / 20-29 / 30+ apart, over or under, by tenths): said against came no further off than the untouched build's.
7. Every sum still comes to its parts.
Fewer than 40 games with a player's number: no verdict, a hint only.
If it fails it is dropped, whatever the reason, and this question is spent for these games either way.
