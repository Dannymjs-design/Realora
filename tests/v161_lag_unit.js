// 1.61 — "also fix the occasional lags": a reading's steps no longer freeze the page in one go. The briefing (briefGen), the steps after
// Claude (readingSteps) and the combos (sgpBuildGen, sgpSuggestGen) run in slices (stepSlices): between two slices the page gets a turn
// while the tab is in front; a hidden tab runs them straight on (its timers are slowed, nothing is on screen). Each slice runs whole
// under its own label and its own lent moment — never a turn given inside one.
//   [1] stepSlices: the page gets turns between slices (a message posted meanwhile is answered before the steps end); hidden: none;
//       a short run of slices takes no turn; the label wraps every slice; the answer is the generator's own; a throw comes out
//   [2] the whole-run functions answer exactly what the sliced ones do: brief = briefGen, sgpBuild = sgpBuildGen, sgpSuggest = sgpSuggestGen
//   [3] the source: the briefing, its pre-game copy and the steps after Claude go through stepSlices; the combos are driven a slice at a
//       time, each inside lendMoment (no turn inside a lent moment); the lent readings and readSettled ask whether you are still on the game
'use strict';
const fs = require('fs'), path = require('path');
const { load: load0 } = require('./_script');
const FILE = process.env.V161L_FILE || undefined;
const L = (names, store = {}, o = {}) => load0(names, store, { file: FILE, ...o });
let n = 0, bad = 0;
const check = (what, ok, got) => { n++; if (!ok) bad++; console.log(`${ok ? 'ok   ' : 'WRONG'} ${what}${ok || got === undefined ? '' : ` → ${typeof got === 'string' ? got : JSON.stringify(got)}`}`.slice(0, 900)); };
const busy = ms => { const a = Date.now(); while (Date.now() - a < ms) { /* a slice's work */ } };
const src = fs.readFileSync(FILE || path.join(__dirname, '..', 'real-predictor.user.js'), 'utf8');

(async () => {
  // [1]
  try {
    const doc = { hidden: false }, X = L(['stepSlices', 'SLICE_MS'], {}, { doc });
    const run = async (sliceMs, slices) => {
      const turns = []; let wraps = 0, inWrap = false, turnsInWrap = 0;
      const wrap = fn => { wraps++; inWrap = true; try { return fn(); } finally { inWrap = false; } };
      const ch = new MessageChannel(); let open = true; ch.port1.onmessage = () => { turns.push(Date.now()); if (inWrap) turnsInWrap++; if (open) ch.port2.postMessage(0); };
      ch.port2.postMessage(0);
      const out = await X.stepSlices(wrap, function* () { for (let i = 0; i < slices; i++) { busy(sliceMs); yield; } return 'the answer'; });
      open = false; ch.port1.close();
      return { turns: turns.length, wraps, turnsInWrap, out };
    };
    const a = await run(60, 5);
    check('[1] five slices of 60 ms in front: the page gets turns between them (a message posted meanwhile is answered)', a.turns >= 4, a);
    check('[1] …never inside a slice, every slice wrapped (its label), the generator\'s own answer', a.turnsInWrap === 0 && a.wraps === 6 && a.out === 'the answer', a);
    doc.hidden = true;
    const h = await run(60, 5);
    check('[1] the tab hidden: the slices run straight on — no turn given (its timers are slowed, nothing is on screen)', h.turns === 0 && h.out === 'the answer', h);
    doc.hidden = false;
    let s, ms; for (let i = 0; i < 60; i++) { const c0 = Date.now(); s = await run(1, 5); ms = Date.now() - c0; if (ms < X.SLICE_MS) break; await new Promise(r => setTimeout(r, 50)); } // (1.84.14: a run that really stayed under it — on a busy machine five slices of 1 ms can take longer, and then the page is rightly given its turn)
    check(`[1] short slices (under ${X.SLICE_MS} ms together) run on with the next — no turn for nothing`, ms < X.SLICE_MS && s.turns === 0 && s.out === 'the answer', { ms, ...s });
    let thrown = null; try { await X.stepSlices(fn => fn(), function* () { yield; throw new Error('a step failed'); }); } catch (e) { thrown = e.message; }
    check('[1] a step that throws: the error comes out, as it did from one go', thrown === 'a step failed', thrown);
  } catch (e) { check('[1] ran', false, String(e && e.stack || e)); }

  // [2]
  try {
    const X = L(['brief', 'briefGen', 'sgpBuild', 'sgpBuildGen', 'sgpSuggest', 'sgpSuggestGen', 'tagBets', 'cur', 'settings', 'supportOf', 'trackPick', 'fracLeftRaw', 'goalCurve'], { settings: { minConf: 60, learn: true } });
    const F = require('./_sgp_fx')(X, 60);
    check('[2] the whole-run functions are there beside the sliced ones', typeof X.brief === 'function' && typeof X.briefGen === 'function' && typeof X.sgpBuildGen === 'function' && typeof X.sgpSuggestGen === 'function');
    const drive = it => { let k = 0; for (;;) { const r = it.next(); if (r.done) return [r.value, k]; k++; } };
    for (const sp of ['soccer', 'nba']) {
      if (!F.FX[sp]) continue;
      const m = F.moment(F.FX[sp](), null); X.tagBets(m.pred, m.rec.names, m.sport); F.lend(X, m);
      const ctx = () => ({ sport: m.sport, names: m.rec.names, T: 60, recNow: m.rec, gameNow: m.game, data: {}, support: (t, isProp, alt) => X.supportOf(t, isProp, alt, m.rec, m.game, null), kind: 'pre', liveG: false, label: 'x', at: 1700000000000, box: null });
      const one = X.sgpBuild(m.pred, null, ctx()), [two, k] = drive(X.sgpBuildGen(m.pred, null, ctx()));
      check(`[2] ${sp}: the combos built in slices (${k} turns offered) are the combos built in one go`, JSON.stringify(one) === JSON.stringify(two) && k >= 3, { k, a: JSON.stringify(one).slice(0, 200), b: JSON.stringify(two).slice(0, 200) });
    }
  } catch (e) { check('[2] ran', false, String(e && e.stack || e)); }

  // [3]
  const body = src.slice(src.indexOf('  async function readingSteps(o) {'), src.indexOf('  let runToken = 0;'));
  check('[3] the briefing is built in slices (briefGen through stepSlices) — and the whole-run brief() is briefGen run whole', /await stepSlices\(asBg, function\* \(\) \{[^\n]*\n\s*const briefing = yield\* briefGen\(data\);/.test(body) && /function brief\(d\) \{ const it = briefGen\(d\);/.test(src));
  check('[3] the prompt cache\'s pre-game copy too, its notes muted slice by slice (never anyone else\'s between them)', /pre0 = await stepSlices\(fn => asBg\(\(\) => \{ diagMute\+\+; try \{ return fn\(\); \} finally \{ diagMute--; \} \}\), function\* \(\) \{ return yield\* briefGen\(staticView\(data\)\); \}\)/.test(body) && /ccBriefPlan\(data, briefing, target\.sport, myKey, now, Date\.now\(\), pre0\)/.test(body));
  check('[3] the steps after Claude run through stepSlices, with turns offered between them (7+)', /return stepSlices\(asBg, function\* \(\) \{/.test(body) && (body.match(/\n\s*yield;\n/g) || []).length >= 7);
  check('[3] the combos are driven a slice at a time, each slice inside lendMoment — no turn inside a lent moment', /const r = lendMoment\(\(\) => sg\.next\(\)\); if \(r\.done\) \{ sgp = r\.value; break; \} yield;/.test(body) && !/lendMoment\(\(\) => \{[^}]*yield/.test(body));
  check('[3] the lent readings and readSettled ask whether you are still on this game (you may move on between two slices)', (body.match(/preds: stillHere\(\) \? cur\.preds : predsThen/g) || []).length === 2 && /if \(stillHere\(\) && liveG\) try \{ readSettled\(/.test(body) && !/preds: sameGame \?/.test(body));
  check('[3] a turn is offered only while the tab is in front, after a slice of SLICE_MS or more', /if \(!document\.hidden && Date\.now\(\) - t0 >= SLICE_MS\) \{ await pageTurn\(\); t0 = Date\.now\(\); \}/.test(src));

  // (review) what the slices made possible: Cancel between two slices, a stop that is not Cancel, a game left between two slices
  { const iC = body.indexOf('if (o.cancelled && o.cancelled()) throw cancelErr();'), iOut = body.indexOf('const out = { at: savedAt'), iEv = body.indexOf('evLearn(sport'), iSave = body.indexOf('savePred(ck + SLOT_KEYS[kind], out)');
    check('(review) Cancel between two slices: thrown as a cancel before the reading is put together — no evidence record written, nothing saved (the tray then says cancelled, not "saved meanwhile")', iC > 0 && iC < iOut && iC < iEv && iC < iSave, { iC, iOut, iEv, iSave });
    check('(review) only Cancel: the foreground run says when it was cancelled (meRun.cancelled); any other stop — Refresh replacing it, the game opened — keeps what Claude answered', /cancelled: \(\) => !!meRun\.cancelled/.test(src) && !/if \(signal && signal\.aborted\) return null;/.test(body));
    check('(review) a pre-game reading of the game on screen lends its own moment once you have moved on between two slices — never the other game\'s box', /const lend = fn => \{ if \(!liveG && !bg && stillHere\(\)\) return fn\(\);/.test(body)); }

  console.log(`\n${n} checks, ${bad} wrong`);
  process.exit(bad ? 1 : 0);
})();
