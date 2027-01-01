# H25: who plays the end of an NBA game (written Jan 1 2027, 01:50 UTC, before any result of these games was looked at)

Candidate: the 4th quarter's minutes by the margin and by who is on the floor, and a 4th quarter's share no longer cut twice, md5 c035c77ac3cc6f821a0de9ae899eb6d1
Base: untouched 1.96.0 md5 9ab639e9afcea1ab0a112386301829f8
Games: nba 2025-10-21..2025-12-31
Question: a player's number in play, NBA (the successor of H10, which was made and tried on this season's games to Dec 23 2026)

What is changed: `RO_END` / `roEnd` in `roFl` (nine weights) and `SX_EM` in `sxNbW` (four). Both were made on 437 games of this season to Dec 23 2026. No game of October to December 2025 was used for H10 or for this. The base's prices of these games are being made as this is written; nobody has opened them.
Scored: every game of those days that can be rebuilt (about 490), whole-game player numbers, each miss a share of the number before the game, each game once, 90% intervals by game (seeded), the grid's moments only. Once.

IT PASSES ONLY IF ALL HOLD
1. 4th quarter, points, rebounds, assists, shots tried and points + rebounds + assists together: squared miss at least 1% less, interval clear of zero.
2. The same: average miss not worse (the interval's upper end at or under zero).
3. No third of the game clearly worse on either miss, all five together; none of the five clearly worse in the 4th quarter on either miss.
4. 4th quarter, against a plain twin: the base with what is still to come multiplied by one constant, the constant chosen on these very games to suit the twin best. The candidate's squared miss is less, interval clear of zero.
5. In no eighth of the game, all five together, clearly worse on either miss than the number before the game standing still, nor than "what he has + our number before the game x time left".
6. Every sum still comes to its parts.
Told beside it, no mark: how often the number jumps by 10% and more from one look to the next, both builds; free throws tried and turnovers in the second eighth of the game, where this season's games said 0.3% worse than "has + pace" (a fault only if these games say so too).
If it fails it is dropped, and these games are spent for this question.
