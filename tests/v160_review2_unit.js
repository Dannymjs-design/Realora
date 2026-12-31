// (the visual review of 1.95.0, its 10: no long dash in the panel's own words: "Live: now", "Final: actual", a comma or a full stop elsewhere)
// 1.60 — the second review's findings, each a check that fails on the build before the fix (2622df7):
//  1. the Live board keeps the question of a line the cap left out off the board — it put the weaker other side (or another rung, or the
//     pick's safer line at the same bar) on a card in its place, where the cards show none;
//  2. the pack's "left out" (a pick's 14th field) is the LINE's: the pick's mark stood on both of its lines;
//  3. a line a later step cut under the shrunk number said the cut one — in the learner, the shrink's own pool and the pack (as the
//     off-script record had it for the shift: osSaid);
//  4. a goal cap is a cap in its own words: the price check called it a price cut where the price was above the line;
//  5. alt-lines mode leaves out the line that leans, as the cards and the Live list: a capped prop's sturdy safer line is a row there, and
//     a safer line that leans is left out there;
//  6. the list of rows left out names no pre-game script while the game is in play, and a row folded into a row left out says so.
// A third read (of bbb1f97) found two more, checked here too (each failing on both builds):
//  7. the Live board kept a capped question off only while the line left out was open: once it was decided, its weaker other side came
//     up — a card, a drop, a loss;
//  8. the list under the Props board ignored "Alt lines only": it named the main line the cards no longer show, and not the safer line
//     they leave out.
// The fixtures are made up.   Run: node tests/v160_review2_unit.js   (V160_FILE / V160_TOOL = an older copy runs it on one)
'use strict';
const { load } = require('./_script');
const fs = require('fs'), path = require('path');
const FILE = process.env.V160_FILE || path.join(__dirname, '..', 'real-predictor.user.js'), TOOL = process.env.V160_TOOL || path.join(__dirname, '..', 'tools', 'backtest.js');
const SRC = fs.readFileSync(FILE, 'utf8');
let n = 0, bad = 0;
const check = (what, ok, info) => { n++; if (!ok) bad++; console.log(`${ok ? 'ok   ' : 'WRONG'} ${what}${ok ? '' : ` → ${typeof info === 'string' ? info : JSON.stringify(info)}`}`); };
const done = () => { console.log(`${n} checks, ${bad} wrong`); process.exit(bad ? 1 : 0); };
const strip = h => String(h).replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
const has = x => new RegExp(`(?:function |const |let )${x}\\b`).test(SRC);
const DAY = 864e5, now = Date.now();
const NAMES = ['ownMark', 'osSim', 'osFinish', 'osLean', 'osLeanOf', 'osRows', 'sorted', 'lmSorted', 'foldedHtml', 'tagBets', 'priceCheck', 'gradedPick', 'refMap', 'psRows', 'btRow', 'lbBuild', 'liveOf', 'cur', 'settings', ...['osOutHtml'].filter(has), ...['osSaid', 'saidBefore', 'osCutLater'].filter(has)];
const L0 = (settings = {}, store = {}) => load(NAMES, { settings: { minConf: 60, learn: true, totalsHigh: false, ...settings }, ...store }, { file: FILE }); // (totals at your bar, so a total is a row)
const game = (S, T = 60) => { const { FX, moment, lend } = require('./_sgp_fx')(S, T), m = moment(FX.nba()); lend(S, m); S.tagBets(m.pred, m.rec.names, m.sport);
  return { m, pred: m.pred, ctx: { sport: m.sport, names: m.rec.names, recNow: m.rec, gameNow: m.game, data: { label: m.rec.label }, label: m.rec.label, start: '2026-12-08T00:30:00Z' } }; };
const tpk = (market, pick, team, c, more = {}) => ({ market, pick, team, counts: 'score', confidence: c, reason: 'r', against: 'a', ...more });
const RULE = { shift: 0, cap: true, ready: true }, NM = { a: ['DAL', 'Mavericks'], h: ['BOS', 'Celtics'] };
const board = (S, r, key) => { Object.assign(S.cur, { data: r, sport: 'nba', key, preds: { pre: r }, game: null }); return S.lbBuild(false); };

(() => {
  // ── 1. the Live board ───────────────────────────────────────────────────────────────────────────────────────────────────────────
  { const S = L0(), g = game(S);
    g.pred.team_picks = [tpk('Total Points', 'Over 218.5', 'game', 64), tpk('Total Points', 'Under 229.5', 'game', 61), tpk('BOS Team Total', 'Over 110.5', 'BOS', 75), tpk('DAL Team Total', 'Over 104.5', 'DAL', 74), tpk('1st Half Total', 'Over 108.5', 'game', 72)];
    S.tagBets(g.pred, g.ctx.names, 'nba');
    const O = S.osFinish(g.pred, { ...g.ctx, T: 60, st: { rule: RULE } }), r = { at: 5, sport: 'nba', names: g.ctx.names, pred: g.pred, os: O };
    const cards = S.sorted(g.pred.team_picks, 60).show.map(t => t.pick), B = board(S, r, 'nba:1'), on = B.show.map(x => x.t.pick);
    check('1. the total\'s Over is left out by the cap (the weakest of four rows leaning on the low-scoring games)', O && O.cut === 1 && g.pred.team_picks[0].os_out === 'lo' && !cards.includes('Over 218.5') && !cards.includes('Under 229.5'), { cut: O && O.cut, cards });
    check('1. …and the Live board does not put its other side (Under 229.5, weaker) on a card in its place: the question stays off the board', !B.show.some(x => x.t.market === 'Total Points') && on.length === 3 && !B.drop.some(x => x.t.market === 'Total Points') && !B.hit.some(x => x.t.market === 'Total Points'), { on, drop: B.drop.map(x => x.t.pick) });
    check('1. …the board and the cards show the same three rows', JSON.stringify([...on].sort()) === JSON.stringify([...cards].sort()), { on, cards }); }
  { const mk = bar => { const S = L0({ minConf: bar }), t = tpk('2nd Half BOS Team Total', 'Over 54.5', 'BOS', 61, { alt_pick: 'Over 40.5', alt_confidence: 93, os: ['lo', 28, 212.5, 0], alt_os: ['lo', 80, 212.5, 0], os_out: 'lo' }), pred = { team_picks: [t], player_props: [] };
      S.tagBets(pred, NM, 'nba'); const r = { at: 6, sport: 'nba', names: NM, pred };
      return { cards: S.sorted(pred.team_picks, bar).show.map(x => [x.promoted ? x.alt_pick : x.pick, !!x.promoted]), on: board(S, r, `nba:${bar}`).show.map(x => [x.t.promoted ? x.t.alt_pick : x.t.pick, !!x.t.promoted]) }; };
    const at60 = mk(60), at70 = mk(70);
    check('1. a pick left out at the bar it was read at: no card — and no row on the board (its safer line is not put there in its place)', at60.cards.length === 0 && at60.on.length === 0, at60);
    check('1. …at a higher bar the cards show its safer line, which leans on nothing — and so does the board', JSON.stringify(at70.cards) === '[["Over 40.5",true]]' && JSON.stringify(at70.on) === '[["Over 40.5",true]]', at70); }

  // ── 2. the pack: left out is the line's ─────────────────────────────────────────────────────────────────────────────────────────
  { const S = L0();
    const pred = { winner: { team: 'BOS', win_probability: 61 }, team_picks: [tpk('2nd Half BOS Team Total', 'Over 54.5', 'BOS', 61, { alt_pick: 'Over 40.5', alt_confidence: 93, os: ['lo', 28, 212.5, 0], alt_os: ['lo', 80, 212.5, 0], os_out: 'lo' }), tpk('DAL Team Total', 'Over 104.5', 'DAL', 74, { os: ['lo', 30, 212.5, 0] })], player_props: [] };
    S.tagBets(pred, NM, 'nba');
    const r = { at: now - DAY, ver: '1.60.0', kind: 'pre', sport: 'nba', names: NM, bar: 60, start: new Date(now - DAY + 3600e3).toISOString(), pred, graded: { at: now, final: { away: 100, home: 104 }, picks: [{ ref: 'T1', type: 'team', result: 'loss', confidence: 61 }, { ref: 'T1A', type: 'alt', result: 'win', confidence: 93 }, { ref: 'T2', type: 'team', result: 'loss', confidence: 74 }] } };
    const row = S.btRow('pred:nba:701', r), by = row && Object.fromEntries(row.p.map(p => [p[0], p]));
    check('2. the line the cap left out carries the mark (field 14), and is not "shown"', by && by.T1[13] === 1 && by.T1[6] === 0, by && by.T1);
    check('2. …its safer line, which leans on nothing, does not (the pick\'s mark stood on both)', by && by.T1A.length === 14 && by.T1A[13] === 0, by && by.T1A);
    check('2. …nor a leaning row the cap kept', by && by.T2[13] === 0 && by.T2[6] === 1, by && by.T2); }

  // ── 3. a line cut after the shrink said the cut number ──────────────────────────────────────────────────────────────────────────
  { const S = L0();
    const mk = (conf, more) => { const pred = { team_picks: [tpk('BOS Team Total', 'Over 110.5', 'BOS', conf, more)], player_props: [] }; S.tagBets(pred, NM, 'nba');
      return { pred, r: { at: now - DAY, ver: '1.60.0', kind: 'pre', sport: 'nba', names: NM, bar: 60, pred, graded: { at: now, final: { away: 100, home: 104 }, picks: [{ ref: 'T1', type: 'team', result: 'loss', confidence: conf }] } } }; };
    const cut = mk(60, { ps0: 80, ps1: 74, cut: { from: 74, why: 'price', sup: 60 } }), kept = mk(74, { ps0: 80, ps1: 74 }), both = mk(60, { ps0: 80, ps1: 74, os0: 74, os1: 68, os: ['lo', 10, 212.5, 0] }), both0 = mk(68, { ps0: 80, ps1: 74, os0: 74, os1: 68, os: ['lo', 10, 212.5, 0] });
    const lc = x => S.gradedPick(S.refMap(x.pred), { ref: 'T1' }).conf, pool = x => JSON.stringify(S.psRows('pred:nba:702', x.r)), pk = x => S.btRow('pred:nba:702', x.r).p[0];
    check('3. the learner: a line the shrink made 74 and the price check then cut to 60 said 60 — never the 80 before the shrink', lc(cut) === 60 && lc(kept) === 80, [lc(cut), lc(kept)]);
    check('3. …the shrink\'s own pool the same (it would else fit itself to a number nobody was shown, nor Claude gave)', pool(cut) === '[[60,0]]' && pool(kept) === '[[80,0]]', [pool(cut), pool(kept)]);
    check('3. …and the pack: no "before the shrink" for the cut line, 80 for the one that stood', pk(cut).length === 8 && pk(kept)[8] === 80, [pk(cut), pk(kept)]);
    check('3. …after the shrink and the shift: cut under the shifted number, the cut one everywhere; not cut, 80 for the learner and 74 for the off-script record', lc(both) === 60 && lc(both0) === 80 && pk(both)[8] === null && pk(both)[9] === null && pk(both0)[8] === 80 && pk(both0)[9] === 74, [lc(both), lc(both0), pk(both), pk(both0)]); }

  // ── 4. a goal cap is a cap ──────────────────────────────────────────────────────────────────────────────────────────────────────
  { const S = L0(), run = (t, sup) => { S.priceCheck({ team_picks: [t], player_props: [] }, 'soccer', () => sup, () => true); return t; };
    const a = run(tpk('Total Goals', 'Over 1.5', 'game', 92, { os0: 99, os1: 92 }), 95);
    check('4. a soccer line still needing a goal, said 92 (99 before the shift), its own price 95: held to 88 as a goal cap — the price is above it, no price cut', a.confidence === 88 && a.cut && a.cut.why === 'goal' && a.cut.from === 92, a.cut);
    const b = run(tpk('Total Goals', 'Over 1.5', 'game', 92, { os0: 99, os1: 92 }), 70);
    // (1.84.18, R-011 of the remaster, his "Yes to all eight", Dec 24 2026: the script marks a number its own price doesn't back and cuts it no more)
    check('4. …with its price at 70 it is marked 70 and held to the goal cap alone, 88 (a price cut to 70 before 1.84.18)', b.confidence === 88 && b.cut && b.cut.why === 'goal' && S.ownMark.get(b)?.m === 70, [b.confidence, b.cut, S.ownMark.get(b)]);
    const c = run(tpk('Total Goals', 'Over 1.5', 'game', 84, { os0: 99, os1: 84 }), 90);
    check('4. …a line under both its price and the cap is left where it is', c.confidence === 84 && !c.cut, [c.confidence, c.cut]); }

  // ── 5. alt-lines mode ───────────────────────────────────────────────────────────────────────────────────────────────────────────
  { const S = L0(), g = game(S), pp = g.pred.player_props, tatum = pp[0], luka = pp[1];
    Object.assign(tatum, { alt_line: '20+', alt_confidence: 85, os: ['lo', 20, 212.5, 0], alt_os: ['lo', 70, 212.5, 0], os_out: 'lo' }); // (its main line leans and was left out; its safer line leans on nothing)
    Object.assign(luka, { alt_line: '5+', alt_confidence: 84, os: ['lo', 60, 212.5, 0], alt_os: ['lo', 20, 212.5, 0], os_out: 'lo' }); // (the other way round: the mark is for its safer line)
    S.tagBets(g.pred, g.ctx.names, 'nba');
    const M = S.sorted(pp, 60), A = S.lmSorted(S.sorted(pp, 60), 60, 'alt'), who = (X, w) => X.show.filter(t => t === w || X.from.get(t) === w).map(t => !!t.promoted), out = (X, w) => X.folded.filter(f => f.why === 'script' && (f.t === w || X.from.get(f.t) === w)).length;
    check('5. main lines: the leaning main line is left out; the other pick\'s main line, which leans on nothing, is a row', out(M, tatum) === 1 && who(M, tatum).length === 0 && JSON.stringify(who(M, luka)) === '[false]' && out(M, luka) === 0, [who(M, tatum), who(M, luka), M.folded.map(f => [f.t.player, f.why])]);
    check('5. alt lines: the first pick\'s safer line leans on nothing — a row (it was left out with its main line)', JSON.stringify(who(A, tatum)) === '[true]' && out(A, tatum) === 0, [who(A, tatum), A.folded.map(f => [f.t.player, f.why, !!f.t.promoted])]);
    check('5. …and the second pick\'s safer line is the line that leans: left out there, listed with its reason (it was a row)', who(A, luka).length === 0 && out(A, luka) === 1, [who(A, luka), A.folded.map(f => [f.t.player, f.why, !!f.t.promoted])]); }

  // ── 6. the list of rows left out ────────────────────────────────────────────────────────────────────────────────────────────────
  { const S = L0(), g = game(S);
    g.pred.team_picks = [tpk('Total Points', 'Over 218.5', 'game', 64), tpk('Total Points', 'Under 229.5', 'game', 61), tpk('BOS Team Total', 'Over 110.5', 'BOS', 75), tpk('DAL Team Total', 'Over 104.5', 'DAL', 74), tpk('1st Half Total', 'Over 108.5', 'game', 72)];
    S.tagBets(g.pred, g.ctx.names, 'nba');
    const O = S.osFinish(g.pred, { ...g.ctx, T: 60, st: { rule: RULE } }), r = { at: 8, sport: 'nba', names: g.ctx.names, pred: g.pred, os: O };
    Object.assign(S.cur, { data: r, sport: 'nba', key: 'nba:8', preds: { pre: r }, game: null });
    const X = S.sorted(g.pred.team_picks, 60), pre = strip(S.foldedHtml(X, false));
    S.cur.game = { status: 'inprogress', period: 2, awayTeamScore: 40, homeTeamScore: 44 };
    const live = strip(S.foldedHtml(X, false));
    check('6. before the start the row left out says which script it leans on', /Over 218\.5 64% — leans on the game not going one way \(213 points or fewer\), like stronger rows above/.test(pre), pre);
    check('6. …in play it names no pre-game script (the scripts are the game\'s before it started)', /Over 218\.5 64% — leans on the game not going one way, like stronger rows above/.test(live) && !/points or fewer/.test(live), live);
    check('6. the row folded into it says its row is itself left out — not "folded into a pick above" and no more', /Under 229\.5 61%, another line of the same market as Over 218\.5 \(64%\)\. The two can both win; one row per market, itself left out, below/.test(pre), pre); }
  // ── 7. the Live board once the line left out is decided ──────────────────────────────────────────────────────────────────────────
  { const S = L0(), g = game(S);
    g.pred.team_picks = [tpk('Total Points', 'Over 218.5', 'game', 64), tpk('Total Points', 'Under 229.5', 'game', 61), tpk('BOS Team Total', 'Over 110.5', 'BOS', 75), tpk('DAL Team Total', 'Over 104.5', 'DAL', 74), tpk('1st Half Total', 'Over 108.5', 'game', 72)];
    S.tagBets(g.pred, g.ctx.names, 'nba');
    const O = S.osFinish(g.pred, { ...g.ctx, T: 60, st: { rule: RULE } }), r = { at: 9, sport: 'nba', names: g.ctx.names, pred: g.pred, os: O };
    Object.assign(S.cur, { data: r, sport: 'nba', key: 'nba:9a', preds: { pre: r }, game: null });
    const g0 = { id: 7, sport: 'nba', status: 'inprogress', isClosed: false, period: 4, periodName: '4th', timeRemainingMinutes: 0, timeRemainingSeconds: 50, awayTeamId: 1, homeTeamId: 2, awayTeam: { key: 'DAL' }, homeTeam: { key: 'BOS' }, seasonType: 'regular', awayTeamScore: 110, homeTeamScore: 110 };
    const totQ = B => [...B.show, ...B.drop, ...B.hit].filter(x => x.t.market === 'Total Points').map(x => [x.t.pick, x.why || 'card']);
    const at = (a, h, mn, sc, key) => { S.cur.game = { ...g0, awayTeamScore: a, homeTeamScore: h, timeRemainingMinutes: mn, timeRemainingSeconds: sc }; S.cur.key = key; return { done: S.liveOf(g.pred.team_picks[0], false, r)?.done, q: totQ(S.lbBuild(false)) }; };
    const a = at(110, 110, 0, 50, 'nba:9b'), b = at(117, 118, 2, 0, 'nba:9c');
    check('7. the Over left out has won (220 with 0:50 left): its other side, Under 229.5, does not come up as a card', a.done === 'won' && a.q.length === 0, a);
    check('7. …nor as a loss once the game runs past it (235)', b.done === 'won' && b.q.length === 0, b); }

  // ── 8. the list under the Props board in "Alt lines only" ───────────────────────────────────────────────────────────────────────
  if (has('osOutHtml')) { const S = L0({ lines: 'alt' }), g = game(S), pp = g.pred.player_props, tatum = pp[0], luka = pp[1];
    Object.assign(tatum, { alt_line: '20+', alt_confidence: 85, os: ['lo', 20, 212.5, 0], alt_os: ['lo', 70, 212.5, 0], os_out: 'lo' });
    Object.assign(luka, { alt_line: '5+', alt_confidence: 84, os: ['lo', 60, 212.5, 0], alt_os: ['lo', 20, 212.5, 0], os_out: 'lo' });
    S.tagBets(g.pred, g.ctx.names, 'nba');
    const r = { at: 10, sport: 'nba', names: g.ctx.names, pred: g.pred }; Object.assign(S.cur, { data: r, sport: 'nba', key: 'nba:10', preds: { pre: r }, game: null });
    const L = strip(S.osOutHtml(true)), C = strip(S.foldedHtml(S.lmSorted(S.sorted(pp, 60), 60, 'alt'), true));
    check('8. alt lines only: the list under the board names the safer line the cards leave out (Doncic 5+), not the main line they no longer show (Tatum Over 24.5)', /Luka Doncic Assists 5\+ 84% — leans on the game/.test(L) && !/Jayson Tatum/.test(L), L);
    check('8. …the same list as under the cards', L === C, [L, C]); }
  else check('8. the list under the Props board (osOutHtml) exists', false);
  done();
})();
