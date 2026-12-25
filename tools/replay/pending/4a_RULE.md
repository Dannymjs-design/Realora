# The remaster's four measured models: one clean look in January

Written and frozen on Dec 25 2026, before the first of these games was played. The four went out measured on older games: soccer's own clock,
football's own clock, basketball's own widths, hockey's totals. Each was fitted on public finals or play-by-play (ESPN, the NHL) and checked on
Real's games from before Dec 24. This is the one look at games none of them has seen.

**The two builds** come out of ONE script, the main of the day it is scored: with everything in, and with the one model taken out by the tests' own
helper, so nothing else can differ: `tests/_soc.js` `noSoc`, `tests/_fbc.js` `noFb`, `tests/_xs.js` `xsAsWas` (basketball and hockey: 1.79.0's
factor back, the rest of the widths and hockey's tightening out).

| model | games: every final Real lists that starts | what it is judged on |
|---|---|---|
| soccer | Jan 5 – Jan 31 2027 | totals and margins, before the match and each third |
| football | NFL Jan 5 – Feb 14 2027, college Jan 5 – Jan 25 2027 | totals and margins, before the game and each third |
| basketball | NBA, men's and women's college, Jan 5 – Jan 31 2027 | margins before the tip and in the 1st third; the NBA's totals too |
| hockey | Jan 5 – Jan 31 2027 | totals, before the game and each third |

**How**: `fetch.js`, `split.js --all-hold`, `recon.js`, `check_leak.js` into a folder of its own; `run3.js --set=hold --noprops --noteam --series=30 --tape
--step=600 --pstep=600` once for each build; `tape.js gate <sport> <out> <in>`. A game counts once in every cell; the figure of a model is the mean of its cells' likelihood
differences, each cell weighed alike, with its 90 % interval by game (a game's own mean over its cells).

**What follows**, decided now:
- the interval wholly under 0, or the mean at or under 0 and what we said at 85–95 no further from what came than without the model: it stays;
- the interval wholly over 0: it comes out (the helper's own lines, in the script), and that is the end of it;
- anything between: it stays as it is, and the release says "no clear answer on January's games";
- under 60 games: shown, never judged.
No constant is changed on these games, whatever they show. The WNBA has no games in January: its widths stand on ESPN's four seasons alone.
