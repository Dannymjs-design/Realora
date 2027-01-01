# Prompt for Grok — find more readings (paste everything below the line)

> **Of the past (1.99.0, Jan 1 2027).** This describes the reading of whole games, which the owner took out: Claude now reads only the games of his saved lines, from what the pages of Stats count (`CLAUDE.md`, "The reader"). The code it speaks of is in `git show 92b1042:real-predictor.user.js`. Kept for what it says of Real's data.

---

You're helping me improve **Real Predictor**, a browser userscript for the Real Sports app (realapp.com). For one game it collects everything Real's app shows: box scores, play-by-play, schedules, player game logs, splits, injuries, Real's polls and comments. It turns that into a briefing made of **readings**: one section each, like "MINUTES WATCH", "THREES, FREE THROWS & WHERE POINTS COME FROM" or "GAME FLOW". Claude reads the briefing and projects the score, every player's stat line, the score by half/quarter and team stats. After the game a review checks what was missed and asks for readings that would have warned.

I want you to find **new readings** that would make those projections more accurate. Basketball first.

## Read these first
- Every reading that exists now, per sport, and which projections it feeds: https://raw.githubusercontent.com/Dannymjs-design/Realora/main/READINGS.md
- Everything Real's app exposes (endpoints and fields), what the script already reads, and what it doesn't: https://raw.githubusercontent.com/Dannymjs-design/Realora/main/REAL-DATA.md
- The script itself, if you want the details (search for `moreReadings`, `playReadings`, `brief(`): https://raw.githubusercontent.com/Dannymjs-design/Realora/main/real-predictor.user.js

## Hard rules for every reading you propose
1. **Only Real's data.** It must be computable from what REAL-DATA.md lists: box scores, period scores, play-by-play (with play types, clock, score after each play, tags, shot locations where present), player game logs, team schedules and results, splits, standings, injuries, lineups, Real's polls and users' comments. No outside sites or APIs.
2. **No odds, no prices, no betting lines, no line movement, no betting splits or public money, no ATS/cover/over-under records.** The reading must be blind to the market. That's a firm rule.
3. **Be gentle with Real.** Prefer data the script already reads. If a reading needs new requests, say which ones and how many per game. A few extra GETs are fine; hundreds aren't.
4. **Don't repeat what READINGS.md already has.** If you want an existing reading taken deeper, call it a deepening and say exactly what to add.

## What the post-game reviews have been asking for (use as hints, then go well beyond them)
- **NBA:** team three-point variance; minutes in close games versus blowouts; injury-adjusted minutes (who takes a missing big's rebounds); small-sample players (project from team need at his position); a ball-handler's assist rate when trailing by 15+; second-half swings (outscoring by 10+ after the half); lead decay (giving back a halftime double-digit lead).
- **Women's college:** blowout minutes for the favourite's starters; three-point nights under 20%; how team steals spread across players; an offense's floor against top-25 / top-10 defenses; fourth-quarter margin when benches play; first-half share of a blowout favourite's points; assist share per team basket.
- **Men's college:** starters' minutes in games within 6 after the half; foul trouble load and free throws allowed; second-half fades after leading at the break; dependence on threes; second-half pace after a slow first half; trailing teams' second-half scoring.
- **Other sports:** NFL target share with the current healthy receivers, carry split when the QB is a backup, scoring bursts; soccer xG while trailing, penalty takers, keepers' goals allowed against expected; NHL shots by score state, power play against penalty kill, late goals.

## What I want back
**Basketball first (NBA, WNBA, men's and women's college): at least 25 readings.** Then at least 8 each for NFL / college football, NHL, soccer, MLB / college baseball, and 4 each for tennis, UFC and golf.

Use what you know from basketball analytics, and what sharp analysts and beat writers discuss on X, about what actually predicts player props, minutes, team totals, halves and quarters, and in-game swings. Only keep ideas that can be built from Real's data under the rules above.

For **each** reading, use exactly this format:

```
### NAME IN CAPITALS
Sports: nba, wnba, ncaam, ncaaw (the ones it applies to)
Kind: new | deepening of <EXISTING NAME>
Answers: the one question it answers, in a sentence
Feeds: which projections or markets it sharpens (player points/rebounds/assists/threes/steals, minutes, team total, game total, 1st half, a quarter, spread, live rest-of-game…)
Inputs: the exact Real endpoints and field names (from REAL-DATA.md), and whether the script already reads them
Method: step by step — what to count, over which games (last N, this season, vs similar opponents), thresholds, minimum sample, what to do with a small sample
Live: what changes when the game is in progress (if anything)
Example line: one line of what it would print in the briefing, with made-up numbers
Why it predicts: the evidence or reasoning, and how strong you think the effect is (small / medium / large)
Pitfalls: what could make it misleading (small samples, garbage time, blowouts, injuries, schedule strength…)
Priority: 1 (build first) to 3
```

End with a **ranked top 10 across all sports** (the ones you'd build first), and a short list of **data Real doesn't seem to expose** that would help a lot if it did.

Write it as one plain markdown reply I can copy back in one go.
