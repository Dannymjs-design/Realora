# Fable's number 1 — college basketball's pre-game margin by who each side played (HOOPS_TIER). Written 10:05 UTC Dec 24 2026, before any game of Dec 24 or later was opened.
Candidate p1.js md5 61dc13d029cc44c0fe0efdbb1c4d53cb against main1790.js (13438ed's script). Levels from results to Dec 23 (ESPN's scoreboards), so games before Dec 24 are a bug check only (cmp.js, S_*.md).
Scored ONCE on finals starting Dec 24 00:00 – Jan 4 24:00 Eastern: run3.js --series --noprops --noteam, each arm its OWN pre-game numbers (they are the idea; no --priorFrom), the base's lines, the same sigma; tools/replay/asof.js hands both arms the opponent's conference (its FOOT set with ncaam / ncaaw). cmp.js's numbers, 90 % bootstrap over games.
Men's and women's college each on its own; under 15 games: not judged, it waits for more games.
A league PASSES when none of these holds:
 a. the pre-game margin's average miss is higher with its interval wholly above 0;
 b. real points a projected point end farther from 1 than the base's AND the miss is not lower (January men's: the miss may hardly move, the slope is what shows it);
 c. the win chance's Brier, at the tip or in the first third, is higher with its interval wholly above 0;
 d. the live margin's miss in the last third is more than 5 % higher with its interval wholly above 0;
 e. the total moves by more than its overtime share (over 1 point at any moment), or an NBA / WNBA number moves at all.
Shown, deciding nothing: the boomerang and turns of the margin (a number that starts in the right place crosses its start more often than one that starts short and drifts away).
A league that fails is taken out (its HOOPS_TIER row off); nothing is tuned again on these games.
