# Multi-game tester

Runs the real `real-predictor.user.js` on several live Real games at once, one tab per game, in one signed-in headless Chrome,
on the cheapest Claude model (Claude Haiku 5.5), and writes a report of what went wrong. It is for **finding problems**, not for
judging picks: crashes, odd text on the panel (NaN, undefined, a percentage over 100%), panels that stop moving, failed reads from
Real, failed or cut-short Claude calls, anything other than GET to Real, and everything the script's own problem log (🔧) collects.

## What it does in a session

1. Reads Real's sport pages (as the app shows them) and picks up to `MAX_GAMES` games: live ones first, one sport at a time so
   different sports run side by side, then games starting within the hour. Fewer than `MIN_GAMES` → the session is skipped (no spend).
2. Opens each game in its own tab with the script loaded at document-start, the way Tampermonkey does. All tabs share one storage,
   as they do in Tampermonkey, so the cross-tab parts (grading leases, the shared problem log, the budget) are exercised too. The
   storage is kept between sessions, so games that end after a session are graded in the next one.
3. Watches for `RUN_MINUTES` (or until every game is final and has had time to be reviewed), reading every panel every 90 seconds.
4. Writes `report.md` (with a block in the panel's own 🔧 report format, ready to hand to a fix) and `report.json`, plus each
   panel's text over time.

## What it never does

- The page never holds the API key: the script sees a placeholder, and the tester swaps the key in on the way to
  `api.anthropic.com` — the only address it will send to. Every call is forced onto `TESTER_MODEL`.
- Anything other than GET / HEAD / OPTIONS to realapp.com is blocked and listed (Real's own app sends a few; the report tells them
  apart from the script's using the script's own request tally).
- Real's sign-in headers are never read, logged or stored. The Real sign-in lives only in the browser profile on the tester's disk.
- A hard budget per session (`BUDGET_USD`): past it, Claude calls are refused and the report says so.

## Cost

Claude Haiku 5.5 is $0.10 / $0.50 per million tokens, and $0.50 / $2.50 when a prompt is over 100k tokens — which the reading's
briefing usually is. A reading is two calls, about $0.07–0.10 together; a game watched through gets the pre-game or first live
reading, up to two in-game updates, the halftime look and the review: about $0.30–0.50 a game, so **about $2–3 for a six-game
session**. The tester prices every call itself and stops at `BUDGET_USD` (default $4).

## Running it

```bash
cd tools/multigame && npm install          # puppeteer and its Chrome
node selftest.js                           # checks the tester itself against a stand-in Real and a stand-in Claude (no network)
ANTHROPIC_API_KEY=… node run.js once       # one session now (needs a Real sign-in in multigame-data/profile)
TESTER_KEY=… ANTHROPIC_API_KEY=… node run.js serve   # always on: schedule + pages
```

### Always on (Railway)

Deploy this repository with `RAILWAY_DOCKERFILE_PATH=tools/multigame/Dockerfile`, a volume mounted at `/data`, and these variables:

| Variable | |
|---|---|
| `ANTHROPIC_API_KEY` | your key — set it yourself in Railway; the tester never prints it |
| `TESTER_KEY` | a long password of your own (16+ characters) for the tester's pages |
| `RUN_TIMES` | optional, Chicago time; default `* 18:45, Sat 12:00, Sun 12:00` (every evening's prime-time overlap, plus weekend afternoons) |
| `MAX_GAMES`, `RUN_MINUTES`, `BUDGET_USD`, `MIN_GAMES`, `SPORTS` | optional (6, 180, 4, 2, all) |

Each run fetches the newest script (`SCRIPT_SOURCE=newest`): the highest `@version` among `main` and Realora's own open PR branches, so a version still in review gets tested with no redeploy. Each report says which version and branch it used. Open `https://<the service's domain>/?key=<TESTER_KEY>`:
the latest report, all reports, **Run a session now**, and **Sign in to Real** — a picture of Real in the tester's own browser that
you click and type into, once; the sign-in is kept on the volume. The page says "Signed in: yes" once Real's app starts reading
from `web.realapp.com` (a signed-out Real page reads from `mobileweb.realapp.com`, which the script can't use).
