# Fable's number 2 — team counts by their own clock. Written 08:45 UTC Dec 24 2026, before any game of Dec 24 or later was opened.
Candidate p2.js md5 fad3f117ff06d06d9f4cfb3dcb3a3292 against main1790.js (13438ed's script). Fitted on games before Dec 20 (TUNE: a bug check only, cmp.txt).
Scored ONCE, on finals starting Dec 24 00:00 – Jan 4 24:00 Eastern (fetched about Jan 5), run3.js --noprops --nototals, both arms on the base's priors and lines, cmp.js's numbers: rows with a thin prior out, a game the unit, 90 % bootstrap.
Judged on the chance (Brier) and the one-way error, over Mid and Late together:
 1. The whole idea PASSES when, over every league × count together (each game's rows, each count's Brier change in its own base Brier), the change is below 0 as a point estimate and its 90 % interval's upper end is under +2 %.
 2. A league × count (made free throws of each league, NHL hits, soccer shots, soccer cards) is TAKEN OUT when its own Brier interval lies wholly above 0, or its one-way error at the half and at 75 % is both larger in size than the base's by more than 0.2 counts. Under 15 games it is not judged alone: it follows 1.
 3. Any other count, total, margin or prop that differs at all from the base: a defect, nothing ships until it is explained.
MAE is shown and decides nothing (a mean's error on a skewed count can rise while its bias goes).
