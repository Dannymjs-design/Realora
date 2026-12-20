# Watching games through your own view (1.63.9)

The user, Dec 13 2026: "we are done using agents to test games i want it to look at it through my view and find issues". The weekend
runs replayed signed-out snapshots into a headless panel with a stand-in Claude. This replaces them with your own signed-in tab, your own
readings and your own panel. There are two ways to do it, and they can be used together.

## 1. The watch log (nothing to install)

1. In the panel open ⚙ and tick **Watch log**. It is off by default.
2. Watch games as you normally would. While it is on, the panel keeps the text of whatever it shows you on Real's tab: each tab you look at
   (Team picks, Props, Projections, the Live board…), at most once every 2 minutes a tab, and at once when you turn to a tab. Real's score
   and period are kept with each one. It is held in this browser for 3 days (at most 200 views a game) and goes nowhere.
   Some things are never kept, because CLAUDE.md keeps them away from Claude:
   - the ⚙ view
   - Real's line in play and "the drop is here" by it
   - your ★ marks, "I took …" and your bets
   - Real's chat quotes
   - with Kalshi's clock on, every clock on the panel
3. When you're done, open 🔧 and press **Save the watch log**. A file named `real-predictor-watch-<date>.txt` lands in your downloads,
   holding every game watched and then the problem report. It never holds a key or anything of Real's sign-in.
4. Give the file to Claude: drop it into a Claude Code session (cloud or desktop) with "read this watch log like the user and fix what's
   wrong, as CLAUDE.md says". That session reads it the way the watching agents read `panel2.txt` (tools/watch/README.md, step 4). Each
   defect is fixed with a check that fails before the fix, and the change ships through the usual pull request.

## 2. Claude driving your own Chrome, live

This needs Claude Code running **on your computer**. A cloud session can't reach your browser: the docs only describe Chrome control from
a local session.

- You need: Chrome (or Edge, Brave, Arc…), the **Claude in Chrome** extension (1.0.36 or later), and Claude Code signed in with `/login`
  (a Pro, Max, Ultra, Team or Enterprise plan, the same account as the extension). An API key login keeps Chrome control off.
- Start it with `claude --chrome`, from a folder with this repository cloned (`git clone https://github.com/dannymjs-design/realora`).
  `/chrome` shows whether the extension is connected.
- Sign in to Real in that Chrome, open the game, and paste the prompt below.
- **Before you start, turn ⚙ "Kalshi's live game clock" off.** A screenshot goes to Anthropic. Kalshi's terms forbid sharing its data,
  and with the setting on, the panel's clock may be Kalshi's.
- **A screenshot shows everything on the panel.** That includes Real's line in play ("Wait for the drop") and your ★ marks, which the
  panel itself never gives Claude (CLAUDE.md). Use this way only if you're fine with Claude seeing them on your screen. The watch log
  (way 1) leaves them out.

The panel is drawn inside a closed shadow root. Claude in Chrome reads it from **screenshots**, which always works. Whether its page
reader reaches inside a shadow root isn't documented, so the prompt doesn't rely on it: what the panel showed in words comes from the
watch log.

### The prompt to paste

```
Watch the Real Predictor panel on my signed-in Real tab, through my own view, and find what's wrong. Read CLAUDE.md in this folder first —
its hard rules bind you: Real is read-only (never post, vote, comment, predict, bet, or press any of Real's own buttons but navigation),
never touch or print a key, never open ⚙ except to tick "Watch log" if it is off.

1. Find my Real tab (the game I have open). Make sure ⚙ "Watch log" is ticked (tick it if not, then close ⚙).
2. Every 60–90 seconds until the game is final (4 minutes skips scoring runs, power plays, red cards and empty nets): take a screenshot of the panel, then click through its tabs (Team picks, Props, Projections,
   the Live board, Wait for the drop, the tiles, Combos, Results) with a screenshot of each. Look for numbers that contradict each other
   or the game on Real's own page (score, clock, players), lines settled wrong or never settled, chances that don't move when the game
   does, words that don't fit, anything cut off or overlapping. Note each one with the time, the tab, and what you saw. Leave Real's
   line in play and my ★ marks out of your notes and your report — they are mine, not the panel's.
3. When the game is final and its review has run (the Results tab shows the record), open 🔧, press "Save the watch log", and read the
   file it saves (in my Downloads folder: real-predictor-watch-<date>.txt) — every view the panel kept, and the problem report.
4. Write a report into watch-report-<date>.md in this folder: the game, each defect (what I'd see, quoting the panel; the screenshot
   time), each 🔧 entry sorted into a real defect or not, and what held up. Then fix every real defect the way CLAUDE.md says (a check
   in tests/ that fails before the fix, `node tests/run_all.js`, a pull request), or — if you can't run the tests here — stop at the
   report and tell me, and I'll hand it to a cloud session.
```

## What changed for the agents

`harness.js` and the stand-ins stay for replaying a game when you can't watch one. They are no longer how the weekend is checked.
