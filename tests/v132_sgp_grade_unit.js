// 1.32 — same-game combos, graded and learnt (docs/SGP-SPEC.md §8): every leg settled by the tracker on Real's final box, a Claude leg
// the box can't settle taken from the review, the combo's end (won / lost / reduced / open), your combos graded and their result kept in
// their own store, the record on the reading (graded.sgp) and in the learner (L.sgp: pre / live / under / mine, bands, sizes, Brier; κ
// from 30 combos; the links from pre-game readings, seeded once from saved reviews), 📈's line and the Results tab — then a whole review
// end to end (GET only to Real, one call to Claude, nothing of the combos in it, prep dropped).
//   node tests/v132_sgp_grade_unit.js
const { load, check, done } = require('./_script');

const NAMES = ['sgpBuild', 'sgpRow', 'sgpLeg', 'sgpSim', 'tagBets', 'genLines', 'genPred', 'supportOf', 'trackPick', 'cur', 'fracLeftRaw', 'goalCurve', 'gradeSgp', 'sgpTally', 'sgpDone', 'sgpFinal',
  'lendFinal', 'sgpLoad', 'sgpSave', 'sgpStoreKey', 'sgpLearn', 'sgpLinkAdd', 'sgpLinks', 'sgpLinkRho', 'sgpKappaFit', 'sgpRecLine', 'sgpResHtml', 'learnInputs', 'learnInputsBack', 'getLearn', 'learnSave',
  'learnWalkStep', 'SGP_KGRID', 'SGP_KMIN', 'SGP_MV', 'SGP_PRIOR', 'diag', 'sgpLegTxt', 'updateLearn'];
const T = 60;
const S0 = load(NAMES, { settings: { minConf: T, learn: true } });
const { FX, moment, build } = require('./_sgp_fx')(S0, T);
const kinds = X => Object.values(X.diag.items).map(x => x.kind);
const details = (X, k) => Object.values(X.diag.items).filter(x => x.kind === k).map(x => x.detail);
const odd = h => /NaN|undefined|\[object|Infinity/.test(String(h));
const sv = o => Object.entries(o).map(([label, value]) => ({ label, value: String(value) }));

// ── the final of the NBA fixture (BOS @ DAL): BOS 118 – DAL 104 ────────────────────────────────────────────────────────────────────────
const FIN = { id: 7, sport: 'nba', status: 'closed', isClosed: true, isPostProcessed: true, period: 4, periodName: 'Final', timeRemainingMinutes: 0, timeRemainingSeconds: 0, awayTeamScore: 118, homeTeamScore: 104,
  awayTeamId: 1, homeTeamId: 2, awayTeam: { id: 1, key: 'BOS', name: 'Celtics' }, homeTeam: { id: 2, key: 'DAL', name: 'Mavericks' }, gameEndDateTime: new Date(Date.now() - 3600e3).toISOString() };
const pl = (first, last, teamId, st) => ({ teamId, player: { firstName: first, lastName: last, displayName: `${first} ${last}` }, statValues: sv(st) });
const BOX = [pl('Jayson', 'Tatum', 1, { min: 37, pts: 30, reb: 9, ast: 5, '3fg': '4/9' }), pl('Jaylen', 'Brown', 1, { min: 35, pts: 22, reb: 7, ast: 4 }),
  pl('Luka', 'Doncic', 2, { min: 38, pts: 28, reb: 10, ast: 9, '3fg': '3/10' }), pl('Kyrie', 'Irving', 2, { min: 36, pts: 21, ast: 4 })];
const TB = [{ teamId: 1, statValues: sv({ '3fg': '16/40', reb: 46 }) }, { teamId: 2, statValues: sv({ '3fg': '11/35', reb: 41 }) }];
const PER = [['1st', 30, 26], ['2nd', 29, 27], ['3rd', 30, 25], ['4th', 29, 26]].map(([label, a, h], i) => ({ label, sequence: i + 1, awayTeamScore: a, homeTeamScore: h }));
const STATS = { playerBoxScores: BOX, gameBoxScore: { periods: PER, teamBoxScores: TB } };
const deep = x => JSON.parse(JSON.stringify(x));

(async () => {
  // ── 1. gradeSgp: every leg by the tracker on the final box ──────────────────────────────────────────────────────────────────────────
  const m = moment(FX.nba()), b = build(S0, m), saved = { ...deep(b.saved), kind: 'pre', bar: T, sport: 'nba' };
  check('the fixture: the NBA reading made combos to grade (suggestions at the bar and under it)', b.out.list.length >= 4 && b.out.list.some(x => x.w === 'under'), b.out.list.map(x => `${x.w} ${x.id}`));
  {
    const X = load(NAMES, { settings: { minConf: T, learn: true } });
    const G = X.gradeSgp(saved, 'nba', FIN, STATS, false, [], 'nba:7');
    const legRef = new Map(); X.lendFinal(STATS, () => { for (const x of [...saved.sgp.list, ...(saved.sgp.demon || [])]) for (const r of x.legs) { const [row, isProp] = X.sgpRow(saved, r); legRef.set(r, X.trackPick(row, isProp, saved, FIN, BOX)?.done || null); } });
    const bad = (G?.rows || []).filter(x => x.legs.some((d, i) => d !== (legRef.get(x.refs[i]) || 'open')) || x.done !== X.sgpDone(x.legs));
    check('every suggestion graded: each leg is the tracker\'s own settlement on the final box, the combo\'s end follows from its legs', !!G && G.rows.length === saved.sgp.list.length + (saved.sgp.demon || []).length && !bad.length && !G.live, bad.map(x => `${x.id}: ${x.legs} ${x.done}`));
    check('…each row carries what the record needs: its size, its chance together and multiplied, the κ grid (suggestions)', G.rows.every(x => x.n === x.refs.length && Number.isFinite(+x.c) && Number.isFinite(+x.ind) && (x.w === 'demon' ? x.kg === null : Array.isArray(x.kg) && x.kg.length === X.SGP_KGRID.length)));
    check('…the lending is undone: the panel\'s live box is what it was before the review', X.cur.liveBox == null && X.cur.livePeriods == null && X.cur.liveTeamBox == null);
    check('…nothing logged on a clean final (no leg read two ways, none left unsettled)', !kinds(X).some(k => /combo leg/.test(k)), kinds(X));
    const ty = X.sgpTally(G);
    check('sgpTally: the panel\'s at the bar, under it, yours — and up to 12 rows with their legs', ty.sug.w + ty.sug.l + ty.sug.r + ty.sug.o === G.rows.filter(x => x.w === 'best' || x.w === 'together').length && ty.under.w + ty.under.l + ty.under.r + ty.under.o === G.rows.filter(x => x.w === 'under').length && ty.mine.w + ty.mine.l === 0 && ty.rows.length === Math.min(12, G.rows.length), ty);
  }

  // ── 2. the combo's end from its legs ───────────────────────────────────────────────────────────────────────────────────────────────
  {
    const d = S0.sgpDone;
    check('sgpDone: any leg lost → lost (beside a void or an unsettled leg too); every leg won → won; no loss with a push / void → reduced; else open',
      d(['won', 'lost']) === 'lost' && d(['void', 'lost']) === 'lost' && d([null, 'lost']) === 'lost' && d(['won', 'won', 'won']) === 'won' && d(['won', 'push']) === 'reduced' && d(['void', 'won']) === 'reduced' && d(['won', null]) === 'open' && d(['push', null]) === 'open');
  }

  // ── 3. a Claude leg the box can't settle: the review's result; none → the problem log ───────────────────────────────────────────────
  {
    const X = load(NAMES, { settings: { minConf: T, learn: true } });
    const st = { playerBoxScores: BOX, gameBoxScore: { periods: PER, teamBoxScores: [] } }; // (no team box: "BOS Threes Over 13.5" (T6) can't be read)
    const s2 = deep(saved); s2.sgp.list = [{ id: 'T1+T6', w: 'best', size: 2, legs: ['T1', 'T6'], c: 50, ind: 45, y: 1, kg: X.SGP_KGRID.map(() => 50) }];
    const g1 = X.gradeSgp(s2, 'nba', FIN, st, false, [{ ref: 'T6', result: 'win' }], null);
    check('a Claude leg the final box can\'t settle (BOS Threes with no team box) takes the review\'s result for that line → the combo won', g1?.rows[0].legs[1] === 'won' && g1.rows[0].done === 'won', g1?.rows[0]);
    const g2 = X.gradeSgp(s2, 'nba', FIN, st, false, [{ ref: 'T6', result: 'void' }], null);
    check('…a void there makes it reduced', g2?.rows[0].done === 'reduced', g2?.rows[0]);
    const g3 = X.gradeSgp(s2, 'nba', FIN, st, false, [], null);
    check('…nothing settles it: open, and the problem log says "A combo leg could not be settled" with the tracker\'s reason', g3?.rows[0].done === 'open' && g3.rows[0].legs[1] === 'open' && kinds(X).includes('A combo leg could not be settled') && details(X, 'A combo leg could not be settled').some(s => /Threes.*—\s*\S/.test(s)), details(X, 'A combo leg could not be settled'));
    const s3 = deep(saved); s3.sgp.list = [{ id: 'gT1A+T1', w: 'best', size: 2, legs: ['T1', 'gT1A'], c: 50, ind: 45, y: 1, kg: null }];
    const g4 = X.gradeSgp(s3, 'nba', FIN, st, false, [{ ref: 'GT1A', result: 'win' }], null);
    check('…never for the panel\'s own lines (the review never saw them): left open', g4?.rows[0].legs[1] === 'open', g4?.rows[0]);
  }

  // ── 4. sgpFinal: the combos' own reading of a final ─────────────────────────────────────────────────────────────────────────────────
  {
    const X = load(NAMES, { settings: { minConf: T, learn: true } });
    const at = (a, h, extra = {}) => ({ ...FIN, awayTeamScore: a, homeTeamScore: h, ...extra });
    check('sgpFinal: whole-game score legs read from the final (Moneyline BOS, Total Over 218.5, BOS Team Total Over 110.5, Spread BOS −4.5)',
      X.sgpFinal(saved, 'T1', at(118, 104)) === 'won' && X.sgpFinal(saved, 'T3', at(118, 104)) === 'won' && X.sgpFinal(saved, 'T4', at(104, 118)) === 'lost' && X.sgpFinal(saved, 'T2', at(110, 106)) === 'lost' && X.sgpFinal(saved, 'T2', at(110, 105)) === 'won');
    check('…a level final\'s moneyline is the stake back (as the tracker reads it); a part of the game, a team number or a player has no say (null)', X.sgpFinal(saved, 'T1', at(100, 100)) === 'push' && X.sgpFinal(saved, 'T5', at(118, 104)) === null && X.sgpFinal(saved, 'T6', at(118, 104)) === null && X.sgpFinal(saved, 'P1', at(118, 104)) === null);
  }

  // ── 5. your combos: graded with the reading they were built on, their result kept in their own store ───────────────────────────────
  {
    const store = { settings: { minConf: T, learn: true } }, X = load(NAMES, store);
    store['sgp:nba:7'] = { v: 1, open: null, combos: [
      { id: 'u1', slot: 'pre', at: saved.at, legs: [{ ref: 'T1', c: 68 }, { ref: 'T3', c: 70 }], c: 52, ind: 48, made: 1, ed: 2 },
      { id: 'u2', slot: 'pre', at: saved.at, legs: [{ ref: 'T1', c: 68 }, { ref: 'T4', c: 70 }], c: 50, ind: 48, made: 1, ed: 2, rm: 5 },
      { id: 'u3', slot: 'live', at: saved.at + 99, legs: [{ ref: 'T1', c: 68 }, { ref: 'T3', c: 70 }], c: 52, ind: 48, made: 1, ed: 2 },
      { id: 'u4', slot: 'pre', at: saved.at, legs: [{ ref: 'T1', c: 68 }], c: null, ind: null, made: 1, ed: 2 }] };
    const G = X.gradeSgp(saved, 'nba', FIN, STATS, false, [], 'nba:7'), mine = (G?.rows || []).filter(x => x.w === 'mine');
    check('your combos: only those of this reading, not removed, with 2+ legs (u1) — graded like a suggestion', mine.length === 1 && mine[0].id === 'u1' && mine[0].done === 'won' && mine[0].kg == null, mine);
    const o = store['sgp:nba:7'], u1 = o.combos.find(c => c.id === 'u1');
    check('…its result written into its own store (done, legs, when) — the others untouched, removals kept', u1.res?.done === 'won' && u1.res.legs.join() === 'won,won' && u1.res.at > 0 && !o.combos.find(c => c.id === 'u3').res && !!o.combos.find(c => c.id === 'u2').rm, o.combos.map(c => `${c.id}:${c.res?.done || '-'}`));
    const ty = X.sgpTally(G);
    check('…counted under "yours" in the tally, apart from the panel\'s', ty.mine.w === 1 && ty.mine.l === 0, ty.mine);
  }

  // ── 6. the learner's record: L.sgp ─────────────────────────────────────────────────────────────────────────────────────────────────
  {
    const X = load(NAMES, { settings: { minConf: T, learn: true } }), K = X.SGP_KGRID;
    let seed = 7; const rnd = () => ((seed = (seed * 1103515245 + 12345) % 2147483648) / 2147483648);
    // combos whose chance at each κ rises with κ (legs that move together); outcomes drawn at the κ = 0.5 column
    const mk = n => Array.from({ length: n }, (_, i) => { const base = 30 + (i % 5) * 8, kg = K.map(k => Math.min(95, base + 22 * k)), p = kg[2] / 100; return { w: 'best', n: 2 + (i % 3), c: kg[4], ind: base, kg, done: rnd() < p ? 'won' : 'lost' }; });
    const L = { games: 0 };
    X.sgpLearn(L, { live: false, rows: mk(10) }, 'pre', null);
    check('κ: not fitted before 30 combos of the kind (the record keeps their log-likelihood)', L.sgp.kll.pre.n === 10 && L.sgp.kappa?.pre == null, L.sgp.kll.pre.n);
    for (let i = 0; i < 30; i++) X.sgpLearn(L, { live: false, rows: mk(10) }, 'pre', null);
    const k = L.sgp.kappa?.pre;
    check('…fitted from 30 on, near the strength the outcomes were drawn at (0.5), within 0–1.5', Number.isFinite(k) && k >= 0 && k <= 1.5 && Math.abs(k - 0.5) < 0.3, { k, n: L.sgp.kll.pre.n });
    const P = L.sgp.pre, nB = Object.values(P.bands).reduce((s, x) => s + x.n, 0), nS = Object.values(P.size).reduce((s, x) => s + x.n, 0);
    check('…the record: won / lost, bands by the chance said, sizes, the sums and Brier (together against the legs multiplied)', P.w + P.l === 310 && nS === 310 && P.bm > 0 && P.bi > 0 && Object.keys(P.size).every(z => ['2', '3', '4'].includes(z)), { w: P.w, l: P.l, nB, nS });
    check('…the bands fade ×0.99 a reading, as the calibration does (310 counted, fewer kept); the sizes keep the count', nB < 310 && nB > 250, nB);
    const kll0 = L.sgp.kll.pre.n;
    X.sgpLearn(L, { live: false, rows: [{ w: 'mine', n: 2, c: 60, ind: 50, kg: K.map(() => 60), done: 'won' }, { w: 'under', n: 3, c: 44, ind: 30, kg: K.map(() => 44), done: 'lost' }, { w: 'best', n: 2, c: 70, ind: 60, kg: null, done: 'reduced' }, { w: 'best', n: 2, c: 70, ind: 60, kg: null, done: 'open' }] }, 'pre', null);
    check('…yours go to "mine", never into κ; under the bar to "under"; reduced and open are counted apart', L.sgp.mine.w === 1 && L.sgp.under.l === 1 && L.sgp.kll.pre.n === kll0 + 1 && L.sgp.pre.r === 1 && L.sgp.pre.o === 1, { mine: L.sgp.mine.w, under: L.sgp.under.l, kll: L.sgp.kll.pre.n - kll0 });
    X.sgpLearn(L, { live: true, rows: mk(3) }, 'live', null);
    check('…in-game readings have their own record and their own κ', L.sgp.live.w + L.sgp.live.l === 3 && L.sgp.kll.live.n === 3 && L.sgp.kll.pre.n === kll0 + 1);
    L.sgp.mv = X.SGP_MV - 1;
    X.sgpLearn(L, { live: false, rows: [] }, 'pre', null);
    check('…a new model version resets κ and its log-likelihood only (the record and the links stay)', !L.sgp.kappa.pre && !L.sgp.kll.pre && L.sgp.pre.w + L.sgp.pre.l === 310 && L.sgp.mv === X.SGP_MV);
    check('sgpKappaFit: the grid point with the most log-likelihood, pulled toward 1, refined between neighbours, 0–1.5', X.sgpKappaFit(K.map(k => -((k - 1.25) ** 2) * 200)) > 1.1 && X.sgpKappaFit(K.map(k => -((k - 0) ** 2) * 500)) < 0.15 && X.sgpKappaFit(K.map(() => 0)) === 1);
  }

  // ── 7. the links: players' and team numbers against their side's score ─────────────────────────────────────────────────────────────
  {
    const store = { settings: { minConf: T, learn: true } }, X = load(NAMES, store);
    const L0 = X.getLearn('nba'), sums = X.sgpLinks(saved, 'nba', { away: 118, home: 104 }, [
      { player: 'Jayson Tatum', stat: 'PTS', projected: 27.4, actual: 30, low: 20, high: 35 }, { player: 'Jayson Tatum', stat: 'REB', projected: 8.2, actual: 9, low: 5, high: 12 },
      { player: 'Luka Doncic', stat: 'PTS', projected: 31.2, actual: 28, low: 24, high: 40 }, { player: 'Luka Doncic', stat: 'MIN', projected: 37, actual: 38, low: 33, high: 41 }],
      [{ side: 'a', stat: 'threes', projected: 15, actual: 16, low: 11, high: 19 }, { side: 'h', stat: 'threes', projected: 13, actual: 11, low: 9, high: 17 }], L0);
    check('sgpLinks: each player\'s numbers against his side\'s score and the other\'s (p:PTS~own / ~opp), one player\'s pairs (p:PTS+REB~same), team numbers (t:threes~own / ~opp); minutes are no link',
      !!sums && sums['p:PTS~own']?.[0] === 2 && sums['p:PTS~opp']?.[0] === 2 && sums['p:PTS+REB~same']?.[0] === 1 && sums['t:threes~own']?.[0] === 2 && !Object.keys(sums).some(k => /MIN/.test(k)), Object.keys(sums || {}));
    check('…sums of normal scores, all finite', Object.values(sums).every(s => s.length === 6 && s.every(Number.isFinite)));
    check('…never for tennis, UFC or golf, nor without a projected score', X.sgpLinks({ ...saved, sport: 'tennis' }, 'tennis', { away: 2, home: 1 }, [{ player: 'Jayson Tatum', stat: 'PTS', projected: 1, actual: 1 }], []) === null && X.sgpLinks({ ...saved, pred: { ...saved.pred, projected_points: null } }, 'nba', { away: 118, home: 104 }, [{ player: 'Jayson Tatum', stat: 'PTS', projected: 27, actual: 30, low: 20, high: 35 }], []) === null);
    // 60 games where a player's points follow his side's score closely: the link learnt moves from the prior toward it, shrunk by games
    const L = X.getLearn('nba'); L.sgp = { v: 1 };
    let seed = 11; const rnd = () => ((seed = (seed * 1103515245 + 12345) % 2147483648) / 2147483648), nz = () => { let u = 0; for (let i = 0; i < 12; i++) u += rnd(); return u - 6; };
    const rho = n => { for (let i = 0; i < n; i++) { const z = nz(), r = 0.9 * z + Math.sqrt(1 - 0.81) * nz(); X.sgpLinkAdd(L.sgp, { 'p:PTS~own': [1, z, r, z * z, r * r, z * r] }); } X.learnSave('nba', L); return X.sgpLinkRho('nba', 'p:PTS~own', 0.3); };
    const r10 = rho(10), r60 = rho(50);
    check('sgpLinkRho: from the prior (0.3) toward what the games show (0.9), more so the more games — never past it', r10 > 0.3 && r60 > r10 && r60 < 0.9, { r10, r60 });
    const T2 = { link: {} }; for (let i = 0; i < 130; i++) X.sgpLinkAdd(T2, { [`p:X${i}~own`]: [1, 0, 0, 1, 1, 0] }); X.sgpLinkAdd(T2, { 'p:X5~own': [1, 0, 0, 1, 1, 0] });
    check('…at most 120 links kept, the most games first', Object.keys(T2.link).length === 120 && T2.link['p:X5~own']?.g === 2);
  }

  // ── 8. the learner's inputs kept with the review: the combos and links travel with it ──────────────────────────────────────────────
  {
    const X = load(NAMES, { settings: { minConf: T, learn: true } });
    const g = { sgp: { live: false, rows: [{ w: 'best', n: 2, c: 64, ind: 55, done: 'won', kg: [1, 2, 3, 4, 5, 6, 7] }, { w: 'mine', n: 3, c: 40, ind: 30, done: 'lost', kg: null }] }, sgpLinks: { 'p:PTS~own': [1, 0.5, 0.2, 0.25, 0.04, 0.1] } };
    const I = X.learnInputs(g, 'pre'), B = X.learnInputsBack(JSON.parse(JSON.stringify(I)));
    check('learnInputs / learnInputsBack: the combos (w, kind, size, chances, end, κ grid) and the links come back as they went — and a review made by 1.32 is marked (sv)', I.sv === 1 && B.sgp.rows.length === 2 && B.sgp.rows[0].kg.join() === '1,2,3,4,5,6,7' && B.sgp.rows[1].w === 'mine' && B.sgp.rows[1].done === 'lost' && B.sgp.live === false && B.sgpLinks['p:PTS~own'][0] === 1, B);
    const B0 = X.learnInputsBack({ kind: 'pre' });
    check('…a review from before has none', B0.sgp === null && B0.sgpLinks === null);
  }

  // ── 9. 📈 and the Results tab ──────────────────────────────────────────────────────────────────────────────────────────────────────
  {
    const X = load(NAMES, { settings: { minConf: T, learn: true } }), K = X.SGP_KGRID, L = {};
    for (let i = 0; i < 12; i++) X.sgpLearn(L, { live: false, rows: [{ w: 'best', n: 2 + (i % 3), c: 64, ind: 55, kg: K.map(() => 64), done: i % 3 ? 'won' : 'lost' }, { w: 'under', n: 3, c: 44, ind: 30, kg: K.map(() => 44), done: 'lost' }] }, 'pre', null);
    X.sgpLearn(L, { live: false, rows: [{ w: 'mine', n: 2, c: 60, ind: 50, kg: null, done: 'won' }] }, 'pre', null);
    const line = X.sgpRecLine(L);
    // (1.84.21, R-083 — his "The record says what was expected", Dec 24 2026: "8-4, expected 7.7")
    check('📈: "Same-game combos the panel suggested (graded by the script …; never a price)": the record, what it said, multiplied out, by size, a band with 5+, Brier against multiplying, under your bar, yours kept apart',
      /^Same-game combos the panel suggested \(graded by the script on Real's final box; chances from the readings' own numbers, never a price\): before the game 8-4, expected 7\.7 \(67%\) · said 64% on average · the legs multiplied out: 55%/.test(line) && /2 legs \d+-\d+/.test(line) && /said 60–69% → came in \d+% \(\d+\)/.test(line) && /Brier \d\.\d\d against \d\.\d\d multiplying the legs/.test(line) && /under your bar 0-12, expected 5\.3 \(said 44%\)/.test(line) && /yours 1-0, expected 0\.6 \(kept apart: chosen with the game in view\)/.test(line) && !odd(line), line);
    check('…nothing before any combo was graded', X.sgpRecLine({}) === '' && X.sgpRecLine({ sgp: { v: 1 } }) === '');
    const G = X.gradeSgp(saved, 'nba', FIN, STATS, false, [], null), ty = X.sgpTally(G), h = X.sgpResHtml(ty, saved);
    check('Results: "Same-game combos: the panel\'s W-L at your bar (made at …)", under the bar, one row a combo with its legs\' marks — no NaN', /<b>Same-game combos: the panel's \d+-\d+, expected [\d.]+<\/b> at your bar \(made at \d+%/.test(h) && /under the bar \d+-\d+/.test(h) && (h.match(/class="row/g) || []).length === ty.rows.length && /never a price/.test(h) && !odd(h), h.slice(0, 300));
    check('…a reading with combos reviewed by an older panel says so; one without combos shows nothing', /Combos: not graded — reviewed by an older version of the panel\./.test(X.sgpResHtml(undefined, { ...saved, graded: { at: 1 } })) && X.sgpResHtml(undefined, { ...saved, sgp: null, graded: { at: 1 } }) === '');
  }

  // ── 10. the seed: pre-game reviews made before 1.32 give their links once ──────────────────────────────────────────────────────────
  {
    const store = { settings: { minConf: T, learn: true } }, X = load(NAMES, store);
    const pb = { live: false, rows: [['Jayson Tatum', 'PTS', 27.4, 30, 20, 35], ['Luka Doncic', 'PTS', 31.2, 28, 24, 40], ['Jayson Tatum', 'REB', 8.2, 9, 5, 12]] };
    const old = (i, extra = {}) => ({ ...deep(saved), sgp: undefined, at: 1000 + i, graded: { at: 2000 + i, picks: [], final: { away: 110 + i, home: 104 }, tables: null, learn: { kind: 'pre', pb, ...extra } } });
    for (let i = 0; i < 4; i++) store[`pred:nba:${50 + i}`] = old(i);
    store['pred:nba:60'] = old(9, { sv: 1 }); // (reviewed by 1.32: its links went through updateLearn)
    store['pred:nba:61:live'] = old(10); // (an in-game reading: no links)
    while (X.learnWalkStep(50)) { /* the walk */ }
    const L = X.getLearn('nba'), e = L.sgp?.link?.['p:PTS~own'];
    check('the seed: the walk sums the links of the pre-game reviews made before 1.32 (4 games), never one 1.32 counted nor an in-game one — then marks it done', L.sgp?.seeded === 1 && e?.g === 4 && e.n === 8 && !!L.sgp.link['p:PTS+REB~same'], { seeded: L.sgp?.seeded, e });
    const X2 = load(NAMES, store); while (X2.learnWalkStep(50)) { /* again, a day later in another tab */ }
    check('…only once a sport (another walk adds nothing)', X2.getLearn('nba').sgp.link['p:PTS~own'].g === 4);
  }

  // ── 11. a whole review end to end ──────────────────────────────────────────────────────────────────────────────────────────────────
  for (const slot of ['', ':live']) {
    const store = { settings: { minConf: T, learn: true, apiKey: 'sk-ant-test', dailyBudget: 50, auto: true, model: 'claude-sonnet-5-5' } }, gets = [], bodies = [];
    const fin = { ...FIN, id: 78 };
    const fetch = async (url, init) => { const p = new URL(url).pathname; gets.push((init && init.method) || 'GET'); const body = /\/light$/.test(p) ? { game: fin } : /\/stats$/.test(p) ? STATS : {}; return { status: 200, ok: true, headers: { get: () => null }, json: async () => body }; };
    const R = load(['gradeOne', 'wrappedFetch', 'getLearn', 'diag'], store, { fetch, win: { XMLHttpRequest: class { open() {} setRequestHeader() {} send() {} } }, setTimeout: (fn, ms) => (ms >= 8000 ? 0 : setTimeout(fn, Math.min(ms, 3))),
      claude: body => { bodies.push(JSON.stringify(body)); return { picks: [{ ref: 'T1', type: 'team', market: 'Moneyline', pick: 'BOS', confidence: 68, result: 'win', actual: 'BOS by 14' }], projections: [], misses: [], reads: [], summary: 's', playbook: [] }; } });
    await R.wrappedFetch('https://web.realapp.com/livefeed/all/feed', { headers: { 'real-request-token': 'dummy' } });
    const key = `pred:nba:78${slot}`, s = { ...deep(saved), at: Date.now() - 4 * 3600e3, ...(slot ? { live: { away: 60, home: 52, period: '3rd', pnum: 3 }, frac: 0.4, fracRaw: 0.4 } : {}) };
    store[key] = s;
    store['sgp:nba:78'] = { v: 1, open: null, combos: [{ id: 'u9', slot: slot ? 'live' : 'pre', at: s.at, legs: [{ ref: 'T1', c: 68 }, { ref: 'T3', c: 70 }], c: 52, ind: 48, made: 1, ed: 2 }] };
    const ok = await R.gradeOne(key, s), gr = store[key].graded, L = R.getLearn('nba');
    const where = slot ? 'in-game' : 'pre-game';
    check(`a ${where} review end to end: graded.sgp on the reading (the panel's and yours), prep dropped from the saved combos — GET only to Real, one call to Claude`, ok && !!gr?.sgp && gr.sgp.sug.w + gr.sgp.sug.l + gr.sgp.under.w + gr.sgp.under.l > 0 && gr.sgp.mine.w === 1 && !store[key].sgp.prep && store[key].sgp.list.length === saved.sgp.list.length && gets.every(x => x === 'GET') && bodies.length === 1, { ok, sgp: gr?.sgp && { sug: gr.sgp.sug, mine: gr.sgp.mine }, prep: !!store[key].sgp?.prep, gets: gets.length, calls: bodies.length });
    check(`…the review's request holds nothing of the combos (no sgp, no "combo", no suggestion's id)`, !/sgp|combo|together|"kg"/i.test(bodies[0] || '') && !saved.sgp.list.some(x => (bodies[0] || '').includes(x.id)));
    const rec = slot ? L.sgp?.live : L.sgp?.pre;
    check(`…the learner: L.sgp.${slot ? 'live' : 'pre'} counted, yours under "mine"; ${slot ? 'no links from an in-game reading' : 'the links of its players and team numbers'}; kept with the review (sg / sr / sv)`,
      !!rec && rec.w + rec.l > 0 && L.sgp.mine?.w === 1 && (slot ? !L.sgp.link || !Object.keys(L.sgp.link).length : !!L.sgp.link?.['p:PTS~own']) && Array.isArray(gr.learn.sg) && gr.learn.sv === 1 && (slot ? gr.learn.sr === null : !!gr.learn.sr), { rec, link: Object.keys(L.sgp?.link || {}).slice(0, 4), sr: !!gr.learn.sr });
    check('…your combo\'s result in its own store', store['sgp:nba:78'].combos[0].res?.done === 'won');
    check('…nothing about the combos in the problem log', !kinds(R).some(k => /combo/i.test(k)), kinds(R));
  }

  done();
})();
