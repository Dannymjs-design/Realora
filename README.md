# Realora

A Tampermonkey userscript for [realapp.com](https://www.realapp.com) (its `@name` is still "Real Predictor"). It puts a panel of stats on
Real's pages: the night's games and lines, a page for every player, side and game with its past games against any line, a projection
before the game and one that moves with it, and a list of your saved lines. When a game with a saved line starts, Claude reads it once
(with your own Anthropic API key), for that player's numbers and the game's.

## Install

1. Install the Tampermonkey browser extension.
2. Open [real-predictor.user.js (raw)](https://raw.githubusercontent.com/Dannymjs-design/Realora/main/real-predictor.user.js); Tampermonkey offers to install it.
3. Open realapp.com while signed in. The stats need nothing more; for the readings of your saved lines enter your Anthropic API key in the
   panel's settings (⚙).

## Updates

The script updates itself: Tampermonkey checks this repository's `main` branch and installs a newer version when there is one
(about once a day by default; to check now, open the Tampermonkey dashboard, tick the script and choose *Check for userscript
updates*). Your settings, saved lines and track record stay where they are — they live in Tampermonkey's storage for this
script, not in the file.

## What it will and won't do

- Real is read-only: GET requests only, spaced out. It never posts, votes, comments, checks in or touches predictions.
- Your API key is only ever sent to Anthropic.
- Edge (optional): with an Edge key set in ⚙, your own Edge app gets the summary of a saved line's reading (the teams, the projected score,
  who wins and how likely, when it was read) and the panel's own projected scores of the night's other games, marked as the panel's; your
  open saved lines, for alerts on your phone; and your Saved list, so it is the same on all your devices. Not Real's sign-in, not your API
  key, no stake and no price. Without a key nothing is sent.
- A reading is made without odds or prices, and never with your line: the facts the panel counted, the score and the clock.
- Desktop alerts are off until you turn them on in ⚙; an alert is your browser's own notice.
- Files are saved only when you press a button, stay in your downloads folder, and hold no key and no sign-in.

## Edge

In Edge, open Settings → Realora → Create key, and copy the key it shows once. In the panel's ⚙, paste it as "Edge key" (the Edge
address is filled in; change it only if your Edge moved). The ⚙ line under it says when the last reading was sent, or why it wasn't.
Remove the key there to stop sending.

## Tests

```bash
node tests/run_all.js unit
```

runs the plain-Node tests (nothing to install). `node tests/run_all.js` also runs the browser tests, which need `npm i puppeteer`
(or `PUPPETEER_EXECUTABLE_PATH` pointing at a Chrome you already have). Nothing in the tests talks to Real or to Anthropic.

## More

- `CLAUDE.md`: how the script is laid out, the rules it keeps, what was learned about Real's data, how to test.
- `REAL-DATA.md`: every Real endpoint and field found, and which ones the script reads.
- `docs/`: each feature of the pages and why it is as it is (`NOTES-STATS.md`), what was learned about Real's data (`NOTES-REAL.md`), what
  each version built (`HISTORY.md`).
- `tools/`: the previews (`preview/`), the replays on finished games, the engine outside the browser.
