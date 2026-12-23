#!/usr/bin/env node
// gate (1.75.0) — the release's verdict on the finished games nobody has scored yet, by part, and the scoreboard beside it. What it judges is
// fixed before the run (PARTS below, and the text frozen with it); it reads what run3.js priced and writes nothing but its own answer.
//   node tools/replay/gate.js <dir> [--cand=<name>] [--json=<file>]
//     <dir>  A_<sport>_base.json and A_<sport>_<name>.json — every final of the days, rebuilt from its plays (run3.js --set=hold --series);
//            B_base.json and B_<name>.json — the recorded nights (run3.js --rec=…), where the players' minutes are.
// THE RULE. A change ships when what whipsaws falls and accuracy doesn't regress. A PART is judged on a few cells named beforehand; phases are
// pooled for the verdict (a game counts Early, Mid and Late alike) and printed apart; leagues judged together are pooled, each number in its own
// league's σ. The game is the unit: Δ = new − 1.70.12 on the same games and the same moments, a 90 % interval from draws over games.
//   falls     at least one of a cell's measures falls by an interval that excludes zero (boomerang, swing; a player's bench stint);
//   regresses fewer than TAIL (2 in 100) of the draws say it isn't worse, AND the point is REGRESS of 1.70.12's own number or more (2 % of an
//             MAE, 5 % of a Brier). Both are asked: with a few dozen games the 90 % interval alone calls a harmless build worse in one of the
//             cells about every fourth time, a size alone calls noise a loss; a Brier over some eighty games is noisier than an MAE;
//   rises     (boomerang, swing, turns) the same test with RISE (5 %);
//   range     the margin's 80 % range: how often the final fell in it, at the half and after three quarters together, within COVER (8 points)
//             of 80 %: with ~80 games an honest range misses 75–85 % one time in seven, 72–88 % one in fifty;
//   late      the number answers later than 1.70.12's: the whole interval of measure.js's lagOf past LATE seconds of the game's clock.
// Under 40 paired games a cell is shown and decides nothing. A part with a FAIL comes out of the release (its `out` says what); one whose cells are
// all under 40 is NOT JUDGED here. Over 0.5 % of a cell's moments priced in one arm only is a FAIL: a build that prices nothing where it
// is worst isn't better. A judged cell that LEANS worse — its interval wholly above zero, or LEAN (2 %) of 1.70.12's number or more, and no
// regression — blocks nothing and is named first, before the verdict; then every single phase worse by its interval.
// Exit: 0 no part fails, and every part that must show a fall (or its range) was judged · 1 a part fails · 2 it can't be judged (a file missing,
// two copies of the script in one arm, other lines or priors, nothing priced) · 3 no part fails, but one that must show a fall was NOT JUDGED: it
// doesn't ship on this run, it waits for the confirmation (the last line names it; with a FAIL too the exit is 1 and the line says both).
'use strict';
const fs = require('fs'), path = require('path');
const { GATE, PHASES, HOOPS, REG_S, mean, read, itemsOf, sigmas, accuracy, stability, pathOf, rng, SEED, EPS_K, bothOf, lagSums, lagPaired, LATE, ALONE } = require('./measure');
const TAIL = 0.02, REGRESS = { ae: 0.02, b: 0.05 }, RISE = 0.05, COVER = 0.08, LEAN = 0.02, DRAWS = 2000, INPLAY = ['Early', 'Mid', 'Late'], Z80 = 1.2816;
const SPORTS = ['nba', 'wnba', 'ncaam', 'ncaaw', 'nhl', 'nfl', 'ncaaf', 'soccer'], PROS = ['nba', 'ncaam', 'ncaaw'], COLLEGE = ['ncaam', 'ncaaw'], OTHER = ['nhl', 'nfl', 'ncaaf', 'soccer'];
const NAME = { T: 'game total', M: 'margin', mT: 'scoring model\'s total', mM: 'scoring model\'s margin', 't:all': 'team stats', 'p:all': 'player props' }, WHAT = { ae: 'MAE', b: 'Brier', swing: 'swing', boom50: 'boomerang', turns: 'turns', stintP: 'a bench stint\'s move' };
/** The parts: tier, the leagues pooled, the cells, what comes out on a FAIL. falls: [families, measures] — one of the measures of one of the
 *  families must fall, none of them may rise; holds: [family, 'ae' | 'b']; late: families. */
const PARTS = [
  { id: 'model', name: 'the scoring model in play, on possessions', tier: 'A', sports: PROS, falls: [['mT', 'mM'], ['boom50', 'swing']], holds: [['mT', 'ae'], ['mM', 'ae']], late: ['mT', 'mM'], out: 'the in-play model\'s possession step (hoopsRest back to 1.70.12\'s HOOPS_SPLIT form)' },
  { id: 'college', name: 'college\'s learning step', tier: 'A', sports: COLLEGE, falls: [['M'], ['boom50', 'swing']], holds: [['T', 'ae'], ['M', 'ae']], late: ['T', 'M'], out: 'the refit (back to GL_LEARN\'s form)' },
  { id: 'spread', name: 'the margin\'s spread', tier: 'A', sports: PROS, range: true, holds: [['M', 'b']], out: 'the spread\'s factor (MAR_* at 1)' },
  { id: 'props', name: 'basketball\'s player props, by his own minutes', tier: 'B', sports: ['nba', 'wnba', 'ncaam', 'ncaaw'], falls: [['p:all'], ['stintP', 'boom50', 'swing']], rises: [['p:all', 'turns']], holds: [['p:all', 'ae'], ['p:all', 'b']], out: 'the players\' minutes for basketball' },
  { id: 'props A', name: 'the same props on rebuilt games (no minutes there: only no worse)', tier: 'A', sports: PROS, holds: [['p:all', 'ae'], ['p:all', 'b']], out: 'as the row above' },
  { id: 'other props', name: 'player props elsewhere', tier: 'A', sports: OTHER, holds: [['p:all', 'ae'], ['p:all', 'b']], out: 'the piece of the sport named' },
  { id: 'team stats', name: 'team stats, every sport', tier: 'A', sports: [...PROS, ...OTHER], holds: [['t:all', 'ae'], ['t:all', 'b']], out: 'the piece of the sport named' },
  { id: 'other scores', name: 'totals and margins elsewhere', tier: 'A', sports: OTHER, moved: true, holds: [['T', 'ae'], ['T', 'b'], ['M', 'ae'], ['M', 'b']], out: 'the piece of the sport named' },
];

// ---------------------------------------------------------------- two results → a game's own numbers in both arms
const CELLS = ['T', 'M', 'mT', 'mM'], PATHS = ['swing', 'boom50', 'turns', 'stintP'];
/** Two run3 results of one tier → Map(`sport|family` → { both, alone, off, G: Map(game → { ph: { Early: { ae, b } … }, ae, b, swing, boom50, turns,
 *  stintP, lag, cov }) }), every value [1.70.12, new]; T, M, mT, mM and every row in its own family's σ (the results' own: run3.js --sigma). */
function valuesOf(JB, JC) {
  const has = J => { const G = (J.games || []).filter(g => g.states && g.states.length && g.final); return G.length > 0 && G.every(g => pathOf(g, 'T')); }, ser = has(JB) && has(JC), IB = itemsOf(JB, { ser }), IC = itemsOf(JC, { ser }), sig = JB.sigma || sigmas(IB), epsG = JB.eps || {}, V = new Map();
  for (const sp of new Set([...IB.keys(), ...IC.keys()])) {
    const FB = IB.get(sp) || new Map(), FC = IC.get(sp) || new Map();
    for (const fam of new Set([...FB.keys(), ...FC.keys()])) {
      const sg = (sig[sp] || {})[fam], key = CELLS.includes(fam) ? fam : `${fam[0]}:all`, id = `${sp}|${key}`; if (!V.has(id)) V.set(id, { sp, fam: key, sg: CELLS.includes(fam) ? sg : 1, both: 0, alone: 0, off: 0, no: {}, items: new Map() }); const v = V.get(id);
      const B = FB.get(fam) || [], C = new Map((FC.get(fam) || []).map(x => [x.id, x])), e = epsG[sp] && typeof epsG[sp] === 'object' ? epsG[sp] : epsG, ep = e[fam.replace(/^m(?=[TM]$)/, '')] > 0 && CELLS.includes(fam) ? e[fam.replace(/^m(?=[TM]$)/, '')] : EPS_K * sg;
      for (const x of B) { const y = C.get(x.id); if (!y) { v.alone += x.m.length; continue; } C.delete(x.id); if ((x.Ls ?? x.L) !== (y.Ls ?? y.L) || x.mu !== y.mu) { v.off++; continue; } if (!(sg > 0)) { v.no[fam] = (v.no[fam] || 0) + 1; continue; } // (no: a kind of number the tuning games had none of — no spread of its own to be scored in: left out of both arms, and said)
        const [p, r, alone, both] = bothOf(x, y); v.alone += alone; v.both += both; if (!both) continue; if (!v.items.has(x.g)) v.items.set(x.g, []); v.items.get(x.g).push(two(p, r, sg, ep, key)); }
      for (const y of C.values()) v.alone += y.m.length;
    }
  }
  for (const v of V.values()) { v.G = new Map([...v.items].map(([g, L]) => [g, gameOf(L)])); }
  return V;
}
/** One number in both arms → its values, [1.70.12, new] each. */
function two(p, r, sg, ep, fam) {
  const A = [accuracy(p, sg), accuracy(r, sg)], S = [stability(p, sg, ep), stability(r, sg, ep)], o = { ph: {} };
  for (const ph of PHASES) if (A[0][ph] && A[1][ph]) o.ph[ph] = { ae: [A[0][ph].ae, A[1][ph].ae], b: [A[0][ph].b, A[1][ph].b] };
  for (const k of PATHS) if (Number.isFinite(S[0][k]) && Number.isFinite(S[1][k])) o[k] = [S[0][k], S[1][k]];
  if (CELLS.includes(fam)) { const s = lagSums(p, r, sg); if (s) o.lag = s; }
  if (fam === 'M') o.cov = [0.5, 0.75].map(f => coverAt(p, r, f)).filter(Boolean);
  return o;
}
/** Whether the final margin fell in each arm's 80 % range, at the first minute at or past a share f of the game → [1.70.12, new] or null. */
function coverAt(p, r, f) { const R = new Map(r.m.map(x => [x.i, x])), x = p.m.find(q => q.grid && q.f >= f && q.f < Math.min(1, f + 0.05) && q.s > 0 && R.get(q.i) && R.get(q.i).s > 0); return x ? [[p, x], [r, R.get(x.i)]].map(([z, q]) => (Math.abs(q.T - z.fin) <= Z80 * q.s ? 1 : 0)) : null; }
/** A game's rows of one kind → the game's own values (each row counts once), and its verdict number: Early, Mid and Late weighed alike. */
function gameOf(L) {
  const avg = get => { const X = L.map(get).filter(x => x && Number.isFinite(x[0]) && Number.isFinite(x[1])); return X.length ? [mean(X.map(x => x[0])), mean(X.map(x => x[1]))] : null; }, o = { n: L.length, ph: {} };
  for (const ph of PHASES) { const a = avg(x => x.ph[ph] && x.ph[ph].ae), b = avg(x => x.ph[ph] && x.ph[ph].b); if (a || b) o.ph[ph] = { ae: a, b }; }
  for (const k of ['ae', 'b']) { const X = INPLAY.map(ph => o.ph[ph] && o.ph[ph][k]).filter(Boolean); o[k] = X.length ? [mean(X.map(x => x[0])), mean(X.map(x => x[1]))] : null; }
  for (const k of PATHS) o[k] = avg(x => x[k]); if (L.length === 1) { o.lag = L[0].lag || null; o.cov = L[0].cov || []; }
  return o;
}

// ---------------------------------------------------------------- the tests
/** Pairs [1.70.12, new] a game → { n, base, cand, d, lo, hi }: Δ and its 90 % interval over games. */
function pairs(P, draws = DRAWS, tail = TAIL) {
  const n = P.length; if (!n) return null; const d = Float64Array.from(P, x => x[1] - x[0]), R = rng(SEED), bs = new Float64Array(draws), b = mean(P.map(x => x[0])), md = d.reduce((a, x) => a + x, 0) / n;
  if (d.every(x => x === 0)) return { n, base: b, cand: b, d: 0, lo: 0, hi: 0, sure: 0 };
  for (let t = 0; t < draws; t++) { let s = 0; for (let i = 0; i < n; i++) s += d[Math.floor(R() * n)]; bs[t] = s / n; } bs.sort();
  return { n, base: b, cand: b + md, d: md, lo: bs[Math.floor(0.05 * draws)], hi: bs[Math.floor(0.95 * draws) - 1], sure: bs[Math.floor(tail * draws)] };
}
const gamesOf = (V, sports, fam) => sports.flatMap(sp => { const v = V.get(`${sp}|${fam}`); return v ? [...v.G].map(([g, x]) => ({ sp, g, x })) : []; });
const cell = (V, sports, fam, k, draws, tail) => pairs(gamesOf(V, sports, fam).map(q => (/^(Early|Mid|Late|Pre) /.test(k) ? (z => z && z[k.split(' ')[1]])(q.x.ph[k.split(' ')[0]]) : q.x[k])).filter(Boolean), draws, tail);
const regress = (p, size) => !!p && p.sure > 0 && p.d >= size * p.base, falls = p => !!p && p.hi < 0;
/** A part's verdict over its tier's values → { id, verdict: PASS | FAIL | NOT JUDGED | UNCHANGED, cells: [{ what, p, ok, small, say }], why }. */
function judgePart(part, V, { draws = DRAWS, sizes = {} } = {}) {
  const REG = { ae: sizes.regress ?? REGRESS.ae, b: sizes.brier ?? REGRESS.b }, RI = sizes.rise ?? RISE, CV = sizes.cover ?? COVER, LT = sizes.late ?? LATE, TL = sizes.tail ?? TAIL, cells = [], why = [], small = p => !p || p.n < GATE;
  const sp = fam => (part.moved ? part.sports.filter(s => gamesOf(V, [s], fam).some(q => (q.x.ae && q.x.ae[0] !== q.x.ae[1]) || (q.x.b && q.x.b[0] !== q.x.b[1]))) : part.sports), add = (what, p, ok, say = '') => { cells.push({ what, p, ok, small: small(p), say }); return ok; };
  if (part.falls) { const [fams, ks] = part.falls, L = fams.flatMap(f => ks.map(k => [f, k, cell(V, sp(f), f, k, draws, TL)])).filter(x => x[2]), any = L.some(x => !small(x[2]) && falls(x[2])); for (const [f, k, p] of L) add(`${NAME[f]}: ${WHAT[k]} falls`, p, falls(p) ? true : regress(p, RI) ? false : null, 'one of these');
    if (L.length && L.some(x => !small(x[2]))) { if (!any) why.push(`nothing that whipsaws falls (${fams.map(f => NAME[f]).join(', ')})`); for (const [f, k, p] of L) if (!small(p) && regress(p, RI)) why.push(`${NAME[f]}'s ${WHAT[k]} rises`); } }
  for (const [f, k] of part.rises || []) { const p = cell(V, sp(f), f, k, draws, TL), up = regress(p, RI); if (p) { add(`${NAME[f]}: ${WHAT[k]} no higher`, p, !up); if (up && !small(p)) why.push(`${NAME[f]}'s ${WHAT[k]} rise`); } }
  if (part.range) { const P = gamesOf(V, sp('M'), 'M').filter(q => q.x.cov && q.x.cov.length).map(q => [mean(q.x.cov.map(c => c[0])), mean(q.x.cov.map(c => c[1]))]), p = pairs(P, draws), ok = !!p && Math.abs(p.cand - 0.8) <= CV + 1e-9; if (p) { add('margin: the 80 % range holds', p, ok, `${(100 * (0.8 - CV)).toFixed(0)}–${(100 * (0.8 + CV)).toFixed(0)} %`); if (!ok && !small(p)) why.push(`the 80 % range holds ${(100 * p.cand).toFixed(0)} %`); } }
  for (const [f, k] of part.holds || []) { const S = sp(f), p = cell(V, S, f, k, draws, TL); if (!p) continue; const bad = regress(p, REG[k]); add(`${NAME[f]}: ${WHAT[k]} no worse`, p, !bad); if (bad && !small(p)) { const pull = S.map(s => [s, cell(V, [s], f, k, 50)]).filter(x => x[1]).map(([s, x]) => [s, x.d * x.n]).sort((a, b) => b[1] - a[1])[0]; why.push(`${NAME[f]}'s ${WHAT[k]} regresses ${(100 * p.d / p.base).toFixed(1)} %${S.length > 1 && pull ? ` (most of it ${pull[0]})` : ''}`); } }
  for (const f of part.late || []) { const p = lagPaired(gamesOf(V, sp(f), f).map(q => q.x.lag), 60, Math.min(draws, 400)); if (p) { const bad = p.lo > LT; add(`${NAME[f]}: answers no later`, { ...p, d: p.s, late: true }, !bad); if (bad && !small(p)) why.push(`${NAME[f]} answers ${p.s} s late`); } }
  for (const f of new Set([...(part.falls ? part.falls[0] : []), ...(part.holds || []).map(x => x[0])])) { let both = 0, alone = 0; for (const s of part.sports) { const v = V.get(`${s}|${f}`); if (v) { both += v.both; alone += v.alone; } } if (alone > ALONE * (both + alone)) why.push(`${alone} of ${both + alone} of ${NAME[f]}'s moments priced in one arm only`); }
  const judged = cells.filter(c => !c.small), whole = !(part.falls && !judged.some(c => c.say === 'one of these')) && !(part.range && !judged.some(c => c.what.includes('80 %'))), moved = cells.some(c => (c.p.late ? c.p.s : c.p.d) !== 0);
  return { id: part.id, name: part.name, tier: part.tier, out: part.out, must: !!(part.falls || part.range) /* (it ships only on what it shows: one not judged waits) */, cells, why, verdict: !cells.length ? 'NOTHING PRICED' : why.length ? 'FAIL' : !judged.length || !whole ? 'NOT JUDGED' : !moved ? 'UNCHANGED' : 'PASS' };
}
const judge = (T, o) => PARTS.map(p => judgePart(p, T[p.tier] || new Map(), o));
/** The judged cells that lean worse without being a regression → [{ part, id, what, p, by }]: the 90 % interval wholly above zero, or LEAN of
 *  1.70.12's own number or more; an answer that comes later, by its interval alone; the 80 % range, LEAN or more farther from 80 % than it was. */
const leansOf = V => V.flatMap(P => P.cells.filter(c => c.p && !c.small && c.ok !== false).map(c => {
  const p = c.p, what = c.what.replace(/ (?:no worse|no higher|falls|holds)$|: answers no later$/, ''), range = c.what.includes('80 %'), off = x => Math.abs(x - 0.8), rel = p.late ? 0 : range ? (off(p.cand) - off(p.base)) / p.base : p.base > 0 ? p.d / p.base : p.d > 0 ? Infinity : 0;
  return !(rel >= LEAN - 1e-12 || (!range && p.lo > 0)) ? null : { part: P.name, id: P.id, what, p, by: p.late ? 'late' : range ? 'range' : 'cell', rel };
}).filter(Boolean));
/** The parts that must show a fall (or a range) and weren't judged here: they wait for the confirmation. */
const waitsOf = V => V.filter(p => p.must && /^NOT/.test(p.verdict));
module.exports = { LEAN, leansOf, waitsOf, PARTS, SPORTS, PROS, COLLEGE, OTHER, NAME, WHAT, REGRESS, RISE, COVER, valuesOf, gameOf, pairs, cell, gamesOf, regress, falls, judgePart, judge };

// ---------------------------------------------------------------- the command
if (require.main === module) try { main(process.argv.slice(2)); } catch (e) { console.error(`gate: stopped before a verdict — ${e && e.stack || e}`); process.exitCode = 2; } // (a crash, a half-written result: never read as "a part fails")
function main(argv) {
  const A = Object.fromEntries(argv.filter(a => a.startsWith('--')).map(a => { const m = /^--([^=]+)=?([\s\S]*)$/.exec(a); return [m[1], m[2]]; })), dir = argv.find(a => !a.startsWith('--')), stop = m => { console.error(`gate: ${m}`); process.exit(2); };
  if (!dir || !fs.existsSync(dir)) stop('usage: node tools/replay/gate.js <dir> [--cand=<name>] [--json=<file>]   (the dir with A_<sport>_base.json, A_<sport>_<name>.json, B_base.json, B_<name>.json)');
  const F = fs.readdirSync(dir).map(f => /^(?:A_([a-z]+)|(B))_([^.]+)\.json$/.exec(f)).filter(Boolean).map(m => ({ f: m[0], tier: m[2] ? 'B' : 'A', sp: m[1] || null, arm: m[3] })), arms = [...new Set(F.map(x => x.arm).filter(x => x !== 'base'))], cand = A.cand || (arms.length === 1 ? arms[0] : null);
  if (!cand) stop(arms.length ? `which candidate? --cand=${arms.join(' | ')}` : `no candidate's results in ${dir}`);
  const of = (tier, sp, arm) => F.find(x => x.tier === tier && x.sp === sp && x.arm === arm), T = { A: new Map(), B: new Map() }, copies = { base: new Map(), [cand]: new Map() }, bad = [], empty = [], count = [], threw = [], plain = [];
  for (const b of F.filter(x => x.arm === 'base')) {
    const c = of(b.tier, b.sp, cand), nm = b.tier === 'B' ? 'the recorded nights' : b.sp; if (!c) { bad.push(`${nm}: no result of ${cand}`); continue; }
    const JB = read(path.join(dir, b.f)), JC = read(path.join(dir, c.f)); for (const [k, J] of [['base', JB], [cand, JC]]) { if (J.md5) copies[k].set(J.md5, [...(copies[k].get(J.md5) || []), nm]); const n = Object.values(J.exceptions || {}).reduce((a, x) => a + (+x || 0), 0); if (n) threw.push(`${nm}, ${k === 'base' ? '1.70.12' : cand}: the script threw ${n} times`); }
    if ((JB.priorAs || 'margin') !== (JC.priorAs || 'margin')) bad.push(`${nm}: the two arms were priced with different priors`);
    const V = valuesOf(JB, JC), priced = [...V.values()].filter(v => v.G.size); if (!priced.length) { const sk = Object.entries(JB.skipped || {}).map(([k, v]) => `${k}: ${v}`).join('; '); empty.push(`${nm}: nothing priced${sk ? ` (${sk})` : ''}`); continue; }
    const off = [...V.values()].reduce((a, v) => a + v.off, 0); if (off) bad.push(`${nm}: ${off} numbers with another line or prior — run the candidate with --priorFrom and --lines`);
    for (const v of V.values()) for (const [f, n] of Object.entries(v.no)) (CELLS.includes(f) ? bad : plain).push(`${nm}: ${v.sp}'s ${NAME[f] || f} (${n} numbers) not scored — no spread of it in the results' sigma`);
    for (const [k, v] of V) T[b.tier].set(k, v); count.push(`${nm} ${b.tier === 'B' ? [...new Set(priced.map(v => v.sp))].map(s => `${s} ${Math.max(...priced.filter(v => v.sp === s).map(v => v.G.size))}`).join(', ') : Math.max(...priced.map(v => v.G.size))}`);
  }
  for (const [k, m] of Object.entries(copies)) if (m.size > 1) bad.push(`${k === 'base' ? '1.70.12' : cand}: results of ${m.size} copies of the script (${[...m].map(([x, L]) => `${x.slice(0, 8)}: ${L.join(', ')}`).join(' · ')})`);
  if (!T.A.size && !T.B.size) bad.push('nothing priced in any sport');
  const md = k => [...copies[k].keys()][0] || 'not in the results', pc = v => `${v >= 0 ? '+' : ''}${(100 * v).toFixed(1)} %`, num = (v, sg) => (Number.isFinite(v) ? (sg > 3 ? v.toFixed(2) : v.toFixed(3)) : '—'), row = c => console.log(`| ${c.join(' | ')} |`), head = c => { row(c); console.log(`|${c.map(() => '---').join('|')}|`); };
  console.log(`# The gate: 1.70.12 (${md('base')}) → ${cand} (${md(cand)})\n\nGames scored: ${count.join(' · ') || 'none'}.`); for (const x of [...empty, ...threw, ...plain]) console.log(`- ${x}`);
  if (bad.length) { for (const x of bad) console.log(`- CAN'T BE JUDGED — ${x}`); console.error(`gate: ${bad.join('; ')}`); if (A.json) fs.writeFileSync(A.json, JSON.stringify({ cand, bad, empty }, null, 1)); process.exitCode = 2; return; }
  const V = judge(T), board = [], named = [];
  for (const [tier, m] of Object.entries(T)) for (const sp of SPORTS) for (const fam of ['T', 'M', 'mT', 'mM', 't:all', 'p:all']) { const v = m.get(`${sp}|${fam}`); if (!v || !v.G.size) continue;
    for (const ph of INPLAY) { const c = Object.fromEntries(['ae', 'b'].map(k => [k, cell(m, [sp], fam, `${ph} ${k}`)])); if (!c.ae && !c.b) continue; board.push({ tier, sp, fam, ph, sg: v.sg, ...c }); for (const k of ['ae', 'b']) if (c[k] && c[k].lo > 0) named.push(`${sp} ${NAME[fam]}${tier === 'B' ? ' (recorded)' : ''}, ${ph}: ${WHAT[k]} ${num(c[k].base * (k === 'ae' ? v.sg : 1), v.sg)} → ${num(c[k].cand * (k === 'ae' ? v.sg : 1), v.sg)} (${pc(c[k].d / c[k].base)}, ${c[k].n} games${c[k].n < GATE ? ', indicative' : ''})`); }
    board.push({ tier, sp, fam, path: Object.fromEntries(['boom50', 'swing', 'turns', 'stintP'].map(k => [k, cell(m, [sp], fam, k)])) }); }
  named.sort((a, b) => /indicative/.test(a) - /indicative/.test(b)); // (the ones of 40 games or more first)
  const leans = leansOf(V), side = v => `${(100 * Math.abs(v)).toFixed(1)} % ${v > 0 ? 'worse' : 'better'}`, leanTxt = ({ part, what, p, by, rel }) => `${what} (${part}): ${by === 'late' ? `answers ${p.s} s of game clock later (90 % interval ${p.lo} … ${p.hi} s; it fails once the whole interval is past ${LATE} s)` : by === 'range' ? `holds ${(100 * p.cand).toFixed(0)} % where 1.70.12's held ${(100 * p.base).toFixed(0)} %, farther from 80 %` : `${num(p.base)} → ${num(p.cand)}, ${Number.isFinite(rel) ? side(rel) : 'worse, from nothing'}${p.base > 0 ? ` (90 % interval ${side(p.lo / p.base)} … ${side(p.hi / p.base)})` : ''}${p.lo > 0 ? '' : ', could be chance'}`}, ${p.n} games`;
  console.log(`\n## Leaning worse: name these to the owner before the release (judged cells, none a regression; a pass doesn't say nothing got worse)\n${leans.length ? leans.map(x => `- ${leanTxt(x)}`).join('\n') : '- none'}`);
  console.log(`\n## Worse by its interval in one phase (blocks nothing by itself)\n${named.length ? named.map(x => `- ${x}`).join('\n') : '- none'}`);
  console.log('\n## The verdict, by part\n'); head(['part', 'verdict', 'why', 'a FAIL takes out']); for (const p of V) row([p.name, `**${p.verdict}**`, p.why.join('; ') || '—', p.out]);
  console.log('\n## Its cells (phases pooled; 90 % interval of Δ, in % of 1.70.12\'s)\n'); head(['part', 'cell', 'games', '1.70.12 → new', 'Δ', 'interval', '']);
  for (const p of V) for (const c of p.cells) row([p.id, c.what, c.p.n + (c.small ? ' (shown only)' : ''), ...(c.p.late ? ['—', `${c.p.s} s`, `${c.p.lo} … ${c.p.hi} s`] : [`${num(c.p.base)} → ${num(c.p.cand)}${c.say && c.say !== 'one of these' ? ` (asked ${c.say})` : ''}`, pc(c.p.d / c.p.base), `${pc(c.p.lo / c.p.base)} … ${pc(c.p.hi / c.p.base)}`]), c.ok === null ? 'no fall' : c.ok ? 'ok' : 'NO']);
  const cov = PROS.concat('wnba').flatMap(sp => [0, 1].map(i => { const P = gamesOf(T.A, [sp], 'M').filter(q => q.x.cov && q.x.cov.length === 2).map(q => q.x.cov[i]); return P.length ? `${sp} ${i ? 'after three' : 'at the half'} ${P.length}: ${(100 * mean(P.map(x => x[0]))).toFixed(0)} → ${(100 * mean(P.map(x => x[1]))).toFixed(0)} %` : null; })).filter(Boolean); if (cov.length) console.log(`\nThe margin's 80 % range held, a league and a moment: ${cov.join(' · ')}.`);
  console.log('\n## The scoreboard, 1.70.12 → new (* the 90 % interval excludes zero; under 40 games: indicative; props and team stats in their own spreads)\n'); head(['sport', 'number', 'phase', 'games', 'MAE', 'Brier', 'boomerang', 'swing, σ']);
  const cl = (p, sg = 1) => (p ? `${num(p.base * sg, sg)} → ${num(p.cand * sg, sg)} (${pc(p.base ? p.d / p.base : 0)})${p.lo > 0 || p.hi < 0 ? ' *' : ''}` : '—'), key = x => `${x.tier}|${x.sp}|${x.fam}`, shares = p => (p ? `${(100 * p.base).toFixed(0)} → ${(100 * p.cand).toFixed(0)} %${p.lo > 0 || p.hi < 0 ? ' *' : ''}` : '—');
  for (const x of board.filter(x => x.ph)) { const p = board.find(y => y.path && key(y) === key(x)).path, first = board.find(y => y.ph && key(y) === key(x)) === x; row([x.sp + (x.tier === 'B' ? ' (recorded)' : ''), NAME[x.fam], x.ph, (x.ae || x.b).n, cl(x.ae, x.sg), cl(x.b), first ? shares(p.boom50) : '', first ? cl(p.swing) : '']); }
  if (A.json) fs.writeFileSync(A.json, JSON.stringify({ cand, md5: { base: md('base'), cand: md(cand) }, sizes: { TAIL, REGRESS, RISE, COVER, LATE, ALONE, GATE }, count, empty, leans, named, waits: waitsOf(V).map(p => p.id), parts: V, board }, null, 1));
  const fail = V.filter(p => p.verdict === 'FAIL'), waits = waitsOf(V), rest = V.filter(p => /^NOT/.test(p.verdict) && !waits.includes(p)), names = L => L.map(p => p.name).join('; ');
  console.log(`\n${fail.length ? `FAIL: ${names(fail)}.` : 'No part fails.'}${rest.length ? ` Not judged here (under ${GATE} games): ${names(rest)}.` : ''}${waits.length ? ` NOT JUDGED here, and must show a fall — so not shipped on this run, it waits for the confirmation: ${names(waits)}.` : ''}`);
  if (empty.length) console.error(`gate: ${empty.join('; ')}`); process.exitCode = fail.length ? 1 : empty.length ? 2 : waits.length ? 3 : 0; // (a sport asked for and not priced is never a clean pass; nor is a part that had to show something and couldn't)
}
