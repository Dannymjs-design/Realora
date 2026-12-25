// 1.58.4 — pre-game picks run high (the user, on his first backtest pack: "lets fix the pre-game picks running high"). Every sport's
// reviewed pre-game picks pooled; one factor k fitted to them (hit against said, both from 50; bounded 0.8–1, weighed by readings, none
// under PS_READS); a pre-game reading's own picks said at 50 + k × (c − 50), each keeping what it was (ps0 / alt_ps0). Derived from the
// saved readings like the scorecard (the daily walk rebuilds it, a review adds itself). The fixtures are made up.
// Run: node tests/v1584_unit.js   (V1584_FILE=<an older copy> runs it on one)
'use strict';
const { load } = require('./_script');
const fs = require('fs'), path = require('path'), { execFileSync } = require('child_process');
const FILE = process.env.V1584_FILE || path.join(__dirname, '..', 'real-predictor.user.js');
const SRC = fs.readFileSync(FILE, 'utf8');
let n = 0, bad = 0;
const check = (what, ok, info) => { n++; if (!ok) bad++; console.log(`${ok ? 'ok   ' : 'WRONG'} ${what}${ok ? '' : ` → ${typeof info === 'string' ? info : JSON.stringify(info)}`}`); };
const done = () => { console.log(`${n} checks, ${bad} wrong`); process.exit(bad ? 1 : 0); };
const strip = h => String(h).replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
const has = x => new RegExp(`(?:function |const |let )${x}\\b`).test(SRC);
const L0 = (names, store = {}) => load(names, store, { file: FILE });
const DAY = 864e5, now = Date.now();
if (!has('psK')) { check('1.58.4: the pre-game shrink exists (psK)', false, 'none'); done(); }

const names = { a: ['BOS', 'Celtics'], h: ['DAL', 'Mavericks'] };
/** A reviewed reading: two team picks (one with Claude's safer line, one with the script's), a prop, the winner; `won(i)` decides each. */
const mk = (i, { slot = '', live = null, won = () => true, conf = [76, 66, 72], ps0 = null } = {}) => {
  const pred = { winner: { team: 'BOS', win_probability: 61 }, projected_points: { away: 112, home: 108 },
    team_picks: [{ market: 'Total Points', pick: 'Over 215.5', confidence: conf[0], team: 'game', counts: 'score', reason: 'r', against: 'a', alt_pick: 'Over 210.5', alt_confidence: 86, ...(ps0 ? { ps0: ps0[0], alt_ps0: ps0[1] } : {}) },
      { market: 'Spread', pick: 'BOS -3.5', confidence: conf[1], team: 'BOS', counts: 'score', reason: 'r', against: 'a', alt_pick: 'BOS +1.5', alt_confidence: 84, alt_auto: true },
      { market: 'Moneyline', pick: 'BOS', confidence: 61, team: 'BOS', counts: 'score', own: 'winner', reason: 'r', against: 'a' }],
    player_props: [{ player: 'Jayson Tatum', market: 'Points', pick: 'over', line: 27.5, confidence: conf[2], reason: 'r', against: 'a' }], player_projections: [] };
  const R = (ref, type, c) => ({ ref, type, result: won(ref, i) ? 'win' : 'loss', confidence: c });
  return [`pred:nba:${1000 + i}${slot}`, { at: now - (80 - i) * DAY, ver: '1.58.3', kind: slot ? 'live' : 'pre', sport: 'nba', names, bar: 60, live, start: new Date(now - (80 - i) * DAY + 3600e3).toISOString(), pred,
    graded: { at: now - (80 - i) * DAY + 5 * 3600e3, picks: [R('W', 'winner', 61), R('T1', 'team', conf[0]), R('T1A', 'alt', 86), R('T2', 'team', conf[1]), R('T2A', 'alt', 84), R('T3', 'team', 61), R('P1', 'prop', conf[2])], learn: { kind: 'pre' }, learned: 1 } }];
};

(async () => {
  // ── which picks the pool takes ────────────────────────────────────────────────────────────────────────────────────────────
  { const S = L0(['psRows']);
    const [k, r] = mk(1, { won: ref => ref !== 'P1' }), rows = S.psRows(k, r);
    check('a reviewed pre-game reading gives its own picks: the two team lines, Claude\'s safer line and the prop — never the script\'s safer line, the winner or a row the panel made', Array.isArray(rows) && rows.length === 4 && JSON.stringify(rows.map(x => x[0]).sort()) === JSON.stringify([66, 72, 76, 86]) && rows.find(x => x[0] === 72)[1] === 0, rows);
    const [k2, r2] = mk(2, { ps0: [80, 90], conf: [77, 66, 72] });
    check('…each by what it was before the shrink (ps0 / alt_ps0), so the pool never learns from its own correction', JSON.stringify(S.psRows(k2, r2).map(x => x[0]).sort()) === JSON.stringify([66, 72, 80, 90]), S.psRows(k2, r2));
    check('an in-game reading, a pre-game slot read live ("First look"), a review set aside or none: nothing', S.psRows(...mk(3, { slot: ':live', live: { period: 2 } })) === null && S.psRows(mk(4)[0], { ...mk(4)[1], live: { period: 1 } }) === null && S.psRows(mk(5)[0], { ...mk(5)[1], graded: { ...mk(5)[1].graded, void: 1 } }) === null && S.psRows('pred:nba:6', { at: 1, pred: { team_picks: [] } }) === null); }

  // ── the factor ───────────────────────────────────────────────────────────────────────────────────────────────────────────
  { const S = L0(['psK', 'psPut', 'psEmpty', 'PS_READS', 'PS_R0', 'PS_MIN']);
    const pool = (reads, said, hitPct) => { const P = S.psEmpty(); for (let i = 0; i < reads; i++) { const L = []; for (let j = 0; j < 20; j++) L.push([said, (i * 20 + j) % 100 < hitPct ? 1 : 0]); S.psPut(P, L); } return P; };
    check('none under PS_READS readings (11 readings of picks said 75 that hit 65: k = 1)', S.psK(pool(S.PS_READS - 1, 75, 65)) === 1);
    const k40 = S.psK(pool(40, 75, 65)), raw = 15 / 25, w = 40 / (40 + S.PS_R0);
    check('40 readings said 75, hit 65: k = 1 + (0.6 − 1) × 40/50 = 0.68 → bounded at PS_MIN 0.8 first: 1 + (0.8 − 1) × 0.8 = 0.84', Math.abs(k40 - (1 + (Math.max(S.PS_MIN, raw) - 1) * w)) < 0.002 && k40 === 0.84, k40);
    const k2 = S.psK(pool(40, 75, 72));
    check('said 75, hit 72: k ≈ 1 + (0.88 − 1) × 0.8 = 0.904', Math.abs(k2 - 0.904) < 0.002, k2);
    check('picks that hit MORE than they said: never lifted (k stays 1)', S.psK(pool(40, 70, 80)) === 1);
    check('an empty or broken pool: 1', S.psK(null) === 1 && S.psK({ r: 50, b: {} }) === 1 && S.psK({ r: 50, b: { '70-74': { n: 0, hit: 0, sum: 0 } } }) === 1); }

  // ── a reading's picks ───────────────────────────────────────────────────────────────────────────────────────────────────
  { const S = L0(['psApply']), pred = mk(1)[1].pred;
    const k = S.psApply(pred, 0.9), t = pred.team_picks;
    check('a pre-game reading at k 0.9: Over 215.5 76 → 73, Claude\'s safer line 86 → 82, the prop 72 → 70, the spread 66 → 64', k === 0.9 && t[0].confidence === 73 && t[0].alt_confidence === 82 && pred.player_props[0].confidence === 70 && t[1].confidence === 64, [t[0].confidence, t[0].alt_confidence, pred.player_props[0].confidence, t[1].confidence]);
    check('…each keeps what it was (ps0 / alt_ps0)', t[0].ps0 === 76 && t[0].alt_ps0 === 86 && pred.player_props[0].ps0 === 72);
    check('…the script\'s safer line (its own table), a row the panel made and the winner\'s chance are left as they were', t[1].alt_confidence === 84 && t[1].alt_ps0 == null && t[2].confidence === 61 && t[2].ps0 == null && pred.winner.win_probability === 61);
    S.psApply(pred, 0.9);
    check('…applied twice it is the same (from what it was, never shrunk twice)', t[0].confidence === 73 && t[0].alt_confidence === 82);
    const p2 = mk(2)[1].pred; check('k 1 (no pool yet): nothing moves, nothing marked', S.psApply(p2, 1) === null && p2.team_picks[0].confidence === 76 && p2.team_picks[0].ps0 == null); }

  // ── the review of this change ──────────────────────────────────────────────────────────────────────────────────────────
  { const S = L0(['psApply']), pred = mk(1)[1].pred;
    pred.player_props[0].alt_line = 'over 24.5'; pred.player_props[0].alt_confidence = 84;
    pred.team_picks.push({ market: 'Moneyline', pick: 'BOS', confidence: 64, team: 'BOS', counts: 'score', reason: 'r', against: 'a' });
    S.psApply(pred, 0.9);
    check('(review) a prop\'s safer line (alt_line, not alt_pick) is shrunk like the pool counts it: 84 → 81', pred.player_props[0].alt_confidence === 81 && pred.player_props[0].alt_ps0 === 84, pred.player_props[0]);
    check('(review) Claude\'s own who-wins pick is left beside the winner\'s chance (never two numbers for one outcome)', pred.team_picks[3].confidence === 64 && pred.team_picks[3].ps0 == null, pred.team_picks[3]);
    check('…and what the shrink made is kept (ps1), so the panel can name it', pred.team_picks[0].ps1 === 73 && pred.team_picks[0].alt_ps1 === 82); }
  { const S = L0(['gradedPick', 'refMap']);
    const pred = { team_picks: [{ market: 'Total Points', pick: 'Over 215.5', confidence: 73, ps0: 76, alt_pick: 'Over 210.5', alt_confidence: 82, alt_ps0: 86 }] }, items = S.refMap(pred);
    const a = S.gradedPick(items, { ref: 'T1' }), b = S.gradedPick(items, { ref: 'T1A' });
    check('(review) the learner records Claude\'s number before the shrink, never the shrunk one (the track record would else learn from the correction)', a.conf === 76 && b.conf === 86, [a.conf, b.conf]);
    pred.team_picks[0].raw_confidence = 70;
    check('…and the track record\'s own raw number first, as before', S.gradedPick(items, { ref: 'T1' }).conf === 70); }
  { const S = L0(['freshAlt', 'withRefs']);
    const t = S.freshAlt({ pick: 'x', alt_ps0: 86, alt_ps1: 82, alt_confidence: 82 });
    check('(review) a new safer line drops the old one\'s shrink marks', t.alt_ps0 == null && t.alt_ps1 == null);
    const c = S.withRefs({ team_picks: [{ pick: 'Over 215.5', confidence: 73, ps0: 76, ps1: 73, alt_ps0: 86, alt_ps1: 82 }] });
    check('(review) the review is shown the pick as it was given — the shrink\'s marks taken out', !['ps0', 'ps1', 'alt_ps0', 'alt_ps1'].some(k => k in c.team_picks[0]), c.team_picks[0]); }
  { const S = L0(['calTxt']);
    const a = strip(S.calTxt({ confidence: 73, ps0: 76, ps1: 73 })), b = strip(S.calTxt({ confidence: 73, raw_confidence: 71, ps0: 76, ps1: 73 }));
    check('(review) the panel names the shrink as its own step, never as the track record', /Claude said 76% · pre-game picks run high → 73%/.test(a) && !/track record/.test(a), a);
    check('…and both when both moved it: Claude 71 · track record → 76 · pre-game → 73', /Claude said 71% · track record → 76% · pre-game picks run high → 73%/.test(b), b); }

  // ── the pool: a review adds itself once; the daily walk rebuilds it whole ───────────────────────────────────────────────────
  { const store = { settings: { minConf: 60, learn: true, slim: false } };
    for (let i = 0; i < 30; i++) { const [k, v] = mk(i, { won: (ref, j) => !(ref === 'P1' || (ref === 'T1' && j % 3 === 0) || (ref === 'T1A' && j % 7 === 0)) }); store[k] = v; }
    for (let i = 30; i < 34; i++) { const [k, v] = mk(i, { slot: ':live', live: { period: 2 } }); store[k] = v; }
    const S = L0(['learnWalkStep', 'psGet', 'psNote', 'psK', 'psLine', 'scGet'], store);
    let guard = 0; while (S.learnWalkStep(20) && guard++ < 50);
    const P = store.preshrink;
    check('after the walk: 30 pre-game readings in the pool (the in-game ones not), 4 picks each', P && P.r === 30 && Object.values(P.b).reduce((a, b) => a + b.n, 0) === 120, P && { r: P.r, n: Object.values(P.b).reduce((a, b) => a + b.n, 0) });
    const k = S.psK(P);
    check('…the factor is under 1 (they said 75 on average and hit about 64)', k < 1 && k >= 0.8, k);
    const [k2, v2] = mk(90); store[k2] = v2; S.psNote(k2, v2); const r1 = store.preshrink.r; S.psNote(k2, v2);
    check('a review landing adds itself at once — once', r1 === 31 && store.preshrink.r === 31 && store.preshrink.add[k2] === 1);
    const S2 = L0(['learnWalkStep'], store); guard = 0; while (S2.learnWalkStep(20) && guard++ < 50);
    check('the next walk rebuilds it from the saved readings: nothing lost, nothing doubled', store.preshrink.r === 31 && Object.keys(store.preshrink.add).length === 0, store.preshrink.r);
    const line = strip(S.psLine());
    check('📈 says it: every sport together, the readings, what the picks said and hit, how far a pre-game pick is brought in', /Pre-game picks ?, every sport together: 31 reviewed readings, 124 picks said \d+\.\d% and hit \d+\.\d%/.test(line) && /nearer 50% \(a 75% reads \d+%\)/.test(line), line);
    check('the pool is numbers only (bands, counts)', !/[A-Za-z]{5,}/.test(JSON.stringify({ b: store.preshrink.b, r: store.preshrink.r }))); }

  // ── the reading step, the review, the pack ──────────────────────────────────────────────────────────────────────────────
  { const a = SRC.indexOf('async function readingSteps'), body = SRC.slice(a, SRC.indexOf('\n  }\n', SRC.indexOf('// 7) 1.29', a)));
    // (1.91.0: behind MP_ON, for the three numbers stand in its place)
    const iPs = body.indexOf('psApply(res.pred)'), iRange = body.indexOf('rangeCheck(res.pred'), iFill = body.indexOf('fillAlts(res.pred'), iCal = body.indexOf('calibrate(res.pred');
    check('a pre-game reading only (kind pre, the game not live): right after the track record, before the safer lines are made (review: a 61 brought under the bar after fillAlts had none) and the range check', iPs > 0 && iPs > iCal && iPs < iFill && iPs < iRange && /if \((?:!MP_ON && )?kind === 'pre' && !liveG && settings\.learn\) \{ try \{ psApply\(res\.pred\); \}/.test(body), { iPs, iCal, iFill, iRange });
    check('(review) with ⚙ "Learn" off, no shrink — like the track record', /kind === 'pre' && !liveG && settings\.learn\) \{ try \{ psApply/.test(body));
    check('a review adds itself (psNote beside the scorecard\'s scNote)', /scNote\(key, fin\); psNote\(key, fin\);/.test(SRC));
    const S = L0(['btRow', 'tagBets', 'settings'], { settings: { minConf: 60, learn: true } });
    const [k, r] = mk(7, { ps0: [80, 90], conf: [73, 66, 72] }); r.pred.team_picks[0].alt_confidence = 82;
    const row = S.btRow(k, r), by = Object.fromEntries(row.p.map(p => [p[0], p]));
    check('the backtest pack keeps the number before the shrink as a pick\'s 9th field, only where it moved', by.T1[2] === 73 && by.T1[8] === 80 && by.T1A[2] === 82 && by.T1A[8] === 90 && by.P1.length === 8, { T1: by.T1, T1A: by.T1A, P1: by.P1 }); }

  // ── the backtest tool replays it ───────────────────────────────────────────────────────────────────────────────────────
  { const os = require('os'), dir = fs.mkdtempSync(path.join(os.tmpdir(), 'bt1584-')), f = path.join(dir, 'pack.json');
    const rows = []; for (let i = 0; i < 40; i++) rows.push({ k: `nba:${i}`, sp: 'nba', kd: 'pre', lv: 0, at: i * 1000, ga: i * 1000 + 1, st: 0, ver: '1.58.3', bar: 60, md: 'm',
      p: Array.from({ length: 20 }, (_, j) => [`T${j + 1}`, 'total', 76, 76, null, (i * 20 + j) % 100 < 66 ? 1 : 0, 1, '']) });
    fs.writeFileSync(f, JSON.stringify({ realPredictorBacktest: 1, ver: '1.58.3', at: '2026-12-08', n: rows.length, of: rows.length, rows }));
    let out = ''; try { out = execFileSync('node', [path.join(__dirname, '..', 'tools', 'backtest.js'), f, '--set', 'PS_R0=20'], { encoding: 'utf8' }); } catch (e) { out = String(e.stdout || e.message); }
    const sec = out.slice(out.indexOf('6. THE PRE-GAME SHRINK'));
    const br = name => +((new RegExp(`${name}\\s+Brier (\\d\\.\\d+)`).exec(sec) || [])[1]);
    check('tools/backtest.js section 6: picks said 76 that hit 66 — the shrink, replayed in review order, scores truer than the picks as they were', /6\. THE PRE-GAME SHRINK, REPLAYED IN REVIEW ORDER \(1\.58\.4: 800 pre-game picks/.test(sec) && br('shrunk') < br('as they were'), sec.slice(0, 500));
    check('…and --set PS_R0=20 tries another weighing beside it', /shrunk with PS_R0=20/.test(sec));
    fs.rmSync(dir, { recursive: true, force: true }); }
  done();
})();
