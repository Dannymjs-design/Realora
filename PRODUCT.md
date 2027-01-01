# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

One user: the owner. He opens Real (realapp.com) on desktop and on his phone before and during games, and uses the panel there to decide
which lines to take and to watch how they are doing. Confirmed by the owner (Dec 19 2026): the panel is for him alone, and it is not
built around one single job — deciding and watching are the two main ones.

## Product Purpose

Realora (the script's `@name` is still Real Predictor) is a Tampermonkey userscript that adds a panel of stats to Real: a main screen with
the night's games and lines, a page for every player, side and game with its past games against a line, projections before and in play,
and his saved lines. Claude (with the owner's own API key) reads only the games his saved lines are of, once, as they begin. Since 1.99.0
that is the whole panel: before it, Claude read whole games and made picks. Success is that he can decide on a line quickly before a game
and see at a glance, during it, how his lines are doing.

## Positioning

It lives inside the page he is already on (Real), projects everything from Real's own numbers, never from odds
or prices, and keeps the record of how its numbers did.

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
- Real is read-only (GET only); no projection or reading uses odds or prices.
- The project's working rules are in `CLAUDE.md` ("Hard rules"); they bind any design change.

## Brand Commitments

- Name on screen: Realora.
- Two words lead everywhere, Stats and Saved, with ⚙ beside them; 📈 (the record) and 🔧 (the problem log) stand behind ⚙.

## Evidence on Hand

- The panel itself, in `real-predictor.user.js` (the `CSS` constant and the `…Html` functions).
- `docs/NOTES-STATS.md` (each feature of the pages), `REAL-DATA.md` (Real's data); `docs/HISTORY.md` (why each piece exists, with the
  owner's own words).
- No screenshots, brand assets or style guide are kept in the repository.
- The panel itself can be seen: `node tools/preview/build.js` runs the real script on made-up games and a stand-in Claude and writes every
  view — the main screen, a player's, a side's and a game's page, the Saved list, before the start and in play, ⚙ 📈 🔧 — as standalone pages (the panel's markup and its own CSS)
  and desktop and phone screenshots into `preview/` (git-ignored; `preview/index.html` is the gallery). Critique those pages; change only
  the script, then build again (`tools/preview/README.md`).

## Product Principles

- Decide fast, then watch: the number and its line first, the reasons one tap away.
- The number on screen is always the truth as of now — and says so when it is not (an old box, a stopped clock).
- Automatic over manual: the panel does the routine work; a control exists only where a choice is really his.
- Never lose his work: his saved lines and settings survive leaving the page and coming back.
- Desktop and phone are both first-class.
