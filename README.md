# Realora

**Real Predictor**: a Tampermonkey userscript for [realapp.com](https://www.realapp.com). It reads a game's data from Real, asks Claude (with your own
Anthropic API key) for a reading and picks, and shows them in a panel: team picks, player props, full player projections, polls,
a live tracker, and a track record that grades every finished game and feeds what it learns into the next reading.

## Install

1. Install the Tampermonkey browser extension.
2. Open `real-predictor.user.js` and choose **Raw**; Tampermonkey offers to install it.
3. Open a game on realapp.com while signed in, and enter your Anthropic API key in the panel's settings (⚙).

## What it will and won't do

- Real is read-only: GET requests only, spaced out. It never posts, votes, comments, checks in or touches predictions.
- Your API key is only ever sent to Anthropic.
- The reading is made without odds or prices; Real's lines (numbers only) are used afterwards, as targets for the picks.

## Tests

```bash
node tests/run_all.js unit
```

runs the plain-Node tests (nothing to install). `node tests/run_all.js` also runs the browser tests, which need `npm i puppeteer`
(or `PUPPETEER_EXECUTABLE_PATH` pointing at a Chrome you already have). Nothing in the tests talks to Real or to Anthropic.

## More

- `CLAUDE.md`: how the script is laid out, the rules it keeps, what was learned about Real's data, how to test.
- `READINGS.md` / `READINGS.html`: every reading and which projections it feeds, per sport.
- `REAL-DATA.md`: every Real endpoint and field found, and which ones the script reads.
- `tools/`: capture real responses from Real's web app (`crawl.js`) and replay any sport end to end against them (`replay.js`).
