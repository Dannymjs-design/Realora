# Working on Realora 1.93.0: what every agent needs to know

Realora is one Tampermonkey userscript, `real-predictor.user.js` (67,000 very long lines), a panel on realapp.com for a sports bettor. The owner is not technical; they look at the screen. Read `CLAUDE.md` of the
repository for your part (grep it; it is long) and `docs/HISTORY.md` for the block of any feature you change (grep by function name) BEFORE you change it: most odd-looking code answers something the owner once asked for.

The owner's list of Dec 30 2026, word for word:
"More requests. Think critically about each one before you build it (what could break, what else it touches, how you'll test it), and have your agents work the same way.
MISSING INFO 1. LOU + AUB game: the supporting stats show question marks. Try your best to piece them together. I know our panel is smarter than that. 2. "When it came in" is mostly blank. I'm pretty sure a source has that info. If none does, work it out from what we do have so I can see it on screen. Same for every other feature on the cards. Leaving something blank is the very last option, only if it truly can't be shown. 3. Never make up numbers. Build them from real data, and mark anything estimated.
PROJECTIONS 4. What does "no projection open their next game" mean? I shouldn't be seeing it. Every stat should always have a projection, with 150% effort, even for teams with barely any history. Think outside the box: find similar-performing teams with more stats and judge from those.
LOADING 5. I had to press something to make the supporting stats pop up. They should load automatically. Nothing in the panel should need a press to load. I'm not trying to save data or memory. 6. Remove the "More" button from every stat name section, plus anything else I have to press to load more.
FILTERS AND SCREENS 7. Make two separate filters: one for search and one for the cards. 8. A filter should close as soon as I pick something. 9. When I open a team total from the main stat page and there's no H2H data, go to the L10 screen instead. 10. Remove the table visual and the long runs filter.
BUGS AND NOTIFICATIONS 11. Raising or lowering the line makes the page move down. It should stay put. 12. Realora's notifications in Edge still show the Edge picture … 13. Add emojis to the notifications.
Check each item on screen before calling it done, then tell me where every one stands."

## Hard rules
- Real (realapp.com) is read-only: GET only, through the panel's own readers and pool (2 at a time, 120 ms apart, a kind held after a 429). Never a new road to Real. Never a comment, vote, post, odds, price or moneyline field.
- ESPN (`site.api.espn.com`, `sports.core.api.espn.com`) and NCAA.com only through the script's own `extGet` / `S3_SP` / `s2Url` / `MM_URL` ways, GET, anonymous, a checked address pattern, two at a time 150 ms apart. No field of an odds, line or win chance is ever named or read.
- No number is made up. What is worked out rather than read is marked (≈, "about", "our estimate"), and says so once in few words. A wrong number is worse than a blank; a blank is the last resort.
- Nothing of the stat pages goes into a reading, the learners, Claude's readings, or Edge (`tests/v171_sx_guard_unit.js` holds it).
- Captured answers of Real or ESPN never go into the repository (tests use made-up games: `tools/preview/fixtures.js`, `espn.js`, `iceball.js`, `solo.js`).
- No em dashes in words the owner reads; plain short words; phone is 390 px wide; nothing under 12 px.
- Comments in the file's own style: short, dated "1.93.0", with the owner's words quoted where they are the reason. No model names anywhere.

## Your place
- Work ONLY in your own git worktree (given in your task), on its branch. Others edit other parts at the same time and all is merged line by line: keep edits local, never reflow or rename across the file, touch as few of the long lines as you can. Don't change `@version`, CLAUDE.md or docs/HISTORY.md (hand their text over in your report).
- Edit with small scripts that assert the old text occurs exactly once, then `node --check`.
- Commit with the two lines at the end:
  Co-Authored-By: Claude Opus 5.6 <noreply@anthropic.com>
  Claude-Session: https://claude.ai/code/session_01QpndCQUG2yMVyLYsLTCwmg
  Never push, open a pull request or merge.

## The lab: the real panel on tonight's real games
`/tmp/claude-0/s/004305553038/scratchpad/lab/` (a hub is running on 127.0.0.1:8793: one signed-out visitor to Real for all of us, GET only, recorded, and ESPN / NCAA.com the same way; never start a second one, never go round it; if it is down say so in your report, or start it again with `nohup node hub.js > hub.log &` in that folder).
```
export NODE_PATH=/tmp/claude-0/s/004305553038/scratchpad/pp/node_modules PUPPETEER_EXECUTABLE_PATH=/opt/pw-browsers/chromium
cd /tmp/claude-0/s/004305553038/scratchpad/lab
node ids.js ncaaf 48328                      # who is in a game (sport, Real's game id)
timeout 110 node look.js --script=<your worktree>/real-predictor.user.js --sp=ncaaf --k=t --id=324 --n=Louisville --key=LOU --part=q1 --out=/tmp/…/lou.png --h=3000 --txt   # a side's page, its picture and its words
timeout 110 node look.js … --k=p --id=495204 --n="Jeremiah Cobb" --key=AUB --tid=38 --pos=RB --stat=ruyds --part=q1 --phone
timeout 110 node look.js --home --hsp=ncaaf …  # the main screen
--do="<js in the panel's own scope>"  runs once it has settled (e.g. sxAct('sxStat',{dataset:{v:'yds'},getAttribute:()=>null}); or HM…), then waits again and takes the picture; --paths lists what was read
```
LOU @ AUB is Real's game 48328 (college football, on since 16:30 UTC Dec 30; LOU 324, AUB 38). Look at the PICTURES (Read tool), not only the words: the owner sees pictures. Take before and after. Put your pictures in a folder of your own under lab/.

## Tests
- Plain node: `node tests/<name>_unit.js` (each prints ok / WRONG and "N checks, 0 wrong"). Write new ones `tests/v269_<part>_unit.js` / `v270…` (use the number in your task) in the style of `tests/v259_pieces_unit.js`, `v265_page_quick_unit.js`, `v267_when_change_unit.js`: a made-up game, every expected number worked out in the test, each check wrong on the script before (`RP_FILE=<old copy>`: `git show origin/main:real-predictor.user.js`).
- Then every existing test your change can touch (grep the tests for the functions and words you changed). Where an old test pinned what the owner now wants otherwise, change it with a comment saying so; never loosen a check to get it green.
- The computer has 4 cores for all of us: at most 2 processes of yours at once, commands of about a minute; long lists of tests in the background with a log, two at a time. Stop only what you started.

## Report (your last message, under 600 words)
What was wrong and why, what you changed (functions), what the owner now sees (with the paths of before / after pictures), what is estimated and how it is marked, how accurate that is where you could measure it, tests (new, changed, run and their results), what is left blank and why it truly can't be known, risks, the text for docs/HISTORY.md (a bullet of 3 to 8 lines) and for CLAUDE.md (1 to 4 lines, only what the next one must know), branch and commit id.
