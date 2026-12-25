# What the test of Claude's shorter instructions must print about the score

Written on Dec 25 2026, before that test exists. It is not a rule for a release: it says what the test has to show, so that one open question is
answered by it at no extra cost. **The question:** a pre-game score is half the panel's own model and half Claude's. NHL readings came out low
(about 1.2 goals on 23 of the owner's games), while the model alone is right to 0.07 goals on 523 finished games. Is it Claude's half, or chance?
Ten graded readings can't say (misses added up: Claude 56.7, the model 58.5, with no direction in them).

**From every reading of the test** (each finished game read twice before its start: today's instructions and the shorter ones, the same briefing):

- the three scores, away and home: Claude's half, the model's half, the blend. Read them through the script's own `blendOf(rec)`, never off `pred`: the
  quiet models' halves (NHL, both football leagues) are kept in the record's `mq`, not in `pred`.
- the final Real lists. NHL: with the overtime's or the shoot-out's one goal in it, as the reading is asked for. Soccer: the 90 minutes.

**Print, by sport, for each of the two instructions** and for each of the three scores (Claude, model, blend):

| line | total | margin (home less away) |
|---|---|---|
| games | n | n |
| how far off on average, with its sign (said less came), 90 % interval by game | x | x |
| how far off without a sign | x | x |
| the same sign line for the games said lowest, middle, highest (thirds by the blend's total) | x x x | |
| beaten by the other half in how many games | x | x |

then, once a sport: the two instructions' difference on the same games (Claude's half, with its sign and without, 90 % interval by game), and the
model's share of the blend that would have missed least on these games, with its interval. That share is shown, never taken from here.

**How it is read:** a half runs low or high only where its interval lies wholly to one side of 0 on 100 games or more; else "can't be told". NHL
first. Nothing is corrected on the games of this test: a finding is measured again on others, and a change of what Claude is sent or of how the
halves are weighed needs the owner's yes.

The readings of this test cost money (two a game). It runs only with the owner's yes to the sum, said beforehand.
