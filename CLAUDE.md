# Real Predictor — project notes for Claude

A Tampermonkey userscript (`real-predictor.user.js`) for realapp.com. It reads Real's game data, asks Claude (the user's own Anthropic API key) for a reading and picks in two steps, and shows them in a panel: team picks, player props, full player projections, polls, a live tracker, a learner that calibrates confidences from graded games, and a 🔧 problem log the user copies and sends back.

Current version: see `@version` in the header (1.17.2 at hand-off). Bump it for every change you hand over.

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
- After Claude answers: `tidyProps`, `realStatNames` (projections in Real's own column names, full lines), `calibrate` (learner), `checkProps` / `checkTeamStats` (a confidence far above what its own projection supports comes down), `fillAlts` (safer lines aimed a few points above the user's bar), `dropSettled`.
- Live check (`setInterval`, ~60 s): score/stats refresh, halftime second look (`pastHalfway`, `realHalf`), drift/score updates, clock-direction learning (`clockUp`).
- `trackPick()` — the live tracker for every shown pick (windows via `gameWindow`, Poisson for low-scoring sports and counted stats, normal for basketball points, team stats from the live team box via `TEAM_STATS`/`countsOf`, props via `PROP_STATS`/`propValue`, in-game injuries).
- Team picks carry `team` (key or 'game') and `counts` (from `COUNTS`: score, touchdowns, corners…) so the tracker doesn't have to guess from wording; older readings fall back to `sideIn`/`isTeamStatMarket`.
- Learner: `updateLearn`, `gradeOne`, `calShift`, `learnBlock`. Problem log: `note`, `noteOnce`, `auditPred`, `diagReport`.
- Game detection on Real's single-page app: `gameForPath` (first feed the page loads, never the game you just left).

## Real's data — things learned the hard way
- Soccer clock counts up (P2 is absolute minutes). Other sports count down; `clockUp` learns otherwise (needs 2 consistent observations).
- `/games/{id}/sport/{s}/plays`: newest first, ~15 plays; the event text is in `label` ("26' three"), not `description`/`detail`.
- The team object inside games only has key/name ("CLE"/"Cavaliers"); city and full name come from `/teams/{id}/sport/{s}`.
- Player box columns are Real's labels (shown in capitals on Real): soccer CHANCE = shot attempts, CC = chances created; PASS/FG/FTS/3FG are made/attempted; NFL RBs have LNG twice; NHL uses FO or FO%. Lines differ by position (keepers, goalies, QB/RB/WR…).
- `stats.stats` has in-game `injuries` (status + timeline), scoring `runs`, and personal runs. `light.game` has `possessionTeamId`, `additionalInfo` (NFL down/distance/yardline, ephemeral notices), `situationalInsights` (detail via `/situational-insight?id=&revision=`), `display.isClutchTime`, bonus/timeouts.
- "Shots on Goal" contains "goal" — it's shots, not goals. Ordinals ("1st Half Under 2.5") must not be read as the line (`numIn`).

## Testing
- `tests/*_unit.js` — plain Node, no installs: `node tests/tracker_unit.js` etc. They pull functions straight out of the script.
- The other tests drive the real script in a headless browser against a mocked Real and a mocked Claude: `npm i puppeteer`, then `node tests/slots.js` (each prints its steps and ends with `errors []`). Some take 2–4 minutes.
- Before handing over: `node --check real-predictor.user.js`, the unit tests, and the browser tests touched by the change.
- Live testing on real games was done by loading the script into a Real tab with stand-in GM_* functions and a stand-in Claude (no API key needed): write the page's own HTML back with the stand-ins and the script injected at the top of `<head>`, so it runs before Real's app the way Tampermonkey's document-start does. Keep it GET-only.
