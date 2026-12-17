# Realora

**Real Predictor**: a Tampermonkey userscript for [realapp.com](https://www.realapp.com). It reads a game's data from Real, asks Claude (with your own
Anthropic API key) for a reading and picks, and shows them in a panel: team picks, player props, full player projections, polls,
a live tracker, and a track record that grades every finished game — the picks, the player projections and the reading's own
tables (score by part, team numbers, yes / no chances) — and feeds what it learns into the next reading.

## Install

1. Install the Tampermonkey browser extension.
2. Open [real-predictor.user.js (raw)](https://raw.githubusercontent.com/Dannymjs-design/Realora/main/real-predictor.user.js); Tampermonkey offers to install it.
3. Open a game on realapp.com while signed in, and enter your Anthropic API key in the panel's settings (⚙).

## Updates

The script updates itself: Tampermonkey checks this repository's `main` branch and installs a newer version when there is one
(about once a day by default; to check now, open the Tampermonkey dashboard, tick the script and choose *Check for userscript
updates*). Your settings, saved readings and track record stay where they are — they live in Tampermonkey's storage for this
script, not in the file.

## What it will and won't do

- Real is read-only: GET requests only, spaced out. It never posts, votes, comments, checks in or touches predictions.
- Your API key is only ever sent to Anthropic.
- Edge (optional): with an Edge key set in ⚙, each football, basketball, hockey, baseball and soccer reading's summary (the teams, the
  projected score, who wins and how likely, when it was read, the panel's own record for its winner calls and its typical miss on the
  score) goes to your
  own Edge app, which shows it beside a matching Kalshi position on its Auto exits card. Nothing else goes there: not Real's sign-in, not
  your API key. Without a key nothing is sent.
- The reading is made without odds or prices; Real's lines (numbers only) are used afterwards, as targets for the picks.
- Your bets (★ on a card or a games-list leg) are a note in your browser — no stake, no price; nothing of them goes to Real or anywhere else. Desktop
  alerts and the second opinion are off until you turn them on in ⚙; an alert is your browser's own notice, and the second opinion
  goes where the reading goes: to Anthropic.
- The files it can save (📈 "Save as a file": the learner; 🔧 "Save the backtest pack": your graded picks as numbers) are made when
  you press the button and stay in your downloads folder. Neither holds a key or your sign-in. `node tools/backtest.js <pack>`
  reads a pack: how the picks did by confidence, market, bar and version.

## Edge

In Edge, open Settings → Realora → Create key, and copy the key it shows once. In the panel's ⚙, paste it as "Edge key" (the Edge
address is filled in; change it only if your Edge moved). The ⚙ line under it says when the last reading was sent, or why it wasn't.
"Send recent readings now" sends the games already read (from the last 12 hours and the week ahead). Remove the key there to stop sending.

## Tests

```bash
node tests/run_all.js unit
```

runs the plain-Node tests (nothing to install). `node tests/run_all.js` also runs the browser tests, which need `npm i puppeteer`
(or `PUPPETEER_EXECUTABLE_PATH` pointing at a Chrome you already have). Nothing in the tests talks to Real or to Anthropic.

## More

- `CLAUDE.md`: how the script is laid out, the rules it keeps, what was learned about Real's data, how to test.
- `READINGS.md` / `READINGS.html`: every reading and which projections it feeds, per sport (the page is built from the `.md`:
  `node tools/readings_html.js`).
- `REAL-DATA.md`: every Real endpoint and field found, and which ones the script reads.
- `tools/`: capture real responses from Real's web app (`crawl.js`) and replay any sport end to end against them (`replay.js`).
