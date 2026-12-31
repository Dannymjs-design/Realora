# How to hunt (read all of it before the first idea)

You look for techniques that make Realora's projections better. Today's number is good: most ideas lose. A loss, logged, is work done. Never dress one up.

## The bench
`WORK=C:/Users/danny/realora-lab-data node tools/lab/bench.js try <plug-in.js> --by=<your lane> --jobs=3` (seconds). The head of `tools/lab/bench.js` says what a plug-in is and what it is handed; `tools/lab/score.js` says how it is judged.
- One file an idea, in `WORK/lab/ideas/<lane>/<id>.js`, self-contained. `id` starts with your lane's prefix. The `why` is the mechanism in one plain sentence, **written before the run**: the bench logs it first.
- `node tools/lab/bench.js log --top=40` lists what was tried. Look before you write: nothing twice, in any lane.
- **A technique is a different mechanism.** The same one with another constant is the same technique: name it `<id>_v2` (at most three versions, and only for a reason you can say). Choosing the constants inside `collect` / `fit` is better: they are then learnt on other games than the ones judged.
- Look at your data first (an autopsy: where are the big misses, what did they have in common, was it known at that moment?), then write ideas from what you saw. Study scripts of your own go in your lane's folder.
- Pass on the search is leave to be confirmed, nothing more. You never open the confirm games.
- A number is judged with everything still to come in it: change `V` for what is LEFT, never what a player has.
- Near miss (z 1.5 to 3, beats its twin)? Say so: the lead may join several into one.
- Judged on the average, not the middle: a plain cut makes the average miss look better and the squared miss worse. It fails, as it should.

## The families (spread over them; say which)
minutes · opportunity (shots, targets, carries, ice time) · efficiency · matchup · pace · state (score, clock, fouls, possession, field position) · priors (what is believed before the game, how fast tonight replaces it) · shape (spread, skew, chances) · blends of rival models · habits of the player · lookalike past moments · autopsies.

## Known (don't do these again; the ledger has the numbers)
Raw pace; hot or cold shooting tonight as it is; a table by role, margin and time laid over the number (H1); minutes made to add up by odds (H2); one constant on the chances (H3); a blowout curve for men's college (H4b, being retested in February: leave it); a bench table for college (H7); tonight's count in college at K = 80 to 120 (H20: real but small, z about 4 by today's judge; a truly different use of it is welcome); football's early score (H19); a hockey point as goal plus assist by rank (H11: better, half its mark); NBA starters in close finishes by a table of minutes (H10: right on minutes, made more jumps: calm it); college passing yards by the quarter (H15); rest days, back to back, home or away for NBA players; the player's own substitution pattern; NBA rotations for college; score effects on one skater's shots.

## Rules
- Files you may write: your own lane folder in WORK/lab/ideas. Nothing in the repository, nothing of another lane. Never the script, the judge, the split, held.js, `tools/replay/pending`.
- Never read WORK/w25 (the confirm games), WORK/lab/tab/*/ beyond what the bench hands you except to study SEARCH games, or any shut game. Never read a game's final inside `apply`, and never read files from `apply`.
- No odds, lines, prices or win chances of anybody's, anywhere. Never open or print WORK/bdl-key.txt.
- No network at all unless your task says so. Real is read by one tool at a time and that isn't you.
- `--jobs=3` at most, one bench run at a time: others use the PC.
- Save after every idea (the log does it; your notes in `WORK/lab/ideas/<lane>/NOTES.md`). A stop must lose nothing.
- Don't spawn agents.

## Your last message (under 450 words)
Ideas tried by family; every pass with its numbers; near misses worth joining; what the autopsies showed (the three biggest causes of misses and whether anything known at the moment points to them); what is out of reach and why.
