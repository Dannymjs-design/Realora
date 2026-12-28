// 1.32 — same-game combos, the rules (docs/SGP-SPEC.md §2, §5, §6.1): the legs come only from lines the panel shows at your bar (never a
// coin flip, a folded row, a closing pick, one held back as chasing, a line the moment settled, a 95%+ line); the suggestions keep their
// rules (the likeliest per size at the bar, else under it from 35%, "Moves together most", lift ≥ 1, no leg that adds little, one line a
// bet, never two lines that can't both win); both pools saved with each leg's Yes-side flag; out.sgp beside gen — pred untouched; nothing
// of it reaches the reading's or picks' request, the review, the learner's block, Edge, the board or Top picks; no request, no odds field
// read; tennis, UFC, golf and ⚙ off get none; the prompts as they were.
//   node tests/v132_sgp_rules_unit.js
const fs = require('fs'), path = require('path'), cp = require('child_process');
const { load, check, done } = require('./_script');

const T = 60;
const NAMES = ['sgpBuild', 'sgpRow', 'sgpLeg', 'sgpSim', 'sgpSimFor', 'sgpJoint', 'sgpLines', 'tagBets', 'genLines', 'genPred', 'genView', 'supportOf', 'trackPick', 'cur', 'fracLeftRaw', 'goalCurve', 'sorted',
  'withRefs', 'edgeSummary', 'learnBlock', 'shownOf', 'topPicks', 'boardPool', 'betRelation', 'SGP_SURE', 'SGP_FLOOR', 'SGP_PAD', 'diag', 'READING_SYSTEM', 'PICKS_SYSTEM', 'GRADE_SYSTEM', 'READING_SCHEMA', 'PICKS_SCHEMA', 'GRADE_SCHEMA'];
const S = load(NAMES, { settings: { minConf: T, learn: true } });
const { FX, moment, build } = require('./_sgp_fx')(S, T);
const deep = x => JSON.parse(JSON.stringify(x));

(async () => {
  const built = {}, net = [], NET = { fetch: u => { net.push(`fetch ${u}`); throw new Error('no read'); }, gm: o => { net.push(`${o.method} ${o.url}`); return { abort() {} }; } }; // (every request the page or Tampermonkey could make, recorded)
  for (const sport of Object.keys(FX)) { const m = moment(FX[sport]()); const X = load(NAMES, { settings: { minConf: T, learn: true } }, NET); const b = build(X, m); built[sport] = { m, b, X, predBefore: b.pred0 }; }

  // ── 1. what can be a leg ──────────────────────────────────────────────────────────────────────────────────────────────────────────
  for (const [sport, { m, b, X }] of Object.entries(built)) {
    const rec = b.saved, shown = new Set();
    for (const [list, isProp, pre] of [[rec.pred.team_picks, false, 'T'], [rec.pred.player_props, true, 'P']]) { const Q = X.sorted(list, T); for (const row of Q.show) { const t = Q.from.get(row) || row, i = list.indexOf(t); shown.add(`${pre}${i + 1}`); } }
    for (const [list, isProp, pre] of [[rec.gen?.team || [], false, 'gT'], [rec.gen?.props || [], true, 'gP']]) { const { S: Q, items } = X.genView(list, isProp, () => true, T); for (const row of Q.show) { const t2 = Q.from.get(row) || row, it = items.find(x => x.t2 === t2), i = list.indexOf(it ? it.t : t2); shown.add(`${pre}${i + 1}`); } }
    const nearOk = r => /const SGP_NEAR = /.test(require('fs').readFileSync(path.join(__dirname, '..', 'real-predictor.user.js'), 'utf8')) && b.out.leg[r] && +b.out.leg[r].c < T && +b.out.leg[r].c >= T - 6; // (1.57: a line just under your bar is a leg for a combo the bar's lines can't make — v157_unit holds where it may go)
    const bad = b.out.ok.filter(r => { if (nearOk(r)) return false; const base = r.replace(/A$/, ''), x = X.sgpRow(rec, r); return !shown.has(base) || !x || (r.endsWith('A') ? +x[2].alt_confidence : +x[2].confidence) < T; });
    check(`${sport}: every leg is a line of a row the panel shows (Claude's or its own), at your bar`, b.out.ok.length >= 2 && !bad.length, bad);
    check(`${sport}: no leg at 95%+ among the suggestions, every suggestion at the bar with lift ≥ 1 (else "under" from 35%), one line a bet, never two that can't both win`, b.out.list.every(x => {
      const cs = x.legs.map(r => b.out.leg[r].c), legs = x.legs.map(r => X.sgpLeg(...X.sgpRow(rec, r).slice(0, 2), rec)), qs = new Set(legs.map(l => l && l.q));
      const pairsOk = legs.every((l, i) => legs.every((l2, j) => j <= i || !(l && l2) || (() => { try { const rr = X.betRelation(l.b, l2.b); return !rr || rr.rel !== 'against'; } catch { return true; } })()));
      return cs.every(c => c < X.SGP_SURE) && qs.size === legs.length && pairsOk && (x.w === 'under' ? x.c >= X.SGP_FLOOR && x.c < T : x.c >= T && (x.w === 'together' ? x.lift >= 1.1 : x.lift >= 1 - 1e-9));
    }), b.out.list.map(x => `${x.w} ${x.id} ${x.c} ${x.lift}`));
    check(`${sport}: both pools saved — each leg's Yes-side flag, each combo's (y)`, b.out.ok.every(r => b.out.leg[r].y === 0 || b.out.leg[r].y === 1) && b.out.list.every(x => x.y === (x.legs.every(r => b.out.leg[r].y) ? 1 : 0)));
  }
  {
    // the exclusions, on the NBA reading: a coin flip, a closing pick, one held back as chasing, a line the moment settled, a winner in the red
    const { m } = built.nba, X = load(NAMES, { settings: { minConf: T, learn: true } }), pred = deep(m.pred);
    pred.team_picks[2].read_settled = 'won'; pred.team_picks[3].closing = true; pred.team_picks[4].confidence = 55; pred.player_props[1].flip = { vs: 'x', conf: 70, clear: false };
    const rec = { ...m.rec, pred, gen: null }, lines = X.sgpLines(rec, T).map(x => x.ref);
    check('left out: a line the moment settled (read_settled), a closing pick, a coin flip (55% under a bar of 60), a pick held back as chasing', !lines.includes('T3') && !lines.includes('T4') && !lines.includes('T5') && !lines.includes('P2') && lines.includes('T1'), lines);
  }

  // ── 2. out.sgp beside gen, pred untouched; no request ─────────────────────────────────────────────────────────────────────────────
  for (const [sport, { m, b, predBefore }] of Object.entries(built)) check(`${sport}: pred is the same before and after the combos are made (out.sgp sits beside gen)`, JSON.stringify(m.pred) === predBefore && !('sgp' in m.pred) && !!b.saved.sgp);
  check('no request at all while the combos are made in five sports — no Real read, no Claude call (every fetch and GM request recorded)', !net.length && Object.values(built).every(x => x.b.out.ok.length >= 2), net);

  // ── 3. nothing of it anywhere else ────────────────────────────────────────────────────────────────────────────────────────────────
  {
    const { b, X } = built.nba, w = deep(b.saved), wo = { ...deep(b.saved) }; delete wo.sgp;
    check('withRefs (what the review is shown): the same with and without the combos', JSON.stringify(X.withRefs(w.pred)) === JSON.stringify(X.withRefs(wo.pred)) && !/sgp|combo/i.test(JSON.stringify(X.withRefs(w.pred)).replace(/the combos \(P\+R\+A/g, '')));
    const e1 = X.edgeSummary({ ...w, start: new Date(Date.now() + 3600e3).toISOString() }, 'nba:7'), e0 = X.edgeSummary({ ...wo, start: new Date(Date.now() + 3600e3).toISOString() }, 'nba:7');
    check('edgeSummary: the same with and without the combos (Edge never sees them)', JSON.stringify(e1) === JSON.stringify(e0) && !/sgp|combo/i.test(JSON.stringify(e1)));
    check('learnBlock: no combo line', !/combo/i.test(String(X.learnBlock('nba'))));
    check('shownOf, Top picks and the board: the same with and without the combos', JSON.stringify(X.shownOf(w.pred)) === JSON.stringify(X.shownOf(wo.pred)) && JSON.stringify(X.topPicks(w.pred, 5, w)) === JSON.stringify(X.topPicks(wo.pred, 5, wo)) && JSON.stringify(X.boardPool([w])) === JSON.stringify(X.boardPool([wo])));
  }

  // ── 4. no odds field read ─────────────────────────────────────────────────────────────────────────────────────────────────────────
  {
    const ODDS = ['pointSpread', 'overUnder', 'homeMoneyline', 'awayMoneyline', 'drawMoneyline', 'spreadTeamId', 'odds', 'price', 'lines'], read = [];
    const watch = o => new Proxy(o, { get(t, k, r) { if (ODDS.includes(k)) read.push(k); const v = Reflect.get(t, k, r); return v && typeof v === 'object' && !Array.isArray(v) ? watch(v) : v; }, getOwnPropertyDescriptor(t, k) { if (ODDS.includes(k)) read.push(k); return Reflect.getOwnPropertyDescriptor(t, k); } });
    const m = moment(FX.nba()), X = load(NAMES, { settings: { minConf: T, learn: true } });
    m.game = watch({ ...m.game, pointSpread: '4.5', overUnder: '224.5', homeMoneyline: 160, awayMoneyline: -190 });
    const b = build(X, m, { data: { label: 'BOS @ DAL', game: m.game, pointSpread: '4.5', overUnder: '224.5' } });
    check('no odds field is read while the combos are made (the game and what was gathered are watched)', !read.length && b.out.ok.length >= 2, read);
  }

  // ── 5. the prompts as they were ───────────────────────────────────────────────────────────────────────────────────────────────────
  {
    for (const k of ['READING_SYSTEM', 'PICKS_SYSTEM', 'GRADE_SYSTEM']) check(`${k}: no word of the combos (no parlay, same-game or SGP; "combo" only as the props' P+R+A combos)`, !/parlay|same-game|\bsgp\b/i.test(S[k]) && !/combo/i.test(String(S[k]).replace(/and the combos \(P\+R\+A, P\+R, P\+A, R\+A, steals\+blocks\)/, '')));
    let base = null; try { base = cp.execSync('git show origin/main:real-predictor.user.js', { cwd: path.join(__dirname, '..'), encoding: 'utf8', maxBuffer: 64e6, stdio: ['ignore', 'pipe', 'ignore'] }); } catch { base = null; }
    const HR_NEW = "HOME & ROAD SCORING (a nudge on SCORING MODEL's team totals — never their start)", HR_OLD = "HOME & ROAD SCORING (a nudge on SCORING MODEL's team totals, which already hold the league's home edge — never their start)";
    const { V1790S, V18435S, VWORDSS } = require('./_v1790'), { TO1840 } = require('./_v1840');
    const v17011 = !!base && require('fs').readFileSync(path.join(__dirname, '..', 'real-predictor.user.js'), 'utf8').includes(HR_NEW) && base.includes(HR_OLD), V17011 = t => String(t).split(HR_NEW).join(HR_OLD);
    if (!base) check('(no git copy of main here — the prompts against it are checked where there is one)', true);
    else {
      const B = load(NAMES.filter(n => /SYSTEM|SCHEMA/.test(n)), { settings: {} }, { src: base }), same = k => JSON.stringify(k === 'READING_SYSTEM' ? VWORDSS(v17011 ? V17011(S[k]) : S[k]) /* (the words approved Dec 28 2026: three sentences, put back on both sides — tests/v250_told_words_unit.js) */ : k === 'GRADE_SYSTEM' ? V1790S(S[k]) /* (1.79.0: the owner's approved review sentence — a 4th quarter graded without overtime — put back; tests/v1790_payload_unit.js asserts it) */ : k === 'PICKS_SYSTEM' ? V18435S(S[k]) /* (1.84.39, the owner's "Fix them": the TOTALS line without the range it no longer goes by; put back on both sides, until main holds it and after — tests/v221_told_now_unit.js asserts it) */ : S[k]) === JSON.stringify(k === 'GRADE_SYSTEM' ? TO1840(V1790S(B[k])) /* (…on main's side too: it holds 1.79.0 since 13438ed; put back twice is put back once) */ : /_SYSTEM$/.test(k) ? TO1840(k === 'PICKS_SYSTEM' ? V18435S(B[k]) : k === 'READING_SYSTEM' ? VWORDSS(B[k]) : B[k]) /* (1.84.0: main's prompt with the 13 sentences, until main holds them — tests/_v1840.js) */ : B[k]);
      // (1.70.11 took ", which already hold the league's home edge" out of READING_SYSTEM's basketball bullet on purpose — the owner's word,
      // Dec 21 2026; tests/v17011_payload_unit.js holds it: here it is put back before READING_SYSTEM is compared, until main holds 1.70.11)
      // (1.37 changed GRADE_SYSTEM / GRADE_SCHEMA — the chat after a miss, Real's soccer columns — and READING_SYSTEM — its new sections — on
      // purpose: once main holds 1.37 they are compared again; the check above keeps every word of the combos out of all three)
      const v37 = /function reviewChat/.test(require('fs').readFileSync(path.join(__dirname, '..', 'real-predictor.user.js'), 'utf8')), mainHas = /function reviewChat/.test(base);
      // (1.40 changed PICKS_SYSTEM's EARLIER PICKS on purpose — a next line after a win toned down; once main holds 1.40 it is compared again)
      const v40 = /const NEXT_CUT = /.test(require('fs').readFileSync(path.join(__dirname, '..', 'real-predictor.user.js'), 'utf8')) && !/const NEXT_CUT = /.test(base);
      // (1.43 added the overtime rule to GRADE_SYSTEM on purpose — the v1.39.0 report's picks graded two ways; once main holds 1.43 it is compared again)
      const v43 = /- Overtime \(the FINAL line/.test(require('fs').readFileSync(path.join(__dirname, '..', 'real-predictor.user.js'), 'utf8')) && !/- Overtime \(the FINAL line/.test(base);
      // (1.44 named its new sections in READING_SYSTEM on purpose — the asks of the report after 1.42; once main holds 1.44 it is compared again)
      const v44 = /Also in basketball \(1\.44\)/.test(require('fs').readFileSync(path.join(__dirname, '..', 'real-predictor.user.js'), 'utf8')) && !/Also in basketball \(1\.44\)/.test(base);
      // (1.46 added PICKS_SYSTEM's NEAR LINES rule on purpose — the user's TOR @ GEN note on close Under lines; once main holds 1.46 it is compared again)
      const v50 = /Also in basketball \(1\.50\)/.test(require('fs').readFileSync(path.join(__dirname, '..', 'real-predictor.user.js'), 'utf8')) && !/Also in basketball \(1\.50\)/.test(base); // (1.50 adds its readings to READING_SYSTEM's sport bullets)
      const v46 = /- NEAR LINES: /.test(require('fs').readFileSync(path.join(__dirname, '..', 'real-predictor.user.js'), 'utf8')) && !/- NEAR LINES: /.test(base);
      const v52 = /goes in a clause of its own starting "but"/.test(require('fs').readFileSync(path.join(__dirname, '..', 'real-predictor.user.js'), 'utf8')) && !/goes in a clause of its own starting "but"/.test(base); // (1.52 asks the picks step to put a point against its pick in a clause of its own — the panel colours it)
      const v57 = /- TOTALS: an over \/ under on a total/.test(require('fs').readFileSync(path.join(__dirname, '..', 'real-predictor.user.js'), 'utf8')) && !/- TOTALS: an over \/ under on a total/.test(base); // (1.57 tells the picks step a total shows only at 85%+)
      const v581 = /An earlier total the user may hold \(# KEEP THE EARLIER LINES\) is the exception/.test(require('fs').readFileSync(path.join(__dirname, '..', 'real-predictor.user.js'), 'utf8')) && !/An earlier total the user may hold \(# KEEP THE EARLIER LINES\) is the exception/.test(base); // (1.58.1 tells the picks step a held total stays on its own line, and a total's next line needs the totals bar)
      const v583 = /A total's line also clears the range you expect/.test(require('fs').readFileSync(path.join(__dirname, '..', 'real-predictor.user.js'), 'utf8')) && !/A total's line also clears the range you expect/.test(base); // (1.58.3 asks the picks step for a total's line past its likely range, holds an earlier total to the totals bar again, and names TODAY IN THIS COMPETITION in READING_SYSTEM)
      const v59 = /Also \(1\.59\): BLOWOUT BENCH/.test(require('fs').readFileSync(path.join(__dirname, '..', 'real-predictor.user.js'), 'utf8')) && !/Also \(1\.59\): BLOWOUT BENCH/.test(base); // (1.59 adds its readings to READING_SYSTEM's sport bullets)
      const v591 = /Also \(1\.59\.1\): HOT & COLD STARTS' cold 1st halves/.test(require('fs').readFileSync(path.join(__dirname, '..', 'real-predictor.user.js'), 'utf8')) && !/Also \(1\.59\.1\): HOT & COLD STARTS' cold 1st halves/.test(base); // (1.59.1 adds its quiet starts to READING_SYSTEM's sport bullets)
      const v641 = /with the tag in brackets the reading gives a player who shares his name/.test(require('fs').readFileSync(path.join(__dirname, '..', 'real-predictor.user.js'), 'utf8')) && !/with the tag in brackets the reading gives a player who shares his name/.test(base); // (1.64.1 tells the reading and the picks step to keep a twin's tag — VAN's two Elias Petterssons)
      const v167f = /Also \(1\.67\.0\): FACEOFF PACE/.test(require('fs').readFileSync(path.join(__dirname, '..', 'real-predictor.user.js'), 'utf8')) && !/Also \(1\.67\.0\): FACEOFF PACE/.test(base); // (1.67.0 (f) names FACEOFF PACE in READING_SYSTEM's hockey bullet)
      const v167j = /Also \(1\.67\.0 j\): ROUND CONDITIONS/.test(require('fs').readFileSync(path.join(__dirname, '..', 'real-predictor.user.js'), 'utf8')) && !/Also \(1\.67\.0 j\): ROUND CONDITIONS/.test(base); // (1.67.0 (j) names golf's ROUND CONDITIONS and COURSE HISTORY in READING_SYSTEM's golf bullet)
      const v168j = /Also \(1\.68\.0 j\): PACE BY QUARTER/.test(require('fs').readFileSync(path.join(__dirname, '..', 'real-predictor.user.js'), 'utf8')) && !/Also \(1\.68\.0 j\): PACE BY QUARTER/.test(base); // (1.68.0 (j) names basketball's six new sections in READING_SYSTEM's basketball bullet)
      const v169f = /Also \(1\.69\.0\): EXPLOSIVE PLAYS/.test(require('fs').readFileSync(path.join(__dirname, '..', 'real-predictor.user.js'), 'utf8')) && !/Also \(1\.69\.0\): EXPLOSIVE PLAYS/.test(base); // (1.69.0 (f) names football's new sections in READING_SYSTEM's football bullet, and COUNTS — PICKS_SCHEMA's counts — takes "field goals")
      const v169e = /Also \(1\.69\): STARTER CONFIRMATION/.test(require('fs').readFileSync(path.join(__dirname, '..', 'real-predictor.user.js'), 'utf8')) && !/Also \(1\.69\): STARTER CONFIRMATION/.test(base); // (1.69.0 (e) names soccer's new sections in READING_SYSTEM's soccer bullet)
      const v169g = /Also \(1\.69\.0 g\): BREAK COUNT PACE/.test(require('fs').readFileSync(path.join(__dirname, '..', 'real-predictor.user.js'), 'utf8')) && !/Also \(1\.69\.0 g\): BREAK COUNT PACE/.test(base); // (1.69.0 (g) names tennis's BREAK COUNT PACE and its UFC and golf readings in READING_SYSTEM's bullets)
      const v169d = /Also \(1\.69\.0\): OVERTIME BUMP/.test(require('fs').readFileSync(path.join(__dirname, '..', 'real-predictor.user.js'), 'utf8')) && !/Also \(1\.69\.0\): OVERTIME BUMP/.test(base); // (1.69.0 (d) names the NHL's new sections in READING_SYSTEM's hockey bullet, and its team numbers in the team_stats list)
      const v169c = /Also \(1\.69\.0 c\): LEAD-PROTECTION PACE/.test(require('fs').readFileSync(path.join(__dirname, '..', 'real-predictor.user.js'), 'utf8')) && !/Also \(1\.69\.0 c\): LEAD-PROTECTION PACE/.test(base); // (1.69.0 (c) names basketball's new sections and what it took deeper in READING_SYSTEM's basketball bullet)
      const v170e = /Also \(1\.70\.0\): LIVE NOW's "Out of the game"/.test(require('fs').readFileSync(path.join(__dirname, '..', 'real-predictor.user.js'), 'utf8')) && !/Also \(1\.70\.0\): LIVE NOW's "Out of the game"/.test(base); // (1.70.0 (e), R3: READING_SYSTEM's hockey bullet says what LIVE NOW's "Out of the game" line is for)
      const keys = [...(v40 || v46 || v52 || v57 || v581 || v583 || v641 ? [] : ['PICKS_SYSTEM']), 'READING_SCHEMA', ...(v169f ? [] : ['PICKS_SCHEMA']), ...(v37 && !mainHas ? [] : [...(v43 ? [] : ['GRADE_SYSTEM']), 'GRADE_SCHEMA']), ...(/function askedReadings/.test(base) && !(v37 && !mainHas) && !v44 && !v50 && !v583 && !v59 && !v591 && !v641 && !v167f && !v167j && !v168j && !v169f && !v169e && !v169g && !v169d && !v169c && !v170e ? ['READING_SYSTEM'] : [])];
      check(`the prompts and their schemas are byte for byte main's (${keys.join(', ')})`, keys.every(same), keys.filter(k => !same(k)));
    }
  }

  // ── 6. none for tennis, UFC and golf, nor with ⚙ off ─────────────────────────────────────────────────────────────────────────────
  {
    const src = fs.readFileSync(path.join(__dirname, '..', 'real-predictor.user.js'), 'utf8'), i = src.indexOf('// 7b) 1.32 — same-game combos'), seg = src.slice(i, i + 1200);
    check('readingSteps makes them only with ⚙ "Same-game combos" on and never for one-on-one sports or golf (step 7b\'s gate), a failure noted and the reading saved without them', i > 0 && /if \(setNow\('sgp'\) !== false && !INDIVIDUAL\.has\(sport\)\)/.test(seg) && /catch \(e\) \{ sgp = null; noteOnce\('Same-game combos could not be made', errLine\(e\)\); \}/.test(seg) && /\.\.\.\(sgp \? \{ sgp \} : \{\}\)|if \(sgp\) out\.sgp = sgp/.test(src.slice(i, i + 12000))); // (1.65.1: the window widened — 1.65.0 saved three more keeps on the reading before it; 1.68.0: 9000 → 12000, its groups saved more keeps before it)
  }
  done();
})();
