/* 1.84.47 — his saved readings looked through a few at a time. Tampermonkey hands a saved reading over as a copy, made property by property: about 4 ms each.
 * Twenty seconds after every new version all of them were read in one go (the reviews given up on), then 150 for the reviews' queue and 120 for the
 * learner's daily walk: the page held for a second and more, "outside the parts timed" in his report (×14, most 1519 ms, about 635 each). The page gets
 * its turn between them now; what is read, and what is kept from it, is the same. RP_FILE=<another copy>: 1, 2, 3 and 6 are wrong on 1.84.46. */
const { load } = require('./_script'), { SRC, check, done, wait } = require('./_sx179'); const N = 180, DAY = 864e5, NOW = Date.now();
const copy = x => JSON.parse(JSON.stringify(x)), sports = ['nba', 'nhl', 'soccer', 'nfl'];
const reading = i => { const sport = sports[i % 4], at = NOW - (i + 1) * DAY / 6, pre = i % 5 !== 0, conf = 62 + i % 30; return { sport, id: String(700000 + i), at, kind: pre ? 'pre' : 'live', start: new Date(at + 36e5).toISOString(), label: `A${i} @ B${i}`, names: { a: ['Aces', 'Ashton', 'Ashton Aces'], h: ['Bays', 'Bayton', 'Bayton Bays'] }, frac: pre ? 1 : 0.6, v0: '1.84.30', ver: '1.84.30',
  pred: { winner: { team: `B${i}`, win_probability: 58 }, projected_score: { away: 101, home: 107 }, team_picks: [{ market: 'Total Points', pick: 'Under 221.5', line: 221.5, confidence: conf, team: 'game', counts: 'score', why: 'x' }, { market: 'Spread', pick: `B${i} +4.5`, line: 4.5, confidence: conf - 3, team: `B${i}`, counts: 'score', why: 'x' }], player_props: [{ player: 'Al Guard', team: `B${i}`, market: 'Points', pick: 'over', line: 17.5, confidence: conf, why: 'x' }] },
  ...(i % 9 ? { graded: { at: at + 4 * 36e5, final: { away: 100, home: 108 }, picks: [{ ref: 'T1', result: i % 3 ? 'win' : 'loss' }, { ref: 'T2', result: 'win' }, { ref: 'P1', result: i % 2 ? 'win' : 'loss' }], projections: [], misses: [] } } : { gradeFails: i % 2 ? 3 : 0, ...(i % 2 ? { gradeGaveUp: true } : {}) }) }; };
const key = r => `pred:${r.sport}:${r.id}${r.kind === 'pre' ? '' : ':live'}`;
const store = () => { const s = { settings: { learn: true, apiKey: '', minConf: 60, saver: true } }; for (let i = 0; i < N; i++) { const r = reading(i); s[key(r)] = r; } return s; };
const names = ['gradePending', 'reviveReviews', 'learnWalkStep', 'gradeqSync', 'LW', 'cur', 'settings', 'slowDiag', 'gradeqAhead'].filter(n => SRC.includes(`function ${n}(`) || SRC.includes(`const ${n} = `) || SRC.includes(`let ${n} = `)), keep = s => { const o = {}; for (const k of Object.keys(s).sort()) if (!/^(slow|net|netp|netn|diag|awake|settleq|names|gamesIdx)/.test(k)) o[k] = s[k]; return JSON.stringify(o, (k, v) => (k === 'at' || k === 'since' ? 0 : v)); };
/** The script on a store whose saved readings take 3 ms each to hand over; most: how many were read with the page held. */
function tab(slow = true) {
  const st = store(), C = { run: 0, most: 0, all: 0, on: true }, put = SRC.replace("  const gv = (k, d) => { try { const v = GM_getValue(k);", "  const gv = (k, d) => { try { globalThis.__rd47(k); const v = GM_getValue(k);").replace("  const gvTry = k => { try { return { ok: true, v: GM_getValue(k) }; }", "  const gvTry = k => { try { globalThis.__rd47(k); return { ok: true, v: GM_getValue(k) }; }");
  globalThis.__rd47 = k => { if (!/^pred:/.test(k)) return; C.all++; C.run++; if (C.run > C.most) C.most = C.run; if (slow) { const t = performance.now(); while (performance.now() - t < 3); } };
  const S = load(names, st, { src: put, saver: true, doc: { hidden: false, addEventListener() {} } }); return { S, st, C };
}
const ping = C => { const f = () => { C.run = 0; if (C.on) setImmediate(f); }; setImmediate(f); };
(async () => {
  { const { S, st, C } = tab(); ping(C); const r = S.reviveReviews(); await r; await wait(20); check('1. the reviews given up on, after a new version: a few readings at a time, all of them looked at', C.most <= 12 && C.all >= N, [C.most, C.all]);
    const gave = s => Object.values(s).filter(x => x && x.gradeGaveUp), up = gave(st), was = gave(store()); check('1b. (guard) …and each of the last 14 days has its chance again', was.length > up.length && up.every(x => NOW - Date.parse(x.start) > 14 * DAY - 6e4) && was.filter(x => NOW - Date.parse(x.start) > 14 * DAY).length === up.length, [was.length, up.length]); C.on = false; }
  { const { S, st, C } = tab(); ping(C); await S.gradePending(); await wait(20); C.on = false; check('2. the learner\'s walk: a few at a time', C.most <= 12 && C.all >= 100, [C.most, C.all]);
    // the same walk in one go, as 1.84.46 made it
    const B = tab(false); B.S.learnWalkStep(); check('4. (guard) a turn of it is the 120 readings it was', S.LW.i === B.S.LW.i || (!S.LW.keys && !B.S.LW.keys), [S.LW.i, B.S.LW.i]);
    while (S.learnWalkStep()); while (B.S.learnWalkStep()); check('4b. (guard) and it leaves the same records behind', keep(st) === keep(B.st), [keep(st).length, keep(B.st).length]); }
  { const { S, st, C } = tab(); ping(C); let L = null; try { L = S.gradeqSync(S.gradeqAhead ? await S.gradeqAhead() : null); } catch { L = null; } C.on = false;
    const B = tab(false), one = B.S.gradeqSync(); check('3. the queue of the reviews, after a new version: a few at a time, and the same queue as in one go', C.most <= 12 && !!L && L.length > 5 && JSON.stringify(L) === JSON.stringify(one) && JSON.stringify(st.gradeq) === JSON.stringify(B.st.gradeq), [C.most, L && L.length, one && one.length]); }
  check('5. (guard) nothing of it waits on a hidden page: the slices run straight on there', /if \(!document\.hidden && Date\.now\(\) - t0 >= SLICE_MS\) \{ await pageTurn\(\)/.test(SRC));
  check('6. and the 🔧 report has a name for it', /walk: 'the saved readings looked through'/.test(SRC) && (SRC.match(/\}, 'walk'\)/g) || []).length >= 4, (SRC.match(/\}, 'walk'\)/g) || []).length);
  done();
})().catch(e => { console.log('WRONG threw', e.stack); process.exit(1); });
