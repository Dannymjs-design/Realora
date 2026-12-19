# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

One user: the owner. He opens Real (realapp.com) on desktop and on his phone before and during games, and uses the panel there to decide
which lines to take and to watch how they are doing. Confirmed by the owner (Dec 19 2026): the panel is for him alone, and it is not
built around one single job — deciding and watching are the two main ones.

## Product Purpose

Real Predictor is a Tampermonkey userscript that adds a panel to Real's own game pages. It reads Real's game data, asks Claude (with the
owner's own API key) for a reading of the game and for picks, and shows them: team picks, player props, full projections, polls, a live
tracker that prices every shown pick as the game goes, a games list that reads several games at once, a learner that calibrates
confidences from graded games, and a problem log he copies and sends back. Success is that he can decide quickly before a game and see at
a glance, during it, whether each pick is on track.

## Positioning

It lives inside the page he is already on (Real), prices everything from the reading's own numbers and Real's live data — never from odds
or prices — and keeps its own track record to correct itself.

## Operating Context

- Used on Real's single-page web app, as a floating panel on desktop and a full-screen layout on a phone (touch).
- Used live: scores, clocks and chances update while he watches a game, often with several games open in a list.
- He also keeps a second tool (his Kalshi dashboard, "Edge"), which receives each sports reading's summary.

## Capabilities and Constraints

- A single userscript file (`real-predictor.user.js`); the panel's HTML is built as strings and its stylesheet is one plain-CSS constant
  with `--variables`. Nothing is downloaded: no web fonts, no images, no libraries.
- The panel renders in a closed shadow root on someone else's page: it cannot rely on the host page's styles.
- No keyboard shortcuts (confirmed, a standing rule).
- Automatic behaviour is preferred over new buttons, commands or settings (confirmed, a standing rule).
- Every screen must work in the phone layout as well as on desktop (confirmed).
- Real is read-only (GET only); the reading never uses odds or prices; his own marks on lines (★) are private notes.
- The project's working rules are in `CLAUDE.md` ("Hard rules"); they bind any design change.

## Brand Commitments

- Name: Real Predictor.
- The panel's tabs and tools are named with a small set of emoji he already knows (🎯 the games list, 📈 the record, 🔧 the problem
  log, ⚙ settings, ★ his marks, ◎ a watched line).

## Evidence on Hand

- The panel itself, in `real-predictor.user.js` (the `CSS` constant and the `…Html` functions).
- `READINGS.html` / `READINGS.md` and `REAL-DATA.md` (what the readings read); `docs/HISTORY.md` (why each piece exists, with the owner's
  own words).
- No screenshots, brand assets or style guide are kept in the repository.
- The panel itself can be seen: `node tools/preview/build.js` runs the real script on made-up games and a stand-in Claude and writes every
  view — before the start, in play, finished, the games list, ⚙ 📈 🔧, no key — as standalone pages (the panel's markup and its own CSS)
  and desktop and phone screenshots into `preview/` (git-ignored; `preview/index.html` is the gallery). Critique those pages; change only
  the script, then build again (`tools/preview/README.md`).

## Product Principles

- Decide fast, then watch: the pick and its chance first, the reasoning one tap away.
- The number on screen is always the truth as of now — and says so when it is not (an old box, a stopped clock).
- Automatic over manual: the panel does the routine work; a control exists only where a choice is really his.
- Never lose his work: readings, lists and marks survive leaving the page and coming back.
- Desktop and phone are both first-class.
