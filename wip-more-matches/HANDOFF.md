# More matches — handoff (Dec 28 2026). Take this folder out before anything is merged to main.

**The owner's words:** "do you think we can add more soccer matches? theres more games thats live right now that real doesnt have on their site … like for example hornchurch vs boreham , sutton vs southend etc or college baseball … also looking forward to adding esports". He was told what ESPN has and what it lacks, that ESPN's odds are never read, and that player stats would be thin; asked whether to build "More matches" for soccer on ESPN's free feed he said **"Build More matches"**. That is the yes for this feature only. College baseball and esports are not asked for yet.

**Built on 1.84.77** (branch point `bb0cf50`), in one block of the script: `/* 1.85.0 — More matches: soccer Real doesn't have` to `/* ---- 1.85.0 — More matches (end) */`, right before "1.83.8 — Game · Stats · Lists"; its CSS at `/* 1.85.0 — More matches`. Names `mm*` / `MM*`. The block's own comment says what is read, when, and what the projection was measured at. Hooks: `view.mm` in `nvPg`, `nvPlace`, `nvHead`, `nvLeave`, `renderInner0`, onClick (`/^mm[A-Z]/`), the main screen's region `mm` (`HM_RG`, `HM_ORD`, `hmHtml`), and wherever the other views are put away.

**What it does:** Stats > "More soccer": the day's matches ESPN has and Real doesn't, by league, today and two days on; a match's page with score and minute, projection (before and in play), goals / cards / subs, stats where ESPN has them, last 10, line-ups, meetings, table. Seen working on real matches that day on a phone width (Hornchurch v Boreham Wood live).

**Checked:** `tests/v253_more_matches_unit.js` (made-up day: `tools/preview/more.js`). The projection on 1,969 finished matches of 4 leagues, before kick-off and at 30', 60', 75': chances come in about as often as said (block comment; `wip-more-matches/m3.js` is the script, it needs ESPN month files in `hist/`, never in the repository).

**Left to do**
1. Guards that will name the new code: `tests/_sx.js` (OUT needs `sxCrest: "() => ''"` and `sxHome: '() => {}'`; `hmGames` is in NEU already), `tests/v180_home_guard_unit.js` 1a (`mmReal:hmGames`), `tests/look_unit.js`'s stylesheet budget (measure; raise with a line why), `tests/v171_sx_guard_unit.js`, the main screen's page tests (a new region `mm` after `sp`), `nvPg` / `nvPlace` tests.
2. Look at it on desktop, in the wide main screen, with 70+ matches on a Saturday, at 320 px, a match before kick-off and one finished (`node wip-more-matches/look.js phone 401889410`; paths in it are the old session's, put yours in). Fix what looks wrong. Check that ‹ and Stats lead back, a game clicked on Real leaves it, folding and unfolding keeps it, a tap is never lost to a redraw.
3. `mmReal` (leaving out what Real has): check on a real day against Real's soccer list with the main screen open; two different names for one side are the risk.
4. A sentence in the empty-search page and in "Off now: Soccer …" is not needed; leave them.
5. Previews `more-list`, `more-match` in `tools/preview/build.js` + its README.
6. CLAUDE.md: under the outside scoreboards' hard rule, this exception with his words (ESPN's scoreboard, summary, schedule and standings for matches Real doesn't have; display only; never its odds; tab memory; to nobody); a short layout line. `docs/HISTORY.md` block + "Tests by version", `REAL-DATA.md` untouched (it is about Real).
7. `@version` (1.85.0, or the next free number: look at origin/main first), rebase on origin/main, whole suite, pull request, squash merge as CLAUDE.md says, then tell him in a few plain words.

**The whole suite on 1.84.77** (this session): 531+ files passed; `v18442_press.js` 3a fails about one run in two on this machine, a gauge that ticks 0.0003 between two draws: the check's tolerance, not the panel.
