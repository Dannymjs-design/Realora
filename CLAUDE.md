# Real Predictor — project notes for Claude

A Tampermonkey userscript (`real-predictor.user.js`) for realapp.com. It reads Real's game data, asks Claude (the user's own Anthropic API key) for a reading and picks in two steps, and shows them in a panel: team picks, player props, full player projections, polls, a live tracker, a learner that calibrates confidences from graded games, and a 🔧 problem log the user copies and sends back.

Current version: see `@version` in the header (1.18.0 at hand-off). Bump it for every change you hand over.

## Hard rules (the user set these — never break them)
- Real is **read-only**: GET requests only. Never post, vote, comment, check in, or touch predictions/wagers.
- The API key is only ever sent to Anthropic. Never print Real's auth/request headers.
- Be gentle with Real: requests are spaced and pooled (2 at a time, ~200 ms gaps, backoff on 429).
- The **reading** must not use odds or prices. Lines (numbers only) are allowed for the picks step.
- No keyboard shortcuts. Prefer automatic behaviour over buttons/commands.
- The user doesn't care about API cost, but dislikes too-frequent automatic updates (max 2 extra in-game updates per game, 10+ min apart, plus the halftime second look).
- Hand back the whole file each time; the user installs it in Tampermonkey. They send 🔧 problem reports ("REAL PREDICTOR PROBLEM REPORT …") — each line is `[kind] ×n (version) — detail` with samples. Entries tagged with an older version usually came from a tab that hadn't reloaded yet.

## How the script is laid out (search for these names)
- `realGet` / `realGetRaw` — Real API calls through the page's own sign-in headers (captured by wrapping `fetch`; `nudgeApp` + `headersBack` wait out a lapsed sign-in).
- `collect()` — gathers everything for one game (light, stats, players, feeds, schedules, play-by-play of past games, comments, polls, team pages, splits, situational insights…). `brief()` turns it into the briefing (~40 `# SECTION` blocks, capped by `BRIEF_MAX`).
- `READING_SYSTEM` / `READING_SCHEMA`, `PICKS_SYSTEM` / `PICKS_SCHEMA`, `askClaude()` — the two Claude calls (structured JSON output).
- `run()` — makes or shows a reading. Readings are saved per game in four slots (`SLOT_KEYS`: pre, live, half, live2 → `pred:{sport}:{id}`, `:live`, `:half`, `:live2`), each its own tab in the panel.
- After Claude answers, in this order (all in `run()`): `tidyProps`, `realStatNames` (projections in Real's own column names, full lines), `at0` (what each prop / team-stat pick stood at when a live reading was made), `checkProps` / `checkTeamStats` (a confidence far above what its own projection supports comes down; Claude's number is kept as `against_own`), `calibrate` (learner — see below), `fillAlts` (safer lines aimed a few points above the user's bar), `calibrateScriptAlts`, `ownHitRates` (hit rates recounted from Real's game logs), `dropSettled`.
- `supportOf` — what a pick's own projection supports (props: `propChance`; corners/cards/shots: `teamStatChance`; anything about the score: the tracker's own math at the moment of the reading, with a kick-off stand-in game for pre-game). The track record may lift a confidence up to that number, never past it (`cal_held` marks a pick it held back).
- Live check (`liveCheck`, every ~60 s, right after a reading, and when the tab becomes visible again): score/stats refresh, halftime second look (`pastHalfway`, `realHalf`), drift/score updates, clock-direction learning (`clockUp`). It keeps running while a fresh read is being made — the reading on screen stays up (`.working` line on top) and only the score and box are refreshed; nothing new is started.
- `trackPick()` — the live tracker for every shown pick (windows via `gameWindow` — halves, quarters, periods, baseball's first N innings / one inning; Poisson for low-scoring sports and counted stats, normal for basketball points, team stats from the live team box via `TEAM_STATS`/`countsOf`, props via `PROP_STATS`/`propValue`, in-game injuries). `lineIn` reads a prop line (a rung "25+" = 24.5); "longest" props are a best, not a sum; plus-minus is never decided early.
- `scoreDecided` / `propDecided` — what the score (or a player's own number) has already settled: used for the ✓/✗ marks and by `dropSettled`. Only markets about the score count — corners, cards, touchdowns… are left to the tracker.
- Team picks carry `team` (key or 'game') and `counts` (from `COUNTS`: score, touchdowns, corners…) so the tracker doesn't have to guess from wording; older readings fall back to `sideIn`/`isTeamStatMarket`.
- Learner: `updateLearn`, `gradeOne`, `calShift`, `learnBlock`. Calibration is kept in 5-point bands (`CAL_BANDS`, up to `90+`) for all picks (`L.calib`) and per kind of market (`L.calibBy[marketCat]`, used once a band there has 15+ picks); `getLearn` rebuilds an older record (one `70+` band) once from the graded readings still saved (`rebuildCalib`, `calibV`). Problem log: `note`, `noteOnce`, `auditPred`, `diagReport`.
- Panel: `predHtml` and friends build HTML strings; `topPicks` / `leanOf` / `leanFlag` (top picks that lean on the same outcome), `liveOf` / `liveTone` / `trackHtml` (status edge + meter per live pick), `hitOf` / `hitTxt` ("won 9 of last 10"), `andMore` (lists that never under-count). The stylesheet is the `CSS` constant: plain CSS with `--variables`, nothing to download.
- Game detection on Real's single-page app: `gameForPath` (first feed the page loads, never the game you just left).

## Real's data — things learned the hard way
- Soccer clock counts up (P2 is absolute minutes). Other sports count down; `clockUp` learns otherwise (needs 2 consistent observations).
- `/games/{id}/sport/{s}/plays`: newest first, ~15 plays; the event text is in `label` ("26' three"), not `description`/`detail`.
- The team object inside games only has key/name ("CLE"/"Cavaliers"); city and full name come from `/teams/{id}/sport/{s}`.
- Player box columns are Real's labels (shown in capitals on Real): soccer CHANCE = shot attempts, CC = chances created; PASS/FG/FTS/3FG are made/attempted; NFL RBs have LNG twice; NHL uses FO or FO%. Lines differ by position (keepers, goalies, QB/RB/WR…).
- `stats.stats` has in-game `injuries` (status + timeline), scoring `runs`, and personal runs. `light.game` has `possessionTeamId`, `additionalInfo` (NFL down/distance/yardline, ephemeral notices), `situationalInsights` (detail via `/situational-insight?id=&revision=`), `display.isClutchTime`, bonus/timeouts.
- "Shots on Goal" contains "goal" — it's shots, not goals. Ordinals ("1st Half Under 2.5") must not be read as the line (`numIn`).
- `hit_rate` means how often the pick itself won (an Under that he went over once in ten is 9/10). Claude used to count "games over the line" for unders too; readings from before 1.18 are shown through `hitOf`, which picks the reading that fits the confidence.
- A signed-out realapp.com tab talks to `mobileweb.realapp.com`, not `web.realapp.com`, so the script (which listens on `web.realapp.com`) never gets a sign-in there and sits on "Waiting for Real to finish signing in". Live testing needs a signed-in tab.

## Testing
- `node tests/run_all.js` runs everything and says which passed (`node tests/run_all.js unit` for the plain-Node ones only).
- `tests/*_unit.js` — plain Node, no installs. The older ones pull single functions out of the script by text markers (keep those comment lines and `const` names where they are); the newer ones use `tests/_script.js`, which loads the whole script with stand-in page / Tampermonkey bits and hands back any inner function by name — use that for new tests.
- The other tests drive the real script in a headless browser against a mocked Real and a mocked Claude: `npm i puppeteer` (or set `PUPPETEER_EXECUTABLE_PATH` to a Chrome you have), then e.g. `node tests/goal.js`. Each prints its steps and ends with `errors []`; the newer ones also end with `N checks, 0 wrong`. Some take 2–4 minutes. They speed the script up by replacing these exact strings, so keep them in the script: `}, 60000);` (the live check's interval), `Date.now() - lastLiveCheck < 115000`, `Date.now() - lastAutoRun < 180000`, `Date.now() - lastLiveCheck > 20000`, `attachShadow({ mode: 'closed' })`.
- `tests/goal.js` is the ATA @ LEC report end to end (calibration, hit rates, slipped list, score within one live check after a goal — also mid-read and after a hidden tab — and the same-outcome flag).
- Before handing over: `node --check real-predictor.user.js`, then `node tests/run_all.js`.
- Live testing on real games was done by loading the script into a signed-in Real tab with stand-in GM_* functions and a stand-in Claude (no API key needed): write the page's own HTML back with the stand-ins and the script injected at the top of `<head>`, so it runs before Real's app the way Tampermonkey's document-start does. Keep it GET-only. (A signed-out tab doesn't work — see above.)
