# The panel preview — the panel as pages a design tool can open

The panel is drawn by a userscript inside a closed shadow root on someone else's page (realapp.com), so a design tool pointed at the
repository — Impeccable, a browser, a person — finds no page of its own to look at. This builds them: the **real script** run in headless
Chromium against **made-up games** and a **stand-in Claude**, walked through its views, each written out as a standalone page and screenshots.

```
node tools/preview/build.js            # every view, desktop and phone, into preview/ (git-ignored) — about 5 minutes
open preview/index.html                # the gallery
```

Options: `--only=nba-live-tiles,settings` (some views), `--desktop` / `--phone` (one device), `--out=<dir>`, `--jobs=4` (scenarios side
by side), `--list` (the views; `--list --json` for a tool). It needs Playwright with its Chromium (a cloud container has both: `chromium.launch()`
needs nothing), else puppeteer (`npm i --no-save puppeteer`, as the CI's browser tests do; `PUPPETEER_EXECUTABLE_PATH` for a Chrome you have).
Without either it stops with a message (exit 3). It never installs a browser.

## What it writes (`preview/`, always fresh)

- `<view>.html` — a **standalone page**: the panel's own markup serialized from its shadow root at that moment, with the script's `CSS`
  constant taken from the page (never re-typed), on a neutral dark backdrop in the shape of a game page, the panel where it sits on desktop.
  No JavaScript, system fonts only. Outside a shadow root `:host` matches nothing, so it is rewritten mechanically to `.rp-host` — the
  wrapper standing for the panel's host element (`all: initial`, as `:host` has it); nothing else in the stylesheet changes. Each page says
  so in a comment at its top.
- `<view>@phone.html` — the same in the phone layout (the script's own `.wrap.ph`, full screen), for the views built on a phone too.
- `<view>@desktop.png` (1440×900) and `<view>@phone.png` (390×844, touch), both at 2× — the live page as the browser drew it.
- `index.html` — the gallery; `preview.json` — what was built, the network record and any page error.

**Limits**: a snapshot. Clocks don't tick, nothing answers a hover or a tap, the results notice and the background reader's tray (their
own shadow roots) are in the screenshots but not in the pages, and a list scrolled in the live page (`…-live-drop`, `…-live-board`,
`…-live-mybets`) shows scrolled in its screenshot but from its top in its page. The numbers are the stand-in's, not a real reading's.

## The views

`node tools/preview/build.js --list` prints them. Game views for **NBA, soccer, NHL and NFL** (NBA and soccer on the phone too):

| view | the state |
|---|---|
| `<sport>-pre-team` / `-pre-props` / `-pre-projections` / `-pre-polls` (NBA, soccer) | before the start, with a reading: Team picks (tiles, picks), Props, Projections, Polls |
| `<sport>-live-tiles` | in play: the LIVE line and the Winner / Spread / Total tiles with the path chart |
| `<sport>-live-drop` / `-live-board` / `-live-props` | in play: "Wait for the drop", the Live board, the prop cards with their live meters |
| `<sport>-live-mybets` (NBA, soccer) | in play: "Your bets on this game" after a ★ mark |
| `<sport>-final-results` | finished: Results |
| `working`, `paused` | a reading being made (its step, clock and Cancel), and paused part-way (Resume) |
| `folded` | the panel folded to its head |
| `settings`, `record`, `problem-log` | ⚙, 📈, 🔧 |
| `nokey-freelook` | no API key: the short view with the free look |
| `list-picker`, `list-reading`, `list-read`, `list-home` | 🎯 the games list: the picker, a list being read, a list read (rows, best picks, combos), "Your lists" |

**Not covered yet**: tennis, golf, UFC, baseball and the other leagues' own views (the stand-in Claude has no reading for golf or UFC, and
baseball's watch was never built); the second panel (⧉); the waiting-for-sign-in state (with no sign-in the panel doesn't draw yet); the
desktop alerts (the browser's own notice); Combos and Why tabs as views of their own (they are in the tabs row of every game view).

## How it works

- `fixtures.js` — the made-up games, in Real's shapes (REAL-DATA.md): fictional teams and invented players, scores and box lines, past
  finals and schedules, one poll a game, the day's list. **Nothing captured from Real is kept** (CLAUDE.md: captured answers stay out of the
  repository), no personal data, no key, nothing of Kalshi's.
- `harness.js` — the page: the script loaded as the browser tests load it; Real answered from the fixtures (GET only — anything else is
  answered 405 and listed); Tampermonkey's `GM_*` stood in for, its storage kept in Node so a page for the next phase of the game starts
  where the last one left off; Claude answered by `tools/watch/standin.js` (the watch harness's stand-in), the cost saver's review batches
  included. **Nothing leaves the machine**: every other request of the page is stopped and listed, and the build fails if there was one;
  Tampermonkey's own requests to anything but Claude (the outside clocks) fail inside the page and are only counted.
- `build.js` — the scenarios (a game before the start, in play — the page's clock moved, never the game's start — and finished; no key;
  the games list), the captures and the gallery.

The script is never edited. These strings of it are replaced at load — the browser tests already replace the same ones (CLAUDE.md
"Testing"), so keep them as they are:

- `attachShadow({ mode: 'closed' })` → open (the panel can be read and serialized);
- `}, 36000);`, `Date.now() - lastLiveCheck < 69000`, `Date.now() - lastAutoRun < 180000` — the live check every 2.5 s;
- `const CLOCK_READ_MS = 9000;` — the clock read every 2 s.

It also relies on the panel's own hooks a person uses: `data-tab="team|props|players|polls|results"`, `data-act="settings|record|diag|
pickHead|pickTog|pickRead|multiClose|multiHome|mbTog|pauseRead|resumeRead"`, `.head`, `.working`, `.wrap` / `.wrap.ph` / `.wrap.shut`.
A view that stops being reached says so in the build's output and `preview.json` (`notCovered`); `tests/preview_check.js` fails on it.

## The design workflow

1. `node tools/preview/build.js`, open `preview/index.html`.
2. Critique / audit / polish a `preview/<view>.html` (Impeccable: `.claude/skills/impeccable/scripts/impeccable shot preview/<view>.html`
   for its look, `… detect preview/<view>.html` for its detector).
3. **Change only the script**: the source of truth for any design change is `real-predictor.user.js` — its `CSS` constant and its `…Html`
   functions. Never edit `preview/*.html` (they are rebuilt from the script every time).
4. Build again and look.

The project's rules bind every design change (PRODUCT.md; CLAUDE.md "Hard rules"): **no keyboard shortcuts**; **automatic over buttons** —
a control only where a choice is really the user's; **the phone too** — every view must work in the phone layout; `.nolog` elements stay
as they are (they keep ★ marks, Real's line in play and the chat out of the problem and watch logs); no odds or prices on screen. Many
tests read pieces of the markup as written (CLAUDE.md "Testing" lists them) — run `node tests/run_all.js` after a change.

`node tests/preview_check.js` (a browser test, about 5 minutes: it runs the whole build) checks every listed view is built, each page holds
the panel and its text with no script, the phone pages carry the phone layout, and no request left the page.
