// (the visual review of 1.95.0, its 10: no long dash in the panel's own words: "Live: now", "Final: actual", a comma or a full stop elsewhere)
// 1.60 — the review's findings, each a check that fails on the build before the fix (55c68df):
//  1. a line's mark is read from the LINE (the draws it wins in), not from what it was said at — a moneyline said 80% read "about 19%" in
//     the games the other side wins by 3+ (it loses in all of them), and a total said 88% leaned on nothing;
//  2. the shift comes before the price check: (a) a line the shift brought inside the price check's 15 points of room escaped the cut and
//     ended ABOVE where it would have without the shift (the pre-game shrink the same); (b) a line cut to its own price after the shift
//     was counted in the record, the learner and the pack at the number before the shift — far above what it showed;
//  3. the cap's mark is the pick's, but only the line that leans is left out: at another bar the pick's sturdy safer line is a row again;
//  4. the rows of a bet left out stay folded into it: the cap never puts the weaker other side of its market on a card;
//  5. the Live board lists the rows left out (it showed neither the rows nor the list); the strip counts what is listed, by tab;
//  6. the Projections tab says why a capped prop has no card;
//  7. tools/backtest.js: the cap replayed from the rows as they stand with no cap; --set only where a section reads the number;
//  8. a record with a part missing still has its sentence on 📈 and its line in 🔧;
//  9. nothing of the pre-game scripts is said while the game is in play.
// The fixtures are made up.   Run: node tests/v160_review_unit.js   (V160_FILE / V160_TOOL = an older copy runs it on one)
'use strict';
const { load } = require('./_script');
const fs = require('fs'), path = require('path'), { execFileSync } = require('child_process');
const FILE = process.env.V160_FILE || path.join(__dirname, '..', 'real-predictor.user.js'), TOOL = process.env.V160_TOOL || path.join(__dirname, '..', 'tools', 'backtest.js');
const SRC = fs.readFileSync(FILE, 'utf8');
let n = 0, bad = 0;
const check = (what, ok, info) => { n++; if (!ok) bad++; console.log(`${ok ? 'ok   ' : 'WRONG'} ${what}${ok ? '' : ` → ${typeof info === 'string' ? info : JSON.stringify(info)}`}`); };
const done = () => { console.log(`${n} checks, ${bad} wrong`); process.exit(bad ? 1 : 0); };
const strip = h => String(h).replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
const has = x => new RegExp(`(?:function |const |let )${x}\\b`).test(SRC);
const T = 60, DAY = 864e5, now = Date.now();
const NAMES = ['ownMark', 'osSim', 'osCuts', 'osLine', 'osStart', 'osFinish', 'osRule', 'osLean', 'osLeanOf', 'osRows', 'osPut', 'osEmpty', 'osState', 'osDiag', 'osTxt', 'osStripHtml', 'sorted', 'foldedHtml', 'shownOf', 'tagBets', 'priceCheck', 'gradedPick', 'refMap', 'psRows', 'btRow', 'fracLeftRaw', 'goalCurve', 'cur', 'settings', 'supportOf', 'trackPick', 'genLines', 'genPred', 'sgpBuild', 'sgpLines', 'SGP_N', 'OS_FRAG', 'OS_SCR', 'OS_CAP', 'lbBuild', ...(has('osOutHtml') ? ['osOutHtml'] : []), ...(has('osSaid') ? ['osSaid'] : [])];
const L0 = (store = {}, settings = {}) => load(NAMES, { settings: { minConf: T, learn: true, totalsHigh: false, ...settings }, ...store }, { file: FILE }); // (totals at your bar, so a total is a row)
const game = (S, sp) => { const { FX, moment, lend } = require('./_sgp_fx')(S, T), m = moment(FX[sp]()); lend(S, m); S.tagBets(m.pred, m.rec.names, m.sport);
  return { m, pred: m.pred, ctx: { sport: m.sport, names: m.rec.names, recNow: m.rec, gameNow: m.game, data: { label: m.rec.label }, label: m.rec.label, start: '2026-12-08T00:30:00Z' } }; };
const tpk = (market, pick, team, c, more = {}) => ({ market, pick, team, counts: 'score', confidence: c, reason: 'r', against: 'a', ...more });
const RULE = { shift: 0, cap: true, ready: true };

(() => {
  // ── 1. the mark is the line's ───────────────────────────────────────────────────────────────────────────────────────────────────
  { const S = L0(), { pred, ctx } = game(S, 'nba'), X = S.osSim(pred, ctx), ml = pred.team_picks[0];
    const a80 = S.osLine(X, { ...ml, confidence: 80 }, false, false), a55 = S.osLine(X, { ...ml, confidence: 55 }, false, false);
    check('1. the moneyline BOS, said 80% or 55%: it loses in every game DAL win by 3+ — 0 there, never "about 19%"', a80 && a55 && a80[0] === 'h' && a80[1] === 0 && a55[1] === 0, [a80, a55]);
    const tot = c => S.osLine(X, tpk('Total Points', 'Over 218.5', 'game', c), false, false), t88 = tot(88), t62 = tot(62);
    check('1. a total said 88% leans as the same line said 62% does (the low-scoring games are under its line either way)', t88 && t62 && t88[0] === 'lo' && t88[1] === 0 && t62[1] === 0 && S.osLeanOf(t88) === 'lo', [t88, t62]);
    const p0 = { ...pred.player_props[0] }, m1 = S.osLine(X, { ...p0, confidence: 85 }, true, false), m2 = S.osLine(X, { ...p0, confidence: 55 }, true, false);
    check('1. a prop the same: what it was said at changes nothing of where it stands if the game goes one way', m1 && m2 && m1[0] === m2[0] && m1[1] === m2[1] && m1[1] > 0 && m1[1] < 100, [m1, m2]);
    // five Overs said 85–88 in one reading: they all need the points — a strip, and with the cap on only the strongest stay
    const g = game(S, 'nba'); g.pred.team_picks = [tpk('Total Points', 'Over 218.5', 'game', 88), tpk('BOS Team Total', 'Over 112.5', 'BOS', 87), tpk('DAL Team Total', 'Over 108.5', 'DAL', 86), tpk('1st Half Total', 'Over 110.5', 'game', 86), tpk('2nd Half Total', 'Over 108.5', 'game', 85)];
    S.tagBets(g.pred, g.ctx.names, 'nba');
    const O = S.osFinish(g.pred, { ...g.ctx, T, st: { rule: RULE } });
    check('1. five Overs said 85–88% in one reading all lean on the low-scoring games: counted, and with the cap on two are left out', O && g.pred.team_picks.every(t => S.osLeanOf(t.os) === 'lo') && O.cut === 2 && O.n.lo === 3, O && { n: O.n, cut: O.cut, os: g.pred.team_picks.map(t => t.os) }); }

  // ── 2. the shift and the price check ────────────────────────────────────────────────────────────────────────────────────────────
  { const S = L0(), sup = () => 60, none = () => false;
    const run = t => { const pred = { team_picks: [t], player_props: [] }; S.priceCheck(pred, 'nba', sup, none); return [t.confidence, S.ownMark.get(t)?.m ?? null].join(); }; // (1.84.18, R-011 of the remaster, his "Yes to all eight", Dec 24 2026: the script marks a number its own price doesn't back and cuts it no more)
    const plain = run(tpk('Spread', 'BOS -4.5', 'BOS', 80)), shifted = run(tpk('Spread', 'BOS -4.5', 'BOS', 73, { os0: 80, os1: 73 })), shrunk = run(tpk('Spread', 'BOS -4.5', 'BOS', 74, { ps0: 80, ps1: 74 }));
    check('2a. Claude 80, the script\'s own price 60: marked 60 — and the same after the shift (73) or the shrink (74); the number stands (cut to 60 before 1.84.18)', plain === '80,60' && shifted === '73,60' && shrunk === '74,60', { plain, shifted, shrunk });
    const low = run(tpk('Spread', 'BOS -4.5', 'BOS', 55, { os0: 80, os1: 68 }));
    check('2a. …a line already under its price stays where it is (the cut never lifts)', low === '55,', low);
    const inside = run(tpk('Spread', 'BOS -4.5', 'BOS', 66, { os0: 73, os1: 66 }));
    check('2a. …and one that was inside the room before the shift is not cut (73 against 60 + 15)', inside === '66,', inside);
    // 2b: said — os0 72, the shift made 65, the price check 58: it said 58 (as it would have without the shift)
    const mk = (conf, more) => { const pred = { winner: { team: 'BOS', win_probability: 61 }, team_picks: [tpk('BOS Team Total', 'Over 110.5', 'BOS', conf, { os: ['lo', 10, 212.5, 0], ...more })], player_props: [] };
      return ['pred:nba:501', { at: now - DAY, ver: '1.60.0', kind: 'pre', sport: 'nba', names: { a: ['DAL', 'Mavericks'], h: ['BOS', 'Celtics'] }, bar: 60, start: new Date(now - DAY + 3600e3).toISOString(), pred, os: { v: 1, q: { lo: 212.5 }, p: { lo: 25 }, m: 1, n: { lo: 1 } }, graded: { at: now, final: { away: 100, home: 104 }, picks: [{ ref: 'T1', type: 'team', result: 'loss', confidence: conf }] } }]; };
    const cut = S.osRows(...mk(58, { os0: 72, os1: 65 })), kept = S.osRows(...mk(65, { os0: 72, os1: 65 })), off = S.osRows(...mk(58, {}));
    check('2b. the record: a line cut to its own price after the shift said what it showed (58), as with no shift at all; one the shift alone moved said what it was before (72)', cut && cut.rows[0][0] === 58 && off.rows[0][0] === 58 && kept.rows[0][0] === 72, [cut && cut.rows, kept && kept.rows, off && off.rows]);
    const items = S.refMap(mk(58, { os0: 72, os1: 65 })[1].pred), items2 = S.refMap(mk(65, { os0: 72, os1: 65 })[1].pred);
    check('2b. …the learner the same (gradedPick)', S.gradedPick(items, { ref: 'T1' }).conf === 58 && S.gradedPick(items2, { ref: 'T1' }).conf === 72, [S.gradedPick(items, { ref: 'T1' }).conf, S.gradedPick(items2, { ref: 'T1' }).conf]);
    const b1 = S.btRow(...mk(58, { os0: 72, os1: 65 })), b2 = S.btRow(...mk(65, { os0: 72, os1: 65 }));
    check('2b. …and the pack: its 10th field only where the shift alone made the shown number', b1 && b2 && b1.p[0][9] === null && b2.p[0][9] === 72, [b1 && b1.p[0], b2 && b2.p[0]]); }

  // ── 3. only the line that leans is left out ─────────────────────────────────────────────────────────────────────────────────────
  { const S = L0(), names = { a: ['DAL', 'Mavericks'], h: ['BOS', 'Celtics'] };
    const t = tpk('2nd Half BOS Team Total', 'Over 54.5', 'BOS', 61, { alt_pick: 'Over 40.5', alt_confidence: 93, os: ['lo', 28, 212.5, 0], alt_os: ['lo', 80, 212.5, 0], os_out: 'lo' }), pred = { team_picks: [t], player_props: [] };
    S.tagBets(pred, names, 'nba');
    const at60 = S.sorted(pred.team_picks, 60), at70 = S.sorted(pred.team_picks, 70);
    check('3. at the bar it was read at the leaning line is left out, listed with its reason', at60.show.length === 0 && at60.folded.length === 1 && at60.folded[0].why === 'script');
    check('3. …at a higher bar the pick shows its safer line, which leans on nothing: a card, not a row "left out"', at70.show.length === 1 && at70.show[0].promoted === true && !at70.folded.some(f => f.why === 'script'), { show: at70.show.map(x => [x.pick, !!x.promoted]), folded: at70.folded.map(f => f.why) });
    const S7 = L0({}, { minConf: 70 }), t7 = { ...t, bet: undefined, alt_bet: undefined }, p7 = { team_picks: [t7], player_props: [] }; S7.tagBets(p7, names, 'nba');
    const r7 = { at: 7, sport: 'nba', names, pred: p7 }; Object.assign(S7.cur, { data: r7, sport: 'nba', key: 'nba:7', preds: { pre: r7 }, game: null });
    const on7 = S7.lbBuild(false).show.map(x => [x.t.promoted ? x.t.alt_pick : x.t.pick, !!x.t.promoted]);
    check('3. the Live list reads the line too, not the pick\'s mark alone: at that bar its safer line is a row there', JSON.stringify(on7) === '[["Over 40.5",true]]', on7); }

  // ── 4. the other side of a market left out stays folded ─────────────────────────────────────────────────────────────────────────
  { const S = L0(), g = game(S, 'nba');
    g.pred.team_picks = [tpk('Total Points', 'Over 218.5', 'game', 64), tpk('Total Points', 'Under 229.5', 'game', 61), tpk('BOS Team Total', 'Over 110.5', 'BOS', 75), tpk('DAL Team Total', 'Over 104.5', 'DAL', 74), tpk('1st Half Total', 'Over 108.5', 'game', 72)];
    S.tagBets(g.pred, g.ctx.names, 'nba');
    const before = S.sorted(g.pred.team_picks, T).show.map(t => t.pick);
    const O = S.osFinish(g.pred, { ...g.ctx, T, st: { rule: RULE } }), after = S.sorted(g.pred.team_picks, T), tot = g.pred.team_picks[0];
    check('4. the weakest of four rows leaning on the low-scoring games is the total\'s Over: left out', O && O.cut === 1 && tot.os_out === 'lo' && before.includes('Over 218.5') && !before.includes('Under 229.5'), { cut: O && O.cut, before, out: g.pred.team_picks.filter(t => t.os_out).map(t => t.pick) });
    check('4. …and its other side (Under 229.5, weaker) does not take its place on a card: it stays folded into it', !after.show.some(t => t.market === 'Total Points') && after.folded.some(f => f.t.pick === 'Under 229.5' && f.why === 'mid') && after.folded.some(f => f.t.pick === 'Over 218.5' && f.why === 'script'), { show: after.show.map(t => t.pick), folded: after.folded.map(f => [f.t.pick, f.why]) });
    check('4. …three rows of that script on cards, no more', after.show.filter(t => S.osLean(t) === 'lo').length === 3 && !g.pred.team_picks[1].os_out); }

  // ── 5. the Live board's list; the strip's count ─────────────────────────────────────────────────────────────────────────────────
  { const S = L0(), g = game(S, 'nba');
    g.pred.team_picks = [tpk('Total Points', 'Over 218.5', 'game', 64), tpk('BOS Team Total', 'Over 110.5', 'BOS', 75), tpk('DAL Team Total', 'Over 104.5', 'DAL', 74), tpk('1st Half Total', 'Over 108.5', 'game', 72), tpk('2nd Half Total', 'Over 106.5', 'game', 70)];
    S.tagBets(g.pred, g.ctx.names, 'nba');
    const O = S.osFinish(g.pred, { ...g.ctx, T, st: { rule: RULE } }), r = { at: 5, sport: 'nba', names: g.ctx.names, pred: g.pred, os: O };
    Object.assign(S.cur, { data: r, sport: 'nba', preds: { pre: r }, game: null });
    const st = strip(S.osStripHtml(r));
    check('5. the strip counts the rows listed as left out, and says where', O.cut === 2 && /2 more left out — listed under the picks$/.test(st), st);
    const lb = has('osOutHtml') ? strip(S.osOutHtml(false)) : '';
    check('5. the Live board has the list too: the rows left out, with the reason', /One game script · more rows leaning on it than this sport's record supports, left out, still saved and graded/.test(lb) && (lb.match(/leans on the game not going one way/g) || []).length === 2 && S.osOutHtml(true) === '', lb.slice(0, 300));
    check('5. …drawn under the board on both tabs', /lbHtml\(false, [^\n]*osOutHtml\(false\)/.test(SRC) && /lbHtml\(true, [^\n]*osOutHtml\(true\)/.test(SRC));
    // a prop left out is listed on Props — the strip says so
    const g2 = game(S, 'nba'), pp = g2.pred.player_props; pp.forEach(t => { t.os = ['lo', 20, 212.5, 0]; }); g2.pred.team_picks = [];
    pp[pp.length - 1].os_out = 'lo';
    const r2 = { at: 6, sport: 'nba', names: g2.ctx.names, pred: g2.pred, os: { v: 1, q: { lo: 212.5 }, p: { lo: 25 }, m: 4, n: { lo: 4 } } }, shownP = S.sorted(pp, T);
    const st2 = strip(S.osStripHtml(r2)), outP = shownP.folded.filter(f => f.why === 'script').length;
    check('5. …a prop left out: "on Props" (and none counted that no list shows)', outP === 1 ? /1 more left out — listed under the picks on Props$/.test(st2) : !/left out/.test(st2), [outP, st2]); }

  // ── 6. the Projections tab ──────────────────────────────────────────────────────────────────────────────────────────────────────
  check('6. the Projections tab says why a capped prop has no card (never "folded into another row")', /f\.why === 'script' \? 'left out: more rows lean on one game script than this sport\\'s record supports'/.test(SRC));

  // ── 7. the backtest tool ────────────────────────────────────────────────────────────────────────────────────────────────────────
  { const os = require('os'), dir = fs.mkdtempSync(path.join(os.tmpdir(), 'bt160r-')), f = path.join(dir, 'pack.json'), rows = [];
    // 40 readings made with the panel's own cap on: of 10 rows leaning on the low-scoring games the panel showed 3 and left 7 out (field 14)
    for (let i = 0; i < 40; i++) { const low = [1, 2, 9, 13, 14, 21, 26, 27, 33, 38].includes(i);
      rows.push({ k: `nba:${i}`, sp: 'nba', kd: 'pre', lv: 0, at: i * 1000, ga: i * 1000 + 1, st: 0, ver: '1.60.0', bar: 60, md: 'm', fs: low ? [98, 104] : [118, 110],
        p: [...Array.from({ length: 10 }, (_, j) => [`T${j + 1}`, 'total', 72 - j, 72 - j, null, low ? 0 : (j < 8 ? 1 : 0), j < 3 ? 1 : 0, '', null, null, 3, 5, 212.5, j < 3 ? 0 : 1]), ...Array.from({ length: 10 }, (_, j) => [`P${j + 1}`, 'points', 72, 72, null, (i * 10 + j) % 4 ? 1 : 0, 1, '', null, null, 0, 60, 14.5, 0])] }); }
    fs.writeFileSync(f, JSON.stringify({ realPredictorBacktest: 1, ver: '1.60.0', at: '2026-12-08', n: rows.length, of: rows.length, rows }));
    const run = (...a) => { try { return execFileSync('node', [TOOL, f, ...a], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] }); } catch (e) { return String(e.stdout || '') + String(e.stderr || e.message); } };
    const runErr = (...a) => { const r = require('child_process').spawnSync('node', [TOOL, f, ...a], { encoding: 'utf8' }); return [String(r.stdout || ''), String(r.stderr || '')]; };
    const out = run(), s8 = out.slice(out.indexOf('8. THE OFF-SCRIPT CHECK')), wl = name => (new RegExp(`${name}\\s+(\\d+)-(\\d+)`).exec(s8) || []).slice(1).map(Number);
    const as = wl('the rows shown, as they were'), open = wl('…with no cap at all'), capd = wl('the rows shown, with the cap');
    check('7. the rows as they were (the panel\'s cap in them: 13 a reading), and as they stand with no cap at all (20 a reading)', as[0] + as[1] === 40 * 13 && open[0] + open[1] === 40 * 20, { as, open, s8: s8.slice(0, 900) });
    check('7. …the replayed cap starts from those — K from the 20 (4 a script), not from the 13: the first 10 readings with no rule yet (20 rows each), then 30 with the cap (4 + the 10 props): 620 rows', capd.length === 2 && capd[0] + capd[1] === 10 * 20 + 30 * 14, capd);
    const [o1, e1] = runErr('--set', 'OS_CAP=5');
    check('7. --set OS_CAP=5 is tried (section 8 reads it itself), and not refused', /with OS_CAP=5: the shift/.test(o1) && !/OS_CAP/.test(e1), e1.slice(0, 300));
    const [o2] = runErr('--set', 'OS_MIN=60'), s5 = o2.slice(o2.indexOf('5. THE LEARNER'), o2.indexOf('7. LOSSES BY READING'));
    check('7. --set OS_MIN=60 is printed over section 8 alone — never over the learner\'s check or the shrink, which do not read it', /with OS_MIN=60: the shift/.test(o2) && !/OS_MIN/.test(s5), s5.slice(0, 600));
    const [o3] = runErr('--set', 'CAL_READS=4');
    check('7. …and --set CAL_READS=4 over section 5 alone', /with CAL_READS=4 \(/.test(o3) && !/with CAL_READS=4: the shift/.test(o3), o3.slice(o3.indexOf('8. THE OFF-SCRIPT'), o3.indexOf('8. THE OFF-SCRIPT') + 900));
    const [, e4] = runErr('--set', 'TOT_BAR=80');
    check('7. …a number no section reads is still refused, saying what each reads', /--set TOT_BAR: what is replayed here never reads TOT_BAR — not tried\. Section 5 reads: .*CAL_READS.*Section 6: .*PS_.*Section 8: .*OS_CAP/.test(e4), e4.slice(0, 400));
    fs.rmSync(dir, { recursive: true, force: true }); }

  // ── 8. a record with a part missing ─────────────────────────────────────────────────────────────────────────────────────────────
  { const S = L0(), part = { s: { nba: { r: 12, f: { n: 40, sum: 2800, hit: 20 } } } };
    const R = S.osRule('nba', part), txt = S.osState('nba', part);
    check('8. a record holding only its leaning lines still has a rule — and its sentence (📈 was left blank while the rule applied)', R && R.shift < 0 && /12 reviewed pre-game readings — 40 lines leaning on one game script said 70\.0% and hit 50\.0%/.test(txt) && /on: a leaning line is said \d+ lower/.test(txt), [R && R.shift, txt]);
    const S2 = L0({ offscript: part });
    check('8. …and its line in the 🔧 report', /^nba: on \(-\d+\) · 12 readings, 40 leaning lines said 70\.0 hit 50\.0$/.test(S2.osDiag()), S2.osDiag());
    check('8. …a record that is no record: no rule, nothing said', S.osRule('nba', { s: { nba: 'x' } }) === null && S.osState('nba', { s: { nba: null } }) === ''); }

  // ── 9. not while the game is in play ────────────────────────────────────────────────────────────────────────────────────────────
  { const S = L0(), g = game(S, 'nba');
    g.pred.team_picks = [tpk('BOS Team Total', 'Over 110.5', 'BOS', 75), tpk('DAL Team Total', 'Over 104.5', 'DAL', 74), tpk('1st Half Total', 'Over 108.5', 'game', 72)];
    S.tagBets(g.pred, g.ctx.names, 'nba');
    const O = S.osFinish(g.pred, { ...g.ctx, T, st: { rule: null } }), r = { at: 7, sport: 'nba', names: g.ctx.names, pred: g.pred, os: O };
    Object.assign(S.cur, { data: r, sport: 'nba', game: null });
    const pre = [strip(S.osStripHtml(r)), strip(S.osTxt(g.pred.team_picks[0], r))];
    S.cur.game = { status: 'inprogress', period: 2, awayTeamScore: 40, homeTeamScore: 44 };
    const live = [S.osStripHtml(r), S.osTxt(g.pred.team_picks[0], r)];
    S.cur.game = { status: 'final', isClosed: true, period: 4, awayTeamScore: 100, homeTeamScore: 104 };
    const fin = [strip(S.osStripHtml({ ...r, graded: { at: 1, final: { away: 100, home: 104 }, picks: [] } })), strip(S.osTxt(g.pred.team_picks[0], r))];
    check('9. before the start: the strip and the card\'s line', /^⚠ One game script · 3 of the reading's \d+ picks/.test(pre[0]) && /^Leans on the game · if 213 points or fewer/.test(pre[1]), pre);
    check('9. in play: no card line, and never the strip of the scripts as before the start (1.68.0 (h): the strip prices them now by the newest reading — osLiveHtml — or says nothing)', live[1] === '' && !/One game script/.test(live[0]) && (live[0] === '' || /Game scripts now/.test(live[0])), live);
    check('9. after the final: both again, the strip saying whether the script came', /It came\.$/.test(fin[0]) && /^Leans on the game/.test(fin[1]), fin); }
  done();
})();
