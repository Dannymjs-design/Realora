# Waiting to be scored

Five written rules, each frozen before the first of its games was played, kept here so they outlive the session that wrote them. Nothing in this
folder is run by the panel or by the tests. The tools are one folder up (their README); `WORK` is a folder outside the repository.

**Never:** open a game of a window before it is over, score a window twice, change a rule, a size or a candidate after a result is seen, or tune
anything again on games that were scored. A candidate that fails comes out, and that is the end of it.

**The way in.** These games are shut to every tool of the kit (`held.js`, one folder up); a rule here is known by its md5 and opens its own window: `--rule=tools/replay/pending/<file>` on `fetch.js`,
`split.js`, `recon.js`, the two checks and `run3.js` (`holdout.sh` hands it on itself). `run3.js` also asks that the priced script is one the rule names; `4a_RULE.md`'s are only known on the day,
so its runs take a short paper of that day: `Rule: 4a_RULE.md`, `Candidate: … md5 …`, `Base: … md5 …`. Changing a rule's text changes its md5, and it opens nothing any more.

| what | rule | games | against | if it passes |
|---|---|---|---|---|
| 1.79.0, the confirmation | `PREREG.md` (md5 `c3cc35cb763544cfc18e5e781d889727`), `holdout.sh` | finals starting Dec 24 2026 – Jan 4 2027, Eastern | 1.70.12's script (`git show 83a2b52:real-predictor.user.js`) | it stays; a part that fails is taken out |
| live team counts by their own clock | `p2_RULE.md` | the same | 1.79.0's script (`git show 13438ed:real-predictor.user.js`) | the owner's yes (numbers in lines Claude is sent in play), then a release |
| college's pre-game margin by who each side played | `p1_RULE.md` | the same | the same | live since 1.84.55 (the owner's yes, Dec 25 2026: before its games are read); it stays, a league that fails loses its row of `HOOPS_TIER` |
| the NBA's pre-game margin by games played | `p3b_RULE.md` | NBA finals of Feb 1–28 2027 | the main of that day with and without it | the same |
| the remaster's four measured models (soccer, football, basketball, hockey), and the combos' links | `4a_RULE.md` | finals from Jan 5 2027 on, its own table | the same script with the one model taken out | it stays; one that fails comes out |

`shorter_words_PRINT.md` is no rule: it says what the test of Claude's shorter instructions must print about the score, and that it needs the owner's yes to its cost.

**The confirmation.** The frozen copy is 1.79.0's own script. Fetch, split, rebuild and check the window into its own folder first (`fetch.js days` / `all` from
Dec 23, whose games are priors only; `split.js --all-hold`; `recon.js all all --pb`; `check_leak.js`; `check_pline.js`), then once:
```
WORK=… REPO=<this tree> CAND=<1.79.0's script> NAME=c1790 BASE=<1.70.12's script> SIG=<this folder>/sigma.json FRESH=<the fetched folder> OUT=<an empty folder> \
  NIGHTS="<the recorded nights' snaps folders>" bash tools/replay/pending/holdout.sh
```
`sigma.json` holds each number's own spread, measured on the games before Dec 20 (md5 `0e6a6ee69f2799bf659df0bc4ef0e560`). The recorded nights are the only source of a
basketball player's minutes (tier B); without them his props are not judged. Football's hurry-up and the like are shown there, never judged.

**The three candidates.** Patches on 1.79.0, by the session that built them, on the branch `claude/trusting-planck-srvx91`:
`git show 7815165:pair/p2.patch` (script md5 `fad3f117ff06d06d9f4cfb3dcb3a3292`), `git show 7fe08dc:pair/p1.patch` (`61dc13d029cc44c0fe0efdbb1c4d53cb`),
`git show d5b5e4a:pair/p3b.patch` (`fe7793e5278bfa9b7477acca4b3a8bd8`). Each is run by `run3.js` as its rule says, then read by `counts_cmp.js` (p2) or
`margin_cmp.js` (p1, p3b: `OUT=<the results' folder> CN=p1 node margin_cmp.js ncaam,ncaaw,nba,wnba`; a result is `<sport>_main1790.json` / `<sport>_<name>.json`).
For p1 the pre-game rows must carry the opponent's conference: `asof.js` hands it over since 1.84.55 (its `FOOT` set has `'ncaam', 'ncaaw'`); both scripts of the rule are run with it, as it says.

When one is settled: write the outcome in `docs/HISTORY.md` and take its rule out of here.
