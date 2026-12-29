# The swarm: every live game, looked at in pictures

The owner (Dec 28 2026): "go through the Stat Explorer taking pictures, and instead of going in the code to see it, you will look at the pictures you took to find the issues
and feature improvement, then fix them all one by one", and "swarm agents with this tell me what i need to input into my computer".

`swarm.js` opens as many real panels as the computer's memory holds, on every game that is on now: each side and the players who matter, every stat, every part of the game,
desktop and phone. It takes a picture of each, writes down every live projection about every 40 seconds, and at the end says how far each was from the final.
However many panels are open, Real sees one signed-out visitor reading two things at a time (`gate.js`): **more memory is more panels, never more reads**. No key, no
sign-in, nothing posted, nothing spent. Real gives no posted lines signed out, so every line in the pictures is the panel's own.

## On your own computer

Needs Node 20 or newer (nodejs.org) and Git. In a terminal (PowerShell on Windows, Terminal on a Mac), one line at a time:

```bash
git clone https://github.com/Dannymjs-design/Realora.git
cd Realora
npm install --no-save puppeteer
npx puppeteer browsers install chrome
node tools/watch/swarm.js check
node tools/watch/swarm.js
```

`check` says how many panels this computer will open. It goes by the cores first (four panels a core); `--pages=200` asks for more whatever the cores, about 0.35 GB each, as far as the free memory goes.
`--show` puts the windows on screen, `--minutes=30` ends it early, Ctrl+C ends it and still makes the report. What it made is in `realora-swarm` in your home folder:
open `report.html` there, and the `sheets` folder for the pictures. Later: `git pull`, then the last line again.

This fills the memory with real work; it does not look for faulty memory. For that, Windows has its own test (`mdsched.exe`, it restarts the computer), and MemTest86 from a USB stick is the thorough one.

## With Claude Code on that computer

Open Claude Code in the Realora folder and say: *Follow tools/watch/SWARM.md: start the swarm, then one agent a sport to look at the pictures, and fix what they find one by one.*

1. Start `node tools/watch/swarm.js` in the background, and make sheets as it goes: `node tools/watch/swarm.js report <its folder>` whenever new ones are wanted.
2. One agent a sport, one for the main screen and the phone (more on a slate with many games: one a game). Each gets the brief below and its part. They look, they change nothing.
3. Every finding is checked against the numbers (`moves.jsonl`) and reproduced before it is touched: `node tools/watch/swarm.js replay <folder> --games=… --from=<ISO>` plays the evening again
   with the script as it is now, asking Real nothing. Fixed one by one, each with a check that fails before.
4. **No weight is fitted on the games watched.** A wrong rule, a missing case or a crash is fixed; a number that is only "a bit high" is measured on other games first (`tools/replay/README.md`, and `pending/README.md` for the windows that are shut).

A recording is Real's data: it stays out of the repository (`--out` inside it is refused).

## The brief for an agent that looks

Realora is a panel on realapp.com for a sports bettor. Its owner (non-technical) wants every problem found BY LOOKING AT PICTURES, never by reading the code.
Do NOT open real-predictor.user.js, the tests or docs. Look at pictures, and check what they say against the yellow strip and against each other.

Everything is under W, the run's folder (swarm.js prints it as it starts; default `~/realora-swarm/<date>`)
- W/sheets/*.jpg — up to four panels of one player or team side by side, named `<sport>_<gameId>_<who>_<desk|phone>_NN.jpg`, oldest first. New ones appear every couple of minutes (games are on right now), so list again as you go. This is what you look at (Read tool).
  The yellow strip above each panel is the harness's: who, stat (empty = the first stat), part of the game, score, period, clock left, and Real's own box line a moment AFTER the picture was taken. So a box one play ahead of the picture is not a defect.
- W/pics/<sport>_<gameId>/*.jpg — the single pictures at full size when something is too small. W/pics/main/*.jpg — the main screen, scrolled.
- W/pics.jsonl — one line a picture: t, f, who, stat, part, clock, box, and the words on it (pj = the projection box, an = the headline, tx = chart + insight). Use it with a small python script to follow one player's number through the game once a picture made you suspicious.
- W/moves.jsonl — each line one game at one moment: {t,id,sp,f (share of regulation gone), c (score · clock), r: [[personId, stat, part, has, projection, kind, before, why, lean], …]} — kind "live" = on track now. For a number's whole path.

How the panel works, so you don't report what is meant: a line marked "ours" is the panel's own (Real's lines can't be read here, signed out). Blue = tonight. Solid blue = so far, hatched = still to come, dotted line = the projection. "had 111.2" = the number before the game. Bars: green over the line, red under. A long run is deliberately never recommended. Percentages under 5 games are grey on purpose. Colours, layout and wording are the owner's choices: report what is broken, contradictory, cut off, overlapping, confusing or empty, not taste. Pictures of players are missing on purpose (blocked here: initials shown). The bottom of the panel is cut by the window: normal. The strip "Reading the plays of N games…" is loading: only a defect if it never ends for the same page minutes later.

Look for, in this order:
1. LIVE PROJECTIONS that are wrong or can't be: under what they already have; far from what has + time left + usual rate give; not moving when the game did; jumping with nothing behind it; whole ≠ sum of its parts (points+rebounds = P+R, halves = game, both sides = total, margin vs the two scores); a part not begun / over / on now shown as the wrong one; missing ("No projection") on a game that is on where a number could be given; the arrow or "Over by" disagreeing with the number, line, or insight sentence; a player who is out, benched or fouled out still projected to add.
2. Numbers that disagree with Real's box or with each other in one picture (chart bar, strip, insight, tabs, headline).
3. Visual bugs: overlap, clipped text, wrong wrapping, lone words, empty boxes, things out of line, labels on each other, unreadable small text, a dotted line going the wrong way. Phone and desktop.
4. Missing features ONLY about projections and reads (at most 5, best first).

Write your findings to `W/found/<your part>.md`, most important first, each as:
  ## <short title>   [wrong number | visual | words | missing]  [sure | likely | unsure]
  Seen: the picture file(s), and exactly what is on them (quote the words and numbers).
  Should be: what and why (with the arithmetic).
  How often: how many pictures you saw it in, out of how many where it could be.
Don't pad: ten real ones beat forty maybes. Check each one on a second picture or in the jsonl files before you call it sure. Look at a minimum of 25 sheets. Change nothing, start nothing, write only your findings file. Your final message: the titles only, one line each.
