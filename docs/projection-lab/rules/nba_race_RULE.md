# H26: the race against himself guides the live number, NBA (written Jan 1 2027, 01:50 UTC, before any result of these games was looked at)

Candidate: the script of nba_live_end_RULE.md (or, if that fails, untouched 1.96.0) with the race laid over its live number, md5 c035c77ac3cc6f821a0de9ae899eb6d1
Base: the same script without the race; untouched 1.96.0 md5 9ab639e9afcea1ab0a112386301829f8
Games: nba 2025-10-21..2025-12-31
Question: a player's number in play guided by what they added from this same point on in their past games

The race, frozen: a player's games of the same season before tonight, the newest 20, three at least. In each, at tonight's minute of the game's clock: how many they had, and how many they added from there to the end (overtime with it). Each game weighs exp(-0.5 x (count then - count now)^2 / (2 x sqrt(max(1, number before the game / 2)))^2) x exp(-0.5 x (margin then - margin now)^2 / 20^2), a quarter of it where their part was another tonight (started or not). What is still to come = (16 x the live number's own + the sum of weight x added) / (16 + the sum of weights). Whole to five eighths of the game, fading in a straight line to nothing at seven eighths. Chosen on this season's games to Dec 23 2026 (its newer half said 1.3% less squared miss, its older half 0.7%).
Scored: points, rebounds, assists, shots tried, points + rebounds + assists; each miss a share of the number before the game, each game once, 90% intervals by game (seeded), the grid's moments only. Once.

THE OWNER'S MARKS. IT PASSES ONLY IF ALL HOLD
1. Whole game: squared miss at least 1% less than the base, interval clear of zero.
2. Whole game: average miss not worse (the interval's upper end at or under zero), and in no third clearly worse on either miss.
3. In no eighth of the game clearly worse on either miss than the number before the game, nor than "what he has + that number x time left".
AND FOR THE NUMBER TO MOVE BY IT
4. It beats its twin that knows no race: 45 games' weight of the live number's own rest against the plain average of the same past finals times the share of the clock left, faded alike. Squared miss less, interval clear of zero.
5. Every screen that shows the number can work it out from what it holds: a row of the main screen, a saved line, the other device and Edge, not the opened page alone. If not, the race is shown beside the number and does not move it, whatever 1 to 4 say.
Fewer marks than all: shown beside, and this question is spent for these games.
