# tools/replay/est — the stat explorer's own estimate, measured (1.85.0)

The explorer shows a number for every stat, and a line of our own where Real gives none (`sxEst`, `sxOwnLine` in the script). These three files say what
that number is worth: each finished game of a player's, against what the script would have said from his earlier games alone. Like the rest of
`tools/replay`, they work in a folder of your own (`WORK/est`); **no answer of Real's is ever kept in this repository.**

| file | what |
|---|---|
| `fetch.js <sport> <from> <to> <days a read>` | every player's box lines, from Real's bulk list (`/explore/sport/{s}/playerboxscores/top`, `limit=3000`). Signed out, GET only, one at a time, 1.8 s apart, stopped for good by a 403 or a 429, 130 reads at most (`--max=`); `--dry` lists them. Needs playwright. |
| `pack.js <sport>` | those rows as each player's games, every number by the script's own `sxStatsAll` / `sxValP`. |
| `score.js [old\|new]` | the estimate scored (`sxEBase`, `sxEMid`, `sxEOver`; `--file=` another copy of the script), about 6 seconds. `score.js usual --sport=nba` prints the sport's row of `SX_EK` from the older part. |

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
