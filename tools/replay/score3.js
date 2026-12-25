#!/usr/bin/env node
// score3 (1.79.0) — the scoreboard of run3.js results: accuracy AND stability, sport × family × phase, one result or a candidate paired
// against the base. usage:
//   node tools/replay/score3.js <base> [<candidate> …] --page [--every]                 one table a sport with everything a change is judged by (page.js: MAE,
//        RMSE, lean, Brier, log-loss, said against came at 60s / 70s / 80 and over, the slope with its range; the low lines, the quarters and halves, the
//        players' first quarter, --every: each family), then the verdicts. Its results are made with run3.js --series=30 --tape --parts
//   node tools/replay/score3.js <base> [<candidate> …] [--md] [--json=<file>] [--sigma=<file>] [--thin[=all]] [--rule=whipsaw|improve|stint]
//        [--pool] [--fam=T,M,p:pts,…] [--sport=nba,…] [--series-c=5] [--file=<script copy for the Settled rule>] [--mixed]
//   node tools/replay/score3.js <TUNE result> [<TUNE result> …] --sigma-out=<file>     every family's own spread, for run3.js --sigma
// FAMILIES. The game: T the projected total ("on track for"), M the margin (home − away; its chance is the home side's to win), mT / mM the
// scoring model's own total and margin in play. Rows: t:<count> a side's (t:reb, t:sog …), p:<market> a player's (p:pts, p:sog …); t:all and
// p:all every row of the kind together, each number in its own family's spread (σ) — one more powerful test where the families are thin.
// --pool adds basketball's leagues as one sport beside them, each number in its own league's σ (a night's recordings are few a league).
// A row whose prior stands on under 5 earlier boxes (`thin`) is left out of every table; --thin scores those alone, --thin=all everything.
// ACCURACY (score2.js's phases and averaging: Pre the kick-off, Early 0 < f ≤ 1/3, Mid ≤ 2/3, Late < 1, f the share of regulation played;
// overtime in none): MAE / RMSE of the projected final against what it came to; Brier, log-loss (p clipped to 0.001–0.999) and ECE (10 bins)
// of the chance at the main line; and at the two lines a spread either side of it (±σ: the tails one line never tests). A row's moments are
// averaged in a phase first, then the game's rows of the family (each row counts once), then the games: the game is the unit everywhere.
// The range held (basketball's total and margin, whose spread is a normal's): how often the final fell inside the 50 % and 80 % ranges the
//           tracker priced the number with at that moment — 50 % and 80 % when its spread is honest. Shown, in no rule.
// STABILITY, on the raw number, regulation only, in units of σ = the family's pre-game RMSE on TUNE (--sigma-out; run3.js --sigma writes it
// into the result, so both arms share it; else --sigma here; else the base result's own, said):
//   (the total and the margin on the results' 15-s series where every result holds one — run3.js --series —, else on the 60-s states and
//           every score: the coarser grid misses touches, NBA totals 27.6 % → 19.4 % at θ 0.5 on the same games: never compare the two)
//   swing   the early-to-mid max swing: the highest less the lowest projection over 0 < f ≤ 1/2, peak to trough in either order;
//   boom    the boomerang (overshoot) rate: the share of games (rows) whose projection goes from more than θσ under its pre-game number P0
//           to P0 or over it within W = 1/8 of regulation — or the mirror; θ 0.5, with 0.25 and 0.75 beside it (however long it sat low
//           before: what counts is the snap back);
//   flips   direction flips a game (row): sign changes of the successive moves of at least ε on the 60-s grid (never the state after each
//           score; a recording: its rounds). ε = half of 1.70.12's Settled deadband for the game's total and margin (SLD_RULE, from the
//           result), EPS_K × σ for every other number — the size the script's own ε has against the game numbers' σ;
//   turns   the same question asked of the path, not of its steps: the times the number turns back by at least TURN (0.25) σ from its last
//           extreme. A move-by-move ε depends on how big one step is — a player's number held flat on the bench and moving at his own rate
//           a minute on the floor steps further each minute than one sliding with the clock, and so counts more flips on a calmer path;
//           and the same of the main line's chance, by 15 points or more (what moves a pick's card);
//   shown   flips of the displayed number, raw → after the stability layer (settled.js replays the Settled headline), and how late the
//           layer shows a genuine run in the last 5:00 and overtime (p95, seconds) — only where the results hold --series.
//   stint   a basketball player's bench stint in a recording (his minutes still for STINT = 3 game minutes or more while the clock runs, then
//           running again; his count the same, his line open): how far the main line's chance and the projection moved while he sat — the
//           whipsaw the 1.79.0 audit measured on the card, read off the game itself;
//   (own)   for a player's row the swing and the boomerang also in his own spread (the row's σ), beside the family's.
//   late    the game's own numbers: over the base's moves that hold, how many seconds of the game's clock later the candidate gets where it is
//           going (measure.js's lagOf) — never merely that it moves less.
// PAIRED. On the games, rows and MOMENTS both arms priced (a moment one arm left out is left out of the other too, and counted; over 0.5 % of a
// family's: FAIL — a build that prices nothing where it is worst isn't better): Δ = candidate − base, a 90 % interval from 2,000 bootstrap draws over games, fixed seed
// (score2.js's own). Lower is better for every number here. * marks an interval that excludes zero.
// THE TWO RULES (pre-registered): `whipsaw` — for a number that whipsaws today (a basketball player's props; the scoring model in play):
//   the boomerang rate (θ 0.5) or the swing falls AND the raw flips fall, each by an interval that excludes zero; the displayed flips don't
//   rise; no primary accuracy metric worse by one in any phase; the run lag in the last 5:00 doesn't grow (from 40 runs on); it doesn't
//   answer late (the whole interval past measure.js's LATE). `improve` —
//   for every other number: a primary accuracy metric better by an interval that excludes zero in a phase, none worse by one in any, and
//   neither boom, swing, flips nor displayed flips worse by one.
//   --rule=stint puts a third in whipsaw's place for a basketball player's props: a bench stint's move, the boomerang rate or the swing falls,
//   none of them nor the turns rises, no primary metric worse — for a candidate whose paths are flat on the bench and step while he plays.
//   Primary: MAE and the main line's Brier (T: O/U Brier; M: Win Brier). Under 40 paired games: "indicative" — said, never gated on.
//   A release is not judged here, cell by cell, but by gate.js, on few cells. A result with nothing priced is said, exit 4.
'use strict';
const fs = require('fs'), path = require('path');
const args = process.argv.slice(2), files = args.filter(a => !a.startsWith('--')), A = Object.fromEntries(args.filter(a => a.startsWith('--')).map(a => { const m = /^--([^=]+)=?([\s\S]*)$/.exec(a); return [m[1], m[2]]; }));
if (!files.length) { console.error('usage: node tools/replay/score3.js <base> [<cand> …] [--md] [--json=<file>] [--sigma=<file>] [--sigma-out=<file>] [--thin[=all]] [--rule=whipsaw|improve|stint] [--pool] [--fam=…] [--sport=…]'); process.exit(1); }
const { EPS_K, GATE, PHASES, HOOPS, mean, q, read, itemsOf: itemsOf0, sigmas, accuracy, tabOf, stability, ece, byGame, pairedOf, pairedFig, pathOf, bothOf, lagSums, lagPaired, LATE, ALONE } = require('./measure');
const inSig = (sp, fam) => /all$/.test(fam) || !/^[a-z]+$/.test(sp); // (inSig: a table whose rows are each in their own σ)
const itemsOf = (J, ser) => itemsOf0(J, { thin: 'thin' in A ? (A.thin === 'all' ? 'all' : true) : undefined, ser });

// ---------------------------------------------------------------- the results
const JS = files.map(read);
{ const kinds = JS.map(J => J.priorAs || 'margin'); if (!('mixed' in A) && new Set(kinds).size > 1) { console.error(`score3: the results were priced with different priors (${files.map((f, i) => `${path.basename(f)}: ${kinds[i]}`).join(', ')}) — run the arms alike, or pass --mixed`); process.exit(2); } }
if ('sigma-out' in A) { // every result given pooled: the TUNE spreads
  const S = new Map(); for (const J of JS) for (const [sp, F] of itemsOf(J, false)) { if (!S.has(sp)) S.set(sp, new Map()); for (const [f, L] of F) S.get(sp).set(f, [...(S.get(sp).get(f) || []), ...L]); }
  const o = sigmas(S); fs.writeFileSync(A['sigma-out'], JSON.stringify(o, null, 1)); for (const [sp, F] of Object.entries(o)) console.log(`${sp}: ${Object.entries(F).map(([f, v]) => `${f} ${v}`).join(' · ')}`); process.exit(0);
}
const SER = JS.every(J => { const G = (J.games || []).filter(g => g.states && g.states.length && g.final); return G.length > 0 && G.every(g => pathOf(g, 'T')); });
const ALL = JS.map(J => itemsOf(J, SER)), baseSig = JS[0].sigma || (A.sigma ? read(A.sigma) : null), own = sigmas(ALL[0]), sigSrc = JS[0].sigma ? 'the result\'s own (TUNE)' : A.sigma ? path.basename(A.sigma) : 'the base result itself — run3.js --sigma for TUNE\'s';
const sigma = (sp, fam) => (baseSig && baseSig[sp] && baseSig[sp][fam]) || (own[sp] && own[sp][fam]) || NaN;
const epsG = JS[0].eps || {}, eps = (sp, fam) => { const e = epsG[sp] && typeof epsG[sp] === 'object' ? epsG[sp] : epsG, k = fam.replace(/^m(?=[TM]$)/, ''); return (k === 'T' || k === 'M') && e[k] > 0 ? e[k] : EPS_K * sigma(sp, fam); };
const sportOk = sp => !A.sport || A.sport.split(',').includes(sp), famOk = f => !A.fam || A.fam.split(',').includes(f);
const ORDER = ['T', 'M', 'mT', 'mM', 't:all', 'p:all'], famSort = (a, b) => { const i = x => (ORDER.includes(x) ? ORDER.indexOf(x) + (/^[tp]:all$/.test(x) ? 0 : 0) : x.startsWith('t:') ? 4.5 : 5.5); return i(a) - i(b) || 0; };

const POOL = 'basketball, every league', sortFams = G => { const x = [...G.keys()].sort(famSort).map(k => [k, G.get(k)]); G.clear(); for (const [k, v] of x) if (famOk(k)) G.set(k, v); }, scaled = (acc, sg) => Object.fromEntries(Object.entries(acc).map(([ph, a]) => [ph, { ...a, ae: a.ae / sg, se: a.se / (sg * sg), e: a.e / sg }]));
/** One arm's items with their numbers worked out: sport → family → [{ g, id, …, acc, stab }], the pooled families added. */
function worked(S) {
  const o = new Map();
  for (const [sp, F] of S) {
    if (!sportOk(sp)) continue; const G = new Map(); o.set(sp, G);
    for (const [fam, L] of F) { const sg = sigma(sp, fam), ep = eps(sp, fam), W = L.map(it => ({ g: it.g, id: it.id, L: it.L, Ls: it.Ls, mu: it.mu, live0: it.live0, tab: tabOf(it), sg, it, by: 1, ep, acc: accuracy(it), stab: stability(it, sg, ep) })); G.set(fam, W);
      const all = `${fam.slice(0, 2)}all`; if (/^[tp]:/.test(fam) && sg > 0) G.set(all, [...(G.get(all) || []), ...L.map((it, i) => ({ g: it.g, id: `${fam}|${it.id}`, L: it.L, Ls: it.Ls, mu: it.mu, live0: it.live0, tab: W[i].tab, sg: 1, it, by: sg, own: sg, ep, acc: accuracy(it, sg), stab: W[i].stab }))]); }
    sortFams(G);
  }
  if ('pool' in A) { // (--pool: basketball's leagues as one sport beside them, every number in its own league's σ — a night's recordings are few a league)
    const P = new Map(); for (const [sp, G] of o) if (HOOPS.has(sp)) for (const [fam, L] of G) { const u = /all$/.test(fam); P.set(fam, [...(P.get(fam) || []), ...L.map(x => (u ? x : { ...x, sg: 1, by: x.sg, own: x.sg, acc: scaled(x.acc, x.sg) }))]); }
    if (P.size) { sortFams(P); o.set(POOL, P); }
  }
  return o;
}
const ARMS = ALL.map(worked);
// the displayed number (settled.js), where a result holds --series
const cS = +A['series-c'] || 5; let RULE = null; const settled = require('./settled');
const shownOf = J => { const o = new Map(); for (const g of J.games || []) { if (!settled.seriesOfGame(g) || !sportOk(g.sport)) continue; RULE = RULE || settled.loadRule(A.file ? path.resolve(A.file) : path.join(__dirname, '..', '..', 'real-predictor.user.js')); for (const k of ['T', 'M']) { const R = RULE.sldRule(g.sport, k); if (!R) continue; const x = settled.gameSettled(RULE, g, g.sport, k, cS, R.db); if (!x) continue; const key = `${g.sport}|${k}`; if (!o.has(key)) o.set(key, new Map()); o.get(key).set(g.key, { raw: x.fr, shown: x.fs, calm: x.calm, lag: [...x.l52, ...x.l2] }); } } return o; };
const SHOWN = JS.map(shownOf);

const { pays, rise } = require('./calm'), RATE = +A.rate || undefined, SMALL = 3; // (SMALL: a number whose finals average under three is judged by Brier, log-loss and the lean: the average miss there rewards a whole number under the middle)
const ACC = [['ae', 'MAE'], ['b', 'Brier'], ['bS', 'Brier ±σ'], ['c80', '80 % range held']], PRIM = new Set(['ae', 'b']), STAB = [['swing', 'swing σ'], ['boom50', 'boomerang θ0.5'], ['flips', 'flips'], ['turns', 'turns ≥ 0.25σ']], STAB2 = [['stintP', 'a bench stint\'s move, chance points'], ['stintT', 'a bench stint\'s move, σ'], ['quiet', 'turn-rounds with nothing between'], ['jump', 'moves of 0.25σ with nothing between'], ['cross', '80 crossed with nothing between'], ['basket', 'a move a score'], ['turnsP', 'chance turns ≥ 15 pts'], ['boom25', 'boomerang θ0.25'], ['boom75', 'boomerang θ0.75'], ['swingOwn', 'swing, own σ'], ['boomOwn', 'boomerang, own σ']];
const nG = L => new Set(L.map(x => x.g)).size;
function describe(L, sp, fam, sh) { // one arm's own numbers
  const acc = {}, P = PHASES.filter(ph => L.some(it => it.acc[ph]));
  for (const ph of P) { const at = L.filter(it => it.acc[ph]), g = k => mean([...byGame(at, it => it.acc[ph][k]).values()]); acc[ph] = { games: nG(at), items: at.length, moments: at.reduce((a, it) => a + it.acc[ph].n, 0), mae: g('ae'), rmse: Math.sqrt(g('se')), brier: g('b'), ll: g('l'), ece: ece(at.flatMap(it => it.acc[ph].mom)), brierS: g('bS'), llS: g('lS'), eceS: ece(at.flatMap(it => it.acc[ph].momS)), c50: g('c50'), c80: g('c80') }; }
  const s = k => L.map(it => it.stab[k]).filter(Number.isFinite), gm = k => mean([...byGame(L, it => it.stab[k]).values()]);
  const stab = { games: nG(L), items: L.length, sigma: inSig(sp, fam) ? 1 : sigma(sp, fam), eps: inSig(sp, fam) ? null : eps(sp, fam), swing: gm('swing'), swingMed: q(s('swing'), 0.5), swingP90: q(s('swing'), 0.9), boom25: gm('boom25'), boom50: gm('boom50'), boom75: gm('boom75'), flips: gm('flips'), turns: gm('turns'), turnsP: gm('turnsP'), stintP: gm('stintP'), stintT: gm('stintT'), stints: s('stintN').reduce((a, b) => a + b, 0), swingOwn: gm('swingOwn'), boomOwn: gm('boomOwn') };
  const X = sh.get(`${sp}|${fam}`); if (X) { const v = [...X.values()]; stab.rawFlips = mean(v.map(x => x.raw)); stab.shownFlips = mean(v.map(x => x.shown)); stab.lag5 = settledQ(v.flatMap(x => x.lag)); }
  const tb = L.map(it => it.tab).filter(Boolean); if (tb.length) stab.tab = { share: mean(tb.map(x => x[0])), mean: mean(tb.map(x => x[1])) };
  const l0 = L.map(it => it.live0).filter(Boolean); if (l0.length) stab.live0 = { T: Math.max(...l0.map(x => Math.abs(x[0]))), p: Math.max(...l0.map(x => Math.abs(x[1] || 0))) };
  return { acc, stab };
}
const settledQ = a => { if (!a.length) return null; const b = [...a].sort((x, y) => x - y); return b[Math.min(b.length - 1, Math.floor(0.95 * b.length))]; };
const ruleOf = (sp, fam) => (A.rule === 'whipsaw' || A.rule === 'improve' ? A.rule : (HOOPS.has(sp) || sp === POOL) && (/^p:/.test(fam) || /^m[TM]$/.test(fam)) ? (A.rule === 'stint' && /^p:/.test(fam) ? 'stint' : 'whipsaw') : 'improve');
/** Two arms' items of a family on the rows and moments both priced → { b, c, off (rows with another line or prior), both, alone (moments one arm priced and the other didn't — in no number, and counted: a build that prices nothing where it is worst isn't better) }. */
function twoArms(B, C) {
  const ids = new Map(C.map(it => [it.id, it])), b = [], c = [], bi = new Set(B.map(it => it.id)); let off = 0, both = 0, alone = 0;
  for (const it of B) { const x = ids.get(it.id); if (!x) { alone += it.it.m.length; continue; } if ((it.Ls ?? it.L) !== (x.Ls ?? x.L) || it.mu !== x.mu) { off++; if (!('mixed' in A)) continue; } const [p, r, n, k] = bothOf(it.it, x.it); both += k; alone += n; const re = (w, z) => (z === w.it ? w : { ...w, acc: accuracy(z, w.by), stab: stability(z, w.own ?? w.sg, w.ep) }); b.push(re(it, p)); c.push(re(x, r)); }
  for (const it of C) if (!bi.has(it.id)) alone += it.it.m.length;
  return { b, c, off, both, alone };
}
function compare(B, C, sp, fam, shB, shC) { // the paired Δs and the rule's answer
  const { b, c, off, both, alone } = twoArms(B, C); if (!b.length) return { n: 0, off, both, alone };
  const o = { n: nG(b), items: b.length, off, both, alone, acc: {}, stab: {} }, worse = [], better = [], small = mean([...byGame(b, it => Math.abs(it.it.fin)).values()]) < SMALL, WORD = { ae: 'MAE', b: 'Brier', l: 'log-loss', e: 'lean' }; if (small) o.small = 1; let gain = 0;
  const judge = (ph, k, p) => { if (p.lo > 0) worse.push(`${ph} ${WORD[k]}`); if (p.hi < 0) { better.push(`${ph} ${WORD[k]}`); if (k !== 'e') gain = Math.max(gain, -p.dp); } };
  for (const ph of PHASES) { const r = {}; for (const [k] of ACC) { const p = pairedOf(byGame(b, it => (it.acc[ph] ? it.acc[ph][k] : NaN)), byGame(c, it => (it.acc[ph] ? it.acc[ph][k] : NaN))); if (!p) continue; r[k] = p; if (small ? k === 'b' : PRIM.has(k)) judge(ph, k, p); } const G = (L, k) => byGame(L, it => (it.acc[ph] ? it.acc[ph][k] : NaN)); if (Object.keys(r).length) { for (const [k, p] of [['rmse', pairedFig(G(b, 'se'), G(c, 'se'), 'root')], ['e', pairedFig(G(b, 'e'), G(c, 'e'), 'lean')], ['l', pairedOf(G(b, 'l'), G(c, 'l'))]]) if (p) { r[k] = p; if (small && k !== 'rmse') judge(ph, k, p); } o.acc[ph] = r; } }
  for (const [k] of [...STAB, ...STAB2]) { const p = pairedOf(byGame(b, it => it.stab[k]), byGame(c, it => it.stab[k])); if (p) o.stab[k] = p; }
  const X = shB.get(`${sp}|${fam}`), Y = shC.get(`${sp}|${fam}`); if (X && Y) { o.stab.shown = pairedOf(new Map([...X].map(([k, v]) => [k, v.shown])), new Map([...Y].map(([k, v]) => [k, v.shown]))); for (const k of ['quiet', 'basket']) { const p = pairedOf(...[X, Y].map(m => new Map([...m].filter(([, v]) => Number.isFinite(v.calm[k])).map(([g, v]) => [g, v.calm[k]])))); if (p) o.stab[k] = p; } const LG = [X, Y].map(m => [...m.values()].flatMap(v => v.lag)); o.lag5 = LG.map(settledQ); o.runs5 = Math.min(...LG.map(x => x.length)); }
  if (/^m?[TM]$/.test(fam)) { const ci = new Map(c.map(x => [x.id, x])), s = lagPaired(b.map(x => lagSums(x.it, ci.get(x.id).it, x.own ?? x.sg))); if (s) o.late = s; }
  const dn = k => !!o.stab[k] && o.stab[k].hi < 0, up = k => !!o.stab[k] && o.stab[k].lo > 0, rule = ruleOf(sp, fam), why = [];
  const calm = dn('boom50') || dn('swing'), lagUp = o.lag5 && o.lag5[0] != null && o.lag5[1] != null && o.runs5 >= GATE && o.lag5[1] > o.lag5[0];
  if (rule === 'whipsaw') { if (!calm) why.push('neither the boomerang rate nor the swing falls by an interval excluding zero'); if (!dn('flips')) why.push('the raw flips don\'t fall by one'); }
  else if (rule === 'stint') { if (!calm && !dn('stintP')) why.push('neither a bench stint\'s move, the boomerang rate nor the swing falls by an interval excluding zero'); for (const k of ['stintP', 'boom50', 'swing', 'turns']) if (up(k)) why.push(`${k} worse by one`); }
  else { if (!better.length) why.push('no primary accuracy metric better by an interval excluding zero'); o.paid = []; for (const k of ['boom50', 'swing', 'flips', 'shown', 'quiet', 'jump', 'cross']) if (up(k)) { const d = rise(o.stab[k], k), z = pays(d, gain, RATE), say = `${k} ${(100 * d).toFixed(1)} % more`; if (z.ok) o.paid.push(`${say}, paid for by ${(100 * gain).toFixed(1)} % less error`); else why.push(`${say} asks for ${(100 * z.need).toFixed(1)} % less error, proved: ${gain ? `the best is ${(100 * gain).toFixed(1)} %` : 'none is'}`); } } // (the exchange rate, calm.js: a number that learns more moves more)
  if (rule !== 'improve' && up('shown')) why.push('the displayed flips rise'); if (o.late && o.late.lo > LATE) why.push(`it answers late: ${o.late.s} s of game clock behind the base's own moves [${o.late.lo}, ${o.late.hi}], over ${LATE} s`); if (lagUp) why.push(`the Settled layer's run lag in the last 5:00 grows (p95 ${o.lag5[0]} → ${o.lag5[1]} s)`);
  if (worse.length) why.push(`worse: ${worse.join(', ')}`); const over = alone > ALONE * (both + alone); if (over) why.push(`${alone} of ${both + alone} moments priced in one arm only (over ${100 * ALONE} %)`);
  const none = [...Object.values(o.acc).flatMap(r => Object.values(r)), ...Object.values(o.stab)].every(p => !p || (p.d === 0 && p.lo === 0 && p.hi === 0));
  return Object.assign(o, { rule, better, worse, verdict: none && !over ? 'UNCHANGED' : why.length ? 'FAIL' : 'PASS', why: none && !over ? [] : why, indicative: o.n < GATE });
}
const out = { base: files[0], cands: files.slice(1), sigma: sigSrc, epsK: EPS_K, path: SER ? '15-s series' : '60-s states and scores', sports: {} };
for (const [sp, F] of ARMS[0]) { out.sports[sp] = {}; for (const [fam, L] of F) out.sports[sp][fam] = { ...describe(L, sp, fam, SHOWN[0]), cands: ARMS.slice(1).map((arm, i) => compare(L, (arm.get(sp) && arm.get(sp).get(fam)) || [], sp, fam, SHOWN[0], SHOWN[i + 1])) }; }
if ('page' in A) { out.page = {}; const famItems = (arm, sp, fam) => { const F = arm.get(sp); return !F ? [] : fam === 'p:*' ? [...F].filter(([k]) => /^p:/.test(k) && k !== 'p:all').flatMap(([, L]) => L) : F.get(fam) || []; };
  for (const [sp, F] of ARMS[0]) if (sp !== POOL) out.page[sp] = require('./page').rowsOf(sp, { J: JS[0], F }, JS.slice(1).map((J, i) => ({ J, two: fam => { const x = twoArms(famItems(ARMS[0], sp, fam), famItems(ARMS[i + 1], sp, fam)); return [x.b, x.c]; } })), { every: 'every' in A }); }
if (A.json) fs.writeFileSync(A.json, JSON.stringify(out, null, 1));

// ---------------------------------------------------------------- the tables
const f = (v, d = 3) => (Number.isFinite(v) ? v.toFixed(d) : '—'), pct = v => (Number.isFinite(v) ? `${(100 * v).toFixed(1)}%` : '—'), dpc = v => (Number.isFinite(v) ? `${v >= 0 ? '+' : ''}${(100 * v).toFixed(1)}%` : '—'), name = x => path.basename(x).replace(/\.json(\.gz)?$/, '');
const LAB = { T: 'game total', M: 'margin (its chance: the win)', mT: 'scoring model, total', mM: 'scoring model, margin', 't:all': 'every team count (in σ)', 'p:all': 'every prop (in σ)' }, lab = (x, sp = '') => (LAB[x] ? `**${x}** ${LAB[x]}` : `**${x}**`) + (sp === POOL && !/all$/.test(x) ? ' (in σ)' : '');
const row = c => console.log(`| ${c.join(' | ')} |`), head = c => { row(c); console.log(`|${c.map(() => '---').join('|')}|`); };
const onPage = (sp, ci) => { const n = J => (J.games || []).filter(g => g.sport === sp && g.final && ((g.states && g.states.length) || (g.rows && g.rows.length))).length, id = i => `${name(files[i])} (script ${String(JS[i].md5 || '?').slice(0, 6)}, ${n(JS[i])} games)`; console.log(`\n### ${sp} — ${id(0)}${ci == null ? '' : ` → ${id(ci + 1)}`}\n`); require('./page').print(out.page[sp], ci); };
for (const [sp, F] of Object.entries(out.sports)) {
  if ('page' in A && !files[1]) { if (out.page[sp]) onPage(sp, null); continue; }
  if (!files[1]) {
    console.log(`\n### ${sp} — ${name(files[0])}\n\nAccuracy\n`);
    head(['family', 'phase', 'games', 'rows', 'MAE', 'RMSE', 'Brier', 'log-loss', 'ECE', 'Brier ±σ', 'ECE ±σ', '50 % / 80 % range held']);
    for (const [fam, x] of Object.entries(F)) for (const [ph, a] of Object.entries(x.acc)) { const d = x.stab.sigma < 3 ? 3 : 2; row([lab(fam, sp), ph + (a.games < GATE ? ' (indicative)' : ''), a.games, a.items, f(a.mae, d), f(a.rmse, d), f(a.brier, 4), f(a.ll, 4), f(a.ece, 3), f(a.brierS, 4), f(a.eceS, 3), Number.isFinite(a.c80) ? `${pct(a.c50)} / ${pct(a.c80)}` : '—']); }
    console.log(`\nStability (σ: ${sigSrc}; the total and margin on the ${out.path})\n`);
    head(['family', 'games', 'σ', 'ε', 'swing, σ: mean (median / p90)', 'boomerang θ 0.25 / 0.5 / 0.75', 'raw flips', 'turns ≥ 0.25σ', 'chance turns ≥ 15 pts', 'a bench stint\'s move: chance pts · σ (stints)', 'own σ: swing · boomerang', 'shown flips: raw → Settled (run lag, last 5:00, p95)', 'first moment − prior: T / chance (max)', 'card ≠ Projections tab: moments (mean gap)']);
    for (const [fam, x] of Object.entries(F)) { const s = x.stab; row([lab(fam), s.games + (s.games < GATE ? ' (indicative)' : ''), inSig(sp, fam) ? 'each its own' : f(s.sigma, 2), s.eps == null ? '—' : f(s.eps, 3), `${f(s.swing, 2)} (${f(s.swingMed, 2)} / ${f(s.swingP90, 2)})`, `${pct(s.boom25)} / **${pct(s.boom50)}** / ${pct(s.boom75)}`, f(s.flips, 2), f(s.turns, 2), f(s.turnsP, 2), s.stints ? `${f(s.stintP, 1)} · ${f(s.stintT, 2)} (${s.stints})` : '—', Number.isFinite(s.swingOwn) ? `${f(s.swingOwn, 2)} · ${pct(s.boomOwn)}` : '—', s.shownFlips != null ? `${f(s.rawFlips, 1)} → ${f(s.shownFlips, 1)}${s.lag5 != null ? ` (${s.lag5} s)` : ''}` : '—', s.live0 ? `${f(s.live0.T, 3)} / ${f(s.live0.p, 3)}` : '—', s.tab ? `${pct(s.tab.share)} (${f(s.tab.mean, 3)})` : '—']); }
    continue;
  }
  files.slice(1).forEach((cf, ci) => {
    if ('page' in A) { if (out.page[sp]) onPage(sp, ci); } else { console.log(`\n### ${sp} — ${name(files[0])} → ${name(cf)}\n\nBase → candidate (Δ%) [90% of Δ, bootstrap over games]; * excludes zero; lower is better, but for the range held: 0.800 is honest\n`);
    const cell = (p, d) => (p ? `${f(p.base, d)} → ${f(p.cand, d)} (${dpc(p.dp)}) [${f(p.lo, d + 1)}, ${f(p.hi, d + 1)}]${p.lo > 0 || p.hi < 0 ? ' *' : ''}` : '—');
    head(['family', 'phase', 'games', ...ACC.map(x => x[1])]);
    for (const [fam, x] of Object.entries(F)) { const o = x.cands[ci]; if (!o || !o.n) continue; for (const [ph, r] of Object.entries(o.acc)) row([lab(fam), ph, r.ae ? r.ae.n + (r.ae.n < GATE ? ' (indicative)' : '') : 0, cell(r.ae, x.stab.sigma < 3 ? 3 : 2), cell(r.b, 4), cell(r.bS, 4), r.c80 ? cell(r.c80, 3).replace(' *', ' (moves)') : '—']); }
    console.log(''); head(['family', 'games', ...STAB.map(x => x[1]), 'shown flips', 'answers late by', ...STAB2.map(x => x[1])]);
    for (const [fam, x] of Object.entries(F)) { const o = x.cands[ci]; if (!o || !o.n) continue; const c2 = k => cell(o.stab[k], k.startsWith('boom') ? 3 : 2); row([lab(fam), o.n + (o.indicative ? ' (indicative)' : ''), ...STAB.map(([k]) => c2(k)), c2('shown') + (o.lag5 && o.lag5[0] != null ? ` · run lag p95 ${o.lag5[0]} → ${o.lag5[1]} s` : ''), o.late ? `${o.late.s} s [${o.late.lo}, ${o.late.hi}]` : '—', ...STAB2.map(([k]) => c2(k))]); } }
    console.log(''); head(['family', 'rule', 'games', 'verdict', 'better (excluding zero)', 'why not']);
    for (const [fam, x] of Object.entries(F)) { const o = x.cands[ci]; if (!o) continue; if (!o.n) { row([lab(fam), '—', 0, 'not comparable', '—', o.off ? `${o.off} rows with another line or prior — run the candidate with --priorFrom and --lines` : `the candidate prices none of it (${o.alone} moments in the base alone)`]); continue; } row([lab(fam), o.rule, o.n, `${o.verdict}${o.indicative && o.verdict !== 'UNCHANGED' ? ' (indicative: under 40 games)' : ''}`, o.better.join(', ') || '—', [...o.why, ...(o.off ? [`${o.off} rows left out: another line or prior`] : []), ...(o.alone && o.alone <= ALONE * (o.both + o.alone) ? [`${o.alone} moments priced in one arm only: left out`] : [])].join('; ') || '—']); }
  });
}
// what no table shows: a script that threw, a sport asked for with nothing priced
JS.forEach((J, i) => { const n = Object.values(J.exceptions || {}).reduce((a, x) => a + (+x || 0), 0); if (n) console.log(`\n${name(files[i])}: the script threw ${n} times (${Object.keys(J.exceptions).slice(0, 3).join('; ')})`); });
{ const none = JS.map((J, i) => ({ i, sp: [J.sport].flat().filter(Boolean).join(', '), n: [...ARMS[i].values()].reduce((a, F) => a + [...F.values()].reduce((b, L) => b + L.length, 0), 0), skipped: J.skipped })).filter(x => !x.n); if (none.length) { for (const x of none) console.error(`score3: ${files[x.i]}${x.sp ? ` (${x.sp})` : ''}: nothing priced, nothing scored${x.skipped && Object.keys(x.skipped).length ? ` — ${Object.entries(x.skipped).map(([k, v]) => `${k}: ${v}`).join('; ')}` : ''}`); process.exitCode = 4; } }
