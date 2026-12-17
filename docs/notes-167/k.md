# 1.67.0 (k) — Across every sport: the panel itself

Group (k) of 1.67.0: features for what every sport shares — ★ your bets, the Games bar, the second opinion's notice, the Results tab,
the Live board, the Projections tab, the time windows and the 🔧 problem report. The games list (🎯) and one sport's own rules are
other groups' work. Every feature here is display only: no new request to Real, no Claude call, nothing new stored, nothing new sent
to Claude, Edge, the review, the learners or the problem log, never a price. No new ⚙ setting, no new CSS (look_unit's CSS cap is
untouched: the new lines use the classes already there — `msg`, `dim`, `small`, `sec`, `gc`, `over`, `under`, `atg`, `wrow`).

## (1) HISTORY block

- **1.67.0 (k) — Across every sport: the panel itself** (the readers' ideas from tonight's watches, the "all" and "all team sports"
  rows; built on 1.66.0):
  - **★ the moment you took it** (`mbmTook`). "Your bets on this game" said the reading's number for a line taken in play ("66% when you
    took it" — the reading's, not the line's at that moment) while the mark has kept the line's own chance, the score and the game's
    moment since 1.63.5 (`cn`, `sc`, `gm` — ladMoment). Now the row says "took at 74% · 41-44 · 6:12 2nd Quarter"; a line taken before
    the game, or a mark from before 1.63.5, keeps "66% when you took it". Inside `.mbbox.nolog`. Test: v167k_unit check 1.
  - **★ its chance since you took it** (`mbmPath`, `MBM_PTS` 4, `MBM_MIN_S` 120, `MBM_MOVE` 3). In play, under the row: "since you took
    it: 74% → 81% → 75% → 67% now, in the last 10 min" — from 1.66.0 (b)'s `trdPMem` (each line's chance as its card said it, this tab's
    memory; looks before the mark left out), up to 4 looks sampled evenly plus the chance now; nothing under 2 minutes of play since the
    mark or when the chance moved under 3 points. Tab memory only; inside the ★ box (`.nolog`) — never Claude, Edge, the review, the
    learners, the problem log or the watch log. Test: check 1.
  - **The Games bar: each reading's own record** (`glrRecTxt`, `GLR_SLOT`). A finished game's row said one record (the pre-game
    reading's, else the first kept) while gamesIdx has kept each slot's since 1.49. Now a game with two or more graded readings lists
    each in slot order: "final 108-109 · Pre-game 5-2 · Live 3-1 · Late 1-0 by the box"; one reading: "· 5-2", as before. Test: check 2.
  - **The Games bar: today's record** (`glrToday`, `glrTodayHtml`). The bar's head adds "today 11-5": every reading's record of the games
    that started today by this browser's clock, among the rows the bar holds (a search narrows it); its title splits it — before the game,
    in-game, by sport ("NBA 9-3, NHL 2-2"). The shown record as each reading's record counted it, never ★ marks. Test: check 3.
  - **The second opinion's margin** (`op2Mar`). op2Compare has kept `dMar` since 1.58; the notice said the total alone. Now: "Its margin:
    OKC +7 (the first: OKC +10)." — "level" for a tie, and each side named where they put different sides ahead ("SAC +2 (the first: OKC
    +4)"). Placed after the picks sentence (agrees) or after "The same material read twice…" (differs), so 1.58's own words are unchanged.
    Test: check 4.
  - **Results: the projected score against the final** (`rfTilesHtml`). Under the record of a reviewed reading, and of one settled by the
    box: "The projected score against the final: SAC 108.4-116.2 OKC → 108-109 · the total 224.6 → 217 (7.6 under the projection) · the
    margin OKC by 7.8 → OKC by 1 (6.8 off)" ("right on it" under 0.05). The reading's saved `projected_points` against the review's final,
    else the box's; team sports with two sides only (none for a one-on-one match or golf). Test: check 5.
  - **Results: why the props missed** (`rfMissHtml`, `RF_PL` 4). Above the review's misses: "Why the props missed, by Real's box — 3 props
    missed: minutes drop ×3 (Dario Acorn, Sami Gale, Jay Willis) · a blowout ×1 (…) · foul trouble ×1 (…)" — 1.52's autopsy tags
    (`graded.autopsy`) counted over every lost prop (a prop and its safer line: one prop), most often first, up to 4 names and "+N",
    `herWords` for women's sports; from 2 lost props with a tag. Test: check 6.
  - **The Live board's night so far** (`lbTallyHtml`). Under the board's heading in play: "So far: ✓ 4 won · ✗ 1 lost · 9 at your bar now
    · 3 waiting for the drop" — lbBuild's own lists (`hit`; `drop` with why 'lost' — a line dropped under your bar is no loss; the lines
    drawn; `wait`; the Props tab has no waiting); only once a line has won or lost; not while the find box searches, nor at the final (its
    Won / Lost lists say it). Test: check 7.
  - **Projections: running ahead, running behind** (`pmvRows`, `pmvHtml`, `PMV_STAT`, `PMV_N` 3, `PMV_MIN` 1.2, `PMV_ABS` 1.5,
    `PMV_PLAYED` 0.2, `PMV_WORD`). Above the player tables in play: "Running ahead: Aday Marr 10 pts › on track for 13 (read 6) · … Running
    behind: Zeke Lavell 3 pts › on track for 14 (read 20) · …" — each player's main number (points; hockey's shots or a goalie's saves;
    soccer's shots; football's yards; baseball's total bases or strikeouts — the first his projection has), on track for as projLive's `pl`
    says it (what he has plus his projection's rest), the 3 furthest each way by |Δ| / √(projection + 1) past 1.2 and past a fifth of the
    projection (1.5 at least), from a fifth of the game played; none at the final or while the find box searches. Test: check 8.
  - **The time windows' record in this game** (`winRecTxt`, `WIN_REC` 3). Under "Earlier windows": "This game's windows — 2 of 4 came in ·
    they said 57% on average at their start" — from `winl`'s settled windows with their chance at the start (`p0`, kept since 1.54), an
    unseen one left out; each kind its own ("scores: …", "cards: …", "points: …") when there is more than one; from 3 settled. Test: check 9.
  - **🔧 the report at a glance** (`dgGlance`, `DG_TOP` 3; diagReport's `dgLine` / `dgOld`). The kinds now open with "AT A GLANCE: 14 kinds ·
    11 from v1.67.0, 3 from older versions · the most often: [Live tracker crashed] ×40 · [A reading section crashed] ×12 · [Slow box] ×5"
    (the lines above — header, settings, requests, the readings the misses asked for, SLOW MOMENTS — stay where they were: v122_unit reads
    them by position), then this version's kinds, then an older version's under "FROM OLDER VERSIONS (N kinds) — most likely a tab that
    hadn't reloaded yet:" (each line as before: `[kind] ×n (version) — detail`). Kinds, counts and versions only. Test: check 10.
  - Tests: `tests/v167k_unit.js` (31 checks; 27 fail on 1.66.0 — the 4 guards pass on both). Fixtures: an SAC @ OKC game shaped like
    tonight's NBA `/stats` snapshot (Q2 1:15, 47-51), the players' names made up.

## (2) CLAUDE text (for the layout list)

1.67.0 (k) (across every sport — the panel itself; display only): `mbmTook` / `mbmPath` / `MBM_PTS` / `MBM_MIN_S` / `MBM_MOVE` (a ★ line's
row in "Your bets on this game": "took at 74% · 41-44 · 6:12 2nd Quarter" from the mark's own `cn` / `sc` / `gm`, and in play "since you
took it: 74% → 81% → 67% now, in the last 10 min" from `trdPMem` — inside `.mbbox.nolog`), `glrRecTxt` / `GLR_SLOT` (a Games bar row's
record a reading: "Pre-game 5-2 · Live 3-1 · Late 1-0"), `glrToday` / `glrTodayHtml` (the bar's "today 11-5", its title split before the
game / in-game / by sport — gamesIdx only, never ★ marks), `op2Mar` (the second opinion's notice: "Its margin: OKC +7 (the first: OKC
+10)."), `rfTilesHtml` (Results: the projected score, total and margin against the final), `rfMissHtml` / `RF_PL` (Results: the autopsy
tags over every lost prop, with the players), `lbTallyHtml` (the Live board's "So far: ✓ 4 won · ✗ 1 lost · 9 at your bar now · 3 waiting
for the drop" in play), `pmvRows` / `pmvHtml` / `PMV_STAT` / `PMV_N` / `PMV_MIN` / `PMV_ABS` / `PMV_PLAYED` / `PMV_WORD` (Projections:
"Running ahead / Running behind", from projLive's `pl`), `winRecTxt` / `WIN_REC` (the windows' record in this game, from `winl`'s `p0`),
`dgGlance` / `DG_TOP` and diagReport's `dgLine` / `dgOld` (🔧: "AT A GLANCE: …" at the head of the kinds, this version's kinds first, an
older version's under "FROM OLDER VERSIONS"). No request, no Claude call, nothing stored or sent; never a price.

Hard rules: no change. (The ★ chance path is one more thing drawn inside the ★ elements only — the ★ rule already covers "the panel's own
chance … from the tracker's own numbers in tab memory … drawn inside the ★ elements only (`.nolog`)"; if the rule's list is kept
exhaustive, add "the chance path under a ★ line (1.67.0 (k), `mbmPath`)" beside the trend warning.)

## (3) TEST HOOKS

None added. No exact string the browser tests replace was touched.

## (4) READINGS rows

None (no briefing section added or changed).

## (5) IDEAS NOT BUILT

- Trusted-market badges on a card ("this kind of market has hit 71% at this confidence") — the learner's per-category bands are there,
  but saying a band's record on a card reads as a promise; left for the user to choose.
- A stoppage log under the LIVE line (each timeout / review Real's notice told, with the clock) — the notices are display-only by rule and
  the line is already dense.
- The Live board's per-row chance history (trdPMem's looks as a small path on each card) — the ★ path is built; every card would be noise.
- "What changed since the reading" on the Team picks head (score, players out, the projection's move) — overlaps the trend warning and the
  late-news notice.
- Real's over / under poll priced live on the Polls tab, as 1.66.0 (a) does the spread poll.
- The crowd's split as a series ("Over 54% → 55% → 61%") — needs storing each read; rpLive keeps the first and the newest only.
- A combo's legs tagged "needs a blowout" / "needs a close game" from the off-script check's scripts.
- A slip warning when two ★ lines lean on the same script (leanOf exists for top picks; ★ marks never reach it by rule — would need care).
- Timeouts left and the bonus late in a close game on the Spread tile (Real sends them; basketball only; another group's sport rules).
- The Live board in the pinned / second panel view.
- Props: a filter by player status (questionable, on the floor) — the find box covers most of it since 1.30.
- Props: the last-10 median beside the line — already said in the panel's own line's reason.

## (7) REVIEW

Branch `fix/167k-rev`, from the integration branch (`claude/funny-ritchie-lbf57v`). Every finding was CONFIRMED and every one is fixed; k1–k8
each have their checks in `tests/v167k_rev_unit.js` (23 checks: 16 fail on the integration branch's script — `RP_FILE=<that copy>` —, the 7
marked "(guard)" pass on both), and k9 is v167k_unit's own checks, shown against two altered copies of the script. Display only, as before:
no request, no Claude call, nothing to Claude, Edge, the review, the learners or the problem log, never a price. Two things are now kept
that weren't (each bounded, each in the feature's own storage): a letter for each reading's kind in the games index's `sl` (k1), and a
three-number tally a kind with a game's windows (`rt`, and `rc` on a window counted — k5). Names added: `glrKind` / `glrName` /
`GLR_KIND` / `GLR_OLD` / `GLR_HALVES` (in place of `GLR_SLOT`), `MBM_NEAR_MS` / `MBM_GAP`, `winTally` / `winShown0` / `winKindOf` /
`winSettled`; `glrRecTxt` takes the entry's kinds and sport, `lbTallyHtml` the strip's list (`S`, scalpSum unless told).

- **k1 (important, CONFIRMED) — the Games bar named a reading by its slot, and filed a First look before the game.** The pre slot also holds
  a game's First look made in play, the half slot a Live reading (a trigger, a look before halftime), and the bar said "Half" / "Late" where
  the panel says "Halftime" / "Midgame", "2nd half" / "Late game". Fixed: `glEntry` keeps each slot's kind, one letter in `sl` (`glrKind`:
  slotName's own rule — 'p' Pre-game, 'f' First look, 'l' Live, 'h' halftime or midgame, '2' the 2nd half or late game; `sl` was 1, and
  every reader of it asks only whether it is there); `glrRecTxt` names each as the panel does ("First look 4-2 · 2nd half 1-1", "Pre-game
  5-1 · Live 1-2 · Late game 2-0"); `glrToday` files a First look in-game. An entry kept before the fix (`sl` 1) is named by its slot the
  panel's way, the pre slot "Pre-game" and before the game, as before. `tests/v149_unit.js`'s `rec` arrays are untouched (the kind is in
  `sl`, not in them). Checks k1 ×4 (a guard: an older entry).
- **k2 (important, CONFIRMED) — "since you took it" started from this tab's first look.** After a reload, an update or a tab opened later,
  trdPMem's first look came long after the mark: "took at 74%" over "since you took it: 55% → 67% now" — the line had fallen, the path said it
  rose. Fixed: the path says "since you took it" only when this tab followed the line from the mark — its first look after the mark within
  `MBM_NEAR_MS` (60 s; the tap draws the strip at once), or a look before the mark within `MBM_GAP` (4 × TRD_STEP, a minute of game time) of
  the first after it; else "since this tab began following it: 55% → 58% → 61% → 67% now, in the last 13 min". `MBM_MOVE` is judged on the
  values drawn, as before. Checks k2 ×2 (one through `mbHtml`, under the strip row's own key, inside `.mbbox.nolog`; a guard: followed from
  the mark). A line taken before the game now reads "since this tab began following it" too (its looks begin in play).
- **k3 (minor, CONFIRMED) — the second opinion's "(the first: …)" was a margin the tiles never showed.** `dMar` is against Claude's own
  numbers (`claude_points`), while every tile prices from the blended `projected_points`. Fixed: `op2Mar` says the first as the tiles show it
  and moves the second by the same blend shift op2Compare prices it with (its `adj`): the group's fixture now reads "Its margin: OKC +5 (the
  first: OKC +8)" (OKC by 7.8 on the tiles); with no blend, both as read, as before. The total's words before it (1.58's) are left as they
  were. Check k3 (a guard: no blend). v167k_unit's check 4 now asserts those words.
- **k4 (minor, CONFIRMED) — "N waiting for the drop" counted lbBuild's raw list.** It took in a middle's other side that is a pick now, the
  lines with nothing to wait for and a question listed twice, and disagreed with "⏳ Wait for the drop · N" drawn just above the board.
  Fixed: `lbTallyHtml` counts the strip's own lines — `scalpSum`, which `scalpHtml(r, lbBuild(false))` leaves just before the Team tab draws
  the board (the Props tab: none, as before). Checks k4 ×2 (a guard: the source order). v167k_unit's check 7 passes the strip's list.
- **k5 (minor, CONFIRMED) — the windows' record counted the last 8 kept, at the raw chance.** `winSave` keeps `st.w.slice(-WIN_MAX)`, so a
  game's twelfth window read "6 of 8"; and the average was the raw `p0` while each window was shown at the second learner's corrected chance.
  Fixed: `winSave` adds each window settled yes or no, once (`rc` on it), to a tally kept with the game's windows before the oldest go (`rt`:
  { goal | cards | pts: [settled, came in, the sum of the chances shown at their start] }); `winRecTxt` reads it, with any window not yet
  written as it stands; the chance shown at the start is `winShown0` — p0 with the window's own `kf` (a goal / a score: 1 − (1 − p)^kf) or
  `dz` (the points: a probit step), as winHtml's fx. "This game's windows — 6 of 12 came in · they said 64% on average". A game whose early
  windows went before this build counts from those still kept. Checks k5 ×3 (a guard: still 8 windows kept).
- **k6 (minor, CONFIRMED) — "N props missed" counted carried and hidden props.** Fixed: `rfMissHtml` leaves out a prop the panel carried from
  an earlier reading (`own === 'carry'`: the record and the learner count it there), and says how many were at your bar as the record counted
  them (`asShown` / `sorted` at the bar it was shown with — `graded.shown.bar`): "2 props missed (1 at your bar of 60%): minutes drop ×2 …",
  "(all at your bar of 60%)". The hidden coin flips stay in the tally, named as not at the bar — the box's reasons hold for them too. Check
  k6. v167k_unit's check 6 now asserts "(all at your bar of 60%)".
- **k7 (minor, CONFIRMED) — a mark with no chance of its own lost " in-game".** Fixed: `mbmTook` with no `cn` keeps 1.66's words — "taken
  in-game", "66% when you took it in-game" — and a mark taken in play keeps its score and moment after them: "taken · 1-0 · 67'" (an "I took
  …" tap whose line couldn't be priced). Checks k7 ×2 (a guard: the reading's number, no moment).
- **k8 (minor, CONFIRMED) — a player Real lists as not playing led "Running behind".** projLive reads his empty row as "has 0" with his
  projection's rest still to come. Fixed: `pmvRows` leaves out a player whose own side's row (found as projLive finds it) is `ruledOut`
  ("Out", inactive, suspended) or didNotPlay with no line and a reason (`didNotPlayDisplay`: "Inactive · G League - Two-Way" — three rows in
  Real's nba_24255 /stats); a bench player not on yet — didNotPlay with no reason, 13 rows at that game's start — stays: he can come on.
  Check k8 (a guard: the bench player).
- **k9 (minor, CONFIRMED) — two of v167k_unit's checks guarded nothing.** Check 1 now prices the strip's row with `liveOf` for its own
  `nums.ek`, puts looks under it and asserts "since you took it: 74% → 81% → …" inside `<div class="mbbox nolog">`; check 8's guard now needs
  `!M.err` and a player named. Shown on two altered copies of the fixed script: with `mbmPath(e, st, pctNow)` taken out of `mbHtml`, check 1
  is WRONG (31 checks, 1 wrong); with `pmvRows` made to throw, check 8's guard is WRONG with the other two of section 8.

Tests run: `node --check real-predictor.user.js`; `tests/v167k_unit.js` (31 checks, 0 wrong) and `tests/v167k_rev_unit.js` (23, 0 wrong; 16
wrong on the integration branch's script); the unit tests naming a function changed — v149, v156, v1636, v1639, v167a, v153, v154,
v154_review, v1635, v166a, v158_review, v163, v165c, v166b, v167h, v134, v134_review, v139, v151, v1581_held, v1583, v1585, v160_review,
v16312, v1634b, v1645: 0 wrong; v158_unit 1 wrong, the same on the integration branch ("READINGS.html is out of date" — a repo file, no
function of this group's); the browser tests gamelist.js, v158.js, v1585.js, projlive.js, v161.js: each `errors []`, 0 wrong.

For the HISTORY block and the CLAUDE text above, the words that changed: the Games bar's names are the panel's ("Pre-game 5-2 · Live 3-1 ·
2nd half 1-0 by the box"), a First look counted in-game; the margin reads "Its margin: OKC +5 (the first: OKC +8)." (the first as the tiles
show it); "since you took it" only from the mark, else "since this tab began following it"; the windows' record is the game's (`rt`), at the
chance shown; "3 props missed (all at your bar of 60%)", carried props left out; the board's "waiting for the drop" is the strip's count; the
movers leave out a player Real lists out or inactive.
