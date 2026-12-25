# Same-game combos (SGP): build spec for 1.30.0

> Shipped as **1.32.0** (1.30.0, 1.30.1 and 1.31.0 went out while it was built). Where this spec says 1.30 for the combos, read 1.32; the tests are `tests/v132_sgp_*_unit.js` and `tests/combos.js`.

This merges the three designs (maths, owner, rules) into one spec for the user's ask, "A sgp feature?" The user trades Kalshi's Combos.

Base: `/home/user/realora-1291/real-predictor.user.js`. Line numbers are as of 1.29.0 and 1.29.1's work in progress. Build on whatever 1.29.x is on `main` when you start: the 1.29.1 gauge card works on the leg-to-watch gauge below without any change.

---

## 0. Decisions: where the three designs conflicted

| # | Point | Chosen | Why |
|---|---|---|---|
| 1 | How the chance is made | **One seeded simulation of the game per reading, then a rank re-threshold** (maths and owner). Rules proposed a Gaussian copula with loadings; that is rejected as the engine. | A copula can't hold the identities (total = away + home; points + rebounds + assists is the sum of the three; saves = shots on goal − goals; a scorer's goal is one of his side's goals). It can't hold discreteness (BTTS and Under 2.5 together is exactly 1-1), or the non-linear blowout effect (a big win benches the star). The Gaussian part survives where it fits: a latent factor layer inside the simulation for the links that really are roughly linear, mainly a player's numbers against his side's score. |
| 2 | Each leg's own chance | **The chance shown on its card** (`shownConf`: the line's own `confidence` or `alt_confidence`). All three agreed. | A one-leg combo equals its card. Only the dependence comes from the simulation. |
| 3 | Number of draws | **N = 2^15 = 32 768** (maths). Owner had 8 000, rules 20 000. | Standard error ≤ 0.28 points, and chances are shown whole. The prototype measured 21 ms at 2^14 (basketball, cold). |
| 4 | When it is computed | Suggestions are made **once, when the reading is saved, and frozen** (all three). Your own combos are priced when you tap, then frozen (owner and maths). Nothing is recomputed for display (rules). The simulation's inputs that aren't already in the reading are frozen as `out.sgp.prep`, plus the links and κ used, so a later tap rebuilds exactly the same simulation. `prep` is dropped when the reading is reviewed (new). | A chance must be "made with the reading". A later learner state must never change a saved chance. Dropping `prep` saves storage once nothing more can be built. |
| 5 | Where it shows | **Its own tab, "Combos (N)", between Props and Projections** (owner), plus a one-line teaser under Top picks. Combos never go inside `topPicks()`, the tiles, `winnerShown`, `leanFlag`, the board, the watch list or the drift trigger (rules). | The Team tab is already long. The teaser is only a link line placed after `topHtml`, so `topHtml`'s list is untouched. |
| 6 | Builder ("your combo") | **In v1** (owner and maths; rules had it as phase 2). It is **recorded apart (`mine`) and never fed into κ** (rules' bias point). | The user prices his own legs against Kalshi's quote; that is the most direct answer to his ask. His choices can be made with the game in view, so they are a biased sample for learning. |
| 7 | Which lines can be legs | Lines of rows the panel shows, from Claude's picks or the panel's own lines. Suggestions may use **either line of a shown row** when that line is at your bar (owner). The ＋ chip adds the line the card shows. Watch-list rows, Projections-tab rungs and earlier readings' rows are left for later. | Kalshi lists alternate thresholds. Keeping to rows the panel shows keeps "one row per bet". |
| 8 | Kalshi "Yes-only" legs | **⚙ toggle, default on** (owner). **Both sets are worked out, saved and graded**; the toggle only chooses which are shown. | Sources disagree on whether Kalshi's combos take only overs and "N+" (Action Network says overs only; others list winner, spread, total and props, without confirming). Saving both means a wrong default hides nothing from the record. |
| 9 | Ranking | **By together chance** (all three). Per size (2, 3, 4 legs), the likeliest at your bar (owner), plus a "Moves together most" card (lift ≥ 1.10, owner). Suggestions need **lift ≥ 1.00** (maths); rules' 1.03 and owner's "none" were rejected. | There is no price, so there is no value to rank by. A combo whose legs pull apart is one the reading itself argues against: the builder allows it, with a warning. |
| 10 | Exclusions | Legs at 95%+ (owner). A leg that adds little, P(leg \| others) ≥ .98 (owner). Whole-number lines (owner). `read_settled` lines, lines decided at the moment, and lines the tracker can't read (rules). **New: a runtime agreement check (`SGP_AGREE`)** — maths' tracker-agreement test turned into a guard. | Without the 95% rule, padding legs would fill the 3- and 4-leg slots. The guard catches a leg the compiler misread (wrong side, variable or line), so a misread leg is left out, never silently priced as independent. |
| 11 | Learning | **(a)** Links from continuous residuals (maths' primary method = rules' adjustment 2), shrunk by **games** (k = 30), seeded once from saved reviews (rules). **(b)** One strength κ per sport and per kind (pre / live), fitted by rules' **log-likelihood grid** on combo outcomes. Maths' pair multiplier and owner's s are dropped in favour of κ. Maths' history backtest is left for later. | (a) learns quickly: every player in every game gives an observation. (b) checks the finished product honestly, and can strengthen as well as weaken. |
| 12 | Live display | Words only (1.22). The head says "Live: 1 of 3 in, 2 to go". **The leg to watch** gets the card's own live line and gauge (owner). The other open legs show the tracker's words. No folds of gauges (owner's fold is dropped). | Compact, and no live %. |
| 13 | Settling | Won / lost / **reduced** (a push or void and no loss) / **open** (rules' table, owner's wording). Only won and lost count in the bands and in κ. | A reduced combo's chance was made for every leg; its outcome isn't the same event. |
| 14 | Readings made before 1.30 | **No combos, never back-filled** (rules). Owner would have computed them when the tab opens. | A chance worked out after the fact is not one made with the reading. |
| 15 | Prompts | **No change** (all three). The request bodies stay byte-identical. | Claude's single-pick confidences can't drift toward parlay thinking, and the deep tests' body checks still hold. |
| 16 | Across games, tennis, UFC, golf | **Not in v1** (all three). | Different games are independent, so a cross-game combo is just the product of its legs. Tennis and UFC need their own score models (maths' phase 3). Golf is a field, not two sides. |

---

## 1. Scope

**In v1:**
- Every reading of a team sport makes suggested combos when it is saved: nba, wnba, ncaam, ncaaw, nfl, ncaaf, nhl, soccer, mlb, ncaabb. That covers pre-game, in-game and background readings.
- The Combos tab, the teaser line, the ＋ builder, live words, grading by the script, the record, 📈, the Results line, the links and κ learning, and the one-time seed.

**Left for later** (in the CLAUDE.md bullet as "left"):
- Leg types:
  - draw no bet and whole lines (both can push);
  - draw / 3-way "Draw";
  - clean sheet / to nil;
  - overtime yes/no;
  - "decided by N or fewer";
  - rest-of-the-game bets;
  - first / next scorer;
  - longest;
  - plus-minus;
  - red cards and penalties;
  - methods;
  - team numbers in a part of the game;
  - moneylines on a part of the game.
- Moving a leg to a line the panel doesn't show (maths' probit step for Kalshi's own lines).
- ＋ on watch-list rows, Projections-tab rungs (`ownLines`) and earlier readings.
- Teammate links (recorded from v1, not used).
- Basketball overtime minutes.
- Per-player links from each player's own Real logs (owner).
- The parlay backtest in 🔧 (maths).
- A "best combo" line on the board.
- Tennis and UFC.
- A combos proposal from the picks step (rules §14).

---

## 2. Hard rules, as they apply

- **Real:** no new request. The build uses the moment's box that readingSteps already lends. Grading uses the final `/stats` that gradeOne0 already reads. Live, every leg is a row that `boxReaders` already reads the box for, so `boxReaders` is unchanged.
- **Odds:** nothing reads `out.lines`, `game.pointSpread`, `overUnder` or moneylines. Nothing reads Kalshi or any price. There is no field to type a price into, and no "value" or "fair price" wording anywhere.
- **Claude:** no new call, no prompt or schema change.
- **Edge:** `edgeSummary` / `edgeSendRecent` are unchanged and never carry `sgp`.
- **No keyboard shortcuts.** Everything is clicks. Suggestions, saving and tracking are automatic.
- **Update caps:** combos never start a reading, never feed the drift trigger or the halftime look, and never count toward the caps.
- **No live %:** the together chance is the one made when the reading was saved, and it never moves live.

---

## 3. Data shapes

### 3.1 On the saved reading — `out.sgp`, beside `out.gen`, outside `pred`

```
out.sgp = {
  v: 1, mv: SGP_MV,                 // shape version; model version (a change resets the record's kll)
  n: SGP_N, bar: T, kappa: κ,       // draws; the bar it was made at; the strength used (1 until learnt)
  ok:  ['T1','T3A','P2','gT4','gP7A', …],   // lines that can be legs. Refs as withRefs': T/P = Claude's team pick / prop,
                                             // g = the panel's own line, A = its safer line
  leg: { T1: { c: 83, y: 1 }, … },          // each ok line's chance as shown (frozen) and whether it is Yes-side
  list: [{                                    // the suggestions (≤ 8: both pools merged by id)
    id: 'P2A+T1+gT4',                         // its refs, sorted
    w: 'best' | 'together' | 'under',
    size: 3, legs: ['T1','P2A','gT4'],
    c: 64, ind: 57, lift: 1.12,               // together %, legs multiplied %, together ÷ multiplied
    y: 1,                                     // every leg Yes-side (shown when the ⚙ filter is on)
    weak: 'gT4', weakP: 86,                   // most likely to break it: P(leg | the others) %
    tie: { d: 'h', s: 1, lo: 41, hi: 87, x: 114 }    // one common driver …
       | { g: [[['T1','P2A'], 'h', 1], [['gT4'], 'tot', 1]] }  // … or groups
       | null,                                // little tie
    kg: [n0, …, n6]                           // together % at each κ in SGP_KGRID (for the record's κ fit)
  }],
  drop: { guard: 2, unread: 5, settled: 1 }, // lines left out, by reason (tests; the 🔧 note's detail)
  prep: { … }                                 // §4.10 — dropped when the reading is reviewed
}
```

Size: about 1.5–3 KB with `prep`, about 0.8 KB after the review.

### 3.2 Your combos — key `sgp:{sport}:{id}`

```
{ v: 1, open: '<combo id>' | null,
  combos: [{ id: 'u' + Date.now().toString(36) + rand4, slot: 'pre'|'live'|'half'|'live2', at: <the reading's at>,
             legs: [{ ref: 'T1', c: 83 }, …],          // ≤ SGP_MINE_MAX (6)
             c, ind, lift, weak, weakP, tie,           // frozen at the last edit (null with < 2 legs)
             made, ed,                                 // first and last edit times
             mom: '41-38' | null,                      // the score when last edited, when after the reading's moment
             res?: { done, legs: [...], at },          // written by the review (gradeSgp)
             rm?: <time> }] }                          // removed: a tombstone so another tab's copy can't bring it back
```

- At most 20 live combos per game; the oldest removed ones are trimmed first.
- Merged per combo id across tabs: read fresh, the newer `ed` wins, a tombstone wins over an older `ed`.
- `storeFam` gains `/^sgp:/` → `'combos'`.

### 3.3 The review — `graded.sgp` and the learner inputs

```
graded.sgp = { sug: { w, l, r, o }, under: { w, l, r, o }, mine: { w, l, r, o },
               rows: [{ id, w, done: 'won'|'lost'|'reduced'|'open', legs: ['won','lost','push','void','open', …] }] }   // ≤ 12 rows
graded.learn.sg = [[w, live?1:0, n, c, ind, done, kg|null], …]        // learnInputs; read back by learnInputsBack
graded.learn.sr = { 'p:PTS~own': [n, sx, sy, sxx, syy, sxy], … }         // this game's link sums, pre-game readings only
graded.learn.pb  — each row gains a 7th element: the player's side 'a' | 'h' | null (old 6-element rows read as null)
```

### 3.4 The learner — `L.sgp`, inside `learn:{sport}`

It travels with `learnSave`, `learnbak` and `L.counted`, and survives a 1.29.x tab's write through `getLearn`'s `Object.assign`.

```
L.sgp = {
  v: 1, mv,
  pre:   Rec, live: Rec,     // the suggestions at the bar
  under: Rec,                // under the bar (both kinds)
  mine:  Rec,                // yours — never in κ
  kll:   { pre: { n, ll: [7] }, live: { n, ll: [7] } },   // Σ log-likelihood at each κ; reset when mv changes
  kappa: { pre?: κ̂, live?: κ̂ },
  link:  { 'p:PTS~own': { g, n, sx, sy, sxx, syy, sxy }, … },   // ≤ 120 keys, the most-games kept
  seeded: 1                   // the one-time seed has run
}
Rec = { w, l, r, o, sumC, sumInd, bm, bi,      // bm / bi: Brier of the together chance / of the legs multiplied
        bands: { '<40'|'40-49'|'50-59'|'60-69'|'70-79'|'80+': { n, won, sumC, sumInd } },
        size:  { 2: { n, won, sumC, sumInd }, 3: …, 4: … } }
```

The bands and `kll` fade by ×0.99 per graded reading of that kind (`fadeTable`), as the calibration does.

### 3.5 Settings

- `DEFAULTS` gains `sgp: true, sgpYes: true`.
- `SET_NEW` gains `'sgp', 'sgpYes'`, so a 1.29 tab's settings write can't flip them.

---

## 4. The maths

### 4.1 Helpers (new; beside `phi` / `zOf`, ~6322)

- `cyrb53(str, seed)` and `mulberry32(seed)` (the PRNG).
- `normInv(p)`: Acklam's rational approximation with one Halley step. `zOf` bisects 40 times and is too slow for each draw.
- `boxMuller(rng)`.
- `poisInv(λ, u)`: inversion, returns `{ x, near }` where `near` = (u − F(x−1)) / f(x).
- `gammaDraw(k, θ, rng)`: Marsaglia–Tsang.
- `binomInv(n, q, u)`.
- `quickThreshold(arr, k)`: Floyd–Rivest select.
- `popcount32`.

### 4.2 Streams

- Seed = `cyrb53(\`${rec.at}|${rec.label||''}|${SGP_MV}\`)`.
- Each named variable gets its own stream, `mulberry32(cyrb53(name, seed))`. Names:
  - `side:a`, `side:h`, `gam:a`, `gam:h`, `ev:a`, `ev:h`, `seg:j`, `ot`
  - `pl:<name>:<stat>`, `form:<name>`
  - `ts:<a|h>:<stat>`, `ref`
- So simulating one variable never moves another's draws, every tab and test gets the same numbers, and a variable is built only when a leg needs it (lazy).

### 4.3 The score layer (reproduces the tracker)

**Inputs** are taken at the reading's moment, inside the same lending as step 5b:
- `B = liveBase(recNow, gameNow)`, which gives `ra, rh, szA, szH, fNow, a0, h0, otNow, otNext, regMin, P0`. Pre-game, `gameNow` is the kick-off stand-in, exactly as `supportOf` prices.
- `B` null (for example a bare 0:00) → no combos for this reading, `drop.unread = all`.

**Parts:**
- The sport's regulation parts, `REG_PERIODS`. Basketball always uses four segments; ncaam splits each half in two, so the ¾ mark exists.
- In-game, parts already done are fixed at the moment's period rows (`scoreAt`, saved in `prep.parts.done`).
- The part being played keeps what is already in it.
- The rest of each side (`ra`, `rh`) is split over the remaining part-time by weights `w`:
  - period_points' to-come rows when they tile regulation (`blendCarry` made them consistent);
  - else by time: soccer uses `goalCurve`, baseball equal innings, the rest equal time.

**Discrete sports** (nfl, ncaaf, nhl, soccer, mlb, ncaabb — the `EVENT_PTS` sports):
- For each side, λ = rest ÷ the mean event points in `EVENT_PTS`.
- Soccer (where `sz` is given): Λ ~ Gamma(sz, λ / sz) from `gam:<side>`, then N ~ Poisson(Λ), by inversion from `side:<side>`.
- Each event's points come from `EVENT_PTS` and its part from `w`, both by inversion from `ev:<side>`.
- This is exactly `sideDist`'s distribution, apart from its n ≤ 14 / 22 truncation.

**Basketball:**
- For each remaining segment j with time share s_j:
  - T_j ~ N((ra + rh) w_j, σT² s_j)
  - M_j ~ N((rh − ra) w_j, σM² s_j)
  - σT and σM are the tracker's `wsd('tot')` and `wsd('mar')` at `fNow`, frozen in `prep.sd`.
- Away = (T − M) / 2, home = (T + M) / 2.

**A level end, for whole-game legs only.** Regulation-only legs read the regulation numbers.

| Sport | What happens |
|---|---|
| NHL | Winner by a fair coin (stream `ot`); +1 goal to the winner, shoot-out included (as `nhlOne`). |
| Basketball | Level is \|M_reg\| < 0.5. Overtime segments T ~ N(TYPICAL_TOTAL·otF, sdO²), M ~ N(0, sO²) until not level (at most 4). |
| Football | One overtime with events at TYPICAL_TOTAL·otF / 2 a side. A level end stays a tie in the NFL regular season (`tieOk`); otherwise play on (`onTie`). |
| Baseball | Extra half-innings at `xiRuns`. The home half ends at the winning run (a walk-off home run's extra runs as `WO_HR`), until not level (`xiPlayOn`). |
| Soccer | Level is level (90 minutes). |

**Factors:**
- G_a and G_h are the normal scores (`normInv`) of each side's rest rank-uniform, with ties broken by the side's own `near`.
- c = their correlation measured in the simulation: about 0.5 in basketball (pace), about 0 elsewhere.
- In basketball before the ¾ mark, the **blowout** indicator B = the draws whose |M at the ¾ mark| is in the top `prep.blow.p` share. That is the reading's own one-sided chance, `data.model.blow.p` (or `.live`), re-thresholded exactly. Without it, B = |M¾| ≥ 15.

### 4.4 Players and team numbers

**One variable per (player, stat label):**
- Its rest mean μ = max(0.03, projection − at0). The projection is Claude's prop projection when the reading has a prop on that player and stat, else `player_projections`' value.
- Counts (`COUNT_STAT`) are Poisson(μ).
- Everything else is normal, with sd = (high − low) / 2.563 × `prep.rf` (`rangeFactor` at save), else 0.35 μ, × √(share of the game left), and at least 0.3.
- A player gone at the moment (`goneFor`) adds 0.
- An injury scales μ by `hurtF`, as the tracker does (frozen in `prep.pl`).

**The latent:** u = λo·G_own + λp·G_opp + L_p·ξ_p + e·ε. Then value = F⁻¹(Φ(u)) on the variable's marginal.
- ξ_p is the player's form vector.
- L_p is the Cholesky factor of the same-player residual correlation matrix; off-diagonals are shrunk ×0.8 until the factorisation succeeds.
- e = √(1 − variance explained).
- A Poisson value keeps its `near` as its tie-break.

**Loadings:**
- ρo and ρp come from the learnt link when it has data (§8.2), else from `SGP_PRIOR`.
- Solved against the sides' correlation c: λo = (ρo − cρp) / (1 − c²), λp = (ρp − cρo) / (1 − c²).
- Then × √κ, with the total variance capped at `SGP_LOAD_MAX` (.95).

**Structure where a straight line isn't enough.** These parts are never scaled by κ.
- **Basketball minutes.** Starter = Real's starters when the moment's box marks them, else his side's top 5 by projected MIN.
  - κ_p = (blow ÷ close × blowN + 4·κ₀) / (blowN + 4), from `minLoad` (key players' logs).
  - κ₀ = .80 for an NBA / WNBA starter, .85 for a college starter.
  - Bench players with projected MIN ≥ 10 get 1.25 (NBA) / 1.20 (college); everyone else 1.
  - The mean is kept: in B draws μ × κ_p; otherwise μ × (1 − p·κ_p) / (1 − p), clamped to .7–1.3.
  - No split after the ¾ mark: by then it is already known, and the readings already include it.
- **Thinning** (Binomial, from the player's own stream):
  - Soccer and NHL goals: his goals rest ~ Bin(his side's simulated goals rest, q), q = min(.6, μ ÷ the side's expected rest).
  - Football: anytime TD from the side's TD events (the 7- and 6-point events); a QB's passing TDs ~ Bin(the side's TD events, μ_ptd ÷ expected TDs).
  - Baseball: runs and RBIs from the side's runs rest.
- **Saves.** For a goalie or keeper, saves = the other side's saved shots, S ~ Poisson(opponent's shots on goal / on target projection − its goals projection) with latent loadings .35 on G_opp and .15 on G_own (score effects).
  - That side's shots-on-goal / shots-on-target team number = its goals + S.
  - One goalie a side: the one projected for saves.
- **Composites** ("Pts + Reb + Ast", "Pass + Rush Yds", …) are the sum of the first label set `PROP_STATS` gives. Each component is its own variable.
- **Team numbers** (`team_stats` rows and team-count picks) follow the same latent recipe with their own links. Soccer cards also load .55 on a shared referee factor (`ref`).

### 4.5 `SGP_PRIOR`: starting latent correlations with own / opponent score (rest)

**Since the remaster (R-065) this table is measured and holds many more links; the figures below are 1.32's estimates, kept for the record.** The script's own comment at `SGP_PRIOR` says what each part is; `docs/HISTORY.md` ("how the numbers of one game hang together, measured") how it was measured and checked. §4.3's residuals are one web over the whole game (`sgpWeb`), scorers of a side share its goals (`sgpKin`), and the links of the learner count against 200 games, not 30 (§8.2).

These are estimates. The learner's links replace them (§8.2) and κ scales them.

**Basketball** (nba, wnba, ncaam, ncaaw)
- Players (own / opp): PTS .45/.10 · 3PM .38/.05 · AST .35/.05 · REB .05/.10 · STL 0/.05 · BLK 0/.05 · TO .05/.10
- Same player: PTS–AST .15 · PTS–REB .10 · REB–AST .10 · PTS–3PM .55 · other pairs .15
- Team numbers: threes made .55/0 · free throws made .35/0 · turnovers −.25/0 · rebounds 0/−.30

**Football** (nfl, ncaaf)
- Players: pass yds .45/.25 · pass att .20/.40 · completions .30/.35 · rush yds .30/−.25 · carries .25/−.35 · rec yds .35/.15 · receptions .25/.20
- Same player: pass yds–completions .60 · rush yds–carries .60 · rec yds–receptions .60 · others .15
- Team numbers: sacks (by its defence) 0/−.35
- Structural: TDs thinned (§4.4)

**NHL**
- Players: SOG .25/.10 · assists .55/0 · blocked shots −.10/.20 · others 0/0
- Same player: SOG–points .25
- Structural: goals thinned; saves and team SOG as §4.4

**Soccer**
- Players: shots .30/.10 · shots on target .35/.05 · assists .40/0 · tackles 0/.10
- Same player: shots–shots on target .60
- Team numbers: corners .15/.15 · shots .35/.20 · cards: the referee factor .55 per side
- Structural: goals thinned; keeper saves

**MLB / college baseball**
- Batters: hits .35/0 · total bases .40/0 · HR .30/0
- Same player: hits–total bases .70
- Pitchers: K 0/−.30 · outs 0/−.55 · hits allowed 0/.60 · ER 0/.85 · walks 0/.30
- Team numbers: hits .70/0 · strikeouts (by its pitchers) 0/−.40 · walks (its batters) .30/0 · HR .50/0
- Structural: runs and RBIs thinned

### 4.6 Legs: `sgpLeg(row, isProp, rec)`

Each leg is read from the row's own bet key (`t.bet` / `t.alt_bet` from `tagBets`; `betOf` otherwise), `countsOf`, `teamOf` / `sideIn`, `gameWindow` and `PROP_STATS`. It returns `{ v, dir, L, kind, y }` or null. Half-point lines only.

| Bet | Variable | Wins when |
|---|---|---|
| `moneyline\|game` | side d's final margin (overtime as above; soccer: 90 minutes) | > 0 |
| `spread\|…\|win` | side d's margin in that window | + l > 0 |
| `double chance\|game` (soccer) | side d's margin | ≥ 0 |
| `total\|score\|who\|win` | that score (game / a / h) in that window: game, halves, quarters, periods, F3 / F5 / F7, one inning | vs L |
| `total\|stat X\|who\|game` | team number X: one side, or both summed | vs L |
| `btts\|win` | both sides ≥ 1 in that window | yes / no |
| `prop\|…` | the player variable or composite | vs L |

- Anything else → null: no ＋, not a candidate, counted in `drop.unread`.
- **Yes-side** (`y`):
  - a moneyline side;
  - a spread with l < 0;
  - an Over on a game or team total over the whole game or F5;
  - a prop Over or N+;
  - BTTS Yes.

### 4.7 Re-threshold, bitsets, joint

- **Score.** Each leg ranks the draws by (value in its direction, then the variable's tie-break uniform). Integer values use value + 0.49·tb, which stays lexicographic.
- **Threshold.** k = round(c/100 · N); the leg wins in the top k (`quickThreshold`). Bits go into a `Uint32Array(N/32)`, 4 KB a leg.
- **Shared scores.** Legs on one variable share one score, so lines on it nest exactly. A moneyline and a −4.5 spread are the same variable: together = the smaller chance.
- **Together** = popcount(AND) / N.
- **ind** = Π c_i.
- **lift** = together / ind.
- **weak** = argmin over i of together / together-without-i.
- **Implied:** P(leg | others) ≥ .999. **Adds little:** ≥ .98.
- **Out of order.** Two legs on one variable whose chances are in the wrong order (the stricter line shown likelier) are flagged. Suggestions skip that pair; the builder says so (§6.4).
- **Fréchet bounds.** max(0, Σc − (n−1)) ≤ together ≤ min c holds by construction; it is checked only as an assertion (🔧 note).

### 4.8 The agreement guard

- For each candidate line, the simulation's own price at its line (before re-threshold) is compared with `support(t, isProp, alt)`, the readingSteps closure that is `supportOf` at the moment.
- Differences above `SGP_AGREE` are left out: **8 points** on the score, **15** on counts (props and team numbers).
- A left-out line → `note('A combo leg's numbers disagreed with the tracker', …)` and `drop.guard++`.
- `supportOf` null, or the tracker done at the moment (`trackPick(…).done`) → `drop.settled` / `drop.unread`.
- Tolerances are wider than the tests' (§13), because:
  - the tracker's basketball team-total spread (`TOTAL_SD × 0.7` = 14.7) doesn't fit its own total and margin spreads, which imply √(21² + 12²) / 2 ≈ 12.1. That costs up to about 5 points on far lines. It is noted in "left" and not changed here: the user asked that the projections' maths stay as it is.
  - for an integer count projection, `propChance` adds +0.69 for an Over.

### 4.9 κ grid

- For each saved suggestion, `kg` = together at κ ∈ `SGP_KGRID` = [0, .25, .5, .75, 1, 1.25, 1.5].
- The same factor and ε draws are used at every κ; only the loadings change, and each leg is re-thresholded each time.
- `c` = the value at the κ used.

### 4.10 `prep`: what a later tap needs that the reading doesn't hold

```
prep = { base: { ra, rh, szA, szH, fNow, f0, a0, h0, otNow, otNext, regMin, P0 },
         parts: { done: [[a,h],…], cur: i, curIn: [a,h], w: { a: [...], h: [...] } },
         sd: { tot, mar } | null, blow: { p } | null, rf,
         pl: { '<name>': { s: 'a'|'h', st: 0|1, kap, gone: 0|1, hurt } },
         links: { '<key>': ρ }, kappa }
```

- Means, ranges and `at0` come from `rec.pred` and `rec.gen`, which are already saved.
- `sgpSimFor(rec)` rebuilds the same simulation from `rec` + `prep`, memoised per `${ck}|${rec.at}` (one entry; cleared on a game change).
- Without `prep` (reviewed), nothing new can be built.

---

## 5. Suggestions: `sgpSuggest(cands, sim, T)`

**Candidates:**
- For each shown row (`sorted(list, T).show`, plus `genView(...).S.show` for the panel's own lines): each of its lines (main, safer) whose own chance is ≥ T and < `SGP_SURE` (95), in `ok`, not out of order.
- At most `SGP_CAND` (40), the highest chances first.

**Search** (run twice: all candidates, and Yes-side candidates only):
1. All pairs with no shared bet key, no `betRelation` 'against', together > 0, lift ≥ 1, no leg adding little.
2. The best `SGP_BEAM` (40) extended to 3 legs, under the same rules.
3. The best 40 of those extended to 4 legs.
4. Order: by together; within 1 point, the higher lift; then fewer score-margin legs.

**Kept from each pool:**
- Per size (2, 3, 4): the likeliest at T (`w: 'best'`); else the likeliest from `SGP_FLOOR` (35) (`w: 'under'`).
- `'together'`: the highest lift ≥ `SGP_TOGETHER` (1.10) among combos at T, if not already listed.

The two pools are merged by id (`y` = every leg Yes-side): ≤ 8 combos. `tie`, `weak` and `kg` are computed for those only.

**Ties** (`sgpTie`):
- Drivers: `a`, `h` (G), `tot` (the normal score of the total's rest), `mar:a`, and `blow` (basketball).
- Over the draws, r_ik = corr(bit_i, D_k).
- The tie is the driver and sign that maximise min_i(s·r_ik) when that minimum is ≥ .30. Its split is P(all \| D below x) and P(all \| D ≥ x), where x is:
  - the side's projected final;
  - the projected total;
  - 0 for the margin;
  - in / out for `blow`.
- Otherwise each leg's own best driver with |r| ≥ .30 (groups).
- Otherwise null.

---

## 6. Where it runs and what it shows

### 6.1 readingSteps — step 7b (~13588)

After `readSettled`, before `const out`.

**Lending:**
- Step 5b's block and step 6's are the same code.
- Lift it into `lendMoment(fn)`: this game's own box at the reading's moment, `preds: sameGame ? cur.preds : predsThen`.
- Use it in 5b, 6 and here.

**The step:**
```
let sgp = null;
if (setNow('sgp') !== false && !INDIVIDUAL.has(sport)) {
  try { sgp = lendMoment(() => sgpBuild(res.pred, gen, { sport, names, T, recNow, gameNow, data, support, kind, liveG, label: data.label })); }
  catch (e) { sgp = null; noteOnce('Same-game combos could not be made', errLine(e)); }
}
…
if (sgp) out.sgp = sgp;   // beside `if (gen) out.gen = gen;`
```

- `sgpBuild` = `sgpPrep` + `sgpSim` + `sgpLeg` for every shown line + the guard + `sgpSuggest`.
- It runs under `asBg` (a background reading's notes name its game) and for background readings too, at no cost.
- Time budget: < 200 ms (both pools plus the κ grid).

### 6.2 The Combos tab — predHtml (~12897)

**Tabs:**
- `['sgp', \`Combos${n ? \` (${n})\` : ''}\`]` sits between Props and Projections.
- n = the cards at the bar under the current ⚙ filter.
- Hidden for tennis, UFC and golf, when ⚙ "Same-game combos" is off, or when no reading is on screen.
- With 7 tabs, `.tabs` gets class `more` (CSS `.tabs.more button { padding: 5px 3px; font-size: 11px; }`) and must stay on one row.

**Body** (`sgpHtml(r)`), in order:
1. `asOf` (in-game).
2. The intro line.
3. The filter line.
4. **Your combo** (the open one, or the hint).
5. **Best combos.**
6. **Under your bar.**
7. **Your combos** (closed ones on this reading).

### 6.3 Exact wording

**Intro** (`.dim.small.msg`):

> Same-game combos from this reading — every leg is a pick or a line the panel shows, at its own chance. Together counts how the legs move together in the reading's own numbers, not their chances multiplied. No odds, no prices.

**Filter line** (⚙ Yes-only on):

> Legs as Kalshi's combos list them — a side to win or to win by over N, an Over, a player's N+, both teams to score. Unders and + spreads: ⚙.

**In-game:**

> Chances as read at {a}-{h}, {partName} — they don't move with the game; each leg says how it's going.

**Section headers:**
- `Best combos` `<span class="dim">· the likeliest at your bar ({T}%+)</span>`
- `Under your bar` `<span class="dim">· the likeliest of each size from 35%</span>`
- `Your combos`

**Empty states:**
- No combo at the bar: "No combo of this reading's legs reaches your bar of {T}% — the closest are below."
- No candidates: "No combo can be made from this reading: it shows fewer than two lines that can go together."
- A reading from before 1.30 (no `sgp`): "Combos start with the next reading — this one was made before the panel made them."

**Card** (`sgpCardHtml`; a `.best.sgp` box; the edge is `rowTone` on together, `s-won` / `s-lost` once settled):
- Head:
  - `{Best 2|Best 3|Best 4|Moves together most|Your combo}{ · built at 41-38}`
  - ` · together <span class="{confClass(c)}">{c}%</span>`
  - ` <span class="dim">· alone, multiplied: {ind}% — {they move together | they move about independently | they pull apart}</span>`
  - Lift words: ≥ 1.05 / 0.95–1.05 / < 0.95.
- Leg rows: `rk` number, mark, `GEN_BADGE` if a panel's own line, `<span class="dim">{ky(market)}{ · alt}</span><b>{ky(pickShown)}</b>`, `<span class="conf {confClass}">{c}%</span>`.
- **Ties:**
  - common, side +: "Ties: all {n} lean on {K} scoring — when {K} ends under its projected {x} this combo comes in {lo}% of the time, over it {hi}%."
  - side −: "… lean on {K} held down — …"
  - tot +/−: "… lean on a high-scoring / low-scoring game — when the total ends under {x} …, over it …"
  - mar: "… lean on {K} winning — when {K} wins this combo comes in {hi}% of the time, when it doesn't {lo}%."
  - blow +/−: "… lean on a one-sided / close game — in a one-sided game … {hi}%, in a closer one {lo}%."
  - groups: "Ties: {leg} and {leg} lean on {driver}; {leg} on {driver}."
  - null: "Ties: little — these legs move almost on their own."
- "Most likely to break it: **{leg}** — it comes in {weakP}% of the times the other{s} {do|does}."
- The weak leg's risk fold: `riskHtml(t, st ? { done: st.done } : null, '', riskKey('sgp-' + id, rec.at, t, isProp), names, rec)`. It is "as made": `riskHtml` gives no "now" figure without `st.p`.
- Buttons: `Copy legs` (`data-act="sgpCopy"`) · `Build from this` (`sgpFrom`). On your own cards: `Copy legs · New combo · Remove`.

**Live** (`sgpTrack`: `trackPick(row, isProp, rec, cur.game, cur.liveBox)` per leg, with the combo's own reading as `rec`, never `liveOf` / `newerBet`):
- The head appends " · Live: {w} of {n} in, {n−w} to go".
- **Leg to watch:** the open leg with the lowest tracker price. That price is used only to choose it and is never shown. Its row shows "Leg to watch: {leg} — " + `liveNumsHtml(st.nums)` + `gaugeHtml(st.nums)`, or `st.txt` without nums.
- Other open legs: `{stateMark} {leg} — {st.txt}` (dim small).
- Settled legs: ✓ / ✗ / = / – with `st.txt`.

**Settled combo lines:**
- "✓ Won — all {n} legs in."
- "✗ Lost — {leg} lost ({st.txt}). The others: {leg} won, {leg} open." (the lost leg's row edge `s-lost`, the others dimmed)
- "= Not a whole combo — {leg} pushed / was void (he didn't play); the other {n−1} legs won. How an exchange settles such a leg is its own rule."
- "Not settled — {leg} can't be read from Real's numbers."

**Teaser** (`sgpTeaser(r)`, after `topHtml(p, r)` in the Team body; only with ⚙ on and an at-bar card under the filter — the one with the most legs):
- "Best combo: {n} legs · together `<span class={confClass}>`{c}%`</span>` · `<button class="lnk" data-tab="sgp">Combos ›</button>`"
- Live: "Best combo: {w} of {n} in · Combos ›"
- Settled: "Best combo: ✓ won · Combos ›" / "Best combo: ✗ lost · Combos ›"

**＋ chip** (`sgpChip(ref, rec)`), at the right of the pick line in `teamRow` / `propRow` (Claude's and the panel's own) and in `topHtml`'s rows:
- `<button class="sgpadd" data-act="sgpAdd" data-r="{ref}" title="Add to your combo">＋</button>`.
- It shows "✓" (`title="In your combo — tap to take it out"`) when the open combo holds that bet key.
- **No chip** when:
  - the ref is not in `out.sgp.ok`;
  - the row is settled or `read_settled`;
  - the game is final;
  - the reading has no `prep`;
  - the row belongs to another reading than the one on screen.
- Refs come from `sgpRefOf(row, rec)`, the identity of the row's source in `pred.team_picks` / `player_props` / `gen.team` / `gen.props`. `sorted()`'s `from` map gives it; + 'A' when promoted.

### 6.4 The builder (clicks only; saved automatically)

**Your combo:**
- Head: "Your combo · {n} leg{s}"; with 2+ legs, the together line as on the cards.
- Hint when empty: "Tap ＋ on any pick, safer line or the panel's own line to build a combo — it's kept, followed live and graded."
- `onClick` actions: `sgpAdd`, `sgpDel` (× on a leg), `sgpNew`, `sgpRm`, `sgpCopy`, `sgpFrom`.
- **Pricing:** on each change the combo is priced with `sgpSimFor(rec)` at κ = `prep.kappa` and frozen (c, ind, lift, weak, weakP, tie, `ed`; `mom` when the game is past the reading's moment).
- **Kept:** every combo with 2+ legs is followed and graded.

**Messages** (`.warn` / `.why`, under Your combo):

| Case | Message |
|---|---|
| Same bet | "{new} replaces {old} — a combo holds one line of a bet." |
| Can't both win (`betRelation` 'against', or together = 0) — not added | "⚠ {a} and {b} can't both win — not added." |
| Out of order | "⚠ The reading gives {stricter} ({c1}%) more chance than {looser} ({c2}%) — together they count as {min}%." |
| Implied (≥ .999) | "{leg} adds nothing: whenever {the others win / {leg} wins}, it has won too — the combo is as likely without it ({c}%)." |
| Adds little (.98–.999) | "{leg} adds little: it comes in {p}% of the times the others do." |
| Pulls apart (lift < `SGP_APART` .92) | "⚠ {a} and {b} pull apart{: a one-sided game cuts {player}'s minutes \| : they lean on opposite outcomes}: together {c}% — multiplied out they'd be {ind}%." |
| Coin flip (c < T) | "{leg} is a coin flip alone ({c}%) — under your bar." |
| Not Yes-side, filter on (still added) | "{leg}: {an Under \| a + spread \| a part of the game \| a team number} — Kalshi's combos may not list it." |
| Another reading | "A combo holds one reading's legs — your combo from the {slot name} reading is kept; this starts a new one." A 1-leg combo is set aside, said as "…your 1-leg combo from the {slot} reading was set aside…". |
| Full | "A combo here holds up to 6 legs." |

**Copy legs** (clipboard path as `learnCopy`):

```
{label} — same-game combo, {n} legs
together {c}% as read {pre-game | at 41-38, 2nd quarter} (no odds)
1. BOS −1.5 (wins by 2+)
2. Tatum Over 21.5 points (22+)
3. Over 210.5 points (211+ in all)
```

`sgpKalTxt` forms:
- "{K} to win"; "{K} to win (in 90 minutes)"; "{K} or a draw"
- "{K} −N.5 (wins by {N+1}+)"; "{K} +N.5 (wins, or loses by {N} or fewer)"
- "Over / Under {L} ({ceil}+ / {floor} or fewer in all)"; "{K} Over {L} ({ceil}+)"
- "{player} Over / Under {L} {market} ({ceil}+ / {floor} or fewer)"
- "Both teams to score: Yes / No"
- A window prefix such as "1st half: ".

---

## 7. Functions: add or change

**Helpers** (beside `phi` / `zOf`, ~6322):
- Add: `cyrb53`, `mulberry32`, `normInv`, `boxMuller`, `poisInv`, `gammaDraw`, `binomInv`, `quickThreshold`, `popcount32`.

**The model** (new block "1.30 — same-game combos" after `genPred` ~12807, before `readSettled`):
- Add constants:
  - `SGP_MV` 1, `SGP_N` 32768
  - `SGP_MAX` 4, `SGP_MINE_MAX` 6, `SGP_CAND` 40, `SGP_BEAM` 40
  - `SGP_SURE` 95, `SGP_FLOOR` 35, `SGP_TOGETHER` 1.10, `SGP_PAD` .98, `SGP_IMPLIED` .999, `SGP_APART` .92
  - `SGP_AGREE` { score: 8, count: 15 }, `SGP_KGRID`, `SGP_KMIN` 30, `SGP_LINK_K` 30, `SGP_LOAD_MAX` .95
  - `SGP_BANDS`, `SGP_PRIOR`
- Add functions:
  - `sgpPrep`, `sgpSim(rec, prep)` (lazy variables; Float32 values and Float32 tie-breaks), `sgpSimFor(rec)` (memo)
  - `sgpLeg`, `sgpScore`, `sgpBits`, `sgpJoint`, `sgpCombo` (→ c, ind, lift, weak, weakP, tie, kg)
  - `sgpTie`, `sgpSuggest`, `sgpBuild`, `sgpRow(rec, ref)` (→ [row, isProp]), `sgpRefOf`
  - `sgpKalTxt`, `sgpLinksUsed`

**readingSteps** (~13478):
- Add `lendMoment`, used in 5b, 6 and 7b; step 7b; `out.sgp`.

**Panel:**
- After `genHtml` (~12227), add: `sgpHtml`, `sgpCardHtml`, `sgpTrack`, `sgpTeaser`, `sgpChip`, `sgpMineHtml`.
- `teamRow` / `propRow` (12239–12241): a `ref` argument → `sgpChip`.
- `topHtml` (12428): chip in `row`.
- `predHtml` (12865): the tab, the `.more` class, the body branch, the teaser.
- `onClick` (13324): the six actions.
- `view` (9254): `sgpMsg` (the builder's last message, cleared on a game change).
- CSS (`CSS` constant ~9111–9240): `.sgp`, `.sgpadd`, `.sgpteaser`, `.tabs.more`.

**Storage:**
- `storeFam` (46): add `'combos'`.
- Add `sgpLoad(sport, id)` and `sgpSave(sport, id, fn)` (read fresh, merge per id, `gsOk`).

**⚙:**
- `DEFAULTS` (43), `SET_NEW` (70).
- `settingsHtml` (13242): two `<label class="chk"><input type="checkbox" data-set="…">` rows after the "deep" row:
  - `sgp`: "Same-game combos — made from each reading's own picks and lines (no extra Claude call, no request to Real)"
  - `sgpYes`: "Combo legs as Kalshi's combos list them: a side to win or win by over N, an Over, a player's N+ (Unders and + spreads left out)"

**Grading** (after `gradeGen` ~8341):
- Add `lendFinal(stats, fn)`; `gradeGen` is refactored onto it.
- Add `gradeSgp`, `sgpFinal(leg, game, stats)`, `sgpTally`, `sgpResHtml`, `sgpRecLine`, `sgpLinks(saved, sport, game, stats, projBox, tables, scoreErr)`.

**gradeOne0** (9010 / 9017):
- `g.sgp` after `g.gen`; `g.sgpLinks`.
- `graded.sgp`.
- `add.sgp` = `fin.sgp` without `prep`.
- Writes `res` into `sgp:` for your combos of this reading.

**Learner inputs and updateLearn:**
- `learnInputs` / `learnInputsBack` (8855): `sg`, `sr`, and `pb`'s 7th element.
- `updateLearn` (8407): the `L.sgp` block after the `L.gen` block (~8485): records, `kll`, κ fit, links.

**Seed:**
- `learnWalkStep` (8834): items gain `sr0` (`sgpLinkSums` from `graded.learn` + `pred`, pre-game, only for reviews without `learn.sr`).
- `learnReconcile` (8862): the one-time seed, then `L.sgp.seeded = 1`.

**Other:**
- `getLearn` (7789): `L.sgp` default `{}`.
- `loadSgpSettings`: none needed; `setNow('sgp')` / `setNow('sgpYes')` at use.
- 📈 (13132): `sgpRecLine(L)`.
- Results (12909): `+ sgpResHtml(gr.sgp, r)` after `genResHtml`.
- **Unchanged and pinned by tests:** `withRefs`, `learnBlock`, `edgeSummary`, `edgeSendRecent`, `topPicks`, `shownOf`, `heldReadings`, `boardPool`, `boxReaders`, `auditPred`, the three prompts and schemas.

---

## 8. Grading, record, learning

### 8.1 `gradeSgp(saved, sport, game, stats, inGame, picks)`

Runs in gradeOne0 right after `gradeGen`, in its own try.

- **Combos graded:** the saved suggestions, plus your combos in `sgp:{sport}:{id}` whose `at` equals `saved.at` and aren't removed.
- **Each leg:** `trackPick({ …row, promoted }, isProp, rec, game, stats.playerBoxScores)?.done` inside `lendFinal`.
  - Not done, on a Claude leg → the review's result for that ref and line (`gradedPick`): win / loss / push / void → won / lost / push / void.
  - `sgpFinal` (the compiler's own reading of the final box) disagrees with the tracker → `note('A combo leg was read two ways', …)`; the tracker wins.
  - Nothing settles it → `note('A combo leg could not be settled', … whyNoTrack(…))`.
- **The combo:**
  - any leg lost → **lost** (even beside a void or unsettled leg);
  - every leg won → **won**;
  - no loss, at least one push / void, the rest won → **reduced**;
  - else → **open**.
- **Output:** `{ live, rows: [{ id, w: 'best'|'together'|'under'|'mine', n, c, ind, kg, done, legs }] }`, then `graded.sgp = sgpTally(…)`.
- Games not played or suspended return before this runs (as before).

### 8.2 updateLearn

Counted once per review through `L.counted` / `learnReconcile`, as in 1.28.

**Records:**
- Won and lost only.
- `best` and `together` → `L.sgp.pre` / `.live`; `under` → `.under`; `mine` → `.mine`.
- Each record updates bands by c, size, `sumC`, `sumInd`, `bm += (c/100 − y)²`, `bi += (ind/100 − y)²`.
- Reduced → r, open → o.

**κ** (suggestions only, never `mine`):
- `kll[kind].ll[j] += y·ln p_j + (1−y)·ln(1 − p_j)`, with p_j = `kg[j]` / 100 clamped to .01–.99; `n++`.
- Once n ≥ 30: κ̂ = argmax_j(ll_j − 2(κ_j − 1)²), refined by a parabola through the neighbours and clamped to 0–1.5 → `L.sgp.kappa[kind]`.
- Readings before that use 1.

**Links:**
- From `g.sgpLinks`, the pre-game reading's per-game sums.
- Players:
  - r = Φ⁻¹(mid-PIT of the actual), Poisson(projected) for counts, else normal (projected, range sd × rangeFactor);
  - z_side = Φ⁻¹(mid-PIT of the side's final under `sideDist(sport, projected side pts)`), or (actual − projected) / `learnedSd('team')` for basketball;
  - keys: `p:STAT{ (role)}~own`, `~opp`; `p:A+B~same` (one player's stat pairs, alphabetical); `p:PTS~mate` (recorded, not used in v1).
- Team numbers from `g.tables`' team rows: `t:WORD~own`, `~opp`.
- Each key adds `g += 1` plus the sums.
- In use: ρ = tanh((g·atanh(r̂) + 30·atanh(ρ_prior)) / (g + 30)), clamped to −.6–.9. That is the Pearson r̂ from the sums, shrunk to the prior by games: one game's players share one score.
- Cap 120 keys, the most-games kept.

**The seed** (once per sport): the walk's `sr0` of every saved pre-game review made before 1.30, summed into `link`, then `seeded: 1`. No request, no Claude call.

**`mv` change:** resets `kll` and `kappa` only.

### 8.3 Who sees what

| Where | What it shows |
|---|---|
| The review / `GRADE_SYSTEM` | Nothing. |
| `learnBlock` | Nothing (like `L.gen`). |
| Calibration | Nothing. |
| Edge | Nothing. |
| 📈 `sgpRecLine` | "Same-game combos the panel suggested (graded by the script on Real's final box; chances from the readings' own numbers, never a price): before the game 18-11 (62%) · said 64% on average · the legs multiplied out: 55% · 2 legs 9-4 · 3 legs 7-5 · 4 legs 2-2 · said 60–69% → came in 58% (21) · Brier 0.19 against 0.21 multiplying the legs · how the legs move together: ×0.8 (41 combos) · in-game 5-4 · under your bar 3-9 (said 44%) · yours 3-2 (kept apart: chosen with the game in view)". Bands at n ≥ 5; κ once fitted. |
| Results `sgpResHtml` | "**Same-game combos: the panel's 2-1** at your bar (made at 74%, 64%, 61%) · under the bar 0-2 · yours 1-0 — combos of this reading's legs, graded by the script on Real's final box; never a price." Then one row per combo: ✓ / ✗ / = and its legs' marks. A reading with `sgp` but no `graded.sgp` (reviewed by an older tab): "Combos: not graded — reviewed by an older version of the panel." |

---

## 9. 🔧 notes (no key, sign-in or value; leg text only)

- `noteOnce('Same-game combos could not be made', errLine(e))`. The reading is saved without them.
- `note('A combo leg's numbers disagreed with the tracker', \`${sport} ${label}: ${legTxt} — simulated ${p}%, the tracker ${q}%\`)`.
- `noteOnce('A combo's chance broke its own bounds', …)`. An assertion; it should never fire.
- `note('Grading the same-game combos against the final box failed', errLine(e))`. The review is saved without `graded.sgp`.
- `note('A combo leg could not be settled', … + whyNoTrack(…))`.
- `note('A combo leg was read two ways', \`… the tracker: won, the combo's reading of the box: lost\`)`.
- `note('Learning how combo legs move together failed', errLine(e))`.
- A refused save of `sgp:` is already logged by `gsOk` as "Could not save to Tampermonkey storage — combos".

---

## 10. Prompts

None. READING / PICKS / GRADE_SYSTEM and their schemas stay byte-identical.

---

## 11. Storage

- Per reading: about 3 KB with `prep`, about 0.8 KB after the review. `prep` is removed in gradeOne0's write.
- Your combos: at most 20 a game.
- `L.sgp`: about 10–15 KB a sport.
- All of it falls in 📈's existing storage line; the new family is "combos".

---

## 12. Two tabs, background, board

- **Suggestions** are built once by the tab that saves the reading; they would be identical anywhere.
- **Your combos** merge per id.
- **Grading** is one review per reading (the lease); the learner counts it once.
- **Background readings** get combos.
- **The board** is unchanged in v1.

---

## 13. Tests

### Unit tests

All through `tests/_script.js`; `run_all.js` picks them up.

**`tests/_sgp_oracle.js`** (helper):
- An exact soccer grid with halves (plain Poisson, or NB by `sideDist`).
- The NHL `sideDist` convolution.
- Basketball bivariate-normal orthants by numeric integration.

**`tests/v130_sgp_model_unit.js`:**
- **RNG:** repeatable; `normInv` within 1e-6 of `zOf` at 200 points.
- **Invariants** on BOS @ DAL (NBA), FUL @ TOT (soccer), an NHL, an NFL and an MLB fixture:
  - a one-leg combo equals c within 1/N;
  - adding a leg never raises the chance;
  - the Fréchet bounds hold;
  - leg order doesn't matter;
  - two `load()`s give identical numbers;
  - simulating an unrelated variable leaves a combo unchanged;
  - nested lines: together = the smaller;
  - ML + −4.5 = the spread's c.
- **Oracles:**
  - soccer, 200 random leg sets (Home win & BTTS, BTTS & Over 2.5, H1 Over 0.5 & Over 2.5): the simulation's prices within 3 standard errors of the exact grid;
  - NHL total / margin pairs against the convolution;
  - basketball: team total A Over & game total Over against the bivariate normal.
- **Agreement:** each compiled leg's simulated price within 1.5 points of `supportOf` on score legs (basketball team totals ≤ 5, documented) and within 3 on counts with non-integer projections, at pre-game and at 75 / 40 / 10% left. Also NHL level at "End 3rd" and MLB level in the 9th: within 2.
- **Settlement:** on 200 simulated finals per sport, turned into Real-shaped games and boxes, `sgpFinal` equals `trackPick(...).done` for every compiled leg.
- **Structure:**
  - soccer: P(scorer | his side scores 0) = 0;
  - NHL: saves = the other side's shots on goal − its goals in every draw;
  - PRA = PTS + REB + AST in every draw;
  - basketball: a starter's PTS Over beside his side's −12.5 with `blow.p` .35 has lift < 1; with his team total Over, lift > 1.
- **Speed:** build (both pools plus the κ grid) < 200 ms in Node; a rebuild that hits the memo < 2 ms.

**`tests/v130_sgp_rules_unit.js`:**
- Lines come only from shown rows and the panel's own shown lines.
- Each exclusion: coin flips, folded, closing, held back as chasing, `read_settled` (still excluded after `rsReopen`), decided at the moment, untrackable, unread kinds, whole lines, 95%+, out of order.
- The guard: a pick whose `team` is flipped is left out, with the note.
- Suggestion rules:
  - per size at the bar, else under the bar from 35%;
  - "Moves together most";
  - lift ≥ 1;
  - no padding;
  - one line per bet;
  - never 'against'.
- Yes-side flags; both pools saved.
- `out.sgp` sits beside `gen`; `pred` is JSON-equal before and after `sgpBuild`.
- These give identical output with and without `sgp`:
  - `withRefs`, `learnBlock`, `edgeSummary`;
  - `shownOf`, `topPicks`, `heldReadings`, `boardPool`.
- The reading / picks / review request bodies are byte-identical to the base commit's (`opts.src` = `git show $(git merge-base HEAD main):real-predictor.user.js`).
- No Real GET and no Claude call during `sgpBuild`.
- The odds Proxy (v128_bg_unit's `watchOdds`) on the game, `data` and `out.lines` reads nothing.
- A throwing `sgpBuild` still saves the reading and notes it.
- Tennis, UFC and golf get no `sgp`; nor does ⚙ off.
- `prep` is gone after the review.

**`tests/v130_sgp_panel_unit.js`:**
- The tab label and N; hidden for tennis / UFC / golf, ⚙ off, a reading before 1.30.
- Every wording in §6.3 and §6.4.
- `confClass` on the together %; "alone, multiplied" uncoloured.
- No live %: the tab HTML never matches `/\d+% now|now ~?\d+%|~\d+% to/`.
- Live words, leg to watch with `liveNumsHtml` and `.lg`; won / lost / reduced / open lines.
- Teaser states.
- Chips: ＋ / ✓ / none (settled, `read_settled`, final, another reading, not ok, reviewed).
- Each builder message; the Copy text; the in-game `asOf`; `.tabs.more` with 7 tabs; the filter line and its display switch.

**`tests/v130_sgp_grade_unit.js`:**
- Won, lost (beside a void), reduced, open.
- The review fallback; "read two ways".
- Safer lines settle on their own number.
- NHL level-in-overtime and baseball walk-off legs settle as `trackPick` does.
- In-game → `live`.
- `sgpTally`; the `learnInputs` round trip (`sg`, `sr`, `pb`'s 7th element).
- Results text without NaN / undefined; the "older version" wording.
- A reading without `sgp` gives nothing.
- Your combos graded and `res` written into `sgp:`.
- gradeOne0 end to end: the same `/light` and `/stats` GETs as before, one Claude call.

**`tests/v130_sgp_learn_unit.js`:**
- `L.sgp` keeps pre / live / under / mine apart; reduced and open stay out of the bands and `kll`; `mine` stays out of κ.
- Two tabs count once; `learnReconcile` puts back a missed write.
- κ̂: 200 synthetic combos at a true κ of 0.5 give 0.5 ± 0.25 after 30+, and 1 before that.
- Links: 60 synthetic games at ρ .5 give .45–.55; at 3 games, near the prior; `g` counts games.
- The loadings solve against c (basketball c ≈ .5).
- The seed from saved 1.28 / 1.29 reviews runs once, is idempotent, makes no request and no Claude call, and skips reviews with `learn.sr`.
- Fading; caps; an `mv` change resets only `kll` / `kappa`.
- A 1.29-shaped learner write keeps `L.sgp`.
- The 📈 text; `learnBlock` unchanged.

### Edits to existing tests

- `tables_unit.js`: version 1.30.0 (name and namespace unchanged).
- `edge_unit.js`: no `sgp` in the body.
- `wiring_unit.js`: no "combo" or "parlay" in the three prompts.
- Any test that lists the panel's tabs: add Combos.

### Browser: `tests/combos.js`

Same set-up as `genlines.js` (IND @ CLE, mocked Real and Claude):
- A pre-game reading → the teaser and the Combos tab (≤ 4 cards at the bar, each leg a shown row, together coloured, "alone, multiplied").
- A click opens a risk fold, and it stays open through a live re-draw.
- Tap ＋ on two cards → Your combo with its together line. It survives a re-render and a page reload, and a second tab sees it.
- Live: "Live: 1 of 2 in, 1 to go", the leg to watch with a ticking line and gauge; a leg passing its line gets ✓; a lost leg turns the combo ✗.
- Final → the review → `graded.sgp` written once; Results and 📈 show it.
- All seven tabs share one row at the panel's width.
- Network: GET only to Real; Claude = the reading + picks + one review; no other host (no Kalshi); with an Edge key set, Edge's body has no combo key.
- `errors []`, "N checks, 0 wrong".

---

## 14. CLAUDE.md

**Hard rules** — add under "The reading must not use odds or prices":

> Same-game combos (1.30) are priced from the reading's own numbers only — never a Real or Kalshi price, never "value" or a "fair price"; no request and no Claude call of their own.

**Layout bullet** (after the 1.29 bullet):

> - **1.30 — same-game combos (SGP)** (the user, who trades Kalshi's Combos: "A sgp feature?"; three designs — maths, the owner's use, rules / grading / learning — merged). Every reading of a team sport (not tennis, UFC, golf; ⚙ "Same-game combos", default on) makes, at its save, combos of the lines the panel shows — either line of a shown row at your bar, and the panel's own shown lines — priced from the reading's own numbers: no odds, no request, no Claude call, never to the review, `learnBlock`, calibration or Edge. `sgpBuild` (readingSteps step 7b, after `readSettled`, in `lendMoment` — 5b / 6's lending lifted out) → `out.sgp` outside `pred` ({ v, mv, bar, kappa, ok, leg, list, drop, prep }). **The chance**: one seeded simulation from the reading's moment (`sgpSim`: `SGP_N` 2^15 draws; a stream a variable — cyrb53 + mulberry32 — so no variable moves another's draws; the score layer is the tracker's own: `liveBase`'s ra / rh / szA / szH, `EVENT_PTS` events by inversion split into the parts by period_points' to-come shares = `sideDist`, basketball's total and margin as normal segments at `wsd`'s spreads, a level end played on as the tracker plays it (`nhlOne`, `onTie`, `xiPlayOn`); players and team numbers on a latent Gaussian factor of each side's score — `SGP_PRIOR` or the learnt links, solved against the sides' correlation, × √κ, ≤ .95; structure where a line isn't enough: scorers / TDs / runs / RBIs thinned from their side's scoring, saves = the other side's saved shots, composites summed, basketball starters cut in the one-sided draws — the reading's own `blow.p`, mean kept). Each leg wins in the top c of draws by its own value (c = its card's %; ties by the variable's own uniform, so lines on one variable nest): a one-leg combo is its card, together = popcount(AND) / N, lift = together ÷ the legs multiplied. `sgpLeg` reads moneyline / soccer 90', ± spreads, game and team totals (whole game, halves, quarters, periods, F3 / F5 / F7, an inning), BTTS, double chance, whole-game team numbers and props incl. composites — half-point lines only; a line whose simulated price is more than `SGP_AGREE` (8 on the score, 15 on counts) from `supportOf` is left out ("A combo leg's numbers disagreed with the tracker"). Suggestions (`sgpSuggest`): pairs, a beam of 40 to 3 and 4 legs; per size the likeliest at your bar with lift ≥ 1, no leg at 95%+, none adding little (P(leg \| others) ≥ .98), one line per bet; else from 35% ("Under your bar"); "Moves together most" (lift ≥ 1.10); for all legs and for Yes-side legs (⚙ "as Kalshi's combos list them", default on, only chooses what's shown — both saved and graded). The Combos tab (`sgpHtml`, between Props and Projections; `.tabs.more`), a teaser under Top picks (`sgpTeaser` — never inside `topPicks`), ＋ on cards and Top picks (`sgpChip`; the builder under `sgp:{sport}:{id}`, ≤ 6 legs, merged per combo across tabs, priced at the tap from `prep` — `sgpSimFor` — and frozen). Live in words only — "Live: 1 of 3 in, 2 to go", the leg to watch with its live line and gauge, ✓ / ✗ / reduced / open. `gradeSgp` (gradeOne0 after `gradeGen`, `lendFinal`): `trackPick` per leg, the review's result where it can't, `sgpFinal` cross-checks ("A combo leg was read two ways") → `graded.sgp`, `L.sgp` (pre / live / under / mine; bands, sizes, Brier against multiplying; `kll` on `SGP_KGRID` → κ per kind from 30; links from every pre-game reading's players and team numbers against the box — `sgpLinks`, shrunk by games k 30 — seeded once from saved reviews), 📈's line, the Results line; yours apart and never in κ. `prep` is dropped at the review. Readings before 1.30 have none. Left: draw / DNB / clean sheet / overtime / decided-by / rest-of-the-game / first-scorer legs, Kalshi's own lines, ＋ on watch rows, rungs and earlier readings, teammate links (recorded), basketball overtime minutes, cross-game, tennis / UFC, a backtest in 🔧; the tracker's basketball team-total spread (14.7) doesn't fit its own total and margin spreads (12.1 implied) — up to ~5 points on far lines, inside `SGP_AGREE`, left as is (the projections' maths unchanged).

**Testing bullet:**

> - 1.30: `tests/v130_sgp_model_unit.js` (invariants, oracles — `tests/_sgp_oracle.js` — agreement with `supportOf`, settlement against `trackPick` on simulated finals, structure, speed), `v130_sgp_rules_unit.js` (legs, exclusions, the guard, suggestions, `out.sgp` outside `pred`, request bodies identical to the base commit, odds Proxy, no request), `v130_sgp_panel_unit.js` (wording, no live %, chips, builder), `v130_sgp_grade_unit.js`, `v130_sgp_learn_unit.js` (record, κ, links, the seed), `tests/combos.js` (browser: tab, builder across reload, live, final, review, GET only, Edge body clean).

Sources for the Kalshi Combos leg types (the Yes-only default):
- [OddsShopper — Kalshi same-game parlays](https://www.oddsshopper.com/articles/prediction-markets/kalshi-same-game-parlay)
- [Action Network — Kalshi combos](https://www.actionnetwork.com/education/kalshi-combos)
- [Covers — Kalshi launches same-game parlays](https://www.covers.com/industry/kalshi-launches-same-game-parlays-for-sports-contracts-sept-30-2025)
- [BettingUSA — prediction market combos](https://www.bettingusa.com/prediction-markets/combos/)