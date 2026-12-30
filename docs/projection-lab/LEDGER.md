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

## H4. Men's college basketball: the blowout rule it never had (written Dec 29, before the test)
- **Seen**: the rule that takes starters off in a one-sided last quarter runs only where a game has four periods; men's college has two halves, so it never runs. At three quarters of the way with 20 or more between them (last 60 games), 3.1 points a player expected to come, 2.0 came; under 20 apart 3.1 and 3.0. Men's college is level with the best simple rival in every third, where women's college is 16% better late.
- **Idea**: the same rule, the same curve (RO_R, untouched), over the last ten minutes. Stat Explorer alone: the readings' numbers must not move (the same function serves them), so it is asked for by a mark only Stat Explorer sets.
- **Judged**: real code, frozen 1.89.0 against the candidate, every graded men's game (295), each game once; nothing in it is fitted. The newest third is shown apart.
- **Pass**: points, rebounds, assists and the other player stats together at least 1% less average miss in the last third, 90% interval clear of zero; no third and no stat clearly worse; at least 1% better than the best simple rival late; the checks hold. Then a rule for last season's shut games ("player props in play: clean"), run once.
- **Result, version one** (295 games, 272 with players' numbers; frozen build against candidate): all player stats together, last third, average miss 9.48% less [8.35, 10.67], squared 0.86% less [0.54, 1.17]; middle third 1.72% less; first third and the sides unmoved; close games unmoved. Against the best simple rival late: points 10.4% better, rebounds 11.7, assists 10.9. An independent recount agrees. **NOT TAKEN as it is**: (1) it goes too far: regulars, 20 to 29 apart, 4 to 10 minutes left, 2.22 to come before, 1.07 now, 1.65 came; (2) late chances grow too sure (75 came 75, now 71; 85 came 85, now 81); (3) a sum is not its parts for 3 players (543 moments by the checker's measure; none before in men's college, though untouched women's college has 53 and college football 375: a fault of its own, to be traced).

## H4b. The same rule on college's own curve (written Dec 29, before its test)
- **Curve**, from the oldest 196 games (to Dec 4) alone: what regulars really had left in the last ten minutes against no rule at all: 1 to 12 apart, 0.86 at 17, 0.72 at 22, 0.58 at 27, 0.48 at 32, 0.44 at 40, 0.38 from 50. (The newer games' ratios were printed beside them, milder still at 15 to 25 apart; they are not used.)
- **Judged** on the newest 99 games (Dec 5 to 23). **Pass**: last third, all player stats, at least 1% less average miss than the frozen build, interval clear of zero; squared miss no worse than version one's; and the late chances no less honest than version one's.
- **Result** (98 newest games, Dec 5 to 23, frozen build against candidate): all player stats together, last third, average miss 7.39% less [6.00, 8.89], squared 0.87% less [0.51, 1.29] (version one: 0.33%); middle third 1.17% less. Points 8.7% less, rebounds 8.5, assists 7.2. Late chances: 75 came 72, 86 came 83 (version one 70 and 81; the frozen build 75 and 86: **still a little too sure where the frozen build was honest**, though log loss is better, 0.3182 against 0.3234). **PASSES its written mark.** Not yet accepted: the sums that are not their parts, the jump count, the rival table, a breaker's rerun and the shut games are still to come.

## H5. A repair: a basketball player's minutes no longer depend on which stat was asked first (written Dec 29, before its test)
- **Seen**: the minutes a player's rest is spread by are remembered from the first stat asked of them, and each stat may have been made with its own. Near the 20 minutes where the blowout rule starts, a sum fell under it and its part did not: 1 player in women's college on the untouched build, 3 in men's college once H4b is in.
- **Repair**: always the minutes the points were made with, whatever is asked first.
- **Pass** (a repair): the sums hold in men's and women's college; asked in another order the numbers are the same (a test that fails before and passes after); no basketball league's players clearly worse, last third or middle.
- **Open, not counted against the script**: college football's rushing + receiving left a half out for 7 players in 264 games, each time as the rebuilt box went back (53 yards to 32). The rebuild is suspected; not proven.
- **Result**: every sum holds, men's college with H4b (295 games; 509 broken before), women's college (295; 53 before) and the NBA (439). Players' average and squared miss unmoved in all three (0.00%). H4b with it still passes: 7.40% less late miss on the newest 98 games [6.00, 8.89]. **Harm and sums: PASS. Still owed**: the test that asks in another order (fails before, passes after), written when it goes into the script.

## H6. Women's college on the college blowout curve (written Dec 29, before its test)
- **Seen**: women's college runs on the NBA's curve, which takes college regulars off too much. Oldest 196 games (to Dec 3), last ten minutes: regulars got 1.29 times what was expected 20 to 24 apart, 1.65 at 30 to 34, 2.17 at 40 to 44. Against no rule at all they kept 0.76 at 15 to 19, 0.70, 0.54, 0.47 at 30 to 34: men's college's curve (H4b: 0.86, 0.72, 0.58, 0.48) nearly to the digit, and it was made without a women's game.
- **Idea**: H4b's curve as it stands, nothing fitted again, for women's college too; Stat Explorer alone.
- **Judged** on the newest 99 women's games (from Dec 4). **Pass**: all player stats, last third: squared miss at least 1% less with the interval clear of zero, average miss not clearly worse, and the late chances nearer to what came. (The curve is about the size of a mean and the build is too low, so the average miss, which rewards a low number on small counts, may not move. That is why the squared miss is named here, before the test.)
- **Also seen, for later (H7)**: players off the bench get 0.55 of what is expected of them when it is within 4 points, and 1.6 to 2.3 times it from 35 apart. No rule covers them.

## H7. College's bench: sits in a close finish, plays in a rout (written Dec 29, before its test)
- **Seen**, the older 392 games (men's to Dec 4, women's to Dec 3), last ten minutes, against their usual rate: 8 to 13 usual minutes 0.58 within 4 points, 1.33 at 25 to 29 apart, 1.86 from 40; 14 to 19 minutes 0.67, 0.85, 1.30; under 8 minutes 0.26, 3.1, 5.0. Men's and women's alike. No rule covers them.
- **Form, chosen on those games alone** (made on one half, judged on the other, both ways): a table of usual minutes by margin, for players under 20 minutes, pulled toward 1 where games are few, fading out over the 20 minutes before. Dropped there: the same table for regulars too (squared miss 1.5% less, average miss 1.4% more); only its cuts (average miss better, but it would leave the bench too low in routs knowingly).
- **Judged** on the newest games (men's from Dec 5, women's from Dec 4) against H6. **Pass**: players off the bench (under 20 usual minutes), last third: average miss at least 1% less with the interval clear of zero and squared miss not worse; all players together not worse on either; the sums hold; the unexplained jumps no more than 2% up.
