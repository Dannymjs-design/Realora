// 1.30 — same-game combos, the model (unit "sgp model"): the random streams, the simulation's invariants on five fixtures (BOS @ DAL in
// the NBA, FUL @ TOT in soccer, an NHL, an NFL and an MLB game), its score layer against exact prices (tests/_sgp_oracle.js), every compiled
// leg's own price against the tracker's (supportOf) pre-game and at 75 / 40 / 10% left, the structure (scorers, saves, composites, the
// one-sided basketball game) and the speed of a build.
//   node tests/v132_sgp_model_unit.js            (SGP_DEBUG=1 prints every leg's two prices)
const fs = require('fs'), path = require('path');
const { load, check, done } = require('./_script');
const O = require('./_sgp_oracle');
const DEBUG = !!process.env.SGP_DEBUG;
const SRC = fs.readFileSync(path.join(__dirname, '..', 'real-predictor.user.js'), 'utf8');

const NAMES = ['sgpBuild', 'sgpSim', 'sgpSimFor', 'sgpVar', 'sgpLeg', 'sgpCombo', 'sgpJoint', 'sgpBits', 'sgpPrice', 'sgpPrep', 'sgpRow', 'sgpRefOf', 'sgpKalTxt', 'sgpLinksUsed',
  'sgpSuggest', 'sgpTie', 'sgpScore', 'sgpPlayers', 'sgpCanon', 'sgpLines', 'cyrb53', 'mulberry32', 'normInv', 'boxMuller', 'poisInv', 'gammaDraw', 'binomInv', 'quickThreshold', 'popcount32',
  'zOf', 'goalCurve', 'SGP_N', 'SGP_W', 'SGP_KGRID', 'SGP_AGREE', 'SGP_MV', 'SGP_PRIOR', 'supportOf', 'trackPick', 'tagBets', 'genLines', 'genPred', 'cur', 'fracLeftRaw', 'liveBase', 'sorted', 'xiGame', 'xiProb'];
const STORE = () => ({ settings: { minConf: 60, learn: true } });
const S = load(NAMES, STORE());
const N = S.SGP_N, T = 60;

const { FX, IDS, PER_MIN, moment, lend, build, sv, tp, ts, pp } = require('./_sgp_fx')(S, T); // (the fixtures: five games — tests/_sgp_fx.js)

/** Every line of a reading that sgpLeg compiles, with its simulated price and the tracker's. */
function legsOf(X, m, b) {
  const sim = X.sgpSim({ ...m.rec, gen: b.gen, at: b.saved.at, label: b.saved.label }, b.out.prep), rows = [];
  const lists = [[m.pred.team_picks, false, 'T'], [m.pred.player_props, true, 'P'], [b.gen?.team || [], false, 'gT'], [b.gen?.props || [], true, 'gP']];
  for (const [L, isProp, pre] of lists) L.forEach((t, i) => {
    if (pre === 'gP' && /\+/.test(String(t.market || ''))) return; // (1.38: the panel's own combined lines — Reb + Ast, H + R + RBI — are no combo legs: sgpLines leaves them out)
    for (const alt of [false, true]) {
      if (alt && !(isProp ? t.alt_line : t.alt_pick)) continue;
      const row = alt ? { ...t, promoted: true } : t, leg = X.sgpLeg(row, isProp, sim.rec, { P: sim.P, parts: b.out.prep.parts });
      if (!leg) continue;
      const x = X.sgpVar(sim, leg.v); if (!x) continue;
      let st = null; try { st = X.trackPick(row, isProp, m.rec, m.game, m.box); } catch { st = null; }
      if (st?.done) continue;
      let sup = b.support(t, isProp, alt); if (sup == null) continue;
      // (1.38: a prop is held to the plain count — the build's guard does the same; propChance's generous +0.69 for a whole-number Over is
      // the cards' own reading, never the simulation's)
      if (isProp && X.supportOf) { const q = X.supportOf(t, true, alt, m.rec, m.game, m.box, true); if (q != null) sup = q; } // (1.70.1 (n): the moment, as the build's guard passes it — an NHL goalie's goals against is the tracker's there)
      rows.push({ ref: `${pre}${i + 1}${alt ? 'A' : ''}`, row, isProp, leg, sim: X.sgpPrice(x, leg, m.sport) * 100, sup: +sup, txt: `${isProp ? `${t.player} ${t.market} ${alt ? t.alt_line : `${t.pick} ${t.line}`}` : `${t.market}: ${alt ? t.alt_pick : t.pick}`}` });
    }
  });
  return { sim, rows };
}

(async () => {
  // ── 1. the random streams ─────────────────────────────────────────────────────────────────────────────────────────────────────────
  {
    const r1 = S.mulberry32(S.cyrb53('seg:0', 12345)), r2 = S.mulberry32(S.cyrb53('seg:0', 12345)), a = Array.from({ length: 1000 }, () => r1()), b = Array.from({ length: 1000 }, () => r2());
    check('mulberry32 / cyrb53: one name and seed give the same stream twice', a.every((x, i) => x === b[i]) && a.every(x => x > 0 && x < 1));
    const r3 = S.mulberry32(S.cyrb53('seg:1', 12345)), c = Array.from({ length: 1000 }, () => r3());
    check('…and another name another stream', c.some((x, i) => x !== a[i]));
    const mean = a.reduce((x, y) => x + y, 0) / a.length;
    check('…uniform on (0, 1): mean ≈ 0.5', Math.abs(mean - 0.5) < 0.03, mean.toFixed(4));
    let mx = 0; for (let i = 0; i < 200; i++) { const p = 0.005 + (0.99 * i) / 199; mx = Math.max(mx, Math.abs(S.normInv(p) - S.zOf(p))); }
    check('normInv within 1e-6 of zOf at 200 points from 0.005 to 0.995', mx < 1e-6, mx);
    const rr = S.mulberry32(9); let s = 0, q = 0; for (let i = 0; i < 20000; i++) { const z = S.boxMuller(rr)[0]; s += z; q += z * z; }
    check('boxMuller: mean 0, variance 1', Math.abs(s / 20000) < 0.03 && Math.abs(q / 20000 - 1) < 0.04, [s / 20000, q / 20000]);
    const pi = S.poisInv(2.5, 0.5), bi = S.binomInv(10, 0.3, 0.5);
    check('poisInv / binomInv invert the CDF (median of Poisson 2.5 is 2, of Bin(10, .3) is 3) with a place inside the step', pi.x === 2 && pi.near > 0 && pi.near < 1 && bi.x === 3, [pi, bi]);
    const rg = S.mulberry32(3); let gm = 0; for (let i = 0; i < 20000; i++) gm += S.gammaDraw(0.7, 2, rg);
    check('gammaDraw: shape 0.7 scale 2 has mean 1.4', Math.abs(gm / 20000 - 1.4) < 0.05, gm / 20000);
    const arr = Float64Array.from({ length: 1000 }, (_, i) => (i * 7919) % 1000);
    check('quickThreshold: the k-th largest', S.quickThreshold(arr, 1) === 999 && S.quickThreshold(arr, 10) === 990 && S.quickThreshold(arr, 1000) === 0);
    check('popcount32', S.popcount32(0) === 0 && S.popcount32(0xffffffff) === 32 && S.popcount32(0x80000001) === 2);
  }

  // ── 2. invariants on the five fixtures ────────────────────────────────────────────────────────────────────────────────────────────
  const built = {};
  for (const sport of Object.keys(FX)) {
    const m = moment(FX[sport]()), b = build(S, m), out = b.out;
    built[sport] = { m, b };
    check(`${sport}: a reading's combos are made (lines ≥ 2, suggestions, nothing dropped by the guard)`, out.ok.length >= 2 && out.list.length >= 1 && out.drop.guard === 0 && out.prep && out.n === N, { ok: out.ok.length, list: out.list.length, drop: out.drop });
    if (DEBUG) console.log(sport, JSON.stringify(out.drop), out.ok.join(' '));
    const sim = S.sgpSimFor(b.saved);
    check(`${sport}: sgpSimFor holds every ok line as a leg at its frozen chance`, !!sim && out.ok.every(r => sim.legs.get(r)?.c === out.leg[r].c), out.ok.filter(r => sim?.legs.get(r)?.c !== out.leg[r].c));
    // one leg = c within 1/N
    const one = out.ok.map(r => ({ r, x: S.sgpCombo(sim, [r]) }));
    check(`${sport}: a one-leg combo is its card's chance (within 1/N)`, one.every(({ r, x }) => Math.abs(x.p - out.leg[r].c / 100) <= 1 / N), one.filter(({ r, x }) => Math.abs(x.p - out.leg[r].c / 100) > 1 / N).map(({ r }) => r));
    // adding a leg never raises it; Fréchet; order
    const rnd = S.mulberry32(77); let bad = [], fre = [], ord = [];
    for (let k = 0; k < 120; k++) {
      const pick = [...out.ok].sort(() => rnd() - 0.5).slice(0, 2 + Math.floor(rnd() * 3));
      const xs = pick.map((_, i) => S.sgpCombo(sim, pick.slice(0, i + 1)).p);
      if (xs.some((x, i) => i && x > xs[i - 1] + 1e-12)) bad.push(pick.join('+'));
      const cs = pick.map(r => out.leg[r].c / 100), lo = Math.max(0, cs.reduce((x, y) => x + y, 0) - (cs.length - 1)), hi = Math.min(...cs), p = xs[xs.length - 1];
      if (p < lo - pick.length / N || p > hi + pick.length / N) fre.push(pick.join('+'));
      const rev = S.sgpCombo(sim, [...pick].reverse());
      if (rev.p !== p || rev.c !== S.sgpCombo(sim, pick).c) ord.push(pick.join('+'));
    }
    check(`${sport}: adding a leg never raises the chance (120 random combos)`, !bad.length, bad.slice(0, 3));
    check(`${sport}: the Fréchet bounds hold (max(0, Σc − (n − 1)) ≤ together ≤ min c)`, !fre.length, fre.slice(0, 3));
    check(`${sport}: leg order doesn't matter`, !ord.length, ord.slice(0, 3));
    // nested lines on one variable: together = the smaller
    const byVar = new Map(); for (const r of out.ok) { const l = sim.legs.get(r); const k = `${l.v}|${l.dir}`; if (!byVar.has(k)) byVar.set(k, []); byVar.get(k).push(r); }
    const nest = [...byVar.values()].filter(x => x.length >= 2);
    const nestBad = nest.filter(([x, y]) => { const lx = sim.legs.get(x), ly = sim.legs.get(y), stricter = lx.dir * lx.L > ly.dir * ly.L ? x : y, other = stricter === x ? y : x; if (out.leg[stricter].c > out.leg[other].c) return false; const p = S.sgpCombo(sim, [x, y]).p; return Math.abs(p - Math.min(out.leg[x].c, out.leg[y].c) / 100) > 1 / N; });
    check(`${sport}: two lines on one variable, in order: together = the smaller (${nest.length} pairs)`, !nestBad.length, nestBad);
  }
  { // nested by construction: the moneyline and a −4.5 on the same side (BOS @ DAL) — the spread's c
    const { m, b } = built.nba, sim = S.sgpSimFor(b.saved);
    const ml = S.sgpLeg(m.pred.team_picks[0], false, sim.rec, { P: sim.P, parts: b.out.prep.parts }), sp = S.sgpLeg(m.pred.team_picks[1], false, sim.rec, { P: sim.P, parts: b.out.prep.parts });
    sim.legs.set('xML', { ...ml, c: 68 }); sim.legs.set('xSP', { ...sp, c: 62 });
    const x = S.sgpCombo(sim, ['xML', 'xSP']);
    check('BOS moneyline (68%) + BOS −4.5 (62%): together is the spread\'s 62% — one variable, the −4.5 inside the win', x.c === 62 && Math.abs(x.p - 0.62) <= 1 / N && ml.v === sp.v, [x.c, ml.v, sp.v]);
    const soc = built.soccer, ss = S.sgpSimFor(soc.b.saved), dc = S.sgpLeg(soc.m.pred.team_picks[0], false, ss.rec, { P: ss.P, parts: soc.b.out.prep.parts });
    check('soccer: "FUL or Draw" is a leg on the margin (dir +1, line −0.5)', dc && dc.v === 'sc:mar:game' && dc.dir === 1 && dc.L === -0.5, dc);
  }
  { // two loads give identical numbers; an unrelated variable leaves a combo unchanged
    const S2 = load(NAMES, STORE());
    let same = true, diff = [];
    for (const sport of Object.keys(FX)) { const b2 = build(S2, moment(FX[sport]())); const a = JSON.stringify(built[sport].b.out), c = JSON.stringify(b2.out); if (a !== c) { same = false; diff.push(sport); } }
    check('two load()s of the script give byte-identical out.sgp for all five fixtures', same, diff);
    const { m, b } = built.nba, rec = { ...m.rec, gen: b.gen, at: b.saved.at, label: b.saved.label };
    const s1 = S.sgpSim(rec, b.out.prep), s2 = S.sgpSim(rec, b.out.prep);
    for (const s of [s1, s2]) for (const r of b.out.ok) { const row = S.sgpRow(b.saved, r); s.legs.set(r, { ...S.sgpLeg(row[0], row[1], s.rec, { P: s.P, parts: b.out.prep.parts }), c: b.out.leg[r].c }); }
    const pick = b.out.list[0].legs;
    S.sgpVar(s2, 'pl:kyrie irving:ast'); S.sgpVar(s2, 'ts:h:reb'); S.sgpVar(s2, 'sc:h:2-4');
    const x1 = S.sgpCombo(s1, pick, { full: true }), x2 = S.sgpCombo(s2, pick, { full: true });
    check('simulating unrelated variables first (Irving\'s assists, DAL rebounds, DAL 2nd half) leaves a combo exactly unchanged', JSON.stringify(x1) === JSON.stringify(x2), [x1.p, x2.p]);
  }

  // ── 3. oracles ────────────────────────────────────────────────────────────────────────────────────────────────────────────────────
  { // soccer: 200 random leg sets against the exact grid (NB sides, goals split into halves by the parts' weights)
    const { b } = built.soccer, sim = S.sgpSimFor(b.saved), B0 = b.out.prep.base, w = b.out.prep.parts.w;
    const G = O.soccerGrid({ ra: B0.ra, rh: B0.rh, szA: B0.szA, szH: B0.szH, pA: w.a[0], pH: w.h[0] });
    const V = k => S.sgpVar(sim, k).v, fa = V('sc:a:game'), fh = V('sc:h:game'), a1 = V('sc:a:0-1'), h1 = V('sc:h:0-1');
    const EV = [ // [name, sim(i), grid(a1, a2, h1, h2)]
      ['TOT win', i => fh[i] > fa[i], (x1, x2, y1, y2) => y1 + y2 > x1 + x2], ['FUL win', i => fa[i] > fh[i], (x1, x2, y1, y2) => x1 + x2 > y1 + y2], ['draw', i => fa[i] === fh[i], (x1, x2, y1, y2) => x1 + x2 === y1 + y2],
      ['BTTS', i => fa[i] > 0 && fh[i] > 0, (x1, x2, y1, y2) => x1 + x2 > 0 && y1 + y2 > 0], ['no BTTS', i => !(fa[i] > 0 && fh[i] > 0), (x1, x2, y1, y2) => !(x1 + x2 > 0 && y1 + y2 > 0)],
      ...[0.5, 1.5, 2.5, 3.5, 4.5].flatMap(L => [[`Over ${L}`, i => fa[i] + fh[i] > L, (x1, x2, y1, y2) => x1 + x2 + y1 + y2 > L], [`Under ${L}`, i => fa[i] + fh[i] < L, (x1, x2, y1, y2) => x1 + x2 + y1 + y2 < L]]),
      ...[0.5, 1.5].flatMap(L => [[`H1 Over ${L}`, i => a1[i] + h1[i] > L, (x1, x2, y1, y2) => x1 + y1 > L], [`H1 Under ${L}`, i => a1[i] + h1[i] < L, (x1, x2, y1, y2) => x1 + y1 < L],
        [`FUL Over ${L}`, i => fa[i] > L, (x1, x2) => x1 + x2 > L], [`TOT Over ${L}`, i => fh[i] > L, (x1, x2, y1, y2) => y1 + y2 > L], [`FUL H1 Over ${L}`, i => a1[i] > L, x1 => x1 > L]]),
      ['TOT +1.5', i => fh[i] - fa[i] > -1.5, (x1, x2, y1, y2) => y1 + y2 - x1 - x2 > -1.5], ['FUL −1.5', i => fa[i] - fh[i] > 1.5, (x1, x2, y1, y2) => x1 + x2 - y1 - y2 > 1.5]];
    const by = Object.fromEntries(EV.map(e => [e[0], e]));
    const sets = [['TOT win', 'BTTS'], ['BTTS', 'Over 2.5'], ['H1 Over 0.5', 'Over 2.5']];
    const rnd = S.mulberry32(2026); while (sets.length < 200) { const n = 2 + Math.floor(rnd() * 2), s = new Set(); while (s.size < n) s.add(EV[Math.floor(rnd() * EV.length)][0]); sets.push([...s]); }
    let worst = { z: 0 }, bad = [];
    for (const set of sets) {
      const es = set.map(n => by[n]); let k = 0; for (let i = 0; i < N; i++) if (es.every(e => e[1](i))) k++;
      const p = k / N, q = G.prob((x1, x2, y1, y2) => es.every(e => e[2](x1, x2, y1, y2))), se = Math.sqrt(Math.max(q * (1 - q), 1 / N) / N), z = Math.abs(p - q) / se;
      if (z > worst.z) worst = { z: +z.toFixed(2), set: set.join(' & '), p, q };
      if (z > 3) bad.push(`${set.join(' & ')}: ${(p * 100).toFixed(2)} vs ${(q * 100).toFixed(2)}`);
    }
    check('soccer: 200 leg sets (TOT win & BTTS, BTTS & Over 2.5, H1 Over 0.5 & Over 2.5, and random ones) within 3 standard errors of the exact grid', !bad.length, bad.length ? bad.slice(0, 4) : worst);
  }
  { // NHL: total and margin pairs against the convolution (a level end: one goal on a coin)
    const { b } = built.nhl, sim = S.sgpSimFor(b.saved), B0 = b.out.prep.base, C = O.nhlConv({ a: B0.a || 0, h: B0.h || 0, ra: B0.ra, rh: B0.rh, ...(B0.J ? { J: B0.J } : {}) }); // (1.70.1 (n): the state walk's joint where the base carries it)
    const fa = S.sgpVar(sim, 'sc:a:game').v, fh = S.sgpVar(sim, 'sc:h:game').v, bad = [];
    for (const L of [4.5, 5.5, 6.5, 7.5]) for (const mg of [-1.5, -0.5, 0.5, 1.5]) for (const dir of [1, -1]) {
      let k = 0; for (let i = 0; i < N; i++) if (dir * (fa[i] + fh[i] - L) > 0 && fh[i] - fa[i] > mg) k++;
      const p = k / N, q = C.prob((A, H) => dir * (A + H - L) > 0 && H - A > mg), z = Math.abs(p - q) / Math.sqrt(Math.max(q * (1 - q), 1 / N) / N);
      if (z > 3) bad.push(`${dir > 0 ? 'Over' : 'Under'} ${L} & TOR ${-mg > 0 ? '+' : ''}${-mg}: ${(p * 100).toFixed(2)} vs ${(q * 100).toFixed(2)}`);
    }
    check('NHL: 32 total × margin pairs within 3 standard errors of the convolution', !bad.length, bad.slice(0, 4));
  }
  { // basketball: a team total Over and the game total Over against the bivariate normal (regulation)
    const { b } = built.nba, sim = S.sgpSimFor(b.saved), B0 = b.out.prep.base, sd = b.out.prep.sd;
    const ga = S.sgpVar(sim, 'sc:a:game').g, gh = S.sgpVar(sim, 'sc:h:game').g, bad = [];
    for (const [la, lt] of [[110.5, 218.5], [116.5, 226.5], [120.5, 220.5], [105.5, 230.5]]) {
      let k = 0; for (let i = 0; i < N; i++) if (ga[i] > la && ga[i] + gh[i] > lt) k++;
      const p = k / N, q = O.hoopsJoint({ mT: B0.ra + B0.rh, mD: B0.ra - B0.rh, sT: sd.tot * (B0.tk || 1), sD: sd.mar * (B0.mk || 1), a: la, t: lt }) /* (the remaster: at the league's own widths) */, z = Math.abs(p - q) / Math.sqrt(Math.max(q * (1 - q), 1 / N) / N);
      if (z > 3) bad.push(`BOS Over ${la} & Over ${lt}: ${(p * 100).toFixed(2)} vs ${(q * 100).toFixed(2)}`);
    }
    check('basketball: BOS team total Over & game total Over within 3 standard errors of the bivariate normal (4 line pairs)', !bad.length, bad);
  }

  // ── 4. agreement with the tracker ─────────────────────────────────────────────────────────────────────────────────────────────────
  {
    // Tolerances (§13: 1.5 on the score, 3 on counts with non-integer projections), and the documented exceptions — each one a place where
    // the spec's structure and the tracker's one-line price differ by construction, not a drift of the simulation:
    //  - basketball team totals 5 (§4.8: the tracker's TOTAL_SD × 0.7 = 14.7 against the ≈ 12.1 its own total and margin imply);
    //  - a count's whole-number projection: held to the plain count since 1.38 (propChance's +0.69 for an Over is the cards' generous
    //    reading — the guard compared with it and set aside nearly every main line of a prop); the guard below must drop exactly the lines
    //    past SGP_AGREE — none now;
    //  - the panel's own composite props ("Pts + Reb"): 4 — ownProj widens a composite's range × 1.2 (its own allowance for the parts moving
    //    together), while §4.4 makes the composite the sum of its parts, which move together through the latent loadings instead;
    //  - shots on goal / on target as a team number: 5 — §4.4 makes them goals + saves with the saves loading .35 on the shooting side's
    //    goals, which is wider than the tracker's one Poisson on the team number;
    //  - baseball runs / RBIs: 4.5 — §4.4 thins them from the side's runs rest, which is negative-binomial in the tracker's own sideDist,
    //    while propChance prices the prop as a Poisson of its own projection (an overdispersed thinning has more zeros);
    //  (an NHL goalie's goals against has none since 1.70.1 (n): the simulation's and the tracker's are one rest — the state walk's other
    //  side's goals on him, less those into his empty net, and a level end's overtime goal: nhlGaDist)
    const tol = (sport, r, fl) => {
      if (r.leg.kind === 'score') return /^sc:[ah]:/.test(r.leg.v) && sport === 'nba' ? 5 : sport === 'nfl' && /:0-2$/.test(r.leg.v) ? 2.2 : 1.5; // (football's 1st half: 1.3 to 1.9 apart by the draws alone — the seed moved with SGP_MV 2; the script before it gives the same with that seed)
      const proj = +(r.row.projection ?? NaN);
      if (r.ref.startsWith('gP') && /^pl:[^:]+:[^:]*\+/.test(r.leg.v)) return 4;
      if (/^ts:[^:]+:(sot|sog)$/.test(r.leg.v)) return 5;
      if (/^ts:tot:/.test(r.leg.v)) return 4; // (1.38: a both-sides team number is the two sides' counts summed — as a composite — against the tracker's one count; held out before with every whole-number projection)
      if (/^pl:[^:]+:(r|rbi)$/.test(r.leg.v) && /^(mlb|ncaabb)$/.test(sport)) return 4.5;
      if (/^(nfl|ncaaf)$/.test(sport) && /\bTouchdowns\b/.test(r.txt)) return 4; // (a side's touchdowns come out of its drives in the simulation — the scoring plays' own spread, tests/football_clock_unit.js —, while the card prices the count as a Poisson)
      return 3;
    };
    // (1.70.12 (p): a basketball half's or quarter's card is priced with its measured spread — prdRatio, tests/v17012p_unit.js —, while the
    //  combos' simulation keeps the time-scaled part spread it always drew (the leg shows its card's own chance; the combos' guard,
    //  SGP_AGREE, still keeps out a leg whose simulation is far from its card). The simulation is held to the tracker here with the ratio
    //  taken out, as before; the ratio's own leg-by-leg gap is checked below)
    const SRC_P = require('fs').readFileSync(process.env.RP_FILE || require('path').join(__dirname, '..', 'real-predictor.user.js'), 'utf8'), KP = '  function prdRatio(sport, what, which, wl, toEnd) {';
    const S1 = SRC_P.includes(KP) ? load(NAMES, STORE(), { src: require('./_cnt').noCnt(SRC_P.replace(KP, `${KP} return 1;`)) }) : S, prdGap = [], cntGap = []; // (1.84.62: a panel's own count is priced on its card at its measured spread, the simulation draws it as it did — the leg shows its card's chance —: held to each other without it, the gap with it checked below)
    for (const sport of Object.keys(FX)) for (const fl of [null, 0.75, 0.4, 0.1]) {
      if (S1 !== S) { const m0 = moment(FX[sport](), fl), b0 = build(S, m0); for (const r of legsOf(S, m0, b0).rows) if (r.leg.kind !== 'score') cntGap.push([sport, fl, r.txt, +(r.sim - r.sup).toFixed(1)]); }
      if (S1 !== S && /^(nba|wnba|ncaam|ncaaw)$/.test(sport)) { const m0 = moment(FX[sport](), fl), b0 = build(S, m0); for (const r of legsOf(S, m0, b0).rows) if (/\b(1st|2nd|3rd|4th)[\s-]+(half|quarter)\b/i.test(r.txt) && r.leg.kind === 'score') prdGap.push([sport, fl, r.txt, +(r.sim - r.sup).toFixed(1)]); }
      const m = moment(FX[sport](), fl), b = build(S1, m), { rows } = legsOf(S1, m, b);
      const bad = rows.filter(r => { const t = tol(sport, r, fl); return t != null && Math.abs(r.sim - r.sup) > t; });
      if (DEBUG) for (const r of rows) console.log(`  ${sport} ${fl ?? "pre"} ${r.ref.padEnd(5)} ${r.leg.kind.padEnd(5)} sim ${r.sim.toFixed(1).padStart(5)} tracker ${r.sup.toFixed(1).padStart(5)}  ${r.txt}  [${r.leg.v}] proj ${r.row.projection}`);
      check(`${sport} ${fl == null ? 'pre-game' : `${fl * 100}% left`}: every compiled leg (${rows.length}) within 1.5 of the tracker on the score (basketball team totals 5), 3 on counts`, rows.length >= 4 && !bad.length,
        bad.length ? bad.map(r => `${r.ref} ${r.txt}: sim ${r.sim.toFixed(1)} vs ${r.sup.toFixed(1)}`).slice(0, 5) : rows.length);
      // the guard (§4.8): it drops exactly the lines the build compiles whose gap passes SGP_AGREE — here only whole-number projections
      const shown = new Set(S.sgpLines({ ...m.rec, sport, pred: m.pred, gen: b.gen, names: m.rec.names, at: b.saved.at, label: b.saved.label }, T).map(x => x.ref));
      const over = rows.filter(r => shown.has(r.ref) && Math.abs(r.sim - r.sup) > S.SGP_AGREE[r.leg.kind === 'score' ? 'score' : 'count']);
      check(`${sport} ${fl == null ? 'pre-game' : `${fl * 100}% left`}: the build's own guard dropped exactly the shown lines past SGP_AGREE (${over.length}) — none since 1.38`,
        b.out.drop.guard === over.length && over.length === 0 && over.every(r => !b.out.ok.includes(r.ref)), { drop: b.out.drop, over: over.map(r => `${r.ref} ${r.txt}: ${r.sim.toFixed(1)} vs ${r.sup.toFixed(1)}`) });
    }    if (S1 !== S) check(`(1.70.12 (p)) basketball's half and quarter legs compiled with the measured part spread on the card: each within the combos' guard (SGP_AGREE, 8) of its card — the simulation's own part spread kept (${prdGap.length} legs)`, prdGap.length > 0 && prdGap.every(x => Math.abs(x[3]) <= 8), prdGap.slice(0, 8));
    if (S1 !== S) check(`(1.84.62) every count leg with the panel's own counts at their measured spread on the card: within the combos' guard (SGP_AGREE, 15), most of them well inside it (${cntGap.length} legs)`, cntGap.length > 100 && cntGap.every(x => Math.abs(x[3]) <= 9), cntGap.filter(x => Math.abs(x[3]) > 9).slice(0, 8));

    // NHL level at "End 3rd" and MLB level in the 9th
    const endStates = [
      ['nhl', f => ({ game: { id: 7, sport: 'nhl', status: 'inprogress', isClosed: false, period: 3, periodName: 'End 3rd', timeRemainingMinutes: 0, timeRemainingSeconds: 0, awayTeamId: 1, homeTeamId: 2, awayTeam: { key: f.A }, homeTeam: { key: f.H }, seasonType: 'regular', awayTeamScore: 3, homeTeamScore: 3 }, per: [['1st', 1, 1], ['2nd', 1, 1], ['3rd', 1, 1]].map(([label, a, h], i) => ({ label, sequence: i + 1, awayTeamScore: a, homeTeamScore: h })) }),
        [tp('Moneyline', 'TOR', 'TOR', 60), tp('TOR Team Total', 'Over 3.5', 'TOR', 60), tp('BOS Team Total', 'Under 3.5', 'BOS', 60)]],
      ['mlb', f => ({ game: { id: 7, sport: 'mlb', status: 'inprogress', isClosed: false, period: 9, periodName: 'Top 9th', timeRemainingMinutes: null, timeRemainingSeconds: null, awayTeamId: 1, homeTeamId: 2, awayTeam: { key: f.A }, homeTeam: { key: f.H }, seasonType: 'regular', awayTeamScore: 4, homeTeamScore: 4 }, per: [1, 2, 3, 4, 5, 6, 7, 8].map(j => ({ label: String(j), sequence: j, awayTeamScore: j === 2 ? 2 : j === 6 ? 2 : 0, homeTeamScore: j === 4 ? 3 : j === 8 ? 1 : 0 })) }),
        [tp('Moneyline', 'BOS', 'BOS', 60), tp('Total Runs', 'Over 8.5', 'game', 60), tp('Total Runs', 'Under 9.5', 'game', 60), tp('Run Line', 'NYY +1.5', 'NYY', 60), tp('BOS Team Total', 'Over 4.5', 'BOS', 60)]],
    ];
    for (const [sport, gm, picks] of endStates) {
      const f = FX[sport](); f.team_picks = picks; f.props = []; f.team_stats = [];
      const m = moment(f, null, { game: gm }), b = build(S, m, { gen: false }), { rows } = legsOf(S, m, b);
      // MLB level in the 9th: the tracker prices the moneyline there at 1.28's plain price (the rest of the 9th, then xiPlayOn's deciding
      // inning — its own comment, "1.29 final review, round 3"), while its run line and totals read xiGame's whole-game map, which the
      // simulation draws from (one margin variable for the moneyline and the run line, §4.7). So the moneyline is held to xiGame's own
      // moneyline within 2, and to the tracker's within SGP_AGREE.score (the guard keeps it).
      const X = sport === 'mlb' ? S.xiGame(m.rec, m.game, S.liveBase(m.rec, m.game), false) : null;
      const xiML = r => (X && /^moneyline/i.test(r.row.market) ? 100 * S.xiProb(X.J, (x, y) => (r.leg.dir > 0 ? x - y : y - x) + (r.leg.dir > 0 ? m.game.awayTeamScore - m.game.homeTeamScore : m.game.homeTeamScore - m.game.awayTeamScore) > 0) : null);
      const bad = rows.filter(r => { const q = xiML(r); return q == null ? Math.abs(r.sim - r.sup) > 2 : Math.abs(r.sim - q) > 2 || Math.abs(r.sim - r.sup) > S.SGP_AGREE.score; });
      if (DEBUG) for (const r of rows) console.log(`  ${sport} end ${r.ref} sim ${r.sim.toFixed(1)} tracker ${r.sup.toFixed(1)} ${xiML(r) == null ? '' : `xiGame ${xiML(r).toFixed(1)} `}${r.txt}`);
      check(`${sport} ${sport === 'nhl' ? 'level at "End 3rd"' : 'level in the 9th'}: each leg within 2 of the tracker${sport === 'mlb' ? ' (the moneyline: of xiGame\'s own)' : ''} (${rows.length} legs, mode ${b.out.prep?.base?.mode})`, rows.length >= 2 && !bad.length && b.out.prep?.base?.mode === (sport === 'nhl' ? 'ot' : 'xi'),
        bad.length ? bad.map(r => `${r.txt}: ${r.sim.toFixed(1)} vs ${r.sup.toFixed(1)}`) : rows.map(r => `${r.txt} ${r.sim.toFixed(1)}/${r.sup.toFixed(1)}`));
    }
  }

  // ── 5. settlement (sgpFinal belongs to the grading stage) ─────────────────────────────────────────────────────────────────────────
  if (!/function sgpFinal\b/.test(SRC)) check('settlement: sgpFinal isn\'t in the script yet (the grading stage adds it) — its check against trackPick(...).done waits for it', true);
  else {
    const X = load([...NAMES, 'sgpFinal'], STORE());
    for (const sport of Object.keys(FX)) {
      const { m, b } = built[sport], sim = S.sgpSimFor(b.saved), bad = [];
      const fa = S.sgpVar(sim, 'sc:a:game').v, fh = S.sgpVar(sim, 'sc:h:game').v;
      for (let k = 0; k < 200; k++) {
        const i = (k * 163) % N, A = Math.round(fa[i]), H = Math.round(fh[i]);
        const game = { id: 7, sport, status: 'closed', isClosed: true, period: { nba: 4, nfl: 4, nhl: 3, soccer: 2, mlb: 9 }[sport], periodName: 'Final', awayTeamId: 1, homeTeamId: 2, awayTeamScore: A, homeTeamScore: H };
        for (const r of b.out.ok) { const [row, isProp] = S.sgpRow(b.saved, r); if (isProp) continue; const st = X.trackPick(row, false, m.rec, game, []), f = X.sgpFinal(b.saved, r, game, [], []); if (st?.done && f !== st.done) bad.push(`${r} ${A}-${H}`); }
      }
      check(`${sport}: sgpFinal settles every team leg as trackPick(...).done on 200 simulated finals`, !bad.length, bad.slice(0, 4));
    }
  }

  // ── 6. structure ──────────────────────────────────────────────────────────────────────────────────────────────────────────────────
  {
    const { b } = built.soccer, sim = S.sgpSimFor(b.saved), L = sim.L, son = S.sgpCanon(sim.P, 'Son Heung-min'), jim = S.sgpCanon(sim.P, 'Raul Jimenez');
    const sg = S.sgpVar(sim, `pl:${son}:goal`), jg = S.sgpVar(sim, `pl:${jim}:goal`); let bad = 0, n0 = 0, any = 0;
    for (let i = 0; i < N; i++) { if (L.reg[1][i] === 0) { n0++; if (sg.v[i] > 0) bad++; } if (L.reg[0][i] === 0 && jg.v[i] > 0) bad++; if (sg.v[i] > 0) any++; }
    check('soccer: a scorer never scores in a draw where his side scores 0 (Son | TOT 0, Jimenez | FUL 0)', !!sg && !!jg && bad === 0 && n0 > 1000 && any > 1000, { bad, n0, any });
    const p = any / N, want = 1 - Math.exp(-0.41);
    check('…and Son scores about as often as his 0.41 projection says (the side\'s NB rest thinned: a little under 1 − e^−0.41)', p < want + 0.01 && p > want - 0.04, [p.toFixed(3), want.toFixed(3)]);
  }
  {
    const { b } = built.nhl, sim = S.sgpSimFor(b.saved), L = sim.L, B0 = b.out.prep.base;
    const sw = S.sgpCanon(sim.P, 'Jeremy Swayman'), wo = S.sgpCanon(sim.P, 'Joseph Woll');
    const torS = S.sgpVar(sim, 'ts:h:sot'), bosS = S.sgpVar(sim, 'ts:a:sot'), swS = S.sgpVar(sim, `pl:${sw}:sv/s`), woS = S.sgpVar(sim, `pl:${wo}:sv/s`);
    let bad = 0;
    for (let i = 0; i < N; i++) {
      if ((torS.v[i] - torS.at0) - (L.reg[1][i] - B0.h) !== swS.v[i] - swS.at0) bad++;
      if ((bosS.v[i] - bosS.at0) - (L.reg[0][i] - B0.a) !== woS.v[i] - woS.at0) bad++;
    }
    check('NHL: a goalie\'s saves = the other side\'s shots on goal − its goals, in every draw (both goalies)', !!torS && !!swS && bad === 0, bad);
    let ms = 0; for (let i = 0; i < N; i++) ms += swS.v[i]; ms /= N;
    check('…and Swayman\'s saves average his 28.8', Math.abs(ms - 28.8) < 0.3, ms.toFixed(2));
  }
  {
    const { b } = built.nba, sim = S.sgpSimFor(b.saved), t = S.sgpCanon(sim.P, 'Jayson Tatum');
    const pra = S.sgpVar(sim, `pl:${t}:pts+reb+ast`), pts = S.sgpVar(sim, `pl:${t}:pts`), reb = S.sgpVar(sim, `pl:${t}:reb`), ast = S.sgpVar(sim, `pl:${t}:ast`);
    let bad = 0; for (let i = 0; i < N; i++) if (Math.abs(pra.v[i] - (pts.v[i] + reb.v[i] + ast.v[i])) > 1e-3) bad++;
    check('basketball: PRA = PTS + REB + AST in every draw', !!pra && bad === 0, bad);
  }
  { // the one-sided game: a starter's points and his side's −12.5 (blow.p .35) — and his team total
    const m = moment(FX.nba()), b = build(S, m, { data: { model: { blow: { p: 0.35 } } }, at: 1700000000777 }), sim = S.sgpSimFor(b.saved);
    const rowOf = (market, pick) => ({ market, pick, team: 'BOS', counts: 'score', confidence: 50 });
    S.tagBets({ team_picks: [], player_props: [] }, m.rec.names, 'nba');
    const legOf = (row, isProp) => { const l = S.sgpLeg(row, isProp, sim.rec, { P: sim.P, parts: b.out.prep.parts }); return l; };
    const sp = legOf(rowOf('Spread', 'BOS -12.5'), false), tt = legOf(rowOf('BOS Team Total', 'Over 116.5'), false), pt = legOf(m.pred.player_props[0], true);
    const price = l => S.sgpPrice(S.sgpVar(sim, l.v), l, 'nba') * 100;
    sim.legs.set('xSP', { ...sp, c: Math.round(price(sp)) }); sim.legs.set('xTT', { ...tt, c: Math.round(price(tt)) }); sim.legs.set('xPT', { ...pt, c: Math.round(price(pt)) });
    const a = S.sgpCombo(sim, ['xPT', 'xSP']), c = S.sgpCombo(sim, ['xPT', 'xTT']);
    check('basketball: blow.p .35 is the share of one-sided draws', b.out.prep.blow?.p === 0.35 && Math.abs(sim.L.pB - 0.35) < 0.001 && b.out.prep.pl[S.sgpCanon(sim.P, 'Jayson Tatum')].st === 1, [b.out.prep.blow, sim.L.pB]);
    check('basketball: Tatum Over 24.5 points beside BOS −12.5 (a one-sided game, his minutes cut) has lift < 1', a.lift < 1, a);
    check('…and beside BOS Over 116.5 (his side scoring) lift > 1', c.lift > 1, c);
  }

  // ── 7. what a combo says about itself; refs; wording ──────────────────────────────────────────────────────────────────────────────
  {
    const { m, b } = built.nba, out = b.out, x = out.list[0];
    check('a suggestion carries its legs, together, multiplied, lift, weak leg, tie and the κ grid (one value a κ)', x && Array.isArray(x.legs) && x.legs.length === x.size && Number.isFinite(x.c) && Number.isFinite(x.ind) && Number.isFinite(x.lift) && x.legs.includes(x.weak) && Array.isArray(x.kg) && x.kg.length === S.SGP_KGRID.length, x);
    check('κ = 1 in the grid is the combo\'s own chance', out.list.every(z => Math.abs(z.kg[S.SGP_KGRID.indexOf(1)] - z.c) <= 0.6), out.list.map(z => [z.c, z.kg[4]]));
    check('every suggestion: together > 0, lift ≥ 1, at most 4 legs, ≤ 8 of them (1.53: 8 of the main lines, 8 of the alt lines)', out.list.length <= (/const lineMode = /.test(require('fs').readFileSync(require('path').join(__dirname, '..', 'real-predictor.user.js'), 'utf8')) ? 16 : 8) && out.list.every(z => z.c > 0 && z.lift >= 1 && z.size >= 2 && z.size <= 4));
    const r = S.sgpRow(b.saved, 'T2A');
    check('sgpRow: T2A is Claude\'s 2nd team pick at its safer line (promoted)', r && r[0].promoted && r[0].alt_pick === 'BOS +2.5' && !r[1] && r[3] === true, r && r[0].alt_pick);
    check('sgpRow: g refs are the panel\'s own; an index past the list or a safer line that isn\'t there is null', !!S.sgpRow(b.saved, 'gT1') && S.sgpRow(b.saved, 'T99') === null && S.sgpRow(b.saved, 'T1A') === null && S.sgpRow(b.saved, 'x') === null);
    const S0 = S.sorted(m.pred.team_picks, T), row = S0.show.find(t => /Spread/.test(t.market));
    check('sgpRefOf: a shown row back to its ref (T2 / T2A when it shows its safer line)', S.sgpRefOf(row, b.saved, S0.from) === (row.promoted ? 'T2A' : 'T2') && S.sgpRefOf(m.pred.player_props[1], b.saved) === 'P2' && S.sgpRefOf({ market: 'nope' }, b.saved) === null, S.sgpRefOf(row, b.saved, S0.from));
    check('sgpLinksUsed: the learnt links a prep holds (none learnt yet)', Array.isArray(S.sgpLinksUsed(out.prep)) && S.sgpLinksUsed(out.prep).length === 0 && S.sgpLinksUsed({ links: { 'p:PTS~own': 0.5 } })[0] === 'p:PTS~own' && S.sgpLinksUsed(null).length === 0);
    const K = (t, p = false) => S.sgpKalTxt(t, p, b.saved);
    const tps = m.pred.team_picks;
    check('sgpKalTxt: "BOS to win"', K(tps[0]) === 'BOS to win', K(tps[0]));
    check('sgpKalTxt: "BOS −4.5 (wins by 5+)" with the minus sign', K(tps[1]) === 'BOS −4.5 (wins by 5+)', K(tps[1]));
    check('sgpKalTxt: "BOS +2.5 (wins, or loses by 2 or fewer)"', K({ ...tps[1], promoted: true }) === 'BOS +2.5 (wins, or loses by 2 or fewer)', K({ ...tps[1], promoted: true }));
    check('sgpKalTxt: "Over 218.5 points (219+ in all)"', K(tps[2]) === 'Over 218.5 points (219+ in all)', K(tps[2]));
    check('sgpKalTxt: "BOS Over 110.5 points (111+)"', K(tps[3]) === 'BOS Over 110.5 points (111+)', K(tps[3]));
    check('sgpKalTxt: a part of the game first — "1st half: Over 110.5 points (111+ in all)"', K(tps[4]) === '1st half: Over 110.5 points (111+ in all)', K(tps[4]));
    check('sgpKalTxt: a prop — "Jaylen Brown Under 26.5 points (26 or fewer)"', K(m.pred.player_props[3], true) === 'Jaylen Brown Under 26.5 points (26 or fewer)', K(m.pred.player_props[3], true));
    const sb = built.soccer.b.saved, st = built.soccer.m.pred.team_picks;
    check('sgpKalTxt soccer: "FUL or a draw", "Both teams to score: Yes", "TOT +1.5 (wins, or loses by 1 or fewer)"', S.sgpKalTxt(st[0], false, sb) === 'FUL or a draw' && S.sgpKalTxt(st[5], false, sb) === 'Both teams to score: Yes' && S.sgpKalTxt(st[6], false, sb) === 'TOT +1.5 (wins, or loses by 1 or fewer)',
      [S.sgpKalTxt(st[0], false, sb), S.sgpKalTxt(st[5], false, sb), S.sgpKalTxt(st[6], false, sb)]);
    check('sgpKalTxt soccer: a moneyline is "in 90 minutes"', S.sgpKalTxt({ market: 'Match Result', pick: 'TOT', team: 'TOT', counts: 'score', confidence: 40 }, false, sb) === 'TOT to win (in 90 minutes)', S.sgpKalTxt({ market: 'Match Result', pick: 'TOT', team: 'TOT', counts: 'score' }, false, sb));
  }
  { // nothing the combos read: one-on-one sports, a reading without lines
    const pred = { projected_points: { away: 1, home: 1 }, team_picks: [], player_props: [] };
    const o = S.sgpBuild(pred, null, { sport: 'nba', names: { a: ['A'], h: ['B'] }, T, recNow: { sport: 'nba', pred, frac: 1, fracRaw: 1, names: { a: ['A'], h: ['B'] }, live: null }, gameNow: null, data: {}, support: () => 50, liveG: false, label: 'A @ B', at: 1 });
    check('a reading with no line at your bar: an empty out.sgp (no prep, no list)', o.ok.length === 0 && o.list.length === 0 && o.prep === null && o.v === 1 && o.mv === S.SGP_MV, o);
  }

  // ── 8. speed ──────────────────────────────────────────────────────────────────────────────────────────────────────────────────────
  {
    const times = {};
    for (const sport of Object.keys(FX)) { const ms = []; for (let k = 0; k < 3; k++) ms.push(build(S, moment(FX[sport]()), { at: 1700000001000 + k }).ms); times[sport] = Math.round(Math.min(...ms)); }
    const V153 = /const lineMode = /.test(require('fs').readFileSync(require('path').join(__dirname, '..', 'real-predictor.user.js'), 'utf8')), LIM = V153 ? 400 : 250; // (1.53: four pools — the main lines' and the alt lines', each with its Yes-side one — once a reading is saved)
    check(`speed: a build (both pools, the κ grid and — 1.36 — the demon combo's search) under ${LIM} ms in Node, every fixture (best of three)`, Object.values(times).every(t => t < LIM), times);
    const { b } = built.nba; S.sgpCombo(S.sgpSimFor(b.saved), b.out.list[0].legs); // (the first tap builds the reading's simulation and that combo's draws)
    let x = null; const ms = require('./_cpu').cpuMs(() => { x = S.sgpCombo(S.sgpSimFor(b.saved), b.out.list[0].legs); }); // (1.83.5: by processor time, tests/_cpu.js)
    check('speed: a rebuild that hits the memo (sgpSimFor + a combo on kept draws) under 2 ms', ms < 2 && !!x, ms.toFixed(3));
  }
  done();
})();
