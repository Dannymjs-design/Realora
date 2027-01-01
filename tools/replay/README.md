# tools/replay — the projections measured on finished games (1.70.5)

> 1.99.0: the readings of whole games are gone from the script. What measures a projection, a chance in play or the pages' own numbers runs as ever (`run2.js`, `sxl.js`, `rec.js`, `pline.js`, `tape.js`); `run3.js`, `settled.js`, `gate.js` and `gate_sim.js` price a reading's picks, combos and badges and need the script of before: `RP_FILE=<git show 92b1042:real-predictor.user.js>`.

How 1.70.5's models were judged, kept so the method outlives the container it was built in: Real's own answers of past games are
backfilled once (signed out, GET only), each game is rebuilt moment by moment from its feed, and the real script (loaded by
`tests/_script.js`, the same loader the unit tests use) prices every moment — the pre-game projection and the live one every 60 s of
game clock. A candidate (a changed copy of the script) is scored against the baseline on the same games, paired.

**Captured answers never go in this repository** (it is public, and the script updates itself from it). Every tool that reads Real's answers or writes
results works under a folder of your own named by `WORK` (required — it stops with a message when WORK is unset, or is the repository or inside it; `score2.js` reads only the result files you name): `WORK/bf` the backfill and its
split (or `BF` for the backfill alone — another folder, held to the same rule), `WORK/res` run2.js's results, `WORK/snaps` / `WORK/ev` a recorded live slate (optional).
No tool here holds a key, a sign-in, a personal detail or anything of Kalshi's.

## The files
| file | what |
|---|---|
| `fetch.js` | the backfill, from Real itself: each sport's past day lists (`/home/{sport}/day/next?cohort=0&day=`), the chosen finals' whole feed (`/games/{id}/sport/{s}/feed?version=2&view=all&viewFrame=default`) and final box (`/stats`), each side's schedule this season and last. Signed out, GET only (a non-GET from the page is aborted), headers borrowed from one page load of Real's (as `tools/watch/collect.js` does), two at a time, 300 ms between starts, a 429 holds everything (10 s doubling to 5 min). Resumable. Needs puppeteer. `--dry`: no request and no file — what it would read, counted from what is on disk. Another folder (`BF`) needs `--from` and `--to`; a backfill already split takes no new day (`--into` aside); a day list kept while a game was still on, and a side's schedule older than its newest chosen game, are read again; `boxes` reads the final boxes alone of every listed final (for the priors). |
| `split.js` | `WORK/bf/split/<sport>.json` = `{ tune, hold }`: the finals by start, the oldest 70 % TUNE, the newest 30 % HOLD. `--all-hold [--from= --to=]`: a holdout's own folder — `{ tune: [], hold: every chosen final of those Eastern days }`. |
| `seed.js` | (1.79.0) a holdout's folder started from an older backfill, no request: its day lists, last season's schedules and its final boxes copied (named in `_earlier.json`), so Real isn't asked again and the priors have the season so far. |
| `asof.js` | `asOf(sport).rows(teamId, game)` — each side's finished games strictly before the start (the free look's rows), the as-of season averages and soccer's table. |
| `asofp.js` | (1.79.0) `priorFor(sport, game, { bf, boxes })` — the players' and the sides' priors with no reading: each column's mean and spread a game from their EARLIER final boxes, minutes, a light shrink, `thin` under 5 boxes (`RECON.md`, "The as-of priors"). |
| `recon.js` | `statesOf(sport, id, { step: 60 })` / `fromFiles(sport, id, feed, stats)` — the game rebuilt from its feed: a state every 60 s of game clock and after every score, each with Real's live game object, the team box and the period rows as the panel would have seen them. `RECON.md` says field by field what is exact, what is scaled, what is ABSENT. (1.79.0) `{ pb: true }` / `--pb`: the same states with `pb`, every player's line at that moment, and basketball's team rebounds, assists and fouls summed from them — version 12, its own cache (`states12`; `RECON_CACHE=<folder>` puts it elsewhere); without it a state is version 11's, byte for byte. |
| `pline.js` | (1.79.0) the players' lines at any moment, from each play's own running lines — `recon.js` uses it; `RECON.md`, "Players' lines". |
| `rec.js` | (1.79.0) `recGames(snapsDir)`, `recStates(snapsDir, sport, id)` — a game recorded live by `tools/watch/collect.js` as states, one a round in play: Real's own game object, team, period and player rows as they came (real minutes, `onCourtAt`, ice time, every team column), the final apart. |
| `naive.js` | the plain prior when the script has no free look for the sport. |
| `run2.js` | prices the games through the script's own `liveBase` / `trackPick` / free look; one result file a run. |
| `score2.js` | the scoreboard: sport × phase (Pre, Early ≤ ⅓, Mid ≤ ⅔, Late < 1 of regulation), Total and Margin MAE / RMSE, Win and O/U Brier / log-loss, ECE; a candidate paired against the base with a 90 % bootstrap interval of Δ over games. |
| `check_recon.js` | self-check: a rebuilt game against what Real showed live (needs a recorded slate in `WORK/snaps`). |
| `check_leak.js` | self-check: no as-of row at or after its game's start; (1.79.0) no later box, nor the game's own, in a player's, a side's or the league's prior — proved by filling those boxes with nonsense. |
| `check_pline.js` | (1.79.0) self-check: the rebuilt player lines and summed columns against Real's final box at the end, and against Real's LIVE box at every recorded round (`WORK/snaps`, or `--snaps=`); exits 2 when a column falls under its floor. |
| `est/` | (1.83.4) the stat explorer's own estimate for every stat and the line of our own, measured on finished games: its own fetch, pack and score, and what came out (`est/README.md`). |
| `work.js` | where the data is (`WORK`, `BF`) — neither may be the repository or inside it. |
| `held.js`, `held.json` | (the model remaster) the games kept shut, and the one way to open them: a rule written before the run ("The games kept shut", below). |

## The games kept shut
A change is proved on games nobody has fitted, chosen or looked with. `held.json` names them — 4,567 of last season's, by id, sport and Eastern day, with what each
may still judge (`node tools/replay/held.js` prints it) — and every game from Dec 24 2026 on is shut as well. No score, no line and no team stands in it.
`fetch.js`, `split.js`, `recon.js`, `asof.js`, `run2.js` and `run3.js` ask `held.js` first: a shut game in a list is left out and said, one asked for by its id stops
the tool (exit 2). By the stretch, not only by the list: any game of the sport that starts inside a shut stretch is shut. A shut game still stands in the past of a
LATER, open game (`asof.js`): it was known then.

The way in is `--rule=<file>`, written before the run. It covers the games asked for and names the priced script by its md5; else the tool stops:
```
Candidate: basketball's lead term md5 <32 hex digits>
Base: the main it is built on md5 <32 hex digits>
Games: nba 2026-01-01..2026-04-12
Question: team numbers in play
```
```
node tools/replay/held.js nba 2026-02-03                              # is that day shut?
node tools/replay/held.js --rule=RULE.md --file=cand.js               # what it opens, whether it names the script, what those games may judge on its question
node tools/replay/run3.js --sport=nba --set=hold --rule=RULE.md --file=cand.js …   # the base is run by the same paper: its Base line
```
The frozen rules of `pending/` are known by their own md5 and open their own windows (`--rule=tools/replay/pending/p2_RULE.md`); where a rule's scripts are only
known on the day (`4a_RULE.md`), a short paper of the day says `Rule: 4a_RULE.md` in place of `Games:`. Each game answers a question once: the line of a scoring goes into
`docs/HISTORY.md`, and from then on that question is spent for that sport.

## A run, start to end
```
export WORK=/path/outside/the/repo
node tools/replay/fetch.js all                      # days, then games, then schedules (defaults: this season to Dec 18 2026;
                                                    #  --from=YYYY-MM-DD --to=YYYY-MM-DD --target=600 to change them)
node tools/replay/split.js                          # TUNE / HOLD by date
node tools/replay/recon.js all all                  # rebuild every chosen game (cached in WORK/bf/states)
node tools/replay/check_leak.js 20                  # no future row in any prior
node tools/replay/run2.js --sport=nhl --set=tune --out=$WORK/res/base.json                       # the repository's script
node tools/replay/run2.js --sport=nhl --set=tune --file=cand.js --priorFrom=$WORK/res/base.json --lines=$WORK/res/base.json --out=$WORK/res/cand.json
node tools/replay/score2.js $WORK/res/base.json $WORK/res/cand.json --md
```
**The prior is the model's points** (1.70.8): each side's pre-game points as the panel shows them — `pre.a` / `pre.h`, the free look's
"X by N", SCORING MODEL's "Before tip", the tiles' model line — with the chance of overtime's points split evenly. Before 1.70.8 the runner
took the model's own margin (`pre.margin`) instead, and for basketball that was not what the panel showed: the points were each side's
scoring and the other's allowing, and never carried the margin's scale or its home edge — so 1.70.5's men's college "× 1.25" was scored on a
margin no screen showed (1.70.8 makes men's college's points carry it). `--margin` keeps the old way. Every other sport — the NHL, the NFL,
college football, soccer — prices the same either way (their points are the margin's), and men's college's too since 1.70.8.

**Player lines and priors** (1.79.0), on the same backfill:
```
node tools/replay/recon.js all all --pb --jobs=3    # the states with every player's line (about 2 minutes for 2,700 games, 86 MB)
node tools/replay/check_pline.js                    # end of game (30 a sport; --n= --set=) and the recorded slate
node tools/replay/check_leak.js 40
node tools/replay/asofp.js nba <gameId>             # one game's priors, printed
node tools/replay/rec.js $WORK/snaps                # the recorded games, their rounds, and any rule a state breaks
```

**A fresh holdout in its own folder** (1.79.0) — never the first backfill's: that one is split, and its games are tuning data once used:
```
export WORK=/path/outside/the/repo BF=/path/outside/the/repo/fresh/bf
node tools/replay/seed.js --old=$WORK/bf                                          # no request: what never changes, copied
node tools/replay/fetch.js days --from=<first day - 1> --to=<last day>            # the day before too, for the priors
node tools/replay/fetch.js all  --from=<first day - 1> --to=<last day> --dry      # how many GETs the rest is
node tools/replay/fetch.js all  --from=<first day - 1> --to=<last day>            # some hours after the last final (Real corrects boxes)
node tools/replay/split.js --all-hold --from=<first day>                          # every game HOLD, the day before in no set
node tools/replay/recon.js all all --pb --jobs=3
node tools/replay/check_leak.js 40 && node tools/replay/check_pline.js end --set=hold --n=9999
```
(`BF` stays set for the runners too.) The days are Eastern days, as Real's lists are. From Dec 24 2026 on every one of these lines takes `--rule=<file>` too.

`--priorFrom` gives both arms the same prior and `--lines` the same O/U line; drop them to measure a candidate's own prior. `--limit=N`
prices the first N games; `--jobs=N` splits them over processes (results identical for any N). `--patch=` reads text patches from
`WORK/ev/variants.js`, a scratch file of your own.

## The rules the method keeps
- **TUNE and HOLD.** Fitting, choosing and stopping use TUNE only (cross-check inside it by date blocks); HOLD (the newest 30 %) is run once,
  on the frozen candidates. A change ships when HOLD shows a phase it targets better by a 90 % paired interval that excludes zero on a
  primary metric (Total MAE, Margin MAE, Win Brier, O/U Brier) and no phase worse by one that does. No "wins N % of games" gate.
- **Strict rebuild.** Nothing in a live state comes from the game's own final box: a number the plays can't rebuild is left out of the
  state (ABSENT), never pro-rated from the end (`RECON.md`, STRICT).
- **No leak.** A prior reads only games finished before the start (`asof.js`; `check_leak.js` checks it); no odds, line, spread or
  moneyline field of Real's game is copied into a state (`STATIC_G`; `rec.js`'s `KEEP`), and no model reads one.
- **Fallback sources** (ESPN's public scoreboards and play-by-play, the NHL's public play-by-play) were used offline, once, where Real's
  feed lacked something, to measure constants the script keeps with a comment saying where they came from: a generic client name, a
  request every 0.6 s or slower, nothing of the user's in any request. The script itself never asks them for a model. These tools read
  Real's answers on disk only (and `fetch.js` reads Real).

## Totals, team stats and player props, accuracy and stability (1.79.0)
`run2.js` and `score2.js` price and score the game total, margin and winner. 1.79.0 changes how a player's and a side's numbers are carried
through a game, and what it has to show is not only that they land nearer but that they stop dropping and snapping back — so:

| file | what |
|---|---|
| `run3.js` | run2's totals to the last digit (`--check2=<run2 result>` proves it), and beside them every team-stat and player-prop row priced moment by moment through the script's own `trackPick` and `projLive`, from a stand-in reading made of as-of priors; the scoring model in play too. From the backfill, or — `--rec=<snapsDir>` — from a recorded live slate at its own rounds, the only games with real minutes, ice time and every team column. Its header says how a row is made and priced. |
| `score3.js` | accuracy by sport × family × phase (score2's phases, averaging and bootstrap; its T and M rows are score2's own numbers), stability (early-to-mid swing, boomerang rate, direction flips, turns, the displayed number's flips), a candidate paired against the base, and the verdict of the two pre-registered rules. Its header defines every number. |
| `measure.js` | the definitions the two below share: a moment's numbers, the errors, the paths, the bootstrap, which moments both arms priced, and whether an arm answers late. |
| `gate.js` | the release's verdict over a whole folder of results, by part, and the scoreboard beside it (below). |
| `gate_sim.js` | how `gate.js` behaves before it is used: how often it passes a build that is no worse, one a known size worse, one that answers late. |
| `settled.js` | 1.70.12's Settled headline replayed over a game's raw head in real time with the script's own rule (`sldStep`): the flips the owner sees. A module of score3's, and a command (`--series` results). |

```
export WORK=/path/outside/the/repo;  B=$WORK/res3
# 1. each family's own spread (σ), once, on TUNE — every stability threshold is in it, the same for every arm
node tools/replay/run3.js --sport=nba --set=all --limit=120 --jobs=3 --file=base.js --out=$B/tune_nba.json        # … a sport at a time
node tools/replay/score3.js $B/tune_*.json --sigma-out=$B/sigma.json
# 2. the base on the games to be scored, then the candidate on the base's priors and lines
node tools/replay/run3.js --sport=nba --set=tune --series --sigma=$B/sigma.json --jobs=3 --file=base.js --out=$B/nba_base.json
node tools/replay/run3.js --sport=nba --set=tune --series --sigma=$B/sigma.json --jobs=3 --file=cand.js --priorFrom=$B/nba_base.json --lines=$B/nba_base.json --out=$B/nba_cand.json
# 3. the scoreboard: one result alone, or the base and one or more candidates
node tools/replay/score3.js $B/nba_base.json
node tools/replay/score3.js $B/nba_base.json $B/nba_cand.json
# a recorded slate: the same, with --rec in place of --sport / --set (--bf / --boxes: where its players' earlier boxes are)
node tools/replay/run3.js --rec=$WORK/snaps --sigma=$B/sigma.json --jobs=3 --file=base.js --out=$B/rec_base.json
node tools/replay/score3.js $B/rec_base.json $B/rec_cand.json --pool --rule=stint
```
Give `--series` to both arms or to neither: with it the total's and the margin's paths are read every 15 s, without it on the 60-s states, and
the coarser grid misses touches (the two are never comparable; the scoreboard says which it used). `--pool` adds basketball's leagues as one
sport — a night's recordings are few a league. `--rule=stint` judges a basketball player's props by what a bench stint does to his number
(a recording has his minutes; the backfill has none) in place of the raw flips, which count more on a number held flat on the bench and
stepping while he plays than on one sliding with the clock.
About 1 s a game for the NBA's rows on a free core, 1–3 s with `--series`; results are the same for any `--jobs`, 3 at most.

**What it can and can't say.**
- The prior stands in for a reading: it is a player's earlier games, not tonight's injuries, match-up or role, so the levels are worse than the
  panel's. It is the same object in both arms (`--priorFrom`, `--lines`): what is compared is how each build carries a fixed prior forward.
- A finished feed has no minutes in basketball or the NHL. A candidate that prices a player's own minutes falls back to the game clock there and
  shows nothing: only a recording can judge it.
- A rebuilt side has no column its plays don't hold (soccer's corners on the backfill): the row is left out and counted, never made up.
- A row whose rebuilt plays end above Real's final count (a feed Real corrected) is left out and counted; a soccer
  side's shots on target are left out whole on the backfill (Real's final box counts them otherwise than its live one — `RECON.md`).
- An NFL side's total yards are measured on Real's gross figure (`yds`, before the sacks come off): the tools read Real's files as they are, not
  through the panel's `nflNet` (1.84.0), which makes them net for every reader in the script.
- A recording that came in late or stopped part-way (a gap over a fifth of regulation) is scored for accuracy, never for stability.

**The rules.** Tune, choose and stop on TUNE. A fresh holdout is a folder of its own, all HOLD, that nobody opens; each frozen candidate is run on it
ONCE, its file's md5 logged first; a defect fixed afterwards is one re-run, said. score3's two rules decide a family: `whipsaw` (a number that
whipsaws today must whipsaw less, and be no less accurate; `--rule=stint` is its form for a basketball player's props) and `improve` (any
other number ships only on better accuracy, its path no worse). Choose the rule before the holdout is run, never after.
Under 40 paired games a verdict is indicative: reported, never gated on alone.

**The gate.** score3 has a cell for every sport, family, metric and phase; on a few days of games about half of the harmless builds are "worse by an
interval" in one of them. So a release is judged by `gate.js` on few cells named beforehand, by part (what whipsaws must fall, accuracy must not regress):
```
node tools/replay/gate.js $B --cand=<name>      # $B/A_<sport>_base.json, A_<sport>_<name>.json, B_base.json, B_<name>.json
node tools/replay/gate_sim.js $B_TUNE --cand=<name> --n=nba:34,ncaam:25,…   # on tuning games only: what it would do with that many games
```
Its header holds the parts, the sizes and the exit codes (0 no part fails, 1 one does, 2 it can't be judged, 3 no part fails but one that must show a
fall had too few games: it isn't shipped on this run, it waits). It names first, before the verdict, every judged cell that leans worse without failing
(its interval wholly above zero, or 2 % or more): those are said to the owner before a release. A game counts Early, Mid and Late alike;
leagues judged together are pooled, each number in its own league's σ. "Regresses" takes both the interval and a size. **One arm only:** score3 and the
gate score the moments both arms priced, print how many one arm priced alone, and fail a family where that is over 0.5 % — a build that prices nothing
where it is worst isn't better. **Late:** over 1.70.12's moves that hold, how many seconds of the game's clock later the new number gets where it is
going; one that moves less, or leaves out the jumps that come back, is not late. A sport with nothing priced is said, and never exits 0.
A kind of number with no spread in the results' own sigma (soccer's corners and shots on target: the tuning games have none) is left out of both arms and said.
The sizes are chosen by `gate_sim.js` on TUNE and frozen with the text of the holdout, before a fresh game is scored; they are not moved afterwards.

## Two lines of one game together (the remaster, R-065)

`run3.js --pairs` takes every two lines of a game before its start (a player's, a side's counts, the total, a side's points, who wins), as the
combos price them together, and `pairs.js` sets what was said beside what came: by kind of pair, by the size of the link (`--by=lift`), and for
the combos of 2, 3 and 4 legs each build would go for. The lines' own hit rates are taken out, so a line said too high is not a link.

```bash
node tools/replay/run3.js --sport=nba --set=all --nototals --pairs --file=<a script> --jobs=3 --out=$WORK/pairs/nba_base.json
```
```bash
node tools/replay/pairs.js $WORK/pairs/nba_base.json $WORK/pairs/nba_build.json --how=mate,own
```

## What a chance was worth: the price tape (the remaster)

`run3.js --series=30 --tape` keeps, for every 30 seconds of a finished game, the panel's own chance for a ladder of lines round the projected
total and margin (`series.ch`). `tape.js` reads it. A change of a model is judged by these pages, not by one number:

```bash
export WORK=/path/to/replay-data
for f in base build; do
  node tools/replay/run3.js --sport=nfl --set=tune --file=$WORK/$f.js --step=600 --pstep=600 --noprops --noteam --series=30 --tape --jobs=3 --out=$WORK/res/nfl_$f.json
done
node tools/replay/tape.js gate nfl $WORK/res/nfl_base.json $WORK/res/nfl_build.json
node tools/replay/tape.js table nfl:$WORK/res/nfl_base.json:$WORK/res/nfl_build.json nba:…   # one row a league, over the whole game
```

| page | what it says |
|---|---|
| `said <sport> <tape>` | what we said at 60–70, 70–85, 85–95 and 95+ and how often it came, by the part of the game; how often the likely range held the final; the slope (1 is right, under 1 too sure). |
| `pair <sport> <base> <build>` | two builds on the same games and moments: the likelihood of the final and the Brier of every line (thousandths, minus is better), the older and the newer half apart, and the bias of each. |
| `rival <sport> <tape>` | our price against the plain rival: the score now and the number from before the game over the minutes left. A live term stays only where the build beats the rival with it. |
| `lines <sport> <tape>` | the line named at the bar: how often it changes a game, how long one stands, how often the first one came. |
| `gate <sport> <base> <build>` | `pair`, then `said` at 70–85 and 85–95 and `lines` for both. |

A game counts once in every cell whatever its number of moments, and ± is 90 % by game. Tune on the older games, look at the newer ones once,
and show a second source that shares no games with the first where there is one. `tests/v1850_tape_unit.js` holds the reader on made-up games
whose answers are known: a price that is right, one that is too sure, one that is moved.
