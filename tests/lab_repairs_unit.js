// 1.101.0 — three faults the projection lab found in the Stat Explorer's own estimate (docs/projection-lab/handoff/HANDOFF.md, section 2). Each check but the guards is wrong on 1.100.0 (RP_FILE=<that copy>).
//  1. hockey's giveaways sank toward none the more of the season was held: the rows the main screen keeps leave that column out, and a column that wasn't there was read as 0;
//  2. a pitcher was held to a starter's usual in one stat and to a reliever's in the next, by whichever was nearer; now one role, by his outs, for them all;
//  (3. sums that don't add up: tests/lab_sums_unit.js.)
// Made-up evenings in the shapes of Real's answers (tests/_hm_world.js); what should be said is worked out here. What any of it is worth is for the lab to say, on real games.
'use strict';
const { check, done } = require('./_script'), { World, run, clock, wait } = require('./_hm_world');
const C = clock(Date.parse('2026-12-23T21:00:00Z')), near = (a, b, e) => Math.abs(a - b) <= e, J = JSON.stringify;
const NM = ['hmBoard', 'hmGames', 'hmB', 'hmRegions', 'hmNight', 'hmV', 'hmSel', 'HM', 'view', 'sxEst', 'sxOwnLine', 'sxLd', 'sxBlank', 'sxModel', 'sxPathLog', 'sxSeaOf', 'sxHeld'];
const T = async (name, f) => { let ok = false, d; try { [ok, d] = await f(); } catch (e) { d = String((e && e.stack) || e).slice(0, 500); } check(name, !!ok, d); };
/** (Real gives a season before this one a list of its own: here none) */
const alone = W => { const a = W.answer; W.answer = p => (/\/seasonfeed\?season=2026&/.test(p) ? { st: 200, body: { playerBoxScores: [] } } : a(p)); return W; };
const evening = async (W, o = {}) => { for (const sp of Object.keys(W.sp)) for (const g of W.sp[sp].G) if (g.st === 'final') W.score(g); const S = await run(W, NM, { clock: C, settings: {}, ...o }); S.show(); S.hmV.gw.set('ln', 999); for (let i = 0; i < 4; i++) { S.hmRegions(); await S.rest(); await wait(5); } return S; };
const page = async (S, sp, id, stat) => { const sel = S.hmSel(sp, String(id)), p = S.sxPathLog(sp, String(id), S.sxSeaOf(sp)); S.view.sx = { ...S.sxBlank(), mode: 'p', sel, stat }; let m = null; for (let i = 0; i < 120; i++) { m = S.sxModel(); if (S.sxHeld(p) && m && !m.busy && !m.hold && m.A && m.A.k !== 'wait') break; await S.rest(300); await wait(5); } return { sel, m, read: !!S.sxHeld(p) }; };

(async () => {
  /* ---- 1. a centre who gives the puck away once in every game of forty evenings, eleven of them held */
  { const W = alone(World({ sports: { nhl: { games: 4, sides: 12, per: 6, days: 40, lined: 8, squad: {}, log: 1 } } })), S = await evening(W), side = W.sp.nhl.L[3], he = side.players.find(p => p.pos === 'C'), id = String(he.id), rows = S.hmB('nhl').byP.get(id) || [];
    const all = W.sp.nhl.G.filter(g => g.st === 'final').flatMap(g => W.rows('nhl', g)).filter(r => r.playerId === he.id), val = (r, l) => +(r.statValues.find(x => x.label === l) || {}).value, P = await page(S, 'nhl', id, 'gva'), e = S.sxEst(P.sel, { stat: 'gva', line: null });
    await T('1a. (guard) the made-up season: one giveaway in every game he played, and the evenings held by the main screen are eight and more', () => [all.length >= 20 && all.every(r => val(r, 'gva') === 1) && rows.length >= 8, [all.length, rows.length]]);
    await T('1b. once in every game is what his giveaways are said to be, not half of it', () => [P.read && e && near(e.v, 1, 0.12), e]);
    await T('1c. …on the page too, and it is no less with more of the season behind it', () => [P.m.A && near(P.m.A.v, 1, 0.12), P.m.A && P.m.A.v]);
    const Z = {}; for (const k of ['tka', 'hits', 'sog', 'blks']) { const x = S.sxEst(P.sel, { stat: k, line: null }); Z[k] = [x && x.v, x && x.nw, all.map(r => val(r, k)).reduce((a, b) => a + b, 0) / all.length]; }
    await T('1d. (guard) a column that is kept goes by those evenings as before: takeaways, hits, shots, blocks', () => [Object.values(Z).every(([v, nw, a]) => v > 0 && nw === 1 && near(v, a, 0.5 * a + 0.3)), Z]);
    await T('1e. (guard) the main screen, which holds no giveaways, says nothing of them rather than a wrong number', async () => { const o = W.sp.nhl.L[5].players.find(p => p.pos === 'C'), x = S.sxEst(S.hmSel('nhl', String(o.id)), { stat: 'gva', line: null }); return [!x || x.v == null, x]; }); }

  /* ---- 2. one evening in June: a starter who lets few on base (5⅓ innings, 2 hits, 3 strikeouts), and a reliever who lets many (1 inning, 3 hits, 3 strikeouts, 2 walks) */
  { C.set(Date.parse('2026-06-20T19:00:00Z')); const L = { sp: { ip: '5.1', h: 2, er: 1, k: 3, bb: 1, pc: 92 }, rp: { ip: '1.0', h: 3, er: 2, k: 3, bb: 2, pc: 30 } };
    const W = alone(World({ T: '2026-06-20', sports: { mlb: { games: 5, sides: 10, per: 5, days: 40, lined: 11, squad: {}, log: 1, tweak: ({ g, p }) => (p.pos === 'SP' ? (g.k % 2 ? { out: true } : { set: L.sp }) : p.pos === 'RP' ? { set: L.rp } : null) } } })), S = await evening(W), side = W.sp.mlb.G.find(g => g.day === '2026-06-20').a, st = side.players.find(p => p.pos === 'SP'), re = side.players.find(p => p.pos === 'RP');
    /* the table as the script has it: spread, a starter's usual, a reliever's; what a number is: the average held to that usual by 4 × the spread ÷ the usual games' weight, 15 at most */
    const EK = { k: [.85, 4.6, 1.1], bb: [.95, 1.8, .47], outs: [.71, 15, 3.4], er: [1.6, 2.4, .52], ha: [1, 4.8, 1] }, own = { sp: { k: 3, bb: 1, outs: 16, er: 1, ha: 2 }, rp: { k: 3, bb: 2, outs: 3, er: 2, ha: 3 } }, say = (k, who, n) => { const [a, s, r] = EK[k], U = who === 'sp' ? s : r, w = Math.min(15, 4 * a / U); return (n * own[who][k] + w * U) / (n + w); };
    const get = p => { const sel = S.hmSel('mlb', String(p.id)), o = {}; for (const k of Object.keys(EK)) { const e = S.sxEst(sel, { stat: k, line: null }); o[k] = e && e.v != null ? [e.v, e.n] : null; } return o; }, A = get(st), B = get(re), ok = (O, who, k) => O[k] && O[k][1] >= 5 && near(O[k][0], say(k, who, O[k][1]), 0.02), show = (O, who) => Object.fromEntries(Object.keys(EK).map(k => [k, O[k] && [O[k][0], +say(k, who, O[k][1]).toFixed(3)]]));
    await T('2a. a starter by his outs: the hits, runs and strikeouts he is held to are a starter\'s, however few he has had', () => [['ha', 'er', 'k', 'bb', 'outs'].every(k => ok(A, 'sp', k)), show(A, 'sp')]);
    await T('2b. a reliever by his outs: a reliever\'s, however many he has had', () => [['ha', 'er', 'k', 'bb', 'outs'].every(k => ok(B, 'rp', k)), show(B, 'rp')]);
    const line = p => Object.keys(EK).map(k => { const x = S.sxOwnLine(S.hmSel('mlb', String(p.id)), { stat: k }); return x && x.line; });
    await T('2c. (guard) the line of our own is what it was: it stands on the estimate as it was', () => [J(line(st)) === J([3.5, 1.5, 15.5, 0.5, 1.5]) && J(line(re)) === J([3.5, 1.5, 3.5, 1.5, 3.5]), [line(st), line(re)]]);
    const bat = side.players.find(p => p.pos === 'CF'), e = S.sxEst(S.hmSel('mlb', String(bat.id)), { stat: 'h', line: null }); await T('2d. (guard) a batter has a number, and no role', () => [e && e.v > 0 && e.v < 3, e]); }

  /* ---- 3. with too few starts for an estimate of their own the last resort goes by the same role */
  { const L = { ip: '6.0', h: 2, er: 0, k: 2, bb: 0, pc: 88 }, W = alone(World({ T: '2026-06-20', sports: { mlb: { games: 5, sides: 10, per: 5, days: 40, lined: 11, squad: {}, log: 1, tweak: ({ g, p }) => (p.pos === 'SP' ? (g.k > 6 || g.k % 3 ? { out: true } : { set: L }) : null) } } })), S = await evening(W), st = W.sp.mlb.G.find(g => g.day === '2026-06-20').a.players.find(p => p.pos === 'SP'), sel = S.hmSel('mlb', String(st.id)), n = (S.hmB('mlb').byP.get(String(st.id)) || []).length;
    const v = k => { const z = S.sxLd(sel, { stat: k, part: 'full' }, null, null); return z && z.v; }, U = { ha: 4.8, er: 2.4, k: 4.6, bb: 1.8 }, h = { ha: 2, er: 0, k: 2, bb: 0 }, R = Object.fromEntries(Object.keys(U).map(k => [k, [v(k), +((n * h[k] + 5 * U[k]) / (n + 5)).toFixed(3)]]));
    await T('3a. one or two starts: held to a starter\'s usual in every stat', () => [n >= 1 && n < 5 && Object.values(R).every(([a, b]) => a != null && near(a, b, 0.02)), [n, R]]); }
  /* ---- 4. (its review) whose word counts: last season's games weigh six at most, as in the estimate, and Real's own word for him as three */
  { const { load } = require('./_script'), SRC = require('fs').readFileSync(process.env.RP_FILE || require('path').join(__dirname, '..', 'real-predictor.user.js'), 'utf8'); if (!/function sxERole\(/.test(SRC)) check('4. a role is said once a pitcher', false); else { const S = load(['sxERole', 'setD(a, l) { sxEData = () => ({ all: a.map(v => ({ v })), last: l.map(v => ({ v })), full: null }); }'], {}, { src: SRC }), R = (a, l, pos, id) => { S.setD(a, l); return S.sxERole({ k: 'p', sp: 'mlb', id }, pos); }, n = (v, k) => Array(k).fill(v);
      const A = { 'a reliever last year, four starts this one': R(n(16, 4), n(3, 40), 'P', '1'), 'listed a reliever, one outing of three innings': R([9], [], 'RP', '2'), 'the same, Real not saying which': R([9], [], 'P', '3'), 'listed a starter, out after one': R([3], [], 'SP', '4'), 'a starter all along': R(n(17, 9), n(16, 30), 'P', '5'), 'no game at all': R([], [], 'P', '6'), 'a batter': R(n(16, 4), [], 'CF', '7') };
      await T('4. a reliever turned starter is one after four starts; one long relief makes no starter of a listed reliever; with nothing to go by nothing is said', () => [J(Object.values(A)) === J(['SP', 'P', 'SP', 'SP', 'SP', '', '']), A]); } }
  done();
})();
