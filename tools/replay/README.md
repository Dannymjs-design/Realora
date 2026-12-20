# tools/replay — the projections measured on finished games (1.70.5)

How 1.70.5's models were judged, kept so the method outlives the container it was built in: Real's own answers of past games are
backfilled once (signed out, GET only), each game is rebuilt moment by moment from its feed, and the real script (loaded by
`tests/_script.js`, the same loader the unit tests use) prices every moment — the pre-game projection and the live one every 60 s of
game clock. A candidate (a changed copy of the script) is scored against the baseline on the same games, paired.

**Captured answers never go in this repository** (it is public, and the script updates itself from it). Every tool that reads Real's answers or writes
results works under a folder of your own named by `WORK` (required — it stops with a message when WORK is unset, or is the repository or inside it; `score2.js` reads only the result files you name): `WORK/bf` the backfill and its
split (or `BF` for the backfill alone), `WORK/res` run2.js's results, `WORK/snaps` / `WORK/ev` a recorded live slate (optional).
No tool here holds a key, a sign-in, a personal detail or anything of Kalshi's.

## The files
| file | what |
|---|---|
| `fetch.js` | the backfill, from Real itself: each sport's past day lists (`/home/{sport}/day/next?cohort=0&day=`), the chosen finals' whole feed (`/games/{id}/sport/{s}/feed?version=2&view=all&viewFrame=default`) and final box (`/stats`), each side's schedule this season and last. Signed out, GET only (a non-GET from the page is aborted), headers borrowed from one page load of Real's (as `tools/watch/collect.js` does), two at a time, 300 ms between starts, a 429 holds everything (10 s doubling to 5 min). Resumable. Needs puppeteer. |
| `split.js` | `WORK/bf/split/<sport>.json` = `{ tune, hold }`: the finals by start, the oldest 70 % TUNE, the newest 30 % HOLD. |
| `asof.js` | `asOf(sport).rows(teamId, game)` — each side's finished games strictly before the start (the free look's rows), the as-of season averages and soccer's table. |
| `recon.js` | `statesOf(sport, id, { step: 60 })` / `fromFiles(sport, id, feed, stats)` — the game rebuilt from its feed: a state every 60 s of game clock and after every score, each with Real's live game object, the team box and the period rows as the panel would have seen them. `RECON.md` says field by field what is exact, what is scaled, what is ABSENT. |
| `naive.js` | the plain prior when the script has no free look for the sport. |
| `run2.js` | prices the games through the script's own `liveBase` / `trackPick` / free look; one result file a run. |
| `score2.js` | the scoreboard: sport × phase (Pre, Early ≤ ⅓, Mid ≤ ⅔, Late < 1 of regulation), Total and Margin MAE / RMSE, Win and O/U Brier / log-loss, ECE; a candidate paired against the base with a 90 % bootstrap interval of Δ over games. |
| `check_recon.js` | self-check: a rebuilt game against what Real showed live (needs a recorded slate in `WORK/snaps`). |
| `check_leak.js` | self-check: no as-of row at or after its game's start. |
| `work.js` | where the data is (`WORK`, `BF`). |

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
**The prior is the model's points** (1.70.6): each side's pre-game points as the panel shows them — `pre.a` / `pre.h`, the free look's
"X by N", SCORING MODEL's "Before tip", the tiles' model line — with the chance of overtime's points split evenly. Before 1.70.6 the runner
took the model's own margin (`pre.margin`) instead, and for basketball that was not what the panel showed: the points were each side's
scoring and the other's allowing, and never carried the margin's scale or its home edge — so 1.70.5's men's college "× 1.25" was scored on a
margin no screen showed (1.70.6 makes men's college's points carry it). `--margin` keeps the old way. Every other sport — the NHL, the NFL,
college football, soccer — prices the same either way (their points are the margin's), and men's college's too since 1.70.6.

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
  moneyline field of Real's game is copied into a state (`STATIC_G`), and no model reads one.
- **Fallback sources** (ESPN's public scoreboards and play-by-play, the NHL's public play-by-play) were used offline, once, where Real's
  feed lacked something, to measure constants the script keeps with a comment saying where they came from: a generic client name, a
  request every 0.6 s or slower, nothing of the user's in any request. The script itself never asks them for a model. These tools read
  Real's answers on disk only (and `fetch.js` reads Real).
