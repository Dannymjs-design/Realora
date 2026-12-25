# Step 3, first version — one number on every screen for a side in play; parts that add up
Reports: `S/r13/footprint/REPORT.md` gap B (tried on a copy: 17 of 17 states equal the tile, 780 bytes, about 1 ms a call), `S/r13/live/REPORT.md` 3.4. Your deciding check is agreement, not accuracy.
1. The main screen's side numbers in play (`hmMdlNow`, about line 50042) and a side's stat page use the score and the clock alone; the game's tile asks the tracker. Late in a game they differ (NBA 104–110 with 2:00 left:
   226.6 on the tile, 223.6 on the row; men's college total at 2:00 within 10: miss 7.0 against 8.1; NHL level with 5:00 left, overtime 75 % against 47 %). Make the row and the side's page ask the
   tracker, by a small helper beside `sxProjOf` (about 46451): `v180_home_guard_unit` forbids the tracker's name in the main screen's block. Where the tracker can't answer (no clock, a sport it doesn't follow): as today.
   Cost: measured per draw with 16 games in play; kept while the game's state stands; no slower tap (`v18450_twice_unit`).
2. The same question for a side's total, margin, team total and win chance on: the tile, the live card, the main screen's row and its game page, the stat page. List every pair that differs on 60 made-up
   states (all team sports, early to late, close and rout, overtime), fix what comes from two rules, and write down what is left with its reason.
3. Parts that add up on the Projections tab (`projLive`, about 32811: "the parts may not add up to it exactly" outside the NHL). First a check that finds where the parts as shown don't add up to the Final by more than
   rounding, on real recorded shapes; then one rule: the Final stands, the parts are shared out from it (what is over is exact, the rest by the model's own shares), as `sxPt…`'s "one parent" of
   1.84.20 does on the stat page. A part's own card beside the whole game's card agrees with it. The Final itself never moves. These parts' numbers are not sent to Claude: check that they aren't.
Not yours: players' cards, football's rest rule, hockey's shots (step 3's second version does those in another worktree): keep out of `plOpp`, `trackPick0`'s props, `sxEnRest`.
Deciding figure: in the 60 states every side's number is the same on every screen, to the rounding; and on the tuning games the row's average miss is the tile's.
