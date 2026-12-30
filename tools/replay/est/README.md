# tools/replay/est — the stat explorer's own estimate, measured (1.83.4)

The explorer shows a number for every stat, and a line of our own where Real gives none (`sxEst`, `sxOwnLine` in the script). These files say what
that number is worth: each finished game of a player's, against what the script would have said from his earlier games alone. Like the rest of
`tools/replay`, they work in a folder of your own (`WORK/est`); **no answer of Real's is ever kept in this repository.**

| file | what |
|---|---|
| `fetch.js <sport> <from> <to> <days a read>` | every player's box lines, from Real's bulk list (`/explore/sport/{s}/playerboxscores/top`, `limit=3000`). Signed out, GET only, one at a time, 1.8 s apart, stopped for good by a 403 or a 429, 130 reads at most (`--max=`); `--dry` lists them. Needs playwright. |
| `pack.js <sport>` | those rows as each player's games, every number by the script's own `sxStatsAll` / `sxValP`. |
| `score.js [old\|new]` | the estimate scored (`sxEBase`, `sxEMid`, `sxEOver`; `--file=` another copy of the script), about 6 seconds. `score.js usual --sport=nba` prints the sport's row of `SX_EK` from the older part. |
| `tonight.js --sport=nba [old\|new] [out\|rows\|st]` | (1.84.8) the projection before a game (`sxVrOf`: what a player should get tonight, times what comes of it) against that estimate, on the same games, by class. From `fetch.js`'s answers alone, a few seconds. |

## What came out (Dec 24 2026: 118 GETs, games up to Dec 23; the constants chosen on the older part, the newest scored once)

9,960 players, 123,500 of their games. The miss is the average distance between the number shown and what the player ended with.

| | games scored | our miss | against the season average | against the last ten | over our line | over the average's |
|---|---|---|---|---|---|---|
| NBA points | 2,453 | 4.87 | −0.7 % | −1.2 % | 51 % | 48 % |
| NBA rebounds | 2,453 | 1.92 | −0.9 % | −2.1 % | 50 % | 47 % |
| NBA assists | 2,453 | 1.40 | −1.3 % | −3.1 % | 50 % | 47 % |
| NBA threes | 2,410 | 0.98 | −0.3 % | −2.0 % | 45 % | 41 % |
| WNBA points | 1,377 | 4.57 | −0.9 % | −2.0 % | 51 % | 47 % |
| NHL shots | 5,775 | 1.01 | −1.2 % | −3.5 % | 50 % | 46 % |
| NHL goals | 3,080 | 0.34 | −16 % | −17 % | 23 % | 23 % |
| NFL receptions | 771 | 1.34 | −0.8 % | −0.9 % | 48 % | 47 % |
| NFL receiving yards | 771 | 18.9 | +0.5 % | +0.5 % | 54 % | 44 % |
| Soccer shots | 5,381 | 0.84 | −2.3 % | −2.8 % | 44 % | 40 % |
| MLB hits | 5,542 | 0.69 | +0.3 % | −2.8 % | 52 % | 47 % |
| MLB total bases | 5,542 | 1.20 | −6.6 % | −8.8 % | 47 % | 36 % |

Every stat of the sport together, against the season average: NBA −1.3 %, WNBA −1.6 %, NHL −5.8 %, NFL −3.8 %, soccer −9.8 %, MLB −8.9 %.

**What a lean is worth**, against the .5 nearest the player's own average (103,000 of the newest games):

| said | 50–55 % | 55–60 % | 60–65 % | 65–70 % | 70–80 % | 80 %+ |
|---|---|---|---|---|---|---|
| came in | 52 % | 57 % | 62 % | 67 % | 71 % | 89 % |

So a lean is said from 55 % up, and under that the number is "on the line". When it leans, its side came in: NBA 61 %, WNBA 60 %, NHL 62 %, NFL 61 %, soccer 61 %, MLB 64 %.

## What it does not say
- **Against a book's line it isn't known.** Real keeps no past line of a player's; the lines here are the players' own averages.
- A side's score has no estimate of ours. Tested against Real's own past totals and spreads with a side's own games, the leaning side came in: NBA totals 55 % (155 games, give or take 8), margins 55 %, NFL totals 60 % (± 11), margins 44 % (± 12), NHL totals 47 % (± 10): nothing better than a coin can be shown. A side's other stats (rebounds, shots on goal…): the miss 1–2 % under its average's, a lean of 55–60 came in 58 %, of 60–65 62 %.
- A filter's own games say next to nothing: home or away 0 %, one opponent 0.05 %, a teammate out up to 0.4 % off the miss, and taken at face value 4 to 30 % more of it. So the number goes n ÷ (n + 40) of the way to them.
- Last season's games are worth about 6 of this one's: 10 % off the miss before a first game, 6.6 % after one or two, 2.3 % after three to five.
- A part of a game was tested on basketball points alone (our line gone over 46–62 % of the time, the average's about 42 %), college by its own two leagues with the NBA's and the WNBA's constants (1,290 games: a lean of 55–65 came in 59 % and 63 %). Stretches by the clock, tennis, golf and fights: not tested. These, the sides and the filters were looked at with one-off scripts that are not kept here.

## The projection from tonight's surroundings (1.84.8, Dec 25 2026)
The line of our own stands on the estimate above, as before. A player's **projection** no longer does: it is what they should get tonight (minutes, throws, carries, targets) times what comes of one, both learnt from their newest games most, moved by who is out, by what the
other side allows, and in hockey, soccer and football by the margin to expect. Every constant was chosen on the older part; the classes were set before anything was looked at; the newest part was scored once, on the frozen build. Change of the miss, who sits out known, and how often a lean of 55 % and more came in:

| | games | miss | the same role | a role up | a teammate out | a lean came in |
|---|---|---|---|---|---|---|
| NBA points | 2,883 | −1.8 % | −0.4 % | −10 % | −5 % | 57 → 60 % |
| NBA points, rebounds, assists | 2,883 | −3.0 % | −1.2 % | −11 % | −8 % | 58 → 62 % |
| WNBA points, rebounds, assists | 1,738 | −4.2 % | −1.8 % | −21 % | −12 % | 56 → 62 % |
| NHL shots | 5,985 | −0.8 % | −0.7 % | +0.4 % | −1.6 % | 61 → 61 % |
| NHL hits | 5,985 | −2.3 % | −2.4 % | −3.1 % | −2.6 % | 64 → 66 % |
| Soccer passes | 5,890 | −4.9 % | −2.0 % | −22 % | −4.3 % | 56 → 63 % |
| …the eleven known | 5,819 | −24 % | −17 % | −41 % | −15 % | 56 → 77 % |
| Soccer shots, the eleven known | 5,819 | −8 % | −5 % | −15 % | −8 % | 63 → 69 % |
| NFL passing yards | 101 | −9.9 % | +2 % | few | few | 59 → 62 % |
| NFL carries | 303 | −5.9 % | +1 % | −14 % | −21 % | 52 → 64 % |
| NFL receiving yards | 730 | −0.8 % | −0.8 % | −0.4 % | +1.9 % | 57 → 58 % |
| College football passing yards | 166 | −12 % | +0.5 % | −32 % (13) | −28 % (20) | 60 → 65 % |

Every count together, a lean of 55 % and more: NBA 60.8 → 62.5 %, WNBA 60.4 → 63.2 %, NHL 65.2 → 65.9 %, NFL 57.9 → 60.2 %, college football 57.8 → 62.3 %, soccer 66.4 → 67.5 %.

What it does not say:
- For a player whose role hasn't changed it is hardly better than an average (0 to 2 %): most of a miss is the night itself. The gain is in roles that changed and in who is out.
- Basketball's gain needs Real's injury notes: knowing only who missed the last game, NBA points −0.3 %.
- With three weeks of evenings held, which is what a panel new to it has, NBA points −0.8 % (+0.8 % in the same role); with six weeks, the figures above.
- It did no better, so the old number stays (`SX_VRX`): NFL passing touchdowns, quarterback rushing yards, rushing and receiving touchdowns together; hockey and soccer goals, soccer assists, expected goals and touches; eleven counts of college basketball, whose constants are the NBA's and the WNBA's, not fitted.
- It did not earn a place: rest, back to back, home and the margin in basketball, what a side allows by position. Bowl games are too few to say. Baseball was out of season.
- A quarter or a half moves as the whole game does; that was not tested.

## The chance of a long number (1.84.32)

How many more in 100 went over a line of our own than the estimate said (minus: fewer), on the same games; now with three tenths of the even curve (`SX_ETW`), chosen on the older games, looked at once on the newest.

| | older games | before → after | newest | before → after |
|---|---|---|---|---|
| NBA points | 5,091 | 1.7 → −0.2 | 1,870 | 2.8 → 1.0 |
| NBA points + rebounds + assists | 5,091 | 0.7 → −0.7 | 1,870 | 1.7 → 0.4 |
| WNBA points | 3,715 | 1.6 → −0.3 | 1,372 | 0.7 → −1.2 |
| WNBA points + rebounds + assists | 3,715 | 1.6 → 0.2 | 1,372 | 0.8 → −0.6 |
| Soccer passes | 10,639 | 2.3 → 0.5 | 4,418 | 2.9 → 1.1 |
| NFL receiving yards | 1,279 | 1.9 → −0.9 | 216 | 1.1 → −1.8 |
| NFL rushing yards | 569 | 2.2 → −0.7 | 94 | 5.4 → 2.4 |
| NFL rushing + receiving yards | 1,491 | 4.0 → 1.4 | 254 | 2.9 → 0.1 |
| NFL passing yards | 202 | 4.8 → 3.5 | 31 | −2.1 → −3.2 |
| NFL passing + rushing yards | 608 | 11.6 → 8.0 | 98 | 9.9 → 6.1 |

The projection is the same number before and after. The misses squared are a hair smaller or the same. Points + rebounds and points + assists were no better with it and keep the count's curve.

## A player with 0 to 4 games of their own (1.93.0, `sxLdP`)

`few_fetch.js`, `few_pack.js`, `few.js` (their heads say how). Games before Dec 24 2026 alone. The miss as a share of the league's usual for the position (100), over all stats of the sport that the usual exists for, on the newer games, looked at once:

| one game seen / two / three | the few games alone | (S + 5U) / (n + 5), the rule in play | men of the position who play and did alike |
|---|---|---|---|
| NBA | 139 / 111 / 98 | 94 / 89 / 84 | 92 / 87 / 84 |
| WNBA | 139 / 109 / 94 | 95 / 90 / 85 | 94 / 91 / 86 |
| NHL | 198 / 152 / 133 | 99 / 97 / 97 | 98 / 95 / 95 |
| NFL | 169 / 120 / 102 | 97 / 92 / 90 | 93 / 90 / 87 |
| men's college | 116 / 95 / 102 | 94 / 90 / 91 | 85 / 83 / 87 |

So the few games alone are the worst there is, and men who play alike are worth it in men's college alone, where the NBA's usual stood in for the league's own. A usual made of the college's own games (`few_usual.js` prints it: `SX_LDP`), held the same way, is as good and needs no read. The miss again as a share of the pros' usual (100):

| games seen: none / one / two / three / four | held to the pros' usual | held to the league's own (built) | the few games alone |
|---|---|---|---|
| men's college, newer games, looked at once | 100 / 95 / 91 / 87 / 78 | 98 / 88 / 85 / 83 / 77 | . / 121 / 101 / 91 / 78 |
| women's college, older games | 100 / 93 / 87 / 84 / 82 | 95 / 87 / 83 / 81 / 78 | . / 127 / 104 / 93 / 86 |
| women's college, newer | 100 / 94 / 89 / 84 / . | 97 / 89 / 86 / 81 / . | . / 117 / 97 / 83 / . |
| college football, older | 100 / 94 / 91 / 91 / . | 90 / 88 / 89 / 88 / . | . / 140 / 117 / 106 / . |
| college football, newer | 100 / 95 / 94 / . / . | 95 / 93 / 90 / . / . | . / 142 / 119 / . / . |

**The first game somebody gets** (`few_first.js`: their side had played three and more, they none). Not the usual man's minutes: 9 in the NBA (the usual man 22), 10 in the WNBA (21), 8 in men's and women's college (15 to 21), hockey 11 forwards and 14.6 defence (15 and 19), soccer 30 midfield, 40 defence, 20 forwards (63, 71, 50). What they do a minute is about the usual (most of the counts 0.8 to 1.2 of it; a hockey centre's points half, their hits double). Football, as a share of the position's usual day: QB .25, RB .4, WR and TE .5, DL .65, LB .3, DB .4, K .45 (`SX_LDM`, `SX_LDF`).

## A side's counts from 0 to 4 games (1.93.0, `sxLdC`)

`few_sides.js`, on sides' boxes from before Dec 24 2026. The miss as a share of the league's own usual (100), games seen none / one / two / three / four; the newer games looked at once:

| | the few alone | the pros' usual with five games' weight, as it was | the league's own with eight, moved by the conference's level | the same without the level | sides that score and allow alike, eight |
|---|---|---|---|---|---|
| men's college, older | . / 218 / 164 / 138 / 122 | 161 / 145 / 137 / 129 / 120 | **96 / 95 / 94 / 94 / 93** | 100 / 97 / 96 / 95 / 94 | 96 / 97 / 97 / 96 / 95 |
| men's college, newer (4 games: 4 sides) | . / 168 / 136 / 125 / 116 | 146 / 124 / 118 / 119 / 136 | **98 / 96 / 96 / 97 / 87** | 100 / 97 / 96 / 97 / 88 | 98 / 95 / 96 / 95 / 86 |
| women's college, older | . / 145 / 134 / 126 / 110 | 116 / 105 / 100 / 100 / 91 | **80 / 79 / 85 / 87 / 84** | 100 / 92 / 89 / 89 / 86 | 84 / 80 / 85 / 89 / 86 |
| women's college, newer (3 games: 10 sides) | . / 152 / 119 / 91 / . | 126 / 115 / 103 / 91 / . | **91 / 91 / 88 / 79 / .** | 100 / 96 / 92 / 86 / . | 91 / 91 / 88 / 79 / . |
| college football, older | . / 209 / 147 / 126 / 123 | 142 / 131 / 120 / 115 / 111 | 96 / 98 / 97 / 97 / 99 | **100 / 100 / 99 / 97 / 98** | 97 / 103 / 99 / 99 / 99 |
| college football, newer (3 games: 26 sides) | . / 190 / 145 / 117 / . | 132 / 124 / 119 / 118 / . | 101 / 101 / 102 / 101 / . | **100 / 99 / 99 / 98 / .** | 102 / 102 / 102 / 100 / . |

In bold what is built. College football's level helped by a hair on the older games and cost as much on the newer: it was left out, and that choice was made after the newer games were seen. The pros keep their own usual with eight games' weight, older games then newer: NBA 100 / 103 / 100 / 100 / 100 and 100 / 97 / 97 / 95 / 93, NHL 100 / 100 / 94 / 92 / 91 and 100 / 99 / 98 / 95 / 96, NFL 100 / 100 / 97 / 98 / 102 and 100 / 102 / 101 / 105 / 104: no better than the usual alone there, the few games shown as part of it.

The owner's idea, sides that play alike and have more games, came out level with the conference's level (within two points in the hundred, and either way) and would want forty sides' boxes read for one page; so the level stands for them. The levels are `HOOPS_TIER`'s as they are (never refit); what a point of level is worth of each count is `SX_LDS`' second number. Sides of no first-division conference: 26 boxes of men's college gave 21 baskets, 7 threes and 28 rebounds, which is 30 under the average by that rule, not the 42 the margin has; it stops at 30.

## The rest (1.93.0)

- **The largest lead** (`sxLdMax`): the highest point of a walk that ends at the projected margin. A straight line through 524 NBA game-sides: 12.6 in an even game and 0.51 more for each point of margin; the walk says 11.9 and, 10 points up, 17.8. Men's college, 314: 10.1 and 0.79; the walk 10.6 and 16.5. A side's own average of its leads told no more than the margin did (the average miss after 5 games 7.71 against 7.42, after 10 7.45 against 7.50).
- **Overtime alone** (`sxLdOt`): the whole game's number times overtime's share. Points in basketball as `OT_HOOPS`; hockey by its goals a minute; college football's points by `GRID_MODEL`'s 12 for the two sides (11 overtimes of 2026 had 13.3), its yards and plays 5 and 8 in 100 of regulation's by the plays of the same 11; baseball 1.24 extra innings and 2.8 runs by the two in 41 games. By the clock alone, not measured: soccer's half hour, the NFL's counts, a player's minutes in it.
- **Fights** (`SX_LDU`): 52 of Nov 14 to Dec 12 2026, round by round as Real has them (104 fighters, 274 rounds): 46.5 significant strikes a fighter and fight, 17.6 a round. Fewer than five counted fights are held to that with the players' five.
- **Not measured:** how far off the numbers of fights, tennis and golf are (their own record held to an even one, their own averages), and soccer's fouls, offsides and kinds of shot, whose usual is of 22 matches of Dec 19 and 20 2026.
- `blanks.js` says of a page that is open which numbers its own estimate has none for, what `sxLd` gives there and what is left.
