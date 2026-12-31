// (the visual review of 1.95.0, its 10: no long dash in the panel's own words: "Live: now", "Final: actual", a comma or a full stop elsewhere)
// 1.60 — the off-script check (the user, with the games list's won-lost figures in front of him: "come up with an idea of a feature that we
// don't already have to make those numbers go down over time for the loss"; then "yes build it as 1.60 but i want it automatically
// switched cause i don't like coming back to chat to check up on it"). A pre-game reading's game is simulated (the combos' own
// simulation), cut into four scripts — each a rule on the final score —, and every line of its picks gets its chance inside each; a line
// under OS_FRAG% in its worst script leans on the game not going that way. A record by sport (derived from the saved reviewed readings)
// switches two corrections on and off by itself: the shift (a leaning line said lower) and the cap (a reading shows only its strongest
// few rows leaning on one script). The fixtures are made up.
// Run: node tests/v160_unit.js   (V160_FILE=<an older copy> runs it on one)
'use strict';
const { load } = require('./_script');
const fs = require('fs'), path = require('path'), { execFileSync } = require('child_process');
const FILE = process.env.V160_FILE || path.join(__dirname, '..', 'real-predictor.user.js');
const SRC = fs.readFileSync(FILE, 'utf8');
let n = 0, bad = 0;
const check = (what, ok, info) => { n++; if (!ok) bad++; console.log(`${ok ? 'ok   ' : 'WRONG'} ${what}${ok ? '' : ` → ${typeof info === 'string' ? info : JSON.stringify(info)}`}`); };
const done = () => { console.log(`${n} checks, ${bad} wrong`); process.exit(bad ? 1 : 0); };
const strip = h => String(h).replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
const has = x => new RegExp(`(?:function |const |let )${x}\\b`).test(SRC);
const L0 = (names, store = {}) => load(names, store, { file: FILE });
const DAY = 864e5, now = Date.now(), T = 60;
if (!has('osRule')) { check('1.60: the off-script check exists (osRule)', false, 'none'); done(); }

const SIM = ['osSim', 'osCuts', 'osLine', 'osStart', 'osFinish', 'osRule', 'osLean', 'osLeanOf', 'sorted', 'tagBets', 'fracLeftRaw', 'goalCurve', 'cur', 'settings', 'supportOf', 'trackPick', 'genLines', 'genPred', 'sgpBuild', 'sgpLines', 'SGP_N', 'OS_FRAG', 'OS_SCR', 'OS_CAP', 'OS_SHARE', 'OS_PMIN', 'OS_PMAX'];
/** A fixture game, pre-game, with its bets tagged — and the context the reading's steps hand the check. */
const game = (S, sp) => { const { FX, moment, lend } = require('./_sgp_fx')(S, T), m = moment(FX[sp]()); lend(S, m); S.tagBets(m.pred, m.rec.names, m.sport);
  return { m, pred: m.pred, ctx: { sport: m.sport, names: m.rec.names, recNow: m.rec, gameNow: m.game, data: { label: m.rec.label }, label: m.rec.label, start: '2026-12-08T00:30:00Z' } }; };
/** A sport's record: `reads` readings, each with `lean` leaning lines said `said` that hit `hitPct` (their script came for every third,
 *  and those won `camePct`), and `rest` other lines said `said` that hit `restPct`. */
const record = (S, sp, { reads = 12, lean = 4, said = 70, hitPct = 60, camePct = 30, rest = 8, restPct = 70 } = {}) => {
  const R = S.osEmpty(); let i = 0, j = 0, c = 0;
  for (let r = 0; r < reads; r++) { const rows = [];
    for (let k = 0; k < lean; k++, i++) { const came = i % 3 === 0; let won; if (came) { won = (c * 100) % 100 < camePct * 1 && ((c % 10) * 10 < camePct) ? 1 : 0; c++; } else won = 1; rows.push([said, won, 1, came ? 1 : 0]); }
    for (let k = 0; k < rest; k++, j++) rows.push([said, (j % 20) * 5 < restPct ? 1 : 0, 0, null]);
    S.osPut(R, { sp, rows }); }
  // (the leaning lines' hits set to the share asked for, whatever the split by script gave)
  const st = R.s[sp]; st.f.hit = Math.round((st.f.n * hitPct) / 100); st.c.hit = Math.min(st.c.hit, Math.round((st.c.n * camePct) / 100)); st.c.hit = Math.round((st.c.n * camePct) / 100);
  return R;
};

(async () => {
  // ── the game's four scripts ─────────────────────────────────────────────────────────────────────────────────────────────────────
  for (const sp of ['nba', 'soccer', 'nhl', 'nfl', 'mlb']) {
    const S = L0(SIM, { settings: { minConf: T } }), { pred, ctx } = game(S, sp), X = S.osSim(pred, ctx);
    const C = X && X.C, ks = C ? Object.keys(C.q) : [];
    check(`${sp}: the simulated game is cut into its four scripts, each a rule on the final score with a half-number cut`, !!C && ks.length === 4 && ks.every(k => Math.abs(Math.abs(C.q[k] % 1) - 0.5) < 1e-9), C && C.q);
    check(`${sp}: …each holding a quarter of the draws or so (never under ${S.OS_PMIN * 100}% or over ${S.OS_PMAX * 100}%), and its share kept`, ks.every(k => C.m[k].n / S.SGP_N >= S.OS_PMIN && C.m[k].n / S.SGP_N <= S.OS_PMAX && C.p[k] === Math.round((100 * C.m[k].n) / S.SGP_N)), C && C.p);
    check(`${sp}: …the away side's games and the home side's never the same game, nor the high-scoring and the low-scoring`, C.q.a > C.q.h && C.q.hi > C.q.lo, C && C.q);
  }
  { const S = L0(['osCame', 'osWords']), nm = { a: ['MIA', 'Heat'], h: ['DEN', 'Nuggets'] }, sc = { a: ['FUL'], h: ['TOT'] };
    check('a script came or not by the final score alone: MIA 10 - DEN 41 is "DEN win by 12+" (cut −11.5) and "198 points or fewer", never "MIA win by 5+"',
      S.osCame('h', -11.5, 10, 41) && S.osCame('lo', 198.5, 10, 41) && !S.osCame('a', 4.5, 10, 41) && !S.osCame('hi', 229.5, 10, 41) && !S.osCame('h', -11.5, 100, 110) && S.osCame('h', -11.5, 100, 112));
    check('in words: "DEN win by 12+", "MIA win by 5+", "230+ points", "198 points or fewer"', S.osWords('h', -11.5, nm, 'nba') === 'DEN win by 12+' && S.osWords('a', 4.5, nm, 'nba') === 'MIA win by 5+' && S.osWords('hi', 229.5, nm, 'nba') === '230+ points' && S.osWords('lo', 198.5, nm, 'nba') === '198 points or fewer',
      [S.osWords('h', -11.5, nm, 'nba'), S.osWords('a', 4.5, nm, 'nba'), S.osWords('hi', 229.5, nm, 'nba'), S.osWords('lo', 198.5, nm, 'nba')]);
    check('…a side that only has to win, or not to lose (soccer\'s draw): "TOT win", "FUL do not win", "TOT do not win by 2+"', S.osWords('h', -0.5, sc, 'soccer') === 'TOT win' && S.osWords('h', 0.5, sc, 'soccer') === 'FUL do not win' && S.osWords('a', -1.5, sc, 'soccer') === 'TOT do not win by 2+' && S.osWords('a', -0.5, nm, 'nba') === 'MIA win',
      [S.osWords('h', -0.5, sc, 'soccer'), S.osWords('h', 0.5, sc, 'soccer'), S.osWords('a', -1.5, sc, 'soccer'), S.osWords('a', -0.5, nm, 'nba')]);
    check('…goals and runs by sport, one goal in the singular, none at all', S.osWords('lo', 1.5, sc, 'soccer') === '1 goal or fewer' && S.osWords('lo', 0.5, sc, 'soccer') === 'no goals' && S.osWords('hi', 11.5, nm, 'mlb') === '12+ runs' && S.osWords('hi', 7.5, nm, 'nhl') === '8+ goals'); }

  // ── every line against the scripts ──────────────────────────────────────────────────────────────────────────────────────────────
  { const S = L0(SIM, { settings: { minConf: T, learn: true } }), { pred, ctx } = game(S, 'nba');
    const O = S.osFinish(pred, { ...ctx, T, st: S.osStart(pred, ctx) }), tp = pred.team_picks, pp = pred.player_props;
    check('a reading\'s lines are marked with their worst script, their chance there and the script\'s cut — the moneyline BOS loses whenever DAL win by 3+', Array.isArray(tp[0].os) && tp[0].os[0] === 'h' && tp[0].os[1] === 0 && tp[0].os[2] === O.q.h, tp[0].os);
    check('…the total\'s Over dies in the low-scoring games, its safer line read on its own (BOS +2.5 dies too when DAL win by 3+)', tp[2].os[0] === 'lo' && tp[2].os[1] === 0 && tp[2].os[3] === 1 && Array.isArray(tp[1].alt_os) && tp[1].alt_os[0] === 'h' && tp[1].alt_os[1] === 0, [tp[2].os, tp[1].os, tp[1].alt_os]);
    check('…a prop leans less than the score lines do: every prop of this reading keeps 35%+ in its worst script', pp.every(t => Array.isArray(t.os) && t.os[1] >= 35 && t.os[1] <= 75 && t.os[3] === 0), pp.map(t => t.os));
    check('…and a line under OS_FRAG% there leans on it (osLean), one above it on none', S.osLean(tp[0]) === 'h' && S.osLean(tp[2]) === 'lo' && S.osLean({ os: ['a', S.OS_FRAG, 3.5] }) === '' && S.osLean({ promoted: true, os: ['a', 80, 1.5], alt_os: ['h', 12, -2.5] }) === 'h' && S.osLean({}) === '');
    check('the reading keeps the scripts and how many shown rows lean on each — nothing switched on with no record: no shift, no cap, no row left out', O && O.v === 1 && Object.keys(O.q).length === 4 && O.m === S.sorted(tp, T).show.length + S.sorted(pp, T).show.length && O.by == null && O.cap == null && ![...tp, ...pp].some(t => t.os_out || t.os0 != null), O);
    const marks = JSON.stringify([...tp, ...pp].map(t => [t.os, t.alt_os]));
    S.osFinish(pred, { ...ctx, T });
    check('…read twice it is the same (the game\'s own draws)', JSON.stringify([...tp, ...pp].map(t => [t.os, t.alt_os])) === marks);
    const X = S.osSim(pred, ctx), hi = S.osLine(X, { ...tp[5], confidence: 80 }, false, false), lo = S.osLine(X, { ...tp[5], confidence: 60 }, false, false);
    check('the mark is the line\'s own, whatever it was said at (its draws are the ones it wins in)', JSON.stringify(hi) === JSON.stringify(lo), [hi, lo]);
    const safe = S.osLine(X, { market: 'Total Points', pick: 'Over 205.5', team: 'game', counts: 'score', confidence: 70 }, false, false);
    check('…a lower line of the same total reads sturdier: Over 205.5 still wins in some of the games of 212 points or fewer', safe && safe[0] === 'lo' && safe[1] > 10 && safe[1] < 100, safe);
    check('a line the simulation doesn\'t read (a whole-number line) gets no mark', S.osLine(X, { market: 'Total Points', pick: 'Over 219', team: 'game', counts: 'score', confidence: 70 }, false, false) === null); }

  // ── the record and what it switches on ──────────────────────────────────────────────────────────────────────────────────────────
  { const S = L0(['osRule', 'osPut', 'osEmpty', 'osState', 'OS_READS', 'OS_MIN', 'OS_K', 'OS_MAX', 'OS_CAME']);
    check('no record, or a sport with none: nothing (null)', S.osRule('nba', null) === null && S.osRule('nba', S.osEmpty()) === null && S.osRule('nhl', record(S, 'nba')) === null);
    const few = S.osRule('nba', record(S, 'nba', { reads: S.OS_READS - 1, lean: 6 }));
    check(`under ${S.OS_READS} readings: recording — no shift, no cap, however far the lines missed`, few && !few.ready && few.shift === 0 && few.cap === false, few);
    const thin = S.osRule('nba', record(S, 'nba', { reads: 14, lean: 2 }));
    check(`under ${S.OS_MIN} leaning lines: recording still`, thin && !thin.ready && thin.shift === 0 && thin.cap === false, thin && thin.st.f);
    const R1 = S.osRule('nba', record(S, 'nba', { reads: 15, lean: 4, said: 70, hitPct: 60 })), n1 = 60, want = Math.round((-10 * n1) / (n1 + S.OS_K));
    check('15 readings, 60 leaning lines said 70 that hit 60: the shift is the gap weighed by how many — −10 × 60/90 → −7', R1.ready && R1.shift === want && want === -7, R1);
    check('…a gap past OS_MAX is held to it', S.osRule('nba', record(S, 'nba', { reads: 40, lean: 10, said: 75, hitPct: 40 })).shift === -S.OS_MAX);
    check('…leaning lines that hit what they said, or more: no shift — it never lifts', S.osRule('nba', record(S, 'nba', { reads: 15, hitPct: 70 })).shift === 0 && S.osRule('nba', record(S, 'nba', { reads: 15, hitPct: 82 })).shift === 0);
    check('the cap: on when the leaning lines whose script came won under half the time and the leaning lines are the worse group', R1.cap === true && R1.came < 50 && R1.hit < R1.rest, R1);
    check('…off when the other lines did no better', S.osRule('nba', record(S, 'nba', { reads: 15, hitPct: 60, restPct: 55 })).cap === false);
    check('…off when the lines whose script came still won half the time (the scripts say nothing in this sport)', S.osRule('nba', record(S, 'nba', { reads: 15, hitPct: 60, camePct: 55 })).cap === false);
    check(`…off while fewer than ${S.OS_CAME} of them had their script come`, (() => { const R = record(S, 'nba', { reads: 15 }); R.s.nba.c = { n: S.OS_CAME - 1, hit: 2 }; return S.osRule('nba', R).cap === false && S.osRule('nba', R).came === null; })());
    const R = record(S, 'nba', { reads: 15, hitPct: 60 }), on = S.osRule('nba', R).shift; R.s.nba.f.hit = Math.round(R.s.nba.f.n * 0.72);
    check('a record that stops saying so switches both off again by itself', on < 0 && S.osRule('nba', R).shift === 0 && S.osRule('nba', R).cap === false);
    const txt = S.osState('nba', record(S, 'nba', { reads: 15, hitPct: 60 }));
    check('in a sentence: the readings, what the leaning lines said and hit, the others, their script, and what is on', /^15 reviewed pre-game readings — 60 lines leaning on one game script said 70\.0% and hit 60\.0% \(the other 120: 70\.0%\); when their script came they won \d+ of 20 — on: a leaning line is said 7 lower; a reading shows at most 3 rows — or a fifth of its rows — leaning on one script$/.test(txt), txt);
    check('…and while it only records', /nothing changes until 10 readings and 30 leaning lines$/.test(S.osState('nba', record(S, 'nba', { reads: 3 }))), S.osState('nba', record(S, 'nba', { reads: 3 }))); }

  // ── the shift on a reading ──────────────────────────────────────────────────────────────────────────────────────────────────────
  { const mkS = learn => { const store = { settings: { minConf: T, learn } }, S = L0([...SIM, 'osPut', 'osEmpty'], store); store.offscript = { at: 1, ...record(S, 'nba', { reads: 15, hitPct: 60 }), add: {} }; return S; };
    const S = mkS(true), { pred, ctx } = game(S, 'nba'), tp = pred.team_picks, pp = pred.player_props;
    tp[1].alt_auto = false; tp.push({ market: 'Spread', pick: 'DAL +9.5', team: 'DAL', counts: 'score', confidence: 74, own: 'carry', reason: 'r', against: 'a' }, { market: 'Total Points', pick: 'Over 212.5', team: 'game', counts: 'score', confidence: 78, alt_pick: 'Over 205.5', alt_confidence: 88, alt_auto: true, reason: 'r', against: 'a' });
    S.tagBets(pred, ctx.names, 'nba');
    const before = JSON.parse(JSON.stringify(pred)), st = S.osStart(pred, ctx);
    check('with the sport\'s shift on (−7): the total\'s Over 70 → 63, the spread 62 → 55, its own safer line 78 → 71 — each keeping what it was (os0 / alt_os0) and what the shift made (os1)', st.rule.shift === -7 && tp[2].confidence === 63 && tp[2].os0 === 70 && tp[2].os1 === 63 && tp[1].confidence === 55 && tp[1].alt_confidence === 71 && tp[1].alt_os0 === 78 && tp[1].alt_os1 === 71, [st.rule.shift, tp[2], tp[1]]);
    check('…a line that leans on no script is left alone', pp.every((t, i) => t.confidence === before.player_props[i].confidence && t.os0 == null) && tp[6].confidence === 64 && tp[6].os0 == null, pp.map(t => t.confidence));
    check('…and so are a who-wins pick (the winner\'s chance is another row\'s), a row the panel made and a safer line the script priced', tp[0].confidence === 68 && tp[0].os0 == null && tp[7].confidence === 74 && tp[7].os0 == null && tp[8].confidence === 71 && tp[8].alt_confidence === 88 && tp[8].alt_os0 == null, [tp[0].confidence, tp[7].confidence, tp[8].confidence, tp[8].alt_confidence]);
    check('…it counts what it moved', st.moved === [...tp, ...pp].reduce((a, t) => a + (t.os0 != null ? 1 : 0) + (t.alt_os0 != null ? 1 : 0), 0) && st.moved >= 5, st.moved);
    const c1 = tp.map(t => [t.confidence, t.alt_confidence]); S.osStart(pred, ctx);
    check('…made twice it is the same (from what the line was, never lowered twice)', JSON.stringify(tp.map(t => [t.confidence, t.alt_confidence])) === JSON.stringify(c1) && tp[2].os0 === 70);
    check('a line said just over 50 is never taken under it', (() => { const g2 = game(S, 'nba'); g2.pred.team_picks[2].confidence = 53; S.osStart(g2.pred, g2.ctx); return g2.pred.team_picks[2].confidence === 50 && g2.pred.team_picks[2].os0 === 53; })());
    const O = S.osFinish(pred, { ...ctx, T, st });
    check('the reading says what moved (by, moved), and a line that came down still leans (the same draws, fewer)', O.by === -7 && O.moved === st.moved && S.osLean(tp[2]) === 'lo' && S.osLean(tp[1]) === 'h', O);
    const S2 = mkS(false), g2 = game(S2, 'nba'), st2 = S2.osStart(g2.pred, g2.ctx), O2 = S2.osFinish(g2.pred, { ...g2.ctx, T, st: st2 });
    check('⚙ "Learn" off: nothing moves and nothing is left out — the lines are still marked, so the record goes on', st2.rule === null && st2.moved === 0 && g2.pred.team_picks[2].confidence === 70 && O2 && O2.by == null && O2.cap == null && Array.isArray(g2.pred.team_picks[2].os) && !g2.pred.team_picks.some(t => t.os_out)); }

  // ── the cap on a reading ────────────────────────────────────────────────────────────────────────────────────────────────────────
  { const store = { settings: { minConf: T, learn: true, totalsHigh: false } }, S = L0([...SIM, 'osPut', 'osEmpty', 'foldedHtml', 'shownOf', 'lbPool', 'topPicks'], store), { pred, ctx } = game(S, 'nba'), tp = pred.team_picks; // (totals at your bar here: the rows below are totals)
    const tpk = (market, pick, team, conf) => ({ market, pick, team, counts: 'score', confidence: conf, reason: 'r', against: 'a' });
    // five more rows that all need the points to come, beside the fixture's three
    tp.push(tpk('DAL Team Total', 'Over 104.5', 'DAL', 75), tpk('2nd Half Total', 'Over 108.5', 'game', 66), tpk('1st Half BOS Team Total', 'Over 55.5', 'BOS', 68), tpk('1st Half DAL Team Total', 'Over 52.5', 'DAL', 67), tpk('2nd Half BOS Team Total', 'Over 54.5', 'BOS', 64));
    S.tagBets(pred, ctx.names, 'nba');
    const free = JSON.parse(JSON.stringify(pred)); S.tagBets(free, ctx.names, 'nba');
    const O0 = S.osFinish(free, { ...ctx, T, st: { rule: null } }), lo0 = [...S.sorted(free.team_picks, T).show, ...S.sorted(free.player_props, T).show].filter(t => S.osLean(t) === 'lo').length;
    check('a reading with eight rows leaning on a low-scoring game, the cap off: all eight shown, the reading says so (n.lo)', lo0 === 8 && O0.n.lo === lo0 && O0.cap == null, [lo0, O0]);
    const rule = { shift: 0, cap: true }, O = S.osFinish(pred, { ...ctx, T, st: { rule } });
    const shown = [...S.sorted(pred.team_picks, T).show, ...S.sorted(pred.player_props, T).show], K = Math.max(S.OS_CAP, Math.floor(S.OS_SHARE * O0.m));
    const lo = shown.filter(t => S.osLean(t) === 'lo'), out = pred.team_picks.filter(t => t.os_out);
    check(`with the cap on: at most max(${S.OS_CAP}, a fifth of the rows) = ${K} rows leaning on one script are shown`, K === 3 && lo.length === K && O.cap === K && O.cut === out.length && out.length === lo0 - K && O.n.lo === K, { K, lo: lo.length, O, out: out.length });
    check('…the strongest of them: every row kept is at least as strong as every row left out', Math.min(...lo.map(t => t.promoted ? t.alt_confidence : t.confidence)) >= Math.max(...out.map(t => t.confidence)), [lo.map(t => t.confidence), out.map(t => t.confidence)]);
    check('…each left-out row marked with the script (os_out), and no row of another script touched', out.every(t => t.os_out === 'lo') && shown.filter(t => S.osLean(t) === 'h').length === [...S.sorted(free.team_picks, T).show].filter(t => S.osLean(t) === 'h').length);
    const F = S.sorted(pred.team_picks, T).folded.filter(f => f.why === 'script');
    check('sorted() leaves a marked row off the cards and lists it as folded for that reason — never hidden without a word', F.length === out.length && F.every(f => f.into === null && f.t.os_out === 'lo') && !S.sorted(pred.team_picks, T).hidden.some(t => t.os_out));
    Object.assign(S.cur, { data: { sport: 'nba', names: ctx.names, pred, os: O }, sport: 'nba' });
    const html = strip(S.foldedHtml(S.sorted(pred.team_picks, T), false));
    // (213 since the remaster: the NBA's totals spread by 18.9 points before the start, not 21)
    check('…under the picks, with its own heading and the script in words', /One game script · more rows leaning on it than this sport's record supports, left out, still saved and graded/.test(html) && /leans on the game not going one way \(213 points or fewer\), like stronger rows above/.test(html), html.slice(0, 400));
    check('…so the shown tally the review counts has them out (shownOf)', S.shownOf(pred).length === shown.length && !S.shownOf(pred).some(([t]) => t.os_out));
    const refs = S.sgpLines({ sport: 'nba', pred, names: ctx.names }, T).map(x => x.t);
    check('…and no combo leg is made of one', refs.length > 0 && !refs.some(t => t.os_out));
    check('a reading re-read with the cap off again has its marks taken back', (() => { S.osFinish(pred, { ...ctx, T, st: { rule: null } }); return !pred.team_picks.some(t => t.os_out); })());
    // a row folded into a stronger one comes up when that one is left out: it is counted too
    const g3 = game(S, 'nba'), t3 = g3.pred.team_picks; t3[2].confidence = 62; t3.push(tpk('Total Points', 'Over 220.5', 'game', 60), tpk('DAL Team Total', 'Over 104.5', 'DAL', 75), tpk('1st Half BOS Team Total', 'Over 55.5', 'BOS', 68)); // (the total's two lines are one row — Over 218.5, the stronger; three other rows lean harder than it)
    S.tagBets(g3.pred, g3.ctx.names, 'nba'); S.osFinish(g3.pred, { ...g3.ctx, T, st: { rule } });
    const sh3 = [...S.sorted(t3, T).show, ...S.sorted(g3.pred.player_props, T).show].filter(t => S.osLean(t) === 'lo');
    const S3 = S.sorted(t3, T);
    check('a rung folded into a row the cap left out does not come up in its place: it stays folded into it', sh3.length === 3 && t3.find(t => t.pick === 'Over 218.5').os_out === 'lo' && !S3.show.some(t => t.market === 'Total Points') && S3.folded.some(f => f.t.pick === 'Over 220.5' && f.why === 'rung') && S3.folded.some(f => f.t.pick === 'Over 218.5' && f.why === 'script'), [sh3.map(t => t.pick), t3.filter(t => t.os_out).map(t => t.pick), S3.folded.map(f => [f.t.pick, f.why])]); }

  // ── the learner never reads the correction ─────────────────────────────────────────────────────────────────────────────────────
  { const S = L0(['gradedPick', 'refMap', 'psRows', 'withRefs', 'freshAlt', 'calTxt']);
    const pred = { team_picks: [{ market: 'Total Points', pick: 'Over 215.5', confidence: 63, os0: 70, os1: 63, os: ['lo', 0, 212.5], alt_pick: 'Over 210.5', alt_confidence: 75, alt_os0: 82, alt_os1: 75, alt_os: ['lo', 20, 212.5] }] }, items = S.refMap(pred);
    check('the learner records the number before the shift, never the shifted one (its own table would else learn from the correction)', S.gradedPick(items, { ref: 'T1' }).conf === 70 && S.gradedPick(items, { ref: 'T1A' }).conf === 82);
    Object.assign(pred.team_picks[0], { ps0: 74, ps1: 70 });
    check('…and where the pre-game shrink moved it first, the number before that', S.gradedPick(items, { ref: 'T1' }).conf === 74);
    const r = { at: 1, pred: { team_picks: [{ market: 'Total Points', pick: 'Over 215.5', confidence: 63, os0: 70, os1: 63 }], player_props: [] }, graded: { at: 2, picks: [{ ref: 'T1', result: 'win' }] } };
    check('the pre-game shrink\'s pool reads the number before the shift too', JSON.stringify(S.psRows('pred:nba:1', r)) === '[[70,1]]', S.psRows('pred:nba:1', r));
    const c = S.withRefs({ team_picks: [{ pick: 'Over 215.5', confidence: 63, os0: 70, os1: 63, os: ['lo', 0, 212.5], alt_os: ['lo', 20, 212.5], alt_os0: 82, alt_os1: 75, os_out: 'lo' }] });
    check('the review is shown the pick as it was given — none of the check\'s marks', !['os', 'alt_os', 'os0', 'os1', 'alt_os0', 'alt_os1', 'os_out'].some(k => k in c.team_picks[0]), c.team_picks[0]);
    const t = S.freshAlt({ pick: 'x', alt_os: ['lo', 20, 1.5], alt_os0: 82, alt_os1: 75 });
    check('a new safer line drops the old one\'s marks', t.alt_os == null && t.alt_os0 == null && t.alt_os1 == null);
    const a = strip(S.calTxt({ confidence: 63, os0: 70, os1: 63 })), b = strip(S.calTxt({ confidence: 63, raw_confidence: 72, ps0: 74, ps1: 70, os0: 70, os1: 63 }));
    check('the card names the shift as its own step', /Claude said 70% · leans on one game script → 63%/.test(a) && !/track record|run high/.test(a), a);
    check('…after the track record and the shrink when all three moved it', /Claude said 72% · track record → 74% · pre-game picks run high → 70% · leans on one game script → 63%/.test(b), b); }

  // ── the record: from the saved reviewed readings ────────────────────────────────────────────────────────────────────────────────
  const names = { a: ['BOS', 'Celtics'], h: ['DAL', 'Mavericks'] };
  /** A reviewed reading made on 1.60: a total leaning on the low-scoring games (shifted from 70), its sturdy safer line, a spread leaning
   *  on DAL winning by 3+, a prop leaning on nothing, a who-wins pick, a row the panel made; `fin` the final, `won(ref)` each result. */
  const mk = (i, { slot = '', live = null, fin = [112, 104], won = () => true, os = true } = {}) => {
    const pred = { winner: { team: 'BOS', win_probability: 61 }, projected_points: { away: 112, home: 108 },
      team_picks: [{ market: 'Total Points', pick: 'Over 215.5', confidence: 63, team: 'game', counts: 'score', reason: 'r', against: 'a', alt_pick: 'Over 205.5', alt_confidence: 86, ...(os ? { os0: 70, os1: 63, os: ['lo', 0, 212.5], alt_os: ['lo', 55, 212.5] } : {}) },
        { market: 'Spread', pick: 'BOS -3.5', confidence: 66, team: 'BOS', counts: 'score', reason: 'r', against: 'a', alt_pick: 'BOS +1.5', alt_confidence: 84, alt_auto: true, ...(os ? { os: ['h', 0, -2.5], alt_os: ['h', 10, -2.5] } : {}) },
        { market: 'Moneyline', pick: 'BOS', confidence: 61, team: 'BOS', counts: 'score', reason: 'r', against: 'a', ...(os ? { os: ['h', 0, -2.5] } : {}) },
        { market: 'Spread', pick: 'BOS +6.5', confidence: 80, team: 'BOS', counts: 'score', own: 'winner', reason: 'r', against: 'a', ...(os ? { os: ['h', 30, -2.5] } : {}) }],
      player_props: [{ player: 'Jayson Tatum', market: 'Points', pick: 'over', line: 27.5, confidence: 72, reason: 'r', against: 'a', ...(os ? { os: ['lo', 52, 212.5] } : {}) }], player_projections: [] };
    const R = (ref, type, c) => ({ ref, type, result: won(ref, i) ? 'win' : 'loss', confidence: c });
    return [`pred:nba:${2000 + i}${slot}`, { at: now - (60 - i) * DAY, ver: '1.60.0', kind: slot ? 'live' : 'pre', sport: 'nba', names, bar: 60, live, start: new Date(now - (60 - i) * DAY + 3600e3).toISOString(), pred, ...(os ? { os: { v: 1, q: { a: 14.5, h: -2.5, hi: 240.5, lo: 212.5 }, p: { a: 24, h: 25, hi: 25, lo: 25 }, m: 4, n: { lo: 1, h: 1 } } } : {}),
      graded: { at: now - (60 - i) * DAY + 5 * 3600e3, final: { away: fin[0], home: fin[1] }, picks: [R('W', 'winner', 61), R('T1', 'team', 63), R('T1A', 'alt', 86), R('T2', 'team', 66), R('T2A', 'alt', 84), R('T3', 'team', 61), R('T4', 'team', 80), R('P1', 'prop', 72)], learn: { kind: 'pre' }, learned: 1 } }];
  };
  { const S = L0(['osRows', 'OS_FRAG']);
    const [k, r] = mk(1, { fin: [100, 108], won: ref => ref === 'T1A' || ref === 'P1' }), R = S.osRows(k, r), rows = R && R.rows;
    check('a reviewed pre-game reading gives its own lines: the total (by what it said before the shift — 70), its safer line, the spread and the prop — never the script\'s safer line, a who-wins pick or a row the panel made', R && R.sp === 'nba' && rows.length === 4 && JSON.stringify(rows.map(x => x[0]).sort()) === JSON.stringify([66, 70, 72, 86]), rows);
    const by = Object.fromEntries(rows.map(x => [x[0], x]));
    check('…each with whether it leans, and — for a leaning line — whether its script came: 100-108 is "DAL win by 3+" and "212 points or fewer"', by[70][2] === 1 && by[70][3] === 1 && by[70][1] === 0 && by[66][2] === 1 && by[66][3] === 1 && by[86][2] === 0 && by[86][3] === null && by[72][2] === 0 && by[72][1] === 1, rows);
    const R2 = S.osRows(...mk(2, { fin: [121, 110] })).rows, b2 = Object.fromEntries(R2.map(x => [x[0], x]));
    check('…121-110: neither script came', b2[70][3] === 0 && b2[66][3] === 0);
    check('an in-game reading, a pre-game slot read live, a review set aside, a reading from before 1.60 (no marks): nothing', S.osRows(...mk(3, { slot: ':live', live: { period: 2 } })) === null && S.osRows(mk(4)[0], { ...mk(4)[1], live: { period: 1 } }) === null && S.osRows(mk(5)[0], { ...mk(5)[1], graded: { ...mk(5)[1].graded, void: 1 } }) === null && S.osRows(...mk(6, { os: false })) === null);
    const [k7, r7] = mk(7); r7.graded.picks[1].disputed = true; r7.graded.final = { away: null, home: null };
    const R7 = S.osRows(k7, r7).rows;
    check('a disputed pick is left out, and with no final score no script is said to have come or not', R7.length === 3 && R7.every(x => x[3] === null), R7); }
  { const store = { settings: { minConf: 60, learn: true, slim: false } };
    for (let i = 0; i < 24; i++) { const low = i % 4 === 0; const [k, v] = mk(i, { fin: low ? [98, 106] : [118, 109], won: ref => (low ? ref === 'T1A' || ref === 'P1' : ref !== 'P1' || i % 3 > 0) }); store[k] = v; }
    for (let i = 24; i < 28; i++) { const [k, v] = mk(i, { slot: ':live', live: { period: 2 } }); store[k] = v; }
    for (let i = 28; i < 31; i++) { const [k, v] = mk(i, { os: false }); store[k] = v; }
    const S = L0(['learnWalkStep', 'osGet', 'osNote', 'osRule', 'osRecHtml', 'osDiag', 'storeFam', 'diagReport'], store);
    let guard = 0; while (S.learnWalkStep(20) && guard++ < 50);
    const P = store.offscript, st = P && P.s && P.s.nba;
    check('after the daily walk: the 24 pre-game readings made on 1.60 are in the sport\'s record (the in-game ones and the older ones not) — 2 leaning lines and 2 others each', st && st.r === 24 && st.f.n === 48 && st.t.n === 48 && st.c.n === 12 && st.o.n === 36, st);
    check('…what the leaning lines said is the number before the shift (70 and 66), and when their script came they lost', Math.abs(st.f.sum / st.f.n - 68) < 1e-9 && st.c.hit === 0 && st.o.hit === 36, st);
    const R = S.osRule('nba');
    check('…so the record switches itself on: said 68, hit 75 — no shift (they hit more than they said) and no cap (they are not the worse group)', R.ready && R.shift === 0 && R.cap === false && Math.abs(R.hit - 75) < 1e-9, R);
    const [k2, v2] = mk(90, { fin: [98, 106], won: ref => ref === 'P1' }); store[k2] = v2; S.osNote(k2, v2); const r1 = store.offscript.s.nba.r; S.osNote(k2, v2);
    check('a review landing adds itself at once — once', r1 === 25 && store.offscript.s.nba.r === 25 && store.offscript.add[k2] === 1);
    const S2 = L0(['learnWalkStep'], store); guard = 0; while (S2.learnWalkStep(20) && guard++ < 50);
    check('the next walk rebuilds it from the saved readings: nothing lost, nothing doubled', store.offscript.s.nba.r === 25 && Object.keys(store.offscript.add).length === 0, store.offscript.s.nba.r);
    check('the record is numbers only, by sport', !/[A-Za-z]{4,}/.test(JSON.stringify(store.offscript.s.nba)) && Object.keys(store.offscript.s).join() === 'nba');
    const line = strip(S.osRecHtml());
    check('📈 says it, a sport a line', /Off-script check · nba: 25 reviewed pre-game readings — 50 lines leaning on one game script said 68\.0% and hit 72\.0% \(the other 50: \d+\.\d%\); when their script came they won 0 of 14 — nothing changes \(they hit what they said\)\./.test(line), line);
    check('the 🔧 report carries one line of it — numbers and the state, no team, no pick', /^nba: nothing to change · 25 readings, 50 leaning lines said 68\.0 hit 72\.0, script came 0\/14$/.test(S.osDiag()) && /OFF-SCRIPT CHECK — nba: nothing to change/.test(S.diagReport()), S.osDiag());
    check('its storage key is counted with the checks\' own records', S.storeFam('offscript') === 'the checks\' own records'); }

  // ── the panel ───────────────────────────────────────────────────────────────────────────────────────────────────────────────────
  { const S = L0([...SIM, 'osStripHtml', 'osTxt', 'OS_SHOW'], { settings: { minConf: T, learn: true, totalsHigh: false } }), { pred, ctx } = game(S, 'nba');
    const O = S.osFinish(pred, { ...ctx, T, st: { rule: null } }), r = { sport: 'nba', names: ctx.names, pred, os: O, label: 'BOS @ DAL' };
    Object.assign(S.cur, { data: r, sport: 'nba' });
    const top = Object.entries(O.n).sort((a, b) => b[1] - a[1])[0];
    const S0 = L0([...SIM, 'osStripHtml', 'OS_SHOW'], { settings: { minConf: T, learn: true } }), g0 = game(S0, 'nba'), r0 = { sport: 'nba', names: g0.ctx.names, pred: g0.pred, os: S0.osFinish(g0.pred, { ...g0.ctx, T, st: { rule: null } }) }; Object.assign(S0.cur, { data: r0, sport: 'nba' });
    check('a reading with no script three shown rows lean on (its totals wait under 85%): no strip', Math.max(0, ...Object.values(r0.os.n)) < S0.OS_SHOW && S0.osStripHtml(r0) === '', r0.os.n);
    check('…with the totals at your bar three of its rows need the points: a strip', top[0] === 'lo' && top[1] === 3 && /One game script · 3 of/.test(S.osStripHtml(r)), O.n);
    pred.team_picks.push({ market: 'DAL Team Total', pick: 'Over 104.5', team: 'DAL', counts: 'score', confidence: 75, reason: 'r', against: 'a' }, { market: '2nd Half Total', pick: 'Over 108.5', team: 'game', counts: 'score', confidence: 66, reason: 'r', against: 'a' });
    S.tagBets(pred, ctx.names, 'nba'); r.os = S.osFinish(pred, { ...ctx, T, st: { rule: null } });
    const strip1 = strip(S.osStripHtml(r));
    check('with rows that all need the points to come: the strip names the script, how likely the reading makes it, and how many of the shown rows lean on it', new RegExp(`^⚠ One game script · ${r.os.n.lo} of the reading's ${r.os.m} picks If 213 points or fewer \\(about 25% by this reading\\) , those ${r.os.n.lo} are each under ${S.OS_FRAG}% to win\\.$`).test(strip1), strip1);
    check('…after the final it says whether that script came', /It came\.$/.test(strip(S.osStripHtml({ ...r, graded: { at: 1, final: { away: 100, home: 104 }, picks: [] } }))) && /It did not come\.$/.test(strip(S.osStripHtml({ ...r, graded: { at: 1, final: { away: 120, home: 111 }, picks: [] } }))));
    check('…a reading with no marks (an in-game one, one from before 1.60): nothing', S.osStripHtml({ sport: 'nba', names: ctx.names, pred }) === '' && S.osStripHtml(null) === '');
    const card = strip(S.osTxt(pred.team_picks[3], r)), card0 = strip(S.osTxt({ ...pred.team_picks[3], os: ['lo', 0, 212.5, 0] }, r)), cardT = S.osTxt(pred.team_picks[2], r);
    check('a leaning card says what it leans on and its chance there; one that loses outright says so', /^Leans on the game · if 213 points or fewer, this is about \d+%$/.test(card) && /^Leans on the game · if 212 points or fewer, this loses$/.test(card0), [card, card0]);
    check('…a line on the script\'s own number says nothing of it (an Over loses in the low-scoring games by its own wording) — it still counts in the strip', cardT === '' && S.osLean(pred.team_picks[2]) === 'lo', cardT);
    check('…a card that leans on nothing, and one of the panel\'s own lines: no line', S.osTxt(pred.player_props[0], r) === '' && S.osTxt({ ...pred.team_picks[2], gen: 1 }, r) === ''); }

  // ── the reading's steps, the review, the pack, the tool ─────────────────────────────────────────────────────────────────────────
  { const a = SRC.indexOf('async function readingSteps'), body = SRC.slice(a, SRC.indexOf('\n  let runToken = 0;', a));
    const iPs = body.indexOf('psApply(res.pred)'), iSt = body.search(/osStart(?:Gen)?\(res\.pred/), iFill = body.indexOf('fillAlts(res.pred'), iFin = body.search(/osFinish(?:Gen)?\(res\.pred/), iGen = body.search(/(?:gen = genLines|genLinesGen)\(res\.pred/) /* (1.63.16: in slices) */, iSgp = body.search(/sgpBuild(?:Gen)?\(res\.pred/) /* (1.61: the combos built in slices — sgpBuildGen) */, iTag = body.indexOf('tagBets(res.pred');
    check('the shift right after the pre-game shrink, before the safer lines are made; the marks and the cap after the panel\'s own lines and before the combos', iPs > 0 && iSt > iPs && iSt < iFill && iFin > iGen && iFin > iTag && iFin < iSgp, { iPs, iSt, iFill, iGen, iFin, iSgp });
    check('a pre-game reading of a team sport only (never an in-game one, a one-on-one sport or golf)', /const osOn = kind === 'pre' && !liveG && !INDIVIDUAL\.has\(sport\)/.test(body) && /if \(osOn\) \{ try \{ (?:osSt = lendMoment\(\(\) => osStart\(res\.pred, osCtx\)\)|const og = osStartGen\(res\.pred, osCtx\)(?:, hg = gameHold\(\))?;[^\n]*osSt = r\.value)/.test(body) && /if \(osOn\) \{ try \{ (?:osOut = lendMoment\(\(\) => osFinish\(res\.pred, \{ \.\.\.osCtx, T, st: osSt \}\)\)|const og = osFinishGen\(res\.pred, \{ \.\.\.osCtx, T, st: osSt \}\)(?:, hg = gameHold\(\))?;[^\n]*osOut = r\.value)/.test(body)); // (1.63.16: in slices)
    check('the reading keeps it outside the picks (out.os); a review adds itself beside the scorecard and the shrink', /if \(osOut\) out\.os = osOut;/.test(body) && /scNote\(key, fin\); psNote\(key, fin\); osNote\(key, fin\);/.test(SRC));
    const edge = SRC.slice(SRC.indexOf('function edgeSummary'), SRC.indexOf('function edgeSummary') + 6000);
    check('nothing of it in what goes to Edge', !/\bos\b|offscript|os_out/.test(edge.slice(0, edge.indexOf('\n  }\n'))));
    const S = L0(['btRow', 'settings'], { settings: { minConf: 60, learn: true } });
    const [k, r] = mk(8, { fin: [98, 106], won: ref => ref === 'P1' }), row = S.btRow(k, r), by = Object.fromEntries(row.p.map(p => [p[0], p]));
    check('the backtest pack keeps the marks as numbers after a pick\'s eight fields: (the shrink\'s) · the number before the shift · the script · the chance there · its cut · left out', JSON.stringify(by.T1.slice(8)) === '[null,70,3,0,212.5,0]' && JSON.stringify(by.P1.slice(8)) === '[null,null,3,52,212.5,0]' && JSON.stringify(by.T2A.slice(8)) === '[null,null,1,10,-2.5,0]' && by.W.length === 8, { T1: by.T1, P1: by.P1, T2A: by.T2A, W: by.W });
    check('…and the final score with the reading; a reading with no marks is as it was before 1.60', JSON.stringify(row.fs) === '[98,106]' && S.btRow(...mk(9, { os: false })).p.every(p => p.length === 8));
    check('the pack is still numbers only beyond its ref and kind of market', row.p.every(p => p.slice(2).every(v => v === null || typeof v === 'number' || v === '' || /^[scwg]$/.test(v)))); }
  { const os = require('os'), dir = fs.mkdtempSync(path.join(os.tmpdir(), 'bt160-')), f = path.join(dir, 'pack.json'), rows = [];
    // 40 pre-game readings: 10 rows leaning on the low-scoring games (said 63–72, eight in ten win unless the game goes low) and 10 on nothing (said 72, hit 75%); one game in four goes low and the leaning rows lose
    for (let i = 0; i < 40; i++) { const low = [1, 2, 9, 13, 14, 21, 26, 27, 33, 38].includes(i); // (ten of the forty, at no fixed beat)
      rows.push({ k: `nba:${i}`, sp: 'nba', kd: 'pre', lv: 0, at: i * 1000, ga: i * 1000 + 1, st: 0, ver: '1.60.0', bar: 60, md: 'm', fs: low ? [98, 104] : [118, 110],
        p: [...Array.from({ length: 10 }, (_, j) => [`T${j + 1}`, 'total', 72 - j, 72 - j, null, low ? 0 : (j < 8 ? 1 : 0), 1, '', null, null, 3, 5, 212.5, 0]), ...Array.from({ length: 10 }, (_, j) => [`P${j + 1}`, 'points', 72, 72, null, (i * 10 + j) % 4 ? 1 : 0, 1, '', null, null, 0, 60, 14.5, 0])] }); }
    fs.writeFileSync(f, JSON.stringify({ realPredictorBacktest: 1, ver: '1.60.0', at: '2026-12-08', n: rows.length, of: rows.length, rows }));
    let out = ''; try { out = execFileSync('node', [path.join(__dirname, '..', 'tools', 'backtest.js'), f, '--set', 'OS_MIN=60'], { encoding: 'utf8' }); } catch (e) { out = String(e.stdout || e.message); }
    const s7 = out.slice(out.indexOf('7. LOSSES BY READING'), out.indexOf('8. THE OFF-SCRIPT CHECK')), s8 = out.slice(out.indexOf('8. THE OFF-SCRIPT CHECK'));
    const disp = +((/spread (\d+\.\d)× as wide/.exec(s7) || [])[1]);
    check('tools/backtest.js section 7: the losses by reading — the worst readings\' share and how much wider than picks missing on their own', /7\. LOSSES BY READING \(1\.60: 40 pre-game readings/.test(s7) && /the worst 6 readings \(15%\) hold \d+ of them/.test(s7) && disp > 1.5, s7);
    const gap = name => { const m = new RegExp(`${name}\\s+Brier \\d\\.\\d+ · said (\\d+\\.\\d)% · hit (\\d+)%`).exec(s8); return m ? Math.abs(+m[1] - +m[2]) : NaN; }, wl = name => (new RegExp(`${name}\\s+(\\d+)-(\\d+)`).exec(s8) || []).slice(1).map(Number);
    check('…section 8 replays the check in review order: the leaning lines against the rest, by whether their script came', /8\. THE OFF-SCRIPT CHECK, REPLAYED IN REVIEW ORDER \(1\.60: 40 pre-game readings/.test(s8) && /lines leaning on one game script\s+Brier/.test(s8) && /leaning lines whose script came: won 0 of 100 \(0%\) · whose script did not: won 240 of 300 \(80%\)/.test(s8), s8.slice(0, 700));
    check('…with the shift the leaning lines say nearer what they hit (67.5 against 60 → within 3), and with the cap the rows shown lose less and win a larger share', gap('lines leaning on one game script') > 7 && gap('the leaning lines, with the shift') < 3 && (() => { const a = wl('the rows shown, as they were'), b = wl('the rows shown, with the cap'); return a.length === 2 && b.length === 2 && b[1] < a[1] && b[0] / (b[0] + b[1]) > a[0] / (a[0] + a[1]); })(), s8);
    check('…what the record switches on at the end, and --set tries another rule beside it', /what each sport's record switches on at the end: nba shift -\d+ \+ cap/.test(s8) && /with OS_MIN=60: the shift/.test(s8), s8.slice(-700));
    const f2 = path.join(dir, 'old.json'); fs.writeFileSync(f2, JSON.stringify({ realPredictorBacktest: 1, ver: '1.59.1', at: '2026-12-01', n: 6, of: 6, rows: rows.slice(0, 6).map(r => ({ ...r, fs: undefined, p: r.p.map(p => p.slice(0, 8)) })) }));
    let out2 = ''; try { out2 = execFileSync('node', [path.join(__dirname, '..', 'tools', 'backtest.js'), f2], { encoding: 'utf8' }); } catch (e) { out2 = String(e.stdout || e.message); }
    check('a pack from before 1.60: section 7 from what it has, section 8 says no reading carries the marks yet', /7\. LOSSES BY READING \(1\.60: 6 pre-game readings/.test(out2) && /8\. THE OFF-SCRIPT CHECK: no reading in the pack carries its marks yet/.test(out2), out2.slice(-500));
    fs.rmSync(dir, { recursive: true, force: true }); }

  // ── the rules it must keep ──────────────────────────────────────────────────────────────────────────────────────────────────────
  { const a = SRC.indexOf('/* 1.60 — THE OFF-SCRIPT CHECK'), b = SRC.indexOf('  function learnWalkStep', a), mod = SRC.slice(a, b);
    check('the module makes no request and no Claude call of its own, and reads no price', a > 0 && b > a && !/realGet|GM_xmlhttpRequest|askClaude|claudeJson|fetch\(|edgeSend|kalshi|pointSpread|overUnder|odds/i.test(mod.replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/.*$/gm, '')));
    check('no setting of its own: it follows ⚙ "Learn" alone', !/offScript|offscript:/.test(SRC.slice(SRC.indexOf('const DEFAULTS'), SRC.indexOf('const DEFAULTS') + 1500)) && /const rule = settings\.learn \? osRule\(ctx\.sport\) : null/.test(mod));
    check('the header says 1.60.0 or later, the name and namespace as they were', (m => !!m && (+m[1] > 1 || +m[2] >= 60))(/\/\/ @version\s+(\d+)\.(\d+)\./.exec(SRC)) && /\/\/ @name\s+Real Predictor/.test(SRC)); }
  done();
})();
