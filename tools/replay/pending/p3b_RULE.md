# Fable's number 3b — the NBA's pre-game margin by games played (HOOPS_GM). Written 11:00 UTC Dec 24 2026, before any game of Dec 24 or later was opened.
Candidate p3b.js md5 fe7793e5278bfa9b7477acca4b3a8bd8 (d5b5e4a:pair/p3b.patch on 13438ed) against 13438ed's script. If 1.79.0's numbers have moved on main by then, the patch goes on the main of that day and both arms are that main with and without it.
NOT scored on Dec 24 – Jan 4 (about 90 games: too few to see its December–January effect). Scored ONCE on NBA regular-season finals starting Feb 1 00:00 – Feb 28 24:00 Eastern (about 170). Nothing changed in the meantime.
run3.js --sport=nba --series --noprops --noteam, each arm its OWN pre-game numbers, the base's lines, the same sigma; cmp.js, 90 % bootstrap over games.
PASSES only when the pre-game margin's average miss is lower AND the win chance's Brier at the tip is not higher, and none of these holds:
 a. the live margin's miss or the win chance's Brier in any third is higher with its interval wholly above 0;
 b. the live margin's miss in the last third is more than 5 % higher;
 c. the favourite is over-said late by more than 1 point beyond what the base says (one-way toward the favourite);
 d. the total moves by more than its overtime share (over 1 point at any moment), or another league's number moves at all.
Then the owner's yes (SCORING MODEL's NBA numbers, three sentences), then a release. Fails: dropped, not tuned again on those games.
Bug check, 398 games before Dec 20 (S_nba.md): pre-game miss 11.36 → 11.41, Brier .2261 → .2285, in play level in every third (+0.4 / +0.1 / +0.2 %), late one-way +0.30 → +0.48; total moves ≤ 0.14.
Real's NBA schedule lists pre-season under its own heading and schedGames leaves it out (also off-season and all-star); play-offs count as games this season.
