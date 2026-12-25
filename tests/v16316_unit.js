// 1.63.16 — the lag (the user, Dec 13 2026: "im just having issues with lagging when its in use . i dont want to reduce what we have and i
// dont want to mess anything up" — "on my computer , when a new reading comes in pre game and live is worst but happens also when i switch
// tabs for a long time and come back"). Measured on a made-up NBA game in Chrome: a pre-game reading landing held the page 306 ms at once
// (the off-script check, one block), every step of a live update drew the whole panel again (50–140 ms each, a reading's 20-odd steps), the
// combos' simulation and the panel's own lines were blocks of 40–60 ms, and the first draw of an update made the combos' simulations again.
//   §1 the steps in smaller slices: the off-script check (osStartGen / osFinishGen), the simulation (sgpSimGen / sgpScoreLayerGen), the
//      panel's own lines (genLinesGen) — each the same answer as run whole, yielding between its pieces; SLICE_MS 12.
//   §2 the combos' simulations the first draw reads, made ahead in slices (sgpWarmList, sgpSimForGen's keep) — the very ones it would make.
//   §3 a reading's step said in place (workPatch): the working line and the head's title, nothing else drawn — only while the panel shows the
//      reading as last drawn (workSig).
//   §4 the 🔧 report's SLOW MOMENTS: what held the page 50 ms or more, by part; after coming back to the tab; while a reading was made.
//   node tests/v16316_unit.js   (FILE=path to run the checks against another build)
'use strict';
const { load, check, done } = require('./_script');
const fs = require('fs'), path = require('path');
const FILE = process.env.FILE || path.join(__dirname, '..', 'real-predictor.user.js'), SRC = fs.readFileSync(FILE, 'utf8'), T = 60;
const L = (names, store = {}, o = {}) => { try { return load(names, { settings: { minConf: T, learn: true, totalsHigh: false }, ...store }, { file: FILE, ...o }); } catch (e) { return { __err: String(e).slice(0, 200) }; } };
const ok = S => S && !S.__err;
const drive = (it, between = () => {}) => { let k = 0; for (;;) { const r = it.next(); if (r.done) return [r.value, k]; k++; between(k); } };
const deep = x => JSON.parse(JSON.stringify(x));
const arr = x => (x && typeof x.length === 'number' && typeof x !== 'string' ? Array.from(x) : x);
const layerSig = Lr => JSON.stringify({ reg: Lr.reg.map(arr), fin: Lr.fin.map(arr), near: Lr.near.map(arr), seg: Lr.seg.map(s => s.map(arr)), G: Lr.G.map(arr), c: Lr.c, blow: arr(Lr.blow), pB: Lr.pB });
// a sport's record with the off-script shift on (leaning lines said 70, hit 50) — so osStart moves lines
const OS_ON = { offscript: { s: { nba: { r: 20, f: { n: 100, sum: 7000, hit: 50 }, t: { n: 100, sum: 7000, hit: 70 }, c: { n: 20, hit: 5 }, o: { n: 5, hit: 2 } } } } };

// ============ §1 the steps in smaller slices ============
{
  const S = L(['osStart', 'osStartGen', 'osFinish', 'osFinishGen', 'sgpSim', 'sgpSimGen', 'sgpPrep', 'genLines', 'genLinesGen', 'sgpBuild', 'sgpBuildGen', 'sgpSimFor', 'tagBets', 'genPred', 'supportOf', 'trackPick', 'fracLeftRaw', 'goalCurve', 'cur', 'settings', 'SLICE_MS'], OS_ON);
  check('§1 the sliced steps load (osStartGen, osFinishGen, sgpSimGen, genLinesGen)', ok(S), S && S.__err);
  if (ok(S)) {
    const F = require('./_sgp_fx')(S, T), fresh = (left = null) => { const m = F.moment(F.FX.nba(), left); F.lend(S, m); return m; };
    const ctxOf = m => ({ sport: 'nba', names: m.rec.names, recNow: m.rec, gameNow: m.game, data: { label: m.rec.label }, label: m.rec.label, start: '2026-12-08T00:30:00Z' });
    const marks = p => JSON.stringify([...p.team_picks, ...p.player_props].map(t => [t.confidence, t.os0, t.os1, t.os, t.alt_os, t.os_out]));
    // the off-script shift and check: whole and in slices, the very same — the page's other work between the slices (another reading's simulation made) changes nothing
    const m1 = fresh(), m2 = fresh(); S.tagBets(m1.pred, m1.rec.names, 'nba'); S.tagBets(m2.pred, m2.rec.names, 'nba');
    const st1 = S.osStart(m1.pred, ctxOf(m1)), O1 = S.osFinish(m1.pred, { ...ctxOf(m1), T, st: st1 });
    const other = fresh(0.5), otherRec = { ...other.rec, at: 1, sgp: null };
    const [st2, kS] = drive(S.osStartGen(m2.pred, ctxOf(m2)), () => { try { S.sgpSimFor(otherRec); } catch { /* none */ } });
    const [O2, kF] = drive(S.osFinishGen(m2.pred, { ...ctxOf(m2), T, st: st2 }));
    check('§1 the off-script shift in slices (osStartGen): the same lines moved by the same — it gives the page back between its pieces', st1.moved > 0 && st2.moved === st1.moved && kS >= 5, { moved: [st1.moved, st2.moved], slices: kS });
    check('§1 the off-script check in slices (osFinishGen): the same marks, the same cap, the same answer — one slice a pick, not one block', JSON.stringify(O1) === JSON.stringify(O2) && marks(m1.pred) === marks(m2.pred) && kF >= m2.pred.team_picks.length + m2.pred.player_props.length, { slices: kF, picks: m2.pred.team_picks.length + m2.pred.player_props.length });
    // the simulation: its score layer in slices
    for (const left of [null, 0.4]) {
      const m = fresh(left), rec = { ...m.rec, sport: 'nba', pred: m.pred, at: 1700000000000, label: m.rec.label }, prep = S.sgpPrep(rec, { recNow: rec, gameNow: m.game, data: {}, liveG: m.liveG }); prep.seed = 777;
      const whole = layerSig(S.sgpSim(rec, prep).L), [sim, k] = drive(S.sgpSimGen(rec, prep));
      check(`§1 the simulation in slices (sgpSimGen, ${left == null ? 'pre-game' : 'in play'}): the same draws as made whole, a turn between its passes`, layerSig(sim.L) === whole && k >= 4, { k });
    }
    // the panel's own lines: whole and in slices
    for (const left of [null, 0.6]) {
      const ma = fresh(left), mb = fresh(left);
      const gl = (m, fn) => fn(m.pred, { sport: 'nba', names: m.rec.names, live: m.rec.live, T, fracRaw: m.rec.fracRaw, support: (t, p, a) => S.supportOf(t, p, a, m.rec, m.game, m.box), track: (t, p) => S.trackPick(t, p, m.rec, m.game, m.box) });
      F.lend(S, ma); const g1 = gl(ma, S.genLines); F.lend(S, mb); const [g2, k] = drive(gl(mb, (p, c) => S.genLinesGen(p, c)));
      check(`§1 the panel's own lines in slices (genLinesGen, ${left == null ? 'pre-game' : 'in play'}): the same lines, a turn before each player`, !!g1 && JSON.stringify(g1) === JSON.stringify(g2) && k >= ma.pred.player_projections.length, { k, lines: g1 && g1.team.length + g1.props.length });
    }
    // the combos: their build reads the simulation in slices — the same combos
    { const ma = fresh(0.5), mb = fresh(0.5), a = F.build(S, ma), b = F.build(S, mb), cs = o => JSON.stringify({ ...o, prep: undefined });
      check('§1 the combos built on the sliced simulation: the same as before (two builds of the same moment agree)', a.out && a.out.list.length > 0 && cs(a.out) === cs(b.out), a.out && a.out.list.length); }
    check('§1 a slice is SLICE_MS (12) or the piece that crosses it — the page gets its turn about every frame', S.SLICE_MS === 12, S.SLICE_MS);
  }
  // the reading's steps run them in slices, the moment lent to each
  { const a = SRC.indexOf('async function readingSteps'), body = a >= 0 ? SRC.slice(a, SRC.indexOf('\n  let runToken = 0;', a)) : '';
    const sliced = n => new RegExp(`const (?:og|gl) = ${n}\\(res\\.pred[^]{0,1500}?for \\(;;\\) \\{ const r = hg\\(\\(\\) => lendMoment\\(\\(\\) => (?:og|gl)\\.next\\(\\)\\)\\); if \\(r\\.done\\) \\{[^}]*\\} yield; \\}`).test(body);
    check('§1 the reading\'s steps drive them a slice at a time, the moment lent to each and the game on screen held for the step (osStartGen, osFinishGen, genLinesGen — review)', sliced('osStartGen') && sliced('osFinishGen') && sliced('genLinesGen'), [sliced('osStartGen'), sliced('osFinishGen'), sliced('genLinesGen')]);
    check('§1 …and the combos read the sliced simulation (sgpBuildGen → sgpSimGen), the off-script check too (osSimGen)', /function\* sgpBuildGen[^]*?const sim = yield\* sgpSimGen\(rec, prep\)/.test(SRC) && /function\* osFinishGen[^]*?const X = yield\* osSimGen\(pred, ctx\)/.test(SRC));
    check('§1 …a live update\'s safer lines, props held and picks carried: a turn between them', /yield; \/\/ \(1\.63\.16[^\n]*\n\s*if \(liveG\) \{ try \{ hgA\(\(\) => outProps\(/.test(body) && /if \(liveG\) \{ yield; try \{ hgA\(\(\) => liveProps\(/.test(body) && /if \(liveG && carryIn && carryIn\.length\) yield;/.test(body));
    // (review) the game on screen held for a step run in slices, as one block read it: what scoreAt's and rowsBehind's checks read (cur.game)
    check('§1 (review) a step in slices reads the game on screen as it stood when the step began — a live check landing between its slices is the next step\'s (gameHold); the safer lines, props out, props held and the picks carried — one slice in 1.63.15 — read one game (hgA)',
      /const gameHold = \(\) => \{ const g0 = cur\.game, here0 = stillHere\(\); return fn => \{ if \(!here0 \|\| !stillHere\(\) \|\| cur\.game === g0\) return fn\(\);[^\n]*\n\s*const k = cur\.game; cur\.game = g0; try \{ return fn\(\); \} finally \{ if \(cur\.game === g0\) cur\.game = k; \} \}; \};/.test(body)
      && /yield;\n\s*const hgA = gameHold\(\);[^\n]*\n\s*fillAlts\(res\.pred/.test(body) && /carried = hgA\(\(\) => carryEarlier\(res\.pred, carryIn,/.test(body));
    // (review, second) the hold itself, run: a step begun on this game reads that game in its slices; one begun on another game holds none
    { const m = /const gameHold = [^]*?\}; \};/.exec(body); let gh = null; try { gh = m ? new Function('cur', 'stillHere', `${m[0]}\nreturn gameHold;`) : null; } catch { gh = null; }
      const c = { game: null }; let here = true; const H = gh ? gh(c, () => here) : null, A = { id: 1, s: 'A' }, A2 = { id: 1, s: 'A2' }, B = { id: 2, s: 'B' };
      let r1 = null, r2 = null, r3 = null, after = null;
      if (H) { c.game = A; const h1 = H(); c.game = A2; r1 = h1(() => c.game.s); after = c.game.s; // (a live check between two slices)
        c.game = B; here = false; const h2 = H(); c.game = A2; here = true; r2 = h2(() => c.game && c.game.s); // (begun while you were on B, back on A)
        c.game = A; const h3 = H(); c.game = A2; try { h3(() => { throw new Error('x'); }); } catch { /* the step's own */ } r3 = c.game.s; }
      check('§1 (review) …run: the slices of a step begun at A read A after a newer read (A2), and the newer is back after each; begun on another game (B) and back on A, its slices read A — never B (second review); a step that throws leaves the newer', r1 === 'A' && after === 'A2' && r2 === 'A2' && r3 === 'A2', { r1, after, r2, r3 }); } }
}

// ============ §2 the combos' simulations the first draw reads, made ahead ============
{
  const S = L(['sgpSimFor', 'sgpSimForGen', 'sgpWarmList', 'sgpSim', 'genLines', 'sgpBuild', 'tagBets', 'supportOf', 'trackPick', 'fracLeftRaw', 'goalCurve', 'cur', 'settings', 'genPred', '~sgpMemo', '~sgpSims']);
  check('§2 loads (sgpWarmList, sgpSimForGen)', ok(S), S && S.__err);
  if (ok(S)) {
    const F = require('./_sgp_fx')(S, T), m = F.moment(F.FX.nba(), 0.5), b = F.build(S, m, { at: 1700000000001 }), rec = { ...b.saved, sport: 'nba', at: 1700000000001, pred: m.pred };
    S.cur.key = 'nba:7';
    // the memo holds another reading: today's draw would make this one from its prep — made ahead it is the same made the same way, and kept
    const otherM = F.moment(F.FX.nba(), 0.4), ob = F.build(S, otherM, { at: 1700000000002 }), other = { ...ob.saved, sport: 'nba', at: 1700000000002, pred: otherM.pred };
    S.sgpSimFor(other); const memo0 = S.sgpMemo && S.sgpMemo.key;
    const [warm, k] = drive(S.sgpSimForGen(rec, true));
    const memo1 = S.sgpMemo && S.sgpMemo.key, got = S.sgpSimFor(rec);
    check('§2 made ahead in slices (keep): put where the draw looks — the draw then reads that very simulation, never makes it again', !!warm && got === warm && k >= 4, { k, same: got === warm });
    check('§2 …and the memo left as it was (what the draw would have read from it, it still does)', memo0 && memo0 === memo1, [memo0, memo1]);
    // the same simulation as made in the draw (its own prep and seed)
    S.sgpSims.clear(); const inDraw = S.sgpSimFor(rec);
    check('§2 …the very simulation the draw makes (the same draws, the same legs at their frozen chances)', layerSig(inDraw.L) === layerSig(warm.L) && JSON.stringify([...inDraw.legs.keys()]) === JSON.stringify([...warm.legs.keys()]));
    // the list: the pinned demon combo's reading first, then the newest, at most three, none kept already
    const R = at => ({ sport: 'nba', at, label: 'BOS @ DAL', sgp: { prep: {} } });
    const S2 = L(['sgpWarmList', 'cur', '~sgpSims'], { 'sgp:nba:7': { dm: { at: 100, list: [{ legs: ['T1'], y: 1 }] } } });
    if (ok(S2)) { S2.cur.key = 'nba:7';
      const w = S2.sgpWarmList([R(100), R(400), R(200), R(300), R(500), { sport: 'nba', at: 600, label: 'x', sgp: {} }, R(400)]).map(x => x.at);
      check('§2 the readings made ahead: the demon combo\'s first, then the newest, at most three (a reading with no simulation never) — the most wanted made last', JSON.stringify(w) === JSON.stringify([400, 500, 100]), w); }
    // (review) none the draw would not ask for; the wanted ones kept already last in line to be let go
    { const src2 = fs.readFileSync(FILE, 'utf8'), hk = '  function sgpWarmList(';
      const S3 = L(['sgpWarmList', 'cur', 'settings', '~sgpSims', '~sgpMemo'], { 'sgp:nba:7': { dm: { at: 100, list: [{ legs: ['T1'], y: 1 }] } } }, { src: src2.replace(hk, `  globalThis.__sw = { memo: v => { sgpMemo = v; }, key: v => { sgpSimsKey = v; } };\n${hk}`) });
      if (ok(S3) && globalThis.__sw) { S3.cur.key = 'nba:7'; globalThis.__sw.key('nba:7'); const at = L0 => L0.map(x => x.at);
        S3.settings.sgp = false; const off = S3.sgpWarmList([R(100), R(400), R(500)]); S3.settings.sgp = true;
        const r400 = R(400), r100 = R(100), rep0 = at(S3.sgpWarmList([r100, r400, R(500)], r400)), repDm = at(S3.sgpWarmList([r100, R(500)], r100));
        S3.sgpSims.clear(); const msim = { memo: 1 }; globalThis.__sw.memo({ key: 'nba|500|BOS @ DAL', sim: msim }); const mem = at(S3.sgpWarmList([R(100), R(400), R(500)])), memKept = S3.sgpSims.get('nba|500|BOS @ DAL') === msim; globalThis.__sw.memo(null);
        S3.sgpSims.clear(); S3.sgpSims.set('nba|100|BOS @ DAL', 'a'); S3.sgpSims.set('nba|1|x', 'b'); S3.sgpSims.set('nba|2|y', 'c');
        const kept = at(S3.sgpWarmList([R(100), R(500)])), order = [...S3.sgpSims.keys()];
        check('§2 (review) none with ⚙\'s combos off; the reading the new one replaces left out — its demon too, which goes to a frozen copy (second review)', off.length === 0 && JSON.stringify(rep0) === '[500,100]' && JSON.stringify(repDm) === '[500]', { off: off.length, rep0, repDm });
        check('§2 (second review) the one the memo holds is put with the kept ones, not made again — the draw\'s next reading lets the memo go, and it would be made in one block', JSON.stringify(mem) === '[400,100]' && memKept, { mem, memKept });
        check('§2 (review) …a wanted one kept already is put last in line to be let go (the ones made now let the others go)', JSON.stringify(kept) === '[500]' && order[order.length - 1] === 'nba|100|BOS @ DAL', { kept, order });
      } else check('§2 (review) loads sgpWarmList with its memo', false, S3 && S3.__err); }
    check('§2 the reading\'s steps make them after the reading is saved, the game on screen in play only, a slice at a time', /if \(savedOk && stillHere\(\) && cur\.game && isLive\(cur\.game\) && !playedOut\(cur\.game\)\) \{\n\s*let warm = \[\]; try \{ warm = view\.open && panelOn\(\) \? sgpWarmList\(\[\.\.\.Object\.values\(cur\.preds \|\| \{\}\), out\], cur\.preds\?\.\[kind\] \|\| null\) : \[\]; \}[^\n]*\n\s*for \(const wr of warm\) \{ try \{ const sf = sgpSimForGen\(wr, true\); for \(;;\) \{ yield; if \(!stillHere\(\) \|\| \(signal && signal\.aborted\)\) break; const r = lendMoment\(\(\) => sf\.next\(\)\);/.test(SRC));
  }
}

// ============ §3 a reading's step said in place ============
{
  const src = fs.readFileSync(FILE, 'utf8'), hook = "  let workDrawn = '';";
  const S = src.includes(hook) ? L(['workPatch', 'workSig', 'workLineHtml', 'cur', 'view', 'settings', 'diag'], {}, { src: src.replace(hook, `${hook} globalThis.__wp = { setUi: v => { ui = v; }, get drawn() { return workDrawn; }, set drawn(v) { workDrawn = v; }, slide: v => { flowUntil = v; } };`) }) : { __err: 'no workDrawn' };
  check('§3 loads (workPatch, workSig)', ok(S) && !!globalThis.__wp, S && S.__err);
  if (ok(S) && globalThis.__wp) {
    const W = globalThis.__wp; let heads = 0;
    const mk = () => {
      const body = { kids: [], querySelectorAll(sel) { return sel === ':scope > .working' ? body.kids.filter(k => k.cls === 'working') : sel === '.led[data-act="workOpen"]' ? body.kids.filter(k => k.cls === 'led') : []; }, querySelector(sel) { return body.querySelectorAll(sel)[0] || null; } };
      const el = (cls, html) => ({ cls, html, attrs: {}, get outerHTML() { return this.html; }, set outerHTML(v) { body.kids = body.kids.map(k => (k === this ? el(cls, v) : k)); }, getAttribute(k) { return this.attrs[k]; }, setAttribute(k, v) { this.attrs[k] = v; } });
      const head = { h: '', set innerHTML(v) { this.h = v; heads++; }, get innerHTML() { return this.h; } };
      return { body, head, el };
    };
    const U = mk(); W.setUi({ body: U.body, head: U.head });
    Object.assign(S.cur, { key: 'nba:7', phase: 'busy', step: 'Reading both teams', data: { at: 5, label: 'BOS @ DAL', pred: {} } }); S.view.open = true; S.view.tab = 'team';
    U.body.kids = [U.el('gamerow', '<div class="gamerow"></div>'), U.el('working', S.workLineHtml())];
    W.drawn = S.workSig(); S.cur.step = 'Reading 8 recent games in full';
    const r1 = S.workPatch(), line = U.body.kids.find(k => k.cls === 'working');
    check('§3 a step of a reading on screen: said in place — the working line now says it, the head\'s title too, nothing else drawn', r1 === true && /Reading 8 recent games in full…/.test(line.html) && /<div class="working">/.test(line.html) && /Reading 8 recent games in full/.test(U.head.h) && U.body.kids.length === 2 && U.body.kids[0].cls === 'gamerow', { r1, line: line.html.slice(0, 80), head: U.head.h.slice(0, 80) });
    S.view.tab = 'props'; check('§3 …the panel no longer as last drawn (another tab): drawn whole, as before', S.workPatch() === false); S.view.tab = 'team';
    S.cur.phase = 'done'; check('§3 …the reading landed (not busy): drawn whole', S.workPatch() === false); S.cur.phase = 'busy';
    const cd = S.cur.data; S.cur.data = { ...cd, at: 6 }; check('§3 …another reading on screen: drawn whole', S.workPatch() === false); S.cur.data = cd;
    S.view.settings = true; check('§3 …⚙ open: drawn whole (⚙ patches its own)', S.workPatch() === false); S.view.settings = false;
    U.body.kids.push(U.el('working', '<div class="working"></div>')); check('§3 …two working lines, or none: drawn whole', S.workPatch() === false); U.body.kids = U.body.kids.filter((k, i) => i < 2);
    // the quiet update: no working line, the tab's light — its title says the step
    U.body.kids = [U.el('gamerow', ''), U.el('led', '<i class="led" data-act="workOpen"></i>')]; S.cur.step = 'Claude is reading the game (no odds)';
    const r2 = S.workPatch();
    check('§3 the quiet update (the tab\'s light): its title says the step, nothing drawn', r2 === true && /Claude is reading the game \(no odds\) — an automatic update/.test(U.body.kids[1].attrs.title || ''), U.body.kids[1].attrs);
    W.drawn = ''; check('§3 …nothing drawn as the reading yet: drawn whole', S.workPatch() === false);
    // (review) run()'s re-read just before Claude draws nothing itself — the next step drew it: a game read since the draw is drawn whole
    U.body.kids = [U.el('gamerow', ''), U.el('working', S.workLineHtml())]; S.cur.game = { id: 7, awayTeamScore: 50, homeTeamScore: 48, period: 4, status: 'InProgress' }; S.cur.gameAt = 1000;
    W.drawn = S.workSig(); const okBefore = S.workPatch();
    S.cur.game = { ...S.cur.game, timeRemainingMinutes: 7 }; S.cur.gameAt = 1500; const clockOnly = S.workPatch();
    S.cur.game = { ...S.cur.game, awayTeamScore: 53 }; S.cur.gameAt = 2000;
    check('§3 (review) the game read again since the draw (53-48 where 50-48 was drawn): drawn whole — the LIVE line, the tiles and the cards with it', okBefore === true && S.workPatch() === false, okBefore);
    check('§3 (second review) …Real\'s store sending only its clock (every second): still said in place — the clock ticks on its own', clockOnly === true, clockOnly);
    W.drawn = S.workSig(); W.slide(Date.now() + 5000);
    check('§3 (review) …a slide under way: drawn as a render would be — held for its end', S.workPatch() === false); W.slide(0);
    // (review) what a render does once drawn — the odd-text check, the watch log's look — a step said in place does too
    U.body.textContent = 'Reading the game… NaN% to win'; const r3 = S.workPatch();
    check('§3 (review) …and once said in place, the panel is looked at as after a render (the odd-text check, the watch log\'s look — drawnLook)', r3 === true && JSON.stringify(S.diag.items || {}).includes('Odd text on the panel'), Object.keys(S.diag.items || {}));
  }
  // (review) the reading saved, its last steps (the combos made ahead) run on: no Cancel ("nothing of it is saved") nor Pause
  { const S4 = L(['cancelRead', 'pauseRead', 'fgRuns', 'cur'], {});
    if (ok(S4)) { const mk = () => ({ key: 'nba:7', ck: 'pred:nba:7', my: -1, saved: true, group: 'live', ctl: new AbortController() }), a = mk(), b = mk();
      S4.fgRuns.set(a.key, { run: a }); try { S4.cancelRead(a); } catch { /* the draw: no panel */ } S4.fgRuns.set(b.key, { run: b }); try { S4.pauseRead(b); } catch { /* the draw */ }
      check('§3 (review) a reading saved: Cancel and Pause do nothing — its last steps run on, it lands', !a.ctl.signal.aborted && !a.cancelled && !b.paused, { aborted: a.ctl.signal.aborted, paused: b.paused }); }
    else check('§3 (review) loads cancelRead', false, S4 && S4.__err);
    check('§3 (review) …the buttons gone once saved, and run() told as it is saved (before the combos are made ahead)', /const pauseBtn = r => \(r && !r\.saved && /.test(SRC) && /const cancelBtn = \(\) => \(runMine\(curRun\) && !curRun\.saved \?/.test(SRC)
      && /const savedOk = savePred\(ck \+ SLOT_KEYS\[kind\], out\);[^\n]*\n\s*if \(savedOk && o\.onSaved\) \{ try \{ o\.onSaved\(\); \}/.test(SRC) && /onSaved: \(\) => \{ meRun\.saved = true; trayDraw\(\); if \(scr\(\)\) workPatch\(\); \}/.test(SRC)
      && SRC.indexOf('o.onSaved()') < SRC.indexOf('sgpWarmList([...Object.values')); }
  check('§3 (second review) run()\'s re-read just before Claude lets go of what was drawn — the next step draws the whole panel, the score Claude reads on it; the warm-up stops for a reading stopped', /cur\.gameAt = askT\[0\]; settleOpen\(myKey, g2\); rsRead\(w2, g2\); workDrawn = ''; \}/.test(SRC) && /yield; if \(!stillHere\(\) \|\| \(signal && signal\.aborted\)\) break;/.test(SRC));
  // (second review) paused, then saved: no "Paused" without its Resume — on the working line nor in the tray, and the tray's buttons go
  { const S5 = L(['trayHtml'], {});
    const h = ok(S5) ? S5.trayHtml([{ key: 'nba:7', label: 'BOS @ DAL', kind: 'live', paused: true, saved: true, at: Date.now() - 5000, pausedAt: Date.now() - 1000, step: 'Making the combos' }], []) : '';
    check('§3 (second review) a reading paused and then saved: the tray says no "Paused" and offers no Pause, Resume or Cancel; nor the working line', !!h && !/Paused|Resume|data-tact="cancel"|data-tact="pause"/.test(h) && /const pausedTag = \(\) => \(runMine\(curRun\) && curRun\.paused && !curRun\.saved \?/.test(SRC), ok(S5) ? h.slice(0, 300) : S5.__err); }
  // where it is used: every step of a reading (collect's reads, Claude's stages, the steps after Claude)
  check('§3 the steps of a reading say themselves through workDraw — collect\'s, the league\'s numbers, a tag, Claude\'s stages, the steps after it', /const data = await collect\(target\.id, target\.sport, s => \{ meRun\.step = tag \+ s; trayDraw\(\); if \(scr\(\)\) \{ cur\.step = tag \+ s; workDraw\(\); \} \}/.test(SRC) && /'Reading recent games across the league for the league-wide numbers'; trayDraw\(\); if \(scr\(\)\) \{ cur\.step = meRun\.step; workDraw\(\); \}/.test(SRC) && /if \(stNow\) \{ stageGo\(stNow, k, x\); trayDraw\(\); if \(scr\(\)\) workDraw\(\); \}/.test(SRC) && /onStep: s2 => \{ meRun\.step = tag \+ s2; trayDraw\(\); if \(scr\(\)\) \{ cur\.step = tag \+ s2; workDraw\(\); \} \}/.test(SRC));
  check('§3 …what the body was drawn as is kept by every draw (none but the busy reading\'s), and a draw held back for a slide keeps it', /const wd0 = workDrawn; workDrawn = '';/.test(SRC) && /workDrawn = wd0; \/\/ \(nothing drawn/.test(SRC) && /\{ ui\.body\.innerHTML = predHtml\(\); lookDraw\(\); findDrew = true; workDrawn = workSig\(\); \}/.test(SRC) /* (1.82.0, the look: the page is laid out — lookDraw — between the two; what it was drawn as is still kept by the same draw) */);
}

// ============ §4 the 🔧 report's SLOW MOMENTS ============
{
  const ls = {}, doc = { hidden: false, addEventListener(t, f) { (ls[t] ||= []).push(f); } };
  const S = L(['slowTime', 'slowTask', 'slowKeep', 'slowDiag', 'slowEmpty', 'SLOW_MS', 'SLOW_NAMES', 'SLOW_KEY', 'diagReport', 'onClick', 'cur', '~slowAdd'], {}, { doc });
  check('§4 loads (slowTime, slowDiag)', ok(S), S && S.__err);
  if (ok(S)) {
    const store = S.store, real = performance.now.bind(performance); let t = 1e6; performance.now = () => t;
    try {
      const vis = (ls.visibilitychange || []).find(f => /slowHidAt/.test(String(f)));
      // a part inside another: counted under the part that took most of it
      S.slowTime('tick', () => { t += 5; S.slowTime('board', () => { t += 62; }); t += 3; });
      S.slowTime('draw', () => { t += 20; }); // (under 50 ms: not a slow moment)
      let A = S.slowAdd;
      check('§4 the Live board re-priced 62 ms inside the clocks\' frame: one slow moment, the board\'s; a 20 ms redraw none', A && A.n.board === 1 && !A.n.tick && !A.n.draw && A.max.board === 70, A);
      // the browser's own long tasks: one no part took → outside the parts timed; one holding a part counted already → not again; two short parts in one → counted under the larger
      S.slowTask(t + 100, 80); t += 300;
      const s0 = t; S.slowTime('step', () => { t += 55; }); S.slowTask(s0 - 2, 60);
      const s1 = t; S.slowTime('draw', () => { t += 30; }); S.slowTime('sgp', () => { t += 25; }); S.slowTask(s1, 58);
      A = S.slowAdd;
      check('§4 the browser\'s long tasks: one no part took is "outside the parts timed"; one holding a counted part never counted twice; two short parts in one task counted under the larger', A.n.other === 1 && A.n.step === 1 && A.n.draw === 1 && !A.n.sgp, A.n);
      // coming back to the tab after a while; a reading being made
      doc.hidden = true; vis && vis({ isTrusted: true }); t += 120000; doc.hidden = false; vis && vis({ isTrusted: true }); t += 500;
      S.slowTime('draw', () => { t += 90; });
      S.cur.phase = 'busy'; S.slowTime('step', () => { t += 51; }); S.cur.phase = 'done';
      A = S.slowAdd;
      check('§4 a slow moment within 8 s of coming back to the tab after two minutes away is counted as such; one while a reading is made too', !!vis && A.back.n === 2 && A.back.max === 90 && A.read.n === 1, { back: A.back, read: A.read });
      // kept a version at a time: this tab's share added; another tab's adds to it; another version's record is replaced
      store.slow = { v: 'old', since: 1, n: { draw: 99 }, ms: { draw: 9999 }, max: { draw: 999 }, back: { n: 9, max: 9 }, read: { n: 9, max: 9 } };
      S.slowKeep(); const k1 = JSON.parse(JSON.stringify(store.slow));
      S.slowTime('draw', () => { t += 70; }); S.slowKeep(); const k2 = store.slow;
      check('§4 kept a version at a time (another version\'s record replaced), each share added to it — labels and times only', k1.v === 'test' && k1.n.draw === 2 && k1.n.board === 1 && k2.n.draw === 3 && k2.max.draw === 90 && Object.keys(k2.n).every(k => k in S.SLOW_NAMES) && !S.slowAdd, { k1: k1.n, k2: k2.n });
      const line = S.slowDiag();
      check('§4 the report\'s line: each part, how many, the longest and about how long; after coming back; while a reading was made', /^vtest since .* — the page held 50 ms or more: /.test(line) && /the panel redrawn ×3 \(most 90 ms, about \d+ each\)/.test(line) && /within 8 s of coming back to the tab \(most 90 ms\)/.test(line) && /while a reading was made or had just landed/.test(line) && !/\b(?:BOS|DAL|nba)\b|api key|sk-ant/i.test(line), line);
      check('§4 …in the 🔧 report (SLOW MOMENTS)', /\nSLOW MOMENTS — vtest since /.test(S.diagReport()));
      const T0 = { closest: q => (q === '[data-tab],[data-act],[data-which]' ? { dataset: { act: 'diagClear' } } : null) }; try { S.onClick({ target: T0, preventDefault() {}, stopPropagation() {} }); } catch { /* the draw: no panel in a unit test */ }
      check('§4 …🔧 Clear empties it', store.slow && Object.keys(store.slow.n).length === 0 && /: none$/.test(S.slowDiag()), store.slow);
      // (review) a long task with a counted part in it: the part stands, the rest of the task is counted too; the moment's whole length for a reading
      t += 20000; S.cur.phase = 'busy'; const s3 = t; S.slowTime('draw', () => { t += 60; }); t += 240; S.slowTask(s3, 300); S.cur.phase = 'done';
      A = S.slowAdd;
      check('§4 (review) a 300 ms task with a 60 ms redraw counted in it: the redraw (60) and the rest outside the parts timed (240) — one moment while a reading was made, 300 ms long', A && A.n.draw === 1 && A.max.draw === 60 && A.n.other === 1 && A.max.other === 240 && A.read.n === 1 && A.read.max === 300, A && { n: A.n, max: A.max, read: A.read });
    } finally { performance.now = real; }
  }
  check('§4 the parts timed: the redraw, the live clocks\' frame, the Live board\'s and the combos\' ticks, a reading\'s slices, the games you left', /function render\(\) \{ return slowTime\('draw', renderNow\); \}/.test(SRC) && /function tickLive\(\) \{ return slowTime\('tick', tickLiveNow\); \}/.test(SRC) && /function lbTick\(\) \{ return slowTime\('board', lbTickNow\); \}/.test(SRC) && /function sgpTick\(\) \{ return slowTime\('sgp', sgpTickNow\); \}/.test(SRC) && /async function stepSlices\(wrap, gen, label = 'step'\)/.test(SRC) && /const r = slowTime\(label, \(\) => wrap\(\(\) => it\.next\(\)\)\);/.test(SRC) /* (1.84.47: the saved readings' walks are slices too, under a name of their own) */ && /ot = slowTime\('bg', \(\) => bglOnTrack\(/.test(SRC));
  check('§4 …stored as part of the problem log (⚙\'s storage list — 1.70.0\'s netn, NCAA.com\'s request count, beside it)', /\/\^\(diag\|netx\?\|netk\|netn\|slow\)\$\/\.test\(k\) \? 'problem log'/.test(SRC));
}
done();
