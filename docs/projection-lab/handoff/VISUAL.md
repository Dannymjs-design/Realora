# Visual review 1. Realora 1.95.0, origin/claude/projection-lab 42d8054, Dec 31 2026

Pictures under <lab data>\visual\ : real\ = the real panel on real data, signed out, before games;
phone\ and desk\ = the made-up games (tools/preview); real\es*.png = esports from the tests' made-up year; sheets\ = side by side.
Line numbers are of real-predictor.user.js at 42d8054.

NOT SEEN: a real game in play (none was on; first start 11:00 AM). In-play findings are from made-up games. UFC, golf and tennis: made-up only
(none on today's list). Real posted lines need a sign-in, so real\ rows all say "ours". Light theme: only the folded button has one; not looked at.

## Ranked

1. PROJECTIONS TAB IN PLAY HIDES THE NUMBER FROM BEFORE THE GAME (breaks the standing rule)
   phone\nba-live-projections@phone.png, desk\nba-live-projections@desktop.png, sheets\d5.png (soccer, NHL)
   A player's cell reads "29.8" and maybe an arrow. What he has (20) and what was read before (29.8) are only in the hover title
   ("has 20 now, the reading: 29.8"), so on a phone they cannot be seen at all. Score by part and Team numbers show now > on track, never the read one.
   Why: "is he ahead of what we said?" cannot be answered; an arrow has no size.
   Where: line 43709 (the cell, title "the reading: ..."); the live number function around 33240-33256 already holds it as `ref`.
   Fix: a second small dim line in the cell, 12 px: "20 now, was 29.8" on players; "before 111.3" under Final and Team numbers. Layout + text.
   The prop and team-total meters (desk\nba-live-props) lack it too: add "before 26.3" to the "likely 23-34" line.

2. THE MAIN SCREEN'S BIGGEST CARD CAN LEAD WITH "usual 0.0"
   real\r-different.png (Reed 5.0 PTS, usual 0.0), real\r-home0.png (Vucevic, usual 0.0)
   The first full card said a 15-minute bench player went from 0.0 to 5.0. Checked: his "other" games were five zeros in 8 minutes. As more games
   loaded the card changed person (in another run: Champagnie, usual 5.7).
   Why: it is the first thing read and it looks like a broken number, about someone nobody has a line on.
   Where: hmTook, line 52098. With all zeros the spread falls back to 1, so he scores highest.
   Fix: skip when the usual is 0 or his usual minutes are under about 15 (and ask for 5 other games, not 3). Logic only, one condition.

3. ROUGH LINES STAND FIRST IN A FOOTBALL GAME
   real\r-nfl1.png (Fagnano 50.5 PASS YDS, 143.9 rough, above Burrow), real\r-ncaaf.png (Jackson 8.5 PASS YDS, 1 game played)
   Why: the first rows of the game are the ones with least behind them.
   Where: hmBoard, line 52294, `size` sort by hmSize (tries a game, so one odd game ranks a man top).
   Fix: sort rows with fewer than 5 games held after the rest. Order only.

4. A ROW THAT SAYS UNDER OPENS A PAGE SET TO OVER
   real\r-pl0.png: "8.2 Under our line 9.5, 6 of 10 under", and just below "Over 9.5: 4 of last 10" with red tiles 40, 40, 40, 37, 11, 39 %.
   Why: the same fact is told twice in opposite directions; the red looks like bad news for the side we lean to.
   Where: hmRowGo, line 53333: `side: side || (long run under ? 'u' : 'o')`.
   Fix: before 'o', use the row's own lean (hmPj(r, g).lean) for a player's number. Never move it after he has touched Over / Under. One expression.

5. A TEAM'S PAGE NEVER SHOWS WHEN IT PLAYS, OR THAT IT IS ON (phone)
   real\r-team.png ("Spurs NBA 29-6", its "Thu 12:00 PM" cut), phone\sx-cbb-1h-live@phone.png ("12-10 live now" wholly cut), team-combo, sx-lines-nfl
   Where: sxHeadHtml line 55993, `r1` puts the record before the time and .sxrx (line 20921) hides what does not fit, 18 px high.
   Fix: put the time / live part first in r1, and on a phone draw the league pill as its icon alone. Layout only.

6. "ALLOW LESS PTS"; "opponent allow less PTS"
   real\r-game0.png (SAS allow less PTS, CHA allow less REB), real\r-home2.png (opponent allow less PTS)
   Why: not English, and with "opponent" it does not say who.
   Where: line 50589 ("${ok} allow ... less"), 50590; the fallback word is at 50585. Fix: "SAS allow fewer PTS" ("less" only for yards); when the key is
   not known use the game's own key (LOU @ BC is on the row's head). Text only.

7. "5.4 expected" BESIDE "needs 7" DOES NOT SAY "MORE"
   phone\home-live@phone.png, desk\home-live@desktop.png, phone\saved@phone.png, phone\sx-now-saved@phone.png
   Row: has 4, needs 7, Watch 5.4 expected, line 10.5, on track 9.4. 5.4 reads as his final number.
   Where: line 56296, `${n1(r)} expected`. Fix: "5.4 more expected" (the insight already says "8 more expected"). Text only; check the narrow row keeps one line.

8. ONE THING, FOUR WORDS: "was 9.2", "before 22.8", "before the game 6.7", "as read 83.9"
   home-live, sx-now-saved, sx-now-home, sx-cbb-1h-live (phone\). "was 9.2" under "on track" reads as a moment ago.
   Where: hmPjHtml lines 52812-52815 (`was`), combo rows, sxPjStrip line 56602. Fix: "before 9.2" in rows. Keep "as read" only for a reading made during play. Text only.
   With it: where the live number equals the one before, the page leaves the old one out (sx-player-live: 7.6 alone, `kv(...) === kv(...)` in 56602).
   Say "same as before the game" so the rule holds there too.

9. ESPORTS: A PLAYER'S OR TEAM'S PAGE DOES NOT SAY THE MATCH IS ON
   real\es4.png, es6.png, es7.png: "CFX vs GLU, Thu 8:43 AM" an hour into the match, while the main screen has the red dot, Map 2 and 1-0.
   Why: he sees a grey number "from before the match" and no reason. Every other sport says "live now".
   Where: sxHeadHtml reads `c.next.live` / "live now" (line 55983 area); the es block's card (after 61338) does not give it.
   Fix: give the next match its live mark, and "Map 2, 1-0" after it if there is room. Text only.

10. LONG DASHES LEFT IN WORDS HE READS
   "Live [dash] now > on track for" (32985, on every Projections tab in play); "... [dash] what the buttons do" (34051); "If LKP win by 14+: 4% now [dash] 1 pre-game
   pick leans ..." (29042); "another line of the same bet" row (33474-33476); settings "Phone layout [dash]" (54383) and "Edge key [dash]" (54431).
   Fix: a comma or a full stop. Suggested first one: "now, then on track for". Text only.

11. "ours" ON EVERY ROW, A THIRD LINE IN FOOTBALL
   real\r-home2.png, r-nfl1.png: the head already says "Real lists no player lines here: these are ours", then each row repeats the chip, and beside
   PASS YDS / RUSH YDS it wraps and makes the row a line taller (about one row fewer a screen).
   Where: hmRowHtml line 52829 (`<i class="ow">ours</i>`). Fix: keep the mark (the dotted line and the word), but in football print the short stat and "ours"
   on one line (white-space nowrap, 12 px), or drop the chip only where the group's own note says it. Layout only.

12. THE LIVE PLAYER PAGE SAYS "HAS 19" FOUR TIMES BEFORE THE CHART
   phone\sx-now-saved@phone.png: "19 points so far, needs 3 more", "8.4 expected", insight "On path to 27.4. Has 19 ... 8 more expected", "Tonight: 19 so far, counted once past 21.5".
   Why: on a phone the chart starts at the bottom of the screen; the new facts (usually 17 by now) are buried.
   Where: the insight's own words in play (sxInLive / the panel's count) and line 56443. Fix: the insight starts at "Usually 17 by now"; the tally note becomes
   "Tonight counts once past 21.5". Text only (Claude's own insight wording is not to be changed without his yes: only the panel's count).

## Smaller, real

13. "Not found" and nothing else for a name that matches nobody (phone\find-none@phone.png; line 55933). Say what was looked for and what helps:
    "Nobody called qellimar. Try the last name alone." Text.
14. A game's total is filed under one team ("BC, Game total 143.5"; real\r-home3.png). Name the row LOU @ BC. Line 52831 (T name). Text.
15. Desktop log on a part: the same number twice, "Maps 1-2 KILLS 37" and "KILLS 37" (real\dk5.png). sxLogHtml line ~57506: `labs` drops the stat's own
    column only on the whole match. For esports the part's box is the part's, so drop it there too. Layout.
16. Small white rings over the bars of CS2 "Maps 1-2" (real\es6.png); what they mean ("a long map, a short one") stands far below, after Supporting stats.
    Put the key right under the bars. Layout.
17. Score by part before the game mixes 28 with 27.9, 115 with 111.3, 8 with 7.5 (phone\nba-pre-projections@phone.png), so the digits do not line up. One decimal always. Text.
18. The saved row's sport icon can fall to a line of its own (phone\home-quiet@phone.png, Otto Morwood). Keep bookmark and icon together with the name. Line 52831. Layout.
19. Stat chips: "Passing yards, Rushing yards, REC YDS, Receptions" (real\r-nfl.png). hmQsOf line 52916 shortens over 13 letters: raise it to 15 for "Receiving yards". Text.
20. "Real's own injury words" cut mid-word: "commissioner's exempt li" (real\r-nfl.png, Out tonight). Let it end at a word. Text.
21. The last filter, the blue "Card 32.5" / "Real 6.5", is always half off the screen on a phone (phone\sx-player@phone.png). It names whose line is shown. Put it first in the row. Layout.
22. "In yellow: heading the wrong way." is said when nothing is yellow (phone\team-combo-live@phone.png; line 53235). Say it only when a leg is. Text.
23. The settings' small arrows are 16 x 22 px (audit.md), and one falls to its own line ("Use newer Claude models as they come out"). Join it to the last word. Layout.

## Looked at and fine
Contrast: 0 failures in 54 phone views; no text under 12 px but a chart's date labels at 11.9. Main screen, Saved list and History, search, combos, periods, Pictures,
Stats, soccer matches, the wide desktop, the live meters: clear, nothing to change beyond the above.
