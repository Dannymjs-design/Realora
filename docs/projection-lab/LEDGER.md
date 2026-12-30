# Projection lab: every idea tried

Totals only, no Real data. Hypothesis, metric and pass mark are written before the test.

| # | idea | written before the test | games | before | after | 90 % interval | breaker | outcome |
|---|---|---|---|---|---|---|---|---|

## H1. NBA, the 4th quarter: who finishes a close game (written Dec 29, before any test)
- **Seen** (439 games, all of them): in the 4th quarter with the margin within 12, a starter on the floor ends 0.75 to 1.1 points above our number with 4 to 12 minutes left; bench players on the bench end 0.2 to 0.3 below; at 21+ apart hardly anything for starters. Free throws tried 0.2 to 0.3 a player too few.
- **Idea**: what is still to come (never what he has) times a small table: starter or bench, on or off the floor, margin (0-5, 6-12, 13-20, 21+), time left (12-8, 8-4, 4-2, under 2), by stat, held hard to 1.
- **First look**: the table fitted on games to Nov 30 alone, judged on Dec 1 to 23, each game once, 4th quarter only. These games were in the look that raised the idea, so passing is only leave to build it, never the proof.
- **Pass**: points, rebounds, assists, shots and free throws tried together at least 1% less average miss, the 90% interval by game clear of zero; root mean square no worse; none of the five clearly worse.
- **Result: FAILED as written.** Fitted on 292 games, judged on 147. Held to 1 with 10, 40 and 120 games' weight, the average miss of the five is 1.9%, 1.6% and 1.1% WORSE (intervals clear of zero). Not built.
- What it showed all the same: the squared miss is 6% smaller (points 6.0, shots 6.8, points+rebounds+assists 7.8); the average miss is smaller for shots (2.1%) and points+rebounds+assists (1.7%), level for points, rebounds and assists, 5.4% worse for free throws and 1.0% for threes. A lopsided number (mostly 0, now and then 6) has its average well above its middle: putting the average right makes the usual miss larger. So the shortfall is real, and a table by stat is not the repair. Next: is it the minutes (H2)?

## H2. NBA: a side's minutes still to come add up to five times the clock (written Dec 29, before the test)
- **Seen** (55 games): the minutes expected of everyone on a side, added up, are 9.3 [8.7, 10.0] short of the clock with 8 to 12 minutes left, 5.9 with 4 to 8, about 8 to 10 in the first three quarters. A wrong input, not a matter of taste: five are on the floor at every moment.
- **Idea**: each player's expected share of the time left, moved together on the scale of odds until a side's shares add up to five. Nobody above the clock, nobody who is out given anything. No number in it is fitted.
- **Metric**: the miss of the minutes, by game, over all four quarters; then points, rebounds, assists, shots and points+rebounds+assists with what is to come moved by the same factor.
- **Pass, first look (outside the script)**: minutes at least 2% better with the interval clear of zero, and the five stats together at least 1%. Then it is built and graded with the real code on all 439 games against the frozen build and the best simple rival, and the final proof is a rule on games nobody has looked at.
- **Result: FAILED as written.** 53 games: the five together 2.3% worse [1.4, 3.5], the minutes 2.1% worse [-0.2, 4.8]. The shortfall sits with the starters; adding up by odds lifts the bench as well, which already stood too high. Not built.

## H3. How sure a player's chance is, in play (written Dec 29, before the test)
- **Seen** (said against came, all games): NBA players in the last third 75 comes 71, 65 comes 61; NFL players in the first third 65 comes 71, 75 comes 78, in the middle 75 comes 79; NHL about right.
- **Idea**: the log of the odds times one number a sport and third of the game, nothing else. The projection itself does not move.
- **Look**: fitted on the older two thirds of the games by date, judged on the newest third; log loss and Brier, each game once.
- **Pass, first look**: log loss at least 1% smaller with the 90% interval clear of zero, Brier no worse, in a sport and third; elsewhere left alone. Then built and proved on games nobody has looked at.
- **Result: FAILED as written.** Best: NHL last third 0.29% less log loss [-0.64, 0.06] (91 games); NBA at most 0.09% (147), NFL 0.16% (75). The chances are about as honest as one number can make them. Not built.
