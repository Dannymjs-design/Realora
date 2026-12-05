// 1.32 — same-game combos, the learner across tabs and versions (docs/SGP-SPEC.md §8, §12): two tabs count one review's combos once; a review
// whose learner write was missed is put back by the daily walk (learnReconcile) with its combos and links — once; a tab on an older
// version (main's) that loads and saves the record keeps L.sgp; the links at 60 games move from the prior to what the games show by the
// rule (SGP_LINK_K), at 3 games stay near the prior; learnBlock says nothing of the combos.
//   node tests/v132_sgp_learn_unit.js
const path = require('path'), cp = require('child_process');
const { load, check, done } = require('./_script');

const NAMES = ['updateLearn', 'getLearn', 'learnSave', 'learnInputs', 'learnInputsBack', 'learnWalkStep', 'LW', 'sgpLinkAdd', 'sgpLinkRho', 'SGP_LINK_K', 'learnBlock', 'sgpRecLine', 'diag'];
const KEY = 'pred:nba:7', AT = Date.parse('2026-12-01T03:00:00Z'), GAT = AT + 3 * 3600e3;
const rows = [
  { w: 'best', n: 2, c: 71, ind: 64, done: 'won', kg: [-1.2, -1.1, -1.0, -0.98, -1.0, -1.05, -1.1] },
  { w: 'best', n: 3, c: 62, ind: 51, done: 'lost', kg: [-0.9, -0.92, -0.95, -0.97, -1.0, -1.02, -1.05] },
  { w: 'under', n: 2, c: 48, ind: 41, done: 'won', kg: null },
  { w: 'mine', n: 2, c: 66, ind: 60, done: 'reduced', kg: null },
];
const links = { 'p:pts~own': [8, 1.2, 0.9, 7.5, 8.1, 3.4], 'p:reb~opp': [8, -0.4, 0.2, 6.9, 7.7, -1.1] };
const g0 = () => ({ picks: [], projections: [], misses: [], tables: null, sgp: { live: false, rows: rows.map(x => ({ ...x, kg: x.kg ? [...x.kg] : null })) }, sgpLinks: JSON.parse(JSON.stringify(links)) });
const saved = () => ({ at: AT, bar: 60, label: 'BOS @ DAL', pred: { team_picks: [], player_props: [] } });
const sgpOf = store => store['learn:nba']?.sgp;
const counts = S => (S ? { pre: S.pre && [S.pre.w, S.pre.l, S.pre.r, S.pre.o], under: S.under && [S.under.w, S.under.l], mine: S.mine && [S.mine.w, S.mine.l, S.mine.r], links: Object.fromEntries(Object.entries(S.link || {}).map(([k, v]) => [k, v.g])) } : null);

(async () => {
  // ── 1. two tabs, one review ───────────────────────────────────────────────────────────────────────────────────────────────────────
  {
    const store = {}, A = load(NAMES, store), B = load(NAMES, store);
    const r1 = A.updateLearn('nba', 'pre', g0(), saved(), KEY, GAT), c1 = JSON.stringify(counts(sgpOf(store)));
    const r2 = B.updateLearn('nba', 'pre', g0(), saved(), KEY, GAT), c2 = JSON.stringify(counts(sgpOf(store)));
    check('tab A counts the review\'s combos: the panel\'s at the bar (1 won, 1 lost), under the bar (1 won), yours (1 reduced), the links (1 game each)', r1.saved && !r1.dup && c1 === JSON.stringify({ pre: [1, 1, 0, 0], under: [1, 0], mine: [0, 0, 1], links: { 'p:pts~own': 1, 'p:reb~opp': 1 } }), c1);
    check('tab B, the same review: counted already — nothing written, the combos and links counted once', r2.dup && c2 === c1, c2);
  }

  // ── 2. a missed learner write put back by the daily walk, once ──────────────────────────────────────────────────────────────────
  {
    const store = {}, X = load(NAMES, store);
    const G = { at: GAT, picks: [], projections: [], misses: [], tables: null, final: { away: 104, home: 112 } };
    G.learn = X.learnInputs({ ...g0(), projBox: null }, 'pre');
    store[KEY] = { ...saved(), graded: G };
    check('the review keeps its combos and links with its learner inputs (learnInputs: sg, sr, sv)', Array.isArray(G.learn.sg) && G.learn.sg.length === 4 && !!G.learn.sr && G.learn.sv === 1);
    while (X.learnWalkStep()) { /* the walk, in slices */ }
    const c1 = JSON.stringify(counts(sgpOf(store)));
    check('the daily walk puts the missed write back — the combos and links counted as the review had them', c1 === JSON.stringify({ pre: [1, 1, 0, 0], under: [1, 0], mine: [0, 0, 1], links: { 'p:pts~own': 1, 'p:reb~opp': 1 } }) && sgpOf(store).seeded === 1, c1);
    X.LW.day = null; while (X.learnWalkStep()) { /* the next day's walk */ }
    check('the next day\'s walk adds nothing (counted once)', JSON.stringify(counts(sgpOf(store))) === c1, counts(sgpOf(store)));
    const Y = load(NAMES, store); while (Y.learnWalkStep()) { /* another tab's walk */ }
    check('another tab\'s walk adds nothing either', JSON.stringify(counts(sgpOf(store))) === c1);
  }

  // ── 3. a tab on main's version loads and saves the record: L.sgp stays ─────────────────────────────────────────────────────────
  {
    let old = null; try { old = cp.execSync('git show origin/main:real-predictor.user.js', { cwd: path.join(__dirname, '..'), encoding: 'utf8', maxBuffer: 64e6, stdio: ['ignore', 'pipe', 'ignore'] }); } catch { old = null; }
    if (!old || /function sgpLearn/.test(old)) check('(no copy of main from before the combos here — the older tab\'s write is checked where there is one)', true);
    else {
      const store = {}, N = load(NAMES, store), O = load(['getLearn', 'learnSave', 'updateLearn'], store, { src: old });
      N.updateLearn('nba', 'pre', g0(), saved(), KEY, GAT);
      const before = JSON.stringify(sgpOf(store));
      const Lo = O.getLearn('nba'); Lo.games = (+Lo.games || 0) + 1; O.learnSave('nba', Lo);
      O.updateLearn('nba', 'pre', { picks: [], projections: [], misses: [], tables: null }, { ...saved(), at: AT + 1 }, 'pred:nba:8', GAT + 1);
      check('a tab on main\'s version (no combos) loads, saves and counts a review of its own — L.sgp is still there, untouched', JSON.stringify(sgpOf(store)) === before && !!sgpOf(store)?.pre, { before: before.slice(0, 80), after: JSON.stringify(sgpOf(store) || null).slice(0, 80) });
      const N2 = load(NAMES, store), L2 = N2.getLearn('nba');
      check('…and the next 1.32 tab reads it as it was (its games counted by both)', JSON.stringify(L2.sgp) === before && +L2.games >= 2);
    }
  }

  // ── 4. the links: from the prior toward what the games show, by SGP_LINK_K ─────────────────────────────────────────────────────
  {
    // synthetic pairs at a true ρ of 0.5, 12 a game (two normal scores each: x, y = ρx + √(1−ρ²)z), a fixed generator
    let s = 12345; const rnd = () => ((s = (s * 1103515245 + 12345) % 2147483648) / 2147483648), nrm = () => { let u = 0, v = 0; while (u === 0) u = rnd(); while (v === 0) v = rnd(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v); };
    const game = rho => { const a = [0, 0, 0, 0, 0, 0]; for (let i = 0; i < 12; i++) { const x = nrm(), y = rho * x + Math.sqrt(1 - rho * rho) * nrm(); a[0]++; a[1] += x; a[2] += y; a[3] += x * x; a[4] += y * y; a[5] += x * y; } return a; };
    const run = (n, rho) => { const store = {}, X = load(NAMES, store), L = X.getLearn('nba'); L.sgp = { v: 1 }; let raw = [0, 0, 0, 0, 0, 0]; for (let i = 0; i < n; i++) { const a = game(rho); raw = raw.map((v, j) => v + a[j]); X.sgpLinkAdd(L.sgp, { 'p:pts~own': a }); } X.learnSave('nba', L); return { X, L, raw }; };
    const pear = a => { const n = a[0], vx = a[3] - a[1] * a[1] / n, vy = a[4] - a[2] * a[2] / n, c = a[5] - a[1] * a[2] / n; return c / Math.sqrt(vx * vy); };
    const at = x => 0.5 * Math.log((1 + x) / (1 - x));
    const r60 = run(60, 0.5), K = r60.X.SGP_LINK_K, rhoA = r60.X.sgpLinkRho('nba', 'p:pts~own', 0.5), rhoB = r60.X.sgpLinkRho('nba', 'p:pts~own', 0.3);
    const want = Math.tanh((60 * at(pear(r60.raw)) + K * at(0.3)) / (60 + K));
    check(`60 games at ρ .5 (the sample's own ${pear(r60.raw).toFixed(3)}), the prior .5: within .45–.55`, rhoA >= 0.45 && rhoA <= 0.55, rhoA);
    check(`…the prior .3: shrunk by the rule — tanh((60·atanh r + ${K}·atanh .3) / (60 + ${K})) = ${want.toFixed(4)}, between the prior and the games`, Math.abs(rhoB - want) < 1e-3 && rhoB > 0.3 && rhoB < pear(r60.raw), rhoB);
    check('…the record counts games (g 60), not pairs', r60.L.sgp.link['p:pts~own'].g === 60 && r60.L.sgp.link['p:pts~own'].n === 720);
    const r3 = run(3, 0.5), rho3 = r3.X.sgpLinkRho('nba', 'p:pts~own', 0.3);
    check('3 games: near the prior (within .05 of .3)', Math.abs(rho3 - 0.3) < 0.05, rho3);
  }

  // ── 5. learnBlock never speaks of the combos; 📈 does ────────────────────────────────────────────────────────────────────────────
  {
    const store = {}, X = load(NAMES, store); X.updateLearn('nba', 'pre', g0(), saved(), KEY, GAT);
    const lb = String(X.learnBlock('nba')), line = String(X.sgpRecLine(X.getLearn('nba')) || '');
    check('learnBlock (what the next reading and picks step are told): nothing of the combos', !/combo|sgp|same-game|parlay/i.test(lb));
    check('📈\'s line says the record, never a price or a %-to-hit', /Same-game combos/.test(line) && !/NaN|undefined|value|fair price|odds/i.test(line), line.slice(0, 200));
    check('nothing in the problem log', !Object.values(X.diag.items || {}).length, Object.values(X.diag.items || {}).map(x => x.kind));
  }
  done();
})();
