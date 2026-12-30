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

## A player with 0 to 4 games of their own (begun for 1.93.0, not built into the script)

`few_fetch.js`, `few_pack.js`, `few.js` (their heads say how). Games before Dec 24 2026 alone. The miss as a share of the league's usual for the position (100), over all stats of the sport that the usual exists for, on the newer games, looked at once:

| one game seen / two / three | the few games alone | (S + 5U) / (n + 5), the rule in play | men of the position who play and did alike |
|---|---|---|---|
| NBA | 139 / 111 / 98 | 94 / 89 / 84 | 92 / 87 / 84 |
| WNBA | 139 / 109 / 94 | 95 / 90 / 85 | 94 / 91 / 86 |
| NHL | 198 / 152 / 133 | 99 / 97 / 97 | 98 / 95 / 95 |
| NFL | 169 / 120 / 102 | 97 / 92 / 90 | 93 / 90 / 87 |
| men's college | 116 / 95 / 102 | 94 / 90 / 91 | 85 / 83 / 87 |

So the few games alone are the worst there is, and men who play alike are worth it in men's college alone, where the NBA's usual stands in for the league's own. On the older games a usual made of the college's own games, held the same way (E5), did as well as they did: 88 / 86 / 84 against their 88 / 88 / 87, and it needs no read. Still to run: E5, Ek and A2 on the newer games, once (`few.js HOLD ncaam`); every other column has been looked at there.
