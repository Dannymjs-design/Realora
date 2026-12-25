# Realora Systematic Model & Architecture Remaster (Fresh Independent Pass)

Treat this as a completely fresh, independent pass on the `Dannymjs-design/Realora` repo (`real-predictor.user.js`, currently v1.84.45).

This is **NOT a visual overhaul**. I like Realora's current look, layout, and core features. I want a **systematic, model-level and architectural remaster** to make projections, live tracking, period/prop math, and calibration significantly more accurate, reasonable, and unified—while keeping the UI intact and proving every single change on out-of-sample data.

---

## Phase 1 First: Critique & Phased Plan (Before Editing Code)
Before modifying any code:
1. Read `CLAUDE.md`, `READINGS.md`, `REAL-DATA.md`, and the projection/tracker/learner/Stat Explorer blocks in `real-predictor.user.js`.
2. Give me an **honest, unfiltered critique** of where the current projection models, briefing pipeline, live tracker, Stat Explorer math, and learning system fall short—including **your own twist** and any high-leverage gaps or bugs you spot beyond the 7 items below.
3. Propose a **phased, PR-by-PR roadmap** (ranked by expected accuracy gain vs. complexity) where each phase can be benchmarked independently so results aren't confounded.
4. **Wait for my approval on the critique and plan before making edits.** *(Remove this line if you want Fable to start implementing Phase 1 immediately.)*

---

## Hard Boundaries & UI Preservation Rules (Never Break)
- **Preserve the UI & Look (`1.82.0`):** Keep the current grey aesthetic, panel layout, desktop + 390px phone ergonomics, tabs, and core features intact. Only add minimal, lightweight display indicators where a model upgrade explicitly requires them (e.g., showing locked pre-game Stat Explorer projections or a divergence warning).
- **Preserve Stat Explorer's UI & Isolation:** Keep Stat Explorer's (`🔍`) visual layout, charts, filters, and controls as is. Only upgrade its **underlying projection engine** (`sxVr*` / `sxNbOf`) and add pre-game projection lock-in + grading/learning. Do not leak Stat Explorer user state into Claude readings, Edge, or the problem log; keep `v171_sx_guard_unit` / `v180_home_guard_unit` boundaries clean (flag any intentional shared-math refactor explicitly in Phase 1).
- **Real is strictly read-only:** `GET` only, existing 2-in-flight pool, 120 ms read spacing, passive WebSocket tap first, zero new aggressive polling or extra per-player GET loops. Use data Realora already fetches wherever possible.
- **Strictly odds- and price-blind readings:** Never read, store, or feed odds, prices, implied probabilities, or moneylines into any projection model or Claude reading. Posted line *numbers* may only be used where already permitted (picks target, Stat Explorer line comparison, and odds-blind divergence checks below).
- **Compatibility & storage safety:** Never change `@name`, `@namespace`, `real-predictor*` DOM IDs, or existing storage keys (`realPredictorLearner`, `realPredictorBacktest`, `realPredictorAnswers`, `pred:`, `mine:`). Preserve Edge bridge contracts (`edgeSummary`, `edgeLines`) and `.nolog` privacy boundaries.
- **UX defaults:** No keyboard shortcuts. Prefer automatic, self-regulating behavior over new settings, toggles, or buttons.

---

## The 7 Target Upgrades to Audit, Design & Prove

### 1. Make Local Deterministic Models Context-Aware Before Blending
Right now, rich context sections (`IN NET TONIGHT`, `QUARTERBACK STARTS`, `WITH / WITHOUT`, `USAGE WITH A STAR OUT`, `REST & SCHEDULE`, `STARTER CONFIRMATION`, `WEATHER`) go only as text to Claude, while the local models (`nhlModel`, `gridModel`, `hoopsModel`, `goalsModel`) run blind to them—so the 50% blend actively drags Claude's context-adjusted projections back toward stale full-strength baselines.
- **NHL (`nhlModel`):** Factor in confirmed/expected goalie vs. backup (`IN NET TONIGHT`), back-to-back fatigue, special teams matchup, and shot-quality/PDO regression.
- **Football (`gridModel`):** Factor in starting QB vs. backup (`QUARTERBACK STARTS`), key OL/defensive absences, and weather/wind when listed by Real.
- **Basketball (`hoopsModel`):** Factor in missing high-usage stars (`WITH / WITHOUT` / injury list), B2B / 3-in-4 rest, and strength-of-schedule–adjusted ratings.
- **Soccer (`goalsModel`):** Factor in confirmed rotated XIs / missing primary attackers once Real posts lineups (`teamBoxScores[].lineup` / `ATTACK REFRESH`).
- **Main Screen fallback (`hmMdl`):** Upgrade the `/teamstandings` fallback with strength-of-schedule adjustment and recency decay rather than raw unadjusted PPG.

### 2. Briefing Ablation Audit, Variance-Aware Picks & Math-Backed Probabilities
The pre-game briefing has grown to 75–85+ sections (~600k char ceiling) through monotonic post-game additions, creating correlated double-counting and hindsight bloat, while the Picks step (often Haiku under `saver`) never sees the briefing and receives point means without player-level variance/risk.
- Audit `askedReadings` / `moreReadings` for redundant/overlapping sections and identify low-signal bloat that can be consolidated or pruned without hurting out-of-sample accuracy.
- Pass explicit **per-player and team uncertainty (`sd`), skewness, and bimodal script risk** (blowout cliff, foul-trouble cliff, minutes cap/injury uncertainty) from the reading/model layer into the Picks step.
- Restore math-backed probability conversion (`checkProps`, `checkTeamStats`, `priceCheck`) instead of letting raw LLM confidence percentages stand when they contradict the projected distribution—using proper **discrete / overdispersed distributions** (e.g., Negative Binomial / zero-inflated where measured) for low-count stats (`1Q` props, `3PM`, `stl+blk`, goals, TDs, SOG).

### 3. Wire Live Process-Stat Updating (`ANCH.team`, `restLearn` & Live Opportunity)
Keep `1.79.0`'s Actual + Shrunk Remaining Opportunity discipline (never raw pace extrapolation), but close the live blind spots where rates stay frozen on pre-game priors or clock-only splits:
- **Process-stat shrinkage instead of noisy score-based updating:**
  - **NHL:** Shrink-update remaining rates using live shots on goal + slot shots (`SHOT QUALITY LIVE`), and wire skater live **TOI** from Real's box into `plOpp` (instead of clock-only).
  - **NFL / CFB:** Shrink-update team tempo/scoring using live plays-per-minute + yards-per-play/EPA, and wire WR/RB **live target share and carry share** into player props (expanding beyond QB pass/run mix).
  - **Basketball:** Multiply `plHoops` remaining minutes by **live team pace (possessions)** and shrunk **live usage share** (not minutes alone).
  - **Soccer / Team Stats (`ANCH.team`):** Measure and wire shrunk live tempo updates for corners, shots, xG, and card pace where holdout proves gain.

### 4. Upgrade Stat Explorer's Projection Engine (`sxVr*` & `sxNbOf`) — Keep UI As Is
Fix the core modeling gaps behind period and player prop misses (e.g., `1Q` rebounds/points) without changing Stat Explorer's visual design:
- **Teammate-out redistribution:** Feed detected injured/out teammates (`hmOuts` / `sxInOuts`) into `sxVr*` to reallocate missing minutes, shots, rebounds, and assists to healthy teammates.
- **Player-specific shrunk period/quarter stint shares:** Derive each player's own shrunk `1Q`/`2Q`/`3Q`/`4Q` (and stretch) share from their already-fetched `plays/recent` history instead of relying solely on generic league rotation tables (`SX_ENG` / `SX_NK`).
- **Pre-game blowout/game-script haircut:** Feed `hmMdl`'s spread/blowout probability into `sxVr*` to adjust starter vs. bench expected minutes pre-game.
- **Shrunk prior-season blending:** When a player has `< 20` games this season (where auto "Both Seasons" already triggers visually), allow `sxEst` to shrink toward last season's stabilized rate weighted by sample size and team continuity (strictly max 1 season back—never older than last season).

### 5. Closed-Loop Residual Bias Learner + Stat Explorer Pre-Game Snapshots & Learner
Current calibration (`calibrate`, `psApply`, `osStart`, `mpApply`) mostly flattens confidence percentages while leaving systematic mean projection errors untouched—and Stat Explorer has no pre-game lock-in or learning loop at all.
- **Residual Mean-Bias Learner:** Track `actual - projected` residuals across `(sport × market_family × period × home/away)` using **Empirical Bayes shrinkage** with strict minimum sample thresholds and guarded updates (only apply when out-of-sample risk improves), correcting projection *means* before probability conversion.
- **Stat Explorer Pre-Game Snapshots:** Automatically snapshot and display pre-game projections on screen (for players/teams viewed pre-game) so I can directly compare pre-game projected vs. live/final results.
- **Stat Explorer Learning System:** Grade Stat Explorer's own pre-game/period projections against final/period boxes and feed shrunk error corrections back into `sxVr*` / `sxNbOf` with small-sample overfitting guardrails.

### 6. Line-Divergence Humility (100% Odds-Blind)
Without ever reading odds or prices, guard against Realora firing max confidence when it disagrees wildly with Real's posted line number due to missing uncaptured news (hidden minutes cap, illness, scheme shift, stale roster):
- When `|projection - posted_line_number|` exceeds a measured extreme threshold (e.g., `> 1.75–2.0 SD`) with **no confirmed injury, lineup, goalie, or QB catalyst** explaining the gap, apply a guarded uncertainty penalty (widen `sd` / cap confidence) and surface a compact note (e.g., `"Large gap vs posted line — check late news"`).

### 7. Consolidate Shared Math & Trim Code Footprint (64 MiB IPC Ceiling)
`real-predictor.user.js` is already ~8.1 MB as sent (`STORE_CODE` 11 MB) against Chromium's hard 64 MiB Tampermonkey startup ceiling.
- Unify overlapping deterministic math between main Realora (`hoopsModel`, `nhlModel`, `gridModel`, `goalsModel`, `liveBase`, `plOpp`) and Stat Explorer (`sxEst`, `sxNbOf`, `sxEn*`) so there is one upgraded source of truth instead of conflicting numbers on screen.
- Prune dead or redundant briefing/helper code so net bundle size **stays flat or shrinks** after the remaster.

---

## Strict Backtest & Verification Rules (Mandatory for Every Phase)
1. **Chronological Train / Holdout Split Only:** Fit/tune every new constant, shrinkage `k`, distribution parameter, or divergence threshold on the older chronological slice of recorded games (`tools/replay`). Evaluate **once** on the untouched newest chronological holdout. **Never refit constants on the holdout set.**
2. **Prove Every Change Numerically:** Before keeping any change, report baseline vs. remaster on the holdout across:
   - **Probabilities:** Brier score and log-loss.
   - **Point & stat projections:** MAE and RMSE (whole-game and period/1Q splits separately).
   - **Calibration:** Reliability by confidence band (especially 60–69%, 70–79%, 80%+) and calibration slope.
   - **Low-count / tail props:** Performance on `≤ 1.5` / `≤ 2.5` discrete props and 1Q props.
3. **Kill Rule:** If an upgrade does not measurably improve out-of-sample holdout metrics (or hurts another sport/market), **drop it or gate it off**—do not ship intuition-only adjustments.
4. **Full Test & Footprint Gate:** Every merged phase must pass:
   - `node --check real-predictor.user.js`
   - `v171_sx_guard_unit`, `v180_home_guard_unit`, `look_unit`
   - `node tests/run_all.js` (full unit + browser suite)
   - Bundle size check (`sendLen` / `STORE_CODE` headroom under 64 MiB)
   - Update `@version`, `docs/HISTORY.md`, and `READINGS.md` / `READINGS.html` (`node tools/readings_html.js`) whenever readings change.