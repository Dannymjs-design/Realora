# Step 1L — the stat page learns from its own misses (his words of Dec 25 2026, evening)
"Learning system for Stat Explorer: Main Realora has a learning system—not sure if Stat Explorer uses the same learning system, but it should have one too, learning from the mistakes it made when its last projections were wrong."
Also ASK.md, point 5: "Grade Stat Explorer's own pre-game/period projections against final/period boxes and feed shrunk error corrections back into `sxVr*` / `sxNbOf` with small-sample overfitting guardrails."

It was number 3 of the eight things left out of the plan, because learning only from what he opens gives under one number a week a cell. His newer words put it in. What makes it workable: grade every number of ours, not only those he opened.
Comes after step 1's (b) and (c), which keep and grade; ships after them, in its own version.

## What it learns from
- At a game's listed start, our estimate for every player of the evening whose rows the main screen already holds (`ownNum`, no read of its own; 10 games held at least), the sport's main stats, whole game; a quarter, half or period where the panel holds
  it. Plus everything step 1 keeps from his pages. On an NBA night that is hundreds of numbers, not three.
- Graded as step 1 grades. Only sums are kept for the learner: sport x stat x part: how many, said, came, squared error, and the plain average's and the corrected number's own misses. A few KB. The rows of step 1's limit (2,000, 0.25 MB) hold for all.
- A player who didn't play counts for nothing. A teammate's late scratch: kept apart by its reason code, so the learner doesn't learn a missing star as a bias.
## What it does
- One factor for sport x stat x part: came over said, drawn toward 1 by k, at most a few per cent, older nights weighing less. Off under a least count, and off while it lies within two standard errors of 1.
- It switches itself (his standing wish: "i want it automatically switched cause i don't like coming back to chat to check up on it"): each number is graded with and without the factor; the factor counts only while "with" has missed by less over
  the games since. No setting.
- His own player: his newest games are in his next number already (the averages are made of them). Measure once whether a player's own last misses, shrunk, add anything beyond that; expected nil.
- It works before the game and, through the pre-game number, in the live one. It never touches a reading's numbers, a line of Claude's, the main learner, a chance on a card of the Game tab.
## What he sees
- The why under the number, where there is room now: "+4 % from our own misses". On the record page's folded line of step 1: "learned from 1,240 numbers: assists +4 %, first-quarter rebounds −6 %; the rest are right". Nothing else.
## Stays shut
Nothing of it to Claude, the review, the readings' learners, Edge, the problem log, the watch log. `v171_sx_guard_unit` and `v180_home_guard_unit` as they are but for the counted writes, with a comment.
## Proof before it ships
1. RULE.md first: k, the least count, the cap and the half-life fitted on the older 70 % of the tuning evenings (this season before Dec 20, not in HOLDOUT.json), walked through night by night with `tools/replay/est`, the learner knowing only the nights before.
2. ONE deciding figure: the average miss of all numbers, with against without, on the newer 30 %, paired by game, 90 % range. A sport it makes worse by more than 2 %, or clearly, doesn't get it.
3. No gain: the record ships, the correction is there but off, and switches on by its own record alone. Say so to him plainly: the rules were fitted on thousands of games, so their average miss may already be near nothing, and what is left is chance.
Known beforehand (r13/learner/REPORT.md, r13/explorer/REPORT.md): quarters stand at the floor within 0.7 %; most of a miss in one game is chance: 3 rebounds said for a quarter come to 1 or fewer about one time in five.
