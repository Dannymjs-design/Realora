# Briefing, picks step, projection → chance (his item 2). Tree 1.84.48, nothing changed.
Evidence and scripts: `/tmp/claude-0/s/146292039528/scratchpad/r13/briefing/EVIDENCE.md` (sec.py, dup.py, fact.py, disp.py, tail.py, q1.py beside it).

## 1. His statements
| He says | Verdict | Proof |
|---|---|---|
| Briefing is 75–85+ sections, ~600k chars | Half | 31 real pre-game briefings counted: NBA 67–78 sections, 146–172k chars; soccer 62–63 / 161–166k; NHL 47–48 / 118–121k; NFL 41–45 / 142–150k; men's college 59–62 / 88–91k. 600k is only the ceiling (`BRIEF_MAX`, :1844). |
| Grew by post-game additions, double counting | Right | `FIX_BUILT_V` 14 (:16568). In SAS @ NYK: blowout / 15+ rates in 16 sections, threes in 26, minutes in 40, Wembanyama in 22, who is out in 12; the game total is derived 6+ times (218.8, 219.6, 217.2, 216.1, 219.9, 216.5, 215.0); SAS's scoring average is 115.6, 114.6 and 111.0 in three sections. |
| Picks step (often Haiku) never sees the briefing | Right | `picksModelFor` :1765; `picksUser` :16491. |
| It gets means without variance or risk | Half | It gets each stat's low–high where the reading wrote one, 10 last values per key player (`logsTable` :13008), and basketball's PERIOD SPREADS (:25631). It gets no width for the total or margin, no minutes or blowout risk, no skew. |
| Use NB / zero-inflated for low counts | Half | Already negative binomial in play (`nbCdf` :23377, props :26396, combos :40421) and in the Stat Explorer (:48761). The pre-game price (`propChance` :13788, `countAlt` :13711, `teamStatChance` :21844) is still plain Poisson, with +0.69 for whole-number Overs and a normal of 0.35 × projection when there is no range. Zero-inflation: not found in the data (below). |

Sections with no instruction: none of substance. The fault is the opposite: each is explained twice. Heading lines are 15 % of an NBA briefing (23k chars), on top of the 17.8k basketball paragraph in a 70.7k READING_SYSTEM sent for every sport.

## 2. Gaps, ranked by worth over work

**G1. The script's own safer lines are priced too sure. Build (ours).**
Measured on finished games before Dec 20, lines 1–3 steps from an as-of projection:
| Stat | var ÷ mean | Poisson said → came (80s band) | NB said → came |
|---|---|---|---|
| NBA rebounds | 1.38 | 85.1 → 82.0 (90s: 93.7 → 90.4) | 85.1 → 85.1 |
| NBA threes | 1.31 | 85.4 → 82.5 | 85.6 → 85.3 |
| NBA steals + blocks | 1.21 | 85.1 → 83.3 | 85.3 → 85.9 |
| Soccer tackles | 1.25 | 85.3 → 82.3 | 85.4 → 85.1 |
| NHL shots on goal | 1.13 | 85.3 → 83.9 | 85.3 → 85.4 |
| NFL touchdowns | 0.89 | 86.2 → 88.9 | no change |

- At the central line NB is no better than Poisson (log-loss 0.6576 vs 0.6607 on threes); the gain is only in the tails, which is where his 85 % bar sits.
- Touchdowns, NHL points and assists, and shots on target need nothing. Zeros match Poisson (threes 27.5 % vs 27.4 %), so no zero-inflation.
- This is the earlier plan's R-012, still unbuilt. Small to medium. It touches no word to Claude.
- Caveat: the dispersion was fitted and scored on the same games, one number per stat. Proof needs about 100 newer games per sport, bands within 2 points.

**G2. A player's quarter points have no honest width anywhere. Build with G1.**
- NBA 1st-quarter points: var ÷ mean 2.44, zeros 22 % where Poisson says 6 %.
- The no-range normal (`propChance`, sd = max(1, 0.35 × projection)) says 85 where 69 comes (1,298 lines); WNBA 85 → 70.
- Quarter rebounds and assists are plain Poisson (1.00, 1.04) and fine.
- The Stat Explorer's measured table (`SX_VR` :48788) already holds these widths. Using it is a shared-math change across the explorer boundary, to be flagged to him.

**G3. The one width the picks step gets is wrong, and it is told otherwise. Measure first; his yes (figures to Claude).**
- His learner: the reading's low–high held 90.2 % of NBA finals (1,988 ranges; NHL 90.6, soccer 88.5), not 80.
- They are lopsided: 6.6 % above, 3.1 % below.
- PICKS_SYSTEM calls them "≈ 10th–90th". `rangeFactor` (:13697) corrects this for the script only, not for Haiku.
- Options: rescale the range before it is sent, or send the measured sd per stat.
- Proof: about 600 pre-game props, two to three weeks of his pack (it keeps the script's price since 1.84.18).
- Whole-number counts inflate "inside" somewhat; not separated.

**G4. Sentences that tell Claude contradictory things. Fix on his yes; small.**
- SCORING BASELINE's heading says "(start projected_points here, then adjust)", SCORING MODEL says "RULE: use this", the system prompt says "a cross-check".
- The baseline says "SAS about 10.9 better on neutral terms" (from 6 and 5 games) next to the model's SAS +2.5.
- Dozens of lines rest on 1–3 games ("more than the 1st half in 2/2", "led at the half in 3/3", "15+ either way 30.7 (2 games)").
- These are facts and wording, close to his "Fix them all", but the removals need his word.

**G5. Pruning sections: measure first, by the test below. No outcome proof is possible yet.**

## 3. The ablation test: what it can and cannot show
- **Outcome test: more games than we have.** With an NBA total's miss of 18.9 and two readings of one game differing by about 3 points (assumed, never measured), seeing a 2 % change in the miss needs about 390 games per arm paired; a 5 % change, 65. Trimming will not give 5 %.
- **Old games cannot be used.** A finished game's briefing cannot be rebuilt as it was (standings, splits, injuries and the signed-in reads are today's).
- **What exists.** About 30 saved briefings, all of Dec 24–25, the reserved window. He reads 55–60 games a week.
- **Stand-in test: free and feasible.** An agent of this session reads the same saved briefing four ways: A, A again, and two versions each missing a random half of about 8 blocks (crowd and chat; play-by-play shapes; repeated team rates; splits…).
  - Measure: how far the reading's numbers move when a block is gone, against how far they move when the same words are asked twice.
  - 30–40 games per sport family are enough to see a move 25 % above the noise.
  - A block whose removal moves nothing is unused and can go with no accuracy risk. A block that does move the reading is kept; nobody can say whether it helps.
- **Cost.** About 160 readings, 13M tokens in, 2M out: $0 on his key. On his key it would be about $23 (batch) to $46, at the prices his earlier quote used.
- **Limits.** The stand-in is not his Sonnet / Haiku pair, so the result is a screen, not a proof. Scoring outcomes on these games must wait for January. Whether even the no-outcome test may run on reserved games is the lead's ruling.

**What a yes to shorter instructions means now.** The earlier figures stand: about $2–3 a week saved (24 → 18 cents a reading), a one-off test of $27 (19–46, cap 58) on his key, to which he said "Skip it for now". With the stand-in screen first, the paid test shrinks to a confirmation or to nothing. The risks: no outcome proof under roughly 400 games; dozens of payload tests pin the words byte for byte (medium work); a rare rule may be lost.

## 4. My additions
1. One price function for the script's own lines (G1 + G2), taken from the measured table. This serves his item 7 as well.
2. A sample floor in code: a line resting on fewer than about 5 games is not printed. It shrinks the briefing without touching instructions.
3. Count citations in his browser: every key factor and risk must start with a section's name (READING_SYSTEM's own rule), so his saved readings already say which sections are ever used. Free, no request.
4. Score "Claude's %, the script's price, their average" on his pack after three weeks, before anything is restored. Two honest but noisy numbers may beat either.
5. The briefing code is 920 KB of the 8.96 MB script (`askedReadings` alone 453 KB). Any section dropped under G5 is also footprint.

## 5. What I'd tell him not to do
- Don't add zero-inflated models: no excess zeros where measured.
- Don't apply NB everywhere: touchdowns and NHL points are under- or exactly Poisson.
- Don't feed "sd, skew, bimodal risk" to Haiku as new text on faith. It is a change of words with no test under about 600 props. Fix the range it already gets first (G3).
- Don't prune sections by judgment.

## 6. Could not find out
- How far two readings of one game differ (the test's noise floor): the second-opinion record is only in his browser.
- Dispersion against Claude's own projections; mine are as-of averages.
- Touchdowns by team, and goalie saves: no rows.
- How often the reading writes no low–high, and what range Haiku copies for a quarter prop.
- Whether the q52 briefings equal 1.84.48's words exactly (taken as "current" per the task).


(4 lines left out: they speak of his own record.)
